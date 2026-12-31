/** Escolha de dificuldade: aparece no começo do tutorial e em Ajustes. */
import { DIFICULDADES, type Dificuldade } from '../config/balanceamento';
import { trocarDificuldade } from '../economia/acoes';
import type { App } from './app';
import { botao } from './app';
import { h } from './h';

const TEXTOS: Record<Dificuldade, [nome: string, texto: string]> = {
  tranquila: ['Tranquila', 'Mais folga para errar. Boa para relaxar.'],
  normal: ['Normal', 'Pede plano. É a medida original do jogo.'],
  dificil: ['Difícil', 'Cada van conta. Para quebrar a cabeça.'],
};

/** Grupo de opções; as setas do teclado também mudam a escolha. */
export function opcoesDificuldade(app: App, aoTrocar?: () => void): HTMLElement {
  const botoes = DIFICULDADES.map((d) => {
    const [nome, texto] = TEXTOS[d];
    return h('button', { type: 'button', role: 'radio', class: 'nivel', 'data-nivel': d, onclick: () => escolher(d) }, h('i', { 'aria-hidden': 'true' }), h('span', null, h('b', null, nome), h('small', null, texto)));
  });
  const marcar = (): void => botoes.forEach((b, i) => {
    const sim = app.p().config.dificuldade === DIFICULDADES[i];
    b.setAttribute('aria-checked', String(sim));
    b.tabIndex = sim ? 0 : -1;
  });
  function escolher(d: Dificuldade): void {
    app.som.acordar();
    app.som.botao();
    const q = trocarDificuldade(app.p(), d);
    if (q !== app.p()) app.aplicar(q);
    marcar();
    aoTrocar?.();
  }
  marcar();
  const grupo = h('div', { class: 'niveis', role: 'radiogroup', 'aria-label': 'Dificuldade' }, botoes);
  grupo.addEventListener('keydown', (e) => {
    const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    const i = (DIFICULDADES.indexOf(app.p().config.dificuldade) + passo + DIFICULDADES.length) % DIFICULDADES.length;
    escolher(DIFICULDADES[i]!);
    botoes[i]!.focus();
  });
  return grupo;
}

/** Primeiro cartão do tutorial. */
export function perguntarDificuldade(app: App, depois: () => void): void {
  app.abrirJanela(h('div', { class: 'cartao' }, h('h2', null, 'Como você quer jogar?'),
    h('p', null, 'As três primeiras fases ensinam o jogo. Depois delas, vale a sua escolha.'),
    opcoesDificuldade(app),
    h('p', { class: 'nota' }, 'Dá para mudar quando quiser, em Ajustes.'),
    botao(app, 'Começar', () => { app.marcarVisto('dificuldade'); app.fecharJanela(); depois(); }, { classe: 'principal' })), { titulo: 'Como você quer jogar?', fechavel: false });
}
