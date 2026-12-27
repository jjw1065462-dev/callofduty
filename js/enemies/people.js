// 실사 민간인 (Microsoft Rocketbox 아바타, MIT 라이선스 — assets/people/LICENSE.md)
//   assets/people/<id>.glb: 사람 그물 + 사진 질감 + 관절 위치 (원본 FBX 를 three.js 로 읽어 glb 로 바꿈, 뼈 이름은 Mixamo 식 · 얼굴 뼈는 머리로 합침)
//   불러온 뒤 병사 뼈대(T포즈)에 맞춰 한 번 굳힘: 뼈 구간마다 [원래 관절 틀 → 병사 관절 틀] 변환을 가중치로 섞음
//   → 병사와 같은 뼈대 · 애니메이션 · 자세(손들기 · 무릎 · 수갑) · 래그돌 · 피격 판정을 그대로 씀
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { wornLods, wornHook, GEAR_ID } from '../gear-worn.js';
import { Eyes } from './eyes.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const PEOPLE = {   // id: 성별 (키 범위)
  m02: 'm', m08: 'm', m09: 'm', m11: 'm', m13: 'm', m14: 'm', m16: 'm', m20: 'm',
  f01: 'f', f02: 'f', f04: 'f', f07: 'f', f08: 'f', f13: 'f', f14: 'f', f17: 'f',
};
// 중동 맵(카디라) 사람들: 긴 겉옷 · 케피예 · 히잡 · 아바야 (robe: 흰 겉옷이라 색을 바꿔 입힘)
export const ARABS = { a01: 'm', a02: 'm', a03: 'm', a04: 'm', a05: 'f', a06: 'f', a07: 'm', a08: 'm' };
export const ROBED = new Set(['a01', 'a03', 'a04']);
export const FOLK = { us: PEOPLE, arab: ARABS };
export const KIDS = { k01: 'f', k02: 'f', k03: 'm', k04: 'm' };   // 어린이 (학교 맵) — 어른을 고를 때 섞이지 않게 따로
const FING = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
// 구간 끝 관절 (없으면 방향만: 'up' = 위, '=X' = X 구간과 같은 방향)
const CHILD = { Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', Head: 'up' };
for (const s of ['Left', 'Right']) {
  Object.assign(CHILD, { [s + 'Shoulder']: s + 'Arm', [s + 'Arm']: s + 'ForeArm', [s + 'ForeArm']: s + 'Hand', [s + 'Hand']: s + 'HandMiddle1',
    [s + 'UpLeg']: s + 'Leg', [s + 'Leg']: s + 'Foot', [s + 'Foot']: s + 'ToeBase', [s + 'ToeBase']: '=' + s + 'Foot' });
  for (const f of FING) { const b = s + 'Hand' + f; CHILD[b + 1] = b + 2; CHILD[b + 2] = b + 3; CHILD[b + 3] = '=' + b + 2; }
}

const PARENT = {};
for (const [p, c] of Object.entries(CHILD)) if (!c.startsWith('=') && c !== 'up') PARENT[c] = p;
for (const s of ['Left', 'Right']) for (const f of FING) PARENT[s + 'Hand' + f + 1] = s + 'Hand';

const cache = new Map();
export function loadPerson(id) {
  if (!cache.has(id)) cache.set(id, new GLTFLoader().loadAsync(new URL(`../../assets/people/${id}.glb`, import.meta.url).href).then(g => {
    // 재질이 여럿이면 GLTFLoader 가 재질마다 따로 그물을 만듦 → 하나로 (재질 그룹)
    const sks = []; g.scene.traverse(o => { if (o.isSkinnedMesh) sks.push(o); });
    const sk = sks[0];
    g.scene.updateMatrixWorld(true);
    const J = {}; for (const b of sk.skeleton.bones) J[b.name] = b.getWorldPosition(V());
    const mats = sks.map(o => o.material);
    const geo = sks.length > 1 ? mergeGeometries(sks.map(o => o.geometry), true) : sk.geometry;
    for (const m of mats) {
      if (m.name === 'opacity') { m.alphaTest = 0.45; m.transparent = false; m.side = THREE.DoubleSide; m.depthWrite = true; }
      if (m.normalMap) m.normalScale.set(0.8, 0.8);
      m.envMapIntensity = 0.6;
    }
    return { id, geo, names: sk.skeleton.bones.map(b => b.name), J, mats, fitted: new Map() };
  }));
  return cache.get(id);
}

// 뼈 구간 틀: 원점 = 관절, a = 뼈 방향, b = 앞(발 · 발가락은 위), c = a×b
function frame(J, n, fwd) {
  const p = J[n], c = CHILD[n];
  let a, len = 0;
  if (c === 'up') a = V(0, 1, 0);
  else if (c.startsWith('=')) { const q = c.slice(1); a = J[CHILD[q]].clone().sub(J[q]).normalize(); }
  else { a = J[c].clone().sub(p); len = a.length(); a.divideScalar(len || 1); }
  const ref = Math.abs(a.dot(fwd)) > 0.7 ? V(0, 1, 0) : fwd.clone();
  const b = ref.addScaledVector(a, -ref.dot(a)).normalize(), cc = V().crossVectors(a, b);
  return { p, a, b, c: cc, len };
}

// 병사 템플릿(tpl.P: T포즈 관절 위치, tpl.layerCtx.skeleton)에 맞춘 그물 (템플릿마다 한 번)
//   girth 더: waist · hip [두께, 너비] · fore 아래팔 · hand · foot · shin 정강이 · head 머리 크기 (여성 체형)
//   girth: 체격 { w: 몸통 너비, d: 몸통 두께(배 · 가슴), arm, leg, neck } — 뼈 길이는 그대로 두고 둘레만 (뼈 구간마다 옆 · 앞뒤로 늘림)
export function fitPerson(per, tpl, girth = null) {
  const key = girth || tpl.frame ? (tpl.frame || '') + 'g' + JSON.stringify(girth) : tpl; if (per.fitted.has(key)) return per.fitted.get(key);
  const gk = (n) => { if (!girth) return [1, 1]; const { w = 1, d = 1, arm = 1, leg = 1, neck = 1 } = girth, G = girth; if (n === 'Head') return [G.head || 1, G.head || 1]; if (/Hand/.test(n)) return [G.hand || 1, G.hand || 1]; if (/Foot|Toe/.test(n)) return [G.foot || 1, G.foot || 1]; if (n === 'Hips' && G.hip) return G.hip; if (n === 'Spine' && G.waist) return G.waist; if (n === 'Spine1' && G.waist) return [(G.waist[0] + d) / 2, (G.waist[1] + w) / 2]; if (/ForeArm/.test(n) && G.fore) return [G.fore, G.fore]; if (/(Left|Right)Leg/.test(n) && G.shin) return [G.shin, G.shin]; if (n === 'Neck') return [neck, neck]; if (/Shoulder/.test(n)) return [(d + 1) / 2, 1]; if (/Arm/.test(n)) return [arm, arm]; if (/Leg/.test(n)) return [leg, leg]; return n === 'Hips' ? [(d + leg) / 2, (w + leg) / 2] : [d, w]; };   // [앞뒤, 옆]
  const skel = tpl.layerCtx.skeleton, P = tpl.P;
  const bi0 = new Map(skel.bones.map((b, i) => [b.name.replace('mixamorig', ''), i]));
  // 병사 뼈대에 없는 뼈(일부 손가락 끝)는 부모 뼈로
  const bi = { get: (n) => { for (let k = 0; k < 6 && n; k++) { if (bi0.has(n)) return bi0.get(n); n = PARENT[n]; } return bi0.get('Hips'); } };
  // 사람 관절을 병사 크기로 (목 높이 기준) — 나머지는 구간마다 길이 비율
  const k = P.Neck.y / per.J.Neck.y, R = {};
  for (const [n, p] of Object.entries(per.J)) R[n] = p.clone().multiplyScalar(k);
  const fS = Math.sign(P.LeftToeBase.z - P.LeftFoot.z) || 1;
  const fR = Math.sign(R.LeftToeBase.z - R.LeftFoot.z) || 1;
  const M = per.names.map(n => {
    if (!P[n] || !CHILD[n]) return null;
    const s = frame(P, n, V(0, 0, fS)), r = frame(R, n, V(0, 0, fR));
    const ls = n === 'Head' ? girth?.head || 1 : !s.len || !r.len ? 1 : THREE.MathUtils.clamp(s.len / r.len, 0.6, 1.6);
    // v' = pS + [aS bS cS] diag(ls,1,1) [aR bR cR]^T (v·k - pR)
    const BS = new THREE.Matrix4().makeBasis(s.a, s.b, s.c), BR = new THREE.Matrix4().makeBasis(r.a, r.b, r.c).transpose();
    const D = new THREE.Matrix4().makeScale(ls, ...gk(n));
    const m = new THREE.Matrix4().makeTranslation(s.p.x, s.p.y, s.p.z).multiply(BS).multiply(D).multiply(BR)
      .multiply(new THREE.Matrix4().makeTranslation(-r.p.x, -r.p.y, -r.p.z)).multiply(new THREE.Matrix4().makeScale(k, k, k));
    const nm = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().multiplyMatrices(BS, BR));
    return { m, nm, i: bi.get(n) };
  });
  const g = per.geo.clone(), pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const nsi = new Uint16Array(si.count * 4), v = V(), nv = V(), acc = V(), accN = V(), t = V();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); nv.fromBufferAttribute(nor, i); acc.set(0, 0, 0); accN.set(0, 0, 0); let wt = 0;
    for (let j = 0; j < 4; j++) {
      const w = sw.getComponent(i, j), e = M[si.getComponent(i, j)];
      nsi[i * 4 + j] = e ? e.i : bi.get('Hips');
      if (w <= 0 || !e) continue;
      acc.addScaledVector(t.copy(v).applyMatrix4(e.m), w); accN.addScaledVector(t.copy(nv).applyMatrix3(e.nm), w); wt += w;
    }
    if (wt > 0) { pos.setXYZ(i, acc.x / wt, acc.y / wt, acc.z / wt); accN.normalize(); nor.setXYZ(i, accN.x, accN.y, accN.z); }
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(nsi, 4));
  g.computeBoundingSphere(); g.computeBoundingBox();
  const out = { geo: g, mats: per.mats, id: per.id };
  per.fitted.set(key, out); return out;
}

// 군인 (캠페인 소대원 · 장교): s## = 헬멧 · 조끼를 갖춘 몸, o## = 모자를 쓴 장교복. 얼굴만 다른 사람 것으로 바꿔 같은 몸을 여럿이 나눠 씀 (그림은 한 벌만 올림)
//   other 의 머리에서 모자(천 무늬 조각)는 빼고 얼굴 · 눈 · 입 안만 가져옴 — 조각은 그림 위의 자리로 가름
//   hair: 묶은 머리 · 앞머리처럼 따로 붙은 머리카락 조각까지 가져옴 (헬멧을 벗은 모습)
//   긴 머리 모델(둘째 그림 좌표에 흔들림 표시가 있음): 얼굴 · 목 · 머리카락을 통째로 가져옴
export function swapHead(fit, other, hair = false) {
  const hi = fit.mats.findIndex(m => m.name === 'head'), ho = other.mats.findIndex(m => m.name === 'head'); if (hi < 0 || ho < 0) return fit;
  const take = (g, ok) => { const ix = g.index.array, by = new Map(g.groups.map(x => [x.materialIndex, x])), out = []; for (const [m, x] of by) if (ok(m)) out.push([m, ix.subarray(x.start, x.start + x.count)]); return out; };
  const gA = fit.geo, gB = other.geo, nA = gA.attributes.position.count, uv = gB.attributes.uv, head = take(gB, m => m === ho)[0][1];
  // 조각 나누기 (꼭짓점을 함께 쓰는 면끼리)
  const root = new Int32Array(uv.count).map((_, i) => i), find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }; for (let i = 0; i < head.length; i += 3) { const a = find(head[i]); root[find(head[i + 1])] = a; root[find(head[i + 2])] = a; }
  const box = new Map(); for (const v of new Set(head)) { const r = find(v), u = uv.getX(v), w = uv.getY(v), b = box.get(r); if (!b) box.set(r, [u, u, w, w]); else { b[0] = Math.min(b[0], u); b[1] = Math.max(b[1], u); b[2] = Math.min(b[2], w); b[3] = Math.max(b[3], w); } }
  const long = hair && gB.attributes.uv1, keep = (v) => { if (long) return true; const b = box.get(find(v)), cu = (b[0] + b[1]) / 2, cv = (b[2] + b[3]) / 2; return cv > 0.55 || (cu < 0.3 && cv < 0.42) || (hair && cu > 0.45 && b[3] < 0.42 && uv.getY(v) < 0.42); }, idx = [], groups = [], mats = [];
  for (const [m, a] of take(gA, m => m !== hi && !(hair && fit.mats[m].name === 'opacity'))) { groups.push({ start: idx.length, count: a.length, materialIndex: mats.length }); mats.push(fit.mats[m]); for (const v of a) idx.push(v); }
  const st = idx.length; for (let i = 0; i < head.length; i += 3) if (keep(head[i])) idx.push(head[i] + nA, head[i + 1] + nA, head[i + 2] + nA); groups.push({ start: st, count: idx.length - st, materialIndex: mats.length }); mats.push(other.mats[ho]);
  const tail = new Set(); if (hair && !long) for (const v of new Set(head)) { const b = box.get(find(v)); if ((b[0] + b[1]) / 2 > 0.45 && b[3] < 0.42) tail.add(v); }   // 묶은 머리채
  // 머리카락 조각 (속눈썹은 눈꺼풀을 따라 움직이지 않으므로 뺌: 높이가 3cm 도 안 되는 조각)
  if (hair) for (const [m, a] of take(gB, m => other.mats[m].name === 'opacity')) {
    const s0 = idx.length, P = gB.attributes.position, key = new Map(), rt = new Map(), fd = (i) => { while (rt.get(i) !== i) i = rt.get(i); return i; }, id = (v) => { const k = [P.getX(v), P.getY(v), P.getZ(v)].map(q => Math.round(q * 5e3)).join(); if (!key.has(k)) { key.set(k, v); rt.set(v, v); } return key.get(k); }, Y = new Map();
    for (let i = 0; i < a.length; i += 3) { const q = fd(id(a[i])); rt.set(fd(id(a[i + 1])), q); rt.set(fd(id(a[i + 2])), q); } for (const v of a) { const q = fd(id(v)), y = P.getY(v), c = Y.get(q); if (c) { c[0] = Math.min(c[0], y); c[1] = Math.max(c[1], y); } else Y.set(q, [y, y]); }
    for (let i = 0; i < a.length; i += 3) { const c = Y.get(fd(id(a[i]))); if (long || (c[0] > 1.25 && c[1] - c[0] > 0.03)) { idx.push(a[i] + nA, a[i + 1] + nA, a[i + 2] + nA); tail.add(a[i]).add(a[i + 1]).add(a[i + 2]); } }
    groups.push({ start: s0, count: idx.length - s0, materialIndex: mats.length }); mats.push(other.mats[m]);
  }
  const o = new THREE.BufferGeometry(); for (const k of Object.keys(gA.attributes)) { if (k === 'uv1') continue; const a = gA.attributes[k], b = gB.attributes[k] || (k === 'color' && new THREE.BufferAttribute(new Float32Array(gB.attributes.position.count * a.itemSize).fill(1), a.itemSize)); if (!b) continue; const T = k === 'skinIndex' ? Uint16Array : Float32Array, n = a.itemSize, r = new T((nA + b.count) * n); for (const [q, off] of [[a, 0], [b, nA]]) for (let i = 0; i < q.count; i++) for (let c = 0; c < n; c++) r[(off + i) * n + c] = q.getComponent(i, c); o.setAttribute(k, new THREE.BufferAttribute(r, n)); }
  o.setIndex(idx); for (const g of groups) o.addGroup(g.start, g.count, g.materialIndex); o.computeBoundingSphere(); o.computeBoundingBox();
  if (long) {
    const w = new Float32Array(o.attributes.position.count), fr = new Float32Array(w.length), P = gB.attributes.position; let y = -9; for (let i = 0; i < P.count; i++) { w[i + nA] = long.getX(i); fr[i + nA] = long.getY(i); if (w[i + nA] > 0.0021) y = Math.max(y, P.getY(i)); }
    o.setAttribute('aHair', new THREE.BufferAttribute(w, 1)); o.setAttribute('aFront', new THREE.BufferAttribute(fr, 1)); o.userData.tie = [0, y, 0]; o.userData.long = true;
  } else if (tail.size > 20) {   // 묶은 자리(끈)에서 멀수록 잘 휘게
    const P = gB.attributes.position; let hi = -9, lo = 9; for (const v of tail) { hi = Math.max(hi, P.getY(v)); lo = Math.min(lo, P.getY(v)); } const T = [0, 0, 0], E = [0, 0, 0]; let n = 0, e = 0; for (const v of tail) { if (P.getY(v) > hi - 0.02) { T[0] += P.getX(v); T[1] += P.getY(v); T[2] += P.getZ(v); n++; } if (P.getY(v) < lo + 0.05) { E[0] += P.getX(v); E[1] += P.getY(v); E[2] += P.getZ(v); e++; } }
    const w = new Float32Array(o.attributes.position.count); for (const v of tail) w[v + nA] = Math.max(0.001, Math.min(1, (hi - P.getY(v)) / (hi - lo))); o.setAttribute('aHair', new THREE.BufferAttribute(w, 1)); o.userData.tie = T.map(x => x / n); o.userData.tip = E.map(x => x / e);
  }
  return { geo: o, mats, id: fit.id + other.id + (hair ? 'h' : '') };
}

// 헬멧을 벗은 모습: 헬멧(턱끈 포함)과 이마 위에 걸친 고글 · 끈을 빼고 머리카락이 드러나게 함. 꼭짓점은 함께 쓰고 면 목록만 새로 만듦
//   머리에 얹혀 있던 조각 = 정수리 가까이에만 있고 머리 너비만큼 넓은, 얼굴과 이어지지 않은 조각 (눈알 · 선글라스는 남김)
export function bareHead(fit) {
  const g = fit.geo, P = g.attributes.position, ix = g.index.array, key = new Map(), rep = new Int32Array(P.count); for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 5e3) + ',' + Math.round(P.getY(i) * 5e3) + ',' + Math.round(P.getZ(i) * 5e3); if (!key.has(k)) key.set(k, i); rep[i] = key.get(k); }
  const root = rep.slice(), find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }, idx = [], groups = [];
  const skip = new Set(fit.mats.map((m, i) => /helmet/i.test(m.name) ? i : -1)); for (const q of g.groups) if (!skip.has(q.materialIndex)) for (let i = q.start; i < q.start + q.count; i += 3) { const a = find(rep[ix[i]]); root[find(rep[ix[i + 1]])] = a; root[find(rep[ix[i + 2]])] = a; }
  const C = new Map(); let top = 0; for (const q of g.groups) if (!skip.has(q.materialIndex)) for (let i = q.start; i < q.start + q.count; i++) { const v = ix[i], r = find(rep[v]), x = P.getX(v), y = P.getY(v), c = C.get(r); top = Math.max(top, y); if (c) { c[0] = Math.min(c[0], y); c[1] = Math.min(c[1], x); c[2] = Math.max(c[2], x); } else C.set(r, [y, x, x]); }
  const drop = new Set(); for (const [r, c] of C) if (c[0] > top - 0.115 && c[2] - c[1] > 0.12) drop.add(r);
  for (const q of g.groups) { if (skip.has(q.materialIndex)) continue; const st = idx.length; for (let i = q.start; i < q.start + q.count; i += 3) if (!drop.has(find(rep[ix[i]]))) idx.push(ix[i], ix[i + 1], ix[i + 2]); groups.push([st, idx.length - st, q.materialIndex]); }
  const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) o.setAttribute(k, a); o.setIndex(idx); for (const q of groups) o.addGroup(...q); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; o.userData = { tie: g.userData.tie, tip: g.userData.tip, long: g.userData.long }; return { ...fit, geo: o, bare: true, full: fit.full || fit, id: fit.id + 'b' };
}

// 옷 색만 바꾸기 (손 · 신발은 그대로): 몸 그림에서 손이 놓인 두 귀퉁이는 빼고 곱함. 케피예는 빨강 무늬 → 검정 무늬
function clothDye(q, col, low) {
  const m = q.clone(), kef = /keff/i.test(q.name), c = new THREE.Color(col);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDye = { value: c };
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uDye;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
      ${kef ? 'diffuseColor.rgb = vec3(min(diffuseColor.g, diffuseColor.b)) * uDye;'
        : `{ vec2 h = vMapUv; bool hand = ${low ? '(h.x < 0.17 || h.x > 0.83) && h.y > 0.7' : '(h.x < 0.3 || h.x > 0.7) && h.y < (h.x < 0.24 || h.x > 0.76 ? 0.165 : 0.3)'}; if (!hand) diffuseColor.rgb *= uDye; }`}`);
  };
  m.customProgramCacheKey = () => 'clothDye' + (kef ? 'K' : low ? 'L' : 'H');
  return m;
}

// 병사 조끼만 떼어 낸 그물 (사람 모델의 뼈대 번호로). soldier: 장비를 입힌 병사 템플릿, tpl: 사람을 입힐 템플릿
export function vestFrom(soldier, tpl, lod = 1) {
  const src = soldier.layerCtx.root.getObjectByName('gear_cloth'); if (!src) return null;
  const ls = wornLods(src.geometry) || [src.geometry], g = ls[Math.min(lod, ls.length - 1)], A = g.attributes, ix = g.index.array, gid = A.gid.array;
  const to = new Map(), idx = []; for (let f = 0; f < ix.length; f += 3) if (Math.round(gid[ix[f]]) === GEAR_ID.vest) for (let k = 0; k < 3; k++) { const v = ix[f + k]; if (!to.has(v)) to.set(v, to.size); idx.push(to.get(v)); }
  if (!idx.length) return null;
  const n = to.size, o = new THREE.BufferGeometry(), B0 = soldier.layerCtx.skeleton.bones, by = new Map(tpl.layerCtx.skeleton.bones.map((b, i) => [b.name, i])), map = B0.map(b => { for (let q = b; q; q = q.parent) if (by.has(q.name)) return by.get(q.name); return 0; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), G = new Float32Array(n).fill(GEAR_ID.vest);
  for (const [v, i] of to) {
    for (let k = 0; k < 3; k++) { N[i * 3 + k] = A.normal.array[v * 3 + k]; P[i * 3 + k] = A.position.array[v * 3 + k] + N[i * 3 + k] * 0.006; }
    U[i * 2] = A.uv.array[v * 2]; U[i * 2 + 1] = A.uv.array[v * 2 + 1];
    for (let k = 0; k < 4; k++) { SI[i * 4 + k] = map[A.skinIndex.array[v * 4 + k]]; SW[i * 4 + k] = A.skinWeight.array[v * 4 + k] / 255; }
  }
  o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  o.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); o.setAttribute('gid', new THREE.BufferAttribute(G, 1)); o.setIndex(idx);
  o.computeBoundingSphere();
  return { geo: o, mat: src.material };
}
const VTINT = [[0, 0, 0, 0], [0.3, 0.22, 0.12, 0.85], [0.1, 0.12, 0.07, 0.9], [0.2, 0.19, 0.16, 0.85]], vmats = [];   // 조끼 색: 검정 · 모래 · 국방 · 회갈

// 복제한 병사 모델의 몸을 사람으로 바꿔 입힘 (같은 뼈대에 묶음)
export function wearPerson(model, fit, dye = null, vest = null) {
  const body = model.getObjectByName('soldierBody');
  const old = body.children.find(o => o.isSkinnedMesh);
  // dye: 같은 모델을 두 번 쓸 때 옷(몸) 재질만 다른 색으로
  const dyed = (q) => { const c = q.clone(); c.color.set(dye); return c; };
  //   { c: 옷 색, k: 케피예 색 } 이면 손 · 신발은 두고 옷만 (중동 맵)
  const mats = dye == null ? fit.mats : typeof dye === 'object' ? fit.mats.map(q => /keff/i.test(q.name) ? (dye.k ? clothDye(q, dye.k) : q) : q.name === 'body' && dye.c ? clothDye(q, dye.c, fit.id === 'a05') : q)
    : fit.mats.map(q => /head|opacity/i.test(q.name) ? q : dyed(q));
  const m = new THREE.SkinnedMesh(fit.geo, mats);
  m.name = 'person'; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  for (const o of [...body.children]) body.remove(o);
  body.add(m); m.bind(old.skeleton, old.bindMatrix); Eyes.on(m);
  if (vest) {
    const { geo, mat, tint } = vest, t = tint % VTINT.length, z = () => new THREE.Vector4(0, 0, 0, 0);
    if (!vmats[t]) { const U = { uTint: { value: [z(), z(), new THREE.Vector4(...VTINT[t]), z(), z(), z()] }, uVest: { value: 1 } }; vmats[t] = mat.clone(); vmats[t].onBeforeCompile = (sh) => wornHook(sh, U); vmats[t].customProgramCacheKey = () => 'wornTint'; }
    const v = new THREE.SkinnedMesh(geo, vmats[t]); v.name = 'vestOnly'; v.castShadow = v.receiveShadow = true; v.frustumCulled = false; body.add(v); v.bind(old.skeleton, old.bindMatrix);
  }
  return m;
}
