/* =========================================================
   api.js
   Centraliza todas as chamadas HTTP para o backend (Express + Prisma
   + PostgreSQL).
   ========================================================= */

// Em desenvolvimento o painel roda num servidor estático (Live Server,
// porta 5500) e o backend em outra porta, então a URL precisa ser
// absoluta. Em produção o próprio backend serve estes arquivos, e aí a
// URL relativa mantém tudo na mesma origem — sem CORS e sem precisar
// editar este arquivo a cada mudança de domínio.
const API_URL = ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
  window.location.port !== '3000'
  ? 'http://localhost:3000/api'
  : '/api';

// Base para montar a URL completa de arquivos enviados (ex.: imagens do
// chat), que o backend serve fora do prefixo /api.
const ARQUIVOS_URL = API_URL.replace(/\/api\/?$/, '');

/** Wrapper simples de fetch com token de autenticação e tratamento de erro. */
async function requisicao(caminho, opcoes = {}) {
  const token = localStorage.getItem('sea_token');

  const resposta = await fetch(`${API_URL}${caminho}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opcoes.headers || {}),
    },
  });

  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => ({}));
    throw new Error(erro.mensagem || `Erro na requisição (${resposta.status})`);
  }

  return resposta.json();
}

/** Envia um arquivo (multipart/form-data). Não usa requisicao() porque o
 *  Content-Type (com o boundary) precisa ser definido automaticamente
 *  pelo navegador, não manualmente por nós. */
async function enviarArquivo(caminho, formData) {
  const token = localStorage.getItem('sea_token');

  const resposta = await fetch(`${API_URL}${caminho}`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => ({}));
    throw new Error(erro.mensagem || `Erro na requisição (${resposta.status})`);
  }

  return resposta.json();
}

const Api = {

  // ---------- Autenticação ----------
  // POST /api/auth/login
  async login(email, senha) {
    return requisicao('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha }),
    });
  },

  // ---------- Ocorrências ----------
  // GET /api/ocorrencias
  async buscarOcorrencias(filtros = {}) {
    const query = new URLSearchParams(filtros).toString();
    return requisicao(`/ocorrencias${query ? `?${query}` : ''}`);
  },

  // GET /api/ocorrencias/:id
  async buscarOcorrencia(id) {
    return requisicao(`/ocorrencias/${id}`);
  },

  // PATCH /api/ocorrencias/:id/assumir
  async assumirOcorrencia(id) {
    return requisicao(`/ocorrencias/${id}/assumir`, { method: 'PATCH' });
  },

  // PATCH /api/ocorrencias/:id/finalizar
  async finalizarOcorrencia(id, resolucao) {
    return requisicao(`/ocorrencias/${id}/finalizar`, {
      method: 'PATCH',
      body: JSON.stringify({ resolucao }),
    });
  },

  // PATCH /api/ocorrencias/:id/cancelar
  async cancelarOcorrencia(id, resolucao) {
    return requisicao(`/ocorrencias/${id}/cancelar`, {
      method: 'PATCH',
      body: JSON.stringify({ resolucao }),
    });
  },

  // PATCH /api/ocorrencias/:id/transferir
  async transferirOcorrencia(id, operadorId) {
    return requisicao(`/ocorrencias/${id}/transferir`, {
      method: 'PATCH',
      body: JSON.stringify({ operadorId }),
    });
  },

  // PATCH /api/ocorrencias/:id/transferir-setor
  async transferirSetorOcorrencia(id, tipo) {
    return requisicao(`/ocorrencias/${id}/transferir-setor`, {
      method: 'PATCH',
      body: JSON.stringify({ tipo }),
    });
  },

  // POST /api/ocorrencias/:id/setores — chama outro setor em paralelo
  async adicionarSetorOcorrencia(id, setor) {
    return requisicao(`/ocorrencias/${id}/setores`, {
      method: 'POST',
      body: JSON.stringify({ setor }),
    });
  },

  // PATCH /api/ocorrencias/:id/setores/:setor/assumir
  async assumirSetorOcorrencia(id, setor) {
    return requisicao(`/ocorrencias/${id}/setores/${encodeURIComponent(setor)}/assumir`, { method: 'PATCH' });
  },

  // PATCH /api/ocorrencias/:id/setores/:setor/finalizar
  async finalizarSetorOcorrencia(id, setor, resolucao) {
    return requisicao(`/ocorrencias/${id}/setores/${encodeURIComponent(setor)}/finalizar`, {
      method: 'PATCH',
      body: JSON.stringify({ resolucao }),
    });
  },

  // PATCH /api/ocorrencias/:id/setores/:setor/cancelar
  async cancelarSetorOcorrencia(id, setor, resolucao) {
    return requisicao(`/ocorrencias/${id}/setores/${encodeURIComponent(setor)}/cancelar`, {
      method: 'PATCH',
      body: JSON.stringify({ resolucao }),
    });
  },

  // POST /api/ocorrencias/:id/mensagens
  async enviarMensagem(ocorrenciaId, texto) {
    return requisicao(`/ocorrencias/${ocorrenciaId}/mensagens`, {
      method: 'POST',
      body: JSON.stringify({ texto }),
    });
  },

  // POST /api/ocorrencias/:id/mensagens/imagem
  async enviarImagemMensagem(ocorrenciaId, arquivo, legenda = '') {
    const formData = new FormData();
    formData.append('imagem', arquivo);
    if (legenda) formData.append('legenda', legenda);
    return enviarArquivo(`/ocorrencias/${ocorrenciaId}/mensagens/imagem`, formData);
  },

  // GET /api/ocorrencias/historico
  async buscarHistorico(filtros = {}) {
    const query = new URLSearchParams(filtros).toString();
    return requisicao(`/ocorrencias/historico${query ? `?${query}` : ''}`);
  },

  // ---------- Notificações ----------
  // GET /api/notificacoes
  async buscarNotificacoes() {
    return requisicao('/notificacoes');
  },

  // PATCH /api/notificacoes/:id/lida
  async marcarNotificacaoLida(id) {
    return requisicao(`/notificacoes/${id}/lida`, { method: 'PATCH' });
  },

  // PATCH /api/notificacoes/lidas — marca todas as visíveis para este
  // operador de uma vez; responde { atualizadas: <quantidade> }.
  async marcarTodasNotificacoesLidas() {
    return requisicao('/notificacoes/lidas', { method: 'PATCH' });
  },

  // ---------- Operador ----------
  // GET /api/operadores (demais operadores, usado para transferir ocorrência,
  // ou todos, com { incluirAtual: 'true' }, usado no filtro da tela de Ocorrências)
  async listarOperadores(filtros = {}) {
    const query = new URLSearchParams(filtros).toString();
    return requisicao(`/operadores${query ? `?${query}` : ''}`);
  },

  // GET /api/operadores/me
  async buscarOperadorAtual() {
    return requisicao('/operadores/me');
  },

  // PATCH /api/operadores/me
  async atualizarPerfil(dados) {
    return requisicao('/operadores/me', { method: 'PATCH', body: JSON.stringify(dados) });
  },

  // PATCH /api/ocorrencias/:id/suspender-cidadao — suspensão por trote,
  // feita pelo operador que está atendendo o chamado.
  async suspenderCidadaoDaOcorrencia(id, motivo) {
    return requisicao(`/ocorrencias/${id}/suspender-cidadao`, {
      method: 'PATCH',
      body: JSON.stringify({ motivo }),
    });
  },

  // ---------- Coordenação de setor (só coordenador) ----------
  async coordListarOperadores() {
    return requisicao('/coordenacao/operadores');
  },
  async coordCriarOperador(dados) {
    return requisicao('/coordenacao/operadores', { method: 'POST', body: JSON.stringify(dados) });
  },
  async coordMudarSetorOperador(id, setor) {
    return requisicao(`/coordenacao/operadores/${id}/setor`, { method: 'PATCH', body: JSON.stringify({ setor }) });
  },
  async coordRemoverOperador(id) {
    return requisicao(`/coordenacao/operadores/${id}`, { method: 'DELETE' });
  },
  async coordListarUsuarios(filtros = {}) {
    const limpos = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v));
    const query = new URLSearchParams(limpos).toString();
    return requisicao(`/coordenacao/usuarios${query ? `?${query}` : ''}`);
  },
  async coordSuspenderUsuario(id, motivo) {
    return requisicao(`/coordenacao/usuarios/${id}/suspender`, { method: 'PATCH', body: JSON.stringify({ motivo }) });
  },
  async coordLiberarUsuario(id, motivo) {
    return requisicao(`/coordenacao/usuarios/${id}/liberar`, {
      method: 'PATCH',
      body: JSON.stringify({ motivo }),
    });
  },
  async coordRemoverUsuario(id) {
    return requisicao(`/coordenacao/usuarios/${id}`, { method: 'DELETE' });
  },

  // ---------- Logs de atividade ----------
  // GET /api/logs/atividades (filtros: acao, operadorId, ocorrencia, limite)
  async listarLogs(filtros = {}) {
    const limpos = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v));
    const query = new URLSearchParams(limpos).toString();
    return requisicao(`/logs/atividades${query ? `?${query}` : ''}`);
  },
};
