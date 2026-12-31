/**
 * Três jogadores simulados. Em vez de sortear partidas, a chance de vitória de
 * cada um é calculada exatamente sobre o mapa da fase (equivale a infinitas
 * partidas). `scripts/relatorio-fases.ts` confere por amostragem no motor real.
 *
 * Nenhum deles usa informação que a jogadora não vê: flores além da parte
 * visível da fila e cores ainda ocultas contam como desconhecidas.
 */
import { DERROTA, VITORIA, VIVO, aplicar, chave, movimentos, noInicial, situacao, type Grafo, type Modelo, type No } from './grafo';

/** Quantas flores à frente alguém considera de forma realista. */
export const HORIZONTE = 24;

const fimVisivel = (m: Modelo, pos: number): number =>
  Math.min(m.fila.length, pos + (m.visiveis > 0 ? Math.min(HORIZONTE, m.visiveis) : HORIZONTE));

/** Índices das jogadas que o guloso escolheria (empates contam todos). */
export const escolhasGuloso = (g: Grafo, i: number): number[] => preferidasDoGuloso(g.m, g.nos[i]!, g.mov[i]!);

function preferidasDoGuloso(m: Modelo, no: No, mov: number[]): number[] {
  // Lugares livres nas vans já abertas, por cor.
  const lugares = new Array<number>(16).fill(0);
  no.ids.forEach((id, k) => { lugares[m.cores[id]!]! += m.cap[id]! - no.flores[k]!; });
  const fim = fimVisivel(m, no.pos);
  for (let p = no.pos; p < fim; p++) {
    const c = m.fila[p]!;
    if (lugares[c]! > 0) {
      lugares[c]!--;
      continue;
    }
    const r: number[] = [];
    for (let k = 0; k < mov.length; k++) if (m.cores[mov[k]!] === c) r.push(k);
    if (r.length > 0) return r;
  }
  return mov.map((_, k) => k);
}

const PROFUNDIDADE = 4;

function valor(g: Grafo, i: number, prof: number, fim: number, conhecidas: number): number {
  if (g.tipo[i] === VITORIA) return 10_000;
  if (g.tipo[i] === DERROTA) return -10_000 - prof * 100;
  const no = g.nos[i]!;
  const base = Math.min(no.pos, fim) + (g.m.vagas - no.ids.length) * 4;
  // Daqui para a frente a fila é desconhecida: para de imaginar.
  if (prof === 0 || no.pos >= fim) return base;
  let melhor = -Infinity;
  const mov = g.mov[i]!;
  const dest = g.dest[i]!;
  for (let k = 0; k < mov.length; k++) {
    if ((conhecidas & (1 << mov[k]!)) === 0) continue;
    const v = valor(g, dest[k]!, prof - 1, fim, conhecidas);
    if (v > melhor) melhor = v;
  }
  return melhor === -Infinity ? base : melhor;
}

/** Índices das jogadas que o cuidadoso escolheria, olhando algumas jogadas à frente. */
export function escolhasCuidadoso(g: Grafo, i: number): number[] {
  const { m } = g;
  const no = g.nos[i]!;
  let conhecidas = 0;
  for (let v = 0; v < m.n; v++) if (!m.oculta[v] || (m.presa[v]! & ~no.fora) === 0) conhecidas |= 1 << v;
  const fim = fimVisivel(m, no.pos);
  let melhor = -Infinity;
  let r: number[] = [];
  g.dest[i]!.forEach((j, k) => {
    const v = valor(g, j, PROFUNDIDADE - 1, fim, conhecidas);
    if (v > melhor) {
      melhor = v;
      r = [k];
    } else if (v === melhor) r.push(k);
  });
  return r;
}

export const escolhasAleatorio = (g: Grafo, i: number): number[] => g.mov[i]!.map((_, k) => k);

/** Chance exata de vitória de quem escolhe por `politica`, com empates sorteados. */
export function chanceDeVitoria(g: Grafo, politica: (g: Grafo, i: number) => number[]): number {
  const n = g.nos.length;
  const escolhas = new Array<number[] | undefined>(n);
  const visitado = new Uint8Array(n);
  visitado[0] = 1;
  // Os índices crescem a cada jogada, então ir em ordem já visita os pais antes dos filhos.
  for (let i = 0; i < n; i++) {
    if (!visitado[i] || g.tipo[i] !== VIVO) continue;
    const e = politica(g, i);
    escolhas[i] = e;
    for (const k of e) visitado[g.dest[i]![k]!] = 1;
  }
  const p = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    if (!visitado[i]) continue;
    if (g.tipo[i] === VITORIA) p[i] = 1;
    const e = escolhas[i];
    if (e) p[i] = e.reduce((s, k) => s + p[g.dest[i]![k]!]!, 0) / e.length;
  }
  return p[0]!;
}

/** A mesma conta para o guloso sem montar o mapa inteiro: serve de peneira barata. */
export function chanceDoGuloso(m: Modelo): number {
  const memo = new Map<number, number>();
  const chance = (no: No): number => {
    const mov = movimentos(m, no);
    const escolhas = preferidasDoGuloso(m, no, mov);
    let soma = 0;
    for (const k of escolhas) {
      const f = aplicar(m, no, mov[k]!);
      const s = situacao(m, f);
      if (s === VITORIA) soma++;
      if (s !== VIVO) continue;
      const c = chave(m, f);
      let p = memo.get(c);
      if (p === undefined) memo.set(c, (p = chance(f)));
      soma += p;
    }
    return soma / escolhas.length;
  };
  return chance(noInicial());
}
