import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../l10n/app_localizations.dart';
import '../models/notificacao.dart';
import '../theme/app_theme.dart';

class NotificationCard extends StatelessWidget {
  final Notificacao notificacao;
  final VoidCallback onTap;

  const NotificationCard({super.key, required this.notificacao, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final dataFormatada = DateFormat("dd/MM 'às' HH:mm").format(notificacao.criadaEm);
    final t = AppLocalizations.of(context);

    return Semantics(
      button: true,
      label:
          '${notificacao.lida ? t.readLabel : t.unreadLabel}. ${notificacao.titulo}. ${notificacao.descricao}. $dataFormatada',
      child: Card(
        color: notificacao.lida ? Colors.white : context.colors.primaryDark.withValues(alpha: 0.06),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(notificacao.tipo.emoji, style: const TextStyle(fontSize: 26)),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(notificacao.titulo,
                          style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                      const SizedBox(height: 4),
                      Text(notificacao.descricao,
                          style: TextStyle(color: context.colors.textSecondary)),
                      const SizedBox(height: 6),
                      Text(dataFormatada,
                          style: TextStyle(color: context.colors.textSecondary, fontSize: 12)),
                    ],
                  ),
                ),
                if (!notificacao.lida)
                  Container(
                    width: 10,
                    height: 10,
                    margin: const EdgeInsets.only(top: 4),
                    decoration: BoxDecoration(
                      color: context.colors.primaryDark,
                      shape: BoxShape.circle,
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
