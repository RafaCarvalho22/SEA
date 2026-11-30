import 'package:flutter/material.dart';
import '../l10n/app_localizations.dart';
import '../theme/app_theme.dart';

/// Tela de mensagens rápidas (pré-definidas).
///
/// Portada do protótipo original do SEA como recurso de acessibilidade:
/// em uma emergência, digitar pode ser difícil ou impossível para algumas
/// pessoas — esta tela permite enviar frases comuns com um único toque.
///
/// Uso: `Navigator.push` retornando a mensagem escolhida (String) via pop,
/// para quem chamou decidir o que fazer com ela — usada na tela de
/// descrição da emergência ([OccurrenceConfirmScreen]), para ajudar a
/// preencher o campo de descrição sem precisar digitar.
class QuickMessageScreen extends StatelessWidget {
  const QuickMessageScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    final mensagens = t.quickMessages;
    return Scaffold(
      appBar: AppBar(title: Text(t.quickMessagesTitle)),
      body: SafeArea(
        child: ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: mensagens.length,
          separatorBuilder: (_, __) => const SizedBox(height: 10),
          itemBuilder: (context, i) {
            final mensagem = mensagens[i];
            return Semantics(
              button: true,
              label: t.sendMessageSemantics(mensagem),
              child: Material(
                color: context.colors.surface,
                borderRadius: BorderRadius.circular(14),
                elevation: 1,
                child: InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () => Navigator.of(context).pop(mensagem),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 18),
                    child: Row(
                      children: [
                        Icon(Icons.flash_on, color: context.colors.primaryDark),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Text(
                            mensagem,
                            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w500),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
