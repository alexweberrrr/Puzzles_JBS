/**
 * TODOS os números de equilíbrio do jogo ficam aqui.
 * Mudou algo em DIFICULDADE? Aumente VERSAO_GERADOR e rode `npm run fases`.
 */

/** Muda quando a mesma semente passaria a gerar outra fase. Partidas em andamento não são afetadas. */
export const VERSAO_GERADOR = 3;

export type Ritmo = 'tutorial' | 'respiro' | 'normal' | 'intensa' | 'chefe';
export type Mecanica = 'oculta' | 'trancada' | 'neblina';

export interface Faixa {
  nome: string;
  de: number;
  ate: number;
  cols: number;
  lins: number;
  vans: [number, number];
  cores: [number, number];
  vagas: number;
}

/** Tamanho das fases. `vagas` é o padrão da faixa; as exceções estão em `vagasDaFase`. */
export const FAIXAS: Faixa[] = [
  { nome: '1-3', de: 1, ate: 3, cols: 5, lins: 6, vans: [5, 8], cores: [3, 3], vagas: 5 },
  { nome: '4-10', de: 4, ate: 10, cols: 6, lins: 7, vans: [11, 14], cores: [4, 5], vagas: 5 },
  { nome: '11-30', de: 11, ate: 30, cols: 7, lins: 8, vans: [14, 19], cores: [5, 6], vagas: 4 },
  { nome: '31-60', de: 31, ate: 60, cols: 7, lins: 9, vans: [17, 22], cores: [6, 7], vagas: 4 },
  { nome: '61-100', de: 61, ate: 100, cols: 8, lins: 10, vans: [21, 27], cores: [7, 8], vagas: 4 },
  { nome: '101+', de: 101, ate: Infinity, cols: 8, lins: 10, vans: [20, 28], cores: [7, 8], vagas: 4 },
];

/** Alvos de chance de vitória dos robôs, [mínimo, máximo], por faixa e ritmo. */
export interface Alvo {
  aleatorio: number;
  guloso: [number, number];
  cuidadoso: [number, number];
  /** Decisões críticas num caminho vencedor típico. */
  criticas: number;
  /** Decisões críticas até no caminho vencedor mais fácil. */
  criticasMin: number;
  /** Maior sequência aceitável de turnos com uma única jogada. */
  semEscolha: number;
  ocupacao: number;
}

type AlvosDaFaixa = Record<Exclude<Ritmo, 'tutorial'>, Alvo>;

const alvo = (aleatorio: number, guloso: [number, number], cuidadoso: [number, number],
  criticas: number, criticasMin: number, semEscolha: number, ocupacao = 0.62): Alvo =>
  ({ aleatorio, guloso, cuidadoso, criticas, criticasMin, semEscolha, ocupacao });

export const ALVOS: Record<string, AlvosDaFaixa> = {
  '4-10': {
    respiro: alvo(0.22, [0.35, 0.6], [0.85, 1], 1, 0, 4),
    normal: alvo(0.15, [0.2, 0.5], [0.8, 1], 2, 0, 4),
    intensa: alvo(0.08, [0.1, 0.35], [0.75, 1], 2.5, 1, 4),
    chefe: alvo(0.03, [0, 0.12], [0.45, 0.95], 4, 2, 3),
  },
  '11-30': {
    respiro: alvo(0.05, [0.25, 0.45], [0.8, 1], 3, 1, 4),
    normal: alvo(0.03, [0.12, 0.3], [0.7, 1], 4, 2, 4),
    intensa: alvo(0.01, [0.04, 0.18], [0.55, 0.95], 5, 3, 3),
    chefe: alvo(0.002, [0, 0.04], [0.3, 0.8], 6, 5, 3),
  },
  '31-60': {
    respiro: alvo(0.02, [0.12, 0.24], [0.75, 1], 4, 2, 4),
    normal: alvo(0.01, [0.05, 0.16], [0.6, 1], 6, 3, 4),
    intensa: alvo(0.002, [0.01, 0.08], [0.5, 0.9], 7, 4, 3),
    chefe: alvo(0.0005, [0, 0.015], [0.25, 0.7], 8, 6, 3),
  },
  '61-100': {
    respiro: alvo(0.005, [0.1, 0.22], [0.7, 1], 6, 3, 4),
    normal: alvo(0.002, [0.03, 0.12], [0.55, 0.95], 7, 4, 4),
    intensa: alvo(0.0005, [0.005, 0.06], [0.45, 0.85], 9, 5, 3),
    chefe: alvo(0.0001, [0, 0.01], [0.2, 0.65], 10, 7, 3),
  },
  '101+': {
    respiro: alvo(0.005, [0.08, 0.2], [0.7, 1], 6, 3, 4),
    normal: alvo(0.002, [0.03, 0.12], [0.55, 0.95], 7, 4, 4),
    intensa: alvo(0.0005, [0.005, 0.06], [0.45, 0.85], 9, 5, 3),
    chefe: alvo(0.0001, [0, 0.01], [0.2, 0.65], 10, 7, 3),
  },
};

/**
 * Dificuldade escolhida pela jogadora. `normal` é exatamente a tabela acima.
 * As outras partem dela; as fases 1 a 3 (tutorial) e o desafio do dia não mudam.
 */
export type Dificuldade = 'tranquila' | 'normal' | 'dificil';
export const DIFICULDADES: Dificuldade[] = ['tranquila', 'normal', 'dificil'];

export interface Nivel {
  /** Multiplica a quantidade de vans. */
  vans: number;
  /** Limites de vagas. */
  vagas: [number, number];
  alvo(a: Alvo, r: Exclude<Ritmo, 'tutorial'>): Alvo;
}
export const NIVEIS: Record<Exclude<Dificuldade, 'normal'>, Nivel> = {
  // Mais folga, mas ainda um puzzle: tocar sem pensar continua perdendo na maioria das vezes.
  tranquila: {
    vans: 0.85,
    vagas: [5, 5],
    alvo: (a, r) => ({
      aleatorio: Math.min(0.4, a.aleatorio * 4 + 0.05),
      guloso: { respiro: [0.5, 0.85], normal: [0.4, 0.75], intensa: [0.3, 0.6], chefe: [0.12, 0.4] }[r] as [number, number],
      cuidadoso: [r === 'chefe' ? 0.8 : 0.92, 1],
      criticas: r === 'chefe' ? 3 : 1, criticasMin: 0, semEscolha: 5, ocupacao: 0.5,
    }),
  },
  // Mesmo tamanho de pátio; o que aperta são as escolhas.
  dificil: {
    vans: 1,
    vagas: [3, 4],
    alvo: (a, r) => ({
      ...a,
      aleatorio: a.aleatorio / 4,
      guloso: [0, a.guloso[1] * 0.45],
      cuidadoso: { respiro: [0.45, 0.8], normal: [0.35, 0.7], intensa: [0.25, 0.6], chefe: [0.12, 0.45] }[r] as [number, number],
      criticas: a.criticas + 2, criticasMin: a.criticasMin + 1,
    }),
  },
};

/** Posição dentro de cada dezena → ritmo. O 0 é o chefe. */
export const RITMO_DA_DEZENA: Exclude<Ritmo, 'tutorial'>[] = [
  'chefe', 'respiro', 'normal', 'normal', 'intensa', 'respiro', 'normal', 'intensa', 'normal', 'intensa',
];

/** Fase em que cada novidade aparece pela primeira vez (sozinha). */
export const ESTREIAS: Record<Mecanica, number> = { oculta: 12, trancada: 22, neblina: 35 };
/** Depois da estreia: chance de uma fase ter alguma novidade, e de combinar duas (só após a fase 35). */
export const CHANCE_NOVIDADE = 0.65;
export const CHANCE_DUPLA = 0.35;
/** Flores visíveis nas fases com neblina. */
export const VISIVEIS_NEBLINA: [number, number] = [9, 12];
/** Chance de 3 vagas em fases normais e intensas da fase 61 em diante. */
export const CHANCE_TRES_VAGAS = 0.2;
/** Chance de um pátio com canteiros da fase 101 em diante. */
export const CHANCE_FORMATO = 0.7;

/**
 * Pátios gigantes: o modo Impossível e o desafio do dia. São grandes demais
 * para a conta exata, então os robôs jogam partidas sorteadas.
 */
export type Gigante = 'desafio' | 'impossivel';
export const GIGANTES = {
  /** Lado do pátio. O do desafio é sorteado pela data; o Impossível cresce 1 a cada `subida` níveis. */
  lado: { desafio: [25, 35], impossivel: [15, 35] } as Record<Gigante, [number, number]>,
  subida: 2,
  /** Vans pelo lado do pátio: [lado, vans], com valores intermediários proporcionais. */
  vans: {
    desafio: [[15, 46], [20, 76], [25, 96], [35, 124]],
    impossivel: [[15, 56], [20, 82], [25, 100], [35, 124]],
  } as Record<Gigante, [number, number][]>,
  vagas: { desafio: 5, impossivel: 4 } as Record<Gigante, number>,
  /** Até este lado, alguns pátios do Impossível têm só 3 vagas. */
  tresVagasAte: 20,
  chanceTresVagas: 0.4,
  cores: { desafio: [5, 6], impossivel: [7, 8] } as Record<Gigante, [number, number]>,
  /** Faixa de vitória buscada, [mínimo, máximo]. Numa partida longa, um erro cedo ainda custa caro. */
  alvo: {
    desafio: { guloso: 0.15, cuidadoso: [0.6, 1], emaranhado: [0.1, 0.35], espera: [0.8, 1] },
    // Quem planeja poucas jogadas à frente quase nunca vence.
    impossivel: { guloso: 0, cuidadoso: [0, 0.09], emaranhado: [0.7, 1], espera: [0.55, 1] },
  } as Record<Gigante, { guloso: number; cuidadoso: [number, number]; /** Quanto as vans se prendem umas às outras. */ emaranhado: [number, number]; /** Quanto as flores de uma van demoram a vir. */ espera: [number, number] }>,
  /** Novidades do Impossível: entram uma por vez a partir destes níveis. */
  estreias: { oculta: 3, trancada: 5, neblina: 8 } as Record<Mecanica, number>,
  candidatas: 14,
  /** O Impossível só aceita pátio que derrota também esta busca, que leva 20 partidas ao mesmo tempo até o fim. */
  feixeEstreito: 20,
  /** Larguras tentadas pela dica quando ela já saiu do caminho provado. */
  feixeDica: [100, 200],
  limiteMs: 12_000,
  partidasGuloso: 30,
  partidasCuidadoso: 12,
  /** Partidas que a dica imagina antes de desistir (sem cobrar). */
  buscaDica: 20,
};

/** Modos em que cada vitória sobe um degrau próprio, fora da Jornada. */
export const TRILHAS = {
  /** Fase de abertura na Jornada. */
  libera: { maratona: 6, relampago: 8, doca: 12 },
  /** Número de fase (que define a dificuldade) a partir do degrau: começo + passo × (degrau - 1). */
  maratona: { comeco: 5, passo: 3, chances: 3, marco: 5 },
  relampago: { comeco: 6, passo: 2, porVan: 7, porVanMin: 4, aperto: 0.1, folga: 10, extra: 30 },
  doca: { comeco: 14, passo: 2, vagas: 3, vans: 23 },
};

export const GERACAO = {
  /** Candidatas testadas antes de aceitar a melhor encontrada. */
  candidatas: 500,
  /** Situações possíveis por candidata; acima disso a fase é aberta demais. */
  situacoes: 14_000,
  /** Segurança para aparelhos lentos: usa a melhor candidata válida até aqui. */
  limiteMs: 8_000,
};

// ---------------------------------------------------------------- economia

export const ECONOMIA = {
  moedasIniciais: 100,
  tentativas: 3,
  ganho: {
    fase: 20,
    chefe: 60,
    semAjuda: 10,
    porSequencia: 5,
    sequenciaMax: 25,
    presenteDiario: 15,
    desafio: 150,
    impossivel: 200,
    maratona: 20,
    /** A cada `TRILHAS.maratona.marco` pátios da mesma corrida. */
    marcoMaratona: 60,
    relampago: 25,
    doca: 45,
    /** Fração do prêmio do desafio depois de esgotar as tentativas e continuar de graça. */
    desafioRepescagem: 0.5,
  },
  /** No desafio do dia o erro pode estar várias jogadas atrás. */
  desfazerDesafio: 10,
  custo: { desfazer: 25, dica: 40, vagaExtra: 80, tentativas: 100, tempo: 40 },
  /** Situações que a dica examina antes de desistir (sem cobrar). */
  buscaDica: 120_000,
} as const;

export const FASE_LIBERA_ZEN = 15;
/** Logo depois do tutorial. */
export const FASE_LIBERA_IMPOSSIVEL = 4;
export const FASES_POR_BILHETE = 5;

// ---------------------------------------------------------------- animação (ms)

export const TEMPO = {
  /** Teto de toda a animação de uma jogada, para nunca esperar mais de 1 s. */
  jogadaMax: 880,
  sair: 260,
  estacionar: 200,
  flor: 90,
  partir: 220,
  /** Multiplicador da velocidade rápida. */
  rapido: 0.5,
  /** Toques guardados enquanto uma animação termina. */
  toquesNaFila: 3,
};
