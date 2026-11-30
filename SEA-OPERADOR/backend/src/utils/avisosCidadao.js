/* =========================================================
   avisosCidadao.js
   Regras de "como uma ocorrência com vários setores aparece para o
   CIDADÃO" no app mobile, e os avisos em tempo real correspondentes.

   O ponto central: o painel do operador trabalha com um status
   RELATIVO a cada setor (ver formatarOcorrencia.js) — cada setor
   enxerga só o andamento do próprio atendimento. Já o cidadão tem uma
   conversa só, com todos os setores dentro dela. Então, para ele:

     - o atendimento só termina quando TODOS os setores envolvidos
       (principal + adicionais) tiverem encerrado. Enquanto um setor
       ainda estiver atendendo, o chat continua aberto, mesmo que o
       setor de origem já tenha finalizado a parte dele;
     - quando um setor encerra sozinho, isso vira só um aviso dentro da
       conversa ("Bombeiros finalizou o atendimento"), não o fim do chat.
   ========================================================= */

const prisma = require('../lib/prisma');
const { criarMensagemDoChat } = require('../lib/mensagemChat');
const socket = require('../lib/socket');
const { formatarCodigo } = require('./codigoOcorrencia');
const { statusParaCodigo, tipoParaCodigo } = require('./tiposEmergencia');

const STATUS_ENCERRADOS = ['Finalizada', 'Cancelada'];

/** Todos os setores envolvidos (principal + adicionais), já no formato
 *  { setor, status, operadorNome } — usado tanto para calcular o status
 *  efetivo quanto para o app saber quem ainda está atendendo. */
function setoresDaOcorrencia(ocorrencia) {
  return [
    {
      setor: ocorrencia.tipo,
      principal: true,
      status: ocorrencia.status,
      operadorNome: ocorrencia.operador?.nome || null,
    },
    ...(ocorrencia.setoresAdicionais || []).map((s) => ({
      setor: s.setor,
      principal: false,
      status: s.status,
      operadorNome: s.operador?.nome || null,
    })),
  ];
}

/** True quando não sobrou nenhum setor atendendo — aí sim o atendimento
 *  acabou de verdade para o cidadão. */
function todosSetoresEncerrados(ocorrencia) {
  return setoresDaOcorrencia(ocorrencia).every((s) => STATUS_ENCERRADOS.includes(s.status));
}

/** Status da ocorrência na perspectiva do CIDADÃO (código do app):
 *   - algum setor ainda atendendo  -> EM_ATENDIMENTO
 *   - nenhum atendendo, algum aguardando -> AGUARDANDO
 *   - todos encerrados -> FINALIZADA (ou CANCELADA, se ninguém chegou a atender) */
function statusEfetivoParaApp(ocorrencia) {
  const setores = setoresDaOcorrencia(ocorrencia);

  if (setores.some((s) => s.status === 'Em atendimento')) return 'EM_ATENDIMENTO';
  if (setores.some((s) => s.status === 'Aguardando')) return 'AGUARDANDO';

  // Todos encerrados: se ao menos um setor chegou a finalizar de fato,
  // o atendimento conta como finalizado; só é "cancelada" quando todo
  // mundo cancelou.
  const algumFinalizou = setores.some((s) => s.status === 'Finalizada');
  return algumFinalizou ? 'FINALIZADA' : statusParaCodigo('Cancelada');
}

/** Nome do operador a mostrar no topo do chat do cidadão: prioriza quem
 *  ainda está atendendo agora; se ninguém estiver, o último que atendeu. */
function operadorVisivelParaApp(ocorrencia) {
  const setores = setoresDaOcorrencia(ocorrencia);
  const ativo = setores.find((s) => s.status === 'Em atendimento' && s.operadorNome);
  if (ativo) return ativo.operadorNome;
  const qualquer = setores.find((s) => s.operadorNome);
  return qualquer ? qualquer.operadorNome : null;
}

// ---------------------------------------------------------------------
// Avisos em tempo real para o app do cidadão
// ---------------------------------------------------------------------

/** Grava um aviso do sistema como MENSAGEM do chat (autor "sistema") e o
 *  entrega em tempo real ao cidadão e aos operadores envolvidos.
 *
 *  Por que gravar em vez de só emitir o evento: o app substitui a lista
 *  de mensagens pelo histórico do servidor toda vez que (re)carrega a
 *  conversa (ver MessageService.carregarHistorico no Flutter). Um aviso
 *  que existisse apenas como evento de socket apareceria por alguns
 *  instantes e sumiria ao abrir/ressincronizar o chat — que é
 *  exatamente o que acontecia com "setor adicionado"/"operador
 *  assumiu". Persistido, ele vira parte permanente da conversa, e o
 *  operador também passa a ver o mesmo histórico no painel. */
async function registrarMensagemSistema(ocorrencia, texto) {
  const mensagem = await criarMensagemDoChat({
    ocorrenciaNumero: ocorrencia.numero,
    autor: 'sistema',
    texto,
    lida: true,
    // Os avisos do sistema são escritos em português no código.
    idiomaAutor: 'pt-BR',
  });

  // Para o app do cidadão (formato de lib/models/mensagem.dart).
  socket.emitirParaCidadao(ocorrencia.cidadaoId, 'new_message', {
    ocorrenciaId: ocorrencia.numero,
    mensagem: {
      id: String(mensagem.id),
      ocorrenciaId: ocorrencia.numero,
      autor: 'sistema',
      nomeAutor: null,
      setorAutor: null,
      texto,
      idiomaOriginal: mensagem.idiomaOriginal,
      traducoes: mensagem.traducoes || null,
      imagemUrl: null,
      horario: mensagem.horario.toISOString(),
      status: 'enviada',
    },
  });

  // Para o painel do operador (formato de utils/formatarOcorrencia.js).
  socket.emitirMensagemDoChat(ocorrencia, {
    ocorrenciaId: formatarCodigo(ocorrencia.numero),
    mensagem: {
      id: String(mensagem.id),
      autor: 'sistema',
      texto,
      imagemUrl: null,
      horario: mensagem.horario.toISOString(),
      lida: true,
      operadorId: null,
      operadorNome: null,
    },
  });

  return mensagem;
}

/** Um setor novo foi chamado para a mesma ocorrência. */
async function avisarSetorAdicionado(ocorrencia, setor) {
  await registrarMensagemSistema(ocorrencia, `${setor} foi adicionado ao atendimento desta ocorrência.`);
  socket.emitirParaCidadao(ocorrencia.cidadaoId, 'sector_added', {
    ocorrenciaId: ocorrencia.numero,
    // `tipo` vai no código que o app entende (ex.: "MEDICA"); o nome por
    // extenso vai à parte, para logs/telas que queiram exibi-lo cru.
    tipo: tipoParaCodigo(setor),
    setor: tipoParaCodigo(setor),
    setorNome: setor,
  });
}

/** Um operador (de qualquer setor) assumiu o atendimento. */
async function avisarOperadorAssumiu(ocorrencia, { operadorNome, setor }) {
  const quem = operadorNome || 'Um operador';
  await registrarMensagemSistema(ocorrencia, `${quem} (${setor}) assumiu o atendimento.`);
  socket.emitirParaCidadao(ocorrencia.cidadaoId, 'operator_assigned', {
    ocorrenciaId: ocorrencia.numero,
    operadorNome: operadorNome || null,
    tipo: tipoParaCodigo(setor),
    setor: tipoParaCodigo(setor),
    setorNome: setor,
  });
}

/** O atendimento passou para outro operador (mesmo setor) ou para
 *  outro setor. O chat do cidadão continua o mesmo — só muda quem
 *  responde, e é isso que o aviso diz. */
async function avisarTransferencia(ocorrencia, { operadorNome, setor }) {
  // Na transferência de SETOR a ocorrência volta para a fila sem
  // operador definido — falar em "outro operador" ali seria impreciso.
  await registrarMensagemSistema(
    ocorrencia,
    operadorNome
      ? `Seu atendimento foi transferido. ${operadorNome} (${setor}) passou a cuidar da sua ocorrência.`
      : `Seu atendimento foi transferido para o setor ${setor}. Aguarde um operador assumir.`
  );

  socket.emitirParaCidadao(ocorrencia.cidadaoId, 'occurrence_transferred', {
    ocorrenciaId: ocorrencia.numero,
    operadorNome: operadorNome || null,
    tipo: tipoParaCodigo(setor),
    setor: tipoParaCodigo(setor),
    setorNome: setor,
  });
}

/** Um setor encerrou a parte dele.
 *
 *  Manda SEMPRE `sector_finished` (vira um aviso dentro da conversa) e,
 *  só quando não sobrou mais nenhum setor atendendo, também manda
 *  `occurrence_finished` — que é o evento que de fato fecha o chat do
 *  lado do app. Sem essa distinção, o primeiro setor a finalizar
 *  encerrava a conversa do cidadão enquanto os outros ainda estavam
 *  atendendo. */
async function avisarSetorEncerrado(ocorrenciaAtualizada, { setor, operadorNome, cancelado = false }) {
  const encerrouTudo = todosSetoresEncerrados(ocorrenciaAtualizada);

  const acao = cancelado ? 'cancelou' : 'finalizou';
  const porQuem = operadorNome ? ` (${operadorNome})` : '';
  await registrarMensagemSistema(
    ocorrenciaAtualizada,
    encerrouTudo
      ? `${setor}${porQuem} ${acao} o atendimento. Esta ocorrência foi encerrada.`
      : `${setor}${porQuem} ${acao} o atendimento. Os demais serviços continuam atendendo sua ocorrência.`
  );

  socket.emitirParaCidadao(ocorrenciaAtualizada.cidadaoId, 'sector_finished', {
    ocorrenciaId: ocorrenciaAtualizada.numero,
    tipo: tipoParaCodigo(setor),
    setor: tipoParaCodigo(setor),
    setorNome: setor,
    operadorNome: operadorNome || null,
    cancelado,
    // Deixa explícito pro app se ainda há alguém atendendo, pra ele não
    // precisar deduzir isso só pelo status.
    atendimentoEncerrado: encerrouTudo,
    status: statusEfetivoParaApp(ocorrenciaAtualizada),
  });

  if (encerrouTudo) {
    socket.emitirParaCidadao(ocorrenciaAtualizada.cidadaoId, 'occurrence_finished', {
      ocorrenciaId: ocorrenciaAtualizada.numero,
      operadorNome: operadorNome || null,
      status: statusEfetivoParaApp(ocorrenciaAtualizada),
    });
  }
  // Quando ainda há setor atendendo não mandamos `occurrence_updated`:
  // o app já rebusca a ocorrência ao tratar `sector_finished`, e o
  // evento extra só geraria uma segunda notificação para a mesma ação.
}

module.exports = {
  STATUS_ENCERRADOS,
  setoresDaOcorrencia,
  todosSetoresEncerrados,
  statusEfetivoParaApp,
  operadorVisivelParaApp,
  avisarSetorAdicionado,
  avisarOperadorAssumiu,
  avisarTransferencia,
  avisarSetorEncerrado,
};
