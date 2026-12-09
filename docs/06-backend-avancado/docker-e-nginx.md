# Orquestração com Docker Compose e Nginx como proxy reverso

> Arquivos: [`docker-compose.yml`](../../docker-compose.yml), [`nginx/nginx.conf`](../../nginx/nginx.conf), `whatsappBot/Dockerfile.backend`, `jcha_app/Dockerfile.frontend`, `motorista_app/Dockerfile.motorista`

## Topologia

```mermaid
flowchart LR
    U[App / Internet] -->|80 / 443| NG
    subgraph app_network["rede bridge: app_network"]
        NG[nginx<br/>porta publicada] -->|8085| BE[backend]
        BE -->|3306| DB[(db – MySQL 8)]
        BE -->|6379| RD[(redis – Redis 7)]
        NG -->|/auditoria/ :8090| AU[auditoria<br/>microsserviço]
        RD -->|PSUBSCRIBE moove.*| AU
        AU -->|3306| DA[(db-auditoria – MySQL 8)]
    end
    FE[frontend – Expo :8081<br/>profile: front] -.-> NG
    MA[motorista_app – Expo :8082<br/>profiles: front, motorista] -.-> NG
    DB --- V1[(volume db_data)]
    BE --- V2[(volume backend_uploads)]
```

## Serviços

| Serviço | Imagem | Exposição | Healthcheck | Dependências |
|---|---|---|---|---|
| `db` | `mysql:8.0` | `expose 3306` (interna) | `mysqladmin ping` | — |
| `redis` | `redis:7-alpine` (128 MB, LRU, sem persistência) | `expose 6379` (interna) | `redis-cli ping` | — |
| `backend` | build `Dockerfile.backend` (Node 20) | `expose 8085` (interna) | `wget /health` (start_period 90 s) | `db` **healthy**, `redis` **healthy** |
| `db-auditoria` | `mysql:8.0` (buffer pool 64 MB) | `expose 3306` (interna) | `mysqladmin ping` | — |
| `auditoria` (**microsserviço**) | build `auditoria/Dockerfile` (multi-stage, usuário `node`) | `expose 8090` (interna) | `HEALTHCHECK` na imagem (`/auditoria/health`) | `db-auditoria` e `redis` **healthy** (não depende do `backend`) |
| `nginx` | `nginx:alpine` | **`${NGINX_HTTP_PORT}:80`, `${NGINX_HTTPS_PORT}:443`** | — | `backend` |
| `frontend` | build `Dockerfile.frontend` (Expo SDK 58) | `8081` | — | app de gestão; perfil `front`; túnel via `docker-compose.tunnel.yml` |
| `motorista_app` | build `Dockerfile.motorista` (Expo SDK 58) | `8082` | — | app dos motoristas; perfis `front` e `motorista`; túnel via `docker-compose.tunnel.yml`; `EXPO_PUBLIC_API_URL` = URL do ngrok |

**Princípio:** só o Nginx publica portas. Banco, cache e API ficam inacessíveis de fora.

## Nginx: o que a configuração faz

| Recurso | Diretiva |
|---|---|
| Proxy com pool de back-ends e keep-alive | `upstream moove_backend { server backend:8085 max_fails=3 fail_timeout=10s; keepalive 16; }` |
| HTTP e HTTPS (TLS 1.2/1.3) | `listen 80; listen 443 ssl;` + certificados em `nginx/certs` |
| WebSocket | `Upgrade` + `map $http_upgrade $connection_upgrade` |
| Rate limit | `limit_req_zone ... rate=20r/s` + `burst=40` → 429 |
| Bloqueio de acesso direto pelo navegador | `Sec-Fetch-Mode: navigate` fora das origens permitidas → 403 |
| Correlation ID | `map $http_x_request_id $id_requisicao` → `proxy_set_header X-Request-Id` |
| Segurança | `server_tokens off`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` |
| Logs JSON | `log_format moove_json` |
| Health / métricas | `/health`, `/health/ready` públicos; `/metrics` restrito a redes internas |
| **Roteamento para o microsserviço** | `location ^~ /auditoria/` com `resolver 127.0.0.11` + `proxy_pass $servico_auditoria` (resolução dinâmica: se a auditoria cair, o Nginx continua de pé) |
| Uploads | `client_max_body_size 10m` |
| Timeouts | `proxy_connect_timeout 5s`, `proxy_read_timeout 60s` |

> **Correção aplicada:** o `nginx.conf` anterior tinha apenas um bloco `location` solto, sem `server {}`. Como o arquivo é montado em `/etc/nginx/conf.d/default.conf`, o Nginx não iniciava (`"location" directive is not allowed here`). A nova versão traz `upstream`, `server` e as diretivas no contexto correto, e o pipeline valida a sintaxe com `nginx -t`.

## Comandos úteis

```bash
npm run docker:rebuild                 # sobe tudo (build)
docker compose ps                 # estado + health
npm run docker:logs               # logs de backend, db, redis e nginx
npm run docker:health                    # readiness pelo Nginx
docker compose exec nginx nginx -t && docker compose exec nginx nginx -s reload   # recarregar config sem downtime
npm run docker:frontend              # sobe o Expo (perfil front, rede local)
npm run docker:frontend:tunnel       # sobe o Expo pelo túnel (docker-compose.tunnel.yml)
npm run docker:motorista             # app dos motoristas (rede local)
npm run docker:motorista:tunnel      # app dos motoristas pelo túnel
npm run docker:reiniciar:frontend    # reinicia o app de gestão (idem :motorista)
npm run docker:reiniciar:tudo        # reinicia todos os containers de pé e, por último, o nginx
npm run docker:reiniciar:servidor    # só backend + auditoria e, por último, o nginx
npm run docker:rebuild:motorista     # refaz o app dos motoristas do zero (depois de mudar dependências; idem :tunnel)
npm run docker:rebuild:frontend      # refaz o app de gestão do zero (ex.: ícones Lucide; idem :tunnel)
npm run docker:logs:motorista        # log/QR Code do app dos motoristas (idem :frontend)
npm run docker:relogio               # hora do container do back-end
npm run docker:relogio:corrigir      # acerta o relógio do Docker e reinicia o back-end
npm run docker:qrcode                # log do Expo com o QR Code
```


## Docker no Windows: dois cuidados

- **Mudança de código nem sempre recarrega sozinha.** A pasta montada no container nem sempre avisa que um arquivo mudou; depois de atualizar o código, rode `npm run docker:reiniciar:backend` (ou `:frontend` / `:motorista`). O back-end leva ~20–40 s para subir: nesse intervalo o Nginx responde **502**. Se o 502 continuar com o backend no ar, o nginx ficou com o endereço antigo do backend (o `upstream` resolve o nome só ao iniciar): `npm run docker:reiniciar:nginx`. Os scripts `docker:reiniciar:tudo` e `:servidor` já reiniciam o nginx por último.
- **Relógio do Docker atrasado/adiantado** (comum depois que o notebook dorme): o bot ignora mensagens com mais de 30 min, então para de responder aos comandos. Confira com `npm run docker:relogio` e corrija com `npm run docker:relogio:corrigir` (ou `wsl --shutdown` e reabra o Docker Desktop).
