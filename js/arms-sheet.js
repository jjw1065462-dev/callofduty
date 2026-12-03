// 팔 모델 확인용 시트: 참고 이미지 구성(총 파지 / 수류탄 / 손 포즈 / 시점별 / 디테일)대로 칸마다 장면을 그림
import * as THREE from 'three';
import { MaterialLibrary } from './assets/materials.js';
import { makeArms, HAND_POSES, lerpPose } from './assets/arms.js';
import { makeViewmodel } from './assets/viewmodel.js';
import { makeVfxTextures } from './assets/vfx.js';

const $ = s => document.querySelector(s);
const W = 1536, H = 1024, DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sheet = $('#sheet');

// ───── 레이아웃 ─────
const PANELS = [
  { id: 'A', x: 6, y: 6, w: 760, h: 330, title: 'A. 총을 쥔 자세', sub: '(Idle / Aiming / Firing)', cells: [['대기 자세', 'Idle'], ['조준 자세', 'Aiming'], ['발사 자세', 'Firing']] },
  { id: 'B', x: 772, y: 6, w: 758, h: 330, title: 'B. 수류탄 던지는 자세', sub: '(Grenade Throw)', cells: [['준비 자세', 'Ready'], ['던지기 동작', 'Throw'], ['던진 후 자세', 'After Throw']], arrows: true },
  { id: 'E', x: 6, y: 342, w: 1524, h: 330, title: 'E. 손 포즈', sub: '(Hand Poses)', cells: [['열린 손', 'Open'], ['주먹', 'Fist'], ['집게 손', 'Grab'], ['손가락 포인트', 'Point'], ['엄지 올리기', 'Thumbs Up'], ['손 흔들기', 'Wave']] },
  { id: 'F', x: 6, y: 678, w: 760, h: 340, title: 'F. 시점별 팔 표현', sub: '(POV Variations)', cells: [['정면 시점', 'Front'], ['약간 아래 시점', 'Low Angle'], ['약간 위 시점', 'High Angle']] },
  { id: 'G', x: 772, y: 678, w: 758, h: 340, title: 'G. 디테일', sub: '(Glove / Sleeve)', cells: [['손등 · 너클 보호대', 'Back'], ['손바닥', 'Palm'], ['소매 주름 · 손목 벨크로', 'Sleeve']] },
];
const rects = {};
for (const p of PANELS) {
  const el = document.createElement('section'); el.className = 'panel';
  Object.assign(el.style, { left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px' });
  el.innerHTML = `<h2>${p.title} <small>${p.sub}</small></h2>`;
  const n = p.cells.length, cw = (p.w - 8) / n;
  p.cells.forEach(([ko, en], i) => {
    const c = document.createElement('div'); c.className = 'cell';
    Object.assign(c.style, { left: 4 + i * cw + 'px', top: '34px', width: cw + 'px', height: p.h - 38 + 'px' });
    c.innerHTML = `<div class="cap">${ko}<small>(${en})</small></div>`;
    el.appendChild(c);
    rects[p.id + i] = { x: p.x + 4 + i * cw, y: p.y + 34, w: cw, h: p.h - 38 };
    if (p.arrows && i) { const a = document.createElement('div'); a.className = 'arrow'; a.textContent = '›'; a.style.left = 4 + i * cw + 'px'; a.style.top = p.h / 2 + 'px'; el.appendChild(a); }
  });
  sheet.appendChild(el);
}
const gl = $('#gl'); gl.style.display = ''; sheet.appendChild(gl);
function fit() { const s = Math.min(1, innerWidth / W); sheet.style.transform = `scale(${s})`; $('#wrap').style.height = H * s + 'px'; }
addEventListener('resize', fit); fit();

// ───── 렌더러 / 조명 ─────
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H, false);
renderer.setClearColor(0, 0); renderer.setScissorTest(true);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const env = (() => {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float h = d.y; vec3 c = mix(vec3(.16,.16,.17), vec3(.55,.55,.56), smoothstep(-.2,.9,h)); c += vec3(1.,.93,.82) * pow(max(dot(d, normalize(vec3(-.6,.6,.6))),0.), 12.) * 1.6; gl_FragColor = vec4(c,1.); }' })));
  const p = new THREE.PMREMGenerator(renderer); return p.fromScene(s, 0.03).texture;
})();
function studio() {
  const s = new THREE.Scene(); s.environment = env;
  s.add(new THREE.HemisphereLight(0xc8ccd2, 0x2a2826, 0.45));
  const key = new THREE.DirectionalLight(0xffeedd, 2.6); key.position.set(-1.2, 1.6, 1.4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); const c = key.shadow.camera; c.left = c.bottom = -0.8; c.right = c.top = 0.8; c.near = 0.1; c.far = 6; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.004;
  s.add(key);
  const rim = new THREE.DirectionalLight(0xb8cfff, 1.3); rim.position.set(1.5, 0.8, -1.5); s.add(rim);
  return s;
}
const cells = [];
function cell(id, scene, pos, look, fov = 32) {
  const r = rects[id]; const cam = new THREE.PerspectiveCamera(fov, r.w / r.h, 0.01, 20);
  cam.position.set(...pos); cam.lookAt(...look); cells.push({ r, scene, cam });
}
const quat = (...rots) => { const q = new THREE.Quaternion(); for (const [ax, d] of rots) q.premultiply(new THREE.Quaternion().setFromAxisAngle(ax === 'x' ? V(1, 0, 0) : ax === 'y' ? V(0, 1, 0) : V(0, 0, 1), d * DEG)); return q; };

// ───── 장면 ─────
const L = new MaterialLibrary(renderer, 512);
const arms = makeArms(L);
const vm = makeViewmodel(L);
const vfx = makeVfxTextures();
const status = $('#status');
const tick = () => new Promise(r => requestAnimationFrame(() => r()));

function weaponScene(key, pose, extra) {
  const s = studio(); const o = makeViewmodel(L)[key]; const g = o.group; // 소매가 스킨 메시라 복제 대신 새로 생성
  g.position.set(...o[pose]); if (pose === 'hip' && o.hipRot) g.rotation.set(...o.hipRot);
  if (extra) extra(g); s.add(g); return s;
}
function freeArm(side, pos, q, pose, elbow, extra = 0.18) {
  const a = arms.arm(side); a.hand.position.copy(pos); a.hand.quaternion.copy(q); a.setPose(pose);
  a.elbow.copy(elbow); a.extra = extra; a.update(); return a;
}

async function build() {
  // A. 총 파지 (1인칭 시점보다 살짝 뒤에서)
  status.textContent = 'A. 총 파지…'; await tick();
  cell('A0', weaponScene('rifle', 'hip'), [0.02, 0.0, 0.05], [0.07, -0.1, -0.45], 48);
  cell('A1', weaponScene('rifle', 'ads'), [0.05, 0.02, 0.12], [0, -0.04, -0.45], 44);
  cell('A2', weaponScene('rifle', 'hip', g => {
    g.position.z += 0.025; g.rotation.x += 0.05;
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: vfx.flash, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    f.position.set(0, 0.04, -0.78); f.scale.setScalar(0.2); g.add(f);
    const l = new THREE.PointLight(0xffb060, 1.2, 1.2, 2); l.position.set(0, 0.06, -0.7); g.add(l);
  }), [0.02, 0.0, 0.05], [0.06, -0.08, -0.45], 48);

  // B. 수류탄
  status.textContent = 'B. 수류탄…'; await tick();
  cell('B0', weaponScene('grenade', 'hip'), [0.0, 0.02, 0.1], [0.1, -0.1, -0.3], 40);
  {
    const s = studio();
    const nade = makeViewmodel(L).grenade.item; const C = V(0.12, 0.1, -0.3); nade.position.copy(C); s.add(nade);
    const a = arms.arm(1); a.elbow.set(0.2, -0.3, 0.02);
    a.grasp(C, V(1, 0, 0), V(0, -0.15, 1), 0.031, { thumb: [30, 40, 26] }); a.update(); s.add(a.group);
    cell('B1', s, [-0.16, 0.12, 0.0], [0.13, 0.0, -0.3], 42);
  }
  {
    const s = studio();
    const a = freeArm(1, V(0.04, -0.03, -0.42), quat(['x', -12], ['y', 14], ['z', 10]), lerpPose(HAND_POSES.open, HAND_POSES.wave, 0.6), V(0.2, -0.28, -0.04));
    s.add(a.group);
    const nade = vm.grenade.item.clone(); nade.position.set(-0.08, 0.18, -1.3); nade.rotation.set(0.6, 0.3, 0.8); s.add(nade);
    cell('B2', s, [-0.26, 0.12, -0.05], [0.03, -0.03, -0.48], 36);
  }

  // E. 손 포즈: 손가락이 위, 손등이 카메라 쪽
  status.textContent = 'E. 손 포즈…'; await tick();
  const poseCells = [
    ['open', quat(['x', 90], ['y', -12])],
    ['fist', quat(['y', 180], ['x', -40], ['y', -30])],
    ['grab', quat(['x', 70], ['y', 48])],
    ['point', quat(['x', 62], ['y', 26], ['z', -22])],
    ['thumbsUp', quat(['z', -90], ['y', -55])],
    ['wave', quat(['x', 88], ['z', -8])],
  ];
  poseCells.forEach(([name, q], i) => {
    const s = studio();
    const elbow = name === 'thumbsUp' ? V(-0.28, -0.3, -0.4) : name === 'fist' ? V(0.12, -0.3, -0.38) : V(0.04, -0.44, 0.12);
    const a = freeArm(1, V(0, 0, 0), q, HAND_POSES[name], elbow, name === 'thumbsUp' ? 0.4 : 0.1);
    // 손 중심이 칸 가운데 오도록
    a.group.position.y = name === 'thumbsUp' ? 0.0 : 0.02;
    s.add(a.group);
    cell('E' + i, s, [0.03, 0.02, 0.5], [0, -0.03, 0], 36);
  });

  // F. 시점별
  status.textContent = 'F. 시점별…'; await tick();
  const fs = weaponScene('rifle', 'hip');
  cell('F0', fs, [-0.42, 0.02, -0.75], [0.05, -0.12, -0.32], 40);
  cell('F1', fs, [0.36, -0.3, -0.22], [0.03, -0.09, -0.42], 40);
  cell('F2', fs, [0.36, 0.3, 0.12], [0.03, -0.13, -0.33], 40);

  // G. 디테일
  status.textContent = 'G. 디테일…'; await tick();
  {
    const s = studio(); const a = freeArm(1, V(0, 0, 0), quat(['x', 35], ['y', -20]), HAND_POSES.relaxed, V(0.05, -0.35, 0.3), 0.05); s.add(a.group);
    cell('G0', s, [0.02, 0.2, 0.1], [0, 0.0, -0.01], 30);
  }
  {
    const s = studio(); const a = freeArm(1, V(0, 0, 0), quat(['x', 90], ['y', 180], ['y', 15]), lerpPose(HAND_POSES.relaxed, HAND_POSES.open, 0.5), V(0, -0.4, -0.1), 0.05); s.add(a.group);
    cell('G1', s, [0.02, 0.02, 0.3], [0, 0.0, 0], 30);
  }
  {
    const s = studio(); const a = freeArm(1, V(0, 0, 0), quat(['y', 90], ['x', -10]), HAND_POSES.grab, V(0.42, -0.05, 0.02), 0.05); s.add(a.group);
    cell('G2', s, [0.12, 0.06, 0.24], [0.13, -0.005, 0], 32);
  }

  status.textContent = '그리는 중…'; await tick();
  const pr = renderer.getPixelRatio();
  for (const { r, scene, cam } of cells) {
    const y = H - r.y - r.h;
    renderer.setViewport(r.x, y, r.w, r.h); renderer.setScissor(r.x, y, r.w, r.h);
    renderer.render(scene, cam);
  }
  void pr;
  status.textContent = '';
  window.__sheetReady = true;
}
build().catch(e => { status.textContent = '오류: ' + e.message; console.error(e); });
