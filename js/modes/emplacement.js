// 방어 스트라타젬: 중기관총 거치포 — 사람이 붙어 쏘는 고정 무기 (PlayerVehicles 의 '움직이지 않는 탈것')
//   방패 뒤 발판에 서서(1인칭) 쌍열 중기관총을 쏨. 총은 받침대 앞쪽 좌우 22° 안에서 시선을 바로 따라가고,
//   그보다 옆을 보면 받침대가 천천히 돌아감 (한 바퀴 다 돎) → 옆 · 뒤가 약점
//   탄 600발이 전부 (재장전 · 수리 없음): 다 쓰면 버려짐 · 부서지면 잔해. 아무도 안 잡아도 적의 폭발에 다침
//   멀티: 모두의 화면에 같은 거치포가 섬. 먼저 잡은 사람 것 (동시에 잡으면 방 번호가 앞선 사람) · 방향 · 탄 · 내구도는 잡은 사람이 알려 줌
//     내구도 계산은 한 기기에서만: 잡은 사람 → 없으면 부른 사람
import * as THREE from 'three';
import { R, quatY } from '../physics.js';
import { WEAPONS } from '../weapons/config.js';
import { POST_EYE } from '../assets/postModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
const ARC = 0.385, TURN = 0.72, UP = 0.5, DOWN = -0.36;   // 총이 도는 폭(좌우) · 받침대 도는 빠르기(초당 rad) · 위아래

export const POST_VEH = { name: '중기관총 거치포', short: '거치포', hp: 1000, armor: 1, len: 1.5, wid: 1.5, hgt: 1.5, reach: 1.7, open: true, fixed: true, boom: 'bikeboom', seats: [{ role: 'post', p: POST_EYE }] };

export const postMethods = {
  // 포드에서 다 올라온 모형을 쏠 수 있는 거치포로. k: 부른 사람의 격납고 강화 (탄 · 내구도)
  addPost(kind, m, yaw, { nid, ghost = false, k = 1 } = {}) {
    const D = POST_VEH, w = this.c.physics.world, g = m.g;
    this.root.attach(g); g.scale.setScalar(1); g.rotation.set(0, yaw, 0); const p = g.position.clone();
    const body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, p.z).setRotation(quatY(yaw)));
    const col = w.createCollider(R.ColliderDesc.cylinder(0.5, 0.62).setTranslation(0, 0.5, 0), body), shield = w.createCollider(R.ColliderDesc.cuboid(0.93, 0.68, 0.06).setTranslation(0, 1.06, 0.44), body);
    const ammo = Math.round(WEAPONS.vpost.mag * k), hp = Math.round(D.hp * k);
    const v = { kind, D, m, body, col, shield, cy: 0, yaw, prevYaw: yaw, spd: 0, vy: 0, steerA: 0, hp, max: hp, dead: false, seats: [null], prev: p.clone(), curr: p.clone(), pitch: 0, roll: 0, hits: new Map(), crashCd: 0, wreckT: 0, smokeT: 0, grounded: true, hmg: null, tank: null,
      crew: new THREE.Object3D(), nid, ghost, post: { ammo, max: ammo, rot: 0, prot: 0, rv: 0, gy: 0, gp: 0, cd: 0, side: 0, kick: 0, tx: 0, emptyT: 0, by: null, seen: 0, net: null, dirty: false } };
    this.list.push(v); this.placePost(v, 1); return v;
  },
  postOf(slot) { return this.list.find(v => v.post && !v.dead && v.post.by === slot) || null; },
  // 내구도를 계산하는 기기인지: 내가 잡고 있거나, 아무도 안 잡았고 내가 부른 것
  postMine(v) { return this.ride?.v === v || (v.post.by == null && !v.ghost); },

  // ───── 매 물리 단계 ─────
  postStep(v, dt) {
    const P = v.post; P.prot = P.rot;
    if (this.ride?.v === v) {
      const off = wrap(this.c.player.yaw + Math.PI - v.yaw - P.rot), a = Math.max(0, Math.abs(off) - 0.05);
      P.rv += (Math.sign(off) * Math.min(TURN, a * 3.4) - P.rv) * Math.min(1, dt * 6); P.rot = wrap(P.rot + P.rv * dt); this.postLimit();
    } else if (P.net) {   // 동료가 잡은 거치포: 받은 방향으로 부드럽게
      const k = Math.min(1, dt * 9); P.rot = wrap(P.rot + wrap(P.net.r - P.rot) * k); P.gy += (P.net.y - P.gy) * k; P.gp += (P.net.p - P.gp) * k;
    } else P.rv = 0;
    if (P.rot !== P.prot) v.body.setNextKinematicRotation(quatY(v.yaw + P.rot));
  },
  // 시선은 총이 닿는 폭 안에서만 (매 프레임: 화면이 총보다 먼저 돌아가지 않게)
  postLimit() {
    const v = this.ride?.v; if (!v?.post) return;
    const P = v.post, { player } = this.c, base = v.yaw + P.rot; P.gy = clamp(wrap(player.yaw + Math.PI - base), -ARC, ARC);
    player.yaw = wrap(base + P.gy - Math.PI); player.pitch = P.gp = clamp(player.pitch, DOWN, UP);
  },
  placePost(v, alpha, dt = 0) {
    const P = v.post, m = v.m, rot = P.prot + wrap(P.rot - P.prot) * alpha;
    m.rot.rotation.y = rot; m.yoke.rotation.y = this.ride?.v === v ? wrap(this.c.player.yaw + Math.PI - v.yaw - rot) : P.gy;
    P.kick *= Math.max(0, 1 - dt * 22); m.gun.rotation.x = -P.gp - P.kick * 0.012; m.gun.position.z = 0.14 - P.kick * 0.028;
  },

  // ───── 사격: 두 총구가 번갈아. 조준점(시선이 닿는 곳)으로 총구에서 곧장 ─────
  postFire(dt, fire) {
    const v = this.ride.v, P = v.post, W = WEAPONS.vpost, { hud } = this.c;
    P.cd -= dt;
    if (P.ammo <= 0) {   // 다 씀: 잠깐 뒤 버리고 내려옴
      if (!P.emptyT) hud.toast('거치포 탄약을 다 썼습니다', 2);
      if ((P.emptyT += dt) > 1.1) { this.postTx(v, 'x'); this.postGone(v); } return;
    }
    if (!fire) { P.cd = Math.max(0, P.cd); return; }
    if (P.cd > 0) return;
    v.m.g.updateMatrixWorld(true); const aim = this.postAim(v);
    for (let n = 0; P.cd <= 0 && P.ammo > 0 && n < 4; n++) {
      const mz = v.m.muzzles[P.side ^= 1], o = mz.getWorldPosition(V());
      P.cd += 60 / W.rpm; P.ammo--; P.kick = 1; this.shoot('vpost', mz, aim.clone().sub(o).normalize(), 0.0045);
    }
    P.cd = Math.max(P.cd, -0.02);
  },
  postAim(v) {
    const { player, physics, dummies } = this.c, eye = player.currEye.clone(), look = this.lookDir(), prev = physics.skipBody; physics.skipBody = v.body;
    const h = physics.ray(eye, look, 140, player.collider); physics.skipBody = prev; let d = h ? h.toi : 140;
    const hit = new THREE.Raycaster(eye, look, 0, d).intersectObjects(dummies.hitAll, false).find(q => { const t = q.object.userData.dummy; return t.alive && t.root.visible; }); if (hit) d = hit.distance;
    return eye.addScaledVector(look, Math.max(3.5, d));
  },
  // 동료 화면의 예광탄이 나가는 자리
  postMuzzle(slot) { const v = this.postOf(slot); if (!v) return null; v.post.kick = 1; v.m.g.updateMatrixWorld(true); return v.m.muzzles[v.post.side ^= 1].getWorldPosition(V()); },

  // 피해 나누기: 앞쪽은 방패가 대신 맞음 · 옆과 뒤는 그대로
  postHit(v, amount, kind) {
    const f = this.hitFrom, e = this.c.player.currEye, base = v.yaw + v.post.rot, front = !f || Math.abs(wrap(Math.atan2(f.x - e.x, f.z - e.z) - base)) < 1.15; this.hitFrom = null;
    this.damage(v, amount * (front ? 1.1 : 0.3), 'hit'); return amount * (front ? kind === 'blast' ? 0.45 : 0.25 : 1);
  },
  // 다 쓴 거치포가 사라짐: 불꽃과 연기만 (피해 없음)
  postGone(v) {
    const i = this.list.indexOf(v); if (i < 0) return; const { effects, audio } = this.c, p = v.curr.clone().setY(v.curr.y + 0.7);
    for (let k = 0; k < 14; k++) effects.emit(p, { vel: [rnd(-4, 4), rnd(1, 5), rnd(-4, 4)], life: rnd(0.3, 0.7), size: [0.1, 0.04], tex: 'spark', additive: true, gravity: 12, color: 0xffd080 });
    for (let k = 0; k < 10; k++) effects.emit(p, { vel: [rnd(-1.6, 1.6), rnd(0.6, 2.4), rnd(-1.6, 1.6)], life: rnd(1.2, 2.2), size: [0.8, 3], tex: 'smoke', color: 0x5a5753, opacity: 0.5, drag: 1.4 });
    audio.podOpen?.(p.distanceTo(this.c.camera.position)); this.remove(v, i);
  },

  // ───── 멀티 ─────
  //   보내는 말: on 잡음 · off 놓음 · st 상태(0.15초마다) · hit 피해를 계산하는 기기에게 · x 다 씀 · d 부서짐
  postTx(v, a, o = {}) {
    const P = v.post; if (!v.nid) return;
    this.net?.tx({ k: 'em', id: v.nid, a, ...(a === 'hit' ? {} : { r: r3(P.rot), y: r3(P.gy), p: r3(P.gp), am: P.ammo, hp: Math.round(v.hp) }), ...o });
  },
  postNet(v, dt, now) {
    const P = v.post; P.tx -= dt;
    if (P.by != null && now - P.seen > 4) { P.by = null; P.net = null; v.seats[0] = null; }   // 잡고 있던 동료의 소식이 끊김
    const riding = this.ride?.v === v; if (P.tx > 0 || !(riding || P.dirty)) return;
    P.tx = 0.15; P.dirty = false; this.postTx(v, riding ? 'on' : 'st');
  },
  onPost(m) {
    const v = this.list.find(q => q.post && q.nid === m.id); if (!v || v.dead) return;
    const P = v.post, me = this.net?.cs?.slot | 0, riding = this.ride?.v === v;
    if (m.a === 'hit') { if (this.postMine(v)) this.damage(v, +m.d || 0, 'blast'); return; }
    if (m.a === 'x') { this.postGone(v); return; }
    if (m.a === 'd') { this.destroy(v, true); return; }
    if (m.a === 'on') {
      if (riding) { if (m.from >= me) return; this.exit(true); this.c.hud.toast('동료가 먼저 잡았습니다', 1.6); }
      P.by = m.from; P.seen = performance.now() / 1000; v.seats[0] = 'net'; P.net = { r: m.r, y: m.y, p: m.p };
    } else if (riding) return;
    else if (m.a === 'off') { P.by = null; P.net = null; v.seats[0] = null; }
    P.ammo = m.am; v.hp = m.hp;
  },
};
