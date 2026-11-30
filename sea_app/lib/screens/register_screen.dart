import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../services/realtime_service.dart';
import '../theme/app_theme.dart';
import '../routes/app_routes.dart';
import '../utils/input_masks.dart';
import '../utils/validators.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nomeCtrl = TextEditingController();
  final _cpfCtrl = TextEditingController();
  final _nascimentoCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _telefoneCtrl = TextEditingController();
  final _senhaCtrl = TextEditingController();
  final _confirmarSenhaCtrl = TextEditingController();
  String? _erro;

  @override
  void dispose() {
    _nomeCtrl.dispose();
    _cpfCtrl.dispose();
    _nascimentoCtrl.dispose();
    _emailCtrl.dispose();
    _telefoneCtrl.dispose();
    _senhaCtrl.dispose();
    _confirmarSenhaCtrl.dispose();
    super.dispose();
  }

  DateTime _parseData(String texto) {
    final partes = texto.split('/');
    return DateTime(int.parse(partes[2]), int.parse(partes[1]), int.parse(partes[0]));
  }

  Future<void> _cadastrar() async {
    setState(() => _erro = null);
    if (!_formKey.currentState!.validate()) return;

    final auth = context.read<AuthService>();
    final t = AppLocalizations.of(context);
    try {
      await auth.cadastrar(
        nomeCompleto: _nomeCtrl.text.trim(),
        cpf: _cpfCtrl.text.replaceAll(RegExp(r'\D'), ''),
        dataNascimento: _parseData(_nascimentoCtrl.text.trim()),
        email: _emailCtrl.text.trim(),
        telefone: _telefoneCtrl.text.replaceAll(RegExp(r'\D'), ''),
        senha: _senhaCtrl.text,
      );
      if (!mounted) return;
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
      appBar: AppBar(title: Text(t.registerTitle)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextFormField(
                  controller: _nomeCtrl,
                  textCapitalization: TextCapitalization.words,
                  decoration: InputDecoration(labelText: t.fullNameField),
                  validator: (v) => Validators.required(t, v, campo: t.fullNameField),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _cpfCtrl,
                  keyboardType: TextInputType.number,
                  inputFormatters: [MascaraInputFormatter.cpf],
                  decoration: InputDecoration(labelText: t.cpfField),
                  validator: (v) => Validators.cpf(t, v),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _nascimentoCtrl,
                  keyboardType: TextInputType.number,
                  inputFormatters: [MascaraInputFormatter.data],
                  decoration: InputDecoration(
                    labelText: t.birthDateField,
                    hintText: t.birthDateHint,
                  ),
                  validator: (v) => Validators.dataNascimento(t, v),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  decoration: InputDecoration(labelText: t.emailField),
                  validator: (v) => Validators.email(t, v),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _telefoneCtrl,
                  keyboardType: TextInputType.number,
                  inputFormatters: [MascaraInputFormatter.telefone],
                  decoration: InputDecoration(labelText: t.phoneField),
                  validator: (v) => Validators.telefone(t, v),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _senhaCtrl,
                  obscureText: true,
                  decoration: InputDecoration(labelText: t.passwordField),
                  validator: (v) => Validators.senha(t, v),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _confirmarSenhaCtrl,
                  obscureText: true,
                  decoration: InputDecoration(labelText: t.confirmPasswordField),
                  validator: (v) => Validators.confirmarSenha(t, v, _senhaCtrl.text),
                ),
                if (_erro != null) ...[
                  const SizedBox(height: 16),
                  Text(_erro!, style: TextStyle(color: context.colors.emergency)),
                ],
                const SizedBox(height: 28),
                ElevatedButton(
                  onPressed: carregando ? null : _cadastrar,
                  child: carregando
                      ? const SizedBox(
                          height: 22,
                          width: 22,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : Text(t.registerTitle),
                ),
                const SizedBox(height: 16),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
