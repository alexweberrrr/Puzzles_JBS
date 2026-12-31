/** Busca de solução a partir de qualquer situação do motor real. Usada na dica e na conferência das fases. */
import type { Estado, Fase } from '../motor/tipos';
import { aplicar, chave, criarModelo, situacao, movimentos, DERROTA, VITORIA, type No, type Modelo } from './grafo';
import { estadoInicial, jogar } from '../motor/motor';
import { ECONOMIA, GIGANTES } from '../config/balanceamento';
import { criarAcaso } from './aleatorio';
import { LIMITE_EXATO, buscarEmFeixe, criarModeloGrande, cuidadoso, guiadas, jogadasDaPartida, jogarLance, lanceDe, perdeu, venceu, type Lance } from './grande';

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

/**
 * Num gigante não dá para ver tudo: primeiro uma busca curta, que prova os becos
 * próximos; depois, uma busca em feixe; por fim, partidas do robô cuidadoso.
 */
function resolverGrande(fase: Fase, e: Estado, limite: number): RespostaBusca {
  const m = criarModeloGrande(fase, e.vagas.length);
  const est = e.vagas.filter((v) => v !== null).sort((a, b) => a.ordem - b.ordem);
  const inicio = lanceDe(m, { fora: e.fora, ids: est.map((v) => v.van), flores: est.map((v) => v.flores), pos: e.pos, partidas: e.partidas });
  const vistos = new Set<string>();
  const teto = Math.min(limite, 6000);
  let visitas = 0;
  const caminho: number[] = [];
  const buscar = (l: Lance): boolean | null => {
    for (const v of guiadas(m, l)) {
      if (++visitas > teto) return null;
      const f = jogarLance(m, l, v);
      if (perdeu(m, f)) continue;
      caminho.push(v);
      if (venceu(m, f)) return true;
      const k = `${f.fora.join('')}|${f.ids.map((id) => `${m.cores[id]}:${id}`).sort().join()}`;
      if (!vistos.has(k)) {
        const r = buscar(f);
        if (r !== false) return r;
        vistos.add(k);
      }
      caminho.pop();
    }
    return false;
  };
  const r = buscar(inicio);
  if (r) return { tipo: 'solucao', jogadas: caminho };
  if (r === false) return { tipo: 'sem-solucao' };
  for (const largura of GIGANTES.feixeDica) {
    const j = limite >= ECONOMIA.buscaDica && buscarEmFeixe(m, inicio, largura);
    if (j) return { tipo: 'solucao', jogadas: j };
  }
  const a = criarAcaso(`dica:${fase.semente}:${e.jogadas}`);
  for (let i = 0; i < Math.min(GIGANTES.buscaDica, limite / 500); i++) {
    const j = jogadasDaPartida(m, inicio, cuidadoso, a);
    if (j) return { tipo: 'solucao', jogadas: j };
  }
  return { tipo: 'inconclusiva' };
}

export function resolver(fase: Fase, e: Estado, limite = 200_000): RespostaBusca {
  if (e.resultado === 'vitoria') return { tipo: 'solucao', jogadas: [] };
  if (e.resultado === 'derrota') return { tipo: 'sem-solucao' };
  if (fase.vans.length > LIMITE_EXATO) return resolverGrande(fase, e, limite);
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

/** Continua a solução provada na montagem a partir daqui, em outra ordem se já saíram algumas. Só vale se vencer no motor. */
export function seguirSolucao(fase: Fase, e: Estado, solucao: readonly number[]): number[] | null {
  const resto = solucao.filter((v) => !e.fora[v]);
  let x = e;
  for (const v of resto) {
    const r = jogar(fase, x, v);
    if (!r.ok) return null;
    x = r.estado;
  }
  return resto.length && x.resultado === 'vitoria' ? resto : null;
}

/** Quantas jogadas desfazer para voltar ao caminho provado; `null` se não há como. */
export function voltasAteSaida(fase: Fase, historico: readonly Estado[], solucao: readonly number[]): number | null {
  for (let n = 1; n <= historico.length; n++) if (seguirSolucao(fase, historico[historico.length - n]!, solucao)) return n;
  return null;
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
