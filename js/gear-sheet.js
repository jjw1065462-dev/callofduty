// 장비 3D 시트: 병사 몸에 맞춰 만든 장비(gearLayer)를 하나씩 여섯 방향(앞 · 뒤 · 왼 · 오른 · 위 · 아래)으로 보여 줌 + 재질 팔레트
import * as THREE from 'three';
import { createAssetKit } from './assets/index.js';
import { PBRLibrary } from './assets/pbr.js';
import { loadSoldierTemplate } from './enemies/soldierModel.js';
import { AnatomyRig } from './enemies/anatomy.js';
import { buildBodyLayers } from './enemies/bodyLayers.js';
import { LQ } from './enemies/headLayers.js';
import { GEAR_MATS, gearMaterial } from './enemies/gearTex.js';

const touch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
const qs = new URLSearchParams(location.search), qp = +qs.get('q');
LQ.q = qp > 0 ? qp : touch ? 1.3 : 1;
const $ = (s) => document.querySelector(s);
const W = 2000, H = 1125;

const gl = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(touch ? 1 : Math.min(1.5, devicePixelRatio || 1)); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.setClearColor(0, 0);
const scene = new THREE.Scene();
{ const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float h = d.y; vec3 c = mix(vec3(.42,.43,.45), vec3(.92,.93,.95), clamp(h*.5+.5,0.,1.)); gl_FragColor = vec4(c,1.); }' })));
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, 0.02).texture; p.dispose(); }
const hemi = new THREE.HemisphereLight(0xf2f4f7, 0x55514c, 0.9); scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff6ea, 2.6), fill = new THREE.DirectionalLight(0xdfe8ff, 0.8);
scene.add(key, key.target, fill, fill.target);

// ── 배경: 청사진 격자 ──
function drawGrid() {
  const c = $('#bg').getContext('2d');
  c.fillStyle = '#eef0f2'; c.fillRect(0, 0, W, H);
  c.lineWidth = 1;
  for (let x = 30; x <= W - 30; x += 25) { c.strokeStyle = (x - 30) % 125 ? 'rgba(120,130,140,.13)' : 'rgba(110,120,130,.32)'; c.beginPath(); c.moveTo(x + .5, 30); c.lineTo(x + .5, H - 30); c.stroke(); }
  for (let y = 30; y <= H - 30; y += 25) { c.strokeStyle = (y - 30) % 125 ? 'rgba(120,130,140,.13)' : 'rgba(110,120,130,.32)'; c.beginPath(); c.moveTo(30, y + .5); c.lineTo(W - 30, y + .5); c.stroke(); }
  c.strokeStyle = 'rgba(80,90,100,.55)'; c.lineWidth = 1.5; c.strokeRect(30, 30, W - 60, H - 60);
  c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, 30); c.moveTo(W / 2, H - 30); c.lineTo(W / 2, H); c.moveTo(0, H / 2); c.lineTo(30, H / 2); c.moveTo(W - 30, H / 2); c.lineTo(W, H / 2); c.stroke();
}
const fg = $('#fg').getContext('2d');
const cross = (x, y) => { fg.strokeStyle = 'rgba(60,66,72,.7)'; fg.lineWidth = 1.5; fg.beginPath(); fg.moveTo(x - 14, y); fg.lineTo(x + 14, y); fg.moveTo(x, y - 14); fg.lineTo(x, y + 14); fg.stroke(); };
const label = (t, x, y, size = 26, sub = null) => {
  fg.font = `500 ${size}px "Roboto Mono", "Menlo", "Consolas", monospace`; fg.textAlign = 'center'; fg.textBaseline = 'middle';
  const w = fg.measureText(t).width + 24; fg.fillStyle = 'rgba(238,240,242,.95)'; fg.fillRect(x - w / 2, y - size * 0.75, w, size * 1.5);
  fg.fillStyle = '#16191c'; fg.fillText(t, x, y);
  if (sub) { fg.font = `400 ${size * 0.72}px "Roboto Mono", "Menlo", monospace`; fg.fillText(sub, x, y + size * 1.1); }
};
const title = (t) => { fg.font = '700 30px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif'; fg.textAlign = 'left'; fg.textBaseline = 'middle'; fg.fillStyle = '#16191c';
  const w = fg.measureText(t).width + 24; fg.fillStyle = 'rgba(238,240,242,.95)'; fg.fillRect(52, 46, w, 44); fg.fillStyle = '#16191c'; fg.fillText(t, 64, 69); };

// ── 모델 ──
const pbr = new PBRLibrary(renderer, { quality: 'high' });
const kit = createAssetKit(renderer, { textureSize: 512, pbr });
let T = null, L = null, gear = null, rig = null;
const NAME = { muscle: '근육(몸 모양)', skin: '피부', gear: '장비' };
async function load() {
  $('#status').textContent = '모델 만드는 중…';
  T = await loadSoldierTemplate(kit, pbr, { build: 'athletic' });
  L = await buildBodyLayers(T, { lazy: ['bone', 'organ', 'skin', 'gear'], onStep: (k) => { $('#status').textContent = `${NAME[k] || k} 만드는 중…`; } });
  await L.ensure('gear');
  gear = L.gear;
  T.scene.traverse(o => { if (o.isMesh && !isUnder(o, L.group)) o.visible = false; });
  for (const k of ['muscle', 'bone', 'organ']) if (L[k]) L[k].visible = false;
  scene.add(T.scene);
  rig = new AnatomyRig(T.scene, T.anatomy);
  // A 자세: 위팔을 50° 내림
  const rotW = (name, axis, ang) => { const b = T.scene.getObjectByName(name); if (!b) return; const pq = b.parent.getWorldQuaternion(new THREE.Quaternion());
    b.quaternion.premultiply(pq.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(axis, ang)).multiply(pq)); b.updateMatrixWorld(true); };
  T.scene.updateMatrixWorld(true);
  rotW('mixamorigLeftArm', new THREE.Vector3(0, 0, 1), 0.9); rotW('mixamorigRightArm', new THREE.Vector3(0, 0, 1), -0.9);
  T.scene.updateMatrixWorld(true); rig.update(); T.scene.updateMatrixWorld(true);
  for (const m of meshesOf(L.group)) if (m.skeleton) m.skeleton.update();
  $('#status').textContent = '';
}
const isUnder = (o, p) => { for (let q = o; q; q = q.parent) if (q === p) return true; return false; };
const meshesOf = (o) => { const a = []; o.traverse(q => { if (q.isMesh) a.push(q); }); return a; };

// 보이는 메시의 (자세 적용) 정점 표본
function samplePts(objs, clip) {
  const out = [], t = new THREE.Vector3();
  for (const o of objs) for (const m of meshesOf(o)) {
    const n = m.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 4000));
    for (let i = 0; i < n; i += st) { m.getVertexPosition(i, t); t.applyMatrix4(m.matrixWorld); if (!clip || clip(t)) out.push(t.clone()); }
  }
  return out;
}
// 뼈 하나의 스키닝 행렬 (기본 자세 → 지금 자세)
function boneXf(bi) {
  const m = L.skin, sk = m.skeleton, M = new THREE.Matrix4().multiplyMatrices(sk.bones[bi].matrixWorld, sk.boneInverses[bi]);
  return new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(M).multiply(m.bindMatrix);
}

const CELLS = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]];
const cellRect = (c, r) => ({ x: 60 + c * 627, y: 110 + r * 500, w: 627, h: 430 });
const WORLD_VIEWS = [
  ['FRONT VIEW', [0, 0, -1], [0, 1, 0]], ['REAR VIEW', [0, 0, 1], [0, 1, 0]], ['LEFT PROFILE', [-1, 0, 0], [0, 1, 0]],
  ['RIGHT PROFILE', [1, 0, 0], [0, 1, 0]], ['TOP VIEW', [0, 1, 0], [0, 0, -1]], ['BOTTOM VIEW', [0, -1, 0], [0, 0, -1]],
];
const ITEMS = {
  balaclava: { t: '복면 · BALACLAVA' }, vest: { t: '플레이트 캐리어 · PLATE CARRIER' }, shirt: { t: '전투 셔츠 · COMBAT SHIRT' },
  pants: { t: '카고 바지 · CARGO PANTS' }, glasses: { t: '선글라스 · SUNGLASSES' }, worn: { t: '착용 · FULL KIT' },
  boots: { t: '군화 · TACTICAL BOOT (오른쪽)' }, gloves: { t: '장갑 · TACTICAL GLOVE (오른쪽)' },
};

function viewsFor(item) {
  const fr = gear.userData.frames;
  if (item === 'gloves') {
    const H_ = fr.handR, M = boneXf(H_.bone), d = (v) => v.clone().transformDirection(M);
    const F = d(H_.F), Dd = d(H_.Dd), T0 = d(H_.T0);
    return [['BACK OF HAND', Dd, F, '(DORSAL)'], ['PALM VIEW', Dd.clone().negate(), F, '(PALMAR)'], ['THUMB SIDE PROFILE', T0, F],
      ['PINKY SIDE PROFILE', T0.clone().negate(), F], ['WRIST OPENING', F.clone().negate(), Dd, '(TOP VIEW)'], ['FINGERTIP VIEW', F, Dd, '(BOTTOM VIEW)']];
  }
  if (item === 'boots') {
    const Fo = fr.footR, fw = Fo.fw.clone(), lat = Fo.lat.clone(), up = new THREE.Vector3(0, 1, 0);
    return [['FRONT VIEW', fw, up], ['REAR VIEW', fw.clone().negate(), up], ['OUTSIDE PROFILE (LATERAL)', lat, up],
      ['INSIDE PROFILE (MEDIAL)', lat.clone().negate(), up], ['TOP VIEW', up, fw], ['BOTTOM VIEW (SOLE)', up.clone().negate(), fw]];
  }
  return WORLD_VIEWS.map(([n, d, u]) => [n, new THREE.Vector3(...d), new THREE.Vector3(...u)]);
}

function renderItem(item) {
  fg.clearRect(0, 0, W, H);
  renderer.setScissorTest(false); renderer.clear();
  if (item === 'materials') return renderMaterials();
  const show = item === 'worn' ? [...gear.children] : gear.children.filter(g => g.name === 'gear_' + item);
  for (const g of gear.children) g.visible = show.includes(g);
  L.skin.visible = item === 'worn';
  swatchRoot.visible = false;
  const clip = item === 'boots' || item === 'gloves' ? (p) => p.x > 0 : null;
  renderer.clippingPlanes = clip ? [new THREE.Plane(new THREE.Vector3(1, 0, 0), -0.0)] : [];
  const pts = samplePts(item === 'worn' ? [L.skin, ...show] : show, clip);
  if (!pts.length) return;
  const views = viewsFor(item);
  // 같은 축척: 여섯 방향 중 가장 큰 것에 맞춤
  const fit = views.map(([, d, up]) => { const r = new THREE.Vector3().crossVectors(up, d).normalize(), u = new THREE.Vector3().crossVectors(d, r);
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of pts) { const a = p.dot(r), b = p.dot(u); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    return { r, u, ca: (a0 + a1) / 2, cb: (b0 + b1) / 2, w: a1 - a0, h: b1 - b0 }; });
  const cell = cellRect(0, 0), asp = cell.w / cell.h;
  let half = 0; for (const f of fit) half = Math.max(half, f.h / 2 * 1.12, f.w / 2 / asp * 1.12);
  const ctr = new THREE.Vector3(); for (const p of pts) ctr.add(p); ctr.divideScalar(pts.length);
  renderer.setScissorTest(true);
  const pr = renderer.getPixelRatio();
  views.forEach(([name, d, up, sub], i) => {
    const [c, r] = CELLS[i], R = cellRect(c, r), f = fit[i];
    const cam = new THREE.OrthographicCamera(-half * asp, half * asp, half, -half, 0.01, 20);
    const tgt = f.r.clone().multiplyScalar(f.ca).add(f.u.clone().multiplyScalar(f.cb)).add(d.clone().multiplyScalar(ctr.dot(d)));
    cam.position.copy(tgt).addScaledVector(d, 5); cam.up.copy(up); cam.lookAt(tgt); cam.updateMatrixWorld();
    key.position.copy(cam.position).addScaledVector(f.r, -3).addScaledVector(f.u, 3.5); key.target.position.copy(tgt);
    fill.position.copy(cam.position).addScaledVector(f.r, 4).addScaledVector(f.u, -1); fill.target.position.copy(tgt);
    renderer.setViewport(R.x, H - R.y - R.h, R.w, R.h); renderer.setScissor(R.x, H - R.y - R.h, R.w, R.h);
    renderer.render(scene, cam);
    label(name, R.x + R.w / 2, R.y + R.h + 22, 25, sub);
    cross(R.x + 40, R.y + 20); cross(R.x + R.w - 40, R.y + 20); cross(R.x + 40, R.y + R.h - 10); cross(R.x + R.w - 40, R.y + R.h - 10);
  });
  renderer.setScissorTest(false);
  title(ITEMS[item].t);
  void pr;
}

// ── 재질 팔레트 (쿠션 견본) ──
const swatchRoot = new THREE.Group(); scene.add(swatchRoot); swatchRoot.visible = false;
const PAL = [
  ['HEADGEAR & OPTICS (복면 & 선글라스)', ['knit', 'frame', 'lens']], ['UPPER BODY & VEST (전술 셔츠 & 조끼)', ['ripstop', 'cordura', 'webbing']],
  ['LOWER BODY & HANDS (전술 바지 & 장갑)', ['canvas', 'polymer', 'gloveLeather']], ['FOOTWEAR & LEATHER (전술 군화)', ['bootLeather', 'rubber', 'carbon']],
];
function cushion(sz = 0.1, th = 0.026) {
  const n = 40, P = [], I = [];
  for (const side of [1, -1]) { const b = P.length / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, e = (q) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, Math.abs(q) - 0.82) / 0.18, 2)));
      const h = th / 2 * e(u) * e(v) * (1 + 0.25 * (1 - u * u) * (1 - v * v)) * (side > 0 ? 1 : 0.6); P.push(u * sz / 2 * (1 + 0.03 * Math.sin(v * 3)), v * sz / 2, side * h); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, c = a + n + 1; side > 0 ? I.push(a, a + 1, c, a + 1, c + 1, c) : I.push(a, c, a + 1, a + 1, c, c + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function renderMaterials() {
  for (const g of gear.children) g.visible = false; L.skin.visible = false; swatchRoot.visible = true;
  renderer.clippingPlanes = [];
  if (!swatchRoot.children.length) { const geo = cushion(); for (const [, ks] of PAL) for (const k of ks) { const m = new THREE.Mesh(geo, gearMaterial(k, { vertexColors: false })); m.name = k; m.visible = false; swatchRoot.add(m); } }
  renderer.setScissorTest(true);
  fg.clearRect(0, 0, W, H);
  title('재질 팔레트 · PBR MATERIAL PALETTE // PMC GEAR');
  const cam = new THREE.OrthographicCamera(-0.068, 0.068, 0.068, -0.068, 0.01, 10);
  PAL.forEach(([head, ks], gi) => {
    const gx = 70 + (gi % 2) * 960, gy = 140 + Math.floor(gi / 2) * 470;
    fg.font = '700 27px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif'; fg.textAlign = 'left'; fg.fillStyle = '#16191c'; fg.fillText(head, gx + 10, gy + 10);
    ks.forEach((k, i) => {
      const R = { x: gx + i * 300, y: gy + 40, w: 290, h: 290 };
      for (const m of swatchRoot.children) m.visible = m.name === k;
      const m = swatchRoot.getObjectByName(k); m.position.set(0, 0, 0); m.rotation.set(-0.35, 0.18, 0.04); m.updateMatrixWorld();
      cam.position.set(0, 0, 1); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
      key.position.set(-0.6, 0.9, 1); key.target.position.set(0, 0, 0); fill.position.set(0.8, -0.2, 0.6); fill.target.position.set(0, 0, 0);
      renderer.setViewport(R.x, H - R.y - R.h, R.w, R.h); renderer.setScissor(R.x, H - R.y - R.h, R.w, R.h); renderer.render(scene, cam);
      fg.font = '500 21px "Roboto Mono", "Menlo", monospace'; fg.textAlign = 'left'; fg.fillStyle = '#16191c'; fg.fillText(GEAR_MATS[k].label.replace(/^\d+\.\s*/, (s) => s), R.x + 10, R.y + R.h + 22);
    });
  });
  renderer.setScissorTest(false);
}

let curItem = qs.get('item') || 'vest';
function show(item) { curItem = item; for (const b of document.querySelectorAll('[data-item]')) b.classList.toggle('on', b.dataset.item === item); renderItem(item); window.__sheet = item; }
for (const b of document.querySelectorAll('[data-item]')) b.addEventListener('click', () => { if (gear) show(b.dataset.item); });
drawGrid();
load().then(() => { show(curItem); window.__ready = true; }).catch(e => { console.error(e); $('#status').textContent = '오류: ' + e.message; });
window.__sheetShow = show;
