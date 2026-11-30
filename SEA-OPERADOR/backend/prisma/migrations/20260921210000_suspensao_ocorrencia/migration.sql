-- Ocorrência que originou a suspensão, para a coordenação poder abrir o
-- caso (chat e dados) antes de manter ou liberar.
ALTER TABLE "cidadaos" ADD COLUMN "suspensoOcorrenciaId" INTEGER;

ALTER TABLE "cidadaos" ADD CONSTRAINT "cidadaos_suspensoOcorrenciaId_fkey"
  FOREIGN KEY ("suspensoOcorrenciaId") REFERENCES "ocorrencias"("numero") ON DELETE SET NULL ON UPDATE CASCADE;
