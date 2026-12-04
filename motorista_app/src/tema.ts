import { StyleSheet } from 'react-native';

export const DOURADO = '#D4AF37';
export const PRETO = '#111111';
export const VERDE = '#2E7D32';
export const LARANJA = '#E65100';
export const VERMELHO = '#C62828';

export const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#FFF' },
  conteudo: { padding: 18, paddingBottom: 120 },
  titulo: { fontSize: 24, fontWeight: '800', color: PRETO },
  destaque: { height: 4, width: 40, marginTop: 10, marginBottom: 10, borderRadius: 10, backgroundColor: DOURADO },
  nota: { fontSize: 12, color: '#888' },
  cartao: { borderWidth: 1, borderColor: '#EEE', borderRadius: 12, padding: 14, marginTop: 14 },
  bloco: { fontSize: 16, fontWeight: '800', color: PRETO },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F2F2F2' },
  nome: { fontSize: 15, fontWeight: '700', color: PRETO },
  detalhe: { fontSize: 12, color: '#777', marginTop: 2 },
  etiqueta: { fontSize: 11, fontWeight: '800', marginTop: 3, textTransform: 'uppercase' },
  vazio: { textAlign: 'center', color: '#999', marginVertical: 14 },
  botao: { backgroundColor: PRETO, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  textoBotao: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  botaoContorno: { borderWidth: 1, borderColor: VERMELHO, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  textoContorno: { color: VERMELHO, fontWeight: '800', fontSize: 13 },
  barraDeAcoes: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, padding: 14, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#EEE' },
  navegacaoDeData: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 10 },
  data: { fontSize: 16, fontWeight: '800', color: PRETO },
});
