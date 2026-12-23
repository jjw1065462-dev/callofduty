// 열고 닫히는 문 (급습 작전 실내 맵)
//   문짝 = 경첩을 축으로 도는 키네마틱 물리 판 → 총알 · 수류탄 · 래그돌이 부딪힘
//   열기: 누르는 사람 반대쪽으로 열림 · 살짝 열기(누르고 있는 동안 조금씩) · 발로 차기(빠르게 열리며 큰 소리, 잠긴 문은 부서질 때까지)
//   사람이 문짝 길에 서 있으면 그 자리에서 멈춤
import * as THREE from 'three';
import { R } from '../physics.js';

const MAXA = 1.75;   // 최대 열림 (약 100°)
const T = 0.045;     // 문짝 두께
const Y = new THREE.Vector3(0, 1, 0);

export class Doors {
  constructor(scene, physics, { rand = Math.random } = {}) {
    this.scene = scene; this.physics = physics; this.rand = rand;
    this.list = []; this.byHandle = new Map(); this.moving = new Set();
    this.blockers = [];   // 문짝을 막는 사람들: () => [{ x, y, z, r }] (플레이어 · 나중에 적 · 민간인)
    this.onNoise = null; this.onSound = null;
    this.mats = {
      wood: new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.62 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x5e676d, roughness: 0.5, metalness: 0.45 }),
      frame: new THREE.MeshStandardMaterial({ color: 0x9ea4a8, roughness: 0.35, metalness: 0.75 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x7d929e, transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false }),
      handle: new THREE.MeshStandardMaterial({ color: 0xb8bcbf, roughness: 0.25, metalness: 0.9 }),
      broken: new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9 }),
    };
    this.geo = new Map();
  }

  // hinge: [x, z] 경첩 · dir: [dx, dz] 닫혔을 때 경첩에서 문 끝 방향 · w 폭 · h 높이 · y 바닥 높이
  add({ hinge, dir, w, h, y, mat = 'wood', locked = false, ext = false }) {
    const base = Math.atan2(-dir[1], dir[0]);   // 문짝 로컬 +x 가 dir 을 향하는 회전
    const d = { id: this.list.length, hx: hinge[0], hz: hinge[1], ux: dir[0], uz: dir[1], w, h, y, mat, locked, ext, base, a: 0, target: 0, speed: 0, broken: false, kickHits: 0, pair: null };
    // 모양: 경첩 원점 그룹 → 문짝 (+ 손잡이 · 유리문은 알루미늄 틀)
    const g = new THREE.Group(); g.position.set(d.hx, y, d.hz); g.rotation.y = base;
    const leaf = new THREE.Group(); g.add(leaf);
    const geo = (key, make) => { if (!this.geo.has(key)) this.geo.set(key, make()); return this.geo.get(key); };
    const add = (gg, m, x, yy, z) => { const o = new THREE.Mesh(gg, m); o.position.set(x, yy, z); o.castShadow = m !== this.mats.glass; o.receiveShadow = true; leaf.add(o); return o; };
    if (mat === 'glass') {
      const k = w.toFixed(2) + ':' + h.toFixed(2);
      for (const e of [-1, 1]) add(geo('gs' + k, () => new THREE.BoxGeometry(0.06, h, T + 0.02)), this.mats.frame, w / 2 + e * (w / 2 - 0.03), h / 2, 0);
      add(geo('gt' + k, () => new THREE.BoxGeometry(w, 0.1, T + 0.02)), this.mats.frame, w / 2, h - 0.05, 0);
      add(geo('gb' + k, () => new THREE.BoxGeometry(w, 0.22, T + 0.02)), this.mats.frame, w / 2, 0.11, 0);
      add(geo('gg' + k, () => new THREE.BoxGeometry(w - 0.12, h - 0.32, 0.012)), this.mats.glass, w / 2, h / 2 + 0.06, 0);
      for (const s of [-1, 1]) add(geo('gh', () => new THREE.BoxGeometry(0.025, 0.7, 0.025)), this.mats.handle, w - 0.12, 1.05, s * 0.06);
    } else {
      d.leafMesh = add(geo('l' + w.toFixed(2) + ':' + h.toFixed(2), () => new THREE.BoxGeometry(w, h, T)), this.mats[mat], w / 2, h / 2, 0);
      for (const s of [-1, 1]) {
        add(geo('hb', () => new THREE.BoxGeometry(0.06, 0.16, 0.012)), this.mats.handle, w - 0.08, 1.0, s * (T / 2 + 0.006));
        add(geo('hl', () => new THREE.BoxGeometry(0.13, 0.022, 0.03)), this.mats.handle, w - 0.13, 1.02, s * (T / 2 + 0.03));
      }
      if (mat === 'metal') add(geo('kp' + w.toFixed(2), () => new THREE.BoxGeometry(w - 0.1, 0.25, T + 0.006)), this.mats.frame, w / 2, 0.16, 0);
    }
    g.userData.dyn = true;   // 정적 배치 합치기에서 빼기 (움직이는 문짝)
    this.scene.add(g); d.g = g;
    // 물리: 경첩에 원점을 둔 키네마틱 몸체 + 문짝 크기 상자
    const body = this.physics.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(d.hx, y, d.hz));
    const col = this.physics.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, T / 2).setTranslation(w / 2, h / 2, 0), body);
    d.body = body; d.col = col;
    this.byHandle.set(col.handle, d);
    this.pose(d);
    this.list.push(d);
    return d;
  }
  finish() { for (const d of this.list) d.g.updateMatrixWorld(true); }

  pose(d) {
    const yaw = d.base + d.a;
    d.g.rotation.y = yaw;
    const q = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
    d.body.setNextKinematicRotation(q);
    d.body.setNextKinematicTranslation({ x: d.hx, y: d.y, z: d.hz });
  }
  // 문 끝(손잡이 쪽) 방향 — 각도 a 일 때
  tip(d, a = d.a) { const yaw = d.base + a; return [Math.cos(yaw), -Math.sin(yaw)]; }
  // 닫힌 문의 법선 (a 가 + 로 커지면 문 끝이 이쪽으로 감)
  normal(d) { return [d.uz, -d.ux]; }
  center(d) { const [tx, tz] = this.tip(d, 0); return new THREE.Vector3(d.hx + tx * d.w / 2, d.y + 1.0, d.hz + tz * d.w / 2); }
  // p 쪽에서 밀면 열리는 방향 (+1 / -1): p 반대쪽으로
  awaySign(d, p) { const [nx, nz] = this.normal(d); const s = (p.x - d.hx) * nx + (p.z - d.hz) * nz; return s >= 0 ? -1 : 1; }

  // 사람이 문짝(각도 a) 위에 있는지
  blocked(d, a) {
    const [tx, tz] = this.tip(d, a);
    for (const f of this.blockers) for (const p of f()) {
      if (Math.abs(p.y - (d.y + 1)) > 1.6) continue;
      const px = p.x - d.hx, pz = p.z - d.hz, t = Math.max(0, Math.min(d.w, px * tx + pz * tz));
      const dx = px - tx * t, dz = pz - tz * t;
      if (dx * dx + dz * dz < (p.r + T) * (p.r + T)) return true;
    }
    return false;
  }

  // ───── 조작 ─────
  // 열기/닫기 전환. from: 조작하는 사람 위치
  toggle(d, from) {
    if (d.broken) d.locked = false;
    if (Math.abs(d.a) < 0.05 && d.locked) { this.sound('locked', d); return 'locked'; }
    if (Math.abs(d.a) > 0.3 && Math.abs(d.target) > 0.3) { this.go(d, 0, 2.6); this.sound('close', d); return 'close'; }
    const s = Math.abs(d.a) > 0.05 ? Math.sign(d.a) : this.awaySign(d, from);
    this.go(d, s * MAXA, 2.4); this.sound(Math.abs(d.a) < 0.05 ? 'open' : 'swing', d); return 'open';
  }
  // 살짝 열기: 누르고 있는 동안 조금씩 (dt 마다)
  nudge(d, from, dt) {
    if (d.locked && !d.broken) { if (!d._rattle) { d._rattle = true; this.sound('locked', d); } return false; }
    const s = Math.abs(d.a) > 0.03 ? Math.sign(d.a) : this.awaySign(d, from);
    if (Math.abs(d.a) < 0.03 && !d._creak) { d._creak = true; this.sound('creak', d); }
    const na = Math.max(-MAXA, Math.min(MAXA, d.a + s * 0.55 * dt));
    if (this.blocked(d, na)) return false;
    d.a = na; d.target = na; this.pose(d); return true;
  }
  release(d) { if (d) { d._rattle = false; d._creak = false; } }
  // 발로 차기: 안 잠긴 문은 세게 열림 · 잠긴 문은 40% 확률로 부서져 열림
  kick(d, from) {
    const s = this.awaySign(d, from);
    if (d.locked && !d.broken) {
      d.kickHits++;
      if (this.rand() < 0.28 + d.kickHits * 0.14) { this.breakOpen(d); }
      else { this.sound('kickFail', d); this.noise(d, 14); d.shake = 0.25; return 'hold'; }
    }
    // 반대쪽(내 쪽)으로 열려 있던 문은 내 쪽으로 닫히지 않게 그냥 밀어 둠
    if (Math.abs(d.a) > 0.05 && Math.sign(d.a) !== s) { this.go(d, 0, 6); }
    else this.go(d, s * MAXA, 9);
    this.sound('kick', d); this.noise(d, 22);
    if (d.pair && !d.pair.broken) { d.pair.locked = false; d.pair.broken = d.broken; if (Math.abs(d.pair.a) < 0.05) this.go(d.pair, this.awaySign(d.pair, from) * MAXA, 8); }
    return d.broken ? 'break' : 'kick';
  }
  breakOpen(d) {
    d.broken = true; d.locked = false;
    if (d.leafMesh) d.leafMesh.material = d.mat === 'wood' ? this.mats.broken : d.leafMesh.material;
    this.onBreak?.(d);
  }
  go(d, target, speed) { d.target = target; d.speed = speed; this.moving.add(d); }
  sound(kind, d) { this.onSound?.(kind, d, this.center(d)); }
  noise(d, r) { this.onNoise?.(this.center(d), r); }

  update(dt) {
    for (const d of this.moving) {
      const diff = d.target - d.a;
      if (Math.abs(diff) < 1e-3) { d.a = d.target; this.pose(d); this.moving.delete(d); if (d.target === 0 && d.speed < 5) this.sound('latch', d); continue; }
      const step = Math.sign(diff) * Math.min(Math.abs(diff), d.speed * dt);
      const na = d.a + step;
      if (this.blocked(d, na)) {   // 사람에 걸림: 그 자리에서 멈춤 (세게 찬 문은 살짝 튕겨 나옴)
        if (d.speed > 5) { d.target = d.a - Math.sign(diff) * 0.12; d.speed = 2; this.sound('bump', d); }
        else { d.target = d.a; this.moving.delete(d); }
        continue;
      }
      d.a = na; this.pose(d);
    }
    // 차였는데 버틴 잠긴 문: 잠깐 흔들림
    for (const d of this.list) if (d.shake > 0) {
      d.shake -= dt; const k = Math.max(0, d.shake) * 0.06;
      d.g.position.set(d.hx + (Math.random() - 0.5) * k, d.y, d.hz + (Math.random() - 0.5) * k);
      if (d.shake <= 0) d.g.position.set(d.hx, d.y, d.hz);
    }
  }

  // 화면 가운데가 겨눈 문 (거리 maxD 안). 광선이 문짝에 안 맞으면(열린 문 · 문틀 사이) 문틀 가운데가 앞에 있는 가까운 문
  pick(origin, dir, maxD = 2.1, exclude = null) {
    const h = this.physics.ray(origin, dir, maxD, exclude);
    if (h) { const d = this.byHandle.get(h.collider.handle); if (d) return d; }
    let best = null, bd = 1.6;
    for (const d of this.list) {
      const c = this.center(d), v = c.clone().sub(origin); v.y = 0;
      const dist = v.length(); if (dist > bd || Math.abs(c.y - origin.y) > 1.5) continue;
      if (dist > 0.3 && v.normalize().dot(new THREE.Vector3(dir.x, 0, dir.z).normalize()) < 0.55) continue;
      best = d; bd = dist;
    }
    return best;
  }
  // 멀티 · 저장용 상태
  state(d) { return [d.id, Math.round(d.a * 100), d.locked ? 1 : 0, d.broken ? 1 : 0]; }
  apply([id, a100, lk, br]) { const d = this.list[id]; if (!d) return; d.locked = !!lk; if (br && !d.broken) this.breakOpen(d); this.go(d, a100 / 100, 6); }
  reset() { for (const d of this.list) { d.a = d.target = 0; d.kickHits = 0; this.pose(d); } this.moving.clear(); }
}
