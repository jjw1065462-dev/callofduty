// 환경별 하늘 · 해 · 안개 · 날씨 (setupLighting · Night 와 같은 모양의 물건을 돌려줌 → main.js 는 그대로 부름)
//   하늘은 실사 HDR 을 줄인 사진(jpg), 주변광은 같은 HDR 을 256×128 로 줄인 것, 해 방향 · 색도 거기서 읽은 값(sky.json)
import * as THREE from 'three';
import { LITE, PHONE } from '../../settings.js';
import { RGBELoader } from '../../../lib/jsm/loaders/RGBELoader.js';
import { U, glowTexture } from '../night.js';
import { patchHeightFog } from '../lighting.js';
import { bioUrl, loadImage, HUV } from './terrain.js';

export async function setupBioLighting(scene, quality, renderer, bio) {
  patchHeightFog();
  const J = (await (await fetch(bioUrl('sky/sky.json'))).json())[bio.id], SKY = 1.55 * bio.sky;
  const fogC = new THREE.Color().setRGB(...J.hz).multiplyScalar(SKY * 0.92).lerp(new THREE.Color(bio.fog), 0.45);
  scene.fog = new THREE.FogExp2(fogC, bio.dens); scene.background = fogC.clone();
  const real = new THREE.Vector3(...J.sun).normalize(), el = Math.max(bio.sunEl ?? 0.4, Math.asin(real.y)), hz = Math.hypot(real.x, real.z), sunDir = new THREE.Vector3(real.x / hz * Math.cos(el), Math.sin(el), real.z / hz * Math.cos(el));

  const makeEnv = async () => {
    const hdr = await new RGBELoader().setDataType(THREE.HalfFloatType).loadAsync(bioUrl('sky/' + bio.id + '.hdr')), d = hdr.image.data, a = THREE.DataUtils.toHalfFloat, b = THREE.DataUtils.fromHalfFloat, k = bio.env * 1.7;
    for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = a(Math.min(9, b(d[i + c]) * k));
    hdr.needsUpdate = true; hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(hdr).texture; pm.dispose(); hdr.dispose(); return env;
  };
  const [env0, img] = await Promise.all([makeEnv(), loadImage(bioUrl('sky/' + bio.id + (LITE ? '_s' : '') + '.jpg'))]); let env = scene.environment = env0;
  const map = new THREE.Texture(img); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.minFilter = map.magFilter = THREE.LinearFilter; map.generateMipmaps = false; map.flipY = false; map.needsUpdate = true;
  const disc = J.pk > 100 ? 1 : 0;   // 맑은 하늘만 해가 또렷함
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uFlash: U.uFlash, uFog: { value: fogC }, uSun: { value: real }, uSC: { value: new THREE.Color(bio.sunC) }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uK: { value: new THREE.Vector4(SKY, 1 / J.cut, disc, 0) } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform sampler2D map; uniform float uFlash; uniform vec3 uFog, uSun, uSC, uTint; uniform vec4 uK; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir); vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, min(acos(clamp(d.y, -1.0, 1.0)) * 0.31830989 * uK.y, 0.995));
        vec3 c = texture2D(map, uv).rgb; c = c * uK.x * (1.0 + 0.9 * smoothstep(0.55, 1.0, dot(c, vec3(0.333)))) * mix(vec3(1.0), uTint, smoothstep(0.75, 0.0, d.y));
        float s = max(dot(d, uSun), 0.0); c += uSC * uK.z * (9.0 * smoothstep(0.99985, 0.99995, s) + 0.35 * pow(s, 220.0));
        c = mix(uFog, c, smoothstep(-0.01, 0.13, d.y)); c += vec3(0.5, 0.56, 0.72) * uFlash * 0.5;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const hemi = new THREE.HemisphereLight(bio.hemi[0], bio.hemi[1], bio.hemi[2] * 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight(bio.sunC, bio.sun); sun.position.copy(sunDir).multiplyScalar(90); scene.add(sun, sun.target);
  const sc = sun.shadow.camera; sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 5; sc.far = 260; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06;
  const apply = (q) => { sun.castShadow = q !== 'low' && !(LITE && q !== 'high'); const n = q === 'high' ? 4096 : 2048; if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null; } };
  apply(quality);
  const L = { sun, hemi, sky, apply, sunDir, env, bio, fogC, ground: () => 0,
    flash: (f) => { if (L._f === f) return; L._f = f; sun.intensity = bio.sun + f * 3; hemi.intensity = bio.hemi[2] * 1.3 + f * 1.6; },
    follow: (p) => {   // 그림자 범위(±62m)를 플레이어 둘레로 (땅 높이도 따라감)
      const st = 124 / sun.shadow.mapSize.x * 8, x = Math.round(p.x / st) * st, z = Math.round(p.z / st) * st, y = Math.round(L.ground(p.x, p.z)), t = sun.target.position;
      if (t.x === x && t.z === z && t.y === y) return; t.set(x, y, z); sun.target.updateMatrixWorld(); sun.position.copy(sunDir).multiplyScalar(120).add(t);
    },
    rebuildEnv: async () => { env = L.env = scene.environment = await makeEnv(); map.needsUpdate = true; } };
  renderer.toneMappingExposure = 1.06 * bio.exp;
  return L;
}

// 날씨: 카메라 둘레 상자 안에서 도는 작은 조각 하나로 비 · 눈 · 모래먼지 · 재 · 꽃가루를 모두 그림. Night 와 같은 부름말
const WX = {   // n: 조각 수(PC) · vel · size(가로, 길이) · col · a · sw: 휘날림
  rain: { n: 6000, vel: [1.6, -12, 0.8], size: [0.009, 0.55], col: 0xc4ccd4, a: 0.3, sw: 0, bolt: 1 },
  snow: { n: 5200, vel: [1.5, -1.5, 0.7], size: [0.02, 0], col: 0xffffff, a: 0.85, sw: 0.5 },
  dust: { n: 1500, vel: [6.5, -0.25, 2.4], size: [0.012, 0.22], col: 0xe4cfa6, a: 0.4, sw: 0.4, puff: [0xd8bf94, 0.11, 7] },
  ash: { n: 1300, vel: [0.7, -0.55, 0.3], size: [0.0065, 0], col: 0x4a4542, a: 0.7, sw: 0.7, ember: 1, puff: [0x8a7a70, 0.06, 1.2] },
  wind: { n: 420, vel: [2.6, -0.35, 1.2], size: [0.016, 0], col: 0xe6deb8, a: 0.55, sw: 0.8 },
  mist: { n: 300, vel: [0.3, 0.05, 0.2], size: [0.013, 0], col: 0xd8d8b0, a: 0.5, sw: 1, puff: [0xb4bcb4, 0.16, 0.6] },
};
export class Day {
  constructor(scene, { light, bio, terrain, quality }) {
    this.light = light; this.bio = bio; this.wx = WX[bio.wx] || WX.wind; this.poolT = 0; this.lamps = []; this.nextBolt = 25 + Math.random() * 30; this._v = new THREE.Vector3(); this._q = new THREE.Quaternion();
    const W = this.wx, N = Math.round(W.n * (PHONE ? 0.3 : LITE ? 0.45 : quality === 'high' ? 1 : 0.7)), pos = new Float32Array(N * 12), seed = new Float32Array(N * 16), idx = [];
    for (let i = 0; i < N; i++) { const s = [Math.random(), Math.random(), Math.random(), Math.random()]; [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]].forEach((c, j) => { pos.set([c[0], c[1], 0], (i * 4 + j) * 3); seed.set(s, (i * 4 + j) * 4); }); const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); geo.setIndex(idx);
    const col = new THREE.Color(W.col).multiply(new THREE.Color().copy(light.fogC).multiplyScalar(1.1).lerp(new THREE.Color(1, 1, 1), 0.45));
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uBox: { value: new THREE.Vector3(34, 18, 34) }, uVel: { value: new THREE.Vector3(...W.vel) }, uS: { value: new THREE.Vector4(W.size[0], W.size[1], W.sw, W.ember || 0) }, uCol: { value: col }, uA: { value: W.a } },
      vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform vec3 uBox, uVel, uCol; uniform vec4 uS; varying vec4 vC; varying vec2 vQ;
        void main() {
          vec3 vel = uVel * (0.75 + 0.5 * aSeed.w), p = aSeed.xyz * uBox + vel * uTime, o = cameraPosition - uBox * 0.5; p += uS.z * vec3(sin(uTime * 1.3 + aSeed.x * 40.0), sin(uTime * 0.9 + aSeed.y * 40.0) * 0.4, cos(uTime * 1.1 + aSeed.z * 40.0));
          p = mod(p - o, uBox) + o; float d = distance(p, cameraPosition); vec3 to = (cameraPosition - p) / max(d, 0.01), wp; vQ = vec2(position.x * 2.0, position.y * 2.0 - 1.0);
          if (uS.y > 0.0) { vec3 dir = normalize(vel), side = normalize(cross(dir, to)); wp = p + side * position.x * uS.x * (1.0 + d * 0.05) - dir * position.y * uS.y; vQ.y = 0.0; }
          else { vec3 r = normalize(cross(vec3(0, 1, 0), to)), u = cross(to, r); wp = p + (r * position.x + u * (position.y - 0.5)) * uS.x * (0.7 + aSeed.w) * (1.0 + d * 0.06) * 2.0; }
          float em = uS.w * step(0.86, aSeed.x); vC = vec4(mix(uCol, vec3(3.2, 1.0, 0.25) * (0.6 + 0.4 * sin(uTime * 9.0 + aSeed.y * 60.0)), em), smoothstep(0.4, 1.6, d) * (1.0 - smoothstep(11.0, 17.0, d)));
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`,
      fragmentShader: `uniform float uA; varying vec4 vC; varying vec2 vQ; void main() { float r = dot(vQ, vQ); if (r > 1.0) discard; gl_FragColor = vec4(vC.rgb, vC.a * uA * (1.0 - r * 0.6));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, transparent: true, depthWrite: false }));
    m.frustumCulled = false; m.renderOrder = 3; m.name = 'weather'; scene.add(m); this.mesh = m;
    // 낮게 깔린 안개 · 흙먼지 덩이
    if (W.puff && quality !== 'low') {
      const n = LITE ? 9 : 26, pg = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); pg.index = q.index; pg.setAttribute('position', q.attributes.position); pg.setAttribute('uv', q.attributes.uv); pg.instanceCount = n;
      const sd = new Float32Array(n * 4); for (let i = 0; i < sd.length; i++) sd[i] = Math.random(); pg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(sd, 4));
      const pm = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, map: { value: glowTexture() }, tH: { value: terrain.heightTexture() }, uC: { value: new THREE.Color(W.puff[0]).lerp(light.fogC, 0.55) }, uK: { value: new THREE.Vector2(W.puff[1], W.puff[2]) } },
        vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform vec2 uK; uniform sampler2D tH; varying vec2 vUv; varying float vA; ${HUV}
          void main() { vUv = uv; float R = 95.0; vec2 p = aSeed.xy * R + vec2(uK.y, uK.y * 0.4) * uTime * (0.6 + aSeed.z), o = cameraPosition.xz - R * 0.5; p = mod(p - o, R) + o; float h = texture2D(tH, huv(p)).r;
            vec3 c = vec3(p.x, h + 1.2 + aSeed.w * 1.6, p.y); float d = distance(c, cameraPosition), sz = 12.0 + 12.0 * aSeed.z; vA = smoothstep(5.0, 16.0, d) * (1.0 - smoothstep(R * 0.36, R * 0.5, d));
            vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += position.xy * vec2(sz, sz * 0.34); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform sampler2D map; uniform vec3 uC; uniform vec2 uK; varying vec2 vUv; varying float vA; void main() { gl_FragColor = vec4(uC, texture2D(map, vUv).a * vA * uK.x);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`, transparent: true, depthWrite: false }));
      pm.frustumCulled = false; pm.renderOrder = 2; scene.add(pm); this.puff = pm;
    }
    if (bio.wx === 'rain') this.splashes(scene, terrain, PHONE ? 160 : LITE ? 260 : 600);
  }
  splashes(scene, terrain, M) {
    const g = new THREE.BufferGeometry(), sd = new Float32Array(M * 4); for (let i = 0; i < sd.length; i++) sd[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 4));
    this.splashU = { uTime: U.uTime, uScale: { value: 600 }, tH: { value: terrain.heightTexture() } };
    const s = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.splashU, vertexShader: `attribute vec4 aSeed; uniform float uTime, uScale; uniform sampler2D tH; varying float vT; ${HUV} float nh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        void main() { float cyc = uTime * (1.6 + aSeed.w) + aSeed.z * 10.0, n = floor(cyc); vT = fract(cyc); vec2 r = vec2(nh(aSeed.xy * 97.0 + n), nh(aSeed.yx * 61.0 + n * 1.7)) - 0.5, p = cameraPosition.xz + r * 22.0;
          vec4 mv = viewMatrix * vec4(p.x, texture2D(tH, huv(p)).r + 0.03, p.y, 1.0); gl_PointSize = uScale * (0.014 + vT * 0.02) / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying float vT; void main() { vec2 d = gl_PointCoord - 0.5; d.y *= 2.2; float r = length(d) * 2.0; gl_FragColor = vec4(vec3(0.75, 0.8, 0.85), smoothstep(1.0, 0.2, r) * (1.0 - vT) * (1.0 - vT) * 0.3); }', transparent: true, depthWrite: false }));
    s.frustumCulled = false; scene.add(s);
  }
  setPixelScale(h) { if (this.splashU) this.splashU.uScale.value = h * 0.9; }
  update(dt, camera, { audio, vm, muzzle = 0 } = {}) {
    U.uTime.value += dt; let f = 0;
    if (this.wx.bolt && (this.nextBolt -= dt) <= 0) { this.nextBolt = 30 + Math.random() * 45; this.boltT = 0; const far = Math.random(); audio?.thunder?.(0.7 + far * 2.8, far); }
    if (this.boltT != null) { const t = this.boltT += dt; f = t < 0.07 ? 0.6 : t < 0.14 ? 0.1 : t < 0.22 ? 0.5 : t < 0.3 ? 0.05 : t < 0.5 ? 0.25 : 0; if (t > 0.6) this.boltT = null; }
    U.uFlash.value = f; this.light.flash(f);
    if (audio && audio.rainGain && this.bio.wx !== 'rain') audio.rainGain.gain.value = 0;   // 비 안 오는 환경: 빗소리 끔
    if (vm) {   // 1인칭 팔 · 총: 해 방향을 카메라 기준으로
      vm.key.position.copy(this._v.copy(this.light.sunDir).applyQuaternion(this._q.copy(camera.quaternion).invert())); vm.key.color?.set(this.bio.sunC);
      vm.key.intensity = 0.55 + this.bio.sun * 0.42; vm.hemi.intensity = 0.5 + this.bio.hemi[2] * 0.55 + f * 1.5; vm.rim.intensity = 0.4 + f * 2; vm.flash.intensity = muzzle * 0.18;
    }
  }
}
