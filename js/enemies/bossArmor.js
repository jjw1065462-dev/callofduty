// 보스(시타델 워커)의 떼어 낼 수 있는 뼈 장갑: 금 가는 모습 · 깨져서 떨어지는 조각
//   장갑 조각은 부위마다 메시 하나 (뼈에 그대로 붙음). 체력이 닳을수록 금이 번지며 속에서 주황 빛이 샘
import * as THREE from 'three';

const N3 = 'float ph(vec3 p){p=fract(p*0.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n'
  // 세포 무늬의 경계(보로노이 두 거리 차) → 갈라진 금
  + 'float crk(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;vec3 r=g+vec3(ph(c),ph(c+7.3),ph(c+13.7))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}\n';
function plateMaterial(side = THREE.FrontSide) {
  const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side }), U = M.userData.u = { uCrack: { value: 0 }, uFlash: { value: 0 } };
  M.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float rough;\nvarying float vRough;\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRough = rough; vOP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRough;\nvarying vec3 vOP;\nuniform float uCrack, uFlash;\n' + N3)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat ck = 0.;\nif (uCrack > 0.01) { vec3 q = vOP * 0.8 + 0.35 * sin(vOP.yzx * 2.3) + 0.12 * sin(vOP.zxy * 7.1); float e = crk(q), rg = 0.5 + 0.5 * sin(vOP.x * 1.7 + 2. * sin(vOP.y * 1.3)) * sin(vOP.z * 1.9 + vOP.y); float w = (0.025 + 0.06 * uCrack) * (0.5 + rg); ck = (1. - smoothstep(w * 0.4, w, e)) * smoothstep(rg * 0.8, rg * 0.8 + 0.15, uCrack); diffuseColor.rgb *= mix(1., 0.12, ck) * (1. - 0.28 * uCrack); }')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vRough;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.9, 0.62, 0.13) * ck * ck * uCrack * 0.55 + vec3(0.9, 0.75, 0.5) * uFlash;');
  };
  M.customProgramCacheKey = () => 'bossPlate1';
  return M;
}

const SETS = new WeakMap();
export function plateSet(A) {   // 읽어 온 장갑 파일 → 조각별 기하 (여러 마리가 함께 씀)
  if (SETS.has(A)) return SETS.get(A);
  const out = A.plates.map((P, i) => {
    const r = A.regions[i], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(r.col, 3)); g.setAttribute('rough', new THREE.BufferAttribute(r.rough, 1));
    g.setIndex(new THREE.BufferAttribute(r.idx, 1)); g.computeBoundingSphere();
    return { id: P.id, bone: P.bone, geo: g, idx: r.idx, pos: r.pos, chunks: null };
  });
  SETS.set(A, out); return out;
}
export class PlateMesh {
  constructor(P) { this.P = P; this.mat = plateMaterial(); this.mesh = new THREE.Mesh(P.geo, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.on = true; this.flash = 0; }
  crack(k) { this.mat.userData.u.uCrack.value = k; }
  hit() { this.flash = 1; }
  tick(dt) { if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 7); this.mat.userData.u.uFlash.value = this.flash * 0.22; } }
  hide() { this.on = false; this.mesh.visible = false; }
}

// 조각 나누기: 삼각형을 가까운 씨앗 점으로 묶음 (한 번만 계산)
function chunksOf(P, n) {
  if (P.chunks) return P.chunks;
  const { idx, pos } = P, T = idx.length / 3, seeds = [], lists = [];
  for (let i = 0; i < n; i++) { const v = idx[((i * 7919 + 131) % T) * 3] * 3; seeds.push([pos[v], pos[v + 1], pos[v + 2]]); lists.push([]); }
  const cen = seeds.map(() => [0, 0, 0]);
  for (let t = 0; t < T; t++) {
    const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3, x = (pos[a] + pos[b] + pos[c]) / 3, y = (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, z = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3;
    let k = 0, d = Infinity; for (let i = 0; i < n; i++) { const s = seeds[i], q = (x - s[0]) ** 2 + (y - s[1]) ** 2 + (z - s[2]) ** 2; if (q < d) { d = q; k = i; } }
    lists[k].push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]); cen[k][0] += x; cen[k][1] += y; cen[k][2] += z;
  }
  P.chunks = lists.map((L, i) => {
    if (L.length < 30) return null;
    const c = cen[i].map(v => v / (L.length / 3)), map = new Map(), vs = [], I = L.map(v => { let m = map.get(v); if (m === undefined) { map.set(v, m = vs.length); vs.push(v); } return m; }), g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color', 'rough']) { const A = P.geo.attributes[k], w = A.itemSize, o = new Float32Array(vs.length * w); for (let j = 0; j < vs.length; j++) for (let q = 0; q < w; q++) o[j * w + q] = A.array[vs[j] * w + q] - (k === 'position' ? c[q] : 0); g.setAttribute(k, new THREE.BufferAttribute(o, w)); }
    g.setIndex(I); g.computeBoundingSphere(); return { g, c, r: g.boundingSphere.radius };
  }).filter(Boolean);
  return P.chunks;
}
let CHUNK_MAT = null;
// 떨어져 나간 조각들: 튀어 올랐다가 땅에 부딪혀 구르고, 한참 뒤 가라앉아 사라짐
export class PlateDebris {
  constructor(scene, groundY) { this.scene = scene; this.ground = groundY; this.L = []; }
  burst(PM, from = null, n = 9) {   // PM: PlateMesh (아직 화면에 있는 상태에서 부름)
    const M = PM.mesh.matrixWorld, q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(); M.decompose(p, q, sc);
    if (!CHUNK_MAT) { CHUNK_MAT = plateMaterial(THREE.DoubleSide); CHUNK_MAT.userData.u.uCrack.value = 0.45; }
    const mid = PM.P.geo.boundingSphere.center.clone().applyMatrix4(M);
    for (const C of chunksOf(PM.P, n)) {
      const m = new THREE.Mesh(C.g, CHUNK_MAT); m.castShadow = true; m.position.set(C.c[0], C.c[1], C.c[2]).applyMatrix4(M); m.quaternion.copy(q); this.scene.add(m);
      const v = m.position.clone().sub(mid).normalize().multiplyScalar(3 + Math.random() * 4); if (from) v.add(mid.clone().sub(from).setY(0).normalize().multiplyScalar(-2.5)); v.y += 3 + Math.random() * 4;
      this.L.push({ m, v, w: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5), t: 0, r: C.r, rest: false });
    }
    while (this.L.length > 70) this.drop(0);
  }
  drop(i) { this.scene.remove(this.L[i].m); this.L.splice(i, 1); }
  update(dt) {
    for (let i = this.L.length - 1; i >= 0; i--) {
      const o = this.L[i]; o.t += dt;
      if (o.t > 26) { o.m.position.y -= dt * 0.5; if (o.t > 26 + o.r * 3) this.drop(i); continue; }
      if (o.rest) continue;
      o.v.y -= 14 * dt; o.m.position.addScaledVector(o.v, dt); const wl = o.w.length(); if (wl > 0.01) o.m.quaternion.premultiply(_dq.setFromAxisAngle(_ax.copy(o.w).divideScalar(wl), wl * dt));
      const g = this.ground(o.m.position.x, o.m.position.z, o.m.position.y) + o.r * 0.34;
      if (o.m.position.y < g) { o.m.position.y = g; if (o.v.y < -4) this.onLand?.(o.m.position, o.r); o.v.y *= -0.24; o.v.x *= 0.55; o.v.z *= 0.55; o.w.multiplyScalar(0.45); if (Math.abs(o.v.y) < 0.8 && Math.hypot(o.v.x, o.v.z) < 0.5) o.rest = true; }
    }
  }
  clear() { while (this.L.length) this.drop(0); }
}
const _dq = new THREE.Quaternion(), _ax = new THREE.Vector3();
