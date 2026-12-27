// 환경 8종(숲 · 해안 · 설원 · 산악 · 사막 · 평원 · 늪지 · 도심) 맵 짓기
//   순서: 지형 → 장소 · 길 계획 → 평탄화 → 그림판 · 식물 자리 → 땅 메시 · 충돌 → 건물 · 소품 → 식물 메시
//   같은 seed 면 충돌이 있는 것은 모든 기기에서 똑같음 (협동)
import * as THREE from 'three';
import { mergeGeometries } from '../../../lib/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../kit.js';
import { R } from '../../physics.js';
import { LITE as LITE_DEV } from '../../settings.js';
import { Terrain, TE } from './terrain.js';
import { makeNoise, makeRand, ss, lerp } from './noise.js';
import { Roads, planPlaces } from './roads.js';
import { Flora, planFlora, shadeFlora } from './flora.js';
import { makeWater } from './water.js';
import { makeTools } from './tools.js';
import { makeBuild } from './build.js';
import { coverTops } from './cover.js';
import { PLACES, SET, gridLabel, cellsX, cellsZ } from './places.js';
import { cityPlan, citySite, cityStreets, cityFrame, cityFires, CITYP } from './city.js';

const HALF = 300, ZMIN = -262;

export async function buildWild(scene, physics, M, kit, { seed, ruin: RUIN = 0.55, mp = false, bio, renderer, quality }) {
  const LITE = LITE_DEV || mp, city = bio.id === 'city', rand = makeRand(seed), noise = makeNoise(seed), T = new Terrain(bio, noise), set = SET[bio.id];
  T.outer = city ? (x, z) => (z < -264 && z > -336 ? -4.5 : 0) : (x, z) => { const e = Math.max(Math.abs(x), Math.abs(z)) - TE, k = ss(-10, 420, e) * bio.far * (0.2 + 0.95 * noise.ridge(x / 420 + 3, z / 420, 3) ** 1.6); return bio.h(noise, x, z) * (1 - 0.3 * ss(0, 300, e)) + (bio.sea ? k * ss(-190, -60, z) : k); };
  T.waterY = bio.waterY ?? null;
  // 언 호수: 넓은 웅덩이 하나를 평평하게
  let lake = null;
  if (bio.lake) { let bs = 1e9; for (let i = 0; i < 40; i++) { const x = (rand() - 0.5) * 360, z = (rand() - 0.5) * 340 + 10, h = T.ground(x, z) + (Math.hypot(x, z - 27) < 125 ? 40 : 0); if (h < bs) { bs = h; lake = { x, z, r: 46 + rand() * 16, y: h }; } } lake.y = T.ground(lake.x, lake.z) + 0.4; T.each(lake.x, lake.z, lake.r * 1.7, (k, px, pz) => { const a = Math.atan2(pz - lake.z, px - lake.x), d = Math.hypot(px - lake.x, pz - lake.z) / (lake.r * (1 + 0.22 * noise.n(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4))), t = ss(0.9, 1.35, d); T.H[k] = lerp(lake.y - 0.03, Math.max(T.H[k], lake.y + 0.15), t); if (d < 0.9) T.H[k] = lake.y - 0.03; }); }

  // ───── 장소 · 길 ─────
  const wy = T.waterY, plan0 = city ? cityPlan(rand) : null, places = plan0 ? plan0.places : planPlaces(T, rand, { majors: set.majors, minors: set.minors, zmin: bio.sea ? -140 : -256, waterY: wy, sites: 7 }), town = places[0];
  if (lake) for (const p of places) if (Math.hypot(p.x - lake.x, p.z - lake.z) < lake.r + p.r + 6) { const a = Math.atan2(p.z - lake.z, p.x - lake.x); p.x = lake.x + Math.cos(a) * (lake.r + p.r + 10); p.z = lake.z + Math.sin(a) * (lake.r + p.r + 10); p.x = Math.max(-262, Math.min(262, p.x)); p.z = Math.max(-215, Math.min(262, p.z)); }
  const exZ = bio.sea ? 268 : -236, exfil = plan0 ? plan0.exfil : [0, -165, 165].map(x0 => { let b = null, bs = 1e9; for (let i = 0; i < 12; i++) { const x = x0 + (rand() - 0.5) * 60, z = exZ + (rand() - 0.5) * 18, s = T.slope(x, z, 6) + (wy != null && T.ground(x, z) < wy + 0.4 ? 3 : 0) + (places.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 24) ? 1 : 0); if (s < bs) { bs = s; b = [x, z]; } } return b; });
  if (city) for (const p of places) p.y = 0; else for (const p of places) p.y = T.pad(p.x, p.z, p.r, 15, wy != null ? Math.max(wy + 0.55, avg(T, p)) : null);
  if (!city) for (const [x, z] of exfil) T.pad(x, z, 12, 12, wy != null ? Math.max(wy + 0.5, T.ground(x, z)) : null);
  const roads = new Roads(T, rand, { bound: HALF, zmin: bio.sea ? -165 : ZMIN, waterY: wy }); roads.avoid = places.filter(p => p.kind === 'site').map(p => ({ ax: p.x, x: p.x, z: p.z, r: p.r }));
  if (city) for (const [pts, w, kind] of plan0.lines) { const o = []; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < 3; k++) o.push([lerp(pts[i][0], pts[i + 1][0], k / 3), lerp(pts[i][1], pts[i + 1][1], k / 3)]); o.push(pts[pts.length - 1]); roads.lines.push({ pts: o, w, kind }); }
  else { // 큰길: 맵을 가로지름 (판마다 동서 또는 남북)
    const ns = !bio.sea && rand() < 0.45, a = (rand() - 0.5) * 240, b = (rand() - 0.5) * 240, tx = town.x + (ns ? 13 : 0), tz = town.z + (ns ? 0 : 15), W = 8.4;
    const A = ns ? roads.path(a, 336, tx, tz, { end: true }) : roads.path(-336, a + 20, tx, tz, { end: true }); roads.add(A, W, 'high'); const Bp = ns ? roads.path(b, -330, tx, tz, { end: true, reuse: 1 }) : roads.path(336, b + 20, tx, tz, { end: true, reuse: 1 }); roads.add(Bp, W, 'high');
  }
  if (!city) {
  for (const p of [...places.slice(1)].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))) { const main = p.major || p.kind === 'site', pt = roads.path(p.x, p.z); if (!pt) continue; const cut = pt.findIndex(q => Math.hypot(q[0] - p.x, q[1] - p.z) > p.r * 0.7); const s = pt.slice(Math.max(0, cut - 1)); if (s.length > 1) { p.road = roads.add(s, main && set.paved ? 6 : 4.6, main && set.paved ? 'road' : 'track'); } }
  for (const [x, z] of exfil) { const pt = roads.path(x, z); if (pt) roads.add(pt, 4.4, 'track'); }
  for (let i = 0; i < 3; i++) { const a = places[1 + Math.floor(rand() * (places.length - 1))], b = places[1 + Math.floor(rand() * (places.length - 1))]; if (a === b || Math.hypot(a.x - b.x, a.z - b.z) > 260) continue; const pt = roads.path(a.x, a.z, b.x, b.z, { reuse: 0.55 }); if (pt && pt.length > 4) roads.add(pt.slice(1, -1), 4.2, 'track'); }
  roads.carve(wy != null ? wy + 0.35 : null);
  for (const p of places) if (p.kind !== 'town') p.y = T.pad(p.x, p.z, p.r * 0.72, 9, p.y); town.y = T.pad(town.x, town.z - 3, 9, 9);
  for (const [x, z] of exfil) T.pad(x, z, 9, 8);
  T.pad(3, 30, 3, 5);
  }

  // ───── 그림판 ─────
  T.variation((x, z) => 0.5 + 0.62 * noise.fbm(x / 46 + 30, z / 46 + 12, 3) + (bio.sea ? 0.75 * ss(4.2, 1.2, T.ground(x, z)) : 0) + (bio.waterY != null && !bio.sea ? 0.6 * ss(0.5, -0.1, T.ground(x, z)) : 0));
  if (wy != null) { const s = T.S, k = 2 * TE / s; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const h = T.ground((i + 0.5) * k - TE, (j + 0.5) * k - TE), o = (j * s + i) * 4; const w = bio.sea ? ss(0.75, 0.15, h) : ss(0.55, 0.0, h) * 0.95; T.m2[o + 2] = Math.max(T.m2[o + 2], w * 255); if (bio.sea && h < 1.4) { T.m2[o + 3] = Math.max(T.m2[o + 3], 130 * ss(1.5, 1.0, h)); } } }
  if (city) for (const L of roads.lines) { const [a, b] = [L.pts[0], L.pts[L.pts.length - 1]]; T.rect(1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) + L.w, Math.abs(b[1] - a[1]) + L.w, 0, 0, 255, 0.5); } else roads.paint();
  if (city) { for (const b of plan0.blocks) { T.rect(2, b.x, b.z, b.w - 4, b.d - 4, 0, 3, 90, 5); T.rect(1, b.x, b.z, b.w, b.d, 0, 1, 70, 6); } T.rect(1, 0, 263, 600, 72, 0, 1, 200, 10); } else for (const p of places) if (p.kind !== 'town') { T.paint1(p.x, p.z, p.r * 0.85, 1, p.major ? 235 : 200, 0.65); T.paint2(p.x, p.z, p.r * 0.7, 3, 110, 0.6); }
  for (const [x, z] of exfil) { T.paint1(x, z, 11, 1, 215, 0.5); T.paint2(x, z, 8.5, 3, 105, 0.4); }
  if (lake) T.paint2(lake.x, lake.z, lake.r, 3, 130, 0.2);

  const gy = (x, z) => T.ground(x, z), k = new Kit(scene, physics, M), kt = makeTools({ scene, physics, k, L: kit.lib, kit, rand, gy, LITE, bio });
  kt.scorch = (x, z, r) => { T.paint2(x, z, r, 3, 255, 0.7); };
  const ctx = { RAPIER: R, scene, physics, k, kit, T, bio, rand, noise, roads, places, kt, gy, LITE, set, RUIN, flat: city, signs: 14, lots: [], interactables: [], lamps: [], spotsOpen: [], sites: [], marks: [], anim: [] };
  ctx.bd = makeBuild(ctx); if (bio.id === 'snow' || bio.id === 'desert') ctx.bd.floors.forEach(m => kt.B.floors.add(m));
  // 구덩이 (폭격 자국): 난이도가 높을수록 많음
  const freeP = (x, z, r) => !kt.blockedBy(x, z, r) && !k.footprints.some(f => { const c = Math.abs(Math.cos(f.rot || 0)), s = Math.abs(Math.sin(f.rot || 0)); return Math.abs(f.x - x) < (c * f.w + s * f.d) / 2 + r && Math.abs(f.z - z) < (s * f.w + c * f.d) / 2 + r; }) && Math.hypot(x, z - 27) > 13 + r && !exfil.some(e => Math.hypot(e[0] - x, e[1] - z) < 13 + r);
  ctx.free = freeP;
  if (!city) for (let i = 0, n = Math.round(8 + 18 * RUIN); i < n; i++) { const x = (rand() - 0.5) * 560, z = ZMIN + 20 + rand() * 530, r = 2.6 + rand() * 3.4; if (roads.dist(x, z) < r + 1 || places.some(p => Math.hypot(p.x - x, p.z - z) < p.r + r) || wy != null && T.ground(x, z) < wy + 0.8 || T.slope(x, z) > 0.3 || lake && Math.hypot(x - lake.x, z - lake.z) < lake.r * 1.4) continue; T.bump(x, z, r, -r * 0.26, { rim: r * 0.09 }); T.paint2(x, z, r * 1.7, 3, 255, 0.85); T.paint1(x, z, r * 1.5, 1, 230, 0.7); kt.occ.push({ x, z, r: r * 1.2, t: 'rim' }); }
  // ───── 장소 건물 (땅 메시보다 먼저 자리를 정함: 자기 바닥 그늘을 그림판에 칠함) ─────
  if (city) {
    cityFrame(ctx, { tee, seedRand: makeRand(seed + 77) }); for (const p of places) if (p.kind === 'site') { citySite(ctx, p); PLACES.site(ctx, p); } for (const p of places) if (p.kind !== 'site') (CITYP[p.kind] || PLACES[p.kind])(ctx, p);
    for (let i = 0, n = 0; i < 260 && n < Math.round(8 + 16 * RUIN); i++) { const x = (rand() - 0.5) * 560, z = ZMIN + 20 + rand() * 480, r = 2.6 + rand() * 2.2, d = roads.dist(x, z); if (!(d < -r * 1.25 || d > 5 + r * 1.3) || !freeP(x, z, r * 1.5)) continue; n++; T.bump(x, z, r, -r * 0.26, { rim: r * 0.09 }); T.paint2(x, z, r * 1.7, 3, 255, 0.85); T.paint1(x, z, r * 1.5, 1, 255, 0.7); T.paint2(x, z, r * 1.4, 1, 255, 0.6); kt.rubble(x, z, r * 1.2, LITE ? 6 : 12, 0.5); kt.occ.push({ x, z, r: r * 1.2, t: 'rim' }); }
    cityStreets(ctx, plan0); cityFires(ctx);
  } else { for (const p of places) (PLACES[p.kind] || PLACES.camp)(ctx, p); PLACES._roadside(ctx); }
  // ───── 식물 자리 · 그늘 → 땅 ─────
  const plan = planFlora(T, bio, rand, noise, { roads, places: places.map(p => ({ x: p.x, z: p.z, r: p.kind === 'town' ? 12 : p.r * 0.72 })), free: freeP, waterY: wy, zmin: ZMIN }); if (lake) for (const key of ['trees', 'bushes', 'rocks']) plan[key] = plan[key].filter(o => Math.hypot(o.x - lake.x, o.z - lake.z) > lake.r * 1.06);
  shadeFlora(T, plan, physics); T.addCollider(physics); await T.build(scene, { quality, renderer });
  if (!city) roads.markings(scene, { y: lineMat(0xa8872f), w: lineMat(0xaaa79c) });
  if (bio.sea) { makeWater(scene, T, { y: 0, kind: 'sea', w: 2200, d: 1000, z: -600, col: 0x14303a, shallow: 0x4e7470 }); } else if (wy != null) makeWater(scene, T, { y: wy, kind: 'pond', w: 2 * TE, d: 2 * TE, col: 0x141a12, shallow: 0x3a3e26 });
  if (city) makeWater(scene, T, { y: -1.7, kind: 'sea', w: 2200, d: 76, z: -300, col: 0x141a1c, shallow: 0x2e3432 });
  if (lake) makeWater(scene, T, { y: lake.y, kind: 'ice', w: lake.r * 2.9, d: lake.r * 2.9, x: lake.x, z: lake.z, col: 0x4c6f7e, shallow: 0x9ab8c4 });
  const flora = await new Flora(scene, T, bio, { quality }).build(plan, physics);

  // ───── 맵 끝: 철조망 울타리 + 보이지 않는 벽 ─────
  if (!city) border(ctx);
  for (const s of [-1, 1]) physics.addStaticBox(s * (HALF + 2), 30, 0, 1, 60, HALF + 40); physics.addStaticBox(0, 30, HALF + 2, HALF + 40, 60, 1); physics.addStaticBox(0, 30, ZMIN - 0.5, HALF + 40, 60, 0.5);
  // 탄약 상자
  for (const [x0, z0] of [[14, 40], ...places.filter(p => p.major).slice(0, 4).map(p => (city ? [p.x, p.b.z1 + 1.8] : [p.x + 6, p.z + 6])), [exfil[0][0] + 6, exfil[0][1] + 4]]) { let x = x0, z = z0; for (let i = 0; i < 20 && !freeP(x, z, 1); i++) { x = x0 + (rand() - 0.5) * 16; z = z0 + (rand() - 0.5) * 16; } const s = kt.place('ammo', kt.P.ammoCrate, x, z, rand() * 6); kt.boxCol(s, 0, 0.3, 0, 0.5, 0.3, 0.3); k.footprints.push({ x, z, w: 1, d: 0.6, rot: 0, c: '#e0b021' , keep: true }); ctx.interactables.push({ type: 'ammo', pos: new THREE.Vector3(x, s.p.y + 0.5, z) }); }
  kt.finish(); ctx.bd.finish?.(); coverTops(scene, bio, new Set([...ctx.bd.floors, ...kt.B.floors]));

  // ───── 작전 설정 ─────
  const dry = (x, z) => (wy == null || T.ground(x, z) > wy + 0.1) && T.slope(x, z) < 0.5, inPlay = (x, z) => Math.abs(x) < HALF - 2 && z < HALF - 2 && z > (bio.sea ? Math.max(ZMIN + 2, -9999) : ZMIN + 2) && (!bio.sea || T.ground(x, z) > -0.5), near = [], spots = [];
  for (const L of roads.lines) for (let i = 4; i < L.pts.length - 2; i += 7) { const [x, z] = L.pts[i]; if (inPlay(x, z) && Math.abs(x) < 286 && z < 286 && z > ZMIN + 10) spots.push([x, z]); }
  for (let x = -270; x <= 270; x += 36) for (let z = ZMIN + 22; z <= 276; z += 36) { const px = x + (rand() - 0.5) * 14, pz = z + (rand() - 0.5) * 14; if (dry(px, pz) && freeP(px, pz, 1.5) && inPlay(px, pz)) spots.push([px, pz]); }
  spots.push(...ctx.spotsOpen.filter(([x, z]) => dry(x, z)));
  // 강하 후보: 시작 마을 + 길 위에서 서로 70m 이상
  near.push([0, 30]); const rp = []; for (const L of roads.lines) for (let i = 6; i < L.pts.length - 6; i += 5) rp.push(L.pts[i]); for (let i = rp.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [rp[i], rp[j]] = [rp[j], rp[i]]; }
  for (const [x, z] of rp) if (near.length < 10 && Math.abs(x) < 262 && z < 262 && z > ZMIN + 24 && dry(x, z) && near.every(q => Math.hypot(q[0] - x, q[1] - z) > 72) && !ctx.sites.some(s => Math.hypot(s.at[0] - x, s.at[2] - z) < 40)) near.push([x, z]);
  const cfg = { sites: ctx.sites, drops: near, exfil, spots, inPlay, grid: cellsX.flatMap(([ax, bx], ci) => cellsZ.map(([az, bz], ri) => ({ ax, bx, az, bz, label: 'ABCDEF'[ci] + '-' + (6 - ri) }))), feat: kt.occ, label: gridLabel };
  const y0 = T.ground(0, 24), hide = T.ground(-292, 292);
  return {
    wreckKit: { chunkGeo: kt.chunkGeo, slabGeo: kt.slabGeo, chunkMat: kt.chunkMat },
    spawn: { x: 0, y: y0, z: 24, yaw: 0 }, footprints: k.footprints, roads: [], roadLines: roads.lines, mapImage: T.mapImage(LITE_DEV ? 512 : 1024), mapMarks: ctx.marks, interactables: ctx.interactables, dynamic: [], bound: HALF, lamps: ctx.lamps, signs: [], ground: gy, zone: cfg, bio, terrain: T, flora,
    tick: (dt, cam) => { T.update(cam); flora.update(cam); for (const f of ctx.anim) f(dt, cam); },
    dummySpots: Array.from({ length: LITE ? 8 : 12 }, (_, i) => ({ p: [-292 + (i % 6) * 1.2, hide, 293 - Math.floor(i / 6) * 1.2], yaw: 0 })),
  };
}
const avg = (T, p) => { let s = 0, n = 0; T.each(p.x, p.z, p.r, (k) => { s += T.H[k]; n++; }); return n ? s / n : 0; };
const lineMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 });

// 맵 끝 울타리: 땅을 따라가는 철조망 기둥 + 철선, 길이 지나는 자리는 콘크리트 방벽
function border(ctx) {
  const { scene, T, roads, kt, bio } = ctx, H = 300, posts = [], wire = [], out = []; const side = (f, a, b) => { for (let t = a; t <= b; t += 5) out.push(f(t)); out.push(null); };
  side(t => [-H, t], ZMIN, H); side(t => [t, H], -H, H); side(t => [H, H - (t - ZMIN)], ZMIN, H); if (!bio.sea) side(t => [t, ZMIN], -H, H);
  let prev = null; for (const p of out) { if (!p) { prev = null; continue; } const [x, z] = p, y = T.ground(x, z); if (bio.sea && y < -0.3) { prev = null; continue; } const rd = roads.dist(x, z); if (rd < 2.5) { const ry = Math.abs(Math.abs(x) - H) < 1 ? Math.PI / 2 : 0; kt.B.add(tee(), new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.15, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1)), kt.WM.barrier.mat);
      // 위에 감긴 철조망 · 앞에 줄무늬 방호벽
      const ux = Math.cos(ry), uz = -Math.sin(ry), q = (a) => { const t = a / 84, w = a * 0.94; return [x + ux * (t * 4.9 - 2.45) - uz * Math.cos(w) * 0.33, y + 3.6 + Math.sin(w) * 0.33, z + uz * (t * 4.9 - 2.45) + ux * Math.cos(w) * 0.33]; };
      for (let a = 0; a < 84; a++) wire.push(...q(a), ...q(a + 1));
      const ix = Math.abs(Math.abs(x) - H) < 1 ? -Math.sign(x) * 2.6 : 0, iz = ix ? 0 : z > 0 ? -2.6 : 2.6; if (Math.abs(x + ix) < H && z + iz < H) kt.prop('jerseyHazard', x + ix, z + iz, ry);
      prev = null; continue; }
    posts.push([x, y, z]); if (prev) for (const h of [0.35, 0.8, 1.25, 1.7, 2.15]) wire.push(prev[0], prev[1] + h, prev[2], x, y + h, z); prev = [x, y, z]; }
  const pg = new THREE.CylinderGeometry(0.045, 0.055, 2.6, 5); pg.translate(0, 1.1, 0); const im = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0x5c5a54, roughness: 0.8, metalness: 0.4 }), posts.length), m = new THREE.Matrix4(); posts.forEach((p, i) => im.setMatrixAt(i, m.makeTranslation(...p))); im.frustumCulled = false; im.userData.noCull = true; scene.add(im);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const wl = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x4a4844, transparent: true, opacity: 0.75 })); wl.userData.noCull = true; scene.add(wl);
}
// 방호벽 한 칸(5m) = 1.2m 폭 콘크리트 조각 4개: 높이 · 자리가 조금씩 다르고 사이에 틈, 위에는 고리
let _tee = null; export const tee = () => _tee ||= (() => {
  const L = []; for (let i = 0; i < 4; i++) {
    const h = 3.45 + [0, 0.12, -0.06, 0.05][i], o = [0.03, -0.05, 0.06, -0.02][i], s = new THREE.Shape(); s.moveTo(-0.62, 0); s.lineTo(0.62, 0); s.lineTo(0.62, 0.3); s.lineTo(0.24, 0.72); s.lineTo(0.13, h - 0.08); s.lineTo(0.07, h); s.lineTo(-0.07, h); s.lineTo(-0.13, h - 0.08); s.lineTo(-0.24, 0.72); s.lineTo(-0.62, 0.3);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.17, bevelEnabled: false }); g.translate(o, 0, -2.45 + i * 1.24); g.rotateZ([0.008, -0.012, 0.006, -0.01][i]); L.push(g);
    for (const z of [0.3, 0.87]) { const c = new THREE.BoxGeometry(0.05, 0.14, 0.12).toNonIndexed(); c.clearGroups(); c.translate(o, h + 0.05, -2.45 + i * 1.24 + z); L.push(c); }
  }
  const g = mergeGeometries(L.map(q => { q.clearGroups(); return q; })); g.rotateY(Math.PI / 2); return g;
})();
