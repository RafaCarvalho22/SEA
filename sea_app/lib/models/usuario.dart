class Usuario {
  final int id;
  final String nomeCompleto;
  final String cpf;
  final DateTime dataNascimento;
  final String email;
  final String telefone;
  final String? fotoUrl;

  // ---- Informações médicas (opcionais) ----
  // Preenchidas pelo próprio cidadão no perfil, para que o operador e a
  // equipe de atendimento já tenham essas informações em mãos em caso de
  // emergência.
  final String? tipoSanguineo;
  final String? alergias;
  final String? alergiasMedicamentos;
  final String? doencas;

  // ---- Situação da conta ----
  // Conta suspensa continua entrando no app, mas só para consultar
  // histórico, notificações e perfil (ver backend/src/utils/contas.js).
  final bool suspenso;
  final String? motivoSuspensao;
  final DateTime? suspensoEm;
  /// Até quando a coordenação tem para revisar a suspensão.
  final DateTime? prazoRevisaoEm;
  /// Texto pronto vindo do backend, já com motivo, prazo e os telefones
  /// de emergência — usado no alerta do topo.
  final String? mensagemSuspensao;

  /// Idioma em que o cidadão conversa no chat. As mensagens do operador
  /// em outro idioma chegam traduzidas (ver backend/src/lib/traducao.js).
  final String idiomaChat;
  /// Ocorrência que originou a suspensão (quando partiu de um chamado).
  final int? suspensoOcorrenciaId;
  final String? suspensoOcorrenciaCodigo;

  Usuario({
    required this.id,
    required this.nomeCompleto,
    required this.cpf,
    required this.dataNascimento,
    required this.email,
    required this.telefone,
    this.fotoUrl,
    this.tipoSanguineo,
    this.alergias,
    this.alergiasMedicamentos,
    this.doencas,
    this.suspenso = false,
    this.motivoSuspensao,
    this.suspensoEm,
    this.prazoRevisaoEm,
    this.mensagemSuspensao,
    this.idiomaChat = 'pt-BR',
    this.suspensoOcorrenciaId,
    this.suspensoOcorrenciaCodigo,
  });

  String get primeiroNome => nomeCompleto.split(' ').first;

  factory Usuario.fromJson(Map<String, dynamic> json) {
    return Usuario(
      id: json['id'] as int,
      nomeCompleto: json['nomeCompleto'] as String,
      cpf: json['cpf'] as String,
      dataNascimento: DateTime.parse(json['dataNascimento'] as String),
      email: json['email'] as String,
      telefone: json['telefone'] as String,
      fotoUrl: json['fotoUrl'] as String?,
      tipoSanguineo: json['tipoSanguineo'] as String?,
      alergias: json['alergias'] as String?,
      alergiasMedicamentos: json['alergiasMedicamentos'] as String?,
      doencas: json['doencas'] as String?,
      suspenso: json['suspenso'] == true,
      motivoSuspensao: json['motivoSuspensao'] as String?,
      suspensoEm: json['suspensoEm'] != null ? DateTime.parse(json['suspensoEm'] as String) : null,
      prazoRevisaoEm:
          json['prazoRevisaoEm'] != null ? DateTime.parse(json['prazoRevisaoEm'] as String) : null,
      mensagemSuspensao: json['mensagemSuspensao'] as String?,
      idiomaChat: json['idiomaChat'] as String? ?? 'pt-BR',
      suspensoOcorrenciaId: json['suspensoOcorrenciaId'] as int?,
      suspensoOcorrenciaCodigo: json['suspensoOcorrenciaCodigo'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'nomeCompleto': nomeCompleto,
      'cpf': cpf,
      'dataNascimento': dataNascimento.toIso8601String(),
      'email': email,
      'telefone': telefone,
      'fotoUrl': fotoUrl,
      'tipoSanguineo': tipoSanguineo,
      'alergias': alergias,
      'alergiasMedicamentos': alergiasMedicamentos,
      'doencas': doencas,
      'suspenso': suspenso,
      'motivoSuspensao': motivoSuspensao,
      'suspensoEm': suspensoEm?.toIso8601String(),
      'prazoRevisaoEm': prazoRevisaoEm?.toIso8601String(),
      'mensagemSuspensao': mensagemSuspensao,
      'idiomaChat': idiomaChat,
      'suspensoOcorrenciaId': suspensoOcorrenciaId,
      'suspensoOcorrenciaCodigo': suspensoOcorrenciaCodigo,
    };
  }

  Usuario copyWith({
    String? nomeCompleto,
    String? email,
    String? telefone,
    String? fotoUrl,
    String? tipoSanguineo,
    String? alergias,
    String? alergiasMedicamentos,
    String? doencas,
  }) {
    return Usuario(
      id: id,
      nomeCompleto: nomeCompleto ?? this.nomeCompleto,
      cpf: cpf,
      dataNascimento: dataNascimento,
      email: email ?? this.email,
      telefone: telefone ?? this.telefone,
      fotoUrl: fotoUrl ?? this.fotoUrl,
      tipoSanguineo: tipoSanguineo ?? this.tipoSanguineo,
      alergias: alergias ?? this.alergias,
      alergiasMedicamentos: alergiasMedicamentos ?? this.alergiasMedicamentos,
      doencas: doencas ?? this.doencas,
      suspenso: suspenso,
      motivoSuspensao: motivoSuspensao,
      suspensoEm: suspensoEm,
      prazoRevisaoEm: prazoRevisaoEm,
      mensagemSuspensao: mensagemSuspensao,
      idiomaChat: idiomaChat,
      suspensoOcorrenciaId: suspensoOcorrenciaId,
      suspensoOcorrenciaCodigo: suspensoOcorrenciaCodigo,
    );
  }
}
