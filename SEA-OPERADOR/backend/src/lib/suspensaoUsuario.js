/* =========================================================
   suspensaoUsuario.js
   Regra única de suspensão de usuário do app, usada em dois lugares:
     - o operador, pelo chat da ocorrência (caso de trote);
     - o coordenador, pela tela de Coordenação.

   Quem aplica a suspensão fica registrado (`suspensoPorId`) junto com o
   setor dele na ocasião (`suspensoSetor`). A liberação depois é
   exclusiva dos coordenadores desse setor: assim o operador consegue
   agir na hora do trote, mas não é ele quem revê a própria decisão.
   ========================================================= */

const prisma = require('./prisma');
const socket = require('./socket');
const { registrarLog, ACOES } = require('./registrarLog');
const { formatarCodigo } = require('../utils/codigoOcorrencia');
const { dadosSuspensao } = require('../utils/contas');

/** Avisa os coordenadores do setor de quem suspendeu — são eles que
 *  podem liberar, então precisam saber que há uma decisão para revisar.
 *  Cria a notificação no banco (aparece no sino) e emite em tempo real. */
async function avisarCoordenadores({ setor, cidadao, autor, motivo, ocorrenciaNumero }) {
  const coordenadores = await prisma.operador.findMany({
    where: { papel: 'coordenador', setor, removidoEm: null },
  });
  if (coordenadores.length === 0) return 0;

  const titulo = 'Usuário suspenso no app';
  const texto =
    `${autor.nome} suspendeu ${cidadao.nome}` +
    (ocorrenciaNumero ? ` na ocorrência ${formatarCodigo(ocorrenciaNumero)}` : '') +
    `. Motivo: ${motivo}`;

  for (const coordenador of coordenadores) {
    const notificacao = await prisma.notificacao.create({
      data: {
        tipo: 'usuario_suspenso',
        titulo,
        texto,
        operadorId: coordenador.id,
        ocorrenciaId: ocorrenciaNumero || null,
      },
    });
    socket.emitirParaOperador(coordenador.id, 'notification', {
      id: String(notificacao.id),
      titulo,
      texto,
      ocorrenciaId: ocorrenciaNumero ? formatarCodigo(ocorrenciaNumero) : null,
    });
  }
  return coordenadores.length;
}

/**
 * Aplica a suspensão. `autor` é o operador (ou coordenador) que decidiu.
 * `ocorrenciaNumero` é opcional — vem preenchido quando a suspensão
 * parte do chat de uma ocorrência.
 */
async function suspenderCidadao({ cidadao, autor, motivo, ocorrenciaNumero = null }) {
  const atualizado = await prisma.cidadao.update({
    where: { id: cidadao.id },
    data: {
      suspenso: true,
      suspensoEm: new Date(),
      motivoSuspensao: motivo,
      suspensoPorId: autor.id,
      // Sem setor (contas antigas), a liberação fica com qualquer
      // coordenador — melhor do que uma suspensão que ninguém libera.
      suspensoSetor: autor.setor || null,
      suspensoOcorrenciaId: ocorrenciaNumero,
    },
  });

  // Não derruba a sessão: a conta suspensa segue com acesso de leitura
  // (histórico, notificações, perfil). O app recebe o aviso e atualiza o
  // alerta do topo na hora, sem precisar sair e entrar de novo.
  avisarAppSobreConta(atualizado);

  const coordenadoresAvisados = await avisarCoordenadores({
    setor: autor.setor,
    cidadao,
    autor,
    motivo,
    ocorrenciaNumero,
  });

  await registrarLog({
    acao: ACOES.USUARIO_SUSPENSO,
    descricao:
      `${autor.nome} suspendeu o usuário ${cidadao.nome}` +
      (ocorrenciaNumero ? ` a partir da ocorrência ${formatarCodigo(ocorrenciaNumero)}` : '') +
      `. Motivo: ${motivo}`,
    operador: autor,
    ocorrenciaId: ocorrenciaNumero,
  });

  return { cidadao: atualizado, coordenadoresAvisados };
}

/**
 * Um coordenador só libera suspensões aplicadas por gente do setor dele.
 * Retorna null quando pode liberar, ou a mensagem do impedimento.
 */
function impedimentoParaLiberar(cidadao, coordenador) {
  if (!cidadao.suspensoSetor) return null; // suspensão antiga, sem setor registrado
  if (cidadao.suspensoSetor === coordenador.setor) return null;
  return (
    `Esta suspensão foi aplicada pelo setor ${cidadao.suspensoSetor}. ` +
    'Só a coordenação desse setor pode liberar.'
  );
}

/** Avisa quem aplicou a suspensão de que a coordenação a liberou (e por
 *  quê). Sem isso o operador continuaria achando que a conta segue
 *  suspensa e poderia suspender de novo pelo mesmo caso. */
async function avisarLiberacao({ cidadao, coordenador, motivo }) {
  if (!cidadao.suspensoPorId || cidadao.suspensoPorId === coordenador.id) return;

  const titulo = 'Suspensão liberada pela coordenação';
  const texto = `${coordenador.nome} liberou a suspensão de ${cidadao.nome}. Motivo: ${motivo}`;

  const notificacao = await prisma.notificacao.create({
    data: {
      tipo: 'usuario_liberado',
      titulo,
      texto,
      operadorId: cidadao.suspensoPorId,
      ocorrenciaId: cidadao.suspensoOcorrenciaId || null,
    },
  });
  socket.emitirParaOperador(cidadao.suspensoPorId, 'notification', {
    id: String(notificacao.id),
    titulo,
    texto,
    ocorrenciaId: cidadao.suspensoOcorrenciaId ? formatarCodigo(cidadao.suspensoOcorrenciaId) : null,
  });
}

/** Manda ao app a situação atual da conta (suspensa ou liberada), para
 *  a tela se ajustar em tempo real: mostrar/esconder o alerta do topo e
 *  liberar de volta o botão de solicitar atendimento. */
function avisarAppSobreConta(cidadao) {
  socket.emitirParaCidadao(cidadao.id, 'account_updated', {
    usuarioId: cidadao.id,
    ...dadosSuspensao(cidadao),
  });
}

module.exports = {
  suspenderCidadao,
  impedimentoParaLiberar,
  avisarLiberacao,
  avisarAppSobreConta,
};
