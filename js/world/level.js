// 도시 교차로 맵 (사격장 테스트용) — 에셋 키트(건물 모듈, 소품, PBR 재질)로 조립
// 반복되는 모델은 Instancer 로 묶어서 그리기 호출을 줄임 (아이패드 대응)
import * as THREE from 'three';
import { Kit } from './kit.js';
import { R } from '../physics.js';
import { Instancer, mat4, mergedObject } from './instancer.js';

const BOUND = 47;           // 플레이 가능 범위 ±47m
const ROAD = 7;             // 도로 반폭
const CURB = 0.15;          // 인도 높이
const GROUND = 4, FH = 3.2; // 1층 높이(상점), 위층 높이

export function buildLevel(scene, physics, M, kit) {
  const k = new Kit(scene, physics, M);
  const L = kit.lib, P = kit.props, BK = kit.building;
  const inst = new Instancer(scene);
  const roadFoot = [];
  const interactables = [];
  const rand = (() => { let s = 4242; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  // 키트 재질을 Kit.box 형식({mat,u,v})으로: UV 가 미터 단위라 repeat 로 크기 조절
  const W = (name, rep, opts = {}) => ({ mat: L.get(name, { repeat: [rep, rep], ...opts }), u: 1, v: 1 });
  const WM = {
    asphalt: W('asphalt', 1 / 4), tiles: W('tiles', 1.25), curb: W('concrete', 0.6), roof: W('gravel', 1 / 3),
    concrete: W('concrete', 0.5), brick: W('brick', 0.8),
  };
  const flat = (c, r = 0.85, m = 0) => L.flat(c, r, m);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const boxT = (mat) => () => { const g = new THREE.Group(); const m = new THREE.Mesh(unitBox, mat); m.castShadow = true; g.add(m); return g; };
  const trimMat = flat(0xb3aea4, 0.9), plinthMat = flat(0x7c7973, 0.92), cornerMat = flat(0xa9a49a, 0.9);
  const interiorMat = new THREE.MeshBasicMaterial({ color: 0x0c0c0d });
  // 정적 소품 배치: 템플릿의 userData.collider 로 충돌 상자도 같이
  const prop = (key, make, x, y, z, rot = 0, { collide = true, map = null } = {}) => {
    const tpl = inst.add(key, make, mat4(x, y, z, rot));
    const c = tpl.userData.collider;
    if (collide && c) physics.addStaticBox(x, y + c[1], z, c[0], c[1], c[2], rot);
    if (map && c) k.footprints.push({ x, z, w: c[0] * 2, d: c[2] * 2, rot, c: map });
    return tpl;
  };

  // ───── 바닥, 도로, 인도 ─────
  k.box(0, -0.4, 0, 240, 0.4, 240, WM.asphalt, { shadow: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.box(sx * (ROAD + 35), 0, sz * (ROAD + 35), 70, CURB, 70, WM.tiles, { shadow: false, map: '#4a4f55' });
    k.box(sx * (ROAD + 0.15), 0, sz * (ROAD + 35), 0.3, CURB + 0.01, 70, WM.curb, { shadow: false, collide: false });
    k.box(sx * (ROAD + 35), 0, sz * (ROAD + 0.15), 70, CURB + 0.01, 0.3, WM.curb, { shadow: false, collide: false });
  }
  roadFoot.push({ x: 0, z: 0, w: ROAD * 2, d: 240 }, { x: 0, z: 0, w: 240, d: ROAD * 2 });

  // 차선 표시 (인스턴싱)
  const stripeGeo = new THREE.PlaneGeometry(1, 1); stripeGeo.rotateX(-Math.PI / 2);
  const lineMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const whites = [], yellows = [];
  for (let t = 12; t < 110; t += 6) for (const s of [-1, 1]) { yellows.push([0, s * t, 0.15, 3]); yellows.push([s * t, 0, 3, 0.15]); }
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 5; i++) { whites.push([i * 1.2, s * 9.5, 0.6, 3]); whites.push([s * 9.5, i * 1.2, 3, 0.6]); }
    whites.push([s * -3.5, s * 11.6, 7, 0.35]); whites.push([s * 11.6, s * 3.5, 0.35, 7]);
    for (let t = 12; t < 110; t += 1) whites.push([s * 6.6, t * Math.sign(s) + 0.5, 0.12, 1]);
  }
  const stripes = (arr, mat) => {
    const im = new THREE.InstancedMesh(stripeGeo, mat, arr.length); const m4 = new THREE.Matrix4();
    arr.forEach(([x, z, w, d], i) => { m4.makeScale(w, 1, d); m4.setPosition(x, 0.012, z); im.setMatrixAt(i, m4); });
    im.receiveShadow = true; scene.add(im);
  };
  stripes(whites, lineMat(0xdedbd2)); stripes(yellows, lineMat(0xd4a323));
  // 맨홀 + 깨진 보도 조각
  for (const [x, z, r] of [[3, 16, 0], [-2, -14, Math.PI], [16, 2, Math.PI / 2]]) prop('manhole', P.manholePatch, x, 0, z, r, { collide: false });

  // ───── 건물 (모듈 조립) ─────
  const swaps = {
    stained: null,
    brick: new Map([[L.get('stainedConcrete', { repeat: [0.5, 0.5] }), L.get('brick', { repeat: [0.8, 0.8] })]]),
    panel: new Map([[L.get('stainedConcrete', { repeat: [0.5, 0.5] }), L.get('concrete', { tint: 0xd2cbbf, repeat: [0.5, 0.5] })]]),
  };
  const mod = (name, style, make) => ['m:' + name + ':' + style, make, { swap: swaps[style] }];
  const parapetNoRoof = () => BK.parapet({ roof: false });
  const shopNoUpper = () => P.shopfront({ upper: false });
  // shops: [[면, 칸]] (상점은 칸 2개 차지), doors: [[면, 칸]], gaps: 파라펫 빈 칸 [[면, 칸]]
  function building(x0, x1, z0, z1, floors, style, { shops = [], doors = [], gaps = [], ground = true, roofProps = true } = {}) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const g0 = ground ? GROUND : FH, H = g0 + (floors - 1) * FH;
    physics.addStaticBox(cx, H / 2, cz, w / 2, H / 2, d / 2);
    k.footprints.push({ x: cx, z: cz, w, d, rot: 0, c: '#7d838a' });
    inst.add('interior', boxT(interiorMat), mat4(cx, H / 2, cz, 0, w - 0.7, H - 0.05, d - 0.7), { shadow: false });
    k.box(cx, H - 0.2, cz, w - 0.3, 0.2, d - 0.3, WM.roof, { collide: false, shadow: false });
    const sides = {
      N: { o: [x0, z1], dir: [1, 0], n: [0, 1], ry: 0, len: w },
      S: { o: [x0, z0], dir: [1, 0], n: [0, -1], ry: Math.PI, len: w },
      E: { o: [x1, z0], dir: [0, 1], n: [1, 0], ry: Math.PI / 2, len: d },
      W: { o: [x0, z0], dir: [0, 1], n: [-1, 0], ry: -Math.PI / 2, len: d },
    };
    const has = (list, s, i) => list.some(([a, b]) => a === s && b === i);
    for (const [sn, sd] of Object.entries(sides)) {
      const cells = Math.round(sd.len / 3);
      const at = (t, inset) => [sd.o[0] + sd.dir[0] * t - sd.n[0] * inset, sd.o[1] + sd.dir[1] * t - sd.n[1] * inset];
      for (let i = 0; i < cells; i++) {
        const [x, z] = at((i + 0.5) * 3, 0.15);
        // 1층
        if (ground) {
          if (has(shops, sn, i)) { const [sx, sz] = at((i + 1) * 3, 0.2); inst.add('shopfront', shopNoUpper, mat4(sx, 0, sz, sd.ry)); }
          else if (!has(shops, sn, i - 1)) {
            if (has(doors, sn, i)) {
              inst.add(...mod('wallDoor', style, BK.wallDoor).slice(0, 2), mat4(x, 0, z, sd.ry), mod('wallDoor', style)[2]);
              inst.add('plinth', boxT(plinthMat), mat4(x, FH + 0.4, z, sd.ry, 3, 0.8, 0.34));
            } else {
              inst.add('plinth', boxT(plinthMat), mat4(x, 0.4, z, sd.ry, 3, 0.8, 0.34));
              const [key, make, o] = mod(i % 2 ? 'wallPlain' : 'wallWindow', style, i % 2 ? BK.wallPlain : BK.wallWindow);
              inst.add(key, make, mat4(x, 0.8, z, sd.ry), o);
            }
          }
        }
        // 위층
        for (let f = ground ? 1 : 0; f < floors; f++) {
          const y = ground ? GROUND + (f - 1) * FH : f * FH, r = rand();
          let name;
          if (!ground) name = has(doors, sn, i) ? 'wallDoor' : (i % 3 === 1 ? 'wallOpening' : 'wallPanel');
          else if (style === 'panel') name = (i + f) % 2 ? 'wallPanel' : (r < 0.25 ? 'wallOpening' : 'wallWindow');
          else name = r < 0.18 ? 'wallOpening' : r < 0.28 ? 'wallPlain' : 'wallWindow';
          const [key, make, o] = mod(name, style, BK[name]);
          inst.add(key, make, mat4(x, y, z, sd.ry), o);
          if (ground && f < floors - 1 && name !== 'wallPlain' && rand() < 0.16) {
            const [bx, bz] = at((i + 0.5) * 3, -0.6); inst.add('balcony', BK.balcony, mat4(bx, y, bz, sd.ry));
          }
        }
        // 파라펫
        if (!has(gaps, sn, i)) inst.add('parapet', parapetNoRoof, mat4(x, H, z, sd.ry));
      }
      // 층 경계 띠
      const [mx, mz] = at(sd.len / 2, -0.02);
      for (let f = 1; f < floors; f++) {
        const y = ground ? GROUND + (f - 1) * FH : f * FH;
        inst.add('trim', boxT(trimMat), mat4(mx, y, mz, sd.ry, sd.len + 0.1, 0.16, 0.14));
      }
      // 파라펫 충돌 (빈 칸 제외)
      let run = null;
      const flush = (end) => { if (run === null) return; const t0 = run * 3, t1 = end * 3; const [px, pz] = at((t0 + t1) / 2, 0.15);
        const along = (t1 - t0) / 2; physics.addStaticBox(px, H + 0.45, pz, sd.dir[0] ? along : 0.15, 0.45, sd.dir[0] ? 0.15 : along); run = null; };
      for (let i = 0; i < cells; i++) { if (has(gaps, sn, i)) flush(i); else if (run === null) run = i; }
      flush(cells);
    }
    // 모서리 기둥 (모듈 이음새 가림)
    for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
      const ix = px === x0 ? 0.17 : -0.17, iz = pz === z0 ? 0.17 : -0.17;
      inst.add('corner', boxT(cornerMat), mat4(px + ix, (H + 0.98) / 2, pz + iz, 0, 0.42, H + 0.98, 0.42));
    }
    // 옥상 실외기 / 굴뚝
    if (roofProps) {
      const n = Math.max(1, Math.floor(w * d / 70));
      for (let i = 0; i < n; i++) {
        const ax = x0 + 2 + rand() * (w - 4), az = z0 + 2 + rand() * (d - 4), vent = rand() < 0.35;
        inst.add(vent ? 'vent' : 'ac', vent ? BK.vent : BK.acUnit, mat4(ax, H, az, Math.floor(rand() * 4) * Math.PI / 2));
        physics.addStaticBox(ax, H + 0.5, az, vent ? 0.35 : 0.5, 0.5, vent ? 0.35 : 0.3);
      }
    }
    return H;
  }

  // A 건물 (북동)
  building(15, 33, 15, 30, 4, 'stained', { shops: [['S', 1], ['S', 4], ['W', 2]], doors: [['E', 2], ['N', 3]] });
  // B 건물 (북서, 벽돌)
  building(-33, -15, 15, 33, 5, 'brick', { shops: [['E', 1], ['S', 2]], doors: [['E', 4], ['N', 2]] });
  // C 창고 (남서, 옥상 올라갈 수 있음) — 한 층(3.2m), 동쪽 벽에 계단
  const cTop = FH;
  building(-30, -15, -27, -15, 1, 'panel', { ground: false, doors: [['N', 2], ['S', 1]], gaps: [['E', 2]], roofProps: false });
  {
    const steps = 16, run = 0.28, sx = -14.25, zTop = -18, zBot = zTop + steps * run;
    inst.add('stairs', BK.stairs, mat4(sx, 0, (zTop + zBot) / 2, Math.PI / 2));
    for (let i = 0; i < steps; i++) { const h = (i + 1) * 0.2; physics.addStaticBox(sx, h / 2, zBot - (i + 0.5) * run, 0.7, h / 2, run / 2); }
    k.box(sx, 0, -19.5, 1.4, cTop, 3, WM.concrete, { map: '#666' }); // 계단참
    const g = k.group(-13.6, 0, 0);
    for (const z of [-18.05, -19.5, -20.95]) k.cyl(g, 0, cTop + 0.47, z, 0.02, 0.02, 0.95, { mat: flat(0x6d7377, 0.4, 0.8), u: 1, v: 1 }, 8);
    k.rod(g, [0, cTop + 0.95, -18], [0, cTop + 0.95, -21], 0.026, { mat: flat(0x6d7377, 0.4, 0.8), u: 1, v: 1 });
    k.freeze(g);
    physics.addStaticBox(-13.5, 2.2, -17.25, 0.05, 2.2, 3.9); // 난간
    k.footprints.push({ x: sx, z: (zBot + zTop) / 2 - 1, w: 1.4, d: 7, rot: 0, c: '#666' });
  }
  prop('sandbags:4:5', () => P.sandbags(4, 5), -27, cTop, -17, 0, { map: '#a8996f' });
  // D 건물 (남동)
  building(16, 34, -34, -16, 6, 'panel', { shops: [['N', 1], ['N', 4]], doors: [['W', 3]] });
  // 바깥 배경 건물 (플레이 범위 밖, 가벼운 상자)
  const bg = [[50, 72, 8, 40, 9, 'facadeBrick'], [50, 70, 44, 75, 7, 'facadeConcrete'], [8, 44, 50, 70, 8, 'facadeConcrete'],
    [-44, -8, 50, 68, 11, 'facadeBrick'], [-72, -50, 8, 48, 6, 'facadeConcrete'], [-72, -50, -48, -8, 10, 'facadeBrick'],
    [-44, -8, -70, -50, 7, 'facadeConcrete'], [8, 40, -72, -50, 12, 'facadeBrick'], [50, 72, -45, -8, 8, 'facadeConcrete'],
    [-75, -50, 50, 75, 9, 'facadeConcrete'], [-75, -50, -75, -50, 6, 'facadeBrick'], [50, 75, -75, -50, 10, 'facadeConcrete']];
  const facadeSets = { facadeBrick: [['red_brick_03', 1.1, 0xd8c8be], ['brick_wall_cream', 1.1, 0xffffff]], facadeConcrete: [['grey_plaster_02', 2, 0xe8e4dc], ['painted_plaster_wall', 2, 0xd8d2c6], ['concrete_wall_008', 2, 0xd0ccc4]] };
  let fi = 0;
  for (const [x0, x1, z0, z1, f, kind] of bg) {
    const opts = facadeSets[kind].filter(o => o[0] !== 'brick_wall_cream'), [set, tileM, tint] = opts[fi % opts.length];
    const fac = kit.lib.pbr ? { mat: kit.lib.pbr.facade(set, { tileM, tint, seed: ++fi }), u: 12, v: 6.4 } : kind;
    k.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, f * 3.2, z1 - z0, [fac, fac, WM.roof, WM.roof, fac, fac], { map: '#7d838a', collide: false });
  }
  // 안쪽 낮은 담장
  k.box(-24, 0, 40, 18, 2.4, 0.4, WM.brick, { map: '#5d6168' });
  k.box(24, 0, -40, 18, 2.4, 0.4, WM.brick, { map: '#5d6168' });

  // ───── 경계 (보이지 않는 벽 + 도로 끝 컨테이너) ─────
  const containerT = (tint) => () => {
    const g = new THREE.Group();
    k.part(g, 0, 1.3, 0, 6.06, 2.6, 2.44, { mat: L.get('corrugated', { tint, repeat: [0.45, 0.45] }), u: 1, v: 1 });
    k.part(g, 3.04, 1.3, 0, 0.04, 2.5, 2.3, { mat: flat(0x2d3135, 0.5, 0.7), u: 1, v: 1 });
    for (const y of [0.05, 2.55]) k.part(g, 0, y, 0, 6.1, 0.1, 2.48, { mat: flat(0x34383b, 0.6, 0.6), u: 1, v: 1 });
    g.userData.collider = [3.03, 1.3, 1.22]; return g;
  };
  const CT = { red: 0xb5574a, blue: 0x5a7fae, green: 0x6b8f6c, container: 0xc9964a };
  const container = (x, z, rot, color) => prop('container:' + color, containerT(CT[color]), x, 0, z, rot, { map: '#' + new THREE.Color(CT[color]).multiplyScalar(0.7).getHexString() });
  for (const s of [-1, 1]) {
    physics.addStaticBox(s * (BOUND + 0.5), 15, 0, 0.5, 15, 60);
    physics.addStaticBox(0, 15, s * (BOUND + 0.5), 60, 15, 0.5);
    container(s * 45.5, -3.2, Math.PI / 2, 'blue'); container(s * 45.5, 3.2, Math.PI / 2, 'red');
    container(-3.2, s * 45.5, 0, 'green'); container(3.2, s * 45.5, 0, 'container');
  }

  // ───── 엄폐물과 소품 ─────
  const jersey = (x, z, rot, hazard = false) => prop(hazard ? 'jerseyH' : 'jersey', hazard ? P.jerseyHazard : P.jersey, x, 0, z, rot, { map: '#8b8e92' });
  const sandbags = (x, y, z, len, h, rot) => { const rows = Math.max(2, Math.round(h / 0.15)); prop(`sandbags:${len}:${rows}`, () => P.sandbags(len, rows), x, y, z, rot, { map: '#a8996f' }); };
  const car = (x, y, z, rot, paint, burnt = false) => {
    const key = 'car:' + paint + (burnt ? ':b' : '');
    prop(key, () => kit.vehicles.sedan(k.M[paint].mat.color.getHex(), { burnt }), x, y, z, rot, { collide: false });
    k.footprints.push({ x, z, w: 1.82, d: 4.3, rot, c: burnt ? '#3a3c3e' : '#' + k.M[paint].mat.color.getHexString() });
    physics.addStaticBox(x, y + 0.62, z, 0.91, 0.42, 2.18, rot);
    physics.addStaticBox(x, y + 1.3, z, 0.8, 0.3, 1.1, rot);
  };
  // 스폰 앞 도로
  car(3.4, 0, 27, 0.25, 'carRed');
  jersey(-3, 21, 0); jersey(-1, 21, 0); jersey(-5.2, 20.6, 0.35, true);
  sandbags(4, 0, 14, 3.2, 1.0, 0);
  // 교차로
  car(-1.5, 0, -1, 0.7, 'carGrey', true);
  car(9.5, 0, -4.2, Math.PI / 2 + 0.1, 'carBlue');
  jersey(11, 3.5, Math.PI / 2, true); jersey(11, 5.5, Math.PI / 2);
  sandbags(-11.5, CURB, 10.5, 3.6, 1.0, Math.PI / 4);
  // 서쪽 도로
  car(-26, 0, 3.2, -0.15, 'carWhite');
  jersey(-18, -2, Math.PI / 2); jersey(-18, -4, Math.PI / 2, true);
  prop('water', P.waterBarrier, -18.2, 0, 1.2, Math.PI / 2 + 0.1, { map: '#d9541f' });
  // 동쪽 도로
  container(30, -2.5, 0.08, 'red');
  jersey(22, 4, Math.PI / 2 + 0.2);
  prop('crowd', P.crowdBarrier, 19, 0, -4.5, Math.PI / 2, { map: '#a7adb1' }); prop('crowd', P.crowdBarrier, 19.3, 0, -6.7, Math.PI / 2 - 0.15, { map: '#a7adb1' });
  // 남쪽 도로
  car(-3, 0, -24, Math.PI + 0.3, 'carGrey', true);
  sandbags(3, 0, -33, 4, 1.0, 0);
  jersey(-4.5, -36, 0, true); jersey(-2.5, -36, 0);
  prop('water', P.waterBarrier, 1.2, 0, -36.2, 0, { map: '#d9541f' }); prop('water', P.waterBarrier, 2.5, 0, -36.1, 0.05, { map: '#d9541f' });
  prop('chevron', P.chevron, -6.2, 0, -38, 0.2); prop('chevron', P.chevron, 6.2, 0, 36, Math.PI - 0.2);
  // 정적 상자, 쓰레기통 등
  const crate = (x, y, z, s, rot = 0) => prop('crate:' + s, () => P.crate(s), x, y, z, rot, { map: '#6b5a40' });
  crate(-9.5, CURB, 17, 1.1, 0.2); crate(-9.6, CURB + 1.1, 17.1, 0.9, 0.5); crate(-11, CURB, 16, 1.1, -0.1);
  crate(12, CURB, -12.5, 1.1); crate(13.3, CURB, -12.2, 1.1, 0.3);
  crate(-24, cTop, -24, 1, 0.2);
  prop('dumpster', P.dumpster, 13.5, CURB, 34, Math.PI / 2, { map: '#3d5e3a' }); prop('dumpster', P.dumpster, -9.6, CURB, -30, 0, { map: '#3d5e3a' });
  for (const [x, z] of [[9.5, 18], [-9.5, -18], [9.5, -24], [-9.5, 26]]) prop('streetLight', P.streetLight, x, CURB, z, x > 0 ? Math.PI : 0);
  for (const [x, z, r] of [[8.3, 8.3, -Math.PI / 4], [-8.3, 8.3, Math.PI / 4], [8.3, -8.3, -3 * Math.PI / 4], [-8.3, -8.3, 3 * Math.PI / 4]]) prop('trafficLight', P.trafficLight, x, CURB, z, r - Math.PI / 2);
  for (const [x, z] of [[-8.3, 30], [8.3, -30]]) prop('trafficSmall', P.trafficLightSmall, x, CURB, z, x > 0 ? Math.PI / 2 : -Math.PI / 2);
  prop('bench', P.bench, 11, CURB, 22, -Math.PI / 2); prop('bench', P.bench, -11, CURB, -11, Math.PI / 2);
  prop('stop', P.stopSign, 8.2, CURB, 12, Math.PI); prop('stop', P.stopSign, -8.2, CURB, -12, 0);
  prop('speed', P.speedSign, -8.2, CURB, 34, 0); prop('speed', P.speedSign, 8.2, CURB, -36, Math.PI);
  for (const [x, z] of [[12.6, 30.5], [-12.4, 21], [12.4, -20.5], [-12.6, -9.2], [10.2, 13.6]]) prop('trash', P.trashCan, x, CURB, z, rand() * 6, { map: '#2a4f86' });
  // 보도 경계 볼라드 (횡단보도 옆)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) {
    prop('bollard', P.bollard, sx * (ROAD + 0.55), CURB, sz * (ROAD + 1.4 + i * 1.3));
    prop('bollard', P.bollard, sx * (ROAD + 1.4 + i * 1.3), CURB, sz * (ROAD + 0.55));
  }

  // ───── 움직이는 소품 (총알, 수류탄에 반응) ─────
  const dyn = [];
  const dynTpl = {};
  const dynamic = (key, make, x, y, z, hy, colDesc, density, ry = 0) => {
    const tpl = dynTpl[key] ??= mergedObject(make());
    const outer = new THREE.Group(); const body = tpl.clone(); body.position.y = -hy; outer.add(body);
    outer.position.set(x, y + hy, z); outer.rotation.y = ry; scene.add(outer);
    dyn.push(physics.addDynamic(outer, colDesc, { density }));
  };
  for (const [x, z] of [[-1.5, 31], [0, 31.3], [1.5, 31], [6.2, -9], [6.2, -11], [-6, 11.5], [-20, -6], [-14, -6.2]])
    dynamic('cone', P.cone, x, 0, z, 0.355, R.ColliderDesc.cylinder(0.355, 0.16), 0.6, rand() * 6);
  for (const [x, z, kind] of [[-6, 24.5, 'blue'], [-5.4, 25.1, 'rust'], [12.5, -14, 'rust'], [-13, 4, 'blue'], [-13.6, 3.3, 'rust'], [5.5, -31, 'rust'], [25, 9.5, 'blue']])
    dynamic('barrel:' + kind, kind === 'blue' ? P.barrelBlue : P.barrelRust, x, x > 7 || x < -7 ? CURB : 0, z, 0.443, R.ColliderDesc.cylinder(0.443, 0.3), 0.8, rand() * 6);
  for (const [x, y, z] of [[-9.6, CURB + 2.0, 17.1], [12, CURB + 1.1, -12.5], [1.5, 0, 20.5], [-2.2, 0, 13]])
    dynamic('smallCrate', () => P.crate(0.55), x, y, z, 0.275, R.ColliderDesc.cuboid(0.275, 0.275, 0.275), 0.5, rand() * 6);

  // ───── 탄약 보급 상자 ─────
  for (const [x, y, z, rot] of [[-3.5, 0, 38.5, 0.2], [9.6, CURB, 9.8, -Math.PI / 4], [-20, cTop, -25.5, 0]]) {
    prop('ammo', P.ammoCrate, x, y, z, rot);
    k.footprints.push({ x, z, w: 1, d: 0.6, rot, c: '#e0b021' });
    interactables.push({ type: 'ammo', pos: new THREE.Vector3(x, y + 0.5, z) });
  }

  const drawCalls = inst.build();
  return {
    spawn: { x: 0, y: 0, z: 40, yaw: 0 }, instancedDrawCalls: drawCalls,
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

// 자동차 (에셋 시트에 없어서 기존 재질로 만든 템플릿, 인스턴싱됨)
