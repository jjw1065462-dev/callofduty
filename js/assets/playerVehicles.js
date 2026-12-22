// Volume 2: 산업혁명 — 플레이어가 모는 공수 차량 모델 3종 + 공수 투하 장비(플랫폼 · 낙하산)
//   좌표: 원점 = 바닥 가운데, 앞 = +z, 위 = +y. 움직이는 부품(바퀴 · 핸들 · 포탑 · 포 · 기관총)은 따로 돌려줌
//   경량 공수 차량: 지붕 없는 4인승 공격 차량 — 굵은 롤 케이지 · 큰 험지 바퀴 · 앞 엔진 덮개 · 뒤 예비 바퀴
//   전술 공수 차량: 같은 차대, 뒤 오른쪽 좌석 자리에 회전 받침 + 중기관총(방패 · 탄약통) → 좌석 3 + 사수 1
//   경량 공수 전차: 알루미늄 차체 · 도로 바퀴 5쌍 · 낮고 넓은 포탑 · 짧고 굵은 주포 · 전차장 기관총 방패(셰리든 모티브)
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const M = (color, r = 0.7, m = 0.3, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...o });
function add(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o;
}
const box = (p, w, h, d, m, x, y, z, rx, ry, rz) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
const cyl = (p, r0, r1, h, m, x, y, z, rx, ry, rz, seg = 16) => add(p, new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, rx, ry, rz);
// 두 점 사이 관 (롤 케이지 · 서스펜션 팔)
function tube(p, a, b, r, m, seg = 10) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length();
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), m);
  o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  o.castShadow = o.receiveShadow = true; p.add(o); return o;
}
// 같은 재질끼리 합쳐 그리기 호출을 줄임 (움직이지 않는 직속 자식 메시만)
export function bake(group) {
  const by = new Map();
  for (const o of [...group.children]) {
    if (!o.isMesh || o.userData.keep) continue;
    o.updateMatrix();
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrix);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!by.has(o.material)) by.set(o.material, []);
    by.get(o.material).push(g); group.remove(o);
  }
  for (const [m, gs] of by) { const mg = mergeGeometries(gs); if (!mg) continue; const mesh = new THREE.Mesh(mg, m); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); }
  return group;
}

// 험지 타이어: 둥근 옆면(회전체) + 깍두기 무늬 + 휠(구멍 6개) · 허브. 축 = x
function offroadWheel(r, w, mats) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const pts = [];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; pts.push(new THREE.Vector2(r - 0.07 + Math.cos(a) * 0.07, Math.sin(a) * w / 2)); }
  pts.unshift(new THREE.Vector2(r * 0.62, -w / 2 + 0.01)); pts.push(new THREE.Vector2(r * 0.62, w / 2 - 0.01));
  const tire = new THREE.LatheGeometry(pts, 28); tire.rotateZ(Math.PI / 2);
  add(spin, tire, mats.tire);
  const lug = new THREE.BoxGeometry(w * 0.42, 0.035, 0.09);
  for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const a = i / 22 * Math.PI * 2 + (s > 0 ? 0.14 : 0); const o = add(spin, lug, mats.tire, s * w * 0.22, Math.cos(a) * (r + 0.005), Math.sin(a) * (r + 0.005), a); o.rotation.set(-a, 0, 0); o.position.set(s * w * 0.22, Math.cos(a) * (r + 0.004), Math.sin(a) * (r + 0.004)); }
  cyl(spin, r * 0.6, r * 0.6, w * 0.82, mats.rim, 0, 0, 0, 0, 0, Math.PI / 2, 18);
  cyl(spin, r * 0.2, r * 0.24, w * 0.9, mats.dark, 0, 0, 0, 0, 0, Math.PI / 2, 12);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cyl(spin, 0.045, 0.045, w * 0.86, mats.dark, 0, Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, 0, 0, Math.PI / 2, 10); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; cyl(spin, 0.016, 0.016, w * 0.95, mats.metal, 0, Math.cos(a) * r * 0.15, Math.sin(a) * r * 0.15, 0, 0, Math.PI / 2, 6); }
  bake(spin);
  return { g, spin };
}

// 좌석 (바구니형): 엉덩이 판 · 등판 · 머리 받침 · 옆 지지대
function seat(p, mats, x, y, z, tilt = 0.18) {
  box(p, 0.5, 0.12, 0.5, mats.fabric, x, y, z);
  box(p, 0.5, 0.62, 0.11, mats.fabric, x, y + 0.36, z - 0.27, -tilt);
  box(p, 0.3, 0.18, 0.1, mats.fabric, x, y + 0.78, z - 0.34, -tilt);
  for (const s of [-1, 1]) box(p, 0.06, 0.2, 0.46, mats.fabric, x + s * 0.24, y + 0.1, z);
  box(p, 0.42, 0.08, 0.42, mats.dark, x, y - 0.1, z);
}

// ───── 경량 · 전술 공수 차량 (공통 차대) ─────
//   kind 'lav' 4인승 / 'tav' 3인승 + 후방 중기관총
export function buggyModel(kind = 'lav') {
  const g = new THREE.Group(); g.name = kind;
  const body = new THREE.Group(); g.add(body);   // 서스펜션 위로 기울어지는 차체
  const paint = M(kind === 'tav' ? 0x6a6448 : 0x58603f, 0.72, 0.25), dark = M(0x24261f, 0.85, 0.2), cage = M(0x2d302a, 0.55, 0.55);
  const metal = M(0x7a7d74, 0.45, 0.75), fabric = M(0x3b352b, 0.95, 0), tire = M(0x1b1b19, 0.92, 0.02), rim = M(0x4a4d40, 0.55, 0.6);
  const lamp = M(0xfff4d0, 0.2, 0.1, { emissive: 0xffe6a0, emissiveIntensity: 0.9 }), tail = M(0x5a0a06, 0.3, 0.1, { emissive: 0xc01a10, emissiveIntensity: 0.6 });
  const mats = { paint, dark, cage, metal, fabric, tire, rim };
  const WR = 0.44, WW = 0.34, FZ = 1.42, RZ = -1.36, TX = 0.9;
  // 차대 · 바닥 · 밑판
  for (const s of [-1, 1]) box(body, 0.12, 0.14, 3.9, dark, s * 0.52, 0.56, 0.05);
  box(body, 1.5, 0.05, 3.5, dark, 0, 0.44, 0.05);
  box(body, 1.72, 0.08, 2.7, paint, 0, 0.64, -0.3);
  for (const s of [-1, 1]) {
    box(body, 0.07, 0.36, 2.5, paint, s * 0.86, 0.82, -0.3);                          // 낮은 옆 문턱
    box(body, 0.09, 0.05, 2.5, cage, s * 0.87, 1.01, -0.3);
    box(body, 0.46, 0.05, 1.05, paint, s * TX, 0.98, FZ, 0.06);                         // 흙받기
    box(body, 0.46, 0.05, 0.95, paint, s * TX, 0.98, RZ, -0.04);
    box(body, 0.06, 0.22, 1.0, paint, s * (TX + 0.22), 0.88, FZ);
    box(body, 0.06, 0.22, 0.9, paint, s * (TX + 0.22), 0.88, RZ);
  }
  // 엔진 덮개 · 그릴 · 전조등 · 앞 범퍼와 덤불 막이
  box(body, 1.56, 0.34, 1.15, paint, 0, 0.86, 1.56, -0.1);
  box(body, 1.5, 0.05, 1.1, dark, 0, 1.04, 1.55, -0.1);
  for (let i = 0; i < 5; i++) box(body, 1.1, 0.02, 0.06, cage, 0, 1.07, 1.25 + i * 0.12, -0.1);   // 덮개 통풍 홈
  box(body, 1.32, 0.34, 0.06, dark, 0, 0.8, 2.15);
  for (let i = 0; i < 7; i++) box(body, 0.04, 0.3, 0.04, metal, -0.48 + i * 0.16, 0.8, 2.19);
  for (const s of [-1, 1]) { cyl(body, 0.1, 0.11, 0.08, cage, s * 0.6, 0.9, 2.17, Math.PI / 2, 0, 0, 16); add(body, new THREE.CircleGeometry(0.085, 16), lamp, s * 0.6, 0.9, 2.215); }
  box(body, 1.9, 0.14, 0.14, cage, 0, 0.56, 2.3);
  tube(body, [-0.7, 0.6, 2.32], [-0.6, 1.05, 2.26], 0.03, cage); tube(body, [0.7, 0.6, 2.32], [0.6, 1.05, 2.26], 0.03, cage);
  tube(body, [-0.6, 1.05, 2.26], [0.6, 1.05, 2.26], 0.03, cage); tube(body, [-0.25, 0.6, 2.33], [-0.25, 1.05, 2.27], 0.025, cage); tube(body, [0.25, 0.6, 2.33], [0.25, 1.05, 2.27], 0.025, cage);
  for (const s of [-1, 1]) box(body, 0.12, 0.08, 0.1, M(0xb8901e, 0.6), s * 0.82, 0.66, 2.35);   // 견인 고리
  // 계기판 · 접이식 앞유리 틀(유리 없음) · 핸들
  box(body, 1.5, 0.26, 0.3, dark, 0, 1.06, 0.92);
  box(body, 0.34, 0.12, 0.02, M(0x0e1410, 0.3, 0.1, { emissive: 0x1c3a20, emissiveIntensity: 0.6 }), -0.42, 1.12, 0.765);
  tube(body, [-0.78, 1.18, 1.0], [-0.76, 1.62, 0.9], 0.025, cage); tube(body, [0.78, 1.18, 1.0], [0.76, 1.62, 0.9], 0.025, cage);
  tube(body, [-0.76, 1.62, 0.9], [0.76, 1.62, 0.9], 0.025, cage); tube(body, [-0.77, 1.2, 0.99], [0.77, 1.2, 0.99], 0.02, cage);
  const wheel = new THREE.Group(); wheel.position.set(-0.42, 1.14, 0.62); wheel.rotation.x = -1.05; body.add(wheel);
  add(wheel, new THREE.TorusGeometry(0.17, 0.022, 8, 24), dark); box(wheel, 0.3, 0.03, 0.03, dark, 0, 0, 0); cyl(wheel, 0.03, 0.03, 0.2, dark, 0, -0.1, 0, 0, 0, 0, 8);
  tube(body, [-0.42, 1.0, 0.78], [-0.42, 1.1, 0.66], 0.025, dark);
  // 좌석
  seat(body, mats, -0.42, 0.78, 0.18); seat(body, mats, 0.42, 0.78, 0.18);
  if (kind === 'lav') { seat(body, mats, -0.42, 0.92, -0.9); seat(body, mats, 0.42, 0.92, -0.9); }
  else seat(body, mats, -0.42, 0.92, -0.9);
  box(body, 0.16, 0.22, 0.7, dark, 0, 0.78, 0.25);   // 가운데 콘솔 · 변속 레버
  cyl(body, 0.015, 0.015, 0.22, metal, 0, 0.98, 0.32, 0.3, 0, 0, 6);
  // 롤 케이지 (A 기둥 → 지붕 → 뒤 기둥 · 가운데 고리 · 대각)
  const TOP = 1.78;
  for (const s of [-1, 1]) {
    tube(body, [s * 0.8, 1.04, 0.95], [s * 0.76, TOP, 0.42], 0.045, cage);
    tube(body, [s * 0.76, TOP, 0.42], [s * 0.76, TOP, -1.42], 0.045, cage);
    tube(body, [s * 0.84, 0.98, -0.38], [s * 0.76, TOP, -0.38], 0.045, cage);
    tube(body, [s * 0.84, 0.98, -1.62], [s * 0.76, TOP, -1.42], 0.045, cage);
    tube(body, [s * 0.84, 1.0, -0.38], [s * 0.84, 1.0, -1.62], 0.035, cage);
    tube(body, [s * 0.84, 1.0, -1.0], [s * 0.76, TOP, -0.4], 0.03, cage);
  }
  for (const z of [0.42, -0.38, -1.42]) tube(body, [-0.76, TOP, z], [0.76, TOP, z], 0.045, cage);
  tube(body, [-0.76, TOP, -0.38], [0.76, TOP, 0.42], 0.03, cage);
  // 뒤: 짐칸 바닥 · 예비 바퀴 · 기름통 · 후미등 · 안테나 · 배기관
  box(body, 1.6, 0.06, 0.5, dark, 0, 0.9, -1.75);
  for (const s of [-1, 1]) { box(body, 0.14, 0.08, 0.04, tail, s * 0.72, 0.86, -2.0); }
  const spare = offroadWheel(0.4, 0.3, mats); spare.g.rotation.y = Math.PI / 2; spare.g.position.set(kind === 'tav' ? -0.45 : 0, 1.32, -2.05); body.add(spare.g);
  for (const s of [-1, 1]) if (kind === 'lav' || s < 0) { const jx = s * 0.97; box(body, 0.16, 0.36, 0.28, M(0x4b5530, 0.6, 0.3), jx, 1.14, -0.95); box(body, 0.05, 0.06, 0.08, metal, jx, 1.35, -0.88); }
  cyl(body, 0.008, 0.004, 2.1, dark, 0.78, 2.05, -1.55, 0, 0, 0, 5);
  cyl(body, 0.05, 0.05, 0.4, metal, -0.65, 0.5, -1.95, Math.PI / 2, 0, 0, 10);
  bake(body);
  // 바퀴 · 서스펜션 팔(차체와 따로 — 땅을 따라 위아래)
  const wheels = [];
  for (const [x, z, front] of [[-TX, FZ, 1], [TX, FZ, 1], [-TX, RZ, 0], [TX, RZ, 0]]) {
    const W = offroadWheel(WR, WW, mats); W.g.position.set(x, WR, z); g.add(W.g);
    const arm = new THREE.Group(); g.add(arm);
    tube(arm, [Math.sign(x) * 0.5, 0.56, z + 0.18], [x * 0.92, WR, z], 0.03, cage); tube(arm, [Math.sign(x) * 0.5, 0.56, z - 0.18], [x * 0.92, WR, z], 0.03, cage);
    tube(arm, [Math.sign(x) * 0.6, 1.0, z], [x * 0.85, WR + 0.08, z], 0.045, M(0xb8901e, 0.5, 0.5));   // 쇼크 업소버 (노랑)
    bake(arm);
    wheels.push({ ...W, x, z, front: !!front, arm, r: WR });
  }
  // 전술 공수 차량: 후방 회전 받침 + 중기관총
  let gun = null;
  if (kind === 'tav') gun = hmgMount(g, mats, 0.34, -1.22);
  return { g, body, wheels, steer: wheel, gun };
}

// 중기관총 (전술 공수 차량 뒤): 받침 기둥 → 회전 고리(yaw) → 요람(pitch) → 몸통 · 총열 · 손잡이 · 방패 · 탄약통
function hmgMount(g, mats, x, z) {
  const { cage, dark, metal } = mats, gunM = M(0x2a2b27, 0.45, 0.7), olive = M(0x4b5530, 0.6, 0.3);
  const post = new THREE.Group(); g.add(post);
  cyl(post, 0.07, 0.09, 0.95, cage, x, 1.15, z, 0, 0, 0, 12);
  cyl(post, 0.22, 0.24, 0.06, dark, x, 0.68, z, 0, 0, 0, 16);
  tube(post, [x - 0.3, 0.68, z + 0.2], [x, 1.2, z], 0.03, cage); tube(post, [x + 0.3, 0.68, z + 0.2], [x, 1.2, z], 0.03, cage);
  box(post, 0.6, 0.05, 0.5, M(0x3a3c35, 0.8, 0.4), x, 0.7, z - 0.32);   // 사수 발판
  bake(post);
  const yaw = new THREE.Group(); yaw.position.set(x, 1.66, z); g.add(yaw);
  cyl(yaw, 0.09, 0.09, 0.08, dark, 0, -0.02, 0, 0, 0, 0, 14);
  box(yaw, 0.08, 0.24, 0.1, dark, -0.14, 0.08, 0); box(yaw, 0.08, 0.24, 0.1, dark, 0.14, 0.08, 0);   // 갈래 받침
  // 방패: 총열 양쪽 두 장 + 위 가로 판 (기관총과 같이 돎)
  for (const s of [-1, 1]) box(yaw, 0.32, 0.5, 0.025, olive, s * 0.22, 0.22, 0.42, 0, s * -0.12, 0);
  box(yaw, 0.76, 0.1, 0.025, olive, 0, 0.5, 0.43);
  bake(yaw);
  const pitch = new THREE.Group(); pitch.position.set(0, 0.16, 0); yaw.add(pitch);
  box(pitch, 0.2, 0.2, 0.72, gunM, 0, 0, -0.05);                 // 몸통
  box(pitch, 0.21, 0.04, 0.5, dark, 0, 0.12, -0.02);              // 덮개
  cyl(pitch, 0.045, 0.045, 0.62, gunM, 0, 0, 0.62, Math.PI / 2, 0, 0, 12);   // 총열 덮개 (구멍 무늬)
  for (let i = 0; i < 6; i++) cyl(pitch, 0.048, 0.048, 0.02, dark, 0, 0, 0.38 + i * 0.09, Math.PI / 2, 0, 0, 12);
  cyl(pitch, 0.025, 0.025, 0.5, metal, 0, 0, 1.12, Math.PI / 2, 0, 0, 10);
  cyl(pitch, 0.04, 0.035, 0.1, dark, 0, 0, 1.4, Math.PI / 2, 0, 0, 10);   // 소염기
  box(pitch, 0.02, 0.06, 0.02, metal, 0, 0.13, 1.38);              // 가늠쇠
  for (const s of [-1, 1]) { cyl(pitch, 0.022, 0.022, 0.16, dark, s * 0.08, -0.02, -0.5, 0, 0, 0, 8); }   // 두 손잡이
  box(pitch, 0.22, 0.03, 0.04, dark, 0, 0.06, -0.48);
  box(pitch, 0.16, 0.2, 0.3, olive, -0.2, -0.06, 0.0);            // 탄약통 (왼쪽)
  box(pitch, 0.12, 0.03, 0.12, M(0xb8901e, 0.4, 0.7), -0.1, 0.05, 0.02);   // 탄띠 들어가는 곳
  bake(pitch);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, 1.46); pitch.add(muzzle);
  return { yaw, pitch, muzzle, eye: V(x, 2.08, z - 0.6) };
}

// ───── 경량 공수 전차 (셰리든 모티브) ─────
export function lightTankModel() {
  const g = new THREE.Group(); g.name = 'ltank';
  const hull = M(0x5d6443, 0.75, 0.3), dark = M(0x23251f, 0.85, 0.25), steel = M(0x6b6e64, 0.55, 0.65), track = M(0x1c1c1a, 0.9, 0.45), rubber = M(0x161614, 0.95, 0.05);
  const L = 6.2, HW = 1.42;
  const body = new THREE.Group(); g.add(body);
  box(body, 2.3, 0.72, 5.7, hull, 0, 0.78, -0.05);                     // 아래 차체
  box(body, 2.84, 0.32, 5.5, hull, 0, 1.28, -0.15);                     // 위 차체 (궤도 위로 넓게)
  box(body, 2.8, 0.09, 1.35, hull, 0, 1.05, 2.86, -0.95);               // 경사 앞판
  box(body, 2.3, 0.5, 0.09, hull, 0, 0.55, 2.86, 0.6);                  // 아래 앞판
  box(body, 2.8, 0.36, 0.08, hull, 0, 1.12, -2.92);                     // 뒤판
  box(body, 2.3, 0.07, 1.7, dark, 0, 1.46, -2.0);                        // 엔진 덮개
  for (let i = 0; i < 8; i++) box(body, 1.9, 0.03, 0.06, steel, 0, 1.5, -2.7 + i * 0.2);
  for (const s of [-1, 1]) {
    box(body, 0.5, 0.26, 0.5, hull, s * 0.95, 1.55, -1.1);              // 공구함
    box(body, 0.18, 0.12, 0.08, M(0xfff4d0, 0.2, 0.1, { emissive: 0xffe6a0, emissiveIntensity: 0.7 }), s * 1.05, 1.42, 2.55);
    for (const z of [2.42, 2.68]) tube(body, [s * 0.92, 1.35, z], [s * 1.18, 1.35, z], 0.025, dark);   // 전조등 보호대
    tube(body, [s * 0.92, 1.35, 2.42], [s * 0.92, 1.55, 2.55], 0.02, dark); tube(body, [s * 1.18, 1.35, 2.42], [s * 1.18, 1.55, 2.55], 0.02, dark);
    box(body, 0.06, 0.45, 5.4, hull, s * 1.42, 1.0, -0.1);              // 옆 치마
  }
  box(body, 0.6, 0.1, 0.45, dark, -0.55, 1.47, 1.95);                    // 조종수 해치
  for (const x of [-0.75, -0.55, -0.35]) box(body, 0.12, 0.08, 0.06, M(0x10181a, 0.1, 0.4), x, 1.5, 2.18);   // 잠망경
  cyl(body, 0.06, 0.06, 0.4, steel, 0.9, 1.25, -2.98, Math.PI / 2, 0, 0, 10);   // 배기
  // 궤도: 경기장 모양 고리 판 + 바닥 무늬
  const trackShape = (z0, z1, rf, rb, yb) => {
    const s = new THREE.Shape(), q = new THREE.Path();
    s.absarc(z1 - rf, yb + rf, rf, -Math.PI / 2, Math.PI / 2, false); s.absarc(z0 + rb, yb + rb, rb, Math.PI / 2, Math.PI * 1.5, false); s.closePath();
    const t = 0.07; q.absarc(z1 - rf, yb + rf, rf - t, -Math.PI / 2, Math.PI / 2, false); q.absarc(z0 + rb, yb + rb, rb - t, Math.PI / 2, Math.PI * 1.5, false); q.closePath();
    s.holes.push(q); return s;
  };
  const tw = 0.5, wheels = [];
  for (const s of [-1, 1]) {
    const tg = new THREE.ExtrudeGeometry(trackShape(-2.95, 2.95, 0.34, 0.36, 0.0), { depth: tw, bevelEnabled: false, curveSegments: 10 });
    tg.rotateY(-Math.PI / 2); tg.translate(tw / 2, 0, 0);
    const tm = add(g, tg, track); tm.position.x = s * (HW - 0.23);
    tm.userData.keep = true;
    for (let i = 0; i < 26; i++) { box(g, tw + 0.02, 0.04, 0.09, track, s * (HW - 0.23), 0.02, -2.55 + i * 0.205); box(g, tw + 0.02, 0.04, 0.09, track, s * (HW - 0.23), 0.705, -2.55 + i * 0.205); }
    for (let i = 0; i < 5; i++) {   // 도로 바퀴 (고무 테 + 강철 원판)
      const W = new THREE.Group(); W.position.set(s * (HW - 0.23), 0.38, -2.05 + i * 0.98); g.add(W);
      cyl(W, 0.33, 0.33, 0.44, rubber, 0, 0, 0, 0, 0, Math.PI / 2, 20); cyl(W, 0.28, 0.28, 0.46, steel, 0, 0, 0, 0, 0, Math.PI / 2, 18); cyl(W, 0.09, 0.09, 0.5, dark, 0, 0, 0, 0, 0, Math.PI / 2, 10);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; cyl(W, 0.03, 0.03, 0.48, dark, 0, Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0, 0, Math.PI / 2, 6); }
      bake(W); wheels.push({ spin: W, r: 0.33 });
    }
    // 뒤 구동륜(톱니) · 앞 유동륜
    const SP = new THREE.Group(); SP.position.set(s * (HW - 0.23), 0.36, -2.58); g.add(SP);
    cyl(SP, 0.3, 0.3, 0.32, steel, 0, 0, 0, 0, 0, Math.PI / 2, 18);
    for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; box(SP, 0.3, 0.07, 0.06, steel, 0, Math.cos(a) * 0.32, Math.sin(a) * 0.32, -a); }
    bake(SP); wheels.push({ spin: SP, r: 0.33 });
    const ID = new THREE.Group(); ID.position.set(s * (HW - 0.23), 0.34, 2.6); g.add(ID);
    cyl(ID, 0.27, 0.27, 0.4, steel, 0, 0, 0, 0, 0, Math.PI / 2, 18); cyl(ID, 0.1, 0.1, 0.44, dark, 0, 0, 0, 0, 0, Math.PI / 2, 10);
    bake(ID); wheels.push({ spin: ID, r: 0.3 });
  }
  bake(body);
  // 포탑: 낮고 넓은 몸통 + 경사 앞 · 옆 + 뒤 바구니 + 전차장 기관총 방패
  const turret = new THREE.Group(); turret.position.set(0, 1.44, 0.15); g.add(turret);
  box(turret, 2.1, 0.55, 2.2, hull, 0, 0.3, 0);
  box(turret, 2.0, 0.08, 0.95, hull, 0, 0.42, 1.22, -0.5);
  for (const s of [-1, 1]) box(turret, 0.08, 0.5, 2.1, hull, s * 1.1, 0.28, 0.05, 0, 0, s * 0.25);
  box(turret, 1.85, 0.42, 0.85, hull, 0, 0.3, -1.45);                      // 뒤 바구니
  for (let i = 0; i < 4; i++) tube(turret, [-0.9, 0.56, -1.05 - i * 0.25], [0.9, 0.56, -1.05 - i * 0.25], 0.018, dark);
  box(turret, 0.9, 0.3, 0.6, M(0x4e5332, 0.9, 0.05), 0.2, 0.68, -1.45);   // 짐 (방수포 뭉치)
  box(turret, 0.55, 0.45, 0.4, dark, -0.78, 0.78, 0.75);                     // 탐조등 상자
  add(turret, new THREE.CircleGeometry(0.17, 20), M(0x9fb0b8, 0.05, 0.9), -0.78, 0.78, 0.952);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cyl(turret, 0.05, 0.05, 0.26, dark, s * (0.92 + i * 0.05), 0.5 + (i % 2) * 0.1, 0.95, Math.PI / 2 - 0.5, 0, 0, 8);   // 연막탄 발사기
  cyl(turret, 0.01, 0.006, 2.2, dark, -0.85, 1.6, -1.6, 0, 0, 0, 5);           // 안테나
  // 전차장 큐폴라 + 기관총 + 방패 (돌지 않음)
  cyl(turret, 0.42, 0.44, 0.22, hull, 0.55, 0.68, -0.45, 0, 0, 0, 18);
  cyl(turret, 0.36, 0.36, 0.06, dark, 0.55, 0.8, -0.45, 0, 0, 0, 18);
  box(turret, 0.95, 0.5, 0.03, hull, 0.55, 1.08, -0.02, -0.08);               // 방패 앞
  for (const s of [-1, 1]) box(turret, 0.03, 0.42, 0.6, hull, 0.55 + s * 0.48, 1.03, -0.3, 0, s * 0.35, 0);
  cyl(turret, 0.03, 0.03, 0.9, steel, 0.55, 1.05, 0.25, Math.PI / 2, 0, 0, 8);
  box(turret, 0.12, 0.14, 0.4, dark, 0.55, 1.05, -0.25);
  bake(turret);
  // 포 (상하): 포방패 + 짧고 굵은 포신 + 열 덮개 띠 + 동축 기관총
  const gun = new THREE.Group(); gun.position.set(0, 0.32, 1.1); turret.add(gun);
  box(gun, 0.95, 0.6, 0.38, hull, 0, 0, 0.15);
  for (const s of [-1, 1]) box(gun, 0.1, 0.5, 0.3, dark, s * 0.52, 0, 0.05);
  cyl(gun, 0.15, 0.17, 0.4, steel, 0, 0, 0.5, Math.PI / 2, 0, 0, 18);
  cyl(gun, 0.115, 0.125, 2.0, M(0x565c3e, 0.7, 0.35), 0, 0, 1.6, Math.PI / 2, 0, 0, 18);
  for (const z of [0.95, 1.55, 2.15]) cyl(gun, 0.13, 0.13, 0.05, dark, 0, 0, z, Math.PI / 2, 0, 0, 18);
  cyl(gun, 0.14, 0.13, 0.16, steel, 0, 0, 2.62, Math.PI / 2, 0, 0, 18);
  add(gun, new THREE.CircleGeometry(0.085, 16), M(0x050505, 1, 0), 0, 0, 2.705);
  cyl(gun, 0.03, 0.03, 0.5, dark, 0.32, -0.06, 0.45, Math.PI / 2, 0, 0, 8);   // 동축 기관총
  bake(gun);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, 2.75); gun.add(muzzle);
  const coax = new THREE.Object3D(); coax.position.set(0.32, -0.06, 0.72); gun.add(coax);
  return { g, body, wheels, turret, gun, muzzle, coax };
}

// ───── 공수 투하 장비: 플랫폼(알루미늄 판 + 충격 흡수 벌집 판 + 묶음 끈) · 주 낙하산 · 추출 낙하산 ─────
export function platformModel(len, wid) {
  const g = new THREE.Group();
  const al = M(0x8d9188, 0.45, 0.7), honey = M(0xc9b27a, 0.9, 0.02), strap = M(0x3a4a2a, 0.9, 0), dark = M(0x2a2b28, 0.8, 0.3);
  box(g, wid, 0.08, len, al, 0, 0.22, 0);
  for (let i = 0; i < Math.round(len / 0.6); i++) box(g, wid + 0.04, 0.05, 0.05, dark, 0, 0.21, -len / 2 + 0.3 + i * 0.6);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) box(g, wid * 0.42, 0.16, len / 4.6, honey, (k - 0.5) * wid * 0.48, 0.09, -len / 2 + len / 8 + i * len / 4);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(g, 0.08, 0.06, 0.12, dark, s * wid / 2, 0.28, -len / 2 + 0.5 + i * (len - 1) / 3);   // 끈 고리
  bake(g);
  const straps = new THREE.Group(); g.add(straps);
  return { g, strap, straps };
}
// 둥근 화물 낙하산: 반구 덮개(띠 색 번갈아) + 꼭대기 구멍 + 줄(덮개 가장자리 → 아래 한 점)
export function canopyModel(D = 12, lineLen = 14, colors = [0x5a6040, 0x7a7552]) {
  const g = new THREE.Group(), R = D / 2, GORES = 16;
  const canopy = new THREE.Group(); canopy.position.y = lineLen; g.add(canopy);
  for (let i = 0; i < GORES; i++) {
    const geo = new THREE.SphereGeometry(R, 3, 10, i / GORES * Math.PI * 2, Math.PI * 2 / GORES, 0.06, Math.PI * 0.46);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colors[i % 2], roughness: 0.95, side: THREE.DoubleSide }));
    m.scale.y = 0.62; m.castShadow = true; canopy.add(m);
  }
  const pts = [];
  for (let i = 0; i < GORES; i++) { const a = i / GORES * Math.PI * 2, rr = R * Math.sin(Math.PI * 0.52); pts.push(0, 0, 0, Math.cos(a) * rr, lineLen + R * Math.cos(Math.PI * 0.52) * 0.62, Math.sin(a) * rr); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2a22, transparent: true, opacity: 0.8 })); g.add(lines);
  return { g, canopy, lines, R, lineLen };
}

// 탑승한 대원 (3인칭 운전석 · 전차 포수일 때만 보임): 원점 = 눈 높이
export function crewFigure() {
  const g = new THREE.Group();
  const cloth = M(0x4d5238, 0.9, 0), vest = M(0x3a3d2c, 0.85, 0.05), skin = M(0xb98a6a, 0.7, 0), helm = M(0x4a4f36, 0.6, 0.2), glove = M(0x26261f, 0.8, 0);
  box(g, 0.42, 0.52, 0.26, cloth, 0, -0.42, -0.02);
  box(g, 0.46, 0.36, 0.3, vest, 0, -0.36, -0.02);
  add(g, new THREE.SphereGeometry(0.1, 14, 10), skin, 0, -0.04, 0.01);
  const hm = add(g, new THREE.SphereGeometry(0.128, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), helm, 0, -0.01, 0); hm.scale.set(1, 0.95, 1.08);
  box(g, 0.2, 0.05, 0.03, M(0x111111, 0.2, 0.3), 0, -0.02, 0.1);   // 고글
  for (const s of [-1, 1]) {
    tube(g, [s * 0.23, -0.22, 0], [s * 0.2, -0.42, 0.22], 0.055, cloth);
    tube(g, [s * 0.2, -0.42, 0.22], [s * 0.16, -0.36, 0.42], 0.048, cloth);
    add(g, new THREE.SphereGeometry(0.05, 10, 8), glove, s * 0.16, -0.36, 0.44);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
