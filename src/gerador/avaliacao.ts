/** Medidas de dificuldade de uma fase, calculadas sobre o mapa completo. */
import type { Fase } from '../motor/tipos';
import { DERROTA, VITORIA, VIVO, type Grafo, type Modelo } from './grafo';
import { chanceDeVitoria, escolhasAleatorio, escolhasCuidadoso, escolhasGuloso } from './robos';

/** O que se mede em qualquer fase, inclusive nas gigantes. */
export interface Chances {
  aleatorio: number;
  guloso: number;
  cuidadoso: number;
  cadeiaMedia: number;
  cadeiaMax: number;
  ocupacao: number;
}

/** O que só o mapa completo permite medir. */
export interface Metricas extends Chances {
  /** Médias por turno num caminho vencedor típico. */
  jogadasPorTurno: number;
  jogadasQueVencem: number;
  /** Decisões com opção plausível que perde: média e mínimo entre os caminhos vencedores. */
  criticas: number;
  criticasMin: number;
  /** Quantas jogadas separam o erro da derrota, em média. */
  jogadasAteDerrota: number;
  /** Média da maior sequência de turnos com uma única jogada possível. */
  trechoSemEscolha: number;
  situacoes: number;
}

/** Tamanho da maior cadeia "esta depende daquela" a partir de cada van. */
export function cadeias(m: Modelo): { media: number; max: number } {
  const memo = new Int8Array(m.n).fill(-1);
  const prof = (v: number): number => {
    if (memo[v]! >= 0) return memo[v]!;
    let r = 0;
    for (let b = 0; b < m.n; b++) if (m.presa[v]! & (1 << b)) r = Math.max(r, 1 + prof(b));
    return (memo[v] = r);
  };
  let soma = 0;
  let max = 0;
  for (let v = 0; v < m.n; v++) {
    const p = prof(v);
    soma += p;
    if (p > max) max = p;
  }
  return { media: soma / m.n, max };
}

/** Para cada nó, se ainda dá para vencer. */
export function aindaVence(g: Grafo): Uint8Array {
  const w = new Uint8Array(g.nos.length);
  for (let i = g.nos.length - 1; i >= 0; i--) {
    w[i] = g.tipo[i] === VITORIA || g.dest[i]!.some((j) => w[j]) ? 1 : 0;
  }
  return w;
}

/** Uma opção é plausível se não perde na hora e a cor dela aparece logo na parte visível da fila. */
function plausivel(g: Grafo, i: number, k: number): boolean {
  if (g.tipo[g.dest[i]![k]!] === DERROTA) return false;
  const { m } = g;
  const cor = m.cores[g.mov[i]![k]!]!;
  const pos = g.nos[i]!.pos;
  const fim = Math.min(m.fila.length, pos + (m.visiveis || 16));
  for (let p = pos; p < fim; p++) if (m.fila[p] === cor) return true;
  return false;
}

export function ocupacao(fase: Fase): number {
  const cels = fase.vans.reduce((s, v) => s + v.tam, 0);
  return cels / (fase.cols * fase.lins - fase.canteiros.length);
}

/**
 * `descartar` recebe as medidas com o cuidadoso ainda em branco e pode encerrar
 * cedo: simular o cuidadoso é a parte mais cara.
 */
export function medir(fase: Fase, g: Grafo, descartar?: (parcial: Metricas) => boolean): Metricas | null {
  const n = g.nos.length;
  const w = aindaVence(g);
  if (!w[0]) return null;

  // Jogadas até a derrota a partir de situações sem volta (jogando ao acaso).
  const ate = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    if (w[i] || g.tipo[i] !== VIVO) continue;
    const d = g.dest[i]!;
    ate[i] = 1 + d.reduce((s, j) => s + ate[j]!, 0) / d.length;
  }

  // Percorre os caminhos vencedores, sorteando entre as jogadas que mantêm a vitória.
  const f = new Float64Array(n);
  f[0] = 1;
  const minCrit = new Float64Array(n).fill(Infinity);
  let turnos = 0;
  let validas = 0;
  let vencem = 0;
  let criticas = 0;
  let somaAte = 0;
  let pesoAte = 0;
  let forcados = 0;
  const seq = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    if (!f[i] || !w[i] || g.tipo[i] !== VIVO) continue;
    const d = g.dest[i]!;
    const boas = d.filter((j) => w[j]);
    const ruins = d.map((_, k) => k).filter((k) => !w[d[k]!] && plausivel(g, i, k));
    turnos += f[i]!;
    validas += f[i]! * d.length;
    vencem += f[i]! * boas.length;
    if (ruins.length > 0) {
      criticas += f[i]!;
      for (const k of ruins) {
        somaAte += (f[i]! / ruins.length) * (1 + ate[d[k]!]!);
        pesoAte += f[i]! / ruins.length;
      }
    }
    const s = d.length === 1 ? seq[i]! + 1 : 0;
    if (s > forcados) forcados = s;
    for (const j of boas) {
      f[j]! += f[i]! / boas.length;
      seq[j] = Math.max(seq[j]!, s);
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    if (!w[i]) continue;
    if (g.tipo[i] === VITORIA) {
      minCrit[i] = 0;
      continue;
    }
    const d = g.dest[i]!;
    let melhor = Infinity;
    for (const j of d) if (w[j]) melhor = Math.min(melhor, minCrit[j]!);
    minCrit[i] = melhor + (d.some((j, k) => !w[j] && plausivel(g, i, k)) ? 1 : 0);
  }

  const cad = cadeias(g.m);
  const r: Metricas = {
    aleatorio: chanceDeVitoria(g, escolhasAleatorio),
    guloso: chanceDeVitoria(g, escolhasGuloso),
    cuidadoso: NaN,
    jogadasPorTurno: validas / turnos,
    jogadasQueVencem: vencem / turnos,
    criticas,
    criticasMin: minCrit[0]!,
    jogadasAteDerrota: pesoAte ? somaAte / pesoAte : 0,
    cadeiaMedia: cad.media,
    cadeiaMax: cad.max,
    trechoSemEscolha: forcados,
    ocupacao: ocupacao(fase),
    situacoes: n,
  };
  if (descartar?.(r)) return null;
  r.cuidadoso = chanceDeVitoria(g, escolhasCuidadoso);
  return r;
}
