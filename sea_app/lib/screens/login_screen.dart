import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../services/realtime_service.dart';
import '../theme/app_theme.dart';
import '../routes/app_routes.dart';
import '../utils/validators.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _loginCtrl = TextEditingController();
  final _senhaCtrl = TextEditingController();
  bool _senhaVisivel = false;
  String? _erro;

  @override
  void dispose() {
    _loginCtrl.dispose();
    _senhaCtrl.dispose();
    super.dispose();
  }

  Future<void> _entrar() async {
    setState(() => _erro = null);
    if (!_formKey.currentState!.validate()) return;

    final auth = context.read<AuthService>();
    final t = AppLocalizations.of(context);
    try {
      await auth.login(emailOuCpf: _loginCtrl.text.trim(), senha: _senhaCtrl.text);
      if (!mounted) return;
      // Conecta o tempo real (chat, status, notificações) já no login —
      // não só quando entra no chat de uma ocorrência.
      final token = await auth.obterToken();
      if (token != null && mounted) {
        context.read<RealtimeService>().conectar(token);
      }
      if (!mounted) return;
      Navigator.of(context).pushNamedAndRemoveUntil(AppRoutes.home, (route) => false);
    } on ApiException catch (e) {
      setState(() => _erro = e.message);
    } catch (_) {
      setState(() => _erro = t.genericConnectionError);
    }
  }

  @override
  Widget build(BuildContext context) {
    final carregando = context.watch<AuthService>().carregando;
    final t = AppLocalizations.of(context);

    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: 24),
                Center(
                  child: Column(
                    children: [
                      Container(
                        width: 88,
                        height: 88,
                        decoration: BoxDecoration(
                          color: context.colors.primaryDark,
                          shape: BoxShape.circle,
                        ),
                        alignment: Alignment.center,
                        child: const Text(
                          'SEA',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 24,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        t.appBrandSubtitle,
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 16, color: context.colors.textSecondary),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 40),
                Semantics(
                  label: t.loginEmailOrCpfSemantics,
                  child: TextFormField(
                    controller: _loginCtrl,
                    keyboardType: TextInputType.emailAddress,
                    textInputAction: TextInputAction.next,
                    decoration: InputDecoration(
                      labelText: t.loginEmailOrCpfField,
                      prefixIcon: const Icon(Icons.person_outline),
                    ),
                    validator: (v) => Validators.required(t, v, campo: t.loginEmailOrCpfField),
                  ),
                ),
                const SizedBox(height: 16),
                Semantics(
                  label: t.loginPasswordSemantics,
                  child: TextFormField(
                    controller: _senhaCtrl,
                    obscureText: !_senhaVisivel,
                    textInputAction: TextInputAction.done,
                    onFieldSubmitted: (_) => _entrar(),
                    decoration: InputDecoration(
                      labelText: t.loginPasswordField,
                      prefixIcon: const Icon(Icons.lock_outline),
                      suffixIcon: IconButton(
                        icon: Icon(_senhaVisivel ? Icons.visibility_off : Icons.visibility),
                        onPressed: () => setState(() => _senhaVisivel = !_senhaVisivel),
                        tooltip: _senhaVisivel ? t.loginHidePassword : t.loginShowPassword,
                      ),
                    ),
                    validator: (v) => Validators.required(t, v, campo: t.loginPasswordField),
                  ),
                ),
                if (_erro != null) ...[
                  const SizedBox(height: 16),
                  Semantics(
                    liveRegion: true,
                    child: Text(
                      _erro!,
                      style: TextStyle(color: context.colors.emergency),
                    ),
                  ),
                ],
                const SizedBox(height: 28),
                ElevatedButton(
                  onPressed: carregando ? null : _entrar,
                  child: carregando
                      ? const SizedBox(
                          height: 22,
                          width: 22,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : Text(t.loginButton),
                ),
                const SizedBox(height: 16),
                Center(
                  child: TextButton(
                    onPressed: () =>
                        Navigator.of(context).pushNamed(AppRoutes.forgotPassword),
                    child: Text(t.loginForgotPassword),
                  ),
                ),
                const Divider(height: 32),
                Center(
                  child: Column(
                    children: [
                      Text(t.loginNoAccountYet),
                      TextButton(
                        onPressed: () => Navigator.of(context).pushNamed(AppRoutes.register),
                        child: Text(
                          t.loginCreateAccount,
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
