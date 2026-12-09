# 🚐 Moove – Gestão de transporte de funcionários com bot de WhatsApp

O Moove automatiza a operação de transporte de funcionários de empresas clientes:

- a **escala** sai por um de dois sistemas, ligados ou desligados pelo admin: **joinhas** (motoristas reagem com 👍 no grupo) ou **rotativa** (rodízio diário com ordem permanente);
- o sistema atribui as **rotas** da tarde e da madrugada e publica a **lista geral** das rotas (✅ para quem pediu a ida);
- **passageiros** pedem a corrida no grupo (`@solicitação ida 25 04h00`);
- **motoristas** confirmam, liberam e assumem corridas pelo **app dos motoristas** (push com som);
- o **administrador** acompanha e ajusta tudo pelo **app de gestão**.

| | |
|---|---|
| **Back-end** (`whatsappBot/`) | Node.js · Express 5 · TypeScript · TypeORM · MySQL 8 · Redis 7 · Baileys · node-cron · pino |
| **App de gestão** (`jcha_app/`) | React Native · Expo · TypeScript · Axios · ícones Lucide (`lucide-react-native`) |
| **App dos motoristas** (`motorista_app/`) | React Native · Expo · expo-notifications (push) · ícones Lucide (`lucide-react-native`) |
| **Microsserviço** (`auditoria/`) | Node.js · Express 5 · TypeScript · mysql2 · ioredis: histórico de eventos com banco próprio |
| **Infra** | Docker Compose · Nginx (proxy reverso/TLS) · GitHub Actions |

## Arquitetura em 30 segundos

```mermaid
flowchart LR
    App[📱 App de gestão] -->|HTTPS| NG[Nginx]
    AppM[📱 App dos motoristas] -->|HTTPS| NG
    NG --> API[API + Bot<br/>monólito modular]
    API --> DB[(MySQL)]
    API --> RD[(Redis<br/>cache + Pub/Sub)]
    API <-->|WebSocket| WA[WhatsApp]
    NG -->|/auditoria| AUD[🧩 Microsserviço<br/>Auditoria]
    RD -->|eventos moove.*| AUD
    AUD --> DBA[(MySQL<br/>auditoria)]
```

📚 **Documentação completa:** [`docs/`](docs/README.md). Inclui C4, ADRs, DDD, OpenAPI, SLOs, resiliência, observabilidade, CI/CD, runbook, Cynefin, PM Canvas, backlog e Jira.

## Como rodar

### Com Docker (recomendado)
```bash
git clone --recurse-submodules https://github.com/123JChaves/app-moove.git
cd app-moove
cp .env.example .env            # preencha as variáveis
npm install                     # husky (hooks de commit/push)
npm run docker:tudo:tunnel      # todos os containers, inclusive o app Expo (QR Code pelo túnel)
npm run docker:health           # {"status":"UP", ...}
npm run docker:qrcode           # mostra o QR Code do Expo
npm run ngrok                   # URL pública fixa da API para o celular
```
Entre no app com o **e-mail e a senha do administrador** (tabela `administrador`).
Na primeira execução, leia o QR Code do WhatsApp em `npm run docker:logs`.

### Local (sem Docker)
```bash
npm run local:install
# MySQL e Redis locais rodando (ou REDIS_ENABLED=false para rodar sem cache)
npm run local:backend
npm run local:frontend
```

## Como rodar: dois modos

> ⚠️ **Nunca rode os dois modos ao mesmo tempo.** A sessão do WhatsApp aceita uma única conexão, e os dois back-ends usam a mesma sessão.
> Os **dados são diferentes** em cada modo. No Docker, o banco fica no volume `db_data` (DBeaver em `127.0.0.1:3307`). No modo local, o banco é o do XAMPP (`127.0.0.1:3306`).

### Modo 1 – COM containers (Docker)
Pré-requisito: Docker Desktop aberto.

Entrada da aplicação: **`http://127.0.0.1:8080`** (Nginx). A porta 8080 é usada porque o Apache do XAMPP ocupa a 80 no Windows. Ela é configurada em `NGINX_HTTP_PORT` no `.env`.

| Ordem | Comando (um CMD para cada) | O que faz |
|---|---|---|
| — | `npm run docker:iniciar` | Faz tudo abaixo sozinho, abrindo uma janela por serviço |
| 1 | `npm run docker:infra` | MySQL, Redis e MySQL da auditoria, em segundo plano |
| 2 | `npm run docker:backend` | API + WhatsApp |
| 3 | `npm run docker:auditoria` | Microsserviço de auditoria |
| 4 | `npm run docker:nginx` | Proxy na porta 8080, em segundo plano |
| 5 | `npm run ngrok` | Túnel da API com URL fixa (a mesma de `EXPO_PUBLIC_IP_ONE`), aponta para a porta 8080 |
| 6 | `npm run docker:frontend` | App de gestão Expo (rede local, usa `REACT_NATIVE_PACKAGER_HOSTNAME`) |
| 7 | `npm run docker:motorista` | App dos motoristas Expo (porta 8082) |

**Subir tudo de uma vez, com ou sem túnel do Expo:**

| Comando | Como sobe | App Expo |
|---|---|---|
| `npm run docker:tudo` | segundo plano | rede local (celular no mesmo Wi-Fi, IP do PC no `.env`) |
| `npm run docker:tudo:tunnel` | segundo plano | túnel ngrok (funciona em qualquer rede) |
| `npm run docker:iniciar` | uma janela por serviço | rede local |
| `npm run docker:iniciar:tunnel` | uma janela por serviço | túnel ngrok |
| `npm run docker:frontend:tunnel` | só o app de gestão | túnel ngrok |
| `npm run docker:motorista:tunnel` | só o app dos motoristas | túnel ngrok |

Nos modos em segundo plano, veja o QR Code com `npm run docker:qrcode`. O túnel é definido em `docker-compose.tunnel.yml` (`expo start --tunnel ngrok`, sem login na conta Expo).

Outros: `docker:parar` e `docker:down` (incluem os dois apps), `docker:status`, `docker:diagnostico`, `docker:health`, `docker:logs:backend`, `docker:logs:frontend`, `docker:logs:motorista`, `docker:reiniciar:backend|frontend|motorista`, `docker:reiniciar:tudo` (tudo, nginx por último) e `docker:reiniciar:servidor` (backend + auditoria + nginx), `docker:rebuild:motorista[:tunnel]` e `docker:rebuild:frontend[:tunnel]` (app dos motoristas / de gestão do zero, depois de mudar dependências), `docker:relogio` e `docker:relogio:corrigir` (relógio do Docker), `docker:rebuild` (após mudar dependências), `motorista:apk` (app instalável dos motoristas pelo EAS).

**Publicar no GitHub:** `scripts\publicar.bat` (ou `scripts\publicar.bat "mensagem do commit"`) faz commit e push do que mudou no `whatsappBot`, no `jcha_app` e no `app-moove`, nessa ordem, cada um na branch atual. Os scripts antigos (`publicar-github.bat`, `publicar-clean-code.bat`) eram de publicações específicas.

### Modo 2 – SEM containers (direto no Windows)
Pré-requisitos: MySQL do XAMPP ligado na 3306 e `npm run local:install` feito uma vez.

| Ordem | Comando (um CMD para cada) | O que faz |
|---|---|---|
| — | `npm run local:iniciar` | Faz tudo abaixo sozinho (e para os containers da aplicação antes) |
| 1 | `npm run local:backend` | API + WhatsApp na porta 8085 (usa `whatsappBot/.env`) |
| 2 | `npm run local:auditoria` | Microsserviço na porta 8090 (usa `auditoria/.env`; cria o banco `moove_auditoria` sozinho) |
| 3 | `npm run local:frontend` | App Expo (usa `jcha_app/.env`) |
| 4 | `npm run local:ngrok` | Túnel para o app Android (aponta para a porta 8085) |

Sem Redis no Windows, o cache e os eventos ficam desligados (`REDIS_ENABLED=false` nos `.env`), e a aplicação funciona normalmente. Para ligá-los, rode `npm run local:redis` (sobe **só** o Redis em container) e troque para `REDIS_ENABLED=true` em `whatsappBot/.env` e `auditoria/.env`.

Teste: `npm run local:health` e `npm run local:health:auditoria`.

## Scripts úteis

| Script | O que faz |
|---|---|
| `npm run docker:logs` | Logs de backend, db, redis e nginx |
| `npm run docker:redis:monitor` | Mostra os comandos chegando ao Redis (demo do cache) |
| `npm run docker:redis:eventos` | Escuta os eventos `moove.*` (demo do Pub/Sub) |
| `npm run docker:redis:chaves` | Lista as chaves de cache |
| `npm run test:backend` / `npm run test:auditoria` | Testes unitários (Jest) do monólito / do microsserviço |
| `npm run docker:health:auditoria` | Readiness do microsserviço |
| `npm run local:test:login` / `local:test:cadastro` / `local:test:jornada` | Testes E2E |
| `./scripts/deploy.sh <sha> [backend\|auditoria]` / `./scripts/rollback.sh <sha> [servico]` | Deploy independente por serviço, com rollback automático |

## Endpoints de operação

| Endpoint | Uso |
|---|---|
| `GET /health` | Liveness |
| `GET /health/ready` | Readiness (MySQL, Redis, WhatsApp) |
| `GET /metrics` | Métricas Prometheus (rede interna) |
| `GET /auditoria/health/ready` · `GET /auditoria/eventos` | Microsserviço de auditoria ([README](auditoria/README.md)) |

## Contribuição

- Branches `feature/SCRUM-<id>-descricao` → PR para `develop`.
- Commits no padrão **Conventional Commits** (validado pelo Husky): `feat: ...`, `fix: ...`, `docs: ...`.
- Toda decisão arquitetural relevante vira uma **ADR** em `docs/adr/`.
- Mudanças por versão: [CHANGELOG.md](CHANGELOG.md).
