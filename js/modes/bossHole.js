// 보스가 뚫고 나오는 자리: 땅이 방사형으로 갈라지고 흙더미가 솟음 → 나오는 순간 흙덩이가 튀어 둘레에 쌓임
//   모습만 있고 부딪힘은 없음 (기기마다 모양이 조금 달라도 됨). 한 판이 끝날 때까지 남아 있음
import * as THREE from 'three';
import { LITE } from '../settings.js';

const R = 13, SEG = LITE ? 30 : 46, RINGS = LITE ? 13 : 20, rnd = (a, b) => a + Math.random() * (b - a);
//                 흙          먼지
const SOIL = { desert: [0x8c6c48, 0xc9b088], snow: [0x4b4038, 0x8e867c], coast: [0x7d6a4e, 0xb3a587], city: [0x5a4a39, 0xa3988a], swamp: [0x35302a, 0x6f695c], mount: [0x5a5048, 0x9a9184] };
export const soilOf = (id) => SOIL[id] || [0x4c3b2b, 0x96866c];

function drawSoil(col) {
  const N = LITE ? 256 : 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), c = new THREE.Color(col), H = N / 2, rgb = (k, a) => `rgba(${[c.r, c.g, c.b].map(v => Math.round(Math.min(1, Math.pow(v * k, 1 / 2.2)) * 255)).join()},${a})`;
  // 가운데 흙밭: 가장자리가 울퉁불퉁하게 흩어짐
  for (let i = 0; i < (LITE ? 900 : 2600); i++) { const a = Math.random() * 6.28, r = Math.pow(Math.random(), 0.62) * H * rnd(0.5, 0.74), s = rnd(0.008, 0.045) * N * (r > H * 0.5 ? 0.6 : 1); g.fillStyle = rgb(rnd(0.55, 1.25) * (r < H * 0.26 ? 0.5 : 1), rnd(0.35, 0.9)); g.beginPath(); g.ellipse(H + Math.cos(a) * r, H + Math.sin(a) * r, s, s * rnd(0.5, 1), a, 0, 6.29); g.fill(); }
  // 갈라진 금: 바깥으로 가늘어지며 가지를 침
  const crack = (a, r, w, len) => { let x = H + Math.cos(a) * r, y = H + Math.sin(a) * r, b = a; const n = 9; for (let i = 0; i < n; i++) { const q = b + rnd(-0.5, 0.5), l = len / n, nx = x + Math.cos(q) * l, ny = y + Math.sin(q) * l, W = w * (1 - i / n) + 0.6;
    g.lineCap = 'round'; g.strokeStyle = rgb(1.35, 0.5); g.lineWidth = W * 1.9; g.beginPath(); g.moveTo(x + W * 0.4, y + W * 0.4); g.lineTo(nx + W * 0.4, ny + W * 0.4); g.stroke(); g.strokeStyle = rgb(0.1, 0.95); g.lineWidth = W; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
    x = nx; y = ny; b = a + (b - a) * 0.4 + rnd(-0.2, 0.2); if (w > N * 0.008 && i > 1 && i < 7 && Math.random() < 0.42) crack2(x, y, b + (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 1), W * 0.6, len * rnd(0.2, 0.36)); } };
  const crack2 = (x, y, a, w, len) => { const n = 4; for (let i = 0; i < n; i++) { const q = a + rnd(-0.45, 0.45), nx = x + Math.cos(q) * len / n, ny = y + Math.sin(q) * len / n; g.strokeStyle = rgb(0.12, 0.85); g.lineWidth = Math.max(0.8, w * (1 - i / n)); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; } };
  const m = 13; for (let i = 0; i < m; i++) crack(i / m * 6.28 + rnd(-0.16, 0.16), H * rnd(0.22, 0.34), N * rnd(0.011, 0.021), H * rnd(0.42, 0.62));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class BossHole {
  constructor(scene, ground, x, z, col) {
    this.scene = scene; this.g = 0; this.to = 0; this.bt = -1; this.done = false;
    const n = 1 + RINGS * SEG, P = this.P = new Float32Array(n * 3), uv = new Float32Array(n * 2), B = this.B = new Float32Array(n), Hh = this.Hh = new Float32Array(n), idx = [], w = [1, 2, 3, 5].map(() => Math.random() * 6.28);
    const lump = (a) => 0.62 + 0.22 * Math.sin(a * 2 + w[0]) + 0.2 * Math.sin(a * 3 + w[1]) + 0.18 * Math.sin(a * 7 + w[2]);
    const put = (k, r, a) => { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; P[k * 3] = px; P[k * 3 + 2] = pz; B[k] = ground(px, pz) + 0.05; uv[k * 2] = 0.5 + Math.cos(a) * r / R / 2; uv[k * 2 + 1] = 0.5 - Math.sin(a) * r / R / 2; Hh[k] = r > R * 0.9 ? 0 : 0.98 * Math.exp(-(((r - 5) / 1.5) ** 2)) * Math.max(0.15, lump(a)) + (r < 8 ? rnd(0, 0.16) : 0); };
    put(0, 0, 0); for (let i = 1; i <= RINGS; i++) for (let j = 0; j < SEG; j++) { const k = 1 + (i - 1) * SEG + j, k1 = 1 + (i - 1) * SEG + (j + 1) % SEG; put(k, R * i / RINGS, j / SEG * 6.28318); if (i === 1) idx.push(0, k1, k); else { const q = k - SEG, q1 = k1 - SEG; idx.push(q, q1, k, k, q1, k1); } }
    const G = this.geo = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setIndex(idx); this.shape(0); G.computeBoundingSphere(); G.boundingSphere.radius += 2;
    this.tex = drawSoil(col); this.mat = new THREE.MeshStandardMaterial({ map: this.tex, transparent: true, opacity: 0, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 });
    this.mesh = new THREE.Mesh(G, this.mat); this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; this.mesh.name = 'bossHole'; scene.add(this.mesh);
    // 흙덩이
    const m = LITE ? 26 : 64, cg = this.cg = new THREE.DodecahedronGeometry(0.5, 0), p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const q = 1 + 0.25 * Math.sin(p.getX(i) * 17 + p.getZ(i) * 9) * Math.cos(p.getY(i) * 13); p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * 0.75, p.getZ(i) * q); } cg.computeVertexNormals();
    this.cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }); const C = this.clods = new THREE.InstancedMesh(cg, this.cm, m); C.castShadow = C.receiveShadow = true; C.frustumCulled = false; C.visible = false; const c = new THREE.Color(), base = new THREE.Color(col);
    this.L = Array.from({ length: m }, (_, i) => { const a = Math.random() * 6.28, r = rnd(3.4, 6.6) + (Math.random() < 0.3 ? rnd(1, 7) : 0), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s = rnd(0.3, 1) * (r < 7 ? 1.35 : 0.75), y = ground(px, pz) + 0.98 * Math.exp(-(((r - 5) / 1.5) ** 2)) * Math.max(0.15, lump(a)) + s * 0.12; C.setColorAt(i, c.copy(base).multiplyScalar(rnd(0.7, 1.3))); return { x0: x + Math.cos(a) * rnd(0, 2.5), z0: z + Math.sin(a) * rnd(0, 2.5), y0: ground(x, z) - 0.6, x: px, y, z: pz, s, h: rnd(3, 9), d: rnd(0.75, 1.35), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))), sp: rnd(4, 12) }; });
    scene.add(C);
  }
  shape(g) { const { P, B, Hh } = this; for (let k = 0; k < B.length; k++) P[k * 3 + 1] = B[k] + Hh[k] * g; this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); }
  burst() { this.to = 1; this.bt = 0; this.clods.visible = true; this.fly(0); }
  fly(t) {
    const M = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0.6, 0.3, 0.74); let end = true;
    this.L.forEach((c, i) => { const k = Math.min(1, t / c.d); if (k < 1) end = false; p.set(c.x0 + (c.x - c.x0) * k, c.y0 + (c.y - c.y0) * k + c.h * 4 * k * (1 - k), c.z0 + (c.z - c.z0) * k); q.setFromAxisAngle(ax, (1 - k) * c.sp).multiply(c.q); this.clods.setMatrixAt(i, M.compose(p, q, s.setScalar(c.s))); });
    this.clods.instanceMatrix.needsUpdate = true; return end;
  }
  update(dt) {
    if (this.done) return;
    if (Math.abs(this.to - this.g) > 0.004) { this.g += (this.to - this.g) * Math.min(1, dt * (this.bt >= 0 ? 9 : 2)); this.shape(this.g); this.mat.opacity = Math.min(1, this.g * 3.2); }
    if (this.bt >= 0) { this.bt += dt; if (this.fly(this.bt) && this.bt > 1.6) { this.shape(1); this.mat.opacity = 1; this.done = true; } }
  }
  drop() { this.scene.remove(this.mesh, this.clods); this.geo.dispose(); this.tex.dispose(); this.mat.dispose(); this.cg.dispose(); this.cm.dispose(); this.clods.dispose(); }
}
