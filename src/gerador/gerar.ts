/** Porta de entrada do gerador: semente → fase verificada no motor real. */
import type { Fase } from '../motor/tipos';
import { validarFase } from '../motor/motor';
import { GERACAO, TRILHAS, VERSAO_GERADOR, type Alvo, type Dificuldade, type Gigante } from '../config/balanceamento';
import { criarAcaso, hashTexto, type Acaso } from './aleatorio';
import { medir, type Chances, type Metricas } from './avaliacao';
import { criarGrafo, criarModelo } from './grafo';
import { montar } from './montagem';
import { perfilDaFase, type Perfil } from './perfil';
import { chanceDoGuloso } from './robos';
import { gerarGigante } from './gigantes';
import { venceNoMotor } from './solucionador';

export interface PedidoFase {
  semente: string;
  /** Número usado para a dificuldade. */
  numero: number;
  /** Sem valor = normal. */
  dificuldade?: Dificuldade;
  /** Assinaturas que não podem se repetir. */
  evitar?: readonly string[];
  limiteMs?: number;
  /** Pátio gigante: `numero` é o nível (Impossível) e não muda nada no desafio. */
  gigante?: Gigante;
  /** Força a quantidade de vagas (modo Doca pequena). */
  vagas?: number;
}

export interface FaseGerada<M extends Chances = Metricas> {
  fase: Fase;
  assinatura: string;
  metricas: M;
  perfil: Perfil;
  solucao: number[];
  candidatas: number;
  /** 0 = todas as metas cumpridas. */
  desvio: number;
  /** O limite de tempo encerrou a procura antes do previsto. */
  estourou: boolean;
}

/** A normal não entra na semente: quem já jogava continua com as mesmas fases. O tutorial é igual para todas. */
const nivelNaSemente = (d: Dificuldade, numero = 4): string => (d === 'normal' || numero <= 3 ? '' : `:${d}`);
export const sementeJornada = (jogador: string, numero: number, variante: number, d: Dificuldade = 'normal'): string => `j:${jogador}:${numero}:${variante}${nivelNaSemente(d, numero)}`;
export const sementeZen = (jogador: string, indice: number, d: Dificuldade = 'normal'): string => `z:${jogador}:${indice}${nivelNaSemente(d)}`;
export const sementeDesafio = (data: string): string => `d:${data}`;
export const sementeImpossivel = (jogador: string, nivel: number, variante: number): string => `i:${jogador}:${nivel}:${variante}`;

/** Maratona, Relâmpago e Doca pequena. Na Maratona, a variante é a corrida. */
export const sementeTrilha = (modo: string, jogador: string, degrau: number, variante: number, d: Dificuldade = 'normal'): string => `t:${modo}:${jogador}:${degrau}:${variante}${nivelNaSemente(d)}`;

export const NUMERO_DESAFIO = 1;

export function assinar(f: Fase): string {
  const vans = f.vans.map((v) => `${v.x},${v.y},${v.dir},${v.tam},${v.cor},${v.oculta ? 1 : 0},${v.tranca ?? 0}`).sort();
  return hashTexto(`${f.cols}x${f.lins}/${f.vagas}/${f.visiveis}/${f.canteiros.join()}/${vans.join(';')}/${f.fila.join('')}`).slice(0, 10);
}

/** Pares de cores mais fáceis de confundir; evitados enquanto houver alternativa. */
const PARECIDAS: [number, number][] = [[0, 7], [0, 6], [2, 4], [6, 4], [7, 1]];

export function escolherCores(quantas: number, a: Acaso): number[] {
  let melhor: number[] = [];
  let nota = Infinity;
  for (let i = 0; i < 6; i++) {
    const c = a.embaralhar([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, quantas);
    const n = PARECIDAS.filter(([x, y]) => c.includes(x) && c.includes(y)).length;
    if (n < nota) {
      nota = n;
      melhor = c;
    }
  }
  return melhor;
}

const acima = (v: number, max: number): number => Math.max(0, v - max);
const abaixo = (v: number, min: number): number => Math.max(0, min - v);

const desvioDoGuloso = (g: number, a: Alvo): number => acima(g, a.guloso[1]) * 8 + abaixo(g, a.guloso[0]) * 2;

/** Distância até as metas. Pesa mais o que deixaria a fase fácil. */
export function desvioDasMetas(m: Metricas, a: Alvo): number {
  return acima(m.aleatorio, a.aleatorio) * 12 +
    desvioDoGuloso(m.guloso, a) +
    // Ainda não medido (NaN) conta zero, então o desvio parcial nunca passa do final.
    (Number.isNaN(m.cuidadoso) ? 0 : abaixo(m.cuidadoso, a.cuidadoso[0]) * 3 + acima(m.cuidadoso, a.cuidadoso[1]) * 1.5) +
    abaixo(m.criticas, a.criticas) * 0.3 + abaixo(m.criticasMin, a.criticasMin) * 0.25 +
    acima(m.trechoSemEscolha, a.semEscolha) * 0.2 + abaixo(m.ocupacao, a.ocupacao) * 4;
}

/**
 * Gera uma fase. O resultado só depende da semente, do número e da lista de
 * repetidas; o relógio entra apenas como trava de segurança em aparelhos lentos.
 */
export function gerarFase(p: PedidoFase & { gigante: Gigante }, agora?: () => number): FaseGerada<Chances>;
export function gerarFase(p: PedidoFase & { gigante?: undefined }, agora?: () => number): FaseGerada;
export function gerarFase(p: PedidoFase, agora?: () => number): FaseGerada<Chances>;
export function gerarFase(p: PedidoFase, agora: () => number = () => 0): FaseGerada<Chances> {
  if (p.gigante) return gerarGigante(p, p.gigante, agora);
  const inicio = agora();
  const limite = p.limiteMs ?? GERACAO.limiteMs;
  const perfil = perfilDaFase(p.numero, criarAcaso(p.semente), p.dificuldade);
  if (p.vagas) {
    perfil.vagas = p.vagas;
    perfil.vans = Math.min(perfil.vans, TRILHAS.doca.vans);
  }
  let melhor: FaseGerada | null = null;
  let vans = perfil.vans;
  let falhas = 0;
  let i = 0;
  let estourou = false;
  for (; i < GERACAO.candidatas || !melhor; i++) {
    if (melhor && agora() - inicio > limite) {
      estourou = true;
      break;
    }
    const a = criarAcaso(`${p.semente}#${i}`);
    const montagem = montar({
      cols: perfil.cols, lins: perfil.lins, vans, vagas: perfil.vagas, canteiros: perfil.canteiros,
      cores: escolherCores(perfil.cores, a),
      longas: 0.25 + a.n() * 0.25,
      emaranhado: 0.4 + a.n() * 0.5,
      aperto: 0.6 + a.n() * 0.4,
      espera: a.n() * 0.7,
      ocultas: perfil.mecanicas.includes('oculta') ? (p.numero < 20 ? 2 : a.int(3, 5)) : 0,
      trancadas: perfil.mecanicas.includes('trancada') ? (p.numero < 30 ? 1 : a.int(1, 3)) : 0,
      visiveis: perfil.visiveis,
    }, a);
    if (!montagem) {
      // Pátio não coube: a cada 12 falhas, pede uma van a menos.
      if (++falhas % 12 === 0) vans--;
      continue;
    }
    const fase: Fase = { ...montagem.fase, versao: VERSAO_GERADOR, semente: p.semente };
    if (perfil.mecanicas.includes('oculta') && !fase.vans.some((v) => v.oculta)) continue;
    if (perfil.mecanicas.includes('trancada') && !fase.vans.some((v) => v.tranca)) continue;
    const alvo = perfil.alvo;
    const teto: number = melhor ? melhor.desvio : Infinity;
    const modelo = criarModelo(fase);
    if (alvo && desvioDoGuloso(chanceDoGuloso(modelo), alvo) >= teto) continue;
    const g = criarGrafo(modelo, GERACAO.situacoes);
    if (!g) continue;
    const metricas = medir(fase, g, (m) => alvo !== null && desvioDasMetas(m, alvo) >= teto);
    if (!metricas) continue;
    const desvio = perfil.alvo ? desvioDasMetas(metricas, perfil.alvo) : metricas.cuidadoso === 1 ? 0 : 1;
    if (melhor && desvio >= melhor.desvio) continue;
    // Nada é aceito sem reproduzir a solução no motor real, já com trancas e cores ocultas.
    if (validarFase(fase) || !venceNoMotor(fase, montagem.solucao)) continue;
    const assinatura = assinar(fase);
    if (p.evitar?.includes(assinatura)) continue;
    melhor = { fase, assinatura, metricas, perfil, solucao: montagem.solucao, candidatas: i + 1, desvio, estourou: false };
    if (desvio === 0) break;
  }
  return { ...melhor!, candidatas: Math.min(i + 1, GERACAO.candidatas), estourou };
}
