# App dos motoristas

App Expo **separado** do app de gestão: pasta `motorista_app/`, container `motorista_app` (porta **8082**; o `jcha_app` usa a 8081). O motorista escolhe **Ida** ou **Volta** no topo: cada uma tem as suas corridas e marcações (nas rotas da tarde e da madrugada). Os horários de embarque são só da ida.

## Dia da escala

O app trabalha pela **escala do dia** (‹ › no topo): na escala do dia 2 aparecem as rotas da **tarde do dia 2** e as da **madrugada do dia 3**, cada uma com os pedidos do dia em que roda. Assim, no dia 2 o motorista já vê os pedidos de `@solicitação ida 3` da madrugada. Cada rota mostra "roda em dd/mm".

## O que o motorista faz no app

| Aba / tela | O que tem |
|---|---|
| **Meu dia** | Rotas que ele atende (pela escala, troca manual ou rota que assumiu), com os passageiros que o admin **compilou** nelas na posição escolhida (selo "Compilada · ROTA X"), a rota que ele liberou e as **corridas avulsas** (assumidas ou atribuídas pelo admin; selo "Sem pedido" quando o admin criou a corrida sem pedido do passageiro). Marca passageiros (ou **Marcar todos**) e toca **Avisar no grupo**: é a confirmação para o passageiro (abre os horários de embarque dos marcados — obrigatórios na ida —, confirma as corridas e o bot publica uma mensagem com a confirmação, o motorista e os embarques). Não há mais botão Confirmar aqui. Ao lado do nome: círculo tracejado laranja = falta avisar; ✓✓ verde = avisada. Botões **Bloquinho** e **Liberar ▾** (rota toda — vale mesmo sem pedidos — ou passageiros/endereços escolhidos). Em **Mais ▾**: Liberar, **Nova viagem**, **Mover para viagem…** (compilar / juntar). |
| **Bloquinho** | Rota numa viagem só: passageiros da rota no formato do atendimento do turno (✅ pediu, ❌ não pediu — inclusive a corrida criada pelo admin sem pedido), com os compilados pelo admin na posição escolhida e sem quem foi passado a outro motorista. Rota dividida: um bloquinho **por viagem**, só com os passageiros dela. Quem pediu e não estava no local vira ❌ com um toque. **Enviar no meu privado**: até **2 vezes por viagem por dia**. |
| **Disponíveis** | Rotas liberadas (**Confirmar**, com os pedidos esperando) e corridas disponíveis (marca e **Confirmar**). Confirmar tira a disponibilidade dos outros motoristas; o primeiro que confirmar leva. Depois, o passageiro só é avisado pelo **Avisar no grupo** em "Meu dia". |
| **Relatório** | **Rotas realizadas (viagens)** por dia e por mês, com os passageiros de cada uma e totais. O **valor é por viagem**: rota dividida em duas viagens tem dois valores. Viagens sem valor ficam destacadas. |
| **Disponível / Indisponível** | Chave no bloco preto do topo: verde = disponível, vermelho = indisponível (não recebe nenhum push; os avisos no WhatsApp continuam). |
| **Avisar no grupo** (horários de embarque) | Passageiros marcados (ou todos os que faltam avisar): digita só os números do embarque e o "h" entra sozinho (0350 → 03h50). O botão só libera com os quatro números de todos na ida (hora até 23, minuto até 59); na volta é opcional, mas quem começou a digitar precisa completar. Campo incompleto fica com borda laranja. Enviar confirma as corridas e publica no grupo. |

Regras: ver [solicitacao-e-split.md](solicitacao-e-split.md). Pelo WhatsApp o motorista não tem comandos: tudo é pelo app.

## Viagens (rota realizada)

Ao avisar no grupo (ou ao confirmar uma disponível, ou ao montar viagens), o passageiro entra na **viagem 1** da rota (no dia e turno). Se os passageiros pedem horários diferentes, o motorista marca alguns e toca **Separar em nova viagem**: eles vão para a viagem 2 (3…) da mesma rota, que tem **bloquinho e valor próprios**. **Juntar à viagem 1** desfaz. A confirmação no grupo dos passageiros pode continuar saindo num bloco só para a rota inteira. Liberar, ceder a corrida ou o passageiro cancelar tiram o passageiro da viagem (viagem vazia é apagada). Tabela `viagem`; a corrida guarda `viagemId`.

### Corrida compilada (rotas diferentes na mesma viagem)

Uma corrida assumida de outra rota pode ser **compilada** com as do motorista: marque os passageiros e use **Mais ▾ → Mover para viagem…** (escolhe a viagem de destino) ou **Nova viagem**. Regras: mesmo dia e turno e **no máximo 4 endereços** por viagem. Em **Meu dia → 🧳 Minhas viagens** aparecem as viagens (🧩 = compilada) com o bloquinho de cada uma.

- **Aviso no grupo:** um aviso só com as corridas compiladas, mesmo com horários diferentes (Avisar no grupo aceita passageiros de rotas diferentes).
- **Bloquinho da viagem compilada** (privado), separado por horário e com a rota de cada passageiro:

```
🌌 Atendimento do turno da madrugada — Ida · Viagem 1 (compilada):
📅 Execução: Domingo (06/12/2026)
🚐 Motorista: @Felipe

⏰ 03h20
1️⃣ Ana - Rua A, 1✅ · ROTA 7
2️⃣ Bia - Rua B, 1✅ · ROTA 9

⏰ 04h10
3️⃣ Caio - Rua C, 1✅ · ROTA 9
```

O horário é o de embarque; sem ele, a chegada pedida. No relatório a viagem compilada aparece como "ROTA 7 + ROTA 9", com um valor.

## Liberar

**Liberar ▾** na rota: **Rota toda** (os pedidos atuais e os próximos ficam disponíveis) ou **Passageiros ou endereços** — tela com os passageiros agrupados por endereço; marcar o endereço marca todos dele.

**Ida e volta andam juntas:** quem faz a ida faz a volta. Liberar a rota libera ida e volta do dia; liberar um passageiro libera também a outra viagem dele no dia (se estiver com o mesmo motorista). Confirmar uma rota nas Disponíveis leva ida e volta; confirmar a ida de um passageiro leva a volta dele, se estiver disponível (e vice-versa).

**Pegar de volta:** quem liberou pode reaver enquanto ninguém assumiu. A corrida liberada continua nas **Disponíveis** dele (só não recebe o push); a rota liberada mostra no **Meu dia** o botão **Pegar a rota de volta**.

## Avisos

| Quando | Push (com som) | WhatsApp |
|---|---|---|
| Nova solicitação / cancelamento | Motorista da corrida | Privado do motorista (passageiro, tipo de corrida, data e *Chegada ao Trabalho* na ida / *Saída do Trabalho* na volta — ver [solicitacao-e-split.md](solicitacao-e-split.md)) |
| Corrida ou rota disponível | Todos os motoristas ativos (menos quem liberou) | Só os admins (privado) — nada no grupo dos motoristas |
| Admin atribui corrida/rota | Motorista que recebeu | Rota (Atribuir rota liberada): privado do motorista com a lista da **ida** da rota (✅ pediu / ❌ não pediu) |
| Admin troca o responsável do dia (Responsáveis → Trocar) | — | Privado do motorista que recebeu a rota (ou os passageiros): bloco da **ida** |
| Admin toca **Enviar blocos** (Responsáveis, por turno) | — | Privado de cada responsável: bloco atualizado da **ida** de cada rota dele (5 s entre um envio e outro). Reorganizar ou reatribuir a escala **não** dispara nada |
| Admin bloqueia o aceite | Motorista bloqueado | Privado do motorista |
| Admin encerra a corrida (Central / não atendida) | Motorista que tinha a corrida | — |
| Motorista toca **Avisar no grupo** | — | Grupo dos passageiros (uma mensagem com os marcados) |
| Motorista envia o bloquinho | — | Privado do motorista |
| Motorista envia embarques | — | Grupo dos passageiros |

O push sai pelo serviço do Expo no canal `corridas` (importância máxima, som padrão). Tocar no aviso abre **Meu dia** ou **Disponíveis**.

WhatsApp: o que o **motorista** causa nos **grupos** (Avisar no grupo, novo motorista no grupo dos passageiros) sai pela fila das devolutivas — **5 s** depois da ação e 5 s entre uma e outra. Mensagens no **privado do motorista** (solicitação nova/cancelada, rota atribuída, bloquinho, consulta) também saem pela fila de **5 s**. Ações do admin nos grupos saem pela fila de **20 s**.

### Consulta no privado do bot

No privado do bot, o motorista manda `@ida_tarde`, `@volta_tarde`, `@ida_madrugada` ou `@volta_madrugada`, com o dia opcional (ex.: `@ida_madrugada 8`). Sem dia: tarde = hoje, madrugada = amanhã; um dia que já passou no mês vai para o mês seguinte. O bot responde (5 s) com o bloco atualizado de cada rota dele naquele turno e dia (✅ pediu / ❌ não pediu) e as corridas de outras rotas que ele assumiu; sem nada, "Você não tem corridas…". Só para motoristas cadastrados e ativos (busca pelo LID e, sem ele, pelos últimos 8 dígitos do telefone); nos grupos o comando é ignorado. O admin que usa o número do próprio bot e também é motorista manda o comando na conversa consigo mesmo ("Você") e a resposta volta ali; digitado no privado de outra pessoa, é ignorado. Código: `service/appMotorista/ConsultaPeloWhatsApp.ts` e `bot/fluxos/ConsultaDoMotorista.ts`; aviso de rota atribuída em `service/appMotorista/AvisoDeRotaAtribuida.ts`.

### Confirmação no grupo dos passageiros (Avisar no grupo)

```
SOLICITAÇÃO

Olá Juliano Chaves Baptista, Brenda Alves, Carla Almeida e Laine, a viagem de IDA, dia 05/12, de vocês foi confirmada!
Motorista: @Felipe Pacheco

🚨Embarques:
@Juliano Chaves Baptista: 03h20
@Brenda Alves: 03h25
@Carla Almeida: 03h30
@Laine: 03h35
```

Os nomes da primeira linha vão sem menção; o motorista e os embarques são menções de verdade (LID, ou telefone). Embarques em ordem de horário. Um passageiro só sai no singular: sem "de vocês" e com "🚨Embarque:"; dois ou mais, "🚨Embarques:". O texto fica em `service/corridas/CorridaService.ts` (`textoDeConfirmacao`).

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
| POST | `/app-motorista/corridas/confirmar` `{ ids }` | Confirma (sem mensagem). O app não usa mais: avisar, assumir e montar viagens já confirmam |
| POST | `/app-motorista/corridas/avisar` `{ ids, embarques: [{ corridaId, horario }] }` | Avisa as confirmações no grupo, com os embarques (obrigatórios na ida) |
| GET | `/app-motorista/bloquinho?rotaId=&data=&turno=&viagem=` | Passageiros com ✅/❌ e envios de hoje (por viagem) |
| PATCH | `/app-motorista/corridas/:id/comparecimento` `{ compareceu }` | ✅ ↔ ❌ de quem pediu |
| POST | `/app-motorista/bloquinho/enviar` `{ rotaId, data, turno, viagem? }` | Manda o bloquinho no privado (até 2 por viagem por dia) |
| POST | `/app-motorista/corridas/separar` `{ ids }` | Separa os passageiros numa nova viagem da rota |
| POST | `/app-motorista/corridas/juntar` `{ ids }` | Volta os passageiros para a viagem 1 |
| POST | `/app-motorista/corridas/mover` `{ ids, viagemId }` | Compila: move os passageiros (até de outras rotas) para a viagem (máx. 4 endereços) |
| GET / POST | `/app-motorista/bloquinho?viagemId=` / `/bloquinho/enviar` `{ viagemId }` | Bloquinho da viagem (compilada: por horário) |
| POST | `/app-motorista/corridas/liberar` `{ ids }` | Libera (todos da rota = rota toda) |
| POST | `/app-motorista/corridas/assumir` `{ ids }` | Assume corridas disponíveis |
| POST | `/app-motorista/rotas/liberar` `{ rotaId, data, turno, escala? }` | Libera a rota toda (`data` = dia em que a rota roda) |
| POST | `/app-motorista/rotas/assumir` `{ rotaId, data, turno, escala? }` | Assume a rota liberada (`data` = dia em que a rota roda) |
| PUT | `/app-motorista/disponibilidade` `{ disponivel }` | Liga/desliga os push do motorista |
| GET | `/app-motorista/relatorio?de=&ate=` | Viagens por dia, com passageiros, valores e totais (padrão: mês atual) |
| PUT | `/app-motorista/viagens/:id/valor` `{ valor }` | Registra o valor da viagem (ex.: `25,50`; `null` apaga) |
| GET | `/motoristas/:id/relatorio-corridas?de=&ate=` | **Gestão**: o mesmo relatório de um motorista |
| POST | `/app-motorista/embarques` `{ embarques: [{ corridaId, horario }] }` | Atalho do mesmo aviso (confirmação + embarques) |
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

Depois de mudar dependências do app (ex.: os ícones `lucide-react-native` + `react-native-svg`), refaça o container: `npm run docker:rebuild:motorista` (ou `docker:rebuild:motorista:tunnel`). Só reiniciar mantém os pacotes antigos e o Metro acusa *Unable to resolve*.

### Instalar nos celulares (produção)

| | Android | iPhone |
|---|---|---|
| Testar sem build | Expo Go (sem push) | Expo Go da App Store, QR Code pela câmera (sem push) |
| Instalar de verdade | `.apk` pelo EAS (`npm run motorista:apk`), sem loja; ou Play Store (US$ 25 uma vez, teste interno) | Conta Apple Developer (US$ 99/ano) + `npx eas-cli build -p ios`; distribuir pelo TestFlight (build vale 90 dias) ou por aparelhos cadastrados |
| Mac | Não precisa | Não precisa (o EAS compila na nuvem) |

Antes do build de produção, o back-end precisa de domínio fixo com HTTPS (ex.: `https://api.seudominio.com.br`) no perfil `production` do `eas.json`: a URL fica gravada no app. Pendências: perfil iOS e scripts `motorista:ios` / `gestao:apk` / `gestao:ios`, `eas.json` e `bundleIdentifier` do app de gestão, EAS Update para atualizar telas sem reinstalar.

## Visual

Topo em bloco preto (Moove, ícone de sair em dourado, nome do motorista com o traço dourado embaixo, como a home do jcha_app); abaixo, fundo branco com a escala, Ida/Volta em preto e branco e as abas com sublinhado dourado (`#D4AF37`). Sem emojis nem ícones de WhatsApp: ícones do Lucide (`lucide-react-native`, lista em `src/icones.ts`). Turno como etiqueta: TARDE (âmbar) e MADRUGADA (preto e branco). Situação ao lado do nome do passageiro: círculo tracejado laranja = falta avisar; ✓✓ verde = avisada. Textos no singular ou plural conforme a quantidade (`src/texto.ts`). Componentes em `src/componentes.tsx` (`Botao`, `Selo`, `BarraInferior` com a área segura do aparelho, `TelaComTeclado`).

## Código

- Back-end: `service/appMotorista/{AcessoDoMotorista,PainelDoMotorista,Embarques,Bloquinho,RelatorioDoMotorista}.ts`, `service/corridas/Viagens.ts`, `service/corridas/PushDosMotoristas.ts`, `middlewares/AutenticacaoMotorista.ts`, `routes/RotasAppMotorista.ts`; testes em `__tests__/AppMotorista.test.ts`.
- App: `motorista_app/App.tsx`, `src/telas/{Login,Inicio,MeuDia,Disponiveis,Embarques,Bloquinho,Liberar,Relatorio}.tsx`, `src/notificacoes.ts`.
