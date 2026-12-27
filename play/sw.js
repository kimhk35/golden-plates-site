// 인터넷 없이 하기(서비스 워커): 한 번 받은 것은 기기에 남겨 두고, 인터넷이 끊기면 남겨 둔 것으로 연다.
// 코드·글(html·js·css·json)은 인터넷이 되면 늘 새로 받고(바뀐 내용이 바로 오게), 안 되면 남겨 둔 것을 쓴다.
// 그림·소리·영상은 남겨 둔 것을 먼저 쓰고, 인터넷이 되면 뒤에서 조용히 새것으로 바꿔 둔다.
// 소리·영상의 "일부만 주세요"(Range) 요청은 저장본에서 요청한 구간만 보내고, 없으면 그대로 인터넷으로 보낸다.
const CODE = 'gp-code-v1';
const MEDIA = 'gp-media-v1';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CODE).then((c) => c.addAll(['./', 'index.html'])).catch(() => {}));
});
// Refresh only previously downloaded films. Range requests would otherwise keep the old film offline.
async function refreshFilms() {
  const media = await caches.open(MEDIA);
  for (const film of ['intro-ko', 'intro-en', 'epilogue-ko', 'epilogue-en', 'epilogue-score']) {
    const url = new URL('video/' + film + '.mp4', self.registration.scope).href;
    const cached = await media.match(url);
    if (!cached) continue;
    try {
      const next = await fetch(url, { cache: 'no-cache' });
      if (next.status === 200 && next.headers.get('content-type')?.startsWith('video/mp4')) {
        await media.put(url, next);
      }
    } catch { /* Keep the existing offline copy. */ }
  }
}
self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
  e.waitUntil(refreshFilms());
});

const isMedia = (url) => /\/(img|audio|video)\//.test(url.pathname);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(isMedia(url) ? media(req, url) : code(req));
});

async function code(req) {
  const c = await caches.open(CODE);
  try {
    const res = await fetch(req);
    if (res.ok) c.put(req, res.clone());
    return res;
  } catch {
    return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' && (await c.match('index.html'))) || Response.error();
  }
}

async function media(req, url) {
  const c = await caches.open(MEDIA);
  const key = url.origin + url.pathname;
  // Explicit recovery bypasses the stale copy and any cached partial response.
  const full = url.searchParams.get('full') === '1';
  const hit = full ? null : await c.match(key);
  if (hit && hit.status === 200) {
    const range = req.headers.get('range');
    if (range && url.pathname.endsWith('.mp4')) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!m || (!m[1] && !m[2])) return fetch(req);
      const blob = await hit.blob();
      const n = blob.size;
      const start = m[1] ? Number(m[1]) : Math.max(n - Number(m[2]),0);
      const end = m[1] && m[2] ? Math.min(n - 1,Number(m[2])) : n - 1;
      if (start > end || start >= n) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
      return new Response(blob.slice(start,end+1,'video/mp4'),{status:206,headers:{
        'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(end-start+1),
        'Content-Range':'bytes '+start+'-'+end+'/'+n
      }});
    }
    if (!range) fetch(key).then((res) => res.status === 200 && c.put(key, res)).catch(() => {});
    return hit;
  }
  if (req.headers.has('range')) return fetch(req);
  const res = await fetch(req);
  if (res.status === 200 && (!url.pathname.endsWith('.mp4') || res.headers.get('content-type')?.startsWith('video/mp4'))) c.put(key, res.clone()).catch(()=>{});
  return res;
}
