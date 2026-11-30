import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../l10n/app_localizations.dart';
import '../models/ocorrencia.dart';
import '../theme/app_theme.dart';
import '../utils/constants.dart';

class OccurrenceCard extends StatelessWidget {
  final Ocorrencia ocorrencia;
  final VoidCallback onTap;

  const OccurrenceCard({super.key, required this.ocorrencia, required this.onTap});

  Color _corStatus(BuildContext context) {
    switch (ocorrencia.status) {
      case StatusOcorrencia.aguardando:
        return context.colors.warning;
      case StatusOcorrencia.emAtendimento:
        return context.colors.primaryDark;
      case StatusOcorrencia.finalizada:
        return context.colors.success;
      case StatusOcorrencia.cancelada:
        return context.colors.textSecondary;
    }
  }

  @override
  Widget build(BuildContext context) {
    final dataFormatada = DateFormat("dd/MM/yyyy 'às' HH:mm").format(ocorrencia.criadaEm);
    final t = AppLocalizations.of(context);
    final tipoTitulo = t.tipoEmergenciaTitulo(ocorrencia.tipo);
    final statusTitulo = t.statusOcorrenciaTitulo(ocorrencia.status);

    return Semantics(
      button: true,
      label: 'Ocorrência ${ocorrencia.codigo}, $tipoTitulo, status $statusTitulo',
      child: Card(
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Text(ocorrencia.tipo.emoji, style: const TextStyle(fontSize: 32)),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        ocorrencia.codigo,
                        style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
                      ),
                      const SizedBox(height: 2),
                      Text(tipoTitulo,
                          style: TextStyle(color: context.colors.textSecondary)),
                      const SizedBox(height: 2),
                      Text(dataFormatada,
                          style: TextStyle(color: context.colors.textSecondary, fontSize: 13)),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: _corStatus(context).withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    statusTitulo,
                    style: TextStyle(
                      color: _corStatus(context),
                      fontWeight: FontWeight.w600,
                      fontSize: 12,
                    ),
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
