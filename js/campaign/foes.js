// 이야기 맵의 적: 아군과 같은 실사 병사 모델에 다른 군복(무늬를 죽인 짙은 회색) · 복면. 표식 없음
import { loadPerson, fitPerson, bareHead } from '../enemies/people.js';
import { eyeAttrs } from '../enemies/eyes.js';
import { stain } from './echoGore.js';
import { darkGun } from './story.js';

// 어깨 표식이 그려진 자리 (모델마다): 옆의 천 무늬로 덮음 [u0, u1, v0, v1]
const PATCH = { s01: [0.145, 0.205, 0.42, 0.475], s03: [0.155, 0.212, 0.448, 0.505], s04: [0.145, 0.2, 0.42, 0.475] };
const F = (x) => Number(x).toFixed(4);
// tint: 군복 색 · bare: 헬멧 없이 복면만 · girth, h, sh: 체격
const KIND = [
  { p: 's04', tint: [0.95, 0.88, 0.76], h: 1.0, sh: 1.0 },
  { p: 's01', tint: [1.12, 0.96, 0.72], h: 1.03, sh: 1.05, girth: { w: 1.07, d: 1.06, arm: 1.1, leg: 1.05, neck: 1.05 } },
  { p: 's01', tint: [0.84, 0.8, 0.7], h: 0.97, sh: 0.96, bare: true, girth: { w: 0.94, d: 0.95, arm: 0.93, leg: 0.95 } },
  { p: 's04', tint: [1.05, 0.92, 0.7], h: 0.985, sh: 1.04, bare: true, pc: true, girth: { w: 1.04, d: 1.1, arm: 1.04, leg: 1.02 } },
  { p: 's01', tint: [0.8, 0.77, 0.7], h: 0.96, sh: 0.97, pc: true, girth: { w: 0.93, d: 0.92, arm: 0.92, leg: 0.94 } },
];
const cloth = (m, id, [r, g, b]) => { const P = PATCH[id], M = m.name === 'body' && P; return stain(m, 'foe' + id + m.name + F(r), '', `${M ? `if (vMapUv.x > ${F(P[0])} && vMapUv.x < ${F(P[1])} && vMapUv.y > ${F(P[2])} && vMapUv.y < ${F(P[3])}) diffuseColor.rgb = texture2D(map, vMapUv - vec2(0., ${F(P[3] - P[2])})).rgb;` : ''}
  float lu = dot(diffuseColor.rgb, vec3(.3, .55, .15)), kp = ${m.name === 'body' && id === 's03' ? 'step(.3, abs(q.x)) * smoothstep(1.4, 1.6, diffuseColor.r / max(diffuseColor.g, .001))' : '0.'}; diffuseColor.rgb = mix(pow(lu, 1.12) * vec3(${F(r)}, ${F(g)}, ${F(b)}) * .82, diffuseColor.rgb, kp); diffuseColor.rgb *= mix(vec3(.2, .19, .18), vec3(1.), smoothstep(.17, .2, q.y));`); };   // 끝: 밝은 사막 군화 → 어두운 군화
// 복면: 눈 자리만 남기고 검은 뜨개 천
const mask = (m, e, id) => stain(m, 'bala' + id, '', `float e = max(abs(q.x - ${F(e.x)}) / .056, abs(q.y - ${F(e.y + 0.003)}) / .0215), kn = vN(q * 430.) * .5 + vN(vec3(q.x * 160., q.y * 700., q.z * 160.)) * .5; float cv = max(smoothstep(.88, 1., e), smoothstep(${F(e.z + 0.055)}, ${F(e.z + 0.065)}, q.z)); diffuseColor.rgb = mix(diffuseColor.rgb * .82, vec3(.0125, .0125, .0135) * (.55 + kn), cv); sk = cv; sr = .96;`);

export async function foeSet(tpl, lite) {
  const looks = await Promise.all(KIND.filter(k => !(lite && k.pc)).map(async (k) => {
    let p = fitPerson(await loadPerson(k.p), tpl, k.girth || null); const hi = p.mats.findIndex(m => m.name === 'head'), e = eyeAttrs(p.geo, hi); if (k.bare) p = bareHead(p);
    return { person: { ...p, id: p.id + 'foe', mats: p.mats.map(m => /head|opacity/.test(m.name) ? m : cloth(m, k.p, k.tint)) }, h: k.h, sh: k.sh, build: 'sq', dye: null, eye: e?.at || null, key: k.p + (k.girth ? 'g' : '') + (k.bare ? 'b' : '') };
  }));
  return { byBuild: { sq: { ...tpl, rifle: darkGun(tpl.rifle) } }, looks, rifle: tpl.rifle, goreReady: null };
}
// 눈 재질(eyes.js)은 사람마다 새로 만들어지므로 병사를 세운 뒤에 씌움
export function masks(list) {
  for (const s of list) { const e = s.look?.eye; if (e) s.model.traverse(o => { if (!o.isSkinnedMesh || !Array.isArray(o.material) || o.userData.bala) return; const i = o.material.findIndex(m => m.name === 'head'); if (i < 0) return; o.userData.bala = true; o.material = o.material.slice(); o.material[i] = mask(o.material[i], e, s.look.key); }); }
}
