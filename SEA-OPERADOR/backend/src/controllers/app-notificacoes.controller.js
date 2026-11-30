/* =========================================================
   app-notificacoes.controller.js
   Notificações do CIDADÃO logado no app mobile (SEA-APP) — geradas
   pelo painel do operador (ver ocorrencias.controller.js: assumir,
   finalizar, cancelar, enviarMensagem) sempre que algo relevante
   acontece com uma ocorrência dele.
     GET   /api/app/notificacoes
     PATCH /api/app/notificacoes/:id/lida
     PATCH /api/app/notificacoes/lidas      (marca todas como lidas)
   ========================================================= */

const prisma = require('../lib/prisma');
const { erroApi } = require('../middlewares/tratarErros');
const { tipoNotificacaoParaCodigo } = require('../utils/tiposEmergencia');

function formatarParaApp(notificacao) {
  return {
    id: String(notificacao.id),
    tipo: tipoNotificacaoParaCodigo(notificacao.tipo),
    titulo: notificacao.titulo,
    descricao: notificacao.texto,
    ocorrenciaId: notificacao.ocorrenciaId || null,
    criadaEm: notificacao.criadoEm.toISOString(),
    lida: notificacao.lida,
  };
}

// ---------- GET /api/app/notificacoes ----------
async function listar(req, res, next) {
  try {
    const notificacoes = await prisma.notificacao.findMany({
      where: { cidadaoId: req.cidadao.id },
      orderBy: { criadoEm: 'desc' },
      take: 30,
    });
    res.json(notificacoes.map(formatarParaApp));
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/app/notificacoes/:id/lida ----------
async function marcarLida(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) throw erroApi(400, 'Identificador de notificação inválido.');

    const notificacao = await prisma.notificacao.findFirst({ where: { id, cidadaoId: req.cidadao.id } });
    if (!notificacao) throw erroApi(404, 'Notificação não encontrada.');

    const atualizada = await prisma.notificacao.update({ where: { id }, data: { lida: true } });
    res.json(formatarParaApp(atualizada));
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/app/notificacoes/lidas ----------
// Marca TODAS as notificações não lidas do cidadão de uma vez. Responde
// quantas foram afetadas para o app poder zerar o contador sem precisar
// recarregar a lista inteira.
async function marcarTodasLidas(req, res, next) {
  try {
    const { count } = await prisma.notificacao.updateMany({
      where: { cidadaoId: req.cidadao.id, lida: false },
      data: { lida: true },
    });
    res.json({ atualizadas: count });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { listar, marcarLida, marcarTodasLidas };
