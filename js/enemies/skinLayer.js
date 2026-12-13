// 피부 (네 번째 겹): 근육 바탕 몸 + 근육 부피 + 피하 지방을 하나의 거리장으로 → 표면 그물
//   몸: 4 mm 격자 (손목·발목에서 손·발 그물과 겹쳐 이어짐), 손: 1.8 mm (손가락 · 손톱), 발: 2.5 mm (발가락 · 발바닥 아치)
//   머리: 얼굴 근육 바탕 표면을 지방 두께만큼 밖으로 (headLayers.headSkin), 귀 · 눈알 포함
//   가중치: 근육 바탕과 같은 방식 (가까운 도형들의 가중치를 거리로 섞음) → 관절에서 매끈하게 휨
import * as THREE from 'three';
import { sparseNet, headSkin, LQ } from './headLayers.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const hyp3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const wav = (x, y, z, f = 1) => Math.sin(x * 91 * f + 1.3) * Math.sin(y * 73 * f + 0.7) * Math.sin(z * 83 * f + 2.1);
function ell(x, y, z, rx, ry, rz) {
  const k0 = hyp3(x / rx, y / ry, z / rz), k1 = hyp3(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 > 1e-12 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
}
// 선분 a→b 위 가장 가까운 점까지: [거리, t]
function segT(x, y, z, a, b) {
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z;
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1e-12), 0, 1);
  return [hyp3(px - bx * t, py - by * t, pz - bz * t), t];
}
const capR = (x, y, z, a, b, ra, rb) => { const [d, t] = segT(x, y, z, a, b); return d - (ra + (rb - ra) * t); };

// 근육 부피장: 근육 표본(표면 점 · 바깥 방향 · 두께 · 반경)을 격자에 뿌림 → 피부가 근육 모양을 따라 덮음
function bulkField(S, lo, hi, g) {
  const nx = Math.ceil((hi[0] - lo[0]) / g) + 1, ny = Math.ceil((hi[1] - lo[1]) / g) + 1, nz = Math.ceil((hi[2] - lo[2]) / g) + 1, sxy = nx * ny;
  const N = new Float32Array(sxy * nz), Dn = new Float32Array(sxy * nz);
  for (let s = 0; s < S.length; s += 8) {
    const px = S[s], py = S[s + 1], pz = S[s + 2], qx = S[s + 3], qy = S[s + 4], qz = S[s + 5], t = S[s + 6], R = S[s + 7], R2 = R * R, ext = Math.max(R, t + 0.035);
    const i0 = Math.max(0, Math.floor((px - ext - lo[0]) / g)), i1 = Math.min(nx - 1, Math.ceil((px + ext - lo[0]) / g));
    const j0 = Math.max(0, Math.floor((py - ext - lo[1]) / g)), j1 = Math.min(ny - 1, Math.ceil((py + ext - lo[1]) / g));
    const k0 = Math.max(0, Math.floor((pz - ext - lo[2]) / g)), k1 = Math.min(nz - 1, Math.ceil((pz + ext - lo[2]) / g));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = lo[0] + i * g - px, dy = lo[1] + j * g - py, dz = lo[2] + k * g - pz, dn = dx * qx + dy * qy + dz * qz;
      if (dn < -0.025 || dn > t + 0.035) continue;
      const rt2 = dx * dx + dy * dy + dz * dz - dn * dn; if (rt2 >= R2) continue;
      let w = 1 - rt2 / R2; w *= w * sm(-0.025, -0.012, dn) * sm(t + 0.035, t + 0.02, dn);
      const id = i + nx * j + sxy * k; N[id] += w * t; Dn[id] += w;
    }
  }
  // 부드럽게 (지방층이 근육 사이 골을 메움): 축마다 7칸 가중 평균
  const K7 = [1, 2, 3, 4, 3, 2, 1].map(v => v / 16), tmp = new Float32Array(Math.max(nx, ny, nz));
  const blur = (A) => { for (const [n, st, o1, n1, s1, o2, n2, s2] of [[nx, 1, 0, ny, nx, 0, nz, sxy], [ny, nx, 0, nx, 1, 0, nz, sxy], [nz, sxy, 0, nx, 1, 0, ny, nx]]) {
    for (let b = 0; b < n2; b++) for (let a = 0; a < n1; a++) {
      const base = a * s1 + b * s2;
      let any = false; for (let i = 0; i < n; i++) { tmp[i] = A[base + i * st]; if (tmp[i]) any = true; }
      if (!any) continue;
      for (let i = 0; i < n; i++) { let v = 0; for (let q = -3; q <= 3; q++) { const j = i + q; if (j >= 0 && j < n) v += tmp[j] * K7[q + 3]; } A[base + i * st] = v; }
    }
  } };
  blur(N); blur(Dn);
  // 두께 = N / D 를 한 번 더 고르게 (근육 가장자리에서 피부가 턱지지 않게)
  for (let i = 0; i < N.length; i++) N[i] = N[i] / Math.max(Dn[i], 0.8);
  blur(N); Dn.fill(1);
  return (x, y, z) => {
    const fx = (x - lo[0]) / g, fy = (y - lo[1]) / g, fz = (z - lo[2]) / g;
    if (fx < 0 || fy < 0 || fz < 0 || fx >= nx - 1 || fy >= ny - 1 || fz >= nz - 1) return 0;
    const i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz), u = fx - i, v = fy - j, w = fz - k;
    let n = 0, d = 0;
    for (let c = 0; c < 8; c++) {
      const ox = c & 1, oy = (c >> 1) & 1, oz = c >> 2, id = i + ox + nx * (j + oy) + sxy * (k + oz), wt = (ox ? u : 1 - u) * (oy ? v : 1 - v) * (oz ? w : 1 - w);
      n += N[id] * wt; d += Dn[id] * wt;
    }
    return n / Math.max(d, 0.8);
  };
}

// 피부(acc 전체)를 덮을 메시들(covers: BufferGeometry, 묶음 자세) 바깥으로: 각 덮을 점 → 가장 가까운 피부 정점, 법선 방향 깊이가 틈보다 얕으면 그만큼 필요
//   필요량을 메시 위에서 퍼뜨리고 부드럽게(필요량 아래로는 안 내려감) → 법선 방향으로 밂. skip: 밀지 않는 정점 범위 (눈알)
// 피부 바로 밑 뼈 돌기(엉덩뼈 앞 · 팔꿈치)는 그 뼈를 따라 움직이게: 다리를 들거나 팔을 굽혀도 뼈가 피부를 뚫지 않게
function bonePin(acc, geo, pick) {
  const bp = geo.attributes.position.array, bi = geo.attributes.skinIndex.array, m = bp.length / 3, H = new Map(), RR = new Map(); let R = 0;
  // 칸 크기 = 가장 큰 반경 (이웃 1칸만 보면 됨)
  for (let v = 0; v < m; v++) { const r = pick(bi[v * 4], bp[v * 3], bp[v * 3 + 1], bp[v * 3 + 2]); if (r) { RR.set(v, r); R = Math.max(R, r[0]); } }
  if (!RR.size) return 0;
  const C = R, key = (x, y, z) => ((Math.floor(x / C) + 128) * 512 + (Math.floor(y / C) + 64)) * 256 + (Math.floor(z / C) + 128);
  const seen = new Set();   // 4mm 칸마다 한 점만 (뼈 정점이 촘촘해 느려지지 않게)
  for (const v of RR.keys()) { const x = bp[v * 3], y = bp[v * 3 + 1], z = bp[v * 3 + 2], vk = Math.floor(x / 0.004) + ',' + Math.floor(y / 0.004) + ',' + Math.floor(z / 0.004); if (seen.has(vk)) continue; seen.add(vk);
    const k = key(x, y, z); let L = H.get(k); if (!L) H.set(k, L = []); L.push(v); }
  if (!H.size) return 0;
  const mp = new Map(), w = []; let cnt = 0; const RC = 1;
  for (const q of acc.parts) {
    const P = q.pos, si = q.si, sw = q.sw, n = P.length / 3;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C);
      let best = -1, bd = R * R, bk = 0;
      for (let a = -RC; a <= RC; a++) for (let b = -RC; b <= RC; b++) for (let c = -RC; c <= RC; c++) {
        const L = H.get(((cx + a + 128) * 512 + (cy + b + 64)) * 256 + (cz + c + 128)); if (!L) continue;
        for (const v of L) { const dx = bp[v * 3] - x, dy = bp[v * 3 + 1] - y, dz = bp[v * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz, r = RR.get(v), kk = d < r[0] * r[0] ? sm(r[0], r[1], Math.sqrt(d)) : 0; if (kk > bk) { bk = kk; best = v; } }
      }
      if (best < 0) continue;
      const k = bk; if (k <= 0) continue;
      mp.clear();
      for (let j = 0; j < 4; j++) { const b = si[i * 4 + j], x2 = sw[i * 4 + j] * (1 - k); if (x2 > 1e-4) mp.set(b, (mp.get(b) || 0) + x2); }
      const bb = bi[best * 4]; mp.set(bb, (mp.get(bb) || 0) + k);
      w.length = 0; for (const e of mp) w.push(e); w.sort((a, b) => b[1] - a[1]); if (w.length > 4) w.length = 4;
      let s = 0; for (const e of w) s += e[1];
      for (let j = 0; j < 4; j++) { si[i * 4 + j] = w[j] ? w[j][0] : 0; sw[i * 4 + j] = w[j] ? w[j][1] / s : 0; }
      cnt++;
    }
  }
  return cnt;
}
// 피부 가까이 있는 근육의 뼈 가중치를 바로 위 피부와 같게 맞춤 (자세를 바꿔도 근육이 피부를 뚫고 나오지 않게)
function muscleXfer(acc, geo, skip, skip2 = null) {
  const n = acc.n, pos = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  { let o = 0, o4 = 0; for (const q of acc.parts) { pos.set(q.pos, o); si.set(q.si, o4); sw.set(q.sw, o4); o += q.pos.length; o4 += q.si.length; } }
  const C = 0.012, key = (x, y, z) => ((Math.floor(x / C) + 128) * 512 + (Math.floor(y / C) + 64)) * 256 + (Math.floor(z / C) + 128);
  const ks = new Int32Array(n), order = new Int32Array(n);
  for (let i = 0; i < n; i++) { ks[i] = i >= skip[0] && i < skip[1] ? -1 : key(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); order[i] = i; }
  order.sort((a, b) => ks[a] - ks[b]);
  const start = new Map(); for (let j = 0; j < n; j++) { const k = ks[order[j]]; if (k >= 0 && (j === 0 || ks[order[j - 1]] !== k)) start.set(k, j); }
  const C2 = 0.024, ks2 = new Int32Array(n), order2a = new Int32Array(n);
  for (let i = 0; i < n; i++) { ks2[i] = ks[i] < 0 ? -1 : ((Math.floor(pos[i * 3] / C2) + 128) * 512 + (Math.floor(pos[i * 3 + 1] / C2) + 64)) * 256 + (Math.floor(pos[i * 3 + 2] / C2) + 128); order2a[i] = i; }
  order2a.sort((a, b) => ks2[a] - ks2[b]);
  const start2 = new Map(); for (let j = 0; j < n; j++) { const k = ks2[order2a[j]]; if (k >= 0 && (j === 0 || ks2[order2a[j - 1]] !== k)) start2.set(k, j); }
  const P = geo.attributes.position.array, A = geo.attributes.skinIndex.array, Wt = geo.attributes.skinWeight.array, m = P.length / 3, mp = new Map(), w = [];
  let cnt = 0, nT = 0; const aW = new Float64Array(65536), tch = new Int32Array(65536);   // 뼈 번호별 누적 (Map 대신)
  for (let v = 0; v < m; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C);
    let best = -1, bd = 9; const s2 = skip2 && y > 0.07;
    // 가장 가까운 피부 정점: 1.2cm 격자 R=1 → R=2 (바깥 고리) → 2.4cm 격자 R=2 (4.8cm까지)
    const scan = (st, kk, oo, CC, R, inner) => { const qx = Math.floor(x / CC), qy = Math.floor(y / CC), qz = Math.floor(z / CC);
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) {
        if (inner >= 0 && Math.abs(a) <= inner && Math.abs(b) <= inner && Math.abs(c) <= inner) continue;
        const ex = a > 0 ? (qx + a) * CC - x : a < 0 ? x - (qx + a + 1) * CC : 0, ey = b > 0 ? (qy + b) * CC - y : b < 0 ? y - (qy + b + 1) * CC : 0, ez = c > 0 ? (qz + c) * CC - z : c < 0 ? z - (qz + c + 1) * CC : 0;
        if (ex * ex + ey * ey + ez * ez >= bd) continue;   // 이 칸은 지금까지 찾은 것보다 멀다
        const j0 = st.get(((qx + a + 128) * 512 + (qy + b + 64)) * 256 + (qz + c + 128)); if (j0 === undefined) continue;
        const k0 = kk[oo[j0]];
        for (let j = j0; j < n && kk[oo[j]] === k0; j++) { const q = oo[j]; if (s2 && q >= skip2[0] && q < skip2[1]) continue; const dx = pos[q * 3] - x, dy = pos[q * 3 + 1] - y, dz = pos[q * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = q; } } } };
    scan(start, ks, order, C, 1, -1);
    if (bd > C * C) { scan(start, ks, order, C, 2, 1); if (bd > 4 * C * C) scan(start2, ks2, order2a, C2, 2, -1); }
    if (best < 0) continue;
    const k = sm(0.07, 0.04, Math.sqrt(bd)); if (k <= 0) continue;
    // 가장 가까운 한 점 대신 둘레 피부 정점들의 가중치를 거리로 섞음 (가중치가 빨리 바뀌는 곳에서 어긋나지 않게)
    const d0 = Math.sqrt(bd), rr = d0 + 0.008, rr2 = rr * rr, RC = d0 > 0.016 ? -1 : Math.ceil(rr / C);   // 깊은 정점은 가장 가까운 한 점만
    let ws = 0; nT = 0;
    if (RC < 0) { ws = 1; for (let jj = 0; jj < 4; jj++) { const b = si[best * 4 + jj], x2 = sw[best * 4 + jj]; if (x2 > 1e-5) { if (!aW[b]) tch[nT++] = b; aW[b] += x2; } } }
    for (let a = -RC; a <= RC; a++) for (let b = -RC; b <= RC; b++) for (let c = -RC; c <= RC; c++) {
      const ex = a > 0 ? (cx + a) * C - x : a < 0 ? x - (cx + a + 1) * C : 0, ey = b > 0 ? (cy + b) * C - y : b < 0 ? y - (cy + b + 1) * C : 0, ez = c > 0 ? (cz + c) * C - z : c < 0 ? z - (cz + c + 1) * C : 0;
      if (ex * ex + ey * ey + ez * ez > rr2) continue;
      const j0 = start.get(((cx + a + 128) * 512 + (cy + b + 64)) * 256 + (cz + c + 128)); if (j0 === undefined) continue;
      const k0 = ks[order[j0]];
      for (let j = j0; j < n && ks[order[j]] === k0; j++) { const q = order[j]; if (s2 && q >= skip2[0] && q < skip2[1]) continue; const dx = pos[q * 3] - x, dy = pos[q * 3 + 1] - y, dz = pos[q * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d > rr2) continue; const g = 1 - (Math.sqrt(d) - d0) / 0.008; ws += g;
        for (let jj = 0; jj < 4; jj++) { const x2 = sw[q * 4 + jj] * g; if (x2 > 1e-5) { const b = si[q * 4 + jj]; if (!aW[b]) tch[nT++] = b; aW[b] += x2; } } }
    }
    if (!ws) { for (let t = 0; t < nT; t++) aW[tch[t]] = 0; continue; }
    mp.clear();
    for (let j = 0; j < 4; j++) { const b = A[v * 4 + j], x2 = Wt[v * 4 + j] * (1 - k); if (x2 > 1e-4) mp.set(b, (mp.get(b) || 0) + x2); }
    for (let t = 0; t < nT; t++) { const b = tch[t]; mp.set(b, (mp.get(b) || 0) + aW[b] / ws * k); aW[b] = 0; }
    w.length = 0; for (const e of mp) w.push(e); w.sort((a, b) => b[1] - a[1]); if (w.length > 4) w.length = 4;
    let s = 0; for (const e of w) s += e[1];
    for (let j = 0; j < 4; j++) { A[v * 4 + j] = w[j] ? w[j][0] : 0; Wt[v * 4 + j] = w[j] ? w[j][1] / s : 0; }
    cnt++;
  }
  geo.attributes.skinIndex.needsUpdate = true; geo.attributes.skinWeight.needsUpdate = true;
  return cnt;
}
// 덮은 뒤에도 피부 밖으로 남은 근육 정점은 피부 안쪽으로 당김 (머리·몸 피부가 겹치는 뒷목 주름 등)
function tuckIn(acc, geo, skip, zone, gap = 0.0006, maxT = 0.01, farF = null) {
  const n = acc.n, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  { let o = 0; for (const q of acc.parts) { pos.set(q.pos, o); nor.set(q.nor, o); o += q.pos.length; } }
  const C = 0.01, key = (x, y, z) => ((Math.floor(x / C) + 128) * 512 + (Math.floor(y / C) + 64)) * 256 + (Math.floor(z / C) + 128);
  const ks = new Int32Array(n), order = new Int32Array(n);
  for (let i = 0; i < n; i++) { ks[i] = i >= skip[0] && i < skip[1] ? -1 : key(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); order[i] = i; }
  order.sort((a, b) => ks[a] - ks[b]);
  const start = new Map(); for (let j = 0; j < n; j++) { const k = ks[order[j]]; if (k >= 0 && (j === 0 || ks[order[j - 1]] !== k)) start.set(k, j); }
  const P = geo.attributes.position.array, m = P.length / 3;
  let cnt = 0;
  for (let v = 0; v < m; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (!zone(x, y, z)) continue;
    const cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C), R = farF && farF(x, y, z) ? 3 : 1, mT = R > 1 ? 0.03 : maxT;
    let best = -1, bd = (R * C) ** 2;
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) {
      const k = ((cx + a + 128) * 512 + (cy + b + 64)) * 256 + (cz + c + 128), j0 = start.get(k); if (j0 === undefined) continue;
      for (let j = j0; j < n && ks[order[j]] === k; j++) { const q = order[j], dx = pos[q * 3] - x, dy = pos[q * 3 + 1] - y, dz = pos[q * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = q; } }
    }
    if (best < 0) continue;
    const nx = nor[best * 3], ny = nor[best * 3 + 1], nz = nor[best * 3 + 2];
    const t = (x - pos[best * 3]) * nx + (y - pos[best * 3 + 1]) * ny + (z - pos[best * 3 + 2]) * nz + (typeof gap === 'function' ? gap(x, y, z) : gap);
    if (t <= 0 || t > mT) continue;
    P[v * 3] -= nx * t; P[v * 3 + 1] -= ny * t; P[v * 3 + 2] -= nz * t; cnt++;
  }
  if (cnt) { geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere(); }
  return cnt;
}
function coverPush(acc, covers, skip, gapF, mask = null, iters = 90, hashSkip = skip, far = null) {
  const n = acc.n, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  { let o = 0; for (const q of acc.parts) { pos.set(q.pos, o); nor.set(q.nor, o); o += q.pos.length; } }
  const sk = (i) => i >= skip[0] && i < skip[1], hs = (i) => i >= hashSkip[0] && i < hashSkip[1];
  // 피부 정점 격자 (1cm 칸, 정렬된 칸 번호 → 정점 목록)
  const C = 0.01, key = (x, y, z) => ((Math.floor(x / C) + 128) * 512 + (Math.floor(y / C) + 64)) * 256 + (Math.floor(z / C) + 128);
  const ks = new Int32Array(n), order = new Int32Array(n);
  for (let i = 0; i < n; i++) { ks[i] = hs(i) ? -1 : key(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); order[i] = i; }
  order.sort((a, b) => ks[a] - ks[b]);
  const start = new Map(); for (let j = 0; j < n; j++) { const k = ks[order[j]]; if (k >= 0 && (j === 0 || ks[order[j - 1]] !== k)) start.set(k, j); }
  const need = new Float32Array(n), CAND = new Int32Array(256); let hitN = 0;
  for (const g of covers) {
    const P = g.attributes.position.array, m = P.length / 3;
    for (let v = 0; v < m; v++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C);
      // 가장 가까운 피부 정점 (귀 정점은 따로: 귀 연골은 귀 피부에, 귀 밑 근육은 머리 피부에 맞춤) + 반경 4mm 안 후보 (겹친 그물 둘 다 밀리게)
      let best = -1, bd = C * C, bestN = -1, bdN = C * C, nc = 0;
      // 1cm 안에 피부가 없으면 (발목 뒤 · 겨드랑이 뒤처럼 근육이 피부 밖으로 멀리 나온 곳) 3cm 까지 넓혀 찾음
      const RF = far && far(x, y, z) ? 3 : 1;
      for (let R = 1; R <= RF; R += 2) {
        if (R > 1) { if (best >= 0) break; bd = bdN = 0.03 * 0.03; }
        for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) {
          if (R > 1 && Math.abs(a) <= 1 && Math.abs(b) <= 1 && Math.abs(c) <= 1) continue;
          const k = ((cx + a + 128) * 512 + (cy + b + 64)) * 256 + (cz + c + 128), j0 = start.get(k); if (j0 === undefined) continue;
          for (let j = j0; j < n && ks[order[j]] === k; j++) { const q = order[j], dx = pos[q * 3] - x, dy = pos[q * 3 + 1] - y, dz = pos[q * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
            if (d < bd) { bd = d; best = q; } if (!sk(q) && d < bdN) { bdN = d; bestN = q; } if (d < 1.6e-5 && nc < CAND.length) CAND[nc++] = q; }
        }
      }
      if (best < 0) continue;
      if (sk(best)) { if (bestN < 0 || Math.sqrt(bdN) > Math.sqrt(bd) + 0.003) continue; best = bestN; }   // 귀 연골 → 무시
      if (mask && !mask(pos[best * 3], pos[best * 3 + 1], pos[best * 3 + 2])) continue;
      const bnx = nor[best * 3], bny = nor[best * 3 + 1], bnz = nor[best * 3 + 2];
      const push = (q) => { const t = (x - pos[q * 3]) * nor[q * 3] + (y - pos[q * 3 + 1]) * nor[q * 3 + 1] + (z - pos[q * 3 + 2]) * nor[q * 3 + 2] + gapF(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]);
        if (t > need[q]) { if (!need[q]) hitN++; need[q] = Math.min(t, 0.03); } };
      push(best);
      for (let i = 0; i < nc; i++) { const q = CAND[i]; if (q === best || sk(q) || nor[q * 3] * bnx + nor[q * 3 + 1] * bny + nor[q * 3 + 2] * bnz < 0.6) continue; push(q); }
    }
  }
  if (!hitN) return 0;
  // 이웃 (CSR)
  const deg = new Int32Array(n + 1);
  for (const q of acc.parts) for (const i of q.idx) deg[i + 1] += 2;
  for (let i = 0; i < n; i++) deg[i + 1] += deg[i];
  const NB = new Int32Array(deg[n]), fill = deg.slice(0, n);
  for (const q of acc.parts) { const I = q.idx; for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + (e + 1) % 3]; NB[fill[a]++] = b; NB[fill[b]++] = a; } }
  // 공간 격자(8mm)에 필요량을 모아 한 칸 넓히고 흐림 → 모든 피부 정점(겹친 머리 · 몸 그물 포함)이 같은 매끈한 값을 읽음
  //   칸마다 밀어야 할 방향(법선 합)도 모아, 반대쪽을 보는 피부(겨드랑이 · 사타구니 맞은편)는 밀지 않음
  const H = 0.008, gk = (i, j, k) => ((i + 256) * 1024 + (j + 128)) * 512 + (k + 256);
  let G = new Map();
  for (let i = 0; i < n; i++) if (need[i] > 0) {
    const ci = Math.round(pos[i * 3] / H), cj = Math.round(pos[i * 3 + 1] / H), ck = Math.round(pos[i * 3 + 2] / H), key = gk(ci, cj, ck);
    let e = G.get(key); if (!e) G.set(key, e = [0, 0, 0, 0, ci, cj, ck]);
    e[0] = Math.max(e[0], need[i]); e[1] += nor[i * 3] * need[i]; e[2] += nor[i * 3 + 1] * need[i]; e[3] += nor[i * 3 + 2] * need[i];
  }
  const cell = (M, i, j, k) => { const key = gk(i, j, k); let e = M.get(key); if (!e) M.set(key, e = [0, 0, 0, 0, i, j, k]); return e; };
  { const M = new Map(); for (const e of G.values()) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const f = cell(M, e[4] + a, e[5] + b, e[6] + c); if (e[0] > f[0]) f[0] = e[0]; f[1] += e[1]; f[2] += e[2]; f[3] += e[3]; }
    G = M; }
  for (let rep = 0; rep < 2; rep++) for (let ax = 0; ax < 3; ax++) {
    const M = new Map();
    for (const e of G.values()) for (let d = -1; d <= 1; d++) { const w = d ? 0.25 : 0.5, f = cell(M, e[4] + (ax === 0 ? d : 0), e[5] + (ax === 1 ? d : 0), e[6] + (ax === 2 ? d : 0)); for (let q = 0; q < 4; q++) f[q] += e[q] * w; }
    G = M;
  }
  let D = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (sk(i)) continue;
    const fx = pos[i * 3] / H, fy = pos[i * 3 + 1] / H, fz = pos[i * 3 + 2] / H, i0 = Math.floor(fx), j0 = Math.floor(fy), k0 = Math.floor(fz), u = fx - i0, v = fy - j0, t = fz - k0;
    let val = 0, nx = 0, ny = 0, nz = 0, any = false;
    for (let c = 0; c < 8; c++) { const e = G.get(gk(i0 + (c & 1), j0 + ((c >> 1) & 1), k0 + (c >> 2))); if (!e) continue; any = true;
      const w = (c & 1 ? u : 1 - u) * ((c >> 1) & 1 ? v : 1 - v) * (c >> 2 ? t : 1 - t); val += e[0] * w; nx += e[1] * w; ny += e[2] * w; nz += e[3] * w; }
    if (!any) { D[i] = need[i]; continue; }
    const l = Math.hypot(nx, ny, nz), al = l > 1e-12 ? (nx * nor[i * 3] + ny * nor[i * 3 + 1] + nz * nor[i * 3 + 2]) / l : 0;
    D[i] = Math.max(need[i], val * clamp(al * 2, 0, 1));
  }
  // 그물 위에서 조금 더 고르기 (필요량 아래로는 안 내려감)
  const T = new Float32Array(n);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < n; i++) { const c = deg[i + 1] - deg[i]; if (!c || sk(i)) { T[i] = D[i]; continue; } let s = 0; for (let k = deg[i]; k < deg[i + 1]; k++) s += D[NB[k]]; T[i] = Math.max(need[i], 0.5 * D[i] + 0.5 * s / c); }
    D.set(T);
  }
  for (let i = 0; i < n; i++) if (D[i] > 1e-6 && !sk(i)) for (let k = 0; k < 3; k++) pos[i * 3 + k] += nor[i * 3 + k] * D[i];
  // 민 곳은 법선 다시 (면 법선 합)
  const fn = new Float32Array(n * 3);
  for (const q of acc.parts) { const I = q.idx; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    if (!(D[I[t]] > 1e-6 || D[I[t + 1]] > 1e-6 || D[I[t + 2]] > 1e-6)) continue;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const w of [a, b, c]) { fn[w] += nx; fn[w + 1] += ny; fn[w + 2] += nz; } } }
  for (let i = 0; i < n; i++) { if (!(D[i] > 1e-6) || sk(i)) continue; const l = Math.hypot(fn[i * 3], fn[i * 3 + 1], fn[i * 3 + 2]); if (l < 1e-12) continue;
    const nx = fn[i * 3] / l, ny = fn[i * 3 + 1] / l, nz = fn[i * 3 + 2] / l; if (nx * nor[i * 3] + ny * nor[i * 3 + 1] + nz * nor[i * 3 + 2] < 0) continue; nor[i * 3] = nx; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = nz; }
  { let o = 0; for (const q of acc.parts) { const L = q.pos.length; q.pos.set(pos.subarray(o, o + L)); q.nor.set(nor.subarray(o, o + L));
    if (globalThis.__coverDbg) for (let i = 0; i < L / 3; i++) { const d = D[o / 3 + i]; if (d > 1e-5) { const k = Math.min(1, d / 0.004); q.col[i * 3] = 1; q.col[i * 3 + 1] *= 1 - k; q.col[i * 3 + 2] *= 1 - k; } }
    o += L; } }
  return hitN;
}

export function skinLayer(X, acc) {
  const { P, D, B, hc, zc, kw, K, shape } = X, { baseE, blendW, S, samples } = shape;
  const t0 = performance.now(), tm = {};
  const TONE = C(0xc08a6c);   // 볕에 그은 중간 피부색
  const XH = Math.max(Math.abs(S.L.h.x), Math.abs(S.R.h.x));

  // ── 근육 부피 ──
  const MF = bulkField(samples, [-XH - 0.04, 0.04, -0.24], [XH + 0.04, hc.y + 0.02, 0.26], 0.009);
  tm.bulk = performance.now() - t0;

  // ── 피하 지방 두께 ──
  const fat = (x, y, z) => {
    const o = S[x < 0 ? 'L' : 'R'];
    let f = 0.0042;
    f += 0.0022 * sm(1.46, 1.5, y) * sm(hc.y - 0.07, hc.y - 0.1, y) * sm(0.09, 0.06, Math.abs(x));   // 목 피하 (목 근육 · 후두가 울퉁불퉁 비치지 않게)
    const g = o.glute.sd(x, y, z); if (g < 0.05) f += 0.0065 * sm(0.05, 0.0, g) * sm(zc(y) + 0.01, zc(y) + 0.06, z) * sm(1.03, 0.97, y);   // 엉덩이 (뒤쪽만)
    if (z < zc(y) - 0.03) f += 0.0028 * sm(0.96, 1.03, y) * sm(1.21, 1.1, y) * sm(0.14, 0.05, Math.abs(x));             // 아랫배
    return f;
  };
  const tuck0 = hc.y - 0.12, tuck1 = hc.y - 0.05;
  // 빗장뼈: 피부 바로 밑에 있어 도드라짐 (근육 부피가 끊기는 곳을 메워 가슴 위 턱이 생기지 않게)
  const CLAV = {};
  for (const s of ['L', 'R']) {
    const pts = new THREE.CatmullRomCurve3(D[`Clavicle_${s}`].shape.map(q => q.clone())).getPoints(28);
    const lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9); for (const q of pts) { lo.min(q); hi.max(q); }
    CLAV[s] = { pts, lo: lo.subScalar(0.05), hi: hi.addScalar(0.05), b: B(`anat_Clavicle_${s}`) };
  }
  const clavD = (x, y, z) => {
    const c = CLAV[x < 0 ? 'L' : 'R'];
    if (x < c.lo.x || x > c.hi.x || y < c.lo.y || y > c.hi.y || z < c.lo.z || z > c.hi.z) return 1;
    let d = 1; const n = c.pts.length - 1;
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, r = (t) => 0.0064 * (1 + 0.45 * Math.max(1 - sm(0, 0.16, t), sm(0.84, 1, t)));
      d = Math.min(d, capR(x, y, z, c.pts[i], c.pts[i + 1], r(t0), r(t1))); }
    return d;
  };
  const body0 = (x, y, z) => {
    const d = baseE(x, y, z);
    if (d > 0.08) return d - 0.01;
    const tk = sm(tuck0, tuck1, y);
    const e = d - MF(x, y, z) * (1 - tk) - fat(x, y, z) + 0.016 * tk + 0.002 * sm(hc.y - 0.14, hc.y - 0.1, y);
    const c = clavD(x, y, z);
    return c < 0.07 ? smin(e, c - 0.0045, 0.034) : e;   // 빗장뼈: 넓게 섞어 도드라지되 날카로운 능선은 아니게
  };
  // 젖꼭지 · 배꼽 자리: 앞에서 광선으로 표면 찾기
  const front = (x, y) => { let z = zc(y) - 0.3; for (let i = 0; i < 200; i++) { const d = body0(x, y, z); if (d < 2e-4) break; z += Math.max(d * 0.85, 2e-4); } return z; };
  const NIP = [-1, 1].map(sx => { const x = sx * 0.098 * kw(1.35), y = 1.352; return V(x, y, front(x, y)); });
  const NAV = V(0, 1.088, front(0, 1.088));
  const bodyD = (x, y, z) => {
    let d = body0(x, y, z);
    for (const n of NIP) { const r = hyp3(x - n.x, y - n.y, z - n.z); if (r < 0.02) d = smin(d, r - 0.0026, 0.003); }
    const r = hyp3(x - NAV.x, (y - NAV.y) * 0.85, z - NAV.z + 0.0012); if (r < 0.02) d = smax(d, -(r - 0.0056), 0.0025);
    return d;
  };

  // ── 손 ──
  const FN = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'], FS = [1.18, 1, 1.04, 0.96, 0.84];
  const HAND = {};
  for (const s of ['L', 'R']) {
    const o = S[s], Sd = o.Sd, h = o.h, an = (b) => B(`anat_${b}_${s}`);
    const F = P[Sd + 'HandMiddle1'].clone().sub(h).normalize(), T0 = P[Sd + 'HandIndex1'].clone().sub(P[Sd + 'HandPinky1']); T0.addScaledVector(F, -T0.dot(F)).normalize();
    const Dd = V().crossVectors(F, T0).normalize(); if (Dd.y < 0) Dd.negate();
    const pa = h.clone().addScaledVector(F, 0.004).addScaledVector(Dd, -0.002), pb = P[Sd + 'HandMiddle1'].clone().addScaledVector(F, -0.012).addScaledVector(Dd, -0.002);
    const fingers = FN.map((nm, i) => {
      const J = [1, 2, 3, 4].map(n => P[Sd + 'Hand' + nm + n].clone());
      const dir = J[3].clone().sub(J[2]).normalize();
      const rs = (i === 0 ? [0.0145, 0.0118, 0.0102, 0.0088] : [0.0098, 0.0089, 0.0079, 0.0068]).map(r => r * (i === 0 ? 1 : FS[i]));
      J[3].addScaledVector(dir, -rs[3] * 0.75);
      const bones = i === 0 ? ['Metacarpal1', 'HandProx1', 'HandDist1'] : ['HandProx' + (i + 1), 'HandMid' + (i + 1), 'HandDist' + (i + 1)];
      return { J, rs, bones: bones.map(an), dir };
    });
    const lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9);
    for (const f of fingers) for (const p of f.J) { lo.min(p); hi.max(p); }
    lo.min(h); hi.max(h); lo.subScalar(0.028); hi.addScalar(0.028);
    if (o.sx < 0) hi.x = -(Math.abs(h.x) - 0.032); else lo.x = Math.abs(h.x) - 0.032;
    HAND[s] = { h, F, T0, Dd, pa, pb, fingers, lo, hi, W: o.W.fa };
  }
  const palmD = (H, x, y, z) => {
    const [d0, t] = segT(x, y, z, H.pa, H.pb), ax = H.pa.x + (H.pb.x - H.pa.x) * t, ay = H.pa.y + (H.pb.y - H.pa.y) * t, az = H.pa.z + (H.pb.z - H.pa.z) * t;
    const ox = x - ax, oy = y - ay, oz = z - az, w = ox * H.T0.x + oy * H.T0.y + oz * H.T0.z, th = ox * H.Dd.x + oy * H.Dd.y + oz * H.Dd.z;
    const r2 = mix(0.03, 0.042, t), r1 = mix(0.0155, 0.0135, t) * (th < 0 ? 1.08 : 1);
    const k0 = Math.hypot(w / r2, th / r1), k1 = Math.hypot(w / (r2 * r2), th / (r1 * r1)), de = k1 > 1e-12 ? k0 * (k0 - 1) / k1 : -r1;
    const along = (x - H.pa.x) * H.F.x + (y - H.pa.y) * H.F.y + (z - H.pa.z) * H.F.z, len = H.pa.distanceTo(H.pb);
    const over = Math.max(0, along - len, -along);
    return over > 0 ? Math.hypot(Math.max(de, 0), over) : de;
  };
  const fingerD = (f, x, y, z) => { let d = 1e9; for (let j = 0; j < 3; j++) d = Math.min(d, capR(x, y, z, f.J[j], f.J[j + 1], f.rs[j], f.rs[j + 1])); return d; };
  const handD = (H, x, y, z) => {
    let d = palmD(H, x, y, z);
    d = smin(d, fingerD(H.fingers[0], x, y, z), 0.014);
    let dF = 1e9; for (let i = 1; i < 5; i++) dF = Math.min(dF, fingerD(H.fingers[i], x, y, z));
    return smin(d, dF, 0.007);
  };

  // ── 발 ──
  const FOOT = {};
  for (const s of ['L', 'R']) {
    const o = S[s], Sd = o.Sd, ft = o.ft, tb = P[Sd + 'ToeBase'], an = (b) => B(`anat_${b}_${s}`);
    const fw = tb.clone().sub(ft).setY(0).normalize(), lat = V(-fw.z, 0, fw.x); if (lat.x * o.sx < 0) lat.negate();
    const O = V(ft.x, 0, ft.z), aT = tb.clone().sub(O).dot(fw);
    const toes = [1, 2, 3, 4, 5].map(i => {
      const names = i === 1 ? ['Prox', 'Dist'] : ['Prox', 'Mid', 'Dist'], ds = names.map(n => D[`Foot${n}${i}_${s}`]);
      const J = [ds[0].head.clone(), ...ds.map(d => d.tail.clone())], r0 = i === 1 ? 0.0118 : 0.0078 * (i === 5 ? 0.86 : 1), r1 = r0 * 0.88;
      const dir = J[J.length - 1].clone().sub(J[J.length - 2]).normalize(); J[J.length - 1].addScaledVector(dir, -r1 * 0.7);
      J[0].addScaledVector(dir, -0.012);
      return { J, r0, r1, bones: names.map(n => an(`Foot${n}${i}`)) };
    });
    const corners = []; for (const a of [-0.1, aT + 0.09]) for (const b of [-0.065, 0.065]) corners.push(O.clone().addScaledVector(fw, a).addScaledVector(lat, b));
    const lo = V(1e9, -0.004, 1e9), hi = V(-1e9, 0.17, -1e9); for (const c of corners) { lo.x = Math.min(lo.x, c.x); lo.z = Math.min(lo.z, c.z); hi.x = Math.max(hi.x, c.x); hi.z = Math.max(hi.z, c.z); }
    // 발 뼈 부피 (발등이 뼈를 덮도록): 목말뼈 · 발배뼈 · 쐐기뼈 · 입방뼈 · 발허리뼈
    const fb = [['Talus', 0.014, 0.013], ['Navicular', 0.012, 0.012], ['CuneiformMed', 0.011, 0.011], ['CuneiformInt', 0.011, 0.011], ['CuneiformLat', 0.011, 0.011], ['Cuboid', 0.012, 0.012],
      ...[1, 2, 3, 4, 5].map(i => [`Metatarsal${i}`, i === 1 ? 0.0115 : 0.0085, i === 1 ? 0.0105 : 0.0075])].map(([n, r0, r1]) => { const d = D[`${n}_${s}`]; return d ? [d.head.clone(), d.tail.clone(), r0, r1] : null; }).filter(Boolean);
    fb.push([ft.clone().add(V(0, 0.1, 0.05)), ft.clone().add(V(0, -0.05, 0.056)), 0.012, 0.014]);   // 아킬레스힘줄 (발목 뒤가 움푹 꺼지지 않게)
    FOOT[s] = { o, O, fw, lat, aT, toes, fb, lo, hi, talus: an('Talus'), fore: an('FootProx3') };
  }
  const footD = (Fo, x, y, z) => {
    const px = x - Fo.O.x, pz = z - Fo.O.z, a = px * Fo.fw.x + pz * Fo.fw.z, b = px * Fo.lat.x + pz * Fo.lat.z, c = y, aT = Fo.aT;
    let d = ell(a + 0.05, b, c - 0.036, 0.036, 0.031, 0.037);                                    // 발꿈치
    d = smin(d, ell(a - 0.025, b - 0.003, c - 0.044, 0.065, 0.035, 0.042), 0.03);                // 발등 · 중간
    d = smin(d, ell(a - (aT - 0.04), b - 0.003, c - 0.03, 0.055, 0.043, 0.028), 0.03);          // 앞발
    d = smin(d, ell(a - (aT - 0.004), b - 0.005, c - 0.022, 0.026, 0.047, 0.022), 0.02);        // 발볼
    d = smin(d, capR(a, b, c, V(0, 0, 0.15), V(0.004, 0, 0.07), 0.032, 0.034), 0.03);           // 발목
    d = smin(d, hyp3(a + 0.004, b + 0.026, c - 0.112) - 0.011, 0.012);                           // 안쪽 복사뼈
    d = smin(d, hyp3(a + 0.012, b - 0.03, c - 0.1) - 0.0105, 0.012);                             // 가쪽 복사뼈
    if (c > 0.03) d = smin(d, Fo.o.sh.sd(x, y, z) - 0.0025, 0.02);   // 정강이 바탕 (발목 뒤 깊은 근육 끝을 덮음)
    if (Fo.fb) { let dB = 1e9; for (const [p0, p1, r0, r1] of Fo.fb) dB = Math.min(dB, capR(x, y, z, p0, p1, r0, r1)); d = smin(d, dB, 0.014); }
    let dT = 1e9;
    for (const t of Fo.toes) for (let j = 0; j < t.J.length - 1; j++) dT = Math.min(dT, capR(x, y, z, t.J[j], t.J[j + 1], j ? t.r1 : t.r0, t.r1));
    d = smin(d, dT, 0.007);
    d = smax(d, -ell(a - 0.035, b + 0.05, c, 0.055, 0.024, 0.014), 0.01);                       // 안쪽 아치
    return smax(d, 0.0025 - c, 0.005);                                                          // 발바닥
  };

  // ── 전체 피부 거리장 ──
  const skinF = (x, y, z) => {
    let d = bodyD(x, y, z);
    if (Math.abs(x) > XH - 0.06) { const H = HAND[x < 0 ? 'L' : 'R']; d = smin(d, handD(H, x, y, z), 0.01); }
    if (y < 0.2) { const Fo = FOOT[x < 0 ? 'L' : 'R']; d = smin(d, footD(Fo, x, y, z), 0.012); }
    return d;
  };

  // ── 색 ──
  const col = (v) => {
    const x = v.x, y = v.y, z = v.z, ax = Math.abs(x), o = S[x < 0 ? 'L' : 'R'];
    let c = TONE.clone().multiplyScalar(0.975 + 0.035 * wav(x, y, z, 2.2));
    c.lerp(C(0xc98274), 0.18 * (sm(0.07, 0.02, hyp3(x - o.k.x, y - o.k.y, z - o.k.z)) + sm(0.05, 0.015, hyp3(x - o.f.x, y - o.f.y, z - o.f.z))));   // 무릎 · 팔꿈치
    for (const n of NIP) { const r = hyp3(x - n.x, y - n.y, z - n.z); if (r < 0.017) c.lerp(C(0xa8695a), 0.75 * sm(0.0165, 0.012, r)).lerp(C(0x925548), sm(0.005, 0.0025, r) * 0.6); }
    { const r = hyp3(x - NAV.x, y - NAV.y, z - NAV.z); if (r < 0.009) c.lerp(C(0x8c5a48), 0.5 * sm(0.009, 0.003, r)); }
    // 속옷 (짧은 사각)
    if (y < 1.05 && y > 0.75 && ax < 0.26) {
      const zf = z - zc(y), yt = 1.0 + 0.012 * sm(0, 0.08, zf), yl = 0.79 + 0.035 * sm(0.03, 0.17, ax) - 0.012 * sm(-0.02, 0.06, zf);
      const inB = sm(yt + 0.004, yt - 0.004, y) * sm(yl - 0.005, yl + 0.005, y);   // 경계를 조금 넓혀 꼭짓점 간격(모바일 ×1.3)에서도 톱니 줄임
      if (inB > 0) {
        const band = sm(yt - 0.014, yt - 0.01, y);
        c.lerp(C(0x2c3036).multiplyScalar(0.92 + 0.12 * Math.abs(wav(x, y, z, 6))).lerp(C(0x454a52), band * 0.8), inB);
      }
    }
    // 손: 손바닥 밝게, 손톱
    if (ax > XH - 0.04) {
      const H = HAND[x < 0 ? 'L' : 'R'], q = v.clone().sub(H.h), pd = q.dot(H.Dd);
      c.lerp(C(0xe0ae98), 0.45 * sm(-0.002, -0.009, pd) * sm(-0.01, 0.01, q.dot(H.F)));
      for (const f of H.fingers) {
        const a = f.J[2], b = f.J[3], [dd, t] = segT(x, y, z, a, b);
        if (dd > 0.02 || t < 0.35) continue;
        const ax_ = a.clone().lerp(b, t), up = v.clone().sub(ax_).dot(H.Dd) / f.rs[3];
        c.lerp(C(0xe9c6b8), 0.85 * sm(0.35, 0.55, t) * sm(0.25, 0.55, up));
      }
    }
    // 발: 발바닥 밝게, 발톱
    if (y < 0.12) {
      const Fo = FOOT[x < 0 ? 'L' : 'R'];
      c.lerp(C(0xe2b39e), 0.5 * sm(0.012, 0.004, y));
      for (const t of Fo.toes) { const n = t.J.length, [dd, tt] = segT(x, y, z, t.J[n - 2], t.J[n - 1]); if (dd < 0.02 && tt > 0.3 && y > t.J[n - 1].y + t.r1 * 0.3) c.lerp(C(0xe6c2b2), 0.8 * sm(0.3, 0.6, tt)); }
    }
    return c;
  };

  // ── 가중치 (손 · 발은 뼈마디까지 거리로 섞음) ──
  const handW = (p) => {
    const H = HAND[p.x < 0 ? 'L' : 'R'], L = [[palmD(H, p.x, p.y, p.z), H.W(p)]];
    for (const f of H.fingers) for (let j = 0; j < 3; j++) L.push([capR(p.x, p.y, p.z, f.J[j], f.J[j + 1], f.rs[j], f.rs[j + 1]), [[f.bones[j], 1]]]);
    if (Math.abs(p.x) < Math.abs(H.h.x) + 0.004) return skinW(p);
    let m = 1e9; for (const [d] of L) m = Math.min(m, d);
    const out = []; for (const [d, W] of L) { const w = Math.exp(-(d - m) / 0.0035); if (w > 0.03) for (const [b, x] of W) out.push([b, x * w]); }
    return out;
  };
  const footW = (p) => {
    const Fo = FOOT[p.x < 0 ? 'L' : 'R'], a = (p.x - Fo.O.x) * Fo.fw.x + (p.z - Fo.O.z) * Fo.fw.z;
    if (p.y > 0.13) return skinW(p);
    const kf = sm(Fo.aT - 0.03, Fo.aT + 0.01, a), wl = sm(0.08, 0.13, p.y);
    const bodyW = [[Fo.talus, (1 - kf) * (1 - wl)], [Fo.fore, kf * (1 - wl)], ...Fo.o.W.sh(p).map(([b, x]) => [b, x * wl])];
    const L = [[footD({ ...Fo, toes: [] }, p.x, p.y, p.z), bodyW]];
    for (const t of Fo.toes) for (let j = 0; j < t.J.length - 1; j++) L.push([capR(p.x, p.y, p.z, t.J[j], t.J[j + 1], j ? t.r1 : t.r0, t.r1), [[t.bones[j], 1]]]);
    let m = 1e9; for (const [d] of L) m = Math.min(m, d);
    const out = []; for (const [d, W] of L) { const w = Math.exp(-(d - m) / 0.0035); if (w > 0.03) for (const [b, x] of W) out.push([b, x * w]); }
    return out;
  };

  // ── 그물: 몸 (손목 · 발목 겹침 구간은 살짝 안으로 → 고운 그물 밑에 숨음) ──
  let tt = performance.now();
  const xb = XH + 0.032;
  // 목 위쪽(머리 그물이 덮는 곳)만 잘라내고, 어깨 위는 몸 그물이 끝까지 덮음
  const YC = hc.y - 0.142, XC = 0.088;
  const inset = (x, y) => 0.0016 * (sm(XH - 0.032, XH + 0.032, Math.abs(x)) + sm(0.165, 0.105, y) + sm(hc.y - 0.162, hc.y - 0.15, y) * sm(0.1, 0.084, Math.abs(x)));
  const gBody = sparseNet((x, y, z) => skinF(x, y, z) + inset(x, y), [-xb, 0.105, -0.24], [xb, hc.y - 0.04, 0.26], 0.004 * LQ.q, 2.2, (x, y) => !(y > YC && Math.abs(x) < XC));
  // 가중치는 바탕 몸 표면 쪽으로 내려간 점에서 (피부 두께만큼 바깥이라 이음매가 날카로워지지 않게) + 더 부드럽게 섞음
  const skinW = (v) => { const d = baseE(v.x, v.y, v.z), e = 0.002;
    const gx = baseE(v.x + e, v.y, v.z) - baseE(v.x - e, v.y, v.z), gy = baseE(v.x, v.y + e, v.z) - baseE(v.x, v.y - e, v.z), gz = baseE(v.x, v.y, v.z + e) - baseE(v.x, v.y, v.z - e), gl = Math.hypot(gx, gy, gz) || 1;
    const k = Math.max(0, d) / gl, w = blendW(V(v.x - gx * k, v.y - gy * k, v.z - gz * k), 0.018);
    const c = clavD(v.x, v.y, v.z); if (c > 0.03) return w;
    const a = 0.7 * sm(0.03, 0.006, c) * sm(0.006, 0.03, Math.abs(v.x)), s = w.reduce((q, e) => q + e[1], 0) || 1;   // 빗장뼈 위 피부는 빗장뼈를 따라감
    return [...w.map(([b, x]) => [b, x / s * (1 - a)]), [CLAV[v.x < 0 ? 'L' : 'R'].b, a]]; };
  const R = X.skinRanges = {}, mark = (k, f) => { const a = acc.n; f(); R[k] = [a, acc.n]; };   // 옷(gearLayer)이 부위별로 고를 수 있게
  mark('body', () => acc.add(gBody, skinW, col));
  tm.body = performance.now() - tt; tt = performance.now();
  for (const s of ['L', 'R']) { const H = HAND[s]; mark('hand' + s, () => acc.add(sparseNet(skinF, H.lo.toArray(), H.hi.toArray(), 0.0018 * LQ.q, 2.2), handW, col)); }
  tm.hands = performance.now() - tt; tt = performance.now();
  for (const s of ['L', 'R']) { const Fo = FOOT[s]; mark('foot' + s, () => acc.add(sparseNet(skinF, Fo.lo.toArray(), Fo.hi.toArray(), 0.0025 * LQ.q, 2.2), footW, col)); }
  tm.feet = performance.now() - tt;
  // ── 머리 ──
  mark('head', () => { tm.head = headSkin(acc, X, { tone: TONE, bodyF: bodyD, bodyW: skinW, bodyCol: col }); });
  X.HAND = HAND; X.FOOT = FOOT; X.skinW = skinW;
  // ── 근육 · 뼈를 덮기: 실제 근육/뼈 메시가 피부 밖으로 나오거나 너무 가까운 곳은 피부를 밀어 올림 (조금의 틈을 둠) ──
  tt = performance.now();
  // 눈꺼풀 · 입술 둘레는 밀지 않음 (눈둘레근 · 입둘레근이 바로 밑에 있음), 귀 · 눈알도 제외
  const coverMask = (x, y, z) => { const lx = Math.abs(x - hc.x), ly = y - hc.y, lz = z - hc.z;
    if (hyp3(lx - 0.031, ly + 0.002, lz + 0.077) < 0.021) return false;
    if (lx < 0.017 && ly < -0.028 && ly > -0.052 && lz < -0.094) return false;   // 콧구멍 속
    return hyp3(lx / 1.5, ly + 0.0684, (lz + 0.09) * 0.8) > 0.013; };
  // 틈: 몸 1.6mm, 얼굴은 얇게 (피부 모양은 얼굴 조형이 정함 — 근육이 비치지만 않게)
  const coverGap = (x, y, z) => mix(0.0016, 0.0005, sm(hc.y - 0.175, hc.y - 0.135, y));
  // 귀 · 눈알은 밀지 않음. 귀는 격자에는 넣음 (근육 층의 귀 연골이 귀 둘레 피부를 밀지 않게)
  if (X.coverGeos && X.coverGeos.length) tm.coverN = coverPush(acc, X.coverGeos, [X.skinEar ? X.skinEar[0] : 0, R.head[1]], coverGap, coverMask, 24, [X.skinEar ? X.skinEar[1] : 0, R.head[1]],
    (x, y, z) => y < 0.3 || (Math.abs(x) > 0.13 && y > 1.28 && y < 1.5) || (z > hc.z + 0.03 && y > hc.y - 0.12 && y < hc.y - 0.01));   // 발 · 겨드랑이 · 뒤통수 밑
  tm.tCover = performance.now() - tt;
  if (X.boneGeo) { const PIN = new Map(); for (const sd of ['L', 'R']) { PIN.set(B(`anat_HipBone_${sd}`), (x, y, z) => y > 1.04 && z < zc(y) - 0.02 ? [0.03, 0.015] : 0); const f = S[sd].f; PIN.set(B(`anat_Ulna_${sd}`), (x, y, z) => hyp3(x - f.x, y - f.y, z - f.z) < 0.05 ? [0.045, 0.025] : 0); }
    tm.pinN = bonePin(acc, X.boneGeo, (b, x, y, z) => { const f = PIN.get(b); return f ? f(x, y, z) : false; }); }
  tm.tPin = performance.now() - tt;
  if (X.neckGeo) tm.xferN = muscleXfer(acc, X.neckGeo, [X.skinEar ? X.skinEar[0] : 0, X.skinEar ? X.skinEar[1] : 0], [R.footL[0], R.footR[1]]);
  tm.tXfer = performance.now() - tt;
  // 사타구니 안쪽 근육(모음근 이는곳 · 두덩)은 골반을 더 따라가게 — 달리기에서 허벅지가 접힐 때 주름 사이로 비치지 않게
  if (X.neckGeo) { const g = X.neckGeo, P = g.attributes.position.array, A = g.attributes.skinIndex.array, Wt = g.attributes.skinWeight.array, sac = B('anat_Sacrum'), fem = [B('anat_Femur_L'), B('anat_Femur_R')];
    const GF = 0.25;
    for (let v = 0; v < P.length / 3; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (!(Math.abs(x) < 0.1 && y > 0.8 && y < 0.96 && z < -0.02)) continue;
      const f = GF * sm(0.1, 0.07, Math.abs(x)) * sm(0.015, 0.032, Math.abs(x)) * sm(0.8, 0.83, y) * sm(0.96, 0.93, y); let mv = 0, js = -1;
      for (let j = 0; j < 4; j++) { if (fem.includes(A[v * 4 + j])) { const d = Wt[v * 4 + j] * f; Wt[v * 4 + j] -= d; mv += d; } if (A[v * 4 + j] === sac) js = j; }
      if (!mv) continue;
      if (js < 0) { let lo = 0; for (let j = 1; j < 4; j++) if (Wt[v * 4 + j] < Wt[v * 4 + lo]) lo = j; mv += Wt[v * 4 + lo]; A[v * 4 + lo] = sac; Wt[v * 4 + lo] = 0; js = lo;
        let s2 = 0; for (let j = 0; j < 4; j++) if (j !== js) s2 += Wt[v * 4 + j]; mv = 1 - s2; Wt[v * 4 + js] = mv; }
      else Wt[v * 4 + js] += mv; }
    g.attributes.skinIndex.needsUpdate = g.attributes.skinWeight.needsUpdate = true; }
  // 얼굴 앞쪽(입·눈 둘레)은 빼고 몸 전체
  if (X.neckGeo) tm.tuckN = tuckIn(acc, X.neckGeo, [X.skinEar ? X.skinEar[0] : 0, R.head[1]], (x, y, z) => !(y > hc.y - 0.13 && z < hc.z + 0.02), (x, y, z) => Math.abs(x) > 0.76 ? 0.012 : Math.abs(x) > 0.64 ? 0.006 : y < 0.13 && z > 0.05 ? 0.009 : Math.abs(x) > 0.09 && Math.abs(x) < 0.17 && y > 1.02 && y < 1.19 && z < -0.02 ? 0.012
    : Math.abs(x) > 0.06 && Math.abs(x) < 0.115 && y > 0.815 && y < 0.875 && z < -0.06 ? 0.009   // 샅고랑 (걷기에서 다리를 뒤로 뻗을 때)
    : Math.abs(x) > 0.015 && Math.abs(x) < 0.09 && y > 0.84 && y < 0.94 && z < -0.03 ? 0.006   // 사타구니 안쪽(모음근)
    : Math.abs(x) > 0.15 && Math.abs(x) < 0.23 && y > 1.36 && y < 1.44 && z > 0.03 ? 0.012 : 0.0006, 0.01, (x, y, z) => y < 0.25 || Math.abs(x) > 0.76 || (Math.abs(x) > 0.06 && Math.abs(x) < 0.115 && y > 0.815 && y < 0.875 && z < -0.06) || (Math.abs(x) > 0.09 && Math.abs(x) < 0.17 && y > 1.02 && y < 1.19 && z < -0.02) || (Math.abs(x) > 0.15 && Math.abs(x) < 0.23 && y > 1.36 && y < 1.44 && z > 0.03) || (z > hc.z + 0.03 && y > hc.y - 0.12 && y < hc.y - 0.01));
  tm.cover = performance.now() - tt;
  tm.all = performance.now() - t0;
  X.ms.skin = Object.fromEntries(Object.entries(tm).map(([k, v]) => [k, Math.round(v)]));
  return acc;
}
