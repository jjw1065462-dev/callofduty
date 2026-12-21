// 좀비 (게임용): 뼈대 붙은 모델(zombieRig.js) + 피격 판정 + 쫓아오는 AI + 종류별 공격
//   병사(Soldier)와 같은 모양으로 총·폭발·불·칼·조준 보조가 그대로 씀: alive, root, hitMeshes, chest(), head(), hit(), stun, burnT, held, ragdoll
//   종류: 워커(무리) · 헌터(네 발 질주 + 도약) · 브루저(내려찍기) · 차저(돌진, 앞 뼈 방패) · 기가(쓸기 · 발 구르기)
import * as THREE from 'three';
import { RiggedZombie, loadRigged } from './zombieRig.js';
import { bodyMaterial, variantEyeMaterial } from './zombieMesh.js';
import { reaction, blastPower } from './stagger.js';
import { PLAYER_QUERY } from '../physics.js';
import { LITE } from '../settings.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _v = V(), _w = V(), _c = V(), DOWN = { x: 0, y: -1, z: 0 };

// 종류별 값 (거리 m · 속도 m/s · 피해). r: 몸 반지름(서로 밀어내기·벽), reach: 공격 거리
export const ZDEF = {
  walker: { name: '워커', hp: 80, speed: [0.75, 1.4], r: 0.35, reach: 1.25, dmg: 16, hitAt: 0.62, atkT: 1.45, cd: 1.2, headKill: true, corpse: 9, groan: [150, 70], turn: 3 },
  hunter: { name: '헌터 워커', hp: 60, speed: [5.0, 6.4], r: 0.4, reach: 1.5, dmg: 14, hitAt: 0.8, atkT: 1.25, cd: 1.0, headKill: true, leap: [3.5, 9], corpse: 9, groan: [260, 120], turn: 7 },
  bruiser: { name: '브루저 워커', hp: 750, speed: [1.7, 2.05], r: 0.85, reach: 3.0, dmg: 42, aoe: 3.4, hitAt: 0.72, atkT: 1.6, cd: 1.8, blastMul: 1.4, corpse: 14, groan: [90, 40], turn: 1.8, shake: 0.5 },
  charger: { name: '차저 워커', hp: 2000, speed: [2.4, 2.7], r: 2.0, reach: 5.2, dmg: 38, aoe: 5, hitAt: 0.62, atkT: 1.4, cd: 2, charge: 13, chargeDmg: 70, blastMul: 1.5, corpse: 18, groan: [60, 28], turn: 1.4, shake: 0.8 },
  giga: { name: '기가 워커', hp: 5200, speed: [2.0, 2.3], r: 3.2, reach: 10.5, dmg: 60, aoe: 7, hitAt: 0.92, atkT: 2.2, cd: 2.4, blastMul: 1.6, corpse: 25, groan: [42, 22], turn: 0.7, shake: 1.2, noWalls: true },
};
export const KINDS = Object.keys(ZDEF);
// 개체마다 피부 톤 (꼭짓점 색에 곱함)
// 드문 변종: 약 7% (종류별로 어울리는 것만) — 창백 · 탄화 · 독성 · 피범벅 · 익사체
const VAR_P = 0.07;
const VAR_OF = { walker: ['pale', 'charred', 'toxic', 'blood', 'drowned'], hunter: ['pale', 'charred', 'toxic', 'blood'], bruiser: ['charred', 'toxic', 'blood', 'pale'], charger: ['charred', 'toxic', 'pale'], giga: ['charred', 'toxic'] };
const TINTS = [[1, 1, 1], [0.9, 0.95, 1.05], [1.08, 1.0, 0.88], [0.82, 0.85, 0.85], [1.02, 0.9, 0.9], [0.95, 1.02, 0.92]];
const HITMAT = new THREE.MeshBasicMaterial({ visible: false });

// ───── 피격 판정 모양: 뼈마다 캡슐(정점이 그 뼈에 붙은 거리로 굵기), 머리는 공 + 종류별 약점·장갑 ─────
const ZONE = { head: 'head', neck: 'body', hips: 'body', spine: 'body', chest: 'body' };
const SPECIAL = {   // 사람 단위 (× 크기). bone 생략 = 가장 가까운 뼈
  bruiser: [{ zone: 'weak', p: [0.0, 1.38, -0.18], r: 0.17 }],
  charger: [{ zone: 'weak', p: [0, 1.34, -0.47], r: 0.3 }, { zone: 'plate', p: [0, 1.2, 0.7], r: 0.36 }, { zone: 'plate', p: [0.34, 1.33, 0.52], r: 0.26 }, { zone: 'plate', p: [-0.34, 1.33, 0.52], r: 0.26 }, { zone: 'plate', p: [0, 1.47, 0.45], r: 0.3 }],
  giga: [{ zone: 'weak', p: [0, 1.31, 0.25], r: 0.12, bone: 'chest' }],
};
function segInfo(a, b, p) {
  const ab = _w.copy(b).sub(a), l2 = ab.lengthSq() || 1, t = clamp(_c.copy(p).sub(a).dot(ab) / l2, 0, 1);
  return _c.copy(a).addScaledVector(ab, t).distanceTo(p);
}
function proxySpec(Z, geo) {
  const bones = Z.rig.bones, idx = {}, bf = {};
  bones.forEach((b, i) => { idx[b.name] = i; bf[b.name] = { from: V(...b.from), to: V(...b.to) }; });
  const D = bones.map(() => []), pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, p = V();
  for (let i = 0; i < pos.count; i += 2) {
    let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
    const b = bones[bi]; p.fromBufferAttribute(pos, i);
    D[bi].push(segInfo(bf[b.name].from, bf[b.name].to, p));
  }
  const pct = (a, q) => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[Math.floor((a.length - 1) * q)]; };
  const out = [], s = Z.scale;
  for (const b of bones) {
    if (b.name === 'jaw') continue;
    const d = D[idx[b.name]]; if (d.length < 8) continue;
    const A = bf[b.name].from, B = bf[b.name].to, len = A.distanceTo(B), mid = A.clone().lerp(B, 0.5);
    const zone = ZONE[b.name] || 'limb';
    if (b.name === 'head') { const r = pct(d, 0.8) + len * 0.15; out.push({ bone: 'head', zone, geo: new THREE.SphereGeometry(r, 8, 6), local: mid.clone().sub(A), q: new THREE.Quaternion() }); continue; }
    const r = clamp(pct(d, b.name === 'chest' || b.name === 'spine' || b.name === 'hips' ? 0.75 : 0.7), 0.03 * s, 0.4 * s);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize());
    out.push({ bone: b.name, zone, geo: new THREE.CapsuleGeometry(r, Math.max(0.01, len - r * 0.6), 2, 6), local: mid.clone().sub(A), q });
  }
  for (const S of SPECIAL[Z.id] || []) {
    const P = V(...S.p).multiplyScalar(s), bn = S.bone || nearest(bones, bf, P);
    out.push({ bone: bn, zone: S.zone, geo: new THREE.SphereGeometry(S.r * s, 8, 6), local: P.sub(bf[bn].from), q: new THREE.Quaternion(), first: true });
  }
  return out;
}
function nearest(bones, bf, p) {
  let best = 'chest', bd = Infinity;
  for (const b of bones) { if (b.name === 'jaw') continue; const d = segInfo(bf[b.name].from, bf[b.name].to, p); if (d < bd) { bd = d; best = b.name; } }
  return best;
}

// ───── 한 마리 ─────
export class Zombie {
  constructor(M, kind, Z, spec) {
    this.M = M; this.kind = kind; this.D = ZDEF[kind];
    this.rig = new RiggedZombie(Z); this.root = this.rig.root; this.root.visible = false;
    this.body = this.rig.meshes[0];
    if (LITE && Z.scale < 1.5) this.body.castShadow = false;   // 아이패드판: 사람 크기 무리는 그림자 없이
    this.hitMeshes = [];
    for (const P of spec) {
      const m = new THREE.Mesh(P.geo, HITMAT); m.position.copy(P.local); m.quaternion.copy(P.q);
      m.userData.dummy = this; m.userData.zone = P.zone; m.name = 'hit'; m.layers.set(31);
      this.rig.bone[P.bone].add(m); this.hitMeshes.push(m);
    }
    this.alive = false; this.held = false; this.ragdoll = null; this.stun = 0; this.burnT = 0;
    this.brain = { on: true, state: 'combat', aware: 1, lostT: 0 };   // 칼: '눈치 못 챔' 즉사 판정 막기
    this.s = Z.scale; this.isZombie = true;
  }
  spawn(pos, yaw) {
    const D = this.D;
    this.alive = true; this.baked = false; this.hp = D.hp * (this.M?.hpMul || 1); this.dormant = false; this.root.visible = true; this.deadT = 0; this.stun = 0; this.burnT = 0;
    const big = this.s > 1.5;
    const sc = big ? rnd(0.97, 1.04) : rnd(0.9, 1.1), mir = !big && Math.random() < 0.5 ? -1 : 1;   // 사람 크기는 좌우를 뒤집어 절뚝이는 다리·뻗는 팔이 바뀜
    this.root.scale.set(sc * mir, sc, sc); this.sc = sc;
    const vl = VAR_OF[this.kind] || [], vr = Math.random() < VAR_P && vl.length ? vl[(Math.random() * vl.length) | 0] : null;
    this.variant = vr;
    this.body.material = bodyMaterial(TINTS[(Math.random() * TINTS.length) | 0], vr);
    const em = vr ? variantEyeMaterial(vr) : this.rig.eyeBase; for (const e of this.rig.eyes || []) e.material = em;
    this.root.position.copy(pos); this.yaw = yaw; this.goalYaw = yaw; this.root.rotation.set(0, yaw, 0);
    this.gy = pos.y; this.vy = 0;
    this.speed = rnd(D.speed[0], D.speed[1]); this.curV = 0; this.side = Math.random() < 0.5 ? -1 : 1;
    this.mode = 'chase'; this.modeT = 0; this.atkCd = rnd(0.5, 1.5); this.leapCd = rnd(1, 3); this.chargeCd = rnd(4, 8);
    this.rayT = 0; this.groundT = 0; this.groanT = rnd(1, 8); this.staggerT = 0; this.hitDone = false; this.alt = ''; this.stepPh = 0;
    this.rig.play('walk'); this.rig.hitT = 9;
    for (const h of this.hitMeshes) h.layers.set(0);
    this.root.updateMatrixWorld(true);
  }
  release() { this.alive = false; this.root.visible = false; for (const h of this.hitMeshes) h.layers.set(31); this.M.burnOff?.(this); }
  fwd(out = _v) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  forward() { return V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  chest(out) { return this.rig.bone.chest.getWorldPosition(out); }
  head(out) { return this.rig.bone.head.getWorldPosition(out); }
  // 폭발: 발 ~ 가슴 사이에서 가장 가까운 점 (큰 좀비는 가슴이 높아서), 몸 굵기만큼 빼서 거리
  blastPoint(pos, out) {
    const a = this.root.position, top = this.chest(_w);
    const t = clamp((pos.y - a.y) / Math.max(0.1, top.y - a.y), 0, 1);
    out.copy(a).lerp(top, t);
    return Math.max(0, out.distanceTo(pos) - this.D.r * 0.7 * this.sc);
  }
  blast() {}   // 쓰러진 좀비는 폭발에 밀리지 않음

  hit(dmg, info = {}) {
    if (!this.alive) return false;
    this.dormant = false;
    const D = this.D, zone = info.zone || info.proxy?.userData.zone || 'body';
    let mul = zone === 'weak' ? 2.5 : zone === 'plate' ? 0.12 : 1;
    if (info.blast) mul *= D.blastMul || 1;
    if (info.melee) dmg = D.hp < 200 ? Math.max(dmg, 999) : Math.min(dmg, 140);
    if (zone === 'head' && D.headKill && !info.burn && !info.blast) dmg = Math.max(dmg, this.hp + 1);
    this.hp -= dmg * mul;
    // 피격 반응: 무기 충격 vs 버팀 (큰 좀비는 일반 총에 꿈쩍 않음 · 차저 뼈 방패는 반응 없음)
    const power = info.blast ? blastPower(info.k || 0, D.hp > 1000) : info.burn ? 0 : (info.stagger ?? 1);
    const lv = reaction(this.kind, power, zone);
    if (lv && info.dir) {
      _w.copy(info.dir).setY(0); if (_w.lengthSq() < 1e-6) _w.set(0, 0, 1);
      _w.normalize().applyAxisAngle(V(0, 1, 0), -this.yaw); _w.x *= Math.sign(this.root.scale.x);
      this.rig.hit(_w, lv === 2 ? 1.6 : 1);
      if (lv === 2) this.staggerT = Math.max(this.staggerT, this.s > 1.5 ? 0.9 : 0.5);
    }
    if (info.point && zone !== 'plate') info.surf = info.point.clone ? info.point.clone() : V(info.point.x, info.point.y, info.point.z);
    if (zone === 'plate' && info.point) this.M.c.effects?.impact(info.point.clone ? info.point.clone() : V(info.point.x, info.point.y, info.point.z), info.dir ? info.dir.clone().negate() : V(0, 1, 0));
    if (this.hp <= 0) { this.die(); return true; }
    return false;
  }
  die() {
    this.alive = false; this.hp = 0; this.deadT = 0; this.mode = 'dead';
    this.rig.play('dead');
    for (const h of this.hitMeshes) h.layers.set(31);
    const { effects, camera, audio } = this.M.c, d = this.root.position.distanceTo(camera.position);
    if (this.s > 1.5) {
      this.M.dust(this.root.position, this.s * 0.9, 10);
      effects.shake = Math.max(effects.shake, (this.D.shake || 0) * clamp(1 - d / (40 * this.s / 4), 0, 1));
      audio.actHit?.();
    }
    this.M.groan(this, 1.6, true);
    this.M.onKill?.(this);
  }

  update(dt) {
    const M = this.M, D = this.D, R = this.rig;
    if (!this.alive) {
      this.deadT += dt; R.update(dt, 0);
      // 쓰러짐 동작이 끝나면 싼 정적 시체로 굳혀 오래 남기고 (밟을 수 있음) 이 객체는 다시 씀
      if (M.corpses && !this.baked && this.deadT > (this.s > 1.5 ? 2.4 : 2.0)) {
        this.baked = true;
        let ok = false; try { ok = M.corpses.add(this); } catch (e) { console.warn('corpse bake', e); }
        if (ok) { this.release(); return; }
      }
      if (this.deadT > D.corpse) { this.root.position.y -= dt * 0.35 * this.s; if (this.deadT > D.corpse + 3.5) this.release(); }
      return;
    }
    this.modeT += dt; this.atkCd -= dt; this.leapCd -= dt; this.chargeCd -= dt; this.staggerT -= dt;
    if (this.s > 1.5) this.stun = 0;   // 섬광탄은 사람 크기만
    if (this.stun > 0) this.stun -= dt;
    const pp = M.tgt, P = this.root.position;
    const dx = pp.x - P.x, dz = pp.z - P.z, dist = Math.hypot(dx, dz), dy = pp.y - P.y;
    const toYaw = Math.atan2(dx, dz), face = Math.abs(wrapA(toYaw - this.yaw));
    let want = 0;   // 이번 프레임 이동 속도
    const busy = this.staggerT > 0 || this.stun > 0;
    // 잠든 떼: 가까이 오거나(큰 것은 더 멀리서) 맞거나 총소리를 들으면 깨어남
    if (this.dormant) {
      if (dist < (this.s > 1.5 ? 40 : 24) || this.hp < D.hp) { this.dormant = false; M.groan(this, 1.3, true); }
      else { R.play('idle'); if ((this.rayT -= dt) <= 0) { this.rayT = rnd(3, 7); this.goalYaw = this.yaw + rnd(-1.2, 1.2); } this.turn(this.goalYaw, dt, 0.3); return this.finish(dt, 0); }
    }
    // 소리
    if ((this.groanT -= dt) <= 0) { this.groanT = rnd(5, 12) * (this.kind === 'walker' ? 1 : 0.7); M.groan(this, 1); }

    if (this.mode === 'attack') {
      // 공격 동작 중: 천천히 플레이어 쪽으로 돌고, 정한 순간에 판정
      const T = R.stateT, hitAt = this.alt === 'stomp' ? 0.92 : D.hitAt;
      if (this.kind === 'hunter' && this.leap) {   // 도약: 0.25~0.75초 동안 목표 자리로 날아감
        const L = this.leap, u = clamp((T - 0.25) / 0.5, 0, 1);
        if (T > 0.25 && T < 0.8) { P.x = L.a.x + (L.b.x - L.a.x) * u; P.z = L.a.z + (L.b.z - L.a.z) * u; L.h = Math.sin(u * Math.PI) * L.top; }
        else L.h = 0;
      }
      this.turn(toYaw, dt, this.kind === 'giga' ? 0.25 : 0.5);
      if (this.kind === 'giga' && this.alt !== 'stomp') {   // 쓸기: 판정 구간 동안 앞쪽 넓게
        if (!this.hitDone && T > 0.8 && T < 1.15 && dist < D.reach * 1.1 && face < 1.9 && dy < 8) { this.hitDone = true; M.hurtPlayer(D.dmg, P); M.shakeAt(P, 0.6); }
      } else if (!this.hitDone && T >= hitAt) {
        this.hitDone = true;
        if (D.aoe) {   // 내려찍기·발 구르기: 앞쪽(또는 발밑) 넓게
          const c = this.alt === 'stomp' ? _w.copy(P).addScaledVector(this.fwd(_c).applyAxisAngle(V(0, 1, 0), 0.6), 0.25 * this.s) : _w.copy(P).addScaledVector(this.fwd(_c), D.reach * 0.62);
          const d = Math.hypot(pp.x - c.x, pp.z - c.z), aoe = this.alt === 'stomp' ? D.aoe * 1.1 : D.aoe;
          if (d < aoe && Math.abs(dy) < 3 + this.s) M.hurtPlayer(D.dmg * (1 - 0.5 * d / aoe), c);
          M.dust(c, aoe * 0.5, 8); M.shakeAt(c, D.shake || 0.4); M.c.audio.thump?.(c.distanceTo(M.c.camera.position) * 0.5);
        } else if (dist < D.reach * 1.3 && face < 1.1 && Math.abs(dy) < 1.6) M.hurtPlayer(D.dmg, P);
      }
      if (T >= (this.alt === 'stomp' ? 2.0 : D.atkT)) { this.mode = 'chase'; this.leap = null; R.play('walk'); this.atkCd = D.cd * rnd(0.8, 1.3); }
    } else if (this.mode === 'charge') {
      // 차저 돌진: 0.6초 숨 고르기 → 거의 일직선으로 질주. 벽 → 멍함, 플레이어를 지나치면 멈춤
      const C = this.chg;
      if (this.modeT < 0.6) { this.turn(toYaw, dt, 1.2); want = 0; R.play('idle'); R.speed = 0; }
      else {
        R.play('walk');
        if (this.modeT < 1.0) this.turn(toYaw, dt, 0.6); else this.turn(C.yaw0 + clamp(wrapA(toYaw - C.yaw0), -0.25, 0.25), dt, 0.35);
        if (this.modeT < 1.0) C.yaw0 = this.yaw;
        want = D.charge;
        const f = this.fwd(_c);
        if (!C.hit && dist < D.r + 1.2 && Math.abs(dy) < 3) { C.hit = true; M.hurtPlayer(D.chargeDmg, P); M.shakeAt(P, 1); }
        if (M.wallAhead(this, f, 1.2 + D.r)) {   // 벽·컨테이너에 쾅
          this.mode = 'stun'; this.modeT = 0; R.play('stun'); M.shakeAt(P, 1.1); M.dust(_w.copy(P).addScaledVector(f, D.r), 3, 12); M.c.audio.actHit?.(); this.curV = 0;
          return this.finish(dt, 0);
        }
        if (this.modeT > 4.5 || (dx * f.x + dz * f.z) < -8) { this.mode = 'chase'; this.chargeCd = rnd(7, 11); }
      }
    } else if (this.mode === 'stun') {
      want = 0;
      if (this.modeT > 2.6) { this.mode = 'chase'; R.play('walk'); this.chargeCd = rnd(6, 10); }
    } else {
      // 쫓기
      if (!busy) {
        const reach = D.reach;
        if (this.kind === 'hunter' && this.leapCd <= 0 && dist > D.leap[0] && dist < D.leap[1] && Math.abs(dy) < 1.5 && face < 0.5 && M.clearTo(this, pp)) {
          this.startAttack(''); const a = P.clone(), b = V(pp.x, P.y, pp.z).addScaledVector(V(-dx, 0, -dz).normalize(), 0.9);
          this.leap = { a, b, top: 0.6 + dist * 0.08, h: 0 }; this.leapCd = rnd(3, 5);
        } else if (this.kind === 'charger' && this.chargeCd <= 0 && dist > 12 && dist < 55 && Math.abs(dy) < 3 && M.clearTo(this, pp)) {
          this.mode = 'charge'; this.modeT = 0; this.chg = { yaw0: this.yaw, hit: false }; M.groan(this, 2, true);
        } else if (this.atkCd <= 0 && dist < reach && face < (this.kind === 'giga' ? 0.9 : 0.6) && Math.abs(dy) < (this.s > 1.5 ? 4 : 1.6)) {
          this.startAttack(this.kind === 'giga' && dist < 5.5 ? 'stomp' : '');
        }
      }
      if (this.mode === 'chase') {
        if (!busy) {
          this.steer(dt, toYaw, dist);
          this.turn(this.goalYaw, dt, 1);
          const stop = this.kind === 'giga' ? 5 : D.reach * 0.75;
          want = dist > stop ? this.speed * (face > 1.2 ? 0.35 : 1) : 0;
          if (this.kind === 'hunter' && dist < 6) want *= 0.6;
        }
        R.play('walk');
      }
    }
    this.finish(dt, want);
  }
  startAttack(alt) { this.mode = 'attack'; this.modeT = 0; this.alt = alt; this.hitDone = false; this.rig.play('attack', alt); this.M.groan(this, 1.3, true); }
  turn(goal, dt, k) { const d = wrapA(goal - this.yaw); this.yaw += clamp(d, -this.D.turn * k * dt, this.D.turn * k * dt); }
  // 장애물 피해 가기: 가끔 앞쪽 몇 방향으로 광선 → 막히지 않은 가장 가까운 방향
  steer(dt, toYaw, dist) {
    if ((this.rayT -= dt) > 0) return;
    this.rayT = rnd(0.22, 0.4);
    if (this.D.noWalls) { this.goalYaw = toYaw; return; }
    const look = Math.min(dist, 1.6 + this.D.r * 2.5);
    for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.45, -1.45, 2.1, -2.1]) {
      const a = toYaw + off * this.side;
      if (!this.M.blocked(this, a, look)) { this.goalYaw = a; return; }
    }
    this.goalYaw = toYaw + Math.PI * 0.75 * this.side;
  }
  // 움직임 적용 (벽에 막히면 미끄러짐) · 바닥 높이 · 애니메이션
  finish(dt, want) {
    const M = this.M, D = this.D, P = this.root.position;
    this.curV += clamp(want - this.curV, -dt * (this.kind === 'charger' ? 14 : 6), dt * (this.kind === 'charger' ? 9 : 6));
    if (this.curV > 0.01) {
      const f = this.fwd(_c), step = this.curV * dt;
      let mx = f.x * step, mz = f.z * step;
      if (!D.noWalls && !(this.mode === 'charge')) {
        const h = M.wallHit(this, f, step + D.r);
        if (h) { const n = h.normal, dn = mx * n.x + mz * n.z; if (dn < 0) { mx -= n.x * dn; mz -= n.z * dn; } }
      }
      P.x += mx; P.z += mz;
      // 걸음 쿵쿵 (큰 것)
      if (D.shake && this.mode !== 'charge') { const ph = this.rig.phase; if ((ph < 0.5) !== (this.stepPh < 0.5)) M.shakeAt(P, D.shake * 0.25); this.stepPh = ph; }
      else if (this.mode === 'charge') { const ph = this.rig.phase; if ((ph < 0.5) !== (this.stepPh < 0.5)) M.shakeAt(P, 0.35); this.stepPh = ph; }
    }
    if ((this.groundT -= dt) <= 0) { this.groundT = 0.15; const g = M.ground(P, this.s); if (g != null) this.gy = g; }
    P.y += (this.gy - P.y) * Math.min(1, dt * 12);
    const lift = this.leap?.h || 0;
    this.root.position.y = P.y; this.rig.root.position.y = P.y;
    this.root.rotation.y = this.yaw;
    this.rig.update(dt, this.curV);
    if (lift) this.rig.bone.hips.position.y += lift;
  }
}

// ───── 무리 관리 ─────
export class Zombies {
  // ctx: { scene, physics, player, camera, effects, audio, onPlayerHit(dmg, from) }
  constructor(ctx) {
    this.c = ctx; this.list = []; this.hitMeshes = []; this.version = 0;
    this.Z = {}; this.spec = {}; this.loading = null; this.tgt = V(); this.on = false;
    this.groanCd = 0; this.onKill = null;
  }
  // 구운 뼈대 모델 불러오기 (한 번만)
  load(kinds = KINDS) {
    return this.loading ||= (async () => {
      for (const k of kinds) {
        try { this.Z[k] = await loadRigged(k); const tmp = new RiggedZombie(this.Z[k]); this.spec[k] = proxySpec(this.Z[k], tmp.meshes[0].geometry); }
        catch (e) { console.warn('zombie load', k, e); }
      }
    })();
  }
  ready(k) { return !!this.spec[k]; }
  spawn(kind, pos, yaw = 0) {
    if (!this.ready(kind)) return null;
    let z = this.list.find(q => q.kind === kind && !q.alive && !q.root.visible);
    if (!z) {
      z = new Zombie(this, kind, this.Z[kind], this.spec[kind]); this.list.push(z); this.c.scene.add(z.root);
      z.effects = this.c.effects;
      this.hitMeshes.push(...z.hitMeshes); this.version++;
    }
    z.spawn(pos, yaw);
    return z;
  }
  // 총소리·폭발: 반경 안의 잠든 좀비를 깨움
  noise(p, r) { for (const z of this.list) if (z.alive && z.dormant && z.root.position.distanceTo(p) < r * (z.s > 1.5 ? 1.4 : 1)) { z.dormant = false; z.rayT = 0; } }
  alive(kind = null) { let n = 0; for (const z of this.list) if (z.alive && (!kind || z.kind === kind)) n++; return n; }
  clear() { for (const z of this.list) z.release(); this.on = false; this.corpses?.clear(); }
  update(dt) {
    if (!this.list.length) return;
    const { player } = this.c, p = player.position();
    this.tgt.set(p.x, player.feetY(), p.z);
    if (player.dead) this.tgt.y += 1e4;   // 쓰러진 플레이어는 노리지 않음 (높이 차이로 공격 안 함)
    this.groanCd -= dt;
    for (const z of this.list) if (z.root.visible) z.update(dt);
    // 서로 밀어내기 (겹치지 않게)
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (!a.alive) continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j]; if (!b.alive) continue;
        const dx = b.root.position.x - a.root.position.x, dz = b.root.position.z - a.root.position.z, d2 = dx * dx + dz * dz, R = (a.D.r * a.sc + b.D.r * b.sc) * 0.9;
        if (d2 > R * R || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), push = (R - d) * 0.5, ma = a.s > b.s * 1.5 ? 0.1 : 1, mb = b.s > a.s * 1.5 ? 0.1 : 1;
        a.root.position.x -= dx / d * push * ma; a.root.position.z -= dz / d * push * ma;
        b.root.position.x += dx / d * push * mb; b.root.position.z += dz / d * push * mb;
      }
    }
  }
  // ───── 도우미: 광선 ─────
  ray(o, d, len) { const { physics, player } = this.c; return physics.ray(o, d, len, player.collider, PLAYER_QUERY); }
  wallHit(z, f, len) {
    const P = z.root.position, h = this.ray({ x: P.x, y: P.y + Math.min(0.55, 0.3 * z.s), z: P.z }, { x: f.x, y: 0, z: f.z }, len);
    return h && h.normal.y < 0.6 ? h : null;
  }
  wallAhead(z, f, len) { const P = z.root.position, h = this.ray({ x: P.x, y: P.y + 1.2, z: P.z }, { x: f.x, y: 0, z: f.z }, len); return h && h.normal.y < 0.6; }
  blocked(z, a, look) {
    const P = z.root.position, f = { x: Math.sin(a), y: 0, z: Math.cos(a) }, r = z.D.r * z.sc;
    for (const side of z.s > 1.5 ? [-0.7, 0, 0.7] : [0]) {
      const o = { x: P.x + f.z * r * side, y: P.y + Math.min(0.55, 0.3 * z.s), z: P.z - f.x * r * side };
      const h = this.ray(o, f, look + r); if (h && h.normal.y < 0.6) return true;
    }
    // 앞이 낭떠러지·물이면 막힌 것으로
    const e = { x: P.x + f.x * (look * 0.6 + r), y: P.y + 1.0, z: P.z + f.z * (look * 0.6 + r) }, g = this.ray(e, DOWN, 2.6);
    return !g;
  }
  ground(P, s) {
    const h = this.ray({ x: P.x, y: P.y + 1.0, z: P.z }, DOWN, 3.5);
    if (!h) return null;
    return h.point.y <= P.y + 0.75 + (s > 1.5 ? 0.4 : 0) ? h.point.y : null;
  }
  clearTo(z, pp) {
    const P = z.root.position, o = { x: P.x, y: P.y + 1.0, z: P.z }, d = _w.set(pp.x - P.x, pp.y + 1.0 - o.y, pp.z - P.z), len = d.length(); d.divideScalar(len || 1);
    return !this.ray(o, { x: d.x, y: d.y, z: d.z }, Math.max(0, len - 0.5));
  }
  hurtPlayer(dmg, from) { this.c.onPlayerHit?.(dmg, from); }
  shakeAt(p, k) { const { effects, camera } = this.c, d = p.distanceTo(camera.position); effects.shake = Math.max(effects.shake, k * clamp(1 - d / 45, 0, 1)); }
  dust(p, r, n) { const { effects } = this.c; for (let i = 0; i < n; i++) { const a = i / n * 6.28; effects.emit(V(p.x + Math.cos(a) * r * 0.3, p.y + 0.3, p.z + Math.sin(a) * r * 0.3), { vel: [Math.cos(a) * r * 1.6, 0.8, Math.sin(a) * r * 1.6], life: 1.3, size: [0.6 * Math.sqrt(r), 2.6 * Math.sqrt(r)], tex: 'dust', color: 0x8d8576, opacity: 0.55, drag: 2.2 }); } }
  // 신음·포효 (합성음): 종류마다 음높이, 멀면 작게. 너무 자주 겹치지 않게
  groan(z, loud = 1, force = false) {
    const { audio, camera } = this.c; if (!audio.ok) return;
    if (!force && this.groanCd > 0) return;
    const d = z.root.position.distanceTo(camera.position), k = Math.min(1, 10 * Math.sqrt(z.s) / (10 * Math.sqrt(z.s) + d)) * loud;
    if (k < 0.04) return;
    this.groanCd = 0.35;
    const [f0, f1] = z.D.groan, j = rnd(0.85, 1.15), dur = rnd(0.5, 1.0) * (z.s > 1.5 ? 1.6 : 1) * (loud > 1.4 ? 1.5 : 1);
    audio.tone({ f0: f0 * j, f1: f1 * j, dec: dur, peak: 0.16 * k, type: 'sawtooth' });
    audio.tone({ f0: f0 * j * 1.5, f1: f1 * j * 1.2, dec: dur * 0.8, peak: 0.07 * k, type: 'square' });
    audio.noiseHit({ f0: 900 * j, f1: 300, type: 'bandpass', q: 1.5, peak: 0.22 * k, dec: dur });
  }
}
