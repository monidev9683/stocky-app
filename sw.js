// Réseau d'abord, copie locale si on est hors ligne.
const CACHE = 'stocky-28', FICHIERS = ['./', 'index.html', 'style.css', 'app.js', 'parser.js', 'pdf.js', 'ticket.js', 'base.js', 'repas.js', 'extras.js', 'icones.js', 'icon.svg', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'icone-pleine-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('stocky-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
