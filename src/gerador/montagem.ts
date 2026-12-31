/**
 * Monta uma candidata de trás para a frente: a última van a sair entra primeiro
 * no pátio, e cada nova só entra se o caminho dela estiver livre das já colocadas.
 */
import type { Direcao, Fase, Van } from '../motor/tipos';
import type { Acaso } from './aleatorio';

export interface Receita {
  cols: number;
  lins: number;
  vans: number;
  cores: number[];
  vagas: number;
  canteiros: number[];
  /** Chance de cada van ser de 3 células. */
  longas: number;
  /** 0 a 1: quanto preferir encaixes que prendem as vans já colocadas. */
  emaranhado: number;
  /** 0 a 1: quanto as vagas ficam cheias na solução de referência. */
  aperto: number;
  /** 0 a 1: quanto as flores de uma van demoram a aparecer depois que ela estaciona. */
  espera: number;
  ocultas: number;
  trancadas: number;
  visiveis: number;
}

interface Encaixe { x: number; y: number; dir: Direcao; tam: 2 | 3; cels: number[]; caminho: number[] }

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const cacheEncaixes = new Map<string, Encaixe[]>();

/** Todos os encaixes possíveis num pátio vazio desse formato. */
function encaixes(cols: number, lins: number, canteiros: number[]): Encaixe[] {
  const k = `${cols}x${lins}:${canteiros.join()}`;
  const pronto = cacheEncaixes.get(k);
  if (pronto) return pronto;
  const fixo = new Set(canteiros);
  const r: Encaixe[] = [];
  for (const tam of [2, 3] as const) {
    for (let dir = 0 as Direcao; dir < 4; dir++) {
      const h = dir % 2 === 1;
      for (let y = 0; y + (h ? 1 : tam) <= lins; y++) {
        for (let x = 0; x + (h ? tam : 1) <= cols; x++) {
          const cels = Array.from({ length: tam }, (_, i) => (h ? y * cols + x + i : (y + i) * cols + x));
          const caminho: number[] = [];
          let cx = dir === 1 ? x + tam : dir === 3 ? x - 1 : x;
          let cy = dir === 2 ? y + tam : dir === 0 ? y - 1 : y;
          while (cx >= 0 && cy >= 0 && cx < cols && cy < lins) {
            caminho.push(cy * cols + cx);
            cx += DX[dir]!;
            cy += DY[dir]!;
          }
          if ([...cels, ...caminho].some((c) => fixo.has(c))) continue;
          r.push({ x, y, dir, tam, cels, caminho });
        }
      }
    }
  }
  cacheEncaixes.set(k, r);
  return r;
}

export interface Montagem { fase: Omit<Fase, 'versao' | 'semente'>; solucao: number[] }

function montarPatio(r: Receita, a: Acaso): Encaixe[] | null {
  // Encaixes ainda possíveis: a lista só encolhe conforme o pátio enche.
  let cabem = encaixes(r.cols, r.lins, r.canteiros);
  const total = r.cols * r.lins;
  /** Quantas vans colocadas têm cada célula no caminho. */
  const passagem = new Uint8Array(total);
  const ocupada = new Uint8Array(total);
  const postas: Encaixe[] = [];
  const presas = new Set<Encaixe>();
  while (postas.length < r.vans) {
    const tam = a.chance(r.longas) ? 3 : 2;
    let opcoes = cabem.filter((e) => e.tam === tam);
    if (opcoes.length === 0) opcoes = cabem;
    if (opcoes.length === 0) return null;
    // Compara algumas opções sorteadas e fica com a melhor.
    const amostra = 1 + Math.round(r.emaranhado * 9);
    let melhor: Encaixe | null = null;
    let nota = -Infinity;
    for (let i = 0; i < amostra; i++) {
      const e = a.escolher(opcoes);
      let prende = 0;
      for (const p of postas) if (p.caminho.some((c) => e.cels.includes(c))) prende += presas.has(p) ? 0.5 : 2;
      const vizinhas = e.cels.reduce((s, c) => s + passagem[c]!, 0) * 0.2;
      // No começo, prefere o miolo (caminho longo, que pode ser fechado depois); no fim, as bordas.
      const n = prende + vizinhas + Math.min(4, e.caminho.length) * (0.75 - 0.7 * postas.length / r.vans) + a.n();
      if (n > nota) {
        nota = n;
        melhor = e;
      }
    }
    const e = melhor!;
    for (const c of e.cels) ocupada[c] = 1;
    // Só quem encosta nas células novas pode ter deixado de caber.
    cabem = cabem.filter((o) => {
      for (const c of o.cels) if (ocupada[c]) return false;
      for (const c of o.caminho) if (ocupada[c]) return false;
      return true;
    });
    for (const p of postas) if (p.caminho.some((c) => e.cels.includes(c))) presas.add(p);
    for (const c of e.caminho) passagem[c]!++;
    postas.push(e);
  }
  return postas.reverse();
}

/** Distribui as cores evitando repetir a mesma em saídas vizinhas. */
function colorir(n: number, cores: number[], a: Acaso): number[] {
  const saco: number[] = [];
  while (saco.length < n) saco.push(...a.embaralhar(cores));
  saco.length = n;
  const r: number[] = [];
  let resto = a.embaralhar(saco);
  while (resto.length) {
    let i = resto.findIndex((c) => c !== r[r.length - 1] && c !== r[r.length - 2]);
    if (i < 0) i = resto.findIndex((c) => c !== r[r.length - 1]);
    if (i < 0) i = 0;
    r.push(resto[i]!);
    resto = resto.filter((_, k) => k !== i);
  }
  return r;
}

export function montar(r: Receita, a: Acaso): Montagem | null {
  // Pátios cheios nem sempre fecham de primeira.
  let patio: Encaixe[] | null = null;
  for (let t = 0; t < 6 && !patio; t++) patio = montarPatio(r, a);
  if (!patio) return null;
  const cores = colorir(patio.length, r.cores, a);
  // `ordem[k]` = k-ésima a sair. Os ids são embaralhados para não entregarem a solução.
  const ids = a.embaralhar(patio.map((_, i) => i));
  const vans: Van[] = [];
  patio.forEach((e, k) => {
    vans[ids[k]!] = { id: ids[k]!, cor: cores[k]!, dir: e.dir, x: e.x, y: e.y, tam: e.tam };
  });
  const solucao = patio.map((_, k) => ids[k]!);

  // Simula as saídas com as vagas disponíveis e intercala as flores das vans abertas.
  const fila: number[] = [];
  const partidasAntes: number[] = [];
  let abertas: { van: number; resta: number; idade: number }[] = [];
  let partidas = 0;
  let prox = 0;
  let alvo = r.vagas;
  while (prox < solucao.length || abertas.length > 0) {
    if (prox < solucao.length && abertas.length < alvo) {
      const id = solucao[prox]!;
      partidasAntes[id] = partidas;
      abertas.push({ van: id, resta: vans[id]!.tam * 2, idade: prox++ });
      continue;
    }
    // Quem espera mais fica com menos peso agora: suas flores vêm depois.
    const pesos = abertas.map((o, i) => Math.pow(1 - r.espera * 0.85, i) * (1 + (vans[o.van]!.tam * 2 - o.resta) * 0.15));
    let s = a.n() * pesos.reduce((x, y) => x + y, 0);
    let i = 0;
    while (i < pesos.length - 1 && (s -= pesos[i]!) > 0) i++;
    // A flor entra na primeira da mesma cor, como no motor.
    const cor = vans[abertas[i]!.van]!.cor;
    const dona = abertas.find((o) => vans[o.van]!.cor === cor)!;
    fila.push(cor);
    if (--dona.resta === 0) {
      abertas = abertas.filter((o) => o !== dona);
      partidas++;
      alvo = a.chance(r.aperto) ? r.vagas : a.int(Math.max(1, r.vagas - 2), r.vagas);
    }
  }

  if (r.trancadas > 0) {
    // Só tranca quem, na solução, sai depois de algumas partidas.
    const aptas = solucao.filter((id) => partidasAntes[id]! >= 2 && partidasAntes[id]! <= solucao.length - 4);
    for (const id of a.embaralhar(aptas).slice(0, r.trancadas)) {
      vans[id]!.tranca = Math.max(2, partidasAntes[id]! - a.int(0, 2));
    }
  }
  if (r.ocultas > 0) {
    // Só esconde quem começa com o caminho fechado.
    const cel = new Set(patio.flatMap((e) => e.cels));
    const presas = patio.map((e, k) => ({ e, id: ids[k]! }))
      .filter(({ e, id }) => !vans[id]!.tranca && e.caminho.some((c) => cel.has(c)));
    for (const { id } of a.embaralhar(presas).slice(0, r.ocultas)) vans[id]!.oculta = true;
  }

  return {
    fase: { cols: r.cols, lins: r.lins, vagas: r.vagas, canteiros: r.canteiros, vans, fila, visiveis: r.visiveis },
    solucao,
  };
}
