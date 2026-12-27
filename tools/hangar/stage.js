// 격납고 사진 촬영용 3D 장면 (게임은 이 파일을 안 불러옴 → 게임은 찍어 둔 사진 assets/ui/hangar/*.webp 를 씀)
//   찍기: tools/hangar/shoot.cjs (브라우저로 단계마다 촬영) → tools/hangar/pack.py (기본 사진 + 늘어난 장비 조각으로 나눔)
import * as THREE from 'three';
import { planeModel, jetModel } from '../../js/assets/aircraft.js';
import { bombModel, turretModel } from '../../js/assets/facilities.js';
import { DropPod } from '../../js/modes/dropPod.js';
import { bikeModel, buggyModel, lightTankModel } from '../../js/assets/playerVehicles.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const M = (color, roughness = 0.7, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
const add = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p, w, h, d, m, x, y, z, rx, ry, rz) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
const cyl = (p, r0, r1, h, m, x, y, z, rx, ry, rz, n = 16) => add(p, new THREE.CylinderGeometry(r0, r1, h, n), m, x, y, z, rx, ry, rz);
function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
const rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;

// 닫힌 투하 포드를 받침틀에 세워 둔 모습
function podModel() {
  const P = new DropPod(), g = P.g, st = M(0xc99a22, 0.55, 0.3), dk = M(0x17191b, 0.8); P.body.position.y = 1.0;
  add(g, new THREE.TorusGeometry(0.72, 0.06, 8, 28), st, 0, 0.78, 0, Math.PI / 2); add(g, new THREE.TorusGeometry(0.86, 0.05, 8, 28), st, 0, 0.06, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; cyl(g, 0.05, 0.05, 0.76, st, Math.cos(a) * 0.79, 0.42, Math.sin(a) * 0.79, 0, 0, 0, 8); box(g, 0.2, 0.06, 0.2, dk, Math.cos(a) * 0.86, 0.03, Math.sin(a) * 0.86); }
  return g;
}

// 기체 자리 · 카메라 (보는 점, 방향, 높이각, 화면에 담을 너비, 세로 자리 0~1)
const SPOT = {
  cargo: { at: V(-27, 0, -3), look: V(-27, 4.2, -1), az: -0.62, el: 0.115, fit: 43, cy: 0.56 },
  jet: { at: V(24, 0, -1), look: V(24, 2.1, 0.2), az: -0.72, el: 0.13, fit: 21, cy: 0.58 },
};

export function createHangar({ renderer }) {
  let S = null, cam = null, sky = null, key = null, gear = null, up = {}, props = [];

  function build() {
    S = new THREE.Scene(); S.background = new THREE.Color(0x0b0e11); S.fog = new THREE.Fog(0x0b0e11, 95, 230);
    cam = new THREE.PerspectiveCamera(38, 1, 0.5, 260);
    // ── 반사용 빛 상자: 천장 등 줄 + 열린 문 쪽 바깥 빛 ──
    { const E = new THREE.Scene(); E.background = new THREE.Color(0x15191d);
      const pan = (w, h, x, y, z, i, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); };
      for (const x of [-6, -2, 2, 6]) pan(1, 12, x, 7, 0, 5, 0xfff1da);
      pan(16, 6, 0, 2, 10, 1.6, 0xcfe0f2); pan(20, 8, 0, 1, -10, 0.25, 0xffd9a8); pan(20, 20, 0, -6, 0, 0.12, 0x8a8f92);
      const pm = new THREE.PMREMGenerator(renderer), rt = renderer.getRenderTarget(); S.environment = pm.fromScene(E, 0.03).texture; pm.dispose(); renderer.setRenderTarget(rt); }
    S.add(new THREE.HemisphereLight(0xdfe8f2, 0x4a4640, 0.42));
    sky = new THREE.DirectionalLight(0xe6edf5, 1.5); S.add(sky, sky.target); sky.castShadow = true; sky.shadow.mapSize.set(2048, 2048); Object.assign(sky.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 200 }); sky.shadow.bias = -0.0008; sky.shadow.normalBias = 0.07;
    key = new THREE.DirectionalLight(0xfff0da, 2.4); key.position.set(-10, 40, 26); key.target.position.set(0, 0, -2); S.add(key, key.target);
    key.castShadow = true; key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -58, right: 46, top: 34, bottom: -30, near: 5, far: 90 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.radius = 4;
    const rim = new THREE.DirectionalLight(0x9fc3ea, 0.9); rim.position.set(34, 26, -20); S.add(rim);
    const fill = new THREE.DirectionalLight(0xffeedd, 1.9); fill.position.set(-34, 9, 40); S.add(fill);

    // ── 건물 ──
    const r = rng(71);
    const floorT = tex(1024, 1024, (c, W, H) => {
      c.fillStyle = '#62666a'; c.fillRect(0, 0, W, H);
      const blot = (n, s0, s1, col, a0, a1) => { for (let i = 0; i < n; i++) { const s = s0 + r() * s1, x = r() * W, y = r() * H, A = a0 + r() * a1; for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { if (x + ox < -s || x + ox > W + s || y + oy < -s || y + oy > H + s) continue; const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s); g.addColorStop(0, `rgba(${col},${A})`); g.addColorStop(0.55, `rgba(${col},${A * 0.55})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x + ox - s, y + oy - s, s * 2, s * 2); } } };
      blot(150, 30, 150, '126,130,134', 0.05, 0.14); blot(120, 30, 130, '58,60,62', 0.05, 0.13); blot(16, 6, 22, '24,24,24', 0.08, 0.2);
      for (let i = 0; i < 26000; i++) { const v = r() < 0.5 ? 40 : 170; c.fillStyle = `rgba(${v},${v},${v},.07)`; c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
      c.lineCap = 'round'; for (let i = 0; i < 16; i++) { c.strokeStyle = `rgba(22,22,22,${0.04 + r() * 0.07})`; c.lineWidth = 7 + r() * 7; const x = r() * W; c.beginPath(); c.moveTo(x, -20); c.bezierCurveTo(x + r() * 60 - 30, H * 0.3, x + r() * 60 - 30, H * 0.7, x, H + 20); c.stroke(); }   // 바퀴 자국
      c.strokeStyle = 'rgba(20,22,24,.6)'; c.lineWidth = 3; for (const k of [0, 0.5]) { c.beginPath(); c.moveTo(k * W + 2, 0); c.lineTo(k * W + 2, H); c.moveTo(0, k * H + 2); c.lineTo(W, k * H + 2); c.stroke(); }   // 콘크리트 이음매
    }, 8, 9);
    const fl = add(S, new THREE.PlaneGeometry(130, 144), new THREE.MeshStandardMaterial({ map: floorT, color: 0xb4b4b2, roughness: 0.66, metalness: 0, envMapIntensity: 0.55 }), -4, 0, 36, -Math.PI / 2); fl.castShadow = false;
    const line = (w, d, x, z, c = 0xc99a22, ry = 0) => { const o = add(S, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x, 0.012, z, -Math.PI / 2, 0, ry); o.castShadow = false; return o; };
    for (const s of ['cargo', 'jet']) line(0.3, 110, SPOT[s].at.x, 42);   // 유도선
    line(0.18, 60, -1.5, 10, 0xd8d8d2); line(0.18, 60, 3.5, 10, 0xd8d8d2);   // 통로
    const jx = SPOT.jet.at.x; for (const [w, d, x, z] of [[17, 0.16, 0, 10.5], [17, 0.16, 0, -11], [0.16, 21.6, -8.5, -0.25], [0.16, 21.6, 8.5, -0.25]]) line(w, d, jx + x, SPOT.jet.at.z + z, 0xb03a26);   // 무장 구역
    const wallT = tex(512, 512, (c, W, H) => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#565e64'); g.addColorStop(1, '#3c4348'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 32) { c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(x, 0, 7, H); c.fillStyle = 'rgba(0,0,0,.30)'; c.fillRect(x + 20, 0, 9, H); }
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${40 + r() * 30},28,18,${r() * 0.14})`; c.fillRect(r() * W, r() * H, 2 + r() * 5, 20 + r() * 120); }
    }, 18, 2);
    const wall = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.65, metalness: 0.35 }), steel = M(0x3a4147, 0.55, 0.6, { emissive: 0x2a3238, emissiveIntensity: 0.4 }), dark = M(0x1d2124, 0.7, 0.3);
    const ww = add(S, new THREE.PlaneGeometry(120, 20), wall, -4, 10, -31); ww.castShadow = false;
    for (const sx of [-1, 1]) { const o = add(S, new THREE.PlaneGeometry(136, 20), wall, -4 + sx * 58, 10, 37, 0, -sx * Math.PI / 2); o.castShadow = false; }
    box(S, 120, 1.6, 0.5, M(0x24292d, 0.7, 0.2), -4, 0.8, -30.8); { const o = box(S, 120, 0.18, 0.52, M(0xc99a22, 0.6), -4, 1.68, -30.8); o.castShadow = false; }
    for (let x = -60; x <= 52; x += 14) { box(S, 0.7, 20, 0.7, steel, x, 10, -30.4); box(S, 0.5, 0.9, 134, steel, x, 18.4, 36).castShadow = false; for (let z = -28; z < 98; z += 7) box(S, 0.18, 0.18, 7.4, steel, x, 17.3, z + 3.5, 0.28 * ((z / 7 | 0) % 2 ? 1 : -1)).castShadow = false; box(S, 0.3, 0.3, 134, steel, x, 16.4, 36).castShadow = false; }
    add(S, new THREE.PlaneGeometry(120, 136), new THREE.MeshStandardMaterial({ color: 0x2a3035, roughness: 0.95, emissive: 0x20272d, emissiveIntensity: 0.55 }), -4, 19, 36, Math.PI / 2).castShadow = false;
    const lampM = new THREE.MeshBasicMaterial({ color: 0xfff0d4, toneMapped: false });   // 천장 등
    for (let x = -53; x <= 46; x += 14) for (const z of [-20, -6, 8, 22, 36, 50, 64]) { const o = box(S, 5.4, 0.12, 0.5, lampM, x, 17.9, z); o.castShadow = o.receiveShadow = false; box(S, 5.8, 0.25, 0.8, dark, x, 18.08, z).castShadow = false; }
    // 뒷벽 글자 · 문 · 선반
    const sign = (txt, w, x, y, z, col = '#d9dcda', px = 150, ry = 0) => { const T = tex(1024, 192, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = col; c.font = `700 ${px}px Rajdhani, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, H / 2 + 8); }); const o = add(S, new THREE.PlaneGeometry(w, w * 192 / 1024), new THREE.MeshStandardMaterial({ map: T, transparent: true, roughness: 0.8, depthWrite: false }), x, y, z, 0, ry); o.castShadow = o.receiveShadow = false; };
    sign('HEAVY LIFT', 15, -11, 12.4, -30.7); sign('BAY 01', 8, -11, 9.9, -30.7, '#c99a22', 120); sign('STRIKE WING', 17, 53.7, 11.2, -14, '#d9dcda', 150, -Math.PI / 2); sign('BAY 02', 9, 53.7, 8.3, -14, '#c99a22', 120, -Math.PI / 2);
    for (const x of [-1, 4]) { box(S, 3.6, 4.4, 0.3, M(0x4d3a22, 0.7, 0.2), x, 2.2, -30.5); }
    const crateT = (base, dk, wood) => tex(256, 256, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H);
      if (wood) for (let y = 0; y < H; y += 32) { c.fillStyle = `rgba(0,0,0,${r() * 0.16})`; c.fillRect(0, y, W, 32); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, y, W, 2.5); for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(30,16,6,${r() * 0.18})`; c.fillRect(r() * W, y + r() * 30, 20 + r() * 130, 1.4); } }
      else for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(38 + i * 42, 20, 9, H - 40); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(47 + i * 42, 20, 4, H - 40); }
      c.strokeStyle = dk; c.lineWidth = 24; c.strokeRect(10, 10, W - 20, H - 20); if (wood) { c.beginPath(); c.moveTo(14, H - 14); c.lineTo(W - 14, 14); c.stroke(); }
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(20,18,14,${r() * 0.16})`; c.fillRect(r() * W, r() * H, 3 + r() * 22, 1 + r() * 3); } c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; c.strokeRect(23, 23, W - 46, H - 46); });
    const crate = [['#4c5338', '#3d432c', 0], ['#7d6544', '#665135', 1], ['#434c55', '#353d45', 0]].map(([a, d, w]) => new THREE.MeshStandardMaterial({ map: crateT(a, d, w), roughness: w ? 0.88 : 0.62, metalness: w ? 0 : 0.25 }));
    for (let i = 0; i < 12; i++) {   // 벽 쪽 화물 상자: 두 개씩 쌓아 둠
      const x = i % 2 ? -56 + r() * 10 : 41 + r() * 8, z = -28 + (i >> 1) * 1.9, k = 1.2 + r() * 0.8, a = (r() - 0.5) * 0.3; box(S, 1.6 * k, 1.1 * k, 1.2 * k, crate[i % 3], x, 0.55 * k, z, 0, a, 0);
      if (i % 3 === 0) box(S, 1.2 * k, 0.8 * k, 0.9 * k, crate[(i + 1) % 3], x, 1.5 * k, z, 0, a + 0.12, 0); }

    // ── 수송기: 세워 둔 프로펠러 날개 ──
    { const P = planeModel(), g = P.g, C = SPOT.cargo.at; g.position.set(C.x, 2.3, C.z); S.add(g);
      const bl = M(0x1b1e20, 0.5, 0.4), tip = M(0xc99a22, 0.5), hub = M(0x4e5548, 0.5, 0.4);
      for (const d of P.props) { d.visible = false; const h = new THREE.Group(); h.position.copy(d.position); h.rotation.z = 0.3; g.add(h); const R = d.geometry.parameters.radius || 3;
        const sp = add(h, new THREE.SphereGeometry(0.36, 14, 10), hub, 0, 0, 0.05); sp.scale.z = 1.7;
        for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = i * Math.PI / 2; h.add(b); box(b, 0.34, R - 0.55, 0.07, bl, 0, (R - 0.3) / 2 + 0.12, 0, 0, 0.42); box(b, 0.34, 0.22, 0.072, tip, 0, R - 0.3, 0, 0, 0.42); } }
      g.traverse(o => { if (o.isMesh && o.material?.isMeshStandardMaterial) o.castShadow = o.receiveShadow = true; }); }
    // ── 공격기: 착륙 바퀴를 내린 모습 ──
    { const J = jetModel(), g = J.g, C = SPOT.jet.at, Y = 2.05; g.position.set(C.x, Y, C.z); S.add(g); J.burn.visible = false;
      g.traverse(o => { if (!o.isMesh) return; if (o.material.isMeshBasicMaterial && !o.material.map) o.visible = false; else o.castShadow = o.receiveShadow = true; });
      const str = M(0xb9bdbd, 0.35, 0.6), tyre = M(0x15161a, 0.85), rim2 = M(0x8d9294, 0.4, 0.6), door = M(0x3c4146, 0.55, 0.4);
      const leg = (x, z, rr, w, lean) => { const L = new THREE.Group(); L.position.set(x, -Y, z); g.add(L);
        cyl(L, 0.075, 0.09, Y - 0.6, str, 0, rr + (Y - 0.6) / 2 - 0.05, 0, lean); cyl(L, 0.045, 0.045, 1.05, str, 0, rr + 0.62, 0.32, 0.72);
        const n = w > 0.3 ? [0] : [-0.16, 0.16]; for (const dx of n) { cyl(L, rr, rr, w, tyre, dx, rr, 0, 0, 0, Math.PI / 2, 26); cyl(L, rr * 0.55, rr * 0.55, w + 0.02, rim2, dx, rr, 0, 0, 0, Math.PI / 2, 18); }
        box(L, 0.04, 0.75, 0.9, door, x ? Math.sign(x) * 0.42 : 0.3, 1.35, 0, 0, 0, x ? -Math.sign(x) * 0.16 : -0.12); };
      leg(0, 4.6, 0.3, 0.16, 0); leg(-1.3, -1.7, 0.46, 0.34, 0); leg(1.3, -1.7, 0.46, 0.34, 0);
      // 조종석 사다리
      const lad = new THREE.Group(); lad.position.set(C.x + 1.45, 0, C.z + 4.1); lad.rotation.z = 0.2; S.add(lad); const yl = M(0xc99a22, 0.55, 0.2);
      for (const z of [-0.24, 0.24]) box(lad, 0.05, 2.9, 0.05, yl, 0, 1.45, z); for (let y = 0.3; y < 2.9; y += 0.36) box(lad, 0.04, 0.04, 0.48, yl, 0, y, 0); }
    gear = new THREE.Group(); S.add(gear);
  }

  // 사진 위 자리 (u 가로 · v 세로, 0~1) → 바닥의 점
  const ray = new THREE.Raycaster(), hit = V(), ground = new THREE.Plane(V(0, 1, 0), 0);
  const spot = (u, v) => { ray.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), cam); return ray.ray.intersectPlane(ground, hit); };

  // 강화 단계만큼 기체 앞 바닥에 장비를 줄 맞춰 놓음
  function refresh(craft, levels) {
    up = levels || {}; for (const p of props) gear.remove(p); props = [];
    const n = (k) => Math.min(3, up[k] | 0), az = SPOT[craft].az; let elite = false;   // 4단계: 자리는 3단계와 같고 정예 도장 (먹색 + 금빛) + 바닥 주황 빛
    const gilt = (h, r) => {
      h.traverse(o => { if (!o.isMesh || !o.visible) return; const f = (m) => { m = m.clone(); if (!m.color) return m; const L = m.color.getHSL({}); if (m.map) m.color.multiply(new THREE.Color(1.5, 0.98, 0.42)); else m.color.setHSL(0.095, L.l > 0.12 ? 0.72 : 0.2, Math.min(0.46, L.l * 1.05)); if ('metalness' in m) { m.metalness = Math.max(m.metalness, 0.55); m.roughness = Math.min(m.roughness, 0.42); } return m; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); });
      const glow = tex(256, 256, (c, W) => { const q = c.createRadialGradient(W / 2, W / 2, W * 0.12, W / 2, W / 2, W / 2); q.addColorStop(0, 'rgba(255,150,40,.62)'); q.addColorStop(0.55, 'rgba(255,130,30,.4)'); q.addColorStop(1, 'rgba(255,110,20,0)'); c.fillStyle = q; c.fillRect(0, 0, W, W); });
      const d = add(h, new THREE.PlaneGeometry(r * 3, r * 3), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, toneMapped: false }), 0, 0.02, 0, -Math.PI / 2); d.castShadow = d.receiveShadow = false; d.scale.setScalar(1 / h.scale.x);
      const g2 = add(h, new THREE.RingGeometry(r, r + 0.07, 56), new THREE.MeshBasicMaterial({ color: 0xff9a30, toneMapped: false }), 0, 0.03, 0, -Math.PI / 2); g2.castShadow = g2.receiveShadow = false; g2.scale.setScalar(1 / h.scale.x);
    };
    const put = (make, u, v, ry = 0, s = 1, r = 1.2) => { let g = make(); g = g.g || g; const h = new THREE.Group(), q = spot(u, v); h.add(g); h.position.set(q.x, 0, q.z); h.rotation.y = az + ry; h.scale.setScalar(s); h.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.isMeshBasicMaterial && !o.material.map) o.visible = false; } if (o.isSprite) o.visible = false; }); if (elite) gilt(h, r); gear.add(h); props.push(h); };
    const yel = M(0xb98f1c, 0.5, 0.25), blk = M(0x17191b, 0.8), gry = M(0x2c3237, 0.55, 0.45), sil = M(0x9aa1a5, 0.35, 0.7), red = M(0xb23a24, 0.5, 0.1);
    const wheel = (g, x, z, R = 0.26, w = 0.18) => { cyl(g, R, R, w, blk, x, R, z, 0, 0, Math.PI / 2, 22); cyl(g, R * 0.5, R * 0.5, w + 0.02, sil, x, R, z, 0, 0, Math.PI / 2, 16); };
    if (craft === 'cargo') {
      elite = up.mag > 3;
      for (let i = 0; i < 1 + n('mag'); i++) put(podModel, 0.07 + i * 0.056, 0.86, 0.35, 0.72);   // 투하 상자
      elite = up.sen > 3;
      for (let i = 0; i < n('sen'); i++) put(() => turretModel(i === 2, i === 1), 0.325 + i * 0.052, 0.845, 0.35, 1.12);   // 포탑
      elite = up.veh > 3;
      if (n('veh') > 0) put(bikeModel, 0.275, 0.732, 1.0, 1.15, 1.5);
      if (n('veh') > 1) put(() => buggyModel('lav'), 0.19, 0.735, 0.75, 1.05, 2.5);
      if (n('veh') > 2) put(lightTankModel, 0.082, 0.728, 0.75, 1, 3.6);
      return;
    }
    // 폭탄 수레: 난간 · 손잡이 · 바퀴 + 폭탄
    const cart = (nb, nap) => () => { const g = new THREE.Group(); box(g, 1.5, 0.1, 2.7, yel, 0, 0.5, 0); box(g, 1.62, 0.14, 0.1, blk, 0, 0.5, 1.36); box(g, 1.62, 0.14, 0.1, blk, 0, 0.5, -1.36); for (const x of [-0.78, 0.78]) box(g, 0.06, 0.14, 2.7, gry, x, 0.5, 0);
      cyl(g, 0.035, 0.035, 1.5, gry, 0, 0.42, 2.05, Math.PI / 2 - 0.1); box(g, 0.5, 0.05, 0.05, gry, 0, 0.36, 2.78); for (const z of [-0.8, 0.8]) for (const x of [-0.33, 0.33]) box(g, 0.5, 0.12, 0.16, gry, x, 0.6, z);
      for (const x of [-0.72, 0.72]) for (const z of [-0.95, 0.95]) wheel(g, x, z);
      for (let i = 0; i < nb; i++) { const b = bombModel(nap); b.scale.setScalar(0.85); b.position.set(((i % 2) - 0.5) * 0.66, 0.84 + (i > 1 ? 0.5 : 0), 0); g.add(b); } return g; };
    elite = up.bomb > 3;
    for (let i = 0; i < 1 + n('bomb'); i++) put(cart(i === 0 ? 2 : 4, i === 2), 0.08 + i * 0.104, 0.865, 0.95, 0.95);
    // 대형 폭탄 받침
    elite = up.boom > 3;
    for (let i = 0; i < n('boom'); i++) put(() => { const g = new THREE.Group(), b = bombModel(false); b.scale.setScalar(1.6); b.position.y = 1.0; g.add(b); for (const z of [-0.62, 0.62]) { box(g, 1.0, 0.16, 0.18, gry, 0, 0.08, z); for (const x of [-0.34, 0.34]) box(g, 0.12, 0.6, 0.16, gry, x, 0.38, z, 0, 0, x > 0 ? -0.5 : 0.5); } return g; }, 0.04 + i * 0.047, 0.72, 0.75, 0.95);
    // 예비 연료통: 뾰족한 앞뒤 + 꼬리 날개
    elite = up.fast > 3;
    for (let i = 0; i < n('fast'); i++) put(() => { const g = new THREE.Group(), m = M(0x7b8388, 0.38, 0.45), pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24, z = (t - 0.5) * 5; pts.push(new THREE.Vector2(0.46 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0.001, t < 0.3 ? t / 0.6 : t > 0.6 ? 1 - (1 - t) / 0.8 + 0.0 : 0.5) )), 0.7) * (t > 0.6 ? 1 : 1) + 0.004, z)); }
      add(g, new THREE.LatheGeometry(pts, 26), m, 0, 1.0, 0, Math.PI / 2); for (const a of [0, 1, 2]) { const f = new THREE.Group(); f.position.set(0, 1.0, -1.95); f.rotation.z = a * Math.PI * 2 / 3; g.add(f); box(f, 0.03, 0.62, 0.62, m, 0, 0.42, 0); } cyl(g, 0.465, 0.465, 0.07, red, 0, 1.0, 0.55, Math.PI / 2, 0, 0, 26);
      for (const z of [-1.0, 1.0]) { box(g, 0.95, 0.14, 0.16, gry, 0, 0.07, z); for (const x of [-0.32, 0.32]) box(g, 0.1, 0.56, 0.14, gry, x, 0.36, z, 0, 0, x > 0 ? -0.45 : 0.45); } return g; }, 0.2 + i * 0.047, 0.722, 0.75, 0.92);
    // 전원 · 정비차: 흡기 격자 · 문 · 계기판 · 줄 감개
    elite = up.air > 3;
    for (let i = 0; i < n('air'); i++) put(() => { const g = new THREE.Group(); box(g, 1.5, 0.95, 2.5, yel, 0, 0.92, 0); box(g, 1.54, 0.1, 2.54, blk, 0, 0.44, 0); box(g, 1.3, 0.16, 2.2, gry, 0, 1.45, 0);
      for (let k = 0; k < 7; k++) for (const x of [-0.76, 0.76]) box(g, 0.03, 0.05, 0.85, blk, x, 0.68 + k * 0.09, -0.6); for (const x of [-0.76, 0.76]) { box(g, 0.025, 0.7, 0.03, blk, x, 0.92, 0.1); box(g, 0.025, 0.62, 0.8, gry, x, 0.94, 0.68); box(g, 0.035, 0.07, 0.2, sil, x, 1.1, 0.4); }
      box(g, 1.1, 0.42, 0.04, blk, 0, 1.08, 1.27); for (const x of [-0.32, 0, 0.32]) cyl(g, 0.1, 0.1, 0.03, sil, x, 1.12, 1.3, Math.PI / 2); cyl(g, 0.05, 0.05, 0.5, gry, -0.45, 1.72, -0.7); cyl(g, 0.26, 0.26, 0.42, blk, 0.3, 1.66, 0.4, 0, 0, Math.PI / 2, 20); cyl(g, 0.34, 0.34, 0.04, red, 0.08, 1.66, 0.4, 0, 0, Math.PI / 2, 20); cyl(g, 0.34, 0.34, 0.04, red, 0.52, 1.66, 0.4, 0, 0, Math.PI / 2, 20);
      cyl(g, 0.035, 0.035, 1.1, gry, 0, 0.36, 1.75, Math.PI / 2 - 0.12); for (const x of [-0.66, 0.66]) for (const z of [-0.85, 0.85]) wheel(g, x, z, 0.3, 0.22); return g; }, 0.362 + i * 0.05, 0.728 - i * 0.012, 0.35, 0.92);
  }

  // 한 장 찍기: 기체를 화면 왼쪽 칸(가운데 cx · 너비 w)에 두고, 빛 방향을 바꿔 가며 N장을 겹침 → 부드러운 그림자
  function shot(craft, levels, W, H, N = 16, cx = 0.255, w = 0.45) {
    if (!S) build();
    const T = SPOT[craft], asp = W / H, dist = T.fit / 2 / Math.tan(cam.fov * Math.PI / 360) / (asp * w), c = Math.cos(T.el);
    cam.position.set(T.look.x + Math.sin(T.az) * c * dist, T.look.y + Math.sin(T.el) * dist, T.look.z + Math.cos(T.az) * c * dist);
    cam.aspect = asp; cam.lookAt(T.look); cam.setViewOffset(W, H, (0.5 - cx) * W, (0.5 - T.cy) * H, W, H);
    renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setViewport(0, 0, W, H);
    const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d', { willReadFrequently: true }), sum = new Float32Array(W * H * 3);
    cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); refresh(craft, levels); sky.target.position.copy(T.at);
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N, a = i * 2.39996, q = Math.sqrt(u) * 0.95, y = Math.sqrt(1 - q * q);   // 반구 위 고른 점
      sky.position.set(T.at.x + Math.cos(a) * q * 90, y * 90, T.at.z + Math.sin(a) * q * 90);
      const k = Math.sqrt(u) * 3.4; key.position.set(-10 + Math.cos(a) * k, 40, 26 + Math.sin(a) * k);
      renderer.shadowMap.needsUpdate = true; renderer.clear(); renderer.render(S, cam);
      g.drawImage(renderer.domElement, 0, 0); const d = g.getImageData(0, 0, W, H).data; for (let p = 0, o = 0; p < d.length; p += 4) { sum[o++] += d[p]; sum[o++] += d[p + 1]; sum[o++] += d[p + 2]; }
    }
    const im = g.createImageData(W, H), d = im.data; for (let p = 0, o = 0; p < d.length; p += 4) { d[p] = sum[o++] / N + 0.5; d[p + 1] = sum[o++] / N + 0.5; d[p + 2] = sum[o++] / N + 0.5; d[p + 3] = 255; }
    g.putImageData(im, 0, 0); return out;
  }
  return { shot, spots: SPOT };
}
