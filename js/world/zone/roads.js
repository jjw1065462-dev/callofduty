// 들판 환경의 장소 · 길 계획: 판(seed)마다 다름. 길은 비탈을 피해 돌아가고(A*), 이미 난 길에 이어 붙음
//   순서: 장소 고르기 → 길 찾기 → 터 · 길을 평평하게 → 그림판에 칠하기. 여기까지 끝나야 땅 메시 · 충돌을 만듦
import * as THREE from 'three';
import { ss, lerp } from './noise.js';
import { TE } from './terrain.js';

const G = 10, X0 = -340, Z0 = -340, NX = 69, NZ = 69;   // 길 찾기 칸
const GX = (i) => X0 + i * G, GZ = (j) => Z0 + j * G;

export class Roads {
  constructor(T, rand, { bound = 300, zmin = -256, waterY = null } = {}) {
    this.T = T; this.rand = rand; this.lines = []; this.net = new Uint8Array(NX * NZ); this.bound = bound; this.zmin = zmin; this.avoid = [];
    const sl = this.sl = new Float32Array(NX * NZ), h = this.h = new Float32Array(NX * NZ); this.wet = new Uint8Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = GX(i), z = GZ(j), k = j * NX + i; h[k] = T.ground(x, z); sl[k] = T.slope(x, z, 4); if (waterY != null && h[k] < waterY + 0.15) this.wet[k] = 1; }
  }
  cell(x, z) { return [Math.min(NX - 1, Math.max(0, Math.round((x - X0) / G))), Math.min(NZ - 1, Math.max(0, Math.round((z - Z0) / G)))]; }
  // from → to. to 가 null 이면 가장 가까운 기존 길까지
  path(ax, az, bx, bz, { reuse = 0.35, end = false } = {}) {
    const [si, sj] = this.cell(ax, az), goal = bx == null ? null : this.cell(bx, bz), N = NX * NZ, D = new Float64Array(N).fill(1e12), from = new Int32Array(N).fill(-1), heap = [[0, sj * NX + si]]; D[sj * NX + si] = 0; let hit = -1;
    const push = (v) => { heap.push(v); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let c = 0; for (;;) { let m = c, a = 2 * c + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (a + 1 < heap.length && heap[a + 1][0] < heap[m][0]) m = a + 1; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return r; };
    const H = (k) => goal ? Math.hypot(k % NX - goal[0], ((k / NX) | 0) - goal[1]) * G * 0.35 : 0;
    while (heap.length) {
      const [f, k] = pop(); if (f - H(k) > D[k] + 1e-6) continue; if (goal ? k === goal[1] * NX + goal[0] : this.net[k]) { hit = k; break; }
      const i = k % NX, j = (k / NX) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const q = b * NX + a, x = GX(a), z = GZ(b);
        if (!end && (Math.abs(x) > this.bound - 14 || z > this.bound - 14 || z < this.zmin + 16)) continue;
        const len = Math.hypot(di, dj) * G, gr = Math.abs(this.h[q] - this.h[k]) / len; let c = len * (1 + (gr * 9) ** 2 + (this.sl[q] * 4) ** 2 + (this.wet[q] ? 7 : 0)); if (this.net[q]) c *= reuse;
        for (const o of this.avoid) if (o.ax !== ax && Math.hypot(o.x - x, o.z - z) < o.r + 5) c += 260;
        if (D[k] + c < D[q]) { D[q] = D[k] + c; from[q] = k; push([D[q] + H(q), q]); }
      }
    }
    if (hit < 0) return null; const out = []; for (let k = hit; k >= 0; k = from[k]) out.push([GX(k % NX), GZ((k / NX) | 0)]); out.reverse(); out[0] = [ax, az]; if (goal) out[out.length - 1] = [bx, bz]; return out;
  }
  add(pts, w, kind) {
    if (!pts || pts.length < 2) return null; if (kind !== 'spur') for (const [x, z] of pts) { const [i, j] = this.cell(x, z); this.net[j * NX + i] = 1; }
    // 이어지는 끝: 기존 길 위의 가장 가까운 점에 붙임
    const e = pts[pts.length - 1]; let best = null, bd = 13; for (const L of this.lines) for (const p of L.pts) { const d = Math.hypot(p[0] - e[0], p[1] - e[1]); if (d < bd) { bd = d; best = p; } } if (best && pts.length > 2) pts[pts.length - 1] = best.slice(0, 2);
    // 격자 길의 꺾임을 크게 도는 곡선으로 (양 끝은 그대로)
    for (let k = kind === 'track' || kind === 'spur' ? 4 : 14; k > 0 && pts.length > 3; k--) pts = pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : [(pts[i - 1][0] + p[0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + p[1] * 2 + pts[i + 1][1]) / 4]));
    let q = pts; for (let k = 0; k < 3; k++) { const r = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const [ax, az] = q[i], [bx, bz] = q[i + 1]; r.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]); } r.push(q[q.length - 1]); q = r; }
    const out = [q[0].slice()]; let acc = 0; for (let i = 1; i < q.length; i++) { let [ax, az] = q[i - 1]; const [bx, bz] = q[i]; let L = Math.hypot(bx - ax, bz - az); while (acc + L >= 3) { const t = (3 - acc) / L; ax += (bx - ax) * t; az += (bz - az) * t; out.push([ax, az]); L = Math.hypot(bx - ax, bz - az); acc = 0; } acc += L; } if (Math.hypot(out[out.length - 1][0] - q[q.length - 1][0], out[out.length - 1][1] - q[q.length - 1][1]) > 0.8) out.push(q[q.length - 1].slice());
    const line = { pts: out, w, kind }; this.lines.push(line); return line;
  }
  // 길 높이: 땅을 따라가되 부드럽게 → 길과 갓길을 그 높이로 맞춤
  carve(minY = null) {
    const T = this.T, N = T.H.length, D = new Float32Array(N).fill(1e9), Yv = new Float32Array(N), Wv = new Float32Array(N), src = Float32Array.from(T.H);
    for (const L of this.lines) {
      let y = L.pts.map(([x, z]) => Math.max(minY ?? -1e9, T.ground(x, z))); const n = y.length, rep = L.kind === 'track' ? 10 : 22;
      for (let k = 0; k < rep; k++) { const q = y.slice(); for (let i = 0; i < n; i++) { const a = y[Math.max(0, i - 2)], b = y[Math.max(0, i - 1)], c = y[Math.min(n - 1, i + 1)], d = y[Math.min(n - 1, i + 2)]; q[i] = (a + b * 2 + y[i] * 2 + c * 2 + d) / 8; } y = q; }
      L.y = y;
    }
    for (const L of this.lines) {   // 이어지는 끝은 본 길 높이에 맞춤
      for (const end of [0, L.pts.length - 1]) { let bd = 3, by = null; const [ex, ez] = L.pts[end]; for (const O of this.lines) if (O !== L && O.w >= L.w) for (let i = 0; i < O.pts.length; i++) { const d = Math.hypot(O.pts[i][0] - ex, O.pts[i][1] - ez); if (d < bd) { bd = d; by = O.y[i]; } } if (by != null) for (let k = 0; k < 9; k++) { const i = end ? end - k : k; if (i < 0 || i >= L.y.length) break; L.y[i] = lerp(by, L.y[i], ss(0, 9, k)); } }
      const R = L.w / 2 + 1.6, B = 9; L.pts.forEach(([x, z], i) => T.each(x, z, R + B + 2.5, (k, px, pz) => { const d = Math.hypot(px - x, pz - z) - R; if (d < D[k]) { D[k] = d; Yv[k] = L.y[i]; Wv[k] = B + Math.min(9, Math.abs(src[k] - L.y[i]) * 1.4); } }));
    }
    for (let k = 0; k < N; k++) if (D[k] < 1e8) T.H[k] = lerp(Yv[k], src[k], ss(0, Wv[k], D[k]));
  }
  // 그림판 칠하기: 아스팔트(R) · 흙길(G, 바퀴 자국 두 줄은 진하게) · 풀 없음
  paint() {
    const T = this.T;
    for (const L of this.lines) {
      const n = L.pts.length, road = L.kind === 'road' || L.kind === 'high';
      for (let i = 0; i < n; i++) {
        const [x, z] = L.pts[i], [ax, az] = L.pts[Math.max(0, i - 1)], [bx, bz] = L.pts[Math.min(n - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l;
        for (const t of [0, 0.5]) {
          const px = x + (bx - x) * t, pz = z + (bz - z) * t;
          if (road) { T.paint1(px, pz, L.w / 2 + 0.95, 0, 255, 0.12); T.paint1(px, pz, L.w / 2 + 2.6, 1, 210, 0.45); T.paint2(px, pz, L.w / 2 + 1.1, 3, 110, 0.15); }
          else { T.paint1(px, pz, L.w / 2 + 0.6, 1, 150, 0.6); for (const s of [-1, 1]) T.paint1(px + nx * s * 0.95, pz + nz * s * 0.95, 0.75, 1, 255, 0.4); T.paint2(px, pz, L.w / 2 - 0.3, 3, 90, 0.3); }
        }
      }
    }
  }
  // 가장 가까운 길: [거리, x, z, 방향각, 줄, 번호]
  near(x, z, max = 60) { let r = null, bd = max; for (const L of this.lines) for (let i = 0; i < L.pts.length; i++) { const p = L.pts[i], d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; r = [L, i]; } } if (!r) return null; const [L, i] = r, a = L.pts[Math.max(0, i - 1)], b = L.pts[Math.min(L.pts.length - 1, i + 1)]; return { d: bd, x: L.pts[i][0], z: L.pts[i][1], ang: Math.atan2(b[0] - a[0], b[1] - a[1]), L, i }; }
  dist(x, z) { let bd = 1e9; for (const L of this.lines) { const p = L.pts; for (let i = 0; i < p.length; i += 2) { const d = Math.hypot(p[i][0] - x, p[i][1] - z) - L.w / 2; if (d < bd) bd = d; } } return bd; }
  at(L, i) { const a = L.pts[Math.max(0, i - 1)], b = L.pts[Math.min(L.pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: L.pts[i][0], z: L.pts[i][1], ang: Math.atan2(b[0] - a[0], b[1] - a[1]), nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l }; }
  // 차선 표시: 땅을 따라 까는 얇은 조각 (가운데 점선 · 가장자리 실선)
  markings(scene, mats) {
    const T = this.T, strip = (pts, w, mat) => { const pos = [], idx = []; let v = 0; for (const seg of pts) { for (let i = 0; i < seg.length; i++) { const p = seg[i], a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l * w / 2, nz = -(b[0] - a[0]) / l * w / 2; for (const s of [-1, 1]) { const x = p[0] + nx * s, z = p[1] + nz * s; pos.push(x, T.ground(x, z) + 0.035, z); } if (i) idx.push(v - 2, v - 1, v, v - 1, v + 1, v); v += 2; } } if (!idx.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); } const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.static = m.userData.noCull = true; scene.add(m); };
    const Yl = [], Wh = []; for (const L of this.lines) { if (L.kind !== 'high' && L.kind !== 'road') continue; const n = L.pts.length;
      for (let i = 0; i + 1 < n; i += 3) if (this.rand() > 0.14) Yl.push([L.pts[i], L.pts[i + 1]]);
      if (L.kind === 'high') for (const s of [-1, 1]) { let run = []; for (let i = 0; i < n; i++) { const a = this.at(L, i); if (this.rand() < 0.05) { if (run.length > 1) Wh.push(run); run = []; continue; } run.push([a.x + a.nx * s * (L.w / 2 - 0.45), a.z + a.nz * s * (L.w / 2 - 0.45)]); } if (run.length > 1) Wh.push(run); } }
    strip(Yl, 0.16, mats.y); strip(Wh, 0.13, mats.w);
  }
}

// 장소 고르기: 5×5 칸을 흔들어 놓은 후보 가운데 비탈이 덜한 곳. 시작 마을은 늘 (0, 27) 둘레
export function planPlaces(T, rand, { majors, minors, zmin = -256, waterY = null, sites = 7 }) {
  const rr = (a, b) => a + rand() * (b - a), out = [{ kind: 'town', x: 0, z: 27, r: 26 }], cells = [], dx = 520 / 5, dz = (262 - (zmin + 34)) / 5;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) cells.push([-260 + (i + 0.5) * dx, zmin + 34 + (j + 0.5) * dz]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const cand = []; for (const [cx, cz] of cells) {
    if (Math.hypot(cx, cz - 27) < 62) continue; let best = null, bs = 1e9;
    for (let k = 0; k < 14; k++) { const x = cx + rr(-26, 26), z = cz + rr(-24, 24); let s = 0, wet = 0; for (let a = 0; a < 6.28; a += 0.785) { const px = x + Math.cos(a) * 16, pz = z + Math.sin(a) * 16; s += T.slope(px, pz, 4) + Math.abs(T.ground(px, pz) - T.ground(x, z)) * 0.05; if (waterY != null && T.ground(px, pz) < waterY + 0.2) wet++; } s += wet * 0.8 + (Math.hypot(x, z - 27) < 80 ? 5 : 0); if (s < bs) { bs = s; best = [x, z, wet]; } }
    if (best[2] < 3) cand.push(best);
  }
  const KINDS = ['nest', 'nest', 'relay', 'jammer', 'nest', 'jammer', 'nest'], site = []; for (const c of cand) if (site.length < sites && site.every(o => Math.hypot(o[0] - c[0], o[1] - c[1]) >= 92)) { site.push(c); c.used = 1; }
  if (site.length < 5) for (const c of cand) if (!c.used && site.length < 5 && site.every(o => Math.hypot(o[0] - c[0], o[1] - c[1]) >= 70)) { site.push(c); c.used = 1; }
  site.forEach((c, i) => out.push({ kind: 'site', site: KINDS[i], x: c[0], z: c[1], r: 21 }));
  const rest = cand.filter(c => !c.used); let m = 0; for (const c of rest) { const kind = m < majors.length ? majors[m] : minors[(m - majors.length) % minors.length]; if (m >= majors.length + 7) break; out.push({ kind, major: m < majors.length, x: c[0], z: c[1], r: m < majors.length ? 25 : 13 }); m++; }
  return out;
}
export const inBox = (x, z) => Math.abs(x) < TE && Math.abs(z) < TE;
