// 장비 입혀 보기 / 굽기 도구: 장비 3D 시트의 7가지(복면·선글라스·셔츠·조끼·장갑·바지·군화)를 병사 피부 모델에 입힘
//   결과는 tools/bake_gear.js 가 이 페이지(?bake)를 열어 assets/gear/worn/<체형>.bin 으로 구워 둠 → 인체 뷰어·게임은 구운 것만 불러 씀
//   1) 맞춤 자세: 기본 T포즈에서 팔을 셔츠 소매 각도(40°)만큼 내리고, 손가락은 장갑 모양대로 굽힘
//   2) 장비마다 크기·위치를 몸 기준점(머리 꼭대기·눈·어깨·발 등)에 맞춤
//   3) 몸(과 먼저 입힌 장비)을 뚫고 나온 곳은 겉으로 밀어냄 (몸 바깥 + 틈)
//   4) 가장 가까운 피부 정점들의 뼈 가중치를 옮겨 받아 뼈대에 붙임 → 서기·걷기·달리기 동작을 따라 움직임
// 텍스처는 시트와 같음: 사진을 그대로 투영 (입히면서 모양이 바뀌어도 원래 장비 좌표로 투영)
import * as THREE from 'three';
import { createAssetKit } from './assets/index.js';
import { PBRLibrary } from './assets/pbr.js';
import { loadSoldierTemplate, dressSoldier, LOOKS } from './enemies/soldierModel.js';
import { AnatomyRig } from './enemies/anatomy.js';
import { buildBodyLayers } from './enemies/bodyLayers.js';
import { LQ } from './enemies/headLayers.js';
import { gearMaterial, loadGearSrc, loadTex, innerLeg, INNER, normalsOf, flipIdx, openCaps } from './gear-worn.js';

const touch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
const QS = new URLSearchParams(location.search), qp = +QS.get('q'), BUILD = QS.get('build') || 'athletic', BAKE = QS.has('bake');
LQ.q = qp > 0 ? qp : touch ? 1.3 : 1;
const $ = (s) => document.querySelector(s);
const status = (t) => { $('#status').textContent = t; };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ───── 장면 (인체 뷰어와 같은 조명) ─────
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(touch ? 1.5 : 2, devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x15181b);
{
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
const cam = { yaw: Math.PI + 0.45, pitch: 0.08, dist: 4.4, ty: 0.95 };
const VIEWS = { full: { dist: 4.4, ty: 0.95, pitch: 0.08 }, torso: { dist: 2.1, ty: 1.3, pitch: 0.05 }, head: { dist: 0.85, ty: 1.66, pitch: 0.05 }, hand: { dist: 0.9, ty: 1.12, pitch: 0.1, yaw: Math.PI + 0.9 }, legs: { dist: 2.3, ty: 0.5, pitch: 0.12 } };
function placeCam() {
  cam.pitch = Math.max(-1.2, Math.min(1.35, cam.pitch)); cam.dist = Math.max(0.35, Math.min(9, cam.dist));
  const c = Math.cos(cam.pitch);
  camera.position.set(Math.sin(cam.yaw) * c * cam.dist, cam.ty + Math.sin(cam.pitch) * cam.dist, Math.cos(cam.yaw) * c * cam.dist);
  camera.lookAt(0, cam.ty, 0);
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
{ // 끌기 = 돌리기, 두 손가락/오른쪽 끌기 = 위아래, 휠/집기 = 확대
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
}

// ───── 점 격자 (가까운 점 찾기) ─────
class PGrid {
  constructor(cap, cell = 0.016) { this.c = cell; this.m = new Map(); this.P = new Float32Array(cap * 3); this.N = new Float32Array(cap * 3); this.n = 0; }
  key(ix, iy, iz) { return ((ix + 1000) * 2000 + (iy + 1000)) * 2000 + (iz + 1000); }
  add(P, N, mask) {
    const c = this.c;
    for (let i = 0; i < P.length / 3; i++) {
      if (mask && !mask[i]) continue;
      const j = this.n++; for (let k = 0; k < 3; k++) { this.P[j * 3 + k] = P[i * 3 + k]; this.N[j * 3 + k] = N[i * 3 + k]; }
      const kk = this.key(Math.floor(P[i * 3] / c), Math.floor(P[i * 3 + 1] / c), Math.floor(P[i * 3 + 2] / c));
      let a = this.m.get(kk); if (!a) this.m.set(kk, a = []); a.push(j);
    }
  }
  nearest(x, y, z, maxR) {
    const c = this.c, ix = Math.floor(x / c), iy = Math.floor(y / c), iz = Math.floor(z / c), R = Math.ceil(maxR / c);
    let best = -1, bd = maxR * maxR;
    for (let r = 0; r <= R; r++) {
      if (best >= 0 && (r - 1) * c > Math.sqrt(bd)) break;
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        const edge = Math.abs(dx) === r || Math.abs(dy) === r;
        for (let dz = -r; dz <= r; dz += edge ? 1 : 2 * r || 1) {
          const a = this.m.get(this.key(ix + dx, iy + dy, iz + dz)); if (!a) continue;
          for (const j of a) { const ex = this.P[j * 3] - x, ey = this.P[j * 3 + 1] - y, ez = this.P[j * 3 + 2] - z, d = ex * ex + ey * ey + ez * ez; if (d < bd) { bd = d; best = j; } }
        }
      }
    }
    return best;
  }
  any(x, y, z, r) {   // r 안에 점이 하나라도 있나
    const c = this.c, R = Math.ceil(r / c), ix = Math.floor(x / c), iy = Math.floor(y / c), iz = Math.floor(z / c), r2 = r * r;
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
      const a = this.m.get(this.key(ix + dx, iy + dy, iz + dz)); if (!a) continue;
      for (const j of a) { const ex = this.P[j * 3] - x, ey = this.P[j * 3 + 1] - y, ez = this.P[j * 3 + 2] - z; if (ex * ex + ey * ey + ez * ez < r2) return true; }
    }
    return false;
  }
  within(x, y, z, r, f) {
    const c = this.c, R = Math.ceil(r / c), ix = Math.floor(x / c), iy = Math.floor(y / c), iz = Math.floor(z / c), r2 = r * r;
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
      const a = this.m.get(this.key(ix + dx, iy + dy, iz + dz)); if (!a) continue;
      for (const j of a) { const ex = this.P[j * 3] - x, ey = this.P[j * 3 + 1] - y, ez = this.P[j * 3 + 2] - z, d = ex * ex + ey * ey + ez * ez; if (d < r2) f(j, Math.sqrt(d)); }
    }
  }
}
function neighbours(nv, idx) {   // 정점 이웃 (CSR)
  const deg = new Uint32Array(nv + 1);
  for (let f = 0; f < idx.length; f += 3) for (let k = 0; k < 3; k++) deg[idx[f + k] + 1] += 2;
  for (let i = 0; i < nv; i++) deg[i + 1] += deg[i];
  const nb = new Uint32Array(deg[nv]), fill = deg.slice(0, nv);
  for (let f = 0; f < idx.length; f += 3) for (let k = 0; k < 3; k++) { const a = idx[f + k]; nb[fill[a]++] = idx[f + (k + 1) % 3]; nb[fill[a]++] = idx[f + (k + 2) % 3]; }
  return { deg, nb };
}

// ───── 맞춤 값 ─────
// 장비 좌표: +Z 앞, +Y 위, 바닥 y=0 (장갑은 손 좌표) · 병사는 -Z 를 봄 → Y 축으로 180° 돌려 놓음 (장비 +X = 입는 사람 왼쪽 = 세계 -X)
const ARM_DOWN = THREE.MathUtils.degToRad(40);   // 셔츠 소매 중심선 기울기 (어깨 → 소매 끝, 수평 아래 40°)
const TOE_OUT = THREE.MathUtils.degToRad(8);     // 병사 발: 뒤꿈치 → 발끝이 바깥으로 8°
const FIT = [   // 입히는 순서 = 겹치는 순서 (먼저 입은 것 위로 다음 것을 밀어냄)
  { key: 'boot', side: 'L', s: [1, 1, 1], t: [-0.108, 0, -0.045], yaw: Math.PI + TOE_OUT, gap: 0.004, relax: 3 },
  { key: 'boot', side: 'R', mirror: 0 },
  // 선글라스: 모양 그대로, 테는 얼굴에 닿게(렌즈는 눈에서 떨어짐), 다리는 머리 옆을 따라 붙여 복면 속으로 (먼저 써야 복면이 다리를 덮음)
  { key: 'glass', s: [0.93, 0.93, 0.93], t: [0, 1.677, -0.027], glasses: { touch: 0.0025, arm: 0.0015 } },
  // 복면 눈구멍 안쪽 벽(사진의 검은 입구 속)은 스스로 밀지 않고 둘레를 따라만 감: 밀면 관자놀이 쪽 겉으로 검은 조각이 삐져나옴
  { key: 'bala', s: [0.857, 0.88, 0.93], t: [0, 1.493, 0.031], hem: [0.06, 0.3], gap: 0.0025, relax: 4, noPush: (x, y) => x > -0.084 && x < 0.076 && y > 0.203 && y < 0.269 },
  // 셔츠는 바지 속으로 넣어 입음: 밖으로 빼 입으면 바지 엉덩이(주머니) 위로 밀린 밑단이 치마처럼 한 겹 더 보임
  { key: 'shirt', s: [1.0, 0.96, 1.0], t: [0, 0.917, 0.02], gap: 0.005, open: [0.02, -1], smooth: 12, relax: 6, presmooth: 8, colSmooth: 40 },
  { key: 'pants', s: [1, 1, 1], t: [0, 0, -0.005], gap: 0.006, yMap: { crotch: 0.69, bottom: 0.035, top: 1.12 }, open: [0.02, 1.02], smooth: 12, relax: 6 },   // 사진 바지 가랑이(0.69m)를 몸 가랑이 높이로 · 허리·밑단 뚜껑 뜯음
  { key: 'vest', s: [1.05, 1, 1.05], t: [0, 1.07, 0.02], chest: [0.2, 0.42, 0.018], gap: 0.007, smooth: 16, relax: 8, presmooth: 30, smoothAbove: 0.33 },   // 어깨끈(판 위쪽)만 미리 펴 줌: 어깨에 밀려 구겨지던 곳
  { key: 'glove', side: 'L', hand: true, gap: 0.0025 },
  { key: 'glove', side: 'R', mirror: 7 },
];
const NAMES = { bala: '복면', glass: '선글라스', shirt: '셔츠', vest: '조끼', glove: '장갑', pants: '바지', boot: '군화' };
const FN = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];

// ───── 병사 ─────
const pbr = new PBRLibrary(renderer, { quality: 'high' });
const kit = createAssetKit(renderer, { textureSize: 512, pbr });
let S = null;   // { root, mixer, actions, rig, layers, skin, bind, bones }
const state = { pose: 'fit', on: { bala: true, glass: true, shirt: true, vest: true, glove: true, pants: true, boot: true }, skin: true };
const gearMeshes = [];

function resetBind() { for (const [o, p, q, s] of S.bind) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); } }
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = V3(), _w = V3();
function rotWorld(bone, qd) {   // 뼈를 세계 회전 qd 만큼 돌림
  bone.getWorldQuaternion(_q); _q.premultiply(qd);
  bone.parent.getWorldQuaternion(_q2); bone.quaternion.copy(_q2.invert().multiply(_q));
  bone.updateMatrixWorld(true);
}
// 장갑 손가락 관절 (손 좌표) → 기본 자세 세계 좌표
function handToBind(hd, q, mirror) {
  const p = V3(...hd.h).addScaledVector(V3(...hd.T0), q[0]).addScaledVector(V3(...hd.F), q[1]).addScaledVector(V3(...hd.Dd), q[2]);
  if (mirror) p.x = -p.x; return p;
}
let gloveMeta = null;
function setFitPose() {
  resetBind(); S.root.updateMatrixWorld(true);
  const B = (n) => S.bones['mixamorig' + n];
  S.handBind = { L: B('LeftHand').matrixWorld.clone(), R: B('RightHand').matrixWorld.clone() };
  rotWorld(B('LeftArm'), _q.setFromAxisAngle(V3(0, 0, 1), ARM_DOWN).clone());
  rotWorld(B('RightArm'), _q.setFromAxisAngle(V3(0, 0, 1), -ARM_DOWN).clone());
  S.root.updateMatrixWorld(true);
  // 손가락: 장갑의 굽힌 관절 방향으로 마디마다 돌림
  if (gloveMeta && gloveMeta.hand) for (const [sd, side, mir] of [['Left', 'L', false], ['Right', 'R', true]]) {
    const Hm = B(sd + 'Hand').matrixWorld.clone().multiply(S.handBind[side].clone().invert());
    gloveMeta.hand.joints.forEach((J, i) => {
      const Jw = J.map(q => handToBind(gloveMeta.hand, q, mir).applyMatrix4(Hm));
      for (let k = 0; k < 3; k++) {
        const b = B(`${sd}Hand${FN[i]}${k + 1}`), c = B(`${sd}Hand${FN[i]}${k + 2}`); if (!b || !c) continue;
        b.getWorldPosition(_v); c.getWorldPosition(_w);
        const cur = _w.sub(_v).normalize(), tgt = Jw[k + 1].clone().sub(Jw[k]).normalize();
        rotWorld(b, new THREE.Quaternion().setFromUnitVectors(cur, tgt));
      }
    });
  }
  S.root.updateMatrixWorld(true); S.rig.update();
}
function applyPose() {
  for (const a of Object.values(S.actions)) a.stop();
  if (state.pose === 'fit') setFitPose();
  else if (state.pose === 'tpose') resetBind();
  else { S.actions[state.pose].reset().play(); S.mixer.update(state.pose === 'idle' ? 0.6 : 0.3); }
  for (const b of document.querySelectorAll('[data-pose]')) b.classList.toggle('on', b.dataset.pose === state.pose);
}

// 피부 정점 (지금 자세의 세계 좌표)
function boneMats(sk) { return sk.skeleton.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.skeleton.boneInverses[i])); }
function skinnedWorld(sk) {
  const g = sk.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count;
  const M = boneMats(sk), out = new Float32Array(n * 3), e = new Float32Array(16), v = V3();
  const pre = sk.bindMatrix, post = new THREE.Matrix4().multiplyMatrices(sk.matrixWorld, sk.bindMatrixInverse);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(pre);
    e.fill(0);
    for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (!w) continue; const m = M[SI.getComponent(i, k)].elements; for (let t = 0; t < 16; t++) e[t] += w * m[t]; }
    const x = v.x, y = v.y, z = v.z;
    v.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]).applyMatrix4(post);
    out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  return out;
}

// 몸 밖으로 밀기 (+ 둘레 부드럽게, 구김 펴기)
function pushOut(W, idx, nv, f, P0) {
  let pushed = 0;
  const nb = neighbours(nv, idx), D = new Float32Array(nv * 3), need = new Float32Array(nv), fixed = new Uint8Array(nv), W0 = W.slice();
  const pass = (smooth) => {
    D.fill(0); need.fill(0); fixed.fill(0);
    const GN = normalsOf(W.slice(), idx);
    let n = 0;
    for (let i = 0; i < nv; i++) {
      const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2], j = S.col.nearest(x, y, z, 0.09); if (j < 0) continue;
      const nx = S.col.N[j * 3], ny = S.col.N[j * 3 + 1], nz = S.col.N[j * 3 + 2];
      const d = (x - S.col.P[j * 3]) * nx + (y - S.col.P[j * 3 + 1]) * ny + (z - S.col.P[j * 3 + 2]) * nz;
      // 안쪽을 보는 면(눈구멍 옆벽·밑단 뚜껑·속 빈 곳 벽)은 밀지 않음: 밀면 겉으로 삐져나와 들쭉날쭉해짐. 확실히 안쪽인 면은 둘레를 따라가지도 않음
      const dot = GN[i * 3] * nx + GN[i * 3 + 1] * ny + GN[i * 3 + 2] * nz;
      if (dot < -0.3) { fixed[i] = 1; continue; }
      if (dot < 0.15 || (f.noPush && f.noPush(P0[i * 3], P0[i * 3 + 1]))) continue;
      if (d < f.gap) { const m = f.gap - d; D[i * 3] = nx * m; D[i * 3 + 1] = ny * m; D[i * 3 + 2] = nz * m; need[i] = m; n++; }
    }
    for (let s = 0; s < smooth; s++) {   // 밀린 곳 둘레도 부드럽게 따라가게 (밀어낸 양보다 줄지는 않게)
      const E = D.slice();
      for (let i = 0; i < nv; i++) {
        if (fixed[i]) continue;
        let ax = E[i * 3], ay = E[i * 3 + 1], az = E[i * 3 + 2], c = 1;
        for (let k = nb.deg[i]; k < nb.deg[i + 1]; k++) { const j = nb.nb[k]; if (fixed[j]) continue; ax += E[j * 3]; ay += E[j * 3 + 1]; az += E[j * 3 + 2]; c++; }
        ax /= c; ay /= c; az /= c;
        if (ax * ax + ay * ay + az * az > need[i] * need[i]) { D[i * 3] = ax; D[i * 3 + 1] = ay; D[i * 3 + 2] = az; }
      }
    }
    for (let i = 0; i < nv * 3; i++) W[i] += D[i];
    return n;
  };
  { // 처음 놓인 자리의 몸까지 거리 (바깥 보는 면만): 음수 = 몸속 — 크기 맞춤 확인용
    const GN = normalsOf(W.slice(), idx), ds = [];
    for (let i = 0; i < nv; i++) { const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2], j = S.col.nearest(x, y, z, 0.12); if (j < 0) continue;
      const nx = S.col.N[j * 3], ny = S.col.N[j * 3 + 1], nz = S.col.N[j * 3 + 2]; if (GN[i * 3] * nx + GN[i * 3 + 1] * ny + GN[i * 3 + 2] * nz < 0.5) continue;
      ds.push((x - S.col.P[j * 3]) * nx + (y - S.col.P[j * 3 + 1]) * ny + (z - S.col.P[j * 3 + 2]) * nz); }
    ds.sort((a, b) => a - b); const q = (t) => (ds[Math.floor(ds.length * t)] * 1000).toFixed(0);
    console.log(`  처음 거리 ${f.key}: 10% ${q(0.1)} · 25% ${q(0.25)} · 50% ${q(0.5)} · 75% ${q(0.75)} mm, 몸속 ${(ds.filter(d => d < 0).length / ds.length * 100).toFixed(0)}%`); }
  for (let it = 0; it < 4; it++) { const n = pass(f.smooth || 8); if (it === 0) pushed = n; }
  // 구김 펴기: 밀려 움직인 곳(과 둘레 두 겹)만 타우빈 평활 (부피는 안 줄고 잔주름만 펴짐) → 다시 한 번 밀어 틈 확보
  // 구김 펴기: 모양이 아니라 '밀린 양'(변위)을 부드럽게 → 사진의 원래 주름·주머니는 그대로, 밀어낼 때 생긴 계단 모양 주름만 사라짐
  //   (부드럽게 하면 덜 밀린 곳이 다시 몸에 들어가므로 → 다시 조금 밀기를 몇 번 되풀이)
  if (f.relax) {
    const D2 = new Float32Array(nv * 3);
    for (let round = 0; round < 4; round++) {
      for (let i = 0; i < nv * 3; i++) D2[i] = W[i] - W0[i];
      for (let it = 0; it < f.relax * 4; it++) {
        const E = D2.slice();
        for (let i = 0; i < nv; i++) {
          const d0 = nb.deg[i], d1 = nb.deg[i + 1]; if (d1 === d0) continue;
          let ax = 0, ay = 0, az = 0; for (let k = d0; k < d1; k++) { const j = nb.nb[k]; ax += E[j * 3]; ay += E[j * 3 + 1]; az += E[j * 3 + 2]; }
          const c = d1 - d0; D2[i * 3] = 0.5 * E[i * 3] + 0.5 * ax / c; D2[i * 3 + 1] = 0.5 * E[i * 3 + 1] + 0.5 * ay / c; D2[i * 3 + 2] = 0.5 * E[i * 3 + 2] + 0.5 * az / c;
        }
      }
      for (let i = 0; i < nv * 3; i++) W[i] = W0[i] + D2[i];
      pass(round < 3 ? 3 : 1);
    }
  }
  { const ds = []; for (let i = 0; i < nv; i++) ds.push(Math.hypot(W[i * 3] - W0[i * 3], W[i * 3 + 1] - W0[i * 3 + 1], W[i * 3 + 2] - W0[i * 3 + 2])); ds.sort((a, b) => a - b);
    const big = []; for (let i = 0; i < nv; i++) if (Math.hypot(W[i * 3] - W0[i * 3], W[i * 3 + 1] - W0[i * 3 + 1], W[i * 3 + 2] - W0[i * 3 + 2]) > 0.025) big.push([Math.abs(W0[i * 3]).toFixed(2), W0[i * 3 + 1].toFixed(2), W0[i * 3 + 2].toFixed(2)].join(','));
    const hist = {}; for (const b of big) { const k = b.split(',').map(v => (Math.round(+v * 20) / 20).toFixed(2)).join(','); hist[k] = (hist[k] || 0) + 1; }
    if (big.length) console.log('    2.5cm 넘게 밀린 곳 (|x|,y,z 5cm 칸):', Object.entries(hist).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + '×' + v).join('  '));
    console.log(`  밀린 거리 ${f.key}: 중간 ${(ds[nv >> 1] * 1000).toFixed(1)} · 90% ${(ds[Math.floor(nv * 0.9)] * 1000).toFixed(1)} · 99% ${(ds[Math.floor(nv * 0.99)] * 1000).toFixed(1)} · 최대 ${(ds[nv - 1] * 1000).toFixed(1)} mm`); }
  return pushed;
}

// 선글라스: 앞테는 모양 그대로 — 얼굴(눈썹뼈·광대·코)에 닿게 놓고 (눈은 움푹해 렌즈와 떨어짐),
//   다리는 4mm 마디마다 옆으로 옮겨 머리 옆면(피부)에 붙임 → 뒤에 쓰는 복면이 그 위를 덮어 다리가 안 보임
function fitGlasses(g, f, W) {
  const nv = g.meta.nv, P0 = g.pos, ZH = 0.035, FR = (i) => P0[i * 3 + 2] > ZH, o = f.glasses;
  const skinD = (x, y, z) => { const j = S.sk.nearest(x, y, z, 0.06); if (j < 0) return 1; return (x - S.sk.P[j * 3]) * S.sk.N[j * 3] + (y - S.sk.P[j * 3 + 1]) * S.sk.N[j * 3 + 1] + (z - S.sk.P[j * 3 + 2]) * S.sk.N[j * 3 + 2]; };
  // 1) 앞테: 얼굴 쪽으로 가장 가까운 곳(아래 3%)이 피부에서 touch 만큼 떨어지게 앞뒤(z)로
  for (let pass = 0; pass < 3; pass++) {
    const ds = []; for (let i = 0; i < nv; i++) if (FR(i)) ds.push(skinD(W[i * 3], W[i * 3 + 1], W[i * 3 + 2]));
    ds.sort((a, b) => a - b); const dz = o.touch - ds[Math.floor(ds.length * 0.03)];
    for (let i = 0; i < nv; i++) W[i * 3 + 2] -= dz;   // -z = 얼굴 앞쪽
  }
  // 렌즈 ~ 눈 거리 (기록용): 렌즈 가운데 부근 정점에서 피부까지
  const lens = []; for (let i = 0; i < nv; i++) { const ax = Math.abs(P0[i * 3]); if (FR(i) && ax > 0.025 && ax < 0.05 && P0[i * 3 + 1] > 0.015 && P0[i * 3 + 1] < 0.035) lens.push(skinD(W[i * 3], W[i * 3 + 1], W[i * 3 + 2])); }
  lens.sort((a, b) => a - b);
  // 2) 다리: 마디마다 머리 옆면 + arm 틈에 안쪽 면이 오게 (안·밖 모두), 경첩 쪽은 서서히
  const BIN = 0.004, nb = Math.ceil((ZH + 0.08) / BIN), head = [];
  for (let j = 0; j < S.sk.n; j++) { const y = S.sk.P[j * 3 + 1]; if (y > 1.55 && y < 1.85) head.push(j); }
  const prof = {};
  for (const side of [1, -1]) {
    const inner = new Float32Array(nb).fill(1e9), y0 = new Float32Array(nb).fill(1e9), y1 = new Float32Array(nb).fill(-1e9), zc = new Float32Array(nb), zn = new Float32Array(nb);
    for (let i = 0; i < nv; i++) { if (FR(i) || Math.sign(W[i * 3]) !== side) continue; const b = Math.min(nb - 1, Math.floor((ZH - P0[i * 3 + 2]) / BIN));
      inner[b] = Math.min(inner[b], Math.abs(W[i * 3])); y0[b] = Math.min(y0[b], W[i * 3 + 1]); y1[b] = Math.max(y1[b], W[i * 3 + 1]); zc[b] += W[i * 3 + 2]; zn[b]++; }
    const req = new Float32Array(nb);
    let last = 0;
    for (let b = 0; b < nb; b++) {
      if (!zn[b]) { req[b] = last; continue; }
      const z = zc[b] / zn[b]; let hx = -1;
      for (const j of head) { const x = S.sk.P[j * 3]; if (Math.sign(x) !== side || Math.abs(S.sk.P[j * 3 + 2] - z) > 0.004 || S.sk.P[j * 3 + 1] < y0[b] - 0.003 || S.sk.P[j * 3 + 1] > y1[b] + 0.003) continue; hx = Math.max(hx, Math.abs(x)); }
      req[b] = last = hx > 0 ? hx + o.arm - inner[b] : last;
    }
    const sm = new Float32Array(nb);   // 5마디 평균 + 경첩에서 4마디에 걸쳐 0 → 1
    for (let b = 0; b < nb; b++) { let a = 0, c = 0; for (let k = -2; k <= 2; k++) { const q = b + k; if (q >= 0 && q < nb) { a += req[q]; c++; } } sm[b] = a / c * Math.min(1, (b + 0.5) / 4); }
    prof[side] = sm;
  }
  for (let i = 0; i < nv; i++) {
    if (FR(i)) continue; const sm = prof[Math.sign(W[i * 3]) || 1];
    const t = (ZH - P0[i * 3 + 2]) / BIN - 0.5, b = Math.max(0, Math.min(nb - 2, Math.floor(t))), a = Math.min(1, Math.max(0, t - b));
    W[i * 3] += Math.sign(W[i * 3]) * (t < 0 ? sm[0] * Math.max(0, t + 0.5) / 0.5 : sm[b] * (1 - a) + sm[b + 1] * a);
  }
  console.log(`glass: 렌즈~눈 ${(lens[Math.floor(lens.length * 0.5)] * 1000).toFixed(1)}mm (가장 가까운 곳 ${(lens[0] * 1000).toFixed(1)}mm), 다리 옆 이동 ${[1, -1].map(s => (Math.min(...prof[s]) * 1000).toFixed(1) + '~' + (Math.max(...prof[s]) * 1000).toFixed(1)).join(' / ')}mm`);
  return Array.from({ length: nv }, (_, i) => FR(i) ? 0 : 1);   // 충돌 점에는 다리만 (복면이 다리만 덮고, 앞테는 덮지 않게)
}

// 체형 맞춤: 장비는 '보통' 체형 기준 → 이 체형의 몸통 너비·두께(허리~가슴~목), 팔·다리 굵기, 어깨 위치만큼 먼저 늘이고 줄임
//   (몸에 밀어내기만 하면 굵은 체형에선 옷이 크게 밀려 접히고 구멍이 나고, 마른 체형에선 옷이 떠서 펄럭임)
const smoothK = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerpK = (a, b, t) => a + (b - a) * t;
function closestOnChain(p, ch) {   // 뼈 마디 꺾은선 위 가장 가까운 점: { c, u } (u: 0 = 첫 관절, 1 = 다음 관절 …)
  let best = null;
  for (let i = 0; i < ch.length - 1; i++) {
    const a = ch[i], d = ch[i + 1].clone().sub(a), L2 = d.lengthSq();
    const t = Math.max(i === 0 ? -0.6 : 0, Math.min(i === ch.length - 2 ? 1.4 : 1, p.clone().sub(a).dot(d) / L2));
    const c = a.clone().addScaledVector(d, t), dist = c.distanceTo(p);
    if (!best || dist < best.dist) best = { c, u: i + t, dist };
  }
  return best;
}
function warpBuild(W) {
  const K = S.K, c = S.ctx; if (!K || (K.w === 1 && K.d === 1 && K.waist === 1 && K.arm === 1 && K.leg === 1 && !K.sh && K.neck === 1)) return;
  const ka = K.arm, kf = lerpK(1, K.arm, 0.7), kl = K.leg, kc = lerpK(1, K.leg, 0.6);
  const wp = (n) => S.bones['mixamorig' + n].getWorldPosition(V3());
  const arms = {}, legs = {};
  for (const [sd, sg] of [['Left', -1], ['Right', 1]]) {
    const ch = ['Arm', 'ForeArm', 'Hand'].map(n => wp(sd + n)), sh = V3(sg * K.sh, 0, 0);
    arms[sg] = { ch, ref: ch.map(q => q.clone().sub(sh)) };   // ref = '보통' 체형의 팔 자리 (어깨만 옮겨짐)
    legs[sg] = ['UpLeg', 'Leg', 'Foot'].map(n => wp(sd + n));
  }
  const crotch = S.crotch, p = V3();
  for (let i = 0; i < W.length / 3; i++) {
    p.set(W[i * 3], W[i * 3 + 1], W[i * 3 + 2]);
    const sg = Math.sign(p.x) || 1, y = p.y;
    // 몸통 (머리 위쪽은 그대로)
    const hk = smoothK(1.58, 1.66, y), fw = lerpK(c.kw(y), 1, hk), fd = lerpK(c.kd(y), 1, hk), z0 = c.zc(y);
    const T = V3(p.x * fw, y, z0 + (p.z - z0) * fd);
    // 팔
    const A = arms[sg], ca = closestOnChain(p, A.ref);
    let wa = smoothK(-0.12, 0.18, ca.u) * smoothK(0.16, 0.11, ca.dist), Ap = p;
    if (wa > 0) { const k = ca.u < 1 ? lerpK(ka, kf, smoothK(0.7, 1.3, ca.u)) : kf, cb = closestOnChain(ca.c, A.ch).c;
      Ap = cb.add(p.clone().sub(ca.c).multiplyScalar(k)); }
    // 다리 (가랑이 아래)
    const cl = closestOnChain(p, legs[sg]);
    let wl = smoothK(crotch + 0.1, crotch - 0.04, y) * (1 - wa), Lp = p;
    if (wl > 0) { const k = cl.u < 1 ? lerpK(kl, kc, smoothK(0.6, 1.2, cl.u)) : lerpK(kc, 1, smoothK(1.75, 1.95, cl.u));
      Lp = cl.c.clone().add(p.clone().sub(cl.c).multiplyScalar(k)); }
    const wt = Math.max(0, 1 - wa - wl);
    W[i * 3] = T.x * wt + Ap.x * wa + Lp.x * wl; W[i * 3 + 1] = T.y * wt + Ap.y * wa + Lp.y * wl; W[i * 3 + 2] = T.z * wt + Ap.z * wa + Lp.z * wl;
  }
}

// 전체 타우빈 평활 (부피 유지): 윤곽으로 깎은 모양에 남는 얇은 지느러미(소매 위·어깨의 찢긴 듯한 조각)를 눌러 줌. 사진 투영은 원래 좌표라 무늬는 그대로
function taubin(W, idx, nv, n, mask = null) {
  const nb = neighbours(nv, idx);
  for (let it = 0; it < n * 2; it++) {
    const lam = it % 2 ? -0.53 : 0.5, E = W.slice();
    for (let i = 0; i < nv; i++) {
      const d0 = nb.deg[i], d1 = nb.deg[i + 1]; if (d1 === d0 || (mask && !mask[i])) continue;
      let ax = 0, ay = 0, az = 0; for (let k = d0; k < d1; k++) { const j = nb.nb[k]; ax += E[j * 3]; ay += E[j * 3 + 1]; az += E[j * 3 + 2]; }
      const c = d1 - d0; W[i * 3] += lam * (ax / c - E[i * 3]); W[i * 3 + 1] += lam * (ay / c - E[i * 3 + 1]); W[i * 3 + 2] += lam * (az / c - E[i * 3 + 2]);
    }
  }
}
// 장비 하나 입히기
function placeItem(g, f, done) {
  const nv = g.meta.nv, P0 = g.pos, W = new Float32Array(nv * 3);
  if (f.mirror !== undefined) {   // 오른쪽 = 왼쪽을 좌우로 뒤집음 (맞춤 자세는 좌우 대칭)
    const src = done[f.mirror].W; for (let i = 0; i < nv; i++) { W[i * 3] = -src[i * 3]; W[i * 3 + 1] = src[i * 3 + 1]; W[i * 3 + 2] = src[i * 3 + 2]; }
  } else if (f.hand) {   // 장갑: 장비 좌표 + origin = 손 좌표 → 기본 자세 세계 → 맞춤 자세의 손 뼈 따라
    const hd = g.meta.hand, o = g.meta.origin, Hm = S.bones.mixamorigLeftHand.matrixWorld.clone().multiply(S.handBind.L.clone().invert());
    for (let i = 0; i < nv; i++) { const p = handToBind(hd, [P0[i * 3] + o[0], P0[i * 3 + 1] + o[1], P0[i * 3 + 2] + o[2]], false).applyMatrix4(Hm); W[i * 3] = p.x; W[i * 3 + 1] = p.y; W[i * 3 + 2] = p.z; }
  } else {
    const c = Math.cos(f.yaw ?? Math.PI), s = Math.sin(f.yaw ?? Math.PI);
    for (let i = 0; i < nv; i++) {
      const x = P0[i * 3] * f.s[0]; let z = P0[i * 3 + 2] * f.s[2];
      let y = P0[i * 3 + 1] * f.s[1];
      if (f.chest) { const t2 = Math.min(1, Math.max(0, (y / f.s[1] - f.chest[0]) / (f.chest[1] - f.chest[0]))); z += Math.sign(z) * f.chest[2] * t2 * t2 * (3 - 2 * t2); }   // 조끼 위쪽 앞·뒤판을 가슴·등 두께만큼 벌림
      if (f.hem && y < f.hem[0]) y = f.hem[0] - (f.hem[0] - y) * f.hem[1];   // 복면 목 밑단을 위로 접어 짧게: 승모근에 걸려 크게 밀리며 치마처럼 벌어지던 것
      if (f.yMap) { const m = f.yMap, c1 = S.crotch - 0.01; y = y < m.crotch ? m.bottom + y / m.crotch * (c1 - m.bottom) : c1 + (y - m.crotch) / (g.meta.size[1] - m.crotch) * (m.top - c1); }
      W[i * 3] = c * x + s * z + f.t[0]; W[i * 3 + 1] = y + f.t[1]; W[i * 3 + 2] = -s * x + c * z + f.t[2];
    }
    if (!f.glasses) warpBuild(W);
  }
  let idx = g.idx;
  if (f.open) idx = openCaps(P0, idx, f.open);
  if (f.mirror !== undefined) idx = flipIdx(idx);
  let pushed = 0, colMask = null;
  if (f.presmooth) taubin(W, idx, nv, f.presmooth, f.smoothAbove !== undefined ? Uint8Array.from({ length: nv }, (_, i) => P0[i * 3 + 1] > f.smoothAbove) : null);
  if (f.glasses) colMask = fitGlasses(g, f, W);
  else if (f.mirror === undefined) pushed = pushOut(W, idx, nv, f, P0);
  // 뼈 가중치: 가까운 피부 정점들 (거리 가중)
  const sg = S.skin.geometry, SI = sg.attributes.skinIndex, SW = sg.attributes.skinWeight;
  const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), acc = new Map();
  for (let i = 0; i < nv; i++) {
    const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2];
    let j = S.sk.nearest(x, y, z, 0.12); if (j < 0) j = S.sk.nearest(x, y, z, 0.4);
    const d0 = Math.hypot(x - S.sk.P[j * 3], y - S.sk.P[j * 3 + 1], z - S.sk.P[j * 3 + 2]);
    acc.clear();
    S.sk.within(x, y, z, d0 + 0.012, (q, d) => { const wq = 1 / (d * d + 1e-5); for (let k = 0; k < 4; k++) { const w = SW.getComponent(q, k); if (w) { const b = SI.getComponent(q, k); acc.set(b, (acc.get(b) || 0) + w * wq); } } });
    const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((s, a) => s + a[1], 0);
    top.forEach(([b, w], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w / tot; });
  }
  // 맞춤 자세 세계 좌표 → 기본 자세(뼈대 묶음) 좌표
  const M = boneMats(S.skin), bm = S.skin.bindMatrix, bmi = S.skin.bindMatrixInverse, inv = S.group.matrixWorld.clone().invert();
  const pos = new Float32Array(nv * 3), Sm = new THREE.Matrix4(), v = V3();
  for (let i = 0; i < nv; i++) {
    const e = Sm.elements.fill(0);
    for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (!w) continue; const m = M[si[i * 4 + k]].elements; for (let t = 0; t < 16; t++) e[t] += w * m[t]; }
    v.set(W[i * 3], W[i * 3 + 1], W[i * 3 + 2]).applyMatrix4(inv).applyMatrix4(bm).applyMatrix4(Sm.invert()).applyMatrix4(bmi);
    pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('p0', new THREE.BufferAttribute(P0, 3));
  geo.setAttribute('w0', new THREE.BufferAttribute(g.w0, 3, true)); geo.setAttribute('w1', new THREE.BufferAttribute(g.w1, 3, true));
  const crotch = f.yMap ? f.yMap.crotch : 0;
  geo.setAttribute('inr', new THREE.BufferAttribute(INNER[g.key] && crotch ? innerLeg(P0, normalsOf(P0.slice(), g.idx), nv, crotch) : new Float32Array(nv), 1));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
  const mesh = new THREE.SkinnedMesh(geo, f.open ? g.matDS || (g.matDS = Object.assign(g.mat.clone(), { side: THREE.DoubleSide })) : g.mat);
  mesh.name = 'gear_' + g.key + (f.side || ''); mesh.userData.key = g.key; mesh.frustumCulled = false; mesh.castShadow = true;
  S.group.add(mesh); mesh.bind(S.skin.skeleton, S.skin.bindMatrix);
  // 다음 장비가 이 위로 오게 충돌 점에 넣음
  let CN = normalsOf(W.slice(), idx);
  if (colMask) {   // 선글라스 다리: 얇은 막대라 안쪽 면 법선은 머리 속을 향함 → 덮는 복면이 안으로 밀려 들어감. 다리 점은 가까운 피부 법선(바깥)으로
    CN = CN.slice();
    for (let i = 0; i < nv; i++) if (colMask[i]) { const j = S.sk.nearest(W[i * 3], W[i * 3 + 1], W[i * 3 + 2], 0.08); if (j >= 0) for (let k = 0; k < 3; k++) CN[i * 3 + k] = S.sk.N[j * 3 + k]; }
  }
  // 겉옷이 덮을 옷(셔츠)은 주름을 크게 고른 껍데기를 충돌 점으로: 조끼가 셔츠 주름을 그대로 따라 밀려 어깨끈이 구겨지던 것 방지
  if (f.colSmooth) { const Wc = W.slice(); taubin(Wc, idx, nv, f.colSmooth); S.col.add(Wc, normalsOf(Wc.slice(), idx)); }
  else S.col.add(W, CN, colMask);
  return { W, mesh, pushed, idx, pos, si, sw, f, key: g.key, crotch };
}

// ───── 굽기 ─────
// 드러나는 피부: 피부 정점에서 바깥(법선)으로 10cm 까지 1cm 반경 안에 장비(선글라스 빼고)가 하나도 없으면 보이는 곳
function visibleSkin(SP, SN, done) {
  const sk = S.skin, g = sk.geometry, n = g.attributes.position.count;
  // 장비 겉면을 촘촘한 점으로 (정점만 쓰면 큰 삼각형 한가운데가 비어 옷 밑 피부가 '드러난' 것으로 잡힘)
  const pts = [];
  for (const r of done) { if (r.key === 'glass') continue; const W = r.W, I = r.idx;
    for (let i = 0; i < W.length; i++) pts.push(W[i]);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const e = Math.max(Math.hypot(W[a] - W[b], W[a + 1] - W[b + 1], W[a + 2] - W[b + 2]), Math.hypot(W[b] - W[c], W[b + 1] - W[c + 1], W[b + 2] - W[c + 2]), Math.hypot(W[c] - W[a], W[c + 1] - W[a + 1], W[c + 2] - W[a + 2]));
      const n = Math.ceil(e / 0.008); if (n < 2) continue;
      for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) { if ((u === 0 && v === 0) || u === n || v === n) continue; const w = n - u - v, k = 1 / n;
        for (let q = 0; q < 3; q++) pts.push((W[a + q] * w + W[b + q] * u + W[c + q] * v) * k); }
    } }
  const PA = new Float32Array(pts), gear = new PGrid(PA.length / 3, 0.02); gear.add(PA, PA);
  const vis = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let hit = false;
    for (let t = 0.004; t < 0.1 && !hit; t += 0.008) hit = gear.any(SP[i * 3] + SN[i * 3] * t, SP[i * 3 + 1] + SN[i * 3 + 1] * t, SP[i * 3 + 2] + SN[i * 3 + 2] * t, 0.011);
    vis[i] = hit ? 0 : 1;
  }
  const I = g.index.array, keepF = [];
  for (let t = 0; t < I.length; t += 3) if (vis[I[t]] || vis[I[t + 1]] || vis[I[t + 2]]) keepF.push(t);
  // 두 겹 넓힘 (움직일 때 소매·장갑 끝이 들려도 구멍이 안 보이게)
  for (let r = 0; r < 2; r++) { for (const t of keepF) for (let k = 0; k < 3; k++) vis[I[t + k]] = 1; keepF.length = 0; for (let t = 0; t < I.length; t += 3) if (vis[I[t]] || vis[I[t + 1]] || vis[I[t + 2]]) keepF.push(t); }
  // 손(손바닥·손가락 뼈가 주인 정점)은 늘 장갑 속: 굵은 체형에서 장갑 사이로 비치지 않게 빼 버림
  const hb = sk.skeleton.bones.map(b => /Hand|Metacarpal/.test(b.name)), SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, hand = new Uint8Array(n);
  for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (hb[SI.getComponent(i, k)]) w += SW.getComponent(i, k); hand[i] = w > 0.5 ? 1 : 0; }
  { let j = 0; for (const t of keepF) if (!(hand[I[t]] && hand[I[t + 1]] && hand[I[t + 2]])) keepF[j++] = t; keepF.length = j; }
  const remap = new Int32Array(n).fill(-1); let m = 0;
  for (const t of keepF) for (let k = 0; k < 3; k++) if (remap[I[t + k]] < 0) remap[I[t + k]] = m++;
  return { remap, m, keepF, I };
}
function q16(P, n) {   // 위치 → int16 (상자 기준)
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i * 3 + k]); hi[k] = Math.max(hi[k], P[i * 3 + k]); }
  const sc = lo.map((l, k) => Math.max(hi[k] - l, 1e-6) / 65535), q = new Int16Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 3 + k] = Math.round((P[i * 3 + k] - lo[k]) / sc[k]) - 32768;
  return { q, lo, sc };
}
function w8(sw, n) {   // 가중치 4개 → u8 (합 255)
  const o = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { let s = 0, mk = 0; for (let k = 0; k < 4; k++) { o[i * 4 + k] = Math.round(sw[i * 4 + k] * 255); s += o[i * 4 + k]; if (sw[i * 4 + k] > sw[i * 4 + mk]) mk = k; } o[i * 4 + mk] += 255 - s; }
  return o;
}
function bake(done, SP, SN) {
  const parts = [], items = []; let off = 0;
  const put = (arr) => { const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(new Uint8Array(pad)); off += pad; } const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); parts.push(b.slice()); const o = off; off += b.byteLength; return o; };
  for (const r of done) {
    const nv = r.pos.length / 3, { q, lo, sc } = q16(r.pos, nv);
    const si = new Uint8Array(nv * 4); for (let i = 0; i < nv * 4; i++) si[i] = r.si[i];
    items.push({ key: r.key, side: r.f.side || '', flip: r.f.mirror !== undefined, open: r.f.open || null, crotch: r.crotch || 0, lo, sc, pos: put(q), si: put(si), sw: put(w8(r.sw, nv)) });
  }
  // 드러나는 피부 조각
  const sk = S.skin, g = sk.geometry, v = visibleSkin(SP, SN, done), n = v.m;
  const P = new Float32Array(n * 3), N = new Int8Array(n * 3), C = new Uint8Array(n * 3), SI = new Uint8Array(n * 4), SWf = new Float32Array(n * 4);
  const gp = g.attributes.position, gn = g.attributes.normal, gc = g.attributes.color, gsi = g.attributes.skinIndex, gsw = g.attributes.skinWeight;
  for (let i = 0; i < v.remap.length; i++) { const j = v.remap[i]; if (j < 0) continue;
    P[j * 3] = gp.getX(i); P[j * 3 + 1] = gp.getY(i); P[j * 3 + 2] = gp.getZ(i);
    N[j * 3] = Math.round(gn.getX(i) * 127); N[j * 3 + 1] = Math.round(gn.getY(i) * 127); N[j * 3 + 2] = Math.round(gn.getZ(i) * 127);
    for (let k = 0; k < 3; k++) C[j * 3 + k] = Math.round(Math.min(1, Math.max(0, gc.getComponent(i, k))) * 255);
    for (let k = 0; k < 4; k++) { SI[j * 4 + k] = gsi.getComponent(i, k); SWf[j * 4 + k] = gsw.getComponent(i, k); } }
  const nf = v.keepF.length, idx = n > 65535 ? new Uint32Array(nf * 3) : new Uint16Array(nf * 3);
  v.keepF.forEach((t, f) => { for (let k = 0; k < 3; k++) idx[f * 3 + k] = v.remap[v.I[t + k]]; });
  const sq = q16(P, n);
  const skin = { nv: n, nf, idx32: n > 65535, lo: sq.lo, sc: sq.sc, pos: put(sq.q), nrm: put(N), col: put(C), si: put(SI), sw: put(w8(SWf, n)), idx: put(idx) };
  // 뼈 이름 (해부 뼈가 없는 뼈대에서는 이어진 믹사모 뼈로)
  const bones = sk.skeleton.bones, mixa = (b) => { let o = b; while (o && !o.name.startsWith('mixamorig')) o = o.parent; return o ? o.name : 'mixamorigHips'; };
  const bin = new Uint8Array(off); let p = 0; for (const a of parts) { bin.set(a, p); p += a.byteLength; }
  const man = { build: BUILD, version: 1, bones: bones.map(b => b.name), boneFallback: bones.map(mixa), items, skin, crotch: S.crotch };
  console.log(`굽기: 장비 ${items.length}개, 피부 조각 정점 ${n} / ${g.attributes.position.count} · 면 ${nf}, ${(off / 1048576).toFixed(2)} MB`);
  let s = ''; for (let i = 0; i < bin.length; i += 0x8000) s += String.fromCharCode.apply(null, bin.subarray(i, i + 0x8000));
  return { json: JSON.stringify(man), bin: btoa(s) };
}

function applyVis() {
  for (const m of gearMeshes) m.visible = !!state.on[m.userData.key];
  if (S) S.skin.visible = state.skin;
  for (const b of document.querySelectorAll('[data-item]')) b.classList.toggle('on', !!state.on[b.dataset.item]);
  const sb = $('[data-skin]'); if (sb) sb.classList.toggle('on', state.skin);
}

async function main() {
  status('병사 만드는 중…');
  const t = await loadSoldierTemplate(kit, pbr, { build: BUILD });
  dressSoldier(t.scene, LOOKS[0], 0);
  const bind = [], bones = {};
  t.scene.traverse(o => { if (o.isBone) { bones[o.name] = o; if (o.name.startsWith('mixamorig')) bind.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); } });
  const NAME = { bone: '뼈대', organ: '장기', muscle: '근육', skin: '피부' };
  const layers = await buildBodyLayers(t, { onStep: (k) => status(`${NAME[k]} 만드는 중…`), lazy: ['skin', 'organ'] });
  await layers.ensure('skin');
  for (const k of ['muscle', 'bone', 'organ']) if (layers[k]) layers[k].visible = false;
  t.scene.getObjectByName('soldierBody').visible = false;
  t.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const mixer = new THREE.AnimationMixer(t.scene);
  const actions = { idle: mixer.clipAction(t.clips.Idle), walk: mixer.clipAction(t.clips.Walk), run: mixer.clipAction(t.clips.Run) };
  S = { K: t.layerCtx.K, ctx: t.layerCtx, root: t.scene, mixer, actions, rig: new AnatomyRig(t.scene, t.anatomy), layers, skin: layers.skin, group: layers.group, bind, bones };
  scene.add(t.scene);

  status('장비 불러오는 중…');
  const pal = await loadTex('assets/gear/pal.jpg');
  const gear = {};
  for (const k of new Set(FIT.map(f => f.key))) { gear[k] = await loadGearSrc(k); gear[k].map = await loadTex(`assets/gear/${gear[k].meta.image}`); gear[k].mat = gearMaterial(gear[k].meta, gear[k].map, pal); }
  gloveMeta = gear.glove.meta;

  status('맞춤 자세로 입히는 중…');
  setFitPose();
  const SP = skinnedWorld(S.skin), SN = normalsOf(SP.slice(), S.skin.geometry.index.array);
  S.sk = new PGrid(SP.length / 3); S.sk.add(SP, SN);
  S.col = new PGrid(SP.length / 3 + FIT.length * 32000); S.col.add(SP, SN);
  { // 몸 가랑이 높이: 가운데 세로선(|x|<1.5cm, 앞뒤 가운데)에서 아래를 보는 가장 낮은 피부 (허벅지 안쪽이 맞닿는 곳은 옆을 봄)
    let c = 1.2; for (let i = 0; i < SP.length / 3; i++) { const x = SP[i * 3], y = SP[i * 3 + 1], z = SP[i * 3 + 2]; if (Math.abs(x) < 0.015 && y > 0.6 && y < 1.1 && Math.abs(z) < 0.06 && SN[i * 3 + 1] < -0.5 && y < c) c = y; }
    S.crotch = c; console.log('가랑이 높이', c.toFixed(3)); }
  const done = [], log = [];
  const SKIP = (QS.get('skip') || '').split(',');
  for (const f of FIT) {
    if (SKIP.includes(f.key)) { done.push(null); continue; }
    status(`입히는 중… ${NAMES[f.key]}`); await new Promise(r => setTimeout(r, 0));
    const t0 = performance.now(), r = placeItem(gear[f.key], f, done);
    done.push(r); gearMeshes.push(r.mesh);
    log.push(`${f.key}${f.side || ''}: 밀어냄 ${r.pushed} / ${gear[f.key].meta.nv} (${(performance.now() - t0).toFixed(0)} ms)`);
  }
  console.log(log.join('\n'));
  if (BAKE) { status('굽는 중…'); window.__baked = bake(done.filter(Boolean), SP, SN); }
  applyPose(); applyVis();
  status(''); window.__ready = true;
}

for (const b of document.querySelectorAll('[data-item]')) b.addEventListener('click', () => { state.on[b.dataset.item] = !state.on[b.dataset.item]; applyVis(); });
{ const b = $('[data-skin]'); if (b) b.addEventListener('click', () => { state.skin = !state.skin; applyVis(); }); }
for (const b of document.querySelectorAll('[data-pose]')) b.addEventListener('click', () => { if (!S) return; state.pose = b.dataset.pose; applyPose(); });
for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => Object.assign(cam, VIEWS[b.dataset.view]));

let last = performance.now(), paused = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (S) {
    if (state.pose !== 'tpose' && state.pose !== 'fit' && !paused) S.mixer.update(dt);
    S.root.updateMatrixWorld(true); S.rig.update();
  }
  placeCam(); renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
window.__fit = { state, cam, VIEWS, applyPose, applyVis, pause: (v) => { paused = v; }, get S() { return S; }, renderer, scene, camera };
main().catch(e => { console.error(e); status('오류: ' + e.message); });
requestAnimationFrame(frame);
