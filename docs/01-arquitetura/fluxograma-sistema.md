# Fluxograma do sistema

Visão única da arquitetura e dos dois fluxos de negócio, marcando o que já está **concluído** (verde), **parcial** (amarelo) e **planejado** para a fase final até 30/04/2027 (cinza tracejado).

![Fluxograma do sistema Moove](fluxograma-sistema.png)

- Versão vetorial (para zoom/impressão): [fluxograma-sistema.svg](fluxograma-sistema.svg)
- Fonte: [gerar_fluxograma.py](gerar_fluxograma.py) — `python gerar_fluxograma.py` regenera o SVG.

## Fluxo diário da escala (concluído — joinhas; a rotativa publica às 09h00)

1. O bot publica a mensagem do dia no grupo do WhatsApp.
2. Os motoristas reagem com 👍 e entram na fila pela ordem da reação.
3. Às 20:25 o cron gera a escala (plantão, rota, apoio e backup).
4. O bot publica a escala no grupo; o administrador ajusta fila e rotas pelo app.
5. O evento `moove.escala.gerada` é publicado no Redis Pub/Sub.
6. O microsserviço de auditoria registra o evento, consultável na tela **Auditoria** do app.

## Solicitação de corrida (concluído — v1.2)

1. O passageiro pede ida ou volta no grupo (`@solicitação ida 25 04h00`); a rota é a do cadastro dele.
2. O bot registra, responde pela fila de 20 s e publica `moove.solicitacao.criada`.
3. O motorista responsável recebe push com som no app e aviso no privado.
4. No app ele confirma, libera (corrida ou rota toda) ou assume corridas disponíveis; o admin pode bloquear o aceite.
5. Ele avisa as confirmações no grupo, informa os embarques (ida) e pode mandar o bloquinho no privado (2 por dia).
6. Às 10h00 (tarde) e 16h00 (madrugada) o bot publica as listas gerais de ida e volta com ✅ para quem pediu.

Planejado para a fase final: microsserviço de notificações e Redis Streams (entrega garantida).

Detalhes em [C4 – Containers](c4-nivel2-containers.md), [mensageria](../06-backend-avancado/mensageria-pubsub.md) e no [backlog](../07-gestao/product-backlog.md).
