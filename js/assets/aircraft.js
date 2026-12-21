// 항공기 모델: 수송기(화물칸 포함) · 다목적 헬기 · 전투기
//   곡면 동체(단면을 이어 붙인 관) · 날개(대칭 날개 단면) · 캔버스로 그린 도장(패널 라인·리벳·때·글씨)
//   앞 = +z. 각 함수가 돌려주는 이름(g, rotor, tail …)은 insertion.js · strike.js 가 그대로 씀
import * as THREE from 'three';
import { LITE } from '../settings.js';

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
  const aCut = Math.acos(CY / R);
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
  const bt = blurTex(6), props = [];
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
  const beacon = add(g, new THREE.SphereGeometry(0.14, 8, 6), glow(0xff3030), 0, 3.85, -6);

  // ── 화물칸 안 ──
  const inner = mat(0x4a4f48, { roughness: 0.92, emissive: 0x2a0606, side: THREE.DoubleSide });
  const innerTex = skin(1024, 1024, '#575c54', { panel: [14, 10], dirt: 0.2 });
  inner.map = innerTex;
  add(g, tube([{ z: z0 - 3.2, y: CY + 0.4, rx: RI - 0.35, ry: RI - 0.45 }, { z: z0, y: CY, rx: RI, ry: RI, p: 2.2 }, { z: zf - 0.3, y: CY, rx: RI, ry: RI, p: 2.2 }], 28, aCut, Math.PI * 2 - aCut), inner);
  const bulk = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; bulk.lineTo(Math.sin(a) * RI, CY - Math.cos(a) * RI); }
  add(g, new THREE.ShapeGeometry(bulk, 2), inner, 0, 0, zf - 0.3, 0, Math.PI, 0);
  // 바닥 (미끄럼 방지판 + 노란 가장자리 + 화물 롤러 줄)
  const fcv = document.createElement('canvas'); fcv.width = 256; fcv.height = 1024; { const c = fcv.getContext('2d'); c.fillStyle = '#34372f'; c.fillRect(0, 0, 256, 1024);
    for (let y = 0; y < 1024; y += 12) for (let x = (y / 12 % 2) * 6; x < 256; x += 12) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x, y, 7, 3); }
    c.fillStyle = '#b28a1e'; c.fillRect(0, 0, 14, 1024); c.fillRect(242, 0, 14, 1024);
    for (const x of [70, 180]) { c.fillStyle = '#1b1c19'; c.fillRect(x, 0, 12, 1024); for (let y = 0; y < 1024; y += 22) { c.fillStyle = '#6b6d66'; c.fillRect(x + 2, y, 8, 12); } }
    for (let y = 40; y < 1024; y += 120) for (const x of [36, 128, 220]) { c.strokeStyle = '#80827a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 7, 0, 7); c.stroke(); } }
  const ftex = new THREE.CanvasTexture(fcv); ftex.colorSpace = THREE.SRGBColorSpace;
  const floor = mat(0xffffff, { map: ftex, roughness: 0.95, emissive: 0x1a0404 });
  box(g, 3.44, 0.12, zf - 0.3 - z0, floor, 0, -0.06, (zf - 0.3 + z0) / 2);
  // 늑골 (둥근 뼈대)
  const rib = mat(0x2c302b, { roughness: 0.8, metalness: 0.3 }), aR = Math.asin(CY / (RI - 0.06));
  for (let z = z0 + 0.6; z < zf - 0.5; z += 1.25) { const t = add(g, new THREE.TorusGeometry(RI - 0.06, 0.05, 5, 26, Math.PI + 2 * aR), rib, 0, CY, z); t.rotation.z = -aR; }
  // 빨간 그물 의자 (양쪽 벽)
  const scv = document.createElement('canvas'); scv.width = 64; scv.height = 64; { const c = scv.getContext('2d'); c.fillStyle = '#7a1e18'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#4a0f0b'; c.lineWidth = 3; for (let i = 0; i < 64; i += 10) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(64, i); c.stroke(); } }
  const stex = new THREE.CanvasTexture(scv); stex.wrapS = stex.wrapT = THREE.RepeatWrapping; stex.repeat.set(10, 2); stex.colorSpace = THREE.SRGBColorSpace;
  const seat = mat(0xffffff, { map: stex, roughness: 0.95, emissive: 0x160303 }), pipe = mat(0x6c6f68, { metalness: 0.6, roughness: 0.45 });
  for (const sx of [-1, 1]) {
    box(g, 0.5, 0.06, 9.5, seat, sx * 1.35, 0.46, 0.2);
    box(g, 0.04, 0.6, 9.5, seat, sx * 1.62, 0.85, 0.2, 0, 0, sx * 0.12);
    cyl(g, 0.025, 0.025, 9.5, pipe, sx * 1.1, 0.46, 0.2, Math.PI / 2, 0, 0, 6);
    for (let z = -4.2; z <= 4.6; z += 1.1) cyl(g, 0.02, 0.02, 0.46, pipe, sx * 1.12, 0.23, z, 0, 0, 0, 5);
  }
  // 고정줄 케이블 2줄 + 고리
  for (const x of [-0.6, 0.6]) { cyl(g, 0.018, 0.018, 12, pipe, x, H - 0.22, 0.4, Math.PI / 2, 0, 0, 5); for (let z = -4; z < 6; z += 2.3) { const hk = box(g, 0.05, 0.35, 0.04, mat(0xb8a040, { metalness: 0.5 }), x, H - 0.42, z, 0.2, 0, 0); void hk; } }
  // 천장 조명 줄 (빨간 불 ↔ 초록 불 따라 바뀜)
  const lamp = glow(0xff2a1a), lamps = [];
  for (let z = -5; z < 6.5; z += 2.2) lamps.push(box(g, 0.5, 0.04, 0.12, lamp, 0, CY + RI - 0.12, z));
  // 앞쪽 화물 팔레트 (상자 + 그물)
  const crate = mat(0x4d4a36, { roughness: 0.9 }), crate2 = mat(0x3e463a, { roughness: 0.9 }), net = mat(0x1b1d18, { roughness: 1, wireframe: true });
  box(g, 2.2, 0.12, 2.4, pipe, 0, 0.06, 5.6);
  box(g, 1.0, 0.8, 1.1, crate, -0.52, 0.52, 5.0); box(g, 1.0, 0.8, 1.1, crate2, 0.52, 0.52, 5.0); box(g, 1.0, 0.6, 1.1, crate2, -0.52, 0.42, 6.15); box(g, 1.0, 1.0, 1.1, crate, 0.52, 0.62, 6.15); box(g, 0.9, 0.55, 1.0, crate, 0, 1.2, 5.5, 0, 0.1, 0);
  box(g, 2.25, 1.55, 2.45, net, 0, 0.85, 5.6);
  // 둥근 창 (안쪽: 밤하늘 빛이 살짝)
  const port = mat(0x0e1820, { emissive: 0x0c1a24, roughness: 0.1, metalness: 0.8 });
  for (const sx of [-1, 1]) for (let z = -4.5; z < 6; z += 2.6) { const w = add(g, new THREE.CircleGeometry(0.17, 16), port, sx * 1.98, 1.9, z, 0, -sx * Math.PI / 2, 0); w.scale.y = 1.35; }
  // 뒷문 경사로 (내려가 있음) + 문 위 신호등 판
  const ramp = box(g, 3.2, 0.14, 3.4, floor, 0, -0.9, z0 - 1.6, -0.55, 0, 0);
  for (const sx of [-1, 1]) box(g, 0.08, 0.35, 3.4, rib, sx * 1.58, -0.75, z0 - 1.6, -0.55, 0, 0);
  box(g, 0.7, 0.45, 0.08, mat(0x1d1f1e), 0, H - 0.35, z0 + 0.06);
  const red = box(g, 0.22, 0.22, 0.08, glow(0xff2a1a), -0.18, H - 0.35, z0 + 0.13);
  const green = box(g, 0.22, 0.22, 0.08, glow(0x1a2a1a), 0.18, H - 0.35, z0 + 0.13);
  noShadow(g);
  return { g, red, green, inner, floor, ramp, lamp, props, beacon, spin(dt) { for (const p of props) p.rotation.z -= dt * 5; } };
}

// ═════ 다목적 헬기 (앞 = +z, 스키드 밑 y 0) ═════
export function heliModel() {
  seed = 23;
  const g = new THREE.Group();
  const front = [{ z: 3.75, y: 1.5, rx: 0.2, ry: 0.22 }, { z: 3.5, y: 1.48, rx: 0.72, ry: 0.62, p: 2.4 }, { z: 2.95, y: 1.58, rx: 1.08, ry: 0.98, p: 2.6 }, { z: 2.2, y: 1.7, rx: 1.2, ry: 1.08, p: 2.8 }, { z: 1.3, y: 1.74, rx: 1.24, ry: 1.1, p: 3 }];
  const mid = [{ z: 1.3, y: 1.74, rx: 1.24, ry: 1.1, p: 3 }, { z: -1.6, y: 1.76, rx: 1.24, ry: 1.1, p: 3 }];
  const rear = [{ z: -1.6, y: 1.76, rx: 1.24, ry: 1.1, p: 3 }, { z: -2.4, y: 1.95, rx: 1.0, ry: 0.92, p: 2.6 }, { z: -3.1, y: 2.2, rx: 0.56, ry: 0.56 }, { z: -6, y: 2.45, rx: 0.36, ry: 0.36 }, { z: -8.6, y: 2.7, rx: 0.2, ry: 0.22 }, { z: -8.9, y: 2.72, rx: 0.05, ry: 0.05 }];
  const zMin = -8.9, zLen = 3.75 - zMin, vz = (z) => (z - zMin) / zLen;
  const tex = skin(1024, 2048, '#4b5541', { panel: [9, 20], camo: ['#3f4836', '#566048'], draw: (c, W, H, k) => {
    // 조종석 옆창 · 객실 창 (어두운 유리), 글씨, 꼬리 경고 줄
    c.fillStyle = '#0d1418';
    for (const u of [0.25, 0.75]) { c.fillRect(u * W - 70 * k, (1 - vz(2.7)) * H, 140 * k, 150 * k); c.fillRect(u * W - 60 * k, (1 - vz(-1.9)) * H, 110 * k, 70 * k); }
    sideText(c, W, H, k, 'TF-09', 0.27, vz(-4.6), 58);
    sideText(c, W, H, k, '22-417', 0.29, vz(-7.2), 30, 'rgba(225,225,210,.7)');
    for (const u of [0.25, 0.75]) emblem(c, u * W, (1 - vz(-0.2)) * H, 38 * k, u < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#c8c2b0' : '#a3261d'; c.fillRect(0, (1 - vz(-7.9 - i * 0.12)) * H, W, 12 * k); }
    sideText(c, W, H, k, 'NO STEP', 0.38, vz(-3.6), 16, 'rgba(230,220,180,.7)', '700');
  } });
  const sk = skinMat(tex);
  const geos = [tube(front, 28), tube(mid, 28, Math.PI * 0.7, Math.PI * 1.3), tube(mid, 28, -Math.PI * 0.26, Math.PI * 0.26), tube(rear, 28)];
  for (const geo of geos) { const p = geo.attributes.position, uvA = geo.attributes.uv; for (let i = 0; i < p.count; i++) uvA.setY(i, vz(p.getZ(i))); add(g, geo, sk); }
  // 객실 안쪽 (열린 옆문으로 보임) · 의자
  const inside = mat(0x2a2e29, { roughness: 0.95, side: THREE.BackSide, emissive: 0x0a0b0a });
  add(g, tube([{ z: 1.6, y: 1.74, rx: 1.18, ry: 1.04, p: 3 }, { z: -1.9, y: 1.76, rx: 1.18, ry: 1.04, p: 3 }], 24), inside);
  const fabric = mat(0x3d3f33, { roughness: 1 }), steel = mat(0x5b6066, { metalness: 0.6, roughness: 0.45 }), dark = mat(0x18191a, { roughness: 0.6, metalness: 0.3 });
  box(g, 2.0, 0.08, 0.55, fabric, 0, 1.15, -1.35); box(g, 2.0, 0.7, 0.08, fabric, 0, 1.55, -1.62);   // 뒤 의자
  box(g, 0.5, 0.08, 0.55, fabric, -0.55, 1.15, 1.25); box(g, 0.5, 0.08, 0.55, fabric, 0.55, 1.15, 1.25);   // 조종석
  box(g, 1.7, 0.35, 0.4, dark, 0, 1.55, 2.35, -0.4, 0, 0);   // 계기판
  box(g, 2.3, 0.06, 3.2, mat(0x222420, { roughness: 1 }), 0, 0.78, -0.15);   // 바닥
  // 열려 밀려난 옆문 (뒤쪽 바깥)
  for (const sx of [-1, 1]) { const d = add(g, tube([{ z: -0.5, y: 1.76, rx: 1.3, ry: 1.16, p: 3 }, { z: -2.0, y: 1.82, rx: 1.22, ry: 1.1, p: 3 }], 6, sx > 0 ? Math.PI * 0.28 : Math.PI * 1.44, sx > 0 ? Math.PI * 0.56 : Math.PI * 1.72), sk); void d; }
  // 앞 유리 (기수 위쪽) + 아래 창
  const glass = mat(0x0b141b, { metalness: 0.9, roughness: 0.06, transparent: true, opacity: 0.9 });
  const wf = front.slice(1, 4).map(s => ({ ...s, rx: s.rx + 0.025, ry: s.ry + 0.025 }));
  add(g, tube(wf, 16, Math.PI * 0.62, Math.PI * 1.38), glass);
  add(g, tube(front.slice(1, 3).map(s => ({ ...s, rx: s.rx + 0.025, ry: s.ry + 0.025 })), 8, -Math.PI * 0.22, Math.PI * 0.22), glass);
  box(g, 0.05, 0.05, 1.3, mat(0x2f352a), 0, 2.72, 2.75, 0.62, 0, 0);   // 가운데 창틀
  // 엔진 덮개 · 배기구 · 흡입구
  add(g, tube([{ z: 1.3, y: 2.86, rx: 0.06, ry: 0.06 }, { z: 0.9, y: 2.86, rx: 0.62, ry: 0.32, p: 3 }, { z: -1.9, y: 2.86, rx: 0.68, ry: 0.4, p: 3 }, { z: -3.0, y: 2.66, rx: 0.4, ry: 0.28 }, { z: -3.4, y: 2.6, rx: 0.08, ry: 0.08 }], 18, Math.PI / 2, Math.PI * 1.5), sk);
  for (const sx of [-1, 1]) { add(g, new THREE.CircleGeometry(0.2, 12), dark, sx * 0.55, 2.92, 0.7, 0, sx * 0.5, 0); cyl(g, 0.15, 0.17, 0.6, dark, sx * 0.5, 2.95, -2.35, Math.PI / 2 - 0.5, sx * 0.4, 0, 10); }
  // 꼬리날개 · 수평 꼬리
  const fm = skinMat(tex);
  add(g, wing(1.9, 1.3, 0.7, 0.7, 0.14, 0.12), fm, 0, 2.62, -8.05, 0, 0, Math.PI / 2);
  add(g, wing(0.6, 0.8, 0.6, 0.3, 0.14, 0.12), fm, 0, 2.65, -8.1, 0, 0, -Math.PI / 2);
  wings(g, wing(1.05, 0.75, 0.5, 0.25, 0.14, 0.12), fm, 0.15, 2.5, -6.9);
  // 스키드 (앞이 들린 썰매) · 받침 관
  for (const sx of [-1, 1]) {
    cyl(g, 0.065, 0.065, 3.8, steel, sx * 1.25, 0.06, -0.1, Math.PI / 2, 0, 0, 8);
    cyl(g, 0.065, 0.065, 0.7, steel, sx * 1.25, 0.2, 2.0, Math.PI / 2 - 0.55, 0, 0, 8);
    for (const z of [-1.1, 1.2]) cyl(g, 0.055, 0.055, 0.55, steel, sx * 1.2, 0.3, z, 0, 0, sx * 0.2, 8);
    box(g, 0.32, 0.04, 0.5, dark, sx * 1.28, 0.66, 0.4);   // 발판
  }
  for (const z of [-1.1, 1.2]) cyl(g, 0.05, 0.05, 2.45, steel, 0, 0.56, z, 0, 0, Math.PI / 2, 8);
  // 주 회전날개: 허브 + 4장 (끝은 노란 표시) + 흐림 원판
  cyl(g, 0.16, 0.2, 0.55, steel, 0, 3.4, -0.3, 0, 0, 0, 10);
  const rotor = new THREE.Group(); rotor.position.set(0, 3.72, -0.3); g.add(rotor);
  cyl(rotor, 0.28, 0.28, 0.18, dark, 0, 0, 0, 0, 0, 0, 12);
  const bladeM = mat(0x1d1f1d, { roughness: 0.55 }), tipM = mat(0xd8b23a, { roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; rotor.add(arm);
    box(arm, 0.44, 0.05, 7.2, bladeM, 0, -0.06, 3.85, 0.012, 0, 0.06);
    box(arm, 0.45, 0.055, 0.35, tipM, 0, -0.11, 7.3, 0.012, 0, 0.06);
    box(arm, 0.18, 0.12, 0.5, steel, 0, 0, 0.45);
  }
  const rd = disc(7.5, blurTex(4), 0.35); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 3.66, -0.3); g.add(rd);
  // 꼬리 회전날개
  const tail = new THREE.Group(); tail.position.set(0.28, 3.15, -8.35); g.add(tail);
  for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.rotation.x = i * Math.PI / 2; tail.add(a); box(a, 0.03, 0.7, 0.14, bladeM, 0, 0.38, 0); box(a, 0.032, 0.12, 0.15, mat(0xa3261d), 0, 0.7, 0); }
  const td = disc(0.78, blurTex(4), 0.4); td.rotation.y = Math.PI / 2; td.position.set(0.3, 3.15, -8.35); g.add(td);
  // 안테나 · 착륙등 · 항법등 · 점멸등
  box(g, 0.04, 0.5, 0.2, dark, 0, 3.05, -4.2, -0.4, 0, 0); box(g, 0.04, 0.35, 0.15, dark, 0, 0.55, -0.9, 0.4, 0, 0);
  add(g, new THREE.CircleGeometry(0.13, 12), glow(0xfff4d0), 0, 0.68, 2.85, Math.PI / 2 + 0.4, 0, 0);
  add(g, new THREE.SphereGeometry(0.07, 8, 6), glow(0xff3030), -1.28, 2.15, 1.1); add(g, new THREE.SphereGeometry(0.07, 8, 6), glow(0x30ff60), 1.28, 2.15, 1.1);
  const strobe = add(g, new THREE.SphereGeometry(0.08, 8, 6), glow(0xffffff), 0, 3.25, -1.6);
  g.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent && !(o.material.isMeshBasicMaterial); o.receiveShadow = false; } });
  return { g, rotor, tail, strobe };
}

// ═════ 전투기 (공중 지원, 길이 약 15m) ═════
export function jetModel() {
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
