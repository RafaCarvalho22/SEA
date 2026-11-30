import 'package:flutter/material.dart';
import '../l10n/app_localizations.dart';
import '../routes/app_routes.dart';
import '../utils/constants.dart';
import '../widgets/emergency_card.dart';

class EmergencyScreen extends StatelessWidget {
  const EmergencyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(t.requestAssistanceTitle)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(
              t.whatEmergencyTypeQuestion,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 20),
            ...TipoEmergencia.values.map(
              (tipo) => Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: EmergencyTypeCard(
                  tipo: tipo,
                  onTap: () => Navigator.of(context)
                      .pushNamed(AppRoutes.occurrenceConfirm, arguments: tipo),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
