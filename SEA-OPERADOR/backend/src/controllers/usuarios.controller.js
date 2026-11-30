/* =========================================================
   usuarios.controller.js
   Perfil do cidadão logado no app mobile (SEA-APP).
     GET   /api/usuarios/me
     PUT   /api/usuarios/me
     PUT   /api/usuarios/me/senha
     POST  /api/usuarios/me/foto
   ========================================================= */

const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { dadosSuspensao } = require('../utils/contas');
const { IDIOMAS, idiomaValido } = require('../lib/traducao');
const { erroApi } = require('../middlewares/tratarErros');

function sanitizar(cidadao) {
  return {
    id: cidadao.id,
    nomeCompleto: cidadao.nome,
    cpf: cidadao.cpf,
    dataNascimento: cidadao.dataNascimento ? cidadao.dataNascimento.toISOString() : null,
    email: cidadao.email,
    telefone: cidadao.telefone,
    fotoUrl: cidadao.fotoUrl,
    tipoSanguineo: cidadao.tipoSanguineo,
    alergias: cidadao.alergias,
    alergiasMedicamentos: cidadao.alergiasMedicamentos,
    doencas: cidadao.doencas,
    // Idioma do chat: mensagens de quem usa outro idioma chegam
    // traduzidas (ver lib/traducao.js).
    idiomaChat: cidadao.idiomaChat || 'pt-BR',
    // Situação da conta: o app usa isto para o alerta no topo e para
    // esconder as ações de escrita enquanto a suspensão estiver ativa.
    ...dadosSuspensao(cidadao),
  };
}

// ---------- GET /api/usuarios/me ----------
async function buscarAtual(req, res) {
  res.json(sanitizar(req.cidadao));
}

// ---------- PUT /api/usuarios/me ----------
async function atualizar(req, res, next) {
  try {
    const { nomeCompleto, email, telefone, fotoUrl, tipoSanguineo, alergias, alergiasMedicamentos, doencas, idiomaChat } = req.body;

    if (idiomaChat && !IDIOMAS.includes(idiomaChat)) {
      throw erroApi(400, 'Idioma de conversa inválido.');
    }

    if (email && email !== req.cidadao.email) {
      const emEmUso = await prisma.cidadao.findFirst({ where: { email, NOT: { id: req.cidadao.id } } });
      if (emEmUso) throw erroApi(409, 'Este e-mail já está em uso por outra conta.');
    }

    const atualizado = await prisma.cidadao.update({
      where: { id: req.cidadao.id },
      data: {
        ...(nomeCompleto !== undefined ? { nome: nomeCompleto } : {}),
        ...(email !== undefined ? { email } : {}),
        ...(telefone !== undefined ? { telefone } : {}),
        ...(fotoUrl !== undefined ? { fotoUrl } : {}),
        ...(tipoSanguineo !== undefined ? { tipoSanguineo } : {}),
        ...(alergias !== undefined ? { alergias } : {}),
        ...(alergiasMedicamentos !== undefined ? { alergiasMedicamentos } : {}),
        ...(doencas !== undefined ? { doencas } : {}),
        ...(idiomaChat !== undefined ? { idiomaChat: idiomaValido(idiomaChat) } : {}),
      },
    });

    res.json(sanitizar(atualizado));
  } catch (erro) {
    next(erro);
  }
}

// ---------- PUT /api/usuarios/me/senha ----------
async function atualizarSenha(req, res, next) {
  try {
    const { senhaAtual, novaSenha } = req.body;
    if (!senhaAtual || !novaSenha) throw erroApi(400, 'Informe a senha atual e a nova senha.');
    if (novaSenha.length < 6) throw erroApi(400, 'A nova senha deve ter ao menos 6 caracteres.');

    const senhaValida = req.cidadao.senhaHash
      ? await bcrypt.compare(senhaAtual, req.cidadao.senhaHash)
      : false;
    if (!senhaValida) throw erroApi(401, 'Senha atual incorreta.');

    const senhaHash = await bcrypt.hash(novaSenha, 10);
    await prisma.cidadao.update({ where: { id: req.cidadao.id }, data: { senhaHash } });

    res.json({ mensagem: 'Senha alterada com sucesso.' });
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/usuarios/me/foto ----------
async function atualizarFoto(req, res, next) {
  try {
    if (!req.file) throw erroApi(400, 'Envie um arquivo de imagem.');

    const fotoUrl = `/uploads/perfil/${req.file.filename}`;
    await prisma.cidadao.update({ where: { id: req.cidadao.id }, data: { fotoUrl } });

    res.json({ fotoUrl });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { buscarAtual, atualizar, atualizarSenha, atualizarFoto };
