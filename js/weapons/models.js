// 1인칭 손 + 무기 모델: 에셋 키트(assets/viewmodel.js)를 게임용으로 연결
import * as THREE from 'three';

export function buildViewmodels(kit) {
  const vm = kit.viewmodel();
  const flashTex = kit.vfx.textures.flash;
  const flashSprite = (muzzle) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.position.copy(muzzle.position); s.position.z -= 0.03; s.visible = false; s.renderOrder = 5;
    muzzle.parent.add(s); return s;
  };
  const out = {};
  for (const [k, v] of Object.entries(vm)) {
    const m = { group: v.group, hip: v.hip, ads: v.ads, hipRot: v.hipRot || [0, 0.03, 0], mag: v.mag || null, slide: v.slide || null, muzzle: v.muzzle || null, anim: v.anim || null };
    if (v.muzzle) m.flash = flashSprite(v.muzzle);
    for (const part of [m.mag, m.slide]) if (part) part.userData.base = part.position.clone();
    v.group.traverse(o => { o.frustumCulled = false; if (o.isMesh) o.castShadow = o.receiveShadow = false; });
    m.root = new THREE.Group(); m.root.add(v.group); m.root.visible = false;
    out[k] = m;
  }
  return out;
}
