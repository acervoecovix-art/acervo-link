const prefix = 'acervo-nuvem-shell-';
const name = prefix + 'f50368b92c5d';
const paths = ["index.html","manifest.webmanifest","app.css?v=014783a867d6","startup.js","logo.png","icon-192.png","icon-512.png","viewer.html","viewer.js","pdfworker.js","preview-model.css","device-gate.css","app.js?v=f50368b92c5d","fonts/FoxitDingbats.pfb","fonts/FoxitFixed.pfb","fonts/FoxitFixedBold.pfb","fonts/FoxitFixedBoldItalic.pfb","fonts/FoxitFixedItalic.pfb","fonts/FoxitSerif.pfb","fonts/FoxitSerifBold.pfb","fonts/FoxitSerifBoldItalic.pfb","fonts/FoxitSerifItalic.pfb","fonts/FoxitSymbol.pfb","fonts/LiberationSans-Bold.ttf","fonts/LiberationSans-BoldItalic.ttf","fonts/LiberationSans-Italic.ttf","fonts/LiberationSans-Regular.ttf"];
const scope = new URL(self.registration.scope);
const assets = new Set(paths.map(path => new URL(path, scope).href));
const index = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll(paths.map(path => new Request(new URL(path, scope), { cache:'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== name)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

// Com sinal ruim a página não pode ficar esperando a rede: depois de 3 s abre a guardada.
async function openPage(request) {
  // Sem isso o navegador pode reaproveitar por 10 minutos a página da versão anterior.
  const network = fetch(request.url, { cache:'no-cache', credentials:'same-origin' });
  const saved = async () => (await caches.open(name)).match(index);
  const first = await Promise.race([
    network.catch(() => null),
    new Promise(resolve => setTimeout(resolve, 3000, null)),
  ]);
  return first || (await saved()) || network;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate' && url.origin === scope.origin &&
    [scope.pathname, new URL(index).pathname].includes(url.pathname)) {
    event.respondWith(openPage(request));
    return;
  }
  if (assets.has(url.href)) {
    event.respondWith(caches.open(name).then(async cache => (await cache.match(request)) || fetch(request)));
  }
});
