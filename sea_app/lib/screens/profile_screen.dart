import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../services/auth_service.dart';
import '../services/realtime_service.dart';
import '../theme/app_theme.dart';
import '../routes/app_routes.dart';
import '../utils/file_image_provider.dart';
import '../utils/input_masks.dart';
import '../utils/validators.dart';
import '../widgets/suspension_banner.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  static String _valorOuNaoInformado(AppLocalizations t, String? valor) =>
      (valor == null || valor.trim().isEmpty) ? t.notInformed : valor;

  Future<void> _confirmarLogout(BuildContext context) async {
    final t = AppLocalizations.of(context);
    final confirmar = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: Text(t.logoutConfirmTitle),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(t.cancel)),
          TextButton(onPressed: () => Navigator.pop(context, true), child: Text(t.logoutButton)),
        ],
      ),
    );
    if (confirmar == true && context.mounted) {
      context.read<RealtimeService>().desconectar();
      await context.read<AuthService>().logout();
      if (context.mounted) {
        Navigator.of(context).pushNamedAndRemoveUntil(AppRoutes.login, (route) => false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final usuario = context.watch<AuthService>().usuarioAtual;
    if (usuario == null) return const SizedBox.shrink();
    final t = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(t.myProfileTitle)),
      body: Column(
        children: [
          const SuspensionBanner(),
          Expanded(
            child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Center(
            child: CircleAvatar(
              radius: 48,
              backgroundColor: context.colors.primaryDark,
              backgroundImage: (usuario.fotoUrl != null && usuario.fotoUrl!.isNotEmpty)
                  ? anyImageProvider(usuario.fotoUrl!)
                  : null,
              child: (usuario.fotoUrl == null || usuario.fotoUrl!.isEmpty)
                  ? Text(
                      usuario.primeiroNome.substring(0, 1).toUpperCase(),
                      style: const TextStyle(fontSize: 32, color: Colors.white),
                    )
                  : null,
            ),
          ),
          const SizedBox(height: 24),
          _InfoTile(label: t.nameLabel, valor: usuario.nomeCompleto),
          _InfoTile(label: t.cpfLabel, valor: Validators.cpfOcultado(usuario.cpf)),
          _InfoTile(label: t.emailLabel, valor: usuario.email),
          _InfoTile(label: t.phoneLabel, valor: MascaraInputFormatter.telefone.formatar(usuario.telefone)),
          _InfoTile(
            label: t.birthDateLabel,
            valor: DateFormat('dd/MM/yyyy').format(usuario.dataNascimento),
          ),
          const SizedBox(height: 20),

          // ---- Informações médicas ----
          // Exibidas para o próprio cidadão conferir o que será visto pela
          // equipe de atendimento em caso de emergência.
          Row(
            children: [
              Icon(Icons.medical_information_outlined, color: context.colors.primaryDark, size: 20),
              const SizedBox(width: 8),
              Text(t.medicalInfoTitle, style: const TextStyle(fontWeight: FontWeight.w700)),
            ],
          ),
          const SizedBox(height: 8),
          _InfoTile(
            label: t.bloodTypeLabel,
            valor: _valorOuNaoInformado(t, usuario.tipoSanguineo),
          ),
          _InfoTile(
            label: t.allergiesLabel,
            valor: _valorOuNaoInformado(t, usuario.alergias),
          ),
          _InfoTile(
            label: t.medicationAllergiesLabel,
            valor: _valorOuNaoInformado(t, usuario.alergiasMedicamentos),
          ),
          _InfoTile(
            label: t.diseasesLabel,
            valor: _valorOuNaoInformado(t, usuario.doencas),
          ),
          const SizedBox(height: 8),
          ElevatedButton(
            onPressed: () => Navigator.of(context).pushNamed(AppRoutes.editProfile),
            child: Text(t.editDataButton),
          ),
          const SizedBox(height: 12),
          OutlinedButton(
            onPressed: () => Navigator.of(context).pushNamed(AppRoutes.changePassword),
            child: Text(t.changePasswordButton),
          ),
          const SizedBox(height: 12),
          OutlinedButton(
            onPressed: () => Navigator.of(context).pushNamed(AppRoutes.settings),
            child: Text(t.settingsButton),
          ),
          const SizedBox(height: 12),
          OutlinedButton(
            style: OutlinedButton.styleFrom(
              side: BorderSide(color: context.colors.emergency),
              foregroundColor: context.colors.emergency,
            ),
            onPressed: () => _confirmarLogout(context),
            child: Text(t.logoutButton),
          ),
        ],
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoTile extends StatelessWidget {
  final String label;
  final String valor;
  const _InfoTile({required this.label, required this.valor});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: TextStyle(color: context.colors.textSecondary, fontSize: 13)),
          const SizedBox(height: 2),
          Text(valor, style: const TextStyle(fontSize: 16)),
          const Divider(height: 20),
        ],
      ),
    );
  }
}
