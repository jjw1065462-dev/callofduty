// 같은 에셋을 여러 곳에 놓을 때: 템플릿을 재질별로 한 덩어리로 합친 뒤 InstancedMesh 로 찍어냄
// → 소품 100개라도 (재질 수 × 그림자 1벌) 만큼만 그리기 호출. 아이패드 성능용.
import * as THREE from 'three';

const Y = new THREE.Vector3(0, 1, 0);
export const mat4 = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, ry), new THREE.Vector3(sx, sy, sz));

// 그룹 안의 메시들을 재질별로 합친 지오메트리 목록으로 (그룹 원점 기준 좌표)
//   정점을 공유하는 인덱스 기하로 합침 (예전: 삼각형마다 정점 3개를 따로 → 메모리·정점 셰이더 2~3배)
export function mergeByMaterial(root, swap = null) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const buckets = new Map();
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const mat = (swap && swap.get(o.material)) || o.material;
    if (!buckets.has(mat)) buckets.set(mat, { list: [], cast: false });
    const b = buckets.get(mat); b.list.push([o.geometry, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)]); b.cast ||= o.castShadow;
  });
  const on = PARTS.on; PARTS.on = false; const out = [...buckets].map(([material, b]) => ({ material, geometry: concat(b.list), cast: b.cast })); PARTS.on = on; return out;
}
// 무늬 없는 단색 재질 → 같은 거칠기·금속성끼리 정점 색 재질 하나로 묶는 열쇠 (아니면 null)
//   색만 다른 단색 부품이 재질마다 따로 그려지던 것을 한 번에 (그리기 호출 감소)
const DEF_OBC = THREE.Material.prototype.onBeforeCompile;
export function flatKey(m) {
  if (!m || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.vertexColors || m.transparent || m.opacity !== 1 || m.side !== THREE.FrontSide || m.flatShading || m.wireframe) return null;
  if (m.map || m.normalMap || m.roughnessMap || m.metalnessMap || m.emissiveMap || m.alphaMap || m.aoMap || m.lightMap || m.bumpMap || m.displacementMap || m.envMap) return null;
  if (m.onBeforeCompile !== DEF_OBC || m.polygonOffset || m.alphaTest > 0 || !m.depthWrite) return null;
  if (m.emissive.r + m.emissive.g + m.emissive.b > 0 || m.envMapIntensity !== 1) return null;
  const q = (x) => (Math.round(x * 20) / 20).toFixed(2);
  return 'vc:' + q(m.roughness) + ':' + q(m.metalness);
}
const VC = new Map();
export function vcMat(key) {
  let m = VC.get(key);
  if (!m) { const [, r, mt] = key.split(':'); m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: +r, metalness: +mt }); m.name = 'flatVC'; VC.set(key, m); }
  return m;
}
// 기하 목록 → 인덱스 기하 하나. 항목: 기하 또는 [기하, 변환 행렬, 정점 색(기하에 색이 없을 때 채울 색)]
//   네 번째 값: UV 배율 (무늬 반복 크기가 다른 재질을 한 재질로 묶을 때)
//   (행렬식이 음수면 = 거울 부품 → 삼각형 방향을 되돌림)
//   PARTS.on 이면 조각마다 색인 구간 · 가운데 · 크기를 geometry.userData.parts 에 적어 둠 (보스가 그 자리만 부술 수 있게: world/wreck.js)
export const PARTS = { on: false };
const _n3 = new THREE.Matrix3(), _v = new THREE.Vector3();
export function concat(items) {
  items = items.map(it => Array.isArray(it) ? it : [it, null]);
  let nv = 0, ni = 0;
  for (const [g] of items) { const c = g.attributes.position.count; nv += c; ni += g.index ? g.index.count : c; }
  const out = new THREE.BufferGeometry();
  const hasCol = items.some(([g, , col]) => g.attributes.color || col);
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = hasCol ? new Float32Array(nv * 3).fill(1) : null;
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const pa_ = PARTS.on ? { at: new Uint32Array(items.length + 1), c: new Float32Array(items.length * 4) } : null; let pi = 0;
  let vo = 0, io = 0;
  for (const [g, m, col, us = 1] of items) {
    if (pa_) { if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere; _v.copy(s.center); if (m) _v.applyMatrix4(m); pa_.at[pi] = io; _v.toArray(pa_.c, pi * 4); pa_.c[pi++ * 4 + 3] = s.radius * (m ? m.getMaxScaleOnAxis() : 1); }
    const A = g.attributes, c = A.position.count, pa = A.position, na = A.normal, ua = A.uv, ca = A.color;
    if (m) _n3.getNormalMatrix(m);
    for (let i = 0; i < c; i++) {
      _v.fromBufferAttribute(pa, i); if (m) _v.applyMatrix4(m); _v.toArray(P, (vo + i) * 3);
      if (na) { _v.fromBufferAttribute(na, i); if (m) _v.applyMatrix3(_n3).normalize(); _v.toArray(N, (vo + i) * 3); }
      if (ua) { U[(vo + i) * 2] = ua.getX(i) * us; U[(vo + i) * 2 + 1] = ua.getY(i) * us; }
      if (C && ca) { C[(vo + i) * 3] = ca.getX(i); C[(vo + i) * 3 + 1] = ca.getY(i); C[(vo + i) * 3 + 2] = ca.getZ(i); }
      else if (C && col) { C[(vo + i) * 3] = col.r; C[(vo + i) * 3 + 1] = col.g; C[(vo + i) * 3 + 2] = col.b; }
    }
    const flip = m && m.determinant() < 0, ix = g.index, n = ix ? ix.count : c;
    for (let t = 0; t + 2 < n + 0; t += 3) {
      const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, d = ix ? ix.getX(t + 2) : t + 2;
      I[io + t] = vo + a; I[io + t + 1] = vo + (flip ? d : b); I[io + t + 2] = vo + (flip ? b : d);
    }
    vo += c; io += n;
  }
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (C) out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.setIndex(new THREE.BufferAttribute(I, 1));
  if (pa_) { pa_.at[pi] = io; out.userData.parts = pa_; }
  out.computeBoundingSphere();
  return out;
}

// 재질의 평균색 (텍스처가 있으면 그 평균을 곱함). 멀리서 보는 물체를 한 재질로 합칠 때 사용
const avgCache = new WeakMap();
export function avgColor(m) {
  if (avgCache.has(m)) return avgCache.get(m);
  const c = m.color ? m.color.clone() : new THREE.Color(1, 1, 1);
  const img = m.map && m.map.image;
  if (img && (img.width || img.naturalWidth) > 1) {   // 1×1 = 이미 GPU로 올리고 버린 그림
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
    const g = o.geometry.clone();
    const c = avgColor(o.material), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push([g, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)]);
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
  constructor(scene, cell = 0) { this.scene = scene; this.kinds = new Map(); this.drawCalls = 0; this.cell = cell; this.tall = 0; this.near = 0; }   // tall > 0: 이보다 높은 물건은 따로 묶음 (낮은 것만 멀리서 숨길 수 있게)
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
      const ht = this.tall ? new THREE.Box3().setFromObject(k.tpl).max.y > this.tall : false;
      for (const p of mergeByMaterial(k.tpl, k.swap)) {
        p.geometry.computeBoundingSphere();
        // 아주 작은 소품은 그림자를 생략 (그림자 패스 비용 절약)
        const cast = k.shadow && p.cast && !p.material.transparent && p.geometry.boundingSphere.radius > 0.5;
        const fk = !p.geometry.attributes.color && flatKey(p.material);   // 단색 → 정점 색 재질로 묶음
        const base = (fk || p.material.uuid) + (cast ? ':s' : '') + (ht ? ':t' : '');
        if (!groups.has(base)) groups.set(base, { material: fk ? vcMat(fk) : p.material, cast, items: [], verts: 0, low: this.tall && !ht });
        const G = groups.get(base);
        for (const m of k.list) { G.items.push([p.geometry, m, fk ? p.material.color : null]); G.verts += p.geometry.attributes.position.count; }
      }
    }
    // 칸 나누기는 무거운 재질만: 가벼운 재질은 맵 전체를 한 덩어리로 (칸×재질만큼 그리기 호출이 불어나는 것 방지)
    const out = [];
    for (const G of groups.values()) {
      if (!this.cell || G.verts < 24000) { out.push({ material: G.material, cast: G.cast, list: G.items, low: G.low }); continue; }
      const cells = new Map();
      for (const it of G.items) {
        const e = it[1].elements, key = Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(it);   // 색까지 그대로
      }
      for (const list of cells.values()) out.push({ material: G.material, cast: G.cast, list, low: G.low });
    }
    for (const g of out) {
      const mesh = new THREE.Mesh(concat(g.list), g.material);
      mesh.castShadow = g.cast; mesh.receiveShadow = true; mesh.userData.static = true;   // 움직이지 않는 배경 (CPU 사본을 버려도 됨)
      if (g.low && this.near) mesh.userData.near = this.near;   // 낮은 소품: 이 거리 밖에서는 안 그림
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      this.scene.add(mesh); this.drawCalls++;
    }
    return this.drawCalls;
  }

}
