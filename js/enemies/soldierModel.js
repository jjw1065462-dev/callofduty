// 현대전 병사 모델 (멀티캠). 참고 시트: FAST 헬멧 + 헤드셋, 선글라스, 검은 마스크,
// 플레이트 캐리어(탄창 파우치 3), 돌격 배낭, 전투 벨트, 허벅지 권총집, 무릎 보호대, 코요테 부츠.
// 뼈대와 애니메이션(Idle/Walk/Run)은 Vanguard(Mixamo) 스켈레톤을 그대로 쓰고,
// 몸은 그 뼈대의 기본 자세(T포즈)에 맞춰 코드로 만든 뒤 스킨 가중치를 입힘.
import { loadGoreKit } from './gore.js';
import { skinMeshes } from '../weapons/gunSkins.js';
import { loadWorn } from '../gear-worn.js';
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/jsm/loaders/GLTFLoader.js';
import { roundBox, extrude, rod } from '../assets/geo.js';
import { flatMerged, avgColor, mergeByMaterial } from '../world/instancer.js';
import { makeArms, gloveColors } from '../assets/arms.js';
import { GRIPS } from '../assets/gripPoses.js';
// HD: 목을 이만큼 늘림 (머리 회전점 · 머리 모양을 함께 올림)
const NECK_X = 0.028;
import { buildAnatomy } from './anatomy.js';

const URL_GLB = new URL('../../assets/models/soldier.glb', import.meta.url).href;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const _white = new THREE.Color(1, 1, 1);

// ───── 스킨 메시 묶음 (재질별로 한 메시) ─────
class Batch {
  constructor(mat) { this.mat = mat; this.pos = []; this.nor = []; this.uv = []; this.col = []; this.si = []; this.sw = []; this.idx = []; this.part = []; this.tone = []; this.n = 0; }
  // part: 병사마다 켜고 끄는 부위 번호 (0=항상), tone: 0=그대로 1=피부 2=머리카락·수염 3=입술 (병사마다 색을 따로 줌)
  add(geo, weightFn, color = null, uvScale = 1, part = 0, tone = 0) {
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const p = geo.attributes.position, nm = geo.attributes.normal, uv = geo.attributes.uv;
    const v = V();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      this.pos.push(v.x, v.y, v.z); this.nor.push(nm.getX(i), nm.getY(i), nm.getZ(i));
      this.uv.push(uv ? uv.getX(i) * uvScale : 0, uv ? uv.getY(i) * uvScale : 0);
      const vc = geo.attributes.color, k0 = color || _white;
      if (vc) this.col.push(vc.getX(i) * k0.r, vc.getY(i) * k0.g, vc.getZ(i) * k0.b); else this.col.push(k0.r, k0.g, k0.b);
      const w = (this.remap ? this.remap(weightFn(v, i), v) : weightFn(v, i)).filter(e => e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const s = w.reduce((a, e) => a + e[1], 0) || 1;
      for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] / s : 0); }
      this.part.push(part); this.tone.push(typeof tone === 'function' ? tone(v) : tone);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(geo.index.getX(i) + this.n);
    else for (let i = 0; i < p.count; i++) this.idx.push(i + this.n);
    this.n += p.count;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 1));
    g.setAttribute('aTone', new THREE.Float32BufferAttribute(this.tone, 1));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

// 단면 고리들을 이어 붙인 관 (몸통, 팔다리). ring: { c, e1, e2, rx, ryP, ryN, n }
function loft(rings, seg = 18, { capStart = false, capEnd = false } = {}) {
  const pos = [], uv = [], idx = [];
  let vacc = 0; const per = (r) => Math.PI * (r.rx + (r.ryP + r.ryN) / 2);
  rings.forEach((r, i) => {
    if (i > 0) vacc += r.c.distanceTo(rings[i - 1].c);
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = 2 / (r.n || 2);
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), e) * r.rx;
      const y = Math.sign(sa) * Math.pow(Math.abs(sa), e) * (sa >= 0 ? r.ryP : r.ryN);
      const p = r.c.clone().addScaledVector(r.e1, x).addScaledVector(r.e2, y);
      pos.push(p.x, p.y, p.z); uv.push(j / seg * per(r), vacc);
    }
  });
  const W = seg + 1;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * W + j, b = a + W;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const cap = (ri, flip) => {
    const r = rings[ri], ci = pos.length / 3; pos.push(r.c.x, r.c.y, r.c.z); uv.push(0, 0);
    for (let j = 0; j < seg; j++) { const a = ri * W + j; flip ? idx.push(ci, a, a + 1) : idx.push(ci, a + 1, a); }
  };
  if (capStart) cap(0, false);
  if (capEnd) cap(rings.length - 1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// 두 점 사이 팔다리 관. prof: [[t, rx, ry(, ryBack)], ...], front: 단면 기준 방향
function limb(A, B, prof, front, seg = 16, opts) {
  const d = B.clone().sub(A), len = d.length(); d.normalize();
  const e1 = V().crossVectors(d, front).normalize(), e2 = V().crossVectors(d, e1).normalize();
  const rings = prof.map(([t, rx, ry, ryN]) => ({ c: A.clone().addScaledVector(d, t * len), e1, e2, rx, ryP: ry, ryN: ryN ?? ry, n: 2 }));
  const g = loft(rings, seg, opts);
  return g;
}
const place = (geo, x, y, z, rx = 0, ry = 0, rz = 0, s = null) => {
  const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s ? V(...s) : V(1, 1, 1));
  return geo.applyMatrix4(m);
};
// 두 점을 잇는 캡슐 (손가락)
function capsule(A, B, r) {
  const d = B.clone().sub(A), len = Math.max(0.001, d.length());
  const g = new THREE.CapsuleGeometry(r, len, 3, 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  const m = A.clone().add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
  return g;
}

// variant: 'enemy'(밝은 멀티캠, 코요테 장비) | 'player'(어두운 멀티캠, 검은 장비, 넥 게이터, 빨간 어깨 패치)
//   | 'civ'(민간인: 헬멧 · 조끼 · 장비 없음, 위아래 옷은 사람마다 다른 색 — dressSoldier 의 look.shirt / pants)
// 1인칭 팔 모델(arms.js)의 장갑 손을 병사 뼈대에 옮겨 붙임.
//  - 병사 손가락 뼈(Mixamo)의 관절 위치를 1인칭 손의 관절 위치로 옮김 → 쥘 때 같은 자리에서 굽음
//  - 장갑 표면(손바닥·손가락·손목 띠)의 정점을 손 크기에 맞춰 옮기고, 뼈 가중치를 Mixamo 뼈 이름으로 바꿈
// 반환: { Left|Right: { geo, w: [[[뼈이름, 가중치]...] 정점별] } } — 뼈 위치는 여기서 바뀜 (스켈레톤 만들기 전에 호출)
function fitHands(root, L) {
  const A = makeArms(L), nodes = {};
  root.traverse(o => { if (o.name.startsWith('mixamorig')) nodes[o.name.replace('mixamorig', '')] = o; });
  const FN = ['Index', 'Middle', 'Ring', 'Pinky'], out = {};
  for (const s of ['Left', 'Right']) {
    const wp = (n) => nodes[s + n].getWorldPosition(V());
    const h = wp('Hand'), F = wp('HandMiddle1').sub(h).normalize(), across = wp('HandIndex1').sub(wp('HandPinky1')).normalize();
    const Y = V(0, 1, 0).addScaledVector(F, -F.y).normalize(), Z = F.clone().negate(), X = V().crossVectors(Y, Z);
    const ts = Math.sign(X.dot(across)) || 1;              // 1인칭 손에서 엄지 쪽 x 부호
    const arm = A.arm(-ts);
    arm.setPose({ curl: [[5, 6, 3], [4, 5, 3], [5, 6, 3], [7, 7, 4]], spread: 3, thumb: [36, 8, 8] });
    arm.group.updateMatrixWorld(true);
    const ud = arm.hand.userData, tip = (j) => j.children.find(c => c.isBone);
    const wrist = V(0, 0, 0.05), midTip = tip(ud.fingers[1].joints[2]).getWorldPosition(V());
    const k = Math.min(1.04, Math.max(0.92, h.distanceTo(wp('HandMiddle4')) / wrist.distanceTo(midTip)));   // 실제 손 크기 근처로 제한
    const R = new THREE.Matrix4().makeBasis(X, Y, Z);
    const T = (v) => v.clone().sub(wrist).multiplyScalar(k).applyMatrix4(R).add(h);
    const setW = (b, p) => { b.parent.updateMatrixWorld(true); b.position.copy(b.parent.worldToLocal(p.clone())); b.updateMatrixWorld(true); };
    const map = new Map();
    for (const b of [ud.cup, ...ud.fingers.map(f => f.base), ud.thumb.base, ...ud.thumb.base.children.filter(c => c.isBone)]) map.set(b, s + 'Hand');
    ud.fingers.forEach((f, i) => {
      const chain = [...f.joints, tip(f.joints[2])];
      chain.forEach((pj, n) => { const b = nodes[s + 'Hand' + FN[i] + (n + 1)]; if (b) setW(b, T(pj.getWorldPosition(V()))); map.set(pj, s + 'Hand' + FN[i] + Math.min(3, n + 1)); });
    });
    const tc = [...ud.thumb.joints, tip(ud.thumb.joints[2])];
    tc.forEach((pj, n) => { const b = nodes[s + 'HandThumb' + (n + 1)]; if (b) setW(b, T(pj.getWorldPosition(V()))); map.set(pj, s + 'HandThumb' + Math.min(3, n + 1)); });
    const [b0, b1, b2] = ud.armBones; map.set(b0, s + 'Hand'); map.set(b1, s + 'ForeArm'); map.set(b2, s + 'ForeArm');
    // 장갑 면(재질 0번 묶음)만 떼어 옮김
    const skin = ud.skin, g = skin.geometry, idx = g.index.array;
    const bones = skin.skeleton.bones, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, uv = g.attributes.uv, gcol = gloveColors(), gp = g.attributes.position;
    const part = (mi, maxD = Infinity) => {
    const gr = g.groups.find(x => x.materialIndex === mi);
    const remap = new Map(), pos = [], uvs = [], cols = [], ws = [], tri = [];
    for (let t = gr.start; t < gr.start + gr.count; t += 3) {
      if (maxD < Infinity && Math.max(gp.getZ(idx[t]), gp.getZ(idx[t + 1]), gp.getZ(idx[t + 2])) - 0.05 > maxD) continue;   // 팔뚝 피부는 손목에서 maxD 까지만
      for (let c3 = 0; c3 < 3; c3++) {
      const vi = idx[t + c3];
      if (!remap.has(vi)) {
        remap.set(vi, pos.length / 3);
        const p = T(skin.getVertexPosition(vi, V()));
        pos.push(p.x, p.y, p.z); uvs.push(uv.getX(vi), uv.getY(vi)); cols.push(gcol[vi * 3], gcol[vi * 3 + 1], gcol[vi * 3 + 2]);
        const w = [];
        for (let c = 0; c < 4; c++) { const ww = sw.getComponent(vi, c); if (ww > 1e-4) w.push([map.get(bones[si.getComponent(vi, c)]) || s + 'Hand', ww]); }
        ws.push(w);
      }
      tri.push(remap.get(vi));
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(tri); geo.computeVertexNormals();
    return { geo, w: ws };
    };
    out[s] = { glove: part(0) };
    // 소총을 쥔 자세: 1인칭에서 총 표면에 맞춘 손 (gripPoses.js 'rifle.r' / 'rifle.l') 을 병사 손뼈 회전으로 옮김
    //   p = 소총 기준 손목 위치, q = 소총 기준 손 회전, f = 손가락 뼈 회전 (검지 → 새끼, 엄지, 부모 기준)
    const Ri = new THREE.Quaternion().setFromRotationMatrix(R).invert(), wq = (o) => o.getWorldQuaternion(new THREE.Quaternion());
    const pj = [...ud.fingers.flatMap(f => f.joints), ...ud.thumb.joints], q0 = pj.map(wq);
    const bones2 = [...FN, 'Thumb'].flatMap(f => [1, 2, 3].map(n => nodes[s + 'Hand' + f + n])), C = V(0, -0.02, -0.045);
    const grab = (G) => {
      const qh = new THREE.Quaternion().fromArray(G.q).normalize(); arm.setPose(G); arm.group.updateMatrixWorld(true);
      const gh = qh.clone().multiply(Ri).multiply(wq(nodes[s + 'Hand'])), gj = pj.map((o, i) => qh.clone().multiply(wq(o)).multiply(q0[i].clone().invert()).multiply(Ri).multiply(wq(bones2[i])));
      return { p: C.clone().add(wrist.clone().sub(C).multiplyScalar(k)).applyQuaternion(qh).add(V(...G.p)), q: gh, f: gj.map((g, i) => (i % 3 ? gj[i - 1] : gh).clone().invert().multiply(g)) };
    };
    const lr = -ts > 0 ? '.r' : '.l';
    (out.grip ??= {})[s] = grab(GRIPS['rifle' + lr]); (out.pgrip ??= {})[s] = grab(GRIPS['mpistol' + lr]);
    if (s === 'Left') {   // 진압 방패의 세로 손잡이 (방패 기준)
      arm.elbow.set(-0.2, -0.27, 0.33); arm.grasp(V(0.095, -0.155, 0.088), V(0, 1, 0), V(-0.25, 0, -1), 0.0155, { thumb: [18, 34, 22] });
      const G = { ...arm.pose, p: arm.hand.position.toArray(), q: arm.hand.quaternion.toArray() }; arm.hand.position.set(0, 0, 0); arm.hand.quaternion.identity(); out.pgrip.Shield = grab(G);
    }
  }
  root.updateMatrixWorld(true);
  return out;
}

// ───── 병사 다양화 ─────
// 체형: 모두 훈련받은 병사 기준 (마른 체형·과체중 없음). w=가슴·어깨 너비, d=가슴 두께, waist=허리, arm/leg=팔다리 굵기, sh=어깨 관절 바깥으로(m), neck=목 굵기
export const BUILDS = {
  athletic: { w: 1, d: 1, waist: 1, arm: 1, leg: 1, sh: 0, neck: 1 },          // 보통 (균형 잡힌 근육형)
  lean: { w: 0.92, d: 0.91, waist: 0.92, arm: 0.89, leg: 0.91, sh: -0.01, neck: 0.94 },   // 키 크고 호리호리한 달리기형
  broad: { w: 1.12, d: 1.1, waist: 1.03, arm: 1.17, leg: 1.08, sh: 0.02, neck: 1.13 },   // 어깨 넓고 팔 굵은 근력형
  stocky: { w: 1.08, d: 1.15, waist: 1.13, arm: 1.1, leg: 1.13, sh: 0.01, neck: 1.15 },   // 작고 다부진 체형 (두꺼운 몸통·허벅지)
  heavy: { w: 1.07, d: 1.2, waist: 1.3, arm: 1.06, leg: 1.1, sh: 0, neck: 1.12 },   // 배 나온 중년 (민간인)
};
// 인종별 피부·머리색 (sRGB). 같은 인종 안에서도 병사마다 조금씩 다름
const TONES = {
  white: { skin: [0xd2a68b, 0xc69a7f, 0xd9b097, 0xc0917a, 0xcca186], hair: [0x5a4430, 0x3a2a1e, 0x7a5c3c, 0x2b211a, 0x84462a] },
  black: { skin: [0x5e3c2a, 0x4a2f22, 0x6c4531], hair: [0x141110] },
  latino: { skin: [0xb0805f, 0xa37252], hair: [0x1d1612, 0x2a1f17] },
  asian: { skin: [0xd0a985, 0xc49c78], hair: [0x121010] },
  mideast: { skin: [0xa67858, 0x996b4b], hair: [0x1a1411, 0x241a14] },
};
// 병사 10명의 외모 (백인이 가장 많음). face: mask(복면)·half(넥 게이터를 코까지 올림 — 이마·눈가 피부만 보임)
//   ·open(맨얼굴)·beard(수염)·gaiter(넥 게이터 내림), sleeve: rolled(걷음)·down(내림). 지금은 모두 얼굴을 가림 (mask/half)
export const LOOKS = [
  { build: 'athletic', eth: 'white', face: 'mask', pack: 1, sleeve: 'rolled', h: 1.0 },
  { build: 'broad', eth: 'white', face: 'half', pack: 1, sleeve: 'down', h: 1.015 },
  { build: 'lean', eth: 'black', face: 'half', pack: 0, sleeve: 'rolled', h: 1.045 },
  { build: 'stocky', eth: 'white', face: 'half', pack: 1, sleeve: 'down', h: 0.955 },
  { build: 'athletic', eth: 'latino', face: 'mask', pack: 0, sleeve: 'down', h: 0.975 },
  { build: 'broad', eth: 'black', face: 'mask', pack: 1, sleeve: 'rolled', h: 1.02 },
  { build: 'lean', eth: 'white', face: 'half', pack: 1, sleeve: 'rolled', h: 1.03 },
  { build: 'athletic', eth: 'asian', face: 'half', pack: 0, sleeve: 'down', h: 0.97 },
  { build: 'stocky', eth: 'white', face: 'mask', pack: 1, sleeve: 'rolled', h: 0.96 },
  { build: 'athletic', eth: 'mideast', face: 'half', pack: 0, sleeve: 'down', h: 1.0 },
];
const rifleCache = {};   // 소총은 모든 체형이 같이 씀
const PART = { mask: 1, open: 2, beard: 3, gaiter: 4, pack: 5, rolled: 6, down: 7, half: 8, mouth: 9 };
// 부위 끄기(정점을 한 점으로 모음) + 피부/머리색 바꾸기 셰이더. 재질은 병사마다 복제하지만 셰이더 프로그램은 하나
const VAR_VS_HEAD = `attribute float aPart; attribute float aTone; uniform vec4 uPartA, uPartB; uniform float uMouth; uniform vec3 uSkin, uHair, uShirt, uPants; varying float vTone;
float partVis() { if (aPart < 0.5) return 1.0;
  return dot(uPartA, step(abs(vec4(aPart) - vec4(1.0, 2.0, 3.0, 4.0)), vec4(0.5))) + dot(uPartB, step(abs(vec4(aPart) - vec4(5.0, 6.0, 7.0, 8.0)), vec4(0.5))) + uMouth * step(abs(aPart - 9.0), 0.5); }`;
function hookVariant(m, U, depth = false) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VAR_VS_HEAD)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= partVis();');
    if (depth) return;
    sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vTone = aTone;
      if (aTone > 0.5) vColor.rgb = aTone < 1.5 ? uSkin : aTone < 2.5 ? uHair : aTone < 3.5 ? uSkin * vec3(0.74, 0.56, 0.54) : aTone < 4.5 ? uShirt : uPants;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTone;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (vTone > 0.5) roughnessFactor = vTone < 1.5 ? 0.55 : vTone < 2.5 ? 0.85 : vTone < 3.5 ? 0.45 : 0.92;`)
      .replace('#include <normal_fragment_maps>', `vec3 varGeoN = normal;
        #include <normal_fragment_maps>
        if (vTone > 0.5 && vTone < 1.5) normal = varGeoN;`);
  };
  m.customProgramCacheKey = () => 'soldierVar' + (depth ? 'D' : '');
  return m;
}
// 병사 한 명의 겉모습 입히기: 스킨 메시 재질을 복제해서 부위·피부색 값을 줌
export function dressSoldier(model, look, idx = 0) {
  const T = TONES[look.eth] || TONES.white, pick = (a, k) => a[(idx * 7 + k) % a.length];
  const f = look.face;
  const U = look.civ ? {   // 민간인: 1 숱 많은 머리 · 2 맨얼굴 · 3 수염 · 4 짧은 머리 / 5 안경 · 6 반팔 · 7 긴팔 · 8 깃 셔츠
    uPartA: { value: new THREE.Vector4(look.hair === 'full' ? 1 : 0, 1, look.beard ? 1 : 0, look.hair === 'full' ? 0 : 1) },
    uPartB: { value: new THREE.Vector4(look.glasses ? 1 : 0, look.sleeve === 'short' ? 1 : 0, look.sleeve === 'short' ? 0 : 1, look.collar ? 1 : 0) },
    uMouth: { value: 1 },
  } : {
    uPartA: { value: new THREE.Vector4(f === 'mask' ? 1 : 0, f === 'mask' ? 0 : 1, f === 'beard' ? 1 : 0, f === 'gaiter' || f === 'half' ? 1 : 0) },
    uPartB: { value: new THREE.Vector4(look.pack ? 1 : 0, look.sleeve === 'down' ? 0 : 1, look.sleeve === 'down' ? 1 : 0, f === 'half' ? 1 : 0) },
    uMouth: { value: f === 'open' || f === 'beard' ? 1 : 0 },   // 턱끝·코·입술: 게이터를 올리면 숨김
  };
  Object.assign(U, {
    uSkin: { value: new THREE.Color(pick(T.skin, 0)) }, uHair: { value: new THREE.Color(pick(T.hair, 3)) },
    uShirt: { value: new THREE.Color(look.shirt ?? 0x777777) }, uPants: { value: new THREE.Color(look.pants ?? 0x333333) },   // 민간인 옷 (tone 4 · 5)
  });
  model.traverse(o => {
    if (!o.isSkinnedMesh || !o.geometry.attributes.aPart) return;
    o.material = hookVariant(o.material.clone(), U);
    o.customDepthMaterial = hookVariant(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), U, true);
  });
  const vis = (pi) => pi < 0.5 ? 1 : pi > 8.5 ? U.uMouth.value : pi < 4.5 ? U.uPartA.value.getComponent(Math.round(pi) - 1) : U.uPartB.value.getComponent(Math.round(pi) - 5);
  return { U, visible: (g, v) => vis(g.attributes.aPart.getX(v)) > 0.5 };
}

// 적군 병사 전부: 체형별 템플릿 + 병사별 외모 목록
// uniform: 사진으로 만든 장비(구운 아틀라스·일반 재질·저면수 단계)를 입힘 (assets/gear/worn) — 예전 절차 군복은 숨김
export async function loadSoldierSet(kit, pbr, { uniform = false, atlasSize = 2048, lodDist = [12, 30], gore = true, builds = null } = {}) {
  const byBuild = {}, looks = builds ? LOOKS.filter(l => builds.includes(l.build)) : LOOKS;   // builds: 이 체형들만 (급습 — 나머지는 사복 용의자)
  const wearing = [];
  for (const b of new Set(looks.map(l => l.build))) {
    const tpl = byBuild[b] = await loadSoldierTemplate(kit, pbr, { build: b });
    // 장비 내려받기·조립은 다음 체형 템플릿을 만드는 동안 함께 진행
    if (uniform) wearing.push(loadWorn(tpl, b, { lit: true, atlasSize }).then(worn => {
      tpl.layerCtx.root.add(worn); tpl.scene.getObjectByName('soldierBody').visible = false; tpl.uniform = true; tpl.lodDist = lodDist;
    }));
  }
  await Promise.all(wearing);
  // 피격 파손용 해부 층(근육·뼈·장기)은 게임이 시작된 뒤 뒤에서 불러옴 (다 오기 전 피격은 예전처럼)
  const goreReady = uniform && gore ? (async () => { for (const [b, tpl] of Object.entries(byBuild)) await loadGoreKit(tpl, b).catch(e => console.warn('gore kit', b, e)); })() : null;
  return { byBuild, looks, rifle: byBuild.athletic.rifle, goreReady };
}

// legacy: 비교 시트용 이전 모양 (헬멧·이어컵·부츠·위장 무늬 크기)
// rifle: false = 소총 안 만듦 (해부도 뷰어처럼 총이 필요 없을 때 1인칭 총 모델 만들기 ~0.7초 생략)
export async function loadSoldierTemplate(kit, pbr, { variant = 'enemy', legacy = false, build = 'athletic', rifle: wantRifle = true } = {}) {
  const PL = variant === 'player', CIV = variant === 'civ', HD = !legacy, CR = HD ? 4.4 : 3.2;
  const VAR = HD && !PL, K = VAR ? BUILDS[build] : BUILDS.athletic;   // VAR: 병사마다 얼굴·장비·피부색을 바꿀 수 있는 모델
  const gltf = await new GLTFLoader().loadAsync(URL_GLB);
  const root = gltf.scene;
  let skel = null; const old = [];
  root.traverse(o => { if (o.isSkinnedMesh) { old.push(o); skel ??= o.skeleton; } });
  for (const o of old) o.parent.remove(o);
  skel.pose(); root.updateMatrixWorld(true);
  if (HD) { // 뼈 위치 트랙은 엉덩이만 실제로 움직임 → 나머지는 버리고 체형에 맞춰 어깨 관절을 옮김
    for (const a of gltf.animations) a.tracks = a.tracks.filter(t => !/\.scale$/.test(t.name) && (!/\.position$/.test(t.name) || /Hips\.position$/.test(t.name)));
    if (K.sh) root.traverse(o => { if (/mixamorig(Left|Right)Arm$/.test(o.name)) {
      const w = o.getWorldPosition(V()); w.x += Math.sign(w.x) * K.sh;
      o.parent.updateMatrixWorld(true); o.position.copy(o.parent.worldToLocal(w)); o.updateMatrixWorld(true); } });
    root.updateMatrixWorld(true);
  }
  // 해부학 비율로 관절 옮기기 (HD): 회전 트랙만 쓰므로 뼈 길이를 바꿔도 애니메이션은 그대로
  //  - 목: 머리 회전점을 목뼈 1번(고리뼈) 높이로 (원래는 목 뿌리에서 3cm 위 → 고개가 목 밑동에서 꺾였음). 머리 모양 위치는 그대로
  //  - 팔: 위팔 28cm · 아래팔 23.5cm (원래 23 · 24 → 위팔이 더 짧았음)
  //  - 다리: 넙다리 : 정강이 ≈ 54 : 46 (원래 정강이가 더 길었음). 엉덩이·발목 높이는 그대로
  const NN = {}; root.traverse(o => { if (o.name.startsWith('mixamorig')) NN[o.name.replace('mixamorig', '')] = o; });
  const wpos = (n) => NN[n].getWorldPosition(V());
  const head0 = wpos('Head');
  if (HD) {
    const setW = (o, w) => { o.parent.updateMatrixWorld(true); o.position.copy(o.parent.worldToLocal(w.clone())); o.updateMatrixWorld(true); };
    const top = wpos('HeadTop_End'), nk = wpos('Neck');
    setW(NN.Head, V(nk.x, nk.y + 0.094 + NECK_X, nk.z - 0.008)); setW(NN.HeadTop_End, top.clone().add(V(0, NECK_X, 0)));
    for (const s of ['Left', 'Right']) {
      const a = wpos(s + 'Arm'), f = wpos(s + 'ForeArm'), h = wpos(s + 'Hand');
      const nf = a.clone().addScaledVector(f.clone().sub(a).normalize(), 0.28), nh = nf.clone().addScaledVector(h.clone().sub(f).normalize(), 0.235);
      setW(NN[s + 'ForeArm'], nf); setW(NN[s + 'Hand'], nh);
      const u = wpos(s + 'UpLeg'), k = wpos(s + 'Leg'), ft = wpos(s + 'Foot');
      setW(NN[s + 'Leg'], V(k.x, ft.y + (u.y - ft.y) * 0.46, k.z)); setW(NN[s + 'Foot'], ft);
    }
    root.updateMatrixWorld(true);
  }
  // 새 손: 손가락 관절 위치를 옮기므로 애니메이션의 손가락 위치 트랙은 버림 (회전만 씀)
  const hands = HD ? fitHands(root, kit.lib) : null;
  if (HD) for (const a of gltf.animations) a.tracks = a.tracks.filter(t => !/Hand(Index|Middle|Ring|Pinky|Thumb)\d\.position$/.test(t.name));
  const bi = {}, P = {};
  root.updateMatrixWorld(true);
  root.traverse(o => { if (o.name.startsWith('mixamorig')) P[o.name.replace('mixamorig', '')] = o.getWorldPosition(V()); });
  // 해부학 뼈 200개 (HD): 몸은 이 뼈들에 입힘, Mixamo 뼈는 조종용
  const zc0 = (y) => lerp(P.Hips.z, P.Neck.z, smooth(P.Hips.y, P.Neck.y, y)) - 0.012;
  const hc0 = V(0, head0.y + 0.098 + (HD ? NECK_X : 0), head0.z - 0.012);
  const anat = HD ? buildAnatomy(root, NN, P, { K, hc: hc0, zc: zc0, neckX: NECK_X }) : null;
  const skeleton = new THREE.Skeleton(anat ? [...skel.bones, ...anat.bones] : skel.bones); // 지금(T포즈) 기준으로 역행렬 계산
  skeleton.bones.forEach((b, i) => { bi[b.name.replace('mixamorig', '')] = i; });
  const nodes = {}; root.traverse(o => { if (o.name.startsWith('mixamorig') || o.name.startsWith('anat_')) nodes[o.name.replace('mixamorig', '')] = o; });
  const B = (n) => { let o = nodes[n]; while (o && bi[o.name.replace('mixamorig', '')] === undefined) o = o.parent; return o ? bi[o.name.replace('mixamorig', '')] : 0; };

  // ───── 재질 ─────
  const L = kit.lib;
  const mat = {
    camo: PL ? L.get('multicam', { repeat: [CR, CR], base: 'dark' }) : L.get('multicam', { repeat: [CR, CR], tint: 0xc2b69e }),
    gear: PL ? pbr.detail('denim_fabric', 0x1f1f1e, { repeat: [7, 7], normal: 1.3, rough: 1 }) : L.get('multicam', { repeat: [CR * 1.25, CR * 1.25], tint: 0xc0b49a }),
    helmet: PL ? L.get('multicam', { repeat: [CR * 0.7, CR * 0.7], base: 'dark', tint: 0x8a8a8a }) : L.get('multicam', { repeat: [CR * 0.7, CR * 0.7], tint: 0xb0a68e }),
    nylon: pbr.detail('denim_fabric', PL ? 0x171717 : 0x5d4e37, { repeat: [7, 7], normal: 1.2, rough: 1 }),
    red: L.flat(0x8a1c18, 0.8, 0),
    mask: pbr.detail('denim_fabric', HD && !PL ? 0x3a3931 : 0x2a2b2c, { repeat: [9, 9], normal: 0.8, rough: 1 }),
    skin: new THREE.MeshStandardMaterial({ color: HD ? 0xb48a70 : 0x9a6e52, roughness: 0.6 }),
    hair: L.flat(0x2b211a, 0.85, 0), lip: L.flat(0x8a5a4c, 0.5, 0),
    gaiter: pbr.detail('denim_fabric', 0x6a6350, { repeat: [9, 9], normal: 0.8, rough: 1 }),
    leather: pbr.detail('brown_leather', PL ? 0x1c1b1a : 0x3a2e22, { repeat: [5, 5], normal: 1.4 }),
    boot: pbr.detail('brown_leather', PL ? 0x23211f : CIV ? 0x2a211b : 0x4a3a2a, { repeat: [4, 4], normal: 1.8 }),
    sole: L.flat(0x2b2724, 0.92, 0),
    black: L.flat(0x1b1c1d, 0.5, 0.25),
    lens: L.flat(0x060708, 0.04, 0.9),
    olive: PL ? L.flat(0x2e2e2a, 0.6, 0.1) : L.flat(0x55553f, 0.62, 0.1),
    pad: PL ? L.flat(0x1d1d1d, 0.55, 0.05) : L.flat(0x7e6c4f, 0.6, 0.05),
  };
  // 그리기 호출을 줄이려고 재질을 둘로 합침 (아이패드 성능):
  //  위장 무늬 = 같은 위장 텍스처를 쓰는 부위 (반복 크기는 UV로, 색조는 정점 색으로)
  //  단색 = 나머지 전부 (정점 색 + 공통 천 질감)
  const camoRep = mat.camo.map.repeat.x, camoImg = mat.camo.map.image;
  const camoMat = mat.camo.clone(); camoMat.vertexColors = true; camoMat.color.set(0xffffff);
  const flatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05, normalMap: mat.nylon.normalMap, normalScale: new THREE.Vector2(0.9, 0.9) });
  const batches = new Map([['camo', new Batch(camoMat)], ['flat', new Batch(flatMat)]]);
  if (anat) {
    // Mixamo 뼈에 준 가중치 → 해부학 뼈 (아래팔은 자뼈→노뼈로 팔꿈치에서 손목까지 점점 옮겨 감)
    const names = skeleton.bones.map(b => b.name.replace('mixamorig', ''));
    const remap = (w, v) => {
      const out = new Map(), put = (n, x) => { const k = bi[n]; out.set(k, (out.get(k) || 0) + x); };
      for (const [b, x] of w) {
        const n = names[b], fa = anat.forearm[n];
        if (n.startsWith('anat_')) put(n, x);
        else if (fa) { const d = fa.h.clone().sub(fa.f), t = smooth(0.05, 0.95, v.clone().sub(fa.f).dot(d) / d.lengthSq()); put(fa.ulna, x * (1 - t)); put(fa.radius, x * t); }
        else if (anat.rep[n]) put(anat.rep[n], x);
        else out.set(b, (out.get(b) || 0) + x);
      }
      return [...out];
    };
    for (const b of batches.values()) b.remap = remap;
  }
  // part: 병사마다 켜고 끄는 부위 (VAR 모델만), tone: 피부/머리색 정점 (기본은 재질로 정함)
  const civMat = CIV ? { eye: L.flat(0xd6cec2, 0.25, 0), iris: L.flat(0x3b2a1d, 0.2, 0), pupil: L.flat(0x060505, 0.1, 0), frame: L.flat(0x1a1714, 0.35, 0.4),
    lens: L.flat(0x9aa4a8, 0.05, 0.6), button: L.flat(0xe6e1d6, 0.35, 0), buckle: L.flat(0xb0aea6, 0.3, 0.85), belt: L.flat(0x1d1814, 0.6, 0.05) } : null;
  const CIV_SKIP = CIV ? new Set([mat.helmet, mat.gear, mat.pad, mat.lens, mat.olive, mat.black, mat.nylon, mat.red, mat.mask, mat.gaiter]) : null;
  const add = (m, geo, wf, part = 0, tone = null) => {
    if (!VAR) part = 0;
    if (CIV) {   // 민간인: 장비 · 헬멧 · 선글라스 · 무릎 보호대 빼고, 전투복은 무늬 없는 옷 (허리 위 = 상의, 아래 = 바지)
      if (CIV_SKIP.has(m)) return;
      if (m === mat.camo) { batches.get('flat').add(geo, wf, _white, 1, part, (v) => v.y < 1.0 ? 5 : 4); return; }
    }
    const tn = tone ?? (VAR ? (m === mat.skin ? 1 : m === mat.hair ? 2 : m === mat.lip ? 3 : 0) : 0);
    if (m.map && m.map.image === camoImg) batches.get('camo').add(geo, wf, m.color, m.map.repeat.x / camoRep, part, tn);
    else batches.get('flat').add(geo, wf, avgColor(m), 1, part, tn);
  };
  const rigid = (name) => () => [[B(name), 1]];

  // ───── 몸통 가중치: 높이에 따라 엉덩이~목 뼈 사이 보간, 어깨 끝은 어깨뼈 ─────
  const spineN = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck'];
  const torsoW = anat ? (p) => anat.spineW(p.y).map(([n, w]) => [B(n), w]) : (p) => {
    const ys = spineN.map(n => P[n].y);
    let w = [];
    if (p.y <= ys[0]) w = [[B('Hips'), 1]];
    else if (p.y >= ys[4]) w = [[B('Neck'), 1]];
    else for (let i = 0; i < 4; i++) if (p.y >= ys[i] && p.y < ys[i + 1]) { const t = (p.y - ys[i]) / (ys[i + 1] - ys[i]); w = [[B(spineN[i]), 1 - t], [B(spineN[i + 1]), t]]; }
    const s = 0;
    if (s > 0) { w = w.map(([b, x]) => [b, x * (1 - s)]); w.push([B(p.x > 0 ? 'RightShoulder' : 'LeftShoulder'), s]); }
    return w;
  };
  const torsoW0 = (p) => torsoW({ x: 0, y: p.y });
  // 팔다리: 관절 주변에서 부모/자식 뼈와 섞음
  const limbW = (A, Bp, parent, self, child, b0, b1) => {
    const d = Bp.clone().sub(A), len = d.length(); d.normalize();
    return (p) => {
      const t = p.clone().sub(A).dot(d) / len;
      const wp = parent ? 1 - smooth(-b0 / len, b0 / len, t) : 0;
      const wc = child ? smooth(1 - b1 / len, 1 + b1 / len, t) : 0;
      const w = [[B(self), Math.max(0, 1 - wp - wc)]];
      if (parent) w.push([B(parent), wp]); if (child) w.push([B(child), wc]);
      return w;
    };
  };

  // ───── 몸통 (전투복 상의 + 바지 허리) ─────
  const zc = (y) => lerp(P.Hips.z, P.Neck.z, smooth(P.Hips.y, P.Neck.y, y)) - 0.012;
  // 체형 배율: 허리(배) → 가슴·어깨 → 목 순으로 보간
  const kw = (y) => lerp(lerp(K.waist, K.w, smooth(1.02, 1.3, y)), K.neck, smooth(1.49, 1.545, y));
  const kd = (y) => lerp(lerp(K.waist, K.d, smooth(1.02, 1.3, y)), K.neck, smooth(1.49, 1.545, y));
  const sc = (prof, k) => prof.map(([t, ...r]) => [t, ...r.map(x => x * k)]);
  const T = [ // y, 반폭, 앞, 뒤, 각진 정도
    [0.87, 0.14, 0.095, 0.105, 2.2], [0.94, 0.172, 0.112, 0.125, 2.6], [1.04, 0.172, 0.108, 0.12, 2.6], [1.14, 0.158, 0.104, 0.11, 2.5],
    [1.26, 0.168, 0.114, 0.114, 2.5], [1.37, 0.184, 0.124, 0.118, 2.6], [1.45, 0.182, 0.108, 0.106, 2.6], [1.505, 0.155, 0.086, 0.09, 2.4], [1.545, 0.068, 0.062, 0.062, 2],
  ];
  const torso = loft(T.map(([y, hw, f, b, n]) => ({ c: V(0, y, zc(y)), e1: V(1, 0, 0), e2: V(0, 0, -1), rx: hw * kw(y), ryP: f * kd(y), ryN: b * kd(y), n })), 28, { capStart: true });
  add(mat.camo, torso, torsoW);
  if (CIV) {   // 민간인 옷: 둥근 목둘레 · (깃 셔츠) 깃 · 단추 여밈 · 가슴 주머니 / 가죽 벨트 + 버클
    const ti = (y, k) => { for (let i = 0; i < T.length - 1; i++) if (y >= T[i][0] && y <= T[i + 1][0]) { const t = (y - T[i][0]) / (T[i + 1][0] - T[i][0]); return lerp(T[i][k], T[i + 1][k], t); } return T[y < T[0][0] ? 0 : T.length - 1][k]; };
    const fz = (y, x = 0) => zc(y) - ti(y, 2) * kd(y) * Math.sqrt(Math.max(0, 1 - (x / (ti(y, 1) * kw(y))) ** 2)) - 0.002;   // 몸통 앞면 z
    add(mat.camo, loft([[1.498, 0.083, 0.078, 0.08], [1.522, 0.073, 0.068, 0.074]].map(([y, rx, f, b]) => ({ c: V(0, y, zc(y)), e1: V(1, 0, 0), e2: V(0, 0, -1), rx: rx * K.neck, ryP: f * K.neck, ryN: b * K.neck, n: 2 })), 22), torsoW);
    const CL = PART.half;
    add(mat.camo, loft([[1.5, 0.08, 0.074, 0.08], [1.565, 0.072, 0.064, 0.074]].map(([y, rx, f, b]) => ({ c: V(0, y, zc(y) + 0.004), e1: V(1, 0, 0), e2: V(0, 0, -1), rx: rx * K.neck, ryP: f * K.neck, ryN: b * K.neck, n: 2 })), 22), torsoW, CL);
    for (const sx of [-1, 1]) {   // 깃 끝 (앞으로 접혀 내려온 삼각)
      const g = roundBox(0.055, 0.045, 0.006, 0.003); g.rotateZ(sx * 0.75); g.rotateX(-0.35); g.translate(sx * 0.03 * K.neck, 1.515, zc(1.515) - 0.07 * K.neck);
      add(mat.camo, g, torsoW, CL);
    }
    for (let y = 1.0; y < 1.47; y += 0.02) { const g = roundBox(0.024, 0.021, 0.004, 0.0015); g.translate(0, y, fz(y)); add(mat.camo, g, torsoW, CL); }   // 단추 여밈 띠
    for (const y of [1.44, 1.34, 1.23, 1.12, 1.02]) { const g = new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 10); g.rotateX(Math.PI / 2); g.translate(0, y, fz(y) - 0.004); add(civMat.button, g, torsoW, CL); }
    { const x = 0.085 * K.w, y = 1.36, g = roundBox(0.095, 0.11, 0.004, 0.003); g.translate(x, y, fz(y, x) - 0.001); add(mat.camo, g, torsoW, CL); }
    add(civMat.belt, loft([0.985, 1.02].map(y => ({ c: V(0, y, zc(y)), e1: V(1, 0, 0), e2: V(0, 0, -1), rx: 0.175 * kw(y) + 0.004, ryP: 0.111 * kd(y) + 0.004, ryN: 0.124 * kd(y) + 0.004, n: 2.6 })), 28), torsoW);
    add(civMat.buckle, place(roundBox(0.048, 0.03, 0.008, 0.003), 0, 1.0025, zc(1.0) - 0.111 * kd(1.0) - 0.008), torsoW);
  }
  // 깃 (스탠드 칼라)
  if (!CIV) add(mat.camo, loft([0, 1].map(k => ({ c: V(0, 1.515 + k * 0.06, zc(1.53) + 0.005), e1: V(1, 0, 0), e2: V(0, 0, -1), rx: (0.078 - k * 0.006) * K.neck, ryP: (0.07 - k * 0.004) * K.neck, ryN: 0.074 * K.neck, n: 2 })), 20), torsoW);

  // ───── 팔 ─────
  for (const s of ['Left', 'Right']) {
    const sh = P[s + 'Shoulder'], a = P[s + 'Arm'], f = P[s + 'ForeArm'], h = P[s + 'Hand'];
    const dirA = f.clone().sub(a).normalize();
    // 위팔 + 어깨(삼각근): 관절 위 둥근 덩어리를 어깨뼈/위팔뼈 반반으로 묶음
    const ka = K.arm, kf = lerp(1, K.arm, 0.7);
    const uaW = limbW(a, f, s + 'Shoulder', s + 'Arm', s + 'ForeArm', 0.03, 0.035);
    if (CIV) {   // 민간인 위팔: 소매 윗부분(항상) + 반팔이면 맨살·소매 단 / 긴팔이면 소매
      add(mat.camo, limb(a, f, sc([[0, 0.064, 0.066], [0.2, 0.066, 0.064], [0.45, 0.06, 0.058]], ka), V(0, 0, -1), 18), uaW);
      add(mat.skin, limb(a, f, sc([[0.4, 0.054, 0.052], [0.6, 0.051, 0.049], [0.85, 0.046, 0.044], [1.02, 0.043, 0.042]], ka), V(0, 0, -1), 16), uaW, PART.rolled);
      add(mat.camo, limb(a, f, sc([[0.4, 0.06, 0.058], [0.6, 0.057, 0.055], [0.85, 0.051, 0.049], [1.02, 0.048, 0.047]], ka), V(0, 0, -1), 18), uaW, PART.down);
      const hem = new THREE.TorusGeometry(0.0595 * ka, 0.0055, 6, 20); hem.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dirA));
      hem.translate(...a.clone().lerp(f, 0.445).toArray()); add(mat.camo, hem, uaW, PART.rolled);
    } else add(mat.camo, limb(a, f, sc([[0, 0.062, 0.064], [0.2, 0.064, 0.062], [0.55, 0.056, 0.054], [0.85, 0.05, 0.048], [1.02, 0.047, 0.046]], ka), V(0, 0, -1), 18), uaW);
    if (HD) { // 어깨: 몸통 안쪽(가슴·등 근육)에서 위팔까지 한 관으로 이어서, 팔을 들어도 몸과 떨어지지 않게 (가중치: 가슴 → 어깨 → 위팔)
      const sx = Math.sign(a.x), I = V(a.x - sx * 0.1, a.y - 0.005, a.z), E = a.clone().addScaledVector(dirA, 0.11);
      const yoke = limb(I, E, sc([[0, 0.08, 0.098, 0.09], [0.3, 0.075, 0.09, 0.085], [0.5, 0.068, 0.072, 0.07], [0.72, 0.064, 0.064], [1, 0.061, 0.063]], ka), V(0, 0, -1), 20);
      add(mat.camo, yoke, (p) => {
        const u = p.clone().sub(a).dot(dirA), ws = 1 - smooth(-0.075, -0.02, u), wa = smooth(-0.015, 0.07, u);
        return [[B('Spine2'), ws], [B(s + 'Shoulder'), Math.max(0, 1 - ws - wa)], [B(s + 'Arm'), wa]];
      });
    } else {
    const delt = new THREE.SphereGeometry(1, 18, 12); delt.scale(0.063, 0.062, 0.066); delt.translate(a.x - Math.sign(a.x) * 0.012, a.y + 0.004, a.z);
    add(mat.camo, delt, (p) => { const t = smooth(-0.05, 0.05, (p.x - a.x) * Math.sign(a.x)); return [[B(s + 'Shoulder'), 0.5 * (1 - t)], [B(s + 'Arm'), 0.5 + 0.5 * t]]; });
    }
    if (PL) { // 어깨 패치: 검은 바탕 + 빨간 사선
      const pc = a.clone().addScaledVector(dirA, 0.07).add(V(0, 0.066, 0));
      add(mat.nylon, place(roundBox(0.075, 0.006, 0.065, 0.002), pc.x, pc.y, pc.z), rigid(s + 'Arm'));
      for (const dz of [-0.012, 0.012]) add(mat.red, place(roundBox(0.07, 0.004, 0.009, 0.001), pc.x, pc.y + 0.003, pc.z + dz, 0, 0.5), rigid(s + 'Arm'));
    }
    // 아래팔: 걷어 올린 소매 → 맨살 → 장갑 손목
    add(mat.camo, limb(f, h, sc([[-0.03, 0.049, 0.047], [0.2, 0.048, 0.045], [0.42, 0.046, 0.042]], kf), V(0, 0, -1), 18), limbW(f, h, s + 'Arm', s + 'ForeArm', null, 0.035, 0), CIV ? PART.down : 0);
    if (CIV) add(mat.skin, limb(f, h, sc([[-0.03, 0.043, 0.041], [0.2, 0.042, 0.039], [0.45, 0.04, 0.036]], kf), V(0, 0, -1), 14), limbW(f, h, s + 'Arm', s + 'ForeArm', null, 0.035, 0), PART.rolled);
    if (!CIV) {
    const cuff = new THREE.TorusGeometry(0.046 * kf, 0.012, 8, 18); cuff.rotateY(Math.PI / 2);
    cuff.translate(...f.clone().lerp(h, 0.44).toArray());
    add(mat.camo, cuff, rigid(s + 'ForeArm'), PART.rolled);
    }
    add(mat.skin, limb(f, h, sc([[0.4, 0.04, 0.037], [0.7, 0.036, 0.031], [0.95, 0.031, 0.025]], kf), V(0, 0, -1), 14), limbW(f, h, null, s + 'ForeArm', s + 'Hand', 0, 0.03), PART.rolled);
    if (VAR) { // 소매 내림: 손목까지 덮는 소매 + 소매 끝 단
      add(mat.camo, limb(f, h, sc([[0.4, 0.0465, 0.0425], [0.7, 0.043, 0.038], [0.93, 0.0405, 0.035]], kf), V(0, 0, -1), 18), limbW(f, h, null, s + 'ForeArm', s + 'Hand', 0, 0.03), PART.down);
      const band = new THREE.TorusGeometry(0.039 * kf, 0.006, 6, 18); band.rotateY(Math.PI / 2); band.scale(1, 1, 0.88);
      band.translate(...f.clone().lerp(h, 0.9).toArray());
      add(mat.camo, band, (p) => [[B(s + 'ForeArm'), 0.6], [B(s + 'Hand'), 0.4]], PART.down);
    }
    // 장갑: 1인칭 손 모델과 같은 장갑 (HD) / 이전: 손목 커프 + 손바닥 + 손가락 + 너클 보호대
    if (HD) {
      const H = hands[s], put = (P_, c) => batches.get('flat').add(P_.geo, (p, i) => P_.w[i].map(([n, w]) => [B(n), w]), c);
      if (CIV) H.glove.geo.deleteAttribute('color');
      if (CIV) batches.get('flat').add(H.glove.geo, (p, i) => H.glove.w[i].map(([n, w]) => [B(n), w]), _white, 1, 0, 1);   // 민간인: 맨손 (피부색)
      else put(H.glove, new THREE.Color(0.78, 0.78, 0.74));
      continue;
    }
    add(mat.leather, limb(h, h.clone().addScaledVector(dirA, 0.05), [[-0.25, 0.035, 0.03], [1, 0.036, 0.024]], V(0, 0, -1), 14, { capStart: true }), rigid(s + 'Hand'));
    const mid = P[s + 'HandMiddle1'], palmLen = mid.distanceTo(h);
    const palm = roundBox(palmLen * 0.95, 0.032, 0.088, 0.012);
    palm.translate(...h.clone().lerp(mid, 0.55).toArray()); palm.translate(0, -0.002, 0.004 * (s === 'Left' ? 1 : 1));
    add(mat.leather, palm, rigid(s + 'Hand'));
    for (const fn of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
      const r = fn === 'Thumb' ? 0.0115 : fn === 'Pinky' ? 0.0088 : 0.0102;
      for (let k = 1; k <= 3; k++) {
        const p0 = P[s + 'Hand' + fn + k], p1 = P[s + 'Hand' + fn + (k + 1)];
        add(mat.leather, capsule(p0, p1, r * (1 - k * 0.06)), rigid(s + 'Hand' + fn + k));
      }
      if (fn !== 'Thumb') { const kn = roundBox(0.022, 0.012, 0.02, 0.005); kn.translate(...P[s + 'Hand' + fn + '1'].toArray()); kn.translate(0, 0.012, 0); add(mat.black, kn, rigid(s + 'Hand')); }
    }
  }

  // ───── 다리 (바지 + 무릎 보호대 + 부츠) ─────
  for (const s of ['Left', 'Right']) {
    const u = P[s + 'UpLeg'], k = P[s + 'Leg'], f = P[s + 'Foot'], t = P[s + 'ToeBase'];
    const sx = Math.sign(u.x);
    const u0 = u.clone().add(V(0, 0.07, 0));
    const kl = K.leg, kc = lerp(1, K.leg, 0.6);
    add(mat.camo, limb(u0, k, sc([[0, 0.104, 0.108], [0.2, 0.103, 0.104], [0.55, 0.089, 0.09], [0.9, 0.071, 0.073], [1.05, 0.067, 0.07]], kl), V(0, 0, -1), 18),
      limbW(u0, k, 'Hips', s + 'UpLeg', s + 'Leg', 0.09, 0.05));
    // 카고 주머니
    if (!CIV) {
    const pk = roundBox(0.032, 0.17, 0.15, 0.012); pk.translate(u.x + sx * 0.088 * kl, lerp(u.y, k.y, 0.5), u.z - 0.005);
    add(mat.camo, pk, rigid(s + 'UpLeg'));
    const flap = roundBox(0.036, 0.035, 0.155, 0.008); flap.translate(u.x + sx * 0.09 * kl, lerp(u.y, k.y, 0.5) + 0.08, u.z - 0.005);
    add(mat.camo, flap, rigid(s + 'UpLeg'));
    }
    add(mat.camo, limb(k, f, sc([[-0.04, 0.068, 0.074, 0.068], [0.25, 0.064, 0.072, 0.06], [0.6, 0.056, 0.06, 0.055], [0.82, 0.053, 0.055]], kc), V(0, 0, -1), 18),
      limbW(k, f, s + 'UpLeg', s + 'Leg', null, 0.05, 0));
    // 무릎 보호대: 앞쪽 껍데기 + 고무 테두리 + 끈
    const kp = new THREE.SphereGeometry(0.07, 16, 10, Math.PI * 1.5 - 1.15, 2.3, 0.35, 2.3);
    kp.scale(kc, 1.35 * kc, 0.75 * kc); kp.translate(k.x, k.y - 0.025, k.z - 0.03);
    add(mat.pad, kp, anat ? rigid('anat_Patella_' + s[0]) : rigid(s + 'Leg'));   // 무릎 보호대는 무릎뼈를 따라 (굽히면 넙다리·정강이 사이에 남음)
    for (const dy of [0.05, -0.1]) { const st = new THREE.TorusGeometry(0.066 * kc, 0.0055, 5, 20); st.rotateX(Math.PI / 2); st.translate(k.x, k.y + dy, k.z); add(mat.black, st, rigid(s + 'Leg')); }
    // 부츠 목 (민간인: 바짓단이 구두 위까지 내려옴)
    const bt = f.clone().add(V(0, 0.15, 0));
    if (CIV) add(mat.camo, limb(k, f, sc([[0.78, 0.054, 0.056], [0.93, 0.057, 0.061], [1.0, 0.059, 0.063]], kc), V(0, 0, -1), 18), limbW(k, f, s + 'UpLeg', s + 'Leg', null, 0.05, 0));
    else add(mat.boot, limb(bt, f.clone().add(V(0, -0.03, 0)), [[0, 0.056, 0.06], [0.5, 0.054, 0.058], [1, 0.055, 0.06]], V(0, 0, -1), 16),
      (p) => { const w = smooth(f.y + 0.06, f.y + 0.15, p.y); return [[B(s + 'Leg'), w], [B(s + 'Foot'), 1 - w]]; });
    // 부츠 발 (옆모습 돌출) + 밑창
    const prof = [[0.1, 0.02], [0.108, 0.07], [0.09, 0.15], [0.02, 0.16], [-0.05, 0.11], [-0.13, 0.08], [-0.19, 0.06], [-0.212, 0.035], [-0.2, 0.02]].map(([z, y]) => [-z, y]);
    let foot;
    if (HD) { // 둥근 옆모습(모서리 깎기) + 굵은 모서리 + 앞코는 좁고 뒤꿈치는 둥글게
      let pts = prof.map(([z, y]) => [z * 0.93, y * (CIV ? 0.58 : 0.92)]);   // 민간인: 낮은 구두
      for (let it = 0; it < 2; it++) pts = pts.flatMap(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % pts.length]; return [[0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1], [0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1]]; });
      pts = pts.map(([x, y]) => [x, Math.max(0.012, y)]);
      foot = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.1 - 0.06, bevelEnabled: true, bevelSize: 0.026, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 4 });
      foot.translate(0, 0, -0.02);
      const fp = foot.attributes.position;
      for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), w = 1 - 0.24 * smooth(0.08, 0.2, x) - 0.1 * smooth(-0.04, -0.1, x); fp.setZ(i, fp.getZ(i) * w); }
      foot.computeVertexNormals();
    } else foot = extrude(prof.map(([z, y]) => [z * 0.93, y * 0.92]), 0.1, { bevel: 0.024 });
    foot.rotateY(Math.PI / 2); foot.translate(f.x, 0, f.z);
    const toeW = (p) => { const w = smooth(t.z + 0.05, t.z - 0.01, p.z); return [[B(s + 'Foot'), 1 - w], [B(s + 'ToeBase'), w]]; };
    add(mat.boot, foot, toeW);
    const sp = [[0.11, 0], [0.11, 0.03], [-0.215, 0.03], [-0.222, 0.012], [-0.2, 0]].map(([z, y]) => [-z, y]);
    const sole = extrude(sp.map(([z, y]) => [z * 0.93, y]), 0.108, { bevel: 0.006 }); sole.rotateY(Math.PI / 2); sole.translate(f.x, 0, f.z);
    add(mat.sole, sole, toeW);
    const lace = roundBox(0.05, 0.012, 0.1, 0.005); lace.rotateX(-0.45); lace.translate(f.x, 0.125, f.z - 0.06);
    add(mat.black, lace, rigid(s + 'Foot'));
    if (HD) { // 부츠 목 끈 고리 + 위쪽 패드 테두리 + 뒤꿈치 보강
      for (let i = 0; i < 4; i++) { const e = roundBox(0.044, 0.007, 0.01, 0.003); e.translate(f.x, f.y + 0.03 + i * 0.034, f.z - 0.058); add(mat.black, e, (p) => { const w = smooth(f.y + 0.06, f.y + 0.15, p.y); return [[B(s + 'Leg'), w], [B(s + 'Foot'), 1 - w]]; }); }
      const col = new THREE.TorusGeometry(0.058, 0.009, 6, 20); col.rotateX(Math.PI / 2); col.scale(1, 1, 1.06); col.translate(bt.x, bt.y - 0.005, bt.z);
      if (!CIV) add(mat.boot, col, rigid(s + 'Leg'));
      const heel = new THREE.SphereGeometry(0.06, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); heel.rotateX(-Math.PI / 2); heel.scale(0.85, 0.7, 0.5); heel.translate(f.x, 0.05, f.z + 0.085);
      add(mat.sole, heel, rigid(s + 'Foot'));
    }
  }

  // ───── 머리: 마스크, 눈가 피부, 선글라스, 헤드셋, 헬멧 ─────
  const hc = hc0;   // 머리 모양은 원래 자리 (회전점만 고리뼈로 옮김)
  const headW = rigid('Head');
  const neckW = anat ? torsoW : (p) => { const w = smooth(P.Neck.y, P.Head.y + 0.02, p.y); return [[B('Neck'), 1 - w], [B('Head'), w]]; };
  const neckG = () => limb(P.Neck.clone().add(V(0, -0.02, 0)), hc, sc([[0, 0.06, 0.062], [0.6, 0.058, 0.06]], K.neck), V(0, 0, -1), 16);
  add(mat.mask, neckG(), neckW, PART.mask);
  if (VAR) add(mat.skin, neckG(), neckW, PART.open);
  if (PL || VAR) { // 넥 게이터 (목을 두껍게 감싼 천, 주름). 플레이어: 검은색 / 적: 복면 대신 목에 내려 쓴 코요테색
    const rings = [];
    for (let i = 0; i <= 6; i++) {
      const y = 1.47 + i * 0.026, f = 1 + 0.06 * Math.sin(i * 1.9);
      rings.push({ c: V(0, y, zc(y) - 0.004), e1: V(1, 0, 0), e2: V(0, 0, -1), rx: (0.092 - i * 0.004) * f * K.neck, ryP: (0.09 - i * 0.003) * f * K.neck, ryN: 0.086 * f * K.neck, n: 2 });
    }
    add(PL ? mat.mask : mat.gaiter, loft(rings, 22), (p) => { const w = smooth(1.5, 1.6, p.y); return [[B('Spine2'), (1 - w) * 0.6], [B('Neck'), 0.4 + 0.2 * w], [B('Head'), w * 0.4]]; }, PART.gaiter);
  }
  const headG = () => { const g = new THREE.SphereGeometry(1, 24, 18); g.scale(0.082, 0.108, 0.098); g.translate(hc.x, hc.y, hc.z); return g; };
  add(mat.mask, headG(), headW, PART.mask);
  if (VAR) { // 맨얼굴: 머리(뒤통수·정수리는 짧은 머리카락), 턱, 코, 입술, 눈썹 / 수염
    const O = PART.open, ball = (r, x, y, z, sx, sy, sz, ws = 20, hs = 14) => { const g = new THREE.SphereGeometry(r, ws, hs); g.scale(sx, sy, sz); g.translate(hc.x + x, hc.y + y, hc.z + z); return g; };
    add(mat.skin, headG(), headW, O, (v) => (v.y - hc.y > 0.05 || (v.z - hc.z > 0.012 && v.y - hc.y > -0.055)) ? 2 : 1);
    add(mat.skin, ball(1, 0, -0.05, -0.015, 0.07, 0.062, 0.074), headW, O);                    // 턱
    add(mat.skin, ball(1, 0, -0.094, -0.06, 0.03, 0.024, 0.028, 14, 10), headW, PART.mouth);            // 턱끝
    add(mat.skin, ball(0.02, 0, -0.017, -0.093, 0.78, 1.3, 1.15, 12, 10), headW, PART.mouth);           // 코
    add(mat.skin, ball(0.012, 0, -0.033, -0.098, 1.5, 0.75, 1, 10, 8), headW, PART.mouth);              // 콧방울
    add(mat.lip, place(roundBox(0.036, 0.0075, 0.012, 0.003), hc.x, hc.y - 0.053, hc.z - 0.0905), headW, PART.mouth);
    add(mat.lip, place(roundBox(0.03, 0.009, 0.012, 0.004), hc.x, hc.y - 0.0615, hc.z - 0.0895), headW, PART.mouth);
    for (const sx of [-1, 1]) add(mat.hair, place(roundBox(0.032, 0.0075, 0.012, 0.003), hc.x + sx * 0.03, hc.y + 0.042, hc.z - 0.088, 0, -sx * 0.32, sx * 0.12), headW, O);
    const beard = new THREE.SphereGeometry(1, 22, 12, Math.PI * 1.5 - 1.55, 3.1, 1.42, 1.2); beard.scale(0.077, 0.067, 0.081); beard.translate(hc.x, hc.y - 0.052, hc.z - 0.014);
    add(mat.hair, beard, headW, PART.beard);
    add(mat.hair, place(roundBox(0.05, 0.012, 0.012, 0.005), hc.x, hc.y - 0.044, hc.z - 0.0925), headW, PART.beard);   // 콧수염
    // 코까지 올린 넥 게이터: 선글라스 아래부터 턱·뒤통수 아래까지 감싸고, 코 부분은 볼록 + 아래로 처진 주름
    const cov = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 1.44, Math.PI - 1.44); cov.scale(0.089, 0.12, 0.11); cov.translate(hc.x, hc.y - 0.02, hc.z - 0.005);
    add(mat.gaiter, cov, headW, PART.half);
    add(mat.gaiter, ball(0.018, 0, -0.02, -0.1, 0.85, 1.15, 0.8, 12, 10), headW, PART.half);
    for (const y of [-0.05, -0.078]) { const e = Math.sqrt(1 - ((y + 0.02) / 0.12) ** 2), fold = new THREE.TorusGeometry(1, 0.028, 5, 26, Math.PI * 1.1);
      fold.rotateX(Math.PI / 2); fold.rotateY(Math.PI * 0.95); fold.scale(0.089 * e + 0.001, 0.09, 0.11 * e + 0.001); fold.translate(hc.x, hc.y + y, hc.z - 0.005);
      add(mat.gaiter, fold, headW, PART.half); }
  }
  if (CIV) {   // 민간인 얼굴: 눈(흰자 · 홍채 · 눈꺼풀) · 귀 · 머리카락(짧은 머리 / 숱 많은 머리) · 안경
    const ball = (r, x, y, z, sx, sy, sz, ws = 16, hs = 12) => { const g = new THREE.SphereGeometry(r, ws, hs); g.scale(sx, sy, sz); g.translate(hc.x + x, hc.y + y, hc.z + z); return g; };
    for (const sx of [-1, 1]) {
      const ex = sx * 0.0305, ey = 0.016, ez = -0.0795;
      add(civMat.eye, ball(0.0118, ex, ey, ez, 1, 1, 1), headW);
      add(civMat.iris, ball(0.0062, ex, ey, ez - 0.0098, 1, 1, 0.45, 12, 8), headW);
      add(civMat.pupil, ball(0.0027, ex, ey, ez - 0.0114, 1, 1, 0.35, 8, 6), headW);
      const lid = new THREE.SphereGeometry(0.0128, 16, 8, 0, Math.PI * 2, 0, 1.25); lid.rotateX(-0.55); lid.translate(hc.x + ex, hc.y + ey + 0.0004, hc.z + ez); add(mat.skin, lid, headW);   // 윗눈꺼풀
      const low = new THREE.SphereGeometry(0.0124, 16, 6, 0, Math.PI * 2, 2.25, 0.9); low.rotateX(0.2); low.translate(hc.x + ex, hc.y + ey, hc.z + ez); add(mat.skin, low, headW);   // 아랫눈꺼풀
      add(mat.skin, ball(0.014, sx * 0.03, 0.03, -0.083, 1.5, 0.55, 0.7, 12, 8), headW);   // 눈두덩
      const ear = ball(1, sx * 0.0815, -0.004, 0.006, 0.011, 0.029, 0.018, 14, 10); add(mat.skin, ear, headW);
      add(mat.skin, ball(1, sx * 0.0745, -0.004, 0.006, 0.008, 0.016, 0.011, 10, 8), headW);   // 귀 뿌리
      add(mat.skin, ball(1, sx * 0.045, -0.025, -0.072, 0.024, 0.02, 0.018, 12, 8), headW, PART.open);   // 광대
    }
    // 머리카락 덮개: 앞 이마선 · 옆(귀 위) · 뒤(목덜미)까지만 남기고 나머지는 머리 속으로 넣음 + 결 덩어리 굴곡
    const cap = (sx0, sy0, sz0, front, nape, lift, bump, seg = 36) => {
      const g = new THREE.SphereGeometry(1, seg, 22, 0, Math.PI * 2, 0, 2.3), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);   // 단위 구 (-z = 얼굴)
        const keepF = smooth(front - 0.12, front + 0.05, y + Math.max(0, z) * 0.9 + Math.abs(x) * 0.25);   // 이마선 (옆으로 갈수록 조금 내려옴)
        const keepB = smooth(-0.25, 0.25, z) * smooth(nape - 0.15, nape + 0.1, y);   // 뒤통수 아래
        const keepS = smooth(-0.35, -0.1, y) * smooth(0.55, 0.75, Math.abs(x)) * smooth(-0.55, -0.25, z);   // 구레나룻
        const k = Math.max(keepF, keepB, keepS * 0.85);
        const n = 1 + bump * (Math.sin(x * 23 + z * 7) * Math.sin(y * 19 - x * 5) + 0.5 * Math.sin(z * 41 + y * 13));
        const sc_ = lerp(0.9, 1, k) * n;
        p.setXYZ(i, hc.x + x * sx0 * sc_, hc.y + lift * Math.max(0, y) * k + y * sy0 * sc_, hc.z + z * sz0 * sc_);
      }
      g.computeVertexNormals(); return g;
    };
    add(mat.hair, cap(0.0855, 0.1125, 0.1025, 0.42, -0.35, 0.004, 0.012), headW, PART.gaiter);    // 짧은 머리
    add(mat.hair, cap(0.0905, 0.119, 0.108, 0.36, -0.55, 0.012, 0.022), (p) => { const w = smooth(hc.y - 0.06, hc.y - 0.12, p.y); return [[B('Head'), 1 - w * 0.5], [B('Neck'), w * 0.5]]; }, PART.mask);   // 숱 많은 머리
    // 안경: 얇은 테 두 개 + 코다리 + 다리
    for (const sx of [-1, 1]) {
      const rim = new THREE.TorusGeometry(0.0175, 0.0016, 5, 22); rim.scale(1, 0.78, 1); rim.translate(hc.x + sx * 0.031, hc.y + 0.016, hc.z - 0.098); add(civMat.frame, rim, headW, PART.pack);
      add(civMat.frame, rod([hc.x + sx * 0.048, hc.y + 0.02, hc.z - 0.095], [hc.x + sx * 0.084, hc.y + 0.012, hc.z + 0.0], 0.0013, 4), headW, PART.pack);
    }
    add(civMat.frame, rod([hc.x - 0.0135, hc.y + 0.02, hc.z - 0.099], [hc.x + 0.0135, hc.y + 0.02, hc.z - 0.099], 0.0014, 4), headW, PART.pack);
  }
  const face = new THREE.SphereGeometry(1, 18, 10, Math.PI * 1.5 - 0.95, 1.9, 0.95, 0.72); face.scale(0.0835, 0.11, 0.0995); face.translate(hc.x, hc.y, hc.z);
  add(mat.skin, face, headW);
  const nose = new THREE.SphereGeometry(0.02, 10, 8); nose.scale(0.8, 1.25, 1.1); nose.translate(hc.x, hc.y - 0.018, hc.z - 0.096);
  add(mat.mask, nose, headW, PART.mask);
  const maskG = new THREE.SphereGeometry(1, 26, 14, 0, Math.PI * 2, 1.82, Math.PI - 1.82); maskG.scale(0.087, 0.112, 0.103); maskG.translate(hc.x, hc.y, hc.z);
  add(mat.mask, maskG, headW, PART.mask);
  const glasses = new THREE.CylinderGeometry(1, 1, 0.036, 22, 1, true, Math.PI - 0.95, 1.9); glasses.scale(0.088, 1, 0.104); glasses.translate(hc.x, hc.y + 0.01, hc.z - 0.001);
  add(mat.lens, glasses, headW);
  const gbar = new THREE.CylinderGeometry(1, 1, 0.008, 22, 1, true, Math.PI - 0.95, 1.9); gbar.scale(0.09, 1, 0.106); gbar.translate(hc.x, hc.y + 0.03, hc.z - 0.001);
  add(mat.black, gbar, headW);
  if (!HD) for (const sx of [-1, 1]) { // 헤드셋 이어컵
    const cup = new THREE.CylinderGeometry(0.044, 0.046, 0.042, 18); cup.rotateZ(Math.PI / 2); cup.translate(hc.x + sx * 0.097, hc.y - 0.012, hc.z + 0.008);
    add(mat.olive, cup, headW);
    const ring = new THREE.TorusGeometry(0.04, 0.008, 6, 18); ring.rotateY(Math.PI / 2); ring.translate(hc.x + sx * 0.119, hc.y - 0.012, hc.z + 0.008);
    add(mat.black, ring, headW);
  } else for (const sx of [-1, 1]) { // 헤드셋: 납작한 타원 이어컵 + 귀 쿠션 + 헬멧 레일에 거는 팔
    const cx = hc.x + sx * 0.098, cy = hc.y - 0.014, cz = hc.z + 0.006;
    const cup = new THREE.CylinderGeometry(0.033, 0.036, 0.03, 20); cup.rotateZ(Math.PI / 2); cup.scale(1, 1.18, 1); cup.translate(cx + sx * 0.006, cy, cz);
    add(mat.olive, cup, headW);
    const cap = new THREE.SphereGeometry(0.033, 16, 8, 0, Math.PI * 2, 0, 0.9); cap.rotateZ(-sx * Math.PI / 2); cap.scale(0.5, 1.18, 1); cap.translate(cx + sx * 0.019, cy, cz);
    add(mat.olive, cap, headW);
    const cush = new THREE.TorusGeometry(0.031, 0.009, 6, 20); cush.rotateY(Math.PI / 2); cush.scale(1, 1.18, 1); cush.translate(cx - sx * 0.012, cy, cz);
    add(mat.black, cush, headW);
    const knob = new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8); knob.translate(cx + sx * 0.008, cy + 0.04, cz - 0.012); add(mat.black, knob, headW);
    add(mat.black, rod([cx + sx * 0.012, cy + 0.03, cz + 0.004], [hc.x + sx * 0.13, hc.y + 0.05, hc.z + 0.016], 0.005, 6), headW);
    // 턱끈 (Y자): 헬멧 테두리 → 턱 아래
    add(mat.nylon, rod([hc.x + sx * 0.08, hc.y + 0.035, hc.z - 0.05], [hc.x + sx * 0.062, hc.y - 0.078, hc.z - 0.05], 0.0045, 5), headW);
    add(mat.nylon, rod([hc.x + sx * 0.084, hc.y + 0.04, hc.z + 0.04], [hc.x + sx * 0.062, hc.y - 0.078, hc.z - 0.05], 0.0045, 5), headW);
  }
  if (HD) add(mat.nylon, rod([hc.x - 0.062, hc.y - 0.08, hc.z - 0.05], [hc.x + 0.062, hc.y - 0.08, hc.z - 0.05], 0.0045, 5), headW);
  add(mat.black, rod([hc.x - 0.1, hc.y - 0.03, hc.z - 0.02], [hc.x - 0.035, hc.y - 0.06, hc.z - 0.1], 0.004, 6), headW);   // 마이크
  const mic = new THREE.SphereGeometry(0.011, 8, 6); mic.scale(1.4, 1, 1); mic.translate(hc.x - 0.03, hc.y - 0.062, hc.z - 0.104); add(mat.black, mic, headW);
  // FAST 헬멧 (하이컷) + 커버 + 레일 + NVG 마운트 + 벨크로
  const hcH = hc.clone().add(V(0, 0.032, 0.01));
  // 하이컷: 옆(귀 위)은 높게 깎이고 뒤통수는 아래까지 덮음, 이마 쪽은 살짝 올라감
  const tMax = (dx, dz) => HD ? 1.36 + 0.78 * Math.pow(Math.max(0, dz), 1.3) - 0.05 * Math.max(0, -dz) : 1.36;
  const shell = new THREE.SphereGeometry(1, 30, 16, 0, Math.PI * 2, 0, 1);
  { const sp = shell.attributes.position, v = V();
    for (let i = 0; i < sp.count; i++) { v.fromBufferAttribute(sp, i); const t = Math.acos(Math.min(1, Math.max(-1, v.y))), hl = Math.hypot(v.x, v.z);
      const dx = hl > 1e-6 ? v.x / hl : 0, dz = hl > 1e-6 ? v.z / hl : 1, th = t * tMax(dx, dz);
      sp.setXYZ(i, Math.sin(th) * dx, Math.cos(th), Math.sin(th) * dz); }
    shell.computeVertexNormals(); }
  shell.scale(0.128 * 0.98, 0.128 * 0.9, 0.128 * 1.08); shell.translate(hcH.x, hcH.y, hcH.z);
  add(mat.helmet, shell, headW);
  let rim;
  if (HD) { const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), th = tMax(dx, dz), r = 0.1295;
      pts.push(V(hcH.x + Math.sin(th) * dx * r * 0.98, hcH.y + Math.cos(th) * r * 0.9, hcH.z + Math.sin(th) * dz * r * 1.08)); }
    rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.0065, 6, true);
  } else { rim = new THREE.TorusGeometry(0.1235, 0.006, 6, 28); rim.rotateX(Math.PI / 2); rim.scale(0.98, 1, 1.08); rim.translate(hcH.x, hcH.y + 0.0245, hcH.z); }
  add(HD ? mat.black : mat.helmet, rim, headW);
  for (const sx of [-1, 1]) { const rl = roundBox(0.014, 0.026, 0.13, 0.004); rl.rotateX(0.12); rl.translate(hcH.x + sx * 0.126, hcH.y + 0.018, hcH.z + 0.01); add(mat.black, rl, headW); }
  const nvg = roundBox(0.055, 0.04, 0.022, 0.006); nvg.rotateX(-0.35); nvg.translate(hcH.x, hcH.y + 0.052, hcH.z - 0.132); add(mat.black, nvg, headW);
  const nvg2 = roundBox(0.03, 0.018, 0.02, 0.004); nvg2.translate(hcH.x, hcH.y + 0.03, hcH.z - 0.148); add(mat.black, nvg2, headW);
  const vel = roundBox(0.085, 0.01, 0.07, 0.004); vel.rotateX(-0.15); vel.translate(hcH.x, hcH.y + 0.113, hcH.z - 0.01); add(mat.nylon, vel, headW);
  const cw = roundBox(0.07, 0.05, 0.03, 0.01); if (HD) { cw.rotateX(-0.12); cw.translate(hcH.x, hcH.y + 0.012, hcH.z + 0.146); } else { cw.rotateX(0.5); cw.translate(hcH.x, hcH.y + 0.03, hcH.z + 0.13); } add(mat.gear, cw, headW);

  // ───── 플레이트 캐리어 ─────
  const gearW = torsoW;
  const fz = (y) => zc(y) - 0.11 * kd(y);  // 가슴 앞면 근처
  const bz = (y) => zc(y) + 0.112 * kd(y);
  add(mat.gear, place(roundBox(0.32 * kw(1.3), 0.34, 0.05, 0.016), 0, 1.3, fz(1.3) - 0.012), gearW);
  add(mat.gear, place(roundBox(0.33 * kw(1.3), 0.38, 0.05, 0.016), 0, 1.31, bz(1.31) + 0.012), gearW);
  for (const sx of [-1, 1]) {
    add(mat.gear, place(roundBox(0.035, 0.19, 0.27 * kd(1.21), 0.01), sx * 0.19 * kw(1.21), 1.21, zc(1.21)), gearW);            // 컴머번드
    add(mat.gear, place(roundBox(0.075, 0.026, 0.26 * kd(1.48), 0.01), sx * 0.1 * kw(1.48), 1.478, zc(1.48), 0, 0, -sx * 0.18), torsoW0); // 어깨끈
    add(mat.gear, place(roundBox(0.07, 0.11, 0.035, 0.01), sx * 0.105 * kw(1.43), 1.43, fz(1.43) + 0.005, 0.15), gearW);
  }
  // 탄창 파우치 3개 + 삐져나온 탄창
  for (const x of [-0.088, 0, 0.088]) {
    add(mat.gear, place(roundBox(0.078, 0.13, 0.055, 0.008), x, 1.2, fz(1.2) - 0.06), gearW);
    add(mat.black, place(roundBox(0.066, 0.06, 0.026, 0.005), x, 1.285, fz(1.2) - 0.058, 0.05), gearW);
    add(mat.black, place(new THREE.CylinderGeometry(0.004, 0.004, 0.072, 6), x, 1.258, fz(1.2) - 0.09, 0, 0, Math.PI / 2), gearW);
  }
  add(mat.gear, place(roundBox(0.25, 0.07, 0.018, 0.006), 0, 1.415, fz(1.41) - 0.042), gearW);           // 상단 패널
  add(mat.nylon, place(roundBox(0.09, 0.05, 0.006, 0.002), 0, 1.415, fz(1.41) - 0.053), gearW);          // 패치
  for (let i = 0; i < 3; i++) add(mat.nylon, place(roundBox(0.3, 0.012, 0.004, 0.002), 0, 1.36 - i * 0.035, bz(1.31) + 0.039), gearW); // MOLLE
  // 무전기 + 안테나 (왼쪽 옆구리)
  add(mat.black, place(roundBox(0.06, 0.15, 0.045, 0.008), -0.215 * kw(1.25), 1.25, zc(1.25) + 0.05), gearW);
  add(mat.black, rod([-0.22 * kw(1.3), 1.33, zc(1.3) + 0.07], [-0.25 * kw(1.3), 1.72, zc(1.3) + 0.14], 0.0035, 5), rigid('Spine2'));
  // 돌격 배낭
  const pz = bz(1.31) + 0.11;
  const PK = PART.pack;
  add(mat.gear, place(roundBox(0.3, 0.38, 0.13, 0.035), 0, 1.3, pz), gearW, PK);
  add(mat.gear, place(roundBox(0.24, 0.17, 0.045, 0.02), 0, 1.22, pz + 0.075), gearW, PK);
  for (let i = 0; i < 3; i++) add(mat.nylon, place(roundBox(0.25, 0.012, 0.004, 0.002), 0, 1.27 - i * 0.04, pz + 0.099), gearW, PK);
  for (const sx of [-1, 1]) add(mat.nylon, place(roundBox(0.03, 0.34, 0.012, 0.004), sx * 0.12, 1.31, pz + 0.068), gearW, PK);
  add(mat.nylon, place(roundBox(0.08, 0.02, 0.025, 0.008), 0, 1.5, pz - 0.02), gearW, PK);

  // ───── 전투 벨트 + 파우치 + 허벅지 권총집 ─────
  add(mat.nylon, loft([0.975, 1.04].map(y => ({ c: V(0, y, zc(y)), e1: V(1, 0, 0), e2: V(0, 0, -1), rx: 0.186 * K.waist, ryP: 0.124 * K.waist, ryN: 0.136 * K.waist, n: 2.6 })), 28), torsoW);
  const kW = K.waist;
  add(mat.black, place(roundBox(0.055, 0.045, 0.016, 0.005), 0, 1.006, zc(1) - 0.13 * kW), torsoW);
  add(mat.gear, place(roundBox(0.065, 0.1, 0.075, 0.012), -0.19 * kW, 0.97, zc(0.97) + 0.01), torsoW);
  add(mat.gear, place(roundBox(0.11, 0.09, 0.06, 0.015), 0.1 * kW, 0.96, zc(0.96) + 0.14 * kW), torsoW);
  add(mat.gear, place(roundBox(0.07, 0.1, 0.07, 0.012), 0.18 * kW, 0.97, zc(0.97) + 0.05), torsoW);
  {
    const u = P.RightUpLeg, k = P.RightLeg, kl = K.leg;
    const hy = lerp(u.y, k.y, 0.28);
    add(mat.nylon, place(roundBox(0.045, 0.21, 0.1, 0.012), u.x + 0.11 * kl, hy, u.z - 0.01), rigid('RightUpLeg'));
    add(mat.black, place(roundBox(0.03, 0.075, 0.04, 0.008), u.x + 0.11 * kl, hy + 0.13, u.z + 0.02, 0.25), rigid('RightUpLeg'));
    for (const dy of [0.05, -0.06]) { const st = new THREE.TorusGeometry(0.1 * kl, 0.007, 5, 22); st.rotateX(Math.PI / 2); st.translate(u.x + 0.005, hy + dy, u.z); add(mat.nylon, st, rigid('RightUpLeg')); }
  }

  // ───── 스킨 메시 만들기 ─────
  const body = new THREE.Group(); body.name = 'soldierBody'; root.add(body);
  for (const b of batches.values()) {
    if (!b.n) continue;
    const m = new THREE.SkinnedMesh(b.build(), b.mat);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    body.add(m); m.updateMatrixWorld(true); m.bind(skeleton, m.matrixWorld);
  }

  // ───── 피격 판정 상자 (뼈에 붙임, 보이지 않음) ─────
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = (bone, geo, worldPos, zone, dirTo = null) => {
    const b = skeleton.bones[B(bone)], m = new THREE.Mesh(geo, hitMat);
    const wq = new THREE.Quaternion(); if (dirTo) wq.setFromUnitVectors(V(0, 1, 0), dirTo.clone().sub(worldPos).normalize());
    const bw = b.matrixWorld.clone().invert();
    m.position.copy(worldPos).applyMatrix4(bw);
    m.quaternion.copy(b.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(wq));
    m.scale.setScalar(1 / b.getWorldScale(V()).x);
    m.userData.zone = zone; m.name = 'hit'; b.add(m);
  };
  proxy('Head', new THREE.SphereGeometry(0.135, 10, 8), hcH.clone().add(V(0, -0.01, 0)), 'head');
  proxy('Spine1', new THREE.BoxGeometry(0.44, 0.42, 0.34), V(0, 1.3, zc(1.3) + 0.01), 'body');
  proxy('Hips', new THREE.BoxGeometry(0.38, 0.24, 0.28), V(0, 1.0, zc(1.0)), 'body');
  for (const s of ['Left', 'Right']) {
    const seg = (a, b2, r, bone) => { const A = P[a], Bp = P[b2]; proxy(bone, new THREE.CylinderGeometry(r, r, A.distanceTo(Bp), 8), A.clone().lerp(Bp, 0.5), 'limb', Bp); };
    seg(s + 'Arm', s + 'ForeArm', 0.07, s + 'Arm'); seg(s + 'ForeArm', s + 'Hand', 0.06, s + 'ForeArm');
    seg(s + 'UpLeg', s + 'Leg', 0.11, s + 'UpLeg'); seg(s + 'Leg', s + 'Foot', 0.08, s + 'Leg');
  }

  // ───── 소총 (1인칭 모델에서 손을 떼고 재질별로 합침) ─────
  // 몸 속 세 겹(뼈대·장기·근육)을 나중에 만들 때 쓰는 정보 (bodyLayers.js)
  const layerCtx = anat ? { P, K, B, anat, zc, kw, kd, hc: hc0, skeleton, root, bindMatrix: body.children[0].bindMatrix.clone() } : null;
  const ck = HD ? 'hd' : 'legacy';
  const headOff = 0.1 + (HD ? NECK_X : 0) - (P.Head.y - head0.y);   // 머리 회전점 + 이만큼 위 = 눈높이 근처
  if (!wantRifle && !rifleCache[ck]) return { scene: root, clips: Object.fromEntries(gltf.animations.map(a => [a.name, a])), rifle: null, P, materials: mat, build, anatomy: anat, headOff, layerCtx, grip: hands?.grip, pgrip: hands?.pgrip };
  if (rifleCache[ck]) return { scene: root, clips: Object.fromEntries(gltf.animations.map(a => [a.name, a])), rifle: rifleCache[ck], P, materials: mat, build, anatomy: anat, headOff, layerCtx, grip: hands?.grip, pgrip: hands?.pgrip };
  const vm = kit.viewmodel({ wear: HD }).rifle;   // 모양은 그대로, 재질은 1인칭 소총과 같은 마모 재질
  for (const a of Object.values(vm.arms)) vm.group.remove(a.group);
  const drop = []; vm.group.traverse(o => { if (o.isMesh && o.material.transparent) drop.push(o); });
  for (const o of drop) o.parent.remove(o);
  // HD: 1인칭 총과 같은 재질(아노다이즈 금속·폴리머·모서리 마모 텍스처)을 유지하고 재질별로만 합침
  let rifle;
  if (HD) { // 재질 수 줄이기 (병사 수 × 재질 수 = 그리기 호출): 많이 쓰인 재질(1인칭 소총과 같은 것)은 그대로, 아주 조금 쓰인 것만 색이 가장 비슷한 것으로
    const use = new Map(); vm.group.traverse(o => { if (o.isMesh && !Array.isArray(o.material)) use.set(o.material, (use.get(o.material) || 0) + o.geometry.attributes.position.count); });
    const tot = [...use.values()].reduce((a, b) => a + b, 0);
    const top = [...use].sort((x, y) => y[1] - x[1]).filter((e, i) => i < 3 || e[1] > tot * 0.03).slice(0, 6).map(e => e[0]), swap = new Map();
    const dc = (m1, m2) => { const c1 = avgColor(m1), c2 = avgColor(m2); return (c1.r - c2.r) ** 2 + (c1.g - c2.g) ** 2 + (c1.b - c2.b) ** 2 + 0.3 * ((m1.metalness || 0) - (m2.metalness || 0)) ** 2; };
    for (const m of use.keys()) if (!top.includes(m)) swap.set(m, top.reduce((bm, t) => dc(m, t) < dc(m, bm) ? t : bm, top[0]));
    rifle = new THREE.Group();
    for (const part of mergeByMaterial(vm.group, swap)) rifle.add(new THREE.Mesh(part.geometry, part.material));
    // 실사 소총(가벼운 판) + 조준기. 못 받으면 위의 절차 생성 모델 그대로
    try {
      const real = await skinMeshes('rifle', ['lod']); vm.sight.position.y -= 0.0355; vm.sight.updateMatrixWorld(true);
      const sg = new THREE.Group(); sg.add(vm.sight); for (const part of mergeByMaterial(sg, swap)) real.add(new THREE.Mesh(part.geometry, part.material)); rifle = real;
    } catch (e) { console.warn('적 소총 모델', e); }
  } else rifle = flatMerged(vm.group);
  rifle.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  rifleCache[ck] = rifle;
  const clips = Object.fromEntries(gltf.animations.map(a => [a.name, a]));
  return { scene: root, clips, rifle, P, materials: mat, build, anatomy: anat, headOff, layerCtx, grip: hands?.grip, pgrip: hands?.pgrip };
}
