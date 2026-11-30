-- CreateTable: auditoria das ações do painel do operador (quem fez o quê,
-- em qual ocorrência e quando).
CREATE TABLE "logs_atividade" (
  "id" SERIAL NOT NULL,
  "acao" TEXT NOT NULL,
  "descricao" TEXT NOT NULL,
  "setor" TEXT,
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "operadorId" INTEGER,
  "ocorrenciaId" INTEGER,

  CONSTRAINT "logs_atividade_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "logs_atividade_criadoEm_idx" ON "logs_atividade"("criadoEm");
CREATE INDEX "logs_atividade_ocorrenciaId_idx" ON "logs_atividade"("ocorrenciaId");

-- O log sobrevive à exclusão do operador (SET NULL): apagar a conta não
-- pode apagar o rastro de quem atendeu uma emergência.
ALTER TABLE "logs_atividade" ADD CONSTRAINT "logs_atividade_operadorId_fkey"
  FOREIGN KEY ("operadorId") REFERENCES "operadores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "logs_atividade" ADD CONSTRAINT "logs_atividade_ocorrenciaId_fkey"
  FOREIGN KEY ("ocorrenciaId") REFERENCES "ocorrencias"("numero") ON DELETE CASCADE ON UPDATE CASCADE;
