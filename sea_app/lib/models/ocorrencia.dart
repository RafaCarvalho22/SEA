import '../utils/constants.dart';

class Ocorrencia {
  final int id;
  final String codigo; // Ex: SEA-000123
  final TipoEmergencia tipo;
  final String descricao;
  final double latitude;
  final double longitude;
  final String? enderecoAproximado;
  final String? categoriaChamado;
  final GrauCriticidade? grauCriticidade;
  StatusOcorrencia status;
  final int usuarioId;
  String? operadorNome;
  final DateTime criadaEm;
  DateTime? finalizadaEm;

  Ocorrencia({
    required this.id,
    required this.codigo,
    required this.tipo,
    required this.descricao,
    required this.latitude,
    required this.longitude,
    this.enderecoAproximado,
    this.categoriaChamado,
    this.grauCriticidade,
    required this.status,
    required this.usuarioId,
    this.operadorNome,
    required this.criadaEm,
    this.finalizadaEm,
  });

  bool get emAberto =>
      status == StatusOcorrencia.aguardando ||
      status == StatusOcorrencia.emAtendimento;

  factory Ocorrencia.fromJson(Map<String, dynamic> json) {
    return Ocorrencia(
      id: json['id'] as int,
      codigo: json['codigo'] as String,
      tipo: TipoEmergencia.values.firstWhere(
        (t) => t.codigo == json['tipo'],
        orElse: () => TipoEmergencia.outro,
      ),
      descricao: json['descricao'] as String? ?? '',
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      enderecoAproximado: json['enderecoAproximado'] as String?,
      categoriaChamado: json['categoriaChamado'] as String?,
      grauCriticidade: json['grauCriticidade'] != null
          ? GrauCriticidadeX.fromCodigo(json['grauCriticidade'] as String)
          : null,
      status: StatusOcorrenciaX.fromCodigo(json['status'] as String),
      usuarioId: json['usuarioId'] as int,
      operadorNome: json['operadorNome'] as String?,
      criadaEm: DateTime.parse(json['criadaEm'] as String),
      finalizadaEm: json['finalizadaEm'] != null
          ? DateTime.parse(json['finalizadaEm'] as String)
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'codigo': codigo,
      'tipo': tipo.codigo,
      'descricao': descricao,
      'latitude': latitude,
      'longitude': longitude,
      'enderecoAproximado': enderecoAproximado,
      'categoriaChamado': categoriaChamado,
      'grauCriticidade': grauCriticidade?.codigo,
      'status': status.codigo,
      'usuarioId': usuarioId,
      'operadorNome': operadorNome,
      'criadaEm': criadaEm.toIso8601String(),
      'finalizadaEm': finalizadaEm?.toIso8601String(),
    };
  }
}
