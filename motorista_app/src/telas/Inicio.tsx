import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Alert, Pressable, Text, View, StyleSheet } from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight, Inbox, LogOut, LucideIcon, Banknote } from '../icones';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Telas } from '../../App';
import api, { mensagemDeErro } from '../api';
import { prepararNotificacoes } from '../notificacoes';
import { useSessao } from '../sessao';
import { diaMesCurto, hoje, iso, rotuloDoDia, somarDias } from '../datas';
import { Turno } from '../tipos';
import { ChaveDisponivel } from '../componentes';
import { CORES } from '../tema';
import MeuDia from './MeuDia';
import Disponiveis from './Disponiveis';
import RelatorioTela from './Relatorio';

type Aba = 'dia' | 'disponiveis' | 'relatorio';
const ABAS: [Aba, string, LucideIcon][] = [['dia', 'Meu dia', CalendarDays], ['disponiveis', 'Disponíveis', Inbox], ['relatorio', 'Relatório', Banknote]];

/** Cabeçalho (motorista, disponibilidade, escala, ida/volta) e as três abas. */
export default function Inicio({ navigation, route }: NativeStackScreenProps<Telas, 'Inicio'>) {
  const { motorista, sair, entrou } = useSessao();
  const [aba, setAba] = useState<Aba>(route.params?.aba ?? 'dia');
  const [data, setData] = useState(hoje());
  const [turno, setTurno] = useState<Turno>('IDA');
  const [avisoDoPush, setAvisoDoPush] = useState<string | null>(null);
  const disponivel = motorista?.disponivel !== false;

  useEffect(() => { if (route.params?.aba) setAba(route.params.aba); }, [route.params?.aba]);
  useEffect(() => { prepararNotificacoes().then(setAvisoDoPush); }, []);

  /** Disponível recebe os avisos (push); indisponível não recebe. */
  const alternarDisponivel = async (valor: boolean) => {
    if (motorista) entrou({ ...motorista, disponivel: valor });
    try { await api.put('/app-motorista/disponibilidade', { disponivel: valor }); }
    catch (erro) {
      if (motorista) entrou({ ...motorista, disponivel: !valor });
      Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.'));
    }
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable hitSlop={10} onPress={() => Alert.alert('Sair', 'Deixar de receber os avisos neste celular?', [
          { text: 'Cancelar', style: 'cancel' }, { text: 'Sair', style: 'destructive', onPress: sair },
        ])}>
          <LogOut size={21} color={CORES.destaque} strokeWidth={2.4} />
        </Pressable>
      ),
    });
  }, [navigation, sair]);

  return (
    <View style={{ flex: 1, backgroundColor: CORES.fundo }}>
      <View style={local.blocoPreto}>
        <View style={{ flex: 1 }}>
          <Text style={local.saudacao}>Olá,</Text>
          <Text style={local.nome} numberOfLines={1}>{motorista?.nome?.split(' ')[0]}</Text>
          <View style={local.traco} />
        </View>
        <ChaveDisponivel ativo={disponivel} aoMudar={alternarDisponivel} />
      </View>
      <View style={local.topo}>

        {aba !== 'relatorio' && (
          <>
            <View style={local.datas}>
              <Pressable hitSlop={10} onPress={() => setData(somarDias(data, -1))}><ChevronLeft size={26} color={CORES.topoTexto} strokeWidth={2.4} /></Pressable>
              <Pressable onPress={() => setData(hoje())} style={{ alignItems: 'center' }}>
                <Text style={local.data}>Escala de {rotuloDoDia(data)}</Text>
                <Text style={local.execucao}>Tarde {diaMesCurto(iso(data))}  ·  Madrugada {diaMesCurto(iso(somarDias(data, 1)))}</Text>
              </Pressable>
              <Pressable hitSlop={10} onPress={() => setData(somarDias(data, 1))}><ChevronRight size={26} color={CORES.topoTexto} strokeWidth={2.4} /></Pressable>
            </View>
            <View style={local.segmento}>
              {(['IDA', 'VOLTA'] as Turno[]).map(t => (
                <Pressable key={t} style={[local.opcao, turno === t && local.opcaoAtiva]} onPress={() => setTurno(t)}>
                  <Text style={[local.textoOpcao, turno === t && local.textoOpcaoAtiva]}>{t === 'IDA' ? 'Ida' : 'Volta'}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        {avisoDoPush && aba !== 'relatorio' && <Text style={local.aviso}>{avisoDoPush}</Text>}

        <View style={local.abas}>
          {ABAS.map(([chave, titulo, Icone]) => (
            <Pressable key={chave} style={[local.aba, aba === chave && local.abaAtiva]} onPress={() => setAba(chave)}>
              <Icone size={17} color={aba === chave ? CORES.topoTexto : CORES.topoSuave} strokeWidth={2.3} />
              <Text style={[local.textoAba, aba === chave && local.textoAbaAtiva]}>{titulo}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {aba === 'relatorio' ? <RelatorioTela /> : aba === 'dia'
        ? <MeuDia data={data} turno={turno}
            abrirEmbarques={(dataIso, ids) => navigation.navigate('Embarques', { data: dataIso, turno, ids })}
            abrirBloquinho={(rotaId, dataIso, titulo, viagem) => navigation.navigate('Bloquinho', { rotaId, data: dataIso, turno, titulo, viagem })}
            abrirLiberar={(rotaId, titulo) => navigation.navigate('Liberar', { escala: iso(data), turno, rotaId, titulo })}
            abrirBloquinhoDaViagem={(viagemId, titulo) => navigation.navigate('Bloquinho', { viagemId, turno, titulo })} />
        : <Disponiveis data={data} turno={turno} aoAssumir={() => setAba('dia')} />}
    </View>
  );
}

const local = StyleSheet.create({
  topo: { backgroundColor: CORES.topo, paddingHorizontal: 16, paddingTop: 8, borderBottomWidth: 1, borderBottomColor: CORES.borda },
  blocoPreto: { flexDirection: 'row', alignItems: 'center', backgroundColor: CORES.tinta, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 22 },
  traco: { height: 4, width: 45, marginTop: 12, borderRadius: 10, backgroundColor: CORES.destaque },
  saudacao: { fontSize: 13, color: '#94A3B8', fontWeight: '600' },
  nome: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.4 },
  datas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  data: { fontSize: 15, fontWeight: '800', color: CORES.topoTexto },
  execucao: { fontSize: 11, color: CORES.suave, marginTop: 3, letterSpacing: 0.4, fontWeight: '600' },
  segmento: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 3, marginTop: 12 },
  opcao: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 10 },
  opcaoAtiva: { backgroundColor: CORES.tinta },
  textoOpcao: { fontWeight: '800', color: CORES.tinta },
  textoOpcaoAtiva: { color: '#FFFFFF' },
  aviso: { backgroundColor: '#FDE68A', color: '#78350F', fontSize: 12, fontWeight: '600', padding: 8, borderRadius: 10, marginTop: 10 },
  abas: { flexDirection: 'row', marginTop: 10 },
  aba: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  abaAtiva: { borderBottomColor: CORES.destaque },
  textoAba: { fontWeight: '800', color: CORES.topoSuave },
  textoAbaAtiva: { color: CORES.topoTexto },
});
