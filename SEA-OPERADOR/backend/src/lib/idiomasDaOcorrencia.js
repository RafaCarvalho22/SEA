/* =========================================================
   idiomasDaOcorrencia.js
   Descobre em quais idiomas uma mensagem precisa existir: o do cidadão
   que abriu o chamado e o de cada operador envolvido (setor principal e
   setores adicionais).

   Traduzimos no momento em que a mensagem é criada, e não na leitura,
   por dois motivos: a tradução fica pronta quando o outro lado abrir o
   chat (sem espera no meio de uma emergência) e a chamada ao tradutor
   acontece uma vez só, em vez de a cada vez que alguém relê a conversa.
   ========================================================= */

const prisma = require('./prisma');
const { idiomaValido, IDIOMA_PADRAO } = require('./traducao');

/**
 * @param {number} ocorrenciaNumero
 * @returns {Promise<string[]>} idiomas distintos em uso naquele atendimento
 */
async function idiomasDosParticipantes(ocorrenciaNumero) {
  const ocorrencia = await prisma.ocorrencia.findUnique({
    where: { numero: ocorrenciaNumero },
    include: {
      cidadao: true,
      operador: true,
      setoresAdicionais: { include: { operador: true } },
    },
  });
  if (!ocorrencia) return [IDIOMA_PADRAO];

  const idiomas = [
    ocorrencia.cidadao?.idiomaChat,
    ocorrencia.operador?.idiomaChat,
    ...(ocorrencia.setoresAdicionais || []).map((s) => s.operador?.idiomaChat),
  ]
    .filter(Boolean)
    .map(idiomaValido);

  // Mesmo sem ninguém atribuído ainda, garantimos o idioma padrão: o
  // operador que assumir depois pode usar outro, e a tradução sob
  // demanda na leitura cobre esse caso.
  return [...new Set([IDIOMA_PADRAO, ...idiomas])];
}

module.exports = { idiomasDosParticipantes };
