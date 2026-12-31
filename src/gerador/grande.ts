/**
 * Fases grandes (mais de 28 vans). O mapa completo de situações não cabe aqui,
 * então os robôs jogam partidas de verdade, sorteadas com semente. As regras são
 * as do motor; os testes conferem uma coisa contra a outra.
 */
import type { Fase } from '../motor/tipos';
import { caminhoDaVan, capacidade, celulasDaVan } from '../motor/motor';
import type { Acaso } from './aleatorio';
import { HORIZONTE } from './robos';

/** Até aqui vale o modelo exato de `grafo.ts`. */
export const LIMITE_EXATO = 28;

export interface ModeloGrande {
  n: number;
  vagas: number;
  cores: Uint8Array;
  cap: Uint8Array;
  tranca: Int16Array;
  oculta: Uint8Array;
  fila: Uint8Array;
  visiveis: number;
  /** Quantas vans prendem cada uma no começo, e quem cada uma prende. */
  presaPor: Int16Array;
  prende: number[][];
}

export interface Lance {
  fora: Uint8Array;
  falta: Int16Array;
  /** Vans sem ninguém no caminho (podem estar trancadas). */
  soltas: number[];
  ids: number[];
  flores: number[];
  pos: number;
  partidas: number;
}

export function criarModeloGrande(fase: Fase, vagas = fase.vagas): ModeloGrande {
  const n = fase.vans.length;
  const ocupante = new Int16Array(fase.cols * fase.lins).fill(-1);
  for (const v of fase.vans) for (const c of celulasDaVan(v)) ocupante[c.y * fase.cols + c.x] = v.id;
  const presaPor = new Int16Array(n);
  const prende: number[][] = Array.from({ length: n }, () => []);
  for (const v of fase.vans) {
    const quem = new Set(caminhoDaVan(v, fase.cols, fase.lins).map((c) => ocupante[c.y * fase.cols + c.x]!).filter((b) => b >= 0));
    presaPor[v.id] = quem.size;
    for (const b of quem) prende[b]!.push(v.id);
  }
  return {
    n, vagas, presaPor, prende,
    cores: Uint8Array.from(fase.vans, (v) => v.cor),
    cap: Uint8Array.from(fase.vans, capacidade),
    tranca: Int16Array.from(fase.vans, (v) => v.tranca ?? 0),
    oculta: Uint8Array.from(fase.vans, (v) => (v.oculta ? 1 : 0)),
    fila: Uint8Array.from(fase.fila),
    visiveis: fase.visiveis,
  };
}

/** Situação com as vans de `fora` já no caminho delas. */
export function lanceDe(m: ModeloGrande, x: { fora: ArrayLike<boolean | number>; ids: number[]; flores: number[]; pos: number; partidas: number }): Lance {
  const fora = Uint8Array.from({ length: m.n }, (_, i) => (x.fora[i] ? 1 : 0));
  const falta = m.presaPor.slice();
  for (let v = 0; v < m.n; v++) if (fora[v]) for (const p of m.prende[v]!) falta[p]!--;
  const soltas: number[] = [];
  for (let v = 0; v < m.n; v++) if (!fora[v] && falta[v] === 0) soltas.push(v);
  return { fora, falta, soltas, ids: x.ids.slice(), flores: x.flores.slice(), pos: x.pos, partidas: x.partidas };
}
export const lanceInicial = (m: ModeloGrande): Lance => lanceDe(m, { fora: [], ids: [], flores: [], pos: 0, partidas: 0 });

export const movimentosDe = (m: ModeloGrande, l: Lance): number[] => l.soltas.filter((v) => l.partidas >= m.tranca[v]!);

export function jogarLance(m: ModeloGrande, l: Lance, v: number): Lance {
  const fora = l.fora.slice();
  const falta = l.falta.slice();
  const soltas = l.soltas.filter((s) => s !== v);
  fora[v] = 1;
  for (const p of m.prende[v]!) if (--falta[p]! === 0 && !fora[p]) soltas.push(p);
  const ids = [...l.ids, v];
  const flores = [...l.flores, 0];
  let { pos, partidas } = l;
  while (pos < m.fila.length) {
    const c = m.fila[pos]!;
    let i = 0;
    while (i < ids.length && m.cores[ids[i]!] !== c) i++;
    if (i === ids.length) break;
    pos++;
    if (++flores[i]! >= m.cap[ids[i]!]!) {
      ids.splice(i, 1);
      flores.splice(i, 1);
      partidas++;
    }
  }
  return { fora, falta, soltas, ids, flores, pos, partidas };
}

export const venceu = (m: ModeloGrande, l: Lance): boolean => l.partidas === m.n;
export const perdeu = (m: ModeloGrande, l: Lance): boolean =>
  !venceu(m, l) && (l.ids.length >= m.vagas || !l.soltas.some((v) => l.partidas >= m.tranca[v]!));

const fimVisivel = (m: ModeloGrande, pos: number): number =>
  Math.min(m.fila.length, pos + (m.visiveis > 0 ? Math.min(HORIZONTE, m.visiveis) : HORIZONTE));

/** Cores que a parte visível da fila vai pedir além do que já cabe nas vans abertas, em ordem. */
function pedidas(m: ModeloGrande, l: Lance): number[] {
  const lugares = new Int16Array(16);
  l.ids.forEach((id, k) => { lugares[m.cores[id]!]! += m.cap[id]! - l.flores[k]!; });
  const r: number[] = [];
  const fim = fimVisivel(m, l.pos);
  for (let p = l.pos; p < fim; p++) {
    const c = m.fila[p]!;
    if (lugares[c]! > 0) lugares[c]!--;
    else if (!r.includes(c)) r.push(c);
  }
  return r;
}

export type Robo = (m: ModeloGrande, l: Lance, mov: number[]) => number[];
export const aleatorio: Robo = (_m, _l, mov) => mov;
export const guloso: Robo = (m, l, mov) => {
  for (const c of pedidas(m, l)) {
    const r = mov.filter((v) => m.cores[v] === c);
    if (r.length) return r;
  }
  return mov;
};

const LARGURA = 6;
const PROFUNDIDADE = 3;

/** As jogadas que valem a pena imaginar: cores pedidas primeiro, soltando mais vans primeiro. */
function promissoras(m: ModeloGrande, l: Lance, mov: number[], conhecida: (v: number) => boolean, largura = LARGURA): number[] {
  const p = pedidas(m, l);
  const nota = (v: number): number => {
    const i = p.indexOf(m.cores[v]!);
    let solta = 0;
    for (const o of m.prende[v]!) if (l.falta[o] === 1) solta++;
    return (i < 0 ? 40 : i * 6) - Math.min(4, solta);
  };
  return mov.filter(conhecida).map((v) => [nota(v), v] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, largura).map((x) => x[1]);
}

function valor(m: ModeloGrande, l: Lance, prof: number, fim: number, conhecida: (v: number) => boolean): number {
  if (venceu(m, l)) return 10_000;
  if (perdeu(m, l)) return -10_000 - prof * 100;
  const base = Math.min(l.pos, fim) + (m.vagas - l.ids.length) * 4;
  if (prof === 0 || l.pos >= fim) return base;
  let melhor = -Infinity;
  for (const v of promissoras(m, l, movimentosDe(m, l), conhecida)) melhor = Math.max(melhor, valor(m, jogarLance(m, l, v), prof - 1, fim, conhecida));
  return melhor === -Infinity ? base : melhor;
}

export const cuidadoso: Robo = (m, l, mov) => {
  const conhecida = (v: number): boolean => !m.oculta[v] || l.falta[v] === 0;
  const fim = fimVisivel(m, l.pos);
  let melhor = -Infinity;
  let r: number[] = [];
  for (const v of promissoras(m, l, mov, conhecida)) {
    const x = valor(m, jogarLance(m, l, v), PROFUNDIDADE - 1, fim, conhecida);
    if (x > melhor) { melhor = x; r = [v]; } else if (x === melhor) r.push(v);
  }
  return r;
};

/** Todas as jogadas, as mais promissoras primeiro. */
export const guiadas = (m: ModeloGrande, l: Lance): number[] => promissoras(m, l, movimentosDe(m, l), () => true, Infinity);

/** Uma partida inteira; devolve quantas vans partiram (igual a `m.n` = vitória). */
export function partida(m: ModeloGrande, robo: Robo, a: Acaso): number {
  let l = lanceInicial(m);
  while (!venceu(m, l) && !perdeu(m, l)) l = jogarLance(m, l, a.escolher(robo(m, l, movimentosDe(m, l))));
  return l.partidas;
}

/** Joga a partir de `l`; devolve as jogadas se vencer. */
export function jogadasDaPartida(m: ModeloGrande, l: Lance, robo: Robo, a: Acaso): number[] | null {
  const r: number[] = [];
  while (!venceu(m, l)) {
    if (perdeu(m, l)) return null;
    const v = a.escolher(robo(m, l, movimentosDe(m, l)));
    r.push(v);
    l = jogarLance(m, l, v);
  }
  return r;
}

/** Tamanho médio e máximo das cadeias "esta depende daquela". */
export function cadeiasGrandes(m: ModeloGrande): { media: number; max: number } {
  const prof = new Int16Array(m.n);
  const falta = m.presaPor.slice();
  const pilha = [...falta.keys()].filter((v) => falta[v] === 0);
  for (const v of pilha) for (const p of m.prende[v]!) {
    prof[p] = Math.max(prof[p]!, prof[v]! + 1);
    if (--falta[p]! === 0) pilha.push(p);
  }
  return { media: prof.reduce((s, x) => s + x, 0) / m.n, max: Math.max(...prof) };
}

/**
 * Busca em feixe: avança todas as partidas juntas e, a cada jogada, só guarda as
 * `largura` situações mais promissoras. Acha saídas que o cuidadoso não vê.
 */
export function buscarEmFeixe(m: ModeloGrande, inicio: Lance, largura: number): number[] | null {
  interface Ponta { l: Lance; de: Ponta | null; v: number; nota: number }
  let frente: Ponta[] = [{ l: inicio, de: null, v: -1, nota: 0 }];
  while (frente.length) {
    const novas = new Map<number, Ponta>();
    for (const p of frente) {
      for (const v of movimentosDe(m, p.l)) {
        const l = jogarLance(m, p.l, v);
        if (venceu(m, l)) {
          const r = [v];
          for (let q: Ponta | null = p; q && q.v >= 0; q = q.de) r.push(q.v);
          return r.reverse();
        }
        if (perdeu(m, l)) continue;
        const nota = notaDoFeixe(m, l);
        // Quem está fora determina até onde a fila andou: mesmas vans fora, mesma situação para a busca.
        const k = espalhar(l.fora) * 1024 + l.pos;
        if (!novas.has(k)) novas.set(k, { l, de: p, v, nota });
      }
    }
    frente = [...novas.values()].sort((a, b) => b.nota - a.nota).slice(0, largura);
  }
  return null;
}

const espalhar = (fora: Uint8Array): number => {
  let s = 2166136261;
  for (const f of fora) s = Math.imul(s ^ (f + 1), 16777619);
  return s >>> 0;
};

/** Todas as situações do feixe têm o mesmo número de jogadas: melhor é quem escoou mais flores e abriu mais caminhos. */
function notaDoFeixe(m: ModeloGrande, l: Lance): number {
  // Quantas flores à frente têm van solta ou estacionada para receber.
  const cabe = new Int16Array(16);
  l.ids.forEach((id, k) => { cabe[m.cores[id]!]! += m.cap[id]! - l.flores[k]!; });
  for (const v of l.soltas) if (l.partidas >= m.tranca[v]!) cabe[m.cores[v]!]! += m.cap[v]!;
  let alcance = 0;
  for (let p = l.pos; p < m.fila.length && alcance < 40; p++, alcance++) if (--cabe[m.fila[p]!]! < 0) break;
  return l.pos - l.ids.length * 3 + alcance * 0.35 + l.soltas.length * 0.4;
}
