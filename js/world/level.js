// 항구 맵 (밤·비) — 정문·사무동·물류창고, 컨테이너 야적장, 크레인이 선 안벽 작업장. 에셋 키트(건물 모듈, 소품, PBR 재질)로 조립
// 반복되는 모델은 Instancer 로 묶어서 그리기 호출을 줄임 (아이패드 대응)
import * as THREE from 'three';
import { Kit } from './kit.js';
import { R } from '../physics.js';
import { Instancer, mat4, mergedObject } from './instancer.js';
import { add } from '../assets/geo.js';
import { makePortMaterials } from '../assets/portMaterials.js';
import { makeWet, litWindowMats, shopGlassMat } from './night.js';
import { QUAY_Z } from './harbor.js';
import { buildCampaignZones, CAMPAIGN } from './campaignMap.js';
import { buildShip, SHIP } from './ship.js';

const BOUND = 47;           // 플레이 가능 범위 ±47m
const ROAD = 7;             // 도로 반폭
const CURB = 0.15;          // 인도 높이
const GROUND = 4, FH = 3.2; // 1층 높이(상점), 위층 높이

// 해상 컨테이너 (40ft 의 절반, 6m) 틀: 색(tint)마다 템플릿 함수. 좀비 맵에서도 씀
// shareTex: 색마다 텍스처를 새로 굽지 않고 골판 텍스처 한 벌 + 재질 색으로 칠함 (좀비 맵 · 아이패드 GPU 메모리)
export function makeContainerT(k, L, PM, { shareTex = false, skin = null } = {}) {
  if (skin) return (tint) => skin(new THREE.Color(tint).offsetHSL(0, 0.14, 0.04));
  const flat = (c, r = 0.85, m = 0) => L.flat(c, r, m);
  const paint = (m) => { m.metalness = 0.2; m.roughness = 0.75; return m; };
  const shared = {};
  const body = (tint) => PM ? PM.container(tint) : !shareTex ? paint(L.get('corrugated', { tint, repeat: [0.45, 0.45] }))
    : shared[tint] ||= (() => { const m = paint(L.get('corrugated', { repeat: [0.45, 0.45] }).clone()); const c = new THREE.Color(tint).multiplyScalar(1.7); m.color.setRGB(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)); return m; })();
  return (tint) => () => {
  const g = new THREE.Group();
  k.part(g, 0, 1.295, 0, 6.06, 2.57, 2.44, { mat: body(tint), u: 1, v: 1 });
  const door = { mat: PM ? PM.paintedSteel(new THREE.Color(tint).multiplyScalar(0.8).getHex(), 0.4, 1.2) : flat(0x2d3135, 0.5, 0.7), u: 1, v: 1 };
  const hw = { mat: PM ? PM.rustySteel(0x9aa0a4, 0.45) : flat(0x9aa0a4, 0.4, 0.8), u: 1, v: 1 };
  const dk = { mat: flat(0x141516, 0.85, 0.2), u: 1, v: 1 };
  k.part(g, 3.035, 1.3, 0, 0.04, 2.5, 2.3, door);
  // 문 (면 x = 3.055): 두 짝, 가운데 고무 패킹, 짝마다 가로 골 5줄
  k.part(g, 3.059, 1.3, 0, 0.012, 2.46, 0.03, dk);
  for (const sz of [-1, 1]) for (let i = 0; i < 5; i++) k.part(g, 3.062, 0.36 + i * 0.47, sz * 0.58, 0.016, 0.09, 1.04, door);
  // 잠금봉 4개: 봉 + 위·아래 캠 걸쇠 + 중간 가이드 2개 + 손잡이(짝 가운데를 향해 눕힘) + 손잡이 고정쇠
  for (const zr of [-0.84, -0.36, 0.36, 0.84]) {
    k.cyl(g, 3.1, 1.31, zr, 0.021, 0.021, 2.36, hw, 8);
    for (const y of [0.14, 2.48]) k.part(g, 3.09, y, zr, 0.07, 0.075, 0.095, hw);
    for (const y of [0.62, 1.95]) k.part(g, 3.085, y, zr, 0.06, 0.045, 0.075, hw);
    const toC = Math.sign(zr) * 0.58 - zr, hy = Math.abs(zr) > 0.5 ? 1.0 : 1.12, L = 0.22;
    k.part(g, 3.145, hy, zr + Math.sign(toC) * L / 2, 0.03, 0.035, L, hw);
    k.part(g, 3.08, hy, zr + Math.sign(toC) * (L - 0.015), 0.05, 0.07, 0.04, hw);
  }
  // 경첩: 짝마다 바깥 가장자리에 4개 (몸통 판 + 세로 핀)
  for (const sz of [-1, 1]) for (const y of [0.38, 0.98, 1.62, 2.22]) {
    k.part(g, 3.078, y, sz * 1.1, 0.045, 0.1, 0.09, hw);
    k.cyl(g, 3.1, y, sz * 1.15, 0.016, 0.016, 0.13, hw, 6);
  }
  const post = { mat: PM ? PM.paintedSteel(new THREE.Color(tint).multiplyScalar(0.7).getHex(), 0.5, 1.2) : flat(0x34383b, 0.6, 0.6), u: 1, v: 1 };
  // 모서리 기둥: 틀(레일)보다 1cm 바깥·2cm 위로 → 면이 겹치지 않음 (지붕 깜빡임 방지)
  for (const x of [-2.975, 2.975]) for (const z of [-1.165, 1.165]) {
    k.part(g, x, 1.3125, z, 0.17, 2.615, 0.17, post);
    // 모서리 주물 (위·아래): 기둥보다 1.25cm씩 크고, 위 주물은 기둥보다 1cm 높음 → 면이 겹치지 않음. 바깥 두 면에 긴 구멍
    for (const [y, hh] of [[0.064, 0.118], [2.571, 0.118]]) {
      k.part(g, x, y, z, 0.195, hh, 0.195, post);
      k.part(g, x + Math.sign(x) * 0.1, y, z, 0.006, 0.05, 0.1, dk);
      k.part(g, x, y, z + Math.sign(z) * 0.1, 0.1, 0.05, 0.006, dk);
    }
  }
  const rail = { mat: flat(0x34383b, 0.6, 0.6), u: 1, v: 1 };
  k.part(g, 0, 0.05, 0, 6.1, 0.1, 2.48, rail);                                   // 바닥 틀
  // 지붕 틀: 테두리 레일만 (가운데는 몸체의 골판 지붕이 2cm 아래에 보임)
  for (const z of [-1.18, 1.18]) k.part(g, 0, 2.545, z, 6.1, 0.11, 0.12, rail);
  for (const x of [-2.99, 2.99]) k.part(g, x, 2.545, 0, 0.12, 0.11, 2.24, rail);
  g.userData.collider = [3.03, 1.3, 1.22]; return g;
};
}

export function buildLevel(scene, physics, M, kit, opts = {}) {
  const C = !!opts.campaign, SH = !C && !!opts.ship;   // SH: 임무 2 화물선 맵 (기본 항구 + 안벽에 붙은 올라갈 수 있는 화물선)   // 캠페인 맵: 이 항구를 가운데 두고 북쪽 시가지 · 서쪽 야적장/사무소 · 동쪽 안벽으로 넓힘
  const k = new Kit(scene, physics, M);
  const L = kit.lib, P = kit.props, BK = kit.building, Port = kit.port;
  const PM = L.pbr ? makePortMaterials(L.pbr) : null;
  const inst = new Instancer(scene, C ? 40 : 0);   // 캠페인 맵은 무거운 재질만 40m 칸마다 따로 합쳐서 화면 밖 칸은 안 그림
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
  const paint = (m) => { m.metalness = 0.2; m.roughness = 0.75; return m; }; // 페인트 칠한 강판 (금속성이 크면 밤에 새까맣게 보임)
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const boxT = (mat) => () => { const g = new THREE.Group(); const m = new THREE.Mesh(unitBox, mat); m.castShadow = true; g.add(m); return g; };
  const trimMat = flat(0xb3aea4, 0.9), plinthMat = flat(0x7c7973, 0.92), cornerMat = flat(0xa9a49a, 0.9);
  const interiorMat = new THREE.MeshBasicMaterial({ color: 0x0c0c0d });
  // 정적 소품 배치: 템플릿의 userData.collider 로 충돌 상자도 같이
  const prop = (key, make, x, y, z, rot = 0, { collide = true, map = null, into = inst } = {}) => {
    const tpl = into.add(key, make, mat4(x, y, z, rot));
    const c = tpl.userData.collider, list = tpl.userData.colliders;
    if (list) {   // 여러 조각 (반원 모래주머니 등): [x, 반높이, z, 반폭, 반높이, 반깊이, 회전] — 소품 기준 좌표
      const cs = Math.cos(rot), sn = Math.sin(rot);
      for (const [cx, cy, cz, hx, hy, hz, r] of list) {
        const wx = x + cx * cs + cz * sn, wz = z - cx * sn + cz * cs;
        if (collide) physics.addStaticBox(wx, y + cy, wz, hx, hy, hz, rot + r);
        if (map) k.footprints.push({ x: wx, z: wz, w: hx * 2, d: hz * 2, rot: rot + r, c: map });
      }
      return tpl;
    }
    if (collide && c) physics.addStaticBox(x, y + c[1], z, c[0], c[1], c[2], rot);
    if (map && c) k.footprints.push({ x, z, w: c[0] * 2, d: c[2] * 2, rot, c: map });
    return tpl;
  };

  // ───── 바닥: 부두 전체가 아스팔트(비에 젖음). 남쪽 끝은 안벽 → 바다. 사무동 앞만 보도 ─────
  if (C) k.box(0, -0.4, (150 + QUAY_Z) / 2, 330, 0.4, 150 - QUAY_Z, WM.asphalt, { shadow: false });
  else k.box(0, -0.4, (120 + QUAY_Z) / 2, 240, 0.4, 120 - QUAY_Z, WM.asphalt, { shadow: false });
  k.box(-35.5, 0, 36, 23, CURB, 22, WM.tiles, { shadow: false, map: '#4a4f55' });
  // 안벽 작업장 바닥: 콘크리트 포장 (아스팔트 위에 얇게)
  if (PM) {
    const AW = C ? 300 : 240, ap = new THREE.Mesh(new THREE.PlaneGeometry(AW, 21.5), makeWet(PM.apron(), { puddles: 0.9, dark: 0.6, rough: 0.5 }));
    ap.material.polygonOffset = true; ap.material.polygonOffsetFactor = -2; ap.material.polygonOffsetUnits = -2;
    ap.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v * 21.5 : v * AW; });
    ap.rotation.x = -Math.PI / 2; ap.position.set(0, 0.006, QUAY_Z + 10.75); ap.receiveShadow = true; scene.add(ap);
  }
  k.box(-24.14, 0, 36.15, 0.3, CURB + 0.01, 21.72, WM.curb, { shadow: false, collide: false });
  k.box(-35.5, 0, 25.14, 23.02, CURB + 0.01, 0.3, WM.curb, { shadow: false, collide: false });
  roadFoot.push({ x: 0, z: 16, w: 10, d: 62 }, { x: 0, z: 3.6, w: 94, d: 6 }, { x: 0, z: -25, w: 94, d: 22 });

  // 노면 표시 (인스턴싱): 진입로 양쪽 흰 선, 가운데 노란 점선, 야적장 통로 점선, 안벽 작업구역 노란 선
  const stripeGeo = new THREE.PlaneGeometry(1, 1); stripeGeo.rotateX(-Math.PI / 2);
  const lineMat = (c) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.75), roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const whites = [], yellows = [];
  for (const s of [-1, 1]) whites.push([s * 5, 16, 0.14, 60]);
  for (let t = -12; t < 44; t += 6) yellows.push([0, t, 0.15, 3]);
  for (let x = -45; x < 46; x += 4) if (Math.abs(x) > 6) whites.push([x, 3.6, 2, 0.12]);
  yellows.push([0, -15, 94, 0.22], [0, -15.5, 94, 0.22]);
  for (let x = -46; x < 47; x += 1.6) yellows.push([x, -15.25, 0.12, 0.5]);
  whites.push([0, 43, 10, 0.4]);
  // 컨테이너 자리 표시 (흰 사각형 테두리)
  const slots = [[24, 10.6, 26, 8.4], [-17.8, 11.6, 20, 8.4], [22, -5.8, 20, 13], [-17.2, -8.2, 14, 6]];
  for (const [x, z, w, d] of slots) whites.push([x, z - d / 2, w, 0.1], [x, z + d / 2, w, 0.1], [x - w / 2, z, 0.1, d], [x + w / 2, z, 0.1, d]);
  const stripes = (arr, mat) => {
    const im = new THREE.InstancedMesh(stripeGeo, mat, arr.length); const m4 = new THREE.Matrix4();
    arr.forEach(([x, z, w, d], i) => { m4.makeScale(w, 1, d); m4.setPosition(x, 0.012, z); im.setMatrixAt(i, m4); });
    im.receiveShadow = true; scene.add(im);
  };
  stripes(whites, lineMat(0xdedbd2)); stripes(yellows, lineMat(0xd4a323));
  for (const [x, z, r] of [[3, 16, 0], [-2, -8, Math.PI], [-16, 3, Math.PI / 2]]) prop('manhole', P.manholePatch, x, 0, z, r, { collide: false });

  // ───── 건물 (모듈 조립) ─────
  const swaps = {
    stained: null,
    brick: new Map([[L.get('stainedConcrete', { repeat: [0.5, 0.5] }), L.get('brick', { repeat: [0.8, 0.8] })]]),
    panel: new Map([[L.get('stainedConcrete', { repeat: [0.5, 0.5] }), L.get('concrete', { tint: 0xd2cbbf, repeat: [0.5, 0.5] })]]),
  };
  const mod = (name, style, make) => ['m:' + name + ':' + style, make, { swap: swaps[style] }];
  // 밤: 창문 일부에 불 (유리 재질만 바꾼 변형 모듈), 상점은 전부 불 켜진 진열창
  const winGlass = L.get('crackedGlass', { repeat: [0.7, 0.7] }), litMats = litWindowMats();
  const litRand = (() => { let s = 777; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const modLit = (name, style, make) => {
    if (name !== 'wallWindow' || litRand() > 0.3) return mod(name, style, make);
    const v = Math.floor(litRand() * litMats.length);
    return ['m:' + name + ':' + style + ':lit' + v, make, { swap: new Map([...(swaps[style] || []), [winGlass, litMats[v]]]) }];
  };
  const shopSwap = new Map([[L.get('crackedGlass', { repeat: [0.4, 0.4] }), shopGlassMat()]]);
  const signs = [];
  const parapetNoRoof = () => BK.parapet({ roof: false });
  const shopNoUpper = () => P.shopfront({ upper: false });
  const rand2 = (() => { let s = 9191; return () => (s = s * 16807 % 2147483647) / 2147483647; })(); // 장식 전용 (기존 배치 난수열 유지)
  // 선홈통: (x,z) = 관 중심, ry = 벽 바깥쪽을 향함. yTop 깔때기 ~ 바닥
  const drainpipe = (x, z, ry, yTop) => {
    const y0 = 0.14, y1 = yTop - 0.02;
    inst.add('drainPipe', BK.drainPipe, mat4(x, (y0 + y1) / 2, z, ry, 1, y1 - y0, 1), { shadow: true });
    inst.add('drainHead', BK.drainHead, mat4(x, yTop, z, ry));
    inst.add('drainShoe', BK.drainShoe, mat4(x, y0, z, ry));
    for (let y = 1.2; y < yTop - 0.6; y += 2.4) inst.add('drainClip', BK.drainClip, mat4(x, y, z, ry));
  };
  const railH = (h) => ['roofRail:' + h, BK.roofRail(h)];
  const wainscotMat = flat(0x5d6a62, 0.8, 0.1);
  // shops: [[면, 칸]] (상점은 칸 2개 차지), doors: [[면, 칸]], gaps: 파라펫 빈 칸 [[면, 칸]]
  function building(x0, x1, z0, z1, floors, style, { shops = [], doors = [], gaps = [], ground = true, roofProps = true, plainSides = [] } = {}) {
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
          if (has(shops, sn, i)) {
            const [sx, sz] = at((i + 1) * 3, 0.2); inst.add('shopfront:lit', shopNoUpper, mat4(sx, 0, sz, sd.ry), { swap: shopSwap });
            signs.push({ x: sx + sd.n[0] * 0.31, y: 3.45, z: sz + sd.n[1] * 0.31, ry: sd.ry, n: sd.n });
          }
          else if (!has(shops, sn, i - 1)) {
            if (has(doors, sn, i)) {
              inst.add(...mod('wallDoor', style, BK.wallDoor).slice(0, 2), mat4(x, 0, z, sd.ry), mod('wallDoor', style)[2]);
              inst.add('plinth', boxT(plinthMat), mat4(x, FH + 0.4, z, sd.ry, 3, 0.8, 0.34));
            } else {
              inst.add('plinth', boxT(plinthMat), mat4(x, 0.4, z, sd.ry, 3, 0.8, 0.34));
              const [key, make, o] = modLit(i % 2 ? 'wallPlain' : 'wallWindow', style, i % 2 ? BK.wallPlain : BK.wallWindow);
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
          const [key, make, o] = modLit(name, style, BK[name]);
          inst.add(key, make, mat4(x, y, z, sd.ry), o);
          let balc = false;
          if (ground && f < floors - 1 && name !== 'wallPlain' && rand() < 0.16) {
            const [bx, bz] = at((i + 0.5) * 3, -0.6); inst.add('balcony', BK.balcony, mat4(bx, y, bz, sd.ry)); balc = true;
          }
          // 창 아래 벽걸이 실외기
          if (ground && !balc && name === 'wallWindow' && rand2() < 0.3) {
            const [ax, az] = at((i + 0.5) * 3 + (rand2() < 0.5 ? -0.55 : 0.55), -0.24);
            inst.add('acWall', BK.acWall, mat4(ax, y + 0.12, az, sd.ry));
          }
        }
        // 출입문 차양 + 등
        if (has(doors, sn, i)) { const [cx2, cz2] = at((i + 0.5) * 3, 0); inst.add('canopy', BK.canopy, mat4(cx2, 0, cz2, sd.ry)); }
        // 패널 벽: 아래쪽 도장 띠 + 환기 루버/배전함
        if (style === 'panel' && !ground && !has(doors, sn, i)) {
          const [wx, wz] = at((i + 0.5) * 3, -0.016);
          inst.add('wainscot', boxT(wainscotMat), mat4(wx, 0.425, wz, sd.ry, 3.0, 0.85, 0.03));
          if (i % 3 === 0 && i > 0 && !plainSides.includes(sn)) { const [lx, lz] = at((i + 0.5) * 3, 0); inst.add('louver', BK.louver, mat4(lx, 0, lz, sd.ry)); }
        }
        // 파라펫 (+ 옥상 안전 난간)
        if (!has(gaps, sn, i)) {
          inst.add('parapet', parapetNoRoof, mat4(x, H, z, sd.ry));
          if (roofProps) { const [rx, rz] = at((i + 0.5) * 3, 0.15); inst.add(...railH(0.55), mat4(rx, H + 0.98, rz, sd.ry)); }
        }
      }
      // 층 경계 띠
      const [mx, mz] = at(sd.len / 2, -0.02);
      for (let f = 1; f < floors; f++) {
        const y = ground ? GROUND + (f - 1) * FH : f * FH;
        inst.add('trim', boxT(trimMat), mat4(mx, y, mz, sd.ry, sd.len + 0.1, 0.16, 0.14));
      }
      // 선홈통 (남/북 면 양 끝)
      if (sn === 'N' || sn === 'S') for (const t of [0.62, sd.len - 0.62]) {
        const [px, pz] = at(t, -0.16); drainpipe(px, pz, sd.ry, H + 0.42);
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
      inst.add('corner', boxT(cornerMat), mat4(px + ix, (H + 1.0) / 2, pz + iz, 0, 0.42, H + 1.0, 0.42)); // 파라펫 덮개(H+0.98)보다 2cm 위
    }
    // 옥상 실외기 / 굴뚝
    if (roofProps) {
      const tx = x0 + w * 0.3, tz = z0 + d * 0.68;
      inst.add('waterTank', BK.waterTank, mat4(tx, H, tz, Math.PI / 2));
      physics.addStaticBox(tx, H + 1.3, tz, 0.9, 1.3, 0.9);
      const n = Math.max(1, Math.floor(w * d / 70));
      for (let i = 0; i < n; i++) {
        const ax = x0 + 2 + rand() * (w - 4), az = z0 + 2 + rand() * (d - 4), vent = rand() < 0.35;
        if (Math.hypot(ax - tx, az - tz) < 2.0) continue;
        inst.add(vent ? 'vent' : 'ac', vent ? BK.vent : BK.acUnit, mat4(ax, H, az, Math.floor(rand() * 4) * Math.PI / 2));
        physics.addStaticBox(ax, H + 0.5, az, vent ? 0.35 : 0.5, 0.5, vent ? 0.35 : 0.3);
      }
    }
    return H;
  }

  // ═════ 항구 배치 ═════  북쪽: 정문·사무동·물류창고 / 가운데: 컨테이너 야적장 / 남쪽: 안벽 작업장(크레인)·화물선
  // 사무동 (북서, 벽돌 4층) — 1층에 식당·편의점
  building(-45, -27, 28, 46, 4, 'brick', { shops: [['E', 1], ['S', 2]], doors: [['E', 4], ['N', 2]] });
  // 하역 창고 (서쪽, 옥상 올라갈 수 있음) — 한 층(3.2m), 동쪽 벽에 계단
  const cTop = FH, CX = -14, CZ = 15;
  building(-30 + CX, -15 + CX, -27 + CZ, -15 + CZ, 1, 'panel', { ground: false, doors: [['N', 2], ['S', 1]], gaps: [['E', 2]], roofProps: false, plainSides: ['E'] });
  {
    const steps = 16, run = 0.28, sx = -14.25 + CX, zTop = -18 + CZ, zBot = zTop + steps * run;
    inst.add('stairs', BK.stairs, mat4(sx, 0, (zTop + zBot) / 2, Math.PI / 2));
    for (let i = 0; i < steps; i++) { const h = (i + 1) * 0.2; physics.addStaticBox(sx, h / 2, zBot - (i + 0.5) * run, 0.7, h / 2, run / 2); }
    // 층참: 통짜 콘크리트 덩어리 대신 슬래브 + 기둥 2개 + 보 (아래는 빈 공간)
    k.box(sx, cTop - 0.22, -19.5 + CZ, 1.4, 0.22, 3, WM.concrete, { map: '#666' });
    const rail = { mat: flat(0x6d7377, 0.4, 0.8), u: 1, v: 1 }, steel = { mat: flat(0x4b5256, 0.55, 0.5), u: 1, v: 1 };
    for (const z of [-18.25, -20.75]) k.box(sx + 0.48, 0, z + CZ, 0.26, cTop - 0.22, 0.26, WM.concrete);
    const g = k.group(-13.6 + CX, 0, 0);
    k.part(g, -0.12, cTop - 0.34, -19.5 + CZ, 0.16, 0.24, 2.6, steel);                         // 보
    k.part(g, -0.65, cTop - 0.11, -21.02 + CZ, 1.42, 0.24, 0.03, steel);                       // 슬래브 옆 테 (남)
    k.part(g, 0.066, cTop - 0.11, -19.5 + CZ, 0.03, 0.24, 3.07, steel);                        // 슬래브 옆 테 (동)
    for (const z of [-18.05, -19.5, -20.95]) k.cyl(g, 0, cTop + 0.47, z + CZ, 0.02, 0.02, 0.95, rail, 8);
    k.rod(g, [0, cTop + 0.95, -18 + CZ], [0, cTop + 0.95, -21 + CZ], 0.026, rail);
    k.rod(g, [0, cTop + 0.5, -18 + CZ], [0, cTop + 0.5, -21 + CZ], 0.014, rail);
    for (const x of [-0.65, -1.3]) k.cyl(g, x, cTop + 0.47, -20.95 + CZ, 0.02, 0.02, 0.95, rail, 8);   // 남쪽 끝 난간
    k.rod(g, [0, cTop + 0.95, -20.95 + CZ], [-1.32, cTop + 0.95, -20.95 + CZ], 0.026, rail);
    k.rod(g, [0, cTop + 0.5, -20.95 + CZ], [-1.32, cTop + 0.5, -20.95 + CZ], 0.014, rail);
    k.freeze(g);
    physics.addStaticBox(sx, cTop + 0.5, -21 + CZ, 0.7, 0.5, 0.05);
    physics.addStaticBox(-13.5 + CX, 2.2, -17.25 + CZ, 0.05, 2.2, 3.9);
    k.footprints.push({ x: sx, z: (zBot + zTop) / 2 - 1, w: 1.4, d: 7, rot: 0, c: '#666' });
  }
  prop('sandbags:4:5', () => P.sandbags(4, 5), -41, cTop, -2, 0, { map: '#a8996f' });

  // 물류 창고 (북동, 골함석 벽 · 셔터 · 높은 띠창)
  {
    const x0 = 18, x1 = 45, z0 = 26, z1 = 46, H = 9, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const wall = PM ? { mat: PM.sheetWall(0xaab4ba), u: 1, v: 1 } : W('corrugated', 0.45, { tint: 0x7d8b94 }), roofM = PM ? { mat: PM.sheetWall(0x6e767a), u: 1, v: 1 } : W('corrugated', 0.45, { tint: 0x5b6266 });
    k.box(cx, 0, cz, x1 - x0, 0.7, z1 - z0, WM.concrete, { collide: false });
    k.box(cx, 0.7, cz, x1 - x0, H - 0.7, z1 - z0, [wall, wall, roofM, roofM, wall, wall], { map: '#6f7a82' });
    k.box(cx, H, cz, x1 - x0 + 0.6, 0.35, z1 - z0 + 0.6, roofM, { collide: false });
    const g = new THREE.Group(), shutter = PM ? PM.shutter(0x8c979c) : paint(L.get('corrugated', { tint: 0x4a5256, repeat: [1.5, 1.5] })), post = flat(0xd8a51e, 0.55);
    const lit = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe0b0, emissiveIntensity: 1.4 });
    for (const x of [24, 33]) {   // 남쪽 셔터 2개
      add(g, new THREE.BoxGeometry(5.2, 5.6, 0.12), shutter, x, 2.8, z0 - 0.06);
      for (const dx of [-2.75, 2.75]) add(g, new THREE.BoxGeometry(0.3, 5.9, 0.3), post, x + dx, 2.95, z0 - 0.15);
      add(g, new THREE.BoxGeometry(5.84, 0.5, 0.45), flat(0x3a3f43, 0.5, 0.5), x, 5.85, z0 - 0.2); // 기둥 옆면보다 2cm 넓게
      add(g, new THREE.BoxGeometry(0.4, 0.25, 0.3), lit, x, 6.4, z0 - 0.3);
    }
    add(g, new THREE.BoxGeometry(0.12, 5.6, 5.2), shutter, x0 - 0.06, 2.8, 37);
    for (const dz of [-2.75, 2.75]) add(g, new THREE.BoxGeometry(0.3, 5.9, 0.3), post, x0 - 0.15, 2.95, 37 + dz);
    add(g, new THREE.BoxGeometry(x1 - x0 - 2, 0.7, 0.05), lit, cx, 7.6, z0 - 0.03);      // 높은 띠창 (불 켜짐)
    add(g, new THREE.BoxGeometry(0.05, 0.7, z1 - z0 - 2), lit, x0 - 0.03, 7.6, cz);
    // 창고 간판
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
    x.fillStyle = '#e9e6de'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#1d3f6e'; x.fillRect(0, 76, 512, 20);
    x.font = 'bold 50px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#1d3f6e'; x.fillText('PIER 3 WAREHOUSE', 256, 58, 490);
    const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.PlaneGeometry(8, 1.5), new THREE.MeshStandardMaterial({ map: st, roughness: 0.6 }), 28.5, 8.2 - 0.1, z0 - 0.08, 0, Math.PI);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(g); k.freeze(g);
  }

  // ───── 정문 (북쪽 진입로 끝) + 울타리 ─────
  const fence = (x0, z0, x1, z1, h = 2.6, collide = C) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const g = new THREE.Group(), post = flat(0x5d6265, 0.5, 0.7);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(len, h), L.get('chainLink', { repeat: [len / 2.2, h / 2] })); net.position.y = h / 2; g.add(net);
    for (let t = -len / 2; t <= len / 2 + 0.01; t += 3) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, h + 0.2, 8), post); p.position.set(t, (h + 0.2) / 2, 0); p.castShadow = true; g.add(p); }
    for (const y of [0.05, h - 0.02]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 6), post); r.rotation.z = Math.PI / 2; r.position.y = y; g.add(r); }
    for (const dy of [0.15, 0.3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, len, 4), post); w.rotation.z = Math.PI / 2; w.position.set(0, h + dy, -0.1); g.add(w); }
    g.position.set(cx, 0, cz); g.rotation.y = -ang; scene.add(g); k.freeze(g);
    k.footprints.push({ x: cx, z: cz, w: len, d: 0.25, rot: -ang, c: '#8a8f94' });
    if (collide) physics.addStaticBox(cx, h / 2 + 0.2, cz, len / 2, h / 2 + 0.2, 0.08, -ang);
  };
  fence(-27, 46.8, -6.5, 46.8); fence(6.5, 46.8, 18, 46.8);
  if (!C) { fence(-46.8, -35.6, -46.8, 25); fence(46.8, -35.6, 46.8, 26); }
  {
    const g = new THREE.Group();
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 8; const cx = cv.getContext('2d');
    for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#e8e4dc' : '#c3261e'; cx.fillRect(i * 16, 0, 16, 8); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.09, 0.09), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
    arm.position.set(-2.94, 2.39, 45.2); arm.rotation.z = 0.5; arm.castShadow = true; g.add(arm); // 열린 차단기
    const pb = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.05, 0.35), flat(0xd6b12a, 0.6)); pb.position.set(-5.4, 0.52, 45.2); g.add(pb);
    // 경비 초소 — 기단 · 알루미늄 새시 창 · 철문 · 처마 슬래브 · 홈통 · 간판 · CCTV
    const booth = L.get('concrete', { tint: 0xd8d2c4, repeat: [0.6, 0.6] });
    const BX = 8.3, BZ = 42.5, HB = 1.3;
    add(g, new THREE.BoxGeometry(2.84, 0.24, 2.84), flat(0x8d8a84, 0.92), BX, 0.12, BZ);
    add(g, new THREE.BoxGeometry(2.6, 2.46, 2.6), booth, BX, 1.47, BZ);
    add(g, new THREE.BoxGeometry(3.5, 0.22, 3.5), flat(0x4a4f52, 0.7, 0.2), BX, 2.81, BZ);           // 처마 슬래브
    add(g, new THREE.BoxGeometry(3.46, 0.02, 3.46), flat(0xcfcac0, 0.9), BX, 2.69, BZ);             // 처마 밑면
    add(g, new THREE.BoxGeometry(3.54, 0.05, 3.54), flat(0x6b7175, 0.45, 0.6), BX, 2.93, BZ);        // 물끊기 캡
    const win = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe3b0, emissiveIntensity: 1.6 });
    const alu = flat(0xc4c6c4, 0.4, 0.5), sillM = flat(0xb8b2a6, 0.85), doorM = flat(0x5f717a, 0.5, 0.4);
    const face = (ry, x, z) => { const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = ry; g.add(f); return f; };
    const window_ = (f, xc, w, y0, y1, shelf = false) => {
      const h = y1 - y0, yc = (y0 + y1) / 2;
      add(f, new THREE.BoxGeometry(w, h, 0.02), win, xc, yc, 0.01);
      for (const y of [y0 - 0.03, y1 + 0.03]) add(f, new THREE.BoxGeometry(w + 0.12, 0.06, 0.07), alu, xc, y, 0.025);
      for (const x of [xc - w / 2 - 0.03, xc + w / 2 + 0.03]) add(f, new THREE.BoxGeometry(0.06, h, 0.07), alu, x, yc, 0.025);
      add(f, new THREE.BoxGeometry(0.05, h, 0.06), alu, xc, yc, 0.04);                     // 미서기 창 겹침 문틀
      add(f, new THREE.BoxGeometry(w + 0.22, 0.05, 0.16), sillM, xc, y0 - 0.085, 0.07);
      if (shelf) {
        add(f, new THREE.BoxGeometry(w * 0.6, 0.04, 0.32), alu, xc, y0 - 0.14, 0.16);
        for (const x of [xc - w * 0.25, xc + w * 0.25]) add(f, new THREE.BoxGeometry(0.03, 0.18, 0.03), alu, x, y0 - 0.25, 0.2, 0.7, 0, 0);
      }
    };
    const fW = face(-Math.PI / 2, BX - HB, BZ), fS = face(Math.PI, BX, BZ - HB), fN = face(0, BX, BZ + HB), fE = face(Math.PI / 2, BX + HB, BZ);
    window_(fW, 0, 1.9, 1.0, 2.1, true); window_(fS, 0, 1.7, 1.0, 2.1); window_(fN, 0.35, 0.9, 1.2, 2.1);
    // 철문 (동쪽): 문틀 · 문짝 · 손잡이 · 작은 창 · 발판 · 출입등
    add(fE, new THREE.BoxGeometry(0.86, 2.06, 0.04), doorM, 0.2, 1.29, 0.02);
    for (const x of [0.2 - 0.46, 0.2 + 0.46]) add(fE, new THREE.BoxGeometry(0.06, 2.12, 0.07), alu, x, 1.3, 0.035);
    add(fE, new THREE.BoxGeometry(0.98, 0.06, 0.07), alu, 0.2, 2.35, 0.035);
    add(fE, new THREE.BoxGeometry(0.3, 0.45, 0.012), win, 0.2, 1.75, 0.045);
    add(fE, new THREE.BoxGeometry(0.8, 0.22, 0.012), flat(0x9aa0a2, 0.35, 0.8), 0.2, 0.4, 0.045);
    add(fE, new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), alu, 0.53, 1.05, 0.05, Math.PI / 2, 0, 0);
    add(fE, new THREE.BoxGeometry(0.14, 0.025, 0.025), alu, 0.47, 1.05, 0.075);
    add(fE, new THREE.BoxGeometry(1.2, 0.2, 0.46), flat(0x8d8a84, 0.92), 0.2, 0.1, 0.35);
    add(fE, new THREE.BoxGeometry(0.26, 0.08, 0.14), flat(0x2c3033, 0.5, 0.6), 0.2, 2.62, 0.25);
    add(fE, new THREE.BoxGeometry(0.22, 0.012, 0.1), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffe2b5, emissiveIntensity: 2.2 }), 0.2, 2.574, 0.25);
    // 간판 "경비실"
    {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 84; const c2 = cv.getContext('2d');
      c2.fillStyle = '#f1efe9'; c2.fillRect(0, 0, 256, 84); c2.strokeStyle = '#1d3f6e'; c2.lineWidth = 6; c2.strokeRect(3, 3, 250, 78);
      c2.font = 'bold 52px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'; c2.textAlign = 'center'; c2.fillStyle = '#1d3f6e'; c2.fillText('SECURITY', 128, 61, 236);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      add(fW, new THREE.BoxGeometry(0.92, 0.32, 0.03), alu, 0, 2.38, 0.015);
      add(fW, new THREE.PlaneGeometry(0.88, 0.29), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }), 0, 2.38, 0.032);
    }
    // 처마 홈통 + 선홈통 (남동 모서리)
    const gut = { mat: flat(0x8c9192, 0.5, 0.35), u: 1, v: 1 };
    k.rod(g, [BX - 1.75, 2.74, BZ - 1.8], [BX + 1.75, 2.74, BZ - 1.8], 0.055, gut);
    k.rod(g, [BX + 1.7, 2.74, BZ - 1.8], [BX + 1.7, 2.45, BZ - 1.45], 0.04, gut);
    k.rod(g, [BX + 1.7, 2.45, BZ - 1.45], [BX + 1.42, 2.3, BZ - 1.42], 0.04, gut);
    k.rod(g, [BX + 1.42, 2.3, BZ - 1.42], [BX + 1.42, 0.12, BZ - 1.42], 0.04, gut);
    // CCTV (북서 모서리, 정문 쪽을 봄)
    k.rod(g, [BX - 1.5, 2.95, BZ + 1.5], [BX - 1.5, 3.35, BZ + 1.5], 0.03, { mat: alu, u: 1, v: 1 });
    {
      const cam = new THREE.Group(); cam.position.set(BX - 1.5, 3.36, BZ + 1.5); cam.rotation.order = 'YXZ'; cam.rotation.set(0.3, -0.9, 0); g.add(cam);
      add(cam, new THREE.BoxGeometry(0.14, 0.13, 0.32), flat(0xe6e4de, 0.4, 0.1), 0, 0.02, 0.12);
      add(cam, new THREE.BoxGeometry(0.18, 0.02, 0.36), flat(0xe6e4de, 0.4, 0.1), 0, 0.095, 0.14);
      add(cam, new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12), flat(0x111214, 0.2, 0.4), 0, 0.02, 0.285, Math.PI / 2, 0, 0, false);
    }
    inst.add('ac', BK.acUnit, mat4(BX + 0.6, 0, BZ + HB + 0.36, 0));
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(g); k.freeze(g);
    physics.addStaticBox(8.3, 1.4, 42.5, 1.3, 1.4, 1.3);
    physics.addStaticBox(8.3, 2.82, 42.5, 1.75, 0.13, 1.75);
    k.footprints.push({ x: 8.3, z: 42.5, w: 2.6, d: 2.6, rot: 0, c: '#9a958a' });
  }
  // 바깥 배경 건물 (북쪽 시가지만. 동서 바깥은 harbor.js 의 컨테이너 야적장)
  const bg = [[50, 70, 44, 75, 7, 'facadeConcrete'], [8, 44, 50, 70, 8, 'facadeConcrete'], [-44, -8, 50, 68, 11, 'facadeBrick'], [-75, -50, 50, 75, 9, 'facadeConcrete'], [-8, 8, 58, 72, 6, 'facadeBrick']];
  const facadeSets = { facadeBrick: [['red_brick_03', 1.1, 0xd8c8be]], facadeConcrete: [['grey_plaster_02', 2, 0xe8e4dc], ['painted_plaster_wall', 2, 0xd8d2c6], ['concrete_wall_008', 2, 0xd0ccc4]] };
  let fi = 0;
  const facadeBlock = (x0, x1, z0, z1, f, kind, collide = false, shadow = true) => {
    const opts = facadeSets[kind], [set, tileM, tint] = opts[fi % opts.length];
    const fac = kit.lib.pbr ? { mat: kit.lib.pbr.facade(set, { tileM, tint, seed: C ? 1 + (++fi % 2) : ++fi, gate: C ? 0.3 : 0 }), u: 12, v: 6.4 } : kind;
    k.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, f * 3.2, z1 - z0, [fac, fac, WM.roof, WM.roof, fac, fac], { map: '#7d838a', collide: false, shadow });
    const h = f * 3.2;
    // 옥상 난간 · 물탱크, 남쪽 면 선홈통 (밋밋한 상자 실루엣 깨기)
    for (const [ox, oz, dx, dz, ry, len] of [[x0, z0 + 0.25, 1, 0, Math.PI, x1 - x0], [x0, z1 - 0.25, 1, 0, 0, x1 - x0], [x0 + 0.25, z0, 0, 1, -Math.PI / 2, z1 - z0], [x1 - 0.25, z0, 0, 1, Math.PI / 2, z1 - z0]]) {
      const cells = Math.max(1, Math.round(len / 3)), cl = len / cells;
      for (let i = 0; i < cells; i++) inst.add(...railH(1.1), mat4(ox + dx * (i + 0.5) * cl, h, oz + dz * (i + 0.5) * cl, ry, cl / 3, 1, 1));
    }
    inst.add('waterTank', BK.waterTank, mat4(x0 + (x1 - x0) * 0.72, h, z0 + Math.min(6, (z1 - z0) * 0.4), fi * 1.3));
    for (const x of [x0 + 0.8, x1 - 0.8]) drainpipe(x, z0 - 0.16, Math.PI, h - 0.5);
    if (collide) physics.addStaticBox((x0 + x1) / 2, h / 2, (z0 + z1) / 2, (x1 - x0) / 2, h / 2, (z1 - z0) / 2);
    return h;
  };
  if (!C) for (const b of bg) facadeBlock(...b);

  // ───── 경계 (보이지 않는 벽) ─────
  if (!C) for (const s of [-1, 1]) { physics.addStaticBox(s * (BOUND + 0.5), 15, SH ? -6 : 0, 0.5, 15, SH ? 66 : 60); if (!SH || s > 0) physics.addStaticBox(0, 15, s * (BOUND + 0.5), 60, 15, 0.5); }

  // ───── 컨테이너 야적장 ─────
  const CT = { red: 0xb5574a, blue: 0x5a7fae, green: 0x6b8f6c, orange: 0xc9964a, grey: 0x8a8f94, white: 0xd8d4cc, maroon: 0x7a3d32, navy: 0x2f5f8a };
  const CN = Object.keys(CT);
  const containerT = makeContainerT(k, L, PM, { skin: kit.skins && Port.container });
  const container = (x, y, z, rot, color) => prop('container:' + color, containerT(CT[color]), x, y, z, rot, { map: y > 0 ? null : '#' + new THREE.Color(CT[color]).multiplyScalar(0.7).getHexString() });
  const stack = (x, z, rot, h) => { for (let i = 0; i < h; i++) container(x + (rand() - 0.5) * 0.12, i * 2.6, z + (rand() - 0.5) * 0.12, rot + (rand() - 0.5) * 0.03, CN[Math.floor(rand() * CN.length)]); };
  // [x 목록, z 목록, 회전, 높이표]
  const blocks = [
    [[14.5, 20.8, 27.1, 33.4], [8, 10.6, 13.2], 0, [[1, 2, 3, 2], [2, 3, 3, 1], [1, 2, 2, 3]]],
    [[-11.5, -17.8, -24.1], [9, 11.6, 14.2], 0, [[1, 2, 3], [2, 3, 2], [1, 1, 2]]],
    [[13.5, 16.1, 18.7, 27.5, 30.1], [-9, -2.6], Math.PI / 2, [[2, 3, 1, 2, 3], [1, 2, 2, 1, 2]]],
    [[-14, -20.3], [-9.5, -6.9], 0, [[2, 1], [1, 2]]],
  ];
  for (const [xs, zs, rot, hs] of blocks) zs.forEach((z, j) => xs.forEach((x, i) => { if (hs[j][i]) stack(x, z, rot, hs[j][i]); }));
  // 흩어진 컨테이너 (엄폐물)
  stack(-8.5, 24, 0.12, 1); stack(10.5, -28, 0, 2); stack(-30, -27, 0.25, 1); stack(26.5, 21, Math.PI / 2 - 0.08, 1);

  // ───── 조명: 높은 조명탑(투광등) + 진입로 가로등 ─────
  const lamps = [];
  for (const [x, z, shadow] of [[7, 20, 1], [-7, -15, 1], [38, -15, 0], [-28, 21, 0]]) {
    prop('mast', Port.lightMast, x, 0, z, 0);
    lamps.push({ head: new THREE.Vector3(x, 17.9, z), shadow: !!shadow, power: 4.5, h: 17.9, angle: 1.2, color: 0xffe7c8 });
  }
  for (const [x, z, rot, shadow] of [[-6.2, 36, 0, 1], [6.2, 2, Math.PI, 1], [-24, 6.4, Math.PI / 2, 0], [24, 6.1, Math.PI / 2, 0], [-6.2, -26, 0, 0]]) {
    prop('streetLight', P.streetLight, x, x < -24 && z > 25 ? CURB : 0, z, rot);
    lamps.push({ head: new THREE.Vector3(x + Math.cos(rot) * 1.65, 7.775, z - Math.sin(rot) * 1.65), shadow: !!shadow });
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
  const pp = (key, make, x, z, rot = 0, map = '#7a6a52', y = 0) => prop(key, make, x, y, z, rot, { map });
  // 정문 앞
  jersey(-3, 22, 0); jersey(-1, 22, 0); jersey(-5.2, 21.6, 0.35, true);
  prop('water', P.waterBarrier, 3.4, 0, 30.5, 0.1, { map: '#d9541f' });
  prop('speed', P.speedSign, -5.8, 0, 44, 0);
  car(-15, 0, 31, Math.PI / 2 + 0.08, 'carWhite'); car(-20.4, 0, 31.3, Math.PI / 2 - 0.05, 'carRed');
  prop('dumpster', P.dumpster, -22, 0, 27, 0, { map: '#3d5e3a' });
  prop('bench', P.bench, -25.5, CURB, 39, -Math.PI / 2);
  for (const [x, z] of [[-25.6, 31], [-25.6, 43.5]]) prop('trash', P.trashCan, x, CURB, z, rand() * 6, { map: '#2a4f86' });
  // 창고 앞 하역장
  pp('fork:1', () => Port.forklift(true), 29.5, 19, -0.5, '#d9a521');
  pp('cargo:a', () => Port.cargoPallet(1.1, 0xc9b48c), 21.5, 22.2); pp('cargo:a', () => Port.cargoPallet(1.1, 0xc9b48c), 22.9, 22.3, 0.05);
  pp('cargo:b', () => Port.cargoPallet(0.8, 0x6f8fa0), 21.6, 20.9, 0.1); pp('palletStack', () => Port.palletStack(7), 37, 23.5, 0.2);
  pp('palletStack', () => Port.palletStack(7), 38.4, 23.4, -0.1); pp('cargo:b', () => Port.cargoPallet(0.8, 0x6f8fa0), 16.5, 24.2, 0.3);
  // 진입로·야적장 사이
  sandbags(4, 0, 14, 3.2, 1.0, 0);
  pp('drums:blue', () => Port.drumPallet('blue'), 8.5, 17, 0.2); pp('drums:black', () => Port.drumPallet('black'), 9.9, 17.3, -0.1);
  pp('reel', () => Port.cableReel(0.75), -6.8, 15, 0.4, '#6b5a40'); pp('reel', () => Port.cableReel(0.75), 7.2, -9, 1.2, '#6b5a40');
  pp('ibc', Port.ibc, -9.5, -1.5, 0.1, '#dedbd0'); pp('ibc', Port.ibc, -8.3, -1.4, -0.05, '#dedbd0'); pp('ibc', Port.ibc, -9.0, -0.3, 0.2, '#dedbd0');
  pp('ibc', Port.ibc, 40, -8, 0, '#dedbd0'); pp('ibc', Port.ibc, 41.3, -8.1, 0.1, '#dedbd0'); pp('ibc', Port.ibc, 40.6, -6.8, -0.1, '#dedbd0');
  pp('cargo:c', () => Port.cargoPallet(1.3, 0x8a6b45), 36, 3, 0.2); pp('cargo:c', () => Port.cargoPallet(1.3, 0x8a6b45), 37.4, 3.1, 0);
  pp('fork:0', () => Port.forklift(false), -33, 2.5, 2.4, '#d9a521');
  pp('palletStack5', () => Port.palletStack(5), -37, 17, 0.3); pp('palletStack5', () => Port.palletStack(5), -38.3, 17.2, 0);
  // 하역 창고 옆
  const crate = (x, y, z, s, rot = 0) => prop('crate:' + s, () => P.crate(s), x, y, z, rot, { map: '#6b5a40' });
  crate(-27.5, 0, -13.5, 1.1, 0.2); crate(-27.6, 1.1, -13.4, 0.9, 0.5); crate(-26.2, 0, -14.6, 1.1, -0.1);
  crate(-40, cTop, -9, 1, 0.2);
  // 안벽 작업장
  pp('fork:1', () => Port.forklift(true), 4.5, -18.5, Math.PI / 2 + 0.3, '#d9a521');
  car(-24, 0, -18, 0.6, 'carGrey', true);
  pp('drums:rust', () => Port.drumPallet('rust'), -31, -20, 0.1); pp('drums:blue', () => Port.drumPallet('blue'), -32.4, -20.2, -0.2);
  pp('reel6', () => Port.cableReel(0.6), -22, -27, 0.2, '#6b5a40'); pp('reel6', () => Port.cableReel(0.6), -20.6, -28.4, 1.4, '#6b5a40');
  pp('net', Port.netPile, -40, -28, 0.3, '#2e5a3c'); pp('net', Port.netPile, -37, -31, -0.5, '#2e5a3c');
  pp('buoy', Port.buoy, -42.5, -31.5, 0, '#e0571c'); pp('buoy', Port.buoy, -41.6, -32.6, 0, '#e0571c'); pp('buoy', Port.buoy, -34, -25.5, 0, '#e0571c');
  pp('cabin', Port.portacabin, 40, -24.5, 0, '#d8d4c8');
  pp('cargo:a', () => Port.cargoPallet(1.1, 0xc9b48c), 14, -18, 0.1); pp('cargo:b', () => Port.cargoPallet(0.8, 0x6f8fa0), 15.4, -18.2, 0);
  sandbags(3, 0, -31, 4, 1.0, 0);
  jersey(-4.5, -24, 0.1, true); jersey(-2.5, -24, 0);
  for (let x = -44; x <= 44; x += 8) pp('bollard', () => Port.bollard(true), x, QUAY_Z + 0.9, 0, '#222');
  pp('coil', () => Port.ropeCoil(false), -40, -33.8, 0, '#8f7a52'); pp('coil:b', () => Port.ropeCoil(true), 24, -33.4, 0, '#2d4f7a'); pp('coil', () => Port.ropeCoil(false), 8, -30.5, 0, '#8f7a52');
  for (const x of [-24, 8, 30]) prop('lifebuoy', Port.lifebuoy, x, 0, QUAY_Z + 1.1, 0);

  // ───── 움직이는 소품 (총알, 수류탄에 반응) ─────
  const dyn = [];
  const dynTpl = {};
  // 실제 무게(kg): 고깔 3.5 (받침이 무거워 잘 안 넘어짐), 빈 드럼통 20, 내용물 찬 드럼통 120, 작은 나무 상자 12
  const dynamic = (key, make, x, y, z, hy, colDesc, phys, ry = 0) => {
    const tpl = dynTpl[key] ??= mergedObject(make());
    const outer = new THREE.Group(); const body = tpl.clone(); body.position.y = -hy; outer.add(body);
    outer.position.set(x, y + hy, z); outer.rotation.y = ry; outer.userData.dyn = true; scene.add(outer);
    dyn.push(physics.addDynamic(outer, colDesc, phys));
  };
  const cylI = (m, r, h) => ({ x: m * (3 * r * r + h * h) / 12, y: m * r * r / 2, z: m * (3 * r * r + h * h) / 12 });
  for (const [x, z] of [[-1.5, 31], [0, 31.3], [1.5, 31], [6, -12], [6, -13.5], [-6, 11.5], [-20, 4], [-14, 4.3]])
    dynamic('cone', P.cone, x, 0, z, 0.355, R.ColliderDesc.cylinder(0.355, 0.16), { mass: 3.5, com: { x: 0, y: -0.24, z: 0 }, inertia: cylI(3.5, 0.2, 0.4), friction: 0.8 }, rand() * 6);
  for (const [x, z, kind] of [[-3.8, 26.5, 'blue'], [-3.2, 27.2, 'rust'], [12.5, -14, 'rust'], [-13, 2, 'blue'], [-13.6, 3.3, 'rust'], [6.5, -29, 'rust'], [25, 16, 'blue'], [-26, -22, 'rust'], [33, -18, 'blue']])
    dynamic('barrel:' + kind, kind === 'blue' ? P.barrelBlue : P.barrelRust, x, 0, z, 0.443, R.ColliderDesc.cylinder(0.443, 0.3), kind === 'blue' ? { mass: 120, com: { x: 0, y: -0.12, z: 0 }, inertia: cylI(120, 0.3, 0.6), friction: 0.6, linDamp: 0.3, angDamp: 0.6 } : { mass: 20, friction: 0.6 }, rand() * 6);
  for (const [x, y, z] of [[-27.6, 2.0, -13.4], [14, 1.25, -18], [1.5, 0, 20.5], [-2.2, 0, 13]])
    dynamic('smallCrate', () => P.crate(0.55), x, y, z, 0.275, R.ColliderDesc.cuboid(0.275, 0.275, 0.275), { mass: 12, friction: 0.75 }, rand() * 6);

  // ───── 탄약 보급 상자 ─────
  for (const [x, y, z, rot] of [[-3.5, 0, 38.5, 0.2], [9.5, 0, 0.5, -Math.PI / 4], [-34, cTop, -10.5, 0]]) {
    prop('ammo', P.ammoCrate, x, y, z, rot);
    k.footprints.push({ x, z, w: 1, d: 0.6, rot, c: '#e0b021' });
    interactables.push({ type: 'ammo', pos: new THREE.Vector3(x, y + 0.5, z) });
  }

  let camp = null;
  if (C) camp = buildCampaignZones({ scene, physics, k, inst, L, P, BK, Port, PM, WM, W, flat, paint, boxT, prop, pp, building, fence, facadeBlock, container, stack,
    jersey, sandbags, car, crate, dynamic, R, lamps, interactables, roadFoot, signs, drainpipe, rand, whites, yellows, stripes, lineMat, CURB, FH, GROUND, cTop });
  const baseGround = (x, z) => z < QUAY_Z ? -1.6 : (x < -24 && z > 25 ? CURB : 0);
  if (SH) camp = buildShip({ scene, physics, L, PM, container, crate, car, lamps, interactables, k, baseGround });
  const drawCalls = inst.build();
  // 비에 젖은 바닥 (아스팔트·보도블록은 물웅덩이까지, 연석·옥상은 젖기만)
  makeWet(WM.asphalt.mat, { puddles: 1, dark: 0.55, rough: 0.45 });
  makeWet(WM.tiles.mat, { puddles: 0.8, dark: 0.6, rough: 0.5 });
  makeWet(WM.curb.mat, { puddles: 0, dark: 0.65, rough: 0.55 });
  makeWet(WM.roof.mat, { puddles: 0.6, dark: 0.6, rough: 0.6 });
  const farCull = C ? makeFarCull(scene) : null;
  const ground = camp ? camp.ground : baseGround;
  return {
    spawn: camp ? camp.spawn : { x: 0, y: 0, z: 40, yaw: 0 }, instancedDrawCalls: drawCalls, campaign: camp, farCull,
    footprints: k.footprints, roads: roadFoot, interactables, dynamic: dyn, bound: C ? CAMPAIGN.bound : BOUND, lamps, signs, ground,
    containerT,
    dummySpots: camp ? camp.pool : [
      { p: [0, 0, 12], yaw: 0 },
      { p: [-3, 0, 0], patrol: [1, 0, 4] },
      { p: [8, 0, -4], yaw: 0.6 },
      { p: [-36, cTop, -6], yaw: 0.8 },
      { p: [22, 0, 3.5], patrol: [1, 0, 3] },
      { p: [-14, 0, 20], yaw: -0.7 },
      { p: [2, 0, -27], patrol: [1, 0, 3] },
      { p: [32, 0, 19.5], yaw: 0.4 },
      { p: [-34, 0, 10], patrol: [0, 1, 3] },
      { p: [0, 0, -32], yaw: 0 },
    ],
  };
}

// 넓은 캠페인 맵: 안개에 거의 다 묻히는 거리(100m+)의 낮은 정적 물체는 아예 그리지 않음
// (높은 건물·크레인·창고는 하늘에 비치는 실루엣이라 남김). 움직이는 물리 물체는 제외.
const FAR_D = 100, FAR_TOP = 12;
export function makeFarCull(scene, { dist = FAR_D, top = FAR_TOP, rel = false } = {}) {
  scene.updateMatrixWorld(true);
  const list = [], box = new THREE.Box3();
  const visit = o => {
    if (o.userData.dyn || o.userData.noCull || !o.visible) return;
    if (o.isMesh && o.geometry) {
      if (!o.frustumCulled || o.material?.blending === THREE.AdditiveBlending) return;   // 밤 조명 효과(반사 띠·불빛 원뿔)는 밤 쪽에서 따로 관리
      if (o.isInstancedMesh) { o.computeBoundingBox(); box.copy(o.boundingBox).applyMatrix4(o.matrixWorld); }
      else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); }
      if (o.userData.near) { list.push({ o, x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, r: o.userData.near + Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2 }); return; }
      if (box.max.y - (rel ? box.min.y : 0) < top) {
        const x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2;
        const r = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
        if (r < (rel ? 190 : 60)) { list.push({ o, x, z, r: dist + r }); return; }
      }
    }
    for (const c of o.children) visit(c);
  };
  for (const c of scene.children) visit(c);
  let t = 0;
  return (cam, dt) => {
    if ((t -= dt) > 0) return; t = 0.25;
    for (const e of list) { const dx = e.x - cam.x, dz = e.z - cam.z; e.o.visible = dx * dx + dz * dz < e.r * e.r; }
  };
}

// 자동차 (에셋 시트에 없어서 기존 재질로 만든 템플릿, 인스턴싱됨)
