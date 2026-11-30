const { Router } = require('express');
const prisma = require('../lib/prisma');

const authRoutes = require('./auth.routes');
const ocorrenciasRoutes = require('./ocorrencias.routes');
const notificacoesRoutes = require('./notificacoes.routes');
const operadoresRoutes = require('./operadores.routes');
const coordenacaoRoutes = require('./coordenacao.routes');

// Rotas consumidas pelo app mobile do cidadão (SEA-APP) — autenticação
// separada da do painel do operador (ver middlewares/autenticarCidadao.js).
const usuariosRoutes = require('./usuarios.routes');
const appOcorrenciasRoutes = require('./app-ocorrencias.routes');
const appNotificacoesRoutes = require('./app-notificacoes.routes');
const logsRoutes = require('./logs.routes');

const router = Router();

// Usado por monitoramento externo (UptimeRobot e afins) e pelo script
// deploy/monitorar.sh. Confere o banco de verdade: responder "ok" com o
// Postgres fora faria o monitor achar que está tudo bem enquanto
// nenhuma ocorrência consegue ser registrada.
router.get('/saude', async (req, res) => {
  const inicio = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      servico: 'SEA — API do operador',
      banco: 'ok',
      bancoMs: Date.now() - inicio,
      tempoNoAr: Math.round(process.uptime()),
    });
  } catch (erro) {
    // 503 é o que faz o monitor disparar o alerta — com 200 ele
    // continuaria achando que o serviço está de pé.
    res.status(503).json({
      status: 'degradado',
      servico: 'SEA — API do operador',
      banco: 'indisponivel',
      detalhe: erro.message,
    });
  }
});

// ---------- Painel do operador (SEA-OPERADOR/frontend) ----------
router.use('/auth', authRoutes);
router.use('/ocorrencias', ocorrenciasRoutes);
router.use('/notificacoes', notificacoesRoutes);
router.use('/operadores', operadoresRoutes);
// Gestão de equipe e de usuários do app — só coordenador de setor.
router.use('/coordenacao', coordenacaoRoutes);

// ---------- App mobile do cidadão (sea_app) ----------
router.use('/usuarios', usuariosRoutes);
router.use('/app/ocorrencias', appOcorrenciasRoutes);
router.use('/app/notificacoes', appNotificacoesRoutes);
router.use('/logs', logsRoutes);

module.exports = router;
