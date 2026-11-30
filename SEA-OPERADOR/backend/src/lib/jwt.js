/* =========================================================
   jwt.js
   Wrapper em torno do jsonwebtoken para assinar e validar os tokens
   de sessão do operador ({ operadorId }) e do cidadão ({ cidadaoId }).

   Segurança: sem JWT_SECRET o servidor NÃO inicia. Antes havia um
   segredo reserva fixo no código ("dev-secret-inseguro"); como o
   código está no GitHub, qualquer pessoa poderia gerar tokens válidos
   de operador se o .env ficasse sem a variável.
   ========================================================= */

const jwt = require('jsonwebtoken');

const SEGREDO = process.env.JWT_SECRET;
const EXPIRA_EM = process.env.JWT_EXPIRES_IN || '12h';

if (!SEGREDO) {
  throw new Error('JWT_SECRET não definido no .env. Gere um com: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
}

function assinarToken(payload) {
  return jwt.sign(payload, SEGREDO, { expiresIn: EXPIRA_EM, algorithm: 'HS256' });
}

function verificarToken(token) {
  return jwt.verify(token, SEGREDO, { algorithms: ['HS256'] });
}

module.exports = { assinarToken, verificarToken };
