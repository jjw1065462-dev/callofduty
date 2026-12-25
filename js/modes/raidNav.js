// 급습 길찾기: 한 층 안에서 방과 방을 문으로 이어 걷는 길 (용의자가 돌아다니고 · 숨고 · 옆문으로 돌아오게)
//   0.35m 칸 지도를 벽 · 가구 상자에서 한 번에 그림 (문짝은 빼고 → 문은 따로 '열고 지나는 자리'로 다룸)
import * as THREE from 'three';
import { R } from '../physics.js';

const C = 0.35, BODY = 0.34;   // 칸 크기 · 몸 반지름(조금 넉넉히)
const DIR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];

export class RaidNav {
  constructor(physics, raid) {
    this.ph = physics; this.R = raid; const k = raid.cfg, rs = raid.rooms;
    this.x0 = Math.min(...rs.map(r => r.x0)); this.z0 = Math.min(...rs.map(r => r.z0));
    this.nx = Math.ceil((Math.max(...rs.map(r => r.x1)) - this.x0) / C) + 1; this.nz = Math.ceil((Math.max(...rs.map(r => r.z1)) - this.z0) / C) + 1;
    // 층마다 문: 가운데 · 지나는 방향(법선)
    this.doors = k.floors.map((y) => raid.doors.list.filter(d => !d.ext && Math.abs(d.y - y) < 0.3).map(d => ({ d, x: d.hx + d.ux * d.w / 2, z: d.hz + d.uz * d.w / 2, nx: d.uz, nz: -d.ux, ux: d.ux, uz: d.uz, w: d.w })));
    this.build();
  }
  // 빈 칸 지도: 방 안만 비우고, 벽 · 가구의 충돌 상자(몸 반지름만큼 넓힘)를 칠해서 막음 (1 빈 칸 · 0 막힘)
  build() {
    const F = this.R.cfg.floors, { nx, nz, x0, z0 } = this;
    this.grid = F.map(() => new Uint8Array(nx * nz));
    for (const r of this.R.rooms) for (const [a, b, c, d] of [[r.x0, r.x1, r.z0, r.z1], r.nook].filter(Boolean)) { const g = this.grid[r.f]; for (let k = Math.ceil((c - z0) / C - 1e-6); k <= (d - z0) / C + 1e-6; k++) for (let i = Math.ceil((a - x0) / C - 1e-6); i <= (b - x0) / C + 1e-6; i++) g[i + k * nx] = 1; }
    this.ph.world.forEachCollider(c => {
      if (c.parent() || c.shapeType() !== R.ShapeType.Cuboid) return;
      const h = c.halfExtents(), p = c.translation(), q = c.rotation(), yaw = 2 * Math.atan2(q.y, q.w), cs = Math.cos(yaw), sn = Math.sin(yaw), ex = Math.abs(cs) * h.x + Math.abs(sn) * h.z + BODY, ez = Math.abs(sn) * h.x + Math.abs(cs) * h.z + BODY;
      F.forEach((y, f) => {
        if (p.y + h.y < y + 0.2 || p.y - h.y > y + 1.75) return;
        const g = this.grid[f], i0 = Math.max(0, Math.ceil((p.x - ex - x0) / C)), i1 = Math.min(nx - 1, Math.floor((p.x + ex - x0) / C)), k0 = Math.max(0, Math.ceil((p.z - ez - z0) / C)), k1 = Math.min(nz - 1, Math.floor((p.z + ez - z0) / C));
        for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
          const dx = x0 + i * C - p.x, dz = z0 + k * C - p.z, lx = Math.max(0, Math.abs(dx * cs - dz * sn) - h.x), lz = Math.max(0, Math.abs(dx * sn + dz * cs) - h.z);
          if (lx * lx + lz * lz < BODY * BODY) g[i + k * nx] = 0;
        }
      });
    });
    // 칸마다 어느 문 자리인지 (0 = 문 아님): 길 계산에서 문마다 거리를 재지 않게
    this.dg = F.map(() => new Uint8Array(nx * nz));
    F.forEach((y, f) => this.doors[f].forEach((D, n) => {
      const i0 = Math.max(0, Math.floor((D.x - 2 - x0) / C)), i1 = Math.min(nx - 1, Math.ceil((D.x + 2 - x0) / C)), k0 = Math.max(0, Math.floor((D.z - 2 - z0) / C)), k1 = Math.min(nz - 1, Math.ceil((D.z + 2 - z0) / C));
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) if (!this.dg[f][i + k * nx] && this.doorAt(f, x0 + i * C, z0 + k * C) === D) { this.dg[f][i + k * nx] = n + 1; this.grid[f][i + k * nx] = 1; }
    }));
  }
  doorC(f, i, k) { const n = this.dg[f][i + k * this.nx]; return n ? this.doors[f][n - 1] : null; }
  // 문 자리: 문 옆 1m 안이고 문 폭 가운데 줄이면 그 문
  doorAt(f, x, z) {
    for (const D of this.doors[f]) { const dx = x - D.x, dz = z - D.z; if (Math.abs(dx * D.nx + dz * D.nz) < 0.58 && Math.abs(dx * D.ux + dz * D.uz) < D.w / 2 - 0.1) return D; }
    return null;
  }
  free(f, i, k) { return i >= 0 && k >= 0 && i < this.nx && k < this.nz && this.grid[f][i + k * this.nx] > 0; }
  near(f, p) {   // 가까운 빈 칸
    const i0 = Math.round((p.x - this.x0) / C), k0 = Math.round((p.z - this.z0) / C);
    for (let r = 0; r < 4; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && this.free(f, i0 + a, k0 + b)) return [i0 + a, k0 + b];
    return null;
  }
  passable(d) { return !d.locked || d.broken || Math.abs(d.a) > 0.8; }
  // 길: [{ x, z } | { x, z, door }] (door: 이 자리에서 문을 열고 지나감). 못 가면 null. avoid: 피하고 싶은 문 (돌아서 가기)
  path(f, from, to, { avoid = null, max = 16000 } = {}) {
    const A = this.near(f, from), B = this.near(f, to); if (!A || !B) return null;
    const nx = this.nx, key = (i, k) => i + k * nx, goal = key(...B), sz = nx * this.nz;
    // 칸마다 값은 배열 하나를 돌려 씀 (번호표 tk 가 다르면 빈 칸) — 긴 복도에서도 빠르게
    if (!this.gv || this.gv.length !== sz) { this.gv = new Float32Array(sz); this.pv = new Int32Array(sz); this.gt = new Uint32Array(sz); this.dt = new Uint32Array(sz); this.tk = 0; }
    const { gv, pv, gt, dt } = this, tk = ++this.tk, a0 = key(...A); gv[a0] = 0; gt[a0] = tk; pv[a0] = -1;
    const heap = [[0, key(...A)]];
    const push = (c, n) => { let i = heap.push([c, n]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { const a = i * 2 + 1, b = a + 1; let m = i; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    let found = false, cnt = 0;
    while (heap.length && cnt++ < max) {
      const n = pop()[1]; if (dt[n] === tk) continue; dt[n] = tk; if (n === goal) { found = true; break; }
      const i = n % nx, k = (n - i) / nx, gn = gv[n];
      for (const [a, b, w] of DIR) {
        const ii = i + a, kk = k + b, m = key(ii, kk); if (!this.free(f, ii, kk) || dt[m] === tk) continue;
        if (a && b && (!this.free(f, i + a, k) || !this.free(f, i, k + b))) continue;
        const D = this.doorC(f, ii, kk); let c = gn + w;
        if (D) { if (!this.passable(D.d)) continue; if (a && b) continue; c += (avoid === D.d || (avoid && avoid.pair === D.d) ? 30 : 0) + (Math.abs(D.d.a) < 0.8 ? 1.2 : 0.2); }
        if (gt[m] !== tk || c < gv[m]) { gv[m] = c; gt[m] = tk; pv[m] = n; push(c + Math.hypot(ii - B[0], kk - B[1]), m); }
      }
    }
    if (!found) return null;
    const cells = []; for (let n = goal; n >= 0; n = pv[n]) cells.push(n); cells.reverse();
    // 문을 지나는 칸들은 '문 앞 → 문 뒤' 두 점으로 (문 폭 한가운데로 지나가게)
    const out = []; let last = null, px = from.x, pz = from.z;
    for (const n of cells) {
      const i = n % nx, x = this.x0 + i * C, z = this.z0 + (n - i) / nx * C, D = this.doorC(f, i, (n - i) / nx);
      if (D) { if (D !== last) { const s = Math.sign((px - D.x) * D.nx + (pz - D.z) * D.nz) || 1; while (out.length && !out[out.length - 1].door && !out[out.length - 1].pass && Math.hypot(out[out.length - 1].x - D.x, out[out.length - 1].z - D.z) < 0.85) out.pop(); out.push({ x: D.x + D.nx * s * 0.72, z: D.z + D.nz * s * 0.72, door: D.d }, { x: D.x - D.nx * s * 0.72, z: D.z - D.nz * s * 0.72, pass: D.d }); last = D; } }
      else { if (last && Math.hypot(x - last.x, z - last.z) < 0.85) { px = x; pz = z; continue; } last = null; out.push({ x, z }); }
      px = x; pz = z;
    }
    // 곧게 펴기: 사이가 다 빈 칸이면 가운데 점을 뺌
    const res = []; let i = 0;
    while (i < out.length) {
      res.push(out[i]); if (out[i].door) { i++; continue; }
      let j = i + 1; while (j < out.length && !out[j].door && !out[j].pass && this.straight(f, out[i], out[j]) && j - i < 24) j++;
      if (j < out.length && out[j].door && this.straight(f, out[i], out[j])) i = j; else i = Math.max(i + 1, j - 1);
    }
    return res;
  }
  straight(f, a, b) {
    const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.17);
    for (let t = 1; t < n; t++) { const x = a.x + (b.x - a.x) * t / n, z = a.z + (b.z - a.z) * t / n; if (!this.free(f, Math.round((x - this.x0) / C), Math.round((z - this.z0) / C)) || this.doorAt(f, x, z)) return false; }
    return true;
  }
  roomAt(p) { const f = this.R.floorOf(p.y + 0.2); return this.R.rooms.find(r => r.f === f && p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1) || null; }
  // 방 안 빈 자리 하나
  spot(r, m = 0.7) {
    for (let k = 0; k < 14; k++) { const x = r.x0 + m + Math.random() * Math.max(0.1, r.x1 - r.x0 - 2 * m), z = r.z0 + m + Math.random() * Math.max(0.1, r.z1 - r.z0 - 2 * m), c = this.near(r.f, { x, z }); if (!c) continue; const q = { x: this.x0 + c[0] * C, z: this.z0 + c[1] * C }; if (q.x > r.x0 && q.x < r.x1 && q.z > r.z0 && q.z < r.z1 && !this.doors[r.f].some(D => Math.hypot(D.x - q.x, D.z - q.z) < 1.1)) return new THREE.Vector3(q.x, this.R.cfg.floors[r.f], q.z); }
    return null;
  }
  // 방에 난 문들 (바깥문 빼고)
  doorsOf(r) { return this.doors[r.f].filter(D => D.x > r.x0 - 0.3 && D.x < r.x1 + 0.3 && D.z > r.z0 - 0.3 && D.z < r.z1 + 0.3); }
}
