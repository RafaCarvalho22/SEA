/* =========================================================
   app.js
   Configuração do Express: middlewares globais, rotas e tratamento
   de erros. Separado de server.js para facilitar testes futuros.
   ========================================================= */

const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const rotas = require('./routes');
const { tratarErros } = require('./middlewares/tratarErros');

const app = express();

// Atrás do Nginx/cloudflared NA MESMA MÁQUINA: faz req.ip trazer o IP
// real do cliente (usado pelos limitadores) em vez do IP do proxy.
// 'loopback' só confia no cabeçalho X-Forwarded-For quando a conexão
// vem do próprio servidor — ninguém de fora consegue forjar o IP.
app.set('trust proxy', 'loopback');

// Cabeçalhos de segurança (inclui X-Content-Type-Options: nosniff, que
// impede o navegador de "adivinhar" que um upload é HTML/script).
// CSP desligado por enquanto: o painel carrega scripts de CDN.

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  // O OpenStreetMap exige saber de qual site vem o pedido do mapa.
  // Envia só o domínio (sem caminho nem parâmetros) para outros sites.
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

// Além do painel do operador (frontend web), o app mobile do cidadão
// também pode rodar como app Flutter Web em outra porta durante o
// desenvolvimento — por isso a lista é configurável via CORS_ORIGIN no
// .env (mesma variável já usada pelo Socket.IO, ver lib/socket.js),
// com estes valores como fallback para quem ainda não configurou.
const origensPermitidas = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : [
      'http://localhost:5500',
      'http://127.0.0.1:5500',
      'http://localhost:3001', // Flutter Web (sea_app), porta padrão do `flutter run -d chrome`
    ];
app.use(cors({
  origin: function (origem, callback) {
    // Permite requisições sem Origin, como curl/Postman
    if (!origem) {
      return callback(null, true);
    }
    if (origensPermitidas.includes(origem)) {
      return callback(null, true);
    }
    // Origem fora da lista: responde sem cabeçalhos CORS e o navegador
    // bloqueia. (Lançar erro aqui virava "500" para requisições da
    // própria origem quando o painel é servido pelo Express.)
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [ 'Content-Type', 'Authorization' ],
  credentials: false }));
// Obs.: removido `app.options('*', cors())`, que liberava o preflight
// para QUALQUER origem, ignorando a lista acima.

app.use(express.json({ limit: '100kb' }));

// Limite geral da API por IP (os logins têm limite próprio, mais
// rígido, em middlewares/limitarTentativas.js).
app.use('/api', rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensagem: 'Muitas requisições em pouco tempo. Aguarde um instante.' },
}));


// Arquivos enviados (fotos de perfil, evidências, chat). Sem listagem
// de pasta e sem arquivos ocultos.
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), { index: false, dotfiles: 'deny' }));

app.use('/api', rotas);

// Em produção o próprio Express serve os dois frontends, o que mantém
// tudo na mesma origem e dispensa CORS entre painel, app e API.
// Defina SERVIR_FRONTEND=true no .env para ligar.
if (process.env.SERVIR_FRONTEND === 'true') {
  const pastaPainel = path.join(__dirname, '..', '..', 'frontend');
  const pastaApp = path.join(__dirname, '..', 'public', 'app');
  const pastaBaixar = path.join(__dirname, '..', 'public', 'baixar');

  // O app Flutter Web e o painel não colocam versão no nome dos arquivos
  // (main.dart.js, tour.js...). Sem este cabeçalho, o navegador e a
  // Cloudflare continuam entregando a versão antiga depois de uma
  // atualização. "no-cache" não impede o cache: só obriga a conferir
  // com o servidor se o arquivo mudou (resposta 304, rápida, quando não mudou).
  const semCacheVelho = (res) => res.setHeader('Cache-Control', 'no-cache');

  // Página de download do app Android (link de convite) e o APK.
  app.use('/baixar', express.static(pastaBaixar, {
    index: 'index.html',
    dotfiles: 'deny',
    setHeaders(res, caminho) {
      semCacheVelho(res);
      if (caminho.endsWith('.apk')) {
        res.setHeader('Content-Type', 'application/vnd.android.package-archive');
        res.setHeader('Content-Disposition', 'attachment; filename="SEA.apk"');
      }
    },
  }));

  app.use('/app', express.static(pastaApp, { setHeaders: semCacheVelho }));
  app.use(express.static(pastaPainel, { setHeaders: semCacheVelho }));

  // O app Flutter Web usa rotas internas: qualquer caminho sob /app que
  // não seja arquivo cai no index.html dele.
  app.get('/app/*', (req, res) => {
    semCacheVelho(res);
    res.sendFile(path.join(pastaApp, 'index.html'));
  });
}

app.get('/', (req, res) => {
  res.json({
    mensagem: 'API do SEA funcionando!'
  });
});

app.use((req, res) => {
  res.status(404).json({ mensagem: 'Rota não encontrada.' });
});

app.use(tratarErros);

module.exports = app;
