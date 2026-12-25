// 개선 소품 (HD): 쓰레기 수거함 · 모래주머니 · 현장 사무실(포터캐빈)
// 각 함수는 바닥 중앙이 원점인 THREE.Group (userData.collider = 반크기) — 이전 모델과 크기·충돌 상자가 같아 그대로 바꿔 끼움
import * as THREE from 'three';
import { toCreasedNormals } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { roundBox, uvBox, rod, tube, lathe, add } from './geo.js';
import { makePortMaterials } from './portMaterials.js';

const G = () => new THREE.Group();
const col = (g, hx, hy, hz) => { g.userData.collider = [hx, hy, hz]; return g; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const canvasTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const rng = (seed) => { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; };

// 옆모습(점: [z, y])을 폭 w(x 방향)로 돌출
function sideExt(points, w, { bevel = 0.012, crease = 0.6 } = {}) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -(w - 2 * bevel) / 2); g.rotateY(-Math.PI / 2); g.deleteAttribute('normal');
  return uvBox(toCreasedNormals(g, crease));
}
// 두 점을 잇는 각관 (단면 w × d)
function bar(a, b, w, d = w) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const g = roundBox(w, A.distanceTo(B), d, Math.min(w, d) * 0.2);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return g;
}

// 수거함 앞면 스티커
function binLabelTexture() {
  const [c, x] = canvas(256, 128);
  x.fillStyle = '#ecebe4'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#1f5a34'; x.fillRect(0, 0, 256, 34);
  x.fillStyle = '#fff'; x.font = '700 22px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'; x.textAlign = 'center';
  x.fillText('TRASH ONLY', 128, 25);
  x.fillStyle = '#222'; x.font = '600 17px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
  x.fillText('NO RECYCLING · NO FURNITURE', 128, 62, 240); x.fillText('ILLEGAL DUMPING: $500 FINE', 128, 88, 240);
  x.fillStyle = '#b8261d'; x.fillRect(0, 112, 256, 16);
  // 비바람에 바랜 얼룩·긁힘
  const r = rng(5);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${90 + r() * 60},${80 + r() * 50},${60 + r() * 40},${r() * 0.18})`; x.fillRect(r() * 256, r() * 128, 1 + r() * 7, 1 + r() * 3); }
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(r() < 0.5 ? r() * 18 : 238 + r() * 18, r() * 128, 2 + r() * 6, 0, 7); x.fill(); }
  return canvasTex(c);
}
// 현장 사무실 창 너머 실내 (블라인드 반쯤 내림, 형광등·책상·모니터·선반)
function officeInteriorTexture(seed, { blind = 0.45, door = false } = {}) {
  const W = 256, H = 192, [c, x] = canvas(W, H), r = rng(seed);
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f6e7c8'); gr.addColorStop(0.5, '#cdb48d'); gr.addColorStop(1, '#5c4732');
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  // 형광등 번짐
  const rg = x.createRadialGradient(W * 0.5, 0, 4, W * 0.5, 0, W * 0.7); rg.addColorStop(0, 'rgba(255,250,235,0.9)'); rg.addColorStop(1, 'rgba(255,250,235,0)');
  x.fillStyle = rg; x.fillRect(0, 0, W, H);
  // 뒷벽 선반 + 바인더
  const sy = H * (0.28 + r() * 0.08);
  x.fillStyle = '#6b5236'; x.fillRect(W * 0.05, sy, W * 0.42, 5);
  for (let i = 0, bx = W * 0.06; i < 9; i++) { const bw = 7 + r() * 6; x.fillStyle = ['#2f4f86', '#a3322a', '#e0d9c4', '#2a2a2a', '#d4a72c'][Math.floor(r() * 5)]; x.fillRect(bx, sy - 22 - r() * 6, bw, 26); bx += bw + 1; }
  // 달력·게시판
  x.fillStyle = '#efece3'; x.fillRect(W * 0.62, H * 0.2, 34, 42); x.fillStyle = '#b8261d'; x.fillRect(W * 0.62, H * 0.2, 34, 8);
  x.fillStyle = '#a07d55'; x.fillRect(W * 0.78, H * 0.18, 44, 34);
  for (let i = 0; i < 5; i++) { x.fillStyle = ['#fff', '#f2e48a', '#cfe3f5'][i % 3]; x.fillRect(W * 0.79 + r() * 30, H * 0.19 + r() * 22, 9, 10); }
  // 책상 + 모니터 + 의자
  x.fillStyle = '#3a2b1d'; x.fillRect(0, H * 0.66, W, 10); x.fillStyle = '#251b12'; x.fillRect(0, H * 0.66 + 10, W, H);
  const mx = W * (0.25 + r() * 0.4);
  x.fillStyle = '#121416'; x.fillRect(mx, H * 0.47, 50, 34); x.fillStyle = '#5d86b8'; x.fillRect(mx + 3, H * 0.47 + 3, 44, 27); x.fillStyle = '#121416'; x.fillRect(mx + 22, H * 0.47 + 34, 6, 8);
  x.fillStyle = '#1a1a1c'; x.beginPath(); x.ellipse(mx + 70 + r() * 30, H * 0.6, 20, 30, 0, 0, 7); x.fill();
  // 블라인드 (위쪽 일부)
  const by = H * blind;
  for (let y = 0; y < by; y += 7) { x.fillStyle = 'rgba(236,228,210,0.96)'; x.fillRect(0, y, W, 5); x.fillStyle = 'rgba(120,105,85,0.5)'; x.fillRect(0, y + 5, W, 1); }
  x.fillStyle = '#d8cfbd'; x.fillRect(0, by - 2, W, 4);
  // 유리 때·물자국
  for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(40,35,30,${r() * 0.08})`; x.fillRect(r() * W, r() * H, 2 + r() * 10, 1 + r() * 2); }
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(60,55,50,0.07)'; x.fillRect(r() * W, H * 0.4 + r() * H * 0.4, 1.5, 18 + r() * 30); }
  if (door) { x.fillStyle = 'rgba(30,25,20,0.35)'; x.fillRect(0, 0, W, H); }
  return canvasTex(c);
}
// 현장 사무실 간판
function cabinSignTexture() {
  const [c, x] = canvas(384, 128);
  x.fillStyle = '#f1efe8'; x.fillRect(0, 0, 384, 128);
  x.fillStyle = '#17325f'; x.fillRect(0, 0, 384, 70);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 44px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'; x.fillText('SITE OFFICE', 192, 52);
  x.fillStyle = '#b8261d'; x.font = '700 26px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'; x.fillText('AUTHORIZED PERSONNEL ONLY', 192, 108, 368);
  const r = rng(9);
  for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(110,85,60,${r() * 0.16})`; x.fillRect(r() * 384, r() * 128, 1 + r() * 6, 1 + r() * 4); }
  for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(120,70,40,0.25)'; x.fillRect(20 + r() * 340, 70 + r() * 40, 2, 14 + r() * 30); } // 녹물 줄
  return canvasTex(c);
}


// 탄약 상자 스텐실 글씨 (노란색, 올리브 바탕은 투명)
function ammoStencilTexture() {
  const [c, x] = canvas(512, 192);
  x.clearRect(0, 0, 512, 192);
  x.fillStyle = 'rgba(232,204,92,0.92)'; x.textAlign = 'left';
  x.font = '700 30px "Courier New",monospace'; x.fillText('CARTRIDGES 5.56MM', 20, 44);
  x.font = '700 24px "Courier New",monospace'; x.fillText('BALL M855 · 10 RD CLIPS', 20, 82); x.fillText('1680 ROUNDS   LOT 2311-07', 20, 116);
  x.fillRect(20, 132, 470, 10);
  x.font = '700 22px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'; x.fillText('AMMUNITION · HANDLE WITH CARE', 20, 174, 470);
  // 스텐실 끊김·벗겨짐
  const r = rng(13); x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(0,0,0,${0.4 + r() * 0.6})`; x.fillRect(r() * 512, r() * 192, 2 + r() * 14, 1 + r() * 4); }
  for (let i = 0; i < 16; i++) x.fillRect(20 + r() * 470, 0, 3, 192);   // 스텐실 다리(끊긴 줄)
  return canvasTex(c);
}
// 정점 색으로 아래쪽 흙때 (y 기준): 플라스틱처럼 텍스처가 없는 재질용
function grime(geo, y0 = 0, h = 0.25, k = 0.55, extra = null) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3);
  geo.computeBoundingBox();
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / h)), v = 1 - (1 - k) * (1 - t) * (1 - t);
    const n = extra ? extra(p.getX(i), p.getY(i), p.getZ(i)) : 1;
    c[i * 3] = v * n; c[i * 3 + 1] = v * n * 0.97; c[i * 3 + 2] = v * n * 0.93;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}

export function makePropsHD(L) {
  const PM = L.pbr ? makePortMaterials(L.pbr) : null;
  const detail = (name, color, repeat, extra = {}) => L.pbr ? L.pbr.detail(name, color, { repeat, ...extra }) : null;
  const darkSteel = PM ? PM.paintedSteel(0x2c3033, 0.45, 1.4) : L.flat(0x2d3135, 0.5, 0.7);
  const galv = L.flat(0xa7adb1, 0.45, 0.8), rubber = L.flat(0x151515, 0.9), alu = L.flat(0xb9bcbe, 0.35, 0.8);

  // ───── 쓰레기 수거함 (앞 경사면 3㎥ 철제 수거함, 플라스틱 뚜껑 2장, 바퀴 4개) ─────
  // 크기 1.9 × 1.24, 높이 1.22. 앞(+z)이 기울어진 면, 뒤에 뚜껑 경첩
  const dumpster = () => {
    const g = G();
    const paint = PM ? PM.paintedSteel(0x2f5a3b, 0.12, 1.1) : L.get('painted', { repeat: [0.8, 0.8] });
    const lidM = L.flat(0x1d2022, 0.78, 0), bagM = L.flat(0x0d0e10, 0.28, 0);
    // 몸체 (옆모습: 뒤는 수직, 앞은 아래로 좁아지는 경사)
    add(g, sideExt([[-0.6, 0.2], [0.44, 0.2], [0.6, 1.08], [0.6, 1.12], [-0.6, 1.12]], 1.9, { bevel: 0.015 }), paint);
    add(g, roundBox(1.86, 0.012, 1.14, 0.004), L.flat(0x0e100f, 0.9), 0, 1.126, 0.0, 0, 0, 0, false); // 안쪽 (어두운 통 속)
    // 위 테두리 (밖으로 접힌 립)
    add(g, roundBox(1.98, 0.07, 0.06, 0.012), paint, 0, 1.155, 0.625);
    add(g, roundBox(1.98, 0.07, 0.06, 0.012), paint, 0, 1.155, -0.605);
    for (const x of [-0.975, 0.975]) add(g, roundBox(0.06, 0.07, 1.17, 0.012), paint, x, 1.155, 0.01);
    // 앞면 세로 보강대 (경사 따라)
    const a = Math.atan2(0.16, 0.88), fz = (0.44 + 0.6) / 2 + 0.022 * Math.cos(a), fy = (0.2 + 1.08) / 2 - 0.022 * Math.sin(a);
    for (const x of [-0.5, 0.5]) add(g, roundBox(0.09, 0.9, 0.045, 0.01), paint, x, fy, fz, a);
    // 옆면 보강대 + 포크 포켓 (지게차·수거차 포크가 들어가는 사각 통)
    for (const s of [-1, 1]) {
      add(g, roundBox(0.05, 0.08, 1.12, 0.01), paint, s * 0.965, 0.62, -0.05);
      for (const z of [-0.3, 0.15]) add(g, roundBox(0.04, 0.84, 0.08, 0.01), paint, s * 0.965, 0.64, z);
      add(g, roundBox(0.13, 0.17, 0.92, 0.015), paint, s * 1.03, 0.93, -0.06);
      add(g, roundBox(0.09, 0.11, 0.01, 0.004), L.flat(0x050505, 0.9), s * 1.03, 0.93, 0.405, 0, 0, 0, false);
    }
    // 바닥 받침대 + 바퀴 4개 (회전 캐스터)
    for (const z of [-0.4, 0.38]) add(g, roundBox(1.86, 0.037, 0.08, 0.008), darkSteel, 0, 0.181, z);
    for (const x of [-0.78, 0.78]) for (const z of [-0.4, 0.38]) {
      add(g, roundBox(0.14, 0.015, 0.14, 0.004), darkSteel, x, 0.155, z);
      for (const dx of [-0.042, 0.042]) add(g, roundBox(0.01, 0.08, 0.08, 0.003), galv, x + dx, 0.11, z + 0.015);
      add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.05, 20).rotateZ(Math.PI / 2), rubber, x, 0.07, z + 0.03);
      add(g, new THREE.CylinderGeometry(0.032, 0.032, 0.054, 12).rotateZ(Math.PI / 2), galv, x, 0.07, z + 0.03);
    }
    // 배수 마개
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12).rotateX(Math.PI / 2 + a), galv, 0.75, 0.32, 0.465);
    // 스티커 (경사면에 붙음)
    const label = new THREE.MeshStandardMaterial({ map: binLabelTexture(), roughness: 0.6, transparent: true, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    add(g, new THREE.PlaneGeometry(0.56, 0.28), label, 0, 0.74 - 0.006 * Math.sin(a), 0.44 + 0.16 * (0.54 / 0.88) + 0.006 * Math.cos(a), a, 0, 0, false);
    // 뚜껑 경첩 (뒤)
    for (const x of [-0.8, -0.2, 0.2, 0.8]) add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.12, 12).rotateZ(Math.PI / 2), darkSteel, x, 1.2, -0.64);
    // 플라스틱 뚜껑 2장: 왼쪽은 닫힘, 오른쪽은 살짝 들림 (안에 쓰레기 봉투)
    for (const [x, open] of [[-0.485, 0], [0.485, -0.32]]) {
      const p = new THREE.Group(); p.position.set(x, 1.215, -0.63); p.rotation.x = open; g.add(p);
      add(p, roundBox(0.95, 0.04, 1.33, 0.015), lidM, 0, 0, 0.665);
      add(p, roundBox(0.95, 0.09, 0.04, 0.012), lidM, 0, -0.03, 1.31);                 // 앞 처짐 립
      for (const lx of [-0.27, 0.27]) add(p, roundBox(0.07, 0.03, 1.16, 0.012), lidM, lx, 0.03, 0.62); // 세로 리브
      add(p, roundBox(0.8, 0.025, 0.06, 0.01), lidM, 0, 0.028, 0.66);                   // 가로 리브
      add(p, roundBox(0.28, 0.035, 0.05, 0.012), lidM, 0, 0.0, 1.36);                   // 손잡이
    }
    // 쓰레기 봉투 (울퉁불퉁 검은 비닐 + 묶은 매듭)
    const r = rng(17);
    for (const [bx, by, bz, s] of [[0.55, 1.12, 0.25, 1], [0.25, 1.1, -0.05, 0.9], [0.7, 1.08, -0.25, 0.85]]) {
      const geo = new THREE.SphereGeometry(1, 18, 12), p = geo.attributes.position;
      const ph = [r() * 6, r() * 6, r() * 6];
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const k = 1 + 0.09 * Math.sin(vx * 5 + ph[0]) * Math.sin(vy * 4 + ph[1]) + 0.05 * Math.sin(vz * 9 + ph[2]) + (vy > 0.85 ? 0.1 : 0);
        p.setXYZ(i, vx * 0.24 * k, vy * 0.15 * k * (vy < 0 ? 0.6 : 1), vz * 0.21 * k);
      }
      geo.computeVertexNormals();
      add(g, geo, bagM, bx, by, bz, r() * 0.3, r() * 3, r() * 0.3).scale.setScalar(s);
      add(g, new THREE.ConeGeometry(0.03, 0.08, 8), bagM, bx, by + 0.16 * s, bz, 0, 0, (r() - 0.5) * 0.8);
    }
    return col(g, 0.97, 0.62, 0.68);
  };

  // ───── 모래주머니 (PP 마대: 바닥은 눌려 평평, 위는 불룩, 묶은 쪽은 좁고 주름) ─────
  const bagGeos = [];
  const bagGeo = (seed) => {
    const r = rng(seed), geo = new THREE.SphereGeometry(1, 30, 14), p = geo.attributes.position, uv = geo.attributes.uv;
    const Lh = 0.29, Wh = 0.155, Hh = 0.095, ph = [r() * 6, r() * 6, r() * 6, r() * 6], sag = 0.008 + r() * 0.01;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // 평면은 둥근 네모, 단면은 베개 모양
      let X = Math.sign(x) * Math.pow(Math.abs(x), 0.38) * Lh, Z = Math.sign(z) * Math.pow(Math.abs(z), 0.55) * Wh;
      let Y = y >= 0 ? Hh * (1 - Math.pow(1 - y, 2.2)) : -Hh * 0.62 * (1 - Math.pow(1 + y, 4));
      // 묶은 쪽(+x): 좁고 납작, 방사 주름
      const t = Math.max(0, X / Lh - 0.5) / 0.5;
      Z *= 1 - 0.32 * t * t; Y *= 1 - 0.5 * t * t;
      Y += t * 0.006 * Math.sin(Z * 95 + ph[0]) * (y > 0 ? 1 : 0.4);
      // 위에서 눌린 처짐 + 모래가 쏠린 울퉁불퉁함
      if (y > 0) Y -= sag * (1 - (X / Lh) ** 2) * (1 - (Z / Wh) ** 2);
      Y += (y > 0 ? 1 : 0.25) * 0.007 * Math.sin(X * 13 + ph[1]) * Math.sin(Z * 19 + ph[2]);
      // 가장자리 박음질 솔기 (살짝 튀어나옴)
      const e = Math.abs(y) < 0.07 ? 1.025 : 1; X *= e; Z *= e;
      // 옆이 불룩
      Z *= 1 + 0.06 * (1 - Math.abs(y)) * (1 - t);
      p.setXYZ(i, X, Y, Z);
      uv.setXY(i, X + ph[3], Z + Y * 0.8);
    }
    geo.deleteAttribute('normal');
    return toCreasedNormals(geo, 1.3);
  };
  for (let i = 0; i < 6; i++) bagGeos.push(bagGeo(101 + i * 37));
  const earGeo = roundBox(0.05, 0.016, 0.08, 0.006);
  const bagMats = [0xc2b083, 0xb3a06f, 0xa89a72, 0x9d9467].map(c => L.pbr ? L.pbr.detail('denim_fabric', c, { repeat: [7, 7], normal: 1.4 }) : L.get('fabric', { tint: c, repeat: [3, 3] }));
  // 반원으로 두른 진지: len = 양 끝 사이 폭(지름), rows = 가운데 높이(단). 볼록한 쪽이 -z(적 쪽)
  // 끝으로 갈수록 단이 줄어 계단처럼 내려감. 아래 3단은 안쪽에 한 겹 더 (무너지지 않게 두껍게)
  const sandbags = (len = 1.9, rows = 5) => {
    const g = G(), r = rng(31 + Math.round(len * 10) + rows);
    const R = len / 2, span = 1.4, A = 2 * R * span;                       // 반지름, 가운데에서 끝까지 각도(±80°), 호 길이
    const rowsAt = (t) => Math.max(2, Math.round(rows * (1 - 0.68 * Math.pow(t, 1.4))));
    const place = (rad, s, y, inner) => {
      const phi = s / R, b = new THREE.Group(), m = bagMats[Math.floor(r() * bagMats.length)];
      add(b, bagGeos[Math.floor(r() * bagGeos.length)], m);
      add(b, earGeo, m, 0.3, -0.012, 0, 0, 0, -0.5, false);
      const rr = rad + (r() - 0.5) * 0.04;
      b.position.set(rr * Math.sin(phi), y, -rr * Math.cos(phi) + R / 2);
      b.rotation.set((r() - 0.5) * 0.05, -phi + (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.12, (r() - 0.5) * 0.06 + (inner ? 0 : 0));
      b.scale.set(0.95 + r() * 0.08, 0.95 + r() * 0.15, 0.94 + r() * 0.1);
      g.add(b);
    };
    for (let j = 0; j < rows; j++) {
      const off = (j % 2) * 0.3, n = Math.floor(A / 0.6) + 1;
      for (let i = 0; i < n; i++) {
        const sArc = -A / 2 + i * 0.6 + off + (r() - 0.5) * 0.04;
        if (Math.abs(sArc) > A / 2 + 0.05) continue;
        const t = Math.min(1, Math.abs(sArc) / (A / 2));
        if (j >= rowsAt(t)) continue;
        place(R, sArc, 0.058 + j * 0.15, false);
        // 안쪽 겹: 아래 3단, 바깥보다 한 단 낮게 (호가 짧아 간격을 좁힘)
        if (j < 3 && j < rowsAt(t) - 1 && R > 0.8) place(R - 0.31, sArc * (R - 0.31) / R, 0.058 + j * 0.15, true);
      }
    }
    // 충돌: 호를 따라 0.6m 조각마다 상자 하나 (높이도 그 자리 단 수만큼)
    const colliders = [], segs = Math.max(3, Math.ceil(A / 0.6));
    for (let i = 0; i < segs; i++) {
      const sMid = -A / 2 + (i + 0.5) * A / segs, phi = sMid / R, h = rowsAt(Math.abs(sMid) / (A / 2)) * 0.075, rc = R - 0.08;
      colliders.push([rc * Math.sin(phi), h, -rc * Math.cos(phi) + R / 2, A / segs / 2 + 0.02, h, 0.24, -phi]);
    }
    g.userData.colliders = colliders;
    return col(g, R + 0.2, rows * 0.075, R / 2 + 0.2);
  };

  // ───── 현장 사무실 (포터캐빈 6 × 2.4 m): 강철 틀 + 골판 벽, 방범창·블라인드 너머 실내, 철문, 철계단, 실외기, 홈통 ─────
  const portacabin = () => {
    const g = G();
    const wall = PM ? PM.container(0xe4e2dc) : L.get('corrugated', { tint: 0xd8d4c8, repeat: [0.45, 0.45] }); // 흰 도장 골판 (때·녹물 약간)
    const frameM = PM ? PM.paintedSteel(0x3a4044, 0.45, 1.3) : L.flat(0x3a4044, 0.55, 0.5);
    const roofM = PM ? PM.sheetWall(0xb4b8ba) : L.flat(0xa9adb0, 0.5, 0.5);
    const doorM = PM ? PM.paintedSteel(0x56656e, 0.35, 1.2) : L.flat(0x5c6a73, 0.5, 0.4);
    const tread = L.pbr ? L.pbr.get('metal_plate', { repeat: [2, 2], tint: 0xaab0b4, metal: 0.8, rough: 0.6 }) : galv;
    const pipeM = L.flat(0xe9e7e0, 0.5, 0.1), copper = L.flat(0xb0703a, 0.4, 0.8), white = L.flat(0xe3e1da, 0.5, 0.1);
    const zf = 1.17;                                   // 앞 벽면
    // 바닥 받침(스키드) · 아래·위 틀 · 모서리 기둥 · 벽 · 지붕
    for (const z of [-0.9, 0.9]) add(g, roundBox(6.0, 0.15, 0.12, 0.01), darkSteel, 0, 0.075, z);
    add(g, roundBox(6.0, 0.16, 2.4, 0.015), frameM, 0, 0.23, 0);
    add(g, roundBox(6.0, 0.13, 2.4, 0.015), frameM, 0, 2.725, 0);
    for (const x of [-2.96, 2.96]) for (const z of [-1.16, 1.16]) add(g, roundBox(0.13, 2.5, 0.13, 0.012), frameM, x, 1.55, z);
    add(g, roundBox(5.92, 2.35, 2.34, 0.02), wall, 0, 1.485, 0);
    add(g, roundBox(6.14, 0.07, 2.54, 0.015), roofM, 0, 2.835, 0);
    // 벽 이음 띠 (앞: 창·문 없는 곳, 뒤·옆)
    for (const x of [-2.5, -1.0, 0.5, 2.0]) add(g, roundBox(0.05, 2.33, 0.02, 0.006), white, x, 1.485, -zf - 0.01);
    for (const x of [-1.0, 2.6]) add(g, roundBox(0.05, 2.33, 0.02, 0.006), white, x, 1.485, zf + 0.01);
    for (const [s, z] of [[-1, 0.2], [1, -0.85]]) add(g, roundBox(0.02, 2.33, 0.05, 0.006), white, s * 2.97, 1.485, z);
    // 홈통 (앞 처마) + 선홈통
    add(g, roundBox(6.1, 0.08, 0.1, 0.02), frameM, 0, 2.77, 1.33);
    add(g, rod([2.93, 2.74, 1.33], [2.93, 0.38, 1.33], 0.04, 12), frameM);
    add(g, tube([[2.93, 0.4, 1.33], [2.93, 0.3, 1.37], [2.93, 0.27, 1.49]], 0.04, 8, 10), frameM);
    for (const y of [0.9, 1.8]) add(g, roundBox(0.1, 0.03, 0.12, 0.006), darkSteel, 2.93, y, 1.27);

    // 창문: 알루미늄 틀 + 미닫이 가운데 살 + 창턱 + 방범 창살, 유리 너머 실내(불 켜짐)
    const win = (x, seed, blind) => {
      const tex = officeInteriorTexture(seed, { blind });
      const glass = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.12, metalness: 0 });
      const y = 1.75;
      add(g, new THREE.PlaneGeometry(1.0, 0.8), glass, x, y, zf + 0.022, 0, 0, 0, false);
      for (const dy of [-0.43, 0.43]) add(g, roundBox(1.12, 0.06, 0.05, 0.01), alu, x, y + dy, zf + 0.025);
      for (const dx of [-0.53, 0.53]) add(g, roundBox(0.06, 0.8, 0.05, 0.01), alu, x + dx, y, zf + 0.025);
      add(g, roundBox(0.04, 0.8, 0.03, 0.008), alu, x + 0.02, y, zf + 0.035);
      add(g, roundBox(1.22, 0.04, 0.12, 0.008), alu, x, y - 0.47, zf + 0.06);
      for (let i = 0; i < 6; i++) add(g, rod([x - 0.45 + i * 0.18, y - 0.4, zf + 0.08], [x - 0.45 + i * 0.18, y + 0.4, zf + 0.08], 0.008, 6), darkSteel);
      for (const dy of [-0.38, 0.38]) add(g, roundBox(1.02, 0.03, 0.008, 0.003), darkSteel, x, y + dy, zf + 0.09);
    };
    win(-1.8, 3, 0.42); win(1.3, 8, 0.6);
    // 철문: 문틀, 눌린 무늬 판, 작은 창, 레버 손잡이, 경첩, 발판, 도어클로저
    const dx = -0.25, dy = 0.31;
    for (const s of [-1, 1]) add(g, roundBox(0.06, 2.12, 0.06, 0.01), frameM, dx + s * 0.48, dy + 1.06, zf + 0.03);
    add(g, roundBox(1.02, 0.06, 0.06, 0.01), frameM, dx, dy + 2.09, zf + 0.03);
    add(g, roundBox(0.89, 2.05, 0.04, 0.01), doorM, dx, dy + 1.025, zf + 0.02);
    add(g, roundBox(0.7, 0.8, 0.012, 0.006), doorM, dx, dy + 0.62, zf + 0.045);
    const dTex = officeInteriorTexture(21, { blind: 0.15, door: true });
    add(g, new THREE.PlaneGeometry(0.3, 0.42), new THREE.MeshStandardMaterial({ map: dTex, emissiveMap: dTex, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.12 }), dx, dy + 1.55, zf + 0.043, 0, 0, 0, false);
    for (const s of [-1, 1]) add(g, roundBox(0.03, 0.48, 0.02, 0.005), frameM, dx + s * 0.165, dy + 1.55, zf + 0.05);
    for (const s of [-1, 1]) add(g, roundBox(0.36, 0.03, 0.02, 0.005), frameM, dx, dy + 1.55 + s * 0.225, zf + 0.05);
    add(g, roundBox(0.88, 0.22, 0.006, 0.002), galv, dx, dy + 0.12, zf + 0.043);
    add(g, roundBox(0.05, 0.16, 0.025, 0.008), galv, dx + 0.36, dy + 0.98, zf + 0.05);
    add(g, roundBox(0.14, 0.025, 0.025, 0.01), galv, dx + 0.31, dy + 1.0, zf + 0.075);
    add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10).rotateX(Math.PI / 2), galv, dx + 0.36, dy + 0.9, zf + 0.06);
    for (const y of [0.25, 1.0, 1.8]) add(g, new THREE.CylinderGeometry(0.014, 0.014, 0.1, 10), galv, dx - 0.455, dy + y, zf + 0.05);
    add(g, roundBox(0.26, 0.06, 0.06, 0.01), darkSteel, dx - 0.2, dy + 1.98, zf + 0.075);
    add(g, roundBox(0.3, 0.02, 0.02, 0.005), darkSteel, dx - 0.05, dy + 1.95, zf + 0.12, 0, 0.5, 0);
    // 문 위 차양 + 등
    add(g, roundBox(1.3, 0.05, 0.5, 0.01), frameM, dx, 2.56, zf + 0.25);
    for (const s of [-1, 1]) add(g, bar([dx + s * 0.55, 2.2, zf + 0.02], [dx + s * 0.55, 2.54, zf + 0.46], 0.03), frameM);
    add(g, roundBox(0.24, 0.1, 0.12, 0.02), darkSteel, dx, 2.47, zf + 0.08);
    add(g, roundBox(0.2, 0.02, 0.08, 0.008), L.flat(0xfff3dc, 0.3, 0, { emissive: 0xffe2b0, emissiveIntensity: 3 }), dx, 2.415, zf + 0.09, 0, 0, 0, false);
    // 철계단: 줄무늬 철판 발판 2칸 + 계단참, 옆판, 다리, 한쪽 난간
    const sz = zf + 0.04;
    add(g, roundBox(1.2, 0.04, 0.6, 0.008), tread, dx, 0.29, sz + 0.3);
    add(g, roundBox(1.2, 0.035, 0.27, 0.008), tread, dx, 0.19, sz + 0.72);
    add(g, roundBox(1.2, 0.035, 0.27, 0.008), tread, dx, 0.09, sz + 0.98);
    for (const s of [-1, 1]) {
      add(g, bar([dx + s * 0.62, 0.02, sz + 1.14], [dx + s * 0.62, 0.3, sz + 0.58], 0.012, 0.14), darkSteel);
      add(g, roundBox(0.012, 0.14, 0.6, 0.004), darkSteel, dx + s * 0.62, 0.24, sz + 0.3);
      add(g, roundBox(0.05, 0.27, 0.05, 0.008), darkSteel, dx + s * 0.57, 0.135, sz + 0.56);
    }
    const hx = dx + 0.6;
    add(g, rod([hx, 0.31, sz + 0.05], [hx, 1.25, sz + 0.05], 0.02), galv);
    add(g, rod([hx, 0.1, sz + 1.1], [hx, 1.0, sz + 1.1], 0.02), galv);
    add(g, tube([[hx, 1.25, sz + 0.05], [hx, 1.2, sz + 0.55], [hx, 1.0, sz + 1.1]], 0.022, 16, 8), galv);
    add(g, rod([hx, 0.75, sz + 0.05], [hx, 0.55, sz + 1.1], 0.012), galv);
    // 소화기 (벽걸이)
    const ext = new THREE.Group(); ext.position.set(0.47, 0.5, zf + 0.1); g.add(ext);
    add(ext, lathe([[0, 0], [0.07, 0], [0.075, 0.02], [0.075, 0.4], [0.06, 0.45], [0.02, 0.47], [0, 0.47]], 20), L.flat(0xb3170f, 0.35, 0.2));
    add(ext, new THREE.CylinderGeometry(0.018, 0.02, 0.06, 10), darkSteel, 0, 0.5, 0);
    add(ext, roundBox(0.1, 0.02, 0.03, 0.006), darkSteel, 0.03, 0.535, 0);
    add(ext, tube([[0.03, 0.5, 0.01], [0.1, 0.4, 0.03], [0.09, 0.2, 0.05]], 0.009, 10, 6), rubber);
    add(ext, roundBox(0.12, 0.08, 0.02, 0.005), white, 0, 0.25, 0.073);
    add(g, roundBox(0.1, 0.04, 0.08, 0.006), darkSteel, 0.47, 0.88, zf + 0.04);
    // 실외기 (벽 받침대 위): 팬 그릴, 옆 방열핀, 동관(보온재)
    const ac = new THREE.Group(); ac.position.set(2.3, 0.45, zf + 0.22); g.add(ac);
    add(ac, roundBox(0.82, 0.58, 0.3, 0.025), L.flat(0xd3d1ca, 0.55, 0.2), 0, 0.31, 0);
    add(ac, new THREE.CircleGeometry(0.22, 32), L.flat(0x1a1c1e, 0.6, 0.3), -0.12, 0.31, 0.152, 0, 0, 0, false);
    const ring = new THREE.TorusGeometry(0.2, 0.005, 4, 32);
    for (const rr of [0.06, 0.11, 0.16, 0.21]) add(ac, ring, darkSteel, -0.12, 0.31, 0.156, 0, 0, 0, false).scale.setScalar(rr / 0.2);
    for (let i = 0; i < 4; i++) add(ac, roundBox(0.016, 0.42, 0.008, 0.003), darkSteel, -0.12, 0.31, 0.157, 0, 0, i * Math.PI / 4, false);
    for (let i = 0; i < 9; i++) add(ac, roundBox(0.2, 0.01, 0.01, 0.003), L.flat(0x8a8c8a, 0.5, 0.4), 0.27, 0.1 + i * 0.05, 0.152, 0, 0, 0, false);
    for (const x of [-0.34, 0.34]) { add(ac, roundBox(0.05, 0.05, 0.4, 0.008), darkSteel, x, 0, -0.05); add(ac, bar([x, 0, -0.24], [x, 0.4, -0.24], 0.04), darkSteel); }
    add(g, tube([[2.73, 0.75, zf + 0.12], [2.82, 0.9, zf + 0.07], [2.82, 2.2, zf + 0.06], [2.7, 2.35, zf + 0.03]], 0.03, 20, 8), pipeM);
    add(g, tube([[2.73, 0.66, zf + 0.12], [2.86, 0.8, zf + 0.06]], 0.008, 6, 6), copper);
    // 간판 (+x 옆벽) + 전기 인입함(-x 옆벽, 땅에서 올라온 케이블)
    add(g, new THREE.PlaneGeometry(1.2, 0.4), new THREE.MeshStandardMaterial({ map: cabinSignTexture(), roughness: 0.55, metalness: 0.2 }), 2.972, 1.95, 0, 0, Math.PI / 2, 0, false);
    add(g, roundBox(0.1, 0.3, 0.22, 0.012), L.flat(0x8d9296, 0.45, 0.5), -3.0, 1.4, 0.55);
    add(g, tube([[-3.45, 0.0, 0.95], [-3.2, 0.05, 0.85], [-3.07, 0.5, 0.6], [-3.06, 1.25, 0.55]], 0.025, 24, 8), rubber);
    return col(g, 3.0, 1.35, 1.2);
  };


  // ───── 탄약 보급 상자 (올리브 도장 합판 상자, 뚜껑이 뒤로 젖혀져 안의 탄약통·탄창이 보임) ─────
  // 크기 1.0 × 0.52 × 0.5 (이전과 같음). 앞(+z)에 스텐실 글씨
  const ammoCrate = () => {
    const g = G();
    const wood = L.pbr ? L.pbr.get('weathered_planks', { repeat: [1.6, 1.6], tint: 0x7a8456, rough: 0.9 }) : L.get('painted', { base: '#44573a', repeat: [1.5, 1.5] });
    const cleat = L.pbr ? L.pbr.get('weathered_planks', { repeat: [1.6, 1.6], tint: 0x5d6642, rough: 0.9 }) : L.flat(0x3f4c33, 0.85);
    const inside = L.flat(0x3a3324, 0.95), can = PM ? PM.paintedSteel(0x4d5536, 0.25, 1.4) : L.flat(0x4d5536, 0.5, 0.5);
    const rope = L.flat(0x9c8a62, 0.95), steel = L.flat(0x6d7174, 0.4, 0.8), mag = L.flat(0x2a2b2c, 0.55, 0.3);
    // 받침 각목 2개 + 몸통 (위가 열린 통: 벽 4장 + 바닥)
    for (const z of [-0.17, 0.17]) add(g, roundBox(1.0, 0.045, 0.07, 0.008), cleat, 0, 0.0225, z);
    const H0 = 0.045, Hb = 0.4, T = 0.022;
    add(g, roundBox(0.96, T, 0.46, 0.004), inside, 0, H0 + T / 2, 0);
    for (const z of [-0.23 + T / 2, 0.23 - T / 2]) add(g, roundBox(0.96, Hb, T, 0.005), wood, 0, H0 + Hb / 2, z);
    for (const x of [-0.48 + T / 2, 0.48 - T / 2]) add(g, roundBox(T, Hb, 0.46 - 2 * T, 0.005), wood, x, H0 + Hb / 2, 0);
    // 모서리·위아래 띠 각목 (합판 상자 보강)
    for (const z of [-0.24, 0.24]) { for (const y of [H0 + 0.03, H0 + Hb - 0.03]) add(g, roundBox(0.98, 0.055, 0.025, 0.006), cleat, 0, y, z); }
    for (const x of [-0.49, 0.49]) { for (const z of [-0.2, 0.2]) add(g, roundBox(0.025, Hb, 0.055, 0.006), cleat, x, H0 + Hb / 2, z); add(g, roundBox(0.025, 0.055, 0.36, 0.006), cleat, x, H0 + Hb - 0.03, 0); }
    // 양 끝 밧줄 손잡이 (나무 받침 2개 + 늘어진 밧줄 고리)
    for (const s of [-1, 1]) {
      for (const z of [-0.1, 0.1]) add(g, roundBox(0.03, 0.06, 0.05, 0.008), cleat, s * 0.505, H0 + 0.27, z);
      add(g, tube([[s * 0.515, H0 + 0.27, -0.1], [s * 0.54, H0 + 0.2, -0.06], [s * 0.545, H0 + 0.18, 0], [s * 0.54, H0 + 0.2, 0.06], [s * 0.515, H0 + 0.27, 0.1]], 0.011, 16, 6), rope);
    }
    // 스텐실 글씨 (앞판)
    const sten = new THREE.MeshStandardMaterial({ map: ammoStencilTexture(), transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
    add(g, new THREE.PlaneGeometry(0.62, 0.23), sten, 0, H0 + Hb / 2 + 0.01, 0.2315, 0, 0, 0, false);
    // 걸쇠 (앞 위, 뚜껑이 열려 고리가 아래로 늘어짐)
    for (const x of [-0.3, 0.3]) { add(g, roundBox(0.05, 0.06, 0.008, 0.003), steel, x, H0 + Hb - 0.09, 0.234); add(g, roundBox(0.03, 0.07, 0.006, 0.003), steel, x, H0 + Hb - 0.15, 0.239, 0, 0, 0.1); }
    // 뚜껑: 뒤 경첩에서 뒤로 젖혀짐 (안쪽 면이 보임)
    const lid = new THREE.Group(); lid.position.set(0, H0 + Hb, -0.24); lid.rotation.x = -(Math.PI / 2 + 0.28); g.add(lid);
    add(lid, roundBox(0.98, 0.03, 0.48, 0.006), wood, 0, 0.015, 0.24);
    for (const z of [0.06, 0.42]) add(lid, roundBox(0.94, 0.04, 0.05, 0.006), cleat, 0, -0.02, z);
    for (const x of [-0.3, 0.3]) add(g, roundBox(0.07, 0.012, 0.05, 0.003), steel, x, H0 + Hb + 0.005, -0.25);
    // 안: 탄약통 4개 (손잡이·걸쇠·고무 패킹) + 위에 탄창 몇 개
    for (let i = 0; i < 4; i++) {
      const cx = -0.33 + i * 0.22, cy = H0 + T;
      add(g, roundBox(0.18, 0.26, 0.33, 0.012), can, cx, cy + 0.13, 0);
      add(g, roundBox(0.185, 0.025, 0.335, 0.008), can, cx, cy + 0.265, 0);           // 뚜껑 테
      add(g, roundBox(0.02, 0.014, 0.12, 0.005), steel, cx, cy + 0.285, 0);             // 손잡이
      add(g, roundBox(0.05, 0.05, 0.012, 0.004), steel, cx, cy + 0.23, 0.17);           // 걸쇠
      add(g, roundBox(0.12, 0.05, 0.003, 0.001), L.flat(0xd8c06a, 0.8), cx, cy + 0.12, 0.166, 0, 0, 0, false); // 노란 표기 띠
    }
    for (const [x, z, ry] of [[-0.15, -0.05, 0.3], [0.05, 0.04, -0.2], [0.24, -0.06, 0.9]]) {
      const m = new THREE.Group(); m.position.set(x, H0 + T + 0.29, z); m.rotation.set(Math.PI / 2, ry, 0); g.add(m);
      add(m, roundBox(0.065, 0.17, 0.024, 0.006), mag, 0, 0, 0, 0, 0, 0.12);           // 곡선 탄창 (살짝 휨)
      add(m, roundBox(0.07, 0.02, 0.028, 0.006), mag, -0.01, -0.09, 0);
    }
    return col(g, 0.5, 0.26, 0.26);
  };

  // ───── 물통 바리케이드 (HDPE 블로우 성형): 매끈한 주황 플라스틱, 물 주입구 마개, 손잡이 구멍, 옆면 패널 무늬, 반사 띠,
  //       끝 연결 고리(한쪽 2개·반대쪽 1개 + 핀), 아래 지게차 홈과 배수 마개, 바닥 쪽 흙때 ─────
  const waterBarrier = () => {
    const g = G();
    const plastic = new THREE.MeshStandardMaterial({ color: 0xe0581e, roughness: 0.42, metalness: 0, vertexColors: true });
    const P = (geo, y0 = 0) => grime(geo, -y0, 0.3, 0.5);
    const addP = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = add(g, P(geo, y), plastic, x, y, z, rx, ry, rz); return m; };
    // 몸통 단면 (z, y): 아래 넓고 허리 들어간 뒤 위 손잡이 띠
    const prof = [[-0.24, 0.1], [0.24, 0.1], [0.25, 0.16], [0.2, 0.24], [0.19, 0.54], [0.135, 0.62], [0.13, 0.8], [-0.13, 0.8], [-0.135, 0.62], [-0.19, 0.54], [-0.2, 0.24], [-0.25, 0.16]];
    addP(sideExt(prof, 1.2, { bevel: 0.035, crease: 0.9 }));
    // 다리 2개 (사이는 지게차 홈 → 어두운 그늘)
    for (const x of [-0.42, 0.42]) addP(roundBox(0.26, 0.11, 0.48, 0.03), x, 0.055, 0);
    add(g, roundBox(0.56, 0.004, 0.44, 0.002), L.flat(0x0b0b0b, 0.9), 0, 0.098, 0, 0, 0, 0, false);
    // 옆면 패널 테두리 (도드라진 성형 무늬) + 반사 띠
    for (const s of [-1, 1]) {
      for (const x of [-0.3, 0.3]) {
        for (const y of [0.27, 0.51]) addP(roundBox(0.46, 0.018, 0.012, 0.005), x, y, s * 0.195);
        for (const dx of [-0.23, 0.23]) addP(roundBox(0.018, 0.24, 0.012, 0.005), x + dx, 0.39, s * 0.195);
      }
      add(g, roundBox(1.0, 0.035, 0.004, 0.002), L.flat(0xf4f4ee, 0.25, 0.15, { emissive: 0x222222 }), 0, 0.768, s * 0.1335, 0, 0, 0, false);
      // 손잡이 구멍 (위 띠를 관통한 어두운 홈)
      for (const x of [-0.32, 0.32]) add(g, roundBox(0.26, 0.07, 0.004, 0.02), L.flat(0x120a06, 0.9), x, 0.7, s * 0.134, 0, 0, 0, false);
    }
    // 위: 물 주입구 마개(톱니 테) · 연결 고리
    addP(new THREE.CylinderGeometry(0.075, 0.08, 0.025, 24), 0, 0.81, 0);
    add(g, new THREE.CylinderGeometry(0.058, 0.058, 0.035, 18), L.flat(0x2a2a2a, 0.6), 0, 0.832, 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(g, roundBox(0.012, 0.03, 0.01, 0.003), L.flat(0x2a2a2a, 0.6), Math.cos(a) * 0.058, 0.832, Math.sin(a) * 0.058, 0, -a, 0, false); }
    for (const y of [0.18, 0.56]) addP(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 18), 0.64, y, 0);
    addP(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 18), -0.64, 0.37, 0);
    add(g, new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), L.flat(0x3d3f41, 0.5, 0.7), 0.64, 0.38, 0);
    add(g, new THREE.TorusGeometry(0.03, 0.008, 6, 12), L.flat(0x3d3f41, 0.5, 0.7), 0.64, 0.7, 0, Math.PI / 2);
    // 배수 마개 (아래 옆)
    add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.025, 14).rotateZ(Math.PI / 2), L.flat(0x2a2a2a, 0.6), 0.55, 0.2, 0, 0, Math.PI / 2, 0);
    return col(g, 0.6, 0.4, 0.25);
  };

  return { dumpster, sandbags, portacabin, ammoCrate, waterBarrier };
}
