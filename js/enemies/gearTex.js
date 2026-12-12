// 장비 재질: 절차적으로 그린 무늬 텍스처(높이 · 밝기 · 거칠기) + 삼면 투영(UV 없이 기본 자세 좌표로 입힘)
//   R = 높이(범프), G = 밝기 배율(160 = 1.0), B = 거칠기 배율(128 = 1.0)
//   니트(복면) · 립스탑(셔츠) · 립스탑 캔버스(바지) · 1000D 코듀라(조끼) · 나일론 웨빙 · 폴리머(무릎 · 탄창) · 장갑 가죽 · 군화 가죽 · 밑창 고무 · 벨크로 · 카본
import * as THREE from 'three';

const N = 256;
const fract = (x) => x - Math.floor(x);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// 이음매 없는 값 잡음 (주기 p 칸)
function vnoise(seed, p) {
  const r = new Float32Array(p * p); let s = seed * 9301 + 49297;
  for (let i = 0; i < r.length; i++) { s = (s * 9301 + 49297) % 233280; r[i] = s / 233280; }
  return (u, v) => {
    const x = fract(u) * p, y = fract(v) * p, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, i1 = (i + 1) % p, j1 = (j + 1) % p;
    const a = r[i + j * p], b = r[i1 + j * p], c = r[i + j1 * p], d = r[i1 + j1 * p], ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
}
const fbm = (seed, oct = 4, p0 = 8) => { const ns = []; for (let o = 0; o < oct; o++) ns.push(vnoise(seed + o * 17, p0 << o)); return (u, v) => { let s = 0, a = 0.5, t = 0; for (const n of ns) { s += n(u, v) * a; t += a; a *= 0.5; } return s / t; }; };

// 무늬 함수: (u, v) ∈ [0,1)² → [높이, 밝기, 거칠기]
const PAT = {
  knit: () => { const n = fbm(3, 3, 16);
    return (u, v) => { const cu = u * 24, cv = v * 32, a = fract(cu), row = fract(cv + Math.abs(a - 0.5) * 0.9);   // 세로 골 + V자 코
      const rib = Math.pow(Math.sin(Math.PI * a), 0.7), st = 0.55 + 0.45 * Math.sin(Math.PI * row);
      const h = rib * st * 0.85 + 0.15 * n(u, v); return [h, 0.86 + 0.18 * h + 0.06 * (n(u * 2, v) - 0.5), 1.05 - 0.1 * h]; }; },
  ripstop: () => { const n = fbm(5, 4, 8);
    return (u, v) => { const wv = 0.5 + 0.25 * Math.sin(u * Math.PI * 2 * 64) * Math.sin(v * Math.PI * 2 * 64), gx = fract(u * 8), gy = fract(v * 8);
      const grid = Math.max(sm(0.06, 0.0, Math.min(gx, 1 - gx)), sm(0.06, 0.0, Math.min(gy, 1 - gy)));
      const h = wv * 0.55 + grid * 0.45 + 0.1 * n(u, v); return [h, 0.92 + 0.12 * (n(u, v) - 0.5) - 0.05 * grid, 1 - 0.08 * grid]; }; },
  canvas: () => { const n = fbm(7, 4, 8), w = fbm(11, 2, 32);
    return (u, v) => { const wv = 0.5 + 0.3 * Math.sin(u * Math.PI * 2 * 48 + 2 * w(u, v)) * Math.sin(v * Math.PI * 2 * 40), gx = fract(u * 6), gy = fract(v * 6);
      const grid = Math.max(sm(0.05, 0.0, Math.min(gx, 1 - gx)), sm(0.05, 0.0, Math.min(gy, 1 - gy)));
      const h = wv * 0.6 + grid * 0.4 + 0.15 * n(u, v); return [h, 0.9 + 0.2 * (n(u * 0.5, v * 0.5) - 0.5), 1.02]; }; },
  cordura: () => { const n = fbm(13, 4, 8);
    return (u, v) => { const a = fract(u * 40), b = fract(v * 40), over = (Math.floor(u * 40) + Math.floor(v * 40)) % 2;
      const yx = Math.pow(Math.sin(Math.PI * a), 0.6), yy = Math.pow(Math.sin(Math.PI * b), 0.6), h = over ? yx * 0.8 + 0.2 * yy : yy * 0.8 + 0.2 * yx;
      return [h * 0.8 + 0.2 * n(u, v), 0.9 + 0.1 * h + 0.16 * (n(u, v) - 0.5), 1.0]; }; },
  webbing: () => { const n = fbm(17, 3, 16);
    return (u, v) => { const t = fract(v * 64 + u * 8), h = Math.pow(Math.sin(Math.PI * t), 0.8); return [h * 0.85 + 0.15 * n(u, v), 0.9 + 0.12 * h, 0.95]; }; },
  polymer: () => { const n = fbm(19, 5, 4), sc = fbm(23, 2, 64);
    return (u, v) => { const s = sm(0.82, 0.9, sc(u * 3, v * 0.2)); return [0.5 + 0.08 * n(u, v) - 0.2 * s, 0.97 + 0.08 * (n(u, v) - 0.5) + 0.25 * s, 0.9 + 0.3 * s]; }; },
  gloveLeather: () => { const n = fbm(29, 5, 16), g = fbm(31, 2, 64);
    return (u, v) => { const gr = g(u, v), h = 0.6 + 0.25 * gr + 0.15 * n(u, v); return [h, 0.92 + 0.14 * (n(u, v) - 0.5), 0.9 + 0.25 * (1 - gr)]; }; },
  bootLeather: () => { const n = fbm(37, 5, 8), g = fbm(41, 2, 48), cr = fbm(43, 3, 4);
    return (u, v) => { const c = sm(0.04, 0.0, Math.abs(cr(u, v) - 0.5)), h = 0.55 + 0.2 * g(u, v) + 0.15 * n(u, v) - 0.25 * c;
      return [h, 0.92 + 0.2 * (n(u * 0.5, v * 0.5) - 0.5) + 0.12 * c, 0.85 + 0.5 * c + 0.15 * (n(u, v) - 0.5)]; }; },
  rubber: () => { const n = fbm(47, 4, 32); return (u, v) => [0.5 + 0.3 * n(u, v), 0.95 + 0.1 * (n(u, v) - 0.5), 1]; },
  velcro: () => { const n = fbm(53, 3, 64); return (u, v) => [n(u, v), 0.85 + 0.2 * n(u * 2, v * 2), 1.15]; },
  carbon: () => { return (u, v) => { const a = Math.floor(u * 16), b = Math.floor(v * 16), d = ((a + b) >> 1) % 2, t = d ? fract(u * 16) : fract(v * 16);
    const h = Math.pow(Math.sin(Math.PI * t), 0.5); return [h, 0.75 + 0.5 * h * (d ? 1 : 0.6), 0.7]; }; },
  lens: () => (u, v) => [0.5, 1, 1],
};

const texCache = {};
function detailTex(kind) {
  if (texCache[kind]) return texCache[kind];
  const f = PAT[kind](), d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [h, a, r] = f(i / N, j / N), k = (i + j * N) * 4;
    d[k] = clamp(h, 0, 1) * 255; d[k + 1] = clamp(a * 160, 0, 255); d[k + 2] = clamp(r * 128, 0, 255); d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return (texCache[kind] = t);
}

// 재질 목록: 색 · 거칠기 · 무늬 크기(m 당 반복) · 범프 세기
export const GEAR_MATS = {
  knit:        { label: '01. 복면 니트', color: 0x2b2c2e, rough: 0.95, kind: 'knit', rep: 18, bump: 0.9, sheen: 0.5 },
  frame:       { label: '02. 프레임 폴리머', color: 0x1b1c1e, rough: 0.45, kind: 'polymer', rep: 6, bump: 0.2 },
  lens:        { label: '03. 편광 렌즈', color: 0x202326, rough: 0.06, kind: 'lens', rep: 1, bump: 0, metal: 0.4, clearcoat: 1 },
  ripstop:     { label: '04. 립스탑 셔츠 원단', color: 0x36393c, rough: 0.88, kind: 'ripstop', rep: 22, bump: 0.6, sheen: 0.3 },
  cordura:     { label: '05. 1000D 코듀라 (조끼)', color: 0x5a5a3e, rough: 0.9, kind: 'cordura', rep: 30, bump: 0.7, sheen: 0.25 },
  webbing:     { label: '06. 나일론 몰리 웨빙', color: 0x4d4d35, rough: 0.8, kind: 'webbing', rep: 30, bump: 0.8, sheen: 0.2 },
  blackWeb:    { label: '06. 나일론 웨빙 (검정)', color: 0x1f2022, rough: 0.8, kind: 'webbing', rep: 30, bump: 0.8, sheen: 0.2 },
  radio:       { label: '무전기', color: 0x18191b, rough: 0.55, kind: 'polymer', rep: 10, bump: 0.25 },
  canvas:      { label: '08. 카고 립스탑 캔버스', color: 0x2e3032, rough: 0.92, kind: 'canvas', rep: 18, bump: 0.7, sheen: 0.25 },
  polymer:     { label: '09. 폴리머 무릎 보호대', color: 0x1e1f21, rough: 0.5, kind: 'polymer', rep: 5, bump: 0.3, clearcoat: 0.2 },
  gloveLeather:{ label: '10. 보강 장갑 가죽', color: 0x2a2a2a, rough: 0.6, kind: 'gloveLeather', rep: 40, bump: 0.5, clearcoat: 0.15 },
  bootLeather: { label: '11. 풀그레인 군화 가죽', color: 0x252526, rough: 0.55, kind: 'bootLeather', rep: 14, bump: 0.6, clearcoat: 0.25 },
  rubber:      { label: '12. 가황 밑창 고무', color: 0x1f1f20, rough: 0.92, kind: 'rubber', rep: 20, bump: 0.5 },
  gloveNylon:  { label: '장갑 신축 원단', color: 0x262729, rough: 0.85, kind: 'cordura', rep: 70, bump: 0.5, sheen: 0.3 },
  bootNylon:   { label: '군화 나일론', color: 0x222325, rough: 0.85, kind: 'cordura', rep: 45, bump: 0.6, sheen: 0.2 },
  velcro:      { label: '벨크로', color: 0x2a2b2c, rough: 1, kind: 'velcro', rep: 40, bump: 0.6 },
  carbon:      { label: '카본 너클', color: 0x2c2d30, rough: 0.35, kind: 'carbon', rep: 50, bump: 0.5, clearcoat: 0.5 },
  vestVelcro:  { label: '벨크로 (조끼)', color: 0x4f4f37, rough: 1, kind: 'velcro', rep: 40, bump: 0.6 },
  metal:       { label: '금속', color: 0x3a3b3d, rough: 0.4, kind: 'polymer', rep: 8, bump: 0.1, metal: 0.8 },
};

// 삼면 투영 재질 (스킨 메시용: 기본 자세 좌표 position 으로 무늬를 입힘)
export function gearMaterial(key, { vertexColors = true, side = THREE.DoubleSide } = {}) {
  const S = GEAR_MATS[key];
  const m = new THREE.MeshPhysicalMaterial({ color: S.color, roughness: S.rough, metalness: S.metal || 0, vertexColors, side,
    sheen: S.sheen || 0, sheenRoughness: 0.8, sheenColor: new THREE.Color(S.color).multiplyScalar(2.2), clearcoat: S.clearcoat || 0, clearcoatRoughness: 0.4 });
  if (key === 'lens') { m.transparent = true; m.opacity = 0.88; }
  const U = { tDet: { value: detailTex(S.kind) }, tRep: { value: S.rep }, tBump: { value: S.bump } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTP; varying vec3 vTN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTP = position; vTN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTP; varying vec3 vTN; uniform sampler2D tDet; uniform float tRep; uniform float tBump; vec4 gDet;
vec3 gBump( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float fd ) {
  vec3 sX = normalize( dFdx( surf_pos ) ), sY = normalize( dFdy( surf_pos ) ), R1 = cross( sY, surf_norm ), R2 = cross( surf_norm, sX );
  float det = dot( sX, R1 ) * fd; vec3 g = sign( det ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
  return normalize( abs( det ) * surf_norm - g ); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 tw = pow( abs( normalize( vTN ) ), vec3( 4.0 ) ); tw /= ( tw.x + tw.y + tw.z + 1e-5 ); vec3 P = vTP * tRep;
  gDet = texture2D( tDet, P.zy ) * tw.x + texture2D( tDet, P.xz + 0.37 ) * tw.y + texture2D( tDet, P.xy + 0.71 ) * tw.z;
  diffuseColor.rgb *= gDet.g / 0.627; if ( !gl_FrontFacing ) diffuseColor.rgb *= 0.42; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor * gDet.b / 0.5, 0.04, 1.0 );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = gBump( -vViewPosition, normal, vec2( dFdx( gDet.r ), dFdy( gDet.r ) ) * tBump, faceDirection );');
  };
  m.customProgramCacheKey = () => 'gear_tri';
  m.userData.gear = key;
  return m;
}
