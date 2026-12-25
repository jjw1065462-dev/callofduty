// 급습 용의자 움직임 (R5): 방 사이를 돌아다님 · 소리를 확인하러 문을 열고 옴 · 놓치면 숨어서 문을 겨눔(매복) · 옆문으로 돌아옴 · 다른 방으로 물러남
//   Brain(ai.js) 이 patrol / search / combat 때 부름. 길은 raidNav.js, 문은 world/doors.js
import * as THREE from 'three';
import { RaidNav } from './raidNav.js';
import { PLAN } from './raidRules.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rand = (a, b) => a + Math.random() * (b - a);
const FAR = V(1e4, 1e4, 1e4);
const WALK = 1.35, HURRY = 2.7, OPEN_A = 1.75;

export class RaidTactics {
  constructor(o) { this.o = o; this.nav = new RaidNav(o.physics, o.level.raid); this.stress = 0; this.budget = 0; }   // o: { physics, level, player, doors, list() }
  reset() { this.stress = 0; }
  // 매 프레임: 길 계산은 한 프레임에 한 번까지 · 긴장은 천천히 가라앉음
  tick(dt) { this.budget = 1; this.stress = Math.max(0, this.stress - dt * 0.008); }
  loud(k) { this.stress = Math.min(1, this.stress + k); }
  attach(P, roam) {
    const T = { P, roam, wait: rand(2, 12), way: null, plan: null, t: 0, door: null, doorT: 0, close: null };
    P.tac = T; P.d.brain.tac = { patrol: (b, dt) => this.patrol(T, b, dt), search: (b, dt, eye) => this.search(T, b, dt, eye), lost: (b, dt, eye) => this.lost(T, b, dt, eye), seen: () => { T.plan = null; T.way = null; }, slow: () => this.slow(P) };
  }
  // 처음 마주쳤을 때 머뭇거림: 조용할 때는 길고, 총소리가 이어지면 짧아짐
  slow(P) { return Math.max(0.55, 1.55 - this.stress + (P.trait === 'coward' ? 0.25 : P.trait === 'fanatic' ? -0.35 : 0)); }

  // ───── 길 따라 걷기 ─────
  route(T, b, to, opt) {
    if (this.budget <= 0) return false; this.budget--;
    const me = b.s.root.position, f = this.o.level.raid.floorOf(me.y + 0.2);
    if (this.o.level.raid.floorOf(to.y + 0.1) !== f) return null;   // 다른 층: 안 감
    T.way = this.nav.path(f, me, to, opt); T.doorT = 0; T.tries = 0; T.stuck = 0; return T.way ? true : null;
  }
  // 반환: 'go' 가는 중 · 'done' 도착 · 'fail' 막힘
  follow(T, b, speed, dt) {
    const W = T.way, me = b.s.root.position; if (!W?.length) { T.way = null; return 'done'; }
    const w = W[0], D = this.o.doors, d0 = Math.hypot(w.x - me.x, w.z - me.z);
    if (d0 > 0.16) {
      // 길은 이미 빈 칸으로 골랐으니 그대로 걸음 (다른 사람이 길을 막으면 잠깐 섬)
      const st = Math.min(d0, speed * dt), nx = me.x + (w.x - me.x) / d0 * st, nz = me.z + (w.z - me.z) / d0 * st, all = this.o.bodies?.() || [this.o.player.position()], e = all.length < 2 ? all[0] || FAR : all.reduce((a, c) => Math.hypot(nx - a.x, nz - a.z) + Math.abs(a.y - me.y) <= Math.hypot(nx - c.x, nz - c.z) + Math.abs(c.y - me.y) ? a : c), q = Math.hypot(nx - e.x, nz - e.z);
      b.faceYaw = Math.atan2(-(w.x - me.x), -(w.z - me.z));
      if (q < 0.62 && q < Math.hypot(me.x - e.x, me.z - e.z) && Math.abs(e.y - me.y) < 2) { if ((T.stuck = (T.stuck || 0) + dt) > 0.8) { T.way = null; return 'fail'; } return 'go'; }
      me.x = nx; me.z = nz; b.speed = speed; b.run = speed > 2; T.stuck = 0;
      return 'go';
    }
    if (w.door) {   // 문 앞: 열릴 때까지 기다렸다가 지나감
      const d = w.door; b.faceYaw = Math.atan2(-(W[1].x - me.x), -(W[1].z - me.z)); T.doorT += dt;
      if (d.locked && !d.broken && Math.abs(d.a) < 0.8) { T.way = null; return 'fail'; }
      if (Math.abs(d.a) < 1.1) {
        if (T.doorT > 0.35 + T.tries * 0.8 && !D.moving.has(d)) { const s = Math.abs(d.a) > 0.05 ? Math.sign(d.a) : D.awaySign(d, me); D.go(d, s * OPEN_A, 2); if (!T.tries++ && Math.abs(d.a) < 0.05) D.sound('open', d); }   // 문 뒤에 사람이 있으면 조금 뒤 다시 밀어 봄
        if (T.doorT > 3) { T.way = null; return 'fail'; }
        return 'go';
      }
      T.doorT = 0; T.tries = 0;
    }
    if (w.pass) { if (speed < 2 && Math.random() < 0.5) T.close = { d: w.pass, t: 0.7 }; }   // 조용히 다닐 때는 절반쯤 뒤로 문을 닫음 (열린 문 = 누가 지나간 흔적)
    W.shift(); return W.length ? 'go' : ((T.way = null), 'done');
  }
  shut(T, dt) { const c = T.close; if (c && (c.t -= dt) <= 0) { T.close = null; if (Math.abs(c.d.a) > 0.3 && !c.d.broken) { this.o.doors.go(c.d, 0, 2); this.o.doors.sound('close', c.d); } } }
  settleHere(T, b) { const s = b.s; s.base.copy(s.root.position); s.patrol = null; s.yaw0 = this.watchYaw(T, b); s.phase = 0; }
  // 가까운 문 쪽을 봄
  watchYaw(T, b, pos = null) {
    const me = b.s.root.position, r = this.nav.roomAt(me); if (!r) return b.s.root.rotation.y;
    let best = null, bs = 1e9; for (const D of this.nav.doorsOf(r)) { const s = Math.hypot(D.x - me.x, D.z - me.z) + (pos ? Math.hypot(D.x - pos.x, D.z - pos.z) * 1.5 : 0); if (s < bs) { bs = s; best = D; } }
    return best ? Math.atan2(-(best.x - me.x), -(best.z - me.z)) : b.s.root.rotation.y;
  }

  // ───── 평소: 몇 명은 방을 옮겨 다님 ─────
  patrol(T, b, dt) {
    this.shut(T, dt); T.plan = null;
    if (!T.roam) return false;
    if (T.way) { const r = this.follow(T, b, WALK, dt); if (r !== 'go') { this.settleHere(T, b); T.wait = r === 'fail' ? rand(8, 16) : rand(4, 14); } return true; }
    if ((T.wait -= dt) > 0) return false;
    const me = b.s.root.position, R = this.o.level.raid, f = R.floorOf(me.y + 0.2), pool = R.rooms.filter(r => r.f === f && !/욕실/.test(r.name) && Math.hypot((r.x0 + r.x1) / 2 - me.x, (r.z0 + r.z1) / 2 - me.z) < 20);
    const r = pool[Math.floor(Math.random() * pool.length)], p = r && this.nav.spot(r);
    if (!p || !this.route(T, b, p)) T.wait = rand(0.5, 2);
    return !!T.way;
  }

  // ───── 소리를 들음: 한두 명만 확인하러 오고 나머지는 그 자리에서 문을 겨눔 ─────
  search(T, b, dt, eye) {
    this.shut(T, dt); if (T.plan && !/check|look|hold/.test(T.plan.k)) { T.plan = null; T.way = null; }
    if (!T.plan) {
      const go = this.o.list().filter(q => q !== T.P && q.tac?.plan?.k === 'check' && q.d.alive && q.st === 'free').length < (this.o.level.raid.cfg.foe?.check ?? PLAN.check) && T.P.trait !== 'coward' && Math.random() < 0.7;
      T.plan = { k: go ? 'check' : 'hold', t: rand(7, 14) };
      if (go) { const r = this.route(T, b, b.lastKnown); if (r === false) { T.plan = null; return true; } if (r === null) T.plan.k = 'hold'; }
    }
    const S = T.plan;
    if (S.k === 'check' && T.way) { if (this.follow(T, b, WALK, dt) !== 'go') { T.way = null; S.k = 'look'; S.t = rand(2.5, 4.5); } return true; }
    S.t -= dt;
    if (S.k === 'look') b.faceYaw = b.s.root.rotation.y + dt * 1.3; else b.faceYaw = this.watchYaw(T, b, b.lastKnown);
    if (S.t <= 0) { T.plan = null; this.settleHere(T, b); b.state = 'patrol'; b.aware = 0; b.hot = false; T.wait = rand(3, 9); }
    return true;
  }

  // ───── 싸우다 놓침: 매복 · 돌아가기 · 물러나기 ─────
  lost(T, b, dt, eye) {
    this.shut(T, dt);
    const P = T.P, me = b.s.root.position; if (T.plan && /check|look|hold/.test(T.plan.k)) { T.plan = null; T.way = null; }
    if (!T.plan) {
      if (this.budget <= 0) return false;
      const w = PLAN[P.trait], u = Math.random(), fl = this.o.level.raid.floorOf, same = b.lastKnown && fl(b.lastKnown.y + 0.1) === fl(me.y + 0.2), k = same && u < w.flank ? 'flank' : u < w.flank + w.back ? 'back' : 'ambush';
      T.plan = { k, t: rand(9, 20) };
      if (k === 'flank') {   // 가장 가까운 문 말고 다른 문으로
        const to = b.lastKnown.clone().setY(me.y + 0.5), r = this.nav.roomAt(me), ds = r ? this.nav.doorsOf(r) : []; ds.sort((p, q) => Math.hypot(p.x - to.x, p.z - to.z) - Math.hypot(q.x - to.x, q.z - to.z));
        if (!this.route(T, b, to, { avoid: ds[0]?.d })) T.plan.k = 'ambush';
      } else if (k === 'back') {
        const R = this.o.level.raid, f = R.floorOf(me.y + 0.2), far = R.rooms.filter(r => r.f === f && !/욕실|복도/.test(r.name)).map(r => [r, Math.hypot((r.x0 + r.x1) / 2 - me.x, (r.z0 + r.z1) / 2 - me.z), Math.hypot((r.x0 + r.x1) / 2 - eye.x, (r.z0 + r.z1) / 2 - eye.z)]).filter(q => q[1] < 18 && q[2] > q[1]);
        const r = far[Math.floor(Math.random() * far.length)]?.[0], p = r && this.nav.spot(r); if (!p || !this.route(T, b, p)) T.plan.k = 'ambush';
      }
      if (T.plan.k === 'ambush') { const p = this.hide(T, b); if (p) this.route(T, b, p); }
    }
    const S = T.plan;
    if (T.way) { const r = this.follow(T, b, S.k === 'flank' ? HURRY * 0.8 : HURRY, dt); if (r !== 'go') { T.way = null; if (S.k !== 'ambush') { S.k = 'ambush'; this.settleHere(T, b); } } b.aimWant = 0.4; return true; }
    // 숨죽이고 문을 겨눔
    S.t -= dt; b.faceYaw = this.watchYaw(T, b, b.lastKnown); b.aimWant = 1; b.crouchWant = S.low ??= Math.random() < 0.55 ? 1 : 0;
    if (S.t <= 0) { T.plan = null; this.settleHere(T, b); b.state = 'search'; b.searchT = 0; b.lookT = 0; }
    return true;
  }
  // 숨을 자리: 지금 방에서 문이 열려도 바로는 안 보이는 구석 (문에서 2m 넘게, 문과 같은 벽 쪽이 좋음)
  hide(T, b) {
    const me = b.s.root.position, r = this.nav.roomAt(me); if (!r) return null;
    const ds = this.nav.doorsOf(r); let best = null, bs = -1e9;
    for (let i = 0; i < 9; i++) {
      const p = this.nav.spot(r, 0.55); if (!p) continue; let s = -me.distanceTo(p) * 0.25 + Math.random();
      for (const D of ds) { const dx = p.x - D.x, dz = p.z - D.z, l = Math.hypot(dx, dz); if (l < 2) s -= 3; s -= Math.abs(dx * D.nx + dz * D.nz) / (l || 1) * 2.2; }   // 문 정면이면 감점 (옆 구석이 좋음)
      if (s > bs) { bs = s; best = p; }
    }
    return best;
  }
}
