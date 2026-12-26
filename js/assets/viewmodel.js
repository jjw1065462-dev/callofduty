// A. 1인칭 뷰모델: 장갑 낀 손(손가락 3마디 관절) + 소총 / 권총 / 수류탄 / 섬광탄
// 좌표: 총구가 -z, 위가 +y. 단위 m.
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { roundBox, extrude, lathe, add } from './geo.js';
import { makeArms, HAND_POSES, lerpPose } from './arms.js';
import { track, val, jolts, applyHand, follow, reset, placeHand, add3, mix3, EASE } from './vmAnim.js';
import { buildGuns, dmrScope } from './viewmodelGuns.js';
import { buildHeavy } from './viewmodelHeavy.js';
import { buildGear } from './viewmodelGear.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// 하부 리시버 왼쪽 각인: 조정간 표시, 제조 문구
function markings() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const x = c.getContext('2d'); x.fillStyle = 'rgba(215,212,200,.85)'; x.strokeStyle = x.fillStyle;
  x.font = '600 22px Arial, sans-serif'; x.fillText('CITY FRONT ARMS', 120, 52); x.font = '500 16px Arial, sans-serif'; x.fillText('MOD. CF4  CAL 5.56 NATO', 120, 80); x.fillText('SER. CF-04817', 120, 102);
  x.font = '700 15px Arial, sans-serif'; x.fillText('SAFE', 18, 40); x.fillText('SEMI', 18, 118);
  x.lineWidth = 2; x.beginPath(); x.arc(86, 80, 18, -0.9, 0.9); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function reticleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.strokeStyle = x.fillStyle = 'rgba(255,45,30,1)'; x.lineWidth = 3.5; x.shadowColor = 'rgba(255,60,40,1)'; x.shadowBlur = 6;
  x.beginPath(); x.arc(64, 64, 40, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(64, 64, 4, 0, Math.PI * 2); x.fill();
  for (const [a, b, c2, d] of [[64, 20, 64, 30], [64, 98, 64, 108], [20, 64, 30, 64], [98, 64, 108, 64]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 옆모습(z, y) 점 목록을 x 두께로 돌출
const side = (g, pts, width, mat, { bevel = 0.003, x = 0 } = {}) => add(g, extrude(pts, width, { bevel, uv: 0.05 }), mat, x, 0, 0, 0, -Math.PI / 2);
// 단면(x, y)을 z 방향 길이로 돌출 (z0 ~ z1)
const prism = (g, pts, z0, z1, mat, bevel = 0.003) => { const m = add(g, extrude(pts, Math.abs(z1 - z0), { bevel, uv: 0.05 }), mat); m.position.z = (z0 + z1) / 2; return m; };
const octagon = (w, h, c) => [[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]];

// 총기 마모 셰이더: 모서리(면 방향이 축에서 벗어난 깎인 면)는 도장이 벗겨져 알루미늄이 드러나고,
// 가는 긁힘 자국, 손때(거칠기 얼룩). 법선·위치는 총 좌표(부품을 합친 뒤에도 그대로)
export function gunWear(mat, { amount = 1, bare = 0x9a9b98, key = '' } = {}) {
  const m = mat.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBare = { value: new THREE.Color(bare) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGN; varying vec3 vGP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGN = normal; vGP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGN; varying vec3 vGP; uniform vec3 uBare; float gW = 0.0;
      float gh(vec2 p) { p = fract(p * vec2(0.1031, 0.103)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }
      vec2 gUV() { vec3 a = abs(vGN); return a.x > a.y && a.x > a.z ? vGP.zy : (a.y > a.z ? vGP.xz : vGP.xy); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 u = gUV();
          vec3 a = abs(normalize(vGN)); float e = 1.0 - max(max(a.x, a.y), a.z);
          float edge = smoothstep(0.03, 0.07, e) * smoothstep(0.2, 0.12, e); // 좁은 모서리 깎임면만 (넓은 45° 면 제외)
          float n = gn(u * 160.0) * 0.55 + gn(u * 420.0) * 0.3 + gn(u * 40.0) * 0.15;
          gW = edge * smoothstep(0.5, 0.72, n) * ${amount.toFixed(2)};
          // 가는 긁힘: 비스듬한 선 몇 갈래가 군데군데
          float sc = smoothstep(0.985, 1.0, sin(dot(u, vec2(0.8, 0.6)) * 700.0 + gn(u * 30.0) * 12.0)) * smoothstep(0.78, 0.9, gn(u * 14.0 + 7.0));
          gW = max(gW, sc * 0.45 * ${amount.toFixed(2)});
          diffuseColor.rgb = mix(diffuseColor.rgb, uBare, gW);
          diffuseColor.rgb *= 0.92 + 0.16 * gn(u * 55.0 + 3.0);
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor * (0.8 + 0.4 * gn(gUV() * 35.0 + 11.0)), 0.32, gW);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.9, gW);');
  };
  m.customProgramCacheKey = () => 'gunWear' + amount + bare + key;
  return m;
}

// wear: 1인칭 총과 같은 마모 재질만 (모양은 hd 일 때만 더 자세하게) — 적 병사 총용
export function makeViewmodel(L, { hd = false, wear = hd, gear = false } = {}) {
  const M = {
    anod: L.get('gunMetal', { repeat: [6, 6] }),                 // 아노다이징 알루미늄
    poly: L.get('polymer', { repeat: [6, 6] }),
    tan: L.get('polymer', { base: '#5f4c3c', repeat: [6, 6] }),
    fde: L.get('polymer', { base: '#56463a', repeat: [5, 5] }),                    // 플랫 다크 어스 (세라코트)
    nitride: L.flat(0x2a2b2d, 0.42, 0.65),
    black: L.flat(0x18191b, 0.42, 0.6), steel: L.flat(0x4c5054, 0.28, 0.9), port: L.flat(0x070708, 0.9),
    brass: L.flat(0xb88a3e, 0.3, 0.9),
  };
  const tube = wear ? M.nitride : M.black; // 버퍼튜브처럼 둥근 부품은 마모 셰이더 제외 (둥근 면이 전부 모서리로 잡힘)
  if (wear) {
    M.anod = gunWear(M.anod, { amount: 0.9, bare: 0xa3a4a2, key: 'a' });
    M.fde = gunWear(M.fde, { amount: 0.85, bare: 0x85837c, key: 'f' });
    M.tan = gunWear(M.tan, { amount: 0.6, bare: 0x6a5b4c, key: 't' });
    M.black = gunWear(M.black, { amount: 0.8, bare: 0x8c8d8c, key: 'b' });
  }

  const A = makeArms(L, { player: hd });   // 1인칭(hd) 팔은 고른 대원의 모습을 입음

  // ───────── 소총 ─────────
  // dmr: 지정사수소총 (7.62mm) — 긴 총열덮개·총열 + 제퇴기, 곧은 20발 탄창, 4배율 조준경
  function rifle(dmr = false, xp = false, ir = false, name = '') {
    const g = new THREE.Group(); g.name = name || (ir ? 'irifle' : xp ? 'xdmr' : dmr ? 'dmr' : 'rifle');
    const HG = dmr ? -0.6 : -0.52, NS = dmr ? 6 + 2 : 6;
    const { anod, poly, tan, fde, black, steel, port } = M;
    // 하부 리시버 + 탄창 삽입구(넓게) + 방아쇠울 + 손잡이
    side(g, [[-0.14, -0.034], [0.112, -0.034], [0.13, -0.018], [0.132, 0.03], [-0.14, 0.03]], 0.056, anod);
    side(g, [[-0.128, -0.034], [-0.036, -0.034], [-0.03, -0.052], [-0.036, -0.066], [-0.126, -0.066], [-0.132, -0.05]], 0.064, anod, { bevel: 0.005 });
    side(g, [[0.0, -0.034], [0.078, -0.034], [0.08, -0.07], [0.068, -0.078], [0.004, -0.076], [-0.002, -0.066], [0.007, -0.064], [0.009, -0.048], [0.066, -0.048], [0.066, -0.066]], 0.012, black, { bevel: 0.0015 });
    add(g, roundBox(0.006, 0.026, 0.008, 0.002), steel, 0, -0.046, 0.036, 0.25);             // 방아쇠
    side(g, [[0.056, -0.034], [0.094, -0.034], [0.104, -0.05], [0.14, -0.138], [0.13, -0.152], [0.1, -0.152], [0.084, -0.118], [0.09, -0.1], [0.076, -0.074], [0.05, -0.05]], 0.034, fde, { bevel: 0.007 });
    add(g, new THREE.CylinderGeometry(0.0045, 0.0045, 0.06, 10), steel, 0, 0.0, -0.11, 0, 0, Math.PI / 2);    // 핀
    add(g, new THREE.CylinderGeometry(0.0045, 0.0045, 0.06, 10), steel, 0, 0.012, 0.115, 0, 0, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.006, 14), black, 0.03, -0.012, 0.03, 0, 0, Math.PI / 2); // 조정간
    add(g, roundBox(0.004, 0.012, 0.014, 0.002), black, 0.03, -0.004, 0.03);
    add(g, roundBox(0.01, 0.012, 0.012, 0.003), black, 0.031, -0.02, -0.028);                // 탄창 멈치
    add(g, roundBox(0.006, 0.03, 0.02, 0.002), black, -0.031, -0.01, -0.07);                 // 노리쇠 멈치
    const decal = add(g, new THREE.PlaneGeometry(0.16, 0.05), new THREE.MeshStandardMaterial({ map: markings(), transparent: true, roughness: 0.6, metalness: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), -0.0291, -0.003, -0.01, 0, -Math.PI / 2, 0, false);
    decal.renderOrder = 2;
    // 상부 리시버 + 배출구 + 탄피받이 + 전진기 + 장전손잡이
    side(g, [[-0.15, 0.03], [0.14, 0.03], [0.14, 0.064], [0.12, 0.076], [-0.15, 0.076]], 0.054, anod);
    add(g, roundBox(0.004, 0.022, 0.07, 0.002), port, 0.026, 0.05, -0.02);
    add(g, roundBox(0.002, 0.026, 0.06, 0.001), black, 0.029, 0.048, 0.01, 0, 0.05);       // 먼지 덮개
    add(g, roundBox(0.012, 0.03, 0.02, 0.004), anod, 0.031, 0.056, 0.03);                    // 탄피받이
    add(g, new THREE.CylinderGeometry(0.009, 0.01, 0.03, 14), anod, 0.03, 0.052, 0.07, 0.4, 0, Math.PI / 2 - 0.3);
    add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.004, 14), steel, 0.044, 0.056, 0.074, 0.4, 0, Math.PI / 2 - 0.3);
    add(g, roundBox(0.068, 0.01, 0.022, 0.003), black, 0, 0.074, 0.15);
    // 레일 (상부 + 핸드가드)
    const tooth = roundBox(0.034, 0.007, 0.0055, 0.0012);
    add(g, roundBox(0.03, 0.012, 0.29, 0.002), black, 0, 0.082, -0.005);
    for (let i = 0; i < 27; i++) add(g, tooth, black, 0, 0.0915, -0.145 + i * 0.0105);
    // 팔각 핸드가드 + M-LOK 홈
    prism(g, octagon(0.064, 0.068, 0.016), -0.15, HG, dmr ? black : fde, 0.004).position.y = 0.04;
    add(g, roundBox(0.03, 0.012, -HG - 0.16, 0.002), black, 0, 0.08, (HG - 0.15) / 2);
    for (let i = 0; i < (dmr ? 41 : 33); i++) add(g, tooth, black, 0, 0.0895, HG + 0.02 + i * 0.0105);
    const slot = roundBox(0.004, 0.011, 0.032, 0.002);
    for (const sx of [-1, 1]) for (let i = 0; i < NS; i++) {
      add(g, slot, port, sx * 0.0315, 0.04, -0.2 - i * 0.05);
      add(g, slot, port, sx * 0.025, 0.012, -0.2 - i * 0.05, 0, 0, sx * 45 * DEG);
    }
    add(g, roundBox(0.04, 0.008, -HG - 0.16, 0.003), dmr ? black : fde, 0, 0.006, (HG - 0.15) / 2);
    // 총열 + 가스블록 + 소염기(새장형) / 지정사수: 굵고 긴 총열 + 제퇴기
    if (dmr) {
      add(g, new THREE.CylinderGeometry(0.0125, 0.0125, 0.22, 18), steel, 0, 0.04, -0.7, Math.PI / 2);
      add(g, roundBox(0.032, 0.03, 0.06, 0.006), black, 0, 0.04, -0.835);
      for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) add(g, roundBox(0.004, 0.018, 0.009, 0.002), port, sx * 0.016, 0.04, -0.818 - i * 0.015);
      add(g, new THREE.CircleGeometry(0.007, 14), port, 0, 0.04, -0.8655, Math.PI, 0, 0, false);
    } else {
    add(g, new THREE.CylinderGeometry(0.0105, 0.0105, 0.18, 18), steel, 0, 0.04, -0.6, Math.PI / 2);
    add(g, lathe([[0.0165, 0], [0.0165, 0.052], [0.014, 0.058], [0.008, 0.058], [0.008, 0]], 20), black, 0, 0.04, -0.66, -Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI - Math.PI / 2 + 0.3; add(g, roundBox(0.007, 0.005, 0.032, 0.0015), port, Math.sin(a) * 0.016, 0.04 + Math.cos(a) * 0.016, -0.69, 0, 0, -a); }
    }
    // 탄창 (곡선, 리브)
    const magPts = [];
    if (dmr) {   // 7.62mm 20발: 거의 곧고 두툼함
      for (let i = 0; i <= 6; i++) { const t = i / 6; magPts.push([-0.126 + t * 0.03, -0.06 - t * 0.15]); }
      for (let i = 6; i >= 0; i--) { const t = i / 6; magPts.push([-0.03 + t * 0.034, -0.06 - t * 0.145]); }
    } else {
    for (let i = 0; i <= 10; i++) { const t = i / 10; magPts.push([-0.123 + t * 0.042 - t * t * 0.02, -0.06 - t * 0.19]); }
    for (let i = 10; i >= 0; i--) { const t = i / 10; magPts.push([-0.04 + t * 0.06 - t * t * 0.012, -0.06 - t * 0.18]); }
    }
    const mag = new THREE.Group(); g.add(mag);
    side(mag, magPts, dmr ? 0.034 : 0.03, dmr ? M.poly : tan, { bevel: 0.004 });
    if (dmr) {
      for (let i = 0; i < 4; i++) { const t = 0.2 + i * 0.18; add(mag, roundBox(0.036, 0.004, 0.09, 0.0015), M.poly, 0, -0.06 - t * 0.148, -0.078 + t * 0.032, -0.2); }
      add(mag, roundBox(0.04, 0.012, 0.1, 0.005), M.black, 0, -0.212, -0.06, -0.2);
    } else {
    for (let i = 0; i < 5; i++) { const t = 0.25 + i * 0.13; add(mag, roundBox(0.032, 0.004, 0.07, 0.0015), tan, 0, -0.06 - t * 0.185, -0.08 + t * 0.045, -0.2 * t); }
    add(mag, roundBox(0.036, 0.012, 0.078, 0.005), M.poly, 0, -0.247, -0.035, -0.18);       // 바닥판
    }
    // 개머리판 + 버퍼튜브
    add(g, new THREE.CylinderGeometry(0.0155, 0.0155, 0.17, 18), tube, 0, 0.034, 0.21, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.019, 0.019, 0.01, 8), black, 0, 0.034, 0.135, Math.PI / 2);
    side(g, [[0.2, 0.058], [0.36, 0.066], [0.368, -0.088], [0.352, -0.094], [0.315, -0.03], [0.26, -0.012], [0.22, -0.006], [0.2, 0.004]], 0.044, fde, { bevel: 0.008 });
    add(g, roundBox(0.048, 0.16, 0.022, 0.008), L.flat(0x111111, 0.95), 0, -0.012, 0.372, -0.04);
    add(g, new THREE.TorusGeometry(0.008, 0.002, 6, 12), steel, 0.025, 0.02, 0.29, 0, Math.PI / 2);
    // 홀로그래픽 사이트 (창 중심 = 총 기준 y 0.128)
    const sight = new THREE.Group(); sight.position.set(0, 0.095, -0.03); if (!dmr) g.add(sight);
    add(sight, roundBox(0.036, 0.008, 0.088, 0.003), black, 0, 0.004, 0);                    // 마운트
    add(sight, roundBox(0.012, 0.012, 0.026, 0.004), black, 0.022, 0.004, 0.016);            // 고정 노브
    add(sight, new THREE.CylinderGeometry(0.0065, 0.0065, 0.01, 14), black, 0.03, 0.004, 0.016, 0, 0, Math.PI / 2);
    add(sight, roundBox(0.044, 0.014, 0.086, 0.005), black, 0, 0.014, 0);                    // 본체 아랫부분
    for (const bz of [0.01, 0.026]) add(sight, roundBox(0.004, 0.007, 0.01, 0.0015), L.flat(0x3a3a3a, 0.8), 0.023, 0.015, bz); // 버튼
    const ear = [[0.022, 0.018], [-0.042, 0.018], [-0.046, 0.026], [-0.043, 0.054], [0.012, 0.054], [0.022, 0.044]];
    for (const x of [-0.0205, 0.0205]) side(sight, ear, 0.004, black, { bevel: 0.0012, x });   // 후드 옆판
    add(sight, roundBox(0.045, 0.004, 0.06, 0.0015), black, 0, 0.055, -0.014);              // 후드 윗판
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe2f0, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
    add(sight, new THREE.PlaneGeometry(0.038, 0.034), glassMat, 0, 0.035, -0.026, 0, 0, 0, false);
    const ret = add(sight, new THREE.PlaneGeometry(0.016, 0.016), new THREE.MeshBasicMaterial({ map: reticleTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 0.033, -0.025, 0, 0, 0, false);
    ret.renderOrder = 3;
    if (dmr) dmrScope(g, M, L); else add(g, roundBox(0.02, 0.022, 0.024, 0.003), black, 0, 0.102, -0.49);                     // 접이식 가늠쇠
    if (hd) rifleDetail(g, M, L);

    // 손: 오른손은 손잡이, 왼손은 총열덮개 아래
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.17, -0.21, 0.1);   // 팔꿈치: 손목이 이쪽을 향하도록 쥐는 각도를 자동 계산
    rh.grasp(V(0, -0.088, 0.1), V(0, -0.87, 0.5), V(1, 0, 0.1), 0.018, { curl: [[22, 34, 14]], thumb: [5, -5, 25] }); rh.fit(g.name + '.r');
    // 왼손: 총열덮개를 아래-오른쪽에서 받치고, 엄지는 왼쪽 면을 따라 앞-위로 뻗음
    // 받침 파지: 손을 덮개에 30° 비스듬히 감아 손바닥이 플레이어 쪽을 보게 + 손바닥을 젖혀 열고, 엄지는 덮개 왼쪽 면을 따라 앞으로
    lh.grasp(V(0, 0.04, -0.37), V(-0.354, 0.354, -0.866), V(0.612, -0.612, -0.5), 0.034, { thumb: [55, 30, 10], spread: 4 }, { roll: 6, twist: 8, cradle: 20 }); lh.fit(g.name + '.l');
    // 재장전용 왼손 자세: 탄창 옆면을 감싸 쥠
    const lhRest = lh.snap();
    lh.grasp(V(0, -0.17, -0.06), V(0, 0.985, -0.17), V(-1, 0, 0), 0.03, { thumb: [20, 30, 20], spread: 1 }); lh.fit(g.name + '.mag');
    const lhMag = lh.snap();
    // 노리쇠 멈치(왼쪽 -0.031, -0.01, -0.07)를 손바닥으로 치는 자세: 손등은 바깥(-x), 손가락은 앞·위
    const lhSlap = placeHand(lh, V(-0.036, -0.012, -0.07), V(-1, 0.1, 0), V(0, 0.5, -1), { curl: [[12, 14, 8], [10, 12, 8], [12, 14, 8], [16, 16, 10]], spread: 4, thumb: [44, 6, 8] });
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    // 손목 단말기 확인 자세 (블랙 타이드 인트로 끝): 왼손을 얼굴 앞으로 들어 손등·손목 화면이 보이게
    const lhWrist = placeHand(lh, V(-0.17, 0.165, 0.03), V(0.05, 0.6, 1), V(1, 0.08, -0.3), { curl: [[18, 22, 12], [22, 26, 14], [26, 30, 16], [30, 32, 18]], spread: 3, thumb: [30, 10, 14] });
    lh.blend(lhRest, lhRest, 0);
    const snaps = { rest: lhRest, mag: lhMag, slap: lhSlap, wrist: lhWrist };
    // 손목 단말기 (왼쪽 손목 위 작은 화면): 평소엔 어둡게, 확인할 때 켜짐
    const wdev = new THREE.Group(), wb = lh.hand.userData.skin.skeleton, wi = wb.bones.indexOf(lh.hand.userData.armBones[0]);
    lh.hand.userData.wear = (bare) => { wb.boneInverses[wi].clone().multiply(new THREE.Matrix4().makeTranslation(0.002, bare ? 0.0265 : 0.041, 0.074)).decompose(wdev.position, wdev.quaternion, wdev.scale); };   // 맨팔은 손목이 가늘어 더 낮게
    lh.hand.userData.wear(A.look() && A.look().sleeve !== 'long'); wb.bones[wi].add(wdev);   // 장갑 손목 위에 얹어 손목과 같이 움직이게
    add(wdev, roundBox(0.036, 0.009, 0.034, 0.003), L.flat(0x15181b, 0.6, 0.2), 0, 0, 0);
    const wScrM = new THREE.MeshBasicMaterial({ color: 0x0b1a12 });
    add(wdev, new THREE.PlaneGeometry(0.029, 0.026), wScrM, 0, 0.005, 0, -Math.PI / 2, 0, 0, false);
    const E0 = lh.elbow.clone(), EW = [-0.44, -0.16, 0.24];
    const wristHand = track([
      { t: 0, h: 'rest', eb: [E0.x, E0.y, E0.z] },
      { t: 0.5, h: 'wrist', ho: [0, -0.02, 0.02], eb: EW, e: 'out' },
      { t: 0.62, ho: [0, 0, 0] },
      { t: 0.95, ho: [0.004, -0.008, 0], e: 'in' },        // 손목을 살짝 털어 화면을 켬
      { t: 1.08, ho: [0, 0, 0] },
      { t: 1.85, ho: [0.006, 0.004, -0.01] },
      { t: 2.35, h: 'rest', ho: [0, 0, 0], eb: [E0.x, E0.y, E0.z], e: 'smooth' },
    ], { eb: [E0.x, E0.y, E0.z] });
    const wristGun = track([
      { t: 0 },
      { t: 0.45, gp: [0.035, -0.07, 0.03], gr: [-0.22, 0.2, 0.16], e: 'out' },
      { t: 1.9, gp: [0.03, -0.065, 0.025], gr: [-0.2, 0.18, 0.14] },
      { t: 2.4, gp: [0, 0, 0], gr: [0, 0, 0] },
    ]);
    let wIdle = true;
    // 효과음과 맞춘 시각: 탄창 빠짐 E1 = 0.2D, 새 탄창 삽입 E2 = 0.69D (+0.1초에 끝까지 꽂힘), 노리쇠 멈치 E3 = E2 + 0.36초
    const AX = [0, -0.985, 0.17]; // 탄창이 빠지는 방향
    let cache = { D: -1 }, idle = false;
    const build = (D) => {
      const E1 = 0.2 * D, E2 = 0.69 * D, E3 = E2 + 0.36;
      const hand = track([
        { t: 0, h: 'rest' },
        { t: E1 - 0.2, h: 'mag' },                                         // 탄창을 감싸 쥠
        { t: E1 - 0.03, h: 'mag', ho: add3([0, 0, 0], AX, -0.004) },        // 멈치 누르는 동안 살짝 받침
        { t: E1 + 0.1, ho: add3([0, 0, 0], AX, 0.075), e: 'out' },          // 확 뽑음
        { t: E1 + 0.38, ho: [-0.07, -0.4, 0.12], e: 'in' },                // 빈 탄창 들고 화면 밖으로
        { t: E2 - 0.36, ho: [-0.07, -0.4, 0.12] },                          // (새 탄창 꺼냄)
        { t: E2 - 0.12, ho: add3([0, 0, 0], AX, 0.06), e: 'out' },          // 탄창 구멍 밑에 맞춤
        { t: E2, ho: add3([0, 0, 0], AX, 0.022), e: 'in' },                 // 밀어 넣기 시작 (딸깍)
        { t: E2 + 0.1, ho: [0, 0, 0], e: 'in' },                            // 끝까지 꽝
        { t: E2 + 0.17, ho: add3([0, 0, 0], AX, -0.004) },
        { t: E3 - 0.08, h: 'slap', ho: [-0.075, 0.012, 0.035] },            // 멈치 옆으로 손을 뺐다가
        { t: E3, ho: [0, 0, 0], e: 'in' },                                  // 탁 침 (노리쇠 닫힘)
        { t: E3 + 0.13, ho: [-0.035, 0.0, 0.012], e: 'out' },
        { t: D - 0.03, h: 'rest', ho: [0, 0, 0] },
      ]);
      const gun = track([
        { t: 0 },
        { t: E1 - 0.2, gp: [-0.05, 0.05, 0], gr: [0.26, 0.02, -0.48] },   // 시계 방향으로 눕히고 들어 올려 탄창 구멍이 보이게
        { t: E1 + 0.3, gp: [-0.055, 0.055, 0], gr: [0.28, 0.02, -0.52] },
        { t: E2 - 0.15, gp: [-0.055, 0.06, 0], gr: [0.28, 0.03, -0.55] },
        { t: E2 + 0.2, gp: [-0.045, 0.05, 0], gr: [0.24, 0.02, -0.46] },
        { t: E3 + 0.05, gp: [-0.02, 0.02, 0], gr: [0.1, 0.01, -0.2] },
        { t: D, gp: [0, 0, 0], gr: [0, 0, 0] },
      ]);
      const J = [
        { t: E1 + 0.02, r: [-0.035, 0, 0.03], p: [0, -0.004, 0] },
        { t: E2 + 0.1, r: [-0.07, 0.01, -0.04], p: [0, 0.009, 0] },
        { t: E3, r: [0.01, 0.03, 0.06], p: [0.006, 0, 0] },
      ];
      return { D, E1, E2, E3, hand, gun, J };
    };
    const anim = {
      // t: 재장전 시작 후 경과(초), D: 재장전 시간. t < 0 이면 원래 자세. 총 전체 오프셋 { p, r } 를 돌려줌
      reload(t, D) {
        if (t < 0) {
          if (!idle) { lh.blend(lhRest, lhRest, 0); reset(mag); idle = true; }
          return null;
        }
        idle = false;
        if (cache.D !== D) cache = build(D);
        const c = cache;
        applyHand(lh, snaps, c.hand(t));
        if (t > c.E1 - 0.05 && t < c.E2 + 0.1) follow(mag, lh.hand, lhMag); else reset(mag);
        const gs = c.gun(t), j = jolts(t, c.J);
        return { p: add3(val(gs, 'gp'), j.p), r: add3(val(gs, 'gr'), j.r) };
      },
      // t: 손목 확인 시작 후 경과(초, 0 ~ 2.4). t < 0 이면 원래 자세
      wrist(t) {
        if (t < 0 || t > 2.4) {
          if (!wIdle) { lh.elbow.copy(E0); lh.blend(lhRest, lhRest, 0); lh.update(); wScrM.color.setHex(0x0b1a12); wIdle = true; }
          return null;
        }
        wIdle = false;
        const s = wristHand(t), eb = val(s, 'eb');
        lh.elbow.set(eb[0], eb[1], eb[2]);
        lh.freeElbow = true; applyHand(lh, snaps, s); lh.freeElbow = false;
        wScrM.color.setHex(t > 0.95 && t < 2.1 ? ((t * 6) % 1 < 0.85 ? 0x39ff8a : 0x1a8a4a) : 0x0b1a12);
        const gs = wristGun(t);
        return { p: val(gs, 'gp'), r: val(gs, 'gr') };
      },
    };
    if (xp) {          // 폭발 DMR: 굵은 3구 제퇴기 · 핸드가드 주황 띠 · 탄창 주황 줄 + 빨간 탄두
      const ora = L.flat(0xe0701a, 0.55, 0.1), red = L.flat(0xb02018, 0.5, 0.2);
      add(g, new THREE.CylinderGeometry(0.019, 0.019, 0.075, 16), M.black, 0, 0.04, -0.85, Math.PI / 2, 0, 0);
      for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) add(g, roundBox(0.004, 0.012, 0.012, 0.002), M.port, sx * 0.0185, 0.04, -0.83 - i * 0.022);
      for (const z of [-0.3, -0.5]) add(g, roundBox(0.069, 0.073, 0.012, 0.004), ora, 0, 0.04, z);
      add(mag, roundBox(0.0355, 0.014, 0.05, 0.002), ora, 0, -0.12, -0.085, -0.2);
      add(mag, new THREE.CylinderGeometry(0.0035, 0.006, 0.016, 10), red, 0, -0.056, -0.095, Math.PI / 2 - 0.05, 0, 0);
    }
    if (ir) {          // 개선형 소총: 길고 홈 파인 정밀 총열 + 2구 제퇴기 · 모래색 띠 · 오른쪽 장전 손잡이 · 1발 탄창 자리
      const tanM = L.flat(0xa8936a, 0.6, 0.1), barrel = gunWear(L.flat(0x2a2b2c, 0.35, 0.8), { amount: 0.5, bare: 0x8a8d90, key: 'irb' });
      add(g, new THREE.CylinderGeometry(0.0105, 0.0105, 0.2, 14), barrel, 0, 0.04, -0.95, Math.PI / 2, 0, 0);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(g, new THREE.BoxGeometry(0.003, 0.003, 0.18), M.port, Math.cos(a) * 0.0102, 0.04 + Math.sin(a) * 0.0102, -0.95); }
      add(g, roundBox(0.03, 0.026, 0.06, 0.004), M.black, 0, 0.04, -1.07);
      for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) add(g, roundBox(0.004, 0.016, 0.012, 0.002), M.port, sx * 0.0152, 0.04, -1.055 - i * 0.022);
      for (const z of [-0.32, -0.54]) add(g, roundBox(0.069, 0.073, 0.014, 0.004), tanM, 0, 0.04, z);
      add(g, new THREE.CylinderGeometry(0.005, 0.005, 0.05, 10), M.steel, 0.045, 0.06, -0.02, 0, 0, Math.PI / 2);   // 장전 손잡이
      add(g, new THREE.SphereGeometry(0.011, 12, 10), M.black, 0.072, 0.06, -0.02);
      add(mag, roundBox(0.0355, 0.012, 0.05, 0.002), tanM, 0, -0.12, -0.085, -0.2);
    }
    const bolt = new THREE.Group();
    if (ir) {          // 개선형 소총: 한 발 쏘면 노리쇠가 뒤로 열린 채 멈추고, 왼손으로 약실에 탄 한 발을 밀어 넣으면 닫힘
      g.add(bolt); mag.visible = false; let ic = { D: -1 }, still = false, kb = 0;
      lh.blend(lhRest, lhRest, 0); lh.fit('irifle.mag'); const lhLoad = lh.snap(); lh.blend(lhRest, lhRest, 0); const SN = { rest: lhRest, load: lhLoad };
      const plan = (D) => { const E = 0.7 * D; return { D, E,
        hand: track([{ t: 0, h: 'rest' }, { t: 0.28 * D, h: 'load', ho: [-0.13, -0.17, 0.06], e: 'out' }, { t: 0.5 * D, ho: [-0.022, 0.034, 0.03], e: 'out' }, { t: E - 0.02, ho: [0, 0, 0], e: 'in' }, { t: E + 0.05, ho: [-0.045, 0.03, 0.01], e: 'out' }, { t: D - 0.01, h: 'rest', ho: [0, 0, 0] }]),
        gun: track([{ t: 0 }, { t: 0.32 * D, gp: [-0.045, -0.012, 0.03], gr: [0.13, 0.05, -0.2] }, { t: E, gp: [-0.045, -0.018, 0.03], gr: [0.12, 0.05, -0.19] }, { t: D, gp: [0, 0, 0], gr: [0, 0, 0] }]),
        J: [{ t: E - 0.02, r: [-0.05, 0, 0.02], p: [0, -0.007, 0] }, { t: E + 0.035, r: [0.035, 0.012, 0.03], p: [0.003, 0.002, -0.006] }] }; };
      anim.reload = (t, D, empty) => {
        const open = t < 0 ? (empty ? 1 : 0) : t < ic.E + 0.015 || ic.D !== D ? 1 : 0;
        kb += (open - kb) * (open ? 0.75 : 0.6); if (Math.abs(open - kb) < 0.02) kb = open; bolt.position.z = kb * 0.082;
        if (t < 0) { if (!still) { lh.blend(lhRest, lhRest, 0); reset(mag); mag.visible = false; still = true; } return null; }
        still = false; if (ic.D !== D) ic = plan(D);
        applyHand(lh, SN, ic.hand(t));
        mag.visible = t > 0.2 * D && t < ic.E + 0.02; if (t < ic.E - 0.02) follow(mag, lh.hand, lhLoad); else reset(mag);
        const s = ic.gun(t), j = jolts(t, ic.J); return { p: add3(val(s, 'gp'), j.p), r: add3(val(s, 'gr'), j.r) };
      };
    }
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.04, ir ? -1.1 : dmr ? -0.87 : -0.72); g.add(muzzle);
    // 레티클 위치: sight(0,0.095,-0.03) + (0,0.033,-0.025)
    if (dmr) return { group: g, arms: { r: rh, l: lh }, anim, muzzle, mag, ...(ir ? { bolt } : {}), hip: [0.125, -0.15, -0.48], hipRot: [0.02, 0.12, -0.055], ads: [0, -0.132, -0.2] };
    return { group: g, arms: { r: rh, l: lh }, anim, muzzle, mag, sight, reticle: V(0, 0.128, -0.055), hip: [0.125, -0.148, -0.48], hipRot: [0.02, 0.13, -0.055], ads: [0, -0.128, -0.26] };
  }

  // ───────── 권총 ─────────
  // 슬라이드·프레임에 모서리 마모, 앞뒤 톱니, 3점 가늠자, 왼쪽 슬라이드 멈치·분해 레버·탄창 멈치, 손잡이 오돌토돌 패널,
  // 각인, 총구 크라운·가이드 로드, 따로 빠지는 탄창(바닥판·탄 보임)
  // kind: 'sup' 소음 권총 · 'blast' 전술 폭파 권총 (굵은 총구 보정기 · 주황 띠 · 3발 탄창) · 'inc' 소이 권총 (짧은 총열 · 빨간 띠)
  function pistol(kind = 'sup') {
    const g = new THREE.Group(); g.name = kind === 'wp' ? 'wppistol' : kind === 'blast' ? 'bpistol' : kind === 'inc' ? 'incpistol' : kind === 'mp' ? 'mpistol' : 'pistol';
    const MP = kind === 'blast', INC = kind === 'inc', MPI = kind === 'mp';
    const { black, steel, port } = M;
    const slideM = gunWear(M.nitride, { amount: 0.5, bare: 0x8a8d90, key: 'ps' });
    const poly = gunWear(M.poly, { amount: 0.5, bare: 0x5a5c5e, key: 'pp' });
    const stip = L.get('polymer', { repeat: [14, 14] });
    const white = L.flat(0xe8e6dc, 0.5, 0);
    const slide = new THREE.Group(); g.add(slide);
    side(slide, [[-0.098, 0.012], [0.082, 0.012], [0.086, 0.05], [-0.088, 0.05], [-0.098, 0.04]], 0.026, slideM, { bevel: 0.0035 });
    add(slide, roundBox(0.018, 0.006, 0.17, 0.002), slideM, 0, 0.051, -0.006);                 // 윗면 둥근 덮개
    for (let i = 0; i < 7; i++) add(slide, roundBox(0.0275, 0.03, 0.0026, 0.001), port, 0, 0.032, 0.052 + i * 0.0045);  // 뒤 톱니
    for (let i = 0; i < 5; i++) add(slide, roundBox(0.0275, 0.026, 0.0024, 0.001), port, 0, 0.03, -0.072 + i * 0.0045); // 앞 톱니
    add(slide, roundBox(0.004, 0.014, 0.034, 0.001), port, 0.0125, 0.036, -0.005);            // 배출구
    add(slide, roundBox(0.012, 0.014, 0.034, 0.002), steel, 0.004, 0.038, -0.005);            // 약실덮개
    add(slide, roundBox(0.003, 0.006, 0.03, 0.001), black, 0.0135, 0.04, 0.03);               // 추출기
    for (const x of [-0.006, 0.006]) {
      add(slide, roundBox(0.005, 0.008, 0.006, 0.001), black, x, 0.054, 0.07);                 // 가늠자
      add(slide, new THREE.CircleGeometry(0.0011, 8), white, x, 0.0545, 0.0665, Math.PI, 0, 0, false);
    }
    add(slide, roundBox(0.0035, 0.008, 0.005, 0.001), black, 0, 0.054, -0.085);              // 가늠쇠
    add(slide, new THREE.SphereGeometry(0.0012, 6, 6), L.flat(0xffffff, 0.3, 0, { emissive: 0x88ffaa, emissiveIntensity: 0.6 }), 0, 0.0585, -0.0875);
    add(slide, new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 14), steel, 0, 0.031, -0.0985, Math.PI / 2);   // 총구 크라운
    add(slide, new THREE.CylinderGeometry(0.0038, 0.0038, 0.0045, 12), port, 0, 0.031, -0.0995, Math.PI / 2);
    const mk = document.createElement('canvas'); mk.width = 512; mk.height = 64;
    { const x = mk.getContext('2d'); x.fillStyle = 'rgba(205,205,200,.8)'; x.font = '600 30px Arial, sans-serif'; x.fillText(MP ? 'CITY FRONT  CF-X BLAST' : INC ? 'CITY FRONT  CF-I INCEND' : 'CITY FRONT  CF17', 8, 30); x.font = '500 20px Arial, sans-serif'; x.fillText(MP ? '20mm HE' : INC ? '12ga INC' : '9×19mm', 330, 56); }
    const mkT = new THREE.CanvasTexture(mk); mkT.colorSpace = THREE.SRGBColorSpace; mkT.anisotropy = 4;
    const dec = add(slide, new THREE.PlaneGeometry(0.075, 0.0095), new THREE.MeshStandardMaterial({ map: mkT, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), -0.0131, 0.024, -0.03, 0, -Math.PI / 2, 0, false);
    dec.renderOrder = 2;
    // 프레임 + 손잡이
    side(g, [[-0.094, -0.008], [-0.094, 0.013], [0.08, 0.013], [0.086, -0.004], [0.07, -0.012], [0.098, -0.11], [0.084, -0.122], [0.044, -0.122], [0.034, -0.09], [0.03, -0.03], [0.02, -0.03], [-0.03, -0.03], [-0.04, -0.012]], 0.024, poly, { bevel: 0.004 });
    side(g, [[-0.03, -0.012], [0.02, -0.012], [0.02, -0.042], [-0.022, -0.042], [-0.034, -0.03]], 0.012, poly, { bevel: 0.002 });
    add(g, roundBox(0.005, 0.022, 0.006, 0.0015), black, 0, -0.022, -0.002, 0.25);            // 방아쇠
    add(g, roundBox(0.002, 0.012, 0.004, 0.0008), steel, 0, -0.02, -0.0045, 0.25);            // 방아쇠 안전장치
    for (let i = 0; i < 3; i++) add(g, roundBox(0.026, 0.004, 0.03, 0.0015), poly, 0, -0.008 - i * 0.008, -0.075); // 레일
    add(g, new THREE.CylinderGeometry(0.0032, 0.0032, 0.01, 10), steel, 0, 0.018, -0.096, Math.PI / 2);  // 가이드 로드
    // 오돌토돌 손잡이 패널 (양옆)
    for (const sx of [-1, 1]) add(g, roundBox(0.002, 0.07, 0.034, 0.0008), stip, sx * 0.0122, -0.072, 0.07, -0.27);
    // 왼쪽 조작부: 슬라이드 멈치, 분해 레버, 탄창 멈치
    add(g, roundBox(0.003, 0.005, 0.032, 0.0012), black, -0.0135, 0.008, -0.008);
    add(g, roundBox(0.004, 0.008, 0.008, 0.0015), black, -0.0138, 0.006, 0.005);
    add(g, roundBox(0.003, 0.004, 0.014, 0.001), black, -0.0128, 0.0, -0.035);
    add(g, roundBox(0.004, 0.009, 0.008, 0.002), black, -0.013, -0.02, 0.026);
    // 소음기: 나사산 총열 끝 + 원통(앞뒤 마개, 미끄럼 방지 띠, 총구 구멍)
    if (kind === 'sup') {
      const supM = L.flat(0x1b1c1e, 0.55, 0.55), capM = gunWear(L.flat(0x252629, 0.42, 0.7), { amount: 0.6, bare: 0x7e8184, key: 'sup' });
      add(g, new THREE.CylinderGeometry(0.0056, 0.0056, 0.016, 12), steel, 0, 0.031, -0.104, Math.PI / 2);
      add(g, new THREE.CylinderGeometry(0.0152, 0.0152, 0.15, 22), supM, 0, 0.031, -0.187, Math.PI / 2);
      add(g, new THREE.CylinderGeometry(0.0148, 0.0156, 0.012, 22), capM, 0, 0.031, -0.113, Math.PI / 2);
      add(g, new THREE.CylinderGeometry(0.0156, 0.0146, 0.01, 22), capM, 0, 0.031, -0.263, Math.PI / 2);
      for (let i = 0; i < 4; i++) add(g, new THREE.CylinderGeometry(0.0157, 0.0157, 0.0025, 22), capM, 0, 0.031, -0.125 - i * 0.005, Math.PI / 2);
      add(g, new THREE.CircleGeometry(0.0042, 12), port, 0, 0.031, -0.2682, Math.PI, 0, 0, false);
    }
    // 전술 폭파 권총: 굵은 총구 보정기 (옆 가스 구멍) + 슬라이드 주황 띠 (폭발탄 표시)
    if (MP) {
      const comp = gunWear(L.flat(0x2c2d30, 0.4, 0.75), { amount: 0.6, bare: 0x85888b, key: 'bpc' });
      add(g, roundBox(0.028, 0.034, 0.04, 0.005), comp, 0, 0.031, -0.116);
      for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) add(g, roundBox(0.004, 0.012, 0.006, 0.001), port, sx * 0.0142, 0.031, -0.104 - i * 0.01);
      add(g, new THREE.CircleGeometry(0.0072, 14), port, 0, 0.031, -0.1362, Math.PI, 0, 0, false);
      add(slide, roundBox(0.0272, 0.006, 0.02, 0.0012), L.flat(0xd8691e, 0.5, 0.1), 0, 0.044, 0.018);
    }
    // 기관권총: 보정기(위로 뚫린 구멍) + 청록 띠 + 연사 선택기 + 긴 탄창
    if (MPI) {
      const comp = gunWear(L.flat(0x2c2d30, 0.4, 0.75), { amount: 0.6, bare: 0x85888b, key: 'mpc' });
      add(g, roundBox(0.026, 0.03, 0.05, 0.005), comp, 0, 0.033, -0.12);
      for (let i = 0; i < 3; i++) add(g, roundBox(0.012, 0.004, 0.007, 0.001), port, 0, 0.0485, -0.105 - i * 0.012);
      add(g, new THREE.CircleGeometry(0.0055, 14), port, 0, 0.031, -0.1452, Math.PI, 0, 0, false);
      add(slide, roundBox(0.0272, 0.006, 0.02, 0.0012), L.flat(0x1f9a8a, 0.5, 0.1), 0, 0.044, 0.018);
      add(g, roundBox(0.006, 0.012, 0.016, 0.002), L.flat(0xd8b21c, 0.5, 0.2), -0.0145, 0.012, 0.03);   // 선택기
    }
    // 소이 권총: 빨간 띠 + 짧은 총구 덮개
    if (INC) {
      add(slide, roundBox(0.0272, 0.006, 0.02, 0.0012), L.flat(0xc0261a, 0.5, 0.1), 0, 0.044, 0.018);
      add(g, new THREE.CylinderGeometry(0.0078, 0.0078, 0.012, 14), L.flat(0x3a2a24, 0.45, 0.6), 0, 0.031, -0.104, Math.PI / 2);
    }
    // 탄창 (따로 빠짐): 몸통·바닥판·위로 보이는 탄
    const mag = new THREE.Group(); g.add(mag);
    const MA = -0.22;   // 손잡이 기울기
    const ML = MPI ? 0.17 : 0.112, MO = MPI ? 0.029 : 0;
    add(mag, roundBox(0.019, ML, 0.03, 0.003), L.flat(0x1c1d1f, 0.45, 0.7), 0, -0.066 - MO * Math.cos(MA), 0.057 + MO * Math.sin(MA) * -1, MA);
    add(mag, roundBox(0.024, 0.011, 0.046, 0.004), poly, 0, -0.126 - MO * 2 * Math.cos(MA), 0.067 - MO * 2 * Math.sin(MA), MA);
    add(mag, new THREE.CylinderGeometry(0.0045, 0.0045, 0.018, 10), M.brass, 0, -0.008, 0.044, Math.PI / 2 + MA);
    add(mag, new THREE.SphereGeometry(0.0045, 10, 8), L.flat(0xa87a46, 0.35, 0.9), 0, -0.008, 0.034);
    const rh = A.arm(1), lh = A.arm(-1);
    const GN = kind === 'inc' ? 'dualinc' : g.name;
    rh.elbow.set(0.18, -0.24, 0.42); lh.elbow.set(-0.16, -0.32, 0.36);
    rh.grasp(V(0, -0.072, 0.058), V(0, -0.96, 0.27), V(1, 0, 0.1), 0.019, { curl: [[20, 30, 12]], thumb: [12, 0, 25] }); rh.fit(GN + '.r');
    lh.grasp(V(0, -0.082, 0.056), V(0, 0.96, -0.27), V(-1, 0, 0.25), 0.039, { thumb: [20, 0, 15] }); lh.fit(GN + '.l');
    const lhRest = lh.snap();
    // 새 탄창을 쥔 왼손 (탄창이 0.07 빠진 상태 기준)
    const AXd = [0, -Math.cos(MA), -Math.sin(MA)], OUT = 0.07;
    const magOut = new THREE.Matrix4().makeTranslation(AXd[0] * OUT, AXd[1] * OUT, AXd[2] * OUT);
    lh.grasp(V(0, -0.168, 0.081), V(0, Math.cos(MA), Math.sin(MA)), V(-1, 0, 0.3), 0.014, { thumb: [28, 30, 20] }); lh.fit(GN + '.mag');
    const lhMag = lh.snap();
    // 슬라이드 뒤쪽을 위에서 덮어 잡는 왼손 (당겼다 놓기)
    lh.grasp(V(0, 0.033, 0.058), V(0, 0, -1), V(-0.4, 1, 0), 0.016, { thumb: [24, 24, 14] });
    const lhOver = lh.snap();
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const snaps = { rest: lhRest, mag: lhMag, over: lhOver };
    // 효과음: 멈치 딸깍 E1 = 0.2D, 탄창 떨어짐 E1+0.2, 삽입 딸깍 E2 = 0.69D, 슬라이드 닫힘 E3 = E2 + 0.28
    let cache = { D: -1 }, idle = false;
    const build = (D) => {
      const E1 = 0.2 * D, E2 = 0.69 * D, E3 = E2 + 0.28;
      const up = (d) => [-AXd[0] * d, -AXd[1] * d, -AXd[2] * d];
      const hand = track([
        { t: 0, h: 'rest' },
        { t: E1 - 0.06, h: 'rest', ho: [-0.025, -0.03, 0.03] },                 // 받치던 손을 뗌
        { t: E1 + 0.2, h: 'mag', ho: [-0.06, -0.34, 0.14], e: 'in' },           // 허리 탄입대로
        { t: E2 - 0.3, h: 'mag', ho: [-0.06, -0.34, 0.14] },
        { t: E2 - 0.1, h: 'mag', ho: up(0.0), e: 'out' },                       // 손잡이 밑에 맞춤
        { t: E2, ho: up(0.05), e: 'in' },                                       // 밀어 넣음 (딸깍)
        { t: E2 + 0.06, ho: up(OUT), e: 'in' },                                 // 손바닥으로 끝까지
        { t: E3 - 0.12, h: 'over', ho: [0, 0.012, -0.02] },                     // 슬라이드 위로
        { t: E3 - 0.02, ho: [0, 0.004, 0.036], e: 'out' },                      // 뒤로 당김
        { t: E3 + 0.05, ho: [-0.02, 0.03, 0.07], e: 'out' },                    // 놓음 (슬라이드 탁 닫힘)
        { t: D - 0.02, h: 'rest', ho: [0, 0, 0] },
      ]);
      const gun = track([
        { t: 0 },
        { t: E1 - 0.04, gp: [-0.035, 0.08, -0.05], gr: [0.1, 0.32, -0.3] },       // 손잡이가 보이게 세우고 왼쪽으로
        { t: E2 - 0.12, gp: [-0.04, 0.09, -0.055], gr: [0.12, 0.36, -0.36] },
        { t: E2 + 0.1, gp: [-0.035, 0.08, -0.05], gr: [0.08, 0.3, -0.28] },
        { t: E3 + 0.06, gp: [-0.015, 0.035, -0.02], gr: [0.04, 0.12, -0.1] },
        { t: D, gp: [0, 0, 0], gr: [0, 0, 0] },
      ]);
      const J = [
        { t: E1, r: [0.02, 0, 0.02] },
        { t: E2 + 0.06, r: [-0.06, 0.01, -0.02], p: [0, 0.008, 0] },
        { t: E3, r: [0.03, -0.02, 0.03], p: [0, 0, 0.006] },
      ];
      return { D, E1, E2, E3, hand, gun, J };
    };
    const _o = new THREE.Matrix4();
    const anim = {
      reload(t, D, empty) {
        if (t < 0) {
          if (!idle) { lh.blend(lhRest, lhRest, 0); reset(mag); mag.visible = true; idle = true; }
          return null;
        }
        idle = false;
        if (cache.D !== D) cache = build(D);
        const c = cache;
        applyHand(lh, snaps, c.hand(t));
        // 탄창: 멈치 누르면 살짝 빠졌다가 무게로 떨어짐 → 안 보이다가 왼손에 들려 다시 나타남
        const dt = t - c.E1;
        if (dt < 0) { reset(mag); mag.visible = true; }
        else if (t < c.E2 - 0.3) {
          const d = 0.012 + (dt > 0.12 ? 0.5 * 9.8 * (dt - 0.12) ** 2 : 0);
          _o.makeRotationX(Math.min(0.6, Math.max(0, dt - 0.12) * 2.5)).setPosition(AXd[0] * d, AXd[1] * d, AXd[2] * d);
          reset(mag, _o); mag.visible = d < 0.5;
        } else if (t < c.E2 + 0.06) { mag.visible = true; follow(mag, lh.hand, lhMag, magOut); }
        else { reset(mag); mag.visible = true; }
        // 슬라이드: 당겼다가 E3 에 탁 닫힘 (빈 총은 뒤로 물려 있다가)
        const back = empty ? 0.03 : 0;
        let sl = back;
        if (t > c.E3 - 0.11) sl = t < c.E3 - 0.015 ? back + (0.035 - back) * Math.min(1, (t - c.E3 + 0.11) / 0.08) : Math.max(0, 0.035 * (1 - (t - c.E3 + 0.015) / 0.02));
        const gs = c.gun(t), j = jolts(t, c.J);
        return { p: add3(val(gs, 'gp'), j.p), r: add3(val(gs, 'gr'), j.r), slide: sl };
      },
    };
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.031, MP ? -0.14 : MPI ? -0.148 : INC ? -0.112 : kind === 'wp' ? -0.155 : -0.27); g.add(muzzle);
    // 조준선: 가늠자 위 (0,0.058,0.07) → 가늠쇠 (0,0.058,-0.085)
    return { group: g, arms: { r: rh, l: lh }, anim, muzzle, slide, mag, hip: [0.085, -0.12, -0.42], hipRot: [0.03, 0.07, 0], ads: [0, -0.058, -0.34] };
  }

  // 쌍발 소이 권총: 양손에 한 자루씩 (왼쪽은 오른쪽 총·팔을 거울로 뒤집음) · 쏠 때마다 번갈아 (weapons.js 가 총구를 바꿔 끼움)
  //   재장전: 두 총을 함께 위로 젖혀 탄창을 털고 새로 끼움 (짧음)
  function dualPistols() {
    const g = new THREE.Group(); g.name = 'dualinc';
    const R = pistol('inc'), Lp = pistol('inc');
    R.arms.l.group.visible = false; Lp.arms.l.group.visible = false;   // 각 총은 오른팔 하나로만 쥠
    const rG = new THREE.Group(); rG.add(R.group); rG.position.set(0.078, 0, 0); rG.rotation.set(0.02, 0.06, -0.04);
    const lG = new THREE.Group(); lG.add(Lp.group); lG.position.set(-0.078, 0, 0); lG.rotation.set(0.02, -0.06, 0.04); lG.scale.x = -1;
    g.add(rG, lG);
    const anim = {
      reload(t, D, empty) {
        if (t < 0) { R.mag.visible = Lp.mag.visible = true; return null; }
        const k = Math.min(1, t / D), up = Math.sin(k * Math.PI);
        R.mag.visible = Lp.mag.visible = !(k > 0.16 && k < 0.58);
        return { p: [0, -0.03 * up, 0.05 * up], r: [0.6 * up, 0, 0], slide: k < 0.78 && empty ? 0.03 : 0 };
      },
    };
    return { group: g, arms: { r: R.arms.r, l: Lp.arms.r }, anim, muzzle: R.muzzle, slide: R.slide, mag: R.mag, pair: [R, Lp], alt: { muzzle: Lp.muzzle, slide: Lp.slide },
      hip: [0, -0.125, -0.44], hipRot: [0.03, 0, 0], ads: [0, -0.082, -0.37] };
  }

  // ───────── 투척물 ─────────
  // 세열 수류탄(M67 형): 매끈한 구형 몸통 + 노란 띠 + 신관(나사산) + 몸통을 따라 휜 안전손잡이 + 안전핀·고리 + 안전 클립
  // 섬광탄(M84 형): 구멍 뚫린 원통 + 위아래 마개 + 파란 띠 + 같은 신관·손잡이·고리
  // 동작: 누르면 왼손이 고리를 당겨 핀을 뽑고(효과음) → 오른팔을 뒤로 젖히고 왼팔은 앞으로 겨눔 → 놓으면 휘둘러 던지고
  //       손을 펴며 따라 내려감 → 다음 것을 아래에서 꺼내 쥠
  function throwable(kind) {
    const g = new THREE.Group(); g.name = kind;
    const rig = new THREE.Group(); g.add(rig);          // 오른손 + 쥔 물건 (통째로 젖히고 휘두름)
    const item = new THREE.Group(); rig.add(item);
    const fuzeM = L.flat(0x55595c, 0.4, 0.85), dark = L.flat(0x2a2c2e, 0.5, 0.6);
    const spoonM = gunWear(L.flat(0x6d6f68, 0.45, 0.7), { amount: 0.8, bare: 0xb0b2ae, key: kind + 's' });
    let top;
    const round = kind === 'grenade' || kind === 'frag', stick = kind === 'sticky' || kind === 'impact';
    if (kind === 'frag') {             // 세열: 홈 파인 격자 몸통(조각 나는 슬리브) + 갈색 띠
      const body = gunWear(L.flat(0x55583e, 0.7, 0.15), { amount: 0.7, bare: 0x77786e, key: 'fr' });
      add(item, new THREE.SphereGeometry(0.031, 24, 18), body).scale.set(1, 1.12, 1);
      const cell = roundBox(0.011, 0.009, 0.004, 0.0015);
      for (let r = 0; r < 5; r++) { const el = -0.9 + r * 0.45, n = Math.round(10 * Math.cos(el)) + 2; for (let k = 0; k < n; k++) { const az = k / n * Math.PI * 2 + r * 0.3, cx = Math.cos(el) * Math.cos(az) * 0.0325, cy = Math.sin(el) * 0.0355, cz = Math.cos(el) * Math.sin(az) * 0.0325; const o = add(item, cell, body, cx, cy, cz); o.lookAt(cx * 3 + item.position.x, cy * 3, cz * 3); } }
      add(item, new THREE.CylinderGeometry(0.0172, 0.0185, 0.004, 24), L.flat(0x8a5a2a, 0.6), 0, 0.033, 0);
      top = 0.036;
    } else if (kind === 'sticky') {    // 점착(막대형): 나무 손잡이 + 원통 탄두 + 끝에 반들한 끈끈이 덮개 · 빨간 표시등
      const wood = L.flat(0x6e4b2a, 0.7, 0.05), head = gunWear(L.flat(0x3c4430, 0.55, 0.35), { amount: 0.6, bare: 0x7c7e72, key: 'stk' });
      const goo = new THREE.MeshPhysicalMaterial({ color: 0x2f3a22, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
      add(item, new THREE.CylinderGeometry(0.0115, 0.0125, 0.13, 16), wood, 0, -0.01, 0);                 // 손잡이
      add(item, new THREE.CylinderGeometry(0.0135, 0.0135, 0.008, 16), L.flat(0x55595c, 0.4, 0.85), 0, -0.074, 0);   // 손잡이 끝 마개
      for (const y of [-0.05, -0.03, 0.03]) add(item, new THREE.TorusGeometry(0.0123, 0.0012, 4, 18).rotateX(Math.PI / 2), L.flat(0x2a2c2e, 0.6), 0, y, 0);
      add(item, new THREE.CylinderGeometry(0.029, 0.026, 0.07, 22), head, 0, 0.09, 0);                      // 탄두
      add(item, new THREE.CylinderGeometry(0.016, 0.029, 0.014, 22), head, 0, 0.049, 0);
      add(item, new THREE.CylinderGeometry(0.0295, 0.0295, 0.008, 22), L.flat(0xd8b21c, 0.6), 0, 0.07, 0);   // 노란 띠
      const pad = add(item, new THREE.SphereGeometry(0.031, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), goo, 0, 0.124, 0); pad.scale.set(1, 0.55, 1);   // 끈끈이 덮개
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; add(item, new THREE.SphereGeometry(0.0055, 8, 6), goo, Math.cos(a) * 0.028, 0.118 - (i % 2) * 0.008, Math.sin(a) * 0.028); }   // 흘러내린 방울
      add(item, new THREE.SphereGeometry(0.005, 10, 8), L.flat(0x400000, 0.3, 0, { emissive: 0xff2010, emissiveIntensity: 2 }), 0.02, 0.1, 0.02);
      top = 0.046;
    } else if (kind === 'impact') {    // 충격: 원통 몸통 + 둥근 황동 접촉 신관 + 빨간 띠 + 꼬리 리본
      const body = gunWear(L.flat(0x4f5536, 0.6, 0.2), { amount: 0.7, bare: 0x7c7e72, key: 'imp' }), brass = L.flat(0xb08a3a, 0.35, 0.85);
      add(item, new THREE.CylinderGeometry(0.028, 0.028, 0.075, 24), body);
      add(item, new THREE.SphereGeometry(0.028, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass, 0, 0.037, 0).scale.y = 0.8;
      add(item, new THREE.CylinderGeometry(0.0285, 0.0285, 0.01, 24), L.flat(0xb02a1a, 0.6), 0, 0.022, 0);
      add(item, new THREE.CylinderGeometry(0.022, 0.028, 0.016, 24), body, 0, -0.045, 0);
      add(item, new THREE.CylinderGeometry(0.006, 0.006, 0.01, 10), brass, 0, 0.06, 0);   // 신관 끝 단추
      add(item, new THREE.BoxGeometry(0.012, 0.07, 0.0015), L.flat(0xd8c9a0, 0.9, 0, { side: THREE.DoubleSide }), 0.004, -0.088, 0, 0, 0, 0.15);   // 리본
      top = 0.05;
    } else if (kind === 'grenade') {
      const olive = gunWear(L.get('painted', { base: '#4b5133', repeat: [3, 3] }), { amount: 0.7, bare: 0x77786e, key: 'gr' });
      const body = add(item, new THREE.SphereGeometry(0.032, 28, 20), olive); body.scale.set(1, 1.06, 1);
      add(item, new THREE.TorusGeometry(0.0315, 0.0012, 6, 40).rotateX(Math.PI / 2), L.flat(0x3a3e28, 0.6), 0, -0.004, 0);   // 이음매
      add(item, new THREE.CylinderGeometry(0.0172, 0.0185, 0.004, 24), L.flat(0xc9a227, 0.6), 0, 0.03, 0);             // 노란 띠
      top = 0.034;
    } else {
      const bodyM = gunWear(L.flat(0x5e6367, 0.42, 0.6), { amount: 0.7, bare: 0x9a9d9f, key: 'fb' });
      add(item, new THREE.CylinderGeometry(0.022, 0.022, 0.1, 24), bodyM);
      for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + i * 0.5; add(item, new THREE.CircleGeometry(0.0045, 10), M.port, Math.cos(a) * 0.0222, -0.03 + i * 0.028, Math.sin(a) * 0.0222, 0, -a + Math.PI / 2, 0, false); }
      for (const y of [-0.051, 0.051]) add(item, new THREE.CylinderGeometry(0.0235, 0.0235, 0.006, 24), dark, 0, y, 0);
      add(item, new THREE.CylinderGeometry(0.0226, 0.0226, 0.008, 24), L.flat(0x2d6db5, 0.5, 0.2), 0, 0.04, 0);
      top = kind === 'napgren' ? 0.05 : kind === 'wpgren' ? 0.036 : 0.054;
    }
    // 신관: 몸통 + 나사산 + 공이 덮개 (막대형은 탄두 아래 안전핀만)
    if (!stick) {
    add(item, new THREE.CylinderGeometry(0.0115, 0.0135, 0.012, 18), fuzeM, 0, top + 0.004, 0);
    for (let i = 0; i < 3; i++) add(item, new THREE.TorusGeometry(0.0127, 0.0008, 4, 20).rotateX(Math.PI / 2), dark, 0, top + 0.001 + i * 0.003, 0);
    add(item, roundBox(0.022, 0.012, 0.016, 0.003), fuzeM, 0, top + 0.014, 0);
    add(item, new THREE.CylinderGeometry(0.004, 0.004, 0.026, 10), fuzeM, 0, top + 0.014, 0, 0, 0, Math.PI / 2);    // 공이 축
    // 안전손잡이(스푼): 신관 위에서 +x(손바닥 쪽) 몸통을 따라 휘어 내려감
    {
      const R0 = round ? 0.0335 : 0.0235, pts = [], inner = [];
      pts.push([0.002, top + 0.02], [0.012, top + 0.02]);
      if (round) for (let i = 0; i <= 10; i++) { const a = 1.25 - i * 0.16; pts.push([Math.cos(a) * (R0 + 0.0035), Math.sin(a) * (R0 + 0.0035)]); inner.unshift([Math.cos(a) * R0, Math.sin(a) * R0]); }
      else { pts.push([R0 + 0.003, top - 0.004], [R0 + 0.003, -0.035]); inner.unshift([R0, top - 0.004], [R0, -0.035]); }
      pts.push(...inner, [0.012, top + 0.017], [0.002, top + 0.017]);
      const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 1 });
      sg.translate(0, 0, -0.007);
      add(item, sg, spoonM);
    }
    }
    // 안전핀 + 고리 (뽑히면 왼손으로 옮겨감), 안전 클립
    const pinGrp = new THREE.Group(); item.add(pinGrp);
    add(pinGrp, new THREE.CylinderGeometry(0.0011, 0.0011, 0.032, 6), M.steel, -0.004, top + 0.014, 0.006, 0, 0, Math.PI / 2);
    const ringG = new THREE.TorusGeometry(0.011, 0.0017, 6, 22);
    add(pinGrp, ringG, M.steel, -0.026, top + 0.008, 0.008, 0, Math.PI / 2, 0.5);
    add(item, new THREE.TorusGeometry(0.008, 0.001, 4, 14, Math.PI * 1.3), M.steel, 0.008, top + 0.012, 0.009, 0, 0, 2.2);
    const RING = V(-0.026, top + 0.008, 0.008);

    const rh = A.arm(1); rh.elbow.set(0.2, -0.24, 0.42);
    rh.grasp(V(0, -0.004, 0), V(0, -1, 0.15), V(1, 0, -0.25), round ? 0.03 : kind === 'impact' ? 0.027 : stick ? 0.014 : 0.022, { thumb: [10, 0, 30] }); rh.fit(kind + '.r');
    rh.update(); rig.add(rh.group);
    const grip = rh.pose;
    // 왼손: 화면 밖 / 고리에 검지 걸기 / 앞으로 뻗어 겨눔
    const lh = A.arm(-1); lh.elbow.set(-0.3, -0.34, 0.16); g.add(lh.group);
    const hook = { curl: [[62, 78, 40], [80, 96, 60], [84, 98, 60], [86, 96, 58]], spread: 1, thumb: [14, 40, 30] };
    const PRESENT = { p: [-0.05, 0.035, -0.01], r: [0.25, 0.1, 0.25] };
    const presentM = new THREE.Matrix4().compose(V(...PRESENT.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...PRESENT.r)), V(1, 1, 1));
    const ringAt = RING.clone().applyMatrix4(presentM);
    const sPull = placeHand(lh, ringAt.clone().add(V(-0.012, -0.01, 0.03)), V(-0.3, 0.9, 0.4), V(0.5, -0.1, -1), hook);
    const sAim = placeHand(lh, V(-0.2, 0.02, -0.42), V(-0.2, 1, 0.1), V(0.1, 0.05, -1), HAND_POSES.relaxed);
    const sLow = { ...sPull, p: sPull.p.clone().add(V(-0.12, -0.36, 0.14)) };
    const snaps = { low: sLow, pull: sPull, aim: sAim };
    lh.blend(sLow, sLow, 0); lh.group.visible = false;
    // 왼손에 따라가는 고리 (핀이 뽑힌 뒤)
    const handRing = new THREE.Group(); g.add(handRing); handRing.visible = false;
    { add(handRing, ringG, M.steel, RING.x, RING.y, RING.z, 0, Math.PI / 2, 0.5); add(handRing, new THREE.CylinderGeometry(0.0011, 0.0011, 0.014, 6), M.steel, RING.x + 0.008, top + 0.014, 0.006, 0, 0, Math.PI / 2); }
    const ringBase = presentM.clone();

    // 쿠킹(누르고 있는 동안) 시간표 (초)
    const cookTrack = track([
      { t: 0, h: 'low', gp: [0, 0, 0], gr: [0, 0, 0] },
      { t: 0.1, h: 'pull', gp: PRESENT.p, gr: PRESENT.r },
      { t: 0.15, h: 'pull' },
      { t: 0.3, h: 'pull', ho: [-0.11, -0.01, 0.05], e: 'out' },                      // 핀 뽑음
      { t: 0.55, h: 'aim', ho: [0, 0, 0], gp: [0.015, 0.075, 0.06], gr: [0.75, -0.2, -0.35] },  // 오른팔 뒤로, 왼팔 앞으로
    ]);
    let tt = null, startHand = null;
    const throwKeys = [
      { t: 0.07, h: 'aim', ho: [0.02, -0.04, 0.02], gp: [-0.05, 0.04, -0.18], gr: [-0.45, 0.2, 0.25], e: 'in' },   // 휘두름 (손을 놓음)
      { t: 0.22, h: 'low', ho: [0, 0, 0], gp: [-0.1, -0.3, -0.1], gr: [-1.2, 0.25, 0.45], e: 'out' },           // 따라 내려감
      { t: 0.4, gp: [0.0, -0.32, 0.05], gr: [0.3, 0, 0] },                                                          // 다음 것 꺼냄
      { t: 0.68, gp: [0, 0, 0], gr: [0, 0, 0] },
    ];
    const anim = {
      // cook: 누른 시간(초, 안 누르면 -1), since: 놓은 뒤 시간(초, 아니면 -1), has: 남은 개수 있음
      throw(cook, since, has) {
        if (since >= 0) {
          if (!tt) { // 놓는 순간의 자세에서 시작
            startHand = lh.snap();
            tt = track([{ t: 0, h: 'start', gp: [rig.position.x, rig.position.y, rig.position.z], gr: [rig.rotation.x, rig.rotation.y, rig.rotation.z] }, ...throwKeys]);
          }
          const s = tt(since);
          const gp = val(s, 'gp'), gr = val(s, 'gr');
          rig.position.set(...gp); rig.rotation.set(...gr);
          applyHand(lh, { ...snaps, start: startHand }, s);
          lh.group.visible = since < 0.3;
          handRing.visible = false; pinGrp.visible = since > 0.4;
          item.visible = since > 0.4 && has;
          rh.setPose(since < 0.04 ? grip : since < 0.4 ? lerpPose(grip, HAND_POSES.open, Math.min(1, (since - 0.04) / 0.05)) : lerpPose(HAND_POSES.open, grip, Math.min(1, (since - 0.4) / 0.12)));
          rh.update();
          return null;
        }
        tt = null;
        if (cook < 0) {
          rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0);
          lh.group.visible = false; handRing.visible = false; pinGrp.visible = true; item.visible = true;
          if (rh.pose !== grip) { rh.setPose(grip); rh.update(); }
          return null;
        }
        const s = cookTrack(cook);
        const breathe = cook > 0.55 ? Math.sin(cook * 3) * 0.004 : 0;
        rig.position.set(...add3(val(s, 'gp'), [0, breathe, 0])); rig.rotation.set(...val(s, 'gr'));
        applyHand(lh, snaps, s); lh.group.visible = true;
        const pulled = cook > 0.17;
        pinGrp.visible = !pulled; handRing.visible = pulled && cook < 0.42;
        if (pulled) follow(handRing, lh.hand, sPull, ringBase);
        item.visible = true;
        return null;
      },
    };
    return { group: g, arms: { r: rh, l: lh }, anim, item, pin: pinGrp, hip: [0.12, -0.1, -0.35], hipRot: [0.1, 0.15, 0.1], ads: [0.1, -0.09, -0.35] };
  }

  // 긴 근접 무기: 마체테 = 오른쪽 위에서 왼쪽 아래로 베고, 다음엔 되돌려 벰 · 메이스 = 머리 위로 치켜들었다 내려찍음
  //   날이 가리킬 방향만 정하면 손목 비틀림은 팔꿈치 쪽으로 가장 편하게 놓임. 맞는 순간은 config 의 hitAt 과 같은 시각
  function swinger(kind, g, item, rh, A_, h0, i0) {
    const mace = kind === 'mace', d0 = A_.clone().negate(), E = rh.elbow.clone(), ID = new THREE.Quaternion();
    const qd = (x, y, z) => {
      const d = V(x, y, z).normalize(), q0 = new THREE.Quaternion().setFromUnitVectors(d0, d), flat = (v) => v.addScaledVector(d, -v.dot(d)).normalize();
      const w = flat(V(0, 0, 1).applyQuaternion(h0.q).applyQuaternion(q0)), e = flat(E.clone().sub(h0.p.clone().applyQuaternion(q0)));
      return new THREE.Quaternion().setFromAxisAngle(d, Math.atan2(new THREE.Vector3().crossVectors(w, e).dot(d), w.dot(e))).multiply(q0);
    };
    const Z = [0, 0, 0];   // [시각, 날 방향, 위치, 회전, 보간]
    // 폭파 말뚝: 뒤로 당겼다가 앞으로 내질러 꽂음 → [0] 버티다가 기폭 반동으로 튕김 · [1] 헛찌름 (weapons.js 가 n 을 고름)
    const STK = [[0, null, Z, Z], [0.13, [-0.06, 0.2, -0.98], [0.035, -0.015, 0.13], [0.03, -0.05, 0]], [0.24, [-0.3, 0.17, -0.94], [-0.13, 0.05, -0.2], [-0.02, 0.05, 0], 'in']];
    const SETS = kind === 'bstake' ? [[...STK, [0.6, [-0.31, 0.16, -0.94], [-0.135, 0.052, -0.215], [-0.03, 0.05, 0]], [0.67, [-0.12, 0.62, -0.77], [-0.06, 0.11, 0.06], [0.16, -0.04, 0.04], 'out'], [0.85, [-0.14, 0.5, -0.86], [-0.04, 0.05, 0.05], [0.08, -0.02, 0.02]], [1.35, null, Z, Z]], [...STK, [0.36, [-0.3, 0.15, -0.94], [-0.12, 0.04, -0.19], [-0.02, 0.05, 0]], [0.85, null, Z, Z]]]
      : mace ? [[[0, null, Z, Z], [0.2, [0.12, 0.92, 0.3], [-0.02, 0.15, 0.03], [0.08, -0.05, 0]], [0.28, [0.14, 0.9, 0.42], [-0.02, 0.17, 0.05], [0.1, -0.05, 0]], [0.36, [-0.22, 0.3, -0.93], [-0.13, 0.07, -0.18], [-0.06, 0.05, 0.02], 'in'], [0.43, [-0.26, -0.42, -0.87], [-0.14, -0.05, -0.17], [-0.16, 0.06, 0.03], 'out'], [0.6, [-0.26, -0.36, -0.9], [-0.13, -0.05, -0.14], [-0.12, 0.05, 0.02]], [1.0, null, Z, Z]]]
      : [[[0, null, Z, Z], [0.12, [0.42, 0.88, 0.2], [0.04, 0.12, 0.03], [0.04, -0.08, -0.04]], [0.2, [-0.32, 0.5, -0.8], [-0.12, 0.06, -0.16], [-0.02, 0.06, 0.04], 'in'], [0.27, [-0.94, -0.12, -0.32], [-0.3, -0.04, -0.13], [-0.05, 0.12, 0.08], 'out'], [0.38, [-0.95, -0.16, -0.26], [-0.3, -0.06, -0.09], [-0.05, 0.12, 0.07]], [0.7, null, Z, Z]],
        [[0, null, Z, Z], [0.12, [-0.92, 0.38, -0.05], [-0.28, 0.09, -0.02], [0.02, 0.1, 0.08]], [0.2, [-0.12, 0.36, -0.92], [-0.14, 0.05, -0.18], [-0.02, 0.02, 0], 'in'], [0.27, [0.78, 0.12, -0.6], [0.03, -0.02, -0.14], [-0.04, -0.1, -0.05], 'out'], [0.38, [0.82, 0.14, -0.52], [0.04, -0.03, -0.1], [-0.04, -0.1, -0.05]], [0.7, null, Z, Z]]];
    const T = SETS.map(S => S.map(([t, d, p, r, e]) => ({ t, q: d ? qd(...d) : ID, p, r, e: EASE[e || 'smooth'] }))), q = new THREE.Quaternion();
    const wrist = () => { item.quaternion.copy(i0).premultiply(q); rh.hand.quaternion.copy(h0.q).premultiply(q); rh.hand.position.copy(h0.p).applyQuaternion(q); rh.update(); };
    let moved = false;
    const anim = { n: 0, stab(t) {   // n: 다음에 쓸 휘두르기
      if (t < 0) { if (moved) { q.identity(); wrist(); moved = false; if (kind !== 'bstake') anim.n = (anim.n + 1) % T.length; } return null; }
      const K = T[anim.n]; let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++;
      const a = K[i], b = K[i + 1], e = b.e(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))); moved = true;
      q.slerpQuaternions(a.q, b.q, e); wrist(); const p = mix3(a.p, b.p, e);
      if (kind === 'bstake' && !anim.n && t > 0.24 && t < 0.6) { p[0] += Math.sin(t * 95) * 0.0022; p[1] += Math.sin(t * 71) * 0.0022; }   // 꽂은 채 힘주어 버팀
      return { p, r: mix3(a.r, b.r, e) };
    } };
    const hip = kind === 'bstake' ? [0.215, -0.19, -0.45] : [0.19, -0.2, -0.46];
    return { group: g, arms: { r: rh }, anim, item, head: item.userData.head, hip, hipRot: [0.04, 0.04, 0], ads: hip };
  }

  // ───────── 근접 무기: 전투 대거 · 마체테 · 메이스 · 폭파 말뚝 ─────────
  // 양날 단검: 날(가운데 능선·날 경사), 십자 손잡이 가드, 홈 파인 고무 손잡이, 폼멜. 오른손 정방향 파지, 날은 앞-위
  function knife(kind = 'knife') {
    const g = new THREE.Group(); g.name = kind;
    const item = new THREE.Group(); g.add(item);
    const bladeM = gunWear(L.flat(0x3b3e41, 0.3, 0.85), { amount: 1, bare: 0xbfc2c4, key: 'kb' });
    const ridgeM = L.flat(0x8d9194, 0.22, 0.95);
    const gripM = L.get('polymer', { base: '#222222', repeat: [5, 5] }), steelD = L.flat(0x2c2d30, 0.38, 0.8);
    const stake = kind === 'bstake'; if (stake) {   // 원통 손잡이 · 작약통 · 깔때기 (실사 모델을 받기 전 모습). head = 기폭 뒤 달아오르는 입술 + 라이너
      add(item, new THREE.CylinderGeometry(0.0246, 0.0246, 0.18, 20), gripM, 0, 0, 0); add(item, new THREE.CylinderGeometry(0.0385, 0.0385, 0.12, 22), steelD, 0, 0.16, 0); add(item, new THREE.CylinderGeometry(0.083, 0.0385, 0.115, 26, 1, true), steelD, 0, 0.278, 0);
      const h = item.userData.head = new THREE.Group(); item.add(h); add(h, new THREE.TorusGeometry(0.083, 0.004, 6, 26).rotateX(Math.PI / 2), steelD.clone(), 0, 0.34, 0);
    } else if (kind === 'machete') { add(item, roundBox(0.003, 0.44, 0.055, 0.001), bladeM, 0, 0.28, 0); add(item, roundBox(0.02, 0.13, 0.03, 0.006), gripM, 0, 0, 0); } else if (kind === 'mace') { add(item, new THREE.CylinderGeometry(0.0135, 0.0135, 0.44, 14), gripM, 0, 0.13, 0); for (let i = 0; i < 3; i++) add(item, roundBox(0.11, 0.11, 0.008, 0.003), steelD, 0, 0.41, 0, 0, i / 3 * Math.PI, 0); } else {
    // 날: 폭 방향 = 로컬 z, 두께 = x, 길이 = +y
    const pts = [[-0.0155, 0], [0.0155, 0], [0.0148, 0.06], [0.012, 0.105], [0.0065, 0.142], [0, 0.162], [-0.0065, 0.142], [-0.012, 0.105], [-0.0148, 0.06]];
    const bg = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.0016, bevelEnabled: true, bevelSize: 0.0034, bevelThickness: 0.0013, bevelSegments: 1, curveSegments: 1 });
    bg.translate(0, 0, -0.0008); bg.rotateY(Math.PI / 2);
    add(item, bg, bladeM, 0, 0.058, 0);
    add(item, roundBox(0.0042, 0.13, 0.0016, 0.0006), ridgeM, 0, 0.058 + 0.068, 0);              // 가운데 능선
    add(item, roundBox(0.011, 0.007, 0.058, 0.003), steelD, 0, 0.054, 0);                         // 가드
    const hg = new THREE.CylinderGeometry(0.0128, 0.0138, 0.1, 18); hg.scale(0.78, 1, 1);
    add(item, hg, gripM, 0, 0.0, 0);
    for (let i = 0; i < 4; i++) { const tg = new THREE.TorusGeometry(0.0133, 0.0016, 6, 20).rotateX(Math.PI / 2); tg.scale(0.78, 1, 1); add(item, tg, gripM, 0, -0.036 + i * 0.022, 0); }
    add(item, roundBox(0.017, 0.014, 0.03, 0.005), steelD, 0, -0.058, 0);                         // 폼멜
    }
    // 날은 왼쪽 위 · 앞으로, 손등은 오른쪽 위로. 날등이 손목 쪽, 날이 너클 쪽
    const A_ = (stake ? V(0.2, -0.36, 0.91) : V(0.75, -0.64, 0.12)).normalize(), UP = stake ? V(0.8, 0.6, 0.1) : V(0.5, 0.7, 0.5);   // 말뚝: 깔때기가 앞 · 조금 위
    { const y = A_.clone().negate(), x = UP.clone().addScaledVector(y, -UP.dot(y)).normalize(); item.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))); }
    const rh = A.arm(1); if (stake) rh.elbow.set(0.24, -0.36, 0.26); else rh.elbow.set(0.2, -0.22, 0.42);
    rh.grasp(V(0, 0, 0), A_, UP, stake ? 0.0246 : 0.0135, { thumb: stake ? [30, 18, 14] : [35, 20, 30] }); rh.fit(kind + '.r');
    rh.update(); g.add(rh.group);
    // 찌르기: 손목 · 칼(w: 0 쉼 → 1 날이 앞을 향함)은 돌고 팔꿈치는 그 자리 → 팔이 뻗으며 찌름
    const h0 = rh.snap(), i0 = item.quaternion.clone(), qS = new THREE.Quaternion().setFromUnitVectors(A_.clone().negate(), V(-0.4, 0.42, -0.81).normalize()), q = new THREE.Quaternion(), ID = new THREE.Quaternion();
    const wrist = (w) => {
      q.slerpQuaternions(ID, qS, w); item.quaternion.copy(i0).premultiply(q);
      rh.hand.quaternion.copy(h0.q).premultiply(q); rh.hand.position.copy(h0.p).applyQuaternion(q); rh.update();
    };
    const stabTrack = track([
      { t: 0, gp: [0, 0, 0], gr: [0, 0, 0], w: [0, 0, 0] },
      { t: 0.08, gp: [0.03, -0.01, 0.05], gr: [0.04, -0.04, 0], w: [0.5, 0, 0] },              // 뒤로 당기며 날을 앞으로
      { t: 0.15, gp: [-0.065, 0.0, -0.2], gr: [0, 0.06, 0], w: [1, 0, 0], e: 'out' },           // 찌름
      { t: 0.26, gp: [-0.06, -0.002, -0.18], gr: [0, 0.05, 0], w: [1, 0, 0] },
      { t: 0.55, gp: [0, 0, 0], gr: [0, 0, 0], w: [0, 0, 0] },
    ], { w: [0, 0, 0] });
    let moved = false;
    if (kind !== 'knife') return swinger(kind, g, item, rh, A_, h0, i0);
    const anim = { stab(t) {
      if (t < 0) { if (moved) { wrist(0); moved = false; } return null; }
      const s = stabTrack(t); wrist(val(s, 'w')[0]); moved = true; return { p: val(s, 'gp'), r: val(s, 'gr') };
    } };
    return { group: g, arms: { r: rh }, anim, item, hip: [0.16, -0.135, -0.42], hipRot: [0.04, 0.04, 0], ads: [0.16, -0.135, -0.42] };
  }

  // ───────── 맨손 제압 ─────────
  // 뒤에서 왼손으로 입을 막고 오른팔로 목·어깨를 감아 끌어내림. anim.takedown(t) (0 ~ 1.3초)
  function hands() {
    const g = new THREE.Group(); g.name = 'hands';
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.26, -0.36, 0.1); lh.elbow.set(-0.3, -0.3, 0.08);
    const lGrab = placeHand(lh, V(-0.03, 0.025, -0.46), V(-0.15, 0.25, -1), V(1, 0.15, -0.1), HAND_POSES.grab);
    const rGrab = placeHand(rh, V(0.07, -0.075, -0.42), V(0.2, 0.15, -1), V(-1, 0.25, 0.05), HAND_POSES.fist);
    const low = (s, o) => ({ ...s, p: s.p.clone().add(V(...o)) });
    const L_ = { low: low(lGrab, [-0.12, -0.32, 0.18]), grab: lGrab }, R_ = { low: low(rGrab, [0.14, -0.34, 0.16]), grab: rGrab };
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const keys = (sgn) => track([
      { t: 0, h: 'low' },
      { t: 0.2, h: 'grab', e: 'out' },
      { t: 0.95, h: 'grab', ho: [0.01 * sgn, -0.03, 0.02] },        // 끌어내림
      { t: 1.3, h: 'low', ho: [0, -0.05, 0.03], e: 'in' },
    ]);
    const tl = keys(-1), tr = keys(1);
    const anim = {
      takedown(t) {
        applyHand(lh, L_, tl(t)); applyHand(rh, R_, tr(t));
        const k = t > 0.2 && t < 0.95 ? 1 : 0, sh = Math.sin(t * 38) * 0.005 * k;
        return { p: [sh, Math.sin(t * 27) * 0.004 * k - (t > 0.6 ? Math.min(1, (t - 0.6) / 0.35) * 0.02 : 0), 0], r: [(t > 0.6 ? -Math.min(1, (t - 0.6) / 0.35) * 0.06 : 0), sh * 2, 0] };
      },
    };
    lh.blend(L_.low, L_.low, 0); rh.blend(R_.low, R_.low, 0);
    return { group: g, arms: { r: rh, l: lh }, anim, hip: [0, 0, 0], hipRot: [0, 0, 0], ads: [0, 0, 0] };
  }

  const out = { rifle: rifle(), pistol: pistol(), grenade: throwable('grenade'), flash: throwable('flash'), knife: knife(), hands: hands() };
  if (hd) Object.assign(out, { dmr: rifle(true), xdmr: rifle(true, true), bpistol: pistol('blast'), dualinc: dualPistols(), irifle: rifle(true, false, true), mpistol: pistol('mp'), frag: throwable('frag'), sticky: throwable('sticky'), impact: throwable('impact'), brifle: rifle(false, false, false, 'brifle'), smg: rifle(false, false, false, 'smg'), ashot: rifle(false, false, false, 'ashot'), machete: knife('machete'), mace: knife('mace'), bstake: knife('bstake'), wppistol: pistol('wp'), napgren: throwable('napgren'), wpgren: throwable('wpgren') }, buildGuns({ M, A, L, gunWear }), buildHeavy({ M, A, L, gunWear }));   // 1인칭 전용 추가 무기 (적 병사 총에는 필요 없음)
  if (gear) Object.assign(out, buildGear({ M, A, L }));   // 급습: 배터링 램 · 진압 방패
  // 움직이지 않는 부품끼리 재질별로 합침 (소총 부품 150여 개 → 10여 개, 아이패드 성능)
  for (const v of Object.values(out)) for (const grp of [v.group, v.mag, v.sight, v.slide, v.item, v.pump, v.bolt, ...Object.values(v.arms).map(a => a.hand)]) if (grp) mergeChildren(grp);
  for (const v of Object.values(out)) v.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  Object.defineProperty(out, 'arms', { value: A }); // 팔 모델 생성기 (열거되지 않음)
  return out;
}

// 개선판 소총 부품 (보이는 쪽 = 왼쪽 -x): 전술 라이트(11시) + 압력 스위치·케이블, 핸드스톱, QD 슬링 소켓,
// 핸드가드 고정 나사, 왼쪽 조정간, 장전손잡이 걸쇠, 접힌 예비 가늠자, 총열 단차·가스블록, 탄창 바닥 미끄럼 홈
function rifleDetail(g, M, L) {
  const { black, steel, port, nitride } = M;
  const rubber = L.flat(0x121212, 0.9, 0);
  const lensM = L.flat(0xdfe8ea, 0.05, 0.3, { emissive: 0x2a2c26 });
  const cyl = (r, len, mat, x, y, z, rx = Math.PI / 2, rz = 0, seg = 16) => add(g, new THREE.CylinderGeometry(r, r, len, seg), mat, x, y, z, rx, 0, rz);
  // 전술 라이트: 마운트 + 몸통 + 헤드(베젤·렌즈) + 꼬리캡(고무 홈)
  add(g, roundBox(0.012, 0.014, 0.03, 0.003), black, -0.03, 0.078, -0.455);
  cyl(0.0125, 0.085, black, -0.042, 0.088, -0.455);
  cyl(0.0155, 0.026, black, -0.042, 0.088, -0.509);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(g, roundBox(0.003, 0.004, 0.02, 0.001), port, -0.042 + Math.cos(a) * 0.0156, 0.088 + Math.sin(a) * 0.0156, -0.508, 0, 0, a); }
  add(g, new THREE.CircleGeometry(0.0125, 20), lensM, -0.042, 0.088, -0.5225, Math.PI, 0, 0, false);
  cyl(0.0128, 0.016, rubber, -0.042, 0.088, -0.405);
  for (let i = 0; i < 4; i++) cyl(0.0131, 0.0018, port, -0.042, 0.088, -0.41 + i * 0.004, Math.PI / 2, 0, 16);
  // 압력 스위치 케이블 → 핸드가드 왼쪽 패드
  const cable = new THREE.CatmullRomCurve3([[-0.042, 0.088, -0.397], [-0.045, 0.08, -0.385], [-0.04, 0.064, -0.36], [-0.036, 0.06, -0.3], [-0.0345, 0.062, -0.27]].map(p => new THREE.Vector3(...p)));
  add(g, new THREE.TubeGeometry(cable, 20, 0.0022, 6, false), rubber, 0, 0, 0, 0, 0, 0, false);
  add(g, roundBox(0.006, 0.016, 0.05, 0.003), rubber, -0.0345, 0.062, -0.245);
  // 핸드스톱 (앞 아래)
  side(g, [[-0.5, 0.0], [-0.47, 0.0], [-0.475, -0.014], [-0.49, -0.02], [-0.5, -0.016]], 0.026, black, { bevel: 0.002 });
  // QD 슬링 소켓 (핸드가드 왼쪽, 개머리판 왼쪽)
  for (const [y, z] of [[0.04, -0.175], [0.02, 0.3]]) { cyl(0.009, 0.006, black, z > 0 ? -0.0235 : -0.034, y, z, 0, Math.PI / 2, 18); cyl(0.0045, 0.0062, port, z > 0 ? -0.024 : -0.0345, y, z, 0, Math.PI / 2, 12); }
  // 핸드가드 나사 (왼쪽 4개)
  for (const z of [-0.158, -0.172]) for (const y of [0.025, 0.055]) cyl(0.0032, 0.003, steel, -0.0325, y, z, 0, Math.PI / 2, 8);
  // 왼쪽 조정간 레버, 장전손잡이 걸쇠
  cyl(0.0075, 0.004, black, -0.0305, -0.012, 0.03, 0, Math.PI / 2, 14);
  add(g, roundBox(0.004, 0.006, 0.026, 0.002), black, -0.033, -0.012, 0.022, -0.5);
  add(g, roundBox(0.012, 0.008, 0.02, 0.003), black, -0.036, 0.074, 0.15);
  // 접힌 예비 가늠자 (뒤 레일 끝)
  add(g, roundBox(0.03, 0.012, 0.032, 0.003), black, 0, 0.1, 0.12);
  add(g, roundBox(0.024, 0.006, 0.026, 0.002), black, 0, 0.108, 0.118, 0.12);
  // 총열 단차, 가스블록(핸드가드 안쪽 끝), 소염기 와셔
  cyl(0.0125, 0.02, nitride, 0, 0.04, -0.53);
  cyl(0.0118, 0.004, steel, 0, 0.04, -0.657, Math.PI / 2, 0, 12);
  // 핸드가드 끝 테두리 (자른 면 모서리)
  add(g, roundBox(0.066, 0.07, 0.006, 0.003), black, 0, 0.04, -0.521);
}

// 그룹의 '직속' 메시 중 투명하지 않은 것들을 재질별로 하나씩 합침 (하위 그룹·손은 그대로)
function mergeChildren(group) {
  const buckets = new Map();
  for (const o of [...group.children]) {
    if (!o.isMesh || o.isSkinnedMesh || o.children.length || o.material.transparent || Array.isArray(o.material)) continue;
    o.updateMatrix();
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrix);
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(g);
    group.remove(o);
  }
  for (const [mat, list] of buckets) {
    const m = new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], mat);
    m.castShadow = true; m.receiveShadow = true; group.add(m);
  }
}
