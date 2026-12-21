// 뼈대 붙은 좀비 (워커): 구운 파일(<id>_rig.bin.gz) → SkinnedMesh + 절차 애니메이션
//   뼈는 모두 기본 회전 없음 → '이 뼈를 어느 방향으로' 를 모델 좌표에서 계산해 부모 기준으로 바꿔 넣음
//   다리·팔은 두 관절 IK (발이 땅에 붙어 미끄러지지 않게), 몸통·머리는 각도로
//   모델 좌표: +z 앞, +x 왼쪽, 발바닥 y=0
import * as THREE from 'three';
import { bodyMaterial, loadZombie } from './zombieMesh.js';

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;

let EYE = null;
function eyeMat() { return EYE || (EYE = new THREE.MeshStandardMaterial({ color: 0x8f8a6a, roughness: 0.12, emissive: 0x2a2610, emissiveIntensity: 0.5 })); }

// ───── 메시 + 뼈 만들기 (구운 데이터 하나로 여러 마리: 기하는 공유) ─────
const GEO = new WeakMap();
function geometry(z) {   // 구역(바탕·얼굴·손 상세)을 한 기하로 합침 → 한 마리 = 그리기 2번 (몸 + 눈)
  let g = GEO.get(z); if (g) return g;
  const N = z.regions.reduce((n, r) => n + r.pos.length / 3, 0), NI = z.regions.reduce((n, r) => n + r.idx.length, 0);
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), rough = new Float32Array(N), emit = new Float32Array(N);
  const si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), idx = new Uint32Array(NI);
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
  // 눈 두 개를 한 기하로 (머리뼈 기준 위치)
  const head = z.rig.bones.find(b => b.name === 'head').from, eyes = [];
  for (const e of z.extras) if (e.type === 'eye') { const sg = new THREE.SphereGeometry(e.r * e.s, 12, 9); sg.translate(e.t[0] - head[0], e.t[1] - head[1], e.t[2] - head[2]); eyes.push(sg); }
  let eyeGeo = null;
  if (eyes.length) {
    const P = [], Nn = [], I = []; let base = 0;
    for (const e of eyes) { const ip = e.index.array; P.push(...e.attributes.position.array); Nn.push(...e.attributes.normal.array); for (const i of ip) I.push(i + base); base += e.attributes.position.count; }
    eyeGeo = new THREE.BufferGeometry(); eyeGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); eyeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); eyeGeo.setIndex(I);
  }
  g = { body: g, eyes: eyeGeo };
  GEO.set(z, g); return g;
}

export async function loadRigged(id, base) { return loadZombie(id + '_rig', base); }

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
    root.add(body); body.bind(this.skeleton); this.meshes = [body];
    if (G.eyes) B.head.add(new THREE.Mesh(G.eyes, eyeMat()));
    this.hipY = info.hips.from.y;
    this.rest = {
      ankleL: info.footL.from.clone(), ankleR: info.footR.from.clone(),
    };
    // 상태
    this.t = Math.random() * 10; this.seed = Math.random() * 100;
    this.state = 'idle'; this.stateT = 0; this.speed = 0;
    this.phase = Math.random(); this.hitT = 9; this.hitK = 0; this.hitDir = new THREE.Vector3(0, 0, -1);
    this.Q = {}; this.P = {};
  }

  // 상태: 'idle' | 'walk' | 'attack' | 'dead'
  play(state) { if (state === this.state && state !== 'attack') return; this.state = state; this.stateT = 0; }
  // 피격: dir = 총알이 날아간 방향 (모델 좌표), k = 1 움찔 · 1.6 휘청
  hit(dir, k = 1) { this.hitT = 0; this.hitK = k; this.hitDir.copy(dir).setY(0).normalize(); }

  update(dt, speed = this.speed) {
    this.t += dt; this.stateT += dt; this.speed = speed;
    if (this.state === 'walk') this.phase = (this.phase + dt * Math.max(0.25, speed) / STRIDE) % 1;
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

  // 쓰러짐: 무릎이 꺾이고 앞으로 엎어짐 (1.6초, 이후 그대로)
  death(O, T) {
    const k = sstep(0, 0.55, T), f = sstep(0.35, 1.15, T), b = T > 1.15 ? Math.exp(-(T - 1.15) * 6) * Math.sin((T - 1.15) * 20) * 0.04 : 0;
    O.fk = f > 0.01; O.deadF = f; O.deadK = k;
    O.root.y += -0.38 * k - 0.4 * f + b; O.root.z += 0.55 * f;
    O.hips[0] += 1.35 * f; O.spine[0] += 0.1 * f; O.chest[0] -= 0.05 * f; O.head[0] -= 0.5 * f; O.head[2] += 0.5 * f;
    O.jaw = 0.4 * k;
    O.footL.p.y += 0; O.footL.p.z += 0.05;
    O.handL = { off: new THREE.Vector3(0.15 + 0.2 * f, -0.45 + 0.35 * f, 0.2 + 0.2 * f), pole: new THREE.Vector3(1, 0, -0.5) };
    O.handR = { off: new THREE.Vector3(-0.2 - 0.15 * f, -0.4 + 0.3 * f, 0.1 + 0.25 * f), pole: new THREE.Vector3(-1, 0, -0.5) };
  }

  // 피격 반응 (어느 동작 위에나 더함): 맞은 쪽으로 몸이 젖혀졌다 돌아옴
  flinch(O) {
    const T = this.hitT; if (T > 0.8) return;
    const k = this.hitK * (T < 0.06 ? T / 0.06 : Math.exp(-(T - 0.06) * (this.hitK > 1.3 ? 4.5 : 7)));
    const back = this.hitDir.z, side = this.hitDir.x;               // 총알 진행 방향 (+z 면 뒤에서 맞음 → 앞으로 꺾임)
    O.spine[0] += 0.22 * k * back; O.chest[0] += 0.18 * k * back; O.head[0] += 0.25 * k * back;
    O.spine[2] -= 0.18 * k * side; O.chest[1] += 0.2 * k * side; O.head[2] -= 0.2 * k * side;
    O.root.addScaledVector(this.hitDir, 0.05 * k); O.root.y -= 0.03 * k;
    if (O.handL) O.handL.off.y -= 0.1 * k; if (O.handR) O.handR.off.y -= 0.06 * k;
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
      if (O.fk) {   // 쓰러질 때: 발 고정(IK)에서 엉덩이 기준 자세로 서서히 (엎드리면 다리 뻗고 종아리 살짝 듦)
        const f = sstep(0, 1, O.deadF), q1 = this.bone[th].quaternion.clone(), q2 = this.bone[ca].quaternion.clone(), q3 = this.bone[ft].quaternion.clone();
        _e.set(0.15, 0, side * 0.12, 'YXZ'); this.setLocal(th, q1.slerp(_q.setFromEuler(_e), f));
        _e.set(0.22 + (side > 0 ? 0.2 : 0), 0, 0, 'YXZ'); this.setLocal(ca, q2.slerp(_q.setFromEuler(_e), f));
        _e.set(0.8, 0, 0, 'YXZ'); this.setLocal(ft, q3.slerp(_q.setFromEuler(_e), f));
      }
    }
    // 팔: 어깨 기준 손목 목표 (가슴 회전을 따라감)
    for (const [side, ua, fa, hd, H] of [[1, 'uarmL', 'farmL', 'handL', O.handL], [-1, 'uarmR', 'farmR', 'handR', O.handR]]) {
      this.setLocal(ua, IDQ);
      const off = H ? H.off : new THREE.Vector3(side * 0.12, -0.5, 0.05);
      const T = off.clone().applyQuaternion(this.Q.chest).add(this.P[ua]);
      const pole = (H ? H.pole : new THREE.Vector3(side * 0.3, 0, -1)).clone().applyQuaternion(this.Q.chest);
      this.ik(ua, fa, T, pole);
      this.setEuler(hd, 0.2 + 0.1 * Math.sin(this.t * 2 + side), 0, 0);
    }
  }
}
const IDQ = new THREE.Quaternion();
export const DUTY = 0.62;                // 한 걸음 주기 중 발이 땅을 딛는 비율
export const STRIDE = 1.1;               // 한 주기(왼발·오른발 한 번씩)에 나아가는 거리(m) → 주기 = STRIDE / 속도
