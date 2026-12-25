// 1인칭 손 + 무기 모델: 에셋 키트(assets/viewmodel.js)를 게임용으로 연결
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { skinGun } from './gunSkins.js';

export function buildViewmodels(kit, { gear = false } = {}) {
  const vm = kit.viewmodel({ hd: true, gear });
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
    const m = { group: v.group, hip: v.hip, ads: v.ads, hipRot: v.hipRot || [0, 0.03, 0], mag: v.mag || null, slide: v.slide || null, muzzle: v.muzzle || null, anim: v.anim || null, arms: v.arms || null, pilot: v.pilot || null, spin: v.spin || null, hose: v.hose || null };
    if (v.muzzle) { m.flash = flashSprite(v.muzzle); if (flameTex) m.flame = flameMesh(v.muzzle); }
    if (v.alt) { m.alt = { muzzle: v.alt.muzzle, slide: v.alt.slide || null, flash: flashSprite(v.alt.muzzle), flame: flameTex ? flameMesh(v.alt.muzzle) : null }; if (m.alt.slide) m.alt.slide.userData.base = m.alt.slide.position.clone(); }   // 쌍발: 반대쪽 총
    for (const part of [m.mag, m.slide]) if (part) part.userData.base = part.position.clone();
    v.group.traverse(o => { o.frustumCulled = false; if (o.isMesh) o.castShadow = o.receiveShadow = false; });
    m.root = new THREE.Group(); m.root.add(v.group); m.root.visible = false;
    // 실사 겉모습은 처음 들 때 받아 옴 (weapons.js 가 고른 무기만 부름)
    m.dress = () => m.dressing ??= skinGun(v, k).then(() => {
      if (!v.skinned) m.dressing = null;   // 받기 실패: 다음에 들 때 다시
      m.ads = v.ads; m.hip = v.hip; for (const a of [m, m.alt]) if (a?.muzzle) { a.flash?.position.copy(a.muzzle.position); if (a.flash) a.flash.position.z -= 0.03; a.flame?.position.copy(a.muzzle.position); }
      v.group.traverse(o => { if (o.name === 'skin') o.castShadow = o.receiveShadow = false; });
    });
    out[k] = m;
  }
  return out;
}
