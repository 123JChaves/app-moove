import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';
import { BarraInferior, Botao, ComIcone, TelaComTeclado } from '../componentes';
import { Clock, MapPin, Megaphone } from '../icones';
import { juntarNomes, plural, quantidade } from '../texto';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Telas } from '../../App';
import api, { mensagemDeErro } from '../api';
import { deIso, horario, horarioCompleto, mascaraDeHorario, rotuloDoDia } from '../datas';
import { Corrida, MeuDia } from '../tipos';
import { CORES, estilos } from '../tema';

/**
 * Avisar no grupo: o motorista define o horário de embarque de cada passageiro confirmado
 * e o bot publica no grupo "Olá …, a viagem … foi confirmada! / Motorista / 🚨Embarques".
 * Na ida o horário é obrigatório; na volta, opcional.
 */
export default function Embarques({ route, navigation }: NativeStackScreenProps<Telas, 'Embarques'>) {
  const { data, turno, ids } = route.params;
  const [corridas, setCorridas] = useState<Corrida[]>([]);
  const [horarios, setHorarios] = useState<Record<number, string>>({});
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const ida = turno === 'IDA';

  useEffect(() => {
    api.get<MeuDia>('/app-motorista/dia', { params: { data, turno } })
      .then(({ data: dia }) => {
        // Avisar no grupo é a confirmação: entram os marcados, ou todos os que ainda não foram avisados.
        const escolhidas = [...dia.rotas.flatMap(r => r.corridas), ...dia.avulsas]
          .filter(c => (ids ? ids.includes(c.id) : !c.avisada));
        setCorridas(escolhidas);
        setHorarios(Object.fromEntries(escolhidas.map(c => [c.id, mascaraDeHorario(c.horarioEmbarque)])));
      })
      .catch(erro => Alert.alert('Erro', mensagemDeErro(erro, 'Não foi possível carregar.')))
      .finally(() => setCarregando(false));
  }, [data, turno, ids]);

  // Na ida todos precisam dos quatro números; na volta, quem começou a digitar precisa completar.
  const incompletos = corridas.filter(c => {
    const valor = horarios[c.id] || '';
    return ida ? !horarioCompleto(valor) : valor !== '' && !horarioCompleto(valor);
  });
  const liberado = corridas.length > 0 && incompletos.length === 0;

  const enviar = () => {
    if (!liberado) {
      Alert.alert('Falta o horário', `Digite os quatro números do embarque de ${juntarNomes(incompletos.map(c => c.passageiro.nome))} (ex.: 03h50).`);
      return;
    }
    Alert.alert('Avisar no grupo', `Confirma ${plural(corridas.length, 'a corrida', 'as corridas')} e o bot publica no grupo dos passageiros a confirmação de ${quantidade(corridas.length, 'passageiro', 'passageiros')}, com você como motorista${ida ? ` e ${plural(corridas.length, 'o horário', 'os horários')} de embarque` : ''}.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Avisar', onPress: async () => {
        setEnviando(true);
        try {
          await api.post('/app-motorista/corridas/avisar', {
            ids: corridas.map(c => c.id),
            embarques: corridas.map(c => ({ corridaId: c.id, horario: (horarios[c.id] || '').trim() })),
          });
          Alert.alert('Confirmado', `${plural(corridas.length, 'Corrida confirmada', 'Corridas confirmadas')}. O aviso sai no grupo em instantes.`);
          navigation.goBack();
        } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.')); }
        finally { setEnviando(false); }
      } },
    ]);
  };

  return (
    <TelaComTeclado>
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={estilos.titulo}>{ida ? 'Ida' : 'Volta'} · escala de {rotuloDoDia(deIso(data))}</Text>
        <View style={estilos.destaque} />
        <Text style={estilos.nota}>Digite só os números do embarque de cada passageiro: o "h" entra sozinho (0350 → 03h50). {ida ? 'Na ida é obrigatório.' : 'Na volta é opcional.'}</Text>
        {carregando && <ActivityIndicator style={{ marginTop: 30 }} color={CORES.tinta} />}
        {!carregando && corridas.length === 0 && <Text style={estilos.vazio}>Todos os passageiros já foram avisados.</Text>}
        {corridas.map(c => (
          <View key={c.id} style={estilos.linha}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.nome}>{c.passageiro.nome}</Text>
              <ComIcone icone={Clock} texto={c.horarioDesejado ? `Chegada ${horario(c.horarioDesejado)}` : 'Sem horário de chegada'} />
              {!!c.passageiro.endereco && <ComIcone icone={MapPin} texto={c.passageiro.endereco} />}
            </View>
            <TextInput style={[local.horario, !!horarios[c.id] && !horarioCompleto(horarios[c.id]) && local.horarioIncompleto]}
              value={horarios[c.id] ?? ''} placeholder="00h00" placeholderTextColor={CORES.apagado}
              keyboardType="number-pad" maxLength={5}
              onChangeText={texto => setHorarios(atual => ({ ...atual, [c.id]: mascaraDeHorario(texto) }))} />
          </View>
        ))}
      </ScrollView>
      {corridas.length > 0 && (
        <BarraInferior>
          <Botao titulo="Avisar no grupo" icone={Megaphone} onPress={enviar} carregando={enviando} desativado={!liberado} style={{ flex: 1 }} />
        </BarraInferior>
      )}
    </TelaComTeclado>
  );
}

const local = StyleSheet.create({
  horarioIncompleto: { borderColor: CORES.alerta, backgroundColor: '#FFFBEB' },
  horario: { width: 84, textAlign: 'center', fontSize: 18, fontWeight: '800', color: CORES.tinta, backgroundColor: CORES.fundo, borderWidth: 1, borderColor: CORES.borda, borderRadius: 12, paddingVertical: 10 },
});
