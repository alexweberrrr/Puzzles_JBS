/**
 * Gera fases de todas as faixas em paralelo, confere cada uma no motor real,
 * procura repetições e escreve RELATORIO_FASES.md.
 * Uso: npm run fases [-- <fases por grupo>]   (padrão: 420 por faixa, 2.160 no total)
 */
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { availableParallelism, cpus } from 'node:os';
import { estadoInicial, floresVisiveis, jogadasValidas, jogar, validarFase } from '../src/motor/motor';
import type { Fase } from '../src/motor/tipos';
import { criarAcaso, hash32 } from '../src/gerador/aleatorio';
import { criarGrafo, criarModelo, chave, noInicial, aplicar } from '../src/gerador/grafo';
import { escolhasCuidadoso } from '../src/gerador/robos';
import { gerarFase, sementeJornada } from '../src/gerador/gerar';
import { resolver, venceNoMotor } from '../src/gerador/solucionador';
import { DIFICULDADES, FAIXAS, GERACAO, VERSAO_GERADOR, type Dificuldade } from '../src/config/balanceamento';

const POR_FAIXA = +(process.argv[2] ?? 420);
const PARTIDAS = 400;
/** npm run fases -- 420 dificil */
const NIVEL = (process.argv[3] ?? 'normal') as Dificuldade;
if (!DIFICULDADES.includes(NIVEL)) throw new Error(`nível desconhecido: ${NIVEL}`);
const ARQUIVO = NIVEL === 'normal' ? 'RELATORIO_FASES.md' : `RELATORIO_FASES_${NIVEL.toUpperCase()}.md`;
/** Acima disto, a fase é fácil demais para o nível: [até a fase, aleatório, guloso]. */
const TETOS: Record<Dificuldade, [number, number, number][]> = {
  tranquila: [[10, 0.5, 0.9], [30, 0.3, 0.9], [Infinity, 0.15, 0.9]],
  normal: [[10, 0.25, 1], [30, 0.08, 0.5], [Infinity, 0.02, 0.25]],
  dificil: [[10, 0.15, 0.5], [30, 0.04, 0.3], [Infinity, 0.01, 0.15]],
};

interface Linha {
  n: number; faixa: string; ritmo: string; assinatura: string; ms: number; desvio: number; candidatas: number; erro: string | null;
  m: Record<string, number>; vans: number; mecanicas: string; formato: string; vagas: number;
  mc: { aleatorio: number; guloso: number; cuidadoso: number } | null;
}

/** Joga partidas de verdade no motor, sem usar o cálculo exato. */
function amostrar(fase: Fase, semente: string): Linha['mc'] {
  const a = criarAcaso(semente);
  const m = criarModelo(fase);
  const g = criarGrafo(m, 200_000)!;
  const indice = new Map(g.nos.map((n, i) => [chave(m, n), i]).filter(([, i]) => i !== 1) as [number, number][]);
  const guloso = (e: ReturnType<typeof estadoInicial>, livres: number[]): number => {
    const vagas = new Map<number, number>();
    for (const v of e.vagas) if (v) {
      const d = fase.vans[v.van]!;
      vagas.set(d.cor, (vagas.get(d.cor) ?? 0) + d.tam * 2 - v.flores);
    }
    for (const c of floresVisiveis(fase, e).slice(0, 24)) {
      const s = vagas.get(c) ?? 0;
      if (s > 0) { vagas.set(c, s - 1); continue; }
      const op = livres.filter((v) => fase.vans[v]!.cor === c);
      if (op.length) return a.escolher(op);
    }
    return a.escolher(livres);
  };
  const jogarAte = (escolher: (e: ReturnType<typeof estadoInicial>, l: number[], no: ReturnType<typeof noInicial>) => number): number => {
    let vitorias = 0;
    for (let i = 0; i < PARTIDAS; i++) {
      let e = estadoInicial(fase);
      let no = noInicial();
      while (e.resultado === 'jogando') {
        const v = escolher(e, jogadasValidas(fase, e), no);
        const r = jogar(fase, e, v);
        if (!r.ok) throw new Error('jogada recusada');
        no = aplicar(m, no, v);
        e = r.estado;
      }
      if (e.resultado === 'vitoria') vitorias++;
    }
    return vitorias / PARTIDAS;
  };
  return {
    aleatorio: jogarAte((_, l) => a.escolher(l)),
    guloso: jogarAte(guloso),
    cuidadoso: jogarAte((_, __, no) => {
      const i = indice.get(chave(m, no))!;
      return g.mov[i]![a.escolher(escolhasCuidadoso(g, i))]!;
    }),
  };
}

function lista(): { jogador: string; n: number }[] {
  const r: { jogador: string; n: number }[] = [];
  for (const f of FAIXAS) {
    const ate = f.ate === Infinity ? 400 : f.ate;
    const total = f.nome === '1-3' ? Math.round(POR_FAIXA / 7) : POR_FAIXA;
    for (let i = 0; i < total; i++) {
      const largura = ate - f.de + 1;
      r.push({ jogador: `teste${Math.floor(i / largura)}`, n: f.de + (i % largura) });
    }
  }
  return r;
}

const parte = process.env.PARTE;
const PROCESSOS = Math.max(1, availableParallelism());
if (parte !== undefined) {
  const linhas: Linha[] = [];
  lista().forEach(({ jogador, n }, i) => {
    if (hash32(`${i}`) % PROCESSOS !== +parte) return;
    const semente = sementeJornada(jogador, n, 0, NIVEL);
    const t = performance.now();
    const g = gerarFase({ semente, numero: n, dificuldade: NIVEL });
    const ms = performance.now() - t;
    let erro = validarFase(g.fase);
    if (!erro && !venceNoMotor(g.fase, g.solucao)) erro = 'solução de montagem não vence no motor';
    if (!erro) {
      const b = resolver(g.fase, estadoInicial(g.fase));
      if (b.tipo !== 'solucao' || !venceNoMotor(g.fase, b.jogadas)) erro = `solucionador: ${b.tipo}`;
    }
    if (!erro && i % 25 === 0 && gerarFase({ semente, numero: n, dificuldade: NIVEL }).assinatura !== g.assinatura) erro = 'geração não é determinística';
    linhas.push({
      n, faixa: g.perfil.faixa, ritmo: g.perfil.ritmo, assinatura: g.assinatura, ms, desvio: g.desvio, candidatas: g.candidatas, erro,
      m: g.metricas as unknown as Record<string, number>, vans: g.fase.vans.length, mecanicas: g.perfil.mecanicas.join('+') || '-',
      formato: g.perfil.formato, vagas: g.fase.vagas,
      mc: i % 20 === 0 ? amostrar(g.fase, semente) : null,
    });
  });
  process.send!(linhas, () => process.exit(0));
} else {
  const inicio = performance.now();
  const partes = await Promise.all(Array.from({ length: PROCESSOS }, (_, p) => new Promise<Linha[]>((ok, falhou) => {
    let r: Linha[] | null = null;
    const f = fork(process.argv[1]!, process.argv.slice(2), { env: { ...process.env, PARTE: String(p) } });
    f.on('message', (x) => { r = x as Linha[]; });
    f.on('exit', (c) => (r ? ok(r) : falhou(new Error(`processo ${p} saiu com ${c}`))));
  })));
  const L = partes.flat();
  const erros = L.filter((l) => l.erro);
  const repetidas = L.length - new Set(L.map((l) => l.assinatura)).size;
  const media = (ls: Linha[], f: (l: Linha) => number): number => ls.reduce((s, l) => s + f(l), 0) / ls.length;
  const max = (ls: Linha[], f: (l: Linha) => number): number => Math.max(...ls.map(f));
  const p95 = (ls: Linha[], f: (l: Linha) => number): number => ls.map(f).sort((a, b) => a - b)[Math.floor(ls.length * 0.95)]!;
  const pc = (v: number): string => `${(v * 100).toFixed(v < 0.01 && v > 0 ? 2 : 1).replace('.', ',')}%`;
  const d = (v: number, c = 1): string => v.toFixed(c).replace('.', ',');
  const o: string[] = [];
  o.push(`# Relatório de fases: dificuldade ${NIVEL === 'dificil' ? 'difícil' : NIVEL}`, '', `Gerado por \`npm run fases -- ${POR_FAIXA} ${NIVEL}\` · gerador v${VERSAO_GERADOR} · ${GERACAO.candidatas} candidatas por fase, no máximo.`, '',
    `- Fases geradas: **${L.length}**`,
    `- Com solução reproduzida no motor real, sem ajuda: **${L.length - erros.length}** (${pc((L.length - erros.length) / L.length)})`,
    `- Repetidas: **${repetidas}**`,
    `- Tempo de geração (${cpus()[0]?.model ?? 'CPU'}, ${PROCESSOS} em paralelo): média ${d(media(L, (l) => l.ms), 0)} ms, 95% até ${d(p95(L, (l) => l.ms), 0)} ms, máximo ${d(max(L, (l) => l.ms), 0)} ms`, '',
    'As chances são exatas: o gerador percorre todas as situações alcançáveis da fase e calcula a probabilidade de vitória de cada robô, o que equivale a infinitas partidas.', '',
    '## Chance de vitória por faixa', '',
    '| Fases | Amostra | Aleatório (pior caso) | Guloso (pior caso) | Cuidadoso |', '|---|---|---|---|---|');
  for (const f of FAIXAS) {
    const ls = L.filter((l) => l.faixa === f.nome);
    o.push(`| ${f.nome} | ${ls.length} | ${pc(media(ls, (l) => l.m.aleatorio!))} (${pc(max(ls, (l) => l.m.aleatorio!))}) | ${pc(media(ls, (l) => l.m.guloso!))} (${pc(max(ls, (l) => l.m.guloso!))}) | ${pc(media(ls, (l) => l.m.cuidadoso!))} |`);
  }
  o.push('', '## Por ritmo', '', 'Entre parênteses, o pior caso. "Críticas" são decisões em que uma opção plausível leva à derrota; o segundo número é a média do mínimo entre os caminhos vencedores.', '',
    '| Fases | Ritmo | n | Aleatório | Guloso | Cuidadoso | Válidas/turno | Que vencem | Críticas | Erro→derrota | Cadeia média/máx | Sem escolha | Vans | Metas cumpridas |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const f of FAIXAS) for (const r of ['tutorial', 'respiro', 'normal', 'intensa', 'chefe']) {
    const ls = L.filter((l) => l.faixa === f.nome && l.ritmo === r);
    if (!ls.length) continue;
    const x = (k: string) => media(ls, (l) => l.m[k]!);
    o.push(`| ${f.nome} | ${r} | ${ls.length} | ${pc(x('aleatorio'))} (${pc(max(ls, (l) => l.m.aleatorio!))}) | ${pc(x('guloso'))} (${pc(max(ls, (l) => l.m.guloso!))}) | ${pc(x('cuidadoso'))} | ${d(x('jogadasPorTurno'))} | ${d(x('jogadasQueVencem'))} | ${d(x('criticas'))} / ${d(x('criticasMin'))} | ${d(x('jogadasAteDerrota'))} | ${d(x('cadeiaMedia'))} / ${d(x('cadeiaMax'))} | ${d(x('trechoSemEscolha'))} | ${d(media(ls, (l) => l.vans))} | ${pc(ls.filter((l) => l.desvio === 0).length / ls.length)} |`);
  }
  o.push('', '## Por novidade (fase 11 em diante)', '', '| Novidades | n | Guloso | Cuidadoso | Menor cuidadoso | Críticas |', '|---|---|---|---|---|---|');
  const altas = L.filter((l) => l.n > 10);
  for (const m of [...new Set(altas.map((l) => l.mecanicas))].sort()) {
    const ls = altas.filter((l) => l.mecanicas === m);
    o.push(`| ${m} | ${ls.length} | ${pc(media(ls, (l) => l.m.guloso!))} | ${pc(media(ls, (l) => l.m.cuidadoso!))} | ${pc(Math.min(...ls.map((l) => l.m.cuidadoso!)))} | ${d(media(ls, (l) => l.m.criticas!))} |`);
  }
  o.push('', '## Decisões críticas', '',
    `- Fase 11 em diante com menos de 3 em média: ${altas.filter((l) => l.m.criticas! < 3).length} de ${altas.length}`,
    `- Chefes (fase 10 em diante) com menos de 5 em média: ${L.filter((l) => l.ritmo === 'chefe' && l.m.criticas! < 5).length} de ${L.filter((l) => l.ritmo === 'chefe').length}`,
    `- Chefes (fase 20 em diante) com menos de 5 mesmo no caminho mais fácil: ${altas.filter((l) => l.ritmo === 'chefe' && l.m.criticasMin! < 5).length} de ${altas.filter((l) => l.ritmo === 'chefe').length}`);
  const mc = L.filter((l) => l.mc);
  const dif = (k: 'aleatorio' | 'guloso' | 'cuidadoso') => [media(mc, (l) => l.m[k]!), media(mc, (l) => l.mc![k]), max(mc, (l) => Math.abs(l.m[k]! - l.mc![k]))] as const;
  o.push('', '## Conferência por amostragem no motor real', '', `${mc.length} fases, ${PARTIDAS} partidas por robô em cada uma.`, '', '| Robô | Exato | Amostrado | Maior diferença numa fase |', '|---|---|---|---|');
  for (const k of ['aleatorio', 'guloso', 'cuidadoso'] as const) {
    const [e, a, m] = dif(k);
    o.push(`| ${k} | ${pc(e)} | ${pc(a)} | ${pc(m)} |`);
  }
  o.push('');
  writeFileSync(ARQUIVO, o.join('\n'));
  console.log(o.join('\n'));
  console.log(`tempo total ${((performance.now() - inicio) / 1000).toFixed(0)} s`);
  for (const l of erros.slice(0, 10)) console.error('ERRO', l.n, l.erro);
  // Metas de reprovação: nada sem solução, nada repetido, nada fácil demais.
  const faceis = L.filter((l) => {
    const [, aleatorio, guloso] = TETOS[NIVEL].find(([ate]) => l.n <= ate)!;
    return l.n >= 4 && (l.m.aleatorio! > aleatorio || l.m.guloso! > guloso + 1e-9);
  });
  console.log('fáceis demais para o nível:', faceis.length, faceis.slice(0, 5).map((l) => `${l.n}: ${pc(l.m.aleatorio!)}/${pc(l.m.guloso!)}`).join(' '));
  if (erros.length || repetidas || faceis.length) process.exit(1);
}
