/** Estado vivo do app: progresso, navegação, janelas e avisos. */
import type { Cofre, Perfil } from '../dados/cofre';
import type { Modo, Progresso } from '../dados/progresso';
import type { Som } from '../audio/som';
import type { Oficina } from './oficina';
import { conferirConquistas } from '../economia/acoes';
import { proximaPartida } from '../economia/pedido';
import type { Conquista } from '../economia/conquistas';
import { sementeJornada } from '../gerador/gerar';
import { ICONES, type Icone } from './arte/icones';
import { instalarFlores } from './arte/flores';
import { h, svg } from './h';

export interface Tela { el: HTMLElement; sair?(): void }
export type NomeTela = 'abertura' | 'inicio' | 'jogo' | 'modos' | 'loja' | 'album' | 'jardim' | 'desafio' | 'conquistas' | 'estatisticas' | 'configuracoes' | 'ajuda' | 'teste';
export type Fabrica = (app: App, arg?: unknown) => Tela;

/** De onde a tela de jogo lê e grava: o progresso real ou um ensaio do tutorial. */
export interface Contexto { p(): Progresso; aplicar(p: Progresso): void; ensaio: boolean }

interface Janela { fundo: HTMLElement; fechavel: boolean; aoFechar?: (() => void) | undefined; foco: Element | null }

export class App implements Contexto {
  readonly ensaio = false;
  conquistasNovas: Conquista[] = [];
  private filaDeAvisos: (() => void)[] = [];
  tela: Tela | null = null;
  nome: NomeTela = 'inicio';
  private janelas: Janela[] = [];
  private raiz: HTMLElement;
  private avisos: HTMLElement;
  private falante: HTMLElement;
  private sentinela = false;
  private telas: Record<NomeTela, Fabrica>;
  private progresso: Progresso;
  cofre: Cofre;
  perfil: Perfil;
  som: Som;
  oficina: Oficina;

  constructor(raiz: HTMLElement, progresso: Progresso, cofre: Cofre, perfil: Perfil, som: Som, oficina: Oficina, telas: Record<NomeTela, Fabrica>) {
    this.raiz = raiz;
    this.progresso = progresso;
    this.cofre = cofre;
    this.perfil = perfil;
    this.som = som;
    this.oficina = oficina;
    this.telas = telas;
    this.avisos = h('div', { class: 'avisos' });
    this.falante = h('div', { class: 'so-leitor', 'aria-live': 'polite', role: 'status' });
    document.body.append(this.avisos, this.falante);
    window.addEventListener('popstate', () => {
      this.sentinela = false;
      this.recuar();
      this.marcarHistorico();
    });
    window.addEventListener('keydown', (e) => {
      const j = this.janelas[this.janelas.length - 1];
      if (e.key === 'Escape' && (j ? j.fechavel : this.nome !== 'inicio' && this.nome !== 'abertura')) this.voltar();
      if (e.key === 'Tab' && j) this.prenderFoco(e, j.fundo);
    });
    let avisouEm = -Infinity;
    cofre.aoAvisar = (a) => {
      // No máximo um por minuto, e por cima de qualquer outro aviso.
      if (performance.now() - avisouEm < 60_000) return;
      avisouEm = performance.now();
      setTimeout(() => this.avisar(a === 'sem-espaco'
        ? 'O aparelho está sem espaço. Libere um pouco para não perder o progresso.'
        : 'Este navegador não está deixando salvar. Copie seu progresso em Ajustes.', 'cadeado', 6000), 60);
    };
  }

  p = (): Progresso => this.progresso;

  /** Única porta para mudar o progresso: paga conquistas e salva tudo junto. */
  aplicar = (p: Progresso): void => {
    const r = conferirConquistas(p);
    const estilo = this.progresso.usando.flores !== r.p.usando.flores;
    this.progresso = r.p;
    this.cofre.salvar(r.p);
    document.documentElement.dataset.toldo = r.p.usando.toldos;
    if (estilo) instalarFlores(r.p.usando.flores);
    this.som.ligado = r.p.config.som;
    this.som.vibra = r.p.config.vibracao;
    // Conquista vinda de uma vitória aparece no próprio cartão; as outras, num aviso.
    if (this.nome === 'jogo') this.conquistasNovas.push(...r.novas);
    else for (const c of r.novas) this.avisar(`Conquista: ${c.nome} (+${c.premio})`, 'trofeu', 2400, true);
  };

  marcarVisto(id: string): void {
    const p = this.p();
    if (!p.visto.includes(id)) this.aplicar({ ...p, visto: [...p.visto, id] });
  }

  get calmo(): boolean {
    return this.p().config.menosMovimento || matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** Deixa pronta a próxima partida do modo, enquanto ela lê o cartão de vitória. */
  adiantarModo(modo: Modo): void {
    if (modo !== 'desafio') this.oficina.adiantar(proximaPartida(this.p(), modo).pedido);
  }

  /** Deixa pronta a próxima fase da Jornada. */
  adiantarJornada(numero: number, variante = 0): void {
    const p = this.p();
    this.oficina.adiantar({ semente: sementeJornada(p.jogador, numero, variante, p.config.dificuldade), numero, dificuldade: p.config.dificuldade, evitar: p.assinaturas });
  }

  /** Próximo nível do Impossível, para quem já joga esse modo. */
  adiantarImpossivel(): void {
    const p = this.p();
    if (p.nivelImpossivel === 1 || (p.partidas.impossivel && p.partidas.impossivel.situacao !== 'vitoria')) return;
    this.adiantarModo('impossivel');
  }

  adiantarJornadaSePreciso(): void {
    const p = this.p();
    if (!p.partidas.jornada || p.partidas.jornada.situacao === 'vitoria') this.adiantarJornada(p.fase, p.variante);
  }

  ir(nome: NomeTela, arg?: unknown): void {
    while (this.janelas.length) this.tirarJanela();
    this.tela?.sair?.();
    // Conquistas que não chegaram a um cartão de vitória não podem passar em branco.
    if (this.nome === 'jogo') for (const c of this.conquistasNovas.splice(0)) this.avisar(`Conquista: ${c.nome} (+${c.premio})`, 'trofeu', 2400, true);
    this.nome = nome;
    this.tela = this.telas[nome](this, arg);
    this.raiz.replaceChildren(this.tela.el);
    document.body.dataset.tela = nome;
    document.documentElement.classList.toggle('calmo', this.calmo);
    document.documentElement.dataset.toldo = this.p().usando.toldos;
    this.tela.el.querySelector<HTMLElement>('h1, [data-foco]')?.focus({ preventScroll: true });
    this.marcarHistorico();
  }

  // O botão voltar do Android fecha a janela aberta ou volta ao início, em vez de sair do jogo.
  private marcarHistorico(): void {
    const precisa = this.janelas.length > 0 || (this.nome !== 'inicio' && this.nome !== 'abertura');
    if (precisa && !this.sentinela) {
      history.pushState({ jbs: 1 }, '');
      this.sentinela = true;
    }
  }

  voltar(): void {
    if (this.sentinela) history.back();
    else this.recuar();
  }

  private recuar(): void {
    const j = this.janelas[this.janelas.length - 1];
    if (j) {
      if (j.fechavel) this.fecharJanela();
      else if (this.nome === 'jogo') this.ir('inicio');
    } else if (this.nome !== 'inicio' && this.nome !== 'abertura') this.ir(this.nome === 'ajuda' || this.nome === 'teste' ? 'configuracoes' : 'inicio');
  }

  // ---------------------------------------------------------------- janelas

  abrirJanela(conteudo: HTMLElement, op: { fechavel?: boolean; classe?: string; titulo: string; aoFechar?: () => void }): void {
    const fechavel = op.fechavel ?? true;
    const fundo = h('div', { class: `fundo ${op.classe ?? ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': op.titulo }, conteudo);
    if (fechavel) fundo.addEventListener('click', (e) => { if (e.target === fundo) this.fecharJanela(); });
    this.janelas.push({ fundo, fechavel, aoFechar: op.aoFechar, foco: document.activeElement });
    document.body.append(fundo);
    this.raiz.inert = true;
    (conteudo.querySelector<HTMLElement>('[data-foco]') ?? conteudo.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
    this.marcarHistorico();
  }

  private tirarJanela(): Janela | undefined {
    const j = this.janelas.pop();
    j?.fundo.remove();
    this.raiz.inert = this.janelas.length > 0;
    return j;
  }

  fecharJanela(): void {
    const j = this.tirarJanela();
    if (j?.foco instanceof HTMLElement && j.foco.isConnected) j.foco.focus({ preventScroll: true });
    j?.aoFechar?.();
  }

  get temJanela(): boolean {
    return this.janelas.length > 0;
  }

  private prenderFoco(e: KeyboardEvent, area: HTMLElement): void {
    const f = [...area.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], textarea, input')];
    if (!f.length) return;
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) {
      e.preventDefault();
      f[e.shiftKey ? f.length - 1 : 0]!.focus();
    }
  }

  /** Janela simples com título, texto e botões. */
  perguntar(titulo: string, texto: string, botoes: { rotulo: string; acao?: () => void; tipo?: string }[]): void {
    this.abrirJanela(h('div', { class: 'cartao' }, h('h2', null, titulo), h('p', null, texto),
      h('div', { class: 'coluna' }, botoes.map((b) => botao(this, b.rotulo, () => { this.fecharJanela(); b.acao?.(); }, { classe: b.tipo ?? '' })))), { titulo });
  }

  /** Um aviso por vez. Com `esperar`, entra na fila; sem, substitui o atual. */
  avisar(texto: string, icone: Icone = 'folha', ms = 2600, esperar = false): void {
    const mostrar = (): void => {
      const a = h('div', { class: 'aviso' }, svg(ICONES[icone]), h('span', null, texto));
      this.avisos.replaceChildren(a);
      this.dizer(texto);
      setTimeout(() => a.classList.add('saindo'), ms);
      setTimeout(() => {
        if (!a.isConnected) return;
        a.remove();
        this.filaDeAvisos.shift()?.();
      }, ms + 300);
    };
    if (esperar && this.avisos.firstChild) this.filaDeAvisos.push(mostrar);
    else mostrar();
  }

  /** Texto só para leitores de tela. */
  dizer(texto: string): void {
    this.falante.textContent = texto;
  }
}

export function botao(app: App, rotulo: string, acao: () => void, op: { classe?: string; icone?: Icone; nome?: string; preco?: number | string; desativado?: boolean } = {}): HTMLButtonElement {
  const b = h('button', { type: 'button', class: `botao ${op.classe ?? ''}`, 'aria-label': op.nome, disabled: op.desativado },
    op.icone ? svg(ICONES[op.icone]) : null, rotulo ? h('span', null, rotulo) : null,
    op.preco !== undefined ? preco(op.preco) : null);
  b.addEventListener('click', () => {
    app.som.acordar();
    app.som.botao();
    acao();
  });
  return b;
}

export const preco = (n: number | string): HTMLElement =>
  h('span', { class: 'preco' }, typeof n === 'number' ? svg(ICONES.moeda) : null, typeof n === 'number' ? n.toLocaleString('pt-BR') : n,
    typeof n === 'number' ? h('span', { class: 'so-leitor' }, ' moedas') : null);

/** Cabeçalho padrão das telas internas. */
export function cabecalho(app: App, titulo: string, comMoedas = false): HTMLElement {
  return h('header', { class: 'cabecalho' },
    botao(app, '', () => app.voltar(), { classe: 'redondo', icone: 'voltar', nome: 'Voltar' }),
    h('h1', { tabindex: '-1' }, titulo),
    comMoedas ? h('span', { class: 'moedas' }, preco(app.p().moedas)) : h('span', { class: 'vazio' }));
}
