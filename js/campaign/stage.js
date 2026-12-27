// 컷신 무대: 배우(이야기에만 나오는 사람 · 레이스 자신의 몸) + 소품 (수송차 짐칸 · 성조기 · 훈장 · 전사자 추모 표식 · 행렬 차량)
//   모두 코드로 만든 모양 + 이미 있는 질감. 컷신이 끝나면 hide()
import * as THREE from 'three';
import { Soldiers } from '../enemies/soldier.js';
import { SKIN, apcSkin, lightTankSkin, jeepSkin } from '../assets/vehicleSkins.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const box = (g, m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const cyl = (g, m, x, y, z, r, h, rx = 0, rz = 0, n = 12, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, n), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// 1인칭용 몸: 목 위(머리 · 헬멧 · 헤드셋)를 잘라 냄
function below(geo, mats, y) { const o = geo.clone(), ix = geo.index.array, P = geo.attributes.position, idx = [], G = []; for (const g of geo.groups) { const st = idx.length, lim = mats[g.materialIndex]?.name === 'body' ? y + 0.07 : y; for (let i = g.start; i < g.start + g.count; i += 3) if (Math.max(P.getY(ix[i]), P.getY(ix[i + 1]), P.getY(ix[i + 2])) < lim) idx.push(ix[i], ix[i + 1], ix[i + 2]); G.push([st, idx.length - st, g.materialIndex]); } o.setIndex(idx); o.clearGroups(); for (const g of G) o.addGroup(...g); return o; }
// ───── 배우 ───── 싸움과 상관없는 사람들: 자리 · 방향 · 자세(act.js)를 컷신이 정함
class Idle { constructor() { this.on = true; this.speed = 0; this.run = false; this.crouch = 0; this.faceYaw = null; this.aim = 0; this.back = false; } update() {} reset() {} shotBy() {} }
export class Cast {
  // defs: [{ id, face, h, body: true 면 머리 없는 몸(1인칭) }]
  constructor(story, defs) { this.st = story; this.defs = defs; }
  async load() { await this.st.dress(this.defs); return this; }
  make() {
    if (this.set) return this; const o = this.st.o, far = [o.rect.x0 - 60, -80, o.rect.z1 + 100];
    for (const d of this.defs) {
      if (d.body && d.look?.person && !d.cut) { d.cut = true; const P = d.look.person, no = new THREE.MeshBasicMaterial({ visible: false }); d.look = { ...d.look, person: { ...P, id: (P.id || '') + 'cut', geo: below(P.geo, P.mats, 1.52), mats: P.mats.map(m => /head|helmet|opacity/i.test(m.name) ? no : m) } }; }
      const S = new Soldiers(o.scene, d.tpl || this.st.body(d), [{ p: far, yaw: 0 }], { physics: o.physics, effects: null }); if (this.set) this.set.addMore(S.list); else this.set = S; const s = S.list[0]; s.def = d; s.brain = new Idle(); s.manual = s.keep = true; s.ring.visible = false; s.phase = this.set.list.length * 2.3; if (!d.rifle) { s.rifle.visible = false; s.disarmed = true; }
      s.actor?.clear();
    }
    this.list = this.set.list; this.set.ai = true; this.hide(); return this;
  }
  by(id) { return this.list.find(s => s.def.id === id); }
  put(id, p, yaw) { const s = typeof id === 'string' ? this.by(id) : id; s.root.visible = true; s.root.position.copy(p); s.base.copy(p); (s.lastP ||= V()).copy(p); s.root.rotation.y = yaw; s.brain.faceYaw = yaw; return s; }
  hide() { for (const s of this.list || []) { s.root.visible = false; s.actor?.clear(); } }
  update(dt, eye) { this.set?.update(dt, eye, 1); }
}

// ───── 성조기 ───── 별 50 · 줄 13 (비율 1:1.9)
let _flag = null;
export const flagTex = () => _flag ||= cv(1216, 640, (x, w, h) => {
  const s = h / 13; for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#e9e5dc' : '#9c2233'; x.fillRect(0, i * s, w, s + 1); } const cw = w * 0.4, ch = s * 7; x.fillStyle = '#25305a'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#efece4';
  const star = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * 0.382 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); };
  for (let j = 0; j < 9; j++) for (let i = 0; i < (j % 2 ? 5 : 6); i++) star(cw * ((j % 2 ? 2 : 1) + i * 2) / 12, ch * (j + 1) / 10, s * 0.31);
});
// 깃대 + 바람에 펄럭이는 깃발. tick(t)
export function flagPole(lib, { h = 9, w = 3.4 } = {}) {
  const g = new THREE.Group(), steel = lib.get('metal_plate', { tint: 0xb8bcc0, metal: 0.6, repeat: [0.4, 4] }), gold = new THREE.MeshStandardMaterial({ color: 0xb8923c, metalness: 0.8, roughness: 0.35 }), con = lib.get('concrete_wall_008', { repeat: [0.6, 0.6] });
  cyl(g, con, 0, 0.12, 0, 0.5, 0.36, 0, 0, 20); cyl(g, steel, 0, h / 2, 0, 0.055, h, 0, 0, 14, 0.035); const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), gold); b.position.y = h + 0.05; g.add(b);
  const H = w / 1.9, geo = new THREE.PlaneGeometry(w, H, 30, 14); geo.translate(w / 2, 0, 0); const p0 = geo.attributes.position.array.slice(), m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.82 })); m.position.set(0.04, h - H / 2 - 0.12, 0); m.castShadow = true; g.add(m);
  g.userData.tick = (t) => { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = p0[i * 3], y = p0[i * 3 + 1], u = x / w, a = 0.3 * Math.pow(u, 0.8); P.setXYZ(i, x * 0.93, y - 0.34 * u * u - 0.05 * Math.sin(x * 1.7 - t * 3.1) * u, a * Math.sin(x * 2.3 - t * 4.6 + y * 0.7) + a * 0.42 * Math.sin(x * 4.9 - t * 7.3 - y * 1.6)); } P.needsUpdate = true; geo.computeVertexNormals(); };
  g.userData.tick(0); g.traverse(o => (o.userData.dyn = true)); return g;
}

// ───── 군용 수송차 짐칸 ───── 원점 = 땅, 앞 = -z. 뒤(+z)가 트여 있음. 바닥 높이 TRUCK.y
export const TRUCK = { y: 1.06, w: 2.36, l: 5, seat: 0.45 };
const canvas = (lib, color, glow = 0) => { const n = lib.get('denim_fabric', { repeat: [1.3, 1.3] }), m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, normalMap: n.normalMap, normalScale: new THREE.Vector2(0.8, 0.8), aoMap: null, side: THREE.DoubleSide }); if (glow) { m.emissive = new THREE.Color(color); m.emissiveIntensity = glow; } return m; };
export function truckBed(lib) {
  const g = new THREE.Group(), { y, w, l } = TRUCK, X = w / 2, Z = l / 2, dim = (m, e = 0.8, k = 0.05) => { m = m.clone(); m.envMapIntensity = e; m.emissive = new THREE.Color(1, 1, 1).lerp(m.color, 0.6); m.emissiveMap = m.map; m.emissiveIntensity = k; return m; };   // 천을 뚫고 들어온 옅은 빛
  const wood = dim(lib.get('weathered_planks', { repeat: [1, 2.4], tint: 0x9a8f78 })), slat = dim(lib.get('weathered_planks', { repeat: [0.25, 2.2], tint: 0x7d8060 })), steel = dim(lib.get('steel_paint', { repeat: [0.5, 2], tint: 0x4a5038, metal: 0.2 })), dark = dim(lib.get('steel_paint', { repeat: [0.4, 0.4], tint: 0x2e3026, metal: 0.3 }));
  box(g, wood, 0, y - 0.05, 0, w, 0.1, l); for (const x of [-0.8, 0, 0.8]) box(g, steel, x, y - 0.14, 0, 0.09, 0.1, l);
  // 옆판: 가로 널 네 장 + 세로 받침 · 긴 의자
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) box(g, slat, s * X, y + 0.14 + i * 0.235, 0, 0.035, 0.17, l);
    for (let i = 0; i < 6; i++) box(g, steel, s * (X + 0.035), y + 0.42, -Z + 0.1 + i * (l - 0.2) / 5, 0.04, 1, 0.07);
    for (let i = 0; i < 3; i++) box(g, slat, s * (X - 0.08 - i * 0.135), y + TRUCK.seat - 0.02, 0, 0.12, 0.035, l - 0.1); for (const z of [-2, -0.7, 0.7, 2]) box(g, steel, s * (X - 0.22), y + 0.21, z, 0.05, 0.42, 0.05);
  }
  // 뼈대와 덮개 (천은 뼈대 사이에서 살짝 처짐)
  const y1 = y + 1.02, R = 0.86, arch = (u) => { const a = PI * u, c = Math.cos(a), s = Math.sin(a); return [-X * Math.sign(c) * Math.pow(Math.abs(c), 0.55), y1 + R * Math.pow(s, 0.6)]; }, bows = 5;
  const cg = new THREE.PlaneGeometry(1, 1, 28, 40), P = cg.attributes.position, uv = cg.attributes.uv; for (let i = 0; i < P.count; i++) { const u = uv.getX(i), v = uv.getY(i), [x, h] = arch(u), sag = 0.045 * Math.pow(Math.sin(v * (bows - 1) * PI), 2) * Math.sin(u * PI) + 0.008 * Math.sin(u * 37 + v * 23); P.setXYZ(i, x * (1 + 0.012), h - sag + 0.03, (0.5 - v) * (l + 0.1)); uv.setXY(i, u * 3.2, v * 5); } cg.computeVertexNormals();
  const cloth = canvas(lib, 0x5d6246, 0.2); const top = new THREE.Mesh(cg, cloth); top.castShadow = top.receiveShadow = true; g.add(top);
  for (let i = 0; i < bows; i++) { const z = -Z + 0.05 + i * (l - 0.1) / (bows - 1), pts = Array.from({ length: 21 }, (_, k) => { const [x, h] = arch(k / 20); return V(x * 0.985, h, z); }); pts.unshift(V(-X, y + 0.1, z)); pts.push(V(X, y + 0.1, z)); const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 44, 0.018, 7), steel); t.castShadow = true; g.add(t); }
  // 앞막이 (운전석 쪽): 천 + 작은 창
  { const S = new THREE.Shape(), n = 24; S.moveTo(-X, y); for (let k = 0; k <= n; k++) S.lineTo(...arch(k / n)); S.lineTo(X, y); const H = new THREE.Path(); H.moveTo(-0.34, y + 1.02); H.lineTo(0.34, y + 1.02); H.lineTo(0.34, y + 1.36); H.lineTo(-0.34, y + 1.36); H.lineTo(-0.34, y + 1.02); S.holes.push(H); const q = new THREE.Mesh(new THREE.ShapeGeometry(S), cloth); q.position.z = -Z - 0.02; q.castShadow = q.receiveShadow = true; g.add(q);
    for (const [x, h, a, b] of [[0, 1.02, 0.74, 0.04], [0, 1.36, 0.74, 0.04], [-0.35, 1.19, 0.04, 0.36], [0.35, 1.19, 0.04, 0.36]]) box(g, steel, x, y + h, -Z, a, b, 0.04); }
  // 운전석: 뒤창으로 보이는 지붕 · 앞유리 틀 + 운전병 머리 뒤쪽
  box(g, dark, 0, y + 0.45, -Z - 0.95, w - 0.1, 0.9, 1.6); box(g, dark, 0, y + 1.62, -Z - 0.95, w - 0.1, 0.06, 1.7); for (const s of [-1, 1]) box(g, dark, s * (X - 0.08), y + 1.25, -Z - 1.72, 0.08, 0.75, 0.08); box(g, dark, 0, y + 0.5, -Z - 2.4, w - 0.3, 0.7, 1.4);
  // 뒷문 + 말아 올린 덮개 + 사슬 · 등
  for (let i = 0; i < 2; i++) box(g, slat, 0, y + 0.14 + i * 0.235, Z + 0.01, w, 0.19, 0.04); box(g, steel, 0, y + 0.02, Z + 0.02, w + 0.08, 0.06, 0.06); for (const x of [-0.95, 0, 0.95]) box(g, steel, x, y + 0.26, Z + 0.035, 0.06, 0.5, 0.03);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, w * 0.66, 12), cloth); roll.rotation.z = PI / 2; roll.position.set(0, y1 + R - 0.03, Z + 0.03); g.add(roll);
  for (const s of [-1, 1]) for (const z of [-1.7, 1.1, 1.75]) { if (z === -1.7 && false) continue; const W = new THREE.Group(); W.position.set(s * 0.98, 0.5, z); g.add(W); if (SKIN.part) SKIN.part(W, 'mil/jeepWheel', 0, 0, 0, s < 0 ? PI : 0, [1.3, 1.16, 1.16], new THREE.Color(0.8, 0.8, 0.8)); (g.userData.wheels ||= []).push(W); }
  // 짐: 탄약 상자 · 배낭 (바닥 앞쪽)
  g.userData.dyn = true; g.traverse(o => (o.userData.dyn = o.userData.noCull = true)); return g;
}

// ───── 훈장 ───── kind: 0 별 · 1 십자 · 2 하트 모양 메달
const RIB = [['#7a1f2b', '#e8e4da', '#25305a'], ['#25305a', '#e8e4da', '#25305a'], ['#4a2458', '#e8e4da', '#4a2458']];
export function medal(kind = 0) {
  const g = new THREE.Group(), [a, b, c] = RIB[kind], t = cv(64, 96, (x) => { x.fillStyle = a; x.fillRect(0, 0, 64, 96); x.fillStyle = b; x.fillRect(12, 0, 40, 96); x.fillStyle = c; x.fillRect(22, 0, 20, 96); x.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 96; i += 3) x.fillRect(0, i, 64, 1); });
  const metal = new THREE.MeshStandardMaterial({ color: kind === 1 ? 0xb8bcc2 : 0xc79a3e, metalness: 0.92, roughness: 0.3 }); const r = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.046, 0.003), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); r.position.y = 0.036; g.add(r); box(g, metal, 0, 0.061, 0, 0.038, 0.005, 0.005);
  const S = new THREE.Shape(); if (kind === 0) for (let i = 0; i < 10; i++) { const an = PI / 2 + i * PI / 5, q = i % 2 ? 0.0095 : 0.022; S[i ? 'lineTo' : 'moveTo'](Math.cos(an) * q, Math.sin(an) * q); } else if (kind === 1) for (let i = 0; i < 4; i++) for (const [d, q] of [[-0.35, 0.022], [0.35, 0.022], [PI / 4, 0.0075]]) { const an = i * PI / 2 + d; S[S.curves.length || S.currentPoint.x || S.currentPoint.y ? 'lineTo' : 'moveTo'](Math.cos(an) * q, Math.sin(an) * q); } else { S.moveTo(0, -0.022); S.bezierCurveTo(-0.032, 0.002, -0.018, 0.026, 0, 0.012); S.bezierCurveTo(0.018, 0.026, 0.032, 0.002, 0, -0.022); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: 0.003, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, steps: 1 }), metal); m.position.set(0, -0.012, -0.0015); g.add(m); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 16), metal); d.rotation.x = PI / 2; d.position.set(0, -0.012, 0.002); g.add(d);
  g.traverse(o => { o.castShadow = false; o.userData.dyn = o.userData.noCull = true; }); return g;
}
// 훈장함: 뚜껑 열린 상자 + 남색 천 + 훈장 셋 (앞 = +z 쪽에서 보이게 살짝 기울임)
// 전출 명령서 (글자는 알아볼 수 없는 작은 줄 + 큰 제목)
export function orderPaper() {
  const t = cv(440, 620, (x, w, h) => { x.fillStyle = '#d9d0ba'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a2c2e'; x.textAlign = 'center'; x.font = '700 30px system-ui, sans-serif'; x.fillText('전 출 명 령 서', w / 2, 92); x.font = '600 17px system-ui, sans-serif'; x.fillText('특수작전사령부', w / 2, 124); x.fillRect(50, 146, w - 100, 2); x.textAlign = 'left'; x.font = '600 18px system-ui, sans-serif'; x.fillText('성명  레이스', 60, 188); x.fillText('계급  대위', 60, 218); x.fillStyle = 'rgba(42,44,46,.55)'; for (let i = 0; i < 14; i++) x.fillRect(60, 250 + i * 19, (w - 120) * (i % 5 === 4 ? 0.5 : 0.9 + 0.1 * Math.sin(i * 7)), 5); x.fillStyle = '#2a2c2e'; x.fillRect(250, 560, 130, 1.5); x.strokeStyle = 'rgba(28,38,88,.8)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(256, 552); for (let i = 1; i < 16; i++) x.lineTo(256 + i * 7, 548 + Math.sin(i * 2.3) * 10); x.stroke(); x.strokeStyle = 'rgba(140,36,40,.7)'; x.lineWidth = 4; x.beginPath(); x.arc(110, 545, 34, 0, 7); x.stroke(); x.beginPath(); x.arc(110, 545, 24, 0, 7); x.stroke(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297, 6, 8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, side: THREE.DoubleSide })), P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, 0.012 * Math.sin((P.getX(i) / 0.21 + 0.5) * PI)); m.geometry.computeVertexNormals(); m.userData.dyn = m.userData.noCull = true; return m;
}
export function medalCase() {
  const g = new THREE.Group(), leather = new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.55 }), velvet = new THREE.MeshStandardMaterial({ color: 0x1a2140, roughness: 0.95 }), T = new THREE.Group(); box(g, leather, 0, 0, 0, 0.3, 0.035, 0.2); box(g, velvet, 0, 0.017, 0, 0.276, 0.006, 0.176); const lid = box(g, leather, 0, 0.1, -0.115, 0.3, 0.2, 0.02, -0.22); void lid; box(g, velvet, 0, 0.1, -0.103, 0.276, 0.176, 0.006, -0.22);
  for (const k of [0, 1, 2]) { const m = medal(k); m.position.set((k - 1) * 0.085, 0.024, 0.012); m.rotation.x = -PI / 2; T.add(m); } g.add(T); g.userData.medals = T.children; g.traverse(o => { o.userData.dyn = o.userData.noCull = true; }); return g;
}

// 야전용 쇠컵 (커피가 든)
export function mug() {
  const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: 0.85, roughness: 0.38, side: THREE.DoubleSide }), R = 0.041, H = 0.088, put = (geo, m, y = 0) => { const q = new THREE.Mesh(geo, m); q.position.y = y; g.add(q); return q; };
  put(new THREE.LatheGeometry([[0, 0], [R * 0.9, 0], [R * 0.96, 0.004], [R, H - 0.003], [R + 0.002, H], [R - 0.002, H], [R - 0.003, H - 0.004], [R * 0.93, 0.01]].map(([x, y]) => new THREE.Vector2(x, y)), 26), st); const c = put(new THREE.CircleGeometry(R - 0.003, 24), new THREE.MeshStandardMaterial({ color: 0x1c0f08, roughness: 0.12 }), H - 0.017); c.rotation.x = -PI / 2;
  const h = put(new THREE.TorusGeometry(0.024, 0.0036, 8, 18, PI), st, H * 0.52); h.position.x = R - 0.002; h.rotation.z = -PI / 2; g.traverse(o => { o.userData.dyn = o.userData.noCull = true; if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}

// 유선 격발기: 손바닥만 한 몸통 · 누르는 손잡이 · 전선
export function clacker() {
  const g = new THREE.Group(), ol = new THREE.MeshStandardMaterial({ color: 0x3d4230, roughness: 0.6 }), st = new THREE.MeshStandardMaterial({ color: 0x5d615f, metalness: 0.75, roughness: 0.4 }), wr = new THREE.MeshStandardMaterial({ color: 0x15140f, roughness: 0.7 }); box(g, ol, 0, 0.014, 0, 0.042, 0.03, 0.092); box(g, ol, 0, 0.017, 0.05, 0.03, 0.022, 0.012); box(g, st, 0, 0.041, -0.012, 0.03, 0.006, 0.086, 0.2); box(g, st, 0, 0.03, 0.034, 0.034, 0.012, 0.012);
  const c = new THREE.CatmullRomCurve3([[0, 0.015, 0.055], [0.01, 0.0, 0.1], [0.04, -0.07, 0.15], [0.06, -0.2, 0.17], [0.09, -0.36, 0.2]].map(p => new THREE.Vector3(...p))), w = new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.0026, 6), wr); g.add(w); g.traverse(o => { o.userData.dyn = o.userData.noCull = true; }); return g;
}

// 탄약 나무 상자 (높이 0.4)
export function crate(lib) {
  const g = new THREE.Group(), wd = lib.get('weathered_planks', { repeat: [0.6, 0.5], tint: 0x6f7350 }), st = lib.get('weathered_planks', { repeat: [0.2, 0.8], tint: 0x5a5d40 }), ir = new THREE.MeshStandardMaterial({ color: 0x2b2d2c, metalness: 0.6, roughness: 0.55 }); box(g, wd, 0, 0.2, 0, 0.36, 0.36, 0.62); box(g, wd, 0, 0.392, 0, 0.39, 0.02, 0.66);
  for (const z of [-0.24, 0.24]) { box(g, st, 0.188, 0.2, z, 0.018, 0.36, 0.07); box(g, st, -0.188, 0.2, z, 0.018, 0.36, 0.07); box(g, st, 0, 0.012, z, 0.4, 0.024, 0.07); } for (const s of [-1, 1]) { box(g, st, 0, 0.27, s * 0.318, 0.3, 0.045, 0.02); box(g, ir, s * 0.2, 0.36, 0, 0.012, 0.06, 0.05); }
  g.traverse(o => { o.userData.dyn = o.userData.noCull = true; }); return g;
}

// ───── 전사자 추모 표식 ───── 거꾸로 세운 소총 + 헬멧 + 군화 + 인식표. src: 그 대원의 병사(Soldier)
function cut(geo, ok, off) {   // 그물에서 조건에 맞는 면만 (T포즈 자리 그대로)
  const ix = geo.index.array, P = geo.attributes.position, to = new Map(), idx = [], grp = []; for (const g of geo.groups.length ? geo.groups : [{ start: 0, count: ix.length, materialIndex: 0 }]) { const st = idx.length; for (let i = g.start; i < g.start + g.count; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (!t.every(v => ok(g.materialIndex, P.getX(v), P.getY(v), P.getZ(v)))) continue; for (const v of t) { if (!to.has(v)) to.set(v, to.size); idx.push(to.get(v)); } } if (idx.length > st) grp.push([st, idx.length - st, g.materialIndex]); }
  const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const a = geo.attributes[k]; if (!a) continue; const n = a.itemSize, r = new Float32Array(to.size * n); for (const [v, i] of to) for (let c = 0; c < n; c++) r[i * n + c] = [a.getX, a.getY, a.getZ, a.getW][c].call(a, v); o.setAttribute(k, new THREE.BufferAttribute(r, n)); } o.setIndex(idx); for (const g of grp) o.addGroup(...g);
  o.computeBoundingBox(); const b = o.boundingBox; o.translate(-(b.min.x + b.max.x) / 2, off === 'top' ? -b.max.y : -b.min.y, -(b.min.z + b.max.z) / 2); o.computeBoundingSphere(); return o;
}
// 헬멧만 (그 대원의 것)
function helmetOf(s) { const fit = s.look?.person?.full || s.look?.person; if (!fit) return null; const hi = fit.mats.map((m, i) => /helmet/i.test(m.name) ? i : -1), geo = cut(fit.geo, (m, x, y) => hi.includes(m) && y > 1.62); return geo.index.count ? new THREE.Mesh(geo, fit.mats.map(m => { const c = m.clone(); c.side = THREE.DoubleSide; return c; })) : null; }
// 판초로 덮은 전사자 (머리 = -z, 발 = +z). 가슴 위에 헬멧
export function covered(s, lib) {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(1.02, 2.16, 30, 60); geo.rotateX(-PI / 2); const P = geo.attributes.position, bump = (x, z, cx, cz, rx, rz, h) => { const d = Math.pow(Math.abs((x - cx) / rx), 2.4) + Math.pow(Math.abs((z - cz) / rz), 2.4); return h * Math.pow(Math.max(0, 1 - d * 0.42), 1.4); };
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), h = Math.max(bump(x, z, 0, -0.82, 0.13, 0.15, 0.25), bump(x, z, 0, -0.38, 0.27, 0.34, 0.27), bump(x, z, 0, 0.02, 0.22, 0.25, 0.22), bump(x, z, -0.11, 0.45, 0.12, 0.44, 0.17), bump(x, z, 0.13, 0.45, 0.12, 0.44, 0.17), bump(x, z, -0.12, 0.93, 0.09, 0.11, 0.25), bump(x, z, 0.15, 0.92, 0.09, 0.11, 0.24)), e = Math.max(Math.abs(x) / 0.51, Math.abs(z) / 1.08), w = (0.008 * Math.sin(x * 31 + z * 9) + 0.007 * Math.sin(z * 23 - x * 13) + 0.005 * Math.sin(x * 57 + z * 41)) * (0.5 + h * 3); P.setXYZ(i, x * (1 - h * 0.35) + 0.012 * Math.sin(z * 8), Math.max(0.012, h + w) * (e > 0.96 ? 0.35 : 1), z + 0.014 * Math.sin(x * 9 + z * 3)); }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, canvas(lib, 0x3f4632)); m.receiveShadow = m.castShadow = true; g.add(m); const h = helmetOf(s); if (h) { h.position.set(0.02, 0.24, -0.3); h.rotation.set(-0.12, 0.5, 0.06); h.castShadow = true; g.add(h); }
  g.traverse(o => { o.userData.dyn = o.userData.noCull = true; }); return g;
}
export function memorial(s, name) {
  const g = new THREE.Group(), fit = s.look?.person?.full || s.look?.person, R = s.tpl.rifle.clone(); R.visible = true; R.traverse(o => (o.visible = true)); const B = new THREE.Box3(); R.position.set(0, 0, 0); R.rotation.set(0, 0, 0); R.updateMatrixWorld(true); B.setFromObject(R);
  const H = new THREE.Group(); R.rotation.x = -PI / 2; R.position.set(0, -B.min.z - 0.02, 0.02); H.add(R); g.add(H);   // 총구(-z)가 아래로
  const top = B.max.z - B.min.z - 0.03;
  if (fit) {
    const hi = fit.mats.map((m, i) => /helmet|equip/i.test(m.name) ? i : -1), geo = cut(fit.geo, (m, x, y) => hi.includes(m) && y > 1.62), hm = new THREE.Mesh(geo, fit.mats); if (geo.index.count) { hm.position.y = top - 0.12; hm.castShadow = true; hm.rotation.x = 0.06; g.add(hm); }
    const bi = fit.mats.findIndex(m => m.name === 'body'), dm = fit.mats.map(m => { const c = m.clone(); c.side = THREE.DoubleSide; return c; }), bt = cut(fit.geo, (m, x, y) => m === bi && y < 0.24), boots = new THREE.Mesh(bt, dm); boots.position.set(0, 0, -0.16); boots.scale.set(0.95, 1, 1); boots.castShadow = true; g.add(boots);
  }
  const chain = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.9, roughness: 0.35 }), tag = cv(96, 56, (x) => { x.fillStyle = '#b4b8bc'; x.fillRect(0, 0, 96, 56); x.fillStyle = '#4a4e52'; x.font = '700 17px system-ui, sans-serif'; x.fillText(name, 10, 24); x.fillRect(10, 32, 60, 3); x.fillRect(10, 40, 44, 3); }), tm = new THREE.MeshStandardMaterial({ map: tag, metalness: 0.7, roughness: 0.4 });
  for (const [x, r] of [[-0.012, 0.12], [0.014, -0.16]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.028, 0.002), tm); m.position.set(x + 0.045, top - 0.3, -0.055); m.rotation.set(0, PI, PI / 2 + r); g.add(m); } for (const s of [0, 0.02]) box(g, chain, 0.045 + s * 0.5, top - 0.2, -0.05, 0.003, 0.16, 0.003, 0, 0, s * 4);
  g.traverse(o => { o.userData.dyn = o.userData.noCull = true; if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}

// ───── 행렬 차량 ───── 앞 = +z 로 만든 모델을 앞 = -z 로 돌려 둠. drive(거리)로 바퀴를 굴림
export function convoyCar(kind, glow = () => new THREE.Object3D()) {
  if (!SKIN.ready) return null; const g = new THREE.Group(), m = kind === 'tank' ? lightTankSkin({ glow }) : kind === 'jeep' ? jeepSkin('lav', { glow, hmgMount: () => null }) : apcSkin(); m.g.rotation.y = PI; g.add(m.g);
  const spin = (m.wheels || []).map(w => [w.spin || w, w.r || m.wr || 0.45]); g.userData.drive = (d) => { for (const [w, r] of spin) w.rotation.x = d / r; }; g.userData.m = m; g.traverse(o => { o.userData.dyn = o.userData.noCull = true; }); return g;
}
export { V, box, cyl };
