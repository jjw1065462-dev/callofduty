// 총상: 판정 상자(보이지 않음)가 아니라 실제 몸 표면(스킨 메시)에 맞은 점을 찾고,
// 그 표면을 감싸는 데칼 조각을 만들어 맞은 뼈에 붙임 → 피가 공중에 뜨지 않음.
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const _ray = new THREE.Ray(), _a = V(), _b = V(), _c = V(), _n = V(), _hit = V(), _e1 = V(), _e2 = V();

// 삼각형을 "가장 크게 묶인 뼈"별로 나눠 둠 (템플릿당 한 번)
// keep(geometry, 정점번호): 이 병사에게 보이는 부위인지 (꺼진 부위 — 예: 안 멘 배낭 — 에는 총상을 붙이지 않음)
export function buildTriIndex(skins, keep = null) {
  return skins.map((m) => {
    const g = m.geometry, idx = g.index.array, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const main = new Int32Array(si.count);
    for (let v = 0; v < si.count; v++) {
      let best = 0, bw = -1;
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; best = si.getComponent(v, k); } }
      main[v] = best;
    }
    const lists = new Map();
    for (let t = 0; t < idx.length; t += 3) {
      if (keep && !keep(g, idx[t])) continue;
      const b = main[idx[t]];
      if (!lists.has(b)) lists.set(b, []);
      lists.get(b).push(t);
    }
    for (const [k, l] of lists) lists.set(k, Int32Array.from(l));
    lists.idx = idx;   // 면 목록을 만든 그물 (거리별 저면수 단계로 geometry 가 바뀌어도 이것 기준)
    return lists;
  });
}

// 뼈 묶음에 속한 삼각형들의 현재(애니메이션·래그돌 적용) 월드 좌표를 모음
export function gatherSurface(skins, triIndex, bones) {
  const tris = [];
  skins.forEach((m, mi) => {
    const lists = triIndex[mi], idx = lists.idx || m.geometry.index.array, cache = new Map();
    const vert = (i) => {
      let p = cache.get(i);
      if (!p) { p = m.getVertexPosition(i, V()).applyMatrix4(m.matrixWorld); cache.set(i, p); }
      return p;
    };
    for (const b of bones) {
      const l = lists.get(b); if (!l) continue;
      for (const t of l) tris.push(vert(idx[t]), vert(idx[t + 1]), vert(idx[t + 2]));
    }
  });
  return tris;
}

// 광선과 가장 가까운(또는 가장 먼) 표면 교점. far=true면 총알이 빠져나가는 쪽
export function raySurface(tris, origin, dir, maxT, far = false) {
  _ray.set(origin, dir);
  let best = far ? -1 : Infinity, bi = -1;
  for (let i = 0; i < tris.length; i += 3) {
    if (!_ray.intersectTriangle(tris[i], tris[i + 1], tris[i + 2], false, _hit)) continue;
    const t = _hit.sub(origin).dot(dir);
    if (t < 0 || t > maxT) continue;
    if (far ? t > best : t < best) { best = t; bi = i; }
  }
  if (bi < 0) return null;
  const n = _e1.subVectors(tris[bi + 1], tris[bi]).cross(_e2.subVectors(tris[bi + 2], tris[bi])).normalize().clone();
  if (n.dot(dir) * (far ? -1 : 1) > 0) n.negate();   // 바깥을 향하게
  return { point: origin.clone().addScaledVector(dir, best), normal: n };
}

// 표면을 감싸는 데칼 조각 (상자 투영 + 삼각형 자르기). 결과 좌표는 월드 기준
const _m = new THREE.Matrix4(), _mi = new THREE.Matrix4(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
export function projectDecal(tris, point, normal, size, spin = 0) {
  // 투영 상자 방향: z = 표면 바깥, y = 화면 위(흘러내림이 아래로 가게)
  const z = normal.clone().normalize();
  let up = _up.clone().addScaledVector(z, -z.dot(_up));
  if (up.lengthSq() < 1e-4) up.set(0, 0, 1).addScaledVector(z, -z.z);
  up.normalize().applyAxisAngle(z, spin);
  const x = V().crossVectors(up, z).normalize();
  _m.makeBasis(x, up, z).setPosition(point);
  _mi.copy(_m).invert();
  const sx = size, sy = size * 1.25, sz = size * 0.9;
  const pos = [], uv = [], nor = [];
  const local = (p) => { const l = p.clone().applyMatrix4(_mi); l.x /= sx; l.y /= sy; l.z /= sz; return l; };
  const out = (l) => {
    const w = new THREE.Vector3(l.x * sx, l.y * sy, l.z * sz).applyMatrix4(_m).addScaledVector(z, 0.0035);
    pos.push(w.x, w.y, w.z); uv.push(l.x + 0.5, l.y + 0.5); nor.push(z.x, z.y, z.z);
  };
  const clip = (poly, axis, s) => { // s·axis <= 0.5 인 쪽만 남김
    const res = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const da = s * a.getComponent(axis) - 0.5, db = s * b.getComponent(axis) - 0.5;
      if (da <= 0) res.push(a);
      if ((da <= 0) !== (db <= 0)) res.push(a.clone().lerp(b, da / (da - db)));
    }
    return res;
  };
  for (let i = 0; i < tris.length; i += 3) {
    const A = tris[i], B = tris[i + 1], C = tris[i + 2];
    // 바깥을 향한 면만 (등 뒤쪽 면에 피가 비치지 않게)
    _n.subVectors(B, A).cross(_c.subVectors(C, A));
    const ln = _n.length(); if (ln < 1e-10) continue;
    if (_n.dot(z) / ln < 0.25) continue;
    _a.copy(A).sub(point); if (_a.lengthSq() > size * size * 4) { _b.copy(B).sub(point); if (_b.lengthSq() > size * size * 4) { _c.copy(C).sub(point); if (_c.lengthSq() > size * size * 4) continue; } }
    let poly = [local(A), local(B), local(C)];
    for (let ax = 0; ax < 3 && poly.length; ax++) { poly = clip(poly, ax, 1); if (poly.length) poly = clip(poly, ax, -1); }
    for (let k = 1; k + 1 < poly.length; k++) { out(poly[0]); out(poly[k]); out(poly[k + 1]); }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// 상처마다 번지는 정도(grow)를 따로 주는 재질: 같은 셰이더를 공유하고 uniform만 다름
export function growMaterial(base) {
  const m = base.clone(); m.roughness = 0.14; m.envMapIntensity = 1.4;
  const grow = { value: 0.35 };
  m.userData.grow = grow;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrow = grow;
    sh.fragmentShader = 'uniform float uGrow;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      `vec2 gUv = 0.5 + (vMapUv - 0.5) / uGrow;
       vec4 sampledDiffuseColor = texture2D( map, clamp(gUv, 0.0, 1.0) );
       if (gUv.x < 0.0 || gUv.y < 0.0 || gUv.x > 1.0 || gUv.y > 1.0) sampledDiffuseColor.a = 0.0;
       diffuseColor *= sampledDiffuseColor;`);
  };
  m.customProgramCacheKey = () => 'woundGrow';
  return m;
}
