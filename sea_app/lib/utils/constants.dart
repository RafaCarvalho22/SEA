import 'package:flutter/foundation.dart' show kIsWeb;

/// Configurações globais do aplicativo SEA.
///
/// IMPORTANTE: altere [apiBaseUrl] conforme o ambiente:
/// - Web (Chrome/navegador) -> http://localhost:3000/api
/// - Android Emulator -> http://10.0.2.2:3000/api
/// - Dispositivo físico na mesma rede -> http://SEU_IP_LOCAL:3000/api
/// - Produção -> https://api.sea.com.br/api
class AppConfig {
  AppConfig._();

  /// URL base da API REST (Node.js + Express + Prisma + PostgreSQL).
  ///
  /// Na web, `10.0.2.2` (alias do emulador Android) não existe, então o
  /// padrão nesse caso é `localhost`. Em qualquer ambiente, você pode
  /// sobrescrever com `--dart-define=API_BASE_URL=...`.
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: kIsWeb ? 'http://localhost:3000/api' : 'http://10.0.2.2:3000/api',
  );

  /// Base para montar a URL completa de arquivos enviados (fotos de
  /// perfil, evidências e imagens do chat), que o backend serve fora
  /// do prefixo /api (ex.: apiBaseUrl + "/uploads/chat/foo.jpg").
  static String get filesBaseUrl => apiBaseUrl.replaceFirst(RegExp(r'/api/?$'), '');

  /// Converte um caminho relativo devolvido pelo backend (ex.:
  /// "/uploads/chat/foo.jpg") em uma URL absoluta. URLs que já são
  /// absolutas (http/https) são retornadas sem alteração.
  static String resolverUrlArquivo(String caminho) =>
      caminho.startsWith('http') ? caminho : '$filesBaseUrl$caminho';

  /// URL base do servidor de WebSocket / Socket.IO (central do operador).
  static const String socketBaseUrl = String.fromEnvironment(
    'SOCKET_BASE_URL',
    defaultValue: kIsWeb ? 'http://localhost:3000' : 'http://10.0.2.2:3000',
  );

  /// Ativa o uso de dados mockados em vez da API real.
  /// Backend (SEA-OPERADOR) já está conectado — mantenha `false`.
  static const bool useMocks = false;

  static const Duration httpTimeout = Duration(seconds: 15);
}

/// Chaves usadas no armazenamento seguro (flutter_secure_storage).
class StorageKeys {
  StorageKeys._();
  static const String authToken = 'sea_auth_token';
  static const String userId = 'sea_user_id';
  static const String settings = 'sea_settings';
}

/// Informações de versão do app, exibidas na tela de Configurações.
/// Mantenha em sincronia com o campo `version` do pubspec.yaml.
class AppInfo {
  AppInfo._();
  static const String versaoApp = '1.4.1';
  static const String numeroBuild = '15';
}

/// Tipos de emergência suportados pelo SEA.
enum TipoEmergencia {
  policia,
  samu,
  bombeiros,
  defesaCivil,
  direitosHumanos,
  delegaciaMulher,
  disqueDenuncia,
  policiaRodoviariaFederal,
  policiaFederal,
  policiaCivil,
  policiaRodoviariaEstadual,
  outro,
}

extension TipoEmergenciaX on TipoEmergencia {
  static TipoEmergencia fromCodigo(String? codigo) {
    return TipoEmergencia.values.firstWhere(
      (t) => t.codigo == codigo,
      orElse: () => TipoEmergencia.outro,
    );
  }

  String get codigo {
    switch (this) {
      case TipoEmergencia.policia:
        return 'POLICIA';
      case TipoEmergencia.samu:
        return 'MEDICA';
      case TipoEmergencia.bombeiros:
        return 'BOMBEIROS';
      case TipoEmergencia.defesaCivil:
        return 'DEFESA_CIVIL';
      case TipoEmergencia.direitosHumanos:
        return 'DIREITOS_HUMANOS';
      case TipoEmergencia.delegaciaMulher:
        return 'DELEGACIA_MULHER';
      case TipoEmergencia.disqueDenuncia:
        return 'DISQUE_DENUNCIA';
      case TipoEmergencia.policiaRodoviariaFederal:
        return 'PRF';
      case TipoEmergencia.policiaFederal:
        return 'POLICIA_FEDERAL';
      case TipoEmergencia.policiaCivil:
        return 'POLICIA_CIVIL';
      case TipoEmergencia.policiaRodoviariaEstadual:
        return 'PRE';
      case TipoEmergencia.outro:
        return 'OUTRO';
    }
  }

  String get titulo {
    switch (this) {
      case TipoEmergencia.policia:
        return 'Polícia';
      case TipoEmergencia.samu:
        return 'SAMU';
      case TipoEmergencia.bombeiros:
        return 'Bombeiros';
      case TipoEmergencia.defesaCivil:
        return 'Defesa Civil';
      case TipoEmergencia.direitosHumanos:
        return 'Secretaria dos Direitos Humanos';
      case TipoEmergencia.delegaciaMulher:
        return 'Delegacia da Mulher';
      case TipoEmergencia.disqueDenuncia:
        return 'Disque-Denúncia';
      case TipoEmergencia.policiaRodoviariaFederal:
        return 'Polícia Rodoviária Federal';
      case TipoEmergencia.policiaFederal:
        return 'Polícia Federal';
      case TipoEmergencia.policiaCivil:
        return 'Polícia Civil';
      case TipoEmergencia.policiaRodoviariaEstadual:
        return 'Polícia Rodoviária Estadual';
      case TipoEmergencia.outro:
        return 'Outro';
    }
  }

  String get descricao {
    switch (this) {
      case TipoEmergencia.policia:
        return 'Emergências relacionadas à segurança pública.';
      case TipoEmergencia.samu:
        return 'Emergências médicas.';
      case TipoEmergencia.bombeiros:
        return 'Incêndios, acidentes, resgates e outras situações.';
      case TipoEmergencia.defesaCivil:
        return 'Situações relacionadas a riscos e desastres.';
      case TipoEmergencia.direitosHumanos:
        return 'Violações de direitos humanos e situações de vulnerabilidade social.';
      case TipoEmergencia.delegaciaMulher:
        return 'Violência doméstica e crimes contra a mulher.';
      case TipoEmergencia.disqueDenuncia:
        return 'Denúncias anônimas de crimes e atividades ilícitas.';
      case TipoEmergencia.policiaRodoviariaFederal:
        return 'Emergências e acidentes em rodovias federais.';
      case TipoEmergencia.policiaFederal:
        return 'Crimes de competência federal, fronteiras e imigração.';
      case TipoEmergencia.policiaCivil:
        return 'Investigação de crimes e registro de boletim de ocorrência.';
      case TipoEmergencia.policiaRodoviariaEstadual:
        return 'Emergências e acidentes em rodovias estaduais.';
      case TipoEmergencia.outro:
        return 'Quando a situação não se encaixa nas categorias anteriores.';
    }
  }

  String get emoji {
    switch (this) {
      case TipoEmergencia.policia:
        return '🚓';
      case TipoEmergencia.samu:
        return '🚑';
      case TipoEmergencia.bombeiros:
        return '🚒';
      case TipoEmergencia.defesaCivil:
        return '🛟';
      case TipoEmergencia.direitosHumanos:
        return '⚖️';
      case TipoEmergencia.delegaciaMulher:
        return '🚺';
      case TipoEmergencia.disqueDenuncia:
        return '📞';
      case TipoEmergencia.policiaRodoviariaFederal:
        return '🛣️';
      case TipoEmergencia.policiaFederal:
        return '🛂';
      case TipoEmergencia.policiaCivil:
        return '🕵️';
      case TipoEmergencia.policiaRodoviariaEstadual:
        return '🚨';
      case TipoEmergencia.outro:
        return '❓';
    }
  }

  /// Categorias específicas de chamado para este tipo de emergência —
  /// ajudam o cidadão a confirmar que está escolhendo o serviço certo, e
  /// preenchem automaticamente um modelo de descrição ao serem tocadas
  /// (ver [OccurrenceConfirmScreen]). Sempre inclui, ao final, uma opção
  /// de "Dúvidas / Informações" para quem só quer uma informação, sem
  /// que seja uma emergência em andamento.
  List<CategoriaChamado> get categorias => [..._categoriasEspecificas, _categoriaDuvidas];

  static const CategoriaChamado _categoriaDuvidas = CategoriaChamado(
    'Dúvidas / Informações',
    'Dúvidas ou informações: não é uma emergência em andamento, só preciso '
        'de uma informação sobre este serviço.',
    GrauCriticidade.duvida,
  );

  List<CategoriaChamado> get _categoriasEspecificas {
    switch (this) {
      case TipoEmergencia.policia:
        return const [
          CategoriaChamado('Furto', 'Furto: relatar um furto (sem uso de violência ou ameaça).', GrauCriticidade.baixa),
          CategoriaChamado('Roubo', 'Roubo: relatar um roubo (com uso de violência ou ameaça).', GrauCriticidade.alta),
          CategoriaChamado('Perturbação do sossego', 'Perturbação do sossego: som alto, briga de vizinhos ou barulho excessivo.', GrauCriticidade.baixa),
          CategoriaChamado('Briga/agressão', 'Briga ou agressão física em andamento.', GrauCriticidade.alta),
          CategoriaChamado('Porte de arma', 'Pessoa armada ou ameaçando com arma.', GrauCriticidade.alta),
        ];
      case TipoEmergencia.samu:
        return const [
          CategoriaChamado('Parada cardiorrespiratória', 'Parada cardiorrespiratória: pessoa não responde e não respira.', GrauCriticidade.alta),
          CategoriaChamado('Acidente com vítima', 'Acidente de trânsito com pessoa ferida.', GrauCriticidade.alta),
          CategoriaChamado('Mal súbito', 'Mal súbito: desmaio, convulsão ou dificuldade repentina de respirar.', GrauCriticidade.alta),
          CategoriaChamado('Queda com fratura', 'Queda com suspeita de fratura ou lesão grave.', GrauCriticidade.media),
          CategoriaChamado('Trabalho de parto', 'Trabalho de parto em andamento ou complicação na gravidez.', GrauCriticidade.alta),
        ];
      case TipoEmergencia.bombeiros:
        return const [
          CategoriaChamado('Incêndio', 'Incêndio em andamento — descreva o local e o que está pegando fogo.', GrauCriticidade.alta),
          CategoriaChamado('Resgate/salvamento', 'Pessoa presa, ferida ou precisando de resgate.', GrauCriticidade.alta),
          CategoriaChamado('Vazamento de gás', 'Vazamento de gás ou produto químico.', GrauCriticidade.alta),
          CategoriaChamado('Animal preso/em risco', 'Animal preso ou em situação de risco.', GrauCriticidade.media),
          CategoriaChamado('Afogamento', 'Afogamento em andamento ou pessoa em risco na água.', GrauCriticidade.alta),
        ];
      case TipoEmergencia.defesaCivil:
        return const [
          CategoriaChamado('Deslizamento de terra', 'Deslizamento de terra ou risco de deslizamento.', GrauCriticidade.alta),
          CategoriaChamado('Enchente/alagamento', 'Enchente ou alagamento afetando o local.', GrauCriticidade.media),
          CategoriaChamado('Risco de desabamento', 'Estrutura com risco de desabamento.', GrauCriticidade.alta),
          CategoriaChamado('Árvore caída', 'Árvore caída bloqueando via ou oferecendo risco.', GrauCriticidade.media),
        ];
      case TipoEmergencia.direitosHumanos:
        return const [
          CategoriaChamado('Discriminação', 'Situação de discriminação (racial, religiosa, de gênero, etc).', GrauCriticidade.media),
          CategoriaChamado('Trabalho análogo à escravidão', 'Suspeita de trabalho análogo à escravidão.', GrauCriticidade.alta),
          CategoriaChamado('Violação de direitos (idoso/PcD)', 'Violação de direitos de pessoa idosa ou com deficiência.', GrauCriticidade.media),
          CategoriaChamado('Xenofobia', 'Situação de xenofobia ou intolerância.', GrauCriticidade.media),
        ];
      case TipoEmergencia.delegaciaMulher:
        return const [
          CategoriaChamado('Violência doméstica', 'Violência doméstica em andamento ou recorrente.', GrauCriticidade.alta),
          CategoriaChamado('Assédio', 'Assédio moral ou sexual.', GrauCriticidade.media),
          CategoriaChamado('Ameaça', 'Ameaça sofrida por uma mulher.', GrauCriticidade.media),
          CategoriaChamado('Violência sexual', 'Relato de violência sexual.', GrauCriticidade.alta),
        ];
      case TipoEmergencia.disqueDenuncia:
        return const [
          CategoriaChamado('Tráfico de drogas', 'Denúncia anônima de tráfico de drogas.', GrauCriticidade.media),
          CategoriaChamado('Exploração sexual infantil', 'Denúncia anônima de exploração sexual de crianças/adolescentes.', GrauCriticidade.alta),
          CategoriaChamado('Maus-tratos a animais', 'Denúncia anônima de maus-tratos a animais.', GrauCriticidade.media),
          CategoriaChamado('Corrupção', 'Denúncia anônima de corrupção ou desvio de recursos públicos.', GrauCriticidade.baixa),
        ];
      case TipoEmergencia.policiaRodoviariaFederal:
        return const [
          CategoriaChamado('Acidente em rodovia federal', 'Acidente de trânsito em rodovia federal.', GrauCriticidade.alta),
          CategoriaChamado('Veículo parado na pista', 'Veículo parado ou abandonado oferecendo risco na pista.', GrauCriticidade.media),
          CategoriaChamado('Fiscalização de carga', 'Irregularidade em transporte de carga.', GrauCriticidade.baixa),
          CategoriaChamado('Contrabando/descaminho', 'Suspeita de contrabando ou descaminho em rodovia federal.', GrauCriticidade.media),
        ];
      case TipoEmergencia.policiaFederal:
        return const [
          CategoriaChamado('Crime de fronteira', 'Crime relacionado a fronteira, imigração ou tráfico internacional.', GrauCriticidade.media),
          CategoriaChamado('Falsificação de documentos', 'Suspeita de falsificação de documentos.', GrauCriticidade.baixa),
          CategoriaChamado('Crime cibernético federal', 'Crime cibernético de competência federal.', GrauCriticidade.media),
        ];
      case TipoEmergencia.policiaCivil:
        return const [
          CategoriaChamado('Registrar boletim de ocorrência', 'Quero registrar um boletim de ocorrência.', GrauCriticidade.baixa),
          CategoriaChamado('Investigação de furto/roubo', 'Acompanhamento de investigação de furto ou roubo.', GrauCriticidade.baixa),
          CategoriaChamado('Estelionato', 'Golpe ou fraude (estelionato).', GrauCriticidade.media),
          CategoriaChamado('Ameaça', 'Relato de ameaça para investigação.', GrauCriticidade.media),
        ];
      case TipoEmergencia.policiaRodoviariaEstadual:
        return const [
          CategoriaChamado('Acidente em rodovia estadual', 'Acidente de trânsito em rodovia estadual.', GrauCriticidade.alta),
          CategoriaChamado('Veículo quebrado na pista', 'Veículo quebrado ou parado oferecendo risco na pista.', GrauCriticidade.media),
          CategoriaChamado('Fiscalização de trânsito', 'Irregularidade de trânsito em rodovia estadual.', GrauCriticidade.baixa),
        ];
      case TipoEmergencia.outro:
        return const [
          CategoriaChamado('Situação não listada', 'Descreva abaixo a situação que não se encaixa nas categorias anteriores.', GrauCriticidade.media),
        ];
    }
  }
}

/// Grau de criticidade de uma categoria de chamado — usado só na tela de
/// atendimento (chat), para o operador ter uma ideia rápida da urgência
/// antes mesmo de ler a descrição completa.
enum GrauCriticidade { duvida, baixa, media, alta }

extension GrauCriticidadeX on GrauCriticidade {
  String get codigo {
    switch (this) {
      case GrauCriticidade.duvida:
        return 'DUVIDA';
      case GrauCriticidade.baixa:
        return 'BAIXA';
      case GrauCriticidade.media:
        return 'MEDIA';
      case GrauCriticidade.alta:
        return 'ALTA';
    }
  }

  String get rotulo {
    switch (this) {
      case GrauCriticidade.duvida:
        return 'Dúvida';
      case GrauCriticidade.baixa:
        return 'Criticidade baixa';
      case GrauCriticidade.media:
        return 'Criticidade média';
      case GrauCriticidade.alta:
        return 'Criticidade alta';
    }
  }

  static GrauCriticidade fromCodigo(String? codigo) {
    return GrauCriticidade.values.firstWhere(
      (g) => g.codigo == codigo,
      orElse: () => GrauCriticidade.media,
    );
  }
}

/// Uma categoria específica de chamado dentro de um [TipoEmergencia] —
/// ajuda o cidadão a confirmar que está pedindo o serviço certo, e serve
/// de modelo de descrição (ver [TipoEmergenciaX.categorias]).
class CategoriaChamado {
  final String titulo;
  final String exemploDescricao;
  final GrauCriticidade grau;
  const CategoriaChamado(this.titulo, this.exemploDescricao, this.grau);
}

/// Status possíveis de uma ocorrência.
enum StatusOcorrencia { aguardando, emAtendimento, finalizada, cancelada }

extension StatusOcorrenciaX on StatusOcorrencia {
  String get codigo {
    switch (this) {
      case StatusOcorrencia.aguardando:
        return 'AGUARDANDO';
      case StatusOcorrencia.emAtendimento:
        return 'EM_ATENDIMENTO';
      case StatusOcorrencia.finalizada:
        return 'FINALIZADA';
      case StatusOcorrencia.cancelada:
        return 'CANCELADA';
    }
  }

  String get titulo {
    switch (this) {
      case StatusOcorrencia.aguardando:
        return 'Aguardando operador';
      case StatusOcorrencia.emAtendimento:
        return 'Em atendimento';
      case StatusOcorrencia.finalizada:
        return 'Finalizada';
      case StatusOcorrencia.cancelada:
        return 'Cancelada';
    }
  }

  static StatusOcorrencia fromCodigo(String codigo) {
    return StatusOcorrencia.values.firstWhere(
      (e) => e.codigo == codigo,
      orElse: () => StatusOcorrencia.aguardando,
    );
  }
}

/// Eventos de WebSocket/Socket.IO usados pelo app (ver seção 14 do prompt).
class SocketEvents {
  SocketEvents._();
  static const String newMessage = 'new_message';
  static const String messageRead = 'message_read';
  static const String occurrenceUpdated = 'occurrence_updated';
  static const String operatorAssigned = 'operator_assigned';
  static const String occurrenceFinished = 'occurrence_finished';
  static const String notification = 'notification';

  /// Disparado quando um novo setor/serviço de emergência é adicionado
  /// ao atendimento (ex.: uma ocorrência de Bombeiros que também passa a
  /// envolver o SAMU).
  static const String sectorAdded = 'sector_added';

  /// Um setor encerrou a parte dele no atendimento, mas os outros podem
  /// continuar. Diferente de [occurrenceFinished], que só chega quando
  /// TODOS os setores envolvidos encerraram — é esse último que de fato
  /// fecha o chat do cidadão.
  static const String sectorFinished = 'sector_finished';

  /// O atendimento passou para outro operador (mesmo setor) ou para
  /// outro setor. O chat continua o mesmo — muda quem está do outro lado.
  static const String occurrenceTransferred = 'occurrence_transferred';

  /// A situação da conta mudou na central (suspensa ou liberada). Chega
  /// com os dados da suspensão, para o app ajustar o alerta do topo e as
  /// ações disponíveis sem precisar sair e entrar de novo.
  static const String accountUpdated = 'account_updated';
}
