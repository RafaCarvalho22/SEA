#!/usr/bin/env bash
# =========================================================
# Monitoramento do SEA — roda no cron a cada 5 minutos, verifica
# /api/saude e avisa quando o serviço cai (e quando volta).
#
# É a rede de segurança LOCAL. Vale combinar com um monitor externo
# (UptimeRobot, Better Stack), porque este script não ajuda se a VPS
# inteira ficar fora do ar — ele cai junto. Ver DEPLOY.md.
#
# Instalar:
#   crontab -e
#   */5 * * * * /opt/sea/deploy/monitorar.sh >> /var/log/sea-monitor.log 2>&1
#
# Alerta por e-mail (opcional): exporte ALERTA_EMAIL e tenha `mail`
# instalado (sudo apt install -y mailutils).
# =========================================================
set -uo pipefail

URL_SAUDE="${URL_SAUDE:-http://127.0.0.1:3000/api/saude}"
ARQUIVO_ESTADO="${ARQUIVO_ESTADO:-/tmp/sea-monitor-estado}"
ALERTA_EMAIL="${ALERTA_EMAIL:-}"
TIMEOUT=10

estado_anterior="ok"
[ -f "$ARQUIVO_ESTADO" ] && estado_anterior="$(cat "$ARQUIVO_ESTADO")"

codigo_http=$(curl -s -o /tmp/sea-saude-resposta -w '%{http_code}' --max-time "$TIMEOUT" "$URL_SAUDE" || echo "000")
corpo="$(cat /tmp/sea-saude-resposta 2>/dev/null || true)"

avisar() {
  local assunto="$1"
  local mensagem="$2"
  echo "[$(date '+%F %T')] $assunto — $mensagem"
  if [ -n "$ALERTA_EMAIL" ] && command -v mail >/dev/null 2>&1; then
    echo "$mensagem" | mail -s "$assunto" "$ALERTA_EMAIL"
  fi
}

if [ "$codigo_http" = "200" ]; then
  if [ "$estado_anterior" != "ok" ]; then
    avisar "SEA voltou ao ar" "O serviço respondeu normalmente em $URL_SAUDE."
  fi
  echo "ok" > "$ARQUIVO_ESTADO"
  exit 0
fi

# Antes de alertar, tenta reerguer: a causa mais comum é o processo ter
# morrido, e o PM2 resolve isso sozinho na maior parte das vezes.
if command -v pm2 >/dev/null 2>&1; then
  pm2 restart sea-backend >/dev/null 2>&1 || true
  sleep 15
  codigo_pos_restart=$(curl -s -o /dev/null -w '%{http_code}' --max-time "$TIMEOUT" "$URL_SAUDE" || echo "000")
  if [ "$codigo_pos_restart" = "200" ]; then
    avisar "SEA reiniciado automaticamente" \
      "O serviço não respondia (HTTP $codigo_http) e voltou após reiniciar via PM2."
    echo "ok" > "$ARQUIVO_ESTADO"
    exit 0
  fi
fi

# Só alerta na transição, para não repetir a cada 5 minutos.
if [ "$estado_anterior" = "ok" ]; then
  avisar "SEA FORA DO AR" \
    "Sem resposta em $URL_SAUDE (HTTP $codigo_http). Resposta: ${corpo:-vazia}. Reiniciar via PM2 não resolveu."
fi
echo "fora" > "$ARQUIVO_ESTADO"
exit 1
