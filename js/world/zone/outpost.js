// 캠페인 프롤로그 맵: 비 내리는 밤의 중대 전초기지
//   평평한 터(높이 0)를 흙 방벽이 두르고, 서쪽은 내려갔다가 능선으로 올라감(전차 자리). 북 = -z, 서 = -x
//   사건에 따라 바뀌는 것: 통신동(멀쩡 ↔ 무너짐) · 서쪽 방벽(막힘 ↔ 뚫림) · 전기(들어옴 ↔ 일부 꺼짐)
//   컷신에만 쓰는 방 두 개(병실 · 브리핑룸 앞 복도)는 하늘 위(y 60)에 숨겨 두고 그때만 보임
import * as THREE from 'three';
import { Kit } from '../kit.js';
import { LITE as LITE_DEV } from '../../settings.js';
import { Terrain, TE } from './terrain.js';
import { makeNoise, makeRand, ss, lerp } from './noise.js';
import { planFlora, shadeFlora, Flora } from './flora.js';
import { makeTools, Builder } from './tools.js';
import { makeBuild } from './build.js';
import { makeMil } from './mil.js';
import { makeRubble } from './rubble.js';
import { coverTops } from './cover.js';
import { Roads } from './roads.js';
import { BIOMES } from './biomes.js';
import { RaidProps } from '../raidProps.js';
import { addRooms } from './outpostRooms.js';

const PI = Math.PI, HP = PI / 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const RECT = { x0: -73, x1: 47, z0: -47, z1: 51 };
export const NIGHT = true;   // 밤 조명 · 비 (world/night.js)
// 자리 (임무 · 컷신과 함께 씀)
export const OP = {
  hut: { x: 28, z: 32 }, start: [28.4, 31.4], desk: [30.02, 30.7], wp1: [-9, 38], wp2: [-15.6, -12], comms: { x: -24, z: -26, w: 9, d: 7 }, door: [-22.1, -20.6],
  breach: [-46, 3], line: [-26, 4], aid: { x: 30, z: -14 }, aidIn: [27.4, -14], ridge: [-113, -20], gate: [6, 50], guard: [-39.5, 5.5], room: [0, 60, 0], hall: [60, 60, 0],
};
export const outpostBio = () => ({ ...BIOMES.forest, tint: [0x8c9080, 0x948a78, 0x969c94, 0x948a78, 0x90908e], rough: [0.95, 0.9, 0.88, 0.84, 0.86], wet: 0.5, tTint: [0x46503e, 0x525844, 0x3e4838], bTint: 0x545e48, treeN: LITE_DEV ? 420 : 900, treeGap: 5.2, farTree: LITE_DEV ? 160 : 420, grove: 0.3, bushN: LITE_DEV ? 160 : 420, rockN: 60, grass: { ...BIOMES.forest.grass, tint: [0x4a5436, 0x565a3c], d: 0.5, h: 0.7 } });

export async function buildFront(scene, physics, M, kit, { seed = 6121, bio, renderer, quality }) {
  const LITE = LITE_DEV, rand = makeRand(seed), noise = makeNoise(seed), T = new Terrain(bio, noise), { x0, x1, z0, z1 } = RECT;
  // ───── 땅 ─────
  const hgt = (x, z) => {
    const e = Math.max(0, Math.abs(x + 1) - 51, Math.abs(z - 2) - 54), n = 1.6 * noise.fbm(x / 70, z / 70, 3) + 0.4 * noise.fbm(x / 20 + 7, z / 20, 2), w = ss(-54, -72, x);
    return n * ss(0, 18, e) - 2.6 * w * ss(-100, -80, x) + (10.5 + 2 * noise.n(z / 40, 4)) * ss(-82, -110, x) + 6 * ss(70, 190, e) * (0.5 + noise.n(x / 80, z / 80));
  };
  for (let j = 0, n = Math.round(Math.sqrt(T.H.length)); j < T.H.length; j++) T.H[j] = hgt((j % n) * 2.5 - TE, Math.floor(j / n) * 2.5 - TE);
  T.outer = (x, z) => { const e = Math.max(Math.abs(x), Math.abs(z)) - TE; return hgt(x, z) * (1 - 0.2 * ss(0, 300, e)) + ss(0, 420, e) * 40 * (0.25 + 0.9 * noise.ridge(x / 420 + 3, z / 420, 3) ** 1.6); };
  T.waterY = null;
  const roads = new Roads(T, rand, { bound: 330, zmin: -330 }), lane = (p, w = 4, kind = 'track') => { const o = []; for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 3)); for (let k = 0; k < n; k++) o.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]); } o.push(p[p.length - 1]); roads.lines.push({ pts: o, w, kind }); };
  lane([[6, 330], [2, 200], [10, 120], [6, 70], [6, 22]], 5.4); roads.carve();
  // ───── 그림판: 기지 안은 진창 + 자갈 ─────
  T.variation((x, z) => 0.5 + 0.62 * noise.fbm(x / 46 + 30, z / 46 + 12, 3)); roads.paint();
  T.rect(1, 0, 2, 90, 94, 0, 1, 235, 5); T.rect(2, 0, 2, 88, 92, 0, 3, 120, 6);
  for (const [x, z, w, d, r = 0] of [[4, 6, 26, 30], [6, 34, 9, 34], [-12, 10, 34, 6], [-10, -10, 5, 40, 0.1], [4, -17, 52, 7], [22, 14, 16, 5], [30, 14, 5, 40], [12, -36, 34, 14], [-24, -18, 14, 6]]) { T.rect(1, x, z, w, d, r, 3, 190, 2.4); T.rect(2, x, z, w, d, r, 3, 150, 2); }

  const gy = (x, z) => T.ground(x, z), k = new Kit(scene, physics, M), kt = makeTools({ scene, physics, k, L: kit.lib, kit, rand, gy, LITE, bio });
  kt.scorch = (x, z, r) => T.paint2(x, z, r, 3, 255, 0.7);
  const ctx = { RAPIER: null, scene, physics, k, kit, T, bio, rand, noise, roads, places: [], kt, gy, LITE, set: null, RUIN: 0, flat: true, signs: 14, lots: [], interactables: [], lamps: [], spotsOpen: [], sites: [], marks: [], anim: [] };
  const B = ctx.bd = makeBuild(ctx), { MT, put, cyl, bar } = B, ml = makeMil(ctx), { hesco, coil, hedgehog, camo, skin } = ml, W = kt.WM;
  const RP = await new RaidProps(kit.lib.pbr).load(['office', 'edu', 'work']);
  const OL = [0.5, 0.54, 0.4], ply = MT.planks(0xb09a78), many = (key, L) => { for (const [x, z, r = rand() * 6] of L) kt.prop(key, x, z, r); }, canvas = B.flat(0x565a40, 0.95), canvasIn = B.flat(0x7c7a62, 0.95), dark = B.flat(0x23241f, 0.8), olive = B.flat(0x4a4e38, 0.75);
  // 따로 켜고 끄는 묶음: 그림(group) + 충돌(cols)
  const sub = (on = true) => {
    const g = new THREE.Group(), cols = []; g.name = 'sub'; scene.add(g); const ph = { __proto__: physics, world: { __proto__: physics.world, createCollider: (d) => { const c = physics.world.createCollider(d); cols.push(c); return c; } }, addStaticBox: physics.addStaticBox.bind(physics) };
    const kt2 = { ...kt, B: new Builder(g, 64), D: new Builder(g, 72, 0) }, c2 = { ...ctx, scene: g, physics: ph, kt: kt2, lamps: [], interactables: [] }, b = c2.bd = makeBuild(c2), S = { g, b, ph, kt: kt2, rubble: makeRubble({ b, B: kt2.B, gy: (x, z) => S.gy(x, z), rand, noise, LITE }), gy, get ml() { return this._ml ||= makeMil(c2); },
      item(id, F, lx, y, lz, ry = 0, s = 1, o = {}) { const [x, z] = F.at(lx, lz), m = RP.part(id, { s, sy: o.sy ?? s, x, y: F.y + y, z, ry: F.ry + ry }); m.rotation.order = 'YXZ'; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; m.receiveShadow = true; g.add(m); if (o.col) b.hit(F, lx, y + o.col[1] / 2, lz, ...o.col); return m; },
      done() { kt2.B.build(); kt2.D.build(); this._ml?.finish(); g.traverse(q => { q.userData.dyn = q.userData.noCull = true; }); this.show(on); return this; }, show(v) { g.visible = v; for (const c of cols) c.setEnabled(v); this.on = v; } };
    return S;
  };
  // 조명: head 위치 · h 땅에서 높이 · power 세기. grp: 전기가 끊길 때 함께 꺼지는 무리
  const lamps = [], lamp = (x, y, z, o = {}) => { const l = { head: new THREE.Vector3(x, y, z), h: o.h ?? y, ty: o.ty ?? 0, ...o }; lamps.push(l); return l; };
  const lens = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd9a0, emissiveIntensity: 3.2, roughness: 0.4 }), post = B.flat(0x3a3c38, 0.7, 0.4);
  const pole = (x, z, h, ry, o = {}) => { const F = B.frame(x, z, ry, gy(x, z)); cyl(F, 0, h / 2, 0, 0.09, 0.065, h, post, 8, { col: true }); bar(F, [0, h - 0.5, 0], [0, h - 0.05, 0.9], 0.05, post); put(F, 0, h, 1.0, 0.46, 0.16, 0.34, dark, { rx: 0.35 }); put(F, 0, h - 0.07, 1.03, 0.38, 0.05, 0.27, lens, { rx: 0.35, shadow: false }); put(F, 0, 0.12, 0, 0.6, 0.24, 0.6, W.slab.mat); const [lx, lz] = F.at(0, 1.05); return lamp(lx, h - 0.1, lz, { h, power: 1.9, angle: 1.22, dist: 34, ...o }); };

  // ═════ 둘레 방벽 · 정문 · 망루 ═════
  const wl = (a, b, c, d) => hesco(a, b, c, d, 2);
  wl(-46, -46, -46, -4.4); wl(-46, 9.4, -46, 50); wl(-46, -46, 46, -46); wl(46, -46, 46, 50); wl(-46, 50, 0.6, 50); wl(11.4, 50, 46, 50);
  coil(-49.4, -47, -49.4, -6); coil(-49.4, 11, -49.4, 51); coil(-54, -30, -54, -9); coil(-54, 14, -54, 34); coil(-46, 53.4, -1, 53.4); coil(13, 53.4, 46, 53.4); coil(-44, -49.4, 44, -49.4);
  hedgehog(3.6, 57); hedgehog(8.6, 58.4); many('jersey', [[2.6, 47, 0.15], [9.6, 43.6, -0.2]]); many('sandbags', [[-1.4, 47.4, 0.2], [13.4, 47.2, -0.2], [15.2, 47.6, -0.1]]);
  { const F = B.frame(6, 50, 0, 0); for (const s of [-1, 1]) cyl(F, s * 4.9, 1.5, 0, 0.12, 0.12, 3, post, 10, { col: true }); put(F, 0, 1.05, 0.2, 9.6, 0.12, 0.12, B.flat(0xb8322a, 0.6), { col: true }); for (const s of [-3.4, -1.2, 1.2, 3.4]) put(F, s, 1.05, 0.2, 1.1, 0.13, 0.13, B.flat(0xd8d4c8, 0.6)); B.hit(F, 0, 1.6, 0.4, 10, 3.2, 0.4); }
  B.tower(-41.4, 45, 'look'); B.tower(-41.4, -41.6, 'look'); B.tower(41.4, 45.4, 'look');

  // ═════ 레이스의 막사 (시작) ═════ 앞 = 서쪽
  let it2 = null; const H = B.frame(OP.hut.x, OP.hut.z, -HP, 0.1), hw = 6.4, hd = 5.2;
  { const c = { h: 2.5, t: 0.12, mat: ply, inner: MT.planks(0xc4ae8a), trim: MT.wood(0x9a8464) };
    B.slab(H, -hw / 2, -hd / 2, hw / 2, hd / 2, 0, 0.12, MT.planks(0x8e7c62)); put(H, 0, -0.2, 0, hw - 0.3, 0.3, hd - 0.3, MT.black(), { shadow: false });
    B.wall(H, -hw / 2, hd / 2, hw / 2, hd / 2, { ...c, side: -1, open: [{ s: 4.4, w: 1.15, y: 0, h: 2.1, kind: 'gap' }, { s: 1.7, w: 1.2, y: 1.05, h: 0.8, kind: 'win', st: 'glass' }] }); B.wall(H, -hw / 2, -hd / 2, hw / 2, -hd / 2, { ...c, side: 1, open: [] });
    for (const s of [-1, 1]) B.wall(H, s * hw / 2, -hd / 2, s * hw / 2, hd / 2, { ...c, side: s, open: s < 0 ? [{ s: 2.6, w: 1.1, y: 1.1, h: 0.75, kind: 'win', st: 'glass' }] : [] });
    B.gable(H, hw, hd, 2.5, 0.95, MT.iron2(0x8c887c), { wallMat: ply, over: 0.35 }); put(H, 1.2, -0.06, hd / 2 + 0.75, 1.6, 0.1, 1.3, MT.planks(0x8e7c62), { col: true, rx: 0.06 }); B.foot(H, hw, hd, '#8c7a58'); kt.occ.push({ x: 28, z: 32, r: 4.6, t: 'house' });
    bar(H, [-hw / 2, 2.44, 0], [hw / 2, 2.44, 0], 0.09, MT.wood(0x8c7858)); put(H, 0.2, 2.28, -0.2, 0.34, 0.06, 0.34, dark); put(H, 0.2, 2.24, -0.2, 0.26, 0.03, 0.26, lens, { shadow: false }); lamp(...((p) => [p[0], 2.3, p[1]])(H.at(0.2, -0.2)), { h: 2.3, ty: 0.1, indoor: true, power: 0.16, dist: 7.5, angle: 1.5, color: 0xffc88a, id: 'hut' });
    const it = (id, lx, lz, ry = 0, s = 1, y = 0, col = null) => { const [x, z] = H.at(lx, lz), m = RP.part(id, { s, x, y: H.y + y, z, ry: H.ry + ry }); m.receiveShadow = true; scene.add(m); if (col) B.hit(H, lx, y + col[1] / 2, lz, ...col); return m; };
    it2 = (id, lx, y, lz, ry) => it(id, lx, lz, ry, 1, y); it('office/desk', -1.3, -2.02, 0, 0.82, 0, [1.64, 0.68, 0.74]); it('work/bunk', 2.45, -1.0, 0, 0.98, 0, [0.9, 1.7, 2]); it('work/file', 0.15, -2.2, 0, 1, 0, [0.46, 1.3, 0.56]); it('office/bag', 2.5, 0.5, 0.5, 1); it('office/box', 0.12, -2.2, 0.2, 1, 1.32); }
  { const wd = MT.planks(0xa08c6c); for (const y of [0.45, 0.95, 1.45, 1.9]) put(H, -2.92, y, -0.9, 0.42, 0.03, 1.3, wd); for (const z of [-1.53, -0.27]) put(H, -2.92, 0.97, z, 0.42, 1.94, 0.04, wd, { col: true }); it2('office/box', -2.92, 0.47, -1.2, 1.5); it2('office/box', -2.9, 0.97, -0.6, 1.7); it2('office/bag', -2.88, 0.02, -0.9, 1.4); }
  lamp(24.6, 2.55, 33.4, { h: 2.55, power: 0.32, color: 0xffc890, id: 'porch' }); put(H, 1.4, 2.62, hd / 2 + 0.55, 0.2, 0.12, 0.2, dark); put(H, 1.4, 2.55, hd / 2 + 0.55, 0.15, 0.04, 0.15, lens, { shadow: false }); bar(H, [1.4, 2.7, hd / 2], [1.4, 2.68, hd / 2 + 0.55], 0.04, dark);

  // ═════ 천막촌 · 본부 막사 · 마당 ═════
  for (const z of [22.6, 16, 9.4, 2.8]) skin('fac/tent', 38.4, z, HP, { map: '#5c5f45' }); for (const z of [17, 9.8]) skin('fac/tent', 26.4, z, -HP, { map: '#5c5f45' });
  B.shed(-1.5, 31, HP, { w: 8, d: 13, h: 2.4, arch: true, door: 2, ruin: 0, wall: MT.iron(0x98947e), roof: MT.iron2(0x8c8a78) }); { const F = B.frame(5.4, 31, HP, 0); B.sign(F, 0, 2.9, 0.3, 2.6, 0.5, 'COMPANY HQ', '#2c3324'); }
  many('sandbags', [[6.2, 27.4, HP], [6.2, 34.6, HP], [22.2, 26.6, 0.1], [22, 5, 0.1], [33.4, 26.4, 0], [-9.4, 27.4, 0]]); many('ammoCrate', [[22.6, 20, 0], [22.6, 21, 0.1], [32.6, -1.6, 0.4], [-29.6, 13.4, 0.1], [-29.4, 14.2, 0]]); many('crate', [[33.6, 25, 0.1], [34.4, 24.8, 0.3], [21.6, 13.6, 0], [-11, 26, 0.2]]);
  many('trashCan', [[24, 27.6, 0], [32.8, 13, 0]]); many('cargoPallet', [[17.6, -40.6, 0.1], [20, -41, 0], [-36, 40, 0.3]]); many('drumPallet', [[26, -40.6, 0], [-13.6, -40.8, 0.1]]); many('barrelRust', [[-11.4, -39.4, 0], [28.6, -39.4, 0]]);
  skin('port/container', 20.5, -5, HP, { tint: [0.42, 0.46, 0.34] }); skin('port/container', -34, 32, 0, { tint: [0.42, 0.46, 0.34] }); skin('port/container', -34, 35, 0, { tint: [0.5, 0.42, 0.32] }); skin('port/container', 38, -32, HP, { tint: [0.42, 0.46, 0.34] });
  for (const [x, z, r = HP] of [[-13.4, 18.6], [-13.4, 12], [-22, 40.6, 0], [-29, 40.6, 0], [2, -40 + 80, -HP]].slice(0, 4)) skin('fac/tent', x, z, r, { map: '#5c5f45' });
  B.tower(-1.6, 3.4, 'water'); skin('fac/genset', 3.4, 2.6, 0.2, { tint: OL }); hesco(-38.6, -30, -38.6, -40); hesco(-38.6, -29.4, -33, -29.4); many('ammoCrate', [[-36.6, -32, 0], [-36.4, -33, 0.1], [-36.6, -34, 0], [-35, -32.2, 1.5], [-34.8, -33.4, 1.6]]); many('cargoPallet', [[-35.6, -36.6, 0.1], [-34, -39, 0.2]]); camo(-35.4, -35.4, 7, 11, 3.2);
  many('cargoPallet', [[12, 21.4, 0.1], [14.2, 21, 0]]); many('crate', [[12.8, 19.2, 0.2], [-4.6, 22, 0.4], [-4.2, 20.8, 0.1]]); many('sandbags', [[-9.2, 18.6, HP], [-9.2, 12, HP], [12.2, 9.4, 0.1], [-3.6, 7.6, 0]]); many('barrelRust', [[-17.6, 33.4, 0], [-18.3, 33.9, 0], [16.6, 37, 0]]); hesco(12.6, 33.6, 18, 33.6); hesco(14, 1, 14, 6.4); skin('cars/pickup', 15.6, 10.4, 0.2, { map: '#5c5a48', tint: OL }); skin('fac/trailer', -26.6, 29.4, HP, { tint: OL });
  // 차량 정비장
  skin('fac/apc', 8, -39, 0.04, { map: '#4d523c', tint: OL }); skin('cars/pickup', 1.6, -39.4, 0.06, { map: '#5c5a48', tint: OL }); skin('cars/pickup', 14, -38.8, -0.05, { map: '#5c5a48', tint: OL }); skin('fac/genset', -7.4, -40, 0, { tint: OL }); skin('fac/genset', -4.2, -40.2, 0.05, { tint: OL }); camo(8, -39, 9, 9, 3.6, 0); skin('fac/trailer', 33, -40, HP, { tint: OL });
  // 의무대로 가는 길의 엄폐물 (서쪽 총알을 막도록 남북으로 섬)
  hesco(-13.6, -25, -13.6, -19.6); hesco(-12, -14.6, -12, -9.4); hesco(-1.8, -20.6, -1.8, -15.2); hesco(9, -26, 9, -20.4); hesco(10.4, -14.8, 10.4, -9.4); skin('cars/pickup', 2.6, -25.6, 1.4, { map: '#5c5a48', tint: OL }); many('sandbags', [[-7.6, -21.4, HP], [-6.8, -11.6, HP], [4.2, -13.4, HP], [15.6, -19.4, HP], [16, -11, HP], [22, -20.8, HP]]); many('jersey', [[-18.4, -12.4, 0.1], [5.6, -19.4, 1.4]]); many('crate', [[-8.6, -17, 0.3], [10.6, -8, 0.1]]);
  // 서쪽 방어선: 뚫린 자리를 바라보는 모래주머니 줄 · 되막이 방벽
  for (const [z, x = -28] of [[-7.6, -27.2], [-5.4], [-1.6], [0.5], [4.4], [6.5], [10.4], [12.5], [16.4, -27.4]]) kt.prop('sandbags', x, z, HP + (rand() - 0.5) * 0.12); hesco(-31.6, 20.6, -25.4, 20.6); hesco(-31.6, -11.4, -28.4, -11.4); hesco(-19.4, 0.4, -19.4, 5); many('jersey', [[-35.4, 1, 0.2 + HP], [-36.6, 10.4, HP - 0.2], [-37, -8.4, HP + 0.1]]); many('sandbags', [[-41.6, 14, 0], [-39.8, 17.2, HP], [-41, -12, 0], [-22, -4.4, 0.2]]);
  for (const [x, z] of [[-52, -14], [-52.4, 18]]) hedgehog(x, z);

  // ═════ 의무대 ═════ 앞 = 서쪽, 앞이 트인 큰 천막
  const A = B.frame(OP.aid.x, OP.aid.z, -HP, 0.04), aw = 9, ad = 7.4;
  { const c = { h: 2.3, t: 0.08, mat: canvas, inner: canvasIn, trim: MT.wood(0x7c705a) }; B.slab(A, -aw / 2, -ad / 2, aw / 2, ad / 2, 0, 0.08, MT.planks(0x7c7260));
    B.wall(A, -aw / 2, ad / 2, aw / 2, ad / 2, { ...c, side: -1, open: [{ s: aw / 2, w: 3.6, y: 0, h: 2.3, kind: 'gap' }] }); B.wall(A, -aw / 2, -ad / 2, aw / 2, -ad / 2, { ...c, side: 1 }); for (const s of [-1, 1]) B.wall(A, s * aw / 2, -ad / 2, s * aw / 2, ad / 2, { ...c, side: s });
    B.gable(A, aw, ad, 2.3, 1.5, canvas, { wallMat: canvas, over: 0.3, t: 0.05, trim: canvas, rafter: MT.wood(0x7c705a) }); for (const s of [-1, 0, 1]) cyl(A, s * 3.2, 1.85, 0, 0.045, 0.045, 3.7, post, 8, { col: true }); B.foot(A, aw, ad, '#6c7054'); kt.occ.push({ x: 30, z: -14, r: 6, t: 'tent' });
    B.sign(A, 0, 2.62, ad / 2 + 0.34, 2.5, 0.42, 'AID STATION', '#2c3324'); for (const s of [-1, 1]) { put(A, s * 1.9, 1.15, ad / 2 + 0.05, 0.3, 2.3, 0.06, canvas, { ry: s * 0.5 }); kt.prop('sandbags', ...A.at(s * 3.4, ad / 2 + 0.9), A.ry); }
    const lt = (lx, lz) => { const [x, z] = A.at(lx, lz); put(A, lx, 2.5, lz, 0.9, 0.06, 0.16, dark); put(A, lx, 2.46, lz, 0.84, 0.03, 0.1, lens, { shadow: false }); lamp(x, 2.45, z, { h: 2.45, ty: 0.05, indoor: true, power: 0.42, dist: 10, angle: 1.5, color: 0xf2efe0, id: 'aid' }); }; lt(-2, 0.4); lt(2.1, 0.4);
    // 들것 받침 · 상자 · 링거
    const cot = (lx, lz) => { for (const s of [-1, 1]) { bar(A, [lx + s * 0.29, 0.66, lz - 1.1], [lx + s * 0.29, 0.66, lz + 1.1], 0.045, MT.wood(0x8c7c5c)); for (const q of [-0.8, 0.8]) { bar(A, [lx + s * 0.3, 0, lz + q - 0.2], [lx - s * 0.3, 0.64, lz + q + 0.2], 0.035, post); } } put(A, lx, 0.655, lz, 0.56, 0.02, 1.86, olive); B.hit(A, lx, 0.35, lz, 0.66, 0.7, 2.2); };
    cot(-2.7, -1.7); cot(2.7, -1.7); kt.prop('ammoCrate', ...A.at(3.9, 1.6), 0.1); kt.prop('crate', ...A.at(-3.8, 1.8), 0.2); }
  lamp(25.3, 3.0, -14, { h: 3, power: 0.55, color: 0xf0ead8, id: 'aid' });

  // ═════ 통신동 ═════ 앞 = 남쪽
  const { x: cx, z: cz, w: cw, d: cd } = OP.comms, C = B.frame(cx, cz, 0, 0.12), CH = 2.9; B.slab(C, -cw / 2, -cd / 2, cw / 2, cd / 2, 0, 0.3, W.slab.mat); put(C, 1.9, -0.09, cd / 2 + 0.7, 1.8, 0.08, 1.4, W.slab.mat, { rx: 0.08, col: true }); B.foot(C, cw, cd, '#9a968a'); kt.occ.push({ x: cx, z: cz, r: 5.4, t: 'house' });
  const holeC = [-3.4, -2.2], qh = (x, z) => Math.hypot(x - holeC[0], z - holeC[1]) + 0.35 * Math.sin(x * 2.1 + z * 1.7) + 0.2 * Math.sin(x * 5.3 - z * 4.1), blockM = MT.conc(0x9c9a8c), inM = MT.clean(0xb4b8ac);
  const shell = (b, bad) => {
    const top = (fx, fz) => bad ? (s) => { const q = qh(fx(s), fz(s)); return q > 5.6 ? 9 : Math.max(0.2, 0.3 + CH * Math.pow(Math.max(0, q) / 5.6, 1.5)); } : null, c = { h: CH, t: 0.2, mat: blockM, inner: inM, trim: post }, X = cw / 2 - 0.1, Z = cd / 2 - 0.1;
    b.wall(C, -cw / 2, Z, cw / 2, Z, { ...c, side: -1, top: top(s => s - cw / 2, () => Z), open: [{ s: 6.4, w: 1.15, y: 0, h: 2.12, kind: 'gap' }, { s: 2.6, w: 1.4, y: 1.05, h: 0.9, kind: bad ? 'gap' : 'win', st: 'glass' }] }); b.wall(C, -cw / 2, -Z, cw / 2, -Z, { ...c, side: 1, top: top(s => s - cw / 2, () => -Z), open: [{ s: 6.8, w: 1, y: 1.4, h: 0.6, kind: 'gap' }] });
    b.wall(C, X, -Z + 0.1, X, Z - 0.1, { ...c, side: 1, top: top(() => X, s => s - Z), open: [{ s: 3.3, w: 1.9, y: 0.98, h: 1.12, kind: 'gap' }] }); b.wall(C, -X, -Z + 0.1, -X, Z - 0.1, { ...c, side: -1, top: top(() => -X, s => s - Z), open: [] });
    const fr = post; for (const y of [0.98, 2.1]) b.put(C, X, y, 0, 0.26, 0.06, 1.96, fr); for (const z of [-0.95, 0, 0.95]) b.put(C, X, 1.54, z, 0.26, 1.12, 0.05, fr);
    b.slab(C, -cw / 2 - 0.25, -cd / 2 - 0.25, cw / 2 + 0.25, cd / 2 + 0.25, CH + 0.2, 0.2, MT.tar(), { hole: bad ? (x, z) => qh(x, z) < 3.9 : null, step: 0.75, col: !bad }); b.slab(C, -cw / 2 + 0.2, -cd / 2 + 0.2, cw / 2 - 0.2, cd / 2 - 0.2, CH - 0.01, 0.03, inM, { hole: bad ? (x, z) => qh(x, z) < 4.2 : null, step: 0.75, col: false });
    if (bad) for (let i = 0; i < 9; i++) { const x = -cw / 2 + 0.6 + i * 1.0; b.put(C, x, CH - 0.16, -cd / 2 + 1.4 + Math.abs(i - 2) * 0.35, 0.07, 0.14, 2 + rand() * 1.4, MT.wood(0x4a4238), { rx: 0.25 + rand() * 0.25 }); }
  };
  const ok = sub(true), bad = sub(false), glassM = new THREE.MeshStandardMaterial({ color: 0x9fb0b4, roughness: 0.06, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  { const b = ok.b; shell(b, false); b.put(C, cw / 2 - 0.1, 1.54, 0, 0.015, 1.1, 1.9, glassM, { shadow: false }); b.hit(C, cw / 2 - 0.1, 1.54, 0, 0.1, 1.1, 1.9);
    b.put(C, 2.48, 1.05, cd / 2 - 0.02, 1.1, 2.06, 0.05, olive, { col: true }); b.put(C, 2.02, 1.05, cd / 2 + 0.02, 0.05, 0.14, 0.05, post);   // 닫힌 문 (북쪽으로 조금 밀림)
    ok.item('office/desk', C, 3.72, 0, 0.25, -HP, 0.95, { sy: 0.92 }); ok.item('work/server', C, -1.2, 0, -2.9, 0, 1); ok.item('work/server', C, -0.5, 0, -2.9, 0, 1); ok.item('office/rack', C, -2.4, 0, -2.85, 0, 1); ok.item('work/file', C, 0.6, 0, -2.85, 0, 1); ok.item('office/schair', C, 2.86, 0, 0.12, -HP, 1); ok.item('office/crt', C, 3.82, 0.73, -0.5, -HP - 0.2, 0.9); ok.item('office/crt', C, 3.82, 0.73, 0.92, -HP + 0.25, 0.9); ok.item('work/cork', C, -4.2, 1.2, 0.6, HP, 1); ok.item('office/desk', C, -3.6, 0, 1, HP, 0.9);
    skinTo(ok, 'fac/radio', 3.8, 0.73, 0.28, -HP); skinTo(ok, 'fac/radio', -3.7, 0.7, 1.2, HP);
    b.put(C, 0.4, CH - 0.07, 0.2, 1.3, 0.05, 0.16, dark); b.put(C, 0.4, CH - 0.11, 0.2, 1.2, 0.03, 0.1, lens, { shadow: false }); b.put(C, 0.4, CH - 0.07, -1.7, 1.3, 0.05, 0.16, dark);
    b.mast(cx - 7.6, cz - 6, { h: 21, y: 0 }); skinTo(ok, 'fac/dish', -2.4, CH + 0.2, -1.2, 0.6); ok.done(); }
  function skinTo(S, id, lx, y, lz, ry, tint) { const sk = kit.skins, geo = sk?.RP.geo.get(id); if (!geo) return null; if (!geo.boundingBox) geo.computeBoundingBox(); const [x, z] = C.at(lx, lz), g = new THREE.Group(); sk.part(g, id, 0, -geo.boundingBox.min.y, 0, 0, 1, tint ? new THREE.Color(...tint) : undefined); g.position.set(x, C.y + y, z); g.rotation.y = ry; S.g.add(g); return g; }
  { const b = bad.b, rr = (p, q) => p + rand() * (q - p), sheet = MT.iron2(0x6c6a60), burnt = B.flat(0x171513, 0.95); shell(b, true); bad.gy = (x, z) => (Math.abs(x - cx) < cw / 2 && Math.abs(z - cz) < cd / 2 ? C.y : gy(x, z));
    bad.rubble(cx - 3.2, cz - 2, 2.7, LITE ? 14 : 30, 2.4); bad.rubble(cx - 5.4, cz + 0.6, 2.2, LITE ? 10 : 20, 1.6); bad.rubble(cx - 1, cz - 2.6, 1.5, LITE ? 8 : 14, 1); bad.rubble(cx + 0.2, cz + 5, 1.4, LITE ? 6 : 12, 0.5); bad.rubble(cx - 4.6, cz + 4.6, 1.5, LITE ? 6 : 12, 0.8); b.hit(C, -3.5, 0.5, -2.1, 3.6, 1, 2.6); b.hit(C, -5.6, 0.4, 0.8, 2.6, 0.8, 2.6);
    for (const [x, y, z, rx, ry, rz, w, d] of [[-2.2, 1.35, -0.6, 0.2, 0.5, 0.85, 3.4, 1.2], [-3.4, 1.0, 1.7, -0.5, 1.1, 0.35, 2.6, 1.1], [0.3, 1.75, -2.5, 0.75, 0.1, 0.1, 1.7, 2]]) b.put(C, x, y, z, w, 0.05, d, sheet, { rx, ry, rz });
    for (const [a, q] of [[[-3.6, 2.7, 2.6], [-0.6, 0.15, 0.7]], [[-1.4, 2.8, -3], [0.7, 0.1, -1.2]], [[-4.2, 1.6, -0.4], [-1.4, 0.3, 0.2]]]) b.bar(C, a, q, 0.13, MT.wood(0x3a322a));
    for (let i = 0; i < 26; i++) b.put(C, rr(-3, 4), 0.02 + rr(0, 0.03), rr(-3, 3), rr(0.1, 0.4), 0.02, rr(0.08, 0.3), [MT.trim(), burnt, blockM, inM][i % 4], { ry: rand() * 6, rx: rr(-0.1, 0.1), shadow: false });
    bad.item('office/desk', C, 3.7, 0, 0.35, -HP + 0.12, 0.95, { sy: 0.92 }); bad.item('office/crt', C, 3.1, 0.24, -1.5, 0.8, 0.9, { rz: 1.4 }); bad.item('office/crt', C, 3.8, 0.73, 1, -HP + 0.6, 0.9); bad.item('work/server', C, -0.2, 0.34, -2.2, 0.5, 1, { rx: 1.35 }); bad.item('work/server', C, 0.9, 0, -2.85, 0.1, 1, { rz: 0.09 }); bad.item('office/schair', C, 1.0, 0.24, 1.9, 2, 1, { rz: 1.5 }); bad.item('work/file', C, 2.0, 0.24, -2.4, 0.3, 1, { rz: 1.5 }); bad.item('office/box', C, 3.6, 0, 2.6, 0.4, 1);
    skinTo(bad, 'fac/radio', 2.7, 0.02, 2.5, 0.7); b.put(C, 3.0, 1.0, cd / 2 + 0.55, 1.1, 2.06, 0.05, olive, { ry: 0.9, rx: 0.22 });
    b.put(C, 1.3, CH - 0.32, 0.3, 1.3, 0.05, 0.16, dark, { rz: 0.24 }); b.put(C, 1.3, CH - 0.36, 0.3, 1.2, 0.03, 0.1, burnt, { rz: 0.24, shadow: false });
    const wire = B.flat(0x0f0f0f, 0.8); for (const [x, z, y] of [[2.1, -0.6, 1.5], [0.7, 0.9, 1.75], [3.2, 1.7, 1.9], [-0.4, 0.2, 1.4]]) { b.bar(C, [x, CH, z], [x + 0.08, y + 0.5, z + 0.05], 0.014, wire); b.bar(C, [x + 0.08, y + 0.5, z + 0.05], [x - 0.02, y, z], 0.012, wire); }
    { const F = B.frame(cx - 7.6, cz - 6, 0.2, 0); b.put(F, 0, 0.1, 0, 2.4, 0.8, 2.4, W.slab.mat, { col: true }); const mm = B.flat(0x9a3a2c, 0.7, 0.3), mw = B.flat(0xb8b4ac, 0.7, 0.3); for (let i = 0; i < 6; i++) for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const y0 = i * 0.42, m = i % 2 ? mm : mw; b.bar(F, [p * 0.27 + i * 0.1, 0.4 + i * 1.1 - y0 * i * 0.5, q * 0.27 + i * 2.3], [p * 0.27 + (i + 1) * 0.1, 0.4 + (i + 1) * 1.1 - (y0 + 0.42) * (i + 1) * 0.5, q * 0.27 + (i + 1) * 2.3], 0.055, m); } }
    bad.done(); }
  lamp(cx + 0.4, C.y + CH - 0.14, cz + 0.2, { h: CH, ty: C.y, indoor: true, power: 0.6, dist: 10, angle: 1.52, color: 0xf4e6c4, id: 'comms' }); lamp(cx + 1.9, 2.95, cz + 4.3, { h: 2.95, power: 0.45, color: 0xffc890, id: 'comms' }); put(C, 1.9, 2.9, cd / 2 + 0.6, 0.24, 0.1, 0.24, dark);
  lamp(cx + 1.3, C.y + CH - 0.4, cz + 0.3, { h: CH - 0.4, ty: C.y, indoor: true, power: 0.075, dist: 8, angle: 1.45, color: 0xaebfd6, quiet: true, id: 'wreck' }); lamp(cx - 3.2, 2.3, cz - 1.6, { h: 2.3, ty: 0, indoor: true, power: 0.6, dist: 13, angle: 1.5, color: 0xff7a2c, id: 'fire' });

  // ═════ 서쪽 방벽: 막힘 ↔ 뚫림 ═════
  const wOk = sub(true), wBad = sub(false); wOk.ml.hesco(-46, -4.4, -46, 9.4, 2); wOk.ml.coil(-49.4, -6, -49.4, 11); wOk.done();
  { wBad.rubble(-46.4, -3.4, 2.4, LITE ? 8 : 16, 2.2); wBad.rubble(-46, 8.8, 2.5, LITE ? 8 : 16, 2.2); wBad.rubble(-43.4, 2.2, 1.7, LITE ? 6 : 12, 0.6); const b = wBad.b; for (const [x, z, y, rx, rz] of [[-42.4, 6, 0.5, 0.5, 0.4], [-44, -1, 0.42, 0.2, 1.2], [-48.6, 4.4, 0.4, 1.3, 0.1]]) { const F = b.frame(x, z, rand() * 6, gy(x, z)); b.put(F, 0, y, 0, 1.05, 1.0, 1.05, B.flat(0x5c5440, 0.98), { rx, rz }); } b.hit(b.frame(-46.4, -3.8, 0, 0), 0, 0.8, 0, 2.4, 1.8, 1.8); b.hit(b.frame(-46.2, 9.2, 0, 0), 0, 0.8, 0, 2.4, 1.8, 1.8); wBad.done(); }

  // ═════ 가로등 ═════
  pole(8, 15, 7.2, PI * 0.9, { shadow: true }); pole(-8, -4, 7.2, -2.4, { shadow: true, id: 'west' }); pole(19.6, 27.4, 6.4, -0.6); pole(12.6, 46, 6.6, -2.2); pole(6, -31, 6.6, 0.2); pole(-30.6, 24, 6.8, -HP, { shadow: true }); pole(-32.4, -14.4, 6.8, -HP, { shadow: true, id: 'west' }); pole(-15, 40, 6.4, PI * 0.8); pole(18.4, -23.6, 6.6, 0.4, { shadow: true }); pole(33, 27.6, 5.4, PI); pole(-14.6, -30, 6.4, -0.9); pole(24.4, 9, 6.2, HP); pole(-12.8, 24.6, 6.4, 2.6);

  const rooms = addRooms({ sub, B, RP, lamp, lens, rand, kit, OP, LITE, MT, dark, post, scene });

  // ───── 둘레: 못 넘어가는 벽 ─────
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; for (const [x, z, w, d] of [[x0 - 1, mz, 1, z1 - z0], [x1 + 1, mz, 1, z1 - z0], [mx, z0 - 1, x1 - x0, 1], [mx, z1 + 1, x1 - x0, 1]]) physics.addStaticBox(x, 20, z, w / 2 + 1, 30, d / 2 + 1);
  // ───── 식물 → 땅 ─────
  const free = (x, z, r) => !(x > -58 - r && x < 51 + r && z > -52 - r && z < 56 + r) && !(Math.abs(x - 6) < 8 && z > 40) && !(x < -56 && x > -120 && Math.abs(z + 8) < 46);   // 서쪽 비탈은 비워 둠 (전차 · 적이 보이게)
  const plan = planFlora(T, bio, rand, noise, { roads, places: [], free, waterY: null, zmin: -330 }); shadeFlora(T, plan, physics); T.addCollider(physics); await T.build(scene, { quality, renderer });
  const flora = await new Flora(scene, T, bio, { quality }).build(plan, physics);
  for (const [x, z] of [[-24.6, 9.2], [22.8, 29.4], [-20.6, -7]]) { const s = kt.place('ammo', kt.P.ammoCrate, x, z, rand() * 6); kt.boxCol(s, 0, 0.3, 0, 0.5, 0.3, 0.3); k.footprints.push({ x, z, w: 1, d: 0.6, rot: 0, c: '#e0b021', keep: true }); ctx.interactables.push({ type: 'ammo', pos: new THREE.Vector3(x, s.p.y + 0.5, z) }); }
  kt.finish(); B.finish?.(); ml.finish(); coverTops(scene, bio, new Set([...B.floors, ...kt.B.floors]));

  const inPlay = (x, z) => x > x0 + 1 && x < x1 - 1 && z > z0 + 1 && z < z1 - 1, hide = T.ground(-292, 292);
  const inF = (F, w, d, x, z) => { const c = Math.cos(F.ry), s = Math.sin(F.ry), dx = x - F.x, dz = z - F.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < w / 2 && Math.abs(lz) < d / 2; };
  const floorAt = (x, z) => inF(C, cw, cd, x, z) ? C.y : inF(H, hw, hd, x, z) ? H.y : inF(A, aw, ad, x, z) ? A.y : T.ground(x, z);
  const enter = { type: 'terminal', id: 'comms', pos: new THREE.Vector3(OP.door[0], 1.1, OP.door[1]), enabled: false, label: '통신동 진입', act: '진입' }; ctx.interactables.push(enter);
  const roofC = { x0: cx - cw / 2, x1: cx + cw / 2, z0: cz - cd / 2, z1: cz + cd / 2, h: CH + 0.2 }, dead = new Set(['wreck', 'fire', 'room', 'hall']);
  const story = {
    kit: { chunkGeo: kt.chunkGeo, chunkMat: kt.chunkMat }, nests: [], floorAt, T, OP, hut: H, aid: A, comms: C, rooms, RP, sub, lamps, dead,
    // 통신동 · 서쪽 방벽 · 전기의 상태
    ruin(v) { ok.show(!v); bad.show(v); roofC.h = v ? -1 : CH + 0.2; this.power(!v); }, breach(v) { wOk.show(!v); wBad.show(v); },
    power(v) { for (const id of ['comms', 'west']) dead[v ? 'delete' : 'add'](id); for (const id of ['wreck', 'fire']) dead[v ? 'add' : 'delete'](id); },
    get ruined() { return bad.on; }, get open() { return wBad.on; },
  };
  return {
    spawn: { x: OP.start[0], y: H.y, z: OP.start[1], yaw: HP }, footprints: k.footprints, roads: [], roadLines: roads.lines, mapImage: T.mapImage(LITE_DEV ? 512 : 1024), mapMarks: [], interactables: ctx.interactables, dynamic: [], bound: 300, signs: [], ground: floorAt,
    lamps, lampOk: (l) => !dead.has(l.id), indoor: (p) => p.y > 40, roofs: [roofC, { x0: OP.hut.x - hd / 2, x1: OP.hut.x + hd / 2, z0: OP.hut.z - hw / 2, z1: OP.hut.z + hw / 2, h: 3.2 }, { x0: OP.aid.x - ad / 2, x1: OP.aid.x + ad / 2, z0: OP.aid.z - aw / 2, z1: OP.aid.z + aw / 2, h: 3.4 }],
    zone: { sites: [], drops: [OP.start], exfil: [OP.start], spots: [OP.start], inPlay, grid: [], feat: kt.occ, label: () => '' }, bio, terrain: T, flora, story,
    tick: (dt, cam) => { T.update(cam); flora.update(cam); for (const f of ctx.anim) f(dt, cam); },
    dummySpots: Array.from({ length: LITE_DEV ? 16 : 22 }, (_, i) => ({ p: [-292 + (i % 8) * 1.2, hide, 293 - Math.floor(i / 8) * 1.4], yaw: 0 })),
  };
}
