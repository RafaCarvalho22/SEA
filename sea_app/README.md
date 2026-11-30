# SEA — Sistema de Emergência Acessível (App Mobile)

Frontend Flutter completo do SEA, conectado à API REST (Node.js +
Express + Prisma + PostgreSQL) e ao WebSocket/Socket.IO do backend do
painel do operador (projeto `SEA-OPERADOR/backend`) — os dois clientes
compartilham o mesmo banco de dados.

## Estrutura do projeto

```
lib/
├── main.dart                  # bootstrap, providers, proteção de rotas
├── models/                    # Usuario, Ocorrencia, Mensagem, Notificacao
├── screens/                   # todas as telas do app
├── services/                  # camada de API, auth, ocorrências, chat, notificações, localização
├── widgets/                   # componentes reutilizáveis (cards, bolhas de chat, estados)
├── theme/app_theme.dart       # cores, tipografia, componentes padrão
├── routes/app_routes.dart     # rotas nomeadas + proteção de rotas
└── utils/                     # validators.dart, constants.dart
```

## Por que Provider (e não Riverpod)?

O app tem poucos "estados globais" (sessão do usuário, ocorrências,
mensagens, notificações) e cada um já é naturalmente modelado como um
`ChangeNotifier` de longa duração. `Provider` resolve isso com API mínima
e curva de aprendizado baixa, o que importa num app de emergência onde
qualquer complexidade extra de infraestrutura é risco. Riverpod traria
vantagens (compile-safety, providers combináveis, testes mais fáceis) que
compensam mais em apps com estado muito ramificado/derivado — não é o caso
aqui. Se o projeto crescer bastante, migrar de `ChangeNotifierProvider` para
Riverpod é direto, pois a lógica já está isolada nos `services/`.

## 1. Executando (backend obrigatório)

Este app não tem mais um modo mockado — ele sempre fala com o backend
real. Suba o backend primeiro (veja `SEA-OPERADOR/backend/README.md`:
`npm install`, `.env`, `npx prisma migrate dev`, `npm run prisma:seed`,
`npm run dev`) e depois rode o app:

```bash
flutter pub get
flutter run
```

Use o cidadão de teste criado pelo seed do backend:
e-mail `maria.santos@email.com`, senha `123456` — ou cadastre uma
conta nova pela própria tela de cadastro do app.

## 2. Configurando a URL do backend

Por padrão (`lib/utils/constants.dart`), o app já aponta para
`http://localhost:3000/api` na web e `http://10.0.2.2:3000/api` no
Android Emulator (alias de `localhost` dentro do emulador). Ajuste
apenas se o backend rodar em outro host/porta:

```bash
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api \
            --dart-define=SOCKET_BASE_URL=http://10.0.2.2:3000
```

- Android Emulator: `http://10.0.2.2:3000/api`
- Dispositivo físico (mesma rede Wi-Fi do PC): `http://SEU_IP_LOCAL:3000/api`
- Produção: `https://api.sea.com.br/api`

### 2.1 Rotas do backend usadas pelo app

Rotas do cidadão, implementadas em `SEA-OPERADOR/backend/src/routes/`
(`usuarios.routes.js`, `app-ocorrencias.routes.js`,
`app-notificacoes.routes.js`) e montadas sob `API_BASE_URL`:

| Rota | Usada em |
|---|---|
| `POST /auth/cidadao/login` | `AuthService.login` — espera `{ token, usuario }` |
| `POST /auth/cidadao/registrar` | `AuthService.cadastrar` — espera `{ token, usuario }` |
| `POST /auth/cidadao/esqueci-senha` | `AuthService.solicitarRecuperacaoSenha` |
| `GET /usuarios/me` | `AuthService.restaurarSessao` |
| `PUT /usuarios/me` | `AuthService.atualizarPerfil` |
| `PUT /usuarios/me/senha` | `AuthService.alterarSenha` |
| `POST /usuarios/me/foto` (multipart, campo `foto`) | `AuthService.atualizarFotoPerfil` |
| `GET /app/ocorrencias` | `OccurrenceService.carregarOcorrencias` |
| `POST /app/ocorrencias` | `OccurrenceService.criarOcorrencia` |
| `GET /app/ocorrencias/:id` | `OccurrenceService.buscarPorId` |
| `POST /app/ocorrencias/:id/imagens` (multipart, campo `imagem`) | `OccurrenceService.enviarImagemEvidencia` |
| `GET /app/ocorrencias/:id/mensagens` | `MessageService.carregarHistorico` |
| `POST /app/ocorrencias/:id/mensagens` | `MessageService.enviarTexto` |
| `POST /app/ocorrencias/:id/mensagens/imagem` (multipart, campo `imagem`) | `MessageService.enviarImagem` |
| `GET /app/notificacoes` | `NotificationService.carregar` |
| `PATCH /app/notificacoes/:id/lida` | `NotificationService.marcarComoLida` |
| `POST /logs` (sem autenticação) | `LoggingService` |

Erros HTTP são tratados de forma centralizada em `ApiService._parse`:
`401` vira "sessão expirada", `5xx` vira "erro no servidor", `4xx` lê
`{ mensagem }` do corpo da resposta (formato usado por
`backend/src/middlewares/tratarErros.js`).

### 2.2 JWT

1. No login/cadastro, o backend deve retornar `{ token, usuario }`.
2. O app salva o token com `flutter_secure_storage`
   (`AuthService` → chave `StorageKeys.authToken`), nunca em texto puro
   ou em `SharedPreferences`.
3. Toda requisição autenticada envia `Authorization: Bearer <token>`
   automaticamente (`ApiService._headers`).
4. Em resposta `401`, trate no backend a expiração; no app, capture o
   `ApiException` e redirecione para `/login` (o padrão de proteção de
   rota já está em `main.dart` / `_StartupGate`).

### 2.3 Prisma + PostgreSQL

Isso fica inteiramente no projeto de backend (fora deste repositório
Flutter). O modelo conceitual que o app espera é o da seção 36 do escopo:
`Usuario 1:N Ocorrencia`, `Ocorrencia 1:N Mensagem`, `Ocorrencia 1:N Arquivo`,
`Ocorrencia N:1 Operador`, `Usuario 1:N Notificacao`. Os campos usados pelos
modelos Dart (`lib/models/*.dart`) devem bater com o schema Prisma.

### 2.4 Socket.IO (tempo real)

No backend, emita os eventos já mapeados em
`lib/utils/constants.dart -> SocketEvents`:
`new_message`, `message_read`, `occurrence_updated`, `operator_assigned`,
`occurrence_finished`, `notification`.

No app, `MessageService.conectar(ocorrenciaId, token)` já:
- conecta via `socket_io_client` com transporte `websocket`,
- autentica passando `{ token }`,
- entra na sala da ocorrência (`join_occurrence`),
- escuta `new_message` e atualiza o chat automaticamente (com
  deduplicação: mensagens enviadas pelo próprio cidadão não duplicam
  quando o broadcast do servidor chega de volta).

Já é chamado automaticamente ao abrir a tela de atendimento
(`occurrence_attendance_screen.dart`) e desconectado no `dispose()`.

### 2.5 Envio de imagens

`ApiService.uploadFile` já monta o `multipart/form-data` com o campo
`imagem`. No backend, seria algo como `multer` + storage (S3, disco, etc).
Nunca guarde a imagem apenas localmente no dispositivo — o app já trata
isso enviando ao backend a cada captura.

### 2.6 Localização

`lib/services/location_service.dart` usa `geolocator`. Antes de rodar:

**Android** — em `android/app/src/main/AndroidManifest.xml`, dentro de `<manifest>`:
```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>
<uses-permission android:name="android.permission.CAMERA"/>
<uses-permission android:name="android.permission.INTERNET"/>
```

**iOS** — em `ios/Runner/Info.plist`:
```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>O SEA usa sua localização para enviar sua posição na ocorrência de emergência.</string>
<key>NSCameraUsageDescription</key>
<string>O SEA usa a câmera para você enviar fotos da emergência ao operador.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>O SEA acessa a galeria para você anexar imagens à ocorrência.</string>
```

### 2.7 Câmera

`image_picker` já está integrado em `occurrence_attendance_screen.dart`
(botão de anexo → tirar foto ou escolher da galeria). As permissões acima
(Android/iOS) cobrem também a câmera. Erros de permissão negada aparecem
como SnackBar amigável.

## 3. Rodando no Android Emulator

```bash
flutter emulators --launch <nome_do_emulador>
flutter run
```

Se for testar contra o backend local, lembre-se: `10.0.2.2` é o alias do
`localhost` da sua máquina dentro do emulador Android — já configurado
como padrão em `AppConfig.apiBaseUrl`.

## 3.1 Rodando na Web (Chrome)

O projeto já inclui a pasta `web/` (gerada com `flutter create --platforms=web .`
caso precise recriá-la). Para rodar:

```bash
flutter run -d chrome
```

Lembre-se de ter o backend rodando (`http://localhost:3000`) antes de abrir o app.

Para conectar ao backend real a partir do navegador, use `localhost`
em vez do IP `10.0.2.2` (que só existe dentro do emulador Android):

```bash
flutter run -d chrome \
  --dart-define=API_BASE_URL=http://localhost:3000/api \
  --dart-define=SOCKET_BASE_URL=http://localhost:3000
```

`AppConfig` já detecta automaticamente que está rodando na web (`kIsWeb`)
e usa `localhost` como padrão nesse caso — só é preciso passar
`--dart-define` se a API estiver em outro host/porta.

**Importante — CORS:** como a requisição sai do navegador (origem
`http://localhost:<porta_do_flutter>`), o backend precisa liberar essa
origem. No `.env` do backend, configure:
```
CORS_ORIGIN="http://localhost:PORTA_QUE_O_FLUTTER_USAR"
```
ou, se a porta variar bastante durante o desenvolvimento, liste-a junto
com a do painel web (o backend já vem com `http://localhost:3001` — a
porta padrão do `flutter run -d chrome` — na lista de origens padrão,
mesmo sem `CORS_ORIGIN` definida no `.env`; veja `backend/src/app.js`).

**Limitações conhecidas na web:**
- Envio de imagem funciona pela galeria/seletor de arquivo do navegador;
  a troca entre câmera frontal/traseira (`image_picker`) depende do
  suporte do navegador/dispositivo e pode não abrir a câmera nativa
  como no app instalado.
- Geolocalização (`geolocator`) pede permissão do navegador e só
  funciona em `localhost` ou HTTPS — em produção, sirva a build web
  sempre por HTTPS.
- `flutter_secure_storage` na web guarda o token de forma criptografada
  no `localStorage` do navegador (não é um "secure enclave" como em
  mobile, mas evita texto puro acessível trivialmente).

Para gerar a build de produção da web:
```bash
flutter build web --release \
  --dart-define=API_BASE_URL=https://api.sea.com.br/api \
  --dart-define=SOCKET_BASE_URL=https://api.sea.com.br
```
O resultado fica em `build/web/`, pronto para servir em qualquer
hospedagem estática (Nginx, Firebase Hosting, Vercel, etc).

## 3.2 Rodando no Windows Desktop

O projeto já inclui a pasta `windows/` (runner nativo em C++/CMake). Para rodar:

```bash
flutter run -d windows
```

Lembre-se de ter o backend rodando (`http://localhost:3000`) antes de abrir o app.

**Se o build falhar por incompatibilidade de versão:** os arquivos nativos
do Windows (CMake, C++) mudam ligeiramente entre versões do Flutter SDK.
Se aparecer erro de build relacionado a esses arquivos, a forma mais
segura de corrigir é deixar o próprio Flutter regenerá-los para a sua
versão instalada, rodando na raiz do projeto:

```bash
flutter create --platforms=windows .
```

Isso reescreve apenas a pasta `windows/` para bater exatamente com o seu
SDK, sem tocar no código Dart em `lib/`.

Para conectar ao backend real a partir do Windows Desktop, use `localhost`
(a máquina Windows e o backend rodam no mesmo host):

```bash
flutter run -d windows \
  --dart-define=API_BASE_URL=http://localhost:3000/api \
  --dart-define=SOCKET_BASE_URL=http://localhost:3000
```

**Limitações conhecidas no Windows Desktop:**
- `image_picker` não tem implementação oficial para Windows — o botão de
  anexar imagem no chat pode não funcionar nessa plataforma. Câmera e
  localização (`geolocator`) funcionam normalmente.
- `flutter_secure_storage` no Windows usa a Credential Locker do
  sistema operacional para guardar o token.

Para gerar o executável de produção:
```bash
flutter build windows --release
```
O executável e as DLLs necessárias ficam em
`build/windows/x64/runner/Release/`.

## 4. Gerando o APK

```bash
flutter build apk --release --dart-define=API_BASE_URL=https://api.sea.com.br/api \
                              --dart-define=SOCKET_BASE_URL=https://api.sea.com.br
```

O APK fica em `build/app/outputs/flutter-apk/app-release.apk`.
Para publicar na Play Store, gere um App Bundle:
```bash
flutter build appbundle --release
```

## 5. Abrindo no Android Studio

1. Abra a pasta `sea_app` como projeto Flutter (File → Open).
2. Aguarde o Android Studio indexar e rodar `flutter pub get` automaticamente
   (ou rode manualmente).
3. Selecione um emulador/dispositivo e rode `main.dart`.

## 6. Checklist de acessibilidade já implementado

- Textos e botões grandes (tema em `app_theme.dart`, botões com altura mínima de 56).
- `Semantics` em campos de formulário, cards de ocorrência, notificações e bolhas de chat.
- Status sempre mostrado com ícone + texto (nunca só cor).
- Fator de escala de texto do sistema respeitado, com limite máximo para não quebrar telas (`main.dart`).
- Estados de carregamento, vazio e erro tratados em todas as telas de listagem (`widgets/state_views.dart`).
- Sem animações de página elaboradas (`PageTransitionsTheme` simples).
