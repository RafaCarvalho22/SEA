import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../l10n/app_localizations.dart';
import '../models/mensagem.dart';
import '../theme/app_theme.dart';
import '../utils/file_image_provider.dart';

class _MensagemImagem extends StatelessWidget {
  final String url;
  const _MensagemImagem({required this.url});

  ImageProvider get _provider =>
      url.startsWith('http') ? NetworkImage(url) : fileImageProvider(url);

  void _abrirEmTelaCheia(BuildContext context) {
    Navigator.of(context).push(
      PageRouteBuilder(
        opaque: false,
        barrierColor: Colors.black87,
        pageBuilder: (_, __, ___) => _VisualizadorImagem(provider: _provider),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: AppLocalizations.of(context).imageSentSemantics,
      child: GestureDetector(
        onTap: () => _abrirEmTelaCheia(context),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(10),
          // Miniatura pequena dentro do balão do chat — toque para ver em
          // tamanho grande (ver [_VisualizadorImagem]).
          child: Image(image: _provider, width: 120, height: 120, fit: BoxFit.cover),
        ),
      ),
    );
  }
}

/// Tela cheia simples para visualizar a imagem ampliada, com zoom
/// (pinça/scroll) e toque para fechar.
class _VisualizadorImagem extends StatelessWidget {
  final ImageProvider provider;
  const _VisualizadorImagem({required this.provider});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => Navigator.of(context).pop(),
      child: Scaffold(
        backgroundColor: Colors.transparent,
        body: SafeArea(
          child: Stack(
            children: [
              Center(
                child: InteractiveViewer(
                  minScale: 0.8,
                  maxScale: 5,
                  child: Image(image: provider, fit: BoxFit.contain),
                ),
              ),
              Positioned(
                top: 8,
                right: 8,
                child: IconButton(
                  icon: const Icon(Icons.close, color: Colors.white, size: 28),
                  onPressed: () => Navigator.of(context).pop(),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
class MessageBubble extends StatelessWidget {
  final Mensagem mensagem;

  /// Em chat de grupo, o nome só aparece na primeira mensagem de uma
  /// sequência do mesmo autor — repetir o nome em cada balão de uma
  /// rajada de mensagens polui a leitura. Quem monta a lista calcula
  /// isso comparando com a mensagem anterior (ver a tela de atendimento).
  final bool mostrarNome;

  const MessageBubble({super.key, required this.mensagem, this.mostrarNome = true});

  bool get _doCidadao => mensagem.autor == AutorMensagem.cidadao;
  bool get _sistema => mensagem.autor == AutorMensagem.sistema;

  /// Cor fixa por autor, derivada do próprio nome — assim cada operador
  /// mantém sempre a mesma cor dentro da conversa (e entre sessões),
  /// como em apps de chat em grupo, ajudando a distinguir rapidamente
  /// quem é quem quando vários operadores participam do atendimento.
  Color _corAutor() {
    const paleta = [
      Color(0xFF2F6FA8), // azul
      Color(0xFF8E24AA), // roxo
      Color(0xFF00838F), // petróleo
      Color(0xFFE65100), // laranja
      Color(0xFF2E7D32), // verde
      Color(0xFFD81B60), // magenta
      Color(0xFF5D4037), // marrom
    ];
    final chave = (mensagem.nomeAutor ?? '').trim();
    if (chave.isEmpty) return paleta.first;
    final hash = chave.codeUnits.fold<int>(0, (acc, c) => (acc * 31 + c) & 0x7fffffff);
    return paleta[hash % paleta.length];
  }

  IconData _iconeStatus() {
    switch (mensagem.status) {
      case StatusEnvio.enviando:
        return Icons.access_time;
      case StatusEnvio.enviada:
        return Icons.done;
      case StatusEnvio.entregue:
        return Icons.done_all;
      case StatusEnvio.lida:
        return Icons.done_all;
      case StatusEnvio.falhou:
        return Icons.error_outline;
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_sistema) {
      return Center(
        child: Container(
          margin: const EdgeInsets.symmetric(vertical: 8),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(
            color: context.colors.border.withValues(alpha: 0.4),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Text(
            mensagem.texto ?? '',
            textAlign: TextAlign.center,
            style: TextStyle(color: context.colors.textSecondary, fontSize: 13),
          ),
        ),
      );
    }

    final corFundo = _doCidadao ? context.colors.primaryDark : context.colors.surface;
    final corTexto = _doCidadao ? Colors.white : context.colors.textPrimary;
    final alinhamento = _doCidadao ? CrossAxisAlignment.end : CrossAxisAlignment.start;
    final horario = DateFormat('HH:mm').format(mensagem.horario);
    final t = AppLocalizations.of(context);
    // Mostra o nome de quem digitou (ex.: "Ana Ferreira"); se a mensagem
    // não tiver um nome associado (histórico antigo, ou origem
    // desconhecida), cai no rótulo genérico "Operador"/"Operator".
    final nomeExibido = mensagem.nomeAutor?.trim();
    final rotuloOperador = (nomeExibido == null || nomeExibido.isEmpty)
        ? t.operatorDefaultLabel
        : nomeExibido;
    // Quando a ocorrência envolve mais de um setor, mostrar só o nome
    // não diz de qual serviço a pessoa fala — daí "Ana Ferreira · SAMU".
    final setor = mensagem.setorAutor?.trim();
    final cabecalhoAutor =
        (setor == null || setor.isEmpty) ? rotuloOperador : '$rotuloOperador · $setor';

    return Semantics(
      label: t.messageSemantics(
        _doCidadao ? t.youLabel : cabecalhoAutor,
        mensagem.texto ?? t.imageSentFallback,
        horario,
      ),
      child: Column(
        crossAxisAlignment: alinhamento,
        children: [
          Container(
            constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
            margin: const EdgeInsets.symmetric(vertical: 4),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: corFundo,
              borderRadius: BorderRadius.only(
                topLeft: const Radius.circular(16),
                topRight: const Radius.circular(16),
                bottomLeft: Radius.circular(_doCidadao ? 16 : 4),
                bottomRight: Radius.circular(_doCidadao ? 4 : 16),
              ),
              border: _doCidadao ? null : Border.all(color: context.colors.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (!_doCidadao && mostrarNome)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Text(
                      cabecalhoAutor,
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 12,
                        color: _corAutor(),
                      ),
                    ),
                  ),
                if (mensagem.isImagem)
                  _MensagemImagem(url: mensagem.imagemUrl!)
                else
                  Text(mensagem.texto ?? '', style: TextStyle(color: corTexto, fontSize: 15)),
                // Mensagem que chegou em outro idioma: avisa que foi
                // traduzida e deixa o original a um toque. Tradução
                // automática erra, e numa emergência o texto exato
                // (endereço, nome de remédio) precisa estar acessível.
                if (mensagem.traduzida)
                  _SeloTraducao(
                    textoOriginal: mensagem.textoOriginal ?? '',
                    cor: _doCidadao ? Colors.white70 : context.colors.textSecondary,
                  ),
                const SizedBox(height: 4),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      horario,
                      style: TextStyle(
                        fontSize: 11,
                        color: _doCidadao ? Colors.white70 : context.colors.textSecondary,
                      ),
                    ),
                    if (_doCidadao) ...[
                      const SizedBox(width: 4),
                      Icon(
                        _iconeStatus(),
                        size: 14,
                        color: mensagem.status == StatusEnvio.falhou
                            ? context.colors.emergency
                            : Colors.white70,
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Selo "Traduzido" com o texto original escondido atrás de um toque.
class _SeloTraducao extends StatefulWidget {
  final String textoOriginal;
  final Color cor;
  const _SeloTraducao({required this.textoOriginal, required this.cor});

  @override
  State<_SeloTraducao> createState() => _SeloTraducaoState();
}

class _SeloTraducaoState extends State<_SeloTraducao> {
  bool _mostrandoOriginal = false;

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const SizedBox(height: 4),
        Semantics(
          button: true,
          label: _mostrandoOriginal ? t.hideOriginalMessage : t.showOriginalMessage,
          child: InkWell(
            onTap: () => setState(() => _mostrandoOriginal = !_mostrandoOriginal),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 2),
              child: Text(
                _mostrandoOriginal
                    ? '🌐 ${t.hideOriginalMessage}'
                    : '🌐 ${t.showOriginalMessage}',
                style: TextStyle(
                  fontSize: 11.5,
                  color: widget.cor,
                  decoration: TextDecoration.underline,
                ),
              ),
            ),
          ),
        ),
        if (_mostrandoOriginal && widget.textoOriginal.trim().isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.black.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                widget.textoOriginal,
                style: TextStyle(
                  fontSize: 13,
                  fontStyle: FontStyle.italic,
                  color: widget.cor,
                ),
              ),
            ),
          ),
      ],
    );
  }
}
