const { Router } = require('express');
const { registrar, listarAtividades } = require('../controllers/logs.controller');
const autenticar = require('../middlewares/autenticar');
const exigirCoordenador = require('../middlewares/exigirCoordenador');

const router = Router();

// POST /api/logs — sem autenticação de propósito (ver logs.controller.js:
// o app precisa conseguir enviar logs mesmo em falhas de login/sessão).
router.post('/', registrar);

// GET /api/logs/atividades — auditoria do painel; restrita a coordenadores.
router.get('/atividades', autenticar, exigirCoordenador, listarAtividades);

module.exports = router;
