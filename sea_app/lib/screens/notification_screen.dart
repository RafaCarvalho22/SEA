import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../services/notification_service.dart';
import '../routes/app_routes.dart';
import '../widgets/notification_card.dart';
import '../widgets/state_views.dart';
import '../widgets/suspension_banner.dart';

class NotificationScreen extends StatefulWidget {
  const NotificationScreen({super.key});

  @override
  State<NotificationScreen> createState() => _NotificationScreenState();
}

class _NotificationScreenState extends State<NotificationScreen> {
  bool _marcandoTodas = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<NotificationService>().carregar();
    });
  }

  Future<void> _marcarTodasComoLidas() async {
    final t = AppLocalizations.of(context);
    setState(() => _marcandoTodas = true);
    try {
      await context.read<NotificationService>().marcarTodasComoLidas();
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(t.allNotificationsMarkedRead)));
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(t.markAllAsReadFailed)));
    } finally {
      if (mounted) setState(() => _marcandoTodas = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final service = context.watch<NotificationService>();
    final t = AppLocalizations.of(context);
    final temNaoLidas = service.naoLidas > 0;

    return Scaffold(
      appBar: AppBar(
        title: Text(t.notificationsTitle),
        actions: [
          // Só aparece quando há algo a marcar — um botão que não faz
          // nada só ocupa espaço e confunde.
          if (temNaoLidas)
            _marcandoTodas
                ? const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 20),
                    child: Center(
                      child: SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    ),
                  )
                : IconButton(
                    icon: const Icon(Icons.done_all),
                    tooltip: t.markAllAsRead,
                    onPressed: _marcarTodasComoLidas,
                  ),
        ],
      ),
      body: Column(
        children: [
          const SuspensionBanner(),
          Expanded(
            child: service.notificacoes.isEmpty
          ? EmptyStateView(icone: '🔔', mensagem: t.noNotificationsYet)
          : Column(
              children: [
                // Além do ícone na barra, um botão grande e rotulado: a
                // tela é usada por quem pode estar com pressa ou com
                // leitor de tela, e um ícone sozinho não se explica.
                if (temNaoLidas)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                    child: SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        icon: const Icon(Icons.done_all, size: 20),
                        label: Text('${t.markAllAsRead} (${service.naoLidas})'),
                        onPressed: _marcandoTodas ? null : _marcarTodasComoLidas,
                      ),
                    ),
                  ),
                Expanded(
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: service.notificacoes.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (_, i) {
                      final notificacao = service.notificacoes[i];
                      return NotificationCard(
                        notificacao: notificacao,
                        onTap: () {
                          context
                              .read<NotificationService>()
                              .marcarComoLida(notificacao.id);
                          if (notificacao.ocorrenciaId != null) {
                            Navigator.of(context).pushNamed(
                              AppRoutes.occurrence,
                              arguments: notificacao.ocorrenciaId,
                            );
                          }
                        },
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
