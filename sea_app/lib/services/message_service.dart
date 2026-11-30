import 'package:flutter/foundation.dart';
import 'package:uuid/uuid.dart';
import '../models/mensagem.dart';
import '../utils/constants.dart';
import 'api_service.dart';

/// Serviço responsável pelo histórico e envio de mensagens do chat entre
/// cidadão e operador.
///
/// Histórico e envio passam pela API REST do backend do SEA (ver
/// backend/src/routes/app-ocorrencias.routes.js); mensagens do operador
/// chegam em tempo real por Socket.IO — mas a conexão em si é gerenciada
/// pelo [RealtimeService] (uma única conexão para o app inteiro, viva
/// durante toda a sessão), que repassa as mensagens recebidas para cá
/// através de [receberMensagemRemota].
class MessageService extends ChangeNotifier {
  final _api = ApiService.instance;
  final _uuid = const Uuid();

  final Map<int, List<Mensagem>> _mensagensPorOcorrencia = {};

  List<Mensagem> mensagensDe(int ocorrenciaId) =>
      List.unmodifiable(_mensagensPorOcorrencia[ocorrenciaId] ?? []);

  /// Ids das ocorrências cujo histórico já foi carregado nesta sessão —
  /// usado para recarregar apenas essas conversas depois de uma
  /// reconexão do socket (ver [RealtimeService.ressincronizar]), já que
  /// mensagens podem ter chegado enquanto o app estava sem conexão.
  Iterable<int> get ocorrenciasCarregadas => _mensagensPorOcorrencia.keys;

  Future<void> carregarHistorico(int ocorrenciaId) async {
    final json = await _api.get('/app/ocorrencias/$ocorrenciaId/mensagens') as List;
    final doServidor = json.map((e) => _comUrlAbsoluta(Mensagem.fromJson(e))).toList();

    // Mensagens que ainda estão saindo (ou que falharam) só existem
    // localmente — se simplesmente substituíssemos a lista pelo que veio
    // do servidor, elas sumiriam da tela no meio de uma ressincronização
    // (ver [RealtimeService.ressincronizar]), e o usuário perderia o
    // rascunho/o aviso de falha sem entender o motivo.
    final pendentes = (_mensagensPorOcorrencia[ocorrenciaId] ?? [])
        .where((m) => m.status == StatusEnvio.enviando || m.status == StatusEnvio.falhou)
        .where((local) => !doServidor.any((s) => s.id == local.id))
        .toList();

    _mensagensPorOcorrencia[ocorrenciaId] = [...doServidor, ...pendentes];
    notifyListeners();
  }

  Future<void> enviarTexto(int ocorrenciaId, String texto) async {
    final idTemporario = _uuid.v4();
    _adicionarMensagem(
      ocorrenciaId,
      Mensagem(
        id: idTemporario,
        ocorrenciaId: ocorrenciaId,
        autor: AutorMensagem.cidadao,
        texto: texto,
        horario: DateTime.now(),
        status: StatusEnvio.enviando,
      ),
    );

    try {
      final json = await _api.post('/app/ocorrencias/$ocorrenciaId/mensagens', {'texto': texto});
      final confirmada = Mensagem.fromJson(json);
      _substituirMensagem(ocorrenciaId, idTemporario, confirmada);
    } catch (e) {
      _marcarFalha(ocorrenciaId, idTemporario);
      rethrow;
    }
  }

  /// Envia uma imagem já capturada/selecionada (ver [image_picker] nas telas).
  Future<void> enviarImagem(int ocorrenciaId, String caminhoLocal) async {
    final idTemporario = _uuid.v4();
    _adicionarMensagem(
      ocorrenciaId,
      Mensagem(
        id: idTemporario,
        ocorrenciaId: ocorrenciaId,
        autor: AutorMensagem.cidadao,
        imagemUrl: caminhoLocal,
        horario: DateTime.now(),
        status: StatusEnvio.enviando,
      ),
    );

    try {
      final json = await _api.uploadFile('/app/ocorrencias/$ocorrenciaId/mensagens/imagem', 'imagem', caminhoLocal);
      final confirmada = _comUrlAbsoluta(Mensagem.fromJson(json));
      _substituirMensagem(ocorrenciaId, idTemporario, confirmada);
    } catch (e) {
      _marcarFalha(ocorrenciaId, idTemporario);
      rethrow;
    }
  }

  /// Chamado pelo [RealtimeService] quando uma mensagem chega em tempo
  /// real (do operador, ou de outro dispositivo logado com a mesma
  /// conta) — nunca chamado diretamente pelas telas.
  void receberMensagemRemota(Mensagem mensagem) {
    final existentes = _mensagensPorOcorrencia[mensagem.ocorrenciaId] ?? [];
    // Evita duplicar o eco de uma mensagem que o próprio cidadão acabou
    // de enviar (já adicionada otimisticamente em enviarTexto/enviarImagem).
    if (existentes.any((m) => m.id == mensagem.id)) return;
    _adicionarMensagem(mensagem.ocorrenciaId, mensagem);
  }

  /// Insere uma mensagem de sistema no chat (ex.: "Operador Ana assumiu
  /// o atendimento", "SAMU foi adicionado ao atendimento", "Ocorrência
  /// finalizada") — chamado pelo [RealtimeService] quando eventos de
  /// status chegam em tempo real, para o cidadão ver essas mudanças
  /// diretamente na conversa, e não só como notificação separada.
  void receberMensagemDeSistema(int ocorrenciaId, String texto) {
    _adicionarMensagem(
      ocorrenciaId,
      Mensagem(
        id: _uuid.v4(),
        ocorrenciaId: ocorrenciaId,
        autor: AutorMensagem.sistema,
        texto: texto,
        horario: DateTime.now(),
        status: StatusEnvio.enviada,
      ),
    );
  }

  /// Backend devolve caminhos relativos para arquivos (ex.:
  /// "/uploads/chat/foo.jpg") — converte para URL absoluta antes de
  /// guardar, para os widgets de imagem (ver [message_bubble.dart])
  /// saberem que devem usar `NetworkImage` em vez de arquivo local.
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

  void _adicionarMensagem(int ocorrenciaId, Mensagem mensagem) {
    _mensagensPorOcorrencia.putIfAbsent(ocorrenciaId, () => []);
    _mensagensPorOcorrencia[ocorrenciaId]!.add(mensagem);
    notifyListeners();
  }

  void _substituirMensagem(int ocorrenciaId, String idTemporario, Mensagem confirmada) {
    final lista = _mensagensPorOcorrencia[ocorrenciaId];
    if (lista == null) return;
    final indice = lista.indexWhere((m) => m.id == idTemporario);
    if (indice == -1) {
      lista.add(confirmada);
    } else {
      lista[indice] = confirmada;
    }
    notifyListeners();
  }

  void _marcarFalha(int ocorrenciaId, String idTemporario) {
    final lista = _mensagensPorOcorrencia[ocorrenciaId];
    if (lista == null) return;
    final indice = lista.indexWhere((m) => m.id == idTemporario);
    if (indice != -1) lista[indice].status = StatusEnvio.falhou;
    notifyListeners();
  }
}
