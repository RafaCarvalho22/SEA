enum AutorMensagem { cidadao, operador, sistema }

enum StatusEnvio { enviando, enviada, entregue, lida, falhou }

class Mensagem {
  final String id;
  final int ocorrenciaId;
  final AutorMensagem autor;

  /// Nome de quem digitou a mensagem — hoje usado para exibir o nome do
  /// operador que está atendendo (ex.: "Ana Ferreira"), já que o
  /// atendimento pode passar por mais de um operador durante a mesma
  /// ocorrência (troca de turno, transferência, etc.).
  /// `null` para mensagens do cidadão (sempre "Você") e do sistema.
  final String? nomeAutor;

  /// Setor/serviço do operador que mandou a mensagem (ex.: "SAMU"),
  /// quando o backend informa. Exibido junto do nome no chat, porque uma
  /// mesma ocorrência pode ser atendida por vários setores ao mesmo
  /// tempo — sem isso, dois operadores diferentes ficariam
  /// indistinguíveis quanto a quem representa quem.
  final String? setorAutor;

  final String? texto;

  // ---- Tradução automática ----
  // Quando o operador e o cidadão conversam em idiomas diferentes, o
  // backend traduz a mensagem e manda as duas versões. O original
  // continua acessível de propósito: tradução automática erra, e numa
  // emergência o que a pessoa escreveu de fato precisa estar à mão.
  final String? textoOriginal;
  final bool traduzida;
  final String? idiomaOriginal;

  final String? imagemUrl; // caminho local ou URL remota
  final DateTime horario;
  StatusEnvio status;

  Mensagem({
    required this.id,
    required this.ocorrenciaId,
    required this.autor,
    this.nomeAutor,
    this.setorAutor,
    this.texto,
    this.textoOriginal,
    this.traduzida = false,
    this.idiomaOriginal,
    this.imagemUrl,
    required this.horario,
    this.status = StatusEnvio.enviada,
  });

  bool get isImagem => imagemUrl != null;

  factory Mensagem.fromJson(Map<String, dynamic> json) {
    return Mensagem(
      id: json['id'] as String,
      ocorrenciaId: json['ocorrenciaId'] as int,
      autor: AutorMensagem.values.firstWhere(
        (a) => a.name == json['autor'],
        orElse: () => AutorMensagem.sistema,
      ),
      nomeAutor: json['nomeAutor'] as String?,
      // Backend pode nomear esse campo de formas diferentes conforme o
      // endpoint (mensagem do histórico x evento de socket).
      setorAutor: (json['setorAutor'] ?? json['setor'] ?? json['tipo']) as String?,
      texto: _textoNoIdiomaDoApp(json),
      textoOriginal: (json['textoOriginal'] ?? json['texto']) as String?,
      traduzida: _foiTraduzida(json),
      idiomaOriginal: json['idiomaOriginal'] as String?,
      imagemUrl: json['imagemUrl'] as String?,
      horario: DateTime.parse(json['horario'] as String),
      status: StatusEnvio.values.firstWhere(
        (s) => s.name == (json['status'] ?? 'enviada'),
        orElse: () => StatusEnvio.enviada,
      ),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'ocorrenciaId': ocorrenciaId,
      'autor': autor.name,
      'nomeAutor': nomeAutor,
      'setorAutor': setorAutor,
      'texto': texto,
      'textoOriginal': textoOriginal,
      'traduzida': traduzida,
      'idiomaOriginal': idiomaOriginal,
      'imagemUrl': imagemUrl,
      'horario': horario.toIso8601String(),
      'status': status.name,
    };
  }
}

// ---------------------------------------------------------------------
// Tradução
// ---------------------------------------------------------------------
// Pela API REST o backend já entrega o texto no idioma do cidadão. Pelo
// socket, não: um mesmo evento vai para operadores e cidadão, que podem
// usar idiomas diferentes, então vem o original mais o mapa de
// traduções e quem escolhe é o cliente.

/// Idioma que o cidadão escolheu para conversar. Mantido aqui porque o
/// [Mensagem.fromJson] é chamado de vários pontos (histórico, socket) e
/// passar o idioma em todos eles espalharia o detalhe pelo app inteiro.
String idiomaChatDoUsuario = 'pt-BR';

String? _textoNoIdiomaDoApp(Map<String, dynamic> json) {
  final traducoes = json['traducoes'];
  if (traducoes is Map) {
    final traduzido = traducoes[idiomaChatDoUsuario];
    if (traduzido is String && traduzido.trim().isNotEmpty) return traduzido;
  }
  return json['texto'] as String?;
}

bool _foiTraduzida(Map<String, dynamic> json) {
  // Veio resolvido pelo backend (REST).
  if (json['traduzida'] == true) return true;

  // Veio pelo socket: foi traduzida se existe versão no idioma do
  // usuário e a mensagem foi escrita em outro.
  final traducoes = json['traducoes'];
  final idiomaOriginal = json['idiomaOriginal'];
  return traducoes is Map &&
      traducoes[idiomaChatDoUsuario] is String &&
      idiomaOriginal is String &&
      idiomaOriginal != idiomaChatDoUsuario;
}
