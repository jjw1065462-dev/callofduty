// 물: 바다 · 늪 웅덩이 · 언 호수. 깊이는 높이 그림에서 읽어 물가가 옅어지고 거품이 생김
import * as THREE from 'three';
import { LITE } from '../../settings.js';
import { U } from '../night.js';
import { HUV, GNOISE, TE } from './terrain.js';

export function makeWater(scene, T, { y = 0, kind = 'pond', w = 2 * TE, d = 2 * TE, x = 0, z = 0, col = 0x1c3038, shallow = 0x4a5e58 } = {}) {
  const ice = kind === 'ice', g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: ice ? 0.22 : 0.06, metalness: 0, transparent: !ice, depthWrite: ice, envMapIntensity: 1.25 }); m.customProgramCacheKey = () => 'water' + kind;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tH: { value: T.heightTexture() }, uTime: U.uTime, uD: { value: new THREE.Color(col) }, uS: { value: new THREE.Color(shallow) }, uY: { value: y } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; uniform sampler2D tH; uniform float uTime, uY; uniform vec3 uD, uS; ${HUV} ${GNOISE}
      float wh(vec2 p) { ${kind === 'sea' ? 'return gvn(p * 0.22 + uTime * vec2(0.35, 0.22)) * 0.9 + gvn(p * 0.7 - uTime * vec2(0.3, 0.55)) * 0.34 + gvn(p * 2.3 + uTime * vec2(0.9, 0.4)) * 0.1;' : ice ? 'return gvn(p * 0.5) * 0.12 + gvn(p * 3.0) * 0.03;' : 'return gvn(p * 0.9 + uTime * vec2(0.16, 0.1)) * 0.16 + gvn(p * 2.7 - uTime * vec2(0.2, 0.3)) * 0.06;'} }`)
      .replace('#include <map_fragment>', `vec2 wp = vWP.xz, hu = huv(wp); float inb = step(0.0, hu.x) * step(hu.x, 1.0) * step(0.0, hu.y) * step(hu.y, 1.0), dep = mix(9.0, uY - texture2D(tH, clamp(hu, 0.0, 1.0)).r, inb), dc = distance(vWP, cameraPosition);
        ${ice ? `float cr = abs(gvn(wp * 0.35) - 0.5) + 0.25 * abs(gvn(wp * 1.4 + 9.0) - 0.5), fr = gvn(wp * 0.12 + 4.0); diffuseColor.rgb = mix(uD, uS, 0.35 + 0.65 * smoothstep(0.35, 0.7, fr + 0.2 * gvn(wp * 1.9))) + vec3(0.35) * (1.0 - smoothstep(0.0, 0.03, cr)); float snowy = smoothstep(0.5, 0.72, gvn(wp * 0.21 + 40.0) + 0.2 * gvn(wp * 1.3)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.95), snowy * 0.9);`
          : `float t = smoothstep(0.0, ${kind === 'sea' ? '2.6' : '0.7'}, dep); diffuseColor.rgb = mix(uS, uD, t); diffuseColor.a = smoothstep(0.0, ${kind === 'sea' ? '0.5' : '0.3'}, dep) * mix(0.62, 0.97, t);
             ${kind === 'sea' ? 'float fo = smoothstep(0.55, 0.0, dep + 0.22 * sin(uTime * 0.8 + wp.x * 0.05 + gvn(wp * 0.1) * 6.0) - 0.1) * smoothstep(0.35, 0.65, gvn(wp * 1.3 + uTime * vec2(0.1, 0.3))); fo += 0.6 * smoothstep(0.86, 0.95, wh(wp) / 1.25) * t; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.84, 0.84), clamp(fo, 0.0, 0.9)); diffuseColor.a = max(diffuseColor.a, fo * 0.9 * step(0.0, dep));' : 'float sc = ' + (kind === 'creek' ? '0.0 * ' : '') + 'smoothstep(0.6, 0.72, gvn(wp * 0.25 + 3.0) * 0.7 + gvn(wp * 2.2) * 0.35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.2, 0.07), sc * 0.85); diffuseColor.a = max(diffuseColor.a, sc * smoothstep(0.02, 0.2, dep) * 0.95);'}`}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; ${ice ? 'roughnessFactor = mix(0.18, 0.9, snowy);' : kind === 'sea' ? 'roughnessFactor = mix(0.07, 0.3, smoothstep(20.0, 250.0, dc)) + fo * 0.5;' : 'roughnessFactor = mix(0.05, 0.75, sc);'}`)
      .replace('#include <normal_fragment_maps>', `{ float e = 0.12 + dc * 0.004, h0 = wh(wp); vec3 wn = normalize(vec3(h0 - wh(wp + vec2(e, 0.0)), e * ${ice ? '6.0' : LITE ? '1.6' : '1.25'}, h0 - wh(wp + vec2(0.0, e)))); wn = normalize(mix(wn, vec3(0, 1, 0), smoothstep(60.0, 400.0, dc) * 0.7)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`);
  };
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.updateMatrixWorld(); o.matrixAutoUpdate = false; o.receiveShadow = false; o.castShadow = false; o.renderOrder = ice ? 0 : 1; o.name = 'water'; o.userData.static = o.userData.noCull = true; scene.add(o); return o;
}
