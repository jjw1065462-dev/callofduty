// 머리 세 겹 (뼈대 · 장기 · 근육): 거리장(SDF)으로 조각한 뒤 표면 그물(surface nets)로 메시를 뽑음
//   뼈대: 머리뼈 22개 (이마뼈·마루뼈·관자뼈·뒤통수뼈·나비뼈·벌집뼈·광대뼈·위턱뼈·코뼈 …) + 봉합선, 눈구멍·코구멍, 아래턱뼈, 이 32개
//   장기: 대뇌 (이랑·고랑, 세로틈새·가쪽고랑·중심고랑, 표면 혈관), 소뇌 (잎새), 뇌줄기, 혀, 코선반, 물렁입천장, 인두
//   근육: 머리덮개널힘줄, 이마힘살, 관자근, 뒤통수힘살, 눈둘레근, 눈살근, 코근, 윗입술올림근, 광대근, 입꼬리당김근, 볼근,
//         깨물근, 입둘레근, 입꼬리내림근, 아랫입술내림근, 턱끝근, 귀
// 좌표: 머리 중심(hc) 기준 미터, 앞 = -z, 위 = +y, 왼쪽 = -x
import * as THREE from 'three';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const hyp3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const C = (h) => new THREE.Color(h);
const wav = (x, y, z, f = 1) => Math.sin(x * 91 * f + 1.3) * Math.sin(y * 73 * f + 0.7) * Math.sin(z * 83 * f + 2.1);

// ───── 거리장 기본 도형 ─────
function ell(x, y, z, rx, ry, rz) {
  const k0 = hyp3(x / rx, y / ry, z / rz), k1 = hyp3(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 > 1e-12 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
}
function cap(x, y, z, a, b, ra, rb = ra) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return hyp3(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
}
// 납작한 막대: 단면이 타원 (r1: 두께, r2: w 방향 폭 — a→b 로 r2a→r2b)
function flat(x, y, z, a, b, r1, r2a, r2b, w) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  const ox = px - bx * t, oy = py - by * t, oz = pz - bz * t, ow = ox * w[0] + oy * w[1] + oz * w[2];
  const rl = hyp3(ox - ow * w[0], oy - ow * w[1], oz - ow * w[2]), r2 = r2a + (r2b - r2a) * t;
  const k0 = Math.hypot(rl / r1, ow / r2), k1 = Math.hypot(rl / (r1 * r1), ow / (r2 * r2));
  return k1 > 1e-12 ? k0 * (k0 - 1) / k1 : -Math.min(r1, r2);
}
function chain(x, y, z, pts, r) { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, cap(x, y, z, pts[i], pts[i + 1], r)); return d; }
const nrm = (v) => { const l = Math.hypot(...v); return v.map(c => c / l); };

// 해상도 배율 (휴대기기는 1보다 크게 → 격자가 성겨져 계산 · 메모리가 줄어듦)
export const LQ = { q: 1 };
// ───── 표면 그물: f(x,y,z) < 0 이 안쪽. 거친 격자로 표면 근처만 골라 촘촘히 계산 ─────
export function surfaceNet(f, lo, hi, h, project = false, keep = null) {
  const S = 4, H = h * S;
  const [nx, ny, nz] = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / H) * S + 1);
  const cx = (nx - 1) / S + 1, cy = (ny - 1) / S + 1, cz = (nz - 1) / S + 1;
  const cv = new Float32Array(cx * cy * cz);
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) cv[i + cx * (j + cy * k)] = f(lo[0] + i * H, lo[1] + j * H, lo[2] + k * H);
  const sxy = nx * ny, val = new Float32Array(sxy * nz).fill(NaN), thr = H * 0.95, exact = keep ? new Uint8Array(sxy * nz) : null;
  for (let K = 0; K < cz - 1; K++) for (let J = 0; J < cy - 1; J++) for (let I = 0; I < cx - 1; I++) {
    let mn = 1e9, neg = 0;
    for (let c = 0; c < 8; c++) { const v = cv[(I + (c & 1)) + cx * ((J + ((c >> 1) & 1)) + cy * (K + (c >> 2)))]; const a = Math.abs(v); if (a < mn) mn = a; if (v < 0) neg++; }
    if (mn > thr && (neg === 0 || neg === 8)) continue;
    for (let k = K * S; k <= K * S + S; k++) for (let j = J * S; j <= J * S + S; j++) for (let i = I * S; i <= I * S + S; i++) {
      const id = i + nx * j + sxy * k; if (val[id] !== val[id]) { val[id] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); if (exact) exact[id] = 1; }
    }
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const id = i + nx * j + sxy * k; if (val[id] !== val[id]) val[id] = cv[Math.round(i / S) + cx * (Math.round(j / S) + cy * Math.round(k / S))];
  }
  if (keep) Object.assign(keep, { val, exact, nx, ny, nz, lo, h });
  return meshVals(val, nx, ny, nz, lo, h, f, project);
}
// 격자 값 → 표면 그물 메시
export function meshVals(val, nx, ny, nz, lo, h, f = null, project = false) {
  const sxy = nx * ny, mx = nx - 1, my = ny - 1, mz = nz - 1, cell = new Int32Array(mx * my * mz).fill(-1), P = [], G = [];
  const CO = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const EG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const g = new Float32Array(8);
  for (let k = 0; k < mz; k++) for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { g[c] = val[(i + CO[c][0]) + nx * (j + CO[c][1]) + sxy * (k + CO[c][2])]; if (g[c] < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of EG) {
      const ga = g[a], gb = g[b]; if ((ga < 0) === (gb < 0)) continue;
      const t = ga / (ga - gb); sx += CO[a][0] + (CO[b][0] - CO[a][0]) * t; sy += CO[a][1] + (CO[b][1] - CO[a][1]) * t; sz += CO[a][2] + (CO[b][2] - CO[a][2]) * t; n++;
    }
    const fx = sx / n, fy = sy / n, fz = sz / n;
    let gx = 0, gy = 0, gz = 0;
    for (let c = 0; c < 8; c++) {
      const [ox, oy, oz] = CO[c], wx = ox ? fx : 1 - fx, wy = oy ? fy : 1 - fy, wz = oz ? fz : 1 - fz;
      gx += g[c] * (ox ? 1 : -1) * wy * wz; gy += g[c] * (oy ? 1 : -1) * wx * wz; gz += g[c] * (oz ? 1 : -1) * wx * wy;
    }
    cell[i + mx * (j + my * k)] = P.length / 3;
    P.push(lo[0] + (i + fx) * h, lo[1] + (j + fy) * h, lo[2] + (k + fz) * h); G.push(gx, gy, gz);
  }
  const idx = [], c3 = (i, j, k) => cell[i + mx * (j + my * k)];
  const quad = (a, b, c, d, inside) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inside) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v0 = val[i + nx * j + sxy * k], in0 = v0 < 0;
    if (i < nx - 1 && j > 0 && k > 0 && j < ny - 1 && k < nz - 1 && in0 !== (val[i + 1 + nx * j + sxy * k] < 0)) quad(c3(i, j - 1, k - 1), c3(i, j, k - 1), c3(i, j, k), c3(i, j - 1, k), in0);
    if (j < ny - 1 && i > 0 && k > 0 && i < nx - 1 && k < nz - 1 && in0 !== (val[i + nx * (j + 1) + sxy * k] < 0)) quad(c3(i - 1, j, k - 1), c3(i - 1, j, k), c3(i, j, k), c3(i, j, k - 1), in0);
    if (k < nz - 1 && i > 0 && j > 0 && i < nx - 1 && j < ny - 1 && in0 !== (val[i + nx * j + sxy * (k + 1)] < 0)) quad(c3(i - 1, j - 1, k), c3(i, j - 1, k), c3(i, j, k), c3(i - 1, j, k), in0);
  }
  // 법선: 격자 기울기 (project 면 실제 거리장으로 한 번 당기고 다시 계산)
  const nv = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(nv * 3), e = h * 0.5;
  for (let v = 0; v < nv; v++) {
    let gx = G[v * 3], gy = G[v * 3 + 1], gz = G[v * 3 + 2];
    if (project) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], d = f(x, y, z);
      gx = (f(x + e, y, z) - f(x - e, y, z)) / (2 * e); gy = (f(x, y + e, z) - f(x, y - e, z)) / (2 * e); gz = (f(x, y, z + e) - f(x, y, z - e)) / (2 * e);
      const g2 = gx * gx + gy * gy + gz * gz || 1, s = clamp(d / g2, -h, h);
      pos[v * 3] = x - gx * s; pos[v * 3 + 1] = y - gy * s; pos[v * 3 + 2] = z - gz * s;
    }
    const gl = hyp3(gx, gy, gz) || 1; nor[v * 3] = gx / gl; nor[v * 3 + 1] = gy / gl; nor[v * 3 + 2] = gz / gl;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}
const moveGeo = (geo, o) => { geo.translate(o.x, o.y, o.z); return geo; };

// 큰 영역용 표면 그물: 표면 근처 거친 칸(블록)만 촘촘한 값을 저장 (몸 전체처럼 넓은 곳에서 메모리 절약)
//   inset(x,y,z) → 선택: 이 값만큼 안으로 (겹치는 다른 그물 밑으로 숨길 때)
//   thrK: 거리장 기울기가 1보다 클 수 있으면 키움 (표면을 놓치는 블록이 없게)
export function sparseNet(f, lo, hi, h, thrK = 0.95, cellOk = null) {
  const S = 4, H = h * S, S1 = S + 1, BS = S1 * S1 * S1;
  const cx = Math.ceil((hi[0] - lo[0]) / H) + 1, cy = Math.ceil((hi[1] - lo[1]) / H) + 1, cz = Math.ceil((hi[2] - lo[2]) / H) + 1;
  const cv = new Float32Array(cx * cy * cz);
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) cv[i + cx * (j + cy * k)] = f(lo[0] + i * H, lo[1] + j * H, lo[2] + k * H);
  const bx = cx - 1, by = cy - 1, bz = cz - 1, bid = new Int32Array(bx * by * bz).fill(-1), blocks = [], bpos = [], thr = H * thrK;
  for (let K = 0; K < bz; K++) for (let J = 0; J < by; J++) for (let I = 0; I < bx; I++) {
    let mn = 1e9, neg = 0;
    for (let c = 0; c < 8; c++) { const v = cv[(I + (c & 1)) + cx * ((J + ((c >> 1) & 1)) + cy * (K + (c >> 2)))]; const a = Math.abs(v); if (a < mn) mn = a; if (v < 0) neg++; }
    if (mn > thr && (neg === 0 || neg === 8)) continue;
    bid[I + bx * (J + by * K)] = blocks.length; blocks.push(null); bpos.push(I, J, K);
  }
  // 블록 값 채우기 (앞 블록과 겹치는 면은 복사)
  for (let b = 0; b < blocks.length; b++) {
    const I = bpos[b * 3], J = bpos[b * 3 + 1], K = bpos[b * 3 + 2], a = new Float32Array(BS);
    const nb = (dI, dJ, dK) => { const i = I + dI, j = J + dJ, k = K + dK; if (i < 0 || j < 0 || k < 0) return -1; return bid[i + bx * (j + by * k)]; };
    const nX = nb(-1, 0, 0), nY = nb(0, -1, 0), nZ = nb(0, 0, -1);
    for (let lk = 0; lk < S1; lk++) for (let lj = 0; lj < S1; lj++) for (let li = 0; li < S1; li++) {
      const id = li + S1 * (lj + S1 * lk);
      if (li === 0 && nX >= 0 && nX < b) a[id] = blocks[nX][S + S1 * (lj + S1 * lk)];
      else if (lj === 0 && nY >= 0 && nY < b) a[id] = blocks[nY][li + S1 * (S + S1 * lk)];
      else if (lk === 0 && nZ >= 0 && nZ < b) a[id] = blocks[nZ][li + S1 * (lj + S1 * S)];
      else a[id] = f(lo[0] + (I * S + li) * h, lo[1] + (J * S + lj) * h, lo[2] + (K * S + lk) * h);
    }
    blocks[b] = a;
  }
  // 칸마다 꼭짓점
  const mx = bx * S, my = by * S, cell = new Map(), P = [], G = [];
  const CO = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const EG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const g = new Float32Array(8);
  for (let b = 0; b < blocks.length; b++) {
    const I = bpos[b * 3], J = bpos[b * 3 + 1], K = bpos[b * 3 + 2], a = blocks[b];
    for (let lk = 0; lk < S; lk++) for (let lj = 0; lj < S; lj++) for (let li = 0; li < S; li++) {
      let mask = 0;
      for (let c = 0; c < 8; c++) { g[c] = a[(li + CO[c][0]) + S1 * ((lj + CO[c][1]) + S1 * (lk + CO[c][2]))]; if (g[c] < 0) mask |= 1 << c; }
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [p, q] of EG) {
        const ga = g[p], gb = g[q]; if ((ga < 0) === (gb < 0)) continue;
        const t = ga / (ga - gb); sx += CO[p][0] + (CO[q][0] - CO[p][0]) * t; sy += CO[p][1] + (CO[q][1] - CO[p][1]) * t; sz += CO[p][2] + (CO[q][2] - CO[p][2]) * t; n++;
      }
      const fx = sx / n, fy = sy / n, fz = sz / n;
      let gx = 0, gy = 0, gz = 0;
      for (let c = 0; c < 8; c++) {
        const [ox, oy, oz] = CO[c], wx = ox ? fx : 1 - fx, wy = oy ? fy : 1 - fy, wz = oz ? fz : 1 - fz;
        gx += g[c] * (ox ? 1 : -1) * wy * wz; gy += g[c] * (oy ? 1 : -1) * wx * wz; gz += g[c] * (oz ? 1 : -1) * wx * wy;
      }
      const i = I * S + li, j = J * S + lj, k = K * S + lk;
      if (cellOk && !cellOk(lo[0] + (i + 0.5) * h, lo[1] + (j + 0.5) * h, lo[2] + (k + 0.5) * h)) continue;
      cell.set(i + mx * (j + my * k), P.length / 3);
      P.push(lo[0] + (i + fx) * h, lo[1] + (j + fy) * h, lo[2] + (k + fz) * h); G.push(gx, gy, gz);
    }
  }
  // 부호가 바뀌는 모서리마다 사각형 (모서리는 시작 마디가 속한 블록이 맡음)
  const idx = [], c3 = (i, j, k) => { const v = cell.get(i + mx * (j + my * k)); return v === undefined ? -1 : v; };
  const quad = (p, q, r, s, inside) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; if (inside) idx.push(p, q, r, p, r, s); else idx.push(p, r, q, p, s, r); };
  for (let b = 0; b < blocks.length; b++) {
    const I = bpos[b * 3], J = bpos[b * 3 + 1], K = bpos[b * 3 + 2], a = blocks[b];
    for (let lk = 0; lk < S; lk++) for (let lj = 0; lj < S; lj++) for (let li = 0; li < S; li++) {
      const v0 = a[li + S1 * (lj + S1 * lk)], in0 = v0 < 0, i = I * S + li, j = J * S + lj, k = K * S + lk;
      if (in0 !== (a[li + 1 + S1 * (lj + S1 * lk)] < 0) && j > 0 && k > 0) quad(c3(i, j - 1, k - 1), c3(i, j, k - 1), c3(i, j, k), c3(i, j - 1, k), in0);
      if (in0 !== (a[li + S1 * (lj + 1 + S1 * lk)] < 0) && i > 0 && k > 0) quad(c3(i - 1, j, k - 1), c3(i - 1, j, k), c3(i, j, k), c3(i, j, k - 1), in0);
      if (in0 !== (a[li + S1 * (lj + S1 * (lk + 1))] < 0) && i > 0 && j > 0) quad(c3(i - 1, j - 1, k), c3(i, j - 1, k), c3(i, j, k), c3(i - 1, j, k), in0);
    }
  }
  const nv = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(nv * 3);
  for (let v = 0; v < nv; v++) { const gx = G[v * 3], gy = G[v * 3 + 1], gz = G[v * 3 + 2], gl = hyp3(gx, gy, gz) || 1; nor[v * 3] = gx / gl; nor[v * 3 + 1] = gy / gl; nor[v * 3 + 2] = gz / gl; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

// ════════════════════════ 머리뼈 ════════════════════════
const EYE = [0.031, -0.002, -0.077];
const ARCH_UP = [[0.0045, -0.0885], [0.0118, -0.0858], [0.0178, -0.0812], [0.0215, -0.0748], [0.024, -0.0678], [0.0268, -0.0592], [0.0285, -0.049], [0.029, -0.0395]];
const ARCH_LO = [[0.003, -0.0815], [0.009, -0.0795], [0.0148, -0.0755], [0.0195, -0.0695], [0.0228, -0.0625], [0.0262, -0.054], [0.0285, -0.044], [0.0298, -0.0345]];
const TT = ['I1', 'I2', 'C', 'P', 'P', 'M', 'M', 'M'];
const ALV_UP = [[0, -0.0565, -0.0865], ...ARCH_UP.map(([x, z]) => [x * 1.03, -0.0565, z + 0.0015]), [0.029, -0.058, -0.033]];
const ALV_LO = [[0, -0.0835, -0.081], ...ARCH_LO.map(([x, z]) => [x * 1.02, -0.0835, z]), [0.03, -0.083, -0.03]];
const MAND = [[0, -0.097, -0.082], [0.016, -0.095, -0.0765], [0.027, -0.092, -0.062], [0.033, -0.09, -0.046], [0.039, -0.089, -0.027], [0.045, -0.089, -0.009], [0.048, -0.092, 0.002]];
const BROW = [[0.054, 0.017, -0.066], [0.042, 0.023, -0.08], [0.024, 0.022, -0.0875], [0.008, 0.015, -0.0915], [0, 0.013, -0.0925]];
const OTH = 0.38, OCS = Math.cos(OTH), OSN = Math.sin(OTH);
const tzF = (z) => 1 - 0.12 * sm(0.0, -0.085, z);

function cranium(x, y, z) { const t = tzF(z); return ell(x / t, y - 0.03, z - 0.002, 0.071, 0.072, 0.091) * t; }
// 눈구멍 (앞가쪽을 향한 원뿔꼴 타원체). 반환: [거리, 깊이(앞 + / 속 -)]
function orbit(ax, y, z) {
  const dx = ax - 0.032, dy = y + 0.001, dz = z + 0.068;
  const along = dx * OSN - dz * OCS, lat = dx * OCS + dz * OSN, tap = 0.45 + 0.55 * sm(-0.045, 0.0, along);
  return [ell(lat / tap, dy / tap, along, 0.0192, 0.0168, 0.046) * tap, along];
}
const nasalAp = (x, y, z) => smin(ell(x, y + 0.03, z + 0.094, 0.0105, 0.0185, 0.022), ell(x, y + 0.0425, z + 0.092, 0.0128, 0.0085, 0.022), 0.006);
const bnd = (x, y, z, cx, cy, cz, r) => hyp3(x - cx, y - cy, z - cz) - r;
const zygD = (ax, y, z) => smin(ell(ax - 0.05, y + 0.024, z + 0.063, 0.0125, 0.014, 0.012), flat(ax, y, z, [0.051, -0.012, -0.067], [0.053, 0.014, -0.069], 0.0042, 0.0062, 0.0055, [0, 0, 1]), 0.006);
const archD = (ax, y, z) => smin(flat(ax, y, z, [0.056, -0.026, -0.056], [0.0655, -0.022, -0.016], 0.0026, 0.0056, 0.0052, [0, 1, 0]), flat(ax, y, z, [0.0655, -0.022, -0.016], [0.062, -0.013, -0.002], 0.0032, 0.0052, 0.0075, nrm([0, 1, 0.3])), 0.006);
const nasD = (x, y, z) => smin(flat(x, y, z, [0, 0.008, -0.093], [0, -0.015, -0.1005], 0.0026, 0.0078, 0.0072, [1, 0, 0]), ell(x, y + 0.002, z + 0.089, 0.0115, 0.014, 0.008), 0.006);
// 머리뼈 부품 (이름 → 거리, 봉합선 이름 붙이기용). 얼굴 쪽은 좌우 대칭 (ax)
function skullParts(x, y, z) {
  const ax = Math.abs(x);
  return {
    cr: cranium(x, y, z),
    brow: chain(ax, y, z, BROW, 0.0052),
    glab: ell(x, y - 0.012, z + 0.087, 0.014, 0.0095, 0.0068),
    face: ell(x, y + 0.012, z + 0.058, 0.052, 0.036, 0.033),
    max: ell(x, y + 0.043, z + 0.062, 0.04, 0.023, 0.029),
    alv: chain(ax, y, z, ALV_UP, 0.0058),
    zyg: zygD(ax, y, z), arch: archD(ax, y, z),
    mast: ell(ax - 0.054, y + 0.036, z - 0.02, 0.0085, 0.012, 0.0095),
    nas: nasD(x, y, z),
  };
}
// filled: 근육 바탕용 (눈구멍·코구멍·귓구멍을 막음). 먼 부품은 경계 구로 건너뜀
function skullD(x, y, z, filled = false) {
  const ax = Math.abs(x);
  let d = cranium(x, y, z), lb;
  if (bnd(ax, y, z, 0.075, -0.002, -0.034, 0.04) < -d + 0.01) d = smax(d, -ell(ax - 0.075, y + 0.002, z + 0.034, 0.022, 0.04, 0.034), 0.01);   // 관자우묵
  if (bnd(ax, y, z, 0.027, 0.018, -0.08, 0.037) < d + 0.008) d = smin(d, chain(ax, y, z, BROW, 0.0052), 0.008);
  if (bnd(x, y, z, 0, 0.012, -0.087, 0.014) < d + 0.008) d = smin(d, ell(x, y - 0.012, z + 0.087, 0.014, 0.0095, 0.0068), 0.008);
  if (bnd(x, y, z, 0, -0.012, -0.058, 0.052) < d + 0.015) d = smin(d, ell(x, y + 0.012, z + 0.058, 0.052, 0.036, 0.033), 0.015);
  if (bnd(x, y, z, 0, -0.043, -0.062, 0.04) < d + 0.012) d = smin(d, ell(x, y + 0.043, z + 0.062, 0.04, 0.023, 0.029), 0.012);
  if (bnd(ax, y, z, 0.015, -0.057, -0.06, 0.034) < d + 0.006) d = smin(d, chain(ax, y, z, ALV_UP, 0.0058), 0.006);
  if (bnd(ax, y, z, 0.051, -0.006, -0.066, 0.028) < d + 0.01) d = smin(d, zygD(ax, y, z), 0.01);
  if (bnd(ax, y, z, 0.061, -0.02, -0.03, 0.035) < d + 0.006) d = smin(d, archD(ax, y, z), 0.006);
  if (bnd(x, y, z, 0, -0.018, 0.03, 0.06) < d + 0.015) d = smin(d, ell(x, y + 0.018, z - 0.03, 0.057, 0.026, 0.05), 0.015);                              // 머리뼈 바닥 (관자뼈 바위·뒤통수뼈 바닥)
  if (bnd(ax, y, z, 0.054, -0.036, 0.02, 0.014) < d + 0.01) d = smin(d, ell(ax - 0.054, y + 0.036, z - 0.02, 0.0085, 0.012, 0.0095), 0.01);           // 꼭지돌기
  if (bnd(x, y, z, 0, -0.006, 0.087, 0.013) < d + 0.01) d = smin(d, ell(x, y + 0.006, z - 0.087, 0.012, 0.007, 0.005), 0.01);
  if (!filled) {
    if (bnd(ax, y, z, 0.032, -0.001, -0.068, 0.05) < -d + 0.0035) d = smax(d, -orbit(ax, y, z)[0], 0.0035);
    if (bnd(x, y, z, 0, -0.034, -0.093, 0.03) < -d + 0.003) d = smax(d, -nasalAp(x, y, z), 0.003);
    if (bnd(ax, y, z, 0.065, -0.016, 0.004, 0.015) < -d + 0.002) d = smax(d, -cap(ax, y, z, [0.075, -0.016, 0.004], [0.056, -0.016, 0.004], 0.0042), 0.002);   // 바깥귀길
    if (bnd(x, y, z, 0, -0.033, -0.075, 0.016) < d + 0.002) d = smin(d, flat(x, y, z, [0, -0.02, -0.074], [0, -0.046, -0.077], 0.0009, 0.011, 0.011, [0, 0, 1]), 0.002);   // 코중격
  }
  if ((lb = bnd(x, y, z, 0, -0.004, -0.096, 0.018)) < d + 0.006) d = smin(d, nasD(x, y, z), 0.006);
  return d;
}
// 아래턱뼈: 활 모양 몸통 (단면: 아래가 두툼한 둥근 판) + 턱뼈가지 판 (옆모습 윤곽) + 관절머리
const MARCH = [[0, -0.083], [0.016, -0.0775], [0.027, -0.064], [0.035, -0.047], [0.0445, -0.028], [0.051, -0.014], [0.0555, -0.004]];   // 턱뼈각 쪽을 넓게 (각진 남자 턱)
const MARCH_L = MARCH.reduce((a, p, i) => (i ? a.push(a[i - 1] + Math.hypot(p[0] - MARCH[i - 1][0], p[1] - MARCH[i - 1][1])) : a.push(0), a), []);
const RAMUS = [[0.002, -0.0785], [0.0, -0.066], [-0.002, -0.045], [-0.001, -0.031], [-0.008, -0.029], [-0.012, -0.036], [-0.016, -0.042], [-0.022, -0.04], [-0.029, -0.031],
  [-0.033, -0.036], [-0.032, -0.05], [-0.028, -0.066], [-0.02, -0.074], [-0.01, -0.0845], [-0.002, -0.0845]];   // 턱뼈각을 올려 턱선이 턱끝으로 비스듬히 내려가게
const CHINBACK = 0.006;
const srelu = (v, e) => (Math.sqrt(v * v + e * e) + v) / 2;
const jawBY = (ax) => -0.1155 + 0.73 * srelu(ax - 0.016, 0.005) + 0.2 * srelu(ax - 0.034, 0.004) + 1.6 * srelu(ax - 0.0575, 0.002);   // 아랫선: 턱끝(둥글게) → 턱뼈각까지 곧은 V → 모서리
function mandD(x, y, zIn) {
  const ax = Math.abs(x), z = zIn - CHINBACK * sm(-0.08, -0.106, y) * sm(0.036, 0.01, ax);   // 턱끝 아래쪽을 뒤로 (옆에서 아랫입술보다 턱끝이 덜 나오게)
  const lb = hyp3(Math.max(ax - 0.066, 0), Math.max(-0.121 - y, y + 0.012, 0), Math.max(-0.097 - z, z - 0.016, 0));
  if (lb > 0.035) return lb;   // (부드러운 합집합 k 0.012 + 표면 근처 0.02 보다 멀 때만 어림)
  let dh = 1e9, s = 0, xa = 0;
  for (let i = 0; i < MARCH.length - 1; i++) {
    const [ax0, az0] = MARCH[i], ex = MARCH[i + 1][0] - ax0, ez = MARCH[i + 1][1] - az0, t = clamp(((ax - ax0) * ex + (z - az0) * ez) / (ex * ex + ez * ez), 0, 1);
    const dd = Math.hypot(ax - ax0 - ex * t, z - az0 - ez * t); if (dd < dh) { dh = dd; s = MARCH_L[i] + (MARCH_L[i + 1] - MARCH_L[i]) * t; xa = ax0 + ex * t; }
  }
  const u = s / MARCH_L[MARCH_L.length - 1], yb = jawBY(xa),   // 아랫선: 정면에서 턱끝(둥글게) → 턱뼈각까지 곧은 V
    yt = mix(-0.0825, -0.0765, sm(0.55, 1, u)), rb = 0.0068 - 0.0012 * sm(0.2, 0.6, u), rt = 0.0042;
  const y0 = yb + rb, y1 = yt - rt, tt = clamp((y - y0) / (y1 - y0), 0, 1);
  let d = Math.hypot(dh, y - (y0 + (y1 - y0) * tt)) - mix(rb, rt, tt);
  d = smin(d, ell(x, y + 0.1075, z + 0.084, 0.013, 0.009, 0.0065), 0.008);                                            // 턱끝융기
  d = smin(d, chain(ax, y, z, ALV_LO, 0.0048), 0.004);
  if (z > -0.04 && y > -0.1) {                                                                                       // 턱뼈가지
    const xr = 0.0545 + 0.0005 * sm(-0.088, -0.03, y), sd = polySD(z, y, RAMUS) + 0.0022, dx = Math.abs(ax - xr) - 0.0022;
    d = smin(d, Math.hypot(Math.max(sd, 0), Math.max(dx, 0)) + Math.min(Math.max(sd, dx), 0) - 0.0022, 0.007);
  }
  d = smin(d, ell(ax - 0.054, y + 0.023, z + 0.003, 0.0095, 0.0055, 0.006), 0.004);                                  // 관절머리
  return d;
}
// 뼈 이름 (봉합선 찾기용)
function skullLabel(x, y, z) {
  const p = skullParts(x, y, z), ax = Math.abs(x), s = x < 0 ? '_L' : '_R';
  const n = 0.0011 * Math.sin(x * 900 + y * 400) * Math.sin(z * 800 + y * 300);   // 봉합선 톱니
  let best = 'cr', bd = p.cr;
  for (const k of ['brow', 'glab', 'face', 'max', 'alv', 'zyg', 'arch', 'mast', 'nas']) if (p[k] < bd - 0.0006) { bd = p[k]; best = k; }
  if (best === 'nas') return 'Nasal' + s;
  if (best === 'brow' || best === 'glab') return 'Frontal';
  if (best === 'max' || best === 'alv') return 'Maxilla' + s;
  if (best === 'zyg') return 'Zygomatic' + s;
  if (best === 'arch') return z + n > -0.03 ? 'Temporal' + s : 'Zygomatic' + s;
  if (best === 'mast') return 'Temporal' + s;
  if (best === 'face') {
    const [od, al] = orbit(ax, y, z);
    if (od > -0.004 && al < 0.012 && ax < 0.02) return z + n < -0.078 ? 'Lacrimal' + s : 'Ethmoid';
    if (y + n > 0.004) return 'Frontal';
    return ax + n > 0.035 + 0.3 * (-0.012 - y) ? 'Zygomatic' + s : 'Maxilla' + s;
  }
  // 머리덮개: 관상·시상·시옷·비늘 봉합
  const cor = z + n - (-0.016 - 0.37 * (0.1 - y));
  const lam = z + n - (0.078 - 0.24 * (0.08 - y));
  const sq = y + n - (0.036 - 6 * (z + 0.006) ** 2);
  if (lam > 0) return 'Occipital';
  if (ax > 0.04 && sq < 0 && cor > -0.006) return 'Temporal' + s;
  if (ax > 0.045 && y + n < 0.03 && cor <= -0.006 && z > -0.068 && y > -0.035) return 'Sphenoid';
  if (cor < 0) return 'Frontal';
  return 'Parietal' + s;
}

// 이 하나: 종류별 모양 (I: 앞니, C: 송곳니, P: 작은어금니, M: 큰어금니). up: 뿌리 방향 (+1 위)
function toothGeo(type, c, ang, up) {
  const [md, ll, hh, ex] = { I1: [0.0043, 0.0034, 0.009, 2.6], I2: [0.0034, 0.0031, 0.0085, 2.6], C: [0.0039, 0.0040, 0.0105, 2.2], P: [0.0035, 0.0045, 0.0082, 2.6], M: [0.0050, 0.0052, 0.0076, 3.2] }[type];
  const g = new THREE.SphereGeometry(1, 14, 12), p = g.attributes.position, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
  const v = new THREE.Vector3(), e = 2 / ex, sp = (a) => Math.sign(a) * Math.pow(Math.abs(a), e);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const root = v.y * up;                          // +: 뿌리 쪽
    const tap = root > 0 ? 1 - 0.55 * root : 1;
    let yy = v.y;
    if (root < 0 && type === 'C') yy *= 1 + 0.1 * (1 - Math.min(1, Math.hypot(v.x, v.z) * 1.4));   // 송곳니 끝
    if (root < 0 && type[0] === 'I') yy = -up * Math.min(Math.abs(yy), 0.82);                        // 앞니 끝은 납작
    if (root < 0 && (type === 'M' || type === 'P')) yy -= up * 0.08 * Math.cos(v.x * 7) * Math.cos(v.z * 7);   // 교두
    v.set(sp(v.x) * md * tap, yy * hh, sp(v.z) * (type[0] === 'I' ? ll * (1 - 0.45 * Math.max(0, -root)) : ll) * tap);
    v.applyQuaternion(q); p.setXYZ(i, v.x + c[0], v.y + c[1], v.z + c[2]);
  }
  g.computeVertexNormals();
  return g;
}
function archAngles(arch) {
  return arch.map((p, i) => { const a = arch[Math.max(0, i - 1)], b = arch[Math.min(arch.length - 1, i + 1)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); });
}

export function headBone(acc, X) {
  const { hc, B } = X;
  const IV = C(0xe4d6b8), IV2 = C(0xd2c09c), SUT = C(0x8a7350), DARK = C(0x2e2018), TOOTH = C(0xf2eee2);
  const t0 = performance.now(), lab = new Map();
  // 머리뼈 (아래턱뼈 제외)
  const sk = sparseNet((x, y, z) => skullD(x, y, z), [-0.082, -0.075, -0.112], [0.082, 0.112, 0.1], 0.00135 * LQ.q);
  {
    const p = sk.attributes.position, nv = p.count, cols = [], L = [], sut = new Uint8Array(nv), ix = sk.index.array;
    for (let i = 0; i < nv; i++) L.push(skullLabel(p.getX(i), p.getY(i), p.getZ(i)));
    // 봉합선: 이웃 정점과 뼈 이름이 다르면 (실제 봉합이 있는 쌍만)
    const base = (l) => l.replace(/_[LR]$/, ''), VAULT = new Set(['Frontal', 'Parietal', 'Occipital', 'Temporal', 'Sphenoid']);
    const PAIRS = new Set(['Maxilla|Zygomatic', 'Temporal|Zygomatic', 'Frontal|Zygomatic', 'Frontal|Nasal', 'Maxilla|Nasal', 'Nasal|Nasal', 'Sphenoid|Zygomatic']);
    const real = (a, b) => { const A = base(a), Bb = base(b); return (VAULT.has(A) && VAULT.has(Bb)) || PAIRS.has([A, Bb].sort().join('|')); };
    for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = ix[t + e], b = ix[t + (e + 1) % 3];
      if (L[a] !== L[b] && real(L[a], L[b])) { sut[a] = 1; sut[b] = 1; }
    }
    for (let i = 0; i < nv; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x);
      let c = IV.clone().lerp(IV2, 0.18 + 0.18 * wav(x, y, z, 2));
      if (sut[i]) c.lerp(SUT, 0.7);
      // 구멍 안쪽 그늘 (눈구멍 · 코안 · 귓구멍)
      const [od, al] = orbit(ax, y, z);
      if (Math.abs(od) < 0.004 && al < 0.02) c.lerp(DARK, sm(0.012, -0.028, al) * 0.85);
      if (ax < 0.014 && z > -0.092 && y < -0.012 && y > -0.052 && nasalAp(x, y, z) < 0.004) c.lerp(DARK, sm(-0.09, -0.074, z) * 0.85);
      if (ax > 0.05 && ax < 0.072 && Math.hypot(y + 0.016, z - 0.004) < 0.0052) c.lerp(DARK, 0.8 * sm(0.068, 0.062, ax));
      cols.push(c);
      if (!lab.has(L[i])) lab.set(L[i], B('anat_' + L[i]));
    }
    moveGeo(sk, hc);
    let k = 0, kw = 0;
    acc.add(sk, () => [[lab.get(L[kw++]), 1]], () => cols[k++]);
  }
  // 아래턱뼈
  const md = moveGeo(sparseNet(mandD, [-0.066, -0.118, -0.097], [0.066, -0.012, 0.016], 0.0012 * LQ.q), hc);
  const mb = B('anat_Mandible');
  acc.add(md, () => [[mb, 1]], (v) => IV.clone().lerp(IV2, 0.18 + 0.18 * wav(v.x - hc.x, v.y - hc.y, v.z - hc.z, 2)));
  // 이: 위 16 (위턱뼈) · 아래 16 (아래턱뼈)
  const angU = archAngles(ARCH_UP), angL = archAngles(ARCH_LO);
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) {
    const [ux, uz] = ARCH_UP[i], [lx, lz] = ARCH_LO[i];
    acc.add(toothGeo(TT[i], [hc.x + sx * ux, hc.y - 0.0645 + (TT[i] === 'M' ? 0.0015 : 0), hc.z + uz], sx * angU[i], 1), () => [[B('anat_Maxilla' + (sx < 0 ? '_L' : '_R')), 1]], () => TOOTH);
    acc.add(toothGeo(TT[i], [hc.x + sx * lx, hc.y - 0.0775 - (TT[i] === 'M' ? 0.0012 : 0), hc.z + lz], sx * angL[i], -1), () => [[mb, 1]], () => TOOTH);
  }
  return performance.now() - t0;
}

// ════════════════════════ 뇌 · 머리 속 장기 ════════════════════════
const tab = (rows, x) => { if (x <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) return mix(rows[i - 1][1], rows[i][1], (x - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])); return rows[rows.length - 1][1]; };
const RYD = [[-0.085, 0.02], [-0.06, 0.024], [-0.04, 0.032], [-0.015, 0.058], [0.025, 0.058], [0.045, 0.046], [0.065, 0.034], [0.09, 0.03]];
const sylY = (z) => 0.008 + 0.3 * (z + 0.035);
// 이랑 무늬: 비틀린 사인 셋의 합 → 0 근처가 고랑
const gyF = (x, y, z) => Math.sin(230 * x + 2.2 * Math.sin(170 * z + 1.3) + 1.2 * Math.sin(190 * y)) + Math.sin(220 * y + 2.4 * Math.sin(180 * x + 0.7) + 1.3 * Math.sin(160 * z + 2))
  + Math.sin(210 * z + 2.1 * Math.sin(200 * y + 0.4) + 1.5 * Math.sin(170 * x + 1.9));
// out: { part, groove, n } (색칠용)
function brainD(x, y, z, med, out) {
  const ax = Math.abs(x), t = tzF(z);
  let d0 = ell(x / t, y - 0.034, z - 0.003, 0.0625, y > 0.034 ? 0.062 : tab(RYD, z), 0.082) * t;
  let d = d0;
  // 세로틈새 (양쪽 반구 사이)
  const yCut = mix(0.04, -0.05, sm(0.035, 0.07, Math.abs(z - 0.003)));
  d = smax(d, -Math.max(ax - 0.0013, yCut - y), 0.0015);
  // 가쪽고랑 (실비우스) · 중심고랑
  const near = -(d0 + 0.014);
  d = smax(d, -Math.max(Math.abs(y - sylY(z)) - 0.0014, near, z - 0.035, -0.05 - z, 0.03 - ax), 0.0015);
  const zcs = 0.006 - 0.35 * (0.09 - y) + 0.003 * Math.sin(y * 300);
  d = smax(d, -Math.max(Math.abs(z - zcs) - 0.0013, near, sylY(z) + 0.004 - y), 0.0015);
  // 이랑 · 고랑 (표면 근처에서만)
  let n = 0, gr = 0, cer = d;
  if (Math.abs(d) < 0.004 || out) { n = gyF(x, y, z); gr = 1 - sm(0, 0.75, Math.abs(n)); cer = d + 0.0027 * gr * gr * (3 - 2 * gr); }
  // 소뇌 (잎새 무늬 · 벌레 고랑)
  let cb = 1e9, fo = 0;
  if (bnd(x, y, z, 0, -0.027, 0.051, 0.05) < 0.006) {
    const r = Math.hypot(y + 0.03, z - 0.03); fo = 1 - sm(0, 0.5, Math.abs(Math.sin(r * 1150)));
    cb = ell(x, y + 0.027, z - 0.051, 0.05, 0.021, 0.031) + 0.0011 * fo + 0.0025 * (1 - sm(0.003, 0.009, ax)) * sm(0.05, 0.07, z);
  }
  // 뇌줄기: 중간뇌 · 다리뇌 · 숨뇌 (→ 고리뼈 위 척수)
  let st = 1e9;
  if (bnd(x, y, z, 0, (0.012 + med[1]) / 2, (0.006 + med[2]) / 2, Math.abs(0.012 - med[1]) / 2 + 0.02) < 0.006)
    st = Math.min(cap(x, y, z, [0, 0.012, 0.006], [0, -0.008, 0.012], 0.011), ell(x, y + 0.021, z - 0.008, 0.016, 0.013, 0.011), cap(x, y, z, [0, -0.03, 0.014], med, 0.009, 0.0075));
  const out3 = smin(Math.min(cer, cb), st, 0.003);
  if (out) { out.part = st <= Math.min(cer, cb) + 0.0004 ? 2 : cb < cer ? 1 : 0; out.groove = gr; out.n = n; out.fo = fo; }
  return out3;
}

export function headOrgan(acc, X, kit) {
  const { hc, B, D, colZ } = X, hb = B('anat_Occipital'), t0 = performance.now();
  const L = (v) => [v.x - hc.x, v.y - hc.y, v.z - hc.z];
  const med = L(D.C1.head.clone().add(new THREE.Vector3(0, 0, 0.012)));
  const geo = sparseNet((x, y, z) => brainD(x, y, z, med), [-0.068, -0.075, -0.09], [0.068, 0.1, 0.092], 0.0011 * LQ.q);
  const GY = C(0xd9b29b), SU = C(0x8c4f42), ART = C(0xb8261f), CB = C(0xd9a593), CB2 = C(0x9c5c4e), ST = C(0xe6cbb6);
  const o = {}, cols = [], p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x);
    brainD(x, y, z, med, o);
    let c;
    if (o.part === 2) c = ST.clone().lerp(CB2, 0.15 + 0.1 * wav(x, y, z, 3));
    else if (o.part === 1) c = CB.clone().lerp(CB2, sm(0.4, 1, o.fo) * 0.6);
    else {
      c = GY.clone().lerp(C(0xcf9a86), 0.3 + 0.3 * wav(x, y, z, 1.5)).lerp(SU, sm(0.45, 1, o.groove) * 0.9);
      // 표면 혈관: 고랑을 따라 군데군데 + 가쪽고랑의 중간대뇌동맥
      const gate = Math.sin(x * 70 + 1) * Math.sin(z * 60 + y * 40 + 2) + 0.25 * Math.sin(y * 120);
      if (Math.abs(o.n) < 0.14 && gate > 0.2) c.lerp(ART, 0.8);
      if (ax > 0.045 && Math.abs(y - sylY(z) - 0.0035) < 0.0016 && z < 0.03) c.lerp(ART, 0.9);
    }
    cols.push(c);
  }
  moveGeo(geo, hc);
  let k = 0;
  acc.add(geo, () => [[hb, 1]], () => cols[k++]);
  // 혀 · 물렁입천장 · 목젖 · 코선반 · 인두
  const W = () => [[hb, 1]], H = (x, y, z) => hc.clone().add(new THREE.Vector3(x, y, z));
  const tongue = kit.blob(H(0, -0.079, -0.056), null, { ws: 28, hs: 18, fn: (u) => { const r = new THREE.Vector3(u.x * 0.022 * (1 - 0.25 * Math.max(0, -u.z)), u.y * (u.y > 0 ? 0.0105 : 0.013), u.z * 0.03);
    if (u.y > 0.3) r.y -= 0.0018 * Math.exp(-((u.x / 0.18) ** 2));   // 가운데 고랑
    return H(r.x, r.y - 0.079, r.z - 0.056).add(new THREE.Vector3(0, 0.006 * Math.max(0, u.z) * -1, 0)); } });
  acc.add(tongue, W, (v) => C(0xcc6c69).lerp(C(0xe39a92), 0.3 + 0.3 * wav(v.x, v.y, v.z, 6)));
  acc.add(kit.blob(H(0, -0.0625, -0.031), new THREE.Vector3(0.016, 0.0035, 0.013)), W, () => C(0xd98a86));
  acc.add(kit.blob(H(0, -0.0695, -0.022), new THREE.Vector3(0.003, 0.0055, 0.003)), W, () => C(0xd47c78));
  for (const sx of [-1, 1]) for (const [x, y, z, rx, ry, rz] of [[0.0115, -0.036, -0.06, 0.0034, 0.0058, 0.021], [0.0095, -0.023, -0.057, 0.003, 0.005, 0.017], [0.008, -0.011, -0.05, 0.0024, 0.0038, 0.011]])
    acc.add(kit.blob(H(sx * x, y, z), new THREE.Vector3(rx, ry, rz)), W, (v) => C(0xd98a86).lerp(C(0xb86460), 0.3 + 0.3 * wav(v.x, v.y, v.z, 5)));
  const yPh = D.C4.head.y;
  acc.add(kit.sweep([H(0, -0.03, -0.024), H(0, -0.05, -0.016), H(0, -0.075, -0.014), new THREE.Vector3(0, yPh, colZ(yPh) - 0.028)], (t) => [mix(0.012, 0.009, t), mix(0.009, 0.007, t)], { res: 14, seg: 12, up: new THREE.Vector3(0, 0, -1) }), W, () => C(0xd48a84));
  return performance.now() - t0;
}

// ════════════════════════ 얼굴 · 머리 근육 ════════════════════════
const MOUTH_Y = -0.0684;
const CHEEKFAT = 0.0055;   // 볼살 덧붙임 두께
// 눈꺼풀 틈 (아몬드꼴): 윗눈꺼풀이 검은자 위를 조금 덮고, 아래는 검은자 밑에 닿음. 바깥 눈꼬리가 조금 높음. g: 틈을 키우는 양
function fisD(ax, y, z, g = 0, inner = 1) {
  const ex = ax - EYE[0], yc = -0.0007 + 0.0008 * clamp(ex / 0.014, -1, 1), u = y - EYE[1] - yc;
  return ell(ex < 0 ? ex * inner : ex, u, z - EYE[2] + 0.014, 0.0142 + g, (u > 0 ? 0.0043 : 0.0047) + g, 0.016);
}
function noseD(x, y, z) {
  const ax = Math.abs(x);
  let n = cap(x, y, z, [0, 0.004, -0.095], [0, -0.031, -0.1145], 0.0046, 0.0064);                                  // 콧등 (좁게, 곧게)
  n = smin(n, ell(x, y + 0.0362, z + 0.1155, 0.0078, 0.0076, 0.0082), 0.009);                                        // 코끝 (조금 아래로 → 콧구멍이 앞에서 덜 보임)
  n = smin(n, ell(ax - 0.0112, y + 0.0405, z + 0.1052, 0.0058, 0.0056, 0.0085), 0.01);                              // 콧방울
  n = smin(n, ell(x, y + 0.0448, z + 0.1065, 0.0068, 0.0055, 0.011), 0.006);                                        // 코기둥 · 코밑
  return n;
}
// 아래턱 아랫선 가쪽 (턱끝 옆 ~ 턱뼈각): 뼈 위에 넓은목근 · 얇은 피하층뿐 → 근육 · 지방을 얇게 (정면에서 턱선이 또렷한 모서리로 보이게)
function jawW(ax, y, z) {
  if (ax < 0.014 || z > 0.014) return 0;
  const yb = jawBY(Math.min(ax, 0.057));
  return sm(0.014, 0.026, ax) * sm(yb + 0.013, yb + 0.003, y) * sm(yb - 0.03, yb - 0.012, y) * sm(0.014, 0.0, z);
}
function mbase(x, y, z) {
  const ax = Math.abs(x);
  let d = skullD(x, y, z, true);
  d = smin(d, mandD(x, y, z), 0.012) - 0.0042 * (1 - 0.65 * jawW(ax, y, z));
  if (bnd(ax, y, z, 0.05, 0.01, -0.018, 0.05) < d + 0.015) d = smin(d, ell(ax - 0.05, y - 0.01, z + 0.018, 0.016, 0.045, 0.05), 0.015);                    // 관자근
  if (bnd(ax, y, z, 0.06, -0.059, -0.022, 0.05) < d + 0.02) d = smin(d, flat(ax, y, z, [0.058, -0.03, -0.033], [0.0585, -0.08, -0.013], 0.0052, 0.015, 0.013, [0, 0.355, 0.935]), 0.022);  // 깨물근
  if (bnd(ax, y, z, 0.036, -0.056, -0.066, 0.02) < d + 0.012) d = smin(d, ell(ax - 0.035, y + 0.055, z + 0.065, 0.011, 0.016, 0.011), 0.012);             // 볼
  if (bnd(ax, y, z, 0.012, -0.07, -0.092, 0.035) < d + 0.012) {
    d = smin(d, ell(x, y + 0.05, z + 0.092, 0.019, 0.012, 0.009), 0.01);                                                                                 // 인중
    d = smin(d, chain(ax, y, z, [[0.024, -0.067, -0.083], [0.014, -0.0632, -0.0948], [0, -0.0625, -0.0988]], 0.0056), 0.006);                             // 윗입술
    d = smin(d, chain(ax, y, z, [[0.023, -0.069, -0.083], [0.012, -0.0742, -0.0928], [0, -0.0748, -0.0952]], 0.0061), 0.006);                              // 아랫입술
  }
  if (bnd(x, y, z, 0, -0.102, -0.087 + CHINBACK, 0.019) < d + 0.012) d = smin(d, ell(x, y + 0.102, z + 0.087 - CHINBACK, 0.012, 0.012, 0.0075), 0.012);                        // 턱끝
  if (bnd(x, y, z, 0, -0.03, -0.092, 0.024) < d + 0.008) d = smin(d, ell(x, y + 0.03, z + 0.092, 0.0125, 0.0195, 0.021), 0.008);                     // 코 구멍(뼈) 메움: 코 연골 · 콧방울 밑 살 (코 옆으로 굴이 뚫리지 않게)
  if (bnd(x, y, z, 0, -0.017, -0.106, 0.03) < d + 0.006) d = smin(d, noseD(x, y, z), 0.006);
  if (bnd(x, y, z, 0, -0.098, 0.035, 0.045) < d + 0.02) d = smin(d, ell(x, y + 0.094, z + 0.024, 0.031, 0.019, 0.042), 0.016);                           // 입안 바닥 → 목 (턱 밑이 목 쪽으로 비스듬히 들어가게)
  if (bnd(x, y, z, 0, -0.101, -0.028, 0.04) < d + 0.014) d = smin(d, ell(x, y + 0.1, z + 0.024, 0.024, 0.009, 0.034), 0.012);                              // 턱밑 (두힘살근·턱목뿔근)
  if (bnd(ax, y, z, 0.052, -0.045, -0.018, 0.04) < d + 0.014) d = smin(d, ell(ax - 0.047, y + 0.045, z + 0.018, 0.0085, 0.03, 0.026), 0.014);            // 귀밑샘 · 깨물근 자리
  if (bnd(ax, y, z, EYE[0], EYE[1], EYE[2], 0.02) < d + 0.008) {
    d = smin(d, hyp3(ax - EYE[0], y - EYE[1], z - EYE[2]) - 0.0135, 0.008);                                                                              // 눈꺼풀
    d = smax(d, -fisD(ax, y, z, 0.0003), 0.0018);                     // 눈꺼풀 틈
  }
  if (bnd(ax, y, z, 0.0065, -0.0465, -0.111, 0.006) < -d + 0.0012) d = smax(d, -ell(ax - 0.0065, y + 0.0465, z + 0.111, 0.0032, 0.0021, 0.0055), 0.0012);   // 콧구멍
  return d;
}
// 2D 다각형까지 부호 거리 (안 −)
function polySD(u, v, P) {
  let dmin = 1e9, inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[j], [bx, by] = P[i], ex = bx - ax, ey = by - ay, t = clamp(((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey), 0, 1);
    dmin = Math.min(dmin, Math.hypot(u - ax - ex * t, v - ay - ey * t));
    if ((ay > v) !== (by > v) && u < ax + (bx - ax) * (v - ay) / (by - ay)) inside = !inside;
  }
  return inside ? -dmin : dmin;
}
// 근육 표 (오른쪽 기준, 왼쪽은 거울). F: 앞에서 본 (|x|, y), S: 옆에서 본 (z, y), B: 뒤에서 본 (|x|, y)
const POLYS = {
  Buccinator: ['F', [[0.027, -0.06], [0.045, -0.05], [0.056, -0.062], [0.05, -0.082], [0.03, -0.077]], { dir: [1, 0] }, 0.0008, (x, y, z) => z < -0.03],
  Temporalis: ['S', [[-0.062, 0.026], [-0.05, 0.05], [-0.025, 0.066], [0.005, 0.07], [0.035, 0.061], [0.058, 0.04], [0.066, 0.013], [0.05, -0.006], [0.02, -0.014], [-0.02, -0.02], [-0.045, -0.014], [-0.058, 0.006]], { apex: [-0.025, -0.045] }, 0.0025, (x, y, z, ax) => ax > 0.035, (u, v) => sm(0.0, -0.016, v) * 0.85],
  Masseter: ['S', [[-0.053, -0.027], [-0.008, -0.024], [0.004, -0.05], [0.003, -0.08], [-0.01, -0.091], [-0.035, -0.088], [-0.05, -0.062]], { dir: [0.25, -1] }, 0.0018, (x, y, z, ax) => ax > 0.04, (u, v) => sm(-0.042, -0.028, v) * sm(-0.02, -0.04, u) * 0.85],
  Frontalis: ['F', [[0.004, 0.027], [0.05, 0.025], [0.058, 0.045], [0.05, 0.068], [0.03, 0.08], [0.012, 0.078], [0.004, 0.06]], { dir: [0, 1] }, 0.0015, (x, y, z) => z < -0.02, (u, v) => sm(0.066, 0.08, v)],
  Occipitalis: ['B', [[0.008, -0.006], [0.05, 0.0], [0.055, 0.03], [0.035, 0.04], [0.01, 0.035]], { dir: [0, 1] }, 0.0015, (x, y, z) => z > 0.05, (u, v) => sm(0.025, 0.04, v)],
  Floor: ['F', [[0, -0.104], [0.03, -0.1], [0.05, -0.094], [0.07, -0.1], [0.07, -0.16], [0, -0.16]], { dir: [0.3, 1] }, 0.001, (x, y, z) => z > -0.1 && y < -0.09],
  Procerus: ['F', [[0, 0.0], [0.0065, 0.0], [0.0075, 0.03], [0, 0.03]], { dir: [0, 1] }, 0.001, (x, y, z) => z < -0.08],
  Nasalis: ['F', [[0.004, -0.012], [0.012, -0.02], [0.0165, -0.035], [0.012, -0.042], [0.004, -0.028]], { dir: [1, 0.4] }, 0.0008, (x, y, z) => z < -0.095],
};
const STRIPS = { // 앞에서 본 점 (|x|, y), 반폭 시작·끝, 두께, 힘줄(시작)
  LLSAN: [[[0.011, 0.006], [0.0145, -0.022], [0.019, -0.045], [0.019, -0.058]], 0.003, 0.005, 0.0012, 0.15],
  LLS: [[[0.027, -0.016], [0.025, -0.035], [0.021, -0.058]], 0.0075, 0.006, 0.0015, 0.1],
  ZygMin: [[[0.043, -0.021], [0.033, -0.04], [0.023, -0.058]], 0.0038, 0.004, 0.0015, 0.1],
  ZygMaj: [[[0.058, -0.027], [0.046, -0.048], [0.027, -0.068]], 0.0055, 0.0045, 0.0025, 0.08],
  Risorius: [[[0.062, -0.073], [0.045, -0.071], [0.028, -0.069]], 0.0045, 0.003, 0.001, 0],
};
const POLYS2 = {
  DLI: ['F', [[0.003, -0.08], [0.02, -0.077], [0.028, -0.1], [0.008, -0.11]], { dir: [0.3, -1] }, 0.0012, (x, y, z) => z < -0.06],
  Mentalis: ['F', [[0.0015, -0.086], [0.011, -0.086], [0.013, -0.107], [0.0015, -0.11]], { dir: [0, 1] }, 0.0015, (x, y, z) => z < -0.07],
  DAO: ['F', [[0.025, -0.071], [0.031, -0.073], [0.047, -0.104], [0.026, -0.11], [0.021, -0.09]], { dir: [0.4, -1] }, 0.0015, (x, y, z) => z < -0.04],
};
function rayFront(x, y) { let z = -0.2; for (let i = 0; i < 200; i++) { const d = mbase(x, y, z); if (d < 2e-4) break; z += Math.max(d * 0.8, 2e-4); } return z; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function gradB(p) { const e = 0.0008; return nrm([mbase(p[0] + e, p[1], p[2]) - mbase(p[0] - e, p[1], p[2]), mbase(p[0], p[1] + e, p[2]) - mbase(p[0], p[1] - e, p[2]), mbase(p[0], p[1], p[2] + e) - mbase(p[0], p[1], p[2] - e)]); }
// 띠 근육을 표면 위 점열로 (오른쪽)
function stripPath(pts2) {
  const out = [];
  for (let i = 0; i < pts2.length - 1; i++) for (let s = 0; s < 4; s++) { const t = s / 4; out.push([mix(pts2[i][0], pts2[i + 1][0], t), mix(pts2[i][1], pts2[i + 1][1], t)]); }
  out.push(pts2[pts2.length - 1]);
  const P = out.map(([x, y]) => [x, y, rayFront(x, y)]), L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.sqrt(dot(sub(P[i], P[i - 1]), sub(P[i], P[i - 1]))));
  const side = P.map((p, i) => { const tg = nrm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); return nrm(crs(gradB(p), tg)); });
  return { P, L, side, tot: L[L.length - 1] };
}

export function headMuscle(acc, X) {
  const { hc, B } = X, t0 = performance.now(), hb = B('anat_Occipital'), mb = B('anat_Mandible');
  const RED = C(0xa8382e), TEN = C(0xe6dac8), GAL = C(0xd3c8ad), LIP = C(0xb4574e), NOSE = C(0xc98f80), DEEP = C(0x86302a);
  const keep = {}, geo = surfaceNet(mbase, [-0.095, -0.17, -0.13], [0.095, 0.118, 0.122], 0.0015 * LQ.q, false, keep);
  X.faceGrid = keep;   // 피부 그물이 같은 격자 값을 다시 씀
  const paths = Object.fromEntries(Object.entries(STRIPS).map(([k, v]) => [k, stripPath(v[0])]));
  const order = ['Buccinator', 'Floor', 'Temporalis', 'Masseter', 'Frontalis', 'Occipitalis', 'Procerus', 'Nasalis', 'LLSAN', 'LLS', 'ZygMin', 'ZygMaj', 'Risorius', 'DLI', 'Mentalis', 'DAO', 'Oris', 'Oculi'];
  const tones = Object.fromEntries(order.map((k, i) => [k, RED.clone().multiplyScalar(0.86 + 0.26 * ((i * 0.618) % 1))]));
  const p = geo.attributes.position, nv = p.count, cols = [], uvs = new Float32Array(nv * 2), disp = new Float32Array(nv), wm = new Float32Array(nv);
  for (let i = 0; i < nv; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x);
    let c = GAL.clone().lerp(C(0xc4b596), 0.25 + 0.25 * wav(x, y, z, 2)), dsp = 0, U = Math.atan2(x, z) * 0.09 * 18, V = y * 22, best = 0;
    const lay = (name, m, ten, u, v, th) => {
      if (m <= 0) return;
      const a = sm(0, 0.18, m), tone = tones[name].clone().multiplyScalar(0.64 + 0.36 * sm(0, 0.5, m)).lerp(TEN, ten);
      c.lerp(tone, a); dsp = Math.max(dsp * (1 - a), th * sm(0, 0.7, m) * (1 - 0.7 * ten));
      if (a > 0.5) { U = u * 18; V = v * 22; best = a; }
    };
    const doPoly = (name, def) => {
      const [proj, poly, fib, th, gate, tenF] = def;
      if (!gate(x, y, z, ax)) return;
      const u = proj === 'S' ? z : ax, v = y, sd = polySD(u, v, poly), soft = th > 0.0017 ? 0.0075 : 0.0035;
      const m = clamp(-sd / soft, 0, 1); if (m <= 0) return;
      let fu, fv;
      if (fib.apex) { const du = u - fib.apex[0], dv = v - fib.apex[1]; fv = Math.hypot(du, dv); fu = Math.atan2(du, dv) * 0.05; }
      else { const [a, b] = nrm(fib.dir); fv = u * a + v * b; fu = u * b - v * a; }
      lay(name, m, tenF ? tenF(u, v) : 0, fu, fv, th);
    };
    const doStrip = (name) => {
      const [, w0, w1, th, ten0] = STRIPS[name], P = paths[name], q = [ax, y, z];
      let bd = 1e9, bt = 0, bs = 0;
      for (let j = 0; j < P.P.length - 1; j++) {
        const a = P.P[j], ab = sub(P.P[j + 1], a), t = clamp(dot(sub(q, a), ab) / dot(ab, ab), 0, 1), cpt = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t], o = sub(q, cpt), dd = Math.sqrt(dot(o, o));
        if (dd < bd) { bd = dd; bt = (P.L[j] + (P.L[j + 1] - P.L[j]) * t) / P.tot; bs = dot(o, P.side[j]); }
      }
      const w = mix(w0, w1, bt) * (1 - 0.35 * sm(0.85, 1, bt)), m = clamp(1 - bd / w, 0, 1);
      lay(name, m, ten0 ? sm(ten0, 0, bt) * 0.8 : 0, bs, bt * P.tot, th);
    };
    const doRing = (name, cx, cy, rx, ry, th, gate) => {
      if (!gate) return;
      const dx = ax - cx, dy = y - cy, r = Math.hypot(dx / rx, dy / ry), m = Math.min(sm(1, 0.82, r), 1);
      lay(name, m, 0, r * rx, Math.atan2(dy, x < 0 ? -dx : dx) * rx, th);
      return r;
    };
    for (const k of order) {
      if (POLYS[k]) doPoly(k, POLYS[k]);
      else if (POLYS2[k]) doPoly(k, POLYS2[k]);
      else if (STRIPS[k]) doStrip(k);
      else if (k === 'Oris') { const r = doRing(k, 0, MOUTH_Y, 0.03, 0.02, 0.0009, z < -0.07); if (r !== undefined && r < 0.62 && Math.abs(y - MOUTH_Y) < 0.0078 && ax < 0.026) { const a = sm(0.62, 0.5, r); c.lerp(LIP, a); if (a > 0.5) { U = x * 18; V = y * 22; } } }
      else if (k === 'Oculi') { const r = doRing(k, EYE[0], EYE[1], 0.028, 0.023, 0.0012, z < -0.06); if (r !== undefined && r < 0.62) c.lerp(RED.clone().multiplyScalar(1.12), 0.35); }
    }
    // 코 연골 · 입술 틈 · 콧구멍
    if (ax < 0.022 && y < -0.026 && y > -0.05 && z < -0.104) c.lerp(NOSE, 0.7 * sm(-0.104, -0.11, z) * sm(-0.026, -0.032, y));
    if (ax < 0.024 && Math.abs(y - (MOUTH_Y - 0.001 * (ax / 0.024) ** 2)) < 0.0009 && z < -0.08) c.lerp(C(0x3a1210), 0.85);
    if (ax < 0.012 && y < -0.043 && y > -0.05 && z > -0.115 && z < -0.103 && ell(ax - 0.0065, y + 0.0465, z + 0.111, 0.0042, 0.003, 0.0065) < 0) c.lerp(C(0x2a0e0c), 0.85);
    if (!best) c.lerp(DEEP, 0);
    cols.push(c); uvs[i * 2] = U; uvs[i * 2 + 1] = V; disp[i] = Math.min(dsp, Math.max(0.0002, fatH(x, y, z) - 0.0019));   // 피부 지방층 안쪽에 머물게 (피부가 근육 결을 따라 울퉁불퉁해지지 않게)
    wm[i] = sm(MOUTH_Y + 0.001, MOUTH_Y - 0.006, y) * (z < -0.03 ? 1 : sm(-0.075, -0.09, y));
  }
  // 근육 두께만큼 밖으로 → 경계에 홈
  const nm = geo.attributes.normal;
  for (let i = 0; i < nv; i++) p.setXYZ(i, p.getX(i) + nm.getX(i) * disp[i], p.getY(i) + nm.getY(i) * disp[i], p.getZ(i) + nm.getZ(i) * disp[i]);
  geo.computeVertexNormals();
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  moveGeo(geo, hc);
  let k = 0, kw = 0;
  acc.add(geo, () => { const w = wm[kw++]; return [[hb, 1 - w], [mb, w]]; }, () => cols[k++]);
  // 귀
  for (const s of [-1, 1]) acc.add(earGeo(s, hc), () => [[hb, 1]], (v) => earCol(v, s, hc));
  // 눈알 (장기 레이어 눈보다 조금 작게)
  for (const s of [-1, 1]) {
    const ec = [hc.x + s * EYE[0], hc.y + EYE[1], hc.z + EYE[2]];
    acc.add(eyeGeo(ec, 0.0114), () => [[hb, 1]], (v) => eyeCol(v, ec, 0.0114));
  }
  return performance.now() - t0;
}

// ───── 귀 (귓바퀴 · 맞둘레 · 귀조가비 · 귀구슬) ─────
function earD(a, b, c) {
  const rxb = mix(0.0112, 0.0168, sm(-0.03, -0.006, b));
  const k = Math.hypot((a - 0.002) / rxb, b / 0.031), dOut = (k - 1) * Math.min(rxb, 0.031);
  let d = ell(a - 0.002, b, c, rxb, 0.031, 0.0042);
  const gate = a > -0.004 || b > 0.01;
  if (gate) {
    d = smin(d, Math.hypot(dOut + 0.0027, c - 0.0022) - 0.0027, 0.0015);                                    // 귀둘레
    if (b > -0.018) d = smax(d, -(Math.hypot(dOut + 0.0068, c - 0.0048) - 0.0017), 0.0012);                // 귀주상와
  }
  d = smax(d, -ell(a + 0.0015, b + 0.006, c - 0.0062, 0.0082, 0.0105, 0.0058), 0.0018);                      // 귀조가비
  d = smin(d, ell(a + 0.0118, b + 0.0065, c - 0.0035, 0.003, 0.0048, 0.0028), 0.0015);                       // 귀구슬
  d = smin(d, ell(a + 0.009, b + 0.004, c + 0.007, 0.006, 0.016, 0.008), 0.003);                             // 붙은 자리
  d = smax(d, -cap(a, b, c, [-0.008, -0.0065, 0.004], [-0.012, -0.0065, -0.012], 0.0028), 0.001);          // 귓구멍
  return d;
}
function earFrame(s) {
  const aD = nrm([s * 0.42, 0, 0.9]); let bD = [0, 0.966, 0.259]; const k = dot(bD, aD); bD = nrm(sub(bD, aD.map(v => v * k)));
  let cD = crs(aD, bD); if (cD[0] * s < 0) cD = cD.map(v => -v);
  return { O: [s * 0.069, -0.012, 0.014], aD, bD, cD, flip: dot(crs(aD, bD), cD) < 0 };
}
const EAR_CACHE = new Map();
function earGeo(s, hc) {
  const key = s + ':' + hc.x + ',' + hc.y + ',' + hc.z + ':' + LQ.q;
  if (!EAR_CACHE.has(key)) EAR_CACHE.set(key, earGeo0(s, hc));
  return EAR_CACHE.get(key).clone();
}
function earGeo0(s, hc) {
  const F = earFrame(s), g = surfaceNet(earD, [-0.024, -0.036, -0.016], [0.024, 0.036, 0.012], 0.0008 * Math.min(LQ.q, 1.15));
  const p = g.attributes.position, n = g.attributes.normal, lc = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), na = n.getX(i), nb = n.getY(i), nc = n.getZ(i);
    lc[i] = c;
    const w = [0, 1, 2].map(j => F.O[j] + a * F.aD[j] + b * F.bD[j] + c * F.cD[j]), wn = [0, 1, 2].map(j => na * F.aD[j] + nb * F.bD[j] + nc * F.cD[j]);
    p.setXYZ(i, w[0] + hc.x, w[1] + hc.y, w[2] + hc.z); n.setXYZ(i, ...wn);
  }
  if (F.flip) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  return g;
}
function earCol(v, s, hc) {
  const F = earFrame(s), q = [v.x - hc.x - F.O[0], v.y - hc.y - F.O[1], v.z - hc.z - F.O[2]], a = dot(q, F.aD), b = dot(q, F.bD), c = dot(q, F.cD);
  const deep = ell(a + 0.0015, b + 0.006, c - 0.0062, 0.0082, 0.0105, 0.0058) < 0.001 ? sm(0.004, -0.002, c) : 0;
  const hole = Math.hypot(a + 0.009, b + 0.0065) < 0.0035 && c < 0.003 ? 1 : 0;
  return C(0xc8907c).lerp(C(0xdcab98), 0.3 * sm(0.002, 0.005, c)).lerp(C(0x8a4f44), deep * 0.7).lerp(C(0x2a120e), hole * 0.85);
}

// 눈알: 극이 앞을 보게 돌린 구 (홍채·동공이 매끈한 원). 색: 동공 · 홍채 (가장자리 진하게) · 흰자 (뒤로 갈수록 붉은 기)
export function eyeGeo(ec, r) { const g = new THREE.SphereGeometry(r, 36, 28); g.rotateX(-Math.PI / 2); g.translate(ec[0], ec[1], ec[2]); return g; }
export function eyeCol(v, ec, r) {
  const k = (ec[2] - v.z) / r;
  if (k > 0.982) return C(0x0a0808);
  if (k > 0.9) { const t = (k - 0.9) / 0.082, a = Math.atan2(v.y - ec[1], v.x - ec[0]); return C(0x3a2416).lerp(C(0x7a5434), Math.sin(t * Math.PI) * (0.75 + 0.25 * Math.sin(a * 23))); }
  if (k > 0.885) return C(0x2a1a10);
  return C(0xf2eee6).lerp(C(0xd88a7a), sm(0.4, -0.6, k) * 0.55);
}

// ════════════════════════ 머리 피부 ════════════════════════
// 근육 바탕 표면(faceNet)을 피하 지방 두께만큼 밖으로: 볼 두껍게, 눈꺼풀 · 코 · 입술 얇게, 머리덮개는 두피 + 짧은 머리
function fatH(x, y, z) {
  const ax = Math.abs(x);
  let f = 0.0018 + 0.0006 * sm(-0.06, -0.02, y) + 0.0026 * sm(-0.02, 0.04, y + Math.max(0, z) * 0.6);
  if (z < -0.02) f += 0.0024 * Math.exp(-((ax - 0.043) ** 2) / 0.00035 - ((y + 0.022) ** 2) / 0.00035);    // 광대 위 볼 지방
  if (z < -0.04) f += 0.0018 * Math.exp(-((ax - 0.03) ** 2) / 0.0003 - ((y + 0.062) ** 2) / 0.0004);     // 입가 · 팔자 옆 살
  if (z < 0.008) f += 0.0034 * Math.exp(-((ax - 0.052) ** 2) / 0.0004 - ((y + 0.06) ** 2) / 0.0006) * sm(0.008, -0.022, z);   // 볼살 (볼 아래가 꺼지지 않게)
  f += 0.0022 * Math.exp(-(x * x) / 0.0005 - ((y + 0.098) ** 2) / 0.00025);                                  // 턱끝
  if (z > 0.04) f += 0.0016 * sm(0.04, 0.075, z) * Math.exp(-((y + 0.035) ** 2) / 0.0009);                    // 뒤통수 아래 (고개를 숙일 때 뒤통수근이 비치지 않게)
  f *= 1 - 0.4 * jawW(ax, y, z);                                                                             // 턱선 위는 얇게
  f = mix(0.0007, f, sm(0.0155, 0.026, hyp3(ax - EYE[0], y - EYE[1], z - EYE[2])));                          // 눈꺼풀
  f = mix(0.0008, f, sm(0.0, 0.009, noseD(x, y, z)));                                                         // 코
  f = mix(0.0026, f, sm(0.012, 0.022, hyp3(ax / 1.5, y - MOUTH_Y, (z + 0.09) * 0.8)));                        // 입술 (도톰하게)
  return f;
}
// 피부만의 살: 아래 옆얼굴을 좁혀 V 턱선, 눈썹 바깥 · 눈밑 볼을 채움, 눈꺼풀 틈은 다시 엶
function skinFill(x, y, z, m) {
  const ax = Math.abs(x);
  if (bnd(ax, y, z, 0.044, 0.04, -0.06, 0.035) < m + 0.012) m = smin(m, ell(ax - 0.044, y - 0.04, z + 0.06, 0.022, 0.02, 0.022), 0.012);
  if (bnd(ax, y, z, 0.035, -0.026, -0.072, 0.03) < m + 0.012) m = smin(m, ell(ax - 0.035, y + 0.026, z + 0.072, 0.02, 0.013, 0.016), 0.012);
  if (bnd(ax, y, z, 0.031, 0.0, -0.074, 0.022) < m + 0.01) m = smin(m, ell(ax - 0.031, y + 0.002, z + 0.076, 0.022, 0.018, 0.0165), 0.012);   // 눈구멍을 채워 눈꺼풀이 고리처럼 튀지 않게
  if (bnd(ax, y, z, 0.034, 0.0125, -0.079, 0.026) < m + 0.006) m = smin(m, ell(ax - 0.034, y - 0.0125, z + 0.0795, 0.02, 0.0058, 0.0075), 0.006);   // 눈썹 밑 덮개 (눈이 깊어 보이게)
  if (hyp3(ax - EYE[0], y - EYE[1], z - EYE[2]) < 0.04) { const ex = ax - EYE[0];
    m = smax(m, -fisD(ax, y, z, 0, 1.22), 0.0012); }   // 안쪽 끝은 눈알 안으로 (깊은 구석 없게)
  // 눈알 뒤를 감싸는 결막: 눈꺼풀 틈이 눈알 가장자리를 넘어도 머리 속으로 구멍이 뚫리지 않게 (눈 안쪽 구석 = 눈물언덕)
  const de = hyp3(ax - EYE[0], y - EYE[1], z - EYE[2]); if (de < 0.03) m = Math.min(m, de - 0.0108);
  return m;
}
// 정점마다 흩어진 점 (털 그늘): 규칙 없는 0~1
const hash3 = (x, y, z) => { const h = Math.sin(x * 12989.8 + y * 78233.1 + z * 37719.3) * 43758.5453; return h - Math.floor(h); };
function headSkinCol(x, y, z, tone) {
  const ax = Math.abs(x);
  const de = hyp3(ax - EYE[0], y - EYE[1], z - EYE[2]);
  if (de < 0.0114) return C(0xc98078).lerp(C(0xe0b4a8), sm(EYE[0] - 0.008, EYE[0], ax));   // 결막 · 눈물언덕
  let c = tone.clone().multiplyScalar(0.98 + 0.03 * wav(x, y, z, 3));
  c.lerp(C(0xd88a78), 0.2 * Math.exp(-((ax - 0.045) ** 2) / 0.0003 - ((y + 0.035) ** 2) / 0.0004) * (z < -0.02 ? 1 : 0));   // 볼 홍조
  // 수염 자리 (면도한 그늘)
  // 짧은 수염 (턱 · 볼 아래 · 콧수염 · 구레나룻): 볼 경계선은 입꼬리 옆에서 낮고 귀 쪽으로 올라감
  { const yC = mix(-0.058, -0.04, sm(0.03, 0.058, ax)) + 0.012 * sm(0.0, 0.02, z), cheek = sm(yC + 0.008, yC - 0.016, y) * sm(-0.14, -0.118, y) * sm(0.03, 0.005, z);
    const must = ax < 0.027 && z < -0.075 ? sm(-0.0455, -0.05, y) * sm(MOUTH_Y + 0.004, MOUTH_Y + 0.0075, y) * sm(0.027, 0.02, ax) : 0;
    const side = sm(0.058, 0.064, ax) * sm(0.012, 0.0, y) * sm(0.012, 0.002, z) * sm(-0.018, -0.006, z) * sm(-0.045, -0.025, y);   // 구레나룻 (귀 앞 좁게)
    const beard = Math.max(cheek, must, side * 0.8), sp = 0.65 + 0.35 * hash3(x, y, z);
    if (beard > 0) c.lerp(C(0x3e3028), 0.34 * beard * sp); }
  // 입술
  const lr = Math.hypot(ax / 0.0245, (y - MOUTH_Y - 0.0004) / (y > MOUTH_Y ? 0.0078 : 0.0098));
  if (z < -0.08) c.lerp(C(0xb46a60), sm(1.0, 0.82, lr) * 0.85);
  if (ax < 0.026 && z < -0.08) { const dl = Math.abs(y - (MOUTH_Y - 0.001 * (ax / 0.024) ** 2)); if (dl < 0.0022) c.lerp(C(0x6a3028), 0.6 * sm(0.0022, 0.0006, dl) * sm(0.026, 0.02, ax)); }   // 입술 사이 (부드럽게)
  // 콧구멍
  if (ax < 0.012 && y < -0.043 && y > -0.05 && z > -0.115 && z < -0.103 ) { const e = ell(ax - 0.0065, y + 0.0465, z + 0.111, 0.0042, 0.003, 0.0065); if (e < 0.0012) c.lerp(C(0x3a1a14), 0.8 * sm(0.0012, -0.0008, e)); }
  // 속눈썹 선 · 눈꺼풀 그늘
  const dE = hyp3(ax - EYE[0], y - EYE[1], z - EYE[2]);
  if (dE < 0.02 && z < -0.07) {
    const fis = fisD(ax, y, z, 0.0003);
    c.lerp(C(0x2a1a14), 0.75 * sm(0.0026, 0.0006, Math.abs(fis)));
    c.lerp(C(0xa87a6a), 0.25 * sm(0.02, 0.012, dE) * (y > EYE[1] ? 1 : 0.4));
  }
  // 눈썹
  const bt = clamp((ax - 0.0085) / 0.046, 0, 1), yb = 0.0128 + 0.0032 * Math.sin(Math.PI * Math.min(1, bt * 1.15)) - 0.004 * bt * bt, bw = 0.0058 * (1 - 0.45 * bt);
  if (z < -0.055 && bt > 0 && bt < 1) { const hairs = 0.72 + 0.28 * hash3(x, y, z);   // 결 (털 방향 줄)
    c.lerp(C(0x1c1510).multiplyScalar(0.9 + 0.2 * wav(x, y, z, 9)), 0.9 * hairs * sm(bw, bw * 0.4, Math.abs(y - yb)) * sm(0, 0.06, bt) * sm(1, 0.88, bt)); }
  // 짧은 머리 (머리선: 이마 · 관자 · 뒤)
  // 이마 0.05 → 관자 0.022 → 구레나룻 (귀 앞 -0.022) → 귀 위 0.012 → 뒤통수 -0.058
  let hl = mix(0.05, 0.03, sm(-0.085, -0.045, z) * sm(0.025, 0.06, ax));   // 이마 → 관자 (둥글게 이어짐)
  hl = mix(hl, 0.014, sm(-0.05, -0.012, z) * sm(0.04, 0.062, ax));          // 귀 위
  hl = mix(hl, -0.058, sm(0.0, 0.075, z));                                   // 귀 뒤 → 뒤통수 아래
  let hair = sm(hl - 0.003, hl + 0.007, y);
  if (hair > 0) { const sp = 0.7 + 0.3 * hash3(x, y, z);   // 빡빡 깎은 머리: 모근 그늘
    c.lerp(C(0x3a2d25), 0.5 * hair * sp); }
  return c;
}
// 머리 피부: 근육 바탕 격자 값(faceGrid)에서 지방 두께를 빼고, 목 아래는 몸 피부 거리장과 부드럽게 합침 → 턱 밑 · 목덜미가 매끈하게 이어짐
//   o: { tone, bodyF(x,y,z 월드), bodyW(p), bodyCol(p) }
export function headSkin(acc, X, o) {
  const { hc, B } = X, G = X.faceGrid, t0 = performance.now(), hb = B('anat_Occipital'), mb = B('anat_Mandible');
  const { val, exact, nx, ny, nz, lo, h } = G, sxy = nx * ny, sv = new Float32Array(val.length), YB = -0.03, KB = 0.016;
  const S4 = 4, cX = Math.ceil(nx / S4) + 1, cY = Math.ceil(ny / S4) + 1, coarse = new Float32Array(cX * cY * (Math.ceil(nz / S4) + 1)).fill(NaN);
  // 1차: 근육 격자 값으로 어림 → 2차: 표면이 지나는 칸의 꼭짓점 중 어림값이었던 곳만 정확히 다시 계산
  const done = new Uint8Array(val.length);
  const evalNode = (i, j, k, id, precise) => {
    const x = lo[0] + i * h, y = lo[1] + j * h, z = lo[2] + k * h;
    let v = val[id];
    if (precise && !exact[id]) v = mbase(x, y, z);
    // 1차의 먼 점(근육 표면에서 2cm 넘게 떨어진 어림값)은 덧살 계산 생략 (표면 근처는 2차에서 정확히)
    let m = v > 0.03 || (!precise && !exact[id] && v > 0.02) ? v - 0.004 : (!precise && !exact[id] && v < -0.02) ? v : skinFill(x, y, z, v - fatH(x, y, z));
    // 뒷목 (뒤통수 밑): 머리뼈 아래 오목한 곳을 목덜미 근육(승모근 · 머리널판근)이 메우므로 피부도 채움
    if (y < 0.006 && z > -0.016) m = smin(m, ell(x, y + 0.07, z - 0.05, 0.058, 0.055, 0.045), 0.012);
    if (y < -0.02 && Math.abs(x) > 0.014) m = smin(m, ell(Math.abs(x) - 0.045, y + 0.08, z - 0.026, 0.013, 0.036, 0.02), 0.01);   // 목빗근 위끝 (귀 밑 뒤쪽 · 턱뼈각 뒤, 턱보다 좁게)
    if (y < -0.07 && Math.abs(x) > 0.014) m = smin(m, ell(Math.abs(x) - 0.035, y + 0.11, z - 0.004, 0.025, 0.035, 0.028), 0.01);   // 목빗근 앞 (턱뼈각 밑 목 옆: 근육을 덮게)
    if (y < YB + 0.02) {
      const ci = Math.round(i / S4), cj = Math.round(j / S4), ck = Math.round(k / S4), cid = ci + cX * (cj + cY * ck);
      let b = coarse[cid]; if (b !== b) b = coarse[cid] = o.bodyF(lo[0] + ci * S4 * h + hc.x, lo[1] + cj * S4 * h + hc.y, lo[2] + ck * S4 * h + hc.z);
      if (Math.abs(b) < 0.016) b = o.bodyF(x + hc.x, y + hc.y, z + hc.z);
      const eb = sm(lo[1] + 0.045, lo[1] + 0.008, y);   // 그물 아래 끝: 몸 피부 거리장과 똑같아지게 (몸 그물과의 이음매가 턱처럼 보이지 않게)
      m = mix(m, smin(m + 0.03 * eb, b, mix(0.008, KB, sm(-0.005, 0.03, z)) * (1 - 0.9 * eb)) + 0.002 * sm(lo[1] + 0.012, lo[1] + 0.002, y), sm(YB + 0.02, YB - 0.012, y));
      // 몸 피부와 섞음: 앞 · 옆(턱 밑 · 턱뼈각 밑)은 좁게 (턱선이 또렷하게), 뒷목은 부드럽게 · 그물 맨 끝 1cm는 몸 그물 밑으로 살짝 숨김 · YB 위아래로 서서히 섞어 경계에 턱 · 홈이 지지 않게
    }
    return m;
  };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const id = i + nx * j + sxy * k; sv[id] = evalNode(i, j, k, id, false); if (exact[id]) done[id] = 1; }
  for (let pass = 0; pass < 3; pass++) {
    let fixed = 0;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const id = i + nx * j + sxy * k, s0 = sv[id] < 0;
      let mixd = false;
      for (let c = 1; c < 8 && !mixd; c++) if ((sv[id + (c & 1) + nx * ((c >> 1) & 1) + sxy * (c >> 2)] < 0) !== s0) mixd = true;
      if (!mixd) continue;
      for (let c = 0; c < 8; c++) {
        const q = id + (c & 1) + nx * ((c >> 1) & 1) + sxy * (c >> 2);
        if (done[q]) continue;
        done[q] = 1; fixed++; sv[q] = evalNode(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2), q, true);
      }
    }
    if (!fixed) break;
  }
  // 볼살 · 옆얼굴 지방: 넓게 흐린 거리장으로 오목한 곳만 메움 (볼록한 곳 · 윤곽은 그대로) — 광대 밑 · 깨물근 앞뒤 · 입가 옆이 울퉁불퉁하지 않게
  {
    const mx = Math.ceil(nx / 2), my = Math.ceil(ny / 2), mz = Math.ceil(nz / 2), mxy = mx * my, Cf = new Float32Array(mxy * mz);
    for (let k = 0; k < mz; k++) for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) {
      let a = 0, c = 0;
      for (let q = 0; q < 8; q++) { const ii = 2 * i + (q & 1), jj = 2 * j + ((q >> 1) & 1), kk = 2 * k + (q >> 2); if (ii < nx && jj < ny && kk < nz) { a += sv[ii + nx * jj + sxy * kk]; c++; } }
      Cf[i + mx * j + mxy * k] = Math.min(a / c, 0.02);
    }
    const H2 = 2 * h, sg = 0.011 / H2, KR = Math.ceil(2.6 * sg), KW = []; let ks = 0; for (let q = -KR; q <= KR; q++) { const w = Math.exp(-q * q / (2 * sg * sg)); KW.push(w); ks += w; }
    for (let q = 0; q < KW.length; q++) KW[q] /= ks;
    const line = new Float32Array(Math.max(mx, my, mz));
    for (let rep = 0; rep < 2; rep++) for (const [n_, st, n1, s1, n2, s2] of [[mx, 1, my, mx, mz, mxy], [my, mx, mx, 1, mz, mxy], [mz, mxy, mx, 1, my, mx]]) {
      for (let b = 0; b < n2; b++) for (let a = 0; a < n1; a++) {
        const base = a * s1 + b * s2;
        for (let i = 0; i < n_; i++) line[i] = Cf[base + i * st];
        for (let i = 0; i < n_; i++) { let v = 0; for (let q = -KR; q <= KR; q++) { const j = Math.min(n_ - 1, Math.max(0, i + q)); v += line[j] * KW[q + KR]; } Cf[base + i * st] = v; }
      }
    }
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const id = i + nx * j + sxy * k; if (Math.abs(sv[id]) > 0.016) continue;
      const x = lo[0] + i * h, y = lo[1] + j * h, z = lo[2] + k * h, ax = Math.abs(x);
      if (z > 0.03 || y > 0.03 || ax < 0.018) continue;
      let w = sm(0.018, 0.03, ax) * sm(0.024, 0.036, hyp3(ax - EYE[0], y - EYE[1], z - EYE[2])) * sm(0.012, 0.024, hyp3(ax / 1.5, y - MOUTH_Y, (z + 0.09) * 0.8))
        * sm(jawBY(Math.min(ax, 0.057)) + 0.002, jawBY(Math.min(ax, 0.057)) + 0.014, y) * sm(0.03, 0.012, y) * sm(0.03, 0.01, z);
      if (w <= 0) continue;
      const fx = Math.min(mx - 1.001, (i - 0.5) / 2), fy = Math.min(my - 1.001, (j - 0.5) / 2), fz = Math.min(mz - 1.001, (k - 0.5) / 2);
      const i0 = Math.max(0, Math.floor(fx)), j0 = Math.max(0, Math.floor(fy)), k0 = Math.max(0, Math.floor(fz)), u = Math.max(0, fx - i0), v = Math.max(0, fy - j0), t = Math.max(0, fz - k0);
      let bv = 0; for (let q = 0; q < 8; q++) { const ox = q & 1, oy = (q >> 1) & 1, oz = q >> 2; bv += Cf[(i0 + ox) + mx * (j0 + oy) + mxy * (k0 + oz)] * (ox ? u : 1 - u) * (oy ? v : 1 - v) * (oz ? t : 1 - t); }
      bv -= CHEEKFAT * Math.exp(-((ax - 0.05) ** 2) / 0.0007 - ((y + 0.05) ** 2) / 0.0016) * sm(0.012, -0.028, z);   // 볼살 (광대 밑 ~ 입가 옆)
      bv -= 0.8 * CHEEKFAT * Math.exp(-((ax - 0.036) ** 2) / 0.00035 - ((y + 0.03) ** 2) / 0.0005) * sm(-0.04, -0.06, z);   // 눈 밑 앞볼 (광대 앞 지방)
      if (bv < sv[id]) sv[id] += w * (bv - sv[id]);
    }
  }
  // 피하 지방처럼 근육 굴곡을 고르게: 2배 성긴 격자에서 흐린 거리장을 표면 근처에만 섞음 (눈 · 입술 · 코는 그대로)
  {
    const mx = Math.ceil(nx / 2), my = Math.ceil(ny / 2), mz = Math.ceil(nz / 2), mxy = mx * my, Cg = new Float32Array(mxy * mz);
    for (let k = 0; k < mz; k++) for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) {
      let a = 0, c = 0;
      for (let q = 0; q < 8; q++) { const ii = 2 * i + (q & 1), jj = 2 * j + ((q >> 1) & 1), kk = 2 * k + (q >> 2); if (ii < nx && jj < ny && kk < nz) { a += sv[ii + nx * jj + sxy * kk]; c++; } }
      Cg[i + mx * j + mxy * k] = a / c;
    }
    const KR = 4, KW = []; let ks = 0; for (let q = -KR; q <= KR; q++) { const w = Math.exp(-q * q / (2 * 1.6 * 1.6)); KW.push(w); ks += w; }
    for (let q = 0; q < KW.length; q++) KW[q] /= ks;
    const line = new Float32Array(Math.max(mx, my, mz));
    for (let rep = 0; rep < 2; rep++) for (const [n_, st, n1, s1, n2, s2] of [[mx, 1, my, mx, mz, mxy], [my, mx, mx, 1, mz, mxy], [mz, mxy, mx, 1, my, mx]]) {
      for (let b = 0; b < n2; b++) for (let a = 0; a < n1; a++) {
        const base = a * s1 + b * s2;
        for (let i = 0; i < n_; i++) line[i] = Cg[base + i * st];
        for (let i = 0; i < n_; i++) { let v = 0; for (let q = -KR; q <= KR; q++) { const j = Math.min(n_ - 1, Math.max(0, i + q)); v += line[j] * KW[q + KR]; } Cg[base + i * st] = v; }
      }
    }
    const H2 = 2 * h;
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const id = i + nx * j + sxy * k; if (Math.abs(sv[id]) > 0.012) continue;
      const x = lo[0] + i * h, y = lo[1] + j * h, z = lo[2] + k * h, ax = Math.abs(x);
      let w = sm(0.017, 0.028, hyp3(ax - EYE[0], y - EYE[1], z - EYE[2])) * sm(0.011, 0.024, hyp3(ax / 1.5, y - MOUTH_Y, (z + 0.09) * 0.7)) * sm(lo[1] + 0.006, lo[1] + 0.02, y);
      if (w <= 0) continue;
      if (z < -0.06 && ax < 0.03 && y > -0.06 && y < 0.02) { w *= sm(0.002, 0.012, noseD(x, y, z)); if (w <= 0) continue; }
      const fx = Math.min(mx - 1.001, (i - 0.5) / 2), fy = Math.min(my - 1.001, (j - 0.5) / 2), fz = Math.min(mz - 1.001, (k - 0.5) / 2);
      const i0 = Math.max(0, Math.floor(fx)), j0 = Math.max(0, Math.floor(fy)), k0 = Math.max(0, Math.floor(fz)), u = Math.max(0, fx - i0), v = Math.max(0, fy - j0), t = Math.max(0, fz - k0);
      let bv = 0; for (let q = 0; q < 8; q++) { const ox = q & 1, oy = (q >> 1) & 1, oz = q >> 2; bv += Cg[(i0 + ox) + mx * (j0 + oy) + mxy * (k0 + oz)] * (ox ? u : 1 - u) * (oy ? v : 1 - v) * (oz ? t : 1 - t); }
      sv[id] += w * (bv - sv[id]);
    }
  }
  const geo = meshVals(sv, nx, ny, nz, lo, h);
  // 살짝 다듬기 (Taubin): 눈 · 입술 · 코 · 아래 경계는 그대로
  const p = geo.attributes.position, n = p.count, P = p.array, ix = geo.index.array, wt = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ax = Math.abs(x);
    wt[i] = sm(0.0145, 0.024, hyp3(ax - EYE[0], y - EYE[1], z - EYE[2])) * mix(0.25, 1, sm(0.012, 0.024, hyp3(ax / 1.5, y - MOUTH_Y, (z + 0.09) * 0.8)))
      * mix(0.35, 1, sm(0.0, 0.007, noseD(x, y, z))) * sm(lo[1] + 0.004, lo[1] + 0.012, y);
  }
  const nb = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < ix.length; i += 3) for (let e = 0; e < 3; e++) { const a = ix[i + e], b = ix[i + (e + 1) % 3]; nb[a].add(b); nb[b].add(a); }
  const NB = nb.map(s_ => [...s_]), tmp = new Float32Array(n * 3);
  for (let it = 0; it < 120; it++) {
    const lam = it % 2 ? -0.53 : 0.5;
    for (let i = 0; i < n; i++) {
      const L = NB[i]; if (!L.length || !wt[i]) { tmp[i * 3] = P[i * 3]; tmp[i * 3 + 1] = P[i * 3 + 1]; tmp[i * 3 + 2] = P[i * 3 + 2]; continue; }
      let ax = 0, ay = 0, az = 0; for (const q of L) { ax += P[q * 3]; ay += P[q * 3 + 1]; az += P[q * 3 + 2]; }
      const k = lam * wt[i], c = 1 / L.length;
      tmp[i * 3] = P[i * 3] + k * (ax * c - P[i * 3]); tmp[i * 3 + 1] = P[i * 3 + 1] + k * (ay * c - P[i * 3 + 1]); tmp[i * 3 + 2] = P[i * 3 + 2] + k * (az * c - P[i * 3 + 2]);
    }
    P.set(tmp);
  }
  geo.computeVertexNormals();
  // 머리 쪽인지 몸(목) 쪽인지: 두 거리장 중 가까운 쪽
  const bodyness = new Float32Array(n), cols = [];
  const W = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    let b = 0;
    if (y < YB) { const hd = mbase(x, y, z) - fatH(x, y, z), bd = o.bodyF(x + hc.x, y + hc.y, z + hc.z); b = sm(0.004, -0.004, bd - hd); }
    bodyness[i] = b;
  }
  // 아래턱 몫 · 몸 몫을 메시 위에서 고르게 퍼뜨림 (턱밑 · 목에서 갑자기 바뀌면 움직일 때 살이 찢어짐)
  const jaw = new Float32Array(n);
  for (let i = 0; i < n; i++) { const y = P[i * 3 + 1], z = P[i * 3 + 2]; jaw[i] = sm(MOUTH_Y + 0.001, MOUTH_Y - 0.006, y) * (z < -0.03 ? 1 : sm(-0.075, -0.09, y)); }
  {
    const ix = geo.index.array;
    const adj = Array.from({ length: n }, () => []);
    for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) { const a = ix[t + e], c = ix[t + (e + 1) % 3]; adj[a].push(c); }
    const sm1 = (A, it, keep) => { const T = new Float32Array(n);
      for (let r = 0; r < it; r++) { for (let i = 0; i < n; i++) { const L = adj[i]; if (!L.length || keep(i)) { T[i] = A[i]; continue; } let q = 0; for (const j of L) q += A[j]; T[i] = 0.5 * A[i] + 0.5 * q / L.length; } A.set(T); } };
    // 입 · 입술 둘레는 그대로 (입이 벌어질 때 윗입술이 따라 내려가지 않게)
    sm1(jaw, 40, (i) => P[i * 3 + 2] < -0.075 && P[i * 3 + 1] > -0.1);
    sm1(bodyness, 40, (i) => P[i * 3 + 1] > YB);
  }
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], b = bodyness[i];
    W.set(x + hc.x, y + hc.y, z + hc.z);
    const ch = headSkinCol(x, y, z, o.tone);
    cols.push(b > 0 ? ch.lerp(o.bodyCol(W), b) : ch);
  }
  moveGeo(geo, hc);
  let k = 0, kw = 0;
  acc.add(geo, (v) => {
    const i = kw++, b = bodyness[i], wm = jaw[i];
    const head = [[hb, 1 - wm], [mb, wm]];
    if (b <= 0) return head;
    return [...head.map(([bb, w]) => [bb, w * (1 - b)]), ...o.bodyW(v).map(([bb, w]) => [bb, w * b])];
  }, () => cols[k++]);
  X.skinEar = [acc.n];
  for (const s of [-1, 1]) acc.add(earGeo(s, hc), () => [[hb, 1]], (v) => earCol(v, s, hc).lerp(o.tone, 0.55));
  X.skinEar.push(acc.n);
  for (const s of [-1, 1]) {
    const ec = [hc.x + s * EYE[0], hc.y + EYE[1], hc.z + EYE[2]];
    acc.add(eyeGeo(ec, 0.0116), () => [[hb, 1]], (v) => eyeCol(v, ec, 0.0116));
  }
  X.faceGrid = null;
  return performance.now() - t0;
}
