-- DropForeignKey
ALTER TABLE "notificacoes" DROP CONSTRAINT "notificacoes_cidadaoId_fkey";

-- AddForeignKey
ALTER TABLE "notificacoes" ADD CONSTRAINT "notificacoes_cidadaoId_fkey" FOREIGN KEY ("cidadaoId") REFERENCES "cidadaos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
