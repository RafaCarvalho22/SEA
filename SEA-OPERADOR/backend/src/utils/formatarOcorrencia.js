/* =========================================================
   formatarOcorrencia.js
   Converte o registro do Prisma (com cidadao/operador/mensagens/
   setoresAdicionais incluídos) no formato de objeto que o painel web
   do operador consome (frontend/js/*.js), para manter a mesma forma
   de dados em toda a API.

   IMPORTANTE — setores em paralelo: desde que uma ocorrência pode ser
   atendida por mais de um setor ao mesmo tempo (setor principal +
   setoresAdicionais), os campos `status`, `operadorId`, `operadorNome`,
   `finalizadoEm` e `resolucao` do objeto retornado são "relativos" a
   quem está pedindo (o segundo parâmetro `operadorAtual`): cada setor
   enxerga o andamento do SEU PRÓPRIO atendimento, não o do setor do
   colega. O detalhamento de TODOS os setores envolvidos vem à parte,
   no campo `setores`.
   ========================================================= */

const { formatarCodigo } = require('./codigoOcorrencia');
const { textoParaLeitor } = require('../lib/traducao');

function formatarMensagem(mensagem, idiomaLeitor = 'pt-BR') {
  // No idioma do operador, mas sempre com o original junto: tradução
  // automática erra, e o que o cidadão realmente escreveu precisa
  // continuar à mão (ver lib/traducao.js).
  const conteudo = textoParaLeitor(mensagem, idiomaLeitor);

  return {
    id: String(mensagem.id),
    autor: mensagem.autor,
    texto: conteudo.texto,
    textoOriginal: conteudo.textoOriginal,
    traduzida: conteudo.traduzida,
    idiomaOriginal: conteudo.idiomaOriginal,
    imagemUrl: mensagem.imagemUrl || null,
    horario: mensagem.horario.toISOString(),
    lida: mensagem.lida,
    // Quem enviou, quando autor = "operador" — usado pelo chat pra
    // mostrar o nome do colega que respondeu (como num chat em grupo)
    // quando mais de um setor está envolvido na ocorrência.
    operadorId: mensagem.operadorId || null,
    operadorNome: mensagem.operador?.nome || null,
  };
}

function formatarDataOuNulo(data) {
  return data ? data.toISOString() : null;
}

/** @param {object} ocorrencia registro do Prisma com cidadao, operador,
 *  mensagens e setoresAdicionais (com seu próprio operador) incluídos.
 *  @param {object} [operadorAtual] o operador autenticado que está
 *  pedindo os dados — usado para decidir qual setor é "o meu" quando a
 *  ocorrência tem mais de um setor envolvido. */
function formatarOcorrencia(ocorrencia, operadorAtual) {
  const mensagens = (ocorrencia.mensagens || [])
    .slice()
    .sort((a, b) => a.horario - b.horario)
    .map((m) => formatarMensagem(m, operadorAtual?.idiomaChat));

  const setorPrincipal = {
    setor: ocorrencia.tipo,
    principal: true,
    status: ocorrencia.status,
    operadorId: ocorrencia.operadorId,
    operadorNome: ocorrencia.operador?.nome || null,
    finalizadoEm: formatarDataOuNulo(ocorrencia.finalizadoEm),
    resolucao: ocorrencia.resolucao || null,
  };

  const setoresAdicionais = (ocorrencia.setoresAdicionais || []).map((s) => ({
    setor: s.setor,
    principal: false,
    status: s.status,
    operadorId: s.operadorId,
    operadorNome: s.operador?.nome || null,
    finalizadoEm: formatarDataOuNulo(s.finalizadoEm),
    resolucao: s.resolucao || null,
  }));

  const setores = [setorPrincipal, ...setoresAdicionais];

  // Qual entrada de "setores" é "a minha", na perspectiva de quem pediu:
  // 1) o setor atual do operador, se ele estiver envolvido nesta ocorrência;
  // 2) senão, algum setor onde ele foi o operador responsável no passado
  //    (ex.: ele trocou de setor depois de já ter atendido essa parte);
  // 3) por fim, o setor principal (comportamento padrão / sem setor definido).
  const meuSetor =
    (operadorAtual?.setor && setores.find((s) => s.setor === operadorAtual.setor)) ||
    (operadorAtual?.id && setores.find((s) => s.operadorId === operadorAtual.id)) ||
    setorPrincipal;

  return {
    id: formatarCodigo(ocorrencia.numero),
    tipo: ocorrencia.tipo,
    prioridade: ocorrencia.prioridade,
    status: meuSetor.status,
    criadoEm: ocorrencia.criadoEm.toISOString(),
    finalizadoEm: meuSetor.finalizadoEm,
    resolucao: meuSetor.resolucao,
    localizacao: {
      endereco: ocorrencia.endereco,
      lat: ocorrencia.latitude,
      lng: ocorrencia.longitude,
    },
    cidadao: {
      nome: ocorrencia.cidadao?.nome,
      telefone: ocorrencia.cidadao?.telefone || null,
      fotoUrl: ocorrencia.cidadao?.fotoUrl || null,
      dadosMedicos: {
        tipoSanguineo: ocorrencia.cidadao?.tipoSanguineo || null,
        alergias: ocorrencia.cidadao?.alergias || null,
        alergiasMedicamentos: ocorrencia.cidadao?.alergiasMedicamentos || null,
        doencas: ocorrencia.cidadao?.doencas || null,
      },
    },
    descricao: ocorrencia.descricao,
    operadorId: meuSetor.operadorId,
    operadorNome: meuSetor.operadorNome,
    imagens: ocorrencia.imagens || [],
    mensagens,
    totalMensagens: mensagens.length,
    naoLidas: mensagens.filter((m) => m.autor === 'cidadao' && !m.lida).length,
    // Detalhamento de TODOS os setores envolvidos (principal + adicionais),
    // usado na tela de atendimento para mostrar quem está cuidando de quê.
    setores,
  };
}

module.exports = { formatarOcorrencia };
