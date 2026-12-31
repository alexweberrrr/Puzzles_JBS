/** Gera e mede os pátios gigantes. Uso: npm run gigantes [quantos por faixa] */
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { GIGANTES, VERSAO_GERADOR, type Gigante } from '../src/config/balanceamento';
import { criarAcaso } from '../src/gerador/aleatorio';
import { criarModeloGrande, cuidadoso, guloso, partida } from '../src/gerador/grande';
import { gerarFase, sementeDesafio, sementeImpossivel } from '../src/gerador/gerar';
import { resolver, venceNoMotor } from '../src/gerador/solucionador';
import { estadoInicial, validarFase } from '../src/motor/motor';

const POR_FAIXA = Number(process.argv[2] ?? 24);
const PARTIDAS = 24;
const FAIXAS: [string, Gigante, (i: number) => { semente: string; numero: number }][] = [
  ['Desafio do dia', 'desafio', (i) => ({ semente: sementeDesafio(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)), numero: 1 })],
  ...([[1, 10], [11, 20], [21, 30], [31, 45]] as const).map(([de, ate]): (typeof FAIXAS)[number] => [
    `Impossível ${de}-${ate}`, 'impossivel', (i) => { const n = de + (i % (ate - de + 1)); return { semente: sementeImpossivel(`medida${i}`, n, 0), numero: n }; }]),
];
interface Linha { f: number; lado: number; vans: number; ms: number; valida: boolean; assinatura: string; aleatorio: number; guloso: number; cuidadoso: number; dica: boolean; dicaMs: number; desvio: number }

if (process.env.PARTE !== undefined) {
  const [parte, partes] = process.env.PARTE.split('/').map(Number) as [number, number];
  const r: Linha[] = [];
  let k = 0;
  FAIXAS.forEach(([, gigante, pedido], f) => {
    for (let i = 0; i < POR_FAIXA; i++) {
      if (k++ % partes !== parte) continue;
      const t = performance.now();
      const g = gerarFase({ ...pedido(i), gigante });
      const ms = performance.now() - t;
      // Mede de novo com sorteios que o gerador não viu: sem isso, a escolha da melhor candidata enfeitaria o número.
      const a = criarAcaso(`medida:${g.fase.semente}`);
      const m = criarModeloGrande(g.fase);
      const taxa = (robo: typeof guloso, n: number): number => { let v = 0; for (let j = 0; j < n; j++) if (partida(m, robo, a) === m.n) v++; return v / n; };
      const td = performance.now();
      const d = resolver(g.fase, estadoInicial(g.fase), 120_000);
      const dicaMs = performance.now() - td;
      r.push({ f, lado: g.fase.cols, vans: g.fase.vans.length, ms, assinatura: g.assinatura, desvio: g.desvio,
        valida: validarFase(g.fase) === null && venceNoMotor(g.fase, g.solucao) && (d.tipo !== 'solucao' || venceNoMotor(g.fase, d.jogadas)),
        aleatorio: g.metricas.aleatorio, guloso: taxa(guloso, 100), cuidadoso: taxa(cuidadoso, PARTIDAS), dica: d.tipo === 'solucao', dicaMs });
    }
  });
  process.send!(r, () => process.exit(0));
} else {
  const partes = Math.min(4, cpus().length);
  const L = (await Promise.all(Array.from({ length: partes }, (_, p) => new Promise<Linha[]>((ok, erro) => {
    const c = fork(process.argv[1]!, process.argv.slice(2), { env: { ...process.env, PARTE: `${p}/${partes}` } });
    c.on('message', (x) => ok(x as Linha[]));
    c.on('exit', (s, sinal) => { if (s !== 0) erro(new Error(`parte ${p} falhou: ${s ?? sinal}`)); });
  })))).flat();
  const media = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;
  const pc = (x: number): string => `${(x * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
  const faixa = (xs: number[]): string => { const [a, b] = [Math.min(...xs), Math.max(...xs)]; return a === b ? `${a}` : `${a} a ${b}`; };
  const invalidas = L.filter((l) => !l.valida).length;
  const repetidas = L.length - new Set(L.map((l) => l.assinatura)).size;
  const linhas = FAIXAS.map(([nome], f) => {
    const x = L.filter((l) => l.f === f);
    return `| ${nome} | ${x.length} | ${faixa(x.map((l) => l.lado))} | ${faixa(x.map((l) => l.vans))} | ${pc(media(x.map((l) => l.aleatorio)))} | ${pc(media(x.map((l) => l.guloso)))} | ${pc(media(x.map((l) => l.cuidadoso)))} (${pc(Math.min(...x.map((l) => l.cuidadoso)))} a ${pc(Math.max(...x.map((l) => l.cuidadoso)))}) | ${pc(media(x.map((l) => (l.dica ? 1 : 0))))} | ${Math.round(media(x.map((l) => l.ms)))} / ${Math.round(Math.max(...x.map((l) => l.ms)))} |`;
  });
  const texto = ['# Relatório dos pátios gigantes', '', `Gerado por \`npm run gigantes -- ${POR_FAIXA}\` · gerador v${VERSAO_GERADOR} · ${GIGANTES.candidatas} candidatas por pátio, no máximo.`, '',
    `- Pátios gerados: **${L.length}**`, `- Com solução reproduzida no motor real, sem ajuda: **${L.length - invalidas}**`, `- Repetidos: **${repetidas}**`, '',
    `As chances são **estimadas** por partidas simuladas em cada pátio (100 do guloso, ${PARTIDAS} do cuidadoso), com sorteios diferentes dos usados na geração. O mapa completo não cabe neste tamanho. A busca cega não conhece a resposta; no jogo, a dica parte da solução provada e só usa essa busca quando a partida saiu do caminho.`, '',
    '| Pátio | Amostra | Lado | Vans | Aleatório | Guloso | Cuidadoso (menor a maior) | Busca cega acha saída no começo | Geração, média / máx (ms) |', '|---|---|---|---|---|---|---|---|---|', ...linhas, ''].join('\n');
  writeFileSync('RELATORIO_GIGANTES.md', texto);
  console.log(texto);
  console.log(`busca cega: ${Math.round(media(L.map((l) => l.dicaMs)))} ms em média, máximo ${Math.round(Math.max(...L.map((l) => l.dicaMs)))}`);
  if (invalidas || repetidas) process.exitCode = 1;
}
