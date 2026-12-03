// 모듈형 블록 도우미: 실제 크기(미터)에 맞춰 텍스처가 반복되도록 UV를 조정
import * as THREE from 'three';

export function boxGeo(w, h, d, m) {
  const g = new THREE.BoxGeometry(w, h, d);
  const ms = Array.isArray(m) ? m : [m, m, m, m, m, m];
  const uv = g.attributes.uv;
  // 면 순서: +x, -x, +y, -y, +z, -z (각 4개 정점)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    if (ms[f].noRepeat) continue;
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * dims[f][0] / ms[f].u, uv.getY(k) * dims[f][1] / ms[f].v);
    }
  }
  return g;
}

export class Kit {
  constructor(scene, physics, M) {
    this.scene = scene; this.physics = physics; this.M = M;
    this.footprints = []; // 미니맵용 {x, z, w, d, rot, c}
  }
  // 정적 박스 (충돌 포함). (x, y, z)는 바닥 중앙 기준
  box(x, y, z, w, h, d, mat, { rot = 0, collide = true, shadow = true, map = null, receive = true } = {}) {
    const res = v => (typeof v === 'string' ? this.M[v] : v);
    const m = Array.isArray(mat) ? mat.map(res) : res(mat);
    const mesh = new THREE.Mesh(boxGeo(w, h, d, m), Array.isArray(m) ? m.map(v => v.mat) : m.mat);
    mesh.position.set(x, y + h / 2, z); mesh.rotation.y = rot;
    mesh.castShadow = shadow; mesh.receiveShadow = receive;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    this.scene.add(mesh);
    if (collide) this.physics.addStaticBox(x, y + h / 2, z, w / 2, h / 2, d / 2, rot);
    if (map) this.footprints.push({ x, z, w, d, rot, c: map });
    return mesh;
  }
  // 여러 재질이 섞인 장식 박스 (충돌 없음, 그룹에 추가)
  part(group, x, y, z, w, h, d, mat, rx = 0, ry = 0, rz = 0) {
    const m = typeof mat === 'string' ? this.M[mat] : mat;
    const mesh = new THREE.Mesh(boxGeo(w, h, d, m), m.mat);
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh); return mesh;
  }
  cyl(group, x, y, z, rt, rb, h, mat, seg = 12, rx = 0, rz = 0) {
    const m = typeof mat === 'string' ? this.M[mat] : mat;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m.mat);
    mesh.position.set(x, y, z); mesh.rotation.set(rx, 0, rz);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh); return mesh;
  }
  // 두 점을 잇는 원기둥 (난간, 파이프)
  rod(group, a, b, r, mat) {
    const m = typeof mat === 'string' ? this.M[mat] : mat;
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), m.mat);
    mesh.position.copy(A).add(B).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    mesh.castShadow = true; group.add(mesh); return mesh;
  }
  group(x, y, z, rot = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot;
    this.scene.add(g); return g;
  }
  freeze(g) { g.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); g.updateMatrixWorld(true); }
}
