// 멀티 M3a: 동료 행동 연출 — 정찰 · 강습 모드 공통
//   사격: 탄 끝(최대 3줄기)만 0.08초마다 묶어 보냄 → 받은 쪽은 그 동료 아바타 총구에서 예광탄 · 총구 불꽃 · 거리 따라 줄어드는 총소리 · 맞은 곳 먼지/피
//   화염: 방향만 → 아바타 총구에서 불꽃 줄기 (적 피해 없이 모양 · 바닥 불만)
//   유탄 · 로켓: 총구 위치와 속도 → 같은 탄이 날아가는 모습 (닿으면 조용히 사라짐)
//   수류탄: 던진 위치 · 속도 · 남은 신관 → 같은 수류탄이 굴러감 (터지지 않음)
//   폭발: 진짜 폭발은 일으킨 사람만 계산(적 피해) → 위치를 알려 주면 받은 쪽은 모양 · 소리 · 흔들림 + 내 몸 피해만
//   피해 규칙은 그대로: 적 판정은 쏜 사람 (좀비 강습은 방장에게 명중을 보냄), 폭발로 내 몸이 다치는 건 내 기기에서
import * as THREE from 'three';
import { WEAPONS } from '../weapons/config.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const MUZZLE = V(0, 0.025, -0.54);   // 아바타 소총 총구 (적 병사와 같은 총)
const r2 = (x) => Math.round(x * 100) / 100;
const A3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const QUIET = new Set(['pistolSup']);

export class CoopFx {
  // o: { net(), ig(), avatars, effects, audio, camera, projectiles, grenades, fire, explode(type, pos, info), onBoom(type, pos), quiet(key) 소음기를 단 총 }
  constructor(o) { this.o = o; this.q = []; this.flushT = 0; this.t0 = 0; this.play = []; this.sent = { sh: 0, xp: 0 }; this.got = { sh: 0, xp: 0, pj: 0, gt: 0 }; }
  get on() { return !!(this.o.ig() && this.o.net()?.active); }
  send(m) { if (this.on) this.o.net().send(m); }

  // ───── 내 행동 → 보내기 ─────
  shot(key, ends, dir) {
    if (!this.on) return;
    const now = performance.now(); if (!this.q.length) this.t0 = now;
    const dt = Math.min(250, Math.round(now - this.t0));
    if (!ends) this.q.push([key, dt, null, [r2(dir.x), r2(dir.y), r2(dir.z)]]);   // 화염
    else this.q.push([key, dt, ends.map(([e, f]) => [r2(e.x), r2(e.y), r2(e.z), f])]);
    this.sent.sh++;
  }
  launch(type, o, v, g) { this.send({ k: 'pj', w: type, o: A3(o), v: A3(v), ...(g ? { g: A3(g.point) } : {}) }); }   // g: 유도탄이 노리는 자리
  thrown(type, o, v, fuse) { this.send({ k: 'gt', w: type, o: A3(o), v: A3(v), f: r2(fuse) }); }
  boom(type, p, dir) { if (!this.on) return; this.sent.xp++; this.send({ k: 'xp', w: type, p: A3(p), ...(dir ? { d: A3(dir) } : {}) }); }   // d: 원뿔 폭발(대전차 고폭탄 · 폭파 말뚝)이 뻗는 쪽
  flush() { if (!this.q.length) return; const s = this.q; this.q = []; this.send({ k: 'sh', s }); }

  // ───── 받기 ─────
  onMsg(m) {
    switch (m.k) {
      case 'sh': if (this.on) { const now = performance.now(); for (const e of m.s || []) this.play.push({ at: now + (e[1] | 0), from: m.from, e }); } return true;
      case 'pj': if (this.on && WEAPONS[m.w]) { this.got.pj++; this.o.projectiles.launch(m.w, V(...m.o), V(...m.v), 'ghost', m.g ? { point: V(...m.g) } : null); this.sound(m.w, V(...m.o)); } return true;
      case 'gt': if (this.on && WEAPONS[m.w]) { this.got.gt++; this.o.grenades.throw(m.w, V(...m.o), V(...m.v), m.f, true); } return true;
      case 'xp': {
        if (!this.on) return true;
        this.got.xp++;
        const p = V(...m.p);
        this.o.grenades.popGhost?.(m.w, p); this.o.projectiles.popGhost?.(m.w, p);
        this.o.explode(m.w, p, { ghost: true, dir: m.d ? V(...m.d) : undefined });
        this.o.onBoom?.(m.w, p);
        return true;
      }
    }
    return false;
  }

  // ───── 매 프레임 ─────
  update(dt) {
    if (!this.on) { this.q.length = 0; this.play.length = 0; return; }
    if ((this.flushT -= dt) <= 0) { this.flushT = 0.08; this.flush(); }
    if (!this.play.length) return;
    const now = performance.now();
    for (let i = 0; i < this.play.length;) {
      const P = this.play[i];
      if (P.at > now) { i++; continue; }
      this.play.splice(i, 1);
      if (now - P.at < 1000) this.draw(P.from, P.e);
    }
  }
  muzzleOf(slot) {
    const a = this.o.avatars.list.get(slot); if (a?.spec) return this.o.camera.localToWorld(V(0.12, -0.1, -0.5));   // 이 동료의 눈으로 관전 중
    if (!a || !a.s.root.visible || !a.s.alive) return null;
    a.s.rifle.updateWorldMatrix(true, false);
    return a.s.rifle.localToWorld(a.s.handgun ? V(0, 0.028, -0.16) : MUZZLE.clone());
  }
  pan(p) {
    const c = this.o.camera, e = c.matrixWorld.elements, right = V(e[0], 0, e[2]).normalize();
    const d = V(p.x - c.position.x, 0, p.z - c.position.z); const l = d.length(); if (l < 0.5) return 0;
    return Math.max(-1, Math.min(1, d.divideScalar(l).dot(right))) * 0.8;
  }
  sound(key, p) {
    const dist = p.distanceTo(this.o.camera.position);
    const quiet = QUIET.has(key) || !!this.o.quiet?.(key);
    if (quiet && dist < 30) this.o.audio.one?.(['gun/sup1', 'gun/sup2', 'gun/sup3'], 0.6 * 8 / (8 + dist), { pan: this.pan(p) });
    else this.o.audio.enemyShot?.(quiet ? dist * 3 + 20 : dist, this.pan(p), WEAPONS[key]?.sound);
  }
  draw(slot, e) {
    const [key, , ends, fdir] = e, W = WEAPONS[key]; if (!W) return;
    const mz = (key === 'vpost' && this.o.postMuzzle?.(slot)) || this.muzzleOf(slot); if (!mz) return;   // 거치포: 동료 손이 아니라 거치포 총구
    this.got.sh++;
    const { effects } = this.o;
    if (fdir) {   // 화염 줄기 (0.1초 분량)
      const d = V(...fdir).normalize();
      this.o.fire.stream(mz, d, mz, W, 'flamer', true);
      return;
    }
    effects.emit(mz, { life: 0.05, size: [0.25, 0.45], tex: 'flash', additive: true, color: 0xffd090 });
    if (mz.distanceTo(this.o.camera.position) < 45) effects.muzzleLight?.(mz);
    for (const [x, y, z, f] of ends || []) {
      const end = V(x, y, z);
      effects.tracer(mz, end);
      if (f) { const n = mz.clone().sub(end).normalize(); effects.impact(end, n, f === 1 ? 'flesh' : 'world'); }
    }
    this.sound(key, mz);
  }
  clear() { this.q.length = 0; this.play.length = 0; }
}
