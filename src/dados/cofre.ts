/**
 * Salvamento: duas cópias alternadas em IndexedDB e um espelho imediato em
 * localStorage. O espelho é síncrono, então nem fechar o app no mesmo
 * instante do toque perde a jogada. Vale sempre a cópia válida mais nova.
 */
import { embalar, maisRecente } from './envelope';
import type { Progresso } from './progresso';

export type Perfil = 'real' | 'teste';
export type Aviso = 'sem-espaco' | 'sem-armazenamento';

const BANCO = 'puzzles-jbs';
const LOJA = 'copias';

function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((ok, falhou) => {
    if (typeof indexedDB === 'undefined') return falhou(new Error('IndexedDB indisponível'));
    const r = indexedDB.open(BANCO, 1);
    const prazo = setTimeout(() => falhou(new Error('IndexedDB não respondeu')), 4000);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA);
    r.onsuccess = () => {
      clearTimeout(prazo);
      r.result.onversionchange = () => r.result.close();
      ok(r.result);
    };
    r.onerror = () => {
      clearTimeout(prazo);
      falhou(r.error);
    };
  });
}

const pedir = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, falhou) => {
  r.onsuccess = () => ok(r.result);
  r.onerror = () => falhou(r.error);
});

export class Cofre {
  private ordem = 0;
  private db: IDBDatabase | null = null;
  private pendente: Progresso | null = null;
  private gravando: Promise<void> | null = null;
  private espelhoOk = true;
  private perfil: Perfil;
  /** Outra aba assumiu o jogo: esta não grava mais nada. */
  parado = false;
  aoAvisar: (a: Aviso) => void = () => {};

  constructor(perfil: Perfil) {
    this.perfil = perfil;
  }

  private chave = (c: string): string => `${this.perfil}:${c}`;

  private lerEspelho(): unknown {
    try {
      return JSON.parse(localStorage.getItem(`jbs:${this.perfil}`) ?? 'null');
    } catch {
      return null;
    }
  }

  async carregar(): Promise<Progresso | null> {
    const copias: unknown[] = [this.lerEspelho()];
    try {
      this.db = await abrirBanco();
      const loja = this.db.transaction(LOJA).objectStore(LOJA);
      copias.push(...(await Promise.all([pedir(loja.get(this.chave('a'))), pedir(loja.get(this.chave('b')))])));
    } catch {
      this.db = null;
    }
    const m = maisRecente(copias);
    // Mesmo ilegíveis, cópias antigas nunca têm a ordem reaproveitada.
    this.ordem = Math.max(0, ...copias.map((c) => (typeof (c as { ordem?: number } | null)?.ordem === 'number' ? (c as { ordem: number }).ordem : 0)));
    // Se o espelho não era a cópia boa, refaz todas a partir dela.
    if (m && maisRecente([copias[0]])?.ordem !== m.ordem) this.salvar(m.p);
    return m?.p ?? null;
  }

  /** Grava já no espelho e agenda o IndexedDB. Chamadas seguidas gravam só a mais nova. */
  salvar(p: Progresso): void {
    if (this.parado) return;
    this.ordem++;
    try {
      localStorage.setItem(`jbs:${this.perfil}`, JSON.stringify(embalar(p, this.ordem)));
      this.espelhoOk = true;
    } catch {
      this.espelhoOk = false;
      // Um espelho velho não atrapalha (a ordem decide), mas ocupa o espaço que falta.
      try { localStorage.removeItem(`jbs:${this.perfil}`); } catch { /* sem localStorage */ }
    }
    this.pendente = p;
    this.gravando ??= this.gravar();
  }

  private async gravar(): Promise<void> {
    while (this.pendente) {
      const p = this.pendente;
      const ordem = this.ordem;
      this.pendente = null;
      try {
        // O navegador pode fechar o banco em segundo plano: reabre uma vez.
        for (let t = 0; ; t++) {
          try {
            this.db ??= await abrirBanco();
            const tx = this.db.transaction(LOJA, 'readwrite');
            const fim = new Promise<void>((ok, falhou) => {
              tx.oncomplete = () => ok();
              tx.onabort = tx.onerror = () => falhou(tx.error);
            });
            tx.objectStore(LOJA).put(embalar(p, ordem), this.chave(ordem % 2 ? 'a' : 'b'));
            await fim;
            break;
          } catch (e) {
            this.db = null;
            if (t > 0 || (e as DOMException | null)?.name === 'QuotaExceededError') throw e;
          }
        }
      } catch (e) {
        if (!this.espelhoOk) this.aoAvisar((e as DOMException | null)?.name === 'QuotaExceededError' ? 'sem-espaco' : 'sem-armazenamento');
      }
    }
    this.gravando = null;
  }

  /** Espera tudo que foi pedido chegar ao disco. */
  async terminar(): Promise<void> {
    while (this.gravando) await this.gravando;
  }

  /** Usado nos testes de recuperação. */
  async apagar(): Promise<void> {
    await this.terminar();
    try { localStorage.removeItem(`jbs:${this.perfil}`); } catch { /* sem localStorage */ }
    try {
      this.db ??= await abrirBanco();
      const tx = this.db.transaction(LOJA, 'readwrite');
      tx.objectStore(LOJA).delete(this.chave('a'));
      tx.objectStore(LOJA).delete(this.chave('b'));
      await new Promise((r) => { tx.oncomplete = tx.onerror = r; });
    } catch { /* nada a apagar */ }
  }
}


/** Pede ao navegador para não limpar os dados sozinho. */
export async function pedirPersistencia(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
