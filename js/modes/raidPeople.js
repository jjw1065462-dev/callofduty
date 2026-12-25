// 급습 작전 (R2 · R4): 건물 안 사람 — BLACK TIDE 용의자 · 민간인 · 인질
//   외치기(F, 겨눈 것이 없을 때) → 처음 외쳤을 때 따르거나(항복) 불응(교전 · 도주). 상태: 교전(free) · 도주(run) · 항복(comply) · 총 집기(reach) · 숨긴 무기 꺼내기(draw → armed) · 중상(incap) · 수갑(cuffed)
//   F 길게: 수갑(+ 몸수색) · 무기 회수 · 인질 풀기 / F 톡: 보고(수갑 찬 사람 · 쓰러진 사람)
//   규칙의 숫자 · 교전 규칙 · 점수: raidRules.js / 결과 화면: ui/raidPlan.js
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';
import { PEOPLE } from '../enemies/people.js';
import { settings } from '../settings.js';
import { opById } from '../meta/operators.js';
import { skinMeshes } from '../weapons/gunSkins.js';
import { RaidTactics } from './raidTactics.js';
import { TRAITS, TRAIT_N, M, INCAP_P, CLEAR_T, FOE_R, PISTOL_P, ROAM_P, HIDE_P, SOAK, PLATE_P, obeyP, judge, scoreOf } from './raidRules.js';

const now = () => performance.now() / 1000;
const ACTIVE = new Set(['free', 'run', 'armed', 'reach', 'draw']);   // 아직 제압하지 못한 용의자
const HOLD_N = { pistol: '권총', knife: '칼' };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const DOWN = { x: 0, y: -1, z: 0 };
const KNEEL = 1.2;           // 무릎 꿇기 (앉기 자세 깊이)
const CUFF_T = 1.1, COLLECT_T = 0.6, FREE_T = 1.4;
const HP0 = 65;
const RIFLE = { dmg: 22 };   // 용의자 소총 한 발: 권총의 두 배 가까이 — 보통 방탄이면 일곱 발쯤에 쓰러짐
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

// 사복 용의자의 겉모습: 민간인과 같은 실사 사람들 가운데 민간인으로 안 쓴 사람 → 차림만 보고는 누가 용의자인지 모름 (무기 · 행동으로 판단)
export function susLooks(n, seed, civ) {
  const r = mulberry(seed * 733 + 41), used = new Set(civ.map(l => l.person));
  const ids = Object.keys(PEOPLE).filter(id => !used.has(id)).map(id => [id, r() + (PEOPLE[id] === 'f' ? 0.45 : 0)]).sort((a, b) => a[1] - b[1]).map(e => e[0]);   // 남자가 많지만 여자도 섞임
  return ids.slice(0, n).map(person => ({ sus: true, woman: PEOPLE[person] === 'f', build: 'athletic', eth: 'white', face: 'open', h: (PEOPLE[person] === 'f' ? 0.94 : 0.98) + r() * 0.07, person }));
}

export class RaidPeople {
  // o: { level, physics, player, camera, hud, audio, dummies, civs(Soldier 목록), effects }
  constructor(o) {
    this.o = o; this.list = []; this.on = false;
    this.cuffs = 6; this.yellCd = 0; this.act = null; this.events = []; this.done = false; this.checkT = 0;
    this.byD = new Map();
    for (const d of o.dummies.list) { d.onHurt = (x, dmg, info) => this.hurt(x, dmg, info); d.mercy = (zone, info) => this.mercy(d, zone, info); d.onFire = () => { const P = this.byD.get(d); if (P) { this.attack(P); P.morale = Math.min(P.m0, P.morale + M.fire); } }; d.keep = true; }
  }

  // ───── 배치 (seed 마다 같은 자리) ─────
  setup(seed) {
    this.o.physics.world.step();   // 방금 만든 벽·가구를 충돌 검사에 반영 (안 하면 빈자리 검사가 모두 통과해 가구 위에 섬)
    const { level, dummies, civs, physics } = this.o, R = level.raid, rnd = mulberry((seed | 0) ^ 0x5eed);
    this.o.audio.loadVoice?.(this.op); this.o.audio.loadDoors?.();
    this.on = true; this.done = false; this.cuffs = 6; this.events = []; this.act = null; for (const P of this.list) P.arm?.removeFromParent(); this.list = []; this.byD.clear(); this.time = 0; this.clearLeft = null;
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
    // 인원: 맵마다 정한 범위에서 판마다 다름 (작전 지도에는 범위만 나옴)
    const N = R.cfg.people || { sus: [6, 9], civ: [2, 4] }, pick = ([a, b]) => a + Math.floor(rnd() * (b - a + 1));
    const pool = dummies.list.filter(d => !civs.includes(d)).map(d => [d, rnd()]).sort((a, b) => a[1] - b[1]).map(e => e[0]);   // 무장 조직원 차림과 사복을 섞음
    const sus = pool.slice(0, Math.min(pool.length, pick(N.sus))), nCiv = 1 + pick(N.civ);
    for (const d of pool) { d.soak = null; if (d.brain) d.brain.tac = null; if (!sus.includes(d)) dummies.hide(d); }
    this.tac ??= new RaidTactics({ physics, level, player: this.o.player, doors: R.doors, list: () => this.list }); this.tac.reset(); this.saidVest = this.saidFoe = false;
    // 용의자
    sus.forEach((d, i) => {
      const hall = i >= sus.length - 2;                  // 두 명은 복도에서 시작
      const r = i === 0 ? hostRoom : hall ? halls[Math.floor(rnd() * halls.length)] : pickRoom(rooms);
      const p = spotIn(r); if (!p) { dummies.hide(d); return; }
      dummies.spawnGuard(d, { p, yaw: faceTo(p, r), patrol: null, hp: HP0 });
      const plain = !!d.look?.sus, hg = rnd() < PISTOL_P + (plain ? 0.2 : -0.25);   // 사복은 권총이 많고, 무장 조직원은 소총이 많음
      d.rifle.visible = true; d.relaxed = false;
      d.setHandgun(hg, null); d.brain.gun = hg ? null : RIFLE; d.brain.boost = 1.3;
      const tr = rnd(), trait = tr < 0.35 ? 'coward' : tr < 0.8 ? 'normal' : 'fanatic';
      const T = TRAITS[trait], m0 = T.m[0] + rnd() * (T.m[1] - T.m[0]);
      this.add({ d, kind: 'sus', trait, st: 'free', room: r, m0, morale: m0, hg, hold: rnd() < T.hold ? { kind: rnd() < 0.55 ? 'pistol' : 'knife', out: false, collected: false } : null });
      const P = this.byD.get(d), pl = rnd();
      P.vest = d.outfit?.vest === false || d.look?.sus ? null : pl < PLATE_P[trait] ? 'plate' : 'soft'; P.plateHit = 0; P.conceal = plain && hg && rnd() < HIDE_P ? 1 : 0; if (P.vest) d.soak = (dmg, zone, info) => this.soak(P, dmg, zone, info);
      this.tac.attach(P, i > 0 && (hall || rnd() < ROAM_P));
    });
    // 민간인 (첫 번째는 인질)
    civs.forEach((d, i) => {
      if (i >= nCiv) { dummies.hide(d); return; }
      const hos = i === 0, r = hos ? hostRoom : pickRoom(rooms.filter(x => x.f >= g || rnd() < 0.3));
      const p = spotIn(r); if (!p) { dummies.hide(d); return; }
      d.base.copy(p); d.patrol = null; d.yaw0 = faceTo(p, r); d.reset(); d.rise = 1; d.hp = 40;
      d.rifle.visible = false; d.noRifle = true; d.disarmed = true; d.ring.visible = false;
      this.add({ d, kind: hos ? 'hos' : 'civ', trait: 'civ', st: hos ? 'bound' : rnd() < 0.55 ? 'cower' : 'idle', room: r });
    });
    if (this.list.some(P => P.hg)) skinMeshes('mpistol').then(g => { for (const P of this.list) if (P.hg && P.d.handgun && !P.d.hgMesh) P.d.setHandgun(true, g.clone()); }).catch(() => {});
    for (const k of ['pistol', 'knife']) if (this.list.some(P => P.hold?.kind === k)) skinMeshes(k).then(g => { for (const P of this.list) if (P.hold?.kind === k && !P.arm) { P.arm = g.clone(); P.arm.visible = !!P.hold.out && !P.hold.collected; P.d.scene.add(P.arm); } }).catch(() => {});
    this.cuffs = 16;   // 모두 체포 · 확보할 수 있게 (전엔 6개 → 사람이 더 많아 끝낼 수 없었음)
  }
  // ───── 급습 튜토리얼 (modes/tutRaid.js): 정한 자리에 한 사람씩. force: 외쳤을 때 'comply' 따름 · 'refuse' 불응 (그 전엔 가만히 서 있음) ─────
  startScript() {
    this.o.physics.world.step(); this.o.audio.loadVoice?.(this.op); this.o.audio.loadDoors?.();
    this.on = true; this.scripted = true; this.done = false; this.cuffs = 16; this.events = []; this.act = null; this.list = []; this.byD.clear(); this.time = 0; this.clearLeft = null; this.hostRoom = null;
    const { physics, level, player, dummies } = this.o; this.tac ??= new RaidTactics({ physics, level, player, doors: level.raid.doors, list: () => this.list }); this.tac.reset(); this.saidVest = this.saidFoe = true;
    for (const d of dummies.list) { d.soak = null; if (d.brain) d.brain.tac = null; dummies.hide(d); }
  }
  // kind: 'civ' 민간인 · 'plain' 사복 용의자 · 'armed' 무장 조직원 차림
  place(kind, p, yaw, { hg = false, force = 'comply', dmg = 8 }) {
    const { dummies, civs } = this.o, civ = kind === 'civ', d = (civ ? civs : dummies.list.filter(x => !civs.includes(x) && (kind === 'plain') === !!x.look?.sus)).find(x => !this.byD.has(x)) || dummies.list.find(x => !civs.includes(x) && !this.byD.has(x)), room = this.o.level.raid.rooms[0];
    if (civ) {
      d.base.copy(p); d.patrol = null; d.yaw0 = yaw; d.reset(); d.rise = 1; d.hp = 40; d.rifle.visible = false; d.noRifle = true; d.disarmed = true; d.ring.visible = false;
      this.add({ d, kind: 'civ', trait: 'civ', st: 'idle', room });
    } else {
      dummies.spawnGuard(d, { p: V(p.x, p.y, p.z), yaw, patrol: null, hp: HP0 }); d.relaxed = !!d.rest; d.setHandgun(hg, null); d.brain.gun = { dmg }; d.brain.boost = 1; d.brain.acc = 1;
      this.add({ d, kind: 'sus', trait: 'normal', st: 'free', room, m0: 100, morale: 100, hg, hold: null }); const P = this.byD.get(d); P.vest = null; P.conceal = 0; P.wait = true; d.ctl = () => ({ crouch: 0 }); d.noAim = true;
      if (hg) skinMeshes('mpistol').then(g => { if (P.d.handgun && !P.d.hgMesh) P.d.setHandgun(true, g.clone()); }).catch(() => {});
      this.tac.attach(P, false);
    }
    const P = this.byD.get(d); P.force = force; return P;
  }
  unplace(P) { this.list = this.list.filter(x => x !== P); this.byD.delete(P.d); if (this.act?.P === P) this.act = null; if (P.d.brain) P.d.brain.tac = null; this.o.dummies.hide(P.d); }
  // 단계를 건너뜀: 그 사람은 이미 묶고 보고까지 한 것으로
  settle(P) {
    const d = P.d; P.wait = false; P.reported = true; if (!d.alive) return;
    if (P.kind === 'sus') { if (d.rifleBody) { d.physics.world.removeRigidBody(d.rifleBody); d.rifleBody = null; } d.disarmed = true; d.rifle.visible = false; P.weapon = { collected: true }; d.noAim = true; d.ctl = (dt) => this.susCtl(P, dt); }
    P.st = 'cuffed'; P.cuffed = true; P.secured = P.kind !== 'sus';
  }
  // 방탄조끼: 몸통에 맞은 탄만 줄임 (팔다리 · 머리는 그대로)
  soak(P, dmg, zone, info) {
    if (zone !== 'body' || info.blast || info.burn || info.melee || info.gun == null) return dmg;
    let k = 1;
    if (P.vest === 'plate') { k = P.plateHit < SOAK.plate.hits ? SOAK.plate.k : SOAK.plate.after; P.plateHit++; } else k = info.gun > 0 ? SOAK.soft.rifle : SOAK.soft.pistol;
    if (k < 0.7) { this.o.audio.hitMetal?.(P.d.root.position.distanceTo(this.o.camera.position)); if (!this.saidVest) { this.saidVest = true; this.o.hud.toast('방탄조끼에 막힘 — 머리나 다리를 노리세요', 1.6); } }
    return dmg * k;
  }
  add(P) {
    Object.assign(P, { t: 0, yells: 0, reported: false, cuffed: false, secured: false, hurtT: -9, fake: false, fakeT: 0, weapon: null, deadAt: null, flashT: -9, kneel: 0, poseK: 0, heardT: -9, fleeT: 0, flee: null, stubT: 0, threatT: -9, calmT: -9, hot: false, warned: false, foe: false, unseenT: 0, supp: 0, incap: false, armAt: null });
    P.d.sideArm = null;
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
  // ───── 이어하기: 사람마다 지금 상태를 적고, 같은 배치(seed)로 다시 만든 뒤 되돌림 ─────
  saveRun() {
    const n = (v) => Math.round(v * 100) / 100, v3 = (v) => v ? [n(v.x), n(v.y), n(v.z)] : null;
    return { cuffs: this.cuffs, time: this.time, vest: this.saidVest ? 1 : 0, stress: this.tac?.stress || 0, ev: this.events.map(e => ({ t: e.t, label: e.label, pts: e.pts, dead: e.dead ? 1 : 0, i: this.list.indexOf(e.P) })),
      p: this.list.map(P => {
        const d = P.d, up = d.alive, busy = P.st === 'run' || P.st === 'free' && d.brain?.state === 'combat';
        return { k: P.kind, st: P.st, up: up ? 1 : 0, at: v3(up ? d.root.position : P.deadAt || d.root.position), y: n(d.root.rotation.y), hp: Math.round(d.hp), dn: d.down ? d.downSide : 0, dis: d.disarmed ? 1 : 0, m: n(P.morale ?? 0), busy: busy ? 1 : 0,
          wp: P.weapon ? (P.weapon.collected ? 2 : 1) : 0, wat: d.rifleBody ? v3(d.rifleBody.translation()) : null, hold: P.hold ? { ...P.hold } : null, arm: v3(P.armAt),
          f: ['reported', 'cuffed', 'secured', 'incap', 'fake', 'faked', 'refused', 'warned', 'foe', 'killBad'].filter(k => P[k]), ph: P.plateHit | 0, yl: P.yells | 0, cn: P.conceal ? 1 : 0 };
      }) };
  }
  loadRun(m) {
    if (!m?.p || m.p.length !== this.list.length || m.p.some((s, i) => s.k !== this.list[i].kind)) return false;   // 배치가 다르면(판올림 등) 처음 상태로
    const { hud, audio } = this.o, toast = hud.toast; hud.toast = () => {}; void audio;
    try {
      m.p.forEach((s, i) => {
        const P = this.list[i], d = P.d;
        for (const k of s.f) P[k] = true;
        P.morale = s.m; P.plateHit = s.ph; P.yells = s.yl;
        if (P.kind === 'sus' && (!s.cn || s.st !== 'free')) P.conceal = 0;   // 이미 꺼낸 무기를 다시 숨기지 않게
        if (P.hold && s.hold) Object.assign(P.hold, s.hold);
        d.root.position.set(...s.at); d.base.copy(d.root.position); d.root.rotation.y = d.yaw0 = s.y;
        if (s.wat || s.wp === 2 || s.dis && P.kind === 'sus') {   // 놓친 총: 바닥에 있던 자리로 · 회수했으면 없음
          if (!d.disarmed) { d.dropRifle(V(0, 0, 1), 0); d.disarmed = true; }
          const b = d.rifleBody;
          if (b && s.wat) { b.setTranslation({ x: s.wat[0], y: s.wat[1] + 0.05, z: s.wat[2] }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
          if (s.wp === 2 || !s.wat) { if (b) { d.physics.world.removeRigidBody(b); d.rifleBody = null; } d.rifle.visible = false; }
          P.weapon = s.wp ? { collected: s.wp === 2 } : null;
        }
        if (P.hold?.dropped && s.arm) { P.armAt = V(...s.arm); P.hold.out = false; }
        if (!s.up) {   // 쓰러진 사람: 그 자리에서 다시 힘이 풀려 누움
          const by = s.at[1]; d.root.position.y = this.floorAt(s.at[0], s.at[2], by + 0.3) ?? by; d.hp = 0; d.alive = false; d.deathT = 0.01; d.ring.visible = false; d.pooled = true;
          d.die({ dir: V(Math.sin(s.y), 0, Math.cos(s.y)), force: 0.4 }); P.st = 'dead'; P.deadAt = V(...s.at); return;
        }
        d.hp = s.hp; if (s.dn) d.collapse(s.dn);
        if (P.kind !== 'sus') { P.st = s.st === 'flee' ? 'cower' : s.st; if (P.st === 'comply') { d.pose = 'up'; d.poseK = 1; } else if (P.st === 'cuffed') { d.pose = 'back'; d.poseK = 1; P.kneel = KNEEL; } return; }
        if (s.st === 'cuffed' || s.st === 'comply' || s.st === 'incap') { this.take(P, s.st); P.calmT = now(); if (s.st === 'incap') P.fakeT = 6; else { d.pose = s.st === 'cuffed' ? 'back' : 'up'; d.poseK = 1; P.kneel = KNEEL; if (s.st === 'comply') P.fakeT = 6; } }
        else if (s.st === 'draw' || s.st === 'armed' || s.st === 'reach') { this.take(P, 'comply'); P.calmT = now(); P.fakeT = 4; P.fake = true; if (P.hold) P.hold.out = false; d.pose = 'up'; d.poseK = 1; }   // 덤비던 순간: 숨 돌릴 틈을 주고 다시
        else if (s.busy) d.brain?.suspect(this.o.camera.position, 0.7);   // 싸우던 사람은 이쪽을 경계하며 찾음
      });
      this.cuffs = m.cuffs; this.time = m.time; this.saidVest = !!m.vest; if (this.tac) this.tac.stress = m.stress || 0;
      this.events = (m.ev || []).map(e => ({ t: e.t, label: e.label, pts: e.pts, dead: !!e.dead, P: this.list[e.i] }));
    } finally { hud.toast = toast; }
    return true;
  }
  stop() {
    this.on = false; this.act = null;
    for (const P of this.list) { P.arm?.removeFromParent(); P.d.sideArm = null; if (P.d.handgun) P.d.setHandgun(false); P.d.soak = null; if (P.d.brain) { P.d.brain.gun = null; P.d.brain.tac = null; } P.d.ctl = null; P.d.pose = null; P.d.noAim = false; }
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
      if (P.kind === 'sus' && dist < 11 && Math.abs(to.y * dist) < 2.4) P.warned = true;   // 경고를 들음 (벽 너머라도)
      // 외친 소리는 근처 용의자에게 들림 (못 보는 곳이면 확인하러 옴)
      if (P.kind === 'sus' && P.st === 'free' && dist < 11 && d.brain?.state === 'patrol') d.brain.suspect(eye, 0.6);
      if (dist > 14 || (!near && cone < 0.8) || (near && cone < 0.2)) continue;
      if (physics.ray(eye, to, Math.max(0, dist - 0.35), player.collider, PLAYER_QUERY)) continue;
      hit.push([P, dist]);
    }
    let line;
    if (hit.some(([P]) => P.kind === 'sus' && ACTIVE.has(P.st))) line = YELL_SUS;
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
      const p = this.scripted ? 1 : clamp(0.5 + 0.15 * (P.yells - 1) + (stunned ? 0.35 : 0) + (dist < 4 ? 0.1 : 0), 0, 0.97);
      if (Math.random() < p) this.comply(P);
      else { P.stubT = 1.5 + Math.random() * 2; if (P.st === 'idle' && Math.random() < 0.4) this.startFlee(P); else P.st = 'cower'; this.scream(P, d); }
      return;
    }
    P.warned = true;
    if (P.st === 'comply') { P.t = Math.max(P.t, 1.2); P.fakeT += 2; this.shake(P, 6); if (P.morale < 6) P.fake = false; return; }   // 이미 항복: 무릎 꿇리고 딴생각을 누름
    if (!ACTIVE.has(P.st) || P.st === 'reach' || P.st === 'draw') return;
    if (P.wait) { P.wait = false; d.relaxed = false; if (P.force === 'comply') this.comply(P); else { P.refused = true; this.fight(P, 0.9); this.o.hud.toast('불응 — 사격 허가', 1.6); } return; }
    const cold = B && B.state !== 'combat' && P.st === 'free';   // 아직 눈치채지 못함 = 기습
    // 처음 한 번에 갈림: 따르거나, 안 따르고 싸움 (불응 → 사살해도 정당)
    if (!P.refused) {
      if (Math.random() < obeyP({ trait: P.trait, stunned: stunned || d.disarmed, cold, hot: P.hot, breach: now() - (this.breachT ?? -9) < 6, morale: P.morale })) this.comply(P);
      else this.refuse(P);
      return;
    }
    // 이미 불응한 용의자: 다쳤거나 섬광에 맞아 사기가 꺾였을 때만 다시 먹힘
    this.shake(P, (M.yellMore + (dist < 5 ? M.near : 0)) * (P.hot && !stunned && !d.disarmed && d.hp > HP0 * 0.7 ? M.brave : 1) + (stunned ? 12 : 0));
    if (P.morale < M.give + (stunned || d.disarmed ? 10 : 0)) this.comply(P);
    else if (cold) B.alert(eye, true, true);
  }
  // 불응: 잠깐 뒤 총을 들어 쏘거나, 달아나 숨었다가 싸움
  refuse(P) {
    const d = P.d; P.refused = true;
    if (!d.down && !d.disarmed && d.root.position.distanceTo(this.o.camera.position) > 3 && Math.random() < TRAITS[P.trait].flee) { this.take(P, 'run'); P.fleeT = 2 + Math.random() * 2; P.flee = null; }
    else this.fight(P, 0.35 + Math.random() * 0.45);
    this.o.hud.toast('불응 — 사격 허가', 1.3);
  }
  // 사복 · 권총 일부: 눈치채기 전에는 총을 허리 뒤에 숨기고 민간인처럼 서 있음 → 싸우기로 하면 꺼냄 (꺼내는 동안은 못 쏨)
  hidden(P, dt) {
    const d = P.d, B = d.brain;
    if (P.conceal === 1) {
      if (P.st === 'free' && B.state !== 'combat' && !d.disarmed) { d.pose = 'side'; d.poseK = 1; d.relaxed = true; d.rifle.visible = false; return; }
      P.conceal = 2; P.drawT = 0.6; d.relaxed = false;
      if (P.st === 'free' && !d.disarmed) { d.pose = 'waist'; d.poseK = 1; B.reactT = Math.max(B.reactT, 0.7); this.o.audio.one?.(['act/cloth1', 'act/cloth2'], 0.5, { pan: this.pan(d) }); }
    }
    P.drawT -= dt;
    if (P.st !== 'free' || d.disarmed || P.drawT <= 0) { P.conceal = 0; if (P.st === 'free') d.pose = null; if (!d.disarmed) d.rifle.visible = true; }
  }
  // 사기 깎기 (성향마다 정도가 다름)
  shake(P, n) { if (P.kind === 'sus' && P.d.alive) P.morale = clamp(P.morale - n * TRAITS[P.trait].k, 0, 100); }
  shakeNear(p, r, n, skip) { for (const P of this.list) if (P !== skip && ACTIVE.has(P.st)) { const q = P.d.root.position; if (Math.abs(q.y - p.y) < 2.4 && q.distanceTo(p) < r) this.shake(P, n); } }
  breach(p) { if (this.on) { this.tac?.loud(0.12); this.breachT = now(); this.shakeNear(p, 9, M.breach); } }
  // 공격 행동(사격 · 총 집기 · 숨긴 무기): 2초 동안 무력 사용 정당 + 그 사람에게 받은 감점(사망 제외) 취소
  aggress(P) {
    if (this.tac) this.tac.loud(0.03);
    P.threatT = now();
    const n = this.events.length; this.events = this.events.filter(e => e.P !== P || e.dead);
    if (this.events.length < n) this.o.hud.toast('계속 공격함 — 감점 취소', 1.6);
  }
  // 먼저 쏨(찌름): 그 용의자와 그 총격전 근처의 용의자는 그 뒤로 숨거나 달아나도 경고 없이 사살해도 됨 (항복 · 비무장 · 중상 · 수갑은 그대로 보호)
  attack(P) {
    const p = P.d.root.position;
    if (!P.foe && !P.warned && !this.saidFoe) { this.saidFoe = true; this.o.hud.toast('적이 먼저 발포 — 경고 없이 사격 가능', 1.8); }
    for (const Q of this.list) if (Q.kind === 'sus' && !Q.foe) { const q = Q.d.root.position; if (Q === P || Math.abs(q.y - p.y) < 2.4 && q.distanceTo(p) < FOE_R) Q.foe = true; }
    this.aggress(P);
  }
  take(P, st) { P.st = st; P.t = 0; P.d.noAim = st !== 'run' && st !== 'draw'; P.d.ctl = (dt) => this.susCtl(P, dt); }
  // 다시 싸움: AI 에게 돌려줌
  fight(P, react = 0.35) {
    const d = P.d, B = d.brain; d.ctl = null; d.pose = null; d.noAim = false; P.st = 'free'; P.kneel = 0;
    B.alert(this.o.camera.position, false); B.state = 'combat'; B.reactT = react; if (B.mode === 'hide') B.mode = 'pick';
  }
  comply(P) {
    const d = P.d;
    if (P.kind !== 'sus') { P.st = 'comply'; P.t = 0; d.noAim = true; d.pose = 'up'; this.o.hud.toast('민간인 따름', 0.9); return; }
    if (!d.disarmed) { const f = V(-Math.sin(d.root.rotation.y), 0, -Math.cos(d.root.rotation.y)); d.dropRifle(f.multiplyScalar(0.6).add(V((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)), 0.7); d.disarmed = true; }
    if (P.hold?.out) this.dropArm(P);
    this.take(P, 'comply'); P.calmT = now();
    P.fake = !this.scripted && !P.faked && Math.random() < TRAITS[P.trait].fake * (P.morale < 8 ? 0.4 : 1);
    P.fakeT = 3.5 + Math.random() * 5;
    if (d.brain) { d.brain.fetchT = 0; d.brain.pickT = 0; }
    d.pose = 'up'; this.o.hud.toast('용의자 항복 — 수갑', 1);
    this.shakeNear(d.root.position, 10, M.friend, P);
  }
  // 몸에 맞아 죽을 만큼 다침 → 가끔 숨이 붙은 채 쓰러짐 (총을 놓침 · 수갑을 채워야 함). 참이면 hit() 이 살려 둠
  mercy(d, zone, info) {
    const P = this.byD.get(d);
    if (!this.on || this.scripted || !P || P.kind !== 'sus' || P.incap || P.killBad || P.st === 'cuffed' || zone === 'head' || info.blast || info.burn || Math.random() > INCAP_P) return false;
    if (!d.disarmed) d.disarm(info.dir ? V(info.dir.x, 0, info.dir.z) : null);
    if (P.hold?.out) this.dropArm(P);
    P.incap = true; this.take(P, 'incap'); P.calmT = now(); d.collapse(Math.random() < 0.5 ? 'Left' : 'Right');
    P.fake = P.hold?.kind === 'pistol' && !P.hold.collected && !P.hold.dropped && Math.random() < 0.5; P.fakeT = 4 + Math.random() * 5;
    this.o.hud.toast('용의자 중상 — 수갑 필요', 1.3); this.shakeNear(d.root.position, 10, M.friend, P);
    return true;
  }
  // 손에 든 숨긴 무기를 바닥에 떨어뜨림
  dropArm(P) {
    const d = P.d, a = P.arm; P.hold.out = false; P.hold.dropped = true; d.sideArm = null;
    const q = d.root.position, y = this.floorAt(q.x, q.z, q.y) ?? q.y, yaw = d.root.rotation.y;
    P.armAt = V(q.x - Math.sin(yaw) * 0.5 + Math.cos(yaw) * 0.25, y + 0.025, q.z - Math.cos(yaw) * 0.5 - Math.sin(yaw) * 0.25);
    if (a) { a.visible = true; a.position.copy(P.armAt); a.rotation.set(0, yaw + 0.8, Math.PI / 2, 'YXZ'); }
    this.o.audio.one?.(['act/gbounce1', 'act/gbounce2'], 0.35, { delay: 0.35, pan: this.pan(d) });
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
    const D = this.o.camera.getWorldDirection(V()), to = V(me.x - eye.x, me.y + 1.1 - eye.y, me.z - eye.z), dist = to.length(), look = D.dot(to.divideScalar(dist || 1));
    if (P.st === 'run') {   // 총을 든 채 다른 곳으로 달아나 숨었다가 다시 싸움
      P.fleeT -= dt;
      if (!P.flee || this.moveTo(d, P.flee, 3.6, dt, P)) P.flee = this.fleePoint(d, eye);
      if (P.fleeT <= 0 || !P.flee) { this.fight(P, 0.6); return {}; }
      return { speed: 3.6, run: true, face: P.face };
    }
    if (P.st === 'draw') {   // 허리춤에 손을 넣음 → 권총 · 칼
      d.pose = 'waist'; d.poseK = 1; P.kneel *= Math.max(0, 1 - dt * 3);
      if (P.t > 0.75) { P.hold.out = true; P.st = 'armed'; P.t = 0; P.shotT = 0.15; d.sideArm = P.arm || null; if (P.arm) P.arm.visible = true; this.aggress(P); this.o.hud.toast(`${HOLD_N[P.hold.kind]}을 꺼냄!`, 1.2); }
      return { face, crouch: P.kneel };
    }
    if (P.st === 'armed') {
      const sees = this.sees(d), dead = this.o.player.dead; P.shotT -= dt; d.aimPitch = Math.atan2(eye.y - 0.25 - (me.y + (d.down ? 0.75 : 1.4)), Math.max(0.5, Math.hypot(eye.x - me.x, eye.z - me.z)));
      if (P.hold.kind === 'pistol') {
        d.pose = 'point'; d.poseK = 1;
        if (P.shotT <= 0 && sees && !dead && d.stun <= 0) {
          P.shotT = 0.45 + Math.random() * 0.35; this.attack(P);
          const hit = Math.random() < clamp(0.62 - dist * 0.03, 0.2, 0.55) * (this.o.player.sprinting ? 0.6 : 1), mz = d.b.RightHand.getWorldPosition(V());
          const end = hit ? eye.clone().add(V(0, -0.25, 0)) : eye.clone().add(V((Math.random() - 0.5) * 1.6, 0.35, (Math.random() - 0.5) * 1.6));
          this.o.effects.tracer?.(mz, end); this.o.audio.one?.(['gun/sup1', 'gun/sup2', 'gun/sup3'], 0.95 * 8 / (6 + dist), { pan: this.pan(d) });
          if (hit) d.brain.w.onPlayerHit(13, me, null, 'pistol');
        }
        return { face, crouch: 0 };
      }
      d.pose = 'stab'; d.poseK = 1; d.stabK = Math.max(0, (d.stabK || 0) - dt * 3.2);
      const t = V(eye.x, me.y, eye.z), dd = t.distanceTo(me);
      if (dd > 1.15 && !d.down && d.stun <= 0) { this.moveTo(d, t, 3.5, dt, P); return { speed: 3.5, run: true, face }; }
      if (dd < 1.6 && P.shotT <= 0 && sees && !dead && d.stun <= 0) { P.shotT = 0.95; d.stabK = 1; this.attack(P); this.o.audio.swish?.(); d.brain.w.onPlayerHit(24, me, null, 'knife'); }
      return { face };
    }
    if (P.st === 'reach') {   // 거짓 항복: 떨어진 총으로 몸을 날림
      const rp = d.rifleSpot(); d.pose = 'side'; d.poseK = Math.max(0, d.poseK - dt * 4); P.threatT = now();
      if (!rp || P.weapon?.collected) { P.st = 'comply'; P.t = 1.2; P.calmT = now(); d.noAim = true; d.pose = 'up'; return { crouch: 0 }; }
      const t = V(rp.x, me.y, rp.z);
      if (t.distanceTo(me) > 0.5) { d.brain.moveTo(t, 3.2, dt); return { speed: 3.2, run: true, face: d.brain.faceYaw }; }
      P.pickT = (P.pickT || 0) + dt;
      if (P.pickT > 0.45) {   // 총을 집고 교전
        d.pickUp(); P.weapon = null; this.aggress(P); this.fight(P, 0.25); d.brain.mode = 'close';
        this.o.hud.toast('거짓 항복!', 1.2);
      }
      return { crouch: 1, face };
    }
    const hidden = P.hold && !P.hold.collected && !P.hold.dropped, away = look < 0.85 || dist > 6;
    if (P.st === 'incap') {   // 중상: 주저앉아 신음. 숨긴 권총이 있으면 한눈팔 때 꺼냄
      d.pose = 'side'; d.poseK = Math.min(1, d.poseK + dt * 3);
      if (P.fake && hidden && (P.fakeT -= dt) <= 0 && away && dist < 12 && !(this.act?.P === P)) { P.faked = true; P.fake = false; this.take(P, 'draw'); this.aggress(P); }
      return {};
    }
    // 항복: 손 들기 → 잠시 뒤 무릎
    d.pose = 'up'; d.poseK = Math.min(1, d.poseK + dt * 3.5);
    if (P.t > 1.6) P.kneel += (KNEEL - P.kneel) * Math.min(1, dt * 2.5);
    // 거짓 항복: 플레이어가 멀어지거나 다른 데를 보면 숨긴 무기를 꺼내거나, 회수하지 않은 총을 다시 집음
    if (P.fake && (P.fakeT -= dt) <= 0 && !(this.act?.P === P)) {
      const rp = d.rifleSpot(), gun = rp && !P.weapon?.collected && !d.down && rp.distanceTo(me) < 3.2 && Math.abs(rp.y - me.y) < 0.8;
      const go = (st) => { P.faked = true; P.fake = false; this.take(P, st); d.noAim = false; P.pickT = 0; this.aggress(P); if (st === 'reach') P.kneel = 0; else this.o.audio.one?.(['act/cloth1', 'act/cloth2'], 0.5, { pan: this.pan(d) }); };
      if (hidden && (away || (P.trait === 'fanatic' && dist < 3.5))) go('draw');
      else if (gun && away) go('reach');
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
      if (!this.scripted && Math.random() < 0.35) this.startFlee(P); else P.st = 'cower';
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
    if (r > 10) this.tac?.loud(r > 20 ? 0.06 : 0.04);   // 총소리가 이어질수록 용의자가 덜 머뭇거림
    const now = performance.now() / 1000;
    for (const P of this.list) if (P.d.alive && P.d.root.position.distanceTo(pos) < r) { P.heardT = now; if (ACTIVE.has(P.st) && P.supp < 24 && r > 10) { P.supp += M.shots; this.shake(P, M.shots * 0.6); } }   // 총소리: 용의자는 조금씩 위축
  }
  flashed() { const t = now(); for (const P of this.list) if (P.d.stun > 0.5) { if (t - P.flashT > 2) this.shake(P, M.flash); P.flashT = t; } }

  // ───── 교전 규칙: 맞기 직전 상태로 판정 ─────
  hurt(d, dmg, info) {
    const P = this.byD.get(d); if (!P || !this.on) return;
    const t = now(), dead = d.hp - dmg <= 0 || (info.zone || info.proxy?.userData.zone) === 'head';
    const rp = d.disarmed ? d.rifleSpot() : null, going = !!(rp && d.brain?.fetchT > 0 && rp.distanceTo(d.root.position) < 8);
    let bad = judge({ kind: P.kind, st: P.st, armed: !d.disarmed, going, hot: P.hot, warned: P.warned, foe: P.foe, threat: t - P.threatT, calm: t - P.calmT });
    if (!bad && P.badE && t - P.hurtT < 1.2 && t - P.threatT > 2) bad = P.badE;   // 부당한 연사의 남은 총알
    if (P.kind === 'sus') this.shake(P, M.wound);
    if (!bad) return;
    if (t - P.hurtT < 1.2 && !(dead && !P.killBad)) return;   // 한 번의 연사는 한 번만
    P.hurtT = t; P.badE = bad; const pts = dead ? bad[2] : bad[1];
    if (dead) { P.killBad = true; this.events = this.events.filter(e => e.P !== P); }   // 죽으면 다쳤을 때 감점 대신
    this.events.push({ t: this.time || 0, label: bad[0] + (dead ? ' (사망)' : ''), pts, P, dead });
    this.o.hud.toast(`부당한 무력 사용 — ${bad[0]} (${pts})`, 2.2);
    this.o.audio.detect?.(true);
    this.onBad?.(P, bad, dead, pts); if (P.wait && !dead) { P.wait = false; d.relaxed = false; if (P.force === 'comply') this.comply(P); else { P.refused = true; this.fight(P, 0.5); } }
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
        if (P.st === 'comply' || P.st === 'incap') consider(P, 'cuff', c, 2.3, 0.9);
        else if (P.st === 'bound') consider(P, 'free', c, 2.3, 0.9);
        else if ((P.st === 'cuffed' || P.st === 'free2') && !P.reported) consider(P, 'report', c, 3, 0.9);
      } else if (!d.alive && P.deadAt && !P.reported) consider(P, 'report', P.deadAt, 3, 0.8);
      if (P.kind === 'sus' && d.rifleBody && !P.weapon?.collected && P.st !== 'reach') { const rp = d.rifleSpot(); if (rp) consider(P, 'collect', rp, 2.6, 0.8); }
      if (P.armAt && !P.hold.collected) consider(P, 'arm', P.armAt, 2.6, 0.8);
    }
    return best;
  }
  label(t, touch) {
    if (!t) return null;
    const who = t.P.kind === 'sus' ? '용의자' : t.P.kind === 'hos' ? '인질' : '민간인';
    if (touch === 'btn') return { cuff: '수갑', free: '풀기', report: '보고', collect: '회수', arm: '회수' }[t.kind];
    const k = touch ? '버튼' : 'F';
    return { cuff: `${who} 수갑 채우기 · ${k} 길게 (남은 수갑 ${this.cuffs})`, free: `인질 풀어 주기 · ${k} 길게`, report: `${who} ${t.P.d.alive ? '' : '쓰러짐 '}보고 · ${k}`, collect: `무기 회수 · ${k} 길게`, arm: `숨긴 무기 회수 · ${k} 길게` }[t.kind];
  }
  // 누르기 시작 / 누르는 중 / 뗌. 반환: 진행률(0~1) 또는 null
  press(t) {
    if (!t) return null;
    if (t.kind === 'report') { this.report(t.P); return null; }
    if (t.kind === 'cuff' && this.cuffs <= 0) { this.o.hud.toast('수갑이 없습니다', 1); return null; }
    this.act = { ...t, k: 0, need: t.kind === 'collect' || t.kind === 'arm' ? COLLECT_T : t.kind === 'free' ? FREE_T : CUFF_T };
    if (t.kind === 'cuff') this.o.audio.cuff?.(0); else if (t.kind === 'free') this.o.audio.click?.(0, 1500);
    return 0;
  }
  // 누르는 동안: 조준이 조금 흔들려도 끊기지 않게 대상 상태 · 거리만 확인
  hold(dt) {
    const A = this.act; if (!A) return null;
    const d = A.P.d, eye = this.o.camera.position;
    const item = A.kind === 'collect' || A.kind === 'arm', pt = A.kind === 'collect' ? d.rifleSpot() : A.kind === 'arm' ? A.P.armAt : d.alive ? d.chest(V()) : null;
    const ok = pt && pt.distanceTo(eye) < (item ? 2.6 : 2.7) && (A.kind === 'collect' ? !!d.rifleBody : A.kind === 'arm' ? !A.P.hold.collected : A.kind === 'cuff' ? A.P.st === 'comply' || A.P.st === 'incap' : A.P.st === 'bound');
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
      let found = '';
      if (P.hold && !P.hold.collected && !P.hold.dropped) { P.hold.collected = P.hold.found = true; found = ` · 몸수색: ${HOLD_N[P.hold.kind]}`; audio.one?.(['act/cloth1'], 0.6, { delay: 0.25 }); }
      hud.toast(`${P.kind === 'sus' ? (P.incap ? '중상 용의자 체포' : '용의자 체포') : '민간인 안전 확보'}${found} · 남은 수갑 ${this.cuffs}`, 1.5);
      if (P.kind === 'sus') this.shakeNear(d.root.position, 10, M.friend, P); this.say('c2', { delay: 0.1 });
    } else if (A.kind === 'free') {
      P.st = 'free2'; P.secured = true; audio.click?.(0, 2200); hud.toast('인질 확보', 1.3);
    } else if (A.kind === 'arm') {
      P.hold.collected = true; if (P.arm) P.arm.visible = false;
      audio.pickup?.(); hud.toast('숨긴 무기 회수', 0.9); this.say('w1', { delay: 0.15 });
    } else if (A.kind === 'collect') {
      if (d.rifleBody) { d.physics.world.removeRigidBody(d.rifleBody); d.rifleBody = null; }
      d.rifle.visible = false; P.weapon = { collected: true };
      audio.pickup?.(); hud.toast('무기 회수', 0.9); this.say('w1', { delay: 0.15 });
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
    this.tac?.tick(dt); this.yellCd -= dt; if (!this.done) this.time += dt;
    for (const P of this.list) {
      const d = P.d;
      if (P.wait && d.alive) { d.brain.state = 'patrol'; P.hot = false; continue; }
      if (!d.alive && !P.deadAt && d.root.visible && d.deathT > 0) {
        if (P.hold?.out) this.dropArm(P);
        this.shakeNear(d.root.position, 10, M.friend * 1.2, P);
        P.st = 'dead'; P.deadAt = d.ragdoll ? d.ragdoll.center().clone() : d.chest(V());
        if (P.kind === 'sus' && !P.weapon && d.rifleBody) P.weapon = { collected: false };
      }
      if (P.deadAt && d.ragdoll && d.deathT < 4) P.deadAt.copy(d.ragdoll.center());
      if (P.kind === 'sus' && d.disarmed && d.rifleBody && !P.weapon) P.weapon = { collected: false };
      if (P.kind !== 'sus' || !d.alive) continue;
      if (P.conceal) this.hidden(P, dt);
      P.hot = P.st === 'free' && d.brain?.state === 'combat';   // 이미 싸우는 중이었나 (쏜 총소리로 방금 놀란 것은 빼려고 한 프레임 늦게)
      if (P.st === 'free') {
        if (d.disarmed && !P.dis) { P.dis = true; this.shake(P, M.disarm); } else if (!d.disarmed) P.dis = false;
        P.unseenT = d.brain?.seen ? 0 : P.unseenT + dt;
        if (P.unseenT > 6) P.morale = Math.min(P.m0, P.morale + M.rest * dt);
      }
    }
    this.checkT -= dt;
    if (this.checkT <= 0 && !this.done && !this.scripted) { this.checkT = 0.5; this.tick(); }
  }
  tick() {
    // 사기가 바닥나면 외치지 않아도 스스로 항복 (대원이 보일 때)
    const eye = this.o.camera.position;
    for (const P of this.list) if (P.st === 'free' && P.kind === 'sus' && P.d.alive && P.morale < M.self && P.d.root.position.distanceTo(eye) < 14 && this.sees(P.d)) this.comply(P);
    if (!this.cleared()) { this.clearLeft = null; return; }
    // 모두 확보: 남은 보고 · 무기 회수를 마칠 시간을 준 뒤 끝 (다 마치면 바로)
    const L = this.left();
    if (this.clearLeft === null) { this.clearLeft = CLEAR_T; if (L.rep + L.wep) this.o.hud.toast(`건물 확보 · 남은 보고 ${L.rep} · 무기 ${L.wep}`, 3); }
    else this.clearLeft -= 0.5;
    if (L.rep + L.wep === 0 || this.clearLeft <= 0) this.finishRaid();
  }
  // 떨어진 무기 수: 소총 + 드러난 숨긴 무기
  weapons() {
    let all = 0, got = 0, seen = 0;
    for (const P of this.list) if (P.kind === 'sus') { all++; if (P.weapon) seen++; if (P.weapon?.collected) got++; if (P.hold && (P.hold.found || P.hold.dropped)) { all++; seen++; if (P.hold.collected) got++; } }
    return { all, got, seen };
  }
  left() { const w = this.weapons(); return { rep: this.list.filter(P => !P.reported).length, wep: w.all - w.got }; }
  cleared() {
    // 모두 처리(체포 · 확보 · 사망)되면 끝 — 보고는 점수만 (전엔 보고까지 해야 끝나서, 화면 목표는 다 찼는데 안 끝났음)
    return this.list.length > 0 && this.list.every(P => P.st === 'dead' || P.cuffed || P.secured);
  }
  // 작전 지도에 보여 줄 정찰 정보 (자리는 빼고 수 · 성향 · 인질 층)
  intel() {
    const S = this.list.filter(P => P.kind === 'sus'), tr = { coward: 0, normal: 0, fanatic: 0 };
    for (const P of S) tr[P.trait]++;
    return { n: this.o.level.raid.cfg.people, sus: S.length, civ: this.list.filter(P => P.kind === 'civ').length, hos: this.list.filter(P => P.kind === 'hos').length, hosF: this.hostRoom?.f ?? 0, traits: tr, cuffs: this.cuffs,
      dark: this.o.level.raid.rooms.filter(r => r.dark).length, locks: this.entryLocks() };
  }
  // 진입구마다 바깥문이 잠겼는지 (진입구 문 자리에서 가장 가까운 바깥문)
  entryLocks() {
    const R = this.o.level.raid, out = {};
    for (const E of R.entries) {
      if (E.open) { out[E.id] = false; continue; }   // 바깥 계단: 문이 없음
      let best = null, bd = 1e9;
      const [ex, ez, ey] = E.door || [E.dx, E.dz, 0];
      for (const d of R.doors.list) if (d.ext && Math.abs(d.y - ey) < 1.5) { const k = Math.hypot(d.hx + d.ux * d.w / 2 - ex, d.hz + d.uz * d.w / 2 - ez); if (k < bd) { bd = k; best = d; } }
      out[E.id] = !!(best && best.locked && !best.broken);
    }
    return out;
  }
  // 결과 화면용 수
  tally() {
    const S = this.list.filter(P => P.kind === 'sus'), C = this.list.filter(P => P.kind !== 'sus');
    return { susN: S.length, arrested: S.filter(P => P.cuffed && !P.incap).length, incap: S.filter(P => P.cuffed && P.incap && P.d.alive).length, killed: S.filter(P => P.st === 'dead').length, killedBad: S.filter(P => P.st === 'dead' && P.killBad).length, civN: C.length, safe: C.filter(P => P.secured && P.d.alive).length,
      hosDead: this.list.some(P => P.kind === 'hos' && !P.d.alive), bad: this.events.length };
  }
  counts() {
    const S = this.list.filter(P => P.kind === 'sus'), C = this.list.filter(P => P.kind !== 'sus');
    const open = this.list.filter(P => P.st !== 'dead' && !P.cuffed && !P.secured);
    return { left: open.length, leftS: open.filter(P => P.kind === 'sus').length, met: this.list.length - open.length, sus: S.length, susDone: S.filter(P => P.st === 'dead' || P.cuffed).length, civ: C.length, civDone: C.filter(P => P.secured || P.st === 'dead').length, cuffs: this.cuffs, rep: this.list.filter(P => P.reported).length, all: this.list.length, clear: this.clearLeft, wep: this.weapons() };
  }
  score() {
    const T = this.tally(), w = this.weapons();
    const c = { sus: T.susN, arrested: this.list.filter(P => P.kind === 'sus' && P.cuffed && !P.incap && P.d.alive).length, incap: T.incap, killed: T.killed, killedBad: T.killedBad, civ: T.civN, safe: T.safe, rep: this.list.filter(P => P.reported).length, all: this.list.length, wep: w.got, wepAll: w.all, events: this.events };
    return { ...scoreOf(c), events: this.events.map(({ t, label, pts }) => ({ t, label, pts })) };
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
