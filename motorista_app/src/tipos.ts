export type Situacao = 'NORMAL' | 'DISPONIVEL' | 'ASSUMIDA' | 'ATENDIDA_CENTRAL' | 'NAO_ATENDIDA';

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
  /** Viagem (rota realizada) em que o motorista colocou a corrida; null enquanto não confirmada. */
  viagem: { id: number; numero: number } | null;
  passageiro: { id: number; nome: string; endereco: string | null };
  rota: { id: number; ordem: string; nome: string; tipo: string } | null;
  motorista: { id: number; nome: string } | null;
  /** O admin compilou esta corrida (de outra rota) numa rota sua; vem no cartão dela, na posição escolhida. */
  compiladaNaRotaId?: number | null;
  /** O admin criou esta corrida sem o passageiro ter pedido (no bloquinho sai sem ✅). */
  criadaPeloAdmin?: boolean;
}

export interface MinhaRota {
  rota: { id: number; ordem: string; nome: string; horario: string; tipo: string };
  /** Dia em que a rota roda (tarde = dia da escala; madrugada = dia seguinte). */
  dataViagem: string;
  situacao: 'RESPONSAVEL' | 'ASSUMIDA' | 'LIBERADA';
  corridas: Corrida[];
}

export type Turno = 'IDA' | 'VOLTA';

export interface MinhaViagem {
  id: number;
  numero: number;
  dataViagem: string;
  rotas: string[];
  compilada: boolean;
  passageiros: number;
  enderecos: number;
}

export interface MeuDia {
  /** Dia da escala. */
  data: string;
  execucaoTarde: string;
  execucaoMadrugada: string;
  tipoTurno: Turno;
  rotas: MinhaRota[];
  avulsas: Corrida[];
  viagens: MinhaViagem[];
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
  rota?: string | null;
  horario?: string | null;
}

export interface Bloquinho {
  rota: { id: number; ordem: string; nome: string; horario: string; tipo: string };
  dataViagem: string;
  tipoTurno: Turno;
  numeroViagem: number;
  viagens: { numero: number; passageiros: number }[];
  passageiros: PassageiroDoBloquinho[];
  enviosHoje: number;
  enviosPorDia: number;
  compilada?: boolean;
  viagemId?: number;
}

export interface MotoristaLogado {
  id: number;
  nome: string;
  /** Disponível = recebe os push. */
  disponivel?: boolean;
}

export interface ViagemDoRelatorio {
  id: number;
  numero: number;
  dividida: boolean;
  tipoTurno: Turno;
  rota: string | null;
  tipoDaRota: string | null;
  passageiros: { corridaId: number; nome: string; horarioEmbarque: string | null; naoCompareceu: boolean }[];
  valor: number | null;
}

export interface Relatorio {
  de: string;
  ate: string;
  dias: { data: string; viagens: ViagemDoRelatorio[]; total: number }[];
  viagens: number;
  corridas: number;
  total: number;
  semValor: number;
}
