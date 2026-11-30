/* =========================================================
   server.js
   Ponto de entrada do backend. Cria o servidor HTTP a partir do app
   Express e anexa o Socket.IO ao mesmo servidor (mesma porta), como
   esperado pela integração descrita no README do projeto.
   ========================================================= */

require('dotenv').config();

const http = require('http');
const app = require('./app');
const socket = require('./lib/socket');

const PORTA = process.env.PORT || 3000;

const servidorHttp = http.createServer(app);

socket.inicializar(servidorHttp);

// Por padrão escuta só em 127.0.0.1: em produção quem fala com a
// internet é o Nginx/cloudflared na mesma máquina, e a porta 3000 não
// fica exposta na rede. Em desenvolvimento, use HOST=0.0.0.0 no .env
// se precisar acessar de outro aparelho da rede local.
const HOST = process.env.HOST || '127.0.0.1';

servidorHttp.listen(PORTA, HOST, () => {
  console.log(`✅ API do SEA rodando em http://${HOST}:${PORTA}/api`);
  console.log(`✅ Socket.IO pronto para conexões em ws://${HOST}:${PORTA}`);
});
