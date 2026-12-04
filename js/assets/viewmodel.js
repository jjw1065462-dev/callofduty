// A. 1인칭 뷰모델: 장갑 낀 손(손가락 3마디 관절) + 소총 / 권총 / 수류탄 / 섬광탄
// 좌표: 총구가 -z, 위가 +y. 단위 m.
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { roundBox, extrude, lathe, add } from './geo.js';
import { makeArms, HAND_POSES, lerpPose } from './arms.js';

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

export function makeViewmodel(L, { hd = false } = {}) {
  const M = {
    anod: L.get('gunMetal', { repeat: [6, 6] }),                 // 아노다이징 알루미늄
    poly: L.get('polymer', { repeat: [6, 6] }),
    tan: L.get('polymer', { base: '#5f4c3c', repeat: [6, 6] }),
    fde: L.get('polymer', { base: '#56463a', repeat: [5, 5] }),                    // 플랫 다크 어스 (세라코트)
    nitride: L.flat(0x2a2b2d, 0.42, 0.65),
    black: L.flat(0x18191b, 0.42, 0.6), steel: L.flat(0x4c5054, 0.28, 0.9), port: L.flat(0x070708, 0.9),
    brass: L.flat(0xb88a3e, 0.3, 0.9),
  };
  const tube = hd ? M.nitride : M.black; // 버퍼튜브처럼 둥근 부품은 마모 셰이더 제외 (둥근 면이 전부 모서리로 잡힘)
  if (hd) {
    M.anod = gunWear(M.anod, { amount: 0.9, bare: 0xa3a4a2, key: 'a' });
    M.fde = gunWear(M.fde, { amount: 0.85, bare: 0x85837c, key: 'f' });
    M.tan = gunWear(M.tan, { amount: 0.6, bare: 0x6a5b4c, key: 't' });
    M.black = gunWear(M.black, { amount: 0.8, bare: 0x8c8d8c, key: 'b' });
  }

  const A = makeArms(L);

  // ───────── 소총 ─────────
  function rifle() {
    const g = new THREE.Group(); g.name = 'rifle';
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
    prism(g, octagon(0.064, 0.068, 0.016), -0.15, -0.52, fde, 0.004).position.y = 0.04;
    add(g, roundBox(0.03, 0.012, 0.36, 0.002), black, 0, 0.08, -0.335);
    for (let i = 0; i < 33; i++) add(g, tooth, black, 0, 0.0895, -0.5 + i * 0.0105);
    const slot = roundBox(0.004, 0.011, 0.032, 0.002);
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
      add(g, slot, port, sx * 0.0315, 0.04, -0.2 - i * 0.05);
      add(g, slot, port, sx * 0.025, 0.012, -0.2 - i * 0.05, 0, 0, sx * 45 * DEG);
    }
    add(g, roundBox(0.04, 0.008, 0.36, 0.003), fde, 0, 0.006, -0.335);
    // 총열 + 가스블록 + 소염기(새장형)
    add(g, new THREE.CylinderGeometry(0.0105, 0.0105, 0.18, 18), steel, 0, 0.04, -0.6, Math.PI / 2);
    add(g, lathe([[0.0165, 0], [0.0165, 0.052], [0.014, 0.058], [0.008, 0.058], [0.008, 0]], 20), black, 0, 0.04, -0.66, -Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI - Math.PI / 2 + 0.3; add(g, roundBox(0.007, 0.005, 0.032, 0.0015), port, Math.sin(a) * 0.016, 0.04 + Math.cos(a) * 0.016, -0.69, 0, 0, -a); }
    // 탄창 (곡선, 리브)
    const magPts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; magPts.push([-0.123 + t * 0.042 - t * t * 0.02, -0.06 - t * 0.19]); }
    for (let i = 10; i >= 0; i--) { const t = i / 10; magPts.push([-0.04 + t * 0.06 - t * t * 0.012, -0.06 - t * 0.18]); }
    const mag = new THREE.Group(); g.add(mag);
    side(mag, magPts, 0.03, tan, { bevel: 0.004 });
    for (let i = 0; i < 5; i++) { const t = 0.25 + i * 0.13; add(mag, roundBox(0.032, 0.004, 0.07, 0.0015), tan, 0, -0.06 - t * 0.185, -0.08 + t * 0.045, -0.2 * t); }
    add(mag, roundBox(0.036, 0.012, 0.078, 0.005), M.poly, 0, -0.247, -0.035, -0.18);       // 바닥판
    // 개머리판 + 버퍼튜브
    add(g, new THREE.CylinderGeometry(0.0155, 0.0155, 0.17, 18), tube, 0, 0.034, 0.21, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.019, 0.019, 0.01, 8), black, 0, 0.034, 0.135, Math.PI / 2);
    side(g, [[0.2, 0.058], [0.36, 0.066], [0.368, -0.088], [0.352, -0.094], [0.315, -0.03], [0.26, -0.012], [0.22, -0.006], [0.2, 0.004]], 0.044, fde, { bevel: 0.008 });
    add(g, roundBox(0.048, 0.16, 0.022, 0.008), L.flat(0x111111, 0.95), 0, -0.012, 0.372, -0.04);
    add(g, new THREE.TorusGeometry(0.008, 0.002, 6, 12), steel, 0.025, 0.02, 0.29, 0, Math.PI / 2);
    // 홀로그래픽 사이트 (창 중심 = 총 기준 y 0.128)
    const sight = new THREE.Group(); sight.position.set(0, 0.095, -0.03); g.add(sight);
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
    add(g, roundBox(0.02, 0.022, 0.024, 0.003), black, 0, 0.102, -0.49);                     // 접이식 가늠쇠
    if (hd) rifleDetail(g, M, L);

    // 손: 오른손은 손잡이, 왼손은 총열덮개 아래
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.2, -0.3, 0.34); lh.elbow.set(-0.3, -0.32, -0.12);   // 팔꿈치: 손목이 이쪽을 향하도록 쥐는 각도를 자동 계산
    rh.grasp(V(0, -0.088, 0.1), V(0, -0.87, 0.5), V(1, 0, 0.1), 0.018, { curl: [[22, 34, 14]], thumb: [18, 48, 22] });
    // 왼손: 총열덮개를 아래-오른쪽에서 받치고, 엄지는 왼쪽 면을 따라 앞-위로 뻗음
    // 받침 파지: 손을 덮개에 30° 비스듬히 감아 손바닥이 플레이어 쪽을 보게 + 손바닥을 젖혀 열고, 엄지는 덮개 왼쪽 면을 따라 앞으로
    lh.grasp(V(0, 0.04, -0.37), V(-0.354, 0.354, -0.866), V(0.612, -0.612, -0.5), 0.034, { thumb: [80, 30, 35], spread: 2 }, { roll: 6, twist: 8, cradle: 20 });
    // 재장전용 왼손 자세: 탄창 옆면을 감싸 쥠
    const lhRest = lh.snap();
    lh.grasp(V(0, -0.17, -0.06), V(0, 0.985, -0.17), V(-1, 0, 0), 0.03, { thumb: [20, 30, 20], spread: 1 });
    const lhMag = lh.snap();
    lh.blend(lhRest, lhRest, 0);
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    let lastR = -1;
    const anim = {
      // p: 재장전 진행(0~1), magDy: 탄창이 내려간 거리 → 왼손이 탄창으로 갔다가 탄창과 함께 내려갔다 돌아옴
      reload(p, magDy) {
        const h = smooth(0, 0.22, p) * (1 - smooth(0.8, 1, p)), key = h * 1000 + magDy;
        if (key === lastR) return; lastR = key;
        lh.blend(lhRest, lhMag, h, magDy * Math.min(1, h * 1.5));
      },
    };
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.04, -0.72); g.add(muzzle);
    // 레티클 위치: sight(0,0.095,-0.03) + (0,0.033,-0.025)
    return { group: g, arms: { r: rh, l: lh }, anim, muzzle, mag, sight, reticle: V(0, 0.128, -0.055), hip: [0.125, -0.148, -0.48], hipRot: [0.02, 0.13, -0.055], ads: [0, -0.128, -0.26] };
  }

  // ───────── 권총 ─────────
  function pistol() {
    const g = new THREE.Group(); g.name = 'pistol';
    const { poly, black, steel, port } = M;
    const slide = new THREE.Group(); g.add(slide);
    side(slide, [[-0.098, 0.012], [0.082, 0.012], [0.086, 0.05], [-0.088, 0.05], [-0.098, 0.04]], 0.026, M.nitride, { bevel: 0.0035 });
    for (let i = 0; i < 7; i++) add(slide, roundBox(0.028, 0.03, 0.003, 0.001), port, 0, 0.032, 0.052 + i * 0.0045);  // 뒤 톱니
    add(slide, roundBox(0.004, 0.014, 0.034, 0.001), port, 0.0125, 0.036, -0.005);            // 배출구
    add(slide, roundBox(0.012, 0.014, 0.034, 0.002), steel, 0.004, 0.038, -0.005);            // 약실덮개
    for (const x of [-0.006, 0.006]) add(slide, roundBox(0.005, 0.008, 0.006, 0.001), black, x, 0.054, 0.07);   // 가늠자
    add(slide, roundBox(0.0035, 0.008, 0.005, 0.001), black, 0, 0.054, -0.085);              // 가늠쇠
    add(slide, new THREE.SphereGeometry(0.0012, 6, 6), L.flat(0xffffff, 0.3, 0, { emissive: 0x88ffaa, emissiveIntensity: 0.6 }), 0, 0.0585, -0.0875);
    add(g, new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12), port, 0, 0.031, -0.1, Math.PI / 2);   // 총구
    // 프레임 + 손잡이
    side(g, [[-0.094, -0.008], [-0.094, 0.013], [0.08, 0.013], [0.086, -0.004], [0.07, -0.012], [0.098, -0.11], [0.084, -0.122], [0.044, -0.122], [0.034, -0.09], [0.03, -0.03], [0.02, -0.03], [-0.03, -0.03], [-0.04, -0.012]], 0.024, poly, { bevel: 0.004 });
    side(g, [[-0.03, -0.012], [0.02, -0.012], [0.02, -0.042], [-0.022, -0.042], [-0.034, -0.03]], 0.012, poly, { bevel: 0.002 });
    add(g, roundBox(0.005, 0.022, 0.006, 0.0015), black, 0, -0.022, -0.002, 0.25);            // 방아쇠
    add(g, roundBox(0.03, 0.01, 0.048, 0.004), poly, 0.0, -0.125, 0.066, -0.25);                 // 탄창 바닥
    for (let i = 0; i < 3; i++) add(g, roundBox(0.026, 0.004, 0.03, 0.0015), poly, 0, -0.008 - i * 0.008, -0.075); // 레일
    const rh = A.arm(1), lh = A.arm(-1);
    rh.elbow.set(0.14, -0.3, 0.38); lh.elbow.set(-0.16, -0.32, 0.36);
    rh.grasp(V(0, -0.072, 0.058), V(0, -0.96, 0.27), V(1, 0, 0.1), 0.019, { curl: [[20, 30, 12]], thumb: [22, 40, 16] });
    lh.grasp(V(0, -0.082, 0.056), V(0, 0.96, -0.27), V(-1, 0, 0.25), 0.039, { thumb: [30, 20, 10] });
    for (const a of [rh, lh]) { a.update(); g.add(a.group); }
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.031, -0.105); g.add(muzzle);
    // 조준선: 가늠자 위 (0,0.058,0.07) → 가늠쇠 (0,0.058,-0.085)
    return { group: g, arms: { r: rh, l: lh }, muzzle, slide, hip: [0.085, -0.12, -0.42], hipRot: [0.03, 0.07, 0], ads: [0, -0.058, -0.34] };
  }

  // ───────── 투척물 ─────────
  function throwable(kind) {
    const g = new THREE.Group(); g.name = kind;
    const item = new THREE.Group(); g.add(item);
    if (kind === 'grenade') {
      const body = add(item, new THREE.SphereGeometry(0.033, 20, 14), L.get('painted', { base: '#4b5133', repeat: [3, 3] })); body.scale.y = 1.12;
      add(item, new THREE.CylinderGeometry(0.012, 0.014, 0.018, 14), M.steel, 0, 0.042, 0);
      add(item, extrude([[0, 0], [0.008, 0], [0.008, -0.06], [0.004, -0.068], [0, -0.06]], 0.016, { bevel: 0.001 }), M.steel, 0, 0.05, 0.01, 0, Math.PI / 2, 0.12);
      add(item, new THREE.TorusGeometry(0.011, 0.0018, 6, 18), M.steel, -0.016, 0.05, -0.004, 0, Math.PI / 2);
    } else {
      add(item, new THREE.CylinderGeometry(0.022, 0.022, 0.11, 20), L.flat(0x5e6367, 0.45, 0.6));
      for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; add(item, new THREE.CircleGeometry(0.004, 8), M.port, Math.cos(a) * 0.0222, -0.03 + i * 0.03, Math.sin(a) * 0.0222, 0, -a + Math.PI / 2, 0, false); }
      add(item, new THREE.CylinderGeometry(0.0225, 0.0225, 0.012, 20), L.flat(0x2d6db5, 0.5, 0.2), 0, 0.045, 0);
      add(item, extrude([[0, 0], [0.008, 0], [0.008, -0.06], [0, -0.065]], 0.014, { bevel: 0.001 }), M.steel, 0, 0.06, 0.006, 0, Math.PI / 2, 0.08);
      add(item, new THREE.TorusGeometry(0.011, 0.0018, 6, 18), M.steel, -0.016, 0.058, -0.004, 0, Math.PI / 2);
    }
    const rh = A.arm(1); rh.elbow.set(0.14, -0.32, 0.3);
    rh.grasp(V(0, -0.004, 0), V(0, -1, 0.15), V(1, 0, 0.35), 0.03, { thumb: [26, 36, 24] });
    rh.update(); g.add(rh.group);
    const grip = rh.pose; let lastT = -1;
    const anim = {
      // k: 던진 직후 1 → 0. 던지는 순간 손이 펴지고 들고 있던 것이 사라졌다가, 다음 것을 다시 쥠
      throw(k) {
        if (k === lastT) return; lastT = k;
        item.visible = k <= 0;
        rh.setPose(k > 0 ? lerpPose(grip, HAND_POSES.open, Math.min(1, k * 1.6)) : grip);
      },
    };
    return { group: g, arms: { r: rh }, anim, item, hip: [0.12, -0.115, -0.34], hipRot: [0.1, 0.15, 0.1], ads: [0.1, -0.1, -0.34] };
  }

  const out = { rifle: rifle(), pistol: pistol(), grenade: throwable('grenade'), flash: throwable('flash') };
  // 움직이지 않는 부품끼리 재질별로 합침 (소총 부품 150여 개 → 10여 개, 아이패드 성능)
  for (const v of Object.values(out)) for (const grp of [v.group, v.mag, v.sight, v.slide, v.item, ...Object.values(v.arms).map(a => a.hand)]) if (grp) mergeChildren(grp);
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
