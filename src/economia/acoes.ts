/**
 * Todas as mudanças de progresso, como funções puras: recebem o progresso e
 * devolvem outro. Prêmio, moedas e fim de partida mudam juntos, então um único
 * salvamento nunca deixa algo pela metade.
 */
import { ECONOMIA, FASES_POR_BILHETE, FASE_LIBERA_IMPOSSIVEL, FASE_LIBERA_ZEN, VERSAO_GERADOR, TRILHAS, type Dificuldade } from '../config/balanceamento';
import { ehTrilha, type Modo, type Partida, type Premio, type Progresso, type TipoItem, type Trilha } from '../dados/progresso';
import type { Chances } from '../gerador/avaliacao';
import type { FaseGerada } from '../gerador/gerar';
import { LIMITE_EXATO } from '../gerador/grande';
import { ehChefe } from '../gerador/perfil';
import type { Evento, Recusa } from '../motor/tipos';
import { abrirVagaExtra, estadoInicial, jogadasValidas, jogar } from '../motor/motor';
import { CONQUISTAS, type Conquista } from './conquistas';
import { itemPorId } from './loja';

export type Falha = 'moedas' | 'indisponivel';
export type Resposta = { ok: true; p: Progresso } | { ok: false; falha: Falha };
const ok = (p: Progresso): Resposta => ({ ok: true, p });
const nao = (falha: Falha): Resposta => ({ ok: false, falha });

const LIMITE_ASSINATURAS = 3000;

const comPartida = (p: Progresso, modo: Modo, x: Partida | null): Progresso => ({ ...p, partidas: { ...p.partidas, [modo]: x } });
const comStats = (p: Progresso, d: Partial<Record<keyof Progresso['estatisticas'], number>>): Progresso => {
  const e = { ...p.estatisticas };
  for (const [k, v] of Object.entries(d)) e[k as keyof typeof e] += v;
  return { ...p, estatisticas: e };
};
const ganhar = (p: Progresso, n: number): Progresso => comStats({ ...p, moedas: p.moedas + n }, { moedasGanhas: n });
const gastar = (p: Progresso, n: number): Progresso => comStats({ ...p, moedas: p.moedas - n }, { moedasGastas: n });

/** No zen as ajudas são livres; nos outros modos, custam moedas. */
export const custo = (modo: Modo, qual: keyof typeof ECONOMIA.custo): number => 
  (modo === 'zen' ? 0 : qual === 'desfazer' && modo === 'desafio' ? ECONOMIA.desfazerDesafio : ECONOMIA.custo[qual]);

// ---------------------------------------------------------------- partidas

export function comecarPartida(p: Progresso, modo: Modo, g: FaseGerada<Chances>, numero: number, data: string | null = null): Progresso {
  const x: Partida = {
    modo, numero, data,
    variante: ehTrilha(modo) ? p.trilhas[modo].variante : modo === 'jornada' ? p.variante : modo === 'zen' ? p.zenIndice : modo === 'impossivel' ? p.varianteImpossivel : 0,
    fase: g.fase,
    assinatura: g.assinatura,
    solucao: g.fase.vans.length > LIMITE_EXATO ? g.solucao : [],
    medidas: { ...g.metricas },
    ritmo: g.perfil.ritmo,
    mecanicas: g.perfil.mecanicas,
    estado: estadoInicial(g.fase),
    historico: [],
    tentativas: modo === 'maratona' ? p.vidasMaratona : ECONOMIA.tentativas,
    tentativasUsadas: 0,
    vagaExtra: false,
    usouAjuda: false,
    dica: null,
    repescagem: false,
    relogio: modo === 'relampago' ? relogioPara(numero, g.fase.vans.length) : null,
    situacao: 'jogando',
    premio: null,
  };
  const assinaturas = p.assinaturas.includes(g.assinatura) ? p.assinaturas : [...p.assinaturas, g.assinatura].slice(-LIMITE_ASSINATURAS);
  return comPartida({ ...p, assinaturas }, modo, x);
}

function relogioPara(nivel: number, vans: number): NonNullable<Partida['relogio']> {
  const r = TRILHAS.relampago;
  const total = Math.round(1000 * (r.folga + vans * Math.max(r.porVanMin, r.porVan - r.aperto * (nivel - 1))));
  return { total, resta: total };
}

function premiar(p: Progresso, x: Partida): Premio {
  const nada: Premio = { base: 0, semAjuda: 0, sequencia: 0, total: 0, bilhete: false, florRara: false };
  const g = ECONOMIA.ganho;
  if (x.modo === 'zen') return nada;
  if (x.modo === 'desafio') {
    if (!x.data || x.data <= p.ultimoDesafio) return nada;
    const base = Math.round(g.desafio * (x.repescagem ? g.desafioRepescagem : 1));
    const semAjuda = x.usouAjuda ? 0 : g.semAjuda;
    return { ...nada, base, semAjuda, total: base + semAjuda };
  }
  if (x.modo === 'impossivel') {
    const semAjuda = x.usouAjuda ? 0 : g.semAjuda;
    return { ...nada, base: g.impossivel, semAjuda, total: g.impossivel + semAjuda };
  }
  if (ehTrilha(x.modo)) {
    const semAjuda = x.usouAjuda ? 0 : g.semAjuda;
    const base = g[x.modo] + (x.modo === 'maratona' && x.numero % TRILHAS.maratona.marco === 0 ? g.marcoMaratona : 0);
    return { ...nada, base, semAjuda, total: base + semAjuda };
  }
  const base = ehChefe(x.numero) ? g.chefe : g.fase;
  const semAjuda = x.usouAjuda ? 0 : g.semAjuda;
  const sequencia = Math.min(g.sequenciaMax, p.sequencia * g.porSequencia);
  const marco = x.numero % FASES_POR_BILHETE === 0;
  const temBilhete = marco && x.numero / FASES_POR_BILHETE <= BILHETES_TOTAL.n;
  return { base, semAjuda, sequencia, total: base + semAjuda + sequencia, bilhete: temBilhete, florRara: marco && !temBilhete };
}

/** Preenchido por `conteudo/bilhetes` na abertura do app; evita que a economia dependa dos textos. */
export const BILHETES_TOTAL = { n: 20 };

function vencer(p: Progresso, x: Partida): Progresso {
  const premio = premiar(p, x);
  let r = comPartida(p, x.modo, { ...x, situacao: 'vitoria', premio, dica: null });
  r = comStats(r, {
    vitorias: x.modo === 'zen' ? 0 : 1,
    zen: x.modo === 'zen' ? 1 : 0,
    flores: x.fase.fila.length,
    vans: x.fase.vans.length,
  });
  if (x.modo === 'zen') return { ...r, zenIndice: r.zenIndice + 1 };
  r = comStats(ganhar(r, premio.total), {
    semAjuda: x.usouAjuda ? 0 : 1,
    dePrimeira: x.tentativasUsadas === 0 ? 1 : 0,
    naUltima: x.tentativas === 1 ? 1 : 0,
  });
  if (x.modo === 'desafio') {
    if (premio.total === 0) return r;
    return comStats({ ...r, ultimoDesafio: x.data! }, { desafios: 1 });
  }
  if (x.modo === 'impossivel') return comStats({ ...r, nivelImpossivel: x.numero + 1, varianteImpossivel: 0 }, { impossiveis: 1 });
  if (ehTrilha(x.modo)) {
    const t = { nivel: x.numero + 1, variante: x.modo === 'maratona' ? x.variante : 0 };
    r = { ...r, trilhas: { ...r.trilhas, [x.modo]: t } };
    if (x.modo !== 'maratona') return comStats(r, x.modo === 'doca' ? { docas: 1 } : { relampagos: 1 });
    const marco = x.numero % TRILHAS.maratona.marco === 0 ? 1 : 0;
    return {
      ...r, vidasMaratona: Math.min(TRILHAS.maratona.chances, x.tentativas + marco),
      estatisticas: { ...r.estatisticas, recordeMaratona: Math.max(r.estatisticas.recordeMaratona, x.numero) },
    };
  }
  const sequencia = r.sequencia + 1;
  r = comStats({ ...r, fase: x.numero + 1, variante: 0, sequencia }, { chefes: ehChefe(x.numero) ? 1 : 0 });
  r.estatisticas.melhorSequencia = Math.max(r.estatisticas.melhorSequencia, sequencia);
  return r;
}

export type RespostaToque =
  | { ok: true; p: Progresso; eventos: Evento[] }
  | { ok: false; recusa: Recusa };

export function tocar(p: Progresso, modo: Modo, van: number): RespostaToque {
  const x = p.partidas[modo];
  if (!x || x.situacao !== 'jogando') return { ok: false, recusa: { motivo: 'indisponivel' } };
  const r = jogar(x.fase, x.estado, van);
  if (!r.ok) return r;
  const nova: Partida = { ...x, estado: r.estado, historico: [...x.historico, x.estado], dica: null };
  let q = comStats(p, { jogadas: 1 });
  if (r.estado.resultado === 'vitoria') q = vencer(q, nova);
  else q = comPartida(q, modo, { ...nova, situacao: r.estado.resultado === 'derrota' ? 'derrota' : 'jogando' });
  return { ok: true, p: q, eventos: r.eventos };
}

function pagar(p: Progresso, x: Partida, qual: keyof typeof ECONOMIA.custo): Progresso | null {
  const c = custo(x.modo, qual);
  if (p.moedas < c) return null;
  return c > 0 ? gastar(p, c) : p;
}

/** Com o relógio zerado, só mais tempo ou recomeçar. */
const semTempo = (x: Partida): boolean => x.relogio?.resta === 0;
const emJogo = (x: Partida | null): x is Partida => !!x && (x.situacao === 'jogando' || x.situacao === 'derrota');

export function desfazer(p: Progresso, modo: Modo): Resposta {
  const x = p.partidas[modo];
  if (!emJogo(x) || semTempo(x) || x.historico.length === 0) return nao('indisponivel');
  const q = pagar(p, x, 'desfazer');
  if (!q) return nao('moedas');
  const estado = x.historico[x.historico.length - 1]!;
  return ok(comStats(comPartida(q, modo, { ...x, estado, historico: x.historico.slice(0, -1), dica: null, usouAjuda: true, situacao: 'jogando' }), { desfazer: 1 }));
}

/** Uma vaga a mais só ajuda se, com ela, ainda houver o que tocar. */
export function vagaExtraAjuda(x: Partida): boolean {
  return !x.vagaExtra && x.modo !== 'doca' && !semTempo(x) && abrirVagaExtra(x.fase, x.estado).resultado === 'jogando';
}

export function comprarVagaExtra(p: Progresso, modo: Modo): Resposta {
  const x = p.partidas[modo];
  if (!emJogo(x) || !vagaExtraAjuda(x)) return nao('indisponivel');
  const q = pagar(p, x, 'vagaExtra');
  if (!q) return nao('moedas');
  return ok(comStats(comPartida(q, modo, {
    ...x,
    estado: abrirVagaExtra(x.fase, x.estado),
    historico: x.historico.map((h) => abrirVagaExtra(x.fase, h)),
    vagaExtra: true, usouAjuda: true, dica: null, situacao: 'jogando',
  }), { vagasExtras: 1 }));
}

/** `van` vem do solucionador; a cobrança e o destaque são gravados juntos. */
export function pagarDica(p: Progresso, modo: Modo, van: number): Resposta {
  const x = p.partidas[modo];
  if (!x || x.situacao !== 'jogando' || x.dica !== null || !jogadasValidas(x.fase, x.estado).includes(van)) return nao('indisponivel');
  const q = pagar(p, x, 'dica');
  if (!q) return nao('moedas');
  return ok(comStats(comPartida(q, modo, { ...x, dica: van, usouAjuda: true }), { dicas: 1 }));
}

/** Recomeça a mesma fase. Gasta uma tentativa se alguma jogada foi feita. */
export function reiniciar(p: Progresso, modo: Modo): Resposta {
  const x = p.partidas[modo];
  if (!emJogo(x)) return nao('indisponivel');
  if (x.situacao === 'jogando' && x.estado.jogadas === 0 && x.historico.length === 0) return ok(p);
  const perdeu = x.situacao === 'derrota';
  const tentativas = modo === 'zen' || x.repescagem ? x.tentativas : x.tentativas - 1;
  let q = perdeu ? comStats(p, { derrotas: 1 }) : p;
  if (modo === 'maratona') q = { ...q, vidasMaratona: tentativas };
  return ok(comPartida(q, modo, {
    ...x,
    estado: estadoInicial(x.fase, x.vagaExtra ? 1 : 0),
    relogio: x.relogio && { ...x.relogio, resta: x.relogio.total },
    historico: [], dica: null, tentativas, tentativasUsadas: x.tentativasUsadas + 1,
    situacao: tentativas > 0 ? 'jogando' : 'semTentativas',
  }));
}

export function comprarTentativas(p: Progresso, modo: Modo): Resposta {
  const x = p.partidas[modo];
  if (!x || x.situacao !== 'semTentativas' || modo === 'maratona') return nao('indisponivel');
  const q = pagar(p, x, 'tentativas');
  if (!q) return nao('moedas');
  return ok(comPartida(q, modo, { ...x, tentativas: ECONOMIA.tentativas, situacao: 'jogando' }));
}

/** Sem tentativas: troca por outra fase da mesma dificuldade. Na Jornada, zera a sequência. */
export function trocarFase(p: Progresso, modo: 'jornada' | 'impossivel' | 'relampago' | 'doca' = 'jornada'): Resposta {
  if (p.partidas[modo]?.situacao !== 'semTentativas') return nao('indisponivel');
  if (modo === 'impossivel') return ok(comPartida({ ...p, varianteImpossivel: p.varianteImpossivel + 1 }, modo, null));
  if (ehTrilha(modo)) return ok(comPartida({ ...p, trilhas: { ...p.trilhas, [modo]: { ...p.trilhas[modo], variante: p.trilhas[modo].variante + 1 } } }, modo, null));
  return ok(comPartida({ ...p, variante: p.variante + 1, sequencia: 0 }, 'jornada', null));
}

/** Maratona encerrada: volta ao primeiro pátio, com outros pátios. */
export function novaCorrida(p: Progresso): Resposta {
  if (p.partidas.maratona?.situacao !== 'semTentativas') return nao('indisponivel');
  const maratona = { nivel: 1, variante: p.trilhas.maratona.variante + 1 };
  return ok(comPartida({ ...p, trilhas: { ...p.trilhas, maratona }, vidasMaratona: TRILHAS.maratona.chances }, 'maratona', null));
}

/** O relógio do Relâmpago andou. Ao zerar, a rodada acaba como qualquer derrota. */
export function passarTempo(p: Progresso, ms: number): Progresso {
  const x = p.partidas.relampago;
  if (x?.situacao !== 'jogando' || !x.relogio) return p;
  const resta = Math.max(0, Math.round(x.relogio.resta - Math.max(0, ms)));
  return comPartida(p, 'relampago', { ...x, relogio: { ...x.relogio, resta }, situacao: resta > 0 ? 'jogando' : 'derrota' });
}

export function comprarTempo(p: Progresso): Resposta {
  const x = p.partidas.relampago;
  if (x?.situacao !== 'derrota' || !x.relogio || !semTempo(x)) return nao('indisponivel');
  const q = pagar(p, x, 'tempo');
  if (!q) return nao('moedas');
  return ok(comPartida(q, 'relampago', { ...x, relogio: { ...x.relogio, resta: TRILHAS.relampago.extra * 1000 }, usouAjuda: true, situacao: 'jogando' }));
}

/** Desafio sem tentativas: segue de graça, com prêmio menor. */
export function continuarDesafio(p: Progresso): Resposta {
  const x = p.partidas.desafio;
  if (x?.situacao !== 'semTentativas') return nao('indisponivel');
  return ok(comPartida(p, 'desafio', { ...x, tentativas: 1, repescagem: true, situacao: 'jogando' }));
}

/** Sai da tela de vitória. O prêmio já foi pago quando a fase terminou. */
export function encerrarVitoria(p: Progresso, modo: Modo): Progresso {
  return p.partidas[modo]?.situacao === 'vitoria' ? comPartida(p, modo, null) : p;
}

/** Pátio do Impossível de uma versão anterior, ainda sem nenhuma jogada: dá lugar ao da versão atual. */
export function renovarImpossivel(p: Progresso): Progresso {
  const x = p.partidas.impossivel;
  return intocada(x) && x.fase.versao < VERSAO_GERADOR ? comPartida(p, 'impossivel', null) : p;
}

/** Fase montada em que ela ainda não mexeu nem gastou nada. */
const intocada = (x: Partida | null): x is Partida =>
  !!x && x.situacao === 'jogando' && x.historico.length === 0 && x.tentativasUsadas === 0 && !x.usouAjuda;

/**
 * Troca a dificuldade da Jornada e do zen. Uma fase ainda intocada é montada de
 * novo no nível escolhido; uma já começada fica como está, para a troca não
 * servir de fuga nem apagar o que ela jogou.
 */
export function trocarDificuldade(p: Progresso, dificuldade: Dificuldade): Progresso {
  if (p.config.dificuldade === dificuldade) return p;
  let q: Progresso = { ...p, config: { ...p.config, dificuldade } };
  for (const modo of ['jornada', 'zen'] as const) {
    const x = q.partidas[modo];
    // As fases 1 a 3 são iguais em todos os níveis.
    if (!intocada(x) || (modo === 'jornada' && x.numero <= 3)) continue;
    // Não foi jogada: voltar ao nível anterior devolve a mesma fase, sem sorteio novo.
    q = comPartida({ ...q, assinaturas: q.assinaturas.filter((a) => a !== x.assinatura) }, modo, null);
  }
  return q;
}

export const descartarPartida = (p: Progresso, modo: Modo): Progresso => comPartida(p, modo, null);

// ---------------------------------------------------------------- diário, bilhetes, loja, conquistas

/** Datas só andam para a frente: voltar o relógio não repete prêmio. */
export const presenteDisponivel = (p: Progresso, hoje: string): boolean => hoje > p.ultimoPresente;
export const desafioDisponivel = (p: Progresso, hoje: string): boolean => hoje > p.ultimoDesafio;
export const impossivelLiberado = (p: Progresso): boolean => p.fase >= FASE_LIBERA_IMPOSSIVEL;
export const zenLiberado = (p: Progresso): boolean => p.fase >= FASE_LIBERA_ZEN;

/**
 * Se o relógio esteve adiantado e um prêmio foi recebido "no futuro", a data
 * guardada volta para hoje. Sem isso, os prêmios sumiriam até aquele dia
 * chegar. Hoje segue sem prêmio; um dia de folga cobre viagens de fuso.
 */
export function acertarRelogio(p: Progresso, hoje: string): Progresso {
  const limite = new Date(Date.parse(`${hoje}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const certo = (d: string): string => (d > limite ? hoje : d);
  const [presente, desafio] = [certo(p.ultimoPresente), certo(p.ultimoDesafio)];
  return presente === p.ultimoPresente && desafio === p.ultimoDesafio ? p : { ...p, ultimoPresente: presente, ultimoDesafio: desafio };
}

export function receberPresente(p: Progresso, hoje: string): Resposta {
  if (!presenteDisponivel(p, hoje)) return nao('indisponivel');
  return ok({ ...ganhar(p, ECONOMIA.ganho.presenteDiario), ultimoPresente: hoje });
}

export const bilhetesGanhos = (p: Progresso): number => Math.min(BILHETES_TOTAL.n, Math.floor((p.fase - 1) / FASES_POR_BILHETE));

export function abrirBilhete(p: Progresso): Resposta {
  if (p.bilhetesAbertos >= bilhetesGanhos(p)) return nao('indisponivel');
  return ok({ ...p, bilhetesAbertos: p.bilhetesAbertos + 1 });
}

export function comprarItem(p: Progresso, tipo: TipoItem, id: string): Resposta {
  const item = itemPorId(tipo, id);
  if (!item || p.itens[tipo].includes(id)) return nao('indisponivel');
  if (p.moedas < item.preco) return nao('moedas');
  return ok({ ...gastar(p, item.preco), itens: { ...p.itens, [tipo]: [...p.itens[tipo], id] }, usando: { ...p.usando, [tipo]: id } });
}

export function usarItem(p: Progresso, tipo: TipoItem, id: string): Resposta {
  if (!p.itens[tipo].includes(id)) return nao('indisponivel');
  return ok({ ...p, usando: { ...p.usando, [tipo]: id } });
}

export const trilhaLiberada = (p: Progresso, t: Trilha): boolean => p.fase >= TRILHAS.libera[t];

/** Paga as conquistas recém-cumpridas. Chamado depois de cada ação, no mesmo salvamento. */
export function conferirConquistas(p: Progresso): { p: Progresso; novas: Conquista[] } {
  const novas = CONQUISTAS.filter((c) => !p.conquistas.includes(c.id) && c.valor(p) >= c.meta);
  if (novas.length === 0) return { p, novas };
  const total = novas.reduce((s, c) => s + c.premio, 0);
  return { p: { ...ganhar(p, total), conquistas: [...p.conquistas, ...novas.map((c) => c.id)] }, novas };
}
