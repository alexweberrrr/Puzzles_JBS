import { comprarItem, usarItem } from '../../economia/acoes';
import { ITENS, type Item } from '../../economia/loja';
import type { TipoItem } from '../../dados/progresso';
import { botao, cabecalho, type App, type Tela } from '../app';
import { desenhoFlor } from '../arte/flores';
import { desenhoFesta } from '../arte/festas';
import { vanDeCima } from '../arte/vans';
import { h, svg } from '../h';

const SECOES: [TipoItem, string, string][] = [
  ['vans', 'Pinturas das vans', 'A cor de cada van continua a mesma.'],
  ['patios', 'Pátios', 'O piso onde as vans esperam.'],
  ['flores', 'Estilo das flores', 'Muda o traço, nunca a forma nem a cor.'],
  ['toldos', 'Toldos', 'Na fachada, na doca e no alto das telas.'],
  ['festas', 'Festa da vitória', 'O que cai quando o pátio esvazia.'],
];

function amostra(i: Item): HTMLElement {
  if (i.tipo === 'vans') return svg(vanDeCima({ cor: 2, dir: 1, tam: 3, pintura: i.id }), 'amostra');
  if (i.tipo === 'patios') return h('span', { class: 'amostra piso', 'data-piso': i.id, 'aria-hidden': 'true' });
  if (i.tipo === 'toldos') return h('span', { class: 'amostra amostra-toldo', 'data-toldo': i.id, 'aria-hidden': 'true' }, h('span', { class: 'toldo' }));
  if (i.tipo === 'festas') return svg([0, 1, 2].map((k) => desenhoFesta(i.id, k)).join(''), 'amostra flores');
  return svg([0, 1, 6].map((c) => `<svg viewBox="0 0 40 40">${desenhoFlor(c, i.id)}</svg>`).join(''), 'amostra flores');
}

export function telaLoja(app: App): Tela {
  const el = h('section', { class: 'tela rolavel' });
  const montar = (): void => {
    const p = app.p();
    const topo = el.scrollTop;
    el.replaceChildren(cabecalho(app, 'Loja', true), ...SECOES.map(([tipo, nome, texto]) => h('section', { class: 'secao' }, h('h2', null, nome), h('p', { class: 'nota' }, texto),
      h('div', { class: 'prateleira' }, ITENS.filter((i) => i.tipo === tipo).sort((a, b) => a.preco - b.preco).map((i) => {
        const tem = p.itens[tipo].includes(i.id);
        const usando = p.usando[tipo] === i.id;
        const acao = usando
          ? h('span', { class: 'em-uso' }, 'Em uso')
          : tem
            ? botao(app, 'Usar', () => { const r = usarItem(app.p(), tipo, i.id); if (r.ok) { app.aplicar(r.p); montar(); } }, { classe: 'pequeno', nome: `Usar ${i.nome}` })
            : botao(app, '', () => comprar(i), { classe: 'pequeno principal', nome: `Comprar ${i.nome} por ${i.preco} moedas`, preco: i.preco });
        return h('article', { class: `item${usando ? ' usando' : ''}`, 'data-item': i.id }, amostra(i), h('h3', null, i.nome), acao);
      })))));
    el.scrollTop = topo;
  };
  const comprar = (i: Item): void => {
    const falta = i.preco - app.p().moedas;
    if (falta > 0) return app.avisar(`Faltam ${falta} moedas para ${i.nome}.`, 'moeda');
    app.perguntar(`Comprar ${i.nome}?`, `Custa ${i.preco} moedas e já entra em uso.`, [
      { rotulo: 'Comprar', tipo: 'principal', acao: () => {
        const r = comprarItem(app.p(), i.tipo, i.id);
        if (!r.ok) return;
        app.aplicar(r.p);
        app.som.moeda();
        montar();
      } },
      { rotulo: 'Agora não' },
    ]);
  };
  montar();
  return { el };
}
