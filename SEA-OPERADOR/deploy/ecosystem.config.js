/* =========================================================
   PM2 — mantém o backend de pé e o reinicia sozinho se cair ou se o
   servidor reiniciar.

   Uso (na pasta backend/):
     npm install -g pm2
     pm2 start ../deploy/ecosystem.config.js
     pm2 save && pm2 startup     # sobe junto com o sistema
     pm2 logs sea-backend
   ========================================================= */

module.exports = {
  apps: [
    {
      name: 'sea-backend',
      script: 'src/server.js',
      cwd: __dirname + '/../backend',
      instances: 1,
      // NÃO use cluster: o Socket.IO precisaria de um adaptador comum
      // (Redis) para as salas funcionarem entre processos, e o limitador
      // de tentativas de login guarda a contagem em memória.
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '400M',
      error_file: '../logs/pm2-erro.log',
      out_file: '../logs/pm2-saida.log',
      time: true,
    },
  ],
};
