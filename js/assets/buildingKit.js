// C. 모듈형 건물 키트. 기준 격자: 폭 3m × 층고 3.2m × 벽 두께 0.3m
// 원점 = 모듈 바닥 중앙. 정면은 +z 방향.
import * as THREE from 'three';
import { roundBox, extrude, rod, add } from './geo.js';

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

  const sill = (g, x, y, w) => add(g, roundBox(w + 0.2, 0.08, 0.42, 0.015), trim, x, y - 0.04, 0.06);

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
    add(g, new THREE.CircleGeometry(0.25, 32), dark, -0.12, 0.4, 0.201, 0, 0, 0, false);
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

  return { wallOpening, wallPlain, wallDoor, wallWindow, wallPanel, stairs, balcony, parapet, acUnit, vent, pillar };
}
