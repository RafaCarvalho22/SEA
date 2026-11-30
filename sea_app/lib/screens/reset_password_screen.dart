import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../routes/app_routes.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../theme/app_theme.dart';
import '../utils/validators.dart';

/// Segunda etapa da recuperação de senha: o código de 6 dígitos que
/// chegou por e-mail mais a nova senha.
///
/// Usamos código digitado em vez de link no e-mail porque link exigiria
/// deep link configurado no app instalado — e, num aparelho sem o app
/// aberto, o link simplesmente não levaria a lugar nenhum.
class ResetPasswordScreen extends StatefulWidget {
  final String email;
  const ResetPasswordScreen({super.key, required this.email});

  @override
  State<ResetPasswordScreen> createState() => _ResetPasswordScreenState();
}

class _ResetPasswordScreenState extends State<ResetPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _codigoCtrl = TextEditingController();
  final _senhaCtrl = TextEditingController();
  final _confirmarCtrl = TextEditingController();
  bool _enviando = false;
  bool _reenviando = false;
  String? _erro;

  @override
  void dispose() {
    _codigoCtrl.dispose();
    _senhaCtrl.dispose();
    _confirmarCtrl.dispose();
    super.dispose();
  }

  Future<void> _redefinir() async {
    setState(() => _erro = null);
    if (!_formKey.currentState!.validate()) return;

    final t = AppLocalizations.of(context);
    setState(() => _enviando = true);
    try {
      await context.read<AuthService>().redefinirSenhaComCodigo(
            email: widget.email,
            codigo: _codigoCtrl.text.trim(),
            novaSenha: _senhaCtrl.text,
          );
      if (!mounted) return;
      // Volta direto ao login: a sessão antiga (se houver) não vale mais
      // com a senha nova.
      Navigator.of(context).pushNamedAndRemoveUntil(AppRoutes.login, (_) => false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.passwordResetSuccess)),
      );
    } on ApiException catch (e) {
      setState(() => _erro = e.message);
    } catch (_) {
      setState(() => _erro = t.genericConnectionError);
    } finally {
      if (mounted) setState(() => _enviando = false);
    }
  }

  Future<void> _reenviarCodigo() async {
    final t = AppLocalizations.of(context);
    setState(() => _reenviando = true);
    try {
      await context.read<AuthService>().solicitarRecuperacaoSenha(widget.email);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t.codeResent)));
    } on ApiException catch (e) {
      setState(() => _erro = e.message);
    } catch (_) {
      setState(() => _erro = t.genericConnectionError);
    } finally {
      if (mounted) setState(() => _reenviando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(t.resetPasswordTitle)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Icon(Icons.password, size: 56, color: context.colors.primaryDark),
                const SizedBox(height: 16),
                Text(
                  t.resetPasswordInstructions,
                  style: TextStyle(fontSize: 15, color: context.colors.textSecondary),
                ),
                const SizedBox(height: 8),
                Text(
                  widget.email,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 28),
                TextFormField(
                  controller: _codigoCtrl,
                  keyboardType: TextInputType.number,
                  textInputAction: TextInputAction.next,
                  maxLength: 6,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  style: const TextStyle(fontSize: 22, letterSpacing: 8),
                  decoration: InputDecoration(
                    labelText: t.codeField,
                    counterText: '',
                    prefixIcon: const Icon(Icons.pin_outlined),
                  ),
                  validator: (v) {
                    final valor = (v ?? '').trim();
                    if (valor.isEmpty) return t.codeRequired;
                    if (valor.length != 6) return t.codeInvalidFormat;
                    return null;
                  },
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _senhaCtrl,
                  obscureText: true,
                  textInputAction: TextInputAction.next,
                  decoration: InputDecoration(
                    labelText: t.newPasswordField,
                    prefixIcon: const Icon(Icons.lock_outline),
                  ),
                  validator: (v) => Validators.senha(t, v),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _confirmarCtrl,
                  obscureText: true,
                  textInputAction: TextInputAction.done,
                  onFieldSubmitted: (_) => _redefinir(),
                  decoration: InputDecoration(
                    labelText: t.confirmNewPasswordField,
                    prefixIcon: const Icon(Icons.lock_outline),
                  ),
                  validator: (v) => Validators.confirmarSenha(t, v, _senhaCtrl.text),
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
                  onPressed: _enviando ? null : _redefinir,
                  child: _enviando
                      ? const SizedBox(
                          height: 22,
                          width: 22,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : Text(t.resetPasswordButton),
                ),
                const SizedBox(height: 12),
                TextButton(
                  onPressed: _reenviando ? null : _reenviarCodigo,
                  child: Text(t.resendCodeButton),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
