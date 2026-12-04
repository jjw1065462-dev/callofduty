// 항구 에셋 시트: 게임과 같은 재질·모델을 칸마다 따로 그려서 한 장으로 보여 줌 (낮 조명으로 질감 확인)
import * as THREE from 'three';
import { createAssetKit } from './assets/index.js';
import { PBRLibrary } from './assets/pbr.js';
import { makePortMaterials } from './assets/portMaterials.js';
import { beam } from './world/harbor.js';

const $ = (s) => document.querySelector(s);
const W = 1600, H = 1000, COLS = 4, ROWS = 3, CW = W / COLS, CH = H / ROWS;
const fit = () => { const s = Math.min(1, innerWidth / W); $('#sheet').style.transform = `scale(${s})`; $('#wrap').style.height = (H + 40) * s + 'px'; };
addEventListener('resize', fit); fit();

const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setScissorTest(true);

// 흐린 바닷가 하늘 환경맵
function makeEnv() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float h = d.y; vec3 sky = mix(vec3(.7,.72,.72), vec3(.4,.48,.56), clamp(h,0.,1.)); vec3 c = h > 0. ? sky : mix(vec3(.6,.6,.58), vec3(.2,.2,.19), clamp(-h*3.,0.,1.)); c += vec3(1.,.95,.86) * pow(max(dot(d, normalize(vec3(-.5,.7,.5))),0.), 24.) * 1.4; gl_FragColor = vec4(c,1.); }' })));
  const p = new THREE.PMREMGenerator(renderer); const t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}
const env = makeEnv();
function studio(range = 8, sun = [-6, 10, 8]) {
  const scene = new THREE.Scene(); scene.environment = env; scene.background = new THREE.Color(0x1d2226);
  scene.add(new THREE.HemisphereLight(0xd8dde2, 0x3a3835, 0.45));
  const d = new THREE.DirectionalLight(0xfff1de, 2.6); d.position.set(...sun); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
  const c = d.shadow.camera; c.left = c.bottom = -range; c.right = c.top = range; c.near = 0.5; c.far = 120; d.shadow.bias = -0.0003; d.shadow.normalBias = 0.02;
  scene.add(d, d.target);
  const rim = new THREE.DirectionalLight(0xbfd4ff, 0.7); rim.position.set(5, 4, -8); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  return scene;
}
const shadowAll = (o) => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const cells = [];
function cell(i, title, sub, scene, pos, look, fov = 32) {
  const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
  const cam = new THREE.PerspectiveCamera(fov, CW / CH, 0.05, 400); cam.position.set(...pos); cam.lookAt(...look);
  const el = document.createElement('div'); el.className = 'cell';
  Object.assign(el.style, { left: x + 'px', top: 40 + y + 'px', width: CW + 'px', height: CH + 'px' });
  el.innerHTML = `<div class="t">${title}</div><div class="s">${sub}</div>`;
  $('#cells').appendChild(el);
  cells.push({ x, y, scene, cam });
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
  const PM = makePortMaterials(pbr), Port = kit.port, P = kit.props;
  const ctr = (color) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(6.06, 2.6, 2.44), PM.container(color)); uv(m.geometry); m.position.y = 1.3; g.add(m);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.5, 2.3), PM.paintedSteel(new THREE.Color(color).multiplyScalar(0.8).getHex(), 0.4, 1.2)); door.position.set(3.04, 1.3, 0); g.add(door);
    for (const z of [-0.55, 0.55]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.4, 0.04), PM.rustySteel(0x9aa0a4, 0.4)); b.position.set(3.07, 1.3, z); g.add(b); }
    for (const x of [-2.97, 2.97]) for (const z of [-1.16, 1.16]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), PM.paintedSteel(new THREE.Color(color).multiplyScalar(0.7).getHex(), 0.5, 1.2)); p.position.set(x, 1.3, z); g.add(p); }
    for (const y of [0.06, 2.54]) for (const z of [-1.16, 1.16]) { const p = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.12, 0.14), PM.paintedSteel(new THREE.Color(color).multiplyScalar(0.7).getHex(), 0.5, 1.2)); p.position.set(0, y, z); g.add(p); }
    return shadowAll(g); };
  const uv = (g) => { // 미터 단위 UV (상자 투영)
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      if (ax >= ay && ax >= az) u.setXY(i, p.getZ(i), p.getY(i)); else if (ay >= az) u.setXY(i, p.getX(i), p.getZ(i)); else u.setXY(i, p.getX(i), p.getY(i)); }
    return g;
  };
  const put = (scene, o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(shadowAll(o)); return o; };

  // 1. 컨테이너 적재
  { const s = studio(10); const C = [0xb5574a, 0x5a7fae, 0x6b8f6c, 0xc9964a, 0xd8d4cc, 0x2f5f8a];
    put(s, ctr(C[0]), 0, 0, 0); put(s, ctr(C[1]), 0.05, 2.6, 0); put(s, ctr(C[2]), -0.05, 5.2, 0.03);
    put(s, ctr(C[3]), 0, 0, 2.7); put(s, ctr(C[4]), 0.04, 2.6, 2.72); put(s, ctr(C[5]), 0, 0, -2.7);
    cell(0, '컨테이너 적재', '컨테이너 옆판 사진(회색) × 페인트 색 · 아래 모서리 녹, 윗모서리에서 흘러내린 녹물 줄, 녹 반점, 때', s, [11, 5.5, 13], [0, 3.2, 0], 34); }
  // 2. 컨테이너 근접
  { const s = studio(6, [-4, 6, 9]); put(s, ctr(0xb5574a), 0, 0, 0, 0.1); put(s, ctr(0x2f5f8a), 0.5, 0, -2.6, 0.05);
    cell(1, '컨테이너 근접', '옆판 주름(노멀맵)·문짝 잠금봉 · 녹은 거칠고 금속성 없음, 페인트는 약간 반짝임', s, [5.2, 1.6, 3.6], [1.2, 1.2, 0], 34); }
  // 3. 크레인 다리
  { const s = studio(10); const X = 0, parts = [];
    for (const z of [0, -10]) { parts.push(beam([X, 1.2, z], [X, 9, z], 1.3)); const b = new THREE.BoxGeometry(3.2, 1.2, 1.5); b.translate(X, 0.6, z); parts.push(b); }
    parts.push(beam([X, 8, 0], [X, 8, -10], 1.1, 1.5), beam([X, 1.6, 0], [X, 8, -10], 0.4));
    for (const g of parts) s.add(shadowAll(new THREE.Mesh(g, PM.crane(0x6f93ad))));
    for (const z of [0, -10]) for (const w of [-1.1, 1.1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 16), PM.rustySteel(0x707478, 0.5)); wh.rotation.x = Math.PI / 2; wh.position.set(X + w, 0.32, z + 0.8); s.add(shadowAll(wh)); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(20, 0.05, 0.16), PM.rustySteel(0x55585a, 0.6)); rail.position.set(0, 0.025, 0.8); s.add(rail);
    cell(2, '갠트리 크레인 다리', '페인트 칠한 강판(월드 좌표 투영) · 바퀴틀·바퀴·레일은 녹슨 강철', s, [9, 4.5, 8], [0, 3.6, -4], 40); }
  // 4. 선체
  { const s = studio(10); const sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x0f1a1f, roughness: 0.15 })); sea.rotation.x = -Math.PI / 2; sea.position.y = 0.05; s.add(sea);
    const lo = new THREE.Mesh(new THREE.BoxGeometry(16, 6.6, 6), PM.hull(0xd0a8a0)); lo.position.set(0, -2.7, 0); s.add(shadowAll(lo));
    const hi = new THREE.Mesh(new THREE.BoxGeometry(16, 6.6, 6), PM.paintedSteel(0x15191c, 0.14, 0.15)); hi.position.set(0, 3.9, 0); s.add(shadowAll(hi));
    put(s, ctr(0xc9964a), -3, 7.2, 0); put(s, ctr(0x5a7fae), 3.4, 7.2, 0.3); put(s, ctr(0xd8d4cc), 3.4, 9.8, 0.3);
    cell(3, '화물선 선체', '아래: 녹물 흐른 붉은 선저 페인트 / 위: 검은 선체 + 흘러내린 녹 · 갑판 위 컨테이너', s, [14, 4.5, 15], [0, 3.5, 0], 40); }
  // 5. 안벽
  { const s = studio(8); s.children.filter(o => o.isMesh).forEach(o => o.position.y = 0);
    const wall = new THREE.Mesh(uv(new THREE.BoxGeometry(14, 3.4, 1.2)), PM.quay()); wall.position.set(0, -1.7, -0.6); s.add(shadowAll(wall));
    const top = new THREE.Mesh(uv(new THREE.BoxGeometry(14, 0.05, 6)), PM.apron()); top.position.set(0, 0.0, 3); s.add(shadowAll(top));
    const edge = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 0.45), PM.paintedSteel(0xc9a43a, 0.3, 2)); edge.position.set(0, 0.1, 0.22); s.add(shadowAll(edge));
    for (const x of [-4.5, 3.5]) { const f = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.9, 0.55), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 })); f.position.set(x, -0.95, -1.45); s.add(shadowAll(f)); }
    put(s, Port.bollard(true), -2, 0, 0.9); put(s, Port.bollard(false), 4, 0, 0.9); put(s, Port.ropeCoil(false), 0.5, 0, 2.2); put(s, Port.ropeCoil(true), -4.5, 0, 2.6);
    s.children.filter(o => o.isMesh && o.geometry.type === 'PlaneGeometry').forEach(o => o.position.y = -3.4);
    cell(4, '안벽 · 계선주', '낡은 콘크리트 벽 · 노란 안벽 끝선 · 고무 방충재 · 녹슨 계선주와 밧줄', s, [7.5, 3.2, 8.5], [0, -0.4, 0.5], 38); }
  // 6. 지게차
  { const s = studio(5); put(s, Port.forklift(true), 0, 0, 0, 0.7);
    cell(5, '지게차', '노란 페인트 강판(모서리 녹) · 검은 고무 바퀴 · 비바람 맞은 나무 팔레트 짐', s, [4.6, 2.6, 4.4], [0, 1.1, 0.2], 36); }
  // 7. 드럼통·IBC
  { const s = studio(5); put(s, Port.drumPallet('blue'), -1.3, 0, 0, 0.2); put(s, Port.drumPallet('rust'), 0.1, 0, 0.6, -0.1); put(s, Port.drumPallet('black'), 1.5, 0, -0.2, 0.3);
    put(s, Port.ibc(), -0.6, 0, -1.4, 0.1); put(s, Port.ibc(), 0.8, 0, -1.6, -0.1);
    cell(6, '드럼통 팔레트 · IBC 탱크', '파랑·검정 페인트 드럼(녹), 녹슨 드럼, 철망 속 흰 탱크', s, [3.6, 2.6, 4.2], [0.1, 0.6, -0.3], 36); }
  // 8. 팔레트·케이블 릴
  { const s = studio(5); put(s, Port.palletStack(7), -1.5, 0, 0); put(s, Port.cargoPallet(1.1, 0xc9b48c), 0, 0, 0.3, 0.1); put(s, Port.cargoPallet(0.8, 0x6f8fa0), 0, 0, -1.2);
    put(s, Port.cableReel(0.75), 1.7, 0, 0.1, 0.5);
    cell(7, '팔레트 · 화물 · 케이블 릴', '비바람 맞은 판자(사진) · 비닐로 싼 화물 · 나무 케이블 드럼', s, [3.8, 2.3, 4.2], [0.1, 0.6, -0.2], 36); }
  // 9. 그물·부표·구명환
  { const s = studio(5); put(s, Port.netPile(), -0.6, 0, 0, 0.3); put(s, Port.buoy(), 1.4, 0, 0.4); put(s, Port.buoy(), 1.9, 0, -0.6); put(s, Port.lifebuoy(), -0.2, 0, -1.6);
    cell(8, '그물 · 부표 · 구명환', '어구 더미와 주황 부표, 안벽 구명환 거치대', s, [3.2, 2.2, 4], [0.3, 0.55, -0.3], 36); }
  // 10. 컨테이너 사무실
  { const s = studio(6); put(s, Port.portacabin(), 0, 0, 0, 0.35);
    cell(9, '컨테이너 사무실', '낡은 골함석(사진) · 불 켜진 창 · 실외기 · 철제 계단참', s, [5.5, 2.8, 7], [0, 1.3, 0], 38); }
  // 11. 창고 벽 + 셔터
  { const s = studio(8); const wall = new THREE.Mesh(uv(new THREE.BoxGeometry(12, 9, 0.4)), PM.sheetWall(0xaab4ba)); wall.position.set(0, 4.5, 0); s.add(shadowAll(wall));
    const sh = new THREE.Mesh(uv(new THREE.BoxGeometry(5.2, 5.6, 0.12)), PM.shutter(0x8c979c)); sh.position.set(-1.5, 2.8, 0.26); s.add(shadowAll(sh));
    for (const dx of [-2.75, 2.75]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.9, 0.3), PM.paintedSteel(0xd8a51e, 0.3, 2)); p.position.set(-1.5 + dx, 2.95, 0.35); s.add(shadowAll(p)); }
    cell(10, '물류창고 벽 · 셔터', '낡은 골함석 외벽 · 페인트 셔터 · 노란 문틀 · 아래쪽 녹·때', s, [6, 4.5, 13], [0, 3.6, 0], 40); }
  // 12. 조명탑 + 가로등
  { const s = studio(12); put(s, Port.lightMast(), 0, 0, 0); put(s, P.streetLight(), 4, 0, 1);
    cell(11, '조명탑 · 가로등', '18m 조명탑(투광등 4개, 사다리) · 녹 낀 페인트 기둥', s, [14, 9, 22], [1.5, 8.5, 0], 42); }

  // 텍스처가 다 올 때까지 기다림
  await new Promise((res) => { const m = THREE.DefaultLoadingManager; let done = false; m.onLoad = () => { if (!done) { done = true; res(); } }; setTimeout(() => { if (!done) { done = true; res(); } }, 15000); });
  await new Promise(r => setTimeout(r, 300));
  render(); render();
  $('#status').textContent = '';
  window.__sheetReady = true;
}
build().catch(e => { console.error(e); $('#status').textContent = '오류: ' + e.message; });
addEventListener('resize', () => render());
