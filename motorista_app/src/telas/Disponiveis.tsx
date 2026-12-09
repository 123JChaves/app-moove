import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, Text, View } from 'react-native';
import api, { mensagemDeErro } from '../api';
import { diaMesCurto, iso } from '../datas';
import { Disponiveis as Lista, RotaDisponivel, Turno } from '../tipos';
import { BarraInferior, Botao, EtiquetaDoTurno } from '../componentes';
import { Check } from '../icones';
import { plural, quantidade } from '../texto';
import { CORES, estilos } from '../tema';
import ItemDaCorrida from './ItemDaCorrida';

/** Rotas liberadas e corridas disponíveis do turno (ida ou volta). Confirmar = tirar a disponibilidade dos outros motoristas; o primeiro que confirmar leva. */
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
      Alert.alert('Confirmado', sucesso);
      aoAssumir();
    } catch (erro) {
      Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.'));
      carregar();
    } finally { setEnviando(false); }
  };

  const assumirRota = (item: RotaDisponivel) => Alert.alert('Confirmar a rota',
    `Confirmar a ${(item.rota.ordem || '').trim()} (ida e volta)? ${item.pedidosEsperando
      ? `${plural(item.pedidosEsperando, 'O pedido esperando passa', `Os ${item.pedidosEsperando} pedidos esperando passam`)} para você, e os próximos também.`
      : 'Os próximos pedidos passam para você.'}`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Confirmar', onPress: () => assumir('/app-motorista/rotas/assumir', { rotaId: item.rota.id, data: item.dataViagem, escala: iso(data), turno }, 'A rota é sua e saiu das disponíveis. Avise os passageiros no grupo pelo "Meu dia".') },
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
        {!lista && carregando && <ActivityIndicator style={{ marginTop: 30 }} color={CORES.tinta} />}

        {!!lista?.rotas.length && (
          <View style={estilos.cartao}>
            <Text style={estilos.bloco}>{plural(lista.rotas.length, 'Rota liberada', 'Rotas liberadas')}</Text>
            {lista.rotas.map(item => (
              <View key={`${item.rota.id}-${item.dataViagem}`} style={estilos.linha}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <EtiquetaDoTurno tipo={item.rota.tipo} />
                    <Text style={estilos.detalhe}>{diaMesCurto(item.dataViagem)}</Text>
                  </View>
                  <Text style={[estilos.nome, { marginTop: 6 }]}>{(item.rota.ordem || '').trim()}</Text>
                  <Text style={estilos.detalhe}>{item.rota.nome} · {quantidade(item.pedidosEsperando, 'pedido esperando', 'pedidos esperando')}</Text>
                </View>
                <Botao titulo="Confirmar" icone={Check} onPress={() => assumirRota(item)} desativado={enviando} style={{ paddingVertical: 8, minHeight: 38 }} />
              </View>
            ))}
          </View>
        )}

        <View style={estilos.cartao}>
          <Text style={estilos.bloco}>Corridas disponíveis</Text>
          {lista && lista.corridas.length === 0 && <Text style={estilos.vazio}>Nenhuma corrida disponível.</Text>}
          {lista?.corridas.map(c => (
            <ItemDaCorrida key={c.id} corrida={c} marcada={marcadas.has(c.id)} aoMarcar={() => alternar(c.id)} mostrarConfirmacao={false} mostrarTurno />
          ))}
        </View>
      </ScrollView>

      {ids.length > 0 && (
        <BarraInferior>
          <Botao titulo={`Confirmar (${ids.length})`} icone={Check} carregando={enviando} style={{ flex: 1 }}
            onPress={() => assumir('/app-motorista/corridas/assumir', { ids }, `${plural(ids.length, 'Corrida confirmada', 'Corridas confirmadas')}. ${plural(ids.length, 'Ela saiu', 'Elas saíram')} das disponíveis; se a ${plural(ids.length, 'outra viagem do passageiro', 'outra viagem dos passageiros')} (ida ou volta) também estava disponível, veio junto. Avise no grupo pelo "Meu dia".`)} />
        </BarraInferior>
      )}
    </View>
  );
}
