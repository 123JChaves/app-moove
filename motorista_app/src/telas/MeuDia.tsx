import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import api, { mensagemDeErro } from '../api';
import { diaMesCurto, iso } from '../datas';
import { Corrida, MeuDia as Dia, MinhaRota, Turno } from '../tipos';
import { estilos, LARANJA, VERDE } from '../tema';
import ItemDaCorrida from './ItemDaCorrida';

const SITUACAO: Record<MinhaRota['situacao'], { texto: string; cor: string }> = {
  RESPONSAVEL: { texto: 'Sua rota hoje', cor: '#1565C0' },
  ASSUMIDA: { texto: 'Rota que você assumiu', cor: VERDE },
  LIBERADA: { texto: 'Você liberou esta rota', cor: LARANJA },
};

/**
 * Rotas e corridas do motorista no dia e turno (ida ou volta): confirmar, avisar no grupo
 * ou liberar passageiros (um, vários ou todos), liberar a rota toda e abrir o bloquinho.
 */
export default function MeuDia({ data, turno, abrirEmbarques, abrirBloquinho }: {
  data: Date;
  turno: Turno;
  abrirEmbarques: (dataIso: string) => void;
  abrirBloquinho: (rotaId: number, dataIso: string, titulo: string) => void;
}) {
  const [dia, setDia] = useState<Dia | null>(null);
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [carregando, setCarregando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setDia((await api.get('/app-motorista/dia', { params: { data: iso(data), turno } })).data);
      setMarcadas(new Set());
    } catch (erro) { Alert.alert('Erro', mensagemDeErro(erro, 'Não foi possível carregar o seu dia.')); }
    finally { setCarregando(false); }
  }, [data, turno]);

  useEffect(() => { carregar(); }, [carregar]);

  const alternar = (id: number) => setMarcadas(atual => {
    const nova = new Set(atual);
    nova.has(id) ? nova.delete(id) : nova.add(id);
    return nova;
  });

  const executar = async (rota: string, corpo: object, sucesso: string) => {
    setEnviando(true);
    try {
      setDia((await api.post(rota, corpo)).data);
      setMarcadas(new Set());
      Alert.alert('Pronto', sucesso);
    } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.')); }
    finally { setEnviando(false); }
  };

  const ids = [...marcadas];
  const marcarTodos = (corridas: Corrida[]) => setMarcadas(atual => {
    const nova = new Set(atual);
    const todasMarcadas = corridas.every(c => nova.has(c.id));
    corridas.forEach(c => (todasMarcadas ? nova.delete(c.id) : nova.add(c.id)));
    return nova;
  });

  const confirmar = () => executar('/app-motorista/corridas/confirmar', { ids }, 'Confirmado. Quando quiser, toque em "Avisar no grupo".');
  const avisar = () => Alert.alert('Avisar no grupo', `O bot manda no grupo dos passageiros a confirmação de ${ids.length} passageiro(s), com o seu nome.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Avisar', onPress: () => executar('/app-motorista/corridas/avisar', { ids }, 'Aviso enviado. Sai no grupo em instantes.') },
  ]);
  const liberar = () => Alert.alert('Liberar passageiros', `Abrir mão de ${ids.length} passageiro(s)? Eles ficam disponíveis para outro motorista.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Liberar', style: 'destructive', onPress: () => executar('/app-motorista/corridas/liberar', { ids }, 'Liberado. Os outros motoristas foram avisados.') },
  ]);
  const liberarRota = (item: MinhaRota) => Alert.alert('Liberar a rota toda', `Abrir mão da ${(item.rota.ordem || '').trim()} neste dia? Os pedidos atuais e os próximos ficam disponíveis e não chegam mais para você.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Liberar rota', style: 'destructive', onPress: () => executar('/app-motorista/rotas/liberar', { rotaId: item.rota.id, data: item.dataViagem, escala: iso(data), turno }, 'Rota liberada. Os outros motoristas foram avisados.') },
  ]);

  const lista = (corridas: Corrida[]) => corridas.length === 0
    ? <Text style={estilos.vazio}>Nenhum pedido ainda.</Text>
    : corridas.map(c => <ItemDaCorrida key={c.id} corrida={c} marcada={marcadas.has(c.id)} aoMarcar={() => alternar(c.id)} />);

  const todas = dia ? [...dia.rotas.flatMap(r => r.corridas), ...dia.avulsas] : [];
  const confirmadas = todas.filter(c => c.confirmada);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={estilos.conteudo} refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}>
        {!dia && carregando && <ActivityIndicator style={{ marginTop: 30 }} color="#111" />}
        {dia && dia.rotas.length === 0 && dia.avulsas.length === 0 && (
          <Text style={estilos.vazio}>Você não tem rota nem corrida de {turno === 'IDA' ? 'ida' : 'volta'} nesta escala.</Text>
        )}

        {dia?.rotas.map(item => (
          <View key={item.rota.id} style={estilos.cartao}>
            <Text style={estilos.bloco}>{(item.rota.ordem || '').trim()} · {item.rota.horario}</Text>
            <Text style={estilos.detalhe}>{item.rota.tipo === 'ROTA_MADRUGADA' ? '🌌 Madrugada' : '🌅 Tarde'} · roda em {diaMesCurto(item.dataViagem)}</Text>
            <Text style={estilos.detalhe}>{item.rota.nome}</Text>
            <Text style={[estilos.etiqueta, { color: SITUACAO[item.situacao].cor }]}>{SITUACAO[item.situacao].texto}</Text>
            {item.situacao === 'LIBERADA'
              ? <Text style={estilos.vazio}>Os pedidos desta rota ficam disponíveis para os outros motoristas.</Text>
              : <>
                  {item.corridas.length > 0 && (
                    <TouchableOpacity onPress={() => marcarTodos(item.corridas)} style={{ alignSelf: 'flex-end', paddingVertical: 6 }}>
                      <Text style={{ fontWeight: '800', color: '#1565C0' }}>
                        {item.corridas.every(c => marcadas.has(c.id)) ? 'Desmarcar todos' : 'Marcar todos'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {lista(item.corridas)}
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                    <TouchableOpacity style={[estilos.botao, { flex: 1 }]} disabled={enviando}
                      onPress={() => abrirBloquinho(item.rota.id, item.dataViagem, `${(item.rota.ordem || '').trim()} · ${turno === 'IDA' ? 'Ida' : 'Volta'}`)}>
                      <Text style={estilos.textoBotao}>📋 Bloquinho</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[estilos.botaoContorno, { flex: 1 }]} onPress={() => liberarRota(item)} disabled={enviando}>
                      <Text style={estilos.textoContorno}>Liberar a rota</Text>
                    </TouchableOpacity>
                  </View>
                </>}
          </View>
        ))}

        {!!dia?.avulsas.length && (
          <View style={estilos.cartao}>
            <Text style={estilos.bloco}>Corridas que você assumiu</Text>
            {lista(dia.avulsas)}
          </View>
        )}

        {turno === 'IDA' && confirmadas.length > 0 && (
          <TouchableOpacity style={[estilos.botao, { marginTop: 18 }]} onPress={() => abrirEmbarques(iso(data))}>
            <Text style={estilos.textoBotao}>🚨 Horários de embarque ({confirmadas.length})</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {ids.length > 0 && (
        <View style={estilos.barraDeAcoes}>
          <TouchableOpacity style={[estilos.botao, { flex: 1, backgroundColor: VERDE, paddingHorizontal: 6 }]} onPress={confirmar} disabled={enviando}>
            {enviando ? <ActivityIndicator color="#FFF" /> : <Text style={estilos.textoBotao}>Confirmar ({ids.length})</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={[estilos.botao, { flex: 1, paddingHorizontal: 6 }]} onPress={avisar} disabled={enviando}>
            <Text style={estilos.textoBotao}>Avisar no grupo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[estilos.botaoContorno, { flex: 1, paddingVertical: 12, paddingHorizontal: 6 }]} onPress={liberar} disabled={enviando}>
            <Text style={estilos.textoContorno}>Liberar ({ids.length})</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
