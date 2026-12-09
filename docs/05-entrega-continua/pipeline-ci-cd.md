# Pipeline CI/CD

Arquivo: [`.github/workflows/ci-cd.yml`](../../.github/workflows/ci-cd.yml) (GitHub Actions)

```mermaid
flowchart LR
    PR[Push / Pull Request] --> B[backend<br/>npm ci · typecheck · jest · build]
    PR --> AU[auditoria<br/>microsserviço: typecheck · jest · build]
    PR --> F[frontend<br/>npm ci · tsc --noEmit]
    B --> D[docker<br/>compose config · nginx -t · build das 2 imagens]
    AU --> D
    F --> D
    D -->|main| P[push GHCR<br/>tag = SHA]
    P --> A{{Aprovação manual<br/>environment: producao}}
    A --> DEP[deploy<br/>SSH → scripts/deploy.sh]
    DEP -->|health OK| OK([✅ Em produção])
    DEP -->|health falhou| RB([↩️ rollback.sh automático])
```

## Etapas

| Job | Gatilho | O que faz | Falha bloqueia? |
|---|---|---|---|
| **backend** | todo push/PR em `main`/`develop` | Instala dependências, `tsc --noEmit`, testes Jest (cache-aside, Pub/Sub, resiliência, corridas, escala, rotas protegidas, bloco com compilados, consulta do motorista, regras do dia), `tsc` build e upload do `dist` | Sim |
| **auditoria** | idem | Pipeline **independente** do microsserviço: typecheck, testes (service, consumidor Pub/Sub, API com supertest, validação do envelope e do filtro, idempotência, retenção, resiliência, métricas, middlewares de autenticação e erros), build | Sim |
| **frontend** | idem | App de gestão: typecheck e testes de unidade (`npm run test:unit`: datas, barra de busca, regras do Trocar em Responsáveis) | Sim |
| **motorista_app** | idem | App dos motoristas: typecheck e testes de unidade (`npm test`: máscara e validação do horário, datas, plural, regras de Meu dia e Avisar no grupo, selos de compilada/sem pedido) | Sim |
| **docker** | após backend, auditoria, frontend e motorista_app | Valida o `docker-compose.yml`, valida o `nginx.conf` com `nginx -t`, builda a imagem do back-end; na `main`, publica no GHCR com tag = SHA | Sim |
| **deploy** | só push na `main` | Exige **aprovação manual** (GitHub Environment `producao`), conecta via SSH e executa `scripts/deploy.sh <sha> auditoria` e depois `scripts/deploy.sh <sha> backend` (um deploy por serviço) | — |

## Rodar os testes na máquina

| Projeto | Comando | Onde ficam |
|---|---|---|
| Back-end | `cd whatsappBot && npm test` | `whatsappBot/src/__tests__` |
| Auditoria (microsserviço) | `cd auditoria && npm test` | `auditoria/src/__tests__` |
| App de gestão | `cd jcha_app && npm run test:unit` (E2E: `test:*:e2e`) | `jcha_app/src/__test__` — regras puras em `jcha_app/src/regras` |
| App dos motoristas | `cd motorista_app && npm install && npm test` | `motorista_app/src/__tests__` — regras puras em `motorista_app/src/regras.ts` |

Nos apps, a lógica que dá para testar sem tela (datas, busca, seleção, posição no bloco, horários) fica em módulos puros; as telas só chamam esses módulos.

## Proteções complementares (local)
- **Husky `commit-msg`**: valida Conventional Commits (`validar-commit.js`).
- **Husky `pre-push`**: roda os testes E2E de login e cadastro (`executar-testes.js`).

## Secrets necessários (Settings → Secrets and variables → Actions)

| Secret | Uso |
|---|---|
| `SUBMODULES_TOKEN` | PAT com leitura dos repositórios `whatsappBot` e `jcha_app` (são submódulos) |
| `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` | Acesso SSH ao servidor. Sem eles, o job de deploy só emite um aviso |

## Fluxo de branches
- `feature/SCRUM-134-descricao` → PR para `develop` (CI completo) → PR `develop` → `main` (release) → deploy aprovado.
- A tag de versão segue **SemVer** e é registrada no [CHANGELOG](../../CHANGELOG.md).

## Como rodar o mesmo que o CI, localmente
```bash
cd whatsappBot && npm install && npm run typecheck && npm run test:ci && npm run build
cd ../auditoria && npm install && npm run typecheck && npm test && npm run build
cd ../jcha_app && npx tsc --noEmit
cd .. && docker compose config --quiet
```
