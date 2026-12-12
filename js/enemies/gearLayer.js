// 장비 (다섯 번째 겹): 피부 위에 입히는 PMC 용병 복장
//   천(복면 · 셔츠 · 바지 · 장갑 · 군화 몸통)은 피부 메시에서 떠올린 껍질: 정해진 두께만큼 밖으로 → 오목한 곳을 메우는 고르기(천이 팽팽히 덮음)
//   → 주름 · 솔기 · 단(테두리 관) · 주머니/보호대(표면을 따라 걸어 만든 쿠션 판). 뼈 가중치는 피부에서 그대로 물려받음
//   조끼 · 밑창 · 끈 · 무전기 등 단단한 것은 따로 만든 도형을 척추 · 머리 뼈 등에 붙임
import * as THREE from 'three';
import { gearMaterial } from './gearTex.js';
import { sparseNet, LQ } from './headLayers.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const hyp3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
function ell(x, y, z, rx, ry, rz) { const k0 = hyp3(x / rx, y / ry, z / rz), k1 = hyp3(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k1 > 1e-12 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz); }
// 선분 a→b (Vector3, 좌표 x,y,z) 까지: [거리, t]
function segT2(x, y, z, a, b) { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z;
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1e-12), 0, 1); return [hyp3(px - bx * t, py - by * t, pz - bz * t), t]; }
const PART = { body: 1, handL: 2, handR: 3, footL: 4, footR: 5, head: 6, ear: 7, eye: 8 };

// ───── 정점 공간 격자 (가까운 점 찾기) ─────
class Hash {
  constructor(pos, n, cell = 0.01) { this.c = cell; this.m = new Map(); this.p = pos;
    for (let i = 0; i < n; i++) { const k = this.key(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(i); } }
  key(x, y, z) { return (Math.floor(x / this.c) + 512) * 1048576 + (Math.floor(y / this.c) + 512) * 1024 + (Math.floor(z / this.c) + 512); }
  near(x, y, z, r = 0.03) {
    const c = this.c, k = Math.ceil(r / c), i0 = Math.floor(x / c), j0 = Math.floor(y / c), l0 = Math.floor(z / c), P = this.p;
    let best = -1, bd = r * r;
    for (let i = i0 - k; i <= i0 + k; i++) for (let j = j0 - k; j <= j0 + k; j++) for (let l = l0 - k; l <= l0 + k; l++) {
      const a = this.m.get((i + 512) * 1048576 + (j + 512) * 1024 + (l + 512)); if (!a) continue;
      for (const q of a) { const dx = P[q * 3] - x, dy = P[q * 3 + 1] - y, dz = P[q * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = q; } }
    }
    return best;
  }
  each(x, y, z, r, f) {
    const c = this.c, k = Math.ceil(r / c), i0 = Math.floor(x / c), j0 = Math.floor(y / c), l0 = Math.floor(z / c);
    for (let i = i0 - k; i <= i0 + k; i++) for (let j = j0 - k; j <= j0 + k; j++) for (let l = l0 - k; l <= l0 + k; l++) {
      const a = this.m.get((i + 512) * 1048576 + (j + 512) * 1024 + (l + 512)); if (a) for (const q of a) f(q);
    }
  }
}

function normalsOf(pos, idx, n) {
  const nr = new Float32Array(n * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) { nr[q] += nx; nr[q + 1] += ny; nr[q + 2] += nz; }
  }
  for (let i = 0; i < n; i++) { const l = Math.hypot(nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]) || 1; nr[i * 3] /= l; nr[i * 3 + 1] /= l; nr[i * 3 + 2] /= l; }
  return nr;
}

export function gearLayer(X, skin, Acc) {
  const t0 = performance.now(), tm = {};
  const G = skin.geometry, SP = G.attributes.position.array, SN = G.attributes.normal.array, SSI = G.attributes.skinIndex.array, SSW = G.attributes.skinWeight.array, SIX = G.index.array;
  const nV = SP.length / 3, R = X.skinRanges, { B, hc, zc, kw } = X, S = X.shape.S, HAND = X.HAND, FOOT = X.FOOT;
  const partOf = new Uint8Array(nV);
  for (const [k, id] of [['body', 1], ['handL', 2], ['handR', 3], ['footL', 4], ['footR', 5], ['head', 6]]) for (let i = R[k][0]; i < R[k][1]; i++) partOf[i] = id;
  if (X.skinEar) { for (let i = X.skinEar[0]; i < X.skinEar[1]; i++) partOf[i] = 7; for (let i = X.skinEar[1]; i < R.head[1]; i++) partOf[i] = 8; }
  const HB = B('anat_Occipital'), Wsp = X.Wsp;
  const items = {};   // 이름 → { 재질 키 → Acc }
  const accOf = (item, mk) => { const it = items[item] || (items[item] = {}); if (!it[mk]) { const a = new Acc(); a.fallback = B('anat_Sacrum'); it[mk] = a; } return it[mk]; };

  // ───── 껍질 ─────
  // parts: 부위 번호들, keep(x,y,z,part): 남길 정점, off(x,y,z,part): 피부에서 띄울 거리, wrap: 고르기 횟수
  // maxOff: 더 떠오르지 않게 (선택), obst: 덮어야 할 점들(귀 등), disp(x,y,z,i,sh): 주름(바깥 방향 변위), col(x,y,z): 색 배율, mat(x,y,z): 삼각형 재질 키
  function shell(o) {
    const keepV = new Int8Array(nV), parts = new Set(o.parts);
    for (let i = 0; i < nV; i++) if (parts.has(partOf[i]) && o.keep(SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2], partOf[i])) keepV[i] = 1;
    const map = new Int32Array(nV).fill(-1), src = [], tri = [];
    for (let t = 0; t < SIX.length; t += 3) {
      const a = SIX[t], b = SIX[t + 1], c = SIX[t + 2];
      if (!keepV[a] || !keepV[b] || !keepV[c]) continue;
      for (const q of [a, b, c]) { if (map[q] < 0) { map[q] = src.length; src.push(q); } tri.push(map[q]); }
    }
    const n = src.length, idx = Uint32Array.from(tri);
    const v0 = new Float32Array(n * 3), n0 = new Float32Array(n * 3), off = new Float32Array(n), mx = new Float32Array(n).fill(1);
    for (let i = 0; i < n; i++) { const s = src[i]; for (let k = 0; k < 3; k++) { v0[i * 3 + k] = SP[s * 3 + k]; n0[i * 3 + k] = SN[s * 3 + k]; }
      off[i] = o.off(v0[i * 3], v0[i * 3 + 1], v0[i * 3 + 2], partOf[s]); if (o.maxOff) mx[i] = o.maxOff(v0[i * 3], v0[i * 3 + 1], v0[i * 3 + 2]); }
    // 덮어야 할 점: 법선 방향으로 그 점보다 바깥에 있게
    if (o.obst) {
      const oh = new Hash(o.obst, o.obst.length / 3, 0.01), rr = o.obstR || 0.012;
      for (let i = 0; i < n; i++) {
        const x = v0[i * 3], y = v0[i * 3 + 1], z = v0[i * 3 + 2], nx = n0[i * 3], ny = n0[i * 3 + 1], nz = n0[i * 3 + 2];
        oh.each(x, y, z, 0.035, (q) => { const dx = o.obst[q * 3] - x, dy = o.obst[q * 3 + 1] - y, dz = o.obst[q * 3 + 2] - z, t = dx * nx + dy * ny + dz * nz;
          if (t <= 0) return; const lat = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - t * t)); if (lat > rr) return;
          off[i] = Math.max(off[i], t + (o.obstM || 0.003) * (1 - lat / rr) + 0.0005); });
      }
    }
    // 이웃 (테두리 정점은 테두리 이웃끼리만 → 단이 매끈)
    const ek = new Map();
    for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3], k = a < b ? a * n + b : b * n + a; ek.set(k, (ek.get(k) || 0) + 1); }
    const isB = new Uint8Array(n), nxt = new Int32Array(n).fill(-1);
    for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3], k = a < b ? a * n + b : b * n + a; if (ek.get(k) === 1) { isB[a] = isB[b] = 1; nxt[a] = b; } }
    const deg = new Int32Array(n + 1);
    const nb = [];   // CSR
    { const lists = Array.from({ length: n }, () => []);
      for (const k of ek.keys()) { const a = Math.floor(k / n), b = k - a * n; if (isB[a] === isB[b] || !isB[a]) lists[a].push(b); if (isB[a] === isB[b] || !isB[b]) lists[b].push(a); }
      for (let i = 0; i < n; i++) { if (isB[i]) { lists[i] = lists[i].filter(q => isB[q] && (nxt[i] === q || nxt[q] === i)); } deg[i + 1] = deg[i] + lists[i].length; for (const q of lists[i]) nb.push(q); } }
    const NB = Int32Array.from(nb);
    let pos = new Float32Array(n * 3), tmp = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) pos[i] = v0[i] + n0[i] * off[Math.floor(i / 3)];
    const lam = o.lam || 0.5, fixB = o.fixB === undefined ? false : o.fixB;
    for (let it = 0; it < (o.wrap || 0); it++) {
      for (let i = 0; i < n; i++) {
        const i3 = i * 3, c = deg[i + 1] - deg[i];
        if (!c || (fixB && isB[i])) { tmp[i3] = pos[i3]; tmp[i3 + 1] = pos[i3 + 1]; tmp[i3 + 2] = pos[i3 + 2]; continue; }
        let ax = 0, ay = 0, az = 0; for (let k = deg[i]; k < deg[i + 1]; k++) { const q = NB[k] * 3; ax += pos[q]; ay += pos[q + 1]; az += pos[q + 2]; }
        let x = pos[i3] + lam * (ax / c - pos[i3]), y = pos[i3 + 1] + lam * (ay / c - pos[i3 + 1]), z = pos[i3 + 2] + lam * (az / c - pos[i3 + 2]);
        const nx = n0[i3], ny = n0[i3 + 1], nz = n0[i3 + 2], d = (x - v0[i3]) * nx + (y - v0[i3 + 1]) * ny + (z - v0[i3 + 2]) * nz;
        if (d < off[i]) { const k = off[i] - d; x += nx * k; y += ny * k; z += nz * k; }
        else if (d > off[i] + mx[i]) { const k = d - off[i] - mx[i]; x -= nx * k; y -= ny * k; z -= nz * k; }
        tmp[i3] = x; tmp[i3 + 1] = y; tmp[i3 + 2] = z;
      }
      const sw = pos; pos = tmp; tmp = sw;
    }
    let nor = normalsOf(pos, idx, n);
    if (o.disp) { for (let i = 0; i < n; i++) { const d = o.disp(v0[i * 3], v0[i * 3 + 1], v0[i * 3 + 2], i); if (d) for (let k = 0; k < 3; k++) pos[i * 3 + k] += nor[i * 3 + k] * d; } nor = normalsOf(pos, idx, n); }
    const si = new Uint16Array(n * 4), swt = new Float32Array(n * 4), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const s = src[i]; for (let k = 0; k < 4; k++) { si[i * 4 + k] = SSI[s * 4 + k]; swt[i * 4 + k] = SSW[s * 4 + k]; }
      let c = o.col ? o.col(v0[i * 3], v0[i * 3 + 1], v0[i * 3 + 2], i) : 1; if (typeof c === 'number') c = [c, c, c]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
    // 테두리 고리
    const loops = [], seen = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (isB[i] && !seen[i] && nxt[i] >= 0) { const L = []; let q = i; while (q >= 0 && !seen[q]) { seen[q] = 1; L.push(q); q = nxt[q]; } if (L.length > 8) loops.push(L); }
    const sh = { n, pos, nor, v0, n0, si, sw: swt, col, idx, loops, off, src };
    sh.hash = new Hash(pos, n, 0.01);
    return sh;
  }
  // 따로 만든 메시(거리장 등)를 껍질과 같은 꼴로: wf(점) → [[뼈, w]], colf(x,y,z) → 색 배율
  function meshShell(geos, wf, colf) {
    const P = [], Nn = [], I = [];
    for (const g of geos) { const b = P.length / 3, pa = g.attributes.position.array, na = g.attributes.normal.array; for (let i = 0; i < pa.length; i++) { P.push(pa[i]); Nn.push(na[i]); } for (const q of g.index.array) I.push(q + b); }
    const n = P.length / 3, pos = Float32Array.from(P), idx = Uint32Array.from(I), nor = normalsOf(pos, idx, n);
    // 거리장 법선과 삼각형 감김이 반대면 뒤집기
    let agree = 0; for (let i = 0; i < n; i += 7) agree += nor[i * 3] * Nn[i * 3] + nor[i * 3 + 1] * Nn[i * 3 + 1] + nor[i * 3 + 2] * Nn[i * 3 + 2];
    if (agree < 0) { for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; } nor.set(normalsOf(pos, idx, n)); }
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), p = V();
    for (let i = 0; i < n; i++) { p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const w = wf(p).filter(e => e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((a, e) => a + e[1], 0) || 1;
      for (let k = 0; k < w.length; k++) { si[i * 4 + k] = w[k][0]; sw[i * 4 + k] = w[k][1] / s; }
      let c = colf ? colf(p.x, p.y, p.z) : 1; if (typeof c === 'number') c = [c, c, c]; col.set(c, i * 3); }
    const ek = new Map(); for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3], k = a < b ? a * n + b : b * n + a; ek.set(k, (ek.get(k) || 0) + 1); }
    const nxt = new Int32Array(n).fill(-1); for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3], k = a < b ? a * n + b : b * n + a; if (ek.get(k) === 1) nxt[a] = b; }
    const loops = [], seen = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (nxt[i] >= 0 && !seen[i]) { const L = []; let q = i; while (q >= 0 && !seen[q]) { seen[q] = 1; L.push(q); q = nxt[q]; } if (L.length > 8) loops.push(L); }
    const sh = { n, pos, nor, v0: pos, n0: nor, si, sw, col, idx, loops, off: new Float32Array(n), src: null };
    sh.hash = new Hash(pos, n, 0.01);
    return sh;
  }
  // 껍질을 재질별로 Acc 에 넣음
  function emit(item, sh, mat = 'main', matOf = null) {
    const groups = {};
    for (let t = 0; t < sh.idx.length; t += 3) {
      let k = mat;
      if (matOf) { const a = sh.idx[t] * 3, b = sh.idx[t + 1] * 3, c = sh.idx[t + 2] * 3; k = matOf((sh.v0[a] + sh.v0[b] + sh.v0[c]) / 3, (sh.v0[a + 1] + sh.v0[b + 1] + sh.v0[c + 1]) / 3, (sh.v0[a + 2] + sh.v0[b + 2] + sh.v0[c + 2]) / 3) || mat; }
      (groups[k] || (groups[k] = [])).push(sh.idx[t], sh.idx[t + 1], sh.idx[t + 2]);
    }
    for (const [k, tri] of Object.entries(groups)) {
      const map = new Map(), P = [], Nn = [], SI = [], SW = [], Cc = [], I = [];
      for (const v of tri) { let j = map.get(v); if (j === undefined) { j = map.size; map.set(v, j);
        P.push(sh.pos[v * 3], sh.pos[v * 3 + 1], sh.pos[v * 3 + 2]); Nn.push(sh.nor[v * 3], sh.nor[v * 3 + 1], sh.nor[v * 3 + 2]);
        for (let q = 0; q < 4; q++) { SI.push(sh.si[v * 4 + q]); SW.push(sh.sw[v * 4 + q]); } Cc.push(sh.col[v * 3], sh.col[v * 3 + 1], sh.col[v * 3 + 2]); }
        I.push(j); }
      accOf(item, k).add(geoOf(P, Nn, SI, SW, Cc, I), null, null);
    }
  }
  const geoOf = (P, Nn, SI, SW, Cc, I) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (Nn) g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); if (!Nn) g.computeVertexNormals();
    return g;
  };
  // 껍질 위 점으로 투영: [점, 법선, 가장 가까운 정점]
  const proj = (sh, p) => {
    let i = sh.hash.near(p.x, p.y, p.z, 0.03); if (i < 0) i = sh.hash.near(p.x, p.y, p.z, 0.08); if (i < 0) i = sh.hash.near(p.x, p.y, p.z, 0.16); if (i < 0) return null;
    const q = V(sh.pos[i * 3], sh.pos[i * 3 + 1], sh.pos[i * 3 + 2]), nn = V(sh.nor[i * 3], sh.nor[i * 3 + 1], sh.nor[i * 3 + 2]);
    return [p.clone().addScaledVector(nn, -p.clone().sub(q).dot(nn)), nn, i];
  };
  // 광선이 껍질에 닿는 점 (p 에서 dir 방향)
  const hit = (sh, p, dir) => { for (let t = 0; t < 0.45; t += 0.003) { const q = p.clone().addScaledVector(dir, t); if (sh.hash.near(q.x, q.y, q.z, 0.005) >= 0) return proj(sh, q); } return proj(sh, p); };
  // 표면을 따라 걸음 (원통형 팔다리를 감싸도록)
  const walk = (sh, p, dir, len, steps) => {
    let cur = proj(sh, p); if (!cur) return [null]; const out = [cur];
    for (let s = 0; s < steps; s++) { const [q, nn] = cur, t = dir.clone().addScaledVector(nn, -dir.dot(nn)).normalize(); const nx = proj(sh, q.clone().addScaledVector(t, len / steps)); if (!nx) break; cur = nx; out.push(cur); }
    return out;
  };
  // 쿠션 판 (주머니 · 덮개 · 보호대 · 벨크로): 중심 c, 가로 U(폭 w), 세로 Vd(높이 h), 두께 th
  //   opt: e(가장자리 둥글기 0~1), dome(가운데 불룩), col(u,v) 색, lift(바닥 띄움), nu/nv
  function pillow(item, mat, sh, c, U, Vd, w, h, th, opt = {}) {
    const nu = opt.nu || 18, nv = opt.nv || 18, e = opt.e === undefined ? 0.12 : opt.e, lift = opt.lift || 0.0006;
    const half = (d, L, k) => walk(sh, c, d, L, k);
    const colU = [...half(Vd.clone().negate(), h / 2, nv / 2).reverse(), ...half(Vd, h / 2, nv / 2).slice(1)];
    if (colU.length < nv + 1 || colU.some(x => !x)) return null;
    const P = [], SI = [], SW = [], Cc = [], I = [];
    for (let j = 0; j <= nv; j++) {
      const row = [...walk(sh, colU[j][0], U.clone().negate(), w / 2, nu / 2).reverse(), ...walk(sh, colU[j][0], U, w / 2, nu / 2).slice(1)];
      for (let i = 0; i <= nu; i++) {
        const [q, nn, vi] = row[Math.min(i, row.length - 1)], u = i / nu * 2 - 1, v = j / nv * 2 - 1;
        const pr = sm(1, 1 - e, Math.abs(u)) * sm(1, 1 - e * w / h, Math.abs(v)), dome = 1 + (opt.dome || 0) * (1 - u * u) * (1 - v * v);
        const hh = lift + th * pr * dome + (opt.hf ? opt.hf(u, v) : 0);
        P.push(q.x + nn.x * hh, q.y + nn.y * hh, q.z + nn.z * hh);
        for (let k = 0; k < 4; k++) { SI.push(sh.si[vi * 4 + k]); SW.push(sh.sw[vi * 4 + k]); }
        let cc = opt.col ? opt.col(u, v) : 1; if (typeof cc === 'number') cc = [cc, cc, cc]; Cc.push(...cc);
      }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = geoOf(P, null, SI, SW, Cc, I);
    // 바깥을 보게
    const nA = g.attributes.normal, mid = Math.floor((nv / 2) * (nu + 1) + nu / 2), cn = colU[Math.floor(nv / 2)][1];
    if (nA.getX(mid) * cn.x + nA.getY(mid) * cn.y + nA.getZ(mid) * cn.z < 0) { const ix = g.index.array; for (let t = 0; t < ix.length; t += 3) { const s = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = s; } g.computeVertexNormals(); }
    accOf(item, mat).add(g, null, null);
    return { colU };
  }
  // 관(테두리 · 끈 · 선): pts 점 목록, r 반지름(수 또는 함수), wOf(i) 가중치 [[뼈, w]], closed
  function tube(item, mat, pts, r, wOf, opt = {}) {
    const n = pts.length, seg = opt.seg || 8, closed = !!opt.closed, flat = opt.flat || 1;
    if (n < 2) return;
    const T = pts.map((p, i) => { const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]; return b.clone().sub(a).normalize(); });
    let nrm = opt.up ? opt.up.clone() : (Math.abs(T[0].y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)); nrm.addScaledVector(T[0], -nrm.dot(T[0])).normalize();
    const P = [], SI = [], SW = [], Cc = [], I = [];
    for (let i = 0; i < n; i++) {
      if (i) { nrm.addScaledVector(T[i], -nrm.dot(T[i])); if (nrm.lengthSq() < 1e-8) nrm = V(0, 1, 0).addScaledVector(T[i], -T[i].y); nrm.normalize(); }
      if (opt.ups) { nrm = opt.ups[i].clone().addScaledVector(T[i], -opt.ups[i].dot(T[i])).normalize(); }
      const bn = V().crossVectors(T[i], nrm), rr = typeof r === 'function' ? r(i / (n - 1)) : r, w = wOf(i);
      const ws = w.slice(0, 4), s = ws.reduce((a, b) => a + b[1], 0) || 1;
      for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a) / flat;
        P.push(pts[i].x + (nrm.x * cx + bn.x * sy) * rr, pts[i].y + (nrm.y * cx + bn.y * sy) * rr, pts[i].z + (nrm.z * cx + bn.z * sy) * rr);
        for (let q = 0; q < 4; q++) { SI.push(ws[q] ? ws[q][0] : 0); SW.push(ws[q] ? ws[q][1] / s : 0); }
        const cc = opt.col ? opt.col(i / (n - 1), k / seg) : 1; Cc.push(cc, cc, cc); }
    }
    const rows = closed ? n : n - 1;
    for (let i = 0; i < rows; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = ((i + 1) % n) * seg + k, a1 = i * seg + (k + 1) % seg, b1 = ((i + 1) % n) * seg + (k + 1) % seg; I.push(a, b, a1, a1, b, b1); }
    accOf(item, mat).add(geoOf(P, null, SI, SW, Cc, I), null, null);
  }
  const wOfV = (sh, vi) => { const o = []; for (let k = 0; k < 4; k++) if (sh.sw[vi * 4 + k] > 0) o.push([sh.si[vi * 4 + k], sh.sw[vi * 4 + k]]); return o; };
  // 단: 테두리 고리를 따라 관 (말린 천 끝)
  const rim = (item, mat, sh, loop, r, push = 0.5, opt = {}) => {
    const step = opt.step || 1, L = loop.filter((_, i) => i % step === 0);
    const pts = L.map(i => V(sh.pos[i * 3] + sh.nor[i * 3] * r * push, sh.pos[i * 3 + 1] + sh.nor[i * 3 + 1] * r * push, sh.pos[i * 3 + 2] + sh.nor[i * 3 + 2] * r * push));
    // 고리 위치를 조금 고르게
    for (let it = 0; it < 3; it++) { const c = pts.map(p => p.clone()); for (let i = 0; i < pts.length; i++) pts[i].copy(c[(i - 1 + c.length) % c.length]).add(c[(i + 1) % c.length]).multiplyScalar(0.25).addScaledVector(c[i], 0.5); }
    tube(item, mat, pts, r, (i) => wOfV(sh, L[i]), { closed: true, seg: opt.seg || 7, flat: opt.flat || 1, ups: L.map(i => V(sh.nor[i * 3], sh.nor[i * 3 + 1], sh.nor[i * 3 + 2])) });
  };
  // 팔다리를 감는 띠 (무릎 끈 · 손목 띠 · 허리띠): 축 위 점 a, 축 방향 d, 폭 w, 두께 th
  function band(item, mat, sh, a, d, w, th, opt = {}) {
    const NB = opt.bins || 56, e1 = (Math.abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).addScaledVector(d, -(Math.abs(d.y) < 0.9 ? d.y : d.x)).normalize(), e2 = V().crossVectors(d, e1);
    const rB = new Float32Array(NB).fill(-1), iB = new Int32Array(NB).fill(-1), sel = opt.sel || (() => true);
    for (let i = 0; i < sh.n; i++) {
      const x = sh.pos[i * 3] - a.x, y = sh.pos[i * 3 + 1] - a.y, z = sh.pos[i * 3 + 2] - a.z, s = x * d.x + y * d.y + z * d.z;
      if (Math.abs(s) > w * 0.6 || !sel(sh.v0[i * 3], sh.v0[i * 3 + 1], sh.v0[i * 3 + 2])) continue;
      const px = x - d.x * s, py = y - d.y * s, pz = z - d.z * s, r = Math.hypot(px, py, pz); if (r > (opt.rmax || 0.2)) continue;
      const ang = Math.atan2(px * e2.x + py * e2.y + pz * e2.z, px * e1.x + py * e1.y + pz * e1.z), b = Math.floor((ang / (Math.PI * 2) + 0.5) * NB) % NB;
      if (r > rB[b]) { rB[b] = r; iB[b] = i; }
    }
    for (let k = 0; k < NB; k++) if (rB[k] < 0) { for (let s = 1; s < NB; s++) { const q = (k + s) % NB; if (rB[q] >= 0) { rB[k] = rB[q]; iB[k] = iB[q]; break; } } }
    if (rB[0] < 0) return null;
    // 반지름 고르기
    const rr = Array.from(rB); for (let it = 0; it < 2; it++) { const c = rr.slice(); for (let k = 0; k < NB; k++) rr[k] = Math.max(rB[k], (c[(k + NB - 1) % NB] + c[k] * 2 + c[(k + 1) % NB]) / 4); }
    const rows = 5, P = [], SI = [], SW = [], Cc = [], I = [];
    for (let k = 0; k < NB; k++) {
      const ang = ((k + 0.5) / NB - 0.5) * Math.PI * 2, dir = e1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(e2, Math.sin(ang)), vi = iB[k];
      for (let j = 0; j <= rows; j++) { const v = j / rows * 2 - 1, prof = sm(1, 0.6, Math.abs(v)), rad = rr[k] + 0.0006 + th * (0.35 + 0.65 * prof);
        const p = a.clone().addScaledVector(d, v * w / 2 + (opt.tilt ? opt.tilt(ang) : 0)).addScaledVector(dir, rad); P.push(p.x, p.y, p.z);
        for (let q = 0; q < 4; q++) { SI.push(sh.si[vi * 4 + q]); SW.push(sh.sw[vi * 4 + q]); } const cc = opt.col ? opt.col(ang, v) : 1; Cc.push(cc, cc, cc); }
    }
    for (let k = 0; k < NB; k++) for (let j = 0; j < rows; j++) { const a0 = k * (rows + 1) + j, b0 = ((k + 1) % NB) * (rows + 1) + j; I.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
    const g = geoOf(P, null, SI, SW, Cc, I);
    accOf(item, mat).add(g, null, null);
    return { rr, iB, e1, e2, NB };
  }

  // ── 공통: 몸 기준점 ──
  const L_ = S.L, R_ = S.R, shoulderX = Math.abs(L_.a.x), elbowX = Math.abs(L_.f.x), wristX = Math.abs(L_.h.x), armY = L_.a.y, armZ = L_.a.z;
  const seam = (d, w = 0.0028, k = 0.68) => 1 - (1 - k) * sm(w, w * 0.35, Math.abs(d));   // 솔기: 거리 d 가 0 근처면 어둡게
  const front = (y, z) => z < zc(y);
  const segD2 = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };

  // ═════ 셔츠 (전투 셔츠: 몸통 · 라글란 소매 · 반쯤 걷은 소매 · 쿼터 지퍼 깃) ═════
  tm.shirt = performance.now();
  const sleeveEnd = elbowX + 0.075, collarTop = (z) => mix(1.548, 1.566, sm(zc(1.55) - 0.05, zc(1.55) + 0.05, z));
  const shirt = shell({ parts: [PART.body],
    keep: (x, y, z) => { const ax = Math.abs(x); if (y < 0.952 || ax > sleeveEnd) return false; if (ax < 0.11 && y > 1.47) return y < collarTop(z); return true; },
    off: (x, y, z) => { const ax = Math.abs(x), arm = sm(shoulderX - 0.02, shoulderX + 0.04, ax);
      let o = mix(0.0042, 0.0075, arm) + 0.004 * sm(sleeveEnd - 0.05, sleeveEnd - 0.03, ax) * (1 + 0.5 * Math.sin((sleeveEnd - ax) / 0.04 * Math.PI));
      if (ax < 0.11 && y > 1.47) o += 0.0035 * sm(1.49, 1.55, y);   // 깃
      o += 0.0035 * sm(1.1, 0.97, y) * (1 - arm);                     // 허리 쪽 여유 (바지에 넣음)
      return o; },
    wrap: 46,
    disp: (x, y, z) => { const ax = Math.abs(x); let d = 0;
      if (ax > shoulderX) { const th = Math.atan2(z - armZ, y - armY), s = ax - shoulderX;   // 팔꿈치 안쪽 주름 · 소매 걷은 주름
        d += 0.0018 * Math.sin(s / 0.022 * Math.PI * 2 + 1.7 * Math.sin(th * 2 + s * 30)) * sm(elbowX - 0.12, elbowX - 0.03, ax) * sm(sleeveEnd - 0.03, sleeveEnd - 0.06, ax);
        d += 0.0012 * Math.sin(th * 5 + s * 40) * sm(shoulderX + 0.02, shoulderX + 0.1, ax); }
      else { const th = Math.atan2(x, z - zc(y));
        d += 0.0016 * Math.sin(th * 11 + y * 30) * sm(1.06, 0.97, y);                         // 허리 넣은 주름
        d += 0.001 * Math.sin(y / 0.035 * Math.PI * 2 + th * 3) * sm(1.3, 1.12, y) * sm(0.97, 1.05, y); }
      return d; },
    col: (x, y, z) => { const ax = Math.abs(x), fz = z - zc(y); let c = 1;
      if (ax < shoulderX + 0.03 && y > 1.36) c *= seam(segD2(ax, y, 0.17, 1.375, 0.072, 1.535));                // 라글란 솔기 (앞뒤)
      if (ax > 0.06 && ax < shoulderX && y < 1.4) c *= seam(fz - 0.012);                                         // 옆 솔기
      if (ax > shoulderX + 0.03) { const th = Math.atan2(z - armZ, y - armY); c *= seam(0.045 * (Math.PI - Math.abs(th))); }   // 소매 아래 솔기
      if (ax < 0.011 && fz < 0 && y > 1.36) c *= 0.6 + 0.12 * Math.abs(Math.sin(y * 900));                       // 지퍼
      c *= seam(y - 0.968, 0.002, 0.75);                                                                          // 아랫단 박음질
      if (ax > shoulderX) c *= seam(ax - (sleeveEnd - 0.045), 0.0025, 0.6) * (ax > sleeveEnd - 0.045 ? 0.9 : 1);  // 걷은 소매 접힌 선
      return c * (0.97 + 0.06 * Math.sin(x * 37 + y * 23) * Math.sin(z * 41)); },
  });
  emit('shirt', shirt, 'ripstop');
  for (const L of shirt.loops) rim('shirt', 'ripstop', shirt, L, 0.0028, 0.5);
  // 소매 주머니 (위팔 바깥 · 덮개 · 벨크로)
  for (const s of [-1, 1]) {
    const c = V(s * (shoulderX + 0.105), armY + 0.04, armZ - 0.022), U = V(s, 0, 0), Vd = V(0, 0.35, -1).normalize();
    pillow('shirt', 'ripstop', shirt, c, U, Vd, 0.085, 0.1, 0.0055, { e: 0.14, dome: 0.3, col: (u, v) => seam(Math.min(1 - Math.abs(u), 1 - Math.abs(v)) - 0.07, 0.03, 0.75) });
    pillow('shirt', 'ripstop', shirt, c.clone().add(V(0, 0.004, -0.032)), U, Vd, 0.09, 0.036, 0.0085, { e: 0.2, nv: 8, col: (u, v) => seam(1 - Math.abs(v) - 0.12, 0.05, 0.8) });
    pillow('shirt', 'velcro', shirt, c.clone().add(V(0, 0.0, 0.012)), U, Vd, 0.07, 0.05, 0.0068, { e: 0.08, nv: 10, nu: 12 });
  }
  // 지퍼 손잡이
  { const p = hit(shirt, V(0, 1.535, zc(1.535) - 0.35), V(0, 0, 1)); if (p) { const [q, nn] = p, w = Wsp(q); tube('shirt', 'metal', [q.clone().addScaledVector(nn, 0.004), q.clone().addScaledVector(nn, 0.006).add(V(0, -0.02, 0))], 0.0028, () => w, { flat: 3, seg: 6 }); } }
  tm.shirt = performance.now() - tm.shirt;

  // ═════ 바지 (카고: 허벅지 주머니 · 무릎 보호대 · 끈 · 허리띠 · 발목 오므림) ═════
  tm.pants = performance.now();
  const waistTop = (z) => mix(1.022, 1.04, sm(zc(1.03) - 0.06, zc(1.03) + 0.08, z));
  const legOf = (x) => S[x < 0 ? 'L' : 'R'];
  const legT = (x, y) => { const o = legOf(x); return clamp((o.u.y - y) / (o.u.y - o.ft.y), 0, 1.2); };
  const pants = shell({ parts: [PART.body],
    keep: (x, y, z) => y > 0.168 && y < waistTop(z) && Math.abs(x) < 0.32,
    off: (x, y, z) => { const o = legOf(x), kd = Math.abs(y - o.k.y);
      let f = mix(0.0068, 0.0105, sm(1.0, 0.85, y));
      f -= 0.002 * sm(0.07, 0.0, kd);                   // 무릎은 조금 붙음
      f += 0.006 * sm(0.42, 0.25, y) + 0.008 * sm(0.26, 0.18, y);   // 정강이 · 발목 위로 부풀림 (군화 위)
      f += 0.002 * sm(0.99, 1.02, y);                   // 허리띠 자리
      return f; },
    wrap: 44,
    disp: (x, y, z) => { const o = legOf(x), th = Math.atan2(z - o.k.z, (x - o.k.x) * Math.sign(x)); let d = 0;
      d += 0.0032 * Math.sin(y / 0.026 * Math.PI * 2 + 2.2 * Math.sin(th * 3 + y * 7)) * sm(0.34, 0.22, y) * sm(0.17, 0.2, y);   // 발목 위 주름
      d += 0.0016 * Math.sin(y / 0.03 * Math.PI * 2 + th * 2) * sm(0.07, 0.0, Math.abs(y - o.k.y + 0.05)) * (z > o.k.z ? 1 : 0.4);    // 오금 주름
      d += 0.0011 * Math.sin(th * 7 + y * 25) * sm(0.9, 0.6, y) * sm(0.45, 0.55, y);
      return d; },
    col: (x, y, z) => { const o = legOf(x), ax = Math.abs(x), fz = z - zc(Math.min(y, 1.0)); let c = 1;
      if (y < o.u.y + 0.02) { const lat = Math.atan2(z - o.k.z, (x - o.k.x) * Math.sign(x));
        c *= seam(Math.sin(lat - 0.08) * 0.05, 0.0024, 0.72);                                             // 바깥 솔기 (옆선)
        c *= seam(Math.sin(lat - Math.PI + 0.1) * 0.05, 0.0024, 0.75); }                                  // 안쪽 솔기
      if (fz < 0 && y > 0.86 && y < 1.0) c *= seam(ax - 0.012 - (1.0 - y) * 0.05, 0.002, 0.7);            // 앞 지퍼 덮개
      if (fz < 0 && y > 0.88) c *= seam(ax - (0.13 - (1.0 - y) * 0.45), 0.0025, 0.7);                     // 앞 주머니 입구
      if (fz > 0.03 && y > 0.94) c *= seam(y - (0.975 + 0.04 * sm(0.0, 0.12, ax)), 0.0025, 0.72);       // 뒤 요크
      c *= seam(y - 0.995, 0.0022, 0.8);
      return c * (0.97 + 0.07 * Math.sin(x * 29 + y * 17) * Math.sin(z * 31 + y * 5)); },
  });
  emit('pants', pants, 'canvas');
  for (const Lp of pants.loops) rim('pants', 'canvas', pants, Lp, Lp.length > 120 && pants.v0[Lp[0] * 3 + 1] < 0.4 ? 0.005 : 0.0032, 0.5);
  for (const s of [-1, 1]) {
    const o = S[s < 0 ? 'L' : 'R'], kz = o.k.z;
    // 허벅지 카고 주머니 (바깥 옆) + 덮개
    const cp = V(o.u.x + s * 0.09, 0.665, o.u.z - 0.008), U = V(0, 0, -1), Vd = V(0, 1, 0);
    pillow('pants', 'canvas', pants, cp, U, Vd, 0.15, 0.17, 0.014, { e: 0.08, dome: 0.35, nu: 20, nv: 22, col: (u, v) => seam(Math.min(1 - Math.abs(u), 1 - Math.abs(v)) - 0.05, 0.025, 0.72) * seam(u * 0.08 - 0.03, 0.002, 0.8) });
    pillow('pants', 'canvas', pants, cp.clone().add(V(0, 0.072, 0)), U, Vd, 0.158, 0.05, 0.019, { e: 0.14, nv: 10, nu: 20, col: (u, v) => seam(1 - Math.abs(v) - 0.12, 0.04, 0.75) * seam(1 - Math.abs(u) - 0.05, 0.02, 0.8) });
    // 종아리 주머니
    const lp = V(o.k.x + s * 0.06, 0.33, o.k.z + 0.0);
    pillow('pants', 'canvas', pants, lp, U, Vd, 0.075, 0.085, 0.008, { e: 0.12, dome: 0.3, nu: 12, nv: 12, col: (u, v) => seam(Math.min(1 - Math.abs(u), 1 - Math.abs(v)) - 0.07, 0.03, 0.75) });
    pillow('pants', 'canvas', pants, lp.clone().add(V(0, 0.036, 0)), U, Vd, 0.08, 0.026, 0.011, { e: 0.2, nv: 6, nu: 12 });
    // 뒤 주머니 덮개
    pillow('pants', 'canvas', pants, hit(pants, V(s * 0.075, 0.955, zc(0.955) + 0.35), V(0, 0, -1))[0], V(s, 0, 0), V(0, 1, 0), 0.12, 0.045, 0.006, { e: 0.15, nv: 8, nu: 16, col: (u, v) => seam(1 - Math.abs(v) - 0.12, 0.04, 0.75) });
    // 무릎 보호대 (폴리머 덮개 + 끈 둘)
    const kp = hit(pants, V(o.k.x, o.k.y + 0.005, kz - 0.35), V(0, 0, 1))[0];
    pillow('pants', 'polymer', pants, kp, V(s, 0, 0), V(0, 1, 0), 0.105, 0.125, 0.015, { e: 0.32, dome: 0.5, nu: 18, nv: 20, col: (u, v) => 1 - 0.25 * sm(0.75, 0.9, Math.max(Math.abs(u), Math.abs(v))) * sm(0.95, 0.9, Math.max(Math.abs(u), Math.abs(v))) });
    const ax = o.u.clone().sub(o.ft).normalize();
    for (const dy of [0.085, -0.08]) band('pants', 'blackWeb', pants, o.k.clone().addScaledVector(ax, dy), ax, 0.022, 0.0026, { sel: (x) => x * s > 0, rmax: 0.12 });
  }
  // 허리띠 + 버클 + 고리
  const belt = band('pants', 'blackWeb', pants, V(0, 1.006, zc(1.006)), V(0, 1, 0), 0.04, 0.0035, { rmax: 0.3, bins: 72 });
  { const p = hit(pants, V(0, 1.006, zc(1.006) - 0.35), V(0, 0, 1)); if (p) { const [q, nn] = p, w = Wsp(q), g = new THREE.BoxGeometry(0.058, 0.046, 0.008);
      g.lookAt(nn); g.translate(q.x + nn.x * 0.009, q.y + nn.y * 0.009, q.z + nn.z * 0.009); accOf('pants', 'metal').add(g, () => w, () => C1);
      const g2 = new THREE.BoxGeometry(0.03, 0.03, 0.006); g2.lookAt(nn); g2.translate(q.x + nn.x * 0.0135, q.y + nn.y * 0.0135, q.z + nn.z * 0.0135); accOf('pants', 'metal').add(g2, () => w, () => C0); } }
  for (const ang of [-2.4, -1.5, -0.55, 0.55, 1.5, 2.4, 3.14]) {
    const dir = V(Math.sin(ang), 0, -Math.cos(ang)), p = hit(pants, V(0, 1.004, zc(1.004)).addScaledVector(dir, 0.35), dir.clone().negate())[0];
    pillow('pants', 'canvas', pants, p, V(dir.z, 0, -dir.x), V(0, 1, 0), 0.016, 0.055, 0.0075, { e: 0.25, nu: 6, nv: 10 });
  }
  tm.pants = performance.now() - tm.pants;

  // ═════ 복면 (머리 전체 · 두 눈 하나로 트인 구멍 · 목까지 내려오는 목토시) ═════
  tm.bala = performance.now();
  const EYEY = hc.y - 0.002;
  const earPts = []; if (X.skinEar) for (let i = X.skinEar[0]; i < X.skinEar[1]; i += 2) earPts.push(SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2]);
  const opening = (x, y, z) => { const lx = x - hc.x, ly = y - EYEY - 0.002, lz = z - hc.z; if (lz > -0.03) return false;
    const yy = ly < 0 ? ly / (0.0215 - 0.004 * sm(0.0, 0.02, Math.abs(lx))) : ly / 0.0225;   // 아래 가장자리는 코 위에서 조금 올라감
    return Math.pow(Math.abs(lx) / 0.057, 4) + Math.pow(Math.abs(yy), 4) < 1; };
  const balaBot = (z) => mix(1.462, 1.488, sm(zc(1.48) - 0.04, zc(1.48) + 0.05, z));
  const bala = shell({ parts: [PART.head, PART.body],
    keep: (x, y, z, p) => { if (p === PART.body) return y > balaBot(z) && Math.abs(x) < 0.12 && y > 1.44; return !opening(x, y, z); },
    off: (x, y, z) => 0.0026 + 0.0012 * sm(hc.y, hc.y + 0.06, y) + 0.016 * sm(hc.y - 0.125, 1.465, y),
    wrap: 130, lam: 0.55, obst: earPts, obstR: 0.016, obstM: 0.004,
    disp: (x, y, z) => { const th = Math.atan2(x - hc.x, z - hc.z); return 0.0028 * Math.sin(y / 0.019 * Math.PI * 2 + 1.5 * Math.sin(th * 3)) * sm(hc.y - 0.12, hc.y - 0.15, y) * sm(1.46, 1.49, y); },
    col: (x, y, z) => { const lx = x - hc.x, lz = z - hc.z; let c = 1;
      if (y > hc.y - 0.02) { c *= seam(lx, 0.0022, 0.7); for (const s of [-1, 1]) c *= seam(lx - s * (0.048 - 0.02 * sm(0.0, -0.09, lz)) , 0.0022, 0.74) ; }   // 머리 위 솔기 셋
      c *= seam(lz - 0.0 > 0 && y < hc.y ? lx : 1, 0.002, 0.75);                                                              // 뒤 가운데
      return c * (0.97 + 0.06 * Math.sin(x * 53 + z * 31) * Math.sin(y * 47)); },
  });
  emit('balaclava', bala, 'knit');
  for (const Lp of bala.loops) rim('balaclava', 'knit', bala, Lp, 0.0026, 0.4);
  tm.bala = performance.now() - tm.bala;

  // ═════ 장갑 (가죽 손바닥 · 신축 원단 손등 · 카본 너클 · 손가락 보호 골 · 손목 벨크로) ═════
  tm.glove = performance.now();
  const cuffX = wristX - 0.062;
  const glove = shell({ parts: [PART.handL, PART.handR, PART.body],
    keep: (x, y, z, p) => p === PART.body ? Math.abs(x) > cuffX && Math.abs(x) < wristX - 0.012 : true,
    off: (x, y, z, p) => { const ax = Math.abs(x); return 0.0011 + 0.0006 * sm(wristX + 0.02, wristX - 0.01, ax) + 0.0022 * sm(wristX - 0.012, wristX - 0.03, ax); },
    wrap: 10, lam: 0.4,
    col: (x, y, z) => { const H = HAND[x < 0 ? 'L' : 'R'], q = V(x, y, z).sub(H.h); return q.dot(H.Dd) < 0 ? 0.9 : 1; },
  });
  emit('gloves', glove, 'gloveLeather', (x, y, z) => { const ax = Math.abs(x); if (ax < wristX - 0.012) return 'gloveNylon';
    const H = HAND[x < 0 ? 'L' : 'R'], q = V(x, y, z).sub(H.h), along = q.dot(H.F), dd = q.dot(H.Dd);
    return dd > 0.004 && along < 0.062 && along > -0.005 ? 'gloveNylon' : 'gloveLeather'; });
  for (const Lp of glove.loops) rim('gloves', 'gloveLeather', glove, Lp, 0.002, 0.4);
  for (const s of ['L', 'R']) {
    const H = HAND[s], sx = s === 'L' ? -1 : 1, kn = V(); for (let i = 1; i < 5; i++) kn.add(H.fingers[i].J[0]); kn.multiplyScalar(0.25);
    pillow('gloves', 'carbon', glove, kn.clone().addScaledVector(H.Dd, 0.02).addScaledVector(H.F, -0.006), H.T0, H.F, 0.072, 0.03, 0.0055, { e: 0.3, dome: 0.6, nu: 16, nv: 8, hf: (u) => 0.0018 * Math.max(0, Math.cos(u * Math.PI * 2 - 0.4)) });
    for (let i = 1; i < 5; i++) { const f = H.fingers[i];
      pillow('gloves', 'gloveLeather', glove, f.J[0].clone().lerp(f.J[1], 0.55).addScaledVector(H.Dd, 0.015), H.T0, f.dir, f.rs[0] * 1.3, 0.022, 0.0024, { e: 0.35, nu: 6, nv: 8, hf: (u, v) => 0.0009 * Math.max(0, Math.cos(v * Math.PI * 3)) });
      pillow('gloves', 'gloveLeather', glove, f.J[1].clone().lerp(f.J[2], 0.5).addScaledVector(H.Dd, 0.013), H.T0, f.dir, f.rs[1] * 1.1, 0.012, 0.0018, { e: 0.4, nu: 6, nv: 6 }); }
    // 손바닥 덧댐
    pillow('gloves', 'gloveLeather', glove, H.h.clone().addScaledVector(H.F, 0.045).addScaledVector(H.Dd, -0.03), H.T0, H.F, 0.06, 0.05, 0.0016, { e: 0.25, nu: 10, nv: 10, col: (u, v) => 0.86 + 0.1 * (Math.abs(Math.sin(u * 20)) * Math.abs(Math.sin(v * 20)) > 0.5 ? 1 : 0) });
    // 손목 띠 (벨크로) + 당김 고리
    const cb = band('gloves', 'velcro', glove, V(sx * (cuffX + 0.022), armY, armZ), V(sx, 0, 0), 0.03, 0.0032, { rmax: 0.07 });
  }
  tm.glove = performance.now() - tm.glove;

  // ═════ 군화 (가죽 아래 · 나일론 목 · 앞코 보강 · 끈 · 고무 밑창 + 돌기) ═════
  tm.boot = performance.now();
  const bootTop = 0.212;
  const footFrame = (x, y, z) => { const Fo = FOOT[x < 0 ? 'L' : 'R'], px = x - Fo.O.x, pz = z - Fo.O.z; return [Fo, px * Fo.fw.x + pz * Fo.fw.z, px * Fo.lat.x + pz * Fo.lat.z]; };
  const bootW = (p) => { const [Fo, a] = footFrame(p.x, p.y, p.z), kf = sm(Fo.aT - 0.03, Fo.aT + 0.01, a), wl = sm(0.08, 0.13, p.y);
    return [[Fo.talus, (1 - kf) * (1 - wl)], [Fo.fore, kf * (1 - wl)], ...Fo.o.W.sh(p).map(([b, x]) => [b, x * wl])]; };
  // 군화 몸통은 피부를 띄운 껍질이 아니라 발마다 새로 만든 거리장(뒤꿈치 · 발등 · 앞코 상자 · 목) → 발가락 모양이 비치지 않음
  const bootSD = {};
  for (const s of ['L', 'R']) {
    const Fo = FOOT[s], o = Fo.o, fr = (p) => { const px = p.x - Fo.O.x, pz = p.z - Fo.O.z; return V(px * Fo.fw.x + pz * Fo.fw.z, px * Fo.lat.x + pz * Fo.lat.z, p.y); };
    let toeA = -1; for (const t of Fo.toes) { const J = t.J[t.J.length - 1]; toeA = Math.max(toeA, fr(J).x + t.r1); } toeA += 0.012;
    // 목: 정강이 선을 따라, 반지름은 목 높이에서 다리 피부 굵기 + 여유
    const kF = fr(o.k), sh0 = V(0.004, 0, 0.07), shD = kF.clone().sub(fr(o.ft)).normalize(), sh1 = sh0.clone().addScaledVector(shD, (bootTop + 0.04 - 0.07) / shD.z);
    let rTop = 0; for (let i = R.body[0]; i < R.body[1]; i++) { const y = SP[i * 3 + 1]; if (y < bootTop - 0.012 || y > bootTop + 0.004 || (SP[i * 3] < 0) !== (s === 'L')) continue;
      const q = fr(V(SP[i * 3], y, SP[i * 3 + 2])), c = sh0.clone().addScaledVector(shD, (y - sh0.z) / shD.z); rTop = Math.max(rTop, Math.hypot(q.x - c.x, q.y - c.y)); }
    rTop = clamp(rTop, 0.03, 0.06) + 0.008;
    bootSD[s] = { toeA, f: (x, y, z) => { const px = x - Fo.O.x, pz = z - Fo.O.z, a = px * Fo.fw.x + pz * Fo.fw.z, b = px * Fo.lat.x + pz * Fo.lat.z, c = y;
      let d = ell(a + 0.046, b, c - 0.05, 0.05, 0.047, 0.06);                                         // 뒤꿈치 (단단한 뒤축)
      d = smin(d, ell(a - 0.03, b - 0.002, c - 0.045, 0.088, 0.051, 0.057), 0.03);                     // 발등 · 중간
      d = smin(d, ell(a - (toeA - 0.056), b + 0.002, c - 0.03, 0.063, 0.055, 0.036), 0.035);           // 앞코 상자
      const [ds, t] = segT2(a, b, c, sh0, sh1); d = smin(d, ds - mix(0.05, rTop, sm(0.07, bootTop, c)), 0.03);   // 목
      return smax(d, 0.012 - c, 0.004); } };
  }
  const bootNet = (s) => { const Fo = FOOT[s], lo = Fo.lo.clone().addScalar(-0.03), hi = Fo.hi.clone().addScalar(0.03); lo.y = 0.0; hi.y = bootTop + 0.012;
    return sparseNet(bootSD[s].f, lo.toArray(), hi.toArray(), 0.0026 * (LQ.q), 1.2, (x, y) => y < bootTop); };
  const boot = meshShell([bootNet('L'), bootNet('R')], bootW,
    (x, y, z) => { const [Fo, a, b] = footFrame(x, y, z); let c = 1;
      c *= seam(y - (0.075 + 0.03 * sm(Fo.aT - 0.02, Fo.aT - 0.1, a) - 0.02 * sm(-0.02, -0.07, a)), 0.0025, 0.7);   // 가죽 덧댐 경계
      c *= seam(y - 0.032, 0.002, 0.78);                                                                             // 밑창 위 박음질
      if (y > 0.09 && a < -0.02) c *= seam(Math.abs(b), 0.002, 0.8);                                               // 뒤꿈치 솔기
      c *= seam(y - (bootTop - 0.014), 0.002, 0.8);                                                                  // 목 박음질
      return c * (0.96 + 0.08 * Math.sin(x * 61 + z * 13) * Math.sin(y * 57)); });
  emit('boots', boot, 'bootLeather', (x, y, z) => { const [Fo, a] = footFrame(x, y, z);
    const leather = y < 0.075 + 0.03 * sm(Fo.aT - 0.02, Fo.aT - 0.1, a) - 0.02 * sm(-0.02, -0.07, a) || a < -0.045 || y > bootTop - 0.014;
    return leather ? 'bootLeather' : 'bootNylon'; });
  for (const Lp of boot.loops) rim('boots', 'bootLeather', boot, Lp, 0.0045, 0.2);
  // 피부 발 정점 중 군화 밖으로 나온 것 (점검용)
  { let outN = 0; for (const k of ['footL', 'footR']) for (let i = R[k][0]; i < R[k][1]; i++) { const x = SP[i * 3], y = SP[i * 3 + 1], z = SP[i * 3 + 2]; if (y > 0.012 && y < bootTop - 0.01 && bootSD[x < 0 ? 'L' : 'R'].f(x, y, z) > -0.0015) outN++; } tm.bootOut = outN; }
  for (const s of ['L', 'R']) {
    const Fo = FOOT[s], O = Fo.O, fw = Fo.fw, lat = Fo.lat, at = (a, b, y) => V(O.x + fw.x * a + lat.x * b, y, O.z + fw.z * a + lat.z * b);
    const tW = bootW;
    // 끈 구멍 줄: 발등 앞 가운데선을 따라 (아래 → 위)
    const center = [];
    for (let i = 0; i <= 9; i++) { const t = i / 9, a = mix(Fo.aT - 0.085, 0.03, sm(0, 0.6, t)), y = mix(0.06, bootTop - 0.03, t);
      const h = t < 0.45 ? hit(boot, at(a, 0, y + 0.15), V(0, -1, 0).lerp(fw.clone().negate(), sm(0.2, 0.45, t)).normalize()) : hit(boot, at(a + 0.2, 0, y), fw.clone().negate());
      if (h && h[0].y > 0.04 && h[0].y < bootTop - 0.015) center.push(h); }
    const eye = [[], []];
    for (const [q, nn] of center) { const side = V().crossVectors(nn, V(0, 1, 0)).normalize(); if (side.dot(lat) < 0) side.negate();
      for (const k of [0, 1]) { const pr = proj(boot, q.clone().addScaledVector(side, (k ? 1 : -1) * 0.0165)); if (pr) eye[k].push(pr); } }
    const n = Math.min(eye[0].length, eye[1].length);
    for (let i = 0; i < n; i++) for (const k of [0, 1]) { const [q, nn] = eye[k][i];   // 끈 구멍 (금속 고리)
      const g = new THREE.TorusGeometry(0.0034, 0.0011, 5, 10); g.lookAt(nn); g.translate(q.x + nn.x * 0.0012, q.y + nn.y * 0.0012, q.z + nn.z * 0.0012); accOf('boots', 'metal').add(g, () => tW(q), null); }
    for (let i = 0; i + 1 < n; i++) for (const k of [0, 1]) {   // 엇갈린 끈
      const [a0, n0_] = eye[k][i], [a1, n1_] = eye[1 - k][i + 1], m = a0.clone().lerp(a1, 0.5).addScaledVector(n0_.clone().add(n1_).normalize(), 0.0045);
      tube('boots', 'blackWeb', [a0.clone().addScaledVector(n0_, 0.002), m, a1.clone().addScaledVector(n1_, 0.002)], 0.0017, (j) => tW(j ? a1 : a0), { seg: 5 }); }
    if (n) { const [q, nn] = eye[0][n - 1], [q2] = eye[1][n - 1], c = q.clone().lerp(q2, 0.5).addScaledVector(nn, 0.006);   // 매듭 · 늘어진 끈
      for (const k of [-1, 1]) tube('boots', 'blackWeb', [c, c.clone().add(V(0, 0.004, 0)).addScaledVector(lat, k * 0.016).addScaledVector(fw, 0.01), c.clone().add(V(0, -0.02, 0)).addScaledVector(lat, k * 0.022).addScaledVector(fw, 0.016)], 0.0016, () => tW(c), { seg: 5 }); }
    // 뒤꿈치 당김 고리
    { const h = hit(boot, at(-0.25, 0, bootTop - 0.012), fw); if (h) { const [q, nn] = h; tube('boots', 'blackWeb', [q.clone().add(V(0, -0.012, 0)), q.clone().addScaledVector(nn, 0.008).add(V(0, 0.012, 0)), q.clone().add(V(0, 0.026, 0)).addScaledVector(nn, 0.002)], 0.0035, () => tW(q), { flat: 3, seg: 6 }); } }
    // 밑창: 발 테두리(신발 껍질의 아래쪽 정점) → 바깥으로 늘린 윤곽, 두께 · 돌기
    const NS = 36, bmin = new Float32Array(NS + 1).fill(1), bmax = new Float32Array(NS + 1).fill(-1); let amin = 1, amax = -1;
    for (let i = 0; i < boot.n; i++) { const y = boot.pos[i * 3 + 1]; if (y > 0.035) continue; const [Fo2, a, b] = footFrame(boot.pos[i * 3], y, boot.pos[i * 3 + 2]); if (Fo2 !== Fo) continue; amin = Math.min(amin, a); amax = Math.max(amax, a); }
    for (let i = 0; i < boot.n; i++) { const y = boot.pos[i * 3 + 1]; if (y > 0.035) continue; const [Fo2, a, b] = footFrame(boot.pos[i * 3], y, boot.pos[i * 3 + 2]); if (Fo2 !== Fo) continue;
      const k = Math.round((a - amin) / (amax - amin) * NS); bmin[k] = Math.min(bmin[k], b); bmax[k] = Math.max(bmax[k], b); }
    for (let k = 0; k <= NS; k++) if (bmin[k] > bmax[k]) { bmin[k] = bmin[k - 1] ?? -0.03; bmax[k] = bmax[k - 1] ?? 0.03; }
    const ring = [];   // 윤곽 (a, b)
    for (let k = 0; k <= NS; k++) ring.push([mix(amin, amax, k / NS), bmax[k]]);
    for (let k = NS; k >= 0; k--) ring.push([mix(amin, amax, k / NS), bmin[k]]);
    const cx = (amin + amax) / 2, ex = 0.006;
    const out = ring.map(([a, b]) => { const da = a - cx, db = b, l = Math.hypot(da / 1.5, db) || 1; return [a + da / 1.5 / l * ex * 1.4 + (a > amax - 0.01 ? 0.004 : 0), b + db / l * ex]; });
    for (let it = 0; it < 3; it++) { const c = out.map(q => q.slice()); for (let i = 0; i < out.length; i++) for (const j of [0, 1]) out[i][j] = (c[(i - 1 + c.length) % c.length][j] + 2 * c[i][j] + c[(i + 1) % c.length][j]) / 4; }
    const topY = (a) => 0.026 + 0.008 * sm(amin + 0.09, amin + 0.06, a) - 0.006 * sm(amax - 0.05, amax, a);
    const lev = [[-0.008, 0.92], [-0.0055, 1], [0, 1.0], [1, 1.0], [1.003, 0.97]];   // [y(1=위), 윤곽 배율]
    const P = [], Cc = [], I = [], Wt = [];
    const nR = out.length;
    for (const [ly, sc] of lev) for (const [a, b] of out) {
      const aa = cx + (a - cx) * sc, bb = b * sc, y = ly === 1 ? topY(a) : ly === 1.003 ? topY(a) + 0.002 : ly; const p = at(aa, bb, y); P.push(p.x, p.y, p.z); Cc.push(ly === 1 ? 0.8 : 1, ly === 1 ? 0.8 : 1, ly === 1 ? 0.8 : 1); Wt.push(tW(p)); }
    for (let l = 0; l < lev.length - 1; l++) for (let i = 0; i < nR; i++) { const a0 = l * nR + i, a1 = l * nR + (i + 1) % nR, b0 = a0 + nR, b1 = a1 + nR; I.push(a0, a1, b0, a1, b1, b0); }
    { const c0 = P.length / 3; const p = at(cx, 0, -0.008); P.push(p.x, p.y, p.z); Cc.push(1, 1, 1); Wt.push(tW(p)); for (let i = 0; i < nR; i++) I.push(c0, (i + 1) % nR, i); }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I);
      const ws = Wt; let vi = 0; const gg = g.toNonIndexed(); gg.computeVertexNormals(); const src = I.slice(); accOf('boots', 'rubber').add(gg, () => ws[src[vi++]], null); }
    // 돌기: 앞발 · 뒤꿈치 (가운데 아치는 비움)
    const inside = (a, b) => { const k = clamp(Math.round((a - amin) / (amax - amin) * NS), 0, NS); return b > bmin[k] + 0.006 && b < bmax[k] - 0.006; };
    for (let a = amin + 0.012; a < amax - 0.008; a += 0.019) for (let b = -0.06; b <= 0.06; b += 0.019) {
      if (!inside(a, b) || (a > amin + 0.085 && a < amin + 0.12)) continue;
      const g = new THREE.BoxGeometry(0.013, 0.006, 0.008), ang = Math.atan2(fw.x, fw.z) + (Math.round((a - amin) / 0.019 + b / 0.019) % 2 ? 0.5 : -0.5);
      g.rotateY(ang); const p = at(a, b, -0.0105); g.translate(p.x, p.y, p.z); accOf('boots', 'rubber').add(g, () => tW(p), () => C0);
    }
  }
  tm.boot = performance.now() - tm.boot;

  // ═════ 조끼 (플레이트 캐리어: 앞 · 뒤 판, 커머번드, 어깨끈, 몰리, 탄창 주머니 3, 무전기, 다용도 주머니, 벨크로) ═════
  tm.vest = performance.now();
  const wSp = (p) => Wsp(p);
  // 휘어진 판: 중심 O, 오른쪽 Rt, 위 Up, 바깥 N, 폭 w, 높이 h, 두께 T, 휨 반경 Rc, x0 (휨 기준에서 가로 위치)
  //   cut: 위 모서리 깎음(사수 컷), r: 모서리 둥글기, col(u,v,x,y), back: 뒷면 두께
  function slab(item, mat, o) {
    const nu = o.nu || 22, nv = o.nv || 22, r = o.r || 0.006, bend = (x) => (o.Rc ? (x * x) / (2 * o.Rc) : 0), x0 = o.x0 || 0, cut = o.cut || 0;
    const top = (u) => 1 - cut * sm(0.42, 1, Math.abs(u));
    const pt = (u, v, side) => { const x = u * o.w / 2, vv = v < 0 ? v : v * top(u), y = vv * o.h / 2;
      const du = (1 - Math.abs(u)) * o.w / 2, dv = Math.min((top(u) - vv) * o.h / 2 * (top(u) < 1 ? 0.9 : 1), (1 + vv) * o.h / 2), d = Math.min(du, dv);
      const e = d >= r ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d / r) ** 2));
      const t = side > 0 ? (o.T - (o.back || 0)) * e + (o.back || 0) + (o.hf ? o.hf(u, vv) * e : 0) : (o.back || 0) * (1 - e);
      return o.O.clone().addScaledVector(o.Rt, x).addScaledVector(o.Up, y).addScaledVector(o.N, t - bend(x0 + x) + bend(x0)); };
    const P = [], Cc = [], I = [], Wt = [];
    for (const side of [1, 0]) {
      const base = P.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv * 2 - 1, p = pt(u, v, side); P.push(p.x, p.y, p.z);
        let c = side ? (o.col ? o.col(u, v) : 1) : 0.6; if (typeof c === 'number') c = [c, c, c]; Cc.push(...c); Wt.push((o.w8 || wSp)(p)); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + nu + 1; side ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals();
    // 바깥 법선이 N 쪽을 보게 (아니면 뒤집기)
    const nA = g.attributes.normal, mid = Math.floor(nv / 2) * (nu + 1) + Math.floor(nu / 2);
    if (nA.getX(mid) * o.N.x + nA.getY(mid) * o.N.y + nA.getZ(mid) * o.N.z < 0) { const ix = g.index.array; for (let t = 0; t < ix.length; t += 3) { const q = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = q; } g.computeVertexNormals(); }
    let k = 0; accOf(item, mat).add(g, () => Wt[k++], null);
    return { pt, front: (u, v) => pt(u, v, 1) };
  }
  // 몰리 줄무늬 (가로 띠 + 세로 바택): v 좌표 기준
  const molle = (rows, v0, v1) => (u, v) => { const t = (v - v0) / (v1 - v0) * rows; if (t < 0 || t > rows) return 1; const f = t - Math.floor(t), bar = Math.abs(Math.sin(u * Math.PI * 6.5)) < 0.12;
    return f < 0.5 ? (bar ? 0.72 : 1.08) : 0.82; };
  // 앞판 · 뒤판 위치: 셔츠 표면 + 틈
  const plate = (dirZ, y0, y1, w, Rc) => {
    let best = dirZ < 0 ? 1e9 : -1e9;
    for (let x = -w / 2; x <= w / 2 + 1e-6; x += w / 8) for (let y = y0; y <= y1 + 1e-6; y += (y1 - y0) / 8) {
      const h = hit(shirt, V(x, y, zc(y) + dirZ * 0.4), V(0, 0, -dirZ)); if (!h) continue; const b = (x * x) / (2 * Rc), z = h[0].z;
      best = dirZ < 0 ? Math.min(best, z + b) : Math.max(best, z - b); }
    return best + dirZ * 0.007;
  };
  const RcF = 0.42, fY0 = 1.125, fY1 = 1.445, fW = 0.26, fH = fY1 - fY0, zF = plate(-1, fY0, fY1, fW, RcF);
  const NF = V(0, 0, -1), RtF = V(-1, 0, 0), UpY = V(0, 1, 0), OF = V(0, (fY0 + fY1) / 2, zF);
  slab('vest', 'cordura', { O: OF, Rt: RtF, Up: UpY, N: NF, w: fW, h: fH, T: 0.03, back: 0.006, Rc: RcF, cut: 0.2, r: 0.01, nu: 26, nv: 26,
    col: (u, v) => (v > 0.3 ? 1 : molle(3, -0.95, 0.25)(u, v)) * seam(1 - Math.max(Math.abs(u), Math.abs(v)) - 0.04, 0.012, 0.8) });
  const onF = (x, y, d = 0) => V(x, y, zF - 0.03 - d + (x * x) / (2 * RcF));
  // 벨크로 · 이름표 판
  slab('vest', 'vestVelcro', { O: onF(0, 1.385), Rt: RtF, Up: UpY, N: NF, w: 0.16, h: 0.06, T: 0.0035, Rc: RcF, r: 0.003, nu: 10, nv: 6 });
  slab('vest', 'velcro', { O: onF(0.035, 1.39, 0.0035), Rt: RtF, Up: UpY, N: NF, w: 0.065, h: 0.035, T: 0.002, Rc: RcF, x0: 0.035, r: 0.002, nu: 6, nv: 4 });
  // 탄창 주머니 셋 (열린 위 · 탄창 · 번지 끈)
  for (const x of [-0.074, 0, 0.074]) {
    const yb = 1.115, ph = 0.115, O = onF(x, yb + ph / 2, 0.0005);
    slab('vest', 'cordura', { O, Rt: RtF, Up: UpY, N: NF, w: 0.068, h: ph, T: 0.036, back: 0.004, Rc: RcF, x0: -x, r: 0.007, nu: 12, nv: 14,
      col: (u, v) => molle(2, -0.9, 0.1)(u, v) * seam(1 - Math.abs(u) - 0.06, 0.03, 0.8) * (v > 0.9 ? 0.85 : 1) });
    const mag = onF(x, yb + ph + 0.012, 0.0075);
    slab('vest', 'radio', { O: mag, Rt: RtF, Up: UpY, N: NF, w: 0.056, h: 0.075, T: 0.022, back: 0.001, r: 0.004, nu: 8, nv: 10, hf: (u, v) => 0.0012 * (Math.abs(Math.sin(v * 9)) > 0.85 ? 1 : 0) });
    const bz = mag.clone().addScaledVector(NF, 0.024);   // 번지 끈 + 당김 고리
    tube('vest', 'blackWeb', [bz.clone().add(V(-0.026, -0.035, 0.01)), bz.clone().add(V(-0.02, 0.03, 0)), bz.clone().add(V(0, 0.04, -0.002)), bz.clone().add(V(0.02, 0.03, 0)), bz.clone().add(V(0.026, -0.035, 0.01))], 0.0018, (i) => wSp(bz), { seg: 5 });
    slab('vest', 'blackWeb', { O: bz.clone().add(V(0, 0.048, -0.001)), Rt: RtF, Up: UpY, N: NF, w: 0.012, h: 0.018, T: 0.003, r: 0.002, nu: 4, nv: 4 });
  }
  // 뒤판 (끌기 손잡이 · 몰리 전체)
  const RcB = 0.5, bY0 = 1.12, bY1 = 1.475, zB = plate(1, bY0, bY1, 0.26, RcB);
  slab('vest', 'cordura', { O: V(0, (bY0 + bY1) / 2, zB), Rt: V(1, 0, 0), Up: UpY, N: V(0, 0, 1), w: 0.27, h: bY1 - bY0, T: 0.03, back: 0.006, Rc: RcB, cut: 0.12, r: 0.01, nu: 26, nv: 28,
    col: (u, v) => (v > 0.6 ? (v > 0.68 && v < 0.82 && Math.abs(u) < 0.6 ? 0.9 : 1) : molle(5, -0.92, 0.55)(u, v)) * seam(1 - Math.max(Math.abs(u), Math.abs(v)) - 0.04, 0.012, 0.8) });
  { const c = V(0, bY1 - 0.03, zB + 0.03); tube('vest', 'webbing', [c.clone().add(V(-0.045, 0, 0)), c.clone().add(V(-0.035, 0.012, 0.016)), c.clone().add(V(0, 0.016, 0.02)), c.clone().add(V(0.035, 0.012, 0.016)), c.clone().add(V(0.045, 0, 0))], 0.006, () => wSp(c), { flat: 2.5, seg: 8 }); }
  // 커머번드 (옆구리를 감는 띠 · 몰리 3줄)
  band('vest', 'cordura', shirt, V(0, 1.175, zc(1.175)), V(0, 1, 0), 0.135, 0.011, { rmax: 0.3, bins: 80, sel: (x, y) => Math.abs(x) < shoulderX,
    col: (ang, v) => { const t = (v + 0.85) / 1.7 * 3; if (t < 0 || t > 3) return 0.9; const f = t - Math.floor(t); return f < 0.55 ? (Math.abs(Math.sin(ang * 26)) < 0.12 ? 0.72 : 1.08) : 0.8; } });
  // 어깨끈 (앞판 위 → 어깨 위 → 뒤판 위)
  for (const s of [-1, 1]) {
    const x = s * 0.094, cc = V(x, 1.4, zc(1.4)), pts = [onF(x, fY1 - 0.01, -0.016)];
    for (let th = -1.2; th <= 1.25; th += 0.12) { const d = V(0, Math.cos(th), -Math.sin(th)), h = hit(shirt, cc.clone().addScaledVector(d, 0.35), d.clone().negate()); if (h) pts.push(h[0].clone().addScaledVector(h[1], 0.012)); }
    pts.push(V(x, bY1 - 0.01, zB + 0.016));
    const sm3 = resampleLine(pts, 34);
    for (let it = 0; it < 4; it++) for (let i = 1; i < sm3.length - 1; i++) sm3[i].lerp(sm3[i - 1].clone().add(sm3[i + 1]).multiplyScalar(0.5), 0.5);
    const ups = sm3.map((p, i) => V(s, 0, 0));
    tube('vest', 'cordura', sm3, 0.03, (i) => wSp(sm3[i]), { flat: 3.2, seg: 10, ups, col: (t, k) => (Math.abs(Math.cos(k * Math.PI * 2)) > 0.95 ? 0.85 : 1) });
  }
  // 무전기 주머니 + 무전기 + 안테나 (오른쪽 옆구리), 다용도 주머니 (왼쪽)
  for (const s of [1, -1]) {
    const h = hit(shirt, V(s * 0.4, 1.18, zc(1.18) - 0.02), V(-s, 0, 0)); if (!h) continue;
    const [q, nn] = h, N = V(nn.x, 0, nn.z).normalize(), Rt = V().crossVectors(UpY, N), O = q.clone().addScaledVector(N, 0.014);
    slab('vest', 'cordura', { O, Rt, Up: UpY, N, w: s > 0 ? 0.07 : 0.09, h: 0.11, T: s > 0 ? 0.038 : 0.045, back: 0.004, r: 0.008, nu: 12, nv: 14, col: (u, v) => seam(1 - Math.abs(u) - 0.06, 0.03, 0.82) });
    if (s > 0) {
      const R0 = O.clone().addScaledVector(N, 0.006).add(V(0, 0.075, 0));
      slab('vest', 'radio', { O: R0, Rt, Up: UpY, N, w: 0.058, h: 0.06, T: 0.026, back: 0.001, r: 0.004, nu: 8, nv: 8 });
      const top = R0.clone().add(V(0, 0.03, 0)).addScaledVector(N, 0.013);
      tube('vest', 'radio', [top.clone().addScaledVector(Rt, 0.012), top.clone().addScaledVector(Rt, 0.012).add(V(0, 0.16, 0.006))], (t) => mix(0.0042, 0.0026, t), () => wSp(top), { seg: 8 });
      for (const dx of [-0.012, 0.004]) { const g = new THREE.CylinderGeometry(0.004, 0.004, 0.008, 10); const p = top.clone().addScaledVector(Rt, dx).add(V(0, 0.004, 0)); g.translate(p.x, p.y, p.z); accOf('vest', 'radio').add(g, () => wSp(p), null); }
      // 송수화기 (왼쪽 어깨끈 앞) + 꼬인 줄
      const mic = onF(-0.094, fY1 + 0.03, -0.03);
      const mg = new THREE.BoxGeometry(0.045, 0.06, 0.02, 2, 2, 1); mg.translate(mic.x, mic.y, mic.z - 0.012); accOf('vest', 'radio').add(mg, () => wSp(mic), null);
      const coil = []; const A = top.clone().addScaledVector(Rt, -0.01), Bp = mic.clone().add(V(0, -0.03, -0.008));
      for (let i = 0; i <= 160; i++) { const t = i / 160, base = A.clone().lerp(Bp, t).add(V(0, -0.06 * Math.sin(Math.PI * t), -0.05 * Math.sin(Math.PI * t))), cw = t > 0.15 && t < 0.6;
        coil.push(cw ? base.add(V(Math.cos(t * 160) * 0.004, Math.sin(t * 160) * 0.004, 0)) : base); }
      tube('vest', 'radio', coil, 0.0016, (i) => wSp(coil[i]), { seg: 5 });
    } else {
      slab('vest', 'cordura', { O: O.clone().addScaledVector(N, 0.0).add(V(0, 0.045, 0)), Rt, Up: UpY, N, w: 0.094, h: 0.04, T: 0.05, back: 0.004, r: 0.008, nu: 12, nv: 6, col: (u, v) => seam(1 - Math.abs(v) - 0.15, 0.06, 0.8) });
    }
  }
  tm.vest = performance.now() - tm.vest;

  // ═════ 선글라스 (감싸는 렌즈 · 폴리머 테 · 다리) ═════
  { const hf = hit(bala, V(hc.x, EYEY + 0.033, hc.z - 0.3), V(0, 0, 1)); const zf = hf ? hf[0].z + 0.004 : hc.z - 0.1;   // 이마 (눈 구멍 위) 기준
    const Rg = 0.095, axis = V(hc.x, 0, zf - 0.014 + Rg), lens = [], P = [], I = [], NU = 30, NVg = 8;
    const yTop = EYEY + 0.019, yBot = (ph) => EYEY - 0.021 + 0.011 * sm(0.22, 0.0, Math.abs(ph)) + 0.006 * sm(0.75, 1.1, Math.abs(ph));
    const at2 = (ph, y, dr = 0) => V(axis.x + Math.sin(ph) * (Rg + dr), y, axis.z - Math.cos(ph) * (Rg + dr));
    for (let j = 0; j <= NVg; j++) for (let i = 0; i <= NU; i++) { const ph = (i / NU * 2 - 1) * 1.08, t = j / NVg, p = at2(ph, mix(yBot(ph), yTop, t)); P.push(p.x, p.y, p.z); }
    for (let j = 0; j < NVg; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    accOf('glasses', 'lens').add(g, () => [[HB, 1]], () => C1);
    const topL = [], botL = []; for (let i = 0; i <= 40; i++) { const ph = (i / 40 * 2 - 1) * 1.08; topL.push(at2(ph, yTop + 0.0015, 0.0012)); botL.push(at2(ph, yBot(ph) - 0.001, 0.0008)); }
    tube('glasses', 'frame', topL, 0.0028, () => [[HB, 1]], { flat: 1.6, seg: 7 });
    tube('glasses', 'frame', botL, 0.0011, () => [[HB, 1]], { seg: 5 });
    for (const s of [-1, 1]) { const e = at2(s * 1.08, yTop - 0.004, 0.001), arm = [e];
      for (let t = 1; t <= 8; t++) { const zz = e.z + t * 0.012, h = hit(bala, V(hc.x + s * 0.2, e.y - t * 0.0006, zz), V(-s, 0, 0)); if (h) arm.push(h[0].clone().addScaledVector(h[1], 0.003)); }
      tube('glasses', 'frame', resampleLine(arm, 16), 0.0022, () => [[HB, 1]], { flat: 2.2, seg: 6 }); }
  }

  X.gearFrames = { handR: { ...HAND.R, bone: B('anat_Capitate_R') }, footR: { ...FOOT.R, bone: FOOT.R.talus } };
  tm.all = performance.now() - t0;
  X.ms.gear = Object.fromEntries(Object.entries(tm).map(([k, v]) => [k, Math.round(v)]));
  return items;
}
const C1 = new THREE.Color(1, 1, 1), C0 = new THREE.Color(0.7, 0.7, 0.7);
// 꺾은선을 같은 간격 n 칸으로
function resampleLine(pts, n) {
  if (pts.length < 2) return pts.map(p => p.clone());
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const out = []; let k = 1;
  for (let i = 0; i <= n; i++) { const d = L[L.length - 1] * i / n; while (k < L.length - 1 && L[k] < d) k++; const t = (d - L[k - 1]) / Math.max(1e-9, L[k] - L[k - 1]); out.push(pts[k - 1].clone().lerp(pts[k], clamp(t, 0, 1))); }
  return out;
}

// items → 그룹 (재질마다 스킨 메시 하나)
export function gearMeshes(items, skeleton, bindMatrix) {
  const root = new THREE.Group(); root.name = 'gear';
  const mats = {}; let verts = 0;
  for (const [name, accs] of Object.entries(items)) {
    const g = new THREE.Group(); g.name = 'gear_' + name; root.add(g);
    for (const [mk, acc] of Object.entries(accs)) {
      verts += acc.n;
      const m = new THREE.SkinnedMesh(acc.build(), mats[mk] || (mats[mk] = gearMaterial(mk)));
      m.name = name + ':' + mk; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.bind(skeleton, bindMatrix.clone());
      g.add(m);
    }
  }
  root.userData.verts = verts;
  return root;
}
