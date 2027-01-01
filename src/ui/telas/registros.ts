import { CONQUISTAS } from '../../economia/conquistas';
import { cabecalho, preco, type App, type Tela } from '../app';
import { ICONES } from '../arte/icones';
import { h, svg } from '../h';

export function telaConquistas(app: App): Tela {
  const p = app.p();
  const feitas = p.conquistas.length;
  const itens = CONQUISTAS.map((c) => ({ c, ok: p.conquistas.includes(c.id), v: Math.min(c.valor(p), c.meta) })).sort((a, b) => +a.ok - +b.ok || b.v / b.c.meta - a.v / a.c.meta);
  const el = h('section', { class: 'tela rolavel' }, cabecalho(app, 'Conquistas'),
    h('p', { class: 'intro' }, `${feitas} de ${CONQUISTAS.length} conquistadas.`),
    h('ul', { class: 'lista' }, itens.map(({ c, ok, v }) => h('li', { class: `conquista${ok ? ' feita' : ''}` },
      svg(ICONES[ok ? 'certo' : 'trofeu'], 'medalha'),
      h('div', { class: 'conquista-texto' }, h('h2', null, c.nome), h('p', null, c.criterio),
        ok ? null : h('div', { class: 'barra', role: 'progressbar', 'aria-valuenow': v, 'aria-valuemax': c.meta, 'aria-label': c.nome }, h('i', { style: `width:${(v / c.meta) * 100}%` }))),
      h('div', { class: 'conquista-lado' }, preco(c.premio), ok ? null : h('small', null, `${v.toLocaleString('pt-BR')}/${c.meta.toLocaleString('pt-BR')}`))))));
  return { el };
}

export function telaEstatisticas(app: App): Tela {
  const p = app.p();
  const e = p.estatisticas;
  const grupos: [string, [string, number | string][]][] = [
    ['Jornada', [['Fases vencidas', p.fase - 1], ['Fases especiais', e.chefes], ['Na primeira tentativa', e.dePrimeira], ['Sem ajuda', e.semAjuda], ['Sequência atual', p.sequencia], ['Melhor sequência', e.melhorSequencia]]],
    ['Entregas', [['Flores entregues', e.flores], ['Vans despachadas', e.vans], ['Jogadas', e.jogadas], ['Rodadas recomeçadas após derrota', e.derrotas]]],
    ['Outros modos', [['Desafios do dia', e.desafios], ['Níveis do Impossível', e.impossiveis], ['Recorde da Maratona', e.recordeMaratona], ['Pátios do Relâmpago', e.relampagos], ['Pátios da Doca pequena', e.docas], ['Pátios zen', e.zen]]],
    ['Ajudas e moedas', [['Vezes que desfez', e.desfazer], ['Dicas', e.dicas], ['Vagas extras', e.vagasExtras], ['Moedas ganhas', e.moedasGanhas], ['Moedas gastas', e.moedasGastas]]],
  ];
  const el = h('section', { class: 'tela rolavel' }, cabecalho(app, 'Números'),
    ...grupos.map(([nome, linhas]) => h('section', { class: 'secao' }, h('h2', null, nome),
      h('dl', { class: 'tabela' }, linhas.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, typeof v === 'number' ? v.toLocaleString('pt-BR') : v)))))));
  return { el };
}
