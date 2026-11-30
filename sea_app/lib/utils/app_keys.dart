import 'package:flutter/material.dart';

/// Chaves globais que permitem navegar ou mostrar um SnackBar de
/// qualquer lugar do app — mesmo de dentro de um serviço puro (sem
/// BuildContext), como o [RealtimeService], que precisa avisar o
/// cidadão sobre uma notificação em tempo real independente de qual
/// tela esteja aberta no momento.
final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();
final GlobalKey<ScaffoldMessengerState> scaffoldMessengerKey =
    GlobalKey<ScaffoldMessengerState>();
