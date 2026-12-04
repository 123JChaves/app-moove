import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Telas } from '../../App';
import api, { mensagemDeErro } from '../api';
import { deIso, horario, rotuloDoDia } from '../datas';
import { Corrida, MeuDia } from '../tipos';
import { estilos, PRETO } from '../tema';

/** Horário de embarque de cada passageiro confirmado (ida); o bot publica no grupo dos passageiros. */
export default function Embarques({ route, navigation }: NativeStackScreenProps<Telas, 'Embarques'>) {
  const { data } = route.params;
  const [corridas, setCorridas] = useState<Corrida[]>([]);
  const [horarios, setHorarios] = useState<Record<number, string>>({});
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api.get<MeuDia>('/app-motorista/dia', { params: { data } })
      .then(({ data: dia }) => {
        const confirmadas = [...dia.rotas.flatMap(r => r.corridas), ...dia.avulsas].filter(c => c.confirmada);
        setCorridas(confirmadas);
        setHorarios(Object.fromEntries(confirmadas.map(c => [c.id, horario(c.horarioEmbarque)])));
      })
      .catch(erro => Alert.alert('Erro', mensagemDeErro(erro, 'Não foi possível carregar.')))
      .finally(() => setCarregando(false));
  }, [data]);

  const enviar = () => {
    const preenchidos = corridas.filter(c => (horarios[c.id] || '').trim());
    if (preenchidos.length === 0) {
      Alert.alert('Atenção', 'Preencha ao menos um horário (ex: 03h10).');
      return;
    }
    Alert.alert('Enviar no grupo', `O bot vai publicar ${preenchidos.length} horário(s) de embarque no grupo dos passageiros.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Enviar', onPress: async () => {
        setEnviando(true);
        try {
          await api.post('/app-motorista/embarques', { embarques: preenchidos.map(c => ({ corridaId: c.id, horario: horarios[c.id] })) });
          Alert.alert('Enviado', 'Os horários vão para o grupo em instantes.');
          navigation.goBack();
        } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.')); }
        finally { setEnviando(false); }
      } },
    ]);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={estilos.tela}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Text style={estilos.titulo}>Ida · escala de {rotuloDoDia(deIso(data))}</Text>
        <View style={estilos.destaque} />
        <Text style={estilos.nota}>Só aparecem os passageiros já confirmados. Use 03h10 ou 03:10.</Text>
        {carregando && <ActivityIndicator style={{ marginTop: 30 }} color="#111" />}
        {!carregando && corridas.length === 0 && <Text style={estilos.vazio}>Confirme os passageiros em "Meu dia" primeiro.</Text>}
        {corridas.map(c => (
          <View key={c.id} style={estilos.linha}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.nome}>{c.passageiro.nome}</Text>
              <Text style={estilos.detalhe}>{c.horarioDesejado ? `Chegada ${horario(c.horarioDesejado)}` : 'Sem horário de chegada'}</Text>
              {!!c.passageiro.endereco && <Text style={estilos.detalhe}>📍 {c.passageiro.endereco}</Text>}
            </View>
            <TextInput style={local.horario} value={horarios[c.id] ?? ''} placeholder="03h10" placeholderTextColor="#BBB"
              onChangeText={texto => setHorarios(atual => ({ ...atual, [c.id]: texto }))} maxLength={5} />
          </View>
        ))}
      </ScrollView>
      {corridas.length > 0 && (
        <View style={estilos.barraDeAcoes}>
          <TouchableOpacity style={[estilos.botao, { flex: 1 }]} onPress={enviar} disabled={enviando}>
            {enviando ? <ActivityIndicator color="#FFF" /> : <Text style={estilos.textoBotao}>Enviar no grupo dos passageiros</Text>}
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const local = StyleSheet.create({
  horario: { width: 80, textAlign: 'center', fontSize: 18, fontWeight: '800', color: PRETO, borderWidth: 1, borderColor: '#DDD', borderRadius: 10, paddingVertical: 8 },
});
