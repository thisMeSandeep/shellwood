// The service worker: it keeps the whole game on the device, so it opens at once and works without a connection.
// The build writes the list of files into it. Each file is stored under its path and the hash of its content,
// so a new version downloads only what changed, and the old version stays complete until it is replaced.
const files = new Map(/* FILES */); // path -> hash
const later = /^sounds\/|^learn\/.*\.png$/; // big files that the game can wait for
const scope = new URL("./", self.location.href);
const keyOf = (path) => new URL(`${path}?v=${files.get(path)}`, scope).href;
const openCache = () => caches.open(`shellwood ${scope.pathname}`);

/** Downloads a file into the cache. "index.html" is asked for as "./", because some servers redirect it. */
async function keep(cache, path) {
  if (await cache.match(keyOf(path))) return;
  const response = await fetch(new URL(path.replace(/index\.html$/, ""), scope), { cache: "no-cache" });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  await cache.put(keyOf(path), response.redirected ? new Response(response.body, { headers: response.headers }) : response);
}

async function keepAll(paths) {
  const cache = await openCache(), waiting = [...paths];
  await Promise.all(Array.from({ length: 6 }, async () => { while (waiting.length) await keep(cache, waiting.pop()); }));
}

async function answer(event, path) {
  const cache = await openCache(), stored = await cache.match(keyOf(path));
  if (stored) return stored;
  const response = await fetch(event.request);
  if (response.status === 200 && !response.redirected) event.waitUntil(cache.put(keyOf(path), response.clone()));
  return response;
}

self.addEventListener("install", (event) => event.waitUntil(keepAll([...files.keys()].filter((path) => !later.test(path)))));

self.addEventListener("activate", (event) => event.waitUntil((async () => {
  const cache = await openCache(), current = new Set([...files.keys()].map(keyOf));
  for (const request of await cache.keys()) if (!current.has(request.url)) await cache.delete(request);
  await self.clients.claim();
})()));

self.addEventListener("message", (event) => {
  if (event.data === "update") self.skipWaiting();
  if (event.data === "keep sounds") event.waitUntil(keepAll([...files.keys()].filter((path) => path.startsWith("sounds/"))).catch(() => {})); // the next start tries again
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname) || event.request.headers.has("range")) return;
  let path = decodeURI(url.pathname.slice(scope.pathname.length));
  if (path === "" || path.endsWith("/")) path += "index.html";
  if (files.has(path)) event.respondWith(answer(event, path));
});
