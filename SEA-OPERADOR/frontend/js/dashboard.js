/* =========================================================
   dashboard.js
   Lógica da tela principal do operador: apenas os cartões de
   resumo (estatísticas). A listagem completa de ocorrências vive
   na tela "Ocorrências" (ver ocorrencias.js).
   ========================================================= */

protegerPagina();

document.addEventListener('DOMContentLoaded', async () => {
  // Dashboard é restrito à coordenação.
  if (!(await exigirCoordenadorNaPagina())) return;
  inicializarNotificacoes();
  configurarMenuMobile();
  configurarLogout();
  await preencherOperadorNaTopbar();
  await carregarEstatisticas();
  await carregarRelatorios();
  document.getElementById('filtroPeriodoGrafico').addEventListener('change', renderizarGraficoAtendidasCanceladas);

  // Atualiza os cartões e os relatórios em tempo real.
  SeaSocket.on('new_occurrence', () => { carregarEstatisticas(); carregarRelatorios(); });
  SeaSocket.on('occurrence_updated', () => { carregarEstatisticas(); carregarRelatorios(); });
});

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

async function carregarEstatisticas() {
  const lista = await Api.buscarOcorrencias();
  atualizarCartoesEstatisticas(lista);
}

function atualizarCartoesEstatisticas(lista) {
  const hoje = new Date().toDateString();
  const novas = lista.filter((o) => o.status === 'Aguardando').length;
  const emAtendimento = lista.filter((o) => o.status === 'Em atendimento').length;
  const finalizadasHoje = lista.filter((o) => o.status === 'Finalizada' && o.finalizadoEm && new Date(o.finalizadoEm).toDateString() === hoje).length;
  const total = lista.length;

  const container = document.getElementById('cartoesEstatisticas');
  container.innerHTML = `
    ${cartaoEstatistica('nova', iconeAlerta(), novas, 'Novas ocorrências', 'ocorrencias.html?status=Aguardando')}
    ${cartaoEstatistica('atendimento', iconeRelogio(), emAtendimento, 'Em atendimento', 'atendimento.html')}
    ${cartaoEstatistica('finalizada', iconeCheck(), finalizadasHoje, 'Finalizadas hoje', 'historico.html?status=Finalizada')}
    ${cartaoEstatistica('total', iconeLista(), total, 'Total de ocorrências', 'ocorrencias.html')}
  `;
}

function cartaoEstatistica(variante, icone, numero, descricao, link) {
  return `
    <a class="cartao-estatistica cartao-estatistica--${variante}" href="${link}">
      <div class="cartao-estatistica__topo">
        <div class="cartao-estatistica__icone">${icone}</div>
      </div>
      <div class="cartao-estatistica__numero">${numero}</div>
      <div class="cartao-estatistica__descricao">${descricao}</div>
    </a>
  `;
}

const iconeAlerta = () => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>`;
const iconeRelogio = () => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>`;
const iconeCheck = () => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>`;
const iconeLista = () => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h10"/></svg>`;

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

// ---------- Relatórios (gráficos) ----------

const CORES = {
  atendida: '#22c55e',
  cancelada: '#ef4444',
  azul: '#2563eb',
  ciano: '#0ea5e9',
  paleta: ['#2563eb', '#f59e0b', '#ef4444', '#22c55e', '#8b5cf6', '#0ea5e9', '#ec4899', '#14b8a6', '#a855f7', '#f97316', '#64748b'],
};

let todasOcorrenciasRelatorio = [];
let graficoAtendidasCanceladas = null;
let graficoPorOperador = null;
let graficoPorTipo = null;
let graficoPorArea = null;

async function carregarRelatorios() {
  todasOcorrenciasRelatorio = await Api.buscarOcorrencias();

  const mensagemVazia = document.getElementById('mensagemSemDados');
  if (todasOcorrenciasRelatorio.length === 0) {
    mensagemVazia.classList.remove('oculto');
    return;
  }
  mensagemVazia.classList.add('oculto');

  renderizarGraficoAtendidasCanceladas();
  renderizarGraficoPorOperador();
  renderizarGraficoPorTipo();
  renderizarGraficoPorArea();
}

/** Gera os intervalos de tempo (início/fim/rótulo) para a granularidade escolhida. */
function gerarIntervalos(granularidade) {
  const agora = new Date();
  const intervalos = [];

  if (granularidade === 'diario') {
    for (let i = 13; i >= 0; i--) {
      const dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - i);
      intervalos.push({
        inicio: new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), 0, 0, 0),
        fim: new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), 23, 59, 59, 999),
        rotulo: dia.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      });
    }
  } else if (granularidade === 'semanal') {
    for (let i = 7; i >= 0; i--) {
      const fimDaSemana = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - i * 7);
      const inicioDaSemana = new Date(fimDaSemana.getFullYear(), fimDaSemana.getMonth(), fimDaSemana.getDate() - 6, 0, 0, 0);
      intervalos.push({
        inicio: inicioDaSemana,
        fim: new Date(fimDaSemana.getFullYear(), fimDaSemana.getMonth(), fimDaSemana.getDate(), 23, 59, 59, 999),
        rotulo: `Semana ${inicioDaSemana.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`,
      });
    }
  } else if (granularidade === 'mensal') {
    for (let i = 11; i >= 0; i--) {
      const mes = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
      intervalos.push({
        inicio: new Date(mes.getFullYear(), mes.getMonth(), 1, 0, 0, 0),
        fim: new Date(mes.getFullYear(), mes.getMonth() + 1, 0, 23, 59, 59, 999),
        rotulo: mes.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      });
    }
  } else { // anual
    for (let i = 4; i >= 0; i--) {
      const ano = agora.getFullYear() - i;
      intervalos.push({
        inicio: new Date(ano, 0, 1, 0, 0, 0),
        fim: new Date(ano, 11, 31, 23, 59, 59, 999),
        rotulo: String(ano),
      });
    }
  }

  return intervalos;
}

function dataDentroDoIntervalo(iso, inicio, fim) {
  const data = new Date(iso);
  return data >= inicio && data <= fim;
}

function renderizarGraficoAtendidasCanceladas() {
  const granularidade = document.getElementById('filtroPeriodoGrafico').value;
  const intervalos = gerarIntervalos(granularidade);
  const encerradas = todasOcorrenciasRelatorio.filter((o) => ['Finalizada', 'Cancelada'].includes(o.status) && o.finalizadoEm);

  const atendidas = intervalos.map(({ inicio, fim }) =>
    encerradas.filter((o) => o.status === 'Finalizada' && dataDentroDoIntervalo(o.finalizadoEm, inicio, fim)).length);
  const canceladas = intervalos.map(({ inicio, fim }) =>
    encerradas.filter((o) => o.status === 'Cancelada' && dataDentroDoIntervalo(o.finalizadoEm, inicio, fim)).length);

  graficoAtendidasCanceladas?.destroy();
  graficoAtendidasCanceladas = new Chart(document.getElementById('graficoAtendidasCanceladas'), {
    type: 'bar',
    data: {
      labels: intervalos.map((i) => i.rotulo),
      datasets: [
        { label: 'Atendidas', data: atendidas, backgroundColor: CORES.atendida, borderRadius: 4 },
        { label: 'Canceladas', data: canceladas, backgroundColor: CORES.cancelada, borderRadius: 4 },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      plugins: { legend: { position: 'bottom' } },
    },
  });
}

function renderizarGraficoPorOperador() {
  const encerradas = todasOcorrenciasRelatorio.filter((o) => ['Finalizada', 'Cancelada'].includes(o.status));
  const contagem = {};
  encerradas.forEach((o) => {
    const nome = o.operadorNome || 'Sem operador';
    contagem[nome] = (contagem[nome] || 0) + 1;
  });
  const entradas = Object.entries(contagem).sort((a, b) => b[1] - a[1]);

  graficoPorOperador?.destroy();
  graficoPorOperador = new Chart(document.getElementById('graficoPorOperador'), {
    type: 'bar',
    data: {
      labels: entradas.map((e) => e[0]),
      datasets: [{ label: 'Ocorrências', data: entradas.map((e) => e[1]), backgroundColor: CORES.azul, borderRadius: 4 }],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
      plugins: { legend: { display: false } },
    },
  });
}

function renderizarGraficoPorTipo() {
  const contagem = {};
  todasOcorrenciasRelatorio.forEach((o) => { contagem[o.tipo] = (contagem[o.tipo] || 0) + 1; });
  const entradas = Object.entries(contagem);

  graficoPorTipo?.destroy();
  graficoPorTipo = new Chart(document.getElementById('graficoPorTipo'), {
    type: 'doughnut',
    data: {
      labels: entradas.map((e) => e[0]),
      datasets: [{ data: entradas.map((e) => e[1]), backgroundColor: CORES.paleta }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
    },
  });
}

/** A "área de atendimento" é o bairro/região gravado após o "—" no
 *  endereço (ex.: "Governador Valadares — Centro" → "Centro"). Quando o
 *  endereço não segue esse padrão, usa o endereço inteiro como área. */
function extrairArea(endereco) {
  if (!endereco) return 'Não informado';
  const partes = endereco.split('—');
  return (partes.length > 1 ? partes[1] : partes[0]).trim();
}

function renderizarGraficoPorArea() {
  const contagem = {};
  todasOcorrenciasRelatorio.forEach((o) => {
    const area = extrairArea(o.localizacao?.endereco);
    contagem[area] = (contagem[area] || 0) + 1;
  });
  const entradas = Object.entries(contagem).sort((a, b) => b[1] - a[1]).slice(0, 10);

  graficoPorArea?.destroy();
  graficoPorArea = new Chart(document.getElementById('graficoPorArea'), {
    type: 'bar',
    data: {
      labels: entradas.map((e) => e[0]),
      datasets: [{ label: 'Ocorrências', data: entradas.map((e) => e[1]), backgroundColor: CORES.ciano, borderRadius: 4 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      plugins: { legend: { display: false } },
    },
  });
}
