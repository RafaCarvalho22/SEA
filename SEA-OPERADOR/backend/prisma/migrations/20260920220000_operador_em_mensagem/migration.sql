-- AlterTable: registra qual operador enviou cada mensagem do chat, para
-- o painel mostrar o nome de quem respondeu quando mais de um
-- setor/operador está envolvido na mesma ocorrência (chat em grupo).
ALTER TABLE "mensagens" ADD COLUMN "operadorId" INTEGER;

ALTER TABLE "mensagens" ADD CONSTRAINT "mensagens_operadorId_fkey"
  FOREIGN KEY ("operadorId") REFERENCES "operadores"("id") ON DELETE SET NULL ON UPDATE CASCADE;
