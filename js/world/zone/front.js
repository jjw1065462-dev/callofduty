// 캠페인 프롤로그 전장: 해로 크릭 계곡
//   남(+z)에서 북(-z)으로 올라가며 싸움: 집결지 → 포탄 구덩이 들판 → 1차 방어선 → 마을 큰길 → 개울 · 다리 → 예비 진지 → 적 지휘소(농장)
//   동 · 서는 숲이 있는 둑이라 못 넘어감. 다리 북쪽의 콘크리트 장벽은 임무 도중 폭파됨(story.block)
import * as THREE from 'three';
import { Kit } from '../kit.js';
import { R } from '../../physics.js';
import { LITE as LITE_DEV } from '../../settings.js';
import { Terrain, TE } from './terrain.js';
import { makeNoise, makeRand, ss, lerp } from './noise.js';
import { planFlora, shadeFlora, Flora } from './flora.js';
import { makeTools } from './tools.js';
import { makeBuild } from './build.js';
import { makeMil } from './mil.js';
import { coverTops } from './cover.js';
import { Roads } from './roads.js';
import { makeWater } from './water.js';
import { Puffs } from './puffs.js';
import { BIOMES } from './biomes.js';
import { tee } from './wild.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

const PI = Math.PI, HP = PI / 2;
export const RECT = { x0: -78, x1: 78, z0: -214, z1: 176 };
export const roadX = (z) => 5 * Math.sin(z / 58) * ss(300, 90, z);          // 큰길 가운데 x
export const creekZ = (x) => -62 + 4.5 * Math.sin(x / 24 + 0.6);            // 개울 가운데 z
const BR = { x: roadX(-62), z0: -74, z1: -49, w: 7.6 };                     // 다리
// 자리 (임무 · 컷신과 함께 씀)
export const FT = {
  start: [2.6, 158], assembly: [0, 128], line1: 44, village: [roadX(4), 4], ambush: [roadX(-4), -6], bridge: BR, block: [roadX(-84), -84],
  reserve: [roadX(-120), -120], gate: [roadX(-148), -148], cp: [4, -186],
};
// 이 맵의 빛: 해 뜰 무렵의 옅은 안개 (평원 하늘 사진)
export const frontBio = () => ({ ...BIOMES.plain, tint: [0xa8a87c, 0x9c9484, 0xaaa69a, 0x8e8878, 0xa09c94], dens: 0.0041, fog: 0x9a9c98, sun: 2.05, sunC: 0xffdcb6, hemi: [0xa9b8c6, 0x6a6250, 1.02], env: 0.92, exp: 1.0, wx: 'mist', treeN: 620, treeGap: 7.5, farTree: LITE_DEV ? 260 : 620, grove: 0.2, bushN: 520, tTint: [0x9c9a70, 0x8c9070], grass: { ...BIOMES.plain.grass, tint: [0xa8a070, 0xb4aa7c], d: 1.05, h: 1 } });

export async function buildFront(scene, physics, M, kit, { seed = 5150, bio, renderer, quality }) {
  const LITE = LITE_DEV, rand = makeRand(seed), noise = makeNoise(seed), T = new Terrain(bio, noise), { x0, x1, z0, z1 } = RECT;
  const h0 = (x, z) => 4 + 1.5 * noise.fbm(x / 90, z / 90, 3) + 0.45 * noise.fbm(x / 26 + 7, z / 26, 2);
  // 계곡: 가운데 폭 150m 는 완만, 양쪽은 높아지는 둑
  const hgt = (x, z) => { const e = Math.max(0, Math.abs(x) - 60 - 6 * noise.n(z / 34, x > 0 ? 3 : 9)); return h0(x, z) + 13 * ss(0, 78, e) * (0.8 + 0.4 * noise.n(x / 60, z / 60)) + 2.4 * ss(-96, -190, z); };
  for (let j = 0; j < T.H.length; j++) { const n = Math.round(Math.sqrt(T.H.length)), x = (j % n) * 2.5 - TE, z = Math.floor(j / n) * 2.5 - TE; T.H[j] = hgt(x, z); }
  T.outer = (x, z) => { const e = Math.max(Math.abs(x), Math.abs(z)) - TE; return hgt(x, z) * (1 - 0.2 * ss(0, 300, e)) + ss(0, 420, e) * 46 * (0.25 + 0.9 * noise.ridge(x / 420 + 3, z / 420, 3) ** 1.6); };

  // ───── 길 ─────
  const roads = new Roads(T, rand, { bound: 330, zmin: -330 }), pts = []; for (let z = 338; z >= -170; z -= 3) pts.push([roadX(z), z]); roads.lines.push({ pts, w: 7.2, kind: 'road' });
  const lane = (p, w = 3.8) => { const o = []; for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 3)); for (let k = 0; k < n; k++) o.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]); } o.push(p[p.length - 1]); roads.lines.push({ pts: o, w, kind: 'track' }); };
  lane([[roadX(136), 136], [-18, 134], [-36, 128]]); lane([[roadX(14), 14], [-26, 13], [-46, 6], [-48, -30], [-30, -44]]); lane([[roadX(-4), -4], [30, -5], [48, -14], [46, -40]]); lane([[roadX(-168), -168], [-6, -174], [-22, -178]]); lane([[roadX(-168), -168], [14, -172], [28, -170]]); lane([[roadX(-112), -112], [-24, -116], [-44, -126]]);
  roads.carve();

  // ───── 큰 땅 모양: 개울 · 참호 · 집터 · 구덩이 ─────
  const Yb = T.pad(BR.x, -45, 5, 6); T.pad(BR.x, -78, 5, 6, Yb);
  const bed = Yb - 3, wy = bed + 0.42; T.each(0, -62, 345, (k, x, z) => { const d = Math.abs(z - creekZ(x)), y = bed + 0.25 * noise.n(x / 7, z / 7); T.H[k] = lerp(Math.min(T.H[k], y), T.H[k], ss(3.2, 10.5, d)); });
  T.waterY = wy;
  const cut = (p, depth, w) => { for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 1.6); for (let q = 0; q <= n; q++) mark(lerp(ax, bx, q / n), lerp(az, bz, q / n), depth, w); } }, dug = new Map(), mark = (x, z, dp, w) => T.each(x, z, w + 1.5, (k, px, pz) => { const v = dp * (1 - ss(w * 0.35, w, Math.hypot(px - x, pz - z))); if (v > (dug.get(k) || 0)) dug.set(k, v); });
  cut([[-58, 48], [-40, 45], [-24, 47], [-9, 43]], 1.3, 3.6); cut([[13, 43], [28, 46], [44, 42], [58, 46]], 1.3, 3.6); cut([[-40, 45], [-36, 34]], 1, 3); cut([[44, 42], [40, 31]], 1, 3);   // 1차 방어선 참호
  cut([[-40, -122], [-24, -118], [-12, -121]], 1.2, 3.4); cut([[8, -119], [26, -123], [42, -118]], 1.2, 3.4);                                                                                       // 예비 진지 참호
  for (const [k, v] of dug) T.H[k] -= v;
  const holes = [[-13, 110, 3.4], [12, 104, 3], [-28, 98, 3.8], [27, 92, 3.6], [-9, 88, 2.8], [9, 80, 3.6], [-24, 78, 3.2], [38, 77, 3], [-40, 86, 3], [20, 66, 3], [-14, 64, 3.4], [-34, 63, 3], [42, 60, 3], [6, 60, 2.6], [-48, 104, 3.4], [47, 106, 3.4], [16, 12, 2.8], [-9, -26, 2.8], [30, -30, 3.2], [-36, 22, 3], [-26, -92, 3.2], [16, -96, 3.4], [-10, -104, 3], [34, -106, 3.2], [-44, -106, 3], [24, -136, 3.2], [-20, -138, 3.4], [-46, -146, 3]];
  for (const [x, z, r] of holes) T.bump(x, z, r * 1.25, -r * 0.4, { rim: r * 0.14 });

  // ───── 그림판 ─────
  T.variation((x, z) => 0.5 + 0.62 * noise.fbm(x / 46 + 30, z / 46 + 12, 3)); roads.paint();
  for (const [x, z, r] of holes) { T.paint2(x, z, r * 1.9, 3, 255, 0.85); T.paint1(x, z, r * 1.6, 1, 235, 0.7); }
  for (const [ax, az, bx, bz] of [[-58, 48, -40, 45], [-40, 45, -24, 47], [-24, 47, -9, 43], [13, 43, 28, 46], [28, 46, 44, 42], [44, 42, 58, 46], [-40, -122, -24, -118], [-24, -118, -12, -121], [8, -119, 26, -123], [26, -123, 42, -118]]) for (let t = 0; t <= 1; t += 0.08) { const x = lerp(ax, bx, t), z = lerp(az, bz, t); T.paint1(x, z, 4, 1, 255, 0.5); T.paint2(x, z, 3.6, 3, 255, 0.5); }
  T.rect(1, roadX(-6), -6, 40, 74, 0, 1, 120, 8); T.rect(2, roadX(-6), -6, 34, 70, 0, 3, 90, 6); T.rect(1, 2, -184, 66, 52, 0, 1, 170, 8); T.rect(2, 2, -184, 60, 46, 0, 3, 110, 6); T.rect(1, 0, 146, 40, 40, 0, 1, 130, 8);
  { const s = T.S, k = 2 * TE / s; for (let j = 0; j < s; j++) { const z = (j + 0.5) * k - TE; if (z < -90 || z > -34) continue; for (let i = 0; i < s; i++) { const x = (i + 0.5) * k - TE; const h = T.ground(x, z), w = ss(wy + 0.7, wy + 0.1, h), o = (j * s + i) * 4; T.m2[o + 2] = Math.max(T.m2[o + 2], w * 235); if (h < wy + 0.9) T.m2[o + 3] = Math.max(T.m2[o + 3], 200 * ss(wy + 0.9, wy + 0.5, h)); } } }

  const gy = (x, z) => T.ground(x, z), k = new Kit(scene, physics, M), kt = makeTools({ scene, physics, k, L: kit.lib, kit, rand, gy, LITE, bio });
  kt.scorch = (x, z, r) => T.paint2(x, z, r, 3, 255, 0.7);
  const ctx = { RAPIER: R, scene, physics, k, kit, T, bio, rand, noise, roads, places: [], kt, gy, LITE, set: null, RUIN: 0.6, flat: false, signs: 14, lots: [], interactables: [], lamps: [], spotsOpen: [], sites: [], marks: [], anim: [] };
  const B = ctx.bd = makeBuild(ctx), { MT, put, cyl, bar } = B, ml = makeMil(ctx), { hesco, coil, hedgehog, nest, camo, skin, tline, wallLow, fence } = ml, W = kt.WM, puffs = new Puffs();
  const OL = [0.5, 0.54, 0.4], conc = MT.conc(0xb4b0a6), boards = MT.planks(0x9c8c74), many = (key, L) => { for (const [x, z, r = rand() * 6] of L) kt.prop(key, x, z, r); };
  const burn = (x, z, y = 0.8, s = 1.3, h = 16) => { puffs.fire(x, gy(x, z) + y, z, { s, n: LITE ? 3 : 5 }); puffs.smoke(x, gy(x, z) + y + 0.8, z, { h, s0: 1.4, s1: 7, n: LITE ? 6 : 10, a: 0.42 }); };

  // 무너진 건물 잔해: 사진 재질의 돌무더기 + 부러진 널빤지 · 벽돌 · 콘크리트 조각 · 철근 (이야기 맵 전용, 마을과 농장의 집도 이것을 씀)
  const rubTx = (f, c) => { const t = new THREE.TextureLoader().load(new URL(`../../../assets/bio/ground/${f}`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (c) t.colorSpace = THREE.SRGBColorSpace; return t; }, rubM = new THREE.MeshStandardMaterial({ map: rubTx('rubble.webp', true), normalMap: rubTx('rubble_n.jpg'), roughness: 0.96, color: 0xb9b0a2 }), brk = [MT.brick(0xc8b0a4), MT.brick(0x9a8074)], tim = [MT.planks(0x8c7c66), MT.planks(0x5c5246), MT.siding(0xa9aa9a)], blockM = [MT.conc(0xa9a498), MT.conc(0x8b867b)], ironM = B.flat(0x4a2e20, 0.75);
  kt.rubble = (x, z, r, n, hMax = 1.4) => {
    const Hm = hMax * 0.42, seg = LITE ? 14 : 22, rings = LITE ? 4 : 6, P = [], U = [], I = [], ph = rand() * 60, top = (a, d) => { const e = 1 + 0.2 * Math.sin(a * 3 + ph) + 0.1 * Math.sin(a * 7 + ph * 2), k = clamp(1 - d / e, 0, 1); return Hm * (k * k * (3 - 2 * k)) * (1 + 0.5 * noise.n((Math.cos(a) * d * r) * 0.9 + ph, (Math.sin(a) * d * r) * 0.9)) + 0.16 * k * noise.n(Math.cos(a) * d * r * 2.7, Math.sin(a) * d * r * 2.7 + ph); };
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const d = i / rings * 1.22, a = j / seg * 6.2832, px = x + Math.cos(a) * d * r, pz = z + Math.sin(a) * d * r, y = gy(px, pz) + top(a, d) + (i === rings ? -0.12 : 0.012); P.push(px, y, pz); U.push(px / 2.3, pz / 2.3); if (i < rings && j < seg) { const q = i * (seg + 1) + j, w = q + seg + 1; I.push(q, q + 1, w, q + 1, w + 1, w); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); kt.B.add(g, new THREE.Matrix4(), rubM, true); T.paint2(x, z, r * 1.5, 1, 220, 0.55);
    const F = B.frame(x, z, 0, 0), at = (m) => { const a = rand() * 6.2832, d = Math.sqrt(rand()) * m; return [Math.cos(a) * d * r, Math.sin(a) * d * r, gy(x + Math.cos(a) * d * r, z + Math.sin(a) * d * r) + top(a, d)]; }, rr = (a, b) => a + rand() * (b - a), pk = (L) => L[Math.floor(rand() * L.length)];
    for (let i = 0; i < n * 0.7; i++) { const [a, c, y] = at(1.05), w = rr(0.18, 0.62); put(F, a, y + w * 0.12, c, w, w * rr(0.3, 0.6), w * rr(0.5, 1.1), pk(blockM), { rx: rr(-0.6, 0.6), ry: rand() * 6, rz: rr(-0.6, 0.6) }); }
    for (let i = 0; i < n * 1.6; i++) { const [a, c, y] = at(1.25); put(F, a, y + 0.03, c, 0.2, 0.065, 0.095, pk(brk), { rx: rr(-0.4, 0.4), ry: rand() * 6, rz: rr(-0.5, 0.5), shadow: false }); }
    for (let i = 0; i < n * 0.5; i++) { const [a, c, y] = at(0.95), L = rr(0.7, 2.3); put(F, a, y + 0.1, c, L, 0.035, rr(0.1, 0.2), pk(tim), { rx: rr(-0.25, 0.25), ry: rand() * 6, rz: rr(-0.42, 0.42) }); }
    for (let i = 0; i < n / 7; i++) { const [a, c, y] = at(0.7); put(F, a, y + 0.12, c, 0.14, rr(1.2, 2.6), 0.14, pk(tim), { rx: rr(0.9, 1.5), ry: rand() * 6 }); const [d, e, f] = at(0.6); put(F, d, f + 0.3, e, 0.018, rr(0.5, 1.1), 0.018, ironM, { rx: rr(-0.7, 0.7), rz: rr(-0.7, 0.7), shadow: false }); }
  };

  // ═════ A. 집결지 ═════
  skin('fac/apc', -9, 150, PI + 0.06, { map: '#4d523c', tint: OL }); skin('fac/apc', 12.5, 142, PI - 0.1, { map: '#4d523c', tint: OL }); skin('cars/pickup', -10, 163, 0.04, { map: '#5c5a48', tint: OL });
  skin('fac/tent', -26, 136, HP, { map: '#5c5f45' }); skin('fac/tent', -26, 145, HP, { map: '#5c5f45' }); camo(-35, 128, 9, 7, 3.2, 0.1); skin('fac/genset', -20, 128.5, 0, { tint: OL }); skin('fac/trailer', 20, 150, HP + 0.1, { tint: OL }); many('ammoCrate', [[-7.2, 156.5, 0.2], [-7.6, 157.4, 0.1], [6.2, 156.6, 0.3], [-33.5, 127, 0], [-36, 128.6, 1]]);
  many('drumPallet', [[-24, 152, 0], [-22.4, 152.2, 0.1]]); many('cargoPallet', [[-36, 137, 0.2], [-36.2, 139.6, 0]]); many('crate', [[16.5, 157, 0.2], [17.6, 158, 0.5]]);
  hesco(-30, 118, -9, 116.5); hesco(9, 116.5, 32, 118.5); coil(-52, 114, -32, 115.5); coil(34, 116, 52, 113.5); many('sandbags', [[-7.4, 118.6, HP], [7.8, 118.4, HP], [-12, 114.6, 0], [13.6, 114.8, 0]]);
  // ═════ B. 들판: 엄폐물이 10–15m 마다 ═════
  kt.wreck(roadX(98) + 0.6, 98, 0.35, true); burn(roadX(98) + 0.4, 97, 1.2, 1.5, 22); kt.wreck(-19, 92, 1.9, false); kt.wreck(31, 82, 2.4, true); kt.car(17.5, 98, 0.9, true); kt.car(-33, 74, 2.1, true); burn(-33, 74, 0.8, 1.1, 13);
  wallLow(-46, 96, -34, 93); wallLow(-31, 90, -20, 87); wallLow(18, 88, 29, 87); wallLow(37, 90, 50, 93.5); wallLow(-22, 71, -12, 69.6); wallLow(12, 73, 24, 73.6); wallLow(-50, 74, -41, 72.6); wallLow(40, 70, 52, 68.6);
  B.logs(-10, 101, 0.4, { n: 4, L: 4.6, r: 0.27 }); B.logs(23, 78, 1.3, { n: 4, L: 4.6, r: 0.27 }); for (const [x, z, r] of [[-39, 99, 0.4], [-37.2, 100.4, 1.2], [44, 99, 0.2], [46, 97.6, 1.4], [-5.5, 84.5, 0.9], [11, 91.5, 0.2], [-27, 66, 1], [33, 68, 0.6], [-44, 66, 0.3]]) B.bale(x, z, r);
  many('sandbags', [[-7.2, 106.5, 0.1], [7.6, 90.6, -0.1], [-15, 82, 0.1], [4.6, 74.5, 0], [30, 62, 0], [-30, 58, 0.1]]); for (const [x, z] of [[-5, 58], [-1.8, 57], [2.2, 57.6], [6.6, 58.4], [-12, 59], [14, 59.4]]) hedgehog(x + roadX(z), z);
  coil(-60, 55, -40, 53.4); coil(-36, 53.6, -17, 53.8); coil(-13, 52.8, -7, 52.4); coil(12, 52.4, 25, 53.6); coil(29, 53.2, 46, 51.4); coil(50, 51.8, 62, 53.6);
  B.poles([[-13, 168, 0], [-12, 140, 0], [-10.5, 112, 0], [-9, 84, 0, true], [-7, 56, 0], [-12, 30, 0]].map(([x, z, a, d]) => [x, z, a, d]));
  // ═════ C. 1차 방어선 ═════
  nest(-23, 48.4, 0); nest(24.5, 48, 0); nest(-46, 47.8, 0.15, { gun: false }); nest(49, 47.6, -0.15, { gun: false }); nest(roadX(38) - 6.4, 38.5, 0.1); nest(roadX(38) + 6.6, 38.5, -0.1, { gun: false });
  for (const [a, b, c, d] of [[-58, 49.6, -49, 48.4], [-42, 47.4, -28, 48.8], [-19, 47.6, -11, 45.6], [14, 45.4, 21, 46.8], [28.5, 47.8, 43.5, 45.2], [53, 46.6, 59, 48.2]]) { const n = Math.round(Math.hypot(c - a, d - b) / 2.1), ry = Math.atan2(-(d - b), c - a); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; kt.prop('sandbags', lerp(a, c, t), lerp(b, d, t), ry + (rand() - 0.5) * 0.1); } }
  skin('fac/tent', -34, 29, 0.3, { map: '#6a6248' }); many('ammoCrate', [[-30, 32, 0.4], [33, 33, 1], [-10, 36, 0.2]]); many('crate', [[-31.4, 31, 0.1], [36, 31, 0.6], [37.2, 31.6, 0]]); many('jersey', [[roadX(41) - 2.2, 41.4, 0.1], [roadX(41) + 2.4, 40.4, -0.15]]); camo(38, 28.5, 7, 6, 2.9, 0.2);
  // ═════ D. 마을 큰길 (매복) ═════
  const sid = (t) => MT.siding(t), hs = (x, z, ry, o) => B.house(x, z, ry, { wall: sid(0xd8d4c4), roof: MT.shingle(0x8c8478), trim: B.flat(0xc4c0b2, 0.85), map: '#9c968a', ...o }), shopF = (w) => [{ s: w * 0.24, w: w * 0.32, y: 0.55, h: 1.95, kind: 'shop' }, { s: w * 0.5, w: 1.5, y: 0, h: 2.3, kind: 'door' }, { s: w * 0.77, w: w * 0.3, y: 0.55, h: 1.95, kind: 'shop' }];
  const shop = (x, z, ry, name, col, o = {}) => { const w = o.w || 12, F = hs(x, z, ry, { w, d: 9, h: 3.4, flat: true, roof: MT.tar(), wall: MT.brick(0xd8ccc0), front: shopF, ...o }); B.sign(F, 0, 3.05, 4.62, w * 0.62, 0.62, name, col); return F; };
  hs(-15.5, 21, HP, { w: 10.5, d: 8, st: 2, ruin: 0.55, porch: true }); shop(-15.5, 6.5, HP, 'DINER', '#23415c', { ruin: 0.35 }); hs(-15.5, -9.5, HP, { w: 11, d: 8.4, wall: sid(0xb8c0b4), ruin: 0.75 });
  shop(17, 22, -HP, 'MARKET', '#6a2a24', { w: 13, st: 2, ruin: 0.3 }); hs(16.5, 6.5, -HP, { w: 10.5, d: 8, wall: sid(0xc8b898), ruin: 0.95 }); shop(16, -13.5, -HP, 'HARDWARE', '#4a5a2c', { w: 12, ruin: 0.4 });
  hs(-36, 13, HP, { w: 10, d: 8, wall: sid(0xc4b4a0), enter: false, ruin: 0.2 }); hs(38, 11, -HP, { w: 10, d: 8, wall: sid(0xbcc4c4), ruin: 0.6 }); hs(36, -22, -HP, { w: 10, d: 7.6, enter: false, wall: sid(0xd0c4a8), ruin: 0.3 }); hs(-37, -7, HP, { w: 9.5, d: 7.6, wall: sid(0xa8ac9c), ruin: 0.85 });
  { // 교회: 본당 + 종탑
    const wm = sid(0xe4e0d4), F = B.shed(-22, -31, HP - 0.06, { w: 9, d: 15, h: 4.6, rise: 4.2, wall: wm, roof: MT.shingle(0x7c7670), door: 2, ruin: 0.45, map: '#c8c4b8' }), G = { ...F, at: (a, b) => F.at(a, b + 9.1) };
    for (const s of [-1, 1]) B.wall(G, -1.7, s * 1.6, 1.7, s * 1.6, { h: 9, t: 0.16, mat: wm, side: -s, open: [{ s: 1.7, w: 1.5, y: 0, h: 2.6, kind: 'gap' }, { s: 1.7, w: 1, y: 6.3, h: 1.6, kind: 'win', st: 'board' }] }); for (const s of [-1, 1]) B.wall(G, s * 1.62, -1.5, s * 1.62, 1.5, { h: 9, t: 0.16, mat: wm, side: s, open: [{ s: 1.5, w: 1, y: 6.3, h: 1.6, kind: 'win', st: 'board' }] });
    put(G, 0, 9.1, 0, 3.9, 0.22, 3.7, MT.trim()); cyl(G, 0, 11.7, 0, 2.5, 0.05, 5, MT.shingle(0x7c7670), 4, { ry: PI / 4 }); for (const [x, z] of [[-33, -42], [-30.5, -42.6], [-28, -42], [-33.4, -45], [-30.6, -45.4], [-27.8, -45], [-36, -43]]) put(B.frame(x, z, rand() - 0.5), 0, 0.42, 0, 0.65, 1, 0.16, MT.stone(), { col: true, rx: (rand() - 0.5) * 0.2 }); }
  B.shed(17.5, -34, -HP, { w: 9, d: 12, h: 3.8, wall: MT.iron(0xc0b4a0), door: 4, ruin: 0.35 }); B.tower(-49, 20, 'water');
  kt.bus(roadX(-12) + 3.1, -13, 1.05, true); kt.car(roadX(16) - 2.6, 17, 0.2, true); kt.car(roadX(2) + 3.6, 1.5, 2.9, true); kt.car(roadX(-24) - 3, -25, 0.7, true); kt.wreck(roadX(-34) + 1.2, -36, 0.5, false); burn(roadX(2) + 3.6, 1.5, 0.8, 1.2, 15); burn(-16, -9, 2.4, 1.6, 20); burn(38, 11, 2.2, 1.6, 20);
  many('jersey', [[roadX(26) - 3.2, 27, 0.2], [roadX(10) - 3.6, 9.5, 0.9], [roadX(-20) + 3.6, -21, 0.1]]); many('sandbags', [[roadX(26) + 3, 26.4, 0], [roadX(-28) - 2.2, -30, 0], [roadX(-28) + 0.2, -30.2, 0], [-28, 3.6, HP], [29, -2.4, 0], [27, -31, HP]]); many('dumpster', [[-22.6, 13.8, HP], [23.4, 15.4, HP]]); many('trashCan', [[-9.4, 12.4, 0], [10.4, 14.8, 0], [9.8, -5.4, 1]]);
  kt.rubble(roadX(6) - 5.4, 14, 2.6, LITE ? 8 : 16, 1.2); kt.rubble(roadX(0) + 7, 11, 3, LITE ? 10 : 20, 1.4); kt.rubble(roadX(-18) - 6, -17, 2.8, LITE ? 8 : 16, 1.3); kt.rubble(8, -25, 2.4, LITE ? 6 : 14, 1.1);
  fence([[-30, 22], [-43, 22], [-43, 17]]); fence([[30, 20], [44, 20], [44, 4]]); fence([[-29, -14], [-42, -14]]); fence([[30, -13], [43, -13]]); wallLow(-14, -44, -5 + roadX(-44), -44.6, 0.9, 0); wallLow(6 + roadX(-44), -44.4, 26, -43.4, 0.9, 0.1); wallLow(32, -41, 46, -43, 0.9, 0.1);
  B.poles([[9.6, 30, 0], [10.8, 4, 0], [9, -22, 0, true], [7.4, -44, 0]]);
  // ═════ E. 개울 · 다리 · 북쪽 둑 ═════
  { const F = B.frame(BR.x, (BR.z0 + BR.z1) / 2, 0, Yb), L = BR.z1 - BR.z0; put(F, 0, -0.32, 0, BR.w, 0.6, L, conc, { col: true }); put(F, 0, -0.005, 0, BR.w - 1, 0.02, L, MT.road(0xc4bfb4), { shadow: false, col: true });
    const seam = B.flat(0x2a2825, 0.95), dirt = MT.conc(0x7c705c), old = MT.road(0x8d8981); for (const z of [-L / 2 + 0.5, -5, 5, L / 2 - 0.5]) put(F, 0, 0.004, z, BR.w - 1, 0.006, 0.09, seam, { shadow: false }); for (const s of [-1, 1]) put(F, s * (BR.w / 2 - 0.62), 0.003, 0, 0.34, 0.01, L, dirt, { shadow: false }); for (const [x, z, w, d, a] of [[-1.2, 2.2, 1.7, 2.6, 0.04], [1.6, -7.6, 1.3, 1.9, -0.05], [0.4, 9, 2.1, 1.2, 0.02]]) put(F, x, 0.0035, z, w, 0.006, d, old, { shadow: false, ry: a });   // 아스팔트 · 이음매 · 때운 자국 · 가장자리에 쌓인 흙
    for (const s of [-1, 1]) { put(F, s * (BR.w / 2 - 0.16), 0.42, 0, 0.32, 0.86, L, conc, { col: true }); put(F, s * (BR.w / 2 - 0.16), 0.88, 0, 0.44, 0.1, L + 0.1, conc); for (const z of [-L / 2, 0, L / 2]) put(F, s * (BR.w / 2 - 0.16), 0.55, z, 0.5, 1.1, 0.6, conc); }
    for (const z of [-5, 5]) { put(F, 0, -2.2, z, BR.w - 0.8, 3.6, 0.9, conc, { col: true }); put(F, 0, -0.75, z, BR.w + 0.2, 0.3, 1.2, conc); } for (const s of [-1, 1]) for (const z of [-L / 2 + 0.6, L / 2 - 0.6]) put(F, s * (BR.w / 2 + 0.6), -1, z, 1.8, 2.2, 0.5, conc, { col: true, ry: s * (z > 0 ? -0.6 : 0.6) });
    k.footprints.push({ x: BR.x, z: (BR.z0 + BR.z1) / 2, w: BR.w, d: L, rot: 0, c: '#8a867c' }); }
  { const F = B.lot(-18, -81, 0.12, 9, 7), m = MT.conc(0xa8a498), wl = (a, b, c, d, side, open) => B.wall(F, a, b, c, d, { h: 2.5, t: 0.5, mat: m, side, open, trim: m }); B.slab(F, -4.5, -3.5, 4.5, 3.5, 0, 0.3, W.slab.mat);   // 벙커 (총안이 개울 쪽)
    wl(-4.5, 3.25, 4.5, 3.25, -1, [{ s: 2.4, w: 2.4, y: 1.0, h: 0.62, kind: 'gap' }, { s: 6.6, w: 2.4, y: 1.0, h: 0.62, kind: 'gap' }]); wl(-4.5, -3.25, 4.5, -3.25, 1, [{ s: 2, w: 1.6, y: 0, h: 2.1, kind: 'gap' }, { s: 7, w: 1.6, y: 0, h: 2.1, kind: 'gap' }]); wl(-4.25, -3, -4.25, 3, -1, []); wl(4.25, -3, 4.25, 3, 1, [{ s: 3, w: 1.8, y: 1.0, h: 0.62, kind: 'gap' }]);
    put(F, 0, 2.8, 0, 9.8, 0.6, 7.8, m, { col: true }); for (const s of [-2.5, 2.5]) B.sill(F, s, -4.2, PI, 1.5); k.footprints.push({ x: F.x, z: F.z, w: 9.8, d: 7.8, rot: 0.12, c: '#8c8a80' }); kt.occ.push({ x: F.x, z: F.z, r: 6, t: 'bunker' }); }
  nest(13.5, -77, 0.05); nest(33, -78, -0.1, { gun: false }); nest(-42, -80, 0.2, { gun: false }); coil(-34, -72.6, -26, -73); coil(20, -72, 30, -72.6); many('sandbags', [[-10.6, -77.4, 0], [6.4 + BR.x, -76.6, 0], [22, -80, 0], [-28, -80, 0]]);
  many('jersey', [[BR.x - 1.6, -57, 0.3], [BR.x + 1.9, -66, -0.2]]); hedgehog(BR.x + 1.8, -51.5); hedgehog(BR.x - 2, -72.6);
  // 콘크리트 장벽: 길 자리 석 장(폭파됨) + 양쪽은 흙 방벽
  const [bx0, bz0] = FT.block; hesco(bx0 - 7.6, bz0, bx0 - 27, bz0 - 2, 2); hesco(bx0 + 7.6, bz0, bx0 + 26, bz0 - 2, 2); hesco(bx0 + 26, bz0 - 2, bx0 + 27, bz0 - 14, 2);
  const block = new THREE.Group(), blockCol = []; for (const s of [-1, 0, 1]) { const x = bx0 + s * 4.98, y = gy(x, bz0), m = new THREE.Mesh(tee(), W.barrier.mat); m.position.set(x, y - 0.12, bz0); m.castShadow = m.receiveShadow = true; block.add(m); blockCol.push(physics.world.createCollider(R.ColliderDesc.cuboid(2.5, 1.85, 0.32).setTranslation(x, y + 1.7, bz0))); } scene.add(block); block.traverse(o => (o.userData.dyn = o.userData.noCull = true));
  many('sandbags', [[bx0 - 3, bz0 - 1.6, 0], [bx0 + 3, bz0 - 1.6, 0]]);
  // ═════ F. 예비 진지 ═════
  kt.wreck(roadX(-100) - 1.6, -100, 0.7, true); kt.wreck(29, -98, 2, false); kt.wreck(-33, -101, 0.2, true); burn(-33, -101, 1.2, 1.4, 18); wallLow(-24, -100, -14, -98.6); wallLow(14, -103, 26, -104.4); wallLow(-50, -112, -40, -110); wallLow(38, -110, 50, -112); B.logs(8, -108, 0.3, { n: 4, L: 4.6 }); B.logs(-37, -96, 1.2, { n: 4, L: 4.6 }); B.logs(-9, -112, 1.5, { n: 3, L: 4 });
  nest(-24, -115, 0); nest(23.5, -118.6, 0); nest(roadX(-126) + 6.2, -126, 0, { gun: false }); for (const [a, b, c, d] of [[-41, -119.4, -29, -117], [-19, -116.6, -12, -118.4], [9, -116.6, 18.5, -119.4], [28.5, -120.2, 42, -115.6]]) { const n = Math.round(Math.hypot(c - a, d - b) / 2.1), ry = Math.atan2(-(d - b), c - a); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; kt.prop('sandbags', lerp(a, c, t), lerp(b, d, t), ry + (rand() - 0.5) * 0.1); } }
  skin('fac/tent', -46, -127, 0.2, { map: '#6a6248' }); skin('fac/tent', 34, -130, -0.3, { map: '#6a6248' }); camo(-34, -130, 8, 6, 2.9, 0.1); skin('fac/apc', -34, -130, 0.1, { map: '#544f42', tint: OL }); many('ammoCrate', [[-41, -125, 0], [30, -127, 0.4], [6, -128, 1]]); many('drumPallet', [[39, -127, 0], [40.6, -127.4, 0.1]]);
  for (const [x, z] of [[-3, -133], [3.4, -134], [-8, -134]]) hedgehog(roadX(z) + x, z); coil(-32, -138, -14, -136.4); coil(15, -138, 33, -139); wallLow(-30, -143.4, -18, -142.6); many('sandbags', [[12, -141, 0], [-12, -141, 0], [22, -144, 0], [-40, -138, 0.1]]);
  // ═════ G. 적 지휘소 (농장) ═════
  const gx = FT.gate[0]; hesco(gx - 6, -148, -40, -150); hesco(gx + 6, -148, 40, -151); hesco(-40, -150, -44, -178); hesco(40, -151, 43, -178); tline(-44, -180, -42, -200); tline(43, -180, 42, -200); tline(-42, -204, 42, -204); B.tower(gx - 9, -151, 'look'); B.tower(gx + 26, -154, 'look'); many('sandbags', [[gx - 4.2, -147, HP], [gx + 4.2, -147, HP]]);
  const HQ = hs(FT.cp[0], FT.cp[1], 0, { w: 15, d: 10, st: 2, h: 3.1, ruin: 0, porch: true, wall: sid(0xc8c4b0), chimney: true, map: '#a49c88' });
  B.shed(-24, -188, HP, { w: 12, d: 17, h: 5, rise: 3.4, wall: sid(0x9c5040), roof: MT.iron2(0x8c847c), door: 4.4, ruin: 0.1, map: '#7a4a3c' }); B.silo(-33, -168, { r: 2.5, h: 11 }); B.silo(-27.4, -167, { r: 2.5, h: 9.5 }); B.shed(28, -184, -HP, { w: 8, d: 12, h: 3.4, wall: MT.iron(), door: 3.4, ruin: 0 }); B.mast(17, -196, { h: 30 });
  skin('fac/trailer', 16.4, -174.6, 0.2, { tint: OL }); skin('fac/tent', 29, -160, HP, { map: '#6a6248' }); skin('fac/tent', -12, -160, 0.1, { map: '#6a6248' }); camo(12, -160, 8, 6.4, 3, 0.05); skin('fac/genset', 21, -178, HP, { tint: OL }); skin('cars/van', -7, -174, 0.5, { map: '#3a3c3e' }); skin('cars/pickup', -11.6, -171, 0.35, { map: '#4c4a40', tint: OL }); skin('cars/pickup', 33, -170, 1.2, { map: '#4c4a40', tint: OL });
  many('ammoCrate', [[10.4, -160, 0], [13, -161, 0.3], [-14, -181, 1]]); many('crate', [[13.6, -158.6, 0], [22, -190, 0.4], [-15, -183, 0.2]]); many('sandbags', [[-3.4, -177, 0], [11.6, -176.6, 0], [-9, -166, 0.2], [6.4, -166.6, 0], [20, -168, 0.4], [-20, -174, HP], [-24, -157, 0]]); many('cargoPallet', [[-18, -199, 0], [24, -199, 0.1]]); many('drumPallet', [[36, -194, 0.1], [-37, -174, 0]]); many('barrelRust', [[-16, -178, 0], [34, -178, 0]]); wallLow(-20, -162.5, -14, -163.6, 0.9, 0);
  B.poles([[-12, -92, 0, true], [-11, -120, 0], [-10, -146, 0], [-6, -168, 0.4]]);
  { const F = B.frame(FT.cp[0], FT.cp[1], 0, HQ.y); put(F, 3.6, 0.86, -2.6, 2.4, 0.07, 1.1, MT.wood(0x8c7458), { col: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) put(F, 3.6 + a * 1.05, 0.42, -2.6 + b * 0.42, 0.07, 0.84, 0.07, MT.wood(0x8c7458)); skin('fac/radio', FT.cp[0] + 5.6, FT.cp[1] - 3.4, PI, { dy: 0.1, col: false, tilt: 0 }); }

  // ───── 둘레: 못 넘어가는 벽 ─────
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const [x, z, w, d] of [[x0 - 1, cz, 1, z1 - z0], [x1 + 1, cz, 1, z1 - z0], [cx, z0 - 1, x1 - x0, 1], [cx, z1 + 1, x1 - x0, 1]]) physics.addStaticBox(x, 20, z, w / 2 + 1, 40, d / 2 + 1);
  puffs.smoke(-150, 8, -60, { h: 60, s0: 6, s1: 30, n: 8, a: 0.4, lean: [30, 6] }); puffs.smoke(120, 8, -150, { h: 70, s0: 6, s1: 34, n: 8, a: 0.42, lean: [34, 8] }); puffs.smoke(170, 8, 60, { h: 52, s0: 5, s1: 26, n: 7, a: 0.35, lean: [28, 6] }); puffs.build(scene);
  // ───── 식물 → 땅 ─────
  const inside = (x, z) => x > x0 && x < x1 && z > z0 && z < z1, free = (x, z, r) => { if (!inside(x, z)) return !(Math.abs(x) < 9 && z > 0); if (kt.blockedBy(x, z, r + 0.6)) return false; if (Math.abs(x) < 24 + r && z < 32 && z > -46) return false; if (Math.abs(x) < 46 && z < -146) return false; if (Math.abs(x) < 38 && z > 118) return false; return !k.footprints.some(f => { const c = Math.abs(Math.cos(f.rot || 0)), s = Math.abs(Math.sin(f.rot || 0)); return Math.abs(f.x - x) < (c * f.w + s * f.d) / 2 + r && Math.abs(f.z - z) < (s * f.w + c * f.d) / 2 + r; }); };
  const plan = planFlora(T, bio, rand, noise, { roads, places: [], free, waterY: wy, zmin: -330 }); plan.trees = plan.trees.filter(t => !inside(t.x, t.z) || Math.abs(t.x) > 50 || (t.z > -142 && t.z < -88 ? t.c < 0.75 : t.z > 52 && t.z < 112 ? t.c < 0.28 : t.c < 0.4));
  shadeFlora(T, plan, physics); T.addCollider(physics); await T.build(scene, { quality, renderer });
  makeWater(scene, T, { y: wy, kind: 'creek', w: 680, d: 34, x: 0, z: -62, col: 0x232a24, shallow: 0x565342 });
  const flora = await new Flora(scene, T, bio, { quality }).build(plan, physics);
  for (const [x, z] of [[-9.6, 158], [10, 32.5], [-12, -47], [20, -87], [12, -157]]) { const s = kt.place('ammo', kt.P.ammoCrate, x, z, rand() * 6); kt.boxCol(s, 0, 0.3, 0, 0.5, 0.3, 0.3); k.footprints.push({ x, z, w: 1, d: 0.6, rot: 0, c: '#e0b021', keep: true }); ctx.interactables.push({ type: 'ammo', pos: new THREE.Vector3(x, s.p.y + 0.5, z) }); }
  kt.finish(); B.finish?.(); ml.finish(); coverTops(scene, bio, new Set([...B.floors, ...kt.B.floors]));

  const inPlay = (x, z) => x > x0 + 1 && x < x1 - 1 && z > z0 + 1 && z < z1 - 1, hide = T.ground(-292, 292), onBr = (x, z) => Math.abs(x - BR.x) < BR.w / 2 && z > BR.z0 && z < BR.z1, floorAt = (x, z) => (onBr(x, z) ? Yb : T.ground(x, z));
  const charge = { type: 'terminal', id: 'charge', pos: new THREE.Vector3(bx0, gy(bx0, bz0) + 1.1, bz0 + 0.7), enabled: false, label: '폭약 설치' }; ctx.interactables.push(charge);
  const story = {
    kit: { chunkGeo: kt.chunkGeo, chunkMat: kt.chunkMat }, nests: ml.nests, block, blockCol, floorAt, creekZ, roadX, bridgeY: Yb, hqY: HQ.y, T,
    blow() { if (!block.visible) return; block.visible = false; for (const c of blockCol) physics.world.removeCollider(c, true); },
    unblow() { if (block.visible) return; block.visible = true; for (let i = 0; i < 3; i++) { const x = bx0 + (i - 1) * 4.98; blockCol[i] = physics.world.createCollider(R.ColliderDesc.cuboid(2.5, 1.85, 0.32).setTranslation(x, gy(x, bz0) + 1.7, bz0)); } },
  };
  return {
    spawn: { x: FT.start[0], y: gy(...FT.start), z: FT.start[1], yaw: 0 }, footprints: k.footprints, roads: [], roadLines: roads.lines, mapImage: T.mapImage(LITE_DEV ? 512 : 1024), mapMarks: [], interactables: ctx.interactables, dynamic: [], bound: 300, lamps: [], signs: [], ground: floorAt,
    zone: { sites: [], drops: [FT.start], exfil: [FT.start], spots: [FT.start], inPlay, grid: [], feat: kt.occ, label: () => '' }, bio, terrain: T, flora, story,
    tick: (dt, cam) => { T.update(cam); flora.update(cam); for (const f of ctx.anim) f(dt, cam); },
    dummySpots: Array.from({ length: LITE_DEV ? 18 : 24 }, (_, i) => ({ p: [-292 + (i % 8) * 1.2, hide, 293 - Math.floor(i / 8) * 1.4], yaw: 0 })),
  };
}
