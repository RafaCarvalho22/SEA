/* =========================================================
   notificacoes.js
   Sistema de notificações (seções 17 e 18): sino na topbar, toasts e
   alerta destacado para ocorrências críticas recém-chegadas.
   Este script é incluído em todas as páginas internas.
   ========================================================= */

function inicializarNotificacoes() {
  garantirContainerDeToast();
  configurarSinoNotificacoes();
  atualizarContadorNotificacoes();

  // O backend só emite estes eventos pra quem deve recebê-los (sala do
  // setor / sala do próprio operador — ver backend/src/lib/socket.js),
  // então não precisamos refiltrar nada aqui.
  SeaSocket.on('notification', (dados) => {
    if (Preferencias.obterNotificacoesAtivas()) {
      exibirToast(dados.titulo, dados.texto, false, {
        ocorrenciaId: dados.ocorrenciaId,
        notificacaoId: dados.id,
      });
    }
    atualizarContadorNotificacoes();
  });

  SeaSocket.on('new_message', () => {
    atualizarContadorNotificacoes();
  });

  SeaSocket.on('new_occurrence', (dados) => {
    atualizarContadorNotificacoes();
    if (!Preferencias.obterNotificacoesAtivas()) return;
    if (dados.prioridade === 'Crítica') {
      exibirAlertaCritico(dados);
    } else {
      exibirToast('Nova ocorrência', `Uma nova ocorrência de ${dados.tipo} foi registrada.`, false, {
        ocorrenciaId: dados.id,
      });
    }
  });
}

function garantirContainerDeToast() {
  if (document.getElementById('toastContainer')) return;
  const div = document.createElement('div');
  div.id = 'toastContainer';
  div.className = 'toast-container';
  div.setAttribute('role', 'status');
  div.setAttribute('aria-live', 'polite');
  document.body.appendChild(div);
}

/**
 * Exibe um toast de notificação. Quando `opcoes.ocorrenciaId` é informado, o
 * toast fica clicável e leva o operador direto para a ocorrência — sem
 * precisar abrir o sino e procurar o item no painel (seção 17).
 */
function exibirToast(titulo, texto, critico = false, opcoes = {}) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const { ocorrenciaId = null, notificacaoId = null } = opcoes;

  const toast = document.createElement('div');
  toast.className = 'toast' + (critico ? ' toast--critico' : '');
  toast.innerHTML = `<strong>${critico ? '🚨 ' : '🔔 '}${titulo}</strong><p>${texto}</p>`;

  let remocaoAgendada = null;

  if (ocorrenciaId) {
    toast.classList.add('toast--clicavel');
    toast.setAttribute('role', 'button');
    toast.setAttribute('tabindex', '0');
    toast.title = 'Clique para abrir a ocorrência';

    const abrirOcorrencia = async (e) => {
      e.preventDefault();
      if (remocaoAgendada) clearTimeout(remocaoAgendada);
      if (notificacaoId) {
        try {
          await Api.marcarNotificacaoLida(notificacaoId);
          atualizarContadorNotificacoes();
        } catch (erro) {
          // Mesmo se falhar ao marcar como lida, o operador não deve
          // ficar preso: segue para a ocorrência normalmente.
        }
      }
      window.location.href = `ocorrencia.html?id=${ocorrenciaId}`;
    };

    toast.addEventListener('click', abrirOcorrencia);
    toast.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') abrirOcorrencia(e);
    });
  }

  container.appendChild(toast);

  remocaoAgendada = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity .25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 5000);
}

async function atualizarContadorNotificacoes() {
  const badge = document.getElementById('badgeNotificacoes');
  if (!badge) return;
  const notificacoes = await Api.buscarNotificacoes();
  const naoLidas = notificacoes.filter((n) => !n.lida).length;
  badge.textContent = naoLidas > 9 ? '9+' : String(naoLidas);
  badge.style.display = naoLidas > 0 ? 'flex' : 'none';
}

function configurarSinoNotificacoes() {
  const botao = document.getElementById('btnNotificacoes');
  if (!botao) return;

  async function alternarPainel(e) {
    e.preventDefault();
    e.stopPropagation();
    let painel = document.getElementById('painelNotificacoes');
    if (painel) {
      painel.remove();
      return;
    }
    painel = await montarPainelNotificacoes();
    botao.parentElement.style.position = 'relative';
    botao.parentElement.appendChild(painel);
  }

  botao.addEventListener('click', alternarPainel);

  // Link "Notificações" do menu lateral abre o mesmo painel do sino,
  // em vez de recarregar a página (seção 17).
  const linkMenu = document.getElementById('linkNotificacoesMenu');
  linkMenu?.addEventListener('click', async (e) => {
    await alternarPainel(e);
    // Fecha o menu lateral no mobile, se estiver aberto.
    document.getElementById('sidebar')?.classList.remove('aberta');
  });

  document.addEventListener('click', (e) => {
    const painel = document.getElementById('painelNotificacoes');
    if (painel && !painel.contains(e.target) && e.target !== botao && e.target !== linkMenu) {
      painel.remove();
    }
  });
}

async function montarPainelNotificacoes() {
  const notificacoes = await Api.buscarNotificacoes();

  const painel = document.createElement('div');
  painel.id = 'painelNotificacoes';
  painel.setAttribute('role', 'menu');
  painel.style.cssText = `
    position:absolute; top:46px; right:0; width:320px; max-height:380px;
    overflow-y:auto; background:var(--cor-branco); border:1px solid var(--cor-cinza-claro);
    border-radius:var(--raio-md); box-shadow:var(--sombra-elevada); z-index:50;`;

  if (notificacoes.length === 0) {
    painel.innerHTML = `<p style="padding:18px;color:var(--cor-texto-suave);font-size:0.8438rem;">Nenhuma notificação por aqui.</p>`;
    return painel;
  }

  const naoLidas = notificacoes.filter((n) => !n.lida).length;

  // O botão só aparece quando há o que marcar — senão seria um controle
  // que não faz nada, ocupando o topo do painel.
  const cabecalho = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;
      padding:12px 16px;border-bottom:1px solid var(--cor-cinza-claro);">
      <span style="font-weight:700;font-size:0.8438rem;">Notificações</span>
      ${naoLidas > 0
        ? `<button type="button" id="btnMarcarTodasLidas"
             style="border:none;background:none;padding:0;cursor:pointer;
             color:var(--cor-azul-primario);font-size:0.7812rem;font-weight:600;"
             title="Marcar todas as notificações como lidas">
             Marcar todas como lidas (${naoLidas})
           </button>`
        : ''}
    </div>`;

  painel.innerHTML = `
    ${cabecalho}
    ${notificacoes.map((n) => `
      <button data-id="${n.id}" data-ocorrencia="${n.ocorrenciaId || ''}"
        style="display:block;width:100%;text-align:left;border:none;background:${n.lida ? 'var(--cor-branco)' : 'var(--cor-azul-claro)'};
        padding:12px 16px;border-bottom:1px solid var(--cor-cinza-claro);font-size:0.8125rem;">
        <strong style="display:block;font-size:0.8125rem;">${iconePorTipo(n.tipo)} ${n.titulo}</strong>
        <span style="color:var(--cor-texto-suave);">${n.texto}</span>
      </button>
    `).join('')}
  `;

  painel.querySelector('#btnMarcarTodasLidas')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    const botao = e.currentTarget;
    botao.disabled = true;
    botao.textContent = 'Marcando...';
    try {
      await Api.marcarTodasNotificacoesLidas();
      await atualizarContadorNotificacoes();
      // Remonta o painel para a lista refletir o novo estado (itens
      // deixam de aparecer destacados como não lidos).
      const novoPainel = await montarPainelNotificacoes();
      painel.replaceWith(novoPainel);
    } catch (erro) {
      console.error('[notificacoes] falha ao marcar todas como lidas:', erro);
      botao.disabled = false;
      botao.textContent = 'Não foi possível. Tentar de novo';
    }
  });

  painel.querySelectorAll('button[data-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await Api.marcarNotificacaoLida(btn.dataset.id);
      const ocorrenciaId = btn.dataset.ocorrencia;
      if (ocorrenciaId) {
        window.location.href = `ocorrencia.html?id=${ocorrenciaId}`;
      } else {
        atualizarContadorNotificacoes();
        painel.remove();
      }
    });
  });

  return painel;
}

function iconePorTipo(tipo) {
  return {
    nova_ocorrencia: '🚨',
    nova_mensagem: '💬',
    ocorrencia_atribuida: '📌',
    ocorrencia_finalizada: '✅',
  }[tipo] || '🔔';
}

/** Alerta visual destacado para ocorrências críticas recém-chegadas (seção 18). */
function exibirAlertaCritico(dados) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay-modal';
  overlay.innerHTML = `
    <div class="modal" style="border-top:5px solid var(--cor-critico);">
      <h3 style="color:var(--cor-critico);">🚨 Nova ocorrência crítica</h3>
      <p style="margin-bottom:6px;"><strong>Tipo:</strong> ${dados.tipo}</p>
      <p style="margin-bottom:6px;"><strong>Local:</strong> ${dados.localizacao}</p>
      <p style="margin-bottom:18px;"><strong>Horário:</strong> ${dados.horario}</p>
      <div class="modal__acoes">
        <button class="botao botao--secundario" id="btnDepoisAlerta">Depois</button>
        <button class="botao botao--perigo" id="btnAtenderAgora">Atender agora</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  overlay.querySelector('#btnDepoisAlerta').addEventListener('click', () => overlay.remove());
  overlay.querySelector('#btnAtenderAgora').addEventListener('click', () => {
    window.location.href = `ocorrencia.html?id=${dados.id}`;
  });
}
