// 1인칭 손 + 무기 모델 (기본 도형으로 조립. 나중에 glTF 모델로 교체 가능)
import * as THREE from 'three';

export function buildViewmodels(M) {
  const mat = (c, r = 0.5, m = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const black = mat(0x34373b, 0.42, 0.55), dark = mat(0x45494d, 0.5, 0.45), poly = mat(0x3a3c3e, 0.75, 0.05);
  const tan = mat(0x6b5f48, 0.8, 0.1), glove = mat(0x3a3934, 0.85, 0), sleeve = M.camo.mat;
  const B = (g, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); g.add(mesh); return mesh;
  };
  const C = (g, r, len, m, x, y, z, rx = Math.PI / 2, seg = 12) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
    mesh.position.set(x, y, z); mesh.rotation.x = rx; g.add(mesh); return mesh;
  };
  // 두 점 사이 팔(소매)
  const arm = (g, a, b, r) => {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
    const len = A.distanceTo(Bv);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, len, 10), sleeve);
    mesh.position.copy(A).add(Bv).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize());
    g.add(mesh); return mesh;
  };
  const flashSprite = () => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.translate(32, 32);
    for (let i = 0; i < 6; i++) {
      x.rotate(Math.PI / 3);
      const g = x.createLinearGradient(0, 0, 30, 0); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(255,140,30,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, -4); x.lineTo(30, 0); x.lineTo(0, 4); x.fill();
    }
    const rg = x.createRadialGradient(0, 0, 0, 0, 0, 16); rg.addColorStop(0, 'rgba(255,255,230,1)'); rg.addColorStop(1, 'rgba(255,170,60,0)');
    x.fillStyle = rg; x.fillRect(-16, -16, 32, 32);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.visible = false; return s;
  };

  // ───── 돌격소총 (도트사이트) ─────
  const rifle = new THREE.Group();
  B(rifle, 0.058, 0.085, 0.4, black, 0, 0, 0);                 // 리시버
  B(rifle, 0.042, 0.018, 0.36, dark, 0, 0.052, -0.02);         // 상부 레일
  for (let i = 0; i < 9; i++) B(rifle, 0.046, 0.006, 0.012, black, 0, 0.063, -0.17 + i * 0.03);
  B(rifle, 0.07, 0.072, 0.3, dark, 0, 0.004, -0.34);           // 핸드가드
  for (let i = 0; i < 5; i++) B(rifle, 0.074, 0.014, 0.03, black, 0, -0.01, -0.24 - i * 0.05);
  C(rifle, 0.012, 0.2, black, 0, 0.01, -0.58);                 // 총열
  C(rifle, 0.019, 0.07, black, 0, 0.01, -0.69, Math.PI / 2, 8); // 소염기
  const mag = B(rifle, 0.04, 0.17, 0.075, poly, 0, -0.12, -0.08, 0.2); // 탄창
  B(rifle, 0.04, 0.11, 0.05, poly, 0, -0.085, 0.12, -0.32);     // 손잡이
  B(rifle, 0.05, 0.075, 0.2, poly, 0, -0.012, 0.3);             // 개머리판
  B(rifle, 0.03, 0.03, 0.14, black, 0, 0.02, 0.17);             // 버퍼튜브
  B(rifle, 0.03, 0.04, 0.05, black, 0, -0.06, 0.03);            // 방아쇠울
  // 도트사이트
  B(rifle, 0.046, 0.012, 0.07, black, 0, 0.069, -0.05);
  B(rifle, 0.005, 0.045, 0.066, black, -0.0235, 0.098, -0.05);
  B(rifle, 0.005, 0.045, 0.066, black, 0.0235, 0.098, -0.05);
  B(rifle, 0.052, 0.006, 0.066, black, 0, 0.123, -0.05);
  B(rifle, 0.02, 0.012, 0.03, dark, 0.032, 0.1, -0.05);         // 조절 노브
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.042, 0.042), new THREE.MeshBasicMaterial({ color: 0x88aacc, transparent: true, opacity: 0.12, depthWrite: false }));
  glass.position.set(0, 0.098, -0.08); rifle.add(glass);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0009, 10), new THREE.MeshBasicMaterial({ color: 0xff2a1a }));
  dot.position.set(0, 0.098, -0.079); rifle.add(dot);
  // 손과 팔
  B(rifle, 0.07, 0.06, 0.11, glove, -0.012, -0.045, -0.33, 0, 0, 0.25);   // 왼손
  arm(rifle, [-0.03, -0.07, -0.3], [-0.2, -0.22, 0.12], 0.042);
  B(rifle, 0.06, 0.07, 0.08, glove, 0.008, -0.07, 0.11, -0.3);             // 오른손
  arm(rifle, [0.03, -0.1, 0.13], [0.2, -0.26, 0.42], 0.045);
  const rMuzzle = new THREE.Object3D(); rMuzzle.position.set(0, 0.01, -0.74); rifle.add(rMuzzle);
  const rFlash = flashSprite(); rFlash.position.copy(rMuzzle.position); rifle.add(rFlash);

  // ───── 권총 ─────
  const pistol = new THREE.Group();
  B(pistol, 0.032, 0.034, 0.19, black, 0, 0.03, -0.05);        // 슬라이드
  for (let i = 0; i < 5; i++) B(pistol, 0.034, 0.026, 0.004, dark, 0, 0.03, 0.02 + i * 0.008);
  B(pistol, 0.03, 0.024, 0.16, poly, 0, 0.002, -0.04);          // 프레임
  B(pistol, 0.03, 0.115, 0.048, poly, 0, -0.058, 0.03, -0.22);  // 손잡이
  B(pistol, 0.022, 0.03, 0.04, poly, 0, -0.02, -0.005);         // 방아쇠울
  B(pistol, 0.022, 0.01, 0.008, black, 0, 0.051, 0.035);        // 가늠자
  B(pistol, 0.006, 0.01, 0.006, black, 0, 0.052, -0.135);       // 가늠쇠
  B(pistol, 0.07, 0.075, 0.08, glove, 0, -0.06, 0.04, -0.2);    // 양손 파지
  B(pistol, 0.06, 0.06, 0.09, glove, -0.035, -0.07, 0.03, -0.2, 0, 0.5);
  arm(pistol, [0.02, -0.09, 0.06], [0.17, -0.26, 0.42], 0.045);
  arm(pistol, [-0.04, -0.09, 0.05], [-0.2, -0.26, 0.4], 0.042);
  const pMuzzle = new THREE.Object3D(); pMuzzle.position.set(0, 0.03, -0.15); pistol.add(pMuzzle);
  const pFlash = flashSprite(); pFlash.position.copy(pMuzzle.position); pistol.add(pFlash);
  const slide = pistol.children[0];

  // ───── 수류탄 / 섬광탄 ─────
  const throwable = (kind) => {
    const g = new THREE.Group();
    if (kind === 'grenade') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), mat(0x4b5133, 0.7, 0.2)); body.scale.y = 1.15; g.add(body);
      B(g, 0.02, 0.02, 0.02, dark, 0, 0.045, 0);
      B(g, 0.012, 0.07, 0.006, mat(0x77786f, 0.4, 0.8), 0.01, 0.02, -0.03, 0.2);
      C(g, 0.012, 0.004, mat(0xaaaaaa, 0.3, 0.9), 0.025, 0.06, 0, 0, 12);
    } else {
      C(g, 0.024, 0.1, mat(0x5a5f63, 0.5, 0.5), 0, 0, 0, 0, 14);
      C(g, 0.0245, 0.02, mat(0x2d6db5, 0.5, 0.2), 0, 0.02, 0, 0, 14);
      B(g, 0.01, 0.06, 0.006, mat(0x77786f, 0.4, 0.8), 0.02, 0.03, -0.02);
    }
    B(g, 0.07, 0.06, 0.08, glove, 0.02, -0.035, 0.02, -0.2);
    arm(g, [0.03, -0.06, 0.05], [0.18, -0.24, 0.4], 0.045);
    B(g, 0.06, 0.06, 0.08, glove, -0.16, -0.06, 0.02, 0, 0, 0.4); // 왼손 (핀 뽑는 손)
    arm(g, [-0.17, -0.09, 0.05], [-0.28, -0.26, 0.4], 0.042);
    return g;
  };

  const all = {
    rifle: { group: rifle, muzzle: rMuzzle, flash: rFlash, mag, hip: [0.2, -0.23, -0.44], ads: [0, -0.098, -0.3] },
    pistol: { group: pistol, muzzle: pMuzzle, flash: pFlash, mag: null, slide, hip: [0.17, -0.18, -0.44], ads: [0, -0.0545, -0.26] },
    grenade: { group: throwable('grenade'), hip: [0.17, -0.17, -0.42], ads: [0.12, -0.14, -0.4] },
    flash: { group: throwable('flash'), hip: [0.17, -0.17, -0.42], ads: [0.12, -0.14, -0.4] },
  };
  for (const v of Object.values(all)) {
    v.group.traverse(o => { if (o.material) o.material = o.material; o.frustumCulled = false; });
    v.root = new THREE.Group(); v.root.add(v.group); v.root.visible = false;
  }
  return all;
}
