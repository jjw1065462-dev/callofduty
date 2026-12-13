// 정적 배치: 맵을 다 지은 뒤, 움직이지 않는 작은 메시들을 "재질 + 그림자 설정 + 구역(칸)"이 같은 것끼리 한 메시로 합침
//   울타리 기둥·난간·창틀처럼 같은 재질의 작은 부품이 하나씩 그려지던 것을 칸마다 1번으로 → 그리기 호출 감소 (보급형 아이패드 CPU)
//   건드리지 않는 것: 물리로 움직이는 소품(userData.dyn), 반투명·특수 셰이더, 숨겨진 것, 큰 메시, 인스턴스·스키닝 메시
import * as THREE from 'three';
import { concat, flatKey, vcMat } from './instancer.js';

const OK_ATTR = new Set(['position', 'normal', 'uv', 'color']);
const _s = new THREE.Sphere();

export function batchStatic(scene, { cell = 32, maxVerts = 12000, maxR = 14 } = {}) {
  scene.updateMatrixWorld(true);
  const groups = new Map(), take = [];
  const visit = (o, ok) => {
    if (!o.visible || o.userData.dyn) return;   // 숨겨진 것(나중에 켜질 수 있음)·움직이는 소품 통째로 제외
    if (o.isMesh && ok && fits(o)) {
      o.geometry.boundingSphere || o.geometry.computeBoundingSphere();
      _s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (_s.radius <= maxR) {
        const m = o.material, hasC = !!o.geometry.attributes.color, fk = !hasC && flatKey(m);   // 단색은 색만 다른 것끼리도 함께
        const key = [fk || m.uuid, o.castShadow, o.receiveShadow, hasC, Math.floor(_s.center.x / cell), Math.floor(_s.center.z / cell)].join('|');
        let g = groups.get(key); if (!g) groups.set(key, g = { m: fk ? vcMat(fk) : m, fk, cast: o.castShadow, recv: o.receiveShadow, items: [] });
        g.items.push(o);
      }
    }
    for (const c of o.children) visit(c, ok && !o.isMesh);   // 메시 밑에 달린 것은 부모가 움직일 수 있으니 건드리지 않음
  };
  for (const c of scene.children) visit(c, true);
  let before = 0, after = 0;
  for (const g of groups.values()) {
    if (g.items.length < 2) continue;
    before += g.items.length; after++;
    const mesh = new THREE.Mesh(concat(g.items.map(o => [o.geometry, o.matrixWorld.clone(), g.fk ? o.material.color : null])), g.m);
    mesh.castShadow = g.cast; mesh.receiveShadow = g.recv; mesh.matrixAutoUpdate = false; mesh.userData.static = true;
    for (const o of g.items) take.push(o);
    scene.add(mesh);
  }
  for (const o of take) o.parent?.remove(o);
  return { before, after };
}

function fits(o) {
  if (o.isInstancedMesh || o.isSkinnedMesh || o.isSprite || o.userData.static || Array.isArray(o.material)) return false;
  const m = o.material, g = o.geometry;
  if (!m.isMeshStandardMaterial || m.transparent || m.alphaTest > 0 || m.side !== THREE.FrontSide) return false;
  if (o.renderOrder !== 0 || o.layers.mask !== 1 || !o.frustumCulled || o.morphTargetInfluences) return false;
  if (!g.attributes.position || g.attributes.position.count > 12000 || g.drawRange.count !== Infinity) return false;   // 상자 등의 면별 그룹은 재질이 하나면 무관
  for (const k of Object.keys(g.attributes)) if (!OK_ATTR.has(k)) return false;
  if (m.vertexColors && !g.attributes.color) return false;
  if (o.matrixWorld.determinant() === 0) return false;
  return true;
}
