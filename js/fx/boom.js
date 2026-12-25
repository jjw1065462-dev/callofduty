// 폭발 입자: 불덩이 · 연기 · 흙먼지 · 불똥 · 파편 · 바닥 충격파를 인스턴스 하나로 묶어 그림 (폭발이 몇 개든 그리기 호출 1번)
//   위치 · 크기 · 색 변화는 전부 셰이더가 '태어난 시각'에서 계산 → CPU 는 터질 때 한 번 값을 써 넣기만 함
//   태어날 시각을 조금 뒤로 줄 수 있어서 (at) 날아가는 파편 뒤로 이어지는 연기 꼬리, 뒤늦게 솟는 연기 기둥이 공짜로 됨
import * as THREE from 'three';
import { LITE, PHONE } from '../settings.js';

const PUFF = 0, SPARK = 1, FLASH = 2, RING = 3, CHUNK = 4;
const rnd = (a, b) => a + Math.random() * (b - a);

// 이어 붙여도 티 나지 않는 잡음 (r: 굵은 결 · g: 잔 결)
function noiseTex() {
  const N = 128, d = new Uint8Array(N * N * 4), oct = (n) => { const g = new Float32Array(n * n).map(() => Math.random()); return (x, y) => { const X = x / N * n, Y = y / N * n, i = Math.floor(X), j = Math.floor(Y); let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const G = (a, b) => g[(b % n) * n + a % n]; return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v; }; };
  const A = [4, 8, 16, 32].map(oct), B = [12, 24, 48].map(oct);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 0, b = 0, w = 0.54; for (const f of A) { a += f(x, y) * w; w *= 0.5; } w = 0.57; for (const f of B) { b += f(x, y) * w; w *= 0.5; }
    const i = (y * N + x) * 4; d[i] = Math.max(0, Math.min(255, (a - 0.5) * 420 + 128)); d[i + 1] = Math.max(0, Math.min(255, (b - 0.5) * 380 + 128)); d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const vert = () => `
attribute vec4 aP, aV, aS, aK, aT; attribute float aG;
uniform float uT;
varying vec2 vQ; varying vec4 vK, vT; varying vec3 vA;
#include <fog_pars_vertex>
void main() {
  float t = uT - aP.w, k = t / aS.x;
  if (k < 0.0 || k >= 1.0 || aS.x <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vQ = vec2(0.0); vK = aK; vT = aT; vA = vec3(0.0);
    #ifdef USE_FOG
      vFogDepth = 0.0; ${THREE.ShaderChunk.fog_pars_vertex.includes('vFogWP') ? 'vFogWP = vec3(0.0);' : ''}
    #endif
    return; }
  float dr = aV.w, e = exp(-dr * t), run = dr > 0.01 ? (1.0 - e) / dr : t;
  vec3 p = aP.xyz + aV.xyz * run; p.y -= 0.5 * aS.w * t * t;
  float s = mix(aS.y, aS.z, 1.0 - pow(1.0 - k, 2.6));
  vec4 mvPosition; vec2 c = position.xy * 2.0; vQ = c;
  if (aK.x > 2.5 && aK.x < 3.5) {   // 바닥에 눕는 고리
    mvPosition = viewMatrix * vec4(p + vec3(c.x, 0.0, c.y) * s, 1.0); vA.x = 1.0;
  } else {
    mvPosition = viewMatrix * vec4(p, 1.0);
    if (aK.x > 0.5 && aK.x < 1.5) {   // 불똥: 날아가는 쪽으로 늘어남
      vec3 v = aV.xyz * e; v.y -= aS.w * t; vec2 d = (viewMatrix * vec4(v, 0.0)).xy; float l = length(d); d = l > 0.01 ? d / l : vec2(0.0, 1.0);
      mvPosition.xy += d * c.y * (s + l * 0.022) + vec2(d.y, -d.x) * c.x * s;
    } else mvPosition.xy += c * s;
    // 땅에 닿는 곳은 부드럽게 지움 (판이 땅에 잘려 보이지 않게)
    vec3 w = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;
    vA.x = aK.x < 0.5 ? smoothstep(-0.05, 0.12 + s * 0.3, w.y - aG) : 1.0;
    if (aK.x < 0.5) { float nf = smoothstep(0.7, 1.6 + s * 0.55, -mvPosition.z); vA.x *= nf; if (nf <= 0.0) mvPosition.z = 10.0; }   // 눈앞을 통째로 가리지 않게
  }
  vA.y = k; vA.z = s; vK = aK; vT = aT;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const frag = () => `
uniform sampler2D uN; uniform vec3 uL; uniform float uSmoke;
varying vec2 vQ; varying vec4 vK, vT; varying vec3 vA;
#include <fog_pars_fragment>
vec3 fire(float h) { return vec3(smoothstep(0.0, 0.5, h) * 2.1, smoothstep(0.1, 1.15, h) * 1.2, smoothstep(0.6, 1.5, h) * 0.75); }
void main() {
  float k = vA.y, r = dot(vQ, vQ), a; vec3 c;
  if (r > 1.0 && vK.x < 3.5 && (vK.x < 0.5 || vK.x > 1.5)) discard;   // 네모 판의 귀퉁이는 계산하지 않음
  r = sqrt(r);
  if (vK.x < 0.5) {   // 불덩이 → 연기 (heat 가 0 이면 처음부터 연기 · 먼지)
    float er = k * k * 0.8; if (1.58 - r < er || vA.x < 0.004) discard;
    vec2 nn = texture2D(uN, vQ * 0.27 + vec2(vK.y, vK.y * 1.7 - k * 0.11)).rg; float n1 = nn.x, n2 = nn.y, n = n1 * 0.62 + n2 * 0.38;
    a = smoothstep(er, er + 0.34, 1.0 - r + (n - 0.5) * 1.15) * smoothstep(1.0, 0.8, r) * (1.0 - smoothstep(0.55, 1.0, k)) * vA.x * vT.a;
    if (a < 0.008) discard;
    vec3 N = vec3(vQ + (vec2(n1, n2) - 0.5) * 1.7, sqrt(max(0.0, 1.0 - r * r)) + 0.2); N /= max(0.001, length(N));
    float lit = 0.42 + 0.95 * max(0.0, dot(N, uL)) - (1.0 - n) * 0.34;
    float h = vK.z * (1.0 - k * vK.w) + (n - 0.5) * 1.15 * step(0.01, vK.z) - r * 0.32, hc = clamp(h * 1.8, 0.0, 1.0);
    c = vT.rgb * lit * uSmoke * a * (1.0 - hc) + fire(h) * a; a *= 1.0 - hc * 0.35;
  } else if (vK.x < 1.5) {   // 불똥
    float g = max(0.0, 1.0 - abs(vQ.x)) * max(0.0, 1.0 - abs(vQ.y)); c = vT.rgb * g * g * 3.2 * (1.0 - k * k) * vT.a; a = 0.0;
  } else if (vK.x < 2.5) {   // 번쩍: 가운데가 하얗고 빛살이 뻗음
    float g = max(0.0, 1.0 - r), ray = texture2D(uN, vQ / max(r, 0.01) * 0.16 + vK.y).r;
    c = (vT.rgb * g * g * (0.7 + ray) + vec3(1.0, 0.95, 0.85) * pow(g, 5.0) * 2.0) * (1.0 - k) * (1.0 - k) * vT.a * 1.05; a = 0.0;
  } else if (vK.x < 3.5) {   // 바닥 충격파
    float n = texture2D(uN, vQ * 1.3 + vK.y).g, g = smoothstep(0.62, 0.9, r) * smoothstep(1.0, 0.93, r);
    a = g * (0.35 + n * 0.9) * (1.0 - k) * (1.0 - k) * vT.a; if (a < 0.004) discard; c = vT.rgb * a;
  } else {   // 파편
    vec2 q = abs(mat2(cos(vK.y * 30.0 + k * 14.0), -sin(vK.y * 30.0 + k * 14.0), sin(vK.y * 30.0 + k * 14.0), cos(vK.y * 30.0 + k * 14.0)) * vQ);
    if (q.x > 0.62 || q.y > 0.36 + vK.y * 0.2) discard; a = 1.0 - smoothstep(0.8, 1.0, k); c = (vT.rgb + vec3(1.6, 0.55, 0.12) * vK.z * max(0.0, 1.0 - k * 2.2)) * a;
  }
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  ${THREE.ShaderChunk.fog_fragment.replace(/mix\(\s*gl_FragColor\.rgb,\s*fogColor,/, 'mix(gl_FragColor.rgb, fogColor * gl_FragColor.a,')}
}`;

export class Boom {
  constructor(scene, quality = 'high') {
    this.setQuality(quality);
    const N = this.N = PHONE ? 420 : LITE ? 640 : 1000, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.at = {}; for (const [k, n] of [['aP', 4], ['aV', 4], ['aS', 4], ['aK', 4], ['aT', 4], ['aG', 1]]) { const a = this.at[k] = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    this.U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uL: { value: new THREE.Vector3(0.25, 0.8, 0.5).normalize() }, uSmoke: { value: 1 } }]); this.U.uN = { value: noiseTex() };
    const m = new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: vert(), fragmentShader: frag(), fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.name = 'boom'; g.instanceCount = 0; scene.add(this.mesh);
    this.g = g; this.i = 0; this.t = 0; this.end = 0;
  }
  // 화질별 입자 수 (휴대폰 · 낮음은 절반 정도)
  setQuality(q) { this.D = (PHONE ? 0.5 : LITE ? 0.66 : 1) * (q === 'low' ? 0.65 : q === 'medium' ? 0.85 : 1); }
  n(c) { return Math.max(1, Math.round(c * this.D)); }
  // p: 자리 · v: 속도 · at: 몇 초 뒤에 나타날지 · s: [처음, 끝] 크기(반지름) · heat: 불의 세기 · cool: 식는 빠르기
  add(kind, p, { v = [0, 0, 0], drag = 0, life = 1, s = [0.3, 1], grav = 0, heat = 0, cool = 1, c = 0xffffff, o = 1, at = 0, gy = p.y } = {}) {
    const i = this.i; this.i = (i + 1) % this.N; const A = this.at, col = Boom.col.setHex(c);
    A.aP.setXYZW(i, p.x, p.y, p.z, this.t + at); A.aV.setXYZW(i, v[0], v[1], v[2], drag); A.aS.setXYZW(i, life, s[0], s[1], grav);
    A.aK.setXYZW(i, kind, Math.random(), heat, cool); A.aT.setXYZW(i, col.r, col.g, col.b, o); A.aG.setX(i, gy);
    this.end = Math.max(this.end, this.t + at + life); this.g.instanceCount = Math.max(this.g.instanceCount, i + 1); this.dirty = true;
  }
  update(dt) {
    this.t += dt; this.U.uT.value = this.t;
    if (this.dirty) { for (const k in this.at) this.at[k].needsUpdate = true; this.dirty = false; }
    if (this.g.instanceCount && this.t > this.end) { this.g.instanceCount = 0; this.i = 0; if (this.t > 900) this.t = this.end = 0; }   // 다 꺼지면 처음부터 (시각이 커져 뚝뚝 끊기는 것도 막음)
  }
  // 반구 안의 아무 방향
  dir(up = 0) { const a = rnd(0, 6.283), y = rnd(up, 1), r = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * r, y, Math.sin(a) * r]; }

  // 폭발 하나. k: 크기 (수류탄 = 1) · fire: 불의 정도 · dust: 흙먼지 색
  burst(p, k = 1, { fire = 1, dust = 0x8d8372, smoke = 0x67605a, col = 1 } = {}) {
    const gy = p.y - 0.05, P = (h, r = 0) => ({ x: p.x + rnd(-r, r) * k, y: p.y + h * k, z: p.z + rnd(-r, r) * k }), big = Math.min(1.7, Math.max(0.5, k)), n = (c) => this.n(c * Math.min(1.5, 0.35 + k * 0.65)), tm = Math.pow(big, 0.55);
    // 솟는 연기 기둥 (뒤에 깔리게 먼저) — 속에 불씨가 남아 있음
    for (let i = 0, N = n(6.5 * col); i < N; i++) { const h = i / N; this.add(PUFF, P(0.5 + h * 1.4, 0.6), { v: [rnd(-1.2, 1.2) * k, (0.6 + h * 6.2) * k, rnd(-1.2, 1.2) * k], drag: 1.2, life: rnd(2.4, 4) * tm, s: [0.8 * k, rnd(1.8, 2.6) * (0.8 + h * 0.5) * k], grav: -0.35, heat: 0.55 * fire, cool: 5, c: smoke, o: 0.88, at: rnd(0.05, 0.3) * tm, gy }); }
    // 흙먼지: 바닥을 타고 퍼지는 고리 + 위로 튀는 흙기둥
    for (let i = 0, N = n(8); i < N; i++) { const a = i / N * 6.283 + rnd(-0.2, 0.2), v = rnd(9, 14) * k; this.add(PUFF, P(0.3), { v: [Math.cos(a) * v, rnd(0.3, 1.6) * k, Math.sin(a) * v], drag: 3.4, life: rnd(1.3, 2.2) * tm, s: [0.5 * k, rnd(1.5, 2.3) * k], c: dust, o: 0.62, gy }); }
    for (let i = 0, N = n(3); i < N; i++) { const d = this.dir(0.75), v = rnd(9, 17) * Math.sqrt(k); this.add(PUFF, P(0.2), { v: d.map(x => x * v), drag: 2.4, life: rnd(1, 1.7) * tm, s: [0.35 * k, rnd(1, 1.7) * k], grav: 5, c: 0x5c5142, o: 0.85, gy }); }
    this.add(RING, { x: p.x, y: p.y + 0.12, z: p.z }, { life: 0.4 * tm, s: [0.6 * k, 7.5 * k], c: 0xb8a888, o: 0.5 });
    // 불덩이: 바깥으로 확 부풀었다가 검은 연기로 식음
    for (let i = 0, N = n(9.5 * fire); i < N; i++) { const d = this.dir(-0.05), v = rnd(4, 11) * k; this.add(PUFF, P(0.55, 0.3), { v: d.map((x, j) => x * v * (j === 1 ? 0.85 : 1)), drag: 4.6, life: rnd(0.75, 1.35) * tm, s: [0.7 * k, rnd(1.7, 2.7) * k], grav: -1.6, heat: rnd(0.95, 1.35), cool: rnd(1.4, 2), c: smoke, o: 1, gy }); }
    // 연기 꼬리를 끌며 날아가는 불붙은 파편
    if (k >= 0.7) for (let i = 0, N = n(5); i < N; i++) {
      const d = this.dir(0.3), v = rnd(11, 19) * Math.sqrt(k), G = 13, M = PHONE ? 6 : 9, T = rnd(0.55, 0.95);
      for (let j = 0; j < M; j++) { const t = (j + 0.5) / M * T, q = { x: p.x + d[0] * v * t, y: p.y + 0.4 + d[1] * v * t - 0.5 * G * t * t, z: p.z + d[2] * v * t }; if (q.y < gy) break; if (v * t < 1.9 * k) continue;
        this.add(PUFF, q, { v: [d[0] * 1.2, d[1] * 1.2, d[2] * 1.2], drag: 2, life: rnd(0.55, 1) * (1 - j / M * 0.35), s: [0.3 * big, rnd(0.8, 1.1) * (1 - j / M * 0.5) * big], grav: -0.4, heat: 0.7, cool: 9, c: 0x8d867d, o: 0.42, at: t, gy: gy - 2 }); }
      this.add(SPARK, P(0.4), { v: d.map(x => x * v), life: T, s: [0.11 * big, 0.06 * big], grav: G, c: 0xffb45a, o: 1.3 });
    }
    // 불똥 · 파편
    for (let i = 0, N = n(24); i < N; i++) { const d = this.dir(0), v = rnd(8, 26) * Math.sqrt(k); this.add(SPARK, P(0.3), { v: d.map(x => x * v), drag: 0.9, life: rnd(0.4, 1.15), s: [rnd(0.03, 0.06) * big, 0.015], grav: 11, c: i % 3 ? 0xffa03c : 0xffd890, o: 1 }); }
    for (let i = 0, N = n(9); i < N; i++) { const d = this.dir(0.2), v = rnd(5, 14) * Math.sqrt(k); this.add(CHUNK, P(0.2), { v: d.map(x => x * v), drag: 0.3, life: rnd(0.8, 1.4), s: [rnd(0.05, 0.13) * big, rnd(0.05, 0.13) * big], grav: 13, heat: i % 2, c: 0x1c1915 }); }
    // 번쩍 (맨 앞)
    this.add(FLASH, P(0.6), { life: 0.16 * tm, s: [1.8 * k, 6 * k], c: 0xffc078, o: 1 }); if (!LITE) this.add(FLASH, P(0.6), { life: 0.4 * tm, s: [2.5 * k, 5 * k], c: 0xff7a2a, o: 0.35 });
  }
  // 작은 폭발 (폭발탄 · 자탄 · 기관포탄): 가볍게 — 불꽃 몇 덩이 + 흙기둥 + 불똥
  small(p, k = 0.5, { fire = true, dust = 0x8d8372 } = {}) {
    const gy = p.y - 0.05, P = (h) => ({ x: p.x, y: p.y + h * k, z: p.z });
    for (let i = 0; i < this.n(3); i++) this.add(PUFF, P(0.4), { v: [rnd(-1.6, 1.6) * k, rnd(5, 10) * k, rnd(-1.6, 1.6) * k], drag: 2.2, life: rnd(1, 1.8), s: [0.55 * k, rnd(1.7, 2.6) * k], c: i ? dust : 0x6a6258, o: 0.75, gy });
    if (fire) for (let i = 0; i < this.n(5); i++) { const d = this.dir(0), v = rnd(3, 9) * k; this.add(PUFF, P(0.5), { v: d.map(x => x * v), drag: 4.5, life: rnd(0.45, 0.85), s: [0.6 * k, rnd(1.5, 2.3) * k], grav: -1.4, heat: rnd(0.9, 1.3), cool: 1.8, c: 0x67605a, o: 0.95, gy }); }
    for (let i = 0; i < this.n(9); i++) { const d = this.dir(0.05), v = rnd(7, 19) * Math.sqrt(k); this.add(SPARK, P(0.2), { v: d.map(x => x * v), drag: 1, life: rnd(0.3, 0.75), s: [rnd(0.03, 0.05), 0.015], grav: 12, c: 0xffb050 }); }
    this.add(RING, { x: p.x, y: p.y + 0.1, z: p.z }, { life: 0.3, s: [0.4 * k, 5 * k], c: 0xb8a888, o: 0.4 });
    this.add(FLASH, P(0.5), { life: 0.12, s: [1.6 * k, 5 * k], c: 0xffc078 });
  }
  // 소이탄 한 발: 스물네 발이 잇달아 터지므로 입자를 아끼되 크게 — 부풀어 오르는 불덩이 + 검은 연기
  fireball(p, k = 2) {
    const gy = p.y - 0.05, P = (h, r = 0) => ({ x: p.x + rnd(-r, r) * k, y: p.y + h * k, z: p.z + rnd(-r, r) * k });
    for (let i = 0; i < this.n(5); i++) this.add(PUFF, P(0.8 + i * 0.4, 0.5), { v: [rnd(-1, 1) * k, (0.6 + i * 1.3) * k, rnd(-1, 1) * k], drag: 1, life: rnd(2.8, 4.4), s: [1 * k, rnd(2, 2.9) * k], grav: -0.4, heat: 0.7, cool: 4.5, c: 0x4e4741, o: 0.88, at: rnd(0.05, 0.35), gy });
    for (let i = 0; i < this.n(11); i++) { const d = this.dir(-0.05), v = rnd(4, 11) * k; this.add(PUFF, P(0.6, 0.4), { v: d.map((x, j) => x * v * (j === 1 ? 0.8 : 1.15)), drag: 4, life: rnd(0.8, 1.6), s: [0.9 * k, rnd(2, 3.1) * k], grav: -2, heat: rnd(0.95, 1.4), cool: rnd(1.2, 1.7), c: 0x4e4741, o: 1, gy }); }
    for (let i = 0; i < this.n(7); i++) { const d = this.dir(0.1), v = rnd(12, 26); this.add(SPARK, P(0.5), { v: d.map(x => x * v), drag: 0.8, life: rnd(0.6, 1.2), s: [rnd(0.06, 0.1), 0.02], grav: 11, c: 0xffa03c, o: 1.1 }); }
    this.add(FLASH, P(0.8), { life: 0.2, s: [3 * k, 7.5 * k], c: 0xffb068 }); this.add(RING, { x: p.x, y: p.y + 0.15, z: p.z }, { life: 0.5, s: [k, 9 * k], c: 0xc0ac8c, o: 0.45 });
  }
  // 공중 폭탄: 건물만 한 불덩이 + 높이 솟는 검은 기둥 + 넓은 흙먼지 (napalm: 옆으로 번지는 불바다)
  bomb(p, k = 1, napalm = false) {
    const gy = p.y - 0.1, P = (h, r = 0) => ({ x: p.x + rnd(-r, r) * k, y: p.y + h * k, z: p.z + rnd(-r, r) * k });
    for (let i = 0, N = this.n(15); i < N; i++) { const h = i / N; this.add(PUFF, P(1 + h * 5, 1.6), { v: [rnd(-1.8, 1.8) * k, (0.8 + h * 13) * k, rnd(-1.8, 1.8) * k], drag: 0.7, life: rnd(4.5, 7.5), s: [2.4 * k, rnd(4, 5.6) * (0.75 + h * 0.65) * k], grav: -0.25, heat: 0.75, cool: 5, c: 0x4a443f, o: 0.9, at: rnd(0.05, 0.5), gy }); }
    for (let i = 0, N = this.n(14); i < N; i++) { const a = i / N * 6.283, v = rnd(20, 28) * k; this.add(PUFF, P(0.5, 1), { v: [Math.cos(a) * v, rnd(0.5, 3) * k, Math.sin(a) * v], drag: 2, life: rnd(2, 3.6), s: [1.4 * k, rnd(4, 6) * k], c: 0x8d8372, o: 0.6, gy }); }
    for (let i = 0, N = this.n(napalm ? 21 : 14); i < N; i++) { const d = this.dir(napalm ? -0.1 : 0), v = rnd(9, 20) * k; this.add(PUFF, P(2, 1.5), { v: d.map((x, j) => x * v * (j === 1 ? (napalm ? 0.6 : 1) : napalm ? 1.25 : 1)), drag: 3, life: rnd(1.1, 2) * (napalm ? 1.3 : 1), s: [2.2 * k, rnd(4.4, 6.8) * k], grav: -3, heat: rnd(1, 1.45), cool: rnd(1.2, 1.7), c: 0x4a443f, o: 1, gy }); }
    for (let i = 0, N = this.n(26); i < N; i++) { const d = this.dir(0.1), v = rnd(14, 40); this.add(SPARK, P(1), { v: d.map(x => x * v), drag: 0.6, life: rnd(0.8, 1.9), s: [rnd(0.08, 0.15), 0.03], grav: 12, c: i % 3 ? 0xffa03c : 0xffd890, o: 1.2 }); }
    this.add(RING, { x: p.x, y: p.y + 0.25, z: p.z }, { life: 0.7, s: [2 * k, 24 * k], c: 0xc4b494, o: 0.6 });
    this.add(FLASH, P(2.5), { life: 0.3, s: [6 * k, 18 * k], c: 0xffd09a }); if (!LITE) this.add(FLASH, P(2.5), { life: 0.7, s: [8 * k, 14 * k], c: 0xff7a2a, o: 0.45 });
  }
  // 전술핵: 돔 모양 불덩이 → 줄기 → 버섯 머리 (가장자리가 안으로 말려 듦) + 바닥을 쓸고 가는 먼지
  nuke(p) {
    const gy = p.y - 0.2, P = (x, y, z) => ({ x: p.x + x, y: p.y + y, z: p.z + z });
    for (let i = 0, N = this.n(44); i < N; i++) { const a = i / N * 6.283 * 3, v = rnd(34, 62); this.add(PUFF, P(0, 1.5, 0), { v: [Math.cos(a) * v * 1.25, rnd(1, 5), Math.sin(a) * v * 1.25], drag: 1.05, life: rnd(5, 8), s: [4, rnd(10, 16)], c: 0x9a8e7a, o: 0.62, gy }); }
    for (let i = 0, N = this.n(30); i < N; i++) { const h = i / N; this.add(PUFF, P(rnd(-4, 4), 3 + h * 10, rnd(-4, 4)), { v: [rnd(-1.2, 1.2), 1 + h * 29, rnd(-1.2, 1.2)], drag: 0.42, life: rnd(9, 13), s: [6, 9 + Math.abs(h - 0.45) * 12], grav: -0.1, heat: 1, cool: 4, c: 0x766a60, o: 0.92, at: 0.3 + (1 - h) * 1.6, gy }); }
    for (let i = 0, N = this.n(48); i < N; i++) { const a = i / N * 6.283 * 2, r = Math.sqrt(rnd(0.05, 1)) * 19; this.add(PUFF, P(Math.cos(a) * 4, 9, Math.sin(a) * 4), { v: [Math.cos(a) * r, rnd(33, 39) - r * 0.45, Math.sin(a) * r], drag: 0.5, life: rnd(9, 14), s: [6, rnd(13, 18)], heat: 1.25, cool: 3, c: 0x857468, o: 0.94, at: rnd(0.1, 0.6), gy }); }
    for (let i = 0, N = this.n(30); i < N; i++) { const d = this.dir(-0.05), v = rnd(16, 34); this.add(PUFF, P(0, 4, 0), { v: d.map(x => x * v), drag: 1.9, life: rnd(1.8, 3), s: [6, rnd(11, 16)], heat: rnd(1.3, 1.8), cool: 1.5, c: 0x3a322c, o: 1, gy }); }
    this.add(RING, P(0, 0.6, 0), { life: 1.6, s: [6, 90], c: 0xfff0d8, o: 0.8 }); this.add(FLASH, P(0, 9, 0), { life: 1, s: [40, 110], c: 0xffe6c0, o: 1.2 }); this.add(FLASH, P(0, 9, 0), { life: 3, s: [26, 40], c: 0xff8a3a, o: 0.5 });
  }
  clear() { this.at.aS.array.fill(0); this.dirty = true; this.g.instanceCount = 0; this.end = 0; this.i = 0; }
}
Boom.col = new THREE.Color();
