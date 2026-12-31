import type { Direcao, Fase, Van } from '../../src/motor/tipos';
import { gerarFase, type FaseGerada } from '../../src/gerador/gerar';
import { comecarPartida, tocar } from '../../src/economia/acoes';
import { progressoNovo, type Modo, type Progresso } from '../../src/dados/progresso';

/** [cor, dir, x, y, tam, extras] */
type V = [number, Direcao, number, number, 2 | 3, Partial<Van>?];
export function fase(vans: V[], fila: number[], extra: Partial<Fase> = {}): Fase {
  return {
    versao: 1, semente: 't', cols: 5, lins: 6, vagas: 3, canteiros: [], fila, visiveis: 0,
    vans: vans.map(([cor, dir, x, y, tam, e], id) => ({ id, cor, dir, x, y, tam, ...e })), ...extra,
  };
}
export const rep = (cor: number, n: number): number[] => new Array<number>(n).fill(cor);

const cache = new Map<number, FaseGerada>();
export function gerada(n: number): FaseGerada {
  let g = cache.get(n);
  if (!g) cache.set(n, (g = gerarFase({ semente: `teste:${n}`, numero: n })));
  return g;
}
export function comPartida(n: number, modo: Modo = 'jornada', data: string | null = null, base: Progresso = progressoNovo('ana')): { p: Progresso; g: FaseGerada } {
  const g = gerada(n);
  return { p: comecarPartida({ ...base, fase: modo === 'jornada' ? n : base.fase }, modo, g, n, data), g };
}
export function jogarLista(p: Progresso, modo: Modo, lista: number[]): Progresso {
  for (const v of lista) {
    const r = tocar(p, modo, v);
    if (!r.ok) throw new Error(`recusada: ${v} ${JSON.stringify(r.recusa)}`);
    p = r.p;
  }
  return p;
}
/** Joga sempre a primeira van livre que não vence, até perder. */
export function perder(p: Progresso, modo: Modo, livres: (p: Progresso) => number[]): Progresso {
  for (let i = 0; i < 40 && p.partidas[modo]!.situacao === 'jogando'; i++) {
    const op = livres(p).map((v) => tocar(p, modo, v)).filter((r) => r.ok);
    const r = op.find((x) => x.ok && x.p.partidas[modo]!.situacao === 'derrota') ?? op[i % op.length]!;
    if (r.ok) p = r.p;
  }
  return p;
}
