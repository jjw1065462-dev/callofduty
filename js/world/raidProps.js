// 급습 맵 가구 묶음 (사무실 · 창고 · 주거)
//   실사 모델: Poly Haven(CC0) 가구를 삼각형 수백~천 개로 줄이고, 묶음마다 질감을 한 장(2048)에 모아 굳힌 것 (assets/props)
//   → 가구가 몇 종류든 한 층에 그리기 호출은 '묶음 수'만큼. 터치 기기는 절반 해상도로 올림
//   없는 것(사무 의자 · 싱크대 · 침대 · 냉동실 선반 등)은 모서리를 둥글린 상자로 만듦 — 단색 재질이라 Instancer 가 색을 정점에 구워 한 덩어리로 합침
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/jsm/loaders/GLTFLoader.js';
import { nightTown } from './raid/backdrop.js';
import { LITE } from '../settings.js';

const BASE = new URL('../../assets/props/', import.meta.url).href;

// 질감 한 장 (flipY 끔: GLB 좌표). 터치 기기에서는 절반 크기로 줄여 올리고 CPU 사본을 버림
export function atlasMat(pbr, name, o = {}) {
  const T = (k, srgb) => {
    const t = pbr.loader.load(BASE + name + '_' + k + '.jpg', (t) => {
      pbr.dropAfterUpload(t);
      const im = t.image; if (!im || !(k === 'diff' ? pbr.maxSize : pbr.auxMax)) return;
      const c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true;
    });
    t.flipY = false; t.anisotropy = pbr.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const arm = T('arm');
  const m = new THREE.MeshStandardMaterial({ map: T('diff', true), normalMap: o.normalMap === null ? null : T('nor'), roughnessMap: arm, metalnessMap: arm, aoMap: arm, roughness: 1, metalness: 1, ...o });
  m.name = 'props:' + name; return m;
}

// 스캔한 종이 상자(store/box)와 같은 그림을 쓰는 12면짜리 상자 — 깔판 위에 수백 개 쌓는 용도 (원본 700면)
//   면마다 [축, 방향, 그림 좌표 = 위치의 일차식]. 값은 원본 모델에서 맞춰 구함
const BOXL = [
  [0, -1, [0.0689, -0.0695, 0.4135], [0.0711, 0.0666, 0.7906]], [0, 1, [-0.0669, -0.071, 0.4804], [-0.0722, 0.0655, 0.8618]],
  [1, -1, [-0.0674, -0.0663, 0.4026], [0.0638, -0.066, 0.7788]], [1, 1, [-0.0683, 0.0631, 0.4469], [0.0635, 0.067, 0.8257]],
  [2, -1, [0.0668, -0.0756, 0.4886], [0.0755, 0.0678, 0.7878]], [2, 1, [0.056, 0.0801, 0.4043], [0.0778, -0.0573, 0.8594]],
];
function liteBox() {
  const lo = [-0.19, 0, -0.254], hi = [0.19, 0.337, 0.254], P = [], N = [], U = [], I = [];
  for (const [a, s, u, v] of BOXL) {
    const b = (a + 1) % 3, c = (a + 2) % 3, k = P.length / 3;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s > 0 ? hi[a] : lo[a]; p[b] = i ? hi[b] : lo[b]; p[c] = j ? hi[c] : lo[c]; n[a] = s; P.push(...p); N.push(...n); U.push(u[0] * p[b] + u[1] * p[c] + u[2], v[0] * p[b] + v[1] * p[c] + v[2]); }
    if (s > 0) I.push(k, k + 1, k + 2, k, k + 2, k + 3); else I.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

// 모서리를 둥글린 상자: 점 24개 · 삼각형 44개. 면마다 법선이 하나라 모서리에서만 부드럽게 꺾여 보임
export function rbox(w, h, d, r = 0.012) {
  const H = [w / 2, h / 2, d / 2]; r = Math.min(r, H[0] * 0.6, H[1] * 0.6, H[2] * 0.6);
  const P = [], N = [], U = [], I = [], key = new Map();
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3;
    for (const sb of [-1, 1]) for (const sc of [-1, 1]) {
      const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s * H[a]; p[b] = sb * (H[b] - r); p[c] = sc * (H[c] - r); n[a] = s;
      const g = [0, 0, 0]; g[a] = s; g[b] = sb; g[c] = sc; key.set(a + ':' + g.join(), P.length / 3); P.push(...p); N.push(...n);
      U.push(...(a === 0 ? [p[2], p[1]] : a === 1 ? [p[0], p[2]] : [p[0], p[1]]));
    }
  }
  const v = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  const tri = (i, j, k) => { const A = v(i), B = v(j), C = v(k), u = B.map((q, t) => q - A[t]), w2 = C.map((q, t) => q - A[t]);
    const n = [u[1] * w2[2] - u[2] * w2[1], u[2] * w2[0] - u[0] * w2[2], u[0] * w2[1] - u[1] * w2[0]]; const o = A.map((q, t) => q + B[t] + C[t]);
    if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] >= 0) I.push(i, j, k); else I.push(i, k, j); };
  const at = (a, g) => key.get(a + ':' + g.join());
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {   // 면
    const b = (a + 1) % 3, c = (a + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const g = [0, 0, 0]; g[a] = s; g[b] = x; g[c] = y; return at(a, g); });
    tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
  }
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3;   // 모서리 (a, b 두 면 사이 · c 방향으로 김)
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const g0 = [0, 0, 0], g1 = [0, 0, 0]; g0[a] = g1[a] = s; g0[b] = g1[b] = t; g0[c] = -1; g1[c] = 1;
      const A0 = at(a, g0), A1 = at(a, g1), B0 = at(b, g0), B1 = at(b, g1); tri(A0, A1, B1); tri(A0, B1, B0); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(at(0, [x, y, z]), at(1, [x, y, z]), at(2, [x, y, z]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}

export class RaidProps {
  constructor(pbr) { this.pbr = pbr; this.geo = new Map(); this.mat = new Map(); this.size = new Map(); }
  async load(sets) {
    const L = new GLTFLoader();
    await Promise.all(sets.map(async (set) => {
      this.mat.set(set, /^(town|arab)$/.test(set) ? nightTown(atlasMat(this.pbr, set, LITE ? { normalMap: null } : {})) : atlasMat(this.pbr, set));
      try {
        const g = await L.loadAsync(BASE + set + '.glb'); g.scene.updateMatrixWorld(true);
        g.scene.traverse(o => {
          if (!o.isMesh) return;
          // 압축된 좌표(정수) → 보통 실수 좌표로 풀어 둠 (Instancer 가 다시 합침)
          const A = o.geometry.attributes, n = A.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
          for (let i = 0; i < n; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3); U[i * 2] = A.uv.getX(i); U[i * 2 + 1] = A.uv.getY(i); }
          const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.BufferAttribute(U, 2)); q.setIndex(o.geometry.index); q.computeBoundingBox();
          this.geo.set(set + '/' + (o.name || o.parent.name), q);
        });
      } catch (e) { console.warn('가구 묶음', set, e); }
    }));
    if (this.geo.has('store/box')) this.geo.set('store/boxL', liteBox());
    return this;
  }
  // 실사 모델 한 개 (앞 = +z · 원점 = 바닥 가운데). s 크기 · ry 돌려 놓기 · col 충돌 크기 비율(0 = 없음)
  part(id, { s = 1, sy = s, ry = 0, x = 0, y = 0, z = 0 } = {}) {
    const g = this.geo.get(id), set = id.split('/')[0];
    const m = g ? new THREE.Mesh(g, this.mat.get(set)) : new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0x77716a }));
    m.scale.set(s, sy, s); m.rotation.y = ry; m.position.set(x, y, z); m.castShadow = true; return m;
  }
  make(id, o = {}) {
    return () => {
      const g = new THREE.Group(), m = this.part(id, o); g.add(m);
      const b = m.geometry.boundingBox || new THREE.Box3(new THREE.Vector3(-0.25, 0, -0.25), new THREE.Vector3(0.25, 0.5, 0.25)), k = o.col ?? 0.96;
      if (k) { const sw = Math.abs(Math.sin(o.ry || 0)) > 0.7, sx = (b.max.x - b.min.x) / 2 * (o.s || 1) * k, sz = (b.max.z - b.min.z) / 2 * (o.s || 1) * k; g.userData.collider = [sw ? sz : sx, b.max.y * (o.sy ?? o.s ?? 1) / 2, sw ? sx : sz]; }
      return g;
    };
  }
}

// ───── 그림: EXIT 표지 · 성조기 ─────
let exT = null, flM = null;
const exitTex = () => { if (exT) return exT; const c = document.createElement('canvas'); c.width = 176; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#16100e'; x.fillRect(0, 0, 176, 96); x.fillStyle = '#ff2b1c'; x.font = '800 66px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EXIT', 88, 52, 156); exT = new THREE.CanvasTexture(c); exT.colorSpace = THREE.SRGBColorSpace; return exT; };
export const flagMat = () => {
  if (flM) return flM; const c = document.createElement('canvas'), W = c.width = 494, H = c.height = 260, x = c.getContext('2d'), s = H / 13; for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#efece4' : '#a3202c'; x.fillRect(0, i * s, W, s + 1); }
  const uw = W * 0.4, uh = s * 7; x.fillStyle = '#24305c'; x.fillRect(0, 0, uw, uh); x.fillStyle = '#f2f0ea';
  for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) { const cx = uw * (r % 2 ? (k + 1) / 6 : (k + 0.5) / 6), cy = uh * (r + 1) / 10; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 2.6 : 6.6; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return flM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.07 });
};
const flagGeo = (w, h, amp) => { const g = new THREE.PlaneGeometry(w, h, 14, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) / w + 0.5; p.setZ(i, Math.sin(t * 8.4 + p.getY(i) * 0.9) * amp * Math.min(1, t * 2.5)); p.setY(i, p.getY(i) - t * t * h * 0.09); } g.computeVertexNormals(); return g; };

// ───── 만들어 쓰는 물건 (앞 = +z) ─────
export function raidExtras(flat, PR, MT) {
  const C = new Map(), F = (c, r = 0.5, m = 0) => { const k = c + ':' + r + ':' + m; if (!C.has(k)) C.set(k, flat(c, r, m)); return C.get(k); };
  const add = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);
  const G = (c, f) => () => { const g = new THREE.Group(); f(g); if (c) g.userData.collider = c; return g; };
  const STEEL = [0x9aa0a4, 0.3, 0.6], DARK = [0x1b1c1e, 0.5, 0], WHITE = [0xe4e2dc, 0.3, 0], CREAM = [0xd9d3c4, 0.5, 0], CHR = [0xc4c8cb, 0.3, 0.6];
  const f = (a) => F(...a);
  const wood = MT.woodF?.mat || F(0x7a5a3c, 0.5), woodD = MT.woodD?.mat || F(0x4a3323, 0.5), cloth = MT.cloth?.mat || F(0x6a7480, 0.85);
  const X = {
    // 사무 의자: 곡면 등판 · 5발 바퀴 (앞 = +z: 앉은 사람이 보는 쪽)
    ochair: G(null, (g) => {
      const fab = F(0x2b2e33, 0.85), pl = f(DARK), m = F(0x55595d, 0.3, 0.6);
      add(g, rbox(0.5, 0.09, 0.48, 0.035), fab, 0, 0.47, 0.02); add(g, rbox(0.44, 0.34, 0.07, 0.03), fab, 0, 0.98, -0.235, -0.16); add(g, rbox(0.47, 0.26, 0.07, 0.03), fab, 0, 0.73, -0.215, 0.02);
      add(g, rbox(0.08, 0.5, 0.025, 0.008), pl, 0, 0.72, -0.265); add(g, rbox(0.2, 0.05, 0.2, 0.01), pl, 0, 0.4, 0);
      for (const s of [-1, 1]) { add(g, rbox(0.055, 0.03, 0.27, 0.012), pl, s * 0.28, 0.67, 0); add(g, rbox(0.03, 0.22, 0.05, 0.008), pl, s * 0.28, 0.555, -0.02); add(g, rbox(0.1, 0.025, 0.05, 0.008), pl, s * 0.24, 0.44, -0.02); }
      add(g, cyl(0.028, 0.028, 0.3, 10), m, 0, 0.27, 0); add(g, cyl(0.045, 0.045, 0.12, 10), pl, 0, 0.16, 0);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a); add(g, rbox(0.31, 0.03, 0.05, 0.01), pl, c * 0.16, 0.1, s * 0.16, 0, -a, -0.1); add(g, cyl(0.028, 0.028, 0.045, 10), pl, c * 0.31, 0.03, s * 0.31, Math.PI / 2, 0, a); }
    }),
    // 모니터 · 자판 · 마우스 · 서류 (책상 위에 놓음 · 사람 쪽 = +z)
    pc: G(null, (g) => {
      const d = f(DARK), scr = new THREE.MeshStandardMaterial({ color: 0x06080b, emissive: 0x9cc4e8, emissiveMap: screenTex(), emissiveIntensity: 0.85, roughness: 0.25 });
      add(g, rbox(0.57, 0.35, 0.028, 0.008), d, 0, 0.33, -0.12); const p = add(g, new THREE.PlaneGeometry(0.54, 0.315), scr, 0, 0.335, -0.1055); p.castShadow = false;
      add(g, rbox(0.05, 0.2, 0.03, 0.006), d, 0, 0.1, -0.14); add(g, rbox(0.24, 0.014, 0.17, 0.006), d, 0, 0.008, -0.13);
      add(g, rbox(0.44, 0.022, 0.135, 0.006), F(0x2c2e31, 0.5), 0, 0.011, 0.12); for (let r = 0; r < 4; r++) add(g, rbox(0.415, 0.008, 0.022, 0.002), F(0x3d4043, 0.5), 0, 0.024, 0.075 + r * 0.03);
      add(g, rbox(0.06, 0.03, 0.1, 0.014), F(0x2c2e31, 0.5), 0.32, 0.014, 0.12);
      add(g, rbox(0.21, 0.018, 0.3, 0.002), F(0xf0ede5, 0.85), -0.5, 0.009, 0.05, 0, 0.2); add(g, rbox(0.2, 0.03, 0.29, 0.004), F(0x3a5a86, 0.5), -0.72, 0.015, 0.02, 0, -0.1);
      add(g, cyl(0.04, 0.034, 0.095, 14), F(0xb9473a, 0.3), 0.5, 0.047, 0.02);
    }),
    // 4단 서류함
    file: G([0.24, 0.66, 0.31], (g) => {
      const b = F(0x838a8f, 0.5, 0.6), d = F(0x747b80, 0.5, 0.6), h = f(CHR), k = f(DARK);
      add(g, rbox(0.47, 1.32, 0.6, 0.012), b, 0, 0.66, -0.01);
      for (let i = 0; i < 4; i++) { const y = 0.335 + (i - 0.5) * 0.317; add(g, rbox(0.425, 0.297, 0.02, 0.008), d, 0, y, 0.3); add(g, rbox(0.13, 0.022, 0.028, 0.008), h, 0, y + 0.05, 0.318); add(g, rbox(0.09, 0.045, 0.008, 0.003), F(0xf0ede5, 0.85), 0, y + 0.105, 0.311); }
      add(g, cyl(0.009, 0.009, 0.01, 10), k, 0.17, 1.24, 0.313, Math.PI / 2);
    }),
    // 회의 탁자 3.4m
    mtable: G([1.7, 0.38, 0.62], (g) => {
      add(g, rbox(3.4, 0.045, 1.24, 0.02), wood, 0, 0.735, 0); add(g, rbox(3.36, 0.03, 1.2, 0.01), f(DARK), 0, 0.7, 0);
      for (const x of [-1.2, 1.2]) { add(g, rbox(0.09, 0.66, 0.5, 0.02), F(0x2d3033, 0.3, 0.6), x, 0.36, 0); add(g, rbox(0.5, 0.03, 0.9, 0.012), F(0x2d3033, 0.3, 0.6), x, 0.016, 0); }
      add(g, rbox(2.4, 0.08, 0.05, 0.01), F(0x2d3033, 0.3, 0.6), 0, 0.62, 0);
      for (const [x, z, r] of [[-1.1, 0.34, 0.2], [0.3, -0.38, -0.1], [1.25, 0.32, 0.3]]) add(g, rbox(0.21, 0.012, 0.3, 0.002), F(0xf0ede5, 0.85), x, 0.764, z, 0, r);
      add(g, cyl(0.13, 0.15, 0.045, 3), f(DARK), 0, 0.78, 0); for (const [x, z] of [[-0.7, -0.3], [0.8, 0.1]]) add(g, cyl(0.036, 0.03, 0.09, 12), F(0xe9e6df, 0.3), x, 0.803, z);
    }),
    // 접수대
    counter: G([2.1, 0.56, 0.4], (g) => {
      add(g, rbox(4.2, 1.02, 0.07, 0.01), wood, 0, 0.6, 0.33); add(g, rbox(4.14, 0.1, 0.06, 0.004), f(DARK), 0, 0.05, 0.3); add(g, rbox(4.32, 0.05, 0.4, 0.014), F(0x34373a, 0.3), 0, 1.13, 0.22);
      for (const s of [-1, 1]) add(g, rbox(0.07, 1.1, 0.78, 0.01), wood, s * 2.1, 0.555, 0); add(g, rbox(4.1, 0.035, 0.56, 0.008), f(CREAM), 0, 0.76, -0.1);
      for (const x of [-1.4, 0, 1.4]) add(g, rbox(0.02, 0.9, 0.012, 0.004), f(CHR), x, 0.6, 0.37);
    }),
    bench3: G([0.86, 0.4, 0.28], (g) => { const m = F(0x43484d, 0.3, 0.6), s = F(0x2f4a63, 0.5); for (const x of [-0.56, 0, 0.56]) { add(g, rbox(0.5, 0.04, 0.46, 0.016), s, x, 0.43, 0.02); add(g, rbox(0.5, 0.42, 0.035, 0.014), s, x, 0.7, -0.24, -0.16); } add(g, rbox(1.66, 0.05, 0.06, 0.01), m, 0, 0.37, 0); for (const x of [-0.6, 0.6]) { add(g, rbox(0.05, 0.36, 0.05, 0.008), m, x, 0.19, 0); add(g, rbox(0.05, 0.03, 0.52, 0.008), m, x, 0.015, 0); } }),
    locker: G([0.6, 0.95, 0.25], (g) => { const m = F(0x66747d, 0.5, 0.6), d = F(0x5a6871, 0.5, 0.6), k = f(DARK); add(g, rbox(1.2, 1.9, 0.48, 0.01), m, 0, 0.95, -0.01);
      for (let i = 0; i < 3; i++) { const x = -0.4 + i * 0.4; add(g, rbox(0.375, 1.78, 0.02, 0.008), d, x, 0.97, 0.235); for (const y of [1.62, 1.66, 1.7, 0.3, 0.34, 0.38]) add(g, new THREE.BoxGeometry(0.2, 0.012, 0.006), k, x, y, 0.247); add(g, rbox(0.025, 0.12, 0.025, 0.006), f(CHR), x + 0.14, 1.05, 0.255); add(g, rbox(0.08, 0.03, 0.004, 0.001), F(0xe9e6df, 0.85), x, 1.52, 0.247); } }),
    bunk: G([0.48, 0.85, 1.0], (g) => { const m = F(0x3e4449, 0.3, 0.6), mt = F(0x7d8068, 0.85), bl = F(0x4b5a3f, 0.85), pw = F(0xcfcabd, 0.85);
      for (const x of [-0.46, 0.46]) for (const z of [-0.98, 0.98]) add(g, cyl(0.022, 0.022, 1.72, 8), m, x, 0.86, z);
      for (const y of [0.36, 1.26]) { for (const x of [-0.46, 0.46]) add(g, rbox(0.035, 0.06, 1.96, 0.008), m, x, y, 0); for (const z of [-0.98, 0.98]) { add(g, rbox(0.92, 0.05, 0.03, 0.008), m, 0, y, z); add(g, rbox(0.92, 0.03, 0.025, 0.006), m, 0, y + 0.36, z); }
        add(g, rbox(0.86, 0.13, 1.92, 0.04), mt, 0, y + 0.08, 0); add(g, rbox(0.9, 0.05, 1.2, 0.022), bl, 0, y + 0.145, 0.33); add(g, rbox(0.56, 0.1, 0.34, 0.045), pw, 0, y + 0.18, -0.74); } }),
    // 2인 침대 (머리 = -z)
    bed: G([0.8, 0.3, 1.05], (g) => { add(g, rbox(1.6, 0.26, 2.04, 0.02), woodD, 0, 0.17, 0); add(g, rbox(1.7, 0.95, 0.07, 0.02), woodD, 0, 0.48, -1.04); add(g, rbox(1.54, 0.22, 1.98, 0.06), F(0xd8d4c8, 0.85), 0, 0.4, 0);
      add(g, rbox(1.62, 0.1, 1.32, 0.045), cloth, 0, 0.49, 0.34); add(g, rbox(1.62, 0.06, 0.3, 0.028), F(0xe6e2d6, 0.85), 0, 0.54, -0.33); for (const s of [-1, 1]) add(g, rbox(0.62, 0.14, 0.38, 0.06), F(0xe9e5da, 0.85), s * 0.38, 0.57, -0.74, -0.16, s * 0.06); }),
    wardrobe: G([0.75, 1.05, 0.3], (g) => { add(g, rbox(1.5, 2.1, 0.58, 0.01), woodD, 0, 1.05, -0.01); for (const s of [-1, 1]) { add(g, rbox(0.73, 1.96, 0.025, 0.01), wood, s * 0.372, 1.07, 0.29); add(g, rbox(0.018, 0.2, 0.025, 0.006), f(CHR), s * 0.05, 1.05, 0.313); } }),
    fridge: G([0.34, 0.88, 0.34], (g) => { const w = F(0xd9d8d2, 0.3), d = f(DARK); add(g, rbox(0.68, 1.74, 0.62, 0.02), w, 0, 0.88, -0.03); add(g, rbox(0.67, 0.5, 0.05, 0.02), w, 0, 1.48, 0.305); add(g, rbox(0.67, 1.16, 0.05, 0.02), w, 0, 0.635, 0.305); add(g, rbox(0.025, 0.3, 0.04, 0.01), f(CHR), -0.28, 1.38, 0.345); add(g, rbox(0.025, 0.44, 0.04, 0.01), f(CHR), -0.28, 0.95, 0.345); add(g, new THREE.BoxGeometry(0.62, 0.03, 0.6), d, 0, 0.015, -0.03); for (const [x, y, c] of [[0.1, 1.55, 0xc0392b], [0.18, 1.45, 0x2f6fd0], [0.02, 1.4, 0xe0b030]]) add(g, rbox(0.07, 0.09, 0.004, 0.001), F(c, 0.85), x, y, 0.333, 0, 0, 0.1); }),
    // 싱크대 1.8m: 아래장 · 상판 · 개수대 · 위장
    kitchen: G([0.9, 0.45, 0.3], (g) => { const b = F(0xcfcbbf, 0.5), top = F(0x55585b, 0.3), h = f(CHR);
      add(g, rbox(1.8, 0.78, 0.54, 0.006), b, 0, 0.47, -0.02); add(g, new THREE.BoxGeometry(1.76, 0.09, 0.48), f(DARK), 0, 0.045, -0.03); add(g, rbox(1.84, 0.04, 0.62, 0.012), top, 0, 0.88, 0);
      for (let i = 0; i < 4; i++) { const x = -0.675 + i * 0.45; add(g, rbox(0.436, 0.72, 0.02, 0.006), F(0xdedacf, 0.5), x, 0.475, 0.262); add(g, rbox(0.12, 0.014, 0.022, 0.005), h, x, 0.79, 0.282); }
      add(g, rbox(0.6, 0.012, 0.42, 0.004), h, -0.45, 0.902, 0.02); add(g, new THREE.BoxGeometry(0.5, 0.005, 0.32), F(0x6b7073, 0.3, 0.6), -0.45, 0.909, 0.03); add(g, cyl(0.014, 0.014, 0.24, 8), h, -0.45, 1.02, -0.17); add(g, cyl(0.011, 0.011, 0.2, 8), h, -0.45, 1.14, -0.08, Math.PI / 2);
      add(g, rbox(1.8, 0.62, 0.32, 0.006), b, 0, 1.78, -0.13); for (let i = 0; i < 4; i++) add(g, rbox(0.436, 0.58, 0.02, 0.006), F(0xdedacf, 0.5), -0.675 + i * 0.45, 1.78, 0.04);
      for (const [x, r, hh, c] of [[0.1, 0.035, 0.22, 0x4a6b3a], [0.2, 0.04, 0.14, 0xb9473a], [0.72, 0.09, 0.13, 0x8a8f93]]) add(g, cyl(r * 0.85, r, hh, 12), F(c, 0.3), x, 0.9 + hh / 2, -0.12); }),
    toilet: G([0.2, 0.38, 0.33], (g) => { const w = F(0xe9e8e3, 0.3); add(g, rbox(0.42, 0.36, 0.19, 0.03), w, 0, 0.58, -0.25); add(g, rbox(0.44, 0.035, 0.21, 0.014), w, 0, 0.775, -0.25); const b = add(g, cyl(0.2, 0.13, 0.38, 18), w, 0, 0.2, 0.06); b.scale.z = 1.3; const s = add(g, cyl(0.205, 0.205, 0.03, 20), w, 0, 0.405, 0.06); s.scale.z = 1.3; const q = add(g, cyl(0.19, 0.2, 0.018, 20), F(0xdcdad3, 0.3), 0, 0.428, 0.055); q.scale.z = 1.28; add(g, rbox(0.05, 0.02, 0.02, 0.006), f(CHR), -0.12, 0.68, -0.15); }),
    basin: G([0.28, 0.42, 0.22], (g) => { const w = F(0xe9e8e3, 0.3), h = f(CHR); add(g, rbox(0.56, 0.16, 0.44, 0.05), w, 0, 0.78, 0); add(g, rbox(0.4, 0.01, 0.27, 0.004), F(0xbfc0bc, 0.3), 0, 0.862, 0.03); add(g, cyl(0.07, 0.09, 0.7, 14), w, 0, 0.35, -0.06); add(g, cyl(0.013, 0.013, 0.14, 8), h, 0, 0.93, -0.16); add(g, cyl(0.011, 0.011, 0.12, 8), h, 0, 0.99, -0.1, Math.PI / 2);
      add(g, rbox(0.54, 0.7, 0.03, 0.01), F(0xb8bcbe, 0.3, 0.6), 0, 1.5, -0.2); add(g, rbox(0.49, 0.65, 0.008, 0.003), new THREE.MeshStandardMaterial({ color: 0xaab4ba, roughness: 0.04, metalness: 1 }), 0, 1.5, -0.183); }),
    shower: G([0.42, 0.08, 0.42], (g) => { const w = F(0xe4e3dd, 0.3), h = f(CHR); add(g, rbox(0.86, 0.14, 0.86, 0.03), w, 0, 0.07, 0); add(g, rbox(0.72, 0.012, 0.72, 0.005), F(0xcfcec8, 0.3), 0, 0.142, 0); add(g, cyl(0.012, 0.012, 1.0, 8), h, -0.3, 1.55, -0.4); add(g, cyl(0.07, 0.05, 0.03, 14), h, -0.3, 2.02, -0.28, 0.5); add(g, cyl(0.01, 0.01, 0.14, 8), h, -0.3, 2.05, -0.35, Math.PI / 2); add(g, rbox(0.14, 0.06, 0.05, 0.014), h, -0.3, 1.05, -0.41); }),
    washer: G([0.3, 0.43, 0.3], (g) => { const w = F(0xdedcd6, 0.3); add(g, rbox(0.6, 0.86, 0.58, 0.02), w, 0, 0.43, 0); add(g, new THREE.TorusGeometry(0.17, 0.028, 8, 22), F(0x9da2a5, 0.3, 0.6), 0, 0.43, 0.295); add(g, cyl(0.155, 0.155, 0.02, 20), F(0x15191d, 0.3), 0, 0.43, 0.29, Math.PI / 2); add(g, rbox(0.57, 0.12, 0.02, 0.006), F(0xc4c3bd, 0.5), 0, 0.775, 0.29); add(g, cyl(0.032, 0.036, 0.03, 14), f(CHR), 0.18, 0.775, 0.31, Math.PI / 2); add(g, rbox(0.1, 0.035, 0.005, 0.001), F(0x1d3a2a, 0.3), -0.02, 0.775, 0.302); }),
    hood: G(null, (g) => { const m = f(STEEL); add(g, rbox(0.6, 0.12, 0.48, 0.02), m, 0, 1.62, 0); add(g, rbox(0.24, 0.5, 0.24, 0.01), m, 0, 1.9, -0.1); }),
    shoes: G([0.4, 0.4, 0.15], (g) => { add(g, rbox(0.8, 0.8, 0.28, 0.008), wood, 0, 0.4, 0); for (let i = 0; i < 2; i++) add(g, rbox(0.385, 0.74, 0.018, 0.006), woodD, -0.196 + i * 0.392, 0.41, 0.145); }),
    // 우편함 5 x 4
    mail: G(null, (g) => { const m = F(0x8d9498, 0.5, 0.6), d = F(0xa7adb0, 0.3, 0.6), k = f(DARK); add(g, rbox(2.1, 1.0, 0.24, 0.01), m, 0, 1.35, 0); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = -0.86 + i * 0.344, y = 0.985 + j * 0.243; add(g, rbox(0.325, 0.225, 0.014, 0.006), d, x, y, 0.123); add(g, new THREE.BoxGeometry(0.2, 0.014, 0.004), k, x, y + 0.06, 0.131); add(g, rbox(0.05, 0.03, 0.003, 0.001), F(0xe9e6df, 0.85), x, y - 0.02, 0.131); } }),
    vending: G([0.45, 0.92, 0.38], (g) => { add(g, rbox(0.9, 1.84, 0.72, 0.03), F(0xb02a26, 0.3), 0, 0.93, 0); const p = add(g, new THREE.PlaneGeometry(0.78, 1.16), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveMap: vendTex(), emissiveIntensity: 1.1, roughness: 0.2 }), 0, 1.17, 0.362); p.castShadow = false; add(g, rbox(0.6, 0.2, 0.03, 0.01), f(DARK), 0, 0.3, 0.355); add(g, rbox(0.12, 0.22, 0.03, 0.008), f(STEEL), 0.32, 0.5, 0.36); }),
    // 냉동실 깔판 선반 3단 (너비 2.7m · 높이 4.2m)
    prack: G([1.4, 2.1, 0.55], (g) => { const b = F(0x2c4f8a, 0.5, 0), o = F(0xc65a1e, 0.5, 0); for (const x of [-1.36, 1.36]) { for (const z of [-0.5, 0.5]) { add(g, rbox(0.09, 4.2, 0.08, 0.008), b, x, 2.1, z); add(g, rbox(0.14, 0.012, 0.14, 0.003), b, x, 0.006, z); } for (let i = 0; i < 5; i++) add(g, new THREE.BoxGeometry(0.03, 1.2, 0.03), b, x, 0.6 + i * 0.75, 0, (i % 2 ? 1 : -1) * 0.95); }
      for (const y of [1.35, 2.7]) { for (const z of [-0.5, 0.5]) add(g, rbox(2.64, 0.11, 0.05, 0.008), o, 0, y, z); add(g, new THREE.BoxGeometry(2.6, 0.02, 0.96), F(0x8d8f90, 0.5, 0.6), 0, y + 0.065, 0); } }),
    // 깔판 + 비닐로 감싼 상자 더미
    pallet: G([0.6, 0.62, 0.5], (g) => { palletTo(g, 0); boxesTo(g, 0.14, 3, 1); }),
    palletS: G([0.6, 0.4, 0.5], (g) => { palletTo(g, 0); boxesTo(g, 0.14, 2, 2); }),
    palletE: G([0.6, 0.07, 0.5], (g) => { palletTo(g, 0); }),
    // 작업대 (스테인리스)
    steelT: G([0.95, 0.45, 0.38], (g) => { const m = f(CHR); add(g, rbox(1.9, 0.04, 0.76, 0.01), m, 0, 0.88, 0); add(g, rbox(1.8, 0.02, 0.66, 0.006), m, 0, 0.28, 0); for (const x of [-0.88, 0.88]) for (const z of [-0.32, 0.32]) add(g, cyl(0.02, 0.02, 0.86, 8), m, x, 0.43, z); add(g, rbox(0.3, 0.16, 0.34, 0.02), F(0xd9d8d2, 0.3), 0.6, 0.98, 0); add(g, rbox(0.34, 0.012, 0.3, 0.004), m, 0.6, 1.07, 0); add(g, rbox(0.5, 0.08, 0.34, 0.02), F(0x2f63a8, 0.5), -0.35, 0.94, 0.05); }),
    // 냉동기 (천장에 매닮): 팬 2개
    evap: G(null, (g) => { const w = F(0xc9cdcf, 0.3, 0.6), k = f(DARK); add(g, rbox(2.2, 0.62, 0.7, 0.02), w, 0, 0, 0); for (const x of [-0.55, 0.55]) { add(g, new THREE.TorusGeometry(0.25, 0.025, 6, 24), k, x, 0, 0.355); add(g, cyl(0.24, 0.24, 0.02, 20), F(0x0c0d0e, 0.85), x, 0, 0.345, Math.PI / 2); for (let i = 0; i < 4; i++) add(g, new THREE.BoxGeometry(0.44, 0.07, 0.008), F(0x6b7073, 0.5, 0.6), x, 0, 0.362, 0, 0, i * Math.PI / 4); } for (const x of [-0.9, 0.9]) add(g, cyl(0.012, 0.012, 0.7, 6), k, x, 0.62, 0); add(g, cyl(0.04, 0.04, 0.8, 8), F(0x9a5a34, 0.3, 0.6), 1.2, 0.1, -0.2, 0, 0, 0.3); }),
    // 압축기: 받침 · 통 · 전동기 · 배관
    comp: G([1.15, 0.8, 0.5], (g) => { const t = F(0x3f6a5a, 0.5, 0), d = F(0x35393d, 0.5, 0.6), p = F(0x9a5a34, 0.3, 0.6); add(g, rbox(2.3, 0.14, 0.95, 0.02), d, 0, 0.07, 0); add(g, new THREE.CapsuleGeometry(0.34, 1.35, 6, 18), t, 0, 0.52, 0, 0, 0, Math.PI / 2); add(g, rbox(0.7, 0.5, 0.5, 0.05), d, -0.5, 1.1, 0); add(g, cyl(0.2, 0.2, 0.6, 16), t, 0.35, 1.06, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) add(g, new THREE.TorusGeometry(0.21, 0.012, 5, 18), t, 0.12 + i * 0.09, 1.06, 0, 0, Math.PI / 2); add(g, cyl(0.035, 0.035, 1.3, 8), p, 0.9, 1.1, -0.25); add(g, cyl(0.035, 0.035, 1.0, 8), p, -0.95, 1.2, 0.2); for (const x of [-0.6, 0.6]) add(g, cyl(0.055, 0.055, 0.02, 14), F(0xe9e6df, 0.3), x, 0.95, 0.27, Math.PI / 2); }),
    boiler: G([0.75, 1.1, 0.75], (g) => { const m = F(0x8d9293, 0.5, 0.6), p = F(0x7a4a30, 0.5, 0.6), k = f(DARK); add(g, cyl(0.74, 0.74, 1.9, 28), m, 0, 1.1, 0); add(g, new THREE.SphereGeometry(0.74, 24, 8, 0, 6.3, 0, Math.PI / 2), m, 0, 2.05, 0).scale.y = 0.35; add(g, cyl(0.7, 0.7, 0.16, 20), k, 0, 0.08, 0); for (const y of [0.45, 1.1, 1.75]) add(g, new THREE.TorusGeometry(0.745, 0.012, 5, 30), F(0x6b7073, 0.5, 0.6), 0, y, 0, Math.PI / 2); add(g, cyl(0.11, 0.11, 1.0, 14), p, 0, 2.7, 0); add(g, rbox(0.42, 0.42, 0.06, 0.02), k, 0, 0.75, 0.73); add(g, cyl(0.075, 0.075, 0.03, 16), F(0xe9e6df, 0.3), 0.2, 1.45, 0.72, Math.PI / 2); add(g, cyl(0.05, 0.05, 1.9, 10), p, 0.85, 1.0, 0); for (const y of [0.5, 1.5]) { add(g, cyl(0.05, 0.05, 0.3, 10), p, 0.73, y, 0, 0, 0, Math.PI / 2); add(g, new THREE.TorusGeometry(0.09, 0.016, 6, 14), F(0xb02a26, 0.5), 0.85, y + 0.25, 0.1); } }),
    bars: G([1.8, 1.25, 0.05], (g) => { const m = F(0x34383c, 0.3, 0.6); for (let i = 0; i <= 18; i++) add(g, cyl(0.014, 0.014, 2.5, 7), m, -1.75 + i * 0.1945, 1.25, 0); for (const y of [0.04, 0.9, 1.5, 2.46]) add(g, rbox(3.6, 0.05, 0.03, 0.006), m, 0, y, 0); for (const x of [-1.78, 0.6, 1.78]) add(g, rbox(0.07, 2.5, 0.07, 0.01), m, x, 1.25, 0); add(g, rbox(0.12, 0.2, 0.08, 0.01), m, 0.7, 1.1, 0.02); }),
    ice: G([0.42, 0.75, 0.38], (g) => { add(g, rbox(0.84, 1.5, 0.74, 0.02), F(0xc9cdcf, 0.3, 0.6), 0, 0.75, 0); add(g, rbox(0.76, 0.5, 0.03, 0.012), F(0x9aa0a4, 0.3, 0.6), 0, 0.62, 0.37); add(g, rbox(0.5, 0.22, 0.01, 0.003), F(0x2f63a8, 0.3), 0, 1.2, 0.373); add(g, rbox(0.3, 0.03, 0.05, 0.01), f(CHR), 0, 0.8, 0.4); }),
    dumpster: G([0.95, 0.62, 0.55], (g) => { const m = F(0x33503c, 0.5, 0), k = f(DARK); add(g, rbox(1.9, 1.0, 1.05, 0.03), m, 0, 0.66, 0); for (let i = 0; i < 6; i++) add(g, rbox(0.06, 0.86, 0.04, 0.008), m, -0.8 + i * 0.32, 0.64, 0.54); for (const s of [-1, 1]) add(g, rbox(0.93, 0.05, 1.1, 0.014), k, s * 0.475, 1.2, 0, 0.05 * s); for (const x of [-0.8, 0.8]) for (const z of [-0.4, 0.4]) add(g, cyl(0.08, 0.08, 0.06, 12), k, x, 0.08, z, 0, 0, Math.PI / 2); }),
    curtain: G(null, (g) => { const n = 26, P = [], N = [], U = [], I = [], w = 0.52, h = 1.62; for (let i = 0; i <= n; i++) { const t = i / n, a = t * Math.PI * 2 * 5, z = Math.sin(a) * 0.03, dz = Math.cos(a) * 0.03 * Math.PI * 10 / w; const l = Math.hypot(1, dz); for (const y of [0, h]) { P.push((t - 0.5) * w * (y ? 1 : 1.08), y, z); N.push(-dz / l, 0, 1 / l); U.push(t * w, y); } if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); add(g, q, MT.curtain?.mat || F(0x8a7a66, 0.85)); }),
    desklamp: G(null, (g) => { const m = F(0x2f3236, 0.3, 0.6); add(g, cyl(0.075, 0.085, 0.02, 16), m, 0, 0.01, 0); add(g, cyl(0.009, 0.009, 0.32, 8), m, 0, 0.17, 0); add(g, new THREE.ConeGeometry(0.12, 0.15, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8cbb0, emissive: 0xffdfa8, emissiveIntensity: 0.55, roughness: 0.9, side: THREE.DoubleSide }), 0, 0.37, 0); }),
    rug: G(null, (g) => { add(g, rbox(2.2, 0.014, 1.5, 0.005), F(0x6e4338, 0.85), 0, 0.007, 0); add(g, rbox(1.95, 0.004, 1.25, 0.001), F(0x8b6a52, 0.85), 0, 0.016, 0); add(g, rbox(1.6, 0.004, 0.92, 0.001), F(0x6e4338, 0.85), 0, 0.019, 0); }),
    // 미국 건물 · 거리: 빨간 EXIT 표지 · 성조기(벽 · 깃대) · 소화전 · 파란 우체통
    exit: G(null, (g) => { add(g, rbox(0.36, 0.21, 0.05, 0.008), F(0xe4e2dc, 0.4), 0, 0, 0.025); const p = add(g, new THREE.PlaneGeometry(0.33, 0.18), new THREE.MeshStandardMaterial({ color: 0x0c0c0c, emissive: 0xffffff, emissiveMap: exitTex(), emissiveIntensity: 1.5, roughness: 0.4 }), 0, 0, 0.0512); p.castShadow = false; }),
    flag: G(null, (g) => { const w = F(0x7a5a34, 0.4), b = F(0xc09a3e, 0.3, 0.6); add(g, rbox(0.05, 0.09, 0.03, 0.006), b, 0, 0, 0.015); add(g, cyl(0.009, 0.009, 1.15, 8), w, 0, 0.4, 0.4, 0.785); add(g, new THREE.SphereGeometry(0.02, 8, 6), b, 0, 0.81, 0.81); const m = flagMat(), q = add(g, flagGeo(0.62, 0.95, 0.035), m, 0, 0.44, 0.44); q.rotation.set(0, -Math.PI / 2, 0); }),
    flagpole: G([0.3, 0.35, 0.3], (g) => { const m = F(0xc4c8cb, 0.3, 0.6); add(g, cyl(0.42, 0.46, 0.3, 20), F(0x9a968e, 0.9), 0, 0.15, 0); add(g, cyl(0.045, 0.075, 8.4, 12), m, 0, 4.4, 0); add(g, new THREE.SphereGeometry(0.1, 12, 8), F(0xc09a3e, 0.3, 0.6), 0, 8.66, 0); const q = add(g, flagGeo(2.3, 1.22, 0.13), flagMat(), 1.2, 7.8, 0); q.rotation.set(0, 0.06, -0.05); }),
    hydrant: G([0.17, 0.38, 0.17], (g) => { const r = F(0xb02a20, 0.45, 0.2), y = F(0xd8b030, 0.45, 0.2); add(g, cyl(0.16, 0.17, 0.05, 14), r, 0, 0.025, 0); add(g, cyl(0.1, 0.115, 0.5, 14), r, 0, 0.29, 0); add(g, cyl(0.135, 0.135, 0.04, 14), r, 0, 0.53, 0); add(g, new THREE.SphereGeometry(0.12, 14, 8, 0, 6.3, 0, Math.PI / 2), y, 0, 0.55, 0); add(g, cyl(0.03, 0.03, 0.06, 5), y, 0, 0.69, 0); add(g, cyl(0.062, 0.062, 0.32, 10), y, 0, 0.42, 0, 0, 0, Math.PI / 2); add(g, cyl(0.075, 0.075, 0.12, 10), y, 0, 0.4, 0.12, Math.PI / 2); }),
    postbox: G([0.3, 0.62, 0.28], (g) => { const b = F(0x24437e, 0.45, 0.2), k = f(DARK); for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.2]) add(g, rbox(0.06, 0.2, 0.06, 0.008), b, x, 0.1, z); add(g, rbox(0.56, 0.78, 0.52, 0.02), b, 0, 0.57, 0); const t = add(g, cyl(0.26, 0.26, 0.56, 20), b, 0, 0.96, 0, 0, 0, Math.PI / 2); t.scale.set(1, 1, 1); add(g, rbox(0.42, 0.16, 0.02, 0.008), F(0x2d5298, 0.4, 0.2), 0, 1.04, 0.245, -0.32); add(g, rbox(0.18, 0.02, 0.04, 0.006), f(CHR), 0, 1.0, 0.275); add(g, rbox(0.34, 0.14, 0.006, 0.002), F(0xe4e2dc, 0.6), 0, 0.72, 0.262); add(g, rbox(0.3, 0.02, 0.008, 0.002), k, 0, 0.74, 0.264); add(g, rbox(0.22, 0.015, 0.008, 0.002), k, 0, 0.7, 0.264); }),
    parkstop: G(null, (g) => { add(g, rbox(1.7, 0.11, 0.15, 0.03), F(0xb8b2a4, 0.85), 0, 0.055, 0); for (const x of [-0.55, 0, 0.55]) add(g, rbox(0.22, 0.112, 0.152, 0.03), F(0xc7a02c, 0.85), x, 0.0555, 0); }),
  };
  function palletTo(g, y) { if (PR.geo.has('work/pallet')) { g.add(PR.part('work/pallet', { y })); return; } const m = F(0x9b7c52, 0.85); for (const z of [-0.44, 0, 0.44]) add(g, new THREE.BoxGeometry(1.2, 0.09, 0.1), m, 0, y + 0.05, z); for (let i = 0; i < 6; i++) add(g, rbox(0.13, 0.022, 1.0, 0.004), m, -0.53 + i * 0.212, y + 0.115, 0); }
  function boxesTo(g, y0, nY, seed) { let r = seed * 7919; const q = () => ((r = r * 16807 % 2147483647) / 2147483647); for (let k = 0; k < nY; k++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { if (k === nY - 1 && q() < 0.3) continue; const m = PR.geo.has('store/boxL') ? PR.part('store/boxL', { s: 1.42, sy: 1.1, ry: Math.PI / 2 + (q() - 0.5) * 0.08, x: -0.29 + i * 0.58, y: y0 + k * 0.372, z: -0.25 + j * 0.5 }) : null; if (m) g.add(m); } }
  X.bin = G([0.15, 0.2, 0.15], (g) => { const m = F(0x3a3d41, 0.5); const c = new THREE.CylinderGeometry(0.15, 0.12, 0.38, 16, 1, true); add(g, c, new THREE.MeshStandardMaterial({ color: 0x3a3d41, roughness: 0.5, side: THREE.DoubleSide }), 0, 0.19, 0); add(g, cyl(0.12, 0.12, 0.01, 14), m, 0, 0.01, 0); add(g, new THREE.IcosahedronGeometry(0.07, 0), F(0xe9e6df, 0.85), 0.02, 0.25, 0.02); });
  return X;
}
let SCR = null, VND = null;
function screenTex() {
  if (SCR) return SCR; const c = document.createElement('canvas'); c.width = 256; c.height = 150; const x = c.getContext('2d');
  x.fillStyle = '#16283a'; x.fillRect(0, 0, 256, 150); x.fillStyle = '#d9e2ea'; x.fillRect(12, 14, 170, 116); x.fillStyle = '#4b7fb4'; x.fillRect(12, 14, 170, 11); x.fillStyle = '#6d7780'; for (let i = 0; i < 12; i++) x.fillRect(20, 33 + i * 7.6, 40 + (i * 37 % 100), 3); x.fillStyle = '#a9c6a4'; for (let i = 0; i < 6; i++) x.fillRect(120 + i * 9, 122 - (i * 13 % 34), 6, 13 + (i * 13 % 34)); x.fillStyle = '#0b141d'; x.fillRect(0, 138, 256, 12); x.fillStyle = '#5a7ea0'; for (let i = 0; i < 6; i++) x.fillRect(6 + i * 14, 141, 9, 6);
  SCR = new THREE.CanvasTexture(c); SCR.colorSpace = THREE.SRGBColorSpace; return SCR;
}
function vendTex() {
  if (VND) return VND; const c = document.createElement('canvas'); c.width = 192; c.height = 288; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 288); g.addColorStop(0, '#dfe8ee'); g.addColorStop(1, '#8fa2ae'); x.fillStyle = g; x.fillRect(0, 0, 192, 288);
  const col = ['#c0392b', '#2d6fb5', '#2f8f57', '#d9a420', '#6b4a9a', '#e3e3df', '#1f2a33']; for (let r = 0; r < 5; r++) { for (let i = 0; i < 7; i++) { x.fillStyle = col[(i * 3 + r * 2) % 7]; x.fillRect(10 + i * 25, 14 + r * 54, 15, 34); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(12 + i * 25, 18 + r * 54, 3, 26); } x.fillStyle = '#4b565e'; x.fillRect(0, 50 + r * 54, 192, 7); }
  VND = new THREE.CanvasTexture(c); VND.colorSpace = THREE.SRGBColorSpace; return VND;
}
