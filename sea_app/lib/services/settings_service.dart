import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../utils/constants.dart';

/// Idiomas oferecidos na tela de Configurações.
///
/// [ptBR] e [enUS] já têm tradução completa (ver pasta `lib/l10n`).
/// [esES] ainda não foi traduzido — fica visível (para o usuário saber
/// que está a caminho) mas mostra um aviso de "em breve" ao ser
/// selecionado, em vez de mudar o idioma de fato, para não deixar o app
/// com textos misturados.
enum AppLanguage { ptBR, enUS, esES }

extension AppLanguageX on AppLanguage {
  String get nomeExibicao {
    switch (this) {
      case AppLanguage.ptBR:
        return 'Português (Brasil)';
      case AppLanguage.enUS:
        return 'English (US)';
      case AppLanguage.esES:
        return 'Español (em breve)';
    }
  }

  bool get disponivel => this != AppLanguage.esES;
}

/// Tamanhos de texto oferecidos na tela de Acessibilidade.
enum TextScaleOption { padrao, grande, muitoGrande }

extension TextScaleOptionX on TextScaleOption {
  String get nomeExibicao {
    switch (this) {
      case TextScaleOption.padrao:
        return 'Padrão';
      case TextScaleOption.grande:
        return 'Grande';
      case TextScaleOption.muitoGrande:
        return 'Muito grande';
    }
  }

  double get fator {
    switch (this) {
      case TextScaleOption.padrao:
        return 1.0;
      case TextScaleOption.grande:
        return 1.15;
      case TextScaleOption.muitoGrande:
        return 1.3;
    }
  }
}

/// Serviço responsável pelas preferências do app: tema (claro/escuro),
/// acessibilidade (tamanho de texto, alto contraste), notificações e
/// idioma. Persiste tudo localmente (no mesmo armazenamento seguro já
/// usado para o token de login), então as escolhas do usuário continuam
/// valendo entre uma sessão e outra.
class SettingsService extends ChangeNotifier {
  final _storage = const FlutterSecureStorage();

  ThemeMode _themeMode = ThemeMode.light;
  TextScaleOption _tamanhoTexto = TextScaleOption.padrao;
  bool _altoContraste = false;
  bool _notificacoesAtivas = true;
  AppLanguage _idioma = AppLanguage.ptBR;
  bool _carregado = false;

  ThemeMode get themeMode => _themeMode;
  bool get temaEscuro => _themeMode == ThemeMode.dark;
  TextScaleOption get tamanhoTexto => _tamanhoTexto;
  double get fatorTexto => _tamanhoTexto.fator;
  bool get altoContraste => _altoContraste;
  bool get notificacoesAtivas => _notificacoesAtivas;
  AppLanguage get idioma => _idioma;
  bool get carregado => _carregado;

  SettingsService() {
    _carregar();
  }

  Future<void> _carregar() async {
    try {
      final bruto = await _storage.read(key: StorageKeys.settings);
      if (bruto != null) {
        final dados = jsonDecode(bruto) as Map<String, dynamic>;
        _themeMode = (dados['temaEscuro'] as bool? ?? false) ? ThemeMode.dark : ThemeMode.light;
        _tamanhoTexto = TextScaleOption.values[dados['tamanhoTexto'] as int? ?? 0];
        _altoContraste = dados['altoContraste'] as bool? ?? false;
        _notificacoesAtivas = dados['notificacoesAtivas'] as bool? ?? true;
        _idioma = AppLanguage.values[dados['idioma'] as int? ?? 0];
      }
    } catch (_) {
      // Se a leitura falhar (primeira vez, dado corrompido, etc.), segue
      // com os valores padrão definidos acima.
    } finally {
      _carregado = true;
      notifyListeners();
    }
  }

  Future<void> _salvar() async {
    final dados = {
      'temaEscuro': temaEscuro,
      'tamanhoTexto': _tamanhoTexto.index,
      'altoContraste': _altoContraste,
      'notificacoesAtivas': _notificacoesAtivas,
      'idioma': _idioma.index,
    };
    await _storage.write(key: StorageKeys.settings, value: jsonEncode(dados));
  }

  Future<void> definirTemaEscuro(bool escuro) async {
    _themeMode = escuro ? ThemeMode.dark : ThemeMode.light;
    notifyListeners();
    await _salvar();
  }

  Future<void> definirTamanhoTexto(TextScaleOption opcao) async {
    _tamanhoTexto = opcao;
    notifyListeners();
    await _salvar();
  }

  Future<void> definirAltoContraste(bool ativo) async {
    _altoContraste = ativo;
    notifyListeners();
    await _salvar();
  }

  Future<void> definirNotificacoesAtivas(bool ativo) async {
    _notificacoesAtivas = ativo;
    notifyListeners();
    await _salvar();
  }

  Future<void> definirIdioma(AppLanguage idioma) async {
    _idioma = idioma;
    notifyListeners();
    await _salvar();
  }
}
