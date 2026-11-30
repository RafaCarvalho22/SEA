/* =========================================================
   tratarErros.js
   Middleware central de tratamento de erros. Qualquer `next(erro)`
   chamado nas rotas/controllers cai aqui, garantindo uma resposta
   JSON consistente para o frontend (que espera { mensagem }).
   ========================================================= */

function tratarErros(erro, req, res, next) { // eslint-disable-line no-unused-vars
  console.error('[erro]', erro);

  const status = erro.status || 500;
  const mensagem = erro.expuser
    ? erro.message
    : 'Erro interno no servidor. Tente novamente em instantes.';

  res.status(status).json({ mensagem });
}

/** Cria um erro "seguro de expor" ao usuário, com status HTTP definido. */
function erroApi(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  erro.expuser = true;
  return erro;
}

module.exports = { tratarErros, erroApi };
