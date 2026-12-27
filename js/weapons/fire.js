// 불: 화염방사기 줄기 · 바닥에 남는 불 · 불붙은 적 (궤도 화염 폭격도 같이 씀)
//   줄기: 0.1초마다 원뿔 안의 적에게 피해 + 불붙임, 닿은 바닥·벽에 잠깐 타는 불 자리
//   불붙은 적: 몇 초 동안 계속 피해 (움찔하지 않음 — 충격 0)
//   백린이 묻은 적: 불과 따로, 아주 오래 계속 피해 · 흰 연기와 떨어지는 불똥 (겹쳐 묻어도 더 세지지 않고 시간만 새로)
//   dmgMul · timeMul: 화염 숙련 · 잔불 증강 (Volume 3)
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';
import { LITE } from '../settings.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const _c = V(), _t = V(), _d = V();
const COLORS = [0xffb050, 0xff8a30, 0xffd27a, 0xff6a20];
const CORE = [0xfff0b0, 0xffe080, 0xffd060];

export class Fire {
  // ctx: { physics, player, effects, dummies, stats, hud, audio, camera }
  constructor(ctx) { this.c = ctx; this.patches = []; this.burning = new Set(); this.patchCd = 0; this.markCd = 0; this.white = new Set(); this.dmgMul = 1; this.timeMul = 1; this.hurtT = 0; this.frags = []; }

  // 한 번(0.1초) 분사: origin = 눈, dir = 조준 방향, muzzle = 노즐 월드 좌표
  // ghost: 동료의 화염 (모양 · 바닥 불만, 적 피해 없음 — 피해는 쏜 사람이 계산)
  stream(origin, dir, muzzle, w, src = 'flamer', ghost = false) {
    const { physics, player, effects, dummies, camera } = this.c;
    const F = w.flame, R = F.range, big = F.big || 1, far = R / 13;
    if (big > 1) this.torch(dir, muzzle, F, far, big);
    else {
    // 줄기: 노즐 가까이는 희고 노란 심(빠르고 가늘게), 멀어질수록 굵고 붉은 불꽃 덩어리 → 끊기지 않는 굵은 불기둥
    for (let i = 0; i < 10; i++) {
      const k = i / 9, sp = 17 + Math.random() * 8, spread = 0.04 + k * 0.13, j = () => (Math.random() - 0.5) * spread;
      const v = V(dir.x + j(), dir.y + j() + 0.025, dir.z + j()).normalize().multiplyScalar(sp);
      effects.emit(_t.copy(muzzle).addScaledVector(dir, 0.1 + k * 1.2 + Math.random() * 0.25), { vel: v.toArray(), life: 0.42 + Math.random() * 0.3, size: [0.16 + k * 0.12, 2.1 + Math.random() * 1.1], tex: 'fire', additive: true, color: i < 3 ? CORE[(Math.random() * 3) | 0] : COLORS[(Math.random() * 4) | 0], opacity: 1, drag: 1.15, gravity: -1.8 });
    }
    effects.emit(_t.copy(muzzle).addScaledVector(dir, 0.25), { vel: dir.clone().multiplyScalar(22).toArray(), life: 0.16, size: [0.3, 0.9], tex: 'flash', additive: true, color: 0xfff1c8, opacity: 0.95 });
    for (let i = 0; i < 2; i++) if (Math.random() < 0.7) effects.emit(_t.copy(muzzle).addScaledVector(dir, 1 + Math.random() * 5), { vel: [dir.x * 12 + (Math.random() - 0.5) * 4, dir.y * 12 + Math.random() * 3, dir.z * 12 + (Math.random() - 0.5) * 4], life: 0.7 + Math.random() * 0.5, size: [0.07, 0.02], tex: 'spark', additive: true, color: 0xffc070, drag: 0.6, gravity: 2 });
    effects.muzzleLight?.(_t.copy(muzzle).addScaledVector(dir, 1.5));   // 주변을 비추는 불빛
    if (Math.random() < 0.5) effects.emit(_t.copy(muzzle).addScaledVector(dir, 6 + Math.random() * 4), { vel: [dir.x * 2, 1.2, dir.z * 2], life: 1.6, size: [0.6, 2.4], tex: 'smoke', color: 0x2a2622, opacity: 0.3, drag: 0.8 });
    }
    // 닿는 곳: 벽·바닥
    const wh = physics.ray(origin, dir, R, player.collider, PLAYER_QUERY);
    const reach = wh ? wh.toi : R;
    this.patchCd -= 0.1;
    if (this.patchCd <= 0) {
      let at = null;
      if (wh && wh.normal.y > 0.5) at = V(wh.point.x, wh.point.y, wh.point.z);
      else {   // 벽에 맞았거나 허공 → 그 아래 바닥
        const p = wh ? V(wh.point.x - dir.x * 0.4, wh.point.y, wh.point.z - dir.z * 0.4) : _t.copy(origin).addScaledVector(dir, R).clone();
        const g = physics.ray({ x: p.x, y: p.y + 0.3, z: p.z }, { x: 0, y: -1, z: 0 }, 4, player.collider, PLAYER_QUERY);
        if (g) at = V(g.point.x, g.point.y, g.point.z);
      }
      if (at && at.distanceTo(camera.position) > 2.5) { this.patch(at, 1.4 * big, 5, src, ghost); this.patchCd = 0.3; }
    }
    if (ghost) return;
    const veh = wh && this.c.vehicles?.fromCollider?.(wh.collider);   // 장갑 차량: 관통 비교
    if (veh && !veh.dead && this.c.vehicles.hit(veh, w.damage * this.dmgMul, w.pen ?? 0, wh.point, dir).mul > 0) this.c.hud.hitmarker(veh.dead, false);
    // 원뿔 안의 적 (가려진 적은 제외)
    for (const d of dummies.targets) {
      if (!d.alive || !d.root.visible) continue;
      const fat = this.aimPart(d, origin, dir); _d.subVectors(_c, origin);
      const along = _d.dot(dir); if (along < 0.3 || along > reach + 0.8 + fat) continue;
      const perp = _t.copy(_d).addScaledVector(dir, -along).length();
      if (perp > 0.55 + along * F.cone + fat) continue;
      const len = _d.length();
      if (physics.ray(origin, _d.clone().divideScalar(len), Math.max(0, len - 0.5 - fat), player.collider, PLAYER_QUERY)) continue;
      this.damage(d, w.damage * (fat ? F.huge || 1 : 1), dir, src, { gun: w.pen ?? 0, at: _c.clone() });
      this.ignite(d, F.burn, F.hot);
    }
  }
  // 불길이 닿는지 볼 곳을 _c 에 담음: 보통은 가슴 · 덩치 큰 적(차저 · 기가)은 발목~어깨 사이에서 조준선에 가장 가까운 곳 (가슴이 9m 위라 다리에 뿜으면 안 맞던 문제)
  //   돌려주는 값: 몸통 굵기 여유 (작은 적은 0)
  aimPart(d, origin, dir) {
    d.chest(_c); const r = d.D?.r || 0; if (r < 1.5) return 0;
    const f = d.root.position, x = _c.x - f.x, y = _c.y - f.y, z = _c.z - f.z; let best = 1e9, bt = 1;
    for (let i = 1; i <= 11; i++) { const t = i / 10; _t.set(f.x + x * t - origin.x, f.y + y * t - origin.y, f.z + z * t - origin.z); const p = _t.addScaledVector(dir, -_t.dot(dir)).lengthSq(); if (p < best) { best = p; bt = t; } }
    _c.set(f.x + x * bt, f.y + y * bt, f.z + z * bt); return r * 0.35;
  }
  // 크리메이터: 노즐 두 개에서 나온 굵은 불기둥이 앞에서 하나로 합쳐짐 · 파랗게 흰 심 → 주황 불덩어리 → 검은 연기
  torch(dir, muzzle, F, far, big) {
    const { effects } = this.c, rt = _d.crossVectors(dir, UP).normalize().clone(), tw = F.twin * 0.16;
    for (let i = 0; i < 16; i++) {
      const k = i / 15, s = i % 2 ? 1 : -1, sp = (19 + Math.random() * 9) * far, spread = 0.03 + k * 0.17, j = () => (Math.random() - 0.5) * spread;
      const v = V(dir.x + j(), dir.y + j() + 0.02, dir.z + j()).normalize().multiplyScalar(sp);
      effects.emit(_t.copy(muzzle).addScaledVector(rt, s * tw).addScaledVector(dir, 0.08 + k * 1.6 + Math.random() * 0.3), { vel: v.toArray(), life: 0.5 + Math.random() * 0.34, size: [0.17 + k * 0.2, (2.3 + Math.random() * 1.5) * big], tex: 'fire', additive: true, color: i < 5 ? CORE[(Math.random() * 3) | 0] : COLORS[(Math.random() * 4) | 0], opacity: 1, drag: 1.05, gravity: -2.2 });
    }
    for (const s of [-1, 1]) {   // 노즐 바로 앞의 푸른 심
      effects.emit(_t.copy(muzzle).addScaledVector(rt, s * tw).addScaledVector(dir, 0.12), { vel: dir.clone().multiplyScalar(26).toArray(), life: 0.09, size: [0.16, 0.4], tex: 'flash', additive: true, color: 0x9cc8ff, opacity: 0.9 });
      effects.emit(_t.copy(muzzle).addScaledVector(rt, s * tw).addScaledVector(dir, 0.4), { vel: dir.clone().multiplyScalar(28).toArray(), life: 0.2, size: [0.34, 1.5], tex: 'flash', additive: true, color: 0xfff1c8, opacity: 0.95 });
    }
    for (let i = 0; i < 4; i++) effects.emit(_t.copy(muzzle).addScaledVector(dir, 1 + Math.random() * 9), { vel: [dir.x * 14 + (Math.random() - 0.5) * 7, dir.y * 14 + Math.random() * 5, dir.z * 14 + (Math.random() - 0.5) * 7], life: 0.8 + Math.random() * 0.8, size: [0.09, 0.03], tex: 'spark', additive: true, color: 0xffc070, drag: 0.6, gravity: 3 });
    effects.emit(_t.copy(muzzle).addScaledVector(dir, 9 + Math.random() * 7), { vel: [dir.x * 3 + (Math.random() - 0.5), 2.2, dir.z * 3 + (Math.random() - 0.5)], life: 2.4, size: [1.2, 4.6], tex: 'smokeDark', color: 0x2a2420, opacity: 0.42, drag: 0.7 });
    effects.muzzleLight?.(_t.copy(muzzle).addScaledVector(dir, 2.5));
    effects.shake = Math.max(effects.shake || 0, muzzle.distanceTo(this.c.camera.position) < 3 ? 0.09 : 0);
  }
  // 바닥 불 자리: r 반경, life 초 · opt.burn 불붙는 시간 · opt.flare 닿은 적에게 불만 붙임(피해 없음) · opt.wp 백린 연기(묻는 시간) · opt.hurt 내가 밟으면 초당 피해
  patch(p, r, life, src = 'flamer', ghost = false, opt = null) {
    if (this.patches.length > 52) this.patches.shift();
    this.patches.push({ p, r, t: 0, life, k: Math.random() * 0.1, tick: Math.random() * 0.25, src, ghost, ...opt });
  }
  // 넓은 불바다: n 자리를 바닥에 깔아 놓음 (네이팜 수류탄)
  floor(pos, F, src, ghost = false) {
    for (let i = 0; i < F.n; i++) {
      const a = i / F.n * 6.283 + Math.random() * 0.4, d = i ? F.spread * (i % 2 ? 1 : 0.55) : 0;
      const g = this.c.physics.ray({ x: pos.x + Math.cos(a) * d, y: pos.y + 1.6, z: pos.z + Math.sin(a) * d }, { x: 0, y: -1, z: 0 }, 5, this.c.player.collider, PLAYER_QUERY);
      if (g) this.patch(V(g.point.x, g.point.y, g.point.z), F.r, F.life * (0.9 + Math.random() * 0.2), src, ghost, { burn: 4, hurt: 14 });
    }
  }
  ignite(d, sec, hot = 5) { d.burnHot = Math.max(d.burnT > 0 ? d.burnHot || 0 : 0, hot); d.burnT = Math.max(d.burnT || 0, sec * this.timeMul); this.burning.add(d); }   // hot: 0.25초마다 주는 피해
  // 소이탄: 맞힐 때마다 조금씩 더 오래 (최대까지)
  stoke(d, I) { const max = I.max * this.timeMul; if ((d.burnT || 0) < max) d.burnT = Math.min(max, Math.max(0, d.burnT || 0) + I.add * this.timeMul); this.burning.add(d); }
  // 백린을 묻힘
  whiten(d, sec) { d.wpT = Math.max(d.wpT || 0, sec * this.timeMul); this.white.add(d); }
  // 소이탄 · 백린탄이 맞은 자리의 작은 불꽃
  lick(p, white = false) {
    const { effects } = this.c;
    effects.emit(p, { vel: [0, 1.1, 0], life: 0.35, size: [0.26, 0.08], tex: 'fire', additive: true, color: white ? 0xfff2c8 : COLORS[(Math.random() * 4) | 0], opacity: 0.95, drag: 1, gravity: -1.2 });
    for (let i = 0; i < (white ? 5 : 2); i++) effects.emit(p, { vel: [(Math.random() - 0.5) * 5, 1 + Math.random() * 3, (Math.random() - 0.5) * 5], life: 0.4 + Math.random() * 0.3, size: [0.06, 0.02], tex: 'spark', additive: true, color: white ? 0xfff6d8 : 0xffa850, gravity: 9 });
    if (white) effects.emit(p, { vel: [0, 0.9, 0], life: 1.3, size: [0.2, 1.1], tex: 'smoke', color: 0xf4f2ec, opacity: 0.4, drag: 0.8 });
  }
  // 백린이 터지는 모습: 흰 불똥이 연기 꼬리를 끌며 사방으로 포물선을 그림 (R: 닿는 거리)
  wpBurst(pos, R) {
    const { effects } = this.c, F = this.frags, n = Math.max(0, Math.min(LITE ? 6 : 11, 44 - F.length));
    effects.emit(pos, { life: 0.16, size: [R * 0.5, R * 1.1], tex: 'flash', additive: true, color: 0xfffbe6 });
    for (let i = 0; i < n; i++) {   // 포물선을 그리며 떨어지는 백린 조각 (꼬리 연기는 update 에서)
      const a = (i + Math.random() * 0.7) / n * 6.283, e = 0.35 + Math.random() * 0.75, sp = R * (0.75 + Math.random() * 0.5);
      F.push({ x: pos.x, y: pos.y + 0.2, z: pos.z, vx: Math.cos(a) * Math.cos(e) * sp, vy: Math.sin(e) * sp * 0.95 + 2, vz: Math.sin(a) * Math.cos(e) * sp, t: 0, next: 0, y0: pos.y - 0.2, life: 1.1 + Math.random() * 0.5 });
    }
    for (let i = 0; i < 6; i++) effects.emit(pos, { vel: [(Math.random() - 0.5) * R * 0.6, 1 + Math.random() * 2, (Math.random() - 0.5) * R * 0.6], life: 3 + Math.random() * 1.5, size: [R * 0.22, R * 0.62], tex: 'smoke', color: 0xf0eee8, opacity: 0.45, drag: 0.8, gravity: -0.3 });
  }
  // 백린 조각: 하얗게 빛나는 머리 + 촘촘한 흰 꼬리 연기
  stepFrags(dt) {
    const F = this.frags, { effects } = this.c, p = this._fp ??= new THREE.Vector3();
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i], x = f.x, y = f.y, z = f.z; f.t += dt; f.vy -= 9 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      if (f.t > f.life || f.y < f.y0) { F.splice(i, 1); continue; }
      // 지나온 길을 0.42m 마다 채움 (화면이 느려도 꼬리가 끊기지 않게, 한 번에 6개까지)
      const gap = LITE ? 0.6 : 0.42, d = Math.hypot(f.x - x, f.y - y, f.z - z), n = Math.min(6, Math.floor((f.next + d) / gap)); f.next = Math.min(gap, f.next + d - n * gap);
      for (let k = 1; k <= n; k++) {
        const u = k / n; p.set(x + (f.x - x) * u, y + (f.y - y) * u, z + (f.z - z) * u);
        effects.emit(p, { vel: [f.vx * 0.04, 0.1, f.vz * 0.04], life: 0.9 + Math.random() * 0.7, size: [0.55, 1.25], tex: 'smoke', color: 0xf6f4ee, opacity: 0.42, drag: 1, gravity: 0.2 });
      }
      if (n) effects.emit(p, { life: 0.12, size: [0.42, 0.25], tex: 'spark', additive: true, color: 0xfff8dc });
    }
  }
  damage(d, dmg, dir, src, more = null) {
    const { stats, hud, audio } = this.c;
    const live = d.alive;
    const killed = d.hit(dmg * this.dmgMul, { dir, zone: 'body', force: 0.4, burn: true, stagger: 0, ...more });
    if (live && killed) { stats.kills++; hud.kill(false, src); audio.kill(); hud.hitmarker(true, false); }
    else if (live && (this.markCd -= 1) <= 0) { this.markCd = 3; hud.hitmarker(false, false); }
    return killed;
  }
  update(dt) {
    const { effects, dummies, player } = this.c;
    if (this.frags.length) this.stepFrags(dt);
    // 불바다 위에 서 있으면 나도 탐 (동료가 깐 불도)
    if ((this.hurtT -= dt) <= 0 && this.patches.length && !player.dead) {
      this.hurtT = 0.25; const pp = player.position(), fy = player.feetY?.() ?? pp.y; let h = 0;
      for (const P of this.patches) if (P.hurt && P.hurt > h && Math.abs(fy - P.p.y) < 1 && Math.hypot(pp.x - P.p.x, pp.z - P.p.z) < P.r) h = P.hurt;
      if (h) { player.damage(h * 0.25, performance.now(), 'fire'); player.lastCause = 'grenade'; }
    }
    for (let i = this.patches.length - 1; i >= 0; i--) {
      const P = this.patches[i]; P.t += dt;
      if (P.t > P.life) { this.patches.splice(i, 1); continue; }
      const fade = Math.min(1, (P.life - P.t) / 1.5);
      if ((P.k -= dt) <= 0 && P.wp) {   // 백린 연기: 흰 연기 + 튀는 불똥
        P.k = 0.12; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * P.r;
        effects.emit(_t.set(P.p.x + Math.cos(a) * r, P.p.y + 0.3, P.p.z + Math.sin(a) * r), { vel: [(Math.random() - 0.5) * 0.8, 0.7 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8], life: 2.2, size: [0.9, 3.4], tex: 'smoke', color: 0xf2f0ea, opacity: 0.4 * fade, drag: 0.8 });
        effects.emit(_t, { vel: [(Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3], life: 0.8, size: [0.09, 0.03], tex: 'spark', additive: true, color: 0xfff3c0, gravity: 8 });
      } else if (P.k <= 0 && P.flare) {   // 소이탄이 터진 직후: 넓고 큰 불길이 잠깐
        P.k = 0.05 + this.patches.length * 0.004; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * P.r;
        effects.emit(_t.set(P.p.x + Math.cos(a) * r, P.p.y + 0.3, P.p.z + Math.sin(a) * r), { vel: [0, 2.4 + Math.random() * 2, 0], life: 0.6 + Math.random() * 0.4, size: [1.9 * fade + 0.3, 0.5], tex: 'fire', additive: true, color: COLORS[(Math.random() * 4) | 0], opacity: 0.9, drag: 1, gravity: -1.5 });
      } else if (P.k <= 0) {
        P.k = 0.09 / Math.max(0.3, fade);
        const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * P.r;
        effects.emit(_t.set(P.p.x + Math.cos(a) * r, P.p.y + 0.15, P.p.z + Math.sin(a) * r), { vel: [0, 1.6 + Math.random(), 0], life: 0.6 + Math.random() * 0.3, size: [0.5 * fade, 0.15], tex: 'fire', additive: true, color: COLORS[(Math.random() * 4) | 0], opacity: 0.9, drag: 1, gravity: -1 });
        if (Math.random() < 0.15) effects.emit(_t.set(P.p.x, P.p.y + 1.2, P.p.z), { vel: [0, 1.5, 0], life: 2, size: [0.6, 2.5], tex: 'smoke', color: 0x24211e, opacity: 0.3 * fade, drag: 0.6 });
      }
      if (!P.ghost && (P.tick -= dt) <= 0) {   // 0.25초마다 위에 선 적에게 불 (동료 불은 모양만)
        P.tick = 0.25;
        for (const d of dummies.targets) {
          if (!d.alive || !d.root.visible) continue;
          const q = d.root.position;
          if (Math.abs(q.y - P.p.y) < 1.2 && Math.hypot(q.x - P.p.x, q.z - P.p.z) < P.r + 0.3) {
            if (P.wp) this.whiten(d, P.wp); else { if (!P.flare) this.damage(d, 6, null, P.src); this.ignite(d, P.burn || 3); }
          }
        }
      }
    }
    for (const d of this.white) {   // 백린: 0.25초마다 피해 · 그을림과 멀티 표시는 불과 같은 값(burnT)을 살려 둠
      d.wpT -= dt; if (!d.alive) d.wpT = Math.min(d.wpT, 2.5);
      if (!(d.wpT > 0) || !d.root.visible) { d.wpT = 0; if (!this.burning.has(d)) d.burnT = 0; this.white.delete(d); continue; }
      if (!this.burning.has(d)) d.burnT = 0.3;
      if (d.alive) { d._wk = (d._wk || 0) + dt; if (d._wk >= 0.25) { d._wk = 0; this.damage(d, 5, null, 'wp'); } }
      if (Math.random() < dt * 16) {
        d.chest(_c); _c.x += (Math.random() - 0.5) * 0.4; _c.y += (Math.random() - 0.6) * 0.9; _c.z += (Math.random() - 0.5) * 0.4;
        effects.emit(_c, { vel: [(Math.random() - 0.5) * 0.4, 1.3 + Math.random() * 0.5, (Math.random() - 0.5) * 0.4], life: 1.5, size: [0.25, 1.4], tex: 'smoke', color: 0xf4f2ec, opacity: 0.42, drag: 0.7 });
        effects.emit(_c, { vel: [(Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2], life: 0.6, size: [0.08, 0.03], tex: 'spark', additive: true, color: 0xfff6d0, gravity: 7 });
        if (Math.random() < 0.4) effects.emit(_c, { life: 0.14, size: [0.22, 0.12], tex: 'flash', additive: true, color: 0xfff2c4, opacity: 0.8 });
      }
    }
    for (const d of this.burning) {
      d.burnT -= dt;
      if (d.burnT <= 0 || !d.root.visible || (!d.alive && d.burnT < -0.1)) { this.burning.delete(d); continue; }
      if (d.alive) { d._bk = (d._bk || 0) + dt; if (d._bk >= 0.25) { d._bk = 0; this.damage(d, d.burnHot || 5, null, 'burn'); } }
      if (Math.random() < dt * 22) {   // 몸에서 피어오르는 불
        d.chest(_c); _c.x += (Math.random() - 0.5) * 0.4; _c.y += (Math.random() - 0.7) * 0.9; _c.z += (Math.random() - 0.5) * 0.4;
        effects.emit(_c, { vel: [0, 1.5 + Math.random(), 0], life: 0.45 + Math.random() * 0.25, size: [0.35, 0.1], tex: 'fire', additive: true, color: COLORS[(Math.random() * 4) | 0], opacity: 0.85, drag: 1, gravity: -1.2 });
        if (Math.random() < 0.2) effects.emit(_c, { vel: [0, 1.4, 0], life: 1.6, size: [0.3, 1.6], tex: 'smoke', color: 0x1e1c1a, opacity: 0.35, drag: 0.6 });
      }
    }
  }
  clear() { this.patches.length = 0; this.frags.length = 0; for (const d of this.burning) d.burnT = 0; for (const d of this.white) d.wpT = d.burnT = 0; this.burning.clear(); this.white.clear(); }
}
