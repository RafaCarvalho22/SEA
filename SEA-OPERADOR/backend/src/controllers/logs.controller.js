/* =========================================================
   logs.controller.js
   Recebe eventos de log/telemetria do app mobile do cidadão (ver
   lib/services/logging_service.dart no projeto Flutter) — login,
   logout, criação de ocorrência, falhas de rede/localização, etc.

   Sem uma ferramenta de observabilidade (Sentry, Datadog...)
   configurada neste projeto, os eventos são apenas registrados no
   console do servidor; o endpoint sempre responde 200 rapidamente,
   pois o app não pode travar por causa de log.
   ========================================================= */

const prisma = require('../lib/prisma');
const { formatarCodigo } = require('../utils/codigoOcorrencia');

// ---------- POST /api/logs ----------
async function registrar(req, res) {
  const { nivel, categoria, mensagem, usuarioId, plataforma, timestamp, detalhes } = req.body || {};

  console.log(
    `[app-log] [${nivel || 'info'}] [${categoria || '-'}] ${mensagem || ''}` +
      ` (usuarioId=${usuarioId ?? '-'}, plataforma=${plataforma ?? '-'}, em=${timestamp ?? '-'})` +
      (detalhes ? ` — ${JSON.stringify(detalhes)}` : '')
  );

  res.status(204).end();
}

// ---------- GET /api/logs/atividades ----------
// Auditoria das ações dos operadores no painel (ver
// src/lib/registrarLog.js). Exige operador autenticado.
//
// Filtros opcionais por querystring: acao, operadorId, ocorrencia
// (código "OC-0001" ou número), e limite (padrão 200, teto 500 — a
// tabela cresce indefinidamente e a tela não precisa de tudo).
async function listarAtividades(req, res, next) {
  try {
    const { acao, operadorId, ocorrencia, limite } = req.query;

    const where = {};
    if (acao) where.acao = acao;
    if (operadorId) where.operadorId = parseInt(operadorId, 10);
    if (ocorrencia) {
      const numero = parseInt(String(ocorrencia).replace(/[^0-9]/g, ''), 10);
      if (!Number.isNaN(numero)) where.ocorrenciaId = numero;
    }

    const take = Math.min(parseInt(limite, 10) || 200, 500);

    const logs = await prisma.logAtividade.findMany({
      where,
      include: { operador: true },
      orderBy: { criadoEm: 'desc' },
      take,
    });

    res.json(
      logs.map((l) => ({
        id: l.id,
        acao: l.acao,
        descricao: l.descricao,
        setor: l.setor,
        criadoEm: l.criadoEm.toISOString(),
        operadorId: l.operadorId,
        operadorNome: l.operador?.nome || 'Sistema',
        ocorrenciaId: l.ocorrenciaId ? formatarCodigo(l.ocorrenciaId) : null,
      }))
    );
  } catch (erro) {
    next(erro);
  }
}

module.exports = { registrar, listarAtividades };
