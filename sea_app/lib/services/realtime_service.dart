import 'dart:async';
import 'package:flutter/material.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'package:uuid/uuid.dart';
import '../models/mensagem.dart';
import '../models/notificacao.dart';
import '../routes/app_routes.dart';
import '../utils/app_keys.dart';
import '../utils/constants.dart';
import 'auth_service.dart';
import 'message_service.dart';
import 'notification_service.dart';
import 'occurrence_service.dart';

/// Dona única da conexão de Socket.IO do app.
///
/// Antes, cada tela de chat abria/fechava sua própria conexão (ver
/// histórico de `MessageService.conectar`), então a Home e a tela de
/// Notificações nunca recebiam nada em tempo real — só quem estava com o
/// chat aberto. Agora a conexão é aberta uma vez (assim que o cidadão
/// loga ou a sessão é restaurada) e mantida durante toda a sessão do
/// app, então qualquer tela que esteja usando `OccurrenceService` ou
/// `NotificationService` (todas usam `context.watch`) atualiza sozinha,
/// sem precisar recarregar a página.
///
/// NOTA IMPORTANTE: se o backend já envia o evento `notification`
/// (ver [SocketEvents.notification]) para "operador assumiu"/"ocorrência
/// atualizada"/"ocorrência finalizada", **remova** a criação manual de
/// notificação nos handlers abaixo — do jeito que está, se o backend
/// também enviar o evento `notification` para a mesma ação, a
/// notificação vai aparecer duplicada na lista.
class RealtimeService {
  RealtimeService({
    required this.occurrenceService,
    required this.messageService,
    required this.notificationService,
    required this.authService,
  });

  final OccurrenceService occurrenceService;
  final MessageService messageService;
  final NotificationService notificationService;
  /// Usado para recarregar o perfil quando a central suspende ou libera
  /// a conta — é o que faz o alerta do topo aparecer/sumir na hora.
  final AuthService authService;

  final _uuid = const Uuid();
  io.Socket? _socket;

  /// Timer do modo de contingência: se o socket cair e não voltar, o app
  /// passa a buscar os dados do backend periodicamente, para as telas
  /// continuarem atualizando sozinhas mesmo sem tempo real (ver
  /// [_iniciarPolling]). É desligado assim que a conexão volta.
  Timer? _pollingTimer;
  static const _intervaloPolling = Duration(seconds: 20);

  /// Id da ocorrência cujo chat está aberto na tela no momento (ver
  /// [focarOcorrencia]/[desfocarOcorrencia]) — usado só para não gerar
  /// uma notificação de "nova mensagem" para um chat que o cidadão já
  /// está vendo na tela.
  int? _ocorrenciaEmFoco;

  bool get conectado => _socket?.connected ?? false;

  void conectar(String token) {
    desconectar();

    _socket = io.io(
      AppConfig.socketBaseUrl,
      io.OptionBuilder()
          .setTransports(['websocket'])
          // Reconexão automática: se a internet cair ou o servidor
          // reiniciar, o cliente tenta voltar sozinho indefinidamente,
          // sem o usuário precisar sair e entrar no app.
          .enableReconnection()
          .setReconnectionDelay(2000)
          .setReconnectionDelayMax(15000)
          .setAuth({'token': token})
          .build(),
    );

    _socket!.on(SocketEvents.newMessage, _aoReceberMensagem);
    _socket!.on(SocketEvents.operatorAssigned, _aoOperadorAssumir);
    _socket!.on(SocketEvents.occurrenceUpdated, _aoAtualizarOcorrencia);
    _socket!.on(SocketEvents.occurrenceFinished, _aoFinalizarOcorrencia);
    _socket!.on(SocketEvents.sectorAdded, _aoSetorAdicionado);
    _socket!.on(SocketEvents.sectorFinished, _aoSetorEncerrado);
    _socket!.on(SocketEvents.occurrenceTransferred, _aoOcorrenciaTransferida);
    _socket!.on(SocketEvents.accountUpdated, _aoContaAtualizada);
    _socket!.on(SocketEvents.notification, _aoReceberNotificacaoDoBackend);

    // Toda vez que a conexão é (re)estabelecida, puxamos o estado atual
    // do backend: enquanto o app esteve offline, o operador pode ter
    // assumido, respondido ou finalizado uma ocorrência, e esses eventos
    // não chegariam mais — sem isso a tela ficaria com dados velhos até
    // um recarregamento manual.
    _socket!.onConnect((_) {
      debugPrint('RealtimeService: conectado');
      _pararPolling();
      ressincronizar();
    });

    _socket!.onDisconnect((_) {
      debugPrint('RealtimeService: desconectado');
      _iniciarPolling();
    });

    _socket!.onConnectError((erro) {
      debugPrint('RealtimeService: falha ao conectar — $erro');
      _iniciarPolling();
    });
  }

  void desconectar() {
    _pararPolling();
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
    _ocorrenciaEmFoco = null;
  }

  /// Puxa do backend o estado atual de tudo que está visível no app:
  /// lista de ocorrências, notificações e o histórico das conversas já
  /// abertas nesta sessão.
  ///
  /// Chamado ao (re)conectar o socket, quando o app volta do segundo
  /// plano e periodicamente enquanto estiver sem conexão em tempo real.
  Future<void> ressincronizar() async {
    try {
      await Future.wait([
        occurrenceService.carregarOcorrencias(silencioso: true),
        notificationService.carregar(),
      ]);
      // Recarrega apenas as conversas que o usuário já abriu — não faz
      // sentido baixar o histórico de ocorrências que ele nem viu.
      for (final id in messageService.ocorrenciasCarregadas.toList()) {
        await messageService.carregarHistorico(id);
      }
    } catch (e) {
      debugPrint('RealtimeService: falha ao ressincronizar — $e');
    }
  }

  void _iniciarPolling() {
    if (_pollingTimer != null) return;
    _pollingTimer = Timer.periodic(_intervaloPolling, (_) {
      if (conectado) {
        _pararPolling();
        return;
      }
      ressincronizar();
    });
  }

  void _pararPolling() {
    _pollingTimer?.cancel();
    _pollingTimer = null;
  }

  /// Chamado pela tela de atendimento ao abrir o chat de uma ocorrência
  /// específica — não abre uma nova conexão, só evita notificação
  /// duplicada para uma conversa que já está na tela.
  void focarOcorrencia(int ocorrenciaId) => _ocorrenciaEmFoco = ocorrenciaId;

  void desfocarOcorrencia() => _ocorrenciaEmFoco = null;

  // ---------------------------------------------------------------------
  // Notificação + pop-up
  // ---------------------------------------------------------------------

  /// Registra a notificação (sempre — para o sininho contar certo) e, se
  /// o cidadão não estiver com o chat dessa ocorrência aberto agora,
  /// também mostra um pop-up na hora (ver [_mostrarPopup]). Se estiver
  /// com o chat aberto, a mudança já aparece na conversa (ver
  /// [MessageService.receberMensagemDeSistema]) — um pop-up ali seria
  /// redundante.
  void _notificar(Notificacao notificacao) {
    notificationService.adicionar(notificacao);
    final chatAberto =
        _ocorrenciaEmFoco != null && _ocorrenciaEmFoco == notificacao.ocorrenciaId;
    if (!chatAberto) {
      _mostrarPopup(notificacao);
    }
  }

  /// Mostra a notificação como um pop-up por cima da tela atual,
  /// qualquer que ela seja — usa as chaves globais em vez de um
  /// BuildContext, já que este serviço não tem um (ver [app_keys.dart]).
  ///
  /// Mostra título E descrição: só o título ("Nova mensagem do
  /// operador") não diz o que aconteceu, e em situação de emergência o
  /// cidadão precisa entender o aviso sem ter que abrir outra tela.
  void _mostrarPopup(Notificacao notificacao) {
    final estado = scaffoldMessengerKey.currentState;
    if (estado == null) return;

    // Substitui um pop-up anterior ainda na tela, em vez de enfileirar:
    // numa sequência rápida de eventos o cidadão veria avisos velhos
    // antes do mais recente.
    estado.hideCurrentSnackBar();

    estado.showSnackBar(
      SnackBar(
        duration: const Duration(seconds: 6),
        behavior: SnackBarBehavior.floating,
        content: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(notificacao.tipo.emoji, style: const TextStyle(fontSize: 20)),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    notificacao.titulo,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  if (notificacao.descricao.trim().isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(
                        notificacao.descricao,
                        maxLines: 3,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
        action: notificacao.ocorrenciaId != null
            ? SnackBarAction(
                label: 'Abrir',
                onPressed: () {
                  navigatorKey.currentState?.pushNamed(
                    AppRoutes.occurrence,
                    arguments: notificacao.ocorrenciaId,
                  );
                },
              )
            : null,
      ),
    );
  }

  // ---------------------------------------------------------------------
  // Handlers dos eventos de socket
  // ---------------------------------------------------------------------

  void _aoReceberMensagem(dynamic data) {
    try {
      final mapa = Map<String, dynamic>.from(data as Map);
      final mensagemMapa = Map<String, dynamic>.from(mapa['mensagem'] as Map);

      final ocorrenciaId = _resolverIdOcorrencia(mapa, mensagemMapa);
      if (ocorrenciaId == null) {
        // Não deu para saber a que ocorrência a mensagem pertence (ex.:
        // veio só o código de uma ocorrência que ainda não carregamos).
        // Ressincroniza para não perder a mensagem silenciosamente.
        debugPrint('RealtimeService: new_message sem ocorrência identificável — ressincronizando');
        ressincronizar();
        return;
      }
      mensagemMapa['ocorrenciaId'] = ocorrenciaId;

      final mensagem = _comUrlAbsoluta(Mensagem.fromJson(mensagemMapa));
      messageService.receberMensagemRemota(mensagem);

      // Só notifica se o cidadão não estiver com esse chat aberto agora,
      // e se a mensagem não for do próprio cidadão (ex.: eco de outro
      // dispositivo logado com a mesma conta).
      final chatAberto = _ocorrenciaEmFoco == ocorrenciaId;
      if (!chatAberto && mensagem.autor != AutorMensagem.cidadao) {
        _notificar(Notificacao(
          id: _uuid.v4(),
          tipo: TipoNotificacao.novaMensagem,
          titulo: 'Nova mensagem do operador',
          descricao: mensagem.texto ?? 'Enviou uma imagem.',
          ocorrenciaId: ocorrenciaId,
          criadaEm: DateTime.now(),
        ));
      }
    } catch (e) {
      debugPrint('RealtimeService: falha ao processar new_message — $e');
    }
  }

  void _aoOperadorAssumir(dynamic data) {
    try {
      final mapa = Map<String, dynamic>.from(data as Map);
      final ocorrenciaId = mapa['ocorrenciaId'] as int;
      final operadorNome = mapa['operadorNome'] as String?;
      // Se o evento também informar qual setor esse operador representa
      // (útil quando a ocorrência envolve mais de um serviço ao mesmo
      // tempo — ex.: Bombeiros + SAMU), mostramos isso junto do nome.
      final setorCodigo = mapa['tipo'] as String? ?? mapa['setor'] as String?;
      final setorTitulo = setorCodigo != null ? TipoEmergenciaX.fromCodigo(setorCodigo).titulo : null;
      final quem = operadorNome ?? 'Um operador';
      final deQualSetor = setorTitulo != null ? ' ($setorTitulo)' : '';

      final encontrada = occurrenceService.atualizarStatusLocal(
        ocorrenciaId,
        StatusOcorrencia.emAtendimento,
        operadorNome: operadorNome,
      );
      // Ocorrência ainda não carregada em memória (ex.: aberta em outro
      // dispositivo) — busca do backend para a tela refletir o novo estado.
      if (!encontrada) occurrenceService.sincronizarOcorrencia(ocorrenciaId);

      // O aviso na conversa NÃO é inserido aqui: o backend grava
      // essa mensagem de sistema e a envia por `new_message` (ver
      // registrarMensagemSistema em backend/src/utils/avisosCidadao.js),
      // para ela sobreviver ao recarregamento do histórico. Inserir
      // localmente também duplicaria o aviso na tela.

      _notificar(Notificacao(
        id: _uuid.v4(),
        tipo: TipoNotificacao.operadorAssumiu,
        titulo: 'Operador assumiu seu atendimento',
        descricao: '$quem$deQualSetor está cuidando da sua ocorrência agora.',
        ocorrenciaId: ocorrenciaId,
        criadaEm: DateTime.now(),
      ));
    } catch (e) {
      debugPrint('RealtimeService: falha ao processar operator_assigned — $e');
    }
  }

  /// Um novo setor/serviço de emergência foi adicionado ao atendimento
  /// (ex.: uma ocorrência de Bombeiros que passou a envolver o SAMU
  /// também) — ver [SocketEvents.sectorAdded] sobre o nome do evento.
  void _aoSetorAdicionado(dynamic data) {
    try {
      final mapa = Map<String, dynamic>.from(data as Map);
      final ocorrenciaId = mapa['ocorrenciaId'] as int;
      final tipoCodigo = mapa['tipo'] as String? ?? mapa['setor'] as String?;
      final tipoTitulo = TipoEmergenciaX.fromCodigo(tipoCodigo).titulo;

      // O aviso na conversa NÃO é inserido aqui: o backend grava
      // essa mensagem de sistema e a envia por `new_message` (ver
      // registrarMensagemSistema em backend/src/utils/avisosCidadao.js),
      // para ela sobreviver ao recarregamento do histórico. Inserir
      // localmente também duplicaria o aviso na tela.
      // O setor adicionado muda os dados da ocorrência no backend
      // (serviços envolvidos, operadores) — rebusca para a tela refletir.
      occurrenceService.sincronizarOcorrencia(ocorrenciaId);

      _notificar(Notificacao(
        id: _uuid.v4(),
        tipo: TipoNotificacao.ocorrenciaAtualizada,
        titulo: 'Novo setor adicionado',
        descricao: '$tipoTitulo também está atendendo sua ocorrência agora.',
        ocorrenciaId: ocorrenciaId,
        criadaEm: DateTime.now(),
      ));
    } catch (e) {
      debugPrint('RealtimeService: falha ao processar sector_added — $e');
    }
  }

  /// Um setor encerrou a parte dele, mas o atendimento pode continuar
  /// com os outros — por isso aqui NÃO marcamos a ocorrência como
  /// finalizada: só registramos o aviso na conversa. Quem fecha o chat
  /// é o evento [SocketEvents.occurrenceFinished], que o backend só
  /// envia quando todos os setores envolvidos encerraram (ver
  /// backend/src/utils/avisosCidadao.js).
  void _aoSetorEncerrado(dynamic data) {
    try {
      final mapa = Map<String, dynamic>.from(data as Map);
      final ocorrenciaId = mapa['ocorrenciaId'] as int;
      final cancelado = mapa['cancelado'] == true;
      final tipoCodigo = mapa['tipo'] as String? ?? mapa['setor'] as String?;
      final setorTitulo = TipoEmergenciaX.fromCodigo(tipoCodigo).titulo;
      final acao = cancelado ? 'cancelou' : 'encerrou';
      // O aviso na conversa NÃO é inserido aqui: o backend grava
      // essa mensagem de sistema e a envia por `new_message` (ver
      // registrarMensagemSistema em backend/src/utils/avisosCidadao.js),
      // para ela sobreviver ao recarregamento do histórico. Inserir
      // localmente também duplicaria o aviso na tela.

      // O status geral (considerando todos os setores) é recalculado no
      // backend — rebusca para a tela refletir se o chat segue aberto.
      occurrenceService.sincronizarOcorrencia(ocorrenciaId);

      // Se ainda há setor atendendo, avisa que o atendimento continua —
      // senão o cidadão pode achar que ficou sem ninguém.
      final encerrouTudo = mapa['atendimentoEncerrado'] == true;
      if (!encerrouTudo) {
        _notificar(Notificacao(
          id: _uuid.v4(),
          tipo: TipoNotificacao.ocorrenciaAtualizada,
          titulo: '$setorTitulo $acao o atendimento',
          descricao: 'Os demais serviços continuam atendendo sua ocorrência.',
          ocorrenciaId: ocorrenciaId,
          criadaEm: DateTime.now(),
        ));
      }
    } catch (e) {
      debugPrint('RealtimeService: falha ao processar sector_finished — $e');
    }
  }

  /// O atendimento foi passado para outro operador (mesmo setor) ou
  /// para outro setor. Não muda o chat nem o status para o cidadão — só
  /// muda quem responde do outro lado, e é isso que o aviso diz.
  void _aoOcorrenciaTransferida(dynamic data) {
    try {
      final mapa = Map<String, dynamic>.from(data as Map);
      final ocorrenciaId = mapa['ocorrenciaId'] as int;
      final operadorNome = mapa['operadorNome'] as String?;

      final setorCodigo = mapa['tipo'] as String? ?? mapa['setor'] as String?;
      final setorTitulo =
          setorCodigo != null ? TipoEmergenciaX.fromCodigo(setorCodigo).titulo : null;

      // Quem passa a atender pode ter mudado de setor — rebusca para o
      // topo do chat mostrar o responsável certo.
      occurrenceService.sincronizarOcorrencia(ocorrenciaId);

      // Transferência de SETOR ainda não tem operador definido — a
      // ocorrência volta para a fila do setor de destino.
      final ondeAgora = setorTitulo != null ? ' ($setorTitulo)' : '';
      final descricao = operadorNome != null
          ? '$operadorNome$ondeAgora passou a cuidar da sua ocorrência.'
          : 'Encaminhado para ${setorTitulo ?? 'outro setor'}. Aguarde um operador assumir.';
      _notificar(Notificacao(
        id: _uuid.v4(),
        tipo: TipoNotificacao.ocorrenciaAtualizada,
        titulo: 'Seu atendimento foi transferido',
        descricao: descricao,
        ocorrenciaId: ocorrenciaId,
        criadaEm: DateTime.now(),
      ));
    } catch (e) {
      debugPrint('RealtimeService: falha ao processar occurrence_transferred — $e');
    }
  }

  /// A central suspendeu ou liberou a conta. O perfil é rebuscado para
  /// o alerta do topo e as ações disponíveis mudarem na hora — sem o
  /// usuário precisar sair e entrar de novo no app.
  void _aoContaAtualizada(dynamic data) {
    try {
      final mapa = Map<String, dynamic>.from(data as Map);
      final suspenso = mapa['suspenso'] == true;

      authService.recarregarPerfil();

      if (!suspenso) {
        _notificar(Notificacao(
          id: _uuid.v4(),
          tipo: TipoNotificacao.ocorrenciaAtualizada,
          titulo: 'Suspensão liberada',
          descricao: 'Sua conta voltou ao normal. Você já pode solicitar atendimento novamente.',
          criadaEm: DateTime.now(),
        ));
      }
    } catch (e) {
      debugPrint('RealtimeService: falha ao processar account_updated — $e');
    }
  }

  void _aoAtualizarOcorrencia(dynamic data) {
    try {
      final mapa = Map<String, dynamic>.from(data as Map);
      final ocorrenciaId = mapa['ocorrenciaId'] as int;
      final status = StatusOcorrenciaX.fromCodigo(mapa['status'] as String);

      final encontrada = occurrenceService.atualizarStatusLocal(ocorrenciaId, status);
      if (!encontrada) occurrenceService.sincronizarOcorrencia(ocorrenciaId);

      // Finalização/cancelamento e "operador assumiu" têm eventos
      // próprios, com avisos mais específicos — notificar aqui também
      // faria o cidadão receber dois pop-ups para a mesma ação.
      const jaAvisadosPorOutroEvento = [
        StatusOcorrencia.finalizada,
        StatusOcorrencia.cancelada,
        StatusOcorrencia.emAtendimento,
      ];
      if (jaAvisadosPorOutroEvento.contains(status)) return;

      _notificar(Notificacao(
        id: _uuid.v4(),
        tipo: TipoNotificacao.ocorrenciaAtualizada,
        titulo: 'Atualização na sua ocorrência',
        descricao: 'O status mudou para "${status.titulo}".',
        ocorrenciaId: ocorrenciaId,
        criadaEm: DateTime.now(),
      ));
    } catch (e) {
      debugPrint('RealtimeService: falha ao processar occurrence_updated — $e');
    }
  }

  void _aoFinalizarOcorrencia(dynamic data) {
    try {
      final mapa = Map<String, dynamic>.from(data as Map);
      final ocorrenciaId = mapa['ocorrenciaId'] as int;
      final operadorNome = mapa['operadorNome'] as String?;
      // O backend manda o status final efetivo: se todos os setores
      // cancelaram, é CANCELADA — avisar "finalizada" nesse caso daria
      // ao cidadão a impressão errada de que houve atendimento.
      final statusFinal = mapa['status'] != null
          ? StatusOcorrenciaX.fromCodigo(mapa['status'] as String)
          : StatusOcorrencia.finalizada;
      final cancelada = statusFinal == StatusOcorrencia.cancelada;

      final encontrada = occurrenceService.atualizarStatusLocal(ocorrenciaId, statusFinal);
      if (!encontrada) occurrenceService.sincronizarOcorrencia(ocorrenciaId);

      // O aviso na conversa NÃO é inserido aqui: o backend grava
      // essa mensagem de sistema e a envia por `new_message` (ver
      // registrarMensagemSistema em backend/src/utils/avisosCidadao.js),
      // para ela sobreviver ao recarregamento do histórico. Inserir
      // localmente também duplicaria o aviso na tela.

      _notificar(Notificacao(
        id: _uuid.v4(),
        tipo: TipoNotificacao.ocorrenciaFinalizada,
        titulo: cancelada ? 'Ocorrência cancelada' : 'Ocorrência finalizada',
        descricao: cancelada
            ? (operadorNome != null
                ? 'Seu atendimento foi cancelado por $operadorNome.'
                : 'Seu atendimento foi cancelado pela central.')
            : (operadorNome != null
                ? 'Seu atendimento foi concluído por $operadorNome.'
                : 'Seu atendimento foi concluído pelo operador.'),
        ocorrenciaId: ocorrenciaId,
        criadaEm: DateTime.now(),
      ));
    } catch (e) {
      debugPrint('RealtimeService: falha ao processar occurrence_finished — $e');
    }
  }

  /// Se o backend já envia notificações prontas (evento genérico
  /// `notification`), apenas repassa para a lista — não duplica com os
  /// handlers acima (ver aviso no topo do arquivo).
  void _aoReceberNotificacaoDoBackend(dynamic data) {
    try {
      final mapa = Map<String, dynamic>.from(data as Map);
      _notificar(Notificacao.fromJson(mapa));
    } catch (e) {
      debugPrint('RealtimeService: falha ao processar notification — $e');
    }
  }

  /// A mensagem pode carregar o id numérico da ocorrência diretamente,
  /// ou (dependendo do evento) só o código textual (ex.: "OC-0001") —
  /// nesse caso, resolve o id numérico procurando pelo código na lista
  /// de ocorrências já carregadas.
  int? _resolverIdOcorrencia(Map<String, dynamic> mapaEvento, Map<String, dynamic> mapaMensagem) {
    final direto = mapaMensagem['ocorrenciaId'] ?? mapaEvento['ocorrenciaId'];
    if (direto is int) return direto;

    final codigo = mapaEvento['ocorrenciaCodigo'] ?? mapaEvento['codigo'] ?? direto;
    if (codigo is String) {
      final encontrada = occurrenceService.ocorrencias.where((o) => o.codigo == codigo);
      if (encontrada.isNotEmpty) return encontrada.first.id;
    }
    return null;
  }

  Mensagem _comUrlAbsoluta(Mensagem m) {
    if (m.imagemUrl == null) return m;
    return Mensagem(
      id: m.id,
      ocorrenciaId: m.ocorrenciaId,
      autor: m.autor,
      nomeAutor: m.nomeAutor,
      setorAutor: m.setorAutor,
      texto: m.texto,
      imagemUrl: AppConfig.resolverUrlArquivo(m.imagemUrl!),
      horario: m.horario,
      status: m.status,
    );
  }
}
