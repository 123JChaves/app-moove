import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CORES } from './src/tema';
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
import LiberarTela from './src/telas/Liberar';
import type { Turno } from './src/tipos';

export type Telas = {
  Login: undefined;
  Inicio: { aba?: 'dia' | 'disponiveis' | 'relatorio' } | undefined;
  Embarques: { data: string; turno: Turno; ids?: number[] };
  Bloquinho: { rotaId?: number; data?: string; turno: Turno; titulo: string; viagem?: number; viagemId?: number };
  Liberar: { escala: string; turno: Turno; rotaId: number; titulo: string };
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
    return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color={CORES.tinta} /></View>;
  }

  return (
    <SafeAreaProvider>
    <Sessao.Provider value={{ motorista, entrou: setMotorista, sair }}>
      <StatusBar style="light" />
      <NavigationContainer ref={navegacao}>
        <Pilha.Navigator screenOptions={{
          headerTitleStyle: { fontWeight: '900', color: '#FFFFFF' },
          headerStyle: { backgroundColor: CORES.tinta },
          headerShadowVisible: false,
          headerTintColor: '#FFFFFF',
          contentStyle: { backgroundColor: CORES.fundo },
        }}>
          {motorista ? (
            <>
              <Pilha.Screen name="Inicio" component={Inicio} options={{ title: 'Moove' }} />
              <Pilha.Screen name="Embarques" component={Embarques} options={{ title: 'Avisar no grupo' }} />
              <Pilha.Screen name="Bloquinho" component={BloquinhoTela} options={{ title: 'Bloquinho de atendimento' }} />
              <Pilha.Screen name="Liberar" component={LiberarTela} options={{ title: 'Liberar passageiros' }} />
            </>
          ) : (
            <Pilha.Screen name="Login" component={Login} options={{ headerShown: false }} />
          )}
        </Pilha.Navigator>
      </NavigationContainer>
    </Sessao.Provider>
    </SafeAreaProvider>
  );
}
