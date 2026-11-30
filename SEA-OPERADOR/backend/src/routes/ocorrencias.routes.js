const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const controlador = require('../controllers/ocorrencias.controller');
const { upload, converterErroUpload } = require('../lib/upload');
const { erroApi } = require('../middlewares/tratarErros');

const router = Router();

router.use(autenticar);

// GET /api/ocorrencias
router.get('/', controlador.listar);

// GET /api/ocorrencias/historico
// Precisa vir ANTES de "/:id" para o Express não tratar "historico" como um id.
router.get('/historico', controlador.historico);

// POST /api/ocorrencias  (reservado para o app mobile do cidadão)
router.post('/', controlador.criar);

// GET /api/ocorrencias/:id
router.get('/:id', controlador.detalhar);

// PATCH /api/ocorrencias/:id/assumir
router.patch('/:id/assumir', controlador.assumir);

// PATCH /api/ocorrencias/:id/finalizar
router.patch('/:id/finalizar', controlador.finalizar);

// PATCH /api/ocorrencias/:id/cancelar
router.patch('/:id/cancelar', controlador.cancelar);

// PATCH /api/ocorrencias/:id/suspender-cidadao — suspende o autor do
// chamado (trote). Liberação só pela coordenação do setor.
router.patch('/:id/suspender-cidadao', controlador.suspenderCidadaoDaOcorrencia);

// PATCH /api/ocorrencias/:id/transferir
router.patch('/:id/transferir', controlador.transferir);

// PATCH /api/ocorrencias/:id/transferir-setor
router.patch('/:id/transferir-setor', controlador.transferirSetor);

// POST /api/ocorrencias/:id/setores  (chama outro setor em paralelo)
router.post('/:id/setores', controlador.adicionarSetor);

// PATCH /api/ocorrencias/:id/setores/:setor/assumir
router.patch('/:id/setores/:setor/assumir', controlador.assumirSetor);

// PATCH /api/ocorrencias/:id/setores/:setor/finalizar
router.patch('/:id/setores/:setor/finalizar', controlador.finalizarSetor);

// PATCH /api/ocorrencias/:id/setores/:setor/cancelar
router.patch('/:id/setores/:setor/cancelar', controlador.cancelarSetor);

// POST /api/ocorrencias/:id/mensagens
router.post('/:id/mensagens', controlador.enviarMensagem);

// POST /api/ocorrencias/:id/mensagens/imagem
router.post('/:id/mensagens/imagem', (req, res, next) => {
  upload.single('imagem')(req, res, (erroUpload) => {
    if (erroUpload) {
      const { status, mensagem } = converterErroUpload(erroUpload);
      return next(erroApi(status, mensagem));
    }
    next();
  });
}, controlador.enviarImagem);

module.exports = router;
