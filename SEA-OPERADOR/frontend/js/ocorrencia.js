/* =========================================================
   ocorrencia.js
   Tela de atendimento: carrega a ocorrência pela URL (?id=OC-0001),
   renderiza informações/localização/imagens/chat/setores envolvidos e
   trata as ações de assumir, finalizar, cancelar, transferir e chamar
   outro setor em paralelo.

   IMPORTANTE sobre os listeners dos modais: os botões dentro de
   <template id="templateOcorrencia"> são recriados a cada chamada de
   renderizarPagina(), então é seguro reatar os listeners deles a cada
   render. Já os modais (#modalFinalizar, #modalCancelar etc.) ficam
   FORA do template — são elementos fixos da página — então os
   listeners deles são configurados UMA ÚNICA VEZ, em
   configurarModaisEstaticos(), para não acumular (e disparar a mesma
   ação várias vezes) toda vez que a tela é atualizada.
   ========================================================= */

protegerPagina();

const idOcorrencia = new URLSearchParams(window.location.search).get('id');
let ocorrenciaAtual = null;
let meuOperador = null;

document.addEventListener('DOMContentLoaded', async () => {
  inicializarNotificacoes();
  configurarMenuMobile();
  configurarLogout();
  meuOperador = await preencherOperadorNaTopbar();

  if (!idOcorrencia) {
    document.getElementById('paginaOcorrencia').innerHTML = '<p>Nenhuma ocorrência selecionada.</p>';
    return;
  }

  configurarModaisEstaticos();
  configurarListenersGlobais();
  await carregarOcorrencia();

  // Avisa o backend que esta ocorrência está com o chat aberto na tela,
  // pra ele não mandar toast de "nova mensagem" de uma conversa que já
  // está sendo vista aqui (ver websocket.js e backend/src/lib/socket.js).
  // Sai da sala ao trocar de página/fechar a aba.
  SeaSocket.entrarNoChat(idOcorrencia);
  window.addEventListener('pagehide', () => SeaSocket.sairDoChat(idOcorrencia));

  // Atualiza o chat em tempo real quando chega mensagem nova desta ocorrência.
  // Compara só os dígitos: a URL pode trazer "OC-0001", "oc-1" ou "1", e
  // uma diferença de formatação faria a mensagem ser descartada em
  // silêncio — a tela só atualizaria no F5.
  SeaSocket.on('new_message', (dados) => {
    if (mesmaOcorrencia(dados.ocorrenciaId, idOcorrencia)) carregarOcorrencia(true);
  });

  // Se outro setor mexer nesta ocorrência (ex.: alguém do setor que eu
  // chamei acabou de assumir, ou outro setor finalizou a parte dele),
  // atualiza a tela sem precisar de F5.
  SeaSocket.on('occurrence_updated', (dados) => {
    if (mesmaOcorrencia(dados.id || dados.ocorrenciaId, idOcorrencia)) carregarOcorrencia();
  });
});

/** Dois identificadores de ocorrência apontam para o mesmo chamado?
 *  Ignora prefixo e zeros à esquerda ("OC-0001" == "oc-1" == 1). */
function mesmaOcorrencia(a, b) {
  const numero = (v) => {
    const digitos = String(v ?? '').replace(/\D/g, '');
    return digitos === '' ? null : parseInt(digitos, 10);
  };
  const x = numero(a);
  return x !== null && x === numero(b);
}

async function preencherOperadorNaTopbar() {
  const operador = await Api.buscarOperadorAtual();
  if (!operador) return null;
  document.getElementById('nomeOperadorTopo').textContent = operador.nome;
  document.getElementById('avatarOperador').textContent = iniciais(operador.nome);
  return operador;
}

function iniciais(nomeCompleto) {
  const partes = nomeCompleto.trim().split(' ');
  return ((partes[0]?.[0] || '') + (partes[partes.length - 1]?.[0] || '')).toUpperCase();
}

async function carregarOcorrencia(somenteAtualizarChat = false) {
  try {
    ocorrenciaAtual = await Api.buscarOcorrencia(idOcorrencia);
  } catch (erro) {
    document.getElementById('paginaOcorrencia').innerHTML = `<p>${erro.message}</p>`;
    return;
  }

  if (somenteAtualizarChat && document.getElementById('chatMensagens')) {
    renderizarMensagens(ocorrenciaAtual.mensagens);
    return;
  }

  renderizarPagina(ocorrenciaAtual);
}

function renderizarPagina(o) {
  const pagina = document.getElementById('paginaOcorrencia');
  const template = document.getElementById('templateOcorrencia');
  pagina.innerHTML = '';
  pagina.appendChild(template.content.cloneNode(true));

  document.title = `SEA — ${o.id} — Atendimento`;
  document.querySelector('.topbar__titulo').textContent = `Atendimento — ${o.id}`;

  campo('id').textContent = o.id;
  campo('tipo').textContent = o.tipo;
  campo('badgePrioridade').outerHTML = badgePrioridade(o.prioridade);
  campo('badgeStatus').outerHTML = badgeStatus(o.status);

  campo('dataHora').textContent = formatarDataHora(o.criadoEm);
  campo('cidadaoNome').textContent = o.cidadao.nome;
  campo('cidadaoTelefone').textContent = o.cidadao.telefone || 'Não informado';
  campo('operadorNome').textContent = o.operadorNome || 'Aguardando atendimento';
  campo('descricao').textContent = o.descricao;

  campo('endereco').textContent = o.localizacao.endereco;
  campo('lat').textContent = o.localizacao.lat.toFixed(4);
  campo('lng').textContent = o.localizacao.lng.toFixed(4);
  renderizarMapa(o.localizacao);

  renderizarImagens(o.imagens);
  renderizarSetores(o);
  renderizarResolucao(o);

  campo('cidadaoNomeChat').textContent = o.cidadao.nome;
  const avatarChat = campo('avatarCidadao');
  avatarChat.innerHTML = o.cidadao.fotoUrl
    ? `<img src="${ARQUIVOS_URL}${o.cidadao.fotoUrl}" alt="Foto de ${escaparHtml(o.cidadao.nome)}">`
    : iniciais(o.cidadao.nome);

  document.getElementById('btnDadosMedicosInfo').addEventListener('click', () => abrirModalDadosMedicos(o));
  document.getElementById('btnDadosMedicosChat').addEventListener('click', () => abrirModalDadosMedicos(o));

  renderizarMensagens(o.mensagens);
  configurarAcoesOcorrencia(o);
  configurarChat(o);
}

function campo(nome) {
  return document.querySelector(`[data-campo="${nome}"]`);
}

function renderizarImagens(imagens) {
  const container = campo('imagens');
  if (!imagens || imagens.length === 0) {
    container.innerHTML = '<p class="sem-imagens">Nenhum arquivo foi enviado nesta ocorrência.</p>';
    return;
  }
  container.innerHTML = imagens.map((url) => `<img src="${url}" alt="Imagem enviada pelo cidadão" data-imagem="${url}">`).join('');
}

// Um único listener, no documento, cuida do clique em QUALQUER imagem
// clicável (galeria de arquivos da ocorrência ou imagens enviadas no
// chat) — não precisa ser reatado a cada vez que essas listas são
// re-renderizadas (ver configurarListenersGlobais, chamado uma única vez).
function configurarListenersGlobais() {
  document.addEventListener('click', (e) => {
    const img = e.target.closest('[data-imagem]');
    if (img) {
      document.getElementById('imagemAmpliada').src = img.dataset.imagem;
      document.getElementById('modalImagem').classList.remove('oculto');
      return;
    }

    // Fecha o seletor de emoji ao clicar fora dele.
    const picker = document.getElementById('emojiPicker');
    if (picker && !picker.classList.contains('oculto') && !picker.contains(e.target) && e.target.id !== 'btnEmoji') {
      picker.classList.add('oculto');
    }
  });
}

// Paleta de cores estável por operador (mesma pessoa sempre com a mesma
// cor no chat), calculada a partir do id — não depende de nenhuma
// configuração, só do operadorId que já vem em cada mensagem.
const PALETA_CORES_OPERADOR = ['#f9d67a', '#7ee8c1', '#ffb199', '#c9b6ff', '#7ecbff', '#ff9ecb'];
function corDoOperador(operadorId) {
  const indice = Math.abs(Number(operadorId) || 0) % PALETA_CORES_OPERADOR.length;
  return PALETA_CORES_OPERADOR[indice];
}

function renderizarMensagens(mensagens) {
  const container = document.getElementById('chatMensagens');
  const nomeCidadao = ocorrenciaAtual.cidadao?.nome || 'Cidadão';
  const fotoCidadao = ocorrenciaAtual.cidadao?.fotoUrl;
  const avatarCidadao = fotoCidadao
    ? `<img src="${ARQUIVOS_URL}${fotoCidadao}" alt="Foto de ${escaparHtml(nomeCidadao)}">`
    : iniciais(nomeCidadao);

  container.innerHTML = mensagens.map((m) => {
    // Aviso do sistema ("SAMU foi adicionado...", "Ana assumiu...") —
    // não é de ninguém em particular, então vai centralizado na
    // conversa, igual ao que o cidadão vê no app.
    if (m.autor === 'sistema') {
      return `<div class="mensagem-sistema">${escaparHtml(m.texto || '')}</div>`;
    }

    // Mensagem de outro operador (não eu) — ex.: alguém do setor que foi
    // chamado pra ajudar nesta ocorrência também respondendo no chat.
    // Mostra o nome dele acima do balão, como num chat em grupo, pra dar
    // pra saber quem escreveu o quê quando mais de um setor participa.
    const deColega = m.autor === 'operador' && m.operadorId && m.operadorId !== meuOperador?.id;
    const corColega = deColega ? corDoOperador(m.operadorId) : null;

    const conteudo = `
      ${deColega ? `<div class="mensagem__autor" style="color:${corColega}">${escaparHtml(m.operadorNome || 'Operador')}</div>` : ''}
      ${m.imagemUrl ? `<img class="mensagem__imagem" src="${ARQUIVOS_URL}${m.imagemUrl}" alt="Imagem enviada" data-imagem="${ARQUIVOS_URL}${m.imagemUrl}">` : ''}
      ${m.texto ? `<div>${escaparHtml(m.texto)}</div>` : ''}
      ${m.traduzida ? marcaDeTraducao(m) : ''}
      <div class="mensagem__meta">
        <span>${new Date(m.horario).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
        ${m.autor === 'operador' ? `<span>${m.lida ? '✓✓' : '✓'}</span>` : ''}
      </div>`;

    // Mensagem do cidadão ganha a foto de perfil dele (ou as iniciais,
    // se ele não tiver cadastrado uma) ao lado do balão, pro operador
    // saber com quem está falando.
    if (m.autor === 'cidadao') {
      return `
        <div class="mensagem-linha">
          <div class="mensagem-avatar" title="${escaparHtml(nomeCidadao)}">${avatarCidadao}</div>
          <div class="mensagem mensagem--cidadao">${conteudo}</div>
        </div>`;
    }

    const estiloColega = deColega ? ` style="border-left:3px solid ${corColega}"` : '';
    return `<div class="mensagem mensagem--operador${deColega ? ' mensagem--colega' : ''}"${estiloColega}>${conteudo}</div>`;
  }).join('');
  container.querySelectorAll('.mensagem__traducao-botao').forEach((botao) => {
    botao.addEventListener('click', () => {
      const bloco = botao.parentElement;
      const jaAberto = bloco.querySelector('.mensagem__original');
      if (jaAberto) {
        jaAberto.remove();
        botao.textContent = '🌐 Traduzido — ver original';
        return;
      }
      const original = document.createElement('div');
      original.className = 'mensagem__original';
      original.textContent = botao.dataset.original;
      bloco.appendChild(original);
      botao.textContent = '🌐 Traduzido — ocultar original';
    });
  });

  container.scrollTop = container.scrollHeight;

  if (['Finalizada', 'Cancelada'].includes(ocorrenciaAtual.status)) {
    container.classList.add('somente-consulta');
  }
}

/** Selo "traduzido" com o texto original escondido atrás de um clique.
 *  Deixar o original acessível não é detalhe: tradução automática erra,
 *  e numa emergência o operador precisa poder conferir exatamente o que
 *  o cidadão escreveu (endereço, nome de remédio, ponto de referência). */
function marcaDeTraducao(m) {
  return `
    <div class="mensagem__traducao">
      <button type="button" class="mensagem__traducao-botao" data-original="${escaparHtml(m.textoOriginal || '')}">
        🌐 Traduzido — ver original
      </button>
    </div>`;
}

function escaparHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

/** Desenha o mapa real (Leaflet + OpenStreetMap, sem precisar de chave
 *  de API) com um marcador na localização que o cidadão enviou. O
 *  container é recriado do zero a cada renderizarPagina() (o template é
 *  clonado de novo), então sempre cria uma instância nova do Leaflet —
 *  não precisa destruir/reaproveitar a anterior. */
function renderizarMapa(localizacao) {
  const container = document.getElementById('mapaLocalizacao');
  if (!container || typeof L === 'undefined') return;
  if (localizacao.lat == null || localizacao.lng == null) {
    container.innerHTML = '<p style="padding:12px;font-size:0.7812rem;text-align:center;">Localização não informada pelo cidadão.</p>';
    return;
  }

  const mapa = L.map(container, { attributionControl: false }).setView([localizacao.lat, localizacao.lng], 16);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap',
  }).addTo(mapa);
  L.marker([localizacao.lat, localizacao.lng]).addTo(mapa).bindPopup(localizacao.endereco || 'Localização enviada');

  // O card só ganha largura/altura definitivas depois do layout terminar
  // de assentar — sem isso o Leaflet às vezes mede o container errado e
  // o mapa aparece cortado ou cinza até a próxima interação.
  setTimeout(() => mapa.invalidateSize(), 150);
}

// ---------- Setores envolvidos (atendimento em paralelo) ----------

function renderizarSetores(o) {
  const container = campo('listaSetores');
  container.innerHTML = o.setores.map((s) => itemSetor(s)).join('');

  container.querySelectorAll('[data-assumir-setor]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Assumindo...';
      try {
        await Api.assumirSetorOcorrencia(o.id, btn.dataset.assumirSetor);
        await carregarOcorrencia();
      } catch (erro) {
        alert(erro.message || 'Não foi possível assumir este setor.');
        btn.disabled = false;
        btn.textContent = 'Assumir';
      }
    });
  });

  container.querySelectorAll('[data-finalizar-setor]').forEach((btn) => {
    btn.addEventListener('click', () => abrirModalEncerrarSetor(btn.dataset.finalizarSetor, 'finalizar'));
  });

  container.querySelectorAll('[data-cancelar-setor]').forEach((btn) => {
    btn.addEventListener('click', () => abrirModalEncerrarSetor(btn.dataset.cancelarSetor, 'cancelar'));
  });
}

function itemSetor(s) {
  // As ações do setor PRINCIPAL ficam nos botões do topo da página —
  // aqui só aparecem ações para um setor ADICIONAL que seja o meu próprio.
  const souEuNesteSetorAdicional = !s.principal && meuOperador?.setor === s.setor;
  let acoes = '';

  if (souEuNesteSetorAdicional) {
    if (s.status === 'Aguardando') {
      acoes = `<button class="botao botao--primario" data-assumir-setor="${s.setor}">Assumir</button>`;
    } else if (s.status === 'Em atendimento') {
      acoes = `
        <button class="botao botao--perigo" data-finalizar-setor="${s.setor}">Finalizar</button>
        <button class="botao botao--fantasma" data-cancelar-setor="${s.setor}">Cancelar</button>
      `;
    }
  }

  return `
    <div class="item-setor">
      <div class="item-setor__topo">
        <span class="item-setor__nome">${s.setor}${s.principal ? '<span class="tag-principal">Principal</span>' : ''}</span>
        ${badgeStatus(s.status)}
      </div>
      <div class="item-setor__operador">${s.operadorNome ? `Operador: ${s.operadorNome}` : 'Aguardando um operador deste setor'}</div>
      ${s.resolucao ? `<div class="item-setor__resolucao">${escaparHtml(s.resolucao)}</div>` : ''}
      ${acoes ? `<div class="item-setor__acoes">${acoes}</div>` : ''}
    </div>
  `;
}

function renderizarResolucao(o) {
  const secao = campo('secaoResolucao');
  if (o.resolucao) {
    secao.classList.remove('oculto');
    campo('resolucao').textContent = o.resolucao;
  } else {
    secao.classList.add('oculto');
  }
}

// ---------- Botões do topo (setor principal) — recriados a cada render ----------

function configurarAcoesOcorrencia(o) {
  // Os botões do topo (Assumir/Finalizar/Cancelar/Transferir) são do
  // atendimento PRINCIPAL — um operador que só está aqui como setor
  // ADICIONAL não deve vê-los; ele age pelo próprio setor na lista
  // "Setores envolvidos" (ver renderizarSetores/itemSetor).
  const souSetorPrincipal = !meuOperador?.setor || meuOperador.setor === o.tipo;
  const meuAtendimentoAberto = !['Finalizada', 'Cancelada'].includes(o.status);

  const btnAssumir = document.getElementById('btnAssumir');
  const btnFinalizar = document.getElementById('btnFinalizar');
  const btnCancelar = document.getElementById('btnCancelar');
  const btnTransferir = document.getElementById('btnTransferir');
  const btnTransferirSetor = document.getElementById('btnTransferirSetor');
  const btnAdicionarSetor = document.getElementById('btnAdicionarSetor');

  if (souSetorPrincipal) {
    if (o.status === 'Aguardando') {
      btnAssumir.classList.remove('oculto');
      btnCancelar.classList.remove('oculto');
      btnTransferirSetor.classList.remove('oculto');
    } else if (o.status === 'Em atendimento') {
      btnFinalizar.classList.remove('oculto');
      btnCancelar.classList.remove('oculto');
      btnTransferir.classList.remove('oculto');
      btnTransferirSetor.classList.remove('oculto');
    }
  }

  // "Chamar outro setor" pode ser usado por qualquer setor já envolvido
  // (principal ou adicional), enquanto o atendimento dele estiver aberto.
  if (meuAtendimentoAberto) {
    btnAdicionarSetor.classList.remove('oculto');
  }

  btnAssumir.addEventListener('click', async () => {
    btnAssumir.disabled = true;
    btnAssumir.textContent = 'Assumindo...';
    try {
      await Api.assumirOcorrencia(o.id);
      await carregarOcorrencia();
    } catch (erro) {
      alert(erro.message || 'Não foi possível assumir esta ocorrência.');
      btnAssumir.disabled = false;
      btnAssumir.textContent = 'Assumir ocorrência';
    }
  });

  btnFinalizar.addEventListener('click', () => {
    document.getElementById('campoResolucaoFinalizar').value = '';
    document.getElementById('avisoFinalizar').classList.add('oculto');
    document.getElementById('modalFinalizar').classList.remove('oculto');
  });

  btnCancelar.addEventListener('click', () => {
    document.getElementById('campoResolucaoCancelar').value = '';
    document.getElementById('avisoCancelar').classList.add('oculto');
    document.getElementById('modalCancelar').classList.remove('oculto');
  });

  // Suspender só faz sentido para quem está atendendo e enquanto o
  // atendimento está aberto — depois de encerrado, o caso vai para a
  // coordenação pela tela de Coordenação.
  const btnSuspender = document.getElementById('btnSuspenderCidadao');
  // `setores` traz principal + adicionais, cada um com seu operadorId
  // (ver backend/src/utils/formatarOcorrencia.js).
  const souResponsavel = (o.setores || []).some((s) => s.operadorId === meuOperador?.id);
  if (meuAtendimentoAberto && souResponsavel) {
    btnSuspender.classList.remove('oculto');
  }
  btnSuspender.addEventListener('click', () => {
    document.getElementById('campoMotivoSuspensao').value = '';
    document.getElementById('avisoSuspender').classList.add('oculto');
    document.getElementById('modalSuspender').classList.remove('oculto');
  });

  btnTransferir.addEventListener('click', () => abrirModalTransferir(o));
  btnTransferirSetor.addEventListener('click', () => abrirModalTransferirSetor(o));
  btnAdicionarSetor.addEventListener('click', () => abrirModalAdicionarSetor(o));
}

/** Tipos de ocorrência/setores válidos — espelha SETORES do backend
 *  (backend/src/utils/constants.js). Mantenha as duas listas em sincronia. */
const SETORES_DISPONIVEIS = [
  'Polícia', 'SAMU', 'Bombeiros',
  'Secretaria dos Direitos Humanos', 'Delegacia da Mulher', 'Disque-Denúncia',
  'Polícia Rodoviária Federal', 'Polícia Federal', 'Polícia Civil', 'Polícia Rodoviária Estadual',
];

function abrirModalDadosMedicos(o) {
  const dados = o.cidadao.dadosMedicos || {};
  document.getElementById('nomeDadosMedicos').textContent = o.cidadao.nome;
  document.getElementById('dadoTipoSanguineo').textContent = dados.tipoSanguineo || 'Não informado';
  document.getElementById('dadoAlergias').textContent = dados.alergias || 'Não informado';
  document.getElementById('dadoAlergiasMedicamentos').textContent = dados.alergiasMedicamentos || 'Não informado';
  document.getElementById('dadoDoencas').textContent = dados.doencas || 'Não informado';
  document.getElementById('modalDadosMedicos').classList.remove('oculto');
}

function abrirModalTransferir(o) {
  const select = document.getElementById('selectOperadorDestino');
  const aviso = document.getElementById('avisoTransferir');
  aviso.classList.add('oculto');
  select.innerHTML = '<option value="">Carregando operadores...</option>';
  document.getElementById('modalTransferir').classList.remove('oculto');

  // Só operadores do mesmo setor da ocorrência aparecem aqui — para
  // mandar para outro setor, use "Transferir p/ setor".
  Api.listarOperadores({ setor: o.tipo }).then((operadores) => {
    if (!operadores || operadores.length === 0) {
      select.innerHTML = '<option value="">Nenhum outro operador disponível no setor</option>';
      return;
    }
    select.innerHTML = '<option value="">Selecione um operador...</option>' +
      operadores.map((op) => `<option value="${op.id}">${op.nome} — ${op.cargo || 'Operador de Central'}</option>`).join('');
  }).catch(() => {
    select.innerHTML = '<option value="">Não foi possível carregar os operadores</option>';
  });
}

function abrirModalTransferirSetor(o) {
  const select = document.getElementById('selectSetorDestino');
  const aviso = document.getElementById('avisoTransferirSetor');
  aviso.classList.add('oculto');

  const outrosSetor = SETORES_DISPONIVEIS.filter((setor) => setor !== o.tipo);
  select.innerHTML = '<option value="">Selecione um setor...</option>' +
    outrosSetor.map((setor) => `<option value="${setor}">${setor}</option>`).join('');

  document.getElementById('modalTransferirSetor').classList.remove('oculto');
}

function abrirModalAdicionarSetor(o) {
  const select = document.getElementById('selectSetorAdicional');
  const aviso = document.getElementById('avisoAdicionarSetor');
  aviso.classList.add('oculto');

  const jaEnvolvidos = new Set(o.setores.map((s) => s.setor));
  const disponiveis = SETORES_DISPONIVEIS.filter((setor) => !jaEnvolvidos.has(setor));

  select.innerHTML = disponiveis.length
    ? '<option value="">Selecione um setor...</option>' + disponiveis.map((s) => `<option value="${s}">${s}</option>`).join('')
    : '<option value="">Todos os setores já estão envolvidos</option>';

  document.getElementById('modalAdicionarSetor').classList.remove('oculto');
}

function abrirModalEncerrarSetor(setor, acao) {
  const modal = document.getElementById('modalEncerrarSetorAdicional');
  modal.dataset.setor = setor;
  modal.dataset.acao = acao;

  campo('tituloEncerrarSetor').textContent =
    acao === 'finalizar' ? `Finalizar atendimento de ${setor}` : `Cancelar atendimento de ${setor}`;
  campo('descricaoEncerrarSetor').textContent =
    acao === 'finalizar'
      ? `Marca a parte de ${setor} nesta ocorrência como finalizada. Os demais setores envolvidos continuam normalmente.`
      : `Marca a parte de ${setor} nesta ocorrência como cancelada. Os demais setores envolvidos continuam normalmente.`;
  campo('labelResolucaoSetor').textContent =
    acao === 'finalizar' ? 'Descreva o que foi resolvido' : 'Descreva o motivo do cancelamento';
  document.getElementById('campoResolucaoSetorAdicional').value = '';
  document.getElementById('avisoEncerrarSetorAdicional').classList.add('oculto');

  modal.classList.remove('oculto');
}

// ---------- Configuração ÚNICA dos modais estáticos (fora do <template>) ----------

function configurarModaisEstaticos() {
  // ---------- Finalizar (setor principal) ----------
  document.getElementById('btnFecharSuspender')?.addEventListener('click', () => {
    document.getElementById('modalSuspender').classList.add('oculto');
  });

  document.getElementById('btnConfirmarSuspender')?.addEventListener('click', async () => {
    const motivo = document.getElementById('campoMotivoSuspensao').value.trim();
    const aviso = document.getElementById('avisoSuspender');
    const botao = document.getElementById('btnConfirmarSuspender');

    if (!motivo) {
      aviso.textContent = 'Descreva o motivo — a coordenação vai analisar esta decisão.';
      aviso.classList.remove('oculto');
      return;
    }

    botao.disabled = true;
    botao.textContent = 'Suspendendo...';
    try {
      const r = await Api.suspenderCidadaoDaOcorrencia(ocorrenciaAtual.id, motivo);
      document.getElementById('modalSuspender').classList.add('oculto');
      document.getElementById('btnSuspenderCidadao').classList.add('oculto');
      alert(
        `${r.nome} foi suspenso(a).\n\n` +
          (r.coordenadoresAvisados
            ? `A coordenação de ${r.setorResponsavel} foi avisada e é quem pode liberar.`
            : 'Atenção: seu setor não tem coordenador cadastrado para revisar esta suspensão.')
      );
    } catch (erro) {
      aviso.textContent = erro.message || 'Não foi possível suspender o usuário.';
      aviso.classList.remove('oculto');
    } finally {
      botao.disabled = false;
      botao.textContent = 'Suspender usuário';
    }
  });

  document.getElementById('btnCancelarFinalizar').addEventListener('click', () => {
    document.getElementById('modalFinalizar').classList.add('oculto');
  });

  document.getElementById('btnConfirmarFinalizar').addEventListener('click', async () => {
    const resolucao = document.getElementById('campoResolucaoFinalizar').value.trim();
    const aviso = document.getElementById('avisoFinalizar');
    if (!resolucao) {
      aviso.textContent = 'Descreva o que foi resolvido.';
      aviso.classList.remove('oculto');
      return;
    }
    const btn = document.getElementById('btnConfirmarFinalizar');
    btn.disabled = true;
    btn.textContent = 'Finalizando...';
    try {
      await Api.finalizarOcorrencia(ocorrenciaAtual.id, resolucao);
      document.getElementById('modalFinalizar').classList.add('oculto');
      await carregarOcorrencia();
    } catch (erro) {
      aviso.textContent = erro.message || 'Não foi possível finalizar a ocorrência.';
      aviso.classList.remove('oculto');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Finalizar';
    }
  });

  // ---------- Cancelar (setor principal) ----------
  document.getElementById('btnFecharCancelar').addEventListener('click', () => {
    document.getElementById('modalCancelar').classList.add('oculto');
  });

  document.getElementById('btnConfirmarCancelar').addEventListener('click', async () => {
    const resolucao = document.getElementById('campoResolucaoCancelar').value.trim();
    const aviso = document.getElementById('avisoCancelar');
    if (!resolucao) {
      aviso.textContent = 'Descreva o motivo do cancelamento.';
      aviso.classList.remove('oculto');
      return;
    }
    const btn = document.getElementById('btnConfirmarCancelar');
    btn.disabled = true;
    btn.textContent = 'Cancelando...';
    try {
      await Api.cancelarOcorrencia(ocorrenciaAtual.id, resolucao);
      document.getElementById('modalCancelar').classList.add('oculto');
      window.location.href = 'historico.html';
    } catch (erro) {
      aviso.textContent = erro.message || 'Não foi possível cancelar a ocorrência.';
      aviso.classList.remove('oculto');
      btn.disabled = false;
      btn.textContent = 'Cancelar ocorrência';
    }
  });

  // ---------- Transferir para operador ----------
  document.getElementById('btnFecharTransferir').addEventListener('click', () => {
    document.getElementById('modalTransferir').classList.add('oculto');
  });

  document.getElementById('btnConfirmarTransferir').addEventListener('click', async () => {
    const select = document.getElementById('selectOperadorDestino');
    const aviso = document.getElementById('avisoTransferir');
    const operadorId = select.value;

    if (!operadorId) {
      aviso.textContent = 'Selecione um operador de destino.';
      aviso.classList.remove('oculto');
      return;
    }

    const btn = document.getElementById('btnConfirmarTransferir');
    btn.disabled = true;
    btn.textContent = 'Transferindo...';
    try {
      await Api.transferirOcorrencia(ocorrenciaAtual.id, operadorId);
      document.getElementById('modalTransferir').classList.add('oculto');
      await carregarOcorrencia();
    } catch (erro) {
      aviso.textContent = erro.message || 'Não foi possível transferir a ocorrência.';
      aviso.classList.remove('oculto');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Transferir';
    }
  });

  // ---------- Transferir para outro setor ----------
  document.getElementById('btnFecharTransferirSetor').addEventListener('click', () => {
    document.getElementById('modalTransferirSetor').classList.add('oculto');
  });

  document.getElementById('btnConfirmarTransferirSetor').addEventListener('click', async () => {
    const select = document.getElementById('selectSetorDestino');
    const aviso = document.getElementById('avisoTransferirSetor');
    const novoSetor = select.value;

    if (!novoSetor) {
      aviso.textContent = 'Selecione o setor de destino.';
      aviso.classList.remove('oculto');
      return;
    }

    const btn = document.getElementById('btnConfirmarTransferirSetor');
    btn.disabled = true;
    btn.textContent = 'Transferindo...';
    try {
      await Api.transferirSetorOcorrencia(ocorrenciaAtual.id, novoSetor);
      document.getElementById('modalTransferirSetor').classList.add('oculto');
      // A ocorrência saiu do setor do operador atual — ela deixa de
      // aparecer para ele, então volta para a lista em vez de recarregar.
      window.location.href = 'ocorrencias.html';
    } catch (erro) {
      aviso.textContent = erro.message || 'Não foi possível transferir para o outro setor.';
      aviso.classList.remove('oculto');
      btn.disabled = false;
      btn.textContent = 'Transferir setor';
    }
  });

  // ---------- Chamar outro setor (em paralelo) ----------
  document.getElementById('btnFecharAdicionarSetor').addEventListener('click', () => {
    document.getElementById('modalAdicionarSetor').classList.add('oculto');
  });

  document.getElementById('btnConfirmarAdicionarSetor').addEventListener('click', async () => {
    const select = document.getElementById('selectSetorAdicional');
    const aviso = document.getElementById('avisoAdicionarSetor');
    const setor = select.value;

    if (!setor) {
      aviso.textContent = 'Selecione o setor a chamar.';
      aviso.classList.remove('oculto');
      return;
    }

    const btn = document.getElementById('btnConfirmarAdicionarSetor');
    btn.disabled = true;
    btn.textContent = 'Chamando...';
    try {
      await Api.adicionarSetorOcorrencia(ocorrenciaAtual.id, setor);
      document.getElementById('modalAdicionarSetor').classList.add('oculto');
      await carregarOcorrencia();
    } catch (erro) {
      aviso.textContent = erro.message || 'Não foi possível chamar esse setor.';
      aviso.classList.remove('oculto');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Chamar setor';
    }
  });

  // ---------- Finalizar/cancelar a parte de um setor adicional ----------
  document.getElementById('btnFecharEncerrarSetorAdicional').addEventListener('click', () => {
    document.getElementById('modalEncerrarSetorAdicional').classList.add('oculto');
  });

  document.getElementById('btnConfirmarEncerrarSetorAdicional').addEventListener('click', async () => {
    const modal = document.getElementById('modalEncerrarSetorAdicional');
    const setor = modal.dataset.setor;
    const acao = modal.dataset.acao; // 'finalizar' | 'cancelar'
    const resolucao = document.getElementById('campoResolucaoSetorAdicional').value.trim();
    const aviso = document.getElementById('avisoEncerrarSetorAdicional');

    if (!resolucao) {
      aviso.textContent = 'Descreva antes de confirmar.';
      aviso.classList.remove('oculto');
      return;
    }

    const btn = document.getElementById('btnConfirmarEncerrarSetorAdicional');
    btn.disabled = true;
    btn.textContent = 'Enviando...';
    try {
      if (acao === 'finalizar') {
        await Api.finalizarSetorOcorrencia(ocorrenciaAtual.id, setor, resolucao);
      } else {
        await Api.cancelarSetorOcorrencia(ocorrenciaAtual.id, setor, resolucao);
      }
      modal.classList.add('oculto');
      await carregarOcorrencia();
    } catch (erro) {
      aviso.textContent = erro.message || 'Não foi possível concluir.';
      aviso.classList.remove('oculto');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Confirmar';
    }
  });

  // ---------- Imagem ampliada ----------
  document.getElementById('btnFecharImagem').addEventListener('click', () => {
    document.getElementById('modalImagem').classList.add('oculto');
  });

  // ---------- Dados médicos do cidadão ----------
  document.getElementById('btnFecharDadosMedicos').addEventListener('click', () => {
    document.getElementById('modalDadosMedicos').classList.add('oculto');
  });
}

function configurarChat(o) {
  const form = document.getElementById('formChat');
  const input = document.getElementById('inputMensagem');
  const btnEmoji = document.getElementById('btnEmoji');
  const btnAnexo = document.getElementById('btnAnexo');
  const btnImagem = document.getElementById('btnImagem');
  const inputArquivo = document.getElementById('inputArquivoImagem');

  if (['Finalizada', 'Cancelada'].includes(o.status)) {
    input.disabled = true;
    input.placeholder = o.status === 'Cancelada'
      ? 'Ocorrência cancelada — somente consulta'
      : 'Ocorrência finalizada — somente consulta';
    document.getElementById('btnEnviarMensagem').disabled = true;
    btnEmoji.disabled = true;
    btnAnexo.disabled = true;
    btnImagem.disabled = true;
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const texto = input.value.trim();
    if (!texto) return;
    input.value = '';
    await Api.enviarMensagem(o.id, texto);
    await carregarOcorrencia(true);
  });

  // ---------- Emoji ----------
  btnEmoji.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('emojiPicker').classList.toggle('oculto');
  });

  document.querySelectorAll('#emojiPicker [data-emoji]').forEach((el) => {
    el.addEventListener('click', () => {
      input.value += el.dataset.emoji;
      input.focus();
      document.getElementById('emojiPicker').classList.add('oculto');
    });
  });

  // ---------- Anexo / Imagem: os dois abrem o mesmo seletor de imagem ----------
  const abrirSeletorDeImagem = () => inputArquivo.click();
  btnAnexo.addEventListener('click', abrirSeletorDeImagem);
  btnImagem.addEventListener('click', abrirSeletorDeImagem);

  inputArquivo.addEventListener('change', async (e) => {
    const arquivo = e.target.files[0];
    e.target.value = ''; // permite escolher o mesmo arquivo de novo depois

    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/')) {
      alert('Selecione um arquivo de imagem.');
      return;
    }
    const LIMITE_MB = 8;
    if (arquivo.size > LIMITE_MB * 1024 * 1024) {
      alert(`A imagem precisa ter até ${LIMITE_MB}MB.`);
      return;
    }

    btnAnexo.disabled = true;
    btnImagem.disabled = true;
    try {
      await Api.enviarImagemMensagem(o.id, arquivo);
      await carregarOcorrencia(true);
    } catch (erro) {
      alert(erro.message || 'Não foi possível enviar a imagem.');
    } finally {
      btnAnexo.disabled = false;
      btnImagem.disabled = false;
    }
  });
}

function badgeStatus(status) {
  const chave = { 'Aguardando': 'aguardando', 'Em atendimento': 'atendimento', 'Finalizada': 'finalizada', 'Cancelada': 'cancelada' }[status];
  return `<span class="badge badge--${chave}">${status}</span>`;
}

function badgePrioridade(prioridade) {
  const chave = { 'Baixa': 'baixa', 'Média': 'media', 'Alta': 'alta', 'Crítica': 'critica' }[prioridade];
  return `<span class="badge badge--prioridade-${chave}">${prioridade}</span>`;
}

function formatarDataHora(iso) {
  const data = new Date(iso);
  return data.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function configurarMenuMobile() {
  const botao = document.getElementById('btnMenuMobile');
  const sidebar = document.getElementById('sidebar');
  botao?.addEventListener('click', () => sidebar.classList.toggle('aberta'));
}

function configurarLogout() {
  document.getElementById('btnSair')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (confirm('Tem certeza que deseja encerrar sua sessão?')) encerrarSessao();
  });
}
