// 좀비 시체 들판: 쓰러진 좀비를 '아주 싼 정적 메시'로 굳혀 오래 남김 (밟고 지나갈 수 있음)
//   · 종류마다 한 번: 몸 기하를 묶음 자세에서 격자로 뭉쳐(정점 군집) 면 수를 크게 줄인 저품질 몸을 만들어 둠
//   · 죽을 때: 그 저품질 몸만 지금 뼈 자세로 CPU 스키닝 (정점 수백~천여 개라 1ms 안팎)
//   · 시체 여러 구를 한 메시로 합침 (묶음마다 그리기 1번), 그림자 없음, 단순 재질
//   · 낮은 충돌 상자 (높이 0.4m 이하 → 자동 계단 오르기로 밟고 넘어감)
//   · 너무 많으면 가장 오래된 묶음부터 지움
import * as THREE from 'three';
import { R } from '../physics.js';
import { bakeSkinned } from './corpse.js';
import { CORPSE_GROUPS } from './ragdoll.js';

const LOW = new WeakMap();   // 원본 기하 → 저품질 기하

// 정점 군집 줄이기: cell 크기 격자 칸마다 정점 하나(뼈 가중치는 그 칸 첫 정점 것), 색은 평균
function decimate(geo, cell) {
  const P = geo.attributes.position, C = geo.attributes.color, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, idx = geo.index.array;
  const key = new Map(), rep = [], col = [], cnt = [];
  const map = new Int32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const k = Math.floor(P.getX(i) / cell) + ',' + Math.floor(P.getY(i) / cell) + ',' + Math.floor(P.getZ(i) / cell);
    let c = key.get(k);
    if (c === undefined) { c = rep.length; key.set(k, c); rep.push(i); col.push(0, 0, 0); cnt.push(0); }
    map[i] = c;
    if (C) { col[c * 3] += C.getX(i); col[c * 3 + 1] += C.getY(i); col[c * 3 + 2] += C.getZ(i); cnt[c]++; }
  }
  const tri = [], seen = new Set();
  for (let t = 0; t < idx.length; t += 3) {
    const a = map[idx[t]], b = map[idx[t + 1]], c = map[idx[t + 2]];
    if (a === b || b === c || a === c) continue;
    const s = [a, b, c].sort((x, y) => x - y).join(',');   // 같은 세 점 삼각형은 하나만
    if (seen.has(s)) continue; seen.add(s); tri.push(a, b, c);
  }
  const n = rep.length, pos = new Float32Array(n * 3), cl = new Float32Array(n * 3), si = new Float32Array(n * 4), sw = new Float32Array(n * 4);
  for (let c = 0; c < n; c++) {
    const i = rep[c];
    // 위치: 칸 안 정점들의 평균 대신 대표 정점 (뼈 가중치와 맞아야 스키닝이 자연스러움)
    pos[c * 3] = P.getX(i); pos[c * 3 + 1] = P.getY(i); pos[c * 3 + 2] = P.getZ(i);
    if (C) for (let k = 0; k < 3; k++) cl[c * 3 + k] = col[c * 3 + k] / Math.max(1, cnt[c]);
    for (let k = 0; k < 4; k++) { si[c * 4 + k] = SI.array[i * 4 + k]; sw[c * 4 + k] = SW.array[i * 4 + k]; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(tri);
  g.computeVertexNormals();
  return g;
}

export class CorpseField {
  // opts: { max: 남길 최대 수, chunk: 한 메시로 합치는 수 }
  constructor(scene, physics, { max = 200, chunk = 12 } = {}) {
    this.scene = scene; this.physics = physics; this.max = max; this.chunkN = chunk;
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.chunks = []; this.count = 0;
    this._c = new THREE.Color(); this._o = new THREE.Vector3();
  }
  low(mesh, cell) {
    const src = mesh.geometry.userData.base || mesh.geometry;   // 저면수 단계로 그리던 중이어도 원래 모델에서
    let g = LOW.get(src);
    if (!g) { g = decimate(src, cell); LOW.set(src, g); }
    return g;
  }
  // z: 쓰러짐 동작이 끝난 좀비 (Zombie). 시체를 굳혀 남김 → 좀비 객체는 바로 다시 쓸 수 있음
  add(z) {
    const body = z.body; if (!body?.isSkinnedMesh) return false;
    z.root.updateMatrixWorld(true);
    const lowGeo = this.low(body, 0.075 * z.s);
    const baked = bakeSkinned(body, lowGeo, this._o.set(0, 0, 0), this.mat, false);
    if (!baked) return false;
    const g = baked.geometry;
    // 좌우 뒤집힌 개체(scale.x < 0)는 삼각형 감기 방향을 되돌림
    if (body.matrixWorld.determinant() < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
    // 몸 색(피부 톤·변종)을 꼭짓점 색에 굳힘 + 죽어서 약간 어둡게
    const tc = z.body.material.color, k = 0.78, C = g.attributes.color;
    if (C) for (let i = 0; i < C.count; i++) C.setXYZ(i, C.getX(i) * tc.r * k, C.getY(i) * tc.g * k, C.getZ(i) * tc.b * k);
    // 밟을 수 있는 낮은 충돌 상자 (몸 방향 기준 경계)
    g.computeBoundingBox();
    const bb = g.boundingBox, yaw = z.yaw, cs = Math.cos(yaw), sn = Math.sin(yaw);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i += 3) { const x = P.getX(i), w = P.getZ(i), lx = x * cs - w * sn, lz = x * sn + w * cs; if (lx < x0) x0 = lx; if (lx > x1) x1 = lx; if (lz < z0) z0 = lz; if (lz > z1) z1 = lz; }
    let col = null;
    if (this.physics && isFinite(x0)) {
      const h = Math.min(0.4, Math.max(0.12, (bb.max.y - bb.min.y) * 0.55)), hx = Math.max(0.15, (x1 - x0) / 2 * 0.85), hz = Math.max(0.15, (z1 - z0) / 2 * 0.85);
      const lx = (x0 + x1) / 2, lz = (z0 + z1) / 2, cx = lx * cs + lz * sn, cz = -lx * sn + lz * cs;
      col = this.physics.world.createCollider(R.ColliderDesc.cuboid(hx, h / 2, hz).setTranslation(cx, bb.min.y + h / 2, cz).setRotation({ x: 0, y: Math.sin(-yaw / 2), z: 0, w: Math.cos(-yaw / 2) }).setFriction(0.8).setCollisionGroups(CORPSE_GROUPS));
    }
    // 묶음에 넣기
    let ch = this.chunks[this.chunks.length - 1];
    if (!ch || ch.geos.length >= this.chunkN) { ch = { geos: [], cols: [], mesh: null }; this.chunks.push(ch); }
    ch.geos.push(g); if (col) ch.cols.push(col);
    this.rebuild(ch);
    this.count++;
    while (this.count > this.max && this.chunks.length > 1) this.drop(this.chunks.shift());
    return true;
  }
  rebuild(ch) {
    let nv = 0, ni = 0;
    for (const g of ch.geos) { nv += g.attributes.position.count; ni += g.index.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const g of ch.geos) {
      const n = g.attributes.position.count;
      pos.set(g.attributes.position.array.subarray(0, n * 3), ov * 3);
      if (g.attributes.normal) nor.set(g.attributes.normal.array.subarray(0, n * 3), ov * 3);
      if (g.attributes.color) col.set(g.attributes.color.array.subarray(0, n * 3), ov * 3);
      const a = g.index.array; for (let i = 0; i < a.length; i++) idx[oi + i] = a[i] + ov;
      ov += n; oi += a.length;
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3));
    G.setIndex(new THREE.BufferAttribute(idx, 1)); G.computeBoundingSphere();
    if (ch.mesh) { ch.mesh.geometry.dispose(); ch.mesh.geometry = G; }
    else { ch.mesh = new THREE.Mesh(G, this.mat); ch.mesh.castShadow = false; ch.mesh.receiveShadow = true; ch.mesh.matrixAutoUpdate = false; ch.mesh.userData.dyn = true; ch.mesh.name = 'corpses'; this.scene.add(ch.mesh); }
  }
  drop(ch) {
    this.count -= ch.geos.length;
    for (const g of ch.geos) g.dispose();
    if (ch.mesh) { this.scene.remove(ch.mesh); ch.mesh.geometry.dispose(); }
    for (const c of ch.cols) this.physics.world.removeCollider(c, false);
  }
  clear() { for (const ch of this.chunks) this.drop(ch); this.chunks = []; this.count = 0; }
}
