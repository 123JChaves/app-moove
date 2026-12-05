# API – Contrato OpenAPI

| Serviço | Contrato |
|---|---|
| Monólito (API + bot) | [`openapi.yaml`](openapi.yaml) (OpenAPI 3.0.3) |
| Microsserviço de Auditoria | [`auditoria-openapi.yaml`](auditoria-openapi.yaml) |

**Guia legível de todos os endpoints** (o que cada um faz, corpo, quem pode chamar e o histórico de segurança das rotas): [`endpoints.md`](endpoints.md).

## Como visualizar (Swagger UI)

**Opção 1 – Docker (recomendado):**
```bash
docker run --rm -p 8088:8080 -e SWAGGER_JSON=/api/openapi.yaml -v "${PWD}/docs/03-api:/api" swaggerapi/swagger-ui
# abrir http://localhost:8088
```

**Opção 2 – Online:** cole o conteúdo do arquivo em https://editor.swagger.io

**Opção 3 – VS Code:** extensão *OpenAPI (Swagger) Editor* (42Crunch).

## Convenções da API

| Tema | Regra |
|---|---|
| Autenticação | `POST /login` → JWT em `Authorization: Bearer <token>`. Só ficam abertos a saúde e os logins (`/login`, `/administrador/login`, `/app-motorista/login`); o teste `RotasProtegidas.test.ts` garante isso |
| Autorização | RBAC: `autenticar` + `autorizar(PermissoesDoSistema.X)` em cada rota |
| Erros | `{ "message": "...", "idRequisicao": "uuid" }`. Os status vêm das classes `ApiErro` (400 `RequisicaoInvalida`, 404 `NaoEncontrado`), 503 para dependência fora, 500 genérico |
| Correlation ID | Header `X-Request-Id` (gerado pelo Nginx/API se ausente) |
| Datas | Query `data=AAAA-MM-DD`; body `DD/MM/AAAA` em rotas legadas do WhatsApp |
| Motoristas | App dos motoristas usa `/app-motorista/*` com o token de `POST /app-motorista/login` (`tipo: MOTORISTA`), recusado nas rotas de gestão |
| Cache | Listagens de rotas/empresas/motoristas passam pelo Redis; escritas invalidam |
| Saúde | `/health` (liveness), `/health/ready` (readiness), `/metrics` (Prometheus) |

## Débitos conhecidos (backlog)

- **SCRUM-46:** padronizar os verbos (ex.: `/empresa` → `/empresas`) em uma versão `/v2`.
- `GET /whatsapp/escala/tarde/:dia`, chamado pela tela Controle do bot do app de gestão, não existe no backend (404).

Resolvidos em 05/12/2026: SCRUM-42 (JWT de gestor em `/whatsapp/*` e `/atribuicao/*`; administradores, usuários e empresas protegidos), SCRUM-43 (rota `rota-manual` duplicada removida), `DELETE /delete/:id` → `DELETE /bairro/:id` e `DELETE /cidade` → `DELETE /cidade/:id`. Detalhes em [endpoints.md](endpoints.md#segurança-das-rotas).
