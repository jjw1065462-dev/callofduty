// 좀비 뼈대 정의 (three 없이: node 에서 굽고 브라우저에서 같이 씀)
//   좀비 5종 공통 18개 뼈. 모든 뼈의 기본 방향은 회전 없음(모델 좌표 그대로) → 애니메이션은 '이 뼈를 어느 쪽으로 향하게' 로 계산
//   뼈마다 from(관절) → to(다음 관절) 선분: 피부 무게를 정할 때 이 선분까지의 거리를 씀
import { add, sub, mul, norm, lerp3 } from './sculpt.js';

export const BONE_NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw',
  'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR',
  'thighL', 'calfL', 'footL', 'thighR', 'calfR', 'footR'];
const PARENT = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head',
  uarmL: 'chest', farmL: 'uarmL', handL: 'farmL', uarmR: 'chest', farmR: 'uarmR', handR: 'farmR',
  thighL: 'hips', calfL: 'thighL', footL: 'calfL', thighR: 'hips', calfR: 'thighR', footR: 'calfR' };

// J: 관절(사람 단위), marks: 조형 중 기록한 세계 좌표(턱 경첩·턱끝), s: 크기
export function rigFromJoints(J, marks, s) {
  const S = (p) => mul(p, s);
  const headPivot = lerp3(J.neck, J.head, 0.62);
  const seg = {
    hips: [J.pelvis, J.waist], spine: [J.waist, J.chest], chest: [J.chest, J.neck], neck: [J.neck, headPivot],
    head: [headPivot, add(J.head, [0, 0.07, 0.01])],
    uarmL: [J.shL, J.elL], farmL: [J.elL, J.wrL], handL: [J.wrL, add(J.wrL, mul(norm(sub(J.wrL, J.elL)), 0.17))],
    uarmR: [J.shR, J.elR], farmR: [J.elR, J.wrR], handR: [J.wrR, add(J.wrR, mul(norm(sub(J.wrR, J.elR)), 0.17))],
    thighL: [J.hipL, J.knL], calfL: [J.knL, J.anL], footL: [J.anL, J.toeL],
    thighR: [J.hipR, J.knR], calfR: [J.knR, J.anR], footR: [J.anR, J.toeR],
  };
  const bones = BONE_NAMES.map(n => {
    if (n === 'jaw') return { name: n, parent: PARENT[n], from: marks.jaw, to: marks.chin };
    return { name: n, parent: PARENT[n], from: S(seg[n][0]), to: S(seg[n][1]) };
  });
  return { bones, scale: s };
}

// 피부 무게: 꼭짓점을 만든 도형의 태그로 붙을 수 있는 뼈를 고르고, 뼈 선분까지 거리로 부드럽게 나눔
const ALLOW = {
  head: ['head', 'neck'], ear: ['head'], jaw: ['jaw'], neck: ['neck', 'head', 'chest'],
  torso: ['hips', 'spine', 'chest', 'neck'], pelvis: ['hips', 'spine', 'thighL', 'thighR'],
  uarm: ['uarmL', 'uarmR', 'farmL', 'farmR', 'chest'], farm: ['uarmL', 'uarmR', 'farmL', 'farmR', 'handL', 'handR'],
  hand: ['farmL', 'farmR', 'handL', 'handR'],
  thigh: ['thighL', 'thighR', 'calfL', 'calfR', 'hips'], calf: ['thighL', 'thighR', 'calfL', 'calfR', 'footL', 'footR'],
  foot: ['calfL', 'calfR', 'footL', 'footR'],
  fist: ['farmL', 'farmR', 'handL', 'handR'], hoof: ['handL', 'handR'], cloth: ['neck', 'chest', 'head'],
  mini: ['hips', 'spine', 'chest', 'neck', 'thighL', 'thighR'],   // 기가 몸에 박힌 작은 팔·머리: 몸통에만
};
function segDist(p, a, b) {
  const ab = sub(b, a), ap = sub(p, a), l2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (l2 || 1)));
  return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
}
export function skinWeights(rig) {
  const idx = Object.fromEntries(rig.bones.map((b, i) => [b.name, i]));
  const all = rig.bones.map(b => b.name).filter(n => n !== 'jaw');
  const sigma = 0.022 * rig.scale;
  return (x, y, z, own) => {
    const p = [x, y, z], names = (own && ALLOW[own.tag]) || all;
    const d = names.map(n => { const b = rig.bones[idx[n]]; return [idx[n], segDist(p, b.from, b.to)]; }).sort((a, b) => a[1] - b[1]);
    const top = d.slice(0, 4).map(([i, di]) => [i, Math.exp(-(di - d[0][1]) / sigma)]);
    const sum = top.reduce((q, t) => q + t[1], 0);
    const out = [0, 0, 0, 0, 0, 0, 0, 0];
    let left = 255;
    top.forEach(([i, w], k) => { const q = k === top.length - 1 ? left : Math.round(w / sum * 255); out[k] = i; out[4 + k] = Math.max(0, Math.min(left, q)); left -= out[4 + k]; });
    return out;
  };
}
