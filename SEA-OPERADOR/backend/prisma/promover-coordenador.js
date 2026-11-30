/* =========================================================
   promover-coordenador.js
   Torna um operador existente COORDENADOR do setor dele (ou de outro
   setor informado). É o jeito de criar o primeiro coordenador — pelo
   painel, só um coordenador consegue gerenciar contas.

   Uso:
     npm run promover-coordenador -- <email-ou-matricula> [setor]
   Exemplos:
     npm run promover-coordenador -- operador@sea.gov.br
     npm run promover-coordenador -- 20458 "SAMU"
   ========================================================= */

const { PrismaClient } = require('@prisma/client');
const { SETORES } = require('../src/utils/constants');

const prisma = new PrismaClient();

async function main() {
  const [login, setorInformado] = process.argv.slice(2);
  if (!login) {
    console.error('Uso: npm run promover-coordenador -- <email-ou-matricula> [setor]');
    process.exit(1);
  }

  const operador = await prisma.operador.findFirst({
    where: { OR: [{ email: login }, { matricula: login }], removidoEm: null },
  });
  if (!operador) {
    console.error(`Nenhum operador ativo encontrado para "${login}".`);
    process.exit(1);
  }

  const setor = setorInformado || operador.setor;
  if (!setor) {
    console.error('Este operador não tem setor. Informe o setor como segundo argumento.');
    process.exit(1);
  }
  if (!SETORES.includes(setor)) {
    console.error(`Setor inválido: "${setor}". Válidos: ${SETORES.join(', ')}`);
    process.exit(1);
  }

  await prisma.operador.update({
    where: { id: operador.id },
    data: { papel: 'coordenador', setor, cargo: 'Coordenador de Setor' },
  });
  console.log(`✅ ${operador.nome} agora é coordenador do setor ${setor}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
