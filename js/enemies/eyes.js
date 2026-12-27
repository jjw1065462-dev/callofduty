// 실사 사람의 눈: 눈동자가 보는 쪽을 따라가고 (자잘한 시선 이동 포함), 눈을 깜빡이고, 눈꺼풀 그림자 · 속눈썹 선 · 젖은 광택을 더함
//   모델의 눈알은 정면만 보는 짧은 구면 조각 두 개(머리 재질 안) → 그림 자리를 밀어 눈동자를 옮기고, 눈꺼풀은 꼭짓점 이동으로 감음
//   eyeAttrs(geo, headGroups): 그물마다 한 번 (눈알 · 눈꺼풀 꼭짓점 표시)   new Eyes(mesh, mats): 사람마다 하나 (재질 한 벌만 따로)
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const cache = new WeakMap(), IRIS = [0.2627, 0.0684];   // 머리 그림에서 눈동자 가운데 (이 모델들은 모두 같은 자리)

export function eyeAttrs(geo, head) {
  const P = geo.attributes.position, U = geo.attributes.uv; if (cache.has(P)) return cache.get(P); cache.set(P, null);
  const ix = geo.index.array, g = geo.groups.find(q => q.materialIndex === head); if (!g || !U) return null;
  // 꼭짓점 묶기 → 이어진 조각 → 눈 그림 자리에만 놓인 조각 둘 = 눈알
  const key = new Map(), root = new Map(), find = (i) => { while (root.get(i) !== i) { root.set(i, root.get(root.get(i))); i = root.get(i); } return i; }, rep = new Map(), id = (i) => { let r = rep.get(i); if (r === undefined) { const k = Math.round(P.getX(i) * 5e3) + ',' + Math.round(P.getY(i) * 5e3) + ',' + Math.round(P.getZ(i) * 5e3); if (!key.has(k)) { key.set(k, i); root.set(i, i); } r = key.get(k); rep.set(i, r); } return r; };
  for (let i = g.start; i < g.start + g.count; i += 3) { const a = find(id(ix[i])); root.set(find(id(ix[i + 1])), a); root.set(find(id(ix[i + 2])), a); }
  const C = new Map(); for (const v of rep.keys()) { const r = find(rep.get(v)); let c = C.get(r); if (!c) C.set(r, c = { v: [], ok: true }); c.v.push(v); const u = U.getX(v), w = U.getY(v); if (u < 0.19 || u > 0.335 || w > 0.14) c.ok = false; }
  const balls = [...C.values()].filter(c => c.ok && c.v.length > 40 && c.v.length < 200).slice(0, 2); if (balls.length < 2) return null;
  let face = null; for (const c of C.values()) if (!face || c.v.length > face.v.length) face = c;
  const n = P.count, eye = new Float32Array(n * 2), lid = new Float32Array(n * 2), src = geo.attributes.color, sz = src?.itemSize || 3, col = new Float32Array(n * sz).fill(1); if (src) for (let i = 0; i < n; i++) for (let k = 0; k < sz; k++) col[i * sz + k] = src.getComponent(i, k);
  const E = []; let front = 1;
  for (const b of balls) {
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const v of b.v) for (let k = 0; k < 3; k++) { const q = P.getComponent(v, k); lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); }
    const cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2; let xu = 0, xx = 0, yv = 0, yy = 0; for (const v of b.v) { const x = P.getX(v) - cx, y = P.getY(v) - cy, u = U.getX(v) - IRIS[0], w = U.getY(v) - IRIS[1]; xu += x * u; xx += x * x; yv += y * w; yy += y * y; }
    const sx = xu / xx, sy = yv / yy; let zc = 0, m = 0; for (const v of b.v) if (Math.hypot(P.getX(v) - cx, P.getY(v) - cy) < 0.006) { zc += P.getZ(v); m++; } zc /= m || 1; front = zc > (lo[2] + hi[2]) / 2 ? 1 : -1; const zf = front > 0 ? hi[2] : lo[2];
    for (const v of b.v) { eye[v * 2] = sx; eye[v * 2 + 1] = sy; }
    // 눈 뜬 틈: 가운데 기둥에서 가장 가까운 위 · 아래 테두리
    let up = 9, dn = -9; for (const v of face.v) { const x = P.getX(v) - cx, y = P.getY(v) - cy, z = (P.getZ(v) - zf) * front; if (Math.abs(x) > 0.005 || z < -0.004) continue; if (y > 0) up = Math.min(up, y); else dn = Math.max(dn, y); } if (up > 0.02 || dn < -0.02) return null;
    E.push({ cx, cy, zf, up, dn, hw: (hi[0] - lo[0]) / 2 * 0.94 });
  }
  for (const v of face.v) for (const e of E) {
    const x = P.getX(v) - e.cx, y = P.getY(v) - e.cy, z = (P.getZ(v) - e.zf) * front, lens = 1 - (x / e.hw) ** 2; if (Math.abs(x) > 0.021 || y > 0.02 || y < -0.02 || z < -0.012) continue;
    const L = Math.max(0, lens), Uy = e.up * L, Dy = e.dn * L, mid = (Uy + Dy) / 2, k = 1 - ss(e.hw * 0.8, e.hw * 1.35, Math.abs(x));
    if (y > mid) { const w = (1 - ss(0.0012, 0.0115, y - Uy)) * k; lid[v * 2] = w * (Dy - Uy) * 0.97; lid[v * 2 + 1] = w * 0.0011 * front * L; } else { const w = (1 - ss(0.001, 0.008, Dy - y)) * k; lid[v * 2] = w * (Uy - Dy) * 0.08; }
    const d = y > mid ? y - Uy : Dy - y, a = y > mid ? 0.3 + 0.7 * ss(0.0008, 0.0026, d) : 0.62 + 0.38 * ss(0.0006, 0.002, d), inn = y < Uy + 0.0012 && y > Dy - 0.0012 && Math.abs(x) < e.hw * 0.96, f = 1 - ss(e.hw * 0.72, e.hw * 1.0, Math.abs(x)), c = z < -0.0035 ? (inn ? 0.3 : 1) : 1 - (1 - a) * f; for (let q = 0; q < 3; q++) col[v * sz + q] *= c;   // 속눈썹 선 · 눈구멍 안쪽
  }
  const e = E[0], out = { aEye: new THREE.BufferAttribute(eye, 2), aLid: new THREE.BufferAttribute(lid, 2), color: new THREE.BufferAttribute(col, sz), at: V((E[0].cx + E[1].cx) / 2, (E[0].cy + E[1].cy) / 2, e.zf), front, up: (E[0].up + E[1].up) / 2, dn: (E[0].dn + E[1].dn) / 2, hw: e.hw };
  cache.set(P, out); return out;
}

// 묶은 머리채: 끈 자리를 축으로 휘어짐 (끝으로 갈수록 많이)
const BEND = `attribute float aHair; uniform vec3 uTie; uniform vec4 uBend;
vec3 hairRot(vec3 p) { float t = uBend.w * min(1., .3 + aHair * 1.2), c = cos(t); return p * c + cross(uBend.xyz, p) * sin(t) + uBend.xyz * dot(uBend.xyz, p) * (1. - c); }`;
// 긴 머리: 어깨 아래는 몸(가슴 뼈)을 따라가고, 끝으로 갈수록 흔들림 · 처짐만 더함. 등 뒤 머리는 등 안쪽으로 밀려 들어가지 않고, 누우면 머리 밑에서 납작하게 퍼짐
const LONG = `attribute float aHair, aFront; uniform vec4 uSway; uniform float uFlat;
vec3 hairMove(vec3 p) { float a = aHair * (.35 + .65 * aHair); vec3 d = uSway.xyz * a; float into = step(0., d.z * uSway.w); d.z *= mix(1., aFront, into); p += d;
  float b = -p.z * uSway.w, k = uFlat * smoothstep(-.02, .06, b); p.z = -uSway.w * mix(b, min(b, .088 + .028 * aHair) + .1 * max(0., b - .13), k); p.x *= 1. + .55 * uFlat * a; return p; }`;
function bend(sh, H) {
  if (H.uSway) { Object.assign(sh.uniforms, H); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + LONG).replace('#include <begin_vertex>', '#include <begin_vertex>\nif (aHair > 0.) transformed = hairMove(transformed);'); return; }
  Object.assign(sh.uniforms, H);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + BEND).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (aHair > 0.) objectNormal = hairRot(objectNormal);')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (aHair > 0.) transformed = uTie + hairRot(transformed - uTie);');
}
function hook(m, U, H = null) {
  m.onBeforeCompile = (sh) => {
    if (H) bend(sh, H);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aEye; attribute vec2 aLid; uniform float uBlink; varying vec2 vEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = aEye; transformed += vec3(0., aLid) * uBlink;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEye; uniform vec2 uGaze; uniform vec4 uOpen; uniform float uBlink;')
      .replace('#include <map_fragment>', `
      bool isEye = abs(vEye.x) > 0.5; vec2 eP = vec2(0.), eQ = vec2(0.);
      vec2 mUv = vMapUv; if (isEye) { eP = (vMapUv - uOpen.zw) / vEye; eQ = eP - uGaze; mUv = uOpen.zw + eQ * vEye; }
      vec4 sampledDiffuseColor = texture2D(map, mUv);
      if (isEye) {
        float r = length(eQ); vec3 c = sampledDiffuseColor.rgb;
        float lum = dot(c, vec3(.3, .6, .1));
        float white = smoothstep(.0051, .0062, r);
        c = mix(c * .82, mix(vec3(lum), c, .75) * vec3(.88, .84, .81), white);             // 흰자: 순백이 아니라 살짝 어둡고 따뜻하게
        c *= 1. - .62 * smoothstep(.0038, .0050, r) * (1. - smoothstep(.0052, .0064, r));   // 눈동자 테두리
        c *= 1. - .93 * (1. - smoothstep(.0019, .0025, r));                                // 동공
        float L = max(0., 1. - pow(eP.x / uOpen.y, 2.)), top = mix(uOpen.x, -uOpen.x * 1.6, uBlink) * L;
        c *= 1. - .58 * smoothstep(top - .0040, top + .0002, eP.y);                        // 윗눈꺼풀 · 속눈썹 그림자
        c *= 1. - .22 * (1. - smoothstep(-uOpen.x * 1.7 * L, -uOpen.x * 1.7 * L + .0022, eP.y));
        c *= 1. - .4 * smoothstep(uOpen.y * .55, uOpen.y * .95, abs(eP.x));                  // 눈구석
        c += .42 * (1. - smoothstep(.0004, .0009, length(eP - uGaze * .55 - vec2(-.0013, .0014)))) * (1. - uBlink);   // 맺힌 빛
        sampledDiffuseColor.rgb = c;
      }
      diffuseColor *= sampledDiffuseColor;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (isEye) roughnessFactor = .16; else roughnessFactor = mix(.92, roughnessFactor, smoothstep(.04, .16, dot(diffuseColor.rgb, vec3(.3, .6, .1))));')
      .replace('#include <normal_fragment_maps>', 'vec3 nEye0 = normal;\n#include <normal_fragment_maps>\nif (isEye) normal = nEye0;');
  };
  m.customProgramCacheKey = () => 'eyes2' + (H ? H.uSway ? 'l' : 'h' : ''); return m;
}

const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(),  _d = V(), _e = V(), _t = V(), _g = V(), _a = V();
// 머리채의 흔들림: 중력 쪽으로 처지고, 몸이 움직이면 뒤따라 옴. x = 앞뒤(+ 뒤로 들림), z = 옆
class Hair {
  constructor(mesh, u, front) { this.U = { uTie: { value: V(...u.tie) }, uBend: { value: new THREE.Vector4(1, 0, 0, 0) } }; this.f = front; this.x = this.z = this.vx = this.vz = 0; this.p = V(); this.v = V(); this.on = false; }
  tick(dt, inv, mw) {   // inv: 월드 → 그물 자리
    dt = Math.min(dt, 0.05); const T = this.U.uTie.value, f = this.f; _g.set(0, -1, 0).transformDirection(inv); _t.copy(T).applyMatrix4(mw); if (!this.on) { this.on = true; this.p.copy(_t); this.v.set(0, 0, 0); }
    _a.copy(_t).sub(this.p).divideScalar(dt || 1); this.p.copy(_t); if (_a.lengthSq() > 200) _a.set(0, 0, 0); _d.copy(_a).sub(this.v).divideScalar(dt || 1); _d.clampLength(0, 14); const acc = _d.applyMatrix3(new THREE.Matrix3().setFromMatrix4(inv)).multiplyScalar(mw.getMaxScaleOnAxis()); this.v.lerp(_a, 0.5);
    const back = -_g.z * f, side = _g.x, down = -_g.y;   // 등을 대고 누우면 back = 1
    let tx = clamp(Math.atan2(back, Math.max(0.15, down)), -0.22, 0.9), tz = clamp(Math.atan2(side, Math.max(0.35, down)), -0.95, 0.95); if (back > 0.55) { const k = ss(0.55, 0.85, back); tx *= 1 - k * 1.05; tz = tz * (1 - k) + 0.95 * k * (side < 0 ? -1 : 1); }   // 누우면 머리 밑에 깔리지 않고 옆으로
    const W = 95, D = 5.2; this.vx += ((tx - this.x) * W - this.vx * D + acc.z * f * 2.2) * dt; this.vz += ((tz - this.z) * W - this.vz * D - acc.x * 2.2) * dt; this.x = clamp(this.x + this.vx * dt, -0.3, 1.1); this.z = clamp(this.z + this.vz * dt, -1.1, 1.1);
    const a = Math.hypot(this.x, this.z); this.U.uBend.value.set(a > 1e-4 ? this.x * f / a : 1, 0, a > 1e-4 ? this.z / a : 0, a);
  }
}
// 긴 머리의 흔들림: 가슴 뼈 틀에서 중력 쪽으로 처지고 움직임을 뒤따라 옴 (m)
class LongHair {
  constructor(mesh, u, front) { this.long = true; this.f = front; this.U = { uSway: { value: new THREE.Vector4(0, 0, 0, front) }, uFlat: { value: 0 } }; this.bone = mesh.skeleton.bones.findIndex(b => /Spine2$/.test(b.name)); this.T = V(...u.tie); this.x = this.z = this.vx = this.vz = this.fl = 0; this.p = V(); this.v = V(); this.on = false; this.mw = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); this.m3 = new THREE.Matrix3(); }
  tick(dt, sk, bind) {
    const i = this.bone; if (i < 0) return; dt = Math.min(dt, 0.05); const mw = this.mw.copy(sk.bones[i].matrixWorld).multiply(sk.boneInverses[i]).multiply(bind), inv = this.inv.copy(mw).invert(), f = this.f; _g.set(0, -1, 0).transformDirection(inv); _t.copy(this.T).applyMatrix4(mw); if (!this.on) { this.on = true; this.p.copy(_t); this.v.set(0, 0, 0); }
    _a.copy(_t).sub(this.p).divideScalar(dt || 1); this.p.copy(_t); if (_a.lengthSq() > 200) _a.set(0, 0, 0); _d.copy(_a).sub(this.v).divideScalar(dt || 1).clampLength(0, 14).applyMatrix3(this.m3.setFromMatrix4(inv)); const s = mw.getMaxScaleOnAxis(); _d.multiplyScalar(s); this.v.lerp(_a, 0.5);
    const back = -_g.z * f, down = -_g.y, lie = ss(0.6, 0.88, back), tz = clamp(_g.z * f, -0.12, 0.75) * 0.26 * (1 - lie), tx = clamp(_g.x, -0.8, 0.8) * 0.2 * (1 - lie);
    const W = 80, D = 6.5; this.vx += ((tx - this.x) * W - this.vx * D - _d.x * 0.55) * dt; this.vz += ((tz - this.z) * W - this.vz * D - _d.z * f * 0.55) * dt; this.x = clamp(this.x + this.vx * dt, -0.14, 0.14); this.z = clamp(this.z + this.vz * dt, -0.06, 0.2);
    this.fl += (lie - this.fl) * Math.min(1, dt * 8); this.U.uSway.value.set(this.x, 0, this.z * f, f); this.U.uFlat.value = this.fl;
  }
}
export class Eyes {
  // mesh: 사람 그물(스킨). 되는 모델이면 mesh.material 의 머리 재질을 이 사람 것으로 바꿈
  static on(mesh) {
    const mats = [].concat(mesh.material), hi = mats.findIndex(m => m.name === 'head'); if (hi < 0) return null; const A = eyeAttrs(mesh.geometry, hi); if (!A) return null; return new Eyes(mesh, mats, hi, A);
  }
  constructor(mesh, mats, hi, A) {
    // 꼭짓점은 함께 쓰고 눈 표시만 더한 그물 (같은 그물을 쓰는 사람끼리는 한 번만)
    const G = mesh.geometry; let g = G.userData.eyeGeo; if (!g) { g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(G.attributes)) g.setAttribute(k, a); g.setAttribute('color', A.color); g.setAttribute('aEye', A.aEye); g.setAttribute('aLid', A.aLid); g.setIndex(G.index); for (const q of G.groups) g.addGroup(q.start, q.count, q.materialIndex); g.boundingSphere = G.boundingSphere; g.boundingBox = G.boundingBox; g.userData = { ...G.userData, plain: G }; Object.defineProperty(G.userData, 'eyeGeo', { value: g, enumerable: false }); }
    this.U = { uGaze: { value: new THREE.Vector2() }, uBlink: { value: 0.1 }, uOpen: { value: new THREE.Vector4(A.up, A.hw, ...IRIS) } };
    const m = mats[hi].clone(); m.vertexColors = true; m.name = 'head'; const hair = G.attributes.aHair ? this.hair = new (G.userData.long ? LongHair : Hair)(mesh, G.userData, A.front) : null; hook(m, this.U, hair?.U); const M = mats.slice(); M[hi] = m; if (hair) { M.forEach((q0, oi) => { if (q0.name !== 'opacity') return; const q = M[oi] = q0.clone(); q.name = 'opacity'; q.alphaTest = 0.34; q.onBeforeCompile = (sh) => { bend(sh, hair.U); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec2 hT = vMapUv * vec2(textureSize(map, 0)); diffuseColor.a *= 1. + .45 * max(0., .5 * log2(max(dot(dFdx(hT), dFdx(hT)), dot(dFdy(hT), dFdy(hT)))));'); }; q.customProgramCacheKey = () => hair.long ? 'hair2l' : 'hair2'; }); } mesh.geometry = g; mesh.material = M; mesh.userData.eyes = this;
    this.mesh = mesh; this.A = A; this.gx = this.gy = 0; this.sx = this.sy = 0; this.sac = Math.random() * 2; this.next = 1 + Math.random() * 4; this.b = 1; this.open = 0.1; this.side = 0; this.meet = Math.random() * 3; this.mt = false;
  }
  // head: 머리 뼈, bone: 스킨 뼈 번호로 찾은 되돌림 행렬. at: 보는 곳(없으면 앞), view: 카메라 자리, lids: 기본으로 감긴 정도
  tick(dt, head, at, view, lids = 0.1) {
    const sk = this.mesh.skeleton, i = this.bi ??= sk.bones.indexOf(head); if (i < 0) return; const f = this.A.front;
    _w.copy(head.matrixWorld).multiply(sk.boneInverses[i]).multiply(this.mesh.bindMatrix); _m.copy(_w).invert();   // 월드 → 그물 자리
    if (this.hair?.long) this.hair.tick(dt, sk, this.mesh.bindMatrix); else this.hair?.tick(dt, _m, _w); if (this.dead) return;
    let yaw = 0, pit = -0.03, see = false; const aim = (p) => { _d.copy(_t.copy(p).applyMatrix4(_m)).sub(_e.copy(this.A.at)); return [Math.atan2(_d.x * f, _d.z * f), Math.atan2(_d.y, Math.hypot(_d.x, _d.z)), _d.length()]; };
    if (at) { const [y, p] = aim(at); if (Math.abs(y) < 1.3) { yaw = y; pit = p; see = true; } }
    else if (view) {   // 가까이 온 사람과는 가끔 눈이 마주침
      this.meet -= dt; if (this.meet < 0) { this.mt = !this.mt; this.meet = this.mt ? 0.9 + Math.random() * 1.8 : 1.6 + Math.random() * 3.5; }
      if (this.mt) { const [y, p, d] = aim(view); if (Math.abs(y) < 0.75 && Math.abs(p) < 0.5 && d < 5 / (this.mesh.matrixWorld.getMaxScaleOnAxis() || 1)) { yaw = y; pit = p; see = true; } }
    }
    this.sac -= dt; if (this.sac < 0) { const w = see ? 0.035 : 0.16; this.sx = (Math.random() - 0.5) * 2 * w; this.sy = (Math.random() - 0.5) * w; this.sac = see ? 0.5 + Math.random() * 1.4 : 0.7 + Math.random() * 2.4; if (!see && Math.random() < 0.3) this.b = 0; }
    yaw = clamp(yaw + this.sx, -0.55, 0.55); pit = clamp(pit + this.sy, -0.34, 0.26); const k = Math.min(1, dt * 26); this.gx += (yaw - this.gx) * k; this.gy += (pit - this.gy) * k;   // 눈은 홱 움직임
    this.U.uGaze.value.set(Math.sin(this.gx) * 0.0118 * f, Math.sin(this.gy) * 0.0118);
    this.next -= dt; if (this.next < 0) { this.next = 1.8 + Math.random() * 4.2; this.b = 0; } this.b += dt; const c = this.b < 0.06 ? this.b / 0.06 : this.b < 0.1 ? 1 : this.b < 0.24 ? 1 - (this.b - 0.1) / 0.14 : 0;
    this.open += (lids + clamp(-this.gy, 0, 0.35) * 0.6 - this.open) * Math.min(1, dt * 5); this.U.uBlink.value = Math.max(clamp(this.open, 0, 1), c);
  }
  still(lids) { this.dead = true; this.open = lids; this.U.uBlink.value = lids; }   // 숨진 사람: 반쯤 감긴 채 멈춤
}
