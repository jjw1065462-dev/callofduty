// 레이스 자신의 두 손 (1인칭, 세계 속): 컷신에서 물건을 집거나 상처를 누르고, 후송 때 조끼 목덜미를 움켜쥠
//   어깨는 카메라에 매달려 있고, 손은 세계 좌표의 목표(손바닥 가운데 at · 손가락 방향 k · 손바닥이 향하는 쪽 n)를 따라감. 소매 · 장갑은 총을 들 때와 같은 것
//   set(-1 왼손 | 1 오른손, { at, k, n, pose, rate }) · hide(쪽) · update(dt, camera)
import * as THREE from 'three';
import { makeArms, HAND_POSES, lerpPose } from '../assets/arms.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const PALM = V(0, -0.012, -0.055);   // 손목 원점에서 손바닥 가운데까지
export { HAND_POSES };
const basis = (k, n) => { const z = k.clone().negate().normalize(), y = n.clone().negate(); y.addScaledVector(z, -y.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); };

// 이어진 소매: 어깨 S → 팔꿈치 E → 팔뚝 위쪽 J 를 둥글게 잇는 관. 팔꿈치 안쪽에 접힌 주름
const RN = 30, RD = 22;
function sleeveGeo() { const g = new THREE.BufferGeometry(), I = [], uv = []; for (let i = 0; i <= RN; i++) for (let j = 0; j <= RD; j++) uv.push(j / RD * 0.4, i / RN * 0.52); for (let i = 0; i < RN; i++) for (let j = 0; j < RD; j++) { const a = i * (RD + 1) + j, b = a + RD + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RN + 1) * (RD + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((RN + 1) * (RD + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); return g; }
const _p = V(), _t = V(), _x = V(), _y = V(), _pt = V(), _q = V(), G2 = (x, s) => Math.exp(-(x * x) / (2 * s * s)), sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function drawSleeve(m, S, E, J, thick, side) {
  const u = E.clone().sub(S), la = u.length(); u.divideScalar(la); const f = J.clone().sub(E), lb = f.length() * 0.62; f.normalize(); const c = Math.min(0.085, la * 0.4, lb * 0.55), A = E.clone().addScaledVector(u, -c), B = E.clone().addScaledVector(f, c), L1 = la - c, LC = c * 1.75, L2 = lb - c, tot = L1 + LC + L2, P = m.geometry.attributes.position, N = m.geometry.attributes.normal, bend = Math.acos(Math.max(-1, Math.min(1, u.dot(f)))), inn = f.clone().sub(u).normalize();   // 굽은 안쪽
  _x.copy(inn).addScaledVector(u, -inn.dot(u)); if (_x.lengthSq() < 1e-6) _x.set(side, 0, 0.2); _x.normalize(); let v = 0;
  for (let i = 0; i <= RN; i++) {
    const s = i / RN * tot; if (s < L1) { _p.copy(S).addScaledVector(u, s); _t.copy(u); } else if (s < L1 + LC) { const k = (s - L1) / LC, k1 = 1 - k; _p.set(0, 0, 0).addScaledVector(A, k1 * k1).addScaledVector(E, 2 * k * k1).addScaledVector(B, k * k); _t.copy(u).multiplyScalar(k1).addScaledVector(f, k).normalize(); } else { _p.copy(B).addScaledVector(f, s - L1 - LC); _t.copy(f); }
    _x.addScaledVector(_t, -_x.dot(_t)).normalize(); _y.crossVectors(_t, _x); const e = s - (L1 + LC / 2), end = sm((tot - s) / 0.05), r0 = (0.071 - 0.012 * sm(s / (L1 + 0.01)) - 0.004 * sm((e - 0.02) / 0.08)) * thick * (0.88 + 0.12 * end), cr = Math.min(1, bend / 1.2);
    for (let j = 0; j <= RD; j++) { const a = (j % RD) / RD * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), inner = Math.max(0, ca), w = (0.0046 * Math.sin(e * 165 + 1.6 * Math.sin(a * 2)) + 0.0026 * Math.sin(e * 290 + a * 3)) * G2(e, 0.055) * (0.35 + inner) * cr + 0.0019 * Math.sin(s * 74 + 2.1 * Math.sin(a * 2 + 1) + side) + 0.0014 * Math.sin(a * 5 + s * 30), r = r0 + w - 0.006 * G2(e, 0.03) * inner * cr + 0.004 * G2(e, 0.04) * Math.max(0, -ca) * cr; P.setXYZ(v++, _p.x + (_x.x * ca + _y.x * sa) * r, _p.y + (_x.y * ca + _y.y * sa) * r, _p.z + (_x.z * ca + _y.z * sa) * r); }
  }
  // 법선: 이웃한 점에서
  const W = RD + 1, at = (i, j, o) => o.fromBufferAttribute(P, Math.max(0, Math.min(RN, i)) * W + (j + RD) % RD); v = 0; for (let i = 0; i <= RN; i++) for (let j = 0; j <= RD; j++) { at(i + 1, j, _pt).sub(at(i - 1, j, _q)); at(i, j + 1, _x).sub(at(i, j - 1, _y)); _q.crossVectors(_x, _pt).normalize(); N.setXYZ(v++, _q.x, _q.y, _q.z); }
  P.needsUpdate = N.needsUpdate = true;
}

export class PovHands {
  constructor(lib, scene) {
    const A = this.A = makeArms(lib, { player: true }), g = this.g = new THREE.Group(); scene.add(g); g.name = 'povHands';
    this.arms = [-1, 1].map(side => {
      const api = A.arm(side), box = new THREE.Group(); box.add(api.group); g.add(box);
      const tube = new THREE.Mesh(sleeveGeo(), A.materials.shirt); box.add(tube); box.visible = false;
      return { side, api, box, tube, p: V(), q: new THREE.Quaternion(), T: null, k: 0, pose: HAND_POSES.relaxed, sh: V(side * 0.2, -0.27, 0.08) };
    });
    g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; } o.userData.dyn = o.userData.noCull = true; });
    this.shake = 0; this.t = 0;
  }
  arm(side) { return this.arms[side < 0 ? 0 : 1]; }
  set(side, T) { const B = this.arm(side); if (!B.T && T) B.snap = true; if (T) T.pose ||= HAND_POSES.relaxed; B.T = T; return this; }
  hide(side) { if (side == null) { this.hide(-1); this.hide(1); return; } const B = this.arm(side); B.T = null; B.box.visible = false; }
  // yaw: 어깨가 향하는 쪽 (없으면 카메라 방향)
  update(dt, cam, yaw = null) {
    this.t += dt; const A = this.A, lk = A.look() || {}, C = A.consts;
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'), yq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw ?? e.y, 0));
    for (const B of this.arms) {
      const T = B.T; B.box.visible = !!T; if (!T) continue; const s = B.side, api = B.api, at = typeof T.at === 'function' ? T.at() : T.at, kd = typeof T.k === 'function' ? T.k() : T.k, nd = typeof T.n === 'function' ? T.n() : T.n;
      const q = basis(kd, nd), p = at.clone().sub(PALM.clone().applyQuaternion(q)), w = B.snap ? 1 : 1 - Math.exp(-dt * (T.rate ?? 9));
      if (this.shake) p.add(V(Math.sin(this.t * 41 + s) * 0.0018, Math.sin(this.t * 53) * 0.0022, 0).multiplyScalar(this.shake));
      B.snap = false; B.p.lerp(p, w); B.q.slerp(q, w); B.pose = w >= 1 ? T.pose : lerpPose(B.pose, T.pose, Math.min(1, w * 1.3));
      // 어깨 → 팔꿈치 → 손목
      const S = B.sh.clone().applyQuaternion(yq).add(cam.position), J = V(0, 0, C.ZJ + C.JOINT).applyQuaternion(B.q).add(B.p), d = V(), a = 0.3 * (lk.reach || 1), b = C.FORE_LEN + C.JOINT, mx = (a + b) * 0.985;
      const S0 = S.clone(); let D = d.subVectors(J, S).length(); if (D > mx) { S.addScaledVector(d.normalize(), D - mx); D = mx; } d.subVectors(J, S).normalize();
      const al = (a * a + D * D - b * b) / (2 * D), hg = Math.sqrt(Math.max(0, a * a - al * al)), pole = V(s * (T.out ?? 0.7), T.down ?? -0.8, 0.25).applyQuaternion(yq); pole.addScaledVector(d, -pole.dot(d)).normalize(); const E = S.clone().addScaledVector(d, al).addScaledVector(pole, hg);
      api.hand.position.copy(B.p); api.hand.quaternion.copy(B.q); api.elbow.copy(E); api.extra = 0.03; api.setPose(B.pose); api.update();
      E.copy(J).addScaledVector(api.forearmDir, b); drawSleeve(B.tube, S0, E, J, lk.upper || 1, s);
    }
  }
}
