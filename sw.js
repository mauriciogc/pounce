// Offline play. Network first, so a new version is picked up as soon as there is a connection; when there is none, the
// last copy saved here is served. Everything the game needs is saved on install, and anything else as it is fetched.
// Every fetch asks the server whether the file changed (cache: 'no-cache'): GitHub Pages lets the browser keep a file
// 10 minutes without asking, and modules could come back half new and half old. A network that does not answer in a
// few seconds (a Wi-Fi with no internet) gets the saved copy, and the answer still updates it when it comes.
// Add any new file the game loads to CORE.
const CACHE = 'pounce';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'css/game.css', 'css/lab.css',
  'js/game.js', 'js/cat.js', 'js/props.js', 'js/vivas.js', 'js/look.js', 'js/sound.js', 'js/bot.js', 'js/lab.js',
  'js/skin.js', 'js/cover.js', 'js/unlock.js', 'js/album.js', 'js/wardrobe.js', 'js/thumbs.js', 'js/nuevas.js', 'vendor/three.module.min.js', 'fonts/baloo2.woff2',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
const PATIENCE = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'no-cache' })))));
  self.skipWaiting();
});
// Drop the caches of the old versioned worker (jump-NN).
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const saved = () => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'));
  // (A page's own request cannot be copied with options: it goes by its address.)
  const ask = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache' }) : new Request(req, { cache: 'no-cache' });
  const net = fetch(ask).then(async res => {
    if (res.ok) { const c = await caches.open(CACHE); await c.put(req, res.clone()); }
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(new Promise(done => {
    const late = setTimeout(() => saved().then(hit => hit && done(hit)), PATIENCE);
    net.then(done, () => { clearTimeout(late); saved().then(done); });
  }));
});
