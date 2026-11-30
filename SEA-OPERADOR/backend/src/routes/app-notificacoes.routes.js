const { Router } = require('express');
const autenticarCidadao = require('../middlewares/autenticarCidadao');
const controlador = require('../controllers/app-notificacoes.controller');

const router = Router();

router.use(autenticarCidadao);

// GET /api/app/notificacoes
router.get('/', controlador.listar);

// PATCH /api/app/notificacoes/lidas — antes da rota com :id, senão
// "lidas" seria capturado como um id.
router.patch('/lidas', controlador.marcarTodasLidas);

// PATCH /api/app/notificacoes/:id/lida
router.patch('/:id/lida', controlador.marcarLida);

module.exports = router;
