// 부상자 후송 플레이: 끌기(조끼 목덜미를 잡고 뒷걸음, 권총 조준 가능) ↔ 부축(어깨에 팔을 걸고 나란히, 조금 빠르지만 조준 불가). E 로 바꿈
//   걸음은 평소의 40~50%, 권총만 씀. 재장전하는 동안엔 손을 놓고 멈춤. 몸은 끌려가는 줄처럼 플레이어 뒤를 따라감 (뒷걸음이면 눈앞에 보임)
//   쫓아오는 적: 멀리서(20~36m) 잘 못 맞히는 두세 명을 이어서 내보냄. 말과 신음은 겹치지 않게 번갈아
import * as THREE from 'three';
import { act } from './act.js';
import { HAND_POSES } from './povHands.js';
import { SLOT_ORDER } from '../weapons/config.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), nrm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ROPE = 0.8, NEAR = 0.6, BODY = 1.34;   // 잡은 손까지 거리(최대 · 최소) · 발끝에서 목덜미까지
const ME = '레이스', HZ = '헤이즈';
// [소리, 자막]. 헤이즈는 말을 하지 못함: 소리만
const SAY = [['w_hold', '내 조끼 꽉 잡아. 놓지 마.'], ['w_breathe', '내 말 들려? 말하지 말고, 숨만 쉬어.'], ['w_cover', '엄호해! 지나간다!'], ['w_clear', '비켜! 부상자다!'], ['w_west', '서쪽! 아직 서쪽에서 쏘고 있다!'], ['w_medic', '의무병! 여기다, 들것 가져와!']];
const MOAN = [['h_gasp1', '(가쁜 숨)'], ['h_gasp2', '(끊어지는 숨소리)'], ['h_gasp3', '(기침)'], ['h_scream1', '(비명)'], ['h_gasp2', '(신음)'], ['h_scream2', '(억눌린 비명)']];

export class Carry {
  // hayes: Cast 배우(Soldier) · hands: PovHands · mission: 병력 빌릴 때 · aid: 의무대 [x, z]
  constructor(story, { hayes, hands, mission, aid, phone }) { Object.assign(this, { st: story, o: story.o, h: hayes, hands, mission, aid, phone }); this.on = false; this.it = { type: 'aid', id: 'hayes', pos: V(), enabled: false, label: '헤이즈 부축하기', act: '부축', use: () => this.toggle() }; this.o.level.interactables.push(this.it); }
  begin(collar, dir, mode = 'drag') {
    const { player, weapons } = this.o; if (this.on) this.end();
    this.on = true; this.mode = mode; this.C = V(collar[0], 0, collar[1]); this.dir = V(Math.sin(dir), 0, Math.cos(dir)); this.last = player.position().clone?.() || V(player.position().x, 0, player.position().z); this.ph = 0; this.v = 0; this.agony = 0.7; this.lag = 0; this.t = 0; this.free = 0; this.sw = 0;
    this.keep = { banned: weapons.banned, noJump: player.noJump, onNoJump: player.onNoJump, noSprint: player.noSprint }; weapons.banned = new Set(SLOT_ORDER.filter(k => k !== 'pistol')); weapons.interrupt(); if (weapons.current !== 'pistol') { weapons.switchTo = null; weapons.select('pistol'); }
    player.carrying = player.noJump = player.noSprint = true; player.onNoJump = () => {}; this.h.root.visible = true; this.h.rifle.visible = false; this.pose(); act(this.h).cut(); this.sayT = 2.2; this.moanT = 5; this.last1 = this.last2 = null; this.near = false; this.foeT = 1.2; this.boomT = 6; this.foes = []; this.it.enabled = true;
  }
  end() {
    if (!this.on) return; this.on = false; const { player, weapons } = this.o, K = this.keep; weapons.banned = K.banned; player.carrying = false; player.noJump = K.noJump; player.onNoJump = K.onNoJump; player.noSprint = K.noSprint; player.walkMul = 1; player.fixStance = null; this.hands.hide(); this.it.enabled = false;
    const L = weapons.models.pistol?.arms?.l; if (L) L.group.visible = true;
  }
  toggle() { if (!this.on || this.sw > 0) return; this.mode = this.mode === 'drag' ? 'prop' : 'drag'; this.sw = 0.9; this.agony = 1; this.o.audio.one?.(['act/swap1', 'act/swap2'], 0.5); if (this.moanT > 0.6) this.moanT = 0.35; if (this.mode === 'drag') { const p = this.o.player.position(), y = this.o.player.yaw; this.C.set(p.x - Math.sin(y) * ROPE, 0, p.z - Math.cos(y) * ROPE); this.dir.set(Math.sin(y), 0, Math.cos(y)); } this.pose(); }
  pose() {
    const a = act(this.h), drag = this.mode === 'drag'; this.po ||= {}; this.po.wound = [0.03, 1.03, -0.15]; this.po.side = -0.16; a.to(drag ? 'drag' : 'prop', this.po, 5); if (a.k.drag + a.k.prop < 0.01) a.cut();
    this.it.label = drag ? '헤이즈 부축하기' : '헤이즈 끌기'; this.it.act = drag ? '부축' : '끌기';
  }
  floor(x, z) { return (this.o.level.story?.floorAt || this.o.level.ground)(x, z); }
  // 무전 · 신음: 한 사람이 말하는 동안 다른 사람은 가만히
  talk(dt) {
    const S = this.st, nearAid = Math.hypot(this.o.player.position().x - this.aid[0], this.o.player.position().z - this.aid[1]) < 17; this.quietT = Math.max(0, (this.quietT || 0) - dt); if (this.quietT > 0) return;
    if (nearAid && !this.near) { this.near = true; this.quietT = (S.speak('echo/w_there', ME, '저기야. 바로 저기 의무대야.') || 2) + 0.8; return; }
    this.sayT -= dt; this.moanT -= dt; const pick = (L, k) => { let r; do r = L[Math.floor(Math.random() * L.length)]; while (r === this[k]); this[k] = r; return r; };
    if (this.moanT <= 0) { const m = pick(MOAN, 'last1'); this.agony = /scream/.test(m[0]) ? 1 : 0.75; this.quietT = (S.speak('echo/' + m[0], HZ, m[1], { vol: 0.95 }) || 1) + 0.5; this.moanT = 4.6 + Math.random() * 4; }
    else if (this.sayT <= 0) { const m = pick(SAY, 'last2'); this.quietT = (S.speak('echo/' + m[0], ME, m[1]) || 2) + 0.7; this.sayT = 6 + Math.random() * 4.5; if (m[0] === 'w_breathe') this.moanT = 0.4; }
  }
  // 적: 멀찍이 안 보이는 곳에서 나와 자리를 잡고 띄엄띄엄 쏨. 의무대 가까이에서는 더 나오지 않음
  chase(dt) {
    const { player, camera } = this.o, p = player.position(), nav = this.st.battle.nav; this.foes = this.foes.filter(d => d.alive); this.foeT -= dt; this.boomT -= dt;
    if (this.boomT <= 0) { this.boomT = 7 + Math.random() * 7; const a = Math.random() * 6.28, r = 13 + Math.random() * 14, x = clamp(p.x + Math.cos(a) * r - 5, -44, 40), z = clamp(p.z + Math.sin(a) * r, -40, 30); if (Math.hypot(x - this.aid[0], z - this.aid[1]) > 12) { this.o.audio.whistle?.(0.7); this.st.seq([[0.75, () => this.st.boom([x, this.floor(x, z) + 0.2, z], 1.1)]]); this.agony = Math.max(this.agony, 0.6); } }
    if (this.foeT > 0 || this.foes.length >= (this.phone ? 2 : 3) || Math.hypot(p.x - this.aid[0], p.z - this.aid[1]) < 15) return; this.foeT = 0.4;
    for (let n = 0; n < 6; n++) {
      const a = Math.PI + (Math.random() - 0.5) * 1.5, r = 21 + Math.random() * 13, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, j = nav.near(x, z, 2.5); if (j < 0) continue; const q = V(nav.px(j), 0, nav.pz(j)); q.y = this.floor(q.x, q.z); if (q.x < -66 || Math.hypot(q.x - p.x, q.z - p.z) < 18) continue;
      const eye = q.clone().setY(q.y + 1.4), d = eye.clone().sub(camera.position), l = d.length(); d.divideScalar(l); const seen = camera.getWorldDirection(V()).dot(d) > 0.45 && !this.o.physics.ray(camera.position, d, l - 0.4, player.collider); if (seen) continue;
      const s = this.mission.take(); if (!s) return; this.o.foes.spawn(s, q, Math.atan2(-(p.x - q.x), -(p.z - q.z)), { hp: 55, boost: 0.3, eye: camera.position }); this.st.unit(s, { leash: 6.5, gun: { dmg: 4, burst: [2, 4], gap: 0.13, rest: [1.5, 2.8] } }); this.foes.push(s); this.foeT = 2.6 + Math.random() * 2.4; return;
    }
  }
  update(dt) {
    if (!this.on) return; const { player, weapons, camera } = this.o, p = player.position(), h = this.h, po = this.po, drag = this.mode === 'drag'; this.t += dt; this.sw = Math.max(0, this.sw - dt);
    if (player.cine) return;
    const mx = p.x - this.last.x, mz = p.z - this.last.z, mv = Math.min(0.3, Math.hypot(mx, mz)); this.last.set(p.x, 0, p.z); this.v += (mv / Math.max(dt, 1e-3) - this.v) * Math.min(1, dt * 6); this.ph += mv * (drag ? 5.4 : 5.8);
    const pull = clamp(this.v / 1.5), rl = weapons.isReloading(); this.free += ((rl || this.sw > 0.45 ? 1 : 0) - this.free) * Math.min(1, dt * 9);
    // 걸음: 힘을 줄 때마다 조금씩 끌려옴
    player.fixStance = drag ? 1 : 0; const st = 0.5 + 0.5 * Math.sin(this.ph); player.walkMul = rl || this.sw > 0.2 ? 0.02 : drag ? 0.72 + 0.26 * st : 0.5 + 0.1 * st;
    this.agony = Math.max(0, this.agony - dt * 0.55); po.pull = pull; po.ph = this.ph; po.agony = Math.min(1, this.agony);
    const Y = this.floor(p.x, p.z), yaw = player.yaw, fw = V(-Math.sin(yaw), 0, -Math.cos(yaw)), rt = V(-fw.z, 0, fw.x);
    if (drag) {
      const C = this.C, d = V(C.x - p.x, 0, C.z - p.z); let l = d.length() || 1; d.divideScalar(l); const w = l > ROPE ? ROPE : l < NEAR ? NEAR : l; C.set(p.x + d.x * w, 0, p.z + d.z * w);
      // 발끝은 줄처럼 뒤따름
      const K = V(C.x - this.dir.x * BODY, 0, C.z - this.dir.z * BODY), old = this.K; if (old && old.distanceTo(K) < 1.5) K.copy(old); this.K = K; const u = V(C.x - K.x, 0, C.z - K.z); l = u.length() || 1; u.divideScalar(l); K.set(C.x - u.x * BODY, 0, C.z - u.z * BODY);
      const turn = nrm(Math.atan2(u.x, u.z) - Math.atan2(this.dir.x, this.dir.z)) / Math.max(dt, 1e-3); this.lag += (clamp(turn * 0.12, -0.22, 0.22) - this.lag) * Math.min(1, dt * 4); po.lag = this.lag; this.dir.copy(u);
      const y = this.floor(K.x, K.z), yc = this.floor(C.x, C.z); h.root.position.set(K.x, Math.max(y, yc - 0.1), K.z); h.root.rotation.y = Math.atan2(u.x, u.z);
    } else {
      this.K = null; const a = nrm(yaw - h.root.rotation.y), sway = Math.sin(this.ph) * 0.02 * pull, k = this.sw > 0 ? Math.min(1, dt * 7) : 1; h.root.rotation.y += a * Math.min(1, dt * 9); const q = V(p.x, 0, p.z).addScaledVector(rt, -0.43 + sway).addScaledVector(fw, 0.17); q.y = this.floor(q.x, q.z); h.root.position.lerp(q, k);
    }
    if (this.st.blood && h.b.Hips) { const q = h.b.Hips.getWorldPosition(V()); if (drag) this.st.blood.trail(q, 0.34); else if ((this.drip = (this.drip || 0) - mv) <= 0) { this.drip = 0.5 + Math.random() * 0.5; this.st.blood.smear(q, Math.random() * 6, 0.16, 0.12); } }
    h.base.copy(h.root.position); (h.lastP ||= V()).copy(h.root.position); h.brain.speed = 0; this.it.pos.copy(h.root.position); this.it.pos.y += 0.6; if (drag) this.it.pos.addScaledVector(this.dir, BODY * 0.8);
    // 손: 끌 때는 왼손이 목덜미를, 부축할 때는 헤이즈의 손이 내 조끼를 잡음
    if (drag) { po.over = null; const c = this.collar(); po.grip = c.wrist; po.gripK = 0; if (this.free < 0.6) this.hands.set(-1, { at: c.at, k: c.k, n: c.n, pose: HAND_POSES.fist, rate: 26, out: 0.5, down: -0.55 }); else this.hands.hide(-1); }
    else { this.hands.hide(-1); const e = camera.position; po.over = e.clone().addScaledVector(fw, 0.25).addScaledVector(rt, -0.03); po.over.y += -0.34 + Math.sin(this.ph * 2) * 0.006; }
    this.hands.update(dt, camera, yaw); const L = weapons.models.pistol?.arms?.l; if (L && weapons.current === 'pistol') L.group.visible = rl;
    this.talk(dt); this.chase(dt); if (pull > 0.4 && drag && (this.dragT = (this.dragT || 0) - dt) <= 0) { this.dragT = 0.62; this.o.audio.one?.(['hit/fall1', 'hit/fall2'], 0.12, { lp: 900, rate: 0.8 }); }
  }
  // 목덜미(뒷깃) 자리: 어깨뼈 사이 위쪽, 손은 위에서 움켜쥠
  collar() { const h = this.h; h.root.updateMatrixWorld(true); const n = h.b.Neck.getWorldPosition(V()), s = h.b.Spine2.getWorldPosition(V()), u = n.clone().sub(s).normalize(), at = n.clone().addScaledVector(u, -0.02).add(V(0, 0.01, 0)); return { at, k: V(-this.dir.x * 0.5, -0.86, -this.dir.z * 0.5), n: V(-this.dir.x, 0.2, -this.dir.z), wrist: at.clone().add(V(this.dir.x * 0.1, 0.14, this.dir.z * 0.1)) }; }
}
