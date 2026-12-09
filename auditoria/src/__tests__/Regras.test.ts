import { randomUUID } from "crypto";
import jwt from "jsonwebtoken";
import { ApiErro, NaoAutorizadoErro, NaoEncontradoErro, RequisicaoInvalidaErro } from "../erros/ApiErro";
import { comRetry, comTimeout, TimeoutErro } from "../infra/resiliencia";
import { incrementar, obterContador, observarLatencia, renderizarPrometheus, zerarMetricas } from "../infra/metricas";
import { criarAutenticacao } from "../middlewares/autenticacao";
import { tratarErros } from "../middlewares/erros";
import { AuditoriaService } from "../servicos/AuditoriaService";
import { envelope, RepositorioEmMemoria } from "./dubles";

describe("Erros da API", () => {
    it("cada erro carrega o status HTTP e continua sendo ApiErro", () => {
        expect(new RequisicaoInvalidaErro("x").status).toBe(400);
        expect(new NaoAutorizadoErro().status).toBe(401);
        expect(new NaoEncontradoErro("x").status).toBe(404);
        expect(new NaoEncontradoErro("x")).toBeInstanceOf(ApiErro);
        expect(new NaoAutorizadoErro().message).toMatch(/token/i);
    });
});

describe("Validação do envelope (anti-corrupção)", () => {
    const service = new AuditoriaService(new RepositorioEmMemoria());
    it("aceita o envelope válido e corta a origem em 120 caracteres", () => {
        const e = service.validarEnvelope({ ...envelope(), origem: "x".repeat(200), dados: undefined });
        expect(e.origem).toHaveLength(120);
        expect(e.dados).toBeNull();
    });
    it.each([
        ["nulo", null],
        ["sem id", { ...envelope(), id: "123" }],
        ["tipo fora do padrão", { ...envelope(), tipo: "rota.alterada" }],
        ["data inválida", { ...envelope(), ocorridoEm: "ontem" }],
        ["sem origem", { ...envelope(), origem: "" }],
    ])("recusa envelope %s", (_nome, bruto) => {
        expect(() => service.validarEnvelope(bruto)).toThrow(RequisicaoInvalidaErro);
    });
});

describe("Filtro da consulta", () => {
    const service = new AuditoriaService(new RepositorioEmMemoria());
    it("valores padrão: página 1, tamanho 20", () => {
        expect(service.montarFiltro({})).toEqual({ tipo: undefined, de: undefined, ate: undefined, pagina: 1, tamanho: 20 });
    });
    it("lê tipo e intervalo de datas", () => {
        const f = service.montarFiltro({ tipo: "moove.corrida.assumida", de: "2026-12-01", ate: "2026-12-09", pagina: "2", tamanho: "50" });
        expect(f.tipo).toBe("moove.corrida.assumida");
        expect(f.pagina).toBe(2);
        expect(f.de!.toISOString().slice(0, 10)).toBe("2026-12-01");
    });
    it.each([
        [{ pagina: "0" }], [{ pagina: "1.5" }], [{ tamanho: "101" }], [{ tamanho: "0" }],
        [{ de: "abc" }], [{ de: "2026-12-09", ate: "2026-12-01" }], [{ tipo: "qualquer" }],
    ])("recusa %j", (q) => {
        expect(() => service.montarFiltro(q)).toThrow(RequisicaoInvalidaErro);
    });
});

describe("Regras do serviço", () => {
    it("o mesmo evento não é gravado duas vezes (idempotência)", async () => {
        const service = new AuditoriaService(new RepositorioEmMemoria());
        const e = envelope();
        expect(await service.registrar(e)).toBe("registrado");
        expect(await service.registrar(e)).toBe("duplicado");
    });
    it("buscar: id inválido → 400; inexistente → 404; existente → evento", async () => {
        const service = new AuditoriaService(new RepositorioEmMemoria());
        await expect(service.buscar("abc")).rejects.toBeInstanceOf(RequisicaoInvalidaErro);
        await expect(service.buscar(randomUUID())).rejects.toBeInstanceOf(NaoEncontradoErro);
        const e = envelope("moove.passageiros.atribuidos");
        await service.registrar(e);
        expect((await service.buscar(e.id)).tipo).toBe("moove.passageiros.atribuidos");
    });
    it("resumo recusa dias inválidos", () => {
        const service = new AuditoriaService(new RepositorioEmMemoria());
        expect(() => service.resumo(0)).toThrow(RequisicaoInvalidaErro);
        expect(() => service.resumo(1.5)).toThrow(RequisicaoInvalidaErro);
    });
    it("retenção apaga só o que é mais antigo que o prazo", async () => {
        const repo = new RepositorioEmMemoria();
        const service = new AuditoriaService(repo);
        await service.registrar(envelope("moove.rota.alterada", { ocorridoEm: new Date(Date.now() - 40 * 86_400_000).toISOString() }));
        await service.registrar(envelope("moove.rota.alterada"));
        expect(await service.aplicarRetencao(30)).toBe(1);
        expect(repo.eventos.size).toBe(1);
    });
    it("lista paginada, mais recente primeiro", async () => {
        const service = new AuditoriaService(new RepositorioEmMemoria());
        for (let i = 0; i < 5; i++) await service.registrar(envelope("moove.rota.alterada", { ocorridoEm: new Date(2026, 11, i + 1).toISOString() }));
        const pagina = await service.listar({ pagina: 2, tamanho: 2 });
        expect(pagina.total).toBe(5);
        expect(pagina.itens.map(e => e.ocorridoEm.getDate())).toEqual([3, 2]);
    });
});

describe("Resiliência", () => {
    it("timeout estoura com TimeoutErro; promessa rápida passa", async () => {
        await expect(comTimeout(new Promise(r => setTimeout(r, 200)), 20, "lenta")).rejects.toBeInstanceOf(TimeoutErro);
        await expect(comTimeout(Promise.resolve(7), 50, "rápida")).resolves.toBe(7);
    });
    it("retry tenta de novo até dar certo", async () => {
        let chamadas = 0;
        const r = await comRetry(async () => { if (++chamadas < 3) throw new Error("falha"); return "ok"; }, { operacao: "t", atrasoInicialMs: 1 });
        expect(r).toBe("ok");
        expect(chamadas).toBe(3);
    });
    it("retry desiste no erro que não deve ser retentado", async () => {
        let chamadas = 0;
        await expect(comRetry(async () => { chamadas++; throw new Error("permanente"); }, { operacao: "t", atrasoInicialMs: 1, deveRetentar: () => false })).rejects.toThrow("permanente");
        expect(chamadas).toBe(1);
    });
});

describe("Métricas Prometheus", () => {
    beforeEach(() => zerarMetricas());
    it("contadores com rótulos e histograma de latência", () => {
        incrementar("eventos_total", { tipo: "moove.x" });
        incrementar("eventos_total", { tipo: "moove.x" }, 2);
        expect(obterContador("eventos_total", { tipo: "moove.x" })).toBe(3);
        observarLatencia({ metodo: "GET", rota: "/a" }, 30);
        const texto = renderizarPrometheus();
        expect(texto).toContain('eventos_total{tipo="moove.x"} 3');
        expect(texto).toContain('auditoria_http_duracao_ms_bucket{metodo="GET",rota="/a",le="50"} 1');
        expect(texto).toContain('auditoria_http_duracao_ms_bucket{metodo="GET",rota="/a",le="10"} 0');
        expect(texto).toContain("auditoria_up 1");
    });
});

describe("Middlewares", () => {
    const SEGREDO = "s";
    const executar = (cabecalho?: string, obrigatorio = true) => {
        const res: any = { locals: {} };
        let erro: unknown = "nao-chamado";
        criarAutenticacao(SEGREDO, obrigatorio)({ headers: cabecalho ? { authorization: cabecalho } : {} } as any, res, (e?: unknown) => { erro = e; });
        return { erro, res };
    };
    it("autenticação: token válido guarda o usuário; ausente ou inválido → 401", () => {
        const ok = executar(`Bearer ${jwt.sign({ id: 3, email: "a@b.c" }, SEGREDO)}`);
        expect(ok.erro).toBeUndefined();
        expect(ok.res.locals.usuario).toEqual({ id: 3, email: "a@b.c" });
        expect(executar().erro).toBeInstanceOf(NaoAutorizadoErro);
        expect(executar("Basic x").erro).toBeInstanceOf(NaoAutorizadoErro);
        expect(executar(`Bearer ${jwt.sign({ id: 3 }, "outro")}`).erro).toBeInstanceOf(NaoAutorizadoErro);
        expect(executar(undefined, false).erro).toBeUndefined();
    });
    it("erros: ApiErro usa o próprio status; o resto vira 500 sem detalhes", () => {
        const resposta = () => { const r: any = { locals: { idRequisicao: "r1" } }; r.status = (s: number) => { r.codigo = s; return r; }; r.json = (b: unknown) => { r.corpo = b; return r; }; return r; };
        const a = resposta();
        tratarErros(new NaoEncontradoErro("sumiu"), { originalUrl: "/x" } as any, a, () => undefined);
        expect([a.codigo, a.corpo]).toEqual([404, { message: "sumiu", idRequisicao: "r1" }]);
        const b = resposta();
        tratarErros(new Error("senha do banco"), { originalUrl: "/x" } as any, b, () => undefined);
        expect(b.codigo).toBe(500);
        expect(JSON.stringify(b.corpo)).not.toContain("senha");
    });
});
