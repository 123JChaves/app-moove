# Motorista responsável do dia

> Jira: SCRUM-74 · Código: `service/whatsapp/responsavel/`, `models/ResponsavelRotaDia.ts`, `bot/comandos/ComandosDeResponsavel.ts`, tela **Responsáveis** do app.

O **responsável** é o motorista que atende uma rota num **dia de execução**. É ele quem recebe os avisos de solicitação e cancelamento dos passageiros (e, na próxima etapa, as notificações do app do motorista).

## De onde vem o responsável

Para cada rota e dia, o sistema consulta, nesta ordem, e para no primeiro que encontrar:

| Ordem | Origem | Quando vale |
|---|---|---|
| 1 | **Troca manual** | o admin colocou outro motorista nessa rota nesse dia — vale sobre qualquer escala |
| 2 | **Escala rotativa** | se estiver ligada: tarde de D ← escala publicada em D; madrugada de D ← escala publicada em D-1 |
| 3 | **Escala por joinhas** | se estiver ligada: tarde de D ← lista de D-1; madrugada de D ← lista de D-2 (inclui a vaga do apoio) |

Com as duas escalas ligadas, a rotativa tem prioridade. A troca manual também aparece nos espelhos publicados no grupo (espelhos das joinhas e as listas gerais das rotas da rotativa, às 10h00 e 16h00).

```mermaid
flowchart LR
  P[Passageiro pede a corrida] --> R{rota + dia de execução}
  R --> M{troca manual?}
  M -- sim --> X[motorista da troca]
  M -- não --> RT{rotativa ligada<br/>e tem motorista?}
  RT -- sim --> Y[motorista da rotativa]
  RT -- não --> J{joinha ligado<br/>e tem motorista?}
  J -- sim --> Z[motorista do joinha]
  J -- não --> N[ninguém é avisado]
```

## Como usar

**WhatsApp (administrador)**
- `@responsaveis [dia]`: quem atende cada rota no dia (sem dia: hoje), com a origem
- `@trocar_motorista tarde|madrugada [rota] @Motorista [dia]` (ex.: `@trocar_motorista madrugada 8 @Carlos 25`)
- `@desfazer_troca tarde|madrugada [rota] [dia]`: a rota volta a seguir a escala

**App de gestão → Responsáveis**: rotas da tarde e da madrugada do dia de execução (‹ ›), com o motorista e a origem (troca manual / rotativa / joinha). **Trocar** abre a lista de motoristas ativos; **Desfazer** volta para a escala.

**API** (login + permissão `USUARIO_GERENCIAR_ESCALA`)

| Método | Rota | Corpo |
|---|---|---|
| GET | `/responsaveis?data=AAAA-MM-DD` | — (dia de execução; sem data: hoje) |
| PUT | `/responsaveis` | `{ "rotaId": 8, "motoristaId": 3, "data": "AAAA-MM-DD", "motivo": "..." }` |
| DELETE | `/responsaveis/{rotaId}?data=AAAA-MM-DD` | — |

Tabela: `responsavel_rota_dia` (uma troca por rota e dia). Evento: `moove.responsavel.alterado` (registrado pela auditoria).
