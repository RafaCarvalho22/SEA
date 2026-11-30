/* =========================================================
   coordenacao.js
   Tela do COORDENADOR DE SETOR:
     - Operadores do setor: adicionar, mudar de setor, remover.
     - Usuários do app: suspender (com motivo), liberar, remover.
   O backend confere tudo de novo (ver coordenacao.controller.js):
   esconder botões aqui é só conveniência, não segurança.
   ========================================================= */

protegerPagina();

let setoresDisponiveis = [];
let meuId = null;
let temporizadorBusca = null;

document.addEventListener('DOMContentLoaded', async () => {
  inicializarNotificacoes();
  configurarMenuMobile();
  configurarLogout();

  const eu = await Api.buscarOperadorAtual().catch(() => null);
  if (eu) {
    document.getElementById('nomeOperadorTopo').textContent = eu.nome;
    document.getElementById('avatarOperador').textContent = iniciais(eu.nome);
  }

  if (!eu || eu.papel !== 'coordenador') {
    document.getElementById('avisoSemPermissao').classList.remove('oculto');
    return;
  }
  meuId = eu.id;
  document.getElementById('conteudoCoordenacao').classList.remove('oculto');

  configurarAbas();
  configurarFormNovoOperador();
  configurarFiltrosUsuarios();
  await carregarOperadores();
});

function iniciais(nome) {
  const p = nome.trim().split(' ');
  return ((p[0]?.[0] || '') + (p[p.length - 1]?.[0] || '')).toUpperCase();
}

function escaparHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto ?? '';
  return div.innerHTML;
}

// ---------------------------------------------------------------------
// Abas
// ---------------------------------------------------------------------
function configurarAbas() {
  document.querySelectorAll('.aba-coordenacao').forEach((botao) => {
    botao.addEventListener('click', () => {
      document.querySelectorAll('.aba-coordenacao').forEach((b) => {
        b.classList.toggle('ativa', b === botao);
        b.setAttribute('aria-selected', String(b === botao));
      });
      const aba = botao.dataset.aba;
      document.getElementById('abaOperadores').classList.toggle('oculto', aba !== 'operadores');
      document.getElementById('abaUsuarios').classList.toggle('oculto', aba !== 'usuarios');
      if (aba === 'usuarios') carregarUsuarios();
    });
  });
}

// ---------------------------------------------------------------------
// Modais (confirmação e motivo) — reaproveitam .overlay-modal/.modal
// ---------------------------------------------------------------------

/** Confirmação simples. Resolve true/false. */
function confirmar(titulo, texto, rotuloConfirmar, perigo = true) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'overlay-modal';
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <h3>${escaparHtml(titulo)}</h3>
        <p>${escaparHtml(texto)}</p>
        <div class="modal__acoes">
          <button class="botao botao--secundario" data-r="nao">Cancelar</button>
          <button class="botao ${perigo ? 'botao--perigo' : 'botao--primario'}" data-r="sim">${escaparHtml(rotuloConfirmar)}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('[data-r="sim"]').focus();
    overlay.addEventListener('click', (e) => {
      const r = e.target.dataset?.r;
      if (!r && e.target !== overlay) return;
      overlay.remove();
      resolve(r === 'sim');
    });
  });
}

/** Pede um motivo obrigatório (usado ao suspender e ao liberar).
 *  Resolve o texto digitado ou null se cancelar. */
function pedirMotivo({ titulo, explicacao, rotuloConfirmar, exemplo, perigo = true }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'overlay-modal';
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <h3>${escaparHtml(titulo)}</h3>
        <p>${explicacao}</p>
        <div class="campo">
          <label for="campoMotivo">Motivo</label>
          <textarea id="campoMotivo" rows="3" placeholder="${escaparHtml(exemplo)}"></textarea>
        </div>
        <p class="erro-formulario oculto" id="erroMotivo" role="alert">Informe o motivo.</p>
        <div class="modal__acoes">
          <button class="botao botao--secundario" data-r="nao">Cancelar</button>
          <button class="botao ${perigo ? 'botao--perigo' : 'botao--primario'}" data-r="sim">${escaparHtml(rotuloConfirmar)}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const campo = overlay.querySelector('#campoMotivo');
    campo.focus();
    overlay.addEventListener('click', (e) => {
      const r = e.target.dataset?.r;
      if (!r && e.target !== overlay) return;
      if (r === 'sim') {
        const motivo = campo.value.trim();
        if (!motivo) {
          overlay.querySelector('#erroMotivo').classList.remove('oculto');
          return;
        }
        overlay.remove();
        resolve(motivo);
        return;
      }
      overlay.remove();
      resolve(null);
    });
  });
}

/** Detalhes da suspensão: motivo, quem aplicou, quando, e link para a
 *  ocorrência que originou o caso (quando veio do chat). */
function mostrarDetalhesSuspensao(dados) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay-modal';
  const quando = dados.suspensoEm
    ? new Date(dados.suspensoEm).toLocaleString('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : '—';
  const linkOcorrencia = dados.suspensoOcorrenciaId
    ? `<a href="ocorrencia.html?id=${encodeURIComponent(dados.suspensoOcorrenciaId)}">${escaparHtml(dados.suspensoOcorrenciaId)}</a>`
    : '<span class="sem-ocorrencia">Suspensão aplicada fora de uma ocorrência</span>';

  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <h3>Motivo da suspensão</h3>
      <p class="texto-motivo">${escaparHtml(dados.motivoSuspensao || 'Motivo não registrado.')}</p>
      <dl class="detalhes-suspensao">
        <dt>Usuário</dt><dd>${escaparHtml(dados.nome)}</dd>
        <dt>Aplicada por</dt><dd>${escaparHtml(dados.suspensoPorNome || '—')}${dados.suspensoSetor ? ` — ${escaparHtml(dados.suspensoSetor)}` : ''}</dd>
        <dt>Quando</dt><dd>${quando}</dd>
        <dt>Ocorrência</dt><dd>${linkOcorrencia}</dd>
      </dl>
      <div class="modal__acoes">
        <button class="botao botao--secundario" data-r="fechar">Fechar</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => {
    if (e.target.dataset?.r === 'fechar' || e.target === overlay) overlay.remove();
  });
}

function avisar(titulo, texto, critico = false) {
  if (typeof exibirToast === 'function') exibirToast(titulo, texto, critico);
  else alert(`${titulo}\n${texto}`);
}

// ---------------------------------------------------------------------
// Operadores
// ---------------------------------------------------------------------
async function carregarOperadores() {
  const corpo = document.getElementById('corpoOperadores');
  try {
    const dados = await Api.coordListarOperadores();
    setoresDisponiveis = dados.setoresDisponiveis || [];
    document.getElementById('nomeSetor').textContent = dados.setor;

    corpo.innerHTML = dados.operadores
      .map((o) => {
        // Só a própria conta é intocável aqui: o coordenador pode criar
        // outro coordenador para o setor, então também pode movê-lo/removê-lo.
        const bloqueado = o.id === meuId;
        const opcoes = setoresDisponiveis
          .map((s) => `<option value="${escaparHtml(s)}" ${s === o.setor ? 'selected' : ''}>${escaparHtml(s)}</option>`)
          .join('');
        return `
          <tr data-id="${o.id}" data-nome="${escaparHtml(o.nome)}">
            <td>${escaparHtml(o.nome)}${o.id === meuId ? ' <small>(você)</small>' : ''}</td>
            <td>${escaparHtml(o.matricula)}</td>
            <td>${escaparHtml(o.email)}</td>
            <td><span class="etiqueta-papel etiqueta-papel--${o.papel}">${o.papel === 'coordenador' ? 'Coordenador' : 'Operador'}</span></td>
            <td>${escaparHtml(o.cargo || '—')}</td>
            <td>${bloqueado ? '—' : `<select class="seletor-setor" aria-label="Mudar setor de ${escaparHtml(o.nome)}">${opcoes}</select>`}</td>
            <td>${bloqueado ? '' : '<button type="button" class="botao botao--fantasma btn-remover-operador">Remover</button>'}</td>
          </tr>`;
      })
      .join('');

    corpo.querySelectorAll('.seletor-setor').forEach((sel) => {
      const valorOriginal = sel.value;
      sel.addEventListener('change', () => mudarSetor(sel, valorOriginal));
    });
    corpo.querySelectorAll('.btn-remover-operador').forEach((btn) => {
      btn.addEventListener('click', () => removerOperador(btn.closest('tr')));
    });
  } catch (erro) {
    corpo.innerHTML = `<tr><td colspan="7">${escaparHtml(erro.message)}</td></tr>`;
  }
}

async function mudarSetor(select, setorAtual) {
  const linha = select.closest('tr');
  const novoSetor = select.value;
  const ok = await confirmar(
    'Mudar de setor',
    `Mover ${linha.dataset.nome} de ${setorAtual} para ${novoSetor}? ` +
      'Atendimentos que ele(a) tiver em andamento voltam para a fila do setor, e ele(a) sai da sua equipe.',
    'Mover',
    false
  );
  if (!ok) {
    select.value = setorAtual;
    return;
  }
  try {
    const r = await Api.coordMudarSetorOperador(linha.dataset.id, novoSetor);
    avisar(
      'Setor alterado',
      `${linha.dataset.nome} agora está em ${novoSetor}.` +
        (r.atendimentosDevolvidos ? ` ${r.atendimentosDevolvidos} atendimento(s) voltaram para a fila.` : '')
    );
    await carregarOperadores();
  } catch (erro) {
    select.value = setorAtual;
    avisar('Não foi possível mudar o setor', erro.message, true);
  }
}

async function removerOperador(linha) {
  const ok = await confirmar(
    'Remover operador',
    `Remover a conta de ${linha.dataset.nome}? Ele(a) perde o acesso ao painel imediatamente. ` +
      'O histórico de atendimentos é mantido.',
    'Remover'
  );
  if (!ok) return;
  try {
    const r = await Api.coordRemoverOperador(linha.dataset.id);
    avisar(
      'Operador removido',
      `A conta de ${linha.dataset.nome} foi removida.` +
        (r.atendimentosDevolvidos ? ` ${r.atendimentosDevolvidos} atendimento(s) voltaram para a fila.` : '')
    );
    await carregarOperadores();
  } catch (erro) {
    avisar('Não foi possível remover', erro.message, true);
  }
}

function configurarFormNovoOperador() {
  const form = document.getElementById('formNovoOperador');
  const erro = document.getElementById('erroNovoOperador');

  // O cargo é texto livre, mas acompanhar a função escolhida evita o
  // caso comum de criar um coordenador com o cargo "Operador de Central".
  const campoFuncao = document.getElementById('novaFuncao');
  const campoCargo = document.getElementById('novoCargo');
  const CARGOS_SUGERIDOS = { operador: 'Operador de Central', coordenador: 'Coordenador de Setor' };
  campoFuncao.addEventListener('change', () => {
    const sugeridos = Object.values(CARGOS_SUGERIDOS);
    // Só substitui se o cargo ainda for uma das sugestões — assim um
    // cargo digitado à mão não é sobrescrito.
    if (!campoCargo.value.trim() || sugeridos.includes(campoCargo.value.trim())) {
      campoCargo.value = CARGOS_SUGERIDOS[campoFuncao.value];
    }
  });

  document.getElementById('btnNovoOperador').addEventListener('click', () => {
    form.classList.remove('oculto');
    document.getElementById('novoNome').focus();
  });
  document.getElementById('btnCancelarNovoOperador').addEventListener('click', () => {
    form.reset();
    campoCargo.value = CARGOS_SUGERIDOS.operador;
    erro.classList.add('oculto');
    form.classList.add('oculto');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    erro.classList.add('oculto');
    const botao = form.querySelector('[type="submit"]');
    botao.disabled = true;
    try {
      const criado = await Api.coordCriarOperador({
        nome: document.getElementById('novoNome').value,
        email: document.getElementById('novoEmail').value,
        matricula: document.getElementById('novoMatricula').value,
        cargo: document.getElementById('novoCargo').value,
        papel: document.getElementById('novaFuncao').value,
        senha: document.getElementById('novaSenha').value,
      });
      form.reset();
      form.classList.add('oculto');
      avisar('Operador criado', `${criado.nome} já pode entrar no painel com a senha provisória.`);
      await carregarOperadores();
    } catch (err) {
      erro.textContent = err.message;
      erro.classList.remove('oculto');
    } finally {
      botao.disabled = false;
    }
  });
}

// ---------------------------------------------------------------------
// Usuários do app
// ---------------------------------------------------------------------
function configurarFiltrosUsuarios() {
  document.getElementById('buscaUsuario').addEventListener('input', () => {
    // Espera o usuário parar de digitar: a busca é no servidor.
    clearTimeout(temporizadorBusca);
    temporizadorBusca = setTimeout(carregarUsuarios, 350);
  });
  document.getElementById('filtroUsuario').addEventListener('change', carregarUsuarios);
}

function mascararCpf(cpf) {
  const d = String(cpf || '').replace(/\D/g, '');
  return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : '—';
}

async function carregarUsuarios() {
  const corpo = document.getElementById('corpoUsuarios');
  const vazio = document.getElementById('usuariosVazio');
  try {
    const usuarios = await Api.coordListarUsuarios({
      busca: document.getElementById('buscaUsuario').value.trim(),
      filtro: document.getElementById('filtroUsuario').value,
    });

    corpo.innerHTML = usuarios
      .map((u) => {
        const porQuem = u.suspensoPorNome
          ? `<small class="motivo-suspensao">Por ${escaparHtml(u.suspensoPorNome)}${u.suspensoSetor ? ` — ${escaparHtml(u.suspensoSetor)}` : ''}</small>`
          : '';
        const situacao = u.suspenso
          ? `<span class="etiqueta-situacao etiqueta-situacao--suspenso">Suspenso</span>
             ${u.motivoSuspensao ? `<small class="motivo-suspensao">${escaparHtml(u.motivoSuspensao)}</small>` : ''}
             ${porQuem}`
          : '<span class="etiqueta-situacao etiqueta-situacao--ativo">Ativo</span>';
        // Suspensão aplicada por outro setor só a coordenação dele libera
        // — o botão fica desabilitado, com o motivo no title.
        const acaoSuspensao = u.suspenso
          ? `<button type="button" class="botao botao--fantasma btn-motivo">Motivo</button>
             <button type="button" class="botao botao--secundario btn-liberar" ${u.podeLiberar ? '' : 'disabled'}
               title="${u.podeLiberar ? 'Liberar acesso ao app' : `Só a coordenação de ${escaparHtml(u.suspensoSetor || 'outro setor')} pode liberar`}">Liberar</button>`
          : '<button type="button" class="botao botao--secundario btn-suspender">Suspender</button>';
        return `
          <tr data-id="${u.id}" data-nome="${escaparHtml(u.nome)}">
            <td>${escaparHtml(u.nome)}</td>
            <td>${escaparHtml(u.email || '—')}</td>
            <td>${mascararCpf(u.cpf)}</td>
            <td>${u.totalOcorrencias ?? '—'}</td>
            <td>${situacao}</td>
            <td class="acoes-usuario">
              ${acaoSuspensao}
              <button type="button" class="botao botao--fantasma btn-remover-usuario">Remover</button>
            </td>
          </tr>`;
      })
      .join('');
    vazio.classList.toggle('oculto', usuarios.length > 0);

    corpo.querySelectorAll('.btn-motivo').forEach((b) =>
      b.addEventListener('click', () => {
        const id = Number(b.closest('tr').dataset.id);
        const dados = usuarios.find((u) => u.id === id);
        if (dados) mostrarDetalhesSuspensao(dados);
      })
    );
    corpo.querySelectorAll('.btn-suspender').forEach((b) => b.addEventListener('click', () => suspender(b.closest('tr'))));
    corpo.querySelectorAll('.btn-liberar').forEach((b) => b.addEventListener('click', () => liberar(b.closest('tr'))));
    corpo.querySelectorAll('.btn-remover-usuario').forEach((b) => b.addEventListener('click', () => removerUsuario(b.closest('tr'))));
  } catch (erro) {
    corpo.innerHTML = `<tr><td colspan="6">${escaparHtml(erro.message)}</td></tr>`;
  }
}

async function suspender(linha) {
  const motivo = await pedirMotivo({
    titulo: `Suspender ${linha.dataset.nome}`,
    explicacao:
      'A pessoa não conseguirá abrir chamados pelo app até a suspensão ser liberada. ' +
      'Ela verá o motivo e os telefones de emergência (190, 192, 193).',
    rotuloConfirmar: 'Suspender',
    exemplo: 'Ex.: trotes repetidos nas ocorrências OC-0012 e OC-0015',
  });
  if (!motivo) return;
  try {
    await Api.coordSuspenderUsuario(linha.dataset.id, motivo);
    avisar('Usuário suspenso', `${linha.dataset.nome} foi suspenso(a).`);
    await carregarUsuarios();
  } catch (erro) {
    avisar('Não foi possível suspender', erro.message, true);
  }
}

async function liberar(linha) {
  // Reverter uma suspensão também precisa de justificativa: fica no log
  // e é enviada a quem aplicou a suspensão.
  const motivo = await pedirMotivo({
    titulo: `Liberar ${linha.dataset.nome}`,
    explicacao:
      'A pessoa volta a abrir chamados pelo app. O motivo fica registrado nos logs ' +
      'e é enviado ao operador que aplicou a suspensão.',
    rotuloConfirmar: 'Liberar',
    exemplo: 'Ex.: apurado com o operador; chamado era legítimo',
    perigo: false,
  });
  if (!motivo) return;
  try {
    await Api.coordLiberarUsuario(linha.dataset.id, motivo);
    avisar('Suspensão liberada', `${linha.dataset.nome} voltou a ter acesso ao app.`);
    await carregarUsuarios();
  } catch (erro) {
    avisar('Não foi possível liberar', erro.message, true);
  }
}

async function removerUsuario(linha) {
  const ok = await confirmar(
    'Remover conta do usuário',
    `Remover a conta de ${linha.dataset.nome}? A pessoa perde o acesso ao app, e o e-mail/CPF ficam livres ` +
      'para um novo cadastro. As ocorrências já registradas continuam no histórico. Esta ação não pode ser desfeita.',
    'Remover'
  );
  if (!ok) return;
  try {
    await Api.coordRemoverUsuario(linha.dataset.id);
    avisar('Conta removida', `A conta de ${linha.dataset.nome} foi removida.`);
    await carregarUsuarios();
  } catch (erro) {
    avisar('Não foi possível remover', erro.message, true);
  }
}
