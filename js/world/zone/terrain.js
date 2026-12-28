// 지형: 높이 격자(2.5m) 하나에서 보이는 땅 · 충돌 · ground(x, z) 가 모두 나옴 (세 가지가 삼각형까지 똑같음)
//   땅 재질: 사진 5장을 묶음 텍스처(DataArrayTexture)로 올려, 픽셀마다 가장 센 두 장만 높이에 따라 섞음. 길 · 흙길 · 그늘 · 젖음은 그림판(mask)에 칠함
import * as THREE from 'three';
import { R } from '../../physics.js';
import { LITE } from '../../settings.js';
import { ss, lerp } from './noise.js';

export const TS = 2.5, TN = 273, TE = 340;   // 칸 크기 · 한 변 점 수 · 반지름(m)
const CH = 34, NC = 8;                        // 덩어리(칸 34개 = 85m) 8 × 8
export const HUV = `vec2 huv(vec2 p) { return (p + ${(TE + TS / 2).toFixed(3)}) / ${(TS * TN).toFixed(3)}; }`;   // 높이 그림 좌표
const BIO = new URL('../../../assets/bio/', import.meta.url).href;
export const bioUrl = (p) => BIO + p;
export const loadImage = (u) => new Promise((res, rej) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im)); im.onerror = () => rej(new Error('그림을 받지 못함: ' + u)); im.src = u; });

export class Terrain {
  constructor(bio, noise) {
    this.bio = bio; this.noise = noise; this.H = new Float32Array(TN * TN);
    for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) this.H[j * TN + i] = bio.h(noise, i * TS - TE, j * TS - TE);
    const m = LITE ? 1024 : 2048; this.M = m; this.m1 = new Uint8Array(m * m * 2);   // R 도로 · G 흙길
    const s = LITE ? 512 : 1024; this.S = s; this.m2 = new Uint8Array(s * s * 4);     // R 그늘(255 = 없음) · G 섞임(B 사진) · B 젖음 · A 풀 없음/그을림
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const o = (j * s + i) * 4; this.m2[o] = 255; }
  }
  idx(x, z) { return [Math.min(TN - 2, Math.max(0, Math.floor((x + TE) / TS))), Math.min(TN - 2, Math.max(0, Math.floor((z + TE) / TS)))]; }
  ground(x, z) {
    if (!(Math.abs(x) <= TE && Math.abs(z) <= TE)) return this.outer ? this.outer(x, z) : 0;
    const [i, j] = this.idx(x, z), H = this.H, k = j * TN + i, fx = (x + TE) / TS - i, fz = (z + TE) / TS - j;
    const a = H[k], b = H[k + 1], c = H[k + TN], d = H[k + TN + 1];
    return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }
  slope(x, z, e = 2.5) { const g = (a, b) => this.ground(a, b); return Math.hypot(g(x + e, z) - g(x - e, z), g(x, z + e) - g(x, z - e)) / (2 * e); }   // 기울기 (tan)
  // 네모 범위의 점마다
  each(x, z, r, f) {
    const i0 = Math.max(0, Math.ceil((x - r + TE) / TS)), i1 = Math.min(TN - 1, Math.floor((x + r + TE) / TS)), j0 = Math.max(0, Math.ceil((z - r + TE) / TS)), j1 = Math.min(TN - 1, Math.floor((z + r + TE) / TS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * TN + i, i * TS - TE, j * TS - TE);
  }
  // 평평한 자리: 가운데 r 은 높이 y, 둘레 bl 만큼 부드럽게 이어짐
  pad(x, z, r, bl = 12, y = null) {
    if (y == null) { let s = 0, w = 0; this.each(x, z, r, (k, px, pz) => { if (Math.hypot(px - x, pz - z) <= r) { s += this.H[k]; w++; } }); y = w ? s / w : this.ground(x, z); }
    this.each(x, z, r + bl, (k, px, pz) => { const d = Math.hypot(px - x, pz - z); if (d < r + bl) this.H[k] = lerp(y, this.H[k], ss(r, r + bl, d)); });
    return y;
  }
  bump(x, z, r, h, o = {}) {   // 둔덕(h>0) · 구덩이(h<0, 둘레 턱)
    const { sx = 1, rot = 0, rim = 0 } = o, c = Math.cos(rot), s = Math.sin(rot);
    this.each(x, z, r * Math.max(1, sx) * (rim ? 1.7 : 1), (k, px, pz) => {
      const dx = px - x, dz = pz - z, t = Math.hypot((dx * c - dz * s) / sx, dx * s + dz * c) / r;
      if (t < 1) this.H[k] += h * (1 - t * t) ** 2; if (rim && t > 0.6 && t < 1.7) this.H[k] += rim * Math.sin(Math.PI * (t - 0.6) / 1.1) ** 2;
    });
  }
  // ── 그림판 칠하기 ──
  paint1(x, z, r, ch, v = 255, soft = 0.4) { this._p(this.m1, this.M, 2, x, z, r, ch, v, soft, 1); }
  paint2(x, z, r, ch, v = 255, soft = 0.5) { this._p(this.m2, this.S, 4, x, z, r, ch, v, soft, ch === 0 ? -1 : 1); }   // 그늘(ch 0): 어두운 쪽이 남음
  _p(A, n, c, x, z, r, ch, v, soft, dir) {
    const k = n / (2 * TE), cx = (x + TE) * k - 0.5, cy = (z + TE) * k - 0.5, R0 = r * k, x0 = Math.max(0, Math.floor(cx - R0 - 1)), x1 = Math.min(n - 1, Math.ceil(cx + R0 + 1)), y0 = Math.max(0, Math.floor(cy - R0 - 1)), y1 = Math.min(n - 1, Math.ceil(cy + R0 + 1)), a = R0 * (1 - soft), b = Math.max(a + 0.7, R0 + 0.3);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d = Math.hypot(i - cx, j - cy); if (d >= b) continue; const w = d <= a ? 1 : 1 - (d - a) / (b - a), o = (j * n + i) * c + ch;
      if (dir > 0) A[o] = Math.max(A[o], v * w); else A[o] = Math.min(A[o], 255 - (255 - v) * w);
    }
  }
  cut1(x, z, r, ch, soft = 0.3) {   // 칠한 것 지우기 (길을 덮은 잔해)
    const n = this.M, k = n / (2 * TE), cx = (x + TE) * k - 0.5, cy = (z + TE) * k - 0.5, R0 = r * k, a = R0 * (1 - soft); for (let j = Math.max(0, Math.floor(cy - R0)); j <= Math.min(n - 1, cy + R0); j++) for (let i = Math.max(0, Math.floor(cx - R0)); i <= Math.min(n - 1, cx + R0); i++) { const d = Math.hypot(i - cx, j - cy); if (d < R0) { const o = (j * n + i) * 2 + ch; this.m1[o] *= d < a ? 0 : (d - a) / (R0 - a); } }
  }
  // 기울어진 네모 (건물 자리 · 광장)
  rect(which, x, z, w, d, rot, ch, v = 255, edge = 1) {
    const A = which === 1 ? this.m1 : this.m2, n = which === 1 ? this.M : this.S, c = which === 1 ? 2 : 4, k = n / (2 * TE), rr = Math.hypot(w, d) / 2 + edge, cs = Math.cos(rot), sn = Math.sin(rot);
    const x0 = Math.max(0, Math.floor((x - rr + TE) * k)), x1 = Math.min(n - 1, Math.ceil((x + rr + TE) * k)), y0 = Math.max(0, Math.floor((z - rr + TE) * k)), y1 = Math.min(n - 1, Math.ceil((z + rr + TE) * k)), dn = which === 2 && ch === 0;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const dx = (i + 0.5) / k - TE - x, dz = (j + 0.5) / k - TE - z, lx = Math.abs(dx * cs - dz * sn) - w / 2, lz = Math.abs(dx * sn + dz * cs) - d / 2, q = Math.max(lx, lz); if (q >= edge) continue;
      const t = q <= 0 ? 1 : 1 - q / edge, o = (j * n + i) * c + ch; if (dn) A[o] = Math.min(A[o], 255 - (255 - v) * t); else A[o] = Math.max(A[o], v * t);
    }
  }
  m1At(x, z, ch) { const n = this.M, i = Math.min(n - 1, Math.max(0, Math.floor((x + TE) / (2 * TE) * n))), j = Math.min(n - 1, Math.max(0, Math.floor((z + TE) / (2 * TE) * n))); return this.m1[(j * n + i) * 2 + ch] / 255; }
  m2At(x, z, ch) { const n = this.S, i = Math.min(n - 1, Math.max(0, Math.floor((x + TE) / (2 * TE) * n))), j = Math.min(n - 1, Math.max(0, Math.floor((z + TE) / (2 * TE) * n))); return this.m2[(j * n + i) * 4 + ch] / 255; }
  // B 사진이 섞이는 자리 (낮은 주파수 얼룩) — 길 · 건물을 칠하기 전에 한 번
  variation(f) { const s = this.S, k = 2 * TE / s; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.m2[(j * s + i) * 4 + 1] = Math.round(255 * Math.min(1, Math.max(0, f((i + 0.5) * k - TE, (j + 0.5) * k - TE)))); }

  addCollider(physics) {
    // Rapier 높이판: 열 우선 저장 (행 = z, 열 = x), 대각선 (x0,z1)–(x1,z0)
    const n = TN - 1, h = new Float32Array(TN * TN); for (let i = 0; i < TN; i++) for (let j = 0; j < TN; j++) h[i * TN + j] = this.H[j * TN + i];
    this.collider = physics.world.createCollider(R.ColliderDesc.heightfield(n, n, h, { x: 2 * TE, y: 1, z: 2 * TE }).setFriction(0.9)); return this.collider;
  }
  // ── 보이는 땅 ──
  async build(scene, { quality = 'medium', renderer }) {
    const [diff, nor] = await loadGround(this.bio, LITE || quality === 'low' ? 512 : 1024, renderer);
    const U = this.uniforms = {
      tGD: { value: diff }, tGN: { value: nor }, tM1: { value: dataTex(this.m1, this.M, THREE.RGFormat) }, tM2: { value: dataTex(this.m2, this.S, THREE.RGBAFormat) },
      gInv: { value: this.bio.size.map(v => 1 / v) }, gTint: { value: this.bio.tint.map((c, i) => new THREE.Color(c).multiplyScalar(1.12 * (this.bio.tk?.[i] ?? 1))) }, gRough: { value: this.bio.rough }, gWet: { value: this.bio.wet || 0 },
      gRock: { value: new THREE.Vector3(...(this.bio.rock || [0.17, 0.27, 0.12])) },
    };
    const mat = this.material = groundMaterial(U, quality);
    const g = this.group = new THREE.Group(); g.name = 'terrain'; scene.add(g);
    const I0 = chunkIndex(1), I1 = chunkIndex(2), I2 = chunkIndex(LITE ? 6 : 4); this.chunks = [];
    for (let cj = 0; cj < NC; cj++) for (let ci = 0; ci < NC; ci++) {
      const { pos, nrm, lo, hi } = this.chunkVerts(ci, cj), P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(nrm, 3, true), geo = [I0, I1, I2].map(ix => { const q = new THREE.BufferGeometry(); q.setAttribute('position', P); q.setAttribute('normal', N); q.setIndex(ix); return q; });
      const w = CH * TS, cx = ci * w - TE + w / 2, cz = cj * w - TE + w / 2, sp = new THREE.Sphere(new THREE.Vector3(cx, (lo + hi) / 2, cz), Math.hypot(w * 0.71, (hi - lo) / 2 + 1)); geo.forEach(q => { q.boundingSphere = sp; q.boundingBox = new THREE.Box3(new THREE.Vector3(cx - w / 2, lo - 1.5, cz - w / 2), new THREE.Vector3(cx + w / 2, hi, cz + w / 2)); });
      const m = new THREE.Mesh(geo[0], mat); m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; m.userData.static = m.userData.noCull = true; m.userData.geo = geo; g.add(m); this.chunks.push({ m, geo, cx, cz, l: 0 });
    }
    if (this.outer) g.add(this.ring(mat));
    this.D0 = LITE ? 62 : quality === 'high' ? 150 : 110;
    return this;
  }
  chunkVerts(ci, cj) {
    const n = CH + 1, tot = n * n + 4 * n, pos = new Float32Array(tot * 3), nrm = new Int8Array(tot * 3), H = this.H; let lo = 1e9, hi = -1e9;
    const at = (i, j) => H[Math.min(TN - 1, Math.max(0, j)) * TN + Math.min(TN - 1, Math.max(0, i))];
    const put = (v, i, j, dy) => { const h = at(i, j) - dy, nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), ny = 2 * TS, l = Math.hypot(nx, ny, nz); pos.set([i * TS - TE, h, j * TS - TE], v * 3); nrm.set([nx / l * 127, ny / l * 127, nz / l * 127], v * 3); if (!dy) { lo = Math.min(lo, h); hi = Math.max(hi, h); } };
    const I = ci * CH, J = cj * CH; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) put(j * n + i, I + i, J + j, 0);
    const b = n * n, sk = 1.6; for (let k = 0; k < n; k++) { put(b + k, I + k, J, sk); put(b + n + k, I + k, J + CH, sk); put(b + 2 * n + k, I, J + k, sk); put(b + 3 * n + k, I + CH, J + k, sk); }
    return { pos, nrm, lo, hi };
  }
  update(cam) { const D = this.D0; for (const c of this.chunks) { const d = Math.max(0, Math.hypot(c.cx - cam.x, c.cz - cam.z) - 45), l = d < D ? 0 : d < D * 2.2 ? 1 : 2; if (l !== c.l) { c.l = l; c.m.geometry = c.geo[l]; } } }
  // 맵 밖 (±1088m): 성긴 격자. 안쪽 테두리는 높이 격자와 맞물림
  ring(mat) {
    const S = 34, n = 32, pos = [], idx = [], map = new Map(), V = (i, j) => { const k = i * 100 + j; if (!map.has(k)) { map.set(k, pos.length / 3); const x = i * S, z = j * S, e = Math.max(Math.abs(i), Math.abs(j)) === 10; pos.push(x, (e ? this.ground(x * 0.9999, z * 0.9999) - 0.25 : this.outer(x, z)), z); } return map.get(k); };
    for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) { if (i >= -10 && i < 10 && j >= -10 && j < 10) continue; const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), d = V(i + 1, j + 1); idx.push(a, c, b, c, d, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.userData.static = m.userData.noCull = true; m.receiveShadow = false; return m;
  }
  // 풀 · 물이 읽는 높이 그림 (16비트 실수: 모든 기기에서 부드럽게 읽힘)
  heightTexture() {
    if (this._ht) return this._ht; const d = new Uint16Array(TN * TN), h = THREE.DataUtils.toHalfFloat; for (let i = 0; i < d.length; i++) d[i] = h(this.H[i]);
    const t = new THREE.DataTexture(d, TN, TN, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return this._ht = t;
  }
  // 작전 지도 바탕: 언덕 그늘 + 환경 색 + 물
  mapImage(px = 512) {
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), im = x.createImageData(px, px), d = im.data, C = this.bio.map.map(v => new THREE.Color(v).convertLinearToSRGB()), wy = this.waterY; let lo = 1e9, hi = -1e9; for (const v of this.H) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
      const X = (i + 0.5) / px * 2 * TE - TE, Z = (j + 0.5) / px * 2 * TE - TE, h = this.ground(X, Z), gx = this.ground(X + 2, Z) - this.ground(X - 2, Z), gz = this.ground(X, Z + 2) - this.ground(X, Z - 2);
      const t = (h - lo) / Math.max(1, hi - lo), sh = Math.min(1.35, Math.max(0.55, 1 - (gx + gz) * 0.16)), ct = hi - lo > 6 && Math.abs(((h / 4) % 1 + 1) % 1 - 0.5) > 0.47 ? 0.86 : 1, o = (j * px + i) * 4; let r = lerp(C[0].r, C[1].r, t), g = lerp(C[0].g, C[1].g, t), b = lerp(C[0].b, C[1].b, t);
      const wet = wy != null && h < wy - 0.02; if (wet) { r = 0.2; g = 0.3; b = 0.36; } const q = wet ? 1 : sh * ct; d[o] = r * q * 255; d[o + 1] = g * q * 255; d[o + 2] = b * q * 255; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); return { canvas: c, e: TE };
  }
}

function chunkIndex(st) {
  const n = CH + 1, a = [], b = n * n; const v = (i, j) => Math.min(CH, j) * n + Math.min(CH, i);
  for (let j = 0; j < CH; j += st) for (let i = 0; i < CH; i += st) { const p = v(i, j), q = v(i + st, j), r = v(i, j + st), s = v(i + st, j + st); a.push(p, r, q, r, s, q); }
  for (let k = 0; k < CH; k += st) { const e = Math.min(CH, k + st);   // 치마 (덩어리 사이 틈 가림)
    a.push(k, e, b + k, e, b + e, b + k); a.push(CH * n + k, b + n + k, CH * n + e, CH * n + e, b + n + k, b + n + e); a.push(k * n, b + 2 * n + k, e * n, e * n, b + 2 * n + k, b + 2 * n + e); a.push(k * n + CH, e * n + CH, b + 3 * n + k, e * n + CH, b + 3 * n + e, b + 3 * n + k); }
  return new THREE.BufferAttribute(new Uint16Array(a), 1);
}
function dataTex(a, n, fmt) { const t = new THREE.DataTexture(a, n, n, fmt); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

async function loadGround(bio, size, renderer) {
  const n = bio.g.length, mk = async (ext, srgb) => {
    const ims = await Promise.all(bio.g.map(k => loadImage(BIO + 'ground/' + k + ext))), a = new Uint8Array(size * size * 4 * n), c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
    if (srgb) { const s = document.createElement('canvas'); s.width = s.height = 8; const q = s.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; bio.gAvg = ims.map((im, i) => { q.drawImage(im, 0, 0, 8, 8); const d = q.getImageData(0, 0, 8, 8).data, c = new THREE.Color(0, 0, 0), o = new THREE.Color(); for (let j = 0; j < 256; j += 4) c.add(o.setRGB(d[j] / 255, d[j + 1] / 255, d[j + 2] / 255, THREE.SRGBColorSpace)); return c.multiplyScalar(1 / 64).multiply(o.set(bio.tint[i]).multiplyScalar(1.12 * (bio.tk?.[i] ?? 1))); }); }   // 땅 평균색: 풀 밑동이 같은 색
    ims.forEach((im, i) => { x.drawImage(im, 0, 0, size, size); a.set(x.getImageData(0, 0, size, size).data, size * size * 4 * i); });
    const t = new THREE.DataArrayTexture(a, size, size, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(LITE ? 2 : 8, renderer?.capabilities.getMaxAnisotropy() || 1); t.needsUpdate = true;
    if (LITE) t.onUpdate = () => { t.onUpdate = null; t.image.data = null; };   // 올린 뒤 CPU 사본 버림
    return t;
  };
  return [await mk('.webp', true), await mk('_n.jpg', false)];
}

export const GNOISE = `
  float gh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float gvn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }`;

function groundMaterial(U, quality) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }), HQ = !LITE && quality !== 'low';
  m.name = 'zoneGround'; m.customProgramCacheKey = () => 'zoneGround' + (HQ ? 1 : 0);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW; varying vec3 vGN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGW = position; vGN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      varying vec3 vGW; varying vec3 vGN; uniform sampler2DArray tGD, tGN; uniform sampler2D tM1, tM2; uniform float gInv[5], gRough[5], gWet; uniform vec3 gTint[5], gRock;
      ${GNOISE}
      vec3 gCol; float gRgh; vec3 gNrm;
      void gLayer(int i, vec2 p, vec2 dx, vec2 dy, vec3 N, float mac, out vec3 c, out vec3 pn, out float h) {
        float s = gInv[i]; vec3 T = vec3(1, 0, 0), B = vec3(0, 0, -1); vec2 q = p, ax = dx, ay = dy;
        if (i == 2 && N.y < 0.86) {   // 비탈 바위: 옆에서 본 사진
          vec3 dX = dFdx(vGW), dY = dFdy(vGW);
          if (abs(N.x) > abs(N.z)) { q = vGW.zy; ax = dX.zy; ay = dY.zy; T = vec3(0, 0, 1); } else { q = vGW.xy; ax = dX.xy; ay = dY.xy; T = vec3(1, 0, 0); }
          B = vec3(0, -1, 0);
        }
        q *= s; ax *= s; ay *= s;
        c = textureGrad(tGD, vec3(q, float(i)), ax, ay).rgb; vec3 n3 = textureGrad(tGN, vec3(q, float(i)), ax, ay).rgb;
        ${HQ ? `{ mat2 r = mat2(0.7986, -0.6018, 0.6018, 0.7986) * 0.31; vec2 q2 = r * q + 3.7; vec3 c2 = textureGrad(tGD, vec3(q2, float(i)), r * ax, r * ay).rgb; c = mix(c, c2, 0.28 + 0.3 * mac); }` : ''}
        c *= gTint[i]; n3.xy = n3.xy * 2.0 - 1.0; pn = T * n3.x + B * n3.y; h = n3.z;
      }`)
      .replace('#include <map_fragment>', `
      {
        vec2 muv = (vGW.xz + ${TE.toFixed(1)}) / ${(2 * TE).toFixed(1)}; vec3 N = normalize(vGN); vec2 p = vGW.xz, dx = dFdx(p), dy = dFdy(p);
        float inside = step(0.0, muv.x) * step(muv.x, 1.0) * step(0.0, muv.y) * step(muv.y, 1.0);
        vec2 m1 = texture2D(tM1, muv).rg * inside; vec4 m2 = mix(vec4(1.0, 0.35, 0.0, 0.0), texture2D(tM2, muv), inside);
        float mac = gvn(p * 0.045) * 0.6 + gvn(p * 0.19 + 7.0) * 0.4, fine = gvn(p * 1.7);
        float w[5]; float rd = smoothstep(0.42, 0.62, m1.r + (fine - 0.5) * 0.35 * step(0.02, m1.r)), tr = smoothstep(0.3, 0.72, m1.g + (mac * 0.5 + fine * 0.5 - 0.5) * 0.7 * step(0.02, m1.g)) * (1.0 - rd);
        float rk = smoothstep(gRock.x, gRock.y, 1.0 - N.y + (mac - 0.5) * gRock.z) * (1.0 - rd) * (1.0 - tr * 0.7), rest = max(0.0, 1.0 - rd - tr - rk), vb = smoothstep(0.28, 0.72, m2.g + (fine - 0.5) * 0.35 + (mac - 0.5) * 0.25);
        w[4] = rd; w[3] = tr; w[2] = rk; w[1] = rest * vb; w[0] = rest * (1.0 - vb);
        int a = 0, b = 0; float wa = -1.0, wb = -1.0;
        for (int i = 0; i < 5; i++) { float v = w[i]; if (v > wa) { wb = wa; b = a; wa = v; a = i; } else if (v > wb) { wb = v; b = i; } }
        vec3 ca, cb, na, nb; float ha, hb; gLayer(a, p, dx, dy, N, mac, ca, na, ha); gCol = ca; gNrm = na; gRgh = gRough[a]; float hg = ha;
        if (wb > 0.03) {
          gLayer(b, p, dx, dy, N, mac, cb, nb, hb); float t = wb / (wa + wb), qa = ha * 0.55 + (1.0 - t), qb = hb * 0.55 + t, mx = max(qa, qb) - 0.3; qa = max(qa - mx, 0.0); qb = max(qb - mx, 0.0); float k = qb / (qa + qb);
          gCol = mix(gCol, cb, k); gNrm = mix(gNrm, nb, k); gRgh = mix(gRgh, gRough[b], k); hg = mix(hg, hb, k);
        }
        gCol *= 0.8 + 0.42 * mac;                                            // 넓은 얼룩: 반복 무늬 숨김
        float dist = length(vGW - cameraPosition), sh0 = m2.r; ${LITE ? '' : 'sh0 = mix(mix(1.0, sh0, 0.45), sh0, smoothstep(45.0, 62.0, dist));'}
        gCol *= sh0; float sc = smoothstep(0.55, 1.0, m2.a); gCol = mix(gCol, gCol * vec3(0.2, 0.19, 0.18), sc * 0.85);   // 나무 그늘 · 그을음
        float wet = clamp(m2.b + gWet * (0.35 + 0.65 * smoothstep(0.45, 0.75, mac)), 0.0, 1.0), pud = smoothstep(0.72, 0.95, wet + (0.5 - hg) * 0.6 + (mac - 0.5) * 0.5) * smoothstep(0.985, 0.998, N.y);
        gCol *= 1.0 - 0.38 * wet; gRgh = mix(gRgh, gRgh * 0.62, wet); gCol *= 1.0 - 0.35 * pud; gRgh = mix(gRgh, 0.07, pud); gNrm *= (1.0 - pud) * ${HQ ? '1.05' : '0.9'};
        diffuseColor.rgb = gCol;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRgh;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(normalize(vGN) + gNrm), 0.0)).xyz);');
  };
  return m;
}
