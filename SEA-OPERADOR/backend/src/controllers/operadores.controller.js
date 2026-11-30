/* =========================================================
   operadores.controller.js
   GET   /api/operadores/me
   PATCH /api/operadores/me
   ========================================================= */

const prisma = require('../lib/prisma');
const { erroApi } = require('../middlewares/tratarErros');
const { IDIOMAS, idiomaValido } = require('../lib/traducao');

function sanitizar(operador) {
  return {
    id: operador.id,
    nome: operador.nome,
    email: operador.email,
    matricula: operador.matricula,
    cargo: operador.cargo,
    status: operador.status,
    setor: operador.setor || null,
    papel: operador.papel,
    // Idioma em que este operador conversa no chat; mensagens de quem
    // usa outro idioma chegam traduzidas (ver lib/traducao.js).
    idiomaChat: operador.idiomaChat || 'pt-BR',
  };
}

async function buscarAtual(req, res) {
  res.json(sanitizar(req.operador));
}

// ---------- GET /api/operadores ----------
// Lista os operadores da central. Por padrão exclui o operador logado
// (uso no seletor de "transferir ocorrência"); com ?incluirAtual=true
// retorna todos, incluindo o próprio (uso no filtro da tela de Ocorrências).
// Com ?setor=X, retorna só os operadores daquele setor (uso no seletor de
// "transferir para operador", que só pode transferir dentro do mesmo setor).
async function listar(req, res, next) {
  try {
    const incluirAtual = req.query.incluirAtual === 'true';
    const { setor } = req.query;
    const operadores = await prisma.operador.findMany({
      where: {
        // Contas removidas não aparecem em seletores de transferência nem filtros.
        removidoEm: null,
        ...(incluirAtual ? {} : { NOT: { id: req.operador.id } }),
        ...(setor ? { setor } : {}),
      },
      orderBy: { nome: 'asc' },
    });
    res.json(operadores.map(sanitizar));
  } catch (erro) {
    next(erro);
  }
}

async function atualizar(req, res, next) {
  try {
    const { nome, email, idiomaChat } = req.body;

    if (!nome && !email && !idiomaChat) {
      throw erroApi(400, 'Informe ao menos um campo para atualizar.');
    }

    if (idiomaChat && !IDIOMAS.includes(idiomaChat)) {
      throw erroApi(400, 'Idioma de conversa inválido.');
    }

    if (email) {
      const emailEmUso = await prisma.operador.findFirst({
        where: { email, NOT: { id: req.operador.id } },
      });
      if (emailEmUso) throw erroApi(409, 'Este e-mail já está em uso por outro operador.');
    }

    const atualizado = await prisma.operador.update({
      where: { id: req.operador.id },
      data: {
        ...(nome ? { nome } : {}),
        ...(email ? { email } : {}),
        ...(idiomaChat ? { idiomaChat: idiomaValido(idiomaChat) } : {}),
      },
    });

    res.json(sanitizar(atualizado));
  } catch (erro) {
    next(erro);
  }
}

module.exports = { buscarAtual, listar, atualizar };
