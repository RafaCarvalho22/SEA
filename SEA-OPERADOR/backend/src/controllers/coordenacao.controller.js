/* =========================================================
   coordenacao.controller.js
   Ações do COORDENADOR DE SETOR (Operador com papel "coordenador").

   Operadores (só do setor do próprio coordenador):
     GET    /api/coordenacao/operadores
     POST   /api/coordenacao/operadores
     PATCH  /api/coordenacao/operadores/:id/setor
     DELETE /api/coordenacao/operadores/:id

   Usuários do app (cidadãos — não pertencem a setor):
     GET    /api/coordenacao/usuarios?busca=
     PATCH  /api/coordenacao/usuarios/:id/suspender
     PATCH  /api/coordenacao/usuarios/:id/liberar
     DELETE /api/coordenacao/usuarios/:id

   Remoções são lógicas (campo removidoEm): ocorrências, mensagens e
   logs continuam apontando para a conta, e o histórico de uma
   emergência não pode perder quem abriu ou quem atendeu o chamado.
   ========================================================= */

const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const socket = require('../lib/socket');
const { erroApi } = require('../middlewares/tratarErros');
const { SETORES } = require('../utils/constants');
const { formatarCodigo } = require('../utils/codigoOcorrencia');
const { registrarLog, ACOES } = require('../lib/registrarLog');
const {
  suspenderCidadao,
  impedimentoParaLiberar,
  avisarLiberacao,
  avisarAppSobreConta,
} = require('../lib/suspensaoUsuario');

// ---------------------------------------------------------------------
// Auxiliares
// ---------------------------------------------------------------------

function formatarOperador(o) {
  return {
    id: o.id,
    nome: o.nome,
    email: o.email,
    matricula: o.matricula,
    cargo: o.cargo,
    setor: o.setor || null,
    papel: o.papel,
    criadoEm: o.criadoEm.toISOString(),
  };
}

function formatarUsuario(c, setorDoCoordenador = null) {
  return {
    id: c.id,
    nome: c.nome,
    email: c.email,
    cpf: c.cpf,
    telefone: c.telefone,
    criadoEm: c.criadoEm.toISOString(),
    suspenso: c.suspenso,
    suspensoEm: c.suspensoEm ? c.suspensoEm.toISOString() : null,
    motivoSuspensao: c.motivoSuspensao,
    suspensoPorNome: c.suspensoPor?.nome || null,
    suspensoSetor: c.suspensoSetor || null,
    // Código da ocorrência que originou a suspensão (quando veio do chat),
    // para a coordenação abrir o caso direto da lista.
    suspensoOcorrenciaId: c.suspensoOcorrenciaId ? formatarCodigo(c.suspensoOcorrenciaId) : null,
    // O painel usa isto para desabilitar "Liberar" quando a suspensão
    // veio de outro setor (o backend recusa de qualquer forma).
    podeLiberar: c.suspenso ? !c.suspensoSetor || c.suspensoSetor === setorDoCoordenador : false,
    totalOcorrencias: c._count?.ocorrencias ?? undefined,
  };
}

/** Busca um operador ativo do MESMO setor do coordenador. Coordenador
 *  não mexe em conta de outro setor, nem na de outro coordenador. */
async function operadorDoMeuSetorOuFalhar(req) {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) throw erroApi(400, 'Identificador de operador inválido.');

  const operador = await prisma.operador.findFirst({
    where: { id, removidoEm: null, setor: req.operador.setor },
  });
  if (!operador) throw erroApi(404, 'Operador não encontrado no seu setor.');
  if (operador.id === req.operador.id) {
    throw erroApi(400, 'Você não pode alterar a sua própria conta por aqui.');
  }
  return operador;
}

async function usuarioOuFalhar(req) {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) throw erroApi(400, 'Identificador de usuário inválido.');
  const cidadao = await prisma.cidadao.findFirst({
    where: { id, removidoEm: null },
    include: { suspensoPor: true },
  });
  if (!cidadao) throw erroApi(404, 'Usuário não encontrado.');
  return cidadao;
}

/**
 * Tira do operador os atendimentos que ele ainda tem em andamento e os
 * devolve para a fila do setor. Usado ao remover e ao mudar de setor:
 * sem isso, uma emergência "Em atendimento" ficaria presa com alguém que
 * não enxerga mais aquela ocorrência (ou não existe mais).
 * Retorna quantos atendimentos foram devolvidos.
 */
async function devolverAtendimentosParaFila(operador) {
  const principais = await prisma.ocorrencia.findMany({
    where: { operadorId: operador.id, status: 'Em atendimento' },
  });
  const adicionais = await prisma.setorAdicional.findMany({
    where: { operadorId: operador.id, status: 'Em atendimento' },
  });

  await prisma.$transaction([
    prisma.ocorrencia.updateMany({
      where: { operadorId: operador.id, status: 'Em atendimento' },
      data: { status: 'Aguardando', operadorId: null },
    }),
    prisma.setorAdicional.updateMany({
      where: { operadorId: operador.id, status: 'Em atendimento' },
      data: { status: 'Aguardando', operadorId: null },
    }),
  ]);

  // Avisa o setor de cada atendimento devolvido: voltou para a fila e
  // precisa de alguém para assumir.
  const agora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  for (const oc of principais) {
    socket.emitirParaSetor(oc.tipo, 'new_occurrence', {
      id: formatarCodigo(oc.numero),
      tipo: oc.tipo,
      prioridade: oc.prioridade,
      localizacao: oc.endereco,
      horario: agora,
    });
  }
  for (const sa of adicionais) {
    const oc = await prisma.ocorrencia.findUnique({ where: { numero: sa.ocorrenciaId } });
    if (!oc) continue;
    socket.emitirParaSetor(sa.setor, 'new_occurrence', {
      id: formatarCodigo(oc.numero),
      tipo: sa.setor,
      prioridade: oc.prioridade,
      localizacao: oc.endereco,
      horario: agora,
    });
  }

  return principais.length + adicionais.length;
}

function exigirTexto(valor, campo) {
  if (typeof valor !== 'string' || !valor.trim()) throw erroApi(400, `Informe ${campo}.`);
  return valor.trim();
}

// ---------------------------------------------------------------------
// Operadores
// ---------------------------------------------------------------------

async function listarOperadores(req, res, next) {
  try {
    const operadores = await prisma.operador.findMany({
      where: { setor: req.operador.setor, removidoEm: null },
      orderBy: [{ papel: 'asc' }, { nome: 'asc' }],
    });
    res.json({ setor: req.operador.setor, setoresDisponiveis: SETORES, operadores: operadores.map(formatarOperador) });
  } catch (erro) {
    next(erro);
  }
}

async function criarOperador(req, res, next) {
  try {
    const nome = exigirTexto(req.body.nome, 'o nome');
    const email = exigirTexto(req.body.email, 'o e-mail').toLowerCase();
    const matricula = exigirTexto(req.body.matricula, 'a matrícula');
    const senha = exigirTexto(req.body.senha, 'uma senha provisória');
    const cargo = (req.body.cargo || 'Operador de Central').trim();

    // "Função" na tela = coluna `papel` no banco (operador | coordenador).
    // É diferente de `cargo`, que é texto livre para o título do crachá.
    const papel = (req.body.papel || 'operador').trim();
    if (!['operador', 'coordenador'].includes(papel)) {
      throw erroApi(400, 'Função inválida. Escolha operador ou coordenador.');
    }

    if (senha.length < 6) throw erroApi(400, 'A senha provisória deve ter ao menos 6 caracteres.');

    const emUso = await prisma.operador.findFirst({ where: { OR: [{ email }, { matricula }] } });
    if (emUso) throw erroApi(409, 'Já existe um operador com este e-mail ou matrícula.');

    // O setor é sempre o do coordenador: ele só monta a própria equipe.
    const operador = await prisma.operador.create({
      data: {
        nome,
        email,
        matricula,
        cargo,
        senhaHash: await bcrypt.hash(senha, 10),
        setor: req.operador.setor,
        papel,
        status: 'Offline',
      },
    });

    await registrarLog({
      acao: ACOES.OPERADOR_CRIADO,
      descricao:
        `${req.operador.nome} criou a conta de ${operador.papel === 'coordenador' ? 'coordenador' : 'operador'} ` +
        `${operador.nome} (${operador.matricula}) em ${operador.setor}.`,
      operador: req.operador,
    });

    res.status(201).json(formatarOperador(operador));
  } catch (erro) {
    next(erro);
  }
}

async function mudarSetorOperador(req, res, next) {
  try {
    const operador = await operadorDoMeuSetorOuFalhar(req);
    const novoSetor = exigirTexto(req.body.setor, 'o novo setor');

    if (!SETORES.includes(novoSetor)) throw erroApi(400, 'Setor inválido.');
    if (novoSetor === operador.setor) throw erroApi(400, 'O operador já está neste setor.');

    // Os atendimentos em andamento são do setor antigo — no novo setor ele
    // não enxergaria mais essas ocorrências.
    const devolvidos = await devolverAtendimentosParaFila(operador);

    const atualizado = await prisma.operador.update({
      where: { id: operador.id },
      data: { setor: novoSetor },
    });

    // Reconecta para o socket colocá-lo nas salas do setor novo.
    socket.desconectarConta({ operadorId: operador.id });

    await registrarLog({
      acao: ACOES.OPERADOR_SETOR_ALTERADO,
      descricao:
        `${req.operador.nome} moveu ${operador.nome} de ${operador.setor} para ${novoSetor}` +
        (devolvidos ? ` (${devolvidos} atendimento(s) em andamento voltaram para a fila).` : '.'),
      operador: req.operador,
    });

    res.json({ operador: formatarOperador(atualizado), atendimentosDevolvidos: devolvidos });
  } catch (erro) {
    next(erro);
  }
}

async function removerOperador(req, res, next) {
  try {
    const operador = await operadorDoMeuSetorOuFalhar(req);
    const devolvidos = await devolverAtendimentosParaFila(operador);

    // E-mail e matrícula são únicos: ficam marcados para poderem ser
    // reaproveitados numa conta nova, sem perder a identificação no histórico.
    const sufixo = `.removido-${operador.id}-${Date.now()}`;
    await prisma.operador.update({
      where: { id: operador.id },
      data: {
        removidoEm: new Date(),
        status: 'Offline',
        email: `${operador.email}${sufixo}`,
        matricula: `${operador.matricula}${sufixo}`,
      },
    });

    socket.desconectarConta({ operadorId: operador.id });

    await registrarLog({
      acao: ACOES.OPERADOR_REMOVIDO,
      descricao:
        `${req.operador.nome} removeu a conta do operador ${operador.nome} (${operador.matricula})` +
        (devolvidos ? ` — ${devolvidos} atendimento(s) em andamento voltaram para a fila.` : '.'),
      operador: req.operador,
    });

    res.json({ removido: true, atendimentosDevolvidos: devolvidos });
  } catch (erro) {
    next(erro);
  }
}

// ---------------------------------------------------------------------
// Usuários do app
// ---------------------------------------------------------------------

async function listarUsuarios(req, res, next) {
  try {
    const busca = (req.query.busca || '').trim();
    const filtro = req.query.filtro; // "suspensos" | undefined

    const where = { removidoEm: null, senhaHash: { not: null } };
    if (filtro === 'suspensos') where.suspenso = true;
    if (busca) {
      const soDigitos = busca.replace(/\D/g, '');
      where.OR = [
        { nome: { contains: busca, mode: 'insensitive' } },
        { email: { contains: busca, mode: 'insensitive' } },
        ...(soDigitos ? [{ cpf: { contains: soDigitos } }, { telefone: { contains: soDigitos } }] : []),
      ];
    }

    const usuarios = await prisma.cidadao.findMany({
      where,
      include: { _count: { select: { ocorrencias: true } }, suspensoPor: true },
      orderBy: [{ suspenso: 'desc' }, { nome: 'asc' }],
      take: 100,
    });
    res.json(usuarios.map((u) => formatarUsuario(u, req.operador.setor)));
  } catch (erro) {
    next(erro);
  }
}

async function suspenderUsuario(req, res, next) {
  try {
    const cidadao = await usuarioOuFalhar(req);
    // Motivo obrigatório: suspender alguém de um app de emergência é grave
    // e precisa ficar justificado no registro.
    const motivo = exigirTexto(req.body.motivo, 'o motivo da suspensão');
    if (cidadao.suspenso) throw erroApi(409, 'Este usuário já está suspenso.');

    // Mesma rotina usada quando o operador suspende pelo chat — inclui
    // registrar quem suspendeu e avisar a coordenação do setor.
    const { cidadao: atualizado } = await suspenderCidadao({
      cidadao,
      autor: req.operador,
      motivo,
    });

    res.json(formatarUsuario(atualizado, req.operador.setor));
  } catch (erro) {
    next(erro);
  }
}

async function liberarUsuario(req, res, next) {
  try {
    const cidadao = await usuarioOuFalhar(req);
    if (!cidadao.suspenso) throw erroApi(409, 'Este usuário não está suspenso.');

    // A liberação cabe à coordenação do setor de quem suspendeu.
    const impedimento = impedimentoParaLiberar(cidadao, req.operador);
    if (impedimento) throw erroApi(403, impedimento);

    // Motivo obrigatório também para liberar: a decisão de reverter uma
    // suspensão precisa ficar justificada no log, igual à de aplicá-la.
    const motivo = exigirTexto(req.body.motivo, 'o motivo da liberação');

    const atualizado = await prisma.cidadao.update({
      where: { id: cidadao.id },
      data: {
        suspenso: false,
        suspensoEm: null,
        motivoSuspensao: null,
        suspensoPorId: null,
        suspensoSetor: null,
        suspensoOcorrenciaId: null,
      },
    });

    // O app do usuário recebe a liberação na hora — sem precisar sair e
    // entrar de novo para voltar a abrir chamados.
    avisarAppSobreConta(atualizado);

    // Avisa quem tinha suspendido (usa os dados de antes da limpeza).
    await avisarLiberacao({ cidadao, coordenador: req.operador, motivo });

    await registrarLog({
      acao: ACOES.USUARIO_LIBERADO,
      descricao:
        `${req.operador.nome} liberou a suspensão do usuário ${cidadao.nome}` +
        (cidadao.suspensoPor?.nome ? ` (aplicada por ${cidadao.suspensoPor.nome})` : '') +
        `. Motivo: ${motivo}`,
      operador: req.operador,
      ocorrenciaId: cidadao.suspensoOcorrenciaId || null,
    });

    res.json(formatarUsuario(atualizado, req.operador.setor));
  } catch (erro) {
    next(erro);
  }
}

async function removerUsuario(req, res, next) {
  try {
    const cidadao = await usuarioOuFalhar(req);

    // Não remove quem está com emergência em aberto: a conversa com a
    // central seria cortada no meio do atendimento.
    const emAberto = await prisma.ocorrencia.count({
      where: { cidadaoId: cidadao.id, status: { in: ['Aguardando', 'Em atendimento'] } },
    });
    if (emAberto > 0) {
      throw erroApi(409, 'Este usuário tem ocorrência em aberto. Encerre o atendimento antes de remover a conta.');
    }

    // E-mail e CPF liberados para um novo cadastro; o nome continua no
    // histórico das ocorrências já registradas.
    await prisma.cidadao.update({
      where: { id: cidadao.id },
      data: {
        removidoEm: new Date(),
        email: cidadao.email ? `removido-${cidadao.id}-${Date.now()}@sea.invalid` : null,
        cpf: null,
        senhaHash: null,
      },
    });

    socket.desconectarConta({ cidadaoId: cidadao.id });

    await registrarLog({
      acao: ACOES.USUARIO_REMOVIDO,
      descricao: `${req.operador.nome} removeu a conta do usuário ${cidadao.nome}.`,
      operador: req.operador,
    });

    res.json({ removido: true });
  } catch (erro) {
    next(erro);
  }
}

module.exports = {
  listarOperadores,
  criarOperador,
  mudarSetorOperador,
  removerOperador,
  listarUsuarios,
  suspenderUsuario,
  liberarUsuario,
  removerUsuario,
};
