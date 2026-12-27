// Läuft im Hintergrund neben der Seite (Service Worker) und hält eine Kopie des Spiels bereit,
// damit es auch ohne Netz startet. Er sieht weder den Spielstand noch das laufende Spiel.
declare const self: ServiceWorkerGlobalScope;
// Beides trägt vite.config.js nach dem Bauen ein.
declare const __FILES__: string[];
declare const __VERSION__: string;

// Alle Seiten unter hanni1337.github.io teilen sich denselben Speicher. Der Vorsatz trennt dieses Spiel von den anderen.
const PREFIX = 'zombie-wars-';
const CACHE = PREFIX + __VERSION__;
const PATIENCE = 3000; // ms, so lange darf das Netz beim Start brauchen

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // no-cache: beim Server nachfragen, sonst landet womöglich eine alte Seite im neuen Vorrat.
    await cache.addAll(__FILES__.map(file => new Request(file, { cache: 'no-cache' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys())
      if (name.startsWith(PREFIX) && name !== CACHE)
        await caches.delete(name);
    await self.clients.claim();
  })());
});

// Die Seite selbst kommt zuerst aus dem Netz, dann ist nach einem Update sofort der neue Stand da.
async function page(request: Request): Promise<Response> {
  // Die Frist gilt nur bis zur ersten Antwort, danach darf die Seite in Ruhe fertig laden.
  const slow = new AbortController(), timer = setTimeout(() => slow.abort(), PATIENCE);
  try {
    const fresh = await fetch(request.url, { cache: 'no-cache', signal: slow.signal });
    if (fresh.ok)
      return fresh;
  }
  catch { /* kein Netz oder zu langsam */ }
  finally {
    clearTimeout(timer);
  }
  const cache = await caches.open(CACHE);
  return await cache.match('./') ?? fetch(request);
}

// Alles andere trägt seine Version im Dateinamen und darf direkt aus dem Vorrat kommen.
async function file(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  return await cache.match(request) ?? fetch(request);
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope))
    return;
  event.respondWith(request.mode === 'navigate' ? page(request) : file(request));
});
