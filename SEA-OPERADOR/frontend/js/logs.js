/* =========================================================
   logs.js
   Tela de auditoria: mostra o que os operadores fizeram no painel
   (ver backend/src/lib/registrarLog.js).

   O filtro por ação é feito no servidor (a tabela cresce sem limite),
   enquanto a busca por texto é local, sobre o que já foi carregado —
   assim digitar não dispara uma requisição por tecla.
   ========================================================= */

protegerPagina();

let logsCarregados = [];

/** Rótulo e cor de cada ação. Os códigos vêm de ACOES no backend. */
const ACOES_INFO = {
  login: { rotulo: 'Login', cor: 'neutra' },
  logout: { rotulo: 'Logout', cor: 'neutra' },
  assumir: { rotulo: 'Assumiu', cor: 'azul' },
  setor_assumir: { rotulo: 'Assumiu (setor)', cor: 'azul' },
  finalizar: { rotulo: 'Finalizou', cor: 'verde' },
  setor_finalizar: { rotulo: 'Finalizou (setor)', cor: 'verde' },
  cancelar: { rotulo: 'Cancelou', cor: 'vermelha' },
  setor_cancelar: { rotulo: 'Cancelou (setor)', cor: 'vermelha' },
  transferir: { rotulo: 'Transferiu', cor: 'laranja' },
  transferir_setor: { rotulo: 'Transferiu (setor)', cor: 'laranja' },
  setor_adicionado: { rotulo: 'Chamou setor', cor: 'roxa' },
  operador_criado: { rotulo: 'Criou operador', cor: 'azul' },
  operador_setor_alterado: { rotulo: 'Mudou setor', cor: 'laranja' },
  operador_removido: { rotulo: 'Removeu operador', cor: 'vermelha' },
  usuario_suspenso: { rotulo: 'Suspendeu usuário', cor: 'vermelha' },
  usuario_liberado: { rotulo: 'Liberou usuário', cor: 'verde' },
  usuario_removido: { rotulo: 'Removeu usuário', cor: 'vermelha' },
};

document.addEventListener('DOMContentLoaded', async () => {
  // Auditoria é restrita à coordenação.
  if (!(await exigirCoordenadorNaPagina())) return;
  inicializarNotificacoes();
  configurarMenuMobile();
  configurarLogout();
  await preencherOperadorNaTopbar();
  await carregarLogs();
  configurarFiltros();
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

async function carregarLogs() {
  const acao = document.getElementById('filtroAcao').value;
  try {
    logsCarregados = await Api.listarLogs({ acao });
  } catch (erro) {
    console.error('[logs] falha ao carregar:', erro);
    logsCarregados = [];
  }
  renderizar();
}

function configurarFiltros() {
  document.getElementById('filtroAcao').addEventListener('change', carregarLogs);
  document.getElementById('btnAtualizar').addEventListener('click', carregarLogs);
  document.getElementById('inputBusca').addEventListener('input', renderizar);
}

function renderizar() {
  const busca = document.getElementById('inputBusca').value.trim().toLowerCase();

  const visiveis = logsCarregados.filter((l) => {
    if (!busca) return true;
    const alvo = `${l.operadorNome} ${l.ocorrenciaId || ''} ${l.setor || ''} ${l.descricao}`.toLowerCase();
    return alvo.includes(busca);
  });

  const corpo = document.getElementById('corpoTabelaLogs');
  const vazio = document.getElementById('mensagemVazia');

  corpo.innerHTML = visiveis
    .map((l) => {
      const info = ACOES_INFO[l.acao] || { rotulo: l.acao, cor: 'neutra' };
      const quando = new Date(l.criadoEm).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      // A ocorrência vira link direto para a tela de atendimento dela —
      // auditoria só é útil se der pra ir ver o caso.
      const ocorrencia = l.ocorrenciaId
        ? `<a href="ocorrencia.html?id=${encodeURIComponent(l.ocorrenciaId)}">${escaparHtml(l.ocorrenciaId)}</a>`
        : '—';

      return `
        <tr>
          <td>${quando}</td>
          <td><span class="etiqueta-log etiqueta-log--${info.cor}">${escaparHtml(info.rotulo)}</span></td>
          <td>${escaparHtml(l.operadorNome)}</td>
          <td>${escaparHtml(l.setor || '—')}</td>
          <td>${ocorrencia}</td>
          <td>${escaparHtml(l.descricao)}</td>
        </tr>`;
    })
    .join('');

  vazio.classList.toggle('oculto', visiveis.length > 0);
}

function escaparHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto ?? '';
  return div.innerHTML;
}
