// 도시 교차로 맵 (사격장 테스트용)
import * as THREE from 'three';
import { Kit } from './kit.js';
import { R } from '../physics.js';

const BOUND = 47;           // 플레이 가능 범위 ±47m
const ROAD = 7;             // 도로 반폭
const CURB = 0.15;          // 인도 높이

export function buildLevel(scene, physics, M) {
  const k = new Kit(scene, physics, M);
  const roadFoot = [];
  const interactables = [];
  const rand = (() => { let s = 4242; return () => (s = s * 16807 % 2147483647) / 2147483647; })();

  // ───── 바닥, 도로, 인도 ─────
  k.box(0, -0.4, 0, 240, 0.4, 240, 'asphalt', { shadow: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const c = (ROAD + 70) / 2 + 0.0;
    k.box(sx * (ROAD + 35), 0, sz * (ROAD + 35), 70, CURB, 70, 'tiles', { shadow: false, map: '#4a4f55' });
    // 연석
    k.box(sx * (ROAD + 0.15), 0, sz * (ROAD + 35), 0.3, CURB + 0.01, 70, 'concreteDark', { shadow: false, collide: false });
    k.box(sx * (ROAD + 35), 0, sz * (ROAD + 0.15), 70, CURB + 0.01, 0.3, 'concreteDark', { shadow: false, collide: false });
    void c;
  }
  roadFoot.push({ x: 0, z: 0, w: ROAD * 2, d: 240 }, { x: 0, z: 0, w: 240, d: ROAD * 2 });

  // 차선 표시 (인스턴싱)
  const stripeGeo = new THREE.PlaneGeometry(1, 1); stripeGeo.rotateX(-Math.PI / 2);
  const lineMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const whites = [], yellows = [];
  for (let t = 12; t < 110; t += 6) for (const s of [-1, 1]) { // 중앙 점선
    yellows.push([0, s * t, 0.15, 3]); yellows.push([s * t, 0, 3, 0.15]);
  }
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 5; i++) { // 횡단보도
      whites.push([i * 1.2, s * 9.5, 0.6, 3]); whites.push([s * 9.5, i * 1.2, 3, 0.6]);
    }
    whites.push([s * -3.5, s * 11.6, 7, 0.35]); whites.push([s * 11.6, s * 3.5, 0.35, 7]); // 정지선
    for (let t = 12; t < 110; t += 1) { whites.push([s * 6.6, t * Math.sign(s) + 0.5, 0.12, 1]); } // 가장자리선
  }
  const inst = (arr, mat) => {
    const im = new THREE.InstancedMesh(stripeGeo, mat, arr.length);
    const m4 = new THREE.Matrix4();
    arr.forEach(([x, z, w, d], i) => { m4.makeScale(w, 1, d); m4.setPosition(x, 0.012, z); im.setMatrixAt(i, m4); });
    im.receiveShadow = true; scene.add(im);
  };
  inst(whites, lineMat(0xdedbd2)); inst(yellows, lineMat(0xd4a323));
  // 맨홀
  for (const [x, z] of [[3, 16], [-2, -14], [16, 2]]) {
    const mh = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.6, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
    mh.rotation.x = -Math.PI / 2; mh.position.set(x, 0.013, z); mh.receiveShadow = true; scene.add(mh);
  }

  // ───── 건물 ─────
  const building = (x0, x1, z0, z1, floors, facade, { y = 0, parapet = true, gap = null } = {}) => {
    const w = x1 - x0, d = z1 - z0, h = floors * 3.2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    k.box(cx, y, cz, w, h, d, [facade, facade, 'roof', 'roof', facade, facade], { map: '#7d838a' });
    if (parapet) {
      const ph = 0.9, t = 0.3, top = y + h;
      k.box(cx, top, z0 + t / 2, w, ph, t, 'concrete');
      k.box(cx, top, z1 - t / 2, w, ph, t, 'concrete');
      k.box(x0 + t / 2, top, cz, t, ph, d - 2 * t, 'concrete');
      if (gap) { // 계단 연결부 틈
        const [g0, g1] = gap;
        k.box(x1 - t / 2, top, (z0 + t + g0) / 2, t, ph, g0 - z0 - t, 'concrete');
        k.box(x1 - t / 2, top, (g1 + z1 - t) / 2, t, ph, z1 - t - g1, 'concrete');
      } else k.box(x1 - t / 2, top, cz, t, ph, d - 2 * t, 'concrete');
      // 옥상 실외기
      for (let i = 0; i < Math.floor(w / 7); i++) {
        const g = k.group(x0 + 3 + i * 6, top, cz + (rand() - 0.5) * d * 0.5);
        k.part(g, 0, 0.5, 0, 1.2, 1, 0.9, 'metal'); k.cyl(g, 0, 0.5, 0.46, 0.35, 0.35, 0.03, 'darkSteel', 16, Math.PI / 2);
        k.freeze(g);
        physics.addStaticBox(g.position.x, top + 0.5, g.position.z, 0.6, 0.5, 0.45);
      }
    }
    return h;
  };
  const shop = (x, z, rot) => { // 1층 상점 정면 + 차양
    const g = k.group(x, 0, z, rot);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.6), M.shop.mat);
    plane.position.set(0, 1.8 + CURB, 0.03); plane.receiveShadow = true; g.add(plane);
    const awn = k.part(g, 0, 3.55, 0.75, 5.6, 0.08, 1.5, 'red', 0.28);
    awn.material = M.red.mat;
    k.freeze(g);
  };

  // A 건물 (북동)
  building(15, 33, 15, 30, 4, 'facadeConcrete');
  shop(21, 14.98, Math.PI); shop(28, 14.98, Math.PI); shop(14.98, 22.5, -Math.PI / 2);
  // B 건물 (북서, 벽돌)
  building(-33, -15, 15, 33, 5, 'facadeBrick');
  shop(-14.98, 21, Math.PI / 2); shop(-24, 14.98, Math.PI);
  // C 창고 (남서, 옥상 올라갈 수 있음)
  const cTop = 4.2;
  k.box(-22.5, 0, -21, 15, cTop, 12, ['facadeConcrete', 'facadeConcrete', 'roof', 'roof', 'facadeConcrete', 'facadeConcrete'], { map: '#7d838a' });
  { // 옥상 난간 (계단 쪽 틈)
    const x0 = -30, x1 = -15, z0 = -27, z1 = -15, t = 0.3, ph = 0.9;
    k.box(-22.5, cTop, z0 + t / 2, 15, ph, t, 'concrete'); k.box(-22.5, cTop, z1 - t / 2, 15, ph, t, 'concrete');
    k.box(x0 + t / 2, cTop, -21, t, ph, 12 - 2 * t, 'concrete');
    k.box(x1 - t / 2, cTop, (-15.3 + -20.2) / 2, t, ph, 4.9, 'concrete');
    k.box(x1 - t / 2, cTop, (-22.4 + -26.7) / 2, t, ph, 4.3, 'concrete');
  }
  // 계단 (지면 → 옥상)
  for (let i = 0; i < 21; i++) {
    const h = (i + 1) * 0.2, zc = -14.2 - i * 0.3 - 0.15;
    k.box(-14.1, 0, zc, 1.4, h, 0.3, 'concreteDark', { shadow: i % 3 === 0, map: i === 10 ? '#666' : null });
  }
  k.box(-14.1, 0, -21.3, 1.4, cTop, 2.2, 'concreteDark', { map: '#666' }); // 계단참
  { // 계단 난간 (계단 기울기를 따라감)
    const g = k.group(-13.45, 0, 0);
    const stepTop = z => Math.min(cTop, Math.max(0.2, (Math.floor((-14.2 - z) / 0.3) + 1) * 0.2));
    for (let i = 0; i <= 6; i++) { const z = -14.35 - i * 1.0; const b = stepTop(z); k.cyl(g, 0, b + 0.45, z, 0.025, 0.025, 0.9, 'steel', 6); }
    k.rod(g, [0, stepTop(-14.35) + 0.9, -14.35], [0, cTop + 0.9, -20.4], 0.03, 'steel');
    k.rod(g, [0, cTop + 0.9, -20.4], [0, cTop + 0.9, -22.4], 0.03, 'steel');
    k.cyl(g, 0, cTop + 0.45, -22.4, 0.025, 0.025, 0.9, 'steel', 6);
    k.freeze(g);
    physics.addStaticBox(-13.45, 2.6, -18.3, 0.05, 2.6, 4.1);
  }
  // 옥상 모래주머니 진지
  sandbags(k, physics, -27, cTop, -17, 4, 0.7, 0);
  // D 건물 (남동)
  building(16, 34, -34, -16, 6, 'facadeConcrete');
  shop(22, -15.98, 0); shop(29, -15.98, 0);
  // 바깥 배경 건물 (플레이 범위 밖)
  const bg = [[50, 72, 8, 40, 9, 'facadeBrick'], [50, 70, 44, 75, 7, 'facadeConcrete'], [8, 44, 50, 70, 8, 'facadeConcrete'],
    [-44, -8, 50, 68, 11, 'facadeBrick'], [-72, -50, 8, 48, 6, 'facadeConcrete'], [-72, -50, -48, -8, 10, 'facadeBrick'],
    [-44, -8, -70, -50, 7, 'facadeConcrete'], [8, 40, -72, -50, 12, 'facadeBrick'], [50, 72, -45, -8, 8, 'facadeConcrete'],
    [-75, -50, 50, 75, 9, 'facadeConcrete'], [-75, -50, -75, -50, 6, 'facadeBrick'], [50, 75, -75, -50, 10, 'facadeConcrete']];
  for (const [x0, x1, z0, z1, f, fac] of bg) building(x0, x1, z0, z1, f, fac, { parapet: false });
  // 안쪽 사이 공간 낮은 담장
  k.box(-24, 0, 40, 18, 2.4, 0.4, 'brick', { map: '#5d6168' });
  k.box(24, 0, -40, 18, 2.4, 0.4, 'brick', { map: '#5d6168' });

  // ───── 경계 (보이지 않는 벽 + 도로 끝 바리케이드) ─────
  for (const s of [-1, 1]) {
    physics.addStaticBox(s * (BOUND + 0.5), 15, 0, 0.5, 15, 60);
    physics.addStaticBox(0, 15, s * (BOUND + 0.5), 60, 15, 0.5);
    container(k, s * 45.5, 0, -3.2, Math.PI / 2, 'blue'); container(k, s * 45.5, 0, 3.2, Math.PI / 2, 'red');
    container(k, -3.2, 0, s * 45.5, 0, 'green'); container(k, 3.2, 0, s * 45.5, 0, 'container');
  }

  // ───── 엄폐물과 소품 ─────
  const dyn = [];
  // 스폰 앞 도로 (z 양의 방향)
  car(k, 3.4, 0, 27, 0.25, 'carRed');
  jersey(k, -3, 21, 0); jersey(k, -1, 21, 0); jersey(k, -5.2, 20.6, 0.35, true);
  sandbags(k, physics, 4, 0, 14, 3.2, 1.0, 0);
  // 교차로
  car(k, -1.5, 0, -1, 0.7, 'carGrey', true);
  car(k, 9.5, 0, -4.2, Math.PI / 2 + 0.1, 'carBlue');
  jersey(k, 11, 3.5, Math.PI / 2, true); jersey(k, 11, 5.5, Math.PI / 2);
  sandbags(k, physics, -11.5, CURB, 10.5, 3.6, 1.0, Math.PI / 4);
  // 서쪽 도로
  car(k, -26, 0, 3.2, -0.15, 'carWhite');
  jersey(k, -18, -2, Math.PI / 2); jersey(k, -18, -4, Math.PI / 2, true);
  // 동쪽 도로
  container(k, 30, 0, -2.5, 0.08, 'red');
  jersey(k, 22, 4, Math.PI / 2 + 0.2);
  // 남쪽 도로
  car(k, -3, 0, -24, Math.PI + 0.3, 'carGrey', true);
  sandbags(k, physics, 3, 0, -33, 4, 1.0, 0);
  jersey(k, -4.5, -36, 0, true); jersey(k, -2.5, -36, 0);
  // 정적 상자, 쓰레기통 등
  const crate = (x, y, z, s, rot = 0) => k.box(x, y, z, s, s, s, 'wood', { rot, map: '#6b5a40' });
  crate(-9.5, CURB, 17, 1.1, 0.2); crate(-9.6, CURB + 1.1, 17.1, 0.9, 0.5); crate(-11, CURB, 16, 1.1, -0.1);
  crate(12, CURB, -12.5, 1.1); crate(13.3, CURB, -12.2, 1.1, 0.3);
  crate(-24, cTop, -24, 1, 0.2);
  dumpster(k, 13.5, CURB, 34, Math.PI / 2); dumpster(k, -9.6, CURB, -30, 0);
  for (const [x, z] of [[9.5, 18], [-9.5, -18], [9.5, -24], [-9.5, 26]]) streetLight(k, physics, x, CURB, z, x > 0 ? Math.PI : 0);
  for (const [x, z, r] of [[8.3, 8.3, -Math.PI / 4], [-8.3, 8.3, Math.PI / 4], [8.3, -8.3, -3 * Math.PI / 4], [-8.3, -8.3, 3 * Math.PI / 4]]) trafficLight(k, physics, x, CURB, z, r);
  bench(k, physics, 11, CURB, 22, -Math.PI / 2); bench(k, physics, -11, CURB, -11, Math.PI / 2);
  stopSign(k, physics, 8.2, CURB, 12, Math.PI);
  // 움직이는 소품 (총알, 수류탄에 반응)
  const coneGeo = new THREE.ConeGeometry(0.17, 0.62, 14);
  for (const [x, z] of [[-1.5, 31], [0, 31.3], [1.5, 31], [6.2, -9], [6.2, -11], [-6, 11.5], [-20, -6], [-14, -6.2]]) {
    const g = new THREE.Group(); g.position.set(x, 0.36, z);
    const cone = new THREE.Mesh(coneGeo, M.orange.mat); cone.castShadow = true; g.add(cone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 14), M.paintWhite.mat); band.position.y = 0.02; g.add(band);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), M.orange.mat); base.position.y = -0.31; base.castShadow = true; g.add(base);
    scene.add(g);
    dyn.push(physics.addDynamic(g, R.ColliderDesc.cylinder(0.33, 0.17), { density: 0.6 }));
  }
  const barrelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16);
  for (const [x, z, mat] of [[-6, 24.5, 'blue'], [-5.4, 25.1, 'metal'], [12.5, -14, 'metal'], [-13, 4, 'blue'], [-13.6, 3.3, 'metal'], [5.5, -31, 'red'], [25, 9.5, 'blue']]) {
    const m = new THREE.Mesh(barrelGeo, M[mat].mat); m.position.set(x, (x > 7 || x < -7 ? CURB : 0) + 0.45, z);
    m.castShadow = m.receiveShadow = true; scene.add(m);
    dyn.push(physics.addDynamic(m, R.ColliderDesc.cylinder(0.45, 0.3), { density: 0.8 }));
  }
  const smallCrate = new THREE.BoxGeometry(0.55, 0.55, 0.55);
  for (const [x, y, z] of [[-9.6, CURB + 2.0, 17.1], [12, CURB + 1.1, -12.5], [1.5, 0, 20.5], [-2.2, 0, 13]]) {
    const m = new THREE.Mesh(smallCrate, M.wood.mat); m.position.set(x, y + 0.275, z); m.rotation.y = rand();
    m.castShadow = m.receiveShadow = true; scene.add(m);
    dyn.push(physics.addDynamic(m, R.ColliderDesc.cuboid(0.275, 0.275, 0.275), { density: 0.5 }));
  }

  // ───── 탄약 보급 상자 ─────
  for (const [x, y, z, rot] of [[-3.5, 0, 38.5, 0.2], [9.6, CURB, 9.8, -Math.PI / 4], [-20, cTop, -25.5, 0]]) {
    const g = k.group(x, y, z, rot);
    k.part(g, 0, 0.27, 0, 1.0, 0.54, 0.55, 'green'); k.part(g, 0, 0.56, 0, 1.04, 0.05, 0.59, 'darkSteel');
    k.part(g, 0, 0.3, 0.28, 0.7, 0.12, 0.01, 'paintYellow');
    k.part(g, -0.53, 0.3, 0, 0.04, 0.1, 0.2, 'darkSteel'); k.part(g, 0.53, 0.3, 0, 0.04, 0.1, 0.2, 'darkSteel');
    k.freeze(g);
    physics.addStaticBox(x, y + 0.29, z, 0.5, 0.29, 0.28, rot);
    k.footprints.push({ x, z, w: 1, d: 0.6, rot, c: '#e0b021' });
    interactables.push({ type: 'ammo', pos: new THREE.Vector3(x, y + 0.5, z) });
  }

  return {
    spawn: { x: 0, y: 0, z: 40, yaw: 0 },
    footprints: k.footprints, roads: roadFoot, interactables, dynamic: dyn, bound: BOUND,
    dummySpots: [
      { p: [0, 0, 17], yaw: 0 },
      { p: [-3, 0, 5], patrol: [1, 0, 4] },
      { p: [10.5, CURB, -10], yaw: 0.6 },
      { p: [-22, cTop, -22], yaw: 0.8 },
      { p: [20, 0, -2], patrol: [0, 1, 3.5] },
      { p: [-14, CURB, 13], yaw: -0.7 },
      { p: [2, 0, -27], patrol: [1, 0, 3] },
      { p: [24, CURB, 11], yaw: 0.4 },
      { p: [-32, 0, 1], patrol: [0, 1, 3] },
      { p: [0, 0, -42], yaw: 0 },
    ],
  };
}

// ───── 소품 만들기 ─────
function jersey(k, x, z, rot, hazard = false) {
  const g = k.group(x, 0, z, rot);
  k.part(g, 0, 0.18, 0, 1.9, 0.36, 0.62, 'concrete');
  k.part(g, 0, 0.6, 0, 1.9, 0.5, 0.26, hazard ? 'hazard' : 'concrete');
  k.part(g, 0, 0.4, 0, 1.9, 0.12, 0.42, 'concrete');
  k.freeze(g);
  k.physics.addStaticBox(x, 0.43, z, 0.95, 0.43, 0.27, rot);
  k.footprints.push({ x, z, w: 1.9, d: 0.6, rot, c: '#8b8e92' });
}
function sandbags(k, physics, x, y, z, len, h, rot) {
  const g = k.group(x, y, z, rot);
  const rows = Math.round(h / 0.17); let s = 99;
  const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let j = 0; j < rows; j++) {
    const n = Math.floor(len / 0.62), off = (j % 2) * 0.31;
    for (let i = 0; i < n; i++) {
      const bx = -len / 2 + 0.31 + i * 0.62 + off - (j % 2 ? 0.15 : 0);
      if (bx > len / 2 - 0.2) continue;
      const b = k.part(g, bx, 0.085 + j * 0.165, (r() - 0.5) * 0.06, 0.6, 0.18, 0.4, 'fabric', 0, (r() - 0.5) * 0.15, (r() - 0.5) * 0.06);
      b.scale.set(1, 1, 1);
    }
  }
  k.freeze(g);
  physics.addStaticBox(x, y + h / 2, z, len / 2, h / 2, 0.22, rot);
  k.footprints.push({ x, z, w: len, d: 0.45, rot, c: '#a8996f' });
}
function container(k, x, y, z, rot, color) {
  const g = k.group(x, y, z, rot);
  const tint = { red: 0x9b3a2c, blue: 0x2f5a8a, green: 0x3f6b48, container: 0xb07a2a }[color];
  const mat = { mat: k.M.container.mat.clone(), u: 2.4, v: 2.4 };
  mat.mat.color.setHex(tint);
  k.part(g, 0, 1.3, 0, 6.06, 2.6, 2.44, mat);
  k.part(g, 3.04, 1.3, 0, 0.04, 2.5, 2.3, 'darkSteel');
  k.freeze(g);
  k.physics.addStaticBox(x, y + 1.3, z, 3.03, 1.3, 1.22, rot);
  k.footprints.push({ x, z, w: 6.06, d: 2.44, rot, c: '#' + new THREE.Color(tint).getHexString() });
}
function car(k, x, y, z, rot, paint, burnt = false) {
  const g = k.group(x, y, z, rot);
  const body = burnt ? 'darkSteel' : paint;
  k.part(g, 0, 0.62, 0, 1.82, 0.62, 4.3, body);
  k.part(g, 0, 1.18, 0.15, 1.6, 0.52, 2.2, burnt ? 'rubber' : 'glass');
  k.part(g, 0, 1.46, 0.2, 1.5, 0.06, 1.9, body);
  k.part(g, 0, 0.45, 2.16, 1.7, 0.22, 0.06, 'darkSteel');
  k.part(g, 0, 0.45, -2.16, 1.7, 0.22, 0.06, 'darkSteel');
  for (const [lx, lz, m] of [[-0.6, 2.16, 'lamp'], [0.6, 2.16, 'lamp'], [-0.6, -2.16, 'red'], [0.6, -2.16, 'red']]) k.part(g, lx, 0.72, lz, 0.32, 0.12, 0.04, m);
  for (const wx of [-0.88, 0.88]) for (const wz of [-1.35, 1.35]) k.cyl(g, wx, 0.33, wz, 0.33, 0.33, 0.24, 'rubber', 14, 0, Math.PI / 2);
  if (burnt) g.rotation.z = 0.02;
  k.freeze(g);
  k.physics.addStaticBox(x, y + 0.62, z, 0.91, 0.42, 2.18, rot);
  k.physics.addStaticBox(x, y + 1.3, z, 0.8, 0.3, 1.1, rot);
  k.footprints.push({ x, z, w: 1.82, d: 4.3, rot, c: burnt ? '#3a3c3e' : '#' + k.M[paint].mat.color.getHexString() });
}
function dumpster(k, x, y, z, rot) {
  const g = k.group(x, y, z, rot);
  k.part(g, 0, 0.65, 0, 1.9, 1.1, 1.2, 'green');
  k.part(g, 0, 1.24, -0.05, 1.95, 0.08, 1.25, 'darkSteel', 0.08);
  for (const wx of [-0.8, 0.8]) for (const wz of [-0.45, 0.45]) k.cyl(g, wx, 0.06, wz, 0.07, 0.07, 0.1, 'rubber', 8, Math.PI / 2);
  k.freeze(g);
  k.physics.addStaticBox(x, y + 0.65, z, 0.95, 0.65, 0.6, rot);
  k.footprints.push({ x, z, w: 1.9, d: 1.2, rot, c: '#3d5e3a' });
}
function streetLight(k, physics, x, y, z, rot) {
  const g = k.group(x, y, z, rot);
  k.cyl(g, 0, 3.6, 0, 0.07, 0.11, 7.2, 'steel', 10);
  k.part(g, 0.8, 7.1, 0, 1.7, 0.08, 0.08, 'steel');
  k.part(g, 1.55, 7.0, 0, 0.55, 0.12, 0.25, 'darkSteel'); k.part(g, 1.55, 6.93, 0, 0.45, 0.02, 0.2, 'lamp');
  k.freeze(g);
  physics.addStaticBox(x, y + 3.6, z, 0.1, 3.6, 0.1);
}
function trafficLight(k, physics, x, y, z, rot) {
  const g = k.group(x, y, z, rot);
  k.cyl(g, 0, 2.6, 0, 0.07, 0.08, 5.2, 'darkSteel', 10);
  k.part(g, 0, 5.15, 1.4, 0.08, 0.08, 2.8, 'darkSteel');
  k.part(g, 0, 4.6, 2.6, 0.32, 0.95, 0.3, 'darkSteel');
  const lights = [[0xff3322, 0.9], [0xffaa22, 0], [0x33ff66, 0]];
  lights.forEach(([c, e], i) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e ? 1.6 : 0.05 }));
    m.position.set(0.17, 4.9 - i * 0.3, 2.6); m.rotation.y = Math.PI / 2; g.add(m);
  });
  k.part(g, 0, 2.4, 0.12, 0.24, 0.32, 0.18, 'darkSteel');
  k.freeze(g);
  physics.addStaticBox(x, y + 2.6, z, 0.1, 2.6, 0.1);
}
function bench(k, physics, x, y, z, rot) {
  const g = k.group(x, y, z, rot);
  for (let i = 0; i < 3; i++) k.part(g, 0, 0.45, -0.15 + i * 0.15, 1.8, 0.05, 0.12, 'wood');
  for (let i = 0; i < 2; i++) k.part(g, 0, 0.7 + i * 0.16, 0.28, 1.8, 0.1, 0.04, 'wood', -0.15);
  for (const lx of [-0.75, 0.75]) { k.part(g, lx, 0.22, 0, 0.06, 0.45, 0.5, 'darkSteel'); k.part(g, lx, 0.65, 0.3, 0.06, 0.5, 0.05, 'darkSteel', -0.15); }
  k.freeze(g);
  physics.addStaticBox(x, y + 0.45, z, 0.9, 0.45, 0.3, rot);
}
function stopSign(k, physics, x, y, z, rot) {
  const g = k.group(x, y, z, rot);
  k.cyl(g, 0, 1.3, 0, 0.03, 0.03, 2.6, 'steel', 8);
  const sign = k.cyl(g, 0, 2.5, 0.04, 0.38, 0.38, 0.03, 'red', 8, Math.PI / 2);
  sign.rotation.y = Math.PI / 8;
  const rim = k.cyl(g, 0, 2.5, 0.03, 0.4, 0.4, 0.02, 'paintWhite', 8, Math.PI / 2);
  rim.rotation.y = Math.PI / 8;
  k.freeze(g);
  physics.addStaticBox(x, y + 1.3, z, 0.05, 1.3, 0.05);
}
