// 총 · 투척물 · 칼의 실사 모델 (assets/guns/<이름>.glb + 질감 3장)
//   절차 생성 모델(viewmodel.js)이 손 위치 · 움직임 · 재장전을 맡고, 겉모습만 이 모델로 바꿔 끼움
//   GLB 안의 이름: body(몸통) · mag · slide · pump · bolt · spin · head → 같은 이름의 움직이는 부품에 붙음, lod = 적 병사용
//   들고 있는 무기만 받아 올림 (질감이 커서 전부 올리면 메모리를 많이 씀)
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/jsm/loaders/GLTFLoader.js';
import { roundBox } from '../assets/geo.js';
import { WEAPONS } from './config.js';

const BASE = new URL('../../assets/guns/', import.meta.url).href;
const PARTS = ['mag', 'slide', 'pump', 'bolt', 'spin', 'pin', 'head', 'm0', 'm1', 'm2', 'm3'];   // m0 ~ m3: 4연장 발사기의 미사일 머리
// 무기 → { src 모델 파일, ads 정조준 높이, muz 총구, tint 색, lens 렌즈 [높이, 앞뒤, 반지름], sight 조준기를 내리는 높이 / false 떼기 }
export const SKINS = {
  rifle: { sight: -0.0365, ads: [0, -0.0915, -0.26], muz: [0, 0.025, -0.54] },
  brifle: { sight: false, ads: [0, -0.147, -0.27], muz: [0, 0.059, -0.63] },
  irifle: { ads: [0, -0.107, -0.2], muz: [0, 0.0435, -0.83] },
  dmr: { ads: [0, -0.099, -0.28], muz: [0, 0.021, -0.62] },
  xdmr: { ads: [0, -0.1085, -0.27], muz: [0, 0.037, -0.59] },
  sniper: { ads: [0, -0.103, -0.26], muz: [0, 0.031, -0.755] },
  shotgun: { ads: [0, -0.058, -0.4], muz: [0, 0.028, -0.7] },
  launcher: { ads: [0, -0.112, -0.44], muz: [0, 0.055, -0.56] },
  stickygl: { src: 'launcher', tint: 0xa8c070, ads: [0, -0.112, -0.44], muz: [0, 0.055, -0.56] },
  mg: { sight: false, ads: [0, -0.098, -0.34], muz: [0, 0.027, -0.71] },
  lmg: { ads: [0, -0.157, -0.3], muz: [0, 0.057, -0.72] },
  dhe: { ads: [0, -0.128, -0.3], muz: [0, 0.045, -0.42], band: [0.0405, 0.045, -0.35, 0xd8a820] },
  minigun: { spinAt: [0.003, 0.0505], ads: [0, -0.2, -0.36], muz: [0, 0.05, -0.815] },
  flamer: { ads: [0, -0.112, -0.3], muz: [0, 0.03, -0.8], pilot: [0, -0.02, -0.78] },
  cremator: { ads: [0, -0.088, -0.3], muz: [0, 0.043, -0.61], pilot: [0, 0.014, -0.662] },
  rocket: { ads: [0.02, -0.128, -0.28], muz: [0, 0.045, -0.56] },
  crocket: { src: 'rocket', tint: 0xd8b060, ads: [0.02, -0.128, -0.28], muz: [0, 0.045, -0.56] },
  athe: { src: 'rocket', tint: 0x707c90, ads: [0.02, -0.128, -0.28], muz: [0, 0.045, -0.56] },
  qmsl: { ads: [0.143, -0.212, 0], muz: [0, 0.1, -0.6] },
  // Volume 4: 화력 지원
  hmg: { ads: [0, -0.1, -0.3], muz: [0, 0.01, -0.64] },
  maxigun: { spinAt: [0, 0.055], ads: [0, -0.238, -0.42], muz: [0, 0.055, -0.67] },
  smg: { sight: false, ads: [0, -0.107, -0.27], muz: [0, 0.027, -0.4] },
  ashot: { sight: false, ads: [0, -0.1, -0.3], muz: [0, 0.027, -0.54] },
  ammopack: {}, suppack: {}, machete: {}, mace: {}, bstake: {},
  pistol: { ads: [0, -0.051, -0.34], muz: [0, 0.027, -0.21] },
  bpistol: { ads: [0, -0.052, -0.34], muz: [0, 0.035, -0.15] },
  mpistol: { ads: [0, -0.045, -0.34], muz: [0, 0.028, -0.145] },
  wppistol: { ads: [0, -0.046, -0.34], muz: [0, 0.03, -0.155] },
  dualinc: { muz: [0, 0.02, -0.095] },
  grenade: {}, frag: {}, sticky: {}, impact: {}, napgren: {}, wpgren: {}, fuelpack: {}, flash: {}, knife: {},
};

// 받은 모델에 모자란 부품: 화염방사기 연료통을 총에 붙이는 고정대 · 연료관 · 점화관
const SHIFT = { flamer: { mag: [0, 0.03, 0] } };
const hardMat = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const HARD = {
  // 개선형 소총: 나무 총몸의 옛 반자동 소총 + 요즘 부품 (앞 레일 · 제퇴기 · 큰 장전 손잡이 · 볼 받침 · 탄 걸이 · 고무 개머리판 · 옆 전등)
  irifle() {
    const g = new THREE.Group(), iron = hardMat(0x26282a, 0.42, 0.75), dark = hardMat(0x121313, 0.72, 0.25), rub = hardMat(0x17181a, 0.95, 0), cloth = hardMat(0x4a4d38, 0.96, 0), hem = hardMat(0x34372a, 0.96, 0), brass = hardMat(0xb08a42, 0.3, 0.9), tip = hardMat(0x9a5a34, 0.36, 0.85), ora = hardMat(0xb8622a, 0.6, 0.1);
    const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }, cz = (r, l, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n).rotateX(Math.PI / 2);
    const teeth = (n, x, y, z0, step, w, h, t, ry = 0) => { const q = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, t), iron, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set(x, y, z0 + i * step); o.rotation.y = ry; o.updateMatrix(); q.setMatrixAt(i, o.matrix); } g.add(q); };
    // 앞 레일 (총열덮개 위 · 조준경 받침)
    put(roundBox(0.024, 0.008, 0.225, 0.0015), iron, 0, 0.0665, -0.305); teeth(22, 0, 0.0715, -0.411, 0.0101, 0.0212, 0.0045, 0.0052);
    for (const z of [-0.398, -0.212]) { put(new THREE.CylinderGeometry(0.0268, 0.0268, 0.013, 28, 1, true, Math.PI * 0.47, Math.PI * 1.06).rotateX(Math.PI / 2), Object.assign(iron.clone(), { side: THREE.DoubleSide }), 0, 0.0435, z); for (const x of [-1, 1]) put(new THREE.CylinderGeometry(0.0034, 0.0034, 0.004, 6).rotateZ(Math.PI / 2), dark, x * 0.0275, 0.05, z); }
    // 제퇴기: 굵은 통 + 옆 구멍 세 줄
    put(cz(0.0132, 0.012), iron, 0, 0.0435, -0.757); put(cz(0.0152, 0.066), iron, 0, 0.0435, -0.795); put(cz(0.0128, 0.006, 24, 0.0152), iron, 0, 0.0435, -0.831); put(cz(0.0062, 0.002, 16), dark, 0, 0.0435, -0.8345);
    for (let i = 0; i < 3; i++) for (const x of [-1, 1]) put(roundBox(0.004, 0.0135, 0.0088, 0.0015), dark, x * 0.0142, 0.0435, -0.777 - i * 0.0175);
    put(cz(0.0156, 0.004), ora, 0, 0.0435, -0.7665);   // 정렬 표시 띠
    // 고무 개머리판 · 볼 받침 (가죽 천 + 조임끈)
    put(roundBox(0.043, 0.13, 0.02, 0.006), rub, 0, -0.0655, 0.352, 0.14); for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(0.0436, 0.004, 0.0206), dark, 0, -0.022 - i * 0.0175, 0.358 - i * 0.00246, 0.14);
    put(roundBox(0.049, 0.036, 0.128, 0.009), cloth, 0, 0.0, 0.238, -0.035); put(roundBox(0.04, 0.012, 0.118, 0.005), hem, 0, 0.0185, 0.238, -0.035);
    for (const z of [0.193, 0.283]) put(roundBox(0.0515, z < 0.2 ? 0.088 : 0.108, 0.013, 0.004), hem, 0, z < 0.2 ? -0.0345 : -0.045, z);
    // 왼쪽 탄 걸이: 천 판 + 신축 고리 + 큰 소총탄 5발
    put(roundBox(0.006, 0.062, 0.084, 0.002), cloth, -0.0265, -0.043, 0.238);
    for (let i = 0; i < 5; i++) { const z = 0.2065 + i * 0.0158; put(new THREE.CylinderGeometry(0.0052, 0.006, 0.054, 12), brass, -0.0345, -0.04, z); put(new THREE.CylinderGeometry(0.0062, 0.0062, 0.003, 12), brass, -0.0345, -0.0685, z); put(new THREE.CylinderGeometry(0.0011, 0.0042, 0.024, 12), tip, -0.0345, -0.001, z); put(roundBox(0.0155, 0.02, 0.0135, 0.004), hem, -0.034, -0.042, z); }
    // 앞 왼쪽 전등: 옆 레일 조각 + 몸통 + 렌즈
    put(roundBox(0.007, 0.014, 0.07, 0.0015), iron, -0.0275, 0.03, -0.47); teeth(6, -0.0315, 0.03, -0.496, 0.0101, 0.004, 0.0125, 0.0052);
    put(cz(0.0115, 0.07), iron, -0.046, 0.03, -0.478); put(cz(0.0142, 0.024, 24, 0.0118), iron, -0.046, 0.03, -0.524, 0, Math.PI); put(cz(0.0126, 0.002), new THREE.MeshStandardMaterial({ color: 0xa8b4bc, roughness: 0.12, metalness: 0.85 }), -0.046, 0.03, -0.5365); put(roundBox(0.01, 0.018, 0.03, 0.002), dark, -0.037, 0.03, -0.476); put(cz(0.0095, 0.01), rub, -0.046, 0.03, -0.439);
    // 큰 장전 손잡이 (노리쇠와 함께 움직임)
    const kn = new THREE.Group(); kn.userData.on = 'bolt'; const k1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.022, 12).rotateZ(Math.PI / 2), iron), k2 = new THREE.Mesh(roundBox(0.02, 0.019, 0.019, 0.007), rub); k1.position.set(0.044, 0.041, -0.139); k2.position.set(0.06, 0.041, -0.139); kn.add(k1, k2); g.add(kn);
    // 재장전할 때 손에 든 탄 한 발 (약실 자리에 놓인 모습 · 평소에는 숨김)
    const rd = new THREE.Group(); rd.userData.on = 'mag'; rd.userData.load = 1; for (const [geo, m, z] of [[cz(0.006, 0.054, 14, 0.0054), brass, -0.092], [cz(0.0062, 0.003, 14), brass, -0.0635], [cz(0.0043, 0.026, 14, 0.0011), tip, -0.132]]) { const q = new THREE.Mesh(geo, m); q.position.set(0, 0.06, z); if (z === -0.132 || z === -0.092) q.rotation.y = Math.PI; rd.add(q); } g.add(rd);
    return g;
  },
  // 맥시건: 뒤 덮개(이음 볼트) · 앞 손잡이를 받치는 팔 · 오른쪽 급탄구
  maxigun() {
    const g = new THREE.Group(), iron = hardMat(0x2f312f, 0.45, 0.8), dark = hardMat(0x191a19, 0.6, 0.5), put = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; }, cz = (r, l, n = 28, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n).rotateX(Math.PI / 2);
    put(cz(0.086, 0.02), iron, 0, 0.055, 0.262); put(cz(0.062, 0.018, 28, 0.07), dark, 0, 0.055, 0.279); put(cz(0.02, 0.014, 6), iron, 0, 0.055, 0.292);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; put(cz(0.0065, 0.01, 6), dark, Math.cos(a) * 0.077, 0.055 + Math.sin(a) * 0.077, 0.274); }
    put(new THREE.BoxGeometry(0.026, 0.018, 0.2), iron, -0.045, -0.036, -0.19); put(new THREE.BoxGeometry(0.034, 0.012, 0.075), dark, -0.045, -0.049, -0.25);   // 앞 손잡이 받침
    put(new THREE.BoxGeometry(0.07, 0.05, 0.1), iron, 0.085, 0.022, 0.03); put(new THREE.BoxGeometry(0.02, 0.04, 0.09), dark, 0.124, 0.025, 0.03);          // 급탄구
    return g;
  },
  // 중기관총: 탄약통 걸이 + 급탄구로 올라가는 황동 탄띠
  hmg() {
    const g = new THREE.Group(), iron = hardMat(0x2c2e2f, 0.5, 0.7), brass = hardMat(0xa07a36, 0.33, 0.9), tip = hardMat(0x8a4a2a, 0.4, 0.85), o = new THREE.Object3D(), N = 9;
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); };
    add(new THREE.BoxGeometry(0.03, 0.012, 0.12), iron, -0.045, -0.028, -0.07); add(new THREE.BoxGeometry(0.008, 0.05, 0.12), iron, -0.047, -0.05, -0.07);
    const path = new THREE.CatmullRomCurve3([[-0.085, 0.0], [-0.09, 0.03], [-0.078, 0.05], [-0.055, 0.052], [-0.03, 0.048]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const cs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0058, 0.0064, 0.062, 10).rotateX(-Math.PI / 2), brass, N), tp = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0012, 0.0045, 0.026, 10).rotateX(-Math.PI / 2), tip, N), lk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0125, 0.0035, 0.02), iron, N);
    for (let i = 0; i < N; i++) { const t = i / (N - 1), p = path.getPointAt(t); o.position.set(p.x, p.y, -0.075); o.rotation.set(0, 0, 0); o.updateMatrix(); cs.setMatrixAt(i, o.matrix); o.position.z = -0.119; o.updateMatrix(); tp.setMatrixAt(i, o.matrix); const T = path.getTangentAt(t); o.position.set(p.x + T.y * -0.006, p.y + T.x * 0.006, -0.06); o.rotation.z = Math.atan2(T.y, T.x); o.updateMatrix(); lk.setMatrixAt(i, o.matrix); }
    const belt = new THREE.Group(); belt.userData.on = 'mag'; belt.add(cs, tp, lk); g.add(belt); return g;   // 탄띠는 탄약통과 함께 움직임
  },
  // 자동 산탄총: 개머리를 뗀 자리의 뒤 마개
  ashot() { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.02), hardMat(0x1a1b1b, 0.6, 0.4)); m.position.set(0, -0.012, 0.142); m.rotation.x = -0.45; g.add(m); return g; },
  // 탄약 배낭: 등판 틀 · 어깨끈 · 위 급탄구 (등판 = -z, 바깥 = +z)
  ammopack() {
    const g = new THREE.Group(), iron = hardMat(0x33352f, 0.5, 0.7), cloth = hardMat(0x3b3d2c, 0.95, 0), dark = hardMat(0x1b1c1a, 0.7, 0.3), put = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m; };
    for (const x of [-0.15, 0.15]) { put(new THREE.CylinderGeometry(0.011, 0.011, 0.56, 10), iron, x, 0.01, -0.082); put(new THREE.TorusGeometry(0.115, 0.014, 6, 16, Math.PI).rotateY(Math.PI / 2).scale(1.6, 1, 1), cloth, x * 0.62, 0.1, -0.09, 0, 0).rotation.x = -Math.PI / 2; }
    for (const y of [-0.24, 0.02, 0.27]) put(new THREE.BoxGeometry(0.32, 0.028, 0.012), iron, 0, y, -0.082);
    for (const y of [-0.1, 0.1]) put(new THREE.BoxGeometry(0.432, 0.026, 0.138), cloth, 0, y, 0);                     // 상자를 두른 띠
    put(new THREE.BoxGeometry(0.11, 0.045, 0.07), iron, 0.1, 0.245, 0); put(new THREE.BoxGeometry(0.085, 0.03, 0.05), dark, 0.1, 0.275, 0);   // 급탄구
    return g;
  },
  flamer() {
    const iron = new THREE.MeshStandardMaterial({ color: 0x33362f, roughness: 0.55, metalness: 0.75 }), brass = new THREE.MeshStandardMaterial({ color: 0x8a6a34, roughness: 0.4, metalness: 0.85 }), hose = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.85 });
    const g = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), put = (geo, mat, x = 0, y = 0, z = 0, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m; };
    for (const z of [-0.24, -0.165]) {   // 분사관과 연료통을 잇는 받침 + 아래가 트인 집게 (통은 아래로 빠짐) + 분사관을 감싼 고리
      put(new THREE.BoxGeometry(0.018, 0.045, 0.022), iron, 0, 0.017, z);
      put(new THREE.CylinderGeometry(0.0445, 0.0445, 0.018, 28, 1, true, Math.PI * 0.28, Math.PI * 1.44).rotateX(Math.PI / 2), Object.assign(iron.clone(), { side: THREE.DoubleSide }), 0, -0.04, z);
      put(new THREE.CylinderGeometry(0.0305, 0.0305, 0.018, 24).rotateX(Math.PI / 2), iron, 0, 0.056, z);
    }
    put(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 14).rotateX(Math.PI / 2), brass, 0, -0.04, -0.004);   // 통 밸브 이음쇠 → 뒤 몸통으로 올라가는 연료관
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -0.04, 0.002), V(0.012, -0.036, 0.02), V(0.03, -0.012, 0.026), V(0.034, 0.02, 0.02), V(0.026, 0.045, 0.016)]), 20, 0.0065, 10), hose);
    put(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12).rotateZ(Math.PI / 2), brass, 0.029, 0.045, 0.016);
    put(new THREE.CylinderGeometry(0.0055, 0.0055, 0.24, 12).rotateX(Math.PI / 2), iron, 0, -0.02, -0.665);   // 노즐 아래 점화관 + 고정쇠 + 불꽃 구멍
    put(new THREE.CylinderGeometry(0.0085, 0.0065, 0.03, 12).rotateX(-Math.PI / 2), brass, 0, -0.02, -0.772);
    for (const z of [-0.61, -0.72]) put(new THREE.BoxGeometry(0.012, 0.026, 0.014), iron, 0, -0.01, z);
    return g;
  },
};
const cache = new Map();   // 파일 이름 → Promise<{ parts, mat }>
let texLoader = null, gltf = null, half = false, aniso = 4;
export function setupGunSkins({ touch = false, anisotropy = 4 } = {}) { half = touch; aniso = anisotropy; }

function texture(url, srgb) {
  texLoader ??= new THREE.TextureLoader();
  return texLoader.loadAsync(url).then((t) => {
    if (half) { const im = t.image, c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; }
    t.flipY = false; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  });
}
export function loadSkin(file) {
  if (!cache.has(file)) {
    gltf ??= new GLTFLoader();
    cache.set(file, Promise.all([gltf.loadAsync(BASE + file + '.glb'), texture(BASE + file + '_d.jpg', true), texture(BASE + file + '_n.jpg'), texture(BASE + file + '_r.jpg')]).then(([g, map, normalMap, orm]) => {
      const parts = {}; g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        const A = o.geometry.attributes, n = A.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3); U[i * 2] = A.uv.getX(i); U[i * 2 + 1] = A.uv.getY(i); }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.BufferAttribute(U, 2)); q.setIndex(o.geometry.index);
        const nm2 = o.name || o.parent.name, d = SHIFT[file]?.[nm2]; if (d) q.translate(...d);
        parts[nm2] = q;
      });
      return { parts, map, normalMap, orm };
    }));
    cache.get(file).catch(() => cache.delete(file));
  }
  return cache.get(file);
}
const skinMat = (S, tint) => new THREE.MeshStandardMaterial({ map: S.map, normalMap: S.normalMap, roughnessMap: S.orm, metalnessMap: S.orm, aoMap: S.orm, roughness: 1, metalness: 1, color: tint ?? 0xffffff });

// 움직이지 않는 기본 자세에서 부품(part)의 겉모습을 바꿈: 총 좌표로 구운 도형을 그 부품의 좌표로 옮겨 붙임
const _i = new THREE.Matrix4(), _r = new THREE.Matrix4();
function relTo(part, root) { _r.identity(); for (let o = part; o && o !== root; o = o.parent) { if (o.userData.base) { const p = o.position.clone(); o.position.copy(o.userData.base); o.updateMatrix(); o.position.copy(p); } else o.updateMatrix(); _r.premultiply(o.matrix); } return _i.copy(_r).invert(); }
function strip(node, keep) {
  for (const c of [...node.children]) {
    if (keep.has(c) || c.isSprite || c.userData.fx) continue;
    if (c.isMesh) { node.remove(c); c.geometry.dispose(); } else strip(c, keep);
  }
}
// v: { group, arms, mag, slide, … } (viewmodel.js 가 돌려주는 것)
export async function skinGun(v, key) {
  const C = SKINS[key]; if (!C || v.skinned) return v; v.skinned = true;
  let S; try { S = await loadSkin(C.src || key); } catch (e) { console.warn('총 모델', key, e); v.skinned = false; return v; }
  const mat = skinMat(S, C.tint); for (const g of v.pair || [v]) dress(g, S, mat, C, C.src || key);
  if (C.muz && v.muzzle) { for (const m of [v.muzzle, v.alt?.muzzle]) m?.position.set(...C.muz); }
  if (C.ads) v.ads = C.ads; if (C.hip) v.hip = C.hip;
  return v;
}
function dress(v, S, mat, C, file) {
  const root = v.item || v.group, movers = PARTS.map(p => v[p]).filter(Boolean), keep = new Set([...Object.values(v.arms || {}).map(a => a.group), ...movers, v.sight, v.pilot, v.muzzle].filter(Boolean));
  const put = (parent, geo) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.name = 'skin'; if (parent !== root) m.applyMatrix4(relTo(parent, root)); parent.add(m); };
  if (C.spinAt && v.spin) { v.spin.position.x = C.spinAt[0]; v.spin.position.y = C.spinAt[1]; }
  if (C.pilot && v.pilot) v.pilot.position.set(...C.pilot);
  strip(root, keep); for (const p of movers) strip(p, keep);
  for (const [name, geo] of Object.entries(S.parts)) if (name !== 'lod') put(v[name] || root, geo);
  if (HARD[file]) { const h = HARD[file](); h.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.name = 'skin'; } }); root.add(h); for (const c of [...h.children]) if (v[c.userData.on]) v[c.userData.on].add(c); }
  // 렌즈가 없는 모델의 조준경 뒤쪽을 유리로 막음
  for (const [y, z, r] of C.lens || []) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshStandardMaterial({ color: 0x0c1c2a, roughness: 0.06, metalness: 0.7 })); m.position.set(0, y, z); m.name = 'skin'; m.frustumCulled = false; root.add(m); }
  if (C.band) { const [r, y, z, c] = C.band, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.02, 28, 1, true), new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, metalness: 0.1 })); m.rotation.x = Math.PI / 2; m.position.set(0, y, z); m.name = 'skin'; m.frustumCulled = false; root.add(m); }   // 탄 종류를 알리는 색 띠
  if (v.sight) { if (C.sight === false) v.sight.parent.remove(v.sight); else v.sight.position.y += C.sight || 0; }
}

// 총 한 자루의 겉모습 (버린 발사관 · 바닥에 놓인 지원 무기 · 상점 그림)
export const gunMesh = (key, empty) => skinMeshes(SKINS[key]?.src || key, empty && WEAPONS[key]?.mag > 1 ? ['body'] : null, SKINS[key]?.tint);   // empty: 다 쏜 발사기 (미사일 머리 없음)
// 겉모습만 필요한 곳 (던진 수류탄 · 적 병사 소총): 부품을 한 덩어리로
export async function skinMeshes(file, names, tint) {
  const S = await loadSkin(file), mat = skinMat(S, tint), g = new THREE.Group();
  for (const n of names || Object.keys(S.parts).filter(k => k !== 'lod')) if (S.parts[n]) g.add(new THREE.Mesh(S.parts[n], mat));
  if (HARD[file] && !names) { const h = HARD[file](); for (const c of [...h.children]) if (c.userData.load) c.removeFromParent(); g.add(h); }   // 장전할 때만 보이는 탄은 뺌
  return g;
}
