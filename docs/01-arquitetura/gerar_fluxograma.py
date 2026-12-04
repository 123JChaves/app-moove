from xml.sax.saxutils import escape

W, H = 1820, 1070
out = []
add = out.append

FEITO = dict(fill="#E8F5E9", stroke="#2E7D32", text="#1B3A1D", dash="")
PARCIAL = dict(fill="#FFF8E1", stroke="#F9A825", text="#4E3B00", dash="")
PLAN = dict(fill="#F5F5F5", stroke="#9E9E9E", text="#555555", dash="7 5")

C = {1: 170, 2: 470, 3: 780, 4: 1090}
BW, BH = 250, 70


def box(cx, y, linhas, st, w=BW, h=BH, cil=False):
    x = cx - w / 2
    d = f' stroke-dasharray="{st["dash"]}"' if st["dash"] else ""
    if cil:
        ry = 9
        add(f'<path d="M{x},{y+ry} v{h-2*ry} a{w/2},{ry} 0 0 0 {w},0 v{-(h-2*ry)} a{w/2},{ry} 0 0 0 {-w},0 z" fill="{st["fill"]}" stroke="{st["stroke"]}" stroke-width="2"{d}/>')
        add(f'<path d="M{x},{y+ry} a{w/2},{ry} 0 0 0 {w},0" fill="none" stroke="{st["stroke"]}" stroke-width="2"{d}/>')
    else:
        add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{st["fill"]}" stroke="{st["stroke"]}" stroke-width="2"{d}/>')
    n = len(linhas)
    base = y + h / 2 - (n - 1) * 9 + 5 + (4 if cil else 0)
    for i, t in enumerate(linhas):
        peso = "700" if i == 0 else "400"
        tam = 15 if i == 0 else 12.5
        add(f'<text x="{cx}" y="{base + i*18}" text-anchor="middle" font-size="{tam}" font-weight="{peso}" fill="{st["text"]}">{escape(t)}</text>')


def seta(pts, rot=None, plan=False, rx=None, ry=None, anc="middle"):
    d = "M" + " L".join(f"{a},{b}" for a, b in pts)
    cor = "#9E9E9E" if plan else "#424242"
    dash = ' stroke-dasharray="6 5"' if plan else ""
    mk = "url(#pp)" if plan else "url(#p)"
    add(f'<path d="{d}" fill="none" stroke="{cor}" stroke-width="1.8"{dash} marker-end="{mk}"/>')
    if rot:
        if rx is None:
            (x1, y1), (x2, y2) = pts[0], pts[1]
            rx, ry = (x1 + x2) / 2, (y1 + y2) / 2
        linhas = rot.split("\n")
        for i, t in enumerate(linhas):
            yy = ry + i * 15
            add(f'<text x="{rx}" y="{yy}" text-anchor="{anc}" font-size="12" fill="{"#777" if plan else "#222"}" stroke="#fff" stroke-width="4" paint-order="stroke">{escape(t)}</text>')


def grupo(x, y, w, h, titulo):
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="#FFFFFF" stroke="#C7C7C7" stroke-width="1.5"/>')
    add(f'<text x="{x+14}" y="{y+22}" font-size="13" font-weight="700" fill="#616161">{escape(titulo)}</text>')


add(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans, Arial, sans-serif">')
add('<defs><marker id="p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#424242"/></marker>'
    '<marker id="pp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#9E9E9E"/></marker></defs>')
add(f'<rect width="{W}" height="{H}" fill="#FFFFFF"/>')
add('<text x="40" y="44" font-size="26" font-weight="700" fill="#111">Moove — fluxograma do sistema</text>')
add('<text x="40" y="68" font-size="14" fill="#666">Arquitetura e fluxos principais · situação em 04/12/2026 (Sprint 6 · v1.2.0 em andamento)</text>')

# ---------------- grupos ----------------
grupo(30, 90, 1250, 120, "QUEM USA O SISTEMA")
grupo(630, 230, 650, 110, "BORDA (rede)")
grupo(30, 360, 1250, 200, "BACK-END MOOVE  ·  Node.js + Express + TypeORM")
grupo(30, 580, 1250, 130, "DADOS E MENSAGERIA")
grupo(30, 730, 1250, 130, "MICROSSERVIÇOS")

# ---------------- nós ----------------
Y1, Y2, Y3, Y4, Y5 = 120, 258, 420, 615, 765
box(C[1], Y1, ["Motoristas", "grupo do WhatsApp"], FEITO)
box(C[2], Y1, ["Passageiros", "@solicitação ida/volta no grupo"], FEITO)
box(C[3], Y1, ["Administrador", "App de gestão (Expo)"], FEITO)
box(C[4], Y1, ["App do motorista", "confirma · libera · push com som"], FEITO)

box(C[3], Y2, ["ngrok", "URL pública da API"], FEITO, w=220)
box(C[4], Y2, ["Nginx :8080", "proxy · rate limit · X-Request-Id"], FEITO)

box(C[1], Y3, ["Bot WhatsApp", "Baileys · comandos @ · reações"], FEITO)
box(C[2], Y3, ["Crons", "joinha 20:25 · rotativa 09/10/16h"], FEITO)
box(C[3], Y3, ["API REST", "login JWT · RBAC · cadastros"], FEITO)
box(C[4], Y3, ["Corridas e split", "ida/volta · listas · bloquinho"], FEITO)

box(C[1], Y4, ["MySQL", "whatsapp_bot"], FEITO, cil=True)
box(C[2], Y4, ["Redis · cache-aside", "TTL + invalidação"], FEITO, cil=True)
box(C[3], Y4, ["Redis Pub/Sub", "canais moove.*"], FEITO)
box(C[4], Y4, ["Redis Streams", "entrega garantida (ACK)"], PLAN)

box(C[2], Y5, ["MySQL", "moove_auditoria"], FEITO, cil=True)
box(C[3], Y5, ["Auditoria :8090", "idempotente · DLQ · JWT"], FEITO)
box(C[4], Y5, ["Notificações push", "hoje no back-end (Expo Push)"], PARCIAL)

B = BH  # altura
# ---------------- setas ----------------
seta([(C[1], Y1 + B), (C[1], Y3)], "1 · reage (joinha)\nna mensagem do dia", rx=C[1] + 8, ry=Y1 + B + 95, anc="start")
seta([(C[2] - 60, Y1 + B), (C[1] + 60, Y3)], "@solicitacao", rx=C[2] - 95, ry=Y1 + B + 140)
seta([(C[3], Y1 + B), (C[3], Y2)], "HTTPS", rx=C[3] + 8, ry=Y1 + B + 30, anc="start")
seta([(C[3] + 110, Y2 + B / 2), (C[4] - BW / 2, Y2 + B / 2)])
seta([(C[4], Y1 + B), (C[4], Y2)], "HTTPS /app-motorista", rx=C[4] + 8, ry=Y1 + B + 30, anc="start")
seta([(C[4] - 40, Y2 + B), (C[3] + 40, Y3)], "/ (API)", rx=C[4] - 160, ry=Y2 + B + 30)
seta([(C[2] - BW / 2, Y3 + B / 2), (C[1] + BW / 2, Y3 + B / 2)], "4 · publica", rx=(C[1] + C[2]) / 2, ry=Y3 + B / 2 - 14)
seta([(C[1] + 30, Y3 + B + 0), (C[1] + 30, Y3 + B + 50), (C[4] - 60, Y3 + B + 50), (C[4] - 60, Y3 + B)],
     "pedido no grupo · avisos (fila 20 s)", rx=C[3] - 20, ry=Y3 + B + 45)

seta([(C[1] - 30, Y3 + B), (C[1] - 30, Y4)], "2 · fila", rx=C[1] - 38, ry=Y3 + B + 30, anc="end")
seta([(C[2] - 70, Y3 + B), (C[1] + 70, Y4)], "3 · escala", rx=C[2] - 150, ry=Y4 - 45)
seta([(C[3] - 30, Y3 + B), (C[2] + 50, Y4)], "leitura", rx=C[3] - 150, ry=Y4 - 45)
seta([(C[2] - BW / 2, Y4 + B / 2), (C[1] + BW / 2, Y4 + B / 2)], "cache miss", rx=(C[1] + C[2]) / 2, ry=Y4 + B / 2 - 8)
seta([(C[3] + 30, Y3 + B), (C[3] + 30, Y4)], "5 · evento", rx=C[3] + 38, ry=Y3 + B + 30, anc="start")
seta([(C[3] - BW / 2, Y4 + B / 2), (C[2] + BW / 2, Y4 + B / 2)], "invalida", rx=(C[2] + C[3]) / 2, ry=Y4 + B / 2 - 8)
seta([(C[4], Y3 + B + 0), (C[4], Y4)], "", plan=True)

seta([(C[3], Y4 + B), (C[3], Y5)], "6 · PSUBSCRIBE", rx=C[3] + 8, ry=Y4 + B + 30, anc="start")
seta([(C[3] - BW / 2, Y5 + B / 2), (C[2] + BW / 2, Y5 + B / 2)], "grava", rx=(C[2] + C[3]) / 2, ry=Y5 + B / 2 - 8)
seta([(C[4], Y4 + B), (C[4], Y5)], "", plan=True)
seta([(C[4] - BW / 2 + 10, Y4 + B), (C[3] + 60, Y5)], "", plan=True)
# Nginx -> Auditoria (por baixo)
seta([(C[4] + BW / 2, Y2 + B / 2 + 12), (1250, Y2 + B / 2 + 12), (1250, 900), (C[3] + 40, 900), (C[3] + 40, Y5 + B)],
     "/auditoria/*  (tela Auditoria no app)", rx=1000, ry=916)
# Notificações -> App do motorista (lateral)
seta([(C[4] + BW / 2, Y5 + B / 2), (1265, Y5 + B / 2), (1265, Y1 + B / 2), (C[4] + BW / 2, Y1 + B / 2)],
     "push", rx=1258, ry=Y5 - 10, anc="end")

# ---------------- legenda ----------------
ly = 950
add(f'<text x="40" y="{ly}" font-size="13" font-weight="700" fill="#616161">LEGENDA</text>')
def leg(x, st, t):
    d = f' stroke-dasharray="{st["dash"]}"' if st["dash"] else ""
    add(f'<rect x="{x}" y="{ly+14}" width="34" height="22" rx="5" fill="{st["fill"]}" stroke="{st["stroke"]}" stroke-width="2"{d}/>')
    add(f'<text x="{x+44}" y="{ly+30}" font-size="13" fill="#333">{escape(t)}</text>')
leg(40, FEITO, "Concluído (até 04/12/2026)")
leg(420, PARCIAL, "Parcial (push sai do back-end)")
leg(720, PLAN, "Planejado — fase final (v1.2 → v2.0, até 30/04/2027)")
add(f'<text x="40" y="{ly+68}" font-size="12" fill="#777">Setas contínuas: fluxo em produção · setas tracejadas: fluxo planejado. Números 1–6 = fluxo diário da escala (ao lado).</text>')
add(f'<text x="40" y="{ly+88}" font-size="12" fill="#777">Infra: Docker Compose (db, redis, backend, db-auditoria, auditoria, nginx, frontend, motorista_app) · CI/CD GitHub Actions · Jira SCRUM (76 itens, 7 releases).</text>')

# ---------------- painel lateral: fluxogramas ----------------
def painel(x, y, titulo, passos, st, plan):
    w = 470
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{58 + len(passos)*62}" rx="12" fill="#FFFFFF" stroke="#C7C7C7" stroke-width="1.5"/>')
    add(f'<text x="{x+16}" y="{y+28}" font-size="15" font-weight="700" fill="#111">{escape(titulo)}</text>')
    yy = y + 44
    for i, (a, b) in enumerate(passos):
        d = f' stroke-dasharray="{st["dash"]}"' if st["dash"] else ""
        add(f'<rect x="{x+16}" y="{yy}" width="{w-32}" height="46" rx="8" fill="{st["fill"]}" stroke="{st["stroke"]}" stroke-width="1.8"{d}/>')
        add(f'<circle cx="{x+40}" cy="{yy+23}" r="13" fill="{st["stroke"]}"/>')
        add(f'<text x="{x+40}" y="{yy+28}" text-anchor="middle" font-size="13" font-weight="700" fill="#FFF">{i+1}</text>')
        add(f'<text x="{x+64}" y="{yy+20}" font-size="13.5" font-weight="700" fill="{st["text"]}">{escape(a)}</text>')
        add(f'<text x="{x+64}" y="{yy+37}" font-size="12" fill="{st["text"]}">{escape(b)}</text>')
        if i < len(passos) - 1:
            seta([(x + w / 2, yy + 46), (x + w / 2, yy + 62)], plan=plan)
        yy += 62

PX = 1315
painel(PX, 90, "Fluxo diário da escala  —  CONCLUÍDO", [
    ("Mensagem do dia no grupo", "o bot publica a lista do dia no WhatsApp"),
    ("Motoristas reagem com 👍", "entram na fila pela ordem da reação"),
    ("20:25 — cron gera a escala", "plantão · rota · apoio · backup (meta do dia)"),
    ("Bot publica a escala no grupo", "admin ajusta fila e rotas pelo app"),
    ("Evento moove.escala.gerada", "publicado no Redis Pub/Sub"),
    ("Auditoria registra o evento", "consulta na tela Auditoria do app"),
], FEITO, False)
painel(PX, 560, "Solicitação de corrida  —  CONCLUÍDO (v1.2)", [
    ("Passageiro pede ida ou volta", "@solicitação ida 25 04h00 no grupo"),
    ("Bot registra e responde", "fila de 20 s · evento moove.solicitacao.criada"),
    ("Motorista é avisado", "push com som no app + privado"),
    ("Motorista confirma, libera ou assume", "corrida ou rota toda · admin bloqueia aceite"),
    ("Avisa no grupo · embarques · bloquinho", "confirmação e horários para os passageiros"),
    ("Listas gerais 10h00 / 16h00", "ida e volta · ✅ quem pediu · admin republica"),
], FEITO, False)

add('</svg>')
open('fluxograma-sistema.svg', 'w', encoding='utf-8').write("\n".join(out))
