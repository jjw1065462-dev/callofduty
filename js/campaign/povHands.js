// 레이스 자신의 두 손 (1인칭, 세계 속): 컷신에서 물건을 집거나 상처를 누르고, 후송 때 조끼 목덜미를 움켜쥠
//   어깨는 카메라에 매달려 있고, 손은 세계 좌표의 목표(손바닥 가운데 at · 손가락 방향 k · 손바닥이 향하는 쪽 n)를 따라감. 소매 · 장갑은 총을 들 때와 같은 것
//   set(-1 왼손 | 1 오른손, { at, k, n, pose, rate }) · hide(쪽) · update(dt, camera)
import * as THREE from 'three';
import { makeArms, HAND_POSES, lerpPose } from '../assets/arms.js';
import { upperArmGeo } from '../modes/insertion.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const PALM = V(0, -0.012, -0.055);   // 손목 원점에서 손바닥 가운데까지
export { HAND_POSES };
const basis = (k, n) => { const z = k.clone().negate().normalize(), y = n.clone().negate(); y.addScaledVector(z, -y.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); };

export class PovHands {
  constructor(lib, scene) {
    const A = this.A = makeArms(lib, { player: true }), g = this.g = new THREE.Group(); scene.add(g); g.name = 'povHands';
    this.arms = [-1, 1].map(side => {
      const api = A.arm(side), box = new THREE.Group(); box.add(api.group); g.add(box);
      const upper = new THREE.Mesh(new THREE.BufferGeometry(), [A.materials.skin, A.materials.shirt]), cap = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), A.materials.shirt); box.add(upper, cap); box.visible = false;
      return { side, api, box, upper, cap, p: V(), q: new THREE.Quaternion(), T: null, k: 0, pose: HAND_POSES.relaxed, sh: V(side * 0.2, -0.27, 0.08) };
    });
    g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; } o.userData.dyn = o.userData.noCull = true; });
    this.look = ''; this.shake = 0; this.t = 0;
  }
  arm(side) { return this.arms[side < 0 ? 0 : 1]; }
  set(side, T) { const B = this.arm(side); if (!B.T && T) B.snap = true; if (T) T.pose ||= HAND_POSES.relaxed; B.T = T; return this; }
  hide(side) { if (side == null) { this.hide(-1); this.hide(1); return; } const B = this.arm(side); B.T = null; B.box.visible = false; }
  // yaw: 어깨가 향하는 쪽 (없으면 카메라 방향)
  update(dt, cam, yaw = null) {
    this.t += dt; const A = this.A, lk = A.look() || {}, C = A.consts;
    if (this.look !== (lk.key || '-')) { this.look = lk.key || '-'; for (const B of this.arms) { B.upper.geometry.dispose(); B.upper.geometry = upperArmGeo(lk.sleeve === 'long' ? 0 : lk.bare || 0, C, lk.muscle || 0); B.upper.material = [A.skinMaterial(), A.materials.shirt]; } }
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'), yq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw ?? e.y, 0));
    for (const B of this.arms) {
      const T = B.T; B.box.visible = !!T; if (!T) continue; const s = B.side, api = B.api, at = typeof T.at === 'function' ? T.at() : T.at, kd = typeof T.k === 'function' ? T.k() : T.k, nd = typeof T.n === 'function' ? T.n() : T.n;
      const q = basis(kd, nd), p = at.clone().sub(PALM.clone().applyQuaternion(q)), w = B.snap ? 1 : 1 - Math.exp(-dt * (T.rate ?? 9));
      if (this.shake) p.add(V(Math.sin(this.t * 41 + s) * 0.0018, Math.sin(this.t * 53) * 0.0022, 0).multiplyScalar(this.shake));
      B.snap = false; B.p.lerp(p, w); B.q.slerp(q, w); B.pose = w >= 1 ? T.pose : lerpPose(B.pose, T.pose, Math.min(1, w * 1.3));
      // 어깨 → 팔꿈치 → 손목
      const S = B.sh.clone().applyQuaternion(yq).add(cam.position), J = V(0, 0, C.ZJ + C.JOINT).applyQuaternion(B.q).add(B.p), d = V(), a = 0.3 * (lk.reach || 1), b = C.FORE_LEN + C.JOINT, mx = (a + b) * 0.985;
      let D = d.subVectors(J, S).length(); if (D > mx) { S.addScaledVector(d.normalize(), D - mx); D = mx; } d.subVectors(J, S).normalize();
      const al = (a * a + D * D - b * b) / (2 * D), hg = Math.sqrt(Math.max(0, a * a - al * al)), pole = V(s * (T.out ?? 0.7), T.down ?? -0.8, 0.25).applyQuaternion(yq); pole.addScaledVector(d, -pole.dot(d)).normalize(); const E = S.clone().addScaledVector(d, al).addScaledVector(pole, hg);
      api.hand.position.copy(B.p); api.hand.quaternion.copy(B.q); api.elbow.copy(E); api.extra = 0.03; api.setPose(B.pose); api.update();
      E.copy(J).addScaledVector(api.forearmDir, b); const up = S.clone().sub(E), len = up.length(), th = 0.047 * (lk.upper || 1); B.upper.position.copy(E); B.upper.quaternion.setFromUnitVectors(UP, up.normalize()); B.upper.scale.set(th, len, th);
      const cw = 0.0535 * Math.max(lk.upper || 1, (lk.thick || 1) * 1.05); B.cap.position.copy(E); B.cap.quaternion.setFromUnitVectors(UP, api.forearmDir); B.cap.scale.set(cw, cw * 1.15, cw);
    }
  }
}
