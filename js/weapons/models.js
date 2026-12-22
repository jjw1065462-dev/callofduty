// 1인칭 손 + 무기 모델: 에셋 키트(assets/viewmodel.js)를 게임용으로 연결
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';

export function buildViewmodels(kit) {
  const vm = kit.viewmodel({ hd: true });
  const flashTex = kit.vfx.textures.flash;
  const flashSprite = (muzzle) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.position.copy(muzzle.position); s.position.z -= 0.03; s.visible = false; s.renderOrder = 5;
    muzzle.parent.add(s); return s;
  };
  // 앞으로 뻗는 불꽃: 불꽃 그림 2장을 십자로 겹침 (총열 방향 -z)
  const flameTex = kit.vfx.textures.flame;
  const flameMat = new THREE.MeshBasicMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
  // 판 2장: 밑동이 원점, 길이는 -z 방향 → scale (폭, 폭, 길이)
  const pa = new THREE.PlaneGeometry(1, 1); pa.translate(0, 0.5, 0); pa.rotateX(-Math.PI / 2);
  const pb = pa.clone(); pb.rotateZ(Math.PI / 2);
  const flameGeo = mergeGeometries([pa, pb]);
  const flameMesh = (muzzle) => {
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.copy(muzzle.position); f.visible = false; f.renderOrder = 5; f.frustumCulled = false;
    muzzle.parent.add(f); return f;
  };
  const out = {};
  for (const [k, v] of Object.entries(vm)) {
    const m = { group: v.group, hip: v.hip, ads: v.ads, hipRot: v.hipRot || [0, 0.03, 0], mag: v.mag || null, slide: v.slide || null, muzzle: v.muzzle || null, anim: v.anim || null, arms: v.arms || null, pilot: v.pilot || null, spin: v.spin || null };
    if (v.muzzle) { m.flash = flashSprite(v.muzzle); if (flameTex) m.flame = flameMesh(v.muzzle); }
    if (v.alt) { m.alt = { muzzle: v.alt.muzzle, slide: v.alt.slide || null, flash: flashSprite(v.alt.muzzle), flame: flameTex ? flameMesh(v.alt.muzzle) : null }; if (m.alt.slide) m.alt.slide.userData.base = m.alt.slide.position.clone(); }   // 쌍발: 반대쪽 총
    for (const part of [m.mag, m.slide]) if (part) part.userData.base = part.position.clone();
    v.group.traverse(o => { o.frustumCulled = false; if (o.isMesh) o.castShadow = o.receiveShadow = false; });
    m.root = new THREE.Group(); m.root.add(v.group); m.root.visible = false;
    out[k] = m;
  }
  // 같은 손 모델을 쓰는 무기 (한 번에 하나만 들 수 있는 칸끼리): 폭발 DMR = DMR, 집속탄·대전차 = 로켓, 점착 유탄 = 유탄, 세열·점착 수류탄 = 고폭 수류탄
  const alias = { xdmr: 'dmr', crocket: 'rocket', athe: 'rocket', stickygl: 'launcher', frag: 'grenade', sticky: 'grenade' };
  for (const [k, src] of Object.entries(alias)) if (out[src]) out[k] = out[src];
  return out;
}
