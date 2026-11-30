import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:provider/provider.dart';
import 'l10n/app_localizations.dart';
import 'routes/app_routes.dart';
import 'screens/splash_screen.dart';
import 'services/api_service.dart';
import 'services/auth_service.dart';
import 'services/logging_service.dart';
import 'services/message_service.dart';
import 'services/notification_service.dart';
import 'services/occurrence_service.dart';
import 'services/realtime_service.dart';
import 'services/settings_service.dart';
import 'theme/app_theme.dart';
import 'utils/app_keys.dart';

void main() {
  // Captura qualquer erro não tratado do Flutter (erros de renderização,
  // de widgets, etc.) e registra para monitoramento, além de continuar
  // mostrando o erro normalmente no console (comportamento padrão).
  FlutterError.onError = (FlutterErrorDetails details) {
    FlutterError.presentError(details);
    LoggingService.instance.erro(
      'app',
      'Erro não tratado (Flutter)',
      {
        'excecao': details.exceptionAsString(),
        'biblioteca': details.library,
      },
    );
  };

  // Captura qualquer erro não tratado fora do ciclo de widgets (ex.: numa
  // Future/async sem try/catch) — a segunda camada de monitoramento de
  // crash, cobrindo o que o FlutterError.onError sozinho não pega.
  runZonedGuarded(
    () => runApp(const SeaApp()),
    (Object error, StackTrace stack) {
      LoggingService.instance.erro(
        'app',
        'Erro não tratado (zona assíncrona)',
        {'excecao': error.toString()},
      );
    },
  );
}

class SeaApp extends StatefulWidget {
  const SeaApp({super.key});

  @override
  State<SeaApp> createState() => _SeaAppState();
}

class _SeaAppState extends State<SeaApp> with WidgetsBindingObserver {
  // Criados uma única vez aqui (em vez de dentro de build(), e em vez de
  // usar `create:` do Provider) porque o RealtimeService precisa de uma
  // referência direta aos três para repassar eventos de tempo real (nova
  // mensagem, operador assumiu, ocorrência atualizada/finalizada) assim
  // que chegam pelo socket — não dá pra usar `context.read` de dentro de
  // um serviço. Ficando em initState (não em build), garantimos que
  // nunca serão recriados por engano numa reconstrução do widget raiz.
  late final AuthService _authService;
  late final OccurrenceService _occurrenceService;
  late final MessageService _messageService;
  late final NotificationService _notificationService;
  late final RealtimeService _realtimeService;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // AuthService é criado aqui (e não no MultiProvider) porque o
    // RealtimeService precisa dele para recarregar o perfil quando a
    // central suspende ou libera a conta.
    _authService = AuthService();
    _occurrenceService = OccurrenceService();
    _messageService = MessageService();
    _notificationService = NotificationService();
    _realtimeService = RealtimeService(
      occurrenceService: _occurrenceService,
      messageService: _messageService,
      notificationService: _notificationService,
      authService: _authService,
    );
    ApiService.instance.onContaBloqueada = _aoContaBloqueada;
  }

  bool _tratandoContaBloqueada = false;

  /// A conta foi suspensa ou removida por um coordenador enquanto a
  /// sessão estava aberta: encerra a sessão, volta ao login e explica o
  /// motivo. A mensagem do backend já traz os telefones de emergência
  /// (190/192/193) — a pessoa não pode ficar sem saber como pedir socorro.
  Future<void> _aoContaBloqueada(String mensagem, {required bool suspensa}) async {
    // Várias requisições podem falhar ao mesmo tempo; trata uma vez só.
    if (_tratandoContaBloqueada) return;
    final contexto = navigatorKey.currentContext;
    if (contexto == null) return;
    _tratandoContaBloqueada = true;

    try {
      if (suspensa) {
        // Suspensão NÃO encerra a sessão: a pessoa continua vendo
        // histórico, notificações e perfil. Rebuscamos o perfil para o
        // alerta do topo aparecer com o motivo e o prazo atualizados.
        await contexto.read<AuthService>().recarregarPerfil();
      } else {
        _realtimeService.desconectar();
        await contexto.read<AuthService>().logout();
        navigatorKey.currentState?.pushNamedAndRemoveUntil(AppRoutes.login, (_) => false);
      }

      WidgetsBinding.instance.addPostFrameCallback((_) {
        final ctx = navigatorKey.currentContext;
        if (ctx == null) return;
        showDialog<void>(
          context: ctx,
          builder: (dialogContext) => AlertDialog(
            title: Text(suspensa ? 'Conta suspensa' : 'Acesso ao app bloqueado'),
            content: Text(mensagem),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(dialogContext).pop(),
                child: const Text('Entendi'),
              ),
            ],
          ),
        );
      });
    } finally {
      _tratandoContaBloqueada = false;
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Ao voltar do segundo plano (ou de outra aba, na web), o socket pode
    // ter sido suspenso pelo sistema e eventos podem ter se perdido —
    // puxamos o estado atual do backend para as telas não mostrarem
    // dados velhos.
    if (state == AppLifecycleState.resumed) {
      _realtimeService.ressincronizar();
    }
    super.didChangeAppLifecycleState(state);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _realtimeService.desconectar();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        // AuthService concentra sessão/login e é usado por todo o app,
        // por isso escolhemos Provider (mais simples que Riverpod aqui) —
        // ver explicação da escolha de arquitetura na documentação do projeto.
        ChangeNotifierProvider.value(value: _authService),
        ChangeNotifierProvider.value(value: _occurrenceService),
        ChangeNotifierProvider.value(value: _messageService),
        ChangeNotifierProvider.value(value: _notificationService),
        ChangeNotifierProvider(create: (_) => SettingsService()),
        Provider.value(value: _realtimeService),
      ],
      child: Builder(
        builder: (context) {
          // Fica dentro do MultiProvider para poder observar o
          // SettingsService (tema e tamanho de texto escolhidos pelo
          // usuário na tela de Configurações).
          final settings = context.watch<SettingsService>();
          return MaterialApp(
            navigatorKey: navigatorKey,
            scaffoldMessengerKey: scaffoldMessengerKey,
            title: 'SEA - Sistema de Emergência Acessível',
            debugShowCheckedModeBanner: false,
            // Idioma escolhido na tela de Configurações (ver
            // SettingsService.idioma). Quando `null` (idioma ainda não
            // traduzido, como o Espanhol), o Flutter cai de volta para a
            // Locale do próprio aparelho.
            locale: AppLocalizations.localeParaIdioma(settings.idioma),
            supportedLocales: AppLocalizations.supportedLocales,
            localizationsDelegates: const [
              AppLocalizations.delegate,
              GlobalMaterialLocalizations.delegate,
              GlobalWidgetsLocalizations.delegate,
              GlobalCupertinoLocalizations.delegate,
            ],
            theme: AppTheme.construirTema(escuro: false, altoContraste: settings.altoContraste),
            darkTheme: AppTheme.construirTema(escuro: true, altoContraste: settings.altoContraste),
            themeMode: settings.themeMode,
            // O tamanho de texto é controlado pela preferência de
            // acessibilidade do usuário (tela de Configurações), com um
            // teto para não quebrar o layout em telas de emergência.
            builder: (context, child) {
              final mediaQuery = MediaQuery.of(context);
              final escala = TextScaler.linear(settings.fatorTexto);
              return MediaQuery(
                data: mediaQuery.copyWith(textScaler: escala),
                child: child!,
              );
            },
            initialRoute: '/',
            onGenerateRoute: (routeSettings) {
              if (routeSettings.name == '/') {
                return MaterialPageRoute(builder: (_) => const SplashScreen());
              }
              final rotaComArgumentos = AppRoutes.onGenerateRoute(routeSettings);
              if (rotaComArgumentos != null) return rotaComArgumentos;
              final builder = AppRoutes.routes[routeSettings.name];
              if (builder != null) return MaterialPageRoute(builder: builder);
              return null;
            },
          );
        },
      ),
    );
  }
}
