// 맵 짓기 도구: 땅 높이 · 기울기에 맞춰 놓는 상자 · 소품 · 차 · 컨테이너 · 잔해. 도심과 들판 환경이 같이 씀
//   Builder: 재질 × 칸(64m)마다 조각을 모았다가 한 번에 합침 (조각 하나하나를 메시로 만들지 않음 → 로딩 · 그리기 호출 절약)
import * as THREE from 'three';
import { R } from '../../physics.js';
import { Instancer, concat, flatKey, vcMat } from '../instancer.js';
import { LITE as LITE_DEV } from '../../settings.js';
import { makeContainerT } from '../level.js';
import { buggyModel, lightTankModel } from '../../assets/playerVehicles.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion, Y = new V3(0, 1, 0);

// 실제 크기 UV 상자 (가운데 기준). u0,v0: 무늬가 옆 조각과 이어지게 하는 시작값
const boxCache = new Map();
export function ubox(w, h, d, u0 = 0, v0 = 0) {
  const key = w.toFixed(2) + ',' + h.toFixed(2) + ',' + d.toFixed(2) + ',' + (((u0 % 8) + 8) % 8).toFixed(1) + ',' + (((v0 % 8) + 8) % 8).toFixed(1); let g = boxCache.get(key); if (g) return g;
  g = new THREE.BoxGeometry(w, h, d); const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + u0, y = p.getY(i) + v0, z = p.getZ(i); if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x, z); else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z + u0, y); else uv.setXY(i, x, y); }
  g.clearGroups(); if (boxCache.size < 6000) boxCache.set(key, g); return g;
}
// 윗면이 비스듬한 조각 (부서진 벽 윗단): 왼쪽 높이 hl · 오른쪽 hr, 밑면 y = 0
export function shard(w, hl, hr, d, u0 = 0, v0 = 0) {
  const g = new THREE.BoxGeometry(w, 1, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) > 0 ? (x < 0 ? hl : hr) : 0; p.setY(i, y); if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x + u0, p.getZ(i)); else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, p.getZ(i), y + v0); else uv.setXY(i, x + u0, y + v0); }
  g.clearGroups(); return g;
}

// 재질 묶기: 무늬 사진이 같고 색조 · 반복 크기만 다른 재질은 한 재질로 (색조 → 정점 색, 반복 크기 → UV) → 그리기 호출이 크게 줆
const DEF_OBC = THREE.Material.prototype.onBeforeCompile;
function photoKey(m) {
  if (!m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.vertexColors || m.transparent || !m.map || m.emissiveMap || m.alphaTest > 0 || m.polygonOffset || m.onBeforeCompile !== DEF_OBC || m.map.offset.x || m.map.offset.y || m.map.rotation) return null;
  const t = (x) => x ? x.source.uuid : '-', q = (v) => v.toFixed(2); return ['ph', t(m.map), t(m.normalMap), t(m.roughnessMap), t(m.metalnessMap), t(m.aoMap), q(m.roughness), q(m.metalness), q(m.envMapIntensity), q(m.normalScale.x), m.side].join();
}
export class Builder {
  constructor(scene, cell = 64, near = 0) { this.scene = scene; this.cell = cell; this.near = near; this.b = new Map(); this.n = 0; this.mk = new Map(); this.base = new Map(); this.floors = new Set(); }
  // 원래 재질 → { mat: 그릴 재질, col: 정점 색, u: UV 배율 }
  of(mat) {
    let r = this.mk.get(mat); if (r) return r; const fl = this.floors.has(mat) ? ':f' : '', fk = flatKey(mat), pk = fk ? null : photoKey(mat);
    if (fk && !fl) r = { mat: vcMat(fk), col: mat.color, u: 1 };
    else if (pk) { let m = this.base.get(pk + fl); if (!m) { m = mat.clone(); m.vertexColors = true; m.color.setHex(0xffffff); this.base.set(pk + fl, m); if (fl) this.floors.add(m); } r = { mat: m, col: mat.color, u: mat.map.repeat.x / m.map.repeat.x }; }
    else r = { mat, col: null, u: 1 };
    this.mk.set(mat, r); return r;
  }
  add(geo, m, mat, cast = true) {
    const o = this.of(mat), e = m.elements, i = Math.floor(e[12] / this.cell), j = Math.floor(e[14] / this.cell), k = o.mat.uuid + (cast ? 's' : ''); let g = this.b.get(k); if (!g) this.b.set(k, g = { mat: o.mat, cast, c: new Map() });
    const q = i + ',' + j; let b = g.c.get(q); if (!b) g.c.set(q, b = { i, j, n: 0, items: [] }); b.items.push([geo, m, o.col, o.u]); b.n += geo.attributes.position.count; this.n++;
  }
  // 조각이 적은 재질은 이웃 칸과 합침 (64 → 128 → 256m): 칸 × 재질만큼 그리기 호출이 불어나는 것을 막음
  build(lim = this.near ? 0 : 15000) {
    let n = 0; for (const g of this.b.values()) {
      let L = [...g.c.values()]; for (let k = 0; k < 2; k++) { const up = new Map(); for (const b of L) { const q = (b.i >> 1) + ',' + (b.j >> 1); if (!up.has(q)) up.set(q, []); up.get(q).push(b); } L = []; for (const s of up.values()) { const t = s.reduce((a, b) => a + b.n, 0); if (t < lim) L.push({ i: s[0].i >> 1, j: s[0].j >> 1, n: t, items: [].concat(...s.map(b => b.items)) }); else for (const b of s) { if (k) this.mesh(b.items, g), n++; else L.push({ ...b, i: b.i >> 1, j: b.j >> 1, keep: 1 }); } } }
      for (const b of L) { this.mesh(b.items, g); n++; }
    }
    this.b.clear(); return n;
  }
  mesh(items, { mat, cast }) { const m = new THREE.Mesh(concat(items), mat); m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.static = true; if (this.near) m.userData.near = this.near; this.scene.add(m); }
}

export function makeTools({ scene, physics, k, L, kit, rand, gy, LITE, bio }) {
  const P = kit.props, Port = kit.port, inst = new Instancer(scene, 48), PZ = { sandbags: () => P.sandbags(1.9, 5, true) }, B = new Builder(scene), D = new Builder(scene, 72, LITE_DEV ? 75 : 150);   // D: 가까이서만 보이는 잔 부품(창살 · 창턱 · 가구)
  const rr = (a, b) => a + rand() * (b - a), pick = (a) => a[Math.floor(rand() * a.length)];
  const W = (name, rep, o = {}) => ({ mat: L.get(name, { repeat: [rep, rep], ...o }), u: 1, v: 1 });
  const snow = bio?.id === 'snow';
  const WM = {
    concrete: W('concrete', 0.5), stained: W('stainedConcrete', 0.5), brick: W('brick', 0.8), tiles: W('tiles', 1.25), slab: W('concrete', 0.4, { tint: 0x9d978c }), curb: W('concrete', 0.6),
    burnt: W('concrete', 0.5, { tint: 0x4a4540 }), pale: W('stainedConcrete', 0.5, { tint: 0xc9bfae }), deck: W('concrete', 0.3, { tint: 0xa39e94 }), barrier: W('concrete', 0.5, { tint: 0x8f8a80 }),
  };
  const occ = [], colCache = {}, st = { fill: false };
  const up = new V3(), q1 = new Q(), q2 = new Q();
  // 땅에 앉히기: 위치 · 땅 기울기만큼 기운 회전
  const seat = (x, z, ry = 0, { tilt = 1, r = 1.2, dy = 0 } = {}) => {
    const y = gy(x, z) + dy; let q = new Q().setFromAxisAngle(Y, ry);
    if (tilt) { up.set(gy(x - r, z) - gy(x + r, z), 2 * r, gy(x, z - r) - gy(x, z + r)).normalize(); q1.setFromUnitVectors(Y, up); if (tilt < 1) q1.slerp(q2.identity(), 1 - tilt); q = q1.clone().multiply(q); }
    return { p: new V3(x, y, z), q, m: new M4().compose(new V3(x, y, z), q, new V3(1, 1, 1)), ry };
  };
  const _o = new V3();
  const boxCol = (s, ox, oy, oz, hx, hy, hz) => { _o.set(ox, oy, oz).applyQuaternion(s.q).add(s.p); return physics.world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(_o.x, _o.y, _o.z).setRotation({ x: s.q.x, y: s.q.y, z: s.q.z, w: s.q.w })); };

  // 상자 하나 (가운데 기준, 절대 높이)
  const _e = new THREE.Euler();
  const blk = (cx, cy, cz, w, h, d, m, r = null, { collide = true, shadow = true, map = null, show = true } = {}) => {
    const q = new Q(); if (r) q.setFromEuler(_e.set(r[0], r[1], r[2]));
    if (show) B.add(ubox(w, h, d), new M4().compose(new V3(cx, cy, cz), q, new V3(1, 1, 1)), m.mat || m, shadow);
    if (collide) physics.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(cx, cy, cz).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
    if (map) k.footprints.push({ x: cx, z: cz, w, d, rot: r ? r[1] : 0, c: map, keep: !show });   // keep: 보스가 못 부숨 (모습이 땅에 붙은 잔해 더미)
  };

  // ───── 잔해 조각 · 철근: 칸(100m)마다 인스턴싱 ─────
  const scat = new Map(), chunkGeo = new THREE.DodecahedronGeometry(0.5, 0); chunkGeo.scale(1, 0.55, 0.8);
  { const p = chunkGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.22 * Math.sin(x * 17 + z * 9) * Math.cos(y * 13); p.setXYZ(i, x * n, y * n, z * n); } chunkGeo.computeVertexNormals(); }
  const slabGeo = new THREE.BoxGeometry(1, 1, 1), rebarGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 4); rebarGeo.translate(0, 0.5, 0);
  const chunkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, map: L.get('concrete', { repeat: [0.5, 0.5] }).map || null }), rebarMat = new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 0.7, metalness: 0.5 });
  const scatter = (geo, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, col = null) => {
    const key = geo.uuid + ':' + mat.uuid + ':' + Math.floor(x / 100) + ',' + Math.floor(z / 100); let b = scat.get(key); if (!b) scat.set(key, b = { geo, mat, list: [] });
    b.list.push([new M4().compose(new V3(x, y, z), new Q().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz)), col]);
  };
  const GREYS = [0xb8b2a8, 0xc4bdb0, 0xa19c94, 0xcac2b4, 0x948f87, 0xb09c8a];
  const domeGeo = new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  { const p = domeGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.16 * Math.sin(x * 7.1 + z * 3.3) * Math.cos(z * 5.2 - x * 2.1) * Math.min(1, y * 4 + 0.3); p.setXYZ(i, x * n, y * (0.85 + 0.3 * Math.abs(Math.sin(x * 4.3 + z * 6.7))), z * n); } domeGeo.computeVertexNormals(); }
  // 잔해 더미: 언덕 + 크고 작은 덩어리 + 깔린 판 + 철근. y0 를 주면 그 높이에
  const rubble = (x, z, r, n, hMax = 1.6, y0 = null) => {
    const RR = r * 0.95, Hm = hMax * 0.5, base = y0 ?? gy(x, z), G = (px, pz) => y0 ?? gy(px, pz), surf = (d) => Hm * Math.sqrt(Math.max(0, 1 - (d / RR) ** 2));
    scatter(domeGeo, chunkMat, x, base - 0.08, z, RR, Hm, RR * rr(0.8, 1), rand() * 6, 0, 0, pick(GREYS));
    for (let i = 0; i < n; i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * r, s = rr(0.35, 1.5) * (1 - d / r * 0.5), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; scatter(chunkGeo, chunkMat, px, G(px, pz) + surf(d) * rr(0.8, 1) + s * 0.08, pz, s, s * rr(0.6, 1.2), s, rand() * 6, rr(-0.4, 0.4), rr(-0.4, 0.4), pick(GREYS)); }
    for (let i = 0; i < n / 6; i++) { const a = rand() * 6.28, d = rand() * r * 0.8, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; scatter(slabGeo, chunkMat, px, G(px, pz) + surf(d) * 0.85 + 0.06, pz, rr(1.2, 3), 0.18, rr(1, 2.2), rand() * 6, rr(-0.3, 0.3), rr(-0.3, 0.3), pick(GREYS)); }
    for (let i = 0; i < n / 8; i++) { const a = rand() * 6.28, d = rand() * r * 0.7, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; scatter(rebarGeo, rebarMat, px, G(px, pz) + surf(d) * 0.8, pz, 1, rr(0.6, 1.8), 1, rand() * 6, rr(-0.7, 0.7), rr(-0.7, 0.7)); }
    if (hMax >= 1.8) { const y = base + Hm * 0.4; blk(x, y, z, RR * 1.1, Hm * 0.8, RR * 1.1, WM.slab, [0, rand() * 3, 0], { show: false, map: '#6d6a64' }); }   // 보이지 않는 충돌 몸통 (엄폐물)
  };

  // ───── 소품 ─────
  const blockedBy = (x, z, r = 0) => occ.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r);
  const place = (key, fac, x, z, rot, { tilt = 0.9, r = 0.7, dy = 0, y = null } = {}) => { const s = seat(x, z, rot, { tilt: y != null ? 0 : tilt, r, dy }); if (y != null) { s.p.y = y; s.m.setPosition(x, y, z); } inst.add(key, fac, s.m); return s; };
  inst.tall = 2.9; inst.near = LITE_DEV ? 85 : 170; const prop = (key, x, z, rot, fac = PZ[key] || P[key] || Port[key]) => {
    if (!fac || (st.fill && blockedBy(x, z))) return null;
    const s = place('zp:' + key, fac, x, z, rot), c = colCache[key] ||= (fac().userData.collider || null); if (c) boxCol(s, 0, c[1], 0, c[0], c[1], c[2]); return s;
  };
  const jersey = (x, z, rot) => { const s = place('jersey', P.jersey, x, z, rot, { r: 1 }); boxCol(s, 0, 0.41, 0, 1.0, 0.41, 0.3); };
  const car = (x, z, rot, burnt = rand() < 0.5, y = null) => {
    const paint = pick(['carWhite', 'carRed', 'carGrey', 'carBlue', 'carBlack', 'carWhite', 'carGrey'].filter(p => k.M[p])), key = 'car:' + paint + (burnt ? ':b' : '');
    const s = place(key, () => (kit.vehiclesOld || kit.vehicles).sedan(k.M[paint].mat.color.getHex(), { burnt }), x, z, rot, { tilt: 1, r: 1.6, y });
    if (y == null) k.footprints.push({ x, z, w: 1.82, d: 4.3, rot, c: burnt ? '#3a3c3e' : '#' + k.M[paint].mat.color.getHexString() });
    boxCol(s, 0, 0.62, 0, 0.91, 0.42, 2.18); boxCol(s, 0, 1.3, 0, 0.8, 0.3, 1.1);
  };
  const busT = (burnt) => () => kit.busSkin ? kit.busSkin(burnt, pick([0xffffff, 0xd8e2ea, 0xe6dcc0])) : (() => {
    const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: burnt ? 0x2b2826 : pick([0x3f7a4a, 0xc8a12c, 0x2f5f9a]), roughness: burnt ? 0.95 : 0.6, metalness: 0.3 }), glass = new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.2, metalness: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
    add(new THREE.BoxGeometry(2.5, 2.4, 11.5), body, 0, 1.75, 0); add(new THREE.BoxGeometry(2.52, 0.9, 10.6), glass, 0, 2.3, -0.2); add(new THREE.BoxGeometry(2.3, 1.0, 0.05), glass, 0, 2.2, 5.76);
    for (const z of [-3.8, 3.6]) for (const x of [-1.15, 1.15]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), dark); w.rotation.z = Math.PI / 2; w.position.set(x, burnt ? 0.32 : 0.5, z); g.add(w); }
    return g;
  })();
  const bus = (x, z, rot, burnt) => { const s = place('bus:' + (burnt ? 'b' : rand() < 0.5 ? 0 : 1), busT(burnt), x, z, rot, { tilt: 1, r: 3, dy: burnt ? -0.15 : 0 }); boxCol(s, 0, 1.45, 0, 1.25, 1.45, 5.75); k.footprints.push({ x, z, w: 2.5, d: 11.5, rot, c: '#3d4a3f' }); };
  const cluster = (x, z) => {   // 한 무더기 (가운데를 조금 비켜서)
    const a = rand() * 6.28, d = rr(5, 9), cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, r = rand() * 6.28, kind = rand();
    if (kind < 0.3) { for (let i = 0; i < 4; i++) { const t = r + (i - 1.5) * 0.45; prop('sandbags', cx + Math.cos(t) * 2.2, cz + Math.sin(t) * 2.2, -t + Math.PI / 2); } prop('waterBarrier', cx + Math.cos(r + 1.8) * 4, cz + Math.sin(r + 1.8) * 4, r); prop('waterBarrier', cx + Math.cos(r - 1.8) * 4, cz + Math.sin(r - 1.8) * 4, r); for (let i = 0; i < 3; i++) prop('cone', cx + rr(-4, 4), cz + rr(-4, 4), rand() * 6); }
    else if (kind < 0.55) { prop('dumpster', cx, cz, r); prop('trashCan', cx + rr(2, 3), cz + rr(-1, 1), rand() * 6); for (let i = 0; i < 3; i++) prop('barrelRust', cx + rr(-3, 3), cz + rr(2, 4), rand() * 6); }
    else if (kind < 0.8) { for (let i = 0; i < 4; i++) prop('crate', cx + rr(-2.5, 2.5), cz + rr(-2.5, 2.5), rand() * 6); for (let i = 0; i < 3; i++) prop(rand() < 0.5 ? 'barrelRust' : 'barrelBlue', cx + rr(-3.5, 3.5), cz + rr(-3.5, 3.5), rand() * 6); }
    else for (let i = 0; i < 5; i++) prop('crowdBarrier', cx + Math.cos(r) * i * 2.3, cz + Math.sin(r) * i * 2.3, -r + rr(-0.15, 0.15));
  };

  // ───── 컨테이너 · 군 시설 ─────
  const contT = makeContainerT(k, L, null, { shareTex: true, skin: kit.skins && Port.container });
  const CTZ = { red: 0xb5574a, blue: 0x5a7fae, green: 0x6b8f6c, orange: 0xc9964a, rust: 0x7a4a34, burnt: 0x3a3430 }, CN = ['red', 'blue', 'green', 'orange', 'rust', 'rust', 'burnt'];
  const big = (key, fac, x, z, rot, c, { dy = 0, pre = null, map = null, fw = c[0] * 2, fd = c[2] * 2, tilt = 1 } = {}) => {
    const s = seat(x, z, rot, { tilt, r: Math.max(c[0], c[2]) * 0.8, dy }); inst.add('zb:' + key, fac, pre ? s.m.clone().multiply(pre) : s.m); boxCol(s, 0, c[1], 0, c[0], c[1], c[2]); if (map) k.footprints.push({ x, z, w: fw, d: fd, rot, c: map }); return s;
  };
  const toppled = new M4().makeTranslation(0, 1.22, -1.285).multiply(new M4().makeRotationX(Math.PI / 2));
  const container = (x, z, rot, color, { y = 0, side = false } = {}) => {
    const key = 'cont:' + color + (side ? ':s' : ''), fac = contT(CTZ[color]), hx = '#' + new THREE.Color(CTZ[color]).multiplyScalar(0.7).getHexString();
    if (side) big(key, fac, x, z, rot, [3.03, 1.22, 1.3], { pre: toppled, map: hx }); else big(key, fac, x, z, rot, [3.03, 1.3, 1.22], { dy: y, map: y > 0 ? null : hx });
  };
  const LP = (x, z, r) => (lx, lz) => [x + lx * Math.cos(r) + lz * Math.sin(r), z - lx * Math.sin(r) + lz * Math.cos(r)];
  const contGroup = (x, z) => {
    const r = rand() * 6.28, at = LP(x, z, r), n = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) { const [px, pz] = at(rr(-0.5, 0.5), (i - (n - 1) / 2) * 2.65), rot = r + rr(-0.06, 0.06), c = pick(CN); container(px, pz, rot, c); if (rand() < 0.3) container(px + rr(-0.1, 0.1), pz + rr(-0.1, 0.1), rot + rr(-0.08, 0.08), pick(CN), { y: 2.6 }); }
    if (rand() < 0.55) { const [px, pz] = at(rr(5, 6.5) * (rand() < 0.5 ? -1 : 1), rr(-2, 2)); container(px, pz, r + rr(0.6, 2.4), pick(CN), { side: true }); }
    occ.push({ x, z, r: 9, t: 'cont' });
  };
  const burntMats = new Map(), _rust = new THREE.Color(0x3a2418), burnt = (m) => { let b = burntMats.get(m); if (!b) { b = m.clone(); if (b.color) b.color.multiplyScalar(0.3).lerp(_rust, 0.25); if (b.emissive) b.emissive.setHex(0); b.roughness = 1; b.metalness = 0.2; burntMats.set(m, b); } return b; };
  const wreckT = (make, turn = 0) => () => { const v = make(), g = v.g, sp = []; if (v.turret) v.turret.rotation.y = turn; if (v.gun) v.gun.rotation.x = 0.12; g.traverse(o => { if (o.isSprite) sp.push(o); else if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(burnt) : burnt(o.material); }); sp.forEach(o => o.removeFromParent()); return g; };
  const wreck = (x, z, rot, tank) => {
    if (tank) big('tankW:' + (rand() < 0.5 ? 0 : 1), wreckT(lightTankModel, rand() < 0.5 ? 0.9 : -2.3), x, z, rot, [1.55, 1.05, 2.8], { dy: -0.02, map: '#2e2c28' }); else big('lavW', wreckT(() => buggyModel('lav')), x, z, rot, [1.1, 0.85, 2.2], { dy: -0.05, map: '#2e2c28' });
    T.scorch?.(x, z, tank ? 5.5 : 4); for (let i = 0; i < 6; i++) { const a = rand() * 6.28, d = rr(2.5, 5), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; scatter(chunkGeo, rebarMat, px, gy(px, pz) + 0.05, pz, rr(0.2, 0.5), rr(0.1, 0.25), rr(0.2, 0.6), rand() * 6); }
  };
  const fob = (x, z, r = rand() * 6.28) => {   // 버려진 군 검문 초소
    const at = LP(x, z, r);
    if (!LITE) { const [px, pz] = at(0, 0); big('cabin', Port.portacabin, px, pz, r, [3.0, 1.35, 1.2], { map: '#d8d4c8' }); } else { const [px, pz] = at(0, 0); container(px, pz, r, pick(['green', 'rust'])); }
    for (let i = -2; i <= 2; i++) { const [px, pz] = at(i * 2.4, 5); prop('sandbags', px, pz, r); } for (let i = -1; i <= 1; i++) { const [px, pz] = at(-6.5, i * 2.4 + 1); prop('sandbags', px, pz, r + Math.PI / 2); }
    for (const lx of [5.5, 7.8]) { const [px, pz] = at(lx, 3.2); prop('waterBarrier', px, pz, r); } if (!LITE) { const [px, pz] = at(-5, -3.5); prop('lightMast', px, pz, r); }
    { const [px, pz] = at(rr(-1, 1), -5.2); container(px, pz, r + rr(-0.05, 0.05), pick(['green', 'green', 'rust', 'burnt'])); }
    for (const [lx, lz, key] of LITE ? [[4.5, -1.5, 'crate'], [5.8, -1.2, 'barrelRust'], [4.6, 0.2, 'crate'], [-4.2, 2.5, 'ammoCrate']] : [[4.5, -1.5, 'drumPallet'], [5.8, -1.5, 'cargoPallet'], [4.6, 0.2, 'crate'], [-4.2, 2.5, 'ammoCrate']]) { const [px, pz] = at(lx, lz); prop(key, px, pz, r + rr(-0.2, 0.2)); }
    if (rand() < 0.6) { const [px, pz] = at(rr(8, 10), rr(-4, 4)); wreck(px, pz, r + rr(-0.5, 0.5), false); } occ.push({ x, z, r: 12, t: 'fob' });
  };
  const yard = (x, z, r = rand() * 6.28) => {   // 하역장
    const at = LP(x, z, r); { const [px, pz] = at(0.5, 0), ld = rand() < 0.5; big('fork:' + ld, () => Port.forklift(ld), px, pz, r + rr(-0.6, 0.6), [0.62, 1.2, 1.4], { map: '#d9a521' }); }
    for (let i = 0; i < 4; i++) { const [px, pz] = at(-4 + i * 1.35, 3.6 + rr(-0.15, 0.15)); prop('palletStack', px, pz, r + rr(-0.1, 0.1)); } for (let i = 0; i < 2; i++) { const [px, pz] = at(3.8 + i * 1.3, 3.4); prop('drumPallet', px, pz, r + rr(-0.15, 0.15)); } for (let i = 0; i < 3; i++) { const [px, pz] = at(-4.5 + i * 1.3, -3.2); prop('ibc', px, pz, r + rr(-0.1, 0.1)); }
    { const [px, pz] = at(3.5, -2.8); prop('cableReel', px, pz, r + rr(0, 3)); } { const [px, pz] = at(2.2, -1); prop('cargoPallet', px, pz, r + 0.3); } { const [px, pz] = at(rr(-1, 1), -6.8); container(px, pz, r, pick(CN)); } occ.push({ x, z, r: 10, t: 'yard' });
  };
  // 마무리: 모아 둔 조각을 메시로
  const finish = () => {
    const nb = B.build() + D.build(); inst.build();
    for (const b of scat.values()) { const im = new THREE.InstancedMesh(b.geo, b.mat, b.list.length); b.list.forEach(([m, c], i) => { im.setMatrixAt(i, m); if (c != null) im.setColorAt(i, new THREE.Color(c)); }); if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = b.geo !== rebarGeo; im.receiveShadow = true; im.computeBoundingSphere(); im.computeBoundingBox(); scene.add(im); }
    boxCache.clear(); return nb;
  };
  const T = { P, Port, inst, B, D, rr, pick, W, WM, WALLS: [WM.concrete, WM.stained, WM.brick, WM.pale, WM.brick, WM.stained], occ, st, seat, boxCol, blk, scatter, rubble, chunkGeo, chunkMat, slabGeo, rebarGeo, rebarMat, GREYS, place, prop, jersey, car, bus, cluster, big, container, contGroup, wreck, fob, yard, LP, CN, finish, blockedBy, snow, LITE_DEV };
  return T;
}
