/* =========================================================
   codigoOcorrencia.js
   A ocorrência é armazenada com uma chave numérica autoincrementada
   (`numero`), mas o frontend trabalha com o código "OC-0001". Estas
   funções convertem entre as duas representações.
   ========================================================= */

/** Converte o número interno (ex.: 1) no código exibido (ex.: "OC-0001"). */
function formatarCodigo(numero) {
  return `OC-${String(numero).padStart(4, '0')}`;
}

/** Converte o código recebido na URL (ex.: "OC-0001" ou "oc-1") no número interno.
 *  Retorna null se o código não estiver em um formato reconhecível. */
function extrairNumero(codigo) {
  if (!codigo) return null;
  const somenteDigitos = String(codigo).replace(/[^0-9]/g, '');
  if (!somenteDigitos) return null;
  const numero = parseInt(somenteDigitos, 10);
  return Number.isNaN(numero) ? null : numero;
}

module.exports = { formatarCodigo, extrairNumero };
