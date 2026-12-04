import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { CHAVE_DO_TOKEN, quandoASessaoExpirar } from './src/api';
import { aoTocarNoAviso, desativarPush } from './src/notificacoes';
import { MotoristaLogado } from './src/tipos';
import { Sessao } from './src/sessao';
import Login from './src/telas/Login';
import Inicio from './src/telas/Inicio';
import Embarques from './src/telas/Embarques';
import BloquinhoTela from './src/telas/Bloquinho';
import type { Turno } from './src/tipos';

export type Telas = {
  Login: undefined;
  Inicio: { aba?: 'dia' | 'disponiveis' } | undefined;
  Embarques: { data: string };
  Bloquinho: { rotaId: number; data: string; turno: Turno; titulo: string };
};

const Pilha = createNativeStackNavigator<Telas>();

export default function App() {
  const [motorista, setMotorista] = useState<MotoristaLogado | null>(null);
  const [carregando, setCarregando] = useState(true);
  const navegacao = useRef<NavigationContainerRef<Telas>>(null);

  const sair = useCallback(async () => {
    await desativarPush();
    await AsyncStorage.removeItem(CHAVE_DO_TOKEN);
    setMotorista(null);
  }, []);

  useEffect(() => {
    quandoASessaoExpirar(() => { AsyncStorage.removeItem(CHAVE_DO_TOKEN); setMotorista(null); });
    (async () => {
      try {
        if (await AsyncStorage.getItem(CHAVE_DO_TOKEN)) setMotorista((await api.get('/app-motorista/eu')).data);
      } catch { /* token vencido: vai para o login */ }
      setCarregando(false);
    })();
    return aoTocarNoAviso(aba => navegacao.current?.navigate('Inicio', { aba }));
  }, []);

  if (carregando) {
    return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color="#111" /></View>;
  }

  return (
    <Sessao.Provider value={{ motorista, entrou: setMotorista, sair }}>
      <StatusBar style="dark" />
      <NavigationContainer ref={navegacao}>
        <Pilha.Navigator screenOptions={{ headerTitleStyle: { fontWeight: '800' } }}>
          {motorista ? (
            <>
              <Pilha.Screen name="Inicio" component={Inicio} options={{ title: 'Moove Motorista' }} />
              <Pilha.Screen name="Embarques" component={Embarques} options={{ title: 'Horários de embarque' }} />
              <Pilha.Screen name="Bloquinho" component={BloquinhoTela} options={{ title: 'Bloquinho de atendimento' }} />
            </>
          ) : (
            <Pilha.Screen name="Login" component={Login} options={{ headerShown: false }} />
          )}
        </Pilha.Navigator>
      </NavigationContainer>
    </Sessao.Provider>
  );
}
