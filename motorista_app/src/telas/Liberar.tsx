import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { BarraInferior, Botao, Marcador } from '../componentes';
import { LockOpen, MapPin } from '../icones';
import { plural, quantidade } from '../texto';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Telas } from '../../App';
import api, { mensagemDeErro } from '../api';
import { Corrida, MeuDia } from '../tipos';
import { CORES, estilos } from '../tema';
import { horario } from '../datas';

/**
 * Liberar passageiros ou endereços específicos da rota (os outros continuam com o motorista).
 * Marcar um endereço marca todos os passageiros dele.
 */
export default function Liberar({ route, navigation }: NativeStackScreenProps<Telas, 'Liberar'>) {
  const { escala, turno, rotaId, titulo } = route.params;
  const [corridas, setCorridas] = useState<Corrida[]>([]);
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { navigation.setOptions({ title: `Liberar · ${titulo}` }); }, [navigation, titulo]);

  useEffect(() => {
    api.get<MeuDia>('/app-motorista/dia', { params: { data: escala, turno } })
      .then(({ data: dia }) => setCorridas(dia.rotas.find(r => r.rota.id === rotaId)?.corridas ?? []))
      .catch(erro => Alert.alert('Erro', mensagemDeErro(erro, 'Não foi possível carregar.')))
      .finally(() => setCarregando(false));
  }, [escala, turno, rotaId]);

  /** Passageiros agrupados por endereço. */
  const porEndereco = useMemo(() => {
    const grupos = new Map<string, Corrida[]>();
    for (const c of corridas) {
      const chave = c.passageiro.endereco || 'Endereço não cadastrado';
      grupos.set(chave, [...(grupos.get(chave) || []), c]);
    }
    return [...grupos.entries()];
  }, [corridas]);

  const alternar = (lista: Corrida[]) => setMarcadas(atual => {
    const nova = new Set(atual);
    const todas = lista.every(c => nova.has(c.id));
    lista.forEach(c => (todas ? nova.delete(c.id) : nova.add(c.id)));
    return nova;
  });

  const liberar = () => {
    const ids = [...marcadas];
    if (ids.length === 0) return;
    Alert.alert('Liberar', `Abrir mão de ${quantidade(ids.length, 'passageiro', 'passageiros')}? ${plural(ids.length, 'Ele fica disponível', 'Eles ficam disponíveis')} para outro motorista, na ida e na volta; os demais continuam com você.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Liberar', style: 'destructive', onPress: async () => {
        setEnviando(true);
        try {
          await api.post('/app-motorista/corridas/liberar', { ids });
          Alert.alert('Pronto', `${plural(ids.length, 'Passageiro liberado', 'Passageiros liberados')}. Os outros motoristas foram avisados. Se ninguém assumir, você pode pegar de volta em Disponíveis.`);
          navigation.goBack();
        } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.')); }
        finally { setEnviando(false); }
      } },
    ]);
  };

  return (
    <View style={estilos.tela}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Text style={estilos.nota}>Marque um endereço (todos os passageiros dele) ou passageiros específicos.</Text>
        {carregando && <ActivityIndicator style={{ marginTop: 30 }} color={CORES.tinta} />}
        {!carregando && corridas.length === 0 && <Text style={estilos.vazio}>Nenhum passageiro seu nesta rota.</Text>}
        {porEndereco.map(([endereco, lista]) => {
          const todos = lista.every(c => marcadas.has(c.id));
          return (
            <View key={endereco} style={estilos.cartao}>
              <Pressable style={local.endereco} onPress={() => alternar(lista)}>
                <Marcador marcado={todos} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <MapPin size={16} color={CORES.tinta} strokeWidth={2.4} />
                    <Text style={[estilos.bloco, { flexShrink: 1 }]}>{endereco}</Text>
                  </View>
                  <Text style={estilos.detalhe}>{quantidade(lista.length, 'passageiro', 'passageiros')}</Text>
                </View>
              </Pressable>
              {lista.map(c => (
                <Pressable key={c.id} style={[estilos.linha, { paddingLeft: 26 }]} onPress={() => alternar([c])}>
                  <Marcador marcado={marcadas.has(c.id)} />
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.nome}>{c.passageiro.nome}</Text>
                    <Text style={estilos.detalhe}>
                      {c.horarioDesejado ? `Chegada ${horario(c.horarioDesejado)}` : 'Sem horário de chegada'}{c.viagem ? ` · Viagem ${c.viagem.numero}` : ''}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          );
        })}
      </ScrollView>
      {marcadas.size > 0 && (
        <BarraInferior>
          <Botao titulo={`Liberar ${quantidade(marcadas.size, 'passageiro', 'passageiros')}`} tipo="perigo" icone={LockOpen} onPress={liberar} carregando={enviando} style={{ flex: 1 }} />
        </BarraInferior>
      )}
    </View>
  );
}

const local = StyleSheet.create({
  endereco: { flexDirection: 'row', alignItems: 'center', paddingBottom: 6 },
});
