// 뼈대 붙은 좀비 (워커): 구운 파일(<id>_rig.bin.gz) → SkinnedMesh + 절차 애니메이션
//   뼈는 모두 기본 회전 없음 → '이 뼈를 어느 방향으로' 를 모델 좌표에서 계산해 부모 기준으로 바꿔 넣음
//   다리·팔은 두 관절 IK (발이 땅에 붙어 미끄러지지 않게), 몸통·머리는 각도로
//   모델 좌표: +z 앞, +x 왼쪽, 발바닥 y=0
import * as THREE from 'three';
import { plateSet, PlateMesh } from './bossArmor.js';
import { bodyMaterial, loadZombie, extraMesh, readZombieFile } from './zombieMesh.js';

// 가장 가까운 뼈 (뼈 선분까지 거리)
const MINI = ['hips', 'spine', 'chest', 'neck', 'thighL', 'thighR'];
function nearestBone(rig, p, only) {
  let best = 'chest', bd = Infinity;
  for (const b of rig.bones) {
    if (b.name === 'jaw' || (only && !only.includes(b.name))) continue;
    const a = b.from, c = b.to, ab = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    const l2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2] || 1, t = clamp((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / l2, 0, 1);
    const d = Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
    if (d < bd) { bd = d; best = b.name; }
  }
  return best;
}
const GLOW = { bruiser: 1, charger: 1, giga: 1, citadel: 1 };
const LIKE_WALKER = { walker: 1, armor: 1 };   // 워커와 같은 사람 크기 동작을 쓰는 종류

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;

let EYE = null;
let EYEG = null;
function glowEyeMat() { return EYEG || (EYEG = new THREE.MeshStandardMaterial({ color: 0xffb060, roughness: 0.2, emissive: 0xff8a2a, emissiveIntensity: 2.5 })); }
function eyeMat() { return EYE || (EYE = new THREE.MeshStandardMaterial({ color: 0x8f8a6a, roughness: 0.12, emissive: 0x2a2610, emissiveIntensity: 0.5 })); }

// ───── 메시 + 뼈 만들기 (구운 데이터 하나로 여러 마리: 기하는 공유) ─────
const GEO = new WeakMap();
function geometry(z) {   // 구역(바탕·얼굴·손 상세)을 한 기하로 합침 → 한 마리 = 그리기 2번 (몸 + 눈)
  let g = GEO.get(z); if (g) return g;
  const N = z.regions.reduce((n, r) => n + r.pos.length / 3, 0), NI = z.regions.reduce((n, r) => n + r.idx.length, 0);
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), rough = new Float32Array(N), emit = new Float32Array(N);
  const si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), idx = N < 65536 ? new Uint16Array(NI) : new Uint32Array(NI);
  let o = 0, oi = 0;
  for (const r of z.regions) {
    const n = r.pos.length / 3;
    pos.set(r.pos, o * 3); nor.set(r.nor, o * 3); col.set(r.col, o * 3); rough.set(r.rough, o); emit.set(r.emit, o);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { si[(o + i) * 4 + k] = r.skin[i * 8 + k]; sw[(o + i) * 4 + k] = r.skin[i * 8 + 4 + k] / 255; }
    for (let i = 0; i < r.idx.length; i++) idx[oi + i] = r.idx[i] + o;
    o += n; oi += r.idx.length;
  }
  g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('rough', new THREE.BufferAttribute(rough, 1));
  g.setAttribute('emit', new THREE.BufferAttribute(emit, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere(); g.boundingSphere.radius *= 1.6;   // 움직여도 잘리지 않게
  // 거리별 저면수 단계: 정점은 함께 쓰고 면 목록만 다름
  const lods = [g];
  for (const ix of z.lods || []) { const q = new THREE.BufferGeometry(); Object.assign(q.attributes, g.attributes); q.setIndex(new THREE.BufferAttribute(ix, 1)); q.boundingSphere = g.boundingSphere; q.userData.base = g; lods.push(q); }
  // 눈알: 붙을 뼈마다 한 기하로 (그 뼈의 기본 위치 기준). 본 머리 눈 → head, 기가 몸의 작은 머리 눈 → 가까운 몸통 뼈
  const eyes = {};
  for (const e of z.extras) if (e.type === 'eye') {
    const bn = e.mini ? nearestBone(z.rig, e.t, MINI) : 'head', from = z.rig.bones.find(b => b.name === bn).from;
    const sg = new THREE.SphereGeometry(e.r * e.s, e.mini ? 6 : 12, e.mini ? 5 : 9); sg.translate(e.t[0] - from[0], e.t[1] - from[1], e.t[2] - from[2]);
    (eyes[bn] ||= []).push(sg);
  }
  const eyeGeo = {};
  for (const bn in eyes) {
    const P = [], Nn = [], I = []; let base = 0;
    for (const e of eyes[bn]) { const ip = e.index.array; P.push(...e.attributes.position.array); Nn.push(...e.attributes.normal.array); for (const i of ip) I.push(i + base); base += e.attributes.position.count; }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); eg.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); eg.setIndex(I);
    eyeGeo[bn] = eg;
  }
  g = { body: g, eyes: eyeGeo, lods };
  GEO.set(z, g); return g;
}

const HAS_ARMOR = { citadel: 1 };   // 떼어 낼 수 있는 장갑 조각 파일이 따로 있는 종류
export async function loadRigged(id, base) {
  const [z, L, a] = await Promise.all([loadZombie(id + '_rig', base), loadLods(base), HAS_ARMOR[id] ? loadZombie(id + '_armor', base) : null]);
  if (a) z.armor = a; z.lods = L?.[id] || null; return z;
}
// 멀리 있을 때 쓰는 면 목록 (tools/zombie_lod.mjs). 없으면 늘 원래 모델
let LODS = null;
function loadLods(base) {
  return LODS ||= readZombieFile('lod', base).then(ab => {
    const n = new DataView(ab).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), out = {};
    for (const id in head.k) out[id] = head.k[id].map(([o, c]) => { const u = new Uint16Array(ab.slice(4 + n + o * 2, 4 + n + (o + c) * 2)); for (let i = 1; i < c; i++) u[i] += u[i - 1]; return u; });
    return out;
  }).catch(e => { console.warn('zombie lod', e); return null; });
}

export class RiggedZombie {
  constructor(z) {
    this.z = z;
    const root = this.root = new THREE.Group(); root.name = 'zombie:' + z.id;
    const defs = z.rig.bones, B = this.bone = {}, info = this.info = {};
    for (const d of defs) {
      const b = new THREE.Bone(); b.name = d.name; B[d.name] = b;
      const from = V(d.from), to = V(d.to);
      info[d.name] = { from, len: from.distanceTo(to), dir: to.clone().sub(from).normalize(), parent: d.parent };
      if (d.parent) { b.position.copy(from).sub(V(defs.find(q => q.name === d.parent).from)); B[d.parent].add(b); }
      else { b.position.copy(from); root.add(b); }
    }
    this.bones = defs.map(d => B[d.name]);
    root.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.bones);
    const G = geometry(z);
    const body = new THREE.SkinnedMesh(G.body, bodyMaterial()); body.castShadow = true; body.receiveShadow = true;
    body.boundingSphere = G.body.boundingSphere;   // 안 주면 처음 보일 때 정점마다 뼈를 계산해 잠깐 멈춤
    root.add(body); body.bind(this.skeleton); this.meshes = [body];
    this.geos = G.lods; this.lod = 0; this.tops = defs.filter(d => !d.parent).map(d => B[d.name]); this.chains = [];
    this.eyes = []; this.glow = !!GLOW[z.id]; this.eyeBase = this.glow ? glowEyeMat() : eyeMat();
    for (const bn in G.eyes) { const m = new THREE.Mesh(G.eyes[bn], this.eyeBase); B[bn].add(m); this.eyes.push(m); }
    // 부속 (사슬·철근·벨트·컨테이너 조각): 가까운 뼈에 붙임
    for (const e of z.extras) {
      if (e.type === 'eye') continue;
      const anchor = e.a && e.b ? e.a.map((v, i) => (v + e.b[i]) / 2) : e.a || e.t, bn = nearestBone(z.rig, anchor);
      const m = extraMesh(e, false); if (!m) continue;
      const wrap = new THREE.Group(), from = info[bn].from; wrap.position.set(-from.x, -from.y, -from.z); wrap.add(m); B[bn].add(wrap); m.traverse(o => { if (o.userData.low) this.chains.push(o); });
    }
    this.plates = null;
    if (z.armor) { this.plates = {}; for (const P of plateSet(z.armor)) { const f = info[P.bone].from, M = this.plates[P.id] = new PlateMesh(P); M.mesh.position.set(-f.x, -f.y, -f.z); B[P.bone].add(M.mesh); } }
    this.hipY = info.hips.from.y;
    this.rest = {
      ankleL: info.footL.from.clone(), ankleR: info.footR.from.clone(),
    };
    const pole = (a, b, c, fb) => { const A = info[a].from, K = info[b].from, C = info[c].from, d = C.clone().sub(A).normalize(), v = K.clone().sub(A); v.addScaledVector(d, -v.dot(d)); return v.lengthSq() > 1e-8 ? v.normalize() : fb; };
    const fd = info.footL.dir;
    this.s = z.scale; this.kind = z.id;
    // 디자인 자세 = 기본 자세인 좀비(워커 제외)용 기준값: 무릎·팔꿈치가 굽은 쪽, 손목-어깨, 발 기울기·방향
    this.rp = {
      knee: { 1: pole('thighL', 'calfL', 'footL', new THREE.Vector3(0, 0, 1)), [-1]: pole('thighR', 'calfR', 'footR', new THREE.Vector3(0, 0, 1)) },
      elbow: { 1: pole('uarmL', 'farmL', 'handL', new THREE.Vector3(0.3, 0, -1)), [-1]: pole('uarmR', 'farmR', 'handR', new THREE.Vector3(-0.3, 0, -1)) },
      off: { 1: info.handL.from.clone().sub(info.uarmL.from), [-1]: info.handR.from.clone().sub(info.uarmR.from) },
      footPitch: Math.atan2(-fd.y, Math.hypot(fd.x, fd.z)),
      heading: { 1: new THREE.Vector3(info.footL.dir.x, 0, info.footL.dir.z).normalize(), [-1]: new THREE.Vector3(info.footR.dir.x, 0, info.footR.dir.z).normalize() },
    };
    const St = STANCE[z.id];
    if (St) {
      const S = (a) => a && new THREE.Vector3(a[0], a[1], a[2]).multiplyScalar(this.s);
      this.st = { footL: S(St.footL), footR: S(St.footR), handL: S(St.handL), handR: S(St.handR) };
    }
    this.alt = '';
    // 상태
    this.t = Math.random() * 10; this.seed = Math.random() * 100;
    this.state = 'idle'; this.stateT = 0; this.speed = 0;
    this.phase = Math.random(); this.hitT = 9; this.hitK = 0; this.hitDir = new THREE.Vector3(0, 0, -1);
    this.Q = {}; this.P = {};
  }

  // 거리별 단계: 0 원래 · 1~3 점점 단순하게. far: 눈 · 부속까지 안 그림 (장갑 조각이 달린 보스는 늘 그림)
  setLod(l, far) {
    l = Math.min(l, this.geos.length - 1);
    if (l !== this.lod) { const lo = l > 0; if (lo !== this.lod > 0) for (const c of this.chains) c.geometry = lo ? c.userData.low : c.userData.full; this.lod = l; this.meshes[0].geometry = this.geos[l]; }
    if (!this.plates) for (const b of this.tops) b.visible = !far;
  }
  // 상태: 'idle' | 'walk' | 'attack' | 'dead'
  play(state, alt = '') { if (state === this.state && state !== 'attack') return; this.state = state; this.stateT = 0; this.alt = alt; if (state === 'dead') this.dP = null; if (state === 'attack') this.atkSd = Math.random() < 0.5 ? 1 : -1; }
  // 피격: dir = 총알이 날아간 방향 (모델 좌표), k = 1 움찔 · 1.6 휘청
  hit(dir, k = 1) { this.hitT = 0; this.hitK = k; this.hitDir.copy(dir).setY(0).normalize(); }

  update(dt, speed = this.speed) {
    this.t += dt; this.stateT += dt; this.speed = speed;
    if (this.state === 'walk' || this.state === 'guard') this.phase = (this.phase + dt * (LIKE_WALKER[this.kind] ? Math.max(0.25, speed) / STRIDE : gaitFreq(this.kind, speed))) % 1;
    this.hitT += dt;
    this.pose();
  }

  // ───── 뼈 회전 도우미 ─────
  // 부모까지의 모델 좌표 회전을 알 때, 이 뼈의 지역 회전을 정하고 모델 좌표 회전·위치를 기록
  setLocal(name, q) {
    const b = this.bone[name], p = this.info[name].parent;
    b.quaternion.copy(q);
    const Qp = p ? this.Q[p] : IDQ;
    this.Q[name] = (this.Q[name] || new THREE.Quaternion()).copy(Qp).multiply(q);
    if (p) this.P[name] = (this.P[name] || new THREE.Vector3()).copy(b.position).applyQuaternion(Qp).add(this.P[p]);
    else this.P[name] = (this.P[name] || new THREE.Vector3()).copy(b.position);
  }
  setEuler(name, x, y, z) { _e.set(x, y, z, 'YXZ'); this.setLocal(name, _q.setFromEuler(_e)); }
  // 이 뼈가 모델 좌표 방향 dir 을 향하게 (최소 회전) + 뼈 축 비틀기 twist
  aim(name, dir, twist = 0) {
    const I = this.info[name], p = I.parent;
    _v3.copy(dir).normalize().applyQuaternion(_q2.copy(this.Q[p]).invert());
    _q.setFromUnitVectors(I.dir, _v3);
    if (twist) _q.multiply(new THREE.Quaternion().setFromAxisAngle(I.dir, twist));
    this.setLocal(name, _q);
  }
  // 모델 좌표 회전을 그대로 (발을 땅에 평평하게 등)
  orient(name, qModel) { _q.copy(this.Q[this.info[name].parent]).invert().multiply(qModel); this.setLocal(name, _q); }
  // 두 관절 IK: a(뿌리 뼈) b(가운데 뼈), 목표 점 T, 무릎·팔꿈치가 향할 쪽 pole
  ik(a, b, T, pole) {
    const A = this.P[a], l1 = this.info[a].len, l2 = this.info[b].len;
    const d = _v.copy(T).sub(A); let dist = d.length(); d.divideScalar(dist || 1);
    dist = clamp(dist, Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.999);
    const ca = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const pp = _v2.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const knee = new THREE.Vector3().copy(A).addScaledVector(d, ca * l1).addScaledVector(pp, sa * l1);
    const end = new THREE.Vector3().copy(A).addScaledVector(d, dist);
    this.aim(a, knee.clone().sub(A));
    this.aim(b, end.sub(knee));
  }

  // ───── 자세 계산 ─────
  pose() {
    if (!LIKE_WALKER[this.kind]) return this.poseG();
    const t = this.t, s = this.seed, st = this.state, T = this.stateT;
    // 기본값: 구부정한 좀비 자세
    const O = {
      root: new THREE.Vector3(0, -0.05, 0), hips: [0.05, 0, 0], spine: [0.16, 0, 0], chest: [0.14, 0, 0], neck: [-0.05, 0, 0], head: [-0.12, 0, 0.22], jaw: 0,
      footL: { p: this.rest.ankleL.clone().add(new THREE.Vector3(0, 0, 0.06)), pitch: 0, yaw: 0.08 },
      footR: { p: this.rest.ankleR.clone().add(new THREE.Vector3(-0.01, 0, -0.14)), pitch: 0, yaw: -0.15 },
      handL: null, handR: null, fk: false,
    };
    // 흔들림 (숨 · 머리 까딱)
    const sway = Math.sin(t * 0.9 + s), sway2 = Math.sin(t * 1.7 + s * 2);
    O.chest[0] += 0.02 * Math.sin(t * 1.3 + s); O.hips[2] += 0.03 * sway; O.root.x += 0.015 * sway;
    O.head[2] += 0.08 * sway2; O.head[0] += 0.05 * Math.sin(t * 0.7 + s * 3); O.jaw = 0.05 + 0.06 * Math.max(0, Math.sin(t * 2.3 + s));
    if (st === 'walk') this.walk(O, this.phase);
    if (st === 'attack') this.attack(O, T);
    if (st === 'dead') this.death(O, T);
    this.flinch(O);
    this.apply(O);
  }

  // 걸음: 왼다리는 정상, 오른다리는 발끝을 끌며 (짧게 들고 발끝이 아래로)
  walk(O, ph) {
    const S = STRIDE;                                               // 한 주기에 나아가는 거리 (디딘 발이 몸과 같은 속도로 뒤로)
    const leg = (side, off, lift, drag) => {
      const p = (ph + off) % 1, st = p < DUTY;                         // 앞 DUTY 동안 땅을 딛고 뒤로 밀림
      const base = side > 0 ? this.rest.ankleL : this.rest.ankleR;
      let z, y = 0, pitch = 0;
      if (st) { const u = p / DUTY; z = lerp(S * DUTY / 2, -S * DUTY / 2, u); pitch = lerp(-0.12, 0.25, sstep(0.6, 1, u)); }
      else { const u = (p - DUTY) / (1 - DUTY), e = sstep(0, 1, u); z = lerp(-S * DUTY / 2, S * DUTY / 2, e); y = Math.sin(u * Math.PI) * lift; pitch = drag ? 0.55 * Math.sin(u * Math.PI) + 0.25 : lerp(0.4, -0.15, e); }
      return { p: new THREE.Vector3(base.x + side * 0.01, base.y + y + (drag && !st ? -0.035 * Math.sin((p - DUTY) / (1 - DUTY) * Math.PI) : 0), base.z + z), pitch, yaw: side * 0.06, st };
    };
    O.footL = leg(1, 0, 0.09, false); O.footR = leg(-1, 0.5, 0.025, true);
    // 엉덩이: 오른발로 디딜 때 털썩 (절뚝임), 걸음마다 오르내림 · 좌우로
    const a = ph * Math.PI * 2;
    const onR = O.footR.st && !O.footL.st;
    O.root.y += -0.045 + 0.025 * Math.cos(a * 2) - (onR ? 0.03 : 0);
    O.root.x += 0.035 * Math.sin(a);
    O.hips[2] += 0.07 * Math.sin(a) + (onR ? -0.04 : 0); O.hips[1] += 0.1 * Math.sin(a + 0.6);
    O.spine[1] -= 0.08 * Math.sin(a + 0.6); O.chest[2] -= 0.05 * Math.sin(a);
    O.hips[0] += 0.1; O.spine[0] += 0.14; O.chest[0] += 0.08; O.head[0] -= 0.22;
    O.head[2] += 0.1 * Math.sin(a + 1);
    // 팔: 왼팔은 앞으로 뻗음 (흔들리며), 오른팔(뼈 드러난 팔)은 축 늘어져 흔들림
    O.handL = { off: new THREE.Vector3(0.02 + 0.03 * Math.sin(a), 0.14 + 0.04 * Math.sin(a * 2 + 1), 0.5), pole: new THREE.Vector3(0.6, -0.6, -0.5) };
    O.handR = { off: new THREE.Vector3(-0.08, -0.52, 0.06 + 0.12 * Math.sin(a + Math.PI)), pole: new THREE.Vector3(-0.3, 0, -1) };
    if (this.kind === 'armor') {   // 아머 워커: 장비 무게에 눌려 뻣뻣하게, 두 팔을 낮게 벌리고 밀고 들어옴
      O.spine[0] -= 0.1; O.chest[0] -= 0.06; O.head[0] += 0.14; O.hips[1] += 0.05 * Math.sin(a); O.chest[1] -= 0.14 * Math.sin(a);
      O.handL = { off: new THREE.Vector3(0.14, -0.4, 0.2 - 0.1 * Math.sin(a + Math.PI)), pole: new THREE.Vector3(0.7, 0, -0.8) };
      O.handR = { off: new THREE.Vector3(-0.14, -0.4, 0.2 + 0.1 * Math.sin(a + Math.PI)), pole: new THREE.Vector3(-0.7, 0, -0.8) };
    }
  }

  // 공격: 움츠림 → 덮쳐 잡기 → 물어뜯기 → 원위치 (1.4초)
  attack(O, T) {
    const wind = sstep(0, 0.35, T) * (1 - sstep(0.35, 0.5, T)), lunge = sstep(0.35, 0.6, T) * (1 - sstep(1.0, 1.4, T));
    const bite = T > 0.6 && T < 1.05 ? Math.abs(Math.sin((T - 0.6) * 18)) : 0;
    O.root.z += -0.06 * wind + 0.22 * lunge; O.root.y += -0.04 * wind - 0.05 * lunge;
    O.spine[0] += -0.12 * wind + 0.28 * lunge; O.chest[0] += -0.1 * wind + 0.2 * lunge;
    O.neck[0] += 0.15 * lunge; O.head[0] += -0.25 * wind + 0.2 * lunge - 0.12 * bite; O.head[2] *= 1 - lunge;
    O.jaw = Math.max(O.jaw, 0.35 * wind + 0.55 * lunge * (1 - bite * 0.9));
    O.footL.p.z += 0.12 * lunge; O.footR.p.z += 0.02 * lunge;
    const g = (side) => ({ off: new THREE.Vector3(side * (0.08 - 0.12 * lunge), lerp(-0.5, 0.02, Math.max(wind, lunge)) + 0.06 * wind, lerp(0.1, 0.55, lunge) - 0.05 * wind), pole: new THREE.Vector3(side * 0.8, -0.5, -0.4) });
    O.handL = g(1); O.handR = g(-1);
  }

  // 쓰러짐 → fall() (모든 종류 공통)
  death(O, T) { this.fall(O, T, this.deathPlan()); }

  // ───── 쓰러짐 계획: alt = { dir, kind, mom, tw, v } ─────
  //   dir: 쓰러지는 쪽 'f' 앞 · 'b' 뒤 · 'l' 모델 +x · 'r' 모델 -x
  //   kind: 'topple' 그대로 넘어짐 · 'crumple' 무릎 먼저 꺾이고 · 'limp' 머리 맞고 털썩 · 'blown' 크게 맞아 뒤로 날아감 · 'kneel' 기가: 무릎 꿇었다 앞으로
  //   mom: 달리던 힘으로 앞으로 미끄러지는 거리(m) · tw: 넘어지며 비틀림 · v: 변형 난수 (팔 놓는 자리 등)
  deathPlan() {
    if (this.dP) return this.dP;
    const a = this.alt && typeof this.alt === 'object' ? this.alt : {}, K = a.kind || (this.kind === 'giga' || this.kind === 'citadel' ? 'kneel' : 'crumple');
    const P = { dir: a.dir || 'f', kind: K, mom: a.mom || 0, tw: a.tw ?? (Math.random() - 0.5) * 0.9, v: a.v ?? Math.random() };
    //            무릎 꺾이는 시간 tb · 넘어지기 시작 t0 · 꺾여 내려가는 비율 buck · 넘어지는 시간 tf
    const TT = { topple: [0.3, 0.12, 0.1, 0.66], crumple: [0.5, 0.4, 0.4, 0.58], limp: [0.18, 0.06, 0.36, 0.5], blown: [0.01, 0, 0, 0.5], kneel: [1.0, 1.5, 0.42, 1.2], tumble: [0.01, 0, 0, 0.45] }[K] || [0.3, 0.12, 0.1, 0.66];
    [P.tb, P.t0, P.buck, P.tf] = TT;
    if (this.s > 1.5 && K !== 'kneel') { P.tb *= 1.3; P.t0 *= 1.3; P.tf *= 1.35; }   // 큰 몸은 같은 중력에 더 천천히
    P.ti = P.t0 + P.tf; P.end = P.ti + 1.1;
    return (this.dP = P);
  }
  // 넘어지는 각도 θ = θmax·u² (중력처럼 점점 빨라짐) → 땅에 닿는 순간 튕기고 팔다리가 늦게 철퍼덕
  fall(O, T, P) {
    const s = this.s, hip = this.info.hips.from.y, lie = (LIE[this.kind] || 0.16) * s, K = P.kind, quad = this.kind === 'hunter';
    const kb = P.buck * sstep(0, P.tb, T);
    const u = clamp((T - P.t0) / P.tf, 0, 1), g = u * u, af = T - P.ti;
    const bo = af > 0 ? Math.exp(-af * 7) * Math.sin(af * 17) : 0, fl = af > 0 ? Math.exp(-af * 5) * Math.sin(af * 11 + 0.5) : 0;
    const [fx, sx] = DIRS[P.dir] || DIRS.f;
    const hu = this.kind === 'dash';   // 원래 앞으로 많이 굽은 몸: 앞으로는 덜, 뒤로는 더 돌아야 눕는 자세가 됨
    const TH = fx > 0 ? (hu ? 0.86 : 1.42) : fx < 0 ? (hu ? 1.95 : 1.5) : 1.36, th = TH * g;
    // 엉덩이 높이: 무릎이 꺾이며 내려가고 → 넘어지며 누운 높이로 (닿으면 살짝 튐)
    const hb = hip * (1 - kb), h = hb + (lie - hb) * Math.min(1, g * 1.06 + (K === 'blown' ? 0.25 * u : 0));
    const back = K === 'blown' ? 1.0 * s * sstep(0, 1, u) + 0.25 * s * clamp(af, 0, 0.4) : 0.3 * s * g;
    O.root.set(sx * 0.22 * s * g, h - hip + 0.03 * s * Math.max(0, bo), (fx > 0 ? 0.24 * s * g : fx < 0 ? -back : 0) + P.mom * (1 - Math.exp(-T * 3)));
    if (K === 'blown') O.root.y += 0.12 * s * Math.sin(u * Math.PI);   // 맞고 살짝 떠서 날아감
    // 몸통: 서 있을 때 구부정함은 눕는 만큼 펴고, 쓰러지는 쪽으로 회전 (+ 비틀림)
    for (const k of ['hips', 'spine', 'chest', 'neck']) O[k][0] *= 1 - g;
    O.hips[2] *= 1 - g; O.hips[1] *= 1 - g; O.spine[1] *= 1 - g; O.chest[1] *= 1 - g;
    O.hips[0] += fx * th + (fx === 0 && !quad ? 0.25 * g : 0); O.hips[2] -= sx * th; O.hips[1] += P.tw * g;
    // 무릎 꺾일 때 상체가 처지고 머리가 떨어짐 (털썩은 더)
    O.spine[0] += (K === 'limp' ? 0.35 : 0.22) * kb * (1 - g); O.head[0] += (K === 'limp' ? 0.7 : 0.4) * kb * (1 - g);
    if (K === 'kneel') { O.hips[2] += 0.07 * Math.sin(T * 2.6) * kb * (1 - g); O.chest[2] += 0.06 * Math.sin(T * 2.6 + 1) * kb * (1 - g); }
    // 머리: 넘어질 때 반대로 젖혀졌다가 닿는 순간 휙 · 누운 자세 (엎드리면 얼굴 옆으로)
    const lag = Math.sin(u * Math.PI) * (u < 1 ? 1 : 0);
    O.head[0] += -fx * 0.32 * lag + fx * 0.3 * fl; O.head[2] += sx * 0.25 * lag - sx * 0.25 * fl;
    O.spine[0] += fx * 0.07 * bo; O.chest[0] += fx * 0.05 * bo;
    if (fx > 0) { O.head[1] += (P.v < 0.5 ? 1 : -1) * 1.05 * g; O.head[0] -= 0.25 * g; O.spine[0] += 0.04 * g; }
    else if (fx < 0) { O.head[0] -= 0.3 * g; O.head[2] += (P.v - 0.5) * 0.9 * g; O.chest[0] -= 0.04 * g; }
    else { O.head[2] += sx * 0.35 * g; O.spine[2] -= sx * 0.1 * g; }
    O.jaw = Math.max(O.jaw, 0.15 + 0.35 * sstep(0, 0.4, T));
    // 다리: 발 고정(IK) → 누운 자세(FK)로 · 지역 회전 [허벅지 x, 허벅지 z, 종아리, 발]
    const lb = K === 'blown' || K === 'tumble' ? sstep(0, 0.55, u) : sstep(0.25, 1, u);
    const leg = {};
    for (const sd of [1, -1]) {
      const vv = (sd > 0) === (P.v < 0.5);
      let L;
      if (quad) L = [-0.35 - 0.2 * (sd === sx ? 1 : 0), 0, 0.6, 0.4];
      else if (fx > 0) L = [-0.14 - (vv ? 0.1 : 0), sd * 0.1, 0.08 + (vv ? 0.22 : 0), 0.9];
      else if (fx < 0) L = vv && P.v > 0.25 ? [-0.65, sd * 0.08, 1.15, 0.15] : [-0.06, sd * 0.16, 0.1, 0.45];
      else L = sd === -sx ? [-0.75, 0, 0.95, 0.4] : [-0.3, 0, 0.5, 0.45];
      if (hu) L = fx > 0 ? [0.42 - (vv ? 0.2 : 0), sd * 0.12, 0.1 + (vv ? 0.35 : 0), 0.5] : fx < 0 ? [0.1 - (vv ? 0.45 : 0), sd * 0.14, 0.1 + (vv ? 0.6 : 0), 0.3] : L;
      if (K === 'blown') L = [L[0] - 0.55 * Math.sin(u * Math.PI), L[1], L[2] + 0.3 * Math.sin(u * Math.PI), L[3]];
      L[2] += 0.12 * fl;
      leg[sd] = L;
    }
    O.dead = { f: lb, leg };
    // 팔 (가슴 기준 손목 자리): 처짐 → (넘어지며) 짚으려 뻗음 / 휘저음 → 땅에 철퍼덕
    const W = (x, y, z) => new THREE.Vector3(x * s, y * s, z * s);
    const a1 = K === 'limp' ? 0 : sstep(0, 0.55, u), a2 = sstep(0.72, 1, u);
    for (const sd of [1, -1]) {
      const hk = sd > 0 ? 'handL' : 'handR', up = (sd > 0) === (P.v < 0.5);
      const st = quad ? this.rp.off[sd].clone() : W(sd * 0.12, -0.5, 0.05);
      let mid, end;
      if (quad) { mid = W(sd * 0.3, -0.1, 0.35); end = W(sd * 0.2, -0.25, 0.42); }
      else if (fx > 0) { mid = W(sd * 0.3, -0.12, 0.5); end = up ? W(sd * 0.36, 0.3, 0.17) : W(sd * 0.2, -0.42, 0.1); }
      else if (fx < 0) { mid = W(sd * 0.42, 0.22, 0.3); end = W(sd * 0.55, up ? 0.3 : 0.05, -0.1); }
      else if (sd === sx) { mid = W(sd * 0.5, -0.15, 0.25); end = W(sd * 0.08, 0.12, 0.42); }
      else { mid = W(sd * 0.3, 0.2, 0.3); end = W(-sd * 0.02, -0.22, 0.4); }
      const off = st.lerp(mid, a1).lerp(end, a2);
      off.z -= 0.06 * s * fl; off.y += 0.05 * s * fl;
      O[hk] = { off, pole: new THREE.Vector3(sd, fx < 0 ? -0.2 : 0, -0.6), hand: 0.3 + 0.3 * g };
    }
  }

  // 쓰러질 때 다리: 발 고정(IK) 자세에서 누운 자세(엉덩이 기준 지역 회전)로 서서히
  deadLeg(D, side, th, ca, ft) {
    const f = sstep(0, 1, D.f), L = D.leg[side], q1 = this.bone[th].quaternion.clone(), q2 = this.bone[ca].quaternion.clone(), q3 = this.bone[ft].quaternion.clone();
    _e.set(L[0], 0, L[1], 'YXZ'); this.setLocal(th, q1.slerp(_q.setFromEuler(_e), f));
    _e.set(L[2], 0, 0, 'YXZ'); this.setLocal(ca, q2.slerp(_q.setFromEuler(_e), f));
    _e.set(L[3], 0, 0, 'YXZ'); this.setLocal(ft, q3.slerp(_q.setFromEuler(_e), f));
  }

  // 피격 반응 (어느 동작 위에나 더함): 맞은 쪽으로 몸이 젖혀졌다 돌아옴
  flinch(O, sc = 1) {
    const T = this.hitT; if (T > 0.8) return;
    const k = this.hitK * (T < 0.06 ? T / 0.06 : Math.exp(-(T - 0.06) * (this.hitK > 1.3 ? 4.5 : 7)));
    const back = this.hitDir.z, side = this.hitDir.x;               // 총알 진행 방향 (+z 면 뒤에서 맞음 → 앞으로 꺾임)
    O.spine[0] += 0.22 * k * back; O.chest[0] += 0.18 * k * back; O.head[0] += 0.25 * k * back;
    O.spine[2] -= 0.18 * k * side; O.chest[1] += 0.2 * k * side; O.head[2] -= 0.2 * k * side;
    O.root.addScaledVector(this.hitDir, 0.05 * k * sc); O.root.y -= 0.03 * k * sc;
    for (const [H, m] of [[O.handL, 0.1], [O.handR, 0.06]]) if (H && !H.abs) { H.off = (H.off || this.rp.off[H === O.handL ? 1 : -1]).clone(); H.off.y -= m * k * sc; }
    O.jaw += 0.2 * k;
  }

  apply(O) {
    const I = this.info;
    // 몸통
    this.bone.hips.position.copy(I.hips.from).add(O.root);
    this.setEuler('hips', ...O.hips); this.setEuler('spine', ...O.spine); this.setEuler('chest', ...O.chest);
    this.setEuler('neck', ...O.neck); this.setEuler('head', ...O.head);
    this.setEuler('jaw', clamp(O.jaw, 0, 0.6), 0, 0);
    // 다리
    for (const [side, th, ca, ft] of [[1, 'thighL', 'calfL', 'footL'], [-1, 'thighR', 'calfR', 'footR']]) {
      this.setLocal(th, IDQ);
      const F = O[ft];
      // 무릎은 앞쪽(살짝 바깥)으로
      this.ik(th, ca, F.p, _v3.set(side * 0.15, 0, 1).applyQuaternion(this.Q.hips).setY(0).normalize());
      _e.set(F.pitch, F.yaw, 0, 'YXZ'); this.orient(ft, _q.setFromEuler(_e));
      if (O.dead && O.dead.f > 0.001) this.deadLeg(O.dead, side, th, ca, ft);
    }
    // 팔: 어깨 기준 손목 목표 (가슴 회전을 따라감)
    for (const [side, ua, fa, hd, H] of [[1, 'uarmL', 'farmL', 'handL', O.handL], [-1, 'uarmR', 'farmR', 'handR', O.handR]]) {
      this.setLocal(ua, IDQ);
      const off = H ? H.off : new THREE.Vector3(side * 0.12, -0.5, 0.05);
      const T = off.clone().applyQuaternion(this.Q.chest).add(this.P[ua]);
      const pole = (H ? H.pole : new THREE.Vector3(side * 0.3, 0, -1)).clone().applyQuaternion(this.Q.chest);
      this.ik(ua, fa, T, pole);
      this.setEuler(hd, H?.hand ?? 0.2 + 0.1 * Math.sin(this.t * 2 + side), 0, 0);
    }
  }

  // ═════ 헌터 · 브루저 · 차저 · 기가 (디자인 자세가 기본 자세) ═════
  //   발·손 목표는 모델 좌표 (사람 단위 × 크기), 몸통 각도는 디자인 자세에서 더하는 값
  poseG() {
    const t = this.t, sd = this.seed, st = this.state, T = this.stateT, s = this.s, K = this.kind;
    const O = {
      root: new THREE.Vector3(), hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], jaw: 0,
      footL: { p: this.st.footL.clone(), pitch: this.rp.footPitch }, footR: { p: this.st.footR.clone(), pitch: this.rp.footPitch },
      handL: this.st.handL ? { abs: this.st.handL.clone() } : null, handR: this.st.handR ? { abs: this.st.handR.clone() } : null,
    };
    // 숨쉬기 · 흔들림
    const br = Math.sin(t * (K === 'giga' || K === 'citadel' ? 0.7 : 1.4) + sd);
    O.chest[0] += 0.03 * br; O.root.y += 0.008 * s * br; O.head[2] += 0.06 * Math.sin(t * 0.8 + sd * 2); O.head[1] += 0.12 * Math.sin(t * 0.37 + sd);
    O.jaw = 0.05 * Math.max(0, Math.sin(t * 1.9 + sd));
    if (K === 'hunter') { O.hips[0] += 0.35; O.chest[0] += 0.12; O.head[0] -= 0.35; O.root.y -= 0.1 * s; }   // 헌터: 늘 몸을 낮춤
    if (st === 'walk') this['walk_' + K](O, this.phase);
    else if (st === 'guard') { this['walk_' + K](O, this.phase); this.guardG(O, T); }
    else if (st === 'attack') this['atk_' + K](O, T);
    else if (st === 'stun') this.stunG(O, T);
    if (st === 'dead') this.deathG(O, T);
    this.flinch(O, s);
    this.applyG(O);
  }
  // 한 발(손)의 걸음 위치: base 에서 앞뒤로 (디딤 동안 뒤로 밀림)
  gait(base, ph, duty, stride, lift) {
    const p = ((ph % 1) + 1) % 1, sw = stride * duty, v = base.clone();
    if (p < duty) { v.z += lerp(sw / 2, -sw / 2, p / duty); return { p: v, st: true, u: p / duty }; }
    const u = (p - duty) / (1 - duty);
    v.z += lerp(-sw / 2, sw / 2, sstep(0, 1, u)); v.y += Math.sin(u * Math.PI) * lift;
    return { p: v, st: false, u };
  }
  stride() { return Math.max(0.2, this.speed) / gaitFreq(this.kind, this.speed); }

  // 헌터: 네 발로 달림 (빠를수록 디딤이 짧은 질주)
  walk_hunter(O, ph) {
    const s = this.s, v = this.speed, run = clamp(v / 6, 0, 1), duty = lerp(0.62, 0.34, run), L = this.stride(), a = ph * Math.PI * 2;
    const fl = this.gait(this.st.footL, ph, duty, L, 0.14 * s), fr = this.gait(this.st.footR, ph + 0.12, duty, L, 0.14 * s);
    O.footL = { p: fl.p, pitch: fl.st ? 0.5 : 0.9 }; O.footR = { p: fr.p, pitch: fr.st ? 0.5 : 0.9 };
    const hl = this.gait(this.st.handL, ph + 0.5, duty, L, 0.2 * s), hr = this.gait(this.st.handR, ph + 0.62, duty, L, 0.2 * s);
    O.handL = { abs: hl.p, pole: new THREE.Vector3(0.4, 0.3, -1), hand: hl.st ? -0.5 : 0.3 };
    O.handR = { abs: hr.p, pole: new THREE.Vector3(-0.4, 0.3, -1), hand: hr.st ? -0.5 : 0.3 };
    O.hips[0] += 0.25 + 0.15 * run; O.spine[0] += 0.12 * Math.sin(a) * run; O.chest[0] += 0.1 + 0.08 * Math.sin(a + 1) * run;
    O.head[0] -= 0.25 + 0.2 * run; O.root.y += -0.08 * s + 0.05 * s * Math.sin(a * 2) * (0.4 + run); O.root.z += 0.04 * s * Math.sin(a);
    O.hips[2] += 0.06 * Math.sin(a); O.jaw += 0.25 * run;
  }
  // 헌터 공격: 움츠림 → 도약(몸을 쭉 펴고 두 팔을 앞으로) → 착지하며 할퀴기 (1.2초, 이동은 AI 가)
  atk_hunter(O, T) {
    const s = this.s, c = sstep(0, 0.25, T) * (1 - sstep(0.25, 0.35, T)), air = sstep(0.25, 0.4, T) * (1 - sstep(0.7, 0.85, T)), land = sstep(0.75, 0.9, T) * (1 - sstep(1.0, 1.25, T));
    O.root.y += -0.14 * s * c - 0.1 * s * land; O.hips[0] += 0.3 * c - 0.25 * air + 0.3 * land; O.chest[0] += 0.15 * c - 0.2 * air + 0.2 * land; O.head[0] += -0.3 * c + 0.1 * air - 0.3 * land;
    O.footL.p.z -= 0.45 * s * air; O.footL.p.y += 0.3 * s * air; O.footR.p.z -= 0.5 * s * air; O.footR.p.y += 0.25 * s * air;
    const reach = (side) => ({ off: new THREE.Vector3(side * (0.16 - 0.05 * land), lerp(-0.25, 0.15, air) - 0.35 * land - 0.1 * c, lerp(0.1, 0.62, Math.max(air, land)) - 0.25 * c), pole: new THREE.Vector3(side * 0.8, -0.3, -0.5), hand: -0.3 });
    if (T < 1.25) { O.handL = reach(1); O.handR = reach(-1); if (land > 0) O.handR.off.x += 0.25 * Math.sin((T - 0.8) * 16); }
    O.jaw = Math.max(O.jaw, 0.4 * c + 0.7 * air + 0.5 * land);
  }

  // 하이 워커: 상체를 숙이고 성큼성큼 뛰어옴 (팔은 다리와 엇갈려 크게 흔듦)
  walk_high(O, ph) {
    const s = this.s, v = this.speed, run = clamp((v - 0.8) / 2.6, 0, 1), duty = lerp(0.6, 0.4, run), L = this.stride(), a = ph * Math.PI * 2, c = Math.cos(a);
    const fl = this.gait(this.st.footL, ph, duty, L, (0.06 + 0.09 * run) * s), fr = this.gait(this.st.footR, ph + 0.5, duty, L, (0.06 + 0.09 * run) * s);
    O.footL = { p: fl.p, pitch: fl.st ? this.rp.footPitch : 0.35 * run }; O.footR = { p: fr.p, pitch: fr.st ? this.rp.footPitch : 0.35 * run };
    O.root.y += -0.035 * s * run + 0.03 * s * (0.4 + run) * Math.cos(a * 2); O.root.x += 0.02 * s * Math.sin(a) * (1 - run * 0.5);
    O.hips[0] += 0.1 + 0.14 * run; O.spine[0] += 0.05 + 0.07 * run; O.chest[0] += 0.05 + 0.06 * run; O.head[0] -= 0.12 + 0.16 * run;
    O.hips[1] += 0.12 * Math.sin(a); O.chest[1] -= 0.15 * Math.sin(a); O.hips[2] += 0.05 * Math.sin(a); O.head[1] += 0.06 * Math.sin(a);
    O.jaw += 0.22 * run;
    const A = (0.12 + 0.16 * run) * s;
    O.handL = { off: this.rp.off[1].clone().add(new THREE.Vector3(0.01 * s, (0.04 + 0.16 * Math.max(0, -c)) * s * (0.4 + run), -A * c)), pole: new THREE.Vector3(0.25, 0, -1) };
    O.handR = { off: this.rp.off[-1].clone().add(new THREE.Vector3(-0.01 * s, (0.04 + 0.16 * Math.max(0, c)) * s * (0.4 + run), A * c)), pole: new THREE.Vector3(-0.25, 0, -1) };
  }
  // 하이 워커 공격: 한 팔을 머리 뒤로 젖혔다가 몸을 비틀며 대각선으로 후려침 (1.2초, 0.55초에 충격) · 반대 발을 앞으로 내디딤
  atk_high(O, T) {
    const s = this.s, sd = this.atkSd || 1, wind = sstep(0, 0.4, T) * (1 - sstep(0.42, 0.56, T)), sw = sstep(0.42, 0.6, T) * (1 - sstep(0.8, 1.2, T));
    O.spine[1] += sd * (0.3 * wind - 0.28 * sw); O.chest[1] += sd * (0.15 * wind - 0.12 * sw);
    O.spine[0] += -0.08 * wind + 0.2 * sw; O.chest[0] += -0.06 * wind + 0.12 * sw; O.head[0] += 0.1 * wind - 0.15 * sw;
    O.root.z += -0.04 * s * wind + 0.14 * s * sw; O.root.y += -0.03 * s * sw;
    (sd > 0 ? O.footR : O.footL).p.z += 0.22 * s * Math.max(sw, wind * 0.3);
    const k = sd > 0 ? 'handL' : 'handR', o = sd > 0 ? 'handR' : 'handL', R0 = this.rp.off[sd];
    const W = new THREE.Vector3(sd * 0.3 * s, 0.32 * s, -0.22 * s), E = new THREE.Vector3(-sd * 0.22 * s, -0.32 * s, 0.55 * s);
    O[k] = { off: R0.clone().lerp(W, wind).lerp(E, sw), pole: new THREE.Vector3(sd * 0.9, 0.2, -0.4), hand: -0.3 };
    O[o] = { off: this.rp.off[-sd].clone().add(new THREE.Vector3(0, 0.12 * s * (wind + sw), 0.2 * s * (wind + sw))), pole: new THREE.Vector3(-sd * 0.4, 0, -1) };
    O.jaw = Math.max(O.jaw, 0.35 * wind + 0.55 * sw);
  }

  // 워리어 워커: 어깨를 흔들며 저벅저벅 (하이보다 무겁고 브루저보다 가벼움)
  walk_warrior(O, ph) {
    const s = this.s, run = clamp((this.speed - 0.8) / 2.2, 0, 1), L = this.stride(), a = ph * Math.PI * 2, c = Math.cos(a), duty = lerp(0.62, 0.54, run);
    const fl = this.gait(this.st.footL, ph, duty, L, 0.075 * s), fr = this.gait(this.st.footR, ph + 0.5, duty, L, 0.075 * s);
    O.footL = { p: fl.p, pitch: fl.st ? this.rp.footPitch : 0.2 }; O.footR = { p: fr.p, pitch: fr.st ? this.rp.footPitch : 0.2 };
    O.root.y += -0.03 * s + 0.022 * s * Math.cos(a * 2); O.root.x += 0.032 * s * Math.sin(a);
    O.hips[2] += 0.06 * Math.sin(a); O.hips[1] += 0.12 * Math.sin(a + 0.3); O.chest[1] -= 0.2 * Math.sin(a + 0.3); O.chest[2] -= 0.05 * Math.sin(a);
    O.hips[0] += 0.06 + 0.06 * run; O.spine[0] += 0.05 * run; O.head[0] -= 0.08 + 0.06 * run; O.jaw += 0.12 * run;
    const A = (0.1 + 0.1 * run) * s;
    O.handL = { off: this.rp.off[1].clone().add(new THREE.Vector3(0.02 * s, (0.03 + 0.06 * Math.max(0, -c)) * s, -A * c)), pole: new THREE.Vector3(0.5, 0, -1) };
    O.handR = { off: this.rp.off[-1].clone().add(new THREE.Vector3(-0.02 * s, (0.03 + 0.06 * Math.max(0, c)) * s, A * c)), pole: new THREE.Vector3(-0.5, 0, -1) };
  }
  // 워리어 공격: 허리를 틀어 주먹을 당겼다가 크게 옆으로 후려침 (1.3초, 0.6초에 충격)
  atk_warrior(O, T) {
    const s = this.s, sd = this.atkSd || 1, w = sstep(0, 0.42, T) * (1 - sstep(0.46, 0.6, T)), h = sstep(0.46, 0.64, T) * (1 - sstep(0.85, 1.3, T));
    O.hips[1] += sd * (0.12 * w - 0.14 * h); O.spine[1] += sd * (0.32 * w - 0.34 * h); O.chest[1] += sd * (0.22 * w - 0.26 * h);
    O.spine[0] += -0.05 * w + 0.16 * h; O.chest[0] += 0.08 * h; O.head[1] -= sd * (0.35 * w - 0.4 * h); O.head[0] -= 0.1 * h;
    O.root.z += -0.05 * s * w + 0.12 * s * h; O.root.y -= 0.035 * s * Math.max(w, h);
    (sd > 0 ? O.footR : O.footL).p.z += 0.18 * s * Math.max(h, w * 0.4); (sd > 0 ? O.footL : O.footR).p.z -= 0.08 * s * w;
    const k = sd > 0 ? 'handL' : 'handR', o = sd > 0 ? 'handR' : 'handL', R0 = this.rp.off[sd];
    O[k] = { off: R0.clone().lerp(new THREE.Vector3(sd * 0.42 * s, -0.12 * s, -0.24 * s), w).lerp(new THREE.Vector3(-sd * 0.2 * s, -0.1 * s, 0.56 * s), h), pole: new THREE.Vector3(sd, 0.35, -0.3), hand: -0.2 };
    O[o] = { off: this.rp.off[-sd].clone().lerp(new THREE.Vector3(-sd * 0.02 * s, -0.12 * s, 0.34 * s), Math.max(w, h * 0.6)), pole: new THREE.Vector3(-sd * 0.8, -0.3, -0.6) };
    O.jaw = Math.max(O.jaw, 0.25 * w + 0.6 * h);
  }

  // 대시 워커: 평소엔 웅크리고 어기적, 돌진할 땐 한쪽 어깨를 앞세우고 몸을 낮춰 달림
  walk_dash(O, ph) {
    const s = this.s, v = this.speed, run = clamp((v - 2.6) / 4, 0, 1), L = this.stride(), a = ph * Math.PI * 2, c = Math.cos(a), duty = lerp(0.62, 0.38, run);
    const fl = this.gait(this.st.footL, ph, duty, L, (0.05 + 0.13 * run) * s), fr = this.gait(this.st.footR, ph + 0.5, duty, L, (0.05 + 0.13 * run) * s);
    O.footL = { p: fl.p, pitch: fl.st ? this.rp.footPitch : 0.5 * run + 0.1 }; O.footR = { p: fr.p, pitch: fr.st ? this.rp.footPitch : 0.5 * run + 0.1 };
    O.root.y += -0.02 * s - 0.05 * s * run + (0.02 + 0.03 * run) * s * Math.cos(a * 2); O.root.x += 0.03 * s * Math.sin(a) * (1 - run * 0.6);
    O.hips[2] += 0.08 * Math.sin(a) * (1 - run * 0.6); O.hips[1] += 0.12 * Math.sin(a) + 0.18 * run; O.chest[1] += -0.14 * Math.sin(a) + 0.3 * run;
    O.hips[0] += 0.12 * run; O.spine[0] += 0.06 + 0.1 * run; O.chest[0] += 0.12 * run; O.head[0] += -0.05 + 0.12 * run; O.head[1] -= 0.35 * run; O.jaw += 0.3 * run;
    const A = 0.09 * s * (1 - run * 0.3), tk = new THREE.Vector3(-0.1 * s, 0.14 * s, 0.16 * s);   // 돌진: 앞세운 팔은 접어 가슴에, 뒷팔은 뒤로
    O.handL = { off: this.rp.off[1].clone().add(new THREE.Vector3(0, 0.02 * s, -A * c - 0.34 * s * run)), pole: new THREE.Vector3(0.6, 0.2, -1) };
    O.handR = { off: this.rp.off[-1].clone().add(new THREE.Vector3(0, 0.02 * s, A * c)).add(tk.multiplyScalar(run)), pole: new THREE.Vector3(-0.8, 0, -0.6) };
  }
  // 대시 공격: 머리를 뒤로 뺐다가 이마 뿔판으로 들이받음 (1.15초, 0.5초에 충격)
  atk_dash(O, T) {
    const s = this.s, w = sstep(0, 0.34, T) * (1 - sstep(0.36, 0.5, T)), b = sstep(0.36, 0.52, T) * (1 - sstep(0.7, 1.15, T));
    O.spine[0] += -0.3 * w + 0.32 * b; O.chest[0] += -0.2 * w + 0.18 * b; O.neck[0] += -0.15 * w + 0.2 * b; O.head[0] += -0.1 * w + 0.35 * b;
    O.root.z += -0.08 * s * w + 0.2 * s * b; O.root.y += -0.05 * s * w - 0.02 * s * b; O.footL.p.z += 0.2 * s * b; O.footR.p.z -= 0.05 * s * w;
    for (const [k, sd] of [['handL', 1], ['handR', -1]]) O[k] = { off: this.rp.off[sd].clone().lerp(new THREE.Vector3(sd * 0.3 * s, -0.32 * s, -0.22 * s), Math.max(w, b)), pole: new THREE.Vector3(sd, 0.2, -0.7) };
    O.jaw = Math.max(O.jaw, 0.6 * w + 0.3 * b);
  }

  // 브루저: 무겁게 쿵쿵 (몸을 좌우로 크게 흔듦), 몽둥이 팔은 축 늘어져 흔들림
  walk_bruiser(O, ph) {
    const s = this.s, L = this.stride(), a = ph * Math.PI * 2;
    const fl = this.gait(this.st.footL, ph, 0.62, L, 0.1 * s), fr = this.gait(this.st.footR, ph + 0.5, 0.62, L, 0.1 * s);
    O.footL.p = fl.p; O.footR.p = fr.p; O.footL.pitch = fl.st ? this.rp.footPitch : 0.1; O.footR.pitch = fr.st ? this.rp.footPitch : 0.1;
    O.root.y += -0.05 * s + 0.03 * s * Math.cos(a * 2); O.root.x += 0.05 * s * Math.sin(a);
    O.hips[2] += 0.09 * Math.sin(a); O.hips[1] += 0.12 * Math.sin(a + 0.5); O.spine[1] -= 0.1 * Math.sin(a + 0.5); O.chest[2] -= 0.07 * Math.sin(a);
    O.hips[0] += 0.08; O.head[0] -= 0.08;
    O.handL = { off: this.rp.off[1].clone().add(new THREE.Vector3(0, 0.03 * s * Math.cos(a), 0.14 * s * Math.sin(a + Math.PI))) };
    O.handR = { off: this.rp.off[-1].clone().add(new THREE.Vector3(-0.03 * s, 0.04 * s * Math.cos(a), 0.12 * s * Math.sin(a))) };
  }
  // 브루저 공격: 몽둥이 팔을 머리 위로 → 앞 땅을 내려찍음 (1.6초, 0.72초에 충격)
  atk_bruiser(O, T) {
    const s = this.s, up = sstep(0, 0.55, T) * (1 - sstep(0.6, 0.72, T)), down = sstep(0.6, 0.72, T) * (1 - sstep(1.05, 1.6, T));
    O.spine[0] += -0.3 * up + 0.5 * down; O.chest[0] += -0.15 * up + 0.25 * down; O.head[0] += 0.2 * up - 0.4 * down; O.spine[1] += 0.25 * up - 0.1 * down;
    O.root.y += -0.06 * s * up - 0.14 * s * down; O.root.z += 0.08 * s * down;
    O.footL.p.z += 0.12 * s * Math.max(up, down);
    const H = this.st.footR.clone();
    if (up > 0.001 || down > 0.001) {
      const hi = new THREE.Vector3(-0.2 * s, 0.6 * s, 0.05 * s), lo = new THREE.Vector3(-0.08 * s, -0.95 * s, 0.6 * s);
      O.handR = { off: this.rp.off[-1].clone().lerp(hi, up).lerp(lo, down), pole: new THREE.Vector3(-1, 0.2, -0.3) };
      O.handL = { off: this.rp.off[1].clone().lerp(new THREE.Vector3(0.18 * s, 0.35 * s, 0.1 * s), up).lerp(new THREE.Vector3(0.12 * s, -0.8 * s, 0.5 * s), down) };
    }
    void H;
    O.jaw = Math.max(O.jaw, 0.5 * up + 0.3 * down);
  }

  // 차저: 주먹으로 땅을 짚고 걸음 (빠르면 돌진 질주: 머리 숙이고 크게 뛰어오름)
  walk_charger(O, ph) {
    const s = this.s, v = this.speed, run = clamp((v - 3) / 9, 0, 1), duty = lerp(0.66, 0.36, run), L = this.stride(), a = ph * Math.PI * 2;
    const off = run > 0.5 ? [0, 0.08, 0.45, 0.55] : [0, 0.5, 0.25, 0.75];
    const fl = this.gait(this.st.footL, ph + off[0], duty, L, (0.08 + 0.1 * run) * s), fr = this.gait(this.st.footR, ph + off[1], duty, L, (0.08 + 0.1 * run) * s);
    O.footL.p = fl.p; O.footR.p = fr.p;
    const hl = this.gait(this.st.handL, ph + off[2], duty, L, (0.14 + 0.18 * run) * s), hr = this.gait(this.st.handR, ph + off[3], duty, L, (0.14 + 0.18 * run) * s);
    O.handL = { abs: hl.p, pole: new THREE.Vector3(0.5, 0, -1) }; O.handR = { abs: hr.p, pole: new THREE.Vector3(-0.5, 0, -1) };
    O.root.y += 0.03 * s * Math.cos(a * 2) * (1 + 2 * run) - 0.04 * s * run; O.root.x += 0.03 * s * Math.sin(a) * (1 - run);
    O.hips[2] += 0.05 * Math.sin(a); O.chest[1] += 0.08 * Math.sin(a) * (1 - run); O.chest[2] += 0.06 * Math.sin(a + 1);
    O.spine[0] += 0.1 * run * Math.sin(a); O.chest[0] += 0.12 * run; O.head[0] += 0.15 * run; O.jaw += 0.4 * run;
  }
  // 차저 공격(가까이): 두 주먹을 들어 땅을 내려침 (1.4초, 0.62초에 충격)
  atk_charger(O, T) {
    const s = this.s, up = sstep(0, 0.48, T) * (1 - sstep(0.5, 0.62, T)), down = sstep(0.5, 0.62, T) * (1 - sstep(0.95, 1.4, T));
    O.spine[0] += -0.35 * up + 0.12 * down; O.chest[0] += -0.2 * up + 0.1 * down; O.head[0] += 0.15 * up - 0.1 * down;
    O.root.y += 0.1 * s * up - 0.08 * s * down; O.root.z += -0.05 * s * up + 0.1 * s * down;
    for (const [k, H0] of [['handL', this.st.handL], ['handR', this.st.handR]]) {
      const p = H0.clone(); p.y += 0.75 * s * up; p.z += -0.05 * s * up + 0.35 * s * down; p.x *= 1 - 0.25 * up;
      O[k].abs = p; O[k].pole = new THREE.Vector3(k === 'handL' ? 1 : -1, 0, -1);
    }
    O.jaw = Math.max(O.jaw, 0.5 * up + 0.8 * down);
  }
  // 차저: 벽에 부딪혀 멍함 (2.4초) · 다른 종류는 휘청
  stunG(O, T) {
    if (this.kind === 'citadel') return this.stunBoss(O, T);
    const s = this.s, k = Math.exp(-T * 0.8) * (1 - Math.exp(-T * 10));
    O.hips[2] += 0.12 * k * Math.sin(T * 4.5); O.chest[2] += 0.1 * k * Math.sin(T * 4.5 + 1); O.head[1] += 0.5 * k * Math.sin(T * 7); O.head[0] += 0.25 * k;
    O.root.y -= 0.06 * s * k; O.root.z -= 0.08 * s * k * (1 - sstep(0, 0.4, T)); O.jaw += 0.4 * k;
  }

  // 기가: 아주 느리고 무거운 걸음, 긴 팔이 늘어져 흔들림
  walk_giga(O, ph) {
    const s = this.s, L = this.stride(), a = ph * Math.PI * 2;
    const fl = this.gait(this.st.footL, ph, 0.64, L, 0.09 * s), fr = this.gait(this.st.footR, ph + 0.5, 0.64, L, 0.09 * s);
    O.footL.p = fl.p; O.footR.p = fr.p; O.footL.pitch = fl.st ? this.rp.footPitch : 0.15; O.footR.pitch = fr.st ? this.rp.footPitch : 0.15;
    O.root.y += -0.03 * s + 0.018 * s * Math.cos(a * 2); O.root.x += 0.035 * s * Math.sin(a);
    O.hips[2] += 0.06 * Math.sin(a); O.hips[1] += 0.08 * Math.sin(a + 0.4); O.spine[1] -= 0.06 * Math.sin(a + 0.4); O.chest[2] -= 0.05 * Math.sin(a);
    O.chest[0] += 0.05; O.head[0] -= 0.05;
    O.handL = { off: this.rp.off[1].clone().add(new THREE.Vector3(0, 0, 0.1 * s * Math.sin(a + Math.PI))) };
    O.handR = { off: this.rp.off[-1].clone().add(new THREE.Vector3(0, 0, 0.1 * s * Math.sin(a))) };
  }
  // 기가 공격: alt 'sweep' 오른팔로 앞을 크게 쓸기 (2.2초, 0.8~1.15초 판정) · 'stomp' 왼발 들어 내려찍기 (2초, 0.92초 충격)
  atk_giga(O, T) {
    const s = this.s;
    if (this.alt === 'throwL' || this.alt === 'throwR') return this.throwG(O, T, this.alt === 'throwL' ? 1 : -1);
    if (this.alt === 'stomp') {
      const up = sstep(0, 0.8, T) * (1 - sstep(0.82, 0.92, T)), down = sstep(0.82, 0.92, T) * (1 - sstep(1.3, 2.0, T));
      O.footL.p.y += 0.3 * s * up; O.footL.p.z += 0.12 * s * Math.max(up, down); O.footL.pitch = lerp(this.rp.footPitch, 0.1, up);
      O.spine[0] += -0.12 * up + 0.15 * down; O.hips[2] -= 0.08 * up; O.root.x -= 0.04 * s * up; O.root.y += -0.05 * s * down;
      O.handL = { off: this.rp.off[1].clone().add(new THREE.Vector3(0.1 * s * up, 0.25 * s * up, 0)) };
      O.handR = { off: this.rp.off[-1].clone().add(new THREE.Vector3(-0.1 * s * up, 0.25 * s * up, 0)) };
      O.jaw = Math.max(O.jaw, 0.6 * down + 0.3 * up);
      return;
    }
    const w = sstep(0, 0.7, T), sw = sstep(0.75, 1.2, T), back = 1 - sstep(1.4, 2.2, T);
    // 팔이 그리는 호: 오른쪽 뒤 → 앞 → 왼쪽 (모델 좌표, 허리 높이)
    const ang = lerp(lerp(0, -2.2, w), 1.1, sw), rr = 0.7 * s;
    const hand = new THREE.Vector3(Math.sin(ang) * rr, (0.85 - 0.2 * Math.sin(sw * Math.PI)) * s, Math.cos(ang) * rr);
    const rest = this.rp.off[-1].clone().add(this.info.uarmR.from);
    O.handR = { abs: rest.clone().lerp(hand, back * Math.max(w, sw)), pole: new THREE.Vector3(-0.6, 0.6, -0.5) };
    O.chest[1] += back * lerp(lerp(0, -0.45, w), 0.5, sw); O.spine[1] += back * lerp(lerp(0, -0.2, w), 0.25, sw);
    O.spine[0] += 0.15 * back * Math.sin(sw * Math.PI); O.root.y -= 0.05 * s * back * Math.max(w, sw);
    O.jaw = Math.max(O.jaw, 0.5 * back * w);
  }

  // 기가 던지기 (2.6초): 몸을 숙여 잔해를 움켜쥠(0.75초에 손에 붙음) → 머리 뒤로 치켜듦 → 1.72초에 던짐 → 원위치
  throwG(O, T, sd) {
    const s = this.s, I = this.info, sh = I[sd > 0 ? 'uarmL' : 'uarmR'].from, osh = I[sd > 0 ? 'uarmR' : 'uarmL'].from;
    const dn = sstep(0, 0.7, T) * (1 - sstep(0.85, 1.35, T)), up = sstep(0.85, 1.45, T) * (1 - sstep(1.55, 1.72, T)), th = sstep(1.55, 1.72, T) * (1 - sstep(2.0, 2.6, T));
    const W = (x, y, z) => new THREE.Vector3(x * s, y * s, z * s);
    const rest = this.rp.off[sd].clone().add(sh);
    const hand = rest.clone().lerp(W(sd * 0.42, 0.3, 0.72), dn).lerp(sh.clone().add(W(sd * 0.12, 0.5, -0.28)), up).lerp(sh.clone().add(W(-sd * 0.05, 0.05, 0.62)), th);
    O[sd > 0 ? 'handL' : 'handR'] = { abs: hand, pole: new THREE.Vector3(sd, -0.4, -0.6), hand: -0.5 * Math.max(dn, up) };
    const orest = this.rp.off[-sd].clone().add(osh);
    O[sd > 0 ? 'handR' : 'handL'] = { abs: orest.add(W(0, 0.12 * up - 0.1 * dn, 0.2 * dn + 0.25 * th)), pole: new THREE.Vector3(-sd, -0.3, -0.6) };
    O.hips[0] += 0.38 * dn - 0.05 * up + 0.1 * th; O.spine[0] += 0.42 * dn - 0.22 * up + 0.4 * th; O.chest[0] += 0.22 * dn - 0.12 * up + 0.2 * th;
    O.chest[1] += sd * (0.35 * up - 0.45 * th); O.spine[1] += sd * (0.15 * up - 0.25 * th); O.hips[1] += sd * (0.08 * up - 0.12 * th);
    O.root.y -= 0.2 * s * dn + 0.05 * s * th; O.root.z += 0.08 * s * th;
    O.head[0] += 0.25 * dn - 0.2 * up + 0.1 * th;
    const fk = sd > 0 ? 'footR' : 'footL'; O[fk].p.z += 0.18 * s * Math.max(up, th);
    O.jaw = Math.max(O.jaw, 0.3 * up + 0.7 * th);
  }

  // ───── 시타델 워커 (보스) ─────
  //   걷기: 온몸으로 쿵쿵 (어깨를 크게 흔듦) · 돌진: 투구를 앞세우고 몸을 낮춰 두 팔을 저으며 달림
  walk_citadel(O, ph) {
    const s = this.s, v = this.speed, run = clamp((v - 4) / 10, 0, 1), duty = lerp(0.64, 0.4, run), L = this.stride(), a = ph * Math.PI * 2, c = Math.cos(a);
    const fl = this.gait(this.st.footL, ph, duty, L, (0.09 + 0.12 * run) * s), fr = this.gait(this.st.footR, ph + 0.5, duty, L, (0.09 + 0.12 * run) * s);
    O.footL.p = fl.p; O.footR.p = fr.p; O.footL.pitch = fl.st ? this.rp.footPitch : 0.2 + 0.5 * run; O.footR.pitch = fr.st ? this.rp.footPitch : 0.2 + 0.5 * run;
    O.root.y += -0.05 * s - 0.1 * s * run + (0.02 + 0.03 * run) * s * Math.cos(a * 2); O.root.x += 0.05 * s * Math.sin(a) * (1 - run * 0.6);
    O.hips[2] += 0.07 * Math.sin(a) * (1 - run * 0.5); O.hips[1] += 0.12 * Math.sin(a + 0.4); O.spine[1] -= 0.1 * Math.sin(a + 0.4); O.chest[1] -= 0.12 * Math.sin(a + 0.3); O.chest[2] -= 0.07 * Math.sin(a) * (1 - run * 0.5);
    O.hips[0] += 0.05 + 0.22 * run; O.spine[0] += 0.24 * run; O.chest[0] += 0.05 + 0.16 * run; O.neck[0] += 0.04 - 0.1 * run; O.head[0] += -0.05 - 0.12 * run; O.jaw += 0.2 * run;
    const A = (0.13 + 0.24 * run) * s;
    O.handL = { off: this.rp.off[1].clone().add(new THREE.Vector3(0.03 * s, (0.04 + 0.26 * run * Math.max(0, -c)) * s, -A * c - 0.05 * s * run)), pole: new THREE.Vector3(0.7, 0.1, -1), hand: -0.15 };
    O.handR = { off: this.rp.off[-1].clone().add(new THREE.Vector3(-0.03 * s, (0.04 + 0.26 * run * Math.max(0, c)) * s, A * c - 0.05 * s * run)), pole: new THREE.Vector3(-0.7, 0.1, -1), hand: -0.15 };
  }
  //   alt: 'slam' 두 주먹 내려찍기(2.6초, 1.2초 충격 → 충격파) · 'stomp' 발 구르기(2초, 0.9초) · 'sweep' 팔 휘두르기(2.2초, 0.8~1.15초)
  //        'brace' 돌진 준비(1.4초) · 'roar' 포효(3.2초) · 'rise' 땅을 뚫고 올라옴(5초)
  atk_citadel(O, T) {
    const s = this.s, I = this.info, W = (x, y, z) => new THREE.Vector3(x * s, y * s, z * s), alt = this.alt;
    const rest = (sd) => this.rp.off[sd].clone().add(I[sd > 0 ? 'uarmL' : 'uarmR'].from), HK = [['handL', 1], ['handR', -1]];
    if (alt === 'stomp') {
      const up = sstep(0, 0.76, T) * (1 - sstep(0.8, 0.9, T)), down = sstep(0.8, 0.9, T) * (1 - sstep(1.3, 2.0, T));
      O.footL.p.y += 0.34 * s * up; O.footL.p.z += 0.2 * s * Math.max(up, down); O.footL.pitch = lerp(this.rp.footPitch, 0.1, up);
      O.spine[0] += -0.14 * up + 0.22 * down; O.hips[2] -= 0.1 * up; O.root.x -= 0.06 * s * up; O.root.y -= 0.08 * s * down;
      for (const [k, sd] of HK) O[k] = { off: this.rp.off[sd].clone().add(W(sd * 0.14 * up, 0.26 * up, 0.1 * down)), pole: new THREE.Vector3(sd, 0.2, -0.8) };
      O.jaw = Math.max(O.jaw, 0.6 * down + 0.3 * up); return;
    }
    if (alt === 'brace') {
      const k = sstep(0, 0.45, T), sc = Math.sin(clamp((T - 0.35) / 0.42, 0, 2) * Math.PI);
      O.root.y -= 0.17 * s * k; O.root.z -= 0.1 * s * k; O.hips[0] += 0.24 * k; O.spine[0] += 0.26 * k; O.chest[0] += 0.14 * k; O.head[0] -= 0.2 * k; O.head[2] += 0.05 * Math.sin(T * 30) * k;
      O.footL.p.z += 0.14 * s * k; O.footR.p.z -= (0.26 + 0.12 * sc) * s * k; O.footR.p.y += 0.07 * s * Math.max(0, sc) * k; O.footR.pitch += 0.35 * k;
      for (const [h, sd] of HK) O[h] = { off: this.rp.off[sd].clone().lerp(W(sd * 0.34, -0.62, -0.32), k), pole: new THREE.Vector3(sd, 0.4, -0.6) };
      O.jaw = Math.max(O.jaw, 0.45 * k); return;
    }
    if (alt === 'roar' || alt === 'rise') {
      const T0 = alt === 'rise' ? 3.3 : 0, t = T - T0, len = alt === 'rise' ? 1.7 : 3.2;
      const k = sstep(0, 0.55, t) * (1 - sstep(len - 0.6, len, t)), j = Math.sin(this.t * 41) * 0.022 * k;
      if (alt === 'rise') {   // 두 주먹이 먼저 땅을 뚫고 나와 짚고, 몸을 끌어올림
        const u = sstep(0.7, 3.2, T), dep = 1.8 * s * (1 - u), hv = Math.sin(u * Math.PI);
        O.root.y -= dep; O.footL.p.y -= dep; O.footR.p.y -= dep; O.root.z -= 0.25 * s * hv; O.hips[0] += 0.3 * hv; O.spine[0] += 0.35 * hv; O.chest[0] += 0.2 * hv; O.head[0] -= 0.45 * hv; O.chest[2] += 0.12 * Math.sin(u * 9) * hv; O.jaw += 0.35 * hv;
        const rel = sstep(2.9, 3.5, T); for (const [h, sd] of HK) { const pop = sstep(sd > 0 ? 0 : 0.35, sd > 0 ? 0.3 : 0.65, T); O[h] = { abs: W(sd * 0.72, lerp(-0.6, 0.2, pop), 0.42).lerp(rest(sd), rel), pole: new THREE.Vector3(sd, 0.6, -0.5), hand: -0.5 * (1 - rel) }; }
      }
      O.hips[0] -= 0.06 * k; O.spine[0] -= 0.2 * k; O.chest[0] -= 0.24 * k; O.neck[0] -= 0.14 * k; O.head[0] -= 0.3 * k; O.head[1] *= 1 - k; O.head[2] += j * 2; O.chest[2] += j; O.root.y -= 0.05 * s * k;
      if (k > 0.001) for (const [h, sd] of HK) { const b = O[h]?.abs ? O[h].abs.clone() : rest(sd); O[h] = { abs: b.lerp(W(sd * (1.12 + j), 0.92 + j, 0.22), k), pole: new THREE.Vector3(sd * 0.5, -0.2, -1), hand: -0.4 * k }; }
      O.footL.p.x += 0.05 * s * k; O.footR.p.x -= 0.05 * s * k; O.jaw = Math.max(O.jaw, 0.68 * k + j); return;
    }
    if (alt === 'sweep') {
      const w = sstep(0, 0.7, T), sw = sstep(0.75, 1.2, T), back = 1 - sstep(1.4, 2.2, T), ang = lerp(lerp(0, -2.1, w), 1.2, sw), rr = 0.86 * s;
      const hand = new THREE.Vector3(Math.sin(ang) * rr, (0.8 - 0.35 * Math.sin(sw * Math.PI)) * s, Math.cos(ang) * rr);
      O.handR = { abs: rest(-1).lerp(hand, back * Math.max(w, sw)), pole: new THREE.Vector3(-0.6, 0.6, -0.5) };
      O.chest[1] += back * lerp(lerp(0, -0.5, w), 0.55, sw); O.spine[1] += back * lerp(lerp(0, -0.25, w), 0.3, sw); O.hips[1] += back * lerp(lerp(0, -0.1, w), 0.15, sw);
      O.spine[0] += 0.25 * back * Math.sin(sw * Math.PI); O.root.y -= 0.09 * s * back * Math.max(w, sw); O.footL.p.z += 0.12 * s * back * w; O.jaw = Math.max(O.jaw, 0.5 * back * w); return;
    }
    // slam
    const up = sstep(0, 0.95, T) * (1 - sstep(1.04, 1.2, T)), dn = sstep(1.04, 1.2, T) * (1 - sstep(1.75, 2.6, T));
    for (const [k, sd] of HK) O[k] = { abs: rest(sd).lerp(W(sd * 0.2, 2.12, 0.0), up).lerp(W(sd * 0.27, 0.3, 0.98), dn), pole: new THREE.Vector3(sd, 0.3 * up, -0.5), hand: -0.35 * dn };
    O.hips[0] += -0.06 * up + 0.42 * dn; O.spine[0] += -0.24 * up + 0.42 * dn; O.chest[0] += -0.2 * up + 0.26 * dn; O.neck[0] -= 0.1 * dn; O.head[0] += 0.05 * up - 0.42 * dn;
    O.root.y += 0.03 * s * up - 0.24 * s * dn; O.root.z += -0.06 * s * up + 0.02 * s * dn; O.footR.p.z -= 0.16 * s * Math.max(up * 0.5, dn); O.footL.p.z += 0.12 * s * Math.max(up * 0.6, dn);
    O.jaw = Math.max(O.jaw, 0.4 * up + 0.65 * dn);
  }
  //   장갑이 깨짐: 휘청(2초) · alt 'kneel' 다리 장갑이 깨지거나 머리를 크게 맞음: 한쪽 무릎을 꿇고 주먹으로 버팀(4.4초)
  stunBoss(O, T) {
    const s = this.s, I = this.info, W = (x, y, z) => new THREE.Vector3(x * s, y * s, z * s);
    if (this.alt === 'kneel') {
      const k = sstep(0, 0.5, T) * (1 - sstep(3.5, 4.4, T)), br = Math.sin(T * 5) * k;
      O.root.y -= 0.3 * s * k; O.root.z += 0.05 * s * k; O.footL.p.z += 0.26 * s * k; O.footR.p.z -= 0.34 * s * k; O.footR.pitch = lerp(O.footR.pitch, 1.2, k); O.footR.p.y += 0.05 * s * k;
      O.hips[0] += 0.26 * k; O.spine[0] += 0.22 * k + 0.03 * br; O.chest[0] += 0.12 * k; O.chest[2] -= 0.08 * k; O.head[0] += 0.18 * k + 0.05 * br;
      const r = this.rp.off[-1].clone().add(I.uarmR.from); O.handR = { abs: r.lerp(W(-0.5, 0.24, 0.72), k), pole: new THREE.Vector3(-1, 0.3, -0.4), hand: -0.4 * k };
      O.handL = { off: this.rp.off[1].clone().add(W(0.05 * k, 0.12 * k, 0.12 * k)) }; O.jaw += 0.35 * k + 0.1 * br; return;
    }
    const k = sstep(0, 0.12, T) * (1 - sstep(0.9, 2.0, T)), w = Math.sin(T * 6) * k;
    O.spine[0] -= 0.3 * k; O.chest[0] -= 0.22 * k; O.head[0] -= 0.25 * k; O.chest[2] += 0.12 * w; O.hips[2] += 0.08 * w; O.root.z -= 0.14 * s * k; O.root.y -= 0.07 * s * k; O.footR.p.z -= 0.26 * s * k; O.jaw += 0.5 * k;
    for (const [h, sd] of [['handL', 1], ['handR', -1]]) O[h] = { off: this.rp.off[sd].clone().add(W(sd * 0.2 * k, 0.3 * k, 0.1 * w * sd)), pole: new THREE.Vector3(sd, 0, -0.8) };
  }

  // 쓰러짐: 헌터·브루저·기가 → fall() · 차저 → 배를 깔고 주저앉으며 미끄러짐
  deathG(O, T) {
    if (this.kind !== 'charger') return this.fall(O, T, this.deathPlan());
    const P = this.deathPlan(), s = this.s, k = sstep(0, 0.6, T), f = sstep(0.3, 1.3, T), b = T > 1.3 ? Math.exp(-(T - 1.3) * 6) * Math.sin((T - 1.3) * 18) * 0.02 * s : 0;
    const hip = this.info.hips.from.y;
    O.root.y += -(hip * 0.62) * k + b; O.root.z += P.mom * (1 - Math.exp(-T * 2.5)); O.hips[0] += 0.25 * k; O.hips[2] += (P.v - 0.5) * 0.5 * f; O.chest[0] += 0.15 * f; O.head[0] += 0.4 * f; O.head[2] += 0.4 * f;
    O.footL.p.x *= 1 + 0.6 * k; O.footR.p.x *= 1 + 0.6 * k; O.footL.p.z -= 0.1 * s * k; O.footR.p.z -= 0.1 * s * k;
    for (const [hk, side] of [['handL', 1], ['handR', -1]]) {
      const p = (side > 0 ? this.st.handL : this.st.handR).clone();
      p.x *= 1 + 0.5 * f; p.y = lerp(p.y, 0.06 * s, f); p.z += 0.1 * s * f;
      O[hk] = { abs: p, pole: new THREE.Vector3(side, 0.3, -0.6) };
    }
    O.jaw = 0.5 * k;
  }
  // 기가: 팔로 가슴 핵을 가림 (팔뚝을 엇갈려 앞으로, 몸을 웅크리고 머리를 숙임) · 맞으면 떨림
  guardG(O, T) {
    const s = this.s, k = sstep(0, 0.35, T), I = this.info, cy = lerp(I.chest.from.y, I.neck.from.y, 0.45);
    for (const [hk, sd] of [['handL', 1], ['handR', -1]]) {
      const tgt = new THREE.Vector3(-sd * 0.05 * s, cy + (sd > 0 ? -0.06 : 0.03) * s, I.chest.from.z + 0.42 * s);
      const rest = (O[hk]?.abs) || (O[hk]?.off || this.rp.off[sd]).clone().add(I[sd > 0 ? 'uarmL' : 'uarmR'].from);
      O[hk] = { abs: rest.clone().lerp(tgt, k), pole: new THREE.Vector3(sd, -0.7, 0.1), hand: -0.7 * k };
    }
    const tr = this.hitT < 0.4 ? Math.exp(-this.hitT * 6) * Math.sin(this.t * 40) : 0;
    O.chest[0] += 0.22 * k; O.spine[0] += 0.08 * k; O.head[0] += 0.35 * k + 0.05 * tr; O.root.y -= 0.05 * s * k; O.chest[2] += 0.025 * tr;
  }

  applyG(O) {
    const I = this.info;
    this.bone.hips.position.copy(I.hips.from).add(O.root);
    this.setEuler('hips', ...O.hips); this.setEuler('spine', ...O.spine); this.setEuler('chest', ...O.chest);
    this.setEuler('neck', ...O.neck); this.setEuler('head', ...O.head);
    this.setEuler('jaw', clamp(O.jaw, -0.25, 0.7), 0, 0);
    for (const [side, th, ca, ft] of [[1, 'thighL', 'calfL', 'footL'], [-1, 'thighR', 'calfR', 'footR']]) {
      this.setLocal(th, IDQ);
      const F = O[ft];
      this.ik(th, ca, F.p, _v3.copy(F.pole || this.rp.knee[side]).applyQuaternion(this.Q.hips));
      const h = this.rp.heading[side], c = Math.cos(F.pitch), sn = Math.sin(F.pitch);
      this.aim(ft, _v.set(h.x * c, -sn, h.z * c));
      if (O.dead && O.dead.f > 0.001) this.deadLeg(O.dead, side, th, ca, ft);
    }
    for (const [side, ua, fa, hd] of [[1, 'uarmL', 'farmL', 'handL'], [-1, 'uarmR', 'farmR', 'handR']]) {
      this.setLocal(ua, IDQ);
      const H = O[hd];
      const Tg = H?.abs ? H.abs.clone() : (H?.off || this.rp.off[side]).clone().applyQuaternion(this.Q.chest).add(this.P[ua]);
      const pole = (H?.pole || this.rp.elbow[side]).clone().applyQuaternion(this.Q.chest);
      this.ik(ua, fa, Tg, pole);
      this.setEuler(hd, H?.hand || 0, 0, 0);
    }
  }
}
const IDQ = new THREE.Quaternion();
const LIE = { walker: 0.15, armor: 0.17, warrior: 0.23, dash: 0.25, hunter: 0.17, high: 0.17, bruiser: 0.3, charger: 0.34, giga: 0.22, citadel: 0.34 };   // 누웠을 때 엉덩이 높이 (사람 단위)
const DIRS = { f: [1, 0], b: [-1, 0], l: [0, 1], r: [0, -1] };
// 디자인 자세 좀비의 서 있는 자리 (사람 단위): 발목 · 땅 짚는 손목
const STANCE = {
  hunter: { footL: [0.13, 0.11, -0.04], footR: [-0.13, 0.11, -0.16], handL: [0.21, 0.1, 0.42], handR: [-0.21, 0.1, 0.38] },
  high: { footL: [0.125, 0.1, -0.01], footR: [-0.125, 0.1, -0.01] },
  warrior: { footL: [0.155, 0.1, -0.02], footR: [-0.155, 0.1, -0.02] },
  dash: { footL: [0.14, 0.12, -0.12], footR: [-0.14, 0.12, -0.12] },
  bruiser: { footL: [0.22, 0.1, 0.04], footR: [-0.22, 0.1, -0.06] },
  charger: { footL: [0.27, 0.14, -0.72], footR: [-0.27, 0.14, -0.76], handL: [0.52, 0.28, 0.55], handR: [-0.52, 0.28, 0.52] },
  giga: { footL: [0.17, 0.09, 0.04], footR: [-0.17, 0.09, -0.05] },
  citadel: { footL: [0.29, 0.13, -0.08], footR: [-0.29, 0.13, -0.18] },
};
// 걸음 빈도(초당 주기): 속도가 빠를수록 잦게, 큰 것일수록 느리게
export function gaitFreq(kind, v) { return ({ hunter: 1.1 + 0.32 * v, high: 0.7 + 0.22 * v, warrior: 0.55 + 0.21 * v, dash: 0.62 + 0.23 * v, bruiser: 0.55 + 0.22 * v, charger: 0.45 + 0.16 * v, giga: 0.26 + 0.1 * v, citadel: 0.2 + 0.082 * v })[kind] || 1; }
export const DUTY = 0.62;                // 한 걸음 주기 중 발이 땅을 딛는 비율
export const STRIDE = 1.1;               // 한 주기(왼발·오른발 한 번씩)에 나아가는 거리(m) → 주기 = STRIDE / 속도
