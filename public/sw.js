/* Chỉ cache vỏ ứng dụng. Không đụng tới API, catalog NAS, luồng phim hay miền khác. */
const CACHE = 'home-theater-shell-v1';
const ROOT = new URL('./', self.location).href;
const INDEX = `${ROOT}index.html`;
const SHELL = [INDEX, `${ROOT}manifest.webmanifest`, `${ROOT}icon.svg`];
const ASSETS = `${ROOT}assets/`;
const MAX_ENTRIES = 30;

async function precache() {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL);
  // Lấy tên tệp JS/CSS có mã băm từ index.html để mở được khi mất mạng ngay lần sau.
  const html = await (await cache.match(INDEX)).text();
  const files = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => ROOT + m[1]);
  await cache.addAll(files);
}

async function put(key, response) {
  const cache = await caches.open(CACHE);
  await cache.put(key, response);
  // Bỏ tệp cũ nhất của các bản build trước, giữ lại vỏ cố định.
  const old = (await cache.keys()).filter((r) => r.url.startsWith(ASSETS));
  await Promise.all(old.slice(0, Math.max(0, old.length - MAX_ENTRIES)).map((r) => cache.delete(r)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  const clean = caches
    .keys()
    .then((keys) => keys.filter((k) => k.startsWith('home-theater-') && k !== CACHE))
    .then((keys) => Promise.all(keys.map((k) => caches.delete(k))));
  event.waitUntil(clean.then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = request.url.split(/[?#]/)[0];

  if (request.mode === 'navigate') {
    if (url !== ROOT && url !== INDEX) return;
    // Mạng trước để nhận bản mới; mất mạng thì dùng bản đã lưu.
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) event.waitUntil(put(INDEX, res.clone()));
          return res;
        })
        .catch(async () => (await caches.match(INDEX, { ignoreVary: true })) ?? Response.error()),
    );
    return;
  }

  if (!url.startsWith(ASSETS) && !SHELL.includes(url)) return;
  event.respondWith(
    caches.match(request, { ignoreVary: true }).then(async (hit) => {
      if (hit) return hit;
      const res = await fetch(request);
      if (res.ok) event.waitUntil(put(request, res.clone()));
      return res;
    }),
  );
});
