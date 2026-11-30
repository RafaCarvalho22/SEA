# SEA — Sistema de Emergência Acessível

Projeto de TCC em Ciência da Computação. O SEA liga o cidadão às centrais
de atendimento de emergência (SAMU, Bombeiros, Polícia) por um aplicativo
pensado para acessibilidade, e dá aos operadores um painel web para
receber, acompanhar e responder as ocorrências em tempo real.

## Estrutura

| Pasta | O que é | Tecnologias |
|---|---|---|
| `sea_app/` | App do cidadão (Android e web) | Flutter, Socket.IO |
| `SEA-OPERADOR/backend/` | API e tempo real | Node.js, Express, Prisma, PostgreSQL, Socket.IO |
| `SEA-OPERADOR/frontend/` | Painel web do operador e da coordenação | HTML, CSS, JavaScript |

## Principais recursos

- Abertura de ocorrência com localização, descrição e fotos
- Chat em tempo real entre cidadão e operador, com tradução automática
- Funcionamento com rede instável: reconexão automática e reenvio sem
  duplicar mensagens
- Acessibilidade: alto contraste, guias de uso, textos ampliáveis,
  painel em português e inglês
- Dados de saúde cifrados no banco (AES-256-GCM)
- Cadastro com validação de CPF e confirmação por código no e-mail
- Limite de tentativas de login e controle de acesso por setor

## Como rodar

### Backend
```bash
cd SEA-OPERADOR/backend
cp .env.example .env      # preencha com os seus valores
npm install
npx prisma migrate deploy
npm start
```
A chave `SAUDE_CHAVE` pode ser gerada com:
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

### Painel do operador
Servido pelo próprio backend. Depois de iniciá-lo, acesse
`http://localhost:3000`.

### App
```bash
cd sea_app
flutter pub get
flutter run
```
Ajuste o endereço da API em `lib/utils/constants.dart` (`AppConfig`).

## Segurança

Este repositório não contém credenciais, chaves ou dados reais. Todas as
configurações sensíveis ficam no `.env`, que não é versionado.

## Autor

Rafael Carvalho — TCC de Ciência da Computação.
