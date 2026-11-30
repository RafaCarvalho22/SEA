/* =========================================================
   registrarLog.js
   Grava na tabela `logs_atividade` o que os operadores fazem no painel
   (ver model LogAtividade em prisma/schema.prisma).

   Regra importante: log NUNCA pode derrubar a ação que está sendo
   registrada. Se a gravação falhar (banco indisponível, coluna nova
   ainda não migrada, etc.), o erro é apenas impresso no console e a
   requisição segue normalmente — um problema de auditoria não pode
   impedir um operador de assumir ou finalizar uma emergência.
   ========================================================= */

const prisma = require('./prisma');

/** Ações registradas. Manter os valores estáveis: a tela de logs
 *  (frontend/js/logs.js) usa esses códigos para filtrar e colorir. */
const ACOES = {
  LOGIN: 'login',
  LOGOUT: 'logout',
  ASSUMIR: 'assumir',
  FINALIZAR: 'finalizar',
  CANCELAR: 'cancelar',
  TRANSFERIR: 'transferir',
  TRANSFERIR_SETOR: 'transferir_setor',
  SETOR_ADICIONADO: 'setor_adicionado',
  SETOR_ASSUMIR: 'setor_assumir',
  SETOR_FINALIZAR: 'setor_finalizar',
  SETOR_CANCELAR: 'setor_cancelar',
  // Coordenação de setor (ver coordenacao.controller.js)
  OPERADOR_CRIADO: 'operador_criado',
  OPERADOR_SETOR_ALTERADO: 'operador_setor_alterado',
  OPERADOR_REMOVIDO: 'operador_removido',
  USUARIO_SUSPENSO: 'usuario_suspenso',
  USUARIO_LIBERADO: 'usuario_liberado',
  USUARIO_REMOVIDO: 'usuario_removido',
};

/**
 * @param {object} dados
 * @param {string} dados.acao        um dos valores de ACOES
 * @param {string} dados.descricao   frase pronta para exibição no painel
 * @param {object} [dados.operador]  req.operador (quem executou)
 * @param {number} [dados.ocorrenciaId] `numero` da ocorrência envolvida
 */
async function registrarLog({ acao, descricao, operador, ocorrenciaId }) {
  try {
    await prisma.logAtividade.create({
      data: {
        acao,
        descricao,
        setor: operador?.setor || null,
        operadorId: operador?.id || null,
        ocorrenciaId: ocorrenciaId || null,
      },
    });
  } catch (erro) {
    console.error('[log] falha ao registrar atividade:', erro.message);
  }
}

module.exports = { registrarLog, ACOES };
