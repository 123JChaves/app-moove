import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import api from './api';

/**
 * Push com som: canal "corridas" (importância máxima, som padrão) e registro
 * do token no back-end. O Expo Go não traz o módulo nativo de push: lá o app
 * abre normalmente e só o push fica desligado (use o app instalado pelo EAS).
 */
export const CANAL = 'corridas';
export type TelaDoPush = 'dia' | 'disponiveis';

type ModuloDePush = typeof import('expo-notifications');

/** Três formas de detectar o Expo Go (a oficial e duas de reserva). */
function estaNoExpoGo(): boolean {
  try { if (isRunningInExpoGo()) return true; } catch { /* versão sem a função */ }
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient || (Constants as any).appOwnership === 'expo';
}
const noExpoGo = estaNoExpoGo();
let modulo: ModuloDePush | null | undefined;

/** Carrega o expo-notifications só fora do Expo Go (carregar no Expo Go derruba o app). */
function notificacoes(): ModuloDePush | null {
  if (modulo !== undefined) return modulo;
  if (noExpoGo) return (modulo = null);
  try {
    modulo = require('expo-notifications') as ModuloDePush;
    modulo.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
  } catch {
    modulo = null;
  }
  return modulo;
}

export async function prepararNotificacoes(): Promise<string | null> {
  const Notifications = notificacoes();
  if (!Notifications) return 'No Expo Go o push não funciona: use o app instalado para ouvir os avisos.';

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Corridas',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 300, 200, 300],
      lightColor: '#D4AF37',
    });
  }
  if (!Device.isDevice) return 'O push só funciona no celular.';

  const atual = await Notifications.getPermissionsAsync();
  const permissao = atual.granted ? atual : await Notifications.requestPermissionsAsync();
  if (!permissao.granted) return 'Notificações bloqueadas. Libere nas configurações do celular para ouvir os avisos.';

  const projectId = (Constants.expoConfig?.extra as any)?.eas?.projectId || (Constants as any).easConfig?.projectId;
  if (!projectId) return 'App sem projeto EAS: o push só funciona no app instalado.';

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.put('/app-motorista/push-token', { token });
    return null;
  } catch {
    return 'Não foi possível ativar o push neste aparelho.';
  }
}

export async function desativarPush(): Promise<void> {
  if (!notificacoes()) return;
  try { await api.put('/app-motorista/push-token', { token: null }); } catch { /* sem conexão: segue o logout */ }
}

/** Ao tocar no aviso, abre a tela indicada pelo back-end. */
export function aoTocarNoAviso(abrir: (tela: TelaDoPush) => void): () => void {
  const Notifications = notificacoes();
  if (!Notifications) return () => {};
  const assinatura = Notifications.addNotificationResponseReceivedListener(resposta => {
    const tela = (resposta.notification.request.content.data as any)?.tela;
    abrir(tela === 'disponiveis' ? 'disponiveis' : 'dia');
  });
  return () => assinatura.remove();
}
