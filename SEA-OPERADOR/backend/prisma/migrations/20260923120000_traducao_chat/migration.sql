-- Tradução automática do chat: idioma escolhido por cada pessoa e as
-- traduções já calculadas de cada mensagem.
ALTER TABLE "operadores" ADD COLUMN "idiomaChat" TEXT NOT NULL DEFAULT 'pt-BR';
ALTER TABLE "cidadaos"   ADD COLUMN "idiomaChat" TEXT NOT NULL DEFAULT 'pt-BR';

ALTER TABLE "mensagens" ADD COLUMN "idiomaOriginal" TEXT;
-- O texto original nunca é sobrescrito; a tradução fica aqui, por idioma.
ALTER TABLE "mensagens" ADD COLUMN "traducoes" JSONB;
