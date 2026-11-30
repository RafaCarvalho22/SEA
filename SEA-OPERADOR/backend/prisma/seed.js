/* =========================================================
   seed.js
   Popula o banco com dados de exemplo (operadores, ocorrências,
   mensagens, notificações e um cidadão de teste), para que o painel
   web e o app mobile já tenham dados realistas para testar assim que
   o backend subir.

   Rodar com: npm run prisma:seed
   (ou automaticamente após "npx prisma migrate reset")
   ========================================================= */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const horasAtras = (h) => new Date(Date.now() - h * 60 * 60 * 1000);
const minutosAtras = (m) => new Date(Date.now() - m * 60 * 1000);

async function limparBanco() {
  // Ordem respeita as chaves estrangeiras.
  await prisma.notificacao.deleteMany();
  await prisma.mensagem.deleteMany();
  await prisma.ocorrencia.deleteMany();
  await prisma.cidadao.deleteMany();
  await prisma.logAtividade.deleteMany();
  await prisma.operador.deleteMany();
}

async function criarOperadores() {
  const senhaHash = await bcrypt.hash('1234', 10);

  const rafael = await prisma.operador.create({
    data: {
      nome: 'Rafael Andrade',
      email: 'operador@sea.gov.br',
      senhaHash,
      matricula: '20458',
      cargo: 'Operador de Central',
      status: 'Online',
      setor: 'Bombeiros',
    },
  });

  const joao = await prisma.operador.create({
    data: {
      nome: 'João Pedro Lima',
      email: 'joao@sea.gov.br',
      senhaHash,
      matricula: '19832',
      cargo: 'Operador de Central',
      status: 'Online',
      setor: 'SAMU',
    },
  });

  // Coordenador de setor de exemplo (gerencia a equipe dos Bombeiros e
  // as contas de usuários do app — ver tela "Coordenação" no painel).
  await prisma.operador.create({
    data: {
      nome: 'Carla Menezes',
      email: 'coordenador@sea.gov.br',
      senhaHash,
      matricula: '10001',
      cargo: 'Coordenador de Setor',
      status: 'Online',
      setor: 'Bombeiros',
      papel: 'coordenador',
    },
  });

  console.log('👮 Operadores criados. Login de teste: operador@sea.gov.br / 1234');
  console.log('🧭 Coordenador de teste: coordenador@sea.gov.br / 1234');
  return { rafael, joao };
}

async function criarOcorrencias({ rafael, joao }) {
  // OC-0001 — Aguardando, sem operador
  await prisma.ocorrencia.create({
    data: {
      tipo: 'Polícia',
      prioridade: 'Alta',
      status: 'Aguardando',
      endereco: 'Av. Sete de Setembro, 1250 — Salvador, BA',
      latitude: -12.9777,
      longitude: -38.5016,
      descricao: 'Cidadã relata perturbação e ameaça de vizinho no corredor do prédio.',
      criadoEm: horasAtras(6),
      cidadao: { create: {
        nome: 'Marina Costa',
        telefone: '(71) 99123-4567',
        tipoSanguineo: 'O+',
        alergias: 'Nenhuma alergia conhecida',
        alergiasMedicamentos: 'Dipirona',
        doencas: 'Hipertensão',
      } },
      mensagens: { create: [{ autor: 'cidadao', texto: 'Por favor, preciso de ajuda, ele está batendo na porta.', horario: horasAtras(6) }] },
    },
  });

  // OC-0002 — Em atendimento, com João
  await prisma.ocorrencia.create({
    data: {
      tipo: 'SAMU',
      prioridade: 'Crítica',
      status: 'Em atendimento',
      endereco: 'Rua das Flores, 88 — Salvador, BA',
      latitude: -12.9822,
      longitude: -38.4812,
      descricao: 'Emergência médica: familiar apresentando fortes dores no peito e falta de ar.',
      criadoEm: horasAtras(9),
      operador: {
        connect: {
          id: joao.id
        }
      },
      imagens: ['https://images.unsplash.com/photo-1584982751601-97dcc096659c?w=400'],
      cidadao: { create: { nome: 'Eduardo Nascimento', telefone: '(71) 99876-1122' } },
      mensagens: {
        create: [
          { autor: 'cidadao', texto: 'A ambulância já está a caminho?', horario: horasAtras(8) },
          { autor: 'operador', texto: 'Sim, o SAMU foi acionado e chega em cerca de 8 minutos.', horario: horasAtras(7) },
          { autor: 'cidadao', texto: 'Ok, estou com ele, continuo aguardando.', horario: horasAtras(3), lida: false },
        ],
      },
    },
  });

  // OC-0003 — Finalizada, por Rafael
  await prisma.ocorrencia.create({
    data: {
      tipo: 'Bombeiros',
      prioridade: 'Média',
      status: 'Finalizada',
      endereco: 'Ladeira da Barra, 210 — Salvador, BA',
      latitude: -13.0104,
      longitude: -38.5327,
      descricao: 'Princípio de incêndio em churrasqueira na área comum do condomínio, já controlado.',
      criadoEm: horasAtras(160),
      finalizadoEm: horasAtras(120),
      operador: {
        connect: {
          id: rafael.id
        }
      },
      cidadao: { create: {
        nome: 'Carlos Menezes',
        telefone: '(71) 99222-8845',
        tipoSanguineo: 'A-',
        alergias: 'Pólen, poeira',
        doencas: 'Diabetes tipo 2, asma',
      } },
      mensagens: { create: [{ autor: 'cidadao', texto: 'O fogo já foi controlado, obrigado pelo apoio.', horario: horasAtras(121) }] },
    },
  });

  // OC-0004 — Aguardando, crítica
  await prisma.ocorrencia.create({
    data: {
      tipo: 'SAMU',
      prioridade: 'Crítica',
      status: 'Aguardando',
      endereco: 'Av. Oceânica, 3400 — Salvador, BA',
      latitude: -13.0193,
      longitude: -38.5333,
      descricao: 'Idoso caiu na calçada e não consegue se levantar, aparenta dor intensa na perna.',
      criadoEm: horasAtras(2),
      cidadao: { create: { nome: 'Beatriz Souza', telefone: '(71) 99345-7890' } },
      mensagens: { create: [{ autor: 'cidadao', texto: 'Ele está consciente, mas com muita dor.', horario: horasAtras(2), lida: false }] },
    },
  });

  // OC-0005 — Cancelada
  await prisma.ocorrencia.create({
    data: {
      tipo: 'Polícia',
      prioridade: 'Baixa',
      status: 'Cancelada',
      endereco: 'Rua Chile, 55 — Salvador, BA',
      latitude: -12.9718,
      longitude: -38.5108,
      descricao: 'Solicitação de apoio cancelada pelo próprio cidadão — situação resolvida por conta própria.',
      criadoEm: horasAtras(300),
      cidadao: { create: { nome: 'Fernanda Alves', telefone: '(71) 99654-3210' } },
    },
  });

  // OC-0006 — Em atendimento, por Rafael
  await prisma.ocorrencia.create({
    data: {
      tipo: 'Bombeiros',
      prioridade: 'Alta',
      status: 'Em atendimento',
      endereco: 'Rua Miguel Calmon, 22 — Salvador, BA',
      latitude: -12.9694,
      longitude: -38.5158,
      descricao: 'Vazamento de gás sentido no corredor do prédio comercial.',
      criadoEm: minutosAtras(30),
      operador: {
        connect: {
          id: rafael.id
        }
      },
      cidadao: { create: { nome: 'Tiago Ribeiro', telefone: '(71) 99411-2233' } },
      mensagens: { create: [{ autor: 'cidadao', texto: 'O cheiro está mais forte perto da escada.', horario: minutosAtras(25) }] },
    },
  });

  console.log('🚨 6 ocorrências de exemplo criadas (OC-0001 a OC-0006).');
}

async function criarNotificacoes() {
  const oc4 = await prisma.ocorrencia.findFirst({ where: { descricao: { contains: 'Idoso caiu' } } });
  const oc2 = await prisma.ocorrencia.findFirst({ where: { descricao: { contains: 'Emergência médica' } } });
  const oc6 = await prisma.ocorrencia.findFirst({ where: { descricao: { contains: 'Vazamento de gás' } } });
  const oc3 = await prisma.ocorrencia.findFirst({ where: { descricao: { contains: 'incêndio' } } });
  const rafael = await prisma.operador.findUnique({ where: { email: 'operador@sea.gov.br' } });

  await prisma.notificacao.createMany({
    data: [
      { tipo: 'nova_ocorrencia', titulo: 'Nova ocorrência', texto: 'Uma nova ocorrência médica crítica foi registrada.', ocorrenciaId: oc4.numero, criadoEm: horasAtras(2), lida: false },
      { tipo: 'nova_mensagem', titulo: 'Nova mensagem', texto: 'Eduardo Nascimento enviou uma nova mensagem.', ocorrenciaId: oc2.numero, criadoEm: horasAtras(3), lida: false },
      { tipo: 'ocorrencia_atribuida', titulo: 'Ocorrência atribuída', texto: `Você assumiu a ocorrência OC-${String(oc6.numero).padStart(4, '0')}.`, ocorrenciaId: oc6.numero, operadorId: rafael.id, criadoEm: minutosAtras(30), lida: true },
      { tipo: 'ocorrencia_finalizada', titulo: 'Ocorrência finalizada', texto: `A ocorrência OC-${String(oc3.numero).padStart(4, '0')} foi finalizada.`, ocorrenciaId: oc3.numero, criadoEm: horasAtras(120), lida: true },
    ],
  });

  console.log('🔔 Notificações de exemplo criadas.');
}

async function criarCidadaoDeTeste() {
  const senhaHash = await bcrypt.hash('123456', 10);

  const cidadao = await prisma.cidadao.create({
    data: {
      nome: 'Maria da Silva Santos',
      cpf: '123.456.789-00',
      dataNascimento: new Date('1990-04-12'),
      email: 'maria.santos@email.com',
      telefone: '(71) 99876-5432',
      senhaHash,
      tipoSanguineo: 'O+',
    },
  });

  console.log('📱 Cidadão de teste (app mobile) criado. Login: maria.santos@email.com / 123456');
  return cidadao;
}

async function main() {
  await limparBanco();
  const operadores = await criarOperadores();
  await criarOcorrencias(operadores);
  await criarNotificacoes();
  await criarCidadaoDeTeste();
}

main()
  .then(async () => {
    console.log('✅ Seed concluído com sucesso.');
    await prisma.$disconnect();
  })
  .catch(async (erro) => {
    console.error('❌ Erro ao rodar o seed:', erro);
    await prisma.$disconnect();
    process.exit(1);
  });
