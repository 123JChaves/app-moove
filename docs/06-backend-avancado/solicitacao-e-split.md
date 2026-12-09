# Solicitação de corrida e split

Cada pedido do passageiro vira uma **corrida individual** (tabela `solicitacao_corrida`), com o horário de chegada no trabalho e o motorista que vai atendê-la. O motorista pode **liberar** a corrida de um passageiro específico (split); qualquer motorista ativo pode **assumir**, e o administrador pode **bloquear o aceite**.

## Pedido do passageiro (grupo de passageiros)

O passageiro informa só **ida** ou **volta**: a rota (tarde ou madrugada) é a do cadastro dele. Nas duas rotas há ida e volta, com marcações separadas.

| Comando | Efeito |
|---|---|
| `@solicitação ida 25 04h00` | Pede a ida do dia 25, chegando no trabalho às 04h00 |
| `@solicitacao volta 3 18:30` | Sem acento também vale; horário em `04h00`, `4h` ou `04:00` |
| `@solicitação ida 25` | O horário é opcional |
| `@cancelar volta 27` | Cancela a viagem |

Regras:
- **Dia que já passou neste mês vale para o mês seguinte** (em 03/12, `@solicitação ida 1` é 01/01).
- O turno é gravado como `IDA` ou `VOLTA`.
- Pedir de novo o mesmo dia e turno atualiza o horário (um pedido por passageiro, dia e turno).
- O bot grava o pedido na hora e responde no grupo pela fila das devolutivas (5 s depois do registro, 5 s entre uma devolutiva e outra), mencionando o passageiro e o motorista, e avisa o motorista no privado:
  - na hora: `Olá @Passageiro, sua solicitação de IDA, dia 05/12, foi recebida! A confirmação sai aqui quando o motorista confirmar.`;
  - depois que o motorista confirma no app e toca **Avisar no grupo** (definindo os embarques): `Olá A, B e C, a viagem de IDA, dia 05/12, de vocês foi confirmada!` / `Motorista: @Motorista` / `🚨Embarques:` com `@Passageiro: 03h20` — ver [app-dos-motoristas.md](app-dos-motoristas.md);
  - `Olá @Passageiro, sua solicitação de IDA, dia 05/12, foi cancelada.`

Aviso ao motorista da rota, no privado (fila de 20 s), montado em `service/whatsapp/solicitacao/SolicitacaoPorWhatsApp.ts` (`avisoAoMotorista`). Sem ícones e sem o id da corrida; o rótulo do horário depende do tipo da corrida — **IDA: "Chegada ao Trabalho"**, **VOLTA: "Saída do Trabalho"**:

```
*Olá Felipe!*

Nova solicitação na sua rota *ROTA 2*:

*Passageiro:* Ana
*Tipo de Corrida:* IDA
*Data:* 09/12
*Chegada ao Trabalho:* 04h00

Confirme ou libere pelo *app dos motoristas*.
```

No cancelamento, a terceira linha vira `Solicitação *cancelada* na sua rota *ROTA 2*:` e a última linha não aparece. Sem horário no pedido, a linha do horário não aparece.

As duas falhas do SCRUM-72 foram corrigidas nesta versão: o mês gravado ao contrário e o turno lido como "ida,ida".

## Quem atende a corrida

| Situação | Motorista |
|---|---|
| `NORMAL` | Responsável do dia da rota do passageiro (troca manual > rotativa > joinha), ver [responsavel-do-dia.md](responsavel-do-dia.md) |
| `DISPONIVEL` | Ninguém: aguardando alguém assumir |
| `ASSUMIDA` | O motorista que assumiu (`motoristaId`) |

## Confirmação e split (motorista só pelo app)

O motorista **não usa comandos no WhatsApp**: confirma, libera e assume pelo app dos motoristas.

| Ação no app | Efeito |
|---|---|
| **Confirmar** (um, vários ou **Marcar todos**) | Grava a confirmação, sem mensagem |
| **Avisar no grupo** (confirmados escolhidos) | O bot manda **uma** mensagem no grupo dos passageiros: "O motorista *X* confirmou a viagem…", com ✅ e o horário de cada um |
| **Bloquinho** | Ver [app-dos-motoristas.md](app-dos-motoristas.md): ✅/❌ da rota no privado do motorista, até 2 por dia |
| **Liberar / abrir mão** de 1, 2, 3 passageiros ou de todos | Todos os passageiros dele na rota e turno = **rota toda liberada**; os motoristas ficam sabendo pelo push e pela aba Disponíveis (nada no grupo dos motoristas) |
| **Assumir** (uma ou várias corridas disponíveis) | O primeiro leva (transação com trava de linha) |

| Admin | WhatsApp | App de gestão |
|---|---|---|
| Ver o dia (✅ = confirmada) e as rotas liberadas | `@corridas [dia]` | Tela **Corridas** (com **Atribuir rota**) |
| Encerrar: atendida pela Central / não atendida | — | Tela **Corridas** → **Encerrar…** (e **Reabrir**) |
| Liberar | `@liberar 12` ou `@liberar 12 13 14` | Liberar |
| Entregar a um motorista | — | Atribuir |
| Bloquear aceite | `@bloquear_aceite 12` | Bloquear aceite |

### Rota toda liberada

1. **Corrida liberada**: aquele pedido fica só disponível; não volta para quem liberou, nem se o passageiro refizer o pedido.
2. **Rota liberada** pelo responsável do dia (pode ser antes de chegar qualquer pedido): os pedidos atuais e os que chegarem depois naquela rota, dia e turno ficam **disponíveis** e não vão para quem liberou. Liberar todos os passageiros da rota no app também conta como liberar a rota.
3. **Outro motorista assume a rota**: os pedidos que estavam esperando passam para ele e aparecem no app para **confirmar**; os pedidos seguintes já chegam para ele (push + privado). Quem tinha o aceite bloqueado em alguma corrida não leva essa corrida.

Tabela `rota_liberada_dia` (rotaId, dataViagem, tipoTurno, situacao `LIBERADA`|`ASSUMIDA`, liberadaPorId, assumidaPorId). Quem assumiu a rota também pode liberá-la de novo.

**Ida e volta andam juntas:** quem faz a ida de um passageiro faz a volta (o responsável do dia é o mesmo para os dois turnos).

- **Rota:** liberar ou assumir a rota vale para **ida e volta** do dia. O turno escolhido precisa poder ser liberado/estar liberado; o outro vai junto quando é do mesmo motorista (ou também está liberado). Anúncio único: "IDA e VOLTA".
- **Passageiro:** liberar um passageiro libera também a outra viagem dele no dia, se estiver com o mesmo motorista. Quem assume a ida desse passageiro leva a volta (e vice-versa), se ela estiver disponível e o aceite não estiver bloqueado para ele.
- **Pedido novo:** segue primeiro a outra viagem do passageiro no dia (assumida por alguém → vai para essa pessoa; disponível → fica disponível); depois a rota (liberada → disponível; assumida → quem assumiu).
- Bloquear aceite e os desfechos do admin continuam valendo só para a corrida escolhida.

**Pegar de volta:** quem liberou uma corrida ou a rota toda pode reavê-la enquanto ninguém assumiu. A corrida liberada continua nas **Disponíveis** dele (só não recebe o push, que é para os outros); a rota liberada mostra, no **Meu dia**, o botão **Pegar a rota de volta**. Só o admin impede isso, com **Bloquear aceite**.

- A confirmação vale enquanto aquele motorista for o da corrida; se a corrida for liberada, assumida ou o passageiro mudar o pedido, ela precisa ser confirmada de novo.
- **Bloquear aceite** devolve a corrida para `DISPONIVEL`; aquele motorista entra em `motoristasBloqueados` e não pode reassumir.

### Desfecho marcado pelo admin

No app de gestão (Corridas → **Encerrar…**), o admin marca a corrida como:

| Desfecho | Quando | Situação | Na lista geral |
|---|---|---|---|
| **Atendida pela Central** | Nenhum motorista cadastrado atendeu; a Central fez a viagem | `ATENDIDA_CENTRAL` | ✅ 🏢 Central |
| **Solicitação não atendida** | O passageiro desistiu, por qualquer motivo | `NAO_ATENDIDA` | ❌ 🚫 não atendida |

A corrida sai do motorista (que recebe um push), das disponíveis, das viagens, do bloquinho e do relatório. **Reabrir** (`POST /corridas/:id/liberar`) devolve para `DISPONIVEL`. Se o passageiro pedir de novo a mesma viagem, o pedido volta a valer normalmente. Evento `moove.corrida.desfecho_admin`.

### Avisos

| Evento | Quem é avisado |
|---|---|
| Nova solicitação / cancelamento | Motorista que atende: push no app + privado no WhatsApp ("confirme ou libere pelo app") |
| Motorista toca "Avisar no grupo" | Passageiros, no grupo deles (uma mensagem por grupo, dia e turno) |
| Corrida disponível porque um motorista **liberou** (ou o admin bloqueou o aceite) | Administradores (privado) e push — **nada no grupo dos motoristas** |
| Pedido novo, refeito ou cancelado numa corrida/rota disponível | **Só push** para os motoristas (pedido de passageiro nunca publica no grupo dos motoristas) |
| Corrida ou rota assumida | Passageiro (no grupo dele, com menção) — **nada no grupo dos motoristas** |
| Aceite bloqueado | Motorista bloqueado (privado), passageiro ("motorista sendo definido") e novo anúncio de disponível |

**Mensagens nos grupos causadas pelo motorista** (Avisar no grupo, "novo motorista" ao assumir, aviso de joinha impedido) saem pela **fila das devolutivas**: 5 s depois da ação e 5 s entre uma e outra (`avisosDoMotorista` / `avisosNosGrupos(true)`).

O que o **admin** faz (liberar, atribuir, bloquear aceite, encerrar) e os avisos no **privado** (motorista, administradores) seguem pela **fila de envio** (`service/corridas/FilaDeEnvio.ts`) com **20 segundos** entre uma mensagem e outra. As respostas aos comandos do administrador continuam saindo na hora.

**Devolutivas** — cadastros (`@cadastro Nome`, com `@janela_cadastro abrir`; `@cadastrar Nome`, com `@abrir_cadastro`) e pedidos (`@solicitação`, `@cancelar`): cada mensagem é lida e gravada no banco **na hora**, mesmo com muita gente digitando junto (dois cadastros iguais chegando juntos viram "você já possui cadastro"; dois pedidos iguais viram um só, atualizado). Só a devolutiva espera: cadastros e pedidos dividem uma **fila de devolutivas** que solta cada resposta **5 s depois do registro** e com **5 s entre uma devolutiva e outra** (`INTERVALO_DAS_DEVOLUTIVAS_MS`).

## API (app de gestão, permissão `USUARIO_GERENCIAR_ESCALA`)

| Método | Rota | Uso |
|---|---|---|
| GET | `/corridas?data=AAAA-MM-DD` | Corridas do dia (padrão: hoje) |
| POST | `/corridas/:id/liberar` | Deixa disponível |
| POST | `/corridas/:id/assumir` `{ motoristaId }` | Entrega a corrida disponível a um motorista |
| POST | `/corridas/:id/bloquear-aceite` | Desfaz o aceite |
| POST | `/corridas/:id/desfecho` | `{ "desfecho": "ATENDIDA_CENTRAL" \| "NAO_ATENDIDA" }`: encerra a corrida (reabrir = `/liberar`) |
| GET | `/corridas/rotas-liberadas?data=` | Rotas liberadas no dia, com quem assumiu e pedidos esperando |
| POST | `/corridas/rotas/liberar` `{ rotaId, data, tipoTurno }` | Admin libera a rota toda |
| POST | `/corridas/rotas/assumir` `{ rotaId, data, tipoTurno, motoristaId }` | Admin entrega a rota liberada a um motorista |

Erros de regra (já disponível, bloqueado, etc.) voltam como **400** com a mensagem.

## Eventos (auditados)

`moove.solicitacao.criada`, `moove.solicitacao.cancelada`, `moove.corrida.disponivel`, `moove.corrida.assumida`, `moove.corrida.confirmada`, `moove.corrida.aceite_bloqueado`, `moove.corrida.desfecho_admin`, `moove.rota_dia.liberada`, `moove.rota_dia.assumida`.

## Código

- `service/corridas/LeituraDoPedido.ts`: leitura do comando do passageiro.
- `service/corridas/CorridaService.ts`: situação, liberar, assumir, bloquear aceite.
- `service/corridas/AvisosDeCorrida.ts` e `FilaDeEnvio.ts`: avisos com intervalo.
- `service/whatsapp/solicitacao/SolicitacaoPorWhatsApp.ts`: grava/cancela e avisa.
- `bot/fluxos/SolicitacaoDosPassageiros.ts`, `bot/comandos/ComandosDeCorridas.ts`.
- `routes/RotasCorridas.ts`; tela `jcha_app/src/app/paginas/corridas/page.tsx`.
- Testes: `__tests__/Corridas.test.ts`.

## App dos motoristas

Ver [app-dos-motoristas.md](app-dos-motoristas.md).
