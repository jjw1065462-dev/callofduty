// 중기관총 거치포 모형 (assets/props/post): 바닥판(고정) · 회전대 rot(방패 · 탄약통 · 발판) · 총 받침 yoke(좌우) · 쌍열 총 gun(위아래)
//   앞 = +z. 거치포를 부를 때 처음 받아 옴 (평소에는 메모리를 쓰지 않게). 못 받으면 상자로 만든 모형
import * as THREE from 'three';
import { RaidProps } from '../world/raidProps.js';
import { SKIN } from './vehicleSkins.js';

const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
export const POST_EYE = [0, 1.77, -0.92];   // 사수 눈 자리 (회전대 기준)
export const GUN_Y = 1.235, GUN_Z = 0.2;    // 총이 위아래로 도는 축
const SIDE = 0.165, MUZ = 1.12;             // 두 총구: 축에서 좌우 · 앞으로
let set = null;
// 그림을 미리 받기 (장비로 골랐거나 누가 부를 때)
export const loadPost = () => set ??= (SKIN.pbr ? new RaidProps(SKIN.pbr).load(['post']) : Promise.resolve(null)).then(P => P?.geo.has('post/base') ? P : null).catch(() => null);

export function postModel() {
  const g = new THREE.Group(), rot = grp(g), yoke = grp(rot, 0, 0, 0.06), gun = grp(yoke, 0, GUN_Y, GUN_Z - 0.06); g.name = 'mgpost';
  const muzzles = [-SIDE, SIDE].map(x => { const o = new THREE.Object3D(); o.position.set(x, 0, MUZ); gun.add(o); return o; });
  const M = { g, rot, yoke, gun, muzzles, wheels: [] };
  M.ready = loadPost().then((P) => {
    if (!P) { fallback(M); return; }
    const mat = P.mat.get('post'), put = (p, id, y = 0, z = 0) => { const m = new THREE.Mesh(P.geo.get('post/' + id), mat); m.position.set(0, y, z); m.castShadow = m.receiveShadow = true; p.add(m); };
    put(g, 'base'); put(rot, 'rot'); put(yoke, 'yoke', 0, -0.06); put(gun, 'gun', -GUN_Y, -GUN_Z);   // 부품 좌표는 모두 거치포 가운데 바닥 기준
  });
  return M;
}
function fallback({ g, rot, yoke, gun }) {
  const olive = new THREE.MeshStandardMaterial({ color: 0x4a5236, roughness: 0.7, metalness: 0.3 }), dark = new THREE.MeshStandardMaterial({ color: 0x202320, roughness: 0.5, metalness: 0.6 });
  const box = (p, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); };
  box(g, 1.4, 0.2, 1.4, dark, 0, 0.1, 0); box(rot, 0.4, 0.8, 0.4, olive, 0, 0.6, 0); box(rot, 0.5, 0.06, 0.5, dark, 0, 0.12, -0.92);
  for (const s of [-1, 1]) { box(rot, 0.6, 1.2, 0.04, olive, s * 0.62, 1.1, 0.42); box(gun, 0.09, 0.12, 0.7, dark, s * SIDE, 0, -0.1); box(gun, 0.04, 0.04, 0.95, dark, s * SIDE, 0.02, 0.65); }
  box(rot, 0.64, 0.5, 0.04, olive, 0, 0.75, 0.42); box(yoke, 0.3, 0.3, 0.12, dark, 0, 1.0, 0.1);
}
