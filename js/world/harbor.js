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
export function buildHarbor(scene, L, night, { cranes = [], physics = null, bound = 47, containerT = null } = {}) {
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
  if (physics) physics.addStaticBox(0, 2, QUAY_Z - 0.3, 60, 2.5, 0.3); // 바다로 못 떨어지게

  // ───── 컨테이너 (배 위 + 맵 밖 양옆 야적장): 하나의 InstancedMesh ─────
  let cMat = PM ? PM.containerWhite() : null;
  if (!cMat) { cMat = L.get('corrugated', { tint: 0xffffff, repeat: [0.45, 0.45] }).clone(); cMat.metalness = 0.2; cMat.roughness = 0.75; }
  const cGeo = uvBox(new THREE.BoxGeometry(6.06, 2.6, 2.44)); cGeo.translate(0, 1.3, 0);
  const COLS = [0xb5574a, 0x5a7fae, 0x6b8f6c, 0xc9964a, 0x8a8f94, 0xd8d4cc, 0x7a3d32, 0x2f5f8a, 0x9a3c58, 0x47607a];
  const list = [];
  for (const side of [-1, 1]) for (let z = QUAY_Z + 18; z < 44; z += 2.6) for (let x = 54; x < 100; x += 6.4) {
    if ((z > -2 && z < 6) || (x > 72 && x < 79)) continue; // 통로
    const h = 1 + Math.floor(r() * 4.5);
    for (let k = 0; k < h; k++) list.push([side * x, k * 2.6, z, 0]);
  }
  for (let x = -44; x <= 40; x += 6.4) for (const z of [-6.3, -3.8, -1.3, 1.2, 3.7, 6.2]) {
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
  const [RZ0, RZ1] = RAIL, TOP = 27, BOOM = 30, APX = [(RZ0 + RZ1) / 2 - 1.5, 45];
  const parts = [];
  for (const X of [...cranes, -82, 80]) {
    const inside = Math.abs(X) < bound + 10;
    for (const dx of [-8, 8]) {
      for (const z of [RZ0, RZ1]) {
        parts.push(beam([X + dx, 1.2, z], [X + dx, TOP, z], 1.3), box(3.2, 1.2, 1.5, X + dx, 0.6, z));
        for (const w of [-1.1, 1.1]) { const g = new THREE.CylinderGeometry(0.32, 0.32, 0.3, 12); g.rotateX(Math.PI / 2); g.rotateY(Math.PI / 2); g.translate(X + dx + w, 0.32, z + 0.8); parts.push(g); }
        if (physics && Math.abs(X + dx) < bound) { physics.addStaticBox(X + dx, TOP / 2, z, 0.65, TOP / 2, 0.65); physics.addStaticBox(X + dx, 0.6, z, 1.6, 0.6, 0.75); }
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
  // 선미 거주구 (창문 불빛)
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const cx = cv.getContext('2d');
  cx.fillStyle = '#000'; cx.fillRect(0, 0, 128, 128);
  for (let fy = 0; fy < 6; fy++) for (let fx = 0; fx < 8; fx++) if (r() < 0.55) { cx.fillStyle = r() < 0.8 ? '#ffd8a0' : '#cfe4ff'; cx.fillRect(fx * 16 + 4, fy * 20 + 8, 9, 8); }
  const wt = new THREE.CanvasTexture(cv); wt.colorSpace = THREE.SRGBColorSpace;
  const accMat = (i) => new THREE.MeshStandardMaterial({ color: 0xcfcac0, roughness: 0.7, emissive: i === 2 || i === 3 ? 0x000000 : 0xffffff, emissiveMap: i === 2 || i === 3 ? null : wt, emissiveIntensity: 1.2 });
  scene.add(new THREE.Mesh(box(11, 14, 16, -56, DECK + 7, SHIP_Z), [0, 1, 2, 3, 4, 5].map(accMat)));
  scene.add(new THREE.Mesh(mergeGeometries([box(4, 1.2, 22, -53, DECK + 14.6, SHIP_Z), box(4.5, 9, 5, -62, DECK + 16, SHIP_Z), box(0.5, 10, 0.5, -56, DECK + 19, SHIP_Z),
    beam([-20, 0.5, QUAY_Z - 0.2], [-20, DECK + 0.3, SHIP_Z + 8.5], 0.9, 0.08)]), metal(0x3b3f42)));
  sprite(-56, DECK + 24.2, SHIP_Z, 0xffffff, 2.2);
  sprite(-53, DECK + 15.4, SHIP_Z + 11, 0x29ff6a, 1.6);
  for (let x = -44; x <= 46; x += 15) sprite(x, DECK + 2.5, SHIP_Z + 9.4, 0xffc27a, 2.4);
  src(-56, DECK + 10, SHIP_Z + 8, 0xffd0a0, 0.6, 4, true);
  for (let x = -30; x <= 45; x += 25) src(x, DECK + 2.5, SHIP_Z + 9.4, 0xffc27a, 0.5, 1.6, true);

  // 계선 밧줄: 안벽 계선주 → 뱃전
  const ropes = [];
  for (const [bx, sx] of [[-44, -50], [-28, -36], [20, 28], [36, 44]]) ropes.push(beam([bx, 0.4, QUAY_Z + 0.9], [sx, DECK + 0.6, SHIP_Z + 8.7], 0.06));
  scene.add(new THREE.Mesh(mergeGeometries(ropes), new THREE.MeshStandardMaterial({ color: 0x8f7a52, roughness: 0.95 })));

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
