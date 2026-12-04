// 모델 개선 시트: 소총 · 세단 · 지게차를 "현재 게임 모델 / 개선안(낮) / 개선안(게임 밤 조명)"으로 나란히
import * as THREE from 'three';
import { createAssetKit } from './assets/index.js';
import { PBRLibrary } from './assets/pbr.js';
import { makeVehiclesHD } from './assets/vehicleHD.js';
import { makeForkliftHD } from './assets/forkliftHD.js';

const $ = (s) => document.querySelector(s);
const W = 1600, H = 1000, COLS = 3, ROWS = 3, CW = Math.floor(W / COLS), CH = Math.floor(H / ROWS);
const fit = () => { const s = Math.min(1, innerWidth / W); $('#sheet').style.transform = `scale(${s})`; $('#wrap').style.height = (H + 40) * s + 'px'; };
addEventListener('resize', fit); fit();

const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setScissorTest(true);

// 환경맵: 낮(흐린 하늘) / 밤(어두운 하늘 + 도시 불빛 띠)
function makeEnv(night) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: night
      ? 'varying vec3 d; void main(){ float h = d.y; vec3 c = mix(vec3(.05,.055,.06), vec3(.012,.014,.02), clamp(h*2.,0.,1.)); c += vec3(.5,.36,.2) * exp(-abs(h)*14.) * (.6 + .4*sin(atan(d.z,d.x)*9.)); c += vec3(1.,.75,.45) * pow(max(dot(d, normalize(vec3(-.4,.8,.3))),0.), 60.) * 3.; gl_FragColor = vec4(c,1.); }'
      : 'varying vec3 d; void main(){ float h = d.y; vec3 sky = mix(vec3(.7,.72,.72), vec3(.4,.48,.56), clamp(h,0.,1.)); vec3 c = h > 0. ? sky : mix(vec3(.6,.6,.58), vec3(.2,.2,.19), clamp(-h*3.,0.,1.)); c += vec3(1.,.95,.86) * pow(max(dot(d, normalize(vec3(-.5,.7,.5))),0.), 24.) * 1.4; gl_FragColor = vec4(c,1.); }' })));
  const p = new THREE.PMREMGenerator(renderer); const t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}
const envDay = makeEnv(false), envNight = makeEnv(true);
const shadowAll = (o) => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

function studio(range = 6, sun = [-6, 10, 8], floorY = 0) {
  const scene = new THREE.Scene(); scene.environment = envDay; scene.background = new THREE.Color(0x1d2226);
  scene.add(new THREE.HemisphereLight(0xd8dde2, 0x3a3835, 0.45));
  const d = new THREE.DirectionalLight(0xfff1de, 2.6); d.position.set(...sun); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
  const c = d.shadow.camera; c.left = c.bottom = -range; c.right = c.top = range; c.near = 0.1; c.far = 60; d.shadow.bias = -0.0003; d.shadow.normalBias = 0.01;
  scene.add(d, d.target);
  const rim = new THREE.DirectionalLight(0xbfd4ff, 0.7); rim.position.set(5, 4, -8); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = floorY; floor.receiveShadow = true; scene.add(floor);
  return scene;
}
// 밤: 젖은 아스팔트 같은 바닥 + 가로등 스포트라이트 + 달빛·안개
function nightSet(lamp = [-3, 6, 3], target = [0, 0, 0]) {
  const scene = new THREE.Scene(); scene.environment = envNight; scene.background = new THREE.Color(0x0c1014);
  scene.fog = new THREE.FogExp2(0x101419, 0.03);
  scene.add(new THREE.HemisphereLight(0x3a4a5e, 0x15130f, 0.42));
  const moon = new THREE.DirectionalLight(0x9db6dc, 0.38); moon.position.set(-4, 8, 5); scene.add(moon);
  const s = new THREE.SpotLight(0xffe0b0, 90, 30, 0.75, 0.6, 1.6); s.position.set(...lamp); s.target.position.set(...target);
  s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0002; scene.add(s, s.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.35, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  return scene;
}
const cells = [];
function cell(i, title, sub, scene, pos, look, fov = 32) {
  const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
  const cam = new THREE.PerspectiveCamera(fov, CW / CH, 0.01, 400); cam.position.set(...pos); cam.lookAt(...look);
  const el = document.createElement('div'); el.className = 'cell';
  Object.assign(el.style, { left: x + 'px', top: 40 + y + 'px', width: CW + 'px', height: CH + 'px' });
  el.innerHTML = `<div class="t">${title}</div><div class="s">${sub}</div>`;
  $('#cells').appendChild(el);
  cells.push({ x, y, scene, cam });
  return cam;
}
function render() {
  for (const c of cells) {
    const y = H - c.y - CH;
    renderer.setViewport(c.x, y, CW, CH); renderer.setScissor(c.x, y, CW, CH);
    renderer.render(c.scene, c.cam);
  }
}

async function build() {
  const pbr = new PBRLibrary(renderer, { quality: 'high' });
  const kit = createAssetKit(renderer, { textureSize: 512, pbr });
  const L = kit.lib, HDV = makeVehiclesHD(L), forkHD = makeForkliftHD(L);
  const put = (scene, o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(shadowAll(o)); return o; };

  // ── 1줄: 소총 (게임에서 보이는 왼쪽 면) ──
  const gun = (hd, arms = false) => { const v = kit.viewmodel({ hd }).rifle; if (!arms) for (const a of Object.values(v.arms)) a.group.visible = false; return v; };
  { const s = studio(1, [-2, 4, 2]); put(s, gun(false).group, 0, 0.32, 0, 0);
    cell(0, '소총 · 현재', '반듯한 상자 부품, 마모 없는 균일한 도장', s, [-0.95, 0.42, -0.12], [0, 0.31, -0.14], 40); }
  { const s = studio(1, [-2, 4, 2]); put(s, gun(true).group, 0, 0.32, 0, 0);
    cell(1, '소총 · 개선', '모서리 도장 벗겨짐(알루미늄 노출)·가는 긁힘·손때 · 전술 라이트+압력 스위치 케이블, 핸드스톱, QD 슬링 소켓, 나사, 왼쪽 조정간, 예비 가늠자', s, [-0.95, 0.42, -0.12], [0, 0.31, -0.14], 40); }
  { // 1인칭 구도 + 게임 밤 조명(팔 조명과 같은 값)
    const s = new THREE.Scene(); s.environment = envNight; s.background = new THREE.Color(0x0d1015);
    s.add(new THREE.HemisphereLight(0x3a4a5e, 0x15130f, 0.6));
    const key = new THREE.DirectionalLight(0xffd2a0, 2.0); key.position.set(-0.6, 0.9, 0.2); s.add(key);
    const rim = new THREE.DirectionalLight(0x8fb0ff, 0.5); rim.position.set(0.6, 0.3, -1); s.add(rim);
    const v = gun(true, true); v.group.position.set(...v.hip); v.group.rotation.set(...v.hipRot); s.add(v.group);
    cell(2, '소총 · 개선 (1인칭 · 밤)', '게임 화면과 같은 위치·화각, 가로등 아래 조명', s, [0, 0, 0], [0, -0.02, -1], 55); }

  // ── 2줄: 세단 ──
  { const s = studio(5); put(s, kit.vehicles.sedan(0xd6d4ce), 0, 0, 0, 0.2);
    cell(3, '세단 · 현재', '평평한 판을 이은 차체, 검은 유리, 원통 바퀴', s, [5.8, 1.7, 2.6], [0, 0.65, 0.1], 36); }
  { const s = studio(5); put(s, HDV.sedan(0xd6d4ce), 0, 0, 0, 0.2);
    cell(4, '세단 · 개선', '둥근 모서리·불룩한 옆면·텀블홈, 클리어코트 도장+아래 흙때, 비치는 유리와 실내, 5스포크 휠·브레이크, 전조등·그릴·번호판·문 틈', s, [5.8, 1.7, 2.6], [0, 0.65, 0.1], 36); }
  { const s = nightSet([-2.5, 6, 2], [0, 0, 0]); put(s, HDV.sedan(0x8c1d1a), 0, 0, 0, 2.4); put(s, HDV.sedan(0x4a5560, { plateText: '58나 2041' }), 2.6, 0, -2.4, -0.4);
    cell(5, '세단 · 개선 (밤, 뒤쪽)', '가로등 아래 젖은 바닥 · 후미등·머플러·번호판, 도장 반사와 유리 너머 시트 실루엣', s, [-3.6, 1.6, 5.4], [0.6, 0.7, -0.4], 38); }

  // ── 3줄: 지게차 ──
  { const s = studio(4); put(s, kit.port.forklift(true), 0, 0, 0, 0.7);
    cell(6, '지게차 · 현재', '노란 상자 차체, 판자 기둥, 원통 바퀴', s, [5.4, 2.4, 1.4], [0, 1.0, 0.2], 36); }
  { const s = studio(4); put(s, forkHD(true), 0, 0, 0, 0.7);
    cell(7, '지게차 · 개선', '둥근 평형추·후미등·경고 줄무늬, 시트·핸들·레버, 각관 헤드가드, ㄷ자 2단 마스트·실린더·체인, 짐받이 격자, LPG 통, 트레드 타이어', s, [5.4, 2.4, 1.4], [0, 1.0, 0.2], 36); }
  { const s = nightSet([2, 6.5, 2], [0, 0.5, 0]); put(s, forkHD(false), 0, 0, 0, 2.6);
    cell(8, '지게차 · 개선 (밤, 뒤쪽)', '평형추 경고 줄무늬·후미등·LPG 통 · 경광등', s, [-3.4, 2.2, -3.6], [0, 1.0, 0], 40); }

  await new Promise((res) => { const m = THREE.DefaultLoadingManager; let done = false; m.onLoad = () => { if (!done) { done = true; res(); } }; setTimeout(() => { if (!done) { done = true; res(); } }, 15000); });
  await new Promise(r => setTimeout(r, 300));
  render(); render();
  $('#status').textContent = '';
  window.__sheetReady = true;
}
build().catch(e => { console.error(e); $('#status').textContent = '오류: ' + e.message; });
addEventListener('resize', () => render());
