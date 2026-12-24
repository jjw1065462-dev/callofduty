// 추가 1인칭 무기: 펌프 산탄총 · 펌프식 유탄발사기 · 볼트액션 저격소총 (지정사수소총은 viewmodel.js 소총의 변형)
// 좌표: 총구가 -z, 위가 +y. 단위 m. 손잡이 위치는 소총과 같음(오른손 파지 공유)
import * as THREE from 'three';
import { roundBox, extrude, lathe, add } from './geo.js';
import { HAND_POSES } from './arms.js';
import { track, val, jolts, applyHand, follow, reset, placeHand, add3 } from './vmAnim.js';

const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const side = (g, pts, width, mat, { bevel = 0.003, x = 0 } = {}) => add(g, extrude(pts, width, { bevel, uv: 0.05 }), mat, x, 0, 0, 0, -Math.PI / 2);
const prism = (g, pts, z0, z1, mat, bevel = 0.003) => { const m = add(g, extrude(pts, Math.abs(z1 - z0), { bevel, uv: 0.05 }), mat); m.position.z = (z0 + z1) / 2; return m; };
const octagon = (w, h, c) => [[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]];
const cylZ = (g, r, z0, z1, mat, y = 0, x = 0, seg = 18, r1 = r) => add(g, new THREE.CylinderGeometry(r1, r, Math.abs(z1 - z0), seg), mat, x, y, (z0 + z1) / 2, Math.PI / 2);   // r: 뒤(+z) 반지름, r1: 앞

// 소총과 같은 권총 손잡이 + 방아쇠울 (밑면 y = -0.034)
function gripAndTrigger(g, M, gripMat) {
  side(g, [[0.0, -0.034], [0.078, -0.034], [0.08, -0.07], [0.068, -0.078], [0.004, -0.076], [-0.002, -0.066], [0.007, -0.064], [0.009, -0.048], [0.066, -0.048], [0.066, -0.066]], 0.012, M.black, { bevel: 0.0015 });
  add(g, roundBox(0.006, 0.026, 0.008, 0.002), M.steel, 0, -0.046, 0.036, 0.25);
  side(g, [[0.056, -0.034], [0.094, -0.034], [0.104, -0.05], [0.14, -0.138], [0.13, -0.152], [0.1, -0.152], [0.084, -0.118], [0.09, -0.1], [0.076, -0.074], [0.05, -0.05]], 0.034, gripMat, { bevel: 0.007 });
}
const RGRIP = (rh) => rh.grasp(V(0, -0.088, 0.1), V(0, -0.87, 0.5), V(1, 0, 0.1), 0.018, { curl: [[22, 34, 14]], thumb: [5, -5, 25] });

// 망원 조준경 (사이트 중심 높이 y, 앞뒤 z0 ~ z1). 접안렌즈 쪽 반지름 ro, 대물렌즈 rb
function scope(g, M, L, { y, z0, z1, r = 0.0155, rb = 0.025, ro = 0.019, mountY = 0.09 }) {
  const s = new THREE.Group(); g.add(s);
  const body = M.black, lens = new THREE.MeshPhysicalMaterial({ color: 0x0c1a2a, roughness: 0.05, metalness: 0.2, clearcoat: 1, emissive: 0x050c18 });
  const L0 = z1 - z0;
  cylZ(s, r, z0 + L0 * 0.22, z1 - L0 * 0.2, body, y);                                    // 본체 관
  cylZ(s, r, z0 + 0.04, z0 + L0 * 0.22, body, y, 0, 22, rb);                              // 대물 쪽 원뿔 (앞이 넓음)
  cylZ(s, rb, z0, z0 + 0.04, body, y, 0, 24);                                             // 대물렌즈 테
  cylZ(s, ro, z1 - L0 * 0.2, z1 - 0.03, body, y, 0, 20, r);                                // 접안 원뿔
  cylZ(s, ro, z1 - 0.03, z1, L.flat(0x141414, 0.85), y, 0, 20);                           // 고무 눈받이
  add(s, new THREE.CircleGeometry(rb * 0.86, 24), lens, 0, y, z0 - 0.001, Math.PI, 0, 0, false);
  add(s, new THREE.CircleGeometry(ro * 0.8, 20), lens, 0, y, z1 + 0.001, 0, 0, 0, false);
  // 손잡이 둘레 링(배율 조절), 위·옆 조절 노브
  for (let i = 0; i < 6; i++) add(s, roundBox(0.003, 0.004, 0.012, 0.001), M.port, Math.cos(i * 1.05) * (ro + 0.0005), y + Math.sin(i * 1.05) * (ro + 0.0005), z1 - L0 * 0.17, 0, 0, i * 1.05);
  const zt = z0 + L0 * 0.5;
  add(s, new THREE.CylinderGeometry(0.011, 0.012, 0.018, 18), body, 0, y + r + 0.008, zt);
  add(s, new THREE.CylinderGeometry(0.011, 0.012, 0.016, 18), body, r + 0.007, y, zt, 0, 0, Math.PI / 2);
  add(s, new THREE.CylinderGeometry(0.009, 0.009, 0.014, 16), body, -r - 0.006, y, zt + 0.01, 0, 0, Math.PI / 2);    // 왼쪽: 시차 조절
  add(s, roundBox(0.028, 0.026, 0.05, 0.006), body, 0, y, zt);                                 // 노브 받침
  // 마운트 링 2개
  for (const z of [z0 + L0 * 0.3, z1 - L0 * 0.3]) {
    add(s, new THREE.TorusGeometry(r + 0.003, 0.0035, 6, 20), M.black, 0, y, z);
    add(s, roundBox(0.026, y - mountY, 0.016, 0.003), M.black, 0, (y + mountY) / 2 - 0.004, z);
    add(s, new THREE.CylinderGeometry(0.003, 0.003, 0.032, 8), M.steel, 0, mountY + 0.004, z, 0, 0, Math.PI / 2);
  }
  return s;
}

export function buildGuns({ M, A, L, gunWear }) {
  // ───────── 펌프식: 산탄총(12게이지 7발) / 유탄발사기(40mm 4발) ─────────
  // 아래 관형 탄창 + 위 총열, 펌프(앞손잡이)를 당겼다 밀어 장전. 재장전은 아래 장전구로 한 발씩
  function pump(kind, variant = '') {
    const gl = kind === 'launcher', sticky = variant === 'sticky';
    const g = new THREE.Group(); g.name = kind;
    const P = gl
      ? { barR: 0.026, barY: 0.046, tubeR: 0.027, tubeY: -0.008, top: 0.094, barEnd: -0.6, tubeEnd: -0.5, pz: [-0.2, -0.4], pw: 0.074, ph: 0.064 }
      : { barR: 0.0128, barY: 0.034, tubeR: 0.0145, tubeY: 0.002, top: 0.064, barEnd: -0.71, tubeEnd: -0.6, pz: [-0.22, -0.42], pw: 0.054, ph: 0.05 };
    const recvM = gl ? gunWear(L.flat(sticky ? 0x2c3a3c : 0x3d4030, 0.6, 0.35), { amount: 0.7, bare: 0x8c8c80, key: 'glr' + variant }) : M.black;
    const furn = gl ? M.fde : M.poly;
    // 리시버 (네모진 몸통, 뒤 위가 살짝 둥긂)
    side(g, [[-0.13, -0.034], [0.12, -0.034], [0.126, -0.02], [0.126, P.top - 0.01], [0.112, P.top], [-0.13, P.top]], gl ? 0.062 : 0.05, recvM, { bevel: 0.004 });
    add(g, roundBox(0.004, 0.028, 0.07, 0.002), M.port, (gl ? 0.031 : 0.025), P.top - 0.026, -0.02);       // 배출구 (오른쪽)
    add(g, roundBox(gl ? 0.04 : 0.03, 0.004, 0.085, 0.002), M.port, 0, -0.0352, 0.0);                     // 장전구 (아래)
    add(g, roundBox(0.012, 0.012, 0.012, 0.003), M.black, -0.026, -0.02, 0.04);                           // 펌프 멈치
    add(g, new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12), M.black, 0.027, -0.012, 0.03, 0, 0, Math.PI / 2);  // 안전장치
    for (const z of [-0.08, 0.06]) add(g, new THREE.CylinderGeometry(0.0035, 0.0035, gl ? 0.066 : 0.054, 8), M.steel, 0, 0.005, z, 0, 0, Math.PI / 2);
    // 가늠자 (리시버 뒤 위) · 총열
    if (gl) {
      // 접이식 사다리 가늠자 (세워 둠) + 앞 가늠쇠
      add(g, roundBox(0.03, 0.008, 0.04, 0.002), M.black, 0, P.top + 0.004, 0.06);
      for (const sx of [-1, 1]) add(g, roundBox(0.004, 0.036, 0.006, 0.0015), M.black, sx * 0.012, P.top + 0.022, 0.06, -0.15);
      for (let i = 0; i < 3; i++) add(g, roundBox(0.024, 0.0025, 0.004, 0.001), M.steel, 0, P.top + 0.014 + i * 0.01, 0.06 - (0.008 + i * 0.01) * 0.15);
      add(g, roundBox(0.012, 0.006, 0.006, 0.001), L.flat(0xffffff, 0.4, 0, { emissive: 0x99ff66, emissiveIntensity: 0.5 }), 0, P.top + 0.038, 0.055);
    } else {
      add(g, roundBox(0.022, 0.008, 0.03, 0.002), M.black, 0, P.top + 0.004, 0.08);
      add(g, new THREE.TorusGeometry(0.0055, 0.0018, 6, 16), M.black, 0, P.top + 0.014, 0.08);         // 고스트 링
      for (const sx of [-1, 1]) add(g, roundBox(0.003, 0.012, 0.012, 0.001), M.black, sx * 0.009, P.top + 0.012, 0.08);
    }
    cylZ(g, P.barR, -0.13, P.barEnd, gl ? recvM : M.nitride, P.barY);
    if (gl) {
      cylZ(g, P.barR + 0.003, P.barEnd + 0.03, P.barEnd, recvM, P.barY);                                    // 총구 테
      add(g, new THREE.CircleGeometry(0.02, 22), M.port, 0, P.barY, P.barEnd - 0.0015, Math.PI, 0, 0, false);
      for (let i = 0; i < 3; i++) cylZ(g, P.barR + 0.0015, -0.46 - i * 0.03, -0.47 - i * 0.03, M.black, P.barY);   // 냉각 띠
      add(g, roundBox(0.006, 0.028, 0.006, 0.002), M.black, 0, P.barY + P.barR + 0.012, P.barEnd + 0.02);   // 가늠쇠 기둥
    } else {
      add(g, roundBox(0.01, P.top - P.barY - P.barR + 0.002, 0.5, 0.002), M.black, 0, (P.top + P.barY + P.barR) / 2 - 0.001, -0.42);   // 벤트 리브
      add(g, new THREE.SphereGeometry(0.0028, 10, 8), L.flat(0xffffff, 0.3, 0, { emissive: 0xff8a2a, emissiveIntensity: 0.8 }), 0, P.top + 0.003, P.barEnd + 0.012);   // 가늠쇠 구슬
      add(g, new THREE.CircleGeometry(0.0098, 18), M.port, 0, P.barY, P.barEnd - 0.0015, Math.PI, 0, 0, false);
    }
    // 관형 탄창 + 마개 + 총열 고정 고리
    cylZ(g, P.tubeR, -0.13, P.tubeEnd, gl ? recvM : M.black, P.tubeY);
    cylZ(g, P.tubeR + 0.002, P.tubeEnd, P.tubeEnd - 0.03, M.black, P.tubeY);
    add(g, roundBox(gl ? 0.04 : 0.03, P.barY - P.tubeY + 0.01, 0.022, 0.004), M.black, 0, (P.barY + P.tubeY) / 2, P.tubeEnd + 0.03);
    // 펌프 (홈 파인 앞손잡이)
    const pumpG = new THREE.Group(); g.add(pumpG);
    prism(pumpG, octagon(P.pw, P.ph, 0.014), P.pz[0], P.pz[1], furn, 0.005).position.y = P.tubeY;
    for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) add(pumpG, roundBox(0.003, P.ph * 0.62, 0.006, 0.0012), M.port, sx * (P.pw / 2 + 0.0005), P.tubeY, P.pz[0] - 0.03 - i * 0.022);
    for (const z of [P.pz[0] - 0.002, P.pz[1] + 0.002]) add(pumpG, roundBox(P.pw + 0.004, P.ph + 0.004, 0.008, 0.004), furn, 0, P.tubeY, z);
    // 손잡이 · 방아쇠 · 개머리판
    gripAndTrigger(g, M, furn);
    side(g, [[0.12, P.top - 0.012], [0.42, P.top - 0.02], [0.425, -0.11], [0.405, -0.118], [0.31, -0.05], [0.2, -0.03], [0.14, -0.026], [0.12, -0.02]], 0.042, furn, { bevel: 0.008 });
    add(g, roundBox(0.046, P.top + 0.13, 0.024, 0.008), L.flat(0x111111, 0.95), 0, (P.top - 0.12) / 2, 0.43, -0.04);
    for (const z of [0.3]) add(g, new THREE.TorusGeometry(0.008, 0.002, 6, 12), M.steel, -0.022, 0.0, z, 0, Math.PI / 2);
    if (gl) {   // 유탄 쪽 표시: 노란 띠 + 각인 판
      add(g, roundBox(0.064, 0.008, 0.02, 0.002), L.flat(0xc9a227, 0.6), 0, P.top - 0.018, -0.115);
    }
    // 손
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.17, -0.21, 0.1);
    RGRIP(rh);
    const pc = (P.pz[0] + P.pz[1]) / 2 - 0.01;
    rh.fit(kind + '.r');
    lh.grasp(V(0, P.tubeY, pc), V(-0.354, 0.354, -0.866), V(0.612, -0.612, -0.5), Math.min(P.pw, P.ph) / 2 + 0.002, { thumb: [55, 30, 10], spread: 4 }, { roll: 6, twist: 8, cradle: 20 });
    lh.fit(kind + '.l');
    const lhRest = lh.snap();
    lh.elbow.set(-0.17, -0.21, 0.1);   // 장전할 때 팔꿈치는 몸 쪽으로
    // 장전: 손바닥을 위로 하고 탄을 장전구에 밀어 넣는 자세
    const portC = V(0, -0.062 - (gl ? 0.018 : 0), 0.045);
    const lhLoad = placeHand(lh, portC, V(0.25, -1, 0.1), V(0, 0.35, -1), { curl: [[30, 40, 26], [36, 46, 30], [44, 52, 34], [50, 56, 36]], spread: 2, thumb: [36, 34, 22] });
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    // 손에 든 탄 (손 로컬: 손바닥 위 손가락 쪽). 합치기에서 빠지게 그룹으로 감쌈
    const held = new THREE.Group(); held.visible = false; lh.hand.add(held);
    const SL = gl ? 0.1 : 0.07, SR = gl ? 0.02 : 0.0105;
    const shellG = new THREE.Group(); held.add(shellG);
    shellG.position.set(0, -0.034 - SR, -0.05); shellG.rotation.x = Math.PI / 2;
    if (gl) {
      add(shellG, new THREE.CylinderGeometry(SR, SR, SL * 0.55, 18), M.brass, 0, SL * 0.2, 0);
      add(shellG, new THREE.CylinderGeometry(SR * 0.6, SR, SL * 0.45, 18), L.flat(0x5a5f52, 0.5, 0.4), 0, -SL * 0.28, 0);
      add(shellG, new THREE.CylinderGeometry(SR * 0.95, SR * 0.95, 0.006, 18), L.flat(0xc9a227, 0.6), 0, -SL * 0.08, 0);
    } else {
      add(shellG, new THREE.CylinderGeometry(SR, SR, SL * 0.78, 14), L.flat(0x9b1f1a, 0.55, 0.05), 0, -SL * 0.11, 0);
      add(shellG, new THREE.CylinderGeometry(SR * 1.06, SR * 1.06, SL * 0.24, 14), M.brass, 0, SL * 0.38, 0);
    }
    const snaps = { rest: lhRest, load: lhLoad };
    const POUCH = [-0.06, -0.34, 0.14];
    const RG = { gp: [-0.03, 0.05, 0.0], gr: [0.22, 0.04, -0.6] };   // 장전구가 보이게 시계 방향으로 눕힘
    const cyc = gl ? 0.75 : 0.55;
    // 펌프 동작 시간표 (t = 펌프 시작 후 경과)
    const pumpTrack = track([
      { t: 0, pz: [0, 0, 0], gp: [0, 0, 0], gr: [0, 0, 0] },
      { t: 0.06, gp: [0, 0.004, 0.006], gr: [0.06, 0.02, 0.04] },
      { t: cyc * 0.3, pz: [0, 0, gl ? 0.1 : 0.085], gp: [0, 0.004, 0.012], gr: [0.07, 0.02, 0.05], e: 'out' },
      { t: cyc * 0.56, pz: [0, 0, 0], gp: [0, 0, -0.004], gr: [0.02, 0, 0.0], e: 'in' },
      { t: cyc, gp: [0, 0, 0], gr: [0, 0, 0] },
    ], { pz: [0, 0, 0] });
    const pumpAt = (t) => { const s = pumpTrack(t); return { pz: val(s, 'pz')[2], p: val(s, 'gp'), r: val(s, 'gr') }; };
    const setPump = (z) => { pumpG.position.z = z; lh.blend(lhRest, lhRest, 0); lh.hand.position.z += z; lh.update(); };
    // 한 발 넣는 동작 (u: 0 ~ per)
    const shellTrack = (per) => track([
      { t: 0, h: 'load', ho: POUCH },
      { t: per * 0.38, ho: [0, -0.035, 0.04], e: 'out' },
      { t: per * 0.6, ho: [0, 0, 0.01] },
      { t: per * 0.74, ho: [0, 0.012, -0.05], e: 'in' },          // 밀어 넣음 (딸깍)
      { t: per, ho: POUCH, e: 'smooth' },
    ]);
    let cache = null, idle = true;
    const anim = {
      cycle(t) {
        if (t < 0) return null;
        const o = pumpAt(t); setPump(o.pz); idle = false;
        return { p: o.p, r: o.r };
      },
      // 한 발씩 재장전. R = { t, start, per, end, outAt, chamber, cyc }
      shells(R) {
        if (!R) { if (!idle) { setPump(0); held.visible = false; idle = true; } return null; }
        idle = false;
        if (!cache || cache.per !== R.per) cache = { per: R.per, st: shellTrack(R.per) };
        const t = R.t;
        let gk = 1, hs = null, show = false, pz = 0, cp = null;
        if (t < R.start) {           // 펌프에서 손을 떼고 탄 꺼내러
          const k = t / R.start; gk = k * k * (3 - 2 * k);
          lh.blend(lhRest, lhLoad, gk); lh.hand.position.x += POUCH[0] * gk; lh.hand.position.y += POUCH[1] * gk; lh.hand.position.z += POUCH[2] * gk; lh.update();
          show = k > 0.8;
        } else if (R.outAt == null || t < R.outAt) {
          const u = (t - R.start) % R.per;
          hs = cache.st(u); applyHand(lh, snaps, hs); show = u < R.per * 0.76;
        } else {                     // 펌프로 손을 돌려놓고 (빈 총이었으면) 펌프질
          const x = t - R.outAt, k = Math.min(1, x / R.end), e = k * k * (3 - 2 * k);
          gk = 1 - e;
          lh.blend(lhLoad, lhRest, e); lh.hand.position.x += POUCH[0] * (1 - e); lh.hand.position.y += POUCH[1] * (1 - e); lh.hand.position.z += POUCH[2] * (1 - e); lh.update();
          if (R.chamber && x > R.end) { const o = pumpAt(x - R.end); pz = o.pz; cp = o; lh.hand.position.z += pz; lh.update(); }
        }
        pumpG.position.z = pz;
        held.visible = show;
        const p = RG.gp.map(v => v * gk), r = RG.gr.map(v => v * gk);
        if (cp) { for (let i = 0; i < 3; i++) { p[i] += cp.p[i]; r[i] += cp.r[i]; } }
        return { p, r };
      },
    };
    if (sticky) {      // 점착 유탄: 청록 띠 2줄 + 총열 끝 고무 테 + 리시버 옆 노란 경고판
      const lime = L.flat(0x3fd0b0, 0.5, 0.1, { emissive: 0x0b3a30 });
      for (const z of [-0.3, -0.48]) add(g, new THREE.CylinderGeometry(P.barR + 0.003, P.barR + 0.003, 0.012, 20), lime, 0, P.barY, z, Math.PI / 2, 0, 0);
      add(g, new THREE.CylinderGeometry(P.barR + 0.006, P.barR + 0.005, 0.03, 20), L.flat(0x151515, 0.95), 0, P.barY, P.barEnd + 0.005, Math.PI / 2, 0, 0);
      add(g, roundBox(0.003, 0.03, 0.06, 0.001), L.flat(0xd8b21c, 0.6), -0.032, P.top - 0.04, 0.0);
    }
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, P.barY, P.barEnd - 0.01); g.add(muzzle);
    const sightY = gl ? P.top + 0.036 : P.top + 0.012;
    return { group: g, arms: { r: rh, l: lh }, anim, muzzle, pump: pumpG, hip: gl ? [0.15, -0.185, -0.58] : [0.135, -0.16, -0.53], hipRot: [0.02, 0.11, -0.05], ads: [0, -sightY, gl ? -0.44 : -0.43] };
  }

  // ───────── 볼트액션 저격소총 (.338, 5발) ─────────
  // 알루미늄 섀시 + 둥근 리시버, 홈 파인 굵은 총열 + 제퇴기, 뼈대 개머리판 + 뺨받침, 큰 조준경, 접힌 양각대
  function sniper() {
    const g = new THREE.Group(); g.name = 'sniper';
    const chassis = gunWear(L.flat(0x3c3f36, 0.55, 0.35), { amount: 0.8, bare: 0x9a9b94, key: 'snc' });
    const { black, steel, port, nitride, anod } = M;
    const RY = 0.045;   // 리시버·총열 축 높이
    // 섀시 아래(탄창 구멍 포함) + 손잡이
    side(g, [[-0.15, -0.034], [0.13, -0.034], [0.135, 0.0], [0.13, 0.03], [-0.15, 0.03]], 0.058, chassis, { bevel: 0.005 });
    gripAndTrigger(g, M, M.poly);
    // 앞 손잡이(팔각, M-LOK 홈) + 아래 레일
    prism(g, octagon(0.06, 0.058, 0.014), -0.14, -0.52, chassis, 0.004).position.y = 0.03;
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) add(g, roundBox(0.004, 0.01, 0.034, 0.002), port, sx * 0.0295, 0.03, -0.19 - i * 0.052);
    add(g, roundBox(0.024, 0.008, 0.2, 0.002), black, 0, -0.002, -0.42);
    // 접힌 양각대
    add(g, roundBox(0.03, 0.014, 0.03, 0.004), black, 0, -0.008, -0.48);
    for (const sx of [-1, 1]) add(g, roundBox(0.01, 0.01, 0.2, 0.003), M.nitride, sx * 0.012, -0.012, -0.37);
    for (const sx of [-1, 1]) add(g, roundBox(0.014, 0.012, 0.02, 0.004), L.flat(0x151515, 0.9), sx * 0.012, -0.012, -0.265);
    // 둥근 리시버 + 위 레일 + 배출구
    cylZ(g, 0.0195, -0.13, 0.12, anod, RY, 0, 22);
    add(g, roundBox(0.026, 0.01, 0.27, 0.002), black, 0, RY + 0.024, -0.02);
    for (let i = 0; i < 24; i++) add(g, roundBox(0.03, 0.006, 0.0055, 0.0012), black, 0, RY + 0.03, -0.14 + i * 0.0105);
    add(g, roundBox(0.004, 0.02, 0.07, 0.002), port, 0.0185, RY + 0.004, 0.02);
    // 총열: 홈(플루팅) + 제퇴기
    cylZ(g, 0.0135, -0.13, -0.86, nitride, RY, 0, 20);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(g, roundBox(0.003, 0.003, 0.28, 0.001), port, Math.cos(a) * 0.0128, RY + Math.sin(a) * 0.0128, -0.68, 0, 0, a); }
    add(g, roundBox(0.036, 0.032, 0.07, 0.006), black, 0, RY, -0.895);
    for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) add(g, roundBox(0.004, 0.02, 0.01, 0.002), port, sx * 0.018, RY, -0.875 - i * 0.017);
    add(g, new THREE.CircleGeometry(0.008, 14), port, 0, RY, -0.931, Math.PI, 0, 0, false);
    // 뼈대 개머리판 + 뺨받침 + 고무 개머리 + 아래 받침
    side(g, [[0.12, 0.062], [0.42, 0.062], [0.42, 0.034], [0.12, 0.03]], 0.03, chassis, { bevel: 0.005 });
    side(g, [[0.15, -0.026], [0.4, -0.098], [0.4, -0.075], [0.16, -0.004]], 0.026, chassis, { bevel: 0.004 });
    side(g, [[0.2, 0.062], [0.35, 0.062], [0.35, 0.098], [0.21, 0.092]], 0.034, M.poly, { bevel: 0.008 });
    add(g, roundBox(0.048, 0.18, 0.026, 0.008), L.flat(0x121212, 0.95), 0, -0.02, 0.43);
    add(g, roundBox(0.02, 0.05, 0.02, 0.004), black, 0, -0.12, 0.4);
    // 탄창 (5발 상자형)
    const mag = new THREE.Group(); g.add(mag);
    add(mag, roundBox(0.034, 0.075, 0.084, 0.004), L.flat(0x1c1d1f, 0.45, 0.6), 0, -0.067, -0.025);
    add(mag, roundBox(0.038, 0.012, 0.09, 0.004), M.poly, 0, -0.106, -0.025);
    add(mag, new THREE.CylinderGeometry(0.0055, 0.0055, 0.07, 10), M.brass, 0, -0.03, -0.03, Math.PI / 2);
    // 노리쇠 (오른쪽 손잡이): 축 = 리시버 축, 들어 올린 뒤 뒤로 당김
    const bolt = new THREE.Group(); bolt.position.set(0, RY, 0); g.add(bolt);
    cylZ(bolt, 0.0095, 0.02, 0.15, steel, 0, 0, 14);
    add(bolt, roundBox(0.02, 0.016, 0.03, 0.005), black, 0, 0, 0.14);                          // 뒤 마개
    add(bolt, new THREE.CylinderGeometry(0.004, 0.0045, 0.05, 10), steel, 0.026, -0.006, 0.1, 0, 0, Math.PI / 2 - 0.25);
    const KNOB = V(0.052, -0.014, 0.1);
    add(bolt, new THREE.SphereGeometry(0.0105, 14, 10), L.flat(0x202020, 0.6, 0.3), KNOB.x, KNOB.y, KNOB.z);
    // 조준경 (중심 높이 SY)
    const SY = 0.122;
    scope(g, M, L, { y: SY, z0: -0.25, z1: 0.13, r: 0.0165, rb: 0.03, ro: 0.021, mountY: RY + 0.03 });
    // 손
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.17, -0.21, 0.1);
    RGRIP(rh);
    rh.fit('sniper.r');
    const rhGrip = rh.snap();
    // 노리쇠 손잡이를 엄지·검지로 집는 자세 (손등 바깥·위)
    const KB = V(0.043, -0.0645, 0.083), kW = KB.clone().add(V(0, RY, 0));   // KB: 실사 모델 노리쇠 손잡이 자리 (노리쇠 축 기준)
    const rhBolt = placeHand(rh, kW, V(0.75, 0.62, 0.1), V(-0.45, 0.2, -1), { curl: [[48, 62, 34], [56, 70, 40], [66, 78, 46], [72, 82, 48]], spread: 1, thumb: [42, 22, 24] }, V(-0.022, -0.036, -0.062));
    rh.blend(rhGrip, rhGrip, 0);
    lh.grasp(V(0, 0.03, -0.36), V(-0.354, 0.354, -0.866), V(0.612, -0.612, -0.5), 0.031, { thumb: [55, 30, 10], spread: 4 }, { roll: 6, twist: 8, cradle: 20 });
    lh.fit('sniper.l');
    const lhRest = lh.snap();
    lh.grasp(V(0, -0.08, -0.025), V(0, 1, 0), V(-1, 0, 0), 0.034, { thumb: [20, 30, 20], spread: 1 });
    lh.fit('sniper.mag');
    const lhMag = lh.snap();
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const rSn = { grip: rhGrip, bolt: rhBolt }, lSn = { rest: lhRest, mag: lhMag };
    // 노리쇠 동작: 0 손 → 손잡이, 들어올림, 당김(탄피 배출), 밂, 내림, 손 → 손잡이
    const BD = 1.0;
    const boltTrack = track([
      { t: 0, h: 'grip', br: [0, 0, 0], gp: [0, 0, 0], gr: [0, 0, 0] },
      { t: 0.16, h: 'bolt', gp: [-0.01, 0.01, 0.01], gr: [0.03, 0.06, 0.16], e: 'out' },
      { t: 0.27, br: [1.05, 0, 0], e: 'out' },                         // 들어 올림
      { t: 0.45, br: [1.05, 0.095, 0], gp: [-0.012, 0.012, 0.02], e: 'out' },   // 뒤로 당김
      { t: 0.62, br: [1.05, 0, 0], gp: [-0.01, 0.01, 0.0], e: 'in' },  // 앞으로 밂
      { t: 0.72, br: [0, 0, 0], e: 'in' },                             // 내림
      { t: 0.9, h: 'grip', gp: [0, 0, 0], gr: [0, 0, 0] },
      { t: BD, h: 'grip' },
    ], { br: [0, 0, 0] });
    const _k = new THREE.Vector3();
    const boltAt = (t) => {
      const s = boltTrack(t), b = val(s, 'br');
      bolt.rotation.z = b[0]; bolt.position.z = b[1];
      // 손은 손잡이를 따라감: 기본 자세 보간 + (현재 손잡이 위치 - 기본 손잡이 위치) × 쥔 정도
      const A_ = rSn[s.a.h], B_ = rSn[s.b.h]; rh.blend(A_, B_, s.e);
      const onKnob = (s.a.h === 'bolt' ? 1 - (s.b.h === 'grip' ? s.e : 0) : (s.b.h === 'bolt' ? s.e : 0));
      _k.copy(KB).applyEuler(bolt.rotation).add(bolt.position).sub(V(0, RY, 0)).sub(KB);
      rh.hand.position.addScaledVector(_k, onKnob); rh.update();
      return { p: val(s, 'gp'), r: val(s, 'gr') };
    };
    // 탄창 재장전 (+ 빈 총이면 노리쇠): E1 탄창 빠짐, E2 끼움, E3 노리쇠 시작
    let cache = { D: -1 }, idleR = true, idleC = true;
    const AX = [0, -1, 0.05];
    const build = (D, empty) => {
      const E1 = 0.2 * D, E2 = (empty ? 0.5 : 0.69) * D, E3 = E2 + 0.25;
      const hand = track([
        { t: 0, h: 'rest' },
        { t: E1 - 0.2, h: 'mag' },
        { t: E1 + 0.1, ho: add3([0, 0, 0], AX, 0.07), e: 'out' },
        { t: E1 + 0.38, ho: [-0.07, -0.4, 0.12], e: 'in' },
        { t: E2 - 0.36, ho: [-0.07, -0.4, 0.12] },
        { t: E2 - 0.12, ho: add3([0, 0, 0], AX, 0.05), e: 'out' },
        { t: E2, ho: add3([0, 0, 0], AX, 0.015), e: 'in' },
        { t: E2 + 0.08, ho: [0, 0, 0], e: 'in' },
        { t: E2 + 0.25, h: 'rest', ho: [0, 0, 0] },
      ]);
      const gun = track([
        { t: 0 },
        { t: E1 - 0.2, gp: [-0.05, 0.05, 0], gr: [0.22, 0.02, -0.42] },
        { t: E2 + 0.15, gp: [-0.05, 0.055, 0], gr: [0.24, 0.02, -0.45] },
        { t: E2 + 0.35, gp: [0, 0, 0], gr: [0, 0, 0] },
      ]);
      return { D, empty, E1, E2, E3, hand, gun, J: [{ t: E1 + 0.02, r: [-0.03, 0, 0.03] }, { t: E2 + 0.08, r: [-0.06, 0.01, -0.04], p: [0, 0.008, 0] }] };
    };
    const anim = {
      cycle(t) {
        if (t < 0) { if (!idleC) { bolt.rotation.z = 0; bolt.position.z = 0; rh.blend(rhGrip, rhGrip, 0); idleC = true; } return null; }
        idleC = false; return boltAt(Math.min(t, BD));
      },
      reload(t, D, empty) {
        if (t < 0) { if (!idleR) { lh.blend(lhRest, lhRest, 0); reset(mag); idleR = true; } return null; }
        idleR = false;
        if (cache.D !== D || cache.empty !== empty) cache = build(D, empty);
        const c = cache;
        applyHand(lh, lSn, c.hand(t));
        if (t > c.E1 - 0.05 && t < c.E2 + 0.08) follow(mag, lh.hand, lhMag); else reset(mag);
        const gs = c.gun(t), j = jolts(t, c.J);
        let p = add3(val(gs, 'gp'), j.p), r = add3(val(gs, 'gr'), j.r);
        if (empty && t > c.E3) { const o = boltAt(Math.min(BD, t - c.E3)); p = add3(p, o.p); r = add3(r, o.r); idleC = false; }
        else if (!idleC) { bolt.rotation.z = 0; bolt.position.z = 0; rh.blend(rhGrip, rhGrip, 0); idleC = true; }
        return { p, r };
      },
      boltEvents: { open: 0.27, eject: 0.42, close: 0.62, lock: 0.72, dur: BD },
    };
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, RY, -0.94); g.add(muzzle);
    return { group: g, arms: { r: rh, l: lh }, anim, muzzle, mag, bolt, hip: [0.125, -0.15, -0.46], hipRot: [0.02, 0.11, -0.05], ads: [0, -SY, -0.16] };
  }

  return { shotgun: pump('shotgun'), launcher: pump('launcher'), stickygl: pump('launcher', 'sticky'), sniper: sniper() };
}

// 지정사수소총용 조준경을 소총 모델에 얹음 (viewmodel.js 에서 호출)
export function dmrScope(g, M, L) { return scope(g, M, L, { y: 0.132, z0: -0.17, z1: 0.1, r: 0.015, rb: 0.022, ro: 0.019, mountY: 0.096 }); }
