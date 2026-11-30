# SEA — Backend (Express + Prisma + PostgreSQL + Socket.IO)

API REST e camada de tempo real que alimentam **as duas pontas do SEA**:
o painel web do operador (`frontend/`) e o aplicativo mobile do cidadão
(`sea_app/`, projeto separado). Ambos os clientes já apontam para este
backend e compartilham o mesmo banco de dados — quando o cidadão
registra uma ocorrência pelo app, ela aparece imediatamente no painel
do operador, e vice-versa.

## 1. Pré-requisitos

- Node.js 18+
- PostgreSQL 13+ rodando localmente (ou um serviço gerenciado)

## 2. Instalação

```bash
cd SEA-OPERADOR/backend
npm install
cp .env.example .env
```

Edite o `.env` e ajuste ao menos:

- `DATABASE_URL` — string de conexão do seu PostgreSQL
- `JWT_SECRET` — qualquer segredo forte para desenvolvimento
- `CORS_ORIGIN` — endereços onde os clientes rodam, separados por
  vírgula (ex.: `http://localhost:5500,http://localhost:3001` — o
  primeiro é o painel web, o segundo é o app Flutter quando rodado
  como Flutter Web)

## 3. Banco de dados

Crie as tabelas a partir do `schema.prisma` e popule com dados de
exemplo (operadores, ocorrências, mensagens, notificações e um
cidadão de teste):

```bash
npx prisma migrate dev --name inicial
npm run prisma:seed
```

O seed cria dois operadores de teste:

| E-mail                 | Matrícula | Senha |
|------------------------|-----------|-------|
| operador@sea.gov.br    | 20458     | 1234  |
| joao@sea.gov.br        | 19832     | 1234  |

E um cidadão de teste para o app mobile:

| E-mail                    | Senha  |
|---------------------------|--------|
| maria.santos@email.com    | 123456 |

> Quer recomeçar do zero a qualquer momento? Rode `npm run db:reset`
> (isso apaga e recria as tabelas e roda o seed automaticamente).

## 4. Rodando a API

```bash
npm run dev     # com reload automático (nodemon)
# ou
npm start       # produção
```

A API sobe em `http://localhost:3000/api` (ajustável via `PORT` no
`.env`) e o Socket.IO fica disponível na mesma porta, sem configuração
extra. É esse mesmo endereço que os dois clientes usam por padrão:

- Painel web: `frontend/js/api.js` (`API_URL`)
- App mobile: `sea_app/lib/utils/constants.dart` (`AppConfig.apiBaseUrl`)
  — já ajustado por plataforma (web, emulador Android, dispositivo
  físico); veja o comentário no topo do arquivo se precisar apontar
  para outro host.

Teste rapidamente com:

```bash
curl http://localhost:3000/api/saude
```

## 5. Rotas disponíveis

### 5.1. Painel do operador (`Authorization: Bearer <token de operador>`)

| Método | Rota                              | Descrição                              |
|--------|-------------------------------------|------------------------------------------|
| POST   | `/api/auth/login`                   | Autentica o operador (e-mail ou matrícula + senha) |
| GET    | `/api/ocorrencias`                  | Lista ocorrências (filtros: `status`, `tipo`, `prioridade`, `operadorId`, `busca`) |
| GET    | `/api/ocorrencias/historico`        | Lista ocorrências finalizadas/canceladas (mesmos filtros) |
| GET    | `/api/ocorrencias/:id`              | Detalha uma ocorrência (ex.: `/api/ocorrencias/OC-0001`) |
| PATCH  | `/api/ocorrencias/:id/assumir`      | Operador logado assume a ocorrência    |
| PATCH  | `/api/ocorrencias/:id/finalizar`    | Finaliza a ocorrência                   |
| PATCH  | `/api/ocorrencias/:id/cancelar`     | Cancela a ocorrência                    |
| POST   | `/api/ocorrencias/:id/mensagens`    | Envia mensagem do operador no chat      |
| POST   | `/api/ocorrencias/:id/imagens`      | Envia imagem do operador no chat        |
| GET    | `/api/notificacoes`                 | Lista notificações do operador logado   |
| PATCH  | `/api/notificacoes/:id/lida`        | Marca uma notificação como lida         |
| GET    | `/api/operadores/me`                | Dados do operador autenticado           |
| PATCH  | `/api/operadores/me`                | Atualiza nome/e-mail do operador        |

### 5.2. App mobile do cidadão (`Authorization: Bearer <token de cidadão>`)

Autenticação separada da do operador — ver
`middlewares/autenticarCidadao.js`. Os códigos de tipo/status/grau de
criticidade usados aqui (`POLICIA`, `AGUARDANDO`, `ALTA`...) são os
mesmos do app Flutter; a conversão para os nomes usados no banco fica
em `utils/tiposEmergencia.js`.

| Método | Rota                                        | Descrição                              |
|--------|-----------------------------------------------|------------------------------------------|
| POST   | `/api/auth/cidadao/registrar`                 | Cria conta do cidadão                   |
| POST   | `/api/auth/cidadao/login`                     | Login por e-mail/CPF + senha            |
| POST   | `/api/auth/cidadao/esqueci-senha`             | Solicita recuperação de senha           |
| GET    | `/api/usuarios/me`                            | Perfil do cidadão logado                |
| PUT    | `/api/usuarios/me`                            | Atualiza perfil (inclui dados médicos)  |
| PUT    | `/api/usuarios/me/senha`                      | Troca de senha                          |
| POST   | `/api/usuarios/me/foto`                       | Envia foto de perfil                    |
| GET    | `/api/app/ocorrencias`                        | Lista as ocorrências do próprio cidadão |
| POST   | `/api/app/ocorrencias`                        | Registra uma nova ocorrência            |
| GET    | `/api/app/ocorrencias/:id`                    | Detalha uma ocorrência própria          |
| POST   | `/api/app/ocorrencias/:id/imagens`            | Envia foto de evidência                 |
| GET    | `/api/app/ocorrencias/:id/mensagens`          | Histórico do chat                       |
| POST   | `/api/app/ocorrencias/:id/mensagens`          | Envia mensagem no chat                  |
| POST   | `/api/app/ocorrencias/:id/mensagens/imagem`   | Envia imagem no chat                    |
| GET    | `/api/app/notificacoes`                       | Lista notificações do cidadão           |
| PATCH  | `/api/app/notificacoes/:id/lida`              | Marca notificação como lida             |
| POST   | `/api/logs`                                   | Telemetria/log do app (sem autenticação)|

## 6. Eventos de tempo real (Socket.IO)

O servidor emite, por broadcast, os mesmos eventos para todos os
clientes conectados — painel web e app mobile:

- `new_message` — nova mensagem em uma ocorrência
- `new_occurrence` — nova ocorrência criada
- `occurrence_updated` — ocorrência alterada (status, operador, etc.)
- `occurrence_finished` — ocorrência finalizada
- `operator_assigned` — operador assumiu uma ocorrência
- `notification` — notificação genérica

## 7. Simulação de resposta do cidadão (apenas para testes manuais)

Com o app mobile já integrado a este backend, mantenha
`SIMULAR_RESPOSTA_CIDADAO=false` (ou remova a variável) no `.env`. Essa
simulação existe apenas para testar o chat do painel sozinho, sem
precisar rodar o app ao mesmo tempo.

## 8. Segurança implementada

- Senhas nunca são armazenadas em texto puro (hash com `bcryptjs`),
  tanto para operadores quanto para cidadãos.
- Sessão via JWT (`Authorization: Bearer`), validada por
  `middlewares/autenticar.js` (operador) ou
  `middlewares/autenticarCidadao.js` (cidadão) conforme a rota.
- CORS restrito às origens definidas em `CORS_ORIGIN`.
- Toda entrada de rota (tipo, prioridade, status, textos obrigatórios)
  é validada no controller antes de tocar o banco.
- Erros são tratados centralizadamente (`middlewares/tratarErros.js`),
  sem vazar detalhes internos/stack trace para o cliente.

## Logs de atividade (auditoria do painel)

Toda ação relevante do operador é gravada na tabela `logs_atividade`
(ver `src/lib/registrarLog.js`): login, assumir, finalizar, cancelar,
transferir (operador e setor), chamar outro setor, e assumir/finalizar/
cancelar um setor adicional.

- Migration: `prisma/migrations/20260921000000_logs_atividade`
- Consulta: `GET /api/logs/atividades` (exige operador autenticado)
  - filtros: `acao`, `operadorId`, `ocorrencia` (código ou número), `limite` (padrão 200, teto 500)
- Tela no painel: `frontend/pages/logs.html` (item "Logs" no menu lateral)

A gravação do log nunca derruba a ação em si: se falhar, o erro vai
para o console e a requisição segue. O log também sobrevive à exclusão
do operador (`ON DELETE SET NULL`).

Depois de atualizar, rode:
```bash
npx prisma migrate dev
npx prisma generate
```

## Coordenador de setor

Operador com `papel = "coordenador"`. No painel aparece o item
**Coordenação** no menu (tela `frontend/pages/coordenacao.html`).

**Operadores (só do próprio setor):** adicionar (escolhendo a *função* —
operador ou coordenador — e a senha provisória), mudar de setor e remover.
Na interface, "Função" é a coluna `papel` do banco (`operador` |
`coordenador`); `cargo` continua sendo o título em texto livre exibido
no perfil (ex.: "Operador de Central"). Não altera a própria conta. Ao remover ou mudar de setor, os atendimentos que o
operador tinha em andamento voltam para a fila do setor.

**Usuários do app:** suspender (motivo obrigatório), liberar suspensão
e remover. O usuário suspenso é desconectado na hora e, ao tentar usar
o app, vê o motivo e os telefones 190/192/193. Não é possível remover
um usuário com ocorrência em aberto.

Remoções são lógicas (`removidoEm`): o histórico de ocorrências,
mensagens e logs é mantido; e-mail, matrícula e CPF ficam livres para
um novo cadastro. Toda ação da coordenação vai para os Logs.

**Criar o primeiro coordenador** (pelo painel, só coordenador gerencia contas):
```bash
npx prisma migrate dev
npm run promover-coordenador -- <email-ou-matricula> [setor]
```
O seed também cria `coordenador@sea.gov.br` / `1234` (Bombeiros).

### Suspensão por trote (operador) e revisão pela coordenação

O operador que está atendendo pode suspender o autor do chamado direto
do chat (`PATCH /api/ocorrencias/:id/suspender-cidadao`, motivo
obrigatório). Fica registrado quem suspendeu e de qual setor era
(`suspensoPorId` / `suspensoSetor`), e **só os coordenadores desse setor
podem liberar** — quem suspende não revê a própria decisão. Todos os
coordenadores do setor recebem notificação (sino + tempo real).

A ocorrência que originou a suspensão fica em `suspensoOcorrenciaId`: na
tela de Coordenação, o botão **Motivo** abre os detalhes (motivo, quem
aplicou, quando) com link direto para essa ocorrência.

Liberar também exige motivo, que vai para os logs e é enviado como
notificação ao operador que tinha suspendido.

Migrations: `20260921180000_suspensao_por_operador` e
`20260921210000_suspensao_ocorrencia`.

### Telas restritas à coordenação

**Dashboard** e **Logs** aparecem no menu e abrem apenas para
coordenadores; operador comum entra direto em Ocorrências após o login.
No backend, `GET /api/logs/atividades` exige coordenador. O Dashboard é
montado a partir de `GET /api/ocorrencias` (que todo operador precisa
usar), então a restrição dele é só de interface — se os números não
puderem ser vistos por operador comum, é preciso criar um endpoint
próprio de estatísticas e protegê-lo.

### O que o usuário suspenso ainda pode fazer

Suspensão **não** tranca o app: a conta entra normalmente e continua com
acesso de leitura ao histórico, às notificações e ao perfil (inclusive
editar o próprio perfil e marcar notificação como lida). O que fica
barrado é abrir ocorrência e enviar mensagem/imagem — qualquer escrita
fora de `/api/usuarios` e `/api/app/notificacoes` responde 403 com o
código `CONTA_SUSPENSA` (ver `src/utils/contas.js`).

Trancar tudo deixaria a pessoa sem saber por que foi suspensa nem até
quando — por isso o login continua liberado e o perfil
(`GET /api/usuarios/me`) devolve `suspenso`, `motivoSuspensao`,
`suspensoEm`, `prazoRevisaoEm` e `mensagemSuspensao`. O prazo é de
`DIAS_PARA_REVISAO` (7 dias) a partir da suspensão. Conta **removida**
segue sem acesso nenhum.

Suspender e liberar emitem `account_updated` para o app do usuário (via
Socket.IO), com os dados atuais da conta. É o que faz o alerta aparecer e
sumir em tempo real: ao ser liberado, o usuário volta a solicitar
atendimento na hora, sem sair e entrar de novo. O payload inclui
`suspensoOcorrenciaCodigo`/`suspensoOcorrenciaId`, para o app mostrar e
abrir a ocorrência que originou a suspensão.

## Deploy

Veja `deploy/DEPLOY.md` — guia de produção (VPS Ubuntu) com Nginx,
PM2, HTTPS e backup. A pasta `deploy/` traz:

- `nginx-sea.conf` — proxy com suporte a WebSocket (o `location
  /socket.io/` precisa vir antes do `/`, senão o tempo real cai)
- `ecosystem.config.js` — PM2 (fork, não cluster: as salas do Socket.IO
  e o limitador de login guardam estado em memória)
- `backup-banco.sh` — `pg_dump` diário + pasta `uploads/`
- `env.producao.exemplo` — modelo do `.env`

Com `SERVIR_FRONTEND=true`, o Express serve o painel (`frontend/`) e o
app web (`backend/public/app/`) na mesma origem da API — assim não há
CORS entre eles e a URL da API fica relativa.

Login (operador e cidadão) tem limite de 8 tentativas a cada 15 minutos
por IP + login (`src/middlewares/limitarTentativas.js`).

## Recuperação de senha (app do cidadão)

`POST /api/auth/cidadao/esqueci-senha` → envia um código de 6 dígitos
por e-mail. `POST /api/auth/cidadao/redefinir-senha` → confere o código
e troca a senha.

- Só o **hash** do código é guardado (tabela `recuperacoes_senha`).
- Validade de 30 minutos, uso único, máximo de 5 tentativas erradas.
- Pedir um código novo invalida o anterior.
- A resposta é sempre a mesma, exista ou não a conta — senão o endpoint
  revelaria quais e-mails estão cadastrados.
- Sem `SMTP_*` no `.env`, o código **não é enviado**: aparece no log do
  servidor. Serve para testar; em produção, configure o SMTP.

Migration: `prisma/migrations/20260922120000_recuperacao_senha`.
Dependência nova: `nodemailer` (rode `npm install`).

## Monitoramento

`GET /api/saude` consulta o banco e responde **503** quando ele está
fora — com 200 fixo, o monitor acharia que está tudo bem enquanto
nenhuma ocorrência consegue ser registrada. Ver `deploy/monitorar.sh` e
a seção 11 do `deploy/DEPLOY.md`.

## Tradução automática do chat

Cada pessoa escolhe em que idioma quer conversar — o operador em
**Perfil > Configurações > Idioma das mensagens**, o cidadão em
**Configurações > Idioma das mensagens** no app. O valor fica no
servidor (`idiomaChat` em `operadores` e `cidadaos`), não só no
aparelho: é o backend que traduz, inclusive quando o outro lado está
com o app fechado.

Quando os dois lados usam idiomas diferentes, a mensagem é traduzida no
momento em que é criada (`src/lib/mensagemChat.js`) e as traduções
ficam guardadas na própria mensagem (coluna `traducoes`). Traduzir na
criação, e não na leitura, evita espera no meio de um atendimento e
uma chamada ao tradutor a cada releitura da conversa.

**O texto original nunca é substituído.** Tradução automática erra, e
numa emergência o que a pessoa escreveu de fato — um endereço, o nome
de um remédio — precisa continuar acessível. Por isso toda mensagem
traduzida aparece com o selo "Traduzido", e um toque mostra o original.

**Configuração:** `TRADUCAO_URL` apontando para um LibreTranslate (ou
compatível). **Sem essa variável nada é traduzido**: as mensagens
seguem no idioma em que foram escritas e o chat continua funcionando —
a tradução é um acréscimo, nunca um pré-requisito para pedir socorro.
Se o serviço de tradução falhar ou demorar, a mensagem é entregue no
original em vez de dar erro.

Migration: `prisma/migrations/20260923120000_traducao_chat`.
