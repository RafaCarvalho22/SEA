/* =========================================================
   perfil.js
   Página "Meu perfil" (seção 19) e fluxo de logout com confirmação
   (seção 20).
   ========================================================= */

protegerPagina();

document.addEventListener('DOMContentLoaded', async () => {
  inicializarNotificacoes();
  configurarMenuMobile();
  configurarLogout();
  await carregarPerfil();
  configurarFormulario();
  configurarBotoesExtras();
  configurarAbas();
  configurarConfiguracoes();
});

async function carregarPerfil() {
  const operador = await Api.buscarOperadorAtual();
  if (!operador) return;

  document.getElementById('nomeOperadorTopo').textContent = operador.nome;
  document.getElementById('avatarOperador').textContent = iniciais(operador.nome);
  document.getElementById('avatarGrande').textContent = iniciais(operador.nome);
  document.getElementById('nomeExibicao').textContent = operador.nome;
  document.getElementById('cargoExibicao').textContent = `${operador.cargo} — Matrícula ${operador.matricula}`;

  document.getElementById('campoNome').value = operador.nome;
  document.getElementById('campoEmailPerfil').value = operador.email;
  document.getElementById('campoMatricula').value = operador.matricula;
  document.getElementById('campoCargo').value = operador.cargo;
  document.getElementById('campoSetor').value = operador.setor || 'Não definido';
}

function iniciais(nomeCompleto) {
  const partes = nomeCompleto.trim().split(' ');
  return ((partes[0]?.[0] || '') + (partes[partes.length - 1]?.[0] || '')).toUpperCase();
}

function configurarFormulario() {
  document.getElementById('formPerfil').addEventListener('submit', async (e) => {
    e.preventDefault();
    await Api.atualizarPerfil({
      nome: document.getElementById('campoNome').value.trim(),
      email: document.getElementById('campoEmailPerfil').value.trim(),
    });
    exibirToast('Perfil atualizado', 'Suas informações foram salvas com sucesso.', false);
    await carregarPerfil();
  });
}

function configurarBotoesExtras() {
  document.getElementById('btnAlterarSenha').addEventListener('click', () => {
    alert('Para alterar sua senha, entre em contato com o administrador da central SEA.');
  });
}

function configurarMenuMobile() {
  const botao = document.getElementById('btnMenuMobile');
  const sidebar = document.getElementById('sidebar');
  botao?.addEventListener('click', () => sidebar.classList.toggle('aberta'));
}

// Esta página usa um modal de confirmação em vez de confirm() nativo,
// como uma segunda forma de demonstrar o padrão (seção 20).
function configurarLogout() {
  const modal = document.getElementById('modalLogout');

  const abrirModal = (e) => { e.preventDefault(); modal.classList.remove('oculto'); };

  document.getElementById('btnSair')?.addEventListener('click', abrirModal);
  document.getElementById('btnSairPerfil')?.addEventListener('click', abrirModal);

  document.getElementById('btnCancelarLogout')?.addEventListener('click', () => modal.classList.add('oculto'));
  document.getElementById('btnConfirmarLogout')?.addEventListener('click', () => encerrarSessao());
}

// ---------- Abas (Perfil / Configurações) ----------

function configurarAbas() {
  const tabPerfil = document.getElementById('tabPerfil');
  const tabConfig = document.getElementById('tabConfiguracoes');
  const abaPerfil = document.getElementById('abaPerfil');
  const abaConfig = document.getElementById('abaConfiguracoes');

  tabPerfil.addEventListener('click', () => {
    tabPerfil.classList.add('ativa');
    tabConfig.classList.remove('ativa');
    abaPerfil.classList.remove('oculto');
    abaConfig.classList.add('oculto');
  });

  tabConfig.addEventListener('click', () => {
    tabConfig.classList.add('ativa');
    tabPerfil.classList.remove('ativa');
    abaConfig.classList.remove('oculto');
    abaPerfil.classList.add('oculto');
  });
}

// ---------- Configurações (tema, acessibilidade, notificações, idioma, ajuda, versão) ----------

function configurarConfiguracoes() {
  const campoTema = document.getElementById('configTema');
  const campoFonte = document.getElementById('configFonte');
  const campoContraste = document.getElementById('configContraste');
  const campoReduzirMovimento = document.getElementById('configReduzirMovimento');
  const campoNotificacoes = document.getElementById('configNotificacoes');
  const campoIdioma = document.getElementById('configIdioma');
  const campoIdiomaChat = document.getElementById('configIdiomaChat');

  // Carrega o estado atual de cada preferência (salva no localStorage).
  campoTema.value = Preferencias.obterTema();
  campoFonte.value = Preferencias.obterFonte();
  campoContraste.checked = Preferencias.obterContraste() === 'alto';
  campoReduzirMovimento.checked = Preferencias.obterReduzirMovimento();
  campoNotificacoes.checked = Preferencias.obterNotificacoesAtivas();
  campoIdioma.value = Preferencias.obterIdioma();

  // O idioma do chat fica no servidor (e não só no navegador): é ele que
  // decide para qual idioma as mensagens do cidadão são traduzidas,
  // inclusive quando este operador não está com o painel aberto.
  Api.buscarOperadorAtual()
    .then((eu) => {
      if (eu?.idiomaChat) {
        campoIdiomaChat.value = eu.idiomaChat;
        campoIdiomaChat.dataset.valorAnterior = eu.idiomaChat;
      }
    })
    .catch(() => {});

  campoIdiomaChat.addEventListener('change', async () => {
    const anterior = campoIdiomaChat.dataset.valorAnterior || 'pt-BR';
    try {
      await Api.atualizarPerfil({ idiomaChat: campoIdiomaChat.value });
      campoIdiomaChat.dataset.valorAnterior = campoIdiomaChat.value;
    } catch (erro) {
      // Sem conseguir salvar, volta ao valor anterior: deixar o seletor
      // mostrando algo que o servidor não registrou faria o operador
      // achar que as mensagens já estão vindo traduzidas.
      campoIdiomaChat.value = anterior;
      alert(erro.message || 'Não foi possível salvar o idioma das mensagens.');
    }
  });
  document.getElementById('versaoApp').textContent = `Versão ${VERSAO_APP}`;

  campoTema.addEventListener('change', () => {
    Preferencias.definirTema(campoTema.value);
  });

  // Select e botões A−/A+ mexem na mesma preferência; esta função
  // mantém os três em sincronia e desativa o botão na ponta da escala.
  const btnDiminuirFonte = document.getElementById('btnDiminuirFonte');
  const btnAumentarFonte = document.getElementById('btnAumentarFonte');
  function sincronizarControleFonte() {
    const nivel = Preferencias.obterFonte();
    const indice = Preferencias.NIVEIS_FONTE.indexOf(nivel);
    campoFonte.value = nivel;
    btnDiminuirFonte.disabled = indice <= 0;
    btnAumentarFonte.disabled = indice >= Preferencias.NIVEIS_FONTE.length - 1;
  }
  sincronizarControleFonte();

  campoFonte.addEventListener('change', () => {
    Preferencias.definirFonte(campoFonte.value);
    sincronizarControleFonte();
  });
  btnDiminuirFonte.addEventListener('click', () => {
    Preferencias.ajustarFonte(-1);
    sincronizarControleFonte();
  });
  btnAumentarFonte.addEventListener('click', () => {
    Preferencias.ajustarFonte(+1);
    sincronizarControleFonte();
  });

  campoContraste.addEventListener('change', () => {
    Preferencias.definirContraste(campoContraste.checked ? 'alto' : 'normal');
  });

  campoReduzirMovimento.addEventListener('change', () => {
    Preferencias.definirReduzirMovimento(campoReduzirMovimento.checked);
  });

  campoNotificacoes.addEventListener('change', () => {
    Preferencias.definirNotificacoesAtivas(campoNotificacoes.checked);
  });

  campoIdioma.addEventListener('change', () => {
    // Espanhol ainda não tem dicionário; aceitar levaria o painel a ficar
    // em português dizendo que está em espanhol.
    if (!I18n.IDIOMAS.includes(campoIdioma.value)) {
      alert('Esse idioma ainda não está disponível — em breve! Voltando para Português (Brasil).');
      campoIdioma.value = Preferencias.obterIdioma();
      return;
    }
    Preferencias.definirIdioma(campoIdioma.value);
  });

  document.getElementById('btnEnviarFeedback').addEventListener('click', () => {
    const nome = document.getElementById('campoNome').value || 'Operador';
    const matricula = document.getElementById('campoMatricula').value || '';
    const assunto = encodeURIComponent(`Feedback SEA — ${nome} (matrícula ${matricula})`);
    const corpo = encodeURIComponent(
      `Nome: ${nome}\nMatrícula: ${matricula}\nVersão: ${VERSAO_APP}\n\nDescreva aqui sua sugestão ou o problema encontrado:\n`
    );
    window.location.href = `mailto:suporte@sea.gov.br?subject=${assunto}&body=${corpo}`;
  });
}
