// 해부학 뼈대: 실제 사람 뼈 206개 중 귓속뼈 6개를 뺀 200개
//   머리뼈 22 (뇌머리뼈 8 · 얼굴뼈 14) · 목뿔뼈 1 · 척추 26 (목뼈 7 · 등뼈 12 · 허리뼈 5 · 엉치뼈 · 꼬리뼈)
//   갈비뼈 24 · 복장뼈 1 · 빗장뼈 2 · 어깨뼈 2 · 팔 60 (위팔뼈 · 노뼈 · 자뼈 · 손목뼈 8 · 손허리뼈 5 · 손가락뼈 14, 양쪽)
//   볼기뼈 2 · 다리 60 (넙다리뼈 · 무릎뼈 · 정강뼈 · 종아리뼈 · 발목뼈 7 · 발허리뼈 5 · 발가락뼈 14, 양쪽)
//
// 구조: 기존 Mixamo 뼈 49개는 '조종 뼈'로 남아 애니메이션·팔 IK·래그돌·피격 판정을 맡고,
// 몸(스킨 메시)은 이 해부학 뼈 200개에 입혀짐. 해부학 뼈는 매 프레임 조종 뼈를 따라감:
//   - 대부분: 한 조종 뼈에 붙어 그대로 따라감 (같은 조종 뼈를 따르는 부모 밑이면 계산할 필요 없음)
//   - 척추 24개: 높이에 따라 위아래 조종 뼈 사이를 섞어서 → 허리·등·목이 한 마디가 아니라 고르게 휨
//   - 노뼈: 손목 비틀림의 65%를 나눠 받음 (아래팔이 사탕 껍질처럼 꼬이지 않음)
//   - 무릎뼈: 넙다리뼈와 정강뼈 사이 절반 / 어깨뼈: 팔을 들면 같이 돌아감
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 구간별 직선 보간 [[x, y], ...]
const pw = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};
const SIDES = [['L', 'Left', '왼쪽'], ['R', 'Right', '오른쪽']];
const FINGER = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
const FINGER_KO = ['엄지', '검지', '중지', '약지', '새끼'];

// 뼈 배치 만들기 (T포즈, 모델 좌표: 앞 = -z, 왼쪽 = -x, 위 = +y)
// P: Mixamo 관절 위치(이름 → 위치), K: 체형 배율, hc: 머리 중심, zc: 몸통 중심선 z(y)
function layout(P, { K, hc, zc, neckX = 0 }) {
  const defs = [], by = {};
  // drv: [[조종 뼈 이름, 가중치]...], parent: 해부학 부모 이름(없으면 엉덩이 조종 뼈)
  const add = (name, ko, group, parent, head, tail, drv, extra = {}) => {
    const d = { name, full: 'anat_' + name, ko, group, parent, head: head.clone(), tail: tail.clone(), drv, ...extra };
    defs.push(d); by[name] = d; return d;
  };
  const Hy = P.Hips.y, sY = Hy + 0.04, cY = P.Head.y, nY = P.Neck.y;
  const span = cY - sY - neckX, lumb = span * 0.31, thor = span * 0.48, cerv = span * 0.21 + neckX;   // 늘린 목 길이는 목뼈에만
  const kd = K.d, kw = K.w;
  // 척추 중심선 z: 허리는 앞으로(앞굽음), 등은 뒤로(뒤굽음), 목은 다시 앞으로 (몸통 중심선 기준 등 쪽 거리)
  const tY = sY + lumb, c7Y = tY + thor;
  const colZ = (y) => y <= c7Y
    ? zc(y) + pw([[sY, 0.05], [sY + lumb * 0.5, 0.04], [tY, 0.055], [tY + thor * 0.45, 0.075], [c7Y, 0.03]], y)
    : lerp(zc(c7Y) + 0.03, P.Head.z + 0.004, (y - c7Y) / (cY - c7Y)) + 0.012 * Math.sin(Math.PI * (y - c7Y) / (cY - c7Y)) * -1;
  const zFront = (y) => zc(y) - 0.085 * kd;
  // 척추 조종: 높이로 위아래 조종 뼈 사이를 섞음
  const DRV = [['Hips', P.Hips.y], ['Spine', P.Spine.y], ['Spine1', P.Spine1.y], ['Spine2', P.Spine2.y], ['Neck', P.Neck.y], ['Head', P.Head.y]];
  const spineDrv = (y) => {
    if (y <= DRV[0][1]) return [['Hips', 1]];
    for (let i = 0; i < DRV.length - 1; i++) if (y < DRV[i + 1][1]) {
      const t = (y - DRV[i][1]) / (DRV[i + 1][1] - DRV[i][1]);
      return t < 0.02 ? [[DRV[i][0], 1]] : t > 0.98 ? [[DRV[i + 1][0], 1]] : [[DRV[i][0], 1 - t], [DRV[i + 1][0], t]];
    }
    return [['Head', 1]];
  };

  // ── 척추 ──
  add('Sacrum', '엉치뼈 (천골)', 'spine', null, V(0, sY, colZ(sY)), V(0, Hy - 0.07, colZ(sY) + 0.035), [['Hips', 1]]);
  add('Coccyx', '꼬리뼈', 'spine', 'Sacrum', V(0, Hy - 0.07, colZ(sY) + 0.035), V(0, Hy - 0.11, colZ(sY) + 0.02), [['Hips', 1]]);
  const verts = [];
  for (let i = 5; i >= 1; i--) verts.push(['L' + i, `허리뼈 ${i}번 (요추)`, sY + (5 - i) * lumb / 5]);
  for (let i = 12; i >= 1; i--) verts.push(['T' + i, `등뼈 ${i}번 (흉추)`, tY + (12 - i) * thor / 12]);
  for (let i = 7; i >= 1; i--) verts.push(['C' + i, `목뼈 ${i}번 (경추)` + (i === 1 ? ' · 고리뼈' : i === 2 ? ' · 중쇠뼈' : ''), c7Y + (7 - i) * cerv / 7]);
  verts.forEach(([n, ko, y], i) => {
    const y1 = i + 1 < verts.length ? verts[i + 1][2] : cY;
    add(n, ko, 'spine', i ? verts[i - 1][0] : 'Sacrum', V(0, y, colZ(y)), V(0, y1, colZ(y1)), spineDrv(y), { vh: y });
  });
  const vy = (n) => by[n].head.y;

  // ── 머리뼈 22 + 목뿔뼈 ──
  const H = (x, y, z) => hc.clone().add(V(x, y, z));
  add('Occipital', '뒤통수뼈 (후두골)', 'skull', 'C1', P.Head.clone(), H(0, -0.005, 0.088), [['Head', 1]],
    { shape: [P.Head.clone(), ...[[-0.05, -0.03, 0.06], [-0.03, 0.02, 0.085], [0, 0.04, 0.092], [0.03, 0.02, 0.085], [0.05, -0.03, 0.06]].map(([x, y, z]) => { const r = Math.hypot(x / 0.078, y / 0.1, z / 0.092); return H(x / r, y / r, z / r); }), P.Head.clone()] });
  // 겉에 있는 머리뼈는 머리 타원면을 따라 휜 모양으로 (표시용), 속에 있는 뼈(나비뼈·벌집뼈·보습뼈·입천장뼈·코선반)는 곧게
  const ER = V(0.078, 0.1, 0.092);
  const onSkull = (a, b, bulge = 1) => { const pts = []; for (let i = 0; i <= 6; i++) { const q = V(...a).lerp(V(...b), i / 6);
      const r = Math.hypot(q.x / ER.x, q.y / ER.y, q.z / ER.z) || 1; pts.push(H(q.x / r * bulge, q.y / r * bulge, q.z / r * bulge)); } return pts; };
  const SURF = new Set(['Frontal', 'Parietal', 'Temporal', 'Zygomatic', 'Nasal', 'Maxilla', 'Lacrimal']);
  const sk = (name, ko, parent, a, b) => { const sh = SURF.has(name.split('_')[0]) ? onSkull(a, b) : null;
    return add(name, ko, 'skull', parent, sh ? sh[0] : H(...a), sh ? sh[6] : H(...b), [['Head', 1]], sh ? { shape: sh } : {}); };
  sk('Sphenoid', '나비뼈 (접형골)', 'Occipital', [0, -0.01, -0.035], [0, -0.005, 0]);
  sk('Frontal', '이마뼈 (전두골)', 'Occipital', [-0.05, 0.03, -0.07], [0.05, 0.03, -0.07]);
  sk('Ethmoid', '벌집뼈 (사골)', 'Sphenoid', [0, 0.005, -0.06], [0, 0.02, -0.045]);
  sk('Vomer', '보습뼈 (서골)', 'Sphenoid', [0, -0.02, -0.068], [0, -0.042, -0.058]);
  for (const [s, , kn] of SIDES) {
    const x = s === 'L' ? -1 : 1;
    sk('Parietal_' + s, `마루뼈 (두정골, ${kn})`, 'Occipital', [x * 0.02, 0.1, -0.03], [x * 0.06, 0.05, 0.06]);
    sk('Temporal_' + s, `관자뼈 (측두골, ${kn})`, 'Occipital', [x * 0.07, 0.03, -0.03], [x * 0.07, -0.03, 0.04]);
    sk('Nasal_' + s, `코뼈 (비골, ${kn})`, 'Frontal', [x * 0.005, 0.01, -0.094], [x * 0.008, -0.012, -0.101]);
    sk('Maxilla_' + s, `위턱뼈 (상악골, ${kn})`, 'Frontal', [x * 0.018, -0.022, -0.088], [x * 0.03, -0.058, -0.083]);
    sk('Zygomatic_' + s, `광대뼈 (관골, ${kn})`, 'Maxilla_' + s, [x * 0.045, -0.012, -0.08], [x * 0.068, -0.018, -0.035]);
    sk('Lacrimal_' + s, `눈물뼈 (누골, ${kn})`, 'Maxilla_' + s, [x * 0.022, 0.004, -0.085], [x * 0.024, -0.01, -0.082]);
    sk('Palatine_' + s, `입천장뼈 (구개골, ${kn})`, 'Maxilla_' + s, [x * 0.012, -0.048, -0.055], [x * 0.012, -0.048, -0.035]);
    sk('Concha_' + s, `아래코선반 (하비갑개, ${kn})`, 'Maxilla_' + s, [x * 0.011, -0.026, -0.08], [x * 0.011, -0.03, -0.055]);
  }
  add('Mandible', '아래턱뼈 (하악골)', 'skull', 'Occipital', H(0, -0.025, 0), H(0, -0.1, -0.072), [['Head', 1]],
    { shape: [H(-0.062, -0.018, 0.005), H(-0.055, -0.075, 0.01), H(-0.03, -0.095, -0.05), H(0, -0.1, -0.072), H(0.03, -0.095, -0.05), H(0.055, -0.075, 0.01), H(0.062, -0.018, 0.005)] });
  { const y = vy('C3') - 0.005, z = colZ(y) - 0.05;
    add('Hyoid', '목뿔뼈 (설골)', 'skull', 'C3', V(0, y, z), V(0, y, z - 0.012), by.C3.drv, { shape: [V(-0.018, y, z + 0.012), V(-0.01, y, z - 0.008), V(0.01, y, z - 0.008), V(0.018, y, z + 0.012)] }); }

  // ── 갈비뼈 24 + 복장뼈 ──
  const A = [0.06, 0.085, 0.1, 0.11, 0.118, 0.124, 0.128, 0.128, 0.125, 0.12, 0.11, 0.095];
  const DROP = [0.02, 0.05, 0.07, 0.085, 0.095, 0.1, 0.105, 0.11, 0.11, 0.1, 0.07, 0.05];
  const END = [1, 1, 1, 1, 1, 1, 1, 0.9, 0.85, 0.8, 0.62, 0.5];   // 8~10: 위 갈비 연골에 붙는 거짓갈비, 11~12: 뜬갈비
  for (let k = 1; k <= 12; k++) {
    const yk = (vy('T' + k) + (k > 1 ? vy('T' + (k - 1)) : vy('T1') + thor / 12)) / 2, a = A[k - 1] * kw, dr = DROP[k - 1];
    const zb = colZ(yk), zf = zFront(yk - dr);
    for (const [s, , kn] of SIDES) {
      const x = s === 'L' ? -1 : 1;
      const curve = new THREE.CatmullRomCurve3([V(x * 0.018, yk, zb + 0.004), V(x * a * 0.42, yk - dr * 0.05, zb + 0.03), V(x * a, yk - dr * 0.35, (zb + 0.03 + zf) / 2),
        V(x * a * 0.75, yk - dr * 0.75, zf + 0.025), V(x * 0.03, yk - dr, zf)]);
      const pts = []; for (let i = 0; i <= 8; i++) pts.push(curve.getPoint(i / 8 * END[k - 1]));
      add(`Rib${k}_${s}`, `갈비뼈 ${k}번 (${kn})` + (k >= 11 ? ' · 뜬갈비' : k >= 8 ? ' · 거짓갈비' : ''), 'rib', 'T' + k, pts[0], pts[8], by['T' + k].drv, { shape: pts });
    }
  }
  const stTop = by.Rib1_L.tail.y + 0.004, stBot = by.Rib7_L.tail.y - 0.035;
  add('Sternum', '복장뼈 (흉골)', 'rib', 'T4', V(0, stTop, zFront(stTop) + 0.004), V(0, stBot, zFront(stBot) - 0.002), by.T4.drv);

  // ── 팔: 빗장뼈 · 어깨뼈 · 위팔뼈 · 노뼈 · 자뼈 · 손목뼈 8 · 손허리뼈 5 · 손가락뼈 14 ──
  for (const [s, S, kn] of SIDES) {
    const x = s === 'L' ? -1 : 1, a = P[S + 'Arm'], f = P[S + 'ForeArm'], h = P[S + 'Hand'];
    const acro = V(a.x * 0.93, a.y + 0.035, a.z + 0.012), sc = V(x * 0.022, stTop + 0.005, zFront(stTop) + 0.006);
    add('Clavicle_' + s, `빗장뼈 (쇄골, ${kn})`, 'arm', 'Sternum', sc, acro, [[S + 'Shoulder', 1]],
      { shape: [sc, V(lerp(sc.x, acro.x, 0.45), lerp(sc.y, acro.y, 0.5) + 0.006, sc.z - 0.012), acro] });
    const back = (y) => colZ(y) + 0.045;
    const glen = V(a.x - x * 0.012, a.y - 0.005, a.z + 0.03), sup = V(x * 0.075, a.y + 0.02, back(a.y) - 0.015), inf = V(x * 0.085, a.y - 0.17, back(a.y - 0.17) - 0.012);
    add('Scapula_' + s, `어깨뼈 (견갑골, ${kn})`, 'arm', 'Clavicle_' + s, glen, inf, [[S + 'Shoulder', 0.85], [S + 'Arm', 0.15]],   // 팔을 흔들 때 어깨뼈는 조금만 따라 돎
      { shape: [glen, acro, sup, inf, glen] });
    add('Humerus_' + s, `위팔뼈 (상완골, ${kn})`, 'arm', 'Scapula_' + s, a, f, [[S + 'Arm', 1]]);
    const al = h.clone().sub(f).normalize();
    add('Ulna_' + s, `자뼈 (척골, ${kn})`, 'arm', 'Humerus_' + s, f.clone().add(V(0, 0.005, 0.012)).addScaledVector(al, -0.025), h.clone().add(V(0, 0, 0.018)).addScaledVector(al, -0.01), [[S + 'ForeArm', 1]]);
    add('Radius_' + s, `노뼈 (요골, ${kn})`, 'arm', 'Humerus_' + s, f.clone().add(V(0, 0, -0.014)).addScaledVector(al, 0.008), h.clone().add(V(0, -0.003, -0.016)), [[S + 'ForeArm', 1]],
      { twist: { child: S + 'Hand', k: 0.65 } });
    // 손 좌표: F = 손목 → 중지 뿌리, T = 엄지 쪽, D = 손등 쪽
    const F = P[S + 'HandMiddle1'].clone().sub(h).normalize();
    const T = P[S + 'HandIndex1'].clone().sub(P[S + 'HandPinky1']); T.addScaledVector(F, -T.dot(F)).normalize();
    const D = V().crossVectors(F, T).normalize(); if (D.y < 0) D.negate();
    const hp = (f_, t_, d_ = 0) => h.clone().addScaledVector(F, f_).addScaledVector(T, t_).addScaledVector(D, d_);
    const carp = (name, ko, parent, f_, t_, d_, len = 0.011) => add(name + '_' + s, `${ko} (${kn})`, 'hand', parent + (parent.includes('_') ? '' : '_' + s), hp(f_, t_, d_), hp(f_ + len, t_, d_), [[S + 'Hand', 1]]);
    carp('Scaphoid', '손배뼈 (주상골)', 'Radius', 0.012, 0.013, 0);
    carp('Lunate', '반달뼈 (월상골)', 'Radius', 0.013, 0, 0.001);
    carp('Triquetrum', '세모뼈 (삼각골)', 'Radius', 0.012, -0.013, 0);
    carp('Pisiform', '콩알뼈 (두상골)', 'Triquetrum', 0.014, -0.017, -0.008, 0.007);
    carp('Trapezium', '큰마름뼈 (대능형골)', 'Scaphoid', 0.03, 0.022, -0.004);
    carp('Trapezoid', '작은마름뼈 (소능형골)', 'Scaphoid', 0.032, 0.01, 0);
    carp('Capitate', '알머리뼈 (유두골)', 'Lunate', 0.033, -0.002, 0, 0.013);
    carp('Hamate', '갈고리뼈 (유구골)', 'Triquetrum', 0.031, -0.015, 0);
    // 손허리뼈: 엄지는 따로 움직임(Thumb1), 나머지는 손바닥
    add('Metacarpal1_' + s, `손허리뼈 1번 · 엄지 (${kn})`, 'hand', 'Trapezium_' + s, P[S + 'HandThumb1'], P[S + 'HandThumb2'], [[S + 'HandThumb1', 1]]);
    const mcBase = [null, ['Trapezoid', 0], ['Capitate', 0], ['Hamate', 0.005], ['Hamate', -0.006]];
    for (let i = 1; i <= 4; i++) {
      const [pb, dt] = mcBase[i], base = by[pb + '_' + s].tail.clone().addScaledVector(T, dt);
      add(`Metacarpal${i + 1}_${s}`, `손허리뼈 ${i + 1}번 · ${FINGER_KO[i]} (${kn})`, 'hand', pb + '_' + s, base, P[S + 'Hand' + FINGER[i] + '1'], [[S + 'Hand', 1]]);
    }
    // 손가락뼈: 엄지 2마디, 나머지 3마디
    add(`HandProx1_${s}`, `첫마디뼈 · 엄지 (${kn})`, 'hand', 'Metacarpal1_' + s, P[S + 'HandThumb2'], P[S + 'HandThumb3'], [[S + 'HandThumb2', 1]]);
    add(`HandDist1_${s}`, `끝마디뼈 · 엄지 (${kn})`, 'hand', 'HandProx1_' + s, P[S + 'HandThumb3'], P[S + 'HandThumb4'], [[S + 'HandThumb3', 1]]);
    for (let i = 1; i <= 4; i++) {
      const fn = S + 'Hand' + FINGER[i], n = i + 1;
      add(`HandProx${n}_${s}`, `첫마디뼈 · ${FINGER_KO[i]} (${kn})`, 'hand', `Metacarpal${n}_${s}`, P[fn + '1'], P[fn + '2'], [[fn + '1', 1]]);
      add(`HandMid${n}_${s}`, `중간마디뼈 · ${FINGER_KO[i]} (${kn})`, 'hand', `HandProx${n}_${s}`, P[fn + '2'], P[fn + '3'], [[fn + '2', 1]]);
      add(`HandDist${n}_${s}`, `끝마디뼈 · ${FINGER_KO[i]} (${kn})`, 'hand', `HandMid${n}_${s}`, P[fn + '3'], P[fn + '4'], [[fn + '3', 1]]);
    }
  }

  // ── 다리: 볼기뼈 · 넙다리뼈 · 무릎뼈 · 정강뼈 · 종아리뼈 · 발목뼈 7 · 발허리뼈 5 · 발가락뼈 14 ──
  for (const [s, S, kn] of SIDES) {
    const x = s === 'L' ? -1 : 1, u = P[S + 'UpLeg'], k = P[S + 'Leg'], f = P[S + 'Foot'], t = P[S + 'ToeBase'];
    const si = V(x * 0.04, sY - 0.01, colZ(sY) + 0.01), z0 = zc(Hy);
    add('HipBone_' + s, `볼기뼈 (관골, ${kn})`, 'leg', 'Sacrum', si, u.clone(), [['Hips', 1]],
      { shape: [si, V(x * 0.06, Hy + 0.06, colZ(sY) + 0.035), V(x * 0.104 * kw, Hy + 0.09, z0 + 0.03), V(x * 0.124 * kw, Hy + 0.08, z0 - 0.02),
        V(x * 0.112 * kw, Hy + 0.035, z0 - 0.07), V(x * 0.1, u.y + 0.035, z0 - 0.06), V(u.x * 0.92, u.y, u.z - 0.01), V(x * 0.06, u.y - 0.04, z0 - 0.07),
        V(x * 0.012, u.y - 0.045, z0 - 0.075), V(x * 0.03, u.y - 0.085, z0 - 0.03), V(x * 0.06, u.y - 0.095, z0 + 0.03), V(x * 0.06, u.y - 0.02, z0 + 0.06), si] });
    add('Femur_' + s, `넙다리뼈 (대퇴골, ${kn})`, 'leg', 'HipBone_' + s, u, k, [[S + 'UpLeg', 1]]);
    add('Patella_' + s, `무릎뼈 (슬개골, ${kn})`, 'leg', 'Femur_' + s, k.clone().add(V(0, 0.035, -0.05)), k.clone().add(V(0, -0.01, -0.045)), [[S + 'UpLeg', 0.5], [S + 'Leg', 0.5]]);
    add('Tibia_' + s, `정강뼈 (경골, ${kn})`, 'leg', 'Femur_' + s, k.clone().add(V(-x * 0.008, -0.01, 0)), f.clone().add(V(-x * 0.012, 0, 0)), [[S + 'Leg', 1]]);
    add('Fibula_' + s, `종아리뼈 (비골, ${kn})`, 'leg', 'Tibia_' + s, k.clone().add(V(x * 0.03, -0.062, 0.016)), f.clone().add(V(x * 0.024, -0.014, 0.01)), [[S + 'Leg', 1]]);
    const fw = t.clone().sub(f).setY(0).normalize(), lat = V(x, 0, 0), up = V(0, 1, 0);
    const fp = (a_, l_, u_) => f.clone().addScaledVector(fw, a_).addScaledVector(lat, l_).addScaledVector(up, u_);
    const tar = (name, ko, parent, a_, l_, u_, len, drv = S + 'Foot') => add(name + '_' + s, `${ko} (${kn})`, 'foot', parent, fp(a_, l_, u_), fp(a_ + len, l_, u_ - len * 0.15), [[drv, 1]]);
    add('Talus_' + s, `목말뼈 (거골, ${kn})`, 'foot', 'Tibia_' + s, fp(0, 0, -0.01), fp(0.045, 0, -0.03), [[S + 'Foot', 1]]);
    add('Calcaneus_' + s, `발꿈치뼈 (종골, ${kn})`, 'foot', 'Talus_' + s, fp(-0.055, 0.004, -0.075), fp(0.045, 0.012, -0.07), [[S + 'Foot', 1]]);
    tar('Navicular', '발배뼈 (주상골)', 'Talus_' + s, 0.055, -0.012, -0.04, 0.012);
    tar('Cuboid', '입방뼈', 'Calcaneus_' + s, 0.07, 0.022, -0.075, 0.02);
    tar('CuneiformMed', '안쪽쐐기뼈', 'Navicular_' + s, 0.078, -0.02, -0.055, 0.018);
    tar('CuneiformInt', '중간쐐기뼈', 'Navicular_' + s, 0.08, -0.004, -0.05, 0.016);
    tar('CuneiformLat', '가쪽쐐기뼈', 'Navicular_' + s, 0.078, 0.012, -0.058, 0.017);
    // 발허리뼈: 쐐기뼈·입방뼈 → 발가락 뿌리 관절
    const mtp = t.clone().setY(Math.max(t.y, 0.012) + 0.016);
    const MT = [['CuneiformMed', -0.032, 0.005, 0], ['CuneiformInt', -0.012, 0.012, 0], ['CuneiformLat', 0.006, 0.006, 0], ['Cuboid', 0.022, -0.004, -0.006], ['Cuboid', 0.036, -0.018, 0.012]];
    const TOE = [[0.032, 0.025], [0.027, 0.014, 0.01], [0.024, 0.012, 0.009], [0.021, 0.011, 0.009], [0.018, 0.009, 0.008]];
    const TOE_KO = ['엄지발가락', '둘째발가락', '셋째발가락', '넷째발가락', '새끼발가락'];
    MT.forEach(([pb, l_, a_, bl], i) => {
      const base = by[pb + '_' + s].tail.clone().addScaledVector(lat, bl), head = mtp.clone().addScaledVector(lat, l_).addScaledVector(fw, a_);
      add(`Metatarsal${i + 1}_${s}`, `발허리뼈 ${i + 1}번 (${kn})`, 'foot', pb + '_' + s, base, head, [[S + 'Foot', 1]]);
      let prev = `Metatarsal${i + 1}_${s}`, p0 = head;
      TOE[i].forEach((len, j) => {
        const nm = ['Prox', TOE[i].length === 2 ? 'Dist' : 'Mid', 'Dist'][j], ko = { Prox: '첫마디뼈', Mid: '중간마디뼈', Dist: '끝마디뼈' }[nm];
        const p1 = p0.clone().addScaledVector(fw, len).add(V(0, -0.004, 0));
        const d = add(`Foot${nm}${i + 1}_${s}`, `${ko} · ${TOE_KO[i]} (${kn})`, 'foot', prev, p0, p1, [[S + 'ToeBase', 1]]);
        prev = d.name; p0 = p1;
      });
    });
  }
  return { defs, by };
}

// 템플릿 만들 때 한 번: 뼈 200개를 만들어 조종 뼈 밑에 붙이고, 조종 정보(오프셋 행렬)를 계산
// N: Mixamo 이름(접두어 없이) → 뼈. 반환된 bones 는 스켈레톤 뒤쪽에 붙임
export function buildAnatomy(root, N, P, opt) {
  root.updateMatrixWorld(true);
  const { defs, by } = layout(P, opt);
  const _m = new THREE.Matrix4(), up = V(0, 1, 0);
  const bones = [];
  for (const d of defs) {
    const dir = d.tail.clone().sub(d.head);
    const q = dir.lengthSq() > 1e-10 ? new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()) : new THREE.Quaternion();
    d.BW = new THREE.Matrix4().compose(d.head, q, V(1, 1, 1));            // 기본 자세의 월드 행렬
    d.len = d.head.distanceTo(d.tail);
    const parentObj = d.parent ? by[d.parent].bone : N.Hips;
    const PW = d.parent ? by[d.parent].BW : N.Hips.matrixWorld;
    const b = new THREE.Bone(); b.name = d.full;
    b.matrix.multiplyMatrices(_m.copy(PW).invert(), d.BW);
    b.matrix.decompose(b.position, b.quaternion, b.scale);
    b.matrixAutoUpdate = false;
    parentObj.add(b); b.updateMatrixWorld(true);
    d.bone = b; bones.push(b);
    // 조종: 오프셋 = (조종 뼈 기본 월드)⁻¹ × (이 뼈 기본 월드)
    d.O = d.drv.map(([n]) => new THREE.Matrix4().copy(N[n].matrixWorld).invert().multiply(d.BW));
    if (d.twist) {
      const D = N[d.drv[0][0]], C = N[d.twist.child];
      const qD = D.getWorldQuaternion(new THREE.Quaternion()), qC = C.getWorldQuaternion(new THREE.Quaternion());
      d.twist.L0inv = qD.clone().invert().multiply(qC).invert();
      d.twist.axis = C.getWorldPosition(V()).sub(D.getWorldPosition(V())).applyQuaternion(qD.clone().invert()).normalize();
    }
    // 부모와 같은 조종 뼈 하나만 따르면 상대 위치가 변하지 않음 → 매 프레임 계산 안 함
    const key = (x) => x.twist ? null : JSON.stringify(x.drv);
    d.dyn = !(key(d) && (d.parent ? key(by[d.parent]) === key(d) : key(d) === '[["Hips",1]]'));
    // 표시용 모양(뼈 기준 좌표)
    const inv = d.BW.clone().invert();
    d.local = { head: V(), tail: d.tail.clone().applyMatrix4(inv), shape: d.shape ? d.shape.map(p => p.clone().applyMatrix4(inv)) : null };
    b.userData.anat = { ko: d.ko, group: d.group, parent: d.parent ? 'anat_' + d.parent : null, tail: d.local.tail, shape: d.local.shape };
  }
  root.updateMatrixWorld(true);
  // 조종 뼈 → 그 뼈가 움직이는 해부학 뼈들 (총상 표면 찾기용)
  const deformOf = {};
  for (const d of defs) for (const [n] of d.drv) (deformOf[n] ||= []).push(d.full);
  // 몸에 입힌 가중치 옮기기: 조종 뼈 이름 → 대표 해부학 뼈
  const near = (y) => defs.filter(d => d.vh !== undefined).reduce((a, d) => Math.abs(d.vh - y) < Math.abs(a.vh - y) ? d : a).full;
  const rep = { Hips: 'anat_Sacrum', Spine: near(P.Spine.y), Spine1: near(P.Spine1.y), Spine2: near(P.Spine2.y), Neck: near(P.Neck.y), Head: 'anat_Occipital' };
  for (const [s, S] of SIDES) {
    Object.assign(rep, { [S + 'Shoulder']: `anat_Clavicle_${s}`, [S + 'Arm']: `anat_Humerus_${s}`, [S + 'Hand']: `anat_Capitate_${s}`,
      [S + 'HandThumb1']: `anat_Metacarpal1_${s}`, [S + 'HandThumb2']: `anat_HandProx1_${s}`, [S + 'HandThumb3']: `anat_HandDist1_${s}`,
      [S + 'UpLeg']: `anat_Femur_${s}`, [S + 'Leg']: `anat_Tibia_${s}`, [S + 'Foot']: `anat_Talus_${s}`, [S + 'ToeBase']: `anat_FootProx3_${s}` });
    for (let i = 1; i <= 4; i++) ['Prox', 'Mid', 'Dist'].forEach((nm, j) => { rep[S + 'Hand' + FINGER[i] + (j + 1)] = `anat_Hand${nm}${i + 1}_${s}`; });
  }
  // 척추 가중치: 높이로 이웃한 두 척추뼈 사이 (엉치뼈 ~ 뒤통수뼈)
  const col = [{ full: 'anat_Sacrum', y: P.Hips.y }, ...defs.filter(d => d.vh !== undefined).map(d => ({ full: d.full, y: d.vh })), { full: 'anat_Occipital', y: P.Head.y }];
  const spineW = (y) => {
    if (y <= col[0].y) return [[col[0].full, 1]];
    for (let i = 0; i < col.length - 1; i++) if (y < col[i + 1].y) { const t = (y - col[i].y) / (col[i + 1].y - col[i].y); return [[col[i].full, 1 - t], [col[i + 1].full, t]]; }
    return [[col[col.length - 1].full, 1]];
  };
  const forearm = {};
  for (const [s, S] of SIDES) forearm[S + 'ForeArm'] = { f: P[S + 'ForeArm'].clone(), h: P[S + 'Hand'].clone(), ulna: `anat_Ulna_${s}`, radius: `anat_Radius_${s}` };
  return { bones, defs, deformOf, rep, spineW, forearm, count: defs.length };
}

// 병사(복제본)마다: 매 프레임 조종 뼈 → 해부학 뼈
const _W = new THREE.Matrix4(), _I = new THREE.Matrix4(), _M = new THREE.Matrix4(), _R = new THREE.Matrix4();
const _p = V(), _q = new THREE.Quaternion(), _s = V(), _pa = V(), _qa = new THREE.Quaternion(), _sa = V(), _q0 = new THREE.Quaternion();
const _qD = new THREE.Quaternion(), _qC = new THREE.Quaternion(), _qt = new THREE.Quaternion(), _qI = new THREE.Quaternion(), _t1 = V(), _t2 = V();
export class AnatomyRig {
  constructor(model, A) {
    const by = {};
    model.traverse(o => { if (o.name) by[o.name] = o; });
    this.items = A.defs.map(d => ({
      d, bone: by[d.full], parent: d.parent ? by['anat_' + d.parent] : by.mixamorigHips,
      drv: d.drv.map(([n, w], k) => ({ o: by['mixamorig' + n], w, O: d.O[k] })),
      tw: d.twist ? { c: by['mixamorig' + d.twist.child], ...d.twist } : null,
    }));
  }
  update() {
    for (const it of this.items) {
      const b = it.bone, PW = it.parent.matrixWorld;
      if (!it.d.dyn) { b.matrixWorld.multiplyMatrices(PW, b.matrix); continue; }
      if (it.tw) {
        // 손목 비틀림 중 아래팔 축 둘레 성분만 떼어 k 만큼
        const D = it.drv[0].o; D.matrixWorld.decompose(_t1, _qD, _t2); it.tw.c.matrixWorld.decompose(_t1, _qC, _t2);
        _qt.copy(_qD).invert().multiply(_qC).multiply(it.tw.L0inv);
        const a = it.tw.axis, d = _qt.x * a.x + _qt.y * a.y + _qt.z * a.z;
        _qt.set(a.x * d, a.y * d, a.z * d, _qt.w);
        if (_qt.lengthSq() < 1e-9) _qt.identity(); else _qt.normalize();
        _qI.identity().slerp(_qt, it.tw.k);
        _W.multiplyMatrices(D.matrixWorld, _R.makeRotationFromQuaternion(_qI)).multiply(it.drv[0].O);
      } else if (it.drv.length === 1) _W.multiplyMatrices(it.drv[0].o.matrixWorld, it.drv[0].O);
      else {
        // 여러 조종 뼈 섞기: 위치·크기는 가중 평균, 회전은 정규화한 가중 합
        _pa.set(0, 0, 0); _sa.set(0, 0, 0); _qa.set(0, 0, 0, 0);
        it.drv.forEach((e, k) => {
          _M.multiplyMatrices(e.o.matrixWorld, e.O).decompose(_p, _q, _s);
          if (k === 0) _q0.copy(_q); else if (_q.dot(_q0) < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);
          _pa.addScaledVector(_p, e.w); _sa.addScaledVector(_s, e.w);
          _qa.set(_qa.x + _q.x * e.w, _qa.y + _q.y * e.w, _qa.z + _q.z * e.w, _qa.w + _q.w * e.w);
        });
        _W.compose(_pa, _qa.normalize(), _sa);
      }
      b.matrix.multiplyMatrices(_I.copy(PW).invert(), _W);
      b.matrixWorld.copy(_W);
    }
  }
}
