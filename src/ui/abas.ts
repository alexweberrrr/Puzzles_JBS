/** Duas abas abertas sobrescreveriam o progresso uma da outra: só a mais nova fica ativa. */
import type { Cofre } from '../dados/cofre';
import { h } from './h';

export function vigiarAbas(cofre: Cofre): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const c = new BroadcastChannel('jbs-abas');
  c.postMessage('cheguei');
  c.onmessage = () => {
    c.close();
    cofre.parado = true;
    document.querySelectorAll('.fundo').forEach((f) => f.remove());
    const raiz = document.getElementById('app')!;
    raiz.inert = false;
    raiz.replaceChildren(h('section', { class: 'tela falha' }, h('div', { class: 'cartao' }, h('h1', null, 'Aberto em outro lugar'),
      h('p', null, 'O jogo está em outra janela. Para não misturar o progresso, só uma fica ativa.'),
      h('button', { type: 'button', class: 'botao principal', onclick: () => location.reload() }, 'Jogar aqui'))));
  };
}
