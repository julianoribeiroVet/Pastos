// Deixa o app abrir sem internet. Ao publicar mudança, aumente VERSAO.
const VERSAO = 'mpastos-v1.1.9';
const ARQUIVOS = ['./', './index.html', './config.js', './engine.js', './sync.js', './app.js', './vendor/supabase.js', './manifest.webmanifest',
  './icons/logo-branca.png', './icons/qr-instalar.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './fontes/barlow-400.woff2', './fontes/barlow-500.woff2', './fontes/barlow-600.woff2', './fontes/barlow-700.woff2', './fontes/condensed-700.woff2'];
const baixa = () => caches.open(VERSAO).then(c => Promise.all(ARQUIVOS.map(a => c.match(a).then(r => r || c.add(new Request(a, { cache: 'reload' }))))));

self.addEventListener('install', e => e.waitUntil(baixa().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  // só apaga versões antigas DESTE app: outros apps usam o mesmo endereço
  .then(ks => Promise.all(ks.filter(k => k.startsWith('mpastos-') && k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Repõe o que faltar (uma atualização do Calendário IATF limpa os arquivos guardados de todos os apps)
self.addEventListener('message', e => { if (e.data === 'completa') e.waitUntil(baixa().catch(() => {})); });
// Tudo vem da mesma versão guardada; assim a tela nunca mistura arquivo novo com antigo
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/sw.js') || u.pathname.includes('/demo/')) return; // a demonstração tem o próprio
  e.respondWith(caches.open(VERSAO).then(c => c.match(e.request, { ignoreSearch: true })
    .then(r => r || (e.request.mode === 'navigate' ? c.match('./index.html') : null))).then(r => r || fetch(e.request)));
});
