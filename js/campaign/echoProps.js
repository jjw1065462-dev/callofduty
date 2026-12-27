// 프롤로그 소품: 책상 위 네 가지(젖은 작전도 · 무광 라이터 · 반지가 든 파우치 · 메모지) · 6년 뒤의 낡은 메모 · 협탁의 반지 · 커피
import * as THREE from 'three';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const std = (color, roughness = 0.8, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
const dyn = (g) => { g.traverse(o => { o.userData.dyn = o.userData.noCull = true; if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return g; };
let TX = null; const tex = (n) => { TX ||= new THREE.TextureLoader(); const t = TX.load(`assets/ui/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let mapT = null, memoT = null;

// 종이: 가장자리가 살짝 말린 판 (앞면 = +y, 위쪽 = -z)
function sheet(w, h, mat, curl, n = 26) {
  const g = new THREE.PlaneGeometry(w, h, n, n); g.rotateX(-PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, curl(P.getX(i) / w * 2, P.getZ(i) / h * 2)); g.computeVertexNormals(); return new THREE.Mesh(g, mat);
}
// 메모지. old: 6년 동안 접었다 편 것
export function memo(old = false) {
  memoT ||= tex('echo_memo'); const m = std(old ? 0xbfae8c : 0xffffff, old ? 0.95 : 0.86, 0, { map: memoT, side: THREE.DoubleSide }), fold = (v) => Math.abs(v) < 0.5 ? (0.5 - Math.abs(v)) : 0;
  return dyn(sheet(0.108, 0.135, m, (u, v) => 0.0016 + (old ? 0.0052 * fold(v) + 0.004 * fold(u) + 0.0012 * Math.sin(u * 9 + v * 7) : 0.0042 * Math.abs(v) ** 2.2 + 0.0018 * fold(v)) + 0.003 * Math.max(0, u + v - 1.2)));
}
// 반지: 가는 금빛 고리. stone: 약혼반지 (작은 보석)
export function ring(stone = false) {
  const g = new THREE.Group(), au = std(0xd9b36a, 0.24, 1, { envMapIntensity: 1.6 }), r = new THREE.Mesh(new THREE.TorusGeometry(0.0092, 0.00115, 12, 44), au); r.scale.z = 1.5; r.rotation.x = PI / 2; r.position.y = 0.0017; g.add(r);
  if (stone) { r.rotation.x = 0; r.position.y = 0.0104; const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.0027, 1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transmission: 0, clearcoat: 1, envMapIntensity: 3, emissive: 0x9fb4c8, emissiveIntensity: 0.25, flatShading: true })); s.position.y = 0.0212; g.add(s); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0021, 0.0012, 0.0022, 8), au); c.position.y = 0.0192; g.add(c); }
  return dyn(g);
}
// 무광 라이터 (뚜껑 달린 네모난 것)
function lighter() {
  const g = new THREE.Group(), m = std(0x3b3e40, 0.62, 0.75), e = std(0x6d6f6e, 0.45, 0.85), S = (w, h) => { const s = new THREE.Shape(), r = 0.004; s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
  const slab = (h, z) => { const q = new THREE.Mesh(new THREE.ExtrudeGeometry(S(0.0375, h), { depth: 0.0095, bevelEnabled: true, bevelSize: 0.0016, bevelThickness: 0.0016, bevelSegments: 3 }), m); q.rotation.x = -PI / 2; q.position.set(0, 0.0018, z); g.add(q); }; slab(0.0345, 0.0102); slab(0.0185, -0.0186);
  const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.0017, 0.0017, 0.008, 10), e); hg.rotation.x = PI / 2; hg.position.set(-0.0208, 0.0066, -0.0085); g.add(hg);
  for (const [x, z, l, r] of [[0.006, 0.014, 0.018, 0.5], [-0.009, 0.006, 0.011, -0.8], [0.01, -0.02, 0.008, 1.1]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(l, 0.0002, 0.0005), e); s.position.set(x, 0.0131, z); s.rotation.y = r; g.add(s); }
  return dyn(g);
}
// 덮개가 달린 작은 천 파우치. 입이 살짝 벌어져 안의 반지가 보임. userData.ring
export function pouch(lib) {
  const g = new THREE.Group(), n = lib.get('denim_fabric', { repeat: [2.2, 2.2] }), cl = std(0x4c5138, 0.95, 0, { normalMap: n.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide }), dk = std(0x23261c, 0.98, 0, { side: THREE.DoubleSide }), th = std(0x8a8a66, 0.9);
  const body = new THREE.SphereGeometry(1, 40, 22), P = body.attributes.position; for (let i = 0; i < P.count; i++) { const s = (v, e) => Math.sign(v) * Math.abs(v) ** e, x = s(P.getX(i), 0.42) * 0.052, y = P.getY(i), z = s(P.getZ(i), 0.42) * 0.064, k = 1 - 0.35 * Math.max(0, -z / 0.064); P.setXYZ(i, x, Math.max(0, (s(y, 0.8) * 0.5 + 0.5) * 0.024 * k + 0.0016 * Math.sin(x * 190 + z * 90) * Math.max(0, y)), z); } body.computeVertexNormals(); g.add(new THREE.Mesh(body, cl));
  // 벌어진 입 (어두운 안쪽) + 젖혀진 덮개
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(1, 30), dk); mouth.scale.set(0.034, 0.0165, 1); mouth.rotation.x = -PI / 2; mouth.position.set(0, 0.0226, -0.03); g.add(mouth); const lip = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 8, 40), cl); lip.scale.set(0.0345, 0.017, 0.03); lip.rotation.x = -PI / 2; lip.position.set(0, 0.0228, -0.03); g.add(lip);
  const f = sheet(0.09, 0.062, cl, (u, v) => { const k = (1 - v) / 2; return 0.0188 - 0.0165 * k ** 1.5 + 0.0016 * Math.sin(u * 5 + k * 6) * k - 0.003 * u ** 4; }); f.position.set(0, 0, -0.0755); g.add(f); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.003, 16), std(0x2c2d28, 0.4, 0.7)); b.position.set(0, 0.0235, 0.022); g.add(b);
  for (const x of [-0.041, 0.041]) for (let i = 0; i < 13; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.0008, 0.0007, 0.004), th); s.position.set(x, 0.0205, -0.012 + i * 0.0056); g.add(s); }
  const r = ring(); r.position.set(0.004, 0.0232, -0.0285); r.rotation.set(-0.35, 0.3, 0.2); g.add(r); g.userData.ring = r; return dyn(g);
}
// 책상 한 벌: 윗면이 y 0, 앉은 사람은 +z 쪽. { g, map, light, pouch, memo }
export function deskSet(lib) {
  const g = new THREE.Group(); mapT ||= tex('echo_map'); let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const map = sheet(0.66, 0.451, std(0xc9c4b2, 0.4, 0, { map: mapT, side: THREE.DoubleSide }), (u, v) => 0.0012 + 0.0016 * Math.abs(Math.sin(u * PI)) + 0.0014 * Math.abs(Math.sin(v * PI / 2 * 2)) + 0.03 * Math.max(0, u - 0.82) ** 1.6 * Math.max(0, v + 0.2) + 0.022 * Math.max(0, -u - 0.86) ** 1.5, 44); map.position.set(-0.1, 0, -0.02); map.rotation.y = 0.05; g.add(map);
  // 물방울: 지도와 책상에 맺힌 비
  const dg = new THREE.SphereGeometry(1, 14, 8, 0, PI * 2, 0, PI / 2), wm = new THREE.MeshPhysicalMaterial({ color: 0x8f8a78, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.38, envMapIntensity: 2.4, clearcoat: 1 }), N = 90, D = new THREE.InstancedMesh(dg, wm, N), M = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const r = 0.0012 + R() * R() * 0.0048; M.compose(V(-0.42 + R() * 0.72, 0.0024, -0.22 + R() * 0.42), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), R() * 6), V(r * (0.8 + R() * 0.7), r * 0.42, r)); D.setMatrixAt(i, M); } g.add(D);
  const li = lighter(); li.position.set(0.135, 0.003, 0.085); li.rotation.y = -0.5; g.add(li); const po = pouch(lib); po.position.set(0.375, 0.001, -0.035); po.rotation.y = -0.22; g.add(po); const me = memo(); me.position.set(0.47, 0.001, 0.12); me.rotation.y = -0.1; me.position.set(0.255, 0.004, 0.125); me.rotation.y = 0.1; li.position.set(0.06, 0.003, 0.13); g.add(me);
  // 연필
  const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.15, 6), std(0xa8742c, 0.6)); pc.rotation.set(0, 0.4, PI / 2); pc.position.set(-0.24, 0.0065, 0.12); g.add(pc); const tp = new THREE.Mesh(new THREE.ConeGeometry(0.0036, 0.014, 6), std(0xcdb48a, 0.8)); tp.rotation.set(0, 0.4, PI / 2); tp.position.set(-0.24 - 0.0755, 0.0065, 0.12 + 0.032); g.add(tp);
  dyn(g); D.castShadow = false; return { g, map, light: li, pouch: po, memo: me };
}
// 6년 뒤의 메모: 접었다 편 자국 · 바랜 색
export const foldedMemo = () => memo(true);
// 병실의 진단서: 클립보드에 끼운 종이 (앞면 +y, 위쪽 -z)
export function chart() {
  const g = new THREE.Group(), c = document.createElement('canvas'), W = c.width = 512, H = c.height = 700, x = c.getContext('2d'); x.fillStyle = '#eceae2'; x.fillRect(0, 0, W, H); x.fillStyle = '#23303a'; x.font = '700 25px Arial'; x.fillText('ARMY EVACUATION HOSPITAL', 34, 52); x.font = '16px Arial'; x.fillText('NEUROSURGERY  -  CLINICAL SUMMARY', 34, 78); x.fillRect(34, 92, W - 68, 2);
  const row = (y, a, b, f = '19px Arial') => { x.font = '700 14px Arial'; x.fillStyle = '#5a666e'; x.fillText(a, 34, y); x.font = f; x.fillStyle = '#1c2328'; x.fillText(b, 34, y + 25); }; row(122, 'PATIENT', 'SGT HAYES'); row(182, 'UNIT', '2ND PLT, SIGNAL'); x.fillRect(34, 226, W - 68, 1);
  row(256, 'DIAGNOSIS', 'Spinal cord injury, thoracic.', '700 23px Arial'); x.font = '700 23px Arial'; x.fillText('COMPLETE. Lower limb paralysis.', 34, 310); x.fillText('Penetrating trauma, abdomen and', 34, 346); x.fillText('pelvis. Permanent organ loss.', 34, 373); row(408, 'PROGNOSIS', 'Recovery not expected.', '700 23px Arial'); x.fillStyle = '#a4aaa8'; for (let i = 0; i < 5; i++) x.fillRect(34, 468 + i * 28, (W - 68) * [1, 0.94, 0.98, 0.9, 0.5][i], 3);
  x.strokeStyle = '#2a3a78'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(300, 640); x.bezierCurveTo(330, 590, 340, 670, 368, 632); x.bezierCurveTo(384, 610, 392, 664, 420, 630); x.lineTo(470, 636); x.stroke(); x.fillStyle = '#5a666e'; x.fillRect(290, 656, 190, 1.5); x.font = '13px Arial'; x.fillText('ATTENDING PHYSICIAN', 290, 674);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const bd = new THREE.Mesh(new THREE.BoxGeometry(0.228, 0.004, 0.315), std(0x6b4a2e, 0.7)); bd.position.y = 0.002; g.add(bd); const pp = sheet(0.205, 0.28, std(0xffffff, 0.9, 0, { map: t, side: THREE.DoubleSide }), (u, v) => 0.0048 + 0.004 * Math.max(0, v - 0.6) * (0.5 + 0.5 * u), 12); pp.position.z = 0.008; g.add(pp);
  const cl = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.008, 0.022), std(0xb9bcbc, 0.3, 0.9)); cl.position.set(0, 0.008, -0.143); g.add(cl); return dyn(g);
}
// 접이식 책상 등
export function deskLamp() {
  const g = new THREE.Group(), m = std(0x2c2f2a, 0.5, 0.5), c = (r, h, x, y, z, rx = 0, rz = 0, r2 = r) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 16), m); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); g.add(q); return q; }; c(0.062, 0.018, 0, 0.009, 0); c(0.0055, 0.3, 0.035, 0.16, 0, 0, -0.24); c(0.0055, 0.26, -0.02, 0.36, 0, 0, 1.0); const h = c(0.062, 0.075, -0.15, 0.415, 0, 0, -0.42, 0.024); void h;
  const b = new THREE.Mesh(new THREE.CircleGeometry(0.054, 22), std(0xffe2b0, 0.4, 0, { emissive: 0xffcf8c, emissiveIntensity: 4 })); b.rotation.set(PI / 2, 0.42, 0); b.position.set(-0.166, 0.381, 0); g.add(b); return dyn(g);
}
