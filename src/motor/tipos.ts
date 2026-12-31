/** Tipos centrais do jogo. Tudo aqui é serializável em JSON. */

/** 0 = cima, 1 = direita, 2 = baixo, 3 = esquerda. */
export type Direcao = 0 | 1 | 2 | 3;

export interface Van {
  /** Índice da van em `fase.vans`. */
  id: number;
  cor: number;
  dir: Direcao;
  /** Célula do canto superior esquerdo ocupada pela van. */
  x: number;
  y: number;
  tam: 2 | 3;
  /** Cor escondida até o caminho ficar livre. */
  oculta?: boolean;
  /** Só pode sair depois que esse número de vans tiver partido. */
  tranca?: number;
}

export interface Fase {
  /** Versão do gerador que criou a fase. */
  versao: number;
  semente: string;
  cols: number;
  lins: number;
  vagas: number;
  /** Células com canteiros fixos: nenhuma van estaciona nem passa por elas. */
  canteiros: number[];
  vans: Van[];
  /** Cores das flores, da frente para o fim. */
  fila: number[];
  /** Quantas flores da fila são visíveis. 0 = todas. */
  visiveis: number;
}

export interface VanEstacionada {
  van: number;
  flores: number;
  /** Ordem de chegada: menor = estacionou primeiro. */
  ordem: number;
}

export type Resultado = 'jogando' | 'vitoria' | 'derrota';
export type MotivoDerrota = 'vagas' | 'presas';

export interface Estado {
  /** `true` quando a van já saiu do pátio. */
  fora: boolean[];
  reveladas: boolean[];
  /** Vagas físicas; `null` = livre. */
  vagas: (VanEstacionada | null)[];
  /** Próxima flor da fila. */
  pos: number;
  partidas: number;
  jogadas: number;
  resultado: Resultado;
  motivo: MotivoDerrota | null;
}

export type Evento =
  | { tipo: 'saiu'; van: number; vaga: number }
  | { tipo: 'embarcou'; van: number; vaga: number; cor: number; flores: number }
  | { tipo: 'partiu'; van: number; vaga: number }
  | { tipo: 'destrancou'; van: number }
  | { tipo: 'revelou'; van: number }
  | { tipo: 'vitoria' }
  | { tipo: 'derrota'; motivo: MotivoDerrota };

export type Recusa =
  | { motivo: 'bloqueada'; bloqueios: number[] }
  | { motivo: 'trancada'; faltam: number; bloqueios: number[] }
  | { motivo: 'indisponivel' };

export type RespostaJogada =
  | { ok: true; estado: Estado; eventos: Evento[] }
  | { ok: false; recusa: Recusa };
