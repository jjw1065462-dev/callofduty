// 몸 속 세 겹: 뼈대 · 장기 · 근육 (군복 밑). 해부학 뼈 200개에 입힌 스킨 메시라서 애니메이션을 그대로 따라감
//   뼈대: 뼈 200개 각각의 실제 모양 (척추뼈 몸통·고리·가시돌기, 추간판, 갈비 연골, 볼기뼈 날개, 이 등)
//   장기: 뇌·눈·기관·식도·폐·심장·큰 혈관·간·쓸개·위·지라·이자·콩팥·작은창자·큰창자·방광·척수
//   근육: 깊은 근육 바탕 위에 겉 근육 (대흉근·복직근·외복사근·승모근·광배근·삼각근·상완이두/삼두근·전완근
//         ·대둔근·대퇴사두근·봉공근·내전근·햄스트링·비복근·가자미근 등). 힘줄·근막은 흰색, 근섬유 방향 무늬
// 기본 자세(T포즈) 월드 좌표로 만들고 몸 메시와 같은 bindMatrix 로 묶음. 무거우므로 필요할 때만 만듦 (buildBodyLayers)
import * as THREE from 'three';
import { headBone, headOrgan, headMuscle, eyeGeo, eyeCol, sparseNet, LQ } from './headLayers.js';
import { skinLayer } from './skinLayer.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sp = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
const C = (h) => new THREE.Color(h);
const wav = (p, f = 1) => Math.sin(p.x * 91 * f + 1.3) * Math.sin(p.y * 73 * f + 0.7) * Math.sin(p.z * 83 * f + 2.1);
const SIDES = [['L', 'Left', -1], ['R', 'Right', 1]];
// 구간별 직선 보간: rows = [[x, a, b, ...], ...] → [a, b, ...]
const rowAt = (rows, x) => {
  if (x <= rows[0][0]) return rows[0].slice(1);
  for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) { const t = (x - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]); return rows[i].slice(1).map((v, k) => lerp(rows[i - 1][k + 1], v, t)); }
  return rows[rows.length - 1].slice(1);
};
const perp = (t) => (Math.abs(t.y) < 0.9 ? V().crossVectors(t, V(0, 1, 0)) : V().crossVectors(t, V(1, 0, 0))).normalize();
const resample = (pts, n, closed = false) => {
  if (pts.length === 1) return Array.from({ length: n + 1 }, () => pts[0].clone());
  const c = new THREE.CatmullRomCurve3(pts, closed, 'centripetal').getSpacedPoints(n);
  return closed ? c.slice(0, n) : c;
};

// ───── 정점 묶음 (뼈 가중치 · 정점 색) ─────
export class Acc {
  // 메모리 절약: 조각마다 형식 배열로 모아 두었다가 build() 에서 한 번에 이어 붙임 (큰 JS 숫자 배열은 휴대기기에서 메모리를 크게 먹음)
  constructor() { this.parts = []; this.n = 0; this.ni = 0; }
  // wf(v, t, u) → [[뼈 번호, 가중치]...], cf(v, t, u) → Color  (t: 길이 방향 0~1, u: 둘레/폭 방향 0~1)
  add(geo, wf, cf) {
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const p = geo.attributes.position, nm = geo.attributes.normal, uv = geo.attributes.uv, ta = geo.attributes.aT, ua = geo.attributes.aU, cnt = p.count;
    const pos = new Float32Array(cnt * 3), nor = new Float32Array(cnt * 3), uvs = new Float32Array(cnt * 2), col = new Float32Array(cnt * 3), si = new Uint16Array(cnt * 4), sw = new Float32Array(cnt * 4);
    const v = V(), m = new Map(), w = [];
    for (let i = 0; i < cnt; i++) {
      v.fromBufferAttribute(p, i);
      const t = ta ? ta.getX(i) : 0.5, u = ua ? ua.getX(i) : 0.5;
      pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
      nor[i * 3] = nm.getX(i); nor[i * 3 + 1] = nm.getY(i); nor[i * 3 + 2] = nm.getZ(i);
      if (uv) { uvs[i * 2] = uv.getX(i); uvs[i * 2 + 1] = uv.getY(i); }
      if (cf) { const c = cf(v, t, u); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      else { const ca = geo.attributes.color; col[i * 3] = ca ? ca.getX(i) : 1; col[i * 3 + 1] = ca ? ca.getY(i) : 1; col[i * 3 + 2] = ca ? ca.getZ(i) : 1; }
      if (!wf) {   // 가중치를 이미 가진 기하 (옷: 피부에서 물려받음)
        const A = geo.attributes.skinIndex, Bw = geo.attributes.skinWeight;
        for (let k = 0; k < 4; k++) { si[i * 4 + k] = A.array[i * 4 + k]; sw[i * 4 + k] = Bw.array[i * 4 + k]; }
        continue;
      }
      m.clear(); for (const [b, x] of wf(v, t, u)) if (x > 1e-4) m.set(b, (m.get(b) || 0) + x);
      w.length = 0; for (const e of m) w.push(e);
      w.sort((a, b) => b[1] - a[1]); if (w.length > 4) w.length = 4; if (!w.length) w.push([this.fallback, 1]);
      let s = 0; for (const e of w) s += e[1];
      for (let k = 0; k < 4; k++) { si[i * 4 + k] = w[k] ? w[k][0] : 0; sw[i * 4 + k] = w[k] ? w[k][1] / s : 0; }
    }
    let idx;
    if (geo.index) { const src = geo.index.array; idx = new Uint32Array(src.length); for (let i = 0; i < src.length; i++) idx[i] = src[i] + this.n; }
    else { idx = new Uint32Array(cnt); for (let i = 0; i < cnt; i++) idx[i] = i + this.n; }
    this.parts.push({ pos, nor, uvs, col, si, sw, idx });
    this.n += cnt; this.ni += idx.length;
    geo.dispose();
  }
  build() {
    const cat = (key, C, len) => { const out = new C(len); let o = 0; for (const q of this.parts) { out.set(q[key], o); o += q[key].length; } return out; };
    const n = this.n, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(cat('pos', Float32Array, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(cat('nor', Float32Array, n * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(cat('uvs', Float32Array, n * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(cat('col', Float32Array, n * 3), 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(cat('si', Uint16Array, n * 4), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(cat('sw', Float32Array, n * 4), 4));
    g.setIndex(new THREE.BufferAttribute(cat('idx', Uint32Array, this.ni), 1));
    this.parts = []; g.computeBoundingSphere();
    return g;
  }
}

// ───── 모양 도구 ─────
// 점 열을 따라가는 관. rad(t, i, p) → [rx, ryP, ryN, n] (rx: e1 방향, ry: e2(위쪽) 방향 앞/뒤), up: e2 방향 힌트(벡터·함수·null=평행 이동)
function tubeAlong(pts, rad, { up = null, ups = null, seg = 12, caps = true } = {}) {
  const N = pts.length, T = [], E1 = [], E2 = [], L = [0];
  for (let i = 0; i < N; i++) T.push(pts[Math.min(N - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  for (let i = 1; i < N; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const tot = L[N - 1] || 1;
  let prev = null;
  for (let i = 0; i < N; i++) {
    const u = ups ? ups[i] : typeof up === 'function' ? up(L[i] / tot, pts[i]) : up;
    let e2 = null;
    if (u) { e2 = u.clone().addScaledVector(T[i], -u.dot(T[i])); if (e2.lengthSq() < 1e-10) e2 = null; }
    if (!e2 && prev) { e2 = prev.clone().addScaledVector(T[i], -prev.dot(T[i])); if (e2.lengthSq() < 1e-10) e2 = null; }
    if (!e2) e2 = perp(T[i]);
    e2.normalize(); prev = e2; E2.push(e2); E1.push(V().crossVectors(e2, T[i]).normalize());
  }
  const pos = [], uv = [], at = [], au = [], idx = [], W = seg + 1;
  for (let i = 0; i < N; i++) {
    const t = L[i] / tot, [rx, ryP, ryN = ryP, n = 2] = rad(t, i, pts[i]), e = 2 / n;
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const p = pts[i].clone().addScaledVector(E1[i], sp(ca, e) * rx).addScaledVector(E2[i], sp(sa, e) * (sa >= 0 ? ryP : ryN));
      pos.push(p.x, p.y, p.z); uv.push(j / seg * 3, L[i] * 22); at.push(t); au.push(j / seg);
    }
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < seg; j++) { const a = i * W + j, b = a + W; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  if (caps) for (const [ri, end] of [[0, false], [N - 1, true]]) {
    const ci = pos.length / 3, c = pts[ri]; pos.push(c.x, c.y, c.z); uv.push(0, L[ri] * 22); at.push(end ? 1 : 0); au.push(0.25);
    for (let j = 0; j < seg; j++) { const a = ri * W + j; end ? idx.push(ci, a, a + 1) : idx.push(ci, a + 1, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(at, 1));
  g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const sweep = (path, rad, opt = {}) => tubeAlong(opt.res ? resample(path, opt.res) : path.map(p => p.clone()), typeof rad === 'function' ? rad : () => rad, opt);
// 타원체 (q: 회전, fn: 단위구 위 점 → 위치 바꾸기)
function blob(c, r, { q = null, ws = 16, hs = 12, fn = null } = {}) {
  const g = new THREE.SphereGeometry(1, ws, hs);
  if (fn) { const p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const o = fn(v.clone()); p.setXYZ(i, o.x, o.y, o.z); } }
  else g.scale(r.x, r.y, r.z);
  if (q) g.applyQuaternion(q);
  if (!fn) g.translate(c.x, c.y, c.z);
  g.computeVertexNormals();
  return g;
}
const qY = (d) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
// 윤곽(닫힌 점 열)을 채운 두께 있는 판 (어깨뼈·볼기뼈 날개). bulge: 가운데를 hint 쪽으로 볼록하게
function fanPlate(outline, th, bulge, hint, steps = 5, M = 28) {
  let ol = resample(outline, M, true);
  const c = ol.reduce((a, p) => a.add(p), V()).multiplyScalar(1 / ol.length);
  const n = V(); for (let j = 0; j < M; j++) { const a = ol[j].clone().sub(c), b = ol[(j + 1) % M].clone().sub(c); n.add(V().crossVectors(a, b)); }
  n.normalize(); if (hint && n.dot(hint) < 0) { ol = ol.reverse(); n.negate(); }
  const pos = [], idx = [], at = [];
  const P = (s, j, side) => { const k = s / steps, p = c.clone().lerp(ol[j], k).addScaledVector(n, bulge * (1 - k * k)); return p.addScaledVector(n, side * th * 0.5 * (1 - 0.45 * k * k)); };
  for (const side of [1, -1]) for (let s = 0; s <= steps; s++) for (let j = 0; j < M; j++) { const p = P(s, j, side); pos.push(p.x, p.y, p.z); at.push(s / steps); }
  const id = (side, s, j) => (side > 0 ? 0 : (steps + 1) * M) + s * M + (j % M);
  for (let s = 0; s < steps; s++) for (let j = 0; j < M; j++) {
    const a = id(1, s, j), a1 = id(1, s, j + 1), b = id(1, s + 1, j), b1 = id(1, s + 1, j + 1);
    idx.push(a, b, a1, a1, b, b1);
    const c0 = id(-1, s, j), c1 = id(-1, s, j + 1), d0 = id(-1, s + 1, j), d1 = id(-1, s + 1, j + 1);
    idx.push(c0, c1, d0, c1, d1, d0);
  }
  for (let j = 0; j < M; j++) { const t0 = id(1, steps, j), t1 = id(1, steps, j + 1), b0 = id(-1, steps, j), b1 = id(-1, steps, j + 1); idx.push(t0, b0, t1, t1, b0, b1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(at, 1));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ───── 근육 바탕 몸 (거리장: 근육을 몸 표면에 붙일 때 씀) ─────
// 관: A → B, prof [[t, rx, ryF, ryB]] (rx: 옆, ryF: front 쪽, ryB: 반대쪽)
class Tube {
  constructor(A, B, prof, front = V(0, 0, -1)) {
    this.A = A.clone(); this.B = B.clone(); this.prof = prof;
    this.d = B.clone().sub(A); this.len = this.d.length(); this.d.normalize();
    this.e2 = front.clone().addScaledVector(this.d, -front.dot(this.d)).normalize();
    this.e1 = V().crossVectors(this.e2, this.d).normalize();
    this.t0 = prof[0][0]; this.t1 = prof[prof.length - 1][0];
    // 숫자 계산용 (거리장 그물)
    this.s = [A.x, A.y, A.z, this.d.x, this.d.y, this.d.z, this.e1.x, this.e1.y, this.e1.z, this.e2.x, this.e2.y, this.e2.z];
    const P0 = A.clone().addScaledVector(this.d, this.t0 * this.len), P1 = A.clone().addScaledVector(this.d, this.t1 * this.len);
    this.cb = [P0.x, P0.y, P0.z, P1.x - P0.x, P1.y - P0.y, P1.z - P0.z, P1.distanceToSquared(P0) || 1e-9];
    this.rmax = Math.max(...prof.map(r => Math.max(r[1], r[2], r[3])));
  }
  // 아래 경계 (뼈대 선분까지 거리 − 최대 반지름)
  lb(x, y, z) {
    const c = this.cb, px = x - c[0], py = y - c[1], pz = z - c[2], t = clamp((px * c[3] + py * c[4] + pz * c[5]) / c[6], 0, 1);
    return Math.hypot(px - c[3] * t, py - c[4] * t, pz - c[5] * t) - this.rmax;
  }
  sd(x, y, z) {
    const s = this.s, qx = x - s[0], qy = y - s[1], qz = z - s[2], t = (qx * s[3] + qy * s[4] + qz * s[5]) / this.len, P = this.prof;
    const tc = t < this.t0 ? this.t0 : t > this.t1 ? this.t1 : t;
    let i = 1; while (i < P.length - 1 && tc > P[i][0]) i++;
    const a = P[i - 1], b = P[i], w = b[0] > a[0] ? clamp((tc - a[0]) / (b[0] - a[0]), 0, 1) : 0;
    const rx = a[1] + (b[1] - a[1]) * w, rf = a[2] + (b[2] - a[2]) * w, rb = a[3] + (b[3] - a[3]) * w;
    const X = qx * s[6] + qy * s[7] + qz * s[8], Y = qx * s[9] + qy * s[10] + qz * s[11], ry = Y >= 0 ? rf : rb;
    const rho = Math.hypot(X / rx, Y / ry) || 1e-6, d = Math.hypot(X, Y) * (1 - 1 / rho);
    const over = Math.max(0, (t - this.t1) * this.len, (this.t0 - t) * this.len);
    return over > 0 ? Math.hypot(Math.max(d, 0), over) : d;
  }
  sdf(p) {
    const q = p.clone().sub(this.A), t = q.dot(this.d) / this.len, tc = clamp(t, this.t0, this.t1);
    const [rx, rf, rb] = rowAt(this.prof, tc);
    const x = q.dot(this.e1), y = q.dot(this.e2), ry = y >= 0 ? rf : rb;
    const rho = Math.hypot(x / rx, y / ry) || 1e-6, d = Math.hypot(x, y) * (1 - 1 / rho);
    const over = Math.max(0, (t - this.t1) * this.len, (this.t0 - t) * this.len);
    return over > 0 ? Math.hypot(Math.max(d, 0), over) : d;
  }
  mesh(seg = 20, n = 14) {
    const pts = [], rows = [];
    for (let i = 0; i <= n; i++) { const t = lerp(this.t0, this.t1, i / n); pts.push(this.A.clone().addScaledVector(this.d, t * this.len)); rows.push(rowAt(this.prof, t)); }
    return tubeAlong(pts, (t, i) => [rows[i][0], rows[i][1], rows[i][2]], { up: this.e2, seg });
  }
}
// 몸통: 높이별 초타원 단면 [y, 반폭, 앞, 뒤, 각진 정도]
class Torso {
  constructor(rows, zc, kw, kd) {
    this.rows = rows; this.zc = zc; this.kw = kw; this.kd = kd; this.y0 = rows[0][0]; this.y1 = rows[rows.length - 1][0];
    this.dy = 0.0025; this.T = [];
    for (let y = this.y0; y <= this.y1 + this.dy; y += this.dy) { const r = this.ring(Math.min(y, this.y1)); this.T.push([r.cz, r.hw, r.f, r.b, r.n]); }
    // 행 사이 꺾임을 없앰 (±2 cm 이동 평균, 끝은 그대로)
    const R = 8, src = this.T.map(r => r.slice());
    for (let i = 0; i < src.length; i++) { const a = Math.max(0, i - R), b = Math.min(src.length - 1, i + R), n = Math.min(i - a, b - i);
      for (let c = 1; c < 5; c++) { let sum = 0; for (let j = i - n; j <= i + n; j++) sum += src[j][c]; this.T[i][c] = sum / (2 * n + 1); } }
  }
  sd(x, y, z) {
    const yc = y < this.y0 ? this.y0 : y > this.y1 ? this.y1 : y, fi = (yc - this.y0) / this.dy, i = Math.min(Math.floor(fi), this.T.length - 2), w = fi - i;
    const a = this.T[i], b = this.T[i + 1], cz = a[0] + (b[0] - a[0]) * w, hw = a[1] + (b[1] - a[1]) * w, n = a[4] + (b[4] - a[4]) * w;
    const Y = cz - z, ry = Y >= 0 ? a[2] + (b[2] - a[2]) * w : a[3] + (b[3] - a[3]) * w;
    const rho = Math.pow(Math.abs(x / hw) ** n + Math.abs(Y / ry) ** n, 1 / n) || 1e-6, d = Math.hypot(x, Y) * (1 - 1 / rho), dy = Math.abs(y - yc);
    return dy > 0 ? Math.hypot(Math.max(d, 0), dy) : d;
  }
  ring(y) { const [hw, f, b, n] = rowAt(this.rows, y); return { cz: this.zc(y), hw: hw * this.kw(y), f: f * this.kd(y), b: b * this.kd(y), n }; }
  sdf(p) {
    const y = clamp(p.y, this.y0, this.y1), r = this.ring(y), x = p.x, Y = -(p.z - r.cz), ry = Y >= 0 ? r.f : r.b;
    const rho = Math.pow(Math.abs(x / r.hw) ** r.n + Math.abs(Y / ry) ** r.n, 1 / r.n) || 1e-6, d = Math.hypot(x, Y) * (1 - 1 / rho), dy = Math.abs(p.y - y);
    return dy > 0 ? Math.hypot(Math.max(d, 0), dy) : d;
  }
  mesh(seg = 36) {
    const rings = [];
    for (let y = this.y0; y <= this.y1 + 1e-6; y += 0.0125) rings.push(y);
    const pts = rings.map(y => V(0, y, this.zc(y)));
    const g = tubeAlong(pts, (t, i) => { const r = this.ring(rings[i]); return [r.hw, r.f, r.b, r.n]; }, { up: V(0, 0, -1), seg });
    return g;
  }
}
class Ellip {
  constructor(c, r) { this.c = c.clone(); this.r = r.clone(); this.rmax = Math.max(r.x, r.y, r.z); }
  lb(x, y, z) { return Math.hypot(x - this.c.x, y - this.c.y, z - this.c.z) - this.rmax; }
  sd(x, y, z) {
    const qx = (x - this.c.x) / this.r.x, qy = (y - this.c.y) / this.r.y, qz = (z - this.c.z) / this.r.z, k0 = Math.hypot(qx, qy, qz);
    const k1 = Math.hypot(qx / this.r.x, qy / this.r.y, qz / this.r.z);
    return k1 > 1e-12 ? k0 * (k0 - 1) / k1 : -Math.min(this.r.x, this.r.y, this.r.z);
  }
  sdf(p) { const q = p.clone().sub(this.c), rho = Math.hypot(q.x / this.r.x, q.y / this.r.y, q.z / this.r.z) || 1e-6; return q.length() * (1 - 1 / rho); }
}
// 굽은 관 (점 + 반지름 열)
class Chain {
  constructor(pts, rs) { this.p = pts; this.r = rs; this.rmax = Math.max(...rs); }
  lb(x, y, z) { let m = 1e9; for (const q of this.p) m = Math.min(m, Math.hypot(x - q.x, y - q.y, z - q.z)); return m - this.rmax - 0.06; }
  sd(x, y, z) {
    let best = 1e9;
    for (let i = 0; i < this.p.length - 1; i++) {
      const a = this.p[i], b = this.p[i + 1], bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z;
      const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
      best = Math.min(best, Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(this.r[i], this.r[i + 1], t));
    }
    return best;
  }
  sdf(p) {
    let best = 1e9;
    for (let i = 0; i < this.p.length - 1; i++) {
      const a = this.p[i], ab = this.p[i + 1].clone().sub(a), t = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1);
      best = Math.min(best, p.distanceTo(a.clone().addScaledVector(ab, t)) - lerp(this.r[i], this.r[i + 1], t));
    }
    return best;
  }
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
class Body {
  constructor(f) { this.f = f; }
  sdf(p) { return this.f(p.x, p.y, p.z); }
  grad(p) {
    const h = 0.0015, g = V(), q = p.clone();
    for (const ax of ['x', 'y', 'z']) { q[ax] += h; const a = this.sdf(q); q[ax] -= 2 * h; const b = this.sdf(q); q[ax] += h; g[ax] = (a - b) / (2 * h); }
    return g.lengthSq() > 1e-12 ? g.normalize() : V(0, 1, 0);
  }
  // 몸 표면 위 가장 가까운 점 + 바깥 방향
  snap(p) {
    const q = p.clone();
    for (let i = 0; i < 10; i++) { const d = this.sdf(q); if (Math.abs(d) < 2e-4) break; q.addScaledVector(this.grad(q), -d); }
    return { p: q, n: this.grad(q) };
  }
}

// ───── 근섬유 무늬 텍스처 (세로 줄무늬) ─────
let _fiber = null;
function fiberTexture() {
  if (_fiber) return _fiber;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i++) { const v = 170 + Math.random() * 85; x.fillStyle = `rgb(${v},${v * 0.97},${v * 0.97})`; x.fillRect(i, 0, 1, 128); }
  for (let k = 0; k < 220; k++) { const cx = Math.random() * 128, cy = Math.random() * 128; x.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.2})`; x.fillRect(cx, cy, 1, 6 + Math.random() * 20); }
  _fiber = new THREE.CanvasTexture(cv); _fiber.wrapS = _fiber.wrapT = THREE.RepeatWrapping; _fiber.colorSpace = THREE.SRGBColorSpace; _fiber.anisotropy = 4;
  return _fiber;
}

// ════════════════════════ 뼈대 ════════════════════════
function boneLayer(X) {
  const { D, B, hc } = X, acc = new Acc(); acc.fallback = B('anat_Sacrum');
  const IV = C(0xe4d6b8), IV2 = C(0xd2c09c), CART = C(0xb7cfd6), TOOTH = C(0xf2eee2), DARK = C(0x2a1c14);
  const put = (geo, name, c = IV) => acc.add(geo, () => [[B('anat_' + name), 1]], typeof c === 'function' ? c : () => c);
  const knob = (t) => 0.64 + 0.36 * Math.max(1 - smooth(0, 0.24, t), smooth(0.76, 1, t));
  const mid = (d, k = 0.5) => d.head.clone().lerp(d.tail, k);
  const dirOf = (d) => d.tail.clone().sub(d.head).normalize();

  // ── 척추 ──
  const verts = Object.values(D).filter(d => d.vh !== undefined).sort((a, b) => a.vh - b.vh);
  const rbOf = (n) => n[0] === 'L' ? 0.02 : n[0] === 'T' ? lerp(0.012, 0.0175, (+n.slice(1) - 1) / 11) : (n === 'C1' ? 0.008 : 0.0095);
  for (const d of verts) {
    const n = d.name, dir = dirOf(d), len = d.head.distanceTo(d.tail), rb = rbOf(n);
    const back = V(0, 0, 1).addScaledVector(dir, -dir.z).normalize(), side = V().crossVectors(dir, back).normalize();
    const a0 = d.head.clone().addScaledVector(dir, len * 0.1), a1 = d.head.clone().addScaledVector(dir, len * 0.84), m = a0.clone().lerp(a1, 0.5);
    if (n !== 'C1') put(sweep([a0, a1], (t) => [rb * (1 - 0.06 * Math.sin(Math.PI * t)), rb * 0.82, rb * 0.82], { up: back.clone().negate(), seg: 14 }), n);
    if (n !== 'C1') { const next = verts[verts.indexOf(d) + 1]; if (next && next.name !== 'C1') { const nb = next.head.clone().addScaledVector(dirOf(next), next.head.distanceTo(next.tail) * 0.1);
      put(sweep([a1, nb], [rb * 0.96, rb * 0.8, rb * 0.8], { up: back.clone().negate(), seg: 14 }), n, CART); } }
    const rc = n[0] === 'L' ? 0.0085 : n[0] === 'C' ? 0.0078 : 0.0068, cc = m.clone().addScaledVector(back, rb * 0.82 + rc);
    const ring = new THREE.TorusGeometry(rc, n === 'C1' ? 0.0035 : 0.0028, 6, 16); ring.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir)); ring.translate(cc.x, cc.y, cc.z);
    put(ring, n);
    // 가시돌기 (등뼈는 아래로 비스듬히) · 가로돌기
    const sl = n[0] === 'L' ? 0.022 : n[0] === 'T' ? 0.024 : n === 'C7' ? 0.024 : n === 'C1' ? 0.006 : 0.013, down = n[0] === 'T' ? 0.75 : 0.18;
    const s0 = cc.clone().addScaledVector(back, rc), s1 = s0.clone().addScaledVector(back, sl).addScaledVector(dir, -sl * down);
    put(sweep([s0, s1], (t) => [0.0028, lerp(0.0055, 0.004, t), lerp(0.0055, 0.004, t)], { up: dir, seg: 8 }), n);
    put(blob(s1, V(0.0035, 0.0045, 0.0035)), n);
    const tl = n[0] === 'L' ? 0.03 : n[0] === 'T' ? 0.024 : n === 'C1' ? 0.022 : 0.016;
    for (const k of [-1, 1]) {
      const t0 = cc.clone().addScaledVector(side, k * rc * 0.8), t1 = t0.clone().addScaledVector(side, k * tl).addScaledVector(back, n[0] === 'T' ? 0.01 : 0.002);
      put(sweep([t0, t1], [0.003, 0.0035, 0.0035], { up: dir, seg: 8 }), n); put(blob(t1, V(0.0035, 0.004, 0.0035)), n);
    }
  }
  { const d = D.Sacrum, dir = dirOf(d), back = V(0, 0, 1).addScaledVector(dir, -dir.z).normalize();
    put(sweep([d.head, mid(d).addScaledVector(back, 0.008), d.tail], (t) => [lerp(0.05, 0.017, t), lerp(0.014, 0.008, t), lerp(0.012, 0.006, t), 2.4], { up: back, res: 10, seg: 16 }), 'Sacrum', (v) => IV.clone().lerp(IV2, 0.4 + 0.4 * wav(v, 3)));
    const c = D.Coccyx; put(sweep([c.head, c.tail], (t) => [lerp(0.009, 0.004, t), 0.004, 0.004], { up: back, seg: 8 }), 'Coccyx'); }

  // ── 머리뼈 22 · 아래턱뼈 · 이 32 (headLayers.js) ──
  X.ms.skull = headBone(acc, X);
  { const d = D.Hyoid; put(sweep(d.shape, [0.0024, 0.0024], { res: 10, seg: 6 }), 'Hyoid'); }

  // ── 갈비뼈 · 갈비 연골 · 복장뼈 ──
  for (let k = 1; k <= 12; k++) for (const [s] of SIDES) {
    const d = D[`Rib${k}_${s}`], cz = d.head.z - 0.09, r0 = k <= 2 ? 0.0052 : 0.0064;
    const cart = k <= 7 ? (t) => smooth(0.78, 0.86, t) : () => 0;
    put(sweep(d.shape, (t) => [r0 * (t < 0.1 ? lerp(0.75, 1, t / 0.1) : 1) * (k >= 11 ? lerp(1, 0.5, smooth(0.6, 1, t)) : 1), 0.0026], { res: 26, up: (t, p) => V(p.x, 0, p.z - cz), seg: 8 }),
      d.name, (v, t) => IV.clone().lerp(CART, cart(t)));
    if (k >= 8 && k <= 10) {   // 거짓갈비: 위 갈비 연골에 붙음
      const tgt = resample(D[`Rib7_${s}`].shape, 20)[17 - (k - 8)];
      const e = d.tail, m = e.clone().lerp(tgt, 0.5).add(V(0, -0.006, -0.006));
      put(sweep([e, m, tgt], [0.0042, 0.0026], { res: 10, up: (t, p) => V(p.x, 0, p.z - cz), seg: 8 }), d.name, CART);
    }
  }
  { const d = D.Sternum; put(sweep([d.head, mid(d, 0.25).add(V(0, 0, -0.003)), d.tail], (t) => [t < 0.22 ? lerp(0.027, 0.02, t / 0.22) : t < 0.86 ? lerp(0.017, 0.014, (t - 0.22) / 0.64) : lerp(0.009, 0.003, (t - 0.86) / 0.14), 0.0056, 0.005, 2.3],
      { res: 16, up: V(0, 0, -1), seg: 14 }), 'Sternum', (v, t) => t > 0.88 ? CART : IV); }

  // ── 팔 ──
  for (const [s, S, sx] of SIDES) {
    const n = (b) => `${b}_${s}`;
    { const d = D[n('Clavicle')]; put(sweep(d.shape, (t) => [0.0064 * (1 + 0.45 * Math.max(1 - smooth(0, 0.16, t), smooth(0.84, 1, t))), 0.0052], { res: 18, up: V(0, 1, 0), seg: 10 }), n('Clavicle')); }
    { const d = D[n('Scapula')], [glen, acro, sup, inf] = d.shape, med = V(-sx, 0, 0);
      const g2 = glen.clone().addScaledVector(med, 0.014).add(V(0, -0.012, 0.004));
      const ol = [g2, g2.clone().lerp(sup, 0.5).add(V(0, 0.012, 0)), sup, sup.clone().lerp(inf, 0.35).addScaledVector(med, 0.004), sup.clone().lerp(inf, 0.7).addScaledVector(med, 0.003), inf, inf.clone().lerp(g2, 0.45).addScaledVector(med, -0.012)];
      put(fanPlate(ol, 0.0045, 0.006, V(0, 0, 1), 5, 30), n('Scapula'));
      const r0 = sup.clone().lerp(inf, 0.2), sm = r0.clone().lerp(acro, 0.55).add(V(0, 0.004, 0.006));
      put(sweep([r0, sm, acro], (t) => [lerp(0.0035, 0.008, t), lerp(0.004, 0.009, Math.sin(Math.PI * Math.min(1, t * 1.3))), 0.002], { res: 14, up: V(0, 0, 1), seg: 8 }), n('Scapula'));
      put(blob(acro, V(0.016, 0.006, 0.012), { q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), sx * 0.4) }), n('Scapula'));
      put(blob(glen.clone().addScaledVector(med, 0.002), V(0.006, 0.016, 0.011)), n('Scapula'), CART);
      const co = g2.clone().add(V(0, 0.02, -0.004));
      put(sweep([co, co.clone().add(V(0, 0.008, -0.022)), co.clone().add(V(sx * 0.012, 0.004, -0.036))], [0.0045, 0.004], { res: 8, seg: 8 }), n('Scapula'));
    }
    { const d = D[n('Humerus')], a = d.head, f = d.tail, dA = dirOf(d);
      put(blob(a.clone().addScaledVector(dA, -0.003).add(V(0, 0.003, 0.004)), V(0.022, 0.022, 0.022)), n('Humerus'));
      put(blob(a.clone().addScaledVector(dA, 0.014).add(V(0, 0.014, -0.004)), V(0.011, 0.011, 0.011)), n('Humerus'));
      put(sweep([a.clone().addScaledVector(dA, 0.015), f.clone().addScaledVector(dA, -0.006)], (t) => [pw(t, [[0, 0.017], [0.12, 0.0115], [0.75, 0.0105], [0.92, 0.016], [1, 0.026]]), pw(t, [[0, 0.016], [0.12, 0.011], [0.75, 0.0098], [0.92, 0.011], [1, 0.012]])],
        { res: 16, up: V(0, 0, -1), seg: 12 }), n('Humerus'));
      put(blob(f.clone(), V(0.012, 0.021, 0.012), { q: qY(V(0, 1, 0)) }), n('Humerus'));
    }
    { const d = D[n('Ulna')], dir = dirOf(d);
      put(sweep([d.head, d.tail], (t) => { const r = pw(t, [[0, 0.012], [0.08, 0.0095], [0.22, 0.0068], [0.9, 0.0052], [1, 0.0068]]); return [r, r]; }, { res: 14, up: V(0, 0, -1), seg: 10 }), n('Ulna'));
      put(blob(d.head.clone().addScaledVector(dir, -0.006).add(V(0, 0, 0.006)), V(0.011, 0.012, 0.011)), n('Ulna'));
      put(blob(d.tail.clone().addScaledVector(dir, 0.006), V(0.0055, 0.0055, 0.0055)), n('Ulna'));
    }
    { const d = D[n('Radius')], dir = dirOf(d);
      put(sweep([d.head, d.tail], (t) => [pw(t, [[0, 0.0095], [0.08, 0.0065], [0.7, 0.0062], [1, 0.0085]]), pw(t, [[0, 0.0095], [0.08, 0.0065], [0.6, 0.0065], [1, 0.0125]])], { res: 14, up: V(0, 0, -1), seg: 10 }), n('Radius'));
      const disc = new THREE.CylinderGeometry(0.0105, 0.0105, 0.006, 14); disc.applyQuaternion(qY(dir)); disc.translate(...d.head.toArray()); put(disc, n('Radius'));
    }
    for (const c of ['Scaphoid', 'Lunate', 'Triquetrum', 'Pisiform', 'Trapezium', 'Trapezoid', 'Capitate', 'Hamate']) {
      const d = D[n(c)], r = { Pisiform: 0.0042, Capitate: 0.0072, Hamate: 0.0066, Lunate: 0.006, Scaphoid: 0.0062 }[c] || 0.0058;
      put(blob(mid(d), V(r, r * 0.86, r * 1.05), { q: qY(dirOf(d)), ws: 10, hs: 8 }), n(c));
    }
    const FS = [1.18, 1, 1.04, 0.96, 0.84];
    for (let i = 1; i <= 5; i++) {
      const f = FS[i - 1], list = i === 1 ? [['Metacarpal1', 0.0068], ['HandProx1', 0.0058], ['HandDist1', 0.0048]] : [['Metacarpal' + i, 0.0056], ['HandProx' + i, 0.0052], ['HandMid' + i, 0.0045], ['HandDist' + i, 0.0039]];
      for (const [b, r0] of list) { const d = D[n(b)], tip = b.includes('Dist');
        put(sweep([d.head, d.tail], (t) => { const r = r0 * f * (tip ? lerp(1, 0.72, t) * (t > 0.85 ? 1.08 : 1) : knob(t)); return [r, r * 0.9]; }, { res: 8, up: V(0, 1, 0), seg: 10 }), n(b)); }
    }
  }

  // ── 다리 ──
  for (const [s, S, sx] of SIDES) {
    const n = (b) => `${b}_${s}`, lat = V(sx, 0, 0);
    { const d = D[n('HipBone')], p = d.shape, u = d.tail;
      put(fanPlate([p[0], p[1], p[2], p[3], p[4], p[5], p[6].clone().add(V(0, 0.03, 0))], 0.006, 0.01, lat, 5, 32), n('HipBone'), (v) => IV.clone().lerp(IV2, 0.25 + 0.25 * wav(v, 2.5)));
      put(sweep([p[1], p[2], p[3], p[4], p[5]], [0.0068, 0.006], { res: 24, seg: 8 }), n('HipBone'));
      put(sweep([p[6], p[7], p[8], p[9], p[10], p[11], p[6]], (t) => [Math.abs(t - 0.62) < 0.1 ? 0.011 : 0.0078, 0.0068], { res: 40, seg: 10 }), n('HipBone'));
      put(sweep([p[11], p[0]], [0.011, 0.009], { seg: 10 }), n('HipBone'));
      put(sweep([p[6], p[6].clone().lerp(p[2], 0.5)], [0.013, 0.01], { seg: 10 }), n('HipBone'));
      const ac = new THREE.TorusGeometry(0.025, 0.0055, 8, 22); ac.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(sx, -0.55, -0.35).normalize())); ac.translate(u.x, u.y, u.z); put(ac, n('HipBone'));
      put(blob(p[10], V(0.011, 0.013, 0.012)), n('HipBone'));
      if (s === 'L') put(blob(V(0, p[8].y, p[8].z), V(0.007, 0.019, 0.009)), n('HipBone'), CART);   // 두덩결합
    }
    { const d = D[n('Femur')], u = d.head, k = d.tail, troch = u.clone().add(V(sx * 0.05, -0.04, 0.008));
      put(blob(u, V(0.023, 0.023, 0.023)), n('Femur'));
      put(sweep([u, troch], [0.0125, 0.0135], { up: V(0, 0, -1), seg: 10 }), n('Femur'));
      put(blob(troch.clone().add(V(sx * 0.006, 0.013, 0.006)), V(0.016, 0.019, 0.017)), n('Femur'));
      put(blob(troch.clone().add(V(-sx * 0.03, -0.04, 0.012)), V(0.008, 0.009, 0.008)), n('Femur'));
      put(sweep([troch.clone().add(V(0, -0.005, 0)), troch.clone().lerp(k, 0.5).add(V(0, 0, -0.007)), k.clone().add(V(0, 0.012, 0.004))],
        (t) => [pw(t, [[0, 0.019], [0.14, 0.0145], [0.75, 0.0145], [0.92, 0.026], [1, 0.035]]), pw(t, [[0, 0.016], [0.14, 0.014], [0.75, 0.014], [0.92, 0.02], [1, 0.025]])], { res: 20, up: V(0, 0, -1), seg: 14 }), n('Femur'));
      for (const k2 of [-1, 1]) put(blob(k.clone().add(V(k2 * 0.02, 0.002, 0.006)), V(0.016, 0.021, 0.024)), n('Femur'));
    }
    { const d = D[n('Patella')]; put(blob(mid(d), V(0.021, 0.025, 0.009)), n('Patella')); }
    { const d = D[n('Tibia')];
      put(sweep([d.head, d.tail], (t) => [pw(t, [[0, 0.036], [0.08, 0.029], [0.22, 0.016], [0.85, 0.013], [0.97, 0.019], [1, 0.02]]), pw(t, [[0, 0.028], [0.08, 0.024], [0.22, 0.016], [0.85, 0.012], [1, 0.016]]), undefined, t > 0.2 && t < 0.85 ? 1.7 : 2],
        { res: 22, up: V(0, 0, -1), seg: 14 }), n('Tibia'));
      put(blob(d.head.clone().add(V(0, -0.05, -0.022)), V(0.009, 0.012, 0.007)), n('Tibia'));
      put(blob(d.tail.clone().add(V(-sx * 0.016, -0.012, 0)), V(0.007, 0.012, 0.009)), n('Tibia'));
    }
    { const d = D[n('Fibula')];
      put(sweep([d.head, d.tail], (t) => { const r = pw(t, [[0, 0.0085], [0.08, 0.0052], [0.9, 0.0046], [1, 0.007]]); return [r, r]; }, { res: 14, seg: 8 }), n('Fibula'));
      put(blob(d.tail.clone().add(V(sx * 0.002, -0.012, 0.004)), V(0.007, 0.014, 0.009)), n('Fibula'));
    }
    { const d = D[n('Talus')]; put(blob(mid(d), V(0.016, 0.013, 0.024), { q: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dirOf(d).negate()) }), n('Talus')); }
    { const d = D[n('Calcaneus')];
      put(sweep([d.head, mid(d).add(V(0, 0.008, 0)), d.tail], (t) => [lerp(0.017, 0.012, t), lerp(0.019, 0.012, t)], { res: 10, up: V(0, 1, 0), seg: 12 }), n('Calcaneus'));
      put(blob(d.head.clone().add(V(0, -0.004, 0.004)), V(0.015, 0.017, 0.015)), n('Calcaneus')); }
    for (const [c, r] of [['Navicular', 0.01], ['Cuboid', 0.0105], ['CuneiformMed', 0.0085], ['CuneiformInt', 0.0075], ['CuneiformLat', 0.008]]) { const d = D[n(c)]; put(blob(mid(d), V(r, r * 0.95, r), { ws: 10, hs: 8 }), n(c)); }
    for (let i = 1; i <= 5; i++) {
      const f = i === 1 ? 1.5 : 1;
      put(sweep([D[n('Metatarsal' + i)].head, D[n('Metatarsal' + i)].tail], (t) => { const r = 0.0056 * f * knob(t); return [r, r]; }, { res: 8, up: V(0, 1, 0), seg: 10 }), n('Metatarsal' + i));
      for (const nm of ['Prox', 'Mid', 'Dist']) { const d = D[n(`Foot${nm}${i}`)]; if (!d) continue;
        put(sweep([d.head, d.tail], (t) => { const r = 0.0052 * f * (nm === 'Dist' ? lerp(1, 0.75, t) : knob(t)); return [r, r * 0.9]; }, { res: 6, up: V(0, 1, 0), seg: 8 }), d.name.replace('anat_', '')); }
    }
  }
  return acc;
}
const pw = (t, pts) => rowAt(pts, t)[0];

// ════════════════════════ 장기 ════════════════════════
function organLayer(X) {
  const { D, B, hc, zc, kw, kd, Wsp, colZ, canal, P } = X, acc = new Acc(); acc.fallback = B('anat_Sacrum');
  const head = () => [[B('anat_Occipital'), 1]];
  const put = (geo, c, w = Wsp) => acc.add(geo, w, typeof c === 'function' ? c : () => c);
  const mott = (c1, c2, f = 1, k = 0.5) => (v) => c1.clone().lerp(c2, clamp(0.5 + k * wav(v, f), 0, 1));
  const tube = (pts, r, c, res = 0, w = Wsp, seg = 10) => put(sweep(pts, typeof r === 'number' ? [r, r] : r, { res: res || Math.max(8, pts.length * 6), seg }), c, w);
  const ART = C(0xc4272b), VEIN = C(0x34509c), PUL = C(0x5d4b9a);
  const zF = (y) => zc(y) - 0.085 * kd(y);

  // ── 뇌 · 눈 · 척수 ──
  X.ms.brain = headOrgan(acc, X, { blob, sweep });
  { const head = () => [[B('anat_Occipital'), 1]];
    const cord = Object.values(D).filter(d => d.vh !== undefined && d.vh >= D.L2.vh).sort((a, b) => b.vh - a.vh).map(d => canal(d));
    tube(cord, (t) => [lerp(0.005, 0.0032, smooth(0.8, 1, t)), lerp(0.0045, 0.003, smooth(0.8, 1, t))], C(0xeadbb2), cord.length * 3, Wsp, 8);
    for (const sx of [-1, 1]) {
      const ec = hc.clone().add(V(sx * 0.031, -0.002, -0.077));
      put(eyeGeo([ec.x, ec.y, ec.z], 0.0118), (v) => eyeCol(v, [ec.x, ec.y, ec.z], 0.0118), head);
      tube([ec.clone().add(V(0, 0, 0.011)), hc.clone().add(V(sx * 0.016, -0.001, -0.045)), hc.clone().add(V(0, 0.001, -0.032))], 0.0022, C(0xe8d8b0), 10, head, 6);   // 시신경 → 시신경교차
    }
  }
  // ── 목: 후두 · 기관 · 식도 ──
  const yLar = D.C4.head.y - 0.012;
  put(blob(V(0, yLar, colZ(yLar) - 0.04), V(0.017, 0.02, 0.013)), C(0xe2cfc2));
  put(blob(V(0, yLar + 0.008, colZ(yLar) - 0.051), V(0.007, 0.01, 0.005)), C(0xe2cfc2));
  const yBif = D.T4.head.y;
  const trach = [V(0, yLar - 0.02, colZ(yLar - 0.02) - 0.036), V(0, (yLar + yBif) / 2, colZ((yLar + yBif) / 2) - 0.04), V(0, yBif, colZ(yBif) - 0.045)];
  { const len = trach[0].distanceTo(trach[2]);
    tube(trach, (t) => { const r = 0.0085 * (1 + 0.1 * Math.max(0, Math.sin(t * len / 0.0042 * Math.PI * 2))); return [r, r]; }, C(0xe6cdc4), 120); }
  for (const sx of [-1, 1]) tube([trach[2], V(sx * 0.025, yBif - 0.015, colZ(yBif) - 0.04), V(sx * 0.05, yBif - 0.03, colZ(yBif) - 0.03)], [0.0058, 0.0058], C(0xe6cdc4), 14);
  const cardia = V(-0.03, 1.272, zc(1.27) - 0.02);
  tube([V(0, yLar - 0.018, colZ(yLar) - 0.022), V(0, 1.45, colZ(1.45) - 0.03), V(-0.006, 1.34, colZ(1.34) - 0.032), V(-0.02, 1.29, colZ(1.29) - 0.05), cardia], 0.0066, C(0xc77a70), 40);

  // ── 폐 ──
  const yApex = D.T1.head.y + 0.03, LUNG = C(0xd88f8c), LUNG2 = C(0xa86068);
  for (const sx of [-1, 1]) {
    const cx = sx * 0.062 * kw(1.38), cz = zc(1.38) + 0.02, rz = 0.068 * kd(1.38), cy = 1.36;
    const g = blob(null, null, { ws: 36, hs: 28, fn: (u) => {
      const hl = Math.hypot(u.x, u.z) || 1e-6, hx = u.x / hl, hz = u.z / hl;
      const rr = u.y > 0 ? Math.pow(Math.max(0, 1 - u.y), 0.8) : Math.pow(Math.max(0, 1 - u.y * u.y), 0.3);
      const med = hx * sx < 0;
      let rx = (med ? 0.03 : 0.052) * (sx > 0 ? 1.04 : 1) * kw(1.38);
      if (sx < 0 && med && hz < 0 && u.y < 0.35) rx *= 0.55;            // 왼폐 심장 패임
      const yb = lerp(1.32, 1.255, (hz * rr + 1) / 2);
      const y = u.y >= 0 ? cy + u.y * (yApex - cy) : cy + u.y * (cy - yb);
      return V(cx + hx * rr * rx, y, cz + hz * rr * rz); } });
    put(g, (v) => { const fis = Math.abs((v.y - 1.37) - 0.85 * (cz - v.z)) < 0.0035 || (sx > 0 && v.z < cz && Math.abs(v.y - 1.405) < 0.003);
      return fis ? C(0x6d3a40) : LUNG.clone().lerp(LUNG2, clamp(0.35 + 0.5 * wav(v, 2.2) + 0.2 * wav(v, 6), 0, 1)); });
  }
  // ── 심장 · 큰 혈관 ──
  { const hb = V(0.004, 1.405, zc(1.4) - 0.022), ha = V(-0.062, 1.305, zc(1.3) - 0.062), ax = ha.clone().sub(hb), len = ax.length(); ax.normalize();
    const e1 = perp(ax), e2 = V().crossVectors(ax, e1).normalize(), ctr = hb.clone().lerp(ha, 0.5), HEART = C(0xa3242b), FAT = C(0xe3bd6a);
    const g = blob(null, null, { ws: 30, hs: 24, fn: (u) => { const w = (1 - u.y) / 2, R = 0.047 * lerp(1.05, 0.5, Math.pow(w, 1.3));
      return ctr.clone().addScaledVector(ax, -u.y * len * 0.5).addScaledVector(e1, u.x * R).addScaledVector(e2, u.z * R * 0.82); } });
    put(g, (v) => { const q = v.clone().sub(hb), w = q.dot(ax) / len, sid = q.dot(e1);
      return HEART.clone().lerp(C(0x6e1a20), 0.3 + 0.3 * wav(v, 3)).lerp(FAT, Math.abs(w - 0.24) < 0.03 || (Math.abs(sid + 0.004) < 0.003 && q.dot(e2) < 0) ? 0.85 : 0); });
    put(blob(V(0.026, 1.395, zc(1.4) - 0.018), V(0.022, 0.024, 0.02)), C(0x7a1e28));
    put(blob(V(-0.032, 1.41, zc(1.41) - 0.045), V(0.012, 0.009, 0.01)), C(0x8c2129));
  }
  const top = V(0.006, 1.405, zc(1.4) - 0.03), arch = [top, V(0.008, 1.45, zc(1.45) - 0.035), V(-0.002, 1.476, zc(1.47) - 0.008), V(-0.016, 1.464, colZ(1.46) - 0.032), V(-0.018, 1.41, colZ(1.41) - 0.03),
    V(-0.016, 1.3, colZ(1.3) - 0.031), V(-0.01, 1.18, colZ(1.18) - 0.03), V(-0.004, 1.125, colZ(1.125) - 0.032)];
  tube(arch, (t) => [lerp(0.0125, 0.0085, t), lerp(0.0125, 0.0085, t)], ART, 60);
  const iv = V(0.018, 1.12, colZ(1.12) - 0.03);
  tube([V(0.022, 1.36, zc(1.36) - 0.006), V(0.02, 1.27, colZ(1.27) - 0.036), iv], 0.0105, VEIN, 30);
  tube([V(0.023, 1.4, zc(1.4) - 0.022), V(0.022, 1.472, zc(1.47) - 0.012)], 0.0095, VEIN, 12);
  for (const [s, S, sx] of SIDES) {
    const u = P[S + 'UpLeg'];
    tube([arch[arch.length - 1], V(sx * 0.035, 1.075, colZ(1.075) - 0.035), V(sx * 0.07, 1.02, zc(1.02) - 0.03), V(u.x * 0.95, u.y - 0.035, u.z - 0.045)], 0.0068, ART, 24);
    tube([iv, V(sx * 0.03 + 0.008, 1.075, colZ(1.075) - 0.028), V(sx * 0.068, 1.02, zc(1.02) - 0.022), V(u.x * 0.92, u.y - 0.035, u.z - 0.035)], 0.0075, VEIN, 24);
    tube([V(sx * 0.008, 1.47, zc(1.47) - 0.012), V(sx * 0.022, 1.56, colZ(1.56) - 0.03), V(sx * 0.026, 1.62, colZ(1.62) - 0.028)], 0.0045, ART, 16);
    tube([V(sx * 0.02 + 0.006, 1.47, zc(1.47) - 0.004), V(sx * 0.034, 1.56, colZ(1.56) - 0.022), V(sx * 0.036, 1.62, colZ(1.62) - 0.022)], 0.0055, VEIN, 16);
    tube([V(sx * 0.006, 1.47, zc(1.47) - 0.012), V(sx * 0.06, 1.49, zc(1.49) - 0.0), V(sx * 0.15, 1.47, P[S + 'Arm'].z)], 0.005, ART, 16);
    tube([V(-0.008, 1.415, zc(1.41) - 0.045), V(-0.004, 1.44, zc(1.44) - 0.025), V(sx * 0.05, 1.42, zc(1.42) + 0.012)], 0.0068, PUL, 16);
  }
  // ── 배: 간 · 쓸개 · 위 · 지라 · 이자 · 콩팥 · 창자 · 방광 ──
  { const c = V(0.03, 1.27, zc(1.27) - 0.01), r = V(0.088 * kw(1.27), 0.055, 0.07 * kd(1.27));
    put(blob(null, null, { ws: 36, hs: 24, fn: (u) => { const left = smooth(0.1, -1, u.x);
      let y = u.y * r.y * lerp(1, 0.35, left); if (u.y < 0) y *= 0.55; y += 0.012 * (1 - u.x * u.x) * (u.y > 0 ? 1 : 0) - 0.02 * left;
      return V(c.x + u.x * r.x, c.y + y, c.z + u.z * r.z * lerp(1, 0.65, left)); } }), mott(C(0x7c2e24), C(0x5e2018), 2.5, 0.4));
    put(blob(V(0.045, 1.222, zc(1.22) - 0.052), V(0.01, 0.021, 0.01), { q: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.5) }), C(0x587f3c));
  }
  { const z = (y) => zc(y);
    const path = [cardia, V(-0.058, 1.29, z(1.29) - 0.022), V(-0.083, 1.255, z(1.25) - 0.03), V(-0.078, 1.205, z(1.2) - 0.045), V(-0.048, 1.172, z(1.17) - 0.05), V(-0.008, 1.166, z(1.165) - 0.05),
      V(0.024, 1.18, z(1.18) - 0.042), V(0.04, 1.186, z(1.185) - 0.025), V(0.046, 1.15, z(1.15) - 0.012), V(0.024, 1.128, z(1.13) - 0.008), V(-0.018, 1.14, z(1.14) - 0.01)];
    put(sweep(path, (t) => { const r = pw(t, [[0, 0.016], [0.12, 0.034], [0.35, 0.036], [0.5, 0.027], [0.6, 0.013], [0.62, 0.011], [1, 0.011]]); return [r, r]; }, { res: 70, seg: 16 }),
      (v, t) => (t < 0.61 ? C(0xd88c80) : C(0xe0a090)).lerp(C(0xb86a62), 0.25 + 0.25 * wav(v, 4)));
  }
  put(blob(V(-0.098, 1.255, zc(1.25) + 0.035), V(0.018, 0.04, 0.028), { q: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.35) }), C(0x6a2638));
  tube([V(0.034, 1.168, zc(1.17) + 0.002), V(0, 1.19, colZ(1.19) - 0.046), V(-0.05, 1.205, colZ(1.205) - 0.042), V(-0.085, 1.225, zc(1.22) + 0.026)], (t) => [0.012 * (1 - 0.45 * t), 0.008 * (1 - 0.4 * t)], mott(C(0xe2b47c), C(0xc99558), 6, 0.5), 30);
  for (const [s, , sx] of SIDES) {
    const y = sx < 0 ? 1.218 : 1.202, c = V(sx * 0.058, y, colZ(y) - 0.012);
    put(blob(null, null, { ws: 24, hs: 20, fn: (u) => { const dent = (u.x * sx < 0) ? 0.012 * Math.exp(-((u.y / 0.4) ** 2)) * (-u.x * sx) : 0;
      const p = V(u.x * 0.022 + sx * dent, u.y * 0.048, u.z * 0.017).applyAxisAngle(V(0, 0, 1), sx * 0.18); return p.add(c); } }), mott(C(0x8a3a30), C(0x6e2a24), 3, 0.3));
    put(blob(c.clone().add(V(-sx * 0.006, 0.05, 0.002)), V(0.012, 0.008, 0.007)), C(0xd9a34a));
    tube([c.clone().add(V(-sx * 0.014, -0.01, -0.004)), V(sx * 0.04, 1.1, colZ(1.1) - 0.032), V(sx * 0.045, 1.02, zc(1.02)), V(sx * 0.015, 0.996, zc(0.996) - 0.03)], 0.0022, C(0xe6c69c), 30, Wsp, 6);
  }
  put(blob(V(0, 0.995, zc(0.99) - 0.048), V(0.03, 0.026, 0.026)), C(0xd9a07e));
  // 작은창자: 앞뒤 두 겹으로 구불구불
  { const pts = [V(-0.018, 1.14, zc(1.14) - 0.01)], R = 0.0118, rows = 6, x0 = -0.062 * kw(1.08), x1 = 0.062 * kw(1.08);
    for (const [L, zo] of [[0, -0.062], [1, -0.03]]) for (let r = 0; r < rows; r++) {
      const rr = L ? rows - 1 - r : r, y = 1.148 - rr * 0.0255, dir = (r + L) % 2 ? -1 : 1, xa = dir > 0 ? x0 : x1, xb = dir > 0 ? x1 : x0;
      for (let i = 0; i <= 18; i++) { const x = lerp(xa, xb, i / 18); pts.push(V(x, y + 0.0035 * Math.sin(x * 95 + rr * 1.7), zc(y) + zo + 0.01 * Math.sin(x * 70 + rr * 2.3 + L))); }
      const last = r === rows - 1; if (last) continue;
      const ny = 1.148 - (L ? rows - 2 - r : r + 1) * 0.0255, sgn = Math.sign(xb);
      for (let k = 1; k < 6; k++) { const a = k / 6 * Math.PI; pts.push(V(xb + sgn * 0.0125 * Math.sin(a), lerp(y, ny, (1 - Math.cos(a)) / 2), zc(y) + zo)); }
    }
    pts.push(V(0.072, 1.035, zc(1.035) - 0.03));
    put(sweep(pts, [R, R], { res: 520, seg: 10 }), mott(C(0xe39c8a), C(0xc8786c), 5, 0.35));
  }
  { const z = (y) => zc(y), path = [V(0.075, 1.03, z(1.03) - 0.035), V(0.086, 1.09, z(1.09) - 0.03), V(0.086, 1.16, z(1.16) - 0.026), V(0.074, 1.186, z(1.186) - 0.046), V(0.035, 1.172, z(1.172) - 0.06),
      V(0, 1.164, z(1.164) - 0.062), V(-0.04, 1.174, z(1.174) - 0.058), V(-0.08, 1.2, z(1.2) - 0.032), V(-0.091, 1.15, z(1.15) - 0.016), V(-0.091, 1.07, z(1.07) - 0.02), V(-0.08, 1.02, z(1.02) - 0.035),
      V(-0.05, 1.0, z(1.0) - 0.055), V(-0.02, 1.012, z(1.012) - 0.05), V(-0.005, 0.99, z(0.99) - 0.005), V(0, 0.965, colZ(0.98) - 0.016)];
    const g = sweep(path, (t, i, p) => { const r = (t > 0.9 ? lerp(0.019, 0.014, (t - 0.9) / 0.1) : 0.019) * (1 + 0.14 * Math.pow(Math.abs(Math.sin(t * 1.25 / 0.028 * Math.PI)), 0.6)); return [r, r]; }, { res: 200, seg: 14 });
    put(g, (v, t) => C(0xd88d6e).lerp(C(0xb06a52), 0.3 + 0.3 * wav(v, 4)));
    tube([V(0.07, 1.022, z(1.02) - 0.03), V(0.062, 1.0, z(1.0) - 0.03), V(0.05, 0.995, z(1.0) - 0.02)], 0.0035, C(0xd88d6e), 10);
  }
  return acc;
}

// ════════════════════════ 근육 ════════════════════════
function muscleLayer(X) {
  const { D, B, P, K, hc, zc, kw, kd, Wsp, colZ } = X, acc = new Acc(); acc.fallback = B('anat_Sacrum');
  const RED = C(0xa8382e), DEEP = C(0x86302a), TEN = C(0xe6dac8), FAS = C(0xd8c6b2), CARTI = C(0xd9b8a8);
  const mixW = (...parts) => (v, t, u) => { const out = []; for (const [k, f] of parts) { const w = typeof k === 'function' ? k(v, t, u) : k; if (w > 1e-4) for (const [b, x] of f(v, t, u)) out.push([b, x * w]); } return out; };
  const ka = K.arm, kf = lerp(1, K.arm, 0.7), kl = K.leg, kc = lerp(1, K.leg, 0.6);

  // ── 바탕 몸 (깊은 근육): 몸통 · 골반 · 엉덩이 · 팔다리를 한 거리장으로 이어 붙여 한 장의 메시로 (겹침·이음매 없음) ──
  //   몸통은 허리 아래에서 둥글게 끝나고, 넙다리는 엉덩관절에서 시작, 엉덩이 살은 따로 → 샅 · 볼기 주름이 생김
  //   역삼각 체형: 골반 · 허리는 좁게, 넓은등근 · 가슴 · 어깨 쪽은 넓게
  const TB = [[0.87, 0.022, 0.03, 0.035, 2.0], [0.9, 0.058, 0.053, 0.062, 2.0], [0.93, 0.1, 0.072, 0.083, 2.1], [0.965, 0.136, 0.084, 0.096, 2.3], [1.01, 0.144, 0.088, 0.1, 2.4],
    [1.06, 0.144, 0.088, 0.099, 2.35], [1.13, 0.139, 0.087, 0.1, 2.25], [1.2, 0.134, 0.09, 0.103, 2.2], [1.28, 0.163, 0.101, 0.113, 2.3],
    [1.37, 0.178, 0.112, 0.122, 2.4], [1.45, 0.178, 0.11, 0.115, 2.4], [1.505, 0.15, 0.093, 0.09, 2.3], [1.545, 0.062, 0.056, 0.058, 2]];
  const torso = new Torso(TB, zc, kw, kd);
  const neck = new Tube(V(0, 1.515, zc(1.515) + 0.008), hc.clone().add(V(0, -0.03, 0.015)), [[0, 0.056 * K.neck, 0.05 * K.neck, 0.06 * K.neck], [0.5, 0.047 * K.neck, 0.045 * K.neck, 0.053 * K.neck], [1, 0.046 * K.neck, 0.044 * K.neck, 0.053 * K.neck]]);
  const headE = new Ellip(hc.clone().add(V(0, 0.008, 0.004)), V(0.08, 0.104, 0.096)), jawE = new Ellip(hc.clone().add(V(0, -0.055, -0.018)), V(0.064, 0.05, 0.072));
  const S = {};
  for (const [s, Sd, sx] of SIDES) {
    const a = P[Sd + 'Arm'], f = P[Sd + 'ForeArm'], h = P[Sd + 'Hand'], dA = f.clone().sub(a).normalize(), dH = h.clone().sub(f).normalize();
    const u = P[Sd + 'UpLeg'], k = P[Sd + 'Leg'], ft = P[Sd + 'Foot'];
    const sc = (rows, m) => rows.map(([t, ...r]) => [t, ...r.map(x => x * m)]);
    const o = S[s] = { sx, a, f, h, dA, dH, u, k, ft, Sd,
      yoke: new Tube(V(a.x - sx * 0.1, a.y - 0.018, a.z), a.clone().addScaledVector(dA, 0.11), sc([[0, 0.056, 0.08, 0.076], [0.3, 0.058, 0.076, 0.072],   // 목 옆 어깨를 낮춰 목이 드러나게
        [0.5, 0.058, 0.062, 0.06], [0.72, 0.054, 0.054, 0.054], [1, 0.05, 0.052, 0.052]], ka)),
      ua: new Tube(a.clone().addScaledVector(dA, -0.02), f.clone().addScaledVector(dA, 0.02), sc([[0, 0.05, 0.05, 0.05], [0.2, 0.05, 0.048, 0.05], [0.5, 0.044, 0.042, 0.044], [0.85, 0.038, 0.036, 0.038], [1, 0.036, 0.034, 0.036]], ka)),
      fa: new Tube(f.clone().addScaledVector(dH, -0.03), h.clone().addScaledVector(dH, 0.005), sc([[0, 0.038, 0.04, 0.04], [0.25, 0.036, 0.041, 0.04], [0.6, 0.028, 0.035, 0.034], [0.92, 0.02, 0.033, 0.032], [1, 0.019, 0.032, 0.031]], kf)),
      th: new Tube(u, k, sc([[-0.1, 0.034, 0.056, 0.056], [0.02, 0.054, 0.07, 0.07], [0.12, 0.066, 0.075, 0.073], [0.25, 0.07, 0.076, 0.073], [0.55, 0.062, 0.067, 0.062], [0.88, 0.05, 0.054, 0.05], [1.03, 0.047, 0.053, 0.049]], kl)),   // 허벅지는 가늘게
      sh: new Tube(k, ft.clone().add(V(0, -0.025, 0.004)), sc([[-0.04, 0.05, 0.052, 0.05], [0.18, 0.05, 0.046, 0.062], [0.45, 0.044, 0.04, 0.054], [0.78, 0.031, 0.032, 0.034], [1, 0.034, 0.03, 0.03]], kc)),
      glute: new Ellip(V(sx * 0.062 * K.waist, 0.945, zc(0.945) + 0.05 * kl), V(0.066, 0.078, 0.06).multiplyScalar(kl)),
    };
    const ys = [0.98, 1.08, 1.2, 1.32, 1.44], back = (y) => zc(y) + rowAt(TB, y)[2] * kd(y);
    o.erector = new Chain(ys.map(y => V(sx * 0.03, y, back(y) - 0.014)), [0.022, 0.022, 0.019, 0.016, 0.013]);
  }

  // ── 가중치 (조종: 해부학 뼈 이름) ──
  const projT = (A, Bp, p) => { const d = Bp.clone().sub(A); return p.clone().sub(A).dot(d) / d.lengthSq(); };
  const Wj = (o) => {
    const s = o === S.L ? 'L' : 'R', an = (b) => B(`anat_${b}_${s}`);
    const scap = () => [[an('Scapula'), 0.6], [an('Clavicle'), 0.4]];
    const ulnaRad = (p) => { const t = smooth(0.05, 0.95, projT(o.f, o.h, p)); return [[an('Ulna'), 1 - t], [an('Radius'), t]]; };
    return {
      scap, hum: () => [[an('Humerus'), 1]],
      ua: (p) => { const t = projT(o.a, o.f, p), ws = 1 - smooth(-0.12, 0.06, t), we = smooth(0.9, 1.06, t);
        const out = [[an('Humerus'), Math.max(0, 1 - ws - we)]]; for (const e of scap()) out.push([e[0], e[1] * ws]); for (const e of ulnaRad(p)) out.push([e[0], e[1] * we]); return out; },
      fa: (p) => { const t = projT(o.f, o.h, p), we = 1 - smooth(-0.08, 0.06, t), ww = smooth(0.93, 1.04, t), r = Math.max(0, 1 - we - ww);
        return [[an('Humerus'), we], [an('Capitate'), ww], ...ulnaRad(p).map(([b, x]) => [b, x * r])]; },
      th: (p) => { const t = projT(o.u, o.k, p), wh = 1 - smooth(-0.14, 0.1, t), wk = smooth(0.9, 1.05, t);
        return [[B('anat_Sacrum'), wh], [an('Femur'), Math.max(0, 1 - wh - wk)], [an('Tibia'), wk]]; },
      sh: (p) => { const t = projT(o.k, o.ft, p), wk = 1 - smooth(-0.1, 0.06, t), wa = smooth(0.92, 1.05, t);
        return [[an('Femur'), wk], [an('Tibia'), Math.max(0, 1 - wk - wa)], [an('Talus'), wa]]; },
    };
  };
  for (const s of ['L', 'R']) S[s].W = Wj(S[s]);
  const armW = (o) => (p) => projT(o.a, o.f, p) < 0.97 ? o.W.ua(p) : o.W.fa(p);
  const legW = (o) => (p) => projT(o.u, o.k, p) < 0.97 ? o.W.th(p) : o.W.sh(p);
  const mixList = (A, Bf, k) => [...A.map(([b, x]) => [b, x * (1 - k)]), ...Bf.map(([b, x]) => [b, x * k])];

  // 쪽마다 붙는 도형 (부드러운 합집합 반경 k, 가중치 W)
  const SP = {};
  for (const s of ['L', 'R']) {
    const o = S[s];
    const gW = (p) => mixList(Wsp(p), o.W.th(p), 0.35 * smooth(0.97, 0.86, p.y));
    const yW = (p) => { const t = p.clone().sub(o.a).dot(o.dA), ws = 1 - smooth(-0.075, -0.02, t), wa = smooth(-0.015, 0.07, t);
      return [...Wsp(p).map(([b, x]) => [b, x * ws]), ...o.W.scap().map(([b, x]) => [b, x * Math.max(0, 1 - ws - wa)]), ...o.W.hum().map(([b, x]) => [b, x * wa])]; };
    // 엉덩뼈 능선: 바탕 몸이 늘 덮도록 (허리를 좁혀도 뼈가 튀어나오지 않게)
    { const c = D[`HipBone_${s}`].shape; o.crest = new Chain(resample([c[1], c[2], c[3], c[4], c[5]], 12), Array(13).fill(0.0072)); }
    SP[s] = [{ o: o.crest, k: 0.018, W: Wsp }, { o: o.glute, k: 0.04, W: gW }, { o: o.th, k: 0.046, W: o.W.th }, { o: o.sh, k: 0.034, W: o.W.sh },
      { o: o.yoke, k: 0.03, W: yW }, { o: o.ua, k: 0.024, W: o.W.ua }, { o: o.fa, k: 0.03, W: o.W.fa }];
  }
  // 거리장: x 부호로 한쪽 팔다리만 (가운데선에서 좌우가 같으므로 이어짐 · 다리 사이가 메워지지 않음)
  const baseF = (x, y, z) => {
    let d = torso.sd(x, y, z);
    if (neck.lb(x, y, z) < d + 0.02) d = smin(d, neck.sd(x, y, z), 0.02);
    for (const e of SP[x < 0 ? 'L' : 'R']) if (e.o.lb(x, y, z) < d + e.k) d = smin(d, e.o.sd(x, y, z), e.k);
    return d;
  };
  const baseE = (x, y, z) => { let d = baseF(x, y, z); const er = S[x < 0 ? 'L' : 'R'].erector; if (er.lb(x, y, z) < d + 0.014) d = smin(d, er.sd(x, y, z), 0.014); return d; };
  const allF = (x, y, z) => {
    let d = baseE(x, y, z);
    for (const e of [headE, jawE]) if (e.lb(x, y, z) < d + 0.014) d = smin(d, e.sd(x, y, z), 0.014);
    return d;
  };
  const body = new Body(allF);
  const snap = (p) => body.snap(p);
  // 정점 가중치: 가까운 도형들의 가중치를 거리로 부드럽게 섞음 (이음매에서 매끈하게 휨)
  const blendW = (p, tau = 0.011) => {
    const x = p.x, y = p.y, z = p.z, L = [[torso.sd(x, y, z), Wsp], [neck.sd(x, y, z), Wsp]];
    for (const e of SP[x < 0 ? 'L' : 'R']) L.push([e.o.sd(x, y, z), e.W]);
    let m = 1e9; for (const [d] of L) m = Math.min(m, d);
    const out = []; for (const [d, W] of L) { const w = Math.exp(-(d - m) / tau); if (w > 0.03) for (const [b, x_] of W(p)) out.push([b, x_ * w]); }
    return out;
  };
  const samples = [];   // 근육 부피 표본 (피부가 근육을 덮도록): [x, y, z, nx, ny, nz, 두께, 반경]
  X.shape = { baseF, baseE, blendW, S, SP, torso, neck, samples, Wsp };

  // ── 바탕 메시 (한 장) ──
  const deep = (geo, w, tint = null) => acc.add(geo, w, (v) => (tint ? tint(v) : DEEP).clone().lerp(C(0x6a221e), 0.25 + 0.2 * wav(v, 3)));
  const xm = Math.max(Math.abs(S.L.h.x), Math.abs(S.R.h.x)) + 0.025, tb0 = performance.now();
  // 가중치 함수는 감싸서 넘김: acc.add 가 (v, t, u) 로 부르면 t 가 blendW 의 tau 로 들어가 팔이 몸통 뼈에 반쯤 붙던 버그
  deep(sparseNet(baseF, [-xm, 0.085, -0.2], [xm, hc.y - 0.07, 0.21], 0.0055 * LQ.q), (v) => blendW(v), (v) => { const zf = v.z - zc(v.y);
    if (Math.abs(v.x) < 0.006 * kw(v.y) && zf < 0 && v.y > 0.98 && v.y < 1.32) return FAS;               // 백색선
    if (zf > 0 && v.y < 1.16 && v.y > 0.98 && Math.abs(v.x) < lerp(0.02, 0.08, smooth(1.16, 1.06, v.y))) return FAS;  // 허리 근막
    return DEEP; });
  X.ms.base = performance.now() - tb0;
  for (const s of ['L', 'R']) {
    const ec = S[s].erector, ep = resample(ec.p, 24), er = (t) => rowAt(ec.r.map((r, i) => [i / (ec.r.length - 1), r]), t)[0];
    deep(tubeAlong(ep, (t) => [er(t) * 0.9, er(t), er(t)], { up: V(0, 0, 1), seg: 14 }), Wsp, () => RED.clone().lerp(DEEP, 0.3));
  }

  // ── 겉 근육 도구 ──
  let mi = 0;
  const tone = () => { mi++; return RED.clone().multiplyScalar(0.84 + 0.3 * ((mi * 0.618) % 1)); };
  // 띠 근육 (방추형): pts 는 대략의 위치, 몸 표면에 붙임. tendon [시작, 끝] (힘줄 비율)
  const strap = (pts, w, th, wf, { tendon = [0.12, 0.12], res = 26, peak = 0.5, colr = null, flat = false } = {}) => {
    const c0 = colr || tone(), raw = resample(pts, res), sn = raw.map(snap), tA = tendon[0], tB = 1 - tendon[1];
    const prof = (t) => { if (t < tA) return [0.42 + 0.1 * t / Math.max(tA, 1e-3), 0.25]; if (t > tB) return [0.42 + 0.1 * (1 - t) / Math.max(1 - tB, 1e-3), 0.25];
      const x = (t - tA) / (tB - tA), b = x < peak ? Math.sin(x / peak * Math.PI / 2) : Math.cos((x - peak) / (1 - peak) * Math.PI / 2);
      return [0.5 + 0.5 * Math.pow(b, 0.7), 0.3 + 0.7 * Math.pow(b, 0.8)]; };
    const ctr = sn.map((s, i) => s.p.clone().addScaledVector(s.n, th * prof(i / res)[1] * 0.42 + 0.0007));
    sn.forEach((q, i) => { const [wf_, tf] = prof(i / res); samples.push(q.p.x, q.p.y, q.p.z, q.n.x, q.n.y, q.n.z, th * tf + 0.0007, Math.max(w * 0.5 * wf_, 0.008)); });
    const g = tubeAlong(ctr, (t) => { const [wf_, tf] = prof(t); return [w * 0.5 * wf_, th * tf * 0.58, th * tf * 0.42, flat ? 2.4 : 2]; }, { ups: sn.map(s => s.n), seg: 12 });
    acc.add(g, (v, t, u) => wf(v, t, u), (v, t, u) => { const tn = t < tA - 0.02 || t > tB + 0.02 ? 1 : t < tA + 0.03 ? smooth(tA + 0.03, tA - 0.02, t) : t > tB - 0.03 ? smooth(tB - 0.03, tB + 0.02, t) : 0;
      const edge = Math.abs(Math.cos(u * Math.PI * 2)); return c0.clone().multiplyScalar(1 - 0.45 * Math.pow(edge, 5)).lerp(TEN, tn); });
  };
  // 넓은 근육 (판): O(u) 이는 곳 → I(u) 닿는 곳, 몸 표면에 붙임. ten(u, v) → 힘줄/근막이면 1
  const sheet = (O, I, th, wf, { nu = 16, nv = 20, ten = null, bulge = null, colr = null, mid = null, segs = 0 } = {}) => {
    const c0 = colr || tone(), Oc = resample(O, nu), Ic = resample(I, nu), Mc = mid ? resample(mid, nu) : null;
    const pos = [], uv = [], at = [], au = [], idx = [], sp = [];
    const grid = [];
    for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) {
      const v = i / nv, u = j / nu;
      const raw = Mc ? Oc[j].clone().multiplyScalar((1 - v) * (1 - v)).addScaledVector(Mc[j], 2 * v * (1 - v)).addScaledVector(Ic[j], v * v) : Oc[j].clone().lerp(Ic[j], v);
      const s = snap(raw);
      let k = Math.pow(Math.sin(Math.PI * u), 0.55) * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * clamp(v * 0.9 + 0.05, 0, 1)), 0.5));
      if (bulge) k *= bulge(u, v);
      if (segs) k *= 0.75 + 0.25 * Math.abs(Math.sin(v * segs * Math.PI));
      const p = s.p.clone().addScaledVector(s.n, th * k + 0.0008);
      grid.push(p); pos.push(p.x, p.y, p.z); uv.push(u * 3, v * 3); at.push(v); au.push(u); sp.push(s.p, s.n, th * k + 0.0008);
    }
    for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) {
      const id = i * (nu + 1) + j, q = sp[id * 3], n = sp[id * 3 + 1];
      const du = sp[(i * (nu + 1) + Math.min(j + 1, nu)) * 3].distanceTo(sp[(i * (nu + 1) + Math.max(j - 1, 0)) * 3]) / (j > 0 && j < nu ? 2 : 1);
      const dv = sp[(Math.min(i + 1, nv) * (nu + 1) + j) * 3].distanceTo(sp[(Math.max(i - 1, 0) * (nu + 1) + j) * 3]) / (i > 0 && i < nv ? 2 : 1);
      samples.push(q.x, q.y, q.z, n.x, n.y, n.z, sp[id * 3 + 2], clamp(1.7 * Math.max(du, dv), 0.01, 0.035));
    }
    const W = nu + 1;
    const pu = grid[Math.floor(nv / 2) * W + Math.floor(nu / 2) + 1].clone().sub(grid[Math.floor(nv / 2) * W + Math.floor(nu / 2)]);
    const pv = grid[(Math.floor(nv / 2) + 1) * W + Math.floor(nu / 2)].clone().sub(grid[Math.floor(nv / 2) * W + Math.floor(nu / 2)]);
    const nn = snap(grid[Math.floor(nv / 2) * W + Math.floor(nu / 2)]).n, flip = V().crossVectors(pu, pv).dot(nn) < 0;
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * W + j, b = a + W; flip ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(at, 1)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1));
    g.setIndex(idx); g.computeVertexNormals();
    acc.add(g, wf, (v, t, u) => { const tn = ten ? ten(u, t) : 0, edge = Math.max(1 - smooth(0, 0.1, u), smooth(0.9, 1, u));
      return c0.clone().multiplyScalar(1 - 0.45 * edge).lerp(TEN, tn); });
  };
  const FZ = (y, x = 0) => zc(y) - 0.2, BZ = (y) => zc(y) + 0.2;
  const tor = (t0 = 0.55, t1 = 0.9, armF) => (v, t, u) => { const k = smooth(t0, t1, t); return [...Wsp(v).map(([b, x]) => [b, x * (1 - k)]), ...armF(v).map(([b, x]) => [b, x * k])]; };

  for (const [s, Sd, sx] of SIDES) {
    const o = S[s], { a, f, h, dA, u, k, ft } = o, X_ = (x, y, z) => V(sx * x, y, z), an = (b) => `anat_${b}_${s}`;
    const L = (A, Bp, t) => A.clone().lerp(Bp, t);
    // ── 몸통 앞 ──
    sheet([X_(0.034, 1.278, FZ(1.28)), X_(0.014, 1.33, FZ(1.33)), X_(0.014, 1.4, FZ(1.4)), X_(0.016, 1.468, FZ(1.47)), X_(0.06, 1.49, FZ(1.49)), X_(0.11, 1.495, FZ(1.5))],
      [a.clone().addScaledVector(dA, 0.065).add(V(0, -0.024, -0.034)), a.clone().addScaledVector(dA, 0.09).add(V(0, -0.006, -0.04)), a.clone().addScaledVector(dA, 0.105).add(V(0, 0.012, -0.036))],
      0.027, tor(0.55, 0.95, armW(o)), { ten: (uu, v) => smooth(0.88, 0.95, v),
        // 운동한 가슴: 아래 · 안쪽(복장뼈 갈래) 덩어리를 두껍게, 아래 테두리는 또렷하게
        bulge: (uu, v) => (1 - 0.3 * smooth(0.75, 1, v)) * (1 + 0.75 * Math.exp(-(((uu - 0.24) / 0.24) ** 2) - (((v - 0.4) / 0.4) ** 2))) });   // 대흉근
    sheet([X_(0.008, 0.975, FZ(0.975)), X_(0.042, 0.98, FZ(0.98))], [X_(0.012, 1.315, FZ(1.31)), X_(0.078, 1.305, FZ(1.3))], 0.012, Wsp,
      { nu: 8, nv: 32, segs: 0, ten: (uu, v) => (Math.abs(v - 0.47) < 0.012 || Math.abs(v - 0.65) < 0.011 || Math.abs(v - 0.82) < 0.011) ? 1 : 0,
        bulge: (uu, v) => v < 0.47 ? 0.9 : 0.75 + 0.35 * Math.sin(((v - 0.47) / 0.175 % 1) * Math.PI) });                                                         // 복직근
    sheet([X_(0.115, 1.34, FZ(1.34)), X_(0.145, 1.26, zc(1.26) - 0.03), X_(0.158, 1.14, zc(1.14) + 0.0)], [X_(0.06, 1.24, FZ(1.24)), X_(0.075, 1.12, FZ(1.12)), X_(0.1, 1.035, FZ(1.04))],
      0.008, Wsp, { ten: (uu, v) => smooth(0.78, 0.9, v) });                                                                                                        // 외복사근
    for (let i = 0; i < 4; i++) strap([X_(0.125, 1.375 - i * 0.03, zc(1.37) - 0.06), X_(0.16, 1.4 - i * 0.018, zc(1.4) + 0.02), X_(0.13, 1.43 - i * 0.012, zc(1.43) + 0.08)], 0.022, 0.007, Wsp, { tendon: [0.05, 0.35] });  // 앞톱니근
    // ── 등 ──
    { const TO = [V(0, hc.y - 0.045, hc.z + 0.12), V(0, 1.6, BZ(1.6)), V(0, 1.53, BZ(1.53)), V(0, 1.47, BZ(1.47)), V(0, 1.38, BZ(1.38)), V(0, 1.27, BZ(1.27))],
        TI = [X_(0.12, 1.53, zc(1.52) - 0.01), a.clone().add(V(-sx * 0.025, 0.045, 0.01)), X_(0.15, 1.475, BZ(1.47)), X_(0.085, 1.43, BZ(1.43)), X_(0.078, 1.405, BZ(1.4))];
      // 윗등세모근: 뒤통수에서 목 뒤를 따라 먼저 내려온 뒤 어깨로 (목 옆 경계가 턱보다 한참 아래 → 목이 드러남)
      const TM = [X_(0.05, 1.535, hc.z + 0.065), X_(0.075, 1.52, BZ(1.53) - 0.03), X_(0.1, 1.49, BZ(1.5)), X_(0.085, 1.44, BZ(1.45)), X_(0.06, 1.36, BZ(1.36)), X_(0.05, 1.3, BZ(1.3))];
    sheet(TO, TI,
      0.012, (v, t, uu) => { const k2 = smooth(0.7, 1, t) * (1 - smooth(0.3, 0.6, uu)); return [...Wsp(v).map(([b, x]) => [b, x * (1 - k2)]), ...o.W.scap().map(([b, x]) => [b, x * k2])]; },
      { nu: 22, nv: 18, mid: TM, ten: (uu, v) => (v < 0.12 && uu > 0.15 && uu < 0.55) || (v < 0.08 && uu > 0.75) ? 1 : 0 }); }                          // 승모근
    sheet([V(sx * 0.003, 1.42, BZ(1.42)), V(sx * 0.003, 1.27, BZ(1.27)), V(sx * 0.003, 1.12, BZ(1.12)), X_(0.06, 1.07, BZ(1.07)), X_(0.125, 1.065, zc(1.06) + 0.05)],
      [a.clone().addScaledVector(dA, 0.06).add(V(0, -0.028, 0.02)), a.clone().addScaledVector(dA, 0.075).add(V(0, -0.036, 0.006))],
      0.011, tor(0.6, 0.95, armW(o)), { nu: 20, nv: 20, mid: [X_(0.125, 1.36, BZ(1.36)), X_(0.15, 1.27, BZ(1.27)), X_(0.15, 1.2, zc(1.2) + 0.06), X_(0.15, 1.18, zc(1.18)), X_(0.155, 1.19, zc(1.19) - 0.01)],
        ten: (uu, v) => v < 0.03 + 0.46 * Math.sin(Math.PI * smooth(0.12, 0.98, uu)) * (1 - 0.6 * smooth(0.75, 1, uu)) ? 1 : 0 });                                                                                     // 광배근
    sheet([X_(0.08, 1.42, BZ(1.42)), X_(0.086, 1.36, BZ(1.36)), X_(0.09, 1.31, BZ(1.31))], [a.clone().add(V(0, 0.004, 0.05)), a.clone().addScaledVector(dA, 0.02).add(V(0, -0.018, 0.045))],
      0.011, tor(0.4, 0.9, armW(o)), { nu: 12, nv: 14 });                                                                                                           // 가시아래근
    strap([X_(0.09, 1.31, BZ(1.31)), X_(0.15, 1.36, zc(1.36) + 0.07), a.clone().addScaledVector(dA, 0.07).add(V(0, -0.03, 0.018))], 0.03, 0.013, tor(0.5, 0.9, armW(o)), { tendon: [0.05, 0.15] }); // 큰원근
    // ── 어깨 · 팔 ──
    sheet([X_(0.15, 1.505, zc(1.5) - 0.065), a.clone().add(V(-sx * 0.015, 0.05, -0.02)), a.clone().add(V(-sx * 0.02, 0.05, 0.03)), X_(0.15, 1.49, zc(1.49) + 0.09)],
      [a.clone().addScaledVector(dA, 0.13).add(V(0, 0.01, -0.014)), a.clone().addScaledVector(dA, 0.13).add(V(0, 0.016, 0)), a.clone().addScaledVector(dA, 0.13).add(V(0, 0.01, 0.014))],
      0.02, (v, t) => { const k2 = smooth(0.12, 0.6, t); return [...o.W.scap().map(([b, x]) => [b, x * (1 - k2)]), ...o.W.ua(v).map(([b, x]) => [b, x * k2])]; },
      { nu: 18, nv: 16, ten: (uu, v) => smooth(0.9, 0.98, v), mid: [X_(0.19, 1.55, zc(1.5) - 0.08), a.clone().add(V(sx * 0.02, 0.08, -0.03)), a.clone().add(V(sx * 0.02, 0.08, 0.04)), X_(0.19, 1.53, zc(1.5) + 0.1)] });  // 삼각근
    strap([a.clone().addScaledVector(dA, 0.03).add(V(0, -0.004, -0.06)), L(a, f, 0.55).add(V(0, -0.004, -0.07)), f.clone().addScaledVector(dA, 0.02).add(V(0, 0, -0.05))], 0.036, 0.024, armW(o), { tendon: [0.18, 0.14], peak: 0.6 }); // 상완이두근
    strap([L(a, f, 0.48).add(V(0, 0.03, -0.035)), f.clone().addScaledVector(dA, 0.015).add(V(0, 0.016, -0.04))], 0.026, 0.012, armW(o), { tendon: [0.05, 0.15] });  // 위팔근
    strap([a.clone().addScaledVector(dA, 0.02).add(V(0, -0.026, 0.06)), L(a, f, 0.55).add(V(0, -0.016, 0.07)), f.clone().add(V(0, -0.004, 0.06))], 0.032, 0.021, armW(o), { tendon: [0.08, 0.3] });  // 상완삼두근 긴갈래
    strap([a.clone().addScaledVector(dA, 0.06).add(V(0, 0.028, 0.05)), L(a, f, 0.6).add(V(0, 0.02, 0.065)), f.clone().add(V(0, 0.006, 0.06))], 0.03, 0.019, armW(o), { tendon: [0.05, 0.32] });   // 상완삼두근 가쪽갈래
    const fw = o.W.fa;
    strap([L(a, f, 0.72).add(V(0, 0.026, -0.03)), f.clone().addScaledVector(dA, 0.04).add(V(0, 0.018, -0.05)), L(f, h, 0.6).add(V(0, 0.004, -0.045)), h.clone().add(V(0, 0, -0.03))], 0.028, 0.016, (v) => projT(a, f, v) < 0.98 ? o.W.ua(v) : fw(v), { tendon: [0.04, 0.38], peak: 0.35 }); // 위팔노근
    for (const [y0, z0, w0, tl] of [[0.032, -0.018, 0.022, 0.45], [0.038, 0.002, 0.024, 0.42], [0.03, 0.024, 0.02, 0.4], [-0.032, -0.014, 0.022, 0.42], [-0.038, 0.004, 0.016, 0.5], [-0.028, 0.026, 0.022, 0.38]])
      strap([f.clone().addScaledVector(dA, -0.01).add(V(0, y0, z0)), L(f, h, 0.45).add(V(0, y0 * 0.95, z0)), h.clone().add(V(0, y0 * 0.6, z0 * 0.8))], w0, 0.012, fw, { tendon: [0.04, tl], peak: 0.3 });  // 전완 굽힘근·폄근
    // ── 엉덩이 · 다리 ──
    const thW = o.W.th, shW = o.W.sh, lw = legW(o);
    sheet([X_(0.065, 1.13, zc(1.13) + 0.09), X_(0.026, 1.05, BZ(1.05)), X_(0.022, 0.96, BZ(0.96))], [X_(0.145, 1.0, zc(1.0) + 0.03), X_(0.13, 0.86, zc(0.86) + 0.04)],
      0.028, (v, t) => { const k2 = smooth(0.3, 0.9, t); return [...Wsp(v).map(([b, x]) => [b, x * (1 - k2)]), ...thW(v).map(([b, x]) => [b, x * k2])]; },
      { nu: 18, nv: 18, mid: [X_(0.13, 1.12, zc(1.1) + 0.14), X_(0.1, 1.0, BZ(1.0)), X_(0.09, 0.9, BZ(0.9))], ten: (uu, v) => smooth(0.9, 0.97, v) });            // 대둔근
    sheet([X_(0.07, 1.12, zc(1.11) + 0.07), X_(0.128, 1.1, zc(1.1) + 0.0), X_(0.122, 1.07, zc(1.07) - 0.055)], [X_(0.145, 0.99, zc(0.99) + 0.02), X_(0.145, 0.99, zc(0.99) - 0.01)],
      0.014, (v, t) => { const k2 = smooth(0.3, 0.9, t); return [...Wsp(v).map(([b, x]) => [b, x * (1 - k2)]), ...thW(v).map(([b, x]) => [b, x * k2])]; }, { nu: 12, nv: 12 }); // 중간볼기근
    strap([X_(0.122, 1.07, zc(1.07) - 0.055), X_(0.14, 0.95, zc(0.95) - 0.02), L(u, k, 0.6).add(V(sx * 0.1, 0, 0)), k.clone().add(V(sx * 0.06, -0.01, 0.0))], 0.034, 0.008, lw, { tendon: [0.0, 0.72], peak: 0.4, flat: true }); // 넙다리근막긴장근 + 엉덩정강띠
    strap([X_(0.112, 1.04, FZ(1.04)), L(u, k, 0.45).add(V(0, 0, -0.1)), k.clone().add(V(0, 0.07, -0.08))], 0.05, 0.021, lw, { tendon: [0.1, 0.14], peak: 0.55 });  // 넙다리곧은근
    strap([u.clone().add(V(sx * 0.07, -0.05, -0.02)), L(u, k, 0.5).add(V(sx * 0.085, 0, -0.035)), k.clone().add(V(sx * 0.04, 0.06, -0.05))], 0.062, 0.022, lw, { tendon: [0.04, 0.12] }); // 가쪽넓은근
    strap([L(u, k, 0.42).add(V(-sx * 0.05, 0, -0.04)), L(u, k, 0.82).add(V(-sx * 0.075, 0, -0.03)), k.clone().add(V(-sx * 0.03, 0.05, -0.06))], 0.056, 0.025, lw, { tendon: [0.03, 0.1], peak: 0.7 }); // 안쪽넓은근
    strap([k.clone().add(V(0, 0.04, -0.07)), k.clone().add(V(0, -0.065, -0.06))], 0.024, 0.006, lw, { tendon: [0, 0], colr: TEN.clone(), flat: true }); // 무릎인대
    strap([X_(0.125, 1.07, zc(1.07) - 0.07), L(u, k, 0.3).add(V(0, 0, -0.1)), L(u, k, 0.7).add(V(-sx * 0.075, 0, -0.04)), k.clone().add(V(-sx * 0.058, -0.02, 0.012)), k.clone().add(V(-sx * 0.035, -0.075, -0.03))], 0.025, 0.008, lw, { tendon: [0.04, 0.12], flat: true }); // 봉공근
    sheet([X_(0.015, 0.95, zc(0.95) - 0.06), X_(0.032, 0.9, zc(0.9) - 0.0)], [L(u, k, 0.35).add(V(-sx * 0.07, 0, 0.0)), k.clone().add(V(-sx * 0.055, 0.1, 0.0))], 0.02,
      (v, t) => { const k2 = smooth(0.1, 0.6, t); return [...Wsp(v).map(([b, x]) => [b, x * (1 - k2)]), ...thW(v).map(([b, x]) => [b, x * k2])]; }, { nu: 12, nv: 16 }); // 모음근
    strap([X_(0.022, 0.925, zc(0.92) - 0.03), L(u, k, 0.5).add(V(-sx * 0.095, 0, 0.01)), k.clone().add(V(-sx * 0.052, -0.05, 0.0))], 0.022, 0.009, lw, { tendon: [0.06, 0.22], flat: true }); // 두덩정강근
    strap([X_(0.062, 0.925, BZ(0.92)), L(u, k, 0.5).add(V(sx * 0.05, 0, 0.09)), k.clone().add(V(sx * 0.048, -0.045, 0.03))], 0.046, 0.019, lw, { tendon: [0.06, 0.15], peak: 0.55 }); // 넙다리두갈래근
    strap([X_(0.05, 0.925, BZ(0.92)), L(u, k, 0.5).add(V(-sx * 0.012, 0, 0.095)), k.clone().add(V(-sx * 0.042, -0.055, 0.02))], 0.04, 0.018, lw, { tendon: [0.06, 0.32], peak: 0.45 }); // 반힘줄근
    strap([k.clone().add(V(sx * 0.03, 0.0, 0.045)), k.clone().add(V(-sx * 0.02, -0.055, 0.045))], 0.02, 0.006, shW, { tendon: [0.1, 0.1] });                       // 오금근
    strap([L(k, ft, 0.18).add(V(0, 0, 0.06)), L(k, ft, 0.5).add(V(0, 0, 0.06)), L(k, ft, 0.78).add(V(0, 0, 0.045))], 0.078, 0.016, shW, { tendon: [0.05, 0.25], flat: true }); // 가자미근
    strap([k.clone().add(V(-sx * 0.025, 0.04, 0.05)), L(k, ft, 0.28).add(V(-sx * 0.024, 0, 0.07)), L(k, ft, 0.55).add(V(-sx * 0.008, 0, 0.055))], 0.048, 0.03, shW, { tendon: [0.06, 0.1], peak: 0.4 }); // 비복근 안쪽
    strap([k.clone().add(V(sx * 0.025, 0.04, 0.05)), L(k, ft, 0.25).add(V(sx * 0.026, 0, 0.065)), L(k, ft, 0.5).add(V(sx * 0.008, 0, 0.055))], 0.042, 0.026, shW, { tendon: [0.06, 0.1], peak: 0.4 });  // 비복근 가쪽
    strap([L(k, ft, 0.5).add(V(0, 0, 0.06)), L(k, ft, 0.85).add(V(0, 0, 0.04)), ft.clone().add(V(0, -0.075, 0.06))], 0.024, 0.007, shW, { tendon: [0, 0], colr: TEN.clone(), flat: true }); // 아킬레스힘줄
    strap([k.clone().add(V(sx * 0.02, -0.045, -0.045)), L(k, ft, 0.5).add(V(sx * 0.016, 0, -0.05)), ft.clone().add(V(-sx * 0.004, 0.03, -0.045)), ft.clone().add(V(-sx * 0.025, -0.05, -0.085))], 0.03, 0.014, shW, { tendon: [0.03, 0.4], peak: 0.35 }); // 앞정강근
    strap([k.clone().add(V(sx * 0.04, -0.06, -0.025)), L(k, ft, 0.5).add(V(sx * 0.042, 0, -0.03)), ft.clone().add(V(sx * 0.018, 0.035, -0.045))], 0.022, 0.011, shW, { tendon: [0.03, 0.36] }); // 긴발가락폄근
    strap([k.clone().add(V(sx * 0.05, -0.06, 0.008)), L(k, ft, 0.55).add(V(sx * 0.05, 0, 0.008)), ft.clone().add(V(sx * 0.035, -0.04, 0.025))], 0.024, 0.012, shW, { tendon: [0.03, 0.38] }); // 긴종아리근
    // ── 목 ──
    { const np = (t, lat, fr) => { const r = rowAt(neck.prof, t); return neck.A.clone().addScaledVector(neck.d, t * neck.len).addScaledVector(neck.e1, sx * lat * r[0]).addScaledVector(neck.e2, fr * (fr >= 0 ? r[1] : r[2])); };
      strap([np(1.0, 0.84, -0.75), np(0.62, 0.8, -0.12), np(0.25, 0.5, 0.85), V(sx * 0.016, 1.497, zc(1.495) - 0.11)], 0.021, 0.011,
        (v, t) => { const kh = 1 - smooth(0.05, 0.25, t); return [[B('anat_Occipital'), kh], ...Wsp(v).map(([b, x]) => [b, x * (1 - kh)])]; }, { tendon: [0.06, 0.08], peak: 0.45 });   // 목빗근
      strap([V(sx * 0.008, D.Hyoid.head.y - 0.002, D.Hyoid.head.z - 0.004), np(0.45, 0.17, 1), np(0.0, 0.2, 1)], 0.011, 0.0035, Wsp, { tendon: [0.04, 0.04], flat: true, res: 12 });   // 목뿔아래근
      const nW = (v, t) => { const kh = smooth(0.75, 0.95, t); return [[B('anat_Occipital'), kh], ...Wsp(v).map(([bb, x]) => [bb, x * (1 - kh)])]; };
      strap([np(0.05, 0.08, -1), np(0.5, 0.45, -0.95), np(1.0, 0.8, -0.6)], 0.03, 0.006, nW, { tendon: [0.04, 0.06], flat: true, res: 16 });                         // 머리널판근
    }
    // ── 손 · 발 ──
    hand(o, s); foot(o, s);
  }
  function hand(o, s) {
    const Sd = o.Sd, h = P[Sd + 'Hand'], an = (b) => `anat_${b}_${s}`;
    const F = P[Sd + 'HandMiddle1'].clone().sub(h).normalize(), T0 = P[Sd + 'HandIndex1'].clone().sub(P[Sd + 'HandPinky1']); T0.addScaledVector(F, -T0.dot(F)).normalize();
    const Dd = V().crossVectors(F, T0).normalize(); if (Dd.y < 0) Dd.negate();
    const m1 = P[Sd + 'HandMiddle1'], HAND = C(0xb0544a);
    acc.add(sweep([h.clone().addScaledVector(F, -0.006), h.clone().addScaledVector(F, 0.045), m1.clone().addScaledVector(F, -0.004)], (t) => [lerp(0.031, 0.043, smooth(0, 0.6, t)), lerp(0.012, 0.011, t), lerp(0.015, 0.013, t)], { res: 10, up: Dd, seg: 16 }),
      () => [[B(an('Capitate')), 1]], (v) => HAND.clone().lerp(C(0x8c3a33), 0.3 + 0.2 * wav(v, 5)));
    acc.add(blob(h.clone().addScaledVector(F, 0.025).addScaledVector(T0, 0.022).addScaledVector(Dd, -0.01), V(0.013, 0.02, 0.012), { q: qY(F) }), () => [[B(an('Metacarpal1')), 0.5], [B(an('Capitate')), 0.5]], () => RED.clone());
    const FS = [1.18, 1, 1.04, 0.96, 0.84];
    for (let i = 1; i <= 5; i++) {
      const list = i === 1 ? ['Metacarpal1', 'HandProx1', 'HandDist1'] : ['HandProx' + i, 'HandMid' + i, 'HandDist' + i];
      list.forEach((b, j) => { const d = D[`${b}_${s}`], r = (i === 1 && j === 0 ? 0.0115 : 0.0085) * FS[i - 1] * (1 - 0.08 * j);
        const g = sweep([d.head, d.tail], (t) => [r * (j === 2 ? lerp(1, 0.82, t) : 1), r * 0.9], { up: Dd, seg: 10 });
        acc.add(g, () => [[B(an(b)), 1]], (v) => HAND.clone().lerp(C(0xd8b0a0), j === 2 && v.clone().sub(d.tail).dot(Dd) > 0.002 ? 0.6 : 0)); });
      if (i > 1) { const k0 = P[Sd + 'Hand' + ['', 'Thumb', 'Index', 'Middle', 'Ring', 'Pinky'][i] + '1'];
        acc.add(sweep([h.clone().addScaledVector(Dd, 0.012).addScaledVector(T0, (3 - i) * 0.004), k0.clone().addScaledVector(Dd, 0.009)], [0.0022, 0.0016], { up: Dd, seg: 6 }), () => [[B(an('Capitate')), 1]], () => TEN); }
    }
  }
  function foot(o, s) {
    const { ft, Sd, sx } = o, t = P[Sd + 'ToeBase'], an = (b) => `anat_${b}_${s}`;
    const fw = t.clone().sub(ft).setY(0).normalize();
    const heel = V(ft.x, 0.04, ft.z + 0.058), ball = V(t.x - sx * 0.004, 0.024, t.z + 0.008);
    acc.add(sweep([heel, V(ft.x, 0.07, ft.z + 0.004), ft.clone().lerp(ball, 0.55).setY(0.042), ball], (tt) => [pw(tt, [[0, 0.03], [0.4, 0.034], [1, 0.047]]), pw(tt, [[0, 0.032], [0.3, 0.058], [0.7, 0.03], [1, 0.016]]), pw(tt, [[0, 0.035], [0.3, 0.05], [0.6, 0.028], [1, 0.016]])],
      { res: 16, up: V(0, 1, 0), seg: 18 }), (v) => { const k = smooth(t.z + 0.02, t.z - 0.02, v.z); return [[B(an('Talus')), 1 - k], [B(an('FootProx3')), k]]; }, (v) => DEEP.clone().lerp(C(0x6a221e), 0.3 + 0.2 * wav(v, 4)));
    for (let i = 1; i <= 5; i++) {
      const p0 = D[`FootProx${i}_${s}`].head, de = D[`FootDist${i}_${s}`].tail, r = i === 1 ? 0.011 : 0.0075;
      acc.add(sweep([p0.clone().add(V(0, 0.002, 0.006)), de], (tt) => [r * lerp(1, 0.85, tt), r * 0.85], { up: V(0, 1, 0), seg: 10 }), () => [[B(an(`FootProx${i}`)), 1]], () => C(0xa04a40));
      acc.add(sweep([ft.clone().add(V(-sx * 0.004 + sx * (i - 3) * 0.004, -0.03, -0.045)), D[`Metatarsal${i}_${s}`].tail.clone().add(V(0, 0.012, 0))], [0.0024, 0.0016], { res: 6, up: V(0, 1, 0), seg: 6 }), () => [[B(an('Talus')), 1]], () => TEN);
    }
  }
  // ── 머리 · 얼굴 (headLayers.js) ──
  X.ms.face = headMuscle(acc, X);
  return acc;
}

// 템플릿(loadSoldierTemplate 결과)에 네 겹을 붙임. 반환: { group, bone, organ, muscle, skin }
// 단계마다 화면에 양보하며 만듦 (휴대기기에서 멈춘 것처럼 보이지 않게). 피부는 처음 켤 때 만듦 (ensure('skin'))
const nextFrame = () => new Promise(r => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => setTimeout(r, 0)) : setTimeout(r, 0)));
export async function buildBodyLayers(tpl, { onStep = null, lazy = ['skin'] } = {}) {
  if (tpl.layers) return tpl.layers;
  const c = tpl.layerCtx; if (!c) return null;
  const { anat, B } = c, D = {};
  for (const d of anat.defs) D[d.name] = d;
  const vs = anat.defs.filter(d => d.vh !== undefined).sort((a, b) => a.head.y - b.head.y);
  const colZ = (y) => { if (y <= vs[0].head.y) return vs[0].head.z; for (let i = 1; i < vs.length; i++) if (y <= vs[i].head.y) return lerp(vs[i - 1].head.z, vs[i].head.z, (y - vs[i - 1].head.y) / (vs[i].head.y - vs[i - 1].head.y)); return vs[vs.length - 1].head.z; };
  const rbOf = (n) => n[0] === 'L' ? 0.02 : n[0] === 'T' ? lerp(0.012, 0.0175, (+n.slice(1) - 1) / 11) : 0.0095;
  const canal = (d) => { const dir = d.tail.clone().sub(d.head).normalize(), back = V(0, 0, 1).addScaledVector(dir, -dir.z).normalize();
    return d.head.clone().lerp(d.tail, 0.47).addScaledVector(back, rbOf(d.name) * 0.82 + (d.name[0] === 'L' ? 0.0085 : d.name[0] === 'C' ? 0.0078 : 0.0068)); };
  const X = { ...c, D, colZ, canal, ms: {}, Wsp: (v) => anat.spineW(v.y).map(([n, w]) => [B(n), w]) };
  const mats = {
    bone: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }),
    organ: () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.35 }),
    muscle: () => new THREE.MeshPhysicalMaterial({ vertexColors: true, map: fiberTexture(), roughness: 0.42, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.45, side: THREE.DoubleSide }),
    skin: () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, metalness: 0, sheen: 0.15, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xffc4a8) }),
  };
  const make = { bone: () => boneLayer(X), organ: () => organLayer(X), muscle: () => muscleLayer(X),
    skin: () => { const a = new Acc(); a.fallback = B('anat_Sacrum'); X.coverGeos = [out.muscle, out.bone].filter(Boolean).map(m => m.geometry); X.neckGeo = out.muscle ? out.muscle.geometry : null; X.boneGeo = out.bone ? out.bone.geometry : null; const r = skinLayer(X, a); X.coverGeos = null; X.neckGeo = null; X.boneGeo = null; X.faceGrid = null; out.skinRanges = X.skinRanges; return r; } };
  const group = new THREE.Group(); group.name = 'anatLayers'; c.root.add(group);
  const out = { group, ms: 0, verts: {}, parts: X.ms, bone: null, organ: null, muscle: null, skin: null };
  const pending = {};
  const buildOne = (k) => {
    const t = performance.now(), acc = make[k](), m = new THREE.SkinnedMesh(acc.build(), mats[k]());
    m.name = 'layer_' + k; m.userData.layer = k; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
    group.add(m); m.bind(c.skeleton, c.bindMatrix.clone());
    out[k] = m; out.verts[k] = acc.n; out.ms += performance.now() - t;
  };
  // 아직 안 만든 층을 만듦 (피부는 근육 층의 모양 정보를 씀 → 근육 다음)
  out.ensure = (k) => {
    if (out[k]) return Promise.resolve(out[k]);
    if (!pending[k]) pending[k] = (async () => { if (k === 'skin') { await out.ensure('bone'); await out.ensure('muscle'); } onStep && onStep(k); await nextFrame(); buildOne(k); return out[k]; })();
    return pending[k];
  };
  for (const k of ['bone', 'organ', 'muscle', 'skin']) if (!lazy.includes(k)) await out.ensure(k);
  tpl.layers = out;
  return out;
}
