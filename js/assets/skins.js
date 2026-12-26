// 맵 소품의 실사 모델 (assets/props/street · port): 절차 생성 소품과 같은 크기 · 같은 원점 · 같은 충돌 상자로 바꿔 끼움
//   한 묶음의 모델이 모두 질감 한 장을 같이 쓰므로, 소품 종류가 늘어도 Instancer 가 한 덩어리로 합쳐 그림
//   색 바꾸기(컨테이너 등)는 재질 대신 정점 색으로 → 색이 몇 가지든 재질 하나
import * as THREE from 'three';
import { RaidProps } from '../world/raidProps.js';
import { SKIN, installCars } from './vehicleSkins.js';

const W = new THREE.Color(1, 1, 1);
export async function loadSkins(kit, pbr) {
  SKIN.pbr = pbr;
  const RP = await new RaidProps(pbr).load(['street', 'port', 'cars', 'mil', 'fac', 'strat', 'lt']), P = kit.props, Port = kit.port, L = kit.lib;
  if (!RP.geo.has('street/cone') || !RP.geo.has('port/container')) return null;   // 못 받으면 절차 생성 소품 그대로
  for (const m of RP.mat.values()) m.vertexColors = true;
  const tinted = new Map();
  const geo = (id, c = W) => {
    const k = id + c.getHexString(); if (tinted.has(k)) return tinted.get(k);
    const s = RP.geo.get(id), g = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, s.attributes[a]); g.setIndex(s.index);
    const n = s.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); tinted.set(k, g); return g;
  };
  const part = (g, id, x = 0, y = 0, z = 0, ry = 0, s = 1, c) => { const m = new THREE.Mesh(geo(id, c), RP.mat.get(id.split('/')[0])); m.position.set(x, y, z); m.rotation.y = ry; if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const one = (id, col, o = {}) => () => { const g = new THREE.Group(); part(g, id, o.x, o.y, o.z, o.ry, o.s); if (col) g.userData.collider = col; return g; };
  const rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;

  // ── 거리 ──
  Object.assign(P, {
    jersey: one('street/jersey', [1, 0.4, 0.3]), jerseyHazard: one('street/jerseyHazard', [1, 0.4, 0.3]), cone: one('street/cone', [0.17, 0.35, 0.17]), bollard: one('street/bollard', [0.08, 0.45, 0.08]),
    dumpster: one('street/dumpster', [0.97, 0.62, 0.68]), bench: one('street/bench', [0.9, 0.42, 0.3]), 
    ammoCrate: one('street/ammoCrate', [0.5, 0.26, 0.26]), crowdBarrier: one('street/crowdBarrier', [1.1, 0.55, 0.3]), barrelBlue: one('street/barrelBlue', [0.3, 0.44, 0.3]), barrelRust: one('street/barrelRust', [0.3, 0.44, 0.3]),
    waterBarrier: one('street/waterBarrier', [0.6, 0.4, 0.25]), trashCan: one('street/trashCan', [0.26, 0.48, 0.26]),
  });
  P.stopSign = one('street/stopSign', [0.06, 1.2, 0.06]);
  // 신호등: 렌즈 3개는 따로 (켜진 등만 밝게)
  const signal = (s, col) => () => {
    const g = new THREE.Group(); part(g, 'street/tlight', 0, 0, 0, 0, s);
    [[0xd12a1b, 4.977, 1], [0xe8a31f, 4.46, 0], [0x2fc45a, 3.943, 0]].forEach(([c, y, on]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.165 * s, 20), on ? L.flat(c, 0.3, 0, { emissive: c, emissiveIntensity: 4 }) : L.flat(new THREE.Color(c).multiplyScalar(0.25).getHex(), 0.25)); m.position.set(0, y * s, 0.15 * s); g.add(m); });
    g.userData.collider = col; return g;
  };
  P.trafficLight = signal(1, [0.1, 2.8, 0.1]); P.trafficLightSmall = signal(0.64, [0.08, 1.7, 0.08]);
  P.streetLight = () => {
    const g = new THREE.Group(); part(g, 'street/streetLight');
    const e = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.015, 0.12), L.flat(0xfff2d0, 0.3, 0, { emissive: 0xffc488, emissiveIntensity: 9 })); e.position.set(1.3, 7.75, 0); g.add(e);
    g.userData.collider = [0.12, 3.6, 0.12]; return g;
  };
  // 나무 상자: 큰 것은 긴 상자 4개를 엇갈려 쌓은 더미, 작은 것은 하나
  P.crate = (s = 0.9) => {
    const g = new THREE.Group(), n = s < 0.7 ? 1 : 2;
    if (n === 1) part(g, 'street/crate', 0, 0, 0, 0, [s * 2, s * 2, s]);
    else for (let j = 0; j < 2; j++) for (const k of [-1, 1]) j ? part(g, 'street/crate', 0, s / 2, k * s / 4, Math.PI / 2, s * 0.99) : part(g, 'street/crate', k * s / 4, 0, 0, 0, s * 0.99);
    g.userData.collider = [s / 2, s / 2, s / 2]; return g;
  };
  P.manholePatch = ((old) => () => { const g = new THREE.Group(); part(g, 'street/manhole', 0, -0.012, 0); return g; })();
  // 모래주머니 진지: 배치 규칙은 예전과 같고(반원 · 단마다 엇갈림) 자루만 실사
  P.sandbags = (len = 1.9, rows = 5, thin = false) => {   // thin: 안쪽 줄 없이 (넓은 맵에 많이 놓을 때)
    const g = new THREE.Group(), r = rng(31 + Math.round(len * 10) + rows), RR = len / 2, A = 2 * RR * 1.4, cs = [0xffffff, 0xf0e6d2, 0xd8d0c0, 0xe6e0c8].map(c => new THREE.Color(c));
    const rowsAt = (t) => Math.max(2, Math.round(rows * (1 - 0.68 * Math.pow(t, 1.4))));
    const place = (rad, s, y) => { const phi = s / RR, q = rad + (r() - 0.5) * 0.04, m = part(g, r() < 0.5 ? 'street/bag1' : 'street/bag2', q * Math.sin(phi), y, -q * Math.cos(phi) + RR / 2, 0, [0.96 + r() * 0.08, 0.92 + r() * 0.14, 0.94 + r() * 0.1], cs[Math.floor(r() * 4)]); m.rotation.set((r() - 0.5) * 0.06, -phi + (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.14, (r() - 0.5) * 0.06); };
    for (let j = 0; j < rows; j++) for (let i = 0, n = Math.floor(A / 0.6) + 1; i < n; i++) {
      const sA = -A / 2 + i * 0.6 + (j % 2) * 0.3 + (r() - 0.5) * 0.04; if (Math.abs(sA) > A / 2 + 0.05) continue;
      const t = Math.min(1, Math.abs(sA) / (A / 2)); if (j >= rowsAt(t)) continue;
      place(RR, sA, j * 0.15 - 0.015); if (!thin && j < 3 && j < rowsAt(t) - 1 && RR > 0.8) place(RR - 0.31, sA * (RR - 0.31) / RR, j * 0.15 - 0.015);
    }
    const colliders = [], segs = Math.max(3, Math.ceil(A / 0.6));
    for (let i = 0; i < segs; i++) { const sM = -A / 2 + (i + 0.5) * A / segs, phi = sM / RR, h = rowsAt(Math.abs(sM) / (A / 2)) * 0.075, rc = RR - 0.08; colliders.push([rc * Math.sin(phi), h, -rc * Math.cos(phi) + RR / 2, A / segs / 2 + 0.02, h, 0.24, -phi]); }
    g.userData.colliders = colliders; g.userData.collider = [RR + 0.2, rows * 0.075, RR / 2 + 0.2]; return g;
  };

  // ── 항구 ──
  Object.assign(Port, {
    pallet: one('port/pallet', [0.6, 0.07, 0.5]), buoy: one('port/buoy', [0.45, 0.45, 0.45], { y: -0.35 }), ibc: one('port/ibc', [0.6, 0.58, 0.5]),
    cableReel: (R = 0.75) => one('port/cableReel', [0.49 * R, R, R], { s: R / 0.75 })(),
  });
  Port.palletStack = (n = 6) => { const g = new THREE.Group(), r = rng(11 + n); for (let i = 0; i < n; i++) part(g, 'port/pallet', (r() - 0.5) * 0.06, i * 0.145, (r() - 0.5) * 0.06, (r() - 0.5) * 0.06 + (r() < 0.5 ? Math.PI : 0)); g.userData.collider = [0.6, n * 0.0725, 0.5]; return g; };
  // 짐 팔레트: 종이 상자를 단마다 엇갈려 쌓음
  Port.cargoPallet = (h = 1.1, tint = 0xc9b48c) => {
    const g = new THREE.Group(), r = rng(7 + Math.round(h * 10)), rows = Math.max(1, Math.round(h / 0.36)), hh = h / rows, c = new THREE.Color(tint).lerp(W, 0.55); part(g, 'port/pallet');
    for (let j = 0; j < rows; j++) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { if (j === rows - 1 && r() < 0.18) continue; part(g, 'port/box', -0.395 + i * 0.395 + (r() - 0.5) * 0.012, 0.145 + j * hh, -0.25 + k * 0.5 + (r() - 0.5) * 0.01, r() < 0.5 ? 0 : Math.PI, [0.97, hh / 0.36, 0.97], c); }
    g.userData.collider = [0.6, (h + 0.15) / 2, 0.5]; return g;
  };
  Port.drumPallet = (kind = 'blue') => { const g = new THREE.Group(), r = rng(5), id = kind === 'rust' ? 'street/barrelRust' : 'street/barrelBlue', c = kind === 'black' ? new THREE.Color(0x4a4a4c) : W; part(g, 'port/pallet'); for (const [x, z] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) part(g, id, x, 0.145, z, r() * 6, [0.82, 0.97, 0.82], c); g.userData.collider = [0.6, 0.52, 0.55]; return g; };
  Port.bollard = ((old) => (rope = true) => { const g = new THREE.Group(); part(g, 'port/mooring'); g.userData.collider = [0.5, 0.28, 0.25]; return g; })();
  Port.lifebuoy = ((old) => () => { const g = new THREE.Group(); part(g, 'street/bollard', 0, 0, 0, 0, [0.6, 1.72, 0.6], new THREE.Color(0xcfd2d4)); part(g, 'port/lifebuoy', 0, 0.78, 0.13); g.userData.collider = [0.1, 0.75, 0.1]; return g; })();
  // 조명탑: 가로등 기둥을 늘려 세우고 꼭대기에 투광등 6개
  Port.lightMast = () => {
    const g = new THREE.Group(), steel = new THREE.Color(0xb8bcc0), lit = L.flat(0xfff4dc, 0.3, 0, { emissive: 0xffe2b0, emissiveIntensity: 7 }); part(g, 'street/bollard', 0, 0, 0, 0, [2.2, 19.7, 2.2], steel);
    for (const y of [17.2, 18.05]) { part(g, 'street/bollard', 1.2, y, 0, 0, [0.6, 2.6, 0.6], steel).rotation.z = Math.PI / 2; for (const x of [-0.95, 0, 0.95]) for (const s of [-1, 1]) { const m = part(g, 'port/flood', x, y - 0.2, s * 0.22, s > 0 ? 0 : Math.PI, 0.9); m.rotation.x = s * 0.35; const e = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.02), lit); e.position.set(x, y, s * 0.34); e.rotation.x = s * 0.35; g.add(e); } }
    g.userData.collider = [0.35, 9, 0.35]; return g;
  };
  // 컨테이너: 문이 +x. 색은 정점 색
  Port.container = (tint) => () => { const g = new THREE.Group(); part(g, 'port/container', 0, 0, 0, 0, 1, new THREE.Color(tint)); g.userData.collider = [3.03, 1.3, 1.22]; return g; };
  // ── 건물 설비 ──
  const BK = kit.building, ac = (g, y) => { part(g, 'port/aircon', 0, y); const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.52, 0.2), L.flat(0x1c1e20, 0.8, 0.2)); m.position.set(0, y + 0.44, -0.08); g.add(m); };
  BK.acUnit = () => { const g = new THREE.Group(); ac(g, 0); g.userData.collider = [0.45, 0.375, 0.25]; return g; };
  BK.acWall = ((old) => (o) => { const g = new THREE.Group(); ac(g, 0); for (const x of [-0.3, 0.3]) for (const [w, h, d, y, z, rx] of [[0.04, 0.04, 0.5, -0.02, 0, 0], [0.04, 0.4, 0.04, -0.22, -0.22, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), L.flat(0x3a3d40, 0.6, 0.5)); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); } return g; })(BK.acWall);
  BK.waterTank = () => { const g = new THREE.Group(), m = L.flat(0x34383b, 0.6, 0.6); part(g, 'port/ibc', 0, 1.1, 0, 0, 1.4); for (const [w, h, d, x, y, z] of [[1.7, 0.08, 0.08, 0, 1.06, 0.66], [1.7, 0.08, 0.08, 0, 1.06, -0.66], [0.08, 0.08, 1.4, 0.8, 1.06, 0], [0.08, 0.08, 1.4, -0.8, 1.06, 0], [0.08, 1.06, 0.08, 0.8, 0.53, 0.66], [0.08, 1.06, 0.08, -0.8, 0.53, 0.66], [0.08, 1.06, 0.08, 0.8, 0.53, -0.66], [0.08, 1.06, 0.08, -0.8, 0.53, -0.66]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); } g.userData.collider = [0.86, 1.36, 0.8]; return g; };
  // ── 차량 · 항공기 ──
  if (RP.geo.has('cars/sedan')) installCars(kit, part);
  if (RP.geo.has('mil/hull')) {
    for (const id of ['mil/trTop', 'mil/trBot', 'lt/trTop', 'lt/trBot']) {   // 궤도 줄: 왼쪽 · 오른쪽으로 나눔 (따로 흐름)
      const s = RP.geo.get(id); if (!s) continue; const p = s.attributes.position, ix = s.index.array; for (const k of [0, 1]) { const q = s.clone(), a = []; for (let i = 0; i < ix.length; i += 3) if ((p.getX(ix[i]) > 0) === (k === 1)) a.push(ix[i], ix[i + 1], ix[i + 2]); q.setIndex(a); RP.geo.set(id + k, q); }
    }
    SKIN.part = part; SKIN.ready = true; SKIN.fac = RP.geo.has('fac/tower'); SKIN.strat = RP.geo.has('strat/bike'); SKIN.lt = RP.geo.has('lt/hull');
  }
  kit.skins = { part, RP }; return kit.skins;
}
