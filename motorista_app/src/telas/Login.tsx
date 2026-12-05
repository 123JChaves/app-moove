import React, { useState } from 'react';
import { Alert, ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { CHAVE_DO_TOKEN, mensagemDeErro } from '../api';
import { useSessao } from '../sessao';
import { Botao, TelaComTeclado } from '../componentes';
import { KeyRound, Phone } from '../icones';
import { CORES, estilos } from '../tema';

/** Entrada com o telefone do WhatsApp e a senha que o administrador definiu. */
export default function Login() {
  const { entrou } = useSessao();
  const [telefone, setTelefone] = useState('');
  const [senha, setSenha] = useState('');
  const [entrando, setEntrando] = useState(false);

  const entrar = async () => {
    if (!telefone.trim() || !senha) {
      Alert.alert('Atenção', 'Informe o telefone e a senha.');
      return;
    }
    setEntrando(true);
    try {
      const { data } = await api.post('/app-motorista/login', { telefone, senha });
      await AsyncStorage.setItem(CHAVE_DO_TOKEN, data.token);
      entrou(data.motorista);
    } catch (erro) {
      Alert.alert('Não foi possível entrar', mensagemDeErro(erro, 'Tente de novo.'));
    } finally {
      setEntrando(false);
    }
  };

  return (
    <TelaComTeclado style={{ backgroundColor: CORES.cartao }}>
      <ScrollView contentContainerStyle={local.centro} keyboardShouldPersistTaps="handled">
        <Text style={local.marca}>MOOVE</Text>
        <Text style={local.titulo}>Área do motorista</Text>
        <View style={estilos.destaque} />
        <Text style={estilos.nota}>Entre com o seu WhatsApp e a senha que o administrador passou.</Text>

        <Text style={local.rotulo}>WhatsApp</Text>
        <View style={local.caixa}>
          <Phone size={18} color={CORES.suave} strokeWidth={2.2} />
          <TextInput style={local.campo} value={telefone} onChangeText={setTelefone} keyboardType="phone-pad" placeholder="44 99999-8888" placeholderTextColor={CORES.apagado} />
        </View>

        <Text style={local.rotulo}>Senha</Text>
        <View style={local.caixa}>
          <KeyRound size={18} color={CORES.suave} strokeWidth={2.2} />
          <TextInput style={local.campo} value={senha} onChangeText={setSenha} secureTextEntry placeholder="Senha do app" placeholderTextColor={CORES.apagado} onSubmitEditing={entrar} />
        </View>

        <Botao titulo="Entrar" onPress={entrar} carregando={entrando} style={{ marginTop: 24 }} />
      </ScrollView>
    </TelaComTeclado>
  );
}

const local = StyleSheet.create({
  centro: { flexGrow: 1, justifyContent: 'center', padding: 28 },
  marca: { color: CORES.destaque, fontWeight: '900', letterSpacing: 5, fontSize: 13, marginBottom: 6 },
  titulo: { fontSize: 28, fontWeight: '800', color: CORES.tinta, letterSpacing: -0.5 },
  rotulo: { color: CORES.suave, fontSize: 12, fontWeight: '700', marginTop: 20, marginBottom: 6 },
  caixa: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: CORES.fundo, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: '#94A3B8' },
  campo: { flex: 1, color: CORES.tinta, paddingVertical: 14, fontSize: 16 },
});
