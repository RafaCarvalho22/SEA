/* =========================================================
   ocorrencias.js
   Tela "Ocorrências": lista as ocorrências ATIVAS (Aguardando e Em
   atendimento). Assim que uma ocorrência é finalizada ou cancelada
   ela some daqui e passa a aparecer somente no Histórico.
   ========================================================= */

protegerPagina();

const STATUS_ATIVOS = ['Aguardando', 'Em atendimento'];

let todasOcorrencias = [];
let meuOperador = null;

document.addEventListener('DOMContentLoaded', async () => {
  inicializarNotificacoes();
  configurarMenuMobile();
  configurarLogout();
  await preencherOperadorNaTopbar();
  aplicarFiltroDaURL();
  await preencherFiltroOperadores();
  await carregarOcorrencias();
  configurarFiltros();

  // Mantém a lista e o filtro de operadores atualizados em tempo real.
  SeaSocket.on('new_occurrence', () => carregarOcorrencias());
  SeaSocket.on('occurrence_updated', () => carregarOcorrencias());

  // Operadores são adicionados/removidos direto no banco (sem evento de
  // socket dedicado), então o filtro é atualizado por um intervalo curto
  // para acompanhar essas mudanças sem precisar recarregar a página.
  setInterval(preencherFiltroOperadores, 20000);

  // A liberação automática de ocorrências quando um operador troca de
  // setor acontece direto no banco (gatilho SQL), sem evento de socket.
  // Esse intervalo garante que a lista se atualize sozinha mesmo assim.
  setInterval(carregarOcorrencias, 30000);
});

/** Preenche/atualiza o filtro "Operador" com os operadores atuais da
 *  central, sempre em ordem alfabética. Chamada de novo a cada
 *  atualização (evento de socket / intervalo), para acompanhar
 *  operadores adicionados ou removidos do banco sem precisar recarregar
 *  a página. Se o operador selecionado tiver sido removido nesse meio
 *  tempo, o filtro volta para "todos" em vez de ficar preso a um valor
 *  que não existe mais. */
async function preencherFiltroOperadores() {
  const select = document.getElementById('filtroOperador');
  const valorSelecionado = select.value;

  try {
    const operadores = await Api.listarOperadores({ incluirAtual: 'true' });

    select.innerHTML = `
      <option value="">Operador: todos</option>
      <option value="SEM_OPERADOR">Sem operador</option>
      ${operadores.map((op) => `<option value="${op.id}">${op.nome}</option>`).join('')}
    `;

    const opcaoAindaExiste = Array.from(select.options).some((o) => o.value === valorSelecionado);
    select.value = opcaoAindaExiste ? valorSelecionado : '';

    if (!opcaoAindaExiste && valorSelecionado) {
      // O operador escolhido não existe mais (foi removido do banco) —
      // reaplica os filtros para não deixar a tabela presa num estado vazio.
      aplicarFiltrosERenderizar();
    }
  } catch (erro) {
    // Se a listagem falhar, mantém as opções fixas (todos / sem operador)
    // que já estão no HTML e tenta de novo na próxima atualização.
  }
}

/** Lê ?status=... da URL (usado por atalhos vindos de outras telas)
 *  e já deixa o filtro de status selecionado antes da primeira renderização. */
function aplicarFiltroDaURL() {
  const status = new URLSearchParams(window.location.search).get('status');
  if (!status) return;
  const select = document.getElementById('filtroStatus');
  const opcaoExiste = Array.from(select.options).some((o) => o.value === status);
  if (opcaoExiste) select.value = status;
}

async function preencherOperadorNaTopbar() {
  const operador = await Api.buscarOperadorAtual();
  if (!operador) return;
  meuOperador = operador;
  document.getElementById('nomeOperadorTopo').textContent = operador.nome;
  document.getElementById('avatarOperador').textContent = iniciais(operador.nome);
}

function iniciais(nomeCompleto) {
  const partes = nomeCompleto.trim().split(' ');
  return ((partes[0]?.[0] || '') + (partes[partes.length - 1]?.[0] || '')).toUpperCase();
}

async function carregarOcorrencias() {
  const lista = await Api.buscarOcorrencias();
  // As encerradas (Finalizada/Cancelada) vivem só no Histórico a partir daqui.
  todasOcorrencias = lista.filter((o) => STATUS_ATIVOS.includes(o.status));
  aplicarFiltrosERenderizar();
}

function configurarFiltros() {
  ['inputBusca', 'filtroStatus', 'filtroTipo', 'filtroPrioridade', 'filtroOperador', 'ordenarPor'].forEach((id) => {
    const elemento = document.getElementById(id);
    const evento = elemento.tagName === 'SELECT' ? 'change' : 'input';
    elemento.addEventListener(evento, aplicarFiltrosERenderizar);
  });
}

function aplicarFiltrosERenderizar() {
  const busca = document.getElementById('inputBusca').value.trim().toLowerCase();
  const status = document.getElementById('filtroStatus').value;
  const tipo = document.getElementById('filtroTipo').value;
  const prioridade = document.getElementById('filtroPrioridade').value;
  const operador = document.getElementById('filtroOperador').value;
  const ordem = document.getElementById('ordenarPor').value;

  let filtradas = todasOcorrencias.filter((o) => {
    if (status && o.status !== status) return false;
    if (tipo && o.tipo !== tipo) return false;
    if (prioridade && o.prioridade !== prioridade) return false;
    if (operador === 'SEM_OPERADOR' && o.operadorId) return false;
    if (operador && operador !== 'SEM_OPERADOR' && String(o.operadorId) !== operador) return false;
    if (busca) {
      const alvo = `${o.id} ${o.tipo} ${o.cidadao.nome} ${o.localizacao.endereco}`.toLowerCase();
      if (!alvo.includes(busca)) return false;
    }
    return true;
  });

  // Ordem de chamado = ordem cronológica de abertura da ocorrência.
  filtradas = filtradas.slice().sort((a, b) => {
    const diferenca = new Date(a.criadoEm) - new Date(b.criadoEm);
    return ordem === 'chamado_asc' ? diferenca : -diferenca;
  });

  renderizarTabela(filtradas);
}

function renderizarTabela(lista) {
  const corpo = document.getElementById('corpoTabelaOcorrencias');
  const mensagemVazia = document.getElementById('mensagemVazia');

  if (lista.length === 0) {
    corpo.innerHTML = '';
    mensagemVazia.classList.remove('oculto');
    return;
  }
  mensagemVazia.classList.add('oculto');

  corpo.innerHTML = lista.map((o) => {
    // Quando esta ocorrência é um setor ADICIONAL pra mim (não o
    // principal), "Assumir" precisa chamar o endpoint daquele setor,
    // não o do atendimento principal — senão o backend recusa.
    const minhaEntrada = (o.setores || []).find((s) => s.setor === meuOperador?.setor);
    const souSetorAdicional = minhaEntrada && !minhaEntrada.principal;

    return `
    <tr>
      <td>
        <div class="linha-numero">
          ${o.naoLidas > 0 ? '<span class="indicador-nao-lida" title="Novas mensagens"></span>' : ''}
          ${o.id}
        </div>
      </td>
      <td>${o.tipo}</td>
      <td>${badgePrioridade(o.prioridade)}</td>
      <td>${badgeStatus(o.status)}</td>
      <td>${formatarDataHora(o.criadoEm)}</td>
      <td>${o.localizacao.endereco.split('—')[1]?.trim() || o.localizacao.endereco}</td>
      <td>${o.operadorNome || '—'}</td>
      <td>
        ${o.status === 'Aguardando'
          ? `<button class="botao botao--primario" style="padding:7px 12px;font-size:0.7812rem;" data-assumir="${o.id}" ${souSetorAdicional ? `data-setor-adicional="${minhaEntrada.setor}"` : ''}>Assumir</button>`
          : `<a class="link-acao" href="ocorrencia.html?id=${o.id}">Ver detalhes</a>`}
      </td>
    </tr>
  `;
  }).join('');

  corpo.querySelectorAll('[data-assumir]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Assumindo...';
      try {
        const setorAdicional = btn.dataset.setorAdicional;
        if (setorAdicional) {
          await Api.assumirSetorOcorrencia(btn.dataset.assumir, setorAdicional);
        } else {
          await Api.assumirOcorrencia(btn.dataset.assumir);
        }
        window.location.href = `ocorrencia.html?id=${btn.dataset.assumir}`;
      } catch (erro) {
        alert(erro.message || 'Não foi possível assumir esta ocorrência.');
        btn.disabled = false;
        btn.textContent = 'Assumir';
      }
    });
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
  return data.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

// ---------- Menu mobile e logout (compartilhado entre páginas internas) ----------

function configurarMenuMobile() {
  const botao = document.getElementById('btnMenuMobile');
  const sidebar = document.getElementById('sidebar');
  botao?.addEventListener('click', () => sidebar.classList.toggle('aberta'));
}

function configurarLogout() {
  document.getElementById('btnSair')?.addEventListener('click', (e) => {
    e.preventDefault();
    const confirmar = confirm('Tem certeza que deseja encerrar sua sessão?');
    if (confirmar) encerrarSessao();
  });
}
