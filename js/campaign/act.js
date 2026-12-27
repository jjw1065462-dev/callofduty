// 연기: 병사 몸(Soldier)에 덧씌우는 자세 — 전투 도중 쓰러짐 · 지혈 · 전사, 컷신의 차렷 · 앉기 · 경례
//   Soldier.update 가 걷기 애니메이션을 만든 뒤 body(), 팔 차례에 arms() 를 부름. 값은 모두 부드럽게 이어지므로 자세를 바꿔 부르기만 하면 됨
//   'hurt' = 가슴을 누른 채 움직임 (다리는 보통 걸음 그대로)
//   'drag' = 조끼 목덜미를 잡혀 끌려감(root = 발끝, +z = 끌리는 쪽) · 'prop' = 부축받아 걸음(o.over: 오른손이 붙잡는 곳) · 'bed' = 세운 침대에 기대앉아 두 손으로 얼굴을 가림(root = 엉덩이 자리)
//   act(s).to('lie', { wound:[x,y,z], reach:Vector3|null, limp }) · 'sit'(중상으로 주저앉음) · 'treat'(무릎 꿇고 두 손으로 누름, at:Vector3) · 'stand'(차렷) · 'salute' · 'seat'(의자) · null(보통)
import * as THREE from 'three';
import { twoBoneIK, poseHand } from '../enemies/soldier.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const REST = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
export const act = (s) => s.actor ||= new Actor(s);
const near = (a, b, r, dt) => a + (b - a) * Math.min(1, dt * r);

export class Actor {
  constructor(s) {
    this.s = s; this.t = Math.random() * 5; this.k = { lie: 0, sit: 0, treat: 0, stand: 0, seat: 0, hurt: 0, drag: 0, prop: 0, bed: 0, wave: 0, salute: 0, arm: 0, limp: 0, reach: 0, look: 0 }; this.o = {}; this.name = null; this.rate = 3.2; this.cough = 2;
    this.rest = REST.map(n => { const b = s.tpl.scene.getObjectByName('mixamorig' + n), o = s.model.getObjectByName('mixamorig' + n); return b && o ? [o, b.quaternion.clone()] : null; }).filter(Boolean);
    this.hip = s.model.getObjectByName('mixamorigHips'); this.hip0 = s.tpl.scene.getObjectByName('mixamorigHips')?.position.clone();
    this.arm = { Left: V(), Right: V() };
  }
  to(name, o = {}, rate = 3.2) { this.name = name; this.o = o; this.rate = rate; return this; }
  cut() { for (const k in this.k) this.k[k] = 0; const n = this.name; if (n) { this.k[n === 'salute' ? 'stand' : n] = 1; this.k.arm = 1; if (n === 'salute') this.k.salute = 1; if (this.o.limp) this.k.limp = 1; } return this; }   // 섞지 않고 바로
  clear() { this.name = null; for (const k in this.k) this.k[k] = 0; const s = this.s; s.body.rotation.set(0, 0, 0); s.body.position.set(0, 0, 0); s.actor = null; }
  get lying() { return this.k.lie > 0.5; }
  body(dt) {
    const s = this.s, K = this.k, o = this.o, n = this.name, r = this.rate; this.t += dt;
    for (const p of ['lie', 'sit', 'treat', 'seat', 'hurt', 'drag', 'prop', 'bed']) K[p] = near(K[p], n === p ? 1 : 0, r, dt);
    K.stand = near(K.stand, n === 'stand' || n === 'salute' ? 1 : 0, 6, dt); K.salute = near(K.salute, n === 'salute' ? 1 : 0, 5, dt); K.arm = near(K.arm, n ? 1 : 0, r * 1.3, dt); K.limp = near(K.limp, o.limp ? 1 : 0, 1.7, dt); K.reach = near(K.reach, o.reach && !o.limp ? 1 : 0, 2.2, dt); K.look = near(K.look, o.look ? 1 : 0, 3, dt); K.wave = near(K.wave, o.wave ? 1 : 0, 4.5, dt);
    if (!n && K.lie + K.sit + K.treat + K.stand + K.seat + K.hurt + K.drag + K.prop + K.bed + K.arm < 0.02) { this.clear(); return; }
    const B = s.body, N = s.nodes, live = 1 - K.limp;
    const wr = Math.max(K.stand, K.lie, K.seat, K.drag, K.prop, K.bed); if (wr > 0.01) { const w = wr; for (const [b, q] of this.rest) b.quaternion.slerp(q, w); if (this.hip0) this.hip.position.lerp(this.hip0, w); }
    // 숨: 다친 사람은 얕고 빠르게, 가끔 기침
    const hurt = Math.max(K.lie, K.sit, K.hurt, K.drag, K.prop), br = Math.sin(this.t * (hurt > 0.3 ? 5.2 : 1.6)) * (hurt > 0.3 ? 0.03 : 0.012) * live; this.cough -= dt; if (this.cough < 0) this.cough = 2.2 + Math.random() * 3; const cg = hurt > 0.5 && this.cough < 0.35 ? Math.sin((0.35 - this.cough) / 0.35 * PI) * 0.16 * live : 0;
    s.b.Spine1.rotateX(br + cg); s.b.Spine2.rotateX(br * 0.8 + cg * 0.7);
    if (K.lie > 0.01) {   // 등을 대고 누움: 머리는 몸 뒤쪽(+z)
      const p = s.root.position, y = s.root.rotation.y, gx = Math.sin(y) * 1.7, gz = Math.cos(y) * 1.7, G = o.ground || this.ground, dy = G ? G(p.x + gx, p.z + gz) - G(p.x, p.z) : 0, e = K.lie * K.lie * (3 - 2 * K.lie);
      B.rotation.x = e * (PI / 2 - Math.atan2(dy, 1.7) * (Math.abs(dy) < 1 ? 1 : 0)); B.position.y = (o.lift ?? 0.17) * e; B.rotation.z = (o.roll || 0) * e; if (o.prone) B.rotation.y = PI * e; if (o.twist) { s.b.Spine.rotateY(o.twist * e); s.b.Spine1.rotateY(o.twist * 0.6 * e); if (o.side) s.b.Spine1.rotateZ(o.side * e); }   // prone: 엎어짐 · twist: 비틀린 윗몸
      s.root.updateMatrixWorld(true);
      const knee = o.knee || 'Left', bend = (0.34 + 0.05 * Math.sin(this.t * 1.3)) * (1 - 0.86 * K.limp);
      for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1, up = sd === knee ? bend : 0.04 + 0.03 * K.limp, f = N[sd + 'Foot'].getWorldPosition(V()), lg = o.legs?.[sd], to = B.localToWorld(lg ? V(...lg) : V(x * (0.13 + 0.1 * K.limp), 0.09 + up, 0.02)); twoBoneIK(N[sd + 'UpLeg'], N[sd + 'Leg'], N[sd + 'Foot'], f.lerp(to, e), B.localToWorld(o.knees?.[sd] ? V(...o.knees[sd]) : V(x * (0.25 + 0.5 * K.limp), 0.6, -1.6))); }
      if (o.eye && live > 0.5) { const h = B.worldToLocal(o.eye.clone()), q = B.worldToLocal(s.b.Head.getWorldPosition(V())); o.turn = near(o.turn ?? 0.25, clamp(Math.atan2(-(h.x - q.x), -(h.z - q.z)) * 0.75, -0.95, 0.95), 2.4, dt); o.turnDead = Math.sign(o.turn) * 0.6; }   // 곁에 온 사람 쪽으로 고개를 돌림
      s.b.Neck.rotateX(0.22 * e * live); s.b.Head.rotateX((0.16 * live - 0.1 * K.limp) * e); s.b.Head.rotateY(((o.turn ?? 0.25) * live + (o.turnDead ?? 0.75) * K.limp) * e);
    } else if (K.sit < 0.01 && K.treat < 0.01 && K.seat < 0.01 && K.drag < 0.01 && K.bed < 0.01) { B.rotation.x = 0; }
    if (K.drag > 0.01) {   // 등을 대고 끌려감: 윗몸은 목덜미가 들려 구부러지고, 엉덩이와 두 다리는 바닥에 끌림
      const e = K.drag * K.drag * (3 - 2 * K.drag), pl = o.pull || 0, ag = o.agony || 0, st = Math.sin(o.ph || 0);
      B.rotation.x = Math.max(B.rotation.x, e * PI / 2); B.position.y = Math.max(B.position.y, 0.15 * e); B.rotation.z = e * (0.05 * st * pl); s.b.Spine.rotateX(e * (0.3 + 0.03 * st * pl - 0.22 * ag)); s.b.Spine1.rotateX(e * (0.24 - 0.2 * ag)); s.b.Spine2.rotateX(e * 0.12); s.b.Spine1.rotateZ(e * 0.07 * st * pl); s.root.updateMatrixWorld(true);
      for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1, up = sd === 'Right' ? 0.1 + 0.2 * ag + 0.05 * Math.sin(this.t * 1.1) : 0.02 + 0.03 * Math.abs(st) * pl, f = N[sd + 'Foot'].getWorldPosition(V()), to = B.localToWorld(V(x * 0.15 + (o.lag || 0), 0.1 + up, 0.05)); twoBoneIK(N[sd + 'UpLeg'], N[sd + 'Leg'], N[sd + 'Foot'], f.lerp(to, e), B.localToWorld(V(x * 0.42 + (o.lag || 0) * 0.5, 0.6, -1.4))); N[sd + 'Foot'].rotateZ(-x * 0.35 * e); }
      s.b.Neck.rotateX(e * (0.1 - 0.42 * ag)); s.b.Head.rotateX(e * (0.02 - 0.3 * ag + 0.03 * Math.sin(this.t * 2.3))); s.b.Head.rotateY(e * (0.32 * Math.sin(this.t * 0.9) + 0.1 * st * pl)); s.b.Head.rotateZ(e * 0.12 * Math.sin(this.t * 0.7 + 1));
    }
    if (K.prop > 0.01) {   // 부축: 한 발로 겨우 디디고, 다른 발은 발끝이 끌림
      const e = K.prop, pl = o.pull || 0, ph = o.ph || 0, ag = o.agony || 0, c = Math.cos(ph), u = Math.max(0, Math.sin(ph)); B.position.y += (-0.13 - 0.035 * Math.abs(Math.sin(ph)) * pl + 0.012 * Math.sin(this.t * 2.6)) * e; s.root.updateMatrixWorld(true);
      for (const sd of ['Left', 'Right']) { const L = sd === 'Left', x = L ? -1 : 1, f = N[sd + 'Foot'].getWorldPosition(V()), to = s.root.localToWorld(L ? V(-0.13, 0.13 + 0.02 * pl * Math.abs(c), 0.24 + 0.07 * c * pl) : V(0.09, 0.09 + 0.09 * u * pl, -0.05 - 0.2 * c * pl)); twoBoneIK(N[sd + 'UpLeg'], N[sd + 'Leg'], N[sd + 'Foot'], f.lerp(to, e), s.root.localToWorld(V(x * 0.22, 0.6, -1.4))); if (L) N[sd + 'Foot'].rotateX(0.5 * e); }
      s.b.Spine.rotateX(e * (0.3 + 0.05 * c * pl - 0.12 * ag)); s.b.Spine1.rotateX(e * 0.2); s.b.Spine.rotateZ(e * (o.side ?? 0.12)); s.b.Spine1.rotateZ(e * 0.05 * Math.sin(ph) * pl); s.b.Neck.rotateX(e * (0.22 - 0.4 * ag)); s.b.Head.rotateX(e * (0.24 - 0.3 * ag + 0.04 * Math.sin(ph * 2) * pl)); s.b.Head.rotateZ(e * ((o.side ?? 0.12) * 1.6 + 0.05 * Math.sin(ph) * pl)); s.b.Head.rotateY(e * 0.1 * Math.sin(this.t * 0.8));
    }
    if (K.bed > 0.01) {   // 침대: 등받이에 기댄 윗몸, 다리는 이불 밑으로 곧게
      const e = K.bed, le = PI / 2 - (o.tilt ?? 0.82), hh = (this.hip0?.y || 0.915) * 1; void hh; const h = 0.905 * (B.scale.y || 1); B.rotation.x = le * e; B.position.y = (0.1 - h * Math.cos(le)) * e; B.position.z = -h * Math.sin(le) * e; s.root.updateMatrixWorld(true);
      for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1, f = N[sd + 'Foot'].getWorldPosition(V()), to = s.root.localToWorld(V(x * 0.11, 0.07, -0.86)); twoBoneIK(N[sd + 'UpLeg'], N[sd + 'Leg'], N[sd + 'Foot'], f.lerp(to, e), s.root.localToWorld(V(x * 0.16, 1.4, -0.5))); }
      const sh = (o.sob || 0) * (0.6 + 0.4 * Math.sin(this.t * 1.3)) * Math.sin(this.t * 10.5), aw = e * (o.away || 0);   // away: 몸을 왼쪽으로 틀고 고개를 돌려 얼굴이 안 보이게
      s.b.Spine.rotateX(e * 0.1); s.b.Spine.rotateY(aw * 0.3); s.b.Spine1.rotateX(e * (0.1 + sh * 0.02)); s.b.Spine1.rotateY(aw * 0.26); s.b.Spine2.rotateY(aw * 0.16); s.b.Spine2.rotateX(e * sh * 0.016);
      s.b.Neck.rotateY(aw * 0.46); s.b.Head.rotateY(aw * 0.62 + e * (o.turn || 0)); s.b.Neck.rotateX(e * (o.bow ?? 0.5) * 0.45); s.b.Head.rotateX(e * (o.bow ?? 0.5) * 0.55 + e * sh * 0.012); s.b.Head.rotateZ(aw * (o.rest ?? 0.12));
    }
    if (K.sit > 0.01) { s.downSide ||= 'Left'; s.sitPose(K.sit); s.b.Spine.rotateX((o.chest ? -0.3 : 0.16) * K.sit); if (o.chest) s.b.Spine1.rotateX(-0.1 * K.sit); s.b.Head.rotateX(-0.28 * K.sit * live + cg); }
    if (K.hurt > 0.01) { s.b.Spine.rotateX(0.15 * K.hurt); s.b.Spine1.rotateZ(-0.06 * K.hurt); s.b.Spine1.rotateX(0.08 * K.hurt); s.b.Neck.rotateX(-0.06 * K.hurt); s.b.Head.rotateX(-0.08 * K.hurt + cg * 0.6); }   // 가슴을 다친 채 걷고 뜀: 앞으로 굽은 몸
    if (K.treat > 0.01) { s.crouchPose(K.treat); s.b.Spine.rotateX(0.3 * K.treat); s.b.Spine1.rotateX(0.26 * K.treat); s.b.Spine2.rotateX(0.12 * K.treat); s.b.Neck.rotateX(0.14 * K.treat); s.b.Head.rotateX(0.2 * K.treat); }
    if (K.seat > 0.01) {   // 의자: 엉덩이를 seatY 로, 무릎은 앞으로
      const sy = o.seatY ?? 0.45, hy = N.Hips.getWorldPosition(V()).y - s.root.position.y; B.position.y = -(hy - sy - 0.08) * K.seat; s.root.updateMatrixWorld(true);
      for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1, a = N[sd + 'UpLeg'].getWorldPosition(V()), f = N[sd + 'Foot'].getWorldPosition(V()), to = s.root.localToWorld(V(x * (o.legs ?? 0.17), 0.1, -(o.foot ?? 0.44))); twoBoneIK(N[sd + 'UpLeg'], N[sd + 'Leg'], N[sd + 'Foot'], f.lerp(to, K.seat), s.root.localToWorld(V(x * 0.25, 1, -1.4))); void a; }
      s.b.Spine.rotateX((o.lean ?? 0.12) * K.seat); if (o.side) s.b.Spine.rotateZ(o.side * K.seat); if (o.bow) { s.b.Neck.rotateX(o.bow * 0.4 * K.seat); s.b.Head.rotateX(o.bow * 0.6 * K.seat); } if (o.turn) s.b.Head.rotateY(o.turn * K.seat); if (o.tilt) s.b.Head.rotateZ(o.tilt * K.seat);
    }
    if (K.stand > 0.01) { s.b.Spine2.rotateX(-0.03 * K.stand); if (o.bow) { s.b.Neck.rotateX(o.bow * 0.5 * K.stand); s.b.Head.rotateX(o.bow * K.stand); } }
    if (K.look > 0.01 && o.look) {   // 고개로 바라보기
      s.root.updateMatrixWorld(true); const h = s.b.Head.getWorldPosition(V()), d = V().subVectors(o.look, h), y = s.root.rotation.y; let a = Math.atan2(-d.x, -d.z) - y; a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.05, 1.05); const p = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.6);
      if (K.lie < 0.5) { s.b.Neck.rotateY(a * 0.4 * K.look); s.b.Head.rotateY(a * 0.6 * K.look); s.b.Head.rotateX(-p * 0.8 * K.look); }
    }
  }
  // 팔: 손 자리를 몸 기준(발바닥 원점, 앞 = -z)으로 정해 IK
  arms(dt) {
    const s = this.s, K = this.k, o = this.o, B = s.body, n = this.name, live = 1 - K.limp;
    if (o.rifle && !s.disarmed) { s.placeRifle(s.aimT, s.pitch); s.poseArms(); if (K.arm < 0.02 || o.rifle === 'hold') return; }
    s.root.updateMatrixWorld(true); const hk = (s.tpl.hk || 1) * (B.scale.x || 1) / (B.scale.x || 1);
    const T = { Left: null, Right: null }, P = { Left: null, Right: null }, H = { Left: null, Right: null }, rq = s.root.quaternion, hd = (sd, k, n, c, q = rq) => (H[sd] = [V(...k).applyQuaternion(q), V(...n).applyQuaternion(q), c]), W = (x, y, z) => B.localToWorld(V(x * hk, y * hk, z * hk));
    if (n === 'lie' || (!n && K.lie > 0.3)) {
      const w = o.wound || [0.05, 1.27, -0.17], press = Math.sin(this.t * 5.2) * 0.008; const bq = B.getWorldQuaternion(new THREE.Quaternion()), L = K.limp, mx = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t); hd('Right', mx([-0.95, 0.1, 0.05], [0.35, -0.9, 0.1], L), mx([0, 0, 1], [0.1, 0.1, -1], L), 0.14 + 0.26 * L, bq); hd('Left', mx([0.95, 0.1, 0.05], [-0.35, -0.9, 0.1], L), mx([0, 0, 1], [-0.1, 0.1, -1], L), 0.14 + 0.26 * L, bq);
      T.Right = W(w[0] + 0.06, w[1], w[2] + press).lerp(W(...(o.armR || [0.46, 0.92, 0.1])), K.limp); P.Right = W(0.75, 1.1, o.prone ? 0.3 : -0.15);
      T.Left = W(w[0] - 0.1, w[1] - 0.05, w[2] + press).lerp(W(...(o.armL || [-0.5, 1.0, 0.1])), Math.max(K.limp, o.left === 'ground' ? 1 : 0)); P.Left = W(-0.75, 1.1, o.prone ? 0.3 : -0.15);
      if (K.reach > 0.01 && o.reach) { T.Left.lerp(o.reach, K.reach); if (K.reach > 0.3) { const d = o.reach.clone().sub(s.b.LeftArm.getWorldPosition(V())).normalize(); H.Left = [d.add(V(0, 0.15, 0)), V(0, 1, 0), 0.42]; } }
    } else if (n === 'sit') { const w = o.wound || [0.06, 1.05, -0.17], h = s.b.Hips.getWorldPosition(V()), q = s.root.getWorldQuaternion(new THREE.Quaternion()), U = (x, y, z) => h.clone().add(V(x, y, z).applyQuaternion(q)); T.Right = U(w[0], w[1] - 0.86, w[2] - 0.05); P.Right = U(0.6, 0.1, 0); if (o.chest) { const c = s.b.Spine2.getWorldPosition(V()); T.Right = c.clone().add(V(0.05, -0.03, -0.17).applyQuaternion(q)); P.Right = c.add(V(0.6, -0.45, -0.05).applyQuaternion(q)); } T.Left = U(-0.34, -0.02, 0.22); P.Left = U(-0.6, 0.3, 0.6); hd('Right', [-0.95, 0.1, 0], [0, 0, 1], 0.14); hd('Left', [-0.45, -0.2, 0.85], [0, -1, 0], 0.05); }
    else if (n === 'hurt') { const c = s.b.Spine2.getWorldPosition(V()), q = s.root.quaternion; T.Left = c.clone().add(V(-0.045, -0.035, -0.165).applyQuaternion(q)); hd('Left', [0.97, 0.2, -0.05], [0.05, 0, 1], 0.16); P.Left = c.clone().add(V(-0.6, -0.5, -0.1).applyQuaternion(q)); }   // 왼손으로 상처를 누름 (총은 오른손에)
    else if (n === 'drag') {   // 오른손은 상처, 왼손은 바닥에 늘어지거나 붙잡아 주는 손목을 쥠
      const w = o.wound || [0.03, 1.03, -0.15], bq = B.getWorldQuaternion(new THREE.Quaternion()), c = s.b.Spine.getWorldPosition(V()), sq = s.b.Spine.getWorldQuaternion(new THREE.Quaternion()), q = rq; void q;
      T.Right = c.clone().add(V(0.05, 0.02, w[2] - 0.0).applyQuaternion(bq)); P.Right = W(0.8, 1.0, -0.1); hd('Right', [-0.95, 0.1, 0.05], [0, 0, 1], 0.2, bq); void sq;
      const u = Math.sin((o.ph || 0) + 1) * 0.03; T.Left = W(-0.46 + u, 0.93, 0.06); P.Left = W(-0.7, 1.15, -0.2); hd('Left', [-0.25, -0.9, 0.12], [-0.1, 0.1, 1], 0.3, bq);
      if (o.grip && (o.gripK ?? 1) > 0.02) { const h = s.b.LeftArm.getWorldPosition(V()); T.Left.lerp(o.grip.clone().sub(h).clampLength(0, 0.53).add(h), o.gripK ?? 1); P.Left.lerp(W(-0.75, 1.5, -0.3), o.gripK ?? 1); if ((o.gripK ?? 1) > 0.4) { const d = o.grip.clone().sub(h).normalize(); H.Left = [d, V(0.2, -0.6, 0).applyQuaternion(bq).add(V(0, -0.4, 0)), 0.75]; } }
    } else if (n === 'prop') {   // 왼손은 상처를 누르고, 오른손은 부축하는 사람의 조끼를 붙잡음
      const c = s.b.Spine.getWorldPosition(V()); T.Left = c.clone().add(V(-0.02, 0.03, -0.17).applyQuaternion(rq)); P.Left = c.clone().add(V(-0.7, 0.05, 0.1).applyQuaternion(rq)); hd('Left', [0.95, 0.05, -0.1], [0, 0, 1], 0.2);
      const h = s.b.RightArm.getWorldPosition(V()); if (o.over) { T.Right = o.over.clone().sub(h).clampLength(0, 0.54).add(h); P.Right = h.clone().add(V(0.35, 0.1, -0.6).applyQuaternion(rq)); hd('Right', [0.55, -0.1, 0.75], [0.6, 0.1, 0.5], 0.85); } else { T.Right = h.clone().add(V(0.3, -0.05, 0.25).applyQuaternion(rq)); P.Right = h.clone().add(V(0.3, -0.4, -0.3).applyQuaternion(rq)); hd('Right', [0.8, 0, 0.5], [0, -1, 0], 0.4); }
    } else if (n === 'bed') {   // 두 손으로 얼굴을 가림
      const h = s.b.Head.getWorldPosition(V()), q = s.b.Head.getWorldQuaternion(new THREE.Quaternion()), f = V(0, 0, 1).applyQuaternion(q), up = V(0, 1, 0).applyQuaternion(q), rt = V().crossVectors(f, up); if (f.dot(V(0, 0, -1).applyQuaternion(rq)) < 0) { f.negate(); rt.negate(); } const k = o.cover ?? 1;
      for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1, cov = h.clone().addScaledVector(up, -0.012).addScaledVector(f, 0.12).addScaledVector(rt, x * 0.05); T[sd] = cov.lerp(s.root.localToWorld(V(...(o.lap?.[sd] || [x * 0.13, 0.31, -0.2]))), 1 - k); P[sd] = s.root.localToWorld(V(x * 0.42, 0.12, -0.34)); H[sd] = k > 0.5 ? [up.clone().addScaledVector(rt, -x * 0.34).addScaledVector(f, 0.05), f.clone().negate().addScaledVector(rt, -x * 0.12), 0.16] : [V(-x * 0.5, -0.1, -0.85).applyQuaternion(rq), V(0, -1, 0.1), 0.2]; }
    }
    else if (n === 'treat') { const at = o.at, pu = Math.max(0, Math.sin(this.t * 6.5)) * 0.02; for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1; T[sd] = V(at.x, at.y + 0.05 - pu, at.z).add(V(x * 0.05, sd === 'Left' ? 0.03 : 0, 0).applyQuaternion(s.root.quaternion)); P[sd] = s.root.localToWorld(V(x * 0.8, 0.9, 0)); hd(sd, [-x * 0.4, -0.3, -0.85], [-x * 0.05, -1, 0.2], 0.1); } }
    else if (n === 'seat') { const hip = s.root.localToWorld(V(0, 0, 0)); void hip; for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1, kn = s.nodes[sd + 'Leg'].getWorldPosition(V()); T[sd] = o.gunUp ? s.root.localToWorld(V(x * 0.105 + (o.gunX ?? 0.02), (o.seatY ?? 0.45) + (sd === 'Left' ? 0.36 : 0.22), -(o.foot ?? 0.44) + 0.06)) : o.hands === 'clasp' ? s.root.localToWorld(V(x * 0.085, (o.seatY ?? 0.45) + 0.2, -0.36)) : kn.add(V(0, 0.07, 0)).add(V(0, 0, 0.09).applyQuaternion(s.root.quaternion)); P[sd] = s.root.localToWorld(V(x * (o.gunUp ? 0.5 : 0.8), o.gunUp ? 0.35 : 0.8, 0.2)); }
      for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1; o.gunUp ? hd(sd, [-x * 0.45, 0.05, -0.9], [-x * 0.9, 0, -0.3], 0.72) : o.hands === 'clasp' ? hd(sd, [-x * 0.7, -0.15, -0.6], [-x * 0.55, -0.1, 0.7], 0.5) : o.hands === 'elbows' ? hd(sd, [-x * 0.4, -0.7, -0.55], [-x * 0.8, -0.05, 0.55], 0.32) : o.hands === 'cross' ? hd(sd, [-x, 0.12, -0.12], [0, 0, 1], 0.25) : hd(sd, [-x * 0.12, -0.5, -0.85], [0, -0.85, 0.5], 0.16); }
      const c = s.b.Spine2.getWorldPosition(V()), q = s.root.quaternion, U = (x, y, z) => c.clone().add(V(x, y, z).applyQuaternion(q)); if (o.hands === 'cross') { T.Left = U(0.14, -0.14, -0.27); T.Right = U(-0.13, -0.1, -0.25); P.Left = U(-0.6, -0.5, -0.2); P.Right = U(0.6, -0.5, -0.2); }   // 팔짱
      if (o.hands === 'elbows') for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1; T[sd] = s.root.localToWorld(V(x * 0.09, (o.seatY ?? 0.45) + 0.24, -0.5)); P[sd] = s.nodes[sd + 'Leg'].getWorldPosition(V()).add(V(0, -0.2, 0)); }   // 무릎에 팔꿈치
      if (o.shake) for (const sd of ['Left', 'Right']) T[sd].add(V(Math.sin(this.t * 43) * 0.003, Math.sin(this.t * 37 + (sd === 'Left' ? 1 : 0)) * 0.005, Math.sin(this.t * 51) * 0.003).multiplyScalar(o.shake));   // 떨리는 손
      if (o.grab) { if ((o.grabK ?? 1) > 0.25) hd('Right', [-0.25, 0.3, -0.95], [-0.8, 0.2, -0.1], 0.5); const h = s.b.RightArm.getWorldPosition(V()); T.Right.lerp(o.grab.clone().sub(h).clampLength(0, 0.56).add(h), o.grabK ?? 1); }   // 앞사람 턱끈으로 손을 뻗음
      if (o.mugs) for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1; T[sd] = o.mugs[sd === 'Left' ? 0 : 1].clone(); P[sd] = s.root.localToWorld(V(x * 0.7, 0.5, 0.1)); hd(sd, [-x * 0.3, -0.05, -0.95], [-x * 0.95, 0, -0.25], 0.6); }   // 컵을 쥔 두 손 (손목 자리)
      if (o.ear) { const h = s.b.Head.getWorldPosition(V()); hd('Right', [-0.15, 0.9, 0.25], [-1, 0, 0], 0.2); T.Right = h.add(V(0.115, 0.06, -0.03).applyQuaternion(q)); P.Right = U(0.7, -0.3, -0.1); } }
    else if (n === 'stand' || n === 'salute' || K.stand > 0.3) {
      for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1; T[sd] = W(x * 0.27, 0.86, 0.0); P[sd] = W(x * 0.5, 1.1, 0.7); hd(sd, [-x * 0.03, -1, -0.12], [-x, 0, 0.12], 0.3); if (o.relax) { T[sd] = s.b[sd + 'Arm'].getWorldPosition(V()).add(V(x * 0.055, -0.485 * (B.scale.y || 1), -0.035).applyQuaternion(rq)); } }
      if (K.salute > 0.5) hd('Right', [-0.72, 0.62, -0.15], [-0.2, -0.55, -0.6], 0.02); if (K.salute > 0.01) { const h = s.b.Head.getWorldPosition(V()); T.Right.lerp(h.add(V(0.13, 0.05, -0.09).applyQuaternion(s.root.quaternion)), K.salute); P.Right.lerp(W(1.2, 1.35, -0.2), K.salute); }
      if (o.hands === 'back') for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1; T[sd] = W(x * 0.05, 1.0, 0.2); P[sd] = W(x * 0.8, 1.1, 0.4); hd(sd, [-x * 0.8, -0.5, 0.1], [0, 0, 1], 0.35); }
      if (o.give) { if ((o.giveK ?? 1) > 0.3) hd('Right', [-0.1, 0.05, -1], [-0.75, 0.5, 0], 0.45); T.Right.lerp(o.give, o.giveK ?? 1); P.Right = W(0.6, 1, 0); }
      if (o.hold) for (const sd of ['Left', 'Right']) { const x = sd === 'Left' ? -1 : 1; T[sd].lerp(V(x * (o.holdW ?? 0.15), 0, 0).applyQuaternion(s.root.quaternion).add(o.hold), 1); P[sd] = W(x * 0.6, 0.9, 0.15); hd(sd, [-x * 0.25, 0, -1], [-x * 0.6, 0.7, 0], 0.3); }
    }
    if (K.wave > 0.01 && T.Right) { const h = s.b.RightArm.getWorldPosition(V()), w = Math.sin(this.t * 8.6); T.Right.lerp(h.clone().add(V(0.2 + 0.045 * w, 0.21, -0.17).applyQuaternion(rq)), K.wave); P.Right.lerp(h.clone().add(V(0.42, -0.5, 0.05).applyQuaternion(rq)), K.wave); if (K.wave > 0.35) hd('Right', [0.32 * w, 1, -0.05], [0, 0.05, -1], 0.06); }
    for (const sd of ['Left', 'Right']) {
      if (!T[sd]) continue; const c = s.b[sd + 'Hand'].getWorldPosition(V()), A = this.arm[sd]; if (A.lengthSq() < 1e-6 || A.distanceToSquared(T[sd]) > 4) A.copy(c); A.lerp(T[sd], Math.min(1, dt * 9)); if (K.arm > 0.98 && !o.reach) A.lerp(T[sd], Math.min(1, dt * 14));
      twoBoneIK(s.b[sd + 'Arm'], s.b[sd + 'ForeArm'], s.b[sd + 'Hand'], c.lerp(A, K.arm), P[sd]); if (H[sd] && s.bind?.[sd]) poseHand(s, sd, H[sd][0], H[sd][1], H[sd][2], K.arm);
    }
    void live;
  }
}
// 소총을 몸 옆 바닥에 내려놓음 (치료하는 의무병)
export function layRifle(s, side = 0.5, ahead = 0.1) {
  s.root.updateMatrixWorld(true); const w = s.root.localToWorld(V(side, 0.05, -ahead)); s.rifle.position.copy(s.body.worldToLocal(w)); s.rifle.rotation.set(0, 0.5, PI / 2);
}
