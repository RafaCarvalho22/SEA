/* =========================================================
   autenticarCidadao.js
   Equivalente a middlewares/autenticar.js, mas para o token de sessão
   do CIDADÃO (app mobile SEA-APP), em vez do operador. O token é
   assinado com { cidadaoId } (ver auth.controller.js), e o registro
   correspondente é anexado em req.cidadao.
   ========================================================= */

const prisma = require('../lib/prisma');
const { verificarToken } = require('../lib/jwt');
const { contaRemovida, bloqueioPorSuspensao } = require('../utils/contas');

async function autenticarCidadao(req, res, next) {
  const cabecalho = req.headers.authorization || '';
  const [tipo, token] = cabecalho.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ mensagem: 'Token de autenticação ausente.' });
  }

  try {
    const payload = verificarToken(token);

    if (!payload.cidadaoId) {
      return res.status(401).json({ mensagem: 'Token inválido para este recurso.' });
    }

    const cidadao = await prisma.cidadao.findUnique({ where: { id: payload.cidadaoId } });
    if (!cidadao) {
      return res.status(401).json({ mensagem: 'Usuário não encontrado para este token.' });
    }

    // Conta removida: acesso encerrado na hora.
    const removida = contaRemovida(cidadao);
    if (removida) {
      return res.status(removida.status).json({ mensagem: removida.mensagem, codigo: removida.codigo });
    }

    // Conta suspensa: pode ler (histórico, notificações, perfil), mas
    // não pode criar ocorrência nem enviar mensagem.
    const bloqueio = bloqueioPorSuspensao(cidadao, req);
    if (bloqueio) {
      return res.status(bloqueio.status).json({ mensagem: bloqueio.mensagem, codigo: bloqueio.codigo });
    }

    req.cidadao = cidadao;
    next();
  } catch (erro) {
    return res.status(401).json({ mensagem: 'Token inválido ou expirado.' });
  }
}

module.exports = autenticarCidadao;
