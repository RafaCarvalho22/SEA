/* =========================================================
   atendimento.js
   Tela "Em atendimento": busca as ocorrências do próprio operador
   com status "Em atendimento". Se houver só uma, vai direto para o
   chat de atendimento dela; se houver mais de uma, mostra uma lista
   para o operador escolher.
   ========================================================= */

protegerPagina();

document.addEventListener('DOMContentLoaded', async () => {
  inicializarNotificacoes();
  configurarMenuMobile();
  configurarLogout();
  const operador = await preencherOperadorNaTopbar();
  await carregarAtendimentos(operador);
});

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

async function carregarAtendimentos(operador) {
  const container = document.getElementById('paginaAtendimento');
  if (!operador) {
    container.innerHTML = '<p style="padding:20px;">Não foi possível identificar o operador logado.</p>';
    return;
  }

  const ocorrencias = await Api.buscarOcorrencias({ status: 'Em atendimento', operadorId: operador.id });

  if (ocorrencias.length === 0) {
    renderizarVazio(container);
    return;
  }

  if (ocorrencias.length === 1) {
    // Só um atendimento em aberto: vai direto para o chat dele.
    window.location.replace(`ocorrencia.html?id=${ocorrencias[0].id}`);
    return;
  }

  renderizarLista(container, ocorrencias);
}

function renderizarVazio(container) {
  container.innerHTML = `
    <div class="estado-vazio">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-4-1L3 20l1-5.5A8.5 8.5 0 1 1 21 11.5Z"/></svg>
      <p>Você não está atendendo nenhuma ocorrência no momento.</p>
      <p><a class="link-acao" href="ocorrencias.html?status=Aguardando">Ver ocorrências aguardando</a></p>
    </div>
  `;
}

function renderizarLista(container, lista) {
  container.innerHTML = `
    <div class="lista-atendimentos">
      ${lista.map((o) => itemAtendimento(o)).join('')}
    </div>
  `;
}

function itemAtendimento(o) {
  const ultima = o.mensagens && o.mensagens.length ? o.mensagens[o.mensagens.length - 1] : null;
  return `
    <a class="item-atendimento" href="ocorrencia.html?id=${o.id}">
      <div class="avatar">${iniciais(o.cidadao.nome)}</div>
      <div class="item-atendimento__corpo">
        <div class="item-atendimento__topo">
          <span class="item-atendimento__nome">${o.cidadao.nome}</span>
          <span class="item-atendimento__numero">${o.id}</span>
        </div>
        <div class="item-atendimento__ultima-mensagem">
          ${ultima ? escaparHtml(ultima.texto) : 'Nenhuma mensagem ainda — ' + o.tipo}
        </div>
      </div>
      <div class="item-atendimento__meta">
        ${o.naoLidas > 0 ? '<span class="indicador-nao-lida" title="Novas mensagens"></span>' : ''}
      </div>
    </a>
  `;
}

function escaparHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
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
    if (confirm('Tem certeza que deseja encerrar sua sessão?')) encerrarSessao();
  });
}
