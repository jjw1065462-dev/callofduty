// 오토바이 1인칭: 앉은 대원의 몸통 · 다리 + 총을 들 때와 같은 대원 팔(소매 · 피부 · 문신 · 굵기)이 핸들을 쥠
//   fig: seatedFigure 가 만든 정적 모델 (원점 = 눈, 앞 = +z) · seat: 차량 좌표의 눈 위치 · lib: 재질 모음
import * as THREE from '../../lib/three.module.min.js';
import { makeArms } from './arms.js';
import { upperArmGeo } from '../modes/insertion.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const AX = V(0, 0.891, -0.454), PIV = V(0, 1.0, 0.37), GRIP = [0.305, 1.153, 0.262], SWEEP = 0.16;   // 조향축 (vehicleSkins.js bikeSkin 과 같은 값) · 손잡이 가운데 · 손잡이가 뒤로 꺾인 정도

// 두 팔 (한 번만 만들어 지금 타는 오토바이에 붙임). 좌표: 눈 기준, 앞 -z · 오른쪽 +x
let RIG = null;
function armRig(lib, seat) {
  const A = makeArms(lib, { player: true }), g = new THREE.Group(); g.rotation.y = Math.PI;
  const flip = (p) => V(-p.x, p.y, -p.z), axis = flip(AX), piv = flip(PIV.clone().sub(V(...seat)));
  const arms = [-1, 1].map(side => {
    const api = A.arm(side); g.add(api.group);
    const upper = new THREE.Mesh(new THREE.BufferGeometry(), [A.materials.skin, A.materials.shirt]); g.add(upper);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), A.materials.shirt); g.add(cap);   // 굽힌 팔꿈치: 소매 끝이 비어 보이지 않게
    const C = V(side * GRIP[0], GRIP[1] - seat[1], -(GRIP[2] - seat[2])), ax = V(1, 0, side * SWEEP).normalize();
    api.elbow.set(side * 0.34, -0.52, 0.0);
    // 손바닥으로 손잡이를 위에서 덮어 쥠 · 검지와 중지는 앞쪽 레버에 살짝 걸침
    api.grasp(C, ax, V(0, 0.62, -0.78), 0.0165, { curl: [[34, 62, 34], [40, 66, 38], null, null], thumb: [22, 34, 30], spread: 0.5 }, { roll: 22, twist: 10 });
    return { side, api, upper, cap, C, ax, p: api.hand.position.clone(), q: api.hand.quaternion.clone(), pose: api.pose };
  });
  g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; } });
  const q = new THREE.Quaternion(), t = new THREE.Quaternion(), p = V(), h = new THREE.Quaternion(), S = V(), J = V(), d = V(), E = V(), pole = V(), up = V(), c = V(); let key = '', look = '';
  const pose = (ang, thr) => {
    const lk = A.look() || {}, C = A.consts, k = `${lk.key || '-'}|${ang.toFixed(3)}|${thr.toFixed(2)}`; if (k === key) return; key = k;
    if (look !== (lk.key || '-')) { look = lk.key || '-'; for (const B of arms) { B.upper.geometry.dispose(); B.upper.geometry = upperArmGeo(lk.sleeve === 'long' ? 0 : lk.bare || 0, C, lk.muscle || 0); B.upper.material = [A.skinMaterial(), A.materials.shirt]; } }
    q.setFromAxisAngle(axis, ang);
    for (const B of arms) {
      const s = B.side; p.copy(B.p); h.copy(B.q);
      if (s > 0 && thr) { t.setFromAxisAngle(B.ax, thr * 0.2); p.sub(B.C).applyQuaternion(t).add(B.C); h.premultiply(t); }   // 오른손: 스로틀을 감음
      p.sub(piv).applyQuaternion(q).add(piv); h.premultiply(q);
      // 어깨 → 팔꿈치 → 손목 (두 마디). 팔이 모자라면 어깨가 앞으로 따라 나감
      const a = 0.3 * (lk.reach || 1), b = C.FORE_LEN + C.JOINT, mx = (a + b) * 0.985; S.set(s * (lk.shoulder || 0.19) * 1.02, -0.25, 0.1); J.set(0, 0, C.ZJ + C.JOINT).applyQuaternion(h).add(p);
      let D = d.subVectors(J, S).length(); if (D > mx) { S.addScaledVector(d.normalize(), D - mx); D = mx; } d.subVectors(J, S).normalize();
      const al = (a * a + D * D - b * b) / (2 * D), hg = Math.sqrt(Math.max(0, a * a - al * al));
      pole.set(s * 0.62, -0.9, 0.1); pole.addScaledVector(d, -pole.dot(d)).normalize(); E.copy(S).addScaledVector(d, al).addScaledVector(pole, hg);
      const api = B.api; api.hand.position.copy(p); api.hand.quaternion.copy(h); api.elbow.copy(E); api.extra = 0.03; api.setPose(B.pose); api.update();
      E.copy(J).addScaledVector(api.forearmDir, b); up.subVectors(S, E); const len = up.length(), th = 0.047 * (lk.upper || 1);
      B.upper.position.copy(E); B.upper.quaternion.setFromUnitVectors(UP, up.normalize()); B.upper.scale.set(th, len, th);
      const w = 0.0535 * Math.max(lk.upper || 1, (lk.thick || 1) * 1.05); B.cap.position.copy(E); B.cap.quaternion.setFromUnitVectors(UP, api.forearmDir); B.cap.scale.set(w, w * 1.15, w);
    }
  };
  return { g, pose };
}
// 점 p 에서 선분 ab 까지 거리
const seg = (p, a, b, u = V()) => { u.subVectors(b, a); const t = Math.min(1, Math.max(0, ((p.x - a.x) * u.x + (p.y - a.y) * u.y + (p.z - a.z) * u.z) / u.lengthSq())); return Math.hypot(p.x - a.x - u.x * t, p.y - a.y - u.y * t, p.z - a.z - u.z * t); };

export function riderView(fig, seat, lib) {
  const src = fig.clone(), g = new THREE.Group(), chain = fig.userData.arms?.map(c => c.map(q => V(...q))) || [];
  const eo = fig.userData.eye || V(0, 0, 0); for (const c of chain) for (const q of c) q.sub(eo);   // 키 큰 대원: 실제 눈이 원점에 오도록 몸을 옮겨서 봄
  for (const c of chain) c[3] = c[2].clone().add(c[2].clone().sub(c[1]).setLength(0.2));   // 손끝까지
  src.visible = true; src.position.set(-eo.x, -eo.y, -eo.z); src.updateMatrixWorld(true); g.name = 'riderView';
  const list = []; src.traverse(o => { if (o.isLOD) o.levels.forEach((l, i) => { l.object.visible = i === 0; }); });
  src.traverse(o => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (!p.visible) return; list.push(o); });
  for (const o of list) {
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld), P = geo.attributes.position, n = P.count, drop = new Uint8Array(n), p = V(), u = V();
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(P, i);
      const r = Math.hypot(p.x, p.z + 0.05); if ((p.y > -0.2 && r < 0.21) || (p.y > -0.31 && r < 0.12)) drop[i] = 1;   // 머리 · 목 · 옷깃
      else for (const c of chain) if (seg(p, c[0], c[1], u) < 0.082 || seg(p, c[1], c[2], u) < 0.1 || seg(p, c[2], c[3], u) < 0.13) { drop[i] = 1; break; }   // 병사 팔 (아래에서 대원 팔로 바꿈)
    }
    const keep = [], ix = geo.index, m = ix ? ix.count : n, at = (k) => ix ? ix.getX(k) : k, grp = geo.groups.length ? geo.groups.slice() : null;
    const run = (a, b) => { const s = keep.length; for (let k = a; k < b; k += 3) { const x = at(k), y = at(k + 1), z = at(k + 2); if (!(drop[x] || drop[y] || drop[z])) keep.push(x, y, z); } return [s, keep.length - s]; };
    if (grp) { geo.clearGroups(); for (const q of grp) { const [s, c] = run(q.start, Math.min(m, q.start + q.count)); if (c) geo.addGroup(s, c, q.materialIndex); } } else run(0, m);
    if (!keep.length) { geo.dispose(); continue; }
    geo.setIndex(keep); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, o.material); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
  }
  if (lib) RIG ??= armRig(lib, seat);
  // ang: 핸들 각도 · thr: 스로틀 (0 ~ 1)
  g.userData.steer = (ang, thr = 0) => { if (!RIG) return; if (RIG.g.parent !== g) g.add(RIG.g); RIG.pose(ang, thr); };
  return g;
}
