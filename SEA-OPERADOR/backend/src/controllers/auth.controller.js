/* =========================================================
   auth.controller.js
   POST /api/auth/login
   ========================================================= */

const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { assinarToken } = require('../lib/jwt');
const { registrarLog, ACOES } = require('../lib/registrarLog');
const { erroApi } = require('../middlewares/tratarErros');
const { contaRemovida, dadosSuspensao } = require('../utils/contas');
const crypto = require('crypto');
const { enviarCodigoRecuperacao } = require('../lib/email');

async function login(req, res, next) {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      throw erroApi(400, 'Informe e-mail/matrícula e senha.');
    }

    const operador = await prisma.operador.findFirst({
      where: { OR: [{ email }, { matricula: email }], removidoEm: null },
    });

    const senhaValida = operador ? await bcrypt.compare(senha, operador.senhaHash) : false;

    if (!operador || !senhaValida) {
      throw erroApi(401, 'E-mail/matrícula ou senha inválidos.');
    }

    const token = assinarToken({ operadorId: operador.id });

    await registrarLog({
      acao: ACOES.LOGIN,
      descricao: `${operador.nome} entrou no painel.`,
      operador,
    });

    res.json({
      token,
      operador: {
        id: operador.id,
        nome: operador.nome,
        email: operador.email,
        cargo: operador.cargo,
        setor: operador.setor || null,
        papel: operador.papel,
      },
    });
  } catch (erro) {
    console.error('ERRO NO LOGIN:', erro);
    next(erro);
  }
}

// =========================================================
// Autenticação do CIDADÃO (app mobile SEA-APP). Fica no mesmo arquivo
// do login do operador porque a lógica (bcrypt + JWT) é a mesma —
// muda só o modelo do Prisma e o payload do token.
// POST /api/auth/cidadao/registrar
// POST /api/auth/cidadao/login
// POST /api/auth/cidadao/esqueci-senha
// =========================================================

function sanitizarCidadao(cidadao) {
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
    idiomaChat: cidadao.idiomaChat || 'pt-BR',
    ...dadosSuspensao(cidadao),
  };
}

async function registrarCidadao(req, res, next) {
  try {
    const { nomeCompleto, dataNascimento, senha } = req.body;

    // Normaliza: CPF e telefone só com números (o app pode enviar com
    // máscara "123.456.789-09"), e-mail sem espaços e em minúsculas.
    // Sem isso, "123.456.789-09" e "12345678909" virariam duas contas.
    const cpf = typeof req.body.cpf === 'string' ? req.body.cpf.replace(/\D/g, '') : '';
    const telefone = typeof req.body.telefone === 'string' ? req.body.telefone.replace(/\D/g, '') : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!nomeCompleto || !cpf || !dataNascimento || !email || !telefone || typeof senha !== 'string' || !senha) {
      throw erroApi(400, 'Preencha nome completo, CPF, data de nascimento, e-mail, telefone e senha.');
    }
    if (cpf.length !== 11) {
      throw erroApi(400, 'CPF inválido.');
    }
    if (senha.length < 6) {
      throw erroApi(400, 'A senha deve ter ao menos 6 caracteres.');
    }

    const jaExiste = await prisma.cidadao.findFirst({
      where: { OR: [{ email: { equals: email, mode: 'insensitive' } }, { cpf }] },
    });
    if (jaExiste) {
      throw erroApi(409, 'Já existe uma conta com este e-mail ou CPF.');
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    const cidadao = await prisma.cidadao.create({
      data: {
        nome: nomeCompleto,
        cpf,
        dataNascimento: new Date(dataNascimento),
        email,
        telefone,
        senhaHash,
      },
    });

    const token = assinarToken({ cidadaoId: cidadao.id });
    res.status(201).json({ token, usuario: sanitizarCidadao(cidadao) });
  } catch (erro) {
    next(erro);
  }
}

async function loginCidadao(req, res, next) {
  try {
    const { login: loginOuCpf, senha } = req.body;

    // typeof: impede enviar um objeto (ex.: { "not": "" }) que o Prisma
    // interpretaria como filtro em vez de valor.
    if (typeof loginOuCpf !== 'string' || typeof senha !== 'string' || !loginOuCpf.trim() || !senha) {
      throw erroApi(400, 'Informe e-mail/CPF e senha.');
    }

    // Com "@" é e-mail (sem diferenciar maiúsculas); sem "@" é CPF, com
    // ou sem pontuação.
    const texto = loginOuCpf.trim();
    const onde = texto.includes('@')
      ? { email: { equals: texto, mode: 'insensitive' } }
      : { cpf: texto.replace(/\D/g, '') || '-' };

    const cidadao = await prisma.cidadao.findFirst({ where: onde });

    const senhaValida = cidadao?.senhaHash ? await bcrypt.compare(senha, cidadao.senhaHash) : false;

    if (!cidadao || !senhaValida) {
      throw erroApi(401, 'E-mail/CPF ou senha inválidos.');
    }

    // Conta removida não entra. Suspensa entra: ela precisa conseguir
    // ver o motivo, o prazo de revisão e o próprio histórico — o app
    // mostra o alerta no topo e esconde as ações de escrita.
    // A checagem vem DEPOIS da senha para o endpoint não revelar a
    // quem não é dono que aquele e-mail/CPF existe.
    const removida = contaRemovida(cidadao);
    if (removida) {
      return res.status(removida.status).json({ mensagem: removida.mensagem, codigo: removida.codigo });
    }

    const token = assinarToken({ cidadaoId: cidadao.id });
    res.json({ token, usuario: sanitizarCidadao(cidadao) });
  } catch (erro) {
    next(erro);
  }
}

// Sem um provedor de e-mail configurado neste projeto, o endpoint só
// confirma o recebimento do pedido (sem revelar se o e-mail existe ou
// não na base, por segurança). Em produção, aqui entraria o envio de
// um e-mail com um link/código de redefinição de senha.
const MINUTOS_VALIDADE_CODIGO = 30;
const MAX_TENTATIVAS_CODIGO = 5;

/** Gera um código de 6 dígitos com gerador criptográfico (Math.random
 *  é previsível e não serve para isto). */
function gerarCodigo() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

// ---------- POST /api/auth/cidadao/esqueci-senha ----------
// Envia um código de 6 dígitos por e-mail. A resposta é sempre a mesma,
// exista ou não a conta: senão o endpoint viraria uma forma de descobrir
// quais e-mails estão cadastrados.
async function esqueciSenhaCidadao(req, res, next) {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    if (!email) throw erroApi(400, 'Informe o e-mail cadastrado.');

    const respostaGenerica = {
      mensagem: 'Se este e-mail estiver cadastrado, você receberá um código em instantes.',
      minutosValidade: MINUTOS_VALIDADE_CODIGO,
    };

    const cidadao = await prisma.cidadao.findFirst({
      where: { email, removidoEm: null, senhaHash: { not: null } },
    });
    if (!cidadao) return res.json(respostaGenerica);

    // Invalida códigos anteriores: só o mais recente vale.
    await prisma.recuperacaoSenha.updateMany({
      where: { cidadaoId: cidadao.id, usadoEm: null },
      data: { usadoEm: new Date() },
    });

    const codigo = gerarCodigo();
    const expiraEm = new Date(Date.now() + MINUTOS_VALIDADE_CODIGO * 60 * 1000);
    await prisma.recuperacaoSenha.create({
      data: {
        cidadaoId: cidadao.id,
        codigoHash: await bcrypt.hash(codigo, 10),
        expiraEm,
      },
    });

    await enviarCodigoRecuperacao({
      para: cidadao.email,
      nome: cidadao.nome.split(' ')[0],
      codigo,
      minutosValidade: MINUTOS_VALIDADE_CODIGO,
    });

    res.json(respostaGenerica);
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/auth/cidadao/redefinir-senha ----------
// Confere o código e troca a senha.
async function redefinirSenhaCidadao(req, res, next) {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const codigo = (req.body.codigo || '').trim();
    const novaSenha = req.body.novaSenha || '';

    if (!email || !codigo) throw erroApi(400, 'Informe o e-mail e o código recebido.');
    if (novaSenha.length < 6) throw erroApi(400, 'A nova senha deve ter ao menos 6 caracteres.');

    // Mensagem única para código errado, expirado ou inexistente — não
    // vale dizer qual dos casos é.
    const erroCodigo = () => erroApi(400, 'Código inválido ou expirado. Peça um novo código.');

    const cidadao = await prisma.cidadao.findFirst({
      where: { email, removidoEm: null, senhaHash: { not: null } },
    });
    if (!cidadao) throw erroCodigo();

    const recuperacao = await prisma.recuperacaoSenha.findFirst({
      where: { cidadaoId: cidadao.id, usadoEm: null, expiraEm: { gt: new Date() } },
      orderBy: { criadoEm: 'desc' },
    });
    if (!recuperacao) throw erroCodigo();

    if (recuperacao.tentativas >= MAX_TENTATIVAS_CODIGO) {
      await prisma.recuperacaoSenha.update({
        where: { id: recuperacao.id },
        data: { usadoEm: new Date() },
      });
      throw erroCodigo();
    }

    const confere = await bcrypt.compare(codigo, recuperacao.codigoHash);
    if (!confere) {
      await prisma.recuperacaoSenha.update({
        where: { id: recuperacao.id },
        data: { tentativas: { increment: 1 } },
      });
      throw erroCodigo();
    }

    await prisma.$transaction([
      prisma.cidadao.update({
        where: { id: cidadao.id },
        data: { senhaHash: await bcrypt.hash(novaSenha, 10) },
      }),
      prisma.recuperacaoSenha.update({
        where: { id: recuperacao.id },
        data: { usadoEm: new Date() },
      }),
    ]);

    res.json({ mensagem: 'Senha redefinida. Faça login com a nova senha.' });
  } catch (erro) {
    next(erro);
  }
}

module.exports = {
  login,
  registrarCidadao,
  loginCidadao,
  esqueciSenhaCidadao,
  redefinirSenhaCidadao,
};
