// 적 차량 (강습 작전 ① 병사): 장갑차(경장갑) · 전차(중장갑)
//   · 맞힌 곳의 장갑 단계(없음 < 경 < 일반 < 중)와 무기의 관통(pen)을 비교: 높으면 100% · 같으면 60% · 낮으면 튕김
//   · 전차는 뒤쪽(엔진 덮개)만 한 단계 낮음(일반)
//   · 몸체는 물리 충돌 상자 → 총알·수류탄이 막히고 엄폐물이 됨. 부서져도 잔해로 남음
//   · 움직임: 플레이어 쪽으로 오다가 알맞은 거리에서 멈춰 포탑을 돌려 사격. 앞이 막히면 옆으로 틀고, 오래 막히면 후진
import * as THREE from 'three';
import { R, quatY } from '../physics.js';
import { penMul, ARMOR } from '../weapons/config.js';
import { SKIN, apcSkin, enemyTankSkin } from '../assets/vehicleSkins.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// 차량 제원: armor 앞·옆 / rear 뒤, len·wid·hgt 충돌 상자(m), keep 교전 거리, gun 무장
export const VEH = {
  apc: { name: '장갑차', armor: 1, rear: 1, hp: 650, speed: 5.5, turn: 0.85, tTurn: 1.8, len: 6.8, wid: 2.8, hgt: 2.5, keep: [24, 46], sight: 95, gun: 'mg', score: 4 },
  tank: { name: '전차', armor: 3, rear: 2, hp: 950, speed: 3.4, turn: 0.5, tTurn: 0.62, len: 7.4, wid: 3.5, hgt: 2.4, keep: [32, 62], sight: 130, gun: 'cannon', score: 8 },
};

// ───── 모형 (기본 도형 · 차량마다 재질을 따로 만들어 부서지면 검게 탐) ─────
function kit() {
  const mats = [];
  const M = (color, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.32, ...o }); mats.push(m); return m; };
  const add = (p, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  const box = (p, w, h, d, m, x, y, z, rx, ry, rz) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
  const cyl = (p, r0, r1, h, m, x, y, z, rx, ry, rz, seg = 14) => add(p, new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, rx, ry, rz);
  return { mats, M, box, cyl };
}

// 전차: 앞 = +z. 궤도 · 보기륜 · 옆 치마 · 경사 앞판 · 엔진 덮개 · 포탑(주포 · 포방패 · 전차장 해치 · 기관총 · 연막탄 발사기)
function tankModel() {
  if (SKIN.ready) return enemyTankSkin();
  const K = kit(), { box, cyl, M } = K, g = new THREE.Group();
  const hull = M(0x4d5541), dark = M(0x23261f, { roughness: 0.9 }), track = M(0x1b1c1a, { roughness: 0.95, metalness: 0.4 }), steel = M(0x5f6656), grill = M(0x2a2e27);
  box(g, 2.5, 0.85, 6.6, hull, 0, 0.95, 0);                          // 차체 아래
  box(g, 3.5, 0.42, 6.9, hull, 0, 1.58, -0.05);                      // 차체 위 (궤도 위로 넓게)
  box(g, 3.4, 0.12, 1.5, hull, 0, 1.2, 3.55, -0.55);                 // 경사 앞판
  box(g, 3.0, 0.5, 0.4, dark, 0, 0.9, 3.45, -0.3);
  for (const sx of [-1, 1]) {
    box(g, 0.62, 0.95, 7.1, track, sx * 1.48, 0.5, 0);               // 궤도
    for (let i = 0; i < 7; i++) cyl(g, 0.36, 0.36, 0.5, steel, sx * 1.42, 0.42, -2.8 + i * 0.93, 0, 0, Math.PI / 2, 16);   // 보기륜
    cyl(g, 0.3, 0.3, 0.5, steel, sx * 1.42, 0.62, 3.35, 0, 0, Math.PI / 2, 12); cyl(g, 0.3, 0.3, 0.5, steel, sx * 1.42, 0.62, -3.35, 0, 0, Math.PI / 2, 12);
    box(g, 0.08, 0.55, 6.5, hull, sx * 1.79, 1.1, 0.1);              // 옆 치마
    box(g, 0.5, 0.3, 0.6, dark, sx * 1.3, 1.95, -2.6);                // 공구함
  }
  box(g, 2.6, 0.08, 1.8, grill, 0, 1.82, -2.55);                      // 엔진 덮개 (약점)
  for (let i = 0; i < 7; i++) box(g, 2.4, 0.05, 0.06, dark, 0, 1.87, -3.3 + i * 0.25);
  cyl(g, 0.09, 0.09, 0.5, dark, 1.0, 1.5, -3.55, Math.PI / 2, 0, 0);   // 배기구
  // 포탑
  const turret = new THREE.Group(); turret.position.set(0, 1.8, 0.2); g.add(turret);
  box(turret, 2.5, 0.72, 3.0, hull, 0, 0.36, -0.1);
  box(turret, 2.1, 0.5, 0.9, hull, 0, 0.3, 1.55, 0.35, 0, 0);
  box(turret, 1.8, 0.45, 0.9, hull, 0, 0.3, -1.95);                    // 뒤 바구니
  cyl(turret, 0.36, 0.38, 0.28, hull, 0.65, 0.86, -0.3);               // 전차장 해치
  box(turret, 0.08, 0.2, 0.5, dark, 0.65, 1.07, -0.3);
  cyl(turret, 0.012, 0.012, 2.2, dark, -0.9, 1.6, -1.2);               // 안테나
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) cyl(turret, 0.06, 0.06, 0.28, dark, sx * 1.05, 0.55 + i * 0.1, 1.05, Math.PI / 2 - 0.5, 0, 0, 8);   // 연막탄 발사기
  const gun = new THREE.Group(); gun.position.set(0, 0.38, 1.6); turret.add(gun);
  box(gun, 0.75, 0.55, 0.5, hull, 0, 0, 0.1);                           // 포방패
  const barrel = new THREE.Group(); gun.add(barrel);
  cyl(barrel, 0.1, 0.12, 4.6, steel, 0, 0, 2.6, Math.PI / 2, 0, 0, 14);
  cyl(barrel, 0.16, 0.16, 0.7, steel, 0, 0, 2.0, Math.PI / 2, 0, 0, 14);   // 배연기
  cyl(barrel, 0.14, 0.14, 0.35, dark, 0, 0, 4.95, Math.PI / 2, 0, 0, 12);  // 포구 제퇴기
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, 5.2); barrel.add(muzzle);
  const mg = cyl(turret, 0.03, 0.03, 0.9, dark, 0.65, 1.15, 0.1, Math.PI / 2, 0, 0, 6); void mg;
  return { g, turret, gun, barrel, muzzle, mats: K.mats, wheels: [] };
}

// 장갑차 (8륜): 앞 = +z. 각진 차체 · 바퀴 8개 · 작은 포탑(기관포) · 뒷문 · 전조등
function apcModel() {
  if (SKIN.fac) return apcSkin();
  const K = kit(), { box, cyl, M } = K, g = new THREE.Group();
  const hull = M(0x6c6a55), dark = M(0x262622, { roughness: 0.9 }), tire = M(0x1a1a18, { roughness: 0.95, metalness: 0.1 }), steel = M(0x75735f);
  box(g, 2.6, 1.05, 6.4, hull, 0, 1.2, 0);
  box(g, 2.45, 0.6, 5.4, hull, 0, 2.0, -0.35);
  box(g, 2.5, 0.12, 1.6, hull, 0, 1.55, 3.3, -0.62);                    // 경사 앞판
  box(g, 2.5, 0.12, 1.0, hull, 0, 2.12, 2.42, -0.25);
  box(g, 2.0, 1.0, 0.08, dark, 0, 1.6, -3.22);                           // 뒷문
  for (const sx of [-1, 1]) {
    box(g, 0.16, 0.12, 0.2, M(0xfff1c0, { emissive: 0xffe9a0, emissiveIntensity: 0.6 }), sx * 0.9, 1.55, 3.82);   // 전조등
    box(g, 0.06, 0.4, 5.6, steel, sx * 1.31, 1.45, 0);
    box(g, 0.5, 0.35, 0.9, dark, sx * 1.1, 2.4, -2.3);                   // 수납함
  }
  const wheels = [];
  for (const sx of [-1, 1]) for (const z of [-2.35, -0.95, 1.0, 2.4]) {
    const w = cyl(g, 0.56, 0.56, 0.42, tire, sx * 1.38, 0.56, z, 0, 0, Math.PI / 2, 18); wheels.push(w);
    cyl(g, 0.3, 0.3, 0.44, steel, sx * 1.39, 0.56, z, 0, 0, Math.PI / 2, 10);
  }
  const turret = new THREE.Group(); turret.position.set(0, 2.3, 0.6); g.add(turret);
  box(turret, 1.3, 0.5, 1.5, hull, 0, 0.25, 0);
  box(turret, 1.0, 0.3, 0.6, hull, 0, 0.2, 0.95, 0.4, 0, 0);
  cyl(turret, 0.012, 0.012, 1.8, dark, -0.5, 1.2, -0.6);
  const gun = new THREE.Group(); gun.position.set(0, 0.25, 0.9); turret.add(gun);
  const barrel = new THREE.Group(); gun.add(barrel);
  cyl(barrel, 0.06, 0.06, 1.9, steel, 0, 0, 0.95, Math.PI / 2, 0, 0, 10);
  cyl(barrel, 0.09, 0.09, 0.3, dark, 0, 0, 1.85, Math.PI / 2, 0, 0, 10);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, 2.05); barrel.add(muzzle);
  return { g, turret, gun, barrel, muzzle, mats: K.mats, wheels };
}

export class Vehicles {
  // ctx: { scene, physics, effects, audio, player, camera, hud, stats, explode(type, pos), hurt(dmg, from), inPlay(x, z) }
  constructor(ctx) {
    this.c = ctx; this.list = []; this.byHandle = new Map();
    this.root = new THREE.Group(); ctx.scene.add(this.root);
    this.tmp = V3(); this.tq = new THREE.Quaternion(); this.bounceT = 0;
    this.onKill = null;   // (v) => 처치 보상 · 무전
  }
  clear() {
    for (const v of this.list) { if (v.col) this.c.physics.world.removeCollider(v.col, false); }
    this.list = []; this.byHandle.clear(); this.root.clear();
  }
  alive(kind) { return this.list.filter(v => !v.dead && (!kind || v.kind === kind)).length; }

  // 그 자리에 차량이 들어갈 수 있는지 (둘레 · 바닥)
  fits(p, yaw, kind) {
    const D = VEH[kind], { physics } = this.c;
    const fwd = V3(Math.sin(yaw), 0, Math.cos(yaw)), side = V3(fwd.z, 0, -fwd.x);
    const o = V3(p.x, p.y + 1.2, p.z);
    for (const [d, L] of [[fwd, D.len / 2 + 0.6], [fwd.clone().negate(), D.len / 2 + 0.6], [side, D.wid / 2 + 0.5], [side.clone().negate(), D.wid / 2 + 0.5]]) {
      if (physics.ray(o, d, L)) return false;
    }
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const q = o.clone().addScaledVector(fwd, a * D.len * 0.4).addScaledVector(side, b * D.wid * 0.4);
      const h = physics.ray(q, V3(0, -1, 0), 2.6); if (!h || Math.abs(h.point.y - p.y) > 0.7) return false;
    }
    return true;
  }

  spawn(kind, p, yaw, { idle = false } = {}) {
    const D = VEH[kind], m = kind === 'tank' ? tankModel() : apcModel();
    m.g.position.copy(p); m.g.rotation.y = yaw; this.root.add(m.g);
    const col = this.c.physics.world.createCollider(R.ColliderDesc.cuboid(D.wid / 2, D.hgt / 2, D.len / 2).setTranslation(p.x, p.y + D.hgt / 2 + 0.05, p.z).setRotation(quatY(yaw)));
    const v = { kind, D, m, col, pos: p.clone(), yaw, tYaw: 0, gPitch: 0, hp: D.hp, dead: false, idle, aiT: 0, goal: null, throttle: 0, stuck: 0, rev: 0, steer: 0,
      reload: rnd(2.5, 4.5), lock: 0, burst: 0, burstT: 0, seen: 0, rumbleT: 0, burn: 0, wreckT: 0, dropped: false, kick: 0, pitch: 0, roll: 0 };
    this.list.push(v); this.byHandle.set(col.handle, v);
    return v;
  }
  // 물리 광선이 맞힌 콜라이더가 차량이면 그 차량
  fromCollider(col) { return col ? this.byHandle.get(col.handle) || null : null; }

  // 맞힌 자리(월드)의 장갑 단계: 뒤쪽 1/4 은 rear
  armorAt(v, point) {
    const l = this.local(v, point);
    return l.z < -v.D.len * 0.28 ? v.D.rear : v.D.armor;
  }
  local(v, p) {
    const dx = p.x - v.pos.x, dz = p.z - v.pos.z, c = Math.cos(-v.yaw), s = Math.sin(-v.yaw);
    return { x: dx * c + dz * s, y: p.y - v.pos.y, z: -dx * s + dz * c };
  }
  // 총알 · 직격: 장갑과 관통 비교 → 실제 피해. 반환 { mul, armor } (mul 0 = 튕김)
  hit(v, dmg, pen, point, dir = null) {
    if (v.dead) return { mul: 0, armor: v.D.armor };
    const armor = this.armorAt(v, point), mul = penMul(pen, armor);
    const { effects, audio } = this.c;
    if (mul <= 0) {
      if (dir) effects.emit(V3(point.x, point.y, point.z), { vel: [-dir.x * 4 + rnd(-2, 2), rnd(1, 4), -dir.z * 4 + rnd(-2, 2)], life: 0.25, size: [0.25, 0.05], tex: 'spark', additive: true, gravity: 12, color: 0xffd080 });
      if ((this.bounceT || 0) <= 0) { audio.ricochet?.(); this.bounceT = 0.12; }
      return { mul: 0, armor };
    }
    this.damage(v, dmg * mul);
    v.idle = false; v.seen = Math.max(v.seen, 4);
    return { mul, armor };
  }
  // 폭발: 차체 상자 표면까지의 거리로 피해 (직격이면 거의 전부)
  blast(pos, radius, dmg, pen) {
    const out = [];
    for (const v of this.list) {
      if (v.dead) continue;
      const l = this.local(v, pos), D = v.D;
      const cx = Math.max(-D.wid / 2, Math.min(D.wid / 2, l.x)), cy = Math.max(0, Math.min(D.hgt, l.y)), cz = Math.max(-D.len / 2, Math.min(D.len / 2, l.z));
      const d = Math.hypot(l.x - cx, l.y - cy, l.z - cz);
      if (d >= radius) continue;
      const armor = cz < -D.len * 0.28 ? D.rear : D.armor, mul = penMul(pen, armor);
      if (mul <= 0) { if (d < 2) out.push({ v, mul: 0, armor }); continue; }
      this.damage(v, dmg * Math.pow(1 - d / radius, 0.6) * mul);
      v.idle = false; v.seen = Math.max(v.seen, 5);
      out.push({ v, mul, armor });
    }
    return out;
  }
  damage(v, amount) {
    if (v.dead) return;
    v.hp -= amount;
    if (v.hp <= 0) this.destroy(v);
  }
  destroy(v) {
    if (v.dead) return;
    v.dead = true; v.hp = 0; v.burn = 45;
    const { effects, audio, camera, explode, stats } = this.c, c = V3(v.pos.x, v.pos.y + v.D.hgt * 0.6, v.pos.z);
    explode('vehboom', c);
    for (let i = 0; i < 3; i++) setTimeout(() => { const q = c.clone().add(V3(rnd(-1.5, 1.5), rnd(0, 1.5), rnd(-2, 2))); effects.explosion(q, false); audio.explosion(q.distanceTo(camera.position), false); }, 250 + i * 350);
    // 검게 탐 · 포탑이 튀어 오름
    for (const m of v.m.mats) { m.color.multiplyScalar(0.22); if (m.emissive) m.emissive.setRGB(0, 0, 0); m.roughness = 1; }
    v.pop = { t: 0, vy: v.kind === 'tank' ? 7 : 5, rx: rnd(-0.6, 0.6), rz: rnd(-0.5, 0.5), spin: rnd(-2, 2) };
    stats.kills++;
    this.onKill?.(v);
  }

  update(dt, { active = true } = {}) {
    if (!this.list.length) return;
    this.bounceT = Math.max(0, (this.bounceT || 0) - dt);
    const { player, camera, physics, effects } = this.c, pp = player.position(), eye = camera.position;
    for (const v of this.list) {
      if (v.dead) { this.wreck(v, dt); continue; }
      if (!active || player.dead) { v.throttle = 0; this.place(v); continue; }
      const D = v.D, dx = pp.x - v.pos.x, dz = pp.z - v.pos.z, dist = Math.hypot(dx, dz);
      // 보임 판정 (0.25초마다): 포탑 높이에서 플레이어 눈까지 막힌 게 없으면
      v.losT = (v.losT || 0) - dt;
      if (v.losT <= 0) {
        v.losT = 0.25;
        const o = V3(v.pos.x, v.pos.y + D.hgt + 0.3, v.pos.z), d = eye.clone().sub(o), L = d.length(); d.divideScalar(L);
        const h = L < D.sight ? physics.ray(o, d, L, v.col) : true;
        v.los = !h || h.collider === player.collider || h.toi > L - 0.6;
        if (v.los && L < D.sight) { v.seen = 6; v.idle = false; v.last = pp.clone(); }
      }
      v.seen -= dt;
      // 이동 목표: 안 보이면 마지막으로 본 자리(없으면 플레이어 쪽), 보이면 교전 거리 유지
      let want = 0;
      if (!v.idle) {
        const tgt = v.seen > 0 ? pp : (v.last || pp);
        const tdist = Math.hypot(tgt.x - v.pos.x, tgt.z - v.pos.z);
        if (v.seen > 0 && v.los) want = dist > D.keep[1] ? 1 : dist < D.keep[0] ? -0.6 : 0;
        else want = tdist > 12 ? 1 : 0;
        const goalYaw = Math.atan2(tgt.x - v.pos.x, tgt.z - v.pos.z);
        v.steerYaw = goalYaw;
      }
      // 앞이 막혔는지 (차체 앞 모서리 둘 + 가운데, 무릎 높이)
      const fwd = V3(Math.sin(v.yaw), 0, Math.cos(v.yaw)), side = V3(fwd.z, 0, -fwd.x);
      if (v.rev > 0) { v.rev -= dt; want = -0.7; }
      else if (want > 0) {
        const look = D.len / 2 + 2.5 + D.speed * 0.6, base = V3(v.pos.x, v.pos.y + 0.9, v.pos.z);
        let blocked = false;
        for (const s of [-0.45, 0, 0.45]) { const o = base.clone().addScaledVector(side, s * D.wid); const h = physics.ray(o, fwd, look, v.col); if (h && h.collider !== player.collider) { blocked = true; break; } }
        // 플레이어를 밟지 않게: 바로 앞에 있으면 멈춤
        const l = this.local(v, pp); if (l.z > 0 && l.z < D.len / 2 + 3 && Math.abs(l.x) < D.wid / 2 + 1) blocked = true;
        if (blocked) {
          v.stuck += dt;
          // 좌우 45° 중 트인 쪽으로 틀기
          if (!v.sideT || (v.sideT -= dt) <= 0) {
            v.sideT = 1.2;
            const tryDir = (a) => { const d = V3(Math.sin(v.yaw + a), 0, Math.cos(v.yaw + a)); const h = physics.ray(base, d, look + 4, v.col); return h ? h.toi : 99; };
            v.dodge = tryDir(0.8) > tryDir(-0.8) ? 0.8 : -0.8;
          }
          v.steerYaw = v.yaw + v.dodge; want = 0.25;
          if (v.stuck > 2.5) { v.rev = 1.6; v.stuck = 0; }
        } else v.stuck = Math.max(0, v.stuck - dt);
      }
      // 조향 · 속도 (가속은 부드럽게)
      if (v.steerYaw != null && want !== 0) { const e = wrap(v.steerYaw - v.yaw); v.yaw += Math.max(-D.turn * dt, Math.min(D.turn * dt, e)) * (want < 0 ? -0.5 : 1); }
      v.throttle += (want - v.throttle) * Math.min(1, dt * 1.6);
      const step = v.throttle * D.speed * dt;
      if (Math.abs(step) > 1e-4) {
        const nx = v.pos.x + Math.sin(v.yaw) * step, nz = v.pos.z + Math.cos(v.yaw) * step;
        if (this.c.inPlay(nx, nz)) { v.pos.x = nx; v.pos.z = nz; } else { v.rev = 0; v.throttle = 0; }
      }
      // 바닥 높이 · 기울기 (앞뒤)
      const gy = (x, z) => { const h = physics.ray({ x, y: v.pos.y + 2.5, z }, { x: 0, y: -1, z: 0 }, 6, v.col); return h ? h.point.y : v.pos.y; };
      const hf = gy(v.pos.x + fwd.x * D.len * 0.4, v.pos.z + fwd.z * D.len * 0.4), hb = gy(v.pos.x - fwd.x * D.len * 0.4, v.pos.z - fwd.z * D.len * 0.4);
      const ty = (hf + hb) / 2; v.pos.y += (ty - v.pos.y) * Math.min(1, dt * 6);
      v.pitch += (Math.atan2(hb - hf, D.len * 0.8) - v.pitch) * Math.min(1, dt * 5);
      for (const w of v.m.wheels) w.rotation.x += step / (v.m.wr || 0.56);
      // 포탑: 플레이어 가슴을 향해 (차체 기준 각도, 속도 제한). 전차는 쏘기 직전 0.9초 동안 고정(피할 틈)
      const aim = V3(pp.x, pp.y + 1.1, pp.z);
      const tw = v.m.turret.getWorldPosition(this.tmp);
      const want_t = wrap(Math.atan2(aim.x - tw.x, aim.z - tw.z) - v.yaw), want_p = -Math.atan2(aim.y - (tw.y + 0.4), Math.hypot(aim.x - tw.x, aim.z - tw.z));
      if (v.lock <= 0 && v.seen > 0) {
        const e = wrap(want_t - v.tYaw); v.tYaw += Math.max(-D.tTurn * dt, Math.min(D.tTurn * dt, e));
        v.gPitch += (Math.max(-0.35, Math.min(0.15, want_p)) - v.gPitch) * Math.min(1, dt * 3);
      }
      const err = Math.abs(wrap(want_t - v.tYaw));
      this.place(v);
      // 사격
      v.reload -= dt;
      if (D.gun === 'cannon') this.cannon(v, dt, dist, err);
      else this.mg(v, dt, dist, err);
      // 엔진 소리
      if ((v.rumbleT -= dt) <= 0) { v.rumbleT = v.kind === 'tank' ? 0.55 : 0.45; if (dist < 70) this.c.audio.rumble?.(dist, v.kind === 'tank'); }
      if (Math.abs(v.throttle) > 0.3 && Math.random() < dt * 8) effects.emit(V3(v.pos.x - fwd.x * D.len * 0.5, v.pos.y + 0.3, v.pos.z - fwd.z * D.len * 0.5), { vel: [rnd(-0.5, 0.5), 0.6, rnd(-0.5, 0.5)], life: 1.4, size: [0.4, 1.8], tex: 'dust', color: 0x8d8576, opacity: 0.35, drag: 1.5 });
    }
  }
  place(v) {
    const D = v.D;
    v.m.g.position.copy(v.pos); v.m.g.rotation.set(0, v.yaw, 0); v.m.g.rotateX(v.pitch);
    v.m.turret.rotation.y = v.tYaw; v.m.gun.rotation.x = v.gPitch;
    v.kick = Math.max(0, v.kick - 0.016 * 4); v.m.barrel.position.z = -v.kick * 0.5;
    v.col.setTranslation({ x: v.pos.x, y: v.pos.y + D.hgt / 2 + 0.05, z: v.pos.z });
    v.col.setRotation(quatY(v.yaw));
  }
  // 전차 주포: 조준이 맞고 보이면 0.9초 고정(포구에 붉은 빛) → 발사. 포탄은 빠르게 날아가 닿은 곳에서 폭발
  cannon(v, dt, dist, err) {
    const { effects, audio, camera, physics, player } = this.c;
    if (v.lock > 0) {
      v.lock -= dt;
      const mw = v.m.muzzle.getWorldPosition(V3());
      if (Math.random() < dt * 30) effects.emit(mw, { life: 0.08, size: [0.5, 0.2], tex: 'flash', additive: true, color: 0xff4020 });
      if (v.lock <= 0) {
        v.reload = rnd(5.5, 7.5); v.kick = 1;
        const dir = V3(0, 0, 1).applyQuaternion(v.m.barrel.getWorldQuaternion(this.tq)).normalize();
        // 살짝 빗나감 (거리에 따라)
        dir.x += rnd(-1, 1) * 0.012; dir.y += rnd(-1, 1) * 0.008; dir.z += rnd(-1, 1) * 0.012; dir.normalize();
        const h = physics.ray(mw, dir, 260, v.col);
        const hp = h ? V3(h.point.x, h.point.y, h.point.z) : mw.clone().addScaledVector(dir, 260);
        const flight = mw.distanceTo(hp) / 220;
        effects.emit(mw, { life: 0.12, size: [3.5, 1], tex: 'flash', additive: true, color: 0xffc070 });
        for (let i = 0; i < 6; i++) effects.emit(mw.clone().addScaledVector(dir, rnd(0, 1.5)), { vel: [dir.x * rnd(3, 8) + rnd(-1, 1), rnd(0.3, 1.5), dir.z * rnd(3, 8) + rnd(-1, 1)], life: rnd(1.5, 2.5), size: [0.8, 3.2], tex: 'smoke', color: 0xb8b4ac, opacity: 0.4, drag: 1.8 });
        effects.tracer(mw, hp);
        audio.tankGun?.(mw.distanceTo(camera.position));
        effects.shake = Math.max(effects.shake, Math.max(0.15, 0.7 - dist / 120));
        setTimeout(() => { if (h && h.collider === player.collider) hp.y -= 0.6; this.c.explode('tankgun', hp); }, flight * 1000);
      }
      return;
    }
    if (v.reload <= 0 && v.seen > 0 && v.los && err < 0.06 && dist < v.D.sight) {
      v.lock = 0.9;
      if (!this.toldAim || performance.now() - this.toldAim > 20000) { this.toldAim = performance.now(); this.c.hud.toast('⚠ 전차가 조준 중 — 엄폐하거나 옆으로 피하세요', 1.8); }
    }
  }
  // 장갑차 기관포: 8발씩 끊어 쏨. 거리 · 움직임에 따라 명중 확률
  mg(v, dt, dist, err) {
    const { effects, audio, player, camera } = this.c;
    if (v.burst > 0) {
      v.burstT -= dt;
      if (v.burstT <= 0) {
        v.burst--; v.burstT = 0.13;
        const mw = v.m.muzzle.getWorldPosition(V3()), e = camera.position;
        const moving = Math.min(1, Math.hypot(player.vel.x, player.vel.z) / 6);
        const pHit = Math.max(0.08, Math.min(0.55, 0.6 - dist / 220 - moving * 0.18 - (player.crouched ? 0.1 : 0)));
        const hit = v.los && Math.random() < pHit;
        const to = hit ? e.clone().add(V3(rnd(-0.2, 0.2), -0.4, rnd(-0.2, 0.2))) : e.clone().add(V3(rnd(-3, 3), rnd(-1.5, 1), rnd(-3, 3)));
        effects.emit(mw, { life: 0.05, size: [0.6, 0.2], tex: 'flash', additive: true, color: 0xffc070 });
        effects.tracer(mw, to);
        audio.enemyShot(mw.distanceTo(e) * 0.7, audio.at?.(mw).pan || 0, 'mg');
        if (hit) this.c.hurt(11, v.pos);
        else if (to.distanceTo(e) < 2.5) audio.whiz?.(0);
      }
      return;
    }
    if (v.reload <= 0 && v.seen > 0 && v.los && err < 0.12 && dist < v.D.sight) { v.burst = 8; v.burstT = 0; v.reload = rnd(2.2, 3.2); }
  }
  // 잔해: 포탑이 튀었다가 떨어지고, 한동안 불타며 검은 연기
  wreck(v, dt) {
    const { effects } = this.c;
    if (v.pop && v.pop.t < 3) {
      const P = v.pop; P.t += dt;
      const t = v.m.turret, y0 = v.m.ty ?? (v.kind === 'tank' ? 1.8 : 2.3);
      P.y = (P.y ?? y0) + (P.vy -= 18 * dt) * dt;
      if (P.y < y0 - 0.2) { P.y = y0 - 0.2; P.vy = 0; P.spin = 0; }
      t.position.y = P.y; t.rotation.x = P.rx * Math.min(1, P.t * 2); t.rotation.z = P.rz * Math.min(1, P.t * 2); t.rotation.y += P.spin * dt;
    }
    if (v.burn > 0) {
      v.burn -= dt;
      if (Math.random() < dt * 14) effects.emit(V3(v.pos.x + rnd(-1, 1), v.pos.y + v.D.hgt + rnd(0, 0.5), v.pos.z + rnd(-1.5, 1.5)), { vel: [rnd(-0.4, 0.4), 2.6, rnd(-0.4, 0.4)], life: 0.7, size: [0.9, 0.3], tex: 'fire', additive: true, color: 0xff8a3a });
      if (Math.random() < dt * 6) effects.emit(V3(v.pos.x + rnd(-1, 1), v.pos.y + v.D.hgt + 1, v.pos.z + rnd(-1, 1)), { vel: [rnd(-0.5, 0.5), 3.2, rnd(-0.5, 0.5)], life: 4, size: [1.2, 5], tex: 'smokeDark', color: 0x262420, opacity: 0.6, drag: 0.5 });
    }
  }
  // 관통 부족 안내 (자주 뜨지 않게)
  bounceNote(v, pen, armor) {
    const now = performance.now(); if (this.noteT && now - this.noteT < 3500) return; this.noteT = now;
    this.c.hud.toast(`튕김! ${v.D.name}${armor < v.D.armor ? ' 뒤쪽' : ''}은 ${ARMOR[armor]} 장갑 — 지금 무기 관통 ${ARMOR[pen]} · ${ARMOR[armor]} 이상이어야 피해`, 2.2);
  }
  // 화면 표시용: 이름 · 장갑 · 남은 체력
  label(v) { return `${v.D.name} · ${ARMOR[v.D.armor]}장갑 ${Math.ceil(v.hp / v.D.hp * 100)}%`; }
}
