/** Embalagem com número de ordem e conferência, usada em cada cópia salva. */
import { hashTexto } from '../gerador/aleatorio';
import { lerProgresso, paraGuardar, type Progresso } from './progresso';

export interface Envelope { ordem: number; soma: string; dados: string }

export function embalar(p: Progresso, ordem: number): Envelope {
  const dados = JSON.stringify(paraGuardar(p));
  return { ordem, soma: hashTexto(`${ordem}|${dados}`), dados };
}

export function abrir(e: unknown): { p: Progresso; ordem: number } | null {
  const x = e as Partial<Envelope> | null | undefined;
  if (!x || typeof x.ordem !== 'number' || typeof x.dados !== 'string' || typeof x.soma !== 'string') return null;
  if (hashTexto(`${x.ordem}|${x.dados}`) !== x.soma) return null;
  try {
    const p = lerProgresso(JSON.parse(x.dados));
    return p ? { p, ordem: x.ordem } : null;
  } catch {
    return null;
  }
}

/** Entre várias cópias, a válida mais recente. */
export function maisRecente(copias: unknown[]): { p: Progresso; ordem: number } | null {
  return copias.map(abrir).reduce<ReturnType<typeof abrir>>((m, x) => (x && (!m || x.ordem > m.ordem) ? x : m), null);
}
