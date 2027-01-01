/** Tela de jogo. O motor já decidiu tudo; aqui só se desenha e se anima. */
import { ECONOMIA, TEMPO, TRILHAS } from '../../config/balanceamento';
import * as A from '../../economia/acoes';
import { ehTrilha, type Modo, type Partida } from '../../dados/progresso';
import { bloqueios, caminhoDaVan, capacidade, faltamParaAbrir, podeSair } from '../../motor/motor';
import { proximaPartida } from '../../economia/pedido';
import { voltasAteSaida } from '../../gerador/solucionador';
import type { Evento } from '../../motor/tipos';
import { ICONES } from '../arte/icones';
import { TINTAS, nomeFlores } from '../arte/cores';
import { florSvg } from '../arte/flores';
import { lugaresDoBau, vanDeCima, vanDeTras } from '../arte/vans';
import { botao, preco, type App, type Contexto, type Tela } from '../app';
import { h, plural, svg } from '../h';
import { criarLupa, type Lupa } from '../lupa';
import { guiar, type Guia } from './guia';
import { mostrarVitoria } from './vitoria';

export interface ArgJogo { modo: Modo; data?: string; ctx?: Contexto; aoSair?: () => void }

const NOMES = { impossivel: 'Impossível', maratona: 'Maratona', relampago: 'Relâmpago', doca: 'Doca' };
const LADOS = ['para cima', 'para a direita', 'para baixo', 'para a esquerda'];
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const FILA_GRANDE = 9;
const FILA_PEQUENA = 12;

export function telaJogo(app: App, arg?: unknown): Tela {
  const { modo, data = null, ctx = app, aoSair } = arg as ArgJogo;
  let viva = true;
  let animando = false;
  let prazos: ReturnType<typeof setTimeout>[] = [];
  let terminarJa: (() => void) | null = null;
  const toques: number[] = [];
  let guia: Guia | null = null;
  let procurando = false;
  let lupa: Lupa | null = null;

  const vansEl = new Map<number, HTMLButtonElement>();
  const floresEl = new Map<number, HTMLElement>();
  const titulo = h('h1', { tabindex: '-1' });
  const etiqueta = h('span', { class: 'etiqueta' });
  const brotos = h('span', { class: 'brotos' });
  const saldo = h('span', { class: 'moedas' });
  // Duas fileiras fixas: na animação desliza a fileira inteira, não cada flor.
  // Dezenas de camadas gráficas nascendo e sumindo a cada embarque corromperam
  // a imagem num celular real.
  const fileiras: HTMLElement[] = [h('div', { class: 'fileira' }), h('div', { class: 'fileira' })];
  const trilhos = h('div', { class: 'fila-flores' }, fileiras);
  const resto = h('span', { class: 'fila-resto' });
  const fila = h('button', { type: 'button', class: 'fila', onclick: () => verFila() }, trilhos, resto);
  const vagas = h('div', { class: 'vagas' });
  const doca = h('div', { class: 'doca' }, h('div', { class: 'toldo', 'aria-hidden': 'true' }), vagas);
  const patio = h('div', { class: 'patio', role: 'group', 'aria-label': 'Pátio' });
  const area = h('div', { class: 'patio-area' }, patio);
  const relogio = h('span', { class: 'relogio', role: 'timer' });
  const ajudas = h('div', { class: 'ajudas' });
  const voos = h('div', { class: 'voos', 'aria-hidden': 'true' });
  const el = h('section', { class: `tela jogo modo-${modo}` },
    h('header', { class: 'topo' },
      botao(app, '', () => sairDaTela(), { classe: 'redondo', icone: 'voltar', nome: 'Voltar ao início' }),
      h('div', { class: 'topo-meio' }, titulo, h('div', { class: 'topo-linha' }, etiqueta, modo === 'relampago' ? relogio : null, brotos)),
      saldo),
    fila, doca, area, ajudas, voos);

  const partida = (): Partida | null => ctx.p().partidas[modo];
  const sairDaTela = (): void => (aoSair ? aoSair() : app.voltar());

  // ---------------------------------------------------------------- preparo

  async function preparar(): Promise<void> {
    // Vitória já paga numa sessão anterior: segue para a próxima.
    if (partida()?.situacao === 'vitoria') ctx.aplicar(A.encerrarVitoria(ctx.p(), modo));
    if (modo === 'impossivel') {
      const q = A.renovarImpossivel(ctx.p());
      if (q !== ctx.p()) ctx.aplicar(q);
    }
    if (partida()) return montar();
    const p = ctx.p();
    const { numero, pedido } = proximaPartida(p, modo, data);
    const espera = h('div', { class: 'preparando', role: 'status' }, svg(florSvg(1)), pedido.gigante ? 'Arrumando um pátio gigante…' : 'Arrumando o pátio…');
    area.append(espera);
    try {
      const g = await app.oficina.obter(pedido);
      if (!viva) return;
      ctx.aplicar(A.comecarPartida(ctx.p(), modo, g, numero, data));
      espera.remove();
      montar();
    } catch {
      if (!viva) return;
      espera.replaceChildren(h('p', null, 'Não consegui montar este pátio.'), botao(app, 'Tentar de novo', () => { espera.remove(); void preparar(); }));
    }
  }

  function montar(): void {
    const x = partida()!;
    patio.replaceChildren();
    vansEl.clear();
    patio.style.setProperty('--cols', String(x.fase.cols));
    patio.style.setProperty('--lins', String(x.fase.lins));
    patio.dataset.piso = ctx.p().usando.patios;
    for (const c of x.fase.canteiros) {
      patio.append(h('div', { class: 'canteiro', style: `--x:${c % x.fase.cols};--y:${Math.floor(c / x.fase.cols)}`, 'aria-hidden': 'true', html: florSvg((c * 7) % 8) }));
    }
    // Pátio que não cabe na tela com vans tocáveis: rola e aproxima.
    if (x.fase.cols > 12 && !lupa) {
      // No cabeçalho, para não tapar nenhuma van.
      const b = botao(app, '', () => lupa!.alternar(), { classe: 'redondo', nome: 'Aproximar' });
      lupa = criarLupa(area, patio, x.fase.cols, x.fase.lins, { calmo: app.calmo, aoMudar: (perto) => {
        const nome = perto ? 'Ver tudo' : 'Aproximar';
        if (b.firstChild && b.ariaLabel === nome) return;
        b.setAttribute('aria-label', nome);
        b.replaceChildren(svg(ICONES[perto ? 'lupaMenos' : 'lupaMais']));
      } });
      el.querySelector('.topo-meio')!.before(b);
    }
    medir();
    sincronizar();
    if (modo === 'jornada' && !ctx.ensaio) app.adiantarJornada(x.numero + 1);
    guia = guiar(app, ctx, x, { patio, doca, fila, ajudas, van: (id) => vansEl.get(id) ?? null });
    if (x.situacao !== 'jogando') setTimeout(() => viva && fimDeRodada(), 250);
    if (x.relogio) ligarRelogio();
  }

  // ---------------------------------------------------------------- relógio (só no Relâmpago)

  let ponteiro: ReturnType<typeof setInterval> | undefined;
  function ligarRelogio(): void {
    clearInterval(ponteiro);
    let antes = performance.now();
    let solto = 0;
    desenharRelogio();
    ponteiro = setInterval(() => {
      const agora = performance.now();
      const passou = agora - antes;
      antes = agora;
      // Para fora da tela, na explicação do modo e entre rodadas.
      if (!viva || document.hidden || document.querySelector('.cartao-novidade') || partida()?.situacao !== 'jogando') return;
      solto += Math.min(passou, 1000);
      // Uma jogada que já começou termina antes: a última van vale, mesmo no último instante.
      if (solto < 1000 || animando) return;
      ctx.aplicar(A.passarTempo(ctx.p(), solto));
      solto = 0;
      desenharRelogio();
      if (partida()!.situacao !== 'derrota') return;
      toques.length = 0;
      while (app.temJanela) app.fecharJanela();
      sincronizar();
      fimDeRodada();
    }, 200);
  }
  function desenharRelogio(): void {
    const r = partida()?.relogio;
    if (!r) return;
    const s = Math.ceil(r.resta / 1000);
    relogio.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    relogio.classList.toggle('acabando', s <= 15);
  }

  function medir(): void {
    const x = partida();
    if (!x) return;
    if (lupa) lupa.medir();
    else {
      const moldura = 14;
      const c = Math.min((area.clientWidth - moldura) / x.fase.cols, (area.clientHeight - moldura) / x.fase.lins, 62);
      patio.style.setProperty('--c', `${Math.floor(c * 2) / 2}px`);
    }
    desenharFila(x.estado.pos, false);
  }
  const observador = new ResizeObserver(() => { if (!animando) medir(); });
  observador.observe(area);

  // ---------------------------------------------------------------- desenho do estado

  function nomeDaVan(x: Partida, id: number): string {
    const v = x.fase.vans[id]!;
    const cor = x.estado.reveladas[id] ? `${TINTAS[v.cor]!.nome}, ${nomeFlores(v.cor, 1)}` : 'de cor escondida';
    const faltam = faltamParaAbrir(x.fase, x.estado, id);
    const livre = podeSair(x.fase, x.estado, id) ? 'caminho livre' : faltam ? `trancada, abre depois de mais ${faltam}` : 'presa';
    return `Van ${cor}, leva ${capacidade(v)}, aponta ${LADOS[v.dir]}, ${livre}`;
  }

  function desenharVan(x: Partida, id: number): void {
    const v = x.fase.vans[id]!;
    let b = vansEl.get(id);
    if (!b) {
      const deitada = v.dir % 2 === 1;
      b = h('button', { type: 'button', class: 'van', 'data-van': id, style: `--x:${v.x};--y:${v.y};--w:${deitada ? v.tam : 1};--h:${deitada ? 1 : v.tam}`, onclick: () => toque(id) });
      vansEl.set(id, b);
      patio.append(b);
    }
    const faltam = faltamParaAbrir(x.fase, x.estado, id);
    const chave = `${x.estado.reveladas[id]}|${faltam}|${ctx.p().usando.vans}`;
    if (b.dataset.arte !== chave) {
      b.dataset.arte = chave;
      b.innerHTML = vanDeCima({ cor: v.cor, dir: v.dir, tam: v.tam, oculta: !x.estado.reveladas[id], faltam, pintura: ctx.p().usando.vans });
    }
    b.classList.toggle('dica', x.dica === id);
    b.setAttribute('aria-label', nomeDaVan(x, id));
  }

  /** Lugar de cada flor visível: uma fileira grande e, atrás, uma pequena. */
  function lugarNaFila(k: number): { x: number; y: number; t: number } {
    const L = trilhos.clientWidth || 340;
    if (k < FILA_GRANDE) {
      const passo = (L - 8) / (FILA_GRANDE + 0.35);
      const t = Math.min(k === 0 ? 38 : 31, passo * (k === 0 ? 1.12 : 0.94));
      return { x: 4 + (k === 0 ? passo * 0.66 : passo * (k + 0.85)), y: 21, t };
    }
    const passo = (L - 62) / FILA_PEQUENA;
    return { x: 4 + passo * (k - FILA_GRANDE + 0.5), y: 54, t: Math.min(21, passo * 0.92) };
  }

  function desenharFila(pos: number, suave: boolean): void {
    const x = partida();
    if (!x) return;
    const f = x.fase;
    const total = f.fila.length - pos;
    const limite = Math.min(FILA_GRANDE + FILA_PEQUENA, f.visiveis || Infinity, total);
    for (const [i, e] of floresEl) if (i < pos || i >= pos + limite) { e.remove(); floresEl.delete(i); }
    for (let k = 0; k < limite; k++) {
      const i = pos + k;
      let e = floresEl.get(i);
      if (!e) {
        e = h('span', { class: 'fila-flor', 'data-cor': f.fila[i], html: florSvg(f.fila[i]!) });
        floresEl.set(i, e);
      }
      const fileira = fileiras[k < FILA_GRANDE ? 0 : 1]!;
      if (e.parentNode !== fileira) fileira.append(e);
      const l = lugarNaFila(k);
      e.style.transform = `translate(${l.x}px, ${l.y}px) translate(-50%, -50%) scale(${l.t / 40})`;
      e.classList.toggle('primeira', k === 0);
    }
    fileiras.forEach((f, r) => {
      f.getAnimations().forEach((a) => a.cancel());
      if (!suave) return;
      const k = r * FILA_GRANDE + 1;
      f.animate([{ transform: `translateX(${lugarNaFila(k + 1).x - lugarNaFila(k).x}px)` }, { transform: 'none' }], { duration: 110 });
    });
    const escondidas = total - limite;
    resto.textContent = escondidas > 0 ? `+${escondidas}` : '';
    resto.classList.toggle('neblina', f.visiveis > 0 && escondidas > 0);
  }

  function descreverFila(x: Partida): string {
    const vis = x.fase.fila.slice(x.estado.pos, x.estado.pos + (x.fase.visiveis || 10));
    const grupos: string[] = [];
    for (let i = 0; i < vis.length;) {
      let j = i;
      while (vis[j] === vis[i] && j < vis.length) j++;
      grupos.push(`${j - i} ${nomeFlores(vis[i]!, j - i)} de van ${TINTAS[vis[i]!]!.nome}`);
      i = j;
    }
    return `Fila: ${grupos.join(', ')}. Restam ${x.fase.fila.length - x.estado.pos}. Toque para ver a fila.`;
  }

  function desenharVagas(x: Partida): void {
    vagas.style.setProperty('--n', String(x.estado.vagas.length));
    vagas.replaceChildren(...x.estado.vagas.map((v, i) => {
      const extra = i >= x.fase.vagas;
      const caixa = h('div', { class: `vaga${extra ? ' extra' : ''}`, 'data-vaga': i });
      if (v) {
        const d = x.fase.vans[v.van]!;
        caixa.append(h('div', { class: 'estacionada aberta', role: 'img', 'aria-label': `Van ${TINTAS[d.cor]!.nome}: ${v.flores} de ${capacidade(d)} flores`, html: vanDeTras(d.cor, d.tam, v.flores, ctx.p().usando.vans) }));
      }
      return caixa;
    }));
  }

  function desenharAjudas(x: Partida): void {
    const p = ctx.p();
    const c = (q: keyof typeof ECONOMIA.custo): number | string => A.custo(modo, q) || 'livre';
    const jogando = x.situacao === 'jogando';
    ajudas.replaceChildren(
      botao(app, 'Desfazer', () => desfazer(), { icone: 'desfazer', classe: 'ajuda', preco: c('desfazer'), desativado: !jogando || x.historico.length === 0 }),
      botao(app, 'Dica', () => void pedirDica(), { icone: 'dica', classe: 'ajuda', preco: c('dica'), desativado: !jogando || x.dica !== null || procurando }),
      botao(app, x.vagaExtra ? 'Vaga aberta' : 'Vaga extra', () => vagaExtra(), { icone: 'vaga', classe: 'ajuda', preco: modo === 'doca' ? 'não tem' : x.vagaExtra ? 'usada' : c('vagaExtra'), desativado: !jogando || x.vagaExtra || modo === 'doca' }),
      botao(app, 'Recomeçar', () => confirmarRecomeco(), { icone: 'recomecar', classe: 'ajuda', preco: modo === 'zen' || x.repescagem || x.historico.length === 0 ? 'livre' : '1 tentativa', desativado: !jogando || x.historico.length === 0 }));
    saldo.replaceChildren(preco(p.moedas));
    brotos.replaceChildren(...(modo === 'zen' || x.repescagem ? [] : Array.from({ length: Math.max(ECONOMIA.tentativas, x.tentativas) }, (_, i) => svg(ICONES.broto, i < x.tentativas ? 'broto' : 'broto gasto'))));
    brotos.setAttribute('aria-label', modo === 'zen' ? 'Tentativas livres' : plural(x.tentativas, 'tentativa', 'tentativas'));
    brotos.setAttribute('role', 'img');
  }

  function sincronizar(): void {
    const x = partida();
    if (!x) return;
    for (const v of x.fase.vans) {
      if (x.estado.fora[v.id]) {
        vansEl.get(v.id)?.remove();
        vansEl.delete(v.id);
      } else desenharVan(x, v.id);
    }
    desenharFila(x.estado.pos, false);
    fila.setAttribute('aria-label', descreverFila(x));
    desenharVagas(x);
    desenharAjudas(x);
    desenharRelogio();
    titulo.textContent = modo === 'jornada' ? `Fase ${x.numero}` : modo === 'zen' ? 'Zen' : modo === 'desafio' ? 'Desafio do dia' : `${NOMES[modo]} ${x.numero}`;
    etiqueta.textContent = modo === 'jornada' ? ({ chefe: 'Especial', respiro: 'Leve', intensa: 'Intensa', tutorial: 'Aprendendo', normal: '' }[x.ritmo] ?? '') : '';
    etiqueta.className = `etiqueta ritmo-${x.ritmo}`;
  }

  // ---------------------------------------------------------------- toques

  function toque(id: number): void {
    app.som.acordar();
    if (animando) {
      if (toques.length < TEMPO.toquesNaFila && !toques.includes(id)) toques.push(id);
      return;
    }
    executar(id);
  }

  function executar(id: number): void {
    const antes = partida();
    if (!antes || !viva) return;
    const r = A.tocar(ctx.p(), modo, id);
    if (!r.ok) {
      if (r.recusa.motivo !== 'indisponivel') recusar(antes, id, r.recusa.motivo === 'trancada' ? r.recusa.faltam : 0);
      return;
    }
    // O resultado é gravado antes de qualquer animação.
    ctx.aplicar(r.p);
    guia?.jogou();
    void animar(antes, r.eventos);
  }

  function recusar(x: Partida, id: number, faltam: number): void {
    const v = x.fase.vans[id]!;
    const b = vansEl.get(id);
    if (!b) return;
    app.som.bloqueio();
    app.som.vibrar(25);
    const [dx, dy] = [DX[v.dir]!, DY[v.dir]!];
    if (!app.calmo) b.animate([0, 5, -3, 3, 0].map((d) => ({ transform: `translate(${dx * d}px, ${dy * d}px)` })), { duration: 260, easing: 'ease-out' });
    if (faltam > 0) {
      app.avisar(`Abre depois que mais ${plural(faltam, 'van partir', 'vans partirem')}.`, 'cadeado', 2000);
    }
    const bs = bloqueios(x.fase, x.estado, id);
    patio.querySelectorAll('.rastro').forEach((e) => e.remove());
    if (bs.length) {
      const primeiro = bs[0]!;
      for (const c of caminhoDaVan(v, x.fase.cols, x.fase.lins)) {
        if (ocupa(x, primeiro, c.x, c.y)) break;
        const r = h('span', { class: 'rastro', style: `--x:${c.x};--y:${c.y}` });
        patio.append(r);
        setTimeout(() => r.remove(), 900);
      }
      const daFrente = vansEl.get(primeiro);
      if (daFrente) lupa?.mostrar(daFrente);
      for (const k of bs) {
        const e = vansEl.get(k);
        e?.classList.remove('bloqueia');
        void e?.offsetWidth;
        e?.classList.add('bloqueia');
        setTimeout(() => e?.classList.remove('bloqueia'), 900);
      }
      app.dizer(`Presa. Na frente: ${bs.map((k) => (x.estado.reveladas[k] ? `van ${TINTAS[x.fase.vans[k]!.cor]!.nome}` : 'van de cor escondida')).join(', ')}.`);
    }
    guia?.recusou();
  }
  const ocupa = (x: Partida, id: number, cx: number, cy: number): boolean => {
    const v = x.fase.vans[id]!;
    const d = v.dir % 2 === 1;
    return cx >= v.x && cx < v.x + (d ? v.tam : 1) && cy >= v.y && cy < v.y + (d ? 1 : v.tam);
  };

  // ---------------------------------------------------------------- animação

  const depois = (ms: number, f: () => void): void => { prazos.push(setTimeout(f, ms)); };

  function animar(antes: Partida, eventos: Evento[]): void {
    const x = partida()!;
    const fim = (): void => {
      prazos.forEach(clearTimeout);
      prazos = [];
      terminarJa = null;
      voos.replaceChildren();
      animando = false;
      if (!viva) return;
      sincronizar();
      if (x.situacao !== 'jogando') {
        toques.length = 0;
        fimDeRodada();
        return;
      }
      guia?.assentou();
      const prox = toques.shift();
      if (prox !== undefined) executar(prox);
    };
    animando = true;
    terminarJa = fim;
    if (document.hidden) return fim();

    const saiu = eventos.find((e) => e.tipo === 'saiu')!;
    const v = antes.fase.vans[saiu.van]!;
    const flores = eventos.filter((e) => e.tipo === 'embarcou');
    const calmo = app.calmo;
    const k = (ctx.p().config.rapido ? TEMPO.rapido : 1) * (calmo ? 0.5 : 1);
    const T = { sair: TEMPO.sair * k, chega: (TEMPO.sair - 60) * k, assenta: TEMPO.estacionar * k, voo: 210 * k, partir: TEMPO.partir * k };
    const inicio = T.chega + T.assenta * 0.8;
    const intervalo = Math.min(TEMPO.flor * k, Math.max(4, (TEMPO.jogadaMax * k - inicio - T.voo - T.partir) / Math.max(1, flores.length)));

    // 1. sai do pátio, acelerando
    const b = vansEl.get(v.id);
    app.som.sair();
    app.som.vibrar(12);
    if (b) {
      b.classList.add('saindo');
      const c = parseFloat(patio.style.getPropertyValue('--c'));
      const ate = caminhoDaVan(v, antes.fase.cols, antes.fase.lins).length + v.tam + 0.4;
      b.animate(calmo ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none' }, { transform: `translate(${DX[v.dir]! * ate * c}px, ${DY[v.dir]! * ate * c}px)` }],
        { duration: T.sair, easing: 'cubic-bezier(.5,.05,.85,.55)', fill: 'forwards' });
    }

    // 2. estaciona de ré na doca
    const caixa = vagas.children[saiu.vaga] as HTMLElement | undefined;
    let est: HTMLElement | null = null;
    depois(T.chega, () => {
      if (!caixa) return;
      app.som.estacionar();
      est = h('div', { class: 'estacionada', html: vanDeTras(v.cor, v.tam, 0, ctx.p().usando.vans) });
      caixa.replaceChildren(est);
      est.animate(calmo ? [{ opacity: 0 }, { opacity: 1 }] : [
        { transform: 'translateY(34px) scale(1.12)', opacity: 0 }, { transform: 'translateY(-3px) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 },
      ], { duration: T.assenta, easing: 'ease-out' });
      requestAnimationFrame(() => est?.classList.add('aberta'));
    });

    // 3. flores saltam em arco; vans cheias fecham as portas e partem
    const base = el.getBoundingClientRect();
    const rFila = trilhos.getBoundingClientRect();
    const rVagas = [...vagas.children].map((c) => c.getBoundingClientRect());
    let i = 0;
    let ultimo = inicio;
    for (const e of eventos) {
      if (e.tipo === 'embarcou') {
        const n = i++;
        const quando = inicio + n * intervalo;
        ultimo = quando + T.voo;
        const d = antes.fase.vans[e.van]!;
        const lugar = lugaresDoBau(d.tam)[e.flores - 1]!;
        const r = rVagas[e.vaga]!;
        const lado = Math.min(r.width, 62);
        const alvo = { x: r.left - base.left + r.width / 2 + ((lugar.x - 50) / 100) * lado, y: r.bottom - base.top - lado * 1.04 + (lugar.y / 100) * lado - 2 };
        const o = lugarNaFila(0);
        const de = { x: rFila.left - base.left + o.x, y: rFila.top - base.top + o.y };
        depois(quando, () => {
          desenharFila(antes.estado.pos + n + 1, !calmo);
          if (!calmo) {
            const f = h('span', { class: 'voo', html: florSvg(e.cor) });
            voos.append(f);
            const s1 = (lugar.t / 100) * lado / 40;
            const meioX = (de.x + alvo.x) / 2;
            const topo = Math.min(de.y, alvo.y) - 16;
            const pos = (px: number, py: number, s: number): string => `translate(${px}px, ${py}px) translate(-50%, -50%) scale(${s})`;
            f.animate([
              { transform: pos(de.x, de.y, 0.95) }, { transform: pos(meioX, topo, 0.9), offset: 0.45 }, { transform: pos(alvo.x, alvo.y, s1) },
            ], { duration: T.voo, easing: 'ease-in-out', fill: 'forwards' });
            depois(T.voo, () => f.remove());
          }
        });
        depois(quando + T.voo, () => {
          app.som.flor(n);
          (vagas.children[e.vaga] as HTMLElement).querySelectorAll('.lugar')[e.flores - 1]?.classList.add('cheio', 'chegou');
        });
      } else if (e.tipo === 'partiu') {
        const quando = ultimo + 20 * k;
        depois(quando, () => {
          const s = (vagas.children[e.vaga] as HTMLElement).firstElementChild as HTMLElement | null;
          if (!s) return;
          s.classList.remove('aberta');
          app.som.partir();
          app.som.vibrar(18);
          s.animate(calmo ? [{ opacity: 1 }, { opacity: 0 }] : [
            { transform: 'none', opacity: 1 }, { transform: 'scale(1.03)', opacity: 1, offset: 0.35 }, { transform: 'translateY(-20px) scale(.62)', opacity: 0 },
          ], { duration: T.partir, easing: 'ease-in', fill: 'forwards' });
        });
      }
    }
    const partiu = eventos.some((e) => e.tipo === 'partiu');
    const total = Math.max(T.sair, inicio + 40 * k, flores.length ? ultimo + (partiu ? 20 * k + T.partir : 30 * k) : 0);
    depois(total, () => {
      const especiais = eventos.filter((e) => e.tipo === 'destrancou' || e.tipo === 'revelou');
      fim();
      for (const e of especiais) if (viva) {
        const alvo = vansEl.get(e.van);
        alvo?.classList.add('surpresa');
        setTimeout(() => alvo?.classList.remove('surpresa'), 600);
        (e.tipo === 'revelou' ? app.som.revelar : app.som.destrancar)();
      }
    });
  }

  // Em segundo plano não se anima: conclui e mostra o resultado na volta.
  const aoMudarVisibilidade = (): void => { if (document.hidden) terminarJa?.(); };
  document.addEventListener('visibilitychange', aoMudarVisibilidade);

  // ---------------------------------------------------------------- ajudas

  function usar(r: A.Resposta, som: () => void): boolean {
    if (!r.ok) {
      app.avisar(r.falha === 'moedas' ? 'Faltam moedas para isso.' : 'Agora não dá para usar isso.', r.falha === 'moedas' ? 'moeda' : 'folha');
      return false;
    }
    ctx.aplicar(r.p);
    som();
    sincronizar();
    return true;
  }
  const desfazer = (): boolean => !animando && usar(A.desfazer(ctx.p(), modo), app.som.sair);

  function vagaExtra(): void {
    if (animando) return;
    const c = A.custo(modo, 'vagaExtra');
    if (ctx.p().moedas < c) return void usar({ ok: false, falha: 'moedas' }, () => {});
    app.perguntar('Abrir mais uma vaga?', 'Ela fica aberta até o fim desta fase, inclusive nas próximas tentativas.', [
      { rotulo: c ? `Abrir por ${c} moedas` : 'Abrir vaga', tipo: 'principal', acao: () => void usar(A.comprarVagaExtra(ctx.p(), modo), app.som.estacionar) },
      { rotulo: 'Agora não' },
    ]);
  }

  async function pedirDica(): Promise<void> {
    const x = partida();
    if (animando || procurando || !x) return;
    if (ctx.p().moedas < A.custo(modo, 'dica')) return void usar({ ok: false, falha: 'moedas' }, () => {});
    procurando = true;
    desenharAjudas(x);
    const r = await app.oficina.dica(x.fase, x.estado, x.solucao);
    procurando = false;
    if (!viva) return;
    const agora = partida();
    // Se ela jogou enquanto a busca corria, a resposta não vale mais. Nada foi cobrado.
    if (animando || agora?.estado !== x.estado) return void (agora && !animando && desenharAjudas(agora));
    if (r.tipo === 'solucao') {
      if (usar(A.pagarDica(ctx.p(), modo, r.jogadas[0]!), app.som.revelar)) {
        app.dizer(`Dica: ${nomeDaVan(partida()!, r.jogadas[0]!)}`);
        const e = vansEl.get(r.jogadas[0]!);
        if (e) lupa?.mostrar(e);
      }
      return;
    }
    desenharAjudas(agora);
    const voltas = voltasAteSaida(x.fase, x.historico, x.solucao);
    if (r.tipo === 'sem-solucao' || voltas) {
      const c = A.custo(modo, 'desfazer');
      const volte = voltas ? `Voltando ${voltas === 1 ? 'uma jogada' : `${voltas} jogadas`}, dá para vencer com certeza.` : 'Vale voltar uma ou mais jogadas.';
      app.perguntar(r.tipo === 'sem-solucao' ? 'Daqui não dá mais' : 'Não achei saída daqui', `${volte} A dica não foi cobrada.`, [
        ...(x.historico.length ? [{ rotulo: c ? `Desfazer por ${c} moedas` : 'Desfazer', tipo: 'principal', acao: () => void desfazer() }] : []),
        { rotulo: 'Continuar assim' },
      ]);
    } else app.avisar('Não achei uma dica segura agora. Nada foi cobrado.', 'dica');
  }

  function confirmarRecomeco(): void {
    const x = partida();
    if (animando || !x) return;
    const gasta = modo !== 'zen' && !x.repescagem;
    app.perguntar('Recomeçar a fase?', gasta ? `O pátio volta ao começo e você usa 1 das ${plural(x.tentativas, 'tentativa que resta', 'tentativas que restam')}.` : 'O pátio volta ao começo.', [
      { rotulo: 'Recomeçar', tipo: 'principal', acao: () => recomecar() },
      { rotulo: 'Continuar jogando' },
    ]);
  }
  function recomecar(): void {
    if (usar(A.reiniciar(ctx.p(), modo), app.som.papel) && partida()!.situacao === 'semTentativas') fimDeRodada();
  }

  function verFila(): void {
    const x = partida();
    if (!x || animando) return;
    app.som.botao();
    const vis = x.fase.visiveis ? x.fase.fila.slice(x.estado.pos, x.estado.pos + x.fase.visiveis) : x.fase.fila.slice(x.estado.pos);
    const total = x.fase.fila.length - x.estado.pos;
    app.abrirJanela(h('div', { class: 'cartao cartao-fila' },
      h('h2', null, 'Fila de flores'),
      h('p', null, vis.length < total ? `Nesta fase só dá para ver as próximas ${vis.length}. Faltam ${total} ao todo.` : `A primeira é a da esquerda, no alto. Faltam ${total}.`),
      h('div', { class: 'fila-inteira', tabindex: '0', role: 'img', 'aria-label': descreverFila(x) }, vis.map((c) => svg(florSvg(c)))),
      botao(app, 'Voltar ao pátio', () => app.fecharJanela(), { classe: 'principal' })), { titulo: 'Fila de flores' });
  }

  // ---------------------------------------------------------------- fim da rodada

  function fimDeRodada(): void {
    const x = partida();
    if (!x || !viva || app.temJanela) return;
    guia?.sair();
    if (x.situacao === 'vitoria') {
      if (modo === 'impossivel' || ehTrilha(modo)) app.adiantarModo(modo);
      mostrarVitoria(app, x, {
        continuar: () => {
          ctx.aplicar(A.encerrarVitoria(ctx.p(), modo));
          if (aoSair) return aoSair();
          if (modo === 'desafio') return app.ir('inicio');
          app.ir('jogo', { modo });
        },
        inicio: () => {
          ctx.aplicar(A.encerrarVitoria(ctx.p(), modo));
          if (aoSair) aoSair();
          else app.ir('inicio');
        },
        ensaio: ctx.ensaio,
      });
    } else if (x.situacao === 'derrota') derrota(x);
    else if (x.situacao === 'semTentativas') semTentativas(x);
  }

  function derrota(x: Partida): void {
    app.som.derrota();
    app.som.vibrar([30, 60, 30]);
    const p = ctx.p();
    const c = (q: keyof typeof ECONOMIA.custo): number => A.custo(modo, q);
    const ajudaVaga = A.vagaExtraAjuda(x);
    const gasta = modo !== 'zen' && !x.repescagem;
    const semTempo = x.relogio?.resta === 0;
    const cartao = h('div', { class: 'cartao cartao-derrota' },
      h('button', { type: 'button', class: 'espiar', onclick: () => {
        const e = cartao.parentElement!.classList.toggle('espiando');
        cartao.querySelector('.espiar')!.textContent = e ? 'Mostrar opções' : 'Olhar o pátio';
      } }, 'Olhar o pátio'),
      h('h2', { tabindex: '-1', 'data-foco': true }, semTempo ? 'O tempo acabou' : x.estado.motivo === 'presas' ? 'Ninguém consegue sair' : 'As vagas lotaram'),
      h('p', null, semTempo ? `Faltavam ${plural(x.estado.fora.filter((f) => !f).length, 'van sair', 'vans saírem')}. Dá para seguir daqui com mais um pouco de tempo.` : x.estado.motivo === 'presas'
        ? 'Só restaram vans trancadas ou presas, e a fila parou.'
        : `Falta uma van ${TINTAS[x.fase.fila[x.estado.pos]!]!.nome} na doca para receber a próxima flor.`),
      h('div', { class: 'coluna opcoes' },
        semTempo ? botao(app, `Mais ${TRILHAS.relampago.extra} segundos`, () => { if (p.moedas >= c('tempo')) app.fecharJanela(); usar(A.comprarTempo(ctx.p()), app.som.moeda); }, { classe: 'principal', icone: 'relogio', preco: c('tempo') }) :
        botao(app, 'Voltar uma jogada', () => { if (p.moedas >= c('desfazer')) app.fecharJanela(); desfazer(); }, { classe: 'principal', icone: 'desfazer', ...(c('desfazer') ? { preco: c('desfazer') } : {}) }),
        ajudaVaga ? botao(app, 'Abrir uma vaga', () => { if (p.moedas >= c('vagaExtra')) app.fecharJanela(); usar(A.comprarVagaExtra(ctx.p(), modo), app.som.estacionar); }, { classe: 'principal', icone: 'vaga', ...(c('vagaExtra') ? { preco: c('vagaExtra') } : {}) }) : null,
        botao(app, 'Recomeçar', () => { app.fecharJanela(); recomecar(); }, { icone: 'recomecar', preco: gasta ? `1 de ${x.tentativas}` : 'livre', nome: gasta ? `Recomeçar, usa 1 de ${plural(x.tentativas, 'tentativa', 'tentativas')}` : 'Recomeçar' })),
      modo === 'zen' ? null : h('p', { class: 'nota' }, 'Você tem ', preco(p.moedas)));
    app.abrirJanela(cartao, { titulo: 'Rodada encerrada', fechavel: false, classe: 'baixo' });
  }

  function semTentativas(x: Partida): void {
    if (modo === 'maratona') return fimDaCorrida(x);
    const p = ctx.p();
    const c = ECONOMIA.custo.tentativas;
    const comprar = botao(app, `Mais ${ECONOMIA.tentativas} tentativas`, () => {
      if (ctx.p().moedas < c) return void usar({ ok: false, falha: 'moedas' }, () => {});
      app.fecharJanela();
      usar(A.comprarTentativas(ctx.p(), modo), app.som.moeda);
    }, { classe: 'principal', icone: 'broto', preco: c });
    const outra = modo !== 'desafio' && modo !== 'zen'
      ? botao(app, modo === 'jornada' ? 'Receber outra fase' : 'Receber outro pátio', () => {
        const r = A.trocarFase(ctx.p(), modo);
        if (!r.ok) return;
        ctx.aplicar(r.p);
        app.ir('jogo', { modo });
      }, { icone: 'folha', nome: modo === 'jornada' ? 'Receber outra fase da mesma dificuldade' : 'Receber outro pátio do mesmo nível' })
      : botao(app, 'Continuar de graça', () => { app.fecharJanela(); usar(A.continuarDesafio(ctx.p()), app.som.papel); }, { icone: 'folha' });
    const nota = modo === 'jornada'
      ? p.sequencia > 0 ? `A outra fase tem a mesma dificuldade. Sua sequência de ${plural(p.sequencia, 'vitória', 'vitórias')} recomeça.` : 'A outra fase tem a mesma dificuldade.'
      : modo !== 'desafio' ? 'O outro pátio é do mesmo nível. Você não perde nada.' : `De graça, o prêmio do dia cai para ${ECONOMIA.ganho.desafio * ECONOMIA.ganho.desafioRepescagem} moedas.`;
    app.abrirJanela(h('div', { class: 'cartao cartao-derrota' },
      h('h2', { tabindex: '-1', 'data-foco': true }, 'Este pátio deu trabalho'),
      h('p', null, x.modo !== 'desafio' ? 'As tentativas acabaram. Dá para insistir nele ou pegar outro.' : 'As tentativas acabaram, mas o desafio continua aberto.'),
      h('div', { class: 'coluna opcoes' }, comprar, outra),
      h('p', { class: 'nota' }, nota),
      h('p', { class: 'nota' }, 'Você tem ', preco(p.moedas))), { titulo: 'Sem tentativas', fechavel: false, classe: 'baixo' });
  }

  function fimDaCorrida(x: Partida): void {
    const feitos = x.numero - 1;
    const recorde = ctx.p().estatisticas.recordeMaratona;
    app.abrirJanela(h('div', { class: 'cartao cartao-derrota' },
      h('h2', { tabindex: '-1', 'data-foco': true }, 'Fim da corrida'),
      h('p', null, feitos === 0 ? 'Desta vez o primeiro pátio segurou você.' : `Você venceu ${plural(feitos, 'pátio', 'pátios')} nesta corrida.`),
      h('p', { class: 'nota' }, feitos > 0 && feitos === recorde ? 'É o seu melhor resultado até agora.' : `Seu recorde é ${recorde}.`),
      h('div', { class: 'coluna opcoes' },
        botao(app, 'Começar outra corrida', () => {
          const r = A.novaCorrida(ctx.p());
          if (!r.ok) return;
          ctx.aplicar(r.p);
          app.ir('jogo', { modo });
        }, { classe: 'principal', icone: 'bandeira' }),
        botao(app, 'Voltar ao início', () => app.ir('inicio')))), { titulo: 'Fim da corrida', fechavel: false, classe: 'baixo' });
  }

  void preparar();
  return {
    el,
    sair() {
      viva = false;
      clearInterval(ponteiro);
      prazos.forEach(clearTimeout);
      observador.disconnect();
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);
      guia?.sair();
    },
  };
}
