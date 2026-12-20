// 피격 파손 (사진 장비 병사): 군복에 구멍을 내고 그 속의 실제 근육·뼈·장기를 보여 줌 + 팔다리 절단면에 근육·뼈 단면
//   해부 층: assets/gear/anat/<체형>.bin (tools/bake_anat.mjs 로 미리 굽고 면 수를 줄인 것) — 게임 시작 뒤 뒤에서 불러옴
//   최적화
//     · 해부 층 정점 버퍼는 체형마다 한 벌을 모든 병사가 함께 씀. 다친 병사만 자기 면 목록(구멍 근처)을 가짐 → 그리는 면 수는 구멍 크기만큼
//     · 절단은 체형·절단 위치마다 한 번만 계산(옷 면 지우기 표시·근육 뼈 띠·단면)해 두고 병사끼리 나눠 씀. 정확한 찢긴 가장자리는 셰이더가 그림
//     · 구멍·절단은 같은 셰이더 하나 (병사마다 uniform 만 다름)
//   구멍은 묶음(기본 자세) 좌표의 원기둥(입구 → 몸 안쪽): 옷·피부는 입구 둘레를 버림(노이즈로 찢긴 모양, 둘레는 피에 젖음)
//     근육은 원기둥 안에서만 보이고, 근육 파손 반경 안은 버려 뼈가 보임, 뼈 파손 반경 안은 버려 속(골수·장기)이 보임
import * as THREE from 'three';
import { wornLods, registerLods, wornHook } from '../gear-worn.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const MAXH = 8, MAXC = 4;
const BONE = 0, MUSCLE = 1, ORGAN = 2;

// ───── 셰이더 조각 ─────
const GLSL = `uniform vec4 uHA[${MAXH}]; uniform vec4 uHB[${MAXH}]; uniform vec4 uHD[${MAXH}]; uniform int uHN;
uniform vec4 uCC[${MAXC}]; uniform vec4 uCD[${MAXC}]; uniform vec3 uCE[${MAXC}]; uniform vec3 uCF[${MAXC}]; uniform vec3 uCG[${MAXC}]; uniform int uCN;
float gh(float n) { return fract(sin(n) * 43758.5453); }
float gn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float n = dot(i, vec3(1.0, 57.0, 113.0));
  return mix(mix(mix(gh(n), gh(n + 1.0), f.x), mix(gh(n + 57.0), gh(n + 58.0), f.x), f.y), mix(mix(gh(n + 113.0), gh(n + 114.0), f.x), mix(gh(n + 170.0), gh(n + 171.0), f.x), f.y), f.z); }
float gnz(int i) { return 0.72 + 0.56 * gn(vBindP * clamp(1.5 / uHA[i].w, 9.0, 75.0) + float(i) * 7.3); }   // 큰 구멍은 크게 찢김 (자잘한 점 구멍 없이)
// 구멍 축(입구 → 안쪽 깊이 uHB.z)까지 거리: 옷 바로 밑이 아닌 몸속 근육·뼈까지 닿게
float gax(int i) { vec3 q = vBindP - uHA[i].xyz; float t = clamp(dot(q, uHD[i].xyz), 0.0, uHB[i].z); return length(q - uHD[i].xyz * t); }
float gsd(vec3 p, vec3 a, vec3 b) { vec3 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0); return length(p - a - ab * t); }
// 절단 i: 팔다리 안이면 (평면 너머 거리 - 찢긴 가장자리 노이즈), 밖이면 -1   (> 0 이면 떨어져 나간 쪽)
float gcut(int i, vec3 p) {
  vec3 C = uCC[i].xyz, n = uCD[i].xyz;
  float dl = min(min(gsd(p, C - n * 0.06, uCE[i]), gsd(p, uCE[i], uCF[i])), gsd(p, uCF[i], uCG[i]));
  if (dl > uCC[i].w || p.x * uCD[i].w < 0.004) return -1.0;
  return dot(p - C, n) + 0.006 + 0.024 * gn(p * 36.0 + float(i) * 3.1);
}
`;
const v4s = (n) => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }), v3s = (n) => ({ value: Array.from({ length: n }, () => new THREE.Vector3()) });
const makeU = () => ({ uHA: v4s(MAXH), uHB: v4s(MAXH), uHD: v4s(MAXH), uHN: { value: 0 }, uCC: v4s(MAXC), uCD: v4s(MAXC), uCE: v3s(MAXC), uCF: v3s(MAXC), uCG: v3s(MAXC), uCN: { value: 0 } });
function setCut(U, k, d) {
  U.uCC.value[k].set(d.C.x, d.C.y, d.C.z, d.R); U.uCD.value[k].set(d.n.x, d.n.y, d.n.z, d.sx);
  U.uCE.value[k].copy(d.ch[1]); U.uCF.value[k].copy(d.ch[2] || d.ch[1]); U.uCG.value[k].copy(d.ch[3] || d.ch[2] || d.ch[1]);
}
const vsBind = (bind) => (s) => (bind ? 'attribute vec3 aBind;\n' : '') + 'varying vec3 vBindP;\n' + s.replace('#include <begin_vertex>', `#include <begin_vertex>\n  vBindP = ${bind ? 'aBind' : 'position'};`);
// 같은 값의 uniform 묶음 (굳은 시체용: 병사가 다시 쓰여도 그 시체의 구멍·절단은 그대로)
function copyU(U) {
  if (!U) return null;
  const C = makeU();
  for (const k of Object.keys(U)) { const v = U[k].value; if (Array.isArray(v)) v.forEach((x, i) => C[k].value[i].copy(x)); else C[k].value = v; }
  return C;
}

// 옷·피부: 구멍·절단 너머는 버리고, 둘레는 피에 젖음.  gib: 떨어진 조각(절단 0번의 가까운 쪽을 버림)
//   bind: 정점의 묶음 좌표를 aBind 속성에서 읽음 (조각·굳은 시체처럼 미리 자세를 입힌 정적 메시)
function clothMat(base, U, gib = false, bind = gib) {
  const m = base.clone();
  m.userData.gm = { kind: 'cloth', base, U, gib };
  const WU = base.userData.wornU;   // 병사별 차림(색·조끼)
  m.onBeforeCompile = (sh) => {
    if (WU) wornHook(sh, WU);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = vsBind(bind)(sh.vertexShader);
    sh.fragmentShader = 'varying vec3 vBindP;\n' + GLSL + sh.fragmentShader.replace('void main() {', `void main() {
  float gSoak = 0.0, gIn = 0.0;
  ${gib ? `float cs = gcut(0, vBindP); if (cs < 0.0) discard; gSoak = 1.0 - smoothstep(0.0, 0.07, cs);` : `
  for (int i = 0; i < ${MAXC}; i++) { if (i >= uCN) break; float cs = gcut(i, vBindP); if (cs > 0.0) discard; if (cs > -1.0) gSoak = max(gSoak, 1.0 - smoothstep(0.0, 0.07, -cs)); }
  for (int i = 0; i < ${MAXH}; i++) { if (i >= uHN) break; vec3 q = vBindP - uHA[i].xyz; float tt = clamp(dot(q, uHD[i].xyz), 0.0, min(uHB[i].z, 0.07));
    float d = length(q - uHD[i].xyz * tt), r = uHA[i].w * gnz(i);   // 조끼 밑 셔츠처럼 겹친 옷도 함께 뚫림
    if (d < r) discard; gSoak = max(gSoak, 1.0 - smoothstep(r, r * 1.55 + 0.012, d));
    if (!gl_FrontFacing && length(q) < uHA[i].w * 3.0 + 0.14) gIn = 1.0; }   // 구멍으로 들여다보이는 몸 안쪽(옷 안감)은 붉은 살로 채움`}
`).replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.012, 0.008), gSoak * 0.9);\n  if (gIn > 0.5) diffuseColor.rgb = vec3(0.2, 0.018, 0.012) * (0.7 + 0.6 * gn(vBindP * 60.0));');
  };
  m.customProgramCacheKey = () => 'goreCloth' + gib + bind + (WU ? 'w' : '');
  return m;
}
// 해부 층 재질   mode 'hole': 구멍 원기둥 안만 · 'cut': 절단 평면 한쪽만 (U.uCC[0]·uCD[0], uCD.w 부호로 남는 쪽/떨어진 쪽) · 'plain'
function anatMat(mode, U = null, gib = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide });
  m.userData.gm = { kind: 'anat', mode, U, gib };
  m.onBeforeCompile = (sh) => {
    if (U) Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aL; varying float vL;\n' + vsBind(gib)(sh.vertexShader).replace('vBindP =', 'vL = aL; vBindP =');
    const main = mode === 'hole' ? `for (int i = 0; i < ${MAXC}; i++) { if (i >= uCN) break; if (gcut(i, vBindP) > 0.0) discard; }
  bool inC = false, inM = false, inB = false;
  for (int i = 0; i < ${MAXH}; i++) { if (i >= uHN) break; float d = gax(i), nz = gnz(i);
    if (d < uHA[i].w * nz * 1.6 + 0.008) inC = true; if (d < uHB[i].x * nz) inM = true; if (d < uHB[i].y * nz) inB = true; }
  if (!inC) discard;
  if (vL > 0.5 && vL < 1.5 && inM) discard;
  if (vL < 0.5 && inB) discard;
  float gBl = gn(vBindP * 45.0);`
      : mode === 'cut' ? `float t = dot(vBindP - uCC[0].xyz, uCD[0].xyz) * uCD[0].w;
  if (t > (vL < 0.5 ? 0.01 + 0.018 * gn(vBindP * 90.0) : 0.0)) discard;` : '';
    sh.fragmentShader = 'varying float vL; varying vec3 vBindP;\n' + (U ? GLSL : '') + sh.fragmentShader.replace('void main() {', 'void main() {\n' + main)
      .replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.rgb = pow(diffuseColor.rgb, vec3(2.2));            // 해부 색은 화면 색(sRGB)으로 구워져 있음
  { vec3 q = vBindP * 55.0; float nz = fract(sin(dot(floor(q), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    diffuseColor.rgb *= 0.78 + 0.34 * nz; }                         // 얼룩 (피·결)
  ${mode === 'hole' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.018, 0.012), vL < 0.5 ? 0.3 + 0.45 * gBl : 0.25 * gBl);   // 드러난 뼈·살은 피범벅' : ''}
  if (!gl_FrontFacing) diffuseColor.rgb *= vec3(0.5, 0.25, 0.22);  // 근육·뼈 속: 어두운 살`);
  };
  m.customProgramCacheKey = () => 'goreAnat' + mode + gib;
  return m;
}
const PLAIN = {}; const plainMat = () => PLAIN.m ??= anatMat('plain');

// ───── 체형별 해부 층 묶음 ─────
const fileCache = new Map();
export async function loadGoreKit(tpl, build, base = 'assets/gear/') {
  if (tpl.goreKit) return tpl.goreKit;
  if (!fileCache.has(build)) fileCache.set(build, Promise.all([fetch(`${base}anat/${build}.json`).then(r => r.json()), fetch(`${base}anat/${build}.bin`).then(r => r.arrayBuffer())]));
  const [man, buf] = await fileCache.get(build);
  const c = tpl.layerCtx, byName = new Map(c.skeleton.bones.map((b, i) => [b.name, i])), bmap = man.bones.map(n => byName.get(n) ?? 0);
  const order = [['bone', BONE], ['muscle', MUSCLE], ['organ', ORGAN]];
  let nt = 0, it = 0; for (const [k] of order) { nt += man.layers[k].nv; it += man.layers[k].nf * 3; }
  const P = new Float32Array(nt * 3), N = new Float32Array(nt * 3), C = new Uint8Array(nt * 3), SI = new Uint16Array(nt * 4), SW = new Uint8Array(nt * 4), LA = new Float32Array(nt), I = new Uint16Array(it);
  let vo = 0, io = 0;
  for (const [k, lay] of order) {
    const L = man.layers[k], n = L.nv, q = new Int16Array(buf, L.pos, n * 3), nr = new Int8Array(buf, L.nrm, n * 3), col = new Uint8Array(buf, L.col, n * 3), si = new Uint16Array(buf, L.si, n * 4), sw = new Uint8Array(buf, L.sw, n * 4);
    for (let i = 0; i < n * 3; i++) { P[vo * 3 + i] = L.lo[i % 3] + (q[i] + 32768) * L.sc[i % 3]; N[vo * 3 + i] = nr[i] / 127; }
    C.set(col, vo * 3); SW.set(sw, vo * 4); for (let i = 0; i < n * 4; i++) SI[vo * 4 + i] = bmap[si[i]];
    LA.fill(lay, vo, vo + n);
    const idx = L.idx32 ? new Uint32Array(buf, L.idx, L.nf * 3) : new Uint16Array(buf, L.idx, L.nf * 3);
    for (let i = 0; i < idx.length; i++) I[io + i] = idx[i] + vo;
    vo += n; io += idx.length;
  }
  const nf = it / 3, triC = new Float32Array(nf * 3), triL = new Uint8Array(nf);
  for (let f = 0; f < nf; f++) { for (let k = 0; k < 3; k++) { const v = I[f * 3 + k]; triC[f * 3] += P[v * 3] / 3; triC[f * 3 + 1] += P[v * 3 + 1] / 3; triC[f * 3 + 2] += P[v * 3 + 2] / 3; } triL[f] = LA[I[f * 3]]; }
  // 구멍 근처 면을 빨리 찾는 격자 (8cm 칸)
  const grid = { s: 0.08, o: [-1.5, -0.2, -1.5], cells: new Map() };
  for (let f = 0; f < nf; f++) { const k = Math.floor((triC[f * 3] - grid.o[0]) / grid.s) + Math.floor((triC[f * 3 + 1] - grid.o[1]) / grid.s) * 1024 + Math.floor((triC[f * 3 + 2] - grid.o[2]) / grid.s) * 1048576;
    let c = grid.cells.get(k); if (!c) grid.cells.set(k, c = []); c.push(f); }
  for (const [k, c] of grid.cells) grid.cells.set(k, Uint32Array.from(c));
  const attrs = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 3), color: new THREE.BufferAttribute(C, 3, true),
    skinIndex: new THREE.BufferAttribute(SI, 4), skinWeight: new THREE.BufferAttribute(SW, 4, true), aL: new THREE.BufferAttribute(LA, 1) };
  const kit = tpl.goreKit = { P, I, LA, triC, triL, nf, nv: nt, attrs, grid, mark: new Uint8Array(nf), J: c.P, cuts: new Map(), skel: c.skeleton, tpl };
  // 절단 자료는 쉬는 틈에 미리 (처음 절단 때 멈칫하지 않게)
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 60);
  const names = ['Leg', 'UpLeg', 'ForeArm', 'Arm'].flatMap(s => ['Left' + s, 'Right' + s]);
  const next = () => { if (!tpl.wornLods) return setTimeout(next, 500); const n = names.shift(); if (!n) return; try { cutData(kit, n); } catch (e) { console.warn('gore cut', n, e); } idle(next); };
  idle(next);
  return kit;
}
// 지울 면 번호 목록들을 뺀 면 목록
function keepIdx(idx, goneLists) {
  const nf = idx.length / 3, mark = new Uint8Array(nf); let ng = 0;
  for (const L of goneLists) for (let i = 0; i < L.length; i++) if (!mark[L[i]]) { mark[L[i]] = 1; ng++; }
  const out = new idx.constructor((nf - ng) * 3); let n = 0;
  for (let f = 0, t = 0; f < nf; f++, t += 3) if (!mark[f]) { out[n++] = idx[t]; out[n++] = idx[t + 1]; out[n++] = idx[t + 2]; }
  return out;
}
// 함께 쓰는 정점 버퍼는 두고 면 목록 버퍼만 지움
const disposeIdx = (g) => { for (const k of Object.keys(g.attributes)) g.deleteAttribute(k); g.dispose(); };
const kitGeo = (kit, idxArr) => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(kit.attrs)) g.setAttribute(k, a); g.setIndex(new THREE.BufferAttribute(idxArr, 1)); return g; };

// ───── 절단 위치 ─────
// 이름: Left/Right + Leg(정강이 30%) · UpLeg(넙다리 가운데) · ForeArm(아래팔 30%) · Arm(위팔 가운데)
export const CUT_SEGS = { Leg: ['Leg'], UpLeg: ['UpLeg', 'Leg'], ForeArm: ['ForeArm'], Arm: ['Arm', 'ForeArm'] };
function cutDef(J, name) {
  const side = name.startsWith('Left') ? 'Left' : 'Right', seg = name.slice(side.length), g = (n) => J[side + n] ? J[side + n].clone() : null;
  let a, b, t, ch, R, rig, end, r;
  if (seg === 'Leg' || seg === 'UpLeg') {
    const toe = g('Toe_End') || g('ToeBase') || g('Foot').add(V(0, -0.05, 0.16));
    if (seg === 'Leg') { a = g('Leg'); b = g('Foot'); t = 0.3; R = 0.15; rig = 'Leg'; r = 0.062; } else { a = g('UpLeg'); b = g('Leg'); t = 0.5; R = 0.19; rig = 'UpLeg'; r = 0.08; }
    end = 'Foot';
    const C = a.clone().lerp(b, t);
    ch = seg === 'Leg' ? [C, b, toe] : [C, b, g('Foot'), toe];
  } else {
    const hand = g('Hand'), tip = g('HandMiddle4') || hand.clone().add(hand.clone().sub(g('ForeArm')).normalize().multiplyScalar(0.19));
    if (seg === 'ForeArm') { a = g('ForeArm'); b = hand; t = 0.3; R = 0.115; rig = 'ForeArm'; r = 0.045; } else { a = g('Arm'); b = g('ForeArm'); t = 0.5; R = 0.125; rig = 'Arm'; r = 0.052; }
    end = 'Hand';
    const C = a.clone().lerp(b, t);
    ch = seg === 'ForeArm' ? [C, b, tip] : [C, b, hand, tip];
  }
  const n = b.clone().sub(a).normalize(), sx = Math.sign(a.x) || 1;
  return { name, side, seg, C: ch[0], n, ch, R, sx, rig: 'mixamorig' + side + rig, end: side + end, r, drop: CUT_SEGS[seg].map(s => side + s) };
}
function distChain(x, y, z, d) {
  let best = 1e9; const ch = [d.C.clone().addScaledVector(d.n, -0.06), ...d.ch.slice(1)];
  for (let i = 0; i < ch.length - 1; i++) { const a = ch[i], b = ch[i + 1], abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, l2 = abx * abx + aby * aby + abz * abz;
    let t = ((x - a.x) * abx + (y - a.y) * aby + (z - a.z) * abz) / l2; t = Math.max(0, Math.min(1, t));
    const dx = x - a.x - abx * t, dy = y - a.y - aby * t, dz = z - a.z - abz * t; best = Math.min(best, dx * dx + dy * dy + dz * dz); }
  return Math.sqrt(best);
}
// 점의 절단 판정: 팔다리 안이면 평면 너머 거리(+ 먼 쪽), 밖이면 null
const sOf = (d, x, y, z) => (x - d.C.x) * d.n.x + (y - d.C.y) * d.n.y + (z - d.C.z) * d.n.z;
const inLimb = (d, x, y, z) => x * d.sx > 0.004 && distChain(x, y, z, d) < d.R;
// 삼각형마다 [평면 거리 최소, 최대] (팔다리 밖이면 건너뜀)
function triRange(P, idx, d, fn) {
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const cx = (P[a * 3] + P[b * 3] + P[c * 3]) / 3, cy = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, cz = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3;
    const sc0 = sOf(d, cx, cy, cz); if (sc0 < -0.3 || sc0 > 0.75 || !inLimb(d, cx, cy, cz)) continue;
    const sa = sOf(d, P[a * 3], P[a * 3 + 1], P[a * 3 + 2]), sb = sOf(d, P[b * 3], P[b * 3 + 1], P[b * 3 + 2]), sc = sOf(d, P[c * 3], P[c * 3 + 1], P[c * 3 + 2]);
    fn(t, Math.min(sa, sb, sc), Math.max(sa, sb, sc));
  }
}

// 체형·절단 위치마다 한 번: 옷 면 지우기 표시(단계별), 근육·뼈 띠(남는 쪽·떨어지는 쪽), 단면(캡), 떨어진 조각의 옷 면
function cutData(kit, name) {
  if (kit.cuts.has(name)) return kit.cuts.get(name);
  if (!kit.tpl.wornLods) return null;
  const d = cutDef(kit.J, name), stump = [], gib = [];
  const I = kit.I, P = kit.P, inV = (v) => inLimb(d, P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
  triRange(P, I, d, (t, lo, hi) => {
    if ((kit.triL[t / 3] !== BONE && hi - lo > 0.09) || !inV(I[t]) || !inV(I[t + 1]) || !inV(I[t + 2])) return;   // 뼈 줄기는 긴 면이라 그대로   // 길쭉한 면·팔다리 밖으로 걸친 면은 빼서 엉뚱한 곳에 삐져나오지 않게
    if (hi > -0.06 && lo < 0.04) stump.push(I[t], I[t + 1], I[t + 2]);
    if (hi > -0.04 && lo < 0.06) gib.push(I[t], I[t + 1], I[t + 2]);
  });
  // 옷(단계별): 완전히 너머인 면은 지움(그림자도 맞게), 가장자리 근처는 셰이더가 찢긴 모양으로 버림 / 조각은 가까운 쪽 여유 포함
  const worn = new Map();
  for (const [nm, lods] of kit.tpl.wornLods || []) {
    worn.set(nm, lods.map((g, li) => {
      const P = g.attributes.position.array, idx = g.index.array, gone = [], gsel = [];
      triRange(P, idx, d, (t, lo, hi) => { if (lo > 0.04) gone.push(t / 3); if (hi > -0.004) gsel.push(t / 3); });
      return { gone: Uint32Array.from(gone), gib: li === Math.min(1, lods.length - 1) ? Uint32Array.from(gsel) : null };
    }));
  }
  // 이 절단 하나만 있을 때의 옷 기하 (병사끼리 함께 씀)
  const geos = {};
  for (const [nm, lods] of kit.tpl.wornLods) {
    geos[nm] = lods.map((g0, li) => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g0.attributes)) g.setAttribute(k, a);
      g.setIndex(new THREE.BufferAttribute(keepIdx(g0.index.array, [worn.get(nm)[li].gone]), 1)); return g; });
    registerLods(geos[nm]);
  }
  const out = { d, geos, stump: Uint16Array.from(stump), gib: Uint16Array.from(gib), worn, cap: buildCap(kit, d, 1), capGib: buildCap(kit, d, -1) };
  const Uk = (sign) => { const U = makeU(); setCut(U, 0, d); U.uCD.value[0].w = sign; return U; };
  out.matStump = anatMat('cut', Uk(1)); out.stumpGeo = kitGeo(kit, out.stump); out.matGibAnat = anatMat('cut', Uk(-1), true);
  out.Ugib = makeU(); setCut(out.Ugib, 0, d); out.Ugib.uCN.value = 1;
  kit.cuts.set(name, out);
  return out;
}

// 단면: 근육·뼈 껍데기를 평면으로 자른 고리 → 채운 다각형 (근육 붉은 살, 뼈 상아색 + 골수), 바탕은 전체 볼록 껍질 (어두운 살)
function buildCap(kit, d, dir) {
  if (d._loops === undefined) d._loops = capLoops(kit, d);
  const loops = d._loops, u = Math.abs(d.n.y) < 0.9 ? V().crossVectors(d.n, V(0, 1, 0)).normalize() : V().crossVectors(d.n, V(1, 0, 0)).normalize(), w = V().crossVectors(d.n, u);
  const pos = [], col = [], idx = [];
  const add = (pts, rgb, off) => {
    if (pts.length < 3) return;
    const c2 = pts.map(q => new THREE.Vector2(q.clone().sub(d.C).dot(u), q.clone().sub(d.C).dot(w)));
    let tri; try { tri = THREE.ShapeUtils.triangulateShape(c2, []); } catch (e) { return; }
    const b = pos.length / 3;
    for (const q of pts) { pos.push(q.x + d.n.x * off * dir, q.y + d.n.y * off * dir, q.z + d.n.z * off * dir); col.push(...rgb); }
    for (const t of tri) dir > 0 ? idx.push(b + t[0], b + t[1], b + t[2]) : idx.push(b + t[0], b + t[2], b + t[1]);
  };
  const all = loops.flatMap(l => l.pts);
  if (all.length < 3) return null;
  const cen = all.reduce((a, q) => a.add(q), V()).multiplyScalar(1 / all.length);
  const hull = convexHull(all, d.C, u, w).map(q => q.clone().add(q.clone().sub(cen).setLength(0.004)));
  add(hull, [0.42, 0.07, 0.06], -0.001);   // 바탕: 살 (근육 사이 틈)
  // 살 소매: 단면 둘레를 몸 쪽으로 6cm 늘인 관 (근육 다발 사이 틈을 가림, 옷 찢긴 가장자리 아래로 보이는 살갗)
  { const b = pos.length / 3, nh = hull.length, L = 0.065;
    hull.forEach((q, i) => { const k = 0.85 + 0.3 * ((i * 7919) % 13) / 13;
      pos.push(q.x + d.n.x * 0.0004 * dir, q.y + d.n.y * 0.0004 * dir, q.z + d.n.z * 0.0004 * dir); col.push(0.42 * k, 0.1 * k, 0.09 * k);
      pos.push(q.x - d.n.x * L * dir, q.y - d.n.y * L * dir, q.z - d.n.z * L * dir); col.push(0.6 * k, 0.36 * k, 0.31 * k); });
    for (let i = 0; i < nh; i++) { const a = b + i * 2, c = b + ((i + 1) % nh) * 2; dir > 0 ? idx.push(a, c, a + 1, c, c + 1, a + 1) : idx.push(a, a + 1, c, c, a + 1, c + 1); } }
  for (const l of loops) {
    if (l.L === MUSCLE) { const k = 0.88 + 0.24 * Math.random(); add(l.pts, [0.62 * k, 0.16 * k, 0.13 * k], 0.0006); }
    else if (l.L === BONE) {
      add(l.pts, [0.9, 0.86, 0.76], 0.0012);
      const lc = l.pts.reduce((a, q) => a.add(q), V()).multiplyScalar(1 / l.pts.length);
      add(l.pts.map(q => lc.clone().lerp(q, 0.6)), [0.55, 0.16, 0.1], 0.0018);   // 골수
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry(), n = pos.length / 3, rig = Math.max(0, kit.skel.bones.findIndex(b => b.name === d.rig));
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aL', new THREE.Float32BufferAttribute(new Float32Array(n).fill(1), 1));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4).map((_, i) => i % 4 ? 0 : rig), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => i % 4 ? 0 : 1), 4));
  return g;
}
function convexHull(pts, C, u, w) {
  const q = pts.map(p => ({ p, x: p.clone().sub(C).dot(u), y: p.clone().sub(C).dot(w) })).sort((a, b) => a.x - b.x || a.y - b.y);
  const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), lo = [], up = [];
  for (const e of q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], e) <= 0) lo.pop(); lo.push(e); }
  for (let i = q.length - 1; i >= 0; i--) { const e = q[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], e) <= 0) up.pop(); up.push(e); }
  return lo.slice(0, -1).concat(up.slice(0, -1)).map(e => e.p);
}
// 근육·뼈 삼각형과 평면의 교선 → 모서리 번호로 이어 고리를 만듦
function capLoops(kit, d) {
  const { I, P, nf, triL, triC } = kit, sv = (v) => sOf(d, P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
  const byL = { [BONE]: new Map(), [MUSCLE]: new Map() }, pt = new Map();
  const key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a;
  for (let f = 0; f < nf; f++) {
    const L = triL[f]; if (L === ORGAN) continue;
    const x = triC[f * 3], y = triC[f * 3 + 1], z = triC[f * 3 + 2], sc = sOf(d, x, y, z);
    if (sc < -0.4 || sc > 0.4 || !inLimb(d, x, y, z)) continue;
    const v = [I[f * 3], I[f * 3 + 1], I[f * 3 + 2]], s = v.map(sv), ks = [];
    if (Math.min(s[0], s[1], s[2]) > 0 || Math.max(s[0], s[1], s[2]) < 0) continue;
    for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3], sa = s[e], sb = s[(e + 1) % 3];
      if ((sa < 0) === (sb < 0)) continue;
      const k = key(a, b); if (!pt.has(k)) { const t = sa / (sa - sb); pt.set(k, V(P[a * 3] + (P[b * 3] - P[a * 3]) * t, P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * t, P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * t)); }
      ks.push(k); }
    if (ks.length !== 2) continue;
    const m = byL[L]; for (const [x, y] of [[ks[0], ks[1]], [ks[1], ks[0]]]) { if (!m.has(x)) m.set(x, []); m.get(x).push(y); }
  }
  const loops = [];
  for (const L of [BONE, MUSCLE]) {
    const m = byL[L], seen = new Set();
    for (const start of m.keys()) {
      if (seen.has(start)) continue;
      const chain = [start]; seen.add(start); let cur = start, prev = -1;
      for (;;) { const nx = (m.get(cur) || []).find(k => k !== prev && !seen.has(k)); if (nx === undefined) break; chain.push(nx); seen.add(nx); prev = cur; cur = nx; }
      if (chain.length >= 4) loops.push({ L, pts: chain.map(k => pt.get(k)) });
    }
  }
  return loops;
}

// ───── 병사 한 명의 파손 상태 ─────
export class Gore {
  constructor(soldier) {
    this.s = soldier; this.U = makeU(); this.holes = []; this.cuts = []; this.extra = [];
    this.worn = [];
    const g = soldier.model.getObjectByName('wornGear');
    if (g) g.children.forEach(m => { if (m.isSkinnedMesh) this.worn.push({ m, geo: m.geometry, mat: m.material, hmat: null, lods: wornLods(m.geometry) || [m.geometry] }); });
    this.group = g;
    // 템플릿에 옷 단계 목록을 한 번 기록 (절단 자료를 미리 계산할 때 씀)
    soldier.tpl.wornLods ??= this.worn.filter(e => e.m.name !== 'gear_glass').map(e => [e.m.name, e.lods]);
  }
  get kit() { return this.s.tpl.goreKit || null; }
  get ready() { return !!(this.kit && this.worn.length); }
  get cloth() { return this.worn[0].m; }
  // 월드 → 묶음(기본 자세) 좌표 변환: 그 부위를 움직이는 뼈 하나의 변환을 되돌림
  toBindM(bone) {
    const m = this.cloth, sk = m.skeleton, i = sk.bones.indexOf(bone); if (i < 0) return null;
    return new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(bone.matrixWorld).multiply(sk.boneInverses[i]).multiply(m.bindMatrix).invert();
  }
  // 구멍: 월드 입구 점 p, 들어가는 방향 dir, 맞은 부위 뼈 → 반지름(옷 r · 근육 파손 rm · 뼈 파손 rb), 깊이
  holeAt(p, dir, bone, r, rm = 0, rb = 0, depth = 0.1) {
    const M = bone && this.toBindM(bone); if (!M) return;
    this.addHole(p.clone().applyMatrix4(M), dir.clone().transformDirection(M), r, rm, rb, depth);
  }
  // 폭발 파편 구멍: 그 부위에서 폭발 쪽을 보는 옷 표면 점 하나 (체형마다 저면수 옷 정점을 표본으로 한 번 모아 둠)
  blastHole(center, bone, r, rm, rb, depth = 0.1) {
    const M = bone && this.toBindM(bone); if (!M) return;
    const S = this.samples(), J = this.kit.J, nm = bone.name.replace('mixamorig', ''), ch = { UpLeg: 'Leg', Leg: 'Foot', Arm: 'ForeArm', ForeArm: 'Hand', Spine1: 'Spine2', Spine2: 'Neck' };
    const sub = Object.keys(ch).find(k => nm.endsWith(k)), j0 = J[nm]; if (!j0) return;
    const j1 = sub && J[nm.slice(0, nm.length - sub.length) + ch[sub]], mid = j1 ? j0.clone().lerp(j1, 0.5) : j0;
    const B = center.clone().applyMatrix4(M), cand = [], P = S.P, N = S.N, R2 = (nm.includes('Spine') || nm === 'Hips' ? 0.2 : 0.14) ** 2;
    for (let i = 0; i < S.n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], dx = x - mid.x, dy = y - mid.y, dz = z - mid.z;
      if (dx * dx + dy * dy + dz * dz > R2) continue;
      const bx = B.x - x, by = B.y - y, bz = B.z - z, bl = Math.hypot(bx, by, bz) || 1;
      if ((bx * N[i * 3] + by * N[i * 3 + 1] + bz * N[i * 3 + 2]) / bl > 0.25) cand.push(i);
    }
    if (!cand.length) return;
    const i = cand[(Math.random() * cand.length) | 0];
    const c = V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), n = V(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
    this.addHole(c, n.clone().negate(), r, rm, rb, depth);
    const Mi = M.clone().invert();   // 월드 위치·바깥 방향 (피 뿜기용)
    return { p: c.applyMatrix4(Mi), n: n.transformDirection(Mi) };
  }
  samples() {
    const tpl = this.s.tpl; if (tpl.goreSamples) return tpl.goreSamples;
    const e = this.worn.find(e => e.m.name === 'gear_cloth') || this.worn[0], g = e.lods[e.lods.length - 1];
    const used = new Set(g.index.array), pa = g.attributes.position.array, na = g.attributes.normal.array, P = [], N = [];
    for (const v of used) { P.push(pa[v * 3], pa[v * 3 + 1], pa[v * 3 + 2]); N.push(na[v * 3], na[v * 3 + 1], na[v * 3 + 2]); }
    return (tpl.goreSamples = { P: Float32Array.from(P), N: Float32Array.from(N), n: P.length / 3 });
  }
  addHole(c, dir, r, rm = 0, rb = 0, depth = 0.1) {
    if (!this.ready || !c) return;
    const h = this.holes.find(h => h.c.distanceTo(c) < Math.max(h.r, r) * 0.8);
    if (h) { h.r = Math.min(0.2, Math.max(h.r * 1.12, r)); h.rm = Math.max(h.rm, rm); h.rb = Math.max(h.rb, rb); h.depth = Math.max(h.depth, depth); }
    else {
      if (this.holes.length >= MAXH) this.holes.shift();
      this.holes.push({ c: c.clone(), d: dir.clone().normalize(), r, rm, rb, depth });
    }
    this.syncHoles();
  }
  syncHoles() {
    const U = this.U, H = this.holes;
    H.forEach((h, i) => { U.uHA.value[i].set(h.c.x, h.c.y, h.c.z, h.r); U.uHB.value[i].set(h.rm, h.rb, h.depth, 0); U.uHD.value[i].set(h.d.x, h.d.y, h.d.z, 0); });
    U.uHN.value = H.length;
    this.useMats();
    // 구멍 축 근처 해부 삼각형만
    const kit = this.kit, { triC, nf, I } = kit;
    if (!this.holeMesh) { this.holeMesh = this.addSkinned(kitGeo(kit, new Uint16Array(I.length)), this.holeMat ??= anatMat('hole', U), false); this.extra.pop(); }
    if (!this.holeMesh.parent) this.group.add(this.holeMesh);
    const out = this.holeMesh.geometry.index.array;
    // 격자 칸으로 구멍 근처 면만 훑음 (전체 면 수와 무관)
    const G = kit.grid, mark = kit.mark, sel = [];
    for (const h of H) {
      const R = h.r * 1.75 + 0.02, e = V(h.c.x + h.d.x * h.depth, h.c.y + h.d.y * h.depth, h.c.z + h.d.z * h.depth);
      const lo = [Math.min(h.c.x, e.x) - R, Math.min(h.c.y, e.y) - R, Math.min(h.c.z, e.z) - R], hi = [Math.max(h.c.x, e.x) + R, Math.max(h.c.y, e.y) + R, Math.max(h.c.z, e.z) + R];
      for (let cx = Math.floor((lo[0] - G.o[0]) / G.s); cx <= Math.floor((hi[0] - G.o[0]) / G.s); cx++)
        for (let cy = Math.floor((lo[1] - G.o[1]) / G.s); cy <= Math.floor((hi[1] - G.o[1]) / G.s); cy++)
          for (let cz = Math.floor((lo[2] - G.o[2]) / G.s); cz <= Math.floor((hi[2] - G.o[2]) / G.s); cz++) {
            const cell = G.cells.get(cx + cy * 1024 + cz * 1048576); if (!cell) continue;
            for (let k = 0; k < cell.length; k++) {
              const f = cell[k]; if (mark[f]) continue;
              const qx = triC[f * 3] - h.c.x, qy = triC[f * 3 + 1] - h.c.y, qz = triC[f * 3 + 2] - h.c.z, t = Math.max(0, Math.min(h.depth, qx * h.d.x + qy * h.d.y + qz * h.d.z));
              const dx = qx - h.d.x * t, dy = qy - h.d.y * t, dz = qz - h.d.z * t;
              if (dx * dx + dy * dy + dz * dz < R * R) { mark[f] = 1; sel.push(f); }
            }
          }
    }
    let n = 0;
    for (const f of sel) { mark[f] = 0; out[n++] = I[f * 3]; out[n++] = I[f * 3 + 1]; out[n++] = I[f * 3 + 2]; }
    const g = this.holeMesh.geometry; g.index.clearUpdateRanges(); g.index.addUpdateRange(0, Math.max(3, n)); g.index.needsUpdate = true; g.setDrawRange(0, n);
  }
  // 쓰일 셰이더를 전부 미리 컴파일 (보이지 않는 임시 메시로)
  async prewarm(renderer, camera, scene) {
    const kit = this.kit, cd = kit && cutData(kit, 'LeftLeg'); if (!cd || !renderer.compileAsync) return;
    const grp = new THREE.Group(), c = this.cloth, tiny = (extra) => { const g = new THREE.BufferGeometry(), z = new Float32Array(9);
      g.setAttribute('position', new THREE.BufferAttribute(z, 3)); g.setAttribute('normal', new THREE.BufferAttribute(z.slice(), 3)); g.setAttribute('aBind', new THREE.BufferAttribute(z.slice(), 3));
      for (const [k, n] of extra) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n)); return g; };
    const sk = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; grp.add(m); m.bind(c.skeleton, c.bindMatrix); };
    for (const e of this.worn) if (e.m.name !== 'gear_glass') {
      sk(e.geo, e.hmat ??= clothMat(e.mat, this.U));
      grp.add(new THREE.Mesh(tiny([['uv', 2], ['color', 3], ['gid', 1]]), (cd.gibMats ??= {})[e.m.name + e.mat.uuid] ??= clothMat(e.mat, cd.Ugib, true)));
    }
    for (const e of this.worn) if (e.m.name !== 'gear_glass') grp.add(new THREE.Mesh(tiny([['uv', 2], ['color', 3]]), clothMat(e.mat, this.U, false, true)));
    else grp.add(new THREE.Mesh(tiny([['uv', 2], ['color', 3]]), e.mat));
    grp.add(new THREE.Mesh(tiny([['color', 3], ['aL', 1]]), anatMat('hole', this.U, true)));
    const kg = kitGeo(kit, new Uint16Array(3));
    sk(kg, this.holeMat ??= anatMat('hole', this.U)); sk(kg, cd.matStump); sk(kg, plainMat());
    grp.add(new THREE.Mesh(tiny([['color', 3], ['aL', 1]]), cd.matGibAnat)); grp.add(new THREE.Mesh(tiny([['color', 3], ['aL', 1]]), cd.matGibCap ??= anatMat('plain', null, true)));
    grp.traverse(o => { o.frustumCulled = false; });
    try { await renderer.compileAsync(grp, camera, scene); } catch (e) { console.warn('gore prewarm', e); }
    grp.clear();
  }
  // 굳은 시체용 재질: 같은 모양, 정적 메시(aBind)에서 그대로 보이도록 (구멍·절단 값은 복사)
  frozenMat(mesh) {
    const e = this.worn.find(e => e.m === mesh), g = mesh.material.userData.gm;
    if (e && e.m.name !== 'gear_glass') return { mat: clothMat(e.mat, copyU(this.U), false, true), bind: true };
    if (g && g.kind === 'anat') return { mat: anatMat(g.mode, copyU(g.U), true), bind: true };
    return { mat: mesh.material, bind: false };
  }
  useMats() { for (const e of this.worn) if (e.m.name !== 'gear_glass') { e.hmat ??= clothMat(e.mat, this.U); e.m.material = e.hmat; } }
  addSkinned(geo, mat, shadow = true) {
    const m = new THREE.SkinnedMesh(geo, mat), c = this.cloth;
    m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.name = 'gore';
    this.group.add(m); m.bind(c.skeleton, c.bindMatrix); this.extra.push(m);
    return m;
  }
  // 절단: 옷·피부를 평면 너머로 숨기고(찢긴 가장자리), 남은 쪽에 근육·뼈 띠 + 단면, 떨어진 조각을 만들어 돌려줌
  sever(name) {
    if (!this.ready || this.cuts.length >= MAXC || this.cuts.includes(name)) return null;
    const kit = this.kit, cd = cutData(kit, name); if (!cd) return null;
    const d = cd.d;
    this.s.root.updateMatrixWorld(true);
    const gib = this.buildGib(cd);   // 옷 면을 바꾸기 전에 지금 자세로 굳힘
    this.cuts.push(name);
    setCut(this.U, this.cuts.length - 1, d); this.U.uCN.value = this.cuts.length;
    const before = this.holes.length;
    this.holes = this.holes.filter(h => !(inLimb(d, h.c.x, h.c.y, h.c.z) && sOf(d, h.c.x, h.c.y, h.c.z) > 0.03));   // 떨어진 쪽 구멍은 버림
    if (this.holes.length !== before) this.syncHoles();
    this.useMats();
    // 옷 면 목록: 지금까지의 절단에서 완전히 너머인 면을 뺌 (단계마다, 체형별 표시를 씀)
    const cds = this.cuts.map(n => kit.cuts.get(n));
    for (const e of this.worn) {
      if (e.m.name === 'gear_glass') continue;
      const lv = Math.max(0, e.lods.indexOf(e.m.geometry) >= 0 ? e.lods.indexOf(e.m.geometry) : (e.cutLods || []).indexOf(e.m.geometry));
      if (e.cutOwn) for (const g of e.cutLods) disposeIdx(g);
      const mk = () => {
        const L = e.lods.map((g0, li) => {
          const W = cds.map(c => c.worn.get(e.m.name)?.[li]).filter(Boolean);
          const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g0.attributes)) g.setAttribute(k, a);
          g.setIndex(new THREE.BufferAttribute(keepIdx(g0.index.array, W.map(w => w.gone)), 1)); return g;
        });
        registerLods(L); return L;
      };
      // 한 곳만 잘림: 체형·절단별로 한 번 만든 기하를 병사끼리 함께 씀 / 여러 곳: 이 병사 것
      if (cds.length === 1 && cds[0].geos[e.m.name]) { e.cutLods = cds[0].geos[e.m.name]; e.cutOwn = false; }
      else { e.cutLods = mk(); e.cutOwn = true; }
      e.m.geometry = e.cutLods[Math.min(lv, e.cutLods.length - 1)];
    }
    // 남은 쪽: 근육·뼈 띠 + 단면
    this.addSkinned(cd.stumpGeo, cd.matStump);
    if (cd.cap) this.addSkinned(cd.cap, plainMat());
    return { gib, d };
  }
  // 떨어진 조각: 옷(저면수 단계 1)·근육·뼈 띠·단면을 지금 자세 그대로 굳혀 한 덩어리로 (정점마다 묶음 좌표 aBind → 같은 찢긴 가장자리)
  buildGib(cd) {
    const d = cd.d, kit = this.kit, s = this.s, parts = [], v = V();
    const take = (mesh, idx, attrs, mat) => {
      if (!idx.length) return;
      const map = new Map(), verts = [], ni = new Uint32Array(idx.length);
      for (let i = 0; i < idx.length; i++) { let j = map.get(idx[i]); if (j === undefined) { j = verts.length; map.set(idx[i], j); verts.push(idx[i]); } ni[i] = j; }
      const n = verts.length, pos = new Float32Array(n * 3), bind = new Float32Array(n * 3), src = mesh.geometry.attributes.position.array;
      for (let k = 0; k < n; k++) { const o = verts[k]; mesh.getVertexPosition(o, v).applyMatrix4(mesh.matrixWorld); pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z;
        bind[k * 3] = src[o * 3]; bind[k * 3 + 1] = src[o * 3 + 1]; bind[k * 3 + 2] = src[o * 3 + 2]; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aBind', new THREE.BufferAttribute(bind, 3));
      for (const [k, size] of attrs) { const a = mesh.geometry.attributes[k]; if (!a) continue; const arr = new a.array.constructor(n * size); for (let j = 0; j < n; j++) for (let c = 0; c < size; c++) arr[j * size + c] = a.array[verts[j] * size + c]; g.setAttribute(k, new THREE.BufferAttribute(arr, size, a.normalized)); }
      g.setIndex(new THREE.BufferAttribute(ni, 1)); g.computeVertexNormals();
      parts.push(new THREE.Mesh(g, mat));
    };
    for (const e of this.worn) {
      const W = cd.worn.get(e.m.name); if (!W) continue;
      const li = W.findIndex(w => w.gib), g0 = e.lods[li], sel = W[li].gib, idx = g0.index.array, tri = new Uint32Array(sel.length * 3);
      for (let i = 0; i < sel.length; i++) { const t = sel[i] * 3; tri[i * 3] = idx[t]; tri[i * 3 + 1] = idx[t + 1]; tri[i * 3 + 2] = idx[t + 2]; }
      const gm = e.m.geometry; e.m.geometry = g0; take(e.m, tri, [['uv', 2], ['color', 3], ['gid', 1]], (cd.gibMats ??= {})[e.m.name + e.mat.uuid] ??= clothMat(e.mat, cd.Ugib, true)); e.m.geometry = gm;
    }
    if (!this.probe) { this.probe = this.addSkinned(kitGeo(kit, new Uint16Array(3)), plainMat(), false); this.extra.pop(); this.probe.visible = false; }
    const probe = this.probe; if (!probe.parent) this.group.add(probe);
    take(probe, cd.gib, [['color', 3], ['aL', 1]], cd.matGibAnat);
    if (cd.capGib) { const c = this.cloth, cm = new THREE.SkinnedMesh(cd.capGib, plainMat()); c.parent.add(cm); cm.bind(c.skeleton, c.bindMatrix); cm.updateMatrixWorld(true);
      take(cm, cd.capGib.index.array, [['color', 3], ['aL', 1]], cd.matGibCap ??= anatMat('plain', null, true)); c.parent.remove(cm); }
    if (!parts.length) return null;
    // 조각 좌표계: 가운데 → 끝(발·손) 방향이 +y 반대
    const end = s.nodes[d.end].getWorldPosition(V()), bb = new THREE.Box3(); for (const m of parts) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox); }
    const mid = bb.getCenter(V()), axis = mid.clone().sub(end).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis), qi = q.clone().invert(), lb = new THREE.Box3();
    const grp = new THREE.Group();
    for (const m of parts) { m.geometry.translate(-mid.x, -mid.y, -mid.z); m.geometry.applyQuaternion(qi); m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); lb.union(m.geometry.boundingBox); m.castShadow = true; m.receiveShadow = true; grp.add(m); }
    grp.position.copy(mid); grp.quaternion.copy(q);
    return { group: grp, half: Math.max(0.05, (lb.max.y - lb.min.y) / 2), r: d.r };
  }
  reset() {
    for (const e of this.worn) { e.m.geometry = e.lods[Math.min(this.s.lod ?? 0, e.lods.length - 1)]; e.m.material = e.mat; if (e.cutOwn) for (const g of e.cutLods) disposeIdx(g); e.cutLods = null; e.cutOwn = false; }
    for (const m of this.extra) m.parent?.remove(m);   // 남은 쪽 띠·단면 기하는 체형별로 함께 씀
    this.holeMesh?.parent?.remove(this.holeMesh); this.probe?.parent?.remove(this.probe);
    this.extra = []; this.holes = []; this.cuts = []; this.U.uHN.value = 0; this.U.uCN.value = 0;
  }
}
