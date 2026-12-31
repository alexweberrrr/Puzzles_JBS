/**
 * Mapa completo das situações alcançáveis de uma fase.
 *
 * Quem saiu do pátio determina até onde a fila andou, então o número de
 * situações é pequeno (milhares) e dá para calcular exatamente quais ainda
 * vencem. Este modelo compacto é conferido contra o motor real nos testes.
 */
import type { Fase } from '../motor/tipos';
import { caminhoDaVan, capacidade, celulasDaVan } from '../motor/motor';

export interface Modelo {
  n: number;
  vagas: number;
  cores: Int8Array;
  cap: Int8Array;
  /** Máscara das vans que estão no caminho de cada uma. */
  presa: Int32Array;
  tranca: Int8Array;
  oculta: Uint8Array;
  fila: Int8Array;
  visiveis: number;
}

export function criarModelo(fase: Fase, vagas = fase.vagas): Modelo {
  const n = fase.vans.length;
  const presa = new Int32Array(n);
  const ocupante = new Int8Array(fase.cols * fase.lins).fill(-1);
  for (const v of fase.vans) for (const c of celulasDaVan(v)) ocupante[c.y * fase.cols + c.x] = v.id;
  for (const v of fase.vans) {
    for (const c of caminhoDaVan(v, fase.cols, fase.lins)) {
      const b = ocupante[c.y * fase.cols + c.x]!;
      if (b >= 0) presa[v.id]! |= 1 << b;
    }
  }
  return {
    n,
    vagas,
    cores: Int8Array.from(fase.vans, (v) => v.cor),
    cap: Int8Array.from(fase.vans, capacidade),
    presa,
    tranca: Int8Array.from(fase.vans, (v) => v.tranca ?? 0),
    oculta: Uint8Array.from(fase.vans, (v) => (v.oculta ? 1 : 0)),
    fila: Int8Array.from(fase.fila),
    visiveis: fase.visiveis,
  };
}

/** Situação com a fila parada. `ids`/`flores` descrevem as vans estacionadas, por ordem de chegada. */
export interface No {
  fora: number;
  ids: number[];
  flores: number[];
  pos: number;
  partidas: number;
}

export const VIVO = 0;
export const VITORIA = 1;
export const DERROTA = 2;

export const livre = (m: Modelo, no: No, v: number): boolean =>
  (no.fora & (1 << v)) === 0 && (m.presa[v]! & ~no.fora) === 0 && no.partidas >= m.tranca[v]!;

export function movimentos(m: Modelo, no: No): number[] {
  const r: number[] = [];
  for (let v = 0; v < m.n; v++) if (livre(m, no, v)) r.push(v);
  return r;
}

export function aplicar(m: Modelo, no: No, v: number): No {
  const ids = no.ids.slice();
  const flores = no.flores.slice();
  ids.push(v);
  flores.push(0);
  let { pos, partidas } = no;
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
  return { fora: no.fora | (1 << v), ids, flores, pos, partidas };
}

/** Situação final ou não, dado que `no` acabou de ser resolvido. */
export function situacao(m: Modelo, no: No): number {
  if (no.pos >= m.fila.length && no.ids.length === 0 && no.partidas === m.n) return VITORIA;
  if (no.ids.length >= m.vagas) return DERROTA;
  for (let v = 0; v < m.n; v++) if (livre(m, no, v)) return VIVO;
  return DERROTA;
}

/**
 * Chave única: a ordem de chegada só importa entre vans da mesma cor.
 * Cabe num número exato: até 28 vans e 5 estacionadas (28 + 25 bits).
 */
export function chave(m: Modelo, no: No): number {
  const n = no.ids.length;
  let est = 0;
  if (n === 1) est = no.ids[0]! + 1;
  else if (n > 1) {
    for (let cor = 0; cor < 8; cor++) {
      for (let i = 0; i < n; i++) if (m.cores[no.ids[i]!] === cor) est = est * 32 + no.ids[i]! + 1;
    }
  }
  return no.fora * 33554432 + est;
}

export const noInicial = (): No => ({ fora: 0, ids: [], flores: [], pos: 0, partidas: 0 });

export interface Grafo {
  m: Modelo;
  nos: No[];
  /** VIVO, VITORIA ou DERROTA de cada nó. */
  tipo: Uint8Array;
  /** Vans que podem sair em cada nó e o nó de destino correspondente. */
  mov: number[][];
  dest: number[][];
}

/** Monta o mapa em largura. Devolve `null` se passar de `limite` nós. */
export function criarGrafo(m: Modelo, limite: number, inicio: No = noInicial()): Grafo | null {
  // O nó 1 representa todas as derrotas; os demais têm índice maior que o de quem leva a eles.
  const nos: No[] = [inicio, inicio];
  const tipos: number[] = [situacao(m, inicio), DERROTA];
  const mov: number[][] = [];
  const dest: number[][] = [];
  const indice = new Map<number, number>([[chave(m, inicio), 0]]);
  for (let i = 0; i < nos.length; i++) {
    const no = nos[i]!;
    if (tipos[i] !== VIVO) {
      mov.push([]);
      dest.push([]);
      continue;
    }
    const ms = movimentos(m, no);
    const ds: number[] = [];
    for (const v of ms) {
      const f = aplicar(m, no, v);
      const s = situacao(m, f);
      if (s === DERROTA) {
        ds.push(1);
        continue;
      }
      const k = chave(m, f);
      let j = indice.get(k);
      if (j === undefined) {
        j = nos.length;
        if (j >= limite) return null;
        indice.set(k, j);
        nos.push(f);
        tipos.push(s);
      }
      ds.push(j);
    }
    mov.push(ms);
    dest.push(ds);
  }
  return { m, nos, tipo: Uint8Array.from(tipos), mov, dest };
}
