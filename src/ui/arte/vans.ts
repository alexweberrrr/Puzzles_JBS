/** Vans desenhadas: vista de cima (no pátio) e de trás, com as portas abertas (na vaga). */
import type { Direcao } from '../../motor/tipos';
import { TINTAS } from './cores';

const KRAFT = { base: '#bcab95', clara: '#d8cbb8', escura: '#75665a' };

/** Estampas do teto. Claras e discretas: a cor da van continua dominante. */
function estampa(pintura: string, x: number, y: number, w: number, h: number, clara: string, escura: string): string {
  const creme = '#fff8ea';
  const r: string[] = [];
  switch (pintura) {
    case 'faixa':
      return `<rect x="${x}" y="${y}" width="7" height="${h}" fill="${creme}" opacity=".85"/><rect x="${x + w - 7}" y="${y}" width="7" height="${h}" fill="${creme}" opacity=".85"/>`;
    case 'bolinhas':
      for (let i = 0, cy = y + 7; cy < y + h; cy += 13, i++) for (let cx = x + (i % 2 ? 6 : 13); cx < x + w; cx += 14) r.push(`<circle cx="${cx}" cy="${cy}" r="2.6" fill="${creme}" opacity=".7"/>`);
      return r.join('');
    case 'listras':
      for (let cy = y + 3; cy < y + h; cy += 15) r.push(`<rect x="${x}" y="${cy}" width="${w}" height="6" fill="${creme}" opacity=".5"/>`);
      return r.join('');
    case 'ramos':
      for (const lx of [x + 5, x + w - 5]) for (let cy = y + 8, i = 0; cy < y + h - 4; cy += 11, i++) r.push(`<ellipse cx="${lx + (i % 2 ? 3 : -3)}" cy="${cy}" rx="4.6" ry="2.3" fill="${escura}" opacity=".6" transform="rotate(${i % 2 ? -35 : 35} ${lx} ${cy})"/>`);
      return r.join('') + `<path d="M${x + 5},${y + 4}V${y + h - 4}M${x + w - 5},${y + 4}V${y + h - 4}" stroke="${escura}" stroke-width="1.4" opacity=".6"/>`;
    case 'madeira':
      for (const lx of [x + 1, x + w - 8]) r.push(`<rect x="${lx}" y="${y + 2}" width="7" height="${h - 4}" rx="2" fill="#d9ab72" stroke="#8a5a2f" stroke-width="1.2"/><path d="M${lx + 3.5},${y + 6}V${y + h - 6}" stroke="#a87440" stroke-width="1"/>`);
      return r.join('');
    case 'renda':
      for (let cy = y + 6; cy < y + h; cy += 10) r.push(`<circle cx="${x + 1}" cy="${cy}" r="5" fill="${creme}" opacity=".85"/><circle cx="${x + w - 1}" cy="${cy}" r="5" fill="${creme}" opacity=".85"/><circle cx="${x + 2}" cy="${cy}" r="1.6" fill="${clara}"/><circle cx="${x + w - 2}" cy="${cy}" r="1.6" fill="${clara}"/>`);
      return r.join('');
    case 'ondas':
      for (let cy = y + 7; cy < y + h; cy += 14) r.push(`<path d="M${x},${cy}q7.5,-7 15,0t15,0t15,0t15,0" fill="none" stroke="${creme}" stroke-width="3.6" opacity=".7"/>`);
      return r.join('');
    case 'xadrez':
      for (let cy = y, i = 0; cy < y + h - 2; cy += 10, i++) for (let cx = x + (i % 2 ? 10 : 0); cx < x + w; cx += 20) r.push(`<rect x="${cx}" y="${cy}" width="10" height="${Math.min(10, y + h - cy)}" fill="${creme}" opacity=".5"/>`);
      return r.join('');
    case 'estrelas':
      for (let i = 0, cy = y + 9; cy < y + h - 4; cy += 15, i++) for (let cx = x + (i % 2 ? 10 : 20); cx < x + w - 4; cx += 20) r.push(`<path d="M0,-6L1.7,-1.9 6,-1.9 2.6,.8 3.8,5 0,2.5 -3.8,5 -2.6,.8 -6,-1.9 -1.7,-1.900z" transform="translate(${cx} ${cy})" fill="${creme}" opacity=".8"/>`);
      return r.join('');
    case 'coracoes':
      for (let i = 0, cy = y + 9; cy < y + h - 4; cy += 15, i++) for (let cx = x + (i % 2 ? 10 : 20); cx < x + w - 4; cx += 20) r.push(`<path d="M0,5C-7,0 -6,-5 -3,-5C-1.2,-5 0,-3 0,-2.500C0,-3 1.2,-5 3,-5C6,-5 7,0 0,5z" transform="translate(${cx} ${cy})" fill="${creme}" opacity=".85"/>`);
      return r.join('');
    default:
      return '';
  }
}

export interface OpcoesVan { cor: number; dir: Direcao; tam: 2 | 3; oculta?: boolean; faltam?: number; pintura: string }
let serie = 0;

/** SVG da van vista de cima. A luz vem sempre do alto da tela, em qualquer direção. */
export function vanDeCima(o: OpcoesVan): string {
  const L = o.tam * 100;
  const t = o.oculta ? KRAFT : TINTAS[o.cor]!;
  const graus = o.dir * 90;
  const deitada = o.dir % 2 === 1;
  const [W, H] = deitada ? [L, 100] : [100, L];
  // Leva o desenho (frente para cima, 100×L) até a direção certa.
  const giro = `translate(${W / 2} ${H / 2}) rotate(${graus}) translate(-50 ${-L / 2})`;
  /** Deslocamento "para baixo na tela", nas coordenadas da van. */
  const baixo = (n: number): string => ['0 ' + n, `${n} 0`, '0 ' + -n, `${-n} 0`][o.dir]!;
  const corpo = `M28,10Q50,3 72,10Q86,13 87,30V${L - 20}Q87,${L - 9} 76,${L - 9}H24Q13,${L - 9} 13,${L - 20}V30Q14,13 28,10z`;
  const ty = 62;
  const th = L - ty - 18;
  const id = `r${serie++}`;
  const meio = o.tam === 2 ? { seta: 84, selo: 147, r: 29, e: 1 } : { seta: 112, selo: 208, r: 35, e: 1.3 };
  const emPe = (x: number, y: number, s: string): string => `<g transform="translate(${x} ${y}) rotate(${-graus})">${s}</g>`;
  const selo = o.oculta
    ? `<circle r="${meio.r}" fill="#fff8ea" stroke="${t.escura}" stroke-width="3"/><path d="M-9,-7C-9,-20 11,-20 10,-7C9,1 0,0 0,8M0,15V17" fill="none" stroke="#5b4a3f" stroke-width="6.5" stroke-linecap="round"/>`
    : `<circle r="${meio.r}" fill="#fff8ea" stroke="${t.escura}" stroke-width="3"/><svg x="${-meio.r + 4}" y="${-meio.r + 4}" width="${meio.r * 2 - 8}" height="${meio.r * 2 - 8}" viewBox="0 0 40 40"><use href="#flor-${o.cor}"/></svg>`;
  const papel = o.oculta
    ? `<path d="M16,${L * 0.34}L84,${L * 0.44}M16,${L * 0.8}L84,${L * 0.9}M20,${ty + 4}L50,${ty + 22}L80,${ty + 4}" stroke="#8d7a67" stroke-width="2.2" opacity=".7" fill="none"/>`
    : estampa(o.pintura, 20, ty, 60, th, t.clara, t.escura);
  const tranca = o.faltam
    ? `<path d="M14,${ty + 6}L86,${L - 24}M86,${ty + 6}L14,${L - 24}" stroke="#4b433f" stroke-width="7" stroke-dasharray="9 5" stroke-linecap="round" opacity=".62"/>`
    : '';
  const cadeado = o.faltam
    ? emPe(50, 34, `<path d="M-12,-8V-17a12,12 0 0,1 24,0V-8" fill="none" stroke="#4b433f" stroke-width="7"/><rect x="-23" y="-11" width="46" height="38" rx="8" fill="#f0c04a" stroke="#4b3414" stroke-width="3.5"/><text y="18" text-anchor="middle" font-size="29" font-weight="900" fill="#3b2710" class="num">${o.faltam}</text>`)
    : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="van-arte" aria-hidden="true"><defs>
<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${t.escura}" stop-opacity=".5"/><stop offset=".16" stop-color="${t.escura}" stop-opacity="0"/><stop offset=".84" stop-color="${t.escura}" stop-opacity="0"/><stop offset="1" stop-color="${t.escura}" stop-opacity=".5"/></linearGradient></defs>
<g transform="${giro}">
<path d="${corpo}" transform="translate(${baixo(9)})" fill="#2c1c18" opacity=".26"/>
${[30, L - 58].map((y) => `<rect x="6" y="${y}" width="14" height="30" rx="5" fill="#2e2829"/><rect x="80" y="${y}" width="14" height="30" rx="5" fill="#2e2829"/>`).join('')}
<path d="${corpo}" transform="translate(${baixo(5)})" fill="${t.escura}"/>
<path d="${corpo}" fill="${t.base}" stroke="${t.escura}" stroke-width="2.5"/>
<path d="${corpo}" fill="url(#${id})"/>
<path d="M24,17Q28,12 35,11.5V17Q30,20 25,21zM76,17Q72,12 65,11.5V17Q70,20 75,21z" fill="#fff3c4" stroke="${t.escura}" stroke-width="1.5"/>
<path d="M8,42Q3,42 4,49L13,50V42zM92,42Q97,42 96,49L87,50V42z" fill="${t.escura}"/>
<path d="M22,40Q50,24 78,40L74,57Q50,50 26,57z" fill="#33495c" stroke="${t.escura}" stroke-width="2"/>
<path d="M29,40Q38,34 47,33L41,50Q34,51 30,53z" fill="#a9cbdc" opacity=".75"/>
<path d="M56,33Q61,33.5 65,35L60,51L54,50z" fill="#a9cbdc" opacity=".4"/>
<rect x="20" y="${ty}" width="60" height="${th}" rx="9" fill="${t.clara}" opacity=".5"/>
<g>${papel}</g>
<rect x="20" y="${ty}" width="60" height="${th}" rx="9" fill="none" stroke="${t.escura}" stroke-width="1.8" opacity=".55"/>
<path d="M20,${L - 11}h12v5h-12zM68,${L - 11}h12v5h-12z" fill="#e4574a" stroke="${t.escura}" stroke-width="1"/>
${tranca}
<g transform="translate(50 ${meio.seta}) scale(${meio.e})"><path d="M0,-19L20,3H8.5V17H-8.5V3H-20z" fill="#fffdf6" stroke="#3a2a26" stroke-width="4.5" stroke-linejoin="round" paint-order="stroke"/></g>
${emPe(50, meio.selo, selo)}
${cadeado}
</g></svg>`;
}

/** Lugares das flores no baú, em coordenadas da vista de trás (100 × 104). */
export function lugaresDoBau(tam: 2 | 3): { x: number; y: number; t: number }[] {
  const cols = tam;
  const passo = tam === 2 ? 27 : 23;
  const x0 = 50 - ((cols - 1) * passo) / 2;
  return Array.from({ length: tam * 2 }, (_, i) => ({ x: x0 + (i % cols) * passo, y: i < cols ? 66 : 39, t: tam === 2 ? 27 : 24 }));
}

/** Van estacionada, vista de trás. `flores` já embarcadas aparecem cheias; as que faltam, apagadas. */
export function vanDeTras(cor: number, tam: 2 | 3, flores: number, pintura: string): string {
  const t = TINTAS[cor]!;
  const m = tam === 2 ? 17 : 11;
  const w = 100 - m * 2;
  const lugares = lugaresDoBau(tam).map((l, i) =>
    `<svg class="lugar${i < flores ? ' cheio' : ''}" x="${l.x - l.t / 2}" y="${l.y - l.t / 2}" width="${l.t}" height="${l.t}" viewBox="0 0 40 40"><use href="#flor-${cor}"/></svg>`).join('');
  const porta = (lado: 'e' | 'd'): string => {
    const x = lado === 'e' ? m + 3 : 50;
    const pw = w / 2 - 3;
    return `<g class="porta porta-${lado}" style="transform-origin:${lado === 'e' ? m + 3 : 100 - m - 3}px 50px"><rect x="${x}" y="21" width="${pw}" height="60" rx="4" fill="${t.base}" stroke="${t.escura}" stroke-width="2"/><rect x="${x + 4}" y="26" width="${pw - 8}" height="20" rx="3" fill="#33495c"/><rect x="${lado === 'e' ? x + pw - 7 : x + 3}" y="54" width="4" height="10" rx="2" fill="${t.escura}"/></g>`;
  };
  return `<svg viewBox="0 0 100 104" class="van-tras" aria-hidden="true">
<ellipse cx="50" cy="97" rx="${w / 2 + 3}" ry="5" fill="#2c1c18" opacity=".28"/>
<rect x="${m + 7}" y="82" width="15" height="17" rx="5" fill="#2e2829"/><rect x="${100 - m - 22}" y="82" width="15" height="17" rx="5" fill="#2e2829"/>
<path d="M${m},24Q${m},9 ${m + 15},8Q50,3 ${100 - m - 15},8Q${100 - m},9 ${100 - m},24V86Q${100 - m},91 ${100 - m - 5},91H${m + 5}Q${m},91 ${m},86z" fill="${t.base}" stroke="${t.escura}" stroke-width="2.5"/>
<path d="M${m + 6},17Q${m + 9},12 ${m + 17},12Q50,8 ${100 - m - 17},12Q${100 - m - 9},12 ${100 - m - 6},17z" fill="${t.clara}" opacity=".8"/>
${pintura === 'classica' ? '' : `<rect x="${m + 4}" y="83" width="${w - 8}" height="4" rx="2" fill="${pintura === 'madeira' ? '#d9ab72' : '#fff8ea'}" opacity=".85"/>`}
<rect x="${m + 3}" y="21" width="${w - 6}" height="60" rx="5" fill="#5a443b" stroke="${t.escura}" stroke-width="2"/>
<path d="M${m + 5},52.5H${100 - m - 5}M${m + 5},79H${100 - m - 5}" stroke="#a87b52" stroke-width="3"/>
${lugares}
<g class="portas">${porta('e')}${porta('d')}</g>
<rect x="${m + 1}" y="70" width="4" height="9" rx="2" fill="#e4574a"/><rect x="${95 - m}" y="70" width="4" height="9" rx="2" fill="#e4574a"/>
</svg>`;
}
