import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../services/occurrence_service.dart';
import '../routes/app_routes.dart';
import '../widgets/occurrence_card.dart';
import '../widgets/state_views.dart';
import '../widgets/suspension_banner.dart';

class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key});

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> with SingleTickerProviderStateMixin {
  late final TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<OccurrenceService>().carregarOcorrencias();
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final service = context.watch<OccurrenceService>();
    final t = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(
        title: Text(t.historyTitle),
        bottom: TabBar(
          controller: _tabController,
          labelColor: Theme.of(context).colorScheme.primary,
          tabs: [
            Tab(text: t.ongoingTab),
            Tab(text: t.finishedTab),
          ],
        ),
      ),
      body: Column(
        children: [
          const SuspensionBanner(),
          Expanded(
            child: service.carregando
          ? const LoadingView()
          : TabBarView(
              controller: _tabController,
              children: [
                _ListaOcorrencias(
                  lista: service.emAndamento,
                  mensagemVazia: t.noOngoingOccurrences,
                ),
                _ListaOcorrencias(
                  lista: service.finalizadas,
                  mensagemVazia: t.noFinishedOccurrences,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ListaOcorrencias extends StatelessWidget {
  final List lista;
  final String mensagemVazia;
  const _ListaOcorrencias({required this.lista, required this.mensagemVazia});

  @override
  Widget build(BuildContext context) {
    if (lista.isEmpty) {
      return EmptyStateView(mensagem: mensagemVazia);
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: lista.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, i) {
        final ocorrencia = lista[i];
        return OccurrenceCard(
          ocorrencia: ocorrencia,
          onTap: () => Navigator.of(context).pushNamed(AppRoutes.occurrence, arguments: ocorrencia.id),
        );
      },
    );
  }
}
