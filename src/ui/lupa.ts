/**
 * Pátio gigante: aproximar, afastar e andar com o dedo, só quando ela pede. A rolagem é a do
 * próprio navegador, que só mantém na memória a parte visível.
 */
import { h } from './h';

/** Célula confortável para tocar, e a menor em que o dedo acerta a van sem ajuda. */
const PERTO = 38;
const MINIMO = 24;
const MAXIMO = 58;
const FOLGA = 20;
/** De longe, distância em pixels em que o toque ainda vale para a van mais próxima. */
const ALCANCE = 14;

export interface Lupa { medir(): void; mostrar(alvo: HTMLElement): void; alternar(): void }

export function criarLupa(area: HTMLElement, patio: HTMLElement, cols: number, lins: number, op: { calmo: boolean; aoMudar(perto: boolean): void }): Lupa {
  const rolo = h('div', { class: 'rolo' }, patio);
  area.prepend(rolo);
  let c = 0;
  /** Célula com que o pátio inteiro coube na última medida. */
  let ajuste = 0;
  const cheio = (): number => Math.min((rolo.clientWidth - FOLGA) / cols, (rolo.clientHeight - FOLGA) / lins, PERTO);

  /** Muda o tamanho mantendo no lugar o ponto da tela (x, y). */
  function ampliar(novo: number, x: number, y: number): void {
    const p = patio.getBoundingClientRect();
    const [px, py] = c ? [(x - p.left) / c, (y - p.top) / c] : [0, 0];
    c = Math.min(MAXIMO, Math.max(cheio(), novo));
    patio.style.setProperty('--c', `${c}px`);
    const q = patio.getBoundingClientRect();
    rolo.scrollLeft += q.left + px * c - x;
    rolo.scrollTop += q.top + py * c - y;
    rolo.classList.toggle('longe', c < MINIMO);
    op.aoMudar(c >= MINIMO);
  }
  const meio = (): [number, number] => { const r = rolo.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // De longe as vans são menores que o dedo: vale a mais próxima do toque. O zoom não muda sozinho.
  rolo.addEventListener('click', (e) => {
    if (c >= MINIMO || e.detail === 0 || (e.target as Element).closest('.van')) return;
    let perto: HTMLElement | null = null;
    let menor = ALCANCE;
    for (const v of patio.querySelectorAll<HTMLElement>('.van')) {
      const r = v.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (d < menor) [perto, menor] = [v, d];
    }
    perto?.click();
  });

  let pinca: { d: number; c: number } | null = null;
  const dedos = (e: TouchEvent): { d: number; x: number; y: number } => {
    const [a, b] = [e.touches[0]!, e.touches[1]!];
    return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
  };
  rolo.addEventListener('touchstart', (e) => { pinca = e.touches.length === 2 ? { d: Math.max(20, dedos(e).d), c } : null; }, { passive: true });
  rolo.addEventListener('touchmove', (e) => {
    if (!pinca || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    const m = dedos(e);
    ampliar((pinca.c * m.d) / pinca.d, m.x, m.y);
  }, { passive: false });
  rolo.addEventListener('touchend', () => { pinca = null; }, { passive: true });

  return {
    medir() {
      const inteiro = c <= ajuste + 0.5;
      ajuste = cheio();
      ampliar(inteiro ? 0 : c, ...meio());
    },
    /** Traz uma van para a parte visível, só se ela não estiver lá. */
    mostrar(alvo) {
      const r = rolo.getBoundingClientRect();
      const a = alvo.getBoundingClientRect();
      const falta = (ini: number, fim: number, de: number, ate: number): number => (ini < de + 12 ? ini - de - 40 : fim > ate - 12 ? fim - ate + 40 : 0);
      const [x, y] = [falta(a.left, a.right, r.left, r.right), falta(a.top, a.bottom, r.top, r.bottom)];
      if (x || y) rolo.scrollBy({ left: x, top: y, behavior: op.calmo ? 'auto' : 'smooth' });
    },
    /** Alterna entre ver tudo e chegar perto. */
    alternar() { ampliar(c < MINIMO ? PERTO : 0, ...meio()); },
  };
}
