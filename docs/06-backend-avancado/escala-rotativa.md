# Escala rotativa (paralela à escala por joinhas)

> Jira: SCRUM-73 · Código: `service/whatsapp/rotativa/`, `service/sistemas/SistemasDeEscala.ts`, `bot/comandos/ComandosDeSistemas.ts`, tela **Escalas** do app.

## Dois sistemas, cada um com liga/desliga

| Sistema | O que faz | Padrão |
|---|---|---|
| **Joinha** | fila pelo 👍 no grupo (20:00–20:20), banimentos (19:57–19:59), escala das 20:25, espelho das 16:00 | ligado |
| **Rotativa** | rodízio diário dos motoristas fixos: escala às **09h00**, lista da tarde às **10h00** e da madrugada às **16h00** | desligado |

Cada sistema **fica como o administrador deixou** até ser mudado de novo (a escolha é gravada na tabela `configuracao_sistema`). Os dois podem ficar ligados ao mesmo tempo.
Com o joinha desligado, o bot ignora o 👍 e as janelas de banimento, e as mensagens das 20:05, 20:25 e 16:00 não são enviadas.

## Datas: publicação × execução

A escala **publicada no dia D** (16h00) vale para:

| Turno | Executa em | Mensagem no grupo |
|---|---|---|
| Tarde | **D** (o próprio dia) | 10h00, lista geral |
| Madrugada | **D+1** (dia seguinte) | 16h00, lista geral com as rotas, o motorista de cada uma (menção) e os passageiros |

O texto da escala só mostra a execução dos turnos que têm rotas cadastradas; sem nenhuma rota, não aparece linha de execução:

```
📅 *Escala rotativa do dia 04/12*
🌅 *Execução:* Tarde de Sexta-feira (04/12)
🌌 *Execução:* Madrugada de Sábado (05/12)

*Rota*
1 Ana
2 Bia

*Backup*
3 Carlos

*Backup permanente*
• Duda
```

Quem está nas rotas aparece só com a posição e o nome (sem a rota e sem o ícone do turno). O texto é montado em `service/whatsapp/rotativa/RegrasRotativa.ts` (`textoDaEscalaRotativa`).

## Regras do rodízio

1. Só participam da escala rotativa os motoristas **ativos** que **podem fazer rota** (`podeFazerRota = true`). Quem não pode fazer rota fica **fora da escala rotativa inteira**: não aparece em rota, backup nem backup permanente.
2. Entre os participantes, entram no rodízio os que **não** são backup permanente, na ordem de cadastro (ou na ordem definida pelo admin).
3. A cada **dia corrido** a fila gira uma posição: o 1º vira o 2º… e o **último do backup vira o 1º**. O giro acontece todo dia, esteja o sistema ligado ou não.
4. As primeiras posições, tantas quanto o maior número de rotas (tarde ou madrugada), fazem **ROTA**: a posição *k* faz a *k*-ésima rota da tarde e a *k*-ésima da madrugada.
5. As demais posições são **BACKUP**.
6. Quem tem `backupPermanente = true` aparece sempre em **BACKUP PERMANENTE**, fora do rodízio. É uma decisão separada do "pode fazer rota".
7. Cada dia de publicação é gravado em `escala_rotativa_dia` (uma "foto" do dia). Um dia novo é gerado a partir do último dia gravado: quem saiu é retirado, quem entrou vai para o fim, e a fila gira o número de dias que se passaram.

```mermaid
flowchart LR
  U[último dia gravado] --> R[reconcilia motoristas<br/>sai quem saiu, entra no fim quem entrou] --> G[gira N posições<br/>N = dias corridos] --> D[distribui: rota / backup / backup permanente] --> S[(escala_rotativa_dia)]
```

## Como usar

**WhatsApp (administrador)**
- `@sistema`: mostra o que está ligado
- `@sistema joinha ligar|desligar` e `@sistema rotativa ligar|desligar`
- `@rotativa [dia]`: escala publicada no dia (sem dia: hoje)
- `@lista_tarde [dia]` / `@lista_madrugada [dia]`: lista geral das rotas (✅ = pediu a ida) **no chat em que o admin deu o comando** (✅ só para quem pediu: corrida criada pelo admin sem pedido fica ❌) (grupo ou privado); o botão do app continua publicando no grupo dos motoristas (`@rotativa_madrugada` continua como atalho da madrugada)
- `@refazer_rotativa [dia]`: reatribui as rotas do dia mantendo a ordem (a ordem permanente se organiza no app)
- `@backup_permanente @Motorista`: liga/desliga o backup permanente

**App de gestão → Escalas**: chaves dos dois sistemas, escala por dia de publicação (‹ ›) com as datas de execução, 🛡️ para o backup permanente, **Organizar escala**, **Reatribuir rotas** e **Publicar no grupo**.

### Escala permanente

Em **Organizar escala** o admin põe os motoristas na ordem que deve valer no dia escolhido e toca **Salvar permanente**. Essa ordem fica gravada (`escala_rotativa_base`) e, dali em diante, cada dia gira uma posição em cima dela (o 1º vira 2º e o último vira 1º). As escalas já geradas desse dia em diante são refeitas na hora. Quem sai do rodízio (inativo, sem "pode fazer rota" ou backup permanente) some da ordem. **Quem entra começa no início do backup** (logo depois das posições que fazem rota) e passa a fazer parte da ordem permanente. A escala de um dia já gerada se ajusta sozinha quando os motoristas mudam, mantendo a ordem.

**Reatribuir rotas** (`@refazer_rotativa`) mantém a ordem do dia e só distribui as rotas de novo (por exemplo, depois de cadastrar ou mudar rotas). Nem ele nem **Organizar escala** mandam blocos aos motoristas: para isso, o admin usa **Enviar blocos** em Responsáveis do dia.

API: `GET /escala-rotativa/ordem` (ordem salva) e `PUT /escala-rotativa/ordem` `{ data, motoristaIds }` (salva).

**API** (login + permissão `USUARIO_GERENCIAR_ESCALA`)

| Método | Rota | Corpo |
|---|---|---|
| GET | `/sistemas-escala` | — |
| PUT | `/sistemas-escala/joinha` · `/sistemas-escala/rotativa` | `{ "ativo": true }` |
| GET | `/escala-rotativa?data=AAAA-MM-DD` | — (dia de publicação; sem data: hoje) |
| POST | `/escala-rotativa/refazer` | `{ "data": "AAAA-MM-DD" }` |
| PUT | `/escala-rotativa/ordem` | `{ "data": "...", "motoristaIds": [3, 1, 2] }` |
| POST | `/escala-rotativa/publicar` | `{ "data": "...", "turno": "escala" \| "madrugada" }` |
| PATCH | `/motoristas/{id}/backup-permanente` | `{ "backupPermanente": true }` |

Eventos publicados (registrados pela auditoria): `moove.sistema_escala.alterado`, `moove.escala_rotativa.gerada`.

## Próximo passo

Na etapa do **motorista responsável do dia**, quem atende cada rota passa a vir do sistema ligado (joinha ou rotativa), com a possibilidade de o admin colocar outro motorista manualmente.


## Horários automáticos e lista geral das rotas

| Horário | O que sai no grupo dos motoristas | Condição |
|---|---|---|
| 09h00 | Escala rotativa do dia | Rotativa ligada |
| 10h00 | Lista geral das rotas da **tarde** de hoje (uma mensagem) | Rotativa ligada e rotas da tarde cadastradas |
| 16h00 | Lista geral das rotas da **madrugada** de amanhã (uma mensagem) | Rotativa ligada e rotas da madrugada cadastradas |

A lista geral substitui o antigo espelho das 16h02. Cada rota traz o motorista do dia (troca manual > rotativa > joinha; rota liberada aparece como 🆓, rota assumida com quem assumiu) e todos os passageiros fixos da rota em ❌; quem pede a **ida** vira ✅ (os pedidos de volta não entram na lista) (🆓 = corrida disponível; 🔁 Nome = outro motorista assumiu). O passageiro só informa ida ou volta: a rota (tarde ou madrugada) é a do cadastro dele.

Só o **administrador** publica a lista atualizada: `@lista_tarde [dia]` e `@lista_madrugada [dia]` (sem dia: tarde de hoje / madrugada de amanhã; com dia: o dia de execução), ou no app de gestão em **Escalas → Publicar no grupo**. A lista sai pela fila de 20 s, sem o 📌 antes das rotas.

O espelho da madrugada do sistema de joinhas (16h00) só sai se houver joinha na lista do dia anterior e rotas da madrugada cadastradas.
