// 세단 (일반 / 불탄 차량). 원점 = 바닥 중앙, 앞쪽 = +z, 길이 4.4m × 폭 1.8m
import * as THREE from 'three';
import { roundBox, extrude, add } from './geo.js';

export function makeVehicles(L) {
  const glass = L.flat(0x141b20, 0.06, 0.9);
  const trim = L.flat(0x161718, 0.6, 0.1);
  const tire = L.flat(0x1a1a1a, 0.88, 0);
  const rim = L.flat(0x9a9ea2, 0.3, 0.9);
  const lamp = L.flat(0xe8e6dc, 0.1, 0.2, { emissive: 0x222018 });
  const tail = L.flat(0x8c1612, 0.2, 0.1, { emissive: 0x200404 });
  const plate = L.flat(0xd8d6cc, 0.5, 0.1);
  const burntBody = L.get('rustyBlue', { tint: 0x55463c, repeat: [0.8, 0.8] });
  const soot = L.flat(0x0d0d0d, 0.95, 0);

  // 옆모습 (x = 길이, y = 높이): 앞뒤 휠 아치를 잘라낸 차체 아래쪽
  const arch = (cx, r = 0.42) => { const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; p.push([cx + r * Math.cos(a), 0.33 + r * Math.sin(a)]); } return p; };
  const lower = [
    [-2.18, 0.3], [-2.24, 0.42], [-2.24, 0.62], [-2.17, 0.86], [-1.55, 0.95], [1.1, 0.96], [2.02, 0.82],
    [2.2, 0.7], [2.24, 0.44], [2.18, 0.3], ...arch(1.35), [0.93, 0.27], [-0.93, 0.27], ...arch(-1.35), [-2.18, 0.3],
  ];
  const cabin = [[-1.42, 0.94], [-0.98, 1.36], [0.42, 1.39], [1.08, 0.96]];
  const roof = [[-1.0, 1.33], [0.43, 1.36], [0.46, 1.42], [-0.98, 1.4]];
  const rotY = (g) => { g.rotateY(-Math.PI / 2); return g; }; // 길이를 z 축으로

  return {
    sedan(color, { burnt = false } = {}) {
      const g = new THREE.Group();
      const body = burnt ? burntBody : L.flat(color, 0.32, 0.55);
      const lift = burnt ? -0.1 : 0;
      add(g, rotY(extrude(lower, 1.8, { bevel: 0.05 })), body, 0, lift, 0);
      add(g, rotY(extrude(cabin, 1.52, { bevel: 0.03 })), burnt ? soot : glass, 0, lift, 0);
      add(g, rotY(extrude(roof, 1.5, { bevel: 0.03 })), body, 0, lift, 0);
      // 기둥 (A/B/C)
      for (const s of [-1, 1]) {
        add(g, roundBox(0.05, 0.42, 0.12, 0.015), body, s * 0.77, 1.16 + lift, -0.27);
        add(g, rotY(extrude([[-1.44, 0.94], [-1.22, 0.94], [-0.86, 1.36], [-1.0, 1.36]], 0.05, { bevel: 0.01 })), body, s * 0.765, lift, 0);
        add(g, rotY(extrude([[0.95, 0.96], [1.1, 0.96], [0.5, 1.38], [0.38, 1.38]], 0.05, { bevel: 0.01 })), body, s * 0.765, lift, 0);
        // 사이드 미러, 문 손잡이, 사이드 몰딩
        add(g, roundBox(0.14, 0.1, 0.18, 0.03), body, s * 0.96, 1.0 + lift, 0.78);
        for (const z of [0.25, -0.75]) add(g, roundBox(0.03, 0.03, 0.16, 0.01), trim, s * 0.93, 0.86 + lift, z);
        add(g, new THREE.BoxGeometry(0.02, 0.05, 1.7), trim, s * 0.93, 0.5 + lift, 0, 0, 0, 0, false);
        add(g, new THREE.BoxGeometry(0.012, 0.6, 0.012), trim, s * 0.93, 0.62 + lift, -0.28, 0, 0, 0, false); // 문 틈
      }
      // 범퍼, 그릴, 등화, 번호판
      for (const z of [-2.26, 2.26]) add(g, roundBox(1.82, 0.2, 0.12, 0.04), trim, 0, 0.42 + lift, z);
      add(g, roundBox(0.9, 0.14, 0.04, 0.02), trim, 0, 0.66 + lift, 2.25);
      if (!burnt) {
        for (const s of [-1, 1]) {
          add(g, roundBox(0.34, 0.12, 0.05, 0.02), lamp, s * 0.65, 0.7, 2.23);
          add(g, roundBox(0.32, 0.12, 0.05, 0.02), tail, s * 0.66, 0.76, -2.22);
        }
        for (const z of [-2.33, 2.33]) add(g, new THREE.BoxGeometry(0.42, 0.11, 0.01), plate, 0, 0.42, z, 0, 0, 0, false);
      }
      // 바퀴
      const tireG = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 22).rotateZ(Math.PI / 2);
      const rimG = new THREE.CylinderGeometry(0.2, 0.2, 0.23, 14).rotateZ(Math.PI / 2);
      for (const sx of [-1, 1]) for (const z of [-1.35, 1.35]) {
        if (!burnt) add(g, tireG, tire, sx * 0.79, 0.33, z);
        add(g, rimG, burnt ? burntBody : rim, sx * 0.79, burnt ? 0.21 : 0.33, z);
      }
      if (burnt) g.rotation.z = 0.025;
      return g;
    },
  };
}
