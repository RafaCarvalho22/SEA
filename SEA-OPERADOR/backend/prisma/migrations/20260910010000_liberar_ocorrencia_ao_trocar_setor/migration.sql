-- Quando o setor de um operador muda (inclusive de NULL para um valor),
-- libera automaticamente as ocorrências que ele estava atendendo e que
-- NÃO pertencem ao novo setor: tiram o operador e voltam para
-- "Aguardando", para que os operadores do setor correto possam
-- assumi-las. Ocorrências já Finalizadas ou Canceladas NUNCA são
-- tocadas — continuam com o último operador que as atendeu, mesmo que
-- ele troque de setor depois.

CREATE OR REPLACE FUNCTION liberar_ocorrencias_setor_antigo()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW."setor" IS DISTINCT FROM OLD."setor" AND NEW."setor" IS NOT NULL THEN
    UPDATE "ocorrencias"
    SET "operadorId" = NULL, "status" = 'Aguardando'
    WHERE "operadorId" = NEW."id"
      AND "status" NOT IN ('Finalizada', 'Cancelada')
      AND "tipo" <> NEW."setor";
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_liberar_ocorrencias_setor_antigo ON "operadores";

CREATE TRIGGER trg_liberar_ocorrencias_setor_antigo
AFTER UPDATE OF "setor" ON "operadores"
FOR EACH ROW
EXECUTE FUNCTION liberar_ocorrencias_setor_antigo();
