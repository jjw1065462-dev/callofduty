// 쓰러질 때의 래그돌 (Rapier): 몸통·머리·팔다리 11조각을 관절로 잇고, 죽는 순간의 자세에서 물리에 맡김
// 무릎·팔꿈치·허리·목·고관절은 한 축으로만 굽고 각도 제한이 있어서 꺾이지 않는 방향으로는 안 꺾임
// 조각끼리도 부딪혀서(관절로 바로 이어진 쌍만 제외) 팔다리가 몸 속으로 파고들지 않음
import * as THREE from 'three';
import { R, RAGDOLL_GROUPS } from '../physics.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = V(), _t = V(), _m = new THREE.Matrix4();
const DENSITY = 900;
// 관절별 근육 긴장 세기 (가속도 기준 모터 강성): 허리·고관절이 가장 버티고, 무릎은 먼저 꺾이고, 팔꿈치는 거의 힘이 없음
const TONE = { chest: 140, head: 40, UpLeg: 95, Leg: 55, ForeArm: 8 };
const TONE_T = 0.8;   // 긴장이 다 풀리는 시간 (초)

// 조각: 이름, 움직일 뼈, 시작/끝 지점(뼈 이름), 반지름, 부모 조각, 관절
// 관절: ['hinge', 축 이름, 최소, 최대] 또는 ['ball']
const SEGS = [
  { n: 'pelvis', bone: 'Hips', a: 'LeftUpLeg', b: 'RightUpLeg', r: 0.12 },
  { n: 'chest', bone: 'Spine1', a: 'Spine1', b: 'Neck', box: [0.165, 0, 0.12], parent: 'pelvis', at: 'Spine1', joint: ['hinge', 'x', -0.9, 0.35] },
  { n: 'head', bone: 'Head', a: 'Head', b: 'HeadTop_End', ball: 0.115, parent: 'chest', at: 'Head', joint: ['hinge', 'x', -0.75, 0.45] },
];
for (const s of ['Left', 'Right']) {
  SEGS.push(
    { n: s + 'Arm', bone: s + 'Arm', a: s + 'Arm', b: s + 'ForeArm', r: 0.055, parent: 'chest', at: s + 'Arm', joint: ['ball'] },
    { n: s + 'ForeArm', bone: s + 'ForeArm', a: s + 'ForeArm', b: s + 'Hand', ext: 0.09, r: 0.045, parent: s + 'Arm', at: s + 'ForeArm', joint: ['elbow'] },
    { n: s + 'UpLeg', bone: s + 'UpLeg', a: s + 'UpLeg', b: s + 'Leg', r: 0.085, parent: 'pelvis', at: s + 'UpLeg', joint: ['hinge', 'x', -0.35, 1.7] },
    { n: s + 'Leg', bone: s + 'Leg', a: s + 'Leg', b: s + 'Foot', r: 0.06, parent: s + 'UpLeg', at: s + 'Leg', joint: ['hinge', 'x', -2.3, 0.04] },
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

export class Ragdoll {
  // nodes: 이름 → Object3D (모델 안의 뼈/끝점), ref: 기준 회전(병사 몸의 월드 회전)
  // skip: 떨어져 나간 조각 이름 (그 조각은 만들지 않음)
  constructor(world, nodes, ref, skip = null) {
    this.world = world; this.parts = []; this.joints = []; this.tone = []; this.t = 0; this.stage = 0;
    const wp = (n) => nodes[n].getWorldPosition(V());
    const refInv = ref.clone().invert();
    const xAxis = V(1, 0, 0).applyQuaternion(ref);
    const byName = {};
    for (const S of SEGS) {
      if (skip?.has(S.n)) continue;
      const A = wp(S.a), B = wp(S.b);
      if (S.ext) B.add(B.clone().sub(A).normalize().multiplyScalar(S.ext));
      const c = A.clone().add(B).multiplyScalar(0.5), len = A.distanceTo(B);
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(c.x, c.y, c.z)
        .setRotation({ x: ref.x, y: ref.y, z: ref.z, w: ref.w }).setLinearDamping(0.25).setAngularDamping(1.8)
        .setCcdEnabled(S.n === 'pelvis' || S.n === 'chest'));   // 몸통만 연속 충돌 (빠르게 날아가도 바닥·벽을 뚫지 않게) · 팔다리까지 켜면 바닥에서 떨림
      body.setAdditionalSolverIterations?.(4);   // 관절이 늘어나거나 떨리지 않게
      // 충돌체: 조각 방향에 맞춰 회전 (몸 좌표 기준)
      const cq = refInv.clone().multiply(basisQ(B.clone().sub(A), xAxis));
      let desc;
      if (S.ball) desc = R.ColliderDesc.ball(S.ball);
      else if (S.box) desc = R.ColliderDesc.cuboid(S.box[0], len / 2 + 0.03, S.box[2]);
      else desc = R.ColliderDesc.capsule(Math.max(0.01, len / 2 - S.r * 0.5), S.r);
      desc.setRotation({ x: cq.x, y: cq.y, z: cq.z, w: cq.w }).setDensity(DENSITY).setFriction(0.9).setRestitution(0.05)
        .setCollisionGroups(RAGDOLL_GROUPS);
      world.createCollider(desc, body);
      const bone = nodes[S.bone], bq = bone.getWorldQuaternion(new THREE.Quaternion());
      const part = { S, body, bone, offQ: ref.clone().invert().multiply(bq), offP: wp(S.bone).sub(c).applyQuaternion(refInv), A, B,
        pp: c.clone(), cp: c.clone(), pq: ref.clone(), cq: ref.clone() };   // 물리 단계 사이 보간용 (이전·현재)
      this.parts.push(part); byName[S.n] = part;
      // 관절 (부모 조각과 연결)
      if (S.parent) {
        const P = byName[S.parent], J = wp(S.at);
        const a1 = J.clone().sub(P.body.translation()).applyQuaternion(refInv);
        const a2 = J.clone().sub(c).applyQuaternion(refInv);
        let data, lim = null;
        if (S.joint[0] === 'ball') data = R.JointData.spherical(a1, a2);
        else {
          let axis, lo, hi;
          if (S.joint[0] === 'elbow') {
            // 팔꿈치: 지금 굽은 면에 수직인 축. 더 굽히는 쪽(+)으로만 크게
            const u = P.B.clone().sub(P.A).normalize(), f = B.clone().sub(A).normalize();
            axis = V().crossVectors(u, f);
            const bend = Math.acos(Math.max(-1, Math.min(1, u.dot(f))));
            if (axis.lengthSq() < 0.01) axis = xAxis.clone();
            axis.normalize().applyQuaternion(refInv);
            lo = -bend + 0.03; hi = 2.5 - bend;
          } else { axis = V(1, 0, 0); lo = S.joint[2]; hi = S.joint[3]; }
          data = R.JointData.revolute(a1, a2, axis);
          lim = [lo, hi];
        }
        const j = world.createImpulseJoint(data, P.body, body, true);
        if (lim) { j.setLimits(lim[0], lim[1]); j.configureMotorVelocity?.(0, 0.6); } // 모터(목표 속도 0) = 관절 마찰
        j.setContactsEnabled?.(false);
        this.joints.push(j);
        // 근육 긴장: 죽는 순간 자세를 잠깐 붙잡고 있다가 풀림 → 인형처럼 흐느적이지 않고 무릎·허리부터 꺾이며 무너짐
        if (lim) this.tone.push({ j, k: TONE[S.n.replace(/^(Left|Right)/, '')] ?? 20, lo: lim[0], hi: lim[1] });
      }
    }
    this.byName = byName; this.hold = 2;
  }
  // 매 프레임 (병사 update 에서): 근육 긴장 풀기 → 자리 잡으면 감쇠를 키워 떨림 없이 멈추게 → 결국 재움
  tick(dt) {
    this.t += dt;
    const t = this.t;
    if (this.stage === 0) {
      const f = Math.max(0, 1 - t / TONE_T), e = f * f;
      for (const T of this.tone) T.j.configureMotorPosition?.(0, T.k * e, 6 + 4 * e);
      if (f <= 0) { for (const T of this.tone) T.j.configureMotorVelocity?.(0, 0.6); this.stage = 1; }
    }
    if (this.stage === 1 && t > 1.3) { for (const p of this.parts) { p.body.setLinearDamping(1.2); p.body.setAngularDamping(4.5); } this.stage = 2; }
    if (this.stage === 2 && t > 2.6) { for (const p of this.parts) { p.body.setLinearDamping(3); p.body.setAngularDamping(9); } this.stage = 3; }
    if (this.stage === 3 && (t > 6 || (t > 3 && this.speed() < 0.35))) { for (const p of this.parts) p.body.sleep(); this.stage = 4; }
  }
  speed() { let m = 0; for (const p of this.parts) { const v = p.body.linvel(); m = Math.max(m, Math.hypot(v.x, v.y, v.z)); } return m; }
  // 물리 한 단계가 끝날 때마다: 이전 ← 현재, 현재 ← 물리 결과
  snap() {
    if (this.sleeping()) { if (this.hold > 0) this.hold--; } else this.hold = 2;
    if (this.hold <= 0) return;
    for (const p of this.parts) {
      const t = p.body.translation(), r = p.body.rotation();
      p.pp.copy(p.cp); p.pq.copy(p.cq); p.cp.set(t.x, t.y, t.z); p.cq.set(r.x, r.y, r.z, r.w);
    }
  }
  // 그려야 하는지 (보간 중이면 멈춘 뒤 한두 번 더)
  active(interp) { return interp ? this.hold > 0 : !this.sleeping(); }

  // 총알/폭발 충격 (월드 좌표)
  impulse(point, vec) {
    let best = null, bd = Infinity;
    for (const p of this.parts) { const t = p.body.translation(); const d = (t.x - point.x) ** 2 + (t.y - point.y) ** 2 + (t.z - point.z) ** 2; if (d < bd) { bd = d; best = p; } }
    if (best) best.body.applyImpulseAtPoint(vec, point, true);
  }
  // 폭발: 조각마다 폭발 중심에서의 거리에 따라 다르게 (가까운 다리가 더 세게 → 발이 쓸려 나가며 넘어짐)
  // F: 가장 가까운 조각의 속도 변화(m/s), lift: 위로 뜨는 비율
  blast(c, F, lift = 0.4) {
    for (const p of this.parts) {
      const t = p.body.translation(), dx = t.x - c.x, dz = t.z - c.z, dy = t.y - c.y;
      const hd = Math.max(0.05, Math.hypot(dx, dz)), d = Math.hypot(hd, dy);
      const k = F / (1 + 0.9 * Math.max(0, d - 0.5)), m = p.body.mass();
      p.body.applyImpulse({ x: dx / hd * k * m, y: (k * lift + 0.3) * m, z: dz / hd * k * m }, true);
    }
  }
  // 조각들에 같은 속도 변화 (names 없으면 전부)
  push(vec, names = null) {
    for (const p of this.parts) if (!names || names.includes(p.S.n)) p.body.applyImpulse({ x: vec.x * p.body.mass(), y: vec.y * p.body.mass(), z: vec.z * p.body.mass() }, true);
  }

  // 물리 결과를 뼈에 옮김 (부모 조각부터 순서대로). alpha: 이전·현재 물리 단계 사이 위치 (없으면 지금 물리 값 그대로)
  sync(setWorldQuat, alpha = null) {
    for (const p of this.parts) {
      let t;
      if (alpha == null) { const r = p.body.rotation(); _q.set(r.x, r.y, r.z, r.w); t = p.body.translation(); }
      else { _q.slerpQuaternions(p.pq, p.cq, alpha); t = _t.lerpVectors(p.pp, p.cp, alpha); }
      if (p.S.n === 'pelvis') {
        _p.copy(p.offP).applyQuaternion(_q).add(t);
        p.bone.position.copy(p.bone.parent.worldToLocal(_p));
      }
      setWorldQuat(p.bone, _q2.copy(_q).multiply(p.offQ));
    }
  }
  sleeping() { return this.parts.every(p => p.body.isSleeping()); }
  center() { const t = this.byName.chest.body.translation(); return V(t.x, t.y, t.z); }
  dispose() { for (const p of this.parts) this.world.removeRigidBody(p.body); this.parts = []; this.joints = []; }
}
