// 윗면에 쌓인 눈 · 모래: 지붕 · 차 · 상자처럼 하늘을 보는 면에만 (집 안 바닥 재질은 skip 으로 뺌)
import * as THREE from 'three';

const KIND = { snow: { c: 0xe6ecf2, k: 0.94, lo: 0.42, hi: 0.74 }, desert: { c: 0xb8906a, k: 0.45, lo: 0.5, hi: 0.95 } };

export function coverTops(scene, bio, skip = new Set()) {
  const C = KIND[bio.id]; if (!C) return; const seen = new Set(), c = new THREE.Color(C.c), f = (v) => v.toFixed(3);
  const code = `{ float cv = smoothstep(${f(C.lo)}, ${f(C.hi)}, inverseTransformDirection(normal, viewMatrix).y) * ${f(C.k)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)}), cv); roughnessFactor = mix(roughnessFactor, 0.86, cv); metalnessFactor *= 1.0 - cv; }\n#include <lights_physical_fragment>`;
  scene.traverse((o) => {
    if (!o.isMesh || o.userData.noCull || o.userData.dyn || !(o.userData.static || o.isInstancedMesh)) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (seen.has(m) || skip.has(m) || !m.isMeshStandardMaterial || m.transparent) continue; seen.add(m);
      const f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey(); m.customProgramCacheKey = () => k0 + 'cover'; m.needsUpdate = true;
      m.onBeforeCompile = (sh, r) => { f0.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', code); };
    }
  });
}
