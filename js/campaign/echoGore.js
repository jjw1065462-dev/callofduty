// 프롤로그의 상처 · 피: 옷이 찢긴 자리와 살의 층(그을린 올 → 피 묻은 살갗 → 지방 → 근육 결 → 고인 피), 잘린 다리, 피 웅덩이 · 끌린 자국 · 벽에 튄 피
//   상처 자리는 원래 자세(T포즈)의 좌표로 적음: 왼쪽 = -x, 앞 = -z, 위 = +y (m)
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const NOISE = `varying vec3 vBP; float hN(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hN(i), hN(i + vec3(1,0,0)), f.x), mix(hN(i + vec3(0,1,0)), hN(i + vec3(1,1,0)), f.x), f.y), mix(mix(hN(i + vec3(0,0,1)), hN(i + vec3(1,0,1)), f.x), mix(hN(i + vec3(0,1,1)), hN(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fN(vec3 p) { return vN(p) * .55 + vN(p * 2.3 + 7.) * .3 + vN(p * 5.1 + 3.) * .15; }`;
const F = (x) => (Math.round(x * 1e4) / 1e4).toFixed(4);

// 상처 하나: { c: [x, y], z: 이보다 앞(back 이면 뒤)만, r: [반폭, 반높이], a: 기울기, t: 옷이 찢긴 넓이(상처의 몇 배), d: 깊이(m), back }
const woundCode = (L) => L.map((w, i) => { const t = w.t ?? 1.9, m = Math.max(...w.r) * t * 1.7 + 0.02, ca = Math.cos(w.a || 0), sa = Math.sin(w.a || 0);
  return `if (q.z ${w.back ? '>' : '<'} ${F(w.z ?? 0)} && abs(q.x - ${F(w.c[0])}) < ${F(m)} && abs(q.y - ${F(w.c[1])}) < ${F(m)}) { vec2 p = mat2(${F(ca)}, ${F(-sa)}, ${F(sa)}, ${F(ca)}) * (q.xy - vec2(${F(w.c[0])}, ${F(w.c[1])})); float na = fN(vec3(p * 34., ${F(i * 3.7 + 1)})) - .5, nb = fN(vec3(p * 21., ${F(i * 5.3 + 9)})) - .5;
    float d = 1. - length(p / vec2(${F(w.r[0])}, ${F(w.r[1])})) + na * 1.0, u = 1. - length(p / vec2(${F(w.r[0] * t + 0.006)}, ${F(w.r[1] * t + 0.006)})) + nb * .95 + (vN(vec3(p.x * 420., p.y * 40., 2.)) - .5) * .16; if (d > wv) { wv = d; wp = p; wdp = ${F(w.flat ? 0 : w.d ?? 0.012)}; wf = ${w.flat ? '0.' : '1.'}; } ct = max(ct, u); }`; }).join('\n');
// 옷 → 살 → 근육. skin: 살갗 색(선형)
const FLESH = (skin) => `float cloth = 1. - smoothstep(-.015, .035, ct), fray = smoothstep(-.42, -.02, ct) * cloth; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.016, .009, .0065), fray * .82);
  if (cloth < 1.) { float bn = fN(q * 52. + 5.), b2 = vN(vec3(wp.x * 95., wp.y * 24., 4.)), fib = .5 + .5 * sin(wp.x * 1500. + vN(vec3(wp * 55., 1.)) * 11.); vec3 sn = mix(${skin} * .56, vec3(.105, .0075, .006), smoothstep(.2, .55, bn * .55 + b2 * .55)); sn = mix(sn, vec3(.06, .008, .008), smoothstep(-.75, -.08, wv) * .8);
    vec3 fat = mix(vec3(.27, .125, .045), vec3(.13, .009, .007), smoothstep(.34, .58, bn)), mus = mix(vec3(.036, .0022, .002), vec3(.155, .0125, .0105), fib * .4 + bn * .5), dp = vec3(.014, .0009, .0008);
    vec3 w = mix(sn, vec3(.13, .0095, .0075), smoothstep(-.12, .03, wv)); w = mix(w, fat, smoothstep(.03, .1, wv) * (1. - smoothstep(.17, .27, wv)) * .85); w = mix(w, mus, smoothstep(.17, .3, wv)); w = mix(w, dp, smoothstep(.5, .86, wv + (bn - .5) * .5));
    diffuseColor.rgb = mix(w, diffuseColor.rgb, cloth); float wet = max(smoothstep(-.05, .2, wv), smoothstep(.5, .7, bn) * .6); sk = mix(max(wet, .35), sk, cloth); sr = mix(sr, mix(.24, .62, smoothstep(.3, .6, wv)), (1. - cloth) * smoothstep(-.1, .3, wv)); sr = min(1., sr + .5 * smoothstep(.0015, .006, fwidth(ct) * .02 + fwidth(wv) * .02));
    wh = -.0022 * (1. - cloth) - wdp * smoothstep(.0, .75, wv) + smoothstep(.17, .3, wv) * (fib * .0009 + bn * .0045) + (1. - cloth) * bn * .0008; wh *= wf * (1. - smoothstep(.0007, .0026, length(fwidth(q)))); }`;
// 재질에 덧입힘. mask: sk(젖은 정도)를 정하는 코드 · col: 색 · list: 상처 · skin
export function stain(src, key, mask, col, list = [], skin = 'vec3(.5, .27, .19)') {
  const m = src.clone(), old = src.onBeforeCompile, ok = src.customProgramCacheKey?.() || '', W = list.length > 0; m.name = src.name;
  m.onBeforeCompile = function (sh, r) {
    old?.call(this, sh, r); const push = W ? list.map(w => `if (position.z ${w.back ? '>' : '<'} ${F(w.z ?? 0)}) { vec2 e = (position.xy - vec2(${F(w.c[0])}, ${F(w.c[1])})) / ${F(Math.max(...w.r) * 0.95)}; transformed -= normal * ${F((w.d ?? 0.012) * 0.8)} * exp(-dot(e, e) * 1.6); }`).join('\n') : '';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvBP = position;\n${push}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <alphahash_fragment>', `#include <alphahash_fragment>\nfloat sk = 0., sr = .3, wh = 0.; { vec3 q = vBP; ${mask} ${col} ${W ? `float ct = -9., wv = -9., wdp = .01, wf = 1.; vec2 wp = q.xy;\n${woundCode(list)}\n${FLESH(skin)}` : ''} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, sr, sk);');
    if (W) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition), r1 = cross(gy, normal), r2 = cross(normal, gx); float dt = dot(gx, r1) * faceDirection; vec3 gr = sign(dt) * (dFdx(wh) * r1 + dFdy(wh) * r2) * 1.4; float gl = length(gr), gm = abs(dt) * .55; if (gl > gm) gr *= gm / gl; normal = normalize(abs(dt) * normal - gr); }`);
  }; m.customProgramCacheKey = () => ok + key; return m;
}

// ───── 뼈에 붙는 조각 ───── g 는 원래 자세의 좌표로 만든 것
const boneOf = (s, n) => { const sk = s.skins[0].skeleton, i = sk.bones.findIndex(b => b.name === 'mixamorig' + n); return i < 0 ? null : { b: sk.bones[i], inv: sk.boneInverses[i], bind: s.skins[0].bindMatrix }; };
export function pin(s, name, m) { const B = boneOf(s, name); if (!B) return null; m.updateMatrix(); m.matrix.premultiply(B.bind).premultiply(B.inv); m.matrix.decompose(m.position, m.quaternion, m.scale); B.b.add(m); m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } o.userData.layer = o.userData.dyn = true; }); return m; }
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
let M = null;
const mats = () => M ||= { flesh: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0 }), cloth: new THREE.MeshStandardMaterial({ color: 0x2a2519, roughness: 0.96, side: THREE.DoubleSide, vertexColors: true }), metal: new THREE.MeshStandardMaterial({ color: 0x3a3734, roughness: 0.42, metalness: 0.85, flatShading: true }), strap: new THREE.MeshStandardMaterial({ color: 0x17160f, roughness: 0.9 }) };
// 찢긴 천 조각: 뿌리(p) 에서 바깥(o) 으로 말리는 띠. verts · cols 에 더함
function strip(P, C, I, p, o, side, w, len, curl, R) {
  const n = 5, b = P.length / 3, nrm = side.clone().cross(o).normalize(), q = p.clone(), d = o.clone(); for (let i = 0; i <= n; i++) { const u = i / n, ww = w * (1 - u * (0.45 + R() * 0.4)) * 0.5, j = (R() - 0.5) * w * 0.3, k = 0.22 + 0.5 * u * R(); for (const x of [-1, 1]) { P.push(q.x + side.x * (x * ww + j), q.y + side.y * (x * ww + j), q.z + side.z * (x * ww + j)); const r = 0.5 + R() * 0.4; C.push(r + k * 0.3, r * (0.9 - k), r * (0.85 - k)); } d.addScaledVector(nrm, curl * (0.6 + R())).normalize(); q.addScaledVector(d, len / n); }
  for (let i = 0; i < n; i++) { const a = b + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
}
const geo = (P, C, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
// 상처 둘레의 찢긴 옷자락 + 박힌 파편. at: [x, y, z] 표면 자리, n: 바깥 방향
export function tatter(at, n, r, { k = 7, seed = 3, shard = 1 } = {}) {
  const g = new THREE.Group(), R = rng(seed * 977 + 5), P = [], C = [], I = [], N = V(...n).normalize(), X = V(0, 1, 0).cross(N).normalize(), Y = N.clone().cross(X), c = V(...at);
  for (let i = 0; i < k; i++) { const a = (i + R() * 0.7) / k * PI * 2, d = X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a)), p = c.clone().addScaledVector(X, Math.cos(a) * r[0]).addScaledVector(Y, Math.sin(a) * r[1]).addScaledVector(N, 0.001 - 0.012 * (1 - Math.abs(Math.sin(a)))), o = d.clone().multiplyScalar(0.75).addScaledVector(N, 0.42).normalize(), sd = N.clone().cross(d).normalize(); strip(P, C, I, p, o, sd, 0.014 + R() * 0.014, 0.018 + R() * 0.022, (R() < 0.5 ? -1 : 1) * 0.3, R); }
  g.add(new THREE.Mesh(geo(P, C, I), mats().cloth));
  for (let i = 0; i < shard; i++) { const q = new THREE.Mesh(new THREE.TetrahedronGeometry(0.011 + R() * 0.007, 0), mats().metal); q.scale.set(0.55, 1.7, 0.35); q.position.copy(c).addScaledVector(X, (R() - 0.5) * r[0]).addScaledVector(Y, (R() - 0.5) * r[1]).addScaledVector(N, 0.003); q.rotation.set(R() * 3, R() * 3, R() * 3); g.add(q); }
  return g;
}
// 깊게 파인 상처: 몸 앞면(원래 자세)에 맞춰 만든 우묵한 그릇. 부은 가장자리 → 지방 → 찢긴 근육 → 고인 피. 옷 속 살이 드러난 자리
//   c: [x, y] · r: [반폭, 반높이] · a: 기울기 · d: 깊이
export function crater(s, c, r, a, d, seed = 5) {
  const R = rng(seed * 311 + 7), ca = Math.cos(a), sa = Math.sin(a), NR = 24, NT = 96, F2 = [], tri = [];
  // 앞면 높이를 매끈한 곡면(z = k0 + k1 x² + k2 y + k3 x)으로 맞춤
  for (const m of s.skins) { const P = m.geometry.attributes.position, I = m.geometry.index; for (let i = 0; i < I.count; i += 3) { const v = [0, 1, 2].map(k => I.getX(i + k)); if (v.every(k => P.getZ(k) < 0 && Math.abs(P.getY(k) - c[1]) < r[0] + 0.05 && Math.abs(P.getX(k)) < 0.24)) tri.push(v.map(k => [P.getX(k), P.getY(k), P.getZ(k)])); } }
  const front = (x, y) => { let z = 1; for (const [A, B, C] of tri) { const q = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(q) < 1e-9) continue; const u = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / q, w = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / q; if (u < 0 || w < 0 || u + w > 1) continue; z = Math.min(z, u * A[2] + w * B[2] + (1 - u - w) * C[2]); } return z; };
  const at = (t, k) => { const x = Math.cos(t) * r[0] * k, y = Math.sin(t) * r[1] * k; return [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]; };
  for (const k of [0, 0.45, 0.8, 1.05]) for (let i = 0; i < 14; i++) { const [x, y] = at(i / 14 * PI * 2, k), z = front(x, y); if (z < 0) F2.push([x, y, z]); }
  const N = 4, M4 = Array.from({ length: N }, () => new Float64Array(N + 1)); for (const [x, y, z] of F2) { const f = [1, x * x, y - c[1], x]; for (let i = 0; i < N; i++) { for (let j = 0; j < N; j++) M4[i][j] += f[i] * f[j]; M4[i][N] += f[i] * z; } }
  for (let i = 0; i < N; i++) { M4[i][i] += 1e-7; for (let j = 0; j < N; j++) if (j !== i) { const q = M4[j][i] / M4[i][i]; for (let k = i; k <= N; k++) M4[j][k] -= q * M4[i][k]; } } const K = M4.map((w, i) => w[N] / w[i]), surf = (x, y) => K[0] + K[1] * x * x + K[2] * (y - c[1]) + K[3] * x;
  const ph = Array.from({ length: 9 }, () => R() * 6.28), edge = (t) => 1 + 0.1 * Math.sin(t * 3 + ph[0]) + 0.07 * Math.sin(t * 5 + ph[1]) + 0.05 * Math.sin(t * 9 + ph[2]) + 0.035 * Math.sin(t * 17 + ph[3]), ns = (x, y) => (Math.sin(x * 210 + ph[4] + 2.2 * Math.sin(y * 130 + ph[5])) + Math.sin(y * 260 + ph[6] + 1.8 * Math.sin(x * 170 + ph[7])) + 0.7 * Math.sin((x + y) * 420 + ph[8])) / 2.7;
  const P = [], C = [], I = [], sm = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  for (let i = 0; i <= NR; i++) for (let j = 0; j <= NT; j++) {
    const t = (j % NT) / NT * PI * 2, k = 1.16 * (i / NR) ** 0.9, [x, y] = at(t, k * edge(t) * 0.98), n = ns(x, y), nx = 2 * K[1] * x + K[3], nl = Math.hypot(nx, 1), z0 = surf(x, y);
    const deep = Math.pow(clamp01(1 - (k / 0.93) ** 2), 0.62), rim = Math.exp(-(((k - 0.97) / 0.075) ** 2)), out = sm(1.02, 1.16, k), h = 0.004 + rim * (0.007 + 0.003 * n) - d * deep * (1 + 0.22 * n) + sm(0.2, 0.5, k) * (1 - sm(0.8, 0.95, k)) * 0.006 * Math.sin(t * 23 + k * 9 + ph[2]) - out * 0.012;
    P.push(x + nx / nl * h, y, z0 - h / nl);
    let q = mix([0.012, 0.0008, 0.0008], [0.1, 0.0075, 0.0065], sm(0.12, 0.5, k + n * 0.09)); q = mix(q, [0.2, 0.021, 0.016], sm(0.42, 0.68, k + n * 0.1) * (0.55 + 0.45 * n)); q = mix(q, [0.3, 0.15, 0.06], sm(0.74, 0.82, k + n * 0.05) * (1 - sm(0.88, 0.93, k + n * 0.03)) * (0.5 + 0.4 * n)); q = mix(q, [0.13, 0.012, 0.01], sm(0.88, 0.96, k)); q = mix(q, [0.05, 0.004, 0.0035], sm(1.0, 1.12, k + n * 0.04)); C.push(...q);
  }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) { const a0 = i * (NT + 1) + j, b0 = a0 + NT + 1; I.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
  const g = geo(P, C, I); { const Q = g.attributes.normal; let z = 0; for (let i = 0; i < Q.count; i++) z += Q.getZ(i); if (z > 0) { g.setIndex(I.reverse()); g.computeVertexNormals(); } for (let i = 0; i <= NR; i++) { const a0 = i * (NT + 1), b0 = a0 + NT; Q.setXYZ(b0, Q.getX(a0), Q.getY(a0), Q.getZ(a0)); } for (let i = 0; i < 2 * (NT + 1); i++) Q.setXYZ(i, 0, 0, -1); }
  const G = new THREE.Group(); G.add(new THREE.Mesh(g, mats().flesh));
  // 가장자리에서 안으로 늘어진 찢긴 살점 · 근육 가닥
  const p2 = [], c2 = [], i2 = []; for (let i = 0; i < 15; i++) { const t = (i + R() * 0.8) / 15 * PI * 2, [x, y] = at(t, 0.9 * edge(t)), [x1, y1] = at(t + (R() - 0.5) * 0.5, 0.3), o = V(x1 - x, y1 - y, 0.004 + R() * 0.012).normalize(), sd = V(-Math.sin(t), Math.cos(t), 0); strip(p2, c2, i2, V(x, y, surf(x, y) - 0.004), o, sd, 0.006 + R() * 0.01, 0.018 + R() * 0.03, (R() - 0.35) * 0.35, R); }
  for (let i = 0; i < c2.length; i += 3) { const v = c2[i]; c2[i] = 0.05 + v * 0.13; c2[i + 1] = 0.004 + v * 0.012; c2[i + 2] = 0.004 + v * 0.01; } const fm = mats().flesh.clone(); fm.side = THREE.DoubleSide; G.add(new THREE.Mesh(geo(p2, c2, i2), fm)); G.userData.surf = surf; return G;
}
// 몸에 박힌 큰 쇳조각: 모서리가 뜯긴 얇은 판. r: 기울기
export function fragment(at, r = [0.4, 0, 0.4], k = 1) {
  const p = [[-0.017, -0.05], [0.012, -0.046], [0.021, -0.012], [0.014, 0.008], [0.026, 0.034], [0.009, 0.041], [0.004, 0.062], [-0.011, 0.043], [-0.008, 0.02], [-0.023, 0.004]], s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * k, y * k))), g = new THREE.ExtrudeGeometry(s, { depth: 0.004 * k, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 1 }), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) + 0.012 * Math.sin(P.getY(i) * 34) * k + P.getX(i) * 0.25); g.computeVertexNormals();
  const G = new THREE.Group(), m = new THREE.Mesh(g, mats().metal); m.rotation.set(-Math.PI / 2 + r[0], r[1], r[2]); m.position.set(0, 0, -0.022 * k); G.add(m); G.position.set(...at); return G;
}
// 지혈대: 허벅지를 조이는 띠 + 조임 막대
export function tourniquet(c, r, tilt = 0) { const g = new THREE.Group(), T = mats(), a = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.036, 30, 1, true), T.strap); a.material.side = THREE.DoubleSide; a.scale.set(r[0], 1, r[1]); g.add(a); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.105, 10), T.metal); w.rotation.set(0, 0.2, PI / 2 - 0.35); w.position.set(0, 0.002, -r[1] - 0.008); g.add(w); const b = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.03, 0.01), T.strap); b.position.set(0, 0, -r[1] - 0.002); g.add(b); g.position.set(...c); g.rotation.z = tilt; return g; }
// 잘린 끝: +y 가 바깥(잘려 나간 쪽). r: 다리 굵기
export function stump(r, seed = 1, { bone = 0.036 } = {}) {
  const g = new THREE.Group(), R = rng(seed * 7919 + 13), P = [], C = [], I = [], N = 34, RING = [[-0.075, 1.02, 0], [-0.03, 1.0, 0.1], [-0.004, 0.97, 0.3], [0.008, 0.9, 0.5], [0.004, 0.78, 0.8], [-0.01, 0.56, 1], [-0.018, 0.3, 1], [-0.012, 0, 1]], lump = Array.from({ length: 9 }, () => [R() * 6.28, R() * 0.9, 0.12 + R() * 0.2, (R() - 0.4) * 0.03]);
  RING.forEach(([y, k, u], ri) => { for (let j = 0; j <= N; j++) { const a = (j % N) / N * PI * 2, jag = (Math.sin(a * 5 + seed) * 0.5 + Math.sin(a * 11 + 2 * seed) * 0.35 + Math.sin(a * 17) * 0.2) * 0.016 * Math.min(1, ri / 2) * (k > 0.4 ? 1 : 0.4); let h = 0; for (const [la, lr, lw, lh] of lump) { const dx = Math.cos(a) * k - Math.cos(la) * lr, dz = Math.sin(a) * k - Math.sin(la) * lr; h += lh * Math.exp(-(dx * dx + dz * dz) / (lw * lw)) * u; } const rr = r * k * (1 + 0.05 * Math.sin(a * 3 + seed)); P.push(Math.cos(a) * rr, y + jag + h, Math.sin(a) * rr); const n = R(); const col = ri < 2 ? [0.2 + n * 0.1, 0.03, 0.022] : ri === 3 ? [0.42, 0.2 + n * 0.08, 0.09] : ri === 2 ? [0.26, 0.05, 0.035] : ri < 6 ? [0.13 + n * 0.15, 0.008 + n * 0.012, 0.007 + n * 0.008] : [0.035 + n * 0.04, 0.002, 0.002]; C.push(...col); } });
  for (let i = 0; i < RING.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  // 부러진 뼈 (두 가닥): 끝이 비스듬히 깨지고 속이 어두움
  for (const [bx, bz, br, bl] of [[0.004, -0.006, 0.0135, bone], [-0.018, 0.012, 0.0075, bone * 0.55]]) { const b0 = P.length / 3, K = 12; for (const [y, k, c] of [[-0.03, 1, 0], [1, 1, 1], [1, 0.62, 2], [-0.004, 0.5, 3]]) for (let j = 0; j <= K; j++) { const a = (j % K) / K * PI * 2, top = bl * (0.55 + 0.45 * Math.sin(a + seed) + 0.22 * Math.sin(a * 4 + 1)); P.push(bx + Math.cos(a) * br * k, y === 1 ? top : y, bz + Math.sin(a) * br * k); C.push(...[[0.34, 0.09, 0.06], [0.62, 0.5, 0.38], [0.52, 0.36, 0.26], [0.06, 0.006, 0.005]][c]); } for (let i = 0; i < 3; i++) for (let j = 0; j < K; j++) { const a = b0 + i * (K + 1) + j, b = a + K + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const fl = new THREE.Mesh(geo(P, C, I), mats().flesh); fl.material.side = THREE.DoubleSide; g.add(fl);
  // 너덜너덜한 바짓단 + 늘어진 살점
  const P2 = [], C2 = [], I2 = [], n = 15; for (let i = 0; i < n; i++) { const a = (i + R() * 0.5) / n * PI * 2, d = V(Math.cos(a), 0, Math.sin(a)); strip(P2, C2, I2, d.clone().multiplyScalar(r * 1.13).setY(-0.085), V(d.x * 0.08, 1, d.z * 0.08).normalize(), V(-d.z, 0, d.x), 0.03 + R() * 0.012, 0.07 + R() * 0.085, 0.12 * (R() - 0.35), R); }
  g.add(new THREE.Mesh(geo(P2, C2, I2), mats().cloth)); return g;
}
// 팔다리 하나를 잘린 모습으로: seg 'LeftLeg' · 'RightForeArm' …
export function amputate(s, seg, r, seed = 1) { if (s.cut.has(seg)) return; s.cut.add(seg); const b = s.nodes[seg], ax = b.position.clone().normalize(), st = stump(r, seed, { bone: seg.endsWith('Leg') ? 0.05 : 0.036 }), sc = V(); b.parent.getWorldScale(sc); st.position.copy(b.position).addScaledVector(ax, -0.012 / sc.y); st.quaternion.setFromUnitVectors(V(0, 1, 0), ax); st.scale.setScalar(1 / sc.y); b.scale.setScalar(1e-3); b.parent.add(st); st.traverse(o => { o.frustumCulled = false; o.castShadow = !!o.isMesh; o.userData.layer = o.userData.dyn = true; }); }

// ───── 바닥 · 벽의 피 ─────
let TX = null;
function tex() {
  if (TX) return TX; const mk = (N, f) => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(1, f((i % N + 0.5) / N * 2 - 1, ((i / N | 0) + 0.5) / N * 2 - 1))) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); };
  const R = rng(4711), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, nz = Array.from({ length: 1024 }, () => R()), vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = ss(0, 1, x - X), b = ss(0, 1, y - Y), g = (i, j) => nz[((i & 31) + (j & 31) * 32)]; return (g(X, Y) * (1 - a) + g(X + 1, Y) * a) * (1 - b) + (g(X, Y + 1) * (1 - a) + g(X + 1, Y + 1) * a) * b; };
  const B = Array.from({ length: 9 }, () => { const a = R() * 6.28, d = R() * 0.42; return [Math.cos(a) * d, Math.sin(a) * d, 0.1 + R() * 0.13]; }), S = Array.from({ length: 16 }, () => { const a = R() * 6.28, d = 0.62 + R() * 0.3; return [Math.cos(a) * d, Math.sin(a) * d, 0.008 + R() * 0.026]; });
  const pool = (x, y) => { let f = 0; for (const [a, b, r] of B) f += r * r / ((x - a) ** 2 + (y - b) ** 2 + 0.004); let v = ss(0.62, 1.0, f + (vn(x * 5 + 9, y * 5 + 9) - 0.5) * 0.5); for (const [a, b, r] of S) v = Math.max(v, ss(r, r * 0.7, Math.hypot(x - a, y - b))); return v; };
  const D = Array.from({ length: 150 }, () => { const a = (R() - 0.5) * 2.3 + PI / 2, d = 0.08 + R() ** 0.8 * 0.86; return [Math.cos(a) * d * 0.9, 0.85 - Math.sin(a) * d * 1.6, 0.005 + R() ** 3 * 0.04, a]; });
  return TX = { pool: mk(256, pool), smear: mk(128, (x, y) => ss(1, 0.72, Math.abs(y) + (vn(x * 3 + 5, y * 9) - 0.5) * 0.3) * ss(1, 0.55, Math.abs(x)) * ss(0.24, 0.66, vn(x * 1.6 + 3, y * 13 + 7) * 0.7 + vn(x * 4, y * 26) * 0.45)), spray: mk(256, (x, y) => { let v = 0; for (const [a, b, r, t] of D) { const dx = x - a, dy = y - b, u = dx * Math.cos(t) - dy * Math.sin(t), w = dx * Math.sin(t) + dy * Math.cos(t); v = Math.max(v, ss(1.1, 0.8, Math.hypot(u / (r * 2.2), w / r))); } const run = vn(x * 16, 3) > 0.66 ? ss(0.9, 0.2, y) * ss(-0.35, 0.1, y) * ss(0.7, 0.3, Math.abs(x)) : 0; return Math.max(v, run * 0.9, ss(0.34, 0.2, Math.hypot(x * 0.9, y - 0.62) + (vn(x * 9, y * 9) - 0.5) * 0.16)); }) };
}
export class Blood {
  constructor(scene, floor, lite) {
    const T = tex(), g = this.g = new THREE.Group(), mat = (t, o = {}) => new THREE.MeshPhysicalMaterial({ color: 0x260404, roughness: 0.2, metalness: 0, specularIntensity: 0.2, specularColor: new THREE.Color(1, 0.72, 0.68), transparent: true, alphaMap: t, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, envMapIntensity: 0.22, ...o }), q = new THREE.PlaneGeometry(1, 1), f = q.clone().rotateX(-PI / 2); scene.add(g); this.floor = floor; g.userData.dyn = true;
    this.pools = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(f, mat(T.pool, { bumpMap: T.pool, bumpScale: 1.2 })); m.visible = false; m.renderOrder = 2; m.receiveShadow = true; m.frustumCulled = false; g.add(m); return { m, i, k: 1, r: 1, sec: 1 }; }); this.sprays = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(q, mat(T.spray, { roughness: 0.3, color: 0x1c0303 })); m.visible = false; m.renderOrder = 2; m.receiveShadow = true; g.add(m); return m; });
    const N = this.N = lite ? 70 : 130; this.sm = new THREE.InstancedMesh(f, mat(T.smear, { roughness: 0.22, color: 0x260505, opacity: 0.9 }), N); this.sm.frustumCulled = false; this.sm.renderOrder = 1; this.sm.receiveShadow = true; g.add(this.sm); this.clear(); g.traverse(o => { o.userData.dyn = o.userData.noCull = true; });
  }
  clear() { for (const p of this.pools) p.m.visible = false; for (const m of this.sprays) m.visible = false; this.pi = this.wi = this.si = 0; this.sm.count = 0; this.last = null; }
  pool(p, r, sec = 0, yaw = 0) { const P = this.pools[this.pi++ % this.pools.length]; P.m.position.set(p.x, this.floor(p.x, p.z) + 0.008 + P.i * 0.0006, p.z); P.m.rotation.y = yaw; P.r = r * 2; P.k = sec ? 0.12 : 1; P.sec = sec || 1; P.m.visible = true; P.m.scale.setScalar(P.r * P.k); }
  spray(p, n, size, roll = 0) { const m = this.sprays[this.wi++ % this.sprays.length]; m.position.copy(p); m.lookAt(p.clone().add(n)); m.rotateZ(roll); m.scale.setScalar(size); m.visible = true; }
  // 끌린 자국: p 에서 yaw 방향으로 길이 len · 폭 w
  smear(p, yaw, len, w) { const i = this.si++ % this.N, q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw + PI / 2); this.sm.count = Math.min(this.N, this.si); this.sm.setMatrixAt(i, new THREE.Matrix4().compose(V(p.x, this.floor(p.x, p.z) + 0.007 + (i % 7) * 0.0004, p.z), q, V(len, 1, w))); this.sm.instanceMatrix.needsUpdate = true; }
  // 끌려가는 몸 뒤로 이어지는 자국
  trail(p, w = 0.36) { const L = this.last; if (!L || L.distanceTo(p) > 1.4) { this.last = p.clone(); return; } const d = Math.hypot(p.x - L.x, p.z - L.z); if (d < 0.26) return; this.smear(V((p.x + L.x) / 2, 0, (p.z + L.z) / 2), Math.atan2(p.x - L.x, p.z - L.z) + (Math.random() - 0.5) * 0.14, d * 1.9, w * (0.75 + Math.random() * 0.5)); this.last = p.clone(); }
  update(dt) { for (const P of this.pools) if (P.m.visible && P.k < 1) { P.k = Math.min(1, P.k + dt / P.sec * (1.15 - P.k)); P.m.scale.setScalar(P.r * P.k); } }
}
