// 프롤로그 '잔향의 항로' 컷신: 책상 → (게임) → 통신동에서 발견 → (게임) → 의무대 · 병실 · 6년 후 복도
//   모두 레이스의 1인칭. 손은 povHands, 사람은 stage.js 의 Cast. 배우와 손의 갱신은 prologue.js 의 always 에서 매 프레임
import * as THREE from 'three';
import { act } from './act.js';
import { keys, span, sm } from './cutscene.js';
import { HAND_POSES } from './povHands.js';
import { Cast } from './stage.js';
import { deskSet, deskLamp, pouch, ring, chart, foldedMemo } from './echoProps.js';
import { OP } from '../world/zone/outpost.js';
import { gloveBlood } from '../assets/arms.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, HP = PI / 2, ME = '레이스', HZ = '헤이즈', UP = V(0, 1, 0);
const DESK = 0.672;   // 책상 윗면 높이
const G = HAND_POSES.grab, F = HAND_POSES.fist, RX = HAND_POSES.relaxed;
// 종이를 p 에 두고 앞면(+y)을 eye 로, 윗변(-z)을 위로
function facePaper(m, p, eye, up = UP, roll = 0) { const y = eye.clone().sub(p).normalize(), z = up.clone().addScaledVector(y, -up.dot(y)).normalize().negate(), x = V().crossVectors(y, z); m.position.copy(p); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); if (roll) m.rotateY(roll); return { x, y, z }; }

export class EchoScenes {
  constructor(st) { this.st = st; this.o = st.o; this.L = st.o.level.story; this.lib = st.o.kit.lib.pbr; }
  get cast() { return this.st.cast; } get hands() { return this.st.hands; }
  // 배우: 자리 · 방향 · 자세를 바로
  pose(id, p, yaw, name, o = {}) { const s = this.cast.put(id, p, yaw); s.brain.speed = 0; const a = act(s); if (name) a.to(name, o).cut(); else a.clear(); return s; }
  light(sk, hk) { const L = this.o.light; L.sk = sk; L.hk = hk; L.flash?.(0); if (this.o.night) this.o.night.poolT = 0; }
  // 방(병실 · 복도)만 보이기
  room(k) { const R = this.L.rooms; for (const id of ['room', 'hall']) { R[id].show(id === k); this.L.dead[id === k ? 'delete' : 'add'](id); } if (k) this.light(0, k === 'hall' ? 0.95 : 0.55); else this.light(...(this.day || [1, 1])); }
  cap(cs, small, big, sec) { const c = cs.cap; c.querySelector('small').textContent = small; c.querySelector('span').textContent = big; c.classList.add('on'); this.capOff = cs.t + sec; }
  beep() { this.o.audio.tone({ f0: 988, f1: 988, dec: 0.13, peak: 0.085, type: 'sine' }); }
  add(m) { this.o.scene.add(m); return m; }

  // 책상: 레이스의 막사 동쪽 벽 (앉은 사람은 서쪽 = 책상의 +z)
  desk0() {
    if (this.dk) return this.dk; const D = this.dk = deskSet(this.lib), [x, z] = OP.desk, m = deskLamp(); D.g.position.set(x, this.L.hut.y + DESK, z); D.g.rotation.y = -HP; m.position.set(-0.52, 0, -0.16); m.rotation.y = -0.5; D.g.add(m); this.add(D.g); D.g.updateMatrixWorld(true);
    const k = (o) => ({ p: o.position.clone(), q: o.quaternion.clone(), w: o.getWorldPosition(V()) }); D.m0 = k(D.memo); D.p0 = k(D.pouch); return D;
  }

  // ═════ 1. 책상 위 네 가지 → 막사 안의 1인칭 ═════
  desk() {
    const S = this, o = this.o, st = this.st, H = this.L.hut, D = this.desk0(), g = D.g, W = (x, y, z) => g.localToWorld(V(x, y, z)), T = 25.4, P0 = OP.start; let held = null, cam = null, pocket = 0;
    const eyeEnd = () => V(P0[0], this.L.floorAt(P0[0], P0[1]) + 1.62, P0[1]);
    return {
      T, fadeIn: 2.6, open: 1.6, cap: [1.0, 6.2, '6년 전 · 해외 파병지 · 22:40', '중대 전초기지 에코'], fp: false,
      lines: [[10.5, HZ + ' · 메모', '탄창부터 세지 말고 주변부터 좀 봐. 너 또 시야 좁아졌지?', 4.4], [15.1, HZ + ' · 메모', '오늘 야간 끝나면 따뜻한 거 마시자.', 3.4]],
      events: [[0.2, () => { o.audio.radio?.(); }], [3.9, () => o.audio.one?.('fx/static', 0.16)], [9.5, () => o.audio.one?.(['act/swap1', 'act/swap2'], 0.18)], [18.9, () => o.audio.one?.(['act/swap1', 'act/swap2'], 0.4)], [20.4, () => o.audio.pickup?.()], [23.2, () => { o.weapons.cineDown = 0; o.audio.boltRack?.(); }]],
      start: () => { g.visible = true; D.memo.visible = D.pouch.visible = true; g.updateMatrixWorld(true); st.battle.noTags = true; S.light(1, 1); D.memo.position.copy(D.m0.p); D.memo.quaternion.copy(D.m0.q); D.pouch.position.copy(D.p0.p); D.pouch.quaternion.copy(D.p0.q); },
      cam: (t) => {
        const E = eyeEnd(), read = W(0.2, 0.44, 0.44);
        const pos = keys(t, [[0, W(-0.34, 0.24, 0.3)], [4.4, W(-0.06, 0.2, 0.27)], [5.8, W(0.07, 0.13, 0.29)], [7.3, W(0.09, 0.125, 0.28)], [8.5, W(0.37, 0.145, 0.17)], [9.6, W(0.355, 0.13, 0.155)], [10.8, W(0.26, 0.23, 0.29)], [16.6, W(0.255, 0.215, 0.275)], [18.6, read], [20.6, W(0.22, 0.62, 0.5)], [23.6, E]]);
        const look = keys(t, [[0, W(-0.3, 0, -0.06)], [4.4, W(-0.02, 0, 0.0)], [5.8, W(0.06, 0.004, 0.13)], [7.3, W(0.065, 0.004, 0.12)], [8.5, W(0.378, 0.02, -0.055)], [9.6, W(0.378, 0.02, -0.06)], [10.8, W(0.255, 0, 0.12)], [16.6, W(0.258, 0, 0.13)], [18.6, W(0.24, 0.05, 0.02)], [20.6, W(0.3, 0, -0.1)], [22.2, V(E.x - 1.6, E.y - 0.5, E.z + 0.4)], [23.8, V(E.x - 4, E.y - 0.02, E.z)], [T, V(E.x - 4, E.y, E.z)]]); cam = pos;
        return { pos, look, fov: keys(t, [[0, 46], [5, 42], [9.6, 40], [16.6, 42], [19, 58], [23.4, o.camera.userData.base || 75]]), sway: t < 17 ? 0.003 : 0.006 };
      },
      tick: (dt, t) => {
        const H2 = S.hands, m = D.memo, C = o.camera, eye = C.position, fw = C.getWorldDirection(V()), rt = V().crossVectors(fw, UP).normalize();
        // 오른손이 메모를 집어 들어 한 번 더 보고, 왼손이 파우치를 가져와 넣고 주머니로
        if (t > 16.2 && t < 21.8) {
          const at = m.getWorldPosition(V()), grab = t < 17.7, up = sm(span(t, 17.7, 18.9)), away = sm(span(t, 20.0, 21.2)), side = rt.clone(), k0 = V().addScaledVector(fw, 1).setY(0).normalize();
          const hp = eye.clone().addScaledVector(fw, 0.33).addScaledVector(rt, 0.02).add(V(0, -0.06, 0)), low = eye.clone().addScaledVector(fw, 0.16).addScaledVector(rt, 0.2).add(V(0, -0.5, 0));
          if (!grab) { const q = D.m0.w.clone().lerp(hp, up).lerp(low, away); g.worldToLocal(q); const b = facePaper(m, V().copy(q), g.worldToLocal(eye.clone()), g.worldToLocal(eye.clone().add(UP)).sub(g.worldToLocal(eye.clone())).normalize().lerp(V(0, 0.2, -1), 1 - up).normalize()); void b; if (up < 1) m.quaternion.slerpQuaternions(D.m0.q, m.quaternion.clone(), up); }
          const mm = new THREE.Matrix4().extractRotation(m.matrixWorld), mx = V(1, 0, 0).applyMatrix4(mm), my = V(0, 1, 0).applyMatrix4(mm), mz = V(0, 0, 1).applyMatrix4(mm), reach = sm(span(t, 16.2, 17.5)), hold = at.clone().addScaledVector(mx, 0.066).addScaledVector(mz, 0.05).addScaledVector(my, grab ? 0.03 : -0.014), rest = eye.clone().addScaledVector(rt, 0.3).addScaledVector(k0, 0.2).add(V(0, -0.5, 0));
          H2.set(1, { at: rest.lerp(hold, reach), k: grab ? k0.clone().addScaledVector(side, -0.55).add(V(0, -0.5, 0)) : mx.clone().multiplyScalar(-0.8).addScaledVector(mz, -0.55), n: grab ? V(-0.2, -1, 0) : my, pose: t > 17.4 ? G : RX, rate: 16, out: 0.6, down: -0.7 });
          const pr = sm(span(t, 18.7, 19.7)), pw = D.p0.w, lp = eye.clone().addScaledVector(fw, 0.32).addScaledVector(rt, -0.1).add(V(0, -0.2, 0)), lowL = eye.clone().addScaledVector(fw, 0.12).addScaledVector(rt, -0.16).add(V(0, -0.55, 0));
          if (t > 18.1) { const q = pw.clone().lerp(lp, pr).lerp(lowL, away); D.pouch.position.copy(g.worldToLocal(q.clone())); H2.set(-1, { at: eye.clone().addScaledVector(rt, -0.3).add(V(0, -0.5, 0)).lerp(q.clone().add(V(0, -0.012, 0)).addScaledVector(rt, -0.03), sm(span(t, 18.1, 18.75))), k: k0.clone().addScaledVector(rt, 0.35), n: V(0.15, pr > 0.05 ? 1 : -1, 0), pose: t > 18.7 ? G : RX, rate: 14, out: 0.6, down: -0.7 }); }
        } else { H2.hide(); if (t >= 21.8) D.memo.visible = D.pouch.visible = false; }
        void dt; void held; void pocket; void cam;
      },
      end: () => { S.hands.hide(); D.memo.visible = D.pouch.visible = false; st.battle.noTags = false; o.weapons.cineDown = 0; const p = o.player.position(); o.player.teleport(P0[0] - p.x, S.L.floorAt(...P0) - S.L.floorAt(p.x, p.z), P0[1] - p.z); o.player.yaw = HP; o.player.pitch = 0; },
    };
    void H;
  }

  // ═════ 2. 무너진 통신동: 발견 ═════
  found() {
    const S = this, o = this.o, st = this.st, C = this.L.comms, W = (x, y, z) => { const [a, b] = C.at(x, z); return V(a, C.y + y, b); }, T = 19.4, CUT = 16.2, D = OP.door, foot = [1.3, 1.45], dir = V(0.6, 0, -0.8), yaw = Math.atan2(dir.x, dir.z); let h = null;
    const out = { me: V(D[0] + 0.75, 0, D[1] + 3.0), c: V(D[0] + 0.1, 0, D[1] + 2.35) };
    const belly = () => h.b.Spine.getWorldPosition(V()).add(V(0, 0.1, 0)), face = () => h.b.Head.getWorldPosition(V()).add(V(0, 0.06, 0));
    return {
      T, fadeIn: 0.5, open: 1.2, cuts: [CUT], fp: false,
      start: () => {
        st.battle.noTags = true; st.shield = 30; o.audio.muffle?.(5, 0); h = S.pose('wound', W(foot[0], 0, foot[1]), yaw, 'lie', { wound: [0.03, 1.02, -0.16], knee: 'Left', turn: -0.35 }); S.bodies(W); st.dim = 0.3; if (h.tq) h.tq.visible = false; gloveBlood.value = 0;
        for (const id of ['dead1', 'dead2', 'dead3']) S.cast.by(id)?.eyes?.still?.(0.7);
      },
      events: [
        [0.7, () => st.speak('echo/w_no', ME, '안 돼! 안 돼, 안 돼, 안 돼… 헤이즈!')], [3.3, () => { o.audio.fall?.(1, 0, 0); o.effects.shake = 0.5; }], [4.5, () => { h.actor.cough = 0.05; st.speak('echo/h_scream1', HZ, '(비명)'); }],
        [6.4, () => st.speak('echo/w_breathe', ME, '내 말 들려? 말하지 말고, 숨만 쉬어.')], [9.8, () => { h.actor.cough = 0.05; st.speak('echo/h_gasp1', HZ, '(가쁘게 몰아쉬는 숨)', { dur: 1.6 }); }], [11.5, () => { h.actor.cough = 0.05; st.speak('echo/h_gasp3', HZ, '(기침)', { dur: 1.4 }); o.effects.blood?.(face(), V(0, 1, 0)); }],
        [13.0, () => st.speak('echo/w_hold', ME, '내 조끼 꽉 잡아. 놓지 마.')], [15.0, () => st.speak('echo/h_scream2', HZ, '(억눌린 비명)', { dur: 1.4 })], [7.2, () => o.audio.one?.('fx/thump', 0.4)], [12.2, () => { o.effects.shake = 0.7; o.audio.explosion?.(46, false); }],
        [CUT, () => { const q = out.c; st.dim = 1; st.flare(12); if (h.tq) h.tq.visible = true; gloveBlood.value = 1; h.root.rotation.y = 0; S.pose('wound', V(q.x, S.L.floorAt(q.x, q.z), q.z), 0, 'drag', { pull: 0.6, ph: 0, agony: 0.6, wound: [0.03, 1.03, -0.15] }); S.dg = 0; }], [16.9, () => st.speak('echo/w_medic', ME, '의무병! 여기다, 들것 가져와!')], [CUT + 0.4, () => { o.weapons.banned = new Set(); o.weapons.select('pistol'); o.weapons.cineDown = 0; }],
      ],
      tick: (dt, t) => {
        const H = S.hands, e = o.camera.position; if (!S.bled && t > 0.05) { S.bled = true; S.bleedOut(h, W); } if (t > 4.6 && t < CUT) gloveBlood.value = Math.min(1, gloveBlood.value + dt * 0.4); if (Math.random() < dt * 2.4) { const a = W(...[[2.1, 1.5, -0.6], [0.7, 1.75, 0.9], [3.2, 1.9, 1.7]][(Math.random() * 3) | 0]); for (let i = 0; i < 7; i++) o.effects.emit(a, { vel: [(Math.random() - 0.5) * 2, Math.random() * 1.4, (Math.random() - 0.5) * 2], life: 0.35 + Math.random() * 0.4, size: [0.03, 0.01], color: 0xffd9a0, tex: 'spark', additive: true, gravity: 6 }); if (Math.random() < 0.5) o.audio.one?.('fx/static', 0.12); }
        if (t < CUT) {
          const b = belly(), n = V(0, -1, 0.02), press = sm(span(t, 4.0, 5.2)), pu = Math.max(0, Math.sin(t * 5)) * 0.012; H.shake = 0.7 + 0.5 * Math.sin(t * 2.1);
          if (t > 3.6 && t < 12.9) { const from = (s) => e.clone().add(V(0, -0.45, 0)).add(V(Math.cos(t) * 0.02 + s * 0.2, 0, -0.2)), kd = b.clone().sub(e).setY(0).normalize(), rt = V(-kd.z, 0, kd.x); for (const s of [-1, 1]) H.set(s, { at: from(s).lerp(b.clone().addScaledVector(rt, s * 0.028).add(V(0, (s > 0 ? 0.035 : 0.012) - pu, 0)), press), k: kd.clone().addScaledVector(rt, -s * 0.75).add(V(0, -0.12, 0)), n, pose: RX, rate: 13, out: 0.7, down: -0.45 }); }
          else if (t >= 12.9) { H.hide(1); const c = h.b.Neck.getWorldPosition(V()).add(V(0, 0.05, 0)), kd = c.clone().sub(e).normalize(); H.set(-1, { at: c.addScaledVector(dir, -0.02), k: kd, n: V(-dir.x, -0.4, -dir.z), pose: t > 13.6 ? F : G, rate: 8, out: 0.7, down: -0.4 }); } else H.hide();
        } else {   // 밖: 목덜미를 잡고 뒷걸음
          const u = t - CUT, s = 1.35 * Math.max(0, u - 0.2), ph = s * 5.4, dv = V(0.62, 0, 0.78).normalize(); S.dgp = out.c.clone().addScaledVector(dv, s * 0.75); h.root.position.set(S.dgp.x - dv.x * 1.34, S.L.floorAt(S.dgp.x, S.dgp.z), S.dgp.z - dv.z * 1.34); h.root.rotation.y = Math.atan2(dv.x, dv.z); h.base.copy(h.root.position); h.brain.faceYaw = null; Object.assign(h.actor.o, { ph, pull: 0.7, agony: 0.5 + 0.4 * Math.sin(u * 3) }); S.dgv = dv;
          const nk = h.b.Neck.getWorldPosition(V()).add(V(0, 0.01, 0)); H.shake = 0.3; H.set(-1, { at: nk, k: V(-dv.x * 0.5, -0.86, -dv.z * 0.5), n: V(-dv.x, 0.2, -dv.z), pose: F, rate: 26, out: 0.5, down: -0.55 });
        }
      },
      cam: (t) => {
        if (t >= CUT) { const s = 1.35 * Math.max(0, t - CUT - 0.2) * 0.75, dv = V(0.62, 0, 0.78).normalize(), p = out.me.clone().addScaledVector(dv, s), y = S.L.floorAt(p.x, p.z), c = out.c.clone().addScaledVector(dv, s); return { pos: V(p.x, y + 1.12, p.z), look: V(c.x - dv.x * 1.3, y + keys(t, [[CUT, 0.45], [T, 0.8]]), c.z - dv.z * 1.3), fov: o.camera.userData.base || 75, sway: 0.012 }; }
        const f = face(), b = belly(), kn = W(2.5, 1.02, 1.0), near = W(2.52, 0.92, 0.7), leg = h.nodes.LeftLeg.getWorldPosition(V());
        return { pos: keys(t, [[0, W(1.95, 1.64, 5.0)], [1.7, W(1.95, 1.62, 3.2)], [2.9, W(2.35, 1.5, 1.9)], [4.0, kn], [6.6, kn], [8.6, near], [11.2, near], [13.0, kn], [15.2, W(2.9, 1.1, 0.0)], [CUT, W(2.9, 1.15, 0.0)]]), look: keys(t, [[0, W(1.7, 0.9, 0)], [0.9, W(-0.5, 0.3, 1.9)], [1.9, W(1.6, 0.2, 0.9)], [2.7, f], [3.1, f], [3.8, leg.clone().lerp(b, 0.25)], [4.7, b], [5.8, b.clone().lerp(f, 0.35)], [7.0, f], [11.4, f], [12.6, b.clone().lerp(f, 0.5)], [13.6, f.clone().add(V(0, -0.1, 0))], [CUT, f]]), fov: keys(t, [[0, 74], [2.9, 68], [4, 66], [7.4, 54], [11.8, 54], [13, 64]]), sway: t < 4 ? 0.02 : 0.011 };
      },
      end: () => { S.hands.hide(); S.hands.shake = 0; st.dim = 1; gloveBlood.value = 1; if (h?.tq) h.tq.visible = true; st.battle.noTags = false; st.shield = 3; const dv = S.dgv || V(0.62, 0, 0.78).normalize(), c = S.dgp || out.c, p = o.player.position(), x = c.x + dv.x * 0.75, z = c.z + dv.z * 0.75; S.begin = { c: [c.x, c.z], dir: Math.atan2(dv.x, dv.z) }; o.player.teleport(x - p.x, S.L.floorAt(x, z) - S.L.floorAt(p.x, p.z), z - p.z); o.player.yaw = Math.atan2(dv.x, dv.z); o.player.pitch = -0.25; o.player.stanceQueued = 1; },
    };
  }

  // 통신동의 숨진 병사들: 등을 대고 비틀린 사람 · 엎어진 사람 · 벽 앞에 꺾인 사람
  bodies(W) {
    this.bled = false; const C = this.cast, ok = (id) => C.by(id)?.def.look;
    this.pose('dead1', W(-0.5, 0, 2.25), 2.0, 'lie', { limp: true, turnDead: 0.95, twist: 0.42, side: 0.16, armL: [-0.62, 1.42, 0.08], armR: [0.2, 0.78, -0.12], legs: { Left: [-0.3, 0.12, -0.05], Right: [0.34, 0.2, 0.02] }, knees: { Right: [1.1, 0.6, -0.5] } });
    this.pose('dead2', W(-1.45, 0.06, -0.35), 1.86, 'lie', { limp: true, prone: true, lift: 0.19, turnDead: -1.0, twist: -0.3, armL: [-0.36, 1.86, -0.1], armR: [0.44, 1.1, -0.08], legs: { Left: [-0.32, 0.14, -0.02], Right: [0.16, 0.05, 0.0] }, knees: { Left: [-1.1, 0.7, -0.7] } });
    if (ok('dead3')) this.pose('dead3', W(3.35, 0, -2.75), -0.55, 'lie', { limp: true, turnDead: -0.9, twist: -0.5, side: -0.2, armL: [-0.3, 0.8, -0.14], armR: [0.66, 1.5, 0.08], legs: { Right: [0.3, 0.14, 0.0], Left: [-0.3, 0.16, 0.02] }, knees: { Left: [-1.0, 0.7, -0.6] } });
  }
  // 고인 피 · 튄 피
  bleedOut(h, W) {
    const B = this.st.blood, at = (s, b) => s.b[b].getWorldPosition(V()); B.clear(); const hb = at(h, 'Hips'); B.pool(hb.clone().add(V(0.1, 0, 0.12)), 0.86, 12, 0.6); B.pool(at(h, 'Spine').add(V(-0.1, 0, 0.2)), 0.5, 16, 3.1); B.pool(h.nodes.LeftLeg.getWorldPosition(V()).add(V(0.12, 0, 0.1)), 0.34, 11, 2);
    for (const [id, bone, r, limb, lr] of [['dead1', 'Spine', 0.78, 'LeftLeg', 0.55], ['dead2', 'Spine', 0.72, 'RightForeArm', 0.42], ['dead3', 'Spine', 0.7, 'RightLeg', 0.5]]) { const s = this.cast.by(id); if (!s?.root.visible) continue; B.pool(at(s, bone), r, 0, r * 9); B.pool(s.nodes[limb].getWorldPosition(V()), lr, 0, lr * 7); }
    B.spray(W(4.29, 1.02, -2.1), V(-1, 0, 0), 1.5); B.spray(W(2.55, 0.95, -3.29), V(0, 0, 1), 1.5, 0.3); for (let i = 0; i < 6; i++) B.smear(W(0.5 - i * 0.17, 0, 1.4 + i * 0.12), -1.0, 0.5, 0.34);
  }

  // ═════ 3. 의무대 → 병실 → 6년 후 ═════
  ending() {
    const S = this, o = this.o, st = this.st, L = this.L, A = L.aid, R = L.rooms, au = o.audio, hands = this.hands, seg = [];
    // ── 의무대: 들것에 눕히고, 잡고 있던 손에서 힘이 빠짐 ──
    { const at = (x, y, z) => { const [a, b] = A.at(x, z); return V(a, A.y + y, b); }, hd = V(); let h = null; const cot = at(2.7, 0.665, -0.78), eye = at(3.42, 1.34, -2.15);   // 들것: 발 = 서쪽
      seg.push({ T: 12.6, fadeIn: 0.7,
        start: () => { st.battle.noTags = true; S.room(null); for (const a of st.battle.allies) if (a.def.id !== 'ortiz') a.root.visible = false; h = S.pose('wound', cot, HP, 'lie', { wound: [0.03, 1.02, -0.16], turn: 0.4, reach: hd, look: o.camera.position }); hd.copy(at(3.2, 0.98, -1.95));
          const oz = st.battle.by('ortiz'); if (oz) { oz.brain.script = {}; const p = at(1.98, 0, -1.75); oz.root.visible = true; oz.root.position.copy(p); oz.root.rotation.y = PI; oz.base.copy(p); oz.rifle.visible = false; act(oz).to('treat', { at: V(), stand: true }).cut(); S.oz = oz; oz.brain.script = { look: [p.x, p.z + 1], aim: 0 }; }
          const m = S.pose('medic2', at(2.5, 0, 0.55), HP * 1.02 - PI, 'stand', { hold: V() }); S.md = m; },
        lines: [], events: [[0.9, () => { h.actor.cough = 0.05; st.speak('echo/h_gasp2', HZ, '(끊어지는 숨소리)', { dur: 1.5 }); }], [2.7, () => st.speak('echo/m_bleed', '의무병', '출혈이 심합니다. 압박 붕대 준비해 주십시오.')], [6.0, () => st.cut.line(ME, '…헤이즈. 다 왔어. 나 봐.', 2.6)], [8.6, () => { h.actor.to('lie', { ...h.actor.o, limp: true, reach: null }, 1.5); au.muffle?.(5, 0.35); }], [9.5, () => st.cut.line(ME, '…헤이즈? 헤이즈!', 2.2)], [10.4, () => st.cut.line('의무병', '쇼크다! 수액 열어! 후송기 불러!', 2.2)]],
        tick: (dt, t, cs) => {
          const b = h.b.Spine.getWorldPosition(V()).add(V(0, 0.13, 0)), oz = S.oz; if (oz?.actor) { oz.actor.o.at = b.clone().add(V(0, 0.01 * Math.sin(t * 6), 0)); } if (S.md?.actor) S.md.actor.o.hold = h.nodes.LeftLeg.getWorldPosition(V()).lerp(h.nodes.RightLeg.getWorldPosition(V()), 0.5).add(V(0, 0.22, 0));
          h.actor.o.agony = 0.8; const hw = h.b.LeftHand.getWorldPosition(V()), pw = hw.clone().add(V(0, 0, 0)), let_ = sm(span(t, 9.0, 9.8)); hands.shake = 0.5; const e = o.camera.position, kd = hw.clone().sub(e).setY(0).normalize();
          hands.set(-1, { at: pw.clone().add(V(0, -0.035, 0)).lerp(S.hw0 || pw, let_), k: kd.clone().add(V(0, -0.1, 0)), n: V(0, 1, 0), pose: t < 9.1 ? G : HAND_POSES.open, rate: 14, out: 0.8, down: -0.6 }); if (t < 8.6) S.hw0 = pw.clone().add(V(0, -0.02, 0)); hands.set(1, { at: pw.clone().add(V(0.01, 0.045, 0)).lerp((S.hw0 || pw).clone().add(V(0, 0.09, 0)), let_), k: kd.clone().add(V(-0.35, -0.25, 0)), n: V(0, -1, 0), pose: t < 9.1 ? G : HAND_POSES.open, rate: 12, out: 0.8, down: -0.6 });
          cs.black = Math.max(sm(span(t, 10.6, 12.2)), 1 - sm(span(t, 0, 0.8))); },
        cam: (t) => { const f = h.b.Head.getWorldPosition(V()).add(V(0, 0.05, 0)), b = h.b.Spine1.getWorldPosition(V()); return { pos: keys(t, [[0, eye.clone().add(V(-0.5, 0.25, 0.1))], [2.4, eye], [12, eye.clone().add(V(0, -0.06, -0.04))]]), look: keys(t, [[0, b], [1.6, f], [2.9, b.clone().lerp(S.oz ? S.oz.b.Head.getWorldPosition(V()) : f, 0.5)], [5.0, b], [6.2, f], [8.8, f], [9.4, h.b.LeftHand.getWorldPosition(V())], [10.4, f]]), fov: keys(t, [[0, 68], [6, 58], [9, 50]]), sway: 0.012 }; },
        end: () => { hands.hide(); hands.shake = 0; S.cast.hide(); if (S.oz) { S.oz.rifle.visible = true; S.oz.actor?.clear(); } } }); }
    // ── 암전: 심박 모니터 ──
    { let n = 0; seg.push({ T: 3.8, start: () => { n = 0; gloveBlood.value = 0; S.room('room'); }, tick: (dt, t, cs) => { cs.black = 1; if (t > 0.7 + n * 0.92) { n++; S.beep(); } }, cam: () => ({ pos: V(OP.room[0] - 0.9, OP.room[1] + 1.2, OP.room[2] - 0.85), look: V(OP.room[0] + 1.5, OP.room[1] + 1.2, OP.room[2] - 2.1), fov: 50 }) }); }
    // ── 병실 ──
    { const [rx, ry, rz] = OP.room, P = (x, y, z) => V(rx + x, ry + y, rz + z), T = 37; let h = null, nb = 0, take = 0; const E = P(-0.92, 1.2, -0.78), B = R.bed, tbl = P(-0.56, 0.683, -2.13), RG = S.rg ||= S.add(ring(true)), CH = S.ch ||= S.add(chart());
      seg.push({ T, fadeIn: 2.4,
        start: () => { nb = 0; take = 0; h = S.pose('ward', V(B.x, B.y, B.z), PI, 'bed', { tilt: B.tilt, bow: 0.12, away: 1, cover: 0, sob: 0.5, lap: { Left: [-0.17, 0.225, -0.17], Right: [0.02, 0.235, -0.1] } }); for (const f of ['LeftFoot', 'RightFoot']) h.nodes[f].scale.setScalar(0.02); RG.visible = CH.visible = true; RG.position.copy(tbl); RG.rotation.set(0, 0.7, 0); CH.position.copy(P(-0.72, 0.683, -2.3)); CH.rotation.set(0, 0.35, 0); R.room.show(true); },
        events: [[0.8, (cs) => S.cap(cs, '11일 뒤', '육군 후송병원 · 병실', 4.6)], [6.0, () => st.cut.line('진단서', '척수 완전 손상, 하반신 마비. 골반 · 복부 장기의 영구 손상. 회복을 기대하기 어려움.', 4.4)], [14.4, () => st.speak('echo/w_wait', ME, '그런 말 하지 마. 기다린다고 했잖아.', { dur: 3.6 })], [19.4, () => st.speak('echo/h_stop', HZ, '기다린다고 내가 예전으로 돌아가진 않아. …미안해. 우리, 여기까지만 하자.', { dur: 6.2 })], [27.4, () => { au.one?.(['act/swap1'], 0.12); }]],
        tick: (dt, t, cs) => {
          if (t > nb * 1.08) { nb++; S.beep2 = (S.beep2 || 0) + 1; au.tone({ f0: 988, f1: 988, dec: 0.1, peak: t > 26 ? 0.022 : 0.04, type: 'sine' }); }
          h.actor.o.sob = keys(t, [[0, 0.35], [17, 0.35], [21, 0.9], [27, 0.6], [T, 0.4]]); h.actor.o.bow = keys(t, [[0, 0.1], [18, 0.1], [21, 0.3], [T, 0.34]]);
          // 레이스: 아무 말 없이 협탁의 반지를 집어 손에 쥠
          if (t > 26.4) { const go = sm(span(t, 26.4, 28.2)), back = sm(span(t, 28.9, 31.2)), e = o.camera.position, rest = P(-0.72, 0.52, -1.18), hold = P(-0.74, 0.72, -1.22), p = rest.clone().lerp(tbl.clone().add(V(-0.012, 0.045, 0.045)), go).lerp(hold, back); hands.set(-1, { at: p, k: V(0.12 - 0.05 * back, -0.35 + 0.35 * back, -1), n: V(0.1, back > 0.4 ? 1 : -1, back > 0.4 ? 0.35 : -0.2), pose: t > 32.6 ? F : t > 28.4 && t < 30.4 ? G : t >= 30.4 ? RX : RX, rate: 9, out: 0.8, down: -0.7 }); void e; if (t > 28.6) { take = 1; RG.position.copy(p).add(back > 0.4 ? V(0.0, 0.017, -0.012) : V(0.01, -0.02, -0.03)); RG.rotation.x = -0.6 * back; } if (t > 33) RG.visible = false; } else hands.hide();
          cs.black = Math.max(1 - sm(span(t, 0, 2.4)), sm(span(t, T - 2.4, T - 0.4))); void take; },
        cam: (t) => { const f = h.b.Head.getWorldPosition(V()), wc = P(1.6, 0.7, 0.95), fold = P(-0.1, 0.62, -1.3); return { pos: keys(t, [[0, E], [12, E], [22, E.clone().add(V(0.05, 0.02, -0.05))], [27, E.clone().add(V(0, -0.02, -0.12))], [T, E.clone().add(V(0, -0.05, -0.05))]]), look: keys(t, [[0, wc], [3.4, wc], [5.4, CH.position.clone().add(V(0.02, 0, 0.02))], [9.0, CH.position.clone().add(V(0.02, 0, 0.02))], [10.0, RG.visible && t < 26 ? tbl : tbl], [11.8, tbl], [13.4, f], [25.2, f], [26.8, tbl], [28.9, tbl], [30.8, P(-0.74, 0.72, -1.22)], [T, P(-0.74, 0.7, -1.22)]]), fov: keys(t, [[0, 58], [3.6, 52], [5.6, 30], [9.0, 28], [10, 24], [11.8, 24], [13.6, 44], [19, 40], [25.2, 38], [27, 50], [31, 48], [T, 46]]), sway: 0.004 }; void fold; },
        end: () => { hands.hide(); RG.visible = CH.visible = false; S.cast.hide(); } }); }
    // ── 6 YEARS LATER ──
    seg.push({ T: 4.6, start: () => { S.room('hall'); }, events: [[0.5, (cs) => { cs.title('', '6 YEARS LATER', '6년 후'); au.actHit?.(); }], [3.5, (cs) => cs.title()]], tick: (dt, t, cs) => { cs.black = 1; }, cam: () => ({ pos: V(OP.hall[0], OP.hall[1] + 1.2, OP.hall[2]), look: V(OP.hall[0] - 2, OP.hall[1] + 1.2, OP.hall[2]), fov: 55 }) });
    // ── 브리핑룸 앞 복도: 베어 · 불워크와 첫 만남 ──
    { const [hx, hy, hz] = OP.hall, P = (x, y, z) => V(hx + x, hy + y, hz + z), T = 34.5, sit = P(0.15, 1.2, 0.98), M = S.old ||= S.add(foldedMemo()), PO = S.po ||= S.add(pouch(S.lib)); let bear = null, bull = null, step = 0, me = null;
      const X = (t, x1, d) => keys(t, [[d, -7.2], [d + 5.2, x1]]);
      seg.push({ T, fadeIn: 2,
        start: () => { const c = S.ops; bear = c?.by('bear'); bull = c?.by('bulwark'); if (bear) { c.put('bear', P(-7, 0, -0.35), -HP); c.put('bulwark', P(-7.9, 0, 0.1), -HP); act(bear).clear?.(); } me = S.cast.by('me')?.def.look ? S.pose('me', P(0.15, 0, 1.12), 0, 'seat', { seatY: 0.468, foot: 0.42, legs: 0.2, lean: 0.1, hands: null }) : null; M.visible = PO.visible = true; },
        events: [[0.9, (cs) => S.cap(cs, '특수작전기지 · 0755', '브리핑룸 앞 복도', 4.4)], [4.2, () => st.cut.line(HZ + ' · 메모', '…너 또 시야 좁아졌지?', 3.2)], [15.6, () => st.speak('echo/b_new', '베어', '새 팀장님이십니까? 표정이 좀 굳어 계십니다.', { dur: 3.4 })], [19.4, () => st.speak('echo/u_quiet', '불워크', '조용한 분이시네요. 그런데 발소리는 깔끔하십니다.', { dur: 3.3 })], [25.0, () => st.speak('echo/w_brief', ME, '브리핑 시작하죠. 5분 늦었습니다.', { dur: 3.2 })], [22.6, () => au.one?.(['act/swap1', 'act/swap2'], 0.35)], [28.8, () => au.door?.('open', 0.7, 'metal')]],
        tick: (dt, t, cs) => {
          const e = o.camera.position, C = o.camera, fw = C.getWorldDirection(V()); const walk = (s, x1, z1, d, lead) => { if (!s) return; const x = X(t, x1, d), v = Math.abs(X(t + 0.05, x1, d) - x) / 0.05, going = v > 0.08; let p = P(x, 0, z1), yaw = -HP; if (!going && t > d + 4) yaw = Math.atan2(-(e.x - p.x), -(e.z - p.z)); if (t > 26.6) { const k = sm(span(t, 26.6, 28.6)); void k; } s.root.position.copy(p); s.base.copy(p); s.lastP?.copy(p); s.brain.speed = going ? v : 0; s.brain.faceYaw = yaw; if (going) s.root.rotation.y = yaw; if (going && (step -= dt) < 0) { step = 0.31; const dd = Math.abs(p.x - e.x); au.one?.(['step/con1', 'step/con2', 'step/con3'], 0.5 * 5 / (5 + dd), { pan: -0.6, j: 0.1 }); } void lead; if (s.actor || t > d + 4) act(s).o.look = e; };
          walk(bear, -1.35, -0.42, 8.4); walk(bull, -2.35, -0.02, 8.9);
          // 메모를 보다가, 발소리에 접어 파우치에 넣고 일어섬
          const put = sm(span(t, 10.2, 12.2)), gone = sm(span(t, 13.0, 14.2)), rt = V().crossVectors(fw, UP).normalize(), mp = P(0.17, 0.86, 0.62), pp = P(0.05, 0.72, 0.66); PO.visible = t < 14.2 && t > 0; M.visible = t < 12.3; const lowP = P(0.34, 0.45, 1.05);
          const q = mp.clone().lerp(pp.clone().add(V(0.02, 0.05, 0)), put); const fr = facePaper(M, q, e, UP, -0.06); PO.position.copy(P(-0.04, 0.6, 0.66).lerp(pp, sm(span(t, 8.8, 10.2))).lerp(lowP, gone)); PO.rotation.set(0.35, 0.2, 0);
          if (t < 14.3) { hands.set(1, { at: (t < 12.4 ? q.clone().addScaledVector(fr.x, 0.062).addScaledVector(fr.z, 0.03).addScaledVector(fr.y, -0.014) : PO.position.clone().add(V(0.06, 0, 0.01))), k: t < 12.4 ? fr.x.clone().multiplyScalar(-0.85).addScaledVector(fr.z, -0.5) : V(-0.8, 0.1, -0.5), n: t < 12.4 ? fr.y : V(-0.4, 0.3, 0.8), pose: G, rate: 12, out: 0.7, down: -0.7 }); if (t < 8.6) hands.set(-1, { at: q.clone().addScaledVector(fr.x, -0.062).addScaledVector(fr.z, 0.035).addScaledVector(fr.y, -0.014), k: fr.x.clone().multiplyScalar(0.85).addScaledVector(fr.z, -0.5), n: fr.y, pose: G, rate: 12, out: 0.7, down: -0.7 }); else hands.set(-1, { at: PO.position.clone().add(V(-0.03, -0.01, 0.02)), k: V(0.3, 0.05, -1), n: V(0.1, 1, 0), pose: G, rate: 9, out: 0.7, down: -0.7 }); } else hands.hide();
          if (me) me.root.visible = t < 22.4; cs.black = Math.max(1 - sm(span(t, 0, 2)), sm(span(t, 30.4, 32.0))); if (t > 32 && !S.tit) { S.tit = true; cs.title('프롤로그 · 끝', '잔향의 항로', '다음 — 본편 1 · 항만 잠입'); } void rt; },
        cam: (t) => {
          const hd = (s, dy = 0.04) => s ? s.b.Head.getWorldPosition(V()).add(V(0, dy, 0)) : P(-1.4, 1.75, -0.3), st_ = P(0.0, 1.68, 0.42), door = P(0.4, 1.55, -1.4), mp = P(0.17, 0.86, 0.62), W0 = P(-6.4, 1.3, -0.2);
          return { pos: keys(t, [[0, sit], [21.8, sit], [24.2, st_], [27.2, st_], [30.6, P(0.36, 1.68, -0.55)]]), look: keys(t, [[0, mp], [7.4, mp], [9.2, W0], [10.0, W0], [10.9, P(0.05, 0.75, 0.6)], [13.0, P(0.05, 0.72, 0.6)], [14.4, hd(bear)], [18.8, hd(bear)], [20.0, hd(bull)], [22.4, hd(bull)], [24.4, hd(bear, -0.02).lerp(hd(bull), 0.4)], [26.8, hd(bear, -0.02).lerp(hd(bull), 0.4)], [28.6, door], [T, door]]), fov: keys(t, [[0, 46], [7.6, 48], [9.4, 56], [11, 52], [14.6, 48], [22, 48], [24.4, 58], [T, 62]]), sway: 0.006 }; },
        end: () => { hands.hide(); M.visible = PO.visible = false; S.cast.hide(); S.ops?.hide(); S.tit = false; } }); }
    return S.chain(seg, { keep: true, end: () => { S.room(null); S.day = null; st.battle.noTags = false; } });
  }
  // 장면 여러 개를 이어 붙인 대본 하나로 (장면마다 자기 시각)
  chain(list, more = {}) {
    const S = this, at = []; let T = 0; for (const s of list) { at.push(T); T += s.T; } let i = -1, fired = null; const find = (t) => { let k = 0; while (k + 1 < at.length && t >= at[k + 1]) k++; return k; };
    const to = (k, cs) => { if (i >= 0) list[i].end?.(cs); i = k; fired = new Set(); cs.black = k ? 1 : cs.black; list[k].start?.(cs); cs.first = true; };
    return { T, noFadeIn: false, fadeIn: 0.1, ...more, start: (cs) => { i = -1; to(0, cs); },
      tick: (dt, t, cs) => { const k = find(t); if (k !== i) to(k, cs); const s = list[i], u = t - at[i]; (s.events || []).forEach((e, n) => { if (u >= e[0] && !fired.has(n)) { fired.add(n); e[1](cs); } }); s.tick?.(dt, u, cs); if (S.capOff && cs.t > S.capOff) { S.capOff = 0; cs.cap.classList.remove('on'); } },
      cam: (t, cs) => list[i].cam(t - at[i], cs), end: (cs, sk) => { list[i]?.end?.(cs, sk); S.capOff = 0; more.end?.(cs, sk); }, at };
  }
  // 6년 뒤의 두 사람: 요원 몸을 미리 받아 둠
  async loadOps() { const o = this.o; try { const [a, b] = await Promise.all([o.loadOp('heavy'), o.loadOp('colossal')]); this.opT = [a, b]; } catch (e) { console.warn('요원 모델', e); } }
  makeOps() { if (this.ops || !this.opT) return; this.ops = new Cast(this.st, [{ id: 'bear', tpl: this.opT[0] }, { id: 'bulwark', tpl: this.opT[1] }]).make(); }
}
