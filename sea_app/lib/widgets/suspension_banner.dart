import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../models/usuario.dart';
import '../routes/app_routes.dart';
import '../services/auth_service.dart';
import '../theme/app_theme.dart';

/// Faixa fixa no topo das telas quando a conta está suspensa.
///
/// Fica visível em todas as telas que o usuário suspenso ainda acessa
/// (início, histórico, notificações, perfil) — não adianta avisar só uma
/// vez: a pessoa precisa entender, a qualquer momento, por que não
/// consegue abrir um chamado e até quando isso dura.
///
/// Mostra o alerta recolhido; tocando, abre o motivo completo, o prazo
/// de revisão e os telefones de emergência.
class SuspensionBanner extends StatelessWidget {
  const SuspensionBanner({super.key});

  @override
  Widget build(BuildContext context) {
    final usuario = context.watch<AuthService>().usuarioAtual;
    if (usuario == null || !usuario.suspenso) return const SizedBox.shrink();

    final prazo = usuario.prazoRevisaoEm;
    final textoPrazo = prazo != null
        ? 'Em revisão até ${DateFormat('dd/MM/yyyy').format(prazo)}.'
        : 'Aguardando revisão da coordenação.';

    return Material(
      color: context.colors.emergency,
      child: InkWell(
        onTap: () => _mostrarDetalhes(context, usuario, prazo),
        child: Semantics(
          liveRegion: true,
          button: true,
          label:
              'Conta suspensa. $textoPrazo Toque para ver o motivo e os telefones de emergência.',
          child: SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              child: Row(
                children: [
                  const Icon(Icons.block, color: Colors.white, size: 20),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Conta suspensa',
                          style: TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                            fontSize: 14,
                          ),
                        ),
                        Text(
                          usuario.suspensoOcorrenciaCodigo != null
                              ? '$textoPrazo Referente à ${usuario.suspensoOcorrenciaCodigo}.'
                              : '$textoPrazo Você não pode abrir novos chamados.',
                          style: const TextStyle(color: Colors.white, fontSize: 12.5),
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right, color: Colors.white),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _mostrarDetalhes(BuildContext context, Usuario usuario, DateTime? prazo) {
    final motivo = usuario.motivoSuspensao;
    final codigoOcorrencia = usuario.suspensoOcorrenciaCodigo;
    final idOcorrencia = usuario.suspensoOcorrenciaId;
    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Sua conta está suspensa'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (motivo != null && motivo.trim().isNotEmpty) ...[
                const Text('Motivo', style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 4),
                Text(motivo),
                const SizedBox(height: 16),
              ],
              // Ocorrência que originou a suspensão: o usuário consegue
              // abrir a conversa e ver o que foi questionado.
              if (codigoOcorrencia != null) ...[
                const Text('Ocorrência relacionada',
                    style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 4),
                if (idOcorrencia != null)
                  TextButton.icon(
                    style: TextButton.styleFrom(
                      padding: EdgeInsets.zero,
                      alignment: Alignment.centerLeft,
                      minimumSize: const Size(0, 36),
                    ),
                    icon: const Icon(Icons.open_in_new, size: 18),
                    label: Text('Abrir $codigoOcorrencia'),
                    onPressed: () {
                      Navigator.of(context).pop();
                      Navigator.of(context).pushNamed(
                        AppRoutes.occurrence,
                        arguments: idOcorrencia,
                      );
                    },
                  )
                else
                  Text(codigoOcorrencia),
                const SizedBox(height: 16),
              ],
              const Text('Revisão', style: TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              Text(
                prazo != null
                    ? 'A coordenação vai revisar sua suspensão até '
                        '${DateFormat('dd/MM/yyyy').format(prazo)}. '
                        'Se for liberada, você volta a abrir chamados pelo app.'
                    : 'A coordenação vai revisar sua suspensão. Se for liberada, '
                        'você volta a abrir chamados pelo app.',
              ),
              const SizedBox(height: 16),
              const Text('Enquanto isso', style: TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              const Text(
                'Você continua vendo seu histórico, suas notificações e seu perfil.\n\n'
                'Em caso de emergência, ligue:\n'
                '• 190 — Polícia\n'
                '• 192 — SAMU\n'
                '• 193 — Bombeiros',
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Entendi'),
          ),
        ],
      ),
    );
  }
}
