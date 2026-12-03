// B. 도시 소품 (모듈형 오브젝트). 각 함수는 바닥 중앙이 원점인 THREE.Group 을 돌려줌.
// userData.collider: 게임 적용 시 물리 충돌 상자 [반폭x, 반높이y, 반폭z] (중심 높이 = 반높이)
import * as THREE from 'three';
import { roundBox, extrude, lathe, tube, rod, add } from './geo.js';
import { signTexture } from './materials.js';

const G = () => new THREE.Group();
const col = (g, hx, hy, hz) => { g.userData.collider = [hx, hy, hz]; return g; };

export function makeProps(L) {
  const concrete = L.get('concrete', { repeat: [0.7, 0.7] });
  const hazard = L.get('hazard', { repeat: [1.2, 1.2] });
  const steel = L.flat(0x8a9095, 0.35, 0.85), darkSteel = L.flat(0x2d3135, 0.5, 0.7), galv = L.flat(0xa7adb1, 0.45, 0.8);
  const rubber = L.flat(0x161616, 0.9), white = L.flat(0xe9e7e0, 0.5), yellow = L.flat(0xd8a51e, 0.5);
  const reflect = L.flat(0xf2f2f2, 0.25, 0.1), lensOff = (c) => L.flat(c, 0.2, 0.1, { emissive: c, emissiveIntensity: 0.05 });
  const lensOn = (c) => L.flat(c, 0.2, 0.1, { emissive: c, emissiveIntensity: 2.2 });

  // 저지 바리케이드 단면 (폭 0.6, 높이 0.81)
  const jerseyProfile = [[-0.3, 0], [0.3, 0], [0.3, 0.075], [0.2, 0.25], [0.075, 0.81], [-0.075, 0.81], [-0.2, 0.25], [-0.3, 0.075]];
  const jersey = (striped) => {
    const g = G();
    add(g, extrude(jerseyProfile, 2, { bevel: 0.015 }), concrete, 0, 0, 0, 0, Math.PI / 2);
    if (striped) add(g, extrude([[0.205, 0.26], [0.08, 0.8], [-0.08, 0.8], [-0.205, 0.26]], 1.96, { bevel: 0.002, uv: 0.5 }), hazard, 0, 0.001, 0, 0, Math.PI / 2);
    for (const x of [-0.6, 0.6]) add(g, roundBox(0.18, 0.06, 0.62, 0.01), L.flat(0x5d5a55, 0.9), x, 0.03, 0); // 지게차 홈 표현
    return col(g, 1, 0.4, 0.3);
  };

  const cone = () => {
    const g = G(), orange = L.get('orangePlastic');
    add(g, roundBox(0.38, 0.04, 0.38, 0.015), orange, 0, 0.02, 0);
    add(g, lathe([[0.15, 0.04], [0.14, 0.12], [0.1, 0.38], [0.075, 0.52], [0.06, 0.62], [0.025, 0.71], [0, 0.71]], 28), orange);
    add(g, lathe([[0.112, 0.33], [0.1, 0.38], [0.088, 0.44], [0.1, 0.44]], 28), reflect); // 반사띠
    add(g, lathe([[0.078, 0.5], [0.07, 0.55], [0.063, 0.58], [0.075, 0.58]], 28), reflect);
    return col(g, 0.17, 0.35, 0.17);
  };

  const bollard = () => {
    const g = G();
    add(g, lathe([[0.075, 0], [0.075, 0.82], [0.07, 0.86], [0.05, 0.9], [0, 0.915]], 24), L.flat(0x5f6468, 0.4, 0.8));
    add(g, new THREE.CylinderGeometry(0.077, 0.077, 0.06, 24), yellow, 0, 0.72, 0);
    add(g, new THREE.CylinderGeometry(0.077, 0.077, 0.03, 24), reflect, 0, 0.63, 0);
    add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.02, 24), darkSteel, 0, 0.01, 0);
    return col(g, 0.08, 0.45, 0.08);
  };

  const dumpster = () => {
    const g = G(), paint = L.get('painted', { repeat: [0.8, 0.8] });
    add(g, extrude([[-0.62, 0.15], [0.62, 0.15], [0.68, 1.2], [-0.62, 1.2]], 1.9, { bevel: 0.02 }), paint, 0, 0, 0, 0, Math.PI / 2);
    for (const [z, rx] of [[-0.48, -0.06], [0.48, 0.1]]) add(g, roundBox(0.95, 0.04, 1.38, 0.01), L.flat(0x24282a, 0.55, 0.3), z, 1.24 + (rx > 0 ? 0.04 : 0), 0, rx, 0, 0).rotation.set(0, 0, 0);
    add(g, roundBox(1.96, 0.08, 0.1, 0.02), paint, 0, 1.12, 0.7); // 앞쪽 테
    for (const x of [-0.95, 0.95]) add(g, roundBox(0.04, 0.12, 0.5, 0.01), darkSteel, x, 0.9, 0);  // 옆 걸이
    for (const x of [-0.75, 0.75]) for (const z of [-0.45, 0.45]) {
      add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16), rubber, x, 0.075, z, Math.PI / 2);
      add(g, roundBox(0.08, 0.06, 0.08, 0.01), darkSteel, x, 0.15, z);
    }
    return col(g, 0.97, 0.62, 0.68);
  };

  const bench = () => {
    const g = G(), wood = L.get('wood', { repeat: [0.6, 0.6] }), iron = L.flat(0x1f2224, 0.55, 0.6);
    for (let i = 0; i < 4; i++) add(g, roundBox(1.8, 0.035, 0.085, 0.01), wood, 0, 0.44, -0.18 + i * 0.105);
    for (let i = 0; i < 3; i++) add(g, roundBox(1.8, 0.085, 0.035, 0.01), wood, 0, 0.56 + i * 0.11, 0.24 + i * 0.025, -0.22);
    const side = extrude([[-0.24, 0], [-0.17, 0], [-0.12, 0.4], [0.2, 0.4], [0.24, 0], [0.31, 0], [0.26, 0.42], [0.31, 0.82], [0.25, 0.83], [0.2, 0.46], [-0.2, 0.46], [-0.22, 0.42]], 0.05, { bevel: 0.006 });
    for (const x of [-0.75, 0.75]) add(g, side, iron, x, 0, 0, 0, -Math.PI / 2);
    return col(g, 0.9, 0.42, 0.3);
  };

  const streetLight = () => {
    const g = G(), pole = L.flat(0x5b6064, 0.45, 0.8);
    add(g, roundBox(0.32, 0.5, 0.32, 0.02), pole, 0, 0.25, 0);
    add(g, new THREE.CylinderGeometry(0.07, 0.11, 7, 16), pole, 0, 3.95, 0);
    add(g, tube([[0, 7.3, 0], [0, 7.75, 0.15], [0.3, 7.95, 0], [1.4, 7.9, 0]], 0.045, 24, 10), pole);
    add(g, roundBox(0.62, 0.13, 0.28, 0.04), pole, 1.65, 7.85, 0);
    add(g, roundBox(0.5, 0.02, 0.2, 0.008), L.flat(0xfff2d0, 0.3, 0, { emissive: 0xffe6b0, emissiveIntensity: 0.8 }), 1.65, 7.775, 0);
    return col(g, 0.12, 3.6, 0.12);
  };

  const signalHead = (n = 3) => {
    const g = G(), box = L.flat(0x24272a, 0.55, 0.3);
    add(g, roundBox(0.3, 0.3 * n + 0.08, 0.24, 0.03), box);
    const cols = [0xd12a1b, 0xe8a31f, 0x2fc45a];
    for (let i = 0; i < n; i++) {
      const y = (n - 1) / 2 * 0.3 - i * 0.3;
      add(g, new THREE.CircleGeometry(0.095, 24), i === 0 ? lensOn(cols[i]) : lensOff(cols[i]), 0, y, 0.121, 0, 0, 0, false);
      const hood = new THREE.CylinderGeometry(0.115, 0.115, 0.16, 20, 1, true, -Math.PI / 2, Math.PI);
      add(g, hood, box, 0, y + 0.01, 0.2, Math.PI / 2, 0, 0).material = L.flat(0x24272a, 0.55, 0.3, { side: THREE.DoubleSide });
    }
    add(g, roundBox(0.5, 0.3 * n + 0.3, 0.02, 0.01), L.flat(0x1a1c1e, 0.7), 0, 0, -0.13); // 뒷판
    return g;
  };
  const trafficLight = () => {
    const g = G(), pole = L.flat(0x2e3235, 0.5, 0.6);
    add(g, new THREE.CylinderGeometry(0.08, 0.1, 5.6, 16), pole, 0, 2.8, 0);
    add(g, rod([0, 5.2, 0], [2.6, 5.35, 0], 0.055), pole);
    add(g, rod([0, 4.6, 0], [1.2, 5.25, 0], 0.03), pole);
    const h = signalHead(); h.position.set(2.45, 4.65, 0.12); g.add(h);
    const h2 = signalHead(); h2.position.set(0, 2.9, 0.22); h2.scale.setScalar(0.75); g.add(h2);
    add(g, roundBox(0.25, 0.32, 0.18, 0.02), L.flat(0x3a3e41, 0.6, 0.4), 0, 1.3, 0.12); // 보행자 버튼함
    return col(g, 0.1, 2.8, 0.1);
  };
  const trafficLightSmall = () => {
    const g = G(), pole = L.flat(0x2e3235, 0.5, 0.6);
    add(g, new THREE.CylinderGeometry(0.06, 0.08, 3.4, 14), pole, 0, 1.7, 0);
    const h = signalHead(); h.position.set(0, 3.0, 0.18); g.add(h);
    return col(g, 0.08, 1.7, 0.08);
  };

  const sandbags = (len = 1.9, rows = 5) => {
    const g = G(), fab = L.get('fabric', { repeat: [2, 2] }); let s = 31;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const bag = new THREE.CapsuleGeometry(0.14, 0.32, 6, 12); bag.rotateZ(Math.PI / 2); bag.scale(1, 0.55, 1);
    for (let j = 0; j < rows; j++) {
      const n = Math.floor(len / 0.6) + (j % 2 ? 0 : 1), off = (j % 2) * 0.3;
      for (let i = 0; i < n; i++) {
        const x = -len / 2 + 0.3 + i * 0.6 - 0.3 + off;
        if (Math.abs(x) > len / 2) continue;
        const m = add(g, bag, fab, x, 0.08 + j * 0.15, (r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.12, (r() - 0.5) * 0.06);
        m.scale.set(0.92 + r() * 0.1, 1, 0.95 + r() * 0.1);
      }
    }
    return col(g, len / 2, rows * 0.075, 0.2);
  };

  const crate = (s = 0.9) => {
    const g = G(), wood = L.get('wood', { repeat: [1, 1] }), dark = L.get('wood', { tint: 0x9a8a78, repeat: [1, 1] });
    add(g, roundBox(s - 0.04, s - 0.04, s - 0.04, 0.005), wood, 0, s / 2, 0);
    const t = 0.07, e = s / 2 - t / 2 + 0.005;
    for (const [x, z] of [[-e, -e], [e, -e], [-e, e], [e, e]]) add(g, roundBox(t, s, t, 0.008), dark, x, s / 2, z);
    for (const y of [t / 2, s - t / 2]) { for (const z of [-e, e]) add(g, roundBox(s, t, t, 0.008), dark, 0, y, z); for (const x of [-e, e]) add(g, roundBox(t, t, s, 0.008), dark, x, y, 0); }
    for (const z of [-1, 1]) add(g, roundBox(s * 1.2, t * 0.8, 0.02, 0.006), dark, 0, s / 2, z * (s / 2 + 0.005), 0, 0, Math.PI / 4 * z);
    return col(g, s / 2, s / 2, s / 2);
  };

  const ammoCrate = () => {
    const g = G(), paint = L.get('painted', { base: '#44573a', repeat: [1.5, 1.5] });
    add(g, roundBox(1.0, 0.45, 0.5, 0.02), paint, 0, 0.225, 0);
    add(g, roundBox(1.02, 0.08, 0.52, 0.02), paint, 0, 0.47, 0);
    const label = new THREE.MeshStandardMaterial({ map: signTexture('ammo'), roughness: 0.8 });
    add(g, new THREE.PlaneGeometry(0.6, 0.3), label, 0, 0.24, 0.252, 0, 0, 0, false);
    for (const x of [-0.52, 0.52]) add(g, tube([[x, 0.3, -0.1], [x * 1.08, 0.3, -0.1], [x * 1.08, 0.3, 0.1], [x, 0.3, 0.1]], 0.012, 12, 6), darkSteel);
    for (const x of [-0.35, 0.35]) add(g, roundBox(0.06, 0.08, 0.04, 0.008), darkSteel, x, 0.44, 0.27);
    return col(g, 0.5, 0.26, 0.26);
  };

  const signPost = (kind, w, h, height = 2.4) => {
    const g = G();
    add(g, new THREE.CylinderGeometry(0.03, 0.03, height, 10), galv, 0, height / 2, 0);
    const tex = signTexture(kind);
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.1, transparent: kind === 'stop', alphaTest: 0.5 });
    const shape = kind === 'stop' ? new THREE.CircleGeometry(w / 2, 8) : new THREE.PlaneGeometry(w, h);
    if (kind === 'stop') shape.rotateZ(Math.PI / 8);
    if (kind === 'stop') { const uv = shape.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i)); }
    add(g, shape, face, 0, height - h / 2 + 0.05, 0.035, 0, 0, 0, false);
    const back = kind === 'stop' ? new THREE.CylinderGeometry(w / 2 * 0.98, w / 2 * 0.98, 0.01, 8) : new THREE.BoxGeometry(w, h, 0.01);
    if (kind === 'stop') { back.rotateX(Math.PI / 2); back.rotateZ(Math.PI / 8); }
    add(g, back, L.flat(0x9aa0a4, 0.5, 0.7), 0, height - h / 2 + 0.05, 0.025);
    return col(g, 0.05, height / 2, 0.05);
  };

  const chevron = () => {
    const g = G();
    for (const x of [-0.32, 0.32]) add(g, new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), galv, x, 0.55, 0);
    add(g, new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({ map: signTexture('chevron'), roughness: 0.5 }), 0, 0.75, 0.03, 0, 0, 0, false);
    add(g, new THREE.BoxGeometry(0.9, 0.55, 0.01), L.flat(0x8a9095, 0.5, 0.7), 0, 0.75, 0.02);
    return col(g, 0.45, 0.5, 0.05);
  };

  const crowdBarrier = () => {
    const g = G(), w = 2.2, h = 1.1;
    add(g, tube([[-w / 2, 0.12, 0], [-w / 2, h, 0], [w / 2, h, 0], [w / 2, 0.12, 0]], 0.022, 40, 8), galv);
    add(g, rod([-w / 2, 0.22, 0], [w / 2, 0.22, 0], 0.018), galv);
    for (let i = 1; i < 14; i++) { const x = -w / 2 + i * w / 14; add(g, rod([x, 0.22, 0], [x, h, 0], 0.008, 6), galv); }
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) add(g, roundBox(0.06, 0.03, 0.7, 0.01), galv, x, 0.02, 0, 0, 0, 0);
    return col(g, w / 2, h / 2, 0.3);
  };

  const barrel = (kind) => {
    const g = G();
    const m = kind === 'blue' ? L.get('painted', { base: '#2f5a8a', repeat: [1.2, 1.2] }) : L.get('rustyBlue', { tint: 0xb08a70, repeat: [1, 1] });
    add(g, lathe([[0.29, 0], [0.3, 0.02], [0.3, 0.86], [0.29, 0.88], [0.27, 0.885], [0, 0.885]], 32), m);
    for (const y of [0.03, 0.3, 0.58, 0.86]) add(g, new THREE.TorusGeometry(0.3, 0.012, 6, 32), m, 0, y, 0, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.015, 12), darkSteel, 0.15, 0.89, 0.05);
    return col(g, 0.3, 0.44, 0.3);
  };

  const waterBarrier = () => {
    const g = G(), plastic = L.get('orangePlastic', { tint: 0xffffff });
    const profile = [[-0.25, 0], [0.25, 0], [0.25, 0.1], [0.19, 0.18], [0.19, 0.55], [0.13, 0.62], [0.13, 0.8], [-0.13, 0.8], [-0.13, 0.62], [-0.19, 0.55], [-0.19, 0.18], [-0.25, 0.1]];
    add(g, extrude(profile, 1.2, { bevel: 0.03 }), plastic, 0, 0, 0, 0, Math.PI / 2);
    for (const x of [-0.3, 0.3]) add(g, roundBox(0.28, 0.1, 0.02, 0.01), reflect, x, 0.66, 0.135);
    add(g, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), L.flat(0xc94a1a, 0.5), 0.35, 0.81, 0);
    for (const x of [-0.45, 0.45]) add(g, roundBox(0.12, 0.16, 0.42, 0.02), plastic, x, 0.08, 0); // 다리
    return col(g, 0.6, 0.4, 0.25);
  };

  const trashCan = () => {
    const g = G(), m = L.get('painted', { base: '#2a4f86', repeat: [1.5, 1.5] });
    add(g, lathe([[0.22, 0], [0.25, 0.85], [0.26, 0.86], [0.24, 0.87]], 28), m);
    add(g, lathe([[0.265, 0.86], [0.265, 0.92], [0.2, 0.96], [0.05, 0.97], [0, 0.97]], 28), L.flat(0x1f3a63, 0.5, 0.3));
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(g, roundBox(0.03, 0.7, 0.02, 0.008), m, Math.cos(a) * 0.243, 0.45, Math.sin(a) * 0.243, 0, -a, 0); }
    return col(g, 0.26, 0.48, 0.26);
  };

  const manholePatch = () => {
    const g = G();
    const tiles = L.get('tiles', { repeat: [0.5, 0.5] }), asph = L.get('asphalt', { repeat: [0.5, 0.5] });
    add(g, new THREE.BoxGeometry(3.2, 0.06, 2), asph, 0, 0.03, 0);
    add(g, new THREE.CircleGeometry(0.4, 32), new THREE.MeshStandardMaterial({ map: signTexture('manhole'), roughness: 0.5, metalness: 0.6 }), -0.7, 0.062, 0.1, -Math.PI / 2, 0, 0, false);
    let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      if (i === 0 && j === 0) continue;
      const broken = r() < 0.4;
      add(g, roundBox(0.48, 0.07, 0.48, 0.01), tiles, 0.3 + i * 0.5, 0.08 + (broken ? 0.02 : 0), -0.4 + j * 0.5, broken ? (r() - 0.5) * 0.15 : 0, r() * 0.05, broken ? (r() - 0.5) * 0.15 : 0);
    }
    for (let i = 0; i < 8; i++) add(g, roundBox(0.08 + r() * 0.1, 0.04, 0.06 + r() * 0.1, 0.01), tiles, 0.4 + r() * 1.2, 0.075, 0.45 + r() * 0.35, 0, r() * 3, 0.1);
    return g;
  };

  // 상점 정면 (건물 1층 모듈, 폭 6m)
  const shopfront = ({ upper = true } = {}) => {
    const g = G();
    const wall = L.get('stainedConcrete', { repeat: [0.5, 0.5] }), brick = L.get('brick', { repeat: [0.8, 0.8] });
    const glass = L.get('crackedGlass', { repeat: [0.4, 0.4] }), frame = L.flat(0x3a3f43, 0.45, 0.6);
    const W = 6, H = 4;
    add(g, extrude([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], 0.4, { bevel: 0.01, holes: [[[-2.7, 0.45], [1.1, 0.45], [1.1, 3.0], [-2.7, 3.0]], [[1.5, 0], [2.6, 0], [2.6, 2.6], [1.5, 2.6]]] }), wall, 0, 0, 0);
    if (upper) add(g, roundBox(W, 3.2, 0.42, 0.01), brick, 0, H + 1.6, 0);
    for (let i = 0; i < (upper ? 2 : 0); i++) { // 윗층 창문
      const x = -1.5 + i * 3;
      add(g, roundBox(1.4, 1.7, 0.06, 0.01), L.get('crackedGlass', { repeat: [0.6, 0.6] }), x, H + 1.6, 0.12);
      add(g, roundBox(1.6, 0.12, 0.3, 0.02), L.flat(0xbdb8ae, 0.8), x, H + 0.7, 0.28);
      for (const dx of [-0.73, 0.73]) add(g, roundBox(0.08, 1.8, 0.1, 0.01), white, x + dx, H + 1.6, 0.18);
      add(g, roundBox(1.5, 0.08, 0.1, 0.01), white, x, H + 2.5, 0.18);
    }
    add(g, roundBox(3.8, 2.55, 0.03, 0.005), glass, -0.8, 1.725, 0.03);
    for (const x of [-2.7, -0.8, 1.1]) add(g, roundBox(0.07, 2.6, 0.1, 0.01), frame, x, 1.725, 0.08);
    add(g, roundBox(3.86, 0.07, 0.1, 0.01), frame, -0.8, 3.0, 0.08); add(g, roundBox(3.86, 0.07, 0.1, 0.01), frame, -0.8, 0.45, 0.08);
    add(g, roundBox(1.1, 2.6, 0.06, 0.01), L.get('wood', { tint: 0x6a4a35, repeat: [1, 1] }), 2.05, 1.3, -0.05);
    add(g, roundBox(5.6, 0.55, 0.12, 0.02), L.flat(0x2a2d30, 0.5, 0.3), 0, 3.45, 0.24); // 간판
    // 차양 (굽은 천)
    const awning = new THREE.CylinderGeometry(0.9, 0.9, 5.4, 20, 1, true, 0, Math.PI / 2);
    awning.rotateZ(Math.PI / 2);
    const awnMat = new THREE.MeshStandardMaterial({ color: 0xa8302a, roughness: 0.85, side: THREE.DoubleSide, map: L.textures('fabric').map });
    add(g, awning, awnMat, 0, 3.0, 0.25, 0, 0, 0);
    add(g, roundBox(5.4, 0.25, 0.02, 0.005), awnMat, 0, 2.95, 1.15);
    return g;
  };

  return {
    jerseyHazard: () => jersey(true), jersey: () => jersey(false), cone, bollard, dumpster, bench, streetLight,
    trafficLight, trafficLightSmall, sandbags, crate, ammoCrate, speedSign: () => signPost('speed', 0.6, 0.6, 2.4),
    stopSign: () => signPost('stop', 0.75, 0.75, 2.5), chevron, crowdBarrier, barrelBlue: () => barrel('blue'),
    barrelRust: () => barrel('rust'), waterBarrier, trashCan, manholePatch, shopfront,
  };
}
