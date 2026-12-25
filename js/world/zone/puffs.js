// 불길 · 연기 기둥: 조각 수백 장을 그리기 두 번으로 (연기 = 보통 섞기, 불 = 더하기). 움직임은 전부 셰이더에서
import * as THREE from 'three';
import { U } from '../night.js';

const tex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * 26, R = 16 + r() * 22, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); };
export class Puffs {
  constructor() { this.s = []; this.f = []; }
  // 연기 기둥: 밑동 (x, y, z), 높이 h, 밑 크기 s0 → 꼭대기 s1, 기울기 lean, 조각 n
  smoke(x, y, z, { h = 14, s0 = 1.6, s1 = 7, lean = [4, 1.5], n = 7, a = 0.34, sp = 0.13 } = {}) { const p = Math.random(); for (let i = 0; i < n; i++) this.s.push([x, y, z, p + i / n, h, s0, s1, a, lean[0], lean[1], sp, Math.random()]); }
  fire(x, y, z, { s = 1.5, n = 4 } = {}) { for (let i = 0; i < n; i++) this.f.push([x + (Math.random() - 0.5) * s * 0.7, y, z + (Math.random() - 0.5) * s * 0.7, i / n + Math.random() * 0.1, s * 1.5, s, s * 0.3, 0.9, 0.2, 0.1, 0.9 + Math.random() * 0.5, Math.random()]); }
  build(scene) {
    const map = tex(); for (const [L, add] of [[this.s, false], [this.f, true]]) {
      if (!L.length) continue; const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = L.length;
      const A = [0, 1, 2].map(() => new Float32Array(L.length * 4)); L.forEach((v, i) => { for (let k = 0; k < 12; k++) A[k >> 2][i * 4 + (k & 3)] = v[k]; }); ['aA', 'aB', 'aC'].forEach((n, k) => g.setAttribute(n, new THREE.InstancedBufferAttribute(A[k], 4)));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: map }, uTime: U.uTime }, fog: true, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: `attribute vec4 aA, aB, aC; uniform float uTime; varying vec2 vUv; varying vec4 vC;
          #include <fog_pars_vertex>
          void main() { float u = fract(aA.w + uTime * aC.z), s = mix(aB.y, aB.z, ${add ? 'u' : 'pow(u, 0.8)'}), r = aC.w * 6.28 + uTime * (aC.w - 0.5) * 0.4 + u * 2.0; vec2 c = position.xy; ${add ? 'c.y *= 1.35;' : 'c = mat2(cos(r), sin(r), -sin(r), cos(r)) * c;'} vUv = uv;
            vec3 p = aA.xyz + vec3(aC.x * u * u, aB.x * u, aC.y * u * u) + vec3(sin(uTime * ${add ? '7.0' : '0.4'} + aC.w * 40.0), 0.0, cos(uTime * ${add ? '6.0' : '0.3'} + aC.w * 30.0)) * s * ${add ? '0.12' : '0.1'};
            vec4 mvPosition = viewMatrix * vec4(p, 1.0); mvPosition.xy += c * s; float al = aB.w * smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(${add ? '0.35, 1.0' : '0.55, 1.0'}, u)); vC = vec4(${add ? 'mix(vec3(2.6, 1.15, 0.28), vec3(1.5, 0.28, 0.05), u)' : 'mix(vec3(0.022, 0.02, 0.019), vec3(0.085, 0.08, 0.078), u)'}, al * smoothstep(0.4, 2.0, -mvPosition.z)); gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }`,
        fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vC;
          #include <fog_pars_fragment>
          void main() { gl_FragColor = vec4(vC.rgb, texture2D(map, vUv).a * vC.a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            ${add ? 'float ff = exp(-pow(vFogDepth * 0.003, 2.0)); gl_FragColor.a *= ff;' : '#include <fog_fragment>'}
          }`,
      })); m.frustumCulled = false; m.renderOrder = 1; m.userData.noCull = m.userData.dyn = true; m.name = add ? 'fire' : 'smoke'; scene.add(m);
    }
  }
}
