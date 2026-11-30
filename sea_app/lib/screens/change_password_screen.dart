import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../theme/app_theme.dart';
import '../utils/validators.dart';

class ChangePasswordScreen extends StatefulWidget {
  const ChangePasswordScreen({super.key});

  @override
  State<ChangePasswordScreen> createState() => _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends State<ChangePasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _atualCtrl = TextEditingController();
  final _novaCtrl = TextEditingController();
  final _confirmarCtrl = TextEditingController();
  bool _salvando = false;
  String? _erro;

  @override
  void dispose() {
    _atualCtrl.dispose();
    _novaCtrl.dispose();
    _confirmarCtrl.dispose();
    super.dispose();
  }

  Future<void> _salvar() async {
    setState(() => _erro = null);
    if (!_formKey.currentState!.validate()) return;
    setState(() => _salvando = true);
    final t = AppLocalizations.of(context);
    try {
      await context.read<AuthService>().alterarSenha(
            senhaAtual: _atualCtrl.text,
            novaSenha: _novaCtrl.text,
          );
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(t.passwordChangedSuccess)));
      Navigator.of(context).pop();
    } on ApiException catch (e) {
      setState(() => _erro = e.message);
    } catch (_) {
      setState(() => _erro = t.changePasswordError);
    } finally {
      if (mounted) setState(() => _salvando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(t.changePasswordTitle)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextFormField(
                  controller: _atualCtrl,
                  obscureText: true,
                  decoration: InputDecoration(labelText: t.currentPasswordField),
                  validator: (v) => Validators.required(t, v, campo: t.currentPasswordField),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _novaCtrl,
                  obscureText: true,
                  decoration: InputDecoration(labelText: t.newPasswordField),
                  validator: (v) => Validators.senha(t, v),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _confirmarCtrl,
                  obscureText: true,
                  decoration: InputDecoration(labelText: t.confirmNewPasswordField),
                  validator: (v) => Validators.confirmarSenha(t, v, _novaCtrl.text),
                ),
                if (_erro != null) ...[
                  const SizedBox(height: 16),
                  Text(_erro!, style: TextStyle(color: context.colors.emergency)),
                ],
                const SizedBox(height: 28),
                ElevatedButton(
                  onPressed: _salvando ? null : _salvar,
                  child: _salvando
                      ? const SizedBox(
                          height: 22,
                          width: 22,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : Text(t.saveNewPasswordButton),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
