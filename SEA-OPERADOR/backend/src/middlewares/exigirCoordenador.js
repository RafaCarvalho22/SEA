/* =========================================================
   exigirCoordenador.js
   Usar DEPOIS de `autenticar`: libera a rota só para operador com papel
   "coordenador" e setor definido (o coordenador gerencia a equipe do
   próprio setor — sem setor não haveria equipe a gerenciar).
   ========================================================= */

const { ehCoordenador } = require('../utils/contas');

function exigirCoordenador(req, res, next) {
  if (!ehCoordenador(req.operador)) {
    return res.status(403).json({ mensagem: 'Apenas coordenadores de setor podem fazer isso.' });
  }
  if (!req.operador.setor) {
    return res.status(403).json({ mensagem: 'Sua conta de coordenador não tem setor definido.' });
  }
  next();
}

module.exports = exigirCoordenador;
