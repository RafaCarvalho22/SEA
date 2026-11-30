import 'package:flutter/foundation.dart';
import '../models/ocorrencia.dart';
import '../utils/constants.dart';
import 'api_service.dart';
import 'logging_service.dart';

/// Serviço responsável pelo ciclo de vida das ocorrências:
/// criação, consulta, histórico e atualização de status.
///
/// Consome as rotas do app mobile no backend do SEA — ver
/// backend/src/routes/app-ocorrencias.routes.js e
/// backend/src/controllers/app-ocorrencias.controller.js.
class OccurrenceService extends ChangeNotifier {
  final _api = ApiService.instance;

  List<Ocorrencia> _ocorrencias = [];
  bool _carregando = false;

  List<Ocorrencia> get ocorrencias => List.unmodifiable(_ocorrencias);
  bool get carregando => _carregando;

  List<Ocorrencia> get emAndamento =>
      _ocorrencias.where((o) => o.emAberto).toList()
        ..sort((a, b) => b.criadaEm.compareTo(a.criadaEm));

  List<Ocorrencia> get finalizadas =>
      _ocorrencias.where((o) => !o.emAberto).toList()
        ..sort((a, b) => b.criadaEm.compareTo(a.criadaEm));

  /// Ocorrência em aberto mais recente (usada para "continuar atendimento").
  Ocorrencia? get ocorrenciaEmAbertoRecente {
    final abertas = emAndamento;
    return abertas.isEmpty ? null : abertas.first;
  }

  /// [silencioso] evita ligar o estado de carregamento — usado nas
  /// ressincronizações automáticas em segundo plano (reconexão do
  /// socket, volta do segundo plano, polling), para a tela não piscar um
  /// spinner por cima de dados que já estão visíveis.
  Future<void> carregarOcorrencias({bool silencioso = false}) async {
    if (!silencioso) _setCarregando(true);
    try {
      final json = await _api.get('/app/ocorrencias') as List;
      _ocorrencias = json.map((e) => Ocorrencia.fromJson(e)).toList();
      if (silencioso) notifyListeners();
    } finally {
      if (!silencioso) _setCarregando(false);
    }
  }

  Future<Ocorrencia> criarOcorrencia({
    required TipoEmergencia tipo,
    required double latitude,
    required double longitude,
    String? enderecoAproximado,
    String descricao = '',
    String? categoriaChamado,
    GrauCriticidade? grauCriticidade,
    required int usuarioId,
  }) async {
    try {
      // usuarioId não é enviado: o backend identifica o cidadão pelo
      // token de autenticação (ver autenticarCidadao.js) e preenche o
      // campo a partir da própria sessão.
      final json = await _api.post('/app/ocorrencias', {
        'tipo': tipo.codigo,
        'descricao': descricao,
        'latitude': latitude,
        'longitude': longitude,
        'enderecoAproximado': enderecoAproximado,
        'categoriaChamado': categoriaChamado,
        'grauCriticidade': grauCriticidade?.codigo,
      });
      final nova = Ocorrencia.fromJson(json);
      _ocorrencias.insert(0, nova);
      notifyListeners();
      LoggingService.instance.info('ocorrencia', 'Ocorrência criada com sucesso', {
        'ocorrenciaId': nova.id,
        'tipo': tipo.codigo,
        'grauCriticidade': grauCriticidade?.codigo,
      });
      return nova;
    } catch (e) {
      LoggingService.instance.erro('ocorrencia', 'Falha ao criar ocorrência', {
        'tipo': tipo.codigo,
        'erro': e.toString(),
      });
      rethrow;
    }
  }

  /// Envia uma foto de evidência vinculada à ocorrência (tirada durante a
  /// descrição da emergência, antes do atendimento começar).
  Future<void> enviarImagemEvidencia(int ocorrenciaId, String caminhoLocal) async {
    await _api.uploadFile('/app/ocorrencias/$ocorrenciaId/imagens', 'imagem', caminhoLocal);
  }

  Future<Ocorrencia> buscarPorId(int id) async {
    final json = await _api.get('/app/ocorrencias/$id');
    final ocorrencia = Ocorrencia.fromJson(json);
    _upsert(ocorrencia);
    return ocorrencia;
  }

  /// Rebusca uma ocorrência no backend e atualiza a cópia local.
  ///
  /// Usado quando chega um evento em tempo real sobre uma ocorrência que
  /// ainda não está na lista em memória (ex.: criada em outro dispositivo,
  /// ou o app ainda não tinha carregado a lista) — sem isso, o evento
  /// seria silenciosamente descartado e a tela ficaria desatualizada até
  /// um recarregamento manual.
  Future<void> sincronizarOcorrencia(int id) async {
    try {
      await buscarPorId(id);
    } catch (e) {
      debugPrint('OccurrenceService: falha ao sincronizar ocorrência $id — $e');
    }
  }

  /// Insere a ocorrência, ou substitui a versão local se já existir.
  void _upsert(Ocorrencia ocorrencia) {
    final index = _ocorrencias.indexWhere((o) => o.id == ocorrencia.id);
    if (index == -1) {
      _ocorrencias.insert(0, ocorrencia);
    } else {
      _ocorrencias[index] = ocorrencia;
    }
    notifyListeners();
  }

  /// Chamado quando o evento de socket `occurrence_updated` /
  /// `operator_assigned` / `occurrence_finished` chega.
  ///
  /// Retorna `false` quando a ocorrência não está na lista local — nesse
  /// caso quem chamou deve buscar do backend (ver
  /// [sincronizarOcorrencia]), senão a atualização se perderia.
  bool atualizarStatusLocal(int ocorrenciaId, StatusOcorrencia novoStatus, {String? operadorNome}) {
    final index = _ocorrencias.indexWhere((o) => o.id == ocorrenciaId);
    if (index == -1) return false;
    _ocorrencias[index].status = novoStatus;
    if (operadorNome != null) {
      _ocorrencias[index].operadorNome = operadorNome;
    }
    if (novoStatus == StatusOcorrencia.finalizada) {
      _ocorrencias[index].finalizadaEm = DateTime.now();
    }
    notifyListeners();
    return true;
  }

  void _setCarregando(bool valor) {
    _carregando = valor;
    notifyListeners();
  }
}
