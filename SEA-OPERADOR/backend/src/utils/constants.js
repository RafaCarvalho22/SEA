/* =========================================================
   constants.js
   Valores permitidos para os campos de domínio, usados na validação
   das rotas. Mantidos como listas simples (em vez de enum do Prisma)
   para o código continuar fácil de ler e de ajustar.
   ========================================================= */

const TIPOS_OCORRENCIA = [
  'Polícia',
  'SAMU',
  'Bombeiros',
  'Defesa Civil',
  'Secretaria dos Direitos Humanos',
  'Delegacia da Mulher',
  'Disque-Denúncia',
  'Polícia Rodoviária Federal',
  'Polícia Federal',
  'Polícia Civil',
  'Polícia Rodoviária Estadual',
  'Outro',
];

const PRIORIDADES = ['Baixa', 'Média', 'Alta', 'Crítica'];

/// Os setores da central são os próprios tipos de ocorrência — cada
/// operador pertence a um setor e só enxerga ocorrências desse tipo.
const SETORES = TIPOS_OCORRENCIA;

const STATUS_OCORRENCIA = ['Aguardando', 'Em atendimento', 'Finalizada', 'Cancelada'];

const AUTORES_MENSAGEM = ['cidadao', 'operador'];

module.exports = {
  TIPOS_OCORRENCIA,
  SETORES,
  PRIORIDADES,
  STATUS_OCORRENCIA,
  AUTORES_MENSAGEM,
};
