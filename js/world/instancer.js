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
    const mw = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    g.applyMatrix4(mw);
    if (mw.determinant() < 0) flipWinding(g); // 거울(음수 크기) 부품은 삼각형 방향이 뒤집혀 안 보이므로 되돌림
    if (!buckets.has(mat)) buckets.set(mat, { list: [], cast: false });
    const b = buckets.get(mat); b.list.push(g); b.cast ||= o.castShadow;
  });
  return [...buckets].map(([material, b]) => ({ material, geometry: concat(b.list), cast: b.cast }));
}
function flipWinding(g) {
  for (const a of Object.values(g.attributes)) {
    const n = a.itemSize, arr = a.array;
    for (let t = 0; t + 2 < a.count; t += 3) for (let k = 0; k < n; k++) {
      const i1 = (t + 1) * n + k, i2 = (t + 2) * n + k, v = arr[i1]; arr[i1] = arr[i2]; arr[i2] = v;
    }
  }
}
function concat(geos) {
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
    if (name === 'color' && !geos.some(g => g.attributes.color)) continue;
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

// 재질의 평균색 (텍스처가 있으면 그 평균을 곱함). 멀리서 보는 물체를 한 재질로 합칠 때 사용
const avgCache = new WeakMap();
export function avgColor(m) {
  if (avgCache.has(m)) return avgCache.get(m);
  const c = m.color ? m.color.clone() : new THREE.Color(1, 1, 1);
  const img = m.map && m.map.image;
  if (img && (img.width || img.naturalWidth)) {
    try {
      const cv = document.createElement('canvas'); cv.width = cv.height = 16;
      const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, 16, 16);
      const d = x.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4 * 255;
      c.multiply(new THREE.Color().setRGB(r / n, g / n, b / n, THREE.SRGBColorSpace));
    } catch (e) { /* 그리기 불가 */ }
  }
  avgCache.set(m, c); return c;
}
// 그룹 전체를 평균색(정점 색) 메시 하나로: 그리기 호출 1번
export function flatMerged(root, { rough = 0.55, metal = 0.3 } = {}) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), geos = [];
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.transparent) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const c = avgColor(o.material), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g);
  });
  const m = new THREE.Mesh(concat(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal }));
  m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.userData = { ...root.userData };
  return g;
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
  // cell > 0: 그 크기(m)의 바둑판 칸마다 따로 합침 → 넓은 맵에서 화면 밖 칸은 통째로 안 그림 (그리기 호출은 조금 늘어남)
  constructor(scene, cell = 0) { this.scene = scene; this.kinds = new Map(); this.drawCalls = 0; this.cell = cell; }
  // 템플릿은 키마다 한 번만 만듦 (콜라이더 크기 등을 읽을 때도 사용)
  template(key, make, opts = {}) {
    let k = this.kinds.get(key);
    if (!k) { k = { tpl: make(), list: [], shadow: opts.shadow ?? true, swap: opts.swap || null }; this.kinds.set(key, k); }
    return k;
  }
  add(key, make, matrix, opts) { const k = this.template(key, make, opts); k.list.push(matrix); return k.tpl; }
  // 움직이지 않는 배경이라 재질(+그림자 여부)이 같은 것끼리 위치를 구워서 메시 하나로 합침
  // → 그리기 호출이 '모델 종류 × 재질'에서 '재질 수'로 줄어듦 (아이패드 성능)
  build() {
    const groups = new Map();
    for (const k of this.kinds.values()) {
      if (!k.list.length) continue;
      for (const p of mergeByMaterial(k.tpl, k.swap)) {
        p.geometry.computeBoundingSphere();
        // 아주 작은 소품은 그림자를 생략 (그림자 패스 비용 절약)
        const cast = k.shadow && p.cast && !p.material.transparent && p.geometry.boundingSphere.radius > 0.5;
        const base = p.material.uuid + (cast ? ':s' : '');
        if (!groups.has(base)) groups.set(base, { material: p.material, cast, items: [], verts: 0 });
        const G = groups.get(base);
        for (const m of k.list) { G.items.push([p.geometry, m]); G.verts += p.geometry.attributes.position.count; }
      }
    }
    // 칸 나누기는 무거운 재질만: 가벼운 재질은 맵 전체를 한 덩어리로 (칸×재질만큼 그리기 호출이 불어나는 것 방지)
    const out = [];
    for (const G of groups.values()) {
      if (!this.cell || G.verts < 24000) { out.push({ material: G.material, cast: G.cast, list: G.items.map(([g, m]) => g.clone().applyMatrix4(m)) }); continue; }
      const cells = new Map();
      for (const [g, m] of G.items) {
        const e = m.elements, key = Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(g.clone().applyMatrix4(m));
      }
      for (const list of cells.values()) out.push({ material: G.material, cast: G.cast, list });
    }
    for (const g of out) {
      const mesh = new THREE.Mesh(concat(g.list), g.material);
      mesh.castShadow = g.cast; mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      this.scene.add(mesh); this.drawCalls++;
    }
    return this.drawCalls;
  }

}
