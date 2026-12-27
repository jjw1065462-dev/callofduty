// 워커 뼈대·애니메이션 시험 페이지
import * as THREE from 'three';
import { RiggedZombie, loadRigged } from './enemies/zombieRig.js';

const $ = (s) => document.querySelector(s);
const view = $('#view'), canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1b2024);
const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
scene.add(new THREE.HemisphereLight(0xd8dde2, 0x3a3835, 0.9));
const sun = new THREE.DirectionalLight(0xfff1de, 2.6); sun.position.set(-3, 6, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0xbfd4ff, 1.0); rim.position.set(3, 3, -4); scene.add(rim);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x34373a, roughness: 0.92 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const grid = new THREE.GridHelper(200, 400, 0x4c5257, 0x3d4247); grid.position.y = 0.002; scene.add(grid);

const orbit = { yaw: 0.7, pitch: 0.12, dist: 4.4, target: new THREE.Vector3(0, 0.95, 0) };
const SPEED = { walker: [0.75, 0.75], hunter: [1.6, 6], high: [1.4, 3.4], armor: [0.8, 1.3], warrior: [1.4, 2.6], dash: [1.8, 7.2], bruiser: [1.8, 2.6], charger: [2.5, 13], giga: [2.2, 3], citadel: [2.6, 15] };
const CAM = { walker: [4.4, 0.95], hunter: [4.4, 0.8], high: [6.2, 1.4], armor: [4.4, 0.95], warrior: [7, 1.6], dash: [6.4, 1.3], bruiser: [8, 1.8], charger: [16, 3.2], giga: [26, 6.5], citadel: [46, 8] };
let kind = 'walker', run = false;
const cache = {};
let Z = null, main = null, helper = null, horde = [], mode = 'idle', slow = false;
const stat = $('#stat');

async function init() { await setKind('walker'); requestAnimationFrame(loop); }
async function setKind(k) {
  $('#loading').hidden = false;
  Z = cache[k] ||= await loadRigged(k); kind = k;
  if (main) scene.remove(main.root);
  if (helper) { scene.remove(helper); helper = null; $('#tBones').classList.remove('on'); }
  main = new RiggedZombie(Z); scene.add(main.root);
  document.querySelectorAll('#types [data-z]').forEach(b => b.classList.toggle('on', b.dataset.z === k));
  $('#loading').hidden = true;
  setMode('idle');
}
document.querySelectorAll('#types [data-z]').forEach(b => b.onclick = () => setKind(b.dataset.z));
function clearHorde() { for (const h of horde) scene.remove(h.root); horde = []; }
function setMode(m) {
  document.querySelectorAll('nav [data-a]').forEach(b => b.classList.toggle('on', b.dataset.a === m || (m === 'idle' && false)));
  if (m === 'hit' || m === 'stagger') { const back = new THREE.Vector3(Math.random() - 0.5, 0, -1); main.hit(back, m === 'hit' ? 1 : 1.6); flash(m); return; }
  if (m === 'stun') { main.play('stun'); mode = 'stun'; return; }
  run = m === 'run'; if (run) m = 'walk';
  mode = m; clearHorde(); main.root.visible = true;
  main.root.position.set(0, 0, 0); main.root.rotation.y = 0;
  if (m === 'horde') {
    main.root.visible = false;
    for (let i = 0; i < 20; i++) {
      const z = new RiggedZombie(Z); scene.add(z.root);
      const sp = Z.scale; z.root.position.set(((i % 5 - 2) * 1.1 + Math.random() * 0.4) * sp, 0, (-Math.floor(i / 5) * 1.3 - Math.random() * 0.5) * sp);
      z.root.rotation.y = (Math.random() - 0.5) * 0.3; z.walkSpeed = SPEED[kind][0] * (0.75 + Math.random() * 0.5); z.play('walk'); horde.push(z);
    }
    orbit.dist = 11; orbit.target.set(0, 0.9, -1.5);
  } else {
    orbit.dist = CAM[kind][0];
    main.play(m === 'dead' ? 'dead' : m === 'attack' || m === 'attack2' ? 'attack' : m === 'walk' ? 'walk' : 'idle', m === 'attack2' ? 'stomp' : '');
  }
  document.querySelectorAll('nav [data-a]').forEach(b => b.classList.toggle('on', b.dataset.a === m));
}
function flash(m) { const b = document.querySelector(`[data-a="${m}"]`); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 300); }
document.querySelectorAll('nav [data-a]').forEach(b => b.onclick = () => setMode(b.dataset.a));
$('#tBones').onclick = () => {
  $('#tBones').classList.toggle('on');
  if (helper) { scene.remove(helper); helper = null; }
  else { helper = new THREE.SkeletonHelper(main.root); helper.material.depthTest = false; helper.material.linewidth = 2; scene.add(helper); }
  for (const m of main.meshes) { m.material = $('#tBones').classList.contains('on') ? ghost() : m.userData.mat || m.material; }
};
let GHOST = null; const ghost = () => { for (const m of main.meshes) m.userData.mat ??= m.material; return GHOST || (GHOST = Object.assign(main.meshes[0].material.clone(), { transparent: true, opacity: 0.35, depthWrite: false })); };
$('#tSlow').onclick = () => { slow = !slow; $('#tSlow').classList.toggle('on', slow); };

let lk = '', LK = 1;
let last = performance.now(), acc = 0, frames = 0, fps = 0;
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.05, (now - last) / 1000); last = now; if (slow) dt *= 0.25; if (window.__rig.freeze) dt = 0;
  acc += (now - last) || 0; frames++;
  if (mode === 'walk') {
    const v = SPEED[kind][run ? 1 : 0]; main.update(dt, v); main.root.position.z += v * dt;
    if (main.root.position.z > 30) main.root.position.z -= 60;
    orbit.target.set(0, window.__rig.ty ?? CAM[kind][1], main.root.position.z);
  } else if (mode === 'horde') {
    for (const z of horde) { z.update(dt, z.walkSpeed); z.root.translateZ(z.walkSpeed * dt); if (z.root.position.z > 6) z.root.position.z -= 12; }
  } else {
    main.update(dt, 0);
    if ((mode === 'attack' || mode === 'attack2') && main.stateT > 2.6) main.play('attack', mode === 'attack2' ? 'stomp' : '');
    if (mode === 'stun' && main.stateT > 3) main.play('stun');
    if (mode === 'dead' && main.stateT > 3.5) main.play('dead');
    orbit.target.set(0, window.__rig.ty ?? CAM[kind][1] * (mode === 'dead' ? 0.5 : 1), 0);
  }
  const t = orbit.target, d = orbit.dist;
  camera.position.set(t.x + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * d, t.y + Math.sin(orbit.pitch) * d, t.z + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * d);
  camera.lookAt(t);
  if (lk !== kind) { lk = kind; LK = Math.max(1, CAM[kind][0] / 7); const c = sun.shadow.camera, r = 6 * LK; c.left = c.bottom = -r; c.right = c.top = r; c.far = 30 * LK; c.updateProjectionMatrix(); sun.shadow.normalBias = 0.02 * LK; }   // 큰 놈은 조명 · 그림자 범위도 크게
  sun.position.set(t.x - 3 * LK, 6 * LK, t.z + 4 * LK); sun.target.position.copy(t);
  renderer.render(scene, camera);
  fpsT += dt; fpsN++; if (fpsT > 0.5) { stat.textContent = `${Math.round(fpsN / fpsT)} fps · 그리기 ${renderer.info.render.calls} · 삼각형 ${(renderer.info.render.triangles / 1000).toFixed(0)}k`; fpsT = 0; fpsN = 0; }
}
let fpsT = 0, fpsN = 0;
void acc; void fps;
function resize() { const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
// 돌리기 · 확대 · 탭하면 그쪽에서 맞음
const ptr = new Map(); let moved = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; });
canvas.addEventListener('pointermove', (e) => {
  const p = ptr.get(e.pointerId); if (!p) return;
  if (ptr.size === 2) { const o = [...ptr.values()], d0 = Math.hypot(o[0][0] - o[1][0], o[0][1] - o[1][1]); ptr.set(e.pointerId, [e.clientX, e.clientY]); const n = [...ptr.values()], d1 = Math.hypot(n[0][0] - n[1][0], n[0][1] - n[1][1]); if (d0 > 0) orbit.dist *= d0 / d1; moved += 10; return; }
  moved += Math.abs(e.clientX - p[0]) + Math.abs(e.clientY - p[1]);
  orbit.yaw -= (e.clientX - p[0]) * 0.006; orbit.pitch = Math.max(-0.3, Math.min(1.3, orbit.pitch + (e.clientY - p[1]) * 0.004));
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
});
canvas.addEventListener('pointerup', (e) => {
  ptr.delete(e.pointerId);
  if (moved < 6 && main && mode !== 'horde') {   // 탭: 카메라 쪽에서 쏜 것처럼
    const dir = main.root.position.clone().setY(1).sub(camera.position).normalize();
    main.hit(dir.applyQuaternion(main.root.quaternion.clone().invert()), Math.random() < 0.3 ? 1.6 : 1);
  }
});
canvas.addEventListener('pointercancel', (e) => ptr.delete(e.pointerId));
canvas.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.max(1.2, Math.min(60, orbit.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
window.__rig = { freeze: false, get main() { return main; }, setMode, setKind, orbit, get horde() { return horde; } };
init().catch(e => { $('#loading').textContent = '불러오기 실패: ' + e.message; console.error(e); });
