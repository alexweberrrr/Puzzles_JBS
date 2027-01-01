/** Explicações na hora certa: tutorial das primeiras fases e cartões das novidades. */
import { ehTrilha, type Partida } from '../../dados/progresso';
import { jogadasValidas } from '../../motor/motor';
import { resolver } from '../../gerador/solucionador';
import { vanDeCima } from '../arte/vans';
import { florSvg } from '../arte/flores';
import { perguntarDificuldade } from '../dificuldade';
import { botao, type App, type Contexto } from '../app';
import { h, svg } from '../h';

export interface Guia { jogou(): void; recusou(): void; assentou(): void; sair(): void }
interface Alvos { patio: HTMLElement; doca: HTMLElement; fila: HTMLElement; ajudas: HTMLElement; van(id: number): HTMLElement | null }

const van = (o: Partial<Parameters<typeof vanDeCima>[0]>): string => vanDeCima({ cor: 0, dir: 1, tam: 2, pintura: 'classica', ...o });
const NOVIDADES: Record<string, { titulo: string; texto: string; arte: () => string }> = {
  oculta: { titulo: 'Van embrulhada', texto: 'Você não sabe a cor dela ainda. O papel cai quando o caminho até a rua fica livre.', arte: () => van({ oculta: true }) },
  trancada: { titulo: 'Van com cadeado', texto: 'O número diz quantas vans ainda precisam partir antes de ela abrir. Conte com isso no plano.', arte: () => van({ faltam: 3 }) },
  neblina: { titulo: 'Fila encoberta', texto: 'Hoje só dá para ver as próximas flores. As outras vão aparecendo conforme a fila anda.', arte: () => `<span class="tres">${florSvg(1)}${florSvg(6)}${florSvg(2)}<b>?</b></span>` },
  chefe: { titulo: 'Fase especial', texto: 'A cada 10 fases vem um pátio bem mais difícil. Ele paga 60 moedas e planta uma flor rara no jardim.', arte: () => '<svg viewBox="0 0 40 40"><use href="#rara-0"/></svg>' },
  gigante: { titulo: 'Pátio gigante', texto: 'Para ver de perto, abra dois dedos no pátio ou toque na lupa, no alto. Depois, arraste para andar por ele.', arte: () => van({ cor: 1, tam: 3 }) },
  maratona: { titulo: 'Maratona', texto: 'Suas 3 chances valem para a corrida inteira. A cada 5 pátios você recupera uma e ganha 60 moedas a mais.', arte: () => `<span class="tres">${florSvg(0)}${florSvg(1)}${florSvg(2)}</span>` },
  relampago: { titulo: 'Relâmpago', texto: 'O tempo aparece no alto e começa assim que você fechar este cartão. Com o jogo fora da tela, ele para.', arte: () => van({ cor: 7 }) },
  doca: { titulo: 'Doca pequena', texto: 'Aqui são só três vagas, e não dá para abrir mais uma. Pense bem antes de tirar cada van.', arte: () => van({ cor: 5, tam: 3 }) },
  canteiro: { titulo: 'Pátio com canteiros', texto: 'Os canteiros ficam no lugar. Nenhuma van estaciona nem passa por cima deles.', arte: () => `<span class="tres">${florSvg(3)}${florSvg(5)}${florSvg(0)}</span>` },
};

export function guiar(app: App, ctx: Contexto, x: Partida, alvos: Alvos): Guia {
  let passo = -1;
  let balao: HTMLElement | null = null;
  let aceso: HTMLElement | null = null;
  let vivo = true;
  const nada: Guia = { jogou() {}, recusou() {}, assentou() {}, sair() { vivo = false; limpar(); } };

  function limpar(): void {
    balao?.remove();
    balao = null;
    aceso?.classList.remove('alvo-guia');
    aceso = null;
  }
  function mostrar(texto: string, alvo: HTMLElement, onde: 'acima' | 'abaixo', ok?: { rotulo: string; acao: () => void }): void {
    limpar();
    aceso = alvo;
    alvo.classList.add('alvo-guia');
    balao = h('div', { class: `balao ${onde}`, role: 'status' }, h('p', null, texto),
      ok ? botao(app, ok.rotulo, ok.acao, { classe: 'principal pequeno' }) : null);
    const tela = alvos.patio.closest<HTMLElement>('.jogo')!;
    tela.append(balao);
    const t = tela.getBoundingClientRect();
    const r = alvo.getBoundingClientRect();
    const b = balao.getBoundingClientRect();
    const folga = 12;
    let topo = onde === 'abaixo' ? r.bottom - t.top + folga : r.top - t.top - b.height - folga;
    if (topo < 52) { topo = r.bottom - t.top + folga; balao.className = 'balao abaixo'; }
    if (topo + b.height > t.height - 8) { topo = r.top - t.top - b.height - folga; balao.className = 'balao acima'; }
    balao.style.top = `${topo}px`;
    const centro = Math.min(t.width - 28, Math.max(28, r.left - t.left + r.width / 2));
    balao.style.setProperty('--ponta', `${centro - (b.left - t.left)}px`);
    app.dizer(texto);
  }

  const visto = (id: string): boolean => ctx.p().visto.includes(id);
  const marcar = (id: string): void => { if (!ctx.ensaio) app.marcarVisto(id); };

  // Novidades: um cartão por vez, na primeira partida em que cada uma aparece.
  const novas = [...(x.ritmo === 'chefe' && x.modo === 'jornada' ? ['chefe'] : []), ...(ehTrilha(x.modo) ? [x.modo] : []), ...(x.fase.cols > 12 ? ['gigante'] : []), ...x.mecanicas, ...(x.fase.canteiros.length ? ['canteiro'] : [])].filter((m) => !visto(`nov-${m}`));
  const cartao = (i: number): void => {
    const m = novas[i];
    if (!m || !vivo) return;
    const n = NOVIDADES[m]!;
    app.abrirJanela(h('div', { class: 'cartao cartao-novidade' }, svg(n.arte(), 'arte'), h('h2', null, n.titulo), h('p', null, n.texto),
      botao(app, 'Entendi', () => app.fecharJanela(), { classe: 'principal' })), { titulo: n.titulo, aoFechar: () => { marcar(`nov-${m}`); cartao(i + 1); } });
  };
  if (x.situacao !== 'jogando') return nada;
  if (novas.length) setTimeout(() => cartao(0), 200);

  if (x.modo !== 'jornada' || x.numero > 4 || visto(`tut-${x.numero}`)) return nada;
  const dica = (texto: string, alvo: HTMLElement, onde: 'acima' | 'abaixo', rotulo = 'Entendi'): Guia => {
    setTimeout(() => vivo && mostrar(texto, alvo, onde, { rotulo, acao: () => { marcar(`tut-${x.numero}`); limpar(); } }), 250);
    return { ...nada, jogou() { marcar(`tut-${x.numero}`); limpar(); } };
  };
  if (x.numero === 2) return dica('Van curta leva 4 flores. Van comprida leva 6. A seta mostra para onde ela sai.', alvos.patio, 'acima');
  if (x.numero === 3) return dica('Se travar, estas ajudas custam moedas. A dica só cobra quando existe uma saída segura.', alvos.ajudas, 'acima');
  if (x.numero === 4) return dica('Agora é para valer. Leia a fila antes de tocar: tirar a van errada ocupa uma vaga que vai fazer falta.', alvos.fila, 'abaixo', 'Pode deixar');

  // Fase 1: passo a passo, sem travar nenhum toque.
  const atual = (): Partida => ctx.p().partidas.jornada!;
  const passos: (() => boolean)[] = [
    () => {
      const r = resolver(x.fase, atual().estado, 20_000);
      const el = r.tipo === 'solucao' && r.jogadas.length ? alvos.van(r.jogadas[0]!) : null;
      if (el) mostrar('Toque na van destacada. O caminho dela até a rua está livre.', el, 'abaixo');
      return !!el;
    },
    () => (mostrar('Ela espera aqui na doca. As flores da mesma cor pulam sozinhas para dentro.', alvos.doca, 'abaixo', { rotulo: 'Entendi', acao: avancar }), true),
    () => (mostrar('Esta é a fila. A flor maior, à esquerda, é sempre a próxima a entrar.', alvos.fila, 'abaixo', { rotulo: 'Entendi', acao: avancar }), true),
    () => {
      const e = atual().estado;
      const livres = jogadasValidas(x.fase, e);
      const presa = x.fase.vans.find((v) => !e.fora[v.id] && !livres.includes(v.id));
      const el = presa ? alvos.van(presa.id) : null;
      if (el) mostrar('Esta van está presa. Toque nela para ver quem está na frente.', el, 'abaixo');
      return !!el;
    },
    () => (mostrar('Van cheia vai embora e libera a vaga. Esvazie o pátio sem lotar a doca.', alvos.doca, 'abaixo', { rotulo: 'Vamos lá', acao: avancar }), true),
  ];
  function avancar(): void {
    limpar();
    if (!vivo) return;
    while (++passo < passos.length) if (passos[passo]!()) return;
    marcar('tut-1');
  }
  if (!ctx.ensaio && !visto('dificuldade')) setTimeout(() => vivo && perguntarDificuldade(app, avancar), 200);
  else setTimeout(avancar, 300);
  return {
    jogou() { if (passo === 0) limpar(); },
    assentou() {
      if (passo === 0) avancar();
      // A van apontada pode ter saído ou se soltado: escolhe outra.
      else if (passo === 3) { passo = 2; avancar(); }
    },
    recusou() { if (passo === 3) setTimeout(() => vivo && passo === 3 && avancar(), 900); },
    sair() { vivo = false; limpar(); },
  };
}
