import 'package:flutter/foundation.dart';
import '../models/notificacao.dart';
import 'api_service.dart';

/// Notificações do cidadão logado — geradas pelo painel do operador
/// (assumir/finalizar/cancelar atendimento, nova mensagem) e consultadas
/// pelo app via backend/src/routes/app-notificacoes.routes.js.
class NotificationService extends ChangeNotifier {
  final _api = ApiService.instance;

  List<Notificacao> _notificacoes = [];

  List<Notificacao> get notificacoes =>
      List.unmodifiable(_notificacoes..sort((a, b) => b.criadaEm.compareTo(a.criadaEm)));

  int get naoLidas => _notificacoes.where((n) => !n.lida).length;

  Future<void> carregar() async {
    final json = await _api.get('/app/notificacoes') as List;
    _notificacoes = json.map((e) => Notificacao.fromJson(e)).toList();
    notifyListeners();
  }

  /// Usado quando um evento em tempo real (Socket.IO) precisa aparecer
  /// imediatamente na lista, sem esperar o próximo [carregar].
  void adicionar(Notificacao notificacao) {
    _notificacoes.add(notificacao);
    notifyListeners();
  }

  /// Marca todas as notificações como lidas de uma vez.
  ///
  /// Atualiza a lista local antes da chamada de rede para a tela
  /// responder na hora; se a requisição falhar, desfaz para a tela não
  /// mentir sobre o que está lido no servidor.
  Future<void> marcarTodasComoLidas() async {
    final naoLidasAntes = _notificacoes.where((n) => !n.lida).toList();
    if (naoLidasAntes.isEmpty) return;

    for (final n in naoLidasAntes) {
      n.lida = true;
    }
    notifyListeners();

    try {
      await _api.patch('/app/notificacoes/lidas', {});
    } catch (_) {
      for (final n in naoLidasAntes) {
        n.lida = false;
      }
      notifyListeners();
      rethrow;
    }
  }

  Future<void> marcarComoLida(String id) async {
    final n = _notificacoes.where((e) => e.id == id);
    if (n.isEmpty) return;
    n.first.lida = true;
    notifyListeners();
    try {
      await _api.patch('/app/notificacoes/$id/lida', {});
    } catch (_) {
      // Mantém marcado como lido localmente; será resolvido no próximo carregar().
    }
  }
}
