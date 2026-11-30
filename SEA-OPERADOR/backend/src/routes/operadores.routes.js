const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const controlador = require('../controllers/operadores.controller');

const router = Router();

router.use(autenticar);

// GET /api/operadores
router.get('/', controlador.listar);

// GET /api/operadores/me
router.get('/me', controlador.buscarAtual);

// PATCH /api/operadores/me
router.patch('/me', controlador.atualizar);

module.exports = router;
