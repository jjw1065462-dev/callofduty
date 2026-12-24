// 급습 장비 1인칭 모델: 배터링 램(문 부수는 쇠 통나무) · 진압 방패
// 좌표: 앞이 -z, 위가 +y. 단위 m. 움직임은 weapons/raidGear.js
import * as THREE from 'three';
import { roundBox, add } from './geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cylZ = (g, r, z0, z1, mat, y = 0, r1 = r, seg = 28) => add(g, new THREE.CylinderGeometry(r1, r, Math.abs(z1 - z0), seg), mat, 0, y, (z0 + z1) / 2, Math.PI / 2);   // r: 뒤(+z), r1: 앞

export function buildGear({ M, A, L }) {
  // ───── 배터링 램: 굵은 쇠 통 + 넓은 타격판 + 위쪽 손잡이 두 개 ─────
  function ram() {
    const g = new THREE.Group(); g.name = 'ram';
    const body = L.flat(0x1d2023, 0.5, 0.6), worn = L.flat(0x5c6064, 0.36, 0.85), grip = L.flat(0x141516, 0.92), warn = L.flat(0xb9862a, 0.62, 0.1);
    cylZ(g, 0.056, 0.2, -0.36, body); cylZ(g, 0.058, 0.215, 0.19, M.black); cylZ(g, 0.05, 0.222, 0.215, M.black);
    cylZ(g, 0.056, -0.36, -0.385, M.black, 0, 0.076); cylZ(g, 0.076, -0.385, -0.42, body); cylZ(g, 0.076, -0.42, -0.428, worn, 0, 0.07);   // 타격판: 모서리가 닳아 번들거림
    for (const z of [-0.3, 0.13]) cylZ(g, 0.0572, z - 0.012, z + 0.012, warn);                       // 노란 띠
    // 손잡이: 가로 봉 두 개 (앞은 왼손 · 뒤는 오른손), 통 위로 솟은 기둥에 달림
    for (const [z, x0, x1] of [[-0.19, -0.125, 0.035], [0.1, -0.035, 0.125]]) {
      for (const x of [x0 + 0.012, x1 - 0.012]) { const k = Math.abs(x) > 0.05 ? 1 : 0; add(g, new THREE.CylinderGeometry(0.008, 0.008, k ? 0.1 : 0.05, 12), M.black, x * (k ? 0.72 : 1), k ? 0.062 : 0.076, z, 0, 0, k ? -Math.sign(x) * 0.72 : 0); }
      const c = (x0 + x1) / 2, l = x1 - x0;
      add(g, new THREE.CylinderGeometry(0.0095, 0.0095, l, 14), M.black, c, 0.1, z, 0, 0, Math.PI / 2);
      add(g, new THREE.CylinderGeometry(0.0155, 0.0155, l - 0.034, 18), grip, c, 0.1, z, 0, 0, Math.PI / 2);
    }
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.21, -0.02, 0.5); lh.elbow.set(-0.26, -0.02, 0.24);
    rh.grasp(V(0.05, 0.1, 0.1), V(1, 0, 0), V(0, 1, 0.45), 0.0165, { thumb: [16, 36, 24] });
    lh.grasp(V(-0.05, 0.1, -0.19), V(1, 0, 0), V(0, 1, 0.45), 0.0165, { thumb: [16, 36, 24] });
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    return { group: g, arms: { r: rh, l: lh }, hip: [0.03, -0.27, -0.42], hipRot: [0.1, 0.04, 0], ads: [0.03, -0.27, -0.42] };
  }

  // ───── 진압 방패: 살짝 휜 검은 판 + 위쪽 투명창, 안쪽 손잡이를 왼손으로 쥠 ─────
  const W = 0.44, H = 0.8, TOP = 0.13, WX = 0.165, WY0 = -0.075, WY1 = 0.085;   // 창: x ±WX, y WY0~WY1 (방패 좌표, 위 끝 = TOP)
  const bend = (x) => 0.55 * x * x, corner = 0.045;
  // 휜 격자판: keep(x,y) 인 칸만. 모서리는 둥글게 당겨 넣음
  const sheet = (x0, x1, y0, y1, nx, ny, off, keep, round) => {
    const P = [], U = [], I = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      let x = x0 + (x1 - x0) * i / nx, y = y0 + (y1 - y0) * j / ny;
      if (round) { const cx = Math.max(0, Math.abs(x) - (W / 2 - corner)), my = (y0 + y1) / 2, cy = Math.max(0, Math.abs(y - my) - ((y1 - y0) / 2 - corner)); if (cx && cy) { const k = corner / Math.max(corner, Math.hypot(cx, cy)); x -= Math.sign(x) * cx * (1 - k); y -= Math.sign(y - my) * cy * (1 - k); } }
      P.push(x, y, bend(x) + off); U.push(x, y);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (x1 - x0) * (i + 0.5) / nx, y = y0 + (y1 - y0) * (j + 0.5) / ny; if (keep && !keep(x, y)) continue;
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, d, a, d, c);
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); return q;
  };
  const tubeOf = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.12), pts.length * 3, r, 8, true);
  const ring = (hw, y0, y1, c) => { const p = [], S = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; for (const [sx, sy] of S) for (let k = 0; k <= 4; k++) { const t = k / 4 * Math.PI / 2, f = sx * sy > 0 ? t : Math.PI / 2 - t; const x = sx * (hw - c + c * Math.cos(f)), y = sy > 0 ? y1 - c + c * Math.sin(f) : y0 + c - c * Math.sin(f); p.push(V(x, y, bend(x))); }
    const out = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; out.push(a); const d = a.distanceTo(b); if (d > 0.06) { const n = Math.floor(d / 0.05); for (let k = 1; k < n; k++) { const q = a.clone().lerp(b, k / n); q.z = bend(q.x); out.push(q); } } }); return out; };
  function shield() {
    const g = new THREE.Group(); g.name = 'shield';
    const poly = L.flat(0x34383c, 0.6, 0.1), foam = L.flat(0x191b1d, 0.96), strap = L.flat(0x2b2d26, 0.95), rim = L.flat(0x101112, 0.8);
    const y0 = TOP - H, hole = (x, y) => !(Math.abs(x) < WX && y > WY0 && y < WY1);
    const nx = 16, ny = 40;
    add(g, sheet(-W / 2, W / 2, y0, TOP, 48, 100, 0, hole, true), poly, 0, 0, 0);                      // 안쪽 면 (플레이어가 보는 쪽)
    const back = sheet(-W / 2, W / 2, y0, TOP, nx, ny, -0.009, hole, true); back.index.array.reverse(); back.computeVertexNormals(); add(g, back, poly, 0, 0, 0);
    add(g, tubeOf(ring(W / 2, y0, TOP, corner), 0.0075), rim, 0, 0, -0.004);                           // 테두리 고무
    add(g, tubeOf(ring(WX + 0.002, WY0 - 0.002, WY1 + 0.002, 0.012), 0.0085), M.black, 0, 0, 0.001);   // 창틀
    for (const sx of [-1, 1]) for (const y of [WY0 - 0.004, 0.005, WY1 + 0.004]) add(g, new THREE.CylinderGeometry(0.0042, 0.0042, 0.006, 10), M.steel, sx * (WX + 0.003), y, bend(WX) + 0.009, Math.PI / 2);
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xa9c7bd, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide });
    const win = add(g, sheet(-WX, WX, WY0, WY1, 16, 4, -0.004), glass, 0, 0, 0, 0, 0, 0, false); win.renderOrder = 4;
    // 안쪽: 충격 흡수 패드 · 팔뚝 끈 · 세로 손잡이
    add(g, roundBox(0.32, 0.135, 0.022, 0.009), foam, -0.01, -0.158, 0.014);
    const hx = 0.095, hy = -0.155, hz = 0.088;
    for (const s of [-1, 1]) add(g, roundBox(0.02, 0.014, hz - 0.004, 0.004), M.black, hx, hy + s * 0.062, hz / 2 + 0.004);
    add(g, new THREE.CylinderGeometry(0.0145, 0.0145, 0.118, 18), foam, hx, hy, hz);
    for (const x of [-0.05, -0.125]) { const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; p.push(V(x, hy + Math.cos(a) * 0.062, 0.02 + Math.sin(a) * 0.112)); } const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 24, 0.012, 6); t.scale(1, 1, 1); add(g, t, strap, 0, 0, 0); }
    for (const y of [-0.3, -0.5]) add(g, roundBox(0.36, 0.022, 0.012, 0.004), M.black, 0, y, 0.022);   // 보강대
    const lh = A.arm(-1); lh.elbow.set(-0.3, -0.3, 0.14);
    lh.grasp(V(hx, hy, hz), V(0, 1, 0), V(-0.25, 0, -1), 0.0155, { thumb: [18, 34, 22] }); lh.update(); g.add(lh.group);
    return { group: g, arms: { l: lh }, hip: [-0.27, -0.045, -0.5], hipRot: [0, 0.1, 0.015], ads: [-0.3, -0.05, -0.52], win: { WX, WY0, WY1, bend } };
  }
  return { ram: ram(), shield: shield() };
}
