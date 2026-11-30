/* =========================================================
   prisma.js
   Instância única do Prisma Client, reutilizada em toda a aplicação
   (evita abrir uma conexão nova a cada requisição).
   ========================================================= */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
