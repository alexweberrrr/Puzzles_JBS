import { ECONOMIA } from '../../config/balanceamento';
import { desafioDisponivel, descartarPartida } from '../../economia/acoes';
import { sementeDesafio, NUMERO_DESAFIO } from '../../gerador/gerar';
import { botao, cabecalho, preco, type App, type Tela } from '../app';
import { florSvg } from '../arte/flores';
import { h, plural, svg } from '../h';
import { hoje, porExtenso } from '../hoje';

/** Depois do tutorial. */
export const DESAFIO_LIBERA = 4;

export function telaDesafio(app: App): Tela {
  const dia = hoje();
  const p = app.p();
  const x = p.partidas.desafio;
  const deHoje = x?.data === dia && x.situacao !== 'vitoria';
  // Um desafio de outro dia, começado e ainda não pago, pode ser terminado.
  const antigo = x && x.data && x.data !== dia && x.situacao !== 'vitoria' && x.historico.length > 0 && x.data > p.ultimoDesafio ? x : null;
  const aberto = desafioDisponivel(p, dia);
  if (aberto && !deHoje && !antigo) app.oficina.adiantar({ semente: sementeDesafio(dia), numero: NUMERO_DESAFIO, gigante: 'desafio', evitar: [] });

  const comecar = (): void => {
    const y = app.p().partidas.desafio;
    if (y && (y.data !== dia || y.situacao === 'vitoria')) app.aplicar(descartarPartida(app.p(), 'desafio'));
    app.ir('jogo', { modo: 'desafio', data: dia });
  };
  const el = h('section', { class: 'tela rolavel' }, cabecalho(app, 'Desafio do dia', true),
    h('div', { class: 'cartao encomenda' },
      h('p', { class: 'dia' }, porExtenso(dia)),
      svg(`${florSvg(4)}${florSvg(1)}${florSvg(0)}${florSvg(6)}${florSvg(2)}`, 'arranjo'),
      h('h2', null, aberto ? 'Uma encomenda gigante' : 'Encomenda entregue'),
      h('p', null, aberto ? 'Um pátio enorme, igual para todo mundo que jogar hoje. Dá para parar e continuar depois.' : 'O prêmio de hoje já é seu. Amanhã chega outra.'),
      aberto ? h('ul', { class: 'premios' },
        h('li', null, h('span', null, 'Prêmio'), preco(ECONOMIA.ganho.desafio)),
        h('li', null, h('span', null, 'Sem ajuda'), preco(ECONOMIA.ganho.semAjuda))) : null,
      antigo ? botao(app, `Terminar o de ${porExtenso(antigo.data!).split(', ')[1]}`, () => app.ir('jogo', { modo: 'desafio', data: antigo.data! })) : null,
      aberto ? botao(app, deHoje && x.historico.length ? 'Continuar' : 'Começar', comecar, { classe: 'principal grande' }) : null,
      h('p', { class: 'nota' }, `${plural(p.estatisticas.desafios, 'desafio vencido', 'desafios vencidos')} até agora.`)));
  return { el };
}
