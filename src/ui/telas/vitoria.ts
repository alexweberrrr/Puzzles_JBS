import type { Partida } from '../../dados/progresso';
import { bilhetesGanhos } from '../../economia/acoes';
import { florDaFase } from '../../economia/jardim';
import { TINTAS } from '../arte/cores';
import { NOMES_RARAS } from '../arte/flores';
import { botao, preco, type App } from '../app';
import { h } from '../h';
import { abrirEnvelope } from './album';

const FRASES = ['Pátio vazio, ruas floridas.', 'Que saída bonita.', 'Tudo entregue no capricho.', 'Nenhuma flor ficou para trás.', 'A vizinhança agradece.', 'Você leu essa fila direitinho.'];

export function mostrarVitoria(app: App, x: Partida, op: { continuar(): void; inicio(): void; ensaio: boolean; quieto?: boolean }): void {
  const p = app.p();
  const conquistas = op.quieto || op.ensaio ? [] : app.conquistasNovas.splice(0);
  const soma = x.premio!.total + conquistas.reduce((s, c) => s + c.premio, 0);
  const premio = x.premio!;
  const flor = florDaFase(p.jogador, x.numero);
  const jornada = x.modo === 'jornada' && !op.ensaio;
  const desenho = jornada ? (flor.rara ? `#rara-${flor.tipo}` : `#flor-${flor.tipo}`) : `#flor-${(x.fase.fila[0] ?? 0)}`;
  const linha = (nome: string, n: number): HTMLElement | null => (n > 0 ? h('li', null, h('span', null, nome), preco(n)) : null);

  const continuar = botao(app, op.ensaio ? 'Concluir' : jornada ? `Ir para a fase ${x.numero + 1}` : x.modo === 'zen' ? 'Outro pátio' : x.modo === 'impossivel' ? `Ir para o nível ${x.numero + 1}` : 'Voltar ao início', op.continuar, { classe: 'principal grande' });
  continuar.dataset.foco = '';
  const temBilhete = jornada && premio.bilhete && p.bilhetesAbertos < bilhetesGanhos(p);
  const cartao = h('div', { class: 'cartao vitoria' },
    h('div', { class: `buque${flor.rara && jornada ? ' rara' : ''}`, html: `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="${desenho}"/></svg>` }),
    h('h2', null, op.ensaio ? 'É isso!' : x.modo === 'desafio' ? 'Desafio entregue' : x.modo === 'impossivel' ? 'Era possível, sim' : 'Fase vencida'),
    h('p', null, op.ensaio ? 'Agora é só caprichar no plano.' : FRASES[x.numero % FRASES.length]!),
    jornada ? h('p', { class: 'nota' }, flor.rara ? `Flor rara no jardim: ${NOMES_RARAS[flor.tipo]}.` : `Nova flor no jardim: ${TINTAS[flor.tipo]!.flor}.`) : null,
    soma > 0 && !op.ensaio ? h('ul', { class: 'premios' },
      linha(x.ritmo === 'chefe' && jornada ? 'Fase especial' : x.modo === 'desafio' ? 'Prêmio do dia' : x.modo === 'impossivel' ? `Nível ${x.numero}` : 'Fase', premio.base), linha('Sem ajuda', premio.semAjuda), linha('Sequência', premio.sequencia),
      ...(conquistas.length > 2
        ? [linha(`${conquistas.length} conquistas`, soma - premio.total)]
        : conquistas.map((c) => linha(`Conquista: ${c.nome}`, c.premio))),
      h('li', { class: 'total' }, h('span', null, 'Total'), preco(soma))) : null,
    h('div', { class: 'coluna' },
      temBilhete ? botao(app, 'Abrir bilhete', () => abrirEnvelope(app, () => mostrarVitoria(app, x, { ...op, quieto: true })), { classe: 'carta', icone: 'carta' }) : null,
      continuar,
      op.ensaio || x.modo === 'desafio' ? null : botao(app, 'Voltar ao início', op.inicio, { classe: 'discreto' })));
  app.abrirJanela(cartao, { titulo: 'Vitória', fechavel: false, classe: 'festa' });
  if (op.quieto) return;
  app.som.vitoria();
  if (!op.ensaio && premio.total > 0) setTimeout(() => app.som.moeda(), 620);
  if (!app.calmo) petalas(cartao.parentElement!);
}

function petalas(area: HTMLElement): void {
  const camada = h('div', { class: 'petalas', 'aria-hidden': 'true' });
  const cores = ['#f08db6', '#ee7468', '#fbdb6a', '#ffffff', '#ad86d8', '#fbae66'];
  for (let i = 0; i < 26; i++) {
    const s = h('span', { style: `left:${(i * 37) % 100}%;background:${cores[i % cores.length]};width:${9 + (i % 4) * 2}px;height:${12 + (i % 3) * 3}px` });
    camada.append(s);
    const deriva = ((i * 53) % 90) - 45;
    s.animate([{ transform: `translate(0,-30px) rotate(${i * 40}deg)`, opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.8 },
      { transform: `translate(${deriva}px, 105vh) rotate(${i * 40 + 400}deg)`, opacity: 0 }], { duration: 2600 + ((i * 311) % 1900), delay: (i * 97) % 900, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'both' });
  }
  area.prepend(camada);
  setTimeout(() => camada.remove(), 5600);
}

