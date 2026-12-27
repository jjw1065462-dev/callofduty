// 좀비 디자인 시트: 크기 비교 라인업 + 한 마리씩 돌려 보기 (낮 / 밤 조명)
import * as THREE from 'three';
import { ZOMBIES } from './enemies/zombieModel.js';
import { zombieObject, loadZombie } from './enemies/zombieMesh.js';
import { RiggedZombie, loadRigged } from './enemies/zombieRig.js';

const $ = (s) => document.querySelector(s);
const view = $('#view'), canvas = $('#gl'), labels = $('#labels');
const LIVE = /[?&]live/.test(location.search);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 400);

// ───── 환경 · 조명 ─────
function makeEnv(night) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: night
      ? 'varying vec3 d; void main(){ float h = d.y; vec3 c = mix(vec3(.05,.055,.065), vec3(.012,.014,.02), clamp(h*2.,0.,1.)); c += vec3(.5,.36,.2) * exp(-abs(h)*14.) * .5; gl_FragColor = vec4(c,1.); }'
      : 'varying vec3 d; void main(){ float h = d.y; vec3 sky = mix(vec3(.72,.73,.72), vec3(.42,.5,.58), clamp(h,0.,1.)); vec3 c = h > 0. ? sky : mix(vec3(.55,.55,.52), vec3(.2,.2,.19), clamp(-h*3.,0.,1.)); c += vec3(1.,.95,.86) * pow(max(dot(d, normalize(vec3(-.5,.7,.5))),0.), 24.) * 1.2; gl_FragColor = vec4(c,1.); }' })));
  const p = new THREE.PMREMGenerator(renderer); const t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}
const env = { day: makeEnv(false), night: makeEnv(true) };
const lights = new THREE.Group(); scene.add(lights);
const hemi = new THREE.HemisphereLight(0xd8dde2, 0x3a3835, 0.5);
const sun = new THREE.DirectionalLight(0xfff1de, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
const rim = new THREE.DirectionalLight(0xbfd4ff, 0.8);
const moon = new THREE.DirectionalLight(0x8fa8d0, 0.35);
const spot = new THREE.SpotLight(0xffd9a8, 0, 60, 0.6, 0.55, 1.4); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0003;
lights.add(hemi, sun, sun.target, rim, moon, spot, spot.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x34373a, roughness: 0.92 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const grid = new THREE.GridHelper(120, 120, 0x4c5257, 0x3d4247); grid.position.y = 0.002; scene.add(grid);
let night = false;
function setLight(n) {
  night = n; $('#tNight').classList.toggle('on', n);
  scene.environment = n ? env.night : env.day;
  scene.background = new THREE.Color(n ? 0x0a0d10 : 0x1b2024);
  scene.fog = n ? new THREE.FogExp2(0x0b0e12, 0.012) : null;   // 멀리서 볼 때는 placeCamera 가 옅게 함
  hemi.intensity = n ? 0.12 : 0.5; sun.intensity = n ? 0 : 2.4; rim.intensity = n ? 0.25 : 0.8; moon.intensity = n ? 0.4 : 0;
  floor.material.color.set(n ? 0x1a1b1d : 0x34373a); floor.material.roughness = n ? 0.4 : 0.92;
  fitLights();
}

// ───── 키 눈금 (뒤쪽 벽의 1m 가로줄) ─────
const ruler = new THREE.Group(); scene.add(ruler);
function buildRuler(x0, x1, z, top) {
  ruler.clear();
  const pts = [];
  for (let m = 0; m <= top; m++) pts.push(x0, m, z, x1, m, z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  ruler.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x59626a, transparent: true, opacity: 0.55 })));
  ruler.userData = { x0, z, top };
}

// ───── 모델 ─────
const ORDER = ['human', 'walker', 'armor', 'hunter', 'dash', 'high', 'warrior', 'bruiser', 'charger', 'giga', 'citadel'];
const LINE_X = { human: 0, walker: 1.4, armor: 2.8, hunter: 4.3, dash: 6.1, high: 7.9, warrior: 9.7, bruiser: 12.1, charger: 18.6, giga: 30, citadel: 47 };
const SMALL = ORDER.slice(0, 8);                              // 사람 ~ 브루저: 전체 비교에서는 너무 작아서 따로 크게 봄
const RIG_ONLY = { armor: 1, warrior: 1, dash: 1, citadel: 1 };   // 전시용 조형 없이 게임용(뼈대) 모델만 있는 종류 → 게임에서 서 있는 자세로 세움
// 줄 세워 보기: [보일 것, 왼쪽 끝, 오른쪽 끝, 눈금 높이]
const LINES = { lineup: [ORDER, -1.4, 58, 21], small: [SMALL, -1, 13.8, 4] };
const CITADEL = { id: 'citadel', name: '시타델 워커', en: 'CITADEL WALKER', height: '약 20m (등 가시 끝)', role: '보스 (난이도 8 이상)',
  look: '온몸을 뼈 장갑 12조각으로 두른 거대한 보스. 머리 · 가슴 · 등 · 팔다리의 장갑이 따로 붙어 있고, 맞을수록 금이 가며 속에서 주황 빛이 새다가 깨져 떨어짐',
  play: '장갑은 관통 중 이상 무기로만 깨짐. 깨진 가슴과 등의 약점은 일반 총도 통하고, 다리 장갑을 깨면 무릎을 꿇음. 건물을 부수며 돌진하고 내려치기 충격파로 주변을 날림' };
const LIST = ORDER.map(id => id === 'citadel' ? CITADEL : ZOMBIES.find(z => z.id === id)).filter(Boolean);
const objs = {}, boxes = {};
const LABEL = { human: ['사람', '1.8m 기준'], ...Object.fromEntries(LIST.map(z => [z.id, [z.name, z.height]])) };
async function getZombie(id) {
  if (!LIVE) { try { return await loadZombie(id); } catch (e) { console.warn('구운 파일 없음 → 그 자리에서 조형', id, e.message); } }
  const { sculptZombie } = await import('./enemies/zombieModel.js');
  return sculptZombie(id);
}
async function loadAll() {
  let n = 0;
  for (const id of ORDER) {
    $('#loading').textContent = `조형 불러오는 중… ${n}/${ORDER.length} (${LABEL[id][0]})`;
    await new Promise(r => setTimeout(r, 30));
    let o;
    if (RIG_ONLY[id]) { const m = new RiggedZombie(await loadRigged(id)); m.t = m.seed = m.phase = 0; m.update(1 / 60, 0); o = m.root; o.updateMatrixWorld(true); }
    else o = zombieObject(await getZombie(id));
    scene.add(o); objs[id] = o;
    boxes[id] = new THREE.Box3().setFromObject(o);
    n++; layout(); draw();
  }
  $('#loading').hidden = true;
  window.__sheetReady = true;
}

// ───── 보기 (라인업 / 한 마리) ─────
let mode = 'lineup';
const orbit = { yaw: 0.0, pitch: 0.1, dist: 10, target: new THREE.Vector3(), spin: true };
function layout() {
  const line = LINES[mode];
  for (const id of ORDER) {
    const o = objs[id]; if (!o) continue;
    o.visible = line ? line[0].includes(id) : id === mode || id === 'human';
    if (line) { o.position.set(LINE_X[id], 0, 0); o.rotation.y = 0; }
    else if (id === mode) { o.position.set(0, 0, 0); }
    else if (id === 'human') { const b = boxes[mode]; o.position.set(b ? (b.max.x + 0.8) : 1.2, 0, 0); o.rotation.y = -0.4; }
  }
  ruler.visible = true;
  if (line) buildRuler(line[1], line[2], mode === 'small' ? -1.6 : -7.5, line[3]);
  else { const b = boxes[mode]; if (b) buildRuler(b.min.x - 1, b.max.x + 3, b.min.z - 0.6, Math.ceil(b.max.y)); }
  fitLights();
}
function frameView() {
  const line = LINES[mode];
  if (line) {   // 화면 비율에 맞춰 다 들어오게 (왼쪽은 눈금 숫자, 아래는 이름표 자리를 비움)
    const [, x0, x1, top] = line, w = view.clientWidth, H = Math.max(top / 0.68, (x1 - x0) * 1.04 / (1 - 36 / w) / camera.aspect);
    const foot = Math.min(0.46, Math.max(0.28, (1 - top / H) / 2 + 0.06));   // 발 높이 (화면 아래에서)
    orbit.target.set((x0 + x1) / 2 - 18 * H * camera.aspect / w, H * (0.5 - foot), 0); orbit.dist = H / 2 / Math.tan(camera.fov * Math.PI / 360); orbit.yaw = 0.0; orbit.pitch = 0.1;
  }
  else {
    const b = boxes[mode]; if (!b) return;
    const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    orbit.target.copy(c); orbit.target.x += 0.3 * s.y * 0.1;
    orbit.dist = Math.max(Math.max(s.y, s.x * 0.9, s.z * 0.9) * 2.35 + 0.6, (Math.max(s.x, s.z) + 2.4) * 2 / camera.aspect); orbit.yaw = 0.55; orbit.pitch = 0.12;
  }
}
function fitLights() {
  const line = LINES[mode], b = line ? new THREE.Box3(new THREE.Vector3(line[1], 0, -4), new THREE.Vector3(line[2], line[3], 4)) : boxes[mode];
  if (!b) return;
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), R = Math.max(s.x, s.y, s.z) * 0.75 + 1;
  sun.position.copy(c).add(new THREE.Vector3(-0.5, 0.9, 0.7).multiplyScalar(R * 2.2)); sun.target.position.copy(c);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 0.1; sc.far = R * 5; sc.updateProjectionMatrix();
  rim.position.copy(c).add(new THREE.Vector3(0.6, 0.5, -0.8).multiplyScalar(R * 2));
  moon.position.copy(c).add(new THREE.Vector3(-0.4, 0.8, 0.5).multiplyScalar(R * 2));
  spot.position.copy(c).add(new THREE.Vector3(0.45, 0.9, 0.75).multiplyScalar(R * 1.6)); spot.target.position.copy(c).setY(c.y * 0.6);
  spot.intensity = night ? 3.2 * Math.pow(R * 2, 1.4) : 0;   // 거리가 멀수록 세게 → 큰 놈도 같은 밝기
  spot.distance = R * 6; spot.angle = Math.min(1.1, Math.atan(R / (R * 1.6)) * 1.25);
  spot.shadow.camera.far = R * 6;
}
function setMode(m) {
  mode = m;
  for (const b of document.querySelectorAll('#tabs [data-v]')) b.classList.toggle('on', b.dataset.v === m);
  layout(); frameView(); card(); draw();
}
function card() {
  const z = LIST.find(x => x.id === mode);
  $('#card').innerHTML = z
    ? `<div class="en">${z.en}</div><h2>${z.name}</h2><div class="meta"><span>키 ${z.height}</span><span>${z.role}</span></div><h3>모습</h3><p>${z.look}</p><h3>전투</h3><p>${z.play}</p>`
    : `<div class="en">LINEUP</div><h2>${mode === 'small' ? '작은 워커 비교' : '크기 비교'}</h2><p>왼쪽부터 ${LINES[mode][0].map(id => id === 'human' ? '사람(1.8m)' : LABEL[id][0].replace(' 워커', '')).join(' · ')}. 뒤 벽의 가로줄은 1m 간격입니다. 위 버튼에서 한 마리씩 골라 돌려 볼 수 있습니다.</p>`
      + LIST.filter(z => LINES[mode][0].includes(z.id)).map(z => `<h3>${z.name} · ${z.height}</h3><p>${z.role} — ${z.play}</p>`).join('');
}

// ───── 화면 맞춤 · 조작 ─────
function resize() { const w = view.clientWidth, h = view.clientHeight, a = camera.aspect; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (Math.abs(a - camera.aspect) > 0.05) frameView(); draw(); }
addEventListener('resize', resize);
const ptr = new Map(); let pinch = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); orbit.spin = false; $('#tSpin').classList.remove('on'); });
canvas.addEventListener('pointermove', (e) => {
  const p = ptr.get(e.pointerId); if (!p) return;
  if (ptr.size === 2) {
    const [a, b] = [...ptr.values()]; const d0 = Math.hypot(a[0] - b[0], a[1] - b[1]);
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    const [c, d] = [...ptr.values()]; const d1 = Math.hypot(c[0] - d[0], c[1] - d[1]);
    if (d0 > 0) orbit.dist *= d0 / d1; draw(); return;
  }
  orbit.yaw -= (e.clientX - p[0]) * 0.006; orbit.pitch = Math.max(-0.2, Math.min(1.2, orbit.pitch + (e.clientY - p[1]) * 0.004));
  ptr.set(e.pointerId, [e.clientX, e.clientY]); draw();
});
const up = (e) => { ptr.delete(e.pointerId); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist *= Math.exp(e.deltaY * 0.0012); draw(); }, { passive: false });
void pinch;
for (const b of document.querySelectorAll('#tabs [data-v]')) b.onclick = () => setMode(b.dataset.v);
labels.onclick = (e) => { if (e.target.closest('.go')) setMode('small'); };
$('#tNight').onclick = () => { setLight(!night); draw(); };
$('#tSpin').onclick = () => { orbit.spin = !orbit.spin; $('#tSpin').classList.toggle('on', orbit.spin); };

// ───── 그리기 ─────
const tmp = new THREE.Vector3();
function placeCamera() {
  const t = orbit.target, d = orbit.dist; if (scene.fog) scene.fog.density = 0.012 * Math.min(1, 45 / d);
  camera.position.set(t.x + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * d, t.y + Math.sin(orbit.pitch) * d, t.z + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * d);
  camera.lookAt(t);
}
function drawLabels() {
  const w = view.clientWidth, h = view.clientHeight, out = [];
  const P = (x, y, z) => { tmp.set(x, y, z).project(camera); return [(tmp.x * 0.5 + 0.5) * w, (-tmp.y * 0.5 + 0.5) * h, tmp.z]; };
  if (LINES[mode]) {
    // greedy rows: a label drops to the next row while it would overlap one already placed
    const placed = [], W = 118;
    const all = mode === 'lineup', at = (id) => { const b = boxes[id], [x, y] = P(LINE_X[id] + (b.min.x + b.max.x) / 2, 0, b.max.z); return { id, x, y }; };
    const items = LINES[mode][0].filter(id => objs[id] && !(all && SMALL.includes(id))).map(at);
    if (all && objs.human) {   // 사람 ~ 브루저는 이름표 하나로 묶음 (누르면 크게 보기)
      const [x, y] = P(6, 0, 0.6); items.push({ id: 'group', x: Math.max(66, x), y });
    }
    items.sort((a, b) => a.x - b.x).forEach(l => {
      let row = 0;
      while (placed.some(p => p.row === row && Math.abs(p.x - l.x) < W)) row++;
      placed.push({ x: l.x, row });
      const [a, b] = l.id === 'group' ? ['사람 ~ 브루저', '1.8 ~ 3.4m · 크게 보기'] : LABEL[l.id];
      out.push(`<div class="lb${l.id === 'group' ? ' go' : ''}" style="left:${l.x}px;top:${l.y + 8 + row * 37}px"><b>${a}</b><i>${b}</i></div>`);
    });
  }
  const R = ruler.userData;
  if (R && R.top) for (let m = 1; m <= R.top; m += (R.top > 8 ? 2 : 1)) {
    const [x, y, z] = P(R.x0, m, R.z); if (z > 1) continue;
    out.push(`<div class="tick" style="left:${x}px;top:${y}px">${m}m</div>`);
  }
  labels.innerHTML = out.join('');
}
let dirty = true;
function draw() { dirty = true; }
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (orbit.spin && !LINES[mode]) { orbit.yaw += dt * 0.35; dirty = true; }
  if (dirty) { dirty = false; placeCamera(); renderer.render(scene, camera); drawLabels(); }
  requestAnimationFrame(loop);
}

// 시험·캡처용
window.__sheet = { setMode, setLight: (n) => { setLight(n); draw(); }, orbit, render: () => { placeCamera(); renderer.render(scene, camera); drawLabels(); }, objs, boxes };

setLight(false); resize(); setMode('lineup'); requestAnimationFrame(loop);
loadAll().then(() => { layout(); frameView(); draw(); }).catch(e => { console.error(e); $('#loading').textContent = '오류: ' + e.message; });
