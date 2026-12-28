// 받은 파일을 기기에 보관해 두 번째부터 바로 여는 장치 (서비스 워커)
//   · 어느 파일이 최신인지는 sw-manifest.json(파일마다 내용 지문)으로 판단. 페이지를 열 때마다 이 목록을 새로 받음
//   · 보관함의 열쇠 = 주소 + 지문. 받은 내용의 지문이 목록과 다르면 보관하지 않고 그대로 넘김 → 예전 판이 섞여 나올 수 없음
//   · 목록에 "off": true 를 넣어 배포하면 모든 기기에서 스스로 지워짐
const ROOT = new URL('./', self.location).href, FILES = 'cf-files-1', META = 'cf-meta-1', MAN = ROOT + 'sw-manifest.json';
let man = null;   // Promise<{ v, f: { 경로: 지문 } } | null>
const flying = new Map();

const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
async function kept() { const r = await (await caches.open(META)).match(MAN); return r ? r.json() : null; }
async function fresh() {
  try {
    const r = await timeout(fetch(MAN, { cache: 'no-cache' }), 5000); if (!r.ok) throw new Error(r.status);
    const t = await r.text(), m = JSON.parse(t); if (m.off) { await wipe(); return null; }
    await (await caches.open(META)).put(MAN, new Response(t, { headers: { 'content-type': 'application/json' } })); return m;
  } catch (e) { return kept(); }
}
async function wipe() { for (const k of await caches.keys()) if (k.startsWith('cf-')) await caches.delete(k); await self.registration.unregister(); }
const list = () => man ||= kept().then(m => m || fresh());

const hex = (b) => Array.from(new Uint8Array(b, 0, 6), x => x.toString(16).padStart(2, '0')).join('');
async function good(r, h) {
  if (!r.ok || r.status !== 200) return null;
  const b = await r.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', b)) !== h) return null;
  const H = new Headers(); for (const k of ['content-type', 'last-modified']) if (r.headers.get(k)) H.set(k, r.headers.get(k)); return { b, H };
}
// 지문이 맞는 내용을 받을 때까지: 브라우저 보관본 → 서버에서 새로 → 중간 서버(CDN)도 건너뛰고
async function pull(url, h) {
  for (const f of [() => fetch(url, { cache: 'force-cache' }), () => fetch(url, { cache: 'reload' }), () => fetch(url + '?h=' + h, { cache: 'no-store' })]) { const g = await good(await f(), h); if (g) return g; }
  return null;
}
async function file(req, path) {
  const m = await list().catch(() => null), h = m?.f?.[path]; if (!h) return fetch(req);
  const key = ROOT + path + '?h=' + h;
  try {
    const c = await caches.open(FILES), hit = await c.match(key); if (hit) return hit;
    let p = flying.get(key);
    if (!p) { p = pull(ROOT + path, h).then(async (g) => { if (g) await c.put(key, new Response(g.b.slice(0), { headers: g.H })).catch(() => {}); return g; }).finally(() => flying.delete(key)); flying.set(key, p); }
    const g = await p; if (g) return new Response(g.b.slice(0), { headers: g.H });
  } catch (e) { /* 보관함을 못 쓰면 그냥 받음 */ }
  return fetch(req);
}
async function page(req) {
  man = fresh(); const u = new URL(req.url), key = u.origin + u.pathname; u.hash = '';
  try { const r = await fetch(u.href, { cache: 'no-cache' }); if (r.redirected) return fetch(req); if (r.ok) (await caches.open(META)).put(key, r.clone()).catch(() => {}); return r; }
  catch (e) { const r = await (await caches.open(META)).match(key); if (r) return r; throw e; }
}
async function sweep() {   // 지문이 바뀐 옛 파일 지우기
  const m = await list(); if (!m) return; const c = await caches.open(FILES);
  for (const q of await c.keys()) { const u = new URL(q.url), p = decodeURIComponent(u.href.slice(ROOT.length).split('?')[0]); if (m.f[p] !== u.searchParams.get('h')) await c.delete(q); }
}
async function warm(paths) {   // 첫 방문에 이미 받은 파일을 보관함으로 옮김. 브라우저가 갖고 있는 것만 (서버에서 다시 받지 않음 — 빠진 것은 다음 방문 때 지나가면서 보관)
  const m = await list(); if (!m) return; const c = await caches.open(FILES), L = paths.filter(p => m.f[p]);
  await Promise.all([0, 1, 2].map(async () => { while (L.length) { const p = L.pop(), h = m.f[p], key = ROOT + p + '?h=' + h; try { if (await c.match(key)) continue; const g = await good(await fetch(ROOT + p, { cache: 'only-if-cached', mode: 'same-origin' }), h); if (g) await c.put(key, new Response(g.b, { headers: g.H })); } catch (e) { /* 없으면 넘어감 */ } } }));
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('cf-') && k !== FILES && k !== META) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', (e) => { if (e.data?.t === 'warm') e.waitUntil(warm(e.data.p).then(sweep)); else if (e.data?.t === 'wipe') e.waitUntil(wipe()); });
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(ROOT) || q.headers.has('range')) return;
  if (q.mode === 'navigate') return e.respondWith(page(q));
  const s = q.url.slice(ROOT.length).split('#')[0]; if (s.includes('?') || s === 'sw-manifest.json' || s === 'sw.js') return;
  e.respondWith(file(q, decodeURIComponent(s)));
});
