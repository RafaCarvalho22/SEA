import '../l10n/app_localizations.dart';

class Validators {
  Validators._();

  static String? required(AppLocalizations t, String? value, {required String campo}) {
    if (value == null || value.trim().isEmpty) {
      return t.fieldRequired(campo);
    }
    return null;
  }

  static String? email(AppLocalizations t, String? value) {
    if (value == null || value.trim().isEmpty) {
      return t.emailRequired;
    }
    final regex = RegExp(r'^[\w\.\-]+@([\w\-]+\.)+[\w\-]{2,4}$');
    if (!regex.hasMatch(value.trim())) {
      return t.emailInvalid;
    }
    return null;
  }

  /// Valida CPF (dígitos verificadores) — aceita com ou sem máscara.
  static String? cpf(AppLocalizations t, String? value) {
    if (value == null || value.trim().isEmpty) {
      return t.cpfRequired;
    }
    final digits = value.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.length != 11 || RegExp(r'^(\d)\1*$').hasMatch(digits)) {
      return t.cpfInvalid;
    }

    List<int> nums = digits.split('').map(int.parse).toList();

    int calcDigit(List<int> base) {
      int factor = base.length + 1;
      int sum = 0;
      for (final n in base) {
        sum += n * factor;
        factor--;
      }
      final rest = sum % 11;
      return rest < 2 ? 0 : 11 - rest;
    }

    final d1 = calcDigit(nums.sublist(0, 9));
    final d2 = calcDigit(nums.sublist(0, 9) + [d1]);

    if (d1 != nums[9] || d2 != nums[10]) {
      return t.cpfInvalid;
    }
    return null;
  }

  static String? senha(AppLocalizations t, String? value) {
    if (value == null || value.isEmpty) {
      return t.passwordRequired;
    }
    if (value.length < 6) {
      return t.passwordTooShort;
    }
    return null;
  }

  static String? confirmarSenha(AppLocalizations t, String? value, String senhaOriginal) {
    if (value == null || value.isEmpty) {
      return t.confirmPasswordRequired;
    }
    if (value != senhaOriginal) {
      return t.passwordsDontMatch;
    }
    return null;
  }

  static String? telefone(AppLocalizations t, String? value) {
    if (value == null || value.trim().isEmpty) {
      return t.phoneRequired;
    }
    final digits = value.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.length < 10 || digits.length > 11) {
      return t.phoneInvalid;
    }
    return null;
  }

  static String? dataNascimento(AppLocalizations t, String? value) {
    if (value == null || value.trim().isEmpty) {
      return t.birthDateRequired;
    }
    final regex = RegExp(r'^\d{2}/\d{2}/\d{4}$');
    if (!regex.hasMatch(value.trim())) {
      return t.birthDateFormatInvalid;
    }
    return null;
  }

  /// Oculta parte do CPF para exibição na tela de perfil.
  /// Ex: 123.456.789-00 -> ***.456.789-**
  static String cpfOcultado(String cpf) {
    final digits = cpf.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.length != 11) return cpf;
    return '***.${digits.substring(3, 6)}.${digits.substring(6, 9)}-**';
  }
}
