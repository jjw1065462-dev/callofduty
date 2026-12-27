// 비안개: 카메라 둘레 상자 안을 바람에 실려 흐르는 옅은 안개 덩이 (그리기 한 번). 상자를 벗어나면 반대쪽에서 다시 들어옴
import * as THREE from 'three';
import { U } from '../night.js';

const BOX = 92;
function tex() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { const px = 128 + (r() + r() - 1) * 92, py = 66 + (r() + r() - 1) * 34, R = 14 + r() * 26, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); } return new THREE.CanvasTexture(c); }
export class Mist {
  // color: 안개 색(함께 바뀜) · roofs: [{x0, x1, z0, z1}] 지붕 아래에는 없음 · ground: 바닥 높이
  constructor(scene, { n = 48, color, roofs = [], a = 0.3 }) {
    const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n;
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { A.set([Math.random() * BOX, 0.5 + Math.random() ** 1.6 * 3.4, Math.random() * BOX, Math.random()], i * 4); B.set([11 + Math.random() * 13, 3 + Math.random() * 3.6, 0.45 + Math.random() * 0.55, 0.6 + Math.random() * 0.9], i * 4); } g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
    const R = Array.from({ length: 4 }, (_, i) => { const r = roofs[i]; return r ? new THREE.Vector4(r.x0, r.z0, r.x1, r.z1) : new THREE.Vector4(1e4, 1e4, 1e4, 1e4); }); this.gain = { value: 1 };
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { map: { value: tex() }, uTime: U.uTime, uFlash: U.uFlash, uCol: { value: color }, uR: { value: R }, uA: { value: a }, uG: this.gain }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aA, aB; uniform float uTime; uniform vec4 uR[4]; varying vec2 vUv; varying float vA, vY;
        void main() { vec3 p = aA.xyz + vec3(uTime * 0.62 * aB.w, 0.25 * sin(uTime * 0.21 + aA.w * 30.0), uTime * 0.24 * aB.w); p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
          vUv = vec2(aA.w > 0.5 ? uv.x : 1.0 - uv.x, uv.y); vec2 d = p.xz - cameraPosition.xz; float l = length(d); vec3 rt = normalize(vec3(-d.y, 0.0, d.x) + vec3(1e-4)); vec3 w = p + rt * position.x * aB.x + vec3(0.0, position.y * aB.y, 0.0); vY = w.y;
          vA = aB.z * smoothstep(3.0, 11.0, l) * smoothstep(${(BOX * 0.5).toFixed(1)}, ${(BOX * 0.36).toFixed(1)}, l); for (int i = 0; i < 4; i++) { vec4 r = uR[i]; if (p.x > r.x - 5.0 && p.z > r.y - 5.0 && p.x < r.z + 5.0 && p.z < r.w + 5.0) vA = 0.0; }
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 uCol; uniform float uA, uG, uFlash; varying vec2 vUv; varying float vA, vY;
        void main() { float a = texture2D(map, vUv).a * vA * uA * uG * smoothstep(-0.05, 1.1, vY); if (a < 0.002) discard; gl_FragColor = linearToOutputTexel(vec4(uCol * 1.55 + vec3(0.05, 0.06, 0.075) * uFlash, a)); }`,
    })); m.frustumCulled = false; m.renderOrder = 3; m.userData.dyn = m.userData.noCull = true; m.name = 'mist'; scene.add(m);
  }
}
