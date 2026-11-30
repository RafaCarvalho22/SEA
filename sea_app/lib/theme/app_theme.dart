import 'package:flutter/material.dart';
import '../utils/constants.dart';

/// Paleta de cores do SEA.
///
/// Escolha proposital: a identidade visual do app (cor de marca, botões,
/// AppBar) usa um verde-azulado (teal) institucional — uma cor associada a
/// segurança e serviços de emergência de forma genérica, e que não remete
/// especificamente a nenhum órgão isolado (evitamos o azul tradicional de
/// polícia, o vermelho de SAMU/bombeiros como cor "dona" do app, etc.).
/// O vermelho ([emergency]) continua existindo, mas reservado apenas para
/// o botão/estado de "emergência crítica" — é um alerta universal, não a
/// cor de marca do aplicativo.
///
/// Cada tipo de ocorrência (polícia, SAMU, bombeiros, defesa civil, outro)
/// tem uma cor de destaque própria (ver [AppTheme.colorForTipo]), usada
/// apenas como acento visual pontual nos cards de seleção — assim o app
/// deixa claro que atende a todos os serviços por igual, sem favorecer
/// nenhum deles na sua identidade principal.
class AppColors {
  AppColors._();

  static const Color background = Color(0xFFF6F8F8); // branco gelo neutro
  static const Color surface = Colors.white;

  // Identidade principal do app — teal institucional (neutro entre serviços).
  static const Color primary = Color(0xFF3E8E8B); // teal médio
  static const Color primaryDark = Color(0xFF1E4E4C); // teal escuro (destaque)

  static const Color textPrimary = Color(0xFF24302F); // cinza-esverdeado escuro
  static const Color textSecondary = Color(0xFF63706F);

  // Reservado para alertas/estado crítico — não é a cor de marca do app.
  static const Color emergency = Color(0xFFC62828);

  static const Color success = Color(0xFF2E7D32);
  static const Color warning = Color(0xFFB8860B);
  static const Color border = Color(0xFFDADADA);

  // ---- Cores de acento por tipo de serviço de emergência ----
  // Usadas apenas como destaque pontual (ex.: círculo atrás do emoji no
  // card de seleção), nunca como cor de fundo geral do app.
  static const Color tipoPolicia = Color(0xFF2F6FA8); // azul
  static const Color tipoSamu = Color(0xFFC62828); // vermelho
  static const Color tipoBombeiros = Color(0xFFE65100); // laranja avermelhado
  static const Color tipoDefesaCivil = Color(0xFFF9A825); // âmbar
  static const Color tipoOutro = Color(0xFF6D4C91); // roxo acinzentado

  // Novos tipos de emergência
  static const Color tipoDireitosHumanos = Color(0xFF8E24AA); // roxo
  static const Color tipoDelegaciaMulher = Color(0xFFD81B60); // magenta
  static const Color tipoDisqueDenuncia = Color(0xFF455A64); // cinza-azulado escuro
  static const Color tipoPRF = Color(0xFF0D47A1); // azul marinho
  static const Color tipoPoliciaFederal = Color(0xFF3949AB); // índigo
  static const Color tipoPoliciaCivil = Color(0xFF546E7A); // azul-acinzentado
  static const Color tipoPRE = Color(0xFF00838F); // azul-petróleo
}

/// Paleta usada no tema escuro — mesma identidade (teal institucional),
/// só que com fundo/superfícies escuras e texto claro, mantendo contraste
/// adequado.
class AppColorsDark {
  AppColorsDark._();

  static const Color background = Color(0xFF10201F);
  static const Color surface = Color(0xFF1E3130);
  static const Color primary = Color(0xFF5CB3AF);
  static const Color primaryDark = Color(0xFF3E8E8B);
  static const Color textPrimary = Color(0xFFE9F2F1);
  static const Color textSecondary = Color(0xFFB7CCC9);
  static const Color emergency = Color(0xFFE57373);
  static const Color success = Color(0xFF7BC67E);
  static const Color warning = Color(0xFFE0BB4A);
  static const Color border = Color(0xFF3B5C58);
}

/// Cores semânticas do app que precisam se adaptar automaticamente entre
/// tema claro e escuro (texto secundário, bordas, sucesso, aviso, etc.).
///
/// Sem isso, um widget que referenciasse `AppColors.textSecondary`
/// diretamente sempre usaria o tom do tema claro — inclusive com o tema
/// escuro ativo, resultando em texto escuro sobre fundo escuro
/// (praticamente invisível) ou caixas brancas fixas flutuando sobre um
/// fundo escuro. Em vez de acessar `AppColors`/`AppColorsDark`
/// diretamente, o código do app deve usar `context.colors.algumaCor`
/// (ver a extensão [AppColorsX] no fim deste bloco), que resolve para
/// o valor certo conforme o tema ativo no momento.
class AppColorsExt extends ThemeExtension<AppColorsExt> {
  final Color background;
  final Color surface;
  final Color primary;
  final Color primaryDark;
  final Color textPrimary;
  final Color textSecondary;
  final Color emergency;
  final Color success;
  final Color warning;
  final Color border;

  const AppColorsExt({
    required this.background,
    required this.surface,
    required this.primary,
    required this.primaryDark,
    required this.textPrimary,
    required this.textSecondary,
    required this.emergency,
    required this.success,
    required this.warning,
    required this.border,
  });

  @override
  AppColorsExt copyWith({
    Color? background,
    Color? surface,
    Color? primary,
    Color? primaryDark,
    Color? textPrimary,
    Color? textSecondary,
    Color? emergency,
    Color? success,
    Color? warning,
    Color? border,
  }) {
    return AppColorsExt(
      background: background ?? this.background,
      surface: surface ?? this.surface,
      primary: primary ?? this.primary,
      primaryDark: primaryDark ?? this.primaryDark,
      textPrimary: textPrimary ?? this.textPrimary,
      textSecondary: textSecondary ?? this.textSecondary,
      emergency: emergency ?? this.emergency,
      success: success ?? this.success,
      warning: warning ?? this.warning,
      border: border ?? this.border,
    );
  }

  @override
  AppColorsExt lerp(ThemeExtension<AppColorsExt>? other, double t) {
    if (other is! AppColorsExt) return this;
    return AppColorsExt(
      background: Color.lerp(background, other.background, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      primary: Color.lerp(primary, other.primary, t)!,
      primaryDark: Color.lerp(primaryDark, other.primaryDark, t)!,
      textPrimary: Color.lerp(textPrimary, other.textPrimary, t)!,
      textSecondary: Color.lerp(textSecondary, other.textSecondary, t)!,
      emergency: Color.lerp(emergency, other.emergency, t)!,
      success: Color.lerp(success, other.success, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
      border: Color.lerp(border, other.border, t)!,
    );
  }
}

/// Acesso ergonômico às cores do tema ativo (claro ou escuro), a partir
/// de qualquer `BuildContext`: `context.colors.textSecondary`,
/// `context.colors.border`, etc. — sempre prefira isso a
/// `AppColors.algumaCor`/`AppColorsDark.algumaCor` diretamente em
/// widgets, para o app funcionar corretamente nos dois temas.
extension AppColorsX on BuildContext {
  AppColorsExt get colors => Theme.of(this).extension<AppColorsExt>()!;
}

class AppTheme {
  AppTheme._();

  /// Cor de acento associada a cada tipo de serviço de emergência.
  /// Usada só como destaque pontual (ex.: [EmergencyTypeCard]) — a marca
  /// do app continua sendo o teal neutro definido em [AppColors.primary].
  static Color colorForTipo(TipoEmergencia tipo) {
    switch (tipo) {
      case TipoEmergencia.policia:
        return AppColors.tipoPolicia;
      case TipoEmergencia.samu:
        return AppColors.tipoSamu;
      case TipoEmergencia.bombeiros:
        return AppColors.tipoBombeiros;
      case TipoEmergencia.defesaCivil:
        return AppColors.tipoDefesaCivil;
      case TipoEmergencia.outro:
        return AppColors.tipoOutro;
      case TipoEmergencia.direitosHumanos:
        return AppColors.tipoDireitosHumanos;
      case TipoEmergencia.delegaciaMulher:
        return AppColors.tipoDelegaciaMulher;
      case TipoEmergencia.disqueDenuncia:
        return AppColors.tipoDisqueDenuncia;
      case TipoEmergencia.policiaRodoviariaFederal:
        return AppColors.tipoPRF;
      case TipoEmergencia.policiaFederal:
        return AppColors.tipoPoliciaFederal;
      case TipoEmergencia.policiaCivil:
        return AppColors.tipoPoliciaCivil;
      case TipoEmergencia.policiaRodoviariaEstadual:
        return AppColors.tipoPRE;
    }
  }

  /// Aplica um fator de escala ao fontSize de cada estilo do TextTheme,
  /// usando um valor de fallback quando o estilo base não define fontSize.
  /// Isso evita a assertion `fontSize != null || (fontSizeFactor == 1.0 ...)`
  /// que o Flutter lança ao usar TextTheme.apply(fontSizeFactor: ...)
  /// diretamente sobre estilos que podem vir com fontSize nulo.
  static TextTheme _scaledTextTheme(TextTheme base, double factor) {
    TextStyle? scale(TextStyle? style, double fallbackSize) {
      if (style == null) return style;
      final size = style.fontSize ?? fallbackSize;
      return style.copyWith(fontSize: size * factor);
    }

    return base.copyWith(
      displayLarge: scale(base.displayLarge, 57),
      displayMedium: scale(base.displayMedium, 45),
      displaySmall: scale(base.displaySmall, 36),
      headlineLarge: scale(base.headlineLarge, 32),
      headlineMedium: scale(base.headlineMedium, 28),
      headlineSmall: scale(base.headlineSmall, 24),
      titleLarge: scale(base.titleLarge, 22),
      titleMedium: scale(base.titleMedium, 16),
      titleSmall: scale(base.titleSmall, 14),
      bodyLarge: scale(base.bodyLarge, 16),
      bodyMedium: scale(base.bodyMedium, 14),
      bodySmall: scale(base.bodySmall, 12),
      labelLarge: scale(base.labelLarge, 14),
      labelMedium: scale(base.labelMedium, 12),
      labelSmall: scale(base.labelSmall, 11),
    );
  }

  static ThemeData get theme => _construirTema(escuro: false);

  static ThemeData get darkTheme => _construirTema(escuro: true);

  /// [altoContraste] intensifica cores de texto/borda para maior
  /// legibilidade — ligado pela tela de Configurações > Acessibilidade.
  static ThemeData construirTema({required bool escuro, bool altoContraste = false}) =>
      _construirTema(escuro: escuro, altoContraste: altoContraste);

  static ThemeData _construirTema({required bool escuro, bool altoContraste = false}) {
    final corFundo = escuro ? AppColorsDark.background : AppColors.background;
    final corSuperficie = escuro ? AppColorsDark.surface : AppColors.surface;
    final corPrimaria = escuro ? AppColorsDark.primary : AppColors.primaryDark;
    final corSecundaria = escuro ? AppColorsDark.primaryDark : AppColors.primary;
    final corErro = escuro ? AppColorsDark.emergency : AppColors.emergency;
    // Em alto contraste, usamos preto/branco puros em vez dos tons mais
    // suaves da marca, para maximizar a legibilidade do texto.
    final corTexto = altoContraste
        ? (escuro ? Colors.white : Colors.black)
        : (escuro ? AppColorsDark.textPrimary : AppColors.textPrimary);
    final corTextoSecundario = altoContraste
        ? (escuro ? Colors.white70 : Colors.black87)
        : (escuro ? AppColorsDark.textSecondary : AppColors.textSecondary);
    final corBorda = altoContraste
        ? corTexto
        : (escuro ? AppColorsDark.border : AppColors.border);
    final larguraBorda = altoContraste ? 2.0 : 1.0;

    final base = ThemeData(
      useMaterial3: true,
      brightness: escuro ? Brightness.dark : Brightness.light,
      colorScheme: ColorScheme.fromSeed(
        seedColor: escuro ? AppColorsDark.primary : AppColors.primary,
        brightness: escuro ? Brightness.dark : Brightness.light,
        primary: corPrimaria,
        secondary: corSecundaria,
        error: corErro,
        surface: corSuperficie,
      ),
      scaffoldBackgroundColor: corFundo,
      fontFamily: 'Roboto',
    );

    // Primeiro aplicamos as cores (isso é seguro e não mexe em fontSize),
    // depois escalamos o tamanho das fontes manualmente para acessibilidade.
    final coloredTextTheme = base.textTheme.apply(
      bodyColor: corTexto,
      displayColor: corTexto,
    );

    return base.copyWith(
      textTheme: _scaledTextTheme(coloredTextTheme, 1.05),
      appBarTheme: AppBarTheme(
        backgroundColor: corFundo,
        foregroundColor: corTexto,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          color: corTexto,
          fontSize: 20,
          fontWeight: FontWeight.w700,
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: corPrimaria,
          foregroundColor: escuro ? AppColorsDark.background : Colors.white,
          minimumSize: const Size(double.infinity, 56), // botões grandes
          textStyle: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(double.infinity, 56),
          side: BorderSide(color: corPrimaria, width: altoContraste ? 2.5 : 1.5),
          foregroundColor: corPrimaria,
          textStyle: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: corSuperficie,
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: corBorda, width: larguraBorda),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: corBorda, width: larguraBorda),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: corPrimaria, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: corErro, width: 1.5),
        ),
        labelStyle: TextStyle(color: corTextoSecundario),
      ),
      cardTheme: CardThemeData(
        color: corSuperficie,
        elevation: 1,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        margin: EdgeInsets.zero,
      ),
      // Sem animações de página excessivas — transições simples e previsíveis.
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: <TargetPlatform, PageTransitionsBuilder>{
          TargetPlatform.android: FadeUpwardsPageTransitionsBuilder(),
          TargetPlatform.iOS: FadeUpwardsPageTransitionsBuilder(),
        },
      ),
      // Disponibiliza as cores semânticas (texto secundário, borda,
      // sucesso, aviso, etc.) já resolvidas para o tema ativo — ver
      // [AppColorsX]/`context.colors` no topo deste arquivo.
      extensions: [
        AppColorsExt(
          background: corFundo,
          surface: corSuperficie,
          primary: corSecundaria,
          primaryDark: corPrimaria,
          textPrimary: corTexto,
          textSecondary: corTextoSecundario,
          emergency: corErro,
          success: escuro ? AppColorsDark.success : AppColors.success,
          warning: escuro ? AppColorsDark.warning : AppColors.warning,
          border: corBorda,
        ),
      ],
    );
  }
}
