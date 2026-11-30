import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show Clipboard, ClipboardData;
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../services/auth_service.dart';
import '../services/settings_service.dart';
import '../theme/app_theme.dart';
import '../utils/constants.dart';
import '../utils/file_image_provider.dart';
import 'camera_screen.dart';

/// Tela de Configurações, acessada a partir da aba Perfil.
///
/// Reúne: foto de perfil, aparência (tema claro/escuro), acessibilidade
/// (tamanho de texto e alto contraste), notificações, idioma, ajuda e
/// feedback, convidar amigos, e informações de versão do app.
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final _imagePicker = ImagePicker();
  bool _trocandoFoto = false;

  Future<void> _abrirOpcoesFoto() async {
    final t = AppLocalizations.of(context);
    await showModalBottomSheet(
      context: context,
      builder: (context) => SafeArea(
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
                _escolherFotoDaGaleria();
              },
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _tirarFotoComCamera() async {
    final caminho = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const CameraScreen()),
    );
    if (caminho == null) return;
    await _salvarNovaFoto(caminho);
  }

  Future<void> _escolherFotoDaGaleria() async {
    final t = AppLocalizations.of(context);
    try {
      final arquivo = await _imagePicker.pickImage(source: ImageSource.gallery, imageQuality: 85);
      if (arquivo == null) return;
      await _salvarNovaFoto(arquivo.path);
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.galleryAccessError)),
      );
    }
  }

  Future<void> _salvarNovaFoto(String caminho) async {
    setState(() => _trocandoFoto = true);
    final t = AppLocalizations.of(context);
    try {
      await context.read<AuthService>().atualizarFotoPerfil(caminho);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.profilePhotoUpdated)),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.profilePhotoUpdateError)),
      );
    } finally {
      if (mounted) setState(() => _trocandoFoto = false);
    }
  }

  Future<void> _escolherIdioma(SettingsService settings) async {
    final t = AppLocalizations.of(context);
    final escolha = await showDialog<AppLanguage>(
      context: context,
      builder: (context) => SimpleDialog(
        title: Text(t.appLanguageDialogTitle),
        children: AppLanguage.values.map((idioma) {
          final selecionado = idioma == settings.idioma;
          return ListTile(
            leading: Icon(
              selecionado ? Icons.radio_button_checked : Icons.radio_button_unchecked,
              color: selecionado ? context.colors.primaryDark : context.colors.textSecondary,
            ),
            title: Text(idioma.nomeExibicao),
            onTap: () => Navigator.of(context).pop(idioma),
          );
        }).toList(),
      ),
    );
    if (escolha == null) return;
    if (!escolha.disponivel) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.languageNotAvailable(escolha.nomeExibicao))),
      );
      return;
    }
    await settings.definirIdioma(escolha);
  }

  // ---- Idioma das mensagens (tradução automática do chat) ----

  static const Map<String, String> _idiomasDoChat = {
    'pt-BR': 'Português (Brasil)',
    'en-US': 'English',
  };

  bool _salvandoIdiomaChat = false;

  String _nomeIdiomaChat(String? codigo) =>
      _idiomasDoChat[codigo ?? 'pt-BR'] ?? _idiomasDoChat['pt-BR']!;

  Future<void> _escolherIdiomaDoChat(String? atual) async {
    final t = AppLocalizations.of(context);
    final escolha = await showDialog<String>(
      context: context,
      builder: (context) => SimpleDialog(
        title: Text(t.chatLanguageTitle),
        children: _idiomasDoChat.entries.map((e) {
          final selecionado = e.key == (atual ?? 'pt-BR');
          return ListTile(
            leading: Icon(
              selecionado ? Icons.radio_button_checked : Icons.radio_button_unchecked,
              color: selecionado ? context.colors.primaryDark : context.colors.textSecondary,
            ),
            title: Text(e.value),
            onTap: () => Navigator.of(context).pop(e.key),
          );
        }).toList(),
      ),
    );
    if (escolha == null || escolha == (atual ?? 'pt-BR')) return;

    setState(() => _salvandoIdiomaChat = true);
    try {
      await context.read<AuthService>().definirIdiomaDoChat(escolha);
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(t.chatLanguageSaved)));
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(t.chatLanguageError)));
    } finally {
      if (mounted) setState(() => _salvandoIdiomaChat = false);
    }
  }

  Future<void> _escolherTamanhoTexto(SettingsService settings) async {
    final t = AppLocalizations.of(context);
    final escolha = await showDialog<TextScaleOption>(
      context: context,
      builder: (context) => SimpleDialog(
        title: Text(t.textSizeDialogTitle),
        children: TextScaleOption.values.map((opcao) {
          final selecionado = opcao == settings.tamanhoTexto;
          return ListTile(
            leading: Icon(
              selecionado ? Icons.radio_button_checked : Icons.radio_button_unchecked,
              color: selecionado ? context.colors.primaryDark : context.colors.textSecondary,
            ),
            title: Text(t.textScaleOptionLabel(opcao)),
            onTap: () => Navigator.of(context).pop(opcao),
          );
        }).toList(),
      ),
    );
    if (escolha == null) return;
    await settings.definirTamanhoTexto(escolha);
  }

  Future<void> _abrirAjudaEFeedback() async {
    final t = AppLocalizations.of(context);
    final controller = TextEditingController();
    final enviado = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(t.helpAndFeedbackTitle),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t.helpAndFeedbackDescription,
              style: const TextStyle(fontSize: 13),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: controller,
              minLines: 3,
              maxLines: 5,
              decoration: InputDecoration(hintText: t.feedbackHint),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(t.cancel),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(t.send),
          ),
        ],
      ),
    );
    if (enviado != true || !mounted) return;
    // NOTA: aqui é onde o feedback seria enviado ao backend real (ex.:
    // POST /feedback). Por ora, apenas confirmamos o envio ao usuário.
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(t.feedbackSent)),
    );
  }

  Future<void> _convidarAmigos() async {
    final t = AppLocalizations.of(context);
    await Clipboard.setData(ClipboardData(text: t.inviteFriendsMessage));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(t.inviteCopied)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<SettingsService>();
    final usuario = context.watch<AuthService>().usuarioAtual;
    final t = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(t.settingsTitle)),
      body: SafeArea(
        child: ListView(
          children: [
            const SizedBox(height: 8),
            _SecaoFoto(
              fotoUrl: usuario?.fotoUrl,
              carregando: _trocandoFoto,
              onTocar: _abrirOpcoesFoto,
              titulo: t.changeProfilePhoto,
            ),
            _SecaoTitulo(t.appearanceSection),
            SwitchListTile(
              secondary: Icon(settings.temaEscuro ? Icons.dark_mode_outlined : Icons.light_mode_outlined),
              title: Text(t.darkThemeLabel),
              subtitle: Text(settings.temaEscuro ? t.on : t.off),
              value: settings.temaEscuro,
              onChanged: (v) => settings.definirTemaEscuro(v),
            ),
            _SecaoTitulo(t.accessibilitySection),
            ListTile(
              leading: const Icon(Icons.text_fields),
              title: Text(t.textSizeLabel),
              subtitle: Text(t.textScaleOptionLabel(settings.tamanhoTexto)),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => _escolherTamanhoTexto(settings),
            ),
            SwitchListTile(
              secondary: const Icon(Icons.contrast),
              title: Text(t.highContrastLabel),
              subtitle: Text(t.highContrastDescription),
              value: settings.altoContraste,
              onChanged: (v) => settings.definirAltoContraste(v),
            ),
            _SecaoTitulo(t.notificationsSection),
            SwitchListTile(
              secondary: const Icon(Icons.notifications_outlined),
              title: Text(t.appNotificationsLabel),
              subtitle: Text(settings.notificacoesAtivas ? t.notificationsOnDescription : t.off),
              value: settings.notificacoesAtivas,
              onChanged: (v) => settings.definirNotificacoesAtivas(v),
            ),
            _SecaoTitulo(t.generalSection),
            ListTile(
              leading: const Icon(Icons.language),
              title: Text(t.languageLabel),
              subtitle: Text(settings.idioma.nomeExibicao),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => _escolherIdioma(settings),
            ),
            // Idioma do CHAT — diferente do idioma do app: é o que diz
            // para qual idioma as mensagens do operador serão
            // traduzidas, e fica salvo no servidor (ver
            // backend/src/lib/traducao.js).
            ListTile(
              leading: const Icon(Icons.translate),
              title: Text(t.chatLanguageTitle),
              subtitle: Text(
                '${_nomeIdiomaChat(usuario?.idiomaChat)}\n${t.chatLanguageDescription}',
              ),
              isThreeLine: true,
              trailing: _salvandoIdiomaChat
                  ? const SizedBox(
                      width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : const Icon(Icons.chevron_right),
              onTap: _salvandoIdiomaChat ? null : () => _escolherIdiomaDoChat(usuario?.idiomaChat),
            ),
            ListTile(
              leading: const Icon(Icons.help_outline),
              title: Text(t.helpAndFeedbackLabel),
              trailing: const Icon(Icons.chevron_right),
              onTap: _abrirAjudaEFeedback,
            ),
            ListTile(
              leading: const Icon(Icons.people_outline),
              title: Text(t.inviteFriendsLabel),
              trailing: const Icon(Icons.chevron_right),
              onTap: _convidarAmigos,
            ),
            _SecaoTitulo(t.aboutSection),
            ListTile(
              leading: const Icon(Icons.info_outline),
              title: Text(t.appVersionLabel),
              subtitle: const Text('SEA ${AppInfo.versaoApp} (build ${AppInfo.numeroBuild})'),
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}

class _SecaoTitulo extends StatelessWidget {
  final String texto;
  const _SecaoTitulo(this.texto);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 6),
      child: Text(
        texto,
        style: TextStyle(
          fontWeight: FontWeight.w700,
          fontSize: 13,
          color: context.colors.primaryDark,
          letterSpacing: 0.4,
        ),
      ),
    );
  }
}

class _SecaoFoto extends StatelessWidget {
  final String? fotoUrl;
  final bool carregando;
  final VoidCallback onTocar;
  final String titulo;

  const _SecaoFoto({
    required this.fotoUrl,
    required this.carregando,
    required this.onTocar,
    required this.titulo,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Column(
        children: [
          Semantics(
            button: true,
            label: titulo,
            child: GestureDetector(
              onTap: carregando ? null : onTocar,
              child: Stack(
                alignment: Alignment.bottomRight,
                children: [
                  CircleAvatar(
                    radius: 44,
                    backgroundColor: context.colors.primary.withValues(alpha: 0.15),
                    backgroundImage: (fotoUrl != null && fotoUrl!.isNotEmpty)
                        ? anyImageProvider(fotoUrl!)
                        : null,
                    child: (fotoUrl == null || fotoUrl!.isEmpty)
                        ? Icon(Icons.person, size: 44, color: context.colors.primaryDark)
                        : null,
                  ),
                  Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: context.colors.primaryDark,
                      shape: BoxShape.circle,
                    ),
                    child: carregando
                        ? const SizedBox(
                            width: 14,
                            height: 14,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : const Icon(Icons.camera_alt, size: 16, color: Colors.white),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 8),
          TextButton(
            onPressed: carregando ? null : onTocar,
            child: Text(titulo),
          ),
        ],
      ),
    );
  }
}
