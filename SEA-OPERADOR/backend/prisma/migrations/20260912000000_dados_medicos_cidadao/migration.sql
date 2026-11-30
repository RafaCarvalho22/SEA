-- AlterTable: informações médicas do cidadão, mostradas ao operador
-- ao clicar no nome dele na tela de atendimento.
ALTER TABLE "cidadaos" ADD COLUMN "tipoSanguineo" TEXT;
ALTER TABLE "cidadaos" ADD COLUMN "alergias" TEXT;
ALTER TABLE "cidadaos" ADD COLUMN "alergiasMedicamentos" TEXT;
ALTER TABLE "cidadaos" ADD COLUMN "doencas" TEXT;
