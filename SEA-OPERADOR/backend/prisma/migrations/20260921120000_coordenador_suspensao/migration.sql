-- Papel do operador (operador | coordenador) e remoção lógica.
ALTER TABLE "operadores" ADD COLUMN "papel" TEXT NOT NULL DEFAULT 'operador';
ALTER TABLE "operadores" ADD COLUMN "removidoEm" TIMESTAMP(3);

-- Suspensão e remoção lógica de usuários do app.
ALTER TABLE "cidadaos" ADD COLUMN "suspenso" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "cidadaos" ADD COLUMN "suspensoEm" TIMESTAMP(3);
ALTER TABLE "cidadaos" ADD COLUMN "motivoSuspensao" TEXT;
ALTER TABLE "cidadaos" ADD COLUMN "removidoEm" TIMESTAMP(3);
