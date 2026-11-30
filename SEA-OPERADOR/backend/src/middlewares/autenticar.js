/* =========================================================
   autenticar.js
   Middleware que exige um token JWT válido (Authorization: Bearer ...),
   carrega o operador correspondente do banco e anexa em req.operador.
   ========================================================= */

const prisma = require('../lib/prisma');
const { verificarToken } = require('../lib/jwt');

async function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization || '';
  const [tipo, token] = cabecalho.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ mensagem: 'Token de autenticação ausente.' });
  }

  try {
    const payload = verificarToken(token);

    // Token do app do cidadão ({ cidadaoId }) nunca acessa rotas do painel.
    if (payload.cidadaoId || !Number.isInteger(payload.operadorId)) {
      return res.status(401).json({ mensagem: 'Token inválido ou expirado.' });
    }

    const operador = await prisma.operador.findUnique({ where: { id: payload.operadorId } });
    // Conta removida por um coordenador perde o acesso na hora, mesmo
    // com um token ainda dentro da validade.
    if (!operador || operador.removidoEm) {
      return res.status(401).json({ mensagem: 'Operador não encontrado para este token.' });
    }

    req.operador = operador;
    next();
  } catch (erro) {
    return res.status(401).json({ mensagem: 'Token inválido ou expirado.' });
  }
}

module.exports = autenticar;
