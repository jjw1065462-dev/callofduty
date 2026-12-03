// A. 1인칭 뷰모델: 장갑 낀 손 + 홀로그래픽 사이트 소총
// 좌표: 총구가 -z, 위가 +y. 단위 m. 원점 = 리시버 중앙.
import * as THREE from 'three';
import { roundBox, extrude, lathe, add } from './geo.js';

function reticleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.strokeStyle = 'rgba(255,40,30,1)'; x.fillStyle = 'rgba(255,40,30,1)'; x.lineWidth = 4;
  x.shadowColor = 'rgba(255,60,40,1)'; x.shadowBlur = 8;
  x.beginPath(); x.arc(64, 64, 40, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(64, 64, 5, 0, Math.PI * 2); x.fill();
  for (const [a, b, c2, d] of [[64, 20, 64, 30], [64, 98, 64, 108], [20, 64, 30, 64], [98, 64, 108, 64]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeViewmodel(L) {
  const metal = L.get('gunMetal', { repeat: [6, 6] });
  const poly = L.get('polymer', { repeat: [5, 5] });
  const tanPoly = L.get('polymer', { tint: 0xb7a07a, repeat: [5, 5] });
  const black = L.flat(0x1c1d1f, 0.4, 0.7), steel = L.flat(0x55595d, 0.3, 0.9);
  const gloveM = L.get('glove', { repeat: [8, 8] }), knuckle = L.flat(0x1e1e1c, 0.75, 0.05);
  const sleeveM = L.get('camo', { repeat: [3, 3] });

  const rifle = new THREE.Group(); rifle.name = 'rifle';
  // 하부 리시버: 옆모습 실루엣 (z 앞이 -), 단면을 x 두께로 돌출하기 위해 (z,y) 점을 쓰고 y축으로 회전
  const side = (pts, width, mat, bevel = 0.003) => add(rifle, extrude(pts.map(([z, y]) => [z, y]), width, { bevel, uv: 0.05 }), mat, 0, 0, 0, 0, -Math.PI / 2);
  side([[-0.14, -0.035], [0.11, -0.035], [0.13, -0.02], [0.13, 0.03], [-0.14, 0.03]], 0.056, metal);                 // 하부 리시버
  side([[-0.12, -0.035], [-0.04, -0.035], [-0.035, -0.06], [-0.125, -0.06]], 0.05, metal);                               // 탄창 삽입구
  side([[0.0, -0.035], [0.075, -0.035], [0.075, -0.07], [0.065, -0.075], [0.005, -0.075], [0.0, -0.065], [0.008, -0.065], [0.008, -0.045], [0.06, -0.045], [0.06, -0.065]], 0.012, black, 0.001); // 방아쇠울
  side([[0.055, -0.035], [0.09, -0.035], [0.135, -0.14], [0.12, -0.152], [0.085, -0.15], [0.045, -0.06]], 0.034, poly, 0.006); // 손잡이
  side([[-0.15, 0.03], [0.14, 0.03], [0.14, 0.075], [-0.15, 0.075]], 0.054, metal);                                         // 상부 리시버
  // 피카티니 레일 (이빨)
  add(rifle, roundBox(0.03, 0.012, 0.3, 0.002), black, 0, 0.081, -0.005);
  const tooth = roundBox(0.034, 0.008, 0.006, 0.001);
  for (let i = 0; i < 28; i++) add(rifle, tooth, black, 0, 0.091, -0.15 + i * 0.0105);
  // 장전손잡이, 노리쇠 덮개, 전진기
  add(rifle, roundBox(0.06, 0.012, 0.03, 0.003), black, 0, 0.07, 0.145);
  add(rifle, roundBox(0.004, 0.026, 0.07, 0.001), black, 0.029, 0.045, -0.02);
  add(rifle, new THREE.CylinderGeometry(0.009, 0.009, 0.02, 10), steel, 0.03, 0.055, 0.07, 0, 0, Math.PI / 2);
  add(rifle, new THREE.CylinderGeometry(0.007, 0.007, 0.006, 10), black, 0.03, 0.0, 0.03, 0, 0, Math.PI / 2); // 조정간
  // 핸드가드 (M-LOK 홈)
  add(rifle, roundBox(0.062, 0.07, 0.36, 0.012), metal, 0, 0.04, -0.33);
  add(rifle, roundBox(0.03, 0.01, 0.36, 0.002), black, 0, 0.08, -0.33);
  for (let i = 0; i < 34; i++) add(rifle, tooth, black, 0, 0.088, -0.5 + i * 0.0105);
  const slot = roundBox(0.004, 0.012, 0.035, 0.002);
  for (const sx of [-0.031, 0.031]) for (let i = 0; i < 6; i++) for (const y of [0.025, 0.05]) add(rifle, slot, L.flat(0x0e0e0f, 0.9), sx, y, -0.2 - i * 0.05);
  for (let i = 0; i < 5; i++) add(rifle, slot, L.flat(0x0e0e0f, 0.9), 0, 0.005, -0.21 - i * 0.055, 0, 0, Math.PI / 2);
  // 총열, 가스블록, 소염기
  add(rifle, new THREE.CylinderGeometry(0.011, 0.011, 0.16, 16), steel, 0, 0.04, -0.58, Math.PI / 2);
  add(rifle, lathe([[0.017, 0], [0.017, 0.055], [0.014, 0.06], [0.009, 0.06], [0.009, 0]], 16), black, 0, 0.04, -0.655, -Math.PI / 2);
  for (let i = 0; i < 3; i++) add(rifle, roundBox(0.036, 0.006, 0.008, 0.001), L.flat(0x050505, 0.9), 0, 0.054, -0.67 - i * 0.012);
  // 곡선 탄창
  const magPts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; magPts.push([-0.122 + t * 0.03 - t * t * 0.03, -0.06 - t * 0.2]); }
  for (let i = 8; i >= 0; i--) { const t = i / 8; magPts.push([-0.04 + t * 0.045 - t * t * 0.0, -0.06 - t * 0.19]); }
  const mag = add(rifle, extrude(magPts.map(([z, y]) => [z, y]), 0.03, { bevel: 0.004, uv: 0.05 }), tanPoly, 0, 0, 0, 0, -Math.PI / 2);
  for (let i = 0; i < 4; i++) add(rifle, roundBox(0.032, 0.004, 0.06, 0.001), tanPoly, 0, -0.1 - i * 0.035, -0.07 + i * 0.006);
  // 개머리판 (조절식) + 버퍼튜브
  add(rifle, new THREE.CylinderGeometry(0.016, 0.016, 0.16, 16), black, 0, 0.035, 0.2, Math.PI / 2);
  side([[0.18, 0.06], [0.36, 0.065], [0.365, -0.08], [0.345, -0.085], [0.3, -0.02], [0.24, -0.005], [0.2, 0.0], [0.18, 0.01]], 0.046, poly, 0.008);
  add(rifle, roundBox(0.05, 0.15, 0.025, 0.008), L.flat(0x111111, 0.95), 0, -0.005, 0.37); // 개머리 패드
  // 홀로그래픽 사이트 (사각 후드)
  const sight = new THREE.Group(); sight.position.set(0, 0.096, -0.04); rifle.add(sight);
  add(sight, roundBox(0.044, 0.016, 0.1, 0.004), black, 0, 0.008, 0);                // 베이스
  add(sight, roundBox(0.05, 0.022, 0.06, 0.006), black, 0, 0.026, 0.02);             // 배터리부
  for (const x of [-0.024, 0.024]) add(sight, roundBox(0.006, 0.05, 0.075, 0.002), black, x, 0.055, -0.005);
  add(sight, roundBox(0.056, 0.006, 0.075, 0.002), black, 0, 0.082, -0.005);         // 후드 윗판
  add(sight, roundBox(0.012, 0.012, 0.02, 0.003), black, 0.026, 0.03, 0.03);          // 버튼
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9fc8d8, roughness: 0.05, metalness: 0, transmission: 0.0, transparent: true, opacity: 0.18, depthWrite: false });
  add(sight, new THREE.PlaneGeometry(0.042, 0.045), glassMat, 0, 0.058, -0.04, 0, 0, 0, false);
  const ret = add(sight, new THREE.PlaneGeometry(0.014, 0.014), new THREE.MeshBasicMaterial({ map: reticleTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 0.058, -0.039, 0, 0, 0, false);
  ret.renderOrder = 2;
  // 앞 접이식 가늠쇠
  add(rifle, roundBox(0.02, 0.02, 0.025, 0.003), black, 0, 0.1, -0.49);

  // ───── 손 ─────
  const finger = (len, r) => { const g = new THREE.CapsuleGeometry(r, len, 4, 8); g.rotateX(Math.PI / 2); return g; };
  const hand = (side) => {
    const h = new THREE.Group();
    add(h, roundBox(0.085, 0.03, 0.09, 0.012), gloveM, 0, 0, 0);              // 손바닥
    add(h, roundBox(0.07, 0.008, 0.035, 0.004), knuckle, 0, 0.018, -0.03);      // 너클 패드
    for (let i = 0; i < 4; i++) {                                                // 손가락 (말아 쥔 자세)
      const f = new THREE.Group(); f.position.set(-0.03 + i * 0.02, -0.004, -0.05); h.add(f);
      add(f, finger(0.03, 0.009), gloveM, 0, 0, -0.012, 0.3);
      add(f, finger(0.022, 0.0085), gloveM, 0, -0.022, -0.03, 1.4);
    }
    const th = new THREE.Group(); th.position.set(side * 0.042, -0.01, -0.005); h.add(th);
    add(th, finger(0.03, 0.01), gloveM, side * 0.01, -0.01, -0.02, 0.6, side * 0.5, 0);
    add(h, roundBox(0.075, 0.04, 0.05, 0.015), gloveM, 0, -0.002, 0.06);        // 손목
    return h;
  };
  const sleeve = (a, b, r) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const g = new THREE.Group();
    const m = add(g, new THREE.CylinderGeometry(r * 0.85, r, len, 16), sleeveM);
    const cuff = add(g, new THREE.TorusGeometry(r * 0.86, r * 0.12, 6, 16), L.flat(0x4a4733, 0.95), 0, -len / 2, 0, Math.PI / 2);
    for (let i = 0; i < 3; i++) add(g, new THREE.TorusGeometry(r * (0.93 + i * 0.03), r * 0.05, 4, 16), sleeveM, 0, -len / 2 + 0.06 + i * 0.07, 0, Math.PI / 2 + 0.1);
    g.position.copy(A).add(B).multiplyScalar(0.5);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), A.clone().sub(B).normalize());
    void m; void cuff; return g;
  };
  const right = hand(-1); right.position.set(0.004, -0.085, 0.09); right.rotation.set(0.9, 0, -0.15); rifle.add(right);
  const left = hand(1); left.position.set(-0.018, 0.0, -0.36); left.rotation.set(0.1, 0.1, 1.25); rifle.add(left);
  rifle.add(sleeve([0.012, -0.1, 0.13], [0.16, -0.25, 0.45], 0.045));
  rifle.add(sleeve([-0.05, -0.02, -0.33], [-0.21, -0.2, 0.02], 0.043));

  rifle.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return {
    rifle,
    // 게임 적용용 자세 값 (카메라 기준 위치)
    pose: { hip: [0.19, -0.2, -0.36], ads: [0, -0.154, -0.2], reticle: new THREE.Vector3(0, 0.154, -0.079), muzzle: new THREE.Vector3(0, 0.04, -0.7) },
    parts: { mag, sight },
  };
}
