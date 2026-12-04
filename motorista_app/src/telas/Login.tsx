import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Text, TextInput, TouchableOpacity, View, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { CHAVE_DO_TOKEN, mensagemDeErro } from '../api';
import { useSessao } from '../sessao';
import { DOURADO, estilos, PRETO } from '../tema';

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
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[estilos.tela, local.centro]}>
      <View style={local.caixa}>
        <Text style={local.marca}>MOOVE</Text>
        <Text style={estilos.titulo}>App do motorista</Text>
        <View style={estilos.destaque} />
        <Text style={estilos.nota}>Entre com o seu WhatsApp e a senha que o administrador passou.</Text>

        <Text style={local.rotulo}>WhatsApp</Text>
        <TextInput style={local.campo} value={telefone} onChangeText={setTelefone} keyboardType="phone-pad" placeholder="Ex: 44999998888" placeholderTextColor="#999" />

        <Text style={local.rotulo}>Senha</Text>
        <TextInput style={local.campo} value={senha} onChangeText={setSenha} secureTextEntry placeholder="Senha do app" placeholderTextColor="#999" onSubmitEditing={entrar} />

        <TouchableOpacity style={[estilos.botao, { marginTop: 10 }]} onPress={entrar} disabled={entrando}>
          {entrando ? <ActivityIndicator color="#FFF" /> : <Text style={estilos.textoBotao}>ENTRAR</Text>}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const local = StyleSheet.create({
  centro: { justifyContent: 'center' },
  caixa: { padding: 28 },
  marca: { color: DOURADO, fontWeight: '900', letterSpacing: 4, marginBottom: 6 },
  rotulo: { color: '#999', fontSize: 11, fontWeight: '800', marginTop: 18, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 },
  campo: { backgroundColor: '#F8F9FA', color: PRETO, padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#EEE', fontSize: 16 },
});
