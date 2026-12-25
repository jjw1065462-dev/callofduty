// 급습 같이 하기 (R4): 최대 4명이 같은 건물에 들어감
//   방장 기기가 사람(용의자 · 민간인 · 인질)을 모두 판단 → 참가자에게 10Hz 로 자리 · 자세를 보내고, 상태가 바뀔 때마다 사건으로 알림
//   참가자 화면의 사람 = 꼭두각시: 받은 자리를 150ms 뒤 시점으로 이어 그리고, 맞히면 총상 · 움찔만 바로 보이고 피해 · 교전 규칙은 방장이 판정
//   용의자마다 상대하는 대원이 다름 (P.view: 보이는 대원 · 가까운 대원 · 방금 쏘거나 외친 대원)
//   외치기 · 수갑 · 보고 · 회수: 참가자가 부탁(rq) → 방장이 확인하고 반영 → 모두에게 알림(rdid)
//   문: 연 사람 기기에서 바로 움직이고 같은 동작을 모두에게 알림, 멈춘 각도는 방장 것으로 맞춤
//   쓰러짐: 체력이 다하면 그 자리에 엎드림 → 동료가 F 를 길게 눌러 일으킴 → 시간이 다 되면 판 끝까지 관전. 서 있는 사람이 없으면 실패
//   사건 이름(k)은 모두 r 로 시작 · t from to 는 봉투가 쓰는 이름이라 내용에 넣지 않음 (net.js)
import * as THREE from 'three';
import { DOWN_T, REVIVE_HP } from '../modes/raidRules.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const LAG = 150, GONE = 3000, FAIL_T = 2;
const POSES = ['', 'up', 'head', 'back', 'side', 'waist', 'point', 'stab', 'hug'], ACTS = ['', 'cuff', 'free', 'collect', 'arm', 'report', 'revive'];
const I = Math.round, r2 = (x) => Math.round(x * 100) / 100, A3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const EYE = [1.57, 0.98, 0.42];

export class CoopRaid {
  // o: { net(), people, raid, level, dummies, player, camera, audio, effects, hud, avatars, live(), hurtMe(dmg, from, kind, round), noise(pos, quiet),
  //      onLayout(run), onKits(), onGo(), onFail(), onResult(m), onSelf(st), onKill(head, d) }
  constructor(o) { this.o = o; this.on = false; this.role = null; this.phase = ''; this.me = null; this.quiet = false; }
  get net() { return this.o.net(); }
  get host() { return this.on && this.role === 'host'; }
  get guest() { return this.on && this.role === 'guest'; }
  get up() { return !this.on || this.me.st === 'up'; }
  send(m, to) { if (this.on) this.net?.send(m, to); }

  begin(op) {
    const net = this.net, { people, dummies, player, camera } = this.o, self = this;
    this.on = true; this.role = net.role; this.slot = net.slot; this.op = op; this.phase = 'plan'; this.ready = net.role === 'host'; this.result = null;
    this.mem = new Map(); this.kits = new Map(); this.last = []; this.snaps = []; this.off = null; this._pt = -1; this.hq = []; this.xq = []; this.dq = []; this.doorA = new Map(); this.guns = new Set(); this.gone = new Set(); this.late = false; this.spec = null;
    this.snapT = this.flushT = this.helloT = this.doorT = this.stepT = this.failT = this.noiseT = this.impT = 0; this.sent = { snaps: 0, bytes: 0 };
    // 나: 살아 있을 때 눈 = 카메라
    const pl = { get stance() { return player.stance; }, get sprinting() { return player.sprinting; }, get moving() { return player.moving; }, get crouched() { return player.crouched; }, get dead() { return self.me.st !== 'up'; }, cine: false, get detectMul() { return player.detectMul ?? 1; }, get collider() { return player.collider; } };
    this.me = { slot: this.slot, self: true, name: net.me.name, st: 'up', n: 0, bleed: 0, eye: camera.position, feet: V(), pos: V(), look: () => camera.getWorldDirection(V()), player: pl, cam: camera, here: true };
    this.mem.set(this.slot, this.me);
    people.mp = this;
    if (this.host) for (const d of dummies.list) { if (d.brain) { d.brain.w0 ??= d.brain.w; d.brain.w = this.world(d); } d.onStruck = (x, dmg, info, killed) => this.struck(x, info, killed); }
    this.o.raid.doors.onNet = (...a) => this.doorOut(...a);
    for (const r of net.roster) this.o.audio.loadVoice?.(r.op);
  }
  end() {
    if (!this.on) return;
    const { people, dummies } = this.o;
    this.on = false; this.phase = ''; people.mp = null; this.o.raid.doors.onNet = null;
    for (const d of dummies.list) { d.onStruck = d.netHit = null; if (d.brain?.w0) { d.brain.w = d.brain.w0; d.brain.w0 = null; } }
    for (const P of people.list) { P.view = null; if (this.role === 'guest') P.d.ctl = null; }
    const p = this.o.player; p.downed = false; this.mem.clear(); this.me = null;
  }

  // ───── 대원들 ─────
  nameOf(slot) { return this.net?.roster.find(r => r.slot === slot)?.name || '동료'; }
  // 마지막으로 받은 상태로 동료의 눈 · 발 · 자세를 맞춤
  refresh() {
    const net = this.net, now = performance.now(), { player, camera } = this.o; if (!net) return;
    const me = this.me, q = player.position(); me.feet.set(q.x, player.feetY(), q.z); me.pos.copy(q); me.here = this.o.live();
    for (const r of net.roster) {
      if (r.slot === this.slot) continue;
      let m = this.mem.get(r.slot);
      if (!m) {
        const self = this, p = { stance: 0, sprinting: false, moving: 0, crouched: false, dead: false, cine: false, detectMul: 1, get collider() { return self.o.player.collider; } };
        m = { slot: r.slot, st: 'up', eye: V(), feet: V(), pos: V(), yaw: 0, pitch: 0, player: p, act: '', actI: -1, bleed: 0, look() { const c = Math.cos(m.pitch); return V(-Math.sin(m.yaw) * c, Math.sin(m.pitch), -Math.cos(m.yaw) * c); } };
        m.cam = { position: m.eye, getWorldDirection: (v) => v.copy(m.look()), matrixWorld: camera.matrixWorld };
        this.mem.set(r.slot, m);
      }
      m.name = r.name;
      const b = net.remote.get(r.slot), e = b?.[b.length - 1]; m.here = !!e && now - e.t < GONE; if (!e) continue;
      const s = e.s, p = m.player, ex = Math.min(0.15, (now - e.t) / 1000), eh = s.eh || EYE[s.st] || EYE[0], ln = (s.ln || 0) * 0.4;
      m.yaw = s.yaw; m.pitch = s.pitch; m.st = s.dn === 2 ? 'out' : s.dn === 1 ? 'down' : 'up'; m.bleed = s.bl || 0;
      m.feet.set(s.p[0] + s.v[0] * ex, s.p[1], s.p[2] + s.v[1] * ex);
      m.eye.set(m.feet.x + Math.cos(s.yaw) * ln, m.feet.y + eh, m.feet.z - Math.sin(s.yaw) * ln); m.pos.set(m.feet.x, m.feet.y + eh * 0.57, m.feet.z);
      p.stance = s.st; p.crouched = s.st >= 1; p.sprinting = !!s.run; p.moving = Math.hypot(s.v[0], s.v[1]); p.dead = m.st !== 'up';
      m.act = ACTS[s.ac | 0] || ''; m.actI = s.ai ?? -1;
    }
    for (const [s, m] of [...this.mem]) if (s !== this.slot && !net.roster.some(r => r.slot === s)) { this.mem.delete(s); this.kits.delete(s); if (m.st !== 'up') this.gone.add(m.name); else this.gone.delete(m.name); this.o.onKits(); }   // 쓰러진 채 나간 사람은 다시 들어와도 관전부터
  }
  // 서 있는 대원 · 쓰러진 동료 · 자리를 차지하는 몸 (문 · 용의자의 길)
  ups() { return [...this.mem.values()].filter(m => m.here && m.st === 'up'); }
  downs() { return [...this.mem.values()].filter(m => !m.self && m.here && m.st === 'down'); }
  bodies() { return [...this.mem.values()].filter(m => m.here && m.st !== 'out').map(m => m.self ? this.o.player.position() : m.pos); }
  mateBlocks() { return this.on ? [...this.mem.values()].filter(m => !m.self && m.here && m.st !== 'out').map(m => ({ x: m.feet.x, y: m.feet.y + 1, z: m.feet.z, r: 0.34 })) : []; }
  busy(P) { const i = this.o.people.list.indexOf(P); return [...this.mem.values()].some(m => !m.self && m.here && m.st === 'up' && m.actI === i && m.act && m.act !== 'revive'); }
  // 나를 일으키는 동료
  helper() { for (const m of this.mem.values()) if (!m.self && m.here && m.act === 'revive' && m.actI === this.slot) return m; return null; }

  // ───── 방장: 용의자마다 상대할 대원 ─────
  // 두뇌가 보는 세계: 눈 · 자세는 상대하는 대원 것, 소리는 이 기기에서 듣는 자리(ear) 기준
  world(d) {
    const w = Object.create(d.brain.w0), P = () => this.o.people.who(this.o.people.byD.get(d));
    Object.defineProperties(w, { camera: { get: () => P().cam }, player: { get: () => P().player }, pos: { get: () => P().pos }, ear: { value: this.o.camera },
      onPlayerHit: { value: (dmg, from, kind, round) => this.hurtMember(P(), dmg, from, kind, round) } });
    return w;
  }
  hurtMember(m, dmg, from, kind, round) { if (m.self) this.o.hurtMe(dmg, from, kind, round); else this.send({ k: 'rhu', d: r2(dmg), f: A3(from), kd: kind || 0, r: round || 0 }, m.slot); }
  focus(P, slot, sec) { const m = this.mem.get(slot); if (!this.host || !m || m.st !== 'up') return; P.foc = m; P.focT = performance.now() + sec * 1000; P.view = m; }
  retarget(P, now) {
    const L = this.ups(); if (!L.length) return;   // 모두 쓰러짐: 보던 사람 그대로 (쓰러져 있으니 쏘지 않음)
    if (L.length === 1) { P.view = L[0]; return; }
    if (P.focT > now && L.includes(P.foc)) { P.view = P.foc; return; }
    const d = P.d, q = d.root.position, h = d.head(V()), fx = -Math.sin(d.root.rotation.y), fz = -Math.cos(d.root.rotation.y), calm = d.brain?.on && d.brain.state === 'patrol';
    let best = null, bs = 1e9;
    for (const m of L) {
      const x = m.eye.x - q.x, z = m.eye.z - q.z, D = Math.hypot(x, z) || 0.01;
      let s = D + (Math.abs(m.feet.y - q.y) > 1.6 ? 12 : 0) + (this.o.people.sees(d, m.eye) ? 0 : 10) - (m === P.view ? 2.5 : 0);
      if (calm && (x * fx + z * fz) / D < 0.4) s += 6;   // 경계 중: 앞에 보이는 사람부터
      if (s < bs) { bs = s; best = m; }
    }
    P.view = best;
  }

  // ───── 매 프레임 (게임이 멈춰 있어도 부름) ─────
  tick(dt) {
    if (!this.on || !this.net?.active) return;
    const now = performance.now(), { people } = this.o;
    this.refresh();
    if (!this.ready) { if ((this.helloT -= dt) <= 0) { this.helloT = 1.2; this.send({ k: 'rhi' }, 0); } return; }
    if (this.phase !== 'run') return;
    if (this.dq.length) { this.send({ k: 'rd', l: this.dq }); this.dq = []; }
    // 살짝 여는 중인 문
    const pk = this.o.raid.f.peek && this.o.raid.f.down ? this.o.raid.f.door : null;
    if (pk) { this.peekD = pk; this.peekT = now + 700; }
    if (this.host) {
      for (const P of people.list) if (P.d.alive && !(P.viewT > now)) { P.viewT = now + 300 + Math.random() * 100; this.retarget(P, now); }
      if ((this.snapT -= dt) <= 0) { this.snapT = 0.1; this.snap(); this.records(); }
      if ((this.flushT -= dt) <= 0) { this.flushT = 0.05; if (this.xq.length) { this.send({ k: 'rx', l: this.xq }); this.xq = []; } }
      if ((this.doorT -= dt) <= 0) { this.doorT = 0.3; this.doorRest(); }
      if ((this.stepT -= dt) <= 0) {   // 동료의 발소리도 용의자에게 들림
        this.stepT = 0.4;
        for (const m of this.ups()) if (!m.self && m.player.moving > 0.8 && m.player.stance < 2) this.o.dummies.noise(m.pos, m.player.sprinting ? 11 : m.player.stance ? 1.5 : 5, 'quiet');
      }
      const L = [...this.mem.values()].filter(m => m.here);
      if (!people.done && L.length && !L.some(m => m.st === 'up')) { if ((this.failT += dt) > FAIL_T) { this.failT = -1e9; this.o.onFail(); } } else if (this.failT > 0) this.failT = 0;
    } else {
      if (this.off != null) this.off += dt * 4;
      if ((this.flushT -= dt) <= 0) {
        this.flushT = 0.05;
        if (this.hq.length) { this.send({ k: 'rhit', l: this.hq }, 0); this.hq = []; }
      }
      if (pk && (this.doorT -= dt) <= 0) { this.doorT = 0.1; this.send({ k: 'rd', l: [['a', pk.id, r2(pk.a)]] }); }
    }
    this.self(dt);
  }

  // ───── 시작: 배치 맞추기 ─────
  wasDown(to) { const n = this.nameOf(to); return this.gone.has(n) || [...this.mem.values()].some(m => m.slot !== to && m.name === n && !m.here && m.st !== 'up'); }   // 쓰러진 채 끊긴 사람이 곧바로 다시 들어온 경우까지
  layout(to) { const { people, raid } = this.o; this.send({ k: 'rl', run: this.phase === 'run' ? 1 : 0, x: this.wasDown(to) ? 1 : 0, p: people.packSetup(), d: raid.doors.saveRun() }, to); }
  setKit(kit, ready) { const m = { e: kit.entry, a: kit.armor, s: kit.shield, r: ready ? 1 : 0 }; this.kits.set(this.slot, m); this.send({ k: 'rk', ...m }); this.o.onKits(); }
  // 방장: 모두 진입
  go() { if (!this.host || this.phase === 'run') return; this.last = this.o.people.list.map(P => this.o.people.pack(P).join()); this.phase = 'run'; this.send({ k: 'rgo' }); this.o.onGo(); }
  // 방장: 끝. s 점수 · T 집계
  finish(m) { this.phase = 'end'; this.send({ k: 'rend', ...m }); }

  // ───── 방장 → 참가자: 자리 · 자세 ─────
  snap() {
    const { people } = this.o, a = people.list.map(P => {
      const d = P.d, q = d.root.position; if (!d.alive || !d.root.visible) return 0;
      const c = d.netC || {}, br = d.brain?.on && !d.ctl ? d.brain : null, sp = d.down ? 0 : br ? br.speed : c.speed || 0;
      return [I(q.x * 100), I(q.y * 100), I(q.z * 100), I(d.root.rotation.y * 100), I(sp * 10), ((br ? br.run : c.run) ? 1 : 0) | (d.stun > 0 ? 2 : 0) | (d.relaxed ? 4 : 0) | (people.verdict(P) ? 8 : 0),
        I((br ? br.crouch : c.crouch || 0) * 100), I(d.aimT * 100), I((d.pose === 'point' ? d.aimPitch || 0 : d.pitch) * 100), Math.max(0, POSES.indexOf(d.pose || '')), I((d.poseK || 0) * 100), I((d.stabK || 0) * 100)];
    });
    const m = { t: 'z', r: 1, ts: I(performance.now()), h: [I(people.time * 10), people.clearLeft == null ? -1 : I(people.clearLeft * 10), people.cuffs], a };
    this.net.sendState(m); this.sent.snaps++; this.sent.bytes += JSON.stringify(m).length;
  }
  // 상태가 바뀐 사람만 (신뢰 채널) + 바닥에 자리 잡은 총
  records() {
    const { people } = this.o, l = [];
    people.list.forEach((P, i) => {
      const r = people.pack(P), k = r.join(); if (k !== this.last[i]) { this.last[i] = k; l.push([i, ...r]); }
      const b = P.d.rifleBody; if (!b) this.guns.delete(i); else if (!this.guns.has(i) && b.isSleeping()) { this.guns.add(i); this.send({ k: 'rg', i, p: A3(b.translation()) }); }
    });
    if (l.length) this.send({ k: 'rp', l });
  }
  onZs(m) {
    if (!this.guest || !this.ready) return;
    const now = performance.now(), lag = now - m.ts; if (this.off == null || lag < this.off) this.off = lag;
    const S = this.snaps; if (S.length && S[S.length - 1].ts >= m.ts) return;
    S.push(m); if (S.length > 12) S.shift();
    const { people } = this.o; people.time = m.h[0] / 10; people.clearLeft = m.h[1] < 0 ? null : m.h[1] / 10; people.cuffs = m.h[2];
  }
  // 지금 그릴 앞뒤 두 장면 (150ms 전)
  pair() {
    const now = performance.now(); if (this._pt === now) return this._pr; this._pt = now;
    const S = this.snaps, T = now - (this.off || 0) - LAG; if (!S.length) return this._pr = null;
    let i = S.length - 1; while (i > 0 && S[i - 1].ts > T) i--;
    const B = S[i], A = S[i - 1] || B, k = B === A || B.ts <= A.ts ? 1 : Math.max(0, Math.min(1, (T - A.ts) / (B.ts - A.ts)));
    return this._pr = { A, B, k };
  }
  // 참가자: 사람 하나를 받은 대로 움직임 (Soldier 의 ctl)
  puppet(P, dt) {
    const q = this.pair(), d = P.d, b = q?.B.a[P.i]; if (!b) return {};
    const a = q.A.a[P.i] || b, k = q.k, m = (n) => (a[n] + (b[n] - a[n]) * k) / 100, far = Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) > 200;
    d.root.position.set(far ? b[0] / 100 : m(0), far ? b[1] / 100 : m(1), far ? b[2] / 100 : m(2)); d.root.rotation.y = lerpA(a[3] / 100, b[3] / 100, k);
    const f = b[5]; P.bad = !!(f & 8); if (f & 2) d.stun = Math.max(d.stun, 0.08);
    if (P.kind === 'sus' && !P.conceal) d.relaxed = !!(f & 4);
    d.pose = POSES[b[9]] || null; d.poseK = m(10); d.stabK = m(11); const pit = m(8); if (d.pose === 'point') d.aimPitch = pit;
    void dt;
    return { speed: b[4] / 10, run: !!(f & 1), crouch: m(6), aim: m(7), pitch: pit };
  }

  // ───── 맞음 ─────
  // 참가자가 맞힘: 총상 · 움찔은 바로, 피해는 방장에게
  hitOut(P, dmg, info) {
    const d = P.d, pi = d.hitMeshes.indexOf(info.proxy), zone = info.zone || info.proxy?.userData.zone;
    d.react(info, zone); if (info.point && info.proxy && info.dir) { const w = d.wound(info); if (w) { info.surf = w.entry; info.exit = w.exit; } }
    if (this.phase !== 'run' || pi < 0) return false;
    const p = info.proxy.worldToLocal(V(info.point.x, info.point.y, info.point.z)), q = info.dir;
    this.hq.push([P.i, r2(dmg), pi, I(p.x * 1000), I(p.y * 1000), I(p.z * 1000), I(q.x * 100), I(q.y * 100), I(q.z * 100), r2(info.force || 2), info.stagger ?? 1, info.gun ?? 1, P.bad ? 2 : 1]);
    return false;
  }
  infoOf(d, [pi, x, y, z, dx, dy, dz, force]) {
    const proxy = d.hitMeshes[pi]; if (!proxy) return null;
    d.root.updateMatrixWorld(true);
    return { proxy, point: proxy.localToWorld(V(x / 1000, y / 1000, z / 1000)), dir: V(dx / 100, dy / 100, dz / 100).normalize(), force };
  }
  onHits(m) {
    const { people } = this.o;
    for (const [i, dmg, pi, x, y, z, dx, dy, dz, force, stagger, gun, seen] of m.l) {
      const P = people.list[i], d = P?.d; if (!d?.alive) continue;
      const info = this.infoOf(d, [pi, x, y, z, dx, dy, dz, force]); if (!info) continue;
      Object.assign(info, { stagger, gun, seen, by: m.from }); d.hit(dmg, info);
      if (info.surf) this.o.effects.blood(info.surf, info.dir, info.exit, info.proxy.userData.zone);
    }
  }
  // 방장: 누가 맞을 때마다 (자기가 쏜 것 · 참가자가 쏜 것 모두) 참가자에게 알림
  struck(d, info, killed) {
    if (!this.host || this.phase !== 'run') return;
    const i = this.o.people.list.findIndex(P => P.d === d), pi = d.hitMeshes.indexOf(info.proxy); if (i < 0 || pi < 0 && !killed) return;
    const p = pi >= 0 && info.point ? info.proxy.worldToLocal(V(info.point.x, info.point.y, info.point.z)) : V(), q = info.dir || V(0, 0, 1);
    this.send({ k: 'rw', i, h: [Math.max(0, pi), I(p.x * 1000), I(p.y * 1000), I(p.z * 1000), I(q.x * 100), I(q.y * 100), I(q.z * 100), r2(info.force || 2)], g: info.stagger ?? 1, by: info.by ?? this.slot, kd: killed ? 1 : 0, hd: (info.zone || info.proxy?.userData.zone) === 'head' ? 1 : 0 });
  }
  onWound(m) {
    const P = this.o.people.list[m.i], d = P?.d; if (!d?.alive) return;
    if (m.kd) { this.fall(P, m); if (m.by === this.slot) this.o.onKill(!!m.hd, d); return; }
    if (m.by === this.slot) return;   // 내가 맞힌 것은 이미 보였음
    const info = this.infoOf(d, m.h); if (!info) return; const zone = info.proxy.userData.zone;
    d.react({ ...info, stagger: m.g }, zone); const w = d.wound(info); if (w) this.o.effects.blood(w.entry, info.dir, w.exit, zone);
  }
  // 참가자: 방장에서 숨진 사람을 여기서도 쓰러뜨림
  fall(P, m) {
    const d = P.d; if (!d.alive) return;
    const info = (m && this.infoOf(d, m.h)) || { dir: V(-Math.sin(d.root.rotation.y), 0, -Math.cos(d.root.rotation.y)), force: 0.6 };
    d.netHit = null; d.pose = null; d.hit(999, info); P.st = 'dead';
    if (info.surf && m.by !== this.slot) this.o.effects.blood(info.surf, info.dir, info.exit, info.proxy.userData.zone);
  }

  // ───── 용의자의 사격 · 칼 (kd 0 들고 있던 총 · 1 꺼낸 권총 · 2 칼) ─────
  shotFx(P, kd, end, hit, wall) { if (this.host && this.phase === 'run') this.xq.push([this.o.people.list.indexOf(P), kd, r2(end.x), r2(end.y), r2(end.z), wall && !hit ? 1 : 0]); }
  onShots(m) {
    const { people, effects, audio, camera } = this.o;
    for (const [i, kd, x, y, z, wall] of m.l) {
      const P = people.list[i], d = P?.d; if (!d?.alive) continue;
      if (kd === 2) { audio.swish?.(); continue; }
      d.root.updateMatrixWorld(true);
      const end = V(x, y, z), mz = kd ? d.b.RightHand.getWorldPosition(V()) : d.rifle.localToWorld(d.handgun ? V(0, 0.028, -0.16) : V(0, 0.025, -0.54)), A = audio.at(mz);
      effects.tracer(mz, end); if (wall) effects.impact(end, mz.clone().sub(end).normalize());
      if (kd) audio.one?.(['gun/sup1', 'gun/sup2', 'gun/sup3'], 0.95 * 8 / (6 + A.dist), { pan: A.pan });
      else { effects.emit(mz, { life: 0.05, size: [0.22, 0.4], tex: 'flash', additive: true, color: 0xffd090 }); if (mz.distanceTo(camera.position) < 30) effects.muzzleLight?.(mz); audio.enemyShot?.(A.dist, A.pan); if (wall && A.dist > 6 && end.distanceTo(camera.position) < 4) audio.whiz?.(A.pan); }
    }
  }

  // ───── 외치기 · 행동 ─────
  yelled(eye, fwd, line) { this.send({ k: 'ry', e: A3(eye), f: A3(fwd), l: line }); }
  voice(slot, key, o = {}) {
    const m = this.mem.get(slot), r = this.net?.roster.find(x => x.slot === slot); if (!m || !r) return;
    const A = this.o.audio.at(m.eye), wall = Math.abs(m.eye.y - this.o.camera.position.y) > 2.2 ? 0.45 : 1;
    this.o.audio.voice?.(r.op, key, { ...o, vol: 0.85 * wall * Math.min(1, 7 / (4 + A.dist)), pan: A.pan, ch: slot });
  }
  ask(kind, P) { P.askT = performance.now(); this.send({ k: 'rq', a: kind, i: this.o.people.list.indexOf(P) }, 0); }
  did(kind, P, by, x) { this.send({ k: 'rdid', a: kind, i: this.o.people.list.indexOf(P), by, x, c: this.o.people.cuffs }); }
  toast(msg, sec, to) { this.send({ k: 'rt', m: msg, s: sec || 0 }, to); }
  foul(name, pts, by) { this.o.people.foul(name, pts, by === this.slot ? '' : this.nameOf(by)); this.send({ k: 'rfl', n: name, p: pts, by }); }
  // 참가자의 총소리 · 탄착음 → 방장의 용의자에게 들림
  noise(pos, q) { if (!this.guest || this.phase !== 'run') return; const now = performance.now(), k = q === 'imp' ? 'impT' : 'noiseT'; if (now < this[k]) return; this[k] = now + 250; this.send({ k: 'rn', p: A3(pos), q: q || 0 }, 0); }

  // ───── 문 ─────
  doorOut(op, d, a, b) {
    if (this.quiet || this.phase !== 'run') return;
    if (op === 'go') { const k = r2(a) + ',' + b, now = performance.now(); if (d._nk === k && now - d._nt < 400) return; d._nk = k; d._nt = now; this.dq.push(['g', d.id, r2(a), b, d.locked ? 1 : 0]); }
    else if (op === 'snd') { if (a !== 'latch' && a !== 'bump') this.dq.push(['s', d.id, a, d.ramHits | 0]); }
    else if (op === 'brk') this.dq.push(['b', d.id]);
  }
  onDoors(m) {
    const D = this.o.raid.doors; this.quiet = true;
    try {
      for (const e of m.l) {
        const d = D.list[e[1]]; if (!d) continue;
        if (e[0] === 'g') { d.locked = !!e[4] && !d.broken; D.go(d, e[2], e[3]); }
        else if (e[0] === 'b') { if (!d.broken) D.breakOpen(d); }
        else if (e[0] === 's') { if (e[2] === 'kickFail') { d.ramHits = e[3]; d.shake = 0.25; } D.sound(e[2], d); if (this.host && (e[2] === 'kick' || e[2] === 'break' || e[2] === 'kickFail')) D.noise(d, e[2] === 'kickFail' ? 14 : 22); }
        else if (e[0] === 'a') {
          if (e.length > 3) { d.locked = !!e[3]; if (e[4] && !d.broken) D.breakOpen(d); }
          if (this.guest && d === this.peekD && performance.now() < this.peekT) continue;   // 내가 살짝 열고 있는 문
          if (Math.abs(d.a - e[2]) > 0.025) D.go(d, e[2], 4);
        }
      }
    } finally { this.quiet = false; }
  }
  // 방장: 멈춘 문의 각도가 마지막으로 알린 것과 다르면 (사람에 걸림 · 살짝 열기) 알림
  doorRest() {
    const D = this.o.raid.doors, l = [];
    for (const d of D.list) { if (D.moving.has(d) && d !== this.peekD) continue; const a = r2(d.a), k = this.doorA.get(d.id) ?? 0; if (Math.abs(a - k) > 0.015) { this.doorA.set(d.id, a); l.push(['a', d.id, a, d.locked ? 1 : 0, d.broken ? 1 : 0]); } }
    if (l.length) this.send({ k: 'rd', l });
  }

  // ───── 쓰러짐 · 일으키기 · 관전 ─────
  goDown() {
    const m = this.me, p = this.o.player; if (m.st !== 'up') return;
    m.st = 'down'; m.max = m.bleed = DOWN_T[Math.min(m.n, DOWN_T.length - 1)]; m.n++;
    p.dead = false; p.health = 1; p.downed = true; p.setStance(2); this.o.people.release(); this.o.raid.f = { down: false, t: 0, door: null, peek: false }; this.o.raid.prog = null;
    this.send({ k: 'rs', s: 'down' }); this.o.onSelf('down');
  }
  raise(slot) { this.send({ k: 'rv', w: slot }); this.o.hud.toast(`${this.nameOf(slot)} 일으킴`, 1.6); }
  revive() {
    const m = this.me, p = this.o.player; if (m.st !== 'down') return;
    m.st = 'up'; p.downed = false; p.locked = 0.5; p.health = Math.max(1, Math.round(p.healthMax * REVIVE_HP)); p.stanceQueued = 1; this.send({ k: 'rs', s: 'up' }); this.o.onSelf('up');
  }
  out() { const m = this.me; if (m.st !== 'down') return; m.st = 'out'; this.spec = null; this.send({ k: 'rs', s: 'out' }); this.o.onSelf('out'); }
  self(dt) {
    const m = this.me, p = this.o.player;
    if (m.st === 'down') { p.health = 1; p.dead = false; p.locked = 1; const h = this.helper(); if (!h) m.bleed -= dt; if (m.bleed <= 0) this.out(); }
    else if (m.st === 'out') { p.health = 1; p.dead = false; p.locked = 1; }
  }
  // 관전할 동료: 서 있는 사람 먼저, 다음은 쓰러진 사람
  specOf(step = 0) {
    const L = [...this.mem.values()].filter(m => !m.self && m.here && m.st !== 'out').sort((a, b) => (a.st === 'up' ? 0 : 1) - (b.st === 'up' ? 0 : 1) || a.slot - b.slot);
    if (!L.length) return this.spec = null;
    let i = L.findIndex(m => m.slot === this.spec); if (i < 0) i = 0; else if (step) i = (i + step + L.length) % L.length;
    this.spec = L[i].slot; return L[i];
  }
  // 카메라: 쓰러짐 = 바닥에서 비스듬히 · 관전 = 그 동료의 눈
  cam(camera, dt) {
    if (this.up) { this.camK = 0; return; }
    const m = this.me; this.camK = Math.min(1, (this.camK || 0) + dt * 2);
    if (m.st === 'down') { camera.rotation.z += 0.35 * this.camK; camera.position.y -= 0.12 * this.camK; return; }
    const s = this.specOf(), S = s && this.o.avatars.list.get(s.slot)?.cur; if (!S) return;
    const k = this.specK === s.slot ? 1 - Math.exp(-dt * 14) : 1; this.specK = s.slot; this.specE = (this.specE ?? s.eye.y - s.feet.y) + ((s.eye.y - s.feet.y) - (this.specE ?? 0)) * k;
    camera.position.set(S.x + Math.cos(S.yaw) * (S.s?.ln || 0) * 0.4, S.y + this.specE, S.z - Math.sin(S.yaw) * (S.s?.ln || 0) * 0.4);
    camera.rotation.set(S.pitch, S.yaw, -(S.s?.ln || 0) * 0.15);
  }
  // 플레이어 상태에 덧붙여 보낼 것
  state() {
    if (!this.on) return null; const { player, raid, people } = this.o, g = raid.o.weapons.gear, A = people.act, m = this.me;
    return { ln: r2(raid.lean), li: raid.lightOn ? 1 : 0, sh: g.shield ? 1 : 0, pi: raid.o.weapons.current === 'pistol' ? 1 : 0, eh: r2(player.eyeH), dn: m.st === 'down' ? 1 : m.st === 'out' ? 2 : 0, bl: Math.max(0, I(m.bleed)),
      ...(A ? { ac: ACTS.indexOf(A.kind), ai: A.kind === 'revive' ? A.P.slot : people.list.indexOf(A.P) } : null) };
  }

  // ───── 받기 ─────
  onMsg(m) {
    if (!this.on || !m.k || m.k[0] !== 'r') return false;
    const { people } = this.o, run = this.phase === 'run', P = people.list[m.i];
    if (this.host) switch (m.k) {
      case 'rhi': this.layout(m.from); for (const [s, k] of this.kits) if (s !== m.from) this.send({ k: 'rk', sl: s, ...k }, m.from); return true;
      case 'rhit': if (run) this.onHits(m); return true;
      case 'rq': if (run && P) people.apply(m.a, P, m.from); return true;
      case 'rbr': if (run) people.breach(V(...m.p)); return true;
      case 'rkid': if (run) people.o.onBan?.(m.from); return true;   // 참가자가 어린이를 연달아 쏨
      case 'rn': if (run) this.o.noise(V(...m.p), m.q); return true;
    } else switch (m.k) {
      case 'rl': if (this.ready) return true; this.ready = true; this.late = !!m.x; this.quiet = true; this.o.raid.doors.loadRun(m.d); this.quiet = false; for (const [id, a] of m.d) this.doorA.set(id, a / 100); people.setupNet(m.p); if (m.run) this.phase = 'run'; this.o.onLayout(!!m.run); return true;
      case 'rgo': this.phase = 'run'; if (this.ready) this.o.onGo(); return true;
      case 'rp': if (this.ready) for (const [i, st, b] of m.l) { const Q = people.list[i]; if (Q) people.unpack(Q, [st, b]); } return true;
      case 'rw': if (this.ready) this.onWound(m); return true;
      case 'rx': if (this.ready && run && this.o.live()) this.onShots(m); return true;
      case 'rsc': if (this.ready && P && this.o.live()) people.scream(P, P.d); return true;
      case 'rt': if (this.o.live()) this.o.hud.toast(m.m, m.s || undefined); return true;
      case 'rfl': if (this.o.live()) people.foul(m.n, m.p, m.by === this.slot ? '' : this.nameOf(m.by)); return true;
      case 'rdid': if (this.ready && P) { P.askT = 0; people.cuffs = m.c; if (m.a === 'report') P.reported = true; if (this.o.live()) people.show(m.a, P, m.by, m.x); } return true;
      case 'rhu': if (this.up) this.o.hurtMe(m.d, V(...m.f), m.kd || undefined, m.r || undefined); return true;
      case 'rg': { const b = P?.d.rifleBody; if (b) { const t = b.translation(); if (Math.hypot(t.x - m.p[0], t.y - m.p[1], t.z - m.p[2]) > 0.25) { b.setTranslation({ x: m.p[0], y: m.p[1] + 0.02, z: m.p[2] }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); } } return true; }
      case 'rok': if (this.o.live()) this.o.onDone(m.g); return true;
      case 'rend': this.phase = 'end'; this.o.onResult(m); return true;
    }
    switch (m.k) {
      case 'rk': this.kits.set(m.sl ?? m.from, { e: m.e, a: m.a, s: m.s, r: m.r }); this.o.onKits(); return true;
      case 'rd': if (this.ready) this.onDoors(m); return true;
      case 'ry': if (run && this.ready) { if (this.o.live()) this.voice(m.from, m.l); if (this.host) { const e = V(...m.e); people.yellFx(e, people.earshot(e, V(...m.f).normalize()), m.from); } } return true;
      case 'rs': if (run && this.o.live()) { const n = this.nameOf(m.from); this.o.hud.toast(m.s === 'down' ? `${n} 쓰러짐 — 다가가서 일으키세요` : m.s === 'out' ? `${n} 전투 불능` : `${n} 일어남`, 2.2); if (m.s !== 'up') this.o.audio.detect?.(false); } return true;
      case 'rv': if (m.w === this.slot) this.revive(); return true;
    }
    return true;
  }
}
