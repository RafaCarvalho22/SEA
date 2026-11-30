const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const controlador = require('../controllers/notificacoes.controller');

const router = Router();

router.use(autenticar);

// GET /api/notificacoes
router.get('/', controlador.listar);

// PATCH /api/notificacoes/lidas — antes da rota com :id, senão "lidas"
// seria capturado como um id.
router.patch('/lidas', controlador.marcarTodasLidas);

// PATCH /api/notificacoes/:id/lida
router.patch('/:id/lida', controlador.marcarLida);

module.exports = router;
