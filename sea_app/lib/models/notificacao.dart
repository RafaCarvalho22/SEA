enum TipoNotificacao { novaMensagem, ocorrenciaFinalizada, ocorrenciaAtualizada, operadorAssumiu }

extension TipoNotificacaoX on TipoNotificacao {
  String get emoji {
    switch (this) {
      case TipoNotificacao.novaMensagem:
        return '🔔';
      case TipoNotificacao.ocorrenciaFinalizada:
        return '✅';
      case TipoNotificacao.ocorrenciaAtualizada:
        return '📋';
      case TipoNotificacao.operadorAssumiu:
        return '👨‍💻';
    }
  }
}

class Notificacao {
  final String id;
  final TipoNotificacao tipo;
  final String titulo;
  final String descricao;
  final int? ocorrenciaId;
  final DateTime criadaEm;
  bool lida;

  Notificacao({
    required this.id,
    required this.tipo,
    required this.titulo,
    required this.descricao,
    this.ocorrenciaId,
    required this.criadaEm,
    this.lida = false,
  });

  factory Notificacao.fromJson(Map<String, dynamic> json) {
    return Notificacao(
      id: json['id'] as String,
      tipo: TipoNotificacao.values.firstWhere(
        (t) => t.name == json['tipo'],
        orElse: () => TipoNotificacao.ocorrenciaAtualizada,
      ),
      titulo: json['titulo'] as String,
      descricao: json['descricao'] as String,
      ocorrenciaId: json['ocorrenciaId'] as int?,
      criadaEm: DateTime.parse(json['criadaEm'] as String),
      lida: json['lida'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'tipo': tipo.name,
      'titulo': titulo,
      'descricao': descricao,
      'ocorrenciaId': ocorrenciaId,
      'criadaEm': criadaEm.toIso8601String(),
      'lida': lida,
    };
  }
}
