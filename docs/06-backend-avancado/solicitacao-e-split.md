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
- O bot responde no grupo (pela fila de 20 s), mencionando o passageiro e o motorista, e avisa o motorista no privado:
  - na hora: `Olá @Passageiro, sua solicitação de IDA, dia 05/12, foi recebida! A confirmação sai aqui quando o motorista confirmar.`;
  - depois que o motorista confirma no app e toca **Avisar no grupo** (definindo os embarques): `Olá A, B e C, a viagem de IDA, dia 05/12, de vocês foi confirmada!` / `Motorista: @Motorista` / `🚨Embarques:` com `@Passageiro: 03h20` — ver [app-dos-motoristas.md](app-dos-motoristas.md);
  - `Olá @Passageiro, sua solicitação de IDA, dia 05/12, foi cancelada.`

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
| **Liberar / abrir mão** de 1, 2, 3 passageiros ou de todos | Todos os passageiros dele na rota e turno = **rota toda liberada**; vai um anúncio só no grupo dos motoristas |
| **Assumir** (uma ou várias corridas disponíveis) | O primeiro leva (transação com trava de linha) |

| Admin | WhatsApp | App de gestão |
|---|---|---|
| Ver o dia (✅ = confirmada) e as rotas liberadas | `@corridas [dia]` | Tela **Corridas** (com **Atribuir rota**) |
| Liberar | `@liberar 12` ou `@liberar 12 13 14` | Liberar |
| Entregar a um motorista | — | Atribuir |
| Bloquear aceite | `@bloquear_aceite 12` | Bloquear aceite |

### Rota toda liberada

1. **Corrida liberada**: aquele pedido fica só disponível; não volta para quem liberou, nem se o passageiro refizer o pedido.
2. **Rota liberada** pelo responsável do dia (pode ser antes de chegar qualquer pedido): os pedidos atuais e os que chegarem depois naquela rota, dia e turno ficam **disponíveis** e não vão para quem liberou. Liberar todos os passageiros da rota no app também conta como liberar a rota.
3. **Outro motorista assume a rota**: os pedidos que estavam esperando passam para ele e aparecem no app para **confirmar**; os pedidos seguintes já chegam para ele (push + privado). Quem tinha o aceite bloqueado em alguma corrida não leva essa corrida.

Tabela `rota_liberada_dia` (rotaId, dataViagem, tipoTurno, situacao `LIBERADA`|`ASSUMIDA`, liberadaPorId, assumidaPorId). Quem assumiu a rota também pode liberá-la de novo.

- A confirmação vale enquanto aquele motorista for o da corrida; se a corrida for liberada, assumida ou o passageiro mudar o pedido, ela precisa ser confirmada de novo.
- **Bloquear aceite** devolve a corrida para `DISPONIVEL`; aquele motorista entra em `motoristasBloqueados` e não pode reassumir.

### Avisos

| Evento | Quem é avisado |
|---|---|
| Nova solicitação / cancelamento | Motorista que atende: push no app + privado no WhatsApp ("confirme ou libere pelo app") |
| Motorista toca "Avisar no grupo" | Passageiros, no grupo deles (uma mensagem por grupo, dia e turno) |
| Corrida disponível porque um motorista **liberou** (ou o admin bloqueou o aceite) | Grupo dos motoristas, administradores (privado) e push |
| Pedido novo, refeito ou cancelado numa corrida/rota disponível | **Só push** para os motoristas (pedido de passageiro nunca publica no grupo dos motoristas) |
| Corrida assumida | Passageiro (no grupo dele, com menção) e grupo dos motoristas |
| Aceite bloqueado | Motorista bloqueado (privado), passageiro ("motorista sendo definido") e novo anúncio de disponível |

Os avisos automáticos **e as respostas aos passageiros** (`@solicitação`, `@cancelar`, `@cadastro`) saem pela **fila de envio** (`service/corridas/FilaDeEnvio.ts`) com **20 segundos** entre uma mensagem e outra, para não disparar rajadas no WhatsApp. As respostas aos comandos do administrador continuam saindo na hora.

## API (app de gestão, permissão `USUARIO_GERENCIAR_ESCALA`)

| Método | Rota | Uso |
|---|---|---|
| GET | `/corridas?data=AAAA-MM-DD` | Corridas do dia (padrão: hoje) |
| POST | `/corridas/:id/liberar` | Deixa disponível |
| POST | `/corridas/:id/assumir` `{ motoristaId }` | Entrega a corrida disponível a um motorista |
| POST | `/corridas/:id/bloquear-aceite` | Desfaz o aceite |
| GET | `/corridas/rotas-liberadas?data=` | Rotas liberadas no dia, com quem assumiu e pedidos esperando |
| POST | `/corridas/rotas/liberar` `{ rotaId, data, tipoTurno }` | Admin libera a rota toda |
| POST | `/corridas/rotas/assumir` `{ rotaId, data, tipoTurno, motoristaId }` | Admin entrega a rota liberada a um motorista |

Erros de regra (já disponível, bloqueado, etc.) voltam como **400** com a mensagem.

## Eventos (auditados)

`moove.solicitacao.criada`, `moove.solicitacao.cancelada`, `moove.corrida.disponivel`, `moove.corrida.assumida`, `moove.corrida.confirmada`, `moove.corrida.aceite_bloqueado`, `moove.rota_dia.liberada`, `moove.rota_dia.assumida`.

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
