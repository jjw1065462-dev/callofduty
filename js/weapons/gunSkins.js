// 총 · 투척물 · 칼의 실사 모델 (assets/guns/<이름>.glb + 질감 3장)
//   절차 생성 모델(viewmodel.js)이 손 위치 · 움직임 · 재장전을 맡고, 겉모습만 이 모델로 바꿔 끼움
//   GLB 안의 이름: body(몸통) · mag · slide · pump · bolt · spin → 같은 이름의 움직이는 부품에 붙음, lod = 적 병사용
//   들고 있는 무기만 받아 올림 (질감이 커서 전부 올리면 메모리를 많이 씀)
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/jsm/loaders/GLTFLoader.js';

const BASE = new URL('../../assets/guns/', import.meta.url).href;
const PARTS = ['mag', 'slide', 'pump', 'bolt', 'spin', 'pin'];
// 무기 → { src 모델 파일, ads 정조준 높이, muz 총구, tint 색, lens 렌즈 [높이, 앞뒤, 반지름], sight 조준기를 내리는 높이 / false 떼기 }
export const SKINS = {
  rifle: { sight: -0.0365, ads: [0, -0.0915, -0.26], muz: [0, 0.025, -0.54] },
  irifle: { lens: [[0.134, 0.064, 0.0205]], ads: [0, -0.134, -0.27], muz: [0, 0.042, -0.59] },
  dmr: { ads: [0, -0.099, -0.28], muz: [0, 0.021, -0.62] },
  xdmr: { ads: [0, -0.1085, -0.27], muz: [0, 0.037, -0.59] },
  sniper: { ads: [0, -0.103, -0.26], muz: [0, 0.031, -0.755] },
  shotgun: { ads: [0, -0.058, -0.4], muz: [0, 0.028, -0.7] },
  launcher: { ads: [0, -0.112, -0.44], muz: [0, 0.055, -0.56] },
  stickygl: { src: 'launcher', tint: 0xa8c070, ads: [0, -0.112, -0.44], muz: [0, 0.055, -0.56] },
  mg: { sight: false, ads: [0, -0.098, -0.34], muz: [0, 0.027, -0.71] },
  lmg: { ads: [0, -0.157, -0.3], muz: [0, 0.057, -0.72] },
  dhe: { ads: [0, -0.128, -0.3], muz: [0, 0.045, -0.42], band: [0.0405, 0.045, -0.35, 0xd8a820] },
  minigun: { spinAt: [0.003, 0.0505], ads: [0, -0.2, -0.36], muz: [0, 0.05, -0.815] },
  flamer: { ads: [0, -0.112, -0.3], muz: [0, 0.03, -0.8], pilot: [0, -0.02, -0.78] },
  rocket: { ads: [0.02, -0.128, -0.28], muz: [0, 0.045, -0.56] },
  crocket: { src: 'rocket', tint: 0xd8b060, ads: [0.02, -0.128, -0.28], muz: [0, 0.045, -0.56] },
  athe: { src: 'rocket', tint: 0x707c90, ads: [0.02, -0.128, -0.28], muz: [0, 0.045, -0.56] },
  pistol: { ads: [0, -0.051, -0.34], muz: [0, 0.027, -0.21] },
  bpistol: { ads: [0, -0.052, -0.34], muz: [0, 0.035, -0.15] },
  mpistol: { ads: [0, -0.045, -0.34], muz: [0, 0.028, -0.145] },
  dualinc: { muz: [0, 0.02, -0.095] },
  grenade: {}, frag: {}, sticky: {}, impact: {}, flash: {}, knife: {},
};

const cache = new Map();   // 파일 이름 → Promise<{ parts, mat }>
let texLoader = null, gltf = null, half = false, aniso = 4;
export function setupGunSkins({ touch = false, anisotropy = 4 } = {}) { half = touch; aniso = anisotropy; }

function texture(url, srgb) {
  texLoader ??= new THREE.TextureLoader();
  return texLoader.loadAsync(url).then((t) => {
    if (half) { const im = t.image, c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; }
    t.flipY = false; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  });
}
export function loadSkin(file) {
  if (!cache.has(file)) {
    gltf ??= new GLTFLoader();
    cache.set(file, Promise.all([gltf.loadAsync(BASE + file + '.glb'), texture(BASE + file + '_d.jpg', true), texture(BASE + file + '_n.jpg'), texture(BASE + file + '_r.jpg')]).then(([g, map, normalMap, orm]) => {
      const parts = {}; g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        const A = o.geometry.attributes, n = A.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3); U[i * 2] = A.uv.getX(i); U[i * 2 + 1] = A.uv.getY(i); }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.BufferAttribute(U, 2)); q.setIndex(o.geometry.index);
        parts[o.name || o.parent.name] = q;
      });
      return { parts, map, normalMap, orm };
    }));
    cache.get(file).catch(() => cache.delete(file));
  }
  return cache.get(file);
}
const skinMat = (S, tint) => new THREE.MeshStandardMaterial({ map: S.map, normalMap: S.normalMap, roughnessMap: S.orm, metalnessMap: S.orm, aoMap: S.orm, roughness: 1, metalness: 1, color: tint ?? 0xffffff });

// 움직이지 않는 기본 자세에서 부품(part)의 겉모습을 바꿈: 총 좌표로 구운 도형을 그 부품의 좌표로 옮겨 붙임
const _i = new THREE.Matrix4(), _r = new THREE.Matrix4();
function relTo(part, root) { _r.identity(); for (let o = part; o && o !== root; o = o.parent) { if (o.userData.base) { const p = o.position.clone(); o.position.copy(o.userData.base); o.updateMatrix(); o.position.copy(p); } else o.updateMatrix(); _r.premultiply(o.matrix); } return _i.copy(_r).invert(); }
function strip(node, keep) {
  for (const c of [...node.children]) {
    if (keep.has(c) || c.isSprite || c.userData.fx) continue;
    if (c.isMesh) { node.remove(c); c.geometry.dispose(); } else strip(c, keep);
  }
}
// v: { group, arms, mag, slide, … } (viewmodel.js 가 돌려주는 것)
export async function skinGun(v, key) {
  const C = SKINS[key]; if (!C || v.skinned) return v; v.skinned = true;
  let S; try { S = await loadSkin(C.src || key); } catch (e) { console.warn('총 모델', key, e); v.skinned = false; return v; }
  const mat = skinMat(S, C.tint); for (const g of v.pair || [v]) dress(g, S, mat, C);
  if (C.muz && v.muzzle) { for (const m of [v.muzzle, v.alt?.muzzle]) m?.position.set(...C.muz); }
  if (C.ads) v.ads = C.ads; if (C.hip) v.hip = C.hip;
  return v;
}
function dress(v, S, mat, C) {
  const root = v.item || v.group, movers = PARTS.map(p => v[p]).filter(Boolean), keep = new Set([...Object.values(v.arms || {}).map(a => a.group), ...movers, v.sight, v.pilot, v.muzzle].filter(Boolean));
  const put = (parent, geo) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.name = 'skin'; if (parent !== root) m.applyMatrix4(relTo(parent, root)); parent.add(m); };
  if (C.spinAt && v.spin) { v.spin.position.x = C.spinAt[0]; v.spin.position.y = C.spinAt[1]; }
  if (C.pilot && v.pilot) v.pilot.position.set(...C.pilot);
  strip(root, keep); for (const p of movers) strip(p, keep);
  for (const [name, geo] of Object.entries(S.parts)) if (name !== 'lod') put(v[name] || root, geo);
  // 렌즈가 없는 모델의 조준경 뒤쪽을 유리로 막음
  for (const [y, z, r] of C.lens || []) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshStandardMaterial({ color: 0x0c1c2a, roughness: 0.06, metalness: 0.7 })); m.position.set(0, y, z); m.name = 'skin'; m.frustumCulled = false; root.add(m); }
  if (C.band) { const [r, y, z, c] = C.band, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.02, 28, 1, true), new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, metalness: 0.1 })); m.rotation.x = Math.PI / 2; m.position.set(0, y, z); m.name = 'skin'; m.frustumCulled = false; root.add(m); }   // 탄 종류를 알리는 색 띠
  if (v.sight) { if (C.sight === false) v.sight.parent.remove(v.sight); else v.sight.position.y += C.sight || 0; }
}

// 총 한 자루의 겉모습 (버린 발사관 · 바닥에 놓인 지원 무기 · 상점 그림)
export const gunMesh = (key) => skinMeshes(SKINS[key]?.src || key, null, SKINS[key]?.tint);
// 겉모습만 필요한 곳 (던진 수류탄 · 적 병사 소총): 부품을 한 덩어리로
export async function skinMeshes(file, names, tint) {
  const S = await loadSkin(file), mat = skinMat(S, tint), g = new THREE.Group();
  for (const n of names || Object.keys(S.parts).filter(k => k !== 'lod')) if (S.parts[n]) g.add(new THREE.Mesh(S.parts[n], mat));
  return g;
}
