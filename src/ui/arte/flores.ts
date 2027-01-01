/**
 * Flores desenhadas por geometria: cada espécie é uma lista de peças e cada
 * estilo da loja pinta as mesmas peças de um jeito. A silhueta nunca muda,
 * então o estilo não atrapalha a leitura.
 */
import { TINTAS, type Tinta } from './cores';

type Papel = 'petala' | 'frente' | 'miolo' | 'folha' | 'traco';
interface Peca { d: string; papel: Papel; giro?: number }

const giros = (n: number, d: string, papel: Papel, fase = 0): Peca[] =>
  Array.from({ length: n }, (_, i) => ({ d, papel, giro: fase + (360 / n) * i }));
const circulo = (cx: number, cy: number, r: number): string => `M${cx - r},${cy}a${r},${r} 0 1,0 ${r * 2},0a${r},${r} 0 1,0 ${-r * 2},0z`;

/** Peças num quadro de 40×40, com centro em 20,20. */
const ESPECIES: Peca[][] = [
  // rosa: camadas em espiral
  [
    ...giros(5, 'M20,20C11,17 10,4 20,2.5C30,4 29,17 20,20z', 'petala'),
    { d: circulo(20, 20, 9.5), papel: 'frente' },
    { d: 'M20,20.5c1.6,-1.8 -1.6,-3.6 -3,-1.4c-1.9,3.2 2.8,5.9 5.7,3.2c3.7,-3.7 .3,-9.2 -4.6,-8.4', papel: 'traco' },
    { d: 'M12.4,18c-1,5.4 3.4,9.4 8,9.1', papel: 'traco' },
  ],
  // girassol: pétalas pontudas e miolo grande
  [...giros(12, 'M20,20C15.8,11 17.6,5 20,1.6C22.4,5 24.2,11 20,20z', 'petala'), { d: circulo(20, 20, 7.6), papel: 'miolo' }],
  // miosótis: cinco pétalas redondas
  [...giros(5, circulo(20, 10.6, 7.7), 'petala'), { d: circulo(20, 20, 4), papel: 'miolo' }],
  // margarida: pétalas finas e separadas
  [...giros(9, 'M20,18C16.4,14 16.4,4 20,2.2C23.6,4 23.6,14 20,18z', 'petala'), { d: circulo(20, 20, 5), papel: 'miolo' }],
  // lavanda: espiga
  [
    { d: 'M19,22h2v16h-2z', papel: 'folha' },
    { d: 'M20,36C13,36 10,31 9,28C14,27 19,31 20,36z', papel: 'folha' },
    ...[24, 18, 12].flatMap((y, i): Peca[] => [
      { d: `M20,${y + 3}c-${8 - i},1 -${10 - i},-3 -${9 - i},-7c4,-1 8,1 9,5z`, papel: 'petala' },
      { d: `M20,${y + 3}c${8 - i},1 ${10 - i},-3 ${9 - i},-7c-4,-1 -8,1 -9,5z`, papel: 'petala' },
    ]),
    { d: 'M20,13c-5,-2 -5,-8 0,-11.5c5,3.5 5,9.5 0,11.5z', papel: 'frente' },
    { d: circulo(20, 24, 3), papel: 'frente' },
    { d: circulo(20, 18, 2.8), papel: 'frente' },
  ],
  // trevo: quatro corações
  [
    { d: 'M20,20C22,28 25,33 29,37.5l-2.6,1.5C22,34 20,28 19,21z', papel: 'folha' },
    ...giros(4, 'M20,20C12,16 8.5,10 11.5,6C14,2.8 18.5,3.6 20,8C21.5,3.6 26,2.8 28.5,6C31.5,10 28,16 20,20z', 'petala', 45),
    { d: circulo(20, 20, 1.8), papel: 'miolo' },
  ],
  // tulipa: cálice de lado
  [
    { d: 'M19,24h2.2v15h-2.2z', papel: 'folha' },
    { d: 'M20,38C12,37 8,31 7.5,24C14,26 19,31 20,38z', papel: 'folha' },
    { d: 'M20,28C8,28 6.5,15 9.5,4C14,6 17,10 18,15z', papel: 'petala' },
    { d: 'M20,28C32,28 33.5,15 30.5,4C26,6 23,10 22,15z', papel: 'petala' },
    { d: 'M20,28C12,26 12,11 20,3C28,11 28,26 20,28z', papel: 'frente' },
  ],
  // lírio: estrela de seis pontas
  [
    ...giros(3, 'M20,20C12.5,14 14.5,6 20,.8C25.5,6 27.5,14 20,20z', 'petala', 60),
    ...giros(3, 'M20,20C12.5,14 14.5,6 20,.8C25.5,6 27.5,14 20,20z', 'frente', 0),
    ...giros(6, 'M20,20L20,13.5', 'traco', 30),
    { d: circulo(20, 20, 2.6), papel: 'miolo' },
  ],
];

const FOLHA = { base: '#5d8a55', escura: '#355c38', clara: '#8cb47c' };

type Pintor = (p: Peca, t: Tinta, i: number) => string;
const rot = (p: Peca): string => (p.giro ? ` transform="rotate(${p.giro} 20 20)"` : '');
const cheio = (p: Peca, t: Tinta): string => ({ petala: t.base, frente: t.clara, miolo: t.miolo, folha: FOLHA.base, traco: 'none' })[p.papel];
const borda = (p: Peca, t: Tinta): string => (p.papel === 'folha' ? FOLHA.escura : t.escura);

const ESTILOS: Record<string, Pintor> = {
  natural: (p, t) => `<path d="${p.d}" fill="${cheio(p, t)}" stroke="${borda(p, t)}" stroke-width="${p.papel === 'traco' ? 1.5 : 1.1}" stroke-linejoin="round" stroke-linecap="round"${rot(p)}/>`,
  papel: (p, t) => p.papel === 'traco'
    ? `<path d="${p.d}" fill="none" stroke="${t.escura}" stroke-width="1.7" stroke-linecap="round"${rot(p)}/>`
    : `<path d="${p.d}" fill="${t.escura}" opacity=".35" transform="translate(.8 1.3)${p.giro ? ` rotate(${p.giro} 20 20)` : ''}"/><path d="${p.d}" fill="${cheio(p, t)}" stroke="#fffaf0" stroke-width="1.2" stroke-linejoin="round"${rot(p)}/>`,
  aquarela: (p, t) => p.papel === 'traco'
    ? `<path d="${p.d}" fill="none" stroke="${t.escura}" stroke-width="1.2" opacity=".7" stroke-linecap="round"${rot(p)}/>`
    : `<path d="${p.d}" fill="${cheio(p, t)}" opacity="${p.papel === 'miolo' ? 0.96 : 0.88}"${rot(p)}/><path d="${p.d}" fill="none" stroke="${borda(p, t)}" stroke-width=".9" opacity=".6"${rot(p)}/>`,
  bordado: (p, t) => `<path d="${p.d}" fill="${cheio(p, t)}"${rot(p)}/><path d="${p.d}" fill="none" stroke="${borda(p, t)}" stroke-width="1.7" stroke-dasharray="2.2 1.3" stroke-linecap="round"${rot(p)}/>`,
  vitral: (p, t) => `<path d="${p.d}" fill="${cheio(p, t)}" stroke="#2f2430" stroke-width="${p.papel === 'traco' ? 1.6 : 2}" stroke-linejoin="round" stroke-linecap="round"${rot(p)}/>`,
  adesivo: (p, t) => `<path d="${p.d}" fill="${cheio(p, t)}" stroke="${borda(p, t)}" stroke-width="${p.papel === 'traco' ? 1.5 : 0.8}" stroke-linejoin="round" stroke-linecap="round"${rot(p)}/>`,
  porcelana: (p, t) => `<path d="${p.d}" fill="${cheio(p, t)}" stroke="${borda(p, t)}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"${rot(p)}/>${p.papel === 'petala' || p.papel === 'frente' ? `<path d="${p.d}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".6" transform="${p.giro ? `rotate(${p.giro} 20 20) ` : ''}translate(20 11) scale(.5) translate(-20 -11)"/>` : ''}`,
  xilogravura: (p, t) => `<path d="${p.d}" fill="${cheio(p, t)}" stroke="${borda(p, t)}" stroke-width="${p.papel === 'traco' ? 1.6 : 1.7}" stroke-linejoin="bevel"${rot(p)}/>${p.papel === 'petala' ? `<path d="M20,15V6M18.3,13V8.500M21.7,13V8.5" fill="none" stroke="${borda(p, t)}" stroke-width=".8"${rot(p)}/>` : ''}`,
};

export function desenhoFlor(cor: number, estilo: string): string {
  const t = TINTAS[cor]!;
  const pinta = ESTILOS[estilo] ?? ESTILOS.natural!;
  // O adesivo tem uma só borda de papel em volta da flor inteira.
  const papel = estilo === 'adesivo' ? ESPECIES[cor]!.map((p) => `<path d="${p.d}" fill="#fffdf6" stroke="#fffdf6" stroke-width="4.6" stroke-linejoin="round"${rot(p)}/>`).join('') : '';
  return papel + ESPECIES[cor]!.map((p, i) => pinta(p, t, i)).join('');
}

/** Flores raras do jardim: mais camadas e um brilho dourado. */
const RARAS: [string, string, string, number][] = [
  ['#8e6bd8', '#c9b2f5', '#f6c945', 8], ['#e2598b', '#f9b7cf', '#fff0b8', 10], ['#2f9d9a', '#97dcd3', '#f7d774', 7],
  ['#e8a13a', '#fde0a0', '#a33b3b', 11], ['#c94f7c', '#fff3ea', '#7f3fa0', 9], ['#4a6fd6', '#d7e2ff', '#f2b134', 12],
];
export const TOTAL_RARAS = RARAS.length;
export const NOMES_RARAS = ['Véu da tarde', 'Peônia de feira', 'Flor d’água', 'Sol de janela', 'Beijo de vidro', 'Estrela do bairro'];

export function desenhoRara(tipo: number): string {
  const [a, b, c, n] = RARAS[tipo % RARAS.length]!;
  const camada = (d: string, cor: string, fase: number) => Array.from({ length: n }, (_, i) =>
    `<path d="${d}" fill="${cor}" stroke="#5a3550" stroke-opacity=".55" stroke-width=".7" transform="rotate(${fase + (360 / n) * i} 20 20)"/>`).join('');
  return camada('M20,20C14,13 15,4 20,.5C25,4 26,13 20,20z', a, 0) + camada('M20,20C15.5,15 16,9 20,6C24,9 24.5,15 20,20z', b, 180 / n) +
    `<circle cx="20" cy="20" r="4" fill="${c}" stroke="#5a3550" stroke-opacity=".5" stroke-width=".7"/><circle cx="18.8" cy="18.8" r="1.2" fill="#fff" opacity=".7"/>`;
}

let folhaDeSimbolos: SVGSVGElement | null = null;
/** Mantém um `<symbol>` por flor no documento; trocar o estilo repinta tudo de uma vez. */
export function instalarFlores(estilo: string): void {
  if (!folhaDeSimbolos) {
    folhaDeSimbolos = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    folhaDeSimbolos.setAttribute('aria-hidden', 'true');
    folhaDeSimbolos.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    document.body.prepend(folhaDeSimbolos);
  }
  folhaDeSimbolos.innerHTML = TINTAS.map((_, i) => `<symbol id="flor-${i}" viewBox="0 0 40 40">${desenhoFlor(i, estilo)}</symbol>`).join('') +
    RARAS.map((_, i) => `<symbol id="rara-${i}" viewBox="0 0 40 40">${desenhoRara(i)}</symbol>`).join('');
}

export const florSvg = (cor: number, classe = ''): string =>
  `<svg class="flor ${classe}" viewBox="0 0 40 40" aria-hidden="true"><use href="#flor-${cor}"/></svg>`;
