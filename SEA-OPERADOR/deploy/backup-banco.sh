#!/usr/bin/env bash
# =========================================================
# Backup diário do PostgreSQL do SEA.
#
# Instalar no cron (3h da manhã):
#   crontab -e
#   0 3 * * * /caminho/para/deploy/backup-banco.sh >> /var/log/sea-backup.log 2>&1
#
# Restaurar:
#   gunzip -c sea-2026-09-21.sql.gz | psql "$DATABASE_URL"
# =========================================================
set -euo pipefail

PASTA_BACKUP="${PASTA_BACKUP:-/var/backups/sea}"
DIAS_PARA_MANTER="${DIAS_PARA_MANTER:-14}"

# Lê DATABASE_URL do .env do backend.
ARQUIVO_ENV="$(dirname "$0")/../backend/.env"
if [ -f "$ARQUIVO_ENV" ]; then
  export "$(grep -E '^DATABASE_URL=' "$ARQUIVO_ENV" | xargs)"
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "[$(date)] ERRO: DATABASE_URL não definida." >&2
  exit 1
fi

mkdir -p "$PASTA_BACKUP"
ARQUIVO="$PASTA_BACKUP/sea-$(date +%F-%H%M).sql.gz"

pg_dump "$DATABASE_URL" | gzip > "$ARQUIVO"
echo "[$(date)] Backup gerado: $ARQUIVO ($(du -h "$ARQUIVO" | cut -f1))"

# Backup que ninguém testa não é backup: confere se o arquivo abre.
if ! gunzip -t "$ARQUIVO"; then
  echo "[$(date)] ERRO: arquivo de backup corrompido!" >&2
  exit 1
fi

# As imagens do chat ficam fora do banco — inclua a pasta uploads/.
PASTA_UPLOADS="$(dirname "$0")/../backend/uploads"
if [ -d "$PASTA_UPLOADS" ]; then
  tar -czf "$PASTA_BACKUP/uploads-$(date +%F).tar.gz" -C "$(dirname "$PASTA_UPLOADS")" uploads
  echo "[$(date)] Uploads incluídos no backup."
fi

find "$PASTA_BACKUP" -name 'sea-*.sql.gz' -mtime +"$DIAS_PARA_MANTER" -delete
find "$PASTA_BACKUP" -name 'uploads-*.tar.gz' -mtime +"$DIAS_PARA_MANTER" -delete
