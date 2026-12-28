// 강습 작전 시설 · 지원 장비 · 목표물의 실사 모델 (assets/props/fac): 절차 생성 모형과 같은 부품 묶음을 돌려줌
//   넘어지는 기둥 · 도는 접시 · 포탑 머리 · 뚜껑 · 손잡이는 따로 구워 둔 조각이라 예전 연출이 그대로 돌아감
import * as THREE from 'three';
import { SKIN } from './vehicleSkins.js';
import { loadTexture } from './texLoad.js';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (r, g = r, b = r) => new THREE.Color(r, g, b);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.45, ...o });
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const mesh = (p, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
const bead = (p, color, r, x, y, z) => mesh(p, new THREE.SphereGeometry(r, 10, 8), glow(color), x, y, z);
const pole = (p, r, h, x, y, z, c = 0x4a4f4c) => { const o = mesh(p, new THREE.CylinderGeometry(r * 0.8, r, h, 8), std(c, { metalness: 0.65 }), x, y + h / 2, z); o.castShadow = true; return o; };
const part = (...a) => SKIN.part(...a);
export const facReady = () => SKIN.fac;
// 한 묶음 안에서 같은 재질을 쓰는 조각을 한 덩어리로 (그리기 횟수 줄이기). 하위 그룹(쓰러지는 기둥 · 도는 접시 · 뚜껑)은 저마다 따로 · 불빛 구슬은 그대로
export function fuse(root) {
  const groups = []; root.traverse(o => { if (!o.isMesh) groups.push(o); });
  for (const g of groups) {
    const by = new Map();
    for (const o of g.children) { if (!o.isMesh || o.isSkinnedMesh || o.children.length || o.material.isMeshBasicMaterial || o.material.transparent || !o.geometry.attributes.color || !o.geometry.index) continue; const k = o.material.uuid + o.castShadow + o.receiveShadow; (by.get(k) || by.set(k, []).get(k)).push(o); }
    for (const L of by.values()) {
      if (L.length < 2) continue;
      const mg = mergeGeometries(L.map(o => { o.updateMatrix(); return o.geometry.clone().applyMatrix4(o.matrix); })); if (!mg) continue;
      const m = new THREE.Mesh(mg, L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; for (const o of L) g.remove(o); g.add(m);
    }
  }
  return root;
}

const OLIVE = C(0.62, 0.68, 0.5);
// 통신 중계탑: 철탑 · 발전기 · 장비 상자 · 연료
export function relaySkin() {
  const g = new THREE.Group(), mast = grp(g);
  part(mast, 'fac/tower'); const lamp = bead(mast, 0xff2020, 0.13, 0, 16.68, 0), lamp2 = bead(mast, 0xff2020, 0.1, 1.05, 8.3, 1.05);
  part(g, 'fac/genset', 2.95, 0, 0.1, 0, 1.12);
  part(g, 'fac/crate', 3.5, 0, 1.6, 0.1); part(g, 'fac/radio', 3.42, 0.58, 1.6, Math.PI + 0.1);
  for (let i = 0; i < 3; i++) part(g, i ? 'street/barrelBlue' : 'street/barrelRust', -2.7 + i * 0.64, 0, -0.5 + (i % 2) * 0.12, i * 1.3);
  part(g, 'fac/jerry', -1.6, 0, 0.35, 0.7); part(g, 'fac/jerry', -1.95, 0, 0.55, -0.3, 1, OLIVE);
  const scr = mesh(g, new THREE.PlaneGeometry(0.16, 0.05), glow(0x40ff90), 3.36, 0.71, 1.92, 0, 0.1);
  return { g: fuse(g), mast, lamp, lights: [lamp, lamp2, scr], plant: V(3.5, 0.6, 2.1) };
}
// 전파 방해 트레일러: 견인 발전기 + 신축 기둥 위 접시 · 채찍 안테나 (기둥째 쓰러짐)
export function jammerSkin() {
  const g = new THREE.Group(), X = -0.39, Y = 1.72;
  part(g, 'fac/trailer'); const mast = grp(g, X, Y, 0); part(mast, 'fac/trailerMast', -X, -Y, 0);
  const top = grp(mast, 0, 3.55 - Y, 0), steel = std(0x5b605c, { metalness: 0.7 });
  part(top, 'fac/dish', 0, 0.62, 0.1, 0, 0.62);
  mesh(top, new THREE.BoxGeometry(1.7, 0.07, 0.07), steel, 0, 0.04, -0.12).castShadow = true;
  for (let i = 0; i < 4; i++) mesh(top, new THREE.CylinderGeometry(0.008, 0.018, 1.5 + (i % 2) * 0.4, 5), steel, -0.8 + i * 0.533, 0.8 + (i % 2) * 0.2, -0.12).castShadow = true;
  const lamp = bead(top, 0xff2020, 0.08, 0.27, 1.62, -0.12), scr = mesh(g, new THREE.PlaneGeometry(0.42, 0.2), glow(0x40ff90), 0.35, 1.2, 0.53);
  return { g: fuse(g), mast, lamp, lights: [lamp, scr], plant: V(-0.2, 0.75, 1.4) };
}
// 적 막사: 야전 천막 · 무전기 · 안테나 · 탄약 상자
export function tentSkin() {
  const g = new THREE.Group(); part(g, 'fac/tent');
  part(g, 'fac/crate', 2.95, 0, 0.6, Math.PI / 2, 0.9); part(g, 'fac/radio', 2.95, 0.52, 0.6, Math.PI / 2);
  const mast = grp(g, 2.95, 0.7, 0.35); pole(mast, 0.022, 3.0, 0, 0, 0, 0x23272a); const lamp = bead(mast, 0xff3020, 0.05, 0, 3.05, 0);
  for (const [x, z, r] of [[-1.5, 3.05, 0.1], [-0.3, 3.15, -0.2]]) part(g, 'street/ammoCrate', x, 0, z, r, 0.8);
  part(g, 'fac/jerry', 2.7, 0, -0.5, 0.4, 1, OLIVE);
  return { g: fuse(g), mast, lamp, lights: [lamp], plant: V(3.3, 0.6, 0.6) };
}
// 자동 포탑: 받침 · 회전 머리 · 감지기 묶음 + 쌍열 기관포 (로켓형은 4연장 발사관 · 개틀링형은 도는 6연장 총열). mz = 피치 축 기준 총구 · spin = 도는 총열
export function turretSkin(rocket, gat = false) {
  const g = new THREE.Group(), Z = -0.335, HY = 0.54, PY = 1.087, PZ = 0.03, c = rocket ? OLIVE : gat ? C(0.92, 0.9, 0.8) : C(1); let spin = null; gat = gat && SKIN.strat;
  part(g, 'fac/sentryBase', 0, 0, Z, 0, 1, c);
  const head = grp(g, 0, HY, 0); part(head, 'fac/sentryHead', 0, -HY, Z, 0, 1, c);
  const pitch = grp(head, 0, PY - HY, PZ); part(pitch, 'fac/sentryPod', 0, -PY, Z - PZ, 0, 1, c);
  if (rocket) part(pitch, 'fac/kornet', 0.55, 0, -0.1, 0, 1, C(0.72, 0.85, 0.8)); else if (gat) {   // 개틀링: 몸통은 옆에 고정 · 총열 묶음만 축을 따라 돎
    const s = 1.25, m = grp(pitch, 0.46, -0.1, -0.34); part(m, 'strat/gatBody', 0, 0, 0, 0, s); spin = grp(m, -0.001 * s, 0.095 * s, -0.191 * s); part(spin, 'strat/gatSpin', 0, 0, 0, 0, s);
    const arm = mesh(pitch, new THREE.BoxGeometry(0.3, 0.09, 0.2), std(0x33372f), 0.3, 0.0, -0.12); arm.castShadow = true;
  } else part(pitch, 'fac/sentryGun', 0, -PY, Z - PZ);
  const eye = mesh(head, new THREE.BoxGeometry(0.1, 0.035, 0.02), glow(0x5dff8a), -0.12, 0.33, -0.36);
  return { g: fuse(g), head, pitch, eye, spin, mz: rocket ? V(0.55, 0, -0.75) : gat ? V(0.46, 0.02, -1.2) : V(0.31, 0.04, -1.62) };
}
// 항공 폭탄 (앞 = -z). 네이팜은 밝은 회녹색 · 굵은 통
export function bombSkin(napalm) { const g = new THREE.Group(); part(g, 'fac/bomb', 0, 0, 0, Math.PI, napalm ? [1.45, 1.45, 0.95] : 1, napalm ? C(1.7, 1.65, 1.4) : C(1)); return g; }
export function mineSkin() {
  const g = new THREE.Group(); part(g, 'fac/mine');
  mesh(g, new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff2010, emissiveIntensity: 0 }), 0, 0.105, 0); return g;
}
// ── 주 목표 ──
export function terminalSkin() {
  const g = new THREE.Group(); part(g, 'fac/crate', 0, 0, 0, 0, [1.12, 1.55, 1.2]); part(g, 'fac/console', 0, 0.89, 0.06); part(g, 'fac/genset', 0, 0, 0.72, 0, 0.28); part(g, 'fac/radio', 0.95, 0, 0.1, -0.35);
  pole(g, 0.03, 1.75, -0.72, 0, 0.35); part(g, 'fac/dish', -0.72, 1.95, 0.32, 0.5, 0.34);
  pole(g, 0.018, 2.3, 0.72, 0, 0.4, 0x23272a); const lamp = bead(g, 0xffb020, 0.05, 0.72, 2.34, 0.4);
  return { g: fuse(g), lamp };
}
export function canisterSkin() {
  const g = new THREE.Group(); part(g, 'fac/canister', 0, 0.02, 0, 0, [0.42, 0.4, 0.42], C(1.6));
  mesh(g, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 18, 1, true), glow(0x7dff3a), 0, 0.3, 0); const h = mesh(g, new THREE.TorusGeometry(0.1, 0.018, 6, 12, Math.PI), std(0x1d2022), 0, 0.7, 0); h.castShadow = true;
  return g;
}
export function valveSkin() {
  const g = new THREE.Group(), y = 0.95;
  for (const s of [-1, 1]) { part(g, 'fac/pipe', s * 0.72, 0.42, 0, 0, [1.9, 0.62, 1.9]).rotation.z = Math.PI / 2; const f = mesh(g, new THREE.BoxGeometry(0.16, 0.3, 0.46), std(0x34383a), s * 1.05, 0.15, 0); f.castShadow = true; }
  part(g, 'fac/valve', 0, y - 0.13, 0, 0, 1.25); const hub = grp(g, -0.078, y - 0.13, 0.38); hub.rotation.x = Math.PI / 2;
  const wheel = grp(hub); part(wheel, 'fac/valveWheel', 0, 0, 0, 0, 1.25).rotation.x = -Math.PI / 2;
  const lamp = mesh(g, new THREE.BoxGeometry(0.08, 0.08, 0.08), glow(0xffb020), 0.32, 1.12, 0.12); return { g: fuse(g), wheel, lamp };
}
export function generatorSkin() {
  const g = new THREE.Group(), dark = std(0x1b1d1e), sockets = []; part(g, 'fac/genset');
  pole(g, 0.07, 0.75, 0.95, 1.6, -0.3, 0x2a2c2d);
  const lamp = mesh(g, new THREE.BoxGeometry(0.09, 0.09, 0.05), glow(0xff3020), 0.12, 1.45, 0.72);
  for (const x of [-0.75, -0.35]) { mesh(g, new THREE.CylinderGeometry(0.12, 0.13, 0.12, 14), dark, x, 1.72, 0.2); sockets.push(mesh(g, new THREE.CylinderGeometry(0.085, 0.085, 0.03, 14), glow(0x403020), x, 1.79, 0.2)); }
  return { g: fuse(g), lamp, sockets, exhaust: V(0.95, 2.45, -0.3) };
}
export function fuelCellSkin() { const g = new THREE.Group(); part(g, 'fac/jerry', 0, 0, 0, 0, 1.08, C(1.15, 3.2, 0.6)); mesh(g, new THREE.BoxGeometry(0.2, 0.05, 0.235), glow(0xffd84a), 0, 0.2, 0); return g; }
export function dishSkin() {
  const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i * 1.257; bag(g, Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, -a + Math.PI / 2, i); } bag(g, 0, 0.17, 0.05, 0.4, 1); pole(g, 0.07, 1.8, 0, 0, 0);
  const wheel = grp(g, 0, 1.95, 0); part(wheel, 'fac/dish', 0, 0.12, -0.05, 0, 0.5);
  const lamp = mesh(g, new THREE.BoxGeometry(0.08, 0.08, 0.08), glow(0xffb020), 0.12, 1.2, 0.06); return { g: fuse(g), wheel, lamp };
}
// 착륙 유도등: 삼각대 위 탐조등 (켜지면 천천히 돎)
export function beaconLightSkin() {
  const g = new THREE.Group(), dark = std(0x26292b);
  for (let i = 0; i < 3; i++) { const a = i * 2.09, x = Math.cos(a), z = Math.sin(a), l = mesh(g, new THREE.CylinderGeometry(0.02, 0.025, 0.95, 6), dark, x * 0.2, 0.42, z * 0.2); l.quaternion.setFromUnitVectors(V(0, 1, 0), V(-x * 0.38, 0.85, -z * 0.38).normalize()); l.castShadow = true; }
  const wheel = grp(g, 0, 1.1, 0); part(wheel, 'fac/searchArm', 0, 0, 0); part(wheel, 'fac/search');
  const lamp = mesh(wheel, new THREE.CircleGeometry(0.2, 20), glow(0x553311), 0, 0, -0.225, 0, Math.PI, 0); return { g: fuse(g), wheel, lamp };
}
export function junctionSkin() {
  const g = new THREE.Group();
  for (const z of [-0.7, 0.7]) { for (const x of [-3, 0, 3]) part(g, 'fac/pipe', x, 0.8, z, 0, [3.9, 1.54, 3.9]).rotation.z = Math.PI / 2; for (const x of [-3.6, 3.6]) mesh(g, new THREE.BoxGeometry(0.34, 0.5, 0.95), std(0x5c5a54, { metalness: 0, roughness: 0.95 }), x, 0.25, z).castShadow = true; }
  for (const x of [-1.35, 1.35]) { part(g, 'fac/pipe', x, 0.8, 0, 0, [3.0, 0.7, 3.0]).rotation.x = Math.PI / 2; part(g, 'fac/valve', x, 1.55, 0, x < 0 ? Math.PI : 0, 1.9); part(g, 'fac/valveWheel', x - 0.118 * Math.sign(x), 1.55, Math.sign(x) * 0.576, x < 0 ? Math.PI : 0, 1.9); }
  part(g, 'fac/crate', 0, 0, 1.55); part(g, 'fac/radio', 0, 0.58, 1.55, Math.PI);
  const lamp = bead(g, 0xffb020, 0.05, 0.25, 0.8, 1.7); return { g: fuse(g), lamp };
}
export function crateSkin() { const g = new THREE.Group(); part(g, 'street/ammoCrate', 0, 0, 0, 0, [0.6, 0.76, 0.78]); mesh(g, new THREE.BoxGeometry(0.24, 0.05, 0.015), glow(0xff5a2a), 0, 0.26, 0.205); return g; }
export function poiSkin() {
  const g = new THREE.Group(); part(g, 'fac/crate', 0, 0, 0, 0, 1.08); const lid = grp(g, 0, 0.58, 0); part(lid, 'fac/crateLid', 0, -0.58, 0, 0, 1.08);
  const lamp = bead(g, 0x4fc3ff, 0.045, 0.42, 0.68, 0.2); return { g: fuse(g), lid, lamp };
}
// 화물 낙하산: 겉천 + 줄. canopy 를 세로로 접으면 쓰러지는 모습 (천마다 투명도가 달라 재질은 복사)
export function canopySkin(D, H) {
  const g = new THREE.Group(), canopy = grp(g), m = part(canopy, 'fac/canopy', 0, 0, 0, 0, [D / 2, H / 2.45, D / 2]); m.material = m.material.clone(); m.material.side = THREE.DoubleSide; m.receiveShadow = false;
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)), new THREE.LineBasicMaterial({ transparent: true, opacity: 0.8 })); g.add(lines);
  return { g, canopy, lines, R: D / 2, lineLen: H, skin: true };
}
// 박격포 진지 · 감염 둥지에 섞어 쓰는 조각
const BAGS = [C(1), C(0.94, 0.9, 0.82), C(0.85, 0.82, 0.75)];
export const bag = (g, x, y, z, r, i) => part(g, i % 2 ? 'street/bag1' : 'street/bag2', x, y, z, r, [1.1, 0.95, 1], BAGS[i % 3]);
export const ammo = (g, x, z, r) => part(g, 'street/ammoCrate', x, 0, z, r, [0.52, 0.55, 0.62]);
export const rock = (g, x, z, s, r) => part(g, 'fac/rock', x, -0.08, z, r, s, C(0.6, 0.58, 0.55));
// 둥지 몸통: 엉킨 뿌리 덩이를 살색으로 물들여 두 겹
export function mound(g) { part(g, 'fac/roots', 0, -0.1, 0, 0.3, [1.05, 0.95, 1.1], C(0.42, 0.42, 0.5)); part(g, 'fac/roots', 0, -0.05, 0, 0.3 + Math.PI, [1, 0.85, 1.05], C(0.6, 0.62, 0.7)); }
// 살 · 힘줄 · 뼈에 주름진 가죽 요철 (게임에 이미 있는 CC0 질감)
let wrinkT = null;
export function wrinkle(flesh, vein, bone) {
  if (!wrinkT) { const base = new URL('../../assets/tex/brown_leather/', import.meta.url).href; wrinkT = ['nor', 'diff'].map(k => { const t = loadTexture(base + k + '.jpg', { small: !!SKIN.pbr?.maxSize, srgb: k === 'diff', aniso: 4 }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); return t; }); }
  for (const [m, n, r] of [[flesh, 2.2, 0.5], [vein, 1.6, 0.55], [bone, 0.8, 0.7]]) { m.normalMap = wrinkT[0]; m.normalScale.set(n, n); m.roughness = r; }
  flesh.map = wrinkT[1]; flesh.color.setRGB(6.5, 4.2, 4.4);
}
