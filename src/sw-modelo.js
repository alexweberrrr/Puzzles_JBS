/* Service worker do Puzzles JBS. As marcas __…__ são preenchidas no build. */
const CACHE = 'puzzles-jbs-__HASH__';
const ARQUIVOS = __ARQUIVOS__;

self.addEventListener('install', (e) => {
  // Tudo ou nada: se faltar um arquivo, a versão anterior continua valendo.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('puzzles-jbs-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'assumir') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const alvo = e.request.mode === 'navigate' ? './' : e.request;
    return (await c.match(alvo, { ignoreSearch: true, ignoreVary: true })) ?? fetch(e.request);
  }));
});
