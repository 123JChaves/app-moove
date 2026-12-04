import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import api, { mensagemDeErro } from '../api';
import { diaMesCurto, iso } from '../datas';
import { Disponiveis as Lista, RotaDisponivel, Turno } from '../tipos';
import { estilos } from '../tema';
import ItemDaCorrida from './ItemDaCorrida';

/** Rotas liberadas e corridas disponíveis do turno (ida ou volta). O primeiro que assumir leva. */
export default function Disponiveis({ data, turno, aoAssumir }: { data: Date; turno: Turno; aoAssumir: () => void }) {
  const [lista, setLista] = useState<Lista | null>(null);
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [carregando, setCarregando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setLista((await api.get('/app-motorista/disponiveis', { params: { data: iso(data), turno } })).data);
      setMarcadas(new Set());
    } catch (erro) { Alert.alert('Erro', mensagemDeErro(erro, 'Não foi possível carregar as disponíveis.')); }
    finally { setCarregando(false); }
  }, [data, turno]);

  useEffect(() => { carregar(); }, [carregar]);

  const assumir = async (rota: string, corpo: object, sucesso: string) => {
    setEnviando(true);
    try {
      await api.post(rota, corpo);
      Alert.alert('É sua!', sucesso);
      aoAssumir();
    } catch (erro) {
      Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.'));
      carregar();
    } finally { setEnviando(false); }
  };

  const assumirRota = (item: RotaDisponivel) => Alert.alert('Assumir a rota', `Assumir a ${(item.rota.ordem || '').trim()}? Os ${item.pedidosEsperando} pedido(s) esperando passam para você, e os próximos também.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Assumir', onPress: () => assumir('/app-motorista/rotas/assumir', { rotaId: item.rota.id, data: item.dataViagem, escala: iso(data), turno }, 'Rota assumida. Confirme os passageiros em "Meu dia".') },
  ]);

  const ids = [...marcadas];
  const alternar = (id: number) => setMarcadas(atual => {
    const nova = new Set(atual);
    nova.has(id) ? nova.delete(id) : nova.add(id);
    return nova;
  });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={estilos.conteudo} refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}>
        {!lista && carregando && <ActivityIndicator style={{ marginTop: 30 }} color="#111" />}

        {!!lista?.rotas.length && (
          <View style={estilos.cartao}>
            <Text style={estilos.bloco}>🔓 Rotas liberadas</Text>
            {lista.rotas.map(item => (
              <View key={item.rota.id} style={estilos.linha}>
                <View style={{ flex: 1 }}>
                  <Text style={estilos.nome}>{(item.rota.ordem || '').trim()}</Text>
                  <Text style={estilos.detalhe}>{item.rota.nome} · {item.rota.tipo === 'ROTA_MADRUGADA' ? '🌌' : '🌅'} roda em {diaMesCurto(item.dataViagem)} · {item.pedidosEsperando} pedido(s) esperando</Text>
                </View>
                <TouchableOpacity style={estilos.botao} onPress={() => assumirRota(item)} disabled={enviando}>
                  <Text style={estilos.textoBotao}>Assumir rota</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <View style={estilos.cartao}>
          <Text style={estilos.bloco}>🆓 Corridas disponíveis</Text>
          {lista && lista.corridas.length === 0 && <Text style={estilos.vazio}>Nenhuma corrida disponível.</Text>}
          {lista?.corridas.map(c => (
            <ItemDaCorrida key={c.id} corrida={c} marcada={marcadas.has(c.id)} aoMarcar={() => alternar(c.id)} mostrarConfirmacao={false} />
          ))}
        </View>
      </ScrollView>

      {ids.length > 0 && (
        <View style={estilos.barraDeAcoes}>
          <TouchableOpacity style={[estilos.botao, { flex: 1 }]} disabled={enviando}
            onPress={() => assumir('/app-motorista/corridas/assumir', { ids }, 'Corrida(s) assumida(s). Confirme em "Meu dia".')}>
            {enviando ? <ActivityIndicator color="#FFF" /> : <Text style={estilos.textoBotao}>Assumir ({ids.length})</Text>}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
