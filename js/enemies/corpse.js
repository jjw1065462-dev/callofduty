// 굳은 시체: 병사 객체를 다시 써야 할 때(새로 투입·되살아남) 쓰러진 몸을 지금 자세 그대로 정적 메시로 남김
//   스키닝을 CPU에서 한 번 계산(뼈마다 행렬을 미리 곱해 두고 정점마다 4개 가중 합) → 래그돌·뼈 없이 그리기만 함
//   옷·피부는 가까이/멀리 두 단계(THREE.LOD), 구멍 속 해부·절단면·상처 자국·떨어진 조각·총은 그대로 옮김
import * as THREE from 'three';
import { growMaterial } from '../fx/wounds.js';

const GET = ['getX', 'getY', 'getZ', 'getW'];
const KEEP = ['uv', 'uv1', 'color', 'aL', 'gid'];

// 스키닝 메시 → 정적 메시 (쓰인 정점만, 위치는 origin 기준). bind: 원래 정점 좌표를 aBind 로 남김(구멍·절단 셰이더용)
export function bakeSkinned(mesh, geo, origin, mat, bind) {
  const idx = geo.index; if (!idx) return null;
  const dr = geo.drawRange, s0 = dr.start, s1 = Math.min(idx.count, dr.count === Infinity ? idx.count : s0 + dr.count);
  if (s1 - s0 < 3) return null;
  const map = new Map(), verts = [], ni = new Uint32Array(s1 - s0);
  const ia = idx.array;
  for (let i = s0; i < s1; i++) { const o = ia[i]; let j = map.get(o); if (j === undefined) { j = verts.length; map.set(o, j); verts.push(o); } ni[i - s0] = j; }
  // 뼈마다: (origin 기준) · 메시 월드 · 묶음 역 · 뼈 월드 · 뼈 역 · 묶음
  const sk = mesh.skeleton, A = new THREE.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z).multiply(mesh.matrixWorld).multiply(mesh.bindMatrixInverse);
  const K = sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(A, b.matrixWorld).multiply(sk.boneInverses[i]).multiply(mesh.bindMatrix).elements);
  const P = geo.attributes.position, N = geo.attributes.normal, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
  const n = verts.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), bnd = bind ? new Float32Array(n * 3) : null;
  for (let k = 0; k < n; k++) {
    const o = verts[k], x = P.getX(o), y = P.getY(o), z = P.getZ(o);
    const nx = N ? N.getX(o) : 0, ny = N ? N.getY(o) : 1, nz = N ? N.getZ(o) : 0;
    let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;
    for (let c = 0; c < 4; c++) {
      const w = SW[GET[c]](o); if (w === 0) continue;
      const e = K[SI[GET[c]](o)];
      px += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); py += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); pz += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
      qx += w * (e[0] * nx + e[4] * ny + e[8] * nz); qy += w * (e[1] * nx + e[5] * ny + e[9] * nz); qz += w * (e[2] * nx + e[6] * ny + e[10] * nz);
    }
    const ql = Math.hypot(qx, qy, qz) || 1;
    pos[k * 3] = px; pos[k * 3 + 1] = py; pos[k * 3 + 2] = pz;
    nor[k * 3] = qx / ql; nor[k * 3 + 1] = qy / ql; nor[k * 3 + 2] = qz / ql;
    if (bnd) { bnd[k * 3] = x; bnd[k * 3 + 1] = y; bnd[k * 3 + 2] = z; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (bnd) g.setAttribute('aBind', new THREE.BufferAttribute(bnd, 3));
  for (const key of KEEP) {
    const a = geo.attributes[key]; if (!a) continue;
    const sz = a.itemSize, Arr = a.isInterleavedBufferAttribute ? Float32Array : a.array.constructor, arr = new Arr(n * sz);
    if (!a.isInterleavedBufferAttribute) { const src = a.array; for (let j = 0; j < n; j++) for (let c = 0; c < sz; c++) arr[j * sz + c] = src[verts[j] * sz + c]; }
    else for (let j = 0; j < n; j++) for (let c = 0; c < sz; c++) arr[j * sz + c] = a[GET[c]](verts[j]);
    g.setAttribute(key, new THREE.BufferAttribute(arr, sz, a.isInterleavedBufferAttribute ? false : a.normalized));
  }
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(ni) : ni, 1));
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = mesh.castShadow; m.receiveShadow = true; m.name = mesh.name;
  return m;
}

// 병사 s 의 쓰러진 몸 → { group, geos(버릴 때 정리할 기하) }
export function freezeCorpse(s, lodDist = 16) {
  s.root.updateMatrixWorld(true);
  const origin = (s.ragdoll ? s.ragdoll.center() : s.root.position).clone();
  const grp = new THREE.Group(); grp.name = 'corpse'; grp.position.copy(origin);
  const geos = [], gore = s.gore;
  const shown = (o) => { for (let p = o; p && p !== s.root; p = p.parent) if (!p.visible) return false; return true; };
  const worn = new Map((gore?.worn || []).map(e => [e.m, e]));
  const near = new THREE.Group(), far = new THREE.Group();
  const add = (m, to) => { if (m) { geos.push(m.geometry); to.add(m); } };
  const skinned = [], rigid = [];
  s.root.traverse(o => {
    if (!o.isMesh || !shown(o) || o.name === 'hit' || o === s.ring || o === gore?.probe) return;
    (o.isSkinnedMesh ? skinned : rigid).push(o);
  });
  for (const o of skinned) {
    const { mat, bind } = gore ? gore.frozenMat(o) : { mat: o.material, bind: false };
    const e = worn.get(o);
    if (e) {
      // 옷·피부: 가까이는 중간 단계, 멀리는 가장 낮은 단계
      const L = e.cutLods || e.lods, cur = Math.max(0, L.indexOf(o.geometry));
      const g1 = L[Math.min(L.length - 1, Math.max(1, cur))], g2 = L[L.length - 1];
      add(bakeSkinned(o, g1, origin, mat, bind), near);
      if (g2 !== g1) add(bakeSkinned(o, g2, origin, mat, bind), far); else far.add(near.children[near.children.length - 1].clone());
    } else add(bakeSkinned(o, o.geometry, origin, mat, bind), grp);
  }
  if (far.children.length) {
    const lod = new THREE.LOD(); lod.addLevel(near, 0); lod.addLevel(far, lodDist); grp.add(lod);
  } else grp.add(near);
  // 뼈에 붙은 정적 메시 (상처 자국, 예전 절단면): 월드 자세로 굳힘
  const inv = new THREE.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z);
  for (const o of rigid) {
    const g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); g.computeBoundingSphere();
    let mat = o.material;
    if (mat.userData?.grow) { const v = mat.userData.grow.value; mat = growMaterial(mat); mat.userData.grow.value = v; }
    const m = new THREE.Mesh(g, mat); m.renderOrder = o.renderOrder; m.receiveShadow = true; m.castShadow = o.castShadow;
    add(m, grp);
  }
  // 떨어진 조각: 물리 몸을 빼고 그대로 옮김
  for (const gb of s.gibs || []) {
    s.physics?.world.removeRigidBody(gb.body);
    gb.mesh.updateMatrixWorld(true); grp.updateMatrixWorld(true); grp.attach(gb.mesh);
    if (gb.own) gb.mesh.traverse(o => { if (o.geometry) geos.push(o.geometry); });
  }
  s.gibs = [];
  // 떨어진 총 (모양·재질은 함께 씀, 총구 불꽃은 뺌)
  if (s.rifle.visible && s.rifle.parent && s.rifle.parent !== s.body) {
    s.rifle.updateMatrixWorld(true);
    const r = s.rifle.clone(); r.traverse(o => { if (o.isSprite) o.visible = false; });
    r.matrix.copy(s.rifle.matrixWorld).premultiply(inv); r.matrix.decompose(r.position, r.quaternion, r.scale);
    grp.add(r);
  }
  grp.updateMatrixWorld(true);
  grp.traverse(o => { if (!o.isLOD) o.matrixAutoUpdate = false; });
  grp.matrixAutoUpdate = false;
  return { group: grp, geos, at: origin };
}

export function disposeCorpse(c) {
  c.group.parent?.remove(c.group);
  for (const g of c.geos) g.dispose();   // 재질은 셰이더 프로그램을 함께 쓰므로 그냥 둠
}
