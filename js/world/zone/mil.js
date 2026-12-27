// 군용 자재 (땅 높이를 따라감): 흙 채운 방벽 · 철조망 · 대전차 장애물 · 위장망 · 기관총 진지 · 콘크리트 방벽
import * as THREE from 'three';
import { tee } from './wild.js';

const PI = Math.PI, HP = PI / 2;

export function makeMil(ctx) {
  const { scene, T, rand, k, kt, kit, LITE } = ctx, B = ctx.bd, { MT, put, cyl, bar } = B, sk = kit.skins, gy = (x, z) => T.ground(x, z), wire = [];
  const cnv = (w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, ...o }); };
  const hesM = cnv(256, 256, (x) => { x.fillStyle = '#6f674e'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = 78 + rand() * 56; x.fillStyle = `rgba(${v + 18},${v + 10},${v - 14},.35)`; x.fillRect(rand() * 256, rand() * 256, 1 + rand() * 3, 1); } const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,245,215,.12)'); g.addColorStop(1, 'rgba(48,40,24,.45)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(70,68,60,.6)'; x.lineWidth = 1.4; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 256); x.moveTo(0, i * 32); x.lineTo(256, i * 32); x.stroke(); } });
  const hesTop = cnv(128, 128, (x) => { x.fillStyle = '#66563c'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 1800; i++) { const v = 78 + rand() * 70; x.fillStyle = `rgba(${v + 20},${v + 6},${v - 20},.5)`; x.fillRect(rand() * 128, rand() * 128, 1 + rand() * 4, 1 + rand() * 3); } });
  const HU = 1.12, HH = 1.36, hesG = (() => {
    const n = LITE ? 3 : 5, g = new THREE.BoxGeometry(HU, HH, HU, n, n, n), p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.cos(x / HU * PI), b = Math.cos(y / HH * PI), c = Math.cos(z / HU * PI); if (Math.abs(nn.getX(i)) > 0.5) x += Math.sign(x) * 0.055 * b * c; else if (Math.abs(nn.getZ(i)) > 0.5) z += Math.sign(z) * 0.055 * b * a; else y += y > 0 ? 0.07 * a * c + 0.03 * Math.sin(x * 9 + z * 7) : 0; p.setXYZ(i, x, y, z); }
    g.clearGroups(); g.computeVertexNormals(); return g;
  })();
  // 흙 채운 방벽: 칸마다 땅 높이에 맞춤 · 충돌은 세 칸씩
  const hesco = (ax, az, bx, bz, rows = 1) => {
    const D = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(D / HU)), ry = Math.atan2(-(bz - az), bx - ax), at = (t) => [ax + (bx - ax) * t, az + (bz - az) * t];
    for (let i = 0; i < n; i++) { const [x, z] = at((i + 0.5) / n), F = B.frame(x, z, ry, gy(x, z) - 0.08); for (let r = 0; r < rows; r++) put(F, 0, HH / 2 + r * HH, 0, 1, 1, 1, hesM, { geo: hesG, ry: (rand() - 0.5) * 0.05 }); put(F, 0, rows * HH + 0.03, 0, HU - 0.1, 0.04, HU - 0.16, hesTop, { shadow: false }); }
    for (let i = 0; i < n; i += 3) { const m = Math.min(3, n - i), [x, z] = at((i + m / 2) / n), F = B.frame(x, z, ry, gy(x, z) - 0.08); B.hit(F, 0, rows * HH / 2, 0, m * D / n, rows * HH, HU); }
    k.footprints.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: D, d: HU, rot: ry, c: '#7d7354' });
  };
  // 둥근 철조망 (철선은 한 번에 그림)
  const coil = (ax, az, bx, bz, r = 0.42, dy = 0) => {
    const D = Math.hypot(bx - ax, bz - az), n = Math.round(D * (LITE ? 8 : 13)), ux = (bx - ax) / D, uz = (bz - az) / D, q = (i) => { const t = i / n * D, w = i * 0.9, x = ax + ux * t, z = az + uz * t; return [x - uz * Math.cos(w) * r, gy(x, z) + dy + r + Math.sin(w) * r, z + ux * Math.cos(w) * r]; };
    for (let i = 0; i < n; i++) wire.push(...q(i), ...q(i + 1));
    const m = MT.dark(); for (let s = 0; s <= D + 0.1; s += 2.6) { const x = ax + ux * s, z = az + uz * s; put(B.frame(x, z), 0, 0.5, 0, 0.05, 1.1, 0.05, m, { rz: (rand() - 0.5) * 0.2 }); }
    for (let s = 0; s < D; s += 4) { const L = Math.min(4, D - s), x = ax + ux * (s + L / 2), z = az + uz * (s + L / 2); B.hit(B.frame(x, z, Math.atan2(-uz, ux)), 0, 0.45, 0, L, 1, 0.5); }
  };
  // 대전차 장애물 (강철 세 개를 엇갈려 묶음)
  const hedgehog = (x, z, ry = rand() * 6, s = 1) => { const F = B.frame(x, z, ry), m = cacheRust(), L = 0.86 * s; for (const [a, b] of [[[-L, 0, -0.5 * s], [L, 1.24 * s, 0.5 * s]], [[L, 0, -0.5 * s], [-L, 1.24 * s, 0.5 * s]], [[0, 0, L], [0, 1.24 * s, -L]]]) bar(F, a, b, 0.13 * s, m); B.hit(F, 0, 0.6 * s, 0, 1.3 * s, 1.2 * s, 1.1 * s); kt.occ.push({ x, z, r: 1, t: 'hedge' }); };
  let rustM = null; const cacheRust = () => rustM ||= B.flat(0x4a3d34, 0.8, 0.5);
  // 모래주머니 진지: 반원 (앞 = +z 쪽 ry 방향) + 기관총 받침
  const nest = (x, z, ry, { r = 2.3, gun = true, n = 5, back = false } = {}) => {
    const F = B.frame(x, z, ry); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.5, [px, pz] = F.at(Math.sin(a) * r, Math.cos(a) * r); kt.prop('sandbags', px, pz, ry + a); }
    if (back) for (const s of [-1, 1]) { const [px, pz] = F.at(s * r * 0.9, -r * 0.9); kt.prop('sandbags', px, pz, ry + s * 1.2); }
    const [ax, az] = F.at(-1, -0.7); kt.prop('ammoCrate', ax, az, ry + 0.3); T.paint2(x, z, r + 1.2, 3, 200, 0.6); T.paint1(x, z, r + 1.4, 1, 220, 0.6);
    if (gun) nests.push({ x, z, ry }); return F;
  };
  const nests = [];
  // 위장망 지붕
  const camoM = cnv(256, 256, (x) => { x.clearRect(0, 0, 256, 256); const C = ['#4f5638', '#66683f', '#3f4a30', '#7a744c']; for (let i = 0; i < 900; i++) { x.fillStyle = C[Math.floor(rand() * 4)]; x.save(); x.translate(rand() * 256, rand() * 256); x.rotate(rand() * 6); x.fillRect(-9, -2.5, 18, 5); x.restore(); } }, { transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  camoM.map.repeat.set(0.5, 0.5);
  const camo = (x, z, w, d, h, ry = 0) => {
    const F = B.frame(x, z, ry), g = new THREE.PlaneGeometry(w, d, 10, 8), p = g.attributes.position, uv = g.attributes.uv; g.rotateX(-HP); for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w * 2, b = p.getZ(i) / d * 2; p.setY(i, -0.34 * (1 - a * a) * (1 - b * b) - 0.24 * Math.abs(a * b) + 0.07 * Math.sin(p.getX(i) * 2.1) * Math.cos(p.getZ(i) * 1.7)); uv.setXY(i, p.getX(i), p.getZ(i)); } g.computeVertexNormals();
    put(F, 0, h, 0, 1, 1, 1, camoM, { geo: g }); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) cyl(F, a * w / 2 * 0.94, h / 2 - 0.3, b * d / 2 * 0.94, 0.05, 0.05, h + 0.6, MT.wood(0x8c7c68), 6);
  };
  const dims = (id) => { const g = sk?.RP.geo.get(id); if (!g) return null; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; return { y0: b.min.y, hx: (b.max.x - b.min.x) / 2, hy: (b.max.y - b.min.y) / 2, hz: (b.max.z - b.min.z) / 2 }; };
  const skin = (id, x, z, ry = 0, { s = 1, dy = 0, col = true, map = null, tilt = 0.6, tint = null } = {}) => { const D = dims(id); if (!D) return; kt.big('s:' + id + s + (tint || ''), () => { const g = new THREE.Group(); sk.part(g, id, 0, 0, 0, 0, s, tint ? new THREE.Color(...tint) : undefined); return g; }, x, z, ry, col ? [D.hx * s, D.hy * s, D.hz * s] : [0.01, 0.01, 0.01], { dy: dy - D.y0 * s, map, tilt }); };
  // 콘크리트 방벽 (T자) 한 줄
  const tline = (ax, az, bx, bz) => { const tm = kt.WM.barrier.mat, D = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(D / 4.95)), ry = Math.atan2(-(bz - az), bx - ax); for (let i = 0; i < n; i++) { const x = ax + (bx - ax) * (i + 0.5) / n, z = az + (bz - az) * (i + 0.5) / n, F = B.frame(x, z, ry); put(F, 0, -0.1, 0, 1, 1, 1, tm, { geo: tee() }); B.hit(F, 0, 1.75, 0, D / n, 3.5, 0.6); } k.footprints.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: D, d: 0.6, rot: ry, c: '#8d877c' }); };
  // 돌담: 낮고 군데군데 무너짐
  const wallLow = (ax, az, bx, bz, h = 0.95, gap = 0.12) => { const D = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(D / 1.9)), ry = Math.atan2(-(bz - az), bx - ax), m = MT.stone(); for (let i = 0; i < n; i++) { if (rand() < gap) continue; const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, q = h * (0.82 + rand() * 0.3), F = B.frame(x, z, ry); put(F, 0, q / 2 - 0.15, 0, D / n + 0.05, q + 0.3, 0.42, m, { col: true, ry: (rand() - 0.5) * 0.06 }); } k.footprints.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: D, d: 0.5, rot: ry, c: '#8a867a' }); };
  // 충돌이 있는 나무 울타리
  const fence = (pts, o = {}) => { B.fence(pts, { gap: 0, h: 1.05, ...o }); for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], D = Math.hypot(bx - ax, bz - az), n = Math.ceil(D / 4), ry = Math.atan2(-(bz - az), bx - ax); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; B.hit(B.frame(ax + (bx - ax) * t, az + (bz - az) * t, ry), 0, 0.5, 0, D / n, 1.1, 0.12); } } };
  const finish = () => { if (!wire.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x4a4a46, transparent: true, opacity: 0.85 })); l.userData.noCull = true; scene.add(l); };
  return { cnv, hesco, HH, coil, hedgehog, nest, nests, camo, skin, tline, wallLow, fence, finish };
}
