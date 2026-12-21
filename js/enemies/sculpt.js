// 조형 엔진: 기본 도형(캡슐·타원체·둥근 상자·구)을 부드럽게 이어 붙인 거리장(SDF)을 surface nets 로 메시화
//   · three.js 없이 순수 계산만 → 브라우저·node 어디서나 같은 결과 (미리 구워 파일로 둘 수도 있음)
//   · 좌표: y 위, 캐릭터는 +z 를 봄 (캐릭터의 왼쪽 = +x)
//   · 도형마다 op: 'add'(붙임) · 'sub'(파냄) · 'add2'(파낸 뒤 다시 붙임: 이빨·드러난 뼈)
//   · 프레임 스택: 머리·손처럼 자주 쓰는 부위를 자기 좌표로 만들고 위치·방향·크기만 바꿔 붙임
//   · 상세 구역(detail): 얼굴·손처럼 작은 곳은 더 촘촘한 격자로 따로 메시화

// ───── 작은 벡터·행렬 (배열 3개 / 행렬은 열 우선 3×3 회전 + 균일 크기 + 이동) ─────
export const v3 = (x = 0, y = 0, z = 0) => [x, y, z];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// R: [x축, y축, z축] 열 벡터 9개 (R[0..2]=x, R[3..5]=y, R[6..8]=z)
export const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const rmul = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]];
export const rcomp = (A, B) => { const x = rmul(A, B.slice(0, 3)), y = rmul(A, B.slice(3, 6)), z = rmul(A, B.slice(6, 9)); return [...x, ...y, ...z]; };
// 오일러 (순서 Y → X → Z: 먼저 몸을 돌리고, 숙이고, 기울임)
export function euler(x = 0, y = 0, z = 0) {
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  const RY = [cy, 0, -sy, 0, 1, 0, sy, 0, cy], RX = [1, 0, 0, 0, cx, sx, 0, -sx, cx], RZ = [cz, sz, 0, -sz, cz, 0, 0, 0, 1];
  return rcomp(RY, rcomp(RX, RZ));
}
// 앞(z)·위(y) 방향으로 기저 만들기
export function basis(fwd, up = [0, 1, 0]) {
  const z = norm(fwd); let x = cross(up, z); if (len(x) < 1e-6) x = cross([1, 0, 0], z); x = norm(x); const y = cross(z, x);
  return [...x, ...y, ...z];
}
export const mirrorX = (R) => [-R[0], -R[1], -R[2], R[3], R[4], R[5], R[6], R[7], R[8]];

// ───── 잡음 ─────
function hash3(i, j, k) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h & 0xffff) / 32767.5 - 1;
}
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const a = hash3(i, j, k), b = hash3(i + 1, j, k), c = hash3(i, j + 1, k), d = hash3(i + 1, j + 1, k);
  const e = hash3(i, j, k + 1), f = hash3(i + 1, j, k + 1), g = hash3(i, j + 1, k + 1), h = hash3(i + 1, j + 1, k + 1);
  const x1 = a + (b - a) * u, x2 = c + (d - c) * u, x3 = e + (f - e) * u, x4 = g + (h - g) * u;
  const y1 = x1 + (x2 - x1) * v, y2 = x3 + (x4 - x3) * v;
  return y1 + (y2 - y1) * w;
}
export function fbm(x, y, z, oct = 3) { let s = 0, a = 0.5, f = 1; for (let o = 0; o < oct; o++) { s += a * noise3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s; }
// 주름·힘줄 같은 능선 잡음 (0~1)
export function ridge(x, y, z) { return 1 - Math.abs(noise3(x, y, z)); }

// ───── 도형 거리 ─────
function dCap(P, x, y, z) {   // 반지름이 변하는 캡슐 (Inigo Quilez round cone)
  const ax = P.a[0], ay = P.a[1], az = P.a[2];
  const bax = P.b[0] - ax, bay = P.b[1] - ay, baz = P.b[2] - az;
  const l2 = P.l2, rr = P.r1 - P.r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = x - ax, pay = y - ay, paz = z - az;
  const yy = pax * bax + pay * bay + paz * baz, zz = yy - l2;
  const xvx = pax * l2 - bax * yy, xvy = pay * l2 - bay * yy, xvz = paz * l2 - baz * yy;
  const x2 = xvx * xvx + xvy * xvy + xvz * xvz, y2 = yy * yy * l2, z2 = zz * zz * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - P.r2;
  if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - P.r1;
  return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - P.r1;
}
function local(P, x, y, z) {   // R^T (p - c)
  const R = P.R, px = x - P.c[0], py = y - P.c[1], pz = z - P.c[2];
  return [R[0] * px + R[1] * py + R[2] * pz, R[3] * px + R[4] * py + R[5] * pz, R[6] * px + R[7] * py + R[8] * pz];
}
function dEll(P, x, y, z) {
  const q = local(P, x, y, z), r = P.r;
  const ax = q[0] / r[0], ay = q[1] / r[1], az = q[2] / r[2];
  const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const bx = ax / r[0], by = ay / r[1], bz = az / r[2];
  const k1 = Math.sqrt(bx * bx + by * by + bz * bz);
  if (k1 < 1e-9) return -Math.min(r[0], r[1], r[2]);
  return k0 * (k0 - 1) / k1;
}
function dBox(P, x, y, z) {
  const q = local(P, x, y, z), h = P.h, rd = P.round;
  const dx = Math.abs(q[0]) - h[0] + rd, dy = Math.abs(q[1]) - h[1] + rd, dz = Math.abs(q[2]) - h[2] + rd;
  const ox = Math.max(dx, 0), oy = Math.max(dy, 0), oz = Math.max(dz, 0);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(dx, dy, dz), 0) - rd;
}
function dSph(P, x, y, z) { return Math.hypot(x - P.c[0], y - P.c[1], z - P.c[2]) - P.r; }
const DIST = { cap: dCap, ell: dEll, box: dBox, sph: dSph };

// 부드러운 합·차 (k=0 이면 딱딱하게)
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

const LAYER = { add: 0, sub: 1, add2: 2 };

// ───── 조형 묶음 ─────
export class Sculpt {
  constructor() {
    this.prims = []; this.extras = []; this.detail = [];
    this.st = [{ R: I3, s: 1, t: [0, 0, 0] }];
    this.def = { k: 0.02, mat: 'skin', op: 'add' };
    this.bump = null; this.paint = null; this.marks = {};
  }
  get F() { return this.st[this.st.length - 1]; }
  P(p) { const F = this.F; return add(F.t, mul(rmul(F.R, p), F.s)); }   // 지역 → 세계 점
  D(d) { return rmul(this.F.R, d); }
  // 세계 점 → 지금 프레임의 지역 좌표
  toLocal(p) { const F = this.F, q = sub(p, F.t), R = F.R; return [(R[0] * q[0] + R[1] * q[1] + R[2] * q[2]) / F.s, (R[3] * q[0] + R[4] * q[1] + R[5] * q[2]) / F.s, (R[6] * q[0] + R[7] * q[1] + R[8] * q[2]) / F.s]; }                                    // 지역 → 세계 방향
  S(r) { return r * this.F.s; }
  // 자기 좌표 블록: 원점 t, 회전 R, 크기 s
  frame(t, R, s, fn) { const F = this.F; this.st.push({ R: rcomp(F.R, R), s: F.s * s, t: this.P(t) }); try { fn(); } finally { this.st.pop(); } return this; }
  with(o, fn) { const d = this.def; this.def = { ...d, ...o }; try { fn(); } finally { this.def = d; } return this; }
  _push(P, o) {
    const d = { ...this.def, ...o };
    P.op = d.op; P.k = this.S(d.k); P.mat = d.mat; P.tag = d.tag || null; P.layer = LAYER[d.op]; P.bumpK = d.bump ?? 1; P.id = this.prims.length;
    this.prims.push(P); return P;
  }
  cap(a, b, r1, r2 = r1, o = {}) {
    const A = this.P(a), Bp = this.P(b), R1 = this.S(r1), R2 = this.S(r2), ba = sub(Bp, A);
    const l2 = Math.max(dot(ba, ba), 1e-10), m = Math.max(R1, R2);
    return this._push({ kind: 'cap', a: A, b: Bp, r1: R1, r2: R2, l2, lo: [Math.min(A[0], Bp[0]) - m, Math.min(A[1], Bp[1]) - m, Math.min(A[2], Bp[2]) - m], hi: [Math.max(A[0], Bp[0]) + m, Math.max(A[1], Bp[1]) + m, Math.max(A[2], Bp[2]) + m] }, o);
  }
  // 여러 점을 잇는 캡슐 사슬 (반지름 배열)
  chain(pts, rs, o = {}) { for (let i = 0; i < pts.length - 1; i++) this.cap(pts[i], pts[i + 1], rs[i], rs[i + 1], o); return this; }
  ell(c, r, R = I3, o = {}) {
    const C = this.P(c), RR = rcomp(this.F.R, R), rad = r.map(x => this.S(x)), m = Math.max(...rad);
    return this._push({ kind: 'ell', c: C, R: RR, r: rad, lo: C.map(v => v - m), hi: C.map(v => v + m) }, o);
  }
  box(c, h, R = I3, round = 0, o = {}) {
    const C = this.P(c), RR = rcomp(this.F.R, R), hh = h.map(x => this.S(x)), m = Math.hypot(...hh);
    return this._push({ kind: 'box', c: C, R: RR, h: hh, round: this.S(round), lo: C.map(v => v - m), hi: C.map(v => v + m) }, o);
  }
  sph(c, r, o = {}) { const C = this.P(c), R = this.S(r); return this._push({ kind: 'sph', c: C, r: R, lo: C.map(v => v - R), hi: C.map(v => v + R) }, o); }
  // 조형 밖의 일반 도형 (눈알·사슬·철근·컨테이너 판): three 쪽에서 만듦
  extra(type, o) {
    const F = this.F, e = { type, ...o, t: this.P(o.p || [0, 0, 0]), R: rcomp(F.R, o.R || I3), s: F.s * (o.s || 1) };
    if (o.a) e.a = this.P(o.a); if (o.b) e.b = this.P(o.b); if (o.pts) e.pts = o.pts.map(q => this.P(q));
    this.extras.push(e); return this;
  }
  // 안쪽에서 부르는 상세 구역을 끔 (작은 부속을 바탕 격자로만)
  plain(fn) { this.noDetail = (this.noDetail || 0) + 1; try { fn(); } finally { this.noDetail--; } return this; }
  // 상세 구역: 세계 좌표 상자 + 격자 간격
  addDetail(lo, hi, step) { this.detail.push({ lo, hi, step }); return this; }
  detailAround(c, half, step) { if (this.noDetail) return this; const C = this.P(c), h = this.S(half); return this.addDetail(C.map(v => v - h), C.map(v => v + h), this.S(step)); }
}

// ───── 메시화 ─────
// 반환: 구역마다 { pos, nor, col, rough, emit (Float32Array), idx (Uint32Array) }
export function mesh(sc, { step, pad = 0.05, bumpMax = 0.01, ao = null } = {}) {
  const prims = sc.prims.slice().sort((a, b) => a.layer - b.layer || a.id - b.id);
  const adds = prims.filter(p => p.op !== 'sub');
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of adds) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p.lo[a]); hi[a] = Math.max(hi[a], p.hi[a]); }
  for (let a = 0; a < 3; a++) { lo[a] -= pad; hi[a] += pad; }
  const out = [];
  const inBox = (b, x, y, z) => x >= b.lo[0] && x < b.hi[0] && y >= b.lo[1] && y < b.hi[1] && z >= b.lo[2] && z < b.hi[2];
  // 바탕 구역: 상세 구역 안 면은 버림
  const AO = ao && aoLists(prims, lo, hi, ao[1]);
  sc.detail = sc.detail.filter(b => b.step < step * 0.8);
  out.push(region(sc, prims, lo, hi, step, bumpMax, (x, y, z) => !sc.detail.some(b => inBox(b, x, y, z)), AO, ao));
  for (const b of sc.detail) {
    if (b.step >= step * 0.8) continue;   // 바탕보다 별로 촘촘하지 않으면 그냥 바탕 격자로
    const m = step * 1.6, E = { lo: b.lo.map(v => v - m), hi: b.hi.map(v => v + m) };   // 바탕과 살짝 겹쳐 이음매 틈을 덮음
    const L = E.lo.map((v, a) => Math.max(v, lo[a]) - b.step * 2), H = E.hi.map((v, a) => Math.min(v, hi[a]) + b.step * 2);
    // 상세 구역끼리 겹치면 먼저 나온 쪽이 가짐
    const mine = sc.detail.indexOf(b);
    out.push(region(sc, prims, L, H, b.step, bumpMax, (x, y, z) => inBox(E, x, y, z) && !sc.detail.slice(0, mine).some(o => inBox(o, x, y, z)), AO, ao));
  }
  return out;
}

let OWN = null;
function field(L, x, y, z, bump, bumpMax) {
  let d = 1e3, best = 1e3; OWN = null;
  for (let n = 0; n < L.length; n++) {
    const P = L[n], di = P.fn(P, x, y, z);
    if (P.layer === 0) { if (di < best) { best = di; OWN = P; } d = smin(d, di, P.k); }
    else if (P.layer === 1) { if (-di > d) OWN = P; d = smax(d, -di, P.k); }
    else { if (di < d) OWN = P; d = smin(d, di, P.k); }
  }
  if (bump && d < bumpMax * 3 + 0.002 && d > -bumpMax * 3 - 0.002) d += bump(x, y, z, OWN);
  return d;
}

// 그늘(AO) 계산용: 큰 칸마다 반경 R 안 도형 목록
function aoLists(prims, lo, hi, R) {
  const cs = Math.max(R * 2, 0.05), n = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / cs) + 1);
  const L = new Array(n[0] * n[1] * n[2]);
  const m = prims.reduce((q, p) => Math.max(q, p.k), 0) + R + cs;
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    const c = [lo[0] + (i + 0.5) * cs, lo[1] + (j + 0.5) * cs, lo[2] + (k + 0.5) * cs];
    L[i + n[0] * (j + n[1] * k)] = prims.filter(p => p.lo[0] < c[0] + m && p.hi[0] > c[0] - m && p.lo[1] < c[1] + m && p.hi[1] > c[1] - m && p.lo[2] < c[2] + m && p.hi[2] > c[2] - m);
  }
  return (x, y, z) => L[Math.min(n[0] - 1, Math.max(0, Math.floor((x - lo[0]) / cs))) + n[0] * (Math.min(n[1] - 1, Math.max(0, Math.floor((y - lo[1]) / cs))) + n[1] * Math.min(n[2] - 1, Math.max(0, Math.floor((z - lo[2]) / cs))))];
}

function region(sc, prims, lo, hi, h, bumpMax, keep, AO, ao) {
  for (const P of prims) P.fn = DIST[P.kind];
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const BS = 8, bx = Math.ceil(nx / BS), by = Math.ceil(ny / BS), bz = Math.ceil(nz / BS);
  const F = new Float32Array(nx * ny * nz).fill(1e3);
  const kMax = prims.reduce((m, p) => Math.max(m, p.k), 0) + bumpMax + h * 2;
  const bump = sc.bump;
  // 블록마다 닿는 도형만 골라 계산
  const lists = new Array(bx * by * bz);
  for (let K = 0; K < bz; K++) for (let J = 0; J < by; J++) for (let I = 0; I < bx; I++) {
    const x0 = lo[0] + I * BS * h - kMax, x1 = lo[0] + (I + 1) * BS * h + kMax;
    const y0 = lo[1] + J * BS * h - kMax, y1 = lo[1] + (J + 1) * BS * h + kMax;
    const z0 = lo[2] + K * BS * h - kMax, z1 = lo[2] + (K + 1) * BS * h + kMax;
    const L = prims.filter(p => p.lo[0] < x1 && p.hi[0] > x0 && p.lo[1] < y1 && p.hi[1] > y0 && p.lo[2] < z1 && p.hi[2] > z0);
    lists[I + bx * (J + by * K)] = L.some(p => p.layer !== 1) ? L : null;
  }
  const listAt = (i, j, k) => lists[Math.min(bx - 1, (i / BS) | 0) + bx * (Math.min(by - 1, (j / BS) | 0) + by * Math.min(bz - 1, (k / BS) | 0))];
  // 블록 가운데 값이 표면에서 충분히 멀면 블록 전체를 같은 부호로 채움 (표면 근처 블록만 촘촘히 계산)
  const brickR = Math.sqrt(3) * BS * h * 0.5;
  for (let K = 0; K < bz; K++) for (let J = 0; J < by; J++) for (let I = 0; I < bx; I++) {
    const L = lists[I + bx * (J + by * K)]; if (!L) continue;
    const i0 = I * BS, j0 = J * BS, k0 = K * BS, i1 = Math.min(nx, i0 + BS), j1 = Math.min(ny, j0 + BS), k1 = Math.min(nz, k0 + BS);
    const dc = field(L, lo[0] + (i0 + BS / 2) * h, lo[1] + (j0 + BS / 2) * h, lo[2] + (k0 + BS / 2) * h, bump, bumpMax);
    if (Math.abs(dc) > brickR * 2 + kMax) { if (dc < 0) for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) F[i + nx * (j + ny * k)] = -1e3; continue; }
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++)
      F[i + nx * (j + ny * k)] = field(L, lo[0] + i * h, lo[1] + j * h, lo[2] + k * h, bump, bumpMax);
  }
  // 칸마다 꼭짓점 하나 (모서리 교차점 평균)
  const cx = nx - 1, cy = ny - 1, cz = nz - 1;
  const cellV = new Int32Array(cx * cy * cz).fill(-1);
  const P = [], PL = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const v = new Float32Array(8);
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { v[c] = F[(i + co[c][0]) + nx * ((j + co[c][1]) + ny * (k + co[c][2]))]; if (v[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += co[a][0] + (co[b][0] - co[a][0]) * t; sy += co[a][1] + (co[b][1] - co[a][1]) * t; sz += co[a][2] + (co[b][2] - co[a][2]) * t; n++;
    }
    cellV[i + cx * (j + cy * k)] = P.length / 3;
    P.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
    PL.push(listAt(i, j, k));
  }
  // 부호가 바뀌는 격자 모서리마다 사각형 하나 (둘레 네 칸의 꼭짓점)
  const quads = [];
  const C = (i, j, k) => cellV[i + cx * (j + cy * k)];
  const quad = (a, b, c, d, x, y, z) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (keep(x, y, z)) quads.push(a, b, c, d); };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const in0 = F[i + nx * (j + ny * k)] < 0;
    if (i < cx && j >= 1 && j < cy && k >= 1 && k < cz && in0 !== (F[i + 1 + nx * (j + ny * k)] < 0))
      quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k), lo[0] + (i + 0.5) * h, lo[1] + j * h, lo[2] + k * h);
    if (j < cy && i >= 1 && i < cx && k >= 1 && k < cz && in0 !== (F[i + nx * (j + 1 + ny * k)] < 0))
      quad(C(i - 1, j, k - 1), C(i, j, k - 1), C(i, j, k), C(i - 1, j, k), lo[0] + i * h, lo[1] + (j + 0.5) * h, lo[2] + k * h);
    if (k < cz && i >= 1 && i < cx && j >= 1 && j < cy && in0 !== (F[i + nx * (j + ny * (k + 1))] < 0))
      quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k), lo[0] + i * h, lo[1] + j * h, lo[2] + (k + 0.5) * h);
  }
  // 쓰는 꼭짓점만: 표면으로 한 번 끌어당기고, 기울기로 법선, 재질·색
  const used = new Int32Array(P.length / 3).fill(-1);
  for (const q of quads) used[q] = 0;
  const nv = P.length / 3, Nrm = new Float32Array(nv * 3), Mat = new Array(nv), Own = new Array(nv);
  const e = h * 0.35;
  for (let n = 0; n < nv; n++) {
    if (used[n] < 0) continue;
    const L = PL[n] || prims; let x = P[n * 3], y = P[n * 3 + 1], z = P[n * 3 + 2];
    let gx = field(L, x + e, y, z, bump, bumpMax) - field(L, x - e, y, z, bump, bumpMax);
    let gy = field(L, x, y + e, z, bump, bumpMax) - field(L, x, y - e, z, bump, bumpMax);
    let gz = field(L, x, y, z + e, bump, bumpMax) - field(L, x, y, z - e, bump, bumpMax);
    const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
    const d = field(L, x, y, z, bump, bumpMax);
    if (Math.abs(d) < h) { x -= gx * d; y -= gy * d; z -= gz * d; }
    field(L, x, y, z, bump, bumpMax); Own[n] = OWN;
    P[n * 3] = x; P[n * 3 + 1] = y; P[n * 3 + 2] = z;
    Nrm[n * 3] = gx; Nrm[n * 3 + 1] = gy; Nrm[n * 3 + 2] = gz;
    Mat[n] = sc.paint ? sc.paint(x, y, z, gx, gy, gz, OWN) : (OWN?.mat || 'skin');
  }
  // 한 덩어리 메시: 재질은 꼭짓점마다 (색 · 거칠기 · 발광) → 경계가 계단 없이 섞임
  const remap = new Int32Array(nv).fill(-1);
  const pos = [], nor = [], col = [], rough = [], emit = [], idx = [], skin = sc.skin ? [] : null;
  const vid = (n) => {
    if (remap[n] >= 0) return remap[n];
    const id = pos.length / 3; remap[n] = id;
    const x = P[n * 3], y = P[n * 3 + 1], z = P[n * 3 + 2];
    pos.push(x, y, z); nor.push(Nrm[n * 3], Nrm[n * 3 + 1], Nrm[n * 3 + 2]);
    let occ = 1;
    if (AO) {
      const L = AO(x, y, z), nx_ = Nrm[n * 3], ny_ = Nrm[n * 3 + 1], nz_ = Nrm[n * 3 + 2];
      const d1 = field(L, x + nx_ * ao[0], y + ny_ * ao[0], z + nz_ * ao[0], null, 0), d2 = field(L, x + nx_ * ao[1], y + ny_ * ao[1], z + nz_ * ao[1], null, 0);
      occ = Math.max(0, Math.min(1, (d1 / ao[0]) * 0.5 + (d2 / ao[1]) * 0.5));
    }
    const c = sc.color ? sc.color(Mat[n], x, y, z, Nrm[n * 3], Nrm[n * 3 + 1], Nrm[n * 3 + 2], Own[n], occ) : [0.6, 0.6, 0.6, 0.6, 0];
    col.push(c[0], c[1], c[2]); rough.push(c[3] ?? 0.6); emit.push(c[4] || 0);
    if (skin) skin.push(...sc.skin(x, y, z, Own[n]));   // 뼈 번호 4개 + 무게 4개 (0~255)
    return id;
  };
  for (let q = 0; q < quads.length; q += 4) {
    const a = quads[q], b = quads[q + 1], c = quads[q + 2], d = quads[q + 3];
    // 감김 방향: 면 법선이 꼭짓점 법선 평균과 같은 쪽이 되게
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const wx = P[c * 3] - P[a * 3], wy = P[c * 3 + 1] - P[a * 3 + 1], wz = P[c * 3 + 2] - P[a * 3 + 2];
    const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
    const sx = Nrm[a * 3] + Nrm[b * 3] + Nrm[c * 3] + Nrm[d * 3], sy = Nrm[a * 3 + 1] + Nrm[b * 3 + 1] + Nrm[c * 3 + 1] + Nrm[d * 3 + 1], sz = Nrm[a * 3 + 2] + Nrm[b * 3 + 2] + Nrm[c * 3 + 2] + Nrm[d * 3 + 2];
    const flip = fx * sx + fy * sy + fz * sz < 0;
    const A = vid(a), B = vid(b), Cc = vid(c), D = vid(d);
    // 짧은 대각선으로 자름 (주름이 덜 생김)
    const T = dist2(P, a, c) <= dist2(P, b, d) ? [[A, B, Cc], [A, Cc, D]] : [[A, B, D], [B, Cc, D]];
    for (const t of T) flip ? idx.push(t[0], t[2], t[1]) : idx.push(t[0], t[1], t[2]);
  }
  return { step: h, pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), rough: new Float32Array(rough), emit: new Float32Array(emit), idx: new Uint32Array(idx), skin: skin && new Uint8Array(skin) };
}
const dist2 = (P, a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2;
