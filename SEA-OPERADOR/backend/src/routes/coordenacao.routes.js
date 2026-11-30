const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const exigirCoordenador = require('../middlewares/exigirCoordenador');
const controlador = require('../controllers/coordenacao.controller');

const router = Router();

router.use(autenticar, exigirCoordenador);

// ---- Operadores do setor do coordenador ----
router.get('/operadores', controlador.listarOperadores);
router.post('/operadores', controlador.criarOperador);
router.patch('/operadores/:id/setor', controlador.mudarSetorOperador);
router.delete('/operadores/:id', controlador.removerOperador);

// ---- Usuários do app ----
router.get('/usuarios', controlador.listarUsuarios);
router.patch('/usuarios/:id/suspender', controlador.suspenderUsuario);
router.patch('/usuarios/:id/liberar', controlador.liberarUsuario);
router.delete('/usuarios/:id', controlador.removerUsuario);

module.exports = router;
