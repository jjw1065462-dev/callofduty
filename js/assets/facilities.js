// 강습 작전 목표 시설 · 지원 장비 모형
//   통신 중계탑 / 전파 방해 트레일러 / 박격포 진지 / 감염원 둥지 / 보급 포드 / 자동 포탑 / 폭탄 · 네이팜 / 지원 표지
//   움직이지 않는 부품은 재질별로 한 덩어리로 합쳐 그리기 횟수를 줄임 (merge)
import * as THREE from 'three';
import { LITE } from '../settings.js';
import * as SK from './facilitySkins.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.2, ...o });
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
function add(g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }
const box = (g, w, h, d, m, x, y, z, rx, ry, rz) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
const cyl = (g, r0, r1, h, m, x, y, z, rx, ry, rz, seg = 10) => add(g, new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, rx, ry, rz);
// 두 점을 잇는 막대
function rod(g, a, b, r, m, seg = 5) { const d = b.clone().sub(a), o = add(g, new THREE.CylinderGeometry(r, r, d.length(), seg), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.normalize()); return o; }
let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// 같은 재질의 메시를 하나로 합침 (keep 표시가 있는 것 · 움직이는 하위 그룹은 건드리지 않음)
function merge(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), by = new Map(), drop = [];
  for (const o of g.children) {
    if (!o.isMesh || o.userData.keep || o.material.transparent || o.material.isMeshBasicMaterial) continue;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
    (by.get(o.material) || by.set(o.material, []).get(o.material)).push(geo); drop.push(o);
  }
  for (const o of drop) g.remove(o);
  for (const [m, list] of by) {
    const hasCol = list.some(x => x.attributes.color);
    const n = list.reduce((s, x) => s + x.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = hasCol ? new Float32Array(n * 3).fill(1) : null;
    let o = 0;
    for (const x of list) { const c = x.attributes.position.count; P.set(x.attributes.position.array, o * 3); N.set(x.attributes.normal.array, o * 3); U.set(x.attributes.uv.array, o * 2); if (C && x.attributes.color) C.set(x.attributes.color.array, o * 3); o += c; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    if (C) geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
  }
  return g;
}
const shadows = (g) => { g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial && !o.material.transparent) { o.castShadow = true; } }); return g; };

// 캔버스 텍스처 (LITE 는 절반)
const texCache = {};
function ctex(key, W, H, draw, rep = [1, 1]) {
  if (texCache[key]) return texCache[key];
  const k = LITE ? 0.5 : 1, cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k; const c = cv.getContext('2d'); c.scale(k, k);
  draw(c, W, H);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4;
  return (texCache[key] = t);
}
const grime = (c, W, H, n = 60, a = 0.12) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(25,20,12,${rnd() * a})`; c.beginPath(); c.ellipse(rnd() * W, rnd() * H, 6 + rnd() * 40, 4 + rnd() * 26, rnd() * 3, 0, 7); c.fill(); } for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(20,15,10,${rnd() * a})`; c.fillRect(rnd() * W, rnd() * H * 0.5, 2 + rnd() * 3, 20 + rnd() * 80); } };
// 도장 금속판 (패널 선 · 리벳 · 얼룩 · 녹)
function paintTex(key, base, { lines = 4, rust = 0.25 } = {}) {
  return ctex(key, 256, 256, (c, W, H) => {
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.035})`; c.fillRect(rnd() * W, rnd() * H, 2, 2); }
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; for (let i = 1; i < lines; i++) { c.beginPath(); c.moveTo(0, i * H / lines); c.lineTo(W, i * H / lines); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 1; i < lines; i++) for (let x = 8; x < W; x += 24) c.fillRect(x, i * H / lines + 4, 3, 3);
    for (let i = 0; i < 18 * rust; i++) { c.fillStyle = `rgba(110,55,25,${0.15 + rnd() * 0.3})`; c.beginPath(); c.ellipse(rnd() * W, rnd() * H, 3 + rnd() * 14, 3 + rnd() * 9, 0, 0, 7); c.fill(); }
    grime(c, W, H);
  });
}
function signTex(key, lines, bg = '#d8c23a', fg = '#111') {
  return ctex(key, 256, 160, (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, H - 12);
    c.fillStyle = fg; c.textAlign = 'center';
    lines.forEach(([t, s], i) => { c.font = `900 ${s}px Arial`; c.fillText(t, W / 2, 44 + i * (H - 50) / lines.length); });
    grime(c, W, H, 20, 0.2);
  });
}

// ═══ 통신 중계탑: 격자 철탑 (X 보강) · 사다리 · 꼭대기 발판 · 판형 안테나 3개 · 마이크로파 접시 2개 · 급전선 · 장비 컨테이너 · 발전기 ═══
export function relayModel() {
  if (SK.facReady()) return SK.relaySkin();
  seed = 101;
  const g = new THREE.Group(), mast = new THREE.Group(); g.add(mast);
  const galv = mat(0x8d9296, { metalness: 0.7, roughness: 0.45 }), dark = mat(0x2a2d30, { roughness: 0.6 }), white = mat(0xd6d8d6, { roughness: 0.5 }), conc = mat(0x8b877e, { roughness: 0.95, metalness: 0 });
  const H = 15, B = 1.2, T = 0.35, LV = 7;
  const corner = (sx, sz, y) => { const w = B + (T - B) * (y / H); return V(sx * w, y, sz * w); };
  const C4 = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (const [sx, sz] of C4) { rod(mast, corner(sx, sz, 0), corner(sx, sz, H), 0.07, galv, 6); box(g, 0.6, 0.35, 0.6, conc, sx * B, 0.12, sz * B); }
  for (let i = 0; i < LV; i++) {
    const y0 = i * H / LV, y1 = (i + 1) * H / LV;
    for (let f = 0; f < 4; f++) {
      const [ax, az] = C4[f], [bx, bz] = C4[(f + 1) % 4];
      rod(mast, corner(ax, az, y1), corner(bx, bz, y1), 0.035, galv, 4);
      rod(mast, corner(ax, az, y0), corner(bx, bz, y1), 0.022, galv, 4); rod(mast, corner(bx, bz, y0), corner(ax, az, y1), 0.022, galv, 4);
    }
  }
  // 사다리 (한쪽 면 바깥) + 등받이 고리
  const lz = B * 0.5 + 0.12;
  for (const x of [-0.2, 0.2]) rod(mast, V(x, 0.3, B + 0.15), V(x * 0.8, H, T + 0.15), 0.02, galv, 4);
  for (let y = 0.6; y < H; y += 0.4) { const k = y / H, z = B + 0.15 + (T - B) * k; box(mast, 0.4 * (1 - k * 0.2), 0.02, 0.02, galv, 0, y, z); }
  for (let y = 2.6; y < H; y += 1.2) { const k = y / H, z = B + 0.15 + (T - B) * k; add(mast, new THREE.TorusGeometry(0.32, 0.015, 4, 12, Math.PI), galv, 0, y, z + 0.02, Math.PI / 2, 0, 0); }
  void lz;
  // 꼭대기 발판 + 난간
  box(mast, 1.6, 0.06, 1.6, mat(0x5d6266, { metalness: 0.6 }), 0, H, 0);
  for (const [sx, sz] of C4) rod(mast, V(sx * 0.8, H, sz * 0.8), V(sx * 0.8, H + 0.9, sz * 0.8), 0.02, galv, 4);
  for (let f = 0; f < 4; f++) { const [ax, az] = C4[f], [bx, bz] = C4[(f + 1) % 4]; rod(mast, V(ax * 0.8, H + 0.9, az * 0.8), V(bx * 0.8, H + 0.9, bz * 0.8), 0.02, galv, 4); rod(mast, V(ax * 0.8, H + 0.45, az * 0.8), V(bx * 0.8, H + 0.45, bz * 0.8), 0.015, galv, 4); }
  // 판형 안테나 (3방향) · 받침 관
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.3, x = Math.sin(a) * 0.95, z = Math.cos(a) * 0.95;
    rod(mast, V(x, H - 0.4, z), V(x, H + 2.2, z), 0.04, galv, 6);
    box(mast, 0.32, 1.5, 0.12, white, x + Math.sin(a) * 0.12, H + 1.2, z + Math.cos(a) * 0.12, 0, a, 0);
  }
  // 마이크로파 접시 (덮개 씌운 원통) — 탑 중간
  for (const [y, a] of [[11, 0.7], [8.6, 2.9]]) {
    const w = B + (T - B) * (y / H) + 0.35, dg = new THREE.Group(); dg.position.set(Math.sin(a) * w, y, Math.cos(a) * w); dg.rotation.y = a; mast.add(dg);
    cyl(dg, 0.62, 0.62, 0.32, white, 0, 0, 0.1, Math.PI / 2, 0, 0, 20); add(dg, new THREE.CircleGeometry(0.6, 20), mat(0xe4e2da, { roughness: 0.4 }), 0, 0, 0.27);
    cyl(dg, 0.64, 0.64, 0.05, dark, 0, 0, -0.07, Math.PI / 2, 0, 0, 20); rod(dg, V(0, 0, -0.1), V(0, 0, -0.45), 0.05, galv, 6);
  }
  // 급전선 다발 (탑 따라 아래로 → 케이블 다리로 컨테이너까지)
  for (let k = 0; k < 4; k++) rod(mast, V(-0.15 + k * 0.08, 0.5, B * 0.3), V(-0.1 + k * 0.05, H, T * 0.3), 0.02, dark, 4);
  cyl(mast, 0.035, 0.015, 3.2, galv, 0, H + 1.6, 0, 0, 0, 0, 6);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), glow(0xff2020)); lamp.position.y = H + 3.25; mast.add(lamp);
  const lamp2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0xff2020)); lamp2.position.set(B * 0.62, H * 0.55, B * 0.62); mast.add(lamp2);
  // 장비 컨테이너 (문 · 에어컨 · 경고판) — 폭약 설치 자리
  const shel = paintTex('shelter', '#b5b3a6', { lines: 1, rust: 0.4 }), shM = mat(0xffffff, { map: shel, roughness: 0.75 });
  const SX = 2.9, SZ = 0.3;
  box(g, 2.6, 2.3, 2.0, shM, SX, 1.2, SZ); box(g, 2.75, 0.1, 2.15, mat(0x8a887d), SX, 2.4, SZ); box(g, 2.8, 0.1, 2.2, conc, SX, 0.04, SZ);
  box(g, 0.85, 1.9, 0.04, mat(0x9a988c, { roughness: 0.6 }), SX - 0.5, 1.05, SZ + 1.01); cyl(g, 0.025, 0.025, 0.15, galv, SX - 0.2, 1.05, SZ + 1.07, Math.PI / 2, 0, 0, 6);
  add(g, new THREE.PlaneGeometry(0.42, 0.26), mat(0xffffff, { map: signTex('hv', [['DANGER', 40], ['HIGH VOLTAGE', 26], ['RF HAZARD', 22]]) }), SX - 0.5, 1.6, SZ + 1.035);
  box(g, 0.75, 0.6, 0.45, mat(0xc9c7bd), SX + 1.62, 1.5, SZ, 0, 0, 0); add(g, new THREE.CircleGeometry(0.22, 14), dark, SX + 2.0, 1.5, SZ, 0, Math.PI / 2, 0);
  for (let i = 0; i < 6; i++) box(g, 0.02, 0.5, 0.03, dark, SX + 2.0, 1.5, SZ - 0.18 + i * 0.07);
  box(g, 0.5, 0.42, 0.5, mat(0x3a3f35), SX + 0.6, 0.45, SZ + 1.3);   // 장비함 (폭약 설치)
  const scr = box(g, 0.24, 0.12, 0.01, glow(0x40ff90), SX + 0.6, 0.55, SZ + 1.56);
  // 케이블 다리 (컨테이너 → 탑)
  box(g, 1.6, 0.04, 0.3, galv, 1.6, 2.2, 0.3); for (const x of [0.9, 2.2]) rod(g, V(x, 0, 0.3), V(x, 2.2, 0.3), 0.03, galv, 4);
  for (let k = 0; k < 4; k++) rod(g, V(0.8, 2.25, 0.2 + k * 0.06), V(2.4, 2.25, 0.2 + k * 0.06), 0.02, dark, 4);
  // 발전기 · 연료통
  box(g, 1.4, 0.9, 0.8, mat(0x4f5a3c, { roughness: 0.6 }), -2.4, 0.5, 1.0); box(g, 1.5, 0.08, 0.9, dark, -2.4, 0.04, 1.0); cyl(g, 0.05, 0.05, 0.5, dark, -1.9, 1.2, 0.8, 0, 0, 0, 6);
  for (let i = 0; i < 3; i++) cyl(g, 0.28, 0.28, 0.85, mat(i ? 0x2f4a2c : 0x7a2a1d, { roughness: 0.55 }), -2.6 + i * 0.6, 0.43, -0.6, 0, 0, 0, 14);
  merge(mast); merge(g);
  return { g: shadows(g), mast, lamp, lights: [lamp, lamp2, scr], plant: V(SX + 0.6, 0.6, SZ + 1.7) };
}

// ═══ 전파 방해 트레일러: 2축 트레일러 · 발전기 · 장비함(환기창 · 화면) · 신축 기둥 끝 회전 안테나 묶음 · 지지대 ═══
export function jammerModel() {
  if (SK.facReady()) return SK.jammerSkin();
  seed = 202;
  const g = new THREE.Group(), olive = mat(0xffffff, { map: paintTex('jam', '#4a5238', { lines: 3, rust: 0.2 }), roughness: 0.7, metalness: 0.25 });
  const dark = mat(0x22251f, { roughness: 0.6 }), steel = mat(0x7c8186, { metalness: 0.65, roughness: 0.4 }), tire = mat(0x151515, { roughness: 0.9 });
  // 트레일러 틀 · 견인봉 · 바퀴 4개 · 흙받기 · 지지대(아웃리거)
  for (const z of [-0.7, 0.7]) box(g, 3.6, 0.14, 0.1, dark, 0, 0.55, z);
  for (let x = -1.6; x <= 1.6; x += 0.8) box(g, 0.08, 0.12, 1.4, dark, x, 0.55, 0);
  rod(g, V(1.8, 0.55, 0.65), V(2.8, 0.45, 0), 0.05, dark); rod(g, V(1.8, 0.55, -0.65), V(2.8, 0.45, 0), 0.05, dark); cyl(g, 0.07, 0.07, 0.12, steel, 2.85, 0.45, 0, 0, 0, Math.PI / 2, 8);
  rod(g, V(2.5, 0.48, 0), V(2.5, 0.05, 0), 0.04, steel); box(g, 0.2, 0.03, 0.2, steel, 2.5, 0.03, 0);
  for (const x of [-0.45, 0.45]) for (const z of [-0.95, 0.95]) { add(g, new THREE.TorusGeometry(0.27, 0.12, 8, 16), tire, x, 0.38, z); cyl(g, 0.17, 0.17, 0.2, steel, x, 0.38, z, Math.PI / 2, 0, 0, 10); }
  for (const z of [-0.95, 0.95]) box(g, 1.6, 0.04, 0.36, dark, 0, 0.78, z);
  for (const [x, z] of [[-1.7, 1], [-1.7, -1], [1.5, 1], [1.5, -1]]) { rod(g, V(x, 0.55, z * 0.7), V(x, 0.05, z * 1.25), 0.04, steel); box(g, 0.22, 0.03, 0.22, steel, x, 0.03, z * 1.25); }
  box(g, 3.5, 0.06, 1.5, mat(0x3a3d35, { metalness: 0.4 }), 0, 0.65, 0);
  // 장비함: 환기창 · 문 손잡이 · 경고판 · 화면 (폭약 설치 쪽 +z)
  const body = box(g, 1.9, 1.25, 1.3, olive, -0.5, 1.3, 0); body.userData.keep = true;
  for (let i = 0; i < 8; i++) box(g, 0.5, 0.03, 0.03, dark, -1.0, 1.0 + i * 0.07, 0.66, 0.5, 0, 0);
  for (const x of [-1.1, 0.1]) box(g, 0.04, 0.2, 0.04, steel, x, 1.3, 0.67);
  add(g, new THREE.PlaneGeometry(0.4, 0.25), mat(0xffffff, { map: signTex('rf', [['WARNING', 40], ['RF RADIATION', 24], ['KEEP 30M', 22]]) }), 0.0, 1.62, 0.655);
  const scr = box(g, 0.42, 0.22, 0.01, glow(0x40ff90), -0.45, 1.3, 0.656);
  // 발전기 (앞쪽) · 배기관 · 케이블
  box(g, 1.0, 0.8, 1.1, mat(0x3d4532, { roughness: 0.6 }), 1.05, 1.08, 0); for (let i = 0; i < 6; i++) box(g, 0.02, 0.5, 0.9, dark, 1.56, 1.1, 0, 0, 0, 0).position.x = 0.7 + i * 0.13;
  rod(g, V(1.3, 1.48, -0.35), V(1.3, 2.0, -0.35), 0.04, dark); rod(g, V(0.5, 0.9, 0.5), V(0.55, 0.7, 0.9), 0.025, dark);
  // 신축 기둥 + 안테나 묶음 (쓰러지는 부분)
  const ant = new THREE.Group(); ant.position.set(-0.5, 1.92, 0); g.add(ant);
  cyl(ant, 0.09, 0.09, 1.6, steel, 0, 0.8, 0, 0, 0, 0, 10); cyl(ant, 0.065, 0.065, 1.6, steel, 0, 2.2, 0, 0, 0, 0, 10); cyl(ant, 0.11, 0.11, 0.06, dark, 0, 1.6, 0, 0, 0, 0, 10);
  box(ant, 1.6, 0.08, 0.08, dark, 0, 3.05, 0);
  for (let i = 0; i < 5; i++) cyl(ant, 0.018, 0.008, 1.5 + (i % 2) * 0.4, steel, -0.7 + i * 0.35, 3.8 + (i % 2) * 0.2, 0, 0, 0, 0, 5);   // 채찍 안테나
  // 생선뼈 모양 지향성 안테나
  const lp = new THREE.Group(); lp.position.set(0, 3.35, 0); lp.rotation.x = -0.3; ant.add(lp);
  box(lp, 0.05, 0.05, 1.4, dark, 0, 0, 0.2);
  for (let i = 0; i < 9; i++) { const w = 1.1 - i * 0.1; box(lp, w, 0.02, 0.02, steel, 0, 0, -0.4 + i * 0.15); }
  const dish = cyl(ant, 0.45, 0.38, 0.1, mat(0xbfc3c7), 0.55, 2.4, 0.25, -1.0, 0, 0, 16);
  // 버팀줄
  for (const [x, z] of [[1.3, 1.3], [-1.3, 1.3], [0, -1.6]]) rod(g, V(-0.5 + x * 0.05, 4.9, z * 0.03), V(-0.5 + x, 0.05, z), 0.008, dark, 3);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow(0xff2020)); lamp.position.set(0, 4.75, 0); ant.add(lamp);
  merge(ant); merge(g);
  return { g: shadows(g), mast: ant, lamp, lights: [lamp, scr], plant: V(-0.5, 0.75, 1.15), body, dish };
}

// 모래주머니 하나 (베개 모양)
let sandGeo = null;
function sandbag() {
  if (sandGeo) return sandGeo;
  const geo = new THREE.BoxGeometry(0.62, 0.2, 0.34, 6, 3, 4), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 0.31, y = p.getY(i) / 0.1, z = p.getZ(i) / 0.17;
    const r = Math.max(Math.abs(x), Math.abs(z));
    p.setY(i, p.getY(i) * (1 - 0.45 * x * x) * (1 - 0.3 * z * z)); p.setX(i, p.getX(i) * (1 - 0.06 * y * y)); p.setZ(i, p.getZ(i) * (1 - 0.15 * y * y) * (1 + 0.04 * (1 - r)));
  }
  geo.computeVertexNormals();
  return (sandGeo = geo);
}
// ═══ 박격포 진지: 2단 모래주머니 고리 (입구 한 곳) · 81mm 박격포 (밑판 · 포신 · 양각대 · 조준경) · 탄약 상자 · 위장망 ═══
export function mortarModel() {
  seed = 303;
  const g = new THREE.Group(), sandT = ctex('sand', 128, 128, (c, W, H) => { c.fillStyle = '#8f8060'; c.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rnd() < 0.5 ? '255,240,200' : '40,30,15'},${rnd() * 0.12})`; c.fillRect(rnd() * W, rnd() * H, 2, 2); } c.strokeStyle = 'rgba(60,50,30,.25)'; for (let y = 0; y < H; y += 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y + 2); c.stroke(); } grime(c, W, H, 10, 0.2); });
  const sand = mat(0xffffff, { map: sandT, roughness: 0.98, metalness: 0 });
  const dark = mat(0x2f3528, { metalness: 0.45, roughness: 0.5 }), steel = mat(0x55595c, { metalness: 0.7, roughness: 0.4 }), wood = mat(0x5a4a32, { roughness: 0.9, metalness: 0 });
  const SB = sandbag();
  for (let row = 0; row < 3; row++) {
    const R = 1.95 - row * 0.05, n = 18;
    for (let i = 0; i < n; i++) {
      const a = (i + (row % 2) * 0.5) / n * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - 1.2), Math.cos(a - 1.2))) < 0.3) continue;   // 입구
      if (SK.facReady()) { SK.bag(g, Math.cos(a) * R, row * 0.17, Math.sin(a) * R, -a + Math.PI / 2 + (rnd() - 0.5) * 0.12, i + row); continue; }
      const o = add(g, SB, sand, Math.cos(a) * R, 0.1 + row * 0.19, Math.sin(a) * R, (rnd() - 0.5) * 0.06, -a + Math.PI / 2 + (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.05);
      o.scale.set(1.08, 1, 1);
    }
  }
  const gun = new THREE.Group(); g.add(gun);
  // 밑판 (둥근 판 + 갈비) · 포신 (포구 고리) · 양각대 · 고저 나사 · 조준경
  cyl(gun, 0.34, 0.36, 0.05, dark, 0, 0.03, 0.05, 0, 0, 0, 16); for (let i = 0; i < 6; i++) box(gun, 0.05, 0.06, 0.6, dark, 0, 0.06, 0.05, 0, i * Math.PI / 6, 0);
  const tube = new THREE.Group(); tube.position.set(0, 0.1, 0.05); tube.rotation.x = -0.85; gun.add(tube);
  cyl(tube, 0.045, 0.05, 1.28, dark, 0, 0.64, 0, 0, 0, 0, 12); cyl(tube, 0.055, 0.055, 0.06, steel, 0, 1.27, 0, 0, 0, 0, 12); cyl(tube, 0.06, 0.05, 0.12, steel, 0, 0.05, 0, 0, 0, 0, 12);
  cyl(tube, 0.06, 0.06, 0.08, steel, 0, 0.78, 0, 0, 0, 0, 12);   // 고정 고리
  for (const s of [-1, 1]) rod(gun, V(0, 0.68, -0.48), V(s * 0.32, 0.02, -0.72), 0.018, steel, 6);
  rod(gun, V(-0.18, 0.3, -0.62), V(0.18, 0.3, -0.62), 0.012, steel, 4); rod(gun, V(0, 0.3, -0.62), V(0, 0.68, -0.48), 0.022, steel, 6);
  box(gun, 0.09, 0.1, 0.12, mat(0x1d2119), 0.1, 0.72, -0.44); cyl(gun, 0.02, 0.02, 0.1, glow(0x1a2a1a), 0.1, 0.8, -0.44, 0, 0, 0, 6);
  // 탄약 상자 (하나는 열려 포탄이 보임) · 쏜 탄통
  const crateT = ctex('crate', 128, 64, (c, W, H) => { c.fillStyle = '#4a5233'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; c.strokeRect(2, 2, W - 4, H - 4); c.fillStyle = '#d8d0a0'; c.font = 'bold 13px Arial'; c.fillText('81MM HE  M821', 10, 26); c.fillText('LOT 07-23', 10, 46); grime(c, W, H, 8); });
  const crate = mat(0xffffff, { map: crateT, roughness: 0.85 });
  for (const [x, z, r] of [[0.95, 0.75, 0.2], [1.2, 0.35, 0.5]]) if (SK.facReady()) SK.ammo(g, x, z, r); else box(g, 0.55, 0.25, 0.32, crate, x, 0.13, z, 0, r, 0);
  box(g, 0.55, 0.22, 0.32, wood, -0.9, 0.11, 0.8, 0, -0.3, 0);
  const shell = mat(0x6b6b40, { metalness: 0.5, roughness: 0.4 });
  for (let i = 0; i < 4; i++) { const r = add(g, new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), shell, -0.9 + Math.cos(-0.3) * (-0.18 + i * 0.12), 0.25, 0.8 - Math.sin(-0.3) * (-0.18 + i * 0.12), Math.PI / 2, -0.3, 0); r.rotation.order = 'YXZ'; }
  for (let i = 0; i < 6; i++) cyl(g, 0.04, 0.04, 0.2, mat(0x2b2b22), -0.5 + rnd() * 1.2, 0.04, -0.6 - rnd() * 0.6, Math.PI / 2, rnd() * 3, 0, 8);
  // 위장망 (기둥 4개 위에 늘어진 판)
  const netT = ctex('net', 256, 256, (c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 260; i++) { c.fillStyle = ['#3c4428', '#55603a', '#6b6a44', '#2a3020'][i % 4]; c.beginPath(); const x = rnd() * W, y = rnd() * H; c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 30); c.fill(); } c.strokeStyle = 'rgba(30,30,20,.8)'; for (let i = 0; i < W; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.moveTo(0, i); c.lineTo(W, i); c.stroke(); } });
  const net = new THREE.PlaneGeometry(3.4, 2.6, 10, 8); net.rotateX(-Math.PI / 2);
  { const p = net.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.max(Math.abs(x) / 1.7, Math.abs(z) / 1.3); p.setY(i, 1.9 - d * d * 0.5 - Math.sin(x * 1.3) * Math.sin(z * 1.1) * 0.1 - (z > 0 ? z * 0.25 : 0)); } net.computeVertexNormals(); }
  const nm = add(g, net, mat(0xffffff, { map: netT, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0 }), 0.2, 0, -1.0); nm.userData.keep = true; nm.castShadow = true;
  for (const [x, z] of [[-1.3, -2.1], [1.7, -2.1], [-1.3, 0.1], [1.7, 0.1]]) rod(g, V(x, 0, z), V(x * 0.95, z > -1 ? 1.7 : 1.85, z * 0.95), 0.03, wood, 5);
  merge(gun); merge(g);
  return { g: shadows(g), mast: gun, tube, lights: [], plant: V(0.95, 0.3, 1.05) };
}

// 울퉁불퉁한 살덩이 (구에 잡음 변형 + 정점 색: 짙은 고기 → 보라 멍 → 노란 고름)
function fleshGeo(r, detail, k = 0.28, s0 = 0) {
  const geo = new THREE.SphereGeometry(r, 12 * detail, 8 * detail), p = geo.attributes.position, col = [];
  const n3 = (x, y, z) => Math.sin(x * 2.1 + s0) * Math.cos(y * 2.7 - s0) + Math.sin(z * 3.3 + y * 1.4) * 0.6 + Math.sin(x * 6.1 + z * 5.3) * 0.25;
  const v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = n3(v.x / r * 1.8, v.y / r * 1.8, v.z / r * 1.8);
    v.multiplyScalar(1 + n * k * 0.5); p.setXYZ(i, v.x, v.y, v.z);
    const t = Math.max(0, Math.min(1, n * 0.5 + 0.5)), c = new THREE.Color(0x3a1412).lerp(new THREE.Color(0x6e2a2c), t);
    if (n < -0.6) c.lerp(new THREE.Color(0x3a1e3c), 0.6); if (n > 1.1) c.lerp(new THREE.Color(0x9a7a30), 0.5);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  return geo;
}
// ═══ 감염원 둥지: 잔해 더미를 덮은 살덩이 · 갈비뼈처럼 솟은 뼈 · 땅을 기는 굵은 덩굴 (끝으로 갈수록 가늘게) · 핏줄 · 맥동하는 고름 주머니 ═══
export function nestModel() {
  seed = 404;
  const g = new THREE.Group(), mast = new THREE.Group(); g.add(mast);
  const flesh = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.05 }), bone = mat(0xc9bb9a, { roughness: 0.6, metalness: 0 }), vein = mat(0x2a0c12, { roughness: 0.4, metalness: 0 });
  if (SK.facReady()) SK.wrinkle(flesh, vein, bone);
  const rubble = mat(0x6c6860, { roughness: 0.95, metalness: 0 });
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = 1.4 + rnd() * 1.5; if (SK.facReady()) { SK.rock(g, Math.cos(a) * (d + 0.9), Math.sin(a) * (d + 0.9), 0.5 + rnd() * 0.9, a * 3); continue; } box(g, 0.4 + rnd() * 0.8, 0.2 + rnd() * 0.4, 0.4 + rnd() * 0.7, rubble, Math.cos(a) * d, 0.1, Math.sin(a) * d, rnd() * 0.4, rnd() * 3, rnd() * 0.4); }
  const blob = (r, x, y, z, sx, sy, sz, k) => { const o = add(mast, fleshGeo(r, LITE ? 2 : 3, k, x + z), flesh, x, y, z); o.scale.set(sx, sy, sz); return o; };
  if (SK.facReady()) SK.mound(mast); else blob(2.3, 0, 0.3, 0, 1.25, 0.55, 1.1, 0.35);
  blob(1.55, 0.3, 1.3, -0.2, 1, 1.15, 0.95, 0.3);
  blob(1.05, -0.65, 2.5, 0.3, 0.9, 1.25, 0.9, 0.3);
  blob(0.62, -0.4, 3.55, 0.2, 0.8, 1.35, 0.8, 0.25);
  blob(0.7, 1.4, 0.9, 1.0, 1, 0.8, 1, 0.3);
  // 솟은 뼈 (휜 갈비)
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.28 + 0.3, cur = new THREE.QuadraticBezierCurve3(V(Math.cos(a) * 1.3, 0.4, Math.sin(a) * 1.3), V(Math.cos(a) * 1.9, 1.8 + rnd(), Math.sin(a) * 1.9), V(Math.cos(a) * 1.0, 2.4 + rnd() * 0.6, Math.sin(a) * 1.0));
    add(mast, new THREE.TubeGeometry(cur, 8, 0.07 - i * 0.004, 5), bone);
  }
  // 땅을 기는 덩굴 (휘어진 관, 끝이 가늘어짐)
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.28 + rnd() * 0.5, L = 3.5 + rnd() * 3, pts = [];
    for (let k = 0; k <= 5; k++) { const d = 1.6 + L * k / 5, w = Math.sin(k * 1.3 + i) * 0.5; pts.push(V(Math.cos(a) * d - Math.sin(a) * w, 0.12 + (k === 0 ? 0.4 : 0) + Math.abs(Math.sin(k * 2 + i)) * 0.08, Math.sin(a) * d + Math.cos(a) * w)); }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.24, 6), p = tg.attributes.position, uv = tg.attributes.uv;
    for (let j = 0; j < p.count; j++) {   // 끝으로 갈수록 가늘게: 중심선 쪽으로 당김
      const u = uv.getX(j), c = new THREE.CatmullRomCurve3(pts).getPoint(u), q = V(p.getX(j), p.getY(j), p.getZ(j)).sub(c).multiplyScalar(1 - u * 0.8);
      p.setXYZ(j, c.x + q.x, Math.max(0.02, c.y + q.y * 0.7), c.z + q.z);
    }
    tg.computeVertexNormals(); add(mast, tg, vein);
  }
  // 고름 주머니 (빛남) + 둘레 핏줄 고리
  const lights = [];
  for (const [x, y, z, r] of [[1.25, 1.2, 0.95, 0.42], [-1.1, 1.0, -0.9, 0.36], [0.2, 2.3, 0.9, 0.32], [-0.8, 3.0, -0.4, 0.26], [1.6, 0.5, -1.2, 0.3], [-1.6, 0.4, 0.9, 0.28]]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffb020, toneMapped: false })); o.position.set(x, y, z); o.scale.y = 0.85; mast.add(o); lights.push(o);
    const t = add(mast, new THREE.TorusGeometry(r * 0.95, r * 0.18, 6, 14), vein, x, y, z); t.lookAt(x * 2, y * 1.2, z * 2);
  }
  merge(mast);
  return { g: shadows(g), mast, lights, plant: V(1.9, 0.5, 1.4) };
}

// ═══ 폭탄: 뾰족한 머리 · 몸통 · 노란 띠 · 꼬리 날개 4장 + 고리 · 걸이 / 네이팜: 둥근 통 + 작은 꼬리 ═══
export function bombModel(napalm = false) {
  if (SK.facReady()) return SK.bombSkin(napalm);
  const g = new THREE.Group(), m = mat(napalm ? 0x7a7a5e : 0x3b4237, { metalness: 0.45, roughness: 0.45 }), yel = mat(0xc8a020, { roughness: 0.5 }), dark = mat(0x1e201c);
  if (napalm) {
    const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, z = -0.9 + t * 1.9; pts.push(new THREE.Vector2(0.2 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, t * 1.05)))) + 0.005, z)); }
    add(g, new THREE.LatheGeometry(pts, 14), m, 0, 0, 0, Math.PI / 2, 0, 0);
    for (let i = 0; i < 3; i++) { const f = box(g, 0.02, 0.22, 0.25, dark, 0, 0, -0.82); f.rotation.z = i * Math.PI * 2 / 3; f.position.set(Math.sin(i * 2.09) * 0.1, Math.cos(i * 2.09) * 0.1, -0.82); }
    cyl(g, 0.205, 0.205, 0.06, yel, 0, 0, 0.3, Math.PI / 2, 0, 0, 14);
  } else {
    const pts = [V(0, 0), V(0.06, 0.05), V(0.13, 0.2), V(0.17, 0.42), V(0.18, 0.65), V(0.18, 1.45), V(0.15, 1.7), V(0.09, 1.9), V(0.08, 1.95)].map(p => new THREE.Vector2(p.x, p.y));
    const b = add(g, new THREE.LatheGeometry(pts.reverse().map(p => new THREE.Vector2(p.x, p.y - 0.95)), 14), m, 0, 0, 0, Math.PI / 2, 0, 0); void b;
    cyl(g, 0.182, 0.182, 0.05, yel, 0, 0, 0.55, Math.PI / 2, 0, 0, 14); cyl(g, 0.182, 0.182, 0.05, yel, 0, 0, 0.42, Math.PI / 2, 0, 0, 14);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.3, 0.38), m); f.position.set(Math.cos(i * Math.PI / 2 + 0.785) * 0.2, Math.sin(i * Math.PI / 2 + 0.785) * 0.2, -0.82); f.rotation.z = i * Math.PI / 2 + 0.785 + Math.PI / 2; g.add(f); }
    add(g, new THREE.TorusGeometry(0.3, 0.012, 4, 18), m, 0, 0, -0.9);
    for (const z of [-0.2, 0.25]) box(g, 0.04, 0.05, 0.06, dark, 0, 0.19, z);
  }
  return g;
}

// ═══ 보급 포드: 팔각 몸통 · 보강 띠 · 주황 줄 표시등 · 착지 다리 4개 · 꼭대기 낙하산 고정쇠 · 그을린 밑동 · 글씨 ═══
export function podModel() {
  if (SK.facReady()) return SK.podSkin();
  seed = 505;
  const t = ctex('pod', 512, 256, (c, W, H) => {
    c.fillStyle = '#353b40'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2000; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * 0.04})`; c.fillRect(rnd() * W, rnd() * H, 2, 2); }
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * W / 8, 0); c.lineTo(i * W / 8, H); c.stroke(); }
    for (let x = 0; x < W; x += 20) { c.fillStyle = '#c8a020'; c.fillRect(x, H - 26, 10, 22); c.fillStyle = '#111'; c.fillRect(x + 10, H - 26, 10, 22); }
    c.fillStyle = 'rgba(230,225,210,.85)'; c.font = '900 30px Arial'; c.fillText('TF-09', 20, 60); c.fillText('TF-09', 276, 60); c.font = '700 16px Arial'; c.fillText('RESUPPLY · HANDLE WITH CARE', 20, 90); c.fillText('RESUPPLY · HANDLE WITH CARE', 276, 90);
    const gr = c.createLinearGradient(0, H, 0, H * 0.45); gr.addColorStop(0, 'rgba(10,8,6,.85)'); gr.addColorStop(1, 'rgba(10,8,6,0)'); c.fillStyle = gr; c.fillRect(0, H * 0.45, W, H * 0.55);
    grime(c, W, H, 40, 0.18);
  });
  const g = new THREE.Group(), hull = mat(0xffffff, { map: t, metalness: 0.5, roughness: 0.5 }), dark = mat(0x1d1f20, { metalness: 0.5, roughness: 0.6 }), burnt = mat(0x151312, { roughness: 0.95 }), steel = mat(0x6a6e72, { metalness: 0.7, roughness: 0.35 });
  cyl(g, 0.72, 0.85, 2.3, hull, 0, 1.25, 0, 0, 0, 0, 8);
  cyl(g, 0.18, 0.72, 0.75, mat(0x2c3136, { metalness: 0.5, roughness: 0.5 }), 0, 2.77, 0, 0, 0, 0, 8);
  cyl(g, 0.12, 0.12, 0.22, steel, 0, 3.25, 0, 0, 0, 0, 8); add(g, new THREE.TorusGeometry(0.1, 0.025, 6, 12), steel, 0, 3.42, 0, 0, 0, 0);
  for (const y of [0.35, 1.25, 2.15]) cyl(g, 0.82 - (y - 0.35) * 0.07, 0.83 - (y - 0.35) * 0.07, 0.08, dark, 0, y, 0, 0, 0, 0, 8);
  cyl(g, 0.9, 0.95, 0.3, burnt, 0, 0.15, 0, 0, 0, 0, 8);
  for (let i = 0; i < 4; i++) {   // 착지 다리 (접혀 나온 버팀)
    const a = i / 4 * Math.PI * 2 + Math.PI / 8, o = V(Math.cos(a), 0, Math.sin(a));
    rod(g, o.clone().multiplyScalar(0.78).setY(0.9), o.clone().multiplyScalar(1.05).setY(0.06), 0.05, dark, 6);
    box(g, 0.28, 0.05, 0.28, dark, o.x * 1.05, 0.03, o.z * 1.05, 0, -a, 0);
  }
  for (let i = 0; i < 2; i++) { const a = i * Math.PI; box(g, 0.1, 1.5, 0.04, glow(0xff9a30), Math.cos(a + Math.PI / 2) * 0.0 + Math.sin(a) * 0.0, 1.35, Math.cos(a) * 0.79, 0, a, 0); }
  merge(g);
  return shadows(g);
}

// ═══ 자동 포탑: 삼각대 (발판) · 회전부 · 방탄판 · 탄약통 + 탄띠 · 총열 덮개 · 소염기 · 감지기 ═══
export function turretModel(rocket = false, gatling = false) {
  if (SK.facReady()) return SK.turretSkin(rocket, gatling);
  const g = new THREE.Group(), dark = mat(0x2a2f2a, { metalness: 0.5, roughness: 0.5 }), steel = mat(0x5f6468, { metalness: 0.7, roughness: 0.4 }), olive = mat(0x4a5233, { roughness: 0.65 });
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, f = V(Math.cos(a) * 0.72, 0.02, Math.sin(a) * 0.72); rod(g, V(0, 0.82, 0), f, 0.03, steel, 6); box(g, 0.14, 0.03, 0.14, dark, f.x, 0.015, f.z, 0, -a, 0); rod(g, V(0, 0.42, 0), V(f.x * 0.55, 0.42, f.z * 0.55), 0.015, steel, 4); }
  cyl(g, 0.09, 0.11, 0.2, dark, 0, 0.85, 0, 0, 0, 0, 10);
  const head = new THREE.Group(); head.position.y = 1.0; g.add(head);
  cyl(head, 0.2, 0.2, 0.1, dark, 0, -0.08, 0, 0, 0, 0, 14);
  box(head, 0.34, 0.3, 0.5, dark, 0, 0.06, 0);
  const pitch = new THREE.Group(); head.add(pitch);
  if (rocket) {   // 로켓 포탑: 발사관 4개 묶음 + 덮개
    box(pitch, 0.52, 0.38, 0.72, mat(0x3d4330, { roughness: 0.6 }), 0, 0.06, -0.35);
    for (const [x, y] of [[-0.12, 0.15], [0.12, 0.15], [-0.12, -0.03], [0.12, -0.03]]) { cyl(pitch, 0.075, 0.075, 0.03, mat(0x0a0a0a), x, y, -0.72, Math.PI / 2, 0, 0, 12); add(pitch, new THREE.TorusGeometry(0.075, 0.01, 4, 12), steel, x, y, -0.725); }
    for (const z of [-0.1, -0.55]) box(pitch, 0.54, 0.04, 0.03, dark, 0, 0.26, z);
  } else {
    box(pitch, 0.16, 0.18, 0.62, dark, 0, 0.03, -0.12);
    cyl(pitch, 0.05, 0.05, 0.55, steel, 0, 0.03, -0.62, Math.PI / 2, 0, 0, 10);   // 총열 덮개 (구멍 무늬 대신 고리)
    for (let i = 0; i < 4; i++) cyl(pitch, 0.056, 0.056, 0.02, dark, 0, 0.03, -0.42 - i * 0.12, Math.PI / 2, 0, 0, 10);
    cyl(pitch, 0.022, 0.022, 0.3, dark, 0, 0.03, -0.98, Math.PI / 2, 0, 0, 8); cyl(pitch, 0.035, 0.03, 0.08, dark, 0, 0.03, -1.12, Math.PI / 2, 0, 0, 8);
    box(pitch, 0.2, 0.16, 0.26, olive, -0.19, -0.02, -0.05);   // 탄약통
    for (let i = 0; i < 5; i++) box(pitch, 0.03, 0.02, 0.05, mat(0xb08a3a, { metalness: 0.7, roughness: 0.3 }), -0.1 + i * 0.022, 0.08 - i * 0.012, -0.1);   // 탄띠
  }
  box(head, 0.52, 0.42, 0.03, mat(0x3a3f36, { metalness: 0.5 }), 0, 0.12, -0.36, 0.15, 0, 0);   // 방탄판
  box(head, 0.14, 0.1, 0.14, mat(0x1a1d1a), 0.2, 0.25, -0.05); add(head, new THREE.CircleGeometry(0.035, 10), mat(0x223040, { metalness: 0.8, roughness: 0.1 }), 0.2, 0.25, -0.121, 0, Math.PI, 0);
  box(head, 0.2, 0.22, 0.3, olive, 0.28, -0.02, 0.1);
  const eye = box(head, 0.1, 0.04, 0.02, glow(0x5dff8a), 0, 0.23, -0.26);
  cyl(head, 0.008, 0.008, 0.5, dark, -0.15, 0.45, 0.18, 0, 0, 0, 4);
  return { g: shadows(g), head, pitch, eye };
}

// ═══ 지원 요청 표지: 땅에 꽂힌 신호기 (깜빡이는 머리) + 땅의 고리 + 하늘로 솟은 빛기둥 ═══
export function beaconModel(color, device = true) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 70, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  beam.position.y = 35; g.add(beam);
  if (!device) return { g, ring, beam };
  const dev = mat(0x2a2d28, { metalness: 0.4, roughness: 0.5 });
  cyl(g, 0.045, 0.05, 0.32, dev, 0, 0.16, 0, 0.08, 0, 0.05, 8); cyl(g, 0.008, 0.008, 0.25, dev, 0.02, 0.42, 0, 0, 0, 0, 4);
  const head = cyl(g, 0.035, 0.035, 0.06, glow(color), 0, 0.34, 0, 0, 0, 0, 8); void head;
  return { g, ring, beam };
}
