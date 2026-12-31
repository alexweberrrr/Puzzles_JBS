import { florDaFase } from '../../economia/jardim';
import { botao, cabecalho, type App, type Tela } from '../app';
import { h, plural } from '../h';

const POR_CANTEIRO = 10;
/** Posições num canteiro de 340×150: três fileiras, com a rara no centro. */
const LUGARES = [[42, 74], [102, 68], [238, 68], [298, 74], [74, 92], [130, 88], [210, 88], [272, 92], [36, 108], [170, 62]];

/** Um canteiro é um SVG só; os que estão fora da tela nem chegam a ser desenhados. */
function canteiro(jogador: string, inicio: number, vencidas: number): string {
  const flores = LUGARES.map(([x, y], i) => ({ x: x!, y: y!, f: florDaFase(jogador, inicio + i), tem: inicio + i <= vencidas }))
    .sort((a, b) => a.y - b.y)
    .map(({ x, y, f, tem }) => {
      if (!tem) return `<g transform="translate(${x} ${y + 34})"><path d="M0,0V-9M0,-3q-6,-1 -7,-6q6,0 7,6M0,-5q6,-1 7,-6q-6,0 -7,6" stroke="#5f8f55" fill="#7fae6c" stroke-width="1.4" opacity=".75"/></g>`;
      const alto = f.rara ? 6 : -f.altura * 14;
      const chefe = f.fase % POR_CANTEIRO === 0;
      const t = chefe ? 60 : f.rara ? 46 : 36;
      const base = 34;
      return `<g transform="translate(${x} ${y}) rotate(${f.giro * 12} 0 ${base})"><path d="M0,${base}Q${f.giro * 14},${base / 2} 0,${alto}" stroke="#4d7a4b" stroke-width="${f.rara ? 4 : 2.8}" fill="none"/><path d="M0,${base - 8}q-11,-3 -14,-12q11,0 14,12zM0,${base - 4}q11,-3 14,-12q-11,0 -14,12z" fill="#6b9a5e" stroke="#3f6a41" stroke-width="1"/>${f.rara ? `<circle cy="${alto}" r="${t * 0.58}" fill="#ffe9a8" opacity=".35"/>` : ''}<use href="#${f.rara ? 'rara' : 'flor'}-${f.tipo}" x="${-t / 2}" y="${alto - t / 2}" width="${t}" height="${t}"/></g>`;
    }).join('');
  return `<svg viewBox="0 0 340 186" aria-hidden="true"><ellipse cx="170" cy="176" rx="160" ry="9" fill="#2f4a2f" opacity=".2"/><path d="M14,104Q170,82 326,104V146H14z" fill="#6d4a34"/><path d="M14,104Q170,82 326,104" fill="none" stroke="#8a6146" stroke-width="3"/>${flores}<rect x="8" y="142" width="324" height="30" rx="6" fill="#d2a06a" stroke="#8a5a34" stroke-width="2.4"/><path d="M12,152H328M12,162H328M116,143v28M224,143v28" stroke="#8a5a34" stroke-width="1.5" opacity=".55"/></svg>`;
}

export function telaJardim(app: App): Tela {
  const p = app.p();
  const vencidas = p.fase - 1;
  const total = Math.floor(vencidas / POR_CANTEIRO) + 1;
  const lista = h('div', { class: 'canteiros' });
  const vigia = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      const alvo = e.target as HTMLElement;
      vigia.unobserve(alvo);
      alvo.querySelector('.terra')!.innerHTML = canteiro(p.jogador, +alvo.dataset.inicio!, vencidas);
    }
  }, { rootMargin: '300px' });
  // Os mais novos primeiro.
  for (let c = total - 1; c >= 0; c--) {
    const ini = c * POR_CANTEIRO + 1;
    const n = Math.max(0, Math.min(POR_CANTEIRO, vencidas - ini + 1));
    const e = h('figure', { class: 'canteiro-jardim', 'data-inicio': ini }, h('div', { class: 'terra', role: 'img', 'aria-label': plural(n, 'flor', 'flores') }), h('figcaption', null, `Fases ${ini} a ${ini + POR_CANTEIRO - 1}`));
    lista.append(e);
    vigia.observe(e);
  }
  const raras = Array.from({ length: vencidas }, (_, i) => florDaFase(p.jogador, i + 1)).filter((f) => f.rara).length;
  const el = h('section', { class: 'tela rolavel tela-jardim' }, cabecalho(app, 'Jardim'),
    h('p', { class: 'intro' }, vencidas === 0 ? 'A terra está pronta. Cada fase vencida planta uma flor aqui.' : `${plural(vencidas, 'flor plantada', 'flores plantadas')}${raras ? `, ${plural(raras, 'rara', 'raras')}` : ''}.`),
    vencidas === 0 ? botao(app, 'Plantar a primeira', () => app.ir('jogo', { modo: 'jornada' }), { classe: 'principal' }) : null,
    lista);
  return { el, sair: () => vigia.disconnect() };
}
