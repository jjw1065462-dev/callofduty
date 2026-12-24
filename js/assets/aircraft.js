// 항공기 모델: 수송기(화물칸 포함) · 다목적 헬기 · 전투기
//   곡면 동체(단면을 이어 붙인 관) · 날개(대칭 날개 단면) · 캔버스로 그린 도장(패널 라인·리벳·때·글씨)
//   앞 = +z. 각 함수가 돌려주는 이름(g, rotor, tail …)은 insertion.js · strike.js 가 그대로 씀
import * as THREE from 'three';
import { LITE } from '../settings.js';
import { SKIN } from './vehicleSkins.js';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.15, ...o });
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const box = (g, w, h, d, m, x, y, z, rx, ry, rz) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
const cyl = (g, r0, r1, h, m, x, y, z, rx, ry, rz, seg = 12) => add(g, new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, rx, ry, rz);

// ───── 관 (동체): 단면 [{z, y, rx, ry, x?, p?}] 를 z 순서로 이어 붙임 ─────
//   각도 a: 0 = 바닥, π/2 = 오른쪽(+x), π = 위. p > 2 이면 각진 단면(초타원)
//   uv: u = 둘레(a0→a1), v = 길이(첫 단면 0 → 끝 1)
export function tube(secs, seg = 24, a0 = 0, a1 = Math.PI * 2) {
  secs = [...secs].sort((a, b) => a.z - b.z);
  const pos = [], uv = [], idx = [], z0 = secs[0].z, zl = secs[secs.length - 1].z - z0 || 1;
  for (const s of secs) for (let j = 0; j <= seg; j++) {
    const a = a0 + (a1 - a0) * j / seg, c = Math.sin(a), d = -Math.cos(a), e = 2 / (s.p || 2);
    pos.push((s.x || 0) + s.rx * Math.sign(c) * Math.abs(c) ** e, s.y + s.ry * Math.sign(d) * Math.abs(d) ** e, s.z);
    uv.push(j / seg, (s.z - z0) / zl);
  }
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ───── 날개: 뿌리(x 0) → 끝(x span). 시위는 z (앞전 +z), 두께는 대칭 날개 단면 ─────
export function wing(span, c0, c1, sweep, t0 = 0.12, t1 = 0.1, dihedral = 0, n = 9) {
  const prof = [];   // 위쪽 앞→뒤, 아래쪽 뒤→앞
  for (let i = 0; i <= n; i++) { const x = (1 - Math.cos(i / n * Math.PI)) / 2; prof.push([x, 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4)]); }
  const ring = [...prof.map(([x, y]) => [x, y]), ...prof.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
  const m = ring.length, pos = [], uv = [], idx = [];
  for (const [k, X, c, t, zOff, yOff] of [[0, 0, c0, t0, 0, 0], [1, span, c1, t1, -sweep, dihedral]]) {
    ring.forEach(([x, y], j) => { pos.push(X, yOff + y * t * c, zOff - x * c); uv.push(k, j / m); });
  }
  for (let j = 0; j < m; j++) { const a = j, b = (j + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
  const tip = pos.length / 3; pos.push(span, dihedral, -sweep - c1 * 0.45); uv.push(1, 0.5);
  for (let j = 0; j < m; j++) idx.push(m + j, tip, m + (j + 1) % m);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// 좌우 한 쌍 (왼쪽은 거울)
function wings(g, geo, m, x, y, z) { add(g, geo, m, x, y, z); const L = add(g, geo, m, -x, y, z); L.scale.x = -1; }

// ───── 도장 텍스처 ─────
let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
//   W(둘레) × H(길이) 캔버스. panel: [둘레 칸 수, 길이 칸 수]. draw(c, W, H) 로 글씨·창문 등 추가
function skin(W, H, base, { panel = [8, 10], dirt = 0.5, draw = null, camo = null } = {}) {
  if (LITE) { W = Math.round(W / 2); H = Math.round(H / 2); }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const k = W / 1024;
  c.fillStyle = base; c.fillRect(0, 0, W, H);
  if (camo) for (let i = 0; i < 26; i++) {   // 큰 얼룩 위장
    c.fillStyle = camo[i % camo.length]; c.beginPath();
    const x = rnd() * W, y = rnd() * H, r = (60 + rnd() * 140) * k;
    for (let a = 0; a < 6.28; a += 0.5) { const rr = r * (0.6 + rnd() * 0.6); c.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr); }
    c.fill();
  }
  // 칸마다 조금씩 다른 색 (갈아 끼운 판)
  const pw = W / panel[0], ph = H / panel[1];
  for (let i = 0; i < panel[0]; i++) for (let j = 0; j < panel[1]; j++) {
    const off = (j % 2) * pw * 0.5;
    c.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.02 + rnd() * 0.05})`; c.fillRect(i * pw + off, j * ph, pw, ph);
  }
  // 얼룩 · 때 (길이 방향으로 흐른 자국)
  for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(0,0,0,${0.02 + rnd() * 0.05})`; const x = rnd() * W, y = rnd() * H; c.fillRect(x, y, (1 + rnd() * 3) * k, (20 + rnd() * 140) * k); }
  for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + rnd() * 0.05})`; c.fillRect(rnd() * W, rnd() * H, 2 * k, 2 * k); }
  // 패널 라인 (어두운 홈 + 밝은 모서리) · 리벳
  c.lineWidth = Math.max(1, 2 * k);
  for (let j = 0; j <= panel[1]; j++) {
    const y = j * ph; c.strokeStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(0, y + 2 * k); c.lineTo(W, y + 2 * k); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < W; x += 9 * k) c.fillRect(x, y + 5 * k, 2 * k, 2 * k);
  }
  for (let j = 0; j < panel[1]; j++) for (let i = 0; i <= panel[0]; i++) {
    const x = i * pw + (j % 2) * pw * 0.5; c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.moveTo(x, j * ph); c.lineTo(x, (j + 1) * ph); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.3)'; for (let y = j * ph; y < (j + 1) * ph; y += 9 * k) c.fillRect(x + 5 * k, y, 2 * k, 2 * k);
  }
  if (draw) draw(c, W, H, k);
  if (dirt) { const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, `rgba(0,0,0,${0.35 * dirt})`); gr.addColorStop(0.2, 'rgba(0,0,0,0)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${0.35 * dirt})`); c.fillStyle = gr; c.fillRect(0, 0, W, H); }   // 배 쪽(바닥)은 더 지저분
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// 동체 옆면에 길이 방향 글씨 (u: 둘레 위치 0.25 = 오른쪽, 0.75 = 왼쪽, v: 길이 0~1)
function sideText(c, W, H, k, text, u, v, size, color = 'rgba(230,230,220,.8)', font = '900') {
  for (const [uu, rot] of [[u, Math.PI / 2], [1 - u, -Math.PI / 2]]) {
    c.save(); c.translate(uu * W, (1 - v) * H); c.rotate(rot);
    c.font = `${font} ${size * k}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(text, 0, 0); c.restore();
  }
}
// 둥근 부대 표지 (원 + 갈매기): 가상의 TF-09 표지
function emblem(c, x, y, r, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = 'rgba(40,44,38,.9)'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.strokeStyle = 'rgba(210,200,160,.85)'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(0, 0, r * 0.86, 0, 7); c.stroke();
  c.lineWidth = r * 0.2; c.beginPath(); c.moveTo(-r * 0.5, r * 0.05); c.lineTo(0, -r * 0.4); c.lineTo(r * 0.5, r * 0.05); c.stroke();
  c.beginPath(); c.moveTo(-r * 0.5, r * 0.42); c.lineTo(0, 0); c.lineTo(r * 0.5, r * 0.42); c.stroke();
  c.restore();
}
// 프로펠러·회전날개 흐림 원판
function blurTex(blades = 4, dark = false) {
  const S = LITE ? 128 : 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  const g = c.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(40,40,40,.0)'); g.addColorStop(0.15, 'rgba(40,40,40,.5)'); g.addColorStop(0.9, 'rgba(60,60,60,.35)'); g.addColorStop(0.97, 'rgba(200,200,190,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  c.translate(S / 2, S / 2);
  for (let i = 0; i < blades; i++) { c.rotate(Math.PI * 2 / blades); const gr = c.createLinearGradient(0, 0, 0, -S / 2); gr.addColorStop(0, 'rgba(20,20,20,.0)'); gr.addColorStop(1, `rgba(${dark ? '20,20,20' : '30,30,30'},.35)`); c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, S / 2, -Math.PI / 2 - 0.25, -Math.PI / 2 + 0.05); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const disc = (r, tex, o = 0.55) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false })); return m; };
// 패널 무늬 재질 (텍스처를 색·요철에 같이)
const skinMat = (tex, o = {}) => mat(0xffffff, { map: tex, bumpMap: tex, bumpScale: 0.6, roughness: 0.62, metalness: 0.3, ...o });
const noShadow = (g) => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); return g; };


// ───── 화물칸 재질: 조명을 정점에 구워 넣은 단순 재질 (실내등 색 · 신호등 색은 uniform 으로 바꿈) ─────
function holdKit() {
  const U = { uLampC: { value: new THREE.Color(1.0, 0.2, 0.13) }, uJumpC: { value: new THREE.Color(1, 0.12, 0.08) } };
  const M = (color, map = null, o = {}) => {
    const m = new THREE.MeshBasicMaterial({ color, map, vertexColors: true, ...o });
    m.userData.hold = true;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute vec2 aL; varying vec2 vL;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n  vL = aL;');
      sh.fragmentShader = 'uniform vec3 uLampC, uJumpC; varying vec2 vL;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb + vL.x * uLampC + vL.y * uJumpC;');
    };
    m.customProgramCacheKey = () => 'cargoHold';
    return m;
  };
  return { U, M };
}
// 정점마다: 천장등(거리 감쇠 · 면 방향) + 신호등 + 뒷문 쪽 바깥 빛(주황) + 바닥·의자 밑 그늘
function bakeHold(root, { lamps, jumps, z0 }) {
  root.updateMatrixWorld(true);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), l = new THREE.Vector3(), nm = new THREE.Matrix3();
  const term = (L, two) => { let s = 0; for (const [x, y, z, k] of L) { l.set(x - p.x, y - p.y, z - p.z); const d = l.length(); l.divideScalar(d || 1); let c = n.dot(l); if (two) c = Math.abs(c); s += k / (1 + (d / 1.5) ** 2) * (0.3 + 0.7 * Math.max(0, c)); } return s; };
  root.traverse(o => {
    if (!o.isMesh || !o.material.userData.hold) return;
    const geo = o.geometry, P = geo.attributes.position, N = geo.attributes.normal, cnt = P.count, two = !!o.userData.two;
    const col = new Float32Array(cnt * 3), aL = new Float32Array(cnt * 2);
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < cnt; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      let ao = 0.45 + 0.55 * Math.min(1, Math.max(0, p.y / 0.9));
      if (p.y < 0.46 && Math.abs(p.x) > 1.08) ao *= 0.45;                       // 의자 밑
      if (Math.abs(p.x) > 1.5 && p.y < 0.3) ao *= 0.7;                          // 벽과 바닥 사이 구석
      const out = Math.min(1, Math.max(0, (z0 + 1.8 - p.z) / 5)) ** 1.6 * (0.55 + 0.45 * Math.max(0, -n.z, n.y));
      col[i * 3] = 0.05 + out * 0.6; col[i * 3 + 1] = 0.045 + out * 0.42; col[i * 3 + 2] = 0.05 + out * 0.32;
      for (let k = 0; k < 3; k++) col[i * 3 + k] *= ao;
      aL[i * 2] = term(lamps, two) * ao * 0.75; aL[i * 2 + 1] = term(jumps, two) * ao;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aL', new THREE.BufferAttribute(aL, 2));
  });
}
function canvasTex(W, H, draw) {
  const cv = document.createElement('canvas'); cv.width = LITE ? W / 2 : W; cv.height = LITE ? H / 2 : H; const c = cv.getContext('2d');
  if (LITE) c.scale(0.5, 0.5);
  draw(c, W, H);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ═════ 수송기 (화물칸 바닥 y 0, 뒷문 경첩 z -6.5, 플레이어는 z -3.6 에서 뒤(-z)를 봄) ═════
export function planeModel() {
  seed = 11;
  const g = new THREE.Group();
  const CY = 1.3, R = 2.35, RI = 2.15, z0 = -6.5, zf = 7.5, H = 2.7;
  // 동체 단면: 꼬리(-15.3) → 뒷문(-6.5) → 몸통 → 기수(12.6)
  const tail = [{ z: -15.3, y: 3.45, rx: 0.12, ry: 0.1 }, { z: -14.6, y: 3.35, rx: 0.55, ry: 0.42 }, { z: -12, y: 2.95, rx: 1.35, ry: 0.95 }, { z: -9.2, y: 2.05, rx: 2.0, ry: 1.6 }, { z: -7.6, y: 1.55, rx: 2.25, ry: 2.1 }, { z: z0, y: CY, rx: R, ry: R }];
  const body = [{ z: z0, y: CY, rx: R, ry: R, p: 2.2 }, { z: zf, y: CY, rx: R, ry: R, p: 2.2 }];
  const nose = [{ z: zf, y: CY, rx: R, ry: R, p: 2.2 }, { z: 9.2, y: 1.42, rx: 2.22, ry: 2.18 }, { z: 10.6, y: 1.62, rx: 1.85, ry: 1.72 }, { z: 11.6, y: 1.85, rx: 1.3, ry: 1.12 }, { z: 12.3, y: 2.0, rx: 0.65, ry: 0.55 }, { z: 12.6, y: 2.05, rx: 0.08, ry: 0.08 }];
  const all = [...tail.slice(0, -1), ...body, ...nose.slice(1)];
  const zMin = all[0].z, zLen = all[all.length - 1].z - zMin, vz = (z) => (z - zMin) / zLen;
  const aCut = Math.acos(CY / R);
  const props = []; let beacon;
  if (SKIN.ready) {   // 바깥: 실사 수송기 (뒷문이 열린 모델) · 안쪽 화물칸은 아래에서 그대로 만듦
    const K = 1.18, OY = -2.3, OZ = 1.6, bt = blurTex(6); SKIN.part(g, 'mil/plane', 0, OY, OZ, 0, K);
    for (const sx of [-1, 1]) { const d = disc(3.05, bt, 0.42); d.position.set(sx * 5.289 * K, 4.288 * K + OY, 6.906 * K + OZ + 0.1); g.add(d); props.push(d); }
    add(g, new THREE.SphereGeometry(0.12, 8, 6), glow(0xff2a20), -23.1, 4.3, 3.5); add(g, new THREE.SphereGeometry(0.12, 8, 6), glow(0x30ff60), 23.1, 4.3, 3.5);
    beacon = add(g, new THREE.SphereGeometry(0.14, 8, 6), glow(0xff3030), 0, 4.1, -3);
    const lm = mat(0x4a5040, { roughness: 0.8 });   // 화물칸 겉감: 날개 밑 틈 · 꼬리 쪽으로 안감이 비치지 않게
    add(g, tube([{ z: z0 - 3.25, y: CY + 0.4, rx: RI - 0.29, ry: RI - 0.39 }, { z: z0 - 1.6, y: CY + 0.18, rx: RI - 0.09, ry: RI - 0.14 }, { z: z0, y: CY, rx: RI + 0.07, ry: RI + 0.07, p: 2.2 }, { z: zf, y: CY, rx: RI + 0.07, ry: RI + 0.07, p: 2.2 }], 30, aCut, Math.PI * 2 - aCut), lm);
  } else {
  const tex = skin(1024, 2048, '#5b6153', { panel: [10, 22], camo: ['#4d5446', '#646a58', '#474c41'], draw: (c, W, H2, k) => {
    // 둥근 창 (양옆), 조종석 옆창, 글씨, 표지, 뒷문 경고 줄
    for (const u of [0.31, 0.69]) for (let z = -4.5; z < 6; z += 2.6) { c.fillStyle = '#0e1418'; c.beginPath(); c.ellipse(u * W, (1 - vz(z)) * H2, 13 * k, 18 * k, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 4 * k; c.stroke(); }
    sideText(c, W, H2, k, 'TF-09', 0.36, vz(-1.5), 70);
    sideText(c, W, H2, k, '0917', 0.4, vz(-11.6), 44, 'rgba(220,220,205,.75)');
    for (const u of [0.25, 0.75]) emblem(c, u * W, (1 - vz(2.2)) * H2, 46 * k, u < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    sideText(c, W, H2, k, 'RESCUE ▸ CUT HERE', 0.29, vz(9.3), 14, 'rgba(230,180,40,.8)', '700');
    c.fillStyle = 'rgba(0,0,0,.5)'; for (let z = -3; z < 7; z += 1.5) c.fillRect(0.5 * W - 3 * k, (1 - vz(z)) * H2, 6 * k, 40 * k);   // 등 쪽 작업 통로 표시
  } });
  const sk = skinMat(tex);
  // 꼬리 쪽은 아래가 뚫림 (뒷문 자리): 바닥 높이(y 0) 위쪽만
  const fusTail = tube(tail, 30, aCut, Math.PI * 2 - aCut), fusMain = tube([...body, ...nose.slice(1)], 30);
  for (const geo of [fusTail, fusMain]) {   // 텍스처 v 를 동체 전체 기준으로 다시 맞춤
    const p = geo.attributes.position, uvA = geo.attributes.uv; for (let i = 0; i < p.count; i++) uvA.setY(i, vz(p.getZ(i)));
  }
  add(g, fusTail, sk); add(g, fusMain, sk);
  // 조종석 유리 (기수 위쪽 띠)
  const glass = mat(0x24323b, { metalness: 0.85, roughness: 0.12 });
  const lerpS = (a, b, t) => ({ z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, rx: a.rx + (b.rx - a.rx) * t + 0.03, ry: a.ry + (b.ry - a.ry) * t + 0.03 });
  const win = [lerpS(nose[2], nose[3], 0.15), lerpS(nose[2], nose[3], 0.95)];
  add(g, tube(win, 12, Math.PI * 0.79, Math.PI * 1.21), glass);
  const frame = mat(0x2c3029, { roughness: 0.6 });
  add(g, tube(win.map(s => ({ ...s, rx: s.rx + 0.01, ry: s.ry + 0.01 })), 6, Math.PI * 0.79, Math.PI * 1.21), frame).material = new THREE.MeshStandardMaterial({ color: 0x2c3029, wireframe: true });   // 창틀 (선)
  // 바퀴 덮개 (양옆 아래 불룩한 부분)
  for (const sx of [-1, 1]) add(g, tube([{ z: -4.2, x: sx * 2.05, y: -0.15, rx: 0.1, ry: 0.1 }, { z: -3.4, x: sx * 2.05, y: -0.2, rx: 0.55, ry: 0.75 }, { z: 3.2, x: sx * 2.05, y: -0.2, rx: 0.55, ry: 0.75 }, { z: 4.2, x: sx * 2.05, y: -0.15, rx: 0.1, ry: 0.1 }], 14), sk);
  // 높은 날개 · 엔진 4개 · 프로펠러
  const wtex = skin(512, 1024, '#585e50', { panel: [4, 14], dirt: 0, draw: (c, W, H2, k) => { c.fillStyle = 'rgba(0,0,0,.28)'; for (const v of [0.2, 0.42]) c.fillRect(0, (1 - v) * H2 - 60 * k, W * 0.55, 120 * k); } });   // 엔진 뒤 그을음
  const wm = skinMat(wtex, { side: THREE.DoubleSide });
  wings(g, wing(18, 4.6, 2.4, 0.9, 0.16, 0.12, 0.35), wm, 0.6, 3.72, 3.8);
  const nac = mat(0x50574a, { roughness: 0.55, metalness: 0.35 }), dark = mat(0x1c1e1c, { roughness: 0.6, metalness: 0.4 });
  const bt = blurTex(6);
  for (const sx of [-1, 1]) for (const ex of [5.6, 10.6]) {
    const x = sx * ex, y = 3.35;
    add(g, tube([{ z: -1.4, x, y: y + 0.15, rx: 0.12, ry: 0.12 }, { z: 0, x, y, rx: 0.52, ry: 0.62 }, { z: 3.2, x, y, rx: 0.62, ry: 0.7 }, { z: 4.6, x, y: y + 0.02, rx: 0.5, ry: 0.55 }, { z: 4.75, x, y: y + 0.02, rx: 0.42, ry: 0.42 }], 16), nac);
    add(g, new THREE.ConeGeometry(0.32, 0.9, 14), dark, x, y + 0.02, 5.15, Math.PI / 2, 0, 0);   // 스피너
    const d = disc(2.25, bt, 0.42); d.position.set(x, y + 0.02, 4.98); g.add(d); props.push(d);   // 빨리 도는 프로펠러는 흐린 원판으로만
    cyl(g, 0.12, 0.14, 0.7, dark, x + sx * 0.35, y - 0.25, -0.7, Math.PI / 2 + 0.2, 0, 0, 8);   // 배기구
  }
  // 꼬리날개: 수직 (아주 높음) + 수평
  wings(g, wing(6.4, 3.6, 2.2, 0.6, 0.12, 0.1, 0.1), wm, 0.15, 3.25, -11.6);
  const fin = add(g, wing(6.5, 5.2, 2.4, 3.2, 0.12, 0.1), wm, 0, 3.0, -10.6, 0, 0, Math.PI / 2);
  void fin;
  // 위쪽 안테나 · 등 쪽 돌출부
  box(g, 0.05, 0.6, 0.3, dark, 0, 3.95, 1.5, -0.3, 0, 0); box(g, 0.05, 0.45, 0.25, dark, 0, 3.9, -3.5, -0.3, 0, 0);
  add(g, tube([{ z: -2, y: 3.6, rx: 0.05, ry: 0.05 }, { z: -1.4, y: 3.6, rx: 0.45, ry: 0.22 }, { z: 1.2, y: 3.6, rx: 0.45, ry: 0.22 }, { z: 1.8, y: 3.6, rx: 0.05, ry: 0.05 }], 12, Math.PI / 2, Math.PI * 1.5), sk);
  // 항법등
  add(g, new THREE.SphereGeometry(0.12, 8, 6), glow(0xff2a20), -19.2, 4.05, 2.2); add(g, new THREE.SphereGeometry(0.12, 8, 6), glow(0x30ff60), 19.2, 4.05, 2.2);
  beacon = add(g, new THREE.SphereGeometry(0.14, 8, 6), glow(0xff3030), 0, 3.85, -6);

  }

  // ── 화물칸 안 (실내 조명은 정점에 미리 구움: 빨간 천장등 웅덩이 · 바닥 쪽 그늘 · 뒷문으로 들어오는 바깥 빛) ──
  const HK = holdKit(), HM = HK.M, hold = new THREE.Group(); g.add(hold);
  const RIB0 = z0 + 0.6, RIBS = 1.25, zEnd = zf - 0.3;
  const ribZ = []; for (let z = RIB0; z < zEnd - 0.2; z += RIBS) ribZ.push(z);
  // 벽: 누빔 단열재 (프레임 사이마다 볼록한 방석 · 바느질 · 은색 테이프 · 얼룩 · 글씨)
  const wallSecs = [{ z: z0 - 3.2, y: CY + 0.4, rx: RI - 0.35, ry: RI - 0.45 }, { z: z0 - 1.6, y: CY + 0.18, rx: RI - 0.15, ry: RI - 0.2 }];
  for (let z = z0; z <= zEnd + 0.01; z += 0.35) wallSecs.push({ z: Math.min(z, zEnd), y: CY, rx: RI, ry: RI, p: 2.2 });
  const wallGeo = tube(wallSecs, 56, aCut, Math.PI * 2 - aCut);
  { const pz = wallGeo.attributes.position, uvA = wallGeo.attributes.uv; for (let i = 0; i < pz.count; i++) uvA.setY(i, (pz.getZ(i) - (z0 - 3.2)) / (zEnd - z0 + 3.2)); }
  const quilt = canvasTex(1024, 2048, (c, W, Hh) => {
    const zz = (z) => (1 - (z - (z0 - 3.2)) / (zEnd - z0 + 3.2)) * Hh;
    c.fillStyle = '#4f5246'; c.fillRect(0, 0, W, Hh);
    const cols = 22, cw = W / cols, edges = [z0 - 3.2, ...ribZ, zEnd];
    for (let r = 0; r < edges.length - 1; r++) for (let i = 0; i < cols; i++) {
      const y0 = zz(edges[r + 1]), y1 = zz(edges[r]), x0 = i * cw;
      const tone = 0.85 + rnd() * 0.3, base = [79 * tone, 83 * tone, 71 * tone];
      if (rnd() < 0.07) base.splice(0, 3, 150, 152, 148);   // 은색 반사 단열재 조각
      const gr = c.createRadialGradient(x0 + cw / 2, (y0 + y1) / 2, 4, x0 + cw / 2, (y0 + y1) / 2, Math.max(cw, y1 - y0) * 0.7);
      gr.addColorStop(0, `rgb(${base.map(v => Math.min(255, v * 1.25) | 0)})`); gr.addColorStop(1, `rgb(${base.map(v => v * 0.6 | 0)})`);
      c.fillStyle = gr; c.fillRect(x0 + 1, y0 + 1, cw - 2, y1 - y0 - 2);
      c.strokeStyle = 'rgba(20,22,18,.55)'; c.setLineDash([4, 3]); c.lineWidth = 1.5; c.strokeRect(x0 + 5, y0 + 5, cw - 10, y1 - y0 - 10); c.setLineDash([]);
      for (let q = 1; q < 3; q++) { c.beginPath(); c.moveTo(x0 + 5, y0 + (y1 - y0) * q / 3); c.lineTo(x0 + cw - 5, y0 + (y1 - y0) * q / 3); c.stroke(); }
      if (rnd() < 0.12) { c.fillStyle = 'rgba(175,178,170,.85)'; c.fillRect(x0 + rnd() * cw * 0.5, y0 + rnd() * (y1 - y0) * 0.7, cw * 0.5, 14); }   // 은색 테이프 수선
      if (rnd() < 0.15) { c.fillStyle = 'rgba(30,25,15,.25)'; c.beginPath(); c.ellipse(x0 + rnd() * cw, y0 + rnd() * (y1 - y0), 20 + rnd() * 30, 30 + rnd() * 60, 0, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(10,10,8,.8)'; c.fillRect(x0, y0, 2, y1 - y0);
    }
    c.font = 'bold 16px Arial'; c.fillStyle = 'rgba(220,215,190,.55)';
    for (let r = 1; r < edges.length - 2; r += 2) for (const u of [0.3, 0.7]) { c.save(); c.translate(u * W, zz(edges[r] + 0.6)); c.rotate(u < 0.5 ? Math.PI / 2 : -Math.PI / 2); c.fillText(rnd() < 0.5 ? 'STA ' + (245 + r * 40) : 'DO NOT STEP', -40, 0); c.restore(); }
  });
  const inner = HM(0xffffff, quilt, { side: THREE.DoubleSide });
  add(hold, wallGeo, inner).userData.two = true;
  add(hold, new THREE.RingGeometry(0.02, RI, 40, 10), HM(0x55584d, null, { side: THREE.DoubleSide }), 0, CY, zEnd, 0, Math.PI, 0).userData.two = true;   // 앞 칸막이
  // 프레임 (네모 단면 고리) · 세로 보강재
  const frameM = HM(0x5c605a);
  const aR = Math.asin(CY / (RI - 0.07));
  for (const z of ribZ) { const t = add(hold, new THREE.TorusGeometry(RI - 0.07, 0.065, 4, 48, Math.PI + 2 * aR), frameM, 0, CY, z); t.rotation.z = -aR; t.geometry.rotateZ(0); }
  for (const a of [0.42, 0.58, 0.72, 1.28, 1.42, 1.58]) { const x = Math.sin(a * Math.PI) * (RI - 0.05), y = CY - Math.cos(a * Math.PI) * (RI - 0.05); box(hold, 0.05, 0.05, zEnd - z0, frameM, x, y, (zEnd + z0) / 2); }
  // 배선 다발 · 유압관 · 클램프 (양쪽 벽 위)
  const wireM = [HM(0x1c1c1c), HM(0x8a8a82), HM(0x3a3d30), HM(0xb09a3a), HM(0x6a2a20)];
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 6; k++) { const a = 0.76 + k * 0.012, x = sx * Math.sin(a * Math.PI) * (RI - 0.12 - (k % 2) * 0.04), y = CY - Math.cos(a * Math.PI) * (RI - 0.12); cyl(hold, 0.022 + (k % 3) * 0.008, 0.022 + (k % 3) * 0.008, zEnd - z0 + 1, wireM[k % 5], x, y, (zEnd + z0) / 2 - 0.5, Math.PI / 2, 0, 0, 6); }
    for (const z of ribZ) box(hold, 0.12, 0.22, 0.05, frameM, sx * Math.sin(0.77 * Math.PI) * (RI - 0.13), CY - Math.cos(0.77 * Math.PI) * (RI - 0.13), z + 0.3, 0, 0, sx * 0.7);
    cyl(hold, 0.035, 0.035, zEnd - z0, HM(0x4a5a6a), sx * 1.62, 0.25, (zEnd + z0) / 2, Math.PI / 2, 0, 0, 6);   // 바닥 옆 유압관
  }
  // 천장: 공기 덕트 · 구명 뗏목 통 · 조명 (철망 덮개) · 고정줄 2줄 (지지대 · 걸쇠)
  cyl(hold, 0.17, 0.17, zEnd - z0, HM(0x6b6e68), 0.55, CY + RI - 0.32, (zEnd + z0) / 2, Math.PI / 2, 0, 0, 12);
  for (const z of [1.5, 3.5]) cyl(hold, 0.2, 0.2, 1.3, HM(0x3c4234), -0.6, CY + RI - 0.36, z, Math.PI / 2, 0, 0, 12);
  const lampM = glow(0xff2a1a), lampZ = [];
  for (let z = -5; z < 6.5; z += 2.2) { lampZ.push(z); box(hold, 0.5, 0.04, 0.14, lampM, -0.1, CY + RI - 0.16, z); box(hold, 0.56, 0.08, 0.2, HM(0x2a2c28, null, { wireframe: true }), -0.1, CY + RI - 0.19, z); }
  const pipe = HM(0x9a9c96), hookM = HM(0xb8a040);
  for (const x of [-0.75, 0.75]) {
    cyl(hold, 0.012, 0.012, zEnd - z0 + 0.6, pipe, x, H - 0.12, (zEnd + z0) / 2 - 0.3, Math.PI / 2, 0, 0, 5);
    for (let z = z0 + 0.3; z < zEnd; z += 3) box(hold, 0.05, 0.25, 0.05, frameM, x, H + 0.02, z);
    for (let z = -4.6; z < 3; z += 1.6) { box(hold, 0.03, 0.42, 0.012, HM(0xc0a030), x, H - 0.36, z, 0.05, 0, 0); box(hold, 0.06, 0.09, 0.04, hookM, x, H - 0.6, z); }   // 늘어진 고정끈과 걸쇠
  }
  // 바닥: 미끄럼 방지 알루미늄판 · 판 이음 · 고정 고리 · 롤러 줄 · 뒷문 쪽 경고 줄
  const floorTex = canvasTex(512, 2048, (c, W, Hh) => {
    c.fillStyle = '#4a4c47'; c.fillRect(0, 0, W, Hh);
    for (let y = 0; y < Hh; y += 10) for (let x = (y / 10 % 2) * 5; x < W; x += 10) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x, y, 6, 2); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x, y + 2, 6, 1); }
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.12})`; c.fillRect(rnd() * W, rnd() * Hh, 4 + rnd() * 60, 2 + rnd() * 6); }   // 긁힘·얼룩
    c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2; for (let y = 0; y < Hh; y += 146) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (const x of [130, 382]) { c.fillStyle = '#1c1d1a'; c.fillRect(x - 22, 0, 44, Hh); for (let y = 0; y < Hh; y += 26) { const gr = c.createLinearGradient(x - 18, 0, x + 18, 0); gr.addColorStop(0, '#3a3b37'); gr.addColorStop(0.5, '#9a9c96'); gr.addColorStop(1, '#3a3b37'); c.fillStyle = gr; c.fillRect(x - 18, y + 3, 36, 18); } }
    for (let y = 70; y < Hh; y += 146) for (const x of [30, 256, 482]) { c.fillStyle = '#23241f'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.strokeStyle = '#a6a8a0'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 9, 0, 7); c.stroke(); }
    c.fillStyle = '#b8901e'; c.fillRect(0, 0, 18, Hh); c.fillRect(W - 18, 0, 18, Hh);
    for (let x = -60; x < W + 60; x += 60) { c.fillStyle = '#c8a020'; c.beginPath(); c.moveTo(x, Hh - 60); c.lineTo(x + 30, Hh - 60); c.lineTo(x + 60, Hh); c.lineTo(x + 30, Hh); c.fill(); c.fillStyle = '#151515'; c.beginPath(); c.moveTo(x + 30, Hh - 60); c.lineTo(x + 60, Hh - 60); c.lineTo(x + 90, Hh); c.lineTo(x + 60, Hh); c.fill(); }   // 경첩 쪽 경고 줄
  });
  const floor = HM(0xffffff, floorTex);
  const fg = new THREE.PlaneGeometry(3.44, zEnd - z0, 10, 70); fg.rotateX(-Math.PI / 2); add(hold, fg, floor, 0, 0.001, (zEnd + z0) / 2);
  box(hold, 3.44, 0.12, zEnd - z0, HM(0x2a2b28), 0, -0.065, (zEnd + z0) / 2);
  for (const sx of [-1, 1]) box(hold, 0.06, 0.05, zEnd - z0, frameM, sx * 0.62, 0.03, (zEnd + z0) / 2);   // 롤러 옆 가드 레일
  // 그물 의자 (양쪽 벽): 알루미늄 관 틀 · 처진 빨간 좌판 · 끈으로 짠 등받이 (틈으로 벽이 보임) · 늘어진 안전벨트
  const web = canvasTex(256, 128, (c, W, Hh) => { c.clearRect(0, 0, W, Hh); for (let x = 0; x < W; x += 32) { c.fillStyle = '#8a2219'; c.fillRect(x + 4, 0, 16, Hh); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 4, 0, 3, Hh); } for (const y of [10, 60, 110]) { c.fillStyle = '#7a1c15'; c.fillRect(0, y, W, 10); } });
  web.wrapS = THREE.RepeatWrapping; web.repeat.set(18, 1);
  const seatTex = canvasTex(256, 64, (c, W, Hh) => { c.fillStyle = '#7e1f17'; c.fillRect(0, 0, W, Hh); for (let x = 0; x < W; x += 8) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, 0, 2, Hh); } for (let y = 0; y < Hh; y += 8) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(0, y, W, 2); } });
  seatTex.wrapS = THREE.RepeatWrapping; seatTex.repeat.set(30, 1);
  const tubeM = HM(0xa8aaa4), seatM = HM(0xffffff, seatTex, { side: THREE.DoubleSide }), webM = HM(0xffffff, web, { side: THREE.DoubleSide, alphaTest: 0.5, transparent: false });
  const SL = 9.4, SZ = -0.5;
  for (const sx of [-1, 1]) {
    const sg = new THREE.PlaneGeometry(SL, 0.46, 94, 3); sg.rotateX(-Math.PI / 2); sg.rotateY(Math.PI / 2);
    { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i), f = (z / 0.52) % 1; p.setY(i, -0.045 * Math.sin(Math.PI * (f < 0 ? f + 1 : f)) ** 2 * (1 - (x / 0.23) ** 2)); } sg.computeVertexNormals(); }
    add(hold, sg, seatM, sx * 1.36, 0.47, SZ).userData.two = true;
    const bg = new THREE.PlaneGeometry(SL, 0.72, 94, 4); bg.rotateY(sx * -Math.PI / 2); add(hold, bg, webM, sx * 1.66, 0.88, SZ, 0, 0, sx * -0.13).userData.two = true;
    cyl(hold, 0.022, 0.022, SL, tubeM, sx * 1.12, 0.47, SZ, Math.PI / 2, 0, 0, 6); cyl(hold, 0.02, 0.02, SL, tubeM, sx * 1.6, 0.47, SZ, Math.PI / 2, 0, 0, 6); cyl(hold, 0.02, 0.02, SL, tubeM, sx * 1.72, 1.25, SZ, Math.PI / 2, 0, 0, 6);
    for (let z = SZ - SL / 2; z <= SZ + SL / 2 + 0.01; z += 0.52) { cyl(hold, 0.016, 0.016, 0.5, tubeM, sx * 1.14, 0.23, z, 0, 0, sx * 0.12, 5); box(hold, 0.36, 0.02, 0.02, tubeM, sx * 1.36, 0.47, z); }
    for (let z = SZ - SL / 2 + 0.26; z < SZ + SL / 2; z += 0.52) if (rnd() < 0.7) { box(hold, 0.045, 0.32, 0.008, HM(0x2a2b26), sx * 1.14, 0.3, z + 0.06, 0, 0, sx * 0.1); box(hold, 0.06, 0.04, 0.02, HM(0x9a9c96), sx * 1.13, 0.14, z + 0.06); }
  }
  // 바닥 짐: 더플백 · 탄약통 · 헬멧
  const bagM = HM(0x4a4a36);
  for (const [x, z, r] of [[-0.95, -2.1, 0.4], [-0.85, 1.2, -0.2], [0.9, 2.8, 0.1]]) { const b = add(hold, new THREE.CapsuleGeometry(0.2, 0.55, 4, 10), bagM, x, 0.2, z, 0, r, Math.PI / 2); b.scale.set(1, 1, 0.8); }
  box(hold, 0.3, 0.2, 0.16, HM(0x3e4a32), 0.95, 0.1, 0.6); box(hold, 0.3, 0.2, 0.16, HM(0x3e4a32), 1.0, 0.1, 0.85, 0, 0.3, 0);
  // 낙하산병 문 (양쪽 뒤쪽 벽): 문틀 · 둥근 창 · 손잡이 · 옆 신호등
  const doorM = HM(0x5a5e55), darkM = HM(0x1b1c1a);
  const PDZ = z0 + 1.35;
  for (const sx of [-1, 1]) {
    const dx = sx * 1.86;
    box(hold, 0.06, 1.85, 0.95, doorM, dx, 0.95, PDZ, 0, 0, sx * -0.06);
    for (const dz of [-0.5, 0.5]) box(hold, 0.12, 1.95, 0.07, darkM, dx - sx * 0.04, 0.98, PDZ + dz);
    box(hold, 0.12, 0.07, 1.07, darkM, dx - sx * 0.04, 1.93, PDZ);
    add(hold, new THREE.CircleGeometry(0.13, 14), HM(0x24303a), dx - sx * 0.04, 1.4, PDZ, 0, -sx * Math.PI / 2, 0);
    box(hold, 0.06, 0.05, 0.3, HM(0xb8b8b0), dx - sx * 0.07, 1.0, PDZ + 0.25);
    cyl(hold, 0.08, 0.08, 0.55, HM(0x9a2018), dx - sx * 0.12, 0.62, PDZ + 0.8, 0, 0, 0, 10);   // 소화기
  }
  // 뒷문: 경사로 (판 무늬) + 양쪽 유압 실린더 · 위로 접혀 올라간 윗문
  const rampTex = canvasTex(256, 256, (c, W, Hh) => { c.fillStyle = '#44463f'; c.fillRect(0, 0, W, Hh); for (let y = 6; y < Hh; y += 22) { c.fillStyle = '#5e605a'; c.fillRect(0, y, W, 8); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, y + 8, W, 3); } c.fillStyle = '#b8901e'; c.fillRect(0, 0, 14, Hh); c.fillRect(W - 14, 0, 14, Hh); });
  const rampM = HM(0xffffff, rampTex);
  const ramp = new THREE.Group(); ramp.position.set(0, -0.02, z0); ramp.rotation.x = -0.55; hold.add(ramp);
  { const rg = new THREE.PlaneGeometry(3.2, 3.4, 6, 12); rg.rotateX(-Math.PI / 2); add(ramp, rg, rampM, 0, 0.07, -1.7); box(ramp, 3.2, 0.12, 3.4, darkM, 0, 0, -1.7); for (const sx of [-1, 1]) box(ramp, 0.08, 0.3, 3.4, frameM, sx * 1.58, 0.15, -1.7); for (const x of [-1.1, -0.4, 0.4, 1.1]) box(ramp, 0.5, 0.05, 0.6, rampM, x, 0.02, -3.6, 0.15, 0, 0); }
  for (const sx of [-1, 1]) { const a = add(hold, new THREE.CylinderGeometry(0.05, 0.05, 2.0, 8), HM(0x9ea0a0), sx * 1.6, 0.75, z0 - 0.75, -0.95, 0, 0); void a; cyl(hold, 0.08, 0.08, 1.0, HM(0x3a3c38), sx * 1.6, 1.32, z0 - 0.25, -0.95, 0, 0, 8); }
  box(hold, 2.9, 0.08, 2.2, HM(0x4d5048), 0, CY + 1.75, z0 - 2.0, -0.28, 0, 0);   // 접혀 올라간 윗문
  // 신호등 판 (뒷문 위) — 빨간 불 / 초록 불
  box(hold, 0.7, 0.45, 0.08, darkM, 0, H - 0.35, z0 + 0.06);
  const red = box(g, 0.22, 0.22, 0.08, glow(0xff2a1a), -0.18, H - 0.35, z0 + 0.13);
  const green = box(g, 0.22, 0.22, 0.08, glow(0x1a2a1a), 0.18, H - 0.35, z0 + 0.13);
  for (const sx of [-1, 1]) { box(hold, 0.06, 0.32, 0.18, darkM, sx * 1.78, 2.05, PDZ + 0.72); add(g, new THREE.CircleGeometry(0.05, 10), red.material, sx * 1.74, 2.13, PDZ + 0.72, 0, -sx * Math.PI / 2, 0); add(g, new THREE.CircleGeometry(0.05, 10), green.material, sx * 1.74, 1.98, PDZ + 0.72, 0, -sx * Math.PI / 2, 0); }
  // 앞쪽: 화물 팔레트 (나무 상자 · 노란 고정끈 · 그물) · 산소통 · 조종석으로 오르는 사다리
  const wood = canvasTex(256, 256, (c, W, Hh) => { c.fillStyle = '#6b5a3a'; c.fillRect(0, 0, W, Hh); for (let y = 0; y < Hh; y += 32) { c.fillStyle = `rgba(0,0,0,${0.1 + rnd() * 0.15})`; c.fillRect(0, y, W, 2); for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(40,25,10,.15)'; c.fillRect(rnd() * W, y + rnd() * 30, 30 + rnd() * 60, 1); } } c.strokeStyle = '#3d3020'; c.lineWidth = 14; c.strokeRect(7, 7, W - 14, Hh - 14); c.font = 'bold 34px Arial'; c.fillStyle = 'rgba(20,20,15,.75)'; c.fillText('TF-09', 70, 120); c.font = 'bold 18px Arial'; c.fillText('THIS SIDE UP ↑', 60, 160); });
  const crateM = HM(0xffffff, wood), olive = HM(0x47503a), strap = HM(0xc8a020);
  box(hold, 2.3, 0.1, 2.5, HM(0x7a7c76), 0, 0.07, 5.55);
  for (const [x, y, z, w, h, d] of [[-0.55, 0.52, 4.9, 1.0, 0.8, 1.1], [0.55, 0.52, 4.9, 1.0, 0.8, 1.1], [-0.55, 0.42, 6.15, 1.0, 0.6, 1.1], [0.55, 0.62, 6.15, 1.0, 1.0, 1.1], [0, 1.2, 5.4, 0.9, 0.55, 1.0]]) box(hold, w, h, d, x === 0 ? olive : crateM, x, y, z);
  for (const z of [4.6, 5.3, 6.0, 6.5]) { box(hold, 2.32, 0.03, 0.06, strap, 0, 1.5, z); for (const sx of [-1, 1]) box(hold, 0.03, 1.45, 0.06, strap, sx * 1.15, 0.78, z); }
  box(hold, 2.3, 1.55, 2.5, HM(0x1b1d18, null, { wireframe: true }), 0, 0.85, 5.55);
  for (let i = 0; i < 3; i++) cyl(hold, 0.11, 0.11, 0.9, HM(0x3f6a3a), 1.55, 0.95, 2.2 + i * 0.26, 0, 0, 0, 10);   // 산소통
  for (const x of [-1.35, -0.85]) cyl(hold, 0.02, 0.02, 2.5, tubeM, x, 1.2, zEnd - 0.22, 0.25, 0, 0, 5);
  for (let y = 0.3; y < 2.4; y += 0.3) box(hold, 0.5, 0.025, 0.04, tubeM, -1.1, y, zEnd - 0.22 - (y - 1.2) * 0.25);
  box(hold, 0.75, 1.2, 0.05, darkM, -1.1, 2.9, zEnd - 0.05);   // 조종석으로 가는 문
  // 둥근 창 (양쪽)
  for (const sx of [-1, 1]) for (let z = -2.1; z < 6; z += 2.6) { const w = add(hold, new THREE.CircleGeometry(0.17, 16), HM(0x1e2a34), sx * 1.98, 1.9, z, 0, -sx * Math.PI / 2, 0); w.scale.y = 1.35; }
  // 조명 굽기
  bakeHold(hold, { lamps: lampZ.map(z => [-0.1, CY + RI - 0.25, z, 1.15]), jumps: [[0, H - 0.4, z0 + 0.2, 0.9], [1.7, 2.05, PDZ + 0.72, 0.35], [-1.7, 2.05, PDZ + 0.72, 0.35]], z0 });
  const tint = (go) => HK.U.uJumpC.value.setRGB(...(go ? [0.12, 1.0, 0.25] : [1.0, 0.12, 0.08]));
  tint(false);
  noShadow(g);
  return { g, red, green, inner, floor, ramp, lamp: lampM, tint, props, beacon, spin(dt) { for (const p of props) p.rotation.z -= dt * 5; } };
}

// ═════ 다목적 헬기 — 쌍발 엔진 · 바퀴식 착륙장치 · 비스듬한 꼬리 회전날개 (앞 = +z, 바퀴 밑 y 0) ═════
export function heliModel() {
  if (SKIN.ready) {   // 실사 헬기: 주 회전날개 · 비스듬한 꼬리 회전날개만 따로
    const g = new THREE.Group(), OZ = -3.03, CANT = -0.36; SKIN.part(g, 'mil/heli', 0, 0, OZ);
    const rotor = new THREE.Group(); rotor.position.set(0, 3.172, 0.1); g.add(rotor); SKIN.part(rotor, 'mil/heliRotor');
    const cant = new THREE.Group(); cant.position.set(-0.365, 3.878, -6.763 + OZ); cant.rotation.z = CANT; g.add(cant);
    const tail = new THREE.Group(); cant.add(tail); SKIN.part(tail, 'mil/heliTail').rotation.z = -CANT;
    const bt = blurTex(4), rd = disc(8.2, bt, 0.32), td = disc(1.5, bt, 0.35); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 3.6, 0.1); td.rotation.y = Math.PI / 2; g.add(rd); cant.add(td);
    add(g, new THREE.SphereGeometry(0.07, 8, 6), glow(0xff3030), -1.25, 2.2, 1.2); add(g, new THREE.SphereGeometry(0.07, 8, 6), glow(0x30ff60), 1.25, 2.2, 1.2);
    const strobe = add(g, new THREE.SphereGeometry(0.08, 8, 6), glow(0xffffff), 0, 4.1, -10.2);
    g.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent && !o.material.isMeshBasicMaterial; o.receiveShadow = false; } });
    return { g, rotor, tail, strobe };
  }
  seed = 23;
  const g = new THREE.Group();
  const YC = 1.75;
  // 동체 단면: 각진 기수 → 상자형 객실 (위로 갈수록 좁아짐) → 가늘어지며 올라가는 꼬리 붐
  const nose = [{ z: 4.75, y: 1.22, rx: 0.12, ry: 0.14 }, { z: 4.55, y: 1.24, rx: 0.5, ry: 0.42, p: 2.2 }, { z: 4.1, y: 1.38, rx: 0.88, ry: 0.74, p: 2.5 }, { z: 3.45, y: 1.6, rx: 1.1, ry: 1.0, p: 2.9 }, { z: 2.6, y: 1.73, rx: 1.2, ry: 1.1, p: 3.3 }, { z: 1.25, y: YC, rx: 1.22, ry: 1.1, p: 3.5 }];
  const cab = (z) => ({ z, y: YC, rx: 1.22, ry: 1.1, p: 3.5 });
  const rear = [cab(-1.9), { z: -2.7, y: 1.9, rx: 1.02, ry: 0.95, p: 3 }, { z: -3.5, y: 2.06, rx: 0.62, ry: 0.64, p: 2.4 }, { z: -5.5, y: 2.12, rx: 0.46, ry: 0.5, p: 2.2 }, { z: -8.2, y: 2.24, rx: 0.33, ry: 0.38, p: 2.2 }, { z: -9.5, y: 2.36, rx: 0.27, ry: 0.33, p: 2.2 }, { z: -9.75, y: 2.38, rx: 0.1, ry: 0.12 }];
  const zMin = -9.75, zLen = 4.75 - zMin, vz = (z) => (z - zMin) / zLen;
  // 위로 갈수록 좁아지는 옆면 (객실 · 기수에만)
  const taper = (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), w = Math.min(1, Math.max(0, (z + 3.4) / 1.2)); p.setX(i, p.getX(i) * (1 - 0.1 * w * (p.getY(i) - YC) / 1.1)); } geo.computeVertexNormals(); return geo; };
  const tex = skin(1024, 2048, '#3d4433', { panel: [10, 24], dirt: 0.7, draw: (c, W, H, k) => {
    const V = (z) => (1 - vz(z)) * H;
    // 엔진 배기 그을음 (윗면 · 붐 위쪽)
    const gr = c.createLinearGradient(0, V(-2.4), 0, V(-6.5)); gr.addColorStop(0, 'rgba(10,10,8,.75)'); gr.addColorStop(1, 'rgba(10,10,8,0)');
    c.fillStyle = gr; c.fillRect(W * 0.3, V(-2.4), W * 0.4, V(-6.5) - V(-2.4));
    // 객실 뒤 작은 창 · 문 레일 · 손잡이 홈
    c.fillStyle = '#0c1114';
    for (const u of [0.25, 0.75]) { c.fillRect(u * W - 44 * k, V(-1.15), 88 * k, 80 * k); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(u * W + (u < 0.5 ? 70 : -82) * k, V(1.0), 12 * k, V(-2.6) - V(1.0)); c.fillStyle = '#0c1114'; }
    sideText(c, W, H, k, 'TF-09', 0.27, vz(-4.9), 54);
    sideText(c, W, H, k, '22-417', 0.29, vz(-7.6), 28, 'rgba(225,225,210,.65)');
    for (const u of [0.25, 0.75]) emblem(c, u * W, V(-2.25), 30 * k, u < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    sideText(c, W, H, k, 'RESCUE', 0.31, vz(2.0), 14, 'rgba(220,200,120,.75)', '700');
    sideText(c, W, H, k, 'NO STEP', 0.42, vz(-3.9), 14, 'rgba(230,220,180,.6)', '700');
    sideText(c, W, H, k, 'DANGER · TAIL ROTOR', 0.3, vz(-8.9), 12, 'rgba(230,200,80,.8)', '700');
    // 기름 흐른 자국
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(12,12,8,${0.08 + rnd() * 0.12})`; c.fillRect(rnd() * W, V(1.5 - rnd() * 5), 3 * k, (20 + rnd() * 80) * k); }
  } });
  const sk = skinMat(tex, { roughness: 0.7, metalness: 0.2 });
  const uvz = (geo) => { const p = geo.attributes.position, uvA = geo.attributes.uv; for (let i = 0; i < p.count; i++) uvA.setY(i, vz(p.getZ(i))); return geo; };
  const DZ0 = 0.95, DZ1 = -0.85;   // 옆문 구멍 (z)
  const shell = [tube(nose, 32), tube([cab(1.25), cab(DZ0)], 32), tube([cab(DZ0), cab(DZ1)], 32, Math.PI * 0.74, Math.PI * 1.26), tube([cab(DZ0), cab(DZ1)], 32, -Math.PI * 0.12, Math.PI * 0.12), tube([cab(DZ1), cab(-1.9)], 32), tube(rear, 32)];
  for (const geo of shell) add(g, uvz(taper(geo)), sk);
  const dark = mat(0x161816, { roughness: 0.6, metalness: 0.3 }), steel = mat(0x5b6066, { metalness: 0.6, roughness: 0.45 }), rubber = mat(0x141414, { roughness: 0.9 }), olive = mat(0x3a4131, { roughness: 0.8 });
  // 문틀 (구멍 가장자리)
  for (const sx of [-1, 1]) { for (const z of [DZ0, DZ1]) box(g, 0.08, 1.55, 0.07, dark, sx * 1.2, 1.55, z); box(g, 0.08, 0.06, DZ0 - DZ1, dark, sx * 1.17, 2.33, (DZ0 + DZ1) / 2); box(g, 0.1, 0.06, DZ0 - DZ1, dark, sx * 1.2, 0.78, (DZ0 + DZ1) / 2); }
  // 유리: 큰 앞창 2장 · 지붕 눈썹창 · 조종석 문 창 · 발밑 창
  const glass = mat(0x1d2a31, { metalness: 0.7, roughness: 0.08, transparent: true, opacity: 0.82 });
  const gl = (secs, a0, a1, d = 0.022) => add(g, uvz(taper(tube(secs.map(s => ({ ...s, rx: s.rx + d, ry: s.ry + d })), 10, a0, a1))), glass);
  const ns = (a, b) => nose.slice(a, b);
  for (const sx of [-1, 1]) {
    gl(ns(2, 4), sx > 0 ? Math.PI * 0.8 : Math.PI * 1.03, sx > 0 ? Math.PI * 0.97 : Math.PI * 1.2);   // 앞창
    gl([nose[3], { ...nose[4], z: 2.75 }], sx > 0 ? Math.PI * 0.92 : Math.PI * 1.02, sx > 0 ? Math.PI * 0.98 : Math.PI * 1.08);   // 지붕 창
    gl([{ ...nose[3], z: 3.3 }, { ...nose[4], z: 2.0 }], sx > 0 ? Math.PI * 0.58 : Math.PI * 1.22, sx > 0 ? Math.PI * 0.78 : Math.PI * 1.42);   // 옆 문창
    gl(ns(1, 3), sx > 0 ? Math.PI * 0.18 : Math.PI * 1.58, sx > 0 ? Math.PI * 0.42 : Math.PI * 1.82);   // 발밑 창
  }
  // 창틀 (가운데 기둥 · 앞창 위·아래 테두리 · 문 경계)
  const frameM = mat(0x2b3026, { roughness: 0.7 });
  box(g, 0.08, 0.06, 1.15, frameM, 0, 2.38, 3.73, 0.6, 0, 0);
  for (const sx of [-1, 1]) { box(g, 0.06, 1.25, 0.06, frameM, sx * 1.1, 1.85, 2.0, 0, 0, sx * 0.1); box(g, 0.06, 0.06, 1.3, frameM, sx * 1.12, 2.42, 2.65, 0, 0, 0); box(g, 0.05, 0.05, 1.0, frameM, sx * 0.78, 1.95, 3.95, -0.6, sx * 0.4, 0); }
  // 조종석 안: 계기판 + 눈가리개 · 좌석 2개 · 가운데 조작반 · 조종간
  const cock = mat(0x202220, { roughness: 0.9 });
  box(g, 1.75, 0.5, 0.35, dark, 0, 1.58, 3.55, -0.25, 0, 0); box(g, 1.85, 0.08, 0.45, dark, 0, 1.86, 3.5);
  for (let i = 0; i < 6; i++) add(g, new THREE.PlaneGeometry(0.2, 0.16), glow(i % 3 === 1 ? 0x3a6a3a : 0x2a4a3a), -0.65 + i * 0.26, 1.62, 3.37, -0.25, Math.PI, 0);
  for (const sx of [-1, 1]) { box(g, 0.5, 0.12, 0.5, cock, sx * 0.55, 1.1, 2.3); box(g, 0.5, 0.75, 0.12, cock, sx * 0.55, 1.5, 1.98, -0.15, 0, 0); box(g, 0.48, 0.18, 0.1, cock, sx * 0.55, 1.98, 1.93); cyl(g, 0.02, 0.02, 0.5, dark, sx * 0.55, 1.15, 2.8, -0.2, 0, 0, 5); }
  box(g, 0.32, 0.4, 1.0, dark, 0, 1.05, 2.75);
  // 객실 안 (열린 문으로 보임): 벽 · 바닥 · 앞을 보는 천 의자 · 뒤 벽 의자 · 문 기관총 거치대
  const inside = mat(0x30332d, { roughness: 0.95, side: THREE.BackSide, emissive: 0x0c0d0b });
  add(g, taper(tube([{ z: 1.3, y: YC, rx: 1.16, ry: 1.04, p: 3.5 }, { z: -1.95, y: YC, rx: 1.16, ry: 1.04, p: 3.5 }], 24)), inside);
  box(g, 2.25, 0.06, 3.2, mat(0x252722, { roughness: 1 }), 0, 0.74, -0.3);
  const fabric = mat(0x5a5a46, { roughness: 1 }), tubeM = mat(0x8a8c86, { metalness: 0.6, roughness: 0.4 });
  for (const z of [-0.2, -1.55]) for (const x of [-0.75, -0.25, 0.25, 0.75]) { box(g, 0.44, 0.06, 0.42, fabric, x, 1.18, z); box(g, 0.44, 0.6, 0.05, fabric, x, 1.52, z - 0.21, 0.08, 0, 0); cyl(g, 0.015, 0.015, 0.44, tubeM, x, 0.95, z + 0.18, 0, 0, 0, 5); }
  for (const z of [-0.2, -1.55]) cyl(g, 0.018, 0.018, 1.9, tubeM, 0, 1.84, z - 0.22, 0, 0, Math.PI / 2, 5);
  for (const sx of [-1, 1]) {
    box(g, 0.42, 0.06, 0.42, fabric, sx * 0.7, 1.18, 1.0); box(g, 0.42, 0.55, 0.05, fabric, sx * 0.7, 1.5, 1.2);   // 사수 의자 (앞쪽 창가)
    const gun = new THREE.Group(); gun.position.set(sx * 1.08, 1.55, 1.05); gun.rotation.y = sx * 0.35; g.add(gun);
    cyl(gun, 0.025, 0.025, 0.5, steel, 0, -0.25, 0, 0, 0, 0, 6); box(gun, 0.12, 0.14, 0.6, dark, 0, 0.05, 0); cyl(gun, 0.022, 0.022, 0.75, dark, sx * 0.02, 0.06, 0.65, Math.PI / 2, 0, 0, 6); box(gun, 0.1, 0.12, 0.12, olive, sx * 0.1, 0.02, -0.05);
  }
  // 옆문 (뒤로 밀려 열림, 바깥에 겹침) · 문 창
  for (const sx of [-1, 1]) {
    const a0 = sx > 0 ? Math.PI * 0.12 : Math.PI * 1.5, a1 = sx > 0 ? Math.PI * 0.5 : Math.PI * 1.88;
    add(g, uvz(taper(tube([{ ...cab(-0.95), rx: 1.29, ry: 1.16 }, { ...cab(-2.55), rx: 1.29, ry: 1.16 }], 10, a0, a1))), sk);
    box(g, 0.03, 0.42, 0.55, glass, sx * 1.27, 1.95, -1.75, 0, 0, sx * 0.08);
    box(g, 0.06, 0.06, 2.0, steel, sx * 1.28, 2.6, -1.5);   // 문 위 레일
  }
  // 바퀴: 앞 주 바퀴 2개 (사선 완충기 + 끌림 빔) · 꼬리 바퀴
  const wheel = (x, y, z, r, w) => { add(g, new THREE.TorusGeometry(r * 0.72, r * 0.3, 8, 18), rubber, x, y, z, 0, Math.PI / 2, 0); cyl(g, r * 0.5, r * 0.5, w * 0.9, steel, x, y, z, 0, 0, Math.PI / 2, 12); };
  for (const sx of [-1, 1]) {
    wheel(sx * 1.55, 0.36, 2.0, 0.36, 0.22);
    cyl(g, 0.07, 0.055, 1.15, steel, sx * 1.38, 0.85, 2.15, 0.25, 0, sx * 0.42, 8);   // 완충기
    cyl(g, 0.06, 0.06, 1.05, olive, sx * 1.0, 0.44, 2.0, 0, 0, sx * 1.25, 8);         // 끌림 빔 (동체 밑 → 바퀴축)
    box(g, 0.35, 0.18, 0.5, olive, sx * 1.22, 0.72, 2.1);                               // 착륙장치 붙는 혹
  }
  wheel(0, 0.2, -7.7, 0.2, 0.12); cyl(g, 0.055, 0.045, 1.55, steel, 0, 1.0, -7.55, 0.2, 0, 0, 8); box(g, 0.16, 0.3, 0.45, olive, 0, 1.78, -7.4);
  // 윗면: 감속기 덮개 · 쌍발 엔진 (흡입구 · 바깥으로 꺾인 배기구) · 적외선 방해기
  add(g, uvz(tube([{ z: 1.7, y: 2.75, rx: 0.05, ry: 0.05 }, { z: 1.2, y: 2.75, rx: 0.75, ry: 0.35, p: 3 }, { z: -2.2, y: 2.75, rx: 0.8, ry: 0.42, p: 3 }, { z: -3.4, y: 2.55, rx: 0.45, ry: 0.3, p: 2.4 }, { z: -3.9, y: 2.45, rx: 0.1, ry: 0.1 }], 20, Math.PI / 2, Math.PI * 1.5)), sk);
  for (const sx of [-1, 1]) {
    add(g, uvz(tube([{ z: 0.45, x: sx * 0.78, y: 2.95, rx: 0.28, ry: 0.26 }, { z: 0.2, x: sx * 0.8, y: 2.97, rx: 0.36, ry: 0.32, p: 2.4 }, { z: -2.0, x: sx * 0.82, y: 2.97, rx: 0.36, ry: 0.32, p: 2.4 }, { z: -2.5, x: sx * 0.84, y: 2.92, rx: 0.26, ry: 0.24 }], 18)), sk);
    add(g, new THREE.CircleGeometry(0.24, 14), dark, sx * 0.78, 2.95, 0.46);   // 흡입구
    add(g, new THREE.TorusGeometry(0.25, 0.035, 6, 16), steel, sx * 0.78, 2.95, 0.46);
    const ex = new THREE.Group(); ex.position.set(sx * 0.86, 2.95, -2.45); ex.rotation.set(0, sx * 0.5, 0); g.add(ex);
    cyl(ex, 0.2, 0.24, 0.75, olive, 0, 0, -0.32, Math.PI / 2, 0, 0, 10);
    add(ex, new THREE.CircleGeometry(0.19, 12), mat(0x050505, { roughness: 1 }), 0, 0, -0.705, 0, Math.PI, 0);
    for (let i = 0; i < 4; i++) box(g, 0.02, 0.18, 0.3, dark, sx * (1.12 + 0.0), 2.98, -0.4 - i * 0.4, 0, 0, sx * 0.3);   // 엔진 덮개 환기구
  }
  cyl(g, 0.17, 0.17, 0.28, mat(0x2a2c2a, { metalness: 0.5, roughness: 0.3 }), 0, 3.32, -3.05, 0, 0, 0, 12);   // 적외선 방해기
  // 케이블 커터 (조종석 위 · 턱 밑)
  box(g, 0.05, 0.4, 0.06, steel, 0, 2.95, 3.0, -0.5, 0, 0); box(g, 0.05, 0.3, 0.06, steel, 0, 0.55, 4.2, 0.6, 0, 0);
  // 꼬리: 뒤로 젖혀진 수직 꼬리 · 큰 수평 안정판 · 오른쪽에 비스듬히 달린 꼬리 회전날개
  const fm = skinMat(tex, { roughness: 0.7, metalness: 0.2 });
  add(g, wing(2.05, 1.5, 0.75, 1.25, 0.16, 0.12), fm, 0, 2.3, -9.05, 0, 0, Math.PI / 2);
  wings(g, wing(2.15, 0.85, 0.65, 0.12, 0.12, 0.1), fm, 0.18, 2.2, -9.15);
  box(g, 0.3, 0.3, 0.3, olive, 0.12, 3.95, -10.05);   // 꼬리 기어박스
  const tailCant = new THREE.Group(); tailCant.position.set(0.4, 3.95, -10.05); tailCant.rotation.z = 0.35; g.add(tailCant);
  const tail = new THREE.Group(); tailCant.add(tail);
  const bladeM = mat(0x1a1c1a, { roughness: 0.55 }), tipM = mat(0xd8b23a, { roughness: 0.5 });
  cyl(tail, 0.1, 0.1, 0.16, steel, 0, 0, 0, 0, 0, Math.PI / 2, 8);
  for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.rotation.x = i * Math.PI / 2; tail.add(a); box(a, 0.03, 1.2, 0.17, bladeM, 0.02, 0.62, 0); box(a, 0.032, 0.16, 0.18, i % 2 ? tipM : mat(0xa3261d), 0.02, 1.14, 0); }
  const td = disc(1.24, blurTex(4), 0.35); td.rotation.y = Math.PI / 2; td.position.x = 0.04; tailCant.add(td);
  // 주 회전날개: 마스트 · 허브 · 4장 (끝이 뒤로 꺾인 날개) · 진동 흡수 팔 · 흐림 원판
  const RZ = 0.1;
  cyl(g, 0.14, 0.2, 0.55, steel, 0, 3.4, RZ, 0, 0, 0, 10);
  const rotor = new THREE.Group(); rotor.position.set(0, 3.72, RZ); g.add(rotor);
  cyl(rotor, 0.32, 0.26, 0.2, dark, 0, 0, 0, 0, 0, 0, 12); cyl(rotor, 0.1, 0.18, 0.35, steel, 0, 0.25, 0, 0, 0, 0, 8);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; rotor.add(arm);
    box(arm, 0.2, 0.14, 0.7, steel, 0, 0, 0.55);
    const bl = add(arm, wing(7.1, 0.53, 0.53, 0, 0.1, 0.09), bladeM, 0, -0.04, 0.85, 0, -Math.PI / 2, 0); bl.rotation.z = -0.03;
    const tip = add(arm, wing(0.55, 0.53, 0.3, 0.32, 0.09, 0.08), tipM, 0, -0.04 - 0.215, 7.95, 0, -Math.PI / 2, 0); tip.rotation.z = -0.03;
    for (const s of [-1, 1]) cyl(arm, 0.025, 0.025, 0.5, steel, s * 0.2, 0.22, 0.2, 0, 0, s * 0.8, 5);
  }
  const rd = disc(8.4, blurTex(4), 0.32); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 3.64, RZ); g.add(rd);
  // 안테나 · 착륙등 · 항법등 · 점멸등
  box(g, 0.04, 0.5, 0.2, dark, 0, 2.85, -4.6, -0.4, 0, 0); box(g, 0.04, 0.35, 0.15, dark, 0, 0.55, -1.2, 0.4, 0, 0);
  for (const sx of [-1, 1]) cyl(g, 0.01, 0.01, 0.8, dark, sx * 0.2, 2.75, -6.2, -0.9, 0, 0, 4);
  add(g, new THREE.CircleGeometry(0.14, 12), glow(0xfff4d0), 0, 0.72, 3.9, Math.PI / 2 + 0.4, 0, 0);
  add(g, new THREE.SphereGeometry(0.07, 8, 6), glow(0xff3030), -1.25, 2.4, 1.3); add(g, new THREE.SphereGeometry(0.07, 8, 6), glow(0x30ff60), 1.25, 2.4, 1.3);
  const strobe = add(g, new THREE.SphereGeometry(0.08, 8, 6), glow(0xffffff), 0, 4.2, -9.75);
  g.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent && !(o.material.isMeshBasicMaterial); o.receiveShadow = false; } });
  return { g, rotor, tail, strobe };
}

// ═════ 전투기 (공중 지원, 길이 약 15m) ═════
export function jetModel() {
  if (SKIN.ready) {   // 실사 전투기 (쌍발): 불꽃 2개를 한 묶음으로
    const g = new THREE.Group(), burn = new THREE.Group(), OY = -1.05; SKIN.part(g, 'mil/jet', -0.2, OY, 0);
    { const cp = add(g, new THREE.SphereGeometry(0.5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x1a242c, { metalness: 0.9, roughness: 0.08 }), 0, 0.72, 3.9); cp.scale.set(0.95, 1.05, 3.1); }   // 조종석 덮개
    burn.position.set(-0.14, 0.1, -7.9); g.add(burn);
    for (const sx of [-1, 1]) { const b = add(burn, new THREE.SphereGeometry(0.42, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, toneMapped: false }), sx * 0.62, 0, 0); b.scale.z = 1; add(g, new THREE.SphereGeometry(0.1, 6, 4), glow(sx < 0 ? 0xff3030 : 0x30ff60), sx * 6.1, 0.1, -2.6); }
    g.traverse(o => { o.receiveShadow = false; }); return { g, burn };
  }
  seed = 37;
  const g = new THREE.Group();
  const secs = [{ z: -7.0, y: 0, rx: 0.62, ry: 0.56 }, { z: -6.2, y: 0, rx: 0.9, ry: 0.66, p: 2.3 }, { z: -2.5, y: 0.05, rx: 1.22, ry: 0.72, p: 2.6 }, { z: 1.0, y: 0.05, rx: 1.15, ry: 0.8, p: 2.6 }, { z: 3.4, y: 0.12, rx: 0.78, ry: 0.78 }, { z: 5.6, y: 0.05, rx: 0.5, ry: 0.5 }, { z: 7.3, y: -0.05, rx: 0.16, ry: 0.16 }, { z: 7.9, y: -0.08, rx: 0.02, ry: 0.02 }];
  const tex = skin(1024, 1024, '#6b737a', { panel: [8, 14], dirt: 0.3, draw: (c, W, H, k) => {
    sideText(c, W, H, k, 'TF-09', 0.31, 0.22, 34, 'rgba(70,76,82,.9)');
    for (const u of [0.25, 0.75]) emblem(c, u * W, (1 - 0.42) * H, 24 * k, u < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    c.fillStyle = 'rgba(40,44,48,.8)'; c.fillRect(0.5 * W - 40 * k, 0, 80 * k, H * 0.12);   // 배기 그을음
  } });
  const sk = skinMat(tex, { roughness: 0.48, metalness: 0.45 });
  add(g, tube(secs, 26), sk);
  // 흡입구 (양옆 상자형)
  const dark = mat(0x22262a, { metalness: 0.5, roughness: 0.5 });
  for (const sx of [-1, 1]) {
    add(g, tube([{ z: -2.2, x: sx * 1.1, y: -0.12, rx: 0.2, ry: 0.3, p: 3 }, { z: 0.6, x: sx * 1.12, y: -0.12, rx: 0.42, ry: 0.5, p: 3 }, { z: 2.4, x: sx * 1.08, y: -0.12, rx: 0.44, ry: 0.52, p: 3 }], 12), sk);
    const ip = add(g, new THREE.PlaneGeometry(0.8, 0.95), dark, sx * 1.08, -0.12, 2.41); void ip;
  }
  // 조종석 덮개 (유리 + 틀)
  const glass = mat(0x1a2a36, { metalness: 0.95, roughness: 0.05 });
  const cp = add(g, new THREE.SphereGeometry(0.62, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 0.72, 3.3); cp.scale.set(0.82, 0.72, 2.3);
  box(g, 0.06, 0.08, 0.1, dark, 0, 1.15, 3.9);
  // 날개 (뒤로 젖힘) · 꼬리날개 · 기울어진 수직 꼬리 2장
  wings(g, wing(4.7, 5.4, 1.3, 3.9, 0.07, 0.05, -0.12), sk, 0.95, -0.1, 1.4);
  wings(g, wing(2.2, 2.2, 0.9, 1.4, 0.07, 0.05, 0), sk, 0.75, 0.0, -4.4);
  for (const sx of [-1, 1]) add(g, wing(2.3, 2.6, 1.0, 1.8, 0.07, 0.05), sk, sx * 0.62, 0.45, -3.6, 0, 0, Math.PI / 2 - sx * 0.35);
  // 날개 밑 폭탄 · 미사일
  const ord = mat(0x4b5144, { metalness: 0.4 });
  for (const sx of [-1, 1]) { box(g, 0.08, 0.3, 1.2, dark, sx * 2.5, -0.35, -0.2); cyl(g, 0.17, 0.17, 2.1, ord, sx * 2.5, -0.62, -0.2, Math.PI / 2, 0, 0, 10); add(g, new THREE.ConeGeometry(0.17, 0.5, 10), ord, sx * 2.5, -0.62, 1.1, Math.PI / 2, 0, 0); cyl(g, 0.07, 0.07, 2.2, mat(0xc8c8c0), sx * 4.4, -0.25, -0.9, Math.PI / 2, 0, 0, 8); }
  // 배기구 (꽃잎 노즐) + 불꽃
  const noz = cyl(g, 0.6, 0.52, 0.9, dark, 0, 0, -7.4, Math.PI / 2, 0, 0, 16); noz.material = dark.clone(); noz.material.side = THREE.DoubleSide;
  add(g, new THREE.CircleGeometry(0.45, 16), glow(0xff7a20), 0, 0, -7.2, 0, Math.PI, 0);
  const burn = add(g, new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, toneMapped: false })); burn.scale.set(0.9, 0.9, 2.6); burn.position.set(0, 0, -8.6);
  for (const sx of [-1, 1]) add(g, new THREE.SphereGeometry(0.1, 6, 4), glow(sx < 0 ? 0xff3030 : 0x30ff60), sx * 5.6, -0.2, -2.6);
  return { g, burn };
}
