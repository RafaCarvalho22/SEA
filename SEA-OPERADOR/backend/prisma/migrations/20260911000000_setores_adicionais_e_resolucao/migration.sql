-- AlterTable: campo de resolução preenchido ao finalizar/cancelar
ALTER TABLE "ocorrencias" ADD COLUMN "resolucao" TEXT;

-- CreateTable: setores extras chamados para atender a mesma ocorrência
-- em paralelo ao setor principal, cada um com seu próprio operador,
-- status e resolução.
CREATE TABLE "setores_adicionais" (
  "id" SERIAL NOT NULL,
  "ocorrenciaId" INTEGER NOT NULL,
  "setor" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Aguardando',
  "operadorId" INTEGER,
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finalizadoEm" TIMESTAMP(3),
  "resolucao" TEXT,

  CONSTRAINT "setores_adicionais_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "setores_adicionais_ocorrenciaId_setor_key" ON "setores_adicionais"("ocorrenciaId", "setor");

ALTER TABLE "setores_adicionais" ADD CONSTRAINT "setores_adicionais_ocorrenciaId_fkey"
  FOREIGN KEY ("ocorrenciaId") REFERENCES "ocorrencias"("numero") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "setores_adicionais" ADD CONSTRAINT "setores_adicionais_operadorId_fkey"
  FOREIGN KEY ("operadorId") REFERENCES "operadores"("id") ON DELETE SET NULL ON UPDATE CASCADE;
