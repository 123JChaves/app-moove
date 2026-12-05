import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, Text, View, StyleSheet } from 'react-native';
import { BarraInferior, Botao, ComIcone, Selo } from '../componentes';
import { Check, MapPin, Send, X } from '../icones';
import { plural, quantidade } from '../texto';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Telas } from '../../App';
import api, { mensagemDeErro } from '../api';
import { deIso, rotuloDoDia } from '../datas';
import { Bloquinho as Dados, PassageiroDoBloquinho } from '../tipos';
import { CORES, estilos } from '../tema';

/**
 * Bloquinho de atendimento: marcado = pediu a corrida; desmarcado = não pediu ou não estava no local.
 * O motorista troca a marcação de quem pediu e manda o bloquinho no privado dele (até 2 vezes por viagem por dia).
 */
export default function Bloquinho({ route, navigation }: NativeStackScreenProps<Telas, 'Bloquinho'>) {
  const { rotaId, data, turno, titulo, viagem, viagemId } = route.params;
  const parametros = viagemId ? { viagemId } : { rotaId, data, turno, viagem };
  const [dados, setDados] = useState<Dados | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { navigation.setOptions({ title: titulo }); }, [navigation, titulo]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try { setDados((await api.get('/app-motorista/bloquinho', { params: parametros })).data); }
    catch (erro) { Alert.alert('Erro', mensagemDeErro(erro, 'Não foi possível carregar o bloquinho.')); }
    finally { setCarregando(false); }
  }, [rotaId, data, turno, viagem, viagemId]);

  useEffect(() => { carregar(); }, [carregar]);

  const alternar = async (p: PassageiroDoBloquinho) => {
    if (!p.corridaId) return;
    try {
      setDados((await api.patch(`/app-motorista/corridas/${p.corridaId}/comparecimento`, { compareceu: p.naoCompareceu })).data);
    } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.')); }
  };

  const restantes = dados ? Math.max(dados.enviosPorDia - dados.enviosHoje, 0) : 0;

  const enviar = () => Alert.alert('Enviar no seu privado', `O bot manda este bloquinho no seu WhatsApp. ${plural(restantes, 'Resta', 'Restam')} ${quantidade(restantes, 'envio', 'envios')} hoje.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Enviar', onPress: async () => {
      setEnviando(true);
      try {
        setDados((await api.post('/app-motorista/bloquinho/enviar', parametros)).data);
        Alert.alert('Enviado', 'O bloquinho chega no seu privado em instantes.');
      } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.')); }
      finally { setEnviando(false); }
    } },
  ]);

  const marcados = dados?.passageiros.filter(p => p.marcado).length ?? 0;

  return (
    <View style={estilos.tela}>
      <ScrollView contentContainerStyle={estilos.conteudo} refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}>
        {!!(dados?.dataViagem ?? data) && <Text style={estilos.titulo}>{turno === 'IDA' ? 'Ida' : 'Volta'} · {rotuloDoDia(deIso((dados?.dataViagem ?? data)!))}</Text>}
        <View style={estilos.destaque} />
        {dados && !dados.compilada && <Text style={estilos.bloco}>{(dados.rota.ordem || '').trim()} · {dados.rota.horario} — {dados.rota.nome}</Text>}
        {dados?.compilada && <Text style={estilos.bloco}>Viagem {dados.numeroViagem} compilada · por horário</Text>}
        <Text style={[estilos.nota, { marginTop: 4 }]}>
          {dados && dados.viagens.length > 1
            ? `Viagem ${dados.numeroViagem}: só os passageiros desta viagem. Toque em quem pediu e não estava no local.`
            : 'Marcado: pediu a corrida. Toque em quem pediu e não estava no local para desmarcar.'}
        </Text>
        {dados && <Selo texto={`${quantidade(marcados, 'passageiro marcado', 'passageiros marcados')} de ${dados.passageiros.length}`} tom="info" />}

        {!dados && carregando && <ActivityIndicator style={{ marginTop: 30 }} color={CORES.tinta} />}
        <View style={estilos.cartao}>
          {dados && dados.passageiros.length === 0 && <Text style={estilos.vazio}>Rota sem passageiros vinculados.</Text>}
          {dados?.passageiros.map((p, i) => (
            <Pressable key={p.passageiroId} style={[estilos.linha, i === 0 && { borderTopWidth: 0 }]} onPress={() => alternar(p)} disabled={!p.corridaId}>
              <Text style={local.numero}>{i + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[estilos.nome, !p.marcado && { color: CORES.suave }]}>{p.nome}</Text>
                {!!p.endereco && <ComIcone icone={MapPin} texto={[p.endereco, p.rota, p.horario].filter(Boolean).join('  ·  ')} />}
                {p.corridaId && p.naoCompareceu && <Selo texto="Não estava no local" tom="alerta" />}
                {!p.corridaId && <Selo texto="Não pediu" />}
              </View>
              <View style={[local.estado, p.marcado ? local.estadoSim : local.estadoNao]}>
                {p.marcado ? <Check size={18} color="#FFF" strokeWidth={3.2} /> : <X size={18} color="#FFF" strokeWidth={3.2} />}
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {dados && (
        <BarraInferior>
          <Botao tipo={restantes > 0 ? 'primario' : 'secundario'} icone={Send} onPress={enviar} carregando={enviando} desativado={restantes === 0} style={{ flex: 1 }}
            titulo={restantes > 0 ? `Enviar no meu privado · ${plural(restantes, 'resta', 'restam')} ${restantes} hoje` : 'Envios de hoje esgotados'} />
        </BarraInferior>
      )}
    </View>
  );
}

const local = StyleSheet.create({
  numero: { width: 26, fontWeight: '800', color: CORES.apagado },
  estado: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  estadoSim: { backgroundColor: CORES.sucesso },
  estadoNao: { backgroundColor: CORES.perigo },
});
