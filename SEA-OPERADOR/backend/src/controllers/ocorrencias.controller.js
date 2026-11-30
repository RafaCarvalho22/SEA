/* =========================================================
   ocorrencias.controller.js
   Rotas de ocorrências (seções 6 a 15 do briefing original):
     GET   /api/ocorrencias
     GET   /api/ocorrencias/historico
     GET   /api/ocorrencias/:id
     POST  /api/ocorrencias                        (uso futuro do app mobile)
     PATCH /api/ocorrencias/:id/assumir
     PATCH /api/ocorrencias/:id/finalizar
     PATCH /api/ocorrencias/:id/cancelar
     PATCH /api/ocorrencias/:id/transferir          (outro operador, mesmo setor)
     PATCH /api/ocorrencias/:id/transferir-setor    (move para outro setor)
     POST  /api/ocorrencias/:id/setores             (chama outro setor em paralelo)
     PATCH /api/ocorrencias/:id/setores/:setor/assumir
     PATCH /api/ocorrencias/:id/setores/:setor/finalizar
     PATCH /api/ocorrencias/:id/setores/:setor/cancelar
     POST  /api/ocorrencias/:id/mensagens
   ========================================================= */

const prisma = require('../lib/prisma');
const socket = require('../lib/socket');
const { erroApi } = require('../middlewares/tratarErros');
const { formatarOcorrencia } = require('../utils/formatarOcorrencia');
const { formatarCodigo, extrairNumero } = require('../utils/codigoOcorrencia');
const { TIPOS_OCORRENCIA, SETORES, PRIORIDADES, STATUS_OCORRENCIA } = require('../utils/constants');
const {
  avisarSetorAdicionado,
  avisarOperadorAssumiu,
  avisarTransferencia,
  avisarSetorEncerrado,
} = require('../utils/avisosCidadao');
const { registrarLog, ACOES } = require('../lib/registrarLog');
const { suspenderCidadao } = require('../lib/suspensaoUsuario');
const { criarMensagemDoChat } = require('../lib/mensagemChat');

const INCLUIR_RELACOES = {
  cidadao: true,
  operador: true,
  mensagens: { include: { operador: true } },
  setoresAdicionais: { include: { operador: true } },
};

const STATUS_ENCERRADOS = ['Finalizada', 'Cancelada'];

/** Todos os setores atualmente envolvidos nesta ocorrência (principal +
 *  adicionais) — quem tem acesso a ela via verificarAcessoSetor(). Usado
 *  pra mandar occurrence_updated/operator_assigned só pra quem pode ver
 *  a ocorrência, em vez de broadcast pra central inteira. */
function setoresEnvolvidos(ocorrencia) {
  return [ocorrencia.tipo, ...(ocorrencia.setoresAdicionais || []).map((s) => s.setor)];
}

/** Resolve o :id da URL (ex.: "OC-0001") para o registro do Prisma, ou lança 404. */
async function buscarOcorrenciaOuFalhar(codigo) {
  const numero = extrairNumero(codigo);
  if (numero === null) throw erroApi(400, 'Identificador de ocorrência inválido.');

  const ocorrencia = await prisma.ocorrencia.findUnique({
    where: { numero },
    include: INCLUIR_RELACOES,
  });

  if (!ocorrencia) throw erroApi(404, 'Ocorrência não encontrada.');
  return ocorrencia;
}

/** Bloqueia o acesso quando a ocorrência não envolve, de forma alguma, o
 *  setor do operador logado. Operadores sem setor definido (contas
 *  antigas) continuam enxergando tudo, para não quebrar contas já em uso.
 *  Tem acesso quem: for do setor principal, for de algum setor adicional
 *  já chamado nesta ocorrência, ou tiver sido o operador responsável (no
 *  principal ou em algum adicional) num atendimento já encerrado — é
 *  registro histórico, não deve sumir mesmo depois de trocar de setor. */
function verificarAcessoSetor(operador, ocorrencia) {
  if (!operador.setor) return;

  if (ocorrencia.tipo === operador.setor) return;
  if ((ocorrencia.setoresAdicionais || []).some((s) => s.setor === operador.setor)) return;

  const foiOperadorDoPrincipalEncerrado =
    STATUS_ENCERRADOS.includes(ocorrencia.status) && ocorrencia.operadorId === operador.id;
  const foiOperadorDeAlgumAdicionalEncerrado = (ocorrencia.setoresAdicionais || []).some(
    (s) => STATUS_ENCERRADOS.includes(s.status) && s.operadorId === operador.id
  );

  if (!foiOperadorDoPrincipalEncerrado && !foiOperadorDeAlgumAdicionalEncerrado) {
    throw erroApi(403, 'Esta ocorrência pertence a outro setor.');
  }
}

/** Restringe uma ação ao SETOR PRINCIPAL da ocorrência — usado em
 *  assumir/finalizar/cancelar/transferir/transferir-setor, que dizem
 *  respeito ao atendimento principal, não ao de um setor adicional
 *  chamado em paralelo. Sem essa checagem, um operador de um setor
 *  adicional conseguia (por engano) finalizar/cancelar o atendimento
 *  principal inteiro clicando nos botões do topo — ele deve usar as
 *  ações do PRÓPRIO setor na lista "Setores envolvidos". Operadores sem
 *  setor definido (contas antigas) continuam podendo agir normalmente. */
function verificarEhSetorPrincipal(operador, ocorrencia) {
  if (operador.setor && ocorrencia.tipo !== operador.setor) {
    throw erroApi(403, 'Essa ação é exclusiva do setor principal desta ocorrência. Use as ações do seu setor em "Setores envolvidos".');
  }
}

// ---------- GET /api/ocorrencias ----------
async function listar(req, res, next) {
  try {
    const { status, tipo, prioridade, operadorId, busca } = req.query;

    let ocorrencias;
    if (req.operador.setor) {
      // Um operador com setor definido enxerga o que for do seu setor,
      // seja como setor principal, seja como setor adicional chamado
      // pra ajudar em paralelo. Como o "status" relevante pode ser
      // diferente em cada setor da mesma ocorrência, os filtros de
      // status/tipo/operador são aplicados DEPOIS, sobre o valor já
      // calculado "na perspectiva dele" (ver formatarOcorrencia).
      ocorrencias = await prisma.ocorrencia.findMany({
        where: {
          OR: [
            { tipo: req.operador.setor },
            { setoresAdicionais: { some: { setor: req.operador.setor } } },
          ],
          ...(prioridade ? { prioridade } : {}),
        },
        include: INCLUIR_RELACOES,
        orderBy: { criadoEm: 'desc' },
      });
    } else {
      const where = {
        ...(status ? { status } : {}),
        ...(tipo ? { tipo } : {}),
        ...(prioridade ? { prioridade } : {}),
        ...(operadorId ? { operadorId: parseInt(operadorId, 10) } : {}),
      };
      ocorrencias = await prisma.ocorrencia.findMany({ where, include: INCLUIR_RELACOES, orderBy: { criadoEm: 'desc' } });
    }

    let formatadas = ocorrencias.map((o) => formatarOcorrencia(o, req.operador));

    if (req.operador.setor) {
      formatadas = formatadas
        .filter((o) => !status || o.status === status)
        .filter((o) => !tipo || o.tipo === tipo)
        .filter((o) => !operadorId || String(o.operadorId) === String(operadorId));
    }

    if (busca) {
      const termo = busca.toLowerCase();
      formatadas = formatadas.filter((o) =>
        [o.id, o.tipo, o.cidadao.nome, o.localizacao.endereco].join(' ').toLowerCase().includes(termo)
      );
    }

    res.json(formatadas);
  } catch (erro) {
    next(erro);
  }
}

// ---------- GET /api/ocorrencias/historico ----------
// IMPORTANTE: esta rota deve ser registrada ANTES de "/:id" (ver routes/ocorrencias.routes.js),
// senão o Express interpretaria "historico" como um :id.
async function historico(req, res, next) {
  try {
    const { status, tipo, prioridade, busca } = req.query;
    const statusPermitidos = STATUS_ENCERRADOS;

    let ocorrencias;
    if (req.operador.setor) {
      // Mesma ideia da listagem ativa: setor atual (principal ou
      // adicional) OU algum atendimento que ele mesmo tenha feito no
      // passado (principal ou adicional), mesmo já tendo trocado de setor.
      ocorrencias = await prisma.ocorrencia.findMany({
        where: {
          OR: [
            { tipo: req.operador.setor },
            { setoresAdicionais: { some: { setor: req.operador.setor } } },
            { operadorId: req.operador.id },
            { setoresAdicionais: { some: { operadorId: req.operador.id } } },
          ],
          ...(prioridade ? { prioridade } : {}),
        },
        include: INCLUIR_RELACOES,
        orderBy: { criadoEm: 'desc' },
      });
    } else {
      const where = {
        status: status && statusPermitidos.includes(status) ? status : { in: statusPermitidos },
        ...(tipo ? { tipo } : {}),
        ...(prioridade ? { prioridade } : {}),
      };
      ocorrencias = await prisma.ocorrencia.findMany({ where, include: INCLUIR_RELACOES, orderBy: { criadoEm: 'desc' } });
    }

    let formatadas = ocorrencias.map((o) => formatarOcorrencia(o, req.operador));

    // Só entram no histórico as que já estão encerradas NA PERSPECTIVA
    // deste operador — o status já vem calculado por setor.
    formatadas = formatadas.filter((o) => statusPermitidos.includes(o.status));
    if (status && statusPermitidos.includes(status)) formatadas = formatadas.filter((o) => o.status === status);
    if (tipo) formatadas = formatadas.filter((o) => o.tipo === tipo);
    if (prioridade) formatadas = formatadas.filter((o) => o.prioridade === prioridade);

    if (busca) {
      const termo = busca.toLowerCase();
      formatadas = formatadas.filter((o) =>
        `${o.id} ${o.cidadao.nome} ${o.operadorNome || ''} ${o.descricao || ''}`.toLowerCase().includes(termo)
      );
    }

    res.json(formatadas);
  } catch (erro) {
    next(erro);
  }
}

// ---------- GET /api/ocorrencias/:id ----------
async function detalhar(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    verificarAcessoSetor(req.operador, ocorrencia);
    res.json(formatarOcorrencia(ocorrencia, req.operador));
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/ocorrencias ----------
// Reservada para o app mobile do cidadão registrar uma nova ocorrência.
// O painel do operador não chama esta rota, mas ela já deixa o backend
// pronto para a integração completa do sistema SEA.
async function criar(req, res, next) {
  try {
    const { tipo, prioridade, endereco, latitude, longitude, descricao, cidadao, mensagemInicial } = req.body;

    if (!TIPOS_OCORRENCIA.includes(tipo)) throw erroApi(400, `Tipo inválido. Use um de: ${TIPOS_OCORRENCIA.join(', ')}.`);
    if (!PRIORIDADES.includes(prioridade)) throw erroApi(400, `Prioridade inválida. Use uma de: ${PRIORIDADES.join(', ')}.`);
    if (!endereco || typeof latitude !== 'number' || typeof longitude !== 'number') {
      throw erroApi(400, 'Informe endereco, latitude e longitude válidos.');
    }
    if (!descricao) throw erroApi(400, 'Informe a descrição da ocorrência.');
    if (!cidadao || !cidadao.nome) throw erroApi(400, 'Informe os dados do cidadão (ao menos o nome).');

    const cidadaoCriado = await prisma.cidadao.create({
      data: {
        nome: cidadao.nome,
        telefone: cidadao.telefone || null,
        tipoSanguineo: cidadao.tipoSanguineo || null,
        alergias: cidadao.alergias || null,
        alergiasMedicamentos: cidadao.alergiasMedicamentos || null,
        doencas: cidadao.doencas || null,
      },
    });

    const ocorrencia = await prisma.ocorrencia.create({
      data: {
        tipo,
        prioridade,
        endereco,
        latitude,
        longitude,
        descricao,
        cidadaoId: cidadaoCriado.id,
        ...(mensagemInicial
          ? { mensagens: { create: [{ autor: 'cidadao', texto: mensagemInicial }] } }
          : {}),
      },
      include: INCLUIR_RELACOES,
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'nova_ocorrencia',
        titulo: 'Nova ocorrência',
        texto: `Uma nova ocorrência de ${tipo.toLowerCase()} foi registrada.`,
        ocorrenciaId: ocorrencia.numero,
        setor: tipo,
      },
    });

    const formatada = formatarOcorrencia(ocorrencia, req.operador);

    socket.emitirParaSetor(tipo, 'new_occurrence', {
      id: formatada.id,
      tipo: formatada.tipo,
      prioridade: formatada.prioridade,
      localizacao: formatada.localizacao.endereco,
      horario: new Date(formatada.criadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    });
    socket.emitirParaSetor(tipo, 'notification', {
      titulo: 'Nova ocorrência',
      texto: `Uma nova ocorrência de ${tipo} foi registrada.`,
      ocorrenciaId: formatada.id,
    });

    res.status(201).json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/ocorrencias/:id/assumir ----------
async function assumir(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    verificarAcessoSetor(req.operador, ocorrencia);
    verificarEhSetorPrincipal(req.operador, ocorrencia);

    if (ocorrencia.status !== 'Aguardando') {
      throw erroApi(409, 'Esta ocorrência já está sendo atendida ou foi encerrada.');
    }

    const atualizada = await prisma.ocorrencia.update({
      where: { numero: ocorrencia.numero },
      data: { status: 'Em atendimento', operadorId: req.operador.id },
      include: INCLUIR_RELACOES,
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_atribuida',
        titulo: 'Ocorrência atribuída',
        texto: `Você assumiu a ocorrência ${formatarCodigo(atualizada.numero)}.`,
        ocorrenciaId: atualizada.numero,
        operadorId: req.operador.id,
      },
    });
    // Avisa também o cidadão, pelo app mobile, que um operador assumiu o caso.
    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_atribuida',
        titulo: 'Operador assumiu seu atendimento',
        texto: `${req.operador.nome} está cuidando da sua ocorrência ${formatarCodigo(atualizada.numero)}.`,
        ocorrenciaId: atualizada.numero,
        cidadaoId: atualizada.cidadaoId,
      },
    });

    const formatada = formatarOcorrencia(atualizada, req.operador);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'operator_assigned', { ocorrenciaId: formatada.id, operadorNome: formatada.operadorNome });
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_updated', formatada);
    // Mesmo aviso, agora também pro app do cidadão (nome + setor de quem assumiu).
    await avisarOperadorAssumiu(atualizada, { operadorNome: req.operador.nome, setor: atualizada.tipo });
    await registrarLog({
      acao: ACOES.ASSUMIR,
      descricao: `${req.operador.nome} assumiu a ocorrência ${formatarCodigo(atualizada.numero)}.`,
      operador: req.operador,
      ocorrenciaId: atualizada.numero,
    });

    res.json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/ocorrencias/:id/finalizar ----------
async function finalizar(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    verificarAcessoSetor(req.operador, ocorrencia);
    verificarEhSetorPrincipal(req.operador, ocorrencia);
    const { resolucao } = req.body;

    if (!STATUS_OCORRENCIA.includes(ocorrencia.status) || STATUS_ENCERRADOS.includes(ocorrencia.status)) {
      throw erroApi(409, 'Esta ocorrência já está encerrada.');
    }
    if (!resolucao || !resolucao.trim()) {
      throw erroApi(400, 'Descreva o que foi resolvido antes de finalizar.');
    }

    const atualizada = await prisma.ocorrencia.update({
      where: { numero: ocorrencia.numero },
      data: { status: 'Finalizada', finalizadoEm: new Date(), resolucao: resolucao.trim() },
      include: INCLUIR_RELACOES,
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_finalizada',
        titulo: 'Ocorrência finalizada',
        texto: `A ocorrência ${formatarCodigo(atualizada.numero)} foi finalizada.`,
        ocorrenciaId: atualizada.numero,
        setor: atualizada.tipo,
      },
    });
    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_finalizada',
        titulo: 'Atendimento concluído',
        texto: `Sua ocorrência ${formatarCodigo(atualizada.numero)} foi finalizada.`,
        ocorrenciaId: atualizada.numero,
        cidadaoId: atualizada.cidadaoId,
      },
    });

    const formatada = formatarOcorrencia(atualizada, req.operador);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_finished', formatada);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_updated', formatada);
    // Para o cidadão isso encerra o chat SÓ se nenhum outro setor ainda
    // estiver atendendo; caso contrário vira apenas um aviso na conversa.
    await avisarSetorEncerrado(atualizada, {
      setor: atualizada.tipo,
      operadorNome: req.operador.nome,
      cancelado: false,
    });
    await registrarLog({
      acao: ACOES.FINALIZAR,
      descricao: `${req.operador.nome} finalizou a ocorrência ${formatarCodigo(atualizada.numero)}.`,
      operador: req.operador,
      ocorrenciaId: atualizada.numero,
    });

    res.json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/ocorrencias/:id/cancelar ----------
async function cancelar(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    verificarAcessoSetor(req.operador, ocorrencia);
    verificarEhSetorPrincipal(req.operador, ocorrencia);
    const { resolucao } = req.body;

    if (STATUS_ENCERRADOS.includes(ocorrencia.status)) {
      throw erroApi(409, 'Esta ocorrência já está encerrada.');
    }
    if (!resolucao || !resolucao.trim()) {
      throw erroApi(400, 'Descreva o motivo antes de cancelar.');
    }

    const atualizada = await prisma.ocorrencia.update({
      where: { numero: ocorrencia.numero },
      data: { status: 'Cancelada', finalizadoEm: new Date(), resolucao: resolucao.trim() },
      include: INCLUIR_RELACOES,
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_cancelada',
        titulo: 'Ocorrência cancelada',
        texto: `A ocorrência ${formatarCodigo(atualizada.numero)} foi cancelada.`,
        ocorrenciaId: atualizada.numero,
        setor: atualizada.tipo,
      },
    });
    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_cancelada',
        titulo: 'Atendimento cancelado',
        texto: `Sua ocorrência ${formatarCodigo(atualizada.numero)} foi cancelada.`,
        ocorrenciaId: atualizada.numero,
        cidadaoId: atualizada.cidadaoId,
      },
    });

    const formatada = formatarOcorrencia(atualizada, req.operador);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_finished', formatada);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_updated', formatada);
    // Para o cidadão isso encerra o chat SÓ se nenhum outro setor ainda
    // estiver atendendo; caso contrário vira apenas um aviso na conversa.
    await avisarSetorEncerrado(atualizada, {
      setor: atualizada.tipo,
      operadorNome: req.operador.nome,
      cancelado: true,
    });
    await registrarLog({
      acao: ACOES.CANCELAR,
      descricao: `${req.operador.nome} cancelou a ocorrência ${formatarCodigo(atualizada.numero)}.`,
      operador: req.operador,
      ocorrenciaId: atualizada.numero,
    });

    res.json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/ocorrencias/:id/transferir ----------
// Transferência para outro OPERADOR do mesmo setor (é preciso indicar
// quem vai continuar o atendimento). Para mudar de setor, ver
// transferirSetor. Para chamar OUTRO setor em paralelo sem sair do seu,
// ver adicionarSetor.
async function transferir(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    verificarAcessoSetor(req.operador, ocorrencia);
    verificarEhSetorPrincipal(req.operador, ocorrencia);
    const { operadorId } = req.body;

    if (ocorrencia.status !== 'Em atendimento') {
      throw erroApi(409, 'Só é possível transferir ocorrências que estão em atendimento.');
    }

    const idDestino = parseInt(operadorId, 10);
    if (!idDestino || Number.isNaN(idDestino)) {
      throw erroApi(400, 'Informe o operador de destino.');
    }
    if (idDestino === ocorrencia.operadorId) {
      throw erroApi(400, 'Selecione um operador diferente do atual.');
    }

    const operadorDestino = await prisma.operador.findUnique({ where: { id: idDestino } });
    if (!operadorDestino) throw erroApi(404, 'Operador de destino não encontrado.');
    if (operadorDestino.setor && operadorDestino.setor !== ocorrencia.tipo) {
      throw erroApi(400, 'O operador de destino não pertence ao setor desta ocorrência.');
    }

    const atualizada = await prisma.ocorrencia.update({
      where: { numero: ocorrencia.numero },
      data: { operadorId: idDestino },
      include: INCLUIR_RELACOES,
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_transferida',
        titulo: 'Ocorrência transferida para você',
        texto: `A ocorrência ${formatarCodigo(atualizada.numero)} foi transferida para você.`,
        ocorrenciaId: atualizada.numero,
        operadorId: idDestino,
      },
    });

    const formatada = formatarOcorrencia(atualizada, req.operador);
    socket.emitirParaOperador(idDestino, 'operator_assigned', { ocorrenciaId: formatada.id, operadorNome: operadorDestino.nome });
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_updated', formatada);
    // O cidadão é avisado de que quem responde mudou.
    await avisarTransferencia(atualizada, {
      operadorNome: operadorDestino.nome,
      setor: atualizada.tipo,
    });
    await registrarLog({
      acao: ACOES.TRANSFERIR,
      descricao: `${req.operador.nome} transferiu a ocorrência ${formatarCodigo(atualizada.numero)} para ${operadorDestino.nome}.`,
      operador: req.operador,
      ocorrenciaId: atualizada.numero,
    });

    res.json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/ocorrencias/:id/transferir-setor ----------
// Transferência para OUTRO SETOR, sem precisar indicar um operador —
// a ocorrência volta para "Aguardando" sem operador, e passa a
// aparecer para os operadores do setor de destino. Ela SAI do setor
// atual (diferente de adicionarSetor, que chama outro setor SEM sair
// do seu).
async function transferirSetor(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    verificarAcessoSetor(req.operador, ocorrencia);
    verificarEhSetorPrincipal(req.operador, ocorrencia);
    const { tipo: novoSetor } = req.body;

    if (STATUS_ENCERRADOS.includes(ocorrencia.status)) {
      throw erroApi(409, 'Esta ocorrência já está encerrada.');
    }
    if (!SETORES.includes(novoSetor)) {
      throw erroApi(400, `Setor inválido. Use um de: ${SETORES.join(', ')}.`);
    }
    if (novoSetor === ocorrencia.tipo) {
      throw erroApi(400, 'Selecione um setor diferente do atual.');
    }

    const atualizada = await prisma.ocorrencia.update({
      where: { numero: ocorrencia.numero },
      data: { tipo: novoSetor, operadorId: null, status: 'Aguardando' },
      include: INCLUIR_RELACOES,
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_transferida',
        titulo: 'Ocorrência transferida para o setor',
        texto: `A ocorrência ${formatarCodigo(atualizada.numero)} foi transferida para o setor ${novoSetor}.`,
        ocorrenciaId: atualizada.numero,
        // operadorId nulo: notificação vale para qualquer operador do setor de destino.
        setor: novoSetor,
      },
    });

    const formatada = formatarOcorrencia(atualizada, req.operador);
    // Some da lista de quem estava atendendo (setor de origem) e aparece
    // como "nova" para o setor de destino — cada um só recebe o que lhe
    // diz respeito.
    socket.emitirParaSetores([ocorrencia.tipo, novoSetor], 'occurrence_updated', formatada);
    // Mudou de setor e voltou para a fila: ainda não há operador
    // definido, então o aviso fala do setor, não de uma pessoa.
    await avisarTransferencia(atualizada, { operadorNome: null, setor: novoSetor });
    await registrarLog({
      acao: ACOES.TRANSFERIR_SETOR,
      descricao: `${req.operador.nome} transferiu a ocorrência ${formatarCodigo(atualizada.numero)} de ${ocorrencia.tipo} para ${novoSetor}.`,
      operador: req.operador,
      ocorrenciaId: atualizada.numero,
    });
    socket.emitirParaSetor(novoSetor, 'new_occurrence', {
      id: formatada.id,
      tipo: formatada.tipo,
      prioridade: formatada.prioridade,
      localizacao: formatada.localizacao.endereco,
      horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    });

    res.json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/ocorrencias/:id/setores ----------
// Chama OUTRO setor para atender a MESMA ocorrência em paralelo, sem
// precisar transferir (o setor de quem chamou continua responsável
// normalmente). Qualquer operador já envolvido na ocorrência (setor
// principal ou algum adicional) pode chamar mais setores.
async function adicionarSetor(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    verificarAcessoSetor(req.operador, ocorrencia);
    const { setor } = req.body;

    if (STATUS_ENCERRADOS.includes(ocorrencia.status)) {
      throw erroApi(409, 'Esta ocorrência já está encerrada.');
    }
    if (!SETORES.includes(setor)) {
      throw erroApi(400, `Setor inválido. Use um de: ${SETORES.join(', ')}.`);
    }
    if (setor === ocorrencia.tipo) {
      throw erroApi(400, 'Este já é o setor principal da ocorrência.');
    }
    if (ocorrencia.setoresAdicionais.some((s) => s.setor === setor)) {
      throw erroApi(409, 'Esse setor já está envolvido nesta ocorrência.');
    }

    await prisma.setorAdicional.create({
      data: { ocorrenciaId: ocorrencia.numero, setor },
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'nova_ocorrencia',
        titulo: 'Ocorrência compartilhada com seu setor',
        texto: `A ocorrência ${formatarCodigo(ocorrencia.numero)} passou a envolver também o setor ${setor}.`,
        ocorrenciaId: ocorrencia.numero,
        setor,
      },
    });

    const atualizada = await buscarOcorrenciaOuFalhar(req.params.id);
    const formatada = formatarOcorrencia(atualizada, req.operador);

    // occurrence_updated vale pra quem já enxergava a ocorrência (setor
    // principal + adicionais já existentes) e também pro setor recém
    // chamado, que passa a enxergá-la a partir de agora.
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_updated', formatada);
    // O cidadão vê no chat: "SAMU foi adicionado ao atendimento...".
    await avisarSetorAdicionado(atualizada, setor);
    await registrarLog({
      acao: ACOES.SETOR_ADICIONADO,
      descricao: `${req.operador.nome} chamou o setor ${setor} para a ocorrência ${formatarCodigo(atualizada.numero)}.`,
      operador: req.operador,
      ocorrenciaId: atualizada.numero,
    });
    // Avisa o setor convidado como se fosse uma ocorrência nova pra ele.
    socket.emitirParaSetor(setor, 'new_occurrence', {
      id: formatada.id,
      tipo: setor,
      prioridade: formatada.prioridade,
      localizacao: formatada.localizacao.endereco,
      horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    });

    res.status(201).json(formatada);
  } catch (erro) {
    next(erro);
  }
}

/** Localiza a linha de setores_adicionais correspondente, ou lança 404. */
function localizarSetorAdicionalOuFalhar(ocorrencia, setor) {
  const linha = ocorrencia.setoresAdicionais.find((s) => s.setor === setor);
  if (!linha) throw erroApi(404, 'Este setor não está envolvido nesta ocorrência.');
  return linha;
}

// ---------- PATCH /api/ocorrencias/:id/setores/:setor/assumir ----------
async function assumirSetor(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    const setorAlvo = req.params.setor;

    if (req.operador.setor && req.operador.setor !== setorAlvo) {
      throw erroApi(403, 'Você só pode assumir pelo seu próprio setor.');
    }

    const linha = localizarSetorAdicionalOuFalhar(ocorrencia, setorAlvo);
    if (linha.status !== 'Aguardando') {
      throw erroApi(409, 'Esse setor já está sendo atendido ou foi encerrado.');
    }

    await prisma.setorAdicional.update({
      where: { id: linha.id },
      data: { status: 'Em atendimento', operadorId: req.operador.id },
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_atribuida',
        titulo: 'Ocorrência atribuída',
        texto: `Você assumiu o atendimento de ${setorAlvo} na ocorrência ${formatarCodigo(ocorrencia.numero)}.`,
        ocorrenciaId: ocorrencia.numero,
        operadorId: req.operador.id,
      },
    });

    const atualizada = await buscarOcorrenciaOuFalhar(req.params.id);
    const formatada = formatarOcorrencia(atualizada, req.operador);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_updated', formatada);
    // O cidadão vê no chat quem assumiu por este setor (ex.: "Ana (SAMU)").
    await avisarOperadorAssumiu(atualizada, { operadorNome: req.operador.nome, setor: setorAlvo });
    await registrarLog({
      acao: ACOES.SETOR_ASSUMIR,
      descricao: `${req.operador.nome} assumiu o atendimento de ${setorAlvo} na ocorrência ${formatarCodigo(atualizada.numero)}.`,
      operador: req.operador,
      ocorrenciaId: atualizada.numero,
    });
    res.json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/ocorrencias/:id/setores/:setor/finalizar ----------
async function finalizarSetor(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    const setorAlvo = req.params.setor;
    const { resolucao } = req.body;

    if (req.operador.setor && req.operador.setor !== setorAlvo) {
      throw erroApi(403, 'Você só pode finalizar pelo seu próprio setor.');
    }
    if (!resolucao || !resolucao.trim()) {
      throw erroApi(400, 'Descreva o que foi resolvido antes de finalizar.');
    }

    const linha = localizarSetorAdicionalOuFalhar(ocorrencia, setorAlvo);
    if (STATUS_ENCERRADOS.includes(linha.status)) {
      throw erroApi(409, 'Esse setor já está encerrado.');
    }

    await prisma.setorAdicional.update({
      where: { id: linha.id },
      data: { status: 'Finalizada', finalizadoEm: new Date(), resolucao: resolucao.trim() },
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_finalizada',
        titulo: 'Atendimento do setor finalizado',
        texto: `O setor ${setorAlvo} finalizou o atendimento na ocorrência ${formatarCodigo(ocorrencia.numero)}.`,
        ocorrenciaId: ocorrencia.numero,
        // Sem `setor`: essa notificação é justamente PRA OUTROS setores
        // envolvidos saberem, e a coluna só suporta um setor por linha —
        // não dá pra restringir sem esconder de quem ela é destinada.
      },
    });

    const atualizada = await buscarOcorrenciaOuFalhar(req.params.id);
    const formatada = formatarOcorrencia(atualizada, req.operador);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_finished', formatada);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_updated', formatada);
    // No app do cidadão isso aparece como "<setor> finalizou o
    // atendimento" dentro da conversa; o chat só fecha de fato quando
    // todos os setores envolvidos tiverem encerrado.
    await avisarSetorEncerrado(atualizada, {
      setor: setorAlvo,
      operadorNome: req.operador.nome,
      cancelado: false,
    });
    await registrarLog({
      acao: ACOES.SETOR_FINALIZAR,
      descricao: `${req.operador.nome} finalizou o atendimento de ${setorAlvo} na ocorrência ${formatarCodigo(atualizada.numero)}.`,
      operador: req.operador,
      ocorrenciaId: atualizada.numero,
    });
    res.json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/ocorrencias/:id/setores/:setor/cancelar ----------
async function cancelarSetor(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    const setorAlvo = req.params.setor;
    const { resolucao } = req.body;

    if (req.operador.setor && req.operador.setor !== setorAlvo) {
      throw erroApi(403, 'Você só pode cancelar pelo seu próprio setor.');
    }
    if (!resolucao || !resolucao.trim()) {
      throw erroApi(400, 'Descreva o motivo antes de cancelar.');
    }

    const linha = localizarSetorAdicionalOuFalhar(ocorrencia, setorAlvo);
    if (STATUS_ENCERRADOS.includes(linha.status)) {
      throw erroApi(409, 'Esse setor já está encerrado.');
    }

    await prisma.setorAdicional.update({
      where: { id: linha.id },
      data: { status: 'Cancelada', finalizadoEm: new Date(), resolucao: resolucao.trim() },
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'ocorrencia_cancelada',
        titulo: 'Atendimento do setor cancelado',
        texto: `O setor ${setorAlvo} cancelou o atendimento na ocorrência ${formatarCodigo(ocorrencia.numero)}.`,
        ocorrenciaId: ocorrencia.numero,
      },
    });

    const atualizada = await buscarOcorrenciaOuFalhar(req.params.id);
    const formatada = formatarOcorrencia(atualizada, req.operador);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_finished', formatada);
    socket.emitirParaSetores(setoresEnvolvidos(atualizada), 'occurrence_updated', formatada);
    // No app do cidadão isso aparece como "<setor> finalizou o
    // atendimento" dentro da conversa; o chat só fecha de fato quando
    // todos os setores envolvidos tiverem encerrado.
    await avisarSetorEncerrado(atualizada, {
      setor: setorAlvo,
      operadorNome: req.operador.nome,
      cancelado: true,
    });
    await registrarLog({
      acao: ACOES.SETOR_CANCELAR,
      descricao: `${req.operador.nome} cancelou o atendimento de ${setorAlvo} na ocorrência ${formatarCodigo(atualizada.numero)}.`,
      operador: req.operador,
      ocorrenciaId: atualizada.numero,
    });
    res.json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/ocorrencias/:id/mensagens ----------
async function enviarMensagem(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    verificarAcessoSetor(req.operador, ocorrencia);
    const { texto } = req.body;

    // Status "relativo" a este operador — se o atendimento do SEU setor
    // (principal ou adicional) já está encerrado, ele só pode consultar,
    // mesmo que outro setor ainda esteja com a ocorrência em aberto.
    const meuStatus = formatarOcorrencia(ocorrencia, req.operador).status;

    if (!texto || !texto.trim()) throw erroApi(400, 'A mensagem não pode ser vazia.');
    if (STATUS_ENCERRADOS.includes(meuStatus)) {
      throw erroApi(409, `Atendimento do seu setor ${meuStatus === 'Cancelada' ? 'cancelado' : 'finalizado'} — o chat está disponível apenas para consulta.`);
    }

    const mensagem = await criarMensagemDoChat({
      ocorrenciaNumero: ocorrencia.numero,
      autor: 'operador',
      texto,
      lida: true,
      operadorId: req.operador.id,
      idiomaAutor: req.operador.idiomaChat,
    });

    // Avisa o cidadão, pelo app mobile, que chegou uma mensagem nova.
    await prisma.notificacao.create({
      data: {
        tipo: 'nova_mensagem',
        titulo: 'Nova mensagem do operador',
        texto: mensagem.texto,
        ocorrenciaId: ocorrencia.numero,
        cidadaoId: ocorrencia.cidadaoId,
      },
    });

    const codigo = formatarCodigo(ocorrencia.numero);
    socket.emitirMensagemDoChat(ocorrencia, {
      ocorrenciaId: codigo,
      mensagem: {
        id: String(mensagem.id),
        autor: mensagem.autor,
        texto: mensagem.texto,
        idiomaOriginal: mensagem.idiomaOriginal,
        traducoes: mensagem.traducoes || null,
        horario: mensagem.horario.toISOString(),
        lida: true,
        operadorId: req.operador.id,
        operadorNome: req.operador.nome,
      },
    });

    // Avisa o app mobile do cidadão em tempo real (ver socket.js — antes
    // disso o app não recebia nada via socket, só no próximo polling).
    // Formato e chaves aqui seguem lib/models/mensagem.dart no app, que
    // é diferente do que o painel do operador usa acima.
    socket.emitirParaCidadao(ocorrencia.cidadaoId, 'new_message', {
      ocorrenciaId: ocorrencia.numero,
      mensagem: {
        id: String(mensagem.id),
        ocorrenciaId: ocorrencia.numero,
        autor: 'operador',
        nomeAutor: req.operador.nome,
        setorAutor: req.operador.setor || null,
        texto: mensagem.texto,
        idiomaOriginal: mensagem.idiomaOriginal,
        traducoes: mensagem.traducoes || null,
        imagemUrl: null,
        horario: mensagem.horario.toISOString(),
        status: 'enviada',
      },
    });

    // ---- Simulação opcional de resposta do cidadão (apenas para testes sem o app mobile) ----
    if (process.env.SIMULAR_RESPOSTA_CIDADAO === 'true') {
      setTimeout(async () => {
        try {
          const atual = await prisma.ocorrencia.findUnique({ where: { numero: ocorrencia.numero }, include: INCLUIR_RELACOES });
          if (!atual || STATUS_ENCERRADOS.includes(atual.status)) return;

          const respostaCidadao = await prisma.mensagem.create({
            data: { ocorrenciaId: ocorrencia.numero, autor: 'cidadao', texto: 'Entendido, obrigado(a) pela atenção!' },
          });

          socket.emitirParaResponsaveis(atual, 'new_message', {
            ocorrenciaId: codigo,
            mensagem: {
              id: String(respostaCidadao.id),
              autor: 'cidadao',
              texto: respostaCidadao.texto,
              horario: respostaCidadao.horario.toISOString(),
              lida: false,
            },
          });
          socket.emitirParaResponsaveis(
            atual,
            'notification',
            {
              titulo: 'Nova mensagem',
              texto: `O cidadão respondeu na ocorrência ${codigo}.`,
              ocorrenciaId: codigo,
            },
            { excetoChatAberto: true }
          );
        } catch (erroSimulacao) {
          console.error('[simulação de resposta do cidadão]', erroSimulacao);
        }
      }, 2500);
    }

    res.status(201).json({
      id: String(mensagem.id),
      autor: mensagem.autor,
      texto: mensagem.texto,
      horario: mensagem.horario.toISOString(),
      lida: mensagem.lida,
      operadorId: req.operador.id,
      operadorNome: req.operador.nome,
    });
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/ocorrencias/:id/mensagens/imagem ----------
async function enviarImagem(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);
    verificarAcessoSetor(req.operador, ocorrencia);

    if (!req.file) throw erroApi(400, 'Envie um arquivo de imagem.');

    const meuStatus = formatarOcorrencia(ocorrencia, req.operador).status;
    if (STATUS_ENCERRADOS.includes(meuStatus)) {
      throw erroApi(409, `Atendimento do seu setor ${meuStatus === 'Cancelada' ? 'cancelado' : 'finalizado'} — o chat está disponível apenas para consulta.`);
    }

    const imagemUrl = `/uploads/chat/${req.file.filename}`;
    const legenda = (req.body.legenda || '').trim();

    const mensagem = await criarMensagemDoChat({
      ocorrenciaNumero: ocorrencia.numero,
      autor: 'operador',
      texto: legenda,
      imagemUrl,
      lida: true,
      operadorId: req.operador.id,
      idiomaAutor: req.operador.idiomaChat,
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'nova_mensagem',
        titulo: 'Nova mensagem do operador',
        texto: legenda || 'O operador enviou uma imagem.',
        ocorrenciaId: ocorrencia.numero,
        cidadaoId: ocorrencia.cidadaoId,
      },
    });

    const codigo = formatarCodigo(ocorrencia.numero);
    const mensagemFormatada = {
      id: String(mensagem.id),
      autor: mensagem.autor,
      texto: mensagem.texto,
      idiomaOriginal: mensagem.idiomaOriginal,
      traducoes: mensagem.traducoes || null,
      imagemUrl: mensagem.imagemUrl,
      horario: mensagem.horario.toISOString(),
      lida: true,
      operadorId: req.operador.id,
      operadorNome: req.operador.nome,
    };

    socket.emitirMensagemDoChat(ocorrencia, { ocorrenciaId: codigo, mensagem: mensagemFormatada });

    // Ver comentário equivalente em enviarMensagem, acima.
    socket.emitirParaCidadao(ocorrencia.cidadaoId, 'new_message', {
      ocorrenciaId: ocorrencia.numero,
      mensagem: {
        id: String(mensagem.id),
        ocorrenciaId: ocorrencia.numero,
        autor: 'operador',
        nomeAutor: req.operador.nome,
        setorAutor: req.operador.setor || null,
        texto: mensagem.texto || null,
        imagemUrl: mensagem.imagemUrl,
        horario: mensagem.horario.toISOString(),
        status: 'enviada',
      },
    });

    res.status(201).json(mensagemFormatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- PATCH /api/ocorrencias/:id/suspender-cidadao ----------
// Suspende o autor da ocorrência direto do chat — o caso de trote, em
// que o operador precisa agir na hora. A liberação depois é exclusiva
// dos coordenadores do setor dele (ver lib/suspensaoUsuario.js).
async function suspenderCidadaoDaOcorrencia(req, res, next) {
  try {
    const ocorrencia = await buscarOcorrenciaOuFalhar(req.params.id);

    const motivo = (req.body.motivo || '').trim();
    // Motivo obrigatório: é o que a coordenação vai analisar para
    // decidir se mantém ou libera a suspensão.
    if (!motivo) throw erroApi(400, 'Informe o motivo da suspensão.');

    // Só quem está atendendo esta ocorrência pode suspender quem a abriu.
    const souResponsavel =
      ocorrencia.operadorId === req.operador.id ||
      (ocorrencia.setoresAdicionais || []).some((sa) => sa.operadorId === req.operador.id);
    if (!souResponsavel) {
      throw erroApi(403, 'Só quem está atendendo esta ocorrência pode suspender o usuário.');
    }

    const cidadao = await prisma.cidadao.findFirst({
      where: { id: ocorrencia.cidadaoId, removidoEm: null },
    });
    if (!cidadao) throw erroApi(404, 'Usuário não encontrado.');
    if (cidadao.suspenso) throw erroApi(409, 'Este usuário já está suspenso.');

    const { coordenadoresAvisados } = await suspenderCidadao({
      cidadao,
      autor: req.operador,
      motivo,
      ocorrenciaNumero: ocorrencia.numero,
    });

    res.json({
      suspenso: true,
      nome: cidadao.nome,
      coordenadoresAvisados,
      setorResponsavel: req.operador.setor || null,
    });
  } catch (erro) {
    next(erro);
  }
}

module.exports = {
  suspenderCidadaoDaOcorrencia,
  listar,
  historico,
  detalhar,
  criar,
  assumir,
  finalizar,
  cancelar,
  transferir,
  transferirSetor,
  adicionarSetor,
  assumirSetor,
  finalizarSetor,
  cancelarSetor,
  enviarMensagem,
  enviarImagem,
};
