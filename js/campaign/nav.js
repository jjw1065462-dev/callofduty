// 넓은 전장용 길찾기 격자 (아군 소대원 · 캠페인)
//   칸(2m)마다 '설 수 있는지', 이웃 칸 사이는 '막힘 없이 걸어갈 수 있는지'를 물리 광선으로 알아 둠. 처음엔 비어 있고 필요할 때 · 한가할 때(step) 채움
import { PLAYER_QUERY } from '../physics.js';

const DOWN = { x: 0, y: -1, z: 0 };
export class Nav {
  // ground(x, z): 그 자리 바닥 높이 (다리 위는 다리 바닥)
  constructor({ physics, ground, rect, cell = 2, skip = null }) {
    this.ph = physics; this.ground = ground; this.r = rect; this.c = cell; this.skip = skip; this.rise = 0.9;   // rise: 땅보다 이만큼 넘게 높은 윗면(모래주머니 · 상자)은 자리로 치지 않음 · skip: 계산에서 뺄 충돌체 (플레이어)
    this.w = Math.ceil((rect.x1 - rect.x0) / cell); this.h = Math.ceil((rect.z1 - rect.z0) / cell); const n = this.w * this.h;
    this.st = new Uint8Array(n); this.y = new Float32Array(n);      // 0 모름 · 1 설 수 있음 · 2 막힘
    this.ed = new Uint8Array(n);                                    // 오른쪽(1 앎 · 2 열림) · 아래쪽(4 앎 · 8 열림)
    this.g = new Float32Array(n); this.from = new Int32Array(n); this.seen = new Int32Array(n); this.shut = new Int32Array(n); this.run = 0; this.at = 0;
  }
  id(x, z) { const i = Math.floor((x - this.r.x0) / this.c), j = Math.floor((z - this.r.z0) / this.c); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; }
  px(k) { return this.r.x0 + (k % this.w + 0.5) * this.c; }
  pz(k) { return this.r.z0 + (Math.floor(k / this.w) + 0.5) * this.c; }
  ok(k) {
    if (k < 0) return false; if (this.st[k]) return this.st[k] === 1;
    const x = this.px(k), z = this.pz(k), g = this.ground(x, z), h = this.ph.ray({ x: x + 0.031, y: g + 1.9, z: z + 0.047 }, DOWN, 2.8, this.skip, PLAYER_QUERY);   // 땅 격자의 이음매를 정확히 지나는 광선은 빠져나감 → 조금 비켜서
    const good = h && h.normal.y > 0.7 && Math.abs(h.point.y - g) < this.rise && this.ph.standClear(x, h.point.y, z);
    this.st[k] = good ? 1 : 2; this.y[k] = good ? h.point.y : g; return !!good;
  }
  // 이웃 칸(오른쪽 d=0 · 아래 d=1)으로 걸어갈 수 있는지
  edge(k, d) {
    const a = d ? 4 : 1, b = d ? 8 : 2; if (this.ed[k] & a) return !!(this.ed[k] & b);
    const n = d ? k + this.w : k + 1; let open = false;
    if (!(d ? n >= this.st.length : n % this.w === 0) && this.ok(k) && this.ok(n) && Math.abs(this.y[k] - this.y[n]) < 1.35) {
      const p = { x: this.px(k), y: this.y[k] + 0.7, z: this.pz(k) }, q = { x: this.px(n) - p.x, y: this.y[n] + 0.7 - p.y, z: this.pz(n) - p.z }, l = Math.hypot(q.x, q.y, q.z);
      open = !this.ph.ray(p, { x: q.x / l, y: q.y / l, z: q.z / l }, l, this.skip, PLAYER_QUERY);
      if (open) { const mx = p.x + q.x / 2, mz = p.z + q.z / 2, h = this.ph.ray({ x: mx + 0.031, y: Math.max(this.y[k], this.y[n]) + 1.6, z: mz + 0.047 }, DOWN, 3, this.skip, PLAYER_QUERY); open = !!h && this.ph.standClear(mx, h.point.y, mz); }
    }
    this.ed[k] |= a | (open ? b : 0); return open;
  }
  link(a, b) {   // 바로 옆 칸 a → b
    const d = b - a; if (d === 1) return this.edge(a, 0); if (d === -1) return this.edge(b, 0); if (d === this.w) return this.edge(a, 1); if (d === -this.w) return this.edge(b, 1); return false;
  }
  // 한가할 때 미리 계산 (ms 만큼). 다 끝나면 true
  step(ms = 2) { const t = performance.now(); while (this.at < this.st.length) { this.ok(this.at++); if (!(this.at & 15) && performance.now() - t > ms) return false; } return true; }
  forget(x, z, r) { for (let k = 0; k < this.st.length; k++) if (Math.hypot(this.px(k) - x, this.pz(k) - z) < r + 2 * this.c) { this.st[k] = 0; this.ed[k] = 0; } this.at = 0; }   // 장애물이 없어짐 (폭파)
  // 길을 못 찾았을 때: 두 끝 둘레를 다시 계산하고 한 번 더 (그 사이 상자 · 잔해가 생겼을 수 있음)
  route(ax, az, bx, bz) {
    const p = this.path(ax, az, bx, bz); if (p) return p;
    for (const [x, z] of [[ax, az], [bx, bz]]) { const ci = Math.floor((x - this.r.x0) / this.c), cj = Math.floor((z - this.r.z0) / this.c); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = ci + i, b = cj + j; if (a >= 0 && b >= 0 && a < this.w && b < this.h) { const k = b * this.w + a; this.st[k] = 0; this.ed[k] = 0; } } }
    return this.path(ax, az, bx, bz);
  }
  near(x, z, max = 9) {   // 가장 가까운 설 수 있는 칸
    const k0 = this.id(x, z); if (k0 >= 0 && this.ok(k0)) return k0;
    let best = -1, bd = 1e9; const n = Math.ceil(max / this.c), ci = Math.floor((x - this.r.x0) / this.c), cj = Math.floor((z - this.r.z0) / this.c);
    for (let r = 1; r <= n && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= this.w || b >= this.h) continue;
      const k = b * this.w + a, d = Math.hypot(this.px(k) - x, this.pz(k) - z); if (d < bd && this.ok(k)) { bd = d; best = k; }
    }
    return best;
  }
  // 두 점 사이를 곧장 걸어갈 수 있는지 (칸을 따라감)
  line(ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / (this.c * 0.4)); let p = this.id(ax, az); if (p < 0 || !this.ok(p)) return false;
    for (let i = 1; i <= n; i++) {
      const k = this.id(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (k === p) continue; if (k < 0 || !this.ok(k)) return false;
      const di = k % this.w - p % this.w, dj = Math.floor(k / this.w) - Math.floor(p / this.w);
      if (di && dj) { if (!(this.link(p, p + di) && this.link(p + di, k) && this.link(p, p + dj * this.w) && this.link(p + dj * this.w, k))) return false; } else if (!this.link(p, k)) return false;
      p = k;
    }
    return true;
  }
  // A* : [[x, y, z], …] (곧은 구간으로 줄인 길). 못 찾으면 null
  path(ax, az, bx, bz, limit = 5000) {
    const s = this.near(ax, az, 5), e = this.near(bx, bz, 9); if (s < 0 || e < 0) return null; if (s === e) return [[bx, this.y[e], bz]];
    const W = this.w, run = ++this.run, G = this.g, F = this.from, ex = e % W, ez = Math.floor(e / W), H = (k) => { const a = Math.abs(k % W - ex), b = Math.abs(Math.floor(k / W) - ez); return Math.max(a, b) + 0.414 * Math.min(a, b); };
    const heap = [], hf = []; const push = (k, f) => { let i = heap.length; heap.push(k); hf.push(f); while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; heap[i] = heap[p]; hf[i] = hf[p]; i = p; } heap[i] = k; hf[i] = f; };
    const pop = () => { const k = heap[0], l = heap.pop(), lf = hf.pop(), n = heap.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; heap[i] = heap[c]; hf[i] = hf[c]; i = c; } heap[i] = l; hf[i] = lf; } return k; };
    G[s] = 0; F[s] = -1; this.seen[s] = run; push(s, H(s)); let cnt = 0, found = false;
    while (heap.length) {
      const k = pop(); if (this.shut[k] === run) continue; this.shut[k] = run; if (k === e) { found = true; break; } if (++cnt > limit) break;
      const i = k % W, r = i + 1 < W && this.link(k, k + 1), l = i > 0 && this.link(k, k - 1), d = k + W < this.st.length && this.link(k, k + W), u = k >= W && this.link(k, k - W);
      const go = (n, c) => { if (this.shut[n] === run) return; const g = G[k] + c + Math.abs(this.y[n] - this.y[k]) * 0.35; if (this.seen[n] === run && G[n] <= g) return; this.seen[n] = run; G[n] = g; F[n] = k; push(n, g + H(n)); };
      if (r) go(k + 1, 1); if (l) go(k - 1, 1); if (d) go(k + W, 1); if (u) go(k - W, 1);
      if (r && d && this.link(k + 1, k + 1 + W) && this.link(k + W, k + 1 + W)) go(k + W + 1, 1.414);
      if (l && d && this.link(k - 1, k - 1 + W) && this.link(k + W, k - 1 + W)) go(k + W - 1, 1.414);
      if (r && u && this.link(k + 1, k + 1 - W) && this.link(k - W, k + 1 - W)) go(k - W + 1, 1.414);
      if (l && u && this.link(k - 1, k - 1 - W) && this.link(k - W, k - 1 - W)) go(k - W - 1, 1.414);
    }
    if (!found) return null;
    const raw = []; for (let k = e; k >= 0; k = F[k]) raw.push(k); raw.reverse();
    const P = raw.map(k => [this.px(k), this.y[k], this.pz(k)]), out = []; let i = 0;
    while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 14); while (j > i + 1 && !this.line(P[i][0], P[i][2], P[j][0], P[j][2])) j--; out.push(P[j]); i = j; }
    if (this.id(bx, bz) === e && out.length) out[out.length - 1] = [bx, this.y[e], bz];
    return out.length ? out : [P[P.length - 1]];
  }
}
