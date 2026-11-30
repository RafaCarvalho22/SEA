/* =========================================================
   mensagemChat.js
   Ponto único de criação de mensagem do chat — assim a tradução
   automática vale para todas as origens (cidadão, operador, avisos do
   sistema) sem ter que lembrar de chamá-la em cada controller.
   ========================================================= */

const prisma = require('./prisma');
const { detectarIdioma, traduzirPara, idiomaValido } = require('./traducao');
const { idiomasDosParticipantes } = require('./idiomasDaOcorrencia');

/**
 * Cria a mensagem já com as traduções para os idiomas em uso no
 * atendimento.
 *
 * @param {object} dados
 * @param {number} dados.ocorrenciaNumero
 * @param {'cidadao'|'operador'|'sistema'} dados.autor
 * @param {string} [dados.texto]
 * @param {string} [dados.imagemUrl]
 * @param {number} [dados.operadorId]
 * @param {boolean} [dados.lida]
 * @param {string} [dados.idiomaAutor]  idioma de quem escreveu, quando sabido
 */
async function criarMensagemDoChat({
  ocorrenciaNumero,
  autor,
  texto = '',
  imagemUrl = null,
  operadorId = null,
  lida = false,
  idiomaAutor = null,
}) {
  const conteudo = (texto || '').trim();

  // Preferimos o idioma declarado por quem escreveu; só caímos na
  // detecção pelo texto quando não temos essa informação.
  const idiomaOriginal = conteudo
    ? idiomaAutor
      ? idiomaValido(idiomaAutor)
      : detectarIdioma(conteudo)
    : null;

  let traducoes = null;
  if (conteudo && idiomaOriginal) {
    const destinos = await idiomasDosParticipantes(ocorrenciaNumero);
    const resultado = await traduzirPara(conteudo, idiomaOriginal, destinos);
    if (Object.keys(resultado).length > 0) traducoes = resultado;
  }

  return prisma.mensagem.create({
    data: {
      ocorrenciaId: ocorrenciaNumero,
      autor,
      texto: conteudo,
      imagemUrl,
      operadorId,
      lida,
      idiomaOriginal,
      traducoes,
    },
  });
}

module.exports = { criarMensagemDoChat };
