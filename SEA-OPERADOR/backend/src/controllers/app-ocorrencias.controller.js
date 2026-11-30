/* =========================================================
   app-ocorrencias.controller.js
   Ocorrências na perspectiva do CIDADÃO logado no app mobile
   (SEA-APP) — equivalente ao ocorrencias.controller.js do painel do
   operador, mas devolvendo o formato de JSON que o app espera (ver
   lib/models/ocorrencia.dart e lib/models/mensagem.dart no projeto
   Flutter) e restringindo tudo às ocorrências do próprio cidadão.

     GET   /api/app/ocorrencias
     GET   /api/app/ocorrencias/:id
     POST  /api/app/ocorrencias
     POST  /api/app/ocorrencias/:id/imagens          (evidência)
     GET   /api/app/ocorrencias/:id/mensagens
     POST  /api/app/ocorrencias/:id/mensagens
     POST  /api/app/ocorrencias/:id/mensagens/imagem
   ========================================================= */

const prisma = require('../lib/prisma');
const { criarMensagemDoChat } = require('../lib/mensagemChat');
const { textoParaLeitor } = require('../lib/traducao');
const socket = require('../lib/socket');
const { erroApi } = require('../middlewares/tratarErros');
const { formatarCodigo } = require('../utils/codigoOcorrencia');
const { codigoParaTipo, tipoParaCodigo, grauParaPrioridade, prioridadeParaGrau, statusParaCodigo } = require('../utils/tiposEmergencia');
const {
  setoresDaOcorrencia,
  todosSetoresEncerrados,
  statusEfetivoParaApp,
  operadorVisivelParaApp,
} = require('../utils/avisosCidadao');

/** Formata uma ocorrência no shape esperado por lib/models/ocorrencia.dart.
 *
 *  O `status` aqui é o status EFETIVO para o cidadão, considerando todos
 *  os setores envolvidos (ver utils/avisosCidadao.js): enquanto qualquer
 *  setor ainda estiver atendendo, a ocorrência continua em aberto para
 *  ele — antes, bastava o setor principal finalizar para o chat do app
 *  fechar, mesmo com outro setor ainda no atendimento. */
function formatarParaApp(ocorrencia) {
  const setores = setoresDaOcorrencia(ocorrencia);
  const encerrada = todosSetoresEncerrados(ocorrencia);

  return {
    id: ocorrencia.numero,
    codigo: `SEA-${String(ocorrencia.numero).padStart(6, '0')}`,
    tipo: tipoParaCodigo(ocorrencia.tipo),
    descricao: ocorrencia.descricao,
    latitude: ocorrencia.latitude,
    longitude: ocorrencia.longitude,
    enderecoAproximado: ocorrencia.endereco,
    categoriaChamado: ocorrencia.categoriaChamado || null,
    grauCriticidade: prioridadeParaGrau(ocorrencia.prioridade),
    status: statusEfetivoParaApp(ocorrencia),
    usuarioId: ocorrencia.cidadaoId,
    operadorNome: operadorVisivelParaApp(ocorrencia),
    criadaEm: ocorrencia.criadoEm.toISOString(),
    // Só tem data de encerramento quando TUDO acabou — enquanto houver
    // setor atendendo, o atendimento (para o cidadão) segue aberto.
    finalizadaEm: encerrada && ocorrencia.finalizadoEm ? ocorrencia.finalizadoEm.toISOString() : null,
    // Lista de quem está envolvido, para o app poder mostrar no topo do
    // chat quais serviços estão atendendo e em que pé cada um está.
    setores: setores.map((s) => ({
      setor: tipoParaCodigo(s.setor),
      setorNome: s.setor,
      principal: s.principal,
      status: statusParaCodigo(s.status),
      operadorNome: s.operadorNome,
    })),
  };
}

/** Formata uma mensagem no shape esperado por lib/models/mensagem.dart.
 *  IMPORTANTE: usa o operador de CADA mensagem (mensagem.operador), não o
 *  operador atualmente atribuído à ocorrência — sem isso, se a ocorrência
 *  já foi atendida por mais de um operador/setor, o histórico mostraria o
 *  nome do operador atual em TODAS as mensagens antigas, mesmo nas que
 *  outro colega escreveu (quebrando o efeito "chat em grupo"). */
function formatarMensagemParaApp(mensagem, ocorrenciaNumero, idiomaLeitor = 'pt-BR') {
  // Entrega no idioma de quem lê, mas sempre junto do original: tradução
  // automática erra, e numa emergência o texto exato precisa continuar
  // acessível (ver lib/traducao.js).
  const conteudo = textoParaLeitor(mensagem, idiomaLeitor);
  return {
    id: String(mensagem.id),
    ocorrenciaId: ocorrenciaNumero,
    // "sistema" precisa passar direto: são os avisos do atendimento
    // ("SAMU foi adicionado...", "Ana assumiu...") que o app mostra
    // centralizados na conversa (ver AutorMensagem em mensagem.dart).
    autor: ['operador', 'sistema'].includes(mensagem.autor) ? mensagem.autor : 'cidadao',
    nomeAutor: mensagem.autor === 'operador' ? mensagem.operador?.nome || null : null,
    // Setor/serviço de quem respondeu (ex.: "SAMU", "Bombeiros") — mostrado
    // junto do nome no app quando mais de um setor atende a ocorrência.
    setorAutor: mensagem.autor === 'operador' ? mensagem.operador?.setor || null : null,
    texto: conteudo.texto || null,
    textoOriginal: conteudo.textoOriginal || null,
    traduzida: conteudo.traduzida,
    idiomaOriginal: conteudo.idiomaOriginal,
    imagemUrl: mensagem.imagemUrl || null,
    horario: mensagem.horario.toISOString(),
    status: 'enviada',
  };
}

async function buscarMinhaOuFalhar(req, incluirMensagens = false) {
  const numero = parseInt(req.params.id, 10);
  if (Number.isNaN(numero)) throw erroApi(400, 'Identificador de ocorrência inválido.');

  const ocorrencia = await prisma.ocorrencia.findFirst({
    where: { numero, cidadaoId: req.cidadao.id },
    include: {
      operador: true,
      // Traz o operador DE CADA mensagem (não só o da ocorrência) — é o
      // que permite mostrar o nome de quem realmente escreveu cada uma,
      // como num chat em grupo (ver formatarMensagemParaApp acima).
      mensagens: incluirMensagens ? { include: { operador: true } } : false,
      setoresAdicionais: { include: { operador: true } },
    },
  });

  if (!ocorrencia) throw erroApi(404, 'Ocorrência não encontrada.');
  return ocorrencia;
}

// ---------- GET /api/app/ocorrencias ----------
async function listarMinhas(req, res, next) {
  try {
    const ocorrencias = await prisma.ocorrencia.findMany({
      where: { cidadaoId: req.cidadao.id },
      // setoresAdicionais entram aqui porque o status mostrado ao cidadão
      // depende de TODOS os setores, não só do principal (ver formatarParaApp).
      include: { operador: true, setoresAdicionais: { include: { operador: true } } },
      orderBy: { criadoEm: 'desc' },
    });
    res.json(ocorrencias.map(formatarParaApp));
  } catch (erro) {
    next(erro);
  }
}

// ---------- GET /api/app/ocorrencias/:id ----------
async function detalharMinha(req, res, next) {
  try {
    const ocorrencia = await buscarMinhaOuFalhar(req);
    res.json(formatarParaApp(ocorrencia));
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/app/ocorrencias ----------
async function criarMinha(req, res, next) {
  try {
    const { tipo, descricao, latitude, longitude, enderecoAproximado, categoriaChamado, grauCriticidade } = req.body;

    const tipoInterno = codigoParaTipo(tipo);
    if (!tipoInterno) throw erroApi(400, 'Tipo de emergência inválido.');
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      throw erroApi(400, 'Informe latitude e longitude válidas.');
    }

    const prioridade = grauParaPrioridade(grauCriticidade);

    const ocorrencia = await prisma.ocorrencia.create({
      data: {
        tipo: tipoInterno,
        prioridade,
        endereco: enderecoAproximado || 'Localização enviada pelo app (ver mapa)',
        latitude,
        longitude,
        descricao: descricao || '',
        categoriaChamado: categoriaChamado || null,
        cidadaoId: req.cidadao.id,
        mensagens: {
          create: [{ autor: 'cidadao', texto: 'Ocorrência registrada pelo aplicativo. Aguardando um operador.' }],
        },
      },
      include: { operador: true },
    });

    await prisma.notificacao.create({
      data: {
        tipo: 'nova_ocorrencia',
        titulo: 'Nova ocorrência',
        texto: `Uma nova ocorrência de ${tipoInterno.toLowerCase()} foi registrada.`,
        ocorrenciaId: ocorrencia.numero,
        setor: tipoInterno,
      },
    });

    const formatada = formatarParaApp(ocorrencia);
    const codigo = formatarCodigo(ocorrencia.numero);

    socket.emitirParaSetor(tipoInterno, 'new_occurrence', {
      id: codigo,
      tipo: ocorrencia.tipo,
      prioridade: ocorrencia.prioridade,
      localizacao: ocorrencia.endereco,
      horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    });
    socket.emitirParaSetor(tipoInterno, 'notification', {
      titulo: 'Nova ocorrência',
      texto: `Uma nova ocorrência de ${tipoInterno} foi registrada.`,
      ocorrenciaId: codigo,
    });

    res.status(201).json(formatada);
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/app/ocorrencias/:id/imagens ----------
// Foto de evidência anexada pelo cidadão (não é uma mensagem de chat).
async function enviarImagemEvidencia(req, res, next) {
  try {
    const ocorrencia = await buscarMinhaOuFalhar(req);
    if (!req.file) throw erroApi(400, 'Envie um arquivo de imagem.');

    const imagemUrl = `/uploads/ocorrencias/${req.file.filename}`;
    const atualizada = await prisma.ocorrencia.update({
      where: { numero: ocorrencia.numero },
      data: { imagens: { push: imagemUrl } },
    });

    res.status(201).json({ imagemUrl, imagens: atualizada.imagens });
  } catch (erro) {
    next(erro);
  }
}

// ---------- GET /api/app/ocorrencias/:id/mensagens ----------
async function listarMensagens(req, res, next) {
  try {
    const ocorrencia = await buscarMinhaOuFalhar(req, true);
    const mensagens = ocorrencia.mensagens
      .slice()
      .sort((a, b) => a.horario - b.horario)
      .map((m) => formatarMensagemParaApp(m, ocorrencia.numero, req.cidadao.idiomaChat));
    res.json(mensagens);
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/app/ocorrencias/:id/mensagens ----------
async function enviarMensagem(req, res, next) {
  try {
    const ocorrencia = await buscarMinhaOuFalhar(req);
    const { texto } = req.body;

    if (!texto || !texto.trim()) throw erroApi(400, 'A mensagem não pode ser vazia.');
    // Bloqueia só quando TODOS os setores encerraram: se o setor
    // principal finalizou mas outro ainda está atendendo, o cidadão
    // continua podendo conversar (ver utils/avisosCidadao.js).
    if (todosSetoresEncerrados(ocorrencia)) {
      throw erroApi(409, 'Este atendimento já foi encerrado — o chat está disponível apenas para consulta.');
    }

    const mensagem = await criarMensagemDoChat({
      ocorrenciaNumero: ocorrencia.numero,
      autor: 'cidadao',
      texto,
      idiomaAutor: req.cidadao.idiomaChat,
    });

    const codigo = formatarCodigo(ocorrencia.numero);
    socket.emitirMensagemDoChat(ocorrencia, {
      ocorrenciaId: codigo,
      // Vai o texto original + as traduções: um mesmo evento alcança
      // operadores de idiomas diferentes, então quem escolhe é o cliente.
      mensagem: {
        id: String(mensagem.id),
        autor: mensagem.autor,
        texto: mensagem.texto,
        idiomaOriginal: mensagem.idiomaOriginal,
        traducoes: mensagem.traducoes || null,
        horario: mensagem.horario.toISOString(),
        lida: false,
      },
    });
    socket.emitirParaResponsaveis(
      ocorrencia,
      'notification',
      {
        titulo: 'Nova mensagem',
        texto: `O cidadão enviou uma mensagem na ocorrência ${codigo}.`,
        ocorrenciaId: codigo,
      },
      { excetoChatAberto: true }
    );

    res.status(201).json(formatarMensagemParaApp(mensagem, ocorrencia.numero, req.cidadao.idiomaChat));
  } catch (erro) {
    next(erro);
  }
}

// ---------- POST /api/app/ocorrencias/:id/mensagens/imagem ----------
async function enviarImagemMensagem(req, res, next) {
  try {
    const ocorrencia = await buscarMinhaOuFalhar(req);
    if (!req.file) throw erroApi(400, 'Envie um arquivo de imagem.');
    // Bloqueia só quando TODOS os setores encerraram: se o setor
    // principal finalizou mas outro ainda está atendendo, o cidadão
    // continua podendo conversar (ver utils/avisosCidadao.js).
    if (todosSetoresEncerrados(ocorrencia)) {
      throw erroApi(409, 'Este atendimento já foi encerrado — o chat está disponível apenas para consulta.');
    }

    const imagemUrl = `/uploads/chat/${req.file.filename}`;
    const legenda = (req.body.legenda || '').trim();

    const mensagem = await criarMensagemDoChat({
      ocorrenciaNumero: ocorrencia.numero,
      autor: 'cidadao',
      texto: legenda,
      imagemUrl,
      idiomaAutor: req.cidadao.idiomaChat,
    });

    const codigo = formatarCodigo(ocorrencia.numero);
    const mensagemFormatada = formatarMensagemParaApp(mensagem, ocorrencia.numero, req.cidadao.idiomaChat);
    socket.emitirMensagemDoChat(ocorrencia, {
      ocorrenciaId: codigo,
      mensagem: {
        ...mensagemFormatada,
        texto: mensagem.texto,
        idiomaOriginal: mensagem.idiomaOriginal,
        traducoes: mensagem.traducoes || null,
        lida: false,
      },
    });

    res.status(201).json(mensagemFormatada);
  } catch (erro) {
    next(erro);
  }
}

module.exports = {
  listarMinhas,
  detalharMinha,
  criarMinha,
  enviarImagemEvidencia,
  listarMensagens,
  enviarMensagem,
  enviarImagemMensagem,
};
