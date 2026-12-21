// 캠페인 맵: 기본 항구(±47m)를 가운데 두고 사방으로 넓힘 → 약 300m × 160m (기본 맵의 6배쯤)
//   북쪽 시가지: 정문에서 북쪽으로 뻗은 항만대로 + 동서 교차로(부두로), 상가 건물
//   서쪽: 항만운영사무소(1층 내부로 들어갈 수 있음) · 주차장 · 컨테이너 미로 · 서쪽 창고 · 보트 탈출 지점
//   동쪽: 창고 2동 · 유류 탱크 · 컨테이너 블록
// level.js 의 배치 도우미(api)를 그대로 받아 씀
import * as THREE from 'three';
import { mat4, Instancer } from './instancer.js';
import { add } from '../assets/geo.js';
import { QUAY_Z, WATER_Y } from './harbor.js';
import { buildBlackTide, BT } from './blackTide.js';
import { LITE } from '../settings.js';

export const CAMPAIGN = { bound: 150, zMax: 126 };
export const OFFICE = { x0: -96, x1: -66, z0: 16, z1: 36, H: 3.6, CEIL: 3.4 };

export function buildCampaignZones(api) {
  const { scene, physics, k, inst, L, P, BK, Port, signs, WM, flat, prop, pp, building, fence, facadeBlock, container, stack,
    jersey, sandbags, car, dynamic, R, lamps, interactables, roadFoot, stripes, lineMat, CURB } = api;
  const rnd = (() => { let s = 31337; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const rnd2 = (() => { let s = 7919; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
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
  // 여러 부품 그룹을 재질별 한 덩어리로 (그리기 호출 절약): 그룹의 현재 위치·회전 그대로
  // 구역별 인스턴서: 맵 전체 한 덩어리 대신 구역 크기로 합쳐서, 화면 밖·먼 구역(사무소 실내 등)은 통째로 안 그림
  const Z = { office: new Instancer(scene, 0), city: new Instancer(scene, 0), east: new Instancer(scene, 0), west: new Instancer(scene, 0) };
  const bake = (key, g, into = inst) => { g.updateMatrix(); into.add(key, () => vc(g), g.matrix.clone()); };
  // 무늬 없는 단색 재질들을 정점 색 재질 하나로 (색마다 그리기 호출 1번씩 → 전부 합쳐 1번)
  const VC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25 });
  function vc(root) {
    root.traverse(o => {
      const m = o.material;
      if (!o.isMesh || Array.isArray(m) || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.map || m.transparent || m.side !== THREE.FrontSide || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return;
      if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0) return;
      const g = o.geometry.clone(), n = g.attributes.position.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = m.color.r; col[i * 3 + 1] = m.color.g; col[i * 3 + 2] = m.color.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      o.geometry = g; o.material = VC;
    });
    return root;
  }
  const GLASS = new THREE.MeshStandardMaterial({ color: 0x8aa0ad, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false });
  // 배경 건물 1층 (상점 띠)
  const BAND = PB('painted_plaster_wall', 0.5, 0x8f8a82), BAND_BACK = PB('concrete_wall_008', 0.5, 0x9a958c), CORNICE = { mat: flat(0x5d6064, 0.7, 0.2), u: 1, v: 1 };
  const SHUTTER = L.pbr ? { mat: L.pbr.get('painted_metal_shutter', { repeat: [0.5, 0.5], tint: 0x9aa3a8 }), u: 1, v: 1 }.mat : flat(0x7d868b, 0.5, 0.5);
  // 간판: [상호, 바탕, 글자색, 아랫줄(영문·업종·전화)] — 실제 동네 간판처럼 상호 + 작은 안내 줄 (가상의 상호)
  const SHOPS = [
    ['해든마트 24', '#ffffff', '#1d6e3f', 'HAEDEUN MART · 24H OPEN'], ['항구약국', '#1d6e3f', '#ffffff', 'PHARMACY  ☎ 051-462-1187'],
    ['바다분식', '#e2b22a', '#5a1d0e', '김밥 · 라면 · 떡볶이 · 포장'], ['크린세탁', '#2350a8', '#ffffff', 'LAUNDRY · 수선 · 드라이클리닝'],
    ['대성철물', '#5a1d0e', '#ffe9b0', 'HARDWARE · 공구 · 열쇠'], ['플로라 꽃집', '#f3d6e0', '#8a1d4a', 'FLORA FLOWER & GIFT'],
    ['NEXUS PC', '#121418', '#4fd0ff', 'PC방 · 24시간 · 고사양'], ['항만공인중개사', '#f1efe9', '#b8321f', '부동산 · 상가 · 원룸  ☎ 462-0090'],
  ];
  const SIGN_ROWS = [...SHOPS, ['한결수학학원', '#f1efe9', '#1d3f6e', '3F · 초 · 중 · 고 내신'], ['미소치과', '#f1efe9', '#1d6e6a', '2F · DENTAL CLINIC 09:30-19:00'], ['임대 문의', '#f1efe9', '#b8321f', 'FOR LEASE  ☎ 010-4417-2290']];
  let signMat = null, shopMat = null;

  // ═════ 경계: 북쪽 울타리(정문 양옆으로 끝까지), 동서 끝, 시가지 둘레 ═════
  fence(-150, 46.8, -45, 46.8); fence(45, 46.8, 150, 46.8);
  wall(-150.5, 5, 0.5, 45); wall(150.5, 5, 0.5, 45);                 // 항구 동서 끝
  wall(-76.5, 87, 0.5, 40); wall(76.5, 87, 0.5, 40);                // 시가지 동서
  wall(-45, 127, 32, 1); wall(45, 127, 32, 1);                      // 시가지 북쪽 (대로 끝은 건물). 동서 벽 끝까지 이어서 뒤쪽 틈을 막음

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
  // 길에서 정면으로 보이는 배경 건물 면: 1층 상점·뒷문 띠
  dressFace(-75, -44, 50, 77, 'N', 'street'); dressFace(-75, -44, 50, 77, 'S', 'back'); dressFace(44, 75, 50, 77, 'N', 'street'); dressFace(44, 75, 50, 77, 'S', 'back');
  dressFace(-75, -44, 94, 124, 'S', 'street'); dressFace(44, 75, 94, 124, 'S', 'street');
  dressFace(-94, -76, 72, 100, 'E', 'street'); dressFace(76, 94, 72, 100, 'W', 'street');
  dressFace(-16, 16, 128, 146, 'S', 'street');
  // 시가지 울타리 바깥(동서)·북쪽 너머 배경 블록: 빈 땅 가리기
  for (const s of [-1, 1]) {
    const X = (a, b) => s < 0 ? [a, b] : [-b, -a];
    facadeBlock(...X(-150, -122), 52, 70, 3, 'facadeConcrete', false, false); shed(...X(-120, -98), 52, 68, 8, 'S', s < 0 ? '한빛물류' : '동방해운');
    facadeBlock(...X(-150, -95), 74, 102, 6, 'facadeBrick', false, false); facadeBlock(...X(-150, -78), 104, 126, 8, 'facadeConcrete', false, false);
    facadeBlock(...X(-76, -44), 128, 146, 6, s < 0 ? 'facadeConcrete' : 'facadeBrick', false, false);
  }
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
  for (const [x, z, r] of [[-10.2, 60.5, Math.PI / 2], [10.2, 104.5, -Math.PI / 2], [-34, 93.4, Math.PI]]) prop('bench', P.bench, x, CURB, z, r);
  for (const [x, z] of [[-10.3, 58], [10.3, 70], [-10.3, 112], [10.3, 98], [-20, 80.3], [30, 93.5]]) prop('trash', P.trashCan, x, CURB, z, rnd() * 6, { map: '#2a4f86' });
  prop('dumpster', P.dumpster, -42.5, 0, 60, Math.PI / 2, { map: '#3d5e3a' }); prop('dumpster', P.dumpster, 42.5, 0, 108, -Math.PI / 2, { map: '#3d5e3a' });
  // 길가 주차 차량
  car(-5.3, 0, 62, 0.02, 'carBlue'); car(-5.4, 0, 104, -0.03, 'carWhite'); car(5.3, 0, 68, Math.PI, 'carGrey'); car(5.4, 0, 113, Math.PI + 0.04, 'carRed');
  car(-30, 0, 82.7, Math.PI / 2, 'carWhite'); car(-48, 0, 82.6, Math.PI / 2 + 0.03, 'carRed'); car(40, 0, 88.4, -Math.PI / 2, 'carBlue'); car(58, 0, 88.5, -Math.PI / 2, 'carGrey');
  // BLACK TIDE 검문소 (교차로): 컨테이너 1개 + 콘크리트 방벽 지그재그 + 모래주머니 + 불탄 차
  container(-4.1, 0, 91.2, 0.04, 'navy');
  jersey(2.2, 88.4, 0); jersey(4.2, 88.4, 0); jersey(6.2, 88.5, 0.05, true);
  jersey(-6.3, 83.6, 0, true); jersey(-4.3, 83.5, 0); jersey(-2.3, 83.6, 0);
  sandbags(4.6, 0, 82.6, 3.2, 1.0, 0); sandbags(-11.8, CURB, 86.4, 2.4, 1.0, Math.PI / 2);
  car(12.5, 0, 85.4, 1.1, 'carGrey', true);
  { // 불탄 차 밑 그을음 자국 + 떨어진 잔해
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
    for (let i = 0; i < 14; i++) { const r = 40 + rnd2() * 70, px = 128 + (rnd2() - 0.5) * 90, py = 128 + (rnd2() - 0.5) * 150, gr = x.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, 'rgba(8,7,6,0.55)'); gr.addColorStop(1, 'rgba(8,7,6,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const soot = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 7.5), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    soot.rotation.set(-Math.PI / 2, 0, 1.1); soot.position.set(12.5, 0.02, 85.4); soot.renderOrder = 1; scene.add(soot);
    const g = new THREE.Group(), deb = flat(0x1c1a18, 0.9, 0.4), rust = flat(0x5a2e16, 0.9, 0.3);
    for (let i = 0; i < 9; i++) { const a = rnd2() * 6.28, r = 1.4 + rnd2() * 1.6;
      add(g, new THREE.BoxGeometry(0.1 + rnd2() * 0.35, 0.015 + rnd2() * 0.03, 0.08 + rnd2() * 0.25), i % 3 ? deb : rust, 12.5 + Math.cos(a) * r, 0.02, 85.4 + Math.sin(a) * r * 1.4, 0, rnd2() * 3, 0, false); }
    add(g, new THREE.TorusGeometry(0.27, 0.06, 6, 16), flat(0x111111, 0.95), 14.6, 0.06, 87.3, Math.PI / 2 + 0.1, 0, 0);   // 녹아 내린 타이어
    bake('burntDebris', g, Z.city);
  }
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
  prop('dumpster', P.dumpster, -63.5, 0, 27.4, Math.PI / 2, { map: '#3d5e3a' });
  streetLight(-64.6, 6.5, Math.PI, false, 0, 0.85); streetLight(-97.4, 6.5, 0, false, 0, 0.85);   // 좁게 비춤 (사무소 안으로 새지 않게)
  ammo(-62.8, 0, 22, -Math.PI / 2);
  // 서쪽 창고 (사무소 서쪽)
  shed(-146, -112, 14, 44, 9, 'E', '서부 화물창고');
  pp('palletStack', () => Port.palletStack(7), -108, 22, 0.2); pp('palletStack5', () => Port.palletStack(5), -108.2, 24.2, -0.1);
  pp('fork:0', () => Port.forklift(false), -104, 30, -1.2, '#d9a521');
  // 컨테이너 미로: 두 줄씩 짝지은 열 2개, 세로 통로가 군데군데
  // (블랙 타이드: 인트로 마지막에 숨은 자리에서 관제탑이 보이도록 시선이 지나는 칸은 1단으로)
  const LOW = [[-115.4, -17], [-115.4, -14.4], [-109, -17], [-109, -14.4], [-102.6, -14.4], [-102.6, -8.4]];
  const maze = (x0, x1, rows, seedSkip) => {
    let i = 0;
    for (let x = x0; x <= x1; x += 6.4, i++) {
      if (i % 4 === seedSkip) continue;
      for (const z of rows) { let h = rnd() < 0.15 ? 0 : 1 + Math.floor(rnd() * 3); if (LOW.some(([a, b]) => Math.abs(a - x) < 0.5 && Math.abs(b - z) < 0.5)) h = Math.min(h, 1); if (h) stack(x, z, 0, h); }
    }
  };
  maze(-141, -56, [-17, -14.4, -8.4, -5.8], 3);
  // 서쪽 끝 벽: 세로로 쌓은 컨테이너
  for (let z = -27; z < 12; z += 6.3) stack(-146.5, z, Math.PI / 2, 2 + Math.floor(rnd() * 2));
  pp('ibc', Port.ibc, -60, -1.8, 0.1, '#dedbd0'); pp('ibc', Port.ibc, -61.2, -1.6, -0.1, '#dedbd0');
  pp('reel', () => Port.cableReel(0.75), -102, -10.6, 0.4, '#6b5a40');
  pp('drums:rust', () => Port.drumPallet('rust'), -117, -11, 0.1); pp('drums:blue', () => Port.drumPallet('blue'), -118.4, -11.2, -0.2);
  pp('net', Port.netPile, -112, -30, 0.3, '#2e5a3c'); pp('buoy', Port.buoy, -124, -31.5, 0, '#e0571c'); pp('buoy', Port.buoy, -123, -32.6, 0, '#e0571c');
  pp('cabin', Port.portacabin, -62, -24.5, Math.PI, '#d8d4c8');
  jersey(-96, -24, 0.2, true); jersey(-94, -24.2, 0); sandbags(-104, 0, -26, 3.2, 1.0, 0.1);
  for (const [x, z] of [[-90, -1], [-89, -0.2], [-122, -2]]) cone(x, z);
  barrel(-100, -3, true); barrel(-99.2, -3.6, false); barrel(-126, -20);
  mast(-118, 8, true); mast(-100, -11); mast(-64, -11); mast(-130, -26);
  // (안벽 서쪽 끝 사다리 + 고무보트는 blackTide.js — 인트로에서 움직임)

  // ═════ 동쪽: 창고 2동 · 유류 탱크 · 컨테이너 블록 ═════
  shed(56, 96, 18, 44, 10, 'S', '제4부두 창고');
  shed(104, 144, 18, 44, 10, 'S', '벌크 화물창고');
  tankFarm();
  maze(56, 100, [-16, -13.4, -7.4, -4.8], 2);
  for (let z = -27; z < 14; z += 6.3) stack(146.5, z, Math.PI / 2, 2 + Math.floor(rnd() * 2));
  // 맵 끝 너머 (높은 곳에서 보이는 빈 땅 가리기)
  for (const s of [-1, 1]) for (let z = -27; z < 44; z += 6.3) stack(s * 156, z, Math.PI / 2, 1 + Math.floor(rnd2() * 3));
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
  const bt = buildBlackTide({ ...api, Z, bake });
  roofs.push(...bt.roofs);
  const pool = Array.from({ length: LITE ? 24 : 32 }, (_, i) => ({ p: [-140 + (i % 8) * 1.5, 0, 40 + Math.floor(i / 8) * 1.5], yaw: 0 }));   // 아이패드판은 메모리 때문에 24
  for (const I of Object.values(Z)) I.build();
  return { spawn: { x: 0, y: 0, z: 118, yaw: 0 }, pool, ground, indoor, roofs, office: OFFICE, bt };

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
    x.font = 'bold 15px system-ui, sans-serif'; x.fillStyle = '#e9e6de'; x.fillText({ 한빛물류: 'HANBIT LOGISTICS CO., LTD.', 동방해운: 'DONGBANG SHIPPING · BONDED AREA' }[label] || '', 256, 91);
    const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.PlaneGeometry(8, 1.5), new THREE.MeshStandardMaterial({ map: st, roughness: 0.6 }), fx + nx * 0.08, H - 0.9, fz + nz * 0.08, 0, ry);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    bake('shed:' + label, g);
    lamps.push({ head: new THREE.Vector3(fx + nx * 1.2, 6.6, fz + nz * 1.2), power: 0.5, h: 6.6, angle: 1.3, color: 0xffd9a8 });
  }

  // ───────────── 배경 건물 1층 꾸미기 ─────────────
  // face: 'N'|'S'|'E'|'W', style: 'street'(상점 셔터·불 켜진 가게·출입문) | 'back'(뒷문·쇠창살 창·실외기)
  function dressFace(x0, x1, z0, z1, face, style) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const [fx, fz, nx, nz, len] = { S: [cx, z0, 0, -1, x1 - x0], N: [cx, z1, 0, 1, x1 - x0], E: [x1, cz, 1, 0, z1 - z0], W: [x0, cz, -1, 0, z1 - z0] }[face];
    const tx = -nz, tz = nx, ry = Math.atan2(nx, nz), BH = style === 'street' ? 4.0 : 3.4, BT = 0.24;
    // 1층 띠 (사진 벽의 창문을 가리고 상점 층처럼): 벽 밖으로 0.18 나옴
    const bg = new THREE.Group();
    k.part(bg, fx + nx * 0.06, BH / 2, fz + nz * 0.06, nx ? BT : len + 0.36, BH, nz ? BT : len + 0.36, style === 'street' ? BAND : BAND_BACK);
    k.part(bg, fx + nx * 0.1, BH + 0.08, fz + nz * 0.1, nx ? 0.36 : len + 0.5, 0.16, nz ? 0.36 : len + 0.5, CORNICE);
    Z.city.add('gfBand:' + fx + ':' + fz, () => vc(bg), new THREE.Matrix4(), { shadow: false });
    physics.addStaticBox(fx + nx * 0.06, BH / 2, fz + nz * 0.06, nx ? BT / 2 : len / 2, BH / 2, nz ? BT / 2 : len / 2);
    const n = Math.floor((len - 1.2) / 3.2), start = -(n - 1) * 1.6, rnd = rnd2;
    for (let i = 0; i < n; i++) {
      const t = start + i * 3.2, px = fx + tx * t + nx * 0.18, pz = fz + tz * t + nz * 0.18, r = rnd();
      let key, make;
      if (style === 'street') {
        if (r < 0.42) { const v = Math.floor(rnd() * SHOPS.length); key = 'gf:shut:' + v; make = () => shutterBay(v); }
        else if (r < 0.7) { const v = Math.floor(rnd() * 3); key = 'gf:shop:' + v; make = () => shopBay(v); }
        else if (r < 0.86) { const d = Math.floor(rnd() * 3); key = 'gf:door:' + d; make = () => doorBay(false, d); }
        else { key = 'gf:plain'; make = () => plainBay(); }
      } else {
        if (r < 0.3) { key = 'gf:bdoor'; make = () => doorBay(true); }
        else if (r < 0.72) { key = 'gf:bars'; make = () => barredBay(); }
        else { key = 'gf:bplain'; make = () => plainBay(true); }
      }
      Z.city.add(key, () => vc(make()), mat4(px, 0, pz, ry), { shadow: false });
    }
  }
  function sideGuides(g, h) { for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.08, h, 0.08), flat(0x3a3e42, 0.5, 0.6), s * 1.39, h / 2, 0.04); }
  // 간판 글자 · 가게 안 그림은 아틀라스 한 장씩 (재질 1개 → 그리기 호출 절약). 줄 r 을 평면 UV 로 골라 씀
  function atlasPlane(w, h, row, rows) {
    const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / rows);
    return geo;
  }
  function signPlane(g, row, y, w = 2.7) {
    if (!signMat) {
      const N = SIGN_ROWS.length, RH = 144, cv = document.createElement('canvas'); cv.width = 768; cv.height = RH * N; const x = cv.getContext('2d');
      const KR = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
      SIGN_ROWS.forEach(([text, bg, fg, sub], r) => {
        const o = r * RH;
        x.fillStyle = bg; x.fillRect(0, o, 768, RH);
        x.fillStyle = fg; x.globalAlpha = 0.9; x.fillRect(0, o + RH - 30, 768, 30); x.globalAlpha = 1;   // 아랫단 띠
        x.fillRect(0, o, 768, 6);
        x.textAlign = 'center'; x.fillStyle = fg; x.font = `900 70px ${KR}`; x.fillText(text, 384, o + 86, 720);
        x.fillStyle = bg; x.font = `700 21px ${KR}`; x.fillText(sub || '', 384, o + RH - 8, 720);
      });
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      signMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3 });
    }
    add(g, new THREE.BoxGeometry(w + 0.1, 0.56, 0.1), flat(0x222426, 0.5, 0.4), 0, y, 0.05);
    add(g, atlasPlane(w, 0.5, row, SIGN_ROWS.length), signMat, 0, y, 0.102, 0, 0, 0, false);
  }
  function shopInterior(v) {
    if (!shopMat) {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192 * 3; const x = cv.getContext('2d');
      for (let k = 0; k < 3; k++) {
        const o = k * 192, gr = x.createLinearGradient(0, o, 0, o + 192); gr.addColorStop(0, '#fff6e2'); gr.addColorStop(1, '#c9b89a'); x.fillStyle = gr; x.fillRect(0, o, 256, 192);
        const r = (() => { let s = 13 + k * 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
        for (let row = 0; row < 4; row++) { x.fillStyle = '#8a8378'; x.fillRect(0, o + 40 + row * 38, 256, 4); for (let i = 0; i < 22; i++) { x.fillStyle = `hsl(${r() * 360},${50 + r() * 30}%,${45 + r() * 20}%)`; x.fillRect(4 + i * 11.5, o + 20 + row * 38, 8, 20); } }
        if (k === 1) { x.fillStyle = 'rgba(40,30,20,.55)'; x.fillRect(150, o + 70, 60, 120); }   // 사람 그림자
      }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      shopMat = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.32, roughness: 0.9, color: 0x9a9590 });
    }
    return [atlasPlane(2.7, 2.5, v, 3), shopMat];
  }
  function shutterBay(v) {
    const g = new THREE.Group(), [name, bg, fg] = SHOPS[v];
    add(g, new THREE.BoxGeometry(2.86, 2.62, 0.05), SHUTTER, 0, 1.31, 0.025);
    add(g, new THREE.BoxGeometry(2.96, 0.42, 0.34), flat(0x4a4f54, 0.5, 0.5), 0, 2.83, 0.17);
    add(g, new THREE.BoxGeometry(2.7, 0.05, 0.06), flat(0x2a2d30, 0.5, 0.5), 0, 0.05, 0.06);
    sideGuides(g, 2.62);
    signPlane(g, v, 3.45, 2.7);
    return g;
  }
  function shopBay(v) {
    const g = new THREE.Group(), [name, bg, fg] = SHOPS[(v * 3 + 1) % SHOPS.length];
    add(g, ...shopInterior(v), 0, 1.35, 0.01, 0, 0, 0, false);
    add(g, new THREE.BoxGeometry(2.72, 2.5, 0.012), GLASS, 0, 1.35, 0.07, 0, 0, 0, false);
    const fr = flat(0x2c2f33, 0.4, 0.6);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.08, 2.6, 0.12), fr, s * 1.39, 1.3, 0.06);
    add(g, new THREE.BoxGeometry(2.86, 0.1, 0.12), fr, 0, 2.6, 0.06); add(g, new THREE.BoxGeometry(2.86, 0.12, 0.14), fr, 0, 0.06, 0.07);
    add(g, new THREE.BoxGeometry(0.05, 2.5, 0.08), fr, 0.45, 1.3, 0.07);
    signPlane(g, (v * 3 + 1) % SHOPS.length, 3.35, 2.7);
    add(g, new THREE.BoxGeometry(2.9, 0.08, 0.9), flat(SHOPS[v][1] === '#ffffff' ? 0x2a5a9a : 0x8a2a24, 0.7), 0, 2.85, 0.45, -0.25, 0, 0);   // 차양
    return g;
  }
  function doorBay(back, d = 0) {
    const g = new THREE.Group(), fr = flat(0x55595d, 0.45, 0.5);
    add(g, new THREE.BoxGeometry(1.3, 2.35, 0.04), back ? flat(0x5c6a70, 0.5, 0.5) : flat(0x4a3424, 0.55), 0, 1.175, -0.0);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.08, 2.4, 0.14), fr, s * 0.69, 1.2, 0.05);
    add(g, new THREE.BoxGeometry(1.46, 0.08, 0.14), fr, 0, 2.4, 0.05);
    if (back) add(g, new THREE.BoxGeometry(0.9, 0.06, 0.06), flat(0xa9aeb2, 0.3, 0.8), 0, 1.0, 0.06);
    else { add(g, new THREE.BoxGeometry(0.8, 1.2, 0.01), GLASS, 0, 1.55, 0.03, 0, 0, 0, false); add(g, new THREE.BoxGeometry(0.03, 0.3, 0.04), flat(0xb8bcbf, 0.25, 0.9), 0.5, 1.05, 0.04); }
    add(g, new THREE.BoxGeometry(1.7, 0.08, 0.7), flat(0x3a3e42, 0.5, 0.5), 0, 2.62, 0.35);
    add(g, new THREE.BoxGeometry(0.22, 0.1, 0.12), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd9a0, emissiveIntensity: 1.2 }), 0, 2.52, 0.18);
    add(g, new THREE.BoxGeometry(1.5, 0.14, 0.4), flat(0x6d6a65, 0.85), 0, 0.07, 0.2);
    if (!back) signPlane(g, SHOPS.length + d, 3.35, 2.2);
    return g;
  }
  function plainBay(back) {
    const g = new THREE.Group();
    if (!back) {
      const cols = ['#c0392b', '#2350a8', '#e2b22a', '#2a8a5a'];
      for (let i = 0; i < 3; i++) add(g, new THREE.BoxGeometry(0.55, 0.78, 0.005), flat(parseInt(cols[(i + 1) % 4].slice(1), 16), 0.8), -0.8 + i * 0.65, 1.5 + (i % 2) * 0.12, 0.004, 0, 0, (i - 1) * 0.04);
      add(g, new THREE.BoxGeometry(0.6, 0.4, 0.06), flat(0x9aa0a4, 0.4, 0.6), 0.9, 2.9, 0.03);
    } else {
      add(g, new THREE.BoxGeometry(0.8, 0.55, 0.35), flat(0xd2d0ca, 0.6, 0.1), 0.6, 2.2, 0.18);
      add(g, new THREE.CylinderGeometry(0.22, 0.22, 0.02, 16), flat(0x3a3d40, 0.6), 0.6, 2.2, 0.36, Math.PI / 2, 0, 0);
      add(g, new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), flat(0x5a5e62, 0.5, 0.5), 1.25, 1.1, 0.06);
      add(g, new THREE.BoxGeometry(0.5, 0.7, 0.18), flat(0x6d7378, 0.5, 0.5), -0.8, 1.4, 0.09);
    }
    return g;
  }
  function barredBay() {
    const g = new THREE.Group(), bar = flat(0x2a2d30, 0.45, 0.6);
    add(g, new THREE.BoxGeometry(1.4, 1.1, 0.02), flat(0x1a2026, 0.15, 0.3), 0, 1.75, 0.0);
    add(g, new THREE.BoxGeometry(1.56, 0.06, 0.14), flat(0x8a857c, 0.8), 0, 1.17, 0.07);
    for (let i = 0; i < 7; i++) add(g, new THREE.CylinderGeometry(0.012, 0.012, 1.2, 5), bar, -0.6 + i * 0.2, 1.76, 0.07);
    for (const y of [1.25, 2.27]) add(g, new THREE.BoxGeometry(1.46, 0.03, 0.03), bar, 0, y, 0.07);
    return g;
  }

  // 고속단정(RHIB): V자 선체 + U자 공기 튜브 + 조종석·좌석 + 레이더 아치 + 선외기 2기
  function boat(x, z) {
    const g = new THREE.Group();
    const hullM = flat(0x3a4046, 0.55, 0.25), botM = flat(0x1e2226, 0.7, 0.1), tubeM = flat(0x2c302d, 0.85, 0.02), deckM = flat(0x454c52, 0.9, 0.1);
    const conM = flat(0x5b6268, 0.5, 0.3), blk = flat(0x141618, 0.5, 0.3), steel = flat(0xa9aeb2, 0.3, 0.85), seat = flat(0x1f2124, 0.9);
    hullM.side = botM.side = deckM.side = THREE.DoubleSide;
    const N = 16, secs = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, X = -3.4 + t * 7.0, b = Math.max(0, (t - 0.5) / 0.5), half = 1.0 * (1 - b * b * 0.94);
      secs.push([[X, 0.24 + b * 0.16, -half], [X, -0.16 + b * 0.3, -half * 0.84], [X, -0.44 + b * b * 0.62, 0], [X, -0.16 + b * 0.3, half * 0.84], [X, 0.24 + b * 0.16, half]]);
    }
    const mk = (fn) => { const p = []; fn((a, b, c) => p.push(...a, ...b, ...c)); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals(); return geo; };
    const sideG = mk(tri => { for (let i = 0; i < N; i++) for (const j of [0, 3]) { const A = secs[i][j], B = secs[i + 1][j], C = secs[i + 1][j + 1], D = secs[i][j + 1]; tri(A, B, C); tri(A, C, D); } });
    const botG = mk(tri => { for (let i = 0; i < N; i++) for (const j of [1, 2]) { const A = secs[i][j], B = secs[i + 1][j], C = secs[i + 1][j + 1], D = secs[i][j + 1]; tri(A, B, C); tri(A, C, D); }
      const s = secs[0]; tri(s[0], s[1], s[2]); tri(s[0], s[2], s[3]); tri(s[0], s[3], s[4]); });
    const deckG = mk(tri => { for (let i = 0; i < N; i++) { const y = 0.14, a = secs[i], b = secs[i + 1]; const A = [a[0][0], y, a[0][2] * 0.96], B = [b[0][0], y, b[0][2] * 0.96], C = [b[4][0], y, b[4][2] * 0.96], D = [a[4][0], y, a[4][2] * 0.96]; tri(A, B, C); tri(A, C, D); } });
    add(g, sideG, hullM); add(g, botG, botM); add(g, deckG, deckM, 0, 0, 0, 0, 0, 0, false);
    // 공기 튜브 (선미 왼쪽 → 선수 → 선미 오른쪽)
    const path = new THREE.CatmullRomCurve3([[-3.45, 0.44, -1.0], [-1.5, 0.44, -1.03], [0.6, 0.46, -1.0], [2.2, 0.52, -0.72], [3.25, 0.62, -0.28], [3.45, 0.66, 0], [3.25, 0.62, 0.28], [2.2, 0.52, 0.72], [0.6, 0.46, 1.0], [-1.5, 0.44, 1.03], [-3.45, 0.44, 1.0]].map(p => new THREE.Vector3(...p)));
    add(g, new THREE.TubeGeometry(path, 80, 0.27, 14, false), tubeM);
    for (const s of [-1, 1]) {
      const c = new THREE.CylinderGeometry(0.27, 0.16, 0.34, 14); c.rotateZ(Math.PI / 2); add(g, c, tubeM, -3.62, 0.44, s * 1.0);
      add(g, new THREE.BoxGeometry(1.4, 0.06, 0.02), flat(0xd9601e, 0.6), -1.4, 0.5, s * 1.3, 0, 0, 0, false);       // 반사 띠
      for (let i = 0; i < 7; i++) add(g, new THREE.TorusGeometry(0.06, 0.012, 4, 8, Math.PI), blk, -2.8 + i * 0.85, 0.62, s * 1.12, 0, 0, 0, false);  // 손잡이 줄 고리
    }
    // 조종석 (콘솔 + 바람막이 + 핸들 + 손잡이 철봉)
    add(g, new THREE.BoxGeometry(0.85, 0.85, 0.8), conM, -0.1, 0.57, 0);
    add(g, new THREE.BoxGeometry(0.5, 0.06, 0.78), blk, 0.2, 1.0, 0, 0, 0, -0.45);
    add(g, new THREE.BoxGeometry(0.04, 0.42, 0.78), new THREE.MeshStandardMaterial({ color: 0x9fb2c0, roughness: 0.05, transparent: true, opacity: 0.35 }), 0.3, 1.25, 0, 0, 0, -0.5);
    add(g, new THREE.TorusGeometry(0.16, 0.02, 6, 18), blk, -0.42, 1.05, 0, 0, Math.PI / 2, 0.35);
    add(g, new THREE.BoxGeometry(0.24, 0.14, 0.02), new THREE.MeshStandardMaterial({ color: 0x0a1218, emissive: 0x3fa0ff, emissiveIntensity: 0.7 }), 0.1, 1.06, 0.22, 0, 0, -0.45);
    k.rod(g, [-0.6, 1.0, -0.45], [-0.6, 1.0, 0.45], 0.02, { mat: steel });
    // 좌석: 조종석 뒤 기댐 좌석 2개, 앞 보관함 겸 좌석
    for (const zz of [-0.3, 0.3]) { add(g, new THREE.BoxGeometry(0.42, 0.5, 0.38), blk, -1.25, 0.39, zz); add(g, new THREE.BoxGeometry(0.46, 0.16, 0.42), seat, -1.25, 0.72, zz); add(g, new THREE.BoxGeometry(0.1, 0.42, 0.42), seat, -1.5, 0.95, zz); }
    add(g, new THREE.BoxGeometry(0.9, 0.42, 0.8), conM, 1.25, 0.35, 0); add(g, new THREE.BoxGeometry(0.92, 0.1, 0.82), seat, 1.25, 0.6, 0);
    // 레이더 아치 + 항해등
    for (const s of [-1, 1]) k.rod(g, [-2.5, 0.14, s * 0.78], [-2.35, 2.0, s * 0.6], 0.035, { mat: steel });
    k.rod(g, [-2.35, 2.0, -0.62], [-2.35, 2.0, 0.62], 0.035, { mat: steel });
    add(g, new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20), flat(0xe8e8e2, 0.4), -2.35, 2.12, 0);
    const navG = new THREE.MeshBasicMaterial({ color: 0x66ff88 }), navR = new THREE.MeshBasicMaterial({ color: 0xff4040 });
    add(g, new THREE.SphereGeometry(0.06, 8, 6), navG, -2.35, 2.3, 0, 0, 0, 0, false);
    add(g, new THREE.SphereGeometry(0.04, 8, 6), navR, 2.95, 0.85, -0.42, 0, 0, 0, false); add(g, new THREE.SphereGeometry(0.04, 8, 6), navG, 2.95, 0.85, 0.42, 0, 0, 0, false);
    // 선외기 2기: 덮개 + 다리 + 프로펠러
    for (const zz of [-0.42, 0.42]) {
      add(g, new THREE.BoxGeometry(0.5, 0.55, 0.42), blk, -3.75, 0.82, zz);
      add(g, new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), blk, -3.75, 1.09, zz).scale.set(1.05, 0.6, 0.9);
      add(g, new THREE.BoxGeometry(0.2, 0.9, 0.12), blk, -3.78, 0.15, zz);
      add(g, new THREE.BoxGeometry(0.42, 0.05, 0.2), blk, -3.74, -0.26, zz);
      const prop = new THREE.CylinderGeometry(0.07, 0.05, 0.18, 10); prop.rotateZ(Math.PI / 2); add(g, prop, steel, -3.95, -0.36, zz);
      for (let i = 0; i < 3; i++) add(g, new THREE.BoxGeometry(0.03, 0.2, 0.09), steel, -3.99, -0.36 + Math.cos(i * 2.1) * 0.1, zz + Math.sin(i * 2.1) * 0.1, i * 2.1, 0, 0);
    }
    // 짐: 방수 가방
    add(g, new THREE.BoxGeometry(0.6, 0.35, 0.4), flat(0x2f3a2a, 0.9), 0.4, 0.32, -0.55, 0, 0.3, 0); add(g, new THREE.BoxGeometry(0.5, 0.3, 0.38), flat(0x2a2d30, 0.9), 0.55, 0.3, 0.5, 0, -0.2, 0);
    g.position.set(x, WATER_Y - 0.12, z); g.rotation.y = 0.05;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    bake('rhib', g, Z.west);
    // 계류줄 (뱃머리 → 안벽 계선주)
    const rope = new THREE.CatmullRomCurve3([new THREE.Vector3(x + 3.4, WATER_Y + 0.6, z + 0.15), new THREE.Vector3(x + 4.4, WATER_Y + 0.2, z + 1.6), new THREE.Vector3(x + 5, 0.15, QUAY_Z + 0.9)]);
    const rm = new THREE.Mesh(new THREE.TubeGeometry(rope, 16, 0.02, 5, false), flat(0xd8c89a, 0.9)); scene.add(rm);
    // 안벽 사다리 (바다 쪽 면)
    const lg = new THREE.Group(), rail = flat(0x9aa0a4, 0.4, 0.8);
    for (const s of [-0.25, 0.25]) add(lg, new THREE.BoxGeometry(0.05, 3.4, 0.05), rail, x + s, -1.5, QUAY_Z - 1.3);
    for (let y = -3; y < 0; y += 0.3) add(lg, new THREE.BoxGeometry(0.5, 0.035, 0.035), rail, x, y, QUAY_Z - 1.3);
    for (const s of [-0.25, 0.25]) add(lg, new THREE.TorusGeometry(0.3, 0.025, 4, 10, Math.PI), rail, x + s, 0.05, QUAY_Z - 1.0, 0, Math.PI / 2);
    bake('rhibLadder', lg, Z.west);
    lamps.push({ head: new THREE.Vector3(x, 2.4, QUAY_Z + 1.5), power: 0.25, h: 2.4, angle: 1.4, color: 0x9fe8b0 });
  }

  // 유류 탱크 2기 + 방유제(낮은 콘크리트 벽) + 배관(방유제를 넘는 배관 다리 → 집합관 → 펌프)
  function tankFarm() {
    const steel = PB('steel_paint', 0.3, 0xdedad2), conc = WM.concrete;
    const g = new THREE.Group();
    const ringM = flat(0x8d9396, 0.45, 0.6), pipeM = { mat: flat(0x6d7a5c, 0.5, 0.5) }, flM = flat(0x4f5a42, 0.5, 0.5), yel = flat(0xd8a51e, 0.55), conM = flat(0x9a968e, 0.9);
    const tanks = [[116, -4, 'T-101', '경유', 1], [134, -4, 'T-102', '벙커C유', -1]];
    for (const [x, z, id, what, dir] of tanks) {
      const r = 6.5, h = 11;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true), steel.mat);
      t.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v * h : v * Math.PI * 2 * r; });
      t.position.set(x, h / 2, z); g.add(t);
      add(g, new THREE.CylinderGeometry(r + 0.35, r + 0.45, 0.3, 40), conM, x, 0.15, z);                           // 기초
      add(g, new THREE.CylinderGeometry(r * 0.25, r + 0.05, 1.4, 40), steel.mat, x, h + 0.7, z);                    // 원뿔 지붕
      for (const y of [3.6, 7.3]) add(g, new THREE.TorusGeometry(r + 0.03, 0.06, 4, 48), ringM, x, y, z, Math.PI / 2);
      add(g, new THREE.CylinderGeometry(0.25, 0.25, 0.8, 12), ringM, x, h + 1.7, z);                                // 통기관
      add(g, new THREE.CylinderGeometry(0.4, 0.4, 0.1, 12), ringM, x, h + 2.1, z);
      // 지붕 난간 (기둥 + 위 띠)
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(g, new THREE.BoxGeometry(0.04, 1.0, 0.04), yel, x + Math.cos(a) * (r - 0.1), h + 0.5, z + Math.sin(a) * (r - 0.1)); }
      add(g, new THREE.TorusGeometry(r - 0.1, 0.03, 4, 48), yel, x, h + 1.0, z, Math.PI / 2);
      // 나선 계단: 남쪽에서 시작해 3/4 바퀴 돌며 지붕까지 (디딤판 + 바깥 기둥 + 난간)
      const steps = 44, a0 = -Math.PI / 2 - dir * 0.2, da = dir * Math.PI * 1.5 / steps, rise = h / steps;
      let prev = null;
      for (let i = 1; i <= steps; i++) {
        const a = a0 + i * da, y = i * rise, c = Math.cos(a), s = Math.sin(a);
        add(g, new THREE.BoxGeometry(0.8, 0.04, 0.3), ringM, x + c * (r + 0.45), y, z + s * (r + 0.45), 0, -a, 0);
        if (i % 3 === 0) {
          const top = [x + c * (r + 0.85), y + 1.0, z + s * (r + 0.85)];
          add(g, new THREE.BoxGeometry(0.04, 1.0, 0.04), yel, top[0], y + 0.5, top[2]);
          if (prev) k.rod(g, prev, top, 0.025, { mat: yel });
          prev = top;
        }
      }
      for (const rr of [r + 0.05, r + 0.85]) { const sc = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const a = a0 + i / 11 * dir * Math.PI * 1.5; return new THREE.Vector3(x + Math.cos(a) * rr, (i / 11) * h - 0.15, z + Math.sin(a) * rr); })); add(g, new THREE.TubeGeometry(sc, 60, 0.04, 4, false), ringM); }
      // 탱크 번호·내용물 표기 (남쪽 면)
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const cx2 = cv.getContext('2d');
      cx2.clearRect(0, 0, 512, 160); cx2.fillStyle = '#1d3f6e'; cx2.font = 'bold 92px system-ui, sans-serif'; cx2.textAlign = 'center'; cx2.fillText(id, 256, 92);
      cx2.font = 'bold 44px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; cx2.fillStyle = '#b8321f'; cx2.fillText(what + ' · 화기엄금', 256, 148);
      const lt = new THREE.CanvasTexture(cv); lt.colorSpace = THREE.SRGBColorSpace;
      add(g, new THREE.CylinderGeometry(r + 0.02, r + 0.02, 2.2, 24, 1, true, Math.PI - 0.55, 1.1), new THREE.MeshStandardMaterial({ map: lt, transparent: true, alphaTest: 0.3, roughness: 0.6 }), x, 6.2, z, 0, 0, 0, false);
      physics.world.createCollider(R.ColliderDesc.cylinder(h / 2 + 0.7, r + 0.9).setTranslation(x, h / 2 + 0.7, z));
      k.footprints.push({ x, z, w: r * 1.8, d: r * 1.8, rot: 0, c: '#b9b6ae' });
      // 배관: 탱크 북쪽 출구 → 밸브 → 방유제 넘는 배관 다리 → 집합관
      const P_ = [[x, 0.6, z + r], [x, 0.6, 6.9], [x, 1.75, 6.9], [x, 1.75, 9.1], [x, 0.6, 9.1], [x, 0.6, 10.5]];
      for (let i = 0; i < P_.length - 1; i++) k.rod(g, P_[i], P_[i + 1], 0.25, pipeM);
      for (const p of P_.slice(1, 5)) add(g, new THREE.SphereGeometry(0.27, 12, 8), pipeM.mat, ...p);
      for (const zz of [z + r + 0.3, 6.5, 9.5]) add(g, new THREE.CylinderGeometry(0.34, 0.34, 0.07, 16), flM, x, 0.6, zz, Math.PI / 2);   // 플랜지
      add(g, new THREE.BoxGeometry(0.55, 0.55, 0.55), flM, x, 0.6, 4.6);                                                              // 밸브
      add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), ringM, x, 1.1, 4.6); add(g, new THREE.TorusGeometry(0.22, 0.025, 6, 18), flat(0xb8321f, 0.5), x, 1.35, 4.6, Math.PI / 2);
      for (const zz of [4.0, 5.6]) add(g, new THREE.BoxGeometry(0.5, 0.35, 0.3), conM, x, 0.175, zz);
      physics.addStaticBox(x, 0.6, (z + r + 6.9) / 2, 0.3, 0.6, (6.9 - z - r) / 2);
    }
    // 집합관 (동서) + 끝 막음 플랜지 + 받침 + 가운데 펌프
    k.rod(g, [113.6, 0.6, 10.5], [136.4, 0.6, 10.5], 0.25, pipeM);
    for (const xx of [113.5, 136.5]) add(g, new THREE.CylinderGeometry(0.34, 0.34, 0.08, 16), flM, xx, 0.6, 10.5, 0, 0, Math.PI / 2);
    for (const xx of [116, 134]) add(g, new THREE.SphereGeometry(0.29, 12, 8), pipeM.mat, xx, 0.6, 10.5);
    for (let xx = 114.5; xx < 136; xx += 3) add(g, new THREE.BoxGeometry(0.3, 0.35, 0.5), conM, xx, 0.175, 10.5);
    k.rod(g, [125, 0.6, 10.5], [125, 0.6, 11.7], 0.2, pipeM);
    add(g, new THREE.BoxGeometry(2.4, 0.2, 1.4), flat(0x3a3e42, 0.6, 0.4), 125, 0.1, 12.4);
    add(g, new THREE.CylinderGeometry(0.3, 0.3, 0.95, 16), flat(0x2a5a8a, 0.5, 0.4), 125.6, 0.55, 12.4, 0, 0, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.35, 0.35, 0.4, 16), flat(0x2a5a8a, 0.5, 0.4), 124.6, 0.55, 12.2, Math.PI / 2);
    add(g, new THREE.BoxGeometry(0.4, 0.6, 0.3), flat(0x8d9396, 0.5, 0.4), 126.6, 0.5, 12.9);
    physics.addStaticBox(125, 0.6, 10.5, 11.5, 0.6, 0.3); physics.addStaticBox(125, 0.5, 12.4, 1.2, 0.5, 0.7);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    bake('tankFarm', g, Z.east);
    // 방유제: 남쪽 가운데 입구
    for (const [x0, z0, x1, z1] of [[106, -14, 144, -14], [106, 8, 144, 8], [106, -14, 106, 8], [144, -14, 144, 8]]) {
      const horiz = z0 === z1;
      if (horiz && z0 === -14) for (const [a, b] of [[106, 122], [128, 144]]) k.box((a + b) / 2, 0, z0, b - a, 1.1, 0.4, conc, { map: '#8b8e92' });
      else k.box((x0 + x1) / 2, 0, (z0 + z1) / 2, horiz ? x1 - x0 : 0.4, 1.1, horiz ? 0.4 : z1 - z0, conc, { map: '#8b8e92' });
    }
  }

  // ───────────── 항만운영사무소 (1층 내부) ─────────────
  // 남쪽 정문 → 로비, 동서로 뻗은 복도, 남쪽 사무실 2개, 북쪽 서버실·개방형 사무실·창고. 동·서쪽 옆문
  // 위층(2~3층)은 외벽 상자만 (들어갈 수 없음)
  function buildOffice() {
    const inst = Z.office, prop = (key, make, x, y, z, rot = 0, o = {}) => api.prop(key, () => vc(make()), x, y, z, rot, { ...o, into: Z.office });
    const pp = (key, make, x, z, rot = 0, map = '#7a6a52', y = 0) => prop(key, make, x, y, z, rot, { map });
    const { x0, x1, z0, z1, H, CEIL } = OFFICE, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, FY = 0.12;
    const ext = PB('grey_plaster_02', 0.5, 0xd9d3c8), plinthM = PB('concrete_wall_008', 0.5, 0x6f6a63);
    // 실내 벽: 등이 직접 안 닿는 면도 밤 달빛(푸른색)으로만 보이지 않게 약한 따뜻한 반사광을 더함
    const inner = (() => { const m = PB('painted_plaster_wall', 0.45, 0xeee9df).mat.clone(); m.emissive = new THREE.Color(0x5e584e); m.emissiveIntensity = 0.42; return { mat: m, u: 1, v: 1 }; })();
    const floorM = { mat: tileMat('floor'), u: 1.2, v: 1.2 }, ceilM = { mat: tileMat('ceil'), u: 1.2, v: 1.2 };
    const M_ = (m) => ({ mat: m, u: 1, v: 1 });
    const frameM = M_(flat(0x8c9092, 0.4, 0.6)), skirtM = M_(flat(0x46423d, 0.6)), sillM = M_(flat(0xd6d2ca, 0.5));
    const glassM = M_(GLASS), doorM = M_(flat(0x7a5c42, 0.55)), alumM = M_(flat(0x9ea4a8, 0.35, 0.8)), handleM = M_(flat(0xb8bcbf, 0.25, 0.9));
    const g = new THREE.Group();   // 원점 = 건물 중심 (합쳐서 인스턴서로)
    const part = (x, y, z, w, h, d, m) => k.part(g, x - cx, y, z - cz, w, h, d, m);
    // 바닥 · 천장 · 위층
    part(cx, FY / 2, cz, x1 - x0, FY, z1 - z0, floorM);
    physics.addStaticBox(cx, FY / 2, cz, (x1 - x0) / 2, FY / 2, (z1 - z0) / 2);
    part(cx, CEIL + 0.1, cz, x1 - x0 - 0.3, 0.2, z1 - z0 - 0.3, ceilM);
    const fac = L.pbr ? { mat: L.pbr.facade('grey_plaster_02', { tileM: 2, tint: 0xe4e0d8, seed: 91 }), u: 12, v: 6.4 } : ext;
    k.box(cx, H, cz, x1 - x0 + 0.1, 6.4, z1 - z0 + 0.1, [fac, fac, PB('tarred_gravel', 0.3, 0xb4b0a6), WM.roof, fac, fac], { map: '#7d838a' });
    part(cx, H - 0.08, cz, x1 - x0 + 0.5, 0.18, z1 - z0 + 0.5, M_(flat(0xb3aea4, 0.9)));          // 층 띠
    roofs.push({ x0, x1, z0, z1, y: H });
    k.footprints.push({ x: cx, z: cz, w: x1 - x0, d: z1 - z0, rot: 0, c: '#5f656b' });
    // 벽 한 줄: openings = [[t0, t1, 'door'|'win', {swing, dbl, glass, hinge}]] (a 에서부터 거리)
    //   swing: 문짝이 90° 열려 있는 쪽(벽 수직축 +1/-1), dbl: 양문, glass: 유리문, hinge: 1 이면 t1 쪽 경첩
    const DOOR = 2.25, SILL = 1.05, HEAD = 2.3;
    // lining: [안쪽 재질, 안쪽 방향(+1/-1)] → 바깥벽 안쪽 면은 실내 도장, 바깥 면 아래는 석재 띠
    const wallLine = (ax, az, bx, bz, th, m, openings = [], h = H, lining = null) => {
      const alongX = az === bz, len = alongX ? bx - ax : bz - az;
      // t: 벽을 따라, s: 벽에 수직 → 축 정렬 상자
      const P3 = (t, y, s, wt, hh, ws, mm) => part(alongX ? ax + t : ax + s, y, alongX ? az + s : az + t, alongX ? wt : ws, hh, alongX ? ws : wt, mm);
      const seg = (t0, t1, y0, y1) => {
        if (t1 - t0 < 0.01 || y1 - y0 < 0.01) return;
        const tm = (t0 + t1) / 2, L2 = t1 - t0, ym = (y0 + y1) / 2, hh = y1 - y0;
        if (lining) {
          const [im, sg] = lining;
          P3(tm, ym, -sg * th / 6, L2, hh, th * 2 / 3, m);
          P3(tm, ym, sg * th / 3, L2, hh, th / 3, im);
          if (y0 === 0) {
            P3(tm, 0.05 + FY, sg * (th / 2 + 0.006), L2, 0.1, 0.012, skirtM);
            const ph = Math.min(0.85, y1); P3(tm, ph / 2, -sg * (th / 2 + 0.015), L2 + 0.06, ph, 0.03, plinthM);
          }
        } else {
          P3(tm, ym, 0, L2, hh, th, m);
          if (y0 === 0) for (const s of [-1, 1]) P3(tm, 0.05 + FY, s * (th / 2 + 0.006), L2, 0.1, 0.012, skirtM);
        }
        physics.addStaticBox(alongX ? ax + tm : ax, ym, alongX ? az : az + tm, alongX ? L2 / 2 : th / 2, hh / 2, alongX ? th / 2 : L2 / 2);
      };
      let t = 0;
      for (const [o0, o1, kind, opt = {}] of [...openings].sort((a, b) => a[0] - b[0])) {
        seg(t, o0, 0, h);
        if (kind === 'door') seg(o0, o1, DOOR, h); else { seg(o0, o1, 0, SILL); seg(o0, o1, HEAD, h); }
        const tm = (o0 + o1) / 2, w = o1 - o0, yb = kind === 'door' ? 0 : SILL, yt = kind === 'door' ? DOOR : HEAD;
        for (const s of [-1, 1]) P3(tm + s * (w / 2 - 0.03), (yb + yt) / 2, 0, 0.06, yt - yb, th + 0.04, frameM);   // 문틀/창틀
        P3(tm, yt + 0.03, 0, w, 0.06, th + 0.04, frameM);
        if (kind === 'win') {
          P3(tm, SILL - 0.03, 0, w + 0.1, 0.06, th + 0.04, frameM);
          P3(tm, (SILL + HEAD) / 2, 0, w - 0.06, HEAD - SILL, 0.012, glassM);                        // 유리
          P3(tm, (SILL + HEAD) / 2, 0, 0.05, HEAD - SILL, 0.06, frameM);                              // 가운데 세로살
          P3(tm, SILL + (HEAD - SILL) * 0.7, 0, w - 0.06, 0.05, 0.06, frameM);                       // 위 가로살
          if (lining) P3(tm, SILL - 0.01, lining[1] * (th / 2 + 0.07), w + 0.12, 0.035, 0.14, sillM);  // 실내 창턱
        } else if (opt.swing) {
          const n = opt.dbl ? 2 : 1, lw = (w - 0.1) / n, hh = DOOR - 0.04;
          for (let i = 0; i < n; i++) {
            const atEnd = n === 2 ? i === 1 : !!opt.hinge;
            const ht = atEnd ? o1 - 0.07 : o0 + 0.07, sc = opt.swing * (th / 2 + lw / 2 + 0.01), far = opt.swing * (th / 2 + lw - 0.07);
            if (opt.glass) {
              for (const e of [-1, 1]) P3(ht, hh / 2 + 0.01, sc + e * (lw / 2 - 0.04), 0.045, hh, 0.08, alumM);
              P3(ht, hh - 0.04, sc, 0.045, 0.1, lw, alumM); P3(ht, 0.13, sc, 0.045, 0.22, lw, alumM);
              P3(ht, hh / 2 + 0.06, sc, 0.012, hh - 0.32, lw - 0.16, glassM);
              for (const e of [-1, 1]) P3(ht + e * 0.05, 1.05, far, 0.025, 0.7, 0.025, handleM);
            } else {
              P3(ht, hh / 2 + 0.01, sc, 0.04, hh, lw, doorM);
              for (const e of [-1, 1]) P3(ht + e * 0.04, 1.02, far, 0.03, 0.025, 0.13, handleM);
            }
          }
        }
        t = o1;
      }
      seg(t, len, 0, h);
    };
    const out = { swing: 1, dbl: true };
    // 바깥벽 (두께 0.3)
    wallLine(x0, z0, x1, z0, 0.3, ext, [[2.5, 5, 'win'], [7, 9.5, 'win'], [13.8, 16.2, 'door', { swing: -1, dbl: true, glass: true }], [20.5, 23, 'win'], [25, 27.5, 'win']], H, [inner, 1]);
    wallLine(x0, z1, x1, z1, 0.3, ext, [[16, 18.5, 'win'], [20.5, 23, 'win'], [25, 27.5, 'win']], H, [inner, -1]);
    wallLine(x0, z0, x0, z1, 0.3, ext, [[3, 5.5, 'win'], [9, 11, 'door', { ...out, swing: -1 }], [14.5, 17, 'win']], H, [inner, 1]);
    wallLine(x1, z0, x1, z1, 0.3, ext, [[2.5, 5, 'win'], [9, 11, 'door', out], [15, 17.5, 'win']], H, [inner, -1]);
    // 안쪽 벽 (두께 0.14): 복도 z = cz ± 1.5, 남쪽 방 칸막이 x = cx ± 4, 북쪽 x = cx - 6, cx + 9
    const ZS = cz - 1.5, ZN = cz + 1.5, IH = CEIL;
    wallLine(x0, ZS, cx - 4, ZS, 0.14, inner, [[8, 9.2, 'door', { swing: -1 }]], IH);                 // 남서 사무실 문
    wallLine(cx + 4, ZS, x1, ZS, 0.14, inner, [[2, 3.2, 'door', { swing: -1 }]], IH);                 // 남동 회의실 문
    wallLine(x0, ZN, x1, ZN, 0.14, inner, [[5.6, 6.8, 'door', { swing: 1 }], [12, 13.2, 'door', { swing: 1, hinge: 1 }], [20, 21.2, 'door', { swing: 1 }], [26, 27.2, 'door', { swing: 1 }]], IH);
    wallLine(cx - 4, z0, cx - 4, ZS, 0.14, inner, [], IH); wallLine(cx + 4, z0, cx + 4, ZS, 0.14, inner, [], IH);
    wallLine(cx - 6, ZN, cx - 6, z1, 0.14, inner, [], IH); wallLine(cx + 9, ZN, cx + 9, z1, 0.14, inner, [], IH);
    // 서버실 바닥: 구멍 뚫린 이중 바닥 타일
    part(x0 + 4.5, FY + 0.004, (ZN + z1) / 2 + 0.035, 8.7, 0.008, z1 - ZN - 0.25, { mat: tileMat('raised'), u: 1.2, v: 1.2 });
    // 정문: 계단참 + 유리 차양(알루미늄 테, 벽에서 당기는 철봉, 매입등) + 화분
    part(cx, FY / 2, z0 - 0.9, 4.4, FY, 1.6, WM.concrete);
    const CY = 2.58, CD = 2.0, CW = 5.4;
    part(cx, CY, z0 - CD / 2, CW - 0.1, 0.025, CD - 0.08, glassM);
    part(cx, CY, z0 - CD + 0.04, CW, 0.2, 0.08, alumM);
    for (const s of [-1, 1]) part(cx + s * (CW / 2 - 0.04), CY, z0 - CD / 2, 0.08, 0.2, CD, alumM);
    part(cx, CY + 0.02, z0 - 0.07, CW, 0.18, 0.12, alumM);
    for (const s of [-1, 1]) k.rod(g, [s * (CW / 2 - 0.15), CY + 0.95, z0 - cz - 0.05], [s * (CW / 2 - 0.15), CY + 0.08, z0 - cz - CD + 0.12], 0.025, alumM);
    const downM = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xfff0d8, emissiveIntensity: 2.2 });
    for (const dx of [-1.4, 0, 1.4]) add(g, new THREE.CylinderGeometry(0.08, 0.08, 0.02, 16), downM, dx, CY - 0.11, z0 - cz - CD / 2, 0, 0, 0, false);
    for (const dx of [-1.4, 1.4]) part(cx + dx, CY - 0.06, z0 - CD / 2, 0.24, 0.1, 0.24, alumM);
    lamps.push({ head: new THREE.Vector3(cx, CY - 0.15, z0 - 1.0), power: 0.18, h: CY, angle: 1.3, color: 0xfff0d8 });
    for (const s of [-1, 1]) { pp('planter', planterT, cx + s * 3.1, z0 - 0.7, 0, '#6b6f73'); }
    // 정문 위 간판 (차양 위)
    {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
      x.fillStyle = '#1d3f6e'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#f0b429'; x.fillRect(0, 86, 512, 10);
      x.font = 'bold 46px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#f1efe9'; x.fillText('항만운영사무소', 256, 60);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      add(g, new THREE.PlaneGeometry(4.4, 0.78), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3 }), 0, 3.03, z0 - cz - 0.17, 0, Math.PI);
      part(cx, 3.03, z0 - 0.08, 4.5, 0.86, 0.16, M_(flat(0x2a2d30, 0.5, 0.4)));
    }
    // 천장 조명판 (발광) + 실내 조명
    const panelM = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xfff3e2, emissiveIntensity: 1.6 });
    const lightsAt = [[cx, cz - 6.9], [cx - 9, cz], [cx + 9, cz], [cx - 10.5, cz + 6], [cx + 1.5, cz + 6], [cx - 9.5, cz - 6], [cx + 9.5, cz - 6]];
    for (const [lx, lz] of lightsAt) {
      for (const d of [-1.3, 1.3]) { add(g, new THREE.BoxGeometry(1.2, 0.03, 0.6), panelM, lx - cx + d, CEIL - 0.015, lz - cz, 0, 0, 0, false); part(lx + d, CEIL - 0.012, lz, 1.26, 0.02, 0.66, alumM); }
      lamps.push({ head: new THREE.Vector3(lx, CEIL - 0.05, lz), power: 0.42, h: CEIL, angle: 1.45, color: 0xfff0dc, indoor: true });
    }
    // 지붕: 난간 벽 + 덮개, 계단실, 실외기·물탱크·안테나
    const RY = H + 6.4, capM = M_(flat(0xb9b4aa, 0.8));
    for (const [px, pz, w, d] of [[cx, z0 + 0.12, x1 - x0 + 0.1, 0.24], [cx, z1 - 0.12, x1 - x0 + 0.1, 0.24], [x0 + 0.12, cz, 0.24, z1 - z0 - 0.38], [x1 - 0.12, cz, 0.24, z1 - z0 - 0.38]]) {
      part(px, RY + 0.45, pz, w, 0.9, d, ext); part(px, RY + 0.93, pz, w + 0.08, 0.06, d + 0.08, capM);
    }
    part(x0 + 5, RY + 1.5, z1 - 4, 5, 3, 4, ext); part(x0 + 5, RY + 3.03, z1 - 4, 5.2, 0.06, 4.2, capM);
    part(x0 + 5, RY + 1.05, z1 - 6.02, 1.0, 2.1, 0.05, M_(flat(0x5a6066, 0.5, 0.5)));
    inst.add('waterTank', BK.waterTank, mat4(x1 - 6, RY, z1 - 5, 0.3));
    for (const [ax, az, r] of [[cx - 2, cz - 3, 0], [cx + 2.5, cz - 3, 0], [cx + 7, cz + 1, Math.PI / 2], [cx - 6, cz + 2, Math.PI]]) inst.add('ac', BK.acUnit, mat4(ax, RY, az, r));
    k.rod(g, [x0 + 3.5 - cx, RY + 3, z1 - 3 - cz], [x0 + 3.5 - cx, RY + 7.5, z1 - 3 - cz], 0.04, alumM);
    k.rod(g, [x0 + 3.2 - cx, RY + 6.8, z1 - 3 - cz], [x0 + 3.8 - cx, RY + 6.8, z1 - 3 - cz], 0.02, alumM);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    inst.add('office', () => vc(g), mat4(cx, 0, cz));
    // 가구
    const fp = (key, make, x, z, rot = 0) => prop(key, make, x, FY, z, rot, { map: '#6d7176' });
    const wallItem = (key, make, x, z, rot) => prop(key, make, x, FY, z, rot, { collide: false });
    // 로비: 안내 데스크, 소파, 화분, 회사 표지, 항만 현황 화면, 게시판
    fp('counter', counterT, cx, cz - 6.2, 0);
    fp('sofa', sofaT, cx - 2.8, cz - 8.6, 0); fp('sofa', sofaT, cx + 2.8, cz - 8.6, 0);
    fp('plant', plantT, cx - 3.4, cz - 6.2); fp('plant', plantT, cx + 3.4, cz - 6.2, 1.3);
    wallItem('logo', logoT, cx + 1, ZN - 0.07, Math.PI);
    wallItem('tv:map', () => tvT('map'), cx - 4 + 0.07, cz - 5.2, Math.PI / 2);
    wallItem('notice', noticeT, cx + 4 - 0.07, cz - 5.2, -Math.PI / 2);
    // 남서 사무실: 책상 6개 + 서류함 + 화이트보드 + 정수기
    for (const dx of [-8.5, -5.5]) for (const dz of [-7.6, -4.4]) { fp('desk', deskT, x0 + 11 + dx, cz + dz, dz < -6 ? 0 : Math.PI); fp('chair', chairT, x0 + 11 + dx, cz + dz + (dz < -6 ? -0.75 : 0.75), dz < -6 ? Math.PI : 0); }
    for (const dz of [-8.8, -7.9, -7.0]) fp('cabinet', cabinetT, x0 + 0.5, cz + dz, Math.PI / 2);
    fp('desk', deskT, x0 + 9.6, cz - 6, Math.PI / 2);
    wallItem('wb', whiteboardT, x0 + 3.5, ZS - 0.07, Math.PI);
    fp('cooler', coolerT, cx - 4.35, cz - 9.0, -Math.PI / 2); fp('plant', plantT, x0 + 0.6, ZS - 0.6, 2.1);
    // 남동 회의실: 긴 탁자 + 의자 + 화면 + 화이트보드
    fp('table', tableT, cx + 9.5, cz - 5.8, 0);
    for (const dx of [-1.2, 0, 1.2]) for (const s of [-1, 1]) fp('chair', chairT, cx + 9.5 + dx, cz - 5.8 + s * 1.05, s > 0 ? 0 : Math.PI);
    fp('cabinet', cabinetT, x1 - 0.5, cz - 3, -Math.PI / 2);
    wallItem('tv:cctv', () => tvT('cctv'), cx + 10.5, ZS - 0.07, Math.PI);
    wallItem('wb', whiteboardT, cx + 4 + 0.07, cz - 5.8, Math.PI / 2);
    fp('plant', plantT, x1 - 0.6, z0 + 0.6, 0.7);
    // 복도: 소화기, 비상구 표시, 게시판
    for (const x of [x0 + 5, x1 - 5]) wallItem('ext', extinguisherT, x, ZS + 0.07, 0);
    wallItem('exit', exitT, x0 + 0.15, cz, Math.PI / 2); wallItem('exit', exitT, x1 - 0.15, cz, -Math.PI / 2);
    wallItem('notice', noticeT, cx - 6, ZN - 0.07, Math.PI);
    // 서버실: 랙 2줄 + 케이블 트레이 + 항온항습기 + UPS + 단말 책상 (임무 목표)
    for (let i = 0; i < 4; i++) { fp('rack', rackT, x0 + 2.2 + i * 0.62, cz + 5.0, 0); fp('rack', rackT, x0 + 2.2 + i * 0.62, cz + 8.3, Math.PI); }
    for (const z of [cz + 5.0, cz + 8.3]) prop('tray', trayT, x0 + 3.13, 2.55, z, 0, { collide: false });
    fp('crac', cracT, x0 + 1.5, ZN + 0.5, 0);
    for (const dz of [1.4, 2.1]) fp('ups', upsT, cx - 6.45, ZN + dz, -Math.PI / 2);
    wallItem('ext', extinguisherT, x0 + 0.15, z1 - 1.2, Math.PI / 2);
    fp('desk', deskT, cx - 8, cz + 8.9, 0); fp('chair', chairT, cx - 8, cz + 8.15, Math.PI);
    const term = new THREE.Vector3(cx - 8, FY + 0.9, cz + 8.9);
    prop('laptop', laptopT, term.x, FY + 0.76, term.z - 0.1, Math.PI, { collide: false });
    interactables.push({ type: 'terminal', id: 'server', pos: term, enabled: false, label: '자료 내려받기' });
    // 개방형 사무실: 책상 묶음 + 칸막이 + 복합기 + 화이트보드
    for (const dx of [-3, 0.5, 4]) for (const dz of [3.6, 6.6]) {
      fp('desk', deskT, cx + dx, cz + dz, dz < 5 ? 0 : Math.PI); fp('chair', chairT, cx + dx, cz + dz + (dz < 5 ? -0.75 : 0.75), dz < 5 ? Math.PI : 0);
      fp('partition', partitionT, cx + dx, cz + dz + (dz < 5 ? 0.43 : -0.43), 0);
    }
    for (const dx of [-5, -4.1]) fp('cabinet', cabinetT, cx + dx, z1 - 0.55, Math.PI);
    fp('printer', printerT, cx + 8.4, z1 - 0.6, Math.PI);
    wallItem('wb', whiteboardT, cx - 6 + 0.07, cz + 5, Math.PI / 2);
    fp('plant', plantT, cx - 5.4, ZN + 0.6, 0.4);
    // 창고: 선반
    for (const dz of [3.3, 6.8]) fp('shelf', shelfT, x1 - 1, cz + dz, Math.PI / 2);
    fp('shelf', shelfT, x1 - 4, z1 - 0.6, Math.PI);
    // 복도 보급 상자
    ammo(cx - 5, FY, cz + 1.05, 0);
  }

  // ───────────── 사무실 재질 · 가구 템플릿 ─────────────
  function cvTex(w, h, draw, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // 바닥(비닐 타일) · 천장(텍스 + T바) · 서버실 이중 바닥: 1.2m 한 장에 0.6m 타일 4개
  function tileMat(kind) {
    const r = (() => { let s = 77; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
    const tex = cvTex(256, 256, (x) => {
      if (kind === 'floor') {
        for (let i = 0; i < 4; i++) { x.fillStyle = ['#b9b4aa', '#c4bfb4', '#bdb8ad', '#c7c2b8'][i]; x.fillRect((i % 2) * 128, (i >> 1) * 128, 128, 128); }
        for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '70,66,60' : '235,232,226'},${0.12 + r() * 0.25})`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
        x.fillStyle = '#8d8981'; for (const p of [0, 128]) { x.fillRect(p, 0, 2, 256); x.fillRect(0, p, 256, 2); }
      } else if (kind === 'ceil') {
        x.fillStyle = '#e2dfd8'; x.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(120,115,105,${0.1 + r() * 0.25})`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1); }
        x.fillStyle = '#b4b1aa'; for (const p of [0, 128]) { x.fillRect(p, 0, 4, 256); x.fillRect(0, p, 256, 4); }
      } else {
        x.fillStyle = '#9ea2a4'; x.fillRect(0, 0, 256, 256);
        for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
          if ((tx + ty) % 2 === 0) { x.fillStyle = '#4b4f52'; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) { x.beginPath(); x.arc(tx * 128 + 16 + a * 10.6, ty * 128 + 16 + b * 10.6, 2.6, 0, 7); x.fill(); } }
        }
        x.fillStyle = '#55595c'; for (const p of [0, 128]) { x.fillRect(p, 0, 3, 256); x.fillRect(0, p, 256, 3); }
      }
    });
    if (kind === 'ceil') return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.07 });
    return new THREE.MeshStandardMaterial({ map: tex, roughness: kind === 'floor' ? 0.45 : 0.6, metalness: kind === 'raised' ? 0.3 : 0 });
  }
  function deskT() {
    const g = new THREE.Group(), top = flat(0xcdbd9f, 0.55), under = flat(0x5a4a3a, 0.6), frame = flat(0x3d4144, 0.45, 0.6), ped = flat(0xa7abae, 0.45, 0.4), dark = flat(0x18191b, 0.4, 0.2), paper = flat(0xf2f0ea, 0.85);
    add(g, new THREE.BoxGeometry(1.5, 0.03, 0.75), top, 0, 0.735, 0);
    add(g, new THREE.BoxGeometry(1.46, 0.02, 0.71), under, 0, 0.71, 0);
    for (const s of [-1, 1]) {   // 옆 다리: 기둥 2개 + 바닥 받침 + 위 보
      for (const zz of [-0.3, 0.3]) add(g, new THREE.BoxGeometry(0.05, 0.69, 0.05), frame, s * 0.69, 0.345, zz);
      add(g, new THREE.BoxGeometry(0.07, 0.035, 0.72), frame, s * 0.69, 0.018, 0);
      add(g, new THREE.BoxGeometry(0.05, 0.05, 0.66), frame, s * 0.69, 0.675, 0);
    }
    add(g, new THREE.BoxGeometry(1.33, 0.34, 0.015), flat(0x5b6166, 0.6, 0.3), 0, 0.5, 0.33);
    add(g, new THREE.BoxGeometry(0.4, 0.6, 0.55), ped, 0.42, 0.31, -0.06);             // 서랍장
    for (const y of [0.52, 0.33, 0.14]) add(g, new THREE.BoxGeometry(0.12, 0.016, 0.02), dark, 0.42, y, -0.34);
    for (const y of [0.43, 0.235]) add(g, new THREE.BoxGeometry(0.38, 0.006, 0.006), dark, 0.42, y, -0.335);
    add(g, new THREE.BoxGeometry(0.22, 0.02, 0.16), dark, 0, 0.76, 0.16);                // 모니터
    add(g, new THREE.BoxGeometry(0.04, 0.22, 0.04), dark, 0, 0.87, 0.18);
    add(g, new THREE.BoxGeometry(0.56, 0.34, 0.03), dark, 0, 1.08, 0.17);
    add(g, new THREE.BoxGeometry(0.52, 0.3, 0.005), new THREE.MeshStandardMaterial({ color: 0x0a0d12, emissive: 0x1b2a3a, emissiveIntensity: 0.6, roughness: 0.2 }), 0, 1.08, 0.153);
    add(g, new THREE.BoxGeometry(0.44, 0.02, 0.14), dark, 0, 0.76, -0.12);               // 자판 · 마우스
    add(g, new THREE.BoxGeometry(0.06, 0.02, 0.1), dark, 0.33, 0.76, -0.12);
    add(g, new THREE.BoxGeometry(0.21, 0.012, 0.3), paper, -0.5, 0.756, -0.04, 0, 0.25, 0);   // 서류 · 컵
    add(g, new THREE.BoxGeometry(0.21, 0.012, 0.3), paper, -0.47, 0.768, -0.02, 0, 0.1, 0);
    add(g, new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), flat(0xe8e4da, 0.4), -0.6, 0.8, 0.2);
    g.userData.collider = [0.75, 0.39, 0.38]; return g;
  }
  function chairT() {
    const g = new THREE.Group(), fab = flat(0x2a2d31, 0.9), m = flat(0x3b3e42, 0.5, 0.5);
    add(g, new THREE.BoxGeometry(0.48, 0.07, 0.46), fab, 0, 0.47, 0);
    add(g, new THREE.BoxGeometry(0.46, 0.52, 0.06), fab, 0, 0.8, 0.22, -0.1);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.04, 0.03, 0.3), m, s * 0.24, 0.66, 0.02);   // 팔걸이
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.03, 0.16, 0.03), m, s * 0.24, 0.58, 0.02);
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), m, 0, 0.26, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(g, new THREE.BoxGeometry(0.3, 0.03, 0.04), m, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, 0, -a); add(g, new THREE.SphereGeometry(0.025, 6, 4), m, Math.cos(a) * 0.29, 0.025, Math.sin(a) * 0.29); }
    return g;
  }
  function cabinetT() {
    const g = new THREE.Group(), m = flat(0x7b8287, 0.45, 0.5), h = flat(0x2b2e30, 0.4, 0.6);
    add(g, new THREE.BoxGeometry(0.47, 1.32, 0.62), m, 0, 0.66, 0);
    for (let i = 0; i < 4; i++) { add(g, new THREE.BoxGeometry(0.43, 0.005, 0.01), h, 0, 0.33 * (i + 1) - 0.02, 0.312); add(g, new THREE.BoxGeometry(0.14, 0.025, 0.03), h, 0, 0.33 * i + 0.24, 0.32); }
    add(g, new THREE.BoxGeometry(0.1, 0.05, 0.006), flat(0xe8e4da, 0.6), 0, 0.33 * 3 + 0.12, 0.313);
    g.userData.collider = [0.24, 0.66, 0.31]; return g;
  }
  // 서버 랙: 테두리·옆판·위 덮개, 앞은 장비가 비치는 타공 문(LED 발광), 뒤는 케이블과 전원 막대
  function rackT() {
    const g = new THREE.Group(), side = flat(0x24272b, 0.5, 0.5), rail = flat(0x8c9196, 0.35, 0.8), base = flat(0x0d0e10, 0.6);
    add(g, new THREE.BoxGeometry(0.6, 2.0, 1.0), side, 0, 1.04, 0);
    add(g, new THREE.BoxGeometry(0.62, 0.05, 1.02), rail, 0, 2.06, 0);
    add(g, new THREE.BoxGeometry(0.58, 0.04, 0.98), base, 0, 0.02, 0);
    const r = (() => { let s = 9; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
    const front = document.createElement('canvas'); front.width = 128; front.height = 448; const f = front.getContext('2d');
    const glow = document.createElement('canvas'); glow.width = 128; glow.height = 448; const e = glow.getContext('2d');
    f.fillStyle = '#07080a'; f.fillRect(0, 0, 128, 448); e.fillStyle = '#000'; e.fillRect(0, 0, 128, 448);
    for (let y = 10; y < 438;) {
      const u = r() < 0.6 ? 1 : r() < 0.7 ? 2 : 4, hh = u * 9 - 1;
      if (r() < 0.12) { y += 9; continue; }   // 빈 칸
      f.fillStyle = ['#2a2e33', '#33383e', '#1f2226', '#3a3f45'][Math.floor(r() * 4)]; f.fillRect(10, y, 108, hh);
      if (u > 1) for (let i = 0; i < 8; i++) { f.fillStyle = '#16181b'; f.fillRect(14 + i * 13, y + 2, 11, hh - 4); }    // 디스크 칸
      for (let i = 0; i < (u > 1 ? 8 : 4); i++) {
        if (r() < 0.25) continue;
        const c = r() < 0.75 ? '#3cff7a' : r() < 0.7 ? '#ffb13c' : '#4fa3ff', lx = u > 1 ? 18 + i * 13 : 90 + i * 6, ly = y + hh - 4;
        f.fillStyle = c; f.fillRect(lx, ly, 3, 2); e.fillStyle = c; e.fillRect(lx - 1, ly - 1, 5, 4);
      }
      y += hh + 1;
    }
    f.fillStyle = 'rgba(0,0,0,.5)'; for (let y = 0; y < 448; y += 4) for (let x = (y / 4) % 2 * 2; x < 128; x += 4) f.fillRect(x, y, 2, 2);   // 타공 문
    f.strokeStyle = '#5a6066'; f.lineWidth = 6; f.strokeRect(3, 3, 122, 442);
    const T = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    add(g, new THREE.PlaneGeometry(0.56, 1.96), new THREE.MeshStandardMaterial({ map: T(front), emissive: 0xffffff, emissiveMap: T(glow), emissiveIntensity: 1.6, roughness: 0.4, metalness: 0.4 }), 0, 1.04, 0.503);
    add(g, new THREE.BoxGeometry(0.02, 0.3, 0.03), rail, 0.24, 1.1, 0.515);
    const back = document.createElement('canvas'); back.width = 128; back.height = 448; const b = back.getContext('2d');
    b.fillStyle = '#0b0c0e'; b.fillRect(0, 0, 128, 448);
    for (let i = 0; i < 26; i++) { b.strokeStyle = ['#2d5fb0', '#d9b02a', '#c43a2e', '#3a3d40', '#e8e8e8'][Math.floor(r() * 5)]; b.lineWidth = 2; const x0 = 20 + r() * 88; b.beginPath(); b.moveTo(x0, 448); b.bezierCurveTo(x0 + r() * 20 - 10, 300, 64 + r() * 20, 120, 40 + r() * 50, 10 + r() * 400); b.stroke(); }
    b.fillStyle = '#1c1e21'; b.fillRect(4, 10, 12, 428); b.fillStyle = '#ff5a3a'; for (let y = 30; y < 420; y += 24) b.fillRect(8, y, 4, 3);
    add(g, new THREE.PlaneGeometry(0.56, 1.96), new THREE.MeshStandardMaterial({ map: T(back), roughness: 0.7 }), 0, 1.04, -0.503, 0, Math.PI, 0);
    g.userData.collider = [0.3, 1.0, 0.5]; return g;
  }
  // 케이블 트레이 (랙 줄 위, 천장에 매닮): 길이 5.3m
  function trayT() {
    const g = new THREE.Group(), m = flat(0x9aa0a4, 0.4, 0.8), cab = flat(0x2d5fb0, 0.6), cab2 = flat(0xd9b02a, 0.6);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(5.3, 0.08, 0.02), m, 0, 0, s * 0.25);
    for (let x = -2.5; x <= 2.5; x += 0.3) add(g, new THREE.BoxGeometry(0.03, 0.015, 0.5), m, x, -0.035, 0);
    add(g, new THREE.BoxGeometry(5.2, 0.05, 0.16), cab, 0, -0.005, -0.08); add(g, new THREE.BoxGeometry(5.2, 0.04, 0.12), cab2, 0, -0.01, 0.1);
    for (const x of [-2.3, 0, 2.3]) for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.85, 4), m, x, 0.43, s * 0.25);
    return g;
  }
  function cracT() {
    const g = new THREE.Group(), body = flat(0xd8d6cf, 0.55, 0.1), dark = flat(0x2a2d30, 0.6);
    add(g, new THREE.BoxGeometry(1.8, 1.95, 0.8), body, 0, 0.975, 0);
    for (let i = 0; i < 12; i++) add(g, new THREE.BoxGeometry(1.5, 0.02, 0.01), dark, 0, 0.3 + i * 0.07, 0.405);
    add(g, new THREE.BoxGeometry(0.22, 0.14, 0.01), new THREE.MeshStandardMaterial({ color: 0x0a1a10, emissive: 0x3cff9a, emissiveIntensity: 0.8 }), 0.55, 1.6, 0.405);
    add(g, new THREE.BoxGeometry(1.82, 0.08, 0.82), flat(0x6a6e72, 0.5, 0.4), 0, 1.96, 0);
    g.userData.collider = [0.9, 0.98, 0.4]; return g;
  }
  function upsT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.6, 1.8, 0.8), flat(0x2b2e32, 0.5, 0.4), 0, 0.9, 0);
    add(g, new THREE.BoxGeometry(0.2, 0.1, 0.01), new THREE.MeshStandardMaterial({ color: 0x08121a, emissive: 0x4fb0ff, emissiveIntensity: 0.9 }), 0, 1.45, 0.405);
    for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(0.5, 0.01, 0.01), flat(0x141618, 0.6), 0, 0.3 + i * 0.12, 0.405);
    g.userData.collider = [0.3, 0.9, 0.4]; return g;
  }
  function tableT() {
    const g = new THREE.Group(), top = flat(0x6b5440, 0.5), leg = flat(0x3a3d40, 0.45, 0.6), dark = flat(0x18191b, 0.4, 0.2), paper = flat(0xf2f0ea, 0.85);
    add(g, new THREE.BoxGeometry(3.6, 0.05, 1.3), top, 0, 0.74, 0);
    for (const sx of [-1.55, 1.55]) for (const sz of [-0.5, 0.5]) add(g, new THREE.BoxGeometry(0.06, 0.72, 0.06), leg, sx, 0.36, sz);
    for (const sz of [-0.5, 0.5]) add(g, new THREE.BoxGeometry(3.1, 0.06, 0.04), leg, 0, 0.68, sz);
    add(g, new THREE.CylinderGeometry(0.14, 0.16, 0.05, 3), dark, 0, 0.79, 0);        // 회의용 전화
    for (const [x, z, r] of [[-1.1, 0.3, 0.2], [0.4, -0.35, -0.1], [1.2, 0.32, 0.3]]) add(g, new THREE.BoxGeometry(0.21, 0.01, 0.3), paper, x, 0.77, z, 0, r, 0);
    add(g, new THREE.BoxGeometry(0.34, 0.02, 0.24), dark, -0.3, 0.775, 0.3); add(g, new THREE.BoxGeometry(0.34, 0.22, 0.012), dark, -0.3, 0.88, 0.42, -0.2);
    g.userData.collider = [1.8, 0.38, 0.65]; return g;
  }
  // 안내 데스크: 나무 앞판 + 석재 윗단 + 숨은 조명 띠, 안쪽 업무대에 모니터·전화·서류
  function counterT() {
    const g = new THREE.Group(), wood = flat(0x6b4e36, 0.55), stone = flat(0x2f3133, 0.35, 0.1), white = flat(0xe2ded6, 0.6), dark = flat(0x18191b, 0.4, 0.2);
    add(g, new THREE.BoxGeometry(4.2, 1.06, 0.06), wood, 0, 0.62, -0.33);
    add(g, new THREE.BoxGeometry(4.16, 0.09, 0.06), dark, 0, 0.045, -0.28);
    add(g, new THREE.BoxGeometry(4.3, 0.05, 0.36), stone, 0, 1.17, -0.22);
    add(g, new THREE.BoxGeometry(4.1, 0.02, 0.012), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd9a0, emissiveIntensity: 1.6 }), 0, 1.13, -0.366, 0, 0, 0, false);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.06, 1.15, 0.75), wood, s * 2.1, 0.575, 0);
    add(g, new THREE.BoxGeometry(4.1, 0.04, 0.52), white, 0, 0.76, 0.1);
    for (const s of [-1, 1]) {
      add(g, new THREE.BoxGeometry(0.2, 0.02, 0.15), dark, s * 0.9, 0.79, 0.02); add(g, new THREE.BoxGeometry(0.04, 0.2, 0.04), dark, s * 0.9, 0.88, 0.02);
      add(g, new THREE.BoxGeometry(0.55, 0.33, 0.03), dark, s * 0.9, 1.05, 0.03);
      add(g, new THREE.PlaneGeometry(0.51, 0.29), new THREE.MeshStandardMaterial({ color: 0x0a0d12, emissive: 0x2a4a6a, emissiveIntensity: 0.8 }), s * 0.9, 1.05, 0.047, 0, 0, 0, false);
    }
    add(g, new THREE.BoxGeometry(0.2, 0.06, 0.18), dark, 0.2, 0.81, 0.15);
    add(g, new THREE.BoxGeometry(0.3, 0.012, 0.22), flat(0xf2f0ea, 0.85), -0.3, 0.786, 0.18, 0, 0.2, 0);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 48; const x = cv.getContext('2d');
    x.fillStyle = '#2a2d30'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#e8e2d2'; x.font = 'bold 24px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.fillText('안내  INFORMATION', 128, 33);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.PlaneGeometry(1.2, 0.22), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), 0, 0.82, -0.362, 0, Math.PI, 0, false);
    g.userData.collider = [2.1, 0.58, 0.37]; return g;
  }
  function sofaT() {
    const g = new THREE.Group(), fab = flat(0x3c4a57, 0.95), leg = flat(0x1c1d1f, 0.5, 0.5);
    add(g, new THREE.BoxGeometry(2.0, 0.3, 0.85), fab, 0, 0.27, 0);
    for (const s of [-0.48, 0.48]) add(g, new THREE.BoxGeometry(0.94, 0.12, 0.66), fab, s, 0.48, 0.07);   // 방석 2개
    add(g, new THREE.BoxGeometry(2.0, 0.45, 0.2), fab, 0, 0.62, -0.33);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.2, 0.3, 0.85), fab, s * 0.9, 0.55, 0);
    for (const sx of [-0.9, 0.9]) for (const sz of [-0.35, 0.35]) add(g, new THREE.BoxGeometry(0.05, 0.12, 0.05), leg, sx, 0.06, sz);
    g.userData.collider = [1.0, 0.42, 0.43]; return g;
  }
  function shelfT() {
    const g = new THREE.Group(), m = flat(0x5a6670, 0.5, 0.6), box = flat(0xa88a5c, 0.85), box2 = flat(0x8f7a58, 0.85);
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.22, 0.22]) add(g, new THREE.BoxGeometry(0.04, 2.2, 0.04), m, sx, 1.1, sz);
    for (const y of [0.1, 0.8, 1.5, 2.15]) add(g, new THREE.BoxGeometry(1.94, 0.03, 0.48), m, 0, y, 0);
    for (const y of [0.1, 0.8, 1.5]) for (let i = 0; i < 3; i++) if ((i + y * 10) % 4 > 0.5) add(g, new THREE.BoxGeometry(0.5, 0.4, 0.4), (i + y * 10) % 3 > 1 ? box2 : box, -0.6 + i * 0.6, y + 0.22, 0);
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
  // 화분: 흙 + 잎 뭉치 (낮은 다면체를 겹쳐서)
  function plantT() {
    const g = new THREE.Group(), pot = flat(0x3b3f43, 0.6, 0.2), leafA = flat(0x3e6b38, 0.75), leafB = flat(0x2f5a2c, 0.75), stem = flat(0x4a3b2a, 0.8);
    add(g, new THREE.CylinderGeometry(0.22, 0.17, 0.45, 16), pot, 0, 0.225, 0);
    add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), flat(0x2a2118, 0.95), 0, 0.44, 0);
    add(g, new THREE.CylinderGeometry(0.02, 0.025, 0.7, 6), stem, 0, 0.8, 0);
    const r = (() => { let s = 5; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, y = 0.75 + (i % 3) * 0.22 + r() * 0.1, d = 0.12 + r() * 0.12;
      const m = add(g, new THREE.IcosahedronGeometry(0.2 + r() * 0.06, 0), i % 2 ? leafA : leafB, Math.cos(a) * d, y, Math.sin(a) * d, r() * 3, r() * 3, 0);
      m.scale.set(1, 0.7, 1);
    }
    g.userData.collider = [0.22, 0.5, 0.22]; return g;
  }
  function planterT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.9, 0.6, 0.6), flat(0x6d6a65, 0.8), 0, 0.3, 0);
    add(g, new THREE.BoxGeometry(0.82, 0.02, 0.52), flat(0x2a2118, 0.95), 0, 0.59, 0);
    const lf = flat(0x355f31, 0.8);
    for (let i = 0; i < 5; i++) add(g, new THREE.IcosahedronGeometry(0.22, 0), lf, -0.3 + i * 0.15, 0.72 + (i % 2) * 0.08, (i % 2 ? 0.08 : -0.08), i, i * 2, 0);
    g.userData.collider = [0.45, 0.4, 0.3]; return g;
  }
  // 벽걸이 소품 (원점 = 벽면, 앞이 +z)
  function canvasPlane(w, h, cw, ch, draw, emissive = 0) {
    const t = cvTex(cw, ch, draw); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
    if (emissive) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = t; m.emissiveIntensity = emissive; }
    return [new THREE.PlaneGeometry(w, h), m];
  }
  function whiteboardT() {
    const g = new THREE.Group(), alu = flat(0xa9aeb2, 0.35, 0.8);
    add(g, new THREE.BoxGeometry(1.84, 1.14, 0.03), alu, 0, 1.55, 0.015);
    const [geo, m] = canvasPlane(1.76, 1.06, 352, 212, (x) => {
      x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 352, 212);
      x.strokeStyle = '#2350a8'; x.lineWidth = 2.5; x.font = 'bold 18px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; x.fillStyle = '#2350a8';
      x.fillText('선적 일정', 16, 28);
      for (let i = 0; i < 4; i++) { x.strokeRect(20 + i * 82, 60, 60, 34); x.beginPath(); x.moveTo(80 + i * 82, 77); x.lineTo(100 + i * 82, 77); x.stroke(); }
      x.strokeStyle = '#c0392b'; x.beginPath(); x.ellipse(214, 77, 40, 26, 0, 0, 7); x.stroke();
      x.strokeStyle = '#333'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(20, 130 + i * 15); x.lineTo(120 + Math.sin(i * 3) * 60 + 60, 130 + i * 15); x.stroke(); }
    });
    add(g, geo, m, 0, 1.55, 0.032, 0, 0, 0, false);
    add(g, new THREE.BoxGeometry(1.6, 0.03, 0.07), alu, 0, 0.97, 0.05);
    for (const [x, c] of [[-0.3, 0x2350a8], [-0.2, 0xc0392b], [-0.1, 0x222222]]) add(g, new THREE.CylinderGeometry(0.01, 0.01, 0.12, 6), flat(c, 0.5), x, 0.995, 0.05, 0, 0, Math.PI / 2);
    return g;
  }
  function tvT(kind) {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(1.6, 0.94, 0.06), flat(0x101113, 0.35, 0.3), 0, 1.75, 0.04);
    const [geo, m] = canvasPlane(1.52, 0.86, 304, 172, (x) => {
      if (kind === 'map') {
        x.fillStyle = '#0b2135'; x.fillRect(0, 0, 304, 172); x.fillStyle = '#123a5a'; x.fillRect(0, 120, 304, 52);
        const cols = ['#d9541f', '#2d7bd0', '#3aa05a', '#c9a227', '#9aa3ab'];
        for (let i = 0; i < 40; i++) { x.fillStyle = cols[i % 5]; x.fillRect(30 + (i % 10) * 24, 40 + Math.floor(i / 10) * 16, 20, 10); }
        x.fillStyle = '#e8f0f7'; x.font = 'bold 14px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; x.fillText('제3부두 야적 현황', 10, 22);
        x.fillStyle = '#3ddc84'; x.fillRect(240, 10, 54, 16); x.fillStyle = '#0b2135'; x.fillText('정상', 250, 23);
      } else {
        for (let i = 0; i < 4; i++) { const gx = (i % 2) * 152, gy = Math.floor(i / 2) * 86, gr = x.createLinearGradient(gx, gy, gx, gy + 86);
          gr.addColorStop(0, '#2a3036'); gr.addColorStop(1, '#0e1114'); x.fillStyle = gr; x.fillRect(gx + 2, gy + 2, 148, 82);
          x.fillStyle = '#596068'; x.fillRect(gx + 20 + i * 12, gy + 40, 60, 30); x.fillStyle = '#e8f0f7'; x.font = '10px monospace'; x.fillText('CAM 0' + (i + 1), gx + 8, gy + 14); }
      }
    }, 0.9);
    add(g, geo, m, 0, 1.75, 0.072, 0, 0, 0, false);
    return g;
  }
  function noticeT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(1.2, 0.8, 0.03), flat(0x9a7246, 0.9), 0, 1.5, 0.015);
    add(g, new THREE.BoxGeometry(1.26, 0.86, 0.02), flat(0x5a4a3a, 0.7), 0, 1.5, 0.005);
    const papers = [[-0.38, 1.66, 0xf2f0ea], [-0.05, 1.62, 0xf6e7a2], [0.3, 1.68, 0xf2f0ea], [-0.3, 1.3, 0xd8e8f4], [0.1, 1.32, 0xf2f0ea], [0.38, 1.3, 0xf6c8c8]];
    for (const [x, y, c] of papers) add(g, new THREE.BoxGeometry(0.24, 0.3, 0.004), flat(c, 0.85), x, y, 0.033, 0, 0, (x * 7 % 1) * 0.1 - 0.05);
    return g;
  }
  function logoT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(2.6, 0.78, 0.05), flat(0x1d3f6e, 0.4, 0.3), 0, 2.15, 0.025);
    const [geo, m] = canvasPlane(2.5, 0.68, 500, 136, (x) => {
      x.fillStyle = '#1d3f6e'; x.fillRect(0, 0, 500, 136); x.fillStyle = '#f0b429'; x.fillRect(24, 30, 10, 76);
      x.fillStyle = '#f1efe9'; x.font = 'bold 44px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; x.fillText('항만운영사무소', 52, 72);
      x.font = '20px system-ui, sans-serif'; x.fillStyle = '#a9c0dc'; x.fillText('PORT OPERATIONS · 제3부두', 54, 104);
    }, 0.35);
    add(g, geo, m, 0, 2.15, 0.052, 0, 0, 0, false);
    return g;
  }
  function extinguisherT() {
    const g = new THREE.Group(), red = flat(0xc0261c, 0.35, 0.2), blk = flat(0x18191b, 0.5);
    add(g, new THREE.CylinderGeometry(0.08, 0.08, 0.45, 14), red, 0, 0.5, 0.11);
    add(g, new THREE.SphereGeometry(0.08, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 0.725, 0.11);
    add(g, new THREE.BoxGeometry(0.05, 0.08, 0.05), blk, 0, 0.8, 0.11); add(g, new THREE.BoxGeometry(0.14, 0.02, 0.03), blk, 0.04, 0.84, 0.11);
    add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), blk, 0.08, 0.62, 0.11, 0, 0, 0.2);
    add(g, new THREE.BoxGeometry(0.12, 0.08, 0.1), flat(0x55595c, 0.5, 0.5), 0, 0.62, 0.05);
    const [geo, m] = canvasPlane(0.26, 0.26, 64, 64, (x) => { x.fillStyle = '#c0261c'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText('소화기', 32, 52); x.fillRect(26, 8, 12, 26); }, 0.25);
    add(g, geo, m, 0, 1.15, 0.005, 0, 0, 0, false);
    return g;
  }
  function exitT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.42, 0.16, 0.06), flat(0xe8e8e2, 0.5), 0, 2.48, 0.03);
    const [geo, m] = canvasPlane(0.38, 0.13, 152, 52, (x) => { x.fillStyle = '#119a4a'; x.fillRect(0, 0, 152, 52); x.fillStyle = '#fff'; x.font = 'bold 22px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; x.fillText('비상구', 46, 34); x.fillRect(12, 12, 10, 28); x.fillRect(26, 22, 12, 6); }, 1.6);
    add(g, geo, m, 0, 2.48, 0.062, 0, 0, 0, false);
    return g;
  }
  function coolerT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.32, 0.95, 0.32), flat(0xe6e4de, 0.5), 0, 0.475, 0);
    add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.4, 16), new THREE.MeshStandardMaterial({ color: 0x8fbad8, roughness: 0.1, transparent: true, opacity: 0.7 }), 0, 1.15, 0);
    for (const [x, c] of [[-0.06, 0x2f6fd0], [0.06, 0xc0392b]]) add(g, new THREE.BoxGeometry(0.03, 0.04, 0.04), flat(c, 0.4), x, 0.72, 0.17);
    g.userData.collider = [0.16, 0.6, 0.16]; return g;
  }
  function printerT() {
    const g = new THREE.Group(), body = flat(0xd9d7d0, 0.5), dark = flat(0x3a3d40, 0.5);
    add(g, new THREE.BoxGeometry(0.62, 0.55, 0.55), dark, 0, 0.275, 0);
    add(g, new THREE.BoxGeometry(0.6, 0.45, 0.52), body, 0, 0.775, 0);
    add(g, new THREE.BoxGeometry(0.5, 0.04, 0.3), body, 0, 1.02, -0.05);
    add(g, new THREE.BoxGeometry(0.2, 0.08, 0.01), new THREE.MeshStandardMaterial({ color: 0x08121a, emissive: 0x4fb0ff, emissiveIntensity: 0.8 }), 0.15, 0.95, 0.265);
    add(g, new THREE.BoxGeometry(0.21, 0.01, 0.29), flat(0xf2f0ea, 0.85), 0, 0.85, 0.28);
    g.userData.collider = [0.31, 0.52, 0.28]; return g;
  }
  function partitionT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(1.5, 1.22, 0.05), flat(0x55606b, 0.95), 0, 0.61, 0);
    add(g, new THREE.BoxGeometry(1.52, 0.03, 0.07), flat(0xa9aeb2, 0.35, 0.8), 0, 1.235, 0);
    g.userData.collider = [0.75, 0.62, 0.04]; return g;
  }
}
