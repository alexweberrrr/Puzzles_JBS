/** Criação de elementos sem framework. Texto sempre entra como texto; SVG próprio, por `svg()`. */
type Filho = Node | string | number | null | undefined | false;
type Props = { class?: string; html?: string; [k: string]: unknown };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...filhos: (Filho | Filho[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v as string;
    else if (k === 'html') el.innerHTML = v as string;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) el.append(typeof f === 'number' ? String(f) : f);
  return el;
}

/** Só para desenhos do próprio jogo. */
export function svg(codigo: string, classe = ''): HTMLElement {
  return h('span', { class: `svg ${classe}`, html: codigo, 'aria-hidden': 'true' });
}

export const pausa = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
export const plural = (n: number, um: string, varios: string): string => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
