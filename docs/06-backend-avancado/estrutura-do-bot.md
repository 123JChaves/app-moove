# Estrutura do bot e da escala (clean code)

> Jira: SCRUM-71 · Antes: `WhatsAppController.ts` (1.566 linhas), `EscalaService.ts` (1.142) e `RegistroService.ts` (661).
> Depois: três **fachadas** pequenas, com a mesma API usada pelas rotas HTTP, e um módulo por responsabilidade.

## Princípios aplicados

| Princípio | Como ficou |
|---|---|
| Responsabilidade única | Conexão, roteamento, cada fluxo e cada grupo de comandos em arquivos próprios |
| Funções pequenas e nomes que explicam | `tratarJoinha`, `montarRelatorioEscala`, `motoristaResponsavelPelaRota`… |
| Regras puras separadas do banco | `RegrasEscala`, `RelatorioEscala`, `RenumeracaoFila`, `CalendarioOperacional` não acessam o MySQL e são testadas |
| Sem duplicação | Espelhos da tarde e da madrugada usam o mesmo formatador; o cálculo de datas foi para um só lugar |
| Dependências explícitas | `ContextoDoBot` entrega socket, mensageiro, serviços, grupos e estado; nada de variável global |
| Sem código morto | Removidos métodos que nunca eram chamados e o `require` circular entre os serviços |
| Constantes com nome | Horários dos crons, janelas do joinha, limites de plantão, tolerância de mensagens antigas |

## Mapa do bot (`whatsappBot/src/bot`)

```
WhatsAppController.ts        conexão, reconexão e API usada pelas rotas HTTP
ProcessadorDeMensagens.ts    ordem em que cada mensagem passa pelos fluxos
ContextoDoBot.ts             dependências compartilhadas + estado (janelas de cadastro)
configuracao/GruposWhatsApp  grupos de escala e de passageiros (.env)
conexao/LoggerBaileys        filtro dos logs do Baileys + vínculo telefone↔LID
agendamentos/TarefasAgendadas  crons 20:05, 20:25 e 16:00
janelas/JanelasDeHorario     19:57–19:59 (banimento) e 20:00–20:20 (joinha)
mensagens/                   leitura da mensagem, envio e vínculo de LID
fluxos/                      ExtracaoDeLid, CadastroPeloGrupo, JoinhaDosMotoristas, SolicitacaoDosPassageiros
comandos/                    RoteadorDeComandosAdmin + comandos agrupados por assunto
textos/TextosDoBot           menu @ajuda e instrução aos passageiros
```

Ordem de tratamento de cada mensagem (o primeiro fluxo que responder encerra):

```mermaid
flowchart LR
  M[mensagem] --> I{interpretar\nválida?}
  I -- não --> X[ignora]
  I -- sim --> E[@extrair_lid*] --> A[comando de admin] --> CP[@cadastro passageiro]
  CP --> V[vincula telefone↔LID] --> CM[@cadastrar motorista] --> J[joinha 👍] --> S[@solicitacao / @cancelar]
```

## Mapa dos serviços (`whatsappBot/src/service/whatsapp`)

```
EscalaService.ts      fachada da escala
RegistroService.ts    fachada dos registros do WhatsApp
calendario/           datas, fuso de São Paulo e convenções de "dia digitado"
escala/               GeracaoEscala, RelatorioEscala, EspelhosDosTurnos, EspelhoTurno,
                      MotoristaResponsavel, AjustesManuaisEscala, ConsultasEscala, RegrasEscala
fila/                 FilaDeJoinhas e RenumeracaoFila
solicitacao/          SolicitacaoPorWhatsApp
```

## Como foi garantido que nada mudou

1. A versão antiga e a nova foram compiladas lado a lado e executadas com as **mesmas entradas**:
   - 15.913 casos das regras puras (relatório da escala, datas, janelas, renumeração, apoio, ordenação de rotas): **0 diferenças**;
   - 13 grupos de **conversas simuladas** no WhatsApp (comandos de admin, cadastros, joinha, solicitações, mensagens descartadas), comparando cada mensagem enviada e cada chamada aos serviços: **todos idênticos**.
2. Os casos mais importantes viraram testes no CI: `src/__tests__/BotRegras.test.ts`.

## Defeitos encontrados (preservados de propósito)

Para não mudar o comportamento nesta etapa, dois defeitos antigos foram mantidos e registrados no **SCRUM-72**, a ser corrigido junto com a nova solicitação de corrida:
- o `@solicitacao` grava a viagem no **mês anterior** quando o dia é maior que hoje;
- o turno é lido como `"ida,ida"`.
