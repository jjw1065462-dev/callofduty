// 유탄: 포물선으로 날아가 처음 닿는 곳에서 폭발 (무장 거리 안에서 닿으면 불발 — 튕겨서 떨어짐)
//   proj.sticky: 맞은 자리(적 몸 · 차량 포함)에 붙어서 그 초 뒤에 폭발 · proj.prox: 적 위·아래로 이만큼(m) 안을 지나면 근접 신관으로 폭발
//   onExplode(type, pos, info) — info: { dummy 직격한 적, vehicle 직격한 차량, dir 날아온 방향, prox 근접 신관 }
//   자탄(bomblets): 집속탄 로켓이 터지면 옆으로 흩뿌리는 작은 폭탄 → 땅에 닿으면 폭발
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';
import { WEAPONS } from './config.js';

const G = 9.81;
const _d = new THREE.Vector3(), _n = new THREE.Vector3(), _rc = new THREE.Raycaster();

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
  launch(type, origin, vel, owner) {
    const mesh = (WEAPONS[type]?.proj?.rocket ? this.rocketProto : this.proto).clone(); mesh.position.copy(origin); this.scene.add(mesh);
    this.list.push({ type, p: origin.clone(), v: vel.clone(), mesh, dist: 0, t: 0, owner, dud: false, smokeT: 0, ghost: owner === 'ghost' });   // ghost: 동료가 쏜 탄 (날아가는 모습만)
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
      const g = G * (W.proj.g ?? 1), n = W.proj.rocket ? 4 : 3, h = dt / n;
      let done = false;
      for (let k = 0; k < n && !done; k++) {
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
      if (P.t > 9 || P.p.y < -60) { this.remove(i); continue; }
      P.mesh.position.copy(P.p);
      P.mesh.lookAt(_n.copy(P.p).sub(P.v));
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
    let bi = -1, bd = 36;
    for (let i = 0; i < this.list.length; i++) { const P = this.list[i]; if (!P.ghost || P.type !== type) continue; const d = P.p.distanceToSquared(p); if (d < bd) { bd = d; bi = i; } }
    if (bi >= 0) this.remove(bi);
  }
  clear() { for (let i = this.list.length - 1; i >= 0; i--) this.remove(i); for (const B of this.bomblets) this.scene.remove(B.mesh); this.bomblets = []; }
}
