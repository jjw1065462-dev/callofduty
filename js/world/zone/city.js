// 도심 (격리구역 7지구): 바둑판 거리 + 층마다 창이 있는 중층 건물(무너진 단면 · 층 바닥 · 철근) + 큰 건물 + 고가도로 + 강변
//   판마다: 거리 간격 · 목표 구역 · 큰 건물 자리 · 무너진 모양 · 길을 막은 잔해가 달라짐. 땅은 평평(0m)하고 무너진 자리만 솟음
import * as THREE from 'three';
import { ubox, shard } from './tools.js';
import { mergeGeometries } from '../../../lib/jsm/utils/BufferGeometryUtils.js';
import { cityBack } from './cityBack.js';
import { Puffs } from './puffs.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion, E = THREE.Euler, ONE = new V3(1, 1, 1);
const HALF = 300, RZ = -262, OZ = 240, OY = 9, OW = 16, SW = 3.4;   // 강 · 고가도로(z, 높이, 폭) · 인도 폭
const RAMPS = [[-232, -1], [-150, -1], [-78, -1], [150, -1], [236, -1], [-30, 1], [190, 1]];
const BAY = 3, FH = 3, GH = 4.5;   // 창 한 칸 · 층 높이 · 1층 높이

// ───── 거리 · 구역 계획 ─────
export function cityPlan(rand) {
  const j = (v, a) => v ? v + Math.round((rand() - 0.5) * 2 * a) : 0, xs = [-180, -90, 0, 90, 180].map(v => j(v, 9)), zs = [-180, -90, 0, 90, 172].map(v => j(v, 7)), wd = (v) => v === 0 ? 13 : 8.6;
  const line = (a, b, f) => { const n = Math.round(Math.abs(b - a) / 10), o = []; for (let i = 0; i <= n; i++) o.push(f(a + (b - a) * i / n)); return o; };
  const lines = [[line(-336, 336, t => [t, -246]), 7.4, 'road']]; for (const x of xs) lines.push([line(-246, 336, t => [x, t]), wd(x), x ? 'road' : 'high']); for (const z of zs) lines.push([line(-336, 336, t => [t, z]), wd(z), z ? 'road' : 'high']);
  const X = [-HALF, ...xs, HALF], Z = [-246, ...zs, 226], blocks = [];
  for (let i = 0; i + 1 < X.length; i++) for (let k = 0; k + 1 < Z.length; k++) {
    const x0 = X[i] + (i ? wd(X[i]) / 2 + SW : 3), x1 = X[i + 1] - (i + 2 < X.length ? wd(X[i + 1]) / 2 + SW : 3), z0 = Z[k] + (k ? wd(Z[k]) / 2 : 3.7) + SW, z1 = Z[k + 1] - (k + 2 < Z.length ? wd(Z[k + 1]) / 2 + SW : 1); blocks.push({ x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 });
  }
  for (let i = blocks.length - 1; i > 0; i--) { const n = Math.floor(rand() * (i + 1)); [blocks[i], blocks[n]] = [blocks[n], blocks[i]]; }
  const places = [{ kind: 'cstart', x: 0, z: 27, r: 12 }], sites = [], KINDS = ['nest', 'nest', 'relay', 'jammer', 'nest', 'jammer', 'nest'];
  for (const need of [95, 78]) for (const b of blocks) if (!b.use && sites.length < (need > 90 ? 7 : 5) && b.w > 44 && b.d > 40 && Math.hypot(b.x, b.z - 27) > 62 && sites.every(o => Math.hypot(o.x - b.x, o.z - b.z) >= need)) { b.use = 'site'; sites.push(b); places.push({ kind: 'site', site: KINDS[sites.length - 1], x: b.x, z: b.z, r: 20, b }); }
  const big = ['cparking', 'ctower', 'chospital', 'ccrane', 'cpark', 'gas', 'camp', 'cbus', 'cpark'], names = big.slice(); for (const b of blocks) { if (b.use || !names.length || b.w < 48 || b.d < 46) continue; const kind = names.shift(); b.use = kind; places.push({ kind, major: true, x: b.x, z: b.z, r: kind === 'gas' || kind === 'camp' ? 24 : 16, b }); }
  for (const b of blocks) if (!b.use) places.push({ kind: 'crow', x: b.x, z: b.z, r: 6, b });
  return { xs, zs, wd, lines, blocks, places, exfil: [[0, RZ + 11], [-150, RZ + 10], [150, RZ + 10]] };
}

// ───── 도구 ─────
const kit = (ctx) => ctx.ck ||= (() => {
  const { bd, kt, rand, LITE } = ctx, { B, rr, pick } = kt, M = bd.MT, cache = {};
  const quads = (list) => { const p = [], n = [], uv = [], ix = []; for (const [a, b, c, d, N] of list) { const A = new V3(...a), e1 = new V3(...b).sub(A), e2 = new V3(...d).sub(A), f = e1.cross(e2).dot(new V3(...N)) < 0, vs = f ? [a, d, c, b] : [a, b, c, d], o = p.length / 3; for (const v of vs) { p.push(...v); n.push(...N); uv.push(...(Math.abs(N[2]) > 0.5 ? [v[0], v[1]] : Math.abs(N[0]) > 0.5 ? [v[2], v[1]] : [v[0], v[2]])); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
  const rect = (x0, x1, y0, y1, z, s = 1) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, s]];
  // 창 한 칸: 벽 · 깊이 있는 창틀 옆면 / 돌 받침 · 인방 / 창살 / 유리 · 어둠. (z = 0 이 바깥 면)
  const bay = (H, a, s, h, back = false) => cache['b' + [H, a, s, h, back]] ||= (() => { const t = s + h, D = 0.24, W = BAY / 2, q = [rect(-W, -a, 0, H, 0), rect(a, W, 0, H, 0), rect(-a, a, t, H, 0)]; if (s > 0.02) q.push(rect(-a, a, 0, s, 0), [[-a, s, 0], [a, s, 0], [a, s, -D], [-a, s, -D], [0, 1, 0]]); q.push([[-a, s, 0], [-a, t, 0], [-a, t, -D], [-a, s, -D], [1, 0, 0]], [[a, s, 0], [a, t, 0], [a, t, -D], [a, s, -D], [-1, 0, 0]], [[-a, t, 0], [a, t, 0], [a, t, -D], [-a, t, -D], [0, -1, 0]]); return quads(q); })();
  const plain = (H) => cache['p' + H] ||= quads([rect(-BAY / 2, BAY / 2, 0, H, 0)]);
  const inner = (H, a, s, h) => cache['i' + [H, a, s, h]] ||= quads(a ? [rect(-1.5, -a, 0, H, -0.24, -1), rect(a, 1.5, 0, H, -0.24, -1), rect(-a, a, s + h, H, -0.24, -1), rect(-a, a, 0, Math.max(0.01, s), -0.24, -1)] : [rect(-1.5, 1.5, 0, H, -0.24, -1)]);
  const boxes = (key, L) => cache[key] ||= mergeGeometries(L.map(([x, y, z, w, h, d]) => { const g = ubox(w, h, d).clone(); g.translate(x, y, z); return g; }));
  const sill = (a, s, h) => slim('s' + [a, s, h], LITE ? [[0, s - 0.06, 0.05, a * 2 + 0.3, 0.12, 0.2]] : [[0, s - 0.06, 0.05, a * 2 + 0.3, 0.12, 0.2], [0, s + h + 0.11, 0.02, a * 2 + 0.36, 0.22, 0.08]]);
  const bars = (a, s, h, n) => slim('f' + [a, s, h, n], [[0, s + 0.04, -0.17, a * 2, 0.08, 0.06], [0, s + h - 0.04, -0.17, a * 2, 0.08, 0.06], ...[-1, 1].map(e => [e * (a - 0.035), s + h / 2, -0.17, 0.07, h, 0.06]), ...(LITE ? [] : [[0, s + h * 0.55, -0.17, a * 2, 0.05, 0.05]]), ...Array.from({ length: n }, (_, i) => [-a + (i + 1) * a * 2 / (n + 1), s + h / 2, -0.17, 0.05, h, 0.05])]);
  const slim = (key, L) => cache[key] ||= quads(L.flatMap(([x, y, z, w, h, d]) => { const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2; return LITE ? [rect(x0, x1, y0, y1, z1)] : h > w ? [rect(x0, x1, y0, y1, z1), [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]], [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0]]] : [rect(x0, x1, y0, y1, z1), [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]]]; }));   // 뒷면 · 끝면 없는 가는 막대
  const pane = (a, s, h, z) => cache['g' + [a, s, h, z]] ||= quads([rect(-a, a, s, s + h, z)]);
  const shards = (a, s, h, v) => cache['h' + [a, s, h, v]] ||= (() => { const T = [[[-1, 0], [-0.1, 0], [-0.5, 0.25], [-1, 0.7]], [[1, 0], [1, 0.45], [0.55, 0.2], [0.2, 0]], [[-1, 1], [-1, 0.6 + v * 0.1], [-0.7, 0.8], [-0.2, 1]], [[1, 1], [0.3, 1], [0.6, 0.7 - v * 0.12], [1, 0.4]]]; return quads(T.filter((_, i) => i !== v).map(q => [...q.map(([x, y]) => [x * a, s + y * h, -0.19]), [0, 0, 1]])); })();
  const P23 = 2 / 3, mat = { brick: (t) => bd.pm('red_brick_03', P23, t), paint: (t) => bd.pm('painted_worn_brick', P23, t), plaster: (t) => bd.pm('damaged_plaster', 1 / 3, t), panel: (t) => bd.pm('concrete_wall_008', 1 / 3, t), stone: () => bd.pm('stone_brick_wall_001', 1 / 3, 0xffffff) };
  const STY = {   // a 반폭 · s 창턱 · h 창 높이 · n 창살
    brick: () => ({ m: mat.brick(pick([0xffffff, 0xd8c4b4, 0xe8d0c0])), g: pick([mat.stone(), mat.brick(0xb8a498), mat.stone()]), tr: M.conc(0xc8c0b0), a: 0.62, s: 0.75, h: 1.75, n: 0, corn: true, esc: 0.55 }),
    paint: () => ({ m: mat.paint(pick([0xe4d8c0, 0xc8c4b8, 0xd4b8a0, 0xb8bcb4])), g: mat.stone(), tr: M.conc(0xd0c8b8), a: 0.66, s: 0.75, h: 1.7, n: 1, corn: true, esc: 0.4 }),
    plaster: () => ({ m: mat.plaster(pick([0xf0e4d0, 0xd8dcd8, 0xe4d0b8])), g: mat.plaster(0xb8b0a4), tr: M.conc(0xc4bcac), a: 0.7, s: 0.8, h: 1.6, n: 1, corn: rand() < 0.5, esc: 0.15 }),
    panel: () => ({ m: mat.panel(pick([0xd8d4cc, 0xc8ccd0, 0xe0d8c8])), g: mat.panel(0xa8a49c), tr: M.conc(0xb0aca4), a: 1.2, s: 0.85, h: 1.55, n: 1, band: true, esc: 0 }),
    glass: () => ({ m: mat.panel(0xb4b8bc), g: mat.panel(0x9a9c9c), tr: M.steel(), a: 1.32, s: 0.35, h: 2.35, n: 2, band: true, esc: 0 }),
  };
  const SHOP = [0x7a2a24, 0x23415c, 0x4a5a2c, 0x2a5c4c, 0x8a5a20, 0x3c4a6a, 0x5a3048, 0x3a3a3a];

  // ───── 중층 건물 ─────  nx · nz: 칸 수, fl: 층, ruin: 0 멀쩡 ~ 1. 앞은 +z. 안은 못 들어감(무너진 자리만 열림)
  const block = (x, z, ry, { nx, nz, fl, sty, ruin = 0, shop = true, sides = 0.55, name = null, br: br0 = null, corner = null, roof = true }) => {
    const S = typeof sty === 'string' ? STY[sty]() : sty, w = nx * BAY, d = nz * BAY, F = bd.lot(x, z, ry, w, d, { dy: 0.04 }), TH = GH + (fl - 1) * FH, yf = (f) => f ? GH + (f - 1) * FH : 0, sd = rand() * 9;
    const [c0, c1] = corner || [rand() < 0.5 ? -1 : 1, rand() < 0.6 ? 1 : -1], cx = c0 * w / 2, cz = c1 * d / 2, br = br0 ?? (ruin > 0.34 ? Math.min(Math.max(w, d) * 0.85, 3.5 + ruin * 11 * rr(0.7, 1.15)) : 0), low = rr(0.1, 1.2);
    const top = (lx, lz) => { if (!br) return 1e9; const q = Math.hypot(lx - cx, lz - cz); if (q >= br) return 1e9; const v = low + (TH + 1.2) * Math.pow(q / br, 1.45) + (0.9 * Math.sin((lx + lz) * 0.9 + sd) + 0.55 * Math.sin((lx - lz) * 2.3 + sd * 2)); return Math.max(0, v); };
    const lead = [[0, d / 2, 0, nx, 1], [0, -d / 2, Math.PI, nx, 0], [w / 2, 0, Math.PI / 2, nz, 2], [-w / 2, 0, -Math.PI / 2, nz, 2]], near = (lx, lz) => br && Math.hypot(lx - cx, lz - cz) < br + 5, inM = br ? pick([M.inner(), M.wall2(), M.clean(0xb8c0b4)]) : null, add = (lx, y, lz, a, geo, m, sh = true, det = false) => bd.put(F, lx, y, lz, 1, 1, 1, m, { ry: a, geo, shadow: sh, det });
    for (const [ox, oz, a, n, kind] of lead) {
      const ux = Math.cos(a), uz = -Math.sin(a), at = (i) => [ox + ux * (i - n / 2) * BAY, oz + uz * (i - n / 2) * BAY], rich = kind === 1 || kind === 2 && sides > 0.5, dr = kind === 1 ? Math.floor(rr(0.25, 0.75) * n) : kind === 0 ? 0 : -1;
      for (let f = 0; f < fl; f++) {
        const H = f ? FH : GH, y = yf(f), wm = f ? S.m : S.g, shopF = !f && kind === 1 && shop; let run = 0;
        for (let i = 0; i < n; i++) {
          const [ax, az] = at(i), [bx, bz] = at(i + 1), [lx, lz] = at(i + 0.5), tl = top(ax, az) - y, tr = top(bx, bz) - y, r1 = rand(), r2 = rand(), r3 = rand();
          if (Math.min(tl, tr) >= H - 0.05) {
            const win = f ? rich ? r1 < 0.95 : r1 < 0.5 : shopF || rich ? r1 < 0.85 : r1 < 0.3, door = !f && i === dr, A = door ? 0.75 : shopF ? 1.22 : f ? S.a : Math.min(S.a, 0.8), s = door ? 0 : shopF ? 0.55 : f ? S.s : 1.5, h = door ? 2.5 : shopF ? 2.65 : f ? S.h : 1.5;
            if (!win && !door) { add(lx, y, lz, a, plain(H), wm); if (near(lx, lz)) add(lx, y, lz, a, inner(H, 0), inM, false); continue; }
            add(lx, y, lz, a, bay(H, A, s, h), wm); if (near(lx, lz)) add(lx, y, lz, a, inner(H, A, s, h), inM, false);
            if (!door && !(LITE && f > 2)) add(lx, y, lz, a, sill(A, s, h), S.tr, false, true); if (!door || r2 < 0.5) add(lx, y, lz, a, bars(A, s, h, door ? 1 : shopF ? 1 : S.n), shopF || door ? M.dark() : M.trim(), false, true);
            const open = near(lx, lz); if (r2 < 0.42 && !door) add(lx, y, lz, a, pane(A, s, h, -0.2), bd.glass, false); else { if (!open) add(lx, y, lz, a, pane(A, s, h, -0.238), M.black(), false); if (r2 > 0.62 && !door) add(lx, y, lz, a, shards(A, s, h, Math.floor(r3 * 3)), bd.glass, false, true); }
            if (r3 < (f ? 0.09 : 0.3) && !door) for (let b = 0; b < 3; b++) bd.put(F, lx + Math.sin(a) * 0.07, y + s + h * (0.18 + b * 0.32), lz + Math.cos(a) * 0.07, A * 2 + 0.3, 0.24, 0.04, M.planks(0xb8a890), { ry: a, rz: (r2 - 0.5) * 0.2 * (b - 1), shadow: false, det: true });
          } else if (Math.max(tl, tr) > 0.25) { const K = 3, ww = BAY / K; for (let q = 0; q < K; q++) { const hh = (t) => { const k = t / K, px = ax + (bx - ax) * k, pz = az + (bz - az) * k; return Math.min(H, Math.max(0, top(px, pz) - y)); }, hl = hh(q), hr = hh(q + 1); if (Math.max(hl, hr) < 0.15) continue; const [px, pz] = at(i + (q + 0.5) / K); bd.put(F, px - Math.sin(a) * 0.12, y, pz - Math.cos(a) * 0.12, 1, 1, 1, wm, { ry: a, geo: shard(ww, hl, hr, 0.24, (q - 1) * ww, 0) }); } }
        }
        // 층 띠 · 처마 · 가게 간판띠 (무너진 쪽은 끊김)
        for (let i = 0; i <= n; i++) { const [ax, az] = at(i), [bx, bz] = at(i + 1), ok = i < n && Math.min(top(ax, az), top(bx, bz)) >= y + H + 0.1; if (ok) { run++; continue; } if (run) { const [mx, mz] = at(i - run / 2), L = run * BAY, o = (v) => [mx + Math.sin(a) * v, mz + Math.cos(a) * v]; if (f === fl - 1 && S.corn) { const [px, pz] = o(0.16); bd.put(F, px, y + H + 0.02, pz, L + 0.5, 0.36, 0.55, S.tr, { ry: a }); const [qx, qz] = o(0.06); bd.put(F, qx, y + H - 0.32, qz, L + 0.1, 0.22, 0.2, S.tr, { ry: a, shadow: false }); } else if (S.band || !f) { const [px, pz] = o(0.03); bd.put(F, px, y + H - 0.02, pz, L + 0.12, f ? 0.3 : 0.34, 0.2, S.tr, { ry: a, shadow: false }); } if (shopF && run > 1) { const c = pick(SHOP), [px, pz] = o(0.08); bd.put(F, px, 3.72, pz, L - 0.5, 0.72, 0.14, bd.flat(c, 0.75), { ry: a, shadow: false }); if (rand() < 0.6) { const [qx, qz] = o(0.75); bd.put(F, qx, 3.2, qz, L * 0.8, 0.06, 1.45, bd.flat(c, 0.95), { ry: a, rx: 0.24 }); } } } run = 0; }
      }
    }
    // 바닥판 · 칸막이 · 기둥 (무너진 쪽에서 들여다보임)
    const conc = M.conc(0xb0aaa0);
    if (br) {
      const R1 = br + 4.6, qd = (hx, hz) => Math.hypot(hx - cx, hz - cz); bd.slab(F, -w / 2, -d / 2, w / 2, d / 2, 0.02, 0.2, conc, { col: false });
      for (let f = 1; f <= fl; f++) { const y = yf(f), last = f === fl; bd.slab(F, -w / 2 + 0.24, -d / 2 + 0.24, w / 2 - 0.24, d / 2 - 0.24, y + 0.02, 0.24, last ? M.tar() : conc, { hole: (hx, hz) => top(hx, hz) < y + 0.3 + 0.5 * Math.sin(hx * 3 + hz * 5 + sd) || !last && qd(hx, hz) > R1, col: false, step: LITE ? 1.5 : 1 }); }
      for (let i = 0; i <= nx; i += 2) for (let k = 0; k <= nz; k += 2) { const lx = Math.max(-w / 2 + 0.4, Math.min(w / 2 - 0.4, -w / 2 + i * BAY)), lz = Math.max(-d / 2 + 0.4, Math.min(d / 2 - 0.4, -d / 2 + k * BAY)); if (qd(lx, lz) > R1) continue; const h = Math.min(TH, top(lx, lz) + rr(0.4, 1.8)); if (h > 0.6) bd.put(F, lx, h / 2, lz, 0.42, h, 0.42, conc, { col: h > 1 }); }
      for (let f = 0; f < fl; f++) { const y = yf(f), H = f ? FH : GH, im = pick([inM, M.inner(), conc]); for (let k = 0; k < nz; k++) { const lz = -d / 2 + (k + 0.5) * BAY; let q0 = null; for (let i = 0; i <= nx; i++) { const lx = c0 > 0 ? w / 2 - i * BAY : -w / 2 + i * BAY; if (qd(lx, lz) > br + 2) { q0 = lx; break; } } if (q0 != null && Math.abs(q0) < w / 2 - 0.3) bd.put(F, q0, y + H / 2, lz, 0.12, H, BAY, im, { shadow: false, u0: lz }); } for (let i = 0; i < nx; i++) { const lx = -w / 2 + (i + 0.5) * BAY; let q0 = null; for (let k = 0; k <= nz; k++) { const lz = c1 > 0 ? d / 2 - k * BAY : -d / 2 + k * BAY; if (qd(lx, lz) > br + 2) { q0 = lz; break; } } if (q0 != null && Math.abs(q0) < d / 2 - 0.3) bd.put(F, lx, y + H / 2, q0, BAY, H, 0.12, im, { shadow: false, u0: lx }); } }
      // 잔해 더미: 땅이 솟음 (밟고 다님) + 조각 + 철근
      const [gx, gz] = F.at(cx * 0.92, cz * 0.92), pr = Math.min(9, br * 0.72), ph = Math.min(3, 0.7 + br * 0.17); ctx.T.bump(gx, gz, pr, ph); ctx.T.cut1(gx, gz, pr * 1.05, 0); ctx.T.paint2(gx, gz, pr * 1.25, 1, 255, 0.6); ctx.T.paint2(gx, gz, pr * 1.1, 3, 125, 0.5); kt.rubble(gx, gz, pr * 0.8, LITE ? 14 : 30, 1.2);
      if (!LITE) for (let f = 1; f < fl; f++) for (let i = 0; i < 4; i++) { const t = rr(0, 1.57), q = br * Math.pow(Math.max(0.05, (yf(f) - low) / (TH + 1.2)), 1 / 1.45), lx = cx - c0 * Math.cos(t) * q, lz = cz - c1 * Math.sin(t) * q; if (Math.abs(lx) > w / 2 - 0.4 || Math.abs(lz) > d / 2 - 0.4) continue; bd.bar(F, [lx, yf(f) - 0.1, lz], [lx + c0 * Math.cos(t) * rr(0.4, 1.1), yf(f) - rr(0.1, 0.8), lz + c1 * Math.sin(t) * rr(0.4, 1.1)], 0.03, M.rust()); }
    } else bd.put(F, 0, TH + 0.02, 0, w - 0.4, 0.2, d - 0.4, M.tar(), { shadow: false });
    // 난간벽 · 옥상 물건
    for (const [ox, oz, a, n] of lead) { const ux = Math.cos(a), uz = -Math.sin(a); let run = 0; for (let i = 0; i <= n; i++) { const p = (k) => [ox + ux * (k - n / 2) * BAY, oz + uz * (k - n / 2) * BAY], ok = i < n && Math.min(top(...p(i)), top(...p(i + 1))) >= TH + 0.4; if (ok) { run++; continue; } if (run) { const [mx, mz] = p(i - run / 2); bd.put(F, mx - Math.sin(a) * 0.12, TH + 0.4, mz - Math.cos(a) * 0.12, run * BAY, 0.8, 0.24, S.m, { ry: a, u0: 0 }); } run = 0; } }
    const free = (lx, lz) => top(lx, lz) > TH + 2, ro = (lx, lz) => [lx * (w / 2 - 2.2), lz * (d / 2 - 2.2)];
    if (roof) { const [a, b] = ro(-c0 * rr(0.3, 0.9), -c1 * rr(0.2, 0.9)); if (rand() < 0.6 && free(a, b)) { bd.put(F, a, TH + 1.25, b, 2.6, 2.4, 2.4, S.g); bd.put(F, a, TH + 2.5, b, 2.9, 0.14, 2.7, S.tr); bd.put(F, a, TH + 1.1, b + 1.22, 0.9, 2, 0.06, M.dark(), { shadow: false }); } for (let i = 0; i < 3; i++) { const [p, q] = ro(rr(-1, 1), rr(-1, 1)); if (free(p, q) && Math.hypot(p - a, q - b) > 2.6) { bd.put(F, p, TH + 0.6, q, 1.3, 0.95, 1, M.steel()); bd.cyl(F, p, TH + 1.1, q, 0.36, 0.36, 0.1, M.dark(), 10, { shadow: false }); } }
      if (S.corn && rand() < 0.42) { const [p, q] = ro(-c0 * 0.4, -c1 * 0.7); if (free(p, q)) { for (const e of [-0.8, 0.8]) for (const g of [-0.8, 0.8]) bd.bar(F, [p + e, TH, q + g], [p + e, TH + 2, q + g], 0.12, M.steel()); bd.cyl(F, p, TH + 3.3, q, 1.25, 1.2, 2.6, M.wood(0x9a8a78), 14); bd.cyl(F, p, TH + 5, q, 1.4, 0.1, 0.9, M.dark(), 14); } } }
    // 바깥 비상계단
    if (rand() < S.esc && fl > 2) { const i = Math.floor(rr(1, nx - 1)), lx = -w / 2 + (i + 0.5) * BAY, z0 = d / 2; if (top(lx - 2.6, z0) > TH + 1 && top(lx + 2.6, z0) > TH + 1) for (let f = 1; f < fl; f++) { const y = yf(f) + 0.5, r = M.rust(); bd.put(F, lx, y, z0 + 0.65, 4.2, 0.07, 1.2, r); for (const h of [0.5, 1]) bd.put(F, lx, y + h, z0 + 1.23, 4.2, 0.04, 0.04, r, { shadow: false }); for (const e of [-2.1, -0.7, 0.7, 2.1]) bd.put(F, lx + e, y + 0.5, z0 + 1.23, 0.04, 1, 0.04, r, { shadow: false }); if (f + 1 < fl) { const s = f % 2 ? 1 : -1; for (const e of [0.45, 0.95]) bd.bar(F, [lx - s * 1.5, y, z0 + e], [lx + s * 1.5, y + FH, z0 + e], 0.07, r); if (!LITE) for (let q = 1; q < 9; q++) bd.put(F, lx - s * 1.5 + s * q / 3, y + q / 3, z0 + 0.7, 0.24, 0.03, 0.5, r, { shadow: false }); } } }
    // 충돌: 온전한 부분은 통째로, 무너진 쪽은 칸 줄마다
    if (!br) bd.hit(F, 0, TH / 2 + 0.4, 0, w, TH + 0.8, d); else for (let k = 0; k < nz; k++) { const lz = -d / 2 + (k + 0.5) * BAY; let a = 0, ha = -1; for (let i = 0; i <= nx; i++) { let h = -2; if (i < nx) { const lx = -w / 2 + (i + 0.5) * BAY, t = Math.hypot(lx - cx, lz - cz) > br + 1.2 ? TH + 0.8 : 0; h = t; } if (h !== ha) { if (ha > 0.5) bd.hit(F, -w / 2 + (a + i) / 2 * BAY, ha / 2, lz, (i - a) * BAY, ha, BAY); a = i; ha = h; } } }
    if (br) for (const [ox, oz, a, n] of lead) { const ux = Math.cos(a), uz = -Math.sin(a); for (let i = 0; i < n; i++) { const lx = ox + ux * (i + 0.5 - n / 2) * BAY, lz = oz + uz * (i + 0.5 - n / 2) * BAY, h = Math.min(TH, top(lx, lz)); if (h > 0.7 && Math.hypot(lx - cx, lz - cz) < br + 2.6) bd.hit(F, lx - Math.sin(a) * 0.12, h / 2, lz - Math.cos(a) * 0.12, BAY, h, 0.3, F.q.clone().multiply(new Q().setFromEuler(new E(0, a, 0)))); } }
    bd.foot(F, w, d, '#8d857a'); kt.occ.push({ x, z, r: Math.min(w, d) / 2, t: 'block' }); if (name) bd.sign(F, 0, 3.72, d / 2 + 0.2, Math.min(9, w * 0.5), 0.8, name[0], name[1]); return F;
  };
  return { block, STY, mat, conc: () => M.conc(0xb0aaa0) };
})();

// 구역 안 네모 자리가 비었는지 (다른 건물 발자국과 겹치지 않게) + 등록
const claim = (b, x0, z0, x1, z1, g = 0.8) => { b.used ||= []; if (x0 < b.x0 - 0.1 || x1 > b.x1 + 0.1 || z0 < b.z0 - 0.1 || z1 > b.z1 + 0.1) return false; if (b.used.some(u => x0 < u[2] + g && x1 > u[0] - g && z0 < u[3] + g && z1 > u[1] - g)) return false; b.used.push([x0, z0, x1, z1]); return true; };
const rampHit = (x0, z0, x1, z1) => RAMPS.some(([rx, s]) => s < 0 && x0 < rx + 6 && x1 > rx - 6 && z1 > 204);
const NAMES = [['MARKET', '#7a2a24'], ['DINER', '#23415c'], ['HARDWARE', '#4a5a2c'], ['PHARMACY', '#2a5c4c'], ['LAUNDRY', '#3c4a6a'], ['HOTEL', '#5a3048'], ['BANK', '#3a4a44'], ['BOOKS', '#8a5a20']];

// 한 변을 따라 건물 줄 세우기: 앞이 길을 봄. side: 's'(z1 쪽 길) 'n'(z0 쪽) 'e' 'w'
function rowSide(ctx, b, side, { max = 9, ruin = null, low = 0.3, skip = 0.08 } = {}) {
  const { kt, rand, bd } = ctx, { rr, pick } = kt, C = kit(ctx), hz = side === 's' || side === 'n', a0 = hz ? b.x0 : b.z0, a1 = hz ? b.x1 : b.z1; let t = a0 + rr(0, 1.5), n = 0;
  while (t < a1 - 9 && n < max) {
    const nx = Math.min(Math.floor((a1 - t) / BAY), 4 + Math.floor(rand() * 4)); if (nx < 3) break; const w = nx * BAY; if (rand() < skip) { ctx.lots.push(hz ? [t + w / 2, side === 's' ? b.z1 - 7 : b.z0 + 7] : [side === 'e' ? b.x1 - 7 : b.x0 + 7, t + w / 2]); t += w * 0.8; continue; }
    const nz = 3 + Math.floor(rand() * 2), d = nz * BAY, mid = t + w / 2, [x, z] = hz ? [mid, side === 's' ? b.z1 - d / 2 : b.z0 + d / 2] : [side === 'e' ? b.x1 - d / 2 : b.x0 + d / 2, mid], ry = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side], [hw, hd] = hz ? [w / 2, d / 2] : [d / 2, w / 2];
    if (rampHit(x - hw, z - hd, x + hw, z + hd) || !claim(b, x - hw, z - hd, x + hw, z + hd)) { t += 4; continue; } n++; const R = (ruin ?? ctx.RUIN) * rr(0.2, 1.75), sty = pick(['brick', 'brick', 'paint', 'plaster', 'panel', 'paint', 'glass']);
    if (rand() < low) { const S = C.STY[pick(['brick', 'paint', 'plaster'])](); bd.house(x, z, ry, { w: w - 0.4, d: d - 0.2, h: 3.4, st: rand() < 0.45 ? 2 : 1, wall: S.m, flat: true, roof: bd.MT.tar(), ruin: Math.min(0.9, R), trim: bd.MT.trim(), front: (w) => [{ s: w * 0.22, w: w * 0.3, y: 0.5, h: 2.1, kind: 'shop' }, { s: w * 0.5, w: 1.6, y: 0, h: 2.4, kind: 'door' }, { s: w * 0.78, w: w * 0.3, y: 0.5, h: 2.1, kind: 'shop' }], map: '#a08c7c' }); if (ctx.signs-- > 0) { const [nm, c] = pick(NAMES), F = bd.frame(x, z, ry, 0); bd.sign(F, 0, 3.05, d / 2 + 0.05, w * 0.5, 0.75, nm, c); } }
    else C.block(x, z, ry, { nx, nz, fl: sty === 'glass' ? 4 + Math.floor(rand() * 4) : 2 + Math.floor(rand() * 4), sty, ruin: Math.min(1, R), name: ctx.signs > 0 && rand() < 0.3 ? (ctx.signs--, pick(NAMES)) : null });
    t += w + (rand() < 0.3 ? rr(2.6, 4) : 0.9);
  }
}
// 안뜰: 갈라진 주차장 · 흙마당 · 담장
function yard(ctx, b) {
  const { T, rand, kt, bd } = ctx, { rr, pick } = kt, k = rand(); if (k < 0.6) { T.rect(1, b.x, b.z, b.w * 0.62, b.d * 0.62, 0, 0, 255, 1.2); T.rect(2, b.x, b.z, b.w * 0.62, b.d * 0.62, 0, 3, 90, 2); }
  for (let i = 0; i < 6; i++) { const x = b.x + rr(-0.3, 0.3) * b.w, z = b.z + rr(-0.3, 0.3) * b.d; if (!ctx.free(x, z, 2.6)) continue; const r = rand(); if (k < 0.6 && r < 0.7) kt.car(x, z, Math.round(rr(0, 3)) * Math.PI / 2 + rr(-0.1, 0.1)); else if (r < 0.85) kt.cluster(x, z); else kt.container(x, z, rand() * 6, pick(kt.CN)); }
}
const nameAt = (ctx, p, t) => ctx.marks.push({ x: p.x, z: p.z, t });

export const CITYP = {
  cstart(ctx) { ctx.marks.push({ x: 0, z: 27, t: '중앙 대로' }); },
  crow(ctx, p) {   // 상가 · 아파트 줄
    const { kt, rand } = ctx, { rr, pick } = kt, b = p.b; rowSide(ctx, b, 's'); if (b.d > 34) rowSide(ctx, b, 'n'); if (b.d > 52) for (const s of ['e', 'w']) rowSide(ctx, b, s, { max: 2, skip: 0.25 }); yard(ctx, b);
    for (let i = 0; i < 4; i++) { const x = rr(b.x0 + 4, b.x1 - 4), z = rr(b.z0 + 14, b.z1 - 14); if (ctx.free(x, z, 3)) { const r = rand(); if (r < 0.35) kt.car(x, z, rand() * 6); else if (r < 0.6) kt.container(x, z, rand() * 6, pick(kt.CN)); else kt.cluster(x, z); ctx.spotsOpen.push([x + 4, z]); } }
  },
  cparking(ctx, p) {   // 주차장 건물: 세 층, 양쪽 바깥 비탈로 오름
    const { bd, kt, rand } = ctx, M = bd.MT, C = kit(ctx), { rr } = kt, w = 34, d = 20, H = 3.2, F = bd.lot(p.x, p.z, 0, w, d + 8), dk = C.mat.panel(0xb8b4ac), cl = C.conc(); nameAt(ctx, p, '주차장'); claim(p.b, p.x - 17, p.z - 15, p.x + 17, p.z + 15);
    bd.put(F, 0, -0.1, 0, w, 0.24, d, dk, { col: true }); for (let f = 1; f <= 2; f++) { const gapL = f === 1 ? 1 : -1; bd.put(F, 0, f * H - 0.15, 0, w, 0.3, d, dk, { col: true });
      for (const s of [-1, 1]) { const open = s === gapL, x0 = open ? -w / 2 : -w / 2, x1 = open ? w / 2 - 5 : w / 2, flip = f === 1 ? 1 : -1; bd.put(F, (x0 + x1) / 2 * flip, f * H + 0.5, s * (d / 2 - 0.12), x1 - x0, 1, 0.24, dk, { col: true }); } for (const s of [-1, 1]) bd.put(F, s * (w / 2 - 0.12), f * H + 0.5, 0, 0.24, 1, d, dk, { col: true });
      // 비탈: 앞쪽(+z)은 1층→2층, 뒤쪽은 2층→3층
      const L = 26, a = Math.atan2(H, L), y0 = (f - 1) * H, fl = f === 1 ? 1 : -1, z0 = gapL * (d / 2 + 2.1); bd.put(F, fl * (w / 2 - 4 - L / 2), y0 + H / 2 - 0.15, z0, Math.hypot(L, H), 0.28, 4, dk, { rz: fl * a, col: true }); bd.put(F, fl * (w / 2 - 2), f * H - 0.15, z0, 4.2, 0.3, 4.2, dk, { col: true }); bd.put(F, fl * (w / 2 - 4 - L / 2), y0 + H / 2 + 0.45, z0 + gapL * 1.95, Math.hypot(L, H), 0.9, 0.16, dk, { rz: fl * a, col: true }); bd.put(F, fl * (w / 2 - 2), f * H + 0.45, z0 + gapL * 2.02, 4.2, 0.9, 0.16, dk, { col: true }); bd.put(F, fl * (w / 2 - 2), f * H / 2 - 0.15, z0, 0.5, f * H - 0.3, 3, cl, { col: true });
      if (f === 2) { bd.put(F, fl * (w / 2 - 4 - L) - fl * 2, y0 - 0.15, z0, 4.4, 0.3, 4.2, dk, { col: true }); bd.put(F, fl * (w / 2 - 6 - L), y0 / 2 - 0.15, z0, 0.5, y0 - 0.3, 3, cl, { col: true }); } }
    for (let i = 0; i <= 4; i++) for (const s of [-1, 0, 1]) bd.put(F, -w / 2 + 0.5 + i * (w - 1) / 4, H - 0.1, s * (d / 2 - 0.5), 0.5, H * 2 - 0.2, 0.5, cl, { col: true });
    bd.put(F, -w / 2 + 2.6, H * 2 + 1.4, -d / 2 + 2.6, 4, 2.7, 4, C.mat.brick(0xffffff), { col: true }); for (let f = 0; f < 3; f++) for (let i = 0; i < 5; i++) if (rand() < 0.5) { const [x, z] = F.at(-w / 2 + 6.5 + i * 5, rr(-1, 1) > 0 ? 5.6 : -5.4); kt.car(x, z, rr(-0.08, 0.08) + (rand() < 0.5 ? Math.PI : 0), rand() < 0.4, f ? F.y + f * H : null); }
    bd.sign(F, 0, H + 1.3, d / 2 + 0.1, 5, 0.9, 'PARKING', '#23415c'); bd.foot(F, w, d + 8, '#9a968e'); kt.occ.push({ x: p.x, z: p.z, r: 14, t: 'park' }); rowSide(ctx, p.b, 'n', { max: 3 }); if (p.b.d > 62) rowSide(ctx, p.b, 's', { max: 3 });
  },
  ctower(ctx, p) {   // 반쯤 무너진 고층
    const { kt } = ctx, C = kit(ctx), b = p.b, [cx, cz] = [p.x + kt.rr(-3, 3), p.z]; nameAt(ctx, p, '무너진 고층'); claim(b, cx - 12, cz - 9, cx + 12, cz + 9); C.block(cx, cz, 0, { nx: 7, nz: 6, fl: 12, sty: 'glass', br: 17, corner: [kt.rand2 || 1, 1], ruin: 1, sides: 1 }); const side = 'n'; rowSide(ctx, b, side, { max: 2, low: 0.6 });
  },
  chospital(ctx, p) {
    const { bd, kt, rand } = ctx, C = kit(ctx), M = bd.MT, b = p.b, S = { ...C.STY.panel(), m: C.mat.panel(0xf0ece4) }; nameAt(ctx, p, '병원'); const z = b.z1 - 27; claim(b, p.x - 21, z - 9, p.x + 21, b.z1); const F = C.block(p.x, z, 0, { nx: 14, nz: 6, fl: 4, sty: S, ruin: ctx.RUIN * 0.9, shop: false, sides: 1 }), wh = bd.flat(0xe0dcd4, 0.7);
    for (const [lx, ly] of [[-15, 11.4]]) { bd.put(F, lx, ly, 9.1, 3, 3, 0.2, bd.flat(0x2e7050, 0.7)); bd.put(F, lx, ly, 9.24, 2.2, 0.7, 0.1, wh); bd.put(F, lx, ly, 9.24, 0.7, 2.2, 0.1, wh); } bd.put(F, 0, 3.5, 12.2, 12, 0.35, 6.4, S.tr, { col: true }); for (const e of [-5, 5]) bd.put(F, e, 1.7, 14.6, 0.5, 3.4, 0.5, S.tr, { col: true }); bd.sign(F, 0, 3.5, 15.5, 6, 0.7, 'EMERGENCY', '#a02820');
    for (let i = 0; i < 5; i++) { const x = p.x + kt.rr(-22, 22), zz = z + kt.rr(17, 27); if (ctx.free(x, zz, 3) && zz < b.z1 - 3) rand() < 0.5 ? kt.car(x, zz, rand() * 6) : kt.cluster(x, zz); } if (b.d > 58) rowSide(ctx, b, 'n', { max: 4 });
  },
  ccrane(ctx, p) {   // 공사장: 골조 + 타워크레인
    const { bd, kt, rand } = ctx, C = kit(ctx), M = bd.MT, { rr } = kt, F = bd.lot(p.x - 6, p.z, 0, 24, 18), cl = C.conc(), y1 = 3.6, yl = bd.flat(0xb88a20, 0.6, 0.2); nameAt(ctx, p, '공사장'); claim(p.b, p.x - 20, p.z - 12, p.x + 20, p.z + 12);
    bd.put(F, 0, -0.1, 0, 24, 0.24, 18, cl, { col: true }); const fl = 4; for (let f = 0; f < fl; f++) for (let i = 0; i <= 4; i++) for (let k = 0; k <= 3; k++) { if (f === fl - 1 && rand() < 0.5) { for (const e of [-0.12, 0.12]) bd.put(F, -11.6 + i * 5.8, f * y1 + 0.8, -8.6 + k * 5.7 + e, 0.03, 1.5, 0.03, M.rust(), { shadow: false }); continue; } bd.put(F, -11.6 + i * 5.8, f * y1 + y1 / 2, -8.6 + k * 5.7, 0.5, y1, 0.5, cl, { col: f < 2 }); }
    for (let f = 1; f < fl; f++) bd.slab(F, -12, -9, 12, 9, f * y1 + 0.1, 0.26, cl, { hole: (x, z) => f === fl - 1 && x > 4 + 2 * Math.sin(z) || Math.abs(x + 7) < 2 && z > 1 && z < 7, step: 2, col: f === 1 }); { const L = 13; bd.put(F, 12 + L / 2 - 0.3, y1 / 2 - 0.06, 5, Math.hypot(L, y1), 0.2, 3, M.planks(0xb8a88c), { rz: -Math.atan2(y1, L), col: true }); }
    { const G = bd.frame(p.x + 15, p.z - 7, 0.5), h = 39, a = 0.85; bd.put(G, 0, 0.3, 0, 4.4, 0.9, 4.4, cl, { col: true }); for (const e of [-a, a]) for (const g of [-a, a]) bd.put(G, e, h / 2, g, 0.18, h, 0.18, yl); for (let i = 0; i < 13; i++) { const y = i * 3; for (const [u, v, s, t] of [[-a, -a, a, -a], [a, -a, a, a], [a, a, -a, a], [-a, a, -a, -a]]) { bd.bar(G, [u, y, v], [s, y + 3, t], 0.09, yl); bd.put(G, (u + s) / 2, y + 3, (v + t) / 2, u === s ? 0.08 : 2 * a, 0.08, v === t ? 0.08 : 2 * a, yl, { shadow: false }); } } bd.put(G, 0, h + 0.9, 1.7, 1.7, 1.9, 1.5, bd.flat(0xc8c4b8, 0.6)); bd.put(G, 0, h + 0.9, 2.47, 1.4, 1.1, 0.05, bd.glass);
      for (const [x0, x1] of [[-13, 0], [0, 34]]) { const n = Math.round((x1 - x0) / 2.6), s = (x1 - x0) / n; for (const e of [-0.6, 0.6]) bd.put(G, (x0 + x1) / 2, h + 0.4, e, x1 - x0, 0.14, 0.14, yl); bd.put(G, (x0 + x1) / 2, h + 1.6, 0, x1 - x0, 0.14, 0.14, yl); for (let i = 0; i < n; i++) for (const e of [-0.6, 0.6]) { bd.bar(G, [x0 + i * s, h + 0.4, e], [x0 + (i + 0.5) * s, h + 1.6, 0], 0.07, yl); bd.bar(G, [x0 + (i + 0.5) * s, h + 1.6, 0], [x0 + (i + 1) * s, h + 0.4, e], 0.07, yl); } } bd.put(G, 0, h + 3.6, 0, 0.5, 5.4, 0.5, yl); bd.beam(G, [0, h + 6.2, 0], [24, h + 1.7, 0], 0.04, M.dark(), 4); bd.beam(G, [0, h + 6.2, 0], [-11.5, h + 1.7, 0], 0.04, M.dark(), 4); bd.put(G, -11.5, h - 0.7, 0, 2.6, 2.2, 1.5, cl); bd.beam(G, [21, h + 0.4, 0], [21, 17, 0], 0.03, M.dark(), 4); bd.put(G, 21, 16.4, 0, 5.4, 0.24, 0.24, M.rust()); bd.hit(G, 0, h / 2, 0, 2, h, 2); kt.occ.push({ x: p.x + 15, z: p.z - 7, r: 3, t: 'crane' }); }
    kt.yard(p.x - 4, p.z + 18 < p.b.z1 - 7 ? p.z + 17 : p.z - 17); bd.foot(F, 24, 18, '#a49c90'); kt.occ.push({ x: p.x - 6, z: p.z, r: 11, t: 'frame' }); rowSide(ctx, p.b, 'n', { max: 2 });
  },
  cpark(ctx, p) {   // 공원: 흙길 · 마른 분수 · 의자 · 천막 몇 개 · 구덩이
    const { bd, kt, T, rand, k } = ctx, M = bd.MT, b = p.b, { rr } = kt, F = bd.frame(p.x, p.z, 0); nameAt(ctx, p, '공원'); b.used = [[b.x0, b.z0, b.x1, b.z1]]; for (const [dx, dz] of [[1, 0], [0, 1]]) for (let t = -1; t <= 1; t += 0.04) T.paint1(p.x + dx * t * b.w / 2, p.z + dz * t * b.d / 2, 2, 1, 235, 0.4);
    T.paint1(p.x, p.z, 8, 1, 245, 0.3); bd.cyl(F, 0, 0.35, 0, 4.2, 4.2, 0.7, M.stone(), 24, { open: true, col: false }); bd.cyl(F, 0, 0.35, 0, 3.7, 3.7, 0.7, M.stone(), 24, { open: true }); bd.cyl(F, 0, 0.12, 0, 4, 4, 0.2, M.conc(0x908c84), 24, { shadow: false }); { const g = new THREE.RingGeometry(3.7, 4.2, 24); g.rotateX(-Math.PI / 2); bd.put(F, 0, 0.7, 0, 1, 1, 1, M.stone(), { geo: g }); } bd.cyl(F, 0, 1.1, 0, 0.5, 0.35, 2, M.stone(), 12); bd.cyl(F, 0, 2.1, 0, 0.4, 1.3, 0.35, M.stone(), 16); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; bd.hit(F, Math.cos(a) * 3.95, 0.35, Math.sin(a) * 3.95, 0.5, 0.7, 2.1, new Q().setFromAxisAngle(new V3(0, 1, 0), -a)); } kt.occ.push({ x: p.x, z: p.z, r: 5, t: 'fountain' });
    for (const [a, r] of [[0.5, 9.5], [1.2, 9.5], [2.2, 9.5], [3.7, 9.5], [5.2, 9.5], [4.4, 9.5]]) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; kt.prop('bench', x, z, Math.atan2(p.x - x, p.z - z)); }
    for (let i = 0; i < 3; i++) { const x = rr(b.x0 + 8, b.x1 - 8), z = rr(b.z0 + 8, b.z1 - 8), r = rr(2.8, 4.4); if (Math.hypot(x - p.x, z - p.z) < 12) continue; T.bump(x, z, r, -r * 0.26, { rim: r * 0.1 }); T.paint2(x, z, r * 1.7, 3, 255, 0.85); T.paint2(x, z, r * 1.5, 1, 255, 0.7); kt.occ.push({ x, z, r: r * 1.2, t: 'rim' }); } for (let i = 0; i < 3; i++) { const x = rr(b.x0 + 8, b.x1 - 8), z = rr(b.z0 + 8, b.z1 - 8); if (ctx.free(x, z, 4)) kt.cluster(x, z); }
    k.footprints.push({ x: p.x, z: p.z, w: 8, d: 8, rot: 0, c: '#8c8a80' });
  },
  cbus(ctx, p) {   // 버스 차고지
    const { bd, kt, rand } = ctx, M = bd.MT, b = p.b, { rr } = kt; nameAt(ctx, p, '버스 차고지'); claim(b, p.x - 24, p.z - 14, p.x + 24, p.z + 14); ctx.T.rect(1, p.x, p.z, 48, 34, 0, 0, 255, 0.8); ctx.T.rect(2, p.x, p.z, 48, 34, 0, 3, 110, 1); const F = bd.frame(p.x, p.z, 0); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) bd.put(F, -20 + i * 13.3, 2.6, s * 7, 0.35, 5.2, 0.35, M.steel(), { col: true }); for (const s of [-1, 1]) bd.put(F, 0, 5.4, s * 4.3, 44, 0.1, 8.8, M.iron2(0xa8a49c), { rx: s * 0.09 });
    for (let i = 0; i < 7; i++) if (rand() < 0.75) kt.bus(p.x - 18 + i * 6 + rr(-0.4, 0.4), p.z + rr(-1.5, 1.5), rr(-0.05, 0.05), rand() < 0.4); rowSide(ctx, b, 'n', { max: 3, low: 0.6 }); kt.occ.push({ x: p.x, z: p.z, r: 14, t: 'bus' });
  },
};
// 목표 구역(적 거점): 뒤쪽에 건물 몇 채
export function citySite(ctx, p) { const b = p.b; b.used = [[b.x - 17, b.z - 16, b.x + 17, b.z + 16]]; rowSide(ctx, b, 'n', { max: 4, ruin: 0.95 }); if (b.d > 58) rowSide(ctx, b, 's', { max: 2, ruin: 0.95, skip: 0.4 }); }

// ───── 거리: 인도 · 연석 · 횡단보도 · 가로등 · 신호등 · 차 ─────
export function cityStreets(ctx, P) {
  const { bd, kt, T, rand, LITE, scene } = ctx, M = bd.MT, { rr, pick } = kt, F0 = { x: 0, z: 0, y: 0, ry: 0, q: new Q(), at: (a, b) => [a, b] }, pav = bd.pm('concrete_panels', 1 / 3, 0xc0b8ac), curb = M.conc(0xb4aca0), { xs, zs, wd } = P;
  const X = [-HALF, ...xs, HALF], Z = [-246, ...zs, HALF], step = LITE ? 12 : 6;
  const strip = (hz, c, a0, a1, side, w, yy) => { const L = a1 - a0, n = Math.max(1, Math.round(L / step)), s = L / n, m = c + side * (w / 2 + SW / 2 + 0.1), ck = c + side * (w / 2 + 0.05); for (let i = 0; i < n; i++) { const t = a0 + (i + 0.5) * s, br = rand() < 0.07; if (!br) hz ? bd.put(F0, t, yy + rr(-0.012, 0.008), m, s, 0.14, SW, pav, { shadow: false, rx: rr(-0.004, 0.004) }) : bd.put(F0, m, yy + rr(-0.012, 0.008), t, SW, 0.14, s, pav, { shadow: false, rz: rr(-0.004, 0.004) }); if (rand() < 0.94) hz ? bd.put(F0, t, 0.02, ck, s, 0.2, 0.2, curb, { shadow: false }) : bd.put(F0, ck, 0.02, t, 0.2, 0.2, s, curb, { shadow: false }); } T.rect(1, hz ? (a0 + a1) / 2 : m, hz ? m : (a0 + a1) / 2, hz ? L : SW + 1, hz ? SW + 1 : L, 0, 1, 225, 0.8); };
  xs.forEach((x) => { const w = wd(x); for (let k = 0; k + 1 < Z.length; k++) { const a = Z[k] + (k ? wd(Z[k]) / 2 : 3.7), b = Z[k + 1] - (k + 2 < Z.length ? wd(Z[k + 1]) / 2 : 0); for (const s of [-1, 1]) strip(false, x, a, b, s, w, -0.02); } }); zs.forEach((z) => { const w = wd(z); for (let i = 0; i + 1 < X.length; i++) { const a = X[i] + (i ? wd(X[i]) / 2 : 0), b = X[i + 1] - (i + 2 < X.length ? wd(X[i + 1]) / 2 : 0); for (const s of [-1, 1]) strip(true, z, a, b, s, w, -0.024); } });
  // 노면 표시
  const wh = [], ye = [], qd = (L, x, z, w, d) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, 0.012, z); L.push(g); }, inJ = (t, A, w) => A.some(v => Math.abs(v - t) < wd(v) / 2 + 3.6 + w);
  for (const x of xs) for (let t = -240; t < 298; t += x ? 6 : 1.6) if (!inJ(t, zs, 0.5) && rand() > 0.1) x ? qd(ye, x, t, 0.14, 2.8) : [-0.14, 0.14].forEach(e => qd(ye, e, t, 0.12, 1.62)); for (const z of zs) for (let t = -298; t < 298; t += z ? 6 : 1.6) if (!inJ(t, xs, 0.5) && rand() > 0.1) z ? qd(ye, t, z, 2.8, 0.14) : [-0.14, 0.14].forEach(e => qd(ye, t, e, 1.62, 0.12));
  for (let t = -240; t < 298; t += 6) if (!inJ(t, zs, 1)) for (const s of [-1, 1]) if (rand() > 0.12) qd(wh, s * 3.3, t, 0.12, 2.8); for (let t = -298; t < 298; t += 6) if (!inJ(t, xs, 1)) for (const s of [-1, 1]) if (rand() > 0.12) qd(wh, t, s * 3.3, 2.8, 0.12);
  for (const x of xs) for (const z of zs) { const wx = wd(x), wz = wd(z); for (const s of [-1, 1]) { for (let q = -wx / 2 + 0.6; q < wx / 2 - 0.3; q += 0.95) if (rand() > 0.12) qd(wh, x + q, z + s * (wz / 2 + 1.7), 0.5, 2.4); for (let q = -wz / 2 + 0.6; q < wz / 2 - 0.3; q += 0.95) if (rand() > 0.12) qd(wh, x + s * (wx / 2 + 1.7), z + q, 2.4, 0.5); } }
  const flatM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }); for (const [L, c] of [[wh, 0x9c988e], [ye, 0xa08434]]) { const cells = new Map(); for (const g of L) { const p = g.attributes.position, k = Math.floor(p.getX(0) / 150) + ',' + Math.floor(p.getZ(0) / 150); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(g); } const m = flatM(c); for (const q of cells.values()) { const o = new THREE.Mesh(mergeGeometries(q), m); o.receiveShadow = true; o.matrixAutoUpdate = false; o.userData.static = o.userData.noCull = true; scene.add(o); } }
  // 가로등 · 신호등
  const pole = (x, z, r) => { if (!ctx.free(x, z, 0.3)) return; kt.place('streetLight', kt.P.streetLight, x, z, r, { tilt: 0 }); ctx.physics.world.createCollider(ctx.RAPIER.ColliderDesc.cylinder(3, 0.13).setTranslation(x, 3, z)); kt.occ.push({ x, z, r: 0.5, t: 'lamp' }); };
  for (const x of xs) for (let t = -222; t < 214; t += 34) if (!inJ(t, zs, 3) && rand() < 0.75) { const s = (Math.round((t + 222) / 34) % 2) ? 1 : -1; pole(x + s * (wd(x) / 2 + 0.8), t, s > 0 ? Math.PI : 0); } for (const z of zs) for (let t = -280; t < 285; t += 34) if (!inJ(t, xs, 3) && rand() < 0.75) { const s = (Math.round((t + 280) / 34) % 2) ? 1 : -1; pole(t, z + s * (wd(z) / 2 + 0.8), s > 0 ? Math.PI / 2 : -Math.PI / 2); }
  const dk = M.dark(), lens = [bd.flat(0x6a1410, 0.4), bd.flat(0x6a4a10, 0.4), bd.flat(0x124a24, 0.4)]; for (const x of xs) for (const z of zs) if (x === 0 || z === 0 || rand() < 0.35) for (const [sx, sz, r] of [[1, 1, 0], [-1, -1, Math.PI]]) { const px = x + sx * (wd(x) / 2 + 0.9), pz = z + sz * (wd(z) / 2 + 0.9); if (!ctx.free(px, pz, 0.3)) continue; const F = bd.frame(px, pz, r), L = Math.min(5.5, wd(x) / 2 + 1); bd.cyl(F, 0, 2.7, 0, 0.11, 0.08, 5.6, M.steel(), 8, { col: true }); bd.put(F, -L / 2, 5.3, 0, L, 0.1, 0.1, M.steel()); for (const q of [-L + 0.3, -L * 0.45]) { bd.put(F, q, 4.85, 0, 0.34, 0.95, 0.3, dk); lens.forEach((m, i) => bd.cyl(F, q, 5.12 - i * 0.28, 0.16, 0.1, 0.1, 0.04, m, 10, { rx: Math.PI / 2, shadow: false })); } kt.occ.push({ x: px, z: pz, r: 0.4, t: 'signal' }); }
  // 버려진 차: 대로에 줄지어, 옆길엔 드문드문
  const jam = (hz, c, t, n) => { for (let i = 0; i < n; i++) { const o = c + pick([-4.7, -1.8, 1.8, 4.7]) * (wd(c) > 10 ? 1 : 0.55), q = t + i * rr(5.4, 7.5), x = hz ? q : o, z = hz ? o : q; if (Math.abs(q) > 280 || z < -236 || !ctx.free(x, z, 2.1)) continue; const r = (hz ? Math.PI / 2 : 0) + rr(-0.3, 0.3) + (rand() < 0.15 ? 1.2 : 0); if (rand() < 0.07) kt.bus(x, z, r, rand() < 0.5); else kt.car(x, z, r); kt.occ.push({ x, z, r: 2, t: 'car' }); } };
  for (let i = 0; i < (LITE ? 10 : 15); i++) jam(rand() < 0.5, 0, rr(-250, 220), 3 + Math.floor(rand() * 5)); for (let i = 0; i < (LITE ? 14 : 22); i++) { const hz = rand() < 0.5; jam(hz, pick(hz ? zs : xs), rr(-260, 240), 1 + Math.floor(rand() * 3)); }
  for (let i = 0; i < (LITE ? 34 : 60); i++) { const hz = rand() < 0.5, c = pick(hz ? zs : xs), t = rr(-270, 200), s = rand() < 0.5 ? 1 : -1, o = c + s * (wd(c) / 2 + rr(1.6, 2.8)), x = hz ? t : o, z = hz ? o : t; if (z < -238 || inJ(t, hz ? xs : zs, 0) || !ctx.free(x, z, 1)) continue; kt.prop(pick(['trashCan', 'trashCan', 'dumpster', 'crate', 'barrelRust', 'crowdBarrier', 'sandbags', 'bench']), x, z, (hz ? 0 : Math.PI / 2) + rr(-0.3, 0.3)); }
  // 길을 막은 잔해 (넘어 다닐 수 있음) · 검문소 · 군용 잔해
  for (let i = 0, n = 0; i < 20 && n < 4; i++) { const hz = rand() < 0.5, c = pick((hz ? zs : xs).filter(v => v)), t = rr(-200, 190); if (inJ(t, hz ? xs : zs, 9)) continue; const x = hz ? t : c, z = hz ? c : t; if (Math.hypot(x, z - 27) < 50) continue; n++; for (let q = -1; q <= 1; q++) { const px = x + (hz ? rr(-2, 2) : q * 4), pz = z + (hz ? q * 4 : rr(-2, 2)), r = rr(4.5, 6.5); T.bump(px, pz, r, rr(0.9, 1.7)); T.cut1(px, pz, r * 1.05, 0); T.paint2(px, pz, r * 1.2, 1, 255, 0.6); T.paint1(px, pz, r, 1, 255, 0.5); kt.rubble(px, pz, r * 0.8, LITE ? 10 : 20, 1.1); } kt.occ.push({ x, z, r: 8, t: 'pile' }); }
  for (let i = 0, n = 0; i < 14 && n < 3; i++) { const hz = rand() < 0.5, t = rr(-200, 200); if (inJ(t, hz ? xs : zs, 5) || Math.abs(t - (hz ? 0 : 27)) < 45) continue; n++; for (let q = -5; q <= 5; q += 2.1) if (rand() < 0.75) { const x = hz ? t + rr(-0.3, 0.3) : q, z = hz ? q : t + rr(-0.3, 0.3); if (ctx.free(x, z, 1)) kt.prop(pick(['waterBarrier', 'sandbags', 'jersey', 'crowdBarrier']), x, z, (hz ? Math.PI / 2 : 0) + rr(-0.15, 0.15)); } const x = hz ? t + 6 : 3.6, z = hz ? 3.6 : t + 6; if (ctx.free(x, z, 3)) kt.wreck(x, z, rand() * 6, rand() < 0.4); }
}

// ───── 고가도로 · 강변 · 끊긴 다리 · 둘레 장벽 · 배경 도시 ─────
export function cityFrame(ctx, { tee, seedRand }) {
  const { bd, kt, k, rand, LITE, scene, physics } = ctx, { blk, WM, rr } = kt, deck = WM.deck, gap0 = 36, gap1 = 84;
  for (let x = -HALF - 36; x < HALF + 30; x += 24) { const x1 = x + 24; if (x1 > gap0 && x < gap1) continue; blk((x + x1) / 2, OY, OZ, 24, 1.1, OW, deck); for (const s of [-1, 1]) blk((x + x1) / 2, OY + 1, OZ + s * (OW / 2 - 0.2), 24, 0.9, 0.35, WM.concrete); k.footprints.push({ x: (x + x1) / 2, z: OZ, w: 24, d: OW, rot: 0, c: '#8a8780', keep: true }); if (x > gap1 - 2 || x < gap0 - 20) { blk(x, (OY - 0.5) / 2, OZ, 1.6, OY - 0.5, 5, WM.concrete); blk(x, OY - 1, OZ, 1.8, 0.9, OW * 0.8, WM.concrete); } }
  const sl = Math.hypot(gap1 - gap0, OY), ang = Math.atan2(OY, gap1 - gap0); blk((gap0 + gap1) / 2, OY / 2 - 0.2, OZ - 1, sl, 1, OW - 2, deck, [0, 0, ang]);
  const pile = (x, z, r, h, n) => { ctx.T.bump(x, z, r, h); ctx.T.cut1(x, z, r, 0); ctx.T.paint2(x, z, r * 1.2, 1, 255, 0.6); kt.rubble(x, z, r * 0.8, LITE ? n >> 1 : n, 1.4); }; pile(gap0 + 6, OZ + 14, 6, 1.6, 30); pile(gap1 - 6, OZ - 14, 6, 1.4, 24);
  for (const [rx, sd] of RAMPS) { const top = OY + 1.5, run = 24, zE = OZ + sd * (OW / 2 - 0.4), zF = zE + sd * run, L = Math.hypot(run, top), a = Math.atan2(top, run); blk(rx, top / 2 - 0.25, (zE + zF) / 2, 7, 0.6, L, deck, [sd * a, 0, 0], { map: '#8a8780' }); blk(rx, top / 2 - 0.9, (zE + zF) / 2, 6.4, 0.7, L * 0.96, WM.burnt, [sd * a, 0, 0], { collide: false }); kt.rubble(rx + rr(-3, 3), zF - sd * 1.5, 4, LITE ? 8 : 18, 1); }
  for (let i = 0; i < (LITE ? 12 : 22); i++) { const x = rr(-HALF + 6, HALF - 6); if (x > gap0 - 6 && x < gap1 + 6) continue; kt.car(x, OZ + rr(-5.5, 5.5), Math.PI / 2 + rr(-0.3, 0.3), rand() < 0.4, OY + 0.55); } for (let i = 0; i < 6; i++) { const x = rr(-HALF + 20, HALF - 20); pile(x, rr(264, 288), rr(4, 7), rr(1, 2.2), 18); }
  if (rand() < 0.4) ctx.sites.push({ id: 'jamA', title: '고가도로 재밍 장치 파괴', at: [-120, OY + 0.55, OZ], targets: [{ p: [-120, OY + 0.55, OZ], kind: 'jammer', hp: 300 }], guards: [] });
  // 강변
  blk(0, -2.4, RZ - 1.2, HALF * 2 + 80, 5, 1, WM.concrete, null, { shadow: false, collide: false }); for (let x = -HALF; x < HALF; x += 6) if (Math.abs(x + 3) > 12) blk(x + 3, 0.5, RZ + 0.1, 5.9, 1, 0.3, WM.concrete, null, { collide: false });
  blk(0, -0.32, RZ - 23, 22, 0.7, 46, deck, null, { collide: false }); for (const s of [-1, 1]) blk(s * 10.8, 0.5, RZ - 23, 0.4, 1, 46, WM.concrete, null, { collide: false }); for (const z of [RZ - 14, RZ - 34]) blk(0, -3, z, 4, 5, 3, WM.concrete, null, { collide: false }); blk(1, -1.7, RZ - 51, 20, 0.6, 14, deck, [0.35, 0, 0.1], { collide: false }); for (let i = 0; i < 5; i++) kt.car(rr(-8, 8), RZ - rr(6, 40), rr(-0.4, 0.4), true, 0.02);
  // 격리 장벽
  const w = kt.WM.barrier.mat, put = (x, z, r) => kt.B.add(tee(), new M4().compose(new V3(x, -0.1, z), new Q().setFromAxisAngle(new V3(0, 1, 0), r), ONE), w, false); for (let t = RZ + 3; t < HALF; t += 4.95) for (const s of [-1, 1]) put(s * (HALF + 1.4), t, Math.PI / 2); for (let t = -HALF; t < HALF; t += 4.95) put(t + 2.5, HALF + 1.4, 0);
  ctx.puffs = new Puffs(); cityBack(scene, { rand: seedRand, HALF, RZ, LITE, puffs: ctx.puffs });
}
// 불타는 곳: 차 · 무너진 자리의 불길과 연기
export function cityFires(ctx) {
  const { scene, rand, kt, LITE, T, puffs } = ctx, src = kt.occ.filter(o => (o.t === 'car' || o.t === 'pile' || o.t === 'rim') && Math.hypot(o.x, o.z - 27) > 26);
  for (let i = 0; i < (LITE ? 7 : 12) && src.length; i++) { const o = src.splice(Math.floor(rand() * src.length), 1)[0], y = T.ground(o.x, o.z) + (o.t === 'car' ? 0.9 : 0.25); T.paint2(o.x, o.z, 2.6, 3, 255, 0.7); puffs.fire(o.x, y, o.z, { s: rand() * 0.8 + 1, n: 5 }); puffs.smoke(o.x, y + 1.2, o.z, { h: 12 + rand() * 9, s0: 1.3, s1: 7, n: 9, a: 0.42 }); }
  puffs.build(scene);
}
