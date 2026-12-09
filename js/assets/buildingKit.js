// C. 모듈형 건물 키트. 기준 격자: 폭 3m × 층고 3.2m × 벽 두께 0.3m
// 원점 = 모듈 바닥 중앙. 정면은 +z 방향.
import * as THREE from 'three';
import { roundBox, extrude, rod, add, lathe } from './geo.js';

export const GRID = { w: 3, h: 3.2, t: 0.3 };
const G = () => new THREE.Group();

export function makeBuildingKit(L) {
  const concrete = L.get('stainedConcrete', { repeat: [0.5, 0.5] });
  const plain = L.get('concrete', { repeat: [0.5, 0.5] });
  const trim = L.get('concrete', { tint: 0xd8d4cc, repeat: [1, 1] });
  const glass = L.get('crackedGlass', { repeat: [0.7, 0.7] });
  const frame = L.flat(0xd9d6cf, 0.55, 0.1), metal = L.flat(0x6d7377, 0.4, 0.8), dark = L.flat(0x2c3033, 0.5, 0.6);
  const { w: W, h: H, t: T } = GRID;
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const wall = (holes = []) => extrude(rect(-W / 2, 0, W / 2, H), T, { bevel: 0.012, holes });

  const sill = (g, x, y, w) => add(g, roundBox(w + 0.2, 0.08, 0.4, 0.015), trim, x, y - 0.04, 0.07);

  // 1. 창문 구멍 벽
  const wallOpening = () => {
    const g = G();
    add(g, wall([rect(-0.75, 0.9, 0.75, 2.5)]), concrete);
    sill(g, 0, 0.9, 1.5);
    return g;
  };
  // 2. 민벽
  const wallPlain = () => { const g = G(); add(g, wall(), concrete); return g; };
  // 3. 문 벽
  const wallDoor = () => {
    const g = G();
    add(g, wall([rect(-0.55, 0, 0.55, 2.3)]), concrete);
    for (const x of [-0.6, 0.6]) add(g, roundBox(0.1, 2.35, 0.38, 0.01), trim, x, 1.175, 0.02);
    add(g, roundBox(1.3, 0.12, 0.38, 0.01), trim, 0, 2.36, 0.02);
    return g;
  };
  // 4. 창틀 + 유리창 벽
  const wallWindow = () => {
    const g = G();
    add(g, wall([rect(-0.75, 0.9, 0.75, 2.5)]), concrete);
    sill(g, 0, 0.9, 1.5);
    add(g, new THREE.BoxGeometry(1.48, 1.58, 0.02), glass, 0, 1.7, 0);
    for (const x of [-0.72, 0, 0.72]) add(g, roundBox(0.06, 1.6, 0.1, 0.01), frame, x, 1.7, 0.02);
    for (const y of [0.93, 1.7, 2.47]) add(g, roundBox(1.5, 0.06, 0.1, 0.01), frame, 0, y, 0.02);
    return g;
  };
  // 5. 패널 벽 (줄눈)
  const wallPanel = () => {
    const g = G();
    add(g, wall([], plain), plain);
    for (const y of [1.05, 2.15]) add(g, new THREE.BoxGeometry(W - 0.02, 0.025, 0.02), L.flat(0x55524d, 0.9), 0, y, T / 2);
    add(g, new THREE.BoxGeometry(0.025, H - 0.02, 0.02), L.flat(0x55524d, 0.9), 0, H / 2, T / 2);
    return g;
  };
  // 6. 계단 (한 층, 1.4m 폭) + 난간
  const stairs = () => {
    const g = G(), steps = 16, rise = H / steps, run = 0.28;
    const pts = [[0, 0]];
    for (let i = 0; i < steps; i++) { pts.push([i * run, (i + 1) * rise]); pts.push([(i + 1) * run, (i + 1) * rise]); }
    pts.push([steps * run, H - 0.25]); pts.push([0.3, 0]);
    add(g, extrude(pts.map(([x, y]) => [x - steps * run / 2, y]), 1.4, { bevel: 0.006 }), plain, 0, 0, 0);
    const z = 0.66;
    for (let i = 0; i <= steps; i += 3) { const x = i * run - steps * run / 2 + 0.14, y = Math.min(H, (i + 1) * rise); add(g, rod([x, y, z], [x, y + 0.95, z], 0.018), metal); }
    add(g, rod([-steps * run / 2 + 0.14, rise + 0.95, z], [steps * run / 2 - 0.14, H + 0.95, z], 0.026), metal);
    add(g, rod([-steps * run / 2 + 0.14, rise + 0.5, z], [steps * run / 2 - 0.14, H + 0.5, z], 0.014), metal);
    // 디딤판 앞 미끄럼 방지 논슬립 (노란 줄 + 검은 고무)
    const nosing = L.flat(0xc99a1e, 0.6, 0.1), rubber = L.flat(0x1e1f20, 0.9);
    for (let i = 0; i < steps; i++) {
      const x = i * run - steps * run / 2, y = (i + 1) * rise;
      add(g, new THREE.BoxGeometry(0.045, 0.014, 1.3), nosing, x + 0.03, y + 0.006, 0, 0, 0, 0, false);
      add(g, new THREE.BoxGeometry(0.06, 0.008, 1.3), rubber, x + 0.09, y + 0.003, 0, 0, 0, 0, false);
    }
    // 측면 스트링거 (경사진 강판 띠) — 덩어리처럼 보이지 않게 옆면을 가림
    const L2 = steps * run / 2, slope = rise / run, xb = L2;
    const band = [[-L2, 0], [-L2, rise + 0.06], [xb - run, H + 0.06], [xb, H + 0.06], [xb, H - 0.34], [xb - (H - 0.34) / slope, 0]];
    const str = L.flat(0x4b5256, 0.55, 0.5);
    for (const sz of [-0.715, 0.715]) add(g, extrude(band, 0.025, { bevel: 0.004 }), str, 0, 0, sz);
    return g;
  };
  // 7. 발코니 난간 (바닥판 + 난간)
  const balcony = () => {
    const g = G();
    add(g, roundBox(W, 0.2, 1.2, 0.02), plain, 0, 0.1, 0);
    add(g, extrude([[-W / 2, 0.2], [W / 2, 0.2], [W / 2, 0.02], [-W / 2, -0.15]], 0.06, { bevel: 0.005 }), plain, 0, -0.02, 0.6);
    add(g, rod([-W / 2, 1.1, 0.55], [W / 2, 1.1, 0.55], 0.03), metal);
    add(g, rod([-W / 2, 0.35, 0.55], [W / 2, 0.35, 0.55], 0.015), metal);
    for (let i = 0; i <= 15; i++) { const x = -W / 2 + i * W / 15; add(g, rod([x, 0.2, 0.55], [x, 1.1, 0.55], i % 5 ? 0.009 : 0.022, 6), metal); }
    return g;
  };
  // 8. 옥상 난간 블록 (파라펫)
  const parapet = ({ roof = true } = {}) => {
    const g = G();
    add(g, roundBox(W, 0.9, T, 0.015), concrete, 0, 0.45, 0);
    add(g, roundBox(W + 0.04, 0.08, T + 0.12, 0.015), trim, 0, 0.94, 0);
    if (roof) add(g, roundBox(1.2, 0.5, 1.2, 0.02), plain, 0, 0.25, -0.9); // 옥상 바닥 조각 (시트용)
    return g;
  };
  // 9. 실외기
  const acUnit = () => {
    const g = G(), body = L.flat(0xc9c6bd, 0.6, 0.2);
    add(g, roundBox(0.9, 0.7, 0.4, 0.025), body, 0, 0.4, 0);
    add(g, new THREE.CircleGeometry(0.25, 32), dark, -0.12, 0.4, 0.203, 0, 0, 0, false);
    const grille = new THREE.TorusGeometry(0.2, 0.006, 4, 32);
    for (const r of [0.08, 0.14, 0.2, 0.25]) { const m = add(g, grille, metal, -0.12, 0.4, 0.205); m.scale.setScalar(r / 0.2); }
    for (let i = 0; i < 4; i++) add(g, roundBox(0.02, 0.4, 0.01, 0.003), metal, -0.12, 0.4, 0.204, 0, 0, i * Math.PI / 4);
    for (let i = 0; i < 8; i++) add(g, roundBox(0.22, 0.012, 0.01, 0.003), dark, 0.28, 0.2 + i * 0.055, 0.2);
    for (const x of [-0.38, 0.38]) add(g, roundBox(0.06, 0.06, 0.5, 0.01), metal, x, 0.03, 0);
    add(g, rod([0.42, 0.25, -0.1], [0.6, 0.25, -0.1], 0.015), L.flat(0xb0703a, 0.4, 0.8));
    return g;
  };
  // 10. 굴뚝 / 환기구
  const vent = () => {
    const g = G();
    add(g, roundBox(0.6, 1.0, 0.6, 0.02), L.get('brick', { repeat: [1, 1] }), 0, 0.5, 0);
    add(g, roundBox(0.7, 0.08, 0.7, 0.015), trim, 0, 1.04, 0);
    add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.35, 16), metal, 0, 1.25, 0);
    add(g, new THREE.ConeGeometry(0.22, 0.14, 16), metal, 0, 1.5, 0);
    return g;
  };
  // 11. 기둥
  const pillar = () => {
    const g = G();
    add(g, roundBox(0.45, 0.2, 0.45, 0.02), trim, 0, 0.1, 0);
    add(g, roundBox(0.36, H - 0.4, 0.36, 0.02), plain, 0, H / 2, 0);
    add(g, roundBox(0.45, 0.2, 0.45, 0.02), trim, 0, H - 0.1, 0);
    return g;
  };

  // 12. 선홈통 부속 — 관(1m, y 방향으로 늘려 씀) / 상단 깔때기+꺾임 / 하단 토수구 / 고정 밴드
  const pipeMat = L.flat(0x8c9192, 0.5, 0.35);
  const drainPipe = () => { const g = G(); add(g, new THREE.CylinderGeometry(0.048, 0.048, 1, 10, 1, true), pipeMat, 0, 0, 0); return g; };
  const drainHead = () => {   // 원점 = 관 윗끝. 벽(z=-0.16) 쪽 깔때기(물받이) + 꺾인 관
    const g = G();
    add(g, extrude([[-0.13, 0.32], [0.13, 0.32], [0.08, 0.06], [-0.08, 0.06]], 0.22, { bevel: 0.006 }), pipeMat, 0, 0.12, -0.04);
    add(g, roundBox(0.3, 0.04, 0.26, 0.01), pipeMat, 0, 0.45, -0.04);
    add(g, rod([0, 0.18, -0.02], [0, -0.02, 0], 0.05), pipeMat);
    add(g, new THREE.SphereGeometry(0.05, 10, 6), pipeMat, 0, 0, 0);
    add(g, rod([0, 0.42, -0.16], [0, 0.42, -0.24], 0.06), dark);   // 파라펫 배수구
    return g;
  };
  const drainShoe = () => {   // 원점 = 관 아랫끝
    const g = G();
    add(g, new THREE.SphereGeometry(0.05, 10, 6), pipeMat, 0, 0, 0);
    add(g, rod([0, 0, 0], [0, -0.08, 0.14], 0.05), pipeMat);
    add(g, new THREE.CylinderGeometry(0.06, 0.055, 0.05, 10), pipeMat, 0, -0.085, 0.16, 1.05, 0, 0);
    return g;
  };
  const drainClip = () => {
    const g = G();
    add(g, new THREE.TorusGeometry(0.055, 0.008, 4, 14), metal, 0, 0, 0, Math.PI / 2, 0, 0);
    add(g, roundBox(0.03, 0.03, 0.12, 0.005), metal, 0, 0, -0.1);
    add(g, roundBox(0.1, 0.05, 0.012, 0.004), metal, 0, 0, -0.158);
    return g;
  };
  // 13. 벽걸이 실외기 + 앵글 받침대. 원점 = 실외기 바닥 중앙, 벽면 = z -0.24
  const acWall = () => {
    const g = acUnit(), ang = L.flat(0x55595b, 0.6, 0.6);
    for (const x of [-0.3, 0.3]) {
      add(g, roundBox(0.04, 0.04, 0.48, 0.004), ang, x, 0.0, 0);
      add(g, rod([x, -0.38, -0.235], [x, -0.01, 0.17], 0.016, 6), ang);
      add(g, roundBox(0.08, 0.5, 0.012, 0.004), ang, x, -0.16, -0.235);
    }
    add(g, rod([0.42, 0.25, -0.1], [0.42, 0.25, -0.23], 0.015), L.flat(0xb0703a, 0.4, 0.8));
    add(g, rod([0.32, 0.12, -0.18], [0.32, -0.5, -0.2], 0.008, 6), L.flat(0xdedbd2, 0.6));   // 배수 호스
    return g;
  };
  // 14. 옥상 물탱크 (FRP 원통 + 철골 받침 + 사다리). 원점 = 옥상 바닥
  const waterTank = () => {
    const g = G(), frp = L.flat(0x8fa9b4, 0.45, 0.05), beam = L.flat(0x5a5f5c, 0.6, 0.55), rib = L.flat(0x7e97a2, 0.45, 0.05);
    for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) {
      add(g, roundBox(0.12, 0.6, 0.12, 0.01), beam, x, 0.3, z);
      add(g, roundBox(0.26, 0.02, 0.26, 0.005), beam, x, 0.01, z);
    }
    for (const x of [-0.7, 0.7]) add(g, roundBox(0.14, 0.14, 1.66, 0.01), beam, x, 0.67, 0);
    for (const z of [-0.7, 0.7]) add(g, roundBox(1.66, 0.14, 0.12, 0.01), beam, 0, 0.67, z);
    add(g, rod([-0.7, 0.08, -0.7], [0.7, 0.55, -0.7], 0.015, 6), beam);
    add(g, rod([-0.7, 0.08, 0.7], [0.7, 0.55, 0.7], 0.015, 6), beam);
    add(g, lathe([[0, 0.74], [0.8, 0.74], [0.84, 0.8], [0.84, 2.3], [0.8, 2.38], [0.6, 2.5], [0.3, 2.56], [0, 2.58]], 28), frp);
    for (const y of [1.05, 1.55, 2.05]) add(g, new THREE.TorusGeometry(0.845, 0.018, 4, 32), rib, 0, y, 0, Math.PI / 2, 0, 0);
    add(g, new THREE.CylinderGeometry(0.22, 0.22, 0.08, 16), rib, 0, 2.6, 0);
    add(g, new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8), dark, 0.3, 2.62, 0.1);
    add(g, rod([0.84, 0.95, 0], [1.1, 0.95, 0], 0.05), metal);       // 출수관
    add(g, rod([1.1, 0.95, 0], [1.1, 0.0, 0], 0.05), metal);
    add(g, new THREE.SphereGeometry(0.05, 8, 6), metal, 1.1, 0.95, 0);
    add(g, roundBox(0.12, 0.18, 0.12, 0.01), L.flat(0x9b2a22, 0.6, 0.3), 1.1, 0.4, 0);   // 밸브
    for (const x of [-0.2, 0.2]) add(g, rod([x, 0.0, -1.0], [x, 2.45, -0.86], 0.018, 6), metal);   // 사다리
    for (let i = 1; i <= 8; i++) { const y = i * 0.28, z = -1.0 + y / 2.45 * 0.14; add(g, rod([-0.2, y, z], [0.2, y, z], 0.012, 6), metal); }
    return g;
  };
  // 15. 옥상 안전 난간 (3m 칸, 기둥 높이 h). 원점 = 난간 바닥
  const roofRail = (h) => () => {
    const g = G(), m = L.flat(0x8a9093, 0.45, 0.6);
    add(g, rod([-W / 2, 0, 0], [-W / 2, h, 0], 0.024, 8), m);
    add(g, roundBox(0.1, 0.012, 0.1, 0.003), m, -W / 2, 0.006, 0);
    add(g, rod([-W / 2, h, 0], [W / 2, h, 0], 0.024, 8), m);
    add(g, rod([-W / 2, h * 0.5, 0], [W / 2, h * 0.5, 0], 0.014, 6), m);
    return g;
  };
  // 16. 출입문 차양 (강판 + 경사 지지봉 + 등). 원점 = 벽면 문 중앙 바닥
  const canopy = () => {
    const g = G(), steel = L.flat(0x5e6669, 0.5, 0.45);
    add(g, roundBox(1.7, 0.08, 0.95, 0.01), steel, 0, 2.62, 0.47);
    add(g, roundBox(1.72, 0.16, 0.03, 0.008), steel, 0, 2.6, 0.95);
    for (const x of [-0.75, 0.75]) add(g, rod([x, 3.15, 0.02], [x, 2.67, 0.9], 0.012, 6), metal);
    add(g, roundBox(0.24, 0.08, 0.16, 0.01), dark, 0, 2.54, 0.25);
    add(g, new THREE.BoxGeometry(0.2, 0.012, 0.12), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffe2b5, emissiveIntensity: 2.2 }), 0, 2.497, 0.25);
    return g;
  };
  // 17. 환기 루버 + 배전함. 원점 = 벽면 바닥 중앙
  const louver = () => {
    const g = G(), m = L.flat(0x9aa0a0, 0.55, 0.4);
    add(g, roundBox(0.9, 0.6, 0.06, 0.01), m, 0, 2.3, 0.03);
    for (let i = 0; i < 6; i++) add(g, roundBox(0.82, 0.03, 0.07, 0.004), dark, 0, 2.06 + i * 0.09, 0.05, -0.5, 0, 0);
    add(g, roundBox(0.5, 0.65, 0.2, 0.015), L.flat(0xbfbcb2, 0.6, 0.15), 0.9, 1.25, 0.1);
    add(g, roundBox(0.06, 0.08, 0.02, 0.005), dark, 1.08, 1.3, 0.205);
    add(g, rod([0.9, 1.58, 0.06], [0.9, 2.95, 0.06], 0.022, 8), metal);    // 전선관
    return g;
  };

  return { drainPipe, drainHead, drainShoe, drainClip, acWall, waterTank, roofRail, canopy, louver, wallOpening, wallPlain, wallDoor, wallWindow, wallPanel, stairs, balcony, parapet, acUnit, vent, pillar };
}
