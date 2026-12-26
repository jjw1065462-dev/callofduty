// 훈련소 맵 (기본 훈련 전용): 사막 한가운데의 'CAMP STONE MESA'
//   동선(위에서 보면 ㄷ자): 정문 → 장애물 코스 → 포화 속 포복 → 부상 훈련장 → 사격장 → 화력 지원 관측대 → 소총 사격장 → 지원 투하장 → 최종 시험장 → 수료식장
//   땅은 넓은 평지 하나(높이 y), 둘레는 사막 지형. 움직이는 것(차단봉 · 철문 · 포탑 · 표적)은 modes/tutCourse.js 가 만듦
import * as THREE from 'three';
import { Kit } from '../kit.js';
import { R } from '../../physics.js';
import { LITE as LITE_DEV } from '../../settings.js';
import { Terrain, TE } from './terrain.js';
import { makeNoise, makeRand, ss, lerp } from './noise.js';
import { planFlora, shadeFlora, Flora } from './flora.js';
import { makeTools } from './tools.js';
import { makeBuild } from './build.js';
import { coverTops } from './cover.js';
import { tee } from './wild.js';

const PI = Math.PI, HP = PI / 2;
export const RECT = { x0: -116, x1: 38, z0: -86, z1: 106 };   // 철조망 안쪽
// 자리 (x, z). 훈련 단계와 함께 씀
export const PT = {
  start: [0, 94], gate: [0, 70], booth: [5.2, 72.5], coach: [2.9, 73.6],
  low: [61.5, 55.5], step: [52, 47.2], hurdle: [41, 37.5], sprint: [34.5, 25.5], laneW: 3.2,
  lane: { x: 3.9, z0: 17.5, z1: -5, in: [3.1, 18.6], out: [-4.2, -5], tur: [[-2.3, -11.6], [2.3, -11.6]] },
  hut: { x: -13, z: -5, w: 7, d: 10, plate: [-11.6, -5], stim: [-13.1, -8.05], door: [-18.1, -3.6] },
  range: { x: -26.5, z: -14.4, table: [-24.2, -15.15], ammo: [-26.4, -15.2], nade: [-29.4, -15.2], tgt: [[-29.5, -27], [-26, -31.5], [-22.5, -27]], cage: [-26, -41], nest: [-20.5, -33.5], gate: [-38, -10] },
  deck: { x: -51, z: -13.2, y: 1, field: [-51, -44], gate: [-64, -9.5], mate: [-51, -7.4] },
  rifle: { x: -70.5, z: 0, table: [-72.9, -2.6], ammo: [-72.9, 0.2], nade: [-72.9, 6.2], nest: [-89, 5], pens: [[-101, -4], [-103, 8]], gate: [-68, 16] },
  drop: { x: -64, z: 27, gate: [-60, 46], pens: [[-104, 22], [-105, 32], [-101, 40]] },
  final: { term: [-57, 56], flag: [-47.5, 62], hill: [-60, 80], pens: [[-88, 58], [-90, 78], [-84, 98]], gate: [-34, 86] },
  grad: { at: [-19, 88], stage: [-13.2, 88] },
};

export async function buildCamp(scene, physics, M, kit, { seed = 90909, bio, renderer, quality }) {
  const LITE = LITE_DEV, rand = makeRand(seed), noise = makeNoise(seed), T = new Terrain(bio, noise);
  T.outer = (x, z) => { const e = Math.max(Math.abs(x), Math.abs(z)) - TE, k = ss(-10, 420, e) * bio.far * (0.2 + 0.95 * noise.ridge(x / 420 + 3, z / 420, 3) ** 1.6); return bio.h(noise, x, z) * (1 - 0.3 * ss(0, 300, e)) + k; };
  T.waterY = null;
  // ───── 땅: 넓은 평지 + 흙 둑 + 구덩이 ─────
  const cx = (RECT.x0 + RECT.x1) / 2, cz = (RECT.z0 + RECT.z1) / 2, hx = (RECT.x1 - RECT.x0) / 2 + 6, hz = (RECT.z1 - RECT.z0) / 2 + 6;
  let s0 = 0, n0 = 0; T.each(cx, cz, hx, (k) => { s0 += T.H[k]; n0++; }); const Y0 = Math.round(s0 / n0 * 10) / 10;
  T.each(cx, cz, 200, (k, x, z) => { const d = Math.hypot(Math.max(0, Math.abs(x - cx) - hx), Math.max(0, Math.abs(z - cz) - hz)); T.H[k] = lerp(Y0, T.H[k], ss(0, 58, d)); });
  const berm = (ax, az, bx, bz, h, w) => { const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; T.each((ax + bx) / 2, (az + bz) / 2, L / 2 + w, (k, x, z) => { const t = Math.max(0, Math.min(L, (x - ax) * ux + (z - az) * uz)), d = Math.hypot(x - ax - ux * t, z - az - uz * t); if (d < w) T.H[k] = Math.max(T.H[k], Y0 + h * (1 - ss(w * 0.12, w, d)) * (0.92 + 0.14 * noise.n(x / 6, z / 6))); }); };
  berm(-38, -57, -15, -57, 5.4, 9); berm(-13, -20, -13, -57, 3.4, 6);                      // 권총 사격장 뒤 · 동쪽
  berm(-68, -76, -36, -76, 6, 10); berm(-39.5, -24, -39.5, -72, 3, 5.5);                    // 폭격장
  berm(-113, -14, -113, 44, 5.6, 9); berm(-110, -18, -68, -18, 3, 5);                       // 소총 사격장 · 투하장 뒤
  berm(8, -20, -6, -21, 4, 7);                                                               // 포복 구간 포탑 뒤
  for (const [x, z] of [PT.range.nest, PT.rifle.nest]) T.bump(x, z, 5.2, -1.5, { rim: 0.45 });
  T.bump(PT.final.hill[0], PT.final.hill[1], 15, 2.6);
  for (const [x, z, r] of [[-47, -40, 4], [-55, -47, 4.6], [-60, -36, 3.4], [-44, -53, 4], [-83, 30, 4], [-93, 21, 3.4], [-80, -7, 3]]) { T.bump(x, z, r, -r * 0.24, { rim: 0.25 }); T.paint2(x, z, r * 1.6, 3, 255, 0.85); }

  // ───── 그림판 ─────
  T.variation((x, z) => 0.5 + 0.62 * noise.fbm(x / 46 + 30, z / 46 + 12, 3));
  const road = (x, z, w, d) => { T.rect(1, x, z, w, d, 0, 0, 255, 0.25); T.rect(1, x, z, w + 2.4, d + 2.4, 0, 1, 200, 2); T.rect(2, x, z, w, d, 0, 3, 110, 0.5); };
  const dirt = (x, z, w, d, v = 215) => { T.rect(1, x, z, w, d, 0, 1, v, 3); T.rect(2, x, z, w, d, 0, 3, 105, 3); };
  road(0, 128, 7.4, 116); road(16.5, 20, 6.4, 158); road(8, 100.5, 17, 6.4); road(-60, 100, 120, 5.4);
  dirt(0, 46, 6.4, 46); dirt(0, 6, 9, 28); dirt(-13, -5, 12, 10); dirt(-27, -4, 20, 18); dirt(-51, -9, 26, 12); dirt(-69, 2, 10, 32); dirt(-62, 31, 22, 26); dirt(-52, 70, 30, 44); dirt(-21, 88, 20, 24);
  dirt(-27, -36, 18, 34, 170); dirt(-51, -46, 22, 44, 190); dirt(-90, 14, 34, 50, 170);
  T.rect(2, -51, -46, 18, 34, 0, 3, 230, 6); T.rect(2, 0, 6, 7, 24, 0, 3, 160, 3);

  const gy = (x, z) => T.ground(x, z), k = new Kit(scene, physics, M), kt = makeTools({ scene, physics, k, L: kit.lib, kit, rand, gy, LITE, bio });
  kt.scorch = (x, z, r) => T.paint2(x, z, r, 3, 255, 0.7);
  const ctx = { RAPIER: R, scene, physics, k, kit, T, bio, rand, noise, roads: null, places: [], kt, gy, LITE, set: null, RUIN: 0, flat: true, signs: 14, lots: [], interactables: [], lamps: [], spotsOpen: [], sites: [], marks: [], anim: [] };
  const B = ctx.bd = makeBuild(ctx); B.floors.forEach(m => kt.B.floors.add(m));
  const { MT, put, cyl, bar, sign } = B, O = B.frame(0, 0, 0, Y0), at = (x, z, ry = 0) => B.frame(x, z, ry, Y0), L = kit.lib, sk = kit.skins;
  const box = (x, y, z, w, h, d, m, o = {}) => put(O, x, y, z, w, h, d, m, o);
  const steel = MT.steel(), dark = MT.dark(), wood = MT.wood(0xb39a78), plank = MT.planks(0xb8a488), conc = MT.conc(0xd8d0c0), olive = B.flat(0x4c5238, 0.8), yellow = B.flat(0xc99a1e, 0.65), white = B.flat(0xd8d4c8, 0.75), red = B.flat(0x9c3226, 0.7);
  const cnv = (w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, ...o }); };

  // ───── 자재: 흙 채운 방벽(천 · 철망) · 철망 울타리 · 위장망 ─────
  const hesM = cnv(256, 256, (x) => { x.fillStyle = '#a3906c'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = 118 + rand() * 60; x.fillStyle = `rgba(${v + 26},${v + 8},${v - 26},.35)`; x.fillRect(rand() * 256, rand() * 256, 1 + rand() * 3, 1); } const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,240,205,.16)'); g.addColorStop(1, 'rgba(60,42,22,.38)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(78,74,64,.6)'; x.lineWidth = 1.4; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 256); x.moveTo(0, i * 32); x.lineTo(256, i * 32); x.stroke(); } });
  const hesTop = cnv(128, 128, (x) => { x.fillStyle = '#a58c64'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 1800; i++) { const v = 100 + rand() * 80; x.fillStyle = `rgba(${v + 24},${v + 6},${v - 26},.5)`; x.fillRect(rand() * 128, rand() * 128, 1 + rand() * 4, 1 + rand() * 3); } });
  const HU = 1.12, HH = 1.36, hesG = (() => {   // 한 칸: 옆이 불룩한 상자
    const g = new THREE.BoxGeometry(HU, HH, HU, LITE ? 3 : 5, LITE ? 3 : 5, LITE ? 3 : 5), p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.cos(x / HU * PI), b = Math.cos(y / HH * PI), c = Math.cos(z / HU * PI); if (Math.abs(nn.getX(i)) > 0.5) x += Math.sign(x) * 0.055 * b * c; else if (Math.abs(nn.getZ(i)) > 0.5) z += Math.sign(z) * 0.055 * b * a; else y += y > 0 ? 0.07 * a * c + 0.03 * Math.sin(x * 9 + z * 7) : 0; p.setXYZ(i, x, y, z); }
    g.clearGroups(); g.computeVertexNormals(); return g;
  })();
  const hesco = (ax, az, bx, bz, rows = 1, { top = 0 } = {}) => {
    const D = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(D / HU)), ry = Math.atan2(-(bz - az), bx - ax), F = B.frame((ax + bx) / 2, (az + bz) / 2, ry, Y0);
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) put(F, -D / 2 + (i + 0.5) * D / n, HH / 2 + r * HH - 0.02, 0, 1, 1, 1, hesM, { geo: hesG, ry: (rand() - 0.5) * 0.05 });
    put(F, 0, rows * HH + 0.005, 0, D - 0.1, 0.04, HU - 0.16, hesTop, { shadow: false }); B.hit(F, 0, rows * HH / 2, 0, D, rows * HH + top, HU); k.footprints.push({ x: F.x, z: F.z, w: D, d: HU, rot: ry, c: '#9b8a68' });
  };
  const netM = cnv(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.strokeStyle = 'rgba(176,180,178,.95)'; x.lineWidth = 3; for (let i = -4; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 128, 128); x.moveTo(i * 32 + 128, 0); x.lineTo(i * 32, 128); x.stroke(); } }, { transparent: true, side: THREE.DoubleSide, depthWrite: false, metalness: 0.5, roughness: 0.55 });
  netM.map.repeat.set(3, 3);
  const wire = [];   // 철선 (한 번에 그림)
  const coil = (ax, az, bx, bz, y, r = 0.3) => { const D = Math.hypot(bx - ax, bz - az), n = Math.round(D * (LITE ? 9 : 14)), ux = (bx - ax) / D, uz = (bz - az) / D, q = (i) => { const t = i / n * D, w = i * 0.94; return [ax + ux * t - uz * Math.cos(w) * r, y + r + Math.sin(w) * r, az + uz * t + ux * Math.cos(w) * r]; }; for (let i = 0; i < n; i++) wire.push(...q(i), ...q(i + 1)); };
  const chain = (ax, az, bx, bz, { h = 2.5, barb = true, hit = true } = {}) => {   // 철망 울타리: 기둥 · 가로봉 · 철망 · 위쪽 철조망
    const D = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(D / 3)), ry = Math.atan2(-(bz - az), bx - ax), F = B.frame((ax + bx) / 2, (az + bz) / 2, ry, Y0);
    for (let i = 0; i <= n; i++) cyl(F, -D / 2 + D * i / n, h / 2, 0, 0.04, 0.04, h, steel, 6); put(F, 0, h - 0.05, 0, D, 0.05, 0.05, steel); put(F, 0, h / 2, 0, D, h, 0.004, netM, { shadow: false });
    if (barb) for (const [o, y] of [[0.1, 0.14], [0.2, 0.28], [0.3, 0.42]]) { const nx = -(bz - az) / D * o, nz = (bx - ax) / D * o; wire.push(ax + nx, Y0 + h + y, az + nz, bx + nx, Y0 + h + y, bz + nz); }
    if (hit) B.hit(F, 0, 3, 0, D, 6, 0.12); k.footprints.push({ x: F.x, z: F.z, w: D, d: 0.3, rot: ry, c: '#6f6a60' });
  };
  const fence = (pts, o) => { for (let i = 0; i + 1 < pts.length; i++) chain(...pts[i], ...pts[i + 1], o); };
  const camoM = cnv(256, 256, (x) => { x.clearRect(0, 0, 256, 256); const C = ['#6d6246', '#8a7a55', '#575238', '#9a8a64']; for (let i = 0; i < 900; i++) { x.fillStyle = C[Math.floor(rand() * 4)]; x.save(); x.translate(rand() * 256, rand() * 256); x.rotate(rand() * 6); x.fillRect(-9, -2.5, 18, 5); x.restore(); } }, { transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  camoM.map.repeat.set(0.5, 0.5);
  const camo = (x, z, w, d, h, ry = 0) => {   // 위장망 지붕: 기둥 + 늘어진 그물
    const F = at(x, z, ry), g = new THREE.PlaneGeometry(w, d, 10, 8), p = g.attributes.position, uv = g.attributes.uv; g.rotateX(-HP); for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w * 2, b = p.getZ(i) / d * 2; p.setY(i, -0.34 * (1 - a * a) * (1 - b * b) - 0.24 * Math.abs(a * b) + 0.07 * Math.sin(p.getX(i) * 2.1) * Math.cos(p.getZ(i) * 1.7)); uv.setXY(i, p.getX(i), p.getZ(i)); } g.computeVertexNormals();
    put(F, 0, h, 0, 1, 1, 1, camoM, { geo: g }); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) { cyl(F, a * w / 2 * 0.94, h / 2, b * d / 2 * 0.94, 0.05, 0.05, h, wood, 6); }
  };
  const board = (x, z, ry, n, title, sub = '') => {   // 구간 안내판: 번호 + 이름
    const F = at(x, z, ry); for (const s of [-1, 1]) put(F, s * 0.86, 0.95, -0.05, 0.09, 1.9, 0.09, wood); put(F, 0, 1.5, 0, 1.96, 0.86, 0.05, dark, { col: true });
    const m = cnv(512, 224, (c) => { c.fillStyle = '#2b3327'; c.fillRect(0, 0, 512, 224); c.fillStyle = '#c99a1e'; c.fillRect(0, 0, 150, 224); c.fillStyle = '#1b1d18'; c.font = '900 150px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 75, 122); c.fillStyle = '#efe9d8'; c.textAlign = 'left'; let fs = 62; do { c.font = `800 ${fs}px system-ui, sans-serif`; } while (c.measureText(title).width > 330 && (fs -= 3) > 20); c.fillText(title, 170, sub ? 92 : 116); if (sub) { c.fillStyle = '#b9b49f'; let f2 = 34; do { c.font = `600 ${f2}px system-ui, sans-serif`; } while (c.measureText(sub).width > 330 && (f2 -= 2) > 14); c.fillText(sub, 170, 158); } });
    m.map.wrapS = m.map.wrapT = THREE.ClampToEdgeWrapping; const g = new THREE.PlaneGeometry(1.9, 0.83); put(F, 0, 1.5, 0.028, 1, 1, 1, m, { geo: g, shadow: false });
  };
  // 실사 모델 하나 놓기 (묶음/이름)
  const dims = (id) => { const g = sk?.RP.geo.get(id); if (!g) return null; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; return { cx: (b.min.x + b.max.x) / 2, y0: b.min.y, hx: (b.max.x - b.min.x) / 2, hy: (b.max.y - b.min.y) / 2, hz: (b.max.z - b.min.z) / 2, cz: (b.min.z + b.max.z) / 2 }; };
  const skin = (id, x, z, ry = 0, { s = 1, dy = 0, col = true, map = null } = {}) => { const D = dims(id); if (!D) return; kt.big('s:' + id + s, () => { const g = new THREE.Group(); sk.part(g, id, 0, 0, 0, 0, s); return g; }, x, z, ry, col ? [D.hx * s, D.hy * s, D.hz * s] : [0.01, 0.01, 0.01], { dy: dy - D.y0 * s, map, tilt: 0 }); };
  const light = (x, z, ry) => kt.prop('lightMast', x, z, ry);

  // ═════ A. 정문 마당 ═════
  for (const s of [-1, 1]) { const x = s * 5.4; for (const [a, b] of [[-0.35, -0.35], [0.35, -0.35], [0.35, 0.35], [-0.35, 0.35]]) put(O, x + a, 3.1, 74 + b, 0.1, 6.2, 0.1, steel); for (let i = 0; i < 6; i++) { bar(O, [x - 0.35, i, 74.35], [x + 0.35, i + 1, 74.35], 0.05, steel); bar(O, [x + 0.35, i, 73.65], [x - 0.35, i + 1, 73.65], 0.05, steel); bar(O, [x - 0.35, i, 73.65], [x - 0.35, i + 1, 74.35], 0.05, steel); bar(O, [x + 0.35, i, 74.35], [x + 0.35, i + 1, 73.65], 0.05, steel); } box(x, 0.2, 74, 1.3, 0.5, 1.3, conc); B.hit(O, x, 1.5, 74, 0.9, 3, 0.9); }
  for (const z of [73.7, 74.3]) for (const y of [5.3, 6.1]) box(0, y, z, 11.6, 0.09, 0.09, steel); for (let i = 0; i < 12; i++) for (const z of [73.7, 74.3]) bar(O, [-5.6 + i * 0.95, i % 2 ? 5.3 : 6.1, z], [-4.65 + i * 0.95, i % 2 ? 6.1 : 5.3, z], 0.05, steel);
  box(0, 5.72, 74.4, 9.2, 1.5, 0.1, dark); sign(O, 0, 5.94, 74.47, 8.8, 0.98, 'CAMP STONE MESA', '#2b3327', '#e9e0c8'); sign(O, 0, 5.19, 74.47, 6.4, 0.44, 'TF-09 RECRUIT TRAINING CENTER', '#2b3327', '#c9b678');
  if (sk) kt.big('cabin', kt.Port.portacabin, 9.6, 77, HP, [3, 1.35, 1.2], { map: '#d8d4c8' }); else kt.container(9.6, 77, HP, 'green');
  { const F = at(PT.booth[0], PT.booth[1]); put(F, 0, 0.08, 0, 1.7, 0.16, 1.7, conc, { col: true }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(F, a * 0.74, 1.35, b * 0.74, 0.1, 2.4, 0.1, olive); for (const [w, d, x, z] of [[1.5, 0.07, 0, -0.76], [1.5, 0.07, 0, 0.76], [0.07, 1.5, 0.76, 0]]) put(F, x, 0.66, z, w, 1.02, d, olive, { col: true }); for (const [w, d, x, z] of [[1.4, 0.012, 0, -0.76], [1.4, 0.012, 0, 0.76], [0.012, 1.4, 0.76, 0]]) put(F, x, 1.82, z, w, 1.2, d, B.glass, { shadow: false }); put(F, 0, 2.62, 0, 2.1, 0.14, 2.1, olive); }
  for (const x of [-4.3, 4.1]) kt.prop('jerseyHazard', x, 70.6, HP); for (const s of [-1, 1]) { hesco(s * 4.7, 70, s * 9, 70, 1); coil(s * 4.7, 70, s * 9, 70, Y0 + HH, 0.28); }
  fence([[9, 70], [9, 79.6]]); fence([[9, 97.2], [9, 104]]); fence([[-9, 104], [-9, 70]]); fence([[9, 104], [3.9, 104]]); fence([[-3.9, 104], [-9, 104]]); B.hit(O, 0, 3, 104, 8, 6, 0.2); B.hit(O, 9, 3, 88.4, 0.2, 6, 18);
  for (const x of [-3, -1, 1, 3]) kt.prop('jerseyHazard', x, 103.6, 0);
  skin('fac/apc', 21.6, 88, PI, { map: '#5d5a48' }); skin('fac/trailer', 13, 74, 0.1);
  kt.prop('bench', -7.9, 86, HP); kt.prop('bench', -7.9, 82.6, HP); kt.prop('ammoCrate', -8, 90, 0.1); kt.prop('trashCan', -8.1, 88.2, 0); for (const z of [79, 92.5]) kt.prop('barrelRust', 8.1, z, z);
  for (const z of [98, 90, 82]) for (const s of [-1, 1]) kt.prop('cone', s * 4.2, z, z);
  board(-5.8, 79.5, 0.5, 'i', 'WELCOME RECRUITS', 'FOLLOW THE YELLOW MARKERS');

  // ═════ B. 장애물 코스 ═════
  const W = PT.laneW; for (const s of [-1, 1]) fence([[s * (W + 0.3), 70], [s * (W + 0.3), 24], [s * 6.4, 24], [s * 6.4, 18.4], [s * 4.9, 18.4]]);
  { // 1. 낮은 틀 (앉아서 지나감): 통나무 틀 5개 + 위장망
    const [a, b] = PT.low, D = a - b; for (let i = 0; i <= 4; i++) { const z = a - D * i / 4; for (const s of [-1, 1]) cyl(O, s * (W - 0.05), 0.86, z, 0.11, 0.1, 1.9, wood, 9); cyl(O, 0, 1.45, z, 0.1, 0.1, W * 2, wood, 9, { rz: HP }); }
    for (const s of [-1, 0, 1]) cyl(O, s * (W - 0.1), 1.62, (a + b) / 2, 0.07, 0.07, D + 0.5, wood, 8, { rx: HP }); { const g = new THREE.PlaneGeometry(W * 2, D + 0.6, 12, 12), p = g.attributes.position, uv = g.attributes.uv; g.rotateX(-HP); for (let i = 0; i < p.count; i++) { p.setY(i, 0.05 * Math.sin(p.getX(i) * 3) * Math.cos(p.getZ(i) * 2.6)); uv.setXY(i, p.getX(i), p.getZ(i)); } put(O, 0, 1.72, (a + b) / 2, 1, 1, 1, camoM, { geo: g }); }
    for (let i = 0; i < 4; i++) { const z = a - D * (i + 0.5) / 4; for (let j = -3; j <= 3; j++) wire.push(-W, Y0 + 1.4, z + j * 0.18, W, Y0 + 1.4 + 0.03 * j, z - j * 0.18); }
    box(0, 1.52, a + 0.16, W * 2, 0.3, 0.05, yellow); B.hit(O, 0, 2.6, (a + b) / 2, W * 2 + 0.4, 2.5, D + 0.3); board(-W - 1.7, a + 1.5, 0.35, '1', 'LOW CRAWLWAY', 'CROUCH'); }
  { // 2. 높은 단 두 개
    const [a, b] = PT.step, m = (a + b) / 2, blk = (z0, z1, h) => { const d = z0 - z1, z = (z0 + z1) / 2; box(0, h / 2, z, W * 2 - 0.1, h - 0.12, d - 0.1, wood, { col: false }); box(0, h - 0.05, z, W * 2, 0.1, d, plank); for (let i = 0; i <= 5; i++) for (const zz of [z0 + 0.02, z1 - 0.02]) box(-W + 0.1 + i * (W * 2 - 0.2) / 5, h / 2, zz, 0.14, h - 0.02, 0.1, wood); B.hit(O, 0, h / 2, z, W * 2, h, d); };
    blk(a, m, 0.8); blk(m, b, 1.6); box(0, 0.75, a + 0.075, W * 2, 0.1, 0.03, yellow); box(0, 1.55, m + 0.075, W * 2, 0.1, 0.03, yellow); board(W + 1.7, a + 1.2, -0.35, '2', 'STEP TOWER', 'JUMP UP'); }
  for (const z of PT.hurdle) { for (const x of [-2.1, 0, 2.1]) kt.prop('jerseyHazard', x, z, 0); box(0, 0.3, z, W * 2, 0.6, 0.2, conc); B.hit(O, 0, 0.4, z, W * 2, 0.8, 0.4); }
  board(-W - 1.7, PT.hurdle[0] + 1.4, 0.35, '3', 'BARRICADES', 'JUMP OVER');
  { const [a, b] = PT.sprint; for (const x of [-1.1, 1.1]) box(x, 0.012, (a + b) / 2, 0.09, 0.02, a - b, white, { shadow: false }); for (let i = 0; i < 6; i++) box(-2.65 + i * 1.06, 0.013, b, 0.53, 0.02, 0.5, i % 2 ? dark : white, { shadow: false }), box(-2.12 + i * 1.06, 0.013, b, 0.53, 0.02, 0.5, i % 2 ? white : dark, { shadow: false }); for (const s of [-1, 1]) cyl(O, s * 3, 1.6, b, 0.05, 0.05, 3.2, steel, 8); box(0, 3, b, 6, 0.62, 0.06, dark); sign(O, 0, 3, b + 0.04, 5.8, 0.52, 'SPRINT TO THE LINE', '#7c2a20', '#f0e6d0'); }

  // ═════ C. 포화 속 포복: 콘크리트 방벽 복도, 북쪽 끝에 포탑 두 대 ═════
  const tm = kt.WM.barrier.mat, twall = (x, z, ry) => { put(O, x, -0.1, z, 1, 1, 1, tm, { geo: tee(), ry }); };
  const tline = (ax, az, bx, bz) => { const D = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(D / 4.95)), ry = Math.atan2(-(bz - az), bx - ax); for (let i = 0; i < n; i++) twall(ax + (bx - ax) * (i + 0.5) / n, az + (bz - az) * (i + 0.5) / n, ry); B.hit(B.frame((ax + bx) / 2, (az + bz) / 2, ry, Y0), 0, 1.75, 0, D, 3.5, 0.6); k.footprints.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: D, d: 0.6, rot: ry, c: '#8d877c' }); };
  tline(4.9, 18.4, 4.9, -14); tline(-4.9, 18.4, -4.9, -1.4); tline(-4.9, -8.6, -4.9, -14); hesco(-4.6, 19.9, 1.3, 19.9, 2);
  for (const s of [-1, 1]) { const [tx, tz] = PT.lane.tur[s < 0 ? 0 : 1]; box(tx, 0.06, tz, 2, 0.12, 2, conc, { col: true }); for (const a of [-0.62, 0.62]) kt.prop('sandbags', tx + a * 1.5, tz + 1.5, 0); }
  hesco(-4.6, -15, 4.6, -15, 2); hesco(-4.6, -16.2, 4.6, -16.2, 1);
  for (const s of [-1, 1]) for (let z = 15; z > -4; z -= 6.3) { coil(s * 4.05, z, s * 4.05, z - 5, Y0, 0.34); for (const q of [0, 2.5, 5]) box(s * 4.05, 0.45, z - q, 0.05, 0.9, 0.05, wood); }
  for (const [x, z, r] of [[-1.8, 11, 1.7], [1.9, 5, 1.9], [-1.4, -0.6, 1.6]]) { T.paint2(x, z, r, 3, 255, 0.7); for (let i = 0; i < 8; i++) { const a = rand() * 6.28; kt.scatter(kt.chunkGeo, kt.chunkMat, x + Math.cos(a) * r, Y0 + 0.03, z + Math.sin(a) * r, 0.2 + rand() * 0.25, 0.14, 0.22, rand() * 6, 0, 0, 0x9a8a6c); } }
  box(0, 0.012, PT.lane.z0, 7.6, 0.02, 0.22, yellow, { shadow: false }); board(-3.4, 21.9, 0, '4', 'LIVE FIRE LANE', 'STAY LOW');
  hesco(-5.4, -1.4, -8, -1.4, 2); hesco(-5.4, -8.6, -8, -8.6, 2);

  // ═════ D. 부상 훈련장 ═════
  { const H = PT.hut, F = B.shed(H.x, H.z, HP, { w: H.w, d: H.d, h: 3.4, wall: MT.iron(0xd2c8b0), roof: MT.iron2(0xb8ae98), rise: 1.1, ruin: 0, y: Y0, door: 3.4, map: '#8c836e' });
    sign(F, 0, 3.12, H.d / 2 + 0.12, 4.6, 0.56, 'INJURY SIMULATOR', '#7c2a20', '#f0e6d0'); board(-7.4, -0.3, 2.68, '5', 'INJURY SIM', 'TREAT YOURSELF');
    for (const x of [-10, -15.4]) { box(x, 3.3, -5, 1.3, 0.07, 0.2, white); box(x, 3.255, -5, 1.2, 0.03, 0.14, L.flat(0xfff2d8, 0.3, 0, { emissive: 0xffe6c0, emissiveIntensity: 6 }), { shadow: false }); }
    box(-16.6, 0.45, -7.4, 0.7, 0.08, 1.7, white); for (const z of [-8.1, -6.7]) box(-16.6, 0.21, z, 0.6, 0.42, 0.06, steel); box(-9.4, 0.9, -8, 1.6, 0.06, 0.6, steel, { col: true }); for (const x of [-10.1, -8.7]) box(x, 0.45, -8, 0.05, 0.9, 0.5, steel); for (let i = 0; i < 5; i++) box(-10 + i * 0.3, 1.0, -8.02 + (i % 2) * 0.14, 0.2, 0.14 + (i % 3) * 0.05, 0.16, i % 2 ? white : red); }

  // ═════ E. 권총 사격장 ═════
  const roofLine = (x0, x1, z0, z1, h) => { T.rect(2, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 2.4, z1 - z0 + 2.4, 0, 3, 255, 0.4); const cx2 = (x0 + x1) / 2, cz2 = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, n = Math.max(2, Math.round((w > d ? w : d) / 4)); box(cx2, 0.03, cz2, w, 0.1, d, conc, { col: false }); for (let i = 0; i <= n; i++) for (const e of [0, 1]) { const x = w > d ? x0 + 0.15 + i * (w - 0.3) / n : e ? x1 - 0.15 : x0 + 0.15, z = w > d ? (e ? z1 - 0.15 : z0 + 0.15) : z0 + 0.15 + i * (d - 0.3) / n; box(x, h / 2, z, 0.14, h, 0.14, wood); B.hit(O, x, h / 2, z, 0.14, h, 0.14); } box(cx2, h + 0.06, cz2, w + 0.8, 0.07, d + 0.8, MT.iron2(0xb8ae98)); for (const e of [-1, 1]) if (w > d) box(cx2, h - 0.06, cz2 + e * (d / 2 - 0.15), w, 0.16, 0.12, wood); else box(cx2 + e * (w / 2 - 0.15), h - 0.06, cz2, 0.12, 0.16, d, wood); };
  roofLine(-36, -17.5, -16, -11.8, 2.9);
  const bench = (x0, x1, z, dz = 0.55) => { const w = x1 - x0, x = (x0 + x1) / 2; box(x, 0.98, z, w, 0.07, dz, plank); for (const a of [x0 + 0.12, x1 - 0.12]) box(a, 0.48, z, 0.1, 0.96, dz - 0.1, wood); box(x, 0.55, z - dz / 2 + 0.04, w, 0.8, 0.05, plank); B.hit(O, x, 0.5, z, w, 1.02, dz); };
  bench(-31.2, -27.9, -15.2); bench(-27.4, -23.2, -15.2); bench(-22.4, -19, -15.2);
  for (const x of [-33.6, -18.2]) kt.prop('sandbags', x, -15.6, 0);
  fence([[-18, -8.6], [-15.2, -8.6], [-15.2, -18]]); fence([[-18, -1.4], [-18, 5], [-38, 5], [-38, -7.8]]); fence([[-38, -12.2], [-38, -24]]);
  board(-20.6, -9.4, 0.4, '6', 'PISTOL RANGE', 'LIVE AMMUNITION'); kt.prop('drumPallet', -35.2, 3.2, 0.1); kt.prop('crate', -20, 3.4, 0.3); kt.prop('crate', -21.4, 3.7, 0); skin('fac/genset', -30.5, 3.4, 0); skin('fac/tent', -25.4, 1.2, HP, { map: '#8d835f' });
  for (const z of [-20, -24, -28]) for (const x of [-33.4, -18.6]) kt.prop('cone', x, z, z); for (const [x, m] of [[-34, '10'], [-34, '20']]) { const z = m === '10' ? -25 : -35; box(x, 0.45, z, 0.07, 0.9, 0.07, wood); sign(O, x, 0.95, z + 0.05, 0.62, 0.42, m + 'm', '#e4dcc4', '#20221e'); }

  // ═════ F. 화력 지원 관측대 ═════
  { const D = PT.deck, x0 = -58, x1 = -44, z0 = -16, z1 = -10.4; box((x0 + x1) / 2, D.y - 0.06, (z0 + z1) / 2, x1 - x0, 0.12, z1 - z0, plank); B.hit(O, (x0 + x1) / 2, D.y / 2, (z0 + z1) / 2, x1 - x0, D.y, z1 - z0); for (let i = 0; i <= 5; i++) for (const z of [z0 + 0.1, z1 - 0.1]) box(x0 + 0.1 + i * (x1 - x0 - 0.2) / 5, D.y / 2, z, 0.16, D.y, 0.16, wood); box((x0 + x1) / 2, D.y / 2 - 0.05, z1 - 0.02, x1 - x0, D.y - 0.1, 0.05, plank); box((x0 + x1) / 2, D.y / 2 - 0.05, z0 + 0.02, x1 - x0, D.y - 0.1, 0.05, plank);
    for (const x of [-46.4, -55.6]) { const a = Math.atan2(D.y, 3); put(O, x, D.y / 2 - 0.06, z1 + 1.5, 2.8, 0.1, Math.hypot(3, D.y), plank, { rx: a, col: true }); }
    for (let x = x0 + 1.2; x < x1; x += 2.3) kt.place('zp:sandbags', kt.P.sandbags, x, z0 + 0.5, 0, { y: Y0 + D.y }); B.hit(O, (x0 + x1) / 2, D.y + 0.35, z0 + 0.35, x1 - x0, 0.7, 0.5);
    for (const [x, z] of [[x0 + 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1], [x0 + 0.1, z1 - 0.1], [x1 - 0.1, z1 - 0.1], [-51, z1 - 0.1]]) { box(x, D.y + 1.35, z, 0.13, 2.7, 0.13, wood); }
    for (const s of [x0 + 0.1, x1 - 0.1]) for (const y of [0.5, 1]) box(s, D.y + y, (z0 + z1) / 2, 0.06, 0.09, z1 - z0, wood); box(-51, D.y + 1, z1 - 0.1, 5.6, 0.09, 0.06, wood); box(-51, D.y + 0.5, z1 - 0.1, 5.6, 0.09, 0.06, wood); for (const s of [x0 + 0.1, x1 - 0.1]) B.hit(O, s, D.y + 0.6, (z0 + z1) / 2, 0.12, 1.2, z1 - z0); B.hit(O, -51, D.y + 0.6, z1 - 0.1, 5.6, 1.2, 0.12);
    const Y2 = D.y + 2.75, g = new THREE.PlaneGeometry(x1 - x0 + 1, z1 - z0 + 1, 12, 6), p = g.attributes.position, uv = g.attributes.uv; g.rotateX(-HP); for (let i = 0; i < p.count; i++) { const a = p.getX(i) / 7, b = p.getZ(i) / 3; p.setY(i, -0.25 * Math.abs(Math.sin(a * PI)) * (1 - b * b * 0.4)); uv.setXY(i, p.getX(i), p.getZ(i)); } g.computeVertexNormals(); put(O, -51, Y2, (z0 + z1) / 2, 1, 1, 1, camoM, { geo: g });
    skin('fac/radio', -57.2, -12.2, HP, { dy: D.y, col: false }); board(-42.2, -5.5, 2.4, '7', 'FIRE SUPPORT', 'CALL IT IN'); 
    fence([[-38, -4.5], [-64, -4.5], [-64, -7.6]]); fence([[-64, -11.6], [-64, -24]]); hesco(-44, -17, -39, -17, 1); hesco(-63, -17, -58, -17, 1); }
  // 폭격장: 표적 차량 · 잔해 · 방호벽
  kt.wreck(-46, -50, 0.7, true); kt.wreck(-57, -42, 2.2, false); kt.car(-43.5, -39, 0.4, true); for (const [x, z, r] of [[-53, -55, 0.3], [-49, -36, 0], [-60, -52, 1.2]]) kt.prop('jersey', x, z, r); kt.rubble(-59, -58, 3, LITE ? 6 : 14, 1.2); kt.container(-44, -58, 0.3, 'burnt');

  // ═════ G·H. 소총 사격장 (서쪽을 보고 쏨) ═════
  roofLine(-74.6, -68.6, -6, 10, 2.9); const benchX = (x, z0, z1) => { const w = z1 - z0, z = (z0 + z1) / 2; box(x, 0.98, z, 0.55, 0.07, w, plank); for (const a of [z0 + 0.12, z1 - 0.12]) box(x, 0.48, a, 0.45, 0.96, 0.1, wood); box(x - 0.24, 0.55, z, 0.05, 0.8, w, plank); B.hit(O, x, 0.5, z, 0.55, 1.02, w); };
  benchX(-73, -4.4, 1.2); benchX(-73, 3.4, 8.4); fence([[-64, -4.5], [-64, 16], [-66, 16]]); fence([[-70, 16], [-74.6, 16]]); board(-65.4, -2.6, -HP - 0.5, '8', 'RIFLE RANGE', 'AIM · CONTROL · RELOAD'); board(-65.4, 12.8, -HP - 0.3, '9', 'SUPPORT DROP', 'STRATAGEMS');
  for (const [z, h] of [[-9, 1], [14, 1]]) hesco(-74.8, z, -80, z, h); for (const [m, x] of [['25', -98], ['15', -88]]) { box(x, 0.45, -11, 0.07, 0.9, 0.07, wood); sign(O, x + 0.05, 0.95, -11, 0.62, 0.42, m + 'm', '#e4dcc4', '#20221e', HP); }
  kt.prop('crate', -66, 14, 0.2); kt.prop('palletStack', -66.2, 6, 0); kt.prop('trashCan', -65, 9.4, 0); kt.wreck(-94, -9, 1.1, false); kt.prop('jersey', -86, 13, 0.2); kt.prop('jersey', -95, 17, 1.3);

  // ═════ I. 지원 투하장 ═════
  fence([[-64, 16], [-50, 16], [-50, 46], [-57.8, 46]]); fence([[-62.2, 46], [-112, 46]]); for (const z of [19, 24, 29, 34, 39]) if (z !== 29) { hesco(-74.4, z - 1.7, -74.4, z + 1.7, 1); }
  for (const [x, z] of [[-60, 24], [-60, 33]]) { for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; if (i % 4 === 3) continue; put(O, x + Math.cos(a) * 2.6, 0.012, z + Math.sin(a) * 2.6, 0.42, 0.02, 0.16, yellow, { ry: -a + HP, shadow: false }); } } kt.prop('cargoPallet', -52, 20, 0.1); kt.prop('cargoPallet', -52.1, 22, 0); kt.prop('drumPallet', -52, 38, 0.2); kt.prop('ibc', -52.2, 41, 0); light(-51.4, 44.6, 0.7); kt.wreck(-90, 34, 0.4, true); kt.prop('jersey', -84, 38, 0.4);

  // ═════ J. 최종 시험장 (언덕 진지) ═════
  fence([[-34, 46], [-50, 46]]); fence([[-34, 46], [-34, 83.6]]); fence([[-34, 88.4], [-34, 104], [-92, 104]]); board(-54.6, 51.6, -2.45, '10', 'FINAL EXERCISE', 'RAISE THE FLAG'); { const [hx2, hz2] = PT.final.hill; for (const a of [2.4, 3.1, 3.9, 0.5, 4.75]) { const x = hx2 + Math.cos(a) * 7.4, z = hz2 + Math.sin(a) * 7.4; kt.prop('sandbags', x, z, -a - HP); } }
  { const [x, z] = PT.final.term; box(x, 0.05, z, 3, 0.1, 3, conc, { col: true }); camo(x - 0.2, z - 0.4, 5.4, 5, 2.9, 0); kt.prop('ammoCrate', x + 1.9, z - 1.5, 0.3); } { const [x, z] = PT.final.flag; box(x, 0.5, z, 1.7, 1, 0.7, olive, { col: true }); kt.prop('ammoCrate', x + 1.6, z + 0.1, 0.2); camo(x, z, 4.6, 4, 2.8, 0.1); }
  kt.container(-38.4, 66, HP, 'green'); kt.container(-38.4, 73, HP + 0.03, 'rust'); kt.container(-41.4, 97, 0.06, 'blue'); kt.prop('waterBarrier', -70, 66, 0.4); kt.prop('waterBarrier', -72, 90, 1.2); kt.wreck(-76, 74, 0.5, false); kt.rubble(-78, 92, 3, LITE ? 6 : 14, 1.3); for (const [x, z, r] of [[-68, 88, 0.5], [-67, 70, 2.6], [-52, 90, -0.6]]) kt.prop('jersey', x, z, r);
  light(-36, 80, 0); light(-46, 49, 0.6);

  // ═════ K. 수료식장 ═════
  fence([[-34, 72], [-9, 72]]); { const [sx, sz] = PT.grad.stage; box(sx, 0.3, sz, 5, 0.6, 9, plank, { col: true }); box(sx - 2.7, 0.15, sz, 0.5, 0.3, 3, plank, { col: true }); for (const z of [-4.3, 4.3]) box(sx + 2.2, 2.2, sz + z, 0.14, 4.4, 0.14, steel); box(sx + 2.24, 2.55, sz, 0.08, 3.2, 8.7, dark); B.hit(O, sx + 2.3, 2, sz, 0.3, 4, 9);
    // 단상 뒤 현수막 (해를 등지고 있어 스스로 조금 밝게)
    const bn = cnv(1024, 400, (x) => { const g = x.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#36442f'); g.addColorStop(1, '#232d20'); x.fillStyle = g; x.fillRect(0, 0, 1024, 400); x.fillStyle = '#d0a01e'; x.fillRect(0, 0, 1024, 14); x.fillRect(0, 386, 1024, 14);
      for (const [a, s] of [[110, 1], [914, -1]]) { x.save(); x.translate(a, 196); x.scale(s, 1); x.strokeStyle = '#d0a01e'; x.lineWidth = 16; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-46, -64 + i * 46); x.lineTo(0, -100 + i * 46); x.lineTo(46, -64 + i * 46); x.stroke(); } x.restore(); }
      x.textAlign = 'center'; x.fillStyle = '#ece6d4'; x.font = '900 104px Arial Narrow, Arial'; x.fillText('TASK FORCE 09', 512, 178); x.fillStyle = '#d0a01e'; x.font = '800 46px Arial'; x.fillText('RECRUIT GRADUATION', 512, 250); x.fillStyle = 'rgba(236,230,212,.75)'; x.font = '700 30px Arial'; x.fillText('CAMP STONE MESA TRAINING CENTER', 512, 312); });
    bn.emissiveMap = bn.map; bn.emissive = new THREE.Color(0xffffff); bn.emissiveIntensity = 0.32; const bg = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.1), bn); bg.position.set(sx + 2.18, Y0 + 2.55, sz); bg.rotation.y = -HP; bg.receiveShadow = true; scene.add(bg);
    for (let i = 0; i < 4; i++) for (const z of [-4, 4]) kt.prop('cone', sx - 4 - i * 1.6, sz + z, 0);
    for (const z of [80, 84.5, 91.5, 96]) box(-30.6, 0.02, z, 0.9, 0.02, 3, white, { shadow: false }); for (const z of [76, 99.6]) { kt.prop('bench', -24, z, z < 80 ? 0 : PI); kt.prop('bench', -20, z, z < 80 ? 0 : PI); } light(-31, 74, 0.4); }

  // ═════ 막사 · 차고 · 가운데 마당 (꾸밈) ═════
  for (const z of [66, 46, 26]) B.shed(28.6, z, -HP, { w: 9, d: 14, arch: true, ruin: 0, y: Y0, wall: MT.iron2(0xc8bea4), map: '#8c836e', door: 3.6 });
  for (const [z, t] of [[66, 'BARRACKS A'], [46, 'BARRACKS B'], [26, 'MESS HALL']]) { const F = at(21.2, z, -HP); for (const s of [-0.8, 0.8]) put(F, s, 0.6, 0, 0.08, 1.2, 0.08, wood); sign(F, 0, 1.2, 0.05, 1.9, 0.46, t, '#2b3327', '#e9e0c8'); }
  fence([[12.4, -16], [12.4, 68]], { barb: false });
  B.tower(9.4, 21, 'look', { y: Y0 }); B.tower(-42, 20, 'look', { y: Y0 }); B.tower(20.4, -30, 'look', { y: Y0 }); B.tower(-10, 40, 'water', { y: Y0 }); B.mast(30, -14, { h: 36, y: Y0 }); if (sk) skin('fac/tower', -30, 30, 0.4, { map: '#7a7468' });
  for (const [x, z, r] of [[-14, 24, 0], [-22, 24, 0], [-14, 32.5, 0]]) skin('fac/tent', x, z, r + HP, { map: '#8d835f' }); camo(-26.5, 14, 9, 6.4, 3.4); kt.container(-30, 40.5, 0.02, 'green'); kt.container(-23.4, 40.6, 0, 'green'); kt.container(-30, 43.3, 0, 'rust'); kt.container(-30, 40.5, 0.05, 'blue', { y: 2.6 }); kt.yard(-20, 52, 0.4);
  for (const [x, z, r] of [[25, 4, HP], [25, -3.4, HP]]) skin('fac/apc', x, z, r, { map: '#5d5a48' }); for (const [x, z, r] of [[7.6, 58, 0.05], [8, 50, 0], [7.8, 42, -0.05]]) skin('cars/pickup', x, z, r, { map: '#7a745e' }); for (const [x, z] of [[24.6, -12], [27, -12.4], [24.8, -14.6]]) kt.prop('drumPallet', x, z, 0.1); skin('fac/genset', 22.6, 12, HP); skin('fac/trailer', 24.4, 80, HP);
  B.poles([-70, -30, 10, 50, 90].map(z => [36, z, 0])); for (const [x, z] of [[12, 72], [12, 10], [-41, -2], [-10.6, 66]]) light(x, z, x);
  for (const z of [92, 60, 28, -4]) kt.prop('streetLight', 20.6, z, PI);

  // ═════ 둘레: 철망 + 보이지 않는 벽 ═════
  const { x0, x1, z0, z1 } = RECT, P4 = [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
  for (let i = 0; i < 4; i++) { const [ax, az] = P4[i], [bx, bz] = P4[i + 1]; if (i === 2) { chain(x1, z1, 4.6, z1, { hit: false }); chain(-4.6, z1, x0, z1, { hit: false }); } else chain(ax, az, bx, bz, { hit: false }); }
  for (const [x, z, w, d] of [[x0 - 0.5, cz, 1, 200], [x1 + 0.5, cz, 1, 200], [cx, z0 - 0.5, 160, 1], [cx, z1 + 0.5, 160, 1]]) physics.addStaticBox(x, Y0 + 20, z, w / 2, 24, d / 2);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x54524c, transparent: true, opacity: 0.85 })); l.userData.noCull = true; scene.add(l); }

  // ───── 식물 (철조망 밖에만) → 땅 ─────
  const free = (x, z, r) => x < x0 - 4 - r || x > x1 + 4 + r || z < z0 - 4 - r || z > z1 + 4 + r, noRoad = { dist: (x, z) => (z > z1 ? Math.abs(x) - 3.7 : 99) };
  const plan = planFlora(T, bio, rand, noise, { roads: noRoad, places: [], free, zmin: -330 }); shadeFlora(T, plan, physics); T.addCollider(physics); await T.build(scene, { quality, renderer });
  const flora = await new Flora(scene, T, bio, { quality }).build(plan, physics);
  kt.finish(); B.finish?.(); coverTops(scene, bio, new Set([...B.floors, ...kt.B.floors]));

  const inPlay = (x, z) => x > x0 + 1 && x < x1 - 1 && z > z0 + 1 && z < z1 - 1, hide = T.ground(-292, 292);
  return {
    spawn: { x: PT.start[0], y: Y0, z: PT.start[1], yaw: 0 }, footprints: k.footprints, roads: [], roadLines: [], mapImage: T.mapImage(LITE_DEV ? 512 : 1024), mapMarks: [], interactables: ctx.interactables, dynamic: [], bound: 300, lamps: [], signs: [], ground: gy,
    zone: { sites: [], drops: [PT.start], exfil: [PT.start], spots: [PT.start], inPlay, grid: [], feat: kt.occ, label: () => '' }, bio, terrain: T, flora, camp: { y: Y0 },
    tick: (dt, cam) => { T.update(cam); flora.update(cam); for (const f of ctx.anim) f(dt, cam); },
    dummySpots: Array.from({ length: 4 }, (_, i) => ({ p: [-292 + i * 1.2, hide, 293], yaw: 0 })),
  };
}
