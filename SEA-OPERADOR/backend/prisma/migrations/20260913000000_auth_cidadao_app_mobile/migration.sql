-- Integração com o app mobile do cidadão (SEA-APP):
-- autenticação do cidadão, categoria do chamado e notificações do app.

-- Credenciais e dados de cadastro do cidadão no app.
ALTER TABLE "cidadaos" ADD COLUMN "email" TEXT;
ALTER TABLE "cidadaos" ADD COLUMN "senhaHash" TEXT;
ALTER TABLE "cidadaos" ADD COLUMN "cpf" TEXT;
ALTER TABLE "cidadaos" ADD COLUMN "dataNascimento" TIMESTAMP(3);
ALTER TABLE "cidadaos" ADD COLUMN "fotoUrl" TEXT;
ALTER TABLE "cidadaos" ADD COLUMN "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX "cidadaos_email_key" ON "cidadaos"("email");
CREATE UNIQUE INDEX "cidadaos_cpf_key" ON "cidadaos"("cpf");

-- Categoria específica do chamado, escolhida pelo cidadão no app.
ALTER TABLE "ocorrencias" ADD COLUMN "categoriaChamado" TEXT;

-- Notificações endereçadas ao app do cidadão (em vez do painel do operador).
ALTER TABLE "notificacoes" ADD COLUMN "cidadaoId" INTEGER;

ALTER TABLE "notificacoes" ADD CONSTRAINT "notificacoes_cidadaoId_fkey"
  FOREIGN KEY ("cidadaoId") REFERENCES "cidadaos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
