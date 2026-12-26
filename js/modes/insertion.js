// 강습 작전 투입·탈출 연출
//   · 수송기 화물칸 (빨간 불 → 초록 불) → 뒷문으로 뛰어내림 (1인칭: 몸이 앞으로 쏠리며 아래를 봄)
//   · 자유 낙하 (바람 줄기·흔들림) → 고도 55m 또는 점프 키로 낙하산 (오른손이 가슴 손잡이를 당김 → 펼쳐지며 덜컹)
//   · 낙하산 조종 (양손이 조종줄을 쥠, 도는 쪽 손이 내려감) → 착지하면 낙하산이 앞으로 무너지고 총을 다시 듦
//   · 탈출: 다목적 헬기 (주 회전날개·꼬리 회전날개·스키드·열린 옆문)
import * as THREE from 'three';
import { planeModel, heliModel } from '../assets/aircraft.js';
import { makeArms } from '../assets/arms.js';
export { planeModel, heliModel };
export { canopyModel };   // 멀티: 동료 아바타 낙하산

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.15, ...o });
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
function box(g, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }
function cyl(g, r0, r1, h, m, x, y, z, rx = 0, ry = 0, rz = 0, seg = 12) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }
const noShadow = (g) => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); return g; };

// ── 낙하산 (램에어 9칸 날개): 아래로 휜 날개 · 부푼 윗면 · 앞쪽 공기 입구 · 칸막이 · 끝 안정판 · 줄 4단 → 슬라이더 → 라이저 → 어깨 ──
//   wing 의 크기를 바꾼 뒤 sync() 를 부르면 줄이 날개를 따라감
const CELLS = 9, SPAN = 7.4, CHORD = 2.7, ARC_R = 5.2, WY = 5.0, WZ = -1.8;
const airfoil = (u) => 0.13 * CHORD * (1.48 * Math.sqrt(u) - 0.63 * u - 1.76 * u * u + 1.42 * u ** 3 - 0.5 * u ** 4);   // 두께 (앞 0 → 뒤 1)
let canopyRes = null;
function canopyParts() {
  if (canopyRes) return canopyRes;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = 'rgba(0,0,0,.09)'; c.lineWidth = 1; for (let i = 0; i < 256; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); }   // 립스톱 격자
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 2); c.lineTo(256, 2); c.moveTo(2, 0); c.lineTo(2, 256); c.stroke();   // 박음질 솔기
  for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(60,50,30,${Math.random() * 0.06})`; c.beginPath(); c.ellipse(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 30, 6 + Math.random() * 20, Math.random() * 3, 0, 7); c.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  // 날개 위 점: s = -1..1 (폭), u = 0..1 (앞→뒤), up = 윗면/아랫면
  const NS = CELLS * 6, NC = 18;
  const P = (s, u, up, puff = true) => {
    const ph = s * (SPAN / 2) / ARC_R, cellF = ((s + 1) / 2 * CELLS) % 1;
    const bulge = puff ? Math.sin(Math.PI * cellF) * (up ? 0.07 : -0.03) * Math.sin(Math.PI * Math.min(1, u * 1.2)) : 0;
    const th = airfoil(u), yy = up ? th * 0.78 + bulge : -th * 0.22 + bulge, r = ARC_R - yy;
    return [Math.sin(ph) * r, Math.cos(ph) * r - ARC_R, (u - 0.5) * CHORD];   // z: 앞(-) → 뒤(+)
  };
  const surf = (up) => {
    const pos = [], uv = [], col = [], idx = [], u0 = up ? 0 : 0.09;   // 아랫면은 앞쪽 공기 입구만큼 비움
    for (let i = 0; i <= NS; i++) for (let j = 0; j <= NC; j++) {
      const s = i / NS * 2 - 1, u = u0 + (1 - u0) * (j / NC) ** 1.4;
      pos.push(...P(s, u, up)); uv.push(i / NS * CELLS, u * 3);
      const cell = Math.min(CELLS - 1, Math.floor(i / NS * CELLS)), base = new THREE.Color(cell === 4 ? 0x5c6440 : cell % 2 ? 0x7d875a : 0x6c7650);
      if (!up) base.multiplyScalar(0.72);
      col.push(base.r, base.g, base.b);
    }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NC; j++) { const a = i * (NC + 1) + j, b = a + NC + 1; if (up) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // 칸막이 (날개꼴 판) — 끝 두 장은 아래로 늘어진 안정판까지
  const ribs = [];
  for (let k = 0; k <= CELLS; k++) {
    const s = k / CELLS * 2 - 1, pos = [], idx = [], N = 14;
    for (let j = 0; j <= N; j++) { const u = j / N; pos.push(...P(s, u, true, false), ...P(s, Math.max(u, 0.09), false, false)); }
    for (let j = 0; j < N; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    if (k === 0 || k === CELLS) {   // 안정판: 아랫면에서 아래로 늘어진 삼각 천
      const n = pos.length / 3, A = P(s, 0.2, false, false), B = P(s, 0.85, false, false), C = P(s, 0.55, false, false);
      const out = Math.sign(s) * 0.05; pos.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0] + out, C[1] - 0.75, C[2]); idx.push(n, n + 1, n + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); ribs.push(g);
  }
  // 줄 붙는 점 (아랫면, 하중 칸막이마다 A·B·C·D 4단) + 뒤끝 조종줄
  const att = [];
  for (let k = 0; k <= CELLS; k += 1) { if (k % 2 && k !== CELLS) continue; const s = k / CELLS * 2 - 1; for (const [u, grp] of [[0.12, 0], [0.33, 0], [0.58, 1], [0.85, 1]]) att.push({ p: P(s, u, false, false), side: s < 0 ? -1 : 1, grp }); }
  for (const s of [-1, -0.82, -0.62, 0.62, 0.82, 1]) att.push({ p: P(s, 1, false, false), side: s < 0 ? -1 : 1, grp: 2 });
  canopyRes = {
    top: surf(true), bot: surf(false), ribs, att,
    mTop: new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.92, emissive: 0x23251a, side: THREE.DoubleSide }),
    mRib: new THREE.MeshStandardMaterial({ color: 0x5f6844, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x15160e }),
    mLine: new THREE.LineBasicMaterial({ color: 0x24241f, transparent: true, opacity: 0.85 }),
    mStrap: new THREE.MeshStandardMaterial({ color: 0x2d3024, roughness: 0.9 }),
    mSlider: new THREE.MeshStandardMaterial({ color: 0x6c7650, emissive: 0x1a1c12, roughness: 0.95, side: THREE.DoubleSide }),
  };
  return canopyRes;
}
function canopyModel() {
  const R = canopyParts(), g = new THREE.Group(), wing = new THREE.Group(); wing.position.set(0, WY, WZ); g.add(wing);
  for (const geo of [R.top, R.bot]) wing.add(new THREE.Mesh(geo, R.mTop));
  for (const r of R.ribs) wing.add(new THREE.Mesh(r, R.mRib));
  // 라이저 (어깨 → 1m 위) · 슬라이더 (줄 중간, 날개 쪽으로 내려온 상태)
  const RT = [[-0.26, 1.05, -0.12], [-0.3, 1.02, 0.08], [0.26, 1.05, -0.12], [0.3, 1.02, 0.08]];   // 앞·뒤 라이저 끝 (좌·우)
  for (const [x, y, z] of RT) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.0, 0.012), R.mStrap); m.position.set(x * 0.85, y / 2, z * 0.5); m.rotation.z = -x * 0.1; g.add(m); }
  const slider = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45, 4, 3), R.mSlider); slider.rotation.x = -Math.PI / 2; slider.position.set(0, 1.55, -0.05); g.add(slider);
  const n = R.att.length, lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 6 + 8 * 6), 3));
  const lines = new THREE.LineSegments(lg, R.mLine); lines.frustumCulled = false; g.add(lines);
  const v = new THREE.Vector3();
  const sync = () => {
    wing.updateMatrix();
    const a = lg.attributes.position.array; let o = 0;
    // 캐스케이드: 각 줄은 날개 → 슬라이더 높이의 모임점(라이저 방향) 으로 모임
    for (const A of R.att) {
      v.set(...A.p).applyMatrix4(wing.matrix);
      const rt = RT[(A.side > 0 ? 2 : 0) + (A.grp ? 1 : 0)];
      const cx = rt[0] + (v.x - rt[0]) * 0.18, cy = 1.55 + (v.y - 1.55) * 0.12, cz = rt[2] + (v.z - rt[2]) * 0.15;
      a[o++] = v.x; a[o++] = v.y; a[o++] = v.z; a[o++] = cx; a[o++] = cy; a[o++] = cz;
    }
    // 슬라이더 아래: 모임점 → 라이저 끝 (8줄)
    for (let i = 0; i < 4; i++) for (const d of [-0.04, 0.04]) { const rt = RT[i]; a[o++] = rt[0] * 1.18 + d; a[o++] = 1.55; a[o++] = rt[2] * 1.3; a[o++] = rt[0]; a[o++] = rt[1]; a[o++] = rt[2] * 0.5; }
    lg.attributes.position.needsUpdate = true;
    slider.scale.set(Math.min(1.6, 0.6 + wing.scale.x), 1, 1);
  };
  sync();
  noShadow(g);
  return { g, wing, sync };
}

// ── 1인칭 팔 (낙하 중에만): 어깨·손 위치만 주면 팔꿈치를 굽혀 두 토막으로 그림 ──
function armRig() {
  const g = new THREE.Group();
  const sleeve = mat(0x4d5536, { roughness: 0.95 }), glove = mat(0x1c1c1a, { roughness: 0.8 });
  const unit = new THREE.CylinderGeometry(1, 1, 1, 8); unit.translate(0, 0.5, 0);
  const arms = [-1, 1].map(side => {
    const up = new THREE.Mesh(unit, sleeve), lo = new THREE.Mesh(unit, sleeve);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.095, 0.1), glove);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.05, 8), glove);
    g.add(up, lo, hand, cuff);
    return { side, up, lo, hand, cuff, h: V(side * 0.5, -0.1, -0.5), tgt: V() };
  });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2b2b26 })); lines.frustumCulled = false; g.add(lines);
  g.traverse(o => { o.frustumCulled = false; o.renderOrder = 5; });
  noShadow(g); g.visible = false;
  return { g, arms, lines };
}
// ── 위팔: 팔꿈치(t=0) → 어깨(t=1) 단위 관 (굵기 1, 길이 1 → 매 프레임 크기 조절) ──
//   이두 · 삼각근 볼록 · 팔꿈치 안쪽에 접힌 천 주름 · 어깨에서 늘어진 세로 주름
//   bare: 팔꿈치 위로 드러난 맨살 비율 (짧은 소매), 그 위에 두 겹 말린 소맷단, 긴 소매(0)면 전부 천
//   맨살 UV 는 팔뚝 문신 무늬의 팔꿈치 쪽을 이어 받음 (소매를 걷은 대원)
export function upperArmGeo(bare, C, mus = 0) {
  const RAD = 36, T0 = -0.16, rows = 64, pos = [], uv = [], idx = [], g = new THREE.BufferGeometry();
  const G = (x, s) => Math.exp(-(x * x) / (2 * s * s)), sm = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  const short = bare > 0, cuff0 = bare, cuff1 = bare + 0.11;
  const rowT = [];
  for (let i = 0; i <= rows; i++) rowT.push(T0 + (1 - T0) * i / rows);
  if (short) for (const t of [cuff0 - 0.004, cuff0 + 0.002]) rowT.push(t);   // 맨살 → 소맷단 경계를 날카롭게
  rowT.sort((a, b) => a - b);
  const skinRows = [], clothRows = [];
  rowT.forEach((t, i) => {
    const cloth = !short || t >= cuff0;
    (cloth ? clothRows : skinRows).push(i);
    for (let j = 0; j <= RAD; j++) {
      const a = j / RAD * Math.PI * 2;
      // 맨몸 굵기: 팔꿈치 0.74 → 이두 1.0 (앞쪽 -z 볼록) → 삼각근 1.1
      let r = 0.74 + 0.26 * sm((t + 0.05) / 0.45) + 0.1 * sm((t - 0.62) / 0.3);
      r *= 1 + 0.1 * G(t - 0.45, 0.16) * Math.max(0, -Math.cos(a)) + 0.05 * G(t - 0.8, 0.12) * Math.max(0, Math.sin(a) * 0.5 + 0.5);
      // 근육질 (대원): 이두 봉우리(앞) · 삼두 말굽(뒤) · 삼각근 갈래(옆 위) · 근육 사이 골
      const fr = Math.max(0, -Math.cos(a)), bk = Math.max(0, Math.cos(a)), sd = Math.abs(Math.sin(a));
      r *= 1 + mus * (0.16 * G(t - 0.42, 0.14) * fr ** 1.5 + 0.11 * G(t - 0.55, 0.17) * bk ** 1.3 - 0.05 * G(t - 0.62, 0.1) * G(Math.cos(a) - 0.45, 0.12)
        + 0.1 * G(t - 0.86, 0.1) * (0.5 + 0.5 * sd) - 0.035 * G(t - 0.72, 0.05) * sd);
      if (t < 0) r *= 1 - 0.18 * sm(-t / 0.16);   // 팔꿈치 아래로 팔뚝 소매 속에 묻힘
      if (cloth) {
        let off = 0.07;
        if (short && t < cuff1 + 0.02) {   // 두 겹 말린 소맷단
          const e = t - cuff0;
          off = 0.06 + 0.075 * G(e - 0.03, 0.018) + 0.07 * G(e - 0.075, 0.018) + 0.012 * Math.sin(a * 3 + e * 30);
          off = off * (1 - sm((t - cuff1) / 0.03)) + 0.08 * sm((t - cuff1) / 0.03);
        } else {
          // 팔꿈치 안쪽(-z, 앞)으로 몰린 가로 주름 + 어깨에서 내려오는 세로 주름
          const front = Math.max(0, -Math.cos(a));
          off += (0.035 * Math.sin(t * 46 + 1.7 * Math.sin(a * 2)) + 0.02 * Math.sin(t * 83 + a * 3)) * G(t - 0.12, 0.13) * (0.4 + 0.6 * front)
            + 0.018 * Math.sin(a * 5 + t * 4) * sm((t - 0.35) / 0.4) + 0.012 * Math.sin(a * 9 - t * 7);
        }
        r += off;
      }
      pos.push(Math.sin(a) * r, t, Math.cos(a) * r);
      const vv = cloth ? t * 0.3 : C.ZJ + C.CUFF + 0.29 * (0.96 - 0.5 * Math.max(0, t) / Math.max(0.01, bare));
      uv.push(j / RAD * (cloth ? 0.32 : 0.26), vv);
    }
  });
  const W = RAD + 1, groups = [];
  const strip = (rowsIdx, mi) => {
    const start = idx.length;
    for (const i of rowsIdx) { if (i + 1 >= rowT.length) continue; if (mi === 0 && rowT[i + 1] >= cuff0 + 0.001) continue;
      for (let j = 0; j < RAD; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); } }
    groups.push([start, idx.length - start, mi]);
  };
  if (short) strip(skinRows, 0);
  strip(short ? clothRows.concat(skinRows.length ? [skinRows[skinRows.length - 1]] : []).sort((a, b) => a - b) : clothRows, 1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  for (const [s, c, m] of groups) g.addGroup(s, c, m);
  g.computeVertexNormals();
  return g;
}

// ── 1인칭 팔 (실제 손 모델: 장갑 · 손가락 마디 · 걷은 소매) — 손 위치·방향·손 모양·팔꿈치를 목표로 부드럽게 따라감 ──
//   어깨 → 위팔 → 팔꿈치 → 팔뚝 → 손을 두 마디 IK 로 이음 (팔 길이를 넘는 손 목표는 어깨 쪽으로 당김)
//   대원마다 어깨 너비 · 팔 길이 · 팔뚝 / 위팔 굵기 · 소매(긴 / 걷음 / 반소매)가 다름
function realArms(L) {
  const A = makeArms(L, { player: true }), g = new THREE.Group();
  const gripM = mat(0x2a2b24, { roughness: 0.7 }), handleM = mat(0xb8a640, { roughness: 0.5 });
  const arms = [-1, 1].map(side => {
    const api = A.arm(side); g.add(api.group);
    const tog = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), gripM); tog.rotation.z = Math.PI / 2; tog.position.set(0, -0.025, -0.045); api.hand.add(tog);
    const upper = new THREE.Mesh(new THREE.BufferGeometry(), [A.materials.skin, A.materials.shirt]); upper.castShadow = false; g.add(upper);
    return { side, api, tog, upper, p: V(side * 0.5, -0.4, -0.5), q: new THREE.Quaternion(), pose: A.poses.relaxed, el: V(side * 0.4, -0.5, 0.1), tp: V(), tq: new THREE.Quaternion(), tel: V() };
  });
  // 오른손 개방 손잡이 (당기는 동안 쥐고, 당긴 뒤 놓침)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 8), handleM); handle.rotation.z = Math.PI / 2; handle.position.set(0, -0.025, -0.045); arms[1].api.hand.add(handle);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2b2b26 })); g.add(lines);
  g.traverse(o => { o.frustumCulled = false; });
  noShadow(g); g.visible = false;
  return { g, arms, lines, handle, A, real: true };
}
// 손가락 방향 F(손 -z) · 손등 방향 B(손 +y) → 회전
const _m4 = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();
function handQ(q, F, B) { _z.copy(F).normalize().negate(); _y.copy(B).addScaledVector(_z, -B.dot(_z)).normalize(); _x.crossVectors(_y, _z); return q.setFromRotationMatrix(_m4.makeBasis(_x, _y, _z)); }

const _a = V(), _b = V(), _e = V(), _d = V(), _s = V(), _j = V(), _q = new THREE.Quaternion(), UP = V(0, 1, 0);
function limb(m, a, b, r) { _d.subVectors(b, a); const L = _d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, _d.normalize()); m.scale.set(r, L, r); }

const ALT_PLANE = 165, ALT_RE = 125, OPEN_AT = 52, PLANE_SPD = 52;

export class Insertion {
  // ctx: { scene, camera, player, audio, effects, hud, physics }
  constructor(ctx) {
    this.c = ctx; this.on = false; this.hideVM = false; this.camPos = null; this.roll = 0; this.kick = 0; this.fovAdd = 0;
    this.root = new THREE.Group(); ctx.scene.add(this.root);
    this.plane = planeModel(); this.plane.g.visible = false; this.root.add(this.plane.g);
    this.canopy = canopyModel(); this.canopy.g.visible = false; this.root.add(this.canopy.g);
    this.rig = ctx.kit ? realArms(ctx.kit.lib) : armRig(); this.root.add(this.rig.g);
    this.heli = heliModel(); this.heli.g.visible = false; this.root.add(this.heli.g);
    this.dead = [];   // 착지 뒤 무너지는 낙하산들
    this.tmp = V(); this.cp = V();
  }
  // g: 내릴 땅 지점, first: 첫 투입 (재투입은 짧게)
  begin(g, yaw, first) {
    const { player } = this.c;
    this.on = true; this.stage = 'plane'; this.t = 0; this.g = g.clone(); this.first = first;
    const alt = g.y + (first ? ALT_PLANE : ALT_RE);
    this.jumpAt = first ? 4.4 : 2.6; this.greenAt = this.jumpAt - 1.3; this.pt = 0;
    // 수송기는 목표 쪽을 등지고 지나감 → 뒷문(뒤)을 보면 목표 방향
    this.dir = V(-Math.sin(yaw), 0, -Math.cos(yaw)).negate();
    const ty = Math.atan2(this.dir.x, this.dir.z);
    const P = this.plane; P.g.visible = true; P.g.rotation.set(0, ty, 0);
    // 뛰어내리는 순간(점프 0.8초 뒤) 경사로 끝이 목표 위에 오도록 출발점 잡기
    const lead = (this.jumpAt + 0.8) * PLANE_SPD - 10.2;
    this.p0 = V(g.x, alt, g.z).addScaledVector(this.dir, -lead);
    P.g.position.copy(this.p0);
    this.setLight(false);
    player.hold = true; player.chute = null; player.chuteLanded = false; player.chuteOpen = false;
    player.yaw = ty; player.pitch = -0.08;
    this.hideVM = false; this.camPos = V(); this.kick = 0; this.roll = 0; this.fovAdd = 0;
    this.place();
    this.c.audio.planeHum?.(first ? 6 : 4);
  }
  setLight(go) {
    const P = this.plane; this.green = go;
    P.red.material.color.setHex(go ? 0x2a0a08 : 0xff2a1a); P.green.material.color.setHex(go ? 0x30ff50 : 0x0a1a0c);
    if (P.tint) P.tint(go); else { P.inner.emissive.setHex(go ? 0x062a0a : 0x2a0606); P.floor.emissive.setHex(go ? 0x041a06 : 0x1a0404); }
  }
  // 수송기 안: 화물칸 바닥 위, 뒷문 쪽을 보고 섬. 몸통도 같이 옮김 (적·소리 기준점)
  local(lx, ly, lz, out) { const P = this.plane.g; return out.set(lx, ly, lz).applyEuler(P.rotation).add(P.position); }
  place() {
    const { player } = this.c;
    this.local(0, 1.62, -3.6, this.camPos);
    player.body.setTranslation({ x: this.camPos.x, y: this.camPos.y - 1.62 + player.hh + 0.35, z: this.camPos.z }, true);
  }
  // 점프 키·사격으로 초록 불 뒤 바로 뛰기
  wantJump() { if (this.stage === 'plane' && this.t > this.greenAt) this.jumpAt = Math.min(this.jumpAt, this.t); }
  update(dt, fire = false) {
    const P = this.plane;
    if (P.g.visible) {   // 수송기는 뛰어내린 뒤에도 계속 날아감
      this.pt += dt; P.g.position.copy(this.p0).addScaledVector(this.dir, PLANE_SPD * this.pt); P.spin?.(dt);
      if (this.pt > 24) P.g.visible = false;
    }
    for (let i = this.dead.length - 1; i >= 0; i--) {   // 무너진 낙하산: 앞으로 쓰러지며 땅에 깔림 → 몇 초 뒤 치움
      const D = this.dead[i]; D.t += dt; const k = Math.min(1, D.t / 1.6), e = k * k * (3 - 2 * k);
      D.g.rotation.x = -1.45 * e; D.g.position.y = D.y - 0.6 * e; D.wing.scale.set(1, 1 - 0.7 * e, 1 - 0.3 * e); D.sync();
      if (D.t > 7) { this.root.remove(D.g); this.dead.splice(i, 1); }
    }
    if (!this.on) return null;
    const { player, audio, effects, hud, camera } = this.c;
    this.t += dt;
    let res = null;
    if (this.stage === 'plane') {
      if (player.jumpQueued || fire) { player.jumpQueued = false; this.wantJump(); }
      if (!this.green && this.t >= this.greenAt) { this.setLight(true); audio.hudBlip?.(2); }
      hud.waveBanner(this.green ? '초록 불 · 점프! [점프]' : '강하 대기 · 빨간 불');
      this.place();
      // 화물칸 흔들림
      this.roll = Math.sin(this.t * 1.7) * 0.012; this.kick = Math.sin(this.t * 2.3) * 0.006;
      if (this.t >= this.jumpAt) { this.stage = 'jump'; this.st = 0; audio.throwWhoosh?.(); this.jp = player.pitch; }
    } else if (this.stage === 'jump') {
      // 0.8초: 뒷문 끝까지 달려 나가며 몸이 앞으로 쏠림 → 아래를 내려다봄
      this.st += dt; const k = Math.min(1, this.st / 0.8), e = k * k;
      this.local(0, 1.62 - 2.2 * e - (k > 0.55 ? (k - 0.55) * 4 : 0), -3.6 - 6.6 * k, this.camPos);
      player.pitch = this.jp + (-1.05 - this.jp) * (k * k * (3 - 2 * k));
      this.roll = Math.sin(k * Math.PI) * 0.18; this.hideVM = k > 0.35;
      player.body.setTranslation({ x: this.camPos.x, y: this.camPos.y - 1.62 + player.hh + 0.35, z: this.camPos.z }, true);
      if (k >= 1) {
        this.stage = 'free'; this.st = 0; this.camPos = null; player.jumpQueued = false;
        player.hold = false; player.chute = 'free'; player.chuteOpen = false; player.vel.set(0, -3, 0);
        player.computeEye(player.currEye); player.prevEye.copy(player.currEye);
        hud.waveBanner(null); audio.windRush?.(1);
        this.rig.g.visible = true; this.pose = 'free';
      }
    } else if (this.stage === 'free') {
      this.st += dt;
      const alt = this.altitude();
      hud.waveBanner(`자유 낙하 · 고도 ${Math.round(alt)}m · [점프] 낙하산`);
      this.roll = Math.sin(this.st * 9) * 0.02 + (Math.random() - 0.5) * 0.02; this.kick = (Math.random() - 0.5) * 0.015;
      this.fovAdd = Math.min(10, this.st * 6);
      this.guide(dt, 3);
      this.wind(Math.min(1, -player.vel.y / 40));
      if ((player.chuteOpen && this.st > 1.2) || alt < OPEN_AT || player.chuteLanded) this.openChute();
      player.chuteOpen = false;
    } else if (this.stage === 'open' || this.stage === 'chute') {
      this.st += dt;
      if (this.stage === 'open') {
        const k = Math.min(1, this.st / 2.0);
        // 펼쳐지면 고개를 들어 낙하산을 확인 → 다시 앞을 봄
        if (this.st > 0.3) {
          const u = Math.min(1, (this.st - 0.3) / 1.7), sm = (a) => a * a * (3 - 2 * a);
          if (this.p0p == null) this.p0p = player.pitch;
          player.pitch = u < 0.4 ? this.p0p + (1.0 - this.p0p) * sm(u / 0.4) : u < 0.6 ? 1.0 : 1.0 + (-0.25 - 1.0) * sm((u - 0.6) / 0.4);
        }
        if (this.st > 0.25 && !this.canopy.g.visible) {   // 펼쳐짐: 덜컹 + 펄럭
          this.canopy.g.visible = true; audio.chuteOpen?.(); effects.shake = Math.max(effects.shake, 1.4);
          player.vel.y = Math.max(player.vel.y, -16); this.kickV = 0.5;
        }
        const s = Math.max(0, Math.min(1, (this.st - 0.25) / 0.6)), o = 1 + Math.sin(s * Math.PI) * 0.12;
        this.canopy.wing.scale.set((0.15 + 0.85 * s) * o, 0.4 + 0.6 * s, 0.3 + 0.7 * s); this.canopy.sync();
        this.fovAdd *= 1 - Math.min(1, dt * 4);
        if (this.st > 0.9) this.pose = 'chute';
        if (k >= 1) { this.stage = 'chute'; this.p0p = null; }
      }
      this.kickV = (this.kickV || 0) * Math.exp(-dt * 3.5); this.kick = this.kickV * Math.sin(this.st * 14) * 0.25 + this.kickV * 0.3;
      this.roll += ((this.steer || 0) * -0.08 - this.roll) * Math.min(1, dt * 3);
      const alt = this.altitude();
      if (this.stage === 'chute') hud.waveBanner(`낙하산 · 고도 ${Math.round(alt)}m`);
      this.guide(dt, 2.5);
      this.wind(0.25);
      // 낙하산은 몸 위에서 진행 방향을 따라 천천히 돎
      const C = this.canopy.g; player.eye(1, this.cp); C.position.set(this.cp.x, this.cp.y - 0.3, this.cp.z);
      const hv = Math.hypot(player.vel.x, player.vel.z), hd = hv > 0.8 ? Math.atan2(-player.vel.x, -player.vel.z) : player.yaw;
      let dy = hd - C.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); C.rotation.y += dy * Math.min(1, dt * 1.5);
      C.rotation.z = (this.steer || 0) * 0.12;
      if (player.chuteLanded) res = this.landed();
    }
    // 수송기는 카메라 배치 뒤에 움직였으므로 시점을 여기서 다시 맞춤 (안 그러면 한 프레임 뒤처져 기체 밖에 있게 됨)
    if (this.camPos && this.on) { camera.position.copy(this.camPos); camera.updateMatrixWorld(); }
    if (this.rig.g.visible) this.animArms(dt);
    return res;
  }
  altitude() {
    const { player, physics } = this.c, p = player.body.translation(), f = player.feetY();
    if ((this.rayT = (this.rayT || 0) - 1) <= 0) {
      this.rayT = 6;
      const h = physics.ray({ x: p.x, y: f - 0.2, z: p.z }, { x: 0, y: -1, z: 0 }, 400);
      this.gy = h ? h.point.y : this.g.y;
    }
    return Math.max(0, f - this.gy);
  }
  // 목표 지점에서 12m 넘게 벗어나면 살짝 끌어당김 (손으로 조종하면 그 안에서는 자유)
  guide(dt, spd) {
    const { player } = this.c, p = player.body.translation();
    const dx = this.g.x - p.x, dz = this.g.z - p.z, d = Math.hypot(dx, dz);
    this.steer = (this.steer || 0) * Math.exp(-dt * 4);
    const right = V(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    this.steer += (right.x * player.vel.x + right.z * player.vel.z) / 4.5 * Math.min(1, dt * 4);
    if (d > 12) { const k = Math.min(1.6, (d - 12) / 20) * spd * dt * 1.5; player.vel.x += dx / d * k; player.vel.z += dz / d * k; }
  }
  wind(k) {
    const { effects, camera } = this.c;
    if (Math.random() < k * 0.9) {
      const p = camera.position.clone().add(V((Math.random() - 0.5) * 6, -3 - Math.random() * 3, (Math.random() - 0.5) * 6));
      effects.emit(p, { vel: [0, 30 + 25 * k, 0], life: 0.22, size: [0.04, 0.04], tex: 'spark', additive: true, color: 0xffffff, opacity: 0.5 });
    }
  }
  openChute() {
    const { player, audio } = this.c;
    this.stage = 'open'; this.st = 0; this.pose = 'pull'; this.p0p = null;
    player.chute = 'open';
    audio.windRush?.(0);
    const C = this.canopy.g; C.rotation.set(0, player.yaw, 0); this.canopy.wing.scale.set(0.15, 0.4, 0.3); this.canopy.sync();
    void audio;
  }
  landed() {
    const { player, audio, effects } = this.c;
    this.on = false; this.stage = null; this.camPos = null; this.roll = 0; this.kick = 0; this.fovAdd = 0; this.hideVM = false;
    this.rig.g.visible = false; player.chute = null; player.hold = false; player.chuteLanded = false;
    const C = this.canopy.g;
    if (C.visible) {   // 무너질 사본을 남기고 원래 것은 숨김
      const D = canopyModel(); D.g.position.copy(C.position).setY(player.feetY()); D.g.rotation.y = C.rotation.y; this.root.add(D.g);
      this.dead.push({ g: D.g, wing: D.wing, sync: D.sync, t: 0, y: player.feetY() });
      C.visible = false;
    }
    const p = player.position(); p.y = player.feetY();
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; effects.emit(p.clone().setY(p.y + 0.2), { vel: [Math.cos(a) * 2.5, 0.4, Math.sin(a) * 2.5], life: 1.0, size: [0.4, 1.4], tex: 'dust', color: 0x8d8576, opacity: 0.5, drag: 2.5 }); }
    audio.land?.(1);
    return 'landed';
  }
  cancel() {
    const { player } = this.c;
    this.on = false; this.stage = null; this.camPos = null; this.hideVM = false; this.roll = 0; this.kick = 0; this.fovAdd = 0;
    this.rig.g.visible = false; this.canopy.g.visible = false; this.plane.g.visible = false;
    player.hold = false; player.chute = null;
  }
  // main 의 카메라 배치 뒤에 덮어쓰기
  applyCam(camera) {
    if (!this.on) return;
    if (this.camPos) camera.position.copy(this.camPos);
    camera.rotation.x += this.kick; camera.rotation.z += this.roll;
    if (this.fovAdd) camera.fov += this.fovAdd * 0.1;
  }
  // 팔 자세: 어깨는 카메라 기준 고정, 손 목표점으로 부드럽게
  animArms(dt) {
    const { camera, player } = this.c, R = this.rig;
    R.g.position.copy(camera.position); R.g.quaternion.copy(camera.quaternion);
    const st = this.st || 0, ln = [];
    if (R.real) return this.animReal(dt, R, st);
    for (const A of R.arms) {
      const s = A.side;
      if (this.pose === 'free') A.tgt.set(s * 0.78, 0.02 + Math.sin(st * 7 + s) * 0.02, -0.85);
      else if (this.pose === 'pull') {   // 오른손: 가슴 손잡이 → 바깥으로 당김, 왼손은 그대로 균형
        if (s > 0) { const k = Math.min(1, st / 0.25); A.tgt.set(k < 1 ? 0.16 : 0.6, k < 1 ? -0.38 : -0.08, k < 1 ? -0.5 : -0.8); }
        else A.tgt.set(-0.75, 0.0, -0.85);
      } else {   // 조종줄: 머리 위 양쪽, 도는 쪽이 아래로
        const pull = Math.max(0, -s * (this.steer || 0)) + (player.chuteFlare || 0);
        A.tgt.set(s * 0.36, 0.36 - Math.min(0.45, pull * 0.45), -0.82);
      }
      A.h.lerp(A.tgt, Math.min(1, dt * (this.pose === 'pull' ? 16 : 7)));
      const sh = _a.set(s * 0.22, -0.36, 0.25);
      // 팔꿈치: 어깨-손 중간에서 바깥·아래로 굽힘
      _e.addVectors(sh, A.h).multiplyScalar(0.5).add(_b.set(s * 0.12, -0.12, 0.04));
      limb(A.up, sh, _e, 0.042); limb(A.lo, _e, A.h, 0.034);
      A.hand.position.copy(A.h); A.hand.quaternion.copy(A.lo.quaternion);
      A.cuff.position.lerpVectors(_e, A.h, 0.86); A.cuff.quaternion.copy(A.lo.quaternion);
      if (this.pose === 'chute') ln.push(A.h.x, A.h.y + 0.05, A.h.z, A.h.x * 1.6, A.h.y + 3, A.h.z - 1.2);
      else ln.push(0, 0, 0, 0, 0, 0);
    }
    const pa = R.lines.geometry.attributes.position; pa.array.set(ln); pa.needsUpdate = true;
    R.lines.visible = this.pose === 'chute';
    void _q;
  }
  // 두 마디 IK: 어깨 S · 손목 관절 J · 팔꿈치 방향(A.el 쪽) → 팔꿈치 E, 위팔 관을 E → S 로
  armIK(R, A) {
    const lk = R.A.look() || {}, C = R.A.consts, s = A.side;
    if (R.lookKey !== (lk.key || '-')) {   // 대원이 바뀌면 위팔 모양 · 재질 다시
      R.lookKey = lk.key || '-';
      for (const B of R.arms) { B.upper.geometry.dispose(); B.upper.geometry = upperArmGeo(lk.sleeve === 'long' ? 0 : lk.bare || 0, C, lk.muscle || 0); B.upper.material = [R.A.skinMaterial(), R.A.materials.shirt]; }
    }
    const sh = lk.shoulder || 0.19, a = 0.3 * (lk.reach || 1), b = C.FORE_LEN + C.JOINT;
    const S = _s.set(s * sh * 1.08, -0.25, 0.06);
    const J = _j.set(0, 0, C.ZJ + C.JOINT).applyQuaternion(A.q).add(A.p);
    let d = J.distanceTo(S); const mx = (a + b) * 0.985;
    if (d > mx) { const k = 1 - mx / d; _d.subVectors(J, S).multiplyScalar(k); A.p.sub(_d); J.sub(_d); d = mx; }
    const dir = _d.subVectors(J, S).normalize();
    const along = (a * a + d * d - b * b) / (2 * d), hgt = Math.sqrt(Math.max(0, a * a - along * along));
    const pole = _a.subVectors(A.el, S); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-6) pole.set(s, -1, 0); pole.normalize();
    const E = _e.copy(S).addScaledVector(dir, along).addScaledVector(pole, hgt);
    const api = A.api;
    api.hand.position.copy(A.p); api.hand.quaternion.copy(A.q); api.elbow.copy(E); api.extra = 0.03; api.setPose(A.pose); api.update();
    // 실제 팔꿈치 (손목이 많이 꺾이면 팔뚝이 손 방향을 따르므로 다시 계산) → 위팔
    E.copy(J).addScaledVector(api.forearmDir, b);
    const up = _b.subVectors(S, E), len = up.length(), th = 0.047 * (lk.upper || 1);
    A.upper.position.copy(E); A.upper.quaternion.setFromUnitVectors(UP, up.normalize()); A.upper.scale.set(th, len, th);
  }
  animReal(dt, R, st) {
    const { player } = this.c, P = R.A.poses, kk = (r) => 1 - Math.exp(-dt * r);
    const ln = [], pull = this.pose === 'pull', reach = pull && st < 0.25;
    R.handle.visible = pull && st < 0.6;
    for (const A of R.arms) {
      const s = A.side; let pose, rate = 8;
      if (this.pose === 'free') {   // 아치 자세: 팔을 옆으로 벌리고 손바닥은 아래, 바람에 손가락이 떨림
        const w = Math.sin(st * 9 + s * 2) * 0.015;
        A.tp.set(s * 0.48, -0.04 + w, -0.66); handQ(A.tq, _a.set(s * 0.4, 0.1, -1), _b.set(-s * 0.2, 1, 0.15)); A.tel.set(s * 0.78, -0.36, -0.1);
        pose = R.A.lerpPose(P.open, P.relaxed, 0.35 + 0.25 * Math.sin(st * 13 + s));
      } else if (pull && s > 0) {   // 오른손: 가슴 손잡이를 쥠 → 바깥 위로 확 뽑음
        if (reach) { A.tp.set(0.1, -0.4, -0.4); handQ(A.tq, _a.set(-0.7, -0.35, -0.6), _b.set(0.2, 0.7, -0.6)); A.tel.set(0.42, -0.55, -0.05); pose = P.fist; rate = 22; }
        else { A.tp.set(0.5, -0.02, -0.72); handQ(A.tq, _a.set(0.35, 0.6, -1), _b.set(0.6, 0.5, 0.4)); A.tel.set(0.55, -0.45, -0.2); pose = st < 0.6 ? P.fist : P.open; rate = 14; }
      } else if (pull) {   // 왼손: 균형
        A.tp.set(-0.48, -0.04, -0.66); handQ(A.tq, _a.set(-0.4, 0.1, -1), _b.set(0.2, 1, 0.15)); A.tel.set(-0.78, -0.36, -0.1); pose = P.open;
      } else {   // 조종줄 손잡이: 머리 위, 손등이 나를 향함. 도는 쪽 · 브레이크 때 아래로
        const d = Math.min(0.5, (Math.max(0, -s * (this.steer || 0)) + (player.chuteFlare || 0)) * 0.5);
        A.tp.set(s * 0.33, 0.34 - d, -0.7 + d * 0.25); handQ(A.tq, _a.set(-s * 0.1, 1, -0.35 + d), _b.set(s * 0.2, 0.15, 1)); A.tel.set(s * 0.45, -0.38 - d * 0.6, -0.25);
        pose = P.fist;
      }
      A.tog.visible = this.pose === 'chute';
      const k = kk(rate);
      A.p.lerp(A.tp, k); A.q.slerp(A.tq, k); A.el.lerp(A.tel, k); A.pose = R.A.lerpPose(A.pose, pose, Math.min(1, k * 1.5));
      this.armIK(R, A);
      if (this.pose === 'chute') { _e.set(0, -0.025, -0.045).applyQuaternion(A.q).add(A.p); ln.push(_e.x, _e.y, _e.z, _e.x * 1.5 + s * 0.4, _e.y + 3.2, _e.z - 1.6); }
      else ln.push(0, 0, 0, 0, 0, 0);
    }
    const pa = R.lines.geometry.attributes.position; pa.array.set(ln); pa.needsUpdate = true;
    R.lines.visible = this.pose === 'chute';
  }
}
