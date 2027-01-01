/** A floricultura ao entardecer, usada na abertura e no início. */
import { desenhoFlor } from './flores';
import { vanDeCima } from './vans';

const flor = (cor: number, x: number, y: number, t: number, estilo: string, giro = 0): string =>
  `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${t / 40}) translate(-20 -20)">${desenhoFlor(cor, estilo)}</g>`;

function vaso(x: number, y: number, cores: number[], estilo: string, barro = '#c0683f'): string {
  const hastes = cores.map((_, i) => `<path d="M${x},${y - 6}Q${x + (i - 1) * 6},${y - 20} ${x + (i - (cores.length - 1) / 2) * 13},${y - 30 - (i % 2) * 9}" stroke="#4d7a4b" stroke-width="2.4" fill="none"/>`).join('');
  return `${hastes}<path d="M${x - 14},${y - 13}q-9,-8 -12,-1q4,6 12,5zM${x + 14},${y - 13}q9,-8 12,-1q-4,6 -12,5z" fill="#6b9a5e"/>${cores.map((c, i) => flor(c, x + (i - (cores.length - 1) / 2) * 13, y - 32 - (i % 2) * 9, 19, estilo, (i - 1) * 9)).join('')}
<path d="M${x - 15},${y - 11}h30l-4,24h-22z" fill="${barro}"/><path d="M${x - 17},${y - 14}h34v7h-34z" fill="${barro}"/><path d="M${x - 17},${y - 7.5}h34" stroke="#00000022" stroke-width="2"/>`;
}

export function floricultura(estilo: string, pintura: string): string {
  const toldo = Array.from({ length: 9 }, (_, i) => {
    const x = 36 + i * 32;
    const c = i % 2 ? 'var(--lona-2)' : 'var(--lona)';
    return `<path d="M${50 + i * 28.9},112L${x},158a16,13 0 0,0 32,0L${50 + (i + 1) * 28.9},112z" style="fill:${c}"/><path d="M${x},158a16,13 0 0,0 32,0z" fill="#3a1a12" opacity=".12"/>`;
  }).join('');
  const luzes = Array.from({ length: 9 }, (_, i) => {
    const x = 8 + i * 43;
    const y = 26 + Math.sin((i / 8) * Math.PI) * 17;
    return `<circle cx="${x}" cy="${y + 5}" r="9" fill="#ffe9a8" opacity=".28"/><circle cx="${x}" cy="${y + 5}" r="3.4" fill="#fff2c4"/>`;
  }).join('');
  return `<svg viewBox="0 -170 360 522" class="cenario" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs>
<linearGradient id="parede" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3dcb6"/><stop offset="1" stop-color="#e5bf8e"/></linearGradient>
<linearGradient id="vitrine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7ae"/><stop offset="1" stop-color="#fbc77f"/></linearGradient>
<linearGradient id="chao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b48c"/><stop offset="1" stop-color="#b98a68"/></linearGradient>
</defs>
<circle cx="282" cy="-6" r="58" fill="#ffe3a3" opacity=".3"/><circle cx="282" cy="-6" r="36" fill="#ffe9b8" opacity=".75"/>
<path d="M30,-28q2,-15 18,-14q8,-14 24,-7q16,-5 20,9q14,0 14,12zM196,30q2,-12 15,-11q8,-11 20,-5q13,-3 16,7q11,0 11,9z" fill="#fff4e2" opacity=".5"/>
<path d="M0,250V120l22,-12v-26h34v10l18,-10v170zM360,250V104l-26,-14V70h-30v14l-24,-10v176z" fill="#a35f6d" opacity=".5"/>
<path d="M12,130h10v14H12zM34,120h10v14H34zM34,146h10v14H34zM324,108h10v14h-10zM342,118h10v14h-10zM324,134h10v14h-10z" fill="#ffdf9a" opacity=".8"/>
<rect y="262" width="360" height="92" fill="url(#chao)"/>
<path d="M0,262h360M0,283h360M60,262l-16,21M130,262l-9,21M200,262v21M270,262l9,21M330,262l15,21" stroke="#8f644a" stroke-width="1.6" opacity=".4"/>
<rect y="283" width="360" height="6" fill="#8f644a" opacity=".35"/>
<rect x="46" y="72" width="268" height="192" rx="5" fill="url(#parede)" stroke="#8a5a3a" stroke-width="2.4"/>
<path d="M40,64h280v12H40z" fill="#8a5a3a"/><path d="M40,64h280v4H40z" fill="#a8734b"/>
<rect x="62" y="150" width="140" height="92" rx="5" fill="#8a5a3a"/><rect x="68" y="156" width="128" height="80" rx="2" fill="url(#vitrine)"/>
<path d="M132,156v80M68,196h128" stroke="#8a5a3a" stroke-width="3.4"/>
<g transform="translate(0 -1)">${vaso(90, 224, [6, 0, 6], estilo)}${vaso(164, 224, [3, 2, 3], estilo, '#5f8a83')}</g>
<path d="M68,232L104,156h16L84,236H68z" fill="#fff" opacity=".17"/>
<rect x="222" y="150" width="70" height="114" rx="5" fill="#4d7053" stroke="#2f4a37" stroke-width="2.4"/>
<rect x="231" y="160" width="52" height="58" rx="3" fill="url(#vitrine)" stroke="#2f4a37" stroke-width="2"/><rect x="231" y="228" width="52" height="26" rx="3" fill="#5f8566"/>
<circle cx="283" cy="214" r="0"/><rect x="279" y="208" width="5" height="14" rx="2.5" fill="#f0c04a"/>
<g transform="rotate(-3 257 190)"><path d="M257,164L240,180h34z" fill="none" stroke="#6b4a35" stroke-width="1.6"/><rect x="236" y="180" width="42" height="17" rx="3" fill="#fff8ea" stroke="#8a5a3a" stroke-width="1.4"/><text x="257" y="192.4" text-anchor="middle" font-size="10" font-weight="800" fill="#2f5a3a">aberto</text></g>
${toldo}<path d="M50,110h260v5H50z" style="fill:var(--lona-escura)"/>
<path d="M4,24Q180,62 356,24" fill="none" stroke="#5d3b35" stroke-width="1.6"/>${luzes}
<path d="M24,262v-34h44v34z" fill="#b57b48" stroke="#7a4c2a" stroke-width="2"/><path d="M24,240h44M24,250h44" stroke="#7a4c2a" stroke-width="1.6"/>
${[[1, 30, 222], [7, 46, 216], [1, 62, 222], [4, 38, 211], [4, 55, 209]].map(([c, x, y]) => flor(c!, x!, y!, 21, estilo)).join('')}
${vaso(306, 256, [7, 1, 0], estilo)}${vaso(334, 262, [4, 4], estilo, '#5f8a83')}
<g transform="translate(120 268)"><svg width="118" height="59" viewBox="0 0 200 100">${vanDeCima({ cor: 0, dir: 1, tam: 2, pintura })}</svg></g>
</svg>`;
}
