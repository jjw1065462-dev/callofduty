// 실사 민간인 (Microsoft Rocketbox 아바타, MIT 라이선스 — assets/people/LICENSE.md)
//   assets/people/<id>.glb: 사람 그물 + 사진 질감 + 관절 위치 (원본 FBX 를 three.js 로 읽어 glb 로 바꿈, 뼈 이름은 Mixamo 식 · 얼굴 뼈는 머리로 합침)
//   불러온 뒤 병사 뼈대(T포즈)에 맞춰 한 번 굳힘: 뼈 구간마다 [원래 관절 틀 → 병사 관절 틀] 변환을 가중치로 섞음
//   → 병사와 같은 뼈대 · 애니메이션 · 자세(손들기 · 무릎 · 수갑) · 래그돌 · 피격 판정을 그대로 씀
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const PEOPLE = {   // id: 성별 (키 범위)
  m02: 'm', m08: 'm', m09: 'm', m11: 'm', m13: 'm', m14: 'm', m16: 'm', m20: 'm',
  f01: 'f', f02: 'f', f04: 'f', f07: 'f', f08: 'f', f13: 'f', f14: 'f', f17: 'f',
};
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
export function fitPerson(per, tpl) {
  if (per.fitted.has(tpl)) return per.fitted.get(tpl);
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
    const ls = n === 'Head' || !s.len || !r.len ? 1 : THREE.MathUtils.clamp(s.len / r.len, 0.6, 1.6);
    // v' = pS + [aS bS cS] diag(ls,1,1) [aR bR cR]^T (v·k - pR)
    const BS = new THREE.Matrix4().makeBasis(s.a, s.b, s.c), BR = new THREE.Matrix4().makeBasis(r.a, r.b, r.c).transpose();
    const D = new THREE.Matrix4().makeScale(ls, 1, 1);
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
  per.fitted.set(tpl, out); return out;
}

// 복제한 병사 모델의 몸을 사람으로 바꿔 입힘 (같은 뼈대에 묶음)
export function wearPerson(model, fit, dye = null) {
  const body = model.getObjectByName('soldierBody');
  const old = body.children.find(o => o.isSkinnedMesh);
  // dye: 같은 모델을 두 번 쓸 때 옷(몸) 재질만 다른 색으로
  const dyed = (q) => { const c = q.clone(); c.color.set(dye); return c; };
  const m = new THREE.SkinnedMesh(fit.geo, dye == null ? fit.mats : fit.mats.map(q => /head|opacity/i.test(q.name) ? q : dyed(q)));
  m.name = 'person'; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  for (const o of [...body.children]) body.remove(o);
  body.add(m); m.bind(old.skeleton, old.bindMatrix);
  return m;
}
