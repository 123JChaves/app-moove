import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import api from './api';

/**
 * Push com som: canal "corridas" (importância máxima, som padrão) e registro
 * do token no back-end. No Expo Go o push não funciona: use o app instalado (EAS).
 */
export const CANAL = 'corridas';
export type TelaDoPush = 'dia' | 'disponiveis';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function prepararNotificacoes(): Promise<string | null> {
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
    return 'Não foi possível ativar o push neste aparelho (no Expo Go ele não funciona).';
  }
}

export async function desativarPush(): Promise<void> {
  try { await api.put('/app-motorista/push-token', { token: null }); } catch { /* sem conexão: segue o logout */ }
}

/** Ao tocar no aviso, abre a tela indicada pelo back-end. */
export function aoTocarNoAviso(abrir: (tela: TelaDoPush) => void): () => void {
  const assinatura = Notifications.addNotificationResponseReceivedListener(resposta => {
    const tela = (resposta.notification.request.content.data as any)?.tela;
    abrir(tela === 'disponiveis' ? 'disponiveis' : 'dia');
  });
  return () => assinatura.remove();
}
