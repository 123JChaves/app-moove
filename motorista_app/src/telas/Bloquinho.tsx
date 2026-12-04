import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Telas } from '../../App';
import api, { mensagemDeErro } from '../api';
import { deIso, rotuloDoDia } from '../datas';
import { Bloquinho as Dados, PassageiroDoBloquinho } from '../tipos';
import { estilos, LARANJA, VERDE } from '../tema';

/**
 * Bloquinho de atendimento da rota: ✅ = pediu a corrida; ❌ = não pediu ou não estava no local.
 * O motorista troca ✅ ↔ ❌ de quem pediu e manda o bloquinho no privado dele (até 2 vezes por dia).
 */
export default function Bloquinho({ route, navigation }: NativeStackScreenProps<Telas, 'Bloquinho'>) {
  const { rotaId, data, turno, titulo } = route.params;
  const [dados, setDados] = useState<Dados | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { navigation.setOptions({ title: titulo }); }, [navigation, titulo]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try { setDados((await api.get('/app-motorista/bloquinho', { params: { rotaId, data, turno } })).data); }
    catch (erro) { Alert.alert('Erro', mensagemDeErro(erro, 'Não foi possível carregar o bloquinho.')); }
    finally { setCarregando(false); }
  }, [rotaId, data, turno]);

  useEffect(() => { carregar(); }, [carregar]);

  const alternar = async (p: PassageiroDoBloquinho) => {
    if (!p.corridaId) return;
    try {
      setDados((await api.patch(`/app-motorista/corridas/${p.corridaId}/comparecimento`, { compareceu: p.naoCompareceu })).data);
    } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.')); }
  };

  const restantes = dados ? Math.max(dados.enviosPorDia - dados.enviosHoje, 0) : 0;

  const enviar = () => Alert.alert('Enviar no seu privado', `O bot manda este bloquinho no seu WhatsApp. Restam ${restantes} envio(s) hoje.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Enviar', onPress: async () => {
      setEnviando(true);
      try {
        setDados((await api.post('/app-motorista/bloquinho/enviar', { rotaId, data, turno })).data);
        Alert.alert('Enviado', 'O bloquinho chega no seu privado em instantes.');
      } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.')); }
      finally { setEnviando(false); }
    } },
  ]);

  return (
    <View style={estilos.tela}>
      <ScrollView contentContainerStyle={estilos.conteudo} refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}>
        <Text style={estilos.titulo}>{turno === 'IDA' ? 'Ida' : 'Volta'} · {rotuloDoDia(deIso(data))}</Text>
        <View style={estilos.destaque} />
        {dados && <Text style={estilos.bloco}>{(dados.rota.ordem || '').trim()} · {dados.rota.horario} — {dados.rota.nome}</Text>}
        <Text style={estilos.nota}>✅ pediu a corrida · ❌ não pediu. Se o passageiro pediu e não estava no local, toque nele para virar ❌.</Text>

        {!dados && carregando && <ActivityIndicator style={{ marginTop: 30 }} color="#111" />}
        {dados && dados.passageiros.length === 0 && <Text style={estilos.vazio}>Rota sem passageiros vinculados.</Text>}
        {dados?.passageiros.map((p, i) => (
          <TouchableOpacity key={p.passageiroId} style={estilos.linha} onPress={() => alternar(p)} disabled={!p.corridaId} activeOpacity={0.7}>
            <Text style={{ width: 28, fontWeight: '800', color: '#999' }}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={estilos.nome}>{p.nome}</Text>
              <Text style={estilos.detalhe}>{p.endereco}</Text>
              {p.corridaId && p.naoCompareceu && <Text style={[estilos.etiqueta, { color: LARANJA }]}>Pediu, mas não estava no local</Text>}
              {!p.corridaId && <Text style={[estilos.etiqueta, { color: '#AAA' }]}>Não pediu</Text>}
            </View>
            <Text style={{ fontSize: 24 }}>{p.marcado ? '✅' : '❌'}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {dados && (
        <View style={estilos.barraDeAcoes}>
          <TouchableOpacity style={[estilos.botao, { flex: 1, backgroundColor: restantes > 0 ? VERDE : '#BBB' }]} onPress={enviar} disabled={enviando || restantes === 0}>
            {enviando ? <ActivityIndicator color="#FFF" />
              : <Text style={estilos.textoBotao}>{restantes > 0 ? `Enviar no meu privado (${restantes} de ${dados.enviosPorDia} hoje)` : 'Envios de hoje esgotados'}</Text>}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
