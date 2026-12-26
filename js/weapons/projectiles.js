// 유탄: 포물선으로 날아가 처음 닿는 곳에서 폭발 (무장 거리 안에서 닿으면 불발 — 튕겨서 떨어짐)
//   proj.sticky: 맞은 자리(적 몸 · 차량 포함)에 붙어서 그 초 뒤에 폭발 · proj.prox: 적 위·아래로 이만큼(m) 안을 지나면 근접 신관으로 폭발
//   onExplode(type, pos, info) — info: { dummy 직격한 적, vehicle 직격한 차량, dir 날아온 방향, prox 근접 신관 }
//   자탄(bomblets): 집속탄 로켓이 터지면 옆으로 흩뿌리는 작은 폭탄 → 땅에 닿으면 폭발
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';
import { WEAPONS } from './config.js';
import { LITE } from '../settings.js';
import { markOf } from './laserGuide.js';

const G = 9.81, G_NEAR = (P) => P.guide.v * 1.05;   // 한 걸음 안에 목표가 들어오면 닿은 것으로 봄
const _w = new THREE.Vector3(), _f = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _rc = new THREE.Raycaster();

export class Projectiles {
  constructor(scene, physics, effects, audio) {
    this.scene = scene; this.physics = physics; this.effects = effects; this.audio = audio;
    this.list = [];
    // 40mm 탄: 황동 몸통 + 회색 탄두 (작아서 한 덩어리)
    const g = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: 0xb08a48, metalness: 0.8, roughness: 0.35 });
    const head = new THREE.MeshStandardMaterial({ color: 0x5a5f52, metalness: 0.4, roughness: 0.5 });
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 12), brass); a.rotation.x = Math.PI / 2; a.position.z = 0.02; g.add(a);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.02, 0.05, 12), head); b.rotation.x = Math.PI / 2; b.position.z = -0.03; g.add(b);
    this.proto = g;
    // 로켓: 올리브 몸통 + 원뿔 탄두 + 뒤 날개, 꽁무니 불꽃
    const r = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: 0x46503a, metalness: 0.3, roughness: 0.6 });
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 14), body); c1.rotation.x = Math.PI / 2; c1.position.z = -0.05; r.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 14), body); c2.rotation.x = -Math.PI / 2; c2.position.z = -0.18; r.add(c2);
    const c3 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.5, roughness: 0.5 })); c3.rotation.x = Math.PI / 2; c3.position.z = 0.12; r.add(c3);
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.3, 10), glowM); fl.rotation.x = Math.PI / 2; fl.position.z = 0.38; r.add(fl);
    this.rocketProto = r;
    // 유도 미사일: 회백색 몸통 + 유리 탐색기 + 붉은 띠 + 십자 날개 · 불꽃(fl)은 모터가 켜진 뒤에
    const q = new THREE.Group(), pale = new THREE.MeshStandardMaterial({ color: 0xa9a79c, metalness: 0.35, roughness: 0.45 }), dark = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.6, roughness: 0.45 });
    const cz = (r1, r2, l, z, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 14), m); c.rotation.x = -Math.PI / 2; c.position.z = z; q.add(c); };   // r1: 앞쪽 반지름
    cz(0.036, 0.036, 0.44, 0.02, pale); cz(0.025, 0.036, 0.03, -0.215, dark); cz(0.0365, 0.0365, 0.014, -0.14, new THREE.MeshStandardMaterial({ color: 0x9c2a1a, roughness: 0.5 })); cz(0.036, 0.028, 0.03, 0.255, dark);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), new THREE.MeshStandardMaterial({ color: 0x5a2812, metalness: 0.5, roughness: 0.08 })); eye.position.z = -0.23; q.add(eye);
    for (let i = 0; i < 4; i++) for (const [z, w, l] of [[0.2, 0.075, 0.09], [-0.03, 0.045, 0.06]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.004, l), dark), a = Math.PI / 4 + i * Math.PI / 2; f.position.set(Math.cos(a) * (0.034 + w / 2), Math.sin(a) * (0.034 + w / 2), z); f.rotation.z = a; q.add(f); }
    const gl = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), q1 = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.34, 10), gl(0xfff2d8, 0.95)), q2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.72, 12), gl(0xff8636, 0.5)); q1.rotation.x = q2.rotation.x = Math.PI / 2; q1.position.z = 0.44; q2.position.z = 0.62; const qf = new THREE.Group(); qf.name = 'fl'; qf.visible = false; qf.add(q1, q2); q.add(qf);
    this.missileProto = q;
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0x8a7a3a, metalness: 0.5, roughness: 0.5 }));
    this.bombletProto = bm;
    this.bomblets = [];
  }
  // 집속탄: 날아온 방향의 옆으로 n 개를 퍼뜨림 (spread m 안팎) · 0.4~0.9초 안에 떨어져 터짐
  scatter(pos, dir, B) {
    const fx = dir.x, fz = dir.z, l = Math.hypot(fx, fz) || 1, sx = -fz / l, sz = fx / l;
    for (let i = 0; i < B.n; i++) {
      const u = (i / (B.n - 1)) * 2 - 1, lat = u * B.spread * (0.75 + Math.random() * 0.4), fwd = (Math.random() - 0.3) * 3;
      const v = new THREE.Vector3(sx * lat * 1.6 + fx / l * fwd, 2 + Math.random() * 2.5, sz * lat * 1.6 + fz / l * fwd);
      const mesh = this.bombletProto.clone(); mesh.position.copy(pos); this.scene.add(mesh);
      this.bomblets.push({ type: B.type, p: pos.clone(), v, mesh, t: 0 });
    }
  }

  // origin: 총구 월드 좌표, vel: 초기 속도
  //   guide: 유도탄이 노리는 것 { dummy, vehicle, point } — 동료가 쏜 것은 point 만 옴
  launch(type, origin, vel, owner, guide) {
    const J = WEAPONS[type]?.proj, mesh = (J?.guide ? this.missileProto : J?.rocket ? this.rocketProto : this.proto).clone(); mesh.position.copy(origin); this.scene.add(mesh);
    this.list.push({ type, p: origin.clone(), v: vel.clone(), mesh, dist: 0, t: 0, owner, dud: false, smokeT: 0, ghost: owner === 'ghost', guide: J?.guide && guide ? { dummy: guide.dummy || null, vehicle: guide.vehicle || null, to: guide.point.clone(), find: !guide.dummy && !guide.vehicle && owner === 'ghost', v: vel.length(), trail: 0 } : null });   // ghost: 동료가 쏜 탄 (날아가는 모습만)
  }
  chasing(who) { return this.list.some(P => P.guide && !P.ghost && (P.guide.dummy === who || P.guide.vehicle === who)); }
  nearest(dummies, p, r) { let b = null, bd = r * r; for (const d of dummies?.targets || []) { if (!d.alive || d.civ || !d.root.visible) continue; const q = markOf({ dummy: d }, _w); if (!q) continue; const D = q.distanceToSquared(p); if (D < bd) { bd = D; b = d; } } return b; }
  // 유도: 관을 떠나 잠깐 미끄러지다가 모터에 불이 붙고, 목표 쪽으로 조금씩 꺾으며 가속 · 목표가 먼저 죽으면 가까운 다른 적으로
  steer(P, W, dt, dummies) {
    const J = W.proj, G = P.guide, T = G.to;
    if (G.find) { G.find = false; G.dummy = this.nearest(dummies, T, 4); }
    if ((G.dummy || G.vehicle) && !markOf(G, T)) { G.vehicle = null; G.dummy = this.nearest(dummies, T, 14); if (G.dummy) markOf(G, T); }
    if (P.t > 0.09) {
      if (!G.lit) { G.lit = true; P.mesh.getObjectByName('fl').visible = true; for (let i = 0; i < 6; i++) this.effects.emit(P.p, { tex: 'smoke', life: 0.9 + Math.random() * 0.6, size: [0.25, 1.5], opacity: 0.34, color: 0xdad6cc, drag: 3, vel: [(Math.random() - 0.5) * 3, (Math.random() - 0.3) * 2, (Math.random() - 0.5) * 3] }); }
      G.v = Math.min(J.max, G.v + J.acc * dt);
    }
    _f.copy(P.v).normalize(); _w.subVectors(T, P.p); const L = _w.length(); _w.divideScalar(L || 1);
    const a = Math.acos(Math.max(-1, Math.min(1, _f.dot(_w))));
    if (a > 1e-3 && a < 3.1) { const k = Math.min(1, J.guide.turn * dt * (1 + 14 / Math.max(2, L)) * Math.min(1, P.t / 0.14) / a), s = Math.sin(a); _f.multiplyScalar(Math.sin((1 - k) * a) / s).addScaledVector(_w, Math.sin(k * a) / s).normalize(); }
    P.v.copy(_f).multiplyScalar(G.v);
    return L;
  }
  // 근접 신관: 이번 구간(a→b)이 살아 있는 적의 바로 위·아래(가로 prox m 안, 세로 6m 안)를 지나는지
  proxHit(a, b, r, dummies) {
    const abx = b.x - a.x, abz = b.z - a.z, L2 = abx * abx + abz * abz; if (L2 < 1e-6) return null;
    for (const d of dummies.targets) {
      if (!d.alive || !d.root.visible) continue;
      const q = d.root.position, t = Math.max(0, Math.min(1, ((q.x - a.x) * abx + (q.z - a.z) * abz) / L2));
      const x = a.x + abx * t, z = a.z + abz * t, y = a.y + (b.y - a.y) * t;
      const rr = r + (d.D?.r || 0) * 0.6;
      if (Math.hypot(q.x - x, q.z - z) < rr && y - q.y > -1.5 && y - q.y < 6) return new THREE.Vector3(x, y, z);
    }
    return null;
  }

  // dummies: 표적 판정용 (몸에 맞아도 폭발), collider: 플레이어 (제외)
  update(dt, { dummies, collider, onExplode, vehicles }) {
    this.updateBomblets(dt, collider, onExplode);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const P = this.list[i], W = WEAPONS[P.type];
      P.t += dt;
      if (P.stuck) {   // 붙은 탄: 적 몸 · 차량을 따라 움직이다가 터짐
        const S = P.stuck;
        if (S.dummy && (S.dummy.alive || S.dummy.ragdoll)) P.p.copy(S.dummy.root.position).add(S.off);
        else if (S.vehicle && !S.vehicle.dead) P.p.copy(S.vehicle.pos).add(S.off);
        P.mesh.position.copy(P.p);
        if ((S.fuse -= dt) <= 0) { this.remove(i); onExplode(P.type, P.p.clone(), { dummy: S.dummy?.alive ? S.dummy : null, vehicle: S.vehicle, dir: S.dir }); }
        else if (S.fuse < 0.3 && Math.random() < 0.5) this.effects.emit(P.p, { tex: 'spark', life: 0.1, size: [0.08, 0.04], additive: true, color: 0xff4020 });
        continue;
      }
      const g = G * (W.proj.g ?? 1), n = W.proj.rocket ? 4 : 3, h = dt / n, px = P.guide && P.p.clone();
      let done = false;
      for (let k = 0; k < n && !done; k++) {
        if (P.guide && !P.dud) {
          const L = this.steer(P, W, h, dummies);
          if (L < Math.max(0.8, G_NEAR(P) * h) && P.dist > (W.proj.arm || 0) && (P.guide.dummy || P.guide.vehicle)) {   // 몸 한가운데에 닿음 → 직격
            const at = P.guide.to.clone(), { dummy, vehicle } = P.guide, dir = P.v.clone().normalize(); this.remove(i); done = true; if (!P.ghost) onExplode(P.type, at.addScaledVector(dir, -0.2), { dummy, vehicle, dir }); break;
          }
        }
        const np = P.p.clone().addScaledVector(P.v, h); np.y -= 0.5 * g * h * h;
        P.v.y -= g * h;
        _d.subVectors(np, P.p); const len = _d.length(); if (len < 1e-6) continue; _d.divideScalar(len);
        const wh = this.physics.ray(P.p, _d, len, collider, PLAYER_QUERY);
        let hit = wh ? { toi: wh.toi, point: new THREE.Vector3(wh.point.x, wh.point.y, wh.point.z), normal: wh.normal, collider: wh.collider } : null;
        if (dummies && !P.dud) {
          _rc.set(P.p, _d); _rc.far = len;
          const dh = _rc.intersectObjects(dummies.hitAll, false).find(x => { const d = x.object.userData.dummy; return d.alive && d.root.visible; });
          if (dh && (!hit || dh.distance < hit.toi)) hit = { toi: dh.distance, point: dh.point.clone(), normal: _n.copy(_d).negate().clone(), dummy: dh.object.userData.dummy };
        }
        if (hit && P.ghost) { this.remove(i); done = true; break; }   // 동료 탄: 닿으면 조용히 사라짐 (폭발은 쏜 사람이 알려 줌)
        if (hit) {
          P.dist += hit.toi;
          if (P.dist < (W.proj.arm || 0) && !P.dud) {
            // 불발: 무장 전에 닿음 → 둔탁하게 튕겨 떨어지고 곧 사라짐
            P.dud = true; this.audio.bounce?.();
            const nn = new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z);
            P.v.reflect(nn).multiplyScalar(0.25); P.p.copy(hit.point).addScaledVector(nn, 0.03);
            if (hit.dummy) hit.dummy.hit(25, { dir: _d.clone(), force: 1.2, point: hit.point });
            continue;
          }
          if (P.dud) { if (P.t > 0.4) { done = true; this.remove(i); } else { P.v.multiplyScalar(0.3); } break; }
          // 표면에서 살짝 띄워 폭발 (벽 속에서 터지지 않게)
          const at = hit.point.clone().addScaledVector(_d, -0.15);
          const veh = !hit.dummy && hit.collider && vehicles?.fromCollider(hit.collider);
          if (W.proj.sticky) {   // 점착: 그 자리에 붙음
            const base = hit.dummy ? hit.dummy.root.position : veh ? veh.pos : null;
            P.stuck = { fuse: W.proj.sticky, dummy: hit.dummy || null, vehicle: veh && !veh.dead ? veh : null, off: base ? at.clone().sub(base) : null, dir: _d.clone() };
            P.p.copy(at); P.mesh.position.copy(at); this.audio.bounce?.(); done = true;
            break;
          }
          this.remove(i); onExplode(P.type, at, { dummy: hit.dummy || null, vehicle: veh && !veh.dead ? veh : null, dir: _d.clone() }); done = true;
          break;
        }
        if (W.proj.prox && dummies && !P.dud && !P.ghost && P.dist > (W.proj.arm || 0)) {   // 근접 신관: 적 바로 위·아래를 지나면 그 자리에서
          const q = this.proxHit(P.p, np, W.proj.prox, dummies);
          if (q) { this.remove(i); onExplode(P.type, q, { dir: _d.clone(), prox: true }); done = true; break; }
        }
        P.dist += len; P.p.copy(np);
      }
      if (done) continue;
      if (P.guide && !P.ghost && !P.dud && P.t > 7) { this.remove(i); onExplode(P.type, P.p.clone(), { dir: P.v.clone().normalize() }); continue; }   // 끝내 못 닿으면 스스로 터짐
      if (P.t > 9 || P.p.y < -60) { this.remove(i); continue; }
      P.mesh.position.copy(P.p);
      P.mesh.lookAt(_n.copy(P.p).sub(P.v));
      if (P.guide && !P.dud) { P.mesh.rotateZ(P.t * 7); this.trail(P, px); continue; }
      if (!P.dud && (P.smokeT -= dt) <= 0) {
        if (W.proj.rocket) {   // 로켓: 굵고 오래 남는 연기 꼬리 + 불꽃
          P.smokeT = 0.016;
          this.effects.emit(P.p, { tex: 'smoke', life: 1.6 + Math.random() * 0.8, size: [0.15, 1.1], opacity: 0.3, color: 0xd6d2ca, drag: 1.5, vel: [(Math.random() - 0.5) * 0.4, 0.15, (Math.random() - 0.5) * 0.4] });
          this.effects.emit(P.p, { tex: 'fire', life: 0.08, size: [0.35, 0.15], additive: true, color: 0xffb060 });
        } else {
          P.smokeT = 0.03;
          this.effects.emit(P.p, { tex: 'smoke', life: 0.5, size: [0.05, 0.25], opacity: 0.12, color: 0xcfcac2, drag: 2 });
        }
      }
    }
  }
  // 유도탄 꼬리: 지나온 길을 따라 고르게 (화면이 느려도 끊기지 않게)
  trail(P, from) {
    const G = P.guide, L = from.distanceTo(P.p); if (!G.lit || L < 1e-3) return;
    this.effects.emit(_w.copy(P.v).normalize().multiplyScalar(-0.45).add(P.p), { tex: 'fire', life: 0.06, size: [0.34, 0.16], additive: true, color: 0xffb870, age: 0.2 });
    const step = LITE ? 1.3 : 0.75; G.trail += L; const n = Math.min(9, Math.floor(G.trail / step)); G.trail %= step;
    for (let i = 0; i < n; i++) { _w.lerpVectors(from, P.p, (i + Math.random()) / n); this.effects.emit(_w, { tex: 'smoke', life: 1.1 + Math.random() * 0.6, size: [0.85, 2.1], opacity: 0.42, color: 0xe6e2da, age: 0.1, drag: 1.5, vel: [(Math.random() - 0.5) * 0.5, 0.12, (Math.random() - 0.5) * 0.5] }); }
  }
  updateBomblets(dt, collider, onExplode) {
    for (let i = this.bomblets.length - 1; i >= 0; i--) {
      const B = this.bomblets[i]; B.t += dt;
      const np = B.p.clone().addScaledVector(B.v, dt); B.v.y -= G * dt;
      _d.subVectors(np, B.p); const len = _d.length();
      const h = len > 1e-6 && this.physics.ray(B.p, _d.divideScalar(len), len, collider, PLAYER_QUERY);
      if (h || B.t > 2.5) {
        const at = h ? new THREE.Vector3(h.point.x, h.point.y + 0.1, h.point.z) : B.p.clone();
        this.scene.remove(B.mesh); this.bomblets.splice(i, 1); onExplode(B.type, at, {}); continue;
      }
      B.p.copy(np); B.mesh.position.copy(np); B.mesh.rotation.x += dt * 12; B.mesh.rotation.z += dt * 7;
    }
  }
  remove(i) { const P = this.list[i]; this.scene.remove(P.mesh); this.list.splice(i, 1); }
  // 동료 탄이 터졌다는 소식: 6m 안 가장 가까운 유령 탄을 치움
  popGhost(type, p) {
    let bi = -1, bd = WEAPONS[type]?.proj?.guide ? 3600 : 36;   // 유도탄은 두 화면에서 가는 길이 조금 달라 넓게 찾음
    for (let i = 0; i < this.list.length; i++) { const P = this.list[i]; if (!P.ghost || P.type !== type) continue; const d = P.p.distanceToSquared(p); if (d < bd) { bd = d; bi = i; } }
    if (bi >= 0) this.remove(bi);
  }
  clear() { for (let i = this.list.length - 1; i >= 0; i--) this.remove(i); for (const B of this.bomblets) this.scene.remove(B.mesh); this.bomblets = []; }
}
