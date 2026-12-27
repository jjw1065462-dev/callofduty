// 나무 · 덤불 · 풀 · 바위
//   나무: 멀리서는 사진 두 장을 엇갈린 판, 가까우면 줄기 + 잎 뭉치 카드로 바뀜 (경계는 점무늬로 부드럽게)
//   풀: 카메라 둘레 네모 안에서만 돌려 씀 (높이 · 길 그림판을 정점 셰이더가 읽음). 충돌 없는 장식이라 기기마다 수가 달라도 됨
//   바위: 모양은 줄인 실사 바위, 무늬는 땅의 비탈 바위 사진을 함께 씀 (그림 추가 없음)
import * as THREE from 'three';
import { R } from '../../physics.js';
import { LITE, PHONE } from '../../settings.js';
import { U } from '../night.js';
import { TE, HUV, GNOISE, bioUrl, loadImage } from './terrain.js';
import { ss } from './noise.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion, Y = new V3(0, 1, 0);
const getJ = async (p) => (await fetch(bioUrl(p))).json();
const tex = async (p, { srgb = true, repeat = false, max = 0, mip = true } = {}) => {
  let im = await loadImage(bioUrl(p)); if (max && im.width > max) { const c = document.createElement('canvas'); c.width = max; c.height = Math.round(im.height * max / im.width); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); im = c; }
  const t = new THREE.Texture(im); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.generateMipmaps = mip; if (!mip) t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  if (LITE) t.onUpdate = () => { t.onUpdate = null; const c = document.createElement('canvas'); c.width = c.height = 1; t.image = c; }; return t;
};
const DITHER = 'float dth(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
const NOFLIP = 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;';
const FROST = '\n { float l = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * vec3(0.94, 1.0, 1.04), 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.79, 0.85), smoothstep(0.07, 0.24, l) * 0.62); }';   // 설원: 밝은 잎 끝에 눈
const AMB = '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * uAmb;';   // 잎에 비쳐 드는 빛
const ALPHA = '#include <map_fragment>\n { vec2 q = vMapUv * vec2(2048.0, 1024.0); float l = 0.5 * log2(max(max(dot(dFdx(q), dFdx(q)), dot(dFdy(q), dFdy(q))), 1.0)); diffuseColor.a *= 1.0 + l * 0.3; }';   // 멀수록 잎이 성겨지지 않게

// ───── 자리 정하기 (씨앗만으로) ─────
export function planFlora(T, bio, rand, noise, { roads, places, free, waterY = null, zmin = -256 }) {
  const rr = (a, b) => a + rand() * (b - a), out = { trees: [], bushes: [], rocks: [] }, gap = bio.treeGap, grid = new Map(), key = (x, z) => Math.floor(x / gap) + ',' + Math.floor(z / gap);
  const wn = (L) => { let t = 0; for (const [, w] of L) t += w; return t; }, choose = (L) => { let r = rand() * wn(L); for (const [n, w] of L) if ((r -= w) <= 0) return n; return L[0][0]; };
  const tight = (x, z) => { const i = Math.floor(x / gap), j = Math.floor(z / gap); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of grid.get((i + a) + ',' + (j + b)) || []) if (Math.hypot(p[0] - x, p[1] - z) < gap * p[2]) return true; return false; };
  const okLand = (x, z, r) => (waterY == null || T.ground(x, z) > waterY + (bio.id === 'swamp' ? -0.3 : 0.3)) && T.slope(x, z) < 0.62 && roads.dist(x, z) > r && !places.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 3) && free(x, z, r);
  for (let i = 0, n = 0; n < bio.treeN && i < bio.treeN * 9; i++) {
    const x = rr(-332, 332), z = rr(-332, 332), v = noise.fbm(x / 85 + 60, z / 85, 3); if (bio.grove != null ? v < bio.grove && rand() > 0.035 : rand() > 0.35 + 1.5 * ss(-0.35, 0.35, v)) continue;
    if (bio.sea && z < -150 && rand() < 0.75) continue; if (tight(x, z) || !okLand(x, z, 3.4)) continue;
    const s = rr(0.72, 1.28), t = { n: choose(bio.trees), x, z, y: T.ground(x, z) - 0.12, s, r: rand() * 6.28, c: rand() }; out.trees.push(t); n++; const k = key(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, rr(0.75, 1.1)]);
  }
  for (let i = 0; i < bio.farTree * 3 && out.trees.length < 1e5; i++) {   // 맵 밖 숲 (충돌 없음)
    if (out.far >= bio.farTree) break; const a = rand() * 6.28, d = 345 + 420 * Math.pow(rand(), 1.3), x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d * 1.15; if (Math.max(Math.abs(x), Math.abs(z)) < 342 || bio.sea && z < -150) continue; const y = T.outer(x, z); if (waterY != null && y < waterY + 0.4) continue;
    out.trees.push({ n: choose(bio.trees), x, z, y: y - 0.6, s: rr(1, 1.7), r: rand() * 6.28, c: rand(), far: 1 }); out.far = (out.far || 0) + 1;
  }
  for (let i = 0, n = 0; n < bio.bushN && i < bio.bushN * 6; i++) { const x = rr(-325, 325), z = rr(-325, 325); if (noise.fbm(x / 34 + 20, z / 34 + 80, 2) < -0.08 && rand() < 0.75) continue; if (bio.sea && z < -160 || !okLand(x, z, 1.6)) continue; out.bushes.push({ n: choose(bio.bush), x, z, y: T.ground(x, z) - 0.06, s: rr(0.7, 1.35), r: rand() * 6.28, c: rand() }); n++; }
  const big = (n) => /cliff|face/.test(n);
  for (let i = 0, n = 0; n < bio.rockN && i < bio.rockN * 10; i++) {
    const x = rr(-325, 325), z = rr(-325, 325), sl = T.slope(x, z, 5), nm = bio.rocks[Math.floor(rand() * bio.rocks.length)], cl = big(nm); if (cl ? sl < 0.3 : rand() > 0.35 + sl * 1.6) continue;
    const size = cl ? rr(6, 13) : rand() < 0.2 ? rr(2.6, 4.6) : rr(0.7, 2.2); if (roads.dist(x, z) < size * 0.6 + 2.2 || places.some(p => Math.hypot(p.x - x, p.z - z) < p.r + size * 0.6) || !free(x, z, size * 0.55) || waterY != null && T.ground(x, z) < waterY - 0.7) continue;
    let ry = rand() * 6.28; if (cl) { const gx = T.ground(x + 4, z) - T.ground(x - 4, z), gz = T.ground(x, z + 4) - T.ground(x, z - 4); ry = Math.atan2(-gx, -gz) + rr(-0.35, 0.35); } out.rocks.push({ n: nm, x, z, y: T.ground(x, z), size, r: ry, rx: rr(-0.12, 0.12), rz: rr(-0.12, 0.12) }); n++;
  }
  return out;
}
const CROWN = { fir: 3, firS: 3, firB: 2.8, pine: 3.2, broad: 4.2, oak: 4.2, jac: 7.5, quiver: 1.3, dead: 2.6, deadB: 2.6 }, TRUNK = { fir: 0.26, firS: 0.26, firB: 0.24, pine: 0.2, broad: 0.26, oak: 0.5, jac: 0.55, quiver: 0.4, dead: 0.26, deadB: 0.5 };
// 그늘 칠하기 + 충돌 (땅 메시를 만들기 전)
export function shadeFlora(T, plan, physics) {
  for (const t of plan.trees) { if (t.far) continue; const bare = /dead/.test(t.n), r = (CROWN[t.n] || 3) * t.s; T.paint2(t.x, t.z, r, 0, bare ? 190 : 118, 0.95); T.paint2(t.x, t.z, r * 0.4, 0, bare ? 150 : 84, 0.9); T.paint2(t.x, t.z, 0.7, 3, 60, 0.6);
    if (Math.abs(t.x) < 304 && t.z < 304 && t.z > -300) physics.world.createCollider(R.ColliderDesc.cylinder(2.2, (TRUNK[t.n] || 0.3) * t.s).setTranslation(t.x, t.y + 2.1, t.z)); }
  for (const b of plan.bushes) if (b.n !== 'fern' && b.n !== 'nettle') T.paint2(b.x, b.z, 1.3 * b.s, 0, 150, 0.9);
  for (const r of plan.rocks) { T.paint2(r.x, r.z, r.size * 0.62, 0, 95, 0.7); T.paint2(r.x, r.z, r.size * 0.4, 3, 110, 0.4); }
}

// 줄기: 삼각형을 줄이면서 법선이 서로 지워져 0 이 된 꼭짓점(새까맣게 · 하얗게 나옴)은 그 면의 방향으로 바로잡음
function trunkGeo({ p, n, u, i: ix }) {
  const P = [], N = [], C = [], a = new V3(), b = new V3(), c = new V3(), f = new V3(), v = new V3();
  for (let k = 0; k < ix.length; k += 3) {
    const t = [ix[k], ix[k + 1], ix[k + 2]]; a.fromArray(p, t[0] * 3); b.fromArray(p, t[1] * 3); c.fromArray(p, t[2] * 3);
    f.crossVectors(b.clone().sub(a), c.clone().sub(a)); if (f.lengthSq() < 1e-14) continue; f.normalize();
    for (const j of t) { v.fromArray(n, j * 3); if (v.length() < 0.3 || v.normalize().dot(f) < 0.25) v.copy(f); P.push(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]); N.push(v.x, v.y, v.z); C.push(u[j * 2], u[j * 2 + 1]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(C, 2)); return g;
}

export class Flora {
  constructor(scene, T, bio, { quality = 'medium' } = {}) {
    this.scene = scene; this.T = T; this.bio = bio; this.q = quality; this.last = new V3(1e9, 0, 0); this.kinds = new Map(); this.sun = quality !== 'low' && !LITE;
    this.Rn = PHONE ? 17 : LITE ? 24 : quality === 'high' ? 62 : 42; this.cap = PHONE ? 12 : LITE ? 22 : quality === 'high' ? 95 : 55; this.uR = { value: this.Rn }; this.fr = bio.id === 'snow' ? FROST : ''; this.uA = { value: new THREE.Color(bio.sunC).multiplyScalar(0.05 + bio.sun * 0.075) };
  }
  async build(plan, physics) { await Promise.all([this.trees(plan.trees), this.bushes(plan.bushes), this.grass(), this.rocks(plan.rocks, physics)]); this.update(new V3(0, 0, 27)); return this; }
  tint(c, r) { const [a, b, d] = this.bio.tTint, k = r * (d ? 2 : 1); return c.set(k < 1 ? a : b).lerp(new THREE.Color(k < 1 ? b : d), k % 1).multiplyScalar(1.5 * (0.86 + 0.28 * ((r * 7.3) % 1))); }

  async trees(list) {
    const by = new Map(); for (const t of list) { if (!by.has(t.n)) by.set(t.n, []); by.get(t.n).push(t); }
    await Promise.all([...by].map(async ([n, L]) => {
      const [J, map, bark] = await Promise.all([getJ(`trees/${n}.json`), tex(`trees/${n}.webp`, { max: LITE ? 1024 : 0 }), tex(`trees/${n}_bark.jpg`, { repeat: true, max: LITE ? 256 : 0 })]), { h, w } = J, uR = this.uR, m = new M4(), q = new Q(), c = new THREE.Color();
      // 먼 거리: 엇갈린 판 두 장
      const g = new THREE.BufferGeometry(), nx = 0.0; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, w, h, 0, -w, h, 0, 0, 0, w, 0, 0, -w, 0, h, -w, 0, h, w], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 0, 0.75, 0, 0.75, 1, 0.5, 1, 0.75, 0, 1, 0, 1, 1, 0.75, 1], 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute([-0.5, 0.6, nx, 0.5, 0.6, nx, 0.4, 1, nx, -0.4, 1, nx, nx, 0.6, 0.5, nx, 0.6, -0.5, nx, 1, -0.4, nx, 1, 0.4], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
      const far = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.95 }); far.customProgramCacheKey = () => 'treeFar' + this.fr.length;
      far.onBeforeCompile = (sh) => { sh.uniforms.uR = uR; sh.uniforms.uAmb = this.uA; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uR; varying float vF;').replace('#include <project_vertex>', '#include <project_vertex>\n { float d = distance(instanceMatrix[3].xz, cameraPosition.xz); vF = smoothstep(uR - 3.0, uR, d); if (vF <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAmb; varying float vF; ' + DITHER).replace('#include <map_fragment>', ALPHA + this.fr + '\n diffuseColor.rgb *= 0.6 + 0.5 * vMapUv.y; if (dth(gl_FragCoord.xy) > vF) discard;').replace('#include <normal_fragment_begin>', NOFLIP).replace('#include <lights_fragment_end>', AMB); };
      const fm = new THREE.InstancedMesh(g, far, L.length); L.forEach((t, i) => { t.fm = fm; t.fi = i; m.compose(new V3(t.x, t.y, t.z), q.setFromAxisAngle(Y, t.r), new V3(t.s, t.s, t.s)); fm.setMatrixAt(i, m); fm.setColorAt(i, this.tint(c, t.c)); }); fm.frustumCulled = false; fm.castShadow = false; fm.receiveShadow = false; fm.userData.noCull = true; fm.name = 'treeFar' + this.fr.length; this.scene.add(fm);
      // 가까이: 줄기 + 잎 카드
      const tr = J.trunk, tg = trunkGeo(tr); tg.computeBoundingSphere();
      const cp = [], cn = [], cu = [], cc = [], ci = [], [ax, y0, y1, az] = J.crown, cy = y0 + (y1 - y0) * 0.42, ax0 = (y1 - y0) * 0.32, step = LITE ? (J.cards.length > 100 ? 2 : 1) : 1, grow = step > 1 ? 1.28 : 1;
      for (let k = 0; k < J.cards.length; k += step) { const [x, y, z, rx, ry, rz, ux, uy, uz, qd, ao] = J.cards[k], b = cp.length / 3, u0 = (qd % 2) * 0.25 + 0.004, v0 = qd < 2 ? 0.504 : 0.004; for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = x + (rx * a + ux * d) * grow, py = y + (ry * a + uy * d) * grow, pz = z + (rz * a + uz * d) * grow; cp.push(px, py, pz); const N = new V3(px - ax, (py - cy) * 0.5 + 1.4 + ax0 * 0.75, pz - az).normalize(); cn.push(N.x, N.y, N.z); cu.push(u0 + (a + 1) / 2 * 0.242, v0 + (d + 1) / 2 * 0.492); { const o = 0.5 + 0.5 * ao; cc.push(o, o, o); } } ci.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); lg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); lg.setIndex(ci); lg.computeBoundingSphere();
      const fade = (mat, id, leaf) => { mat.customProgramCacheKey = () => id + this.fr.length; mat.onBeforeCompile = (sh) => { sh.uniforms.uR = uR; sh.uniforms.uAmb = this.uA; sh.uniforms.uTime = U.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uR, uTime; varying float vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (leaf ? '{ float w = 0.05 * smoothstep(1.0, 9.0, position.y); vec2 ph = instanceMatrix[3].xz * 0.3 + position.xz * 0.6; transformed.x += w * sin(uTime * 1.5 + ph.x + ph.y); transformed.z += w * cos(uTime * 1.2 + ph.y); }' : '')).replace('#include <project_vertex>', '#include <project_vertex>\n vF = 1.0 - smoothstep(uR - 3.0, uR, distance(instanceMatrix[3].xz, cameraPosition.xz));'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAmb; varying float vF; ' + DITHER).replace('#include <map_fragment>', (leaf ? ALPHA + this.fr : '#include <map_fragment>') + '\n if (1.0 - dth(gl_FragCoord.xy) > vF) discard;'); if (leaf) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', NOFLIP).replace('#include <lights_fragment_end>', AMB); }; return mat; };
      const lm = fade(new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true, roughness: 0.9 }), 'treeLeaf', true), tm = fade(new THREE.MeshStandardMaterial({ map: bark, roughness: 0.95, color: this.bio.id === 'snow' ? 0xffffff : 0xf0ece4 }), 'treeBark', false);
      const cap = Math.min(this.cap, L.length), nt = new THREE.InstancedMesh(tg, tm, cap), nl = new THREE.InstancedMesh(lg, lm, cap); for (const o of [nt, nl]) { o.count = 0; o.userData.noAO = true; o.frustumCulled = false; o.castShadow = this.sun; o.receiveShadow = this.sun; o.userData.noCull = true; o.name = 'treeNear'; this.scene.add(o); } nl.receiveShadow = false; nl.setColorAt(0, c.set(0xffffff));
      const near = L.filter(t => !t.far); this.kinds.set(n, { L: near, nt, nl, cap });
    }));
  }
  // 가까운 나무 다시 고르기 (3m 움직일 때마다)
  update(cam) {
    if (Math.hypot(cam.x - this.last.x, cam.z - this.last.z) < 3) return; this.last.copy(cam); const R0 = this.Rn, all = []; for (const [n, k] of this.kinds) for (const t of k.L) { const d = Math.hypot(t.x - cam.x, t.z - cam.z); if (d < R0 + 3) all.push([d, t, k]); } all.sort((a, b) => a[0] - b[0]);
    this.uR.value = all.length > this.cap ? Math.max(9, all[this.cap][0] - 3) : R0; const m = this._m ||= new M4(), q = this._q ||= new Q(), p = new V3(), s = new V3(), c = new THREE.Color(); for (const k of this.kinds.values()) k.i = 0;
    for (const [, t, k] of all.slice(0, this.cap)) { if (k.i >= k.cap) continue; m.compose(p.set(t.x, t.y, t.z), q.setFromAxisAngle(Y, t.r), s.setScalar(t.s)); k.nt.setMatrixAt(k.i, m); k.nl.setMatrixAt(k.i, m); k.nl.setColorAt(k.i, this.tint(c, t.c)); k.i++; }
    for (const k of this.kinds.values()) { k.nt.count = k.nl.count = k.i; k.nt.visible = k.nl.visible = k.i > 0; k.nt.instanceMatrix.needsUpdate = k.nl.instanceMatrix.needsUpdate = true; if (k.nl.instanceColor) k.nl.instanceColor.needsUpdate = true; }
  }

  // 부러진 나무: 목록에서 빼고(가까운 모습) 먼 판도 지움 · single: 쓰러지는 모습용 한 그루
  remove(t, k) { const i = k.L.indexOf(t); if (i < 0) return; k.L.splice(i, 1); if (t.fm) { t.fm.setMatrixAt(t.fi, (this._m ||= new M4()).makeScale(0, 0, 0)); t.fm.instanceMatrix.needsUpdate = true; } this.last.set(1e9, 0, 0); }
  single(k, t) { const g = new THREE.Group(), L = [k.nt, k.nl].map((o, i) => { const m = new THREE.InstancedMesh(o.geometry, o.material, 1); m.frustumCulled = false; m.castShadow = this.sun; m.receiveShadow = this.sun && !i; m.userData.noAO = true; if (i) m.setColorAt(0, this.tint(new THREE.Color(), t.c)); g.add(m); return m; }); g.pose = (M) => { for (const m of L) { m.setMatrixAt(0, M); m.instanceMatrix.needsUpdate = true; } }; g.free = () => { for (const m of L) m.dispose(); }; return g; }

  async plantsAtlas() { return this._pa ||= Promise.all([getJ('plants/plants.json'), tex('plants/plants.webp', { max: LITE ? 1024 : 0 })]).then(([J, map]) => [J, map, lumOf(map.image, J)]); }
  async bushes(list) {
    const [J, map] = await this.plantsAtlas(), by = new Map(), D = LITE ? 75 : 170; if (LITE) list = list.filter((_, i) => i % 2 === 0); for (const b of list) { if (!by.has(b.n)) by.set(b.n, []); by.get(b.n).push(b); }
    const mat = this.bushMat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.95 }); mat.customProgramCacheKey = () => 'bush';
    mat.onBeforeCompile = (sh) => { sh.uniforms.uD = { value: D }; sh.uniforms.uTime = U.uTime; sh.uniforms.uAmb = this.uA; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uD, uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float d = distance(instanceMatrix[3].xz, cameraPosition.xz); transformed *= 1.0 - smoothstep(uD * 0.75, uD, d); transformed.x += 0.03 * uv.y * sin(uTime * 1.9 + instanceMatrix[3].x); }'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAmb;').replace('#include <map_fragment>', ALPHA).replace('#include <normal_fragment_begin>', NOFLIP).replace('#include <lights_fragment_end>', AMB); };
    const m = new M4(), q = new Q(), c = new THREE.Color();
    for (const [n, L] of by) { const [u, v, uw, vh, w, h] = J[n], g = cross(n === 'fern' ? 2 : 3, w, h, u, 1 - v - vh, uw, vh), im = new THREE.InstancedMesh(g, mat, L.length); L.forEach((b, i) => { m.compose(new V3(b.x, b.y, b.z), q.setFromAxisAngle(Y, b.r), new V3(b.s, b.s, b.s)); im.setMatrixAt(i, m); im.setColorAt(i, c.set(this.bio.bTint).multiplyScalar(1.45 * (0.8 + 0.4 * b.c))); }); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = this.sun; im.userData.noCull = true; im.name = 'bush'; this.scene.add(im); }
  }
  async grass() {
    const G = this.bio.grass; if (!G) return; const [J, map, lum] = await this.plantsAtlas(), R0 = PHONE ? 34 : LITE ? 44 : this.q === 'high' ? 86 : 64, N = PHONE ? 1500 : LITE ? 3000 : this.q === 'high' ? 19000 : this.q === 'low' ? 4000 : 10000;
    const g0 = cross(2, 1, 1, 0, 0, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = g0.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, g0.attributes[k]); const a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
    const gc = [0, 1, 2].map(i => G.cells[i % G.cells.length]), cells = gc.map(n => { const [u, v, w, h] = J[n]; return new THREE.Vector4(u + 0.002, 1 - v - h, w - 0.004, h - 0.004); }), size = gc.map(n => J[n][4]), T = this.T, wy = T.waterY ?? -999;
    const mat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.33, side: THREE.DoubleSide, roughness: 1 }); mat.customProgramCacheKey = () => 'grass';
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tH: { value: T.heightTexture() }, tM1: T.uniforms.tM1, tM2: T.uniforms.tM2, uTime: U.uTime, uC: { value: cells }, uSz: { value: size }, uG: { value: new THREE.Vector4(R0, G.d, G.h, wy) }, uL: { value: gc.map(n => 1 / Math.max(0.01, lum[n])) }, uAmb: this.uA, uG0: { value: this.bio.gAvg[0] }, uG1: { value: this.bio.gAvg[1] }, uT0: { value: new THREE.Color(G.tint[0]).multiplyScalar(G.k ?? 0.34) }, uT1: { value: new THREE.Color(G.tint[1]).multiplyScalar(G.k ?? 0.34) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aI; uniform sampler2D tH, tM1, tM2; uniform float uTime, uSz[3]; uniform vec4 uC[3], uG; uniform vec3 uT0, uT1, uG0, uG1; uniform float uL[3]; varying vec3 vT, vB; varying float vH; vec3 gN; ${HUV} ${GNOISE}`)
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n { int k = int(min(aI.w * 3.0, 2.0)); vMapUv = uC[k].xy + uv * uC[k].zw; }')
        .replace('#include <beginnormal_vertex>', `vec2 gp = cameraPosition.xz + mod(aI.xy * uG.x - cameraPosition.xz + uG.x * 0.5, uG.x) - uG.x * 0.5; float gh0 = texture2D(tH, huv(gp)).r;
          gN = normalize(vec3(gh0 - texture2D(tH, huv(gp + vec2(1.5, 0.0))).r, 1.5, gh0 - texture2D(tH, huv(gp + vec2(0.0, 1.5))).r)); vec3 objectNormal = gN;`)
        .replace('#include <begin_vertex>', `vec2 mu = (gp + ${TE.toFixed(1)}) / ${(2 * TE).toFixed(1)}; vec2 m1 = texture2D(tM1, mu).rg; vec4 m2 = texture2D(tM2, mu); float mac = gvn(gp * 0.045) * 0.6 + gvn(gp * 0.19 + 7.0) * 0.4, dst = distance(gp, cameraPosition.xz);
          float den = uG.y * (1.0 - smoothstep(0.08, 0.35, m1.r)) * (1.0 - smoothstep(0.25, 0.8, m1.g)) * (1.0 - smoothstep(0.1, 0.4, m2.a)) * (1.0 - 0.75 * smoothstep(0.4, 0.65, m2.g)) * smoothstep(0.8, 0.88, gN.y) * step(uG.w - 0.22, gh0) * (0.35 + 0.95 * mac);
          float on = step(fract(aI.z * 7.31 + aI.x * 3.7), den) * (1.0 - smoothstep(uG.x * 0.36, uG.x * 0.5, dst)); int kk = int(min(aI.w * 3.0, 2.0)); float sc = uSz[kk] * uG.z * (0.7 + 0.75 * aI.z) * on * (1.0 + dst * 0.008), an = aI.z * 6.283;
          vec3 lp = vec3(position.x * cos(an) + position.z * sin(an), position.y, position.z * cos(an) - position.x * sin(an)) * sc; float sw = position.y * position.y * sc * 0.16; lp.x += sw * sin(uTime * 2.1 + gp.x * 0.35 + gp.y * 0.2); lp.z += sw * 0.6 * cos(uTime * 1.7 + gp.y * 0.4);
          vec3 transformed = lp + vec3(gp.x, gh0 - 0.03, gp.y); float gs = (0.8 + 0.42 * mac) * mix(1.0, m2.r, 0.8); vT = mix(uT0, uT1, gvn(gp * 0.11 + 3.0)) * gs * (0.85 + 0.3 * aI.z) * uL[kk]; vB = mix(uG0, uG1, smoothstep(0.38, 0.62, m2.g)) * gs * uL[kk]; vH = position.y;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT, vB; varying float vH; uniform vec3 uAmb;').replace('#include <map_fragment>', ALPHA + '\n { float l = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = l * mix(vB, vT, smoothstep(0.0, 0.75, vH)); }').replace('#include <normal_fragment_begin>', NOFLIP).replace('#include <lights_fragment_end>', AMB);
    };
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = this.sun; m.userData.noCull = true; m.name = 'grass'; this.scene.add(m);
  }
  async rocks(list, physics) {
    if (!list.length) return; const J = await getJ('rocks/rocks.json'), mat = rockMaterial(this.T.uniforms, this.bio.top), geos = {}, groups = new Map(), m = new M4(), q = new Q(), e = new THREE.Euler();
    const geo = (n) => { if (geos[n]) return geos[n]; const r = J[n], s = r.s / 9999, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(r.p.map(v => v * s), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(r.n.map(v => Math.max(-127, Math.min(127, Math.round(v * 1.28))))), 3, true)); g.setIndex(r.i); g.computeBoundingSphere(); return geos[n] = { g, d: Math.max(...r.d), P: new Float32Array(r.p.map(v => v * s)), I: new Uint32Array(r.i) }; };
    for (const r of list) {
      const G = geo(r.n), s = r.size / G.d, cl = /cliff|face/.test(r.n), sink = cl ? 0.22 : 0.16, h = J[r.n].d[1] * s; q.setFromEuler(e.set(r.rx, r.r, r.rz)); const y = r.y - h * sink; m.compose(new V3(r.x, y, r.z), q, new V3(s, s, s)); const k = r.n + Math.floor((r.x + 340) / 170) + ',' + Math.floor((r.z + 340) / 170); if (!groups.has(k)) groups.set(k, [G, []]); groups.get(k)[1].push(m.clone());
      if (r.size > 0.9 && Math.abs(r.x) < 308 && r.z < 308 && r.z > -300) { const P = G.P.map(v => v * s), d = (cl ? R.ColliderDesc.trimesh(P, G.I) : R.ColliderDesc.convexHull(P)) || R.ColliderDesc.ball(r.size / 2); d.setTranslation(r.x, y, r.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }); physics.world.createCollider(d); }
    }
    for (const [G, L] of groups.values()) { const im = new THREE.InstancedMesh(G.g, mat, L.length); L.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = im.receiveShadow = this.sun; im.computeBoundingSphere(); im.computeBoundingBox(); im.name = 'rock'; this.scene.add(im); }
  }
}
// 식물 그림 칸마다 평균 밝기 (불투명한 곳만)
function lumOf(im, J) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 128, 64); const d = x.getImageData(0, 0, 128, 64).data, o = {}, l = (v) => Math.pow(v / 255, 2.2); for (const n in J) { const [u, v, w, h] = J[n]; let s = 0, k = 0; for (let j = Math.floor(v * 64); j < (v + h) * 64; j++) for (let i = Math.floor(u * 128); i < (u + w) * 128; i++) { const q = (j * 128 + i) * 4; if (d[q + 3] > 130) { s += l(d[q]) * 0.3 + l(d[q + 1]) * 0.55 + l(d[q + 2]) * 0.15; k++; } } o[n] = k ? s / k : 0.1; } return o; }
function cross(n, w, h, u, v, uw, vh) { const p = [], N = [], t = [], ix = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, b = p.length / 3; p.push(-c, 0, -s, c, 0, s, c, h, s, -c, h, -s); for (let i = 0; i < 4; i++) N.push(0, 1, 0); t.push(u, v, u + uw, v, u + uw, v + vh, u, v + vh); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); return g; }

// 바위 재질: 땅의 비탈 바위 사진을 옆 · 위에서 비춰 입힘. 윗면은 이끼 · 눈
export function rockMaterial(TU, top) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9 }); m.name = 'rock'; m.customProgramCacheKey = () => 'rock' + (top || '');
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tGD: TU.tGD, tGN: TU.tGN, gInv: TU.gInv, gTint: TU.gTint });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW, vRN; varying float vRB;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vRW = (instanceMatrix * vec4(position, 1.0)).xyz; vRN = normalize(mat3(instanceMatrix) * normal); vRB = vRW.y - instanceMatrix[3].y;
      #else
        vRW = (modelMatrix * vec4(position, 1.0)).xyz; vRN = normalize(mat3(modelMatrix) * normal); vRB = 9.0;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      varying vec3 vRW, vRN; varying float vRB; uniform sampler2DArray tGD, tGN; uniform float gInv[5]; uniform vec3 gTint[5]; vec3 rNrm; ${GNOISE}`)
      .replace('#include <map_fragment>', `{
        vec3 N = normalize(vRN), a = abs(N), dX = dFdx(vRW), dY = dFdy(vRW); vec2 q, ax, ay; vec3 T, B; float s = gInv[2] * 1.7;
        if (a.y > 0.72) { q = vRW.xz; ax = dX.xz; ay = dY.xz; T = vec3(1, 0, 0); B = vec3(0, 0, -1); } else if (a.x > a.z) { q = vRW.zy; ax = dX.zy; ay = dY.zy; T = vec3(0, 0, 1); B = vec3(0, -1, 0); } else { q = vRW.xy; ax = dX.xy; ay = dY.xy; T = vec3(1, 0, 0); B = vec3(0, -1, 0); }
        vec3 c = textureGrad(tGD, vec3(q * s, 2.0), ax * s, ay * s).rgb * gTint[2], n = textureGrad(tGN, vec3(q * s, 2.0), ax * s, ay * s).rgb; n.xy = n.xy * 2.0 - 1.0; rNrm = T * n.x + B * n.y; float mac = gvn(vRW.xz * 0.8 + vRW.y);
        c *= 0.82 + 0.4 * mac;
        ${top ? `{ float k = smoothstep(${top === 'snow' ? '0.45, 0.68' : '0.55, 0.85'}, N.y + (mac - 0.5) * 0.35 + (n.z - 0.5) * 0.3); float s1 = gInv[${top === 'snow' ? 1 : 0}]; vec3 tc = textureGrad(tGD, vec3(vRW.xz * s1, ${top === 'snow' ? '1.0' : '0.0'}), dX.xz * s1, dY.xz * s1).rgb * gTint[${top === 'snow' ? 1 : 0}]; c = mix(c, tc${top === 'snow' ? '' : ' * vec3(0.75, 0.95, 0.6)'}, k * ${top === 'snow' ? '1.0' : '0.75'}); rNrm *= 1.0 - k * 0.6; }` : ''}
        c *= mix(0.5, 1.0, smoothstep(0.0, 0.9, vRB)); diffuseColor.rgb = c;
      }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(normalize(vRN) + rNrm * 0.9), 0.0)).xyz);');
  };
  return m;
}
