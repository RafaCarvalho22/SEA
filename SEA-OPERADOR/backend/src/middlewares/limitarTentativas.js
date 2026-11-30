/* =========================================================
   limitarTentativas.js
   Freia tentativa de adivinhação de senha no login (operador e
   cidadão). Sem isso, dá para testar senha indefinidamente — e as
   contas do painel dão acesso a dados de emergência de terceiros.

   Implementado em memória de propósito: é um processo só por trás do
   Nginx e não vale puxar Redis para isso agora. Se um dia o backend
   rodar em mais de uma instância, cada uma terá sua própria contagem —
   aí a contagem precisa ir para um lugar compartilhado.
   ========================================================= */

const JANELA_MS = 15 * 60 * 1000; // 15 minutos
const MAX_TENTATIVAS = 8;

/** chave -> { tentativas, expiraEm } */
const tentativasPorChave = new Map();

// Limpeza periódica para o Map não crescer sem limite.
setInterval(() => {
  const agora = Date.now();
  for (const [chave, dados] of tentativasPorChave) {
    if (dados.expiraEm <= agora) tentativasPorChave.delete(chave);
  }
}, JANELA_MS).unref();

function chaveDaRequisicao(req) {
  // Atrás do Nginx, o IP real vem no X-Forwarded-For (ver
  // `app.set('trust proxy', 1)` em app.js).
  const ip = req.ip || req.connection?.remoteAddress || 'desconhecido';
  // Conta o login tentado junto do IP: assim uma rede inteira (NAT da
  // central) não é bloqueada porque uma pessoa errou a senha.
  const login = (req.body?.email || req.body?.login || '').toString().toLowerCase().trim();
  return `${ip}|${login}`;
}

function limitarTentativasLogin(req, res, next) {
  const chave = chaveDaRequisicao(req);
  const agora = Date.now();
  const atual = tentativasPorChave.get(chave);

  if (atual && atual.expiraEm > agora && atual.tentativas >= MAX_TENTATIVAS) {
    const minutos = Math.ceil((atual.expiraEm - agora) / 60000);
    return res.status(429).json({
      mensagem: `Muitas tentativas de login. Tente novamente em ${minutos} minuto(s).`,
    });
  }

  // Conta a tentativa agora e desconta no fim, se o login der certo —
  // assim quem acerta a senha não acumula bloqueio.
  const registro =
    atual && atual.expiraEm > agora ? atual : { tentativas: 0, expiraEm: agora + JANELA_MS };
  registro.tentativas += 1;
  tentativasPorChave.set(chave, registro);

  res.on('finish', () => {
    if (res.statusCode < 400) tentativasPorChave.delete(chave);
  });

  next();
}

module.exports = limitarTentativasLogin;
