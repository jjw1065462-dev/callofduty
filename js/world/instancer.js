// 같은 에셋을 여러 곳에 놓을 때: 템플릿을 재질별로 한 덩어리로 합친 뒤 InstancedMesh 로 찍어냄
// → 소품 100개라도 (재질 수 × 그림자 1벌) 만큼만 그리기 호출. 아이패드 성능용.
import * as THREE from 'three';

const Y = new THREE.Vector3(0, 1, 0);
export const mat4 = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, ry), new THREE.Vector3(sx, sy, sz));

// 그룹 안의 메시들을 재질별로 합친 지오메트리 목록으로 (그룹 원점 기준 좌표)
export function mergeByMaterial(root, swap = null) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const buckets = new Map();
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const mat = (swap && swap.get(o.material)) || o.material;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!buckets.has(mat)) buckets.set(mat, { list: [], cast: false });
    const b = buckets.get(mat); b.list.push(g); b.cast ||= o.castShadow;
  });
  return [...buckets].map(([material, b]) => ({ material, geometry: concat(b.list), cast: b.cast }));
}
function concat(geos) {
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const arr = new Float32Array(n * size); let off = 0;
    for (const g of geos) {
      const a = g.attributes[name], c = g.attributes.position.count;
      if (a) for (let i = 0; i < c; i++) for (let k = 0; k < size; k++) arr[(off + i) * size + k] = a.getComponent(i, k);
      off += c;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  out.computeBoundingSphere();
  return out;
}

// 움직이는 소품 하나 (물리로 따로 움직여야 해서 인스턴싱 대신 합친 메시)
export function mergedObject(root) {
  const g = new THREE.Group();
  for (const p of mergeByMaterial(root)) {
    const m = new THREE.Mesh(p.geometry, p.material); m.castShadow = p.cast; m.receiveShadow = true; g.add(m);
  }
  g.userData = { ...root.userData };
  return g;
}

export class Instancer {
  constructor(scene) { this.scene = scene; this.kinds = new Map(); this.drawCalls = 0; }
  // 템플릿은 키마다 한 번만 만듦 (콜라이더 크기 등을 읽을 때도 사용)
  template(key, make, opts = {}) {
    let k = this.kinds.get(key);
    if (!k) { k = { tpl: make(), list: [], shadow: opts.shadow ?? true, swap: opts.swap || null }; this.kinds.set(key, k); }
    return k;
  }
  add(key, make, matrix, opts) { const k = this.template(key, make, opts); k.list.push(matrix); return k.tpl; }
  build() {
    for (const k of this.kinds.values()) {
      if (!k.list.length) continue;
      for (const p of mergeByMaterial(k.tpl, k.swap)) {
        const im = new THREE.InstancedMesh(p.geometry, p.material, k.list.length);
        k.list.forEach((m, i) => im.setMatrixAt(i, m));
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = k.shadow && p.cast && !p.material.transparent; im.receiveShadow = true;
        im.computeBoundingSphere();
        im.matrixAutoUpdate = false; im.updateMatrix();
        this.scene.add(im); this.drawCalls++;
      }
    }
    return this.drawCalls;
  }
}
