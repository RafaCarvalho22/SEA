const { Router } = require('express');
const {
  login,
  registrarCidadao,
  loginCidadao,
  esqueciSenhaCidadao,
  redefinirSenhaCidadao,
} = require('../controllers/auth.controller');

const limitarTentativasLogin = require('../middlewares/limitarTentativas');

const router = Router();

// POST /api/auth/login — painel do operador
router.post('/login', limitarTentativasLogin, login);

// ---------- Autenticação do cidadão (app mobile SEA-APP) ----------
// POST /api/auth/cidadao/registrar
router.post('/cidadao/registrar', registrarCidadao);

// POST /api/auth/cidadao/login
router.post('/cidadao/login', limitarTentativasLogin, loginCidadao);

// POST /api/auth/cidadao/esqueci-senha
router.post('/cidadao/esqueci-senha', limitarTentativasLogin, esqueciSenhaCidadao);

// POST /api/auth/cidadao/redefinir-senha
router.post('/cidadao/redefinir-senha', limitarTentativasLogin, redefinirSenhaCidadao);

module.exports = router;
