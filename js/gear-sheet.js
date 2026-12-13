// 장비 3D 시트: tools/gear_build.py 가 만든 모양(사진 윤곽으로 깎은 그물) + 같은 사진을 그대로 투영한 텍스처
import * as THREE from 'three';

const $ = (s, r = document) => r.querySelector(s);
const ITEMS = ['bala', 'glass', 'shirt', 'vest', 'glove', 'pants', 'boot'];
const VIEWNAME = { F: '정면', B: '뒷면', L: '왼쪽', R: '오른쪽', S: '옆', T: '위', U: '아래' };
const VCOL = [[1, .35, .3], [.3, .8, 1], [.4, 1, .4], [1, .85, .2], [.85, .4, 1], [1, .6, .2]];
const PALNAMES = ['01 복면 니트', '02 프레임 폴리머', '03 편광 렌즈', '04 립스탑 셔츠 원단', '05 1000D 코듀라 (조끼)', '06 나일론 몰리 웨빙',
  '08 카고 립스탑 캔버스', '09 폴리머 무릎 보호대', '10 보강 장갑 가죽', '11 풀그레인 군화 가죽', '12 가황 밑창 고무'];
const PALRECT = [[143, 332, 520, 718], [562, 336, 923, 712], [974, 338, 1330, 708], [1392, 333, 1758, 716], [1803, 333, 2171, 716], [2210, 334, 2578, 717],
  [145, 931, 556, 1343], [657, 935, 1053, 1337], [1159, 932, 1564, 1343], [1668, 935, 2069, 1340], [2176, 935, 2573, 1341]];
const status = (t) => { $('#status').textContent = t; };
const opt = { spin: true, lit: true, wire: false, dbg: false };

const VS = `attribute vec3 w0; attribute vec3 w1;
varying vec3 vP; varying vec3 vWN; varying vec3 vW0; varying vec3 vW1;
void main() { vP = position; vW0 = w0; vW1 = w1; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FS = `uniform sampler2D map; uniform sampler2D pal; uniform vec4 A[6]; uniform vec4 B[6]; uniform vec4 sw; uniform float swS; uniform float lit; uniform float dbg; uniform vec3 VC[6];
varying vec3 vP; varying vec3 vWN; varying vec3 vW0; varying vec3 vW1;
vec3 shot(int i) { vec2 uv = vec2(dot(A[i].xyz, vP) + A[i].w, dot(B[i].xyz, vP) + B[i].w); return texture2D(map, vec2(uv.x, 1.0 - uv.y)).rgb; }
float mr(float x) { return 1.0 - abs(1.0 - mod(x, 2.0)); }
vec3 sws(vec2 a) { vec2 t = sw.xy + vec2(mr(a.x), mr(a.y)) * sw.zw; return texture2D(pal, vec2(t.x, 1.0 - t.y)).rgb; }
void main() {
  vec3 n = normalize(vWN);
  float w[6]; w[0] = vW0.x; w[1] = vW0.y; w[2] = vW0.z; w[3] = vW1.x; w[4] = vW1.y; w[5] = vW1.z;
  vec3 c = vec3(0.0), d = vec3(0.0); float ws = 0.0;
  for (int i = 0; i < 6; i++) { float k = w[i] * w[i]; if (k > 0.0001) { c += k * shot(i); d += k * VC[i]; ws += k; } }
  vec3 b = pow(abs(n), vec3(4.0)); b /= (b.x + b.y + b.z);
  vec3 s = sws(vP.zy / swS) * b.x + sws(vP.xz / swS) * b.y + sws(vP.xy / swS) * b.z;   // 사진이 안 닿는 면: 팔레트 재질 (거울 반복)
  float k = smoothstep(0.0, 0.06, ws);
  vec3 col = mix(s, c / max(ws, 1e-5), k);
  if (dbg > 0.5) col = mix(vec3(0.18), d / max(ws, 1e-5), k) * (0.55 + 0.45 * col.g * 2.0);
  vec3 L = normalize(vec3(-0.45, 0.65, 0.6));
  float sh = 0.74 + 0.36 * max(dot(n, L), 0.0) + 0.06 * n.y;
  gl_FragColor = vec4(col * mix(1.0, sh, lit), 1.0);
}`;

const texLoader = new THREE.TextureLoader();
const loadTex = (u) => new Promise((ok, no) => texLoader.load(u, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));
let palTex;
async function loadItem(key) {
  const meta = await (await fetch(`assets/gear/${key}.json`)).json();
  const buf = await (await fetch(`assets/gear/${key}.bin`)).arrayBuffer();
  const nv = meta.nv, nf = meta.nf;
  const pos = new Float32Array(buf, 0, nv * 3), w = new Uint8Array(buf, nv * 12, nv * 6);
  const io = nv * 12 + nv * 6, idx = meta.idx16 ? new Uint16Array(buf.slice(io, io + nf * 6)) : new Uint32Array(buf.slice(io, io + nf * 12));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const w0 = new Uint8Array(nv * 3), w1 = new Uint8Array(nv * 3);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { w0[i * 3 + k] = w[i * 6 + k]; w1[i * 3 + k] = w[i * 6 + 3 + k]; }
  g.setAttribute('w0', new THREE.BufferAttribute(w0, 3, true)); g.setAttribute('w1', new THREE.BufferAttribute(w1, 3, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const map = await loadTex(`assets/gear/${meta.image}`);
  const A = [], B = [];
  for (let i = 0; i < 6; i++) { const v = meta.views[i]; A.push(v ? new THREE.Vector4(...v.A) : new THREE.Vector4()); B.push(v ? new THREE.Vector4(...v.B) : new THREE.Vector4()); }
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: {
    map: { value: map }, pal: { value: palTex }, A: { value: A }, B: { value: B }, sw: { value: new THREE.Vector4(...meta.swatch) }, swS: { value: meta.swatchSize },
    lit: { value: 1 }, dbg: { value: 0 }, VC: { value: VCOL.map(c => new THREE.Vector3(...c)) } } });
  const mesh = new THREE.Mesh(g, mat);
  mesh.position.y = -meta.size[1] / 2;
  const pivot = new THREE.Group(); pivot.add(mesh);
  return { key, meta, pivot, mesh, mat };
}

// 칸 그리드: 페이지 뒤에 깔린 캔버스 하나로 칸마다 잘라 그림
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
Object.assign(renderer.domElement.style, { position: 'fixed', left: 0, top: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 1 });
document.body.appendChild(renderer.domElement);
renderer.setScissorTest(true);

const cells = [];
function frameCam(cam, size, yaw, pitch, aspect, k = 1) {
  const r = Math.hypot(size[0], size[1], size[2]) * 0.5;
  const dist = r / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * (aspect < 1 ? 1 / aspect : 1) * 1.06 * k;
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(0, 0, 0);
  cam.near = dist / 50; cam.far = dist * 4; cam.aspect = aspect; cam.updateProjectionMatrix();
}
function sceneFor(it) { const s = new THREE.Scene(); s.add(it.pivot); return s; }

let t0 = performance.now();
function loop() {
  const t = (performance.now() - t0) / 1000;
  const W = innerWidth, H = innerHeight;
  if (renderer.domElement.width !== Math.floor(W * renderer.getPixelRatio())) renderer.setSize(W, H, false);
  renderer.setScissor(0, 0, W, H); renderer.setClearColor(0x000000, 0); renderer.clear();
  if (!$('#big').classList.contains('on')) for (const c of cells) {
    const r = c.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
    c.it.pivot.rotation.y = opt.spin ? t * 0.5 + c.phase : c.phase;
    frameCam(c.cam, c.it.meta.size, 0.5, 0.18, r.width / r.height);
    const y = H - r.bottom;
    renderer.setViewport(r.left, y, r.width, r.height); renderer.setScissor(r.left, y, r.width, r.height);
    c.it.mat.wireframe = opt.wire;
    renderer.render(c.scene, c.cam);
  }
  if (big.it) drawBig();
  requestAnimationFrame(loop);
}

// 크게 보기: 끌어서 돌리기 · 휠/두 손가락으로 확대 · 사진과 같은 방향 버튼
const big = { it: null, yaw: 0.5, pitch: 0.15, zoom: 1, r: null };
const bigR = new THREE.WebGLRenderer({ canvas: $('#big canvas'), antialias: true });
bigR.outputColorSpace = THREE.LinearSRGBColorSpace; bigR.setPixelRatio(Math.min(2, devicePixelRatio || 1)); bigR.setClearColor(0x15181b);
const bigCam = new THREE.PerspectiveCamera(24, 1, 0.01, 50);
let bigScene = null;
function openBig(it) {
  big.it = it; big.yaw = 0.5; big.pitch = 0.15; big.zoom = 1; bigScene = new THREE.Scene(); bigScene.add(it.pivot);
  $('#big .t').textContent = it.meta.title;
  $('#big .s').textContent = `크기 ${it.meta.size.map(v => (v * 100).toFixed(0)).join(' × ')} cm · 면 ${it.meta.nf.toLocaleString()} · 끌어서 돌리기 / 휠·두 손가락 확대`;
  $('#big img').src = `assets/gear/${it.meta.image}`;
  const vb = $('#big .vb'); vb.innerHTML = '';
  const dirs = { F: [0, 0], B: [Math.PI, 0], L: [Math.PI / 2, 0], R: [-Math.PI / 2, 0], S: [Math.PI / 2, 0], T: [0, 1.5], U: [0, -1.5] };
  for (const v of it.meta.views) { const b = document.createElement('button'); b.textContent = VIEWNAME[v.name] || v.name; b.onclick = () => { [big.yaw, big.pitch] = dirs[v.name]; it.pivot.rotation.y = 0; }; vb.appendChild(b); }
  it.pivot.rotation.y = 0;
  $('#big').classList.add('on');
}
window.__setBig = (yaw, pitch, dbg) => { big.yaw = yaw; big.pitch = pitch; if (big.it) big.it.mat.uniforms.dbg.value = dbg; };
function closeBig() { if (!big.it) return; const c = cells.find(c => c.it === big.it); c.scene.add(big.it.pivot); big.it = null; $('#big').classList.remove('on'); }
function drawBig() {
  const el = bigR.domElement, W = el.clientWidth, H = el.clientHeight;
  if (el.width !== Math.floor(W * bigR.getPixelRatio())) bigR.setSize(W, H, false);
  frameCam(bigCam, big.it.meta.size, big.yaw, big.pitch, W / H, big.zoom);
  big.it.mat.wireframe = opt.wire;
  bigR.render(bigScene, bigCam);
}
{ const el = $('#big canvas'), pts = new Map(); let pd = 0;
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); });
  el.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) return; const [x, y] = pts.get(e.pointerId);
    if (pts.size === 1) { big.yaw -= (e.clientX - x) * 0.008; big.pitch = THREE.MathUtils.clamp(big.pitch + (e.clientY - y) * 0.008, -1.55, 1.55); }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) big.zoom = THREE.MathUtils.clamp(big.zoom * pd / d, 0.25, 2.5); pd = d; } });
  const up = (e) => { pts.delete(e.pointerId); pd = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); big.zoom = THREE.MathUtils.clamp(big.zoom * Math.exp(e.deltaY * 0.001), 0.25, 2.5); }, { passive: false });
  $('#big .x').onclick = closeBig; addEventListener('keydown', (e) => { if (e.key === 'Escape') closeBig(); }); }

const setOpt = (id, k, f) => { const b = $('#' + id); b.onclick = () => { opt[k] = !opt[k]; b.classList.toggle('on', opt[k]); f && f(); }; };
setOpt('spin', 'spin'); setOpt('wire', 'wire');
setOpt('light', 'lit', () => cells.forEach(c => { c.it.mat.uniforms.lit.value = opt.lit ? 1 : 0; }));
setOpt('wview', 'dbg', () => cells.forEach(c => { c.it.mat.uniforms.dbg.value = opt.dbg ? 1 : 0; }));

async function main() {
  status('사진 불러오는 중…');
  palTex = await loadTex('assets/gear/pal.jpg');
  // 재질 팔레트: 사진 칸을 그대로 잘라 보여 줌
  const palImg = palTex.image;
  PALRECT.forEach((r, i) => { const d = document.createElement('div'), c = document.createElement('canvas'); c.width = c.height = 240;
    c.getContext('2d').drawImage(palImg, r[0], r[1], r[2] - r[0], r[3] - r[1], 0, 0, 240, 240); d.append(c, PALNAMES[i]); $('#pal').appendChild(d); });
  let n = 0;
  for (const key of ITEMS) {
    status(`모델 불러오는 중… ${++n}/${ITEMS.length}`);
    const it = await loadItem(key);
    const el = document.createElement('div'); el.className = 'cell';
    el.innerHTML = `<div class="t">${it.meta.title}</div><div class="s">${it.meta.size.map(v => (v * 100).toFixed(0)).join(' × ')} cm · 사진 ${it.meta.views.map(v => VIEWNAME[v.name] || v.name).join('·')}</div>`;
    el.onclick = () => openBig(it);
    $('#grid').appendChild(el);
    cells.push({ it, el, scene: sceneFor(it), cam: new THREE.PerspectiveCamera(24, 1, 0.01, 50), phase: n * 0.9 });
  }
  status(''); window.__gearReady = true;
}
main().catch(e => { status('오류: ' + e.message); console.error(e); });
loop();
