// 총상: 판정 상자(보이지 않음)가 아니라 실제 몸 표면(스킨 메시)에 맞은 점을 찾고,
// 그 표면을 감싸는 데칼 조각을 만들어 맞은 뼈에 붙임 → 피가 공중에 뜨지 않음.
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const _ray = new THREE.Ray(), _a = V(), _b = V(), _c = V(), _n = V(), _hit = V(), _e1 = V(), _e2 = V();

// 삼각형을 "가장 크게 묶인 뼈"별로 나눠 둠 (템플릿당 한 번)
// keep(geometry, 정점번호): 이 병사에게 보이는 부위인지 (꺼진 부위 — 예: 안 멘 배낭 — 에는 총상을 붙이지 않음)
// 같은 그물(geometry)을 쓰는 병사끼리 면 목록·중심·격자를 공유 (병사마다 새로 만들면 첫 피격 때 수십 ms 멈칫)
// keep 이 있으면 병사별로 "보이는 면" 표시(mask)만 따로 둠
const _shared = new WeakMap();
export function buildTriIndex(skins, keep = null) {
  return skins.map((m) => {
    const g = m.geometry;
    let lists = _shared.get(g);
    if (!lists) {
      const idx = g.index.array, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      const main = new Int32Array(si.count);
      for (let v = 0; v < si.count; v++) {
        let best = 0, bw = -1;
        for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; best = si.getComponent(v, k); } }
        main[v] = best;
      }
      lists = new Map();
      for (let t = 0; t < idx.length; t += 3) {
        const b = main[idx[t]];
        if (!lists.has(b)) lists.set(b, []);
        lists.get(b).push(t);
      }
      for (const [k, l] of lists) lists.set(k, Int32Array.from(l));
      lists.idx = idx;   // 면 목록을 만든 그물 (거리별 저면수 단계로 geometry 가 바뀌어도 이것 기준)
      _shared.set(g, lists);
    }
    if (!keep) return lists;
    const idx = lists.idx, mask = new Uint8Array(idx.length / 3);
    for (let t = 0; t < idx.length; t += 3) mask[t / 3] = keep(g, idx[t]) ? 1 : 0;
    return { base: lists, mask };
  });
}

// 뼈 묶음에 속한 삼각형들의 현재(애니메이션·래그돌 적용) 월드 좌표를 모음
// near = { o, d, r, len }: 광선(o→d, 길이 len) 에서 r 안쪽 삼각형만 — 먼저 각 삼각형 중심을 "주 뼈 하나"로만 옮겨 걸러낸 뒤,
//   남은 것만 정확히 스킨 계산 (몸 전체 수만 개 정점을 매번 스킨하던 것이 총 맞을 때 끊김의 원인이었음)
const _M = new THREE.Matrix4(), _Mi = new THREE.Matrix4(), _cp = V(), _rel = V(), _ob = V(), _eb = V(), _db = V();
function centroids(m, lists, b) {
  const C = lists.cent ??= new Map();
  let a = C.get(b); if (a) return a;
  const l = lists.get(b), idx = lists.idx || m.geometry.index.array, P = m.geometry.attributes.position;
  a = new Float32Array(l.length * 3);
  for (let j = 0; j < l.length; j++) {
    const t = l[j];
    for (let k = 0; k < 3; k++) { const v = idx[t + k]; a[j * 3] += P.getX(v) / 3; a[j * 3 + 1] += P.getY(v) / 3; a[j * 3 + 2] += P.getZ(v) / 3; }
  }
  // 묶음 전체를 감싸는 구 (중심 x,y,z, 반지름) → 광선에서 먼 뼈 묶음은 통째로 건너뜀
  let cx = 0, cy = 0, cz = 0, rr = 0; const n = l.length || 1;
  for (let j = 0; j < l.length; j++) { cx += a[j * 3] / n; cy += a[j * 3 + 1] / n; cz += a[j * 3 + 2] / n; }
  for (let j = 0; j < l.length; j++) rr = Math.max(rr, (a[j * 3] - cx) ** 2 + (a[j * 3 + 1] - cy) ** 2 + (a[j * 3 + 2] - cz) ** 2);
  a.sph = [cx, cy, cz, Math.sqrt(rr)];
  C.set(b, a); return a;
}
const KEY = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
// 묶음 좌표의 삼각형 중심을 정육면체 칸으로 나눔 (칸 크기는 처음 쓸 때 정함)
function gridOf(c, need) {
  if (c.grid && c.cell >= need) return c.grid;   // 병사마다 체격(뼈 크기)이 달라도 넉넉한 칸이면 다시 만들지 않음
  const cell = Math.max(need * 1.3, c.cell || 0);
  const g = new Map();
  for (let j = 0; j < c.length / 3; j++) {
    const k = KEY(Math.floor(c[j * 3] / cell), Math.floor(c[j * 3 + 1] / cell), Math.floor(c[j * 3 + 2] / cell));
    let a = g.get(k); if (!a) g.set(k, a = []); a.push(j);
  }
  c.grid = g; c.cell = cell; return g;
}
const _seen = new Set();
export function gatherSurface(skins, triIndex, bones, near = null) {
  const tris = [];
  skins.forEach((m, mi) => {
    const ent = triIndex[mi], lists = ent.base || ent, mask = ent.mask, idx = lists.idx || m.geometry.index.array, cache = new Map();
    const sk = m.skeleton;
    const push = (t) => { if (!mask || mask[t / 3]) tris.push(vert(idx[t]), vert(idx[t + 1]), vert(idx[t + 2])); };
    const vert = (i) => {
      let p = cache.get(i);
      if (!p) { p = m.getVertexPosition(i, V()).applyMatrix4(m.matrixWorld); cache.set(i, p); }
      return p;
    };
    for (const b of bones) {
      const l = lists.get(b); if (!l) continue;
      if (!near || !sk?.bones[b]) { for (const t of l) push(t); continue; }
      // 대략 위치: 월드 ← (메시) ← 묶음 역 ← 뼈 월드 × 뼈 역 ← 묶음
      _M.multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(sk.bones[b].matrixWorld).multiply(sk.boneInverses[b]).multiply(m.bindMatrix);
      const c = centroids(m, lists, b), e = _M.elements;
      if (near.warm) { gridOf(c, 0.25 * Math.hypot(e[0], e[1], e[2])); continue; }   // 미리 만들기만
      { const [x, y, z, rad] = c.sph, sc = Math.hypot(e[0], e[1], e[2]), R = near.r + rad * sc;
        _cp.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        _rel.subVectors(_cp, near.o); const along = _rel.dot(near.d);
        if (along < -R || along > near.len + R || _rel.lengthSq() - along * along > R * R) continue; }
      // 광선을 묶음 좌표로 옮겨, 그 줄을 따라 지나는 칸(앞뒤·옆 1칸)의 삼각형만 검사
      _Mi.copy(_M).invert();
      _ob.copy(near.o).applyMatrix4(_Mi); _eb.copy(near.o).add(near.d).applyMatrix4(_Mi);
      const k = _ob.distanceTo(_eb); if (k < 1e-9) continue;   // 월드 1m → 묶음 좌표 길이
      _db.subVectors(_eb, _ob).divideScalar(k);
      const lenb = near.len * k, rb = near.r * k, rb2 = rb * rb;   // len 0 이면 점 둘레 구
      const grid = gridOf(c, Math.max(2 * rb, 1e-4));
      // 칸이 넉넉하면 듬성듬성 걸어도 됨: 표본점 ±1칸 안에 줄에서 rb 이내 점이 모두 들어오도록 보폭 = 2(칸 − rb)
      const cl = c.cell, st = Math.max(2 * (cl - rb), rb * 0.5), steps = Math.ceil(lenb / st);
      _seen.clear();
      for (let s = 0; s <= steps; s++) {
        const u = Math.min(lenb, s * st);
        const ix = Math.floor((_ob.x + _db.x * u) / cl), iy = Math.floor((_ob.y + _db.y * u) / cl), iz = Math.floor((_ob.z + _db.z * u) / cl);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
          const key = KEY(ix + dx, iy + dy, iz + dz);
          if (_seen.has(key)) continue; _seen.add(key);
          const js = grid.get(key); if (!js) continue;
          for (const j of js) {
            const rx = c[j * 3] - _ob.x, ry = c[j * 3 + 1] - _ob.y, rz = c[j * 3 + 2] - _ob.z;
            const along = rx * _db.x + ry * _db.y + rz * _db.z;
            if (along < -rb || along > lenb + rb) continue;
            if (rx * rx + ry * ry + rz * rz - along * along > rb2) continue;
            push(l[j]);
          }
        }
      }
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
    const la = local(A), lb = local(B), lc = local(C);
    if ((la.x > 0.5 && lb.x > 0.5 && lc.x > 0.5) || (la.x < -0.5 && lb.x < -0.5 && lc.x < -0.5) ||
        (la.y > 0.5 && lb.y > 0.5 && lc.y > 0.5) || (la.y < -0.5 && lb.y < -0.5 && lc.y < -0.5) ||
        (la.z > 0.5 && lb.z > 0.5 && lc.z > 0.5) || (la.z < -0.5 && lb.z < -0.5 && lc.z < -0.5)) continue;   // 상자 밖 면은 자르기 전에 버림
    let poly = [la, lb, lc];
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
