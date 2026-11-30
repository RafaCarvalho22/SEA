import 'package:flutter/material.dart';
import '../l10n/app_localizations.dart';
import '../theme/app_theme.dart';

class LoadingView extends StatelessWidget {
  final String? mensagem;
  const LoadingView({super.key, this.mensagem});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          CircularProgressIndicator(color: context.colors.primaryDark),
          if (mensagem != null) ...[
            const SizedBox(height: 16),
            Text(mensagem!, style: TextStyle(color: context.colors.textSecondary)),
          ],
        ],
      ),
    );
  }
}

class EmptyStateView extends StatelessWidget {
  final String icone;
  final String mensagem;
  const EmptyStateView({super.key, this.icone = '📭', required this.mensagem});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(icone, style: const TextStyle(fontSize: 48)),
            const SizedBox(height: 12),
            Text(
              mensagem,
              textAlign: TextAlign.center,
              style: TextStyle(color: context.colors.textSecondary, fontSize: 16),
            ),
          ],
        ),
      ),
    );
  }
}

class ErrorStateView extends StatelessWidget {
  final String mensagem;
  final VoidCallback? onTentarNovamente;

  const ErrorStateView({super.key, required this.mensagem, this.onTentarNovamente});

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.wifi_off_rounded, size: 44, color: context.colors.emergency),
            const SizedBox(height: 12),
            Text(
              mensagem,
              textAlign: TextAlign.center,
              style: TextStyle(color: context.colors.textPrimary, fontSize: 15),
            ),
            if (onTentarNovamente != null) ...[
              const SizedBox(height: 20),
              OutlinedButton(
                onPressed: onTentarNovamente,
                child: Text(t.retry),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Banner simples exibido no topo das telas quando não há conexão.
class OfflineBanner extends StatelessWidget {
  const OfflineBanner({super.key});

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Semantics(
      liveRegion: true,
      label: t.offlineSemantics,
      child: Container(
        width: double.infinity,
        color: context.colors.warning,
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Text(
          t.offlineBanner,
          textAlign: TextAlign.center,
          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}
