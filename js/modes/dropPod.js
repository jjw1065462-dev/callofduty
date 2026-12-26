// 투하 포드: 하늘에서 내리꽂혀 땅에 박힘 → 위로 뽁 솟음 → 벽이 바깥으로 넘어가며 열림
//   안쪽 거치대 양면(side 0 = 부른 사람 쪽, 1 = 반대쪽)에 물건이 달려 있음
//     지원 무기 하나 → 한쪽 면에만 · 일회용 두 개 / 무기 + 배낭 → 양면에 하나씩 · 보급 → 면마다 상자 두 개(모두 네 개)
//     포탑 → 네 벽이 다 열리고 가운데에서 포탑이 올라옴 (뚜껑은 튕겨 나감)
//   빛기둥(callBeam): 부른 자리에 도착할 때까지 하늘로 쏘아 올림. 공중 지원 = 붉은색, 나머지(무기 · 보급 · 포탑 · 차량 · 증원) = 푸른색
import * as THREE from 'three';
import { gunMesh } from '../weapons/gunSkins.js';
import { PACKS } from '../weapons/config.js';

export const POD_DELAY = 7, POD_FALL = 2.4, POD_H = 190;   // 부른 뒤 도착까지(초) · 떨어지는 시간 · 나타나는 높이
export const beamColor = (cat) => cat === 'air' ? 0xff3a26 : 0x3aa2ff;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = {}, once = (k, f) => C[k] ||= f();
const std = (k, color, o = {}) => once('m' + k, () => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.45, ...o }));
const lit = (k, map, e, o) => std(k, 0xffffff, { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: e, ...o });   // 포드 안쪽 조명을 받는 면 (그늘에서도 보이게)
const glowM = (color) => once('g' + color, () => new THREE.MeshBasicMaterial({ color, toneMapped: false }));
const boxG = (w, h, d) => once(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const cylG = (a, b, h, s = 10) => once(`c${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
function put(p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = !m.isMeshBasicMaterial; o.receiveShadow = true; p.add(o); return o; }
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

// ── 겉면 그림 (캔버스 한 장씩, 모든 포드가 같이 씀) ──
let sd = 77; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
function tex(k, w, h, draw) {
  return once('t' + k, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
}
function wear(c, W, H, n, dark = 0.25) {   // 긁힘 · 그을음
  for (let i = 0; i < n * 40; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '255,250,240' : '0,0,0'},${R() * 0.06})`; c.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 2); }
  for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(190,190,185,${0.08 + R() * 0.2})`; c.lineWidth = 0.6 + R(); c.beginPath(); const x = R() * W, y = R() * H; c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 30, y + R() * 34); c.stroke(); }
  const g = c.createLinearGradient(0, H, 0, H * 0.35); g.addColorStop(0, `rgba(12,9,7,${dark * 3})`); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
const hazard = (c, x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#c79a22'; c.fillRect(x, y, w, h); c.fillStyle = '#16171a'; for (let i = -h; i < w + h; i += h * 1.5) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + h * 0.75, y + h); c.lineTo(x + i + h * 1.75, y); c.lineTo(x + i + h, y); c.fill(); } c.restore(); };
const doorOut = () => std('doorOut', 0xffffff, { roughness: 0.55, metalness: 0.5, map: tex('doorOut', 256, 432, (c, W, H) => {
  c.fillStyle = '#4b5157'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#3c4147'; c.fillRect(14, 14, W - 28, 150); c.fillRect(14, 178, W - 28, H - 236);
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 3; c.strokeRect(14, 14, W - 28, 150); c.strokeRect(14, 178, W - 28, H - 236);
  hazard(c, 14, H - 46, W - 28, 24);
  c.fillStyle = 'rgba(232,228,216,.9)'; c.font = '900 46px Arial'; c.fillText('TF-09', 32, 70); c.font = '700 17px Arial'; c.fillText('DROP CAPSULE', 34, 98); c.fillText('KEEP CLEAR 3 M', 34, 122);
  c.beginPath(); c.moveTo(W / 2, 232); c.lineTo(W / 2 + 34, 280); c.lineTo(W / 2 + 13, 280); c.lineTo(W / 2 + 13, 330); c.lineTo(W / 2 - 13, 330); c.lineTo(W / 2 - 13, 280); c.lineTo(W / 2 - 34, 280); c.closePath(); c.fillStyle = 'rgba(232,228,216,.55)'; c.fill();
  c.fillStyle = 'rgba(0,0,0,.5)'; for (const [x, y] of [[24, 24], [W - 24, 24], [24, 154], [W - 24, 154], [24, 190], [W - 24, 190], [24, H - 70], [W - 24, H - 70]]) { c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill(); }
  wear(c, W, H, 46);
}) });
const doorIn = () => std('doorIn', 0xffffff, { roughness: 0.75, metalness: 0.35, map: tex('doorIn', 256, 432, (c, W, H) => {
  c.fillStyle = '#23272b'; c.fillRect(0, 0, W, H); for (let y = 16; y < H - 20; y += 34) { c.fillStyle = '#2f353a'; c.fillRect(18, y, W - 36, 22); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(18, y + 20, W - 36, 3); }
  hazard(c, 0, 0, W, 14); wear(c, W, H, 30, 0.1);
}) });
const rackM = () => lit('rack', tex('rack', 256, 448, (c, W, H) => {
  c.fillStyle = '#4a5259'; c.fillRect(0, 0, W, H); c.fillStyle = '#707a82'; c.fillRect(20, 16, W - 40, H - 32);
  c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; for (let y = 40; y < H - 20; y += 44) { c.beginPath(); c.moveTo(26, y); c.lineTo(W - 26, y); c.stroke(); }
  for (let y = 30; y < H - 20; y += 22) for (const x of [36, W - 36]) { c.fillStyle = '#14171a'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(232,228,216,.75)'; c.font = '700 15px Arial'; c.fillText('PULL TO RELEASE', 62, H - 28); wear(c, W, H, 26, 0.08);
  const g = c.createLinearGradient(0, 0, 0, H * 0.5); g.addColorStop(0, 'rgba(205,232,255,.4)'); g.addColorStop(1, 'rgba(205,232,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
}), 0.5, { roughness: 0.6, metalness: 0.3 });
// 보급 상자 앞면: 탄약 · 수류탄 · 주사기 · 방탄 그림
const caseM = () => lit('case', tex('case', 384, 240, (c, W, H) => {
  c.fillStyle = '#57604f'; c.fillRect(0, 0, W, H); c.fillStyle = '#4a5243'; c.fillRect(12, 12, W - 24, H - 24); c.fillStyle = '#2d86d8'; c.fillRect(12, 40, W - 24, 16);
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 4; c.strokeRect(12, 12, W - 24, H - 24); c.fillStyle = 'rgba(238,234,222,.92)'; c.font = '900 24px Arial'; c.fillText('SUPPLY', 26, 92);
  const y = 158;
  for (let i = 0; i < 3; i++) { const x = 34 + i * 17; c.fillRect(x, y - 8, 11, 34); c.beginPath(); c.moveTo(x, y - 11); c.quadraticCurveTo(x + 5.5, y - 32, x + 11, y - 11); c.fill(); }   // 탄
  c.beginPath(); c.ellipse(138, y + 6, 17, 21, 0, 0, 7); c.fill(); c.fillRect(131, y - 26, 14, 12); c.fillRect(143, y - 24, 14, 5);   // 수류탄
  c.fillRect(196, y - 4, 52, 15); c.fillRect(248, y + 1, 22, 4); c.fillRect(184, y - 10, 5, 27); c.fillRect(178, y - 12, 4, 31);   // 주사기
  c.beginPath(); c.moveTo(318, y - 26); c.lineTo(344, y - 17); c.quadraticCurveTo(344, y + 18, 318, y + 30); c.quadraticCurveTo(292, y + 18, 292, y - 17); c.closePath(); c.fill();   // 방탄
  wear(c, W, H, 22, 0.06);
}), 0.4, { roughness: 0.6, metalness: 0.2 });

// 보급 상자 하나 (거치대에 걸린 모양, 앞 = +z)
export function supplyCase() {
  const g = new THREE.Group(), olive = std('olive', 0x4d5545, { roughness: 0.7, metalness: 0.25 }), dark = std('dark', 0x1c1f22);
  const b = put(g, boxG(0.74, 0.46, 0.22), [olive, olive, olive, olive, caseM(), olive], 0, 0, 0.11); b.castShadow = true;
  for (const s of [-1, 1]) { put(g, boxG(0.05, 0.12, 0.05), dark, s * 0.24, 0.2, 0.235); put(g, boxG(0.04, 0.48, 0.24), dark, s * 0.36, 0, 0.11); }
  put(g, boxG(0.26, 0.035, 0.035), dark, 0, 0.255, 0.13); put(g, boxG(0.6, 0.02, 0.012), glowM(0x3aa2ff), 0, -0.19, 0.223);
  return g;
}
// 세워서 건 총 (총구 위 · 옆모습이 바깥으로). 그림을 다 받으면 채워짐
const UPRIGHT = new THREE.Matrix4().makeBasis(V(0, 0, 1), V(-1, 0, 0), V(0, -1, 0));
export function rackGun(key) {
  const g = new THREE.Group(), h = grp(g), dark = std('dark', 0x1c1f22); h.applyMatrix4(UPRIGHT);
  for (const y of [-0.42, 0.38]) { put(g, boxG(0.34, 0.06, 0.05), dark, 0, y, 0.0); for (const s of [-1, 1]) put(g, boxG(0.04, 0.07, 0.16), dark, s * 0.15, y, 0.07); }
  g.userData.ready = gunMesh(key).then((m) => {
    const b = new THREE.Box3().setFromObject(m), c = b.getCenter(V()), L = b.max.z - b.min.z, k = Math.min(1.15, 1.5 / L);
    m.position.copy(c).multiplyScalar(-1); const s = new THREE.Group(); s.add(m); s.scale.setScalar(k); h.add(s); h.position.z = 0.1; m.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }).catch(() => {});
  return g;
}

// 배낭 하나 (거치대에 걸린 모양: 등판이 안쪽, 통이 바깥). worn: 등에 멘 크기로만 (동료 아바타 · 바닥)
export const packCount = (g, n) => g.userData.boxes?.forEach((b, i) => { b.visible = i < n; });
export function packMesh(key, n = null) {
  const g = new THREE.Group();
  g.userData.ready = gunMesh(key).then((m) => {
    const b = new THREE.Box3().setFromObject(m), c = b.getCenter(V()); m.position.copy(c).multiplyScalar(-1); m.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const s = new THREE.Group(); s.add(m); const P = PACKS[key]; s.scale.setScalar(P.h / (b.max.y - b.min.y)); s.rotation.y = P.yaw; g.add(s);
  }).catch((e) => console.warn('배낭 모형', key, e));
  if (key === 'suppack') {   // 바깥 면에 매단 작은 보급 상자: 남은 개수만큼 보임
    const L = g.userData.boxes = [0.135, -0.115].map((y) => { const c = supplyCase(); c.scale.setScalar(0.47); c.position.set(0, y, 0.155); g.add(c); return c; });
    packCount(g, n ?? L.length);
  }
  return g;
}
export function rackPack(key) {
  const g = new THREE.Group(), dark = std('dark', 0x1c1f22), m = packMesh(key); m.position.set(0, 0, 0.21); g.add(m); g.userData.ready = m.userData.ready;
  for (const y of [-0.24, 0.24]) { put(g, boxG(0.5, 0.05, 0.05), dark, 0, y, 0); for (const s of [-1, 1]) put(g, boxG(0.04, 0.06, 0.2), dark, s * 0.23, y, 0.09); }
  put(g, boxG(0.4, 0.02, 0.012), glowM(0x3aa2ff), 0, -0.36, 0.05);
  return g;
}

const back = (t) => { const c = 1.9; t = Math.min(1, t) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };   // 살짝 넘쳤다 돌아옴
const bounce = (t) => { t = Math.min(1, t); return t < 0.62 ? (t / 0.62) ** 2 : 1 - 0.09 * Math.sin((t - 0.62) / 0.38 * Math.PI) * (1 - t) * 2.6; };

export class DropPod {
  // sentry: 가운데에서 올라올 포탑 묶음(THREE.Group) — 있으면 네 벽이 열리고 뚜껑이 날아감
  constructor({ yaw = 0, sentry = null, grow = false } = {}) {   // grow: 접혀 있다가 펼쳐지며 올라옴 (포드보다 큰 거치포)
    this.grow = grow;
    const g = this.g = new THREE.Group(); g.rotation.y = yaw; this.yaw = yaw; this.sentry = sentry; this.t = -1; this.state = 'fall'; this.items = [];
    const steel = std('steel', 0x757b80, { metalness: 0.75, roughness: 0.35 }), dark = std('dark', 0x1c1f22), burnt = std('burnt', 0x171412, { roughness: 0.95, metalness: 0.1 }), hull = std('hull', 0x565d62, { roughness: 0.5, metalness: 0.55 }), led = glowM(0x3aa2ff);
    const B = this.body = grp(g);
    // 앞머리(땅에 박히는 쪽) · 날개
    put(B, cylG(0.74, 0.2, 0.95, 8), burnt, 0, -0.42, 0, 0, Math.PI / 8); put(B, cylG(0.8, 0.76, 0.12, 8), hull, 0, 0.08, 0, 0, Math.PI / 8);
    // 옆 기둥 (포탑이면 바깥으로 넘어감)
    this.posts = [-1, 1].map(s => { const h = grp(B, s * 0.55, 0.14, 0); put(h, boxG(0.11, 1.74, 0.84), hull, 0, 0.87, 0); put(h, boxG(0.03, 1.5, 0.1), dark, s * 0.065, 0.87, 0.2); put(h, boxG(0.03, 1.5, 0.1), dark, s * 0.065, 0.87, -0.2); put(h, boxG(0.012, 1.35, 0.035), led, s * 0.062, 0.87, 0); return h; });
    // 앞뒤 벽: 아래 경첩으로 바깥으로 넘어감
    this.doors = [1, -1].map(s => { const h = grp(B, 0, 0.14, s * 0.43), o = doorOut(), i = doorIn(); put(h, boxG(0.98, 1.7, 0.055), s > 0 ? [hull, hull, hull, hull, o, i] : [hull, hull, hull, hull, i, o], 0, 0.86, 0); for (const x of [-0.34, 0.34]) put(h, cylG(0.04, 0.04, 0.14, 8), steel, x, 0, 0, 0, 0, Math.PI / 2); return h; });
    // 뚜껑: 분사구 · 고리 · 불빛
    const cap = this.cap = grp(B, 0, 1.88, 0);
    put(cap, cylG(0.4, 0.78, 0.34, 8), hull, 0, 0.17, 0, 0, Math.PI / 8); put(cap, cylG(0.8, 0.8, 0.07, 8), dark, 0, 0.0, 0, 0, Math.PI / 8); put(cap, cylG(0.3, 0.36, 0.1, 8), dark, 0, 0.38, 0, 0, Math.PI / 8);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; put(cap, cylG(0.07, 0.1, 0.18, 8), steel, Math.cos(a) * 0.52, 0.27, Math.sin(a) * 0.52); }
    put(cap, once('tor', () => new THREE.TorusGeometry(0.12, 0.025, 6, 14)), steel, 0, 0.5, 0); this.lamp = put(cap, once('lamp', () => new THREE.CylinderGeometry(0.72, 0.755, 0.035, 8, 1, true)), led, 0, 0.062, 0, 0, Math.PI / 8);
    if (sentry) { sentry.position.y = -0.95; sentry.visible = false; B.add(sentry); put(B, cylG(0.5, 0.5, 0.06, 12), dark, 0, 0.16, 0); }
    else { const c = this.core = grp(B, 0, 0.16, 0); put(c, boxG(0.9, 1.68, 0.2), [hull, hull, dark, dark, rackM(), rackM()], 0, 0.85, 0); for (const s of [-1, 1]) { put(c, boxG(0.7, 0.03, 0.05), glowM(0xd8ecff), 0, 1.66, s * 0.14); for (const x of [-0.42, 0.42]) put(c, boxG(0.05, 1.66, 0.08), steel, x, 0.85, s * 0.12); } }
    // 둘레의 파인 흙
    const D = this.dirt = grp(g); D.visible = false;
    put(D, once('crater', () => new THREE.RingGeometry(0.62, 1.55, 26)), once('craterM', () => new THREE.MeshBasicMaterial({ map: tex('crater', 128, 128, (c, W) => { const q = c.createRadialGradient(W / 2, W / 2, W * 0.2, W / 2, W / 2, W * 0.5); q.addColorStop(0, 'rgba(14,11,9,.95)'); q.addColorStop(0.55, 'rgba(20,16,13,.6)'); q.addColorStop(1, 'rgba(20,16,13,0)'); c.fillStyle = q; c.fillRect(0, 0, W, W); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), 0, 0.03, 0, -Math.PI / 2).receiveShadow = false;
    const clod = std('clod', 0x4a4035, { roughness: 1, metalness: 0 }), cg = once('clodG', () => new THREE.DodecahedronGeometry(0.11, 0));
    for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28 + Math.random() * 0.4, r = 0.95 + Math.random() * 0.4, m = put(D, cg, clod, Math.cos(a) * r, 0.02, Math.sin(a) * r, Math.random() * 3, Math.random() * 3, 0); m.scale.setScalar(0.5 + Math.random() * 1.1); m.castShadow = false; }
  }
  // 거치대에 걸기: side 0/1, y = 거치대 바닥에서의 높이. 돌려주는 값은 그 물건의 월드 자리(집는 곳)
  mount(side, y, obj) { const h = grp(this.core, 0, y, side ? -0.1 : 0.1); if (side) h.rotation.y = Math.PI; h.add(obj); return h; }
  itemPos(side, y, out = 0.75) { const s = side ? -1 : 1; return V(Math.sin(this.yaw) * s * out, 0.16 + y, Math.cos(this.yaw) * s * out).add(this.g.position); }
  // 떨어지는 중 (k 0→1)
  fallTo(pos, k) { this.g.position.set(pos.x, pos.y + POD_H * (1 - k), pos.z); this.g.rotation.y = this.yaw + (1 - k) * 2.2; }
  land(pos) { this.g.position.copy(pos); this.g.rotation.y = this.yaw; this.body.position.y = -1.3; this.dirt.visible = true; this.state = 'land'; this.t = 0; this.wait = 0; }
  // 박힘 0.45초 → 솟음 0.4초 → 벽 열림 0.55초. fx: { pop(), open(), done() }
  update(dt, fx, ready = true) {
    if (this.state === 'fall' || this.state === 'open') { if (this.capV) this.flyCap(dt); return; }
    if (this.t < 0.45 && this.t + dt >= 0.45 && !ready && (this.wait += dt) < 4) return;   // 물건 그림을 아직 못 받았으면 잠깐 더 박혀 있음
    const p = this.t; this.t += dt; const t = this.t;
    if (p < 0.45 && t >= 0.45) fx.pop?.();
    if (t > 0.45) this.body.position.y = -1.3 + 1.3 * back((t - 0.45) / 0.4);
    if (p < 0.8 && t >= 0.8) { fx.open?.(); if (this.sentry) { this.capV = V((Math.random() - 0.5) * 2, 9, (Math.random() - 0.5) * 2 + 1.5); this.capT = 0; this.sentry.visible = true; } }
    if (t > 0.8) {
      const k = bounce((t - 0.8) / 0.55), a = 1.64 * k; this.doors[0].rotation.x = a; this.doors[1].rotation.x = -a;
      if (this.sentry) { this.posts[0].rotation.z = a; this.posts[1].rotation.z = -a; this.sentry.position.y = -0.95 + 1.14 * Math.min(1, back((t - 0.95) / 0.6 < 0 ? 0 : (t - 0.95) / 0.6)); if (this.grow) this.sentry.scale.setScalar(0.42 + 0.58 * Math.min(1, Math.max(0, (t - 0.95) / 0.55))); this.flyCap(dt); }
    }
    if (t > (this.sentry ? 1.6 : 1.4)) { this.state = 'open'; fx.done?.(); }
  }
  flyCap(dt) {
    this.capT += dt; this.capV.y -= 16 * dt; this.cap.position.addScaledVector(this.capV, dt); this.cap.rotation.x += dt * 5; this.cap.rotation.z += dt * 3;
    if (this.cap.position.y < -1 || this.capT > 3) { this.capV = null; this.cap.visible = false; }
  }
}

// ── 빛기둥: 얇은 심 + 옅은 빛무리. 땅에서 솟구쳐 하늘까지 → 도착하면 사그라듦. 멀리서도 보이게 거리에 따라 조금 굵어짐 ──
const beamTex = () => tex('beam', 4, 256, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#000'); g.addColorStop(0.35, '#777'); g.addColorStop(0.8, '#fff'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
const BEAM_H = 420;
export function callBeam(color) {
  const g = new THREE.Group(), geo = once('beamG', () => { const q = new THREE.CylinderGeometry(1, 1, BEAM_H, 10, 1, true); q.translate(0, BEAM_H / 2, 0); return q; });
  const m = (c, o) => new THREE.MeshBasicMaterial({ color: c, map: beamTex(), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const core = new THREE.Mesh(geo, m(new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.45), 0.95)), halo = new THREE.Mesh(geo, m(color, 0.34));
  core.frustumCulled = halo.frustumCulled = false; g.add(core, halo);
  let t = 0; const w = V();
  return { g, update(dt, cam, arrive) {
    t += dt; const up = Math.min(1, t / 0.28), out = Math.max(0, Math.min(1, (t - arrive) / 0.4));
    const d = g.getWorldPosition(w).distanceTo(cam.position), k = Math.max(1, Math.min(9, d / 22)), puls = 1 + 0.18 * Math.sin(t * 9);
    core.scale.set(0.035 * k, up, 0.035 * k); halo.scale.set(0.13 * k * puls, up, 0.13 * k * puls);
    core.material.opacity = 0.95 * (1 - out); halo.material.opacity = 0.34 * (1 - out); g.visible = out < 1;
  } };
}
