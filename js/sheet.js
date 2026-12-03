// 에셋 시트 뷰어: 한 장의 WebGL 캔버스에 칸마다 다른 장면을 그림 (게임에는 아직 적용 안 함)
import * as THREE from 'three';
import { createAssetKit, ATLAS } from './assets/index.js';

const $ = s => document.querySelector(s);
const sheet = $('#sheet'), over = $('#over');
const W = 1536, H = 1024;

// 화면 폭에 맞춰 시트 축소
function fit() { const s = Math.min(1, innerWidth / W); sheet.style.transform = `scale(${s})`; $('#wrap').style.height = H * s + 'px'; }
addEventListener('resize', fit); fit();

const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.setSize(W, H, false);
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setScissorTest(true);

// 공용 환경맵 (흐린 하늘)
function makeEnv() {
  const s = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float h = d.y; vec3 sky = mix(vec3(.72,.71,.68), vec3(.42,.5,.6), clamp(h,0.,1.)); vec3 g = vec3(.22,.21,.2); vec3 c = h > 0. ? sky : mix(vec3(.72,.71,.68), g, clamp(-h*3.,0.,1.)); c += vec3(1.,.95,.85) * pow(max(dot(d, normalize(vec3(-.5,.7,.5))),0.), 30.) * 1.5; gl_FragColor = vec4(c,1.); }' });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
  const p = new THREE.PMREMGenerator(renderer); const t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}
const env = makeEnv();
function studio({ shadow = true, sun = [-6, 10, 8], intensity = 2.6, range = 14 } = {}) {
  const scene = new THREE.Scene(); scene.environment = env;
  scene.add(new THREE.HemisphereLight(0xd8dde2, 0x3a3835, 0.5));
  const d = new THREE.DirectionalLight(0xfff1de, intensity); d.position.set(...sun); scene.add(d);
  if (shadow) { d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = c.bottom = -range; c.right = c.top = range; c.near = 0.5; c.far = 80; d.shadow.bias = -0.0003; d.shadow.normalBias = 0.02; }
  const rim = new THREE.DirectionalLight(0xbfd4ff, 0.6); rim.position.set(5, 4, -8); scene.add(rim);
  return scene;
}
const shadowFloor = (scene, size = 60, opacity = 0.45) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
};

const cells = []; // { el, scene, camera, labels:[{text, pos}] }
const cellEl = id => document.querySelector(`[data-cell="${id}"]`);
function rectOf(el) { // 시트 좌표계 기준 위치
  const sr = sheet.getBoundingClientRect(), r = el.getBoundingClientRect(), s = sr.width / W;
  return { x: (r.left - sr.left) / s, y: (r.top - sr.top) / s, w: r.width / s, h: r.height / s };
}
function addCell(el, scene, camera, labels = [], tags = []) { const c = { el, scene, camera, labels, tags }; cells.push(c); return c; }
function cam(fov, pos, look, aspect) { const c = new THREE.PerspectiveCamera(fov, aspect, 0.01, 200); c.position.set(...pos); c.lookAt(...look); return c; }

const status = $('#status');
const tick = () => new Promise(r => requestAnimationFrame(() => r()));

async function build() {
  const kit = createAssetKit(renderer, { textureSize: 512 });
  const P = kit.props, B = kit.building;

  // ───── A. 뷰모델 ─────
  status.textContent = '뷰모델…'; await tick();
  {
    const scene = studio({ sun: [-1, 2, 2], range: 1, intensity: 2.8 });
    const vm = kit.viewmodel(); scene.add(vm.rifle.group);
    const r1 = rectOf(cellEl('A1')), r2 = rectOf(cellEl('A2')), r3 = rectOf(cellEl('A3'));
    addCell(cellEl('A1'), scene, cam(30, [0.78, 0.26, 0.5], [-0.04, -0.05, -0.17], r1.w / r1.h), [], [['3/4 시점', 'bl']]);
    addCell(cellEl('A2'), scene, cam(30, [1.45, 0.02, -0.13], [0, -0.04, -0.13], r2.w / r2.h), [], [['측면', 'tr']]);
    addCell(cellEl('A3'), scene, cam(24, [0.25, 0.12, -1.6], [0, -0.02, 0], r3.w / r3.h), [], [['정면', 'tr']]);
  }

  // ───── B. 소품 ─────
  status.textContent = '도시 소품…'; await tick();
  {
    const scene = studio({ sun: [-8, 14, 10], range: 16 }); shadowFloor(scene);
    const labels = [];
    const place = (fn, x, z, ry = 0, name) => { const g = fn(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); if (name) labels.push({ text: name, pos: new THREE.Vector3(x, -0.05, z + 0.6) }); return g; };
    place(P.jerseyHazard, -9.2, -3, 0, '바리케이드'); place(P.jersey, -6.9, -3, 0);
    place(P.streetLight, -3.6, -3.6, 0, '가로등'); place(P.trafficLight, -0.6, -3.6, 0, '신호등'); place(P.trafficLightSmall, 3.4, -3.2, 0);
    place(P.shopfront, 8.6, -4.2, 0, '상점 정면');
    place(P.cone, -10, 0.2, 0, '라바콘'); place(P.bollard, -9, 0.3); place(P.dumpster, -6.7, 0, 0.1, '쓰레기 컨테이너'); place(P.bench, -3.4, 0.2, 0, '벤치');
    place(P.crate, -1.1, 0.2, 0.25, '나무 상자'); place(P.ammoCrate, 0.8, 0.6, -0.2, '탄약 상자'); place(P.trashCan, 2.5, 0.4, 0, '휴지통');
    place(() => P.sandbags(1.9, 5), -8.6, 3, 0, '모래주머니'); place(P.barrelBlue, -6.3, 2.8, 0, '드럼통'); place(P.barrelRust, -5.6, 3.4, 0.5);
    place(P.waterBarrier, -3.6, 3, 0.15, '물 바리케이드'); place(P.speedSign, -1.6, 2.6, 0, '표지판'); place(P.stopSign, -0.5, 2.9, 0);
    place(P.chevron, 1.0, 3.0, -0.1); place(P.crowdBarrier, 3.4, 1.8, 0, '철제 펜스'); place(P.manholePatch, 7.6, 2.4, 0, '맨홀 · 보도블록');
    const r = rectOf(cellEl('B'));
    addCell(cellEl('B'), scene, cam(30, [0.6, 7.6, 19.5], [0.6, 2.9, 0], r.w / r.h), []);
  }

  // ───── C. 건물 키트 ─────
  status.textContent = '건물 키트…'; await tick();
  {
    const scene = studio({ sun: [-10, 12, 14], range: 16 }); shadowFloor(scene);
    const labels = [];
    const put = (fn, x, z, ry, name, ly = -0.1) => { const g = fn(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); labels.push({ text: name, pos: new THREE.Vector3(x, ly, z + 0.8) }); };
    put(B.wallOpening, -8.2, 0, 0, '창문 구멍 벽'); put(B.wallPlain, -4.8, 0, 0, '민벽'); put(B.wallDoor, -1.4, 0, 0, '출입문 벽');
    put(B.wallWindow, 2.0, 0, 0, '유리창 벽'); put(B.wallPanel, 5.4, 0, 0, '패널 벽'); put(B.pillar, 8.1, 0, 0, '기둥');
    put(B.stairs, -7.6, 5, 0, '계단 + 난간'); put(B.balcony, -2.6, 5.2, 0, '발코니 난간'); put(B.parapet, 1.3, 5.6, 0, '옥상 파라펫');
    put(B.acUnit, 4.1, 5.6, -0.3, '실외기'); put(B.vent, 6.0, 5.4, 0, '굴뚝 · 환기구');
    const r = rectOf(cellEl('C'));
    addCell(cellEl('C'), scene, cam(30, [0, 7.5, 19.5], [0, 1.1, 2.4], r.w / r.h), labels);
  }

  // ───── D. 텍스처 아틀라스 ─────
  status.textContent = '텍스처…'; await tick();
  {
    const tiles = $('#tiles');
    const scene = new THREE.Scene(); scene.environment = env;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-1.2, 1.4, 1.1); scene.add(key); // 비스듬한 빛 → 노멀맵 요철이 보임
    ATLAS.forEach(([name, label], i) => {
      const col = i % 5, row = Math.floor(i / 5);
      const el = document.createElement('div'); el.className = 'cell framed';
      Object.assign(el.style, { left: 14 + col * 144 + 'px', top: 38 + row * 128 + 'px', width: '132px', height: '100px' });
      el.innerHTML = `<div class="tile-lbl">${label}</div>`;
      tiles.append(el);
      const x = i * 4;
      if (name === 'chainLink') { const back = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshStandardMaterial({ color: 0x232527, roughness: 0.9 })); back.position.set(x, 0, -0.12); scene.add(back); }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.0), kit.lib.get(name, { repeat: name === 'chainLink' ? [1.6, 1.2] : [1.32 / 1.32, 1.0 / 1.32] }));
      m.position.set(x, 0, 0); scene.add(m);
      const c = new THREE.OrthographicCamera(-0.66, 0.66, 0.5, -0.5, 0.1, 10); c.position.set(x, 0, 3); c.lookAt(x, 0, 0);
      addCell(el, scene, c);
    });
  }

  // ───── F. 시각 효과 ─────
  status.textContent = '이펙트…'; await tick();
  {
    const scene = new THREE.Scene();
    const T = kit.vfx.textures, S = (name, t, seed, x, y, z = 0) => { const g = kit.vfx.snapshot(kit.vfx.presets[name], T, t, seed); g.position.set(x, y, z); scene.add(g); return g; };
    const labels = [];
    const L = (t, x, y) => labels.push({ text: t, pos: new THREE.Vector3(x, y, 0) });
    S('dustCloud', 1.0, 3, -8.2, 2.1); L('먼지', -8.2, 0.75);
    S('smokePuff', 1.2, 4, -4.6, 1.9); L('연기', -4.6, 0.75);
    S('explosion', 0.12, 9, -0.9, 2.0).children.forEach(s => { if (s.material.map === T.smokeDark || s.material.map === T.dust) s.visible = false; });
    const fl = S('muzzleFlash', 0.02, 2, -0.9, 2.0); fl.scale.setScalar(4.5); L('폭발 섬광', -0.9, 0.75);
    S('sparks', 0.2, 6, 2.8, 1.8); L('불꽃', 2.8, 0.75);
    S('smokeColumn', 3, 8, 7.0, -2.0); L('연기 기둥', 7.0, -2.75);
    S('tracer', 0.02, 1, -6.2, -1.2).scale.set(1.5, 1, 1); L('예광탄', -6.2, -2.75);
    S('explosion', 0.32, 12, -1.2, -2.0); L('지면 폭발', -1.2, -2.75);
    const ring = S('impactRing', 0.3, 13, 3.0, -2.0); ring.rotation.x = 1.0; L('착탄 먼지', 3.0, -2.75);
    // 지면 폭발 아래 그을음 바닥
    const r = rectOf(cellEl('F'));
    addCell(cellEl('F'), scene, cam(32, [0, 0.2, 13], [0, 0.2, 0], r.w / r.h), labels);
  }

  buildHud();
  status.textContent = '';
  draw();
  addEventListener('resize', draw);
  window.__sheetReady = true;
}

function draw() {
  over.innerHTML = '';
  renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true);
  for (const c of cells) {
    const r = rectOf(c.el);
    renderer.setViewport(r.x, H - r.y - r.h, r.w, r.h); renderer.setScissor(r.x, H - r.y - r.h, r.w, r.h);
    renderer.render(c.scene, c.camera);
    for (const l of c.labels) { // 월드 좌표 → 칸 안 화면 좌표
      const p = l.pos.clone().project(c.camera);
      const d = document.createElement('div'); d.className = 'lbl'; d.textContent = l.text;
      d.style.left = r.x + (p.x * 0.5 + 0.5) * r.w + 'px'; d.style.top = r.y + (-p.y * 0.5 + 0.5) * r.h + 'px';
      over.append(d);
    }
    for (const [t, corner] of c.tags) {
      const d = document.createElement('div'); d.className = 'tag'; d.textContent = t;
      if (corner === 'bl') { d.style.left = r.x + 10 + 'px'; d.style.top = r.y + r.h - 22 + 'px'; } else { d.style.left = r.x + r.w - 10 + 'px'; d.style.top = r.y + 8 + 'px'; d.style.transform = 'translateX(-100%)'; }
      over.append(d);
    }
  }
}

// ───── E. HUD (HTML/SVG) ─────
function buildHud() {
  const a = $('#hudArea');
  const ch = [
    '<path d="M28 8v14M28 34v14M8 28h14M34 28h14" stroke-width="2.4"/>',
    '<path d="M28 10v12M28 34v12M10 28h12M34 28h12" stroke-width="2"/><rect x="25" y="25" width="6" height="6" fill="none" stroke-width="1.6"/>',
    '<circle cx="28" cy="28" r="16" fill="none" stroke-width="2.2"/><circle cx="28" cy="28" r="2.2"/><path d="M28 8v6M28 42v6M8 28h6M42 28h6" stroke-width="2"/>',
    '<path d="M28 34v14M8 28h14M34 28h14" stroke-width="2.4"/><circle cx="28" cy="28" r="1.8"/>',
    '<path d="M14 14l8 8M42 14l-8 8M14 42l8-8M42 42l-8-8" stroke-width="2.2"/><circle cx="28" cy="28" r="1.8"/>',
  ];
  let h = ch.map((p, i) => `<div class="ch" style="left:${8 + i * 78}px;top:6px"><svg viewBox="0 0 56 56">${p}</svg></div>`).join('');
  // 체력 / 방탄
  h += `<div class="hud" style="left:6px;top:150px;display:grid;gap:12px">
    <div class="vit"><svg viewBox="0 0 24 24"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/></svg><span>100</span><div class="bar"><i style="width:100%"></i></div></div>
    <div class="vit"><svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z"/></svg><span>50</span><div class="bar ar"><i style="width:50%"></i></div></div></div>`;
  // 무기 + 탄약
  h += `<div class="hud" style="left:228px;top:150px;display:flex;align-items:center;gap:16px">
    <svg viewBox="0 0 120 40" width="110" height="38" fill="#fff" style="filter:drop-shadow(0 1px 1px #000)"><path d="M2 14h22l4-4h44l2-4h10v4h22v6h12v3H106v3H76l-2 3H62l-4 14h-9l3-14H44l-6 4H30v-4H18l-6 6H4l2-9H2z"/><rect x="40" y="4" width="14" height="6"/></svg>
    <div class="ammo"><span>30</span><span class="sep"></span><span class="res">90</span></div></div>`;
  // 수류탄 / 섬광탄
  h += `<div class="hud" style="left:262px;top:208px;display:flex;gap:26px;font:700 20px Arial">
    <span style="display:flex;align-items:center;gap:8px"><svg viewBox="0 0 24 24" width="22" height="22" fill="#fff"><path d="M10 2h4v3h-4zM15 4l4-2 1 2-4 2zM12 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14z"/></svg>2</span>
    <span style="display:flex;align-items:center;gap:8px"><svg viewBox="0 0 24 24" width="22" height="22" fill="#fff"><path d="M9 1h6v3H9zM16 2l3 1-1 2-2-1zM8 5h8v17H8z"/></svg>1</span></div>`;
  // 미니맵
  h += `<canvas class="mm" id="mmc" width="180" height="180" style="left:470px;top:8px;width:170px;height:170px"></canvas>
    <div class="hud" style="left:550px;top:-10px;font:700 12px Arial">N</div>`;
  // 목표 마커, 상호작용, 처치
  h += `<div class="hud" style="left:672px;top:4px;display:grid;justify-items:center;gap:12px">
    <svg viewBox="0 0 48 48" width="46" height="46"><path d="M24 3l21 21-21 21L3 24z" fill="#f0b429" stroke="#7a5600" stroke-width="2"/><path d="M24 13l11 11-11 11-11-11z" fill="#1d1a10"/><path d="M24 18l6 6-6 6-6-6z" fill="#f0b429"/></svg>
    <kbd>E</kbd><div class="icon-lbl">상호작용</div>
    <svg viewBox="0 0 48 48" width="40" height="40" fill="#fff"><path d="M24 4c-9 0-16 7-16 15 0 5 2 8 5 10v6h4v-4h3v4h8v-4h3v4h4v-6c3-2 5-5 5-10 0-8-7-15-16-15zm-7 14a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm14 0a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-7 9l3 5h-6z"/></svg>
    </div>`;
  // 히트마커, 재장전 안내
  h += `<div class="hud" style="left:20px;top:78px;display:flex;gap:30px;align-items:center;font:700 13px Arial">
    <svg viewBox="0 0 40 40" width="34" height="34" stroke="#fff" stroke-width="2.6"><path d="M8 8l8 8M32 8l-8 8M8 32l8-8M32 32l-8-8"/></svg>
    <svg viewBox="0 0 40 40" width="34" height="34" stroke="#ff4b3a" stroke-width="3"><path d="M6 6l9 9M34 6l-9 9M6 34l9-9M34 34l-9-9"/></svg>
    <span style="color:#f0b429">R 재장전</span>
    <span style="background:rgba(0,0,0,.45);padding:3px 10px">표적 처치 <b style="color:#f0b429">헤드샷</b></span></div>`;
  a.innerHTML = h;
  // 미니맵 그림
  const c = $('#mmc').getContext('2d');
  c.fillStyle = '#2b2e32'; c.fillRect(0, 0, 180, 180);
  c.fillStyle = '#3f4348'; c.fillRect(74, 0, 32, 180); c.fillRect(0, 74, 180, 32);
  c.fillStyle = '#6a7078'; [[10, 10, 52, 50], [118, 8, 54, 56], [8, 118, 56, 54], [118, 120, 50, 50], [70, 30, 14, 10]].forEach(r => c.fillRect(...r));
  c.fillStyle = '#4b5056'; [[30, 66, 18, 4], [112, 98, 4, 14], [88, 140, 12, 6]].forEach(r => c.fillRect(...r));
  c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(90, 120); c.arc(90, 120, 46, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); c.fill();
  c.fillStyle = '#ff4b3a'; [[60, 40], [130, 90], [100, 60], [40, 150]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); });
  c.fillStyle = '#f0b429'; c.beginPath(); c.moveTo(90, 110); c.lineTo(97, 127); c.lineTo(90, 123); c.lineTo(83, 127); c.closePath(); c.fill();
}

build().catch(e => { status.textContent = '오류: ' + e.message; console.error(e); });
