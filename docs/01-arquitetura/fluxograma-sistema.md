# Fluxograma do sistema

Visão única da arquitetura e dos dois fluxos de negócio, marcando o que já está **concluído** (verde), **parcial** (amarelo) e **planejado** para a fase final até 30/04/2027 (cinza tracejado).

![Fluxograma do sistema Moove](fluxograma-sistema.png)

- Versão vetorial (para zoom/impressão): [fluxograma-sistema.svg](fluxograma-sistema.svg)
- Fonte: [gerar_fluxograma.py](gerar_fluxograma.py) — `python gerar_fluxograma.py` regenera o SVG.

## Fluxo diário da escala (concluído)

1. O bot publica a mensagem do dia no grupo do WhatsApp.
2. Os motoristas reagem com 👍 e entram na fila pela ordem da reação.
3. Às 20:25 o cron gera a escala (plantão, rota, apoio e backup).
4. O bot publica a escala no grupo; o administrador ajusta fila e rotas pelo app.
5. O evento `moove.escala.gerada` é publicado no Redis Pub/Sub.
6. O microsserviço de auditoria registra o evento, consultável na tela **Auditoria** do app.

## Solicitação de corrida (planejado — v2.0)

1. O passageiro pede ida ou volta no privado do WhatsApp.
2. O bot valida o prazo e registra a solicitação.
3. O evento `moove.solicitacao.criada` vai para o Redis Streams (entrega garantida).
4. O microsserviço de notificações envia push para o app do motorista.
5. O motorista responde no app (aceito, a caminho, cheguei, não posso).
6. O bot repassa a resposta ao passageiro no WhatsApp.

Detalhes em [C4 – Containers](c4-nivel2-containers.md), [mensageria](../06-backend-avancado/mensageria-pubsub.md) e no [backlog](../07-gestao/product-backlog.md).
