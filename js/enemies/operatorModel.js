// 대원 3명의 몸 (레이스 · 베어 · 불워크): 캐릭터 시트를 입힌 실사 그물 — 동료 아바타 · 3인칭 탑승 · 로비에서 씀
//   그물 · 질감: assets/ops/body_<id>.bin / _c(색) / _n(노멀), 관절: body.json. 몸 · 군화 · 장갑은 Microsoft Rocketbox (MIT), 얼굴 · 옷 · 장비는 시트 그림 (assets/ops/LICENSE.md)
//   뼈대: 병사 뼈대(Mixamo)를 복사해 관절만 이 사람 키 · 어깨 · 팔다리 길이로 옮김 → 걷기 · 조준 · 앉기 · 래그돌을 그대로 씀 (애니메이션은 회전만 쓰므로)
//   한 사람 = 그물 하나 · 재질 하나. 거리 단계 3개는 정점을 같이 쓰고 면 목록만 다름
import * as THREE from 'three';
import { clone as skClone } from '../../lib/jsm/utils/SkeletonUtils.js';
import { registerLods } from '../gear-worn.js';
import { LITE, PHONE } from '../settings.js';
import { loadTextureAsync } from '../assets/texLoad.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MX = 'mixamorig';
export const OP_BODY = {   // hk: 키 비율(1.8m 기준) · sit: 바닥에 앉을 때 엉덩이 관절 높이 · curl: 총열을 감싸는 왼손가락을 더 굽히는 정도 (손이 클수록) · pocket: 개머리판을 대는 자리 (오른 어깨 관절 기준)
  base: { hk: 1, sit: 0.112, curl: 0.2, pocket: [-0.085, 0.0, -0.135] },
  heavy: { hk: 1.055, sit: 0.115, curl: 0.3, pocket: [-0.09, 0.0, -0.15] },
  colossal: { hk: 1.14, sit: 0.13, curl: 0.55, pocket: [-0.105, 0.0, -0.175] },
};
let man = null; const data = new Map();
const u = (f) => new URL(`../../assets/ops/${f}`, import.meta.url).href;
const get = (f, k) => fetch(u(f)).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r[k](); });

// 그물 · 재질 (사람마다 한 번)
function loadBody(id) {
  if (!data.has(id)) data.set(id, (async () => {
    const small = LITE || PHONE ? '1' : '';
    const [M, buf, map, normalMap] = await Promise.all([man ??= get('body.json', 'json'), get(`body_${id}.bin`, 'arrayBuffer'), loadTextureAsync(u(`body_${id}_c${small}.jpg`), { flipY: false, srgb: true }), loadTextureAsync(u(`body_${id}_n${small}.jpg`), { flipY: false })]);
    const m = M.ops[id], n = m.n, A = (T, c) => { const a = new T(buf, o, n * c); o += a.byteLength; return a; }; let o = 0;
    const q = A(Uint16Array, 4), uv = A(Uint16Array, 2), nn = A(Int8Array, 4), si = A(Uint8Array, 4), sw = A(Uint8Array, 4), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = m.min[k] + (m.max[k] - m.min[k]) * q[i * 4 + k] / 65535;
    const at = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nn, 4, true), uv: new THREE.BufferAttribute(uv, 2, true), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true) };
    const lods = m.idx.map(c => { const g = new THREE.BufferGeometry(); Object.assign(g.attributes, at); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o, c), 1)); o += c * 2; g.boundingSphere = new THREE.Sphere(V(0, m.max[1] / 2, 0), m.max[1]); return g; });
    registerLods(lods);
    map.anisotropy = small ? 2 : 8;
    const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.84, metalness: 0, side: THREE.DoubleSide }); mat.normalScale.set(0.9, -0.9); mat.color.setScalar(1.25); mat.envMapIntensity = 0.6;
    return { id, lods, mat, J: m.J, bones: M.bones };
  })().catch(e => { data.delete(id); throw e; }));
  return data.get(id);
}

// 병사 템플릿(base)의 뼈대를 다른 사람 치수로: 관절만 옮기고(회전은 그대로) 걷기 높이 · 총 쥐는 손도 맞춤 (관절 J: 이름 → 자리)
function reframe(base, J, { pocket = null, curl = 0 } = {}, strip = null) {
  const P0 = base.P, root = skClone(base.scene); root.updateMatrixWorld(true); strip?.(root);
  const N = {}, walk = (o) => {   // 위에서 아래로: 관절을 새 자리에
    o.updateMatrix(); if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix);
    if (o.name.startsWith(MX)) { const n = o.name.slice(MX.length); N[n] = o; if (J[n]) { o.position.copy(o.parent.worldToLocal(J[n].clone())); o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); } }
    for (const c of o.children) walk(c);
  };
  walk(root); root.updateMatrixWorld(true);
  const P = {}; for (const [n, o] of Object.entries(N)) P[n] = o.getWorldPosition(V());
  // 엉덩이 높이 트랙: 다리 길이 비율로
  const leg = (Q) => Q.LeftUpLeg.y - Q.LeftFoot.y, r = leg(P) / leg(P0), L0 = base.scene.getObjectByName(MX + 'Hips').position, L1 = N.Hips.position, clips = {};
  for (const [k, c0] of Object.entries(base.clips)) {
    const c = clips[k] = c0.clone();
    for (const t of c.tracks) if (/Hips\.position$/.test(t.name)) for (let i = 0; i < t.values.length; i += 3) { const v = t.values; v[i] = L1.x + (v[i] - L0.x) * r; v[i + 1] = L1.y + (v[i + 1] - L0.y) * r; v[i + 2] = L1.z + (v[i + 2] - L0.z) * r; }
  }
  // 총 쥐는 자세: 손 크기만큼 손목을 물림 (손바닥이 닿는 자리는 그대로)
  const fit = (G, s, more) => {
    const d0 = P0[s + 'HandMiddle1'].clone().sub(P0[s + 'Hand']), k = P[s + 'HandMiddle1'].distanceTo(P[s + 'Hand']) / d0.length();
    const c = d0.multiplyScalar(0.85).add(V(0, -0.028, 0)).applyQuaternion(N[s + 'Hand'].getWorldQuaternion(new THREE.Quaternion()).invert()).applyQuaternion(G.q);   // 손목 → 손바닥 가운데 (총 기준)
    const f = G.f.map((q, i) => {   // 손가락 순서: 검지 · 중지 · 약지 · 새끼 (마디 3개씩) · 엄지
      if (!more || i > 11 || !(i % 3)) return q;
      const r = N[s + 'Hand' + ['Index', 'Middle', 'Ring', 'Pinky'][i / 3 | 0] + (i % 3 + 1)].quaternion, d = r.clone().invert().multiply(q); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
      const a = 2 * Math.acos(Math.min(1, d.w)), n = Math.sin(a / 2) || 1; return r.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(d.x / n, d.y / n, d.z / n), a * (1 + more)));
    });
    return { ...G, f, p: G.p.clone().addScaledVector(c, 1 - k) };
  };
  const g0 = base.grip, g1 = base.pgrip, grip = g0 && { Left: fit(g0.Left, 'Left', curl), Right: fit(g0.Right, 'Right', 0) };
  const pgrip = g1 && { Left: fit(g1.Left, 'Left', curl / 2), Right: fit(g1.Right, 'Right', 0), Shield: fit(g1.Shield, 'Left', 0) };
  return { root, N, P, clips, grip, pgrip, leg: r, pocket: pocket && P.RightArm.clone().add(V(...pocket)).sub(P.Spine2) };
}
function build(base, B) {
  const { hk, sit } = OP_BODY[B.id], J = {}; for (const [k, v] of Object.entries(B.J)) J[k] = V(...v);
  const { root, N, P, clips, grip, pgrip, pocket } = reframe(base, J, OP_BODY[B.id], (root) => { const drop = []; root.traverse(o => { if (o.isMesh || o.name.startsWith('anat_')) drop.push(o); }); for (const o of drop) o.removeFromParent(); });
  const m = new THREE.SkinnedMesh(B.lods[0], B.mat); m.name = 'person'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  (root.getObjectByName('soldierBody') || root).add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B.bones.map(n => N[n])), m.matrixWorld);
  return { scene: root, clips, rifle: base.rifle, P, materials: base.materials, build: 'op', anatomy: null, headOff: B.J.eye ? B.J.eye[1] - P.Head.y : 0.1 * hk, layerCtx: null, grip, pgrip, hk, sit, pocket, lods: true, lodDist: LITE || PHONE ? [7, 18] : [12, 32], op: B.id };
}
// 실사 사람(people.js)이 자기 키 · 다리 · 어깨 비율로 서게 하는 템플릿 (캠페인 인물). F = { J: { 관절: [x, y, z] (왼쪽만 · T포즈 m) }, hand: 손 크기, hk }
export function personFrame(base, F, id) {
  const J = {}, P0 = base.P; for (const [k, v] of Object.entries(F.J)) { J[k] = V(...v); if (k.startsWith('Left')) J[k.replace('Left', 'Right')] = V(-v[0], v[1], v[2]); }
  for (const s of ['Left', 'Right']) for (const k of Object.keys(P0)) if (k.startsWith(s + 'Hand') && k !== s + 'Hand') J[k] = P0[k].clone().sub(P0[s + 'Hand']).multiplyScalar(F.hand || 1).add(J[s + 'Hand']);
  const { root, P, clips, grip, pgrip, pocket } = reframe(base, J, F);
  root.traverse(o => { if (o.isSkinnedMesh) { o.skeleton.boneInverses = []; o.skeleton.calculateInverses(); } });   // 되돌림 행렬은 원본과 나눠 쓰던 것이라 새로 만듦
  return { ...base, scene: root, P, clips, grip, pgrip, hk: F.hk || 1, pocket: pocket || base.pocket, frame: id };
}

const tpls = new Map(), wait = new Map();   // id → 다 만든 템플릿 · 만드는 중인 약속
export const preloadOperator = (id) => { loadBody(OP_BODY[id] ? id : 'base').catch(() => {}); };   // 파일만 미리 받기
export const operatorNow = (id) => tpls.get(OP_BODY[id] ? id : 'base') || null;
export function loadOperator(id, base) {
  if (!OP_BODY[id]) id = 'base';
  if (!wait.has(id)) wait.set(id, loadBody(id).then(B => { const t = build(base, B); tpls.set(id, t); return t; }).catch(e => { wait.delete(id); throw e; }));
  return wait.get(id);
}
