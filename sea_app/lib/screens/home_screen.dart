import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../services/auth_service.dart';
import '../services/notification_service.dart';
import '../services/occurrence_service.dart';
import '../theme/app_theme.dart';
import '../routes/app_routes.dart';
import '../widgets/emergency_card.dart';
import '../widgets/occurrence_card.dart';
import '../widgets/state_views.dart';
import '../widgets/suspension_banner.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<OccurrenceService>().carregarOcorrencias();
      context.read<NotificationService>().carregar();
    });
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthService>();
    final occurrences = context.watch<OccurrenceService>();
    final naoLidas = context.watch<NotificationService>().naoLidas;
    final usuario = auth.usuarioAtual;
    final emAberto = occurrences.ocorrenciaEmAbertoRecente;
    final suspenso = usuario?.suspenso ?? false;
    final t = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        actions: [
          IconButton(
            icon: Badge(
              isLabelVisible: naoLidas > 0,
              label: Text(naoLidas > 9 ? '9+' : '$naoLidas'),
              child: const Icon(Icons.notifications_none),
            ),
            tooltip: t.notificationsTooltip,
            onPressed: () => Navigator.of(context).pushNamed(AppRoutes.notifications),
          ),
          IconButton(
            icon: const Icon(Icons.person_outline),
            tooltip: t.profileTooltip,
            onPressed: () => Navigator.of(context).pushNamed(AppRoutes.profile),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: Column(
        children: [
          const SuspensionBanner(),
          Expanded(
            child: RefreshIndicator(
        onRefresh: () => context.read<OccurrenceService>().carregarOcorrencias(),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(
              t.greeting(usuario?.primeiroNome ?? ''),
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            Text(
              t.howCanWeHelp,
              style: TextStyle(fontSize: 16, color: context.colors.textSecondary),
            ),
            const SizedBox(height: 24),

            if (emAberto != null) ...[
              _ContinuarAtendimentoBanner(ocorrenciaId: emAberto.id, codigo: emAberto.codigo),
              const SizedBox(height: 20),
            ],

            // Com a conta suspensa não há como abrir chamado — mostrar o
            // botão só levaria a um erro no fim do caminho. O alerta no
            // topo explica o motivo e o prazo.
            if (!suspenso) ...[
              EmergencyCard(
                emoji: '🚨',
                titulo: t.requestAssistanceTitle,
                descricao: t.requestAssistanceSubtitle,
                destaque: true,
                onTap: () => Navigator.of(context).pushNamed(AppRoutes.emergency),
              ),
              const SizedBox(height: 16),
              const _AvisoTrote(),
            ],

            const SizedBox(height: 32),
            Text(
              t.myOccurrences,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 12),

            if (occurrences.carregando)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: LoadingView(),
              )
            else if (occurrences.ocorrencias.isEmpty)
              EmptyStateView(
                icone: '📭',
                mensagem: t.noOccurrencesYet,
              )
            else
              Column(
                children: occurrences.ocorrencias
                    .take(4)
                    .map(
                      (o) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: OccurrenceCard(
                          ocorrencia: o,
                          onTap: () =>
                              Navigator.of(context).pushNamed(AppRoutes.occurrence, arguments: o.id),
                        ),
                      ),
                    )
                    .toList(),
              ),

            const SizedBox(height: 8),
            Center(
              child: TextButton(
                onPressed: () => Navigator.of(context).pushNamed(AppRoutes.history),
                child: Text(t.viewFullHistory),
              ),
            ),
          ],
        ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ContinuarAtendimentoBanner extends StatelessWidget {
  final int ocorrenciaId;
  final String codigo;
  const _ContinuarAtendimentoBanner({required this.ocorrenciaId, required this.codigo});

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Semantics(
      liveRegion: true,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: context.colors.primaryDark.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: context.colors.primaryDark.withValues(alpha: 0.3)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t.ongoingOccurrenceBanner,
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            Text(t.occurrenceCode(codigo), style: TextStyle(color: context.colors.textSecondary)),
            const SizedBox(height: 12),
            OutlinedButton(
              onPressed: () =>
                  Navigator.of(context).pushNamed(AppRoutes.occurrence, arguments: ocorrenciaId),
              child: Text(t.continueAttendance),
            ),
          ],
        ),
      ),
    );
  }
}

/// Aviso legal fixo na Home: fazer um trote (comunicação falsa de
/// emergência) é crime previsto no Código Penal (art. 340) e pode gerar
/// detenção, multa e cobrança dos custos do atendimento indevido.
/// Mantido sempre visível — não é um alerta pontual, é uma informação
/// permanente sobre o uso responsável do serviço.
class _AvisoTrote extends StatelessWidget {
  const _AvisoTrote();

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Semantics(
      label: t.hoaxWarningSemantics,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: context.colors.warning.withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: context.colors.warning.withValues(alpha: 0.4)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.info_outline, color: context.colors.warning, size: 20),
            const SizedBox(width: 10),
            Expanded(
              child: RichText(
                text: TextSpan(
                  style: TextStyle(color: context.colors.textPrimary, fontSize: 13, height: 1.3),
                  children: [
                    TextSpan(
                      text: t.hoaxWarningTitle,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    TextSpan(text: t.hoaxWarningBody),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
