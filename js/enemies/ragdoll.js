// 쓰러질 때의 래그돌 (Rapier): 몸통·머리·팔다리 11조각을 관절로 잇고, 죽는 순간의 자세에서 물리에 맡김 (병사 · 좀비 공용)
//   축 늘어짐: 근육 긴장은 아주 잠깐만 → 무릎 · 허리부터 꺾여 그 자리에 무너짐. 관절마다 마찰이 있어 덜렁거리지 않음
//   안 날아감: 충격은 '속도 변화'로 바꿔 한도를 두고, 물리 한 단계마다 조각 속도도 한도 안으로
//   안 떨림: 팔다리는 자기 몸통의 작은 심하고만 부딪힘(팔다리끼리는 통과 → 총 쥔 두 팔이 서로 밀어내지 않음),
//            관절 각도 제한은 '죽는 순간 자세'가 아니라 사람 몸 기준, 느려지면 감쇠를 키워 바로 재움
import * as THREE from 'three';
import { R, GROUP, groups } from '../physics.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _q = new THREE.Quaternion(), _p = V(), _t = V(), _m = new THREE.Matrix4();
const DENSITY = 900;
const LIMB = 0x0010, CORE = 0x0020, TORSO = 0x0040, CORPSE = 0x0080, WORLD_F = 0xffff & ~GROUP.PLAYER & ~GROUP.PROJECTILE & ~GROUP.RAGDOLL & ~LIMB & ~CORE & ~TORSO;
const G_TORSO = groups(GROUP.RAGDOLL | TORSO, WORLD_F | TORSO), G_LIMB = groups(GROUP.RAGDOLL | LIMB, (WORLD_F & ~CORPSE) | CORE), G_CORE = groups(GROUP.RAGDOLL | CORE, LIMB);
// 굳은 시체의 충돌 상자: 플레이어 · 몸통만 부딪힘 (그 위에서 쓰러질 때 겹친 다리가 튕겨 오르지 않게)
export const CORPSE_GROUPS = groups(CORPSE, 0xffff);
const TONE_T = 0.38;                  // 긴장이 다 풀리는 시간 (초)
const AX = { x: 3, y: 4, z: 5 };      // Rapier 관절 회전 축 번호

// 조각: 이름, 시작/끝 지점, 반지름(사람 크기), 부모 조각, 관절
//   관절 각도(라디안, 몸 기준): x 앞뒤 굽힘 · y 비틀기 · z 옆으로 (z 는 [안쪽, 바깥쪽]). mu 마찰 · tone 처음 긴장
const SEGS = [
  { n: 'pelvis', a: 'LeftUpLeg', b: 'RightUpLeg', r: 0.115, core: 0.07 },
  { n: 'chest', a: 'Spine1', b: 'Neck', box: [0.16, 0, 0.115], core: 0.08, parent: 'pelvis', at: 'Spine1', x: [-0.95, 0.3], y: [-0.4, 0.4], z: [-0.35, 0.35], mu: 7, tone: 45 },
  { n: 'head', a: 'Head', b: 'HeadTop_End', ball: 0.105, parent: 'chest', at: 'Head', x: [-0.8, 0.55], y: [-0.7, 0.7], z: [-0.5, 0.5], mu: 5, tone: 10 },
];
for (const s of ['Left', 'Right']) {
  SEGS.push(
    { n: s + 'Arm', a: s + 'Arm', b: s + 'ForeArm', r: 0.05, parent: 'chest', at: s + 'Arm', free: true, mu: 3 },
    { n: s + 'ForeArm', a: s + 'ForeArm', b: s + 'Hand', ext: 0.09, r: 0.042, parent: s + 'Arm', at: s + 'ForeArm', elbow: true, mu: 3, tone: 4 },
    { n: s + 'UpLeg', a: s + 'UpLeg', b: s + 'Leg', r: 0.075, parent: 'pelvis', at: s + 'UpLeg', x: [-0.3, 1.9], y: [-0.4, 0.4], z: [-0.2, 0.75], side: true, mu: 6, tone: 30 },
    { n: s + 'Leg', a: s + 'Leg', b: s + 'Foot', r: 0.055, parent: s + 'UpLeg', at: s + 'Leg', knee: [-2.35, 0.02], mu: 5, tone: 14 },
  );
}

// y축을 dir 로, x축을 xHint 쪽으로 두는 회전
function basisQ(dir, xHint) {
  const y = dir.clone().normalize(), x = xHint.clone().addScaledVector(y, -xHint.dot(y));
  if (x.lengthSq() < 1e-6) x.set(1, 0, 0).addScaledVector(y, -y.x);
  x.normalize();
  const z = V().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(x, y, z));
}
const clampR = (lo, hi) => [Math.max(-3.0, Math.min(lo, -0.03)), Math.min(3.0, Math.max(hi, 0.03))];   // 지금 자세(0)는 늘 허용 → 시작하자마자 튕기지 않음

export class Ragdoll {
  // pos: (지점 이름) → 월드 위치, ref: 기준 회전 (몸이 -z 를 볼 때의 월드 회전)
  // o: { skip 떨어져 나간 조각, s 크기, vel 죽는 순간의 이동 속도, vmax 조각 속도 한도 }
  constructor(world, pos, ref, { skip = null, s: K = 1, vel = null, vmax = 5 } = {}) {
    this.world = world; this.parts = []; this.joints = []; this.tone = []; this.t = 0; this.stage = 0; this.slow = 0;
    this.K = K; this.vmax = vmax * Math.sqrt(K); this.budget = 0;
    const refInv = ref.clone().invert(), xAxis = V(1, 0, 0).applyQuaternion(ref), byName = {};
    const loc = (v) => v.applyQuaternion(refInv);
    for (const S of SEGS) {
      if (skip?.has(S.n)) continue;
      const A = pos(S.a).clone(), B = pos(S.b).clone();
      if (S.ext) B.add(B.clone().sub(A).normalize().multiplyScalar(S.ext * K));
      const c = A.clone().add(B).multiplyScalar(0.5), len = A.distanceTo(B), P = S.parent && byName[S.parent];
      if (S.parent && !P) continue;
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(c.x, c.y, c.z)
        .setRotation({ x: ref.x, y: ref.y, z: ref.z, w: ref.w }).setLinearDamping(0.15).setAngularDamping(1.6)
        .setCcdEnabled(!S.parent || S.n === 'chest'));   // 몸통만 연속 충돌 (바닥·벽을 뚫지 않게)
      body.setAdditionalSolverIterations?.(4);
      if (vel) body.setLinvel({ x: vel.x, y: vel.y, z: vel.z }, true);
      // 충돌체: 조각 방향에 맞춰 회전 (몸 좌표 기준)
      const cq = refInv.clone().multiply(basisQ(B.clone().sub(A), xAxis)), rot = { x: cq.x, y: cq.y, z: cq.z, w: cq.w }, limb = !S.core && !S.ball;
      const desc = S.ball ? R.ColliderDesc.ball(S.ball * K) : S.box ? R.ColliderDesc.cuboid(S.box[0] * K, len / 2 + 0.03 * K, S.box[2] * K) : R.ColliderDesc.capsule(Math.max(0.01, len / 2 - S.r * K * 0.5), S.r * K);
      world.createCollider(desc.setRotation(rot).setDensity(DENSITY).setFriction(limb ? 0.8 : 1.0).setRestitution(0).setCollisionGroups(limb ? G_LIMB : G_TORSO), body);
      if (S.core) world.createCollider(R.ColliderDesc.capsule(Math.max(0.01, len / 2 - S.core * K), S.core * K).setRotation(rot).setDensity(0).setFriction(0.3).setCollisionGroups(G_CORE), body);
      const part = { S, body, c0: c.clone(), pp: c.clone(), cp: c.clone(), pq: ref.clone(), cq: ref.clone(), A, B, m: body.mass() };   // pp · cp: 물리 단계 사이 보간용
      this.parts.push(part); byName[S.n] = part;
      if (P) this.link(P, part, pos(S.at), loc, ref, xAxis);
    }
    this.byName = byName; this.ref = ref.clone(); this.refInv = refInv; this.hold = 2;
  }
  // 관절: 부모 조각과 연결 + 각도 제한 + 마찰
  link(P, C, J, loc, ref, xAxis) {
    const S = C.S, a1 = loc(J.clone().sub(P.c0)), a2 = loc(J.clone().sub(C.c0)), set = this.world.impulseJoints.raw;
    const u = P.B.clone().sub(P.A).normalize(), f = C.B.clone().sub(C.A).normalize(); let j, axes;
    if (S.elbow || S.knee) {
      let axis = xAxis.clone(), lo, hi;
      if (S.elbow) {   // 팔꿈치: 지금 굽은 면에 수직인 축. 더 굽히는 쪽(+)으로만 크게
        axis = V().crossVectors(u, f); const bend = Math.acos(Math.max(-1, Math.min(1, u.dot(f))));
        if (axis.lengthSq() < 0.01) axis.copy(xAxis); lo = 0.05 - bend; hi = 2.4 - bend;
      } else { const now = Math.atan2(V().crossVectors(u, f).dot(xAxis), u.dot(f)); lo = S.knee[0] - now; hi = S.knee[1] - now; }
      j = this.world.createImpulseJoint(R.JointData.revolute(a1, a2, loc(axis.normalize())), P.body, C.body, true);
      j.setLimits(...clampR(lo, hi)); axes = [3];   // 경첩 축
    } else {
      j = this.world.createImpulseJoint(R.JointData.spherical(a1, a2), P.body, C.body, true); axes = [3, 4, 5];
      if (!S.free) {   // 지금 각도: 다리는 아래, 몸통·머리는 위가 0
        const d = loc(f.clone()), up = S.side ? -1 : 1, nx = Math.atan2(d.z * up, d.y * up), nz = Math.atan2(-d.x * up, d.y * up), out = S.side ? Math.sign(a1.x) || 1 : 1;
        let zl = S.z; if (S.side && out < 0) zl = [-S.z[1], -S.z[0]];   // 바깥쪽 = 엉덩이에서 그 다리가 붙은 쪽
        for (const [k, l, n] of [['x', S.x, nx], ['y', S.y, 0], ['z', zl, nz]]) set.jointSetLimits(j.handle, AX[k], ...clampR(l[0] - n, l[1] - n));
      }
    }
    j.setContactsEnabled?.(false);
    this.joints.push(j); this.tone.push({ j, set, axes, k: S.tone || 0, mu: S.mu });
    for (const a of axes) set.jointConfigureMotorVelocity(j.handle, a, 0, S.mu);
  }
  // 매 프레임: 근육 긴장 풀기 → 느려지면 감쇠를 키워 떨림 없이 멈추고 → 재움
  tick(dt) {
    this.t += dt; const t = this.t; this.budget = Math.max(0, this.budget - dt * 1.5);
    if (this.stage === 4) return;
    if (this.stage === 0) {
      const e = Math.max(0, 1 - t / TONE_T) ** 2;
      for (const T of this.tone) if (T.k) for (const a of T.axes) T.set.jointConfigureMotorPosition(T.j.handle, a, 0, T.k * e, T.mu);
      if (e <= 0) { this.stage = 1; for (const T of this.tone) for (const a of T.axes) T.set.jointConfigureMotorVelocity(T.j.handle, a, 0, T.mu * 0.4); }   // 힘이 다 풀림: 마찰도 줄여 축 늘어짐
      return;
    }
    const v = this.speed();
    if (this.stage === 1 && t > 0.6) { this.slow = v < 0.4 ? this.slow + dt : 0; if (this.slow > 0.2 || (t > 3.2 && v < 2)) { this.damp(1.6, 5); this.stage = 2; this.slow = 0; } }
    else if (this.stage === 2) {
      if (v > 1.6 && t < 5) { this.damp(0.15, 1.6); this.stage = 1; this.slow = 0; return; }
      this.slow = v < 0.09 ? this.slow + dt : 0; if (this.slow > 0.3 || t > 6.5) { for (const p of this.parts) p.body.sleep(); this.stage = 4; }
    }
  }
  damp(l, a) { for (const p of this.parts) { p.body.setLinearDamping(l); p.body.setAngularDamping(a); } }
  wake() { if (this.stage > 1) { this.stage = 1; this.slow = 0; this.t = Math.max(0.6, Math.min(this.t, 1)); this.damp(0.6, 3); } }
  speed() { let m = 0; for (const p of this.parts) { const v = p.body.linvel(); m = Math.max(m, Math.hypot(v.x, v.y, v.z)); } return m; }
  // 조각 속도 한도 (벽에 겹쳐 밀려나거나 관절이 튕겨도 날아가지 않음)
  limit() {
    const vm = this.vmax, wm = 11;
    for (const p of this.parts) {
      const v = p.body.linvel(), h = Math.hypot(v.x, v.z), up = vm * 0.75; let k = h > vm ? vm / h : 1;
      if (k < 1 || v.y > up || v.y < -14) p.body.setLinvel({ x: v.x * k, y: Math.max(-14, Math.min(up, v.y)), z: v.z * k }, true);
      const w = p.body.angvel(), a = Math.hypot(w.x, w.y, w.z);
      if (a > wm) { k = wm / a; p.body.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, true); }
    }
  }
  // 물리 한 단계가 끝날 때마다: 이전 ← 현재, 현재 ← 물리 결과
  snap() {
    if (this.sleeping()) { if (this.hold > 0) this.hold--; } else { this.hold = 2; this.limit(); }
    if (this.hold <= 0) return;
    for (const p of this.parts) {
      const t = p.body.translation(), r = p.body.rotation();
      p.pp.copy(p.cp); p.pq.copy(p.cq); p.cp.set(t.x, t.y, t.z); p.cq.set(r.x, r.y, r.z, r.w);
    }
  }
  // 그려야 하는지 (보간 중이면 멈춘 뒤 한두 번 더)
  active(interp) { return interp ? this.hold > 0 : !this.sleeping(); }

  // 총알 충격: 맞은 조각의 속도를 dv(m/s)만큼. 이어서 여러 발이면 점점 덜 밀림
  hitAt(point, dir, dv) {
    let best = null, bd = Infinity;
    for (const p of this.parts) { const t = p.body.translation(), d = (t.x - point.x) ** 2 + (t.y - point.y) ** 2 + (t.z - point.z) ** 2; if (d < bd) { bd = d; best = p; } }
    if (!best) return;
    dv = Math.min(dv, 2) / (1 + this.budget * 2); this.budget += 0.5; if (dv < 0.05) return;
    const t = best.body.translation(), k = dv * Math.min(best.m, 9 * this.K ** 3);
    this.wake(); best.body.applyImpulseAtPoint({ x: dir.x * k, y: Math.min(dir.y, 0.2) * k, z: dir.z * k }, { x: t.x + (point.x - t.x) * 0.4, y: t.y + (point.y - t.y) * 0.4, z: t.z + (point.z - t.z) * 0.4 }, true);
  }
  // 폭발: 조각마다 폭발 중심에서의 거리에 따라 다르게. F: 가장 가까운 조각의 속도 변화(m/s), lift: 위로 뜨는 비율
  blast(c, F, lift = 0.3) {
    this.wake(); F = Math.min(F, 6);
    for (const p of this.parts) {
      const t = p.body.translation(), dx = t.x - c.x, dz = t.z - c.z, dy = t.y - c.y;
      const hd = Math.max(0.3, Math.hypot(dx, dz)), d = Math.hypot(hd, dy), k = F / (1 + 0.7 * Math.max(0, d - 0.5)), m = p.m;
      p.body.applyImpulse({ x: dx / hd * k * m, y: (k * lift + 0.2) * m, z: dz / hd * k * m }, true);
    }
  }
  // 조각들에 같은 속도 변화 (names 없으면 전부)
  push(vec, names = null) {
    for (const p of this.parts) if (!names || names.includes(p.S.n)) p.body.applyImpulse({ x: vec.x * p.m, y: vec.y * p.m, z: vec.z * p.m }, true);
  }
  // 총에 맞아 쓰러질 때: 몸 전체는 살짝, 윗몸은 조금 더 → 그 자리에서 무너지며 맞은 쪽으로 넘어감. v 총알 세기(1.5 ~ 4.5)
  shot(dir, v, point) {
    const f = V(dir.x, 0, dir.z); if (f.lengthSq() > 1e-6) f.normalize(); v = Math.min(v, 4.5);
    this.push(f.clone().multiplyScalar(0.1 + v * 0.13)); this.push(f.multiplyScalar(0.12 + v * 0.2), ['chest', 'head']);
    if (point) this.hitAt(point, V(dir.x, dir.y, dir.z).normalize(), 0.3 + v * 0.3);
  }

  // 조각 p 의 지금 상태 → out { t 위치, d 처음 자세에서의 회전 변화 }
  at(p, alpha, out) {
    if (alpha == null) { const r = p.body.rotation(), t = p.body.translation(); out.d.set(r.x, r.y, r.z, r.w); out.t.set(t.x, t.y, t.z); }
    else { out.d.slerpQuaternions(p.pq, p.cq, alpha); out.t.lerpVectors(p.pp, p.cp, alpha); }
    out.d.multiply(this.refInv); return out;
  }
  sleeping() { return this.parts.every(p => p.body.isSleeping()); }
  center(out = V()) { const t = (this.byName.chest || this.byName.pelvis).body.translation(); return out.set(t.x, t.y, t.z); }
  dispose() { for (const p of this.parts) this.world.removeRigidBody(p.body); this.parts = []; this.joints = []; this.tone = []; }
}

// 뼈대에 붙이기: 뼈의 처음 월드 행렬을 기억해 두고, 조각이 움직인 만큼 돌려 놓음 (좌우 뒤집힌 모델도 됨)
//   map: 조각 이름 → 움직일 뼈. 부모 조각부터 차례로
export class RagBind {
  constructor(rag, map) {
    this.rag = rag; this.o = { t: V(), d: new THREE.Quaternion() }; this.list = [];
    for (const p of rag.parts) { const b = map[p.S.n]; if (!b) continue; this.list.push({ p, b, m0: b.matrixWorld.clone(), off: V().setFromMatrixPosition(b.matrixWorld).sub(p.c0) }); }
  }
  sync(alpha = null) {
    for (const L of this.list) {
      const { t, d } = this.rag.at(L.p, alpha, this.o), b = L.b, par = b.parent;
      const M = _m2.makeRotationFromQuaternion(d).multiply(_m3.copy(L.m0).setPosition(0, 0, 0));
      if (L.p.S.n === 'pelvis') { par.updateWorldMatrix(true, false); b.position.copy(par.worldToLocal(_p.copy(L.off).applyQuaternion(d).add(t))); }
      _m4.copy(par.matrixWorld).setPosition(0, 0, 0).invert().multiply(M); _m4.decompose(_t, _q, _s);
      b.quaternion.copy(_q); b.updateMatrix(); b.updateMatrixWorld(true);
    }
  }
}
const _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4(), _m4 = new THREE.Matrix4(), _s = V();
