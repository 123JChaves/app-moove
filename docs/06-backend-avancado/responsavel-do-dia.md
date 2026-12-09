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

**App de gestão → Responsáveis**: rotas da tarde e da madrugada do dia de execução (‹ ›), com o motorista e a origem (troca manual / rotativa / joinha). **Trocar** abre uma janela com duas abas; **Desfazer** volta para a escala. **Estado** (em cada rota) mostra com quem está cada passageiro agora — com o responsável, **compilado na ROTA X** ou **avulsa** com outro motorista (atribuição do admin), assumido pelo app, disponível, encerrado ou sem pedido — e os passageiros de outras rotas **compilados nela**. Ações:
  - **Desfazer** (passageiro): desfaz a atribuição do admin; a corrida volta para a rota do passageiro (responsável do dia, ou disponível/assumida se a rota foi liberada). Corrida criada sem pedido é apagada.
  - **Desfazer todas as atribuições**: o mesmo para todos os atribuídos da rota (e os compilados nela).
  - **Tirar** (passageiro): tira o passageiro de quem está com ele (mesmo o responsável); a corrida fica **disponível** para os outros motoristas, ida e volta. Corrida criada sem pedido é apagada.
  - Quem perde o passageiro recebe aviso no **privado** e push; no desfazer, o grupo dos passageiros recebe quem passa a fazer a corrida.
  - Campo `atribuidaPeloAdmin` em `solicitacao_corrida` marca o que pode ser desfeito (zera quando a corrida é liberada, encerrada ou assumida de novo).

**Enviar blocos** (no topo de Tarde e de Madrugada) manda para o privado de cada responsável o bloco atualizado da ida das rotas dele (5 s entre um e outro); as rotas sem motorista são listadas no fim. Os blocos só saem sozinhos na troca do responsável — reorganizar ou reatribuir a escala não dispara nada.

- **Rota toda**: escolhe o motorista que assume a rota no dia (troca manual). Ele recebe a lista da ida no privado.
- **Passageiro**: o bloco da rota aparece (✅ pediu / ❌ não pediu, com quem está cada um); o admin marca um ou mais passageiros e escolhe o motorista. Ida e volta do passageiro vão juntas. Passageiro **sem solicitação** no dia também pode ser atribuído: o sistema cria a corrida da **ida** para ele (`criadaPeloAdmin`; no grupo em que ele pediu da última vez) e ela entra no bloco **sem ✅** (❌, porque ele não pediu). Se depois o passageiro pedir pelo WhatsApp, vira pedido normal (✅).
  - Motorista sem rota naquele turno e dia → **corrida avulsa** direto.
  - Motorista responsável por outra rota do mesmo turno → escolhe **Compilar na ROTA X** ou **Corrida avulsa**. Compilar abre o bloco da rota dele com o passageiro novo destacado; o admin **arrasta** (ou usa as setas) até a posição 1, 2, 3... e confirma.
  - O motorista recebe no privado (5 s): avulsa → bloco só com essas corridas (*Corrida avulsa*); compilada → bloco da rota dele com o passageiro na posição escolhida, com a rota de origem no nome ("Fulano (ROTA 7)"). Quem estava com a corrida recebe um push "Corrida retirada de você"; o grupo dos passageiros recebe o aviso do novo motorista. **Nada vai para o grupo dos motoristas**: o motorista escolhido é avisado só no privado.
  - **No app do motorista**: a compilada aparece no cartão da rota dele, na posição escolhida, com o selo "Compilada · ROTA 7"; a avulsa fica em **Corridas avulsas**; a criada sem pedido tem o selo "Sem pedido · atribuída pelo admin". Nos dois casos ele marca e toca **Avisar no grupo**: confirma com o horário de embarque de cada um (a rota toda com o compilado, ou só a avulsa). A confirmação sai no grupo de cada passageiro (passageiros de empresas/grupos diferentes recebem mensagens separadas). Corrida criada para quem nunca pediu pelo WhatsApp não tem grupo: a confirmação no grupo não sai para ela.
  - O bloquinho do app da rota também traz o compilado na posição escolhida (não vira "viagem compilada" por horário).
  - O passageiro destacado sai do bloco do motorista anterior. As corridas compiladas entram na mesma viagem da rota do motorista (`compiladaNaRotaId`, `posicaoNaRota` em `solicitacao_corrida`; zeram se a corrida for liberada, encerrada ou assumida de novo).
  - Os comandos `@ida_madrugada 9` etc. no privado do bot devolvem o mesmo bloco: a rota com os compilados, e as avulsas num bloco separado.

**API** (login + permissão `USUARIO_GERENCIAR_ESCALA`)

| Método | Rota | Corpo |
|---|---|---|
| GET | `/responsaveis?data=AAAA-MM-DD` | — (dia de execução; sem data: hoje) |
| PUT | `/responsaveis` | `{ "rotaId": 8, "motoristaId": 3, "data": "AAAA-MM-DD", "motivo": "..." }` |
| DELETE | `/responsaveis/{rotaId}?data=AAAA-MM-DD` | — |
| POST | `/responsaveis/disparar-blocos` | `{ "data": "AAAA-MM-DD", "tipo": "ROTA_MADRUGADA" }` — sem `tipo`: tarde e madrugada. Resposta `{ enviados, semResponsavel }` |
| GET | `/responsaveis/{rotaId}/estado?data=AAAA-MM-DD` | — (com quem está cada passageiro e os compilados na rota) |
| POST | `/responsaveis/{rotaId}/desfazer-atribuicoes` | `{ "data": "AAAA-MM-DD", "passageiroIds": [12] }` — sem `passageiroIds`: todas as da rota |
| POST | `/responsaveis/{rotaId}/tirar-passageiro` | `{ "data": "AAAA-MM-DD", "passageiroId": 12 }` — a corrida fica disponível |
| GET | `/responsaveis/{rotaId}/passageiros?data=AAAA-MM-DD` | — (passageiros da rota, o que pediram e com quem estão) |
| GET | `/responsaveis/{rotaId}/bloco?motoristaId=3&data=AAAA-MM-DD` | — (bloco da ida da rota do motorista, para arrastar) |
| POST | `/responsaveis/{rotaId}/passageiros` | `{ "data": "AAAA-MM-DD", "passageiroIds": [12], "motoristaId": 3, "compilarNaRotaId": 9, "ordem": [4, 12, 5] }` — sem `compilarNaRotaId` = avulsa; `ordem` = ordem final do bloco |

Tabela: `responsavel_rota_dia` (uma troca por rota e dia). Evento: `moove.responsavel.alterado` (registrado pela auditoria).
