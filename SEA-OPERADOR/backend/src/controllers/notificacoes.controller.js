/* =========================================================
   notificacoes.controller.js
   GET   /api/notificacoes
   PATCH /api/notificacoes/:id/lida
   PATCH /api/notificacoes/lidas      (marca todas como lidas)
   ========================================================= */

const prisma = require('../lib/prisma');
const { erroApi } = require('../middlewares/tratarErros');
const { formatarCodigo } = require('../utils/codigoOcorrencia');

/** Mesma regra de visibilidade usada em listar() — reaproveitada em
 *  marcarLida() pra um operador não conseguir marcar como lida uma
 *  notificação que nem é dele (ex.: de outro setor, ou destinada a um
 *  operador específico que não é ele). */
function condicaoVisivelPara(operador) {
  return {
    cidadaoId: null,
    OR: [
      { operadorId: operador.id },
      ...(operador.setor
        ? [{ operadorId: null, setor: null }, { operadorId: null, setor: operador.setor }]
        : [{ operadorId: null }]),
    ],
  };
}

async function listar(req, res, next) {
  try {
    const notificacoes = await prisma.notificacao.findMany({
      where: condicaoVisivelPara(req.operador),
      orderBy: { criadoEm: 'desc' },
      take: 30,
    });

    res.json(
      notificacoes.map((n) => ({
        id: String(n.id),
        tipo: n.tipo,
        titulo: n.titulo,
        texto: n.texto,
        ocorrenciaId: n.ocorrenciaId ? formatarCodigo(n.ocorrenciaId) : null,
        criadoEm: n.criadoEm.toISOString(),
        lida: n.lida,
      }))
    );
  } catch (erro) {
    next(erro);
  }
}

async function marcarLida(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) throw erroApi(400, 'Identificador de notificação inválido.');

    const notificacao = await prisma.notificacao.findFirst({
      where: { id, ...condicaoVisivelPara(req.operador) },
    });
    if (!notificacao) throw erroApi(404, 'Notificação não encontrada.');

    const atualizada = await prisma.notificacao.update({
      where: { id },
      data: { lida: true },
    });

    res.json({ id: String(atualizada.id), lida: atualizada.lida });
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/notificacoes/lidas ----------
// Marca como lidas todas as notificações VISÍVEIS para este operador —
// a mesma regra de visibilidade da listagem, para ninguém marcar como
// lida a notificação de outro setor/operador.
async function marcarTodasLidas(req, res, next) {
  try {
    const { count } = await prisma.notificacao.updateMany({
      where: { ...condicaoVisivelPara(req.operador), lida: false },
      data: { lida: true },
    });
    res.json({ atualizadas: count });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { listar, marcarLida, marcarTodasLidas };
