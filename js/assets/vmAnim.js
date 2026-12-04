// 1인칭 키프레임 애니메이션 도우미 (재장전 · 투척)
//  키: { t(초), h: 손 자세 이름, ho: 손 위치 오프셋[3], gp: 총 위치[3], gr: 총 회전[3], e: 이 키로 들어오는 보간 }
//  빠진 값은 앞 키 값을 그대로 이어 씀. 사건(효과음) 시각에 맞춰 키를 놓음
import * as THREE from 'three';

export const EASE = {
  smooth: t => t * t * (3 - 2 * t),
  in: t => t * t * t,                       // 천천히 → 빠르게 (탁 부딪힘)
  out: t => 1 - (1 - t) ** 3,               // 빠르게 → 천천히 (확 빼냄)
  lin: t => t,
};
const Z3 = [0, 0, 0];
export const mix3 = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
export const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

export function track(keys, defaults = {}) {
  let prev = { h: 'rest', ho: Z3, gp: Z3, gr: Z3, ...defaults };
  const K = keys.map(k => (prev = { ...prev, e: 'smooth', ...k }));
  return (t) => {
    if (t <= K[0].t) return { a: K[0], b: K[0], e: 0 };
    for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1].t) {
      const a = K[i], b = K[i + 1];
      return { a, b, e: EASE[b.e]((t - a.t) / Math.max(1e-4, b.t - a.t)) };
    }
    const l = K[K.length - 1]; return { a: l, b: l, e: 0 };
  };
}
export const val = (s, k) => mix3(s.a[k], s.b[k], s.e);

// 사건 순간의 반동: 빠르게 튀었다가 감쇠 (amp 는 [p3, r3])
export function jolts(t, list) {
  const p = [0, 0, 0], r = [0, 0, 0];
  for (const j of list) {
    const x = t - j.t; if (x < 0 || x > 0.5) continue;
    const f = (1 - Math.exp(-x * 70)) * Math.exp(-x * 11);
    if (j.p) for (let i = 0; i < 3; i++) p[i] += j.p[i] * f;
    if (j.r) for (let i = 0; i < 3; i++) r[i] += j.r[i] * f;
  }
  return { p, r };
}

// 손: 두 자세 사이 보간 + 오프셋
export function applyHand(arm, snaps, s) {
  const A = snaps[s.a.h], B = snaps[s.b.h];
  arm.blend(A, B, s.e);
  const o = val(s, 'ho');
  arm.hand.position.x += o[0]; arm.hand.position.y += o[1]; arm.hand.position.z += o[2];
  arm.update();
}

// 손에 붙은 물건(탄창·고리): 손이 기준 자세(ref)에서 움직인 만큼 같이 움직임. base: 물건의 기준 행렬
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _s = new THREE.Vector3();
export function follow(obj, hand, ref, base) {
  hand.updateMatrix();
  _r.compose(ref.p, ref.q, _s.set(1, 1, 1)).invert();
  _m.multiplyMatrices(hand.matrix, _r);
  if (base) _m.multiply(base);
  _m.decompose(obj.position, obj.quaternion, _s);
}
export function reset(obj, base) {
  if (base) base.decompose(obj.position, obj.quaternion, _s);
  else { obj.position.set(0, 0, 0); obj.quaternion.identity(); }
}

// 손을 원하는 방향으로 둠. back: 손등 방향, fwd: 손가락 방향, 접점(contact)은 손바닥 가운데
export function placeHand(arm, contact, back, fwd, pose, palm = new THREE.Vector3(0, -0.022, -0.035)) {
  const y = back.clone().normalize(), z = fwd.clone().normalize().negate();
  z.addScaledVector(y, -z.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  arm.hand.quaternion.copy(q);
  arm.hand.position.copy(contact).sub(palm.clone().applyQuaternion(q));
  if (pose) arm.setPose(pose);
  return arm.snap();
}
