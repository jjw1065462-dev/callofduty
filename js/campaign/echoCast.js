// 프롤로그 '잔향의 항로'에 나오는 사람들: 소대원 · 헤이즈(평소 · 부상 · 병실) · 의무병 · 6년 뒤의 세 사람
import * as THREE from 'three';

// 헤이즈의 뼈대: 캐릭터 시트에서 잰 관절 자리 (키 1.70m, T포즈, 왼쪽만)
const HAYES = { hk: 0.94, hand: 0.94, pocket: [-0.075, 0, -0.125], J: {
  Hips: [0, 0.915, -0.018], Spine: [0, 0.998, -0.016], Spine1: [0, 1.105, -0.016], Spine2: [0, 1.232, -0.008], Neck: [0, 1.412, -0.006], Head: [0, 1.549, -0.046], HeadTop_End: [0, 1.72, -0.02],
  LeftShoulder: [-0.06, 1.388, 0.008], LeftArm: [-0.16, 1.352, 0.016], LeftForeArm: [-0.422, 1.352, 0.016], LeftHand: [-0.662, 1.352, 0.016],
  LeftUpLeg: [-0.094, 0.865, -0.014], LeftLeg: [-0.106, 0.476, -0.01], LeftFoot: [-0.112, 0.092, 0.03], LeftToeBase: [-0.132, 0.013, -0.098], LeftToe_End: [-0.143, 0.014, -0.16] } };
const hayes = (id) => ({ id, name: '헤이즈', full: '헤이즈 하사', role: '중대 통신', face: 's07+s21', hair: true, bare: true, woman: true, h: 1, sh: 1, girth: { head: 1 }, frame: HAYES,
  habit: { lean: -0.02, turn: 0.08, head: [0, 0.05, 0], look: 0.75, hip: [-0.02, 0.015], feet: [-0.05, -0.08, 0.04, 0.05], carry: { down: 0.68, yaw: 0.7, roll: 0.3, at: [0, -0.1, 0] } } });

// 레이스의 소대 (key: 이야기에 필요해서 쓰러지지 않음). lite: 0 = 폰에서 뺌 · pc: PC 에서만
export const SQUAD = [
  { id: 'whitaker', name: '휘태커', full: '휘태커 하사', role: '분대장', face: 's01', key: true, hp: 140, dmg: 0.8, h: 0.995, sh: 1.06, girth: { w: 1.09, d: 1.13, arm: 1.12, leg: 1.07, neck: 1.08 },
    habit: { lean: -0.03, head: [0.02, 0, 0], look: 0.35, hip: [0, 0.03], feet: [-0.07, -0.02, 0.07, 0.03], carry: { down: 0.82, yaw: 0.42, roll: 0.2 } } },
  { id: 'parker', name: '파커', full: '파커 상병', role: '정찰병', face: 's03', key: true, hp: 120, dmg: 0.7, h: 1.03, sh: 0.98, girth: { w: 0.93, d: 0.93, arm: 0.92, leg: 0.94, neck: 0.95 },
    habit: { lean: 0.02, side: 0.05, turn: 0.1, head: [-0.04, 0.15, -0.05], look: 0.6, hip: [0.055, 0.02], feet: [-0.09, -0.16, 0.02, 0.02], carry: { down: -0.55, yaw: 0.62, roll: 0.3, at: [0.02, -0.2, -0.02] } } },
  { id: 'collins', name: '콜린스', full: '콜린스 이병', role: '소총수', face: 's03+m16', bare: true, dmg: 0.6, h: 0.955, sh: 0.93, girth: { w: 0.89, d: 0.9, arm: 0.87, leg: 0.89, neck: 0.9 },
    habit: { lean: 0.13, turn: -0.06, head: [-0.05, 0, 0.03], look: 0.95, hip: [0, 0.035], feet: [0.03, -0.03, -0.03, 0.04], carry: { down: 0.2, yaw: 0.78, roll: 0.45, at: [-0.02, -0.02, 0] } } },
  { id: 'ortiz', name: '오티즈', full: '오티즈 병장', role: '의무병', face: 's01+o01', key: true, hp: 110, h: 0.98, sh: 1, girth: { w: 1.02, d: 1.08, arm: 0.99, leg: 1.02 },
    habit: { lean: 0.06, side: -0.03, head: [0.06, -0.08, 0.04], look: 0.4, hip: [-0.05, 0.015], feet: [-0.02, 0.02, 0.09, -0.12], carry: { down: 1.12, yaw: 0.3, roll: 0.1, at: [0.02, -0.05, 0.02] } } },
  { id: 'doyle', name: '도일', full: '도일 일병', role: '경비병', face: 's04+m16', h: 1, sh: 1, girth: { w: 0.98, d: 1, arm: 1, leg: 1 }, habit: { lean: 0.05, look: 0.5, feet: [-0.05, -0.06, 0.06, 0], carry: { down: 0.7, yaw: 0.5, roll: 0.2 } } },
  { id: 'rojas', name: '로하스', full: '로하스 상병', role: '소총수', face: 's04', lite: 0, dmg: 0.6, h: 0.96, sh: 1.07, girth: { w: 1.08, d: 1.06, arm: 1.2, leg: 1.1, neck: 1.1 },
    habit: { lean: -0.05, head: [-0.03, 0.1, 0], look: 0.45, hip: [0, 0.045], feet: [-0.1, 0, 0.1, 0], carry: { down: 0.2, yaw: 0.86, roll: 0.2, at: [-0.02, -0.12, -0.02] } } },
  { id: 'bennett', name: '베넷', full: '베넷 상병', role: '유탄수', face: 's04+m08', bare: true, lite: 0, pc: true, dmg: 0.6, h: 1.04, sh: 1.05, girth: { w: 1.03, d: 1, arm: 1.07, leg: 1.02 },
    habit: { lean: -0.09, side: -0.04, turn: -0.1, head: [0.04, 0.12, -0.03], look: 0.5, hip: [-0.055, 0.02], feet: [-0.03, 0.04, 0.1, -0.15], carry: { down: 0.92, yaw: 0.95, roll: 0.5, at: [0.03, -0.14, 0.01] } } },
  { id: 'mckay', name: '맥케이', full: '맥케이 일병', role: '기관총 사수', face: 's01+o03', lite: 0, pc: true, dmg: 0.7, h: 1.075, sh: 1.12, girth: { w: 1.16, d: 1.15, arm: 1.22, leg: 1.14, neck: 1.14 },
    habit: { lean: 0.07, head: [-0.02, 0, 0], look: 0.3, hip: [0, 0.05], feet: [-0.12, -0.05, 0.12, 0.04], carry: { down: 0.5, yaw: 0.2, roll: 0.05, at: [0.02, -0.16, 0.02] } } },
];

// ───── 재질: 원래 자세(T포즈)의 좌표로 자리를 정해 물들임 ─────
const NOISE = `varying vec3 vBP; float hN(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hN(i), hN(i + vec3(1,0,0)), f.x), mix(hN(i + vec3(0,1,0)), hN(i + vec3(1,1,0)), f.x), f.y), mix(mix(hN(i + vec3(0,0,1)), hN(i + vec3(1,0,1)), f.x), mix(hN(i + vec3(0,1,1)), hN(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fN(vec3 p) { return vN(p) * .55 + vN(p * 2.3 + 7.) * .3 + vN(p * 5.1 + 3.) * .15; }`;
function stain(src, key, mask, col) {
  const m = src.clone(), old = src.onBeforeCompile, ok = src.customProgramCacheKey?.() || ''; m.name = src.name;
  m.onBeforeCompile = function (sh, r) {
    old?.call(this, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <alphahash_fragment>', `#include <alphahash_fragment>\nfloat sk; { vec3 q = vBP; ${mask} ${col} }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .3, sk);');
  }; m.customProgramCacheKey = () => ok + key; return m;
}
// 배와 골반 · 허벅지에 스민 피, 아래로 흘러내린 자국, 그을음
const SOAK = `float n = fN(q * 15.), n2 = fN(q * 41. + 4.), n3 = vN(vec3(q.x * 46., q.y * 5., q.z * 46.)); float b = length((q - vec3(.035, 1.0, -.06)) / vec3(.2, .17, .24)); float th = smoothstep(.16, .7, q.y) * (1. - smoothstep(.98, 1.1, q.y)) * (q.x > 0. ? 1. : .72);
sk = max(smoothstep(1.35, .6, b + (n - .5) * 1.0), smoothstep(.36, .66, th * .52 + (n - .5) * .85 + (n3 - .5) * .35)); sk = max(sk, step(q.y, .62) * smoothstep(.62, .8, n3 * .8 + n * .35) * .8);`;
const SOAKC = `vec3 cl = diffuseColor.rgb; float so = smoothstep(.42, .75, fN(q * 6. + 9.)) * .62; cl *= 1. - so; vec3 bl = cl * vec3(.3, .085, .075) + mix(vec3(.034, .0022, .002), vec3(.009, .0008, .0008), smoothstep(.35, .7, n2)); diffuseColor.rgb = mix(cl, bl, min(1., sk * 1.15)); sk *= .35 + .65 * smoothstep(.55, .8, n2) * smoothstep(1.1, .4, b);`;
const FACE = `float n = fN(q * 26.), n2 = vN(vec3(q.x * 90., q.y * 9., q.z * 60.)); sk = smoothstep(.052, .018, length((q - vec3(-.045, 1.655, -.09)) * vec3(1., .7, .6)) + (n - .5) * .03); sk = max(sk, smoothstep(.022, .008, abs(q.x + .052 + (n - .5) * .02)) * step(1.55, q.y) * step(q.y, 1.66) * step(q.z, -.06) * smoothstep(.3, .6, n2)); sk = max(sk, smoothstep(.012, .004, length(q.xy - vec2(.006, 1.565)) - .006 * n) * step(q.z, -.1) * .8);`;
const FACEC = `float so = smoothstep(.42, .72, fN(q * 17. + 2.)) * .5; diffuseColor.rgb *= vec3(1. - so, 1. - so * 1.05, 1. - so * 1.1); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .008, .008), sk * .85); sk *= .8;`;
const wounded = (L) => ({ ...L, person: { ...L.person, id: L.person.id + '-w', mats: L.person.mats.map(m => /head|opacity/.test(m.name) ? m : stain(m, 'hzB', SOAK, SOAKC)) } });
// 얼굴의 그을음 · 피: 눈 재질(eyes.js)이 사람마다 새로 만들어지므로 배우를 만든 뒤에 덧입힘
export function sootFace(s) { s.model.traverse(o => { if (!o.isSkinnedMesh || !Array.isArray(o.material) || o.userData.soot) return; const i = o.material.findIndex(m => m.name === 'head'); if (i < 0) return; o.userData.soot = true; o.material = o.material.slice(); o.material[i] = stain(o.material[i], 'hzF', FACE, FACEC); }); }
// 병실: 수수한 긴 옷 (군복 무늬를 지우고 옅은 천 색만)
const gown = (L) => ({ ...L, person: { ...L.person, id: L.person.id + '-h', mats: L.person.mats.map(m => { if (/head|opacity/.test(m.name)) return m; const n = m.clone(); n.name = m.name; n.map = null; n.color = new THREE.Color(0xb9c6cc); n.roughness = 0.94; n.roughnessMap = n.metalnessMap = null; n.metalness = 0; n.normalScale = new THREE.Vector2(0.55, 0.55); return n; }) } });

// 컷신 · 후송용 배우. 헤이즈 셋은 같은 사람의 옷만 다름
export const CAST = { hayes: hayes('hayes'), wound: hayes('wound'), ward: hayes('ward'), medic: { id: 'medic2', name: '의무병', full: '의무병', face: 's03+m11', bare: true, h: 0.99, sh: 0.98, girth: { w: 0.96, d: 0.98, arm: 0.95, leg: 0.96 } }, dead1: { id: 'dead1', face: 's01+m11', h: 1, sh: 0.97 }, dead2: { id: 'dead2', face: 's04+m08', bare: true, h: 1.02, sh: 1 }, dead3: { id: 'dead3', face: 's03', h: 0.98, sh: 1 },
  me: { id: 'me', face: 's03', body: true, h: 1.0, sh: 1 } };
export async function dressCast(story) {
  const C = CAST; await story.dress([C.hayes, C.medic, C.dead1, C.dead2, ...(story.o.phone ? [] : [C.dead3])]); const L = C.hayes.look; if (L) { C.wound.look = wounded(L); C.ward.look = gown(L); } return C;
}
