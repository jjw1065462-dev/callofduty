// 차량 · 항공기의 실사 모델 (assets/props/cars · mil): 절차 생성 모델과 같은 부품 묶음을 돌려줌
//   바퀴 · 핸들 · 포탑 · 포 · 궤도 · 회전날개는 따로 떼어 구워 둔 조각이라 예전처럼 움직임
//   SKIN.part 가 비어 있으면(못 받음) 부르는 쪽이 절차 생성 모델을 그대로 씀
import * as THREE from 'three';

export const SKIN = { part: null, ready: false, fac: false };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lampMat = () => new THREE.MeshStandardMaterial({ color: 0xfff4d0, roughness: 0.2, metalness: 0.1, emissive: 0xffe6a0, emissiveIntensity: 0.7 });
const tailMat = () => new THREE.MeshStandardMaterial({ color: 0x5a0a06, roughness: 0.3, metalness: 0.1, emissive: 0xc01a10, emissiveIntensity: 0.6 });
const add = (p, geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const obj = (p, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); p.add(o); return o; };

// 군용 지프 (앞 +z, 운전석 = +x 쪽)
const SAND = new THREE.Color(1.25, 1.12, 0.86), WHITE = new THREE.Color(1, 1, 1);
export function jeepSkin(kind, { glow, hmgMount }) {
  const { part } = SKIN, c = kind === 'tav' ? SAND : WHITE;
  const g = new THREE.Group(); g.name = kind;
  const body = grp(g), lampM = lampMat(), tailM = tailMat();
  part(body, 'mil/jeep', 0, 0, 0, 0, 1, c);
  // 핸들: 기운 축을 z 로 세워 두고 그 축으로 돌림
  const steer = grp(body, 0.339, 1.337, 0.013); steer.rotation.x = -2.304; part(steer, 'mil/jeepSteer', 0, 0, 0, 0, 1, c).rotation.x = 2.304;
  const glows = { head: [], tail: [], bar: [] };
  for (const s of [-1, 1]) {
    add(body, new THREE.CircleGeometry(0.07, 16), lampM, s * 0.45, 1.02, 1.79); add(body, new THREE.BoxGeometry(0.1, 0.07, 0.03), tailM, s * 0.62, 0.78, -1.79);
    const h = glow(0xfff0c8, 0.9); h.position.set(s * 0.45, 1.02, 1.88); body.add(h); glows.head.push(h);
    const t = glow(0xff2a18, 0.5); t.position.set(s * 0.62, 0.78, -1.86); body.add(t); glows.tail.push(t);
  }
  const wheels = [], FZ = 1.449, RZ = -1.164, TX = 0.71, R = 0.432;
  for (const [x, z, front] of [[-TX, FZ, 1], [TX, FZ, 1], [-TX, RZ, 0], [TX, RZ, 0]]) {
    const W = grp(g, x, R, z), spin = grp(W); part(spin, 'mil/jeepWheel', 0, 0, 0, x < 0 ? Math.PI : 0, 1, c);
    wheels.push({ g: W, spin, x, z, front: !!front, arm: new THREE.Group(), r: R });
  }
  const gun = kind === 'tav' ? hmgMount(g, 0, -1.0) : null;
  return { g, body, wheels, steer, gun, tailM, lampM, glows, exhaust: obj(body, -0.5, 0.42, -1.95), dust: [V(-TX, 0.1, RZ - 0.4), V(TX, 0.1, RZ - 0.4)] };
}
// 경량 오토바이 (앞 = +z): 앞 포크 · 핸들 · 앞바퀴는 기운 조향축을 따라 같이 돎 (fork)
export const BIKE_SEAT = [0, 1.56, -0.2];   // 탄 사람 눈 위치
export function bikeSkin({ glow }) {
  const { part } = SKIN, g = new THREE.Group(); g.name = 'bike';
  const body = grp(g), lampM = lampMat(), tailM = tailMat(), HY = 1.0, HZ = 0.37, TILT = -0.471;
  part(body, 'strat/bike');
  const head = grp(body, 0, HY, HZ); head.rotation.x = TILT; const fork = grp(head), fr = grp(fork); fr.rotation.x = -TILT;   // fr: 다시 차체 좌표로 세운 자리
  part(fr, 'strat/bikeFront', 0, -HY, -HZ);
  const fw = grp(fr, 0, 0.3754 - HY, 0.7385 - HZ), rw = grp(g, 0, 0.323, -0.6443); part(fw, 'strat/bikeWheelF'); part(rw, 'strat/bikeWheelR');
  add(fr, new THREE.PlaneGeometry(0.128, 0.1), lampM, 0, 1.055 - HY, 0.513 - HZ); add(body, new THREE.BoxGeometry(0.08, 0.05, 0.03), tailM, 0, 0.8, -0.93);
  const h = glow(0xfff0c8, 0.42); h.position.set(0, 1.055 - HY, 0.58 - HZ); fr.add(h); const t = glow(0xff2a18, 0.35); t.position.set(0, 0.8, -0.99); body.add(t);
  return { g, body, fork, wheels: [{ spin: fw, r: 0.334 }, { spin: rw, r: 0.32 }], gun: null, tailM, lampM, glows: { head: [h], tail: [t], bar: [] }, exhaust: obj(body, -0.14, 0.55, -0.85), dust: [V(0, 0.1, -0.85)] };
}
// 중기관총 회전부에 얹는 총 (피치 축 기준)
export function hmgSkin(pitch) { SKIN.part(pitch, 'mil/m2', 0, -0.17, 0.42); return 1.24; }

// 자리 (눈 위치): 지프는 운전석이 +x 쪽
export const JEEP_SEATS = {
  lav: [[0.34, 1.52, -0.2], [-0.34, 1.52, -0.2], [0.33, 1.62, -0.98], [-0.33, 1.62, -0.98]],
  tav: [[0.34, 1.52, -0.2], [-0.34, 1.52, -0.2], [-0.42, 1.62, -0.72], [0, 2.1, -1.62]],
};

// 전차: 차체 · 도로 바퀴 7쌍 · 구동륜 · 궤도 위/아래 줄 · 포탑 · 포
const OLIVE = new THREE.Color(0.66, 0.72, 0.5);
export function tankSkin({ glow, tint = OLIVE }) {
  const { part } = SKIN, g = new THREE.Group(); g.name = 'ltank';
  const DZ = 0.72, DY = 0.08, body = grp(g), lampM = lampMat(), tailM = tailMat();
  part(body, 'mil/hull', 0, DY, DZ, 0, 1, tint);
  const wheels = [], tracks = [];
  for (const s of [-1, 1]) {
    for (const z of [0.972, 0.312, -0.246, -0.782, -1.325, -1.864, -2.395]) { const W = grp(g, s * 1.054, 0.234 + DY, z + DZ); part(W, 'mil/tkWheel', 0, 0, 0, s < 0 ? Math.PI : 0, 1, tint); wheels.push({ spin: W, r: 0.234 }); }
    const S = grp(g, s * 1.058, 0.515 + DY, -3.009 + DZ); part(S, 'mil/tkSprk', 0, 0, 0, s < 0 ? Math.PI : 0, 1, tint); wheels.push({ spin: S, r: 0.28 });
  }
  for (const side of [0, 1]) { const top = grp(g), bot = grp(g); part(top, 'mil/trTop' + side, 0, DY, DZ); part(bot, 'mil/trBot' + side, 0, DY, DZ); tracks.push({ top, bot }); }
  const TY = 1.14, TZ = 0.2, turret = grp(g, 0, TY, TZ); part(turret, 'mil/turret', 0, DY - TY, DZ - TZ, 0, 1, tint);
  const GY = 1.34, GZ = 0.72, gun = grp(turret, 0, GY + DY - TY, GZ + DZ - TZ); part(gun, 'mil/gun', 0, -GY, -GZ, 0, 1, tint);
  const muzzle = obj(gun, 0, 0, 2.98), coax = obj(gun, -0.21, 0.13, 0.5);
  const glows = { head: [], tail: [], bar: [] };
  for (const s of [-1, 1]) {
    add(body, new THREE.BoxGeometry(0.16, 0.1, 0.06), lampM, s * 0.95, 1.06, 2.68); add(body, new THREE.BoxGeometry(0.12, 0.09, 0.04), tailM, s * 1.12, 1.12, -2.89);
    const h = glow(0xfff0c8, 1.0); h.position.set(s * 0.95, 1.08, 2.8); body.add(h); glows.head.push(h);
    const t = glow(0xff2a18, 0.5); t.position.set(s * 1.12, 1.12, -3.0); body.add(t); glows.tail.push(t);
  }
  return { g, body, wheels, turret, gun, muzzle, coax, tracks, pitch: 0.132, tailM, lampM, glows, exhaust: obj(body, 0.5, 1.0, -3.1), dust: [V(-1.05, 0.1, -2.7), V(1.05, 0.1, -2.7)] };
}

// 경량 공수 전차: 옛 경전차 차체 (보기륜 5쌍 · 앞 구동륜 · 뒤 유도륜 · 지지륜 3쌍) + 요즘 장비 (연막탄 발사기 · 측면 조준경 · 후미등)
const LT = 0.31;   // 차체 가운데 맞춤
export function lightTankSkin({ glow }) {
  const { part } = SKIN, g = new THREE.Group(); g.name = 'ltank'; const body = grp(g), lampM = lampMat(), tailM = tailMat(), dark = new THREE.MeshStandardMaterial({ color: 0x23261f, roughness: 0.7, metalness: 0.4 }), olive = new THREE.MeshStandardMaterial({ color: 0x4a5038, roughness: 0.8, metalness: 0.2 }), lens = new THREE.MeshStandardMaterial({ color: 0x10181c, roughness: 0.08, metalness: 0.6 });
  part(body, 'lt/hull', 0, 0, LT); part(body, 'lt/run', 0, 0, LT);
  const wheels = [], tracks = [], put = (id, s, x, y, z, r) => { const W = grp(g, s * x, y, z + LT); part(W, 'lt/' + id, 0, 0, 0, s < 0 ? Math.PI : 0); wheels.push({ spin: W, r }); };
  for (const s of [-1, 1]) {
    for (const z of [1.235, 0.477, -0.266, -1.009, -1.742]) put('wheel', s, 1.144, 0.427, z, 0.345);
    for (const z of [0.857, 0.077, -1.374]) put('roller', s, 1.164, 1.023, z, 0.155);
    put('spr', s, 1.244, 0.802, 1.931, 0.335); put('idl', s, 1.214, 0.791, -2.489, 0.295);
  }
  for (const side of [0, 1]) { const top = grp(g), bot = grp(g); part(top, 'lt/trTop' + side, 0, 0, LT); part(bot, 'lt/trBot' + side, 0, 0, LT); tracks.push({ top, bot }); }
  const TY = 1.64, turret = grp(g, 0, TY, LT); part(turret, 'lt/turret', 0, -TY, 0);
  const GY = 2.015, GZ = 0.86, gun = grp(turret, 0, GY - TY, GZ); part(gun, 'lt/gun', 0, -GY, -GZ);
  const muzzle = obj(gun, -0.011, -0.015, 2.08), coax = obj(gun, -0.29, -0.1, 0.4);
  for (const s of [-1, 1]) {   // 포탑 옆 연막탄 발사기 4연장
    const L = grp(turret, s * 0.86, 0.5, 0.52); L.rotation.set(-0.5, s * 0.75, 0); const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.14), olive); b.position.z = -0.08; L.add(b);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.2, 12), dark); t.rotation.x = Math.PI / 2; t.position.set((i - 1.5) * 0.1, 0.03, 0.03); t.castShadow = true; L.add(t); }
  }
  { const S = grp(turret, -0.42, 0.72, 0.28), b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.3), olive); b.position.y = 0.11; b.castShadow = true; S.add(b); add(S, new THREE.BoxGeometry(0.17, 0.12, 0.02), lens, 0, 0.13, 0.155); add(S, new THREE.BoxGeometry(0.27, 0.03, 0.36), dark, 0, 0.235, 0.02); }   // 열영상 조준경
  const glows = { head: [], tail: [], bar: [] };
  for (const s of [-1, 1]) {
    add(body, new THREE.BoxGeometry(0.12, 0.08, 0.04), tailM, s * 1.12, 1.2, -2.72);
    const h = glow(0xfff0c8, 1.0); h.position.set(s * 0.86, 1.36, 2.42); body.add(h); glows.head.push(h);
    const t = glow(0xff2a18, 0.5); t.position.set(s * 1.12, 1.2, -2.82); body.add(t); glows.tail.push(t);
  }
  return { g, body, wheels, turret, gun, muzzle, coax, tracks, pitch: 0.1514, tailM, lampM, glows, exhaust: obj(body, 0.5, 1.2, -2.85), dust: [V(-1.2, 0.1, -2.3), V(1.2, 0.1, -2.3)] };
}

// ── 적 차량 (병사 작전): 부서지면 검게 타야 해서 차량마다 재질을 복사 ──
function own(m) {
  const by = new Map(), mats = new Set(); m.g.traverse(o => { if (!o.isMesh) return; if (o.material.map && !by.has(o.material)) { const c = o.material.clone(); c.onBeforeCompile = o.material.onBeforeCompile; by.set(o.material, c); } o.material = by.get(o.material) || o.material; mats.add(o.material); });
  m.mats = [...mats]; return m;
}
export function enemyTankSkin() {
  const t = tankSkin({ glow: () => new THREE.Object3D(), tint: new THREE.Color(0.98, 0.88, 0.62) }), g = new THREE.Group(); t.g.scale.setScalar(1.17); g.add(t.g);
  const barrel = new THREE.Group(); for (const c of [...t.gun.children]) barrel.add(c); t.gun.add(barrel);
  return own({ g, turret: t.turret, gun: t.gun, barrel, muzzle: t.muzzle, wheels: t.wheels.map(w => w.spin), wr: 0.27, ty: t.turret.position.y });
}
// 8륜 장갑차: 구운 모델은 앞이 -z 라 반 바퀴 돌려 끼움
export function apcSkin() {
  const { part } = SKIN, g = new THREE.Group(), U = 0.53, c = new THREE.Color(0.7, 0.72, 0.52), RUB = new THREE.Color(0.8, 0.8, 0.8), wheels = [];
  part(g, 'fac/apc', 0, U, 0, Math.PI, 1, c);
  for (const s of [-1, 1]) for (const z of [1.647, 0.436, -0.862, -2.069]) { const W = grp(g, s * 0.983, 0.52, z); part(W, 'mil/jeepWheel', 0, 0, 0, s < 0 ? Math.PI : 0, [1.35, 1.2, 1.2], RUB); wheels.push(W); }
  const turret = grp(g, 0.15, 2.07, -1.0); part(turret, 'fac/apcTurret', -0.15, U - 2.07, 1.0, Math.PI, 1, c);
  const gun = grp(turret, -0.004, 0.229, 0.3), barrel = grp(gun); part(barrel, 'fac/apcGun', -0.146, -1.769, 0.7, Math.PI, 1, c);
  const muzzle = obj(barrel, 0, 0, 2.18), lampM = lampMat();
  for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.16, 0.1, 0.05), lampM, s * 0.8, 1.62, 2.72);
  return own({ g, turret, gun, barrel, muzzle, wheels, wr: 0.52, ty: 2.07 });
}

// 승용차 · 화물차 · 밴 (색은 정점 색), 불탄 차 3종
export function installCars(kit, part, zone) {
  let nB = 0;
  const car = (color, { burnt = false } = {}) => {
    const g = new THREE.Group(), c = new THREE.Color(color), h = {}; c.getHSL(h);
    if (burnt) part(g, 'cars/wreck' + (1 + nB++ % 3), 0, -0.02, 0);
    else { const t = c.clone().lerp(WHITE, 0.05).multiplyScalar(1.5); part(g, h.s < 0.12 && h.l > 0.55 ? 'cars/van' : h.s < 0.12 && h.l > 0.2 ? 'cars/pickup' : 'cars/sedan', 0, 0, 0, 0, 1, h.s < 0.12 && h.l > 0.2 ? WHITE : t); }
    g.userData.collider = [0.91, 0.7, 2.2]; return g;
  };
  kit.vehicles.sedan = car; if (kit.vehiclesOld) kit.vehiclesOld.sedan = car;
  kit.port.forklift = (loaded = false) => {
    const g = new THREE.Group(); part(g, 'cars/forklift', 0, 0, 0.42);
    if (loaded) { const p = kit.port.cargoPallet(0.95); p.position.set(0, 0.12, 1.72); p.rotation.y = Math.PI / 2; g.add(p); }
    g.userData.collider = [0.62, 1.2, 1.4]; return g;
  };
  kit.busSkin = (burnt, tint = 0xffffff) => {
    const g = new THREE.Group(), c = burnt ? new THREE.Color(0.17, 0.14, 0.12) : new THREE.Color(tint); part(g, 'cars/bus', 0, 0, 0, 0, 1, c);
    for (const z of [3.07, -2.35]) for (const s of [-1, 1]) part(g, 'cars/busWheel', s * 1.05, burnt ? 0.4 : 0.53, z, s < 0 ? Math.PI : 0, 1, burnt ? c : WHITE);
    g.userData.collider = [1.25, 1.45, 5.75]; return g;
  };
}
