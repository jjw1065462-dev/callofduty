// 1인칭 팔 모델: 실사 전술 장갑 + 전투복 소매 (gloveData.js, 질감 assets/arms) + 걷은 소매 아래 맨 팔뚝(뼈 돌기·근육·핏줄)
// 손가락 3마디 + 엄지 관절 + 손목 관절 → 포즈(열린 손, 주먹, 집기, 포인트, 엄지, 흔들기, 총 파지)를 섞어서 애니메이션 가능.
//
// 손 로컬 좌표: 손바닥이 -y, 손가락이 -z, 손목이 +z, 손등이 +y. side=1 오른손(엄지가 -x), -1 왼손.
import * as THREE from 'three';
import { GLOVE, GLOVE_BIN, GLOVE_COL } from './gloveData.js';
import { GRIPS } from './gripPoses.js';

const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// 손가락 관절 위치 (장갑 모델에서 잰 값, 오른손 기준) → [3마디 길이], 반지름, 쉬는 자세의 벌림·굽힘(rad)
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const restChain = (P) => {
  const yaw = Math.atan2(P[0][0] - P[3][0], P[0][2] - P[3][2]), c = [];
  for (let k = 0; k < 3; k++) { const d = P[k + 1].map((v, i) => v - P[k][i]); c.push(Math.atan2(-d[1], Math.hypot(d[0], d[2]))); }
  return { yaw, curl: [c[0], c[1] - c[0], c[2] - c[1]] };
};
export const FINGERS = GLOVE.fingers.map((P, i) => ({ P, lens: [0, 1, 2].map(k => dist(P[k], P[k + 1])), r: [0.0112, 0.0118, 0.0112, 0.0105][i], ...restChain(P) }));   // 검지 · 중지 · 약지 · 새끼
const THUMB = GLOVE.thumb, TLEN = [0, 1, 2].map(k => dist(THUMB[k], THUMB[k + 1])), TROLL = 45;
export const FBASE = -FINGERS[1].P[0][2], FAXIS_Y = FINGERS[1].P[0][1];   // 손가락 뿌리(중지) 위치

// 포즈: curl[손가락][마디] (도), spread (손가락 사이 벌림, 도), thumb [벌림, 굽힘(손바닥 쪽), 마디 굽힘, (끝마디만 따로)], yaw (선택) 손가락별 좌우 (도)
export const HAND_POSES = {
  relaxed:  { curl: [[16, 22, 12], [20, 26, 14], [24, 28, 16], [28, 30, 18]], spread: 2, thumb: [32, 14, 12] },
  open:     { curl: [[3, 4, 2], [2, 3, 2], [3, 4, 2], [5, 5, 3]], spread: 6, thumb: [40, -2, 6] },
  fist:     { curl: [[86, 100, 62], [88, 102, 64], [90, 102, 64], [92, 100, 62]], spread: 0, thumb: [10, 46, 42] },
  grab:     { curl: [[36, 48, 34], [32, 46, 32], [36, 50, 34], [42, 52, 36]], spread: 3, thumb: [40, 32, 18] },
  point:    { curl: [[0, 3, 1], [88, 102, 64], [90, 102, 64], [92, 100, 62]], spread: 1, thumb: [10, 44, 36] },
  thumbsUp: { curl: [[84, 98, 60], [88, 102, 64], [90, 102, 64], [92, 100, 62]], spread: 0, thumb: [62, -30, -4] },
  wave:     { curl: [[1, 2, 1], [0, 1, 1], [1, 2, 1], [3, 3, 2]], spread: 11, thumb: [52, -6, 2] },
};
// 반지름 rho 원통을 따라 감기는 3마디 굽힘 (도)
export const wrapCurl = (lens, rho) => {
  const a = lens.map(l => 2 * Math.asin(Math.min(1, l / (2 * rho))));
  return [a[0] / 2, (a[0] + a[1]) / 2, (a[1] + a[2]) / 2].map(x => x / DEG);
};
// 원통(반지름 R)을 쥔 포즈. over: 덮어쓸 값 { curl:[손가락별 or null], thumb, spread }
export function gripPose(R, over = {}) {
  const curl = FINGERS.map((f, i) => (over.curl && over.curl[i]) || wrapCurl(f.lens, R + f.r * 1.1 + 0.0015));
  return { curl, spread: (over.spread ?? 1) + 1.5, thumb: over.thumb || [20, 40, 20] };   // +1.5°: 손가락 사이가 아주 살짝 떨어지게
}
const NOYAW = [0, 0, 0, 0], tip3 = (t) => t[3] ?? t[2] * 1.1;
export function lerpPose(a, b, t) {
  const l = (x, y) => x + (y - x) * t, ya = a.yaw || NOYAW, yb = b.yaw || NOYAW;
  return { curl: a.curl.map((f, i) => f.map((c, k) => l(c, b.curl[i][k]))), spread: l(a.spread, b.spread), yaw: ya.map((y, i) => l(y, yb[i])), thumb: [0, 1, 2].map(k => l(a.thumb[k], b.thumb[k])).concat(l(tip3(a.thumb), tip3(b.thumb))) };
}

// ── 장갑 · 소매 모델 풀기 (양손이 같은 도형을 나눠 씀) ──
const GEO = {};
function gloveGeometry(side) {
  if (GEO[side]) return GEO[side];
  const b = Uint8Array.from(atob(GLOVE_BIN), c => c.charCodeAt(0)).buffer, n = GLOVE.nv, m = GLOVE.nf;
  let o = 0; const take = (T, c) => { const a = new T(b, o, c); o += a.byteLength; return a; };
  const q = take(Uint16Array, n * 3), uq = take(Uint16Array, n * 2), f = take(Uint16Array, m * 3), nq = take(Int8Array, n * 3), si = take(Uint8Array, n * 4), sw = take(Uint8Array, n * 4);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new Uint16Array(m * 3);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { const s = k === 0 ? side : 1; pos[i * 3 + k] = s * (GLOVE.lo[k] + q[i * 3 + k] / 65535 * (GLOVE.hi[k] - GLOVE.lo[k])); nor[i * 3 + k] = s * nq[i * 3 + k] / 127; }
    uv[i * 2] = uq[i * 2] / 65535; uv[i * 2 + 1] = uq[i * 2 + 1] / 65535;
  }
  for (let i = 0; i < m * 3; i += 3) { idx[i] = f[i]; idx[i + 1] = f[i + (side > 0 ? 1 : 2)]; idx[i + 2] = f[i + (side > 0 ? 2 : 1)]; }   // 왼손은 뒤집힘 → 면 방향도 뒤집음
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(si), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(sw).map(v => v / 255), 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.addGroup(0, GLOVE.gloveFaces * 3, 0); g.addGroup(GLOVE.gloveFaces * 3, (m - GLOVE.gloveFaces) * 3, 1);
  return GEO[side] = g;
}
// 정점 색 (선형): 텍스처를 쓰지 않는 병사 손용
export function gloveColors() {
  const b = Uint8Array.from(atob(GLOVE_COL), c => c.charCodeAt(0)), c = new THREE.Color(), out = new Float32Array(b.length);
  for (let i = 0; i < b.length; i += 3) { c.setRGB(b[i] / 255, b[i + 1] / 255, b[i + 2] / 255, THREE.SRGBColorSpace); out[i] = c.r; out[i + 1] = c.g; out[i + 2] = c.b; }
  return out;
}
let GTEX = null, HALF = false;
export function setupGloves({ touch = false } = {}) { HALF = touch; }   // 터치 기기: 장갑 질감을 절반 크기로 올림
function gloveTextures() {
  if (GTEX) return GTEX;
  const L = new THREE.TextureLoader(), t = (n, srgb) => { const x = L.load(new URL(`../../assets/arms/glove_${n}.jpg`, import.meta.url).href, (o) => { if (!HALF) return; const im = o.image, c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); o.image = c; o.needsUpdate = true; }); x.flipY = false; x.anisotropy = 4; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
  return GTEX = { d: t('d', true), n: t('n'), r: t('r') };
}
let GMAT = null;
export function gloveMaterials() {
  if (GMAT) return GMAT;
  const T = gloveTextures(), base = { normalMap: T.n, roughnessMap: T.r, aoMap: T.r, roughness: 1, metalness: 0 };
  const glove = new THREE.MeshStandardMaterial({ map: T.d, ...base });
  const camo = new THREE.MeshStandardMaterial({ map: T.d, ...base });
  const cl = clothMaterial(), green = new THREE.MeshPhysicalMaterial({ map: cl.map, ...base, sheen: 0.55, sheenRoughness: 0.85, sheenColor: cl.sheenColor });   // 레이스: 레인저 그린 긴 소매 (주름은 모델 그대로)
  return GMAT = { glove, camo, green };
}
// 피 묻은 장갑 · 소매 (이야기에서만): gloveBlood.value 0 → 1. bloodyGloves() 는 그 맵을 준비할 때 한 번
export const gloveBlood = { value: 0 };
export function bloodyGloves() {
  const M = gloveMaterials(); if (M.bloody) return; M.bloody = true;
  for (const m of [M.glove, M.green]) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGB = gloveBlood; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uGB; varying vec3 vGP; float gH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gH(i), gH(i + vec3(1,0,0)), f.x), mix(gH(i + vec3(0,1,0)), gH(i + vec3(1,1,0)), f.x), f.y), mix(mix(gH(i + vec3(0,0,1)), gH(i + vec3(1,0,1)), f.x), mix(gH(i + vec3(0,1,1)), gH(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <alphahash_fragment>', `#include <alphahash_fragment>
float gb = 0.; if (uGB > 0.) { float n = gN(vGP * 70.) * .6 + gN(vGP * 190.) * .4; gb = uGB * smoothstep(.62, .3, n + smoothstep(-.02, .2, vGP.z) * .75 - .12); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.25, .05, .045) + mix(vec3(.05, .003, .0028), vec3(.016, .001, .001), gN(vGP * 120.)), gb * .92); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .24, gb * .8);');
    }; m.customProgramCacheKey = () => 'gloveBlood'; m.needsUpdate = true;
  }
}

// 전투복 원단 (립스탑): 실 올이 보이는 바탕 + 5mm 격자로 굵은 실을 박은 짜임 + 색 얼룩 · 바랜 자국
// 텍스처 한 장 = 약 4cm (팔 UV 가 m 단위라 repeat 24)
let CLOTH = null;
export function clothMaterial() {
  if (CLOTH) return CLOTH;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const H = new Float32Array(N * N), A = new Float32Array(N * N);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const val = []; for (let i = 0; i < 64 * 64; i++) val.push(rnd());
  const smoothN = (x, y, cell) => {   // 반복되는 값 잡음 (cell 픽셀 간격)
    const gx = x / cell, gy = y / cell, X = Math.floor(gx), Y = Math.floor(gy), fx = gx - X, fy = gy - Y, n = N / cell;
    const g = (i, j) => val[(((Y + j) % n + n) % n) * 64 + (((X + i) % n + n) % n)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (g(0, 0) * (1 - sx) + g(1, 0) * sx) * (1 - sy) + (g(0, 1) * (1 - sx) + g(1, 1) * sx) * sy;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    // 평직: 씨실 · 날실이 번갈아 올라옴
    const wv = ((x >> 1) + (y >> 1)) & 1 ? Math.sin((x % 2 + 0.5) * Math.PI / 2) : Math.sin((y % 2 + 0.5) * Math.PI / 2);
    const g = 18, dx = Math.min(x % g, g - x % g), dy = Math.min(y % g, g - y % g);
    const rip = Math.max(Math.exp(-dx * dx / 1.1), Math.exp(-dy * dy / 1.1));   // 격자 굵은 실 (볼록)
    const fib = rnd();
    H[y * N + x] = 0.45 * wv + 0.3 * rip + 0.2 * fib;
    A[y * N + x] = 0.84 + 0.1 * smoothN(x, y, 64) + 0.05 * smoothN(x, y, 16) + 0.04 * fib - 0.02 * rip + 0.03 * wv;
  }
  const img = cv.getContext('2d').createImageData(N, N), d = img.data;
  const base = [74, 78, 60];   // 레인저 그린
  for (let i = 0; i < N * N; i++) { const k = A[i]; d[i * 4] = base[0] * k; d[i * 4 + 1] = base[1] * k; d[i * 4 + 2] = base[2] * k; d[i * 4 + 3] = 255; }
  cv.getContext('2d').putImageData(img, 0, 0);
  const nc = document.createElement('canvas'); nc.width = nc.height = N; const ni = nc.getContext('2d').createImageData(N, N), nd = ni.data;
  const rc = document.createElement('canvas'); rc.width = rc.height = N; const ri = rc.getContext('2d').createImageData(N, N), rd = ri.data;
  const h = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const sx = (h(x + 1, y) - h(x - 1, y)) * 1.6, sy = (h(x, y + 1) - h(x, y - 1)) * 1.6, l = Math.hypot(sx, sy, 1), i = (y * N + x) * 4;
    nd[i] = (-sx / l * 0.5 + 0.5) * 255; nd[i + 1] = (sy / l * 0.5 + 0.5) * 255; nd[i + 2] = (1 / l * 0.5 + 0.5) * 255; nd[i + 3] = 255;
    const r = 0.86 + 0.1 * (1 - H[y * N + x]) ; rd[i] = rd[i + 1] = rd[i + 2] = Math.min(255, r * 255); rd[i + 3] = 255;
  }
  nc.getContext('2d').putImageData(ni, 0, 0); rc.getContext('2d').putImageData(ri, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 24); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  CLOTH = new THREE.MeshPhysicalMaterial({ map: tex(cv, true), normalMap: tex(nc), roughnessMap: tex(rc), roughness: 1, sheen: 0.55, sheenRoughness: 0.85, sheenColor: new THREE.Color(0x6d7058) });
  CLOTH.normalScale.set(0.4, 0.4);
  return CLOTH;
}

export function makeArms(L, { player = false } = {}) {
  // 피부: 밝은 바탕 텍스처(모공·잔주름) × 정점 색(손등/손바닥/너클/손톱/핏줄 색 차이) + 붉은 산란광 느낌(sheen)
  const st = L.textures('skin');
  const rep = (t, k) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(k, k); return c; };
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: rep(st.map, 26), normalMap: rep(st.normal, 26), roughnessMap: rep(st.rough, 26), roughness: 1, vertexColors: true,
    sheen: 0.1, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xb98a72),
  });
  skinMat.normalScale.set(0.7, 0.7);
  const shirt = clothMaterial();   // 대원 전투복: 레인저 그린 립스탑 원단 (올 · 격자 짜임 · 천의 부드러운 광택)
  const GM = gloveMaterials(), M = { glove: GM.glove, skin: skinMat, sleeve: GM.camo, longSleeve: GM.green, shirt };

  const G = (x, s) => Math.exp(-(x * x) / (2 * s * s));
  const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  const sp = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  const TAU = Math.PI * 2;
  const angDiff = (a, b) => { const q = Math.abs(a - b) % TAU; return Math.min(q, TAU - q); };

  // 피부 색 (sRGB 로 적고 선형으로 변환됨)
  const C = (s) => new THREE.Color(s);
  const TONE = {
    back: C('#a27a64'), palm: C('#bd927f'), knuckle: C('#a3644f'), pad: C('#d08d78'), crease: C('#965f4e'),
    nail: C('#e0b6a6'), nailTip: C('#eee0d4'), lunula: C('#ead0c4'), foreOut: C('#8c705f'), foreIn: C('#a48879'), vein: C('#8b7380'),
  };
  const mixC = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
  // ── 매끄러운 스킨 메시 ──
  // 맨 팔뚝과 걷은 소매 (장갑과 긴 소매는 gloveData.js 모델)
  // 모든 정점이 뼈에 가중치로 묶여 있어서 손목·관절을 굽히면 표면이 끊기지 않고 같이 휨.
  class SkinBuilder {
    constructor() { this.pos = []; this.uv = []; this.col = []; this.si = []; this.sw = []; this.idx = []; this.groups = []; this.seams = []; }
    material(mi) { this.groups.push({ start: this.idx.length, mi }); }
    vert(p, u, v, w, c = TONE.back) { // w: [[뼈번호, 가중치], ...] 최대 4개
      this.pos.push(p.x, p.y, p.z); this.uv.push(u, v); this.col.push(c.r, c.g, c.b);
      for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] : 0); }
      return this.pos.length / 3 - 1;
    }
    // rings: [{ pts:[Vector3...], cols?, v, circ, w(정점번호) }], 각 링의 점 개수 같음. 양 끝은 한 점으로 닫음.
    // 텍스처 이음매가 한 칸에 몰리지 않게 링마다 첫 점을 한 번 더 넣고(u=circ), 법선은 나중에 이어 붙임
    grid(rings, closeStart, closeEnd) {
      const n = rings[0].pts.length, m = n + 1, base = this.pos.length / 3;
      rings.forEach((r) => {
        for (let j = 0; j <= n; j++) { const jj = j % n; this.vert(r.pts[jj], j / n * r.circ, r.v, r.w(jj, r.pts[jj]), r.cols && r.cols[jj]); }
        const a = this.pos.length / 3 - m; this.seams.push([a, a + n]);
      });
      for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) {
        const a = base + i * m + j, b = a + 1, c = a + m, d = b + m;
        this.idx.push(a, c, b, b, c, d);
      }
      const cap = (ring, ri, flip) => {
        const c = new THREE.Vector3(); ring.pts.forEach(p => c.add(p)); c.divideScalar(n);
        const ci = this.vert(c, 0.5, ring.v, ring.w(0, c), ring.cols && ring.cols[0]);
        for (let j = 0; j < n; j++) { const a = base + ri * m + j, b = a + 1; flip ? this.idx.push(ci, a, b) : this.idx.push(ci, b, a); }
      };
      if (closeStart) cap(rings[0], 0, false);
      if (closeEnd) cap(rings[rings.length - 1], rings.length - 1, true);
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
      g.setIndex(this.idx); g.computeVertexNormals();
      const nr = g.attributes.normal, t = new THREE.Vector3();
      for (const [a, b] of this.seams) {
        t.set(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize();
        nr.setXYZ(a, t.x, t.y, t.z); nr.setXYZ(b, t.x, t.y, t.z);
      }
      this.groups.forEach((gr, i) => g.addGroup(gr.start, (this.groups[i + 1] ? this.groups[i + 1].start : this.idx.length) - gr.start, gr.mi));
      return g;
    }
  }

  const lerpT = (T, z, k, desc) => {
    for (let i = 0; i < T.length - 1; i++) {
      const a = T[i][0], b = T[i + 1][0];
      if (desc ? (z <= a && z >= b) : (z >= a && z <= b)) { const t = (z - a) / (b - a); return T[i][k] + (T[i + 1][k] - T[i][k]) * t; }
    }
    return desc ? (z > T[0][0] ? T[0][k] : T[T.length - 1][k]) : (z < T[0][0] ? T[0][k] : T[T.length - 1][k]);
  };
  const RADIAL = 64, ZJ = 0.05, YC = -0.002;

  // ── 팔뚝 단면 (손목에서 d 만큼 팔꿈치 쪽) ──
  // 손목은 납작한 둥근 사각형, 팔꿈치 쪽으로 갈수록 굵고 둥글어짐. 뼈 돌기·힘줄·근육·핏줄을 얹음
  const FORE = [[0, 0.032, 0.017], [0.02, 0.0335, 0.0195], [0.05, 0.037, 0.0235], [0.1, 0.0445, 0.031], [0.15, 0.051, 0.037], [0.2, 0.0545, 0.041], [0.26, 0.0555, 0.0425], [0.34, 0.056, 0.043]];   // 군인 체격: 굵은 손목, 두꺼운 팔뚝
  let MUS = 0;   // 근육 모프를 만들 때만 1
  function foreRing(d, ts, radial = RADIAL) {
    const W = lerpT(FORE, d, 1), D = lerpT(FORE, d, 2), e = 2 / (2.5 - 0.5 * smooth(d / 0.12));
    const dir = (x, y) => Math.atan2(y, x);
    const A = { ulna: dir(-ts * 0.75, 0.66), radius: dir(ts, 0.1), brach: dir(ts * 0.8, 0.45), flex: dir(-ts * 0.3, -0.95), ext: dir(-ts * 0.2, 1), groove: dir(ts * 0.75, -0.6) };
    const veinA = dir(ts * 0.55, 0.8) + 0.22 * Math.sin(d * 17 + 1);
    const pts = [], cols = [];
    for (let j = 0; j < radial; j++) {
      const a = j / radial * TAU, c = Math.cos(a), sn = Math.sin(a);
      const x0 = W * sp(c, e), y0 = D * sp(sn, e);
      const vein = G(angDiff(a, veinA), 0.05) * smooth((d - 0.03) / 0.04);
      const dr = 0.0035 * G(d - 0.012, 0.007) * G(angDiff(a, A.ulna), 0.35)          // 척골 돌기 (새끼 쪽 손목 뼈)
        + 0.002 * G(d - 0.004, 0.008) * G(angDiff(a, A.radius), 0.4)                  // 요골 돌기
        + 0.0013 * (G(x0 - ts * 0.007, 0.0028) + G(x0 + ts * 0.002, 0.0024)) * G(d - 0.03, 0.022) * Math.max(0, -sn) ** 2  // 손목 안쪽 힘줄
        + 0.013 * smooth((d - 0.05) / 0.16) * G(angDiff(a, A.brach), 0.55)            // 위팔노근 (엄지 쪽 굵은 근육)
        + 0.01 * smooth((d - 0.07) / 0.16) * G(angDiff(a, A.flex), 0.7)             // 굽힘근 (안쪽)
        + 0.006 * smooth((d - 0.1) / 0.16) * G(angDiff(a, A.ext), 0.6)              // 폄근 (바깥쪽)
        + 0.0014 * vein
        // 근육질 (대원 체형 모프: MUS 0 → 1). 사진 속 팔처럼 팔꿈치 아래가 불룩하고 손목으로 가늘어짐
        + MUS * (0.0095 * G(d - 0.215, 0.055) * G(angDiff(a, A.brach), 0.42)                 // 위팔노근 덩어리
          + 0.0085 * G(d - 0.2, 0.06) * G(angDiff(a, A.flex), 0.5)                          // 굽힘근 배
          + 0.0065 * G(d - 0.205, 0.05) * G(angDiff(a, A.ext + ts * 0.25), 0.45)            // 폄근
          - 0.0028 * G(d - 0.19, 0.07) * G(angDiff(a, A.groove), 0.16)                      // 근육 사이 골
          - 0.0022 * G(d - 0.07, 0.035)                                                     // 손목 쪽은 힘줄만
          + 0.0016 * vein);
      const nx = x0 / (W * W), ny = y0 / (D * D), nl = Math.hypot(nx, ny) || 1;
      pts.push(new THREE.Vector3(x0 + dr * nx / nl, YC + y0 + dr * ny / nl, ZJ + d));
      let col = mixC(TONE.foreOut, TONE.foreIn, smooth((-sn + 0.2) / 0.6));
      const innerVein = Math.max(0, -sn) * (G(x0 - ts * 0.011 - 0.002 * Math.sin(d * 70), 0.0012) + G(x0 + ts * 0.006 + 0.0015 * Math.sin(d * 50 + 2), 0.001)) * smooth((d - 0.008) / 0.01) * (1 - smooth((d - 0.07) / 0.03));
      col = mixC(col, TONE.vein, 0.3 * vein + 0.28 * innerVein);
      cols.push(col);
    }
    return { pts, cols };
  }

  // 팔 뼈: b0 손목(손과 한 몸), b1 손목 관절 너머 팔뚝(팔꿈치 쪽으로 꺾임), b2 소매 윗부분(팔꿈치까지 늘어남)
  const JOINT = 0.008, FORE_LEN = 0.292, SLEEVE_TOP = 0.33, MAXW = 38 * DEG; // MAXW: 손목이 꺾일 수 있는 최대 각도
  const D_MAX = 0.3, ROLL0 = 0.105, SLEEVE_END = 0.63;   // 소매는 팔뚝 중간까지 걷음
  const SHORT_ROLL = 0.268;   // 팔꿈치 위로 걷은 소매 (팔뚝 전체가 드러남)

  // 장갑은 손목에서 CUFF 까지 덮고 그 위로는 맨 팔뚝. 팔뚝 끝은 장갑 안에 들어감
  const CUFF = 0.013;
  function skinForearm(B, ts, ids) {
    const [b0, b1] = ids, rings = [];
    for (let d = D_MAX; d > -0.004; d -= d > 0.07 ? 0.008 : 0.004) {
      const r = foreRing(d, ts), t1 = smooth((d + 0.004) / 0.034), w = [[b1, t1], [b0, 1 - t1]];
      rings.push({ ...r, v: ZJ + d, circ: 0.26, w: () => w });
    }
    B.grid(rings, true, true);
  }

  // 맨팔 대원의 장갑: 소매 속에 넣으려고 벌어져 있는 장갑 목을 팔뚝 단면에 맞춰 조이고, 팔뚝과 똑같이 꺾이게 함
  const BAREG = {};
  function snugGlove(side) {
    if (BAREG[side]) return BAREG[side];
    const g0 = gloveGeometry(side), g = g0.clone(), P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, idx = g.index.array, HEM = 0.034, sum = new Map(), key = (i) => `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`;
    const keys = Array.from({ length: P.count }, (_, i) => key(i)), cuff = [];
    for (let i = 0, seen = new Set(idx.subarray(0, GLOVE.gloveFaces * 3)); i < P.count; i++) {
      const d = P.getZ(i) - ZJ; if (d < -0.006 || !seen.has(i)) continue;
      const x = P.getX(i), y = P.getY(i) - YC, r = Math.hypot(x, y) || 1, dd = Math.min(d, HEM), w = lerpT(FORE, Math.max(0, dd), 1), h = lerpT(FORE, Math.max(0, dd), 2);
      const el = Math.pow(Math.pow(Math.abs(x / r / w), 2.4) + Math.pow(Math.abs(y / r / h), 2.4), -1 / 2.4) + (d > HEM ? -0.001 : 0.0034), k = smooth((d + 0.006) / 0.024), nr = r + (el - r) * k;
      P.setXYZ(i, x / r * nr, YC + y / r * nr, ZJ + (d > HEM ? HEM - Math.min(0.004, d - HEM) : d));
      const t = smooth((dd + 0.004) / 0.034); I.setXYZW(i, 18, 17, 0, 0); W.setXYZW(i, t, 1 - t, 0, 0); cuff.push(i);
    }
    const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0);
    for (let i = 0; i < GLOVE.gloveFaces * 3; i += 3) {
      a.fromBufferAttribute(P, idx[i]); b.fromBufferAttribute(P, idx[i + 1]).sub(a); c.fromBufferAttribute(P, idx[i + 2]).sub(a); b.cross(c);
      for (let k = 0; k < 3; k++) { const q = keys[idx[i + k]], v = sum.get(q); if (v) v.add(b); else sum.set(q, b.clone()); }
    }
    for (const i of cuff) { const n = sum.get(keys[i]).normalize(); N.setXYZ(i, n.x, n.y, n.z); }
    return BAREG[side] = g;
  }

  // 걷어 올린 소매: 두 겹으로 말린 단 + 위쪽은 헐렁한 주름
  // roll0: 소매 끝 위치 (손목에서 팔꿈치 쪽 거리)
  function sleeveSurface(B, ts, ids, roll0 = ROLL0) {
    const [b1, b2] = ids, radial = 48, rings = [], sh = roll0 - ROLL0;
    const tB2 = JOINT + FORE_LEN;
    for (let d = roll0; d <= SLEEVE_END + 1e-6; d += d < roll0 + 0.075 ? 0.0025 : 0.008) {
      const f = foreRing(Math.min(d, D_MAX), ts, radial);
      const center = new THREE.Vector3(0, YC, ZJ + d);
      const pts = f.pts.map((p, j) => {
        const a = j / radial * TAU;
        const e = d - sh;   // 걷은 위치만큼 옮긴 거리
        const roll = (0.0105 * G(e - 0.12, 0.0072) + 0.0098 * G(e - 0.14, 0.0072)) * (1 + 0.22 * Math.sin(a * 3 + e * 40) + 0.1 * Math.sin(a * 7));
        const rolled = 0.0012 + smooth((e - ROLL0) / 0.006) * (0.0055 + roll);
        const body = 0.0095 + 0.005 * smooth((e - 0.17) / 0.12)
          + smooth((e - 0.164) / 0.02) * (0.0026 * Math.sin(e * 95 + 1.4 * Math.sin(a * 2 + e * 8)) + 0.0018 * Math.sin(a * 5 - e * 24));
        const off = rolled + (body - rolled) * smooth((e - 0.152) / 0.02);
        const q = new THREE.Vector3(p.x, p.y, 0).sub(new THREE.Vector3(0, YC, 0)), l = q.length();
        return center.clone().addScaledVector(q, (l + off) / l);
      });
      const t = smooth((d - (tB2 - 0.01)) / 0.05), w = [[b1, 1 - t], [b2, t]];
      rings.push({ pts, v: d, circ: 0.26, w: () => w });
    }
    B.grid(rings.reverse(), true, true);   // 팔꿈치 → 손목 순서여야 면이 바깥을 향함
  }

  // 같은 표면을 MUS 0 · 1 로 두 번 만들어 차이를 모프로 (1인칭 팔만). setLook 에서 대원 근육량만큼 섞음
  function withMuscle(make) {
    MUS = 0; const g = make();
    if (!player) return g;
    MUS = 1; const g1 = make(); MUS = 0;
    const p0 = g.attributes.position.array, p1 = g1.attributes.position.array, dl = new Float32Array(p0.length);
    if (p1.length !== p0.length) return g;
    for (let i = 0; i < p0.length; i++) dl[i] = p1[i] - p0[i];
    const n0 = g.attributes.normal.array, n1 = g1.attributes.normal.array, dn = new Float32Array(n0.length);
    for (let i = 0; i < n0.length; i++) dn[i] = n1[i] - n0[i];
    g.morphAttributes.position = [new THREE.Float32BufferAttribute(dl, 3)]; g.morphAttributes.normal = [new THREE.Float32BufferAttribute(dn, 3)]; g.morphTargetsRelative = true;
    g1.dispose(); return g;
  }
  function buildHand(side) {
    const root = new THREE.Group(); root.name = side > 0 ? 'handR' : 'handL';
    const ts = -side; // 엄지 쪽 x 부호
    const bones = [];
    const bone = (parent, x = 0, y = 0, z = 0) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
    const palm = bone(root);
    // 손바닥 새끼 쪽 절반(약지·새끼 손허리뼈): 쥘 때 손바닥 쪽으로 오므라들고 너클 줄이 휨 → 손바닥이 통짜가 아니라 유연하게 접힘
    const CUP = [side * 0.004, 0, 0.034];
    const cup = bone(palm, ...CUP);
    // 손가락 뼈: base(벌림) → 마디 3개(굽힘). 관절 위치는 장갑 모델에서
    const fingers = [];
    FINGERS.forEach((f, i) => {
      const o = i >= 2 ? CUP : [0, 0, 0], [x, y, z] = f.P[0];
      const base = bone(i >= 2 ? cup : palm, side * x - o[0], y - o[1], z - o[2]);
      let parent = base; const joints = [];
      f.lens.forEach((len) => { const j = bone(parent); joints.push(j); parent = bone(j, 0, 0, -len); });
      fingers.push({ base, joints });
    });
    // 엄지 뼈: 손목 바로 위(엄지 두덩 안)에서 시작, 손바닥 쪽 대각선으로 굽음
    const tBase = bone(palm, side * THUMB[0][0], THUMB[0][1], THUMB[0][2]);
    const tRoll = bone(tBase); tRoll.rotation.z = side * TROLL * DEG;
    let tp = tRoll; const tj = [];
    TLEN.forEach((len) => { const j = bone(tp); tj.push(j); tp = bone(j, 0, 0, -len); });
    // 팔 뼈 (쉬는 자세: 손목에서 +z 로 뻗음. 뼈 로컬 y = 팔 방향, z = 손바닥 쪽). arm() 에서 팔 그룹으로 옮김
    const b0 = bone(root, 0, 0, ZJ); b0.rotation.x = Math.PI / 2;
    const b1 = bone(b0, 0, JOINT, 0), b2 = bone(b1, 0, FORE_LEN, 0);
    // 장갑 모델이 만들어진 자세(손가락이 살짝 굽고 벌어진 모양)로 뼈를 맞춘 뒤 묶음
    fingers.forEach((f, i) => { f.base.rotation.y = side * FINGERS[i].yaw; f.joints.forEach((j, k) => { j.rotation.x = -FINGERS[i].curl[k]; }); });
    const td = [0, 1, 2].map(k => THUMB[2][k] - THUMB[0][k]);
    tBase.rotation.set(-Math.atan2(-td[1], Math.hypot(td[0], td[2])), side * Math.atan2(-td[0], -td[2]), 0, 'YXZ');
    root.updateMatrixWorld(true);

    const bound = [palm, cup, ...fingers.flatMap(f => f.joints), ...tj, b0, b1, b2];   // gloveData 의 뼈 번호 순서
    const skin = new THREE.SkinnedMesh(gloveGeometry(side), [M.glove, M.sleeve]);
    const setup = (m) => { m.frustumCulled = false; m.castShadow = m.receiveShadow = skin.castShadow; root.add(m); return m; };
    skin.castShadow = true; setup(skin); skin.bind(new THREE.Skeleton(bound), new THREE.Matrix4());
    const id = (b) => bound.indexOf(b);

    const wrist = new THREE.Object3D(); wrist.position.set(0, 0, ZJ); root.add(wrist);
    root.userData = { side, fingers, cup, thumb: { base: tBase, joints: tj }, wrist, R: null, skin, armBones: [b0, b1, b2] };
    // 소매를 걷은 대원 (setLook 에서 처음 쓸 때 만듦): 맨 팔뚝 + 팔꿈치 위로 걷은 소매, 같은 뼈대에 묶음
    root.userData.makeBare = () => [[M.skin, (S) => skinForearm(S, ts, [id(b0), id(b1)])], [M.shirt, (S) => sleeveSurface(S, ts, [id(b1), id(b2)], SHORT_ROLL)]].map(([mat, make]) => {
      const m = setup(new THREE.SkinnedMesh(withMuscle(() => { const S = new SkinBuilder(); S.material(0); make(S); return S.geometry(); }), mat));
      m.bind(skin.skeleton, skin.bindMatrix); return m;
    });
    return root;
  }

  function applyPose(hand, p) {
    const side = hand.userData.side;
    hand.userData.fingers.forEach((f, i) => {
f.base.rotation.y = side * ((p.spread || 0) * (1.5 - i) + (p.yaw ? p.yaw[i] : 0)) * DEG;
      f.joints.forEach((j, k) => { j.rotation.x = -p.curl[i][k] * DEG; });
    });
    // 손바닥 오므림: 약지·새끼를 많이 굽힐수록 새끼 쪽 손바닥이 접히고 너클 줄이 휨
    const curlRP = (p.curl[2][0] + p.curl[3][0] + 0.5 * (p.curl[2][1] + p.curl[3][1])) / 3;
    const cupA = Math.max(0, Math.min(1, curlRP / 80)) * 13 * DEG;
    hand.userData.cup.rotation.set(-cupA * 0.45, 0, -side * cupA);
    const [ab, fl, bend] = p.thumb, t = hand.userData.thumb;
    t.base.rotation.set(-fl * DEG, side * ab * DEG, 0, 'YXZ');
    t.joints[0].rotation.x = -bend * 0.35 * DEG; t.joints[1].rotation.x = -bend * DEG; t.joints[2].rotation.x = -tip3(p.thumb) * DEG;
  }

  // 팔 하나: hand 를 원하는 곳에 두고 elbow(같은 좌표계)를 정하면 update() 가 팔뚝·소매를 이어 줌
  function arm(side) {
    const group = new THREE.Group();
    const hand = buildHand(side); group.add(hand);
    const [b0, b1, b2] = hand.userData.armBones; group.add(b0);
    const api = {
      group, hand, side, elbow: V(side * 0.18, -0.3, 0.42), extra: 0.18, pose: HAND_POSES.relaxed,
      setPose(p) { api.pose = p; applyPose(hand, p); return api; },
      // 손을 원통(손잡이 등)에 쥐어 줌. C: 축 위 점, A: 손 로컬 +x 방향(오른손은 검지→새끼, 왼손은 새끼→검지),
      // U: 축 → 손가락 뿌리(손등) 방향 초깃값. auto 면 손목이 팔꿈치(api.elbow) 쪽을 향하도록
      // U 를 축 둘레로 최대 ±roll°, 손을 U 축으로 최대 ±twist° 돌려 가장 자연스러운 쥐는 각도를 찾음.
      grasp(C, A, U, R, over = {}, { auto = true, roll = 55, twist = 28, cradle = 0 } = {}) {
        const a = A.clone().normalize(), u0 = U.clone().addScaledVector(a, -U.dot(a)).normalize();
        const toElbow = api.elbow.clone().sub(C).normalize();
        const orient = (rl, tw) => {
          const u = u0.clone().applyAxisAngle(a, rl);
          const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, u, new THREE.Vector3().crossVectors(a, u)));
          if (tw) q.premultiply(new THREE.Quaternion().setFromAxisAngle(u, tw));
          return { q, u };
        };
        let best = orient(0, 0);
        if (auto) {
          let bc = Infinity;
          for (let i = -11; i <= 11; i++) for (let j = -7; j <= 7; j++) {
            const rl = i / 11 * roll * DEG, tw = j / 7 * twist * DEG, o = orient(rl, tw);
            const c = V(0, 0, 1).applyQuaternion(o.q).angleTo(toElbow) + 0.12 * Math.abs(rl) + 0.25 * Math.abs(tw);
            if (c < bc) { bc = c; best = o; }
          }
        }
        const rho = R + 0.0108 + 0.0025;   // 손가락 굵기 + 두툼한 손바닥 살
        hand.position.copy(C).sub(V(0, FAXIS_Y - rho, -FBASE).applyQuaternion(best.q));
        hand.quaternion.copy(best.q);
        const pose = gripPose(R, over);
        // cradle(도): 손가락은 그대로 감은 채 너클 선을 축으로 손바닥을 젖힘 → 손잡이가 손가락 뿌리에 걸리고 손바닥이 열림
        if (cradle) {
          const P = V(0, FAXIS_Y, -FBASE), pw = P.clone().applyQuaternion(best.q).add(hand.position);
          hand.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), cradle * DEG));
          hand.position.copy(pw).sub(P.applyQuaternion(hand.quaternion));
          pose.curl = pose.curl.map((f, i) => (over.curl && over.curl[i]) ? f : [f[0] + cradle, f[1], f[2]]);
        }
        hand.userData.R = R;
        return api.setPose(pose);
      },
      // 총마다 미리 맞춰 둔 손 자세 (gripPoses.js). 표에 없는 무기는 grasp 로 계산한 자세를 그대로 씀
      fit(key) {
        const g = GRIPS[key]; if (!g) return api;
        hand.position.fromArray(g.p); hand.quaternion.fromArray(g.q).normalize(); if (g.e) api.elbow.fromArray(g.e);
        return api.setPose(g);
      },
      // 손 자세 저장 / 두 자세 사이 보간 (애니메이션용). dy: 추가 세로 이동
      snap() { return { p: hand.position.clone(), q: hand.quaternion.clone(), pose: api.pose, e: api.elbow.clone() }; },
      blend(a, b, t, dy = 0) {
        hand.position.lerpVectors(a.p, b.p, t); hand.position.y += dy;
        hand.quaternion.slerpQuaternions(a.q, b.q, t);
        if (a.e && b.e && !api.freeElbow) api.elbow.lerpVectors(a.e, b.e, t);   // 팔꿈치도 자세마다 (받칠 때는 왼쪽 바깥, 탄창을 쥘 때는 아래)
        applyPose(hand, lerpPose(a.pose, b.pose, t));
        return api.update();
      },
      place(pos, euler) { hand.position.copy(pos); hand.rotation.set(euler[0] * DEG, euler[1] * DEG, euler[2] * DEG, euler[3] || 'XYZ'); return api; },
      update() {
        hand.updateMatrix();
        const w = hand.userData.wrist.position.clone().applyMatrix4(hand.matrix);
        const hz = V(0, 0, 1).applyQuaternion(hand.quaternion), hx = V(1, 0, 0).applyQuaternion(hand.quaternion);
        // 팔뚝은 팔꿈치 쪽으로, 단 손목은 MAXW 이상 꺾이지 않음 (넘으면 팔꿈치 쪽을 포기하고 손 방향을 따름)
        const joint = w.clone().addScaledVector(hz, JOINT);
        let f = api.elbow.clone().sub(joint).normalize();
        if (hz.angleTo(f) > MAXW) { const ax = new THREE.Vector3().crossVectors(hz, f).normalize(); f = hz.clone().applyAxisAngle(ax, MAXW); }
        const len = api.elbow.distanceTo(joint) + api.extra;
        // b0: 손목 (손과 같이 움직임), b1: 팔뚝 방향, b2: 소매를 팔꿈치 너머까지 늘림
        const x = hx.clone().addScaledVector(hz, -hx.dot(hz)).normalize(), z = new THREE.Vector3().crossVectors(x, hz);
        const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, hz, z));
        b0.position.copy(w); b0.quaternion.copy(q0);
        b1.quaternion.setFromUnitVectors(V(0, 1, 0), f.clone().applyQuaternion(q0.clone().invert()));
        b2.scale.set(1, Math.max(0.2, (len - FORE_LEN) / SLEEVE_TOP), 1);
        api.forearmDir = f;
        return api;
      },
    };
    api.setPose(HAND_POSES.relaxed);
    return api;
  }

  // ── 대원별 모습: 소매(긴 소매 / 팔꿈치 위로 걷음) · 피부색 · 팔뚝 문신 (캐릭터 시트 그림에서 잘라 낸 무늬) ──
  // look = { key, sleeve: 'long' | 'short', tint: [r,g,b] (선형, 피부 정점색에 곱함), tattoo: Texture | null }, null 이면 기본 모습
  const HIDE = new THREE.MeshBasicMaterial({ visible: false });
  const skinLooks = new Map();
  function lookSkin(lk) {
    if (skinLooks.has(lk.key)) return skinLooks.get(lk.key);
    const m = skinMat.clone();
    if (lk.tint) m.color.setRGB(...lk.tint);
    if (lk.tattoo) {
      // 팔뚝 UV: x = 둘레 (0 ~ 0.26, 손등 쪽 = 1/4 지점), y = 손목 관절에서의 거리(m). 그림은 팔뚝 앞면 절반 → 뒷면은 거울처럼
      m.onBeforeCompile = (sh) => {
        sh.uniforms.tat = { value: lk.tattoo };
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec2 vTat;\nvoid main() {').replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvTat = uv;');
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform sampler2D tat; varying vec2 vTat;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
          {
            float s = fract(vTat.x / 0.26 + 0.25), q = s * 2.0 - 0.5;
            float tx = q < 0.0 ? -q : (q > 1.0 ? 2.0 - q : q);
            float tv = (vTat.y - ${(ZJ + CUFF).toFixed(4)}) / ${(0.29).toFixed(3)};
            vec3 tc = pow(texture2D(tat, vec2(tx, clamp(tv, 0.0, 1.0))).rgb, vec3(2.4));
            float k = smoothstep(-0.03, 0.02, tv) * (1.0 - smoothstep(0.96, 1.04, tv));
            diffuseColor.rgb *= mix(vec3(1.0), tc, k);
          }`);
      };
      m.customProgramCacheKey = () => 'armTat';
    }
    skinLooks.set(lk.key, m);
    return m;
  }
  const made = [];
  let LOOK = null;
  function applyLook(hand) {
    const u = hand.userData, th = LOOK?.thick || 1;
    u.armBones[1].scale.set(th, 1, th);   // 대원 체격: 팔뚝 굵기 (베어 · 불워크는 굵게)
    const bare = LOOK && LOOK.sleeve !== 'long';
    if (bare) u.bare ||= u.makeBare();
    u.skin.material = [M.glove, bare ? HIDE : LOOK ? M.longSleeve : M.sleeve];
    for (const m of u.bare || []) { m.visible = bare; if (m.morphTargetInfluences) m.morphTargetInfluences[0] = LOOK?.muscle || 0; }   // 근육 모프 (팔뚝 · 소매가 같이)
    u.skin.geometry = bare ? snugGlove(u.side) : gloveGeometry(u.side);
    u.wear?.(bare);   // 손목 단말기
    if (bare) u.bare[0].material = lookSkin(LOOK);
  }
  function setLook(lk) { LOOK = lk; made.forEach(applyLook); }
  const arm0 = arm;
  const armL = (side) => { const a = arm0(side); made.push(a.hand); if (LOOK) applyLook(a.hand); return a; };
  const api = { arm: armL, poses: HAND_POSES, lerpPose, gripPose, materials: M, setLook, look: () => LOOK, skinMaterial: () => (LOOK ? lookSkin(LOOK) : M.skin), consts: { JOINT, FORE_LEN, ZJ, CUFF } };
  if (player) { PLAYER.add(api); if (PLAYER_LOOK) setLook(PLAYER_LOOK); }
  return api;
}

// 플레이어 팔(1인칭 · 낙하산 장면)에 고른 대원의 모습을 입힘
const PLAYER = new Set();
let PLAYER_LOOK = null;
export function setPlayerLook(look) { PLAYER_LOOK = look; for (const a of PLAYER) a.setLook(look); }
