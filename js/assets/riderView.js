// 오토바이 1인칭: 앉은 대원 모델에서 머리만 뺀 몸 + 핸들을 따라 움직이는 두 팔
//   fig: seatedFigure 가 만든 정적 모델 (원점 = 눈, 앞 = +z) · seat: 차량 좌표의 눈 위치
import * as THREE from '../../lib/three.module.min.js';
import { BIKE_WRIST } from '../enemies/soldier.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const AX = V(0, 0.891, -0.454), PIV = V(0, 1.0, 0.37);   // 조향축 (vehicleSkins.js bikeSkin 과 같은 값)

export function riderView(fig, seat) {
  const src = fig.clone(), g = new THREE.Group(), arms = [], piv = PIV.clone().sub(V(...seat));
  const grips = [-1, 1].map(x => V(-x * BIKE_WRIST[0], BIKE_WRIST[1], -BIKE_WRIST[2] + 0.06));   // 손 자리 (눈 기준 · 앞 +z)
  src.visible = true; src.position.set(0, 0, 0); src.updateMatrixWorld(true); g.name = 'riderView';
  const list = []; src.traverse(o => { if (o.isLOD) o.levels.forEach((l, i) => { l.object.visible = i === 0; }); });
  src.traverse(o => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (!p.visible) return; list.push(o); });
  for (const o of list) {
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld), P = geo.attributes.position, n = P.count, drop = new Uint8Array(n), W = new Float32Array(n), p = V();
    let any = false;
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(P, i);
      const r = Math.hypot(p.x, p.z + 0.05); if ((p.y > -0.2 && r < 0.21) || (p.y > -0.31 && r < 0.12)) drop[i] = 1;   // 머리 · 목 · 옷깃
      if (p.z > 0) { const d = Math.min(p.distanceTo(grips[0]), p.distanceTo(grips[1])); W[i] = p.y < grips[0].y - 0.2 ? 0 : 1 - sm(0.13, 0.52, d); if (W[i] > 0.001) any = true; }
    }
    const keep = [], ix = geo.index, m = ix ? ix.count : n, at = (k) => ix ? ix.getX(k) : k, mats = [], grp = geo.groups.length ? geo.groups.slice() : null;
    const run = (a, b) => { const s = keep.length; for (let k = a; k < b; k += 3) { const x = at(k), y = at(k + 1), z = at(k + 2); if (!(drop[x] || drop[y] || drop[z])) keep.push(x, y, z); } return [s, keep.length - s]; };
    if (grp) { geo.clearGroups(); for (const q of grp) { const [s, c] = run(q.start, Math.min(m, q.start + q.count)); if (c) geo.addGroup(s, c, q.materialIndex); } } else run(0, m);
    if (!keep.length) { geo.dispose(); continue; }
    geo.setIndex(keep); geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.3;
    const mesh = new THREE.Mesh(geo, o.material); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
    if (any) { P.setUsage(THREE.DynamicDrawUsage); arms.push({ P, W, base: P.array.slice() }); }
  }
  let last = 0; const q = new THREE.Quaternion(), a = V(), b = V();
  // 핸들이 a 만큼 돌면 손은 그대로 따라가고, 팔은 어깨 쪽으로 갈수록 덜 따라감
  g.userData.steer = (ang) => {
    if (Math.abs(ang - last) < 0.004) return; last = ang; q.setFromAxisAngle(AX, ang);
    for (const { P, W, base } of arms) {
      const A = P.array;
      for (let i = 0; i < W.length; i++) { const w = W[i]; if (w < 0.001) continue; const k = i * 3; a.set(base[k], base[k + 1], base[k + 2]); b.copy(a).sub(piv).applyQuaternion(q).add(piv); a.lerp(b, w); A[k] = a.x; A[k + 1] = a.y; A[k + 2] = a.z; }
      P.needsUpdate = true;
    }
  };
  return g;
}
