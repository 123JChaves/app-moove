# App dos motoristas

App Expo **separado** do app de gestão: pasta `motorista_app/`, container `motorista_app` (porta **8082**; o `jcha_app` usa a 8081). O motorista escolhe **Ida** ou **Volta** no topo: cada uma tem as suas corridas e marcações (nas rotas da tarde e da madrugada). Os horários de embarque são só da ida.

## Dia da escala

O app trabalha pela **escala do dia** (‹ › no topo): na escala do dia 2 aparecem as rotas da **tarde do dia 2** e as da **madrugada do dia 3**, cada uma com os pedidos do dia em que roda. Assim, no dia 2 o motorista já vê os pedidos de `@solicitação ida 3` da madrugada. Cada rota mostra "roda em dd/mm".

## O que o motorista faz no app

| Aba / tela | O que tem |
|---|---|
| **Meu dia** | Rotas que ele atende (pela escala, troca manual ou rota que assumiu), a rota que ele liberou e as corridas que assumiu avulsas. Marca passageiros (ou **Marcar todos**) e: **Confirmar** (sem mensagem), **Avisar no grupo** (uma mensagem com os marcados e o nome do motorista) ou **Liberar**. Botões **Bloquinho** e **Liberar a rota** (vale mesmo sem pedidos). |
| **Bloquinho** | Passageiros da rota no formato do atendimento do turno: ✅ pediu, ❌ não pediu. Quem pediu e não estava no local vira ❌ com um toque. **Enviar no meu privado**: até **2 vezes por dia**. |
| **Disponíveis** | Rotas liberadas (**Assumir rota**, com os pedidos esperando) e corridas disponíveis (marca e **Assumir**). O primeiro que assumir leva. |
| **Horários de embarque** | Passageiros confirmados da ida: digita o horário de cada um (03h10) e **Enviar no grupo**. |

Regras: ver [solicitacao-e-split.md](solicitacao-e-split.md). Pelo WhatsApp o motorista não tem comandos: tudo é pelo app.

## Avisos

| Quando | Push (com som) | WhatsApp |
|---|---|---|
| Nova solicitação / cancelamento | Motorista da corrida | Privado do motorista |
| Corrida ou rota disponível | Todos os motoristas ativos (menos quem liberou) | Grupo dos motoristas e admins |
| Admin atribui corrida/rota | Motorista que recebeu | — |
| Admin bloqueia o aceite | Motorista bloqueado | Privado do motorista |
| Motorista toca **Avisar no grupo** | — | Grupo dos passageiros (uma mensagem com os marcados) |
| Motorista envia o bloquinho | — | Privado do motorista |
| Motorista envia embarques | — | Grupo dos passageiros |

O push sai pelo serviço do Expo no canal `corridas` (importância máxima, som padrão). Tocar no aviso abre **Meu dia** ou **Disponíveis**. As mensagens de WhatsApp saem pela fila com 20 s entre elas.

### Mensagem de embarques (grupo dos passageiros)

```
🌌 *Atendimento IDA · 04/12* — ROTA 07
🚐 Motorista: *Carlos*

✅ Ana (chegada 04h00)
✅ Bia (chegada 04h00)

🚨*Embarques:*
@Ana — 03h10
@Bia — 03h20
```

A menção usa o LID do passageiro; sem LID sai o nome em negrito. O texto fica em `service/appMotorista/Embarques.ts` (`textoDeEmbarques`).

## Acesso

- O admin define a senha na tela **Editar motorista** do app de gestão (seção "Senha do app dos motoristas", mínimo 6 caracteres). O motorista precisa ter o **telefone do WhatsApp** cadastrado.
- Login: telefone (com ou sem 55/máscara) + senha. Token JWT de 30 dias com `tipo: "MOTORISTA"`; ele **não** vale nas rotas de gestão, e o token do admin não vale nas do motorista.
- Motorista inativo não entra. Sair do app apaga o token de push daquele celular.

## API (`/app-motorista/*`, token do motorista)

| Método | Rota | Uso |
|---|---|---|
| POST | `/app-motorista/login` `{ telefone, senha }` | `{ token, motorista }` |
| GET | `/app-motorista/eu` | Motorista logado |
| PUT | `/app-motorista/push-token` `{ token }` | Registra (ou apaga, com `null`) o push |
| GET | `/app-motorista/dia?data=&turno=IDA\|VOLTA` | Meu dia da **escala** `data` (tarde em `data`, madrugada no dia seguinte): `{ rotas, avulsas }` |
| GET | `/app-motorista/disponiveis?data=&turno=` | `{ corridas, rotas }` que ele pode assumir |
| POST | `/app-motorista/corridas/confirmar` `{ ids }` | Confirma (sem mensagem) |
| POST | `/app-motorista/corridas/avisar` `{ ids }` | Avisa as confirmações no grupo dos passageiros |
| GET | `/app-motorista/bloquinho?rotaId=&data=&turno=` | Passageiros da rota com ✅/❌ e envios de hoje |
| PATCH | `/app-motorista/corridas/:id/comparecimento` `{ compareceu }` | ✅ ↔ ❌ de quem pediu |
| POST | `/app-motorista/bloquinho/enviar` `{ rotaId, data, turno }` | Manda o bloquinho no privado (até 2 por dia) |
| POST | `/app-motorista/corridas/liberar` `{ ids }` | Libera (todos da rota = rota toda) |
| POST | `/app-motorista/corridas/assumir` `{ ids }` | Assume corridas disponíveis |
| POST | `/app-motorista/rotas/liberar` `{ rotaId, data, turno, escala? }` | Libera a rota toda (`data` = dia em que a rota roda) |
| POST | `/app-motorista/rotas/assumir` `{ rotaId, data, turno, escala? }` | Assume a rota liberada (`data` = dia em que a rota roda) |
| POST | `/app-motorista/embarques` `{ embarques: [{ corridaId, horario }] }` | Publica os embarques no grupo |
| PUT | `/motoristas/:id/senha-app` `{ senha }` | **Gestão** (token do admin): define a senha |

As ações devolvem o "meu dia" atualizado. Erros de regra voltam como 400 com a mensagem.

## Rodar

| Comando (na raiz) | O que faz |
|---|---|
| `npm run docker:motorista` | Sobe só o app dos motoristas (QR Code na rede local) |
| `npm run docker:motorista:tunnel` | O mesmo, pelo túnel (QR Code em qualquer rede) |
| `npm run docker:qrcode:motorista` | Mostra o log/QR Code |
| `npm run docker:tudo` / `docker:tudo:tunnel` | Sobe tudo, com os dois apps |

O app fala com o back-end pela URL do ngrok fixo (`EXPO_PUBLIC_API_URL`, padrão `https://scrap-ambiguity-tinsmith.ngrok-free.dev`): deixe o `npm run ngrok` rodando. Para outra URL, defina `EXPO_PUBLIC_API_URL_MOTORISTA` no `.env`.

**No Expo Go o push não funciona** (limite do Expo desde o SDK 53); o resto do app funciona. Para o push com som, gere o app instalável:

```
cd motorista_app
npx eas-cli login
npx eas-cli init          # grava o projectId no app.json
npx eas-cli build -p android --profile preview
```

O EAS devolve o link do `.apk` para instalar nos celulares. A URL do back-end do build está no `eas.json`.

## Código

- Back-end: `service/appMotorista/{AcessoDoMotorista,PainelDoMotorista,Embarques,Bloquinho}.ts`, `service/corridas/PushDosMotoristas.ts`, `middlewares/AutenticacaoMotorista.ts`, `routes/RotasAppMotorista.ts`; testes em `__tests__/AppMotorista.test.ts`.
- App: `motorista_app/App.tsx`, `src/telas/{Login,Inicio,MeuDia,Disponiveis,Embarques,Bloquinho}.tsx`, `src/notificacoes.ts`.
