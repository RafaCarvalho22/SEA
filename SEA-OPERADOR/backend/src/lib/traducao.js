/* =========================================================
   traducao.js
   Tradução automática das mensagens do chat.

   Cada pessoa escolhe em que idioma quer conversar (campo `idiomaChat`
   do operador e do cidadão). Quando os dois lados usam idiomas
   diferentes, a mensagem é traduzida na hora em que é criada e a
   tradução fica guardada junto dela.

   PONTO IMPORTANTE: o texto original NUNCA é substituído. Num
   atendimento de emergência, o que a pessoa realmente escreveu precisa
   continuar recuperável — tradução automática erra, e o operador tem
   que poder conferir. Por isso toda mensagem entregue traz também o
   original e a indicação de que foi traduzida.

   O tradutor é um serviço externo configurável (LibreTranslate ou
   compatível). SEM configuração, nada é traduzido: a mensagem segue no
   idioma em que foi escrita, e o chat continua funcionando como antes.
   ========================================================= */

const URL_TRADUTOR = process.env.TRADUCAO_URL || '';
const CHAVE_TRADUTOR = process.env.TRADUCAO_API_KEY || '';
const TEMPO_LIMITE_MS = Number(process.env.TRADUCAO_TIMEOUT_MS || 6000);

const ATIVO = Boolean(URL_TRADUTOR);

/** Idiomas que o sistema oferece. Manter alinhado com o seletor das
 *  configurações no app e no painel. */
const IDIOMAS = ['pt-BR', 'en-US'];
const IDIOMA_PADRAO = 'pt-BR';

/** O serviço de tradução usa código curto ("pt", "en"). */
function codigoCurto(idioma) {
  return String(idioma || IDIOMA_PADRAO).split('-')[0].toLowerCase();
}

function idiomaValido(idioma) {
  return IDIOMAS.includes(idioma) ? idioma : IDIOMA_PADRAO;
}

/**
 * Palpite de idioma para quando não sabemos quem escreveu em quê.
 * É só um desempate grosseiro entre português e inglês — quando
 * conhecemos o `idiomaChat` de quem enviou, usamos aquele valor, que é
 * sempre mais confiável do que adivinhar pelo texto.
 */
function detectarIdioma(texto, palpite = IDIOMA_PADRAO) {
  const t = ` ${String(texto).toLowerCase()} `;
  if (/[áàâãéêíóôõúç]/.test(t)) return 'pt-BR';

  const marcasPt = [' não ', ' você ', ' esta ', ' está ', ' para ', ' com ', ' uma ', ' meu ', ' aqui '];
  const marcasEn = [' the ', ' and ', ' you ', ' are ', ' with ', ' this ', ' here ', ' please ', ' help '];
  const pontosPt = marcasPt.filter((m) => t.includes(m)).length;
  const pontosEn = marcasEn.filter((m) => t.includes(m)).length;

  if (pontosEn > pontosPt) return 'en-US';
  if (pontosPt > pontosEn) return 'pt-BR';
  return idiomaValido(palpite);
}

/** Chama o serviço de tradução. Devolve null em qualquer falha. */
async function chamarTradutor(texto, de, para) {
  try {
    const controle = new AbortController();
    const prazo = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);

    const resposta = await fetch(URL_TRADUTOR, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: texto,
        source: codigoCurto(de),
        target: codigoCurto(para),
        format: 'text',
        ...(CHAVE_TRADUTOR ? { api_key: CHAVE_TRADUTOR } : {}),
      }),
      signal: controle.signal,
    });
    clearTimeout(prazo);

    if (!resposta.ok) {
      console.error('[traducao] serviço respondeu', resposta.status);
      return null;
    }
    const dados = await resposta.json();
    // LibreTranslate devolve { translatedText }.
    const traduzido = dados.translatedText || dados.translation || null;
    return typeof traduzido === 'string' && traduzido.trim() ? traduzido : null;
  } catch (erro) {
    // Falha de tradução não pode derrubar o envio da mensagem: numa
    // emergência, entregar o texto original vale muito mais do que
    // devolver erro para quem está pedindo socorro.
    console.error('[traducao] falha ao traduzir:', erro.message);
    return null;
  }
}

/**
 * Traduz um texto para vários idiomas de uma vez.
 * @returns {Promise<Object>} mapa { "en-US": "..." } — vazio se não houver
 * tradutor configurado, se o texto estiver vazio ou se tudo falhar.
 */
async function traduzirPara(texto, idiomaOrigem, idiomasDestino) {
  if (!ATIVO || !texto || !texto.trim()) return {};

  const origem = idiomaValido(idiomaOrigem);
  const destinos = [...new Set(idiomasDestino.map(idiomaValido))].filter((i) => i !== origem);
  if (destinos.length === 0) return {};

  const resultados = await Promise.all(
    destinos.map(async (destino) => [destino, await chamarTradutor(texto, origem, destino)])
  );

  const traducoes = {};
  for (const [destino, texto_] of resultados) {
    if (texto_) traducoes[destino] = texto_;
  }
  return traducoes;
}

/**
 * Qual texto mostrar para quem lê, no idioma dele.
 * @returns {{texto: string, textoOriginal: string, traduzida: boolean, idiomaOriginal: string|null}}
 */
function textoParaLeitor(mensagem, idiomaLeitor) {
  const original = mensagem.texto || '';
  const idiomaOriginal = mensagem.idiomaOriginal || null;
  const leitor = idiomaValido(idiomaLeitor);

  // Mesmo idioma (ou idioma desconhecido): entrega como foi escrito.
  if (!idiomaOriginal || idiomaOriginal === leitor) {
    return { texto: original, textoOriginal: original, traduzida: false, idiomaOriginal };
  }

  const traducoes = mensagem.traducoes || {};
  const traduzido = traducoes[leitor];
  if (!traduzido) {
    return { texto: original, textoOriginal: original, traduzida: false, idiomaOriginal };
  }

  return { texto: traduzido, textoOriginal: original, traduzida: true, idiomaOriginal };
}

module.exports = {
  ATIVO,
  IDIOMAS,
  IDIOMA_PADRAO,
  idiomaValido,
  detectarIdioma,
  traduzirPara,
  textoParaLeitor,
};
