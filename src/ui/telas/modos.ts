import { FASE_LIBERA_ZEN, TRILHAS } from '../../config/balanceamento';
import type { Modo } from '../../dados/progresso';
import { trilhaLiberada, zenLiberado } from '../../economia/acoes';
import { cabecalho, type App, type Tela } from '../app';
import { ICONES, type Icone } from '../arte/icones';
import { h, plural, svg } from '../h';

export function telaModos(app: App): Tela {
  const p = app.p();
  const e = p.estatisticas;
  const t = p.trilhas;
  const linha = (modo: Modo, icone: Icone, nome: string, texto: string, estado: string, aberto: boolean, fase: number): HTMLElement =>
    h('button', { type: 'button', class: 'linha-modo', disabled: !aberto, onclick: () => { app.som.acordar(); app.som.botao(); app.ir('jogo', { modo }); } },
      svg(ICONES[aberto ? icone : 'cadeado']),
      h('span', { class: 'linha-modo-texto' }, h('b', null, nome), h('span', null, texto), h('small', null, aberto ? estado : `Abre na fase ${fase}`)));
  const el = h('section', { class: 'tela rolavel' }, cabecalho(app, 'Mais modos', true),
    h('div', { class: 'coluna linhas-modo' },
      linha('maratona', 'bandeira', 'Maratona', `${TRILHAS.maratona.chances} chances para a corrida inteira. Cada pátio é mais difícil que o anterior.`,
        `Pátio ${t.maratona.nivel} · ${plural(p.vidasMaratona, 'chance', 'chances')} · recorde ${e.recordeMaratona}`, trilhaLiberada(p, 'maratona'), TRILHAS.libera.maratona),
      linha('relampago', 'relogio', 'Relâmpago', 'Esvazie o pátio antes que o tempo acabe.', `Nível ${t.relampago.nivel}`, trilhaLiberada(p, 'relampago'), TRILHAS.libera.relampago),
      linha('doca', 'vaga', 'Doca pequena', 'Só três vagas, sem vaga extra. Cada escolha pesa.', `Nível ${t.doca.nivel}`, trilhaLiberada(p, 'doca'), TRILHAS.libera.doca),
      linha('zen', 'folha', 'Zen', 'Sem tentativas e com ajudas livres, para jogar com calma.', 'Sem moedas', zenLiberado(p), FASE_LIBERA_ZEN)));
  return { el };
}
