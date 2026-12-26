// 지원 무기 1인칭 모델 (강습 작전 스트라타젬으로 받음): 기관총 · 미니건 · 화염방사기 · 로켓발사기
// 좌표: 총구가 -z, 위가 +y. 단위 m. 오른손 파지(권총 손잡이)는 소총과 같은 자리
import * as THREE from 'three';
import { roundBox, extrude, add } from './geo.js';
import { track, val, jolts, applyHand, follow, reset, add3 } from './vmAnim.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const side = (g, pts, width, mat, { bevel = 0.003, x = 0 } = {}) => add(g, extrude(pts, width, { bevel, uv: 0.05 }), mat, x, 0, 0, 0, -Math.PI / 2);
const prism = (g, pts, z0, z1, mat, bevel = 0.003) => { const m = add(g, extrude(pts, Math.abs(z1 - z0), { bevel, uv: 0.05 }), mat); m.position.z = (z0 + z1) / 2; return m; };
const octagon = (w, h, c) => [[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]];
const cylZ = (g, r, z0, z1, mat, y = 0, x = 0, seg = 18, r1 = r) => add(g, new THREE.CylinderGeometry(r1, r, Math.abs(z1 - z0), seg), mat, x, y, (z0 + z1) / 2, Math.PI / 2);   // r: 뒤(+z), r1: 앞

function gripAndTrigger(g, M, gripMat) {
  side(g, [[0.0, -0.034], [0.078, -0.034], [0.08, -0.07], [0.068, -0.078], [0.004, -0.076], [-0.002, -0.066], [0.007, -0.064], [0.009, -0.048], [0.066, -0.048], [0.066, -0.066]], 0.012, M.black, { bevel: 0.0015 });
  add(g, roundBox(0.006, 0.026, 0.008, 0.002), M.steel, 0, -0.046, 0.036, 0.25);
  side(g, [[0.056, -0.034], [0.094, -0.034], [0.104, -0.05], [0.14, -0.138], [0.13, -0.152], [0.1, -0.152], [0.084, -0.118], [0.09, -0.1], [0.076, -0.074], [0.05, -0.05]], 0.034, gripMat, { bevel: 0.007 });
}
const RGRIP = (rh) => rh.grasp(V(0, -0.088, 0.1), V(0, -0.87, 0.5), V(1, 0, 0.1), 0.018, { curl: [[22, 34, 14]], thumb: [5, -5, 25] });
// 앞손잡이(세로)를 감싸 쥠
const VGRIP = (lh, c, r = 0.018) => lh.grasp(c, V(0, 0.985, -0.17), V(-1, 0, 0), r, { thumb: [20, 30, 20], spread: 1 });

// 탄창형 재장전 (소총과 같은 흐름, 노리쇠 멈치 없이): E1 빼냄, E2 끼움. load: 빈 통이 없어 꺼내는 단계 생략(로켓)
function magReload({ lh, snaps, mag, AX, tilt, out = 0.075, load = false, onAt = null }) {
  let cache = { D: -1 }, idle = true;
  const build = (D) => {
    const E1 = 0.22 * D, E2 = 0.7 * D;
    const keys = load ? [
      { t: 0, h: 'rest' },
      { t: E1, h: 'mag', ho: [-0.07, -0.4, 0.12], e: 'smooth' },            // 새 탄을 꺼내러 아래로
      { t: E2 - 0.36, ho: [-0.07, -0.4, 0.12] },
      { t: E2 - 0.12, ho: add3([0, 0, 0], AX, out), e: 'out' },
      { t: E2, ho: add3([0, 0, 0], AX, 0.02), e: 'in' },
      { t: E2 + 0.1, ho: [0, 0, 0], e: 'in' },
      { t: D - 0.03, h: 'rest', ho: [0, 0, 0] },
    ] : [
      { t: 0, h: 'rest' },
      { t: E1 - 0.2, h: 'mag' },
      { t: E1 + 0.1, ho: add3([0, 0, 0], AX, out), e: 'out' },
      { t: E1 + 0.38, ho: [-0.07, -0.4, 0.12], e: 'in' },
      { t: E2 - 0.36, ho: [-0.07, -0.4, 0.12] },
      { t: E2 - 0.12, ho: add3([0, 0, 0], AX, out * 0.8), e: 'out' },
      { t: E2, ho: add3([0, 0, 0], AX, 0.02), e: 'in' },
      { t: E2 + 0.1, ho: [0, 0, 0], e: 'in' },
      { t: D - 0.03, h: 'rest', ho: [0, 0, 0] },
    ];
    const gun = track([
      { t: 0 },
      { t: E1 - 0.15, gp: tilt.gp, gr: tilt.gr },
      { t: E2 + 0.15, gp: tilt.gp, gr: tilt.gr },
      { t: D, gp: [0, 0, 0], gr: [0, 0, 0] },
    ]);
    return { D, E1, E2, hand: track(keys), gun, J: [{ t: E1 + 0.02, r: [-0.03, 0, 0.03] }, { t: E2 + 0.1, r: [-0.06, 0.01, -0.04], p: [0, 0.008, 0] }] };
  };
  return (t, D) => {
    if (t < 0) { if (!idle) { lh.blend(snaps.rest, snaps.rest, 0); reset(mag); mag.visible = true; idle = true; } return null; }
    idle = false;
    if (cache.D !== D) cache = build(D);
    const c = cache;
    applyHand(lh, snaps, c.hand(t));
    const from = load ? c.E2 - 0.45 : c.E1 - 0.05;
    if (t > from && t < c.E2 + 0.1) follow(mag, lh.hand, snaps.mag); else reset(mag);
    if (load) mag.visible = t > c.E1 + 0.1;
    onAt?.(t, c);
    const gs = c.gun(t), j = jolts(t, c.J);
    return { p: add3(val(gs, 'gp'), j.p), r: add3(val(gs, 'gr'), j.r) };
  };
}

export function buildHeavy({ M, A, L, gunWear }) {
  // ───────── 기관총 (벨트 급탄, 100발 탄약통) ─────────
  function mg() {
    const g = new THREE.Group(); g.name = 'mg';
    const recv = gunWear(L.flat(0x2e302c, 0.5, 0.55), { amount: 0.8, bare: 0x8f918c, key: 'mgr' });
    const { black, steel, port, nitride } = M;
    // 리시버 (네모진 통, 뒤가 살짝 둥긂) + 급탄 덮개
    side(g, [[-0.21, -0.034], [0.12, -0.034], [0.13, -0.012], [0.13, 0.05], [0.112, 0.066], [-0.21, 0.066]], 0.066, recv, { bevel: 0.004 });
    const cover = g;
    add(cover, roundBox(0.07, 0.022, 0.21, 0.006), recv, 0, 0.077, -0.06);
    for (let i = 0; i < 5; i++) add(cover, roundBox(0.072, 0.003, 0.006, 0.001), port, 0, 0.088, -0.13 + i * 0.03);
    add(g, roundBox(0.02, 0.014, 0.03, 0.004), black, 0, 0.08, 0.06);                      // 덮개 걸쇠
    for (const z of [-0.17, 0.0, 0.08]) add(g, new THREE.CylinderGeometry(0.004, 0.004, 0.07, 8), steel, 0, 0.0, z, 0, 0, Math.PI / 2);
    add(g, roundBox(0.004, 0.03, 0.09, 0.002), port, 0.034, 0.02, -0.03);                  // 배출구 (오른쪽)
    add(g, roundBox(0.014, 0.012, 0.03, 0.003), black, 0.036, 0.04, 0.05);                 // 장전 손잡이
    // 위 레일 + 반사식 조준경
    add(g, roundBox(0.026, 0.01, 0.17, 0.002), black, 0, 0.093, -0.02);
    for (let i = 0; i < 14; i++) add(g, roundBox(0.03, 0.006, 0.0055, 0.0012), black, 0, 0.099, -0.095 + i * 0.0115);
    const SY = 0.122;
    const sight = g;
    add(sight, roundBox(0.036, 0.012, 0.06, 0.003), black, 0, 0.104, -0.02);
    side(sight, [[-0.045, 0.108], [0.008, 0.108], [0.008, 0.142], [-0.004, 0.146], [-0.045, 0.14]], 0.036, L.flat(0x24262a, 0.55, 0.5), { bevel: 0.003 });
    add(sight, new THREE.PlaneGeometry(0.026, 0.024), new THREE.MeshPhysicalMaterial({ color: 0x1a2a3a, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.35 }), 0, SY, 0.0085, 0, 0, 0, false);
    add(sight, new THREE.SphereGeometry(0.0011, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false }), 0, SY, -0.03, 0, 0, 0, false);
    // 총열 덮개 (방열 구멍) + 총열 + 소염기 + 가스관
    prism(g, octagon(0.072, 0.066, 0.016), -0.21, -0.47, recv, 0.004).position.y = 0.02;
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) add(g, roundBox(0.004, 0.016, 0.026, 0.002), port, sx * 0.0362, 0.03, -0.24 - i * 0.04);
    cylZ(g, 0.015, -0.47, -0.8, nitride, 0.03);
    cylZ(g, 0.02, -0.8, -0.86, black, 0.03, 0, 16);
    for (let i = 0; i < 4; i++) add(g, roundBox(0.003, 0.026, 0.04, 0.001), port, Math.cos(i * 1.57) * 0.019, 0.03 + Math.sin(i * 1.57) * 0.019, -0.835, 0, 0, i * 1.57);
    add(g, new THREE.CircleGeometry(0.009, 14), port, 0, 0.03, -0.8605, Math.PI, 0, 0, false);
    cylZ(g, 0.008, -0.47, -0.66, black, -0.002);
    add(g, roundBox(0.012, 0.03, 0.014, 0.003), black, 0, 0.06, -0.78);                     // 가늠쇠
    // 운반 손잡이 (위 오른쪽, 접힘)
    add(g, roundBox(0.012, 0.012, 0.16, 0.004), L.flat(0x151515, 0.85), 0.03, 0.058, -0.55);
    // 접힌 양각대
    add(g, roundBox(0.03, 0.014, 0.03, 0.004), black, 0, -0.018, -0.46);
    for (const sx of [-1, 1]) add(g, roundBox(0.01, 0.01, 0.24, 0.003), nitride, sx * 0.013, -0.02, -0.34);
    for (const sx of [-1, 1]) add(g, roundBox(0.016, 0.014, 0.022, 0.004), L.flat(0x151515, 0.9), sx * 0.013, -0.02, -0.215);
    // 손잡이 · 개머리판
    gripAndTrigger(g, M, M.poly);
    side(g, [[0.12, 0.06], [0.43, 0.05], [0.43, -0.1], [0.4, -0.11], [0.3, -0.06], [0.2, -0.04], [0.13, -0.03]], 0.05, M.poly, { bevel: 0.008 });
    add(g, roundBox(0.054, 0.17, 0.026, 0.008), L.flat(0x111111, 0.95), 0, -0.025, 0.44);
    // 탄약통 (왼쪽 아래) + 벨트
    const mag = new THREE.Group(); g.add(mag);
    const boxM = gunWear(L.flat(0x3d4330, 0.65, 0.2), { amount: 0.6, bare: 0x7b7d70, key: 'mgb' });
    add(mag, roundBox(0.08, 0.11, 0.12, 0.006), boxM, -0.012, -0.095, -0.1);
    add(mag, roundBox(0.084, 0.01, 0.124, 0.004), L.flat(0x2a2e22, 0.7), -0.012, -0.044, -0.1);
    add(mag, roundBox(0.03, 0.004, 0.07, 0.002), L.flat(0xd9d4c0, 0.7), -0.0535, -0.1, -0.1, 0, 0, Math.PI / 2);   // 흰 표시
    const brass = M.brass, link = L.flat(0x2a2b2c, 0.5, 0.7);
    for (let i = 0; i < 4; i++) {
      const y = -0.04 + i * 0.016, x = -0.035 - Math.sin(i * 0.5) * 0.004;
      add(mag, new THREE.CylinderGeometry(0.0045, 0.0045, 0.05, 8), brass, x, y, -0.06, Math.PI / 2);
      add(mag, roundBox(0.012, 0.004, 0.01, 0.001), link, x, y, -0.03);
    }
    // 손
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.17, -0.21, 0.1);
    RGRIP(rh); rh.fit('mg.r');
    lh.grasp(V(0, 0.02, -0.36), V(-0.354, 0.354, -0.866), V(0.612, -0.612, -0.5), 0.036, { thumb: [55, 30, 10], spread: 4 }, { roll: 6, twist: 8, cradle: 20 });
    lh.fit('mg.l');
    const lhRest = lh.snap();
    lh.grasp(V(-0.012, -0.1, -0.1), V(0, 0.985, -0.17), V(-1, 0, 0), 0.045, { thumb: [20, 30, 20], spread: 2 });
    lh.fit('mg.mag');
    const lhMag = lh.snap();
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const reload = magReload({ lh, snaps: { rest: lhRest, mag: lhMag }, mag, AX: [-0.25, -0.97, 0.05], tilt: { gp: [-0.04, 0.05, 0.02], gr: [0.24, -0.05, -0.36] } });
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.03, -0.87); g.add(muzzle);
    return { group: g, arms: { r: rh, l: lh }, anim: { reload }, muzzle, mag, hip: [0.13, -0.165, -0.5], hipRot: [0.02, 0.11, -0.05], ads: [0, -SY, -0.25] };
  }

  // ───────── 화염방사기 (손에 드는 분사관 + 아래 연료통) ─────────
  // 크리메이터: 같은 뼈대에 겉모습은 cremator.glb · 연료통이 총에 붙어 있어 재장전 없음 · 배낭을 메면 뒤로 굵은 호스가 이어짐 (hose)
  function flamer(cre = false) {
    const g = new THREE.Group(); g.name = cre ? 'cremator' : 'flamer';
    const body = gunWear(L.flat(0x4a4a3a, 0.6, 0.35), { amount: 0.9, bare: 0x8a8a7e, key: 'flb' });
    const { black, steel, port, nitride } = M;
    const AY = 0.03;   // 분사관 축 높이
    // 몸통 (밸브 뭉치) + 손잡이
    side(g, [[-0.16, -0.034], [0.11, -0.034], [0.12, 0.0], [0.11, 0.06], [-0.16, 0.06]], 0.06, body, { bevel: 0.005 });
    gripAndTrigger(g, M, M.poly);
    add(g, new THREE.CylinderGeometry(0.016, 0.016, 0.012, 16), L.flat(0xa8301e, 0.55, 0.3), 0.036, 0.03, -0.04, 0, 0, Math.PI / 2);   // 빨간 밸브 손잡이
    add(g, roundBox(0.03, 0.02, 0.04, 0.004), black, 0, 0.072, -0.02);
    // 분사관: 굵은 관 + 열 가리개(구멍) + 노즐
    cylZ(g, 0.02, -0.16, -0.56, nitride, AY);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.32, 18, 1, true, -Math.PI * 0.9, Math.PI * 1.8), body);
    shield.rotation.x = Math.PI / 2; shield.position.set(0, AY, -0.36); g.add(shield);
    for (let i = 0; i < 7; i++) for (const a of [-1.1, 0, 1.1]) add(g, new THREE.CircleGeometry(0.0055, 8), port, Math.sin(a) * 0.0345, AY + Math.cos(a) * 0.0345, -0.23 - i * 0.042, -Math.PI / 2 + 0, a, 0, false).lookAt(Math.sin(a) * 2, AY + Math.cos(a) * 2, -0.23 - i * 0.042);
    cylZ(g, 0.024, -0.56, -0.62, black, AY, 0, 16, 0.03);
    cylZ(g, 0.03, -0.62, -0.64, steel, AY, 0, 16);
    add(g, new THREE.CircleGeometry(0.016, 14), port, 0, AY, -0.6405, Math.PI, 0, 0, false);
    // 점화기 (노즐 아래): 작은 관 + 불씨
    cylZ(g, 0.007, -0.48, -0.63, steel, AY - 0.034);
    add(g, roundBox(0.02, 0.02, 0.05, 0.004), black, 0, AY - 0.034, -0.47);
    const pilot = new THREE.Group(); pilot.position.set(0, AY - 0.034, -0.64); g.add(pilot);
    const pm = new THREE.MeshBasicMaterial({ color: 0x5aa0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const pf = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.026, 10), pm); pf.rotation.x = -Math.PI / 2; pf.position.z = -0.012; pilot.add(pf);
    const pg = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); pg.position.z = -0.024; pilot.add(pg);
    // 가늠쇠 (단순)
    add(g, roundBox(0.008, 0.03, 0.008, 0.002), black, 0, 0.08, -0.5);
    add(g, roundBox(0.03, 0.012, 0.016, 0.003), black, 0, 0.074, 0.06);
    add(g, roundBox(0.006, 0.014, 0.006, 0.001), black, -0.008, 0.086, 0.06);
    add(g, roundBox(0.006, 0.014, 0.006, 0.001), black, 0.008, 0.086, 0.06);
    // 짧은 개머리 + 앞 세로 손잡이
    side(g, [[0.11, 0.05], [0.34, 0.04], [0.34, -0.08], [0.3, -0.09], [0.2, -0.04], [0.11, -0.03]], 0.044, M.poly, { bevel: 0.008 });
    add(g, roundBox(0.03, 0.095, 0.034, 0.012), M.poly, 0, -0.04, -0.4);
    for (let i = 0; i < 4; i++) add(g, roundBox(0.032, 0.004, 0.036, 0.001), port, 0, -0.07 + i * 0.016, -0.4);
    // 연료통 (교체식, 아래) + 호스
    const mag = new THREE.Group(); g.add(mag);
    const tankM = gunWear(L.flat(0xb7462a, 0.5, 0.35), { amount: 0.85, bare: 0x8b8b82, key: 'flt' });
    cylZ(mag, 0.036, -0.06, -0.3, tankM, -0.05);
    add(mag, new THREE.SphereGeometry(0.036, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), tankM, 0, -0.05, -0.3, -Math.PI / 2);
    add(mag, new THREE.SphereGeometry(0.036, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), tankM, 0, -0.05, -0.06, Math.PI / 2);
    for (const z of [-0.12, -0.24]) cylZ(mag, 0.0375, z - 0.006, z + 0.006, L.flat(0xd8c040, 0.6), -0.05);
    add(mag, new THREE.CylinderGeometry(0.008, 0.008, 0.03, 10), steel, 0, -0.016, -0.08);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -0.05, -0.03), V(0.02, -0.07, 0.06), V(0.04, -0.12, 0.2), V(0.06, -0.24, 0.34)]), 16, 0.009, 8), L.flat(0x161616, 0.85));
    g.add(hose);
    // 손
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.28, -0.34, -0.14);
    RGRIP(rh); rh.fit(g.name + '.r');
    VGRIP(lh, V(0, -0.05, -0.4), 0.02);
    lh.fit(g.name + '.l');
    const lhRest = lh.snap();
    lh.grasp(V(0, cre ? -0.06 : -0.04, -0.18), V(-0.354, 0.354, -0.866), V(0.612, -0.612, -0.5), 0.038, { thumb: [55, 30, 10], spread: 4 }, { roll: 6, twist: 8, cradle: 20 });
    const lhMag = lh.snap();
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const reload = magReload({ lh, snaps: { rest: lhRest, mag: lhMag }, mag, AX: [0, -1, 0.1], out: 0.08, tilt: { gp: [-0.04, 0.04, 0.02], gr: [0.2, 0.02, -0.4] } });
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, AY, -0.66); g.add(muzzle);
    if (cre) {
      // 연료 호스: 총 뒤 아래에서 오른쪽 허리 뒤로 (배낭을 멨을 때만 보임) · 금속 이음쇠 + 주황 띠
      const hs = new THREE.Group(); hs.userData.fx = true; hs.visible = false; g.add(hs);
      const path = new THREE.CatmullRomCurve3([V(0.004, -0.085, 0.045), V(0.012, -0.13, 0.12), V(0.05, -0.2, 0.2), V(0.12, -0.27, 0.32), V(0.2, -0.3, 0.5), V(0.24, -0.26, 0.72)]);
      hs.add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, 0.0135, 12), L.flat(0x1b1b1c, 0.8, 0.1)));
      const rib = new THREE.TorusGeometry(0.0138, 0.0016, 5, 14), ribs = new THREE.InstancedMesh(rib, L.flat(0x2c2d2e, 0.6, 0.3), 54), o = new THREE.Object3D();
      for (let i = 0; i < 54; i++) { const t = 0.03 + i / 54 * 0.9; o.position.copy(path.getPointAt(t)); o.lookAt(o.position.clone().add(path.getTangentAt(t))); o.updateMatrix(); ribs.setMatrixAt(i, o.matrix); }
      hs.add(ribs);
      for (const [t, r, l, c] of [[0.012, 0.0185, 0.034, 0x6d7072], [0.05, 0.0165, 0.012, 0xd8691e]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 16).rotateX(Math.PI / 2), L.flat(c, 0.45, c === 0xd8691e ? 0.1 : 0.8)); m.position.copy(path.getPointAt(t)); m.lookAt(m.position.clone().add(path.getTangentAt(t))); hs.add(m); }
      return { group: g, arms: { r: rh, l: lh }, anim: {}, muzzle, mag, pilot, hose: hs, hip: [0.14, -0.175, -0.42], hipRot: [0.02, 0.1, -0.05], ads: [0, -0.12, -0.3] };
    }
    return { group: g, arms: { r: rh, l: lh }, anim: { reload }, muzzle, mag, pilot, hip: [0.13, -0.16, -0.46], hipRot: [0.02, 0.1, -0.05], ads: [0, -0.094, -0.3] };
  }

  // ───────── 로켓발사기 (어깨에 메는 관 + 앞으로 꽂는 탄두) ─────────
  // kind: 'std' 기본 / 'cluster' 집속탄(모래색 관 · 굵은 원통 탄두에 자탄 구멍 · 빨간 띠) / 'heat' 대전차 고폭탄(짙은 회색 · 긴 원뿔 + 탐침 · 주황 띠)
  function rocket(kind = 'std') {
    const g = new THREE.Group(); g.name = kind === 'std' ? 'rocket' : kind;
    const TY = 0.07, TR = 0.042;
    const TC = { std: 0x48503a, cluster: 0x8a7a55, heat: 0x34383a }[kind], BAND = { std: 0xc9a227, cluster: 0xb8261c, heat: 0xe0701a }[kind];
    const tube = gunWear(L.flat(TC, 0.62, 0.3), { amount: 0.8, bare: 0x8a8c80, key: 'rkt' + kind });
    const { black, steel, port } = M;
    cylZ(g, TR, 0.32, -0.56, tube, TY, 0, 22);
    cylZ(g, TR + 0.006, 0.3, 0.32, black, TY, 0, 22, TR + 0.002);                        // 뒤 나팔
    cylZ(g, 0.055, 0.34, 0.3, black, TY, 0, 22, TR + 0.006);
    cylZ(g, TR + 0.004, -0.53, -0.57, black, TY, 0, 22);                                  // 앞 테
    for (const z of [-0.08, -0.36]) cylZ(g, TR + 0.003, z - 0.012, z + 0.012, L.flat(BAND, 0.6), TY, 0, 22);   // 색 띠 (종류 구분)
    if (kind === 'cluster') { for (let i = 0; i < 4; i++) add(g, roundBox(0.012, 0.03, 0.05, 0.003), L.flat(0x1a1a1a, 0.9), Math.cos(i * 1.57 + 0.78) * (TR + 0.004), TY + Math.sin(i * 1.57 + 0.78) * (TR + 0.004), 0.22); }   // 뒤쪽 보강 덧판
    if (kind === 'heat') { add(g, roundBox(0.05, 0.022, 0.12, 0.004), L.flat(0x1e2022, 0.7, 0.4), 0.0, TY - TR - 0.006, -0.42); add(g, roundBox(0.004, 0.04, 0.05, 0.001), L.flat(0xe0701a, 0.6), TR + 0.002, TY, -0.2); }   // 앞 받침 · 경고판
    add(g, roundBox(0.09, 0.03, 0.16, 0.012), L.flat(0x1a1a1a, 0.95), 0, TY + TR + 0.004, 0.16);   // 어깨 패드
    // 손잡이 받침 + 손잡이 · 앞 손잡이
    add(g, roundBox(0.04, 0.06, 0.12, 0.006), black, 0, TY - TR - 0.02, 0.04);
    gripAndTrigger(g, M, M.poly);
    add(g, roundBox(0.04, 0.03, 0.05, 0.006), black, 0, TY - TR - 0.01, -0.26);
    add(g, roundBox(0.03, 0.095, 0.034, 0.012), M.poly, 0, -0.03, -0.26);
    // 왼쪽 조준경 (받침 + 관)
    const SX = -0.072, SY = 0.104;
    add(g, roundBox(0.04, 0.03, 0.05, 0.005), black, -0.045, TY + 0.012, -0.08);
    cylZ(g, 0.017, -0.16, 0.04, L.flat(0x202224, 0.5, 0.5), SY, SX, 18);
    cylZ(g, 0.02, -0.16, -0.18, black, SY, SX, 18);
    cylZ(g, 0.019, 0.04, 0.07, L.flat(0x111111, 0.9), SY, SX, 18);
    add(g, new THREE.CircleGeometry(0.016, 18), new THREE.MeshPhysicalMaterial({ color: 0x0c1a2a, roughness: 0.05, metalness: 0.2, clearcoat: 1, emissive: 0x050c18 }), SX, SY, -0.181, Math.PI, 0, 0, false);
    // 탄두 (앞으로 튀어나옴) — 쏘면 사라지고 재장전 때 새로 꽂음
    const mag = new THREE.Group(); g.add(mag);
    const whM = gunWear(L.flat({ std: 0x3b4230, cluster: 0x6b6a4a, heat: 0x2a2d2f }[kind], 0.6, 0.3), { amount: 0.5, bare: 0x7c7e72, key: 'rkw' + kind });
    cylZ(mag, 0.026, -0.52, -0.62, black, TY);
    if (kind === 'cluster') {          // 굵은 원통 탄두: 자탄 칸 구멍 3줄 + 둥근 코
      cylZ(mag, 0.026, -0.62, -0.65, whM, TY, 0, 20, 0.064);
      cylZ(mag, 0.064, -0.65, -0.86, whM, TY, 0, 24);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + r * 0.39; add(mag, new THREE.CircleGeometry(0.009, 10), M.port, Math.cos(a) * 0.0645, TY + Math.sin(a) * 0.0645, -0.69 - r * 0.06, 0, Math.PI / 2 - a, 0, false).lookAt(Math.cos(a) * 2, TY + Math.sin(a) * 2, -0.69 - r * 0.06); }
      add(mag, new THREE.SphereGeometry(0.064, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), whM, 0, TY, -0.86, -Math.PI / 2, 0, 0);
      for (const z of [-0.665, -0.845]) cylZ(mag, 0.066, z - 0.006, z + 0.006, L.flat(BAND, 0.6), TY, 0, 24);
    } else if (kind === 'heat') {      // 긴 원뿔 + 앞 탐침 (성형작약)
      cylZ(mag, 0.026, -0.62, -0.66, whM, TY, 0, 20, 0.054);
      cylZ(mag, 0.054, -0.66, -0.74, whM, TY, 0, 22);
      cylZ(mag, 0.054, -0.74, -0.92, whM, TY, 0, 22, 0.016);
      cylZ(mag, 0.009, -0.92, -1.02, steel, TY, 0, 10, 0.007);
      cylZ(mag, 0.014, -1.02, -1.04, steel, TY, 0, 12, 0.004);
      cylZ(mag, 0.056, -0.70, -0.72, L.flat(BAND, 0.6), TY, 0, 22);
    } else {
      cylZ(mag, 0.026, -0.62, -0.66, whM, TY, 0, 20, 0.058);
      cylZ(mag, 0.058, -0.66, -0.78, whM, TY, 0, 22);
      cylZ(mag, 0.058, -0.78, -0.88, whM, TY, 0, 22, 0.02);
      cylZ(mag, 0.02, -0.88, -0.92, steel, TY, 0, 12, 0.008);
      cylZ(mag, 0.059, -0.7, -0.715, L.flat(0xc9a227, 0.6), TY, 0, 22);
    }
    // 손
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.3, -0.36, -0.08);
    RGRIP(rh); rh.fit('rocket.r');
    VGRIP(lh, V(0, -0.035, -0.26), 0.02);
    lh.fit('rocket.l');
    const lhRest = lh.snap();
    lh.elbow.set(-0.3, -0.36, -0.08);
    lh.grasp(V(0, TY, -0.72), V(-0.354, 0.354, -0.866), V(0.612, -0.612, -0.5), 0.06, { thumb: [55, 30, 10], spread: 4 }, { roll: 6, twist: 8, cradle: 20 });
    const lhMag = lh.snap();
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const reload = magReload({ lh, snaps: { rest: lhRest, mag: lhMag }, mag, AX: [0, 0, -1], out: 0.16, load: true, tilt: { gp: [-0.02, -0.03, 0.06], gr: [-0.12, -0.08, -0.12] } });
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, TY, -0.6); g.add(muzzle);
    return { group: g, arms: { r: rh, l: lh }, anim: { reload }, muzzle, mag, hip: [0.2, -0.19, -0.46], hipRot: [0.0, 0.05, -0.03], ads: [-SX, -SY, -0.26] };
  }

  // ───────── 미니건 (총열 6개가 도는 손에 드는 개틀링, 등 쪽 탄약통에서 벨트 급탄) ─────────
  function minigun() {
    const g = new THREE.Group(); g.name = 'minigun';
    const body = gunWear(L.flat(0x262823, 0.6, 0.4), { amount: 0.45, bare: 0x70726b, key: 'mnb' });
    const { black, steel, port, nitride } = M;
    const AY = 0.03, BR = 0.03;   // 총열 뭉치 축 높이 · 총열이 도는 반지름
    // 몸통 (모터 · 급탄기) + 뒤 손잡이
    side(g, [[-0.2, -0.04], [0.1, -0.04], [0.12, -0.01], [0.12, 0.07], [0.1, 0.085], [-0.2, 0.085]], 0.09, body, { bevel: 0.006 });
    cylZ(g, 0.026, -0.06, -0.19, L.flat(0x1d1e1c, 0.6, 0.5), -0.012, -0.05, 16);              // 왼쪽 아래 전동기
    for (let i = 0; i < 5; i++) cylZ(g, 0.028, -0.08 - i * 0.022, -0.086 - i * 0.022, port, -0.012, -0.05, 16);
    add(g, roundBox(0.05, 0.02, 0.07, 0.004), black, 0.05, 0.02, -0.06);                      // 오른쪽 배출구 덮개
    gripAndTrigger(g, M, M.poly);
    add(g, roundBox(0.02, 0.018, 0.016, 0.004), L.flat(0xb8321e, 0.55, 0.3), 0.03, -0.01, 0.07);   // 빨간 안전 스위치
    // 위 운반 손잡이 + 조준 고리
    for (const z of [-0.17, 0.02]) add(g, roundBox(0.014, 0.03, 0.014, 0.004), black, 0, 0.098, z);
    add(g, roundBox(0.018, 0.014, 0.22, 0.005), L.flat(0x161616, 0.85), 0, 0.116, -0.075);
    const SY = 0.142;
    add(g, new THREE.TorusGeometry(0.012, 0.0022, 6, 20), black, 0, SY, -0.12);
    add(g, roundBox(0.004, 0.024, 0.004, 0.001), black, 0, SY - 0.004, -0.12);
    add(g, new THREE.SphereGeometry(0.0012, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false }), 0, SY, -0.12, 0, 0, 0, false);
    // 총열 뭉치 고정부 (몸통 앞 원통) + 앞 세로 손잡이 받침
    cylZ(g, 0.05, -0.2, -0.26, body, AY, 0, 22);
    cylZ(g, 0.046, -0.26, -0.28, black, AY, 0, 22);
    add(g, roundBox(0.03, 0.05, 0.05, 0.006), black, 0, AY - 0.06, -0.24);
    add(g, roundBox(0.032, 0.1, 0.036, 0.012), M.poly, 0, AY - 0.13, -0.24);
    for (let i = 0; i < 4; i++) add(g, roundBox(0.034, 0.004, 0.038, 0.001), port, 0, AY - 0.16 + i * 0.016, -0.24);
    // 도는 부분: 총열 6개 + 묶음 고리 + 앞 덮개
    const spin = new THREE.Group(); spin.position.set(0, AY, 0); g.add(spin);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, x = Math.cos(a) * BR, y = Math.sin(a) * BR;
      cylZ(spin, 0.0105, -0.28, -0.8, nitride, y, x, 10);
      add(spin, new THREE.CircleGeometry(0.0055, 10), port, x, y, -0.8005, Math.PI, 0, 0, false);
    }
    cylZ(spin, 0.014, -0.28, -0.78, steel, 0, 0, 12);                                         // 가운데 축
    for (const z of [-0.34, -0.52, -0.7]) cylZ(spin, BR + 0.013, z - 0.008, z + 0.008, black, 0, 0, 20);
    cylZ(spin, BR + 0.015, -0.76, -0.795, body, 0, 0, 22);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; add(spin, roundBox(0.006, 0.006, 0.03, 0.001), port, Math.cos(a) * (BR + 0.015), Math.sin(a) * (BR + 0.015), -0.778); }
    // 탄약통 (왼쪽 아래) + 굽은 급탄 슈트
    const mag = new THREE.Group(); g.add(mag);
    const boxM = gunWear(L.flat(0x3d4330, 0.65, 0.2), { amount: 0.6, bare: 0x7b7d70, key: 'mnm' });
    add(mag, roundBox(0.1, 0.14, 0.16, 0.008), boxM, -0.02, -0.13, -0.04);
    add(mag, roundBox(0.104, 0.012, 0.164, 0.004), L.flat(0x2a2e22, 0.7), -0.02, -0.056, -0.04);
    add(mag, roundBox(0.03, 0.004, 0.09, 0.002), L.flat(0xd9d4c0, 0.7), -0.0715, -0.13, -0.04, 0, 0, Math.PI / 2);
    const chute = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.05, -0.06, -0.08), V(-0.07, -0.02, -0.12), V(-0.06, 0.03, -0.16), V(-0.03, 0.05, -0.19)]), 16, 0.014, 8), L.flat(0x1b1c1a, 0.7, 0.4));
    mag.add(chute);
    // 손
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.3, -0.4, -0.06);
    RGRIP(rh); rh.fit('minigun.r');
    VGRIP(lh, V(0, AY - 0.13, -0.24), 0.02);
    lh.fit('minigun.l');
    const lhRest = lh.snap();
    lh.elbow.set(-0.3, -0.4, -0.06);
    lh.grasp(V(-0.02, -0.12, -0.04), V(0, 0.985, -0.17), V(-1, 0, 0), 0.05, { thumb: [20, 30, 20], spread: 2 });
    const lhMag = lh.snap();
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const reload = magReload({ lh, snaps: { rest: lhRest, mag: lhMag }, mag, AX: [-0.25, -0.97, 0.05], out: 0.09, tilt: { gp: [-0.04, 0.05, 0.02], gr: [0.24, -0.05, -0.36] } });
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, AY, -0.81); g.add(muzzle);
    return { group: g, arms: { r: rh, l: lh }, anim: { reload }, muzzle, mag, spin, hip: [0.15, -0.19, -0.54], hipRot: [0.02, 0.09, -0.05], ads: [0, -SY, -0.3] };
  }

  // ───────── 경기관총 (가벼운 벨트 급탄 · 아래 천 탄약통) ─────────
  function lmg() {
    const g = new THREE.Group(); g.name = 'lmg';
    const recv = gunWear(L.flat(0x24262a, 0.5, 0.55), { amount: 0.7, bare: 0x8f918c, key: 'lmr' }), { black, port, nitride } = M;
    side(g, [[-0.12, -0.03], [0.17, -0.03], [0.17, 0.09], [-0.12, 0.09]], 0.05, recv, { bevel: 0.004 });
    prism(g, octagon(0.06, 0.07, 0.014), -0.12, -0.36, recv, 0.004).position.y = 0.045;
    cylZ(g, 0.011, -0.36, -0.7, nitride, 0.055); add(g, roundBox(0.01, 0.06, 0.012, 0.003), black, 0, 0.12, -0.56); add(g, new THREE.CircleGeometry(0.007, 12), port, 0, 0.055, -0.7005, Math.PI, 0, 0, false);
    gripAndTrigger(g, M, M.poly);
    side(g, [[0.17, 0.08], [0.43, 0.08], [0.43, -0.06], [0.4, -0.06], [0.2, 0.02]], 0.044, M.poly, { bevel: 0.006 });
    const mag = new THREE.Group(); g.add(mag);
    add(mag, roundBox(0.12, 0.1, 0.075, 0.012), gunWear(L.flat(0x4a4f38, 0.9, 0), { amount: 0.3, bare: 0x6a6c58, key: 'lmb' }), 0, -0.035, -0.1);
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.17, -0.21, 0.1);
    RGRIP(rh); rh.fit('lmg.r');
    lh.grasp(V(0, 0.03, -0.27), V(-0.354, 0.354, -0.866), V(0.612, -0.612, -0.5), 0.036, { thumb: [55, 30, 10], spread: 4 }, { roll: 6, twist: 8, cradle: 20 });
    lh.fit('lmg.l'); const lhRest = lh.snap();
    lh.grasp(V(-0.005, -0.045, -0.1), V(0, 0.985, -0.17), V(-1, 0, 0), 0.05, { thumb: [20, 30, 20], spread: 2 });
    lh.fit('lmg.mag'); const lhMag = lh.snap();
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const reload = magReload({ lh, snaps: { rest: lhRest, mag: lhMag }, mag, AX: [-0.2, -0.98, 0.05], tilt: { gp: [-0.04, 0.05, 0.02], gr: [0.24, -0.05, -0.36] } });
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.055, -0.72); g.add(muzzle);
    return { group: g, arms: { r: rh, l: lh }, anim: { reload }, muzzle, mag, hip: [0.135, -0.18, -0.54], hipRot: [0.02, 0.1, -0.05], ads: [0, -0.157, -0.3] };
  }

  // ───────── 일회용 고폭탄 발사기 (한 발 쏘면 관째 버림 · 재장전 없음) ─────────
  function dhe() {
    const g = new THREE.Group(); g.name = 'dhe';
    const TY = 0.045, tube = gunWear(L.flat(0x474a2e, 0.7, 0.2), { amount: 0.8, bare: 0x8a8c80, key: 'dhe' }), { black, port } = M;
    cylZ(g, 0.0385, 0.29, -0.4, tube, TY, 0, 20); cylZ(g, 0.036, 0.62, 0.29, L.flat(0x18191a, 0.7, 0.3), TY, 0, 20);
    add(g, new THREE.CircleGeometry(0.034, 20), port, 0, TY, -0.4005, Math.PI, 0, 0, false);
    gripAndTrigger(g, M, M.poly); add(g, roundBox(0.03, 0.095, 0.034, 0.012), M.poly, 0, -0.03, -0.26);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0432, 0.0432, 0.022, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8a820, roughness: 0.65, metalness: 0.1 })); band.rotation.x = Math.PI / 2; band.position.set(0, TY, -0.33); g.add(band);   // 노란 띠 = 고폭탄
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.3, -0.36, -0.08);
    RGRIP(rh); rh.fit('rocket.r');
    VGRIP(lh, V(0, -0.035, -0.26), 0.02); lh.fit('rocket.l');
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, TY, -0.42); g.add(muzzle);
    return { group: g, arms: { r: rh, l: lh }, anim: null, muzzle, mag: null, hip: [0.17, -0.17, -0.44], hipRot: [0.0, 0.06, -0.03], ads: [0, -0.128, -0.3] };
  }

  // ───────── 4연장 레이저 유도 미사일 (관 네 개 · 왼쪽 조준기 · 재장전 없음): 겉모습은 assets/guns/qmsl.glb ─────────
  function qmsl() {
    const g = new THREE.Group(); g.name = 'qmsl';
    const body = gunWear(L.flat(0x4a4e36, 0.7, 0.2), { amount: 0.8, bare: 0x8a8c80, key: 'qms' }), head = L.flat(0x7a3a20, 0.25, 0.3), O = 0.051, CY = 0.1, tubes = [];
    add(g, roundBox(0.226, 0.226, 0.29, 0.016), body, 0, CY, 0.03); add(g, roundBox(0.06, 0.068, 0.135, 0.006), body, -0.143, 0.203, -0.225);
    // 쏘는 차례: 왼쪽 위 → 오른쪽 아래 → 오른쪽 위 → 왼쪽 아래 (무게가 한쪽으로 쏠리지 않게)
    const V4 = { m0: [-O, CY + O], m1: [O, CY + O], m2: [-O, CY - O], m3: [O, CY - O] }, out = {};
    for (const [k, [x, y]] of Object.entries(V4)) { cylZ(g, 0.0455, 0.3, -0.565, body, y, x, 18); const h = out[k] = new THREE.Group(); g.add(h); cylZ(h, 0.036, -0.46, -0.566, head, y, x, 16); }
    for (const k of ['m0', 'm3', 'm1', 'm2']) tubes.push({ g: out[k], at: [...V4[k], -0.6] });
    gripAndTrigger(g, M, M.poly); add(g, roundBox(0.03, 0.095, 0.034, 0.012), M.poly, 0, -0.075, -0.26);
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.3, -0.36, -0.08);
    RGRIP(rh); rh.fit('rocket.r');
    VGRIP(lh, V(0, -0.075, -0.26), 0.02); lh.fit('rocket.l');
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const muzzle = new THREE.Object3D(); muzzle.position.set(...tubes[0].at); g.add(muzzle);
    return { group: g, arms: { r: rh, l: lh }, anim: null, muzzle, mag: null, ...out, tubes, hip: [0.22, -0.285, -0.48], hipRot: [0.03, 0.1, -0.01], ads: [0.143, -0.212, 0] };
  }

  // ───────── 중기관총 (Volume 4 · 전술 차량에 얹힌 것과 같은 총): 삼각대에서 떼어 내 손잡이를 단 것 · 왼쪽 탄약통 ─────────
  function hmg() {
    const g = new THREE.Group(); g.name = 'hmg';
    const { black, steel, nitride } = M, recv = gunWear(L.flat(0x2b2d2e, 0.5, 0.6), { amount: 0.7, bare: 0x8f918c, key: 'hmr' });
    side(g, [[-0.16, -0.05], [0.3, -0.05], [0.3, 0.05], [-0.16, 0.05]], 0.07, recv, { bevel: 0.004 });
    cylZ(g, 0.03, -0.16, -0.32, recv, 0.01); cylZ(g, 0.014, -0.32, -0.62, nitride, 0.01);
    gripAndTrigger(g, M, M.poly); add(g, roundBox(0.03, 0.095, 0.034, 0.012), M.poly, 0, -0.075, -0.268);
    const mag = new THREE.Group(); g.add(mag);
    add(mag, roundBox(0.07, 0.14, 0.2, 0.006), gunWear(L.flat(0x3d4330, 0.65, 0.2), { amount: 0.6, bare: 0x7b7d70, key: 'mnm' }), -0.085, -0.05, -0.07);
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.3, -0.36, -0.08);
    RGRIP(rh); rh.fit('minigun.r');
    VGRIP(lh, V(0, -0.075, -0.268), 0.02); lh.fit('rocket.l');
    const lhRest = lh.snap();
    lh.elbow.set(-0.32, -0.38, 0.02);
    lh.grasp(V(-0.085, -0.075, -0.07), V(0, 0.985, -0.17), V(-1, 0, 0), 0.042, { thumb: [20, 30, 20], spread: 2 });
    const lhMag = lh.snap();
    lh.elbow.set(-0.3, -0.36, -0.08); lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const reload = magReload({ lh, snaps: { rest: lhRest, mag: lhMag }, mag, AX: [-0.6, -0.78, 0.05], out: 0.09, tilt: { gp: [-0.03, 0.05, 0.02], gr: [0.22, -0.08, -0.3] } });
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.01, -0.64); g.add(muzzle);
    return { group: g, arms: { r: rh, l: lh }, anim: { reload }, muzzle, mag, hip: [0.145, -0.165, -0.5], hipRot: [0.02, 0.09, -0.05], ads: [0, -0.1, -0.3] };
  }

  // ───────── 맥시건 (Volume 4): 굵은 회전 총열 · 탄창 없음 · 탄약 배낭에서 금속 급탄로로 이어짐 ─────────
  function maxigun() {
    const g = new THREE.Group(); g.name = 'maxigun';
    const { black, steel, port, nitride } = M, body = gunWear(L.flat(0x2a2b28, 0.55, 0.45), { amount: 0.5, bare: 0x70726b, key: 'mxb' }), AY = 0.055;
    cylZ(g, 0.1, 0.26, -0.15, body, AY, 0, 24); gripAndTrigger(g, M, M.poly);
    add(g, roundBox(0.03, 0.1, 0.034, 0.012), M.poly, -0.045, -0.095, -0.25);
    const spin = new THREE.Group(); spin.position.set(0, AY, 0); g.add(spin);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cylZ(spin, 0.013, -0.15, -0.66, nitride, Math.sin(a) * 0.036, Math.cos(a) * 0.036, 10); }
    for (const z of [-0.3, -0.62]) cylZ(spin, 0.058, z - 0.02, z + 0.02, black, 0, 0, 22);
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.3, -0.4, -0.06);
    RGRIP(rh); rh.fit('minigun.r');
    VGRIP(lh, V(-0.045, -0.095, -0.25), 0.02); lh.fit('minigun.l');
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, AY, -0.67); g.add(muzzle);
    // 급탄로: 총 오른쪽 뒤에서 허리 뒤 배낭으로 휘어 내려가는 금속 마디 (배낭을 멨을 때만 보임) · 마디 사이로 황동 탄이 보임
    const hs = new THREE.Group(); hs.userData.fx = true; hs.visible = false; g.add(hs);
    const path = new THREE.CatmullRomCurve3([V(0.12, 0.025, 0.03), V(0.19, 0.045, 0.045), V(0.25, 0.03, 0.11), V(0.285, -0.05, 0.24), V(0.3, -0.16, 0.42), V(0.3, -0.24, 0.64), V(0.28, -0.24, 0.8)]), N = 50;
    const link = new THREE.InstancedMesh(roundBox(0.078, 0.026, 0.0125, 0.003), gunWear(L.flat(0x3a3c3b, 0.42, 0.8), { amount: 0.8, bare: 0x9a9c98, key: 'mxl' }), N), brass = new THREE.InstancedMesh(new THREE.BoxGeometry(0.066, 0.016, 0.02), L.flat(0xa87c34, 0.35, 0.85), N), o = new THREE.Object3D(); let X = V(0, 0, 1);
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1) * 0.98, T = path.getTangentAt(t), x = X.clone().addScaledVector(T, -X.dot(T)).normalize(), y = new THREE.Vector3().crossVectors(T, x); X = x;   // 비틀림 없이 이어 감
      o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, T)); o.position.copy(path.getPointAt(t)); o.updateMatrix(); link.setMatrixAt(i, o.matrix); brass.setMatrixAt(i, o.matrix);
    }
    hs.add(link, brass);
    return { group: g, arms: { r: rh, l: lh }, anim: {}, muzzle, mag: null, spin, hose: hs, hip: [0.2, -0.25, -0.66], hipRot: [0.03, 0.16, -0.06], ads: [0, -0.24, -0.42] };
  }

  return { mg: mg(), hmg: hmg(), maxigun: maxigun(), lmg: lmg(), dhe: dhe(), qmsl: qmsl(), minigun: minigun(), flamer: flamer(), cremator: flamer(true), rocket: rocket(), crocket: rocket('cluster'), athe: rocket('heat') };
}
