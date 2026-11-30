/* =========================================================
   auth.js
   Login do operador e utilitários de sessão.
   Preparado para futuramente consumir POST /api/auth/login de verdade
   — hoje a chamada Api.login() já cai no mock (ver api.js).
   ========================================================= */

/** Garante que existe uma sessão válida; caso contrário, volta ao login.
 *  Chamar no topo de toda página interna (dashboard, ocorrência, etc). */
function protegerPagina() {
  const token = localStorage.getItem('sea_token');
  if (!token) {
    window.location.replace('../login.html');
  }
}

/** Encerra a sessão do operador. `motivo` aparece na tela de login
 *  (hoje: 'inatividade'). */
function encerrarSessao(motivo) {
  localStorage.removeItem('sea_token');
  localStorage.removeItem('sea_operador');
  localStorage.removeItem(CHAVE_ULTIMA_ATIVIDADE);
  window.location.href = motivo ? `../login.html?motivo=${motivo}` : '../login.html';
}

// ---------- Encerramento por inatividade ----------
// O painel fica aberto em estação compartilhada da central: sessão
// esquecida aberta é acesso de quem senta depois. A contagem é por
// atividade real do operador (teclado, clique, toque, rolagem) e o
// marcador fica no localStorage, para valer entre abas e sobreviver à
// navegação entre páginas.
//
// ATENÇÃO: isto é proteção de tela, não de servidor — o token JWT
// continua válido pelo tempo do backend (JWT_EXPIRES_IN, hoje 12h).
// Para encurtar de verdade, reduza também essa variável no backend.

const CHAVE_ULTIMA_ATIVIDADE = 'sea_ultima_atividade';
/** Tempo total sem atividade até a sessão cair. */
const MINUTOS_ATE_EXPIRAR = 30;
/** Quanto antes de expirar o aviso aparece, dando chance de continuar. */
const MINUTOS_DE_AVISO = 2;

const MS_ATE_EXPIRAR = MINUTOS_ATE_EXPIRAR * 60 * 1000;
const MS_DO_AVISO = (MINUTOS_ATE_EXPIRAR - MINUTOS_DE_AVISO) * 60 * 1000;

let avisoInatividadeAberto = false;

function registrarAtividade() {
  localStorage.setItem(CHAVE_ULTIMA_ATIVIDADE, String(Date.now()));
  if (avisoInatividadeAberto) fecharAvisoInatividade();
}

function fecharAvisoInatividade() {
  document.getElementById('overlayInatividade')?.remove();
  avisoInatividadeAberto = false;
}

function mostrarAvisoInatividade(segundosRestantes) {
  if (avisoInatividadeAberto) {
    const contador = document.getElementById('contadorInatividade');
    if (contador) contador.textContent = segundosRestantes;
    return;
  }
  avisoInatividadeAberto = true;

  const overlay = document.createElement('div');
  overlay.className = 'overlay-modal';
  overlay.id = 'overlayInatividade';
  overlay.innerHTML = `
    <div class="modal" role="alertdialog" aria-modal="true">
      <h3>Sua sessão vai encerrar</h3>
      <p>Sem atividade há um tempo. Por segurança, a sessão será encerrada em
         <strong id="contadorInatividade">${segundosRestantes}</strong> segundos.</p>
      <div class="modal__acoes">
        <button class="botao botao--secundario" id="btnSairAgora">Sair agora</button>
        <button class="botao botao--primario" id="btnContinuarConectado">Continuar conectado</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  // Clicar no botão é atividade: o próprio registrarAtividade fecha o aviso.
  document.getElementById('btnContinuarConectado').addEventListener('click', registrarAtividade);
  document.getElementById('btnSairAgora').addEventListener('click', () => encerrarSessao());
}

function iniciarControleDeInatividade() {
  if (!localStorage.getItem('sea_token')) return;

  // Sessão já vencida enquanto a aba estava fechada/em segundo plano.
  const ultima = Number(localStorage.getItem(CHAVE_ULTIMA_ATIVIDADE) || 0);
  if (ultima && Date.now() - ultima > MS_ATE_EXPIRAR) {
    encerrarSessao('inatividade');
    return;
  }
  registrarAtividade();

  ['click', 'keydown', 'mousedown', 'touchstart', 'scroll', 'input'].forEach((evento) => {
    document.addEventListener(evento, registrarAtividade, { passive: true });
  });

  setInterval(() => {
    const inativoHa = Date.now() - Number(localStorage.getItem(CHAVE_ULTIMA_ATIVIDADE) || Date.now());
    if (inativoHa >= MS_ATE_EXPIRAR) {
      encerrarSessao('inatividade');
    } else if (inativoHa >= MS_DO_AVISO) {
      mostrarAvisoInatividade(Math.ceil((MS_ATE_EXPIRAR - inativoHa) / 1000));
    }
  }, 5000);
}
document.addEventListener('DOMContentLoaded', iniciarControleDeInatividade);

// ---------- Utilitários comuns às páginas internas ----------
// Versões padrão, disponíveis em toda página que carrega auth.js. As
// páginas antigas ainda declaram as suas próprias (carregadas depois,
// elas prevalecem); as páginas novas (logs, coordenação) usam estas.

function configurarMenuMobile() {
  const botao = document.getElementById('btnMenuMobile');
  const sidebar = document.getElementById('sidebar');
  botao?.addEventListener('click', () => sidebar?.classList.toggle('aberta'));
}

function configurarLogout() {
  document.getElementById('btnSair')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (confirm('Tem certeza que deseja encerrar sua sessão?')) encerrarSessao();
  });
}

/** Itens de menu restritos a coordenador: Coordenação, Dashboard e Logs. */
const LINKS_SO_COORDENADOR = ['linkCoordenacaoMenu', 'linkDashboardMenu', 'linkLogsMenu'];

function alternarMenusDeCoordenador(ehCoordenador) {
  LINKS_SO_COORDENADOR.forEach((id) => {
    const link = document.getElementById(id);
    if (!link) return;
    (link.closest('li') || link).classList.toggle('oculto', !ehCoordenador);
  });
}

/** Mostra os itens restritos só para coordenador. Usa o dado salvo no
 *  login para não piscar, e confirma com o servidor (a função pode ter
 *  mudado desde o login). Esconder menu é conveniência — quem protege
 *  de verdade é o backend (ver middlewares/exigirCoordenador.js). */
function mostrarMenusDeCoordenador() {
  let salvo = null;
  try {
    salvo = JSON.parse(localStorage.getItem('sea_operador') || 'null');
  } catch (_) {}
  alternarMenusDeCoordenador(salvo?.papel === 'coordenador');

  if (typeof Api === 'undefined' || !localStorage.getItem('sea_token')) return;
  Api.buscarOperadorAtual()
    .then((eu) => {
      alternarMenusDeCoordenador(eu?.papel === 'coordenador');
      localStorage.setItem('sea_operador', JSON.stringify({ ...(salvo || {}), ...eu }));
    })
    .catch(() => {});
}
document.addEventListener('DOMContentLoaded', mostrarMenusDeCoordenador);

/** Usar no topo de uma página restrita: manda quem não é coordenador
 *  para a tela de Ocorrências. Resolve true quando pode continuar. */
async function exigirCoordenadorNaPagina() {
  try {
    const eu = await Api.buscarOperadorAtual();
    if (eu?.papel === 'coordenador') return true;
  } catch (_) {}
  window.location.replace('ocorrencias.html');
  return false;
}

// ---------- Lógica exclusiva da tela de login ----------

/** Explica por que o operador voltou à tela de login. */
function mostrarMotivoDaSaida() {
  const caixa = document.getElementById('loginErro');
  if (!caixa) return;
  const motivo = new URLSearchParams(window.location.search).get('motivo');
  if (motivo !== 'inatividade') return;
  caixa.textContent = 'Sua sessão foi encerrada por inatividade. Entre novamente para continuar.';
  caixa.classList.add('visivel');
}
document.addEventListener('DOMContentLoaded', mostrarMotivoDaSaida);
(function inicializarLogin() {
  const form = document.getElementById('formLogin');
  if (!form) return; // este script também é incluído em outras páginas indiretamente


  async function aoEnviarLogin(evento) {
    evento.preventDefault();

    const email = document.getElementById('campoEmail').value.trim();
    const senha = document.getElementById('campoSenha').value;
    const btn = document.getElementById('btnEntrar');
    const erroBox = document.getElementById('loginErro');

    erroBox.classList.remove('visivel');
    btn.disabled = true;
    btn.textContent = 'Entrando...';

    try {
      console.log('🔐 Tentando realizar login...');
      const resposta = await Api.login(email, senha);
      console.log('✅ Login realizado com sucesso');
      localStorage.setItem('sea_token', resposta.token);
      localStorage.setItem('sea_operador', JSON.stringify(resposta.operador));
      // Dashboard é restrito à coordenação; operador comum já entra na
      // tela de Ocorrências, que é onde ele trabalha.
      window.location.href =
        resposta.operador?.papel === 'coordenador' ? 'pages/dashboard.html' : 'pages/ocorrencias.html';
    } catch (erro) {
      console.error('❌ Erro no login:', erro);
      erroBox.textContent = erro.message || 'Não foi possível entrar. Tente novamente.';
      erroBox.classList.add('visivel');
      btn.disabled = false;
      btn.textContent = 'Entrar';
    }
  }
  form.addEventListener('submit', aoEnviarLogin);
  document.getElementById('linkEsqueciSenha')?.addEventListener('click', (e) => {
    e.preventDefault();
    alert('Para redefinir sua senha, entre em contato com o administrador da central SEA.');
  });
})();
