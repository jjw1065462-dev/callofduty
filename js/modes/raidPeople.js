// 급습 작전 (R2): 건물 안 사람 — BLACK TIDE 용의자 · 민간인 · 인질
//   외치기(F, 겨눈 것이 없을 때) → 항복(무기를 떨어뜨리고 손을 듦 → 무릎) / 거부(교전) · 거짓 항복(떨어진 총을 다시 집음)
//   F 길게: 수갑 · 무기 회수 · 인질 풀기 / F 톡: 보고(수갑 찬 사람 · 쓰러진 사람)
//   교전 규칙: 맞기 직전 상태로 판정 — 무기를 든 용의자(또는 총을 집으러 가는 중)만 정당. 항복 · 수갑 · 비무장 · 민간인 = 부당
//   점수: 체포 > 제압, 보고 · 무기 회수 가산, 부당 사격 · 민간인 피해 감점 → 등급 S~F (결과 화면 · 보상: ui/raidPlan.js · main)
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';
import { PEOPLE } from '../enemies/people.js';
import { settings } from '../settings.js';
import { opById } from '../meta/operators.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const DOWN = { x: 0, y: -1, z: 0 };
const KNEEL = 1.2;           // 무릎 꿇기 (앉기 자세 깊이)
const CUFF_T = 1.1, COLLECT_T = 0.6, FREE_T = 1.4;
const HP0 = 65;
const TRAITS = { coward: { p: 0.55, fake: 0 }, normal: { p: 0.3, fake: 0.25 }, fanatic: { p: 0.07, fake: 0.6 } };
const TRAIT_N = { coward: '겁쟁이', normal: '보통', fanatic: '광신' };
// 외침: 대원 목소리 파일(y1~y6) + 자막
// 외치기: 아직 항복 안 한 용의자가 외치는 범위 안에 있으면 '무기 버려', 아니면 손 들어/엎드려 줄을 차례로
const YELL_SUS = ['y4', '무기 버려!'];
const YELLS = [['y5', '손 들어!'], ['y6', '엎드려! 손 들어!'], ['y1', '엎드려! 당장!']];
const SHIRTS = [0x5f7f9f, 0xb7b2a6, 0x8a3a33, 0x3d5a3a, 0x7d8188, 0xb08f52, 0x2f3c57, 0xc2beb5, 0x6a4b5e, 0x9fb3c4];   // 셔츠 · 티셔츠 (흰색은 손전등에 날아가지 않게 조금 어둡게)
const PANTS = [0x2b3447, 0x3a3630, 0x55504a, 0x1f2024, 0x6b5d48, 0x34405a];   // 청바지 · 면바지 · 정장 바지
const ETH = ['white', 'white', 'asian', 'asian', 'latino', 'black', 'mideast'];

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 민간인 겉모습 (dressSoldier 의 look): 맨얼굴 · 걷은 소매 · 사람마다 옷 색
export function civLooks(n, seed = 7) {
  const r = mulberry(seed * 977 + 13), pick = (a) => a[Math.floor(r() * a.length) % a.length];
  const builds = ['athletic', 'lean', 'heavy'];
  // 실사 사람: 남녀 섞어 겹치지 않게 (seed 마다 같은 사람들)
  const ids = Object.keys(PEOPLE).map(id => [id, r()]).sort((a, b) => a[1] - b[1]).map(e => e[0]);
  return Array.from({ length: n }, (_, i) => {
    const person = ids[i % ids.length], f = PEOPLE[person] === 'f';
    const collar = r() < 0.55;
    return { civ: true, woman: f, build: builds[i % 3], eth: pick(ETH), face: 'open', beard: r() < 0.25, hair: r() < 0.4 ? 'full' : 'short', glasses: r() < 0.3,
      collar, sleeve: collar ? (r() < 0.6 ? 'long' : 'short') : (r() < 0.75 ? 'short' : 'long'), h: (f ? 0.93 : 0.97) + r() * 0.07, shirt: pick(SHIRTS), pants: pick(PANTS), person };
  });
}

export class RaidPeople {
  // o: { level, physics, player, camera, hud, audio, dummies, civs(Soldier 목록), effects }
  constructor(o) {
    this.o = o; this.list = []; this.on = false;
    this.cuffs = 6; this.yellCd = 0; this.act = null; this.events = []; this.done = false; this.checkT = 0;
    this.byD = new Map();
    for (const d of o.dummies.list) { d.onHurt = (x, dmg, info) => this.hurt(x, dmg, info); d.keep = true; }
  }

  // ───── 배치 (seed 마다 같은 자리) ─────
  setup(seed) {
    this.o.physics.world.step();   // 방금 만든 벽·가구를 충돌 검사에 반영 (안 하면 빈자리 검사가 모두 통과해 가구 위에 섬)
    const { level, dummies, civs, physics } = this.o, R = level.raid, rnd = mulberry((seed | 0) ^ 0x5eed);
    this.o.audio.loadVoice?.(this.op); this.o.audio.loadDoors?.();
    this.on = true; this.done = false; this.cuffs = 6; this.events = []; this.act = null; this.list = []; this.byD.clear(); this.time = 0;
    const rooms = R.rooms.filter(r => !/복도|욕실/.test(r.name) && r.name !== '로비'), g = R.cfg.g;
    const halls = R.rooms.filter(r => /복도/.test(r.name));
    const used = new Map();
    const spotIn = (r, m = 0.9) => {
      for (let k = 0; k < 12; k++) {
        const x = r.x0 + m + rnd() * Math.max(0.1, r.x1 - r.x0 - 2 * m), z = r.z0 + m + rnd() * Math.max(0.1, r.z1 - r.z0 - 2 * m);
        const p = physics.freeSpot(V(x, R.cfg.floors[r.f], z), 2);
        if (physics.standClear(p.x, p.y, p.z) && Math.abs(p.y - R.cfg.floors[r.f]) < 0.3) return p;
      }
      return null;
    };
    const pickRoom = (pool, max = 2) => { for (let k = 0; k < 30; k++) { const r = pool[Math.floor(rnd() * pool.length)]; if ((used.get(r) || 0) < max) { used.set(r, (used.get(r) || 0) + 1); return r; } } return pool[0]; };
    const faceTo = (p, r) => Math.atan2(-((r.x0 + r.x1) / 2 - p.x), -((r.z0 + r.z1) / 2 - p.z)) + (rnd() - 0.5) * 1.2;
    // 인질 방: 맵이 정한 방들(없으면 들어가는 층이 아닌 방) 중 하나 (지키는 용의자 1명)
    const hr = rooms.filter(R.host || (r => r.f !== g)), hostRoom = pickRoom(hr.length ? hr : rooms, 1);
    this.hostRoom = hostRoom;
    // 용의자
    const sus = dummies.list.filter(d => !civs.includes(d));
    sus.forEach((d, i) => {
      const hall = i >= sus.length - 2;                  // 두 명은 복도 순찰
      const r = i === 0 ? hostRoom : hall ? halls[Math.floor(rnd() * halls.length)] : pickRoom(rooms);
      const p = spotIn(r); if (!p) { dummies.hide(d); return; }
      const longX = r.x1 - r.x0 >= r.z1 - r.z0;
      dummies.spawnGuard(d, { p, yaw: faceTo(p, r), patrol: hall ? [longX ? 1 : 0, longX ? 0 : 1, 3 + rnd() * 3] : null, hp: HP0 });
      const tr = rnd(), trait = tr < 0.35 ? 'coward' : tr < 0.8 ? 'normal' : 'fanatic';
      this.add({ d, kind: 'sus', trait, st: 'free', room: r });
    });
    // 민간인 (첫 번째는 인질)
    civs.forEach((d, i) => {
      const hos = i === 0, r = hos ? hostRoom : pickRoom(rooms.filter(x => x.f >= g || rnd() < 0.3));
      const p = spotIn(r); if (!p) { dummies.hide(d); return; }
      d.base.copy(p); d.patrol = null; d.yaw0 = faceTo(p, r); d.reset(); d.rise = 1; d.hp = 40;
      d.rifle.visible = false; d.noRifle = true; d.disarmed = true; d.ring.visible = false;
      this.add({ d, kind: hos ? 'hos' : 'civ', trait: 'civ', st: hos ? 'bound' : rnd() < 0.55 ? 'cower' : 'idle', room: r });
    });
    this.cuffs = this.list.filter(P => P.kind !== 'hos').length;   // 모두 체포 · 확보할 수 있게 (전엔 6개 → 사람이 더 많아 끝낼 수 없었음)
  }
  add(P) {
    Object.assign(P, { t: 0, yells: 0, reported: false, cuffed: false, secured: false, hurtT: -9, fake: false, fakeT: 0, weapon: null, deadAt: null, flashT: -9, kneel: 0, poseK: 0, heardT: -9, fleeT: 0, flee: null, stubT: 0 });
    const d = P.d; d.ctl = P.kind === 'sus' ? null : (dt) => this.civCtl(P, dt); d.noAim = P.kind !== 'sus';
    d.pose = P.kind === 'sus' ? null : 'side'; d.poseK = 0;
    this.list.push(P); this.byD.set(d, P);
  }
  // 숨긴 층(맵 cull)이나 화면 밖에 있는 사람의 몸을 잠깐 감춤 → 감춘 목록 (그린 뒤 되돌림)
  //   몸은 뼈로 움직여 자동으로 걸러지지 않으므로 직접: 둘레 2.6m(쓰러진 몸은 6m)가 화면에 안 걸치면 뺌 (그림자가 갑자기 사라지지 않을 만큼 넉넉히)
  hideFar() {
    const R = this.o.level.raid, out = [], c = this.o.camera, F = this._fr ??= new THREE.Frustum(), S = this._sp ??= new THREE.Sphere();
    c.updateMatrixWorld(); F.setFromProjectionMatrix((this._pm ??= new THREE.Matrix4()).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    for (const P of this.list) {
      const r = P.d.root; if (!r.visible) continue;
      S.center.copy(r.position); S.center.y += 1; S.radius = P.d.alive === false ? 6 : 2.6;
      if (!R.shown[R.floorOf(r.position.y + 0.2)] || !F.intersectsSphere(S)) { r.visible = false; out.push(r); }
    }
    return out;
  }
  stop() {
    this.on = false; this.act = null;
    for (const P of this.list) { P.d.ctl = null; P.d.pose = null; P.d.noAim = false; }
  }

  // 대원 목소리 (고른 대원마다 한 목소리)
  get op() { return opById(settings.operator).id; }
  scream(P, d) { const A = this.o.audio.at?.(d.root.position) || {}; this.o.audio.scream?.(A.pan ?? this.pan(d), !!d.woman, A.dist); }
  say(key, o) { return this.o.audio.voice?.(this.op, key, o); }

  // ───── 외치기 ─────
  yell() {
    if (this.yellCd > 0) return;
    this.yellCd = 0.9;
    const { camera, audio, hud, physics, player } = this.o;
    const eye = camera.position, fwd = camera.getWorldDirection(V());
    const hit = [];
    for (const P of this.list) {
      const d = P.d; if (!d.alive || !d.root.visible) continue;
      const c = d.chest(V()), to = c.clone().sub(eye), dist = to.length(); to.divideScalar(dist);
      const near = dist < 3.2, cone = to.dot(fwd);
      // 외친 소리는 근처 용의자에게 들림 (못 보는 곳이면 확인하러 옴)
      if (P.kind === 'sus' && P.st === 'free' && dist < 11 && d.brain?.state === 'patrol') d.brain.suspect(eye, 0.6);
      if (dist > 14 || (!near && cone < 0.8) || (near && cone < 0.2)) continue;
      if (physics.ray(eye, to, Math.max(0, dist - 0.35), player.collider, PLAYER_QUERY)) continue;
      hit.push([P, dist]);
    }
    let line;
    if (hit.some(([P]) => P.kind === 'sus' && P.st === 'free')) line = YELL_SUS;
    else { this.yellI = ((this.yellI ?? -1) + 1) % YELLS.length; line = YELLS[this.yellI]; }
    if (!this.say(line[0])) audio.shout?.();   // 목소리를 아직 못 받았으면 예전 소리
    hud.toast(line[1], 1.1);
    for (const [P, dist] of hit) this.yelledAt(P, dist);
    const n = hit.length;
    return n;
  }
  yelledAt(P, dist) {
    const d = P.d, B = d.brain, eye = this.o.camera.position;
    P.yells++;
    const stunned = d.stun > 0.05 || performance.now() / 1000 - P.flashT < 4;
    if (P.kind !== 'sus') {
      if (P.st === 'comply' || P.st === 'cuffed' || P.st === 'bound' || P.st === 'free2') return;
      const p = clamp(0.5 + 0.15 * (P.yells - 1) + (stunned ? 0.35 : 0) + (dist < 4 ? 0.1 : 0), 0, 0.97);
      if (Math.random() < p) this.comply(P);
      else { P.stubT = 1.5 + Math.random() * 2; if (P.st === 'idle' && Math.random() < 0.4) this.startFlee(P); else P.st = 'cower'; this.scream(P, d); }
      return;
    }
    if (P.st !== 'free') { if (P.st === 'comply') P.t = Math.max(P.t, 1.2); return; }   // 이미 항복: 무릎 꿇게
    const T = TRAITS[P.trait];
    let p = T.p + Math.min(0.36, 0.12 * (P.yells - 1));
    if (stunned) p += 0.35;
    if (d.hp < HP0 * 0.7 || d.down) p += 0.22;
    if (d.disarmed) p += 0.3;
    if (dist < 5) p += 0.12;
    if (B && B.state !== 'combat') p += 0.15;                                 // 기습
    if (B && B.state === 'combat' && B.seen && dist > 8) p -= 0.2;           // 이미 총격전 중
    p += 0.08 * this.list.filter(Q => Q !== P && Q.kind === 'sus' && (!Q.d.alive || Q.cuffed) && Q.d.root.position.distanceTo(d.root.position) < 10).length;
    if (Math.random() < clamp(p, 0.02, 0.95)) this.comply(P);
    else if (B && B.state !== 'combat') B.alert(eye, true, true);
  }
  comply(P) {
    const d = P.d;
    P.st = 'comply'; P.t = 0; d.noAim = true;
    if (P.kind === 'sus') {
      if (!d.disarmed) { const f = V(-Math.sin(d.root.rotation.y), 0, -Math.cos(d.root.rotation.y)); d.dropRifle(f.multiplyScalar(0.6).add(V((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)), 0.7); d.disarmed = true; }
      P.fake = !P.weapon?.collected && Math.random() < TRAITS[P.trait].fake;
      P.fakeT = 3.5 + Math.random() * 5;
      if (d.brain) { d.brain.fetchT = 0; d.brain.pickT = 0; }
      d.ctl = (dt) => this.susCtl(P, dt);
    }
    d.pose = 'up'; this.o.hud.toast(P.kind === 'sus' ? '용의자 항복' : '민간인 따름', 0.9);
  }
  startFlee(P) {
    P.st = 'flee'; P.fleeT = 3 + Math.random() * 2.5; P.flee = null;
  }

  // ───── 조종: 항복한 용의자 ─────
  susCtl(P, dt) {
    const d = P.d, eye = this.o.camera.position, me = d.root.position;
    const face = Math.atan2(-(eye.x - me.x), -(eye.z - me.z));
    P.t += dt;
    if (P.st === 'cuffed') { P.kneel += (KNEEL - P.kneel) * Math.min(1, dt * 3); d.pose = 'back'; d.poseK = Math.min(1, d.poseK + dt * 3); return { crouch: P.kneel }; }
    if (P.st === 'reach') {   // 거짓 항복: 떨어진 총으로 몸을 날림
      const rp = d.rifleSpot(); d.pose = 'side'; d.poseK = Math.max(0, d.poseK - dt * 4);
      if (!rp || P.weapon?.collected) { P.st = 'comply'; P.t = 1.2; d.pose = 'up'; return { crouch: 0 }; }
      const t = V(rp.x, me.y, rp.z);
      if (t.distanceTo(me) > 0.5) { d.brain.moveTo(t, 3.2, dt); return { speed: 3.2, run: true, face: d.brain.faceYaw }; }
      P.pickT = (P.pickT || 0) + dt;
      if (P.pickT > 0.45) {   // 총을 집고 교전
        d.pickUp(); d.ctl = null; d.pose = null; P.st = 'free'; P.weapon = null; d.noAim = false;
        d.brain.alert(eye, false); d.brain.reactT = 0.25; d.brain.mode = 'close';
        this.o.hud.toast('거짓 항복!', 1.2);
      }
      return { crouch: 1, face };
    }
    // 항복: 손 들기 → 잠시 뒤 무릎
    d.pose = 'up'; d.poseK = Math.min(1, d.poseK + dt * 3.5);
    if (P.t > 1.6) P.kneel += (KNEEL - P.kneel) * Math.min(1, dt * 2.5);
    // 거짓 항복: 플레이어가 멀어지거나 다른 데를 보면, 가까운 총이 회수되지 않았으면 다시 집음
    if (P.fake && !P.weapon?.collected) {
      P.fakeT -= dt;
      const to = me.clone().sub(eye), dist = to.length(), look = this.o.camera.getWorldDirection(V()).dot(to.normalize());
      const rp = d.rifleSpot();
      if (P.fakeT <= 0 && rp && rp.distanceTo(me) < 3.2 && Math.abs(rp.y - me.y) < 0.8 && (look < 0.85 || dist > 6) && !(this.act && this.act.P === P)) { P.st = 'reach'; P.pickT = 0; P.kneel = 0; }
    }
    return { crouch: P.kneel, face };
  }

  // ───── 조종: 민간인 · 인질 ─────
  civCtl(P, dt) {
    const d = P.d, eye = this.o.camera.position, me = d.root.position;
    const face = Math.atan2(-(eye.x - me.x), -(eye.z - me.z));
    P.t += dt;
    const ease = (want, rate = 3) => { d.poseK += ((want ? 1 : 0) - d.poseK) * Math.min(1, dt * rate); };
    if (P.st === 'bound' || P.st === 'cuffed') { P.kneel += (KNEEL - P.kneel) * Math.min(1, dt * 3); d.pose = 'back'; ease(true); return { crouch: P.kneel }; }
    if (P.st === 'free2') { d.pose = 'side'; ease(true); P.kneel *= Math.max(0, 1 - dt * 3); return { crouch: P.kneel, face }; }   // 풀려난 인질: 그 자리에 서 있음
    if (P.st === 'comply') { d.pose = 'up'; ease(true, 4); P.kneel += (KNEEL - P.kneel) * Math.min(1, dt * 2.5); return { crouch: P.kneel, face }; }
    // 총소리 · 문 차는 소리를 들었거나 눈앞에 대원이 나타나면 웅크림 (일부는 달아남)
    const now = performance.now() / 1000, dist = Math.hypot(eye.x - me.x, eye.z - me.z);
    if (P.st === 'idle' && (now - P.heardT < 0.3 || (dist < 6 && Math.abs(eye.y - me.y - 1.5) < 1.5 && this.sees(d)))) {
      if (Math.random() < 0.35) this.startFlee(P); else P.st = 'cower';
      this.scream(P, d);
    }
    if (P.st === 'flee') {
      P.fleeT -= dt;
      if (!P.flee || this.moveTo(d, P.flee, 3.0, dt, P)) P.flee = this.fleePoint(d, eye);
      if (P.fleeT <= 0 || !P.flee) { P.st = 'cower'; P.flee = null; }
      d.pose = 'side'; ease(true);
      return { speed: P.flee ? 3.0 : 0, run: true, face: P.face };
    }
    if (P.st === 'cower') { d.pose = 'head'; ease(true, 4); P.kneel += (1.0 - P.kneel) * Math.min(1, dt * 3); return { crouch: P.kneel, face: dist < 8 ? face + Math.PI * 0.75 : null }; }
    d.pose = 'side'; ease(true); return { crouch: 0 };
  }
  sees(d) {
    const h = d.head(V()), eye = this.o.camera.position, to = eye.clone().sub(h), l = to.length(); to.divideScalar(l);
    return !this.o.physics.ray(h, to, Math.max(0, l - 0.3), this.o.player.collider, PLAYER_QUERY);
  }
  floorAt(x, z, y0) { const h = this.o.physics.ray({ x, y: y0 + 1.6, z }, DOWN, 2.4, this.o.player.collider, PLAYER_QUERY); return h && h.normal.y > 0.7 ? h.point.y : null; }
  moveTo(d, t, speed, dt, P) {
    const p = d.root.position, dx = t.x - p.x, dz = t.z - p.z, dd = Math.hypot(dx, dz);
    if (dd < 0.15) return true;
    const step = Math.min(dd, speed * dt), nx = p.x + dx / dd * step, nz = p.z + dz / dd * step, fy = this.floorAt(nx, nz, p.y), ph = this.o.physics;
    P.face = Math.atan2(-dx, -dz);
    if (fy === null || Math.abs(fy - p.y) > 0.4 || !ph.standClear(nx, fy, nz)) return true;
    p.x = nx; p.z = nz; p.y += (fy - p.y) * Math.min(1, dt * 12);
    return false;
  }
  fleePoint(d, from) {
    const me = d.root.position, base = Math.atan2(me.z - from.z, me.x - from.x);
    for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) {
      const a = base + da, len = 2.6, x = me.x + Math.cos(a) * len, z = me.z + Math.sin(a) * len, y = this.floorAt(x, z, me.y);
      if (y === null || Math.abs(y - me.y) > 0.3 || !this.o.physics.standClear(x, y, z)) continue;
      if (this.o.physics.ray(V(me.x, me.y + 0.6, me.z), { x: Math.cos(a), y: 0, z: Math.sin(a) }, len + 0.4, this.o.player.collider, PLAYER_QUERY)) continue;
      return V(x, y, z);
    }
    return null;
  }
  heard(pos, r) {
    if (!this.on) return;
    const now = performance.now() / 1000;
    for (const P of this.list) if (P.kind !== 'sus' && P.d.alive && P.d.root.position.distanceTo(pos) < r) P.heardT = now;
  }
  flashed() { const now = performance.now() / 1000; for (const P of this.list) if (P.d.stun > 0.5) P.flashT = now; }

  // ───── 교전 규칙: 맞기 직전 상태로 판정 ─────
  hurt(d, dmg, info) {
    const P = this.byD.get(d); if (!P || !this.on) return;
    const now = performance.now() / 1000, lethal = d.hp - dmg <= 0 || (info.zone || info.proxy?.userData.zone) === 'head';
    let bad = null;
    if (P.kind !== 'sus') bad = lethal ? ['민간인 사망', -25] : ['민간인 부상', -15];
    else if (P.st === 'cuffed') bad = ['수갑 찬 용의자 사격', lethal ? -25 : -15];
    else if (P.st === 'comply') bad = ['항복한 용의자 사격', lethal ? -20 : -10];
    else if (P.st === 'free' && d.disarmed) {
      const rp = d.rifleSpot(), going = d.brain && rp && d.brain.fetchT > 0 && rp.distanceTo(d.root.position) < 8;
      if (!going) bad = ['비무장 용의자 사격', lethal ? -20 : -10];
    }
    if (!bad) { P.justified = true; return; }
    if (now - P.hurtT < 1.5 && !(lethal && !P.killBad)) return;   // 한 번의 연사는 한 번만
    P.hurtT = now; if (lethal) P.killBad = true;
    this.events.push({ t: this.time || 0, label: bad[0], pts: bad[1] });
    this.o.hud.toast(`부당한 무력 사용 — ${bad[0]} (${bad[1]})`, 2.2);
    this.o.audio.detect?.(true);
  }

  // ───── F 행동 대상: 수갑 · 보고 · 회수 · 인질 풀기 ─────
  target(eye, fwd) {
    if (!this.on) return null;
    let best = null, bs = -1;
    const consider = (P, kind, pt, maxD, minDot) => {
      const to = pt.clone().sub(eye), dist = to.length(); if (dist > maxD) return;
      const dot = to.divideScalar(dist).dot(fwd); if (dot < minDot) return;
      const s = dot - dist * 0.05; if (s > bs) { bs = s; best = { P, kind, pt, dist }; }
    };
    // 사람: 발~머리 선분에서 시선에 가장 가까운 점 (서 있든 무릎 꿇었든 몸 어디를 보든)
    const onBody = (d) => {
      const a = d.root.position.clone().setY(d.root.position.y + 0.35), h = d.head(V()), u = h.clone().sub(a), L = u.length(); u.divideScalar(L);
      const w = a.clone().sub(eye), b = u.dot(fwd), dd = u.dot(w), e = fwd.dot(w), den = 1 - b * b;
      const s = den > 1e-4 ? clamp((b * e - dd) / den, 0, L) : 0;
      return a.addScaledVector(u, s);
    };
    for (const P of this.list) {
      const d = P.d;
      if (d.alive && d.root.visible) {
        const c = onBody(d);
        if (P.st === 'comply') consider(P, 'cuff', c, 2.3, 0.9);
        else if (P.st === 'bound') consider(P, 'free', c, 2.3, 0.9);
        else if ((P.st === 'cuffed' || P.st === 'free2') && !P.reported) consider(P, 'report', c, 3, 0.9);
      } else if (!d.alive && P.deadAt && !P.reported) consider(P, 'report', P.deadAt, 3, 0.8);
      if (P.kind === 'sus' && d.rifleBody && !P.weapon?.collected && P.st !== 'reach') { const rp = d.rifleSpot(); if (rp) consider(P, 'collect', rp, 2.6, 0.8); }
    }
    return best;
  }
  label(t, touch) {
    if (!t) return null;
    const who = t.P.kind === 'sus' ? '용의자' : t.P.kind === 'hos' ? '인질' : '민간인';
    if (touch === 'btn') return { cuff: '수갑', free: '풀기', report: '보고', collect: '회수' }[t.kind];
    const k = touch ? '버튼' : 'F';
    return { cuff: `${who} 수갑 채우기 · ${k} 길게 (남은 수갑 ${this.cuffs})`, free: `인질 풀어 주기 · ${k} 길게`, report: `${who} ${t.P.d.alive ? '' : '쓰러짐 '}보고 · ${k}`, collect: `무기 회수 · ${k} 길게` }[t.kind];
  }
  // 누르기 시작 / 누르는 중 / 뗌. 반환: 진행률(0~1) 또는 null
  press(t) {
    if (!t) return null;
    if (t.kind === 'report') { this.report(t.P); return null; }
    if (t.kind === 'cuff' && this.cuffs <= 0) { this.o.hud.toast('수갑이 없습니다', 1); return null; }
    this.act = { ...t, k: 0, need: t.kind === 'collect' ? COLLECT_T : t.kind === 'free' ? FREE_T : CUFF_T };
    if (t.kind === 'cuff') this.o.audio.cuff?.(0); else if (t.kind !== 'collect') this.o.audio.click?.(0, 1500);
    return 0;
  }
  // 누르는 동안: 조준이 조금 흔들려도 끊기지 않게 대상 상태 · 거리만 확인
  hold(dt) {
    const A = this.act; if (!A) return null;
    const d = A.P.d, eye = this.o.camera.position;
    const pt = A.kind === 'collect' ? d.rifleSpot() : d.alive ? d.chest(V()) : null;
    const ok = pt && pt.distanceTo(eye) < (A.kind === 'collect' ? 2.6 : 2.7) && (A.kind === 'collect' ? !!d.rifleBody : A.P.st === (A.kind === 'cuff' ? 'comply' : 'bound'));
    if (!ok) { this.act = null; return null; }
    A.k += dt / A.need;
    if (A.k >= 1) { this.finish(A); this.act = null; return 1; }
    return A.k;
  }
  release() { this.act = null; }
  finish(A) {
    const P = A.P, d = P.d, { audio, hud } = this.o;
    if (A.kind === 'cuff') {
      this.cuffs--; P.st = 'cuffed'; P.cuffed = true; P.secured = P.kind !== 'sus'; d.poseK = 0.2;
      if (P.kind === 'sus') d.ctl = (dt) => this.susCtl(P, dt);
      audio.cuff?.(1);
      hud.toast(`${P.kind === 'sus' ? '용의자 체포' : '민간인 안전 확보'} · 남은 수갑 ${this.cuffs}`, 1.3); this.say('c2', { delay: 0.1 });
    } else if (A.kind === 'free') {
      P.st = 'free2'; P.secured = true; audio.click?.(0, 2200); hud.toast('인질 확보', 1.3);
    } else if (A.kind === 'collect') {
      if (d.rifleBody) { d.physics.world.removeRigidBody(d.rifleBody); d.rifleBody = null; }
      d.rifle.visible = false; P.weapon = { collected: true };
      audio.click?.(0, 1200); audio.click?.(0.08, 900); hud.toast('무기 회수', 0.9); this.say('w1', { delay: 0.15 });
    }
  }
  report(P) {
    if (P.reported) return;
    P.reported = true;
    const what = !P.d.alive ? (P.kind === 'sus' ? '용의자 사망' : P.kind === 'hos' ? '인질 사망' : '민간인 사망') : P.kind === 'sus' ? '용의자 체포' : P.kind === 'hos' ? '인질 확보' : '민간인 확보';
    this.o.audio.radio?.(); this.o.hud.toast(`본부, ${what} 보고`, 1.3);
    this.say(!P.d.alive ? (P.kind === 'sus' ? 'rd' : 'rx') : P.kind === 'sus' ? 'rs' : P.kind === 'hos' ? 'rh' : 'rc', { delay: 0.25 });
  }

  // ───── 매 프레임 ─────
  update(dt) {
    if (!this.on) return;
    this.yellCd -= dt; if (!this.done) this.time += dt;
    for (const P of this.list) {
      const d = P.d;
      if (!d.alive && !P.deadAt && d.root.visible && d.deathT > 0) {
        P.st = 'dead'; P.deadAt = d.ragdoll ? d.ragdoll.center().clone() : d.chest(V());
        if (P.kind === 'sus' && !P.weapon && d.rifleBody) P.weapon = { collected: false };
      }
      if (P.deadAt && d.ragdoll && d.deathT < 4) P.deadAt.copy(d.ragdoll.center());
      if (P.kind === 'sus' && d.disarmed && d.rifleBody && !P.weapon) P.weapon = { collected: false };
      if (d.stun > 0.5) P.flashT = performance.now() / 1000;
    }
    this.checkT -= dt;
    if (this.checkT <= 0 && !this.done) { this.checkT = 0.5; if (this.cleared()) this.finishRaid(); }
  }
  cleared() {
    // 모두 처리(체포 · 확보 · 사망)되면 끝 — 보고는 점수만 (전엔 보고까지 해야 끝나서, 화면 목표는 다 찼는데 안 끝났음)
    return this.list.length > 0 && this.list.every(P => P.st === 'dead' || P.cuffed || P.secured);
  }
  // 작전 지도에 보여 줄 정찰 정보 (자리는 빼고 수 · 성향 · 인질 층)
  intel() {
    const S = this.list.filter(P => P.kind === 'sus'), tr = { coward: 0, normal: 0, fanatic: 0 };
    for (const P of S) tr[P.trait]++;
    return { sus: S.length, civ: this.list.filter(P => P.kind === 'civ').length, hos: this.list.filter(P => P.kind === 'hos').length, hosF: this.hostRoom?.f ?? 0, traits: tr, cuffs: this.cuffs,
      dark: this.o.level.raid.rooms.filter(r => r.dark).length, locks: this.entryLocks() };
  }
  // 진입구마다 바깥문이 잠겼는지 (진입구 문 자리에서 가장 가까운 바깥문)
  entryLocks() {
    const R = this.o.level.raid, out = {};
    for (const E of R.entries) {
      if (E.open) { out[E.id] = false; continue; }   // 바깥 계단: 문이 없음
      let best = null, bd = 1e9;
      for (const d of R.doors.list) if (d.ext) { const k = Math.hypot(d.hx + d.ux * d.w / 2 - E.dx, d.hz + d.uz * d.w / 2 - E.dz); if (k < bd) { bd = k; best = d; } }
      out[E.id] = !!(best && best.locked && !best.broken);
    }
    return out;
  }
  // 결과 화면용 수
  tally() {
    const S = this.list.filter(P => P.kind === 'sus'), C = this.list.filter(P => P.kind !== 'sus');
    return { susN: S.length, arrested: S.filter(P => P.cuffed).length, killed: S.filter(P => P.st === 'dead').length, civN: C.length, safe: C.filter(P => P.secured && P.d.alive).length,
      hosDead: this.list.some(P => P.kind === 'hos' && !P.d.alive), bad: this.events.length };
  }
  counts() {
    const S = this.list.filter(P => P.kind === 'sus'), C = this.list.filter(P => P.kind !== 'sus');
    return { sus: S.length, susDone: S.filter(P => P.st === 'dead' || P.cuffed).length, civ: C.length, civDone: C.filter(P => P.secured || P.st === 'dead').length, cuffs: this.cuffs, rep: this.list.filter(P => P.reported).length, all: this.list.length };
  }
  score() {
    let earned = 0, max = 0; const lines = [];
    const S = this.list.filter(P => P.kind === 'sus'), C = this.list.filter(P => P.kind !== 'sus');
    const arrested = S.filter(P => P.cuffed).length, killed = S.filter(P => P.st === 'dead').length;
    const rep = this.list.filter(P => P.reported).length, wep = S.filter(P => P.weapon?.collected).length, wepAll = S.filter(P => P.weapon || P.cuffed || P.st === 'dead').length;
    const safe = C.filter(P => P.secured && P.d.alive).length;
    max = S.length * 13 + C.length * 12;
    earned = arrested * 10 + killed * 5 + rep * 2 + wep * 1 + safe * 10;
    lines.push([`용의자 체포 ${arrested}`, arrested * 10], [`용의자 제압 ${killed}`, killed * 5], [`민간인 · 인질 확보 ${safe}/${C.length}`, safe * 10], [`보고 ${rep}/${this.list.length}`, rep * 2], [`무기 회수 ${wep}/${wepAll}`, wep]);
    const base = max ? Math.round(100 * earned / max) : 0, pen = this.events.reduce((a, e) => a + e.pts, 0);
    const total = clamp(base + pen, 0, 100);
    const grade = total >= 95 ? 'S' : total >= 85 ? 'A' : total >= 75 ? 'B' : total >= 65 ? 'C' : total >= 50 ? 'D' : 'F';
    return { base, pen, total, grade, lines, events: this.events.slice() };
  }
  finishRaid() {
    this.done = true;
    const s = this.score();
    this.o.hud.waveBanner?.(`건물 확보 · 등급 ${s.grade}`, true);
    this.o.audio.radio?.(); this.say('ok', { delay: 0.3 });
    this.o.onFinish?.(s);   // 결과 화면 · 보상은 main 에서 (조금 뒤)
  }
  pan(d) { const c = this.o.camera, e = c.matrixWorld.elements, r = V(e[0], 0, e[2]).normalize(), p = d.root.position; return clamp(V(p.x - c.position.x, 0, p.z - c.position.z).normalize().dot(r), -1, 1) * 0.8; }
}

export { TRAIT_N };
