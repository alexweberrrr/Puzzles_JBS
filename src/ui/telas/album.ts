import { BILHETES } from '../../conteudo/bilhetes';
import { FASES_POR_BILHETE } from '../../config/balanceamento';
import { abrirBilhete, bilhetesGanhos } from '../../economia/acoes';
import { botao, cabecalho, type App, type Tela } from '../app';
import { florSvg } from '../arte/flores';
import { ICONES } from '../arte/icones';
import { h, plural, svg } from '../h';

const carta = (i: number): HTMLElement => {
  const b = BILHETES[i]!;
  return h('div', { class: 'papel-carta' }, h('h3', null, b.titulo), ...b.texto.split('\n').map((t) => h('p', null, t)));
};

/** Abre o próximo bilhete com o envelope animado. */
export function abrirEnvelope(app: App, depois?: () => void): void {
  const p = app.p();
  const i = p.bilhetesAbertos;
  const r = abrirBilhete(p);
  if (!r.ok || !BILHETES[i]) return;
  while (app.temJanela) app.fecharJanela();
  const envelope = h('div', { class: 'envelope' },
    h('div', { class: 'env-fundo' }), carta(i), h('div', { class: 'env-frente' }), h('div', { class: 'env-aba' }), h('div', { class: 'env-selo', html: florSvg(i % 8) }));
  const abrir = h('button', { type: 'button', class: 'env-toque', 'aria-label': 'Abrir envelope' });
  const fechar = botao(app, 'Guardar no álbum', () => app.fecharJanela(), { classe: 'principal' });
  fechar.hidden = true;
  const dica = h('p', { class: 'env-dica' }, 'Toque para abrir');
  const area = h('div', { class: 'env-area' }, h('p', { class: 'env-titulo' }, `Bilhete ${i + 1}`), h('div', { class: 'env-caixa' }, envelope, abrir), dica, fechar);
  abrir.addEventListener('click', () => {
    // Só conta como aberto quando ela realmente abre.
    const q = abrirBilhete(app.p());
    if (!q.ok) return;
    app.aplicar(q.p);
    app.som.acordar();
    app.som.papel();
    app.som.vibrar(15);
    abrir.remove();
    dica.remove();
    envelope.classList.add('aberto');
    app.dizer(`${BILHETES[i]!.titulo}. ${BILHETES[i]!.texto}`);
    setTimeout(() => { fechar.hidden = false; fechar.focus({ preventScroll: true }); }, app.calmo ? 50 : 900);
  });
  app.abrirJanela(area, { titulo: `Bilhete ${i + 1}`, classe: 'noite', fechavel: true, ...(depois ? { aoFechar: depois } : {}) });
}

export function telaAlbum(app: App): Tela {
  const lista = h('div', { class: 'album' });
  const el = h('section', { class: 'tela rolavel' }, cabecalho(app, 'Bilhetes'), lista);
  const montar = (): void => {
    const p = app.p();
    const ganhos = bilhetesGanhos(p);
    const falta = FASES_POR_BILHETE - ((p.fase - 1) % FASES_POR_BILHETE);
    lista.replaceChildren(
      h('p', { class: 'intro' }, ganhos >= BILHETES.length
        ? 'Todos os bilhetes já chegaram. Agora, a cada 5 fases, o jardim ganha uma flor rara.'
        : `O próximo chega em ${plural(falta, 'fase', 'fases')}.`),
      ...BILHETES.map((b, i) => {
        if (i < p.bilhetesAbertos) {
          return h('button', { type: 'button', class: 'bilhete lido', onclick: () => {
            app.som.papel();
            app.abrirJanela(h('div', { class: 'env-area' }, carta(i), botao(app, 'Fechar', () => app.fecharJanela(), { classe: 'principal' })), { titulo: b.titulo, classe: 'noite' });
          } }, svg(florSvg(i % 8)), h('span', null, b.titulo));
        }
        if (i < ganhos) {
          return i === p.bilhetesAbertos
            ? h('button', { type: 'button', class: 'bilhete novo', onclick: () => abrirEnvelope(app, montar) }, svg(ICONES.carta), h('span', null, 'Abrir'))
            : h('div', { class: 'bilhete novo espera' }, svg(ICONES.carta), h('span', null, 'Na fila'));
        }
        return h('div', { class: 'bilhete fechado', 'aria-label': `Bilhete ${i + 1}, chega na fase ${(i + 1) * FASES_POR_BILHETE}` }, svg(ICONES.carta), h('span', null, `Fase ${(i + 1) * FASES_POR_BILHETE}`));
      }));
  };
  montar();
  return { el };
}
