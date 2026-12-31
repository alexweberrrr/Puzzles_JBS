import { ABERTURA } from '../../conteudo/bilhetes';
import { ECONOMIA, FASE_LIBERA_IMPOSSIVEL, FASE_LIBERA_ZEN } from '../../config/balanceamento';
import { bilhetesGanhos, desafioDisponivel, impossivelLiberado, presenteDisponivel, receberPresente, zenLiberado } from '../../economia/acoes';
import { ritmoDaFase } from '../../gerador/perfil';
import { botao, preco, type App, type Tela } from '../app';
import { floricultura } from '../arte/cenario';
import { ICONES, type Icone } from '../arte/icones';
import { h, svg } from '../h';
import { hoje } from '../hoje';
import { DESAFIO_LIBERA } from './desafio';

export function telaAbertura(app: App): Tela {
  const p = app.p();
  const el = h('section', { class: 'tela abertura' },
    svg(floricultura(p.usando.flores, p.usando.vans), 'fundo-cena'),
    h('div', { class: 'placa' }, h('h1', { tabindex: '-1' }, ABERTURA.titulo)),
    h('div', { class: 'recado' },
      ...ABERTURA.mensagem.split('\n').map((t) => h('p', null, t)), h('p', { class: 'assinatura' }, ABERTURA.assinatura),
      botao(app, 'Entrar', () => { app.marcarVisto('abertura'); app.ir('inicio'); }, { classe: 'principal grande' })));
  return { el };
}

export function telaInicio(app: App): Tela {
  const p = app.p();
  const dia = hoje();
  const emJogo = p.partidas.jornada && p.partidas.jornada.situacao !== 'vitoria' && p.partidas.jornada.historico.length > 0;
  const ritmo = ritmoDaFase(p.fase);
  app.adiantarJornadaSePreciso();
  app.adiantarImpossivel();

  const porta = (nome: string, icone: Icone, tela: () => void, selo?: number): HTMLElement => {
    const b = botao(app, nome, tela, { classe: 'porta', icone });
    if (selo) b.append(h('b', { class: 'selo', 'aria-label': `${selo} para abrir` }, selo));
    return b;
  };
  const temPresente = presenteDisponivel(p, dia);
  const desafioAberto = p.fase >= DESAFIO_LIBERA;
  const desafioNovo = desafioDisponivel(p, dia);
  const zen = zenLiberado(p);
  const impossivel = impossivelLiberado(p);
  const presente = temPresente
    ? botao(app, 'Presente do dia', () => {
      const r = receberPresente(app.p(), hoje());
      if (!r.ok) return;
      app.aplicar(r.p);
      app.som.moeda();
      app.avisar(`+${ECONOMIA.ganho.presenteDiario} moedas. Até amanhã!`, 'presente');
      app.ir('inicio');
    }, { classe: 'presente', icone: 'presente', preco: ECONOMIA.ganho.presenteDiario })
    : null;

  const el = h('section', { class: 'tela inicio' },
    svg(floricultura(p.usando.flores, p.usando.vans), 'fundo-cena'),
    h('header', { class: 'inicio-topo' },
      botao(app, '', () => app.ir('configuracoes'), { classe: 'redondo', icone: 'ajustes', nome: 'Ajustes' }),
      h('span', { class: 'moedas' }, preco(p.moedas))),
    h('div', { class: 'placa' }, h('h1', { tabindex: '-1' }, 'Puzzles JBS')),
    h('div', { class: 'balcao' },
      presente,
      h('button', { type: 'button', class: `jogar ritmo-${ritmo}`, onclick: () => { app.som.acordar(); app.som.botao(); jogarJornada(app); } },
        h('span', { class: 'jogar-fase' }, `Fase ${p.fase}`),
        h('span', { class: 'jogar-acao' }, emJogo ? 'Continuar' : ritmo === 'chefe' ? 'Jogar fase especial' : 'Jogar')),
      h('div', { class: 'modos' },
        h('button', { type: 'button', class: `modo${desafioAberto && desafioNovo ? ' novo' : ''}`, disabled: !desafioAberto, onclick: () => { app.som.botao(); app.ir('desafio'); } },
          svg(ICONES[desafioAberto ? 'sol' : 'cadeado']), h('span', null, 'Desafio do dia'), h('small', null, !desafioAberto ? `Abre na fase ${DESAFIO_LIBERA}` : desafioNovo ? `Vale ${ECONOMIA.ganho.desafio}` : 'Entregue hoje')),
        h('button', { type: 'button', class: 'modo', disabled: !impossivel, onclick: () => { app.som.acordar(); app.som.botao(); app.ir('jogo', { modo: 'impossivel' }); } },
          svg(ICONES[impossivel ? 'montanha' : 'cadeado']), h('span', null, 'Impossível'), h('small', null, impossivel ? `Nível ${p.nivelImpossivel}` : `Abre na fase ${FASE_LIBERA_IMPOSSIVEL}`)),
        h('button', { type: 'button', class: 'modo', disabled: !zen, onclick: () => { app.som.acordar(); app.som.botao(); app.ir('jogo', { modo: 'zen' }); } },
          svg(ICONES[zen ? 'folha' : 'cadeado']), h('span', null, 'Zen'), h('small', null, zen ? 'Sem moedas' : `Abre na fase ${FASE_LIBERA_ZEN}`))),
      h('nav', { class: 'portas', 'aria-label': 'Seções' },
        porta('Jardim', 'jardim', () => app.ir('jardim')),
        porta('Bilhetes', 'carta', () => app.ir('album'), bilhetesGanhos(p) - p.bilhetesAbertos),
        porta('Loja', 'loja', () => app.ir('loja')),
        porta('Conquistas', 'trofeu', () => app.ir('conquistas')),
        porta('Números', 'grafico', () => app.ir('estatisticas')))));
  return { el };
}

/** Na primeira vez, sugere instalar antes de começar: no iPhone o progresso do navegador não vai junto. */
function jogarJornada(app: App): void {
  const instalado = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  if (instalado || app.p().fase > 1 || app.p().visto.includes('instalar')) return app.ir('jogo', { modo: 'jornada' });
  app.marcarVisto('instalar');
  app.perguntar('Melhor instalar antes', 'Com o jogo na tela inicial ele abre sem internet e guarda seu progresso com mais segurança. No iPhone, o que você jogar no navegador pode não passar para o app instalado.', [
    { rotulo: 'Ver como instalar', tipo: 'principal', acao: () => app.ir('ajuda', 'instalar') },
    { rotulo: 'Jogar assim mesmo', acao: () => app.ir('jogo', { modo: 'jornada' }) },
  ]);
}
