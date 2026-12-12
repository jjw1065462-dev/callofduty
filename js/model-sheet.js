// 모델 개선 시트: 탄약 상자 · 물통 바리케이드 · 적군 병사를 "현재 게임 모델 / 개선안(낮) / 개선안(게임 밤 조명)"으로 나란히
import * as THREE from 'three';
import { createAssetKit } from './assets/index.js';
import { PBRLibrary } from './assets/pbr.js';
import { loadSoldierTemplate, dressSoldier, LOOKS } from './enemies/soldierModel.js';
import { AnatomyRig } from './enemies/anatomy.js';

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

  const HD = kit.propsHD, P = kit.propsOld;
  // ── 1줄: 탄약 상자 ──
  { const s = studio(2); put(s, P.ammoCrate(), 0, 0, 0, 0.5);
    cell(0, '탄약 상자 · 이전', '매끈한 초록 상자, 글자·손잡이 없음', s, [1.75, 1.25, 1.65], [0, 0.32, 0], 34); }
  { const s = studio(2); put(s, HD.ammoCrate(), 0, 0, 0, 0.5);
    cell(1, '탄약 상자 · 개선', '낡은 올리브 나무 판재, 보강 각목·밧줄 손잡이·걸쇠, 스텐실 글자, 뒤 경첩으로 열린 뚜껑, 안에 탄약 캔 4개 + 탄창', s, [1.75, 1.25, 1.65], [0, 0.32, 0], 34); }
  { const s = nightSet([-1.2, 3.5, 1.5], [0, 0.2, 0]); put(s, HD.ammoCrate(), 0, 0, 0, -0.3);
    cell(2, '탄약 상자 · 개선 (밤)', '가로등 아래, 위에서 내려다본 안쪽', s, [0.3, 1.5, 1.2], [0, 0.2, 0], 40); }

  // ── 2줄: 주황 물통 바리케이드 ──
  { const s = studio(2.5); put(s, P.waterBarrier(), 0, 0, 0, 0.45);
    cell(3, '물통 바리케이드 · 이전', '주황 상자 하나', s, [2.1, 1.3, 2.0], [0, 0.45, 0], 34); }
  { const s = studio(2.5); put(s, HD.waterBarrier(), 0, 0, 0, 0.45);
    cell(4, '물통 바리케이드 · 개선', '블로우 성형 플라스틱 몸통, 지게차 홈 다리, 볼록 패널·반사 테이프·손잡이 구멍, 연결 고리+핀, 물 주입구·배수 마개, 바닥 쪽 흙때', s, [2.1, 1.3, 2.0], [0, 0.45, 0], 34); }
  { const s = nightSet([-1.5, 4, 2], [0, 0.4, 0]);
    for (let k = 0; k < 3; k++) put(s, HD.waterBarrier(), -1.25 + k * 1.25, 0, 0, 0);
    cell(5, '물통 바리케이드 · 개선 (밤)', '세 개를 이어서 세운 모습', s, [1.6, 1.3, 3.2], [0, 0.4, 0], 42); }

  // ── 3줄: 적군 병사 ──
  const soldier = async (legacy) => {
    const t = await loadSoldierTemplate(kit, pbr, { legacy });
    if (!legacy) dressSoldier(t.scene, LOOKS[0], 0);
    const mx = new THREE.AnimationMixer(t.scene); mx.clipAction(t.clips.Idle).play(); mx.update(0.6);
    if (t.anatomy) { t.scene.updateMatrixWorld(true); new AnatomyRig(t.scene, t.anatomy).update(); }
    return shadowAll(t.scene);
  };
  { const s = studio(3); const o = await soldier(true); o.rotation.y = Math.PI + 0.5; s.add(o);
    cell(6, '적군 병사 · 이전', '헬멧이 정수리만 덮어 뒤통수가 까만 공, 큰 원통 이어컵, 각진 부츠, 큰 위장 무늬', s, [0.75, 1.72, 1.45], [0, 1.38, 0], 34); }
  { const s = studio(3); const o = await soldier(false); o.rotation.y = Math.PI + 0.5; s.add(o);
    cell(7, '적군 병사 · 개선', '하이컷 헬멧(뒤통수까지 덮음, 고무 테두리)·Y자 턱끈, 납작한 타원 이어컵+레일 고정 팔, 둥근 부츠(앞코 좁음, 끈 고리, 뒤꿈치), 촘촘한 위장 무늬, 올리브 회색 복면', s, [0.75, 1.72, 1.45], [0, 1.38, 0], 34); }
  { const s = nightSet([1.5, 4, 2], [0, 1.4, 0]); const o = await soldier(false); o.rotation.y = 0.9; s.add(o);
    cell(8, '적군 병사 · 개선 (밤, 머리 뒤쪽)', '플레이어가 뒤로 돌아 접근할 때 보이는 모습', s, [-0.15, 1.95, 1.0], [0, 1.55, 0], 34); }

  await new Promise((res) => { const m = THREE.DefaultLoadingManager; let done = false; m.onLoad = () => { if (!done) { done = true; res(); } }; setTimeout(() => { if (!done) { done = true; res(); } }, 15000); });
  await new Promise(r => setTimeout(r, 300));
  render(); render();
  $('#status').textContent = '';
  window.__sheetReady = true;
}
build().catch(e => { console.error(e); $('#status').textContent = '오류: ' + e.message; });
addEventListener('resize', () => render());
