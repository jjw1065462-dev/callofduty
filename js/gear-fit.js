// 장비 입혀 보기 (시험): 장비 3D 시트의 7가지(복면·선글라스·셔츠·조끼·장갑·바지·군화)를 병사 피부 모델에 입힘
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

const touch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
const qp = +new URLSearchParams(location.search).get('q');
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

// ───── 장비 재질: 시트와 같은 사진 투영 + 뼈대 변형 ─────
const VS = `#include <skinning_pars_vertex>
attribute vec3 p0; attribute vec3 w0; attribute vec3 w1;
varying vec3 vP; varying vec3 vWN; varying vec3 vW0; varying vec3 vW1;
void main() {
  vP = p0; vW0 = w0; vW1 = w1;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  vWN = normalize(mat3(modelMatrix) * objectNormal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
}`;
const FS = `uniform sampler2D map; uniform sampler2D pal; uniform vec4 A[6]; uniform vec4 B[6]; uniform vec4 sw; uniform float swS; uniform vec3 Ld;
varying vec3 vP; varying vec3 vWN; varying vec3 vW0; varying vec3 vW1;
vec3 shot(int i) { vec2 uv = vec2(dot(A[i].xyz, vP) + A[i].w, dot(B[i].xyz, vP) + B[i].w); return texture2D(map, vec2(uv.x, 1.0 - uv.y)).rgb; }
float mr(float x) { return 1.0 - abs(1.0 - mod(x, 2.0)); }
vec3 sws(vec2 a) { vec2 t = sw.xy + vec2(mr(a.x), mr(a.y)) * sw.zw; return texture2D(pal, vec2(t.x, 1.0 - t.y)).rgb; }
void main() {
  vec3 n = normalize(vWN);
  float w[6]; w[0] = vW0.x; w[1] = vW0.y; w[2] = vW0.z; w[3] = vW1.x; w[4] = vW1.y; w[5] = vW1.z;
  vec3 c = vec3(0.0); float ws = 0.0;
  for (int i = 0; i < 6; i++) { float k = w[i] * w[i]; if (k > 0.0001) { c += k * shot(i); ws += k; } }
  vec3 b = pow(abs(n), vec3(4.0)); b /= (b.x + b.y + b.z);
  vec3 s = sws(vP.zy / swS) * b.x + sws(vP.xz / swS) * b.y + sws(vP.xy / swS) * b.z;
  vec3 col = mix(s, c / max(ws, 1e-5), smoothstep(0.0, 0.06, ws));
  float sh = 0.72 + 0.38 * max(dot(n, Ld), 0.0) + 0.06 * n.y;
  gl_FragColor = vec4(col * sh, 1.0);
}`;
const texLoader = new THREE.TextureLoader();
const loadTex = (u) => new Promise((ok, no) => texLoader.load(u, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));
async function loadGear(key) {
  const meta = await (await fetch(`assets/gear/${key}.json`)).json();
  const buf = await (await fetch(`assets/gear/${key}.bin`)).arrayBuffer();
  const nv = meta.nv, nf = meta.nf;
  const pos = new Float32Array(buf, 0, nv * 3).slice(), w = new Uint8Array(buf, nv * 12, nv * 6);
  const io = nv * 12 + nv * 6, idx = meta.idx16 ? new Uint16Array(buf.slice(io, io + nf * 6)) : new Uint32Array(buf.slice(io, io + nf * 12));
  const w0 = new Uint8Array(nv * 3), w1 = new Uint8Array(nv * 3);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { w0[i * 3 + k] = w[i * 6 + k]; w1[i * 3 + k] = w[i * 6 + 3 + k]; }
  const map = await loadTex(`assets/gear/${meta.image}`);
  return { key, meta, pos, idx, w0, w1, map };
}
function gearMaterial(g, pal) {
  const A = [], B = [];
  for (let i = 0; i < 6; i++) { const v = g.meta.views[i]; A.push(v ? new THREE.Vector4(...v.A) : new THREE.Vector4()); B.push(v ? new THREE.Vector4(...v.B) : new THREE.Vector4()); }
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: {
    map: { value: g.map }, pal: { value: pal }, A: { value: A }, B: { value: B }, sw: { value: new THREE.Vector4(...g.meta.swatch) }, swS: { value: g.meta.swatchSize },
    Ld: { value: V3(-0.45, 0.65, -0.6).normalize() } } });
}

// ───── 점 격자 (가까운 점 찾기) ─────
class PGrid {
  constructor(cap, cell = 0.016) { this.c = cell; this.m = new Map(); this.P = new Float32Array(cap * 3); this.N = new Float32Array(cap * 3); this.n = 0; }
  key(ix, iy, iz) { return ((ix + 1000) * 2000 + (iy + 1000)) * 2000 + (iz + 1000); }
  add(P, N) {
    const c = this.c;
    for (let i = 0; i < P.length / 3; i++) {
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
  within(x, y, z, r, f) {
    const c = this.c, R = Math.ceil(r / c), ix = Math.floor(x / c), iy = Math.floor(y / c), iz = Math.floor(z / c), r2 = r * r;
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
      const a = this.m.get(this.key(ix + dx, iy + dy, iz + dz)); if (!a) continue;
      for (const j of a) { const ex = this.P[j * 3] - x, ey = this.P[j * 3 + 1] - y, ez = this.P[j * 3 + 2] - z, d = ex * ex + ey * ey + ez * ez; if (d < r2) f(j, Math.sqrt(d)); }
    }
  }
}
function normalsOf(P, idx) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals(); return g.attributes.normal.array;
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
  { key: 'boot', side: 'L', s: [1, 1, 1], t: [-0.108, 0, -0.045], yaw: Math.PI + TOE_OUT, gap: 0.004 },
  { key: 'boot', side: 'R', mirror: 0 },
  { key: 'pants', s: [1, 1, 1], t: [0, 0.012, -0.005], gap: 0.005 },
  { key: 'bala', s: [0.857, 0.88, 0.93], t: [0, 1.493, 0.031], gap: 0.003 },
  { key: 'shirt', s: [0.95, 0.95, 0.95], t: [0, 0.917, 0.02], gap: 0.005 },
  { key: 'vest', s: [1, 1, 1], t: [0, 1.054, 0.02], gap: 0.007 },
  { key: 'glove', side: 'L', hand: true, gap: 0.0015 },
  { key: 'glove', side: 'R', mirror: 6 },
  { key: 'glass', s: [1, 1, 1], t: [0, 1.675, -0.029], gap: 0.003 },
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

// 장비 하나 입히기
function placeItem(g, f, done) {
  const nv = g.meta.nv, P0 = g.pos, W = new Float32Array(nv * 3);
  if (f.mirror !== undefined) {   // 오른쪽 = 왼쪽을 좌우로 뒤집음 (팔은 맞춤 자세에서 대칭)
    const src = done[f.mirror].W; for (let i = 0; i < nv; i++) { W[i * 3] = -src[i * 3]; W[i * 3 + 1] = src[i * 3 + 1]; W[i * 3 + 2] = src[i * 3 + 2]; }
  } else if (f.hand) {   // 장갑: 장비 좌표 + origin = 손 좌표 → 기본 자세 세계 → 맞춤 자세의 손 뼈 따라
    const hd = g.meta.hand, o = g.meta.origin, Hm = S.bones.mixamorigLeftHand.matrixWorld.clone().multiply(S.handBind.L.clone().invert());
    for (let i = 0; i < nv; i++) { const p = handToBind(hd, [P0[i * 3] + o[0], P0[i * 3 + 1] + o[1], P0[i * 3 + 2] + o[2]], false).applyMatrix4(Hm); W[i * 3] = p.x; W[i * 3 + 1] = p.y; W[i * 3 + 2] = p.z; }
  } else {
    const c = Math.cos(f.yaw ?? Math.PI), s = Math.sin(f.yaw ?? Math.PI);
    for (let i = 0; i < nv; i++) {
      const x = P0[i * 3] * f.s[0], y = P0[i * 3 + 1] * f.s[1], z = P0[i * 3 + 2] * f.s[2];
      W[i * 3] = c * x + s * z + f.t[0]; W[i * 3 + 1] = y + f.t[1]; W[i * 3 + 2] = -s * x + c * z + f.t[2];
    }
  }
  const idx = f.mirror !== undefined ? flipIdx(g.idx) : g.idx;
  let pushed = 0;
  if (f.mirror === undefined) {   // 밀어내기 (오른쪽은 왼쪽 결과를 뒤집어 씀)
    const nb = neighbours(nv, idx), D = new Float32Array(nv * 3), need = new Float32Array(nv);
    for (let it = 0; it < 4; it++) {
      D.fill(0); need.fill(0);
      const GN = normalsOf(W.slice(), idx);
      for (let i = 0; i < nv; i++) {
        const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2], j = S.col.nearest(x, y, z, 0.09); if (j < 0) continue;
        const nx = S.col.N[j * 3], ny = S.col.N[j * 3 + 1], nz = S.col.N[j * 3 + 2];
        // 안쪽을 보는 면(눈구멍 옆벽·셔츠 밑단 뚜껑·속 빈 곳 벽)은 밀지 않음: 밀면 겉으로 삐져나와 들쭉날쭉해짐
        if (GN[i * 3] * nx + GN[i * 3 + 1] * ny + GN[i * 3 + 2] * nz < 0.15) continue;
        const d = (x - S.col.P[j * 3]) * nx + (y - S.col.P[j * 3 + 1]) * ny + (z - S.col.P[j * 3 + 2]) * nz;
        if (d < f.gap) { const m = f.gap - d; D[i * 3] = nx * m; D[i * 3 + 1] = ny * m; D[i * 3 + 2] = nz * m; need[i] = m; if (it === 0) pushed++; }
      }
      // 밀린 곳 둘레도 부드럽게 따라가게 (밀어낸 양보다 줄지는 않게)
      for (let s = 0; s < 4; s++) {
        const E = D.slice();
        for (let i = 0; i < nv; i++) {
          let ax = E[i * 3], ay = E[i * 3 + 1], az = E[i * 3 + 2], n = 1;
          for (let k = nb.deg[i]; k < nb.deg[i + 1]; k++) { const j = nb.nb[k]; ax += E[j * 3]; ay += E[j * 3 + 1]; az += E[j * 3 + 2]; n++; }
          ax /= n; ay /= n; az /= n;
          if (ax * ax + ay * ay + az * az > need[i] * need[i]) { D[i * 3] = ax; D[i * 3 + 1] = ay; D[i * 3 + 2] = az; }
        }
      }
      for (let i = 0; i < nv * 3; i++) W[i] += D[i];
    }
  }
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
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
  const mesh = new THREE.SkinnedMesh(geo, g.mat);
  mesh.name = 'gear_' + g.key + (f.side || ''); mesh.userData.key = g.key; mesh.frustumCulled = false; mesh.castShadow = true;
  S.group.add(mesh); mesh.bind(S.skin.skeleton, S.skin.bindMatrix);
  // 다음 장비가 이 위로 오게 충돌 점에 넣음
  S.col.add(W, normalsOf(W.slice(), idx));
  return { W, mesh, pushed };
}
function flipIdx(idx) { const o = idx.slice(); for (let f = 0; f < o.length; f += 3) { const t = o[f + 1]; o[f + 1] = o[f + 2]; o[f + 2] = t; } return o; }

function applyVis() {
  for (const m of gearMeshes) m.visible = !!state.on[m.userData.key];
  if (S) S.skin.visible = state.skin;
  for (const b of document.querySelectorAll('[data-item]')) b.classList.toggle('on', !!state.on[b.dataset.item]);
  const sb = $('[data-skin]'); if (sb) sb.classList.toggle('on', state.skin);
}

async function main() {
  status('병사 만드는 중…');
  const t = await loadSoldierTemplate(kit, pbr, { build: 'athletic' });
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
  S = { root: t.scene, mixer, actions, rig: new AnatomyRig(t.scene, t.anatomy), layers, skin: layers.skin, group: layers.group, bind, bones };
  scene.add(t.scene);

  status('장비 불러오는 중…');
  const pal = await loadTex('assets/gear/pal.jpg');
  const gear = {};
  for (const k of new Set(FIT.map(f => f.key))) { gear[k] = await loadGear(k); gear[k].mat = gearMaterial(gear[k], pal); }
  gloveMeta = gear.glove.meta;

  status('맞춤 자세로 입히는 중…');
  setFitPose();
  const SP = skinnedWorld(S.skin), SN = normalsOf(SP.slice(), S.skin.geometry.index.array);
  S.sk = new PGrid(SP.length / 3); S.sk.add(SP, SN);
  S.col = new PGrid(SP.length / 3 + FIT.length * 32000); S.col.add(SP, SN);
  const done = [], log = [];
  for (const f of FIT) {
    status(`입히는 중… ${NAMES[f.key]}`); await new Promise(r => setTimeout(r, 0));
    const t0 = performance.now(), r = placeItem(gear[f.key], f, done);
    done.push(r); gearMeshes.push(r.mesh);
    log.push(`${f.key}${f.side || ''}: 밀어냄 ${r.pushed} / ${gear[f.key].meta.nv} (${(performance.now() - t0).toFixed(0)} ms)`);
  }
  console.log(log.join('\n'));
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
  if (S && S.gearReady !== false) {
    if (state.pose !== 'tpose' && state.pose !== 'fit' && !paused) S.mixer.update(dt);
    S.root.updateMatrixWorld(true); S.rig.update();
  }
  placeCam(); renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
window.__fit = { state, cam, VIEWS, applyPose, applyVis, pause: (v) => { paused = v; }, get S() { return S; }, renderer, scene, camera };
main().catch(e => { console.error(e); status('오류: ' + e.message); });
requestAnimationFrame(frame);
