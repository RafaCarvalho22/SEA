import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../theme/app_theme.dart';
import '../utils/input_masks.dart';
import '../utils/validators.dart';

/// Tipos sanguíneos disponíveis para seleção.
const _tiposSanguineos = <String>['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({super.key});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nomeCtrl;
  late final TextEditingController _emailCtrl;
  late final TextEditingController _telefoneCtrl;
  late final TextEditingController _alergiasCtrl;
  late final TextEditingController _alergiasMedicamentosCtrl;
  late final TextEditingController _doencasCtrl;
  String? _tipoSanguineo;
  bool _salvando = false;
  String? _erro;

  @override
  void initState() {
    super.initState();
    final usuario = context.read<AuthService>().usuarioAtual!;
    _nomeCtrl = TextEditingController(text: usuario.nomeCompleto);
    _emailCtrl = TextEditingController(text: usuario.email);
    _telefoneCtrl = TextEditingController(text: MascaraInputFormatter.telefone.formatar(usuario.telefone));
    _alergiasCtrl = TextEditingController(text: usuario.alergias ?? '');
    _alergiasMedicamentosCtrl =
        TextEditingController(text: usuario.alergiasMedicamentos ?? '');
    _doencasCtrl = TextEditingController(text: usuario.doencas ?? '');
    // Só aceita um valor já presente na lista — evita erro do Dropdown caso
    // o backend um dia mande um valor fora do padrão esperado.
    _tipoSanguineo =
        _tiposSanguineos.contains(usuario.tipoSanguineo) ? usuario.tipoSanguineo : null;
  }

  @override
  void dispose() {
    _nomeCtrl.dispose();
    _emailCtrl.dispose();
    _telefoneCtrl.dispose();
    _alergiasCtrl.dispose();
    _alergiasMedicamentosCtrl.dispose();
    _doencasCtrl.dispose();
    super.dispose();
  }

  Future<void> _salvar() async {
    setState(() => _erro = null);
    if (!_formKey.currentState!.validate()) return;
    setState(() => _salvando = true);
    final t = AppLocalizations.of(context);
    try {
      await context.read<AuthService>().atualizarPerfil(
            nomeCompleto: _nomeCtrl.text.trim(),
            email: _emailCtrl.text.trim(),
            telefone: _telefoneCtrl.text.replaceAll(RegExp(r'\D'), ''),
            // Campos médicos são sempre enviados (mesmo vazios), para que o
            // cidadão consiga apagar uma informação preenchida antes.
            tipoSanguineo: _tipoSanguineo ?? '',
            alergias: _alergiasCtrl.text.trim(),
            alergiasMedicamentos: _alergiasMedicamentosCtrl.text.trim(),
            doencas: _doencasCtrl.text.trim(),
          );
      if (!mounted) return;
      Navigator.of(context).pop();
    } on ApiException catch (e) {
      setState(() => _erro = e.message);
    } catch (_) {
      setState(() => _erro = t.saveChangesError);
    } finally {
      if (mounted) setState(() => _salvando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final usuario = context.watch<AuthService>().usuarioAtual!;
    final t = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(t.editProfileTitle)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextFormField(
                  controller: TextEditingController(text: Validators.cpfOcultado(usuario.cpf)),
                  enabled: false,
                  decoration: InputDecoration(
                    labelText: t.cpfNotEditable,
                    prefixIcon: const Icon(Icons.badge_outlined),
                  ),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _nomeCtrl,
                  decoration: InputDecoration(labelText: t.fullNameField),
                  validator: (v) => Validators.required(t, v, campo: t.fullNameField),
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

                const SizedBox(height: 28),
                const Divider(),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Icon(Icons.medical_information_outlined, color: context.colors.primaryDark),
                    const SizedBox(width: 8),
                    Text(t.medicalInfoTitle, style: const TextStyle(fontWeight: FontWeight.w700)),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  t.medicalInfoHelp,
                  style: TextStyle(color: context.colors.textSecondary, fontSize: 13),
                ),
                const SizedBox(height: 16),

                DropdownButtonFormField<String>(
                  initialValue: _tipoSanguineo,
                  decoration: InputDecoration(
                    labelText: t.bloodTypeLabel,
                    prefixIcon: const Icon(Icons.bloodtype_outlined),
                  ),
                  hint: Text(t.bloodTypeNotInformedHint),
                  items: [
                    // Permite voltar explicitamente para "não informado"
                    // depois de já ter selecionado um tipo.
                    DropdownMenuItem<String>(
                      value: null,
                      child: Text(t.bloodTypeNotInformedHint),
                    ),
                    ..._tiposSanguineos
                        .map((tipo) => DropdownMenuItem(value: tipo, child: Text(tipo))),
                  ],
                  onChanged: (valor) => setState(() => _tipoSanguineo = valor),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _alergiasCtrl,
                  minLines: 1,
                  maxLines: 3,
                  decoration: InputDecoration(
                    labelText: t.allergiesLabel,
                    hintText: t.allergiesHint,
                    prefixIcon: const Icon(Icons.warning_amber_outlined),
                  ),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _alergiasMedicamentosCtrl,
                  minLines: 1,
                  maxLines: 3,
                  decoration: InputDecoration(
                    labelText: t.medicationAllergiesLabel,
                    hintText: t.medicationAllergiesHint,
                    prefixIcon: const Icon(Icons.medication_outlined),
                  ),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _doencasCtrl,
                  minLines: 1,
                  maxLines: 3,
                  decoration: InputDecoration(
                    labelText: t.diseasesLabel,
                    hintText: t.diseasesHint,
                    prefixIcon: const Icon(Icons.health_and_safety_outlined),
                  ),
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
                      : Text(t.saveChangesButton),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
