-- Quem suspendeu o usuário e de qual setor era, para que só a
-- coordenação desse setor possa liberar a suspensão depois.
ALTER TABLE "cidadaos" ADD COLUMN "suspensoPorId" INTEGER;
ALTER TABLE "cidadaos" ADD COLUMN "suspensoSetor" TEXT;

ALTER TABLE "cidadaos" ADD CONSTRAINT "cidadaos_suspensoPorId_fkey"
  FOREIGN KEY ("suspensoPorId") REFERENCES "operadores"("id") ON DELETE SET NULL ON UPDATE CASCADE;
