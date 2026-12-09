# Moove — Endpoints da API

Atualizado em 08/12/2026. Referência legível de todos os endpoints; o contrato formal está em [openapi.yaml](openapi.yaml) (backend) e [auditoria-openapi.yaml](auditoria-openapi.yaml).

## Visão geral

A API do Moove tem 143 endpoints em dois serviços (136 no backend, 7 na auditoria): o backend (`whatsappBot`, porta 8085) e o serviço de auditoria (porta 8090). Tudo passa pelo nginx, que encaminha `/auditoria/*` para a auditoria e o resto para o backend.

| Item | Valor |
| --- | --- |
| Base URL (desenvolvimento) | `https://scrap-ambiguity-tinsmith.ngrok-free.dev` (túnel ngrok até o nginx) |
| Base URL (produção) | A definir: domínio próprio com HTTPS |
| Formato | JSON (`Content-Type: application/json`) |
| Datas | `AAAA-MM-DD`; horários `HH:MM` (o app aceita `03h20`) |
| Turno das corridas | `IDA` ou `VOLTA` |

**Tipos de acesso** (coluna Acesso nas tabelas):

| Acesso | Como se autentica | Quem usa |
| --- | --- | --- |
| Aberto | Sem token | Só saúde (`/health`, `/health/ready`) e os três logins |
| JWT + permissão | `Authorization: Bearer <token>` do `/login`, com a permissão indicada (`LISTAR`, `CRIAR`, `EDITAR`, `DELETAR`, `GERENCIAR_ROTA`, `LISTAR_ADMIN`, `CRIAR_USUARIO`) | App de gestão (jcha_app) |
| Gestor | JWT com a permissão `USUARIO_GERENCIAR_ESCALA` | App de gestão: corridas, escalas, responsáveis, WhatsApp |
| Motorista | `Authorization: Bearer <token>` do `/app-motorista/login` (token com `tipo: MOTORISTA`, recusado nas rotas do admin) | App dos motoristas |

No papel ADMIN estão todas as permissões. O papel USER tem só `LISTAR`, `CRIAR` e `EDITAR`: não apaga, não vê administradores e não mexe em escala nem em corridas.

**Erros**: o backend responde `{ "message": "…", "idRequisicao": "…" }`; o `idRequisicao` acha a linha no log (os middlewares de autenticação respondem `{ "erro": "…" }`). Códigos: 400 dado inválido ou regra de negócio (ex.: corrida já assumida por outro motorista), 401 sem token ou token vencido, 403 sem permissão, 404 não encontrado, 500 erro interno, 503 banco, Redis ou bot do WhatsApp indisponível (nas rotas `/whatsapp/*`, o 503 vem depois do login: sem token é 401).

## Saúde e operação

Usados pelo Docker, pelo nginx e pelo monitoramento. Todos abertos.

| Método | Caminho | O que faz |
| --- | --- | --- |
| GET | `/health` | Diz se o processo está de pé (liveness). Responde rápido, sem tocar no banco. |
| GET | `/health/ready` | Diz se o backend pode atender (readiness): verifica MySQL e Redis. 503 quando o banco está fora. |
| GET | `/metrics` | Métricas no formato Prometheus (requisições, latência, erros). Pelo nginx, só da rede interna. |

## Autenticação e usuários

O login do app de gestão é o `POST /login`: devolve o JWT e o usuário com papéis e permissões. O login dos motoristas é separado (seção App dos motoristas).

| Método | Caminho | Acesso | O que faz |
| --- | --- | --- | --- |
| POST | `/login` | Aberto | Entra com `{ email, senha }`. Devolve `{ token, usuario }`. Aceita também os dados de um administrador. |
| POST | `/administrador/login` | Aberto | Login antigo da tabela de administradores. |
| GET | `/administradores` | JWT + LISTAR_ADMIN | Lista os administradores. |
| GET | `/administrador/:id` | JWT + LISTAR_ADMIN | Mostra um administrador. |
| POST | `/administrador` | JWT + CRIAR_USUARIO | Cadastra um administrador. |
| PUT | `/administrador/:id` | JWT + EDITAR | Edita um administrador. |
| DELETE | `/administrador/:id` | JWT + DELETAR | Apaga um administrador. |
| GET | `/usuarios` | JWT + LISTAR_ADMIN | Lista todos os usuários. |
| GET | `/usuario/:id` | JWT + LISTAR | Mostra um usuário. |
| GET | `/usuario/whatsapp/:whatsappLid` | JWT + LISTAR | Acha o usuário pelo LID do WhatsApp. |
| GET | `/usuarios/papeis/admin` | JWT + LISTAR_ADMIN | Lista quem tem papel de administrador. |
| GET | `/usuarios/papeis/user` | JWT + LISTAR | Lista os usuários comuns. |
| POST | `/usuario` | JWT + CRIAR_USUARIO | Cadastra um usuário (e-mail, senha, papel). |
| PUT | `/usuario/:id` | JWT + EDITAR | Edita um usuário. |
| DELETE | `/usuario/:id` | JWT + DELETAR | Apaga um usuário. |

## Cadastros

CRUD dos dados base, usado pelo app de gestão. O padrão é o mesmo em todos: listar (`GET` no plural), ver um (`GET /:id`), cadastrar (`POST`), editar (`PUT /:id`) e apagar (`DELETE /:id`). Todos pedem JWT: listar e ver, LISTAR; cadastrar, CRIAR; editar, EDITAR; apagar, DELETAR; rotas, GERENCIAR_ROTA.

| Método | Caminho | Acesso | O que faz |
| --- | --- | --- | --- |
| GET | `/motoristas` | JWT + LISTAR | Lista os motoristas. Com `?nome=abc` (mín. 3 letras): só os que começam com o termo, até 20 (barra de busca). |
| GET | `/motorista/:id` | JWT + LISTAR | Mostra um motorista. |
| POST | `/motorista` | JWT + CRIAR | Cadastra um motorista. |
| PUT | `/motorista/:id` | JWT + EDITAR | Edita um motorista (nome, WhatsApp, se faz rota etc.). |
| PATCH | `/motoristas/:id/status` | JWT + EDITAR | Ativa ou desativa: `{ ativo: true \| false }`. |
| DELETE | `/motorista/:id` | JWT + DELETAR | Apaga um motorista. |
| GET | `/passageiros` | JWT + LISTAR | Lista os passageiros. Com `?nome=abc` (mín. 3 letras): só os que começam com o termo, até 20. |
| GET | `/passageiro/:id` | JWT + LISTAR | Mostra um passageiro. |
| GET | `/passageiros/disponiveis/:empresaId` | JWT + LISTAR | Passageiros da empresa que ainda não estão em nenhuma rota. |
| POST | `/passageiro` | JWT + CRIAR | Cadastra um passageiro. |
| PUT | `/passageiro/:id` | JWT + EDITAR | Edita um passageiro (endereço, rota, WhatsApp). |
| DELETE | `/passageiro/:id` | JWT + DELETAR | Apaga um passageiro. |
| GET | `/empresas` | JWT + LISTAR | Lista as empresas. Com `?nome=abc` (mín. 3 letras): só as que começam com o termo, até 20. |
| GET | `/empresa/:id` | JWT + LISTAR | Mostra uma empresa. |
| GET | `/empresa/completa/:id` | JWT + LISTAR | Empresa com endereço e dados completos. |
| GET | `/empresa/logo/:id` | JWT + LISTAR | Empresa com a logo. |
| GET | `/empresa/funcionarios/:id` | JWT + LISTAR | Empresa com os passageiros (funcionários). |
| POST | `/empresa` | JWT + CRIAR | Cadastra uma empresa (aceita upload da logo). |
| PUT | `/empresa/:id` | JWT + EDITAR | Edita uma empresa. |
| DELETE | `/empresa/:id` | JWT + DELETAR | Apaga uma empresa. |
| GET | `/rotas` | JWT + LISTAR | Lista as rotas com os passageiros. |
| GET | `/rotas/turno/:tipo` | JWT + LISTAR | Rotas de um turno: `ROTA_TARDE` ou `ROTA_MADRUGADA`. |
| GET | `/rota/:id` | JWT + LISTAR | Mostra uma rota. |
| POST | `/rota` | JWT + GERENCIAR_ROTA | Cadastra uma rota (nome, ordem, horário, turno). |
| PUT | `/rota/:id` | JWT + GERENCIAR_ROTA | Edita uma rota. |
| DELETE | `/rota/:id` | JWT + GERENCIAR_ROTA | Apaga uma rota. |
| GET / POST | `/enderecos`, `/endereco` | JWT | Lista e cadastra endereços. |
| GET / PUT / DELETE | `/endereco/:id` | JWT | Vê, edita e apaga um endereço. |
| GET / POST | `/bairros`, `/bairro` | JWT | Lista e cadastra bairros. |
| GET / PUT / DELETE | `/bairro/:id` | JWT | Vê, edita e apaga um bairro. |
| GET / POST | `/cidades`, `/cidade` | JWT | Lista e cadastra cidades. |
| GET / PUT / DELETE | `/cidade/:id` | JWT | Vê, edita e apaga uma cidade. |
| GET / POST | `/estados`, `/estado` | JWT | Lista e cadastra estados. |
| GET / PUT / DELETE | `/estado/:id` | JWT | Vê, edita e apaga um estado. |
| GET / POST | `/paises`, `/pais` | JWT | Lista e cadastra países. |
| GET / PUT / DELETE | `/pais/:id` | JWT | Vê, edita e apaga um país. |

## Corridas (gestão)

O administrador acompanha e redistribui os pedidos de corrida feitos pelo WhatsApp (`@solicitação`). Todos pedem acesso de Gestor.

| Método | Caminho | Corpo / parâmetros | O que faz |
| --- | --- | --- | --- |
| GET | `/corridas` | `?data=AAAA-MM-DD` | Corridas do dia, com passageiro, rota, motorista e situação (NORMAL, DISPONIVEL, ASSUMIDA, ATENDIDA_CENTRAL, NAO_ATENDIDA). |
| POST | `/corridas/:id/liberar` | — | Tira a corrida do motorista e a deixa disponível; a outra viagem do passageiro no dia (ida ou volta), se estiver com o mesmo motorista, vai junto. Também reabre uma corrida encerrada. |
| POST | `/corridas/:id/assumir` | `{ motoristaId }` | Atribui a corrida a um motorista (e a outra viagem do passageiro no dia, se estiver disponível). Ele recebe push e confirma ao avisar no grupo. |
| POST | `/corridas/:id/bloquear-aceite` | — | Desfaz o aceite: a corrida volta a ficar disponível, o motorista é avisado no privado e não pode assumi-la de novo. |
| POST | `/corridas/:id/desfecho` | `{ desfecho: "ATENDIDA_CENTRAL" \| "NAO_ATENDIDA" }` | Encerra a corrida: atendida pela Central ou solicitação não atendida (passageiro desistiu). Sai do motorista, das disponíveis, do bloquinho e do relatório. Reabrir = `/liberar`. |
| GET | `/corridas/rotas-liberadas` | `?data=AAAA-MM-DD` | Rotas que algum motorista liberou no dia. |
| POST | `/corridas/rotas/liberar` | `{ rotaId, data, tipoTurno }` | Libera a rota inteira do dia, ida e volta: os pedidos atuais e os próximos ficam disponíveis. |
| POST | `/corridas/rotas/assumir` | `{ rotaId, data, tipoTurno, motoristaId }` | Atribui a rota liberada (ida e volta) a um motorista: os pedidos esperando passam para ele. |

## App dos motoristas

O app dos motoristas usa só `/app-motorista/*`, com o token de motorista. A regra principal: **Confirmar** existe só nas disponíveis (`corridas/assumir`, `rotas/assumir`) e tira a corrida dos outros motoristas; **Avisar no grupo** (`embarques`) é a confirmação para o passageiro.

| Método | Caminho | Corpo / parâmetros | O que faz |
| --- | --- | --- | --- |
| POST | `/app-motorista/login` | `{ telefone, senha }` | Entra com o WhatsApp e a senha definida pelo admin. Devolve `{ token, motorista }` (com `disponivel`). Aberto. |
| GET | `/app-motorista/eu` | — | Dados do motorista logado. |
| PUT | `/app-motorista/disponibilidade` | `{ disponivel: true \| false }` | Disponível recebe push de corridas; indisponível não recebe. |
| PUT | `/app-motorista/push-token` | `{ token }` (ou `null`) | Guarda o token do Expo Push do celular; `null` desliga o push ao sair. |
| GET | `/app-motorista/dia` | `?data=AAAA-MM-DD&turno=IDA\|VOLTA` | Meu dia pela escala: rotas da tarde do dia e da madrugada do dia seguinte, corridas avulsas e viagens. |
| GET | `/app-motorista/disponiveis` | `?data&turno` | Rotas liberadas e corridas disponíveis para ele. |
| POST | `/app-motorista/corridas/assumir` | `{ ids }` | **Confirmar** na tela Disponíveis: a corrida passa a ser dele e sai das disponíveis (a outra viagem do passageiro no dia vem junto, se estiver disponível). O primeiro que confirmar leva; quem liberou também pode reaver. |
| POST | `/app-motorista/rotas/assumir` | `{ rotaId, data, turno, escala }` | **Confirmar** uma rota liberada (ida e volta): os pedidos esperando e os próximos passam para ele. Também é o **Pegar a rota de volta** de quem liberou. |
| POST | `/app-motorista/embarques` | `{ embarques: [{ corridaId, horario }] }` | **Avisar no grupo**: confirma as corridas e o bot publica no grupo dos passageiros com os horários de embarque (obrigatórios na ida). |
| POST | `/app-motorista/corridas/avisar` | `{ ids, embarques? }` | Mesmo efeito do anterior, por ids. |
| POST | `/app-motorista/corridas/confirmar` | `{ ids }` | Confirma sem avisar ninguém. O app não usa mais. |
| POST | `/app-motorista/corridas/liberar` | `{ ids }` | Abre mão de passageiros (ida e volta do dia): ficam disponíveis para os outros. |
| POST | `/app-motorista/rotas/liberar` | `{ rotaId, data, turno, escala }` | Abre mão da rota toda no dia, ida e volta. |
| POST | `/app-motorista/corridas/separar` | `{ ids }` | Leva os passageiros para uma nova viagem (outro horário, bloquinho e valor próprios). |
| POST | `/app-motorista/corridas/mover` | `{ ids, viagemId }` | Junta passageiros numa viagem dele, até de rotas diferentes (máx. 4 endereços). |
| POST | `/app-motorista/corridas/juntar` | `{ ids }` | Devolve os passageiros para a viagem 1 da rota. |
| GET | `/app-motorista/bloquinho` | `?viagemId=` ou `?rotaId&data&turno&viagem` | Bloquinho de atendimento: quem pediu e quem não pediu. |
| PATCH | `/app-motorista/corridas/:id/comparecimento` | `{ compareceu: true \| false }` | Marca se o passageiro estava no local. |
| POST | `/app-motorista/bloquinho/enviar` | `{ viagemId }` ou `{ rotaId, data, turno, viagem }` | Manda o bloquinho no WhatsApp privado do motorista (até 2 vezes por viagem por dia). |
| GET | `/app-motorista/relatorio` | `?de=AAAA-MM-DD&ate=AAAA-MM-DD` | Viagens realizadas no período, com passageiros e valores. |
| PUT | `/app-motorista/viagens/:id/valor` | `{ valor }` (vazio apaga) | Registra o valor de uma viagem. |

Endpoints do app de gestão ligados aos motoristas:

| Método | Caminho | Acesso | O que faz |
| --- | --- | --- | --- |
| PUT | `/motoristas/:id/senha-app` | JWT + EDITAR | Define a senha do motorista no app: `{ senha }`. |
| GET | `/motoristas/:id/relatorio-corridas` | JWT + LISTAR | Relatório de viagens de um motorista: `?de&ate`. |

## Escalas e responsáveis

O Moove tem dois sistemas de escala (joinhas e rotativa), que o admin liga e desliga. O responsável do dia é quem recebe os pedidos de cada rota. Todos pedem acesso de Gestor.

| Método | Caminho | Corpo / parâmetros | O que faz |
| --- | --- | --- | --- |
| GET | `/sistemas-escala` | — | Mostra se a escala por joinhas e a rotativa estão ligadas. |
| PUT | `/sistemas-escala/:sistema` | `:sistema` = `joinha` ou `rotativa`; `{ ativo: true \| false }` | Liga ou desliga um sistema. |
| GET | `/escala-rotativa` | `?data=AAAA-MM-DD` | Escala rotativa do dia (tarde do dia e madrugada seguinte), com responsáveis e backups. Ajusta sozinha quando entra motorista novo. |
| POST | `/escala-rotativa/refazer` | `{ data }` | **Reatribuir rotas**: refaz a distribuição mantendo a ordem permanente. |
| GET | `/escala-rotativa/ordem` | — | Ordem permanente dos motoristas na rotativa. |
| PUT | `/escala-rotativa/ordem` | `{ data, motoristaIds: [..] }` | **Salvar permanente**: grava a nova ordem; o rodízio gira em cima dela todo dia. |
| POST | `/escala-rotativa/publicar` | `{ data, turno? }` | Publica no grupo: sem `turno`, a escala rotativa; `turno: "tarde"` ou `"madrugada"`, a lista geral das rotas daquele turno. |
| PATCH | `/motoristas/:id/backup-permanente` | `{ backupPermanente: true \| false }` | Deixa o motorista sempre como backup na rotativa. |
| GET | `/responsaveis` | `?data=AAAA-MM-DD` | Responsável de cada rota no dia (troca manual > rotativa > joinha). |
| PUT | `/responsaveis` | `{ data, rotaId, motoristaId, motivo? }` | Troca manual do responsável de uma rota no dia. |
| DELETE | `/responsaveis/:rotaId` | `?data=AAAA-MM-DD` | Desfaz a troca manual; volta a valer a escala. |
| POST | `/responsaveis/disparar-blocos` | `{ data?, tipo?: ROTA_TARDE \| ROTA_MADRUGADA }` | Envia ao privado de cada responsável o bloco atualizado da ida das rotas dele no dia (5 s entre envios). Devolve `{ enviados, semResponsavel }`. |
| GET | `/responsaveis/:rotaId/estado` | `?data=AAAA-MM-DD` | Estado da rota no dia: com quem está cada passageiro (responsável, atribuído avulso/compilado, assumido, disponível, encerrado, sem pedido) e os compilados nela. |
| POST | `/responsaveis/:rotaId/desfazer-atribuicoes` | `{ data?, passageiroIds? }` | Desfaz atribuições do admin (um passageiro ou todas da rota); a corrida volta para a rota do passageiro. Devolve o estado atualizado. |
| POST | `/responsaveis/:rotaId/tirar-passageiro` | `{ data?, passageiroId }` | Tira o passageiro do motorista; a corrida fica disponível (criada sem pedido é apagada). Devolve o estado atualizado. |
| GET | `/responsaveis/:rotaId/passageiros` | `?data=AAAA-MM-DD` | Passageiros da rota no dia: se pediram ida/volta e com qual motorista estão. |
| GET | `/responsaveis/:rotaId/bloco` | `?motoristaId=&data=` | Bloco da ida da rota do motorista (com compilados), para o admin escolher a posição. |
| POST | `/responsaveis/:rotaId/passageiros` | `{ data, passageiroIds, motoristaId, compilarNaRotaId?, ordem? }` | Destaca passageiros da rota e os entrega ao motorista: corrida avulsa ou compilada na rota dele na posição de `ordem`. Avisa o motorista no privado (5 s). |
| POST | `/atribuicao/gerar` | `{ turno }` (`ROTA_TARDE` ou `ROTA_MADRUGADA`) | Geração antiga de escala automática. |
| GET | `/atribuicao/dia/:turno` | — | Lista a escala gerada do dia por turno. |
| DELETE | `/atribuicao/:id` | — | Apaga uma atribuição. |

## WhatsApp e escala por joinhas

Endpoints que o app de gestão usa para comandar o bot e editar a escala por joinhas. Todos pedem acesso de Gestor e o bot conectado (503 se não estiver). O `whatsappId` é o motorista e o `listaId` é a lista de joinhas do dia.

| Método | Caminho | Corpo / parâmetros | O que faz |
| --- | --- | --- | --- |
| POST | `/whatsapp/status-cadastro` | `{ aberto }` | Liga ou desliga o auto-cadastro de passageiros (`@cadastrar`). |
| POST | `/whatsapp/gerar-escala` | `{ dataExecucao }` | Gera e publica a escala por joinhas da data. |
| POST | `/whatsapp/limpar-fila` | — | Zera a fila de joinhas do dia. |
| POST | `/whatsapp/enviar-lista-motoristas` | — | Publica a lista de motoristas no grupo (como `@motoristas`). |
| POST | `/whatsapp/configurar-dia` | `{ data, tipo }` | Marca o dia como feriado ou dia livre. |
| POST | `/whatsapp/comunicado` | `{ mensagem }` | Publica um comunicado livre no grupo. |
| GET | `/whatsapp/escala` | `?data=AAAA-MM-DD` | Escala detalhada do dia: plantão, rotas, apoio e backup. |
| GET | `/whatsapp/escala/:dia` | `:dia` = dia do mês | Mesma escala, pelo dia do mês (vira o mês anterior se o dia ainda não chegou). |
| GET | `/whatsapp/escala/madrugada/:dia` | `:dia` = dia do mês | Texto pronto da escala da madrugada. |
| GET | `/whatsapp/rotas-tarde` | `?data` | Rotas da tarde com o motorista de cada uma e as regras do apoio. |
| GET | `/whatsapp/rotas-madrugada` | `?data` | Rotas da madrugada com o motorista de cada uma. |
| GET | `/whatsapp/motoristas/buscar-por-nome` | `?nome=` | Autocompletar: motoristas ativos pelo nome. |
| POST | `/whatsapp/escala/redistribuir` | `?data` | Redistribui a escala do dia pelo padrão original. |
| POST | `/whatsapp/escala/refazer` | `{ dia, enviarWhats }` | Refaz a atribuição das rotas; com `enviarWhats` publica no grupo. |
| POST | `/whatsapp/escala/inserir` | `{ whatsappId, listaId, posicaoAlvo }` | Coloca um motorista na fila numa posição (botão +). |
| POST | `/whatsapp/escala/mover` | `{ whatsappId, listaId, novaPosicaoAlvo }` | Move o motorista na fila (setas ▲ ▼). |
| POST | `/whatsapp/escala/remover` | `{ whatsappId, listaId }` | Tira o motorista da fila (lixeira). |
| POST | `/whatsapp/escala/apoio-manual` | `{ whatsappId, listaId }` | Fixa o motorista no apoio. |
| POST | `/whatsapp/escala/apoio-desfixar` | `{ whatsappId, listaId }` | Solta o motorista fixado e refaz a escala do dia. |
| POST | `/whatsapp/escala/rota-apoio-manual` | `{ whatsappId, listaId, rotaId }` | Liga o motorista direto na rota do apoio (tarde). |
| POST | `/whatsapp/escala/rota-manual` | `{ whatsappId, listaId, rotaId }` | Liga o motorista direto numa rota (tarde ou madrugada). |

## Serviço de auditoria

Microsserviço separado que grava os eventos `moove.*` publicados no Redis (corrida solicitada, confirmada, assumida…). O nginx encaminha `/auditoria/*` para ele. A API de negócio pede o mesmo JWT do app de gestão.

| Método | Caminho | Acesso | O que faz |
| --- | --- | --- | --- |
| GET | `/auditoria/health` | Aberto | O serviço está de pé. |
| GET | `/auditoria/health/ready` | Aberto | Verifica o banco da auditoria e o Redis; mostra quantos eventos estão na fila de erro (DLQ). |
| GET | `/auditoria/metrics` | Restrito no nginx | Métricas Prometheus da auditoria. |
| GET | `/auditoria/eventos` | JWT | Lista os eventos: `?tipo=&de=&ate=&pagina=1&tamanho=20`. |
| GET | `/auditoria/eventos/:id` | JWT | Mostra um evento com o conteúdo completo. |
| GET | `/auditoria/resumo` | JWT | Totais por tipo de evento nos últimos dias: `?dias=`. |
| POST | `/auditoria/dlq/reprocessar` | JWT | Tenta gravar de novo os eventos que falharam (DLQ). |

## Segurança das rotas

Toda rota exige token, menos a saúde e os três logins (`/login`, `/administrador/login`, `/app-motorista/login`). O teste `RotasProtegidas.test.ts` falha se alguém criar uma rota aberta fora dessa lista.

| Correção | Endpoints | Como ficou |
| --- | --- | --- |
| Administradores protegidos | `/administradores`, `/administrador`, `/administrador/:id` | JWT: ver com LISTAR_ADMIN, cadastrar com CRIAR_USUARIO, editar com EDITAR, apagar com DELETAR |
| Usuários e empresas protegidos | `GET /usuarios`, `GET /usuario/:id`, `GET /empresas`, `/empresa/completa/:id`, `/empresa/logo/:id` | JWT: `/usuarios` com LISTAR_ADMIN; os demais com LISTAR |
| WhatsApp e atribuição com login de gestor | `/whatsapp/*` (21) e `/atribuicao/*` (3) | JWT com GERENCIAR_ESCALA (SCRUM-42) |
| Caminho do bairro corrigido | `DELETE /delete/:id` | Agora `DELETE /bairro/:id` |
| Exclusão de cidade corrigida | `DELETE /cidade` | Agora `DELETE /cidade/:id` (antes o id nunca chegava) |
| Rota duplicada removida | `POST /whatsapp/escala/rota-manual` | Ficou só a versão que já respondia; a segunda (com a trava de plantonistas) nunca rodava e saiu do código |

O `GET /metrics` do backend é aberto no código, mas o nginx só o libera para a rede interna, como faz com o da auditoria.

Em aberto: a tela Controle do bot do app de gestão chama `GET /whatsapp/escala/tarde/:dia`, que não existe no backend (responde 404).
