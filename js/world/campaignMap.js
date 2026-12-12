// 캠페인 맵: 기본 항구(±47m)를 가운데 두고 사방으로 넓힘 → 약 300m × 160m (기본 맵의 6배쯤)
//   북쪽 시가지: 정문에서 북쪽으로 뻗은 항만대로 + 동서 교차로(부두로), 상가 건물
//   서쪽: 항만운영사무소(1층 내부로 들어갈 수 있음) · 주차장 · 컨테이너 미로 · 서쪽 창고 · 보트 탈출 지점
//   동쪽: 창고 2동 · 유류 탱크 · 컨테이너 블록
// level.js 의 배치 도우미(api)를 그대로 받아 씀
import * as THREE from 'three';
import { mat4 } from './instancer.js';
import { add } from '../assets/geo.js';
import { QUAY_Z, WATER_Y } from './harbor.js';

export const CAMPAIGN = { bound: 150, zMax: 126 };
export const OFFICE = { x0: -96, x1: -66, z0: 16, z1: 36, H: 3.6, CEIL: 3.4 };

export function buildCampaignZones(api) {
  const { scene, physics, k, inst, L, P, Port, WM, flat, prop, pp, building, fence, facadeBlock, container, stack,
    jersey, sandbags, car, dynamic, R, lamps, interactables, roadFoot, stripes, lineMat, CURB } = api;
  const rnd = (() => { let s = 31337; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const PB = (set, rep, tint) => ({ mat: L.pbr ? L.pbr.get(set, { repeat: [rep, rep], tint }) : flat(tint), u: 1, v: 1 });
  const curbs = [[-47, -24, 25, 47]];
  const wall = (cx, cz, hx, hz, h = 15) => physics.addStaticBox(cx, h, cz, hx, h, hz);
  const whites = [], yellows = [];
  const streetLight = (x, z, rot, shadow = false, y = CURB, angle) => {
    prop('streetLight', P.streetLight, x, y, z, rot);
    lamps.push({ head: new THREE.Vector3(x + Math.cos(rot) * 1.65, y + 7.775, z - Math.sin(rot) * 1.65), shadow, angle });
  };
  const mast = (x, z, shadow = false) => {
    prop('mast', Port.lightMast, x, 0, z, 0);
    lamps.push({ head: new THREE.Vector3(x, 17.9, z), shadow, power: 4.5, h: 17.9, angle: 1.2, color: 0xffe7c8 });
  };
  const ammo = (x, y, z, rot) => {
    prop('ammo', P.ammoCrate, x, y, z, rot);
    k.footprints.push({ x, z, w: 1, d: 0.6, rot, c: '#e0b021' });
    interactables.push({ type: 'ammo', pos: new THREE.Vector3(x, y + 0.5, z) });
  };
  const cone = (x, z) => dynamic('cone', P.cone, x, 0, z, 0.355, R.ColliderDesc.cylinder(0.355, 0.16), { mass: 3.5, com: { x: 0, y: -0.24, z: 0 }, inertia: { x: 0.05, y: 0.07, z: 0.05 }, friction: 0.8 }, rnd() * 6);
  const barrel = (x, z, rust = true) => dynamic('barrel:' + (rust ? 'rust' : 'blue'), rust ? P.barrelRust : P.barrelBlue, x, 0, z, 0.443, R.ColliderDesc.cylinder(0.443, 0.3),
    rust ? { mass: 20, friction: 0.6 } : { mass: 120, com: { x: 0, y: -0.12, z: 0 }, inertia: { x: 9, y: 5.4, z: 9 }, friction: 0.6, linDamp: 0.3, angDamp: 0.6 }, rnd() * 6);
  const CN = ['red', 'blue', 'green', 'orange', 'grey', 'white', 'maroon', 'navy'];

  // ═════ 경계: 북쪽 울타리(정문 양옆으로 끝까지), 동서 끝, 시가지 둘레 ═════
  fence(-150, 46.8, -45, 46.8); fence(45, 46.8, 150, 46.8);
  wall(-150.5, 5, 0.5, 45); wall(150.5, 5, 0.5, 45);                 // 항구 동서 끝
  wall(-76.5, 87, 0.5, 40); wall(76.5, 87, 0.5, 40);                // 시가지 동서
  wall(-45, 126.5, 31, 0.5); wall(45, 126.5, 31, 0.5);              // 시가지 북쪽 (대로 끝은 건물)

  // ═════ 북쪽 시가지 ═════
  const walk = (x0, x1, z0, z1) => { k.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, CURB, z1 - z0, WM.tiles, { shadow: false, map: '#4a4f55' }); curbs.push([x0, x1, z0, z1]); };
  walk(-11, -7, 47, 81); walk(7, 11, 47, 81); walk(-11, -7, 90, 128); walk(7, 11, 90, 128);
  walk(-76, -11, 77, 81); walk(11, 76, 77, 81); walk(-76, -11, 90, 94); walk(11, 76, 90, 94);
  roadFoot.push({ x: 0, z: 87, w: 14, d: 80 }, { x: 0, z: 85.5, w: 152, d: 9 });
  // 상가 건물 (대로·교차로에 면한 쪽은 1층 상점)
  building(-41, -11, 50, 77, 4, 'brick', { shops: [['E', 1], ['E', 5], ['N', 3]], doors: [['E', 4], ['S', 3], ['N', 7]] });
  building(11, 41, 50, 77, 3, 'stained', { shops: [['W', 1], ['W', 5], ['N', 5]], doors: [['W', 4], ['N', 2]] });
  building(-41, -11, 94, 124, 5, 'panel', { shops: [['E', 2], ['S', 1], ['S', 6]], doors: [['E', 6], ['S', 4]] });
  building(11, 41, 94, 124, 4, 'brick', { shops: [['W', 1], ['W', 6], ['S', 4]], doors: [['W', 4], ['S', 1]] });
  // 뒤쪽 건물 (외벽 사진 텍스처 상자, 충돌 있음)
  facadeBlock(-75, -44, 50, 77, 6, 'facadeConcrete', true); facadeBlock(44, 75, 50, 77, 7, 'facadeConcrete', true);
  facadeBlock(-75, -44, 94, 124, 8, 'facadeBrick', true); facadeBlock(44, 75, 94, 124, 6, 'facadeConcrete', true);
  facadeBlock(-94, -76, 72, 100, 5, 'facadeConcrete', true); facadeBlock(76, 94, 72, 100, 6, 'facadeBrick', true);
  facadeBlock(-16, 16, 128, 146, 9, 'facadeConcrete', true);
  facadeBlock(-44, -16, 128, 140, 7, 'facadeBrick'); facadeBlock(16, 44, 128, 142, 8, 'facadeConcrete');
  // 노면 표시
  for (const [z0, z1] of [[47, 77], [94, 127]]) for (const s of [-1, 1]) whites.push([s * 6.8, (z0 + z1) / 2, 0.14, z1 - z0]);
  for (let z = 50; z < 126; z += 6) if (z < 76 || z > 95) yellows.push([0, z, 0.15, 3]);
  for (const s of [-1, 1]) whites.push([s * 43.5, 81.3, 65, 0.14], [s * 43.5, 89.7, 65, 0.14]);
  for (let x = -74; x < 75; x += 6) if (Math.abs(x) > 12) yellows.push([x, 85.5, 3, 0.15]);
  for (let x = -6; x <= 6; x += 1.2) whites.push([x, 78.8, 0.55, 3.2], [x, 92.2, 0.55, 3.2]);      // 횡단보도
  for (let z = 82; z <= 89; z += 1.2) whites.push([-13.2, z, 3.2, 0.55], [13.2, z, 3.2, 0.55]);
  whites.push([-3.5, 76.5, 7, 0.4], [3.5, 94.5, 7, 0.4]);                                          // 정지선
  // 가로등 · 신호등 · 인도 소품
  for (const z of [56, 74, 100, 118]) { streetLight(-9.4, z, 0, z === 100); streetLight(9.4, z + 9, Math.PI, z === 56); }
  for (const x of [-64, -40, 24, 50]) streetLight(x, 78.8, -Math.PI / 2);
  for (const x of [-52, -24, 36, 62]) streetLight(x, 92.2, Math.PI / 2);
  prop('traffic', P.trafficLight, -9.6, CURB, 79.4, 0); prop('traffic', P.trafficLight, 9.6, CURB, 91.6, Math.PI);
  prop('traffic', P.trafficLight, 9.6, CURB, 79.4, -Math.PI / 2); prop('traffic', P.trafficLight, -9.6, CURB, 91.6, Math.PI / 2);
  for (const [x, z, r] of [[-10.2, 64, Math.PI / 2], [10.2, 108, -Math.PI / 2], [-30, 93.4, Math.PI]]) prop('bench', P.bench, x, CURB, z, r);
  for (const [x, z] of [[-10.3, 58], [10.3, 70], [-10.3, 112], [10.3, 98], [-20, 80.3], [30, 93.5]]) prop('trash', P.trashCan, x, CURB, z, rnd() * 6, { map: '#2a4f86' });
  prop('dumpster', P.dumpster, -42.5, 0, 60, Math.PI / 2, { map: '#3d5e3a' }); prop('dumpster', P.dumpster, 42.5, 0, 108, -Math.PI / 2, { map: '#3d5e3a' });
  // 길가 주차 차량
  car(-5.3, 0, 62, 0.02, 'carBlue'); car(-5.4, 0, 104, -0.03, 'carWhite'); car(5.3, 0, 68, Math.PI, 'carGrey'); car(5.4, 0, 113, Math.PI + 0.04, 'carRed');
  car(-30, 0, 82.7, Math.PI / 2, 'carWhite'); car(-48, 0, 82.6, Math.PI / 2 + 0.03, 'carRed'); car(40, 0, 88.4, -Math.PI / 2, 'carBlue'); car(58, 0, 88.5, -Math.PI / 2, 'carGrey');
  // 흑조 검문소 (교차로): 컨테이너 1개 + 콘크리트 방벽 지그재그 + 모래주머니 + 불탄 차
  container(-4.1, 0, 91.2, 0.04, 'navy');
  jersey(2.2, 88.4, 0); jersey(4.2, 88.4, 0); jersey(6.2, 88.5, 0.05, true);
  jersey(-6.3, 83.6, 0, true); jersey(-4.3, 83.5, 0); jersey(-2.3, 83.6, 0);
  sandbags(4.6, 0, 82.6, 3.2, 1.0, 0); sandbags(-11.8, CURB, 86.4, 2.4, 1.0, Math.PI / 2);
  car(12.5, 0, 85.4, 1.1, 'carGrey', true);
  prop('crowd', P.crowdBarrier, -22, 0, 81.9, 0); prop('crowd', P.crowdBarrier, -19.6, 0, 81.9, 0.05); prop('crowd', P.crowdBarrier, 20, 0, 89.3, 0);
  for (const [x, z] of [[-1, 86], [0.6, 85.3], [-8.5, 87.5], [8.4, 86.8]]) cone(x, z);
  barrel(8.8, 84.4); barrel(9.6, 85.1, false);
  ammo(-9.2, CURB, 121, Math.PI / 2);   // 출발 지점 보급

  // ═════ 서쪽: 항만운영사무소 · 주차장 · 컨테이너 미로 · 창고 · 탈출 지점 ═════
  for (let x = -146; x < -47; x += 4) whites.push([x, 3.6, 2, 0.12]);
  for (let x = 50; x < 148; x += 4) whites.push([x, 3.6, 2, 0.12]);
    roadFoot.push({ x: -98, z: 3.6, w: 102, d: 6 }, { x: 98, z: 3.6, w: 102, d: 6 }, { x: -98, z: -27, w: 102, d: 18 }, { x: 98, z: -27, w: 102, d: 18 });
  const roofs = [];
  buildOffice();
  // 주차장 (사무소 앞)
  for (let x = -95.4; x <= -66; x += 2.7) if (x < -84 || x > -78) whites.push([x, 10.8, 0.12, 5]);
  whites.push([-89.7, 13.3, 11, 0.12], [-72.2, 13.3, 11, 0.12]);
  car(-94.05, 0, 10.9, 0.02, 'carWhite'); car(-88.65, 0, 10.7, -0.04, 'carBlue'); car(-75.15, 0, 10.9, Math.PI + 0.03, 'carGrey'); car(-69.75, 0, 11, 0, 'carRed');
  sandbags(-77.3, 0, 13.6, 2.4, 1.0, 0.3); sandbags(-85.6, 0, 14.2, 2.4, 1.0, -0.25);
  prop('dumpster', P.dumpster, -63.5, 0, 31, Math.PI / 2, { map: '#3d5e3a' });
  streetLight(-64.6, 6.5, Math.PI, false, 0, 0.85); streetLight(-97.4, 6.5, 0, false, 0, 0.85);   // 좁게 비춤 (사무소 안으로 새지 않게)
  ammo(-62.8, 0, 22, -Math.PI / 2);
  // 서쪽 창고 (사무소 서쪽)
  shed(-146, -112, 14, 44, 9, 'E', '서부 화물창고');
  pp('palletStack', () => Port.palletStack(7), -108, 22, 0.2); pp('palletStack5', () => Port.palletStack(5), -108.2, 24.2, -0.1);
  pp('fork:0', () => Port.forklift(false), -104, 30, -1.2, '#d9a521');
  // 컨테이너 미로: 두 줄씩 짝지은 열 2개, 세로 통로가 군데군데
  const maze = (x0, x1, rows, seedSkip) => {
    let i = 0;
    for (let x = x0; x <= x1; x += 6.4, i++) {
      if (i % 4 === seedSkip) continue;
      for (const z of rows) { const h = rnd() < 0.15 ? 0 : 1 + Math.floor(rnd() * 3); if (h) stack(x, z, 0, h); }
    }
  };
  maze(-141, -56, [-17, -14.4, -8.4, -5.8], 3);
  // 서쪽 끝 벽: 세로로 쌓은 컨테이너
  for (let z = -27; z < 12; z += 6.3) stack(-146.5, z, Math.PI / 2, 2 + Math.floor(rnd() * 2));
  pp('ibc', Port.ibc, -60, -1.8, 0.1, '#dedbd0'); pp('ibc', Port.ibc, -61.2, -1.6, -0.1, '#dedbd0');
  pp('reel', () => Port.cableReel(0.75), -102, -10.6, 0.4, '#6b5a40');
  pp('drums:rust', () => Port.drumPallet('rust'), -117, -11, 0.1); pp('drums:blue', () => Port.drumPallet('blue'), -118.4, -11.2, -0.2);
  pp('net', Port.netPile, -112, -30, 0.3, '#2e5a3c'); pp('buoy', Port.buoy, -134, -31.5, 0, '#e0571c'); pp('buoy', Port.buoy, -133, -32.6, 0, '#e0571c');
  pp('cabin', Port.portacabin, -62, -24.5, Math.PI, '#d8d4c8');
  jersey(-96, -24, 0.2, true); jersey(-94, -24.2, 0); sandbags(-104, 0, -26, 3.2, 1.0, 0.1);
  for (const [x, z] of [[-90, -1], [-89, -0.2], [-122, -2]]) cone(x, z);
  barrel(-100, -3, true); barrel(-99.2, -3.6, false); barrel(-126, -20);
  mast(-118, 8, true); mast(-100, -11); mast(-64, -11); mast(-130, -26);
  // 탈출 지점: 안벽 서쪽 끝 계단 사다리 + 대기 중인 고속단정
  boat(-128, QUAY_Z - 3.2);

  // ═════ 동쪽: 창고 2동 · 유류 탱크 · 컨테이너 블록 ═════
  shed(56, 96, 18, 44, 10, 'S', '제4부두 창고');
  shed(104, 144, 18, 44, 10, 'S', '벌크 화물창고');
  tankFarm();
  maze(56, 100, [-16, -13.4, -7.4, -4.8], 2);
  for (let z = -27; z < 14; z += 6.3) stack(146.5, z, Math.PI / 2, 2 + Math.floor(rnd() * 2));
  pp('fork:1', () => Port.forklift(true), 70, 12, 0.4, '#d9a521');
  pp('cargo:a', () => Port.cargoPallet(1.1, 0xc9b48c), 63, 15.6); pp('cargo:b', () => Port.cargoPallet(0.8, 0x6f8fa0), 64.4, 15.5, 0.1);
  pp('palletStack', () => Port.palletStack(7), 100, 14.5, 0.2);
  pp('cabin', Port.portacabin, 62, -24.5, Math.PI, '#d8d4c8');
  sandbags(80, 0, -27, 3.2, 1.0, 0); jersey(100, -26, 0.1, true);
  mast(76, 8, true); mast(128, 12); mast(100, -26); mast(64, -11);
  for (let x = -148; x <= 148; x += 8) if (Math.abs(x) > 48) pp('bollard', () => Port.bollard(true), x, QUAY_Z + 0.9, 0, '#222');
  for (const x of [-68, -104, 72, 120]) prop('lifebuoy', Port.lifebuoy, x, 0, QUAY_Z + 1.1, 0);

  stripes(whites, lineMat(0xdedbd2)); stripes(yellows, lineMat(0xd4a323));

  const ground = (x, z) => {
    if (z < QUAY_Z) return WATER_Y;
    for (const [x0, x1, z0, z1] of curbs) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return CURB;
    return 0;
  };
  // 비가 들이치지 않는 실내 (카메라가 안에 있으면 비를 끔)
  const indoor = (p) => roofs.some(r => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && p.y < r.y);
  // 병사 풀: 맵 구석에 숨겨 둔 채 시작, 임무가 꺼내 씀
  const pool = Array.from({ length: 16 }, (_, i) => ({ p: [-140 + (i % 8) * 1.5, 0, 40 + Math.floor(i / 8) * 1.5], yaw: 0 }));
  return { spawn: { x: 0, y: 0, z: 118, yaw: 0 }, pool, ground, indoor, roofs, office: OFFICE };

  // ───────────── 건물/구조물 ─────────────
  // 큰 창고: 골함석 벽, 셔터 2개(side 면), 높은 띠창, 간판
  function shed(x0, x1, z0, z1, H, side, label) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    const wallM = PB('corrugated_iron_02', 0.6, 0xa9b2b6), roofM = PB('corrugated_iron_02', 0.6, 0x6e767a);
    k.box(cx, 0, cz, w, 0.7, d, WM.concrete, { collide: false });
    k.box(cx, 0.7, cz, w, H - 0.7, d, [wallM, wallM, roofM, roofM, wallM, wallM], { map: '#6f7a82' });
    k.box(cx, H, cz, w + 0.6, 0.35, d + 0.6, roofM, { collide: false });
    const g = new THREE.Group(), shutter = L.pbr ? L.pbr.get('painted_metal_shutter', { repeat: [0.5, 0.5], tint: 0x8c979c }) : flat(0x5a6266), post = flat(0xd8a51e, 0.55);
    const lit = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe0b0, emissiveIntensity: 1.4 });
    // side 면의 바깥 방향 기준 좌표계
    const F = { S: [cx, z0, 0, -1, w], N: [cx, z1, 0, 1, w], E: [x1, cz, 1, 0, d], W: [x0, cz, -1, 0, d] }[side];
    const [fx, fz, nx, nz, len] = F, tx = -nz, tz = nx, ry = Math.atan2(nx, nz);
    for (const t of [-len * 0.22, len * 0.22]) {
      const px = fx + tx * t, pz = fz + tz * t;
      add(g, new THREE.BoxGeometry(5.2, 5.6, 0.12), shutter, px + nx * 0.06, 2.8, pz + nz * 0.06, 0, ry);
      for (const s of [-2.75, 2.75]) add(g, new THREE.BoxGeometry(0.3, 5.9, 0.3), post, px + tx * s + nx * 0.15, 2.95, pz + tz * s + nz * 0.15, 0, ry);
      add(g, new THREE.BoxGeometry(5.84, 0.5, 0.45), flat(0x3a3f43, 0.5, 0.5), px + nx * 0.2, 5.85, pz + nz * 0.2, 0, ry);
      add(g, new THREE.BoxGeometry(0.4, 0.25, 0.3), lit, px + nx * 0.3, 6.4, pz + nz * 0.3, 0, ry);
    }
    add(g, new THREE.BoxGeometry(len - 2, 0.7, 0.05), lit, fx + nx * 0.03, H - 1.4, fz + nz * 0.03, 0, ry);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
    x.fillStyle = '#e9e6de'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#1d3f6e'; x.fillRect(0, 76, 512, 20);
    x.font = 'bold 50px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#1d3f6e'; x.fillText(label, 256, 58);
    const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.PlaneGeometry(8, 1.5), new THREE.MeshStandardMaterial({ map: st, roughness: 0.6 }), fx + nx * 0.08, H - 0.9, fz + nz * 0.08, 0, ry);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(g); k.freeze(g);
    lamps.push({ head: new THREE.Vector3(fx + nx * 1.2, 6.6, fz + nz * 1.2), power: 0.5, h: 6.6, angle: 1.3, color: 0xffd9a8 });
  }

  // 유류 탱크 2기 + 방유제(낮은 콘크리트 벽) + 배관
  function tankFarm() {
    const steel = PB('steel_paint', 0.3, 0xdedad2), conc = WM.concrete;
    const g = new THREE.Group();
    const ringM = flat(0x8d9396, 0.45, 0.6), pipeM = flat(0x6d7a5c, 0.5, 0.5);
    for (const [x, z] of [[116, -4], [134, -4]]) {
      const r = 6.5, h = 11;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true), steel.mat);
      t.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v * h : v * Math.PI * 2 * r; });
      t.position.set(x, h / 2, z); g.add(t);
      add(g, new THREE.CylinderGeometry(r * 0.25, r + 0.05, 1.4, 40), steel.mat, x, h + 0.7, z);              // 원뿔 지붕
      for (const y of [3.6, 7.3]) add(g, new THREE.TorusGeometry(r + 0.03, 0.06, 4, 48), ringM, x, y, z, Math.PI / 2);
      add(g, new THREE.TorusGeometry(r - 0.1, 0.04, 4, 48), ringM, x, h + 1.0, z, Math.PI / 2);                // 지붕 난간
      for (let y = 0.4; y < h; y += 0.35) add(g, new THREE.BoxGeometry(0.5, 0.03, 0.04), ringM, x, y, z + r + 0.25);   // 사다리
      for (const s of [-0.26, 0.26]) add(g, new THREE.BoxGeometry(0.05, h, 0.05), ringM, x + s, h / 2, z + r + 0.25);
      physics.world.createCollider(R.ColliderDesc.cylinder(h / 2 + 0.7, r).setTranslation(x, h / 2 + 0.7, z));
      k.footprints.push({ x, z, w: r * 1.8, d: r * 1.8, rot: 0, c: '#b9b6ae' });
    }
    // 배관 (탱크 → 남쪽)
    for (const x of [116, 134]) add(g, new THREE.CylinderGeometry(0.25, 0.25, 8, 12), pipeM, x, 0.6, 6.5, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.25, 0.25, 20, 12), pipeM, 125, 0.6, 10.5, 0, 0, Math.PI / 2);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(g); k.freeze(g);
    // 방유제: 남쪽 가운데 입구
    for (const [x0, z0, x1, z1] of [[106, -14, 144, -14], [106, 8, 144, 8], [106, -14, 106, 8], [144, -14, 144, 8]]) {
      const horiz = z0 === z1;
      if (horiz && z0 === -14) for (const [a, b] of [[106, 122], [128, 144]]) k.box((a + b) / 2, 0, z0, b - a, 1.1, 0.4, conc, { map: '#8b8e92' });
      else k.box((x0 + x1) / 2, 0, (z0 + z1) / 2, horiz ? x1 - x0 : 0.4, 1.1, horiz ? 0.4 : z1 - z0, conc, { map: '#8b8e92' });
    }
  }

  // 고속단정 (탈출 지점, 물 위) + 안벽 사다리
  function boat(x, z) {
    const g = new THREE.Group(), hullM = flat(0x2c3135, 0.6, 0.2), tubeM = flat(0x3b3f3a, 0.7, 0.05), orange = flat(0xd9601e, 0.6);
    const hull = new THREE.BoxGeometry(7.2, 0.9, 2.2);
    const p = hull.attributes.position;   // 뱃머리를 좁고 높게
    for (let i = 0; i < p.count; i++) { const px = p.getX(i); if (px > 0) { p.setZ(i, p.getZ(i) * (1 - (px / 3.6) * 0.6)); if (p.getY(i) < 0) p.setY(i, p.getY(i) + px / 3.6 * 0.35); } }
    hull.computeVertexNormals();
    add(g, hull, hullM, 0, 0.35, 0);
    for (const s of [-1, 1]) { const t = new THREE.CylinderGeometry(0.3, 0.3, 6.4, 14); t.rotateZ(Math.PI / 2); add(g, t, tubeM, -0.2, 0.85, s * 1.0); add(g, new THREE.BoxGeometry(1.2, 0.08, 0.05), orange, -1.6, 1.05, s * 1.32); }
    add(g, new THREE.BoxGeometry(0.9, 1.0, 0.8), flat(0x50555a, 0.5, 0.3), -0.3, 1.3, 0);                        // 조종석
    add(g, new THREE.BoxGeometry(0.06, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.05 }), 0.15, 1.95, 0, 0, 0, -0.4);
    add(g, new THREE.BoxGeometry(0.6, 0.9, 0.5), flat(0x1c1e20, 0.5, 0.4), -3.7, 1.0, 0);                       // 선외기
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0x66ff88 }));
    light.position.set(-0.3, 2.0, 0); g.add(light);
    g.position.set(x, WATER_Y - 0.15, z); g.rotation.y = 0.05;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(g); k.freeze(g);
    // 안벽 사다리 (바다 쪽 면)
    const lg = new THREE.Group(), rail = flat(0x9aa0a4, 0.4, 0.8);
    for (const s of [-0.25, 0.25]) add(lg, new THREE.BoxGeometry(0.05, 3.4, 0.05), rail, x + s, -1.5, QUAY_Z - 1.3);
    for (let y = -3; y < 0; y += 0.3) add(lg, new THREE.BoxGeometry(0.5, 0.035, 0.035), rail, x, y, QUAY_Z - 1.3);
    for (const s of [-0.25, 0.25]) add(lg, new THREE.TorusGeometry(0.3, 0.025, 4, 10, Math.PI), rail, x + s, 0.05, QUAY_Z - 1.0, 0, Math.PI / 2);
    scene.add(lg); k.freeze(lg);
    lamps.push({ head: new THREE.Vector3(x, 2.4, QUAY_Z + 1.5), power: 0.25, h: 2.4, angle: 1.4, color: 0x9fe8b0 });
  }

  // ───────────── 항만운영사무소 (1층 내부) ─────────────
  // 남쪽 정문 → 로비, 동서로 뻗은 복도, 남쪽 사무실 2개, 북쪽 서버실·개방형 사무실·창고. 동·서쪽 옆문
  // 위층(2~3층)은 외벽 상자만 (들어갈 수 없음)
  function buildOffice() {
    const { x0, x1, z0, z1, H, CEIL } = OFFICE, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, FY = 0.12;
    const ext = PB('concrete_panels', 0.33, 0xd8d2c6), inner = PB('painted_plaster_wall', 0.45, 0xe4dfd4), floorM = PB('hangar_concrete_floor', 0.22, 0xb4b0a8);
    const ceilM = { mat: flat(0xc9c7c2, 0.9), u: 1, v: 1 }, frameM = { mat: flat(0x8c9092, 0.4, 0.6), u: 1, v: 1 };
    const g = new THREE.Group();   // 원점 = 건물 중심 (합쳐서 인스턴서로)
    const part = (x, y, z, w, h, d, m) => k.part(g, x - cx, y, z - cz, w, h, d, m);
    // 바닥 · 천장 · 위층
    part(cx, FY / 2, cz, x1 - x0, FY, z1 - z0, floorM);
    physics.addStaticBox(cx, FY / 2, cz, (x1 - x0) / 2, FY / 2, (z1 - z0) / 2);
    part(cx, CEIL + 0.1, cz, x1 - x0 - 0.3, 0.2, z1 - z0 - 0.3, ceilM);
    const fac = L.pbr ? { mat: L.pbr.facade('grey_plaster_02', { tileM: 2, tint: 0xe4e0d8, seed: 91 }), u: 12, v: 6.4 } : ext;
    k.box(cx, H, cz, x1 - x0 + 0.1, 6.4, z1 - z0 + 0.1, [fac, fac, WM.roof, WM.roof, fac, fac], { map: '#7d838a' });
    part(cx, H - 0.08, cz, x1 - x0 + 0.5, 0.18, z1 - z0 + 0.5, { mat: flat(0xb3aea4, 0.9), u: 1, v: 1 });          // 층 띠
    roofs.push({ x0, x1, z0, z1, y: H });
    k.footprints.push({ x: cx, z: cz, w: x1 - x0, d: z1 - z0, rot: 0, c: '#5f656b' });
    // 벽 한 줄: openings = [[t0, t1, 'door'|'win']] (a 에서부터 거리)
    const DOOR = 2.25, SILL = 1.05, HEAD = 2.3;
    // lining: [안쪽 재질, 안쪽 방향(+1/-1, 벽에 수직인 축 기준)] → 바깥벽 안쪽 면은 실내 도장
    const wallLine = (ax, az, bx, bz, th, m, openings = [], h = H, lining = null) => {
      const alongX = az === bz, len = alongX ? bx - ax : bz - az;
      const seg = (t0, t1, y0, y1) => {
        if (t1 - t0 < 0.01 || y1 - y0 < 0.01) return;
        const tm = (t0 + t1) / 2, px = alongX ? ax + tm : ax, pz = alongX ? az : az + tm;
        if (lining) {   // 바깥 2/3 은 외벽, 안쪽 1/3 은 실내 벽
          const [im, sg] = lining, o = th / 6, ti = th / 3, to = th - ti;
          part(px - (alongX ? 0 : sg * o), (y0 + y1) / 2, pz - (alongX ? sg * o : 0), alongX ? t1 - t0 : to, y1 - y0, alongX ? to : t1 - t0, m);
          part(px + (alongX ? 0 : sg * (th / 2 - ti / 2)), (y0 + y1) / 2, pz + (alongX ? sg * (th / 2 - ti / 2) : 0), alongX ? t1 - t0 : ti, y1 - y0, alongX ? ti : t1 - t0, im);
        } else part(px, (y0 + y1) / 2, pz, alongX ? t1 - t0 : th, y1 - y0, alongX ? th : t1 - t0, m);
        physics.addStaticBox(px, (y0 + y1) / 2, pz, alongX ? (t1 - t0) / 2 : th / 2, (y1 - y0) / 2, alongX ? th / 2 : (t1 - t0) / 2);
      };
      let t = 0;
      for (const [o0, o1, kind] of [...openings].sort((a, b) => a[0] - b[0])) {
        seg(t, o0, 0, h);
        if (kind === 'door') seg(o0, o1, DOOR, h); else { seg(o0, o1, 0, SILL); seg(o0, o1, HEAD, h); }
        // 문틀/창틀
        const tm = (o0 + o1) / 2, w = o1 - o0, px = alongX ? ax + tm : ax, pz = alongX ? az : az + tm, y1 = kind === 'door' ? DOOR : HEAD;
        const ff = (dt, y, ww, hh) => part(alongX ? px + dt : px, y, alongX ? pz : pz + dt, alongX ? ww : th + 0.04, hh, alongX ? th + 0.04 : ww, frameM);
        for (const s of [-1, 1]) ff(s * (w / 2 - 0.03), (kind === 'door' ? 0 : SILL) / 2 + y1 / 2, 0.06, y1 - (kind === 'door' ? 0 : SILL));
        ff(0, y1 + 0.03, w, 0.06);
        if (kind === 'win') ff(0, SILL - 0.03, w + 0.1, 0.06);
        t = o1;
      }
      seg(t, len, 0, h);
    };
    // 바깥벽 (두께 0.3)
    wallLine(x0, z0, x1, z0, 0.3, ext, [[2.5, 5, 'win'], [7, 9.5, 'win'], [13.8, 16.2, 'door'], [20.5, 23, 'win'], [25, 27.5, 'win']], H, [inner, 1]);
    wallLine(x0, z1, x1, z1, 0.3, ext, [[16, 18.5, 'win'], [20.5, 23, 'win'], [25, 27.5, 'win']], H, [inner, -1]);
    wallLine(x0, z0, x0, z1, 0.3, ext, [[3, 5.5, 'win'], [9, 11, 'door'], [14.5, 17, 'win']], H, [inner, 1]);
    wallLine(x1, z0, x1, z1, 0.3, ext, [[2.5, 5, 'win'], [9, 11, 'door'], [15, 17.5, 'win']], H, [inner, -1]);
    // 안쪽 벽 (두께 0.14): 복도 z = cz ± 1.5, 남쪽 방 칸막이 x = cx ± 4, 북쪽 x = cx - 6, cx + 9
    const ZS = cz - 1.5, ZN = cz + 1.5, IH = CEIL;
    wallLine(x0, ZS, cx - 4, ZS, 0.14, inner, [[8, 9.2, 'door']], IH);                 // 남서 사무실 문
    wallLine(cx + 4, ZS, x1, ZS, 0.14, inner, [[2, 3.2, 'door']], IH);                 // 남동 회의실 문
    wallLine(x0, ZN, x1, ZN, 0.14, inner, [[5.6, 6.8, 'door'], [12, 13.2, 'door'], [20, 21.2, 'door'], [26, 27.2, 'door']], IH);
    wallLine(cx - 4, z0, cx - 4, ZS, 0.14, inner, [], IH); wallLine(cx + 4, z0, cx + 4, ZS, 0.14, inner, [], IH);
    wallLine(cx - 6, ZN, cx - 6, z1, 0.14, inner, [], IH); wallLine(cx + 9, ZN, cx + 9, z1, 0.14, inner, [], IH);
    // 정문 차양 + 계단참
    part(cx, 2.75, z0 - 1.1, 5, 0.18, 2.2, { mat: flat(0x4a4f52, 0.7, 0.2), u: 1, v: 1 });
    part(cx, FY / 2, z0 - 0.9, 4.4, FY, 1.6, WM.concrete);
    // 정문 위 간판
    {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
      x.fillStyle = '#1d3f6e'; x.fillRect(0, 0, 512, 96);
      x.font = 'bold 46px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#f1efe9'; x.fillText('항만운영사무소', 256, 62);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      add(g, new THREE.PlaneGeometry(4.6, 0.86), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }), 0, 3.15, z0 - cz - 0.17, 0, Math.PI);
    }
    // 천장 조명판 (발광) + 실내 조명
    const panelM = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xeaf0ff, emissiveIntensity: 1.6 });
    const lightsAt = [[cx, cz - 6], [cx - 9, cz], [cx + 9, cz], [cx - 10.5, cz + 6], [cx + 1.5, cz + 6], [cx - 9.5, cz - 6], [cx + 9.5, cz - 6]];
    for (const [lx, lz] of lightsAt) {
      for (const d of [-1.3, 1.3]) add(g, new THREE.BoxGeometry(1.2, 0.03, 0.6), panelM, lx - cx + d, CEIL - 0.015, lz - cz, 0, 0, 0, false);
      lamps.push({ head: new THREE.Vector3(lx, CEIL - 0.05, lz), power: 0.32, h: CEIL, angle: 1.45, color: 0xe6eeff, indoor: true });
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    inst.add('office', () => g, mat4(cx, 0, cz));
    // 가구
    const fp = (key, make, x, z, rot = 0) => prop(key, make, x, FY, z, rot, { map: '#6d7176' });
    // 로비: 안내 데스크, 소파
    fp('counter', counterT, cx, cz - 6.2, 0);
    fp('sofa', sofaT, cx - 2.8, cz - 8.6, 0); fp('sofa', sofaT, cx + 2.8, cz - 8.6, 0);
    // 남서 사무실: 책상 6개 + 서류함
    for (const dx of [-8.5, -5.5]) for (const dz of [-7.6, -4.4]) { fp('desk', deskT, x0 + 11 + dx, cz + dz, dz < -6 ? 0 : Math.PI); fp('chair', chairT, x0 + 11 + dx, cz + dz + (dz < -6 ? -0.75 : 0.75), dz < -6 ? Math.PI : 0); }
    for (const dz of [-8.8, -7.9, -7.0]) fp('cabinet', cabinetT, x0 + 0.5, cz + dz, Math.PI / 2);
    fp('desk', deskT, x0 + 9.6, cz - 6, Math.PI / 2);
    // 남동 회의실: 긴 탁자 + 의자
    fp('table', tableT, cx + 9.5, cz - 5.8, 0);
    for (const dx of [-1.2, 0, 1.2]) for (const s of [-1, 1]) fp('chair', chairT, cx + 9.5 + dx, cz - 5.8 + s * 1.05, s > 0 ? 0 : Math.PI);
    fp('cabinet', cabinetT, x1 - 0.5, cz - 3, -Math.PI / 2);
    // 서버실: 랙 2줄 + 단말 책상 (임무 목표)
    for (let i = 0; i < 4; i++) { fp('rack', rackT, x0 + 2.2 + i * 0.62, cz + 5.0, 0); fp('rack', rackT, x0 + 2.2 + i * 0.62, cz + 8.3, Math.PI); }
    fp('desk', deskT, cx - 8, cz + 8.9, 0); fp('chair', chairT, cx - 8, cz + 8.15, Math.PI);
    const term = new THREE.Vector3(cx - 8, FY + 0.9, cz + 8.9);
    prop('laptop', laptopT, term.x, FY + 0.76, term.z - 0.1, Math.PI, { collide: false });
    interactables.push({ type: 'terminal', id: 'server', pos: term, enabled: false, label: '자료 내려받기' });
    // 개방형 사무실: 책상 묶음
    for (const dx of [-3, 0.5, 4]) for (const dz of [3.6, 6.6]) { fp('desk', deskT, cx + dx, cz + dz, dz < 5 ? 0 : Math.PI); fp('chair', chairT, cx + dx, cz + dz + (dz < 5 ? -0.75 : 0.75), dz < 5 ? Math.PI : 0); }
    for (const dx of [-5, -4.1]) fp('cabinet', cabinetT, cx + dx, z1 - 0.55, Math.PI);
    // 창고: 선반
    for (const dz of [3.3, 6.8]) fp('shelf', shelfT, x1 - 1, cz + dz, Math.PI / 2);
    fp('shelf', shelfT, x1 - 4, z1 - 0.6, Math.PI);
    // 복도 보급 상자
    ammo(cx - 5, FY, cz + 1.05, 0);
  }

  // ───────────── 사무실 가구 템플릿 ─────────────
  function deskT() {
    const g = new THREE.Group(), top = flat(0xbfb6a6, 0.6), leg = flat(0x55595c, 0.5, 0.5), dark = flat(0x18191b, 0.4, 0.2);
    add(g, new THREE.BoxGeometry(1.5, 0.04, 0.75), top, 0, 0.73, 0);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.04, 0.71, 0.7), leg, s * 0.72, 0.355, 0);
    add(g, new THREE.BoxGeometry(1.4, 0.4, 0.02), leg, 0, 0.45, 0.33);
    add(g, new THREE.BoxGeometry(0.4, 0.55, 0.6), flat(0x6a6e72, 0.5, 0.4), 0.48, 0.3, 0);       // 서랍
    add(g, new THREE.BoxGeometry(0.22, 0.02, 0.16), dark, 0, 0.76, 0.16);                         // 모니터 받침
    add(g, new THREE.BoxGeometry(0.04, 0.22, 0.04), dark, 0, 0.87, 0.18);
    add(g, new THREE.BoxGeometry(0.56, 0.34, 0.03), dark, 0, 1.08, 0.17);
    add(g, new THREE.BoxGeometry(0.52, 0.3, 0.005), new THREE.MeshStandardMaterial({ color: 0x0a0d12, emissive: 0x1b2a3a, emissiveIntensity: 0.6, roughness: 0.2 }), 0, 1.08, 0.153);
    add(g, new THREE.BoxGeometry(0.44, 0.02, 0.14), dark, 0, 0.76, -0.12);
    g.userData.collider = [0.75, 0.39, 0.38]; return g;
  }
  function chairT() {
    const g = new THREE.Group(), fab = flat(0x2a2d31, 0.9), m = flat(0x3b3e42, 0.5, 0.5);
    add(g, new THREE.BoxGeometry(0.48, 0.07, 0.46), fab, 0, 0.47, 0);
    add(g, new THREE.BoxGeometry(0.46, 0.52, 0.06), fab, 0, 0.8, 0.22, -0.1);
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), m, 0, 0.26, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(g, new THREE.BoxGeometry(0.3, 0.03, 0.04), m, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, 0, -a); }
    return g;
  }
  function cabinetT() {
    const g = new THREE.Group(), m = flat(0x7b8287, 0.45, 0.5), h = flat(0x2b2e30, 0.4, 0.6);
    add(g, new THREE.BoxGeometry(0.47, 1.32, 0.62), m, 0, 0.66, 0);
    for (let i = 0; i < 4; i++) { add(g, new THREE.BoxGeometry(0.43, 0.005, 0.01), h, 0, 0.33 * (i + 1) - 0.02, 0.312); add(g, new THREE.BoxGeometry(0.14, 0.025, 0.03), h, 0, 0.33 * i + 0.24, 0.32); }
    g.userData.collider = [0.24, 0.66, 0.31]; return g;
  }
  function rackT() {
    const g = new THREE.Group(), body = flat(0x141618, 0.5, 0.5);
    add(g, new THREE.BoxGeometry(0.6, 2.0, 1.0), body, 0, 1.0, 0);
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c = cv.getContext('2d');
    c.fillStyle = '#050607'; c.fillRect(0, 0, 64, 256);
    for (let y = 6; y < 250; y += 12) { c.fillStyle = '#1b1e21'; c.fillRect(4, y, 56, 9); for (let i = 0; i < 4; i++) { c.fillStyle = Math.random() < 0.7 ? (Math.random() < 0.8 ? '#3cff7a' : '#ffb13c') : '#0d1a10'; c.fillRect(8 + i * 5, y + 3, 3, 3); } }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.PlaneGeometry(0.54, 1.9), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.2, roughness: 0.3 }), 0, 1.0, 0.502);
    g.userData.collider = [0.3, 1.0, 0.5]; return g;
  }
  function tableT() {
    const g = new THREE.Group(), top = flat(0x6b5440, 0.55), leg = flat(0x3a3d40, 0.5, 0.5);
    add(g, new THREE.BoxGeometry(3.6, 0.05, 1.3), top, 0, 0.74, 0);
    for (const sx of [-1.6, 1.6]) add(g, new THREE.BoxGeometry(0.08, 0.72, 1.0), leg, sx, 0.36, 0);
    g.userData.collider = [1.8, 0.38, 0.65]; return g;
  }
  function counterT() {
    const g = new THREE.Group(), body = flat(0x8a7a66, 0.6), top = flat(0xd8d4cc, 0.35);
    add(g, new THREE.BoxGeometry(4.2, 1.1, 0.7), body, 0, 0.55, 0);
    add(g, new THREE.BoxGeometry(4.3, 0.05, 0.8), top, 0, 1.12, 0);
    add(g, new THREE.BoxGeometry(0.5, 0.32, 0.03), flat(0x18191b, 0.4), 0.8, 1.3, 0.1);
    g.userData.collider = [2.1, 0.56, 0.36]; return g;
  }
  function sofaT() {
    const g = new THREE.Group(), fab = flat(0x3c4a57, 0.95);
    add(g, new THREE.BoxGeometry(2.0, 0.42, 0.85), fab, 0, 0.21, 0);
    add(g, new THREE.BoxGeometry(2.0, 0.45, 0.2), fab, 0, 0.62, -0.33);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.2, 0.25, 0.85), fab, s * 0.9, 0.55, 0);
    g.userData.collider = [1.0, 0.42, 0.43]; return g;
  }
  function shelfT() {
    const g = new THREE.Group(), m = flat(0x5a6670, 0.5, 0.6), box = flat(0xa88a5c, 0.85);
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.22, 0.22]) add(g, new THREE.BoxGeometry(0.04, 2.2, 0.04), m, sx, 1.1, sz);
    for (const y of [0.1, 0.8, 1.5, 2.15]) add(g, new THREE.BoxGeometry(1.94, 0.03, 0.48), m, 0, y, 0);
    for (const y of [0.1, 0.8, 1.5]) for (let i = 0; i < 3; i++) if ((i + y * 10) % 4 > 0.5) add(g, new THREE.BoxGeometry(0.5, 0.4, 0.4), box, -0.6 + i * 0.6, y + 0.22, 0);
    g.userData.collider = [1.0, 1.1, 0.25]; return g;
  }
  function laptopT() {
    const g = new THREE.Group(), body = flat(0x2a2c2f, 0.4, 0.5);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 80; const c = cv.getContext('2d');
    c.fillStyle = '#04121c'; c.fillRect(0, 0, 128, 80); c.fillStyle = '#3fd0ff';
    for (let y = 8; y < 72; y += 7) c.fillRect(8, y, 20 + Math.random() * 90, 3);
    c.strokeStyle = '#ff5a3a'; c.lineWidth = 3; c.strokeRect(2, 2, 124, 76);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.BoxGeometry(0.36, 0.02, 0.25), body, 0, 0.01, 0);
    add(g, new THREE.BoxGeometry(0.36, 0.24, 0.012), body, 0, 0.13, -0.13, -0.25);
    add(g, new THREE.PlaneGeometry(0.33, 0.21), new THREE.MeshBasicMaterial({ map: t }), 0, 0.13, -0.123, -0.25);
    return g;
  }
}
