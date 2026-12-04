import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * API do back-end (pelo Nginx/ngrok). No build instalável a URL vem do eas.json;
 * no Expo em desenvolvimento, do .env (EXPO_PUBLIC_API_URL).
 */
export const CHAVE_DO_TOKEN = 'token_motorista';

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
});

api.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem(CHAVE_DO_TOKEN);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let aoExpirarSessao: (() => void) | null = null;
/** O App avisa aqui o que fazer quando a sessão expira (volta para o login). */
export function quandoASessaoExpirar(acao: () => void) {
  aoExpirarSessao = acao;
}

api.interceptors.response.use(
  resposta => resposta,
  erro => {
    if (erro?.response?.status === 401 && !String(erro.config?.url || '').includes('/login')) aoExpirarSessao?.();
    return Promise.reject(erro);
  },
);

export function mensagemDeErro(erro: any, padrao: string): string {
  if (!erro?.response) return 'Sem conexão com o servidor. Verifique a internet.';
  return erro.response.data?.erro || erro.response.data?.message || padrao;
}

export default api;
