/* =========================================================
   contas.js
   Regras de acesso compartilhadas pelo login, pelos middlewares de
   autenticação e pelo Socket.IO.

   Conta REMOVIDA: sem acesso nenhum.
   Conta SUSPENSA: acesso somente leitura — a pessoa continua vendo o
   histórico, as notificações e o próprio perfil, mas não abre novas
   ocorrências nem envia mensagens. Trancar tudo deixaria o usuário sem
   sequer saber por que foi suspenso nem até quando.
   ========================================================= */

/** Códigos enviados ao app; ele decide o que mostrar por eles, não pelo texto. */
const CODIGO_CONTA_SUSPENSA = 'CONTA_SUSPENSA';
const CODIGO_CONTA_REMOVIDA = 'CONTA_REMOVIDA';

/** Prazo que a coordenação tem para revisar uma suspensão. */
const DIAS_PARA_REVISAO = 7;

/** Data limite da revisão, a partir de quando a suspensão foi aplicada. */
function prazoRevisao(cidadao) {
  if (!cidadao?.suspensoEm) return null;
  const prazo = new Date(cidadao.suspensoEm);
  prazo.setDate(prazo.getDate() + DIAS_PARA_REVISAO);
  return prazo;
}

function formatarData(data) {
  return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Texto mostrado a um usuário suspenso. Sempre inclui o prazo de
 *  revisão e os telefones de emergência: suspender alguém do app não
 *  pode deixá-lo sem saber até quando, nem sem como pedir socorro. */
function mensagemSuspensao(cidadao) {
  const motivo = cidadao.motivoSuspensao ? ` Motivo: ${cidadao.motivoSuspensao}.` : '';
  const prazo = prazoRevisao(cidadao);
  const revisao = prazo
    ? ` A coordenação vai revisar sua suspensão até ${formatarData(prazo)}.`
    : ' A coordenação vai revisar sua suspensão.';
  return (
    `Sua conta está suspensa.${motivo}${revisao} ` +
    'Em caso de emergência, ligue 190 (Polícia), 192 (SAMU) ou 193 (Bombeiros).'
  );
}

/** Dados da suspensão enviados ao app (perfil e login), para a tela
 *  montar o alerta no topo e bloquear as ações de escrita. */
function dadosSuspensao(cidadao) {
  if (!cidadao?.suspenso) {
    return {
      suspenso: false,
      motivoSuspensao: null,
      suspensoEm: null,
      prazoRevisaoEm: null,
      mensagemSuspensao: null,
      suspensoOcorrenciaId: null,
      suspensoOcorrenciaCodigo: null,
    };
  }
  const prazo = prazoRevisao(cidadao);
  return {
    suspenso: true,
    motivoSuspensao: cidadao.motivoSuspensao || null,
    suspensoEm: cidadao.suspensoEm ? cidadao.suspensoEm.toISOString() : null,
    prazoRevisaoEm: prazo ? prazo.toISOString() : null,
    mensagemSuspensao: mensagemSuspensao(cidadao),
    // Ocorrência que originou a suspensão: o app mostra o código e deixa
    // o usuário abrir a conversa para entender o que foi questionado.
    suspensoOcorrenciaId: cidadao.suspensoOcorrenciaId || null,
    suspensoOcorrenciaCodigo: cidadao.suspensoOcorrenciaId
      ? `SEA-${String(cidadao.suspensoOcorrenciaId).padStart(6, '0')}`
      : null,
  };
}

/** Conta removida — nenhum acesso. */
function contaRemovida(cidadao) {
  if (!cidadao?.removidoEm) return null;
  return { status: 403, codigo: CODIGO_CONTA_REMOVIDA, mensagem: 'Esta conta foi removida.' };
}

/** Áreas em que o usuário suspenso ainda pode escrever: o próprio
 *  perfil (editar dados, trocar senha/foto) e as notificações (marcar
 *  como lida). O que fica barrado é o que gera trabalho para a central:
 *  abrir ocorrência e enviar mensagem/imagem no chat. */
const AREAS_LIBERADAS_NA_SUSPENSAO = ['/api/usuarios', '/api/app/notificacoes'];

function bloqueioPorSuspensao(cidadao, req) {
  if (!cidadao?.suspenso) return null;

  const metodo = req.method;
  if (metodo === 'GET' || metodo === 'HEAD') return null;

  const base = req.baseUrl || '';
  if (AREAS_LIBERADAS_NA_SUSPENSAO.some((area) => base.startsWith(area))) return null;

  return { status: 403, codigo: CODIGO_CONTA_SUSPENSA, mensagem: mensagemSuspensao(cidadao) };
}

const ehCoordenador = (operador) => operador?.papel === 'coordenador';

module.exports = {
  CODIGO_CONTA_SUSPENSA,
  CODIGO_CONTA_REMOVIDA,
  DIAS_PARA_REVISAO,
  prazoRevisao,
  mensagemSuspensao,
  dadosSuspensao,
  contaRemovida,
  bloqueioPorSuspensao,
  ehCoordenador,
};
