import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../routes/app_routes.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../theme/app_theme.dart';
import '../utils/validators.dart';

/// Tela de recuperação de senha ("Esqueci minha senha").
///
/// Portada do protótipo original do SEA e conectada ao [AuthService];
/// antes, o botão "Esqueci minha senha" na tela de login apenas mostrava
/// um aviso de "funcionalidade em breve".
class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailCtrl = TextEditingController();
  bool _enviando = false;
  bool _enviado = false;
  String? _erro;

  @override
  void dispose() {
    _emailCtrl.dispose();
    super.dispose();
  }

  Future<void> _enviar() async {
    setState(() => _erro = null);
    if (!_formKey.currentState!.validate()) return;

    setState(() => _enviando = true);
    final t = AppLocalizations.of(context);
    try {
      await context.read<AuthService>().solicitarRecuperacaoSenha(_emailCtrl.text.trim());
      if (!mounted) return;
      setState(() => _enviado = true);
    } on ApiException catch (e) {
      setState(() => _erro = e.message);
    } catch (_) {
      setState(() => _erro = t.genericConnectionError);
    } finally {
      if (mounted) setState(() => _enviando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(t.recoverPasswordTitle)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
          child: _enviado ? _MensagemEnviada(email: _emailCtrl.text.trim()) : _buildForm(context, t),
        ),
      ),
    );
  }

  Widget _buildForm(BuildContext context, AppLocalizations t) {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Icon(Icons.lock_reset, size: 56, color: context.colors.primaryDark),
          const SizedBox(height: 16),
          Text(
            t.recoverPasswordInstructions,
            style: TextStyle(fontSize: 15, color: context.colors.textSecondary),
          ),
          const SizedBox(height: 28),
          Semantics(
            label: t.recoverEmailSemantics,
            child: TextFormField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _enviar(),
              decoration: InputDecoration(
                labelText: t.emailField,
                prefixIcon: const Icon(Icons.email_outlined),
              ),
              validator: (v) => Validators.email(t, v),
            ),
          ),
          if (_erro != null) ...[
            const SizedBox(height: 16),
            Semantics(
              liveRegion: true,
              child: Text(_erro!, style: TextStyle(color: context.colors.emergency)),
            ),
          ],
          const SizedBox(height: 28),
          ElevatedButton(
            onPressed: _enviando ? null : _enviar,
            child: _enviando
                ? const SizedBox(
                    height: 22,
                    width: 22,
                    child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                  )
                : Text(t.sendInstructionsButton),
          ),
        ],
      ),
    );
  }
}

class _MensagemEnviada extends StatelessWidget {
  final String email;
  const _MensagemEnviada({required this.email});

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Semantics(
      liveRegion: true,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.mark_email_read_outlined, size: 64, color: context.colors.success),
          const SizedBox(height: 20),
          Text(
            t.emailSentTitle,
            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          Text(
            t.emailSentMessage(email),
            textAlign: TextAlign.center,
            style: TextStyle(color: context.colors.textSecondary),
          ),
          const SizedBox(height: 28),
          ElevatedButton(
            onPressed: () => Navigator.of(context)
                .pushNamed(AppRoutes.resetPassword, arguments: email),
            child: Text(t.enterCodeButton),
          ),
          const SizedBox(height: 12),
          OutlinedButton(
            onPressed: () => Navigator.of(context).pop(),
            child: Text(t.backToLogin),
          ),
        ],
      ),
    );
  }
}
