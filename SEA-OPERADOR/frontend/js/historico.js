/* =========================================================
   historico.js
   Consulta de ocorrências finalizadas/canceladas (seção 16).
   ========================================================= */

protegerPagina();

let historicoCompleto = [];

document.addEventListener('DOMContentLoaded', async () => {
  inicializarNotificacoes();
  configurarMenuMobile();
  configurarLogout();
  await preencherOperadorNaTopbar();
  aplicarFiltroDaURL();
  await carregarHistorico();
  configurarFiltros();
});

/** Lê ?status=... da URL (usado pelo atalho vindo do card do dashboard)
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
  document.getElementById('nomeOperadorTopo').textContent = operador.nome;
  document.getElementById('avatarOperador').textContent = iniciais(operador.nome);
}

function iniciais(nomeCompleto) {
  const partes = nomeCompleto.trim().split(' ');
  return ((partes[0]?.[0] || '') + (partes[partes.length - 1]?.[0] || '')).toUpperCase();
}

async function carregarHistorico() {
  historicoCompleto = await Api.buscarHistorico();
  aplicarFiltros();
}

function configurarFiltros() {
  ['inputBusca', 'filtroStatus', 'filtroTipo', 'filtroPrioridade'].forEach((id) => {
    const elemento = document.getElementById(id);
    const evento = elemento.tagName === 'SELECT' ? 'change' : 'input';
    elemento.addEventListener(evento, aplicarFiltros);
  });
}

function aplicarFiltros() {
  const busca = document.getElementById('inputBusca').value.trim().toLowerCase();
  const status = document.getElementById('filtroStatus').value;
  const tipo = document.getElementById('filtroTipo').value;
  const prioridade = document.getElementById('filtroPrioridade').value;

  const filtradas = historicoCompleto.filter((o) => {
    if (status && o.status !== status) return false;
    if (tipo && o.tipo !== tipo) return false;
    if (prioridade && o.prioridade !== prioridade) return false;
    if (busca) {
      const alvo = `${o.id} ${o.cidadao.nome} ${o.operadorNome || ''} ${o.descricao || ''}`.toLowerCase();
      if (!alvo.includes(busca)) return false;
    }
    return true;
  });

  renderizarLista(filtradas);
}

function renderizarLista(lista) {
  const corpo = document.getElementById('corpoTabelaHistorico');
  const mensagemVazia = document.getElementById('mensagemVazia');

  if (lista.length === 0) {
    corpo.innerHTML = '';
    mensagemVazia.classList.remove('oculto');
    return;
  }
  mensagemVazia.classList.add('oculto');

  corpo.innerHTML = lista.map((o) => `
    <tr>
      <td>${o.id}</td>
      <td>${o.tipo}</td>
      <td>${badgePrioridade(o.prioridade)}</td>
      <td>${badgeStatus(o.status)}</td>
      <td>${o.finalizadoEm ? formatarDataHora(o.finalizadoEm) : '—'}</td>
      <td>${o.localizacao.endereco.split('—')[1]?.trim() || o.localizacao.endereco}</td>
      <td>${o.operadorNome || '—'}</td>
      <td><a class="link-acao" href="ocorrencia.html?id=${o.id}">Ver detalhes</a></td>
    </tr>
  `).join('');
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
