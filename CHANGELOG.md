# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versionamento [SemVer](https://semver.org/lang/pt-BR/).
Os itens referenciam as chaves reais do Jira (projeto SCRUM) e do backlog ([docs/07-gestao/product-backlog.md](docs/07-gestao/product-backlog.md)).
As datas das versões anteriores à 1.1.0 são aproximadas, reconstruídas a partir das migrations e do histórico de commits.

## [Planejado] – v2.0.0 (entrega final: 30/04/2027)
### Planejado
- **Solicitação de corridas pelos passageiros via WhatsApp** (épico SCRUM-10): solicitar, confirmar e cancelar, prazo limite, lembretes, painel no app e eventos `moove.solicitacao.*`.
- **App do motorista e notificações** (épico SCRUM-11): login por código no WhatsApp, push de novas solicitações, rota do dia e respostas que o bot repassa ao passageiro; microsserviço de notificações com Redis Streams.

## [Não lançado] – v1.2.0 (planejada)
### Planejado
- `synchronize: false` em produção (SCRUM-44).
- Circuit breaker no envio de mensagens (SCRUM-47), logger estruturado no bot (SCRUM-48), stack Grafana/Loki (SCRUM-50).

## [Não lançado] – clean code do bot (SCRUM-71), escala rotativa (SCRUM-73), responsável do dia (SCRUM-74) e solicitação/split (SCRUM-75)
### Adicionado
- **Testes**: back-end (regras do dia, bloco com compilados, rotas novas protegidas), auditoria (envelope, filtro, idempotência, retenção, resiliência, métricas, middlewares), app de gestão (`npm run test:unit`, regras em `src/regras`) e app dos motoristas (`npm test`, regras em `src/regras.ts`); CI com job novo `motorista_app` e testes de unidade no `frontend`.
- **Responsáveis do dia → Trocar com abas "Rota toda" e "Passageiro"**: o admin destaca passageiros da rota e os entrega a um motorista como **corrida avulsa** ou **compilada** na rota de que ele é responsável, escolhendo a posição no bloco por arraste. O motorista recebe o bloco no privado (só a avulsa, ou a rota com o compilado); `@ida_madrugada 9` etc. mostram o mesmo. API `GET/POST /responsaveis/:rotaId/passageiros`, `GET /responsaveis/:rotaId/bloco`.
- Atribuir passageiro **sem solicitação** (a ida é criada pelo admin e sai **sem ✅** no bloco). **App do motorista**: compilados aparecem no cartão da rota na posição escolhida (selo "Compilada"), avulsas em **Corridas avulsas**, selo "Sem pedido"; **Avisar no grupo** confirma com horário de embarque para todos, inclusive compilados e avulsas.
- **Rota atribuída no privado**: quando o admin troca o responsável (ou atribui uma rota liberada), o motorista recebe no privado a lista da ida da rota, com todos os passageiros (✅ pediu / ❌ não pediu). Reorganizar ou **Reatribuir rotas** na escala **não** dispara blocos.
- Correção: na **lista geral das rotas** (e no espelho da escala), o passageiro a quem o admin atribuiu uma corrida **sem ele ter pedido** aparecia com ✅; agora fica ❌ (com o 🔁 de quem está com ele).
- **Grupo dos motoristas mais limpo**: corridas/rotas **assumidas** e **livres** (liberadas, disponíveis) não são mais anunciadas no grupo; os motoristas veem pelo push e pela aba Disponíveis, e os admins recebem no privado.
- `@lista_tarde` / `@lista_madrugada`: a lista sai **no chat onde o admin deu o comando**; o botão do app continua publicando no grupo dos motoristas.
- **Estado da rota** (Responsáveis do dia → Estado): com quem está cada passageiro e os compilados na rota; **Desfazer** a atribuição (um ou todas), **Tirar** o passageiro do motorista (fica disponível). Quem perde é avisado no privado.
- **Enviar blocos** (Responsáveis do dia, botão em Tarde e em Madrugada; API `POST /responsaveis/disparar-blocos`): o admin manda de uma vez o bloco atualizado da ida para o privado de todos os responsáveis do turno.
- **Consulta do motorista no privado do bot**: `@ida_tarde`, `@volta_tarde`, `@ida_madrugada`, `@volta_madrugada` com o dia opcional (`@ida_madrugada 8`) devolvem o bloco atualizado das corridas dele.
- Mensagens no privado do motorista passam para a fila de **5 s**.
- **Nova solicitação de corrida** `@solicitação ida 25 04h00` (horário de chegada no trabalho, opcional): cada pedido vira uma corrida individual, o passageiro recebe o motorista na resposta e o motorista é avisado no privado.
- **Confirmação e split da corrida** (motorista só pelo app): confirmar (o bot anuncia no grupo dos passageiros), liberar 1, 2, 3 passageiros ou a rota toda (pedidos novos de rota liberada ficam disponíveis e passam para quem assumir a rota), assumir (o primeiro leva); admin com `@corridas`, `@liberar` e `@bloquear_aceite`; API `/corridas`; tela **Corridas** no app; avisos com **20 s** entre mensagens. Ver `docs/06-backend-avancado/solicitacao-e-split.md`.
- **Corrida compilada**: corridas de rotas diferentes (ex.: assumida de outra rota) na mesma viagem, até 4 endereços — **Mover para viagem…** / **Nova viagem**; lista **Minhas viagens**; bloquinho compilado separado por horário com a rota de cada passageiro; relatório "ROTA 7 + ROTA 9" com um valor.
- **Viagens (rota realizada)**: o motorista pode dividir a própria rota em viagens (horários diferentes) — **Separar em nova viagem** / **Juntar à viagem 1**; bloquinho por viagem (só os passageiros dela, até 2 envios por viagem por dia); relatório e **valor por viagem**. **Liberar ▾**: rota toda ou passageiros/endereços escolhidos (tela agrupada por endereço).
- **App dos motoristas — disponibilidade e relatório**: chave Disponível/Indisponível (indisponível não recebe push); aba **Relatório** com as corridas confirmadas por dia, valor de cada corrida registrado pelo motorista e totais do dia e do mês; consulta do admin em `GET /motoristas/:id/relatorio-corridas`.
- **App dos motoristas — ida e volta, aviso e bloquinho**: escolha Ida/Volta com marcações separadas; confirmar (sem mensagem) e **Avisar no grupo** em dois passos, com "Marcar todos"; **Bloquinho** de atendimento da rota (✅ pediu / ❌ não pediu ou não estava no local) enviado no privado do motorista, até 2 vezes por dia.
- **App dos motoristas** (`motorista_app/`, container próprio na porta 8082, scripts `docker:motorista[:tunnel]`): login com telefone + senha definida pelo admin (tela Editar motorista), Meu dia, Disponíveis, confirmar/liberar/assumir, horários de embarque da ida publicados no grupo, push com som (EAS). API `/app-motorista/*` com token próprio. Ver `docs/06-backend-avancado/app-dos-motoristas.md`.
- **Motorista responsável do dia** por rota (troca manual > rotativa > joinha): os avisos de solicitação vão para ele; comandos `@responsaveis`, `@trocar_motorista`, `@desfazer_troca`; API `/responsaveis`; tela **Responsáveis** no app. Ver `docs/06-backend-avancado/responsavel-do-dia.md`.
- **Lista geral das rotas** (uma mensagem por turno, sem 📌; todos ❌ e ✅ para quem pediu a **ida**) no grupo dos motoristas: 10h00 tarde, 16h00 madrugada (substitui o espelho das 16h02); escala rotativa passa para 09h00; admin publica com `@lista_tarde`/`@lista_madrugada` ou pelo app. Espelho de joinhas das 16h00 só sai se houver joinha.
- **Escala rotativa permanente**: o admin organiza a ordem no app (Organizar escala → Salvar permanente) e o rodízio gira todo dia em cima dela; "Refazer" virou **Reatribuir rotas** (mantém a ordem). Texto da escala com 📅 e execuções 🌅/🌌 só dos turnos com rotas.
- **Escala rotativa** paralela à escala por joinhas, com **liga/desliga** de cada sistema (fica como o admin deixar). Rodízio diário (escala às 16h00, madrugada às 16h02; tarde do dia e madrugada do dia seguinte), só entram motoristas que podem fazer rota, `backupPermanente` no motorista, comandos `@sistema`, `@rotativa`, `@rotativa_madrugada`, `@refazer_rotativa`, `@backup_permanente`, API `/sistemas-escala` e `/escala-rotativa`, tela **Escalas** no app. Ver `docs/06-backend-avancado/escala-rotativa.md`.
- **Singular/plural dinâmico** em todas as mensagens do bot e do app dos motoristas (`utils/texto/Plural.ts` e `motorista_app/src/texto.ts`): "1 pedido esperando" / "2 pedidos esperando", nomes juntados com "e".
- Aviso de nova solicitação/cancelamento ao motorista (privado): sem ícones e sem o id da corrida; o horário aparece como **Chegada ao Trabalho** (ida) ou **Saída do Trabalho** (volta); "Turno" virou "Tipo de Corrida".
- **Barra de busca** no app de gestão (Motoristas, Passageiros e Empresas): a partir de 3 letras, consulta o servidor e mostra os nomes que começam com o que foi digitado; tocar num nome filtra a lista. API: `GET /motoristas|/passageiros|/empresas?nome=abc` (mín. 3 letras, até 20, sem curingas).
- App de gestão sem os emojis no estilo WhatsApp nas telas (🌅/🌌 antes de "Execução", 🚐/🏠 antes de Ida/Volta, 🔓 em Rotas liberadas, ☀️/🌙 nas abas, 📍, 🕒, ⚡, 👤, 1️⃣…): trocados por ícones do Lucide (`lucide-react-native` + `react-native-svg`), por números em círculo e pela miniatura da logo da empresa. O botão WhatsApp da tela inicial mantém o ícone; telefones usam *Phone*. Na tela Corridas, o passageiro aparece só pelo nome (sem "#" e sem o id). Componentes `RotuloComIcone`, `NumeroDaLista`, `MiniaturaDaEmpresa`. Scripts `docker:rebuild:frontend[:tunnel]`.
- `@rotativa`: quem está nas rotas aparece só com a posição e o nome, sem a rota e sem o ícone do turno.
- Mensagens nos grupos causadas pelos **motoristas** (Avisar no grupo, novo motorista ao assumir, assumiu/liberou no grupo dos motoristas, joinha impedido) passam para a fila das devolutivas: 5 s depois da ação e 5 s entre elas. Ações do admin e avisos no privado continuam na fila de 20 s.
- **Ida e volta andam juntas:** quem faz a ida faz a volta. Liberar/assumir a rota vale para ida e volta do dia (anúncio único "IDA e VOLTA"); liberar um passageiro libera também a outra viagem dele no dia (se for do mesmo motorista); quem assume a ida de um passageiro leva a volta disponível (e vice-versa); o pedido novo segue a outra viagem do passageiro antes da rota.
- **Desfecho da corrida pelo admin** (Corridas → Encerrar…): *Atendida pela Central* (`ATENDIDA_CENTRAL`) ou *Solicitação não atendida* (`NAO_ATENDIDA`, passageiro desistiu). A corrida sai do motorista (push), das disponíveis, das viagens, do bloquinho e do relatório; lista geral mostra ✅ 🏢 Central / ❌ 🚫 não atendida; **Reabrir** devolve para disponível. API `POST /corridas/:id/desfecho`, evento `moove.corrida.desfecho_admin`.
- **Pegar de volta:** quem liberou uma corrida ou a rota pode reavê-la enquanto ninguém assumiu (a corrida segue nas Disponíveis dele; a rota liberada ganhou o botão *Pegar a rota de volta* no Meu dia).
- **Pedidos de corrida** (`@solicitação`, `@cancelar`) com a mesma regra dos cadastros: gravados na hora; a devolutiva ao passageiro sai na fila das devolutivas (5 s depois do registro, 5 s entre devolutivas, a mesma fila dos cadastros). Dois pedidos iguais chegando juntos viram um só. Os avisos ao motorista continuam na fila de 20 s.
- **Cadastros pelo grupo** (`@cadastro`, aberto com `@janela_cadastro abrir`, e `@cadastrar`, aberto com `@abrir_cadastro`): registro no banco imediato, mesmo com muitos ao mesmo tempo; a devolutiva sai por uma fila própria, 5 s depois do registro e com 5 s entre uma devolutiva e outra (antes ia na fila de 20 s das corridas, e a do motorista saía na hora, sem intervalo). Cadastro repetido chegando junto responde "já possui cadastro".
- Listas no WhatsApp (lista geral, espelhos da tarde/madrugada e bloquinho) com 🔸 / 🔹 antes de cada rota, alternando por empresa (a mesma empresa mantém o ícone; o ícone cadastrado na empresa tem prioridade). Substitui o 📌.
- App de gestão: na lista de rotas, a miniatura da logo da empresa no lugar do ícone do ônibus (sem logo, a inicial do nome).
- **Visual do app dos motoristas** mais limpo: chave Disponível/Indisponível animada (sem sino), sem emojis nem ícones de WhatsApp, turno como etiqueta TARDE/MADRUGADA, botões e selos padronizados.
- App dos motoristas com **mais contraste** (topo e cabeçalho escuros, bordas visíveis, aba ativa em dourado) e **ícones Lucide** (`lucide-react-native` + `react-native-svg`) no lugar do `@expo/vector-icons`.
- **Confirmar só nas Disponíveis**: no app, "Confirmar" passou a ser o aceite de uma corrida/rota disponível (tira a disponibilidade dos outros motoristas). Em "Meu dia" o botão Confirmar saiu: **Avisar no grupo** confirma e avisa o passageiro de uma vez; montar viagens também confirma.
- Horário de embarque com máscara no app: só números, o "h" entra sozinho (0350 → 03h50) e o Avisar só libera com os quatro números (hora ≤ 23, minuto ≤ 59).
- Scripts `docker:reiniciar:tudo`, `docker:reiniciar:servidor` (reiniciam o nginx por último, evitando o 502 pelo endereço antigo do backend) e `docker:rebuild:motorista[:tunnel]`.
### Corrigido
- Cadastro/edição com endereço barrava bairro, cidade ou endereço novos ("O campo cidade já está cadastrado no sistema"): o `VerificarDuplicidade` tinha passado a tratar cada campo como único sozinho. Voltou a checar a **combinação** (nome + cidade, nome + estado…) e reaproveita o que já existe; o modo "cada campo único" ficou só para usuário e administrador (CPF, e-mail, WhatsApp). Teste `VerificarDuplicidade.test.ts`.
- **Segurança das rotas** (SCRUM-42): toda rota exige token, menos a saúde e os três logins. Passaram a exigir JWT: administradores (`/administradores`, `/administrador/:id`), `GET /usuarios` e `GET /usuario/:id`, `GET /empresas`, `/empresa/completa/:id`, `/empresa/logo/:id`, `/atribuicao/*` e `/whatsapp/*` (gestor, `USUARIO_GERENCIAR_ESCALA`). Teste `RotasProtegidas.test.ts`.
- `DELETE /delete/:id` virou `DELETE /bairro/:id`; `DELETE /cidade` virou `DELETE /cidade/:id` (o id nunca chegava).
- Rota `POST /whatsapp/escala/rota-manual` registrada duas vezes (SCRUM-43): a segunda versão, que nunca rodava, saiu do código.
- Guia de todos os endpoints em `docs/03-api/endpoints.md`.
- "🚨Embarque:" no singular quando só um passageiro tem horário; "🚨Embarques:" com dois ou mais.
- Avisar no grupo na volta sem nenhum horário falhava ("Informe ao menos um horário"); agora sai sem horário.
- App dos motoristas: o teclado não cobre mais os campos e a barra de ações respeita a área segura do aparelho em todas as telas.
- **Avisar no grupo** agora pede o horário de embarque de cada passageiro (obrigatório na ida) e publica numa mensagem só: "Olá A, B e C, a viagem de IDA, dia 05/12, de vocês foi confirmada! / Motorista: @M / 🚨Embarques: @A: 03h20 …".
- O `@solicitação` respondia "foi confirmada" antes de o motorista confirmar: agora responde "foi recebida", e a confirmação ("Olá @Passageiro, a viagem de IDA, dia 05/12, foi confirmada! / Motorista: @Motorista") sai no grupo quando o motorista confirma no app e avisa.
- Respostas de `@solicitação`/`@cancelar` no novo texto, com menção de verdade ao passageiro e ao motorista ("Olá @Nome, a viagem de IDA, dia 05/12, foi confirmada! / Motorista: @Nome" e "… sua solicitação de IDA, dia 05/12, foi cancelada.").
- Menções sempre de verdade (o `@` é a menção do WhatsApp): o próprio número do bot é mencionado pelo **telefone** (pelo LID aparecia só o número); quem não tem LID é mencionado pelo telefone; sem LID nem telefone sai o nome em negrito, sem `@`. Vale para espelhos, listas, bloquinho e respostas aos passageiros.
- Pedido de passageiro em corrida/rota disponível publicava aviso no grupo dos motoristas; agora avisa só por push (o grupo recebe a lista geral só pelo horário agendado ou pelo admin).
- Lista de administradores no app (`GET /usuarios/papeis/admin`) respondia sempre 400; agora funciona e exige login com permissão (o `/usuarios/papeis/user` também passou a exigir login).
- Motorista novo não aparecia na escala rotativa já gerada: a escala do dia se ajusta sozinha e o novo entra no **início do backup**.
- Tela Editar motorista não mostrava se a senha do app já estava definida.
- Respostas aos passageiros (`@solicitação`, `@cancelar`, `@cadastro`) agora também saem pela fila de 20 s.
### Operação
- Scripts `docker:relogio`, `docker:relogio:corrigir`, `docker:reiniciar:frontend|motorista`, `docker:logs:frontend|motorista`, `motorista:apk`; `docker:status`, `docker:down`, `docker:build` e `docker:rebuild` incluem os dois apps.
- Runbook §11 (bot conectado que não responde: relógio do Docker, sessão duplicada, cadastro de admin) e §12 (502 durante o reinício).
### Alterado
- `bot/` e `service/whatsapp/` reorganizados em módulos pequenos, sem mudar o comportamento (comparação antiga × nova com as mesmas entradas). Ver `docs/06-backend-avancado/estrutura-do-bot.md`.
### Adicionado
- Testes de caracterização `BotRegras.test.ts`.
### Corrigido
- SCRUM-72: `@solicitacao` gravava o mês errado e lia o turno como "ida,ida". Agora o dia que já passou vale para o mês seguinte e o turno é `IDA`/`VOLTA`.

## [1.1.1] – 2026-11-25
### Adicionado
- **Tela Auditoria no app** (`jcha_app/src/app/paginas/auditoria/page.tsx`): resumo por tipo de evento com filtro, lista paginada com rolagem infinita, detalhe do evento e atualização ao puxar a lista; consome `GET /auditoria/resumo` e `GET /auditoria/eventos` pelo Nginx com o mesmo JWT do app (SCRUM-52).
- **Login do app com os dados do administrador**: o `POST /login` aceita as credenciais da tabela `administrador` e cria o vínculo com o papel ADMIN (RBAC) na tabela `usuario`, mantendo as rotas protegidas funcionando.
- `whatsappBot/scripts/criar-usuario-admin.js`: cria ou redefine um usuário ADMIN direto no banco (contingência).
- Scripts `docker:tudo:tunnel`, `docker:iniciar:tunnel`, `docker:frontend:tunnel`, `docker:qrcode` e `ngrok` (URL fixa) + `docker-compose.tunnel.yml`.
- **Fluxograma do sistema** (`docs/01-arquitetura/fluxograma-sistema.md`) com o que está concluído e o planejado.
### Alterado
- App atualizado para o **Expo SDK 58** (React Native 0.88): `StatusBar` sem `translucent/backgroundColor` (edge-to-edge) e `.npmrc` com `legacy-peer-deps`.
- `docker:tudo` e `docker:parar` passam a incluir o container do app (perfil `front`).
### Corrigido
- CI: `.gitmodules` para o checkout dos submódulos, `EmojiHelper.ts` com a caixa correta (Linux) e `service/api.tsx` versionado.

## [1.1.0] – 2026-11
### Adicionado
- **Redis** no `docker-compose.yml` (128 MB, LRU, healthcheck).
- **Cache-aside com TTL** para rotas, empresas e motoristas, com invalidação nas escritas (SCRUM-30).
- **Microsserviço `moove-auditoria`** (pasta `auditoria/`): consome os eventos `moove.*` via Redis Pub/Sub, grava em **banco próprio** (`db-auditoria`), API `/auditoria/*` com JWT, DLQ, idempotência, retenção, pipeline/imagem/deploy independentes (SCRUM-52, ADR 0008).
- **Eventos de domínio via Redis Pub/Sub**: `moove.rota.alterada`, `moove.empresa.alterada`, `moove.motorista.alterado`, `moove.passageiro.alterado`, `moove.escala.gerada` (SCRUM-31).
- **Logs estruturados** (pino, JSON), middleware de **correlation ID** e métricas Prometheus em `/metrics` (SCRUM-33).
- **Health checks** `/health` e `/health/ready` (SCRUM-34).
- **Resiliência**: retry com backoff na conexão MySQL, timeouts, circuit breaker, encerramento gracioso (SCRUM-35).
- **Pipeline CI/CD** no GitHub Actions + `scripts/deploy.sh` e `scripts/rollback.sh` (SCRUM-36).
- Testes unitários (Jest) de cache, eventos e resiliência.
- **Documentação** completa em `docs/` (SCRUM-37 a SCRUM-41), `.env.example`, `README.md`.
### Corrigido
- `nginx/nginx.conf` sem bloco `server {}` (o Nginx não iniciava). Agora com upstream, TLS, rate limit, logs JSON e `X-Request-Id` (SCRUM-32).
### Alterado
- `MiddlewareErro` passa a responder `idRequisicao` e a mapear timeouts para 503.

## [1.0.1] – 2026-06
### Adicionado
- RBAC (papéis e permissões) com seed automático (SCRUM-27).
- Solicitação de corrida pelo WhatsApp com check no app (SCRUM-24).
- Ajustes manuais na fila e nas rotas, apoio fixo (SCRUM-20, SCRUM-21, SCRUM-25).
- Docker Compose + Nginx com bloqueio de navegação direta (SCRUM-28, SCRUM-29).
- Husky: validação de commits e testes E2E no pre-push.

## [1.0.0] – 2026-05
### Adicionado
- Geração automática da escala às 20:25 (SCRUM-17), dias livres (SCRUM-18), penalização (SCRUM-19).
- Rotas da tarde/madrugada com ordem de passageiros (SCRUM-22, SCRUM-23).
- App mobile de gestão (SCRUM-26).

## [0.5.0] – 2026-05
### Adicionado
- Bot WhatsApp (Baileys): fila de joinhas por reação 👍 e comandos `@` (SCRUM-16).

## [0.1.0] – 2026-04
### Adicionado
- Cadastros de motoristas, empresas, passageiros e endereçamento (SCRUM-12 a SCRUM-15).
- Login com JWT.
