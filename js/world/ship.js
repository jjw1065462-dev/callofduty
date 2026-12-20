// 임무 2 '화물선 급습' 맵: 기본 항구 안벽에 붙어 있는, 올라가서 싸울 수 있는 화물선
//   부두(y 0) → 현문 계단 → 갑판(y D) → 2번 화물칸(열린 해치, 안쪽 계단으로 y −0.6) / 선미 거주구 바깥 계단 → 선교(y D+5.6)
//   좌표: x 동쪽(뱃머리), z 북쪽(안벽 쪽). 적 AI 는 층을 오르내리지 못하므로 묶음마다 자기 층에서만 싸움
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';

const D = 5.4, ZC = -48.5;
export const SHIP = {
  D, zc: ZC, bridgeY: D + 5.6, holdY: -0.6,
  hold: { x0: -12, x1: 4, z0: -55.5, z1: -41.5 },     // 2번 화물칸 안쪽
  hole: { x0: -11, x1: 3, z0: -54.5, z1: -42.5 },     // 열린 해치 구멍
  bridge: { x0: -41, x1: -33.6, z0: -55, z1: -41.5 },
  gangGap: [-24.4, -22.6],                             // 현문 쪽 뱃전 틈
  quayGap: [-15.6, -13.8],                             // 안벽 추락 방지 벽의 틈 (현문 계단 아래)
};
// 갑판 높이의 선체 외곽 (x, z)
const OUTLINE = [[-45, -54], [-43.5, -57.5], [30, -57.5], [40, -54.5], [46, -48.5], [40, -42.5], [30, -39.5], [-43.5, -39.5], [-45, -43]];
const HATCH = [[-27, -15], [-11, 3], [7, 19], [23, 31]];   // 해치 x 범위 (z −54.5 ~ −42.5), 두 번째가 열린 2번 화물칸
const HZ0 = -54.5, HZ1 = -42.5;
const SUP = { x0: -44.5, x1: -33, z0: -54.5, z1: -42.5 };   // 거주구 덩어리 (2개 층)

// 작전 지도용 평면 (three 없이 숫자만): 로비에서 다른 맵의 임무를 볼 때도 그림
export function shipPlan() {
  const f = [];
  f.push({ x: -7.25, z: ZC, w: 75.5, d: 18, rot: 0, c: '#2b333b' }, { x: 35, z: ZC, w: 10, d: 13, rot: 0, c: '#2b333b' }, { x: 43, z: ZC, w: 6, d: 6, rot: 0, c: '#2b333b' });
  HATCH.forEach(([a, b], i) => f.push({ x: (a + b) / 2, z: (HZ0 + HZ1) / 2, w: b - a, d: HZ1 - HZ0, rot: 0, c: i === 1 ? '#11161b' : '#4e5c66' }));
  f.push({ x: (SUP.x0 + SUP.x1) / 2, z: ZC, w: SUP.x1 - SUP.x0, d: SUP.z1 - SUP.z0, rot: 0, c: '#d8d4c8' });
  f.push({ x: -19.7, z: -37.5, w: 9.8, d: 1.4, rot: 0, c: '#c9a227' });
  return { footprints: f, roads: [] };
}

export function buildShip(api) {
  const { scene, physics, L, PM, container, crate, car, lamps, interactables, k, baseGround } = api;
  const geos = new Map();
  const put = (mat, g) => { if (g.index) g = g.toNonIndexed(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); let a = geos.get(mat); if (!a) geos.set(mat, a = []); a.push(g); };
  const col = (x0, y0, z0, x1, y1, z1, rot = 0) => physics.addStaticBox((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2, rot);
  // 상자: 최소·최대 좌표
  const bx = (mat, x0, y0, z0, x1, y1, z1, collide = true) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); put(mat, g);
    if (collide) col(x0, y0, z0, x1, y1, z1);
  };
  // 두 점(a→b) 사이 수직 판 (뱃전 등)
  const plate = (mat, ax, az, bx_, bz, y0, y1, th, colH = 0) => {
    const dx = bx_ - ax, dz = bz - az, len = Math.hypot(dx, dz), a = Math.atan2(-dz, dx);
    const g = new THREE.BoxGeometry(len, y1 - y0, th); g.rotateY(a); g.translate((ax + bx_) / 2, (y0 + y1) / 2, (az + bz) / 2); put(mat, g);
    if (colH) physics.addStaticBox((ax + bx_) / 2, y0 + colH / 2, (az + bz) / 2, len / 2, colH / 2, Math.max(th, 0.1) / 2, a);
  };
  const cyl = (mat, x, y0, z, r, h, seg = 16, r2 = r) => { const g = new THREE.CylinderGeometry(r, r2, h, seg); g.translate(x, y0 + h / 2, z); put(mat, g); };
  const rod = (mat, a, b, r = 0.025) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); put(mat, g);
  };
  // 난간: 점들을 따라 기둥 + 위·중간 가로대 (h 높이). 충돌은 따로
  const railing = (mat, pts, h = 1.05, step = 1.2) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay, az] = pts[i], [bx_, by, bz] = pts[i + 1], len = Math.hypot(bx_ - ax, bz - az), n = Math.max(1, Math.round(len / step));
      for (let j = 0; j <= n; j++) { const t = j / n, x = ax + (bx_ - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; rod(mat, [x, y, z], [x, y + h, z], 0.022); }
      rod(mat, [ax, ay + h, az], [bx_, by + h, bz], 0.03); rod(mat, [ax, ay + h * 0.5, az], [bx_, by + h * 0.5, bz], 0.018);
    }
  };
  const ps = (c, rust = 0.35, tri = 1.2) => PM ? PM.paintedSteel(c, rust, tri) : L.flat(c, 0.6, 0.3);
  const M = {
    bottom: PM ? PM.hull(0xd0a8a0) : L.flat(0x5a1d16, 0.7, 0.2),
    side: ps(0x3a4754, 0.28, 0.35),
    deck: ps(0x6b3c2d, 0.55, 1.0),
    coaming: ps(0x4c5a64, 0.4, 1.0),
    white: ps(0xd8d4c8, 0.22, 0.8),
    yellow: ps(0xd2a12a, 0.3, 1.0),
    steel: ps(0x5b6267, 0.45, 1.0),
    hold: PM ? PM.rustySteel(0xa29d92, 0.55) : L.flat(0x5a5650, 0.8, 0.4),
    holdFloor: PM ? PM.rustySteel(0x77736a, 0.75) : L.flat(0x45433f, 0.9, 0.3),
    rail: L.flat(0xc9c2ae, 0.5, 0.5),
    dark: L.flat(0x202327, 0.7, 0.35),
    rope: L.flat(0x8f7a52, 0.95, 0),
    green: L.flat(0x434e2f, 0.8, 0.05),
    stencil: L.flat(0xcfc7a0, 0.8, 0),
    orange: L.flat(0xd8611c, 0.55, 0),
    wood: L.flat(0x6b5236, 0.9, 0),
    floor: L.flat(0x3b4046, 0.6, 0.1),
    glass: new THREE.MeshStandardMaterial({ color: 0x9ab8c8, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.22, depthWrite: false }),
    lit: new THREE.MeshStandardMaterial({ color: 0x2a2418, emissive: 0xffd49a, emissiveIntensity: 0.85, roughness: 0.4 }),
    win: new THREE.MeshStandardMaterial({ color: 0x0d1318, roughness: 0.1, metalness: 0.6 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x041008, emissive: 0x3fd08c, emissiveIntensity: 0.45, roughness: 0.3 }),
    radar: new THREE.MeshStandardMaterial({ color: 0x03080c, emissive: 0x2aa6ff, emissiveIntensity: 0.4, roughness: 0.3 }),
    red: new THREE.MeshBasicMaterial({ color: 0xff3020 }), whiteL: new THREE.MeshBasicMaterial({ color: 0xfff4e0 }),
  };
  const rnd = (() => { let s = 4711; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const fp = (x0, z0, x1, z1, c) => k.footprints.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, rot: 0, c });

  // ───── 선체: 아래 붉은 칠, 위 검푸른 칠. 윗부분은 2번 화물칸 자리가 비어 있음 ─────
  const S = (pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -(z - ZC))));
  const rect = (r) => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];
  const ext = (shape, y0, y1, mat) => { const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, ZC); put(mat, g); };
  ext(S(OUTLINE), -6, -0.9, M.bottom);
  { const sh = S(OUTLINE); sh.holes.push(new THREE.Path(rect(SHIP.hold).map(([x, z]) => new THREE.Vector2(x, -(z - ZC))))); ext(sh, -0.9, D - 0.03, M.side); }
  // 흘수선 흰 띠
  for (let i = 0; i < OUTLINE.length; i++) { const [ax, az] = OUTLINE[i], [bx_, bz] = OUTLINE[(i + 1) % OUTLINE.length]; plate(M.white, ax, az, bx_, bz, -1.0, -0.8, 0.02); }
  // 갑판 (해치 구멍 뚫린 판)
  {
    const sh = S(OUTLINE); sh.holes.push(new THREE.Path(rect(SHIP.hole).map(([x, z]) => new THREE.Vector2(x, -(z - ZC)))));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, D, ZC); put(M.deck, g);
    const H = SHIP.hole;
    col(-45.5, D - 0.4, -57.6, H.x0, D, -39.4); col(H.x1, D - 0.4, -57.6, 46.5, D, -39.4);
    col(H.x0, D - 0.4, -57.6, H.x1, D, H.z0); col(H.x0, D - 0.4, H.z1, H.x1, D, -39.4);
  }
  // 뱃전 (철판 + 손잡이 테), 현문 자리만 틈
  for (let i = 0; i < OUTLINE.length; i++) {
    const [ax, az] = OUTLINE[i], [bx_, bz] = OUTLINE[(i + 1) % OUTLINE.length];
    const segs = az === -39.5 && bz === -39.5 ? [[ax, SHIP.gangGap[1]], [SHIP.gangGap[0], bx_]] : [[ax, bx_]];
    for (const [x0, x1] of segs) {
      const t0 = (x0 - ax) / ((bx_ - ax) || 1), t1 = (x1 - ax) / ((bx_ - ax) || 1);
      const p0 = [x0, az + (bz - az) * (bx_ === ax ? 0 : t0)], p1 = [x1, az + (bz - az) * (bx_ === ax ? 1 : t1)];
      plate(M.side, p0[0], p0[1], p1[0], p1[1], D - 0.05, D + 1.0, 0.14, 1.75);
      plate(M.rail, p0[0], p0[1], p1[0], p1[1], D + 1.0, D + 1.08, 0.22);
    }
  }
  fp(-45, -57.5, 30, -39.5, '#2b333b'); fp(30, -54.5, 40, -42.5, '#2b333b'); fp(40, -51, 46, -46, '#2b333b');

  // ───── 해치: 1·3·4번은 덮개 위 컨테이너, 2번은 열려 있음 ─────
  const COLS = ['red', 'blue', 'green', 'orange', 'grey', 'white', 'maroon', 'navy'];
  HATCH.forEach(([x0, x1], i) => {
    if (i === 1) return;
    bx(M.coaming, x0, D, HZ0, x1, D + 1.5, HZ1);
    for (let x = x0 + (x1 - x0) / 3; x < x1 - 0.5; x += (x1 - x0) / 3) bx(M.steel, x - 0.08, D + 1.5, HZ0 + 0.2, x + 0.08, D + 1.6, HZ1 - 0.2, false);   // 덮개 이음매
    for (const z of [HZ0 + 0.25, HZ1 - 0.25]) for (let x = x0 + 1; x < x1; x += 2) bx(M.dark, x - 0.15, D + 0.2, z - 0.06 * Math.sign(z - ZC) - 0.03, x + 0.15, D + 0.5, z - 0.06 * Math.sign(z - ZC) + 0.03, false);   // 고정쇠
    fp(x0, HZ0, x1, HZ1, '#4e5c66');
    // 컨테이너 (2단까지: 위쪽 크레인 스프레더와 안 닿게)
    const rows = [-53.1, -50.4, -46.6, -43.9], xs = x1 - x0 >= 12 ? [x0 + 3.1, x0 + 9.3] : [(x0 + x1) / 2];
    for (const z of rows) for (const x of xs) {
      if (rnd() < 0.18) continue;
      const h = 1 + Math.floor(rnd() * 2);
      for (let j = 0; j < h; j++) container(x + (rnd() - 0.5) * 0.1, D + 1.5 + j * 2.6, z, (rnd() - 0.5) * 0.02, COLS[Math.floor(rnd() * COLS.length)]);
    }
  });
  // 2번 해치 둘레 턱 (북쪽에 화물칸 계단 들머리)
  {
    const H = SHIP.hole, T = 0.3, Y1 = D + 1.5;
    bx(M.coaming, H.x0 - T, D, H.z0 - T, H.x1 + T, Y1, H.z0);
    bx(M.coaming, -9.6, D, H.z1, H.x1 + T, Y1, H.z1 + T);
    bx(M.coaming, H.x0 - T, D, H.z0, H.x0, Y1, H.z1 + T);
    bx(M.coaming, H.x1, D, H.z0, H.x1 + T, Y1, H.z1);
    fp(H.x0, H.z0, H.x1, H.z1, '#11161b');
    // 해치 구멍 아래 갑판 두께(화물칸에서 올려다보는 천장)
    const R = SHIP.hold;
    bx(M.coaming, R.x0, D - 0.4, R.z0, R.x1, D - 0.03, H.z0, false); bx(M.coaming, R.x0, D - 0.4, H.z1, R.x1, D - 0.03, R.z1, false);
    bx(M.coaming, R.x0, D - 0.4, H.z0, H.x0, D - 0.03, H.z1, false); bx(M.coaming, H.x1, D - 0.4, H.z0, R.x1, D - 0.03, H.z1, false);
    // 열어 젖힌 해치 덮개 (뱃머리 쪽 갑판 위에 접혀 있음)
    for (let j = 0; j < 2; j++) bx(M.coaming, 3.6 + j * 0.1, D + 0.1 + j * 0.62, -54, 6.6 - j * 0.1, D + 0.7 + j * 0.62, -43, true);
  }

  // ───── 2번 화물칸 ─────
  {
    const R = SHIP.hold, Y0 = SHIP.holdY, Y1 = D - 0.4;
    bx(M.holdFloor, R.x0, Y0 - 0.4, R.z0, R.x1, Y0, R.z1);
    // 벽 (안쪽 녹슨 철판 + 갈빗대), 충돌은 바깥쪽 두꺼운 판
    bx(M.hold, R.x0, Y0, R.z1 - 0.06, R.x1, Y1, R.z1, false); bx(M.hold, R.x0, Y0, R.z0, R.x1, Y1, R.z0 + 0.06, false);
    bx(M.hold, R.x0, Y0, R.z0, R.x0 + 0.06, Y1, R.z1, false); bx(M.hold, R.x1 - 0.06, Y0, R.z0, R.x1, Y1, R.z1, false);
    col(R.x0, Y0, R.z1, R.x1, Y1, R.z1 + 0.4); col(R.x0, Y0, R.z0 - 0.4, R.x1, Y1, R.z0);
    col(R.x0 - 0.4, Y0, R.z0, R.x0, Y1, R.z1); col(R.x1, Y0, R.z0, R.x1 + 0.4, Y1, R.z1);
    for (let x = R.x0 + 1; x < R.x1; x += 2) for (const z of [R.z0 + 0.06, R.z1 - 0.06]) bx(M.hold, x - 0.1, Y0, z - 0.12, x + 0.1, Y1, z + 0.12, false);
    for (const z of [R.z0 + 0.15, R.z1 - 0.15]) bx(M.hold, R.x0, 2.3, z - 0.1, R.x1, 2.45, z + 0.1, false);
    // 수밀문 (양 끝 벽, 증원이 들어오는 곳)
    for (const [x, s] of [[R.x0 + 0.07, 1], [R.x1 - 0.07, -1]]) {
      bx(M.dark, x - 0.04, Y0, -50.1, x + 0.04, Y0 + 1.95, -48.9, false);
      bx(M.steel, x - 0.07 + 0.03 * s, Y0 + 0.1, -50.3, x + 0.07 + 0.03 * s, Y0 + 2.1, -50.1, false); bx(M.steel, x - 0.07 + 0.03 * s, Y0 + 0.1, -48.9, x + 0.07 + 0.03 * s, Y0 + 2.1, -48.7, false);
      bx(M.steel, x - 0.07 + 0.03 * s, Y0 + 1.95, -50.3, x + 0.07 + 0.03 * s, Y0 + 2.1, -48.7, false);
    }
    // 계단: 북쪽 턱의 틈 → 층참 → 동쪽으로 30칸 내려감
    const SZ0 = -43.9, SZ1 = -42.5;
    bx(M.steel, R.x0 + 1, Y0, SZ0, -9.6, D, SZ1);
    for (let i = 1; i <= 30; i++) {
      const xa = -9.6 + 0.3 * (i - 1), xb = xa + 0.3, top = D - 0.2 * i;
      bx(M.steel, xa, Y0, SZ0, xb, top, SZ1);
      bx(M.yellow, xa, top, SZ0 + 0.02, xa + 0.06, top + 0.012, SZ1 - 0.02, false);
    }
    railing(M.yellow, [[R.x0 + 1, D, SZ0], [-9.6, D, SZ0], [-0.6, Y0, SZ0]], 1.0, 0.9);
    col(R.x0 + 1, D, SZ0 - 0.05, -9.6, D + 1.1, SZ0);
    for (let i = 0; i < 30; i += 5) col(-9.6 + 0.3 * i, D - 0.2 * (i + 5), SZ0 - 0.05, -9.6 + 0.3 * (i + 5), D - 0.2 * i + 1.0, SZ0);
    // 화물: 군용 무기 상자(밀수품) — 하나는 뚜껑이 열려 소총이 보임
    const box = (x0, z0, x1, z1, h, y = Y0) => { bx(M.green, x0, y, z0, x1, y + h, z1); bx(M.stencil, x0 + 0.1, y + h * 0.45, z1 + 0.002, x0 + 0.5, y + h * 0.6, z1 + 0.006, false); };
    for (const [x, z] of [[-5.6, -54.7], [-4.3, -54.7], [-5.6, -53.6], [-0.2, -54.7], [1.1, -54.7]]) { box(x, z, x + 1.2, z + 1.0, 0.6); if (rnd() < 0.6) box(x + 0.05, z + 0.05, x + 1.15, z + 0.95, 0.6, Y0 + 0.6); }
    // 열린 상자
    const ox0 = -2.9, oz0 = -54.7, ox1 = -1.7, oz1 = -53.7;
    bx(M.green, ox0, Y0, oz0, ox1, Y0 + 0.55, oz0 + 0.06); bx(M.green, ox0, Y0, oz1 - 0.06, ox1, Y0 + 0.55, oz1);
    bx(M.green, ox0, Y0, oz0, ox0 + 0.06, Y0 + 0.55, oz1); bx(M.green, ox1 - 0.06, Y0, oz0, ox1, Y0 + 0.55, oz1); bx(M.green, ox0, Y0, oz0, ox1, Y0 + 0.08, oz1, false);
    for (let j = 0; j < 4; j++) { const z = oz0 + 0.2 + j * 0.2; bx(M.dark, ox0 + 0.12, Y0 + 0.3, z - 0.035, ox1 - 0.15, Y0 + 0.37, z + 0.035, false); bx(M.dark, ox0 + 0.4, Y0 + 0.22, z - 0.02, ox0 + 0.5, Y0 + 0.32, z + 0.02, false); }
    { const g = new THREE.BoxGeometry(1.2, 0.05, 1.0); g.rotateX(0.9); g.translate((ox0 + ox1) / 2, Y0 + 0.75, oz1 + 0.25); put(M.green, g); }
    interactables.push({ type: 'terminal', id: 'cargo', pos: new THREE.Vector3((ox0 + ox1) / 2, Y0 + 1.0, oz1 + 0.5), enabled: false, label: '화물 확인' });
    // 엄폐: 벽 쪽 컨테이너, 나무 상자 더미, 드럼통 팔레트
    container(-8.9, Y0, -54.2, 0, 'blue');
    crate(0.9, Y0, -47.3, 1.1, 0.2); crate(0.95, Y0 + 1.1, -47.25, 0.8, 0.5); crate(-2.2, Y0, -48.4, 1.1, -0.1); crate(1.6, Y0, -52.8, 1.1, 0.4);
    for (const [x, z, s] of [[-7, -46.5, 1.1], [-5.8, -46.7, 0.8], [-7.1, -45.5, 0.8], [-10.6, -51.6, 1.1]]) crate(x, Y0, z, s, rnd() * 0.3);
    for (const [x, z] of [[-9.8, -45.5], [-4.2, -51]]) {
      bx(M.wood, x - 0.6, Y0, z - 0.6, x + 0.6, Y0 + 0.14, z + 0.6, false);
      for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) cyl(rnd() < 0.5 ? M.steel : M.orange, x + dx, Y0 + 0.14, z + dz, 0.28, 0.88, 12);
      col(x - 0.6, Y0, z - 0.6, x + 0.6, Y0 + 1.02, z + 0.6);
    }
    for (const x of [-8, -2.5, 2]) lamps.push({ head: new THREE.Vector3(x, D - 0.5, -48.5), power: 0.85, h: D - 0.5 - Y0, angle: 1.4, color: 0xffe9c8, indoor: true });
    for (const x of [-8, -2.5, 2]) { cyl(M.dark, x, D - 0.6, -48.5, 0.22, 0.2, 10, 0.3); rod(M.dark, [x, D - 0.4, -48.5], [x, D - 0.03, -48.5], 0.02); }
  }

  // ───── 갑판 크레인 2대 (해치 사이), 계선주·윈치 ─────
  for (const x of [-13, 5]) {
    cyl(M.yellow, x, D, ZC, 1.15, 4.4, 20, 1.3); col(x - 1.2, D, ZC - 1.2, x + 1.2, D + 4.4, ZC + 1.2);
    bx(M.yellow, x - 1.5, D + 4.4, ZC - 1.7, x + 1.6, D + 7.0, ZC + 1.7, false);
    bx(M.win, x + 1.6, D + 5.5, ZC - 0.9, x + 1.63, D + 6.6, ZC + 0.9, false);
    { const g = new THREE.BoxGeometry(17, 0.8, 0.9); g.translate(8.5, 0, 0); g.rotateZ(0.42); g.translate(x + 1.2, D + 6.2, ZC); put(M.yellow, g); }
    rod(M.dark, [x + 1.2 + 17 * Math.cos(0.42), D + 6.2 + 17 * Math.sin(0.42), ZC], [x + 1.2 + 17 * Math.cos(0.42), D + 9.5, ZC], 0.03);
    lamps.push({ head: new THREE.Vector3(x + 1.7, D + 6.8, ZC), power: 1.5, h: 6.8, angle: 1.3, color: 0xffe2b8 });
    bx(M.whiteL, x + 1.6, D + 6.65, ZC - 0.35, x + 1.75, D + 6.9, ZC + 0.35, false);
  }
  for (const x of [-40, -20, 0, 20]) for (const z of [-40.3, -56.7]) { cyl(M.dark, x, D, z, 0.22, 0.6, 10); cyl(M.dark, x + 0.7, D, z, 0.22, 0.6, 10); col(x - 0.3, D, z - 0.3, x + 1.0, D + 0.6, z + 0.3); }
  // 안벽 쪽 뱃전의 갑판등 (북쪽 통로를 비춤)
  for (const x of [-6, 14, 32]) {
    rod(M.steel, [x, D + 1.0, -39.75], [x, D + 4.2, -39.75], 0.06); rod(M.steel, [x, D + 4.2, -39.75], [x, D + 4.2, -40.5], 0.05);
    bx(M.whiteL, x - 0.2, D + 3.95, -40.75, x + 0.2, D + 4.1, -40.35, false);
    lamps.push({ head: new THREE.Vector3(x, D + 4.1, -40.6), power: 0.8, h: 4.1, angle: 1.3, color: 0xffd9a8 });
  }
  // 뱃머리: 양묘기 + 마스트 등
  for (const z of [-50.8, -46.2]) { bx(M.steel, 37.5, D, z - 0.9, 39.5, D + 1.1, z + 0.9); cyl(M.dark, 38.5, D + 1.1, z, 0.55, 0.3, 14); }
  cyl(M.white, 42.5, D, ZC, 0.18, 8, 10); bx(M.whiteL, 42.35, D + 8, ZC - 0.15, 42.65, D + 8.3, ZC + 0.15, false);
  lamps.push({ head: new THREE.Vector3(41.5, D + 6.5, ZC), power: 1.3, h: 6.5, angle: 1.25, color: 0xfff0d8 });

  // ───── 선미 거주구 (2개 층) + 바깥 계단 + 선교 ─────
  {
    bx(M.white, SUP.x0, D, SUP.z0, SUP.x1, D + 5.6, SUP.z1);
    fp(SUP.x0, SUP.z0, SUP.x1, SUP.z1, '#d8d4c8');
    // 층마다 창 (일부 불 켜짐)
    const winRow = (y) => {
      for (let z = SUP.z0 + 1; z < SUP.z1 - 0.5; z += 1.6) for (const [x, s] of [[SUP.x0, -1], [SUP.x1, 1]]) bx(rnd() < 0.3 ? M.lit : M.win, x - 0.02 * s, y, z, x + 0.02 * s, y + 0.8, z + 0.9, false);
      for (let x = SUP.x0 + 0.8; x < SUP.x1 - 0.5; x += 1.6) for (const [z, s] of [[SUP.z0, -1], [SUP.z1, 1]]) bx(rnd() < 0.3 ? M.lit : M.win, x, y, z - 0.02 * s, x + 0.9, y + 0.8, z + 0.02 * s, false);
    };
    winRow(D + 1.2); winRow(D + 4.0);
    bx(M.white, SUP.x0 - 0.12, D + 2.75, SUP.z0 - 0.12, SUP.x1 + 0.12, D + 2.9, SUP.z1 + 0.12, false);   // 층 띠
    // 갑판 높이 출입문 (닫힘)
    for (const z of [-44.2, -52.6]) bx(M.steel, SUP.x1, D, z, SUP.x1 + 0.06, D + 2.0, z + 0.9, false);
    // 투광등 (앞면)
    for (const z of [-45.5, -51.5]) { lamps.push({ head: new THREE.Vector3(SUP.x1 + 0.4, D + 5.2, z), power: 1.4, h: 5.2, angle: 1.3, color: 0xffe8c8 }); bx(M.whiteL, SUP.x1 + 0.05, D + 5.05, z - 0.3, SUP.x1 + 0.3, D + 5.3, z + 0.3, false); }
    // 구명정 (남쪽)
    { const g = new THREE.CapsuleGeometry(1.0, 4.2, 6, 12); g.rotateZ(Math.PI / 2); g.scale(1, 0.8, 1); g.translate(-39, D + 3.6, -55.6); put(M.orange, g); }
    for (const x of [-41.6, -36.4]) { rod(M.white, [x, D + 2.9, -54.5], [x, D + 5.2, -55.6], 0.09); rod(M.dark, [x, D + 5.2, -55.6], [x, D + 4.4, -55.6], 0.02); }
    // 굴뚝
    bx(M.white, -44.3, D + 5.6, -50.6, -41.4, D + 11.2, -46.4);
    bx(M.yellow, -44.35, D + 9.2, -50.65, -41.35, D + 10.0, -46.35, false); bx(M.dark, -44.35, D + 10.6, -50.65, -41.35, D + 11.2, -46.35, false);

    // 바깥 계단 (앞면 x −33 ~ −30.6): A 는 남쪽으로 오르며 층참 L1(D+2.8), B 는 북쪽으로 올라 선교 앞 L2(D+5.6)
    const XA0 = -31.8, XA1 = -30.6, XB0 = -33, XB1 = -31.8, Z0 = -43.0;
    for (let i = 1; i <= 14; i++) {
      const za = Z0 - 0.3 * i, top = D + 0.2 * i;
      col(XA0, D, za, XA1, top, za + 0.3);
      bx(M.steel, XA0, top - 0.05, za, XA1, top, za + 0.3, false); bx(M.yellow, XA0, top - 0.005, za + 0.24, XA1, top + 0.008, za + 0.3, false);
      const zb = -47.2 + 0.3 * (i - 1), topB = D + 2.8 + 0.2 * i;
      col(XB0, D, zb, XB1, topB, zb + 0.3);
      bx(M.steel, XB0, topB - 0.05, zb, XB1, topB, zb + 0.3, false); bx(M.yellow, XB0, topB - 0.005, zb, XB1, topB + 0.008, zb + 0.06, false);
    }
    // 계단 옆판(사선)
    for (const [x, y0, y1, za, zb] of [[XA1, D, D + 2.8, Z0, -47.2], [XB1, D + 2.8, D + 5.6, -47.2, Z0]]) {
      const g = new THREE.BoxGeometry(0.06, 0.3, Math.hypot(zb - za, y1 - y0)); g.rotateX(Math.atan2(y1 - y0, za - zb)); g.translate(x, (y0 + y1) / 2 - 0.15, (za + zb) / 2); put(M.steel, g);
    }
    bx(M.steel, XB0, D, -48.9, XA1, D + 2.8, -47.2);                 // L1
    bx(M.steel, XB0, D + 5.4, Z0, XA1, D + 5.6, -41.4);              // L2 (아래로 지나다님)
    bx(M.steel, SUP.x1 - 0.6, D + 5.4, SUP.z1, SUP.x1, D + 5.6, -41.4);
    railing(M.yellow, [[XA1, D, Z0], [XA1, D + 2.8, -47.2], [XA1, D + 2.8, -48.9], [XB0, D + 2.8, -48.9]]);
    railing(M.yellow, [[XB1, D + 2.8, -47.2], [XB1, D + 5.6, Z0]]);
    railing(M.yellow, [[XA0, D + 5.6, Z0], [XA1, D + 5.6, Z0], [XA1, D + 5.6, -41.4], [SUP.x1 - 0.6, D + 5.6, -41.4]]);
    for (let i = 0; i < 14; i += 7) col(XA1, D + 0.2 * i, Z0 - 0.3 * (i + 7), XA1 + 0.05, D + 0.2 * (i + 7) + 1.0, Z0 - 0.3 * i);
    col(XA1, D + 2.8, -48.9, XA1 + 0.05, D + 3.9, -47.2); col(XB0, D + 2.8, -48.95, XA1, D + 3.9, -48.9);
    col(XA1, D + 5.6, Z0, XA1 + 0.05, D + 6.7, -41.4); col(XA0, D + 5.6, Z0 - 0.05, XA1, D + 6.7, Z0); col(SUP.x1 - 0.6, D + 5.6, -41.4, XA1, D + 6.7, -41.35);
    for (let i = 0; i < 14; i += 7) col(XB1 - 0.05, D + 2.8 + 0.2 * i + 0.2, -47.2 + 0.3 * i, XB1, D + 2.8 + 0.2 * (i + 7) + 1.0, -47.2 + 0.3 * (i + 7));
    fp(XB0, -48.9, XA1, Z0, '#c9a227');

    // 선교: 바닥(양옆 날개까지), 벽(띠 유리창, 동·북·남쪽 문), 지붕
    const B = SHIP.bridge, BY = D + 5.6, WH = 2.7;
    bx(M.white, B.x0, BY - 0.2, B.z0, B.x1, BY, B.z1);
    for (const [z0, z1] of [[-57.3, B.z0], [B.z1, -39.7]]) bx(M.white, -38, BY - 0.2, z0, B.x1, BY, z1);
    bx(M.floor, B.x0 + 0.2, BY, B.z0 + 0.2, B.x1 - 0.2, BY + 0.015, B.z1 - 0.2, false);
    const T = 0.2, LO = 1.1, HI = 2.3;
    // 벽 한 면: 문 [t0,t1] 하나(없으면 null), 유리 띠
    const wall = (alongX, fixed, a0, a1, door) => {
      const B3 = (t0, t1, y0, y1, mat, c = true) => alongX ? bx(mat, t0, y0, fixed - T / 2, t1, y1, fixed + T / 2, c) : bx(mat, fixed - T / 2, y0, t0, fixed + T / 2, y1, t1, c);
      const spans = door ? [[a0, door[0]], [door[1], a1]] : [[a0, a1]];
      for (const [t0, t1] of spans) { B3(t0, t1, BY, BY + LO, M.white); B3(t0, t1, BY + LO, BY + HI, M.glass, false); B3(t0, t1, BY + HI, BY + WH, M.white); }
      if (door) B3(door[0], door[1], BY + 2.1, BY + WH, M.white);
      // 창살
      for (const [t0, t1] of spans) for (let t = t0 + 1.2; t < t1 - 0.3; t += 1.2) B3(t - 0.04, t + 0.04, BY + LO, BY + HI, M.white, false);
    };
    wall(false, B.x1 - T / 2, B.z0, B.z1, [-42.9, -41.9]);
    wall(true, B.z1 - T / 2, B.x0, B.x1, [-35.8, -34.8]);
    wall(true, B.z0 + T / 2, B.x0, B.x1, [-35.8, -34.8]);
    bx(M.white, B.x0, BY, B.z0, B.x0 + T, BY + WH, B.z1);
    bx(M.white, B.x0 - 0.2, BY + WH, B.z0 - 0.2, B.x1 + 0.3, BY + WH + 0.2, B.z1 + 0.2);
    fp(B.x0, B.z0, B.x1, B.z1, '#e8e4d8');
    // 날개 난간
    for (const [zin, zo] of [[B.z0, -57.3], [B.z1, -39.7]]) {
      railing(M.rail, [[-38, BY, zin], [-38, BY, zo], [B.x1, BY, zo], [B.x1, BY, zin]]);
      const za = Math.min(zin, zo), zb = Math.max(zin, zo);
      col(-38.05, BY, za, -38, BY + 1.1, zb); col(-38, BY, zo - 0.03, B.x1, BY + 1.1, zo + 0.03); col(B.x1, BY, za, B.x1 + 0.05, BY + 1.1, zb);
    }
    // 내부: 앞 콘솔(화면), 해도대, 레이더, 선장 의자
    bx(M.dark, B.x1 - 1.0, BY, -54, B.x1 - 0.25, BY + 1.0, -44.5);
    for (let z = -53.5; z < -45; z += 1.4) { const g = new THREE.BoxGeometry(0.04, 0.42, 0.6); g.rotateZ(0.35); g.translate(B.x1 - 0.7, BY + 1.12, z + 0.3); put(rnd() < 0.3 ? M.radar : M.screen, g); }
    bx(M.dark, -40, BY, -46.6, -38.4, BY + 0.95, -45.2); bx(M.stencil, -39.9, BY + 0.95, -46.5, -38.5, BY + 0.96, -45.3, false);
    bx(M.dark, -38.6, BY, -52.6, -37.6, BY + 1.15, -51.6); { const g = new THREE.BoxGeometry(0.7, 0.05, 0.7); g.translate(-38.1, BY + 1.18, -52.1); put(M.radar, g); }
    cyl(M.dark, -35.6, BY, -49.2, 0.06, 0.5, 8); bx(M.dark, -35.9, BY + 0.5, -49.5, -35.3, BY + 0.6, -48.9, false); bx(M.dark, -35.9, BY + 0.6, -49.5, -35.8, BY + 1.2, -48.9, false);
    interactables.push({ type: 'terminal', id: 'shiplog', pos: new THREE.Vector3(-39.2, BY + 1.0, -45.9), enabled: false, label: '항해 기록 내려받기' });
    for (const z of [-45.5, -51.5]) { lamps.push({ head: new THREE.Vector3(-37.3, BY + WH - 0.1, z), power: 0.45, h: WH, angle: 1.45, color: 0xfff0dc, indoor: true }); bx(M.whiteL, -37.8, BY + WH - 0.05, z - 0.3, -36.8, BY + WH, z + 0.3, false); }
    // 지붕 마스트: 레이더 막대 + 항해등
    rod(M.white, [-38, BY + WH + 0.2, -48.3], [-38, BY + WH + 4.5, -48.3], 0.09);
    bx(M.dark, -38.2, BY + WH + 3.2, -50, -37.8, BY + WH + 3.35, -46.6, false);
    bx(M.red, -38.1, BY + WH + 4.5, -48.4, -37.9, BY + WH + 4.7, -48.2, false);
  }

  // ───── 현문 계단 (안벽 → 갑판, 바다 쪽에 붙어 서쪽으로 오름) ─────
  {
    const [g0, g1] = SHIP.quayGap, Z0 = -38.2, Z1 = -36.8, X0 = g0;
    bx(M.steel, g0, -0.3, Z0, g1, 0, -36.0);
    for (let i = 1; i <= 27; i++) {
      const xa = X0 - 0.3 * i, top = 0.2 * i;
      col(xa, top - 0.2 - 0.25, Z0, xa + 0.3, top, Z1);
      bx(M.steel, xa, top - 0.04, Z0 + 0.03, xa + 0.3, top, Z1 - 0.03, false);
    }
    for (const z of [Z0, Z1]) { const len = Math.hypot(8.1, D), g = new THREE.BoxGeometry(len, 0.28, 0.06); g.rotateZ(-Math.atan2(D, 8.1)); g.translate(X0 - 4.05, D / 2 - 0.12, z); put(M.steel, g); }
    bx(M.steel, -24.6, D - 0.3, -39.5, X0 - 0.3 * 27, D, Z1);     // 윗 층참
    bx(M.steel, X0 - 0.3 * 27, D - 0.3, -39.5, SHIP.gangGap[1], D, Z0);
    railing(M.rail, [[g1, 0, -36.0], [g1, 0, Z0], [X0, 0, Z0], [X0 - 8.1, D, Z0], [SHIP.gangGap[1], D, Z0]], 1.0, 1.0);
    railing(M.rail, [[X0, 0, Z1], [X0 - 8.1, D, Z1], [-24.6, D, Z1], [-24.6, D, -39.5]], 1.0, 1.0);
    col(g1, 0, Z0, g1 + 0.05, 1.1, -36.0); col(g0, 0, Z0 - 0.05, g1, 1.1, Z0);
    for (let i = 0; i < 27; i += 3) col(X0 - 0.3 * (i + 3), 0.2 * i, Z0 - 0.05, X0 - 0.3 * i, 0.2 * (i + 3) + 1.1, Z0);
    col(-24.65, D, -39.5, -24.6, D + 1.1, Z1); col(-24.6, D, Z1, X0 - 8.1, D + 1.1, Z1 + 0.05);
    col(X0 - 8.1, 3.0, Z1, X0, D + 1.1, Z1 + 0.05);   // 위쪽 절반은 안벽 쪽에도 난간
    fp(X0 - 9.0, Z0, g1, Z1, '#c9a227');
    lamps.push({ head: new THREE.Vector3(-22, D + 3.2, -38.6), power: 0.7, h: 3.2, angle: 1.3, color: 0xffe2b8 });
  }

  // ───── 계선 밧줄 (안벽 → 뱃전) ─────
  for (const [qx, sx] of [[-36, -40], [-30, -35], [26, 29], [34, 37]]) rod(M.rope, [qx, 0.4, -35.4], [sx, D + 0.7, -39.6], 0.05);
  // 탈출 차량 (부두 동쪽)
  car(27, 0, -27.5, Math.PI / 2, 'carGrey');

  // 배 이름: 뱃머리 양옆 + 선미 (흰 페인트 글씨)
  {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192;
    const g = cv.getContext('2d'); g.fillStyle = '#ebe6da'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 132px "Arial Black", Arial, sans-serif'; g.fillText('SEA WRAITH', 512, 100);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const nm = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const name = (x, z, ry, w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875), nm); m.position.set(x, D - 1.5, z); m.rotation.y = ry; m.renderOrder = 1; scene.add(m); };
    name(22, -39.47, 0, 10); name(22, -57.53, Math.PI, 10); name(-45.03, ZC, -Math.PI / 2, 8);
  }

  // 하나로 합치기 (재질마다 그리기 1번)
  for (const [mat, list] of geos) {
    const m = new THREE.Mesh(mergeGeometries(list), mat);
    m.castShadow = !mat.transparent && !(mat.isMeshBasicMaterial); m.receiveShadow = true;
    m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
  }

  const inside = (x, z) => x > -45 && x < 46 && z > -57.5 && z < -39.5 && (x < 30 || Math.abs(z - ZC) < 9 - (x - 30) * 0.56);
  const H = SHIP.hole, R = SHIP.hold, B = SHIP.bridge;
  const ground = (x, z) => inside(x, z) ? (x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1 ? SHIP.holdY : D) : baseGround(x, z);
  const indoor = (p) => (p.x > B.x0 && p.x < B.x1 && p.z > B.z0 && p.z < B.z1 && p.y > D + 5.5 && p.y < D + 8.4) || (p.x > R.x0 && p.x < R.x1 && p.z > R.z0 && p.z < R.z1 && p.y < D - 0.3);
  const pool = Array.from({ length: 24 }, (_, i) => ({ p: [44 - (i % 8) * 1.3, 0, 44 - Math.floor(i / 8) * 1.3], yaw: 0 }));
  return { spawn: { x: 40, y: 0, z: -30, yaw: Math.PI / 2 }, pool, ground, indoor, roofs: [] };
}
