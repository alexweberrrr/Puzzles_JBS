/** Backup em texto: `JBS1.` + dados comprimidos em base64 + conferência. */
import { hashTexto } from '../gerador/aleatorio';
import { lerProgresso, paraGuardar, type Progresso } from './progresso';

const paraBase64 = (b: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const deBase64 = (t: string): Uint8Array<ArrayBuffer> => {
  const s = atob(t.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

async function passar(b: Uint8Array<ArrayBuffer>, t: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t)).arrayBuffer());
}

export async function exportar(p: Progresso): Promise<string> {
  const cru = new TextEncoder().encode(JSON.stringify(paraGuardar(p)));
  // z = comprimido; t = texto puro, para navegadores antigos.
  const corpo = typeof CompressionStream === 'undefined'
    ? `t${paraBase64(cru)}`
    : `z${paraBase64(await passar(cru, new CompressionStream('gzip')))}`;
  return `JBS1.${corpo}.${hashTexto(corpo)}`;
}

export type Importacao = { ok: true; p: Progresso } | { ok: false; erro: 'formato' | 'incompleto' | 'dados' };

export async function importar(texto: string): Promise<Importacao> {
  const t = texto.replace(/\s+/g, '');
  const m = /^JBS1\.([zt][\w-]+)\.(\w+)$/.exec(t);
  if (!m) return { ok: false, erro: t.startsWith('JBS1.') ? 'incompleto' : 'formato' };
  const [, corpo, soma] = m as unknown as [string, string, string];
  if (hashTexto(corpo) !== soma) return { ok: false, erro: 'incompleto' };
  try {
    let b = deBase64(corpo.slice(1));
    if (corpo[0] === 'z') b = await passar(b, new DecompressionStream('gzip'));
    const p = lerProgresso(JSON.parse(new TextDecoder().decode(b)));
    return p ? { ok: true, p } : { ok: false, erro: 'dados' };
  } catch {
    return { ok: false, erro: 'dados' };
  }
}
