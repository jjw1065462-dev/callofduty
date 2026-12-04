// 항구 재질 (실사 PBR 사진 텍스처 + 바닷바람 녹 셰이더)
//  - 컨테이너: 컨테이너 옆판 사진을 회색으로 바꾼 것(container_paint) × 페인트 색
//  - 크레인: 페인트 칠한 강판(steel_paint) × 크레인 색, 길쭉한 부재라 월드 좌표로 투영(삼면 투영)
//  - 선체: 녹물 흐른 붉은 페인트(rusty_painted_metal), 계선주·드럼통·기둥: 녹슨 강판(rusty_metal_sheet)
//  - 창고 벽: 낡은 골함석(worn_corrugated_iron), 셔터, 팔레트·릴: 비바람 맞은 판자(weathered_planks)
//  weather(): 아래 가장자리·윗모서리에 녹, 위에서 흘러내린 녹물 줄, 군데군데 녹 반점, 때 얼룩 (녹은 거칠고 금속성 없음)
import * as THREE from 'three';

const NOISE = `
float wh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }`;

// mat 에 녹·때 셰이더를 붙임
//  rust: 녹 양(0~1), top: 물체 높이(m, 윗모서리 녹·녹물 줄 시작점. 0이면 바닥 쪽만), tri: 삼면 투영 배율(0 = 원래 UV)
export function weather(mat, rustTex, { rust = 0.4, top = 0, tri = 0, dirt = 0.22 } = {}) {
  const key = `w:${rust}:${top}:${tri}:${dirt}`;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRust = { value: rustTex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjP; varying vec3 vWP; varying vec3 vWN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vObjP = transformed;
        vec4 wwp = vec4(transformed, 1.0); vec3 wnn = objectNormal;
        #ifdef USE_INSTANCING
          wwp = instanceMatrix * wwp; wnn = mat3(instanceMatrix) * wnn;
        #endif
        vWP = (modelMatrix * wwp).xyz; vWN = normalize(mat3(modelMatrix) * wnn);`);
    let fs = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjP; varying vec3 vWP; varying vec3 vWN; uniform sampler2D uRust; float wRust = 0.0;\n' + NOISE + `
        vec2 triUV() { vec3 an = abs(vWN); return an.y > 0.6 ? vWP.xz : (an.x > an.z ? vec2(vWP.z, vWP.y) : vWP.xy); }`);
    if (tri > 0) {
      fs = fs.replace('#include <map_fragment>', `#ifdef USE_MAP
          diffuseColor *= texture2D(map, triUV() * ${tri.toFixed(3)});
        #endif`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
        #ifdef USE_ROUGHNESSMAP
          roughnessFactor *= texture2D(roughnessMap, triUV() * ${tri.toFixed(3)}).g;
        #endif`)
        .replace('#include <aomap_fragment>', '');
    }
    fs = fs.replace('#include <map_fragment>', `#include <map_fragment>`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 ru = triUV(); float py = vObjP.y;
          vec3 rt = texture2D(uRust, ru * 0.45).rgb; float rl = dot(rt, vec3(0.3, 0.59, 0.11));
          vec3 rc = mix(vec3(0.16, 0.06, 0.025), vec3(0.42, 0.17, 0.06), smoothstep(0.05, 0.5, rl + wn(ru * 9.0) * 0.15)) * (0.75 + rl * 0.8);
          float edge = ${top > 0 ? `max(smoothstep(0.5, 0.0, py), smoothstep(${(top - 0.28).toFixed(2)}, ${top.toFixed(2)}, py) * 0.8)` : 'smoothstep(0.7, 0.0, py)'};
          float drip = smoothstep(0.6, 0.88, wn(vec2(ru.x * 5.5 + ru.y * 0.0, py * 0.28 + wh(vec2(floor(ru.x * 5.5), 1.0)) * 3.0)))${top > 0 ? ` * smoothstep(0.0, ${top.toFixed(2)}, py)` : ''};
          float rpatch = smoothstep(0.6, 0.74, wn(ru * 0.8) * 0.65 + wn(ru * 3.7) * 0.35);
          wRust = clamp(edge * (0.45 + 0.55 * wn(ru * 2.6)) + drip * 0.55 + rpatch * 0.8, 0.0, 1.0) * ${rust.toFixed(3)};
          diffuseColor.rgb = mix(diffuseColor.rgb, rc * 0.9, wRust);
          float stain = smoothstep(0.45, 0.95, wn(vec2(ru.x * 13.0, py * 0.5)));
          diffuseColor.rgb *= 1.0 - ${dirt.toFixed(3)} * stain - 0.12 * smoothstep(0.9, 0.0, py);
        }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - wRust;');
    // 녹은 거칠게 (roughnessmap 뒤)
    fs = fs.replace(/(float roughnessFactor = roughness;[\s\S]*?#endif|#include <roughnessmap_fragment>)/, (m) => m + '\nroughnessFactor = mix(roughnessFactor, 0.95, wRust);');
    sh.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
  return mat;
}

// pbr: PBRLibrary (사진 텍스처). 같은 재질은 캐시
export function makePortMaterials(pbr) {
  if (pbr._port) return pbr._port;
  const cache = new Map();
  const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  const rustTex = pbr.texture('rusty_metal_sheet', 'diff', true);
  const base = (name, { repeat = 1, color = 0xffffff, rough = 1, metal = 0, normal = 1, tri = false } = {}) => {
    const m = pbr.get(name, { repeat: [repeat, repeat], tint: color, rough, metal, normal }).clone();
    if (tri) { m.normalMap = null; m.aoMap = null; } // 삼면 투영 재질은 원래 UV 를 안 씀
    return m;
  };
  return pbr._port = {
    rustTex,
    // 컨테이너 (색별). UV는 미터 단위 → 옆판 주름 간격이 실제 크기
    container: (color) => once('c:' + color, () => weather(base('container_paint', { repeat: 0.42, color, metal: 0.25, normal: 1.3 }), rustTex, { rust: 0.5, top: 2.6, dirt: 0.25 })),
    // 인스턴스 색을 곱해 쓰는 흰 컨테이너 (배경 야적장·배 위)
    containerWhite: () => once('cw', () => weather(base('container_paint', { repeat: 0.42, color: 0xffffff, metal: 0.25, normal: 1.3 }), rustTex, { rust: 0.45, top: 2.6, dirt: 0.25 })),
    crane: (color = 0x5d7f96) => once('crane:' + color, () => weather(base('steel_paint', { color, metal: 0.35, tri: true }), rustTex, { rust: 0.32, tri: 0.25, dirt: 0.3 })),
    hull: (color = 0xffffff) => once('hull:' + color, () => weather(base('rusty_painted_metal', { color, metal: 0.2, tri: true }), rustTex, { rust: 0.15, tri: 0.12, dirt: 0.2 })),
    rustySteel: (color = 0xffffff, rust = 0.6) => once('rs:' + color + rust, () => weather(base('rusty_metal_sheet', { color, metal: 0.4, tri: true }), rustTex, { rust, tri: 0.9, dirt: 0.2 })),
    paintedSteel: (color, rust = 0.35, tri = 1.2) => once('ps:' + color + rust + tri, () => weather(base('steel_paint', { color, metal: 0.3, tri: true }), rustTex, { rust, tri, dirt: 0.2 })),
    sheetWall: (color = 0xffffff) => once('wall:' + color, () => weather(base('worn_corrugated_iron', { repeat: 0.4, color, metal: 0.3 }), rustTex, { rust: 0.25, top: 9, dirt: 0.3 })),
    shutter: (color = 0xffffff) => once('sh:' + color, () => weather(base('painted_metal_shutter', { repeat: 0.35, color, metal: 0.3 }), rustTex, { rust: 0.3, top: 5.6, dirt: 0.25 })),
    planks: (color = 0xffffff) => once('pl:' + color, () => base('weathered_planks', { repeat: 0.9, color })),
    quay: () => once('quay', () => base('concrete_floor_worn_001', { repeat: 0.3, color: 0xc8c4bc })),
    apron: () => once('apron', () => base('hangar_concrete_floor', { repeat: 0.18, color: 0xd0ccc4, normal: 0.35 })),
  };
}
