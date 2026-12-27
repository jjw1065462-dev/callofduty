// 강습 작전의 보스 진행: 언제 나오는지 · 땅울림 예고 · 무전 · 소환 · 지나간 자리 부수기 · 보상 · 멀티 · 이어하기
//   난이도 8 이상에서 한 판에 한 마리. 싸움 규칙은 enemies/boss.js, 배경이 부서지는 것은 world/wreck.js
import * as THREE from 'three';
import { bossState, bossApply, PARTS, PART_IDS } from '../enemies/boss.js';
import { LITE } from '../settings.js';
import { BossHole, soilOf } from './bossHole.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), r2 = (v) => Math.round(v * 100) / 100, HQ = 'TF-09 HQ';
const QUAKE = 11;          // 땅이 울리기 시작해서 올라오기까지 (초)
export const BOSS_SMP = 8; // 쓰러뜨리면 남기는 샘플
export const bossRare = (n) => Math.max(3, Math.min(5, (n | 0) - 5));   // 희귀 샘플: 난이도 8 → 3 · 9 → 4 · 10 → 5

export class BossRun {
  constructor(strike) { this.s = strike; this.reset(); }
  get Z() { return this.s.c.zombies; }
  get W() { return this.s.c.level.wreck; }
  soil() { return soilOf(this.s.c.level.terrain?.bio?.id); }
  reset() { this.hole?.drop(); this.hole = null; this.left = 0; this.quake = null; this.drop = null; this.item = null; this.netT = 0; this.last = ''; this.fullT = 0; this.keepL = null; this.outT = 0; }
  // 작전 시작: 좀비 무리 관리와 이어 줌
  start(D) {
    this.reset(); const S = this.s, Z = this.Z; if (!Z || !D.boss) return;
    this.left = 1; Z.loadBoss();
    Z.cap = S.zAlive; Z.inPlay = (x, z) => S.cfg.inPlay(x, z);
    Z.onBoss = (z, ev, k) => this.event(z, ev, k);
    Z.smash = (x, z, r, f) => this.smash(x, z, r, f);
    Z.onTrample = (p, r, dmg) => this.trample(p, r, dmg);
  }
  stop() { const Z = this.Z; if (Z) Z.onBoss = Z.smash = Z.onTrample = Z.inPlay = null; this.reset(); }
  say(k, t, d = 4) { const G = this.s.gigaSaid ||= {}; if (G['b_' + k]) return; G['b_' + k] = 1; this.s.c.comms.triggerRadioComms(HQ, t, d); }

  // ───── 나오는 때 (방장 · 혼자) ─────
  //   끝낸 목표 수가 차거나 탈출 단계가 되면 · 기가 워커와 겹치지 않게 잠깐 기다림
  update(dt) {
    const S = this.s, D = S.D;
    if (this.left > 0 && !this.quake && !S.guest && !S.calm.on && S.anyAlive() && this.Z.ready('citadel')) {
      const done = S.sites.filter(s => s.done).length;
      if (S.t > 150 && (done >= D.boss || S.phase === 'exfil')) { this.outT += dt; if (this.outT > 6 && (!S.giga?.alive || this.outT > 50)) { const q = this.spot(); if (q) { this.begin(q.x, q.z); S.hx({ k: 'bq', p: [r2(q.x), r2(q.z)] }); } else this.outT = 3; } }
    }
    if (this.quake) this.shake(dt); this.hole?.update(dt);
    if (S.cs?.host) this.netTick(dt);
  }
  // 올라올 자리: 목표 · 탈출 지점에서 떨어지고 둘레가 트인 곳
  spot() {
    const S = this.s, ok = (p, m) => p && this.keep().every(([x, z, r]) => Math.hypot(x - p.x, z - p.z) > r + m) && [0, 1, 2, 3].every(i => S.cfg.inPlay(p.x + [16, -16, 0, 0][i], p.z + [0, 0, 16, -16][i]));
    for (let k = 0; k < 10; k++) { const p = S.pickSpot(k < 7 ? 42 : 30, k < 7 ? 80 : 115); if (ok(p, k < 5 ? 8 : 0)) return p; }
    return null;
  }
  begin(x, z) { this.Z.soil = this.soil(); this.hole?.drop(); this.hole = new BossHole(this.s.c.scene, this.s.c.level.ground, x, z, this.soil()[0]); this.quake = { x, z, y: this.s.gy(x, z), t: 0, th: 0, e: 0 }; this.say('quake', '땅속에서 엄청나게 큰 반응이 올라온다. 기가 워커보다 크다! 미사일이든 대전차포든 센 걸 준비해.', 5); this.s.c.hud.toast('땅이 울린다', 2.4); }
  shake(dt) {
    const Q = this.quake, { effects, audio, camera } = this.s.c, k = Math.min(1, (Q.t += dt) / QUAKE), d = Math.hypot(camera.position.x - Q.x, camera.position.z - Q.z), near = Math.max(0.35, 1 - d / 140);
    effects.shake = Math.max(effects.shake || 0, (0.06 + 0.42 * k * k) * near * (0.55 + 0.45 * Math.sin(Q.t * 5) ** 2));
    if ((Q.th -= dt) <= 0) { Q.th = 1.7 - 1.25 * k; audio.thump?.(d * (0.55 - 0.3 * k)); if (audio.ok) audio.noiseHit({ f0: 160, f1: 45, peak: (0.25 + 0.5 * k) * near, dec: 1.5 }); }
    const C = this.soil(), h = this.hole; if (h) h.to = Q.t > 3 ? 0.08 + 0.4 * ((Q.t - 3) / (QUAKE - 3)) ** 1.5 : 0;
    if (Q.t > 3) for (Q.e = Math.max(-0.4, Q.e - dt); Q.e <= 0;) {   // 올라올 자리에서 흙이 들썩임
      Q.e += LITE ? 0.13 : 0.065; const a = Math.random() * 6.28, r = rnd(0, 7) * (0.4 + k * 0.6), p = V(Q.x + Math.cos(a) * r, 0, Q.z + Math.sin(a) * r); p.y = this.s.gy(p.x, p.z) + 0.2;
      effects.emit(p, { vel: [Math.cos(a) * 1.6, 1 + 3 * k, Math.sin(a) * 1.6], life: 2.6, size: [1.6 + k, 5 + 5 * k], tex: 'dust', color: C[1], opacity: 0.95, drag: 1.1, gravity: 0.6 });
      for (let i = 0; i < 2; i++) effects.emit(p, { vel: [rnd(-2, 2), 3 + 6 * k, rnd(-2, 2)], life: 0.9, size: [0.3, 0.24], tex: 'dust', color: C[0], gravity: 13 });
    }
    if (Q.t < QUAKE) return;
    this.quake = null; h?.burst(); audio.explosion?.(d * 0.8, false);
    for (let i = 0, n = LITE ? 16 : 34; i < n; i++) {   // 뚫고 나오는 순간: 큰 먼지 고리 + 솟구치는 흙기둥
      const a = i / n * 6.28 + rnd(-0.1, 0.1), up = i % 3 === 0, p = V(Q.x + Math.cos(a) * rnd(1, 5), Q.y + 0.6, Q.z + Math.sin(a) * rnd(1, 5)), v = up ? rnd(1, 4) : rnd(7, 13);
      effects.emit(p, { vel: [Math.cos(a) * v, up ? rnd(6, 12) : rnd(0.6, 2.4), Math.sin(a) * v], life: rnd(2.4, 4.2), size: [2.6, rnd(8, 13)], tex: 'dust', color: C[1], opacity: 1, drag: up ? 1.1 : 1.5, gravity: up ? 1.2 : 0 });
      for (let j = 0; j < 2; j++) effects.emit(p, { vel: [Math.cos(a) * rnd(2, 9), rnd(8, 16), Math.sin(a) * rnd(2, 9)], life: 1.6, size: [0.5, 0.4], tex: 'dust', color: C[0], gravity: 14 });
    }
    if (this.s.guest) return;
    this.smash(Q.x, Q.z, 8, { x: 0, z: 1 }); const S = this.s, p = V(Q.x, Q.y, Q.z), z = this.Z.spawn('citadel', p, S.yawTo(p), { rise: true, hpK: 1 + 0.25 * ((S.nP || 1) - 1) }); if (z) this.left = 0;
  }

  // ───── 보스에게 일어난 일 → 무전 · 안내 ─────
  event(z, ev, k) {
    const S = this.s, { hud, audio } = S.c;
    if (ev === 'risen') { this.say('risen', '시타델 워커다! 온몸이 뼈 장갑이라 총알이 안 통한다. 미사일이나 대전차포로 장갑부터 깨!', 5.5); audio.actHit?.(); }
    else if (ev === 'bounce') { const t = performance.now(); if (t - (this.bT || 0) > 9000) { this.bT = t; hud.toast('장갑에 막힘 · 중장갑 관통 무기로 깨거나, 깨진 곳을 노리기', 2.2); } }
    else if (ev === 'plate') { const w = k === 'chest' || k === 'back'; hud.toast(`${PARTS[k].name} 파괴${w ? ' · 약점 드러남' : ''}`, 1.8); if (w) this.say('weak', '약점이 드러났다! 붉게 빛나는 데를 전부 쏟아부어!', 4); else this.say('plate', '장갑이 깨졌다! 드러난 자리는 아무 총이나 통한다. 거길 쏴!', 4); }
    else if (ev === 'charge') this.say('charge', '돌진한다! 건물 뒤도 안전하지 않다. 옆으로 피해!', 3.5);
    else if (ev === 'summon') { this.say('summon', '놈이 울부짖는다. 작은 것들이 몰려온다!', 3.5); if (!S.guest) this.summon(z); }
    else if (ev === 'dead') { this.say('dead', '시타델이 쓰러졌다! 남긴 희귀 샘플을 챙겨. 정말 잘했다.', 5); audio.objDone?.(); S.c.onBossDown?.(); if (!S.guest) { const p = z.root.position, f = z.fwd(V()), q = S.okSpot(p.x + f.x * 9, p.y, p.z + f.z * 9) || S.zSpot(p, 13) || p.clone(); this.dropAt(q.x, q.y, q.z); S.hx({ k: 'bdd', p: [r2(q.x), r2(q.y), r2(q.z)] }); this.sync(z); } }
  }
  summon(z) {
    const S = this.s, n = Math.round(rnd(8, 12)) + (S.nP > 2 ? 3 : 0), p = z.root.position;
    for (let i = 0; i < n && this.Z.alive() < S.zAlive + 16; i++) { const a = i / n * 6.28 + rnd(-0.2, 0.2), r = rnd(9, 15), q = S.okSpot(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r); if (!q) continue; const k = i % 4 === 3 && S.has('hunter') && this.Z.ready('hunter') ? 'hunter' : S.zMix('walker'), w = this.Z.spawn(k, q, S.yawTo(q)); if (!w) continue; this.Z.dust(q, 1.4, 5); }
  }
  // 희귀 샘플: 모든 기기에 같은 번호로 하나
  dropAt(x, y, z) {
    if (this.drop) return; const S = this.s, m = S.newCanister(), R = bossRare(S.D?.n); this.drop = [r2(x), r2(y), r2(z)]; m.position.set(x, y, z); m.scale.setScalar(1.25); S.root.add(m);
    const L = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 9, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); L.position.y = 4.5 / 1.25; L.scale.setScalar(1 / 1.25); m.add(L);
    const og = new THREE.MeshBasicMaterial({ color: 0xff9a30, toneMapped: false }); m.traverse(o => { if (o.isMesh && o !== L && o.material.color?.getHex() === 0x7dff3a) o.material = og; });   // 초록 띠 → 주황: 일반 샘플과 구별
    const it = { type: 'pve', id: 'pv_smpB', pos: V(x, y + 0.6, z), label: `희귀 샘플 줍기 (+${R})`, enabled: true, pve: { kind: 'sample', n: BOSS_SMP, r: R, mesh: m, got: false } }; this.item = it; S.c.level.interactables.push(it); S.items.push(it);
  }

  // ───── 부수기 ─────
  // 못 부수는 자리: 목표 · 거점 · 관심 지점 · 탈출 지점 둘레 (모든 기기가 같은 값 → 시작할 때 한 번 정함)
  keep() {
    if (this.keepL) return this.keepL; const S = this.s, L = [], add = (p, r) => p && L.push(Array.isArray(p) ? [p[0], p[2], r] : [p.x, p.z, r]);
    for (const s of S.sites.concat(S.outposts || [])) { add(s.at, 12); for (const T of s.targets || []) add(T.p, 6); for (const c of s.cells || []) add(c.home || c.item, 4); for (const v of s.valves || []) add(v.p, 4); add(s.term, 5); }
    for (const P of S.pois || []) add(P.at, 4); add(S.exfil, 13); return this.keepL = L;
  }
  smash(x, z, r, f, net = false) {
    const W = this.W, S = this.s; if (!W) return 0; if (!net) { x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10; }
    const n = W.smash(x, z, r, f?.x || 0, f?.z ?? 1); if (!n) return 0;
    for (const T of S.turrets || []) { const p = T.pos || T.p || T.g?.position; if (p && T.life > 0 && Math.hypot(p.x - x, p.z - z) < r + 1) T.life = 0; }   // 무너진 자리의 센트리
    if (!net) S.hx({ k: 'bsm', a: [x, z, r, r2(f?.x || 0), r2(f?.z ?? 1)] });
    return n;
  }
  // 발밑: 작은 좀비는 깔려 죽고 (누구의 킬도 아님) · 차량과 거치포는 크게 부서짐
  trample(p, r, dmg) {
    const S = this.s; S.c.pveh?.blast(p, r, dmg, 3);
    for (const z of this.Z.list) { if (!z.alive || z.D.boss || z.D.r > 1.2) continue; const q = z.root.position, d = Math.hypot(q.x - p.x, q.z - p.z); if (d > r * 0.8 || Math.abs(q.y - p.y) > 5) continue; z.killBy = -1; z.hit(1e5, { zone: 'body', blast: p.clone(), k: 1, gun: 3, dir: V(q.x - p.x, 0, q.z - p.z) }); z.killBy = 0; }
  }

  // ───── 멀티 ─────
  // 방장: 장갑 상태가 바뀌면 (0.3초마다) · 바뀌지 않아도 4초마다
  netTick(dt) {
    const z = this.Z.boss; if (!z?.alive || (this.netT -= dt) > 0) return; this.netT = 0.3; this.fullT -= 0.3;
    const s = bossState(z), j = s.join(); if (j === this.last && this.fullT > 0) return; this.last = j; this.fullT = 4; this.s.hx({ k: 'bst', id: z.nid, s });
  }
  sync(z) { this.s.hx({ k: 'bst', id: z.nid, s: bossState(z) }); }
  net(m) {
    if (m.k === 'bq') { if (!this.quake && !this.Z.boss?.alive) { this.left = 0; this.begin(m.p[0], m.p[1]); } }
    else if (m.k === 'bsm') this.smash(m.a[0], m.a[1], m.a[2], { x: m.a[3], z: m.a[4] }, true);
    else if (m.k === 'bdd') this.dropAt(m.p[0], m.p[1], m.p[2]);
    else if (m.k === 'bst') { const z = this.Z.boss; if (z && z.puppet && z.nid === m.id && z.alive) bossApply(z, m.s, false); }
  }
  // 늦게 들어온 사람 · 이어하기: 부서진 자리와 남은 샘플
  state() { return { wr: this.W?.log.slice() || [], bd: this.drop, bl: this.left }; }
  apply(m) { if (m.wr?.length && this.W) { const has = new Set(this.W.log.map(a => a.join())); this.W.replay(m.wr.filter(a => !has.has(a.join()))); } if (m.bd) this.dropAt(...m.bd); if (m.bl != null) this.left = m.bl; }
}
export { bossState, bossApply, PARTS, PART_IDS };
