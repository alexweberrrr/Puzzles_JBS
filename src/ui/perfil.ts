/** O perfil em uso fica fora do progresso, para o teste nunca tocar no real. */
import type { Perfil } from '../dados/cofre';

let naMemoria: Perfil = 'real';
export function perfilAtual(): Perfil {
  try { return sessionStorage.getItem('jbs:perfil') === 'teste' ? 'teste' : 'real'; } catch { return naMemoria; }
}
export function trocarPerfil(p: Perfil): void {
  naMemoria = p;
  try { sessionStorage.setItem('jbs:perfil', p); } catch { /* vale só nesta sessão */ }
  window.dispatchEvent(new CustomEvent('jbs-perfil'));
}
