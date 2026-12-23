// 불: 화염방사기 줄기 · 바닥에 남는 불 · 불붙은 적 (궤도 화염 폭격도 같이 씀)
//   줄기: 0.1초마다 원뿔 안의 적에게 피해 + 불붙임, 닿은 바닥·벽에 잠깐 타는 불 자리
//   불붙은 적: 몇 초 동안 계속 피해 (움찔하지 않음 — 충격 0)
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _c = V(), _t = V(), _d = V();
const COLORS = [0xffb050, 0xff8a30, 0xffd27a, 0xff6a20];
const CORE = [0xfff0b0, 0xffe080, 0xffd060];

export class Fire {
  // ctx: { physics, player, effects, dummies, stats, hud, audio, camera }
  constructor(ctx) { this.c = ctx; this.patches = []; this.burning = new Set(); this.patchCd = 0; this.markCd = 0; }

  // 한 번(0.1초) 분사: origin = 눈, dir = 조준 방향, muzzle = 노즐 월드 좌표
  // ghost: 동료의 화염 (모양 · 바닥 불만, 적 피해 없음 — 피해는 쏜 사람이 계산)
  stream(origin, dir, muzzle, w, src = 'flamer', ghost = false) {
    const { physics, player, effects, dummies, camera } = this.c;
    const F = w.flame, R = F.range;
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
      if (at && at.distanceTo(camera.position) > 2.5) { this.patch(at, 1.4, 5, src, ghost); this.patchCd = 0.3; }
    }
    if (ghost) return;
    // 원뿔 안의 적 (가려진 적은 제외)
    for (const d of dummies.targets) {
      if (!d.alive || !d.root.visible) continue;
      d.chest(_c); _d.subVectors(_c, origin);
      const along = _d.dot(dir); if (along < 0.3 || along > reach + 0.8) continue;
      const perp = _t.copy(_d).addScaledVector(dir, -along).length();
      if (perp > 0.55 + along * F.cone) continue;
      const len = _d.length();
      if (physics.ray(origin, _d.clone().divideScalar(len), Math.max(0, len - 0.5), player.collider, PLAYER_QUERY)) continue;
      this.damage(d, w.damage, dir, src);
      this.ignite(d, F.burn);
    }
  }
  // 바닥 불 자리: r 반경, life 초
  patch(p, r, life, src = 'flamer', ghost = false) {
    if (this.patches.length > 28) this.patches.shift();
    this.patches.push({ p, r, t: 0, life, k: 0, tick: 0, src, ghost });
  }
  ignite(d, sec) { d.burnT = Math.max(d.burnT || 0, sec); this.burning.add(d); }
  damage(d, dmg, dir, src) {
    const { stats, hud, audio } = this.c;
    const live = d.alive;
    const killed = d.hit(dmg, { dir, zone: 'body', force: 0.4, burn: true, stagger: 0 });
    if (live && killed) { stats.kills++; hud.kill(false, src); audio.kill(); hud.hitmarker(true, false); }
    else if (live && (this.markCd -= 1) <= 0) { this.markCd = 3; hud.hitmarker(false, false); }
    return killed;
  }
  update(dt) {
    const { effects, dummies } = this.c;
    for (let i = this.patches.length - 1; i >= 0; i--) {
      const P = this.patches[i]; P.t += dt;
      if (P.t > P.life) { this.patches.splice(i, 1); continue; }
      const fade = Math.min(1, (P.life - P.t) / 1.5);
      if ((P.k -= dt) <= 0) {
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
          if (Math.abs(q.y - P.p.y) < 1.2 && Math.hypot(q.x - P.p.x, q.z - P.p.z) < P.r + 0.3) { this.damage(d, 6, null, P.src); this.ignite(d, 3); }
        }
      }
    }
    for (const d of this.burning) {
      d.burnT -= dt;
      if (d.burnT <= 0 || !d.root.visible || (!d.alive && d.burnT < -0.1)) { this.burning.delete(d); continue; }
      if (d.alive) { d._bk = (d._bk || 0) + dt; if (d._bk >= 0.25) { d._bk = 0; this.damage(d, 5, null, 'burn'); } }
      if (Math.random() < dt * 22) {   // 몸에서 피어오르는 불
        d.chest(_c); _c.x += (Math.random() - 0.5) * 0.4; _c.y += (Math.random() - 0.7) * 0.9; _c.z += (Math.random() - 0.5) * 0.4;
        effects.emit(_c, { vel: [0, 1.5 + Math.random(), 0], life: 0.45 + Math.random() * 0.25, size: [0.35, 0.1], tex: 'fire', additive: true, color: COLORS[(Math.random() * 4) | 0], opacity: 0.85, drag: 1, gravity: -1.2 });
        if (Math.random() < 0.2) effects.emit(_c, { vel: [0, 1.4, 0], life: 1.6, size: [0.3, 1.6], tex: 'smoke', color: 0x1e1c1a, opacity: 0.35, drag: 0.6 });
      }
    }
  }
  clear() { this.patches.length = 0; for (const d of this.burning) d.burnT = 0; this.burning.clear(); }
}
