/**
 * Motor do jogo: funções puras, sem DOM, sem relógio e sem acaso.
 * A interface só anima o que sai daqui.
 */
import type { Estado, Evento, Fase, MotivoDerrota, RespostaJogada, Van } from './tipos';

export const capacidade = (v: Van): number => v.tam * 2;

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

export function celulasDaVan(v: Van): { x: number; y: number }[] {
  const horizontal = v.dir % 2 === 1;
  return Array.from({ length: v.tam }, (_, i) =>
    horizontal ? { x: v.x + i, y: v.y } : { x: v.x, y: v.y + i });
}

/** Células entre a frente da van e a borda do pátio, da mais próxima para a mais distante. */
export function caminhoDaVan(v: Van, cols: number, lins: number): { x: number; y: number }[] {
  const cels = celulasDaVan(v);
  const frente = v.dir === 0 || v.dir === 3 ? cels[0]! : cels[cels.length - 1]!;
  const r: { x: number; y: number }[] = [];
  let x = frente.x + DX[v.dir]!;
  let y = frente.y + DY[v.dir]!;
  while (x >= 0 && y >= 0 && x < cols && y < lins) {
    r.push({ x, y });
    x += DX[v.dir]!;
    y += DY[v.dir]!;
  }
  return r;
}

/**
 * Quem ocupa cada célula. Num pátio gigante a mesma situação é consultada
 * centenas de vezes seguidas, então a última fica guardada, com uma cópia de
 * `fora` para conferir que nada mudou.
 */
let guardado: { fase: Fase; fora: string; mapa: Map<number, number> } | null = null;
function ocupantes(fase: Fase, e: Estado): Map<number, number> {
  let fora = '';
  for (const f of e.fora) fora += f ? '1' : '0';
  if (guardado?.fase === fase && guardado.fora === fora) return guardado.mapa;
  const mapa = new Map<number, number>();
  for (const v of fase.vans) {
    if (!e.fora[v.id]) for (const c of celulasDaVan(v)) mapa.set(c.y * fase.cols + c.x, v.id);
  }
  guardado = { fase, fora, mapa };
  return mapa;
}

/** Vans ainda no pátio que estão no caminho, da mais próxima para a mais distante. */
export function bloqueios(fase: Fase, e: Estado, id: number): number[] {
  const mapa = ocupantes(fase, e);
  const r: number[] = [];
  for (const c of caminhoDaVan(fase.vans[id]!, fase.cols, fase.lins)) {
    const b = mapa.get(c.y * fase.cols + c.x);
    if (b !== undefined && !r.includes(b)) r.push(b);
  }
  return r;
}

function caminhoTemCanteiro(fase: Fase, v: Van): boolean {
  return fase.canteiros.length > 0 &&
    caminhoDaVan(v, fase.cols, fase.lins).some((c) => fase.canteiros.includes(c.y * fase.cols + c.x));
}

export const faltamParaAbrir = (fase: Fase, e: Estado, id: number): number =>
  Math.max(0, (fase.vans[id]!.tranca ?? 0) - e.partidas);

export function podeSair(fase: Fase, e: Estado, id: number): boolean {
  const v = fase.vans[id];
  return !!v && e.resultado === 'jogando' && !e.fora[id] && e.vagas.includes(null) &&
    faltamParaAbrir(fase, e, id) === 0 && !caminhoTemCanteiro(fase, v) && bloqueios(fase, e, id).length === 0;
}

export const jogadasValidas = (fase: Fase, e: Estado): number[] =>
  fase.vans.filter((v) => podeSair(fase, e, v.id)).map((v) => v.id);

function clonar(e: Estado): Estado {
  return {
    ...e,
    fora: e.fora.slice(),
    reveladas: e.reveladas.slice(),
    vagas: e.vagas.map((v) => (v ? { ...v } : null)),
  };
}

function revelar(fase: Fase, e: Estado, eventos: Evento[]): void {
  for (const v of fase.vans) {
    if (v.oculta && !e.reveladas[v.id] && !e.fora[v.id] && bloqueios(fase, e, v.id).length === 0) {
      e.reveladas[v.id] = true;
      eventos.push({ tipo: 'revelou', van: v.id });
    }
  }
}

/** Embarca enquanto a flor da frente tiver van; vans cheias partem na hora. */
function embarcar(fase: Fase, e: Estado, eventos: Evento[]): void {
  for (;;) {
    if (e.pos >= fase.fila.length) return;
    const cor = fase.fila[e.pos]!;
    let vaga = -1;
    for (let i = 0; i < e.vagas.length; i++) {
      const p = e.vagas[i];
      if (!p || fase.vans[p.van]!.cor !== cor) continue;
      if (vaga < 0 || p.ordem < e.vagas[vaga]!.ordem) vaga = i;
    }
    if (vaga < 0) return;
    const p = e.vagas[vaga]!;
    p.flores++;
    e.pos++;
    eventos.push({ tipo: 'embarcou', van: p.van, vaga, cor, flores: p.flores });
    if (p.flores >= capacidade(fase.vans[p.van]!)) {
      e.vagas[vaga] = null;
      e.partidas++;
      eventos.push({ tipo: 'partiu', van: p.van, vaga });
    }
  }
}

/** Avalia o fim de jogo com tudo já resolvido (a fila está parada). */
function avaliar(fase: Fase, e: Estado): { resultado: Estado['resultado']; motivo: MotivoDerrota | null } {
  if (e.pos >= fase.fila.length && e.fora.every(Boolean) && e.vagas.every((v) => v === null)) {
    return { resultado: 'vitoria', motivo: null };
  }
  if (!e.vagas.includes(null)) return { resultado: 'derrota', motivo: 'vagas' };
  if (jogadasValidas(fase, { ...e, resultado: 'jogando' }).length === 0) return { resultado: 'derrota', motivo: 'presas' };
  return { resultado: 'jogando', motivo: null };
}

export function estadoInicial(fase: Fase, vagasExtras = 0): Estado {
  const e: Estado = {
    fora: fase.vans.map(() => false),
    reveladas: fase.vans.map((v) => !v.oculta),
    vagas: Array.from({ length: fase.vagas + vagasExtras }, () => null),
    pos: 0,
    partidas: 0,
    jogadas: 0,
    resultado: 'jogando',
    motivo: null,
  };
  revelar(fase, e, []);
  Object.assign(e, avaliar(fase, e));
  return e;
}

/**
 * Toca numa van. Ordem fixa: saída, estacionamento, embarques, partidas,
 * destrancamentos, revelações e, por fim, vitória ou derrota.
 */
export function jogar(fase: Fase, antes: Estado, id: number): RespostaJogada {
  const van = fase.vans[id];
  if (!van || antes.fora[id] || antes.resultado !== 'jogando') return { ok: false, recusa: { motivo: 'indisponivel' } };
  const presos = bloqueios(fase, antes, id);
  const faltam = faltamParaAbrir(fase, antes, id);
  if (faltam > 0) return { ok: false, recusa: { motivo: 'trancada', faltam, bloqueios: presos } };
  if (presos.length > 0) return { ok: false, recusa: { motivo: 'bloqueada', bloqueios: presos } };
  const vaga = antes.vagas.indexOf(null);
  if (vaga < 0 || caminhoTemCanteiro(fase, van)) return { ok: false, recusa: { motivo: 'indisponivel' } };

  const e = clonar(antes);
  const eventos: Evento[] = [];
  e.jogadas++;
  e.fora[id] = true;
  e.vagas[vaga] = { van: id, flores: 0, ordem: e.jogadas };
  eventos.push({ tipo: 'saiu', van: id, vaga });

  embarcar(fase, e, eventos);
  for (const v of fase.vans) {
    if (v.tranca && !e.fora[v.id] && antes.partidas < v.tranca && e.partidas >= v.tranca) {
      eventos.push({ tipo: 'destrancou', van: v.id });
    }
  }
  revelar(fase, e, eventos);
  const fim = avaliar(fase, e);
  e.resultado = fim.resultado;
  e.motivo = fim.motivo;
  if (fim.resultado === 'vitoria') eventos.push({ tipo: 'vitoria' });
  if (fim.resultado === 'derrota') eventos.push({ tipo: 'derrota', motivo: fim.motivo! });
  return { ok: true, estado: e, eventos };
}

/** Acrescenta uma vaga; pode tirar a partida da derrota se ainda houver o que tocar. */
export function abrirVagaExtra(fase: Fase, antes: Estado): Estado {
  const e = clonar(antes);
  e.vagas.push(null);
  Object.assign(e, avaliar(fase, e));
  return e;
}

/** Quantas flores da fila o jogador enxerga a partir da frente. */
export const floresVisiveis = (fase: Fase, e: Estado): number[] =>
  fase.visiveis > 0 ? fase.fila.slice(e.pos, e.pos + fase.visiveis) : fase.fila.slice(e.pos);

/** Confere se a fase é coerente: encaixes, limites e total de flores por cor. */
export function validarFase(fase: Fase): string | null {
  const ocupadas = new Set<number>(fase.canteiros);
  const saldo = new Map<number, number>();
  for (const [i, v] of fase.vans.entries()) {
    if (v.id !== i) return 'id fora de ordem';
    for (const c of celulasDaVan(v)) {
      const k = c.y * fase.cols + c.x;
      if (c.x < 0 || c.y < 0 || c.x >= fase.cols || c.y >= fase.lins) return `van ${i} fora do pátio`;
      if (ocupadas.has(k)) return `van ${i} sobreposta`;
      ocupadas.add(k);
    }
    if (caminhoTemCanteiro(fase, v)) return `van ${i} virada para um canteiro`;
    saldo.set(v.cor, (saldo.get(v.cor) ?? 0) + capacidade(v));
  }
  for (const c of fase.fila) saldo.set(c, (saldo.get(c) ?? 0) - 1);
  for (const [cor, s] of saldo) if (s !== 0) return `cor ${cor} com saldo ${s}`;
  return null;
}
