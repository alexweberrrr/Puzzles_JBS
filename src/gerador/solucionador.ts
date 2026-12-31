/** Busca de solução a partir de qualquer situação do motor real. Usada na dica e na conferência das fases. */
import type { Estado, Fase } from '../motor/tipos';
import { aplicar, chave, criarModelo, situacao, movimentos, DERROTA, VITORIA, type No, type Modelo } from './grafo';
import { estadoInicial, jogar } from '../motor/motor';

export type RespostaBusca =
  | { tipo: 'solucao'; jogadas: number[] }
  | { tipo: 'sem-solucao' }
  | { tipo: 'inconclusiva' };

export function noDoEstado(e: Estado): No {
  const est = e.vagas.filter((v) => v !== null).sort((a, b) => a.ordem - b.ordem);
  let fora = 0;
  e.fora.forEach((f, i) => { if (f) fora |= 1 << i; });
  return { fora, ids: est.map((v) => v.van), flores: est.map((v) => v.flores), pos: e.pos, partidas: e.partidas };
}

/** Ordena as jogadas por proximidade da cor na fila: só acelera a busca, não muda o resultado. */
function ordenar(m: Modelo, no: No, ms: number[]): number[] {
  const dist = (v: number): number => {
    const i = m.fila.indexOf(m.cores[v]!, no.pos);
    return i < 0 ? 999 : i;
  };
  return ms.map((v) => [dist(v), v] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p[1]);
}

export function resolver(fase: Fase, e: Estado, limite = 200_000): RespostaBusca {
  if (e.resultado === 'vitoria') return { tipo: 'solucao', jogadas: [] };
  if (e.resultado === 'derrota') return { tipo: 'sem-solucao' };
  const m = criarModelo(fase, e.vagas.length);
  const mortos = new Set<number>();
  const caminho: number[] = [];
  let visitas = 0;
  let estourou = false;
  const buscar = (no: No): boolean => {
    for (const v of ordenar(m, no, movimentos(m, no))) {
      if (++visitas > limite) {
        estourou = true;
        return false;
      }
      const f = aplicar(m, no, v);
      const s = situacao(m, f);
      if (s === DERROTA) continue;
      caminho.push(v);
      if (s === VITORIA) return true;
      const k = chave(m, f);
      if (!mortos.has(k)) {
        if (buscar(f)) return true;
        if (estourou) return false;
        mortos.add(k);
      }
      caminho.pop();
    }
    return false;
  };
  if (buscar(noDoEstado(e))) return { tipo: 'solucao', jogadas: caminho };
  return estourou ? { tipo: 'inconclusiva' } : { tipo: 'sem-solucao' };
}

/** Reproduz uma sequência no motor real e diz se ela vence sem ajuda. */
export function venceNoMotor(fase: Fase, jogadas: readonly number[]): boolean {
  let e = estadoInicial(fase);
  for (const v of jogadas) {
    const r = jogar(fase, e, v);
    if (!r.ok) return false;
    e = r.estado;
  }
  return e.resultado === 'vitoria';
}
