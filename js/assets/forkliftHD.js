// 지게차 (개선판, 2.5톤 카운터밸런스형). 원점 = 바닥 중앙, 앞(포크) = +z
//  차체·평형추(둥근 뒤판, 후미등, 경고 줄무늬), 운전석(시트·안전벨트·핸들·레버), 헤드가드(각관 기둥 + 지붕 살),
//  마스트(ㄷ자 레일 2중, 리프트·틸트 실린더, 체인), 캐리지·짐받이 격자, 포크(끝이 얇아짐),
//  앞 구동 바퀴(트레드 홈)·뒤 조향 바퀴, 펜더, LPG 통, 작업등·경광등, 미러, 손잡이, 미끄럼방지 발판
import * as THREE from 'three';
import { toCreasedNormals } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { roundBox, lathe, add } from './geo.js';
import { makePortMaterials } from './portMaterials.js';

// 옆모습(점: [z, y])을 폭 w(x 방향)로 돌출. warp(x, y, z) → x 로 평면 모양을 다듬을 수 있음
function sideExt(points, w, { bevel = 0.02, steps = 1, seg = 2, crease = 0.6, warp = null } = {}) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  let g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bevel, steps, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 12 });
  g.translate(0, 0, -(w - 2 * bevel) / 2);
  g.rotateY(-Math.PI / 2);
  if (warp) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, warp(p.getX(i), p.getY(i), p.getZ(i))); }
  g.deleteAttribute('normal');
  return toCreasedNormals(g, crease);
}
// 두 점을 잇는 각관 (단면 w × d)
function bar(a, b, w, d = w) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const g = roundBox(w, len, d, Math.min(w, d) * 0.18);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
  return g;
}
function cyl(a, b, r, seg = 14) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
  return g;
}
function stripeTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const x = c.getContext('2d'); x.fillStyle = '#f2b51c'; x.fillRect(0, 0, 512, 96);
  x.fillStyle = '#161616';
  for (let i = -2; i < 12; i++) { x.beginPath(); x.moveTo(i * 56, 96); x.lineTo(i * 56 + 28, 96); x.lineTo(i * 56 + 28 + 96, 0); x.lineTo(i * 56 + 96, 0); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function capacityTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#d9d7cf'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#1a1a1a'; x.font = '700 30px Arial,sans-serif'; x.fillText('MAX 5,500 LB', 22, 48);
  x.font = '500 18px Arial,sans-serif'; x.fillText('LOAD CENTER 20 IN', 22, 82); x.fillText('CAPACITY 5,500 LB', 22, 110);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeForkliftHD(L) {
  const PM = L.pbr ? makePortMaterials(L.pbr) : null;
  const yellow = PM ? PM.paintedSteel(0xffc22a, 0.16, 1.6) : L.flat(0xd9a521, 0.5, 0.2);
  const cw = PM ? PM.paintedSteel(0x34383b, 0.22, 1.6) : L.flat(0x2e3235, 0.6, 0.4);
  const mastM = PM ? PM.paintedSteel(0x27292b, 0.3, 1.6) : L.flat(0x26292b, 0.55, 0.5);
  const forkM = PM ? PM.rustySteel(0x55595c, 0.35) : L.flat(0x3a3d40, 0.5, 0.7);
  const rubber = L.flat(0x141414, 0.88), vinyl = L.flat(0x1b1c1d, 0.55, 0), chrome = L.flat(0xd6d9db, 0.1, 1);
  const rimRed = L.flat(0x8f2318, 0.5, 0.3), white = L.flat(0xe6e4dc, 0.45, 0.2), belt = L.flat(0xd2601a, 0.8);
  const tread = PM && L.pbr ? L.pbr.get('metal_plate', { repeat: [3, 3], tint: 0x9a9da0, metal: 0.8, rough: 0.6 }) : L.flat(0x55585a, 0.5, 0.8);
  const lens = L.flat(0xfff4dc, 0.1, 0, { emissive: 0xffe6b8, emissiveIntensity: 0.25 });
  const red = L.flat(0x8a0d0a, 0.15, 0, { emissive: 0x2a0101 });
  const amber = L.flat(0xff8a1a, 0.3, 0, { emissive: 0xff7a10, emissiveIntensity: 3 });
  const stripeM = new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: 0.6 });
  const capM = new THREE.MeshStandardMaterial({ map: capacityTexture(), roughness: 0.5, metalness: 0.3 });
  const glass = L.flat(0x2a3238, 0.05, 0.8);
  const wood = PM ? PM.planks() : L.flat(0x8a6b45, 0.85);

  // 타이어: 옆면 둥글고 바깥에 원주 홈 (r 반지름, w 폭)
  const tireGeo = (r, w, grooves = 4) => {
    const p = [[r * 0.6, -w / 2], [r * 0.9, -w / 2 - 0.004], [r * 0.97, -w / 2 + 0.01]];
    const n = grooves * 2 + 1;
    for (let i = 0; i <= n; i++) { const y = -w / 2 + 0.02 + (w - 0.04) * i / n; p.push([i % 2 ? r - 0.012 : r, y]); }
    p.push([r * 0.97, w / 2 - 0.01], [r * 0.9, w / 2 + 0.004], [r * 0.6, w / 2]);
    return lathe(p, 32).rotateZ(Math.PI / 2);
  };
  const wheel = (g, x, y, z, r, w, front) => {
    const s = Math.sign(x), wg = new THREE.Group(); wg.position.set(x, y, z); g.add(wg);
    add(wg, tireGeo(r, w, front ? 4 : 3), rubber);
    // 트레드 블록 (앞 구동 바퀴만): 바깥면 가로 홈
    if (front) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; add(wg, roundBox(w * 0.9, 0.018, 0.03, 0.006), rubber, 0, Math.cos(a) * (r + 0.004), Math.sin(a) * (r + 0.004), a); }
    add(wg, new THREE.CylinderGeometry(r * 0.58, r * 0.58, w * 0.92, 24).rotateZ(Math.PI / 2), rimRed);
    add(wg, new THREE.CylinderGeometry(r * 0.24, r * 0.26, 0.04, 16).rotateZ(Math.PI / 2), mastM, s * w * 0.47, 0, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(wg, new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6).rotateZ(Math.PI / 2), chrome, s * w * 0.48, Math.sin(a) * r * 0.36, Math.cos(a) * r * 0.36, 0, 0, 0, false); }
  };

  return function forklift(loaded = false) {
    const g = new THREE.Group();
    const roundRear = (x, y, z) => { const t = Math.max(0, (-z - 1.0) / 0.34); return x * (1 - 0.22 * t * t); };
    // 아래 프레임 (좁음, 바퀴가 바깥에)
    add(g, sideExt([[-0.95, 0.16], [0.8, 0.16], [0.86, 0.26], [0.86, 0.58], [-0.95, 0.58]], 0.86), cw, 0, 0, 0);
    // 차체·보닛: 발 놓는 자리(가운데 낮음), 앞 계기판 둔덕
    add(g, sideExt([[-0.86, 0.52], [0.66, 0.52], [0.7, 0.66], [0.7, 1.08], [0.6, 1.16], [0.5, 1.14], [0.44, 0.7], [0.12, 0.66], [0.06, 1.0], [-0.86, 1.0]], 1.14, { bevel: 0.035, steps: 2 }), yellow);
    // 평형추: 뒤판이 둥글고 위가 살짝 경사
    add(g, sideExt([[-1.34, 0.22], [-0.8, 0.22], [-0.8, 1.2], [-0.98, 1.24], [-1.2, 1.16], [-1.32, 0.94], [-1.36, 0.5]], 1.18, { bevel: 0.05, steps: 8, seg: 3, warp: roundRear }), cw);
    // 뒤 경고 줄무늬 · 후미등 · 견인 핀 홈
    add(g, new THREE.PlaneGeometry(0.62, 0.11), stripeM, 0, 0.62, -1.37, 0, Math.PI, 0, false);
    for (const s of [-1, 1]) { add(g, roundBox(0.12, 0.08, 0.04, 0.015), red, s * 0.36, 0.98, -1.29, 0.35, Math.PI, 0); add(g, roundBox(0.06, 0.04, 0.03, 0.01), amber, s * 0.36, 0.89, -1.315, 0.2, Math.PI, 0); }
    add(g, roundBox(0.18, 0.1, 0.06, 0.02), rubber, 0, 0.38, -1.34);
    // 펜더 (앞바퀴 위 반원)
    for (const s of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; pts.push([0.6 + Math.cos(a) * 0.42, 0.36 + Math.sin(a) * 0.42]); }
      for (let i = 12; i >= 0; i--) { const a = i / 12 * Math.PI; pts.push([0.6 + Math.cos(a) * 0.38, 0.36 + Math.sin(a) * 0.38]); }
      add(g, sideExt(pts, 0.3, { bevel: 0.01 }), yellow, s * 0.5, 0, 0);
      // 발판 (미끄럼방지 줄무늬 철판)
      add(g, roundBox(0.18, 0.025, 0.34, 0.006), tread, s * 0.52, 0.42, 0.02);
    }
    // 바퀴
    for (const s of [-1, 1]) { wheel(g, s * 0.5, 0.34, 0.6, 0.34, 0.24, true); wheel(g, s * 0.46, 0.26, -0.78, 0.26, 0.17, false); }

    // 운전석: 시트(쿠션·등받이·안전벨트), 핸들, 레버, 계기판
    add(g, roundBox(0.5, 0.11, 0.46, 0.05), vinyl, 0, 1.06, -0.34);
    add(g, roundBox(0.48, 0.46, 0.1, 0.05), vinyl, 0, 1.33, -0.58, -0.16);
    add(g, roundBox(0.06, 0.04, 0.5, 0.015), vinyl, 0.27, 1.13, -0.34); add(g, roundBox(0.06, 0.04, 0.5, 0.015), vinyl, -0.27, 1.13, -0.34);
    add(g, roundBox(0.05, 0.4, 0.012, 0.004), belt, 0.2, 1.3, -0.52, -0.16, 0, 0.5, false);
    add(g, cyl([0, 1.08, 0.56], [0, 1.36, 0.36], 0.035), rubber);
    add(g, new THREE.TorusGeometry(0.17, 0.018, 8, 28), rubber, 0, 1.39, 0.33, -0.9);
    add(g, cyl([0.12, 1.39, 0.35], [0.12, 1.45, 0.38], 0.014), rubber);
    for (let i = 0; i < 3; i++) { const x = 0.2 + i * 0.07; add(g, cyl([x, 1.12, 0.6], [x, 1.32, 0.52], 0.008, 8), chrome); add(g, new THREE.SphereGeometry(0.022, 10, 8), rubber, x, 1.33, 0.515); }
    add(g, roundBox(0.3, 0.12, 0.04, 0.015), rubber, -0.18, 1.13, 0.62, -0.5);
    add(g, new THREE.PlaneGeometry(0.16, 0.08), capM, -0.18, 1.14, 0.645, -0.5, 0, 0, false);

    // 헤드가드: 앞 기둥은 앞으로 기울고 뒤 기둥은 평형추 위에서 올라감, 지붕은 테두리 + 가로 살
    const top = 2.18;
    for (const s of [-1, 1]) {
      add(g, bar([s * 0.53, 1.0, 0.62], [s * 0.53, top, 0.44], 0.06), mastM);
      add(g, bar([s * 0.53, 1.18, -0.88], [s * 0.53, top, -0.86], 0.06), mastM);
      add(g, bar([s * 0.53, top, -0.9], [s * 0.53, top, 0.48], 0.07, 0.05), mastM);
    }
    for (const z of [0.46, -0.88]) add(g, bar([-0.56, top, z], [0.56, top, z], 0.06, 0.05), mastM);
    for (let i = 0; i < 6; i++) add(g, roundBox(1.04, 0.025, 0.05, 0.006), mastM, 0, top + 0.01, -0.66 + i * 0.2);
    // 손잡이(왼쪽 앞 기둥, 노랑·검정), 미러, 작업등, 경광등
    add(g, cyl([0.5, 1.15, 0.6], [0.5, 1.75, 0.5], 0.02, 10), yellow);
    add(g, cyl([0.5, 1.3, 0.58], [0.5, 1.6, 0.53], 0.024, 10), rubber);
    add(g, roundBox(0.03, 0.16, 0.12, 0.02), glass, -0.62, 1.95, 0.43, 0, -0.3, 0);
    add(g, bar([-0.55, 1.95, 0.45], [-0.6, 1.95, 0.44], 0.02), rubber);
    for (const s of [-1, 1]) {
      add(g, roundBox(0.14, 0.11, 0.08, 0.02), rubber, s * 0.48, top - 0.08, 0.53, -0.2);
      add(g, roundBox(0.11, 0.08, 0.01, 0.01), lens, s * 0.48, top - 0.09, 0.575, -0.2, 0, 0, false);
    }
    add(g, roundBox(0.14, 0.11, 0.08, 0.02), rubber, 0.36, top - 0.06, -0.93, 0.2, Math.PI, 0);
    add(g, roundBox(0.11, 0.08, 0.01, 0.01), lens, 0.36, top - 0.07, -0.975, 0.2, Math.PI, 0, false);
    add(g, new THREE.CylinderGeometry(0.035, 0.04, 0.05, 12), rubber, -0.42, top + 0.05, -0.86);
    add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.09, 14), amber, -0.42, top + 0.12, -0.86);
    // LPG 통 (평형추 위, 가로로 누움) + 고정 밴드 + 밸브
    add(g, new THREE.CapsuleGeometry(0.155, 0.52, 6, 18).rotateZ(Math.PI / 2), white, 0, 1.43, -1.05);
    for (const x of [-0.2, 0.2]) add(g, new THREE.TorusGeometry(0.163, 0.012, 6, 24).rotateY(Math.PI / 2), rubber, x, 1.43, -1.05);
    add(g, cyl([0.43, 1.43, -1.05], [0.48, 1.43, -1.05], 0.03, 10), L.flat(0xb08a3a, 0.35, 0.9));
    add(g, new THREE.TorusGeometry(0.03, 0.007, 6, 14), L.flat(0xb08a3a, 0.35, 0.9), 0.49, 1.47, -1.05, 0, Math.PI / 2, 0);
    for (const x of [-0.3, 0.3]) add(g, roundBox(0.056, 0.2, 0.2, 0.01), rubber, x, 1.3, -1.05);
    // 배기관 (오른쪽 뒤 기둥 따라 위로)
    add(g, cyl([-0.47, 0.6, -0.95], [-0.47, 1.7, -0.95], 0.025, 10), L.flat(0x2a2522, 0.6, 0.7));

    // 마스트: 바깥 레일(ㄷ자) + 안쪽 레일, 위·아래 가로대
    const chan = (w, d, t) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [w / 2 - t, d / 2], [w / 2 - t, -d / 2 + t], [-w / 2, -d / 2 + t]];
    const railGeo = (w, d, t, y0, y1) => { const s = new THREE.Shape(chan(w, d, t).map(([a, b]) => new THREE.Vector2(a, b))); const e = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); e.rotateX(-Math.PI / 2); e.translate(0, y0, 0); return e; };
    for (const s of [-1, 1]) {
      const outer = add(g, railGeo(0.1, 0.12, 0.018, 0.12, 2.12), mastM, s * 0.34, 0, 0.98); outer.scale.x = -s;
      const inner = add(g, railGeo(0.08, 0.1, 0.016, 0.2, 2.2), mastM, s * 0.25, 0, 1.0); inner.scale.x = s;
      // 틸트 실린더 (차체 → 마스트)
      add(g, cyl([s * 0.44, 0.62, 0.62], [s * 0.44, 0.86, 0.86], 0.045), yellow);
      add(g, cyl([s * 0.44, 0.84, 0.84], [s * 0.42, 1.0, 0.96], 0.022), chrome);
      // 체인 (고리 판 줄)
      for (let i = 0; i < 26; i++) add(g, roundBox(0.012 + (i % 2) * 0.008, 0.05, 0.03, 0.004), L.flat(0x2a2b2c, 0.5, 0.8), s * 0.12, 0.62 + i * 0.054, 0.93, 0, 0, 0, false);
    }
    for (const y of [0.2, 1.3, 2.1]) add(g, roundBox(0.76, 0.08, 0.08, 0.01), mastM, 0, y, 0.95);
    add(g, roundBox(0.6, 0.1, 0.1, 0.01), mastM, 0, 2.2, 1.0);
    // 리프트 실린더 (가운데) + 체인 도르래
    add(g, cyl([0, 0.2, 0.9], [0, 1.5, 0.9], 0.05, 16), mastM);
    add(g, cyl([0, 1.5, 0.9], [0, 2.15, 0.9], 0.03, 16), chrome);
    add(g, new THREE.CylinderGeometry(0.06, 0.06, 0.3, 16).rotateZ(Math.PI / 2), mastM, 0, 2.2, 0.93);
    // 캐리지 + 짐받이 격자
    add(g, roundBox(0.98, 0.42, 0.06, 0.01), mastM, 0, 0.44, 1.08);
    add(g, roundBox(1.0, 0.05, 0.08, 0.01), mastM, 0, 0.66, 1.08);
    for (let i = 0; i < 7; i++) add(g, roundBox(0.03, 0.62, 0.03, 0.006), mastM, -0.45 + i * 0.15, 0.98, 1.08);
    add(g, roundBox(0.98, 0.04, 0.04, 0.008), mastM, 0, 1.3, 1.08);
    // 포크 (L자, 끝이 얇아짐)
    for (const x of [-0.28, 0.28]) {
      add(g, sideExt([[1.06, 0.03], [2.24, 0.03], [2.26, 0.045], [1.5, 0.085], [1.15, 0.09], [1.15, 0.7], [1.06, 0.7]], 0.11, { bevel: 0.006 }), forkM, x, 0, 0);
      add(g, roundBox(0.13, 0.06, 0.04, 0.008), forkM, x, 0.615, 1.12);
    }
    if (loaded) {
      const p = new THREE.Group(); p.position.set(0, 0.1, 1.7); p.rotation.y = Math.PI / 2; g.add(p);
      for (let i = 0; i < 7; i++) add(p, roundBox(1.2, 0.022, 0.1, 0.004), wood, 0, 0.133, -0.45 + i * 0.15);
      for (const x of [-0.55, 0, 0.55]) add(p, roundBox(0.1, 0.09, 1.0, 0.006), wood, x, 0.067, 0);
      add(p, roundBox(1.1, 0.78, 0.94, 0.05), L.flat(0x8a6b45, 0.85), 0, 0.55, 0);
      for (const y of [0.3, 0.75]) add(p, roundBox(1.12, 0.025, 0.96, 0.01), L.flat(0x2b2b2b, 0.6), 0, 0.15 + y, 0);
    }
    g.userData.collider = [0.62, 1.2, 1.4];
    return g;
  };
}
