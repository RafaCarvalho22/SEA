/* =========================================================
   websocket.js
   Camada de tempo real do painel — conecta ao Socket.IO do backend
   (Express + Prisma + PostgreSQL) e repassa os eventos para o
   restante do app (dashboard.js, ocorrencia.js, notificacoes.js) via
   SeaSocket.on(...).

   Eventos suportados (recebidos):
     new_message          — nova mensagem em uma ocorrência
     new_occurrence        — nova ocorrência criada
     occurrence_updated    — ocorrência alterada (status, operador, etc)
     occurrence_finished   — ocorrência finalizada
     operator_assigned     — operador assumiu uma ocorrência
     notification           — notificação genérica para o operador

   Eventos enviados:
     entrar_chat / sair_chat — avisa o backend que o operador está (ou
     parou de estar) vendo o chat de uma ocorrência, pra ele não mandar
     toast de "nova mensagem" de uma conversa que já está na tela
     (ver ocorrencia.js).
   ========================================================= */

const SeaSocket = (function () {
  const barramento = new EventTarget();

  function on(evento, callback) {
    barramento.addEventListener(evento, (e) => callback(e.detail));
  }

  function emitirLocal(evento, dados) {
    barramento.dispatchEvent(new CustomEvent(evento, { detail: dados }));
  }

  // Usa o mesmo host/porta configurado em api.js (API_URL), removendo o sufixo "/api".
  // Com API_URL relativo ('/api'), isto vira '' e o Socket.IO conecta na
  // própria origem — que é o que queremos em produção.
  const socketUrl = typeof API_URL !== 'undefined' ? API_URL.replace(/\/api\/?$/, '') : 'http://localhost:3000';

  // O backend usa esse mesmo token pra saber quem é o operador e
  // colocá-lo nas salas certas (por setor / por ele mesmo) — sem isso
  // a conexão é recusada (ver backend/src/lib/socket.js).
  const socket = io(socketUrl, {
    auth: { token: localStorage.getItem('sea_token') },
  });

  ['new_message', 'new_occurrence', 'occurrence_updated', 'occurrence_finished', 'operator_assigned', 'notification']
    .forEach((evento) => socket.on(evento, (dados) => emitirLocal(evento, dados)));

  // Token ausente/expirado — não tem como o backend saber o setor do
  // operador pra colocá-lo nas salas certas, então ele recusa a conexão
  // em vez de cair de volta pra um broadcast sem filtro nenhum.
  socket.on('connect_error', (erro) => {
    console.warn('[socket] falha ao conectar:', erro.message);
  });

  // Avisa o backend qual ocorrência está com o chat aberto na tela agora,
  // pra ele não mandar toast de "nova mensagem" pra quem já está vendo a
  // conversa em tempo real (ver ocorrencia.js e backend/src/lib/socket.js).
  // Reenvia ao reconectar (ex.: depois de perder rede) pra não ficar sem
  // sala registrada.
  let chatAbertoAtual = null;
  socket.on('connect', () => {
    if (chatAbertoAtual) socket.emit('entrar_chat', chatAbertoAtual);
  });

  function entrarNoChat(ocorrenciaId) {
    chatAbertoAtual = ocorrenciaId;
    socket.emit('entrar_chat', ocorrenciaId);
  }

  function sairDoChat(ocorrenciaId) {
    if (chatAbertoAtual === ocorrenciaId) chatAbertoAtual = null;
    socket.emit('sair_chat', ocorrenciaId);
  }

  return { on, entrarNoChat, sairDoChat };
})();
