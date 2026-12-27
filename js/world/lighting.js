// 밤 + 비: 구름 낀 하늘(도시 불빛이 비친 낮은 구름), 짙은 안개, 약한 달빛 그림자, 번개
// 반사/주변광은 실사 야경 HDRI(Poly Haven CC0)를 아주 어둡게 줄여서 씀 → 젖은 바닥·유리·총에 도시 불빛이 은은히 비침
import * as THREE from 'three';
import { LITE } from '../settings.js';
import { RGBELoader } from '../../lib/jsm/loaders/RGBELoader.js';
import { U, NOISE_GLSL } from './night.js';

const HDR = new URL('../../assets/hdri/night_1k.hdr', import.meta.url).href;
const ENV_K = 0.24;           // 야경 HDRI 밝기 배율 (v0.7.33: 0.1 → 물체 윤곽·재질이 보이게)
const MOON = 0.62, HEMI = 0.9;   // 달빛·하늘빛 (v0.7.33: 0.3·0.38 → 어두운 곳도 형태가 읽히게)

// 높이 안개: 바닥 가까이는 짙고 위로 갈수록 옅어짐 (크레인 꼭대기·먼 건물 실루엣이 살아남고 바닥엔 습한 안개)
// 모든 재질의 안개 계산을 바꿈 (FogExp2 의 fogDensity·fogColor 를 그대로 씀)
const FOG_HB = 0.075;   // 높이에 따른 감쇠 (1/m)
//   banks: 안개가 고르지 않게 뭉쳐 있음 (눈과 물체 사이 두 곳의 짙기로)
export function patchHeightFog(banks = false) {
  const C = THREE.ShaderChunk;
  if (C.fog_vertex.includes('vFogWP')) return;
  C.fog_pars_vertex = `#ifdef USE_FOG
    varying float vFogDepth; varying vec3 vFogWP;
  #endif`;
  C.fog_vertex = `#ifdef USE_FOG
    vFogDepth = - mvPosition.z;
    vFogWP = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;
  #endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWP;
    #ifdef FOG_EXP2
      uniform float fogDensity;
    #else
      uniform float fogNear; uniform float fogFar;
    #endif
  #endif`;
  C.fog_fragment = `#ifdef USE_FOG
    #ifdef FOG_EXP2
      vec3 fogR = vFogWP - cameraPosition; float fogD = length(fogR);
      float fogK = ${FOG_HB.toFixed(3)} * fogR.y;
      float fogAvg = exp(-${FOG_HB.toFixed(3)} * max(cameraPosition.y, 0.0)) * (abs(fogK) > 1e-3 ? (1.0 - exp(-fogK)) / fogK : 1.0);
      float fogOD = fogDensity * fogD * (0.3 + 0.7 * min(fogAvg, 1.6));
      ${banks ? 'for (int i = 0; i < 2; i++) { vec3 b = cameraPosition + fogR * (i == 0 ? 0.4 : 0.85); fogOD *= 1.0 + 0.24 * sin(b.x * 0.105 + 1.7 * sin(b.z * 0.071)) * sin(b.z * 0.127 + 2.1 * sin(b.x * 0.053)); }' : ''}
      float fogFactor = 1.0 - exp(- fogOD * fogOD);
    #else
      float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
  #endif`;
}

// map 'zone': 격리구역 7지구 — 해 질 녘 매연 낀 하늘, 옅은 갈색 안개 (넓은 들판 끝까지 실루엣이 보이게)
export async function setupLighting(scene, quality, renderer, map = null) {
  const Z = map === 'zone', O = map === 'outpost';   // outpost: 도시 불빛이 없는 외딴 기지의 밤
  patchHeightFog(O);
  // 하늘: 빛 공해로 밑이 주황·갈색으로 밝은 흐린 밤하늘 (크레인·건물 실루엣이 하늘에 비쳐 보임)
  // 안개: 하늘 지평선보다 어둡게 → 먼 물체가 하늘보다 어두운 실루엣으로 남음
  const hor = new THREE.Color(Z ? 0x5a4a3c : O ? 0x1b232c : 0x1d2430), glow = new THREE.Color(Z ? 0x8a4a22 : O ? 0x0e1012 : 0x3a2615);
  const fogCol = new THREE.Color(Z ? 0x4a4038 : O ? 0x2b343b : 0x222733);
  scene.fog = new THREE.FogExp2(fogCol, Z ? (LITE ? 0.0052 : 0.0044) : O ? 0.027 : 0.0135);
  scene.background = fogCol;
  const sunDir = (Z ? new THREE.Vector3(-0.62, 0.42, 0.66) : new THREE.Vector3(-0.42, 0.78, 0.46)).normalize();
  const SUN = Z ? MOON * 2.2 : O ? MOON * 0.7 : MOON, SKY = Z ? HEMI * 1.25 : O ? HEMI * 1.55 : HEMI;

  const makeEnv = async () => {
  const hdr = await new RGBELoader().setDataType(THREE.HalfFloatType).loadAsync(HDR);   // 반정밀도: iOS 는 32비트 실수 텍스처를 부드럽게 거르지 못함(검게 나옴)
  window.__diag?.add('단계', '도시: 하늘 HDR 받음');
  const d = hdr.image.data, h2f = THREE.DataUtils.toHalfFloat, f2h = THREE.DataUtils.fromHalfFloat;
  if (O) for (let i = 0; i < d.length; i += 4) { const l = Math.min(0.55, (f2h(d[i]) * 0.3 + f2h(d[i + 1]) * 0.55 + f2h(d[i + 2]) * 0.15) * ENV_K * 1.6); d[i] = h2f(l * 0.8); d[i + 1] = h2f(l * 0.92); d[i + 2] = h2f(l * 1.12); }   // 도시 불빛의 색 · 세기를 지움 (물웅덩이에 도시가 비치지 않게)
  else for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = h2f(f2h(d[i + k]) * ENV_K);
  hdr.needsUpdate = true;
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(hdr).texture;
  pmrem.dispose(); hdr.dispose();
  return env;
  };
  let env = await makeEnv();
  window.__diag?.add('단계', '도시: 환경광 완료');
  scene.environment = env;

  // 하늘 돔 (카메라를 따라다님, 항상 가장 먼 곳에 그려짐)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(Z ? 900 : 400, 32, 16), new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uFlash: U.uFlash, uHor: { value: hor }, uZen: { value: new THREE.Color(Z ? 0x1a1a22 : 0x07090e) }, uGlow: { value: glow }, uMoon: { value: sunDir }, uFogC: { value: scene.fog.color }, uFogK: { value: O ? 1 : 0 } },
    vertexShader: `varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform float uTime, uFlash, uFogK; uniform vec3 uHor, uZen, uGlow, uMoon, uFogC; varying vec3 vDir;
      ${NOISE_GLSL}
      void main() {
        vec3 d = normalize(vDir); float h = max(d.y, 0.0);
        vec3 col = mix(uHor, uZen, smoothstep(0.0, 0.55, h)) + uGlow * exp(-h * 5.0);
        vec2 uv = d.xz / (h + 0.15) * 1.3 + vec2(uTime * 0.012, uTime * 0.005);
        float cl = vnoise(uv) * 0.5 + vnoise(uv * 2.3 + 1.7) * 0.28 + vnoise(uv * 5.1 + 4.2) * 0.14 + vnoise(uv * 11.0 + 9.1) * 0.08;
        float dense = smoothstep(0.35, 0.8, cl);
        col *= mix(1.0, 0.5 + cl * 0.95, smoothstep(0.0, 0.12, h));
        col += uGlow * 1.6 * dense * exp(-h * 3.5);                          // 도시 불빛이 구름 밑면에 비침
        float md = clamp(dot(d, normalize(uMoon)), 0.0, 1.0);                       // 구름 뒤 달무리
        col += vec3(0.32, 0.38, 0.5) * (0.05 * pow(md, 8.0) + 0.12 * pow(md, 90.0)) * (1.25 - dense);
        col += vec3(0.5, 0.56, 0.72) * uFlash * (0.25 + cl * cl * 1.6) * smoothstep(0.0, 0.25, h);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(uFogC + vec3(0.03, 0.036, 0.046) * uFlash, 1.0)).rgb, uFogK * (0.16 + 0.84 * exp(-h * h * 9.0)));   // 짙은 안개: 지평선이 안개에 묻힘 (화면에 바로 그리는 낮은 화질에서는 물체의 안개처럼 출력 색으로 바꿈)
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  }));
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);

  const hemi = new THREE.HemisphereLight(Z ? 0x9a8a78 : 0x5b6f8e, Z ? 0x3a3024 : 0x2a241b, SKY);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(Z ? 0xffb27a : 0xa9c0e4, SUN); // 달빛 (번개 칠 때 번쩍)
  sun.position.copy(sunDir).multiplyScalar(80);
  scene.add(sun); scene.add(sun.target);
  const sc = sun.shadow.camera;
  sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 220;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;

  const apply = (q) => {
    sun.castShadow = q !== 'low' && !(LITE && q !== 'high');   // 아이패드판 보통: 달빛 그림자 없음 (4프레임마다 장면을 한 번 더 그리던 끊김 제거)
    const size = q === 'high' ? 4096 : 2048;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
  };
  apply(quality);
  const flash = (f) => { sun.intensity = (SUN + f * 7) * L.sk; hemi.intensity = SKY * L.hk + L.amb + f * 2.2 * L.sk; };   // sk · hk: 창 없는 방 안 장면에서 달빛 · 하늘빛을 줄임 (이야기)   // amb: 실내 밝기 더하기 (급습 훈련장)
  // 넓은 맵: 달빛 그림자 범위(±62m)를 플레이어 주변으로 옮김 (그림자 칸 크기 단위로 맞춰 흔들림 방지)
  const follow = (p) => {
    const step = 124 / sun.shadow.mapSize.x * 4;
    const x = Math.round(p.x / step) * step, z = Math.round(p.z / step) * step;
    if (sun.target.position.x === x && sun.target.position.z === z) return;
    sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld();
    sun.position.copy(sunDir).multiplyScalar(80).add(sun.target.position);
  };
  // 그래픽 문맥을 잃었다 되찾으면 환경광 그림은 사라져 있음 → 다시 만듦
  const L = { amb: 0, sk: 1, hk: 1, sun, hemi, sky, apply, sunDir, env, flash, follow, rebuildEnv: async () => { env = L.env = scene.environment = await makeEnv(); } };
  return L;
}
