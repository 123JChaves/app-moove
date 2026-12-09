import { Corrida, MeuDia, MinhaRota } from './tipos';
import { horarioCompleto } from './datas';

/**
 * Regras das telas Meu dia e Avisar no grupo (horários de embarque). Puro, para os testes.
 */

/** Todas as corridas do dia: as das rotas (com os compilados pelo admin) e as avulsas. */
export const todasAsCorridas = (dia: MeuDia | null): Corrida[] => (dia ? [...dia.rotas.flatMap(r => r.corridas), ...dia.avulsas] : []);

/** Quem ainda não foi avisado no grupo (círculo laranja). */
export const naoAvisadas = (dia: MeuDia | null) => todasAsCorridas(dia).filter(c => !c.avisada);

/** Avisar no grupo: os marcados, ou todos os que faltam avisar. */
export const corridasParaAvisar = (dia: MeuDia, ids?: number[]) => todasAsCorridas(dia).filter(c => (ids ? ids.includes(c.id) : !c.avisada));

/** Na ida todos precisam dos quatro números; na volta, quem começou a digitar precisa completar. */
export function horariosIncompletos(corridas: Corrida[], horarios: Record<number, string>, ida: boolean): Corrida[] {
  return corridas.filter(c => {
    const valor = horarios[c.id] || '';
    return ida ? !horarioCompleto(valor) : valor !== '' && !horarioCompleto(valor);
  });
}

/** Números das viagens em que a rota foi dividida. */
export const numerosDasViagens = (item: MinhaRota) =>
  [...new Set(item.corridas.map(c => c.viagem?.numero).filter((n): n is number => !!n))].sort((a, b) => a - b);

/** "Marcar todos" da rota: se todos já estão marcados, desmarca; senão, marca todos. */
export function marcarTodos(marcadas: Set<number>, corridas: Corrida[]): Set<number> {
  const nova = new Set(marcadas);
  const todasMarcadas = corridas.length > 0 && corridas.every(c => nova.has(c.id));
  corridas.forEach(c => (todasMarcadas ? nova.delete(c.id) : nova.add(c.id)));
  return nova;
}

/** Selos do passageiro: compilado pelo admin (com a rota de origem) e corrida sem pedido. */
export function selosDaCorrida(c: Corrida): string[] {
  const selos: string[] = [];
  if (c.compiladaNaRotaId) selos.push(`Compilada · ${(c.rota?.ordem || '').trim()}`);
  if (c.criadaPeloAdmin) selos.push('Sem pedido · atribuída pelo admin');
  return selos;
}
