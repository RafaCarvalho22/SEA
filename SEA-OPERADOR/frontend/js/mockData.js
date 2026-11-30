/* =========================================================
   mockData.js
   Dados temporários (seção 22 do briefing) que simulam o que viria
   do backend Express + Prisma + PostgreSQL.

   Modelo conceitual (seção 23), compatível com um futuro schema.prisma:

     model Usuario {           model Ocorrencia {          model Mensagem {
       id                        id                          id
       nome                      tipo                        ocorrenciaId
       telefone                  prioridade                  autor ("cidadao" | "operador")
     }                           status                      texto
                                 localizacao                 horario
     model Operador {            usuarioId  -> Usuario         lida
       id                        operadorId -> Operador      }
       nome                      descricao
       email                     imagens[]                 model Notificacao {
       matricula                 mensagens[] -> Mensagem      id
       cargo                   }                              tipo
     }                                                        titulo
                                                              texto
                                                              ocorrenciaId
                                                              lida
                                                            }

   Tudo é persistido em localStorage sob a chave "sea_mock_db" para que
   as ações do operador (assumir, finalizar, enviar mensagem...) pareçam
   reais entre navegações de página, mesmo sem um backend.
   ========================================================= */

const CHAVE_MOCK_DB = 'sea_mock_db';

function gerarBancoInicial() {
  const agora = Date.now();
  const h = (minAtras) => new Date(agora - minAtras * 60000).toISOString();

  return {
    operadores: [
      { id: 'op-1', nome: 'Rafael Andrade', email: 'operador@sea.gov.br', matricula: '20458', cargo: 'Operador de Central', status: 'Online' },
      { id: 'op-2', nome: 'João Pedro Lima', email: 'joao@sea.gov.br', matricula: '19832', cargo: 'Operador de Central', status: 'Online' },
    ],
    operadorLogadoId: 'op-1',

    ocorrencias: [
      {
        id: 'OC-0001',
        tipo: 'Polícia',
        prioridade: 'Alta',
        status: 'Aguardando',
        criadoEm: h(6),
        localizacao: { endereco: 'Av. Sete de Setembro, 1250 — Salvador, BA', lat: -12.9777, lng: -38.5016 },
        cidadao: { nome: 'Marina Costa', telefone: '(71) 99123-4567' },
        descricao: 'Cidadã relata perturbação e ameaça de vizinho no corredor do prédio.',
        operadorId: null,
        imagens: [],
        mensagens: [
          { id: 'm1', autor: 'cidadao', texto: 'Por favor, preciso de ajuda, ele está batendo na porta.', horario: h(6), lida: true },
        ],
      },
      {
        id: 'OC-0002',
        tipo: 'SAMU',
        prioridade: 'Crítica',
        status: 'Em atendimento',
        criadoEm: h(9),
        localizacao: { endereco: 'Rua das Flores, 88 — Salvador, BA', lat: -12.9822, lng: -38.4812 },
        cidadao: { nome: 'Eduardo Nascimento', telefone: '(71) 99876-1122' },
        descricao: 'Emergência médica: familiar apresentando fortes dores no peito e falta de ar.',
        operadorId: 'op-2',
        imagens: ['https://images.unsplash.com/photo-1584982751601-97dcc096659c?w=400'],
        mensagens: [
          { id: 'm1', autor: 'cidadao', texto: 'A ambulância já está a caminho?', horario: h(8), lida: true },
          { id: 'm2', autor: 'operador', texto: 'Sim, o SAMU foi acionado e chega em cerca de 8 minutos.', horario: h(7), lida: true },
          { id: 'm3', autor: 'cidadao', texto: 'Ok, estou com ele, continuo aguardando.', horario: h(3), lida: false },
        ],
      },
      {
        id: 'OC-0003',
        tipo: 'Bombeiros',
        prioridade: 'Média',
        status: 'Finalizada',
        criadoEm: h(160),
        finalizadoEm: h(120),
        localizacao: { endereco: 'Ladeira da Barra, 210 — Salvador, BA', lat: -13.0104, lng: -38.5327 },
        cidadao: { nome: 'Carlos Menezes', telefone: '(71) 99222-8845' },
        descricao: 'Princípio de incêndio em churrasqueira na área comum do condomínio, já controlado.',
        operadorId: 'op-1',
        imagens: [],
        mensagens: [
          { id: 'm1', autor: 'cidadao', texto: 'O fogo já foi controlado, obrigado pelo apoio.', horario: h(121), lida: true },
        ],
      },
      {
        id: 'OC-0004',
        tipo: 'Emergência Médica',
        prioridade: 'Crítica',
        status: 'Aguardando',
        criadoEm: h(2),
        localizacao: { endereco: 'Av. Oceânica, 3400 — Salvador, BA', lat: -13.0193, lng: -38.5333 },
        cidadao: { nome: 'Beatriz Souza', telefone: '(71) 99345-7890' },
        descricao: 'Idoso caiu na calçada e não consegue se levantar, aparenta dor intensa na perna.',
        operadorId: null,
        imagens: [],
        mensagens: [
          { id: 'm1', autor: 'cidadao', texto: 'Ele está consciente, mas com muita dor.', horario: h(2), lida: false },
        ],
      },
      {
        id: 'OC-0005',
        tipo: 'Polícia',
        prioridade: 'Baixa',
        status: 'Cancelada',
        criadoEm: h(300),
        localizacao: { endereco: 'Rua Chile, 55 — Salvador, BA', lat: -12.9718, lng: -38.5108 },
        cidadao: { nome: 'Fernanda Alves', telefone: '(71) 99654-3210' },
        descricao: 'Solicitação de apoio cancelada pelo próprio cidadão — situação resolvida por conta própria.',
        operadorId: null,
        imagens: [],
        mensagens: [],
      },
      {
        id: 'OC-0006',
        tipo: 'Bombeiros',
        prioridade: 'Alta',
        status: 'Em atendimento',
        criadoEm: h(30),
        localizacao: { endereco: 'Rua Miguel Calmon, 22 — Salvador, BA', lat: -12.9694, lng: -38.5158 },
        cidadao: { nome: 'Tiago Ribeiro', telefone: '(71) 99411-2233' },
        descricao: 'Vazamento de gás sentido no corredor do prédio comercial.',
        operadorId: 'op-1',
        imagens: [],
        mensagens: [
          { id: 'm1', autor: 'cidadao', texto: 'O cheiro está mais forte perto da escada.', horario: h(25), lida: true },
        ],
      },
    ],

    notificacoes: [
      { id: 'n1', tipo: 'nova_ocorrencia', titulo: 'Nova ocorrência', texto: 'Uma nova ocorrência médica crítica foi registrada.', ocorrenciaId: 'OC-0004', criadoEm: h(2), lida: false },
      { id: 'n2', tipo: 'nova_mensagem', titulo: 'Nova mensagem', texto: 'Eduardo Nascimento enviou uma nova mensagem.', ocorrenciaId: 'OC-0002', criadoEm: h(3), lida: false },
      { id: 'n3', tipo: 'ocorrencia_atribuida', titulo: 'Ocorrência atribuída', texto: 'Você assumiu a ocorrência OC-0006.', ocorrenciaId: 'OC-0006', criadoEm: h(30), lida: true },
      { id: 'n4', tipo: 'ocorrencia_finalizada', titulo: 'Ocorrência finalizada', texto: 'A ocorrência OC-0003 foi finalizada.', ocorrenciaId: 'OC-0003', criadoEm: h(120), lida: true },
    ],
  };
}

function obterBanco() {
  const bruto = localStorage.getItem(CHAVE_MOCK_DB);
  if (!bruto) {
    const inicial = gerarBancoInicial();
    localStorage.setItem(CHAVE_MOCK_DB, JSON.stringify(inicial));
    return inicial;
  }
  return JSON.parse(bruto);
}

function salvarBanco(banco) {
  localStorage.setItem(CHAVE_MOCK_DB, JSON.stringify(banco));
}

function atraso(ms = 260) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nomeOperador(banco, operadorId) {
  const op = banco.operadores.find((o) => o.id === operadorId);
  return op ? op.nome : null;
}

const MockAPI = {

  async login(email, senha) {
    await atraso();
    if (!email || !senha || senha.length < 4) {
      throw new Error('E-mail/matrícula ou senha inválidos.');
    }
    const banco = obterBanco();
    const operador = banco.operadores[0];
    return {
      token: 'mock-token-' + Date.now(),
      operador: { id: operador.id, nome: operador.nome, email: operador.email, cargo: operador.cargo },
    };
  },

  async buscarOcorrencias(filtros = {}) {
    await atraso();
    const banco = obterBanco();
    let lista = [...banco.ocorrencias];

    if (filtros.status) lista = lista.filter((o) => o.status === filtros.status);
    if (filtros.tipo) lista = lista.filter((o) => o.tipo === filtros.tipo);
    if (filtros.prioridade) lista = lista.filter((o) => o.prioridade === filtros.prioridade);
    if (filtros.operadorId) lista = lista.filter((o) => o.operadorId === filtros.operadorId);
    if (filtros.busca) {
      const termo = filtros.busca.toLowerCase();
      lista = lista.filter((o) =>
        o.id.toLowerCase().includes(termo) ||
        o.tipo.toLowerCase().includes(termo) ||
        o.cidadao.nome.toLowerCase().includes(termo) ||
        o.localizacao.endereco.toLowerCase().includes(termo)
      );
    }

    lista.sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm));

    return lista.map((o) => ({
      ...o,
      operadorNome: nomeOperador(banco, o.operadorId),
      totalMensagens: o.mensagens.length,
      naoLidas: o.mensagens.filter((m) => m.autor === 'cidadao' && !m.lida).length,
    }));
  },

  async buscarOcorrencia(id) {
    await atraso();
    const banco = obterBanco();
    const ocorrencia = banco.ocorrencias.find((o) => o.id === id);
    if (!ocorrencia) throw new Error('Ocorrência não encontrada.');
    return { ...ocorrencia, operadorNome: nomeOperador(banco, ocorrencia.operadorId) };
  },

  async assumirOcorrencia(id) {
    await atraso();
    const banco = obterBanco();
    const ocorrencia = banco.ocorrencias.find((o) => o.id === id);
    if (!ocorrencia) throw new Error('Ocorrência não encontrada.');
    ocorrencia.status = 'Em atendimento';
    ocorrencia.operadorId = banco.operadorLogadoId;
    banco.notificacoes.unshift({
      id: 'n' + Date.now(),
      tipo: 'ocorrencia_atribuida',
      titulo: 'Ocorrência atribuída',
      texto: `Você assumiu a ocorrência ${id}.`,
      ocorrenciaId: id,
      criadoEm: new Date().toISOString(),
      lida: false,
    });
    salvarBanco(banco);
    return { ...ocorrencia, operadorNome: nomeOperador(banco, ocorrencia.operadorId) };
  },

  async finalizarOcorrencia(id) {
    await atraso();
    const banco = obterBanco();
    const ocorrencia = banco.ocorrencias.find((o) => o.id === id);
    if (!ocorrencia) throw new Error('Ocorrência não encontrada.');
    ocorrencia.status = 'Finalizada';
    ocorrencia.finalizadoEm = new Date().toISOString();
    banco.notificacoes.unshift({
      id: 'n' + Date.now(),
      tipo: 'ocorrencia_finalizada',
      titulo: 'Ocorrência finalizada',
      texto: `A ocorrência ${id} foi finalizada.`,
      ocorrenciaId: id,
      criadoEm: new Date().toISOString(),
      lida: false,
    });
    salvarBanco(banco);
    return ocorrencia;
  },

  async enviarMensagem(ocorrenciaId, texto) {
    await atraso(150);
    const banco = obterBanco();
    const ocorrencia = banco.ocorrencias.find((o) => o.id === ocorrenciaId);
    if (!ocorrencia) throw new Error('Ocorrência não encontrada.');
    const mensagem = {
      id: 'm' + Date.now(),
      autor: 'operador',
      texto,
      horario: new Date().toISOString(),
      lida: true,
    };
    ocorrencia.mensagens.push(mensagem);
    salvarBanco(banco);

    // Simula uma resposta automática do cidadão para deixar o chat "vivo".
    setTimeout(() => {
      const banco2 = obterBanco();
      const oc2 = banco2.ocorrencias.find((o) => o.id === ocorrenciaId);
      if (oc2 && oc2.status !== 'Finalizada') {
        oc2.mensagens.push({
          id: 'm' + Date.now(),
          autor: 'cidadao',
          texto: 'Entendido, obrigado(a) pela atenção!',
          horario: new Date().toISOString(),
          lida: false,
        });
        salvarBanco(banco2);
        window.dispatchEvent(new CustomEvent('sea:nova-mensagem', { detail: { ocorrenciaId } }));
      }
    }, 2500);

    return mensagem;
  },

  async buscarHistorico(filtros = {}) {
    await atraso();
    const banco = obterBanco();
    let lista = banco.ocorrencias.filter((o) => o.status === 'Finalizada' || o.status === 'Cancelada');

    if (filtros.status) lista = lista.filter((o) => o.status === filtros.status);
    if (filtros.tipo) lista = lista.filter((o) => o.tipo === filtros.tipo);
    if (filtros.prioridade) lista = lista.filter((o) => o.prioridade === filtros.prioridade);
    if (filtros.busca) {
      const termo = filtros.busca.toLowerCase();
      lista = lista.filter((o) => o.id.toLowerCase().includes(termo) || o.cidadao.nome.toLowerCase().includes(termo));
    }

    return lista.map((o) => ({ ...o, operadorNome: nomeOperador(banco, o.operadorId) }));
  },

  async buscarNotificacoes() {
    await atraso(120);
    const banco = obterBanco();
    return [...banco.notificacoes].sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm));
  },

  async marcarNotificacaoLida(id) {
    await atraso(80);
    const banco = obterBanco();
    const notificacao = banco.notificacoes.find((n) => n.id === id);
    if (notificacao) notificacao.lida = true;
    salvarBanco(banco);
    return notificacao;
  },

  async buscarOperadorAtual() {
    await atraso(120);
    const banco = obterBanco();
    return banco.operadores.find((o) => o.id === banco.operadorLogadoId);
  },

  async atualizarPerfil(dados) {
    await atraso();
    const banco = obterBanco();
    const operador = banco.operadores.find((o) => o.id === banco.operadorLogadoId);
    Object.assign(operador, dados);
    salvarBanco(banco);
    return operador;
  },
};
