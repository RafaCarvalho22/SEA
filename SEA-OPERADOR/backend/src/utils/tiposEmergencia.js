/* =========================================================
   tiposEmergencia.js
   O app mobile do cidadão (SEA-APP) trabalha com códigos curtos em
   maiúsculas (ex.: "POLICIA", "MEDICA") para os tipos de emergência e
   para o grau de criticidade escolhido pelo cidadão — ver
   lib/utils/constants.dart no projeto Flutter. Internamente, porém, o
   banco (e o painel do operador) usa os nomes por extenso em
   português (ver TIPOS_OCORRENCIA em ./constants.js), que também são
   os nomes dos setores.

   Este módulo converte entre as duas representações, para que nenhum
   dos dois lados precise conhecer o formato do outro.
   ========================================================= */

// Código do app mobile -> nome do setor/tipo usado no banco.
const CODIGO_PARA_TIPO = {
  POLICIA: 'Polícia',
  MEDICA: 'SAMU',
  BOMBEIROS: 'Bombeiros',
  DEFESA_CIVIL: 'Defesa Civil',
  DIREITOS_HUMANOS: 'Secretaria dos Direitos Humanos',
  DELEGACIA_MULHER: 'Delegacia da Mulher',
  DISQUE_DENUNCIA: 'Disque-Denúncia',
  PRF: 'Polícia Rodoviária Federal',
  POLICIA_FEDERAL: 'Polícia Federal',
  POLICIA_CIVIL: 'Polícia Civil',
  PRE: 'Polícia Rodoviária Estadual',
  OUTRO: 'Outro',
};

const TIPO_PARA_CODIGO = Object.fromEntries(
  Object.entries(CODIGO_PARA_TIPO).map(([codigo, tipo]) => [tipo, codigo])
);

// Grau de criticidade escolhido no app -> prioridade usada no banco
// (ver PRIORIDADES em ./constants.js). O app nunca produz "Crítica" —
// esse nível fica reservado para o operador reclassificar manualmente.
const GRAU_PARA_PRIORIDADE = {
  DUVIDA: 'Baixa',
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  ALTA: 'Alta',
};

// Status interno (banco) -> código usado pelo app mobile.
const STATUS_PARA_CODIGO = {
  Aguardando: 'AGUARDANDO',
  'Em atendimento': 'EM_ATENDIMENTO',
  Finalizada: 'FINALIZADA',
  Cancelada: 'CANCELADA',
};

// tipo da notificação (banco) -> código do enum TipoNotificacao do app.
const TIPO_NOTIFICACAO_PARA_CODIGO = {
  nova_mensagem: 'novaMensagem',
  ocorrencia_finalizada: 'ocorrenciaFinalizada',
  ocorrencia_atribuida: 'operadorAssumiu',
  ocorrencia_cancelada: 'ocorrenciaAtualizada',
  ocorrencia_transferida: 'ocorrenciaAtualizada',
  nova_ocorrencia: 'ocorrenciaAtualizada',
};

function tipoParaCodigo(tipo) {
  return TIPO_PARA_CODIGO[tipo] || 'OUTRO';
}

function codigoParaTipo(codigo) {
  return CODIGO_PARA_TIPO[codigo] || null;
}

// Prioridade usada no banco -> grau de criticidade do app (caminho
// inverso de GRAU_PARA_PRIORIDADE). Como duas opções do app colapsam em
// "Baixa", e "Crítica" só existe no banco (reclassificação do
// operador), o valor devolvido é aproximado — serve para exibição no
// app, nunca é usado para decisões do backend.
const PRIORIDADE_PARA_GRAU = {
  Baixa: 'BAIXA',
  Média: 'MEDIA',
  Alta: 'ALTA',
  Crítica: 'ALTA',
};

function grauParaPrioridade(grau) {
  return GRAU_PARA_PRIORIDADE[grau] || 'Baixa';
}

function prioridadeParaGrau(prioridade) {
  return PRIORIDADE_PARA_GRAU[prioridade] || null;
}

function statusParaCodigo(status) {
  return STATUS_PARA_CODIGO[status] || 'AGUARDANDO';
}

function tipoNotificacaoParaCodigo(tipo) {
  return TIPO_NOTIFICACAO_PARA_CODIGO[tipo] || 'ocorrenciaAtualizada';
}

module.exports = {
  codigoParaTipo,
  tipoParaCodigo,
  grauParaPrioridade,
  prioridadeParaGrau,
  statusParaCodigo,
  tipoNotificacaoParaCodigo,
};
