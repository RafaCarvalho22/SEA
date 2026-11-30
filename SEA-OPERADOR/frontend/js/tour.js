/* =========================================================
   tour.js
   Guia de primeiros passos do painel do operador.

   - Aparece sozinho no PRIMEIRO login de cada operador (neste navegador).
   - Depois, só quando o operador clica no botão "?" do topo da página.
   - Destaca os itens reais da tela (menu, notificações, perfil...) e
     pula os que o operador não vê (ex.: Dashboard, Coordenação e Logs,
     que são só de coordenador).
   - Acessível: navegação por teclado (setas, Enter, Esc), foco no
     botão de avançar e textos lidos por leitores de tela.
   ========================================================= */

(function () {
  'use strict';

  const PREFIXO_CHAVE = 'sea_tour_painel_visto_';

  const TEXTOS = {
    'pt-BR': {
      botaoAjuda: 'Como usar o painel',
      anterior: 'Voltar',
      proximo: 'Próximo',
      concluir: 'Concluir',
      pular: 'Pular',
      de: 'de',
      passos: {
        boasVindas: ['Bem-vindo ao painel do SEA', 'Este guia rápido mostra onde fica cada parte do painel. Você pode sair a qualquer momento e rever depois pelo botão de ajuda (?) no topo da página.'],
        ocorrencias: ['Ocorrências', 'Aqui chegam os pedidos de ajuda feitos pelos cidadãos no app. Abra uma ocorrência para ver os detalhes, a localização no mapa e assumir o atendimento.'],
        atendimento: ['Em atendimento', 'As ocorrências que você assumiu ficam aqui. É onde você conversa com o cidadão pelo chat e finaliza o atendimento.'],
        historico: ['Histórico', 'Ocorrências finalizadas e canceladas, para consulta posterior.'],
        dashboard: ['Dashboard', 'Indicadores e gráficos da central: atendimentos por período, por operador, por tipo e por área. Visível só para coordenadores.'],
        coordenacao: ['Coordenação', 'Gerencie os operadores e setores da central e acompanhe as suspensões de usuários do app.'],
        logs: ['Logs', 'Registro das atividades do sistema, útil para auditoria e para investigar problemas.'],
        notificacoes: ['Notificações', 'O sino avisa em tempo real sobre novas ocorrências e mensagens. O número mostra quantas ainda não foram lidas.'],
        perfil: ['Seu perfil', 'Seus dados e suas preferências de uso do painel.'],
        ajuda: ['Ver este guia de novo', 'Sempre que quiser rever o passo a passo, clique neste botão.'],
        sair: ['Sair', 'Ao terminar o turno, saia do painel. Por segurança, a sessão também é encerrada após 30 minutos sem atividade.'],
      },
    },
    'en-US': {
      botaoAjuda: 'How to use the dashboard',
      anterior: 'Back',
      proximo: 'Next',
      concluir: 'Done',
      pular: 'Skip',
      de: 'of',
      passos: {
        boasVindas: ['Welcome to the SEA dashboard', 'This quick guide shows where each part of the dashboard is. You can leave at any time and see it again with the help button (?) at the top of the page.'],
        ocorrencias: ['Incidents', 'Help requests made by citizens in the app arrive here. Open an incident to see the details, the location on the map and take over the case.'],
        atendimento: ['In progress', 'The incidents you took over are listed here. This is where you chat with the citizen and close the case.'],
        historico: ['History', 'Finished and cancelled incidents, for later reference.'],
        dashboard: ['Dashboard', 'Indicators and charts for the center: cases by period, operator, type and area. Visible to coordinators only.'],
        coordenacao: ['Coordination', 'Manage the center\'s operators and sectors and follow app user suspensions.'],
        logs: ['Logs', 'Record of system activity, useful for auditing and troubleshooting.'],
        notificacoes: ['Notifications', 'The bell warns you in real time about new incidents and messages. The number shows how many are still unread.'],
        perfil: ['Your profile', 'Your details and your dashboard preferences.'],
        ajuda: ['See this guide again', 'Whenever you want to review the walkthrough, click this button.'],
        sair: ['Sign out', 'When your shift ends, sign out of the dashboard. For security, the session also ends after 30 minutes without activity.'],
      },
    },
  };

  // Ordem dos passos. Sem "alvo" = cartão no centro da tela.
  const PASSOS = [
    { id: 'boasVindas' },
    { id: 'ocorrencias', alvo: '.nav-menu a[href="ocorrencias.html"]' },
    { id: 'atendimento', alvo: '.nav-menu a[href="atendimento.html"]' },
    { id: 'historico', alvo: '.nav-menu a[href="historico.html"]' },
    { id: 'dashboard', alvo: '#linkDashboardMenu' },
    { id: 'coordenacao', alvo: '#linkCoordenacaoMenu' },
    { id: 'logs', alvo: '#linkLogsMenu' },
    { id: 'notificacoes', alvo: '#btnNotificacoes' },
    { id: 'perfil', alvo: '.topbar__operador' },
    { id: 'ajuda', alvo: '#btnTourAjuda' },
    { id: 'sair', alvo: '#btnSair' },
  ];

  let estado = null;

  function textos() {
    const idioma = (window.I18n && typeof I18n.obterIdioma === 'function') ? I18n.obterIdioma() : 'pt-BR';
    return TEXTOS[idioma] || TEXTOS['pt-BR'];
  }

  function operadorAtual() {
    try { return JSON.parse(localStorage.getItem('sea_operador') || 'null'); } catch (e) { return null; }
  }

  function chaveVisto() {
    const op = operadorAtual();
    return op && op.id != null ? PREFIXO_CHAVE + op.id : null;
  }

  // ---------- estilos (injetados uma vez) ----------
  function injetarEstilos() {
    if (document.getElementById('seaTourEstilos')) return;
    const css = document.createElement('style');
    css.id = 'seaTourEstilos';
    css.textContent = `
      .sea-tour-bloqueio { position: fixed; inset: 0; z-index: 10000; background: transparent; }
      .sea-tour-bloqueio.sem-alvo { background: rgba(0, 0, 0, 0.6); }
      .sea-tour-destaque {
        position: fixed; z-index: 10001; pointer-events: none; border-radius: 10px;
        box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.6), 0 0 0 3px var(--cor-azul-primario, #1E4E4C);
        transition: all 0.2s ease;
      }
      .sea-tour-cartao {
        position: fixed; z-index: 10002; width: min(360px, calc(100vw - 32px));
        background: var(--cor-branco, #fff); color: var(--cor-texto, #1A2B2A);
        border-radius: 14px; padding: 18px 18px 14px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
        font-family: inherit; line-height: 1.45;
      }
      .sea-tour-cartao h3 { margin: 0 0 6px; font-size: 1.05rem; }
      .sea-tour-cartao p { margin: 0 0 14px; color: var(--cor-texto-suave, #5B6B6A); font-size: 0.95rem; }
      .sea-tour-rodape { display: flex; align-items: center; gap: 8px; }
      .sea-tour-progresso { font-size: 0.8rem; color: var(--cor-texto-suave, #5B6B6A); margin-right: auto; }
      .sea-tour-cartao button {
        border: 0; border-radius: 8px; padding: 8px 14px; font: inherit; font-size: 0.9rem; cursor: pointer;
      }
      .sea-tour-pular { background: transparent; color: var(--cor-texto-suave, #5B6B6A); text-decoration: underline; padding: 8px 4px !important; }
      .sea-tour-voltar { background: transparent; color: var(--cor-azul-primario, #1E4E4C); border: 1px solid currentColor !important; }
      .sea-tour-proximo { background: var(--cor-azul-primario, #1E4E4C); color: #fff; font-weight: 600; }
      .sea-tour-cartao button:focus-visible { outline: 3px solid var(--cor-azul-claro, #7CC1BC); outline-offset: 2px; }
      #btnTourAjuda { font-weight: 700; }
    `;
    document.head.appendChild(css);
  }

  // ---------- botão "?" no topo ----------
  function criarBotaoAjuda() {
    if (document.getElementById('btnTourAjuda')) return;
    const acoes = document.querySelector('.topbar__acoes');
    if (!acoes) return;
    const tx = textos();
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'btn-icone';
    botao.id = 'btnTourAjuda';
    botao.title = tx.botaoAjuda;
    botao.setAttribute('aria-label', tx.botaoAjuda);
    botao.innerHTML = '<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>';
    botao.addEventListener('click', () => iniciar());
    const sino = document.getElementById('btnNotificacoes');
    acoes.insertBefore(botao, sino || acoes.firstChild);
  }

  // ---------- utilidades de posição ----------
  function visivel(el) {
    if (!el) return false;
    if (el.closest('.oculto')) return false;
    const estilo = window.getComputedStyle(el);
    return estilo.display !== 'none' && estilo.visibility !== 'hidden';
  }

  function passosDisponiveis() {
    return PASSOS.filter((p) => !p.alvo || visivel(document.querySelector(p.alvo)));
  }

  // No celular o menu lateral fica escondido: abre para os passos do
  // menu e fecha de novo para os passos do topo. Retorna true quando
  // mexeu no menu (para esperar a animação antes de posicionar).
  function garantirMenuAberto(el) {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return false;
    if (!el || !sidebar.contains(el)) {
      if (estado.abriuMenu) {
        sidebar.classList.remove('aberta');
        estado.abriuMenu = false;
        return true;
      }
      return false;
    }
    const r = el.getBoundingClientRect();
    const foraDaTela = r.width === 0 || r.right <= 0 || r.left >= window.innerWidth;
    if (foraDaTela && !sidebar.classList.contains('aberta')) {
      sidebar.classList.add('aberta');
      estado.abriuMenu = true;
      return true;
    }
    return false;
  }

  function posicionar() {
    if (!estado) return;
    const passo = estado.passos[estado.indice];
    const cartao = estado.cartao;
    const destaque = estado.destaque;
    const el = passo.alvo ? document.querySelector(passo.alvo) : null;
    const margem = 12;

    if (!el) {
      destaque.style.display = 'none';
      estado.bloqueio.classList.add('sem-alvo');
      cartao.style.left = Math.max(16, (window.innerWidth - cartao.offsetWidth) / 2) + 'px';
      cartao.style.top = Math.max(16, (window.innerHeight - cartao.offsetHeight) / 2) + 'px';
      return;
    }

    estado.bloqueio.classList.remove('sem-alvo');
    const r = el.getBoundingClientRect();
    const folga = 6;
    destaque.style.display = 'block';
    destaque.style.left = (r.left - folga) + 'px';
    destaque.style.top = (r.top - folga) + 'px';
    destaque.style.width = (r.width + folga * 2) + 'px';
    destaque.style.height = (r.height + folga * 2) + 'px';

    const cw = cartao.offsetWidth;
    const ch = cartao.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left;
    let top;

    if (r.right + margem + cw <= vw - 8) {          // à direita (itens do menu lateral)
      left = r.right + margem;
      top = r.top + r.height / 2 - ch / 2;
    } else if (r.bottom + margem + ch <= vh - 8) {  // abaixo (itens do topo)
      left = r.left + r.width / 2 - cw / 2;
      top = r.bottom + margem;
    } else if (r.top - margem - ch >= 8) {          // acima
      left = r.left + r.width / 2 - cw / 2;
      top = r.top - margem - ch;
    } else {                                        // sem espaço: centro
      left = (vw - cw) / 2;
      top = (vh - ch) / 2;
    }
    cartao.style.left = Math.min(Math.max(8, left), vw - cw - 8) + 'px';
    cartao.style.top = Math.min(Math.max(8, top), vh - ch - 8) + 'px';
  }

  // ---------- renderização ----------
  function mostrarPasso() {
    const tx = textos();
    const total = estado.passos.length;
    const passo = estado.passos[estado.indice];
    const [titulo, descricao] = tx.passos[passo.id];
    const ultimo = estado.indice === total - 1;

    estado.cartao.innerHTML = `
      <h3 id="seaTourTitulo">${titulo}</h3>
      <p id="seaTourTexto">${descricao}</p>
      <div class="sea-tour-rodape">
        <span class="sea-tour-progresso" aria-hidden="true">${estado.indice + 1} ${tx.de} ${total}</span>
        ${ultimo ? '' : `<button type="button" class="sea-tour-pular">${tx.pular}</button>`}
        ${estado.indice > 0 ? `<button type="button" class="sea-tour-voltar">${tx.anterior}</button>` : ''}
        <button type="button" class="sea-tour-proximo">${ultimo ? tx.concluir : tx.proximo}</button>
      </div>`;

    estado.cartao.querySelector('.sea-tour-proximo').addEventListener('click', avancar);
    estado.cartao.querySelector('.sea-tour-voltar')?.addEventListener('click', voltar);
    estado.cartao.querySelector('.sea-tour-pular')?.addEventListener('click', encerrar);

    const el = passo.alvo ? document.querySelector(passo.alvo) : null;
    const abriu = garantirMenuAberto(el);
    if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    // Se o menu lateral acabou de abrir (celular), espera a animação.
    setTimeout(() => {
      posicionar();
      estado.cartao.querySelector('.sea-tour-proximo').focus();
    }, abriu ? 320 : 0);
  }

  function avancar() {
    if (estado.indice < estado.passos.length - 1) {
      estado.indice += 1;
      mostrarPasso();
    } else {
      encerrar();
    }
  }

  function voltar() {
    if (estado.indice > 0) {
      estado.indice -= 1;
      mostrarPasso();
    }
  }

  function aoTeclar(evento) {
    if (!estado) return;
    if (evento.key === 'Escape') { evento.preventDefault(); encerrar(); }
    else if (evento.key === 'ArrowRight') { evento.preventDefault(); avancar(); }
    else if (evento.key === 'ArrowLeft') { evento.preventDefault(); voltar(); }
    else if (evento.key === 'Tab') {
      // Mantém o foco dentro do cartão enquanto o tour está aberto.
      const botoes = Array.from(estado.cartao.querySelectorAll('button'));
      if (!botoes.length) return;
      const primeiro = botoes[0];
      const ultimo = botoes[botoes.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) { evento.preventDefault(); ultimo.focus(); }
      else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro.focus(); }
    }
  }

  function encerrar() {
    if (!estado) return;
    const chave = chaveVisto();
    if (chave) localStorage.setItem(chave, new Date().toISOString());
    if (estado.abriuMenu) document.getElementById('sidebar')?.classList.remove('aberta');
    window.removeEventListener('resize', posicionar);
    window.removeEventListener('scroll', posicionar, true);
    document.removeEventListener('keydown', aoTeclar, true);
    estado.raiz.remove();
    estado = null;
    document.getElementById('btnTourAjuda')?.focus();
  }

  function iniciar() {
    if (estado) return;
    injetarEstilos();
    criarBotaoAjuda();

    const passos = passosDisponiveis();
    if (!passos.length) return;

    const raiz = document.createElement('div');
    raiz.id = 'seaTour';
    const bloqueio = document.createElement('div');
    bloqueio.className = 'sea-tour-bloqueio';
    const destaque = document.createElement('div');
    destaque.className = 'sea-tour-destaque';
    const cartao = document.createElement('div');
    cartao.className = 'sea-tour-cartao';
    cartao.setAttribute('role', 'dialog');
    cartao.setAttribute('aria-modal', 'true');
    cartao.setAttribute('aria-labelledby', 'seaTourTitulo');
    cartao.setAttribute('aria-describedby', 'seaTourTexto');
    cartao.setAttribute('aria-live', 'polite');

    raiz.append(bloqueio, destaque, cartao);
    document.body.appendChild(raiz);

    estado = { passos, indice: 0, raiz, bloqueio, destaque, cartao, abriuMenu: false };

    window.addEventListener('resize', posicionar);
    window.addEventListener('scroll', posicionar, true);
    document.addEventListener('keydown', aoTeclar, true);
    mostrarPasso();
  }

  // ---------- início automático no primeiro login ----------
  document.addEventListener('DOMContentLoaded', () => {
    injetarEstilos();
    criarBotaoAjuda();

    const chave = chaveVisto();
    if (!localStorage.getItem('sea_token') || !chave || localStorage.getItem(chave)) return;

    // Espera o painel terminar de montar o menu (os itens de coordenador
    // aparecem depois de consultar a API).
    setTimeout(() => {
      if (!document.getElementById('overlayInatividade')) iniciar();
    }, 1200);
  });

  // Permite abrir o tour por outros scripts, se necessário.
  window.SeaTour = { iniciar };
})();
