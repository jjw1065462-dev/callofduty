// 인체 레이어 뷰어: 적군 병사 모델의 군복 · 근육 · 장기 · 뼈대(뼈 200개)를 켜고 끄며 돌려 봄
// 군복 = 사진으로 만든 장비(복면·선글라스·셔츠·조끼·장갑·바지·군화)를 미리 구운 파일(assets/gear/worn)로 바로 입힘 → 처음엔 군복만, 나머지 층은 켤 때 만듦
import * as THREE from 'three';
import { createAssetKit } from './assets/index.js';
import { PBRLibrary } from './assets/pbr.js';
import { loadSoldierTemplate, dressSoldier, LOOKS } from './enemies/soldierModel.js';
import { AnatomyRig } from './enemies/anatomy.js';
import { buildBodyLayers } from './enemies/bodyLayers.js';
import { LQ } from './enemies/headLayers.js';
import { loadWorn } from './gear-worn.js';

// 휴대기기(터치): 격자를 성기게 · 화면 배율 낮춤 · 그림자 지도 작게 → 빨리 뜨고 메모리 적게
const touch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
const qp = +new URLSearchParams(location.search).get('q');
const LIT = new URLSearchParams(location.search).has('lit');   // 구운 텍스처 + 일반 재질 (게임과 같은 방식) 비교용
LQ.q = qp > 0 ? qp : touch ? 1.3 : 1;

const $ = (s) => document.querySelector(s);
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(touch ? 1.5 : 2, devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene(); scene.background = new THREE.Color(0x15181b);
{ // 흐린 스튜디오 환경광
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float h = d.y; vec3 c = mix(vec3(.32,.33,.35), vec3(.75,.76,.78), clamp(h*.5+.5,0.,1.)); c += vec3(1.,.95,.88) * pow(max(dot(d, normalize(vec3(-.4,.7,-.6))),0.), 18.) * 1.5; gl_FragColor = vec4(c,1.); }' })));
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, 0.02).texture; p.dispose();
}
scene.add(new THREE.HemisphereLight(0xe4e8ee, 0x3a3532, 0.5));
const key = new THREE.DirectionalLight(0xfff2e2, 2.4); key.position.set(-2.5, 4.5, -3.5); key.castShadow = true; key.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.2, bottom: -0.2, near: 0.5, far: 15 }); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.004;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0xbfd4ff, 0.9); rim.position.set(3, 3, 4); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.MeshStandardMaterial({ color: 0x2b2e31, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 50);
// 궤도 카메라: 모델 앞(-z)에서 시작
const cam = { yaw: Math.PI + 0.45, pitch: 0.08, dist: 4.4, ty: 0.95 };
const VIEWS = { full: { dist: 4.4, ty: 0.95, pitch: 0.08 }, torso: { dist: 2.1, ty: 1.3, pitch: 0.05 }, head: { dist: 0.85, ty: 1.66, pitch: 0.05 }, legs: { dist: 2.3, ty: 0.5, pitch: 0.12 } };
function placeCam() {
  cam.pitch = Math.max(-1.2, Math.min(1.35, cam.pitch)); cam.dist = Math.max(0.35, Math.min(9, cam.dist));
  const c = Math.cos(cam.pitch);
  camera.position.set(Math.sin(cam.yaw) * c * cam.dist, cam.ty + Math.sin(cam.pitch) * cam.dist, Math.cos(cam.yaw) * c * cam.dist);
  camera.lookAt(0, cam.ty, 0);
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// 끌기 = 돌리기, 두 손가락/오른쪽 끌기 = 위아래 이동, 휠/집기 = 확대
const pts = new Map(); let pinch0 = 0, dist0 = 0, ty0 = 0, mid0 = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button });
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = cam.dist; ty0 = cam.ty; mid0 = (a.y + b.y) / 2; } });
canvas.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch0 > 0) cam.dist = dist0 * pinch0 / Math.max(10, d); cam.ty = ty0 + ((a.y + b.y) / 2 - mid0) * 0.003 * cam.dist / 3; }
  else if (p.b === 2 || e.shiftKey) cam.ty += dy * 0.0025 * cam.dist / 3;
  else { cam.yaw -= dx * 0.008; cam.pitch += dy * 0.006; }
});
const up = (e) => { pts.delete(e.pointerId); pinch0 = 0; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist *= Math.exp(e.deltaY * 0.0012); }, { passive: false });

// ───── 모델 ─────
const pbr = new PBRLibrary(renderer, { quality: 'high' });
const kit = createAssetKit(renderer, { textureSize: 512, pbr });
const state = { uniform: true, skin: false, muscle: false, organ: false, bone: false, xray: false, pose: 'idle', build: 'athletic' };
let cur = null;   // { t, root, mixer, actions, rig, layers, bind }
const cache = {};

async function loadBuild(build) {
  if (cache[build]) return cache[build];
  $('#status').textContent = '모델 만드는 중…';
  const t = await loadSoldierTemplate(kit, pbr, { build, rifle: false });
  dressSoldier(t.scene, LOOKS[0], 0);
  const bind = []; t.scene.traverse(o => { if (o.isBone && o.name.startsWith('mixamorig')) bind.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
  const NAME = { bone: '뼈대', organ: '장기', muscle: '근육', skin: '피부' };
  const layers = await buildBodyLayers(t, { onStep: (k) => { $('#status').textContent = `${NAME[k]} 만드는 중…`; }, lazy: ['skin', 'muscle', 'organ', 'bone'] });
  $('#status').textContent = '군복 입히는 중…';
  const worn = await loadWorn(t, build, { lit: LIT, atlasSize: touch ? 1024 : 2048 });
  t.layerCtx.root.add(worn);
  t.scene.getObjectByName('soldierBody').visible = false;   // 예전 절차 군복 대신 사진 장비
  t.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const mixer = new THREE.AnimationMixer(t.scene);
  const actions = { idle: mixer.clipAction(t.clips.Idle), walk: mixer.clipAction(t.clips.Walk), run: mixer.clipAction(t.clips.Run) };
  const rig = new AnatomyRig(t.scene, t.anatomy);
  const o = { t, root: t.scene, mixer, actions, rig, layers, bind, uniform: worn, wornSkin: worn.getObjectByName('gear_skin') };
  console.log(`worn ${build}: ${worn.userData.ms.toFixed(0)} ms`);
  // 휴대기기는 체형 하나만 메모리에 둠
  if (touch) for (const k of Object.keys(cache)) { if (k !== build) { disposeTree(cache[k].root); delete cache[k]; } }
  return (cache[build] = o);
}
function disposeTree(root) { root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) m.dispose(); }); }
let building = 0;
// 피부가 불투명하게 켜져 있을 때 속 층(근육·뼈·장기)의 깊이를 몇 mm 뒤로 밀어, 피부 바로 밑에서 스치는 곳이 비치지 않게 함
const DEPTH_BIAS = { value: 0 };
function biasDepth(mesh) {
  if (!mesh || mesh.userData.biased) return; mesh.userData.biased = true;
  const m = mesh.material, prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.uDepthBias = DEPTH_BIAS;
    sh.vertexShader = 'uniform float uDepthBias;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 pb = projectionMatrix * vec4(mvPosition.xyz * (1.0 + uDepthBias / max(length(mvPosition.xyz), 1e-3)), 1.0); gl_Position.z = pb.z / pb.w * gl_Position.w; }`); };
  m.customProgramCacheKey = () => 'depthBias'; m.needsUpdate = true;
}
function applyLayers() {
  if (!cur) return;
  cur.uniform.visible = state.uniform;
  const L = cur.layers;
  if (cur.wornSkin) cur.wornSkin.visible = !(state.skin && L.skin);   // 드러난 피부 조각: 전체 피부 층이 켜지면 숨김
  // 아직 안 만든 층을 켜면 그때 만듦
  for (const k of ['skin', 'muscle', 'organ', 'bone']) if (state[k] && !L[k]) {
    building++; const c0 = cur;
    L.ensure(k).then(() => { building--; if (!building) $('#status').textContent = ''; if (cur === c0) applyLayers(); }, (e) => { building--; console.error(e); $('#status').textContent = '오류: ' + e.message; });
  }
  for (const k of ['skin', 'muscle', 'organ', 'bone']) if (L[k]) L[k].visible = state[k];
  const see = (mesh, x, op) => { if (!mesh) return; const m = mesh.material; m.transparent = x; m.opacity = x ? op : 1; m.depthWrite = !x; m.needsUpdate = true; mesh.renderOrder = x ? 2 : 0; mesh.castShadow = !x; };
  see(L.muscle, state.xray && (state.organ || state.bone), 0.28);
  see(L.skin, state.xray && (state.muscle || state.organ || state.bone), 0.3);
  if (L.skin) L.skin.renderOrder = L.skin.material.transparent ? 3 : 0;
  for (const k of ['muscle', 'organ', 'bone']) biasDepth(L[k]);
  DEPTH_BIAS.value = L.skin && state.skin && !L.skin.material.transparent ? 0.01 : 0;
  for (const b of document.querySelectorAll('[data-layer]')) b.classList.toggle('on', !!state[b.dataset.layer]);
  for (const b of document.querySelectorAll('[data-pose]')) b.classList.toggle('on', b.dataset.pose === state.pose);
  for (const b of document.querySelectorAll('[data-build]')) b.classList.toggle('on', b.dataset.build === state.build);
}
function applyPose() {
  if (!cur) return;
  const A = cur.actions;
  for (const a of Object.values(A)) a.stop();
  if (state.pose === 'tpose') for (const [o, p, q, s] of cur.bind) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
  else { A[state.pose].reset().play(); cur.mixer.update(state.pose === 'idle' ? 0.6 : 0.3); }
}
async function setBuild(b) {
  state.build = b;
  const o = await loadBuild(b);
  if (cur) scene.remove(cur.root);
  cur = o; scene.add(o.root);
  applyPose(); applyLayers();
  $('#status').textContent = '';
}

for (const b of document.querySelectorAll('[data-layer]')) b.addEventListener('click', () => { state[b.dataset.layer] = !state[b.dataset.layer]; applyLayers(); });
for (const b of document.querySelectorAll('[data-pose]')) b.addEventListener('click', () => { state.pose = b.dataset.pose; applyPose(); applyLayers(); });
for (const b of document.querySelectorAll('[data-build]')) b.addEventListener('click', () => setBuild(b.dataset.build));
for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => Object.assign(cam, VIEWS[b.dataset.view]));
for (const b of document.querySelectorAll('[data-preset]')) b.addEventListener('click', () => {
  const P = { uniform: [1, 0, 0, 0, 0, 0], skin: [0, 1, 0, 0, 0, 0], muscle: [0, 0, 1, 0, 0, 0], organ: [0, 0, 0, 1, 1, 0], bone: [0, 0, 0, 0, 1, 0], xray: [0, 1, 1, 1, 1, 1] }[b.dataset.preset];
  [state.uniform, state.skin, state.muscle, state.organ, state.bone, state.xray] = P.map(Boolean); applyLayers(); });

let last = performance.now(), paused = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (cur) {
    if (state.pose !== 'tpose' && !paused) cur.mixer.update(dt);
    cur.root.updateMatrixWorld(true); cur.rig.update();
  }
  placeCam(); renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
// 시험·스크린숏용
window.__view = { get busy() { return building > 0; }, state, cam, VIEWS, applyLayers, applyPose, setBuild, pause: (v) => { paused = v; }, get cur() { return cur; }, renderer, scene, camera };
setBuild('athletic').then(() => { window.__ready = true; }).catch(e => { console.error(e); $('#status').textContent = '오류: ' + e.message; });
requestAnimationFrame(frame);
