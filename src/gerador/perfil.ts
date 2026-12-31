/** Decide o que cada número de fase pede: tamanho, ritmo, novidades e formato. */
import {
  ALVOS, CHANCE_DUPLA, CHANCE_FORMATO, CHANCE_NOVIDADE, CHANCE_TRES_VAGAS, ESTREIAS, FAIXAS, NIVEIS, RITMO_DA_DEZENA,
  VISIVEIS_NEBLINA, type Alvo, type Dificuldade, type Faixa, type Mecanica, type Ritmo,
} from '../config/balanceamento';
import type { Acaso } from './aleatorio';

export interface Perfil {
  faixa: string;
  ritmo: Ritmo;
  cols: number;
  lins: number;
  vans: number;
  cores: number;
  vagas: number;
  mecanicas: Mecanica[];
  formato: string;
  canteiros: number[];
  visiveis: number;
  alvo: Alvo | null;
}

export const faixaDaFase = (n: number): Faixa => FAIXAS.find((f) => n >= f.de && n <= f.ate)!;

export function ritmoDaFase(n: number): Ritmo {
  return n <= 3 ? 'tutorial' : RITMO_DA_DEZENA[n % 10]!;
}

export const ehChefe = (n: number): boolean => ritmoDaFase(n) === 'chefe';

/** Desenhos de pátio: `#` é canteiro. */
const FORMATOS: Record<string, string[]> = {
  praça: ['........', '........', '........', '........', '...##...', '...##...', '........', '........', '........', '........'],
  cantos: ['##....##', '#......#', '........', '........', '........', '........', '........', '........', '#......#', '##....##'],
  escada: ['#####...', '###.....', '##......', '........', '........', '........', '........', '......##', '.....###', '...#####'],
  ampulheta: ['........', '........', '........', '#......#', '##....##', '##....##', '#......#', '........', '........', '........'],
  jardineiras: ['........', '........', '.#....#.', '.#....#.', '........', '........', '.#....#.', '.#....#.', '........', '........'],
  esquina: ['........', '........', '........', '........', '........', '........', '.....###', '.....###', '.....###', '.....###'],
};

function mecanicasDaFase(n: number, a: Acaso): Mecanica[] {
  const estreia = (Object.keys(ESTREIAS) as Mecanica[]).find((m) => ESTREIAS[m] === n);
  if (estreia) return [estreia];
  const liberadas = (Object.keys(ESTREIAS) as Mecanica[]).filter((m) => ESTREIAS[m] < n);
  if (liberadas.length === 0 || !a.chance(ehChefe(n) ? 1 : CHANCE_NOVIDADE)) return [];
  const sorteio = a.embaralhar(liberadas);
  const quantas = n > ESTREIAS.neblina && a.chance(ehChefe(n) ? 0.7 : CHANCE_DUPLA) ? 2 : 1;
  return sorteio.slice(0, quantas).sort();
}

export function perfilDaFase(n: number, a: Acaso, dificuldade: Dificuldade = 'normal'): Perfil {
  const f = faixaDaFase(n);
  const ritmo = ritmoDaFase(n);
  const mecanicas = mecanicasDaFase(n, a);
  // Dentro da faixa, a quantidade cresce aos poucos; fases de respiro ficam no começo do intervalo.
  const avanco = f.ate === Infinity ? a.n() : (n - f.de) / Math.max(1, f.ate - f.de);
  const jeito = ritmo === 'chefe' ? 1 : ritmo === 'respiro' ? avanco * 0.5 : ritmo === 'intensa' ? 0.3 + avanco * 0.6 : avanco * 0.8;
  let vans = Math.round(f.vans[0] + (f.vans[1] - f.vans[0]) * jeito);
  let cores = f.cores[0] + (f.cores[1] > f.cores[0] && (ritmo === 'chefe' || a.n() < 0.2 + avanco * 0.6) ? 1 : 0);
  let vagas = f.vagas;
  if (f.nome === '11-30' && (ritmo === 'respiro' || (ritmo === 'normal' && n < 20))) vagas = 5;
  let formato = 'livre';
  let canteiros: number[] = [];
  if (n > 60) {
    if ((ritmo === 'normal' || ritmo === 'intensa') && a.chance(CHANCE_TRES_VAGAS)) {
      vagas = 3;
      cores = f.cores[0];
      vans = Math.min(vans, 23);
    }
    if (n > 100 && a.chance(CHANCE_FORMATO)) {
      // Chefes já têm mais vans: ficam só com os formatos que roubam pouco espaço.
      formato = a.escolher(ritmo === 'chefe' ? ['praça', 'jardineiras'] : Object.keys(FORMATOS));
      if (ritmo === 'chefe') mecanicas.length = 1;
      canteiros = FORMATOS[formato]!.flatMap((l, y) => [...l].flatMap((c, x) => (c === '#' ? [y * f.cols + x] : [])));
      vans = Math.min(vans, Math.floor((f.cols * f.lins - canteiros.length) * (ritmo === 'chefe' ? 0.34 : 0.32)));
    }
  }
  let alvo = ritmo === 'tutorial' ? null : ALVOS[f.nome]![ritmo];
  if (alvo && ritmo !== 'tutorial' && dificuldade !== 'normal') {
    const nivel = NIVEIS[dificuldade];
    vans = Math.round(vans * nivel.vans);
    vagas = Math.min(nivel.vagas[1], Math.max(nivel.vagas[0], vagas));
    alvo = nivel.alvo(alvo, ritmo);
  }
  return {
    faixa: f.nome, ritmo, cols: f.cols, lins: f.lins, vans, cores, vagas, mecanicas, formato, canteiros,
    visiveis: mecanicas.includes('neblina') ? a.int(...VISIVEIS_NEBLINA) : 0,
    alvo,
  };
}
