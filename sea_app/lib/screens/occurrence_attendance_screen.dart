import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show Clipboard, ClipboardData;
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../models/ocorrencia.dart';
import '../services/auth_service.dart';
import '../services/message_service.dart';
import '../services/occurrence_service.dart';
import '../services/realtime_service.dart';
import '../theme/app_theme.dart';
import '../utils/constants.dart';
import '../widgets/message_bubble.dart';
import '../widgets/state_views.dart';
import 'camera_screen.dart';

class OccurrenceAttendanceScreen extends StatefulWidget {
  final int ocorrenciaId;
  const OccurrenceAttendanceScreen({super.key, required this.ocorrenciaId});

  @override
  State<OccurrenceAttendanceScreen> createState() => _OccurrenceAttendanceScreenState();
}

class _OccurrenceAttendanceScreenState extends State<OccurrenceAttendanceScreen> {
  final _textoCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();
  final _imagePicker = ImagePicker();

  // Guardamos a referência ao RealtimeService aqui em vez de usar
  // `context.read` dentro de dispose(): nesse ponto o widget já está
  // sendo desativado, e a árvore de contexto pode não estar mais estável
  // — chamar `context.read`/`Provider.of` ali dispara o erro "Looking up
  // a deactivated widget's ancestor is unsafe.".
  late final RealtimeService _realtimeService;

  Ocorrencia? _ocorrencia;
  bool _carregando = true;
  String? _erro;

  @override
  void initState() {
    super.initState();
    _realtimeService = context.read<RealtimeService>();
    // A conexão em si já está ativa desde o login (ver RealtimeService) —
    // aqui só avisamos que o chat DESSA ocorrência está na tela, para não
    // gerar notificação de "nova mensagem" para uma conversa já aberta.
    _realtimeService.focarOcorrencia(widget.ocorrenciaId);
    _carregar();
  }

  Future<void> _carregar() async {
    setState(() {
      _carregando = true;
      _erro = null;
    });
    try {
      final ocorrencia =
      await context.read<OccurrenceService>().buscarPorId(widget.ocorrenciaId);
      if (!mounted) return;
      // ignore: use_build_context_synchronously
      await context.read<MessageService>().carregarHistorico(widget.ocorrenciaId);
      setState(() => _ocorrencia = ocorrencia);
    } catch (_) {
      if (!mounted) return;
      setState(() => _erro = AppLocalizations.of(context).occurrenceLoadError);
    } finally {
      setState(() => _carregando = false);
    }
  }

  @override
  void dispose() {
    _textoCtrl.dispose();
    _scrollCtrl.dispose();
    _realtimeService.desfocarOcorrencia();
    super.dispose();
  }

  Future<void> _enviarTexto() async {
    final texto = _textoCtrl.text.trim();
    if (texto.isEmpty || _ocorrencia == null) return;
    _textoCtrl.clear();
    final t = AppLocalizations.of(context);
    try {
      await context.read<MessageService>().enviarTexto(_ocorrencia!.id, texto);
      _scrollParaFinal();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.sendMessageFailed)),
      );
    }
  }

  Future<void> _anexarImagemDaGaleria() async {
    if (_ocorrencia == null) return;
    final t = AppLocalizations.of(context);
    try {
      final arquivo = await _imagePicker.pickImage(source: ImageSource.gallery, imageQuality: 80);
      if (arquivo == null) return;
      // ignore: use_build_context_synchronously
      await context.read<MessageService>().enviarImagem(_ocorrencia!.id, arquivo.path);
      _scrollParaFinal();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.sendImageGalleryFailed)),
      );
    }
  }

  /// Abre a câmera nativa do app (com alternância frontal/traseira),
  /// em vez do seletor de câmera padrão do sistema operacional.
  Future<void> _tirarFotoComCamera() async {
    if (_ocorrencia == null) return;
    final caminho = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const CameraScreen()),
    );
    if (caminho == null || !mounted) return;
    final t = AppLocalizations.of(context);
    try {
      await context.read<MessageService>().enviarImagem(_ocorrencia!.id, caminho);
      _scrollParaFinal();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.sendImageFailed)),
      );
    }
  }

  void _scrollParaFinal() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        _scrollCtrl.animateTo(
          _scrollCtrl.position.maxScrollExtent,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _mostrarOpcoesAnexo() {
    final t = AppLocalizations.of(context);
    showModalBottomSheet(
      context: context,
      builder: (_) => SafeArea(
        child: Wrap(
          children: [
            ListTile(
              leading: const Icon(Icons.camera_alt_outlined),
              title: Text(t.takePhotoOption),
              onTap: () {
                Navigator.pop(context);
                _tirarFotoComCamera();
              },
            ),
            ListTile(
              leading: const Icon(Icons.photo_library_outlined),
              title: Text(t.chooseFromGalleryOption),
              onTap: () {
                Navigator.pop(context);
                _anexarImagemDaGaleria();
              },
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    if (_carregando) {
      return Scaffold(
        appBar: AppBar(),
        body: LoadingView(mensagem: t.loadingAttendance),
      );
    }
    if (_erro != null || _ocorrencia == null) {
      return Scaffold(
        appBar: AppBar(),
        body: ErrorStateView(
          mensagem: _erro ?? t.occurrenceNotFound,
          onTentarNovamente: _carregar,
        ),
      );
    }

    // Reobtém a versão atualizada (status pode mudar via socket/polling).
    final ocorrencias = context.watch<OccurrenceService>();
    final ocorrenciaAtual = ocorrencias.ocorrencias.firstWhere(
      (o) => o.id == _ocorrencia!.id,
      orElse: () => _ocorrencia!,
    );
    final mensagens = context.watch<MessageService>().mensagensDe(ocorrenciaAtual.id);
    final finalizada = ocorrenciaAtual.status == StatusOcorrencia.finalizada;
    // Conta suspensa continua lendo a conversa (é parte do histórico),
    // mas não envia nada — o backend recusaria de qualquer forma.
    final suspenso = context.watch<AuthService>().usuarioAtual?.suspenso ?? false;

    return Scaffold(
      appBar: AppBar(
        title: Text(t.occurrenceTitle(ocorrenciaAtual.codigo)),
      ),
      body: SafeArea(
        child: Column(
          children: [
            _StatusHeader(ocorrencia: ocorrenciaAtual),
            if (ocorrenciaAtual.grauCriticidade != null)
              _CriticidadeHeader(grau: ocorrenciaAtual.grauCriticidade!),
            _LocationHeader(ocorrencia: ocorrenciaAtual),
            const Divider(height: 1),
            Expanded(
              child: mensagens.isEmpty
                  ? EmptyStateView(icone: '💬', mensagem: t.noMessagesYet)
                  : ListView.builder(
                      controller: _scrollCtrl,
                      padding: const EdgeInsets.all(16),
                      itemCount: mensagens.length,
                      itemBuilder: (_, i) {
                        final mensagem = mensagens[i];
                        final anterior = i > 0 ? mensagens[i - 1] : null;
                        // Como em chat de grupo: o nome do operador só
                        // aparece quando muda quem está falando, para não
                        // repetir o mesmo nome em cada balão de uma
                        // sequência de mensagens da mesma pessoa.
                        final mostrarNome = anterior == null ||
                            anterior.autor != mensagem.autor ||
                            anterior.nomeAutor != mensagem.nomeAutor;
                        return MessageBubble(mensagem: mensagem, mostrarNome: mostrarNome);
                      },
                    ),
            ),
            if (finalizada)
              Container(
                width: double.infinity,
                color: context.colors.success.withValues(alpha: 0.1),
                padding: const EdgeInsets.all(14),
                child: Column(
                  children: [
                    Text(t.attendanceFinishedTitle,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    const SizedBox(height: 2),
                    Text(
                      t.attendanceFinishedBody,
                      style: TextStyle(color: context.colors.textSecondary),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              )
            else if (suspenso)
              Container(
                width: double.infinity,
                color: context.colors.emergency.withValues(alpha: 0.1),
                padding: const EdgeInsets.all(14),
                child: Text(
                  'Sua conta está suspensa. Você pode ler esta conversa, mas não enviar mensagens.',
                  style: TextStyle(color: context.colors.textSecondary),
                  textAlign: TextAlign.center,
                ),
              )
            else
              _MessageInput(
                controller: _textoCtrl,
                onEnviar: _enviarTexto,
                onAnexar: _mostrarOpcoesAnexo,
              ),
          ],
        ),
      ),
    );
  }
}

class _StatusHeader extends StatelessWidget {
  final Ocorrencia ocorrencia;
  const _StatusHeader({required this.ocorrencia});

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    final aguardando = ocorrencia.status == StatusOcorrencia.aguardando;
    return Container(
      width: double.infinity,
      color: aguardando ? context.colors.warning.withValues(alpha: 0.12) : context.colors.primaryDark.withValues(alpha: 0.08),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Semantics(
        liveRegion: true,
        child: Row(
          children: [
            Icon(
              aguardando ? Icons.hourglass_top : Icons.support_agent,
              color: aguardando ? context.colors.warning : context.colors.primaryDark,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(t.statusOcorrenciaTitulo(ocorrencia.status),
                      style: const TextStyle(fontWeight: FontWeight.w700)),
                  if (ocorrencia.operadorNome != null)
                    Text(t.operatorConnected(ocorrencia.operadorNome!),
                        style: TextStyle(color: context.colors.textSecondary, fontSize: 13)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Faixa fixa mostrando o grau de criticidade da categoria escolhida pelo
/// cidadão ao descrever a emergência — aparece só aqui, no chat da
/// ocorrência, logo acima da localização, para o operador ter uma noção
/// rápida da urgência antes mesmo de ler a conversa.
class _CriticidadeHeader extends StatelessWidget {
  final GrauCriticidade grau;
  const _CriticidadeHeader({required this.grau});

  Color _cor(BuildContext context) {
    switch (grau) {
      case GrauCriticidade.duvida:
        return context.colors.textSecondary;
      case GrauCriticidade.baixa:
        return context.colors.success;
      case GrauCriticidade.media:
        return context.colors.warning;
      case GrauCriticidade.alta:
        return context.colors.emergency;
    }
  }

  IconData get _icone {
    switch (grau) {
      case GrauCriticidade.duvida:
        return Icons.help_outline;
      case GrauCriticidade.baixa:
        return Icons.info_outline;
      case GrauCriticidade.media:
        return Icons.warning_amber_rounded;
      case GrauCriticidade.alta:
        return Icons.priority_high_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    final rotulo = t.grauCriticidadeRotulo(grau);
    return Semantics(
      label: '${t.criticalityLabelSemantics} $rotulo',
      child: Container(
        width: double.infinity,
        color: _cor(context).withValues(alpha: 0.12),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        child: Row(
          children: [
            Icon(_icone, color: _cor(context), size: 18),
            const SizedBox(width: 8),
            Text(
              rotulo,
              style: TextStyle(color: _cor(context), fontWeight: FontWeight.w700, fontSize: 13),
            ),
          ],
        ),
      ),
    );
  }
}

/// Cabeçalho fixo (não rola com o chat) mostrando a localização enviada
/// junto com a ocorrência — sempre visível no topo, já que é uma
/// informação que o operador pode precisar consultar a qualquer momento
/// durante o atendimento, sem precisar rolar a conversa para achá-la.
class _LocationHeader extends StatelessWidget {
  final Ocorrencia ocorrencia;
  const _LocationHeader({required this.ocorrencia});

  Future<void> _copiarCoordenadas(BuildContext context) async {
    final texto = '${ocorrencia.latitude.toStringAsFixed(6)}, '
        '${ocorrencia.longitude.toStringAsFixed(6)}';
    await Clipboard.setData(ClipboardData(text: texto));
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(AppLocalizations.of(context).coordinatesCopied)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    final endereco = ocorrencia.enderecoAproximado;
    final coordenadas = '${ocorrencia.latitude.toStringAsFixed(6)}, '
        '${ocorrencia.longitude.toStringAsFixed(6)}';
    return Semantics(
      label: '${t.locationSemantics}: ${endereco ?? coordenadas}. ${t.coordinatesCopied}',
      button: true,
      child: InkWell(
        onTap: () => _copiarCoordenadas(context),
        child: Container(
          width: double.infinity,
          color: context.colors.background,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(
            children: [
              Icon(Icons.location_on, color: context.colors.primaryDark, size: 20),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      endereco ?? t.locationSentDefault,
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                      overflow: TextOverflow.ellipsis,
                    ),
                    Text(
                      coordenadas,
                      style: TextStyle(color: context.colors.textSecondary, fontSize: 12),
                    ),
                  ],
                ),
              ),
              Icon(Icons.copy_outlined, color: context.colors.textSecondary, size: 18),
            ],
          ),
        ),
      ),
    );
  }
}

class _MessageInput extends StatelessWidget {
  final TextEditingController controller;
  final VoidCallback onEnviar;
  final VoidCallback onAnexar;

  const _MessageInput({
    required this.controller,
    required this.onEnviar,
    required this.onAnexar,
  });

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
        decoration: BoxDecoration(
          color: context.colors.surface,
          border: Border(top: BorderSide(color: context.colors.border)),
        ),
        child: Row(
          children: [
            IconButton(
              icon: Icon(Icons.attach_file, color: context.colors.primaryDark),
              tooltip: t.attachImageTooltip,
              onPressed: onAnexar,
            ),
            Expanded(
              child: Semantics(
                label: t.messageFieldSemantics,
                child: TextField(
                  controller: controller,
                  minLines: 1,
                  maxLines: 4,
                  textInputAction: TextInputAction.send,
                  onSubmitted: (_) => onEnviar(),
                  decoration: InputDecoration(
                    hintText: t.messageFieldHint,
                    border: InputBorder.none,
                  ),
                ),
              ),
            ),
            IconButton(
              icon: Icon(Icons.send, color: context.colors.primaryDark),
              tooltip: t.sendMessageTooltip,
              onPressed: onEnviar,
            ),
          ],
        ),
      ),
    );
  }
}
