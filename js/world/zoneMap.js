// 격리구역 7지구 (좀비 강습 작전 전용 맵, ?map=zone)
//   봉쇄된 도시 외곽 — 넓은 들판처럼 트인 폐허. 건물은 대부분 무너지고(벽 몇 장·기둥·잔해 더미), 멀쩡한 건 드묾
//   북쪽: 고가도로 (한 칸이 무너져 비탈로 올라갈 수 있음) · 남쪽: 강과 끊긴 다리(탈출 지점) · 가운데: 6차선 대로 십자
//   구역: A 고가 · B 아파트 단지(북서) · C 마트·주차장(북동) · D 대로 · E 병원(남서) · F 버스 차고지(남동) · G 강변
//   멀리까지 보이도록 안개를 옅게 하고, 맵 밖 둘레에 무너진 도시 실루엣을 둠
import * as THREE from 'three';
import { Kit, boxGeo } from './kit.js';
import { R } from '../physics.js';
import { Instancer, mat4 } from './instancer.js';
import { LITE as LITE_DEV } from '../settings.js';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { makeContainerT } from './level.js';
import { buggyModel, lightTankModel } from '../assets/playerVehicles.js';

export const ZONE = { bound: 300, river: -262 };
const HALF = ZONE.bound;
const FH = 3.3;   // 층 높이

export function buildZoneLevel(scene, physics, M, kit, { seed = 7707, ruin: RUIN = 0.55, mp = false } = {}) {
  // 멀티(mp): 기기 종류(PC · 아이패드 · 폰)와 상관없이 같은 seed 면 똑같은 맵 — 모두 줄인 판(LITE) 구성으로 지음 (아이패드 GPU 메모리 · 그림자만 기기대로)
  const LITE = LITE_DEV || mp;
  const k = new Kit(scene, physics, M);
  const L = kit.lib, P = kit.props, Port = kit.port;
  const inst = new Instancer(scene, 48);   // 칸을 작게: 먼 곳 숨기기(반경 60m 미만)가 차 묶음에도 걸리게
  const rand = (() => { let s = (seed % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const rr = (a, b) => a + rand() * (b - a);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const W = (name, rep, o = {}) => ({ mat: L.get(name, { repeat: [rep, rep], ...o }), u: 1, v: 1 });
  const WM = {
    asphalt: W('asphalt', 1 / 4), dirt: W('gravel', 1 / 5, { tint: 0xa89a82 }), concrete: W('concrete', 0.5), stained: W('stainedConcrete', 0.5),
    brick: W('brick', 0.8), tiles: W('tiles', 1.25), slab: W('concrete', 0.4, { tint: 0x9d978c }), curb: W('concrete', 0.6),
    burnt: W('concrete', 0.5, { tint: 0x4a4540 }), pale: W('stainedConcrete', 0.5, { tint: 0xc9bfae }),
  };
  const WALLS = [WM.concrete, WM.stained, WM.brick, WM.pale, WM.brick, WM.stained];
  const roads = [], interactables = [], lamps = [];
  const q = new THREE.Quaternion(), e = new THREE.Euler();

  // 상자 하나 (가운데 기준). r: [rx, ry, rz]. 기울어진 것도 충돌 상자가 같이 기울어짐
  const blk = (cx, cy, cz, w, h, d, m, r = null, { collide = true, shadow = true, map = null } = {}) => {
    const mesh = new THREE.Mesh(boxGeo(w, h, d, m), m.mat);
    mesh.position.set(cx, cy, cz); if (r) mesh.rotation.set(r[0], r[1], r[2]);
    mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    scene.add(mesh);
    if (collide) {
      const dsc = R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(cx, cy, cz);
      if (r) { q.setFromEuler(e.set(r[0], r[1], r[2])); dsc.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }); }
      physics.world.createCollider(dsc);
    }
    if (map) k.footprints.push({ x: cx, z: cz, w, d, rot: r ? r[1] : 0, c: map });
    return mesh;
  };

  // ───── 잔해 조각 · 철근: 칸(100m)마다 인스턴싱 (화면 밖 칸은 통째로 안 그림) ─────
  const scat = new Map();
  const chunkGeo = new THREE.DodecahedronGeometry(0.5, 0); chunkGeo.scale(1, 0.55, 0.8);
  const slabGeo = new THREE.BoxGeometry(1, 1, 1);
  const rebarGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 4); rebarGeo.translate(0, 0.5, 0);
  const chunkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, map: L.get('concrete', { repeat: [0.5, 0.5] }).map || null });
  const rebarMat = new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 0.7, metalness: 0.5 });
  const scatter = (geo, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, col = null) => {
    const key = geo.uuid + ':' + Math.floor(x / 100) + ',' + Math.floor(z / 100);
    let b = scat.get(key); if (!b) scat.set(key, b = { geo, mat, list: [] });
    b.list.push([new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)), col]);
  };
  const GREYS = [0x8d8a84, 0x9b968c, 0x7b7872, 0xa59e92, 0x6e6a64, 0x8a7a6c];
  // 잔해 언덕 (울퉁불퉁한 반구): 덩어리·판·철근이 모두 이 겉면 위에 얹힘 → 공중에 뜬 조각 없음
  const domeGeo = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  { const p = domeGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + 0.16 * Math.sin(x * 7.1 + z * 3.3) * Math.cos(z * 5.2 - x * 2.1) * Math.min(1, y * 4 + 0.3); p.setXYZ(i, x * n, y * (0.85 + 0.3 * Math.abs(Math.sin(x * 4.3 + z * 6.7))), z * n); } domeGeo.computeVertexNormals(); }
  const rubble = (x, z, r, n, hMax = 1.6) => {   // 잔해 더미: 언덕 + 크고 작은 덩어리 + 깔린 판 + 철근
    const R = r * 0.95, Hm = hMax * 0.5, surf = (d) => Hm * Math.sqrt(Math.max(0, 1 - (d / R) ** 2));
    scatter(domeGeo, chunkMat, x, -0.04, z, R, Hm, R * rr(0.8, 1), rand() * 6, 0, 0, pick(GREYS));
    for (let i = 0; i < n; i++) {
      const a = rand() * 6.28, d = Math.sqrt(rand()) * r, s = rr(0.35, 1.5) * (1 - d / r * 0.5);
      scatter(chunkGeo, chunkMat, x + Math.cos(a) * d, surf(d) * rr(0.8, 1) + s * 0.08, z + Math.sin(a) * d, s, s * rr(0.6, 1.2), s, rand() * 6, rr(-0.4, 0.4), rr(-0.4, 0.4), pick(GREYS));
    }
    for (let i = 0; i < n / 6; i++) {
      const a = rand() * 6.28, d = rand() * r * 0.8;
      scatter(slabGeo, chunkMat, x + Math.cos(a) * d, surf(d) * 0.85 + 0.06, z + Math.sin(a) * d, rr(1.2, 3), 0.18, rr(1, 2.2), rand() * 6, rr(-0.3, 0.3), rr(-0.3, 0.3), pick(GREYS));
    }
    for (let i = 0; i < n / 8; i++) { const a = rand() * 6.28, d = rand() * r * 0.7; scatter(rebarGeo, rebarMat, x + Math.cos(a) * d, surf(d) * 0.8, z + Math.sin(a) * d, 1, rr(0.6, 1.8), 1, rand() * 6, rr(-0.7, 0.7), rr(-0.7, 0.7)); }
    if (hMax >= 1.8) blk(x, Hm * 0.4, z, R * 1.1, Hm * 0.8, R * 1.1, WM.slab, [0, rand() * 3, 0], { shadow: false, map: '#6d6a64' }).visible = false;   // 잔해 언덕 몸통 (보이지 않는 충돌 · 엄폐물)
  };

  // ───── 바닥 · 도로 ─────
  blk(0, -0.5, (ZONE.river + HALF + 20) / 2, HALF * 2 + 40, 1, HALF + 20 - ZONE.river, WM.dirt, null, { shadow: false });
  const road = (x, z, w, d) => { blk(x, 0.01, z, w, 0.04, d, WM.asphalt, null, { collide: false, shadow: false }); roads.push({ x, z, w, d }); };
  const AV = [-180, -90, 0, 90, 180], ST = [-180, -90, 0, 90, 180];
  for (const x of AV) road(x, (ZONE.river + 6 + HALF) / 2, x === 0 ? 26 : 14, HALF - ZONE.river - 6);
  for (const z of ST) road(0, z, HALF * 2, z === 0 ? 26 : 14);
  // 노면 표시 (가운데 노란 점선 · 흰 실선) — 인스턴싱
  const stripeGeo = new THREE.PlaneGeometry(1, 1); stripeGeo.rotateX(-Math.PI / 2);
  const lineMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const stripes = (arr, mat) => { const im = new THREE.InstancedMesh(stripeGeo, mat, arr.length), m4 = new THREE.Matrix4(); arr.forEach(([x, z, w, d], i) => { m4.makeScale(w, 1, d); m4.setPosition(x, 0.04, z); im.setMatrixAt(i, m4); }); im.receiveShadow = true; scene.add(im); };
  const yl = [], wl = [];
  for (let t = ZONE.river + 8; t < HALF; t += 7) if (rand() > 0.12) yl.push([0, t, 0.2, 3.5]);
  for (let t = -HALF; t < HALF; t += 7) if (rand() > 0.12) yl.push([t, 0, 3.5, 0.2]);
  for (const s of [-1, 1]) { wl.push([s * 12, (ZONE.river + 6 + HALF) / 2, 0.15, HALF - ZONE.river - 6], [0, s * 12, HALF * 2, 0.15]); }
  stripes(yl, lineMat(0x9c7c2a)); stripes(wl, lineMat(0x9a9890));
  // 인도 연석 (대로 양쪽)
  for (const s of [-1, 1]) {
    blk(s * 14.5, 0.08, (ZONE.river + 6 + HALF) / 2, 3, 0.16, HALF - ZONE.river - 6, WM.tiles, null, { collide: false, shadow: false });
    blk(0, 0.08, s * 14.5, HALF * 2, 0.16, 3, WM.tiles, null, { collide: false, shadow: false });
  }
  // 폭격 구덩이 (어두운 그을린 원판 + 둘레 잔해)
  const scorchMat = new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: 1, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false });
  // ───── 땅 굴곡: 흙 둔덕 · 구덩이 둘레 턱 (보이는 면 그대로 충돌 삼각형) ─────
  //   바닥은 평평한 y=0 판이라 그 위로만 솟음. 경사는 30° 아래 → 플레이어 · 좀비 · 차량이 그대로 넘어 다님
  const MG = [], occ = [], bumps = [];   // occ: 굴곡 · 큰 소품 자리 (원) → 소품 무더기 · 좀비 출현 자리가 피함
  const moundMat = WM.dirt.mat.clone(); moundMat.vertexColors = true; moundMat.polygonOffset = true; moundMat.polygonOffsetFactor = 1; moundMat.polygonOffsetUnits = 2;
  const bump = (x, z, Rr, H, { sx = 1, rot = 0, t0 = 0, dark = 0 } = {}) => {
    // 높이 윤곽: 둔덕 (1-t²)², 턱(t0 > 0)은 안쪽 가장자리~바깥 가장자리 사이 sin² 봉우리
    const prof = t0 ? (t) => H * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - t0) / (1 - t0)))) ** 2 : (t) => H * (1 - t * t) ** 2;
    const nS = 30, nR = 8, cs = Math.cos(rot), sn = Math.sin(rot), ph = rand() * 6.28, pos = [], col = [], uv = [], idx = [];
    const vert = (t, a) => {
      const rj = t * (1 + 0.07 * Math.sin(5 * a + ph)), lx = Rr * rj * Math.cos(a) * sx, lz = Rr * rj * Math.sin(a);
      const n = 1 + 0.16 * Math.sin(3 * a + ph) * Math.sin(t * 3.1) + 0.07 * Math.sin(8 * a + 2 * ph + t * 6);
      const wx = x + lx * cs + lz * sn, wz = z - lx * sn + lz * cs, h = prof(t) * n;
      pos.push(wx, h, wz); uv.push(wx, wz);
      const c = 1 - (dark ? dark * Math.max(0, 1 - (t - t0) / (1 - t0) * 2.2) : 0) + 0.38 * Math.min(1, h / 2.5);   // 턱 안쪽은 그을림, 높은 곳은 파헤쳐진 밝은 흙
      col.push(c * 1.06, c * 0.97, c * 0.84);
    };
    let base = 0;
    if (!t0) { vert(0, 0); base = 1; }
    for (let i = t0 ? 0 : 1; i <= nR; i++) for (let j = 0; j < nS; j++) vert(t0 + (1 - t0) * i / nR, j / nS * Math.PI * 2);
    const V = (i, j) => base + (i - (t0 ? 0 : 1)) * nS + (j % nS);
    if (!t0) for (let j = 0; j < nS; j++) idx.push(0, V(1, j + 1), V(1, j));
    for (let i = t0 ? 0 : 1; i < nR; i++) for (let j = 0; j < nS; j++) idx.push(V(i, j), V(i, j + 1), V(i + 1, j), V(i, j + 1), V(i + 1, j + 1), V(i + 1, j));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(base ? 0 : nS * 2) < 0) { for (let k2 = 0; k2 < idx.length; k2 += 3) { const t = idx[k2 + 1]; idx[k2 + 1] = idx[k2 + 2]; idx[k2 + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
    MG.push(g);
    physics.world.createCollider(R.ColliderDesc.trimesh(new Float32Array(pos), new Uint32Array(idx)));
    const B = { x, z, Rr, sx, cs, sn, t0, prof }; bumps.push(B); occ.push({ x, z, r: Rr * Math.max(1, sx) * 0.9, t: t0 ? 'rim' : 'hill' });
    return B;
  };
  // 그 자리 굴곡 높이 (잔해 조각을 겉면에 얹을 때)
  const hAt = (x, z) => { let h = 0; for (const b of bumps) { const dx = x - b.x, dz = z - b.z, lx = dx * b.cs - dz * b.sn, lz = dx * b.sn + dz * b.cs, t = Math.hypot(lx / b.sx, lz) / b.Rr; if (t < 1 && t >= b.t0) h = Math.max(h, b.prof(t)); } return h; };
  // 폭격 구덩이: 그을린 원판 + 흙이 밀려 올라간 둘레 턱 + 턱 위 잔해
  const crater = (x, z, r) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), scorchMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); scene.add(m);
    bump(x, z, r * 1.75, Math.min(1.1, r * 0.13), { t0: 0.45, dark: 0.55 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + rr(-0.2, 0.2), px = x + Math.cos(a) * r * rr(0.95, 1.4), pz = z + Math.sin(a) * r * rr(0.95, 1.4); scatter(chunkGeo, chunkMat, px, hAt(px, pz) + 0.05, pz, rr(0.4, 1), rr(0.3, 0.7), rr(0.4, 1), rand() * 6, rr(-0.3, 0.3), rr(-0.3, 0.3), 0x5d5953); }
  };

  // ───── 무너진 건물 ─────
  //   dmg 0 = 멀쩡한 껍데기 (드묾), 1 = 거의 다 무너짐. 벽은 3m 칸마다: 남은 높이가 들쭉날쭉, 일부는 통째로 빠져 들어갈 수 있음
  const darkM = { mat: new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 1 }), u: 1, v: 1 };
  function ruin(cx, cz, w, d, floors, dmg, wallM = pick(WALLS), ry = 0) {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const P = (lx, lz) => [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs];
    const H = floors * FH;
    k.footprints.push({ x: cx, z: cz, w, d, rot: ry, c: dmg > 0.6 ? '#57534d' : '#6f6b66' });
    blk(cx, 0.1, cz, w + 0.6, 0.2, d + 0.6, WM.slab, [0, ry, 0], { collide: false, shadow: false });
    // 남은 높이 윤곽: 한쪽 모서리부터 무너진 모양 (낮은 주파수 + 들쭉날쭉)
    const fall = rand() * 6.28, fx = Math.cos(fall), fz = Math.sin(fall);
    const keep = (lx, lz) => {
      const t = (lx / w * fx + lz / d * fz) + 0.5;                     // 0~1 (무너진 쪽이 0)
      const base = Math.min(1, Math.max(0, 1 - dmg * 1.25 + t * dmg * 0.9));
      return Math.max(0, Math.min(floors, Math.round((base * floors + rr(-0.9, 0.6) * dmg) * 2) / 2));
    };
    const sides = [[-w / 2, -d / 2, 1, 0, w, 0], [-w / 2, d / 2, 1, 0, w, Math.PI], [-w / 2, -d / 2, 0, 1, d, -Math.PI / 2], [w / 2, -d / 2, 0, 1, d, Math.PI / 2]];
    const tops = [];
    for (const [ox, oz, dx, dz, len] of sides) {
      const n = Math.max(1, Math.round(len / 3)), cw = len / n;
      for (let i = 0; i < n; i++) {
        const lx = ox + dx * (i + 0.5) * cw, lz = oz + dz * (i + 0.5) * cw;
        let fl = keep(lx, lz);
        if (dmg > 0 && rand() < dmg * 0.28) fl = 0;                      // 벽이 통째로 빠진 칸 (드나드는 구멍)
        if (fl <= 0) { if (dmg > 0.2 && rand() < 0.6) rubble(...P(lx, lz), 2.2, 10, 1.1); continue; }
        const h = fl * FH, [wx, wz] = P(lx, lz), wr = ry + (dx ? 0 : Math.PI / 2);
        // 칸마다: 아래 띠 + 층마다 (창틀 아래 · 위 · 기둥) → 창 구멍이 뚫린 벽
        const along = [dx * cs + dz * sn, -dx * sn + dz * cs];
        const whole = Math.floor(fl);
        for (let f = 0; f < whole; f++) {
          const y0 = f * FH;
          blk(wx, y0 + 0.5, wz, cw, 1.0, 0.3, wallM, [0, wr, 0], { collide: false });
          blk(wx, y0 + FH - 0.4, wz, cw, 0.8, 0.3, wallM, [0, wr, 0], { collide: false });
          blk(wx + along[0] * (cw / 2 - 0.35), y0 + 1.75, wz + along[1] * (cw / 2 - 0.35), 0.7, 1.5, 0.3, wallM, [0, wr, 0], { collide: false });
          if (dmg < 0.15 && (dmg < 0.05 || rand() < 0.5)) blk(wx, y0 + 1.75, wz, cw - 0.7, 1.5, 0.05, darkM, [0, wr, 0], { collide: false, shadow: false });
        }
        if (fl > whole) blk(wx, whole * FH + 0.5, wz, cw * rr(0.4, 1), 1.0, 0.3, wallM, [0, wr, 0], { collide: false });   // 반쯤 남은 층: 들쭉날쭉한 윗단
        physics.addStaticBox(wx, h / 2, wz, cw / 2, h / 2, 0.15, wr);
        tops.push([wx, h, wz]);
        if (dmg > 0.3 && rand() < 0.35) for (let r = 0; r < 3; r++) scatter(rebarGeo, rebarMat, wx + along[0] * rr(-1.2, 1.2), h, wz + along[1] * rr(-1.2, 1.2), 1, rr(0.4, 1.3), 1, 0, rr(-0.4, 0.4), rr(-0.4, 0.4));
      }
    }
    // 바닥판: 남은 층의 바닥 (무너진 쪽은 비스듬히 주저앉음). 안쪽 기둥이 가장 높은 바닥판까지 받쳐 줌
    let slabTop = 0;
    for (let f = 1; f < floors; f++) {
      const ok = keep(0, 0) > f;
      if (ok) {
        slabTop = f;
        const [x, z] = P(0, 0), cover = dmg > 0.3 ? rr(0.45, 0.85) : 1;
        blk(x, f * FH - 0.15, z, w * cover, 0.3, d * (dmg > 0.3 ? rr(0.5, 0.9) : 1), WM.slab, [0, ry, 0], { shadow: true });
      } else if (rand() < 0.6) {   // 내려앉은 판 (한쪽이 땅에 닿음) — 비탈로 올라갈 수 있음
        const Ls = w * 0.75, tilt = Math.min(0.75, Math.asin(Math.min(0.95, f * FH / Ls)));
        const [x, z] = P(rr(-w / 6, w / 6), rr(-d / 6, d / 6));
        blk(x, Math.sin(tilt) * Ls / 2 - 0.08, z, Ls, 0.3, d * 0.6, WM.slab, [0, ry, (rand() < 0.5 ? 1 : -1) * tilt], { shadow: true });   // 낮은 끝이 땅에 닿게
        rubble(x, z, Math.min(w, d) * 0.45, 26, 1.8);
      }
    }
    if (dmg < 0.15) { const [x, z] = P(0, 0); blk(x, H - 0.15, z, w, 0.3, d, WM.slab, [0, ry, 0]); }   // 멀쩡한 건물: 지붕
    if (dmg < 0.05) for (const [ox, oz, ww, dd] of [[0, -d / 2, w, 0.25], [0, d / 2, w, 0.25], [-w / 2, 0, 0.25, d], [w / 2, 0, 0.25, d]]) { const [x, z] = P(ox, oz); blk(x, H + 0.45, z, ww, 0.9, dd, wallM, [0, ry, 0], { shadow: false }); }   // 옥상 난간
    // 안쪽 기둥 (무너진 쪽은 짧게)
    for (let ix = -1; ix <= 1; ix += 2) for (let iz = -1; iz <= 1; iz += 2) {
      const lx = ix * w / 4, lz = iz * d / 4, fl = keep(lx, lz); if (fl < 0.5 && !slabTop) continue;
      const [x, z] = P(lx, lz), h = Math.max(fl * FH * rr(0.7, 1), slabTop * FH);
      blk(x, h / 2, z, 0.5, h, 0.5, WM.concrete, [0, ry, 0]);
    }
    if (dmg > 0.25) { const [x, z] = P(rr(-w / 4, w / 4), rr(-d / 4, d / 4)); rubble(x, z, Math.min(w, d) * 0.5, Math.round(30 * dmg + 10), 1.2 + dmg * 1.8); }
    return { tops, H };
  }
  // 아주 무너진 자리: 기초판 + 잔해 더미 + 벽 한두 장
  function rubbleLot(cx, cz, w, d) {
    blk(cx, 0.1, cz, w, 0.2, d, WM.slab, null, { collide: false, shadow: false });
    k.footprints.push({ x: cx, z: cz, w, d, rot: 0, c: '#4f4c47' });
    rubble(cx, cz, Math.min(w, d) * 0.55, 60, 2.6);
    for (let i = 0; i < 2; i++) { const h = rr(2, 7), wm = pick(WALLS), r = rand() < 0.5 ? 0 : Math.PI / 2; const x = cx + rr(-w / 3, w / 3), z = cz + rr(-d / 3, d / 3); blk(x, h / 2, z, rr(3, 7), h, 0.3, wm, [0, r, 0]); }
  }

  // ───── 구역 배치 ─────
  // 길 사이 블록 (중심, 폭, 깊이): 대로 x 0·±90·±180, 길 z 0·±90·±180 사이
  const cellsX = [[-300, -180], [-180, -90], [-90, 0], [0, 90], [90, 180], [180, 300]];
  const cellsZ = [[ZONE.river + 6, -180], [-180, -90], [-90, 0], [0, 90], [90, 180], [180, 300]];
  const spotsOpen = [];   // 빈터 (좀비 투입·강하 후보)
  const halfRoad = (v) => (v === 0 ? 13 : 7) + 4;
  function jersey(x, z, rot) { inst.add('jersey', P.jersey, mat4(x, 0, z, rot)); physics.addStaticBox(x, 0.41, z, 1.0, 0.41, 0.3, rot); }
  // 섹터(길 사이 블록)를 먼저 다 구하고 판마다 성격을 무작위로 정함 (seed)
  //   목표 시설 섹터(서로 95m 이상) → 마트 · 버스 차고지 · 병원 · 고층 단지 2 · 공원(폭격 구덩이) · 나머지 일반 폐허
  const cells = [];
  cellsX.forEach(([x0, x1], ci) => cellsZ.forEach(([z0, z1], ri) => {
    const ax = x0 + (Math.abs(x0) === 300 ? 8 : halfRoad(x0)), bx = x1 - (Math.abs(x1) === 300 ? 8 : halfRoad(x1));
    const az = z0 + (z0 < -250 ? 8 : halfRoad(z0)), bz = z1 - (z1 === 300 ? 8 : halfRoad(z1));
    const cx = (ax + bx) / 2, cz = (az + bz) / 2;
    if (cz > 205) return;                                       // 고가도로 쪽은 따로
    cells.push({ ax, bx, az, bz, cx, cz, W: bx - ax, D: bz - az, label: 'ABCDEF'[ci] + '-' + (6 - ri), type: 'gen' });
  }));
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const siteCells = [];
  for (const c of cells) if (siteCells.length < 7 && siteCells.every(o => Math.hypot(o.cx - c.cx, o.cz - c.cz) >= 95)) { siteCells.push(c); c.type = 'site'; }
  const KINDS = ['nest', 'nest', 'relay', 'jammer', 'nest', 'jammer', 'nest'];
  siteCells.forEach((c, i) => { c.site = KINDS[i]; });
  const rest = cells.filter(c => c.type === 'gen');
  for (const t of ['mart', 'depot', 'hospital', 'tall', 'tall', 'park']) { const c = rest.shift(); if (c) c.type = t; }
  // 상대적으로 멀쩡한 건물 몇 채 (판마다 4~6곳): 일반·고층 블록 한 귀퉁이에
  cells.filter(c => c.type === 'gen' || c.type === 'tall').slice(0, 1 + Math.floor(rand() * 2)).forEach(c => { c.intact = 1; });   // 판마다 1~2채만 (그마저 윗단은 부서짐)
  const sitesOut = [];
  for (const C of cells) {
    const { ax, bx, az, bz, cx, cz, W, D } = C;
    if (C.type === 'mart') {                                    // 대형마트 (지붕 무너진 넓은 건물) + 주차장
      ruin(cx, cz + D * 0.18, W * 0.8, D * 0.5, 2, 0.55, WM.pale);
      for (let i = 0; i < 14; i++) car(cx + rr(-W * 0.4, W * 0.4), cz - D * 0.3 + rr(-6, 6), rand() < 0.5 ? 0 : Math.PI, rand() < 0.4);
      spotsOpen.push([cx, cz - D * 0.3]);
      continue;
    }
    if (C.type === 'depot') {                                   // 버스 차고지 (버스 줄 · 정비고 뼈대)
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) if (rand() > 0.2) bus(ax + 10 + i * (W - 20) / 4, az + 12 + r * 14, Math.PI / 2 + rr(-0.06, 0.06), rand() < 0.35);
      ruin(cx, bz - 14, W * 0.6, 18, 2, 0.7, WM.concrete);
      spotsOpen.push([cx, cz]);
      continue;
    }
    if (C.type === 'hospital') {                                // 병원 (드물게 형태가 남은 큰 건물)
      ruin(cx, cz, W * 0.7, D * 0.55, 5, 0.18, WM.pale);
      spotsOpen.push([cx, cz - D * 0.42]);
      continue;
    }
    if (C.type === 'park') {                                    // 폭격 맞은 공원: 구덩이 · 불탄 차 · 벽 조각
      for (let i = 0; i < 7; i++) crater(cx + rr(-W * 0.35, W * 0.35), cz + rr(-D * 0.35, D * 0.35), rr(3, 7));
      for (let i = 0; i < 3; i++) car(cx + rr(-W * 0.35, W * 0.35), cz + rr(-D * 0.35, D * 0.35), rand() * 6, true);
      spotsOpen.push([cx, cz], [cx + W / 4, cz + D / 4], [cx - W / 4, cz - D / 4]);
      continue;
    }
    if (C.type === 'site') {                                    // 목표 시설 자리: 가운데를 비우고 둘레만 폐허
      const kind = C.site;
      if (kind === 'nest') { for (let i = 0; i < 4; i++) { const a = rand() * 6.28, d = rr(12, 20); crater(cx + Math.cos(a) * d, cz + Math.sin(a) * d, rr(3, 5)); } }
      else for (let i = 0; i < 14; i++) { if (rand() < 0.25) continue; const a = i / 14 * 6.28; jersey(cx + Math.cos(a) * 16, cz + Math.sin(a) * 16, -a + Math.PI / 2); }   // 격리 검문소 방벽 둘레
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {      // 네 귀퉁이: 바깥쪽에 붙은 폐허 (가운데 22m 는 비움)
        const px = cx + sx * W * 0.34, pz = cz + sz * D * 0.34, pw = W * 0.26, pd = D * 0.26;
        const roll = rand();
        if (roll < 0.45) ruin(px, pz, pw, pd, 2 + Math.floor(rand() * 3), rr(0.5, 0.95), pick(WALLS), rr(-0.1, 0.1));
        else if (roll < 0.75) rubbleLot(px, pz, pw * 0.9, pd * 0.9);
        else spotsOpen.push([px, pz]);
      }
      const title = kind === 'nest' ? `감염원 둥지 파괴 (${C.label} 구역)` : kind === 'relay' ? `생존자 무전 중계기 파괴 (${C.label} 구역)` : `재밍 장치 파괴 (${C.label} 구역)`;
      const hp = kind === 'nest' ? 560 : kind === 'relay' ? 420 : 300;   // 수류탄 4~5개로 부술 수 있게
      sitesOut.push({ id: kind + C.label, title, at: [cx, 0, cz], targets: [{ p: [cx, 0, cz], kind, hp }], guards: [] });
      continue;
    }
    // 일반 블록: 2×2 칸으로 나눠 건물·잔해·빈터를 섞음. 난이도가 높을수록(RUIN) 더 무너지고 막힘
    const tallCell = C.type === 'tall';
    const pIntact = 0.02 + 0.06 * (1 - RUIN), pHalf = pIntact + 0.5, pRubble = pHalf + 0.08 + 0.25 * RUIN;
    let qi = 0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = cx + sx * W / 4, pz = cz + sz * D / 4, pw = W / 2 - 6, pd = D / 2 - 6;
      const roll = (C.intact || 0) > qi++ ? -1 : rand();
      const tall = tallCell ? 6 + Math.floor(rand() * 4) : 2 + Math.floor(rand() * 4);
      if (roll < 0) ruin(px, pz, pw * rr(0.75, 0.95), pd * rr(0.75, 0.95), tall + 1, rr(0.16, 0.26), pick(WALLS), rr(-0.05, 0.05));                  // 꼭 세우는 건물 (서 있지만 윗단 · 귀퉁이는 무너짐)
      else if (roll < pIntact) ruin(px, pz, pw * rr(0.7, 0.95), pd * rr(0.7, 0.95), tall, rr(0.2, 0.34), pick(WALLS), rr(-0.08, 0.08));          // 덜 무너진 편 (드묾)
      else if (roll < pHalf) ruin(px, pz, pw * rr(0.6, 0.95), pd * rr(0.6, 0.95), tall, rr(0.45, 0.95), pick(WALLS), rr(-0.1, 0.1));   // 반쯤 무너짐
      else if (roll < pRubble) rubbleLot(px, pz, pw * 0.8, pd * 0.8);                                                                     // 다 무너짐
      else { spotsOpen.push([px, pz]); if (rand() < 0.5) crater(px + rr(-6, 6), pz + rr(-6, 6), rr(3, 6)); else if (rand() < 0.5) car(px, pz, rand() * 6, true); }   // 빈터
    }
  }

  // ───── 자동차 · 버스 (버려지고 불탄 것) ─────
  function car(x, z, rot, burnt = rand() < 0.5) {
    const paint = pick(['carWhite', 'carRed', 'carGrey', 'carBlue', 'carBlack', 'carWhite', 'carGrey'].filter(p => k.M[p]));
    const key = 'car:' + paint + (burnt ? ':b' : '');
    inst.add(key, () => (kit.vehiclesOld || kit.vehicles).sedan(k.M[paint].mat.color.getHex(), { burnt }), mat4(x, 0, z, rot));
    k.footprints.push({ x, z, w: 1.82, d: 4.3, rot, c: burnt ? '#3a3c3e' : '#' + k.M[paint].mat.color.getHexString() });
    physics.addStaticBox(x, 0.62, z, 0.91, 0.42, 2.18, rot);
    physics.addStaticBox(x, 1.3, z, 0.8, 0.3, 1.1, rot);
  }
  function busT(burnt) {
    if (kit.busSkin) return () => kit.busSkin(burnt, pick([0xffffff, 0xd8e2ea, 0xe6dcc0]));
    return () => {
      const g = new THREE.Group();
      const body = new THREE.MeshStandardMaterial({ color: burnt ? 0x2b2826 : pick([0x3f7a4a, 0xc8a12c, 0x2f5f9a]), roughness: burnt ? 0.95 : 0.6, metalness: 0.3 });
      const glass = new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.2, metalness: 0.5 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
      const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
      add(new THREE.BoxGeometry(2.5, 2.4, 11.5), body, 0, 1.75, 0);
      add(new THREE.BoxGeometry(2.52, 0.9, 10.6), glass, 0, 2.3, -0.2);
      add(new THREE.BoxGeometry(2.3, 1.0, 0.05), glass, 0, 2.2, 5.76);
      for (const z of [-3.8, 3.6]) for (const x of [-1.15, 1.15]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), dark); w.rotation.z = Math.PI / 2; w.position.set(x, burnt ? 0.32 : 0.5, z); g.add(w); }
      g.userData.collider = [1.25, 1.45, 5.75];
      return g;
    };
  }
  function bus(x, z, rot, burnt) {
    inst.add('bus:' + (burnt ? 'b' : rand() < 0.5 ? 0 : 1), busT(burnt), mat4(x, burnt ? -0.15 : 0, z, rot));
    physics.addStaticBox(x, 1.45, z, 1.25, 1.45, 5.75, rot);
    k.footprints.push({ x, z, w: 2.5, d: 11.5, rot, c: '#3d4a3f' });
  }
  // 길 위 버려진 차들 (대로에 많이, 줄지어 막힌 곳도)
  for (let i = 0; i < (LITE ? 40 : 64); i++) {
    const onX = rand() < 0.5, lane = rr(-10, 10), t = rr(-HALF + 10, HALF - 10);
    const x = onX ? lane : t, z = onX ? Math.max(ZONE.river + 12, t) : lane;
    if (z > 205 && z < 260) continue;
    car(x, z, (onX ? 0 : Math.PI / 2) + rr(-0.5, 0.5) + (rand() < 0.5 ? Math.PI : 0));
  }
  // ───── 맵 채우기: 빈터 · 길가에 격리 검문소 흔적 · 쓰레기 · 드럼통 · 상자 · 차 더 ─────
  const colCache = {};
  let fill = false;   // 소품 무더기 채우기 단계: 굴곡 · 큰 소품 자리는 건너뜀
  const prop = (key, x, z, rot, fac = P[key] || Port[key]) => {
    if (!fac || (fill && occ.some(o => Math.hypot(o.x - x, o.z - z) < o.r))) return;
    inst.add('zp:' + key, fac, mat4(x, 0, z, rot));
    const c = colCache[key] ||= (fac().userData.collider || null);
    if (c) physics.addStaticBox(x, c[1], z, c[0], c[1], c[2], rot);
  };
  const cluster = (x, z) => {   // 한 무더기 (가운데를 조금 비켜서)
    const a = rand() * 6.28, d = rr(5, 9), cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, r = rand() * 6.28, kind = rand();
    if (kind < 0.3) {          // 격리 검문소: 모래주머니 반원 + 물통 방벽 + 콘
      for (let i = 0; i < 4; i++) { const t = r + (i - 1.5) * 0.45; prop('sandbags', cx + Math.cos(t) * 2.2, cz + Math.sin(t) * 2.2, -t + Math.PI / 2); }
      prop('waterBarrier', cx + Math.cos(r + 1.8) * 4, cz + Math.sin(r + 1.8) * 4, r); prop('waterBarrier', cx + Math.cos(r - 1.8) * 4, cz + Math.sin(r - 1.8) * 4, r);
      for (let i = 0; i < 3; i++) prop('cone', cx + rr(-4, 4), cz + rr(-4, 4), rand() * 6);
    } else if (kind < 0.55) {  // 쓰레기장: 대형 쓰레기통 + 쓰레기통 + 드럼통
      prop('dumpster', cx, cz, r); prop('trashCan', cx + rr(2, 3), cz + rr(-1, 1), rand() * 6);
      for (let i = 0; i < 3; i++) prop('barrelRust', cx + rr(-3, 3), cz + rr(2, 4), rand() * 6);
    } else if (kind < 0.8) {   // 버려진 보급 상자 · 드럼통 더미
      for (let i = 0; i < 4; i++) prop('crate', cx + rr(-2.5, 2.5), cz + rr(-2.5, 2.5), rand() * 6);
      for (let i = 0; i < 3; i++) prop(rand() < 0.5 ? 'barrelRust' : 'barrelBlue', cx + rr(-3.5, 3.5), cz + rr(-3.5, 3.5), rand() * 6);
    } else {                   // 군중 차단 펜스 줄
      for (let i = 0; i < 5; i++) prop('crowdBarrier', cx + Math.cos(r) * i * 2.3, cz + Math.sin(r) * i * 2.3, r + rr(-0.15, 0.15));
    }
  };
  // ───── 땅 굴곡 · 큰 소품으로 빈 땅 채우기 ─────
  //   흙 둔덕(길쭉한 둑 포함) · 컨테이너 무더기 · 군 검문 초소 · 하역장(지게차 · 팔레트) · 불탄 군용 차량 잔해
  const onRoad = (x, z, pad) => roads.some(r => Math.abs(x - r.x) < r.w / 2 + pad && Math.abs(z - r.z) < r.d / 2 + pad);
  const freeAt = (x, z, r) => {
    if (Math.abs(x) > HALF - 8 - r || z > 198 - r || z < ZONE.river + 12 + r || onRoad(x, z, r + 1.5)) return false;
    if (sitesOut.some(o => Math.hypot(o.at[0] - x, o.at[2] - z) < 26 + r) || occ.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r)) return false;
    return !k.footprints.some(f => { const c = Math.abs(Math.cos(f.rot || 0)), sn = Math.abs(Math.sin(f.rot || 0)); return Math.abs(f.x - x) < (c * f.w + sn * f.d) / 2 + r && Math.abs(f.z - z) < (sn * f.w + c * f.d) / 2 + r; });
  };
  const findSpot = (r, box = null, tries = 160) => {
    for (let i = 0; i < tries; i++) {
      const x = box ? rr(box.ax + r, box.bx - r) : rr(-HALF + 10, HALF - 10), z = box ? rr(box.az + r, box.bz - r) : rr(ZONE.river + 14, 196);
      if (freeAt(x, z, r)) return [x, z];
    }
    return null;
  };
  const hill = (x, z, Rr, sx = 1) => {
    const B = bump(x, z, Rr, Math.min(3.6, Rr * rr(0.16, 0.24)), { sx, rot: rand() * 6.28 });
    for (let i = 0; i < 14; i++) {   // 겉에 박힌 잔해 · 철근 몇 개
      const a = rand() * 6.28, d = Math.sqrt(rand()) * Rr * 0.8, px = x + Math.cos(a) * d * sx, pz = z + Math.sin(a) * d, py = hAt(px, pz), sz = rr(0.3, 0.9);
      if (i < 11) scatter(chunkGeo, chunkMat, px, py - 0.05, pz, sz, sz * 0.6, sz, rand() * 6, rr(-0.4, 0.4), rr(-0.4, 0.4), pick(GREYS));
      else scatter(rebarGeo, rebarMat, px, py - 0.1, pz, 1, rr(0.6, 1.4), 1, rand() * 6, rr(-0.6, 0.6), rr(-0.6, 0.6));
    }
    return B;
  };

  // 컨테이너: 사진 재질(PM)은 색마다 1024² 텍스처를 새로 만들어 아이패드 GPU 메모리가 넘침(v0.23.3 문맥 손실) → 공용 골판 재질에 색만 입힘
  const contT = makeContainerT(k, L, null, { shareTex: true, skin: kit.skins && Port.container });
  const CTZ = { red: 0xb5574a, blue: 0x5a7fae, green: 0x6b8f6c, orange: 0xc9964a, rust: 0x7a4a34, burnt: 0x3a3430 };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const mtx = (x, y, z, ry, rx = 0, rz = 0, pre = null) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)); return pre ? m.multiply(pre) : m; };
  const big = (key, fac, x, z, rot, c, { y = 0, m = null, map = null, fw = c[0] * 2, fd = c[2] * 2 } = {}) => {
    inst.add('zb:' + key, fac, m || mat4(x, y, z, rot));
    physics.addStaticBox(x, y + c[1], z, c[0], c[1], c[2], rot);
    if (map) k.footprints.push({ x, z, w: fw, d: fd, rot, c: map });
  };
  const toppled = new THREE.Matrix4().makeTranslation(0, 1.22, -1.285).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  const container = (x, z, rot, color, { y = 0, side = false, tilt = 0 } = {}) => {
    const key = 'cont:' + color + (side ? ':s' : ''), fac = contT(CTZ[color]), hx = '#' + new THREE.Color(CTZ[color]).multiplyScalar(0.7).getHexString();
    if (side) big(key, fac, x, z, rot, [3.03, 1.22, 1.3], { m: mtx(x, 0, z, rot, 0, 0, toppled), map: hx });
    else big(key, fac, x, z, rot, [3.03, 1.3, 1.22], { y, m: tilt ? mtx(x, y, z, rot, 0, tilt) : null, map: y > 0 ? null : hx });
  };
  const LP = (x, z, r) => (lx, lz) => [x + lx * Math.cos(r) + lz * Math.sin(r), z - lx * Math.sin(r) + lz * Math.cos(r)];
  const CN = ['red', 'blue', 'green', 'orange', 'rust', 'rust', 'burnt'];
  const contGroup = (x, z) => {   // 컨테이너 2~4개: 나란히 · 2단으로 쌓임 · 하나는 옆으로 넘어짐
    const r = rand() * 6.28, at = LP(x, z, r), n = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const [px, pz] = at(rr(-0.5, 0.5), (i - (n - 1) / 2) * 2.65), rot = r + rr(-0.06, 0.06), c = pick(CN);
      container(px, pz, rot, c);
      if (rand() < 0.3) container(px + rr(-0.1, 0.1), pz + rr(-0.1, 0.1), rot + rr(-0.08, 0.08), pick(CN), { y: 2.6 });
    }
    if (rand() < 0.55) { const [px, pz] = at(rr(5, 6.5) * (rand() < 0.5 ? -1 : 1), rr(-2, 2)); container(px, pz, r + rr(0.6, 2.4), pick(CN), { side: true }); }
    occ.push({ x, z, r: 9, t: 'cont' });
  };
  const shardGeo = chunkGeo.clone();   // 튄 철판 조각 (잔해 조각과 재질이 달라 기하를 따로: scatter 묶음 열쇠가 기하)
  const burntMats = new Map(), _rust = new THREE.Color(0x3a2418);
  const burnt = (m) => { let b = burntMats.get(m); if (!b) { b = m.clone(); if (b.color) b.color.multiplyScalar(0.3).lerp(_rust, 0.25); if (b.emissive) b.emissive.setHex(0); b.roughness = 1; b.metalness = 0.2; burntMats.set(m, b); } return b; };
  const wreckT = (make, turn = 0) => () => {
    const v = make(), g = v.g, sp = [];
    if (v.turret) v.turret.rotation.y = turn; if (v.gun) v.gun.rotation.x = 0.12;
    g.traverse(o => { if (o.isSprite) sp.push(o); else if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(burnt) : burnt(o.material); });
    sp.forEach(o => o.removeFromParent()); return g;
  };
  const wreck = (x, z, rot, tank) => {
    if (tank) big('tankW:' + (rand() < 0.5 ? 0 : 1), wreckT(lightTankModel, rand() < 0.5 ? 0.9 : -2.3), x, z, rot, [1.55, 1.05, 3.0], { m: mtx(x, -0.08, z, rot, rr(-0.06, 0.06), rr(-0.08, 0.08)), map: '#2e2c28' });
    else big('lavW', wreckT(() => buggyModel('lav')), x, z, rot, [1.1, 0.85, 2.2], { m: mtx(x, -0.05, z, rot, rr(-0.05, 0.05), rr(-0.15, 0.15)), map: '#2e2c28' });
    const sc = new THREE.Mesh(new THREE.CircleGeometry(tank ? 5 : 3.5, 16), scorchMat); sc.rotation.x = -Math.PI / 2; sc.position.set(x, 0.05, z); scene.add(sc);
    for (let i = 0; i < 6; i++) { const a = rand() * 6.28, d = rr(2.5, 5); scatter(shardGeo, rebarMat, x + Math.cos(a) * d, 0.05, z + Math.sin(a) * d, rr(0.2, 0.5), rr(0.1, 0.25), rr(0.2, 0.6), rand() * 6, 0, 0); }   // 튄 철판 조각
  };
  const fob = (x, z) => {   // 버려진 군 검문 초소: 현장 사무실 + 모래주머니 진지 + 물통 방벽 + 조명탑 + 컨테이너 + 보급 팔레트
    const r = rand() * 6.28, at = LP(x, z, r);
    if (!LITE) { const [px, pz] = at(0, 0); big('cabin', Port.portacabin, px, pz, r, [3.0, 1.35, 1.2], { map: '#d8d4c8' }); }   // 아이패드판: 사진 재질 소품(현장 사무실 · 조명탑 · 팔레트)은 뺌 (GPU 메모리)
    else { const [px, pz] = at(0, 0); container(px, pz, r, pick(['green', 'rust'])); }
    for (let i = -2; i <= 2; i++) { const [px, pz] = at(i * 2.4, 5); prop('sandbags', px, pz, r); }
    for (let i = -1; i <= 1; i++) { const [px, pz] = at(-6.5, i * 2.4 + 1); prop('sandbags', px, pz, r + Math.PI / 2); }
    for (const lx of [5.5, 7.8]) { const [px, pz] = at(lx, 3.2); prop('waterBarrier', px, pz, r); }
    if (!LITE) { const [px, pz] = at(-5, -3.5); prop('lightMast', px, pz, r); }
    { const [px, pz] = at(rr(-1, 1), -5.2); container(px, pz, r + rr(-0.05, 0.05), pick(['green', 'green', 'rust', 'burnt'])); }
    for (const [lx, lz, key] of LITE ? [[4.5, -1.5, 'crate'], [5.8, -1.2, 'barrelRust'], [4.6, 0.2, 'crate'], [-4.2, 2.5, 'ammoCrate']] : [[4.5, -1.5, 'drumPallet'], [5.8, -1.5, 'cargoPallet'], [4.6, 0.2, 'crate'], [-4.2, 2.5, 'ammoCrate']]) { const [px, pz] = at(lx, lz); prop(key, px, pz, r + rr(-0.2, 0.2)); }
    if (rand() < 0.6) { const [px, pz] = at(rr(8, 10), rr(-4, 4)); wreck(px, pz, r + rr(-0.5, 0.5), false); }
    occ.push({ x, z, r: 12, t: 'fob' });
  };
  const yard = (x, z) => {   // 하역장: 지게차 + 팔레트 더미 + 드럼통 팔레트 + IBC 통 + 케이블 드럼 + 컨테이너
    const r = rand() * 6.28, at = LP(x, z, r);
    { const [px, pz] = at(0.5, 0); const ld = rand() < 0.5; big('fork:' + ld, () => Port.forklift(ld), px, pz, r + rr(-0.6, 0.6), [0.62, 1.2, 1.4], { map: '#d9a521' }); }
    for (let i = 0; i < 4; i++) { const [px, pz] = at(-4 + i * 1.35, 3.6 + rr(-0.15, 0.15)); prop('palletStack', px, pz, r + rr(-0.1, 0.1)); }
    for (let i = 0; i < 2; i++) { const [px, pz] = at(3.8 + i * 1.3, 3.4); prop('drumPallet', px, pz, r + rr(-0.15, 0.15)); }
    for (let i = 0; i < 3; i++) { const [px, pz] = at(-4.5 + i * 1.3, -3.2); prop('ibc', px, pz, r + rr(-0.1, 0.1)); }
    { const [px, pz] = at(3.5, -2.8); prop('cableReel', px, pz, r + rr(0, 3)); }
    { const [px, pz] = at(2.2, -1); prop('cargoPallet', px, pz, r + 0.3); }
    { const [px, pz] = at(rr(-1, 1), -6.8); container(px, pz, r, pick(CN)); }
    occ.push({ x, z, r: 10, t: 'yard' });
  };
  for (let i = 0, n = LITE ? 3 : 6; i < n; i++) { const sp = findSpot(11); if (sp) fob(sp[0], sp[1]); }   // 큰 것부터 (자리가 남을 때)
  for (let i = 0, n = LITE ? 0 : 5; i < n; i++) { const sp = findSpot(9.5); if (sp) yard(sp[0], sp[1]); }   // 하역장(사진 재질 지게차 · 팔레트)은 PC만
  for (let i = 0, n = LITE ? 10 : 18; i < n; i++) { const sp = findSpot(8.5); if (sp) contGroup(sp[0], sp[1]); }
  // 대로 위 불탄 군용 차량 (버려진 차들 사이에 섞임)
  for (let i = 0, n = LITE ? 3 : 6; i < n; i++) for (let k2 = 0; k2 < 30; k2++) {
    const onX = rand() < 0.5, v = pick([0, 90, -90, 180, -180]), t = rr(-HALF + 20, 190), lane = rr(-5, 5), x = onX ? v + lane : t, z = onX ? Math.max(ZONE.river + 14, t) : v + lane;
    if (k.footprints.some(f => Math.hypot(f.x - x, f.z - z) < Math.hypot(f.w, f.d) / 2 + 3) || occ.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 3)) continue;
    wreck(x, z, (onX ? 0 : Math.PI / 2) + rr(-0.4, 0.4) + (rand() < 0.5 ? Math.PI : 0), rand() < 0.3); occ.push({ x, z, r: 4, t: 'roadW' }); break;
  }
  for (let i = 0, n = LITE ? 4 : 7; i < n; i++) { const sp = findSpot(5.5); if (sp) { wreck(sp[0], sp[1], rand() * 6.28, i < (LITE ? 2 : 3)); occ.push({ x: sp[0], z: sp[1], r: 6, t: 'wreck' }); } }
  // 남은 빈 땅에 흙 둔덕 · 구덩이
  for (const C of cells.filter(c => c.type === 'park')) for (let i = 0; i < 4; i++) { const Rr = rr(7, 12), sp = findSpot(Rr, C); if (sp) hill(sp[0], sp[1], Rr, rr(1, 1.6)); }   // 공원: 큰 둔덕
  for (let i = 0, n = LITE ? 40 : 70; i < n; i++) { const sx = rand() < 0.35 ? rr(1.5, 2.4) : rr(0.9, 1.2), Rr = rr(6, 14), sp = findSpot(Rr * sx); if (sp) hill(sp[0], sp[1], Rr, sx); }
  for (let i = 0, n = LITE ? 14 : 24; i < n; i++) { const r = rr(3, 6), sp = findSpot(r * 1.8); if (sp) crater(sp[0], sp[1], r); }   // 빈 땅 구덩이 더
  // 굴곡 · 큰 소품 자리에 걸린 빈터는 좀비 출현 · 소품 무더기 후보에서 뺌
  for (let i = spotsOpen.length - 1; i >= 0; i--) if (occ.some(o => Math.hypot(o.x - spotsOpen[i][0], o.z - spotsOpen[i][1]) < o.r + 1)) spotsOpen.splice(i, 1);
  fill = true;
  for (const [x, z] of spotsOpen.slice()) if (rand() < 0.8) cluster(x, z);
  for (let i = 0; i < (LITE ? 24 : 44); i++) {   // 길가 (차도 가장자리)
    const onX = rand() < 0.5, side = rand() < 0.5 ? -1 : 1, t = rr(-HALF + 20, HALF - 20), v = pick([0, 90, -90, 180, -180]), off = side * ((v === 0 ? 13 : 7) + rr(1, 3));
    const x = onX ? v + off : t, z = onX ? Math.max(ZONE.river + 14, t) : v + off;
    if (z > 200 && z < 262) continue;
    cluster(x, z);
  }
  for (let i = 0; i < (LITE ? 16 : 30); i++) {   // 길 위 차 더 (줄지어 막힌 정체)
    const onX = rand() < 0.5, v = pick([0, 90, -90, 180, -180]), t0 = rr(-HALF + 20, HALF - 40), lane = rr(-5, 5);
    for (let j = 0; j < 3; j++) { const t = t0 + j * rr(5, 6.5), x = onX ? v + lane : t, z = onX ? Math.max(ZONE.river + 12, t) : v + lane; if (z > 205 && z < 260) continue; car(x, z, (onX ? 0 : Math.PI / 2) + rr(-0.25, 0.25)); }
  }
  for (let i = 0; i < (LITE ? 10 : 20); i++) rubble(rr(-HALF + 15, HALF - 15), rr(ZONE.river + 15, 200), rr(1.5, 3.5), 14, 1.2);   // 길 · 빈터의 작은 잔해 더미

  // 바리케이드 (격리 검문소 흔적): 저지 방벽 · 모래주머니
  for (const [x, z, r] of [[0, 60, 0], [0, -60, 0], [60, 0, Math.PI / 2], [-60, 0, Math.PI / 2], [0, 150, 0], [-150, 0, Math.PI / 2], [150, 0, Math.PI / 2], [0, -150, 0]])
    for (let i = -4; i <= 4; i++) if (rand() > 0.25) jersey(x + (r ? 0 : i * 2.3), z + (r ? i * 2.3 : 0), r + rr(-0.15, 0.15));

  // ───── A: 고가도로 (z 240, 높이 9m). 가운데 한 칸이 무너져 비탈 → 위로 올라갈 수 있음 ─────
  const OZ = 240, OY = 9, OW = 16;
  const deckM = W('concrete', 0.3, { tint: 0xa39e94 });
  const gapX0 = 30, gapX1 = 78;   // 고가 칸(24m) 경계에 맞춤
  for (let x = -HALF - 30; x < HALF + 30; x += 24) {
    const x1 = Math.min(x + 24, HALF + 30);
    if (x1 > gapX0 && x < gapX1) continue;
    blk((x + x1) / 2, OY, OZ, x1 - x, 1.1, OW, deckM);
    for (const s of [-1, 1]) blk((x + x1) / 2, OY + 1.0, OZ + s * (OW / 2 - 0.2), x1 - x, 0.9, 0.35, WM.concrete);   // 난간 벽
    k.footprints.push({ x: (x + x1) / 2, z: OZ, w: x1 - x, d: OW, rot: 0, c: '#8a8780' });
  }
  for (let x = -HALF - 24; x < HALF + 30; x += 24) if (x < gapX0 - 4 || x > gapX1 + 4) { blk(x, (OY - 0.5) / 2, OZ, 1.6, OY - 0.5, 5, WM.concrete); blk(x, OY - 1.0, OZ, 1.8, 0.9, OW * 0.8, WM.concrete); }
  // 무너진 칸: 한쪽 끝은 데크에, 다른 끝은 땅에 (기울기 약 15°)
  const sl = Math.hypot(gapX1 - gapX0, OY), ang = Math.atan2(OY, gapX1 - gapX0);
  blk((gapX0 + gapX1) / 2, OY / 2 - 0.2, OZ - 1, sl, 1.0, OW - 2, deckM, [0, 0, ang]);
  rubble(gapX0 + 6, OZ + 14, 6, 40, 2.4); rubble(gapX1 - 6, OZ - 14, 6, 30, 2);
  // 고가로 오르는 길 더: 무너진 건물 슬래브가 고가 옆에 비스듬히 걸쳐 있음 (난간 위로 넘어감) + 밑동 잔해
  //   남쪽(플레이 구역 쪽) 4곳 · 북쪽 2곳. 기울기 약 23°
  const RAMPS = [[-232, -1], [-150, -1], [-78, -1], [150, -1], [236, -1], [-30, 1], [190, 1]];
  for (const [rx, sd] of RAMPS) {
    const top = OY + 1.5, run = 24, zEdge = OZ + sd * (OW / 2 - 0.4), zFoot = zEdge + sd * run;
    const L = Math.hypot(run, top), a = Math.atan2(top, run);
    blk(rx, top / 2 - 0.25, (zEdge + zFoot) / 2, 7, 0.6, L, deckM, [sd * a, rr(-0.03, 0.03), 0], { map: '#8a8780' });
    blk(rx, top / 2 - 0.9, (zEdge + zFoot) / 2, 6.4, 0.7, L * 0.96, WM.burnt, [sd * a, 0, 0], { collide: false });   // 밑면 (깨진 단면)
    rubble(rx + rr(-3, 3), zFoot - sd * 1.5, 4.5, 26, 1.4);
    for (let i = 0; i < 6; i++) scatter(rebarGeo, rebarMat, rx + rr(-3.4, 3.4), top * 0.5, (zEdge + zFoot) / 2 + rr(-6, 6), 1, rr(0.8, 2), 1, rand() * 6, rr(-0.8, 0.8), rr(-0.8, 0.8));
  }
  // 고가 위 정체된 차들
  for (let i = 0; i < (LITE ? 12 : 22); i++) { const x = rr(-HALF + 6, HALF - 6); if (x > gapX0 - 6 && x < gapX1 + 6) continue; const z = OZ + rr(-5.5, 5.5), rot = Math.PI / 2 + rr(-0.3, 0.3); const burnt = rand() < 0.4; const paint = pick(['carWhite', 'carRed', 'carGrey'].filter(p => k.M[p])); inst.add('car:' + paint + (burnt ? ':b' : ''), () => (kit.vehiclesOld || kit.vehicles).sedan(k.M[paint].mat.color.getHex(), { burnt }), mat4(x, OY + 0.55, z, rot)); physics.addStaticBox(x, OY + 0.55 + 0.62, z, 0.91, 0.42, 2.18, rot); }
  // 고가 북쪽: 공터와 잔해 (기가가 다니는 넓은 곳)
  for (let i = 0; i < 10; i++) rubble(rr(-HALF + 20, HALF - 20), rr(262, 292), rr(3, 7), 24, 2);
  for (let i = 0; i < 6; i++) { const x = rr(-260, 260); if (RAMPS.some(([rx]) => Math.abs(rx - x) < 22)) continue; ruin(x, rr(205, 222), rr(12, 20), rr(8, 12), 2 + Math.floor(rand() * 3), rr(0.5, 0.9)); }

  // ───── G: 강변 · 끊긴 다리 (탈출 지점) ─────
  const RZ = ZONE.river;
  blk(0, -3.5, RZ - 40, HALF * 2 + 40, 1, 70, WM.dirt, null, { shadow: false });   // 강바닥
  const water = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 400, 120), new THREE.MeshStandardMaterial({ color: 0x1a2228, roughness: 0.08, metalness: 0.6 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -1.6, RZ - 60); scene.add(water);
  // 둑 (높이 0) + 난간 벽 (떨어지지 않게)
  blk(0, -1.4, RZ - 1, HALF * 2 + 40, 2.8, 2, WM.concrete, null, { shadow: false });
  for (let x = -HALF; x < HALF; x += 12) if (Math.abs(x) > 14) blk(x + 6, 0.55, RZ + 0.2, 12, 1.1, 0.35, WM.concrete);
  for (const s of [-1, 1]) physics.addStaticBox(s * (11 + (HALF + 9) / 2), 3, RZ - 0.5, (HALF + 9) / 2, 3, 0.4);   // 보이지 않는 벽 (난간 위로 넘어가지 않게, 다리 자리는 비움)
  // 다리: 강 위로 45m 뻗다가 끊김
  blk(0, -0.3, RZ - 22, 22, 0.6, 46, deckM);
  for (const s of [-1, 1]) blk(s * 10.8, 0.5, RZ - 22, 0.4, 1.0, 46, WM.concrete);
  for (const z of [RZ - 14, RZ - 34]) blk(0, -3, z, 4, 5, 3, WM.concrete);
  blk(0, -1.6, RZ - 50, 20, 0.6, 14, deckM, [0.35, 0, 0.1], { collide: false });   // 끊어져 물에 잠긴 조각
  physics.addStaticBox(0, 3, RZ - 45.5, 11, 3, 0.4);
  roads.push({ x: 0, z: RZ - 22, w: 22, d: 46 });

  // ───── 맵 끝: 격리 장벽 (T자 방벽 + 철조망 기둥) + 보이지 않는 벽 ─────
  const wallM = W('concrete', 0.5, { tint: 0x8f8a80 });
  for (const s of [-1, 1]) {
    for (let t = -HALF; t < HALF; t += 6) {
      if (t + 3 > RZ) blk(s * (HALF + 2), 1.9, t + 3, 0.6, 3.8, 5.8, wallM, null, { collide: false });
      if (s > 0) blk(t + 3, 1.9, HALF + 2, 5.8, 3.8, 0.6, wallM, null, { collide: false });
    }
    physics.addStaticBox(s * (HALF + 2), 10, 0, 1, 10, HALF + 40);
  }
  physics.addStaticBox(0, 10, HALF + 2, HALF + 40, 10, 1);

  // ───── 맵 밖 도시 (충돌 없음 · 그림자 없음): 장벽 너머로 길 격자 + 빽빽한 건물 블록이 850m 까지 ─────
  //   하늘에서 내려다볼 때 진짜 도시처럼: 층 · 창문 무늬(드문드문 불 켜진 창) · 옥상 설비 · 무너진 윗단. 플레이 구역은 그대로
  {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g2 = cv.getContext('2d');
    const ec = document.createElement('canvas'); ec.width = ec.height = 256; const e2 = ec.getContext('2d');
    g2.fillStyle = '#8e8a84'; g2.fillRect(0, 0, 256, 256); e2.fillStyle = '#000'; e2.fillRect(0, 0, 256, 256);
    // 4층 × 4칸 (한 장 = 너비 14m · 높이 13.2m)
    for (let fl = 0; fl < 4; fl++) {
      g2.fillStyle = 'rgba(60,58,55,.35)'; g2.fillRect(0, fl * 64 + 56, 256, 8);   // 층 띠
      for (let bay = 0; bay < 4; bay++) {
        const x = bay * 64 + 12, y = fl * 64 + 14, r = rand();
        g2.fillStyle = r < 0.45 ? '#0f0e0d' : r < 0.6 ? '#46413a' : '#23272b'; g2.fillRect(x, y, 40, 34);   // 깨져 뻥 뚫린 창 · 막은 창 · 남은 유리
        if (r >= 0.45) { g2.fillStyle = 'rgba(255,255,255,.06)'; g2.fillRect(x, y, 40, 4); }
        // 그을음: 창 위로 번진 검은 자국
        if (rand() < 0.35) { const gr = g2.createLinearGradient(0, y, 0, y - 26); gr.addColorStop(0, 'rgba(20,18,16,.75)'); gr.addColorStop(1, 'rgba(20,18,16,0)'); g2.fillStyle = gr; g2.fillRect(x - 4, y - 26, 48, 26); }
        if (rand() < 0.012) { e2.fillStyle = '#ff7a2a'; e2.fillRect(x + 4, y + 14, 32, 18); }   // 아주 드물게 안에서 타는 불
      }
    }
    // 포탄 구멍: 벽이 뜯겨 나간 들쭉날쭉한 검은 구멍 + 둘레 벽돌색
    for (let i = 0; i < 7; i++) {
      const cx = rand() * 256, cy = 20 + rand() * 220, R0 = 10 + rand() * 22;
      for (const [col, k] of [['#7a5a48', 1.35], ['#0c0b0a', 1]]) {
        g2.fillStyle = col; g2.beginPath();
        for (let a = 0; a < 14; a++) { const t = a / 14 * Math.PI * 2, rr2 = R0 * k * (0.6 + rand() * 0.6); g2.lineTo(cx + Math.cos(t) * rr2, cy + Math.sin(t) * rr2 * 0.8); }
        g2.closePath(); g2.fill();
      }
    }
    g2.fillStyle = '#4c4945'; g2.fillRect(0, 0, 8, 8);   // 옥상 (UV 0,0 구석)
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
    const emap = new THREE.CanvasTexture(ec); emap.colorSpace = THREE.SRGBColorSpace; emap.wrapS = emap.wrapT = THREE.RepeatWrapping;
    const cityM = new THREE.MeshLambertMaterial({ map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 0.9 });
    // 건물 틀: 크기마다 UV 를 창문 격자에 맞춤 (윗면은 옥상 색)
    const tmpl = (w, h, d, y0 = 0) => {
      const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
      const uv = g.attributes.uv, fw = [d, d, 0, 0, w, w];
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (!fw[f]) { uv.setXY(i, 0.01, 0.99); continue; } uv.setXY(i, uv.getX(i) * fw[f] / 14, (uv.getY(i) * h + y0) / 13.2); }
      return g;
    };
    // 무너진 건물: 아래 몇 층만 남은 몸통 + 위로 얇은 벽 조각(계단처럼 깨진 윗단) · 드러난 바닥판 · 앙상한 기둥 · 매달린 바닥판
    //   멀리서 봐도 윤곽이 들쭉날쭉하고 하늘이 비쳐 보이게 (두꺼운 덩어리는 남기지 않음)
    const FH = 3.3, flat = (g) => { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.01, 0.99); return g; };
    const ruinTmpl = (w, h, d) => {
      const base = Math.max(2 * FH, Math.round(h * rr(0.18, 0.45) / FH) * FH), parts = [tmpl(w, base, d)];
      const top = h - base;
      // 벽 조각: 귀퉁이에서 두 면을 따라 (ㄱ자), 끝으로 갈수록 낮게 계단처럼 부서짐
      const nFrag = top > 8 ? 1 + (rand() < 0.6 ? 1 : 0) : (rand() < 0.6 ? 1 : 0);
      for (let f = 0; f < nFrag; f++) {
        const qx = rand() < 0.5 ? -1 : 1, qz = rand() < 0.5 ? -1 : 1, H0 = top * rr(0.45, 1);
        for (const along of ['x', 'z']) {
          const L = (along === 'x' ? w : d) * rr(0.3, 0.6), segs = 3 + Math.floor(rand() * 2), t = rr(0.5, 0.9);
          for (let k = 0; k < segs; k++) {
            const sh = Math.max(1.2, H0 * (1 - k / segs * rr(0.7, 1.1)) + rr(-1.5, 1.5)), sl = L / segs;
            const g = along === 'x' ? tmpl(sl, sh, t, base) : tmpl(t, sh, sl, base);
            const off = (k + 0.5) * sl;
            if (along === 'x') g.translate(qx * (w / 2 - off), base, qz * (d / 2 - t / 2)); else g.translate(qx * (w / 2 - t / 2), base, qz * (d / 2 - off));
            parts.push(g);
          }
        }
        // 조각 안쪽으로 드러난 바닥판 (층마다, 위로 갈수록 짧게)
        for (let y = base + FH; y < base + H0 - 1; y += FH) {
          if (rand() < 0.3) continue;
          const k2 = 1 - (y - base) / (H0 + 1), sw = w * rr(0.2, 0.45) * (0.5 + k2), sd = d * rr(0.2, 0.45) * (0.5 + k2);
          const g = flat(new THREE.BoxGeometry(sw, 0.3, sd)); g.translate(qx * (w / 2 - sw / 2), y, qz * (d / 2 - sd / 2)); parts.push(g);
        }
      }
      // 앙상한 기둥 몇 개
      for (let k = 0; k < 2 + Math.floor(rand() * 3); k++) {
        const ph = top * rr(0.1, 0.7) + 1; if (ph < 1.5) continue;
        const g = flat(new THREE.BoxGeometry(0.55, ph, 0.55)); g.translate(rr(-w / 2 + 1, w / 2 - 1), base + ph / 2, rr(-d / 2 + 1, d / 2 - 1)); parts.push(g);
      }
      // 꺾여 매달린 바닥판
      for (let k = 0; k < 2; k++) if (rand() < 0.7) {
        const sw = w * rr(0.3, 0.6), g = flat(new THREE.BoxGeometry(sw, 0.4, rr(2, 4))); g.translate(0, 0, 1.2);
        g.rotateX(rr(0.3, 0.9)); g.rotateY(rand() < 0.5 ? 0 : Math.PI); g.translate(rr(-w / 4, w / 4), base - 0.2, (rand() < 0.5 ? 1 : -1) * d / 2); parts.push(g);
      }
      // 몸통 꼭대기 잔해 턱 (평평한 지붕 선을 깸)
      for (let k = 0; k < 3; k++) { const g = flat(new THREE.BoxGeometry(rr(2, w * 0.4), rr(0.8, 2.5), rr(2, d * 0.4))); g.rotateY(rand() * 3); g.rotateX(rr(-0.25, 0.25)); g.translate(rr(-w / 3, w / 3), base + 0.4, rr(-d / 3, d / 3)); parts.push(g); }
      return mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g));
    };
    // 같은 크기라도 판마다 모양이 다르게 무너진 틀 3가지
    const RUIN_VARS = 3;
    const SIZES = [[18, 13.2, 16], [24, 19.8, 18], [16, 26.4, 16], [30, 13.2, 22], [20, 39.6, 20], [14, 9.9, 14], [26, 52.8, 22], [22, 33, 30], [36, 16.5, 28], [18, 66, 18]];
    const lists = SIZES.map(() => []), lists2 = SIZES.map(() => Array.from({ length: RUIN_VARS }, () => [])), roofs = [], ruinsT = [], mounds = [];
    const E2 = LITE ? 700 : 860, STEP = 110, STR = 18;
    const blocked = (x, z) => (Math.abs(x) < HALF + 16 && z > RZ - 6 && z < HALF + 16) || (Math.abs(z - 240) < 24 && Math.abs(x) < HALF + 50) || (z < RZ + 4 && z > RZ - 84 && Math.abs(x) < HALF + 34);   // 플레이 구역 · 강
    const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), ts = new THREE.Vector3(1, 1, 1), tp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let bx = -E2; bx < E2; bx += STEP) for (let bz = -E2; bz < E2; bz += STEP) {
      const cx = bx + STEP / 2, cz = bz + STEP / 2, dc = Math.hypot(cx, cz);
      if (dc > E2 + 40) continue;
      const B = STEP - STR;
      // 블록 안을 2×2 ~ 3×3 칸으로 나눠 건물 (바깥일수록 높고 빽빽)
      const n = dc > 520 ? 3 : 2, cell = B / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = bx + STR / 2 + (i + 0.5) * cell + rr(-3, 3), z = bz + STR / 2 + (j + 0.5) * cell + rr(-3, 3);
        if (blocked(x, z) || rand() < 0.12) continue;
        let t = Math.floor(rand() * SIZES.length); if (dc < 420 && SIZES[t][1] > 40 && rand() < 0.6) t = Math.floor(rand() * 4);
        const [w, h, d] = SIZES[t]; if (Math.max(w, d) > cell + 6) continue;
        const ry = Math.floor(rand() * 4) * Math.PI / 2, roll = rand();
        if (roll < 0.25) { mounds.push([x, z, w, d]); continue; }   // 다 무너져 잔해 더미만
        tq.setFromAxisAngle(up, ry); tp.set(x, 0, z); tm.compose(tp, tq, ts);
        const col = pick([0x9c968c, 0x8c8478, 0x7a756e, 0xa69c8c, 0x857868, 0x6e6a64, 0x928a80]);   // 그을려 칙칙한 벽
        if (h <= 20 && roll < 0.36) { lists[t].push([tm.clone(), col]); if (rand() < 0.4) ruinsT.push([x, h, z, w, d]); }   // 낮은 건물만 가끔 겉이 버팀 (옥상에 잔해)
        else lists2[t][Math.floor(rand() * RUIN_VARS)].push([tm.clone(), col]);
      }
    }
    SIZES.forEach(([w, h, d], t) => {
      for (const [L2, geo] of [[lists[t], () => tmpl(w, h, d)], ...lists2[t].map(l => [l, () => ruinTmpl(w, h, d)])]) {
        if (!L2.length) continue;
        const im = new THREE.InstancedMesh(geo(), cityM, L2.length);
        L2.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(c)); });
        im.instanceColor.needsUpdate = true; im.castShadow = false; im.receiveShadow = false; im.computeBoundingSphere(); scene.add(im);
      }
    });
    // 잔해 더미 (건물이 통째로 무너진 자리) + 길에 쏟아진 잔해 · 버려진 차 덩어리
    const MG = [];
    for (const [x, z, w, d] of mounds) for (let k = 0; k < 7; k++) {
      const g = new THREE.BoxGeometry(rr(4, w * 0.6), rr(1.5, 6), rr(4, d * 0.6)); g.rotateX(rr(-0.3, 0.3)); g.rotateZ(rr(-0.3, 0.3)); g.rotateY(rand() * 3);
      g.translate(x + rr(-w / 3, w / 3), rr(0, 1.5), z + rr(-d / 3, d / 3)); MG.push(g);
    }
    for (let i = 0; i < (LITE ? 140 : 260); i++) {
      const v = Math.round(rr(-E2, E2) / STEP) * STEP, t = rr(-E2, E2), onX = rand() < 0.5, x = onX ? t : v + rr(-6, 6), z = onX ? v + rr(-6, 6) : t;
      if (blocked(x, z) || Math.hypot(x, z) < HALF + 30) continue;
      const car = rand() < 0.3, g = car ? new THREE.BoxGeometry(1.9, 1.3, 4.3) : new THREE.BoxGeometry(rr(1.5, 5), rr(0.6, 2.2), rr(1.5, 5));
      g.rotateY(rand() * 3); if (!car) g.rotateX(rr(-0.4, 0.4)); g.translate(x, car ? 0.6 : 0.3, z); MG.push(g);
    }
    if (MG.length) { const mm = new THREE.Mesh(mergeBoxes(MG), new THREE.MeshLambertMaterial({ color: 0x5c5650 })); mm.matrixAutoUpdate = false; scene.add(mm); }
    // 멀리 피어오르는 연기 기둥 (판마다 몇 곳) — 아래는 불빛
    {
      const sc = document.createElement('canvas'); sc.width = sc.height = 64; const s2 = sc.getContext('2d');
      const gr = s2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      s2.fillStyle = gr; s2.fillRect(0, 0, 64, 64);
      const stex = new THREE.CanvasTexture(sc), smokeM = new THREE.SpriteMaterial({ map: stex, color: 0x2a2725, transparent: true, opacity: 0.32, depthWrite: false, fog: true });
      const fireM = new THREE.SpriteMaterial({ map: stex, color: 0xff6a20, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
      const cols = new THREE.Group(); cols.name = 'smokeColumns'; scene.add(cols);
      for (let c = 0; c < (LITE ? 5 : 9); c++) {
        const a = rand() * Math.PI * 2, R1 = rr(HALF + 120, E2 - 80), x = Math.cos(a) * R1, z = Math.sin(a) * R1;
        if (blocked(x, z)) continue;
        const lean = rr(-0.25, 0.25), H = rr(90, 170);
        for (let k = 0; k < 14; k++) {
          const f = k / 13, sp = new THREE.Sprite(smokeM); sp.position.set(x + lean * f * H + rr(-4, 4), 6 + f * H, z + lean * 0.5 * f * H + rr(-4, 4));
          const sz = 14 + f * 70; sp.scale.set(sz, sz, 1); cols.add(sp);
        }
        const fl = new THREE.Sprite(fireM); fl.position.set(x, 5, z); fl.scale.set(26, 16, 1); cols.add(fl);
      }
    }
    const RG = [];
    for (const [x, y, z, w, h, d] of roofs) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); RG.push(g); }
    for (const [x, y, z, w, d] of ruinsT) for (let k = 0; k < 3; k++) { const g = new THREE.BoxGeometry(rr(3, w * 0.5), rr(1, 3.5), rr(3, d * 0.5)); g.rotateY(rand() * 3); g.translate(x + rr(-w / 3, w / 3), y + 0.8, z + rr(-d / 3, d / 3)); RG.push(g); }
    const roofMesh = new THREE.Mesh(mergeBoxes(RG), new THREE.MeshLambertMaterial({ color: 0x55514c })); roofMesh.matrixAutoUpdate = false; scene.add(roofMesh);
    // 길 격자 (아스팔트 띠 + 가운데 흐린 차선)
    const RD = [];
    for (let v = -E2; v <= E2; v += STEP) {
      for (const [x0, x1] of [[-E2, -HALF - 20], [HALF + 20, E2]]) { const g = new THREE.BoxGeometry(x1 - x0, 0.1, STR); g.translate((x0 + x1) / 2, -0.02, v); RD.push(g); const g2_ = new THREE.BoxGeometry(STR, 0.1, x1 - x0); g2_.translate(v, -0.02, (x0 + x1) / 2); RD.push(g2_); }
      if (Math.abs(v) < HALF + 20) { const g = new THREE.BoxGeometry(STR, 0.1, E2 - HALF - 20); g.translate(v, -0.02, (HALF + 20 + E2) / 2); RD.push(g); const g3 = new THREE.BoxGeometry(STR, 0.1, E2 + RZ - 80); g3.translate(v, -0.02, (-E2 + RZ - 80) / 2); RD.push(g3); }
    }
    const roadM = new THREE.Mesh(mergeBoxes(RD), new THREE.MeshLambertMaterial({ color: 0x2c2c2e })); roadM.matrixAutoUpdate = false; scene.add(roadM);
    // 맵 밖 들판 → 도시 바닥 (보도 색)
  }
  // 맵 밖 땅 (실루엣 건물이 떠 보이지 않게): 맵 둘레 네 조각, 강 자리는 남쪽 조각이 강 너머부터
  const farM = new THREE.MeshLambertMaterial({ color: 0x57524b });   // 도시 보도 · 공터
  const FG = [], E = 1100, B = HALF + 20;
  const strip = (x0, x1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0); g.translate((x0 + x1) / 2, -0.52, (z0 + z1) / 2); FG.push(g); };
  strip(-E, E, B, E); strip(-E, E, -E, RZ - 74); strip(-E, -B, RZ - 74, B); strip(B, E, RZ - 74, B);
  const farGround = new THREE.Mesh(mergeBoxes(FG), farM); farGround.matrixAutoUpdate = false; farGround.receiveShadow = false; scene.add(farGround);

  // ───── 가로등 (거의 다 꺼짐: 대로에 몇 개만) ─────
  for (const [x, z, rot] of [[-14, 30, 0], [14, -40, Math.PI], [-14, -120, 0], [14, 110, Math.PI], [40, -14, Math.PI / 2], [-70, 14, -Math.PI / 2], [-130, -14, Math.PI / 2], [120, 14, -Math.PI / 2], [-14, RZ + 14, 0], [14, RZ + 14, Math.PI]]) {
    inst.add('streetLight', P.streetLight, mat4(x, 0, z, rot));
    lamps.push({ head: new THREE.Vector3(x + Math.cos(rot) * 1.65, 7.775, z - Math.sin(rot) * 1.65), shadow: false });
  }
  // 탄약 상자 (네 귀퉁이 + 가운데)
  for (const [x, z] of [[18, 18], [-150, 130], [150, -130], [-150, -150], [140, 140], [6, RZ + 10]]) {
    inst.add('ammo', P.ammoCrate, mat4(x, 0, z, rand() * 6));
    physics.addStaticBox(x, 0.3, z, 0.5, 0.3, 0.3);
    k.footprints.push({ x, z, w: 1, d: 0.6, rot: 0, c: '#e0b021' });
    interactables.push({ type: 'ammo', pos: new THREE.Vector3(x, 0.5, z) });
  }

  // ───── 인스턴싱 마무리 ─────
  if (MG.length) { const gm = new THREE.Mesh(mergeGeometries(MG), moundMat); gm.castShadow = !LITE_DEV; gm.receiveShadow = true; gm.matrixAutoUpdate = false; scene.add(gm); }
  inst.build();
  for (const b of scat.values()) {
    const im = new THREE.InstancedMesh(b.geo, b.mat, b.list.length);
    b.list.forEach(([m, c], i) => { im.setMatrixAt(i, m); if (c != null) im.setColorAt(i, new THREE.Color(c)); });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = b.geo !== rebarGeo; im.receiveShadow = true;
    im.computeBoundingSphere(); im.computeBoundingBox();
    scene.add(im);
  }

  // 작전 설정 (strike.js 가 씀): 목표 후보 · 투입·탈출 · 증원 자리
  const S = (id, title, at, targets, extra = {}) => ({ id, title, at, targets, guards: [], ...extra });
  const cfg = {
    // 판마다 뽑힌 목표 시설 섹터 + (가끔) 고가도로 위 재밍 장치
    sites: sitesOut.concat(rand() < 0.4 ? [S('jamA', '고가도로 재밍 장치 파괴', [-120, OY + 0.55, OZ], [{ p: [-120, OY + 0.55, OZ], kind: 'jammer', hp: 300 }])] : []),
    drops: [[0, 30], [-90, -40], [90, 50], [-90, 120], [90, -45], [-180, 40], [180, 30], [30, -180], [0, 150], [-40, -90]],   // 모두 대로 위
    exfil: [[0, RZ + 10], [-150, RZ + 9], [150, RZ + 9]],
    spots: (() => {
      const s = [];
      for (let t = -280; t <= 280; t += 20) { s.push([t, 0], [0, t > RZ + 8 ? t : RZ + 10]); }
      for (const v of [-180, -90, 90, 180]) for (let t = -280; t <= 280; t += 30) { s.push([v, Math.max(RZ + 10, t)], [t, v]); }
      return s.concat(spotsOpen);
    })(),
    inPlay: (x, z) => Math.abs(x) < HALF - 2 && z < HALF - 2 && z > RZ + 2,
    grid: cellsX.flatMap(([ax, bx], ci) => cellsZ.map(([az, bz], ri) => ({ ax, bx, az, bz, label: 'ABCDEF'[ci] + '-' + (6 - ri) }))),
    feat: occ,   // 굴곡 · 큰 소품 자리 (시험 · 디버그용)
    label: (x, z) => { const ci = cellsX.findIndex(([a, b]) => x >= a && x < b), ri = cellsZ.findIndex(([a, b]) => z >= a && z < b); return ci < 0 || ri < 0 ? '' : 'ABCDEF'[ci] + '-' + (6 - ri); },
  };

  const spawn = { x: 0, y: 0, z: 24, yaw: 0 };
  return {
    spawn, footprints: k.footprints, roads, interactables, dynamic: [], bound: HALF, lamps, signs: [], ground: () => 0, zone: cfg,
    // 적 병사 보관 자리 (이 맵은 좀비 전용: 병사는 맵 구석에 숨겨 둠)
    dummySpots: Array.from({ length: LITE ? 8 : 12 }, (_, i) => ({ p: [-290 + (i % 6) * 1.5, 0, 290 - Math.floor(i / 6) * 1.5], yaw: 0 })),
  };
}

function mergeBoxes(list) {
  let n = 0, ni = 0; for (const g of list) { n += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const g of list) { P.set(g.attributes.position.array, vo * 3); N.set(g.attributes.normal.array, vo * 3); const idx = g.index.array; for (let i = 0; i < idx.length; i++) I[io + i] = idx[i] + vo; vo += g.attributes.position.count; io += idx.length; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}
