# SEA — passo a passo de deploy (demonstração)

Alvo: uma VPS Ubuntu (ex.: Oracle Always Free) com tudo num servidor só —
PostgreSQL, backend, painel do operador e app web.

> Este guia cobre o ambiente de **demonstração**. Itens de conformidade
> (política de privacidade, consentimento LGPD, exclusão de conta pelo
> próprio usuário) e integrações reais com os órgãos de emergência não
> fazem parte dele.

## 1. Preparar a máquina

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx postgresql git curl

# Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

**Firewall:** além do `ufw` da máquina, a Oracle tem uma lista de
segurança própria no painel dela. Liberar só num dos dois é o motivo
mais comum de "abri a porta 80 e não responde".

```bash
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

## 2. Banco de dados

```bash
sudo -u postgres psql
```
```sql
CREATE USER sea WITH PASSWORD 'SENHA_FORTE_AQUI';
CREATE DATABASE sea OWNER sea;
\q
```

## 3. Código e configuração

```bash
git clone <seu-repo> /opt/sea      # ou envie os arquivos via scp
cd /opt/sea/backend
npm ci --omit=dev
cp ../deploy/env.producao.exemplo .env
nano .env                          # preencha DATABASE_URL e JWT_SECRET
```

Gere o segredo do JWT:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 4. Migrations e primeiro coordenador

```bash
npx prisma migrate deploy     # NUNCA use "migrate dev" em produção
npx prisma generate
npm run promover-coordenador -- <email-ou-matricula> <setor>
```

## 5. App web (Flutter)

Na sua máquina, dentro do projeto `sea_app`:
```bash
flutter build web --release
```
Envie o conteúdo de `build/web` para `/opt/sea/backend/public/app`:
```bash
scp -r build/web/* usuario@servidor:/opt/sea/backend/public/app/
```
Como o backend serve tudo na mesma origem, não é preciso passar
`--dart-define` de URL: o app usa `/api` do próprio domínio.

Para o **APK**, aí sim aponte para o domínio:
```bash
flutter build apk --release \
  --dart-define=API_BASE_URL=https://sea.seudominio.com.br/api \
  --dart-define=SOCKET_BASE_URL=https://sea.seudominio.com.br
```

## 6. Subir o backend

```bash
cd /opt/sea/backend
pm2 start ../deploy/ecosystem.config.js
pm2 save
pm2 startup        # execute o comando que ele imprimir
pm2 logs sea-backend
```

## 7. Nginx e HTTPS

```bash
sudo cp /opt/sea/deploy/nginx-sea.conf /etc/nginx/sites-available/sea
sudo nano /etc/nginx/sites-available/sea     # troque o server_name
sudo ln -s /etc/nginx/sites-available/sea /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d sea.seudominio.com.br
```

**HTTPS não é opcional:** sem ele a geolocalização do navegador não
funciona e o Android bloqueia o tráfego do app.

## 8. Backup automático

```bash
sudo mkdir -p /var/backups/sea
crontab -e
```
```
0 3 * * * /opt/sea/deploy/backup-banco.sh >> /var/log/sea-backup.log 2>&1
```

O script também guarda a pasta `uploads/` — as fotos do chat ficam em
disco, fora do banco, e um dump sozinho não as recupera.

Teste a restauração pelo menos uma vez:
```bash
gunzip -c /var/backups/sea/sea-AAAA-MM-DD-HHMM.sql.gz | psql "$DATABASE_URL"
```

## 9. Conferir se está tudo de pé

| O quê | Como |
|---|---|
| API | `curl https://sea.seudominio.com.br/api/saude` |
| Painel | abrir `https://sea.seudominio.com.br` |
| App web | abrir `https://sea.seudominio.com.br/app` |
| Tempo real | abrir um chamado no app e ver chegar no painel sem recarregar |
| Imagem no chat | enviar foto e conferir se ela aparece depois de `pm2 restart` |
| Login travado | errar a senha 9 vezes e ver a mensagem de bloqueio |

## 10. Atualizar depois

```bash
cd /opt/sea && git pull
cd backend && npm ci --omit=dev && npx prisma migrate deploy
pm2 restart sea-backend
```

## 11. Monitoramento

`GET /api/saude` consulta o banco antes de responder: com o Postgres
fora, devolve **503** em vez de "ok" — é isso que faz o monitor
disparar.

**Monitor externo (recomendado, 5 minutos para configurar):**
no [UptimeRobot](https://uptimerobot.com) crie um monitor HTTP(s)
apontando para `https://sea.seudominio.com.br/api/saude`, intervalo de
5 minutos, e cadastre seu e-mail/celular no alerta. Ele é externo de
propósito: se a VPS inteira cair, um script rodando nela cai junto.

**Monitor local (complementar):** `deploy/monitorar.sh` verifica a
saúde, tenta reiniciar via PM2 quando não responde e só avisa se nem
isso resolver. Alerta na transição (caiu / voltou), para não repetir a
cada 5 minutos.

```bash
sudo apt install -y mailutils          # opcional, para alerta por e-mail
crontab -e
```
```
*/5 * * * * ALERTA_EMAIL=voce@dominio.com /opt/sea/deploy/monitorar.sh >> /var/log/sea-monitor.log 2>&1
```

## 12. E-mail (recuperação de senha)

A recuperação de senha do app envia um código de 6 dígitos, válido por
30 minutos, com limite de 5 tentativas. **Sem SMTP configurado o código
não chega a ninguém** — ele apenas aparece no log do servidor, o que
serve para testar, não para uso real. Preencha as variáveis `SMTP_*` no
`.env` e confira com:

```bash
pm2 logs sea-backend    # com SMTP ausente, aparece "[email] SMTP não configurado"
```

## O que fica faltando

- **Imagens em disco local:** funciona na VPS, mas num serviço com disco
  efêmero (Render/Vercel grátis) elas somem a cada deploy.
- **Recuperação de senha do operador** (painel) continua só pelo
  coordenador — o fluxo por e-mail foi feito para o app do cidadão.
