-- Códigos de recuperação de senha do app. Guardamos apenas o hash do
-- código, nunca o código em si.
CREATE TABLE "recuperacoes_senha" (
  "id" SERIAL NOT NULL,
  "cidadaoId" INTEGER NOT NULL,
  "codigoHash" TEXT NOT NULL,
  "expiraEm" TIMESTAMP(3) NOT NULL,
  "usadoEm" TIMESTAMP(3),
  "tentativas" INTEGER NOT NULL DEFAULT 0,
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "recuperacoes_senha_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "recuperacoes_senha_cidadaoId_idx" ON "recuperacoes_senha"("cidadaoId");

ALTER TABLE "recuperacoes_senha" ADD CONSTRAINT "recuperacoes_senha_cidadaoId_fkey"
  FOREIGN KEY ("cidadaoId") REFERENCES "cidadaos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
