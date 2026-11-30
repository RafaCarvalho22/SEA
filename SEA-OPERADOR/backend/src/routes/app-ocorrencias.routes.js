/* =========================================================
   app-ocorrencias.routes.js
   Rotas de ocorrências consumidas pelo APP MOBILE do cidadão
   (SEA-APP) — protegidas pelo token do cidadão, não do operador.
   Ver src/controllers/app-ocorrencias.controller.js.
   ========================================================= */

const { Router } = require('express');
const autenticarCidadao = require('../middlewares/autenticarCidadao');
const controlador = require('../controllers/app-ocorrencias.controller');
const { upload, uploadEvidencia, converterErroUpload } = require('../lib/upload');
const { erroApi } = require('../middlewares/tratarErros');

const router = Router();

router.use(autenticarCidadao);

function comUpload(uploader, campo) {
  return (req, res, next) => {
    uploader.single(campo)(req, res, (erroUpload) => {
      if (erroUpload) {
        const { status, mensagem } = converterErroUpload(erroUpload);
        return next(erroApi(status, mensagem));
      }
      next();
    });
  };
}

// GET /api/app/ocorrencias
router.get('/', controlador.listarMinhas);

// POST /api/app/ocorrencias
router.post('/', controlador.criarMinha);

// GET /api/app/ocorrencias/:id
router.get('/:id', controlador.detalharMinha);

// POST /api/app/ocorrencias/:id/imagens — foto de evidência
router.post('/:id/imagens', comUpload(uploadEvidencia, 'imagem'), controlador.enviarImagemEvidencia);

// GET /api/app/ocorrencias/:id/mensagens
router.get('/:id/mensagens', controlador.listarMensagens);

// POST /api/app/ocorrencias/:id/mensagens
router.post('/:id/mensagens', controlador.enviarMensagem);

// POST /api/app/ocorrencias/:id/mensagens/imagem
router.post('/:id/mensagens/imagem', comUpload(upload, 'imagem'), controlador.enviarImagemMensagem);

module.exports = router;
