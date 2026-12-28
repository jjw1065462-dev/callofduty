// 받은 파일을 기기에 보관 (sw.js 등록). 주소에 ?nosw 를 붙이면 보관함을 비우고 끔
export async function keepFiles() {
  const q = new URLSearchParams(location.search), SW = navigator.serviceWorker; if (!SW) return;
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
  if (q.has('nosw')) { for (const r of await SW.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) if (k.startsWith('cf-')) await caches.delete(k); return; }
  if (local ? !q.has('sw') : location.protocol !== 'https:') return;   // 개발 · 시험 서버에서는 끔 (?sw 로 켬)
  await SW.register('sw.js', { updateViaCache: 'none' }); const reg = await SW.ready, root = new URL('./', location.href).href;
  const p = performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(root) && !u.includes('?')).map(u => decodeURIComponent(u.slice(root.length)));
  reg.active?.postMessage({ t: 'warm', p: [...new Set(p)] });
}
