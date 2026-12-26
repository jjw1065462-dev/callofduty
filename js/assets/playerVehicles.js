// Volume 2: 산업혁명 — 플레이어가 모는 공수 차량 모델 3종 + 공수 투하 장비(플랫폼 · 낙하산)
//   좌표: 원점 = 바닥 가운데, 앞 = +z, 위 = +y. 움직이는 부품(바퀴 · 핸들 · 포탑 · 포 · 기관총)은 따로 돌려줌
//   경량 공수 차량: 지붕 없는 4인승 공격 차량 — 굵은 롤 케이지 · 큰 험지 바퀴 · 앞 엔진 덮개 · 뒤 예비 바퀴
//   전술 공수 차량: 같은 차대, 뒤 오른쪽 좌석 자리에 회전 받침 + 중기관총(방패 · 탄약통) → 좌석 3 + 사수 1
//   경량 공수 전차: 알루미늄 차체 · 도로 바퀴 5쌍 · 낮고 넓은 포탑 · 짧고 굵은 주포 · 전차장 기관총 방패(셰리든 모티브)
import { facReady, canopySkin } from './facilitySkins.js';
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { roundBox } from './geo.js';
import { SKIN, jeepSkin, tankSkin, lightTankSkin, hmgSkin, bikeSkin } from './vehicleSkins.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const M = (color, r = 0.7, m = 0.3, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...o });
function add(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o;
}
const box = (p, w, h, d, m, x, y, z, rx, ry, rz) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
// 모서리 둥근 상자 (빛이 모서리에 맺힘)
const rbox = (p, w, h, d, r, m, x, y, z, rx, ry, rz) => add(p, roundBox(w, h, d, r, 2), m, x, y, z, rx, ry, rz);
const cyl = (p, r0, r1, h, m, x, y, z, rx, ry, rz, seg = 16) => add(p, new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, rx, ry, rz);
// 두 점 사이 관 (롤 케이지 · 서스펜션 팔)
function tube(p, a, b, r, m, seg = 10) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length();
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), m);
  o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  o.castShadow = o.receiveShadow = true; p.add(o); return o;
}
// 같은 재질끼리 합쳐 그리기 호출을 줄임 (움직이지 않는 직속 자식 메시만)
//   UV 는 실제 크기(1.6m = 1)로 상자 투영 → 도장 · 마모 무늬가 부품 크기와 상관없이 고르게 덮임
//   재질에 userData.grime 이 있으면 정점 색으로 아래쪽 흙 · 먼지 얼룩 (높이 grime.lo~hi 사이에서 옅어짐)
const _hash = (x, y, z) => { const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return h - Math.floor(h); };
const _mud = new THREE.Color(0x6e5f48), _dust = new THREE.Color(0x8c8068);   // 흙 · 먼지 색 (바탕색에 곱할 비율로 바꿔 씀 → 어두운 칠도 밝은 흙빛이 됨)
export function bake(group, oy = 0) {
  const by = new Map();
  for (const o of [...group.children]) {
    if (!o.isMesh || o.userData.keep) continue;
    o.updateMatrix();
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrix);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const P = g.attributes.position, N = g.attributes.normal, n = P.count, uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (ax >= ay && ax >= az) { uv[i * 2] = z / 1.6; uv[i * 2 + 1] = y / 1.6; } else if (ay >= az) { uv[i * 2] = x / 1.6; uv[i * 2 + 1] = z / 1.6; } else { uv[i * 2] = x / 1.6; uv[i * 2 + 1] = y / 1.6; }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const gr = o.material.userData.grime;
    if (gr) {
      const col = new Float32Array(n * 3), base = o.material.color;
      const rat = (t, ch) => Math.min(5, Math.max(0.2, t[ch] / Math.max(0.015, base[ch])));
      const mr = [rat(_mud, 'r'), rat(_mud, 'g'), rat(_mud, 'b')], dr = [rat(_dust, 'r'), rat(_dust, 'g'), rat(_dust, 'b')];
      for (let i = 0; i < n; i++) {
        const y = P.getY(i) + oy, up = Math.max(0, N.getY(i)), hz = _hash(P.getX(i), y, P.getZ(i));
        const k = Math.min(1, (1 - THREE.MathUtils.smoothstep(y, gr.lo, gr.hi)) * (0.7 + 0.6 * hz)) * (gr.k ?? 0.75);   // 아래일수록 흙
        const du = up * 0.35 * (gr.dust ?? 1) * (0.6 + 0.8 * hz);                                                       // 윗면엔 먼지
        for (let ch = 0; ch < 3; ch++) { let v = 1 + (mr[ch] - 1) * k; v += (dr[ch] - v) * du * (1 - k); col[i * 3 + ch] = v; }
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    if (!by.has(o.material)) by.set(o.material, []);
    by.get(o.material).push(g); group.remove(o);
  }
  for (const [m, gs] of by) { const mg = mergeGeometries(gs); if (!mg) continue; const mesh = new THREE.Mesh(mg, m); mesh.castShadow = mesh.receiveShadow = !m.transparent; group.add(mesh); }
  return group;
}

// 도장 마모 무늬 (흰 바탕에 곱해짐): 큰 얼룩 · 긁힘 · 세로 빗물 자국 · 칠 벗겨진 점 — 거칠기 그림도 같이
let _paintTex = null;
function paintTex() {
  if (_paintTex) return _paintTex;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const r = document.createElement('canvas'); r.width = r.height = S; const y = r.getContext('2d');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#eeeeee'; x.fillRect(0, 0, S, S); y.fillStyle = '#b4b4b4'; y.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {   // 큰 얼룩 (칠 색이 고르지 않음)
    const px = rnd() * S, py = rnd() * S, R = 10 + rnd() * 40, v = rnd() < 0.5 ? 255 : 200;
    const g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, `rgba(${v},${v},${v},.22)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2);
  }
  for (let i = 0; i < 40; i++) { const px = rnd() * S, py = rnd() * S * 0.7, L = 20 + rnd() * 70, g = x.createLinearGradient(0, py, 0, py + L); g.addColorStop(0, 'rgba(150,140,120,.0)'); g.addColorStop(0.3, 'rgba(150,140,120,.18)'); g.addColorStop(1, 'rgba(150,140,120,0)'); x.fillStyle = g; x.fillRect(px, py, 2 + rnd() * 4, L); }   // 빗물 · 흙물 자국
  x.lineCap = 'round';
  for (let i = 0; i < 90; i++) {   // 긁힘 (밝은 맨 금속) · 거칠기는 낮게
    const px = rnd() * S, py = rnd() * S, a = rnd() * Math.PI, L = 3 + rnd() * 18;
    x.strokeStyle = `rgba(255,255,250,${0.25 + rnd() * 0.35})`; x.lineWidth = 0.6 + rnd(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke();
    y.strokeStyle = 'rgba(60,60,60,.8)'; y.lineWidth = 1; y.beginPath(); y.moveTo(px, py); y.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); y.stroke();
  }
  for (let i = 0; i < 50; i++) { const px = rnd() * S, py = rnd() * S, R = 0.4 + rnd() * 1.2; x.fillStyle = `rgba(90,78,60,${0.2 + rnd() * 0.3})`; x.beginPath(); x.arc(px, py, R, 0, 7); x.fill(); }   // 칠 벗겨진 점 (녹 · 흙)
  const map = new THREE.CanvasTexture(c), rough = new THREE.CanvasTexture(r);
  for (const t of [map, rough]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  map.colorSpace = THREE.SRGBColorSpace;
  return (_paintTex = { map, rough });
}
// 도장 재질: 마모 무늬 + 흙 얼룩(정점 색)
function paintM(color, rough = 0.72, metal = 0.25, grime = { lo: 0.35, hi: 1.25 }) {
  const t = paintTex(), m = M(color, rough, metal, { map: t.map, roughnessMap: t.rough, vertexColors: true });
  m.userData.grime = grime; return m;
}
const grimeM = (m, g = { lo: 0.3, hi: 1.1 }) => { m.vertexColors = true; m.userData.grime = g; return m; };
// 스텐실 글자 판 (부대 표기 · 차량 번호): 투명 바탕 흰 글씨
function stencil(text, w, h, { color = '#d8d4c4', font = 'bold 84px Impact, "Arial Black", sans-serif', rot = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const x = c.getContext('2d');
  x.fillStyle = color; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.translate(c.width / 2, c.height / 2); x.rotate(rot); x.fillText(text, 0, 4);
  x.globalCompositeOperation = 'destination-out';   // 스텐실 끊김 + 벗겨짐
  for (let i = 0; i < 14; i++) { x.fillRect(-128 + Math.random() * 256, -64 + Math.random() * 128, 2 + Math.random() * 5, 1 + Math.random() * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.userData.keep = true; return m;
}
// 등 빛 번짐 (전조등 · 후미등): 더하기 섞기 스프라이트 — 실제 조명은 쓰지 않음 (조명 수가 바뀌면 셰이더를 다시 만들어 끊김)
let _glowTex = null;
function glow(color, size) {
  if (!_glowTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); _glowTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glowTex, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); s.userData.keep = true; return s;
}

// 험지 타이어: 둥근 옆면(회전체) + 깍두기 무늬 + 휠(구멍 6개) · 허브. 축 = x
function offroadWheel(r, w, mats) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const pts = [];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; pts.push(new THREE.Vector2(r - 0.07 + Math.cos(a) * 0.07, Math.sin(a) * w / 2)); }
  pts.unshift(new THREE.Vector2(r * 0.62, -w / 2 + 0.01)); pts.push(new THREE.Vector2(r * 0.62, w / 2 - 0.01));
  const tire = new THREE.LatheGeometry(pts, 28); tire.rotateZ(Math.PI / 2);
  add(spin, tire, mats.tire);
  const lug = new THREE.BoxGeometry(w * 0.42, 0.035, 0.09);
  for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const a = i / 22 * Math.PI * 2 + (s > 0 ? 0.14 : 0); const o = add(spin, lug, mats.tire, s * w * 0.22, Math.cos(a) * (r + 0.005), Math.sin(a) * (r + 0.005), a); o.rotation.set(-a, 0, 0); o.position.set(s * w * 0.22, Math.cos(a) * (r + 0.004), Math.sin(a) * (r + 0.004)); }
  cyl(spin, r * 0.6, r * 0.6, w * 0.82, mats.rim, 0, 0, 0, 0, 0, Math.PI / 2, 18);
  cyl(spin, r * 0.2, r * 0.24, w * 0.9, mats.dark, 0, 0, 0, 0, 0, Math.PI / 2, 12);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cyl(spin, 0.045, 0.045, w * 0.86, mats.dark, 0, Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, 0, 0, Math.PI / 2, 10); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; cyl(spin, 0.016, 0.016, w * 0.95, mats.metal, 0, Math.cos(a) * r * 0.15, Math.sin(a) * r * 0.15, 0, 0, Math.PI / 2, 6); }
  // 비드락 고리 + 볼트 16개 (바깥쪽) · 공기 주입구
  for (const s of [-1, 1]) { add(spin, new THREE.TorusGeometry(r * 0.6, 0.018, 6, 28), mats.rim, s * w * 0.41, 0, 0, 0, Math.PI / 2, 0);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cyl(spin, 0.011, 0.011, 0.03, mats.metal, s * w * 0.43, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, 0, 0, Math.PI / 2, 5); } }
  cyl(spin, 0.008, 0.008, 0.05, mats.metal, w * 0.42, r * 0.5, 0, 0, 0, Math.PI / 2, 5);
  bake(spin);
  return { g, spin };
}

// 좌석 (바구니형): 엉덩이 판 · 등판 · 머리 받침 · 옆 지지대
function seat(p, mats, x, y, z, tilt = 0.18) {
  box(p, 0.5, 0.12, 0.5, mats.fabric, x, y, z);
  box(p, 0.5, 0.62, 0.11, mats.fabric, x, y + 0.36, z - 0.27, -tilt);
  box(p, 0.3, 0.18, 0.1, mats.fabric, x, y + 0.78, z - 0.34, -tilt);
  for (const s of [-1, 1]) box(p, 0.06, 0.2, 0.46, mats.fabric, x + s * 0.24, y + 0.1, z);
  box(p, 0.42, 0.08, 0.42, mats.dark, x, y - 0.1, z);
}

// ───── 경량 · 전술 공수 차량 (공통 차대) ─────
//   kind 'lav' 4인승 / 'tav' 3인승 + 후방 중기관총
// 경량 오토바이 (실사 모델을 못 받으면 단순한 모양)
export function bikeModel() {
  if (SKIN.strat) return bikeSkin({ glow });
  const g = new THREE.Group(), body = new THREE.Group(), ol = M(0x4d5636, 0.6, 0.2), dk = M(0x1c1d1c, 0.8, 0.3); g.name = 'bike'; g.add(body);
  box(body, 0.22, 0.24, 0.5, ol, 0, 0.86, 0.12); box(body, 0.24, 0.1, 0.8, dk, 0, 0.88, -0.45); box(body, 0.26, 0.36, 0.42, dk, 0, 0.5, 0.05);
  const fork = new THREE.Group(); fork.position.set(0, 1.0, 0.37); body.add(fork); box(fork, 0.74, 0.03, 0.03, dk, 0, 0.08, 0); tube(fork, [0, 0.05, 0], [0, -0.62, 0.37], 0.03, dk);
  const wheel = (p, x, y, z) => { const w = new THREE.Group(); w.position.set(x, y, z); const t = add(w, new THREE.TorusGeometry(0.28, 0.055, 8, 20), dk, 0, 0, 0); t.rotation.y = Math.PI / 2; p.add(w); return w; };
  const fw = wheel(fork, 0, -0.6246, 0.3685), rw = wheel(g, 0, 0.323, -0.6443), m = M(0x332222, 0.5, 0);
  return { g, body, fork, wheels: [{ spin: fw, r: 0.334 }, { spin: rw, r: 0.32 }], gun: null, tailM: m, lampM: m, glows: { head: [], tail: [], bar: [] }, exhaust: null, dust: [new THREE.Vector3(0, 0.1, -0.85)] };
}
export function buggyModel(kind = 'lav') {
  if (SKIN.ready) return jeepSkin(kind, { glow, hmgMount: (g, x, z) => hmgMount(g, { cage: paintM(0x3c4130, 0.6, 0.4, { lo: 0.6, hi: 1.7, k: 0.5 }), dark: M(0x24261f, 0.8, 0.3), metal: M(0x7a7d74, 0.45, 0.75) }, x, z) });
  const g = new THREE.Group(); g.name = kind;
  const body = new THREE.Group(); g.add(body);   // 서스펜션 위로 기울어지는 차체
  const paint = paintM(kind === 'tav' ? 0x6e6849 : 0x5b6340), dark = grimeM(M(0x24261f, 0.85, 0.2)), cage = paintM(0x2d302a, 0.55, 0.5, { lo: 0.6, hi: 1.7, k: 0.55, dust: 0.6 });
  const metal = M(0x7a7d74, 0.45, 0.75), fabric = grimeM(M(0x3b352b, 0.95, 0), { lo: 0.6, hi: 1.2, k: 0.4 }), tire = grimeM(M(0x1b1b19, 0.92, 0.02), { lo: -0.6, hi: 0.7, k: 0.55, dust: 0 }), rim = grimeM(M(0x4a4d40, 0.55, 0.6), { lo: -0.5, hi: 0.5, k: 0.6, dust: 0 });
  const glass = M(0x6c7a78, 0.05, 0.6, { transparent: true, opacity: 0.28, depthWrite: false }), tan = paintM(0xa08a62, 0.8, 0.05), rubber = grimeM(M(0x161614, 0.9, 0.02));
  const lamp = M(0xfff4d0, 0.2, 0.1, { emissive: 0xffe6a0, emissiveIntensity: 0.9 }), tail = M(0x5a0a06, 0.3, 0.1, { emissive: 0xc01a10, emissiveIntensity: 0.6 });
  const mats = { paint, dark, cage, metal, fabric, tire, rim };
  const WR = 0.44, WW = 0.34, FZ = 1.42, RZ = -1.36, TX = 0.9;
  // 차대 · 바닥 · 밑판
  for (const s of [-1, 1]) box(body, 0.12, 0.14, 3.9, dark, s * 0.52, 0.56, 0.05);
  box(body, 1.5, 0.05, 3.5, dark, 0, 0.44, 0.05);
  box(body, 1.72, 0.08, 2.7, paint, 0, 0.64, -0.3);
  for (const s of [-1, 1]) {
    rbox(body, 0.08, 0.36, 2.5, 0.025, paint, s * 0.86, 0.82, -0.3);                   // 낮은 옆 문턱
    box(body, 0.09, 0.05, 2.5, cage, s * 0.87, 1.01, -0.3);
    box(body, 0.46, 0.05, 1.05, paint, s * TX, 0.98, FZ, 0.06);                         // 흙받기
    box(body, 0.46, 0.05, 0.95, paint, s * TX, 0.98, RZ, -0.04);
    box(body, 0.06, 0.22, 1.0, paint, s * (TX + 0.22), 0.88, FZ);
    box(body, 0.06, 0.22, 0.9, paint, s * (TX + 0.22), 0.88, RZ);
  }
  // 엔진 덮개 · 그릴 · 전조등 · 앞 범퍼와 덤불 막이
  rbox(body, 1.56, 0.34, 1.15, 0.05, paint, 0, 0.86, 1.56, -0.1);
  rbox(body, 1.5, 0.05, 1.1, 0.02, paint, 0, 1.04, 1.55, -0.1);
  for (let i = 0; i < 5; i++) box(body, 1.1, 0.02, 0.06, cage, 0, 1.07, 1.25 + i * 0.12, -0.1);   // 덮개 통풍 홈
  box(body, 1.32, 0.34, 0.06, dark, 0, 0.8, 2.15);
  for (let i = 0; i < 7; i++) box(body, 0.04, 0.3, 0.04, metal, -0.48 + i * 0.16, 0.8, 2.19);
  for (const s of [-1, 1]) { cyl(body, 0.1, 0.11, 0.08, cage, s * 0.6, 0.9, 2.17, Math.PI / 2, 0, 0, 16); add(body, new THREE.CircleGeometry(0.085, 16), lamp, s * 0.6, 0.9, 2.215); }
  box(body, 1.9, 0.14, 0.14, cage, 0, 0.56, 2.3);
  tube(body, [-0.7, 0.6, 2.32], [-0.6, 1.05, 2.26], 0.03, cage); tube(body, [0.7, 0.6, 2.32], [0.6, 1.05, 2.26], 0.03, cage);
  tube(body, [-0.6, 1.05, 2.26], [0.6, 1.05, 2.26], 0.03, cage); tube(body, [-0.25, 0.6, 2.33], [-0.25, 1.05, 2.27], 0.025, cage); tube(body, [0.25, 0.6, 2.33], [0.25, 1.05, 2.27], 0.025, cage);
  for (const s of [-1, 1]) box(body, 0.12, 0.08, 0.1, M(0xb8901e, 0.6), s * 0.82, 0.66, 2.35);   // 견인 고리
  // 계기판 · 접이식 앞유리 틀(유리 없음) · 핸들
  box(body, 1.5, 0.26, 0.3, dark, 0, 1.06, 0.92);
  box(body, 0.34, 0.12, 0.02, M(0x0e1410, 0.3, 0.1, { emissive: 0x1c3a20, emissiveIntensity: 0.6 }), -0.42, 1.12, 0.765);
  tube(body, [-0.78, 1.18, 1.0], [-0.76, 1.62, 0.9], 0.025, cage); tube(body, [0.78, 1.18, 1.0], [0.76, 1.62, 0.9], 0.025, cage);
  tube(body, [-0.76, 1.62, 0.9], [0.76, 1.62, 0.9], 0.025, cage); tube(body, [-0.77, 1.2, 0.99], [0.77, 1.2, 0.99], 0.02, cage);
  const wheel = new THREE.Group(); wheel.position.set(-0.42, 1.14, 0.62); wheel.rotation.x = -1.05; body.add(wheel);
  add(wheel, new THREE.TorusGeometry(0.17, 0.022, 8, 24), dark); box(wheel, 0.3, 0.03, 0.03, dark, 0, 0, 0); cyl(wheel, 0.03, 0.03, 0.2, dark, 0, -0.1, 0, 0, 0, 0, 8);
  tube(body, [-0.42, 1.0, 0.78], [-0.42, 1.1, 0.66], 0.025, dark);
  // 좌석
  seat(body, mats, -0.42, 0.78, 0.18); seat(body, mats, 0.42, 0.78, 0.18);
  if (kind === 'lav') { seat(body, mats, -0.42, 0.92, -0.9); seat(body, mats, 0.42, 0.92, -0.9); }
  else seat(body, mats, -0.42, 0.92, -0.9);
  box(body, 0.16, 0.22, 0.7, dark, 0, 0.78, 0.25);   // 가운데 콘솔 · 변속 레버
  cyl(body, 0.015, 0.015, 0.22, metal, 0, 0.98, 0.32, 0.3, 0, 0, 6);
  // 롤 케이지 (A 기둥 → 지붕 → 뒤 기둥 · 가운데 고리 · 대각)
  const TOP = 1.78;
  for (const s of [-1, 1]) {
    tube(body, [s * 0.8, 1.04, 0.95], [s * 0.76, TOP, 0.42], 0.045, cage);
    tube(body, [s * 0.76, TOP, 0.42], [s * 0.76, TOP, -1.42], 0.045, cage);
    tube(body, [s * 0.84, 0.98, -0.38], [s * 0.76, TOP, -0.38], 0.045, cage);
    tube(body, [s * 0.84, 0.98, -1.62], [s * 0.76, TOP, -1.42], 0.045, cage);
    tube(body, [s * 0.84, 1.0, -0.38], [s * 0.84, 1.0, -1.62], 0.035, cage);
    tube(body, [s * 0.84, 1.0, -1.0], [s * 0.76, TOP, -0.4], 0.03, cage);
  }
  for (const z of [0.42, -0.38, -1.42]) tube(body, [-0.76, TOP, z], [0.76, TOP, z], 0.045, cage);
  tube(body, [-0.76, TOP, -0.38], [0.76, TOP, 0.42], 0.03, cage);
  // 뒤: 짐칸 바닥 · 예비 바퀴 · 기름통 · 후미등 · 안테나 · 배기관
  box(body, 1.6, 0.06, 0.5, dark, 0, 0.9, -1.75);
  for (const s of [-1, 1]) { box(body, 0.14, 0.08, 0.04, tail, s * 0.72, 0.86, -2.0); }
  const spare = offroadWheel(0.4, 0.3, mats); spare.g.rotation.y = Math.PI / 2; spare.g.position.set(kind === 'tav' ? -0.45 : 0, 1.32, -2.05); body.add(spare.g);
  for (const s of [-1, 1]) if (kind === 'lav' || s < 0) { const jx = s * 0.97; box(body, 0.16, 0.36, 0.28, M(0x4b5530, 0.6, 0.3), jx, 1.14, -0.95); box(body, 0.05, 0.06, 0.08, metal, jx, 1.35, -0.88); }
  cyl(body, 0.008, 0.004, 2.1, dark, 0.78, 2.05, -1.55, 0, 0, 0, 5);
  cyl(body, 0.05, 0.05, 0.4, metal, -0.65, 0.5, -1.95, Math.PI / 2, 0, 0, 10);
  // ── 디테일 ──
  // 앞유리 (접어 올린 상태) + 와이퍼 · 사이드 미러
  box(body, 1.42, 0.38, 0.012, glass, 0, 1.41, 0.95, -0.21);
  for (const x of [-0.35, 0.35]) tube(body, [x, 1.23, 1.0], [x + 0.08, 1.5, 0.92], 0.008, dark, 5);
  for (const s of [-1, 1]) { tube(body, [s * 0.79, 1.3, 0.97], [s * 0.98, 1.36, 0.92], 0.012, cage, 6); rbox(body, 0.04, 0.13, 0.18, 0.015, dark, s * 1.0, 1.38, 0.9, 0, s * 0.25, 0); }
  // 앞 윈치 · 고리 · 범퍼 볼트
  cyl(body, 0.09, 0.09, 0.5, dark, 0, 0.66, 2.33, 0, 0, Math.PI / 2, 14); cyl(body, 0.1, 0.1, 0.03, metal, -0.26, 0.66, 2.33, 0, 0, Math.PI / 2, 14); cyl(body, 0.1, 0.1, 0.03, metal, 0.26, 0.66, 2.33, 0, 0, Math.PI / 2, 14);
  add(body, new THREE.TorusGeometry(0.035, 0.012, 6, 12), metal, 0, 0.62, 2.44, Math.PI / 2, 0, 0);
  for (let i = 0; i < 8; i++) cyl(body, 0.012, 0.012, 0.02, metal, -0.84 + i * 0.24, 0.56, 2.375, Math.PI / 2, 0, 0, 6);
  // 지붕 앞 등 막대 (네 개) · 그릴 테두리 · 앞 흙받이 고무
  box(body, 0.9, 0.06, 0.08, dark, 0, TOP + 0.08, 0.44);
  for (let i = 0; i < 4; i++) { cyl(body, 0.05, 0.055, 0.07, dark, -0.33 + i * 0.22, TOP + 0.1, 0.5, Math.PI / 2, 0, 0, 12); add(body, new THREE.CircleGeometry(0.042, 12), lamp, -0.33 + i * 0.22, TOP + 0.1, 0.536); }
  for (const s of [-1, 1]) { box(body, 0.3, 0.3, 0.012, rubber, s * TX, 0.62, RZ - 0.5); box(body, 0.06, 0.06, 1.05, rubber, s * (TX + 0.25), 0.99, FZ, 0.06); box(body, 0.06, 0.06, 0.95, rubber, s * (TX + 0.25), 0.99, RZ, -0.04); }
  // 차축 · 차동 기어 · 구동축 (밑)
  for (const z of [FZ, RZ]) { cyl(body, 0.05, 0.05, 1.6, dark, 0, WR, z, 0, 0, Math.PI / 2, 10); add(body, new THREE.SphereGeometry(0.15, 12, 8), dark, 0.1, WR, z); }
  cyl(body, 0.035, 0.035, FZ - RZ - 0.3, metal, 0.1, WR + 0.05, (FZ + RZ) / 2, Math.PI / 2, 0, 0, 8);
  cyl(body, 0.08, 0.08, 0.6, metal, -0.62, 0.48, -1.55, Math.PI / 2, 0, 0, 12);   // 소음기
  // 옆: 모래 탈출판(샌드 래더) · 삽 · 소화기 · 손잡이
  for (const s of [-1, 1]) {
    const sx = s * 0.93;
    if (s > 0 || kind === 'lav') { box(body, 0.03, 0.3, 1.1, M(0xc06a20, 0.7, 0.05), sx, 0.83, -0.95); for (let i = 0; i < 8; i++) box(body, 0.035, 0.24, 0.04, M(0x8a4a16, 0.8), sx, 0.83, -1.42 + i * 0.135); }
    tube(body, [s * 0.83, 1.2, 0.5], [s * 0.83, 1.2, 0.2], 0.014, metal, 6);   // 손잡이
  }
  box(body, 0.03, 0.06, 0.9, M(0x5a4a34, 0.9), -0.9, 1.14, -0.25); box(body, 0.03, 0.16, 0.22, metal, -0.9, 1.14, 0.25);   // 삽 (왼쪽 문턱)
  cyl(body, 0.06, 0.06, 0.34, M(0x9a1a12, 0.45, 0.3), 0.55, 0.98, 0.52, 0, 0, 0, 12);   // 소화기 (조수석 앞)
  // 짐: 더플백 · 탄약 상자 두 개 · 무전기 상자 · 끈
  if (kind === 'lav') { add(body, new THREE.CapsuleGeometry(0.17, 0.6, 4, 10), tan, 0.2, 1.1, -1.78, 0, 0, Math.PI / 2); for (let i = 0; i < 2; i++) rbox(body, 0.3, 0.2, 0.16, 0.015, paintM(0x4b5530, 0.6, 0.3), -0.45 + i * 0.33, 1.03, -1.85); }
  rbox(body, 0.34, 0.24, 0.2, 0.02, dark, -0.1, 1.05, 0.98);   // 무전기
  cyl(body, 0.012, 0.012, 0.3, metal, -0.15, 1.3, 0.98, 0, 0, 0, 5);
  // 부대 표기 스텐실 (덮개 양옆 · 뒤)
  for (const s of [-1, 1]) { const st = stencil(kind === 'tav' ? 'TF-09  T2' : 'TF-09  L1', 0.7, 0.16); st.position.set(s * 0.785, 0.9, 1.6); st.rotation.y = s * Math.PI / 2; st.rotation.x = 0; body.add(st); }
  { const st = stencil('◁ 09', 0.36, 0.14); st.position.set(0, 1.11, 1.95); st.rotation.x = -Math.PI / 2 - 0.1; body.add(st); }
  bake(body);
  // 등 빛 번짐 · 배기 위치 (주행 연출용)
  const glows = { head: [], tail: [], bar: [] };
  for (const s of [-1, 1]) { const h = glow(0xfff0c8, 0.9); h.position.set(s * 0.6, 0.9, 2.3); body.add(h); glows.head.push(h); const t = glow(0xff2a18, 0.5); t.position.set(s * 0.72, 0.86, -2.06); body.add(t); glows.tail.push(t); }
  for (let i = 0; i < 4; i++) { const b = glow(0xfff4d8, 0.5); b.position.set(-0.33 + i * 0.22, TOP + 0.1, 0.6); body.add(b); glows.bar.push(b); }
  const exhaust = new THREE.Object3D(); exhaust.position.set(-0.65, 0.5, -2.2); body.add(exhaust);
  // 바퀴 · 서스펜션 팔(차체와 따로 — 땅을 따라 위아래)
  const wheels = [];
  for (const [x, z, front] of [[-TX, FZ, 1], [TX, FZ, 1], [-TX, RZ, 0], [TX, RZ, 0]]) {
    const W = offroadWheel(WR, WW, mats); W.g.position.set(x, WR, z); g.add(W.g);
    const arm = new THREE.Group(); g.add(arm);
    tube(arm, [Math.sign(x) * 0.5, 0.56, z + 0.18], [x * 0.92, WR, z], 0.03, cage); tube(arm, [Math.sign(x) * 0.5, 0.56, z - 0.18], [x * 0.92, WR, z], 0.03, cage);
    tube(arm, [Math.sign(x) * 0.6, 1.0, z], [x * 0.85, WR + 0.08, z], 0.045, M(0xb8901e, 0.5, 0.5));   // 쇼크 업소버 (노랑)
    bake(arm);
    wheels.push({ ...W, x, z, front: !!front, arm, r: WR });
  }
  // 전술 공수 차량: 후방 회전 받침 + 중기관총
  let gun = null;
  if (kind === 'tav') gun = hmgMount(g, mats, 0.34, -1.22);
  return { g, body, wheels, steer: wheel, gun, tailM: tail, lampM: lamp, glows, exhaust, dust: [V(-TX, 0.1, RZ - 0.4), V(TX, 0.1, RZ - 0.4)] };
}

// 중기관총 (전술 공수 차량 뒤): 받침 기둥 → 회전 고리(yaw) → 요람(pitch) → 몸통 · 총열 · 손잡이 · 방패 · 탄약통
function hmgMount(g, mats, x, z) {
  const { cage, dark, metal } = mats, gunM = M(0x2a2b27, 0.45, 0.7), olive = paintM(0x4b5530, 0.6, 0.3, { lo: 1.0, hi: 2.2, k: 0.45 });
  const post = new THREE.Group(); g.add(post);
  cyl(post, 0.07, 0.09, 0.95, cage, x, 1.15, z, 0, 0, 0, 12);
  cyl(post, 0.22, 0.24, 0.06, dark, x, 0.68, z, 0, 0, 0, 16);
  tube(post, [x - 0.3, 0.68, z + 0.2], [x, 1.2, z], 0.03, cage); tube(post, [x + 0.3, 0.68, z + 0.2], [x, 1.2, z], 0.03, cage);
  box(post, 0.6, 0.05, 0.5, M(0x3a3c35, 0.8, 0.4), x, 0.7, z - 0.32);   // 사수 발판
  bake(post);
  const yaw = new THREE.Group(); yaw.position.set(x, 1.66, z); g.add(yaw);
  cyl(yaw, 0.09, 0.09, 0.08, dark, 0, -0.02, 0, 0, 0, 0, 14);
  box(yaw, 0.08, 0.24, 0.1, dark, -0.14, 0.08, 0); box(yaw, 0.08, 0.24, 0.1, dark, 0.14, 0.08, 0);   // 갈래 받침
  // 방패: 총열 양쪽 두 장 + 위 가로 판 (기관총과 같이 돎)
  for (const s of [-1, 1]) box(yaw, 0.32, 0.5, 0.025, olive, s * 0.22, 0.22, 0.42, 0, s * -0.12, 0);
  box(yaw, 0.76, 0.1, 0.025, olive, 0, 0.5, 0.43); for (const s of [-1, 1]) box(yaw, 0.03, 0.05, 0.44, dark, s * 0.16, 0.02, 0.22);   // 방패 받침 팔
  bake(yaw, 1.66);
  const pitch = new THREE.Group(); pitch.position.set(0, 0.16, 0); yaw.add(pitch);
  let mz = 1.46;
  if (SKIN.ready) mz = hmgSkin(pitch); else {
  box(pitch, 0.2, 0.2, 0.72, gunM, 0, 0, -0.05);                 // 몸통
  box(pitch, 0.21, 0.04, 0.5, dark, 0, 0.12, -0.02);              // 덮개
  cyl(pitch, 0.045, 0.045, 0.62, gunM, 0, 0, 0.62, Math.PI / 2, 0, 0, 12);   // 총열 덮개 (구멍 무늬)
  for (let i = 0; i < 6; i++) cyl(pitch, 0.048, 0.048, 0.02, dark, 0, 0, 0.38 + i * 0.09, Math.PI / 2, 0, 0, 12);
  cyl(pitch, 0.025, 0.025, 0.5, metal, 0, 0, 1.12, Math.PI / 2, 0, 0, 10);
  cyl(pitch, 0.04, 0.035, 0.1, dark, 0, 0, 1.4, Math.PI / 2, 0, 0, 10);   // 소염기
  box(pitch, 0.02, 0.06, 0.02, metal, 0, 0.13, 1.38);              // 가늠쇠
  for (const s of [-1, 1]) { cyl(pitch, 0.022, 0.022, 0.16, dark, s * 0.08, -0.02, -0.5, 0, 0, 0, 8); }   // 두 손잡이
  box(pitch, 0.22, 0.03, 0.04, dark, 0, 0.06, -0.48);
  }
  box(pitch, 0.16, 0.2, 0.3, olive, -0.2, -0.06, 0.0);            // 탄약통 (왼쪽)
  box(pitch, 0.12, 0.03, 0.12, M(0xb8901e, 0.4, 0.7), -0.1, 0.05, 0.02);   // 탄띠 들어가는 곳
  bake(pitch, 1.82);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, mz); pitch.add(muzzle);
  return { yaw, pitch, muzzle, eye: V(x, 2.08, z - 0.6) };
}

// ───── 경량 공수 전차 (셰리든 모티브) ─────
export function lightTankModel() {
  if (SKIN.ready) return SKIN.lt ? lightTankSkin({ glow }) : tankSkin({ glow });
  const g = new THREE.Group(); g.name = 'ltank';
  const hull = paintM(0x5d6443, 0.75, 0.3, { lo: 0.45, hi: 1.7, k: 0.7 }), dark = grimeM(M(0x23251f, 0.85, 0.25), { lo: 0.4, hi: 1.5 }), steel = grimeM(M(0x6b6e64, 0.55, 0.65), { lo: 0.2, hi: 1.2, k: 0.6 });
  const track = grimeM(M(0x24231f, 0.9, 0.45), { lo: -0.4, hi: 1.0, k: 0.6, dust: 0.3 }), rubber = grimeM(M(0x161614, 0.95, 0.05), { lo: -0.5, hi: 0.6, k: 0.5 }), metal = M(0x8a8c84, 0.4, 0.8);
  const tail = M(0x5a0a06, 0.3, 0.1, { emissive: 0xc01a10, emissiveIntensity: 0.6 }), lampM = M(0xfff4d0, 0.2, 0.1, { emissive: 0xffe6a0, emissiveIntensity: 0.7 });
  const L = 6.2, HW = 1.42;
  const body = new THREE.Group(); g.add(body);
  rbox(body, 2.3, 0.72, 5.7, 0.05, hull, 0, 0.78, -0.05);              // 아래 차체
  rbox(body, 2.84, 0.32, 5.5, 0.05, hull, 0, 1.28, -0.15);              // 위 차체 (궤도 위로 넓게)
  box(body, 2.8, 0.09, 1.35, hull, 0, 1.05, 2.86, -0.95);               // 경사 앞판
  box(body, 2.3, 0.5, 0.09, hull, 0, 0.55, 2.86, 0.6);                  // 아래 앞판
  box(body, 2.8, 0.36, 0.08, hull, 0, 1.12, -2.92);                     // 뒤판
  box(body, 2.3, 0.07, 1.7, dark, 0, 1.46, -2.0);                        // 엔진 덮개
  for (let i = 0; i < 8; i++) box(body, 1.9, 0.03, 0.06, steel, 0, 1.5, -2.7 + i * 0.2);
  for (const s of [-1, 1]) {
    box(body, 0.5, 0.26, 0.5, hull, s * 0.95, 1.55, -1.1);              // 공구함
    box(body, 0.18, 0.12, 0.08, lampM, s * 1.05, 1.42, 2.55);
    for (const z of [2.42, 2.68]) tube(body, [s * 0.92, 1.35, z], [s * 1.18, 1.35, z], 0.025, dark);   // 전조등 보호대
    tube(body, [s * 0.92, 1.35, 2.42], [s * 0.92, 1.55, 2.55], 0.02, dark); tube(body, [s * 1.18, 1.35, 2.42], [s * 1.18, 1.55, 2.55], 0.02, dark);
    box(body, 0.06, 0.45, 5.4, hull, s * 1.42, 1.0, -0.1);              // 옆 치마
  }
  box(body, 0.6, 0.1, 0.45, dark, -0.55, 1.47, 1.95);                    // 조종수 해치
  for (const x of [-0.75, -0.55, -0.35]) box(body, 0.12, 0.08, 0.06, M(0x10181a, 0.1, 0.4), x, 1.5, 2.18);   // 잠망경
  cyl(body, 0.06, 0.06, 0.4, steel, 0.9, 1.25, -2.98, Math.PI / 2, 0, 0, 10);   // 배기
  // 궤도: 경기장 모양 고리 판 + 바닥 무늬
  const trackShape = (z0, z1, rf, rb, yb) => {
    const s = new THREE.Shape(), q = new THREE.Path();
    s.absarc(z1 - rf, yb + rf, rf, -Math.PI / 2, Math.PI / 2, false); s.absarc(z0 + rb, yb + rb, rb, Math.PI / 2, Math.PI * 1.5, false); s.closePath();
    const t = 0.07; q.absarc(z1 - rf, yb + rf, rf - t, -Math.PI / 2, Math.PI / 2, false); q.absarc(z0 + rb, yb + rb, rb - t, Math.PI / 2, Math.PI * 1.5, false); q.closePath();
    s.holes.push(q); return s;
  };
  const tw = 0.5, wheels = [], tracks = [];
  for (const s of [-1, 1]) {
    const tg = new THREE.ExtrudeGeometry(trackShape(-2.95, 2.95, 0.34, 0.36, 0.0), { depth: tw, bevelEnabled: false, curveSegments: 10 });
    tg.rotateY(-Math.PI / 2); tg.translate(tw / 2, 0, 0);
    const tm = add(g, tg, track); tm.position.x = s * (HW - 0.23);
    tm.userData.keep = true;
    // 궤도 판(링크): 위 · 아래 줄을 따로 묶어서 달릴 때 흐르게 함 (아래는 뒤로, 위는 앞으로) · 판마다 가운데 안내 돌기
    const top = new THREE.Group(), bot = new THREE.Group(); g.add(top, bot);
    for (let i = 0; i < 27; i++) for (const [G, y, dy] of [[bot, 0.02, 1], [top, 0.705, -1]]) {
      box(G, tw + 0.02, 0.045, 0.12, track, s * (HW - 0.23), y, -2.66 + i * 0.205);
      box(G, 0.05, 0.06, 0.08, steel, s * (HW - 0.23), y + dy * 0.05, -2.66 + i * 0.205);
      for (const e of [-1, 1]) box(G, 0.03, 0.05, 0.03, steel, s * (HW - 0.23) + e * (tw / 2 - 0.02), y - dy * 0.03, -2.66 + i * 0.205);   // 핀 끝
    }
    bake(top); bake(bot); tracks.push({ top, bot });
    // 위 지지 롤러 2개
    for (const z of [-1.0, 1.0]) cyl(g, 0.1, 0.1, 0.3, steel, s * (HW - 0.23), 0.6, z, 0, 0, Math.PI / 2, 12);
    for (let i = 0; i < 5; i++) {   // 도로 바퀴 (고무 테 + 강철 원판)
      const W = new THREE.Group(); W.position.set(s * (HW - 0.23), 0.38, -2.05 + i * 0.98); g.add(W);
      cyl(W, 0.33, 0.33, 0.44, rubber, 0, 0, 0, 0, 0, Math.PI / 2, 20); cyl(W, 0.28, 0.28, 0.46, steel, 0, 0, 0, 0, 0, Math.PI / 2, 18); cyl(W, 0.09, 0.09, 0.5, dark, 0, 0, 0, 0, 0, Math.PI / 2, 10);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; cyl(W, 0.03, 0.03, 0.48, dark, 0, Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0, 0, Math.PI / 2, 6); }
      bake(W); wheels.push({ spin: W, r: 0.33 });
    }
    // 뒤 구동륜(톱니) · 앞 유동륜
    const SP = new THREE.Group(); SP.position.set(s * (HW - 0.23), 0.36, -2.58); g.add(SP);
    cyl(SP, 0.3, 0.3, 0.32, steel, 0, 0, 0, 0, 0, Math.PI / 2, 18);
    for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; box(SP, 0.3, 0.07, 0.06, steel, 0, Math.cos(a) * 0.32, Math.sin(a) * 0.32, -a); }
    bake(SP); wheels.push({ spin: SP, r: 0.33 });
    const ID = new THREE.Group(); ID.position.set(s * (HW - 0.23), 0.34, 2.6); g.add(ID);
    cyl(ID, 0.27, 0.27, 0.4, steel, 0, 0, 0, 0, 0, Math.PI / 2, 18); cyl(ID, 0.1, 0.1, 0.44, dark, 0, 0, 0, 0, 0, Math.PI / 2, 10);
    bake(ID); wheels.push({ spin: ID, r: 0.3 });
  }
  // ── 디테일 ──
  // 경사 앞판: 예비 궤도 링크 줄 · 볼트 · 견인 고리 · 견인 케이블(옆) · 뒤 기름통 · 후미등 · 손잡이
  for (let i = 0; i < 6; i++) { box(body, 0.5, 0.05, 0.12, track, -0.55 + (i % 2) * 1.1 - (i % 2 ? 0 : 0), 1.12 + Math.floor(i / 2) * 0.1, 2.72 - Math.floor(i / 2) * 0.14, -0.95); }
  for (let i = 0; i < 10; i++) cyl(body, 0.02, 0.02, 0.03, metal, -1.2 + i * 0.267, 0.95, 3.0, -0.95 + Math.PI / 2, 0, 0, 6);
  for (const s of [-1, 1]) {
    add(body, new THREE.TorusGeometry(0.08, 0.025, 6, 14), metal, s * 0.85, 0.6, 2.95, 0, Math.PI / 2, 0); add(body, new THREE.TorusGeometry(0.08, 0.025, 6, 14), metal, s * 0.85, 0.75, -3.0, 0, Math.PI / 2, 0);
    tube(body, [s * 1.46, 1.36, 2.1], [s * 1.46, 1.36, -2.4], 0.022, M(0x3a3a36, 0.6, 0.7), 6);   // 견인 케이블
    for (const z of [2.1, -2.4]) add(body, new THREE.TorusGeometry(0.06, 0.02, 6, 10), metal, s * 1.46, 1.36, z, 0, Math.PI / 2, 0);
    for (let k = 0; k < 2; k++) rbox(body, 0.16, 0.36, 0.3, 0.02, paintM(0x4b5530, 0.6, 0.3), s * (0.55 + k * 0.2), 1.42, -2.98);   // 기름통
    box(body, 0.12, 0.1, 0.04, tail, s * 1.25, 1.28, -2.97);
    for (const z of [0.6, -0.4]) tube(body, [s * 1.3, 1.45, z], [s * 1.3, 1.45, z - 0.35], 0.016, metal, 6);   // 올라타는 손잡이
    for (let i = 0; i < 4; i++) box(body, 0.02, 0.4, 0.03, hull, s * 1.455, 1.0, -2.4 + i * 1.6);   // 옆 치마 이음매
  }
  { const st = stencil('TF-09', 0.62, 0.2); st.position.set(0.62, 0.92, 2.93); st.rotation.x = -0.95 + Math.PI / 2 - Math.PI / 2; body.add(st); }
  bake(body);
  // 포탑: 낮고 넓은 몸통 + 경사 앞 · 옆 + 뒤 바구니 + 전차장 기관총 방패
  const turret = new THREE.Group(); turret.position.set(0, 1.44, 0.15); g.add(turret);
  box(turret, 2.1, 0.55, 2.2, hull, 0, 0.3, 0);
  box(turret, 2.0, 0.08, 0.95, hull, 0, 0.42, 1.22, -0.5);
  for (const s of [-1, 1]) box(turret, 0.08, 0.5, 2.1, hull, s * 1.1, 0.28, 0.05, 0, 0, s * 0.25);
  box(turret, 1.85, 0.42, 0.85, hull, 0, 0.3, -1.45);                      // 뒤 바구니
  for (let i = 0; i < 4; i++) tube(turret, [-0.9, 0.56, -1.05 - i * 0.25], [0.9, 0.56, -1.05 - i * 0.25], 0.018, dark);
  box(turret, 0.9, 0.3, 0.6, M(0x4e5332, 0.9, 0.05), 0.2, 0.68, -1.45);   // 짐 (방수포 뭉치)
  box(turret, 0.55, 0.45, 0.4, dark, -0.78, 0.78, 0.75);                     // 탐조등 상자
  add(turret, new THREE.CircleGeometry(0.17, 20), M(0x9fb0b8, 0.05, 0.9), -0.78, 0.78, 0.952);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cyl(turret, 0.05, 0.05, 0.26, dark, s * (0.92 + i * 0.05), 0.5 + (i % 2) * 0.1, 0.95, Math.PI / 2 - 0.5, 0, 0, 8);   // 연막탄 발사기
  cyl(turret, 0.01, 0.006, 2.2, dark, -0.85, 1.6, -1.6, 0, 0, 0, 5);           // 안테나
  // 전차장 큐폴라 + 기관총 + 방패 (돌지 않음)
  cyl(turret, 0.42, 0.44, 0.22, hull, 0.55, 0.68, -0.45, 0, 0, 0, 18);
  cyl(turret, 0.36, 0.36, 0.06, dark, 0.55, 0.8, -0.45, 0, 0, 0, 18);
  box(turret, 0.95, 0.5, 0.03, hull, 0.55, 1.08, -0.02, -0.08);               // 방패 앞
  for (const s of [-1, 1]) box(turret, 0.03, 0.42, 0.6, hull, 0.55 + s * 0.48, 1.03, -0.3, 0, s * 0.35, 0);
  cyl(turret, 0.03, 0.03, 0.9, steel, 0.55, 1.05, 0.25, Math.PI / 2, 0, 0, 8);
  box(turret, 0.12, 0.14, 0.4, dark, 0.55, 1.05, -0.25);
  // 큐폴라 관측창 6 · 포수 잠망경 · 손잡이 난간 · 바구니 기둥 · 포탑 번호
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(turret, 0.12, 0.08, 0.05, M(0x10181a, 0.1, 0.5), 0.55 + Math.sin(a) * 0.4, 0.74, -0.45 + Math.cos(a) * 0.4, 0, a, 0); }
  rbox(turret, 0.26, 0.16, 0.22, 0.02, dark, -0.45, 0.62, 0.6); box(turret, 0.2, 0.08, 0.02, M(0x10181a, 0.1, 0.5), -0.45, 0.64, 0.715);
  for (const s of [-1, 1]) { tube(turret, [s * 1.0, 0.6, 0.6], [s * 1.0, 0.6, -0.6], 0.016, metal, 6); for (const z of [0.6, -0.6]) tube(turret, [s * 1.0, 0.6, z], [s * 0.96, 0.5, z], 0.016, metal, 6); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) tube(turret, [s * 0.92, 0.5, -1.05 - i * 0.2], [s * 0.92, 0.75, -1.05 - i * 0.2], 0.015, dark, 5);
  tube(turret, [-0.92, 0.75, -1.05], [-0.92, 0.75, -1.85], 0.015, dark, 5); tube(turret, [0.92, 0.75, -1.05], [0.92, 0.75, -1.85], 0.015, dark, 5); tube(turret, [-0.92, 0.75, -1.85], [0.92, 0.75, -1.85], 0.015, dark, 5);
  for (const s of [-1, 1]) { const st = stencil('21', 0.42, 0.3); st.position.set(s * 1.135, 0.32, -0.2); st.rotation.set(0, s * Math.PI / 2, -s * 0.25); turret.add(st); }
  bake(turret, 1.44);
  // 포 (상하): 포방패 + 짧고 굵은 포신 + 열 덮개 띠 + 동축 기관총
  const gun = new THREE.Group(); gun.position.set(0, 0.32, 1.1); turret.add(gun);
  box(gun, 0.95, 0.6, 0.38, hull, 0, 0, 0.15);
  for (const s of [-1, 1]) box(gun, 0.1, 0.5, 0.3, dark, s * 0.52, 0, 0.05);
  cyl(gun, 0.15, 0.17, 0.4, steel, 0, 0, 0.5, Math.PI / 2, 0, 0, 18);
  cyl(gun, 0.115, 0.125, 2.0, M(0x565c3e, 0.7, 0.35), 0, 0, 1.6, Math.PI / 2, 0, 0, 18);
  for (const z of [0.95, 1.55, 2.15]) cyl(gun, 0.13, 0.13, 0.05, dark, 0, 0, z, Math.PI / 2, 0, 0, 18);
  cyl(gun, 0.14, 0.13, 0.16, steel, 0, 0, 2.62, Math.PI / 2, 0, 0, 18);
  add(gun, new THREE.CircleGeometry(0.085, 16), M(0x050505, 1, 0), 0, 0, 2.705);
  cyl(gun, 0.03, 0.03, 0.5, dark, 0.32, -0.06, 0.45, Math.PI / 2, 0, 0, 8);   // 동축 기관총
  { const cv = add(gun, new THREE.SphereGeometry(0.36, 16, 10), grimeM(M(0x4e5332, 0.95, 0), { lo: 1.2, hi: 2.4, k: 0.5 }), 0, 0, 0.42); cv.scale.set(1.05, 0.8, 0.55); }   // 포방패 방수포 덮개
  cyl(gun, 0.16, 0.16, 0.42, M(0x565c3e, 0.7, 0.35), 0, 0, 1.25, Math.PI / 2, 0, 0, 18);   // 배연기
  bake(gun, 1.76);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, 2.75); gun.add(muzzle);
  const coax = new THREE.Object3D(); coax.position.set(0.32, -0.06, 0.72); gun.add(coax);
  const glows = { head: [], tail: [], bar: [] };
  for (const s of [-1, 1]) { const h = glow(0xfff0c8, 1.0); h.position.set(s * 1.05, 1.42, 2.62); body.add(h); glows.head.push(h); const t = glow(0xff2a18, 0.5); t.position.set(s * 1.25, 1.28, -3.0); body.add(t); glows.tail.push(t); }
  const exhaust = new THREE.Object3D(); exhaust.position.set(0.9, 1.25, -3.2); body.add(exhaust);
  return { g, body, wheels, turret, gun, muzzle, coax, tracks, tailM: tail, lampM, glows, exhaust, dust: [V(-(HW - 0.23), 0.1, -3.0), V(HW - 0.23, 0.1, -3.0)] };
}

// ───── 공수 투하 장비: 플랫폼(알루미늄 판 + 충격 흡수 벌집 판 + 묶음 끈) · 주 낙하산 · 추출 낙하산 ─────
export function platformModel(len, wid) {
  const g = new THREE.Group();
  const al = M(0x8d9188, 0.45, 0.7), honey = M(0xc9b27a, 0.9, 0.02), strap = M(0x3a4a2a, 0.9, 0), dark = M(0x2a2b28, 0.8, 0.3);
  box(g, wid, 0.08, len, al, 0, 0.22, 0);
  for (let i = 0; i < Math.round(len / 0.6); i++) box(g, wid + 0.04, 0.05, 0.05, dark, 0, 0.21, -len / 2 + 0.3 + i * 0.6);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) box(g, wid * 0.42, 0.16, len / 4.6, honey, (k - 0.5) * wid * 0.48, 0.09, -len / 2 + len / 8 + i * len / 4);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(g, 0.08, 0.06, 0.12, dark, s * wid / 2, 0.28, -len / 2 + 0.5 + i * (len - 1) / 3);   // 끈 고리
  bake(g);
  const straps = new THREE.Group(); g.add(straps);
  return { g, strap, straps };
}
// 둥근 화물 낙하산: 반구 덮개(띠 색 번갈아) + 꼭대기 구멍 + 줄(덮개 가장자리 → 아래 한 점)
export function canopyModel(D = 12, lineLen = 14, colors = [0x5a6040, 0x7a7552]) {
  if (facReady()) return canopySkin(D, lineLen);
  const g = new THREE.Group(), R = D / 2, GORES = 16;
  const canopy = new THREE.Group(); canopy.position.y = lineLen; g.add(canopy);
  for (let i = 0; i < GORES; i++) {
    const geo = new THREE.SphereGeometry(R, 3, 10, i / GORES * Math.PI * 2, Math.PI * 2 / GORES, 0.06, Math.PI * 0.46);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colors[i % 2], roughness: 0.95, side: THREE.DoubleSide }));
    m.scale.y = 0.62; m.castShadow = true; canopy.add(m);
  }
  const pts = [];
  for (let i = 0; i < GORES; i++) { const a = i / GORES * Math.PI * 2, rr = R * Math.sin(Math.PI * 0.52); pts.push(0, 0, 0, Math.cos(a) * rr, lineLen + R * Math.cos(Math.PI * 0.52) * 0.62, Math.sin(a) * rr); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2a22, transparent: true, opacity: 0.8 })); g.add(lines);
  return { g, canopy, lines, R, lineLen };
}

// 탑승한 대원 (3인칭 운전석 · 전차 포수일 때만 보임): 원점 = 눈 높이
export function crewFigure() {
  const g = new THREE.Group();
  const cloth = M(0x4d5238, 0.9, 0), vest = M(0x3a3d2c, 0.85, 0.05), skin = M(0xb98a6a, 0.7, 0), helm = M(0x4a4f36, 0.6, 0.2), glove = M(0x26261f, 0.8, 0);
  box(g, 0.42, 0.52, 0.26, cloth, 0, -0.42, -0.02);
  box(g, 0.46, 0.36, 0.3, vest, 0, -0.36, -0.02);
  add(g, new THREE.SphereGeometry(0.1, 14, 10), skin, 0, -0.04, 0.01);
  const hm = add(g, new THREE.SphereGeometry(0.128, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), helm, 0, -0.01, 0); hm.scale.set(1, 0.95, 1.08);
  box(g, 0.2, 0.05, 0.03, M(0x111111, 0.2, 0.3), 0, -0.02, 0.1);   // 고글
  for (const s of [-1, 1]) {
    tube(g, [s * 0.23, -0.22, 0], [s * 0.2, -0.42, 0.22], 0.055, cloth);
    tube(g, [s * 0.2, -0.42, 0.22], [s * 0.16, -0.36, 0.42], 0.048, cloth);
    add(g, new THREE.SphereGeometry(0.05, 10, 8), glove, s * 0.16, -0.36, 0.44);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
