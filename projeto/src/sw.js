const CACHE = 'boltmaker-__VERSAO__';
const FILES = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'modelos.webp', 'paginas.webp', ...['almox', 'rustico', 'usinagem', 'montadora', 'obra', 'projeto', 'reuniao', 'ferramentas', 'parafusos'].map(a => `amb-${a}.webp`), 'icon-192.png', 'icon-512.png', 'icon-mask.png', 'barlow-latin-500-normal.woff2', 'barlow-latin-600-normal.woff2', 'barlow-latin-700-normal.woff2', 'barlow-500.ttf', 'barlow-600.ttf', 'barlow-700.ttf'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('boltmaker-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'atualizar') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/versao.json')) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
