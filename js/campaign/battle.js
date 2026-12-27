// 캠페인 전투: 아군 소대원 AI + 적이 플레이어와 아군 가운데 하나를 골라 싸우게 하는 층
//   소대원(Ally): 레이스를 따라 대형으로 움직임 → 적이 보이면 가까운 엄폐물에서 싸움(적 병사와 같은 두뇌) → 멀어지면 엄호하며 따라붙음
//   체력이 다하면 그 자리에 주저앉음(중상). 레이스가 E 로 일으키거나 의무병이 옴. 시간이 지나면 전사. key 대원은 쓰러지지 않음 (이야기에 필요)
//   명령(H · 터치 '분대'): 바라보는 곳을 지키기 ↔ 다시 따라오기
//   적의 과녁은 병사마다 다른 '세상(world)'을 줘서 바꿈: ai.js 의 두뇌는 camera · player · pos 만 보고 싸우므로 그 자리에 아군을 넣음
import * as THREE from 'three';
import { Soldiers } from '../enemies/soldier.js';
import { Brain, rand, diff, SPEED } from '../enemies/ai.js';
import { PLAYER_QUERY } from '../physics.js';
import { Nav } from './nav.js';
import { act, layRifle } from './act.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const FORM = [[-2.6, -1.5], [2.8, -1.8], [-5.2, 0.4], [5.4, 0.2], [-3.6, 3.4], [3.8, 3.6], [-7.8, 2.4], [8, 2.6], [0.4, 5.4], [-9.8, -0.6], [10, -0.8], [-6.2, 5.6], [6.4, 5.8]];   // 대형: [옆, 앞(-)뒤(+)]
const BLEED = 55;          // 중상 뒤 전사까지 (초)
const HURT_K = 0.42;       // 아군이 받는 피해 비율 (적 여럿에게 노려져도 버티게)
const TETHER = 21;         // 이보다 멀어지면 싸움을 끊고 따라붙음

// ───── 아군 두뇌 ─────
export class AllyBrain extends Brain {
  constructor(s, w, B, i) {
    super(s, w); this.B = B; this.i = i; this.on = true;
    this.foe = null; this.eyeV = V(); this.posV = V(); this.goal = V(); this.path = null; this.pathT = 0; this.stuck = 0; this.boundT = rand(4, 8); this.rush = 0; this.foeT = Math.random() * 0.3;
    this.downed = false; this.calmT = 9; this.sight = 1.35; this.script = null; this.gun = { dmg: 11, burst: [3, 4], gap: 0.115, rest: [1.1, 2.3] };
  }
  shotBy() {}
  suspect() {}
  // 과녁 고르기: 이미 싸움이 벌어진 적 가운데 보이는 가까운 적 (우리를 노리는 적 먼저, 한 적에게 몰리지 않게)
  pickFoe() {
    const B = this.B, me = this.s.root.position, head = this.s.head(V()), c = [];
    if (!B.hot || B.quiet) { this.foe = null; return; }
    for (const f of B.foes.list) {
      if (!f.alive || !f.root.visible || !f.brain?.on || f.held) continue; const d = flat(f.root.position, me); if (d > 78 || (f.brain.state !== 'combat' && d > 45)) continue;
      let sc = d + (f.tgt === this.s ? -7 : 0) + (f === this.foe ? -5 : 0); for (const a of B.allies) if (a !== this.s && a.alive && a.brain.foe === f) sc += 7; c.push([sc, f]);
    }
    c.sort((a, b) => a[0] - b[0]);
    for (const [, f] of c.slice(0, 3)) if (this.clearTo(head, f.head(V()))) { if (f !== this.foe) { this.foe = f; this.settle = 0; this.reactT = Math.max(this.reactT, rand(0.25, 0.7)); if (this.mode === 'hide' || this.mode === 'peek') this.mode = 'pick'; } this.sawT = 0; return; }
    if (this.foe && (!this.foe.alive || this.sawT > 4)) this.foe = null;
  }
  update(dt) {
    const s = this.s, B = this.B, me = s.root.position;
    this.sawT = (this.sawT ?? 9) + dt;
    if (this.downed) { this.quiet(0); this.speed = 0; this.run = false; this.faceYaw = null; this.crouch = 0; this.aim += (0 - this.aim) * Math.min(1, dt * 5); this.flash.visible = false; return; }
    this.foeT -= dt; if (this.foeT <= 0) { this.foeT = rand(0.28, 0.45); this.pickFoe(); }
    if (this.foe) { if (!this.foe.alive) { this.foe = null; this.foeT = rand(0.1, 0.5); } else { this.foe.head(this.eyeV); this.posV.copy(this.foe.root.position).y += 1; this.calmT = 0; } } else this.calmT += dt;
    if (this.script) { this.scripted(dt); return; }
    const A = B.anchor, da = flat(me, A), gap = flat(me, this.goal);
    // 싸움: 적 병사와 같은 엄폐 · 사격. 뒤처지면 잠깐씩 달려 따라붙음 (엄호 전진)
    this.boundT -= dt; if (this.boundT <= 0) { this.boundT = rand(5, 9); if (gap > 9 && this.foe) this.rush = 3.2; }
    if (this.foe && this.rush <= 0 && da < TETHER + (this.sawT < 1 ? 5 : 0) && !this.task) {
      s.base.copy(A); this.leashR = 15; if (this.state !== 'combat') { this.state = 'combat'; this.mode = 'pick'; this.cover = null; this.lostT = 0; }
      const D = diff(); this.boost = 0.3 / D.acc; this.lostT = Math.min(this.lostT, 5); this.lastKnown ||= this.eyeV.clone(); this.path = null;
      super.update(dt); return;
    }
    if (!this.task && s.actor?.name === 'treat') s.actor.to(null, {}, 4);
    this.rush -= dt; this.quiet(dt); if (this.evade(dt)) return;
    // 의무병 · 부축: 쓰러진 동료에게
    let g = this.goal, stop = 1.1;
    if (this.task) {
      const T = this.task; if (!T.alive || !T.brain.downed) this.task = null; else {
        g = T.root.position; stop = 1.15;
        if (flat(me, g) < 1.5) { this.speed = 0; this.run = false; this.pose(dt, 0, 0); if (s.actor?.name !== 'treat') act(s).to('treat', { at: T.b.Spine1.getWorldPosition(V()) }, 4); layRifle(s); this.faceYaw = Math.atan2(-(g.x - me.x), -(g.z - me.z)); T.brain.careT = (T.brain.careT || 0) + dt; if (T.brain.careT > 3.4) { B.raise(T, 55); this.task = null; } return; }
        s.actor?.to(null, {}, 5);
      }
    }
    const d = flat(me, g);
    if (d > stop) { const far = d > 6.5 || this.rush > 0 || B.contact > 0; this.walk(g, far ? (d > 14 ? 5.1 : 4.1) : SPEED.walk * 1.35, far, dt); this.pose(dt, 0, far ? 0.25 : 0.12); }
    else { // 자리: 전방 경계 (방금까지 싸웠으면 앉아서)
      this.speed = 0; this.run = false; this.path = null; this.stuck = 0; const fresh = this.calmT < 14 || B.contact > 0; this.pose(dt, fresh && this.i % 3 !== 1 ? 1 : 0, fresh ? 0.75 : 0.1);
      const f = B.face(this.i); this.faceYaw = Math.atan2(-f.x, -f.z) + Math.sin(performance.now() / 2600 + this.i * 2) * 0.35;
    }
  }
  quiet(dt) { if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.flash.visible = false; } this.think = 0; this.faceYaw = null; this.state = 'patrol'; this.aware = 0; }
  pose(dt, c, a) { this.crouch += (c - this.crouch) * Math.min(1, dt * 6); this.aim += (a - this.aim) * Math.min(1, dt * 5); }
  // 길을 따라 걷기 · 달리기
  walk(g, sp, run, dt) {
    sp *= this.s.slow || 1;
    const B = this.B, me = this.s.root.position; this.run = run; this.pathT -= dt;
    if (!this.path || (this.pathT <= 0 && this.pg && flat(this.pg, g) > 2.5)) {
      if (B.tick === B.pathTick) { if (!this.path) { this.speed = 0; return; } } else { B.pathTick = B.tick; this.pathT = rand(0.9, 1.6); this.pg = { x: g.x, z: g.z }; const p = B.nav.line(me.x, me.z, g.x, g.z) ? [[g.x, g.y, g.z]] : B.nav.route(me.x, me.z, g.x, g.z); this.path = p || []; }
    }
    if (!this.path.length) { this.speed = 0; if (this.pathT < 0) this.path = null; return; }
    const [x, , z] = this.path[0], t = { x, z }, before = { x: me.x, z: me.z }; const end = this.moveTo(t, sp, dt);
    if (flat(me, t) < (this.path.length > 1 ? 0.9 : 0.2)) { this.path.shift(); if (!this.path.length) this.path = null; return; }
    // 막힘: 옆 칸으로 비켜 갔다가 다시
    if (end || flat(me, before) < sp * dt * 0.25) { this.stuck += dt; if (this.stuck > 0.45) { this.stuck = 0; const k = B.nav.near(me.x + rand(-3, 3), me.z + rand(-3, 3), 4); if (k >= 0) { this.path = [[B.nav.px(k), 0, B.nav.pz(k)]]; this.pathT = 0.8; } if (++this.jam > 5 && !B.inView(me)) { this.jam = 0; B.drop(this.s, B.back()); } } } else { this.stuck = Math.max(0, this.stuck - dt); this.jam = Math.max(0, (this.jam || 0) - dt * 0.5); }
  }
  // 연출: { p:[x,z], run, crouch, aim, face(라디안) | look:[x,z], sp }
  scripted(dt) {
    const S = this.script, me = this.s.root.position; this.quiet(dt); this.run = false; this.speed = 0;
    if (S.p && Math.hypot(S.p[0] - me.x, S.p[1] - me.z) > (S.stop || 0.35)) { this.walk({ x: S.p[0], y: me.y, z: S.p[1] }, S.sp || (S.run ? 4.2 : 1.7), !!S.run, dt); this.pose(dt, 0, S.run ? 0.2 : 0.1); return; }
    this.pose(dt, S.crouch ? 1 : 0, S.aim ?? 0.1); this.faceYaw = S.look ? Math.atan2(-(S.look[0] - me.x), -(S.look[1] - me.z)) : S.face ?? null;
  }
}

// ───── 전투 전체 ─────
export class Battle {
  // o: { scene, tpl(아군 몸 | (정의) => 몸), foes(Soldiers), physics, ground, rect, player, camera, effects, audio, hud, grenades, flashTex, lite, phone, onDeath(ally), radio(who, text) }
  constructor(o) {
    this.o = o; this.foes = o.foes; this.allies = []; this.on = false; this.hot = false; this.contact = 0; this.tick = 0; this.pathTick = -1; this.t = 0;
    this.anchor = V(); this.dir = V(0, 0, -1); this.front = null; this.hold = null; this.lost = []; this.maxFoes = 4;
    this.nav = new Nav({ physics: o.physics, ground: o.ground, rect: o.rect, skip: o.player.collider });
    this.me = { me: true, cam: o.camera, player: o.player, get pos() { return o.player.position(); } };
    this.mute = Object.create(o.audio); this.mute.whiz = () => {};   // 아군을 스치는 탄은 내 귀에 휙 소리를 내지 않음
    for (const d of this.foes.list) this.adopt(d);
  }
  // 적 병사 하나: 과녁(d.tgt = 아군 | null 이면 플레이어)에 따라 세상이 바뀜
  adopt(d) {
    if (!d.brain || d.brain.w0) return; const w0 = d.brain.w0 = d.brain.w, w = Object.create(w0), me = this.me, U = () => d.tgt?.unit || me;
    Object.defineProperties(w, { camera: { get: () => U().cam }, player: { get: () => U().player }, pos: { get: () => U().pos }, ear: { value: this.o.camera }, floor: { value: this.o.ground }, audio: { get: () => d.tgt ? this.mute : w0.audio },
      onPlayerHit: { value: (dmg, from, kind, round) => d.tgt ? this.hurt(d.tgt, dmg, from, d) : w0.onPlayerHit(dmg, from, kind) } });
    d.brain.w = w;
    // 사냥하는 적의 길: 벽 · 장벽에 막히면 격자로 길을 찾아 돌아옴 (ai.js 의 곧장 나아가기 대신, 한 프레임에 한 명만 계산)
    const B = d.brain, nav = this.nav, near0 = B.advancePoint.bind(B); let way = null, wt = -9, goal = null;
    B.advancePoint = (eye) => {
      if (!this.on) return near0(eye); const me = d.root.position;
      while (way?.length && Math.hypot(way[0][0] - me.x, way[0][2] - me.z) < 0.6) way.shift();
      const old = !way?.length || this.t - wt > 5 || goal && Math.hypot(goal.x - eye.x, goal.z - eye.z) > 7;
      if (old && this.foePath !== this.tick) { this.foePath = this.tick; wt = this.t; goal = { x: eye.x, z: eye.z }; way = nav.route(me.x, me.z, eye.x, eye.z) || []; if (!way.length) return near0(eye); }
      if (!way?.length) return null; const [x, , z] = way[0], L = Math.hypot(x - me.x, z - me.z), k = Math.min(1, 6 / L), q = V(me.x + (x - me.x) * k, me.y, me.z + (z - me.z) * k);
      if (d.stuckAt && Math.hypot(d.stuckAt.x - me.x, d.stuckAt.z - me.z) < 0.25) { d.stuckN = (d.stuckN || 0) + 1; if (d.stuckN > 2) { d.stuckN = 0; const j = nav.near(me.x + rand(-5, 5), me.z + rand(-5, 5), 4); if (j < 0) { way = null; return near0(eye); } way = [[nav.px(j), 0, nav.pz(j)]]; wt = this.t - 3; return V(nav.px(j), me.y, nav.pz(j)); } } else d.stuckN = 0;
      d.stuckAt = { x: me.x, z: me.z }; return q;
    };
  }
  // ───── 소대 만들기 ───── list: [{ id, name, role, key(안 죽음), medic, hp, dmg }]
  squad(list) {
    this.defs = list; const o = this.o;
    if (!this.set) {
      const one = (def, i) => { const t = typeof o.tpl === 'function' ? o.tpl(def) : o.tpl; return { t, spot: { p: [o.rect.x0 - 60 + i * 1.5, -80, o.rect.z1 + 90], yaw: 0 } }; };
      const U = list.map(one); this.set = new Soldiers(o.scene, U[0].t, [U[0].spot], { physics: o.physics, effects: o.effects });
      for (let i = 1; i < U.length; i++) { const x = new Soldiers(o.scene, U[i].t, [U[i].spot], { physics: o.physics, effects: o.effects }); this.set.addMore(x.list); }
      const flashTex = o.flashTex;
      this.set.list.forEach((s, i) => {
        const def = s.def = list[i]; s.ally = true; s.phase = i * 1.7 + 0.4; s.woman = !!def.woman; s.manual = true; s.keep = true; s.ring.visible = false;
        const w = { physics: o.physics, effects: o.effects, audio: this.mute, hud: o.hud, grenades: o.grenades, flashTex, floor: o.ground, ear: o.camera, all: () => this.allies, onPlayerHit: (dmg, from, kind) => this.strike(s, dmg, from) };
        const B = s.brain = new AllyBrain(s, w, this, i), foeP = { get stance() { return (B.foe?.brain?.crouch || 0) > 0.5 ? 1 : 0; }, get sprinting() { return !!B.foe?.brain?.run; }, get moving() { return B.foe?.brain?.speed || 0; }, get crouched() { return (B.foe?.brain?.crouch || 0) > 0.5; }, get dead() { return !B.foe?.alive; }, cine: false, collider: o.player.collider, detectMul: 1 };
        w.player = foeP; w.camera = { position: B.eyeV, get matrixWorld() { return o.camera.matrixWorld; } }; w.pos = B.posV;
        // 적이 이 대원을 볼 때의 '플레이어' 모습
        const eye = V(), pos = V();
        s.unit = { cam: { get position() { return s.head(eye); }, get matrixWorld() { return o.camera.matrixWorld; } }, get pos() { return pos.copy(s.root.position).setY(s.root.position.y + (B.crouch > 0.5 || B.downed ? 0.55 : 1)); },
          player: { get stance() { return B.downed ? 2 : B.crouch > 0.5 ? 1 : 0; }, get sprinting() { return B.run && B.speed > 2; }, get moving() { return B.speed; }, get crouched() { return B.crouch > 0.5; }, get dead() { return !s.alive || B.downed; }, cine: false, collider: o.player.collider, detectMul: 0.9 } };
        s.tag = this.makeTag(def); o.scene.add(s.tag);
        s.help = { type: 'aid', id: 'aid-' + def.id, pos: s.root.position, enabled: false, label: `${def.name} 부축해 일으키기`, act: '구조', use: () => this.aid(s) };
      });
    }
    this.allies = this.set.list; return this.allies;
  }
  makeTag(def) {
    const mk = (txt, col, sub) => { const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = 'rgba(0,0,0,.62)'; x.lineJoin = 'round';
      x.font = '700 34px system-ui, sans-serif'; x.strokeText(txt, 128, 26); x.fillStyle = col; x.fillText(txt, 128, 26); if (sub) { x.font = '600 21px system-ui, sans-serif'; x.lineWidth = 5; x.strokeText(sub, 128, 58); x.fillStyle = 'rgba(236,240,238,.86)'; x.fillText(sub, 128, 58); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mk(def.name, '#9fd0ff', def.role), depthTest: false, depthWrite: false, transparent: true, fog: false })); s.renderOrder = 998; s.visible = false;
    s.up = s.material.map; s.dn = mk('✚ ' + def.name, '#ff7a5c', '중상'); return s;
  }
  // ───── 시작 · 되돌리기 ───── dead: 이미 전사한 대원 id
  start({ dead = [], at = null, yaw = 0, front = null } = {}) {
    this.on = true; this.hot = false; this.contact = 0; this.hold = null; this.front = front; this.lost = [...dead]; this.t = 0; this.set.ai = true;
    const p = at || this.o.player.position(); this.anchor.copy(p); this.dir.set(-Math.sin(yaw), 0, -Math.cos(yaw)); this.slots(true);
    for (const s of this.allies) {
      s.reset(); s.rise = 1; if (s.gore) s.gore.ready = false; s.manual = s.keep = true; s.ring.visible = false; const B = s.brain; B.reset(); B.on = true; B.downed = false; B.foe = null; B.task = null; B.script = null; B.path = null; B.rush = 0; B.jam = 0; B.careT = 0; B.pool = false; s.safe = s.plot = false; s.help.enabled = false; s.hp = s.def.hp || 100; s.hurtT = 9;
      if (this.lost.includes(s.def.id)) { this.set.hide(s); s.gone = true; continue; }
      s.gone = false; s.rifle.visible = true; this.drop(s, B.goal);
    }
  }
  stop() { this.on = false; for (const s of this.allies) { this.set.hide(s); s.tag.visible = false; s.help.enabled = false; } for (const d of this.foes.list) d.tgt = null; this.set?.clearCorpses(); }
  drop(s, p, yaw = null) { const k = this.nav.near(p.x, p.z, 12); if (k >= 0) s.root.position.set(this.nav.id(p.x, p.z) === k ? p.x : this.nav.px(k), this.nav.y[k], this.nav.id(p.x, p.z) === k ? p.z : this.nav.pz(k)); s.lastP?.copy(s.root.position); s.base.copy(s.root.position); s.root.rotation.y = yaw ?? Math.atan2(-this.dir.x, -this.dir.z); s.brain.path = null; }
  get alive() { return this.allies.filter(s => s.alive && !s.gone); }
  get up() { return this.allies.filter(s => s.alive && !s.gone && !s.brain.downed); }
  by(id) { return this.allies.find(s => s.def.id === id); }
  // ───── 대형 ─────
  slots(force) {
    const p = this.o.player.position(), d = this.dir;
    if (this.front) d.set(this.front[0] - p.x, 0, this.front[1] - p.z); else d.set(-Math.sin(this.o.player.yaw), 0, -Math.cos(this.o.player.yaw)).lerp(this.dir, force ? 0 : 0.6);
    if (d.lengthSq() < 9 && this.front) d.set(-Math.sin(this.o.player.yaw), 0, -Math.cos(this.o.player.yaw)); d.normalize();
    const lead = this.hold ? 0 : this.contact > 0 ? 3.5 : 0; this.anchor.set(this.hold ? this.hold.x : p.x + d.x * lead, p.y, this.hold ? this.hold.z : p.z + d.z * lead);
    let n = 0; const wide = this.contact > 0 || this.hold ? 1.35 : 1;
    for (const s of this.allies) {
      if (!s.alive || s.gone) continue; const [ox, oz] = FORM[n++ % FORM.length], x = this.anchor.x - d.z * ox * wide - d.x * oz * wide, z = this.anchor.z + d.x * ox * wide - d.z * oz * wide, k = this.nav.near(x, z, 8), G = s.brain.goal;
      if (k < 0) { G.copy(this.anchor); continue; } const same = this.nav.id(x, z) === k; G.set(same ? x : this.nav.px(k), this.nav.y[k], same ? z : this.nav.pz(k));
    }
  }
  face(i) { const d = this.dir, a = [0, 0, 0.7, -0.7, 0.25, -0.25, 1.5, -1.5, 3][i % 9]; return { x: d.x * Math.cos(a) - d.z * Math.sin(a), z: d.x * Math.sin(a) + d.z * Math.cos(a) }; }
  // 사냥하는 적이 한곳에 갇혀 싸움이 끝나지 않는 것을 막음: 11초 동안 제자리에서 제대로 못 보고 있으면 다시 나아가게, 그래도 안 되면 안 보이는 곳에서 길 앞쪽으로 옮김
  unjam(f, pp) {
    if (!f.alive || !f.root.visible || !f.brain?.on || !f.brain.hunt) return; const B = f.brain, me = f.root.position, J = f.jam || (f.jam = { x: me.x, z: me.z, t: this.t, see: this.t, n: 0 });
    if (!B.seen) J.see = this.t; if (Math.hypot(me.x - J.x, me.z - J.z) > 2.5 || this.t - J.see > 3) { J.x = me.x; J.z = me.z; J.t = this.t; if (this.t - J.see > 3) J.n = 0; return; }
    if (this.t - J.t < 11) return; J.t = this.t; B.target = null; B.cover = null; B.lostT = Math.max(B.lostT || 0, 3); B.mode = 'advance';
    if (++J.n < 2 || this.sees(me)) return;
    const w = this.nav.route(me.x, me.z, pp.x, pp.z), at = w?.find(q => Math.hypot(q[0] - me.x, q[2] - me.z) > 5 && Math.hypot(q[0] - pp.x, q[2] - pp.z) > 11 && !this.sees({ x: q[0], y: q[1], z: q[2] })) || [22, 28, 17].flatMap(r => [2.4, -2.4, 1.7, -1.7, Math.PI].map(a => { const y = this.o.player.yaw + a, k = this.nav.near(pp.x - Math.sin(y) * r, pp.z - Math.cos(y) * r, 5); return k >= 0 && [this.nav.px(k), this.nav.y[k], this.nav.pz(k)]; })).find(q => q && !this.sees({ x: q[0], y: q[1], z: q[2] }) && this.nav.path(q[0], q[2], pp.x, pp.z));
    if (at) { me.set(at[0], at[1], at[2]); f.lastP?.copy(me); J.x = me.x; J.z = me.z; J.n = 0; }
  }
  back() { const p = this.o.player.position(), y = this.o.player.yaw; for (const r of [9, 13, 7, 17]) for (const a of [0, 0.6, -0.6, 1.1, -1.1]) { const x = p.x + Math.sin(y + a) * r, z = p.z + Math.cos(y + a) * r, k = this.nav.id(x, z); if (k >= 0 && this.nav.ok(k)) return V(x, 0, z); } return V(p.x, 0, p.z); }
  inView(p, m = 1.1) { const v = V(p.x, p.y + 1, p.z), d = v.distanceTo(this.o.camera.position); v.project(this.o.camera); return v.z < 1 && Math.abs(v.x) < m && Math.abs(v.y) < m && d < 90; }
  sees(p) { if (!this.inView(p)) return false; const c = this.o.camera.position, d = V(p.x, p.y + 1.4, p.z).sub(c), l = d.length(); return !this.o.physics.ray(c, d.divideScalar(l), l - 0.4, this.o.player.collider, PLAYER_QUERY); }   // 화면 안이고 가려지지 않았는지
  // ───── 명령 ─────
  order() {
    if (!this.on || this.locked) return null;
    if (this.hold) { this.hold = null; this.o.hud.toast('소대: 다시 레이스를 따라옵니다', 1.8); return 'follow'; }
    const c = this.o.camera, d = c.getWorldDirection(V()), h = this.o.physics.ray(c.position, d, 70, this.o.player.collider, PLAYER_QUERY), q = h ? V(h.point.x - d.x * 1.2, 0, h.point.z - d.z * 1.2) : c.position.clone().addScaledVector(d, 25), k = this.nav.near(q.x, q.z, 8);
    if (k < 0) { this.o.hud.toast('그쪽은 자리가 없습니다', 1.4); return null; }
    this.hold = { x: this.nav.px(k), z: this.nav.pz(k) }; this.o.hud.toast(`소대: ${Math.round(flat(this.hold, this.o.player.position()))}m 앞 위치로 이동해 지킵니다`, 1.8); for (const s of this.up) s.brain.rush = 2.5; return 'hold';
  }
  // ───── 피해 ─────
  strike(s, dmg, from) {   // 아군이 적을 맞힘
    const f = s.brain.foe; if (!f?.alive) return; const p = f.chest(V()), dir = p.clone().sub(from).normalize(); f.tgt = this.near(f, s);
    const k = f.vip ? 0.12 : 1; if (f.vip && f.hp < 40) return;   // 우두머리는 레이스가 잡음
    f.hit(dmg * k * (s.def.dmg || 1), { dir, zone: Math.random() < 0.25 ? 'arm' : 'body', point: p, force: 1.6, ally: true });
  }
  near(f, s) { const p = this.o.player.position(); return flat(f.root.position, p) < 12 ? f.tgt ?? null : s; }
  hurt(s, dmg, from, foe) {
    const B = s.brain; if (!s.alive || B.downed || s.safe) return;
    s.hp -= dmg * HURT_K; s.hurtT = 0; s.react({ dir: s.chest(V()).sub(from) }, 'body'); { const c = s.chest(V()), d = c.clone().sub(from).normalize(); this.o.effects?.blood(c.addScaledVector(d, -0.12), d); }
    if (foe?.alive && !B.foe && this.hot) B.foe = foe;
    if (s.hp > 0) return;
    if (s.def.key || s.plot) { s.hp = 30; B.modeT = 0; B.mode = B.cover ? 'hide' : 'pick'; return; }
    this.fall(s, from);
  }
  // 맞아서 주저앉음: 휘청 → 총을 놓치고 앉아 상처를 누름 · 관통한 피 · 아래로 번지는 피 웅덩이
  fall(s, from = null) {
    const B = s.brain; if (!s.alive || B.downed) return; B.downed = true; B.downT = 0; B.careT = 0; B.task = null; B.path = null; B.dripT = 0; s.hp = 1; s.help.enabled = true;
    const c = s.chest(V()), d = from ? c.clone().sub(from).setY(0).normalize() : V(rand(-1, 1), 0, rand(-1, 1)).normalize(); this.bleed(s, c, d, true); s.disarm(d); s.downSide = Math.random() < 0.5 ? 'Left' : 'Right'; act(s).to('sit', {}, 2.6);
    for (const f of this.foes.list) if (f.tgt === s) f.tgt = null;
    this.o.radio?.(null, `${s.def.name} 중상`, 'down', s); this.o.voice?.(s, 'hurt');
  }
  // 총알이 몸을 뚫음: 살갗의 구멍 자국 + 앞뒤로 튀는 피 + 뒤쪽 바닥 핏자국
  bleed(s, at, dir, through = true) {
    const E = this.o.effects, out = through ? at.clone().addScaledVector(dir, 0.16) : null; E?.blood(at.clone().addScaledVector(dir, -0.14), dir, out);
    try { s.root.updateMatrixWorld(true); const px = s.hitMeshes.find(m => m.userData.zone === 'body'); if (px) s.wound({ proxy: px, dir, point: at.clone().addScaledVector(dir, -0.2), zone: 'body' }); } catch (e) { /* 자국 없이 */ }
  }
  // 상처에서 맥박에 맞춰 배어 나오는 피 (k: 세기)
  ooze(p, k = 1) { const E = this.o.effects, R = () => Math.random() - 0.5; for (let i = 0; i < 4 * k; i++) E.emit(p, { vel: [R() * 0.5, 0.35 + Math.random() * 0.5 * k, R() * 0.5], life: 0.4 + Math.random() * 0.25, size: [0.017, 0.012], color: 0x3a0302, opacity: 1, gravity: 9.8, drag: 0.4 }); }
  aid(s) { if (!s.brain.downed || this.aiding) return; this.o.player.locked = 1.5; this.aiding = { s, t: 0 }; this.o.audio.pickup?.(); this.o.hud.toast(`${s.def.name} 응급 처치 중…`, 1.4); }
  raise(s, hp = 70) { const B = s.brain; B.downed = false; B.careT = 0; s.pickUp(); s.actor?.to(null, {}, 3); s.down = false; s.downK = 0; s.hp = hp; s.hurtT = 0; s.help.enabled = false; B.mode = 'pick'; B.state = 'patrol'; s.rifle.visible = true; this.saved = (this.saved || 0) + 1; }
  // 전사: 몸은 그 자리에 남음. blast = 폭발에 날아감(물리) · 아니면 누운 채 힘이 빠짐(연기)
  kill(id, { blast = null, shot = null, force = 5, quiet = false } = {}) {
    const s = typeof id === 'string' ? this.by(id) : id; if (!s?.alive || s.gone) return; const B = s.brain; B.downed = false; s.help.enabled = false; s.tag.visible = false; if (!this.lost.includes(s.def.id)) this.lost.push(s.def.id);
    for (const f of this.foes.list) if (f.tgt === s) f.tgt = null; for (const a of this.allies) if (a.brain.task === s) a.brain.task = null;
    if (shot) { const c = s.chest(V()); s.actor?.clear(); s.hp = 0; s.alive = false; s.deathT = 0; s.die({ dir: shot, force: 2.2, point: c }); }   // 총에 맞아 그 자리에서 무너짐 (물리)
    else if (blast) { const c = s.chest(V()), d = c.clone().sub(blast).normalize(); s.actor?.clear(); for (let i = 0; i < 2; i++) this.o.effects.blood(c, d, c.clone().addScaledVector(d, 0.2)); s.hp = 0; s.alive = false; s.deathT = 0; s.die({ blast, force }); }
    else { const A = act(s), o = A.o; A.to('lie', { ...o, limp: true }, A.lying ? 3 : 1.5); s.gone = true; s.brain.downed = true; const p = s.b.Hips.getWorldPosition(V()); this.o.effects.bloodPool(p.setY(s.root.position.y + 0.3)); if (!s.disarmed) s.disarm(V(rand(-1, 1), 0, rand(-1, 1))); }
    if (!quiet) this.o.onDeath?.(s);
  }
  // ───── 적의 과녁 고르기 ─────
  retarget(f) {
    if (this.quiet) { f.tgt = null; return; }   // 컷신 중: 서로 쏘지 않음
    const P = this.o.player, q = f.root.position, C = [], pn = this.foes.list.reduce((n, d) => n + (d !== f && d.alive && !d.tgt && d.brain?.state === 'combat' && d.brain.lostT < 3 ? 1 : 0), 0), head = f.head(V());
    const add = (tgt, pos, eye, k) => { const d = Math.hypot(pos.x - q.x, pos.z - q.z); if (d > 105) return; const to = V(pos.x - q.x, 0, pos.z - q.z).normalize(), back = f.brain.state === 'patrol' && to.x * -Math.sin(f.root.rotation.y) + to.z * -Math.cos(f.root.rotation.y) < 0.2; C.push([d + k + (tgt === f.tgt ? -3 : 0) + (back ? 9 : 0), tgt, eye]); };
    if (!P.dead && !P.cine) add(null, P.position(), this.o.camera.position, f.vip ? -14 : pn >= this.maxFoes ? 14 : -2);
    for (const s of this.allies) if (s.alive && !s.gone && !s.brain.downed) add(s, s.root.position, s.unit.cam.position.clone(), s.safe ? 12 : 0);
    if (!C.length) { f.tgt = null; return; } C.sort((a, b) => a[0] - b[0]);
    let best = C[0]; for (const c of C.slice(0, 3)) { if (f.brain.clearTo(head, c[2])) { best = c; break; } }
    const old = f.tgt ?? null; f.tgt = best[1]; if (old !== f.tgt) { f.brain.settle = Math.min(f.brain.settle, 0.35); f.brain.think = 0; }
  }
  onShot() { this.hot = true; }   // 레이스가 쏘면 소대도 사격 개시
  // ───── 매 프레임 ─────
  update(dt, alpha) {
    if (!this.on) return; this.t += dt; this.tick++; const o = this.o, pp = o.player.position(), eye = o.camera.position;
    this.nav.step(o.phone ? 0.8 : 1.5);
    this.contact = Math.max(0, this.contact - dt); for (const f of this.foes.list) if (f.alive && f.brain?.on && f.brain.state === 'combat' && f.brain.lostT < 3 && flat(f.root.position, pp) < 85) { this.contact = 4; this.hot = true; break; }
    this.slotT = (this.slotT || 0) - dt; if (this.slotT <= 0) { this.slotT = 0.35; this.slots(); this.medic(); }
    // 적 과녁: 몇 명씩 돌아가며
    const F = this.foes.list; for (let n = 0; n < 3 && F.length; n++) { const f = F[this.fi = ((this.fi || 0) + 1) % F.length]; if (f.alive && f.root.visible && f.brain?.on && this.t - (f.tgtT || 0) > 0.55) { f.tgtT = this.t; this.retarget(f); } }
    if (F.length) this.unjam(F[this.jamI = ((this.jamI || 0) + 1) % F.length], pp);
    for (const f of F) if (f.tgt && (!f.tgt.alive || f.tgt.brain.downed)) f.tgt = null;
    // 부축
    if (this.aiding) { const A = this.aiding; A.t += dt; if (!A.s.brain.downed || o.player.dead) this.aiding = null; else if (A.t > 1.4) { this.raise(A.s); this.aiding = null; o.radio?.(A.s, '고맙습니다, 소대장님.', 'thanks', A.s); } }
    for (const s of this.allies) {
      if (s.gone || !s.alive) continue; const B = s.brain, q = s.root.position; s.hurtT += dt; if (!B.downed && s.hurtT > 5) s.hp = Math.min(s.def.hp || 100, s.hp + dt * 7);
      if (B.downed) { if (!(this.aiding?.s === s) && !B.careT) B.downT += dt; else B.careT = B.careT > 0 && !this.allies.some(a => a.brain.task === s) ? 0 : B.careT; B.dripT -= dt; if (B.dripT <= 0) { B.dripT = 1.1; if (s.root.position.distanceTo(eye) < 30) { this.ooze(s.b.Spine.getWorldPosition(V()), 0.6); if (B.downT > 2 && !B.pool) { B.pool = true; o.effects.bloodPool(s.b.Hips.getWorldPosition(V())); } } } if (B.downT > BLEED) this.kill(s); continue; }
      // 겹치지 않게 살짝 밀기
      if (!B.script && B.mode !== 'hide' && B.mode !== 'peek') { const push = (x, z, r) => { const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz); if (d < r && d > 1e-3) { const nx = q.x + dx / d * dt * 1.4, nz = q.z + dz / d * dt * 1.4, y = B.floorAt(nx, nz, q.y); if (y !== null && Math.abs(y - q.y) < 0.35 && o.physics.standClear(nx, y, nz)) { q.x = nx; q.z = nz; } } }; push(pp.x, pp.z, 1.15); for (const a of this.allies) if (a !== s && a.alive && !a.gone) push(a.root.position.x, a.root.position.z, 0.85); }
      // 너무 뒤처지면 안 보이는 뒤쪽으로 당겨 옴
      if (!B.script && !this.hold && flat(q, pp) > 48 && !this.inView(q)) { const b = this.back(); if (!this.inView(b)) this.drop(s, b); }
      s.act.run.timeScale = B.run ? clamp(B.speed / 3.5, 1, 1.45) : 1;
    }
    this.set.update(dt, eye, alpha); this.tags(eye);
  }
  // 의무병이 쓰러진 동료에게
  medic() { const m = this.up.find(s => s.def.medic); if (!m || m.brain.task || m.brain.script) return; const d = this.alive.filter(s => s.brain.downed && flat(s.root.position, m.root.position) < 40).sort((a, b) => b.brain.downT - a.brain.downT)[0]; if (d && d.brain.downT > 3 && (this.contact <= 0 || d.brain.downT > 9)) m.brain.task = d; }
  tags(eye) {
    for (const s of this.allies) { const T = s.tag, show = s.alive && !s.gone && s.root.visible && !this.noTags; if (!show) { T.visible = false; continue; }
      const dn = s.brain.downed, p = s.root.position, d = Math.max(1, p.distanceTo(eye)), far = dn ? 90 : 42; T.visible = d < far; if (!T.visible) continue; const map = dn ? T.dn : T.up; if (T.material.map !== map) T.material.map = map;
      T.position.set(p.x, p.y + (dn ? 1.35 : 2.12 - 0.42 * s.brain.crouch) + d * 0.012, p.z); const k = clamp(d * 0.052, 0.32, 3.2); T.scale.set(k * 1.6, k * 0.5, 1); T.material.opacity = dn ? 0.95 : clamp((far - d) / 14, 0, 0.85) * clamp((d - 1.4) / 1.6); }
  }
  afterStep() { this.set?.afterStep(); }
  // 저장할 상태 (체크포인트)
  save() { return { dead: [...this.lost], saved: this.saved || 0 }; }
}
