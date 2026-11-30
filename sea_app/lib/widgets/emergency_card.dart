import 'package:flutter/material.dart';
import '../l10n/app_localizations.dart';
import '../theme/app_theme.dart';
import '../utils/constants.dart';

/// Card grande usado na tela Home ("Solicitar atendimento") e também
/// como base visual para os cards de seleção de tipo de emergência.
class EmergencyCard extends StatelessWidget {
  final String? emoji;
  final String titulo;
  final String? descricao;
  final VoidCallback onTap;
  final bool destaque;

  const EmergencyCard({
    super.key,
    this.emoji,
    required this.titulo,
    this.descricao,
    required this.onTap,
    this.destaque = false,
  });

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: descricao != null ? '$titulo. $descricao' : titulo,
      child: Material(
        color: destaque ? context.colors.emergency : context.colors.surface,
        borderRadius: BorderRadius.circular(18),
        elevation: destaque ? 2 : 1,
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Row(
              children: [
                Text(emoji ?? '🚨', style: const TextStyle(fontSize: 40)),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        titulo,
                        style: TextStyle(
                          fontSize: destaque ? 22 : 18,
                          fontWeight: FontWeight.w700,
                          color: destaque ? Colors.white : context.colors.textPrimary,
                        ),
                      ),
                      if (descricao != null) ...[
                        const SizedBox(height: 4),
                        Text(
                          descricao!,
                          style: TextStyle(
                            fontSize: 14,
                            color: destaque ? Colors.white.withValues(alpha: 0.9) : context.colors.textSecondary,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                Icon(Icons.chevron_right,
                    color: destaque ? Colors.white : context.colors.textSecondary),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Card específico usado na tela de seleção de tipo de emergência,
/// já mapeado a partir do enum [TipoEmergencia].
///
/// Cada tipo ganha um pequeno círculo de acento com a cor associada ao
/// serviço (ver [AppTheme.colorForTipo]) — isso ajuda a diferenciar as
/// opções visualmente, sem que a identidade geral do app (definida pelo
/// teal neutro da marca) pareça pertencer a um único órgão.
class EmergencyTypeCard extends StatelessWidget {
  final TipoEmergencia tipo;
  final VoidCallback onTap;

  const EmergencyTypeCard({super.key, required this.tipo, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final corAcento = AppTheme.colorForTipo(tipo);
    final t = AppLocalizations.of(context);
    final titulo = t.tipoEmergenciaTitulo(tipo);
    final descricao = t.tipoEmergenciaDescricao(tipo);
    return Semantics(
      button: true,
      label: '$titulo. $descricao',
      child: Material(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(18),
        elevation: 1,
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Row(
              children: [
                Container(
                  width: 52,
                  height: 52,
                  decoration: BoxDecoration(
                    color: corAcento.withValues(alpha: 0.14),
                    shape: BoxShape.circle,
                  ),
                  alignment: Alignment.center,
                  child: Text(tipo.emoji, style: const TextStyle(fontSize: 26)),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        titulo,
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: context.colors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        descricao,
                        style: TextStyle(fontSize: 14, color: context.colors.textSecondary),
                      ),
                    ],
                  ),
                ),
                Container(
                  width: 6,
                  height: 40,
                  decoration: BoxDecoration(
                    color: corAcento,
                    borderRadius: BorderRadius.circular(3),
                  ),
                ),
                const SizedBox(width: 10),
                Icon(Icons.chevron_right, color: context.colors.textSecondary),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
