import 'package:flutter/foundation.dart';
import 'api_service.dart';

/// Nível de severidade de um evento de log.
enum NivelLog { info, aviso, erro }

/// Serviço centralizado de logs de acesso e monitoramento.
///
/// Registra eventos importantes (login, logout, criação de ocorrência,
/// erros de localização, falhas de rede, etc.) e envia para o backend,
/// para que a equipe possa monitorar o uso e a saúde do app de um único
/// lugar (painel/monitoramento no servidor).
///
/// ATENÇÃO: ajuste o endpoint '/logs' abaixo para o caminho real do seu
/// backend, caso o nome/rota seja diferente. O envio nunca lança exceção
/// para quem chamou — uma falha ao registrar o log não pode, em hipótese
/// alguma, quebrar a ação que estava sendo executada pelo usuário.
///
/// Implementado como singleton (em vez de um Provider) de propósito: os
/// serviços que precisam registrar logs (AuthService, OccurrenceService,
/// LocationService, etc.) não têm sempre um BuildContext à mão, e logging
/// é uma preocupação transversal — não faz sentido "assistir" (watch) a
/// esse serviço em nenhuma tela.
class LoggingService {
  LoggingService._();
  static final LoggingService instance = LoggingService._();

  final ApiService _api = ApiService.instance;

  /// Id do usuário autenticado no momento, usado para associar os logs a
  /// quem estava usando o app. Atualizado pelo AuthService no
  /// login/logout — ver [definirUsuario].
  int? _usuarioId;

  void definirUsuario(int? usuarioId) {
    _usuarioId = usuarioId;
  }

  Future<void> info(String categoria, String mensagem, [Map<String, dynamic>? detalhes]) =>
      _registrar(NivelLog.info, categoria, mensagem, detalhes);

  Future<void> aviso(String categoria, String mensagem, [Map<String, dynamic>? detalhes]) =>
      _registrar(NivelLog.aviso, categoria, mensagem, detalhes);

  Future<void> erro(String categoria, String mensagem, [Map<String, dynamic>? detalhes]) =>
      _registrar(NivelLog.erro, categoria, mensagem, detalhes);

  Future<void> _registrar(
    NivelLog nivel,
    String categoria,
    String mensagem,
    Map<String, dynamic>? detalhes,
  ) async {
    // Sempre imprime no console local também — útil durante o
    // desenvolvimento e como registro mesmo se o envio ao backend falhar.
    debugPrint('[LOG:${nivel.name}] [$categoria] $mensagem${detalhes != null ? ' — $detalhes' : ''}');

    final evento = {
      'nivel': nivel.name,
      'categoria': categoria,
      'mensagem': mensagem,
      'usuarioId': _usuarioId,
      'plataforma': kIsWeb ? 'web' : defaultTargetPlatform.name,
      'timestamp': DateTime.now().toIso8601String(),
      if (detalhes != null) 'detalhes': detalhes,
    };

    try {
      // auth:false — os logs precisam ser enviados mesmo em situações sem
      // sessão válida (ex.: falha de login), então não dependemos de
      // token; o usuarioId (quando existir) já vai no corpo da requisição.
      await _api.post('/logs', evento, auth: false);
    } catch (_) {
      // Uma falha ao enviar o log nunca deve interromper o fluxo do
      // usuário — apenas ignoramos e seguimos.
    }
  }
}
