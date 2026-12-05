import { StyleSheet } from 'react-native';

/** Paleta de alto contraste: topo escuro, cartões brancos com borda visível; o dourado é o detalhe da marca. */
export const CORES = {
  fundo: '#EEF1F5',
  cartao: '#FFFFFF',
  tinta: '#0B1220',
  texto: '#1E293B',
  suave: '#475569',
  apagado: '#64748B',
  borda: '#D5DCE4',
  destaque: '#D4AF37',
  sucesso: '#15803D',
  alerta: '#B45309',
  perigo: '#B91C1C',
  info: '#1D4ED8',
  // topo da tela inicial
  topo: '#FFFFFF',
  topoTexto: '#0B1220',
  topoSuave: '#64748B',
  topoLinha: '#0B1220',
};

// Nomes antigos, ainda usados em algumas telas.
export const DOURADO = CORES.destaque;
export const PRETO = CORES.tinta;
export const VERDE = CORES.sucesso;
export const LARANJA = CORES.alerta;
export const VERMELHO = CORES.perigo;

export const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: CORES.fundo },
  conteudo: { padding: 16, paddingBottom: 140 },
  titulo: { fontSize: 22, fontWeight: '800', color: CORES.tinta, letterSpacing: -0.3 },
  destaque: { height: 3, width: 32, marginTop: 8, marginBottom: 10, borderRadius: 3, backgroundColor: CORES.destaque },
  nota: { fontSize: 13, color: CORES.suave, lineHeight: 18 },
  cartao: {
    backgroundColor: CORES.cartao, borderRadius: 16, padding: 16, marginTop: 12,
    borderWidth: 1, borderColor: CORES.borda,
    shadowColor: '#0B1220', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  bloco: { fontSize: 16, fontWeight: '800', color: CORES.tinta },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  nome: { fontSize: 15, fontWeight: '800', color: CORES.tinta },
  detalhe: { fontSize: 13, color: CORES.suave, marginTop: 2 },
  etiqueta: { fontSize: 11, fontWeight: '800', marginTop: 4, letterSpacing: 0.4, textTransform: 'uppercase' },
  vazio: { textAlign: 'center', color: CORES.apagado, marginVertical: 16 },
  botao: { backgroundColor: CORES.tinta, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  textoBotao: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  botaoContorno: { borderWidth: 1, borderColor: CORES.borda, backgroundColor: CORES.cartao, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  textoContorno: { color: CORES.tinta, fontWeight: '700', fontSize: 14 },
  barraDeAcoes: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 12, backgroundColor: CORES.cartao, borderTopWidth: 1, borderTopColor: CORES.borda },
  navegacaoDeData: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 10 },
  data: { fontSize: 16, fontWeight: '800', color: CORES.tinta },
});
