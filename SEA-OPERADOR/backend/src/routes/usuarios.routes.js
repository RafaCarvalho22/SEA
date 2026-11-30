const { Router } = require('express');
const autenticarCidadao = require('../middlewares/autenticarCidadao');
const controlador = require('../controllers/usuarios.controller');
const { uploadFotoPerfil, converterErroUpload } = require('../lib/upload');
const { erroApi } = require('../middlewares/tratarErros');

const router = Router();

router.use(autenticarCidadao);

// GET /api/usuarios/me
router.get('/me', controlador.buscarAtual);

// PUT /api/usuarios/me
router.put('/me', controlador.atualizar);

// PUT /api/usuarios/me/senha
router.put('/me/senha', controlador.atualizarSenha);

// POST /api/usuarios/me/foto
router.post('/me/foto', (req, res, next) => {
  uploadFotoPerfil.single('foto')(req, res, (erroUpload) => {
    if (erroUpload) {
      const { status, mensagem } = converterErroUpload(erroUpload);
      return next(erroApi(status, mensagem));
    }
    next();
  });
}, controlador.atualizarFoto);

module.exports = router;
