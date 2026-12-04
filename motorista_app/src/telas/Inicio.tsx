import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Alert, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Telas } from '../../App';
import { prepararNotificacoes } from '../notificacoes';
import { useSessao } from '../sessao';
import { hoje, rotuloDoDia, somarDias, iso, diaMesCurto } from '../datas';
import { Turno } from '../tipos';
import { DOURADO, PRETO } from '../tema';
import MeuDia from './MeuDia';
import Disponiveis from './Disponiveis';

/** Duas abas (Meu dia / Disponíveis) com o mesmo dia selecionado. */
export default function Inicio({ navigation, route }: NativeStackScreenProps<Telas, 'Inicio'>) {
  const { motorista, sair } = useSessao();
  const [aba, setAba] = useState<'dia' | 'disponiveis'>(route.params?.aba ?? 'dia');
  const [data, setData] = useState(hoje());
  const [turno, setTurno] = useState<Turno>('IDA');
  const [avisoDoPush, setAvisoDoPush] = useState<string | null>(null);

  useEffect(() => { if (route.params?.aba) setAba(route.params.aba); }, [route.params?.aba]);
  useEffect(() => { prepararNotificacoes().then(setAvisoDoPush); }, []);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => Alert.alert('Sair', 'Deixar de receber os avisos neste celular?', [
          { text: 'Cancelar', style: 'cancel' }, { text: 'Sair', style: 'destructive', onPress: sair },
        ])}>
          <MaterialCommunityIcons name="logout" size={24} color={PRETO} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, sair]);

  return (
    <View style={{ flex: 1, backgroundColor: '#FFF' }}>
      <View style={local.topo}>
        <Text style={local.ola}>Olá, {motorista?.nome?.split(' ')[0]} 👋</Text>
        <View style={local.datas}>
          <TouchableOpacity onPress={() => setData(somarDias(data, -1))}><MaterialCommunityIcons name="chevron-left" size={30} color={PRETO} /></TouchableOpacity>
          <TouchableOpacity onPress={() => setData(hoje())} style={{ alignItems: 'center' }}>
            <Text style={local.data}>Escala de {rotuloDoDia(data)}</Text>
            <Text style={local.execucao}>🌅 Tarde {diaMesCurto(iso(data))} · 🌌 Madrugada {diaMesCurto(iso(somarDias(data, 1)))}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setData(somarDias(data, 1))}><MaterialCommunityIcons name="chevron-right" size={30} color={PRETO} /></TouchableOpacity>
        </View>
        <View style={local.turnos}>
          {(['IDA', 'VOLTA'] as Turno[]).map(t => (
            <TouchableOpacity key={t} style={[local.turno, turno === t && local.turnoAtivo]} onPress={() => setTurno(t)}>
              <Text style={[local.textoTurno, turno === t && local.textoTurnoAtivo]}>{t === 'IDA' ? 'Ida' : 'Volta'}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {avisoDoPush && <Text style={local.aviso}>🔕 {avisoDoPush}</Text>}
        <View style={local.abas}>
          {([['dia', 'Meu dia'], ['disponiveis', 'Disponíveis']] as const).map(([chave, titulo]) => (
            <TouchableOpacity key={chave} style={[local.aba, aba === chave && local.abaAtiva]} onPress={() => setAba(chave)}>
              <Text style={[local.textoAba, aba === chave && local.textoAbaAtiva]}>{titulo}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      {aba === 'dia'
        ? <MeuDia data={data} turno={turno}
            abrirEmbarques={dataIso => navigation.navigate('Embarques', { data: dataIso })}
            abrirBloquinho={(rotaId, dataIso, titulo) => navigation.navigate('Bloquinho', { rotaId, data: dataIso, turno, titulo })} />
        : <Disponiveis data={data} turno={turno} aoAssumir={() => setAba('dia')} />}
    </View>
  );
}

const local = StyleSheet.create({
  topo: { paddingHorizontal: 18, paddingTop: 10, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  ola: { fontSize: 20, fontWeight: '800', color: PRETO },
  datas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 8 },
  data: { fontSize: 16, fontWeight: '800', color: PRETO },
  execucao: { fontSize: 11, color: '#888', marginTop: 2 },
  aviso: { backgroundColor: '#FFF3E0', color: '#E65100', fontSize: 12, padding: 8, borderRadius: 8, marginBottom: 8 },
  turnos: { flexDirection: 'row', backgroundColor: '#F2F2F2', borderRadius: 10, padding: 3, marginBottom: 8 },
  turno: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 },
  turnoAtivo: { backgroundColor: PRETO },
  textoTurno: { fontWeight: '800', color: '#777' },
  textoTurnoAtivo: { color: '#FFF' },
  abas: { flexDirection: 'row' },
  aba: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  abaAtiva: { borderBottomColor: DOURADO },
  textoAba: { fontWeight: '700', color: '#999' },
  textoAbaAtiva: { color: PRETO },
});
