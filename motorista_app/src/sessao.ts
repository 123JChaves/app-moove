import { createContext, useContext } from 'react';
import { MotoristaLogado } from './tipos';

export interface DadosDaSessao {
  motorista: MotoristaLogado | null;
  entrou: (motorista: MotoristaLogado) => void;
  sair: () => Promise<void>;
}

export const Sessao = createContext<DadosDaSessao>({ motorista: null, entrou: () => {}, sair: async () => {} });
export const useSessao = () => useContext(Sessao);
