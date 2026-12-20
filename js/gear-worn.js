// 입은 장비 (구운 파일): 장비 입혀 보기(gear-fit.html)에서 맞춘 결과를 미리 구워 둔 것을 불러 병사 뼈대에 바로 붙임
//   - 모양·사진 투영 가중치·면: assets/gear/<key>.bin (장비 시트와 같은 파일)
//   - 체형별 입힌 위치(기본 자세)·뼈 가중치 + 드러나는 피부 조각: assets/gear/worn/<build>.bin (.json)
//   - 텍스처: assets/gear/worn/<key>.jpg (사진에서 쓰는 칸만 잘라 줄인 것), 재질 팔레트 pal.jpg
// 런타임에 피부 층을 만들거나 몸에 맞추는 계산이 없어서 몇 초 → 수백 ms
import * as THREE from 'three';

export const GEAR_VS = `#include <skinning_pars_vertex>
attribute vec3 p0; attribute vec3 w0; attribute vec3 w1; attribute float inr;
varying vec3 vP; varying vec3 vWN; varying vec3 vW0; varying vec3 vW1; varying float vIn;
void main() {
  vP = p0; vW0 = w0; vW1 = w1; vIn = inr;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  vWN = normalize(mat3(modelMatrix) * objectNormal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
}`;
export const GEAR_FS = `uniform sampler2D map; uniform sampler2D pal; uniform vec4 A[6]; uniform vec4 B[6]; uniform vec4 sw; uniform float swS; uniform vec3 Ld; uniform vec4 sw2; uniform float sw2S; uniform float bright;
varying vec3 vP; varying vec3 vWN; varying vec3 vW0; varying vec3 vW1; varying float vIn;
vec3 shot(int i) { vec2 uv = vec2(dot(A[i].xyz, vP) + A[i].w, dot(B[i].xyz, vP) + B[i].w); return texture2D(map, vec2(uv.x, 1.0 - uv.y)).rgb; }
float mr(float x) { return 1.0 - abs(1.0 - mod(x, 2.0)); }
vec3 sw2s(vec2 a) { vec2 t = sw2.xy + vec2(mr(a.x), mr(a.y)) * sw2.zw; return texture2D(map, vec2(t.x, 1.0 - t.y)).rgb; }
vec3 sws(vec2 a) { vec2 t = sw.xy + vec2(mr(a.x), mr(a.y)) * sw.zw; return texture2D(pal, vec2(t.x, 1.0 - t.y)).rgb; }
void main() {
  vec3 n = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0);
  float w[6]; w[0] = vW0.x; w[1] = vW0.y; w[2] = vW0.z; w[3] = vW1.x; w[4] = vW1.y; w[5] = vW1.z;
  vec3 c = vec3(0.0); float ws = 0.0;
  for (int i = 0; i < 6; i++) { float k = w[i] * w[i]; if (k > 0.0001) { c += k * shot(i); ws += k; } }
  vec3 b = pow(abs(n), vec3(4.0)); b /= (b.x + b.y + b.z);
  vec3 s = sws(vP.zy / swS) * b.x + sws(vP.xz / swS) * b.y + sws(vP.xy / swS) * b.z;
  vec3 col = mix(s, c / max(ws, 1e-5), smoothstep(0.0, 0.06, ws));
  if (vIn > 0.001) { vec3 q = sw2s(vP.zy / sw2S) * b.x + sw2s(vP.xz / sw2S) * b.y + sw2s(vP.xy / sw2S) * b.z; col = mix(col, q, vIn); }
  float sh = 0.72 + 0.38 * max(dot(n, Ld), 0.0) + 0.06 * n.y;
  if (!gl_FrontFacing) sh *= 0.42;   // 옷 안쪽 면 (밑단 속·접힌 곳)은 그늘 → 접힌 곳이 찢어진 밝은 조각처럼 안 보임
  gl_FragColor = vec4(col * sh * bright, 1.0);
}`;

// 바지 안쪽(사타구니 쪽 다리 안쪽면): 어느 사진에도 안 보여 팔레트·옆 사진 주머니가 늘어져 비치던 곳 → 같은 사진의 앞 허벅지 맨 원단(주머니 없는 곳)으로 덮음
//   rect = 원본 사진(2720×1530) 안 조각 (0~1, 왼쪽 위 기준), size = 조각 한 장의 실제 크기(m) — 사진 1px ≈ 1.6mm
export const INNER = { pants: { rect: [395 / 2720, 190 / 1530, 75 / 2720, 90 / 1530], size: 0.12 } };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function innerLeg(P0, N0, nv, crotch) {   // 장비 좌표에서 다리 안쪽을 보는 면 (0~1)
  const w = new Float32Array(nv);
  for (let i = 0; i < nv; i++) {
    const x = P0[i * 3], y = P0[i * 3 + 1], ax = Math.abs(x), sx = Math.sign(x) || 1, nx = N0[i * 3] * sx, ny = N0[i * 3 + 1];
    const toward = sm(-0.15, -0.5, nx) * sm(0.13, 0.09, ax);                                  // 가운데를 보는 다리 안쪽
    const cap = sm(-0.2, -0.6, ny) * sm(0.07, 0.04, ax) * sm(crotch - 0.12, crotch - 0.05, y);   // 가랑이 밑
    const mid = sm(0.07, 0.045, ax) * sm(crotch + 0.04, crotch + 0.01, y);                      // 두 다리 사이 (앞 사진에선 배경이 비치던 곳)
    w[i] = Math.max(Math.max(toward, cap) * sm(crotch + 0.04, crotch - 0.01, y), mid) * sm(0.04, 0.09, y);
  }
  return w;
}
export function normalsOf(P, idx) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals(); return g.attributes.normal.array;
}
export function flipIdx(idx) { const o = idx.slice(); for (let f = 0; f < o.length; f += 3) { const t = o[f + 1]; o[f + 1] = o[f + 2]; o[f + 2] = t; } return o; }
// 윤곽으로 깎은 덩어리라 막혀 있던 밑단·허리 뚜껑 뜯기: 바닥(y < open[0])에서 아래를 보는 면, 꼭대기(y > open[1])에서 위를 보는 면 (m)
export function openCaps(P0, idx, open) {
  const N0 = normalsOf(P0.slice(), idx), keep = [];
  for (let t = 0; t < idx.length; t += 3) {
    let ny = 0, y0 = 1e9, y1 = -1e9;
    for (let k = 0; k < 3; k++) { const y = P0[idx[t + k] * 3 + 1]; ny += N0[idx[t + k] * 3 + 1]; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    ny /= 3;
    if ((y1 < open[0] && ny < -0.6) || (open[1] > 0 && y0 > open[1] && ny > 0.6)) continue;
    keep.push(idx[t], idx[t + 1], idx[t + 2]);
  }
  return new (idx.constructor)(keep);
}

const texLoader = new THREE.TextureLoader();
export const loadTex = (u) => new Promise((ok, no) => texLoader.load(u, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));
// 장비 시트 파일 (<key>.json/.bin): 모양 · 사진 가중치 · 면
export async function loadGearSrc(key, base = 'assets/gear/') {
  const [meta, buf] = await Promise.all([fetch(`${base}${key}.json`).then(r => r.json()), fetch(`${base}${key}.bin`).then(r => r.arrayBuffer())]);
  const nv = meta.nv, nf = meta.nf;
  const pos = new Float32Array(buf, 0, nv * 3).slice(), w = new Uint8Array(buf, nv * 12, nv * 6);
  const io = nv * 12 + nv * 6, idx = meta.idx16 ? new Uint16Array(buf.slice(io, io + nf * 6)) : new Uint32Array(buf.slice(io, io + nf * 12));
  const w0 = new Uint8Array(nv * 3), w1 = new Uint8Array(nv * 3);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { w0[i * 3 + k] = w[i * 6 + k]; w1[i * 3 + k] = w[i * 6 + 3 + k]; }
  return { key, meta, pos, idx, w0, w1 };
}
// tx: 줄인 텍스처(tools/gear_tex.py)의 보기별 위치 { v: {F: [sx, ox, sy, oy], …}, inner, sw } → 투영 식을 새 그림 기준으로 바꿈 (없으면 원본 사진)
export function gearMaterial(meta, map, pal, tx = null) {
  const A = [], B = [];
  for (let i = 0; i < 6; i++) {
    const v = meta.views[i], t = v && tx ? tx.v[v.name] : [1, 0, 1, 0];
    A.push(v ? new THREE.Vector4(v.A[0] * t[0], v.A[1] * t[0], v.A[2] * t[0], v.A[3] * t[0] + t[1]) : new THREE.Vector4());
    B.push(v ? new THREE.Vector4(v.B[0] * t[2], v.B[1] * t[2], v.B[2] * t[2], v.B[3] * t[2] + t[3]) : new THREE.Vector4());
  }
  const inn = INNER[meta.key], r = inn ? (tx ? tx.inner : inn.rect) : [0, 0, 0, 0];
  return new THREE.ShaderMaterial({ vertexShader: GEAR_VS, fragmentShader: GEAR_FS, uniforms: {
    map: { value: map }, pal: { value: pal }, A: { value: A }, B: { value: B }, sw: { value: new THREE.Vector4(...(tx ? tx.sw : meta.swatch)) }, swS: { value: meta.swatchSize },
    Ld: { value: new THREE.Vector3(-0.45, 0.65, -0.6).normalize() }, sw2: { value: new THREE.Vector4(...r) }, sw2S: { value: inn ? inn.size : 1 }, bright: { value: 1 } } });
}

// ───── 구운 파일 불러오기 ─────
// tpl: loadSoldierTemplate 결과 (layerCtx 의 뼈대·묶음 행렬에 붙임). 돌려주는 group 을 tpl.layerCtx.root 에 붙이면 됨
const srcCache = new Map(), texCache = new Map();
const uvCache = {}, litMats = {};
// 저면수 단계: 단계 0(원래)·1·2 의 geometry 가 정점 버퍼를 함께 씀. 복제(SkeletonUtils.clone)해도 geometry 는 공유되므로 geometry → 단계 목록으로 찾음
const LODS = new WeakMap();
export function wornLodCount(root) { let n = 1; root.traverse(o => { const l = o.geometry && LODS.get(o.geometry); if (l) n = Math.max(n, l.length); }); return n; }
export function registerLods(lods) { for (const g of lods) LODS.set(g, lods); }
export const wornLods = (g) => LODS.get(g) || null;
// 병사별 차림: 조끼 있음/없음 + 장비 종류별 다시 칠하기 (GEAR_ID 순서, [r, g, b, 정도] · 천 결의 명암은 남김)
export const GEAR_ID = { bala: 0, shirt: 1, vest: 2, glove: 3, pants: 4, boot: 5 };
const VARIANTS = new WeakMap();
// swap: 면 목록에서 조끼를 아예 뺌 (피격 파손이 없는 아이패드판). 파손이 있는 판은 면 번호가 그대로여야 해서 셰이더에서 조끼 조각만 버림
export function wornHook(sh, U) {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float gid; varying float vGid;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGid = gid;');
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec4 uTint[6]; uniform float uVest; varying float vGid;\nvoid main() {\n  if (uVest < 0.5 && abs(vGid - 2.0) < 0.5) discard;')
    .replace('#include <map_fragment>', '#include <map_fragment>\n  { int gi = int(vGid + 0.5); vec4 t = vec4(0.0); for (int i = 0; i < 6; i++) if (i == gi) t = uTint[i];\n    float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = mix(diffuseColor.rgb, t.rgb * (0.35 + 3.0 * l), t.w); }');
}
export function dressWorn(root, { vest = true, tint, swap = false }) {
  root.traverse(o => {
    if (!o.isSkinnedMesh || o.userData.key !== 'cloth') return;
    const v = VARIANTS.get(o.geometry), cut = !vest && swap && v;
    if (cut) o.geometry = v.noVest;
    const U = { uTint: { value: tint }, uVest: { value: vest || cut ? 1 : 0 } }, m = o.material.clone();
    m.onBeforeCompile = (sh) => wornHook(sh, U);
    m.customProgramCacheKey = () => 'wornTint';
    m.userData.wornU = U;
    o.material = m;
  });
}
export function setWornLod(root, level) {
  root.traverse(o => { const l = o.isSkinnedMesh && LODS.get(o.geometry); if (l) o.geometry = l[Math.min(level, l.length - 1)]; });
}
// lit: 구운 아틀라스 + 일반 재질 (게임·조명용), atlasSize: 2048 | 1024 (폰·아이패드)
export async function loadWorn(tpl, build, { base = 'assets/gear/', skinMaterial = null, onStep = null, lit = false, atlasSize = 2048 } = {}) {
  const c = tpl.layerCtx, t0 = performance.now();
  const [man, buf] = await Promise.all([fetch(`${base}worn/${build}.json`).then(r => { if (!r.ok) throw new Error('구운 장비 없음: ' + build); return r.json(); }), fetch(`${base}worn/${build}.bin`).then(r => r.arrayBuffer())]);
  const keys = [...new Set(man.items.map(it => it.key))];
  if (!lit && !texCache.has('pal')) texCache.set('pal', loadTex(`${base}worn/pal.jpg`));
  for (const k of keys) {
    if (!srcCache.has(k)) srcCache.set(k, loadGearSrc(k, base));
    if (!lit && !texCache.has(k)) texCache.set(k, loadTex(`${base}worn/${k}.jpg`));
  }
  const pal = lit ? null : await texCache.get('pal');
  // 뼈 이름 → 이 뼈대의 번호 (없는 해부 뼈는 이어진 믹사모 뼈로)
  const bones = c.skeleton.bones, byName = new Map(bones.map((b, i) => [b.name, i]));
  const map = man.bones.map((n, i) => byName.has(n) ? byName.get(n) : byName.get(man.boneFallback[i]) ?? 0);
  const group = new THREE.Group(); group.name = 'wornGear';
  const mats = {};
  for (const it of lit ? [] : man.items) {
    const src = await srcCache.get(it.key), nv = src.meta.nv;
    if (!mats[it.key]) mats[it.key] = gearMaterial(src.meta, await texCache.get(it.key), pal, man.tex[it.key]);
    const q = new Int16Array(buf, it.pos, nv * 3), lo = it.lo, sc = it.sc, pos = new Float32Array(nv * 3);
    for (let i = 0; i < nv * 3; i++) pos[i] = lo[i % 3] + (q[i] + 32768) * sc[i % 3];
    const si8 = new Uint8Array(buf, it.si, nv * 4), si = new Uint16Array(nv * 4); for (let i = 0; i < nv * 4; i++) si[i] = map[si8[i]];
    const sw = new Uint8Array(buf, it.sw, nv * 4);
    let idx = src.idx; if (it.open) idx = openCaps(src.pos, idx, it.open); if (it.flip) idx = flipIdx(idx);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('p0', new THREE.BufferAttribute(src.pos, 3));
    g.setAttribute('w0', new THREE.BufferAttribute(src.w0, 3, true)); g.setAttribute('w1', new THREE.BufferAttribute(src.w1, 3, true));
    g.setAttribute('inr', new THREE.BufferAttribute(INNER[it.key] && it.crotch ? innerLeg(src.pos, normalsOf(src.pos.slice(), src.idx), nv, it.crotch) : new Float32Array(nv), 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    let mat = mats[it.key]; if (it.open) mat = mats[it.key + '+ds'] || (mats[it.key + '+ds'] = Object.assign(mat.clone(), { side: THREE.DoubleSide }));
    const m = new THREE.SkinnedMesh(g, mat);
    m.name = 'gear_' + it.key + (it.side || ''); m.userData.key = it.key; m.frustumCulled = false; m.castShadow = true;
    group.add(m); m.bind(c.skeleton, c.bindMatrix);
    onStep && onStep(it.key);
  }
  if (lit) {   // 게임용: 장비 7가지를 구운 텍스처(아틀라스) 한 장 + 일반 PBR 재질로 → 조명·그림자·야간 투시경에 반응, 그리기 호출 9 → 2
    const [uvm, uvb, atlas] = await Promise.all([uvCache.man || (uvCache.man = fetch(`${base}uv.json`).then(r => r.json())), uvCache.bin || (uvCache.bin = fetch(`${base}uv.bin`).then(r => r.arrayBuffer())),
      texCache.get('atlas' + atlasSize) || texCache.set('atlas' + atlasSize, loadTex(`${base}worn/${atlasSize >= 2048 ? 'atlas' : 'atlas_1k'}.jpg`).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })).get('atlas' + atlasSize)]);
    const [lodm, lodb] = await Promise.all([uvCache.lodm || (uvCache.lodm = fetch(`${base}lod.json`).then(r => r.ok ? r.json() : null).catch(() => null)),
      uvCache.lodb || (uvCache.lodb = fetch(`${base}lod.bin`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null))]);
    const NL = lodm && lodb ? 1 + lodm.levels.length : 1;
    const parts = { cloth: [], glass: [] };
    for (const it of man.items) {
      const src = await srcCache.get(it.key), nv = src.meta.nv, u = uvm.items[it.key];
      const q = new Int16Array(buf, it.pos, nv * 3), lo = it.lo, sc = it.sc, pos = new Float32Array(nv * 3);
      for (let i = 0; i < nv * 3; i++) pos[i] = lo[i % 3] + (q[i] + 32768) * sc[i % 3];
      const nrm = normalsOf(pos.slice(), it.flip ? flipIdx(src.idx) : src.idx);   // 원래 그물로 법선 → UV 이음매에서 끊기지 않음
      const si8 = new Uint8Array(buf, it.si, nv * 4), sw8 = new Uint8Array(buf, it.sw, nv * 4);
      const vmap = new Uint16Array(uvb, u.vmap, u.nv), uvq = new Uint16Array(uvb, u.uv, u.nv * 2), n = u.nv;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), P0 = new Float32Array(n * 3), UV = new Float32Array(n * 2), SI = new Uint16Array(n * 4), SW = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { const o = vmap[i];
        for (let k = 0; k < 3; k++) { P[i * 3 + k] = pos[o * 3 + k]; N[i * 3 + k] = nrm[o * 3 + k]; P0[i * 3 + k] = src.pos[o * 3 + k]; }
        for (let k = 0; k < 4; k++) { SI[i * 4 + k] = map[si8[o * 4 + k]]; SW[i * 4 + k] = sw8[o * 4 + k]; }
        UV[i * 2] = uvq[i * 2] / 65535; UV[i * 2 + 1] = uvq[i * 2 + 1] / 65535; }
      const idxs = [];
      for (let l = 0; l < NL; l++) {
        let idx = l === 0 ? new Uint16Array(uvb, u.idx, u.nf * 3) : new Uint16Array(lodb, lodm.items[it.key][l - 1].idx, lodm.items[it.key][l - 1].n);
        if (it.open) idx = openCaps(P0, idx, it.open); if (it.flip) idx = flipIdx(idx); idxs.push(idx);
      }
      parts[it.key === 'glass' ? 'glass' : 'cloth'].push({ P, N, UV, SI, SW, idxs, n, key: it.key });
      onStep && onStep(it.key);
    }
    for (const [name, list] of Object.entries(parts)) {
      if (!list.length) continue;
      const nt = list.reduce((a, p) => a + p.n, 0);
      const P = new Float32Array(nt * 3), N = new Float32Array(nt * 3), UV = new Float32Array(nt * 2), SI = new Uint16Array(nt * 4), SW = new Uint8Array(nt * 4);
      let v = 0;
      for (const p of list) { P.set(p.P, v * 3); N.set(p.N, v * 3); UV.set(p.UV, v * 2); SI.set(p.SI, v * 4); SW.set(p.SW, v * 4); v += p.n; }
      // gid: 장비 종류 번호 (병사마다 색을 다르게 칠할 때 씀)
      const G = new Float32Array(nt); { let o = 0; for (const p of list) { G.fill(GEAR_ID[p.key] ?? 0, o, o + p.n); o += p.n; } }
      const attrs = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 3), uv: new THREE.BufferAttribute(UV, 2),
        skinIndex: new THREE.BufferAttribute(SI, 4), skinWeight: new THREE.BufferAttribute(SW, 4, true), gid: new THREE.BufferAttribute(G, 1) };
      // 단계마다 면 목록만 다르고 정점 버퍼는 같은 것을 씀. 조끼 없는 차림은 면 목록에서 조끼만 뺀 것 (정점 버퍼 공유 → 메모리 거의 안 듦)
      const build = (skip) => {
        const lods = [];
        for (let l = 0; l < NL; l++) {
          const use = list.map(p => !skip.has(p.key)), ft = list.reduce((a, p, i) => a + (use[i] ? p.idxs[l].length : 0), 0), I = nt > 65535 ? new Uint32Array(ft) : new Uint16Array(ft);
          let vo = 0, f = 0; list.forEach((p, i) => { const ix = p.idxs[l]; if (use[i]) { for (let k = 0; k < ix.length; k++) I[f + k] = ix[k] + vo; f += ix.length; } vo += p.n; });
          const gl = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(attrs)) gl.setAttribute(k, a);
          gl.setIndex(new THREE.BufferAttribute(I, 1)); lods.push(gl);
        }
        for (const gl of lods) LODS.set(gl, lods);
        return lods;
      };
      const lods = build(new Set()), g = lods[0];
      if (name === 'cloth' && list.some(p => p.key === 'vest')) VARIANTS.set(g, { noVest: build(new Set(['vest']))[0] });
      const mat = litMats[name + atlasSize] || (litMats[name + atlasSize] = new THREE.MeshStandardMaterial(name === 'glass'
        ? { map: atlas, roughness: 0.3, metalness: 0.15 } : { map: atlas, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
      const m = new THREE.SkinnedMesh(g, mat);
      m.name = 'gear_' + name; m.userData.key = name; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
      group.add(m); m.bind(c.skeleton, c.bindMatrix);
    }
  }
  // 옷 밖으로 드러나는 피부 (눈구멍 · 아래팔): 피부 층 전체(수십 초) 대신 이 조각만
  if (man.skin) {
    const s = man.skin, n = s.nv, q = new Int16Array(buf, s.pos, n * 3), pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) pos[i] = s.lo[i % 3] + (q[i] + 32768) * s.sc[i % 3];
    const nrm = new Int8Array(buf, s.nrm, n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) N[i] = nrm[i] / 127;
    const si8 = new Uint8Array(buf, s.si, n * 4), si = new Uint16Array(n * 4); for (let i = 0; i < n * 4; i++) si[i] = map[si8[i]];
    const idx = s.idx32 ? new Uint32Array(buf.slice(s.idx, s.idx + s.nf * 12)) : new Uint16Array(buf.slice(s.idx, s.idx + s.nf * 6));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(buf, s.col, n * 3), 3, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, s.sw, n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    if (lit) {   // 피부 조각도 단계별 면 목록 (체형마다 worn/<체형>.lod.bin)
      const [lj, lb] = await Promise.all([fetch(`${base}worn/${build}.lod.json`).then(r => r.ok ? r.json() : null).catch(() => null), fetch(`${base}worn/${build}.lod.bin`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]);
      if (lj && lb) { const lods = [g]; for (const l of lj) { const gl = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) gl.setAttribute(k, g.attributes[k]);
        gl.setIndex(new THREE.BufferAttribute(l.idx32 ? new Uint32Array(lb, l.idx, l.n) : new Uint16Array(lb, l.idx, l.n), 1)); lods.push(gl); }
        for (const gl of lods) LODS.set(gl, lods); }
    }
    const m = new THREE.SkinnedMesh(g, skinMaterial || new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, metalness: 0, sheen: 0.15, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xffc4a8) }));
    m.name = 'gear_skin'; m.userData.key = 'skin'; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
    group.add(m); m.bind(c.skeleton, c.bindMatrix);
  }
  group.userData.ms = performance.now() - t0;
  return group;
}
