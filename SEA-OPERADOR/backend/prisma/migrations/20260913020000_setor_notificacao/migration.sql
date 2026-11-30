-- AlterTable: restringe notificações "de setor" (sem operador específico)
-- a quem está naquele setor, em vez de aparecerem para a central inteira.
ALTER TABLE "notificacoes" ADD COLUMN "setor" TEXT;
