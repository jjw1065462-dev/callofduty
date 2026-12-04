// 모델 개선 시트: 쓰레기 수거함 · 모래주머니 · 현장 사무실을 "현재 게임 모델 / 개선안(낮) / 개선안(게임 밤 조명)"으로 나란히
import * as THREE from 'three';
import { createAssetKit } from './assets/index.js';
import { PBRLibrary } from './assets/pbr.js';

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
  const HDV = kit.vehicles, forkHD = kit.port.forklift;
  const put = (scene, o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(shadowAll(o)); return o; };

  const HD = kit.propsHD, P = kit.propsOld, Port = { portacabin: kit.port.portacabinOld };
  // ── 1줄: 쓰레기 수거함 ──
  { const s = studio(3); put(s, P.dumpster(), 0, 0, 0, 0.6);
    cell(0, '쓰레기 수거함 · 이전', '초록 상자 하나, 얼룩 텍스처, 뚜껑·바퀴가 거의 안 보임', s, [3.2, 1.9, 2.4], [0, 0.6, 0], 34); }
  { const s = studio(3); put(s, HD.dumpster(), 0, 0, 0, 0.6);
    cell(1, '쓰레기 수거함 · 개선', '앞 경사면 철제 통, 접힌 테두리·보강대·포크 포켓, 플라스틱 뚜껑 2장(하나는 들림)·경첩, 회전 바퀴 4개, 스티커, 안에 쓰레기 봉투', s, [3.2, 1.9, 2.4], [0, 0.6, 0], 34); }
  { const s = nightSet([-2, 5, 2.5], [0, 0.5, 0]); put(s, HD.dumpster(), 0, 0, 0, 0.35);
    cell(2, '쓰레기 수거함 · 개선 (밤)', '가로등 아래 젖은 바닥', s, [-1.6, 1.5, 3.6], [0, 0.65, 0], 38); }

  // ── 2줄: 모래주머니 ──
  { const s = studio(3); put(s, P.sandbags(3.2, 7), 0, 0, 0, 0);
    cell(3, '모래주머니 · 이전', '일자 벽, 매끈하고 번들거리는 똑같은 캡슐 (빵·소시지처럼 보임)', s, [2.8, 2.6, -3.6], [0, 0.4, 0], 40); }
  { const s = studio(3); put(s, HD.sandbags(3.2, 7), 0, 0, 0, 0);
    cell(4, '모래주머니 · 개선', '반원으로 두르고 끝으로 갈수록 단이 낮아짐, 아래 3단은 두 겹 · PP 마대 짜임, 바닥은 눌려 평평·위는 불룩, 묶은 쪽 주름+매듭', s, [2.8, 2.6, -3.6], [0, 0.4, 0], 40); }
  { const s = nightSet([-2.5, 5, 3], [0, 0.4, 0]); put(s, HD.sandbags(4, 7), 0, 0, 0, 0);
    cell(5, '모래주머니 · 개선 (밤, 안쪽)', '진지 안에서 엄폐할 때 보이는 모습 (게임 배치 크기 4m)', s, [0.5, 1.6, 1.6], [-0.3, 0.45, -1.1], 62); }

  // ── 3줄: 현장 사무실 ──
  { const s = studio(6); put(s, Port.portacabin(), 0, 0, 0, -0.45);
    cell(6, '현장 사무실 · 이전', '하얀 평면 창, 상자 실외기·계단, 평평한 문', s, [5.4, 2.6, 6.6], [0, 1.3, 0], 38); }
  { const s = studio(6); put(s, HD.portacabin(), 0, 0, 0, -0.45);
    cell(7, '현장 사무실 · 개선', '강철 틀+골판 벽, 알루미늄 창틀·방범 창살·블라인드 너머 실내, 철문(작은 창·레버·경첩), 줄무늬 철판 계단+난간, 벽걸이 실외기·배관, 홈통, 차양·등, 소화기, 간판', s, [5.4, 2.6, 6.6], [0, 1.3, 0], 38); }
  { const s = nightSet([1.5, 6, 5], [0, 1, 1]); put(s, HD.portacabin(), 0, 0, 0, 0.25);
    cell(8, '현장 사무실 · 개선 (밤)', '불 켜진 창과 문 위 등', s, [-2.6, 1.7, 6.2], [0.2, 1.3, 0.5], 44); }

  await new Promise((res) => { const m = THREE.DefaultLoadingManager; let done = false; m.onLoad = () => { if (!done) { done = true; res(); } }; setTimeout(() => { if (!done) { done = true; res(); } }, 15000); });
  await new Promise(r => setTimeout(r, 300));
  render(); render();
  $('#status').textContent = '';
  window.__sheetReady = true;
}
build().catch(e => { console.error(e); $('#status').textContent = '오류: ' + e.message; });
addEventListener('resize', () => render());
