import 'package:flutter/services.dart';

/// Formata o texto digitado conforme uma máscara em que `#` é um dígito.
///
/// Só aceita números: o teclado numérico basta, e os pontos, barras,
/// traços e parênteses são colocados automaticamente.
///
/// Exemplos:
///   MascaraInputFormatter.cpf      -> 123.456.789-09
///   MascaraInputFormatter.data     -> 25/12/1990
///   MascaraInputFormatter.telefone -> (71) 99876-5432 ou (71) 3333-4444
class MascaraInputFormatter extends TextInputFormatter {
  MascaraInputFormatter(String mascara) : _mascaraPara = ((_) => mascara);

  /// Máscara que muda conforme a quantidade de dígitos (ex.: telefone fixo x celular).
  MascaraInputFormatter.dinamica(this._mascaraPara);

  final String Function(String digitos) _mascaraPara;

  static final cpf = MascaraInputFormatter('###.###.###-##');
  static final data = MascaraInputFormatter('##/##/####');
  static final telefone = MascaraInputFormatter.dinamica(
    (digitos) => digitos.length <= 10 ? '(##) ####-####' : '(##) #####-####',
  );

  /// Aplica a máscara a um texto pronto (ex.: telefone vindo do servidor só com números).
  String formatar(String texto) {
    final digitos = texto.replaceAll(RegExp(r'\D'), '');
    final mascara = _mascaraPara(digitos);
    final limite = '#'.allMatches(mascara).length;
    final usados = digitos.length > limite ? digitos.substring(0, limite) : digitos;

    final buffer = StringBuffer();
    var i = 0;
    for (final caractere in mascara.split('')) {
      if (i >= usados.length) break;
      if (caractere == '#') {
        buffer.write(usados[i]);
        i++;
      } else {
        buffer.write(caractere);
      }
    }
    return buffer.toString();
  }

  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    final texto = formatar(newValue.text);
    return TextEditingValue(
      text: texto,
      selection: TextSelection.collapsed(offset: texto.length),
    );
  }
}
