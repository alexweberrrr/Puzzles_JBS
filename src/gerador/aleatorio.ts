/** Acaso com semente: a mesma semente sempre produz a mesma sequência. */
export interface Acaso {
  /** Número em [0, 1). */
  n(): number;
  /** Inteiro em [min, max]. */
  int(min: number, max: number): number;
  escolher<T>(lista: readonly T[]): T;
  embaralhar<T>(lista: readonly T[]): T[];
  chance(p: number): boolean;
}

/** FNV-1a de 32 bits com mistura final. */
export function hash32(texto: string, base = 0x811c9dc5): number {
  let h = base >>> 0;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 0x01000193);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Hash curto (64 bits em base 36), usado para assinaturas e conferências. */
export const hashTexto = (t: string): string =>
  hash32(t).toString(36).padStart(7, '0') + hash32(t, 0x9e3779b9).toString(36).padStart(7, '0');

export function criarAcaso(semente: string): Acaso {
  let a = hash32(semente);
  let b = hash32(semente, 0x9e3779b9);
  let c = hash32(semente, 0x243f6a88);
  let d = 1;
  // sfc32
  const n = (): number => {
    const t = (a + b + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) n();
  const int = (min: number, max: number): number => min + Math.floor(n() * (max - min + 1));
  return {
    n,
    int,
    escolher: (l) => l[int(0, l.length - 1)]!,
    embaralhar: (l) => {
      const r = l.slice();
      for (let i = r.length - 1; i > 0; i--) {
        const j = int(0, i);
        [r[i], r[j]] = [r[j]!, r[i]!];
      }
      return r;
    },
    chance: (p) => n() < p,
  };
}
