export type Situacao = 'NORMAL' | 'DISPONIVEL' | 'ASSUMIDA';

export interface Corrida {
  id: number;
  dataViagem: string;
  tipoTurno: 'IDA' | 'VOLTA';
  horarioDesejado: string | null;
  horarioEmbarque: string | null;
  situacao: Situacao;
  confirmada: boolean;
  /** A confirmação já foi avisada no grupo dos passageiros. */
  avisada: boolean;
  /** Pediu, mas não estava no local (❌ no bloquinho). */
  naoCompareceu: boolean;
  passageiro: { id: number; nome: string; endereco: string | null };
  rota: { id: number; ordem: string; nome: string; tipo: string } | null;
  motorista: { id: number; nome: string } | null;
}

export interface MinhaRota {
  rota: { id: number; ordem: string; nome: string; horario: string; tipo: string };
  /** Dia em que a rota roda (tarde = dia da escala; madrugada = dia seguinte). */
  dataViagem: string;
  situacao: 'RESPONSAVEL' | 'ASSUMIDA' | 'LIBERADA';
  corridas: Corrida[];
}

export type Turno = 'IDA' | 'VOLTA';

export interface MeuDia {
  /** Dia da escala. */
  data: string;
  execucaoTarde: string;
  execucaoMadrugada: string;
  tipoTurno: Turno;
  rotas: MinhaRota[];
  avulsas: Corrida[];
}

export interface RotaDisponivel {
  rota: { id: number; ordem: string; nome: string; tipo: string };
  dataViagem: string;
  tipoTurno: 'IDA' | 'VOLTA';
  pedidosEsperando: number;
}

export interface Disponiveis {
  corridas: Corrida[];
  rotas: RotaDisponivel[];
}

export interface PassageiroDoBloquinho {
  passageiroId: number;
  nome: string;
  endereco: string;
  corridaId: number | null;
  naoCompareceu: boolean;
  marcado: boolean;
}

export interface Bloquinho {
  rota: { id: number; ordem: string; nome: string; horario: string; tipo: string };
  dataViagem: string;
  tipoTurno: Turno;
  passageiros: PassageiroDoBloquinho[];
  enviosHoje: number;
  enviosPorDia: number;
}

export interface MotoristaLogado {
  id: number;
  nome: string;
}
