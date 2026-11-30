import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../routes/app_routes.dart';
import '../services/auth_service.dart';
import '../services/realtime_service.dart';
import '../theme/app_theme.dart';

/// Tela de abertura do app.
///
/// Mostra a marca do SEA por um curto instante enquanto verifica, em
/// paralelo, se já existe uma sessão salva — e então decide se o cidadão
/// vai para a Home (sessão válida) ou para o Login (sem sessão / token
/// expirado). Substitui o antigo `_StartupGate` interno do main.dart,
/// que fazia a mesma verificação mas sem nenhuma marca visual.
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  static const _duracaoMinima = Duration(milliseconds: 1400);

  @override
  void initState() {
    super.initState();
    _iniciar();
  }

  Future<void> _iniciar() async {
    final auth = context.read<AuthService>();
    // Roda a verificação de sessão e um pequeno tempo mínimo de exibição
    // da marca em paralelo, para a splash não "piscar" em conexões rápidas
    // nem parecer travada em conexões lentas.
    await Future.wait([
      auth.restaurarSessao(),
      Future.delayed(_duracaoMinima),
    ]);
    if (!mounted) return;

    // Conecta o tempo real (chat, atualizações de status, notificações)
    // assim que a sessão é confirmada — fica ativo durante todo o app,
    // não só enquanto o chat de uma ocorrência está aberto.
    if (auth.estaLogado) {
      final token = await auth.obterToken();
      if (token != null && mounted) {
        context.read<RealtimeService>().conectar(token);
      }
    }

    if (!mounted) return;
    Navigator.of(context).pushReplacementNamed(
      auth.estaLogado ? AppRoutes.home : AppRoutes.login,
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Scaffold(
      backgroundColor: context.colors.primaryDark,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 96,
              height: 96,
              decoration: const BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
              ),
              alignment: Alignment.center,
              child: Text(
                'SEA',
                style: TextStyle(
                  color: context.colors.primaryDark,
                  fontSize: 26,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            const SizedBox(height: 20),
            Text(
              t.appBrandSubtitle,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 16,
                fontWeight: FontWeight.w500,
              ),
            ),
            const SizedBox(height: 32),
            const SizedBox(
              width: 28,
              height: 28,
              child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.5),
            ),
          ],
        ),
      ),
    );
  }
}
