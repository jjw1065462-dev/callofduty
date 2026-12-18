// 항구: 바다(물결 반사), 안벽(부두 끝 콘크리트 벽 + 방충재 + 계선주), 갠트리 크레인(플레이 구역 안은 다리에 충돌),
// 정박한 화물선(갑판 컨테이너·선실 불빛), 맵 밖 양옆의 컨테이너 야적장과 크레인, 바다 건너 불빛
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { U, NOISE_GLSL, glowTexture } from './night.js';
import { uvBox } from '../assets/geo.js';
import { makePortMaterials } from '../assets/portMaterials.js';

export const QUAY_Z = -36, WATER_Y = -1.6;
export const RAIL = [-22, QUAY_Z + 1.5];       // 크레인 레일 (육지 쪽, 바다 쪽)
const SHIP_Z = QUAY_Z - 12.5, DECK = 7.2;

function makeWater() {
  const mat = new THREE.MeshStandardMaterial({ color: 0x0b1114, roughness: 0.07, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform float uTime;\n' + NOISE_GLSL + `
        float wave(vec2 p) { return vnoise(p * 0.32 + uTime * vec2(0.25, 0.08)) * 0.5 + vnoise(p * 1.1 - uTime * vec2(0.15, 0.45)) * 0.18 + vnoise(p * 3.7 + uTime * vec2(0.6, -0.3)) * 0.05; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 p = vWPos.xz; float e = 0.12, h0 = wave(p);
          vec3 wn = normalize(vec3(-(wave(p + vec2(e, 0.0)) - h0) / e * 0.9, 1.0, -(wave(p + vec2(0.0, e)) - h0) / e * 0.9));
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`);
  };
  mat.customProgramCacheKey = () => 'water';
  return mat;
}

const tmpM = new THREE.Matrix4(), UPY = new THREE.Vector3(0, 1, 0), UPX = new THREE.Vector3(1, 0, 0);
export function beam(a, b, t = 0.8, t2 = t) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const g = new THREE.BoxGeometry(t, t2, len);
  const dir = B.clone().sub(A).normalize();
  tmpM.lookAt(B, A, Math.abs(dir.y) > 0.95 ? UPX : UPY);
  g.applyMatrix4(tmpM); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return g;
}
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

// cranes: 크레인 중심 x 목록. physics 가 있으면 플레이 범위 안 다리·바퀴틀에 충돌
export function buildHarbor(scene, L, night, { cranes = [], physics = null, bound = 47, containerT = null, yard = true, ship = true, gap = null } = {}) {
  const lights = [], blink = [];
  const glow = glowTexture();
  const sprite = (x, y, z, col, s) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
    m.position.set(x, y, z); m.scale.setScalar(s); scene.add(m); return m;
  };
  const src = (x, y, z, col, k, w, water = false) => lights.push({ p: new THREE.Vector3(x, y, z), col, k, w, water });
  const PM = L.pbr ? makePortMaterials(L.pbr) : null;
  const metal = (c, r = 0.55) => PM ? PM.paintedSteel(c, 0.4, 0.5) : new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.5 });
  let s = 99; const r = () => ((s = s * 16807 % 2147483647) / 2147483647);

  // ───── 바다 + 안벽 ─────
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 700), makeWater());
  water.rotation.x = -Math.PI / 2; water.position.set(0, WATER_Y, QUAY_Z - 350); water.receiveShadow = true;
  scene.add(water);
  const concrete = L.get('concrete', { repeat: [0.5, 0.5] });
  scene.add(new THREE.Mesh(uvBox(box(300, 3.4, 1.2, 0, -1.7, QUAY_Z - 0.6)), PM ? PM.quay() : concrete));
  scene.add(new THREE.Mesh(box(300, 0.2, 0.45, 0, 0.1, QUAY_Z + 0.22), new THREE.MeshStandardMaterial({ color: 0xb59a3a, roughness: 0.45 })));
  const fenders = [], rails = [];
  for (let x = -145; x <= 145; x += 8) fenders.push(box(1.3, 1.9, 0.55, x, -0.96, QUAY_Z - 1.45)); // 윗면을 안벽 윗면(0)보다 1cm 아래로
  for (const z of RAIL) rails.push(box(300, 0.05, 0.16, 0, 0.025, z), box(300, 0.01, 0.9, 0, 0.005, z));
  scene.add(new THREE.Mesh(mergeGeometries(fenders), new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.8 })));
  scene.add(new THREE.Mesh(mergeGeometries(rails), metal(0x3a3d40, 0.35)));
  // 바다로 못 떨어지게 (gap: 현문 계단 자리만 비움)
  if (physics && !gap) physics.addStaticBox(0, 2, QUAY_Z - 0.3, bound + 13, 2.5, 0.3);
  else if (physics) { const L0 = -(bound + 13), R0 = bound + 13; physics.addStaticBox((L0 + gap[0]) / 2, 2, QUAY_Z - 0.3, (gap[0] - L0) / 2, 2.5, 0.3); physics.addStaticBox((gap[1] + R0) / 2, 2, QUAY_Z - 0.3, (R0 - gap[1]) / 2, 2.5, 0.3); }

  // ───── 컨테이너 (배 위 + 맵 밖 양옆 야적장): 하나의 InstancedMesh ─────
  let cMat = PM ? PM.containerWhite() : null;
  if (!cMat) { cMat = L.get('corrugated', { tint: 0xffffff, repeat: [0.45, 0.45] }).clone(); cMat.metalness = 0.2; cMat.roughness = 0.75; }
  const cGeo = uvBox(new THREE.BoxGeometry(6.06, 2.6, 2.44)); cGeo.translate(0, 1.3, 0);
  const COLS = [0xb5574a, 0x5a7fae, 0x6b8f6c, 0xc9964a, 0x8a8f94, 0xd8d4cc, 0x7a3d32, 0x2f5f8a, 0x9a3c58, 0x47607a];
  const list = [];
  if (yard) for (const side of [-1, 1]) for (let z = QUAY_Z + 18; z < 44; z += 2.6) for (let x = 54; x < 100; x += 6.4) {
    if ((z > -2 && z < 6) || (x > 72 && x < 79)) continue; // 통로
    const h = 1 + Math.floor(r() * 4.5);
    for (let k = 0; k < h; k++) list.push([side * x, k * 2.6, z, 0]);
  }
  if (ship) for (let x = -44; x <= 40; x += 6.4) for (const z of [-6.3, -3.8, -1.3, 1.2, 3.7, 6.2]) {
    const h = 2 + Math.floor(r() * 4);
    for (let k = 0; k < h; k++) list.push([x, DECK + k * 2.6, SHIP_Z + z, 0]);
  }
  const cont = new THREE.InstancedMesh(cGeo, cMat, list.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  list.forEach(([x, y, z, ry], i) => {
    m4.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(UPY, ry), new THREE.Vector3(1, 1, 1));
    cont.setMatrixAt(i, m4); cont.setColorAt(i, c.setHex(COLS[Math.floor(r() * COLS.length)]).multiplyScalar(0.85 + r() * 0.3));
  });
  cont.castShadow = true; cont.receiveShadow = true;
  scene.add(cont);

  // ───── 갠트리 크레인 ─────
  // 플레이 구역 안 크레인 다리: 보강 링, 무릎 가새, 아래 경고 줄무늬, 바퀴틀(평형 보 + 옆판 사이 바퀴 4개 + 끝 고무 범퍼),
  // 보호망 달린 사다리(바깥쪽 다리), 전기함
  const hazParts = [], darkParts = [], galvParts = [], steelParts = [];
  const hc = document.createElement('canvas'); hc.width = hc.height = 128; const hx = hc.getContext('2d');
  hx.fillStyle = '#e8b417'; hx.fillRect(0, 0, 128, 128); hx.fillStyle = '#151515';
  for (let i = -2; i < 4; i++) { hx.beginPath(); hx.moveTo(i * 64, 128); hx.lineTo(i * 64 + 32, 128); hx.lineTo(i * 64 + 160, 0); hx.lineTo(i * 64 + 128, 0); hx.fill(); }
  const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace; ht.wrapS = ht.wrapT = THREE.RepeatWrapping; ht.repeat.set(2, 2);
  const hazMat = new THREE.MeshStandardMaterial({ map: ht, roughness: 0.6, metalness: 0.25 });
  const cylX = (r, len, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, len, 16); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return g; };
  const cylZ = (r, len, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, len, 18); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
  function craneLeg(parts, x, z, side) {
    parts.push(beam([x, 1.2, z], [x, TOP, z], 1.3));
    for (let y = 6; y < TOP - 1; y += 3.5) parts.push(box(1.46, 0.14, 1.46, x, y, z));                         // 보강 링
    for (const s of [-1, 1]) parts.push(beam([x + s * 0.62, 4.6, z], [x + s * 2.05, 1.45, z], 0.34, 0.62));     // 무릎 가새
    hazParts.push(box(1.36, 2.2, 1.36, x, 2.35, z));                                                         // 경고 줄무늬
    parts.push(box(4.6, 0.6, 1.3, x, 1.15, z));                                                              // 평형 보
    for (const t of [-1.3, 1.3]) {
      for (const sz of [-0.46, 0.46]) parts.push(box(1.72, 0.6, 0.08, x + t, 0.55, z + sz));                  // 대차 옆판
      parts.push(box(1.72, 0.08, 1.0, x + t, 0.88, z));
      for (const w of [-0.44, 0.44]) { galvParts.push(cylZ(0.3, 0.26, x + t + w, 0.3, z)); darkParts.push(cylZ(0.1, 1.0, x + t + w, 0.3, z)); }
    }
    for (const s of [-1, 1]) { darkParts.push(cylX(0.2, 0.36, x + s * 2.48, 1.1, z)); hazParts.push(box(0.06, 0.62, 1.32, x + s * 2.32, 1.15, z)); }
    // 사다리 + 보호망 (크레인 바깥쪽 면)
    const fx = x + side * 0.77, y0 = 1.45, y1 = TOP - 0.2;
    for (const dz of [-0.26, 0.26]) galvParts.push(box(0.06, y1 - y0, 0.06, fx, (y0 + y1) / 2, z + dz));
    for (let y = y0 + 0.3; y < y1; y += 0.3) galvParts.push(box(0.04, 0.035, 0.5, fx, y, z));
    for (let y = 3.6; y < y1; y += 1.5) { const h = new THREE.TorusGeometry(0.4, 0.025, 4, 12, Math.PI); h.rotateX(Math.PI / 2); h.rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2); h.translate(fx, y, z); galvParts.push(h); }
    for (const a of [0.5, 1.2, 1.94, 2.64]) galvParts.push(box(0.04, y1 - 3.6, 0.04, fx + side * Math.sin(a) * 0.4, (3.6 + y1) / 2, z + Math.cos(a) * 0.4));
    // 전기함 (다리 옆면)
    steelParts.push(box(0.9, 1.2, 0.42, x, 4.5, z + (z > RAIL[1] ? -0.86 : 0.86)));
  }
  const [RZ0, RZ1] = RAIL, TOP = 27, BOOM = 30, APX = [(RZ0 + RZ1) / 2 - 1.5, 45];
  const parts = [];
  for (const X of [...cranes, -82, 80]) {
    const inside = Math.abs(X) < bound + 10;
    for (const dx of [-8, 8]) {
      for (const z of [RZ0, RZ1]) {
        if (!inside) {   // 맵 밖 크레인: 멀리서만 보이므로 단순하게
          parts.push(beam([X + dx, 1.2, z], [X + dx, TOP, z], 1.3), box(3.2, 1.2, 1.5, X + dx, 0.6, z));
          for (const w of [-1.1, 1.1]) { const g = new THREE.CylinderGeometry(0.32, 0.32, 0.3, 12); g.rotateX(Math.PI / 2); g.rotateY(Math.PI / 2); g.translate(X + dx + w, 0.32, z + 0.8); parts.push(g); }
          continue;
        }
        craneLeg(parts, X + dx, z, dx < 0 ? -1 : 1);
        if (physics && Math.abs(X + dx) < bound) { physics.addStaticBox(X + dx, TOP / 2, z, 0.65, TOP / 2, 0.65); physics.addStaticBox(X + dx, 0.73, z, 2.62, 0.72, 0.7); }
      }
      parts.push(beam([X + dx, 8, RZ0], [X + dx, 8, RZ1], 1.1, 1.5), beam([X + dx, 8.6, RZ0], [X + dx, TOP - 1, RZ1], 0.4), beam([X + dx, TOP, RZ0], [X, APX[1], APX[0]], 0.8), beam([X + dx, TOP, RZ1], [X, APX[1], APX[0]], 0.8));
    }
    for (const z of [RZ0, RZ1]) parts.push(beam([X - 8.6, TOP, z], [X + 8.6, TOP, z], 1.4, 2.2));
    for (const dx of [-3.2, 3.2]) {
      parts.push(beam([X + dx, BOOM, -8], [X + dx, BOOM, QUAY_Z - 48], 1.2, 2.4));
      for (let z = -10; z > QUAY_Z - 46; z -= 7) parts.push(beam([X + dx, BOOM - 1, z], [X + dx, BOOM + 1, z - 7], 0.25));
      parts.push(beam([X + dx, TOP, RZ0], [X + dx, BOOM, RZ0], 1), beam([X + dx, TOP, RZ1], [X + dx, BOOM, RZ1], 1));
    }
    for (let z = -10; z > QUAY_Z - 48; z -= 10) parts.push(beam([X - 3.2, BOOM + 1.1, z], [X + 3.2, BOOM + 1.1, z], 0.4));
    parts.push(beam([X, APX[1], APX[0]], [X, BOOM + 1, QUAY_Z - 46], 0.3), beam([X, APX[1], APX[0]], [X, BOOM + 1, QUAY_Z - 20], 0.25), beam([X, APX[1], APX[0]], [X, BOOM + 1, -10], 0.35));
    parts.push(box(9, 5, 9, X, BOOM + 3.5, -12.5), box(5, 2.6, 6, X, BOOM - 1.6, SHIP_Z), box(2.6, 2.4, 3, X + 1.6, BOOM - 3.8, SHIP_Z));
    const sy = 14 + r() * 6;
    parts.push(box(2.8, 0.5, 12.2, X, sy, SHIP_Z));
    for (const [ox, oz] of [[-1, -4], [1, -4], [-1, 4], [1, 4]]) parts.push(beam([X + ox * 1.2, BOOM - 3, SHIP_Z + oz * 0.5], [X + ox, sy + 0.3, SHIP_Z + oz], 0.06));
    for (const z of [QUAY_Z - 2, SHIP_Z, QUAY_Z - 24]) { sprite(X, BOOM - 1.4, z, 0xfff0d8, 5); src(X, BOOM - 1.4, z, 0xffe8c8, 0.7, 2.6, true); }
    sprite(X + 1.6, BOOM - 3.8, SHIP_Z + 1.6, 0xffe3a0, 1.4);
    if (inside) { sprite(X, 9, RZ0 + 0.8, 0xffd8a8, 1.6); sprite(X, 9, RZ1 - 0.8, 0xffd8a8, 1.6); }
    blink.push(sprite(X, APX[1] + 0.6, APX[0], 0xff2a1a, 2.4), sprite(X - 3.2, BOOM + 1.6, QUAY_Z - 48, 0xff2a1a, 2), sprite(X + 3.2, BOOM + 1.6, QUAY_Z - 48, 0xff2a1a, 2));
  }
  const crane = new THREE.Mesh(mergeGeometries(parts), PM ? PM.crane(0x6f93ad) : metal(0x5d7f96, 0.6));
  crane.castShadow = true; crane.receiveShadow = true; scene.add(crane);
  for (const [list, mat] of [[hazParts, hazMat], [darkParts, new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.85 })], [galvParts, metal(0x8d9396)], [steelParts, metal(0x4a4e52)]]) {
    if (!list.length) continue;
    const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  }

  if (ship) {
  // ───── 화물선 ─────
  const hullShape = new THREE.Shape([[-62, -9], [44, -9], [60, -2], [63, 0], [60, 2], [44, 9], [-62, 9], [-65, 5.5], [-65, -5.5]].map(([x, y]) => new THREE.Vector2(x, y)));
  const hull = (y0, y1, color) => {
    const g = new THREE.ExtrudeGeometry(hullShape, { depth: y1 - y0, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); g.translate(-4, y0, SHIP_Z);
    const m = new THREE.Mesh(g, PM ? (color === 0x5a1d16 ? PM.hull(0xd0a8a0) : PM.paintedSteel(color, 0.14, 0.15)) : new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.3 })); scene.add(m); return m;
  };
  hull(-6, 0.6, 0x5a1d16); hull(0.6, DECK, 0x15191c);
  // 뱃전 난간
  const rail = [];
  for (let x = -64; x <= 40; x += 2) rail.push(box(0.05, 1.1, 0.05, x, DECK + 0.55, SHIP_Z + 8.9));
  rail.push(box(104, 0.06, 0.06, -12, DECK + 1.1, SHIP_Z + 8.9));
  scene.add(new THREE.Mesh(mergeGeometries(rail), metal(0x9aa0a4)));
  // 선미 거주구: 4개 층(층마다 창 줄·불빛·녹물), 돌출 갑판+난간, 맨 위 선교(양옆 날개·띠 유리창), 굴뚝(띠·배기관), 레이더 마스트, 구명정
  {
    const X0 = -61.5, X1 = -50.5, Z = SHIP_Z, FL = 2.8;
    const white = PM ? PM.paintedSteel(0xe8e5dc, 0.22, 0.6) : new THREE.MeshStandardMaterial({ color: 0xe0ddd4, roughness: 0.6, metalness: 0.2 });
    // 한 층 벽면 텍스처 (wm × FL m): 흰 도장 + 창(유리) + 녹물, 발광 맵 = 불 켜진 창
    const deckFace = (wm, bridge = false) => {
      const PX = 28, W = Math.round(wm * PX), H = Math.round(FL * PX);
      const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
      const [cm, xm] = mk(), [ce, xe] = mk();
      xm.fillStyle = '#dcd8ce'; xm.fillRect(0, 0, W, H); xe.fillStyle = '#000'; xe.fillRect(0, 0, W, H);
      xm.fillStyle = 'rgba(70,60,50,0.18)'; xm.fillRect(0, H - 6, W, 6);
      if (bridge) {   // 선교: 이어진 띠 유리창 (계기 불빛)
        xm.fillStyle = '#1a2026'; xm.fillRect(0, H * 0.18, W, H * 0.45);
        for (let x = 0; x < W; x += PX * 1.2) { xm.fillStyle = '#cfcac0'; xm.fillRect(x, H * 0.18, 4, H * 0.45); }
        for (let i = 0; i < W / 18; i++) { xe.fillStyle = r() < 0.6 ? 'rgba(90,200,140,0.55)' : 'rgba(255,170,80,0.5)'; xe.fillRect(r() * W, H * (0.45 + r() * 0.15), 3, 2); }
        xe.fillStyle = 'rgba(60,70,80,0.35)'; xe.fillRect(0, H * 0.2, W, H * 0.4);
      } else {
        const n = Math.max(2, Math.floor(wm / 2.2)), step = W / n;
        for (let i = 0; i < n; i++) {
          const x = step * i + step / 2 - PX * 0.55, y = H * 0.3, w = PX * 1.1, h = PX * 0.95, k = r();
          xm.fillStyle = '#2a3036'; xm.fillRect(x, y, w, h); xm.strokeStyle = '#b9b4aa'; xm.lineWidth = 3; xm.strokeRect(x, y, w, h);
          xm.fillStyle = 'rgba(120,70,40,0.22)'; xm.fillRect(x + w * 0.2 + r() * w * 0.5, y + h, 2, H * 0.25 + r() * H * 0.2); // 녹물 줄
          if (k < 0.45) {
            const g = xe.createLinearGradient(0, y, 0, y + h); const cool = k < 0.08;
            g.addColorStop(0, cool ? '#bcd4ee' : '#ffd8a0'); g.addColorStop(1, cool ? '#4a5a70' : '#9a6a38');
            xe.fillStyle = g; xe.fillRect(x + 2, y + 2, w - 4, h - 4);
            if (k > 0.22) { xe.fillStyle = 'rgba(0,0,0,0.55)'; xe.fillRect(x + 2, y + 2, w * 0.35, h - 4); }   // 커튼
          }
        }
      }
      const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
      return new THREE.MeshStandardMaterial({ map: T(cm, true), emissiveMap: T(ce, true), emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.6, metalness: 0.15 });
    };
    // 층 상자: [+x 앞, -x 뒤, 위, 아래, +z 안벽 쪽, -z 바다 쪽]
    const tier = (x0, x1, z0, z1, y, bridge = false) => {
      const g = box(x1 - x0, FL, z1 - z0, (x0 + x1) / 2, y + FL / 2, (z0 + z1) / 2);
      const side = deckFace(x1 - x0, bridge), front = deckFace(z1 - z0, bridge);
      scene.add(new THREE.Mesh(g, [front, white, white, white, side, side]));
    };
    for (let i = 0; i < 4; i++) tier(X0 + (i === 3 ? 2.5 : 0), X1, Z - 8, Z + 8, DECK + i * FL);
    tier(-56, X1 + 0.3, Z - 10.5, Z + 10.5, DECK + 4 * FL, true);              // 선교 (양옆 날개가 뱃전 밖으로)
    // 돌출 갑판 + 난간 (앞·양옆)
    const deckGeo = [], railGeo = [];
    for (let i = 1; i <= 4; i++) {
      const y = DECK + i * FL, xb = i === 4 ? -59.5 : X0 - 0.2;
      deckGeo.push(box(X1 + 0.7 - xb, 0.2, 17.4, (xb + X1 + 0.7) / 2, y + 0.1, Z));
      const edges = [[[X1 + 0.65, Z - 8.65], [X1 + 0.65, Z + 8.65]], [[xb, Z + 8.65], [X1 + 0.65, Z + 8.65]], [[xb, Z - 8.65], [X1 + 0.65, Z - 8.65]]];
      for (const [[ax, az], [bx, bz]] of edges) {
        const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 1.4);
        for (let k = 0; k <= n; k++) { const t = k / n; railGeo.push(box(0.05, 1.0, 0.05, ax + (bx - ax) * t, y + 0.7, az + (bz - az) * t)); }
        for (const h of [0.55, 1.18]) railGeo.push(beam([ax, y + h, az], [bx, y + h, bz], 0.05));
      }
    }
    deckGeo.push(box(6.4, 0.25, 21.4, -53.1, DECK + 5 * FL + 0.12, Z));          // 선교 지붕
    scene.add(new THREE.Mesh(mergeGeometries(deckGeo), white));
    scene.add(new THREE.Mesh(mergeGeometries(railGeo), metal(0xd8d6d0)));
    // 굴뚝: 회색 몸통 + 붉은 띠 + 검은 꼭대기 + 배기관 2개
    const fx = -59, fy = DECK + 4 * FL, fh = 9.5;
    scene.add(new THREE.Mesh(box(4.2, fh, 5.4, fx, fy + fh / 2, Z), metal(0xb9bab4)));
    scene.add(new THREE.Mesh(box(4.3, 1.6, 5.5, fx, fy + fh - 2.4, Z), metal(0xa8241c)));
    scene.add(new THREE.Mesh(mergeGeometries([box(4.3, 0.9, 5.5, fx, fy + fh - 0.45, Z), new THREE.CylinderGeometry(0.32, 0.32, 1.4, 14).translate(fx - 0.6, fy + fh + 0.6, Z - 1), new THREE.CylinderGeometry(0.32, 0.32, 1.4, 14).translate(fx + 0.6, fy + fh + 0.6, Z + 1)]), metal(0x1d1f20)));
    // 레이더 마스트 (선교 지붕 위): 기둥, 가로 활대, 레이더 스캐너 2개, 안테나
    const mx = -53.5, my = DECK + 5 * FL + 0.25;
    const mast = [box(0.35, 7, 0.35, mx, my + 3.5, Z), box(0.18, 0.18, 6, mx, my + 5.6, Z), box(1.2, 0.12, 1.2, mx, my + 4.2, Z),
      box(0.3, 0.22, 4.4, mx, my + 4.55, Z), box(0.3, 0.6, 0.3, mx, my + 4.3, Z), box(0.25, 0.18, 3, mx + 1.6, my + 1.2, Z + 3), box(0.25, 0.5, 0.25, mx + 1.6, my + 0.9, Z + 3),
      box(0.06, 2.4, 0.06, mx, my + 8.2, Z), box(0.05, 1.6, 0.05, mx, my + 6.4, Z + 2.6), box(0.05, 1.6, 0.05, mx, my + 6.4, Z - 2.6)];
    scene.add(new THREE.Mesh(mergeGeometries(mast), metal(0x3b3f42)));
    // 구명정 (주황 폐쇄형, 안벽 쪽 뱃전 밖 대빗에 걸림)
    const lb = new THREE.CapsuleGeometry(1.15, 5.2, 6, 14); lb.rotateZ(Math.PI / 2); lb.scale(1, 0.85, 1); lb.translate(-56, DECK + 6.6, Z + 10);
    scene.add(new THREE.Mesh(lb, new THREE.MeshStandardMaterial({ color: 0xe5601b, roughness: 0.5 })));
    scene.add(new THREE.Mesh(mergeGeometries([box(5.6, 0.35, 1.7, -56, DECK + 7.45, Z + 10), ...[-58.4, -53.6].flatMap(x => [beam([x, DECK + 5.6, Z + 7.9], [x, DECK + 9.2, Z + 9.2], 0.3, 0.4), beam([x, DECK + 9.2, Z + 9.2], [x, DECK + 8.9, Z + 10.2], 0.25)])]), metal(0x9aa0a4)));
    sprite(mx, my + 9.5, Z, 0xffffff, 2.2);
  }
  // 현문 사다리 (안벽 → 갑판)
  scene.add(new THREE.Mesh(beam([-20, 0.5, QUAY_Z - 0.2], [-20, DECK + 0.3, SHIP_Z + 8.5], 0.9, 0.08), metal(0x3b3f42)));
  sprite(-51, DECK + 12.9, SHIP_Z + 10.7, 0x29ff6a, 1.6);
  for (let x = -44; x <= 46; x += 15) sprite(x, DECK + 2.5, SHIP_Z + 9.4, 0xffc27a, 2.4);
  src(-56, DECK + 10, SHIP_Z + 8, 0xffd0a0, 0.6, 4, true);
  for (let x = -30; x <= 45; x += 25) src(x, DECK + 2.5, SHIP_Z + 9.4, 0xffc27a, 0.5, 1.6, true);

  // 계선 밧줄: 안벽 계선주 → 뱃전
  const ropes = [];
  for (const [bx, sx] of [[-44, -50], [-28, -36], [20, 28], [36, 44]]) ropes.push(beam([bx, 0.4, QUAY_Z + 0.9], [sx, DECK + 0.6, SHIP_Z + 8.7], 0.06));
  scene.add(new THREE.Mesh(mergeGeometries(ropes), new THREE.MeshStandardMaterial({ color: 0x8f7a52, roughness: 0.95 })));

  }

  // 먼 바다 건너편 불빛
  const far = [];
  for (let i = 0; i < 160; i++) far.push((r() - 0.5) * 900, 1 + r() * r() * 18, -220 - r() * 60);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(far, 3));
  scene.add(new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffc890, size: 2.2, map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.35 })));

  for (const l of lights) night.addSource(l.p, l.col, l.k, l.w, l.water);

  let t = 0, horn = 25 + Math.random() * 20;
  return {
    update(dt, audio) {
      t += dt;
      if ((horn -= dt) <= 0) { horn = 70 + Math.random() * 60; audio?.foghorn?.(); }
      const on = (t % 1.6) < 0.8;
      for (const b of blink) b.material.opacity = on ? 1 : 0.08;
    },
  };
}
