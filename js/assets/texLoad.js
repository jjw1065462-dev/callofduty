// 사진 질감 읽기 (한 곳에서)
//   · 터치 기기는 미리 구워 둔 절반 크기 판(_s.jpg, tools/small_tex.py)을 받음 → 받는 양 · 푸는 시간 1/4
//   · 크롬 · 파이어폭스: 그림 푸는 일을 다른 스레드에 맡김 (ImageBitmap). <img> 를 그대로 올리면 그래픽 카드에 올리는 순간 화면이 멈춘 채로 풂
//     사파리는 ImageBitmap 의 방향 · 색 처리가 믿을 수 없어 예전처럼 <img> (three.js 의 GLTFLoader 와 같은 기준)
import * as THREE from 'three';
import { NO_SMALL } from './smallTex.js';

const UA = navigator.userAgent, FF = +(/Firefox\/([0-9]+)/.exec(UA) || [])[1] || 0;
export const BITMAP = typeof createImageBitmap === 'function' && !/^((?!chrome|android).)*safari/i.test(UA) && !(FF && FF < 98);
const M = THREE.DefaultLoadingManager;
const smallUrl = (u) => { const i = u.lastIndexOf('assets/'); return i < 0 || !u.endsWith('.jpg') || NO_SMALL.has(u.slice(i + 7, -4)) ? null : u.slice(0, -4) + '_s.jpg'; };

// 그림 파일을 직접 받는 곳에서: 절반 크기 판이 있으면 그 주소
export const texUrl = (u, small) => (small && smallUrl(u)) || u;
const img = (u) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('그림을 받지 못함: ' + u)); im.src = u; });
const LIVE = [];   // 아직 안 닫은 비트맵: { src: three 의 Source, url }
async function read(u, flipY) {
  if (!BITMAP) return img(u);
  const r = await fetch(u); if (!r.ok) throw new Error('그림을 받지 못함: ' + u);
  const bm = await createImageBitmap(await r.blob(), { imageOrientation: flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  bm._url = u; return bm;
}
// small: 절반 크기 판. flipY 는 여기서 정해야 함 (비트맵은 풀 때 방향이 정해짐)
export function loadTexture(url, { small = false, flipY = true, srgb = false, aniso = 1, onLoad = null, onError = null } = {}) {
  const t = new THREE.Texture(); t.flipY = flipY; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  const s = small ? smallUrl(url) : null; M.itemStart(url);
  t.userData.ready = (s ? read(s, flipY).catch(() => read(url, flipY)) : read(url, flipY)).then((im) => {
    t.image = im; t.needsUpdate = true; if (im._url) LIVE.push({ src: t.source, url: im._url });
    onLoad?.(t);
  }).catch((e) => { M.itemError(url); console.warn(e.message || e); onError?.(e); }).finally(() => M.itemEnd(url));
  return t;
}
export const loadTextureAsync = (url, o = {}) => new Promise((ok, no) => loadTexture(url, { ...o, onLoad: ok, onError: no }));
// 그래픽 카드에 올라간 비트맵은 닫아 메모리를 돌려줌. PC 는 그래픽이 끊겼다 살아나면 다시 올려야 하므로 같은 파일의 <img> 를 대신 넣어 둠 (풀지 않은 채로 있음)
export function releaseBitmaps(renderer, max = 6) {
  let n = 0;
  for (let i = LIVE.length - 1; i >= 0 && n < max; i--) {
    const { src, url } = LIVE[i], d = src.data;
    if (!d || !d.close || d._url !== url) { LIVE.splice(i, 1); continue; }   // 다른 곳에서 이미 비움
    if (renderer.properties.get(src).__version !== src.version) continue;
    LIVE.splice(i, 1); n++; const im = new Image(); im.onload = () => { if (src.data === d) { src.data = im; d.close(); } }; im.src = url;
  }
  return LIVE.length;
}
