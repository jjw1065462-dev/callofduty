// 항구 소품: 지게차, 팔레트, 계선주(배 묶는 기둥), 밧줄 더미, 부표, IBC 탱크, 케이블 릴, 그물 더미,
// 컨테이너 사무실, 구명환 거치대, 드럼통 팔레트. 각 함수는 바닥 중앙이 원점인 Group (userData.collider = 반크기)
import * as THREE from 'three';
import { roundBox, extrude, lathe, tube, rod, add } from './geo.js';
import { makePortMaterials } from './portMaterials.js';

const G = () => new THREE.Group();
const col = (g, hx, hy, hz) => { g.userData.collider = [hx, hy, hz]; return g; };

export function makePortProps(L) {
  // 사진 텍스처가 있으면 항구 재질(녹·때), 없으면 단색
  const PM = L.pbr ? makePortMaterials(L.pbr) : null;
  const wood = PM ? PM.planks() : L.get('wood', { repeat: [0.8, 0.8] });
  const rust = PM ? PM.rustySteel(0x9a7a62, 0.85) : L.get('rustyBlue', { repeat: [0.6, 0.6] });
  const yellowPaint = PM ? PM.paintedSteel(0xffc22a, 0.25, 1.6) : L.flat(0xd9a521, 0.55, 0.2), black = L.flat(0x161616, 0.9);
  const steel = PM ? PM.rustySteel(0x9aa0a4, 0.35) : L.flat(0x6f767b, 0.45, 0.8);
  const bollardMat = PM ? PM.paintedSteel(0x2b2d2e, 0.55, 2) : black;
  const dark = PM ? PM.paintedSteel(0x34383b, 0.25, 1.6) : L.flat(0x2a2e31, 0.6, 0.5), orange = L.flat(0xe0571c, 0.55), white = L.flat(0xe3e1da, 0.5);
  const rope = L.flat(0x8f7a52, 0.95), ropeBlue = L.flat(0x2d4f7a, 0.9);
  const glass = L.flat(0x10161a, 0.1, 0.6);
  let s = 31; const r = () => (s = s * 16807 % 2147483647) / 2147483647;

  // 나무 팔레트 (1.2 × 1.0)
  const palletParts = (g, y = 0, m = wood) => {
    for (let i = 0; i < 7; i++) add(g, roundBox(1.2, 0.022, 0.1, 0.004), m, 0, y + 0.133, -0.45 + i * 0.15);
    for (const x of [-0.55, 0, 0.55]) add(g, roundBox(0.1, 0.09, 1.0, 0.006), m, x, y + 0.067, 0);
    for (const z of [-0.45, 0, 0.45]) add(g, roundBox(1.2, 0.022, 0.1, 0.004), m, 0, y + 0.011, z);
  };
  const pallet = () => { const g = G(); palletParts(g); return col(g, 0.6, 0.07, 0.5); };
  // 빈 팔레트 쌓아 둔 것
  const palletStack = (n = 6) => { const g = G(); for (let i = 0; i < n; i++) { const p = G(); palletParts(p); p.position.set((r() - 0.5) * 0.06, i * 0.145, (r() - 0.5) * 0.06); p.rotation.y = (r() - 0.5) * 0.06; g.add(p); } return col(g, 0.6, n * 0.0725, 0.5); };
  // 비닐로 싼 짐 팔레트
  const cargoPallet = (h = 1.1, tint = 0xc9b48c) => {
    const g = G(); palletParts(g);
    add(g, roundBox(1.16, h, 0.96, 0.05), L.flat(tint, 0.35, 0, { transparent: false }), 0, 0.145 + h / 2, 0);
    for (const y of [0.3, h - 0.2]) add(g, roundBox(1.18, 0.03, 0.98, 0.01), L.flat(0x2b2b2b, 0.6), 0, 0.145 + y, 0);
    return col(g, 0.6, (h + 0.15) / 2, 0.5);
  };
  // 드럼통 4개 팔레트
  const drumPallet = (kind = 'blue') => {
    const g = G(); palletParts(g);
    const m = kind === 'blue' ? (PM ? PM.paintedSteel(0x2a5ea8, 0.35, 2.5) : L.flat(0x2a5ea8, 0.45, 0.3)) : kind === 'black' ? (PM ? PM.paintedSteel(0x1d1f21, 0.3, 2.5) : L.flat(0x1d1f21, 0.5, 0.4)) : rust;
    const drum = lathe([[0, 0], [0.28, 0], [0.29, 0.02], [0.29, 0.29], [0.3, 0.3], [0.29, 0.31], [0.29, 0.56], [0.3, 0.57], [0.29, 0.58], [0.29, 0.86], [0.27, 0.88], [0, 0.88]], 18);
    for (const [x, z] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) add(g, drum, m, x, 0.145, z, 0, r() * 3);
    return col(g, 0.6, 0.52, 0.55);
  };
  // 계선주 (배 밧줄 묶는 쇠기둥) + 감긴 밧줄
  const bollard = (withRope = true) => {
    const g = G();
    add(g, lathe([[0, 0], [0.3, 0], [0.3, 0.06], [0.2, 0.1], [0.17, 0.42], [0.26, 0.5], [0.27, 0.56], [0, 0.58]], 20), bollardMat, 0, 0, 0);
    add(g, roundBox(0.8, 0.06, 0.8, 0.02), bollardMat, 0, 0.03, 0);
    if (withRope) add(g, new THREE.TorusGeometry(0.21, 0.035, 8, 20), rope, 0, 0.32, 0, Math.PI / 2);
    return col(g, 0.3, 0.3, 0.3);
  };
  // 둘둘 만 밧줄 더미
  const ropeCoil = (blue = false) => {
    const g = G(), m = blue ? ropeBlue : rope;
    for (let i = 0; i < 5; i++) add(g, new THREE.TorusGeometry(0.5 - i * 0.06, 0.045, 8, 26), m, (r() - 0.5) * 0.05, 0.045 + i * 0.085, (r() - 0.5) * 0.05, Math.PI / 2);
    return col(g, 0.5, 0.22, 0.5);
  };
  // 부표 (주황 구 + 고리)
  const buoy = () => {
    const g = G();
    add(g, new THREE.SphereGeometry(0.45, 20, 14), orange, 0, 0.45, 0);
    add(g, new THREE.TorusGeometry(0.47, 0.03, 6, 24), black, 0, 0.45, 0, Math.PI / 2);
    add(g, new THREE.TorusGeometry(0.08, 0.02, 6, 12), steel, 0, 0.93, 0);
    return col(g, 0.45, 0.45, 0.45);
  };
  // IBC 탱크 (철망 안 흰 물탱크, 1.2 × 1.0 × 1.15)
  const ibc = () => {
    const g = G(); palletParts(g, 0, dark);
    add(g, roundBox(1.1, 0.95, 0.92, 0.08), L.flat(0xdedbd0, 0.3, 0, {}), 0, 0.62, 0);
    for (const x of [-0.55, -0.27, 0, 0.27, 0.55]) for (const z of [-0.47, 0.47]) add(g, roundBox(0.025, 1.0, 0.025, 0.005), steel, x, 0.65, z);
    for (const z of [-0.47, -0.2, 0.1, 0.47]) for (const x of [-0.56, 0.56]) add(g, roundBox(0.025, 1.0, 0.025, 0.005), steel, x, 0.65, z);
    for (const y of [0.3, 0.65, 1.13]) { add(g, roundBox(1.14, 0.025, 0.025, 0.005), steel, 0, y, -0.47); add(g, roundBox(1.14, 0.025, 0.025, 0.005), steel, 0, y, 0.47); add(g, roundBox(0.025, 0.025, 0.96, 0.005), steel, -0.56, y, 0); add(g, roundBox(0.025, 0.025, 0.96, 0.005), steel, 0.56, y, 0); }
    add(g, new THREE.CylinderGeometry(0.1, 0.1, 0.06, 14), black, 0, 1.13, 0);
    return col(g, 0.6, 0.58, 0.5);
  };
  // 케이블 릴 (나무 드럼, 옆으로 세움)
  const cableReel = (R = 0.75) => {
    const g = G(), W = R * 0.9;
    for (const x of [-W / 2, W / 2]) add(g, new THREE.CylinderGeometry(R, R, 0.06, 24), wood, x, R, 0, 0, 0, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(R * 0.6, R * 0.6, W - 0.06, 22), L.flat(0x1b1b1b, 0.7), 0, R, 0, 0, 0, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.1, 0.1, W + 0.1, 12), steel, 0, R, 0, 0, 0, Math.PI / 2);
    return col(g, W / 2 + 0.03, R, R);
  };
  // 그물 더미 (초록 그물 + 부표 몇 개)
  const netPile = () => {
    const g = G(), net = netMat();
    const geo = new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.82 + 0.18 * Math.sin(x * 7 + z * 5) * Math.cos(z * 6 - x * 3) + 0.08 * Math.sin(x * 23 + z * 19) + 0.06 * Math.sin(y * 17 + x * 11); p.setXYZ(i, x * 1.3 * n, y * 0.6 * n, z * 0.9 * n); }
    geo.computeVertexNormals();
    add(g, geo, net, 0, 0, 0);
    for (let i = 0; i < 4; i++) { const a = r() * 6; add(g, new THREE.SphereGeometry(0.12, 10, 8), i % 2 ? orange : white, Math.cos(a) * 0.9, 0.25 + r() * 0.15, Math.sin(a) * 0.55); }
    return col(g, 1.2, 0.32, 0.8);
  };
  // 그물 재질: 짙은 녹색 그물코 + 엉킨 밧줄 (캔버스)
  let netM = null;
  function netMat() {
    if (netM) return netM;
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#0d1a12'; x.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 2; k++) for (let i = -8; i < 24; i++) {
      x.strokeStyle = k ? '#2f6a45' : '#1f4a30'; x.lineWidth = k ? 2 : 4;
      x.beginPath(); x.moveTo(i * 16, 0); for (let y = 0; y <= 256; y += 16) x.lineTo(i * 16 + y + Math.sin(y * 0.3 + i) * 3, y); x.stroke();
      x.beginPath(); x.moveTo(i * 16, 0); for (let y = 0; y <= 256; y += 16) x.lineTo(i * 16 - y + Math.cos(y * 0.25 + i) * 3, y); x.stroke();
    }
    for (let i = 0; i < 14; i++) { x.strokeStyle = i % 3 ? '#a08a5a' : '#c9b27a'; x.lineWidth = 3; x.beginPath(); const y0 = r() * 256; x.moveTo(0, y0); x.bezierCurveTo(80, y0 + (r() - 0.5) * 120, 170, y0 + (r() - 0.5) * 120, 256, y0 + (r() - 0.5) * 60); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); t.colorSpace = THREE.SRGBColorSpace;
    return (netM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, bumpMap: t, bumpScale: 0.02 }));
  }
  // 구명환 거치대
  const lifebuoy = () => {
    const g = G();
    add(g, new THREE.CylinderGeometry(0.04, 0.04, 1.5, 8), steel, 0, 0.75, 0);
    add(g, roundBox(0.5, 0.5, 0.04, 0.01), white, 0, 1.25, 0.05);
    add(g, new THREE.TorusGeometry(0.3, 0.07, 10, 22), orange, 0, 1.2, 0.12);
    for (let i = 0; i < 4; i++) add(g, roundBox(0.1, 0.15, 0.16, 0.01), white, Math.cos(i * Math.PI / 2) * 0.3, 1.2 + Math.sin(i * Math.PI / 2) * 0.3, 0.12, 0, 0, i * Math.PI / 2);
    return col(g, 0.1, 0.75, 0.1);
  };
  // 지게차 (길이 2.9, 폭 1.2). 앞(+z)에 포크
  const forklift = (loaded = false) => {
    const g = G();
    const body = extrude([[-0.6, 0.25], [0.6, 0.25], [0.6, 1.05], [0.35, 1.15], [-0.35, 1.15], [-0.6, 1.05]], 2.0, { bevel: 0.03 });
    add(g, body, yellowPaint, 0, 0, -1.0);
    add(g, roundBox(1.15, 0.5, 0.55, 0.06), L.flat(0x2a2c2e, 0.5, 0.6), 0, 0.95, -1.15); // 평형추
    add(g, roundBox(0.5, 0.45, 0.45, 0.05), black, 0, 1.4, -0.35); // 의자
    // 오버헤드 가드 (기둥 4 + 지붕 격자)
    for (const [x, z] of [[-0.55, -0.9], [0.55, -0.9], [-0.55, 0.55], [0.55, 0.55]]) add(g, roundBox(0.06, 1.15, 0.06, 0.01), dark, x, 1.72, z);
    for (let i = 0; i < 5; i++) add(g, roundBox(1.16, 0.04, 0.05, 0.01), dark, 0, 2.3, -0.9 + i * 0.36);
    // 마스트 + 포크
    for (const x of [-0.35, 0.35]) add(g, roundBox(0.1, 2.3, 0.12, 0.01), dark, x, 1.2, 1.05);
    add(g, roundBox(0.85, 0.5, 0.06, 0.01), dark, 0, 0.45, 1.15);
    for (const x of [-0.25, 0.25]) add(g, roundBox(0.1, 0.05, 1.1, 0.01), dark, x, 0.12, 1.7);
    if (loaded) { const p = G(); palletParts(p); add(p, roundBox(1.12, 0.8, 0.95, 0.04), L.flat(0x8a6b45, 0.85), 0, 0.55, 0); p.position.set(0, 0.15, 1.75); p.rotation.y = Math.PI / 2; g.add(p); }
    // 바퀴
    const wheel = new THREE.CylinderGeometry(0.32, 0.32, 0.25, 18); wheel.rotateZ(Math.PI / 2);
    for (const [x, z, R] of [[-0.55, 0.7, 1], [0.55, 0.7, 1], [-0.55, -0.75, 0.85], [0.55, -0.75, 0.85]]) add(g, wheel, black, x, 0.32 * R, z, 0, 0, 0).scale.set(1, R, R);
    // 경광등
    add(g, new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), L.flat(0xff8a1a, 0.3, 0, { emissive: 0xff7a10, emissiveIntensity: 3 }), 0.45, 2.38, -0.85);
    return col(g, 0.62, 1.2, 1.4);
  };
  // 컨테이너 사무실 (창문·문 달린 6m 컨테이너)
  const portacabin = () => {
    const g = G(), wall = PM ? PM.sheetWall(0xe0ddd4) : L.get('corrugated', { tint: 0xd8d4c8, repeat: [0.45, 0.45] });
    add(g, roundBox(6.0, 2.6, 2.4, 0.03), wall, 0, 1.4, 0);
    for (const x of [-1.8, 1.2]) { add(g, roundBox(1.1, 0.9, 0.04, 0.01), L.flat(0x1f1c16, 0.2, 0, { emissive: 0xffcf8a, emissiveIntensity: 1.6 }), x, 1.75, 1.21); add(g, roundBox(1.2, 0.06, 0.1, 0.01), white, x, 1.28, 1.24); }
    add(g, roundBox(0.95, 2.1, 0.05, 0.01), L.flat(0x5c6a73, 0.5, 0.4), -0.25, 1.15, 1.21);
    add(g, roundBox(1.6, 0.5, 1.2, 0.02), steel, -0.25, 0.25, 1.85); // 계단참
    add(g, roundBox(6.1, 0.12, 2.5, 0.01), dark, 0, 0.06, 0);
    add(g, roundBox(1.0, 0.6, 0.6, 0.04), white, 2.2, 2.0, 1.4); // 에어컨
    return col(g, 3.0, 1.35, 1.2);
  };
  // 조명탑 (높이 18m, 투광등 4개)
  const lightMast = () => {
    const g = G(), pole = PM ? PM.paintedSteel(0x8a9094, 0.3, 1.5) : L.flat(0x7a8084, 0.5, 0.7);
    add(g, roundBox(0.7, 0.4, 0.7, 0.03), L.get('concrete', { repeat: [0.7, 0.7] }), 0, 0.2, 0);
    add(g, new THREE.CylinderGeometry(0.16, 0.28, 18, 14), pole, 0, 9.2, 0);
    add(g, roundBox(2.6, 0.12, 0.9, 0.02), pole, 0, 18.3, 0);
    for (const [x, z] of [[-0.9, -0.25], [-0.3, 0.25], [0.3, -0.25], [0.9, 0.25]]) {
      add(g, roundBox(0.5, 0.18, 0.4, 0.03), dark, x, 18.12, z, 0.35 * Math.sign(z));
      add(g, roundBox(0.44, 0.02, 0.34, 0.01), L.flat(0xfff6e8, 0.3, 0, { emissive: 0xffe6c4, emissiveIntensity: 9 }), x, 18.02, z, 0.35 * Math.sign(z));
    }
    for (let y = 1; y < 17.5; y += 0.4) add(g, roundBox(0.3, 0.02, 0.02, 0.005), pole, 0, y, 0.3, 0, 0, 0, false); // 사다리
    return col(g, 0.35, 9, 0.35);
  };
  return { lightMast, pallet, palletStack, cargoPallet, drumPallet, bollard, ropeCoil, buoy, ibc, cableReel, netPile, lifebuoy, forklift, portacabin };
}
