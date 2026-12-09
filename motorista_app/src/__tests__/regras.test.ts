import { corridasParaAvisar, horariosIncompletos, marcarTodos, naoAvisadas, numerosDasViagens, selosDaCorrida, todasAsCorridas } from '../regras';
import { Corrida, MeuDia, MinhaRota } from '../tipos';

const corrida = (id: number, extra: Partial<Corrida> = {}): Corrida => ({
  id, dataViagem: '2026-12-10', tipoTurno: 'IDA', horarioDesejado: null, horarioEmbarque: null, situacao: 'NORMAL',
  confirmada: false, avisada: false, naoCompareceu: false, viagem: null,
  passageiro: { id: id * 10, nome: `P${id}`, endereco: null },
  rota: { id: 1, ordem: 'ROTA 1', nome: 'R', tipo: 'ROTA_MADRUGADA' }, motorista: { id: 9, nome: 'M' },
  ...extra,
});
const rota = (corridas: Corrida[]): MinhaRota => ({
  rota: { id: 1, ordem: 'ROTA 1', nome: 'R', horario: '04h00', tipo: 'ROTA_MADRUGADA' }, dataViagem: '2026-12-10', situacao: 'RESPONSAVEL', corridas,
});
const dia = (rotas: MinhaRota[], avulsas: Corrida[]): MeuDia => ({
  data: '2026-12-09', execucaoTarde: '2026-12-09', execucaoMadrugada: '2026-12-10', tipoTurno: 'IDA', rotas, avulsas, viagens: [],
});

describe('Meu dia', () => {
  const d = dia([rota([corrida(1), corrida(2, { avisada: true }), corrida(3, { compiladaNaRotaId: 1, rota: { id: 7, ordem: 'ROTA 7 ', nome: 'X', tipo: 'ROTA_MADRUGADA' } })])], [corrida(4, { criadaPeloAdmin: true })]);
  it('junta as corridas das rotas (com compilados) e as avulsas', () => {
    expect(todasAsCorridas(d).map(c => c.id)).toEqual([1, 2, 3, 4]);
    expect(todasAsCorridas(null)).toEqual([]);
  });
  it('faltam avisar: todos menos os já avisados', () => {
    expect(naoAvisadas(d).map(c => c.id)).toEqual([1, 3, 4]);
  });
  it('avisar no grupo: os marcados ou todos que faltam', () => {
    expect(corridasParaAvisar(d, [2, 4]).map(c => c.id)).toEqual([2, 4]);
    expect(corridasParaAvisar(d).map(c => c.id)).toEqual([1, 3, 4]);
  });
  it('selos do compilado e da corrida sem pedido', () => {
    expect(selosDaCorrida(d.rotas[0].corridas[2])).toEqual(['Compilada · ROTA 7']);
    expect(selosDaCorrida(d.avulsas[0])).toEqual(['Sem pedido · atribuída pelo admin']);
    expect(selosDaCorrida(corrida(9))).toEqual([]);
  });
  it('números das viagens da rota dividida, em ordem e sem repetir', () => {
    const r = rota([corrida(1, { viagem: { id: 5, numero: 2 } }), corrida(2, { viagem: { id: 4, numero: 1 } }), corrida(3, { viagem: { id: 5, numero: 2 } }), corrida(4)]);
    expect(numerosDasViagens(r)).toEqual([1, 2]);
  });
  it('marcar todos / desmarcar todos', () => {
    const corridas = [corrida(1), corrida(2)];
    const marcadas = marcarTodos(new Set([1]), corridas);
    expect([...marcadas].sort()).toEqual([1, 2]);
    expect([...marcarTodos(marcadas, corridas)]).toEqual([]);
    expect([...marcarTodos(new Set([7]), [])]).toEqual([7]);
  });
});

describe('Avisar no grupo: horários de embarque', () => {
  const corridas = [corrida(1), corrida(2), corrida(3)];
  it('na ida todos precisam do horário completo', () => {
    expect(horariosIncompletos(corridas, { 1: '03h50', 2: '03h5' }, true).map(c => c.id)).toEqual([2, 3]);
    expect(horariosIncompletos(corridas, { 1: '03h50', 2: '04h00', 3: '04h10' }, true)).toEqual([]);
  });
  it('na volta é opcional, mas quem começou precisa completar', () => {
    expect(horariosIncompletos(corridas, { 1: '', 2: '18h3' }, false).map(c => c.id)).toEqual([2]);
    expect(horariosIncompletos(corridas, {}, false)).toEqual([]);
  });
});
