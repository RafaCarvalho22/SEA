/* =========================================================
   socket.js
   Camada de tempo real do backend. Inicializa o Socket.IO em cima do
   mesmo servidor HTTP do Express e expõe helpers para os controllers
   avisarem SÓ os operadores certos — não mais um broadcast pra todo
   mundo — sem precisar conhecer detalhes de transporte.

   Salas usadas:
     operador:<id>   — este operador especificamente (sempre, ao logar)
     setor:<setor>   — todo operador desse setor
     sem-setor       — operadores sem setor definido (contas antigas /
                       supervisão), que continuam enxergando tudo, do
                       mesmo jeito que já funciona nas rotas REST
                       (ver verificarAcessoSetor em ocorrencias.controller.js)

   Eventos emitidos (mesmos nomes esperados pelo frontend em
   frontend/js/websocket.js):
     new_message, new_occurrence, occurrence_updated,
     occurrence_finished, operator_assigned, notification
   ========================================================= */

const { Server } = require('socket.io');
const { verificarToken } = require('./jwt');
const prisma = require('./prisma');
const { formatarCodigo } = require('../utils/codigoOcorrencia');

let io = null;

function inicializar(servidorHttp) {
  // Sem CORS_ORIGIN, nenhuma origem externa é liberada (antes era '*').
  const origensPermitidas = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);

  io = new Server(servidorHttp, {
    cors: { origin: origensPermitidas },
  });

  // Aceita tanto o token do OPERADOR (payload { operadorId }, ver
  // src/lib/jwt.js + auth do painel) quanto o do CIDADÃO logado no app
  // mobile (payload { cidadaoId }, ver src/middlewares/autenticarCidadao.js).
  // Antes disso, só operadores conseguiam autenticar aqui — o app mobile
  // nunca estabelecia conexão de socket nenhuma (falhava sempre com
  // "Token inválido ou expirado"), então o cidadão só via mensagens
  // novas quando o app fazia polling da API REST (a cada ~20s, ver
  // RealtimeService._iniciarPolling no projeto Flutter), nunca na hora.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Token de autenticação ausente.'));

      const payload = verificarToken(token);

      if (payload.cidadaoId) {
        const cidadao = await prisma.cidadao.findUnique({ where: { id: payload.cidadaoId } });
        if (!cidadao || cidadao.removidoEm) return next(new Error('Usuário não encontrado para este token.'));
        // Suspenso continua conectando: ele ainda vê o histórico e as
        // notificações, e recusar aqui só faria o app tentar reconectar
        // em laço. As ações de escrita já são barradas na API.
        socket.cidadaoSuspenso = cidadao.suspenso;
        socket.cidadao = cidadao;
        return next();
      }

      if (!Number.isInteger(payload.operadorId)) return next(new Error('Token inválido ou expirado.'));
      const operador = await prisma.operador.findUnique({ where: { id: payload.operadorId } });
      if (!operador || operador.removidoEm) return next(new Error('Operador não encontrado para este token.'));
      socket.operador = operador;
      next();
    } catch (erro) {
      next(new Error('Token inválido ou expirado.'));
    }
  });

  io.on('connection', (socket) => {
    // Conexão do app mobile (cidadão): só entra na própria sala pessoal,
    // usada para receber mensagens do chat e (futuramente) outros
    // eventos da própria ocorrência — ver emitirParaCidadao abaixo.
    if (socket.cidadao) {
      socket.join(`cidadao:${socket.cidadao.id}`);
      console.log(`[socket] cidadão ${socket.cidadao.nome} conectado (${socket.id})`);
      socket.on('disconnect', () => {
        console.log(`[socket] cidadão ${socket.cidadao.nome} desconectado (${socket.id})`);
      });
      return;
    }

    const operador = socket.operador;
    socket.join(`operador:${operador.id}`);
    socket.join(operador.setor ? `setor:${operador.setor}` : 'sem-setor');

    console.log(`[socket] operador ${operador.nome} conectado (${socket.id}, setor: ${operador.setor || 'todos'})`);

    // O frontend avisa qual ocorrência está com o chat aberto na tela
    // agora (ver ocorrencia.js), pra emitirParaResponsaveis(..., {
    // excetoChatAberto: true }) não mandar toast de "nova mensagem" de
    // uma conversa que o operador já está vendo ao vivo.
    socket.on('entrar_chat', (ocorrenciaId) => {
      if (typeof ocorrenciaId === 'string' && ocorrenciaId) socket.join(`chat:${ocorrenciaId}`);
    });
    socket.on('sair_chat', (ocorrenciaId) => {
      if (typeof ocorrenciaId === 'string' && ocorrenciaId) socket.leave(`chat:${ocorrenciaId}`);
    });

    socket.on('disconnect', () => {
      console.log(`[socket] operador ${operador.nome} desconectado (${socket.id})`);
    });
  });

  return io;
}

function avisar(evento) {
  console.warn(`[socket] tentativa de emitir "${evento}" antes da inicialização do Socket.IO`);
}

/** Emite para um conjunto explícito de salas (sem duplicar entrega pra
 *  quem estiver em mais de uma), podendo excluir salas específicas (ex.:
 *  quem já está com o chat daquela ocorrência aberto). Uso interno —
 *  prefira os helpers abaixo. */
function emitirParaSalas(salas, evento, dados, exceto = []) {
  if (!io) return avisar(evento);
  const unicas = [...new Set(salas)].filter(Boolean);
  if (unicas.length === 0) return;

  let alvo = io.to(unicas);
  const excecoes = [...new Set(exceto)].filter(Boolean);
  if (excecoes.length) alvo = alvo.except(excecoes);
  alvo.emit(evento, dados);
}

/** Todo operador de um setor (+ operadores sem setor, que veem tudo). */
function emitirParaSetor(setor, evento, dados) {
  emitirParaSalas([setor ? `setor:${setor}` : null, 'sem-setor'], evento, dados);
}

/** Todo operador de uma lista de setores (ex.: setor principal + setores
 *  adicionais já chamados numa ocorrência) — usado quando o evento diz
 *  respeito a todos os setores atualmente envolvidos nela. */
function emitirParaSetores(setores, evento, dados) {
  const salas = (setores || []).filter(Boolean).map((s) => `setor:${s}`);
  emitirParaSalas([...salas, 'sem-setor'], evento, dados);
}

/** Um único operador específico. */
function emitirParaOperador(operadorId, evento, dados) {
  if (!operadorId) return;
  emitirParaSalas([`operador:${operadorId}`], evento, dados);
}

/** Só quem de fato assumiu a ocorrência (setor principal e/ou algum
 *  setor adicional) — mais restrito que emitirParaSetores: usado pra
 *  mensagens de chat, que não devem notificar o setor inteiro, só quem
 *  está atendendo. Operadores sem setor continuam vendo tudo.
 *
 *  Passe { excetoChatAberto: true } para não avisar quem já está com o
 *  chat desta ocorrência aberto na tela (ver entrar_chat/sair_chat
 *  acima) — útil pro toast de "nova mensagem", mas NÃO use isso pro
 *  evento new_message em si, que precisa chegar em todo mundo pra
 *  atualizar a conversa ao vivo, inclusive em quem está vendo a tela. */
/** Mensagem nova de uma ocorrência, para o painel.
 *
 *  Vai além dos operadores atribuídos: alcança também os SETORES
 *  envolvidos e a sala de quem está com o chat aberto na tela. Sem
 *  isso, a mensagem do cidadão não aparecia em tempo real enquanto
 *  ninguém tivesse assumido o chamado (ocorrência "Aguardando") nem
 *  para quem abriu a conversa sem ser o responsável — só depois de
 *  recarregar a página, quando o histórico vem pela API. */
function emitirMensagemDoChat(ocorrencia, dados) {
  const idsOperadores = [
    ocorrencia.operadorId,
    ...(ocorrencia.setoresAdicionais || []).map((s) => s.operadorId),
  ].filter(Boolean);

  const setores = [
    ocorrencia.tipo,
    ...(ocorrencia.setoresAdicionais || []).map((s) => s.setor),
  ].filter(Boolean);

  emitirParaSalas(
    [
      ...idsOperadores.map((id) => `operador:${id}`),
      ...setores.map((setor) => `setor:${setor}`),
      `chat:${formatarCodigo(ocorrencia.numero)}`,
      'sem-setor',
    ],
    'new_message',
    dados
  );
}

function emitirParaResponsaveis(ocorrencia, evento, dados, opcoes = {}) {
  const ids = [ocorrencia.operadorId, ...(ocorrencia.setoresAdicionais || []).map((s) => s.operadorId)].filter(Boolean);
  const salas = ids.map((id) => `operador:${id}`);
  const exceto = opcoes.excetoChatAberto ? [`chat:${formatarCodigo(ocorrencia.numero)}`] : [];
  emitirParaSalas([...salas, 'sem-setor'], evento, dados, exceto);
}

/** Um único cidadão específico — usado para levar ao app mobile, em
 *  tempo real, eventos da própria ocorrência dele (hoje: novas
 *  mensagens do chat; ver enviarMensagem/enviarImagem em
 *  ocorrencias.controller.js). */
function emitirParaCidadao(cidadaoId, evento, dados) {
  if (!cidadaoId) return;
  emitirParaSalas([`cidadao:${cidadaoId}`], evento, dados);
}

/** Broadcast global de verdade — usar só para eventos que não carregam
 *  nada sensível a um setor específico. Evite para novos usos; prefira
 *  os helpers acima. */
function emitir(evento, dados) {
  if (!io) return avisar(evento);
  io.emit(evento, dados);
}

/** Derruba as conexões abertas de uma conta (removida, suspensa ou que
 *  mudou de setor). Sem isso, quem já estava conectado continuaria
 *  recebendo eventos até fechar a aba/o app. O cliente reconecta
 *  sozinho e, no caso de mudança de setor, entra nas salas novas. */
function desconectarConta({ operadorId, cidadaoId }) {
  if (!io) return;
  if (operadorId) io.in(`operador:${operadorId}`).disconnectSockets(true);
  if (cidadaoId) io.in(`cidadao:${cidadaoId}`).disconnectSockets(true);
}

module.exports = {
  emitirMensagemDoChat,
  desconectarConta,
  inicializar,
  emitir,
  emitirParaSetor,
  emitirParaSetores,
  emitirParaOperador,
  emitirParaResponsaveis,
  emitirParaCidadao,
};
