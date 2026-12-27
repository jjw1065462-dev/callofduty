// 시타델 워커 (보스): 부위마다 뼈 장갑 · 공격 다섯 가지 · 충격파 · 소환
//   장갑이 남은 부위는 중장갑 관통(3) 무기만 제대로 통함 → 깨지면 그 부위는 모든 무기가 통하고, 가슴 핵 · 등 종양이 약점
//   zombies.js 가 종류가 보스(D.boss)면 여기 함수들을 부름. 멀티: 계산은 방장, 충격파에 다치는지는 각자 자기 기기에서 (점프 · 다이빙을 정확히 알 수 있게)
import * as THREE from 'three';
import { PlateDebris } from './bossArmor.js';
import { reaction, blastPower } from './stagger.js';
import { LITE } from '../settings.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _a = V(), _b = V(), _f = V(), UPV = V(0, 1, 0);

// 장갑 부위 (순서 = 멀티 번호): 이름 · 체력 · 그 장갑이 덮는 뼈
export const PARTS = {
  helm: { name: '투구', hp: 1900, bones: ['head', 'neck'] }, chest: { name: '가슴 장갑', hp: 3000, bones: ['chest'] }, waist: { name: '허리 장갑', hp: 1600, bones: ['hips', 'spine'] }, back: { name: '등딱지', hp: 2600, bones: [] },
  shL: { name: '왼쪽 어깨', hp: 1500, bones: ['uarmL'] }, shR: { name: '오른쪽 어깨', hp: 1500, bones: ['uarmR'] }, arL: { name: '왼팔', hp: 1300, bones: ['farmL', 'handL'] }, arR: { name: '오른팔', hp: 1300, bones: ['farmR', 'handR'] },
  thL: { name: '왼쪽 허벅지', hp: 1500, bones: ['thighL'] }, thR: { name: '오른쪽 허벅지', hp: 1500, bones: ['thighR'] }, snL: { name: '왼쪽 정강이', hp: 1300, bones: ['calfL', 'footL'] }, snR: { name: '오른쪽 정강이', hp: 1300, bones: ['calfR', 'footR'] },
};
export const PART_IDS = Object.keys(PARTS), NP = PART_IDS.length;
const BONE_PART = {}; for (const k of PART_IDS) for (const b of PARTS[k].bones) BONE_PART[b] = k;
const LEG = new Set(['thL', 'thR', 'snL', 'snR']);
// 관통(0~3)마다: 장갑에 들어가는 비율 (총 · 폭발), 장갑 너머 몸에 스미는 비율
const GUN_PL = [0, 0.02, 0.12, 1], BOOM_PL = [0.03, 0.06, 0.32, 1.6], THRU = [0, 0, 0.02, 0.18], WEAK = { chest: 1.8, back: 1.8, helm: 1.35 };
export const ATK = { slam: { hit: 1.2, len: 2.6 }, stomp: { hit: 0.9, len: 2.0 }, sweep: { hit: 0.8, len: 2.2 }, roar: { hit: 1.2, len: 3.2 }, rise: { hit: 3.3, len: 5.0 } };
export const BRACE = 1.4;   // 돌진 전 몸을 낮추는 시간 (피할 틈)
const RUN = 17, STUN = { '': 2.0, kneel: 4.4 };

// 맞는 모양에 더할 장갑 껍데기: 구울 때 적어 둔 타원들 → 뼈에 붙는 낮은 다각형 공
export function plateProxies(armor, bf) {
  const out = [], base = new THREE.SphereGeometry(1, 8, 6), P = base.attributes.position;
  for (const pl of armor?.plates || []) for (const [c, r, R] of pl.hull || []) {
    const g = base.clone(), A = g.attributes.position, f = bf[pl.bone].from;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) * r[0], y = P.getY(i) * r[1], z = P.getZ(i) * r[2]; A.setXYZ(i, c[0] + R[0] * x + R[3] * y + R[6] * z - f.x, c[1] + R[1] * x + R[4] * y + R[7] * z - f.y, c[2] + R[2] * x + R[5] * y + R[8] * z - f.z); }
    if (R[0] * (R[4] * R[8] - R[7] * R[5]) - R[3] * (R[1] * R[8] - R[7] * R[2]) + R[6] * (R[1] * R[5] - R[4] * R[2]) < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
    g.computeBoundingSphere(); out.push({ bone: pl.bone, zone: 'plate', part: pl.id, geo: g, local: V(), q: new THREE.Quaternion() });
  }
  return out;
}

export function bossSpawn(z, opt = {}) {
  const hm = z.M?.hpMul || 1; z.maxHp = z.hp; z.pl = {}; z.plN = 0; z.staggerCd = 0; z.sumCd = 0; z.chargeCd = rnd(5, 8); z.combo = 0; z.smT = 0; z.noteT = 0; z.landT = 0;
  for (const k of PART_IDS) { const PM = z.rig.plates?.[k], hp = PARTS[k].hp * hm; z.pl[k] = { hp, max: hp, on: true }; if (PM) { PM.on = true; PM.mesh.visible = true; PM.crack(0); } }
  if (opt.hpK > 1) { z.hp *= opt.hpK; z.maxHp = z.hp; for (const k of PART_IDS) { z.pl[k].hp *= opt.hpK; z.pl[k].max *= opt.hpK; } }   // 여럿이면 더 단단함
  z.M.boss = z; z.rig.phase = 0;
  if (opt.rise) { z.mode = 'attack'; z.alt = 'rise'; z.modeT = 0; z.hitDone = false; z.rig.play('attack', 'rise'); }
}

// ───── 피해 ─────
// 어느 부위에 맞았나: 장갑 껍데기 · 뼈 → 부위. 가슴 뼈는 맞은 쪽(앞 · 뒤)으로 가슴/등을 나눔
export function partOf(z, info) {
  if (info.bpart) return info.bpart;
  const u = info.proxy?.userData; if (u?.part) return u.part;
  if (u?.bone === 'chest') { if (info.point) { _a.set(info.point.x, info.point.y, info.point.z); z.rig.bone.chest.worldToLocal(_a); return _a.z > -0.08 * z.s ? 'chest' : 'back'; } return (z.lastDir?.z ?? -1) > 0 ? 'back' : 'chest'; }
  return BONE_PART[u?.bone] || null;
}
const partPos = (z, k, out) => { const PM = z.rig.plates?.[k]; if (PM) return out.copy(PM.P.geo.boundingSphere.center).applyMatrix4(PM.mesh.matrixWorld); return z.chest(out); };
function nearParts(z, p, r) {   // 폭발 · 불길 자리에서 가까운 부위들 [[이름, 거리]]
  const L = PART_IDS.map(k => [k, Math.max(0, partPos(z, k, _a).distanceTo(p) - (z.rig.plates?.[k]?.P.geo.boundingSphere.radius || 1) * 0.6)]).sort((a, b) => a[1] - b[1]);
  return L.filter((q, i) => !i || q[1] < L[0][1] + r);
}
export function bossHit(z, dmg, info) {
  const M = z.M, blast = info.blast && info.blast.x != null ? info.blast : null, pen = clamp(info.gun ?? (info.blast ? 2 : info.melee ? 1 : 0), 0, 3);
  let body = 0, zone = 'body', sparks = false;
  const strike = (k, d, boom) => {   // 부위 하나에 d 만큼
    const P = z.pl[k]; if (!P) { body += d; return; }
    if (P.on) { const q = d * (boom ? BOOM_PL : GUN_PL)[pen]; if (q > 0) hurtPlate(z, k, q, blast || info.point); body += d * THRU[pen]; sparks = sparks || q < d * 0.5; }
    else body += d * (boom ? (WEAK[k] ? 1.25 : 1) : 1);
  };
  if (info.dir) { const d = (z.lastDir ||= V()); d.copy(info.dir).setY(0); if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize().applyAxisAngle(UPV, -z.yaw); d.x *= Math.sign(z.root.scale.x); }
  if (blast) {
    const L = nearParts(z, _b.set(blast.x, blast.y, blast.z), 3.2);
    if (info.one) { strike(L[0][0], dmg, true); zone = 'plate'; }
    else if (dmg > 3500) { for (const k of PART_IDS) if (z.pl[k].on) hurtPlate(z, k, dmg * 0.45, blast); body = dmg * 0.9; }   // 전술핵: 온몸의 장갑이 한꺼번에 벗겨지고 몸도 크게 상함 (한 방에 죽지는 않음)
    else { strike(L[0][0], dmg, true); for (const [k] of L.slice(1, 4)) if (z.pl[k].on) hurtPlate(z, k, dmg * 0.5 * BOOM_PL[pen], blast); }
  } else if (info.burn && !info.at && !info.bpart) body = dmg * (0.12 + 0.88 * z.plN / NP);   // 몸에 붙은 불: 드러난 살이 많을수록
  else {
    const k = partOf(z, info) || (info.at ? nearParts(z, info.at, 0)[0][0] : 'chest'), P = z.pl[k], z0 = info.zone || info.proxy?.userData.zone || 'body';
    zone = P.on ? 'plate' : z0 === 'plate' ? 'body' : z0;
    if (info.melee) dmg = Math.min(dmg, 1800);
    strike(k, dmg * (P.on || info.burn ? 1 : zone === 'weak' ? WEAK[k] || 1.8 : zone === 'head' ? WEAK.helm / 1.35 : 1), false);
    if (P.on && pen < 3 && !info.burn) M.onBoss?.(z, 'bounce', k);
  }
  z.hp -= body;
  z.lastHit = { zone, dmg: body, blast: !!info.blast, burn: !!info.burn, melee: !!info.melee, from: info.blast || null, point: info.point || null };
  bossHitFx(z, info, zone);
  if (z.hp <= 0) { z.die(); return true; }
  return false;
}
// 맞은 모습 (방장 · 참가자 공용): 장갑이면 불꽃, 살이면 피
export function bossHitFx(z, info, zone) {
  const pt = info.point ? V(info.point.x, info.point.y, info.point.z) : null, pw = info.blast ? blastPower(info.k || 0, true) : info.burn ? 0 : (info.stagger ?? 1), lv = reaction(z.kind, pw, zone);
  if (lv && z.lastDir) z.rig.hit(_a.copy(z.lastDir), 0.8);
  if (!pt || info.burn) return;
  if (zone === 'plate') z.M.c.effects?.impact(pt, info.dir ? info.dir.clone().negate() : V(0, 1, 0)); else { info.surf = pt; z.M.bleed(z, pt, info.dir, zone, z.hp <= 0); }
}
function hurtPlate(z, k, d, from) {
  const P = z.pl[k]; if (!P.on) return;
  P.hp -= d; const f = 1 - Math.max(0, P.hp) / P.max, PM = z.rig.plates?.[k]; if (PM) { PM.crack(f * 0.95); if (d > 60) PM.hit(); }
  if (P.hp <= 0) breakPlate(z, k, from);
}
// 장갑이 깨짐: 조각이 튀고 · 그 부위가 드러나고 · 보스가 휘청 (다리 · 투구는 무릎을 꿇음)
export function breakPlate(z, k, from = null, quiet = false) {
  const P = z.pl[k], M = z.M, PM = z.rig.plates?.[k]; if (!P?.on) return;
  P.on = false; P.hp = 0; z.plN++;
  for (const h of z.hitMeshes) if (h.userData.part === k && h.userData.zone === 'plate') h.layers.set(31);
  if (quiet) { PM?.hide(); return; }
  z.root.updateMatrixWorld(true);
  const p = partPos(z, k, V());
  if (PM) { debris(M).burst(PM, from ? V(from.x, from.y, from.z) : null, LITE ? 5 : 9); PM.hide(); }
  M.gore(p, z.lastDir ? _a.copy(z.lastDir).applyAxisAngle(UPV, z.yaw).negate() : V(0, 0.3, 0), 5, 0.8);
  M.dust(p, 2.2, 8); M.shakeAt(p, 0.6); const dc = p.distanceTo(M.c.camera.position); M.c.audio.thump?.(dc * 0.4); if (M.c.audio.ok) M.c.audio.noiseHit({ f0: 1900, f1: 240, type: 'bandpass', q: 0.8, peak: 0.5 * clamp(1 - dc / 130, 0.05, 1), dec: 0.45 });
  M.onBoss?.(z, 'plate', k);
  if (z.puppet || z.mode === 'dead') return;
  const kneel = LEG.has(k) || k === 'helm';
  if (z.staggerCd <= 0 && !(z.mode === 'attack' && (z.alt === 'rise' || z.alt === 'roar')) && !(z.mode === 'stun')) {
    z.staggerCd = kneel ? 11 : 7; z.mode = 'stun'; z.modeT = 0; z.alt = kneel ? 'kneel' : ''; z.rig.state = ''; z.rig.play('stun', z.alt); z.curV *= 0.2; M.groan(z, 2.2, true);
  }
}
const debris = (M) => M.debris ||= new PlateDebris(M.c.scene, (x, zz, y) => M.floorAt(x, zz, y));

// ───── 판단 (방장 · 혼자) ─────
const legs = (z) => { let n = 0; for (const k of LEG) if (!z.pl[k].on) n++; return n; };
function targets(M) { const L = M.cs?.host ? M.cs.players() : null; return L && L.length ? L.map(q => ({ p: q.p, slot: q.me ? -1 : q.slot, dead: q.dead })) : [{ p: M.tgt, slot: -1, dead: !!M.c.player.dead }]; }
function hurtIn(z, c, r, dy, fn, kind) {   // c 둘레 r 안의 모든 대원 (거리에 따라 fn)
  for (const q of targets(z.M)) { if (q.dead) continue; const d = Math.hypot(q.p.x - c.x, q.p.z - c.z); if (d < r && Math.abs(q.p.y - c.y) < dy) z.M.hurtPlayer(fn(d / r), c, kind, q.slot); }
}
function start(z, alt) { z.mode = 'attack'; z.modeT = 0; z.alt = alt; z.hitDone = false; z.rig.play('attack', alt); z.M.groan(z, alt === 'roar' ? 2.6 : 1.5, true); }
const fist = (z, out) => out.copy(z.root.position).addScaledVector(z.fwd(_f), 9.6 * z.sc);
export function bossUpdate(z, dt) {
  const M = z.M, D = z.D, R = z.rig, P = z.root.position, pp = z.tp || M.tgt;
  z.modeT += dt; z.atkCd -= dt; z.chargeCd -= dt; z.staggerCd -= dt; z.sumCd -= dt; z.stun = 0;
  const dx = pp.x - P.x, dz = pp.z - P.z, dist = Math.hypot(dx, dz), dy = pp.y - P.y, toYaw = Math.atan2(dx, dz), face = Math.abs(wrapA(toYaw - z.yaw)), gone = Math.abs(dy) > 60, L = legs(z);
  let want = 0;
  if ((z.groanT -= dt) <= 0) { z.groanT = rnd(6, 11); M.groan(z, 1.4); }
  if (z.mode === 'attack') {
    const T = R.stateT, A = ATK[z.alt] || ATK.slam;
    if (T < A.hit && z.alt !== 'rise') z.turn(toYaw, dt, 0.7);
    if (!z.hitDone && z.alt === 'sweep') { if (T > 0.8 && T < 1.18) { let any = false; for (const q of targets(M)) { const ex = q.p.x - P.x, ez = q.p.z - P.z, d = Math.hypot(ex, ez); if (!q.dead && d < 13 && Math.abs(wrapA(Math.atan2(ex, ez) - z.yaw)) < 1.8 && Math.abs(q.p.y - P.y) < 8) { M.hurtPlayer(D.dmg * 0.9, P, undefined, q.slot); any = true; } } if (any) { z.hitDone = true; M.shakeAt(P, 0.8); } } }
    else if (!z.hitDone && T >= A.hit) { z.hitDone = true; atkHit(z); }
    if (T >= A.len) { z.mode = 'chase'; R.play('walk'); z.atkCd = D.cd * rnd(0.7, 1.3) * (z.hp < z.maxHp * 0.5 ? 0.75 : 1); if (z.alt === 'rise') z.chargeCd = rnd(3, 5); }
  } else if (z.mode === 'charge') {
    const C = z.chg;
    if (z.modeT < BRACE) { z.turn(toYaw, dt, 1.6); C.yaw0 = z.yaw; }
    else {
      R.play('walk'); const t = z.modeT - BRACE;
      z.turn(C.yaw0 + clamp(wrapA(toYaw - C.yaw0), -0.35, 0.35), dt, t < 0.7 ? 0.7 : 0.35);
      want = RUN * (1 - 0.13 * L); const f = z.fwd(_f);
      for (const q of targets(M)) if (!q.dead && !C.hit.has(q.slot) && Math.hypot(q.p.x - P.x - f.x * 2, q.p.z - P.z - f.z * 2) < D.r + 1.3 && Math.abs(q.p.y - P.y) < 7) { C.hit.add(q.slot); M.hurtPlayer(D.chargeDmg, P, 'blast', q.slot); M.shakeAt(P, 1.2); }
      if ((z.smT -= dt) <= 0 && z.curV > 5) { z.smT = 0.1; const w = M.smash?.(P.x + f.x * 3.5, P.z + f.z * 3.5, 5.4, f) || 0; if (w > 70) { z.curV *= 0.62; M.shakeAt(P, 1.3); } else if (w > 7) z.curV *= 0.9; M.onTrample?.(_a.copy(P).addScaledVector(f, 3).setY(P.y + 1.5), 5.5, 900); }
      if (t > C.len || (dx * f.x + dz * f.z) < -13 || (M.inPlay && !M.inPlay(P.x + f.x * 9, P.z + f.z * 9))) { z.mode = 'chase'; z.chargeCd = rnd(9, 14) * (z.hp < z.maxHp * 0.5 ? 0.75 : 1); z.atkCd = Math.max(z.atkCd, 0.8); M.dust(_a.copy(P).addScaledVector(f, 4), 5, 12); }
    }
  } else if (z.mode === 'stun') {
    if (z.modeT > (STUN[z.alt] || 2)) { z.mode = 'chase'; z.alt = ''; R.play('walk'); z.chargeCd = Math.max(z.chargeCd, 3); }
  } else {
    if (z.hp < z.maxHp * 0.5 && z.sumCd <= 0 && !gone && M.alive() < (M.cap || 60)) { z.sumCd = rnd(34, 42); start(z, 'roar'); }
    else if (z.atkCd <= 0 && dist < 7 && !gone) start(z, 'stomp');
    else if (z.atkCd <= 0 && dist < 13.5 && face < 0.55 && !gone) start(z, z.combo++ % 3 === 1 ? 'sweep' : 'slam');
    else if (z.atkCd <= 0 && dist > 15 && dist < 27 && face < 0.4 && !gone && Math.random() < dt * 0.35) start(z, 'slam');   // 조금 떨어진 곳: 충격파로
    else if (z.chargeCd <= 0 && dist > 20 && dist < 125 && !gone && face < 0.9) { z.mode = 'charge'; z.modeT = 0; z.smT = 0; z.chg = { yaw0: z.yaw, hit: new Set(), len: clamp(dist / RUN + 1.1, 2, 7.5) }; R.play('attack', 'brace'); M.groan(z, 2.6, true); M.onBoss?.(z, 'charge'); }
    if (z.mode === 'chase') {
      z.goalYaw = toYaw; z.turn(toYaw, dt, 1); want = !gone && dist > 6.5 ? z.speed * (1 - 0.08 * L) * (face > 1.2 ? 0.35 : 1) : 0; R.play('walk');
      if ((z.smT -= dt) <= 0 && z.curV > 0.6) { z.smT = 0.35; const f = z.fwd(_f); M.smash?.(P.x + f.x * 2.5, P.z + f.z * 2.5, 4.2, f); }   // 걸어갈 때도 걸리는 것은 부숨
    }
  }
  z.finish(dt, want);
}
// 공격이 닿는 순간 (모습 · 소리는 참가자도 같이)
function atkHit(z) {
  const M = z.M, D = z.D, P = z.root.position, host = !z.puppet, cam = M.c.camera.position;
  if (z.alt === 'slam') {
    const c = fist(z, V()); c.y = M.floorAt(c.x, c.z, P.y);
    if (host) { hurtIn(z, c, 6, 6, k => D.dmg * (1.2 - 0.6 * k), 'blast'); M.smash?.(c.x, c.z, 6, z.fwd(_f)); M.onTrample?.(c.clone().setY(c.y + 1), 6, 1100); }
    boom(M, c, 1); M.waves.push(new Wave(M, c, { R: 30, v: 19, dmg: [46, 16] }));
  } else if (z.alt === 'stomp') {
    const c = V().copy(P).addScaledVector(z.fwd(_f), 3.6 * z.sc); if (host) { hurtIn(z, c, 8, 6, k => D.dmg * (1 - 0.5 * k)); M.smash?.(c.x, c.z, 4.5, z.fwd(_f)); }
    boom(M, c, 0.65); M.waves.push(new Wave(M, c, { R: 13, v: 17, dmg: [24, 10] }));
  } else if (z.alt === 'roar') { M.shakeAt(P, 1.6); M.groan(z, 3, true); M.c.audio.thump?.(P.distanceTo(cam) * 0.3); M.onBoss?.(z, 'summon'); }
  else if (z.alt === 'rise') { M.shakeAt(P, 1.8); M.groan(z, 3, true); M.onBoss?.(z, 'risen'); }
}
function boom(M, c, k) { M.dust(c, 6 * k, 20); M.dust(c, 3 * k, 10); M.shakeAt(c, 1.7 * k); const d = c.distanceTo(M.c.camera.position); M.c.audio.thump?.(d * 0.25); M.c.effects.scorch?.(c, UPV); for (let i = 0; i < 16 * k; i++) M.c.effects.emit(c, { vel: [(Math.random() - 0.5) * 16, 3 + Math.random() * 9, (Math.random() - 0.5) * 16], life: 1 + Math.random() * 0.6, size: [0.22, 0.18], tex: 'dust', color: 0x4a463f, gravity: 14 }); }
// 땅에서 올라오는 동안: 흙이 솟고 땅이 울림 (방장 · 참가자 공용)
export function riseFx(z, dt) {
  const M = z.M, T = z.rig.stateT, P = z.root.position; if (T > 3.6) return;
  M.shakeAt(P, 0.5 + 0.4 * Math.sin(T * 7) ** 2); z.riseT = Math.max(-0.4, (z.riseT || 0) - dt); while (z.riseT <= 0) { z.riseT += LITE ? 0.13 : 0.07; dirt(M, P); }
}
function dirt(M, P) {
  const a = Math.random() * 6.28, r = rnd(2, 8), g = _a.set(P.x + Math.cos(a) * r, 0, P.z + Math.sin(a) * r); g.y = M.floorAt(g.x, g.z, P.y);
  M.c.effects.emit(g, { vel: [Math.cos(a) * 3.5, 1.5 + Math.random() * 3.5, Math.sin(a) * 3.5], life: 2, size: [2, 7.5], tex: 'dust', color: (M.soil || [0, 0x96866c])[1], opacity: 0.9, drag: 1.4, gravity: 0.6 });
  for (let i = 0; i < 4; i++) M.c.effects.emit(g, { vel: [Math.cos(a) * 4 + (Math.random() - 0.5) * 5, 5 + Math.random() * 6, Math.sin(a) * 4 + (Math.random() - 0.5) * 5], life: 1.2, size: [0.3, 0.24], tex: 'dust', color: 0x3d382f, gravity: 14 });
}
// 참가자 화면: 받은 상태로 동작을 틀고, 닿는 순간의 모습 · 충격파만
export function bossPuppet(z, dt) {
  const M = z.M, R = z.rig, A = ATK[z.alt];
  if (z.mode === 'attack' && A && !z.hitDone && z.alt !== 'sweep' && R.stateT >= A.hit) { z.hitDone = true; atkHit(z); }
}
// 매 프레임 (방장 · 참가자): 장갑 번쩍임 · 떨어진 조각 · 충격파
export function bossTick(M, dt) {
  if (M.boss) { const z = M.boss; if (z.rig.plates) for (const k in z.rig.plates) z.rig.plates[k].tick(dt); if (z.alive && z.mode === 'attack' && z.alt === 'rise') riseFx(z, dt); if (!z.root.visible) M.boss = null; }
  M.debris?.update(dt);
  for (let i = M.waves.length - 1; i >= 0; i--) if (!M.waves[i].update(dt)) { M.waves[i].drop(); M.waves.splice(i, 1); }
}
export function bossClear(M) { M.boss = null; M.debris?.clear(); for (const w of M.waves) w.drop(); M.waves.length = 0; }

// ───── 충격파: 땅을 타고 퍼지는 흙 물결. 땅에 붙어 있을 때 지나가면 다침 (점프 · 다이빙으로 넘을 수 있음) ─────
let WMAT = null;
class Wave {
  constructor(M, c, o) {
    this.M = M; this.c = c.clone(); this.o = o; this.r = 2; this.hit = false; this.e = 0; const N = this.N = LITE ? 40 : 64;
    const g = this.g = new THREE.BufferGeometry(), n = (N + 1) * 4, I = [], uv = new Float32Array(n);
    for (let i = 0; i <= N; i++) for (let j = 0; j < 4; j++) uv[i * 4 + j] = [0, 0.75, 1, 0][j];
    for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; I.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('al', new THREE.BufferAttribute(uv, 1)); g.setIndex(I);
    WMAT ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 1 }, uFog: { value: new THREE.Color(0x8d8270) } },
      vertexShader: 'attribute float al; varying float vA; varying vec3 vP; void main(){ vA = al; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uK; uniform vec3 uFog; varying float vA; varying vec3 vP; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main(){ float q = n(vP.xz * 1.6) * 0.6 + n(vP.xz * 5. + vP.y * 3.) * 0.4; gl_FragColor = vec4(uFog * (0.55 + 0.6 * q), vA * uK * smoothstep(0.12, 0.6, q + vA * 0.35)); }' });
    this.m = new THREE.Mesh(g, WMAT.clone()); this.m.frustumCulled = false; this.m.renderOrder = 3; M.c.scene.add(this.m); this.lay();
  }
  lay() {
    const { M, c, N, r } = this, A = this.g.attributes.position.array, H = 1.5 * (1 - r / this.o.R * 0.6), W = [1.6, 0.35, -0.5, -2.6];
    for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, ca = Math.cos(a), sa = Math.sin(a), y = M.floorAt(c.x + ca * r, c.z + sa * r, c.y); for (let j = 0; j < 4; j++) { const rr = Math.max(0.2, r + W[j]), o = (i * 4 + j) * 3; A[o] = c.x + ca * rr; A[o + 1] = y + [0.05, H, H * 0.75, 0.05][j]; A[o + 2] = c.z + sa * rr; } }
    this.g.attributes.position.needsUpdate = true;
  }
  update(dt) {
    const { M, c, o } = this, r0 = this.r; this.r += o.v * dt; const f = this.r / o.R; if (f >= 1) return false;
    this.m.material.uniforms.uK.value = 0.85 * (1 - f * f); this.lay();
    if ((this.e -= dt) <= 0) { this.e = 0.05; const n = LITE ? 4 : 9; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, p = _a.set(c.x + Math.cos(a) * this.r, 0, c.z + Math.sin(a) * this.r); p.y = M.floorAt(p.x, p.z, c.y) + 0.3; M.c.effects.emit(p, { vel: [Math.cos(a) * 5, 1.6 + Math.random() * 1.6, Math.sin(a) * 5], life: 0.9, size: [0.9, 3], tex: 'dust', color: 0x82786a, opacity: 0.5 * (1 - f), drag: 2.4 }); } }
    const pl = M.c.player, p = pl.position(), d = Math.hypot(p.x - c.x, p.z - c.z), fy = pl.feetY();
    if (!this.hit && !pl.dead && d <= this.r + 0.4 && d > r0 - 1.2) {   // 지나가는 순간
      this.hit = true; const air = fy - M.floorAt(p.x, p.z, fy) > 0.35 || !!pl.dive || (!pl.grounded && !pl.ride);
      if (!air && Math.abs(fy - c.y) < 7) { M.c.onPlayerHit?.(o.dmg[0] + (o.dmg[1] - o.dmg[0]) * f, c, 'blast'); if (!pl.ride) { const k = 7 * (1 - f * 0.6); pl.vel.x += (p.x - c.x) / (d || 1) * k; pl.vel.z += (p.z - c.z) / (d || 1) * k; pl.vel.y = Math.max(pl.vel.y, 3.2); } M.c.effects.shake = Math.max(M.c.effects.shake, 1); }
      else if (air) M.onBoss?.(M.boss, 'dodge');
    }
    return true;
  }
  drop() { this.M.c.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}

// ───── 멀티 · 이어하기 ─────
export const bossState = (z) => [Math.round(Math.max(0, z.hp) / z.maxHp * 1000), ...PART_IDS.map(k => z.pl[k].on ? Math.max(1, Math.round(z.pl[k].hp / z.pl[k].max * 50)) : 0)];
export function bossApply(z, s, quiet = false) {
  if (!s || !z.pl) return; z.hp = z.maxHp * s[0] / 1000;
  PART_IDS.forEach((k, i) => { const P = z.pl[k], v = s[i + 1]; if (!P.on) return; if (!v) return breakPlate(z, k, null, quiet); P.hp = P.max * v / 50; z.rig.plates?.[k]?.crack((1 - v / 50) * 0.95); });
}
