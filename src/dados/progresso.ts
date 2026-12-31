/** Formato do que é salvo, valores iniciais, migração e validação. Sem DOM. */
import { DIFICULDADES, ECONOMIA, type Dificuldade } from '../config/balanceamento';
import type { Estado, Fase } from '../motor/tipos';
import { validarFase } from '../motor/motor';

export const VERSAO_DADOS = 2;

export type Modo = 'jornada' | 'desafio' | 'zen' | 'impossivel';
export type SituacaoPartida = 'jogando' | 'derrota' | 'semTentativas' | 'vitoria';

export interface Premio {
  base: number;
  semAjuda: number;
  sequencia: number;
  total: number;
  /** Bilhete novo ou flor rara extra a cada 5 fases. */
  bilhete: boolean;
  florRara: boolean;
}

export interface Partida {
  modo: Modo;
  /** Número da fase (Jornada), ou o que define a dificuldade nos outros modos. */
  numero: number;
  variante: number;
  /** Data local do desafio, `AAAA-MM-DD`. */
  data: string | null;
  fase: Fase;
  assinatura: string;
  /** Só nos gigantes: a solução provada, para a dica. */
  solucao: number[];
  /** Medidas de dificuldade, exibidas só na tela de teste. */
  medidas: Record<string, number>;
  ritmo: string;
  mecanicas: string[];
  estado: Estado;
  /** Situações anteriores, para desfazer. */
  historico: Estado[];
  tentativas: number;
  tentativasUsadas: number;
  vagaExtra: boolean;
  usouAjuda: boolean;
  /** Van destacada por uma dica já paga. */
  dica: number | null;
  /** Desafio continuado de graça depois das tentativas: prêmio menor. */
  repescagem: boolean;
  situacao: SituacaoPartida;
  premio: Premio | null;
}

export type TipoItem = 'vans' | 'patios' | 'flores';

export interface Progresso {
  versao: number;
  /** Id aleatório: só serve para sortear as fases. */
  jogador: string;
  moedas: number;
  /** Próxima fase da Jornada a vencer. */
  fase: number;
  variante: number;
  sequencia: number;
  assinaturas: string[];
  partidas: Record<Modo, Partida | null>;
  zenIndice: number;
  /** Próximo nível do modo Impossível, e quantas vezes ela trocou o pátio dele. */
  nivelImpossivel: number;
  varianteImpossivel: number;
  /** Último dia em que cada prêmio diário foi recebido. */
  ultimoPresente: string;
  ultimoDesafio: string;
  bilhetesAbertos: number;
  itens: Record<TipoItem, string[]>;
  usando: Record<TipoItem, string>;
  conquistas: string[];
  estatisticas: Estatisticas;
  config: Config;
  visto: string[];
}

export interface Estatisticas {
  vitorias: number;
  chefes: number;
  derrotas: number;
  semAjuda: number;
  dePrimeira: number;
  naUltima: number;
  melhorSequencia: number;
  jogadas: number;
  flores: number;
  vans: number;
  desafios: number;
  zen: number;
  impossiveis: number;
  desfazer: number;
  dicas: number;
  vagasExtras: number;
  moedasGanhas: number;
  moedasGastas: number;
}

export interface Config {
  som: boolean;
  vibracao: boolean;
  musica: boolean;
  rapido: boolean;
  menosMovimento: boolean;
  dificuldade: Dificuldade;
}

export function progressoNovo(jogador: string): Progresso {
  return {
    versao: VERSAO_DADOS,
    jogador,
    moedas: ECONOMIA.moedasIniciais,
    fase: 1,
    variante: 0,
    sequencia: 0,
    assinaturas: [],
    partidas: { jornada: null, desafio: null, zen: null, impossivel: null },
    zenIndice: 0,
    nivelImpossivel: 1,
    varianteImpossivel: 0,
    ultimoPresente: '',
    ultimoDesafio: '',
    bilhetesAbertos: 0,
    itens: { vans: ['classica'], patios: ['pedra'], flores: ['natural'] },
    usando: { vans: 'classica', patios: 'pedra', flores: 'natural' },
    conquistas: [],
    estatisticas: {
      vitorias: 0, chefes: 0, derrotas: 0, semAjuda: 0, dePrimeira: 0, naUltima: 0, melhorSequencia: 0, jogadas: 0,
      flores: 0, vans: 0, desafios: 0, zen: 0, impossiveis: 0, desfazer: 0, dicas: 0, vagasExtras: 0, moedasGanhas: 0, moedasGastas: 0,
    },
    config: { som: true, vibracao: true, musica: false, rapido: false, menosMovimento: false, dificuldade: 'normal' },
    visto: [],
  };
}

type Solto = Record<string, unknown>;

/** Cada entrada leva os dados de uma versão para a seguinte. Nunca remova entradas antigas. */
const MIGRACOES: Record<number, (d: Solto) => Solto> = {
  // v1 guardava a lista de desafios concluídos; a v2 guarda só o último dia.
  1: (d) => {
    const { desafiosConcluidos, ...resto } = d;
    const dias = Array.isArray(desafiosConcluidos) ? desafiosConcluidos.filter((x) => typeof x === 'string').sort() : [];
    return { ...resto, ultimoDesafio: dias[dias.length - 1] ?? '', versao: 2 };
  },
};

const ehObjeto = (x: unknown): x is Solto => typeof x === 'object' && x !== null && !Array.isArray(x);
const inteiro = (x: unknown, padrao: number, min = 0, max = 1e9): number =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.floor(x))) : padrao;
const texto = (x: unknown, padrao: string): string => (typeof x === 'string' ? x : padrao);
const textos = (x: unknown): string[] => (Array.isArray(x) ? x.filter((t): t is string => typeof t === 'string') : []);
const dia = (x: unknown): string => (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : '');

const LADO_MAXIMO = 40;
const VANS_MAXIMO = 200;

/**
 * Num pátio gigante o histórico guarda mais de cem situações com mais de cem
 * vans. As listas de sim ou não viram texto ("0110") só no que vai para o disco.
 */
const apertar = (e: Estado): Solto => ({ ...e, fora: bits(e.fora), reveladas: bits(e.reveladas) });
const bits = (l: boolean[]): string => l.map((b) => (b ? '1' : '0')).join('');
const soltar = (e: unknown): unknown => {
  if (!ehObjeto(e)) return e;
  const lista = (x: unknown): unknown => (typeof x === 'string' ? [...x].map((b) => b === '1') : x);
  return { ...e, fora: lista(e.fora), reveladas: lista(e.reveladas) };
};
/** Forma gravada do progresso; `lerProgresso` entende esta e a antiga. */
export function paraGuardar(p: Progresso): unknown {
  const partidas = Object.entries(p.partidas).map(([modo, x]) => [modo, x && { ...x, estado: apertar(x.estado), historico: x.historico.map(apertar) }]);
  return { ...p, partidas: Object.fromEntries(partidas) };
}

function estadoValido(e: unknown, fase: Fase): e is Estado {
  if (!ehObjeto(e)) return false;
  const n = fase.vans.length;
  return Array.isArray(e.fora) && e.fora.length === n && Array.isArray(e.reveladas) && e.reveladas.length === n &&
    Array.isArray(e.vagas) && e.vagas.length >= fase.vagas && e.vagas.length <= fase.vagas + 1 &&
    e.vagas.every((v) => v === null || (ehObjeto(v) && typeof v.van === 'number' && v.van >= 0 && v.van < n && typeof v.flores === 'number' && typeof v.ordem === 'number')) &&
    typeof e.pos === 'number' && e.pos >= 0 && e.pos <= fase.fila.length && typeof e.partidas === 'number' && typeof e.jogadas === 'number' &&
    ['jogando', 'vitoria', 'derrota'].includes(e.resultado as string);
}

/** Confere a partida inteira; qualquer incoerência devolve `null` e a fase é gerada de novo. */
function partidaValida(bruta: unknown, modo: Modo): Partida | null {
  if (!ehObjeto(bruta) || !ehObjeto(bruta.fase)) return null;
  const x: Solto = { ...bruta, estado: soltar(bruta.estado), historico: Array.isArray(bruta.historico) ? bruta.historico.map(soltar) : null };
  const f = x.fase as unknown as Fase;
  const formaOk = Number.isInteger(f.cols) && Number.isInteger(f.lins) && f.cols > 0 && f.lins > 0 && f.cols <= LADO_MAXIMO && f.lins <= LADO_MAXIMO &&
    Number.isInteger(f.vagas) && f.vagas >= 1 && f.vagas <= 6 && Array.isArray(f.canteiros) && Array.isArray(f.vans) && f.vans.length > 0 && f.vans.length <= VANS_MAXIMO &&
    Array.isArray(f.fila) && f.fila.every((c) => Number.isInteger(c) && c >= 0 && c < 8) && typeof f.visiveis === 'number' &&
    f.vans.every((v) => ehObjeto(v) && [0, 1, 2, 3].includes(v.dir) && [2, 3].includes(v.tam) && Number.isInteger(v.x) && Number.isInteger(v.y) && Number.isInteger(v.cor) && v.cor >= 0 && v.cor < 8);
  if (!formaOk || validarFase(f) !== null || !estadoValido(x.estado, f)) return null;
  if (!Array.isArray(x.historico) || !x.historico.every((h) => estadoValido(h, f))) return null;
  if (!['jogando', 'derrota', 'semTentativas', 'vitoria'].includes(x.situacao as string)) return null;
  if (x.situacao === 'vitoria' && !ehObjeto(x.premio)) return null;
  return {
    modo,
    numero: inteiro(x.numero, 1, 1),
    variante: inteiro(x.variante, 0),
    data: dia(x.data) || null,
    fase: f,
    assinatura: texto(x.assinatura, ''),
    solucao: Array.isArray(x.solucao) && x.solucao.every((v) => Number.isInteger(v) && v >= 0 && v < f.vans.length) ? (x.solucao as number[]) : [],
    medidas: ehObjeto(x.medidas) ? (x.medidas as Record<string, number>) : {},
    ritmo: texto(x.ritmo, 'normal'),
    mecanicas: textos(x.mecanicas),
    estado: x.estado,
    historico: x.historico as Estado[],
    tentativas: inteiro(x.tentativas, ECONOMIA.tentativas, 0, 99),
    tentativasUsadas: inteiro(x.tentativasUsadas, 0),
    vagaExtra: x.vagaExtra === true,
    usouAjuda: x.usouAjuda === true,
    dica: typeof x.dica === 'number' && x.dica >= 0 && x.dica < f.vans.length ? x.dica : null,
    repescagem: x.repescagem === true,
    situacao: x.situacao as SituacaoPartida,
    premio: ehObjeto(x.premio) ? (x.premio as unknown as Premio) : null,
  };
}

/** Migra e saneia qualquer dado lido. `null` = irrecuperável. */
export function lerProgresso(x: unknown): Progresso | null {
  if (!ehObjeto(x) || typeof x.versao !== 'number' || typeof x.jogador !== 'string' || !x.jogador) return null;
  let d = x;
  while ((d.versao as number) < VERSAO_DADOS) {
    const m = MIGRACOES[d.versao as number];
    if (!m) return null;
    d = m(d);
  }
  const p = progressoNovo(d.jogador as string);
  const partidas = ehObjeto(d.partidas) ? d.partidas : {};
  const est = ehObjeto(d.estatisticas) ? d.estatisticas : {};
  const cfg = ehObjeto(d.config) ? d.config : {};
  const itens = ehObjeto(d.itens) ? d.itens : {};
  const usando = ehObjeto(d.usando) ? d.usando : {};
  p.versao = d.versao as number;
  p.moedas = inteiro(d.moedas, p.moedas);
  p.fase = inteiro(d.fase, 1, 1);
  p.variante = inteiro(d.variante, 0);
  p.sequencia = inteiro(d.sequencia, 0);
  p.assinaturas = textos(d.assinaturas);
  p.partidas = {
    jornada: partidaValida(partidas.jornada, 'jornada'),
    desafio: partidaValida(partidas.desafio, 'desafio'),
    zen: partidaValida(partidas.zen, 'zen'),
    impossivel: partidaValida(partidas.impossivel, 'impossivel'),
  };
  p.nivelImpossivel = inteiro(d.nivelImpossivel, 1, 1);
  p.varianteImpossivel = inteiro(d.varianteImpossivel, 0);
  p.zenIndice = inteiro(d.zenIndice, 0);
  p.ultimoPresente = dia(d.ultimoPresente);
  p.ultimoDesafio = dia(d.ultimoDesafio);
  p.bilhetesAbertos = inteiro(d.bilhetesAbertos, 0);
  for (const t of ['vans', 'patios', 'flores'] as const) {
    p.itens[t] = [...new Set([...p.itens[t], ...textos(itens[t])])];
    const u = texto(usando[t], p.usando[t]);
    if (p.itens[t].includes(u)) p.usando[t] = u;
  }
  p.conquistas = [...new Set(textos(d.conquistas))];
  for (const k of Object.keys(p.estatisticas) as (keyof Estatisticas)[]) p.estatisticas[k] = inteiro(est[k], 0);
  for (const k of ['som', 'vibracao', 'musica', 'rapido', 'menosMovimento'] as const) if (typeof cfg[k] === 'boolean') p.config[k] = cfg[k];
  // Quem já jogava antes de existir a escolha fica na normal.
  if (DIFICULDADES.includes(cfg.dificuldade as Dificuldade)) p.config.dificuldade = cfg.dificuldade as Dificuldade;
  p.visto = [...new Set(textos(d.visto))];
  return p;
}
