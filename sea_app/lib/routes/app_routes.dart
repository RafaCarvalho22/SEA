import 'package:flutter/material.dart';
import '../screens/login_screen.dart';
import '../screens/reset_password_screen.dart';
import '../screens/forgot_password_screen.dart';
import '../screens/register_screen.dart';
import '../screens/home_screen.dart';
import '../screens/emergency_screen.dart';
import '../screens/occurrence_confirm_screen.dart';
import '../screens/occurrence_attendance_screen.dart';
import '../screens/history_screen.dart';
import '../screens/notification_screen.dart';
import '../screens/profile_screen.dart';
import '../screens/edit_profile_screen.dart';
import '../screens/change_password_screen.dart';
import '../screens/settings_screen.dart';
import '../utils/constants.dart';

/// Nomes de rotas do aplicativo (ver seção 33 do escopo).
class AppRoutes {
  AppRoutes._();

  static const String login = '/login';
  static const String forgotPassword = '/forgot-password';
  static const String resetPassword = '/reset-password';
  static const String register = '/register';
  static const String home = '/home';
  static const String emergency = '/emergency';
  static const String occurrenceConfirm = '/occurrence-confirm';
  static const String occurrence = '/occurrence';
  static const String history = '/history';
  static const String notifications = '/notifications';
  static const String profile = '/profile';
  static const String editProfile = '/edit-profile';
  static const String changePassword = '/change-password';
  static const String settings = '/settings';

  static Map<String, WidgetBuilder> get routes => {
        login: (_) => const LoginScreen(),
        forgotPassword: (_) => const ForgotPasswordScreen(),
        register: (_) => const RegisterScreen(),
        home: (_) => const HomeScreen(),
        emergency: (_) => const EmergencyScreen(),
        history: (_) => const HistoryScreen(),
        notifications: (_) => const NotificationScreen(),
        profile: (_) => const ProfileScreen(),
        editProfile: (_) => const EditProfileScreen(),
        changePassword: (_) => const ChangePasswordScreen(),
        settings: (_) => const SettingsScreen(),
      };

  /// Rotas que exigem argumentos são tratadas via [onGenerateRoute] no
  /// main.dart (occurrenceConfirm precisa do [TipoEmergencia] escolhido,
  /// occurrence precisa do id da ocorrência).
  static Route<dynamic>? onGenerateRoute(RouteSettings settings) {
    switch (settings.name) {
      case resetPassword:
        // Recebe o e-mail informado na etapa anterior, para o usuário não
        // precisar digitá-lo de novo junto com o código.
        final email = settings.arguments as String;
        return MaterialPageRoute(builder: (_) => ResetPasswordScreen(email: email));
      case occurrenceConfirm:
        final tipo = settings.arguments as TipoEmergencia;
        return MaterialPageRoute(
          builder: (_) => OccurrenceConfirmScreen(tipo: tipo),
        );
      case occurrence:
        final ocorrenciaId = settings.arguments as int;
        return MaterialPageRoute(
          builder: (_) => OccurrenceAttendanceScreen(ocorrenciaId: ocorrenciaId),
        );
      default:
        return null;
    }
  }
}
