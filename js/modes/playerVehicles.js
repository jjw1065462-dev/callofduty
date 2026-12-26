// Volume 2: 산업혁명 — 플레이어가 모는 공수 차량 (강습 작전 스트라타젬)
//   공수 투하: 수송기가 호출 지점 위를 지나가며 뒷문으로 플랫폼을 뽑아냄 (추출 낙하산) → 잠깐 자유 낙하
//     → 주 낙하산 다발이 펴지며 천천히 내려옴(초속 약 7m) → 벌집 충격 흡수판으로 착지 · 낙하산은 옆으로 쓰러짐
//     (실제 중장비 공중 투하 방식: 추출 낙하산이 화물을 뒷문 밖으로 끌어내고, 대형 화물 낙하산 여러 개로 감속)
//   운전: 운동학 몸체 + 자체 캐릭터 컨트롤러 (턱은 넘고 벽엔 막힘) · W/S 가속·후진 · A/D 조향 · Space 손 브레이크
//   충돌: 속도에 따라 피해. 워커 · 헌터 · 병사는 그냥 치어 버림. 하이 워커부터는 차도 다침
//     · 브루저 · 차저 · 기가 워커 · 적 장갑차 · 전차 · 벽에 빠르게 박으면 (지붕 없는 차량이면) 탑승자도 다침
//     · 전차는 어디에 박아도 탑승자는 안 다치고 전차만 다침
//     · 경량 오토바이: 아주 빠르지만 약하고 장갑이 없음 · 세게 박으면 탑승자가 튕겨 나감 (fly: 래그돌로 날아가 떨어질 때 크게 다침)
//   좌석: E 타기·내리기 · T 좌석 바꾸기. 운전석 · 전차 포수는 3인칭, 나머지는 1인칭
//     승객은 자기 총을 그대로 씀 · 전술 공수 차량 뒤 중기관총 · 전차 주포 + 동축 기관총 (Q · 1 · 2 로 바꿈)
import * as THREE from 'three';
import { R, STAND_QUERY, quatY } from '../physics.js';
import { buggyModel, bikeModel, lightTankModel, platformModel, canopyModel, crewFigure } from '../assets/playerVehicles.js';
import { planeModel } from '../assets/aircraft.js';
import { SKIN, JEEP_SEATS, BIKE_SEAT } from '../assets/vehicleSkins.js';
import { riderView } from '../assets/riderView.js';
import { settings, setSetting } from '../settings.js';
import { WEAPONS } from '../weapons/config.js';
import { POST_VEH, postMethods } from './emplacement.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// 좌석: p = 앉았을 때 눈 위치 (차량 좌표, 앞 +z) · role: drive 운전 · pass 승객 · hmg 중기관총 사수 · gunner 전차 포수
const BIKE_PITCH = -0.2;   // 오토바이 1인칭: 타자마자 핸들이 아래에 보이는 각도
export const PVEH = {
  // light: 가벼움 (좀비를 치어도 다침 · 들이받는 힘 약함) · eject: 이 속도(m/s)보다 세게 박으면 탑승자가 튕겨 나감 · steerV: 빠를수록 덜 꺾이는 정도
  bike: { name: '경량 오토바이', short: '오토바이', hp: 320, armor: 0, len: 2.1, wid: 0.8, hgt: 1.15, maxF: 34, maxR: 4, acc: 14, brake: 18, wb: 1.38, steer: 0.5, steerV: 6.5, light: true, eject: 13, mass: 260, boom: 'bikeboom', open: true, chutes: 1, camD: 5.2, camH: 1.75,
    seats: [{ role: 'drive', p: BIKE_SEAT }] },
  lav: { name: '경량 공수 차량', short: '경량 차량', hp: 900, armor: 1, len: 4.5, wid: 2.05, hgt: 1.2, maxF: 24, maxR: 7, acc: 8.5, brake: 15, wb: 2.8, steer: 0.6, open: true, chutes: 3, camD: 7.5, camH: 2.2,
    seats: [{ role: 'drive', p: [-0.42, 1.58, 0.2] }, { role: 'pass', p: [0.42, 1.58, 0.2] }, { role: 'pass', p: [-0.42, 1.72, -0.88] }, { role: 'pass', p: [0.42, 1.72, -0.88] }] },
  tav: { name: '전술 공수 차량', short: '전술 차량', hp: 1100, armor: 1, len: 4.5, wid: 2.05, hgt: 1.2, maxF: 22, maxR: 7, acc: 8, brake: 15, wb: 2.8, steer: 0.6, open: true, chutes: 3, camD: 7.5, camH: 2.3,
    seats: [{ role: 'drive', p: [-0.42, 1.58, 0.2] }, { role: 'pass', p: [0.42, 1.58, 0.2] }, { role: 'pass', p: [-0.42, 1.72, -0.88] }, { role: 'hmg', p: [0.34, 2.12, -1.85] }] },
  ltank: { name: '경량 공수 전차', short: '경량 전차', hp: 2600, armor: 2, len: 5.7, wid: 2.95, hgt: 1.75, maxF: 13, maxR: 6, acc: 5, brake: 10, turn: 0.95, tracked: true, open: false, chutes: 4, camD: 10.5, camH: 3.4,
    seats: [{ role: 'drive', p: [-0.55, 2.0, 1.9] }, { role: 'gunner', p: [0.3, 2.7, -0.2] }] },
  mgpost: POST_VEH,   // 움직이지 않는 거치포 (emplacement.js)
};
const ROLE = { drive: '운전석', pass: '승객석', hmg: '중기관총 사수', gunner: '포수석', post: '사수' };
// 들이받을 때 상대 체급: 0 그냥 치임 · 1 하이 워커(차도 조금 다침) · 2~4 큰 놈 (차가 크게 다치고 튕겨 나옴)
const MASS = { soldier: 0, walker: 0, hunter: 0, high: 1, armor: 0, warrior: 1, dash: 1, bruiser: 2, charger: 3, giga: 4 };
const HEAVY_K = [0, 0, 0.55, 1.0, 1.6];
const RAG_EYE = 0.45;   // 튕겨 나갈 때 카메라 중심 (몸통 위)

export class PlayerVehicles {
  // ctx: { scene, physics, camera, effects, audio, hud, comms, dummies, zombies, vehicles(적), player, weapons, explode(type,pos), launch(type,o,v), onKill(d), crashMul() }
  constructor(ctx) {
    this.c = ctx; this.list = []; this.drops = []; this.ride = null; this.root = new THREE.Group(); ctx.scene.add(this.root);
    this.hpMul = 1; this.crashMul = 1;
    this.tmp = V();
    this.ui = this.makeUi();
  }
  makeUi() {
    const el = document.createElement('div'); el.id = 'vehHud'; el.hidden = true;
    el.innerHTML = '<div class="vh-top"><b class="vh-name"></b><span class="vh-seat"></span></div><div class="vh-bar"><i></i></div><div class="vh-row"><span class="vh-spd"></span><span class="vh-ammo"></span></div><div class="vh-help"></div>';
    document.getElementById('hud')?.appendChild(el);
    const q = (s) => el.querySelector(s);
    return { el, name: q('.vh-name'), seat: q('.vh-seat'), bar: q('.vh-bar i'), spd: q('.vh-spd'), ammo: q('.vh-ammo'), help: q('.vh-help') };
  }

  // ───── 공수 투하 호출 ─────
  call(kind, target, delay = 3.5) {
    const { physics, camera, audio, comms, hud } = this.c, D = PVEH[kind];
    const g = physics.ray({ x: target.x, y: target.y + 1.5, z: target.z }, { x: 0, y: -1, z: 0 }, 12);   // 표지기 바로 밑 땅 (지붕 X)
    const ground = g ? g.point.y : target.y, tgt = V(target.x, ground, target.z);
    // 수송기 방향: 나 → 호출 지점 (뒤에서 날아와 머리 위를 지나감)
    let dx = tgt.x - camera.position.x, dz = tgt.z - camera.position.z; const l = Math.hypot(dx, dz);
    if (l < 2) { const a = rnd(0, 6.28); dx = Math.cos(a); dz = Math.sin(a); } else { dx /= l; dz /= l; }
    const dir = V(dx, 0, dz), SPD = 62, K = 1.25, ALT = 78;
    // 뽑혀 나온 화물은 비행기 속도로 앞으로 가다가 공기 저항으로 멈춤: 총 이동 거리 ≈ SPD / K → 그만큼 앞에서 떨굼
    //   start: 뒷문(비행기 위치보다 7.5m 뒤)에서 뽑혀 나오는 자리 · release: 그 순간 비행기 위치
    const start = tgt.clone().addScaledVector(dir, -SPD / K).setY(ground + ALT), release = start.clone().addScaledVector(dir, 7.5);
    const drop = { kind, D, tgt, dir, ground, SPD, K, ALT, start, release, t: -delay, plane: null, load: null };
    this.drops.push(drop);
    hud.toast(`${D.name} 공수 투하 — 낙하 지점 아래에 있지 마세요`, 2.6);
    return drop;
  }
  planeAt(drop, t) { return drop.release.clone().addScaledVector(drop.dir, drop.SPD * t); }   // t = 투하 시각 기준
  updateDrops(dt) {
    const { effects, audio, camera } = this.c;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.t += dt;
      // 수송기: 투하 7초 전부터 9초 뒤까지 직선 비행 (조금 올라가며 빠져나감)
      if (!d.plane && d.t > -10) {
        const P = planeModel(); P.g.scale.setScalar(1.15); this.root.add(P.g); d.plane = P; audio.planeHum?.(14);
        P.ramp.rotation.x = 0;
      }
      if (d.plane) {
        const P = d.plane, p = this.planeAt(d, d.t); p.y += Math.max(0, d.t) * Math.max(0, d.t) * 0.15;
        P.g.position.copy(p); P.g.lookAt(p.clone().add(d.dir)); P.spin(dt * 3);
        P.ramp.rotation.x = -0.55 * clamp((d.t + 5) / 2, 0, 1) * (d.t > 6 ? clamp(1 - (d.t - 6) / 2, 0, 1) : 1);
        if (d.t > 14) { this.root.remove(P.g); d.plane = null; d.planeGone = true; }
      }
      if (d.t >= 0 && !d.load) this.spawnLoad(d);
      if (d.load) this.updateLoad(d, dt);
      if (d.done && d.planeGone) this.drops.splice(i, 1);
    }
  }
  spawnLoad(d) {
    const D = d.D, L = d.load = { t: 0, p: d.start.clone().setY(d.start.y + 0.2), vh: d.SPD, vy: 0, chutes: [], ext: null, sway: rnd(0, 6) };
    const plat = platformModel(D.len + 0.3, D.wid + 0.2); L.plat = plat;
    const G = new THREE.Group(); G.add(plat.g); this.root.add(G); L.g = G;
    const m = this.model(d.kind); m.g.position.y = 0.26; G.add(m.g); L.m = m;
    // 묶음 끈: 차체 위로 X자
    for (const s of [-1, 1]) for (const z of [-D.len * 0.3, D.len * 0.3]) {
      const a = V(s * D.wid / 2, 0.28, z), b = V(-s * 0.2, D.hgt + 0.25, z * 0.4), dv = b.clone().sub(a), Ln = dv.length();
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, Ln, 0.02), plat.strap); st.position.copy(a).addScaledVector(dv, 0.5); st.quaternion.setFromUnitVectors(V(0, 1, 0), dv.normalize()); plat.straps.add(st);
    }
    // 추출 낙하산 (작은 것): 뒷문 뒤에서 먼저 펴져 화물을 끌어냄
    const ext = canopyModel(4.2, 7, [0x6a6a50, 0x8a8468]); ext.g.visible = true; G.add(ext.g); L.ext = ext;
    ext.g.rotation.x = -Math.PI / 2; ext.g.position.set(0, 0.6, -D.len / 2 - 0.3); ext.g.scale.setScalar(0.3);
    const n = D.chutes;
    for (let k = 0; k < n; k++) {
      const c = canopyModel(D.chutes > 3 ? 13 : 11.5, 15 + rnd(-0.6, 0.6)); c.g.visible = false; c.g.scale.setScalar(0.05); G.add(c.g);
      const a = (k / n) * Math.PI * 2 + 0.4; c.off = V(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2); c.ph = rnd(0, 6); L.chutes.push(c);
    }
    G.position.copy(L.p); G.rotation.y = Math.atan2(d.dir.x, d.dir.z);
    this.c.audio.chuteOpen?.();
  }
  updateLoad(d, dt) {
    const L = d.load, D = d.D, { effects, audio, camera } = this.c; L.t += dt;
    if (L.landed) {   // 착지 뒤: 낙하산이 바람에 쓰러지며 사라짐
      L.after += dt;
      for (const c of L.chutes) { c.g.rotation.z = Math.min(1.45, c.g.rotation.z + dt * 0.6 * c.fall); c.canopy.scale.y = Math.max(0.12, c.canopy.scale.y - dt * 0.25); c.g.position.y = Math.max(-1, c.g.position.y - dt * 0.6); c.lines.material.opacity = Math.max(0, 0.8 - L.after * 0.2);
        for (const m of c.canopy.children) { m.material.transparent = true; m.material.opacity = clamp(1.6 - L.after * 0.22, 0, 1); } }
      if (L.after > 8) { for (const c of L.chutes) L.g.remove(c.g); L.chutes = []; d.done = true; }
      return;
    }
    const yaw = Math.atan2(d.dir.x, d.dir.z);
    // 0 ~ 0.7초: 뒷문 밖으로 끌려 나옴 (수송기보다 느려지며 뒤로 빠짐) · 추출 낙하산이 펴짐
    L.vh = d.SPD * Math.exp(-d.K * L.t);
    const open = L.t > 1.3, bloom = clamp((L.t - 1.3) / 1.6, 0, 1);
    if (!open) L.vy = Math.max(-14, L.vy - 9.8 * dt);
    else { const target = -6.8 - 1.2 * (1 - bloom); L.vy += (target - L.vy) * Math.min(1, dt * 1.8); }
    // 가로: 비행 방향으로 감속 (투하 지점 계산에 맞춰 정확히 목표에 수렴)
    const along = (d.SPD / d.K) * (1 - Math.exp(-d.K * L.t)), base = d.start.clone().addScaledVector(d.dir, along);
    L.p.x = base.x; L.p.z = base.z; L.p.y += L.vy * dt;
    // 흔들림: 펴질 때 크게 → 점점 잦아듦
    const sw = (open ? 0.16 * Math.exp(-(L.t - 1.3) * 0.25) : 0.05) * Math.sin(L.t * 1.6 + L.sway);
    L.g.position.copy(L.p); L.g.rotation.set(open ? sw * 0.6 : -0.25 * clamp(L.t / 0.8, 0, 1), yaw, sw);
    // 추출 낙하산: 처음엔 뒤로 길게 → 주 낙하산이 펴지면 떨어져 나가 사라짐
    if (L.ext) {
      const e = L.ext; e.g.scale.setScalar(Math.min(1, 0.3 + L.t * 2.2));
      if (open) { e.g.position.y += dt * 6; e.g.rotation.x = Math.min(0, e.g.rotation.x + dt * 1.2); e.lines.material.opacity = Math.max(0, 0.8 - (L.t - 1.3)); for (const m of e.canopy.children) { m.material.transparent = true; m.material.opacity = Math.max(0, 1 - (L.t - 1.3) * 0.8); } if (L.t > 2.6) { L.g.remove(e.g); L.ext = null; } }
    }
    if (open) for (const c of L.chutes) {
      if (!c.g.visible) { c.g.visible = true; audio.chuteOpen?.(); }
      const k = clamp((L.t - 1.3 - c.ph * 0.03) / 1.4, 0.05, 1), e = 1 - Math.pow(1 - k, 3);
      c.g.scale.set(e, Math.min(1, 0.4 + e * 0.6), e); // 실사 낙하산은 줄이 한 점에 모임 → 화물 모서리에 매고 바깥으로 더 기울임
      const px = c.skin ? 0.22 : 1, tl = c.skin ? 0.115 : 0.06; c.g.position.set(c.off.x * e * px, c.skin ? 1.1 : 0.3, c.off.z * e * px);
      c.g.rotation.set(c.off.z * tl * e, 0, -c.off.x * tl * e);
      c.canopy.scale.y = c.skin ? 0.985 + 0.015 * Math.sin(L.t * 2.4 + c.ph) : 0.9 + 0.08 * Math.sin(L.t * 2.4 + c.ph);   // 숨 쉬듯 출렁
    }
    // 땅에 닿음
    if (L.p.y <= d.ground + 0.02 && open) {
      L.p.y = d.ground; L.g.position.y = d.ground; L.g.rotation.set(0, yaw, 0); L.landed = true; L.after = 0;
      for (const c of L.chutes) { c.fall = rnd(0.6, 1.2); c.g.rotation.y = rnd(-0.6, 0.6); }
      audio.land?.(1); audio.explosion?.(camera.position.distanceTo(L.p) * 2.2 + 25);
      effects.shake = Math.max(effects.shake, Math.max(0, 0.7 - camera.position.distanceTo(L.p) / 40));
      for (let k = 0; k < 18; k++) { const a = k / 18 * 6.28; effects.emit(L.p.clone().setY(d.ground + 0.3), { vel: [Math.cos(a) * rnd(5, 10), rnd(0.5, 2), Math.sin(a) * rnd(5, 10)], life: rnd(1.2, 2), size: [1.2, 4], tex: 'dust', color: 0x8d8576, opacity: 0.55, drag: 2.2 }); }
      this.crush(L.p, D);
      this.activate(d);
    }
  }
  // 착지 자리에 있던 것: 깔림
  crush(p, D) {
    const { dummies, player } = this.c, r = Math.max(D.len, D.wid) / 2 + 0.4;
    for (const t of dummies.targets) if (t.alive && t.root.visible && t.root.position.distanceTo(p) < r + (t.D?.r || 0.3)) { const k = t.hit(3000, { blast: p.clone(), k: 1, force: 4, dir: V(0, -1, 0), stagger: 8 }); if (k) this.c.onKill?.(t); }
    const pp = player.position(); if (!player.dead && !this.ride && Math.hypot(pp.x - p.x, pp.z - p.z) < r && Math.abs(player.feetY() - p.y) < 3) { player.damage(500, performance.now(), 'crash'); player.lastCause = 'grenade'; }
  }
  model(kind) { if (SKIN.ready && JEEP_SEATS[kind]) PVEH[kind].seats.forEach((s, i) => { s.p = JEEP_SEATS[kind][i]; }); return kind === 'ltank' ? lightTankModel() : kind === 'bike' ? bikeModel() : buggyModel(kind); }

  // ───── 착지한 화물 → 몰 수 있는 차량 ─────
  activate(d) {
    const { physics } = this.c, D = d.D, L = d.load;
    const yaw = Math.atan2(d.dir.x, d.dir.z), m = L.m;
    // 플랫폼: 낮은 판 콜라이더 (차가 내려오며 턱을 넘음)
    const pc = physics.addStaticBox(L.p.x, d.ground + 0.13, L.p.z, (D.wid + 0.2) / 2, 0.13, (D.len + 0.3) / 2, yaw);
    L.g.remove(m.g); this.root.add(m.g);
    const v = this.spawn(d.kind, V(L.p.x, d.ground + 0.28, L.p.z), yaw, m);
    v.platform = { g: L.g, col: pc };
    L.g.remove(L.plat.straps);
    return v;
  }
  spawn(kind, pos, yaw, m = null) {
    const { physics } = this.c, D = PVEH[kind], w = physics.world;
    m = m || this.model(kind); if (!m.g.parent) this.root.add(m.g);
    const hh = (D.hgt - 0.08) / 2, br = 0.12, cy = 0.06 + hh;
    const body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y + cy, pos.z).setRotation(quatY(yaw)));
    const col = w.createCollider(R.ColliderDesc.roundCuboid(D.wid / 2 - br, hh - br, D.len / 2 - br, br).setFriction(0.6), body);
    const ctrl = w.createCharacterController(0.03);
    ctrl.enableAutostep(D.tracked ? 0.6 : 0.42, 0.25, false); ctrl.enableSnapToGround(0.7);
    ctrl.setMaxSlopeClimbAngle(40 * Math.PI / 180); ctrl.setMinSlopeSlideAngle(50 * Math.PI / 180); ctrl.setApplyImpulsesToDynamicBodies(true); ctrl.setCharacterMass(D.tracked ? 14000 : D.mass || 2200);
    const v = { kind, D, m, body, col, ctrl, cy, yaw, prevYaw: yaw, spd: 0, vy: 0, steerA: 0, hp: D.hp * this.hpMul, max: D.hp * this.hpMul, dead: false, seats: D.seats.map(() => null),
      prev: V(pos.x, pos.y, pos.z), curr: V(pos.x, pos.y, pos.z), pitch: 0, roll: 0, hits: new Map(), crashCd: 0, wreckT: 0, smokeT: 0, grounded: true,
      hmg: D.seats.some(s => s.role === 'hmg') ? { ammo: WEAPONS.vhmg.mag, mags: WEAPONS.vhmg.mags, cd: 0, reloadT: 0, heat: 0, yaw: 0, pitch: 0 } : null,
      tank: kind === 'ltank' ? { sel: 0, main: 24, coax: 400, coaxMags: 4, mainCd: 0, coaxCd: 0, coaxReload: 0, tyaw: 0, gpitch: 0 } : null };
    if (kind === 'bike') this.c.rider?.();   // 튕겨 나갈 몸을 미리 만들어 둠 (그 순간 끊기지 않게)
    v.crew = this.c.figure?.(kind === 'bike' ? 'bike' : 'seat') || crewFigure(); v.crew.visible = false; (kind === 'ltank' ? m.turret : m.g).add(v.crew);
    if (kind === 'bike' && v.crew.userData.hip) { v.crewFp = riderView(v.crew, BIKE_SEAT, this.c.lib); v.crewFp.visible = false; v.crewFp.position.set(...BIKE_SEAT); m.g.add(v.crewFp); }   // 1인칭에서 보이는 내 몸과 손
    this.list.push(v); this.place(v, 1);
    return v;
  }
  fromCollider(col) { return this.list.find(v => v.col === col) || null; }

  // ───── 매 물리 단계 (플레이어 다음) ─────
  fixedUpdate(dt, { move, brake }) {
    for (const v of this.list) {
      v.prev.copy(v.curr); v.prevYaw = v.yaw;
      if (v.dead) continue;
      if (v.post) { this.postStep(v, dt); continue; }
      const drv = this.ride && this.ride.v === v && this.ride.role === 'drive';
      this.drive(v, dt, drv ? move : { x: 0, y: 0 }, drv ? brake : true);
      v.crashCd -= dt;
    }
    // 탑승자: 좌석 위치로 + 차가 돈 만큼 시선도 같이
    if (this.ride) this.seatPlayer(dt);
    if (this.fly) this.flyStep(dt);
  }
  // 언덕 맵: 충돌 상자도 땅 기울기를 따라 기울임 (안 그러면 비탈에서 앞 모서리만 닿아 차가 떠 보임) · 평평한 맵은 늘 수평
  bodyRot(v) {
    const q = new THREE.Quaternion();
    return this.c.ground?.() ? q.setFromEuler(new THREE.Euler(v.sPitch || 0, v.yaw, v.sRoll || 0, 'YXZ')) : q.setFromAxisAngle(V(0, 1, 0), v.yaw);
  }
  drive(v, dt, move, brake) {
    const D = v.D, thr = move.y, st = move.x, sp = v.spd, as = Math.abs(sp);
    // 가속 · 제동 · 후진 · 굴림 저항
    if (thr > 0.1) { if (sp < -0.4) v.spd += D.brake * dt; else v.spd += D.acc * thr * dt * Math.max(0.12, 1 - sp / D.maxF); }
    else if (thr < -0.1) { if (sp > 0.4) v.spd -= D.brake * dt; else v.spd -= D.acc * 0.7 * -thr * dt * Math.max(0.12, 1 + sp / D.maxR); }
    else v.spd -= Math.sign(sp) * Math.min(as, (0.9 + as * 0.06) * dt * (D.tracked ? 2.4 : 1));
    if (brake) v.spd -= Math.sign(v.spd) * Math.min(Math.abs(v.spd), 13 * dt);
    if (!v.grounded) v.spd *= 1 - dt * 0.1;
    v.spd = clamp(v.spd, -D.maxR, D.maxF);
    // 조향: 바퀴 차량은 속도에 비례해 돌고 빠를수록 덜 꺾임 · 전차는 제자리 선회
    let rate;
    if (D.tracked) rate = -st * D.turn * (v.spd < -0.5 ? -1 : 1) * (1 - Math.min(0.4, Math.abs(v.spd) / 30));
    else { const tgt = st * D.steer / (1 + as / (D.steerV || 11)); v.steerA += (tgt - v.steerA) * Math.min(1, dt * 6); rate = -v.spd / D.wb * Math.tan(v.steerA); }
    if (v.grounded || D.tracked) v.yaw = wrap(v.yaw + rate * dt);
    v.braking = (brake && as > 0.3) || (thr < -0.1 && sp > 0.4) || (thr > 0.1 && sp < -0.4); v.thr = thr; v.yawRate = (v.grounded || D.tracked) ? rate : 0;
    const fwd = V(Math.sin(v.yaw), 0, Math.cos(v.yaw));
    v.vy = v.grounded ? -2 : Math.max(-40, v.vy - 9.8 * dt);
    const desired = { x: fwd.x * v.spd * dt, y: v.vy * dt, z: fwd.z * v.spd * dt };
    const rot = this.bodyRot(v), up = V(0, 1, 0).applyQuaternion(rot);
    v.body.setRotation(rot, true);
    v.ctrl.computeColliderMovement(v.col, desired, R.QueryFilterFlags.EXCLUDE_SENSORS, STAND_QUERY);
    const mv = v.ctrl.computedMovement();
    v.grounded = v.ctrl.computedGrounded() || (desired.y < 0 && mv.y > desired.y * 0.5);
    const t = v.body.translation(), next = { x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z };
    if (next.y < -20) {   // 땅에 끼어 빠짐 → 위에서 땅을 다시 찾아 올려 둠
      const h = this.c.physics.ray({ x: next.x, y: 150, z: next.z }, { x: 0, y: -1, z: 0 }, 200);
      next.y = (h ? h.point.y : 0) + v.cy + 0.6; v.vy = 0; v.spd = 0;
      v.body.setTranslation(next, true); v.prev.set(next.x - up.x * v.cy, next.y - up.y * v.cy, next.z - up.z * v.cy);
    }
    v.body.setNextKinematicTranslation(next); v.body.setNextKinematicRotation(rot);
    v.curr.set(next.x - up.x * v.cy, next.y - up.y * v.cy, next.z - up.z * v.cy);
    // 박음: 앞으로 가려던 만큼 못 감 → 잃은 속도 = 충돌 속도
    const got = (mv.x * fwd.x + mv.z * fwd.z) / dt;
    const impact = Math.min(as, as - Math.sign(sp) * got);   // 밀려난 만큼은 세지 않음
    if (as > 3 && impact > as * 0.55) {
      let enemy = null;
      for (let i = 0; i < v.ctrl.numComputedCollisions(); i++) { const c = v.ctrl.computedCollision(i); const ev = c?.collider && this.c.vehicles?.fromCollider(c.collider); if (ev && !ev.dead) { enemy = ev; break; } }
      this.crash(v, impact, enemy ? 'vehicle' : 'wall', enemy);
      v.spd = -Math.sign(sp) * Math.min(2.5, impact * 0.12);
    }
    this.rammed(v, dt, fwd);
  }
  // 벽 · 적 차량에 박음
  crash(v, impact, what, enemy) {
    if (v.crashCd > 0 || impact < 4.5) return;
    v.crashCd = 0.5;
    const { audio, effects, camera, hud } = this.c, D = v.D, k = what === 'vehicle' ? 1.4 : 1;
    const thrown = D.eject && impact > D.eject && this.ride?.v === v; if (thrown) this.launchRider(v, impact, Math.sign(v.spd || 1));
    this.damage(v, impact * impact * 0.75 * k * (D.tracked ? 0.45 : D.light ? 0.36 : 1), 'crash');
    if (enemy) { const r = this.c.vehicles.hit(enemy, impact * impact * (D.tracked ? 5 : 2.2), D.tracked ? 2 : 1, enemy.pos.clone().setY(enemy.pos.y + 1), V(Math.sin(v.yaw), 0, Math.cos(v.yaw))); if (r.mul > 0) hud.hitmarker(enemy.dead, false); }
    if (D.open && impact > (D.light ? 7 : 10)) this.hurtRiders(v, (impact - (D.light ? 6 : 10)) * 4);
    audio.land?.(1); audio.hitMetal?.(3);
    effects.shake = Math.max(effects.shake, Math.min(1, impact / 18) * (this.ride?.v === v ? 1 : 0.3));
    const p = v.curr.clone().addScaledVector(V(Math.sin(v.yaw), 0, Math.cos(v.yaw)), D.len / 2 * Math.sign(v.spd || 1)).setY(v.curr.y + 0.8);
    for (let i = 0; i < 10; i++) effects.emit(p, { vel: [rnd(-4, 4), rnd(1, 5), rnd(-4, 4)], life: rnd(0.3, 0.6), size: [0.1, 0.04], tex: 'spark', additive: true, gravity: 12, color: 0xffd080 });
    for (let i = 0; i < 4; i++) effects.emit(p, { vel: [rnd(-2, 2), rnd(0.5, 2), rnd(-2, 2)], life: rnd(0.8, 1.4), size: [0.8, 2.4], tex: 'dust', color: 0x8d8576, opacity: 0.5, drag: 2 });
  }
  // 좀비 · 병사 들이받기 (차체 상자 안에 들어온 적)
  rammed(v, dt, fwd) {
    const { dummies, hud, audio, effects } = this.c, D = v.D, now = performance.now() / 1000;
    const right = V(-fwd.z, 0, fwd.x), c = v.curr, hl = D.len / 2, hw = D.wid / 2;
    for (const d of dummies.targets) {
      if (!d.alive || !d.root.visible) continue;
      const q = d.root.position, dx = q.x - c.x, dz = q.z - c.z; if (dx * dx + dz * dz > 100) continue;
      const r = (d.D?.r || 0.35) * (d.s || 1), lz = dx * fwd.x + dz * fwd.z, lx = dx * right.x + dz * right.z;
      if (Math.abs(lx) > hw + r || Math.abs(lz) > hl + r || q.y - c.y > 2.2 || c.y - q.y > 3 + r) continue;
      const kind = MASS[d.kind] != null ? d.kind : 'soldier', M = MASS[kind] && D.light ? Math.min(4, MASS[kind] + 1) : MASS[kind];
      const as = Math.abs(v.spd), front = Math.sign(lz) === Math.sign(v.spd) && Math.abs(lz) > hl * 0.4;
      if (as < 2.5 || !front) { if (M >= 2 && front && as > 0.5) v.spd *= 0.5; continue; }   // 느리면 그냥 밀림 · 큰 놈은 막힘
      if ((v.hits.get(d) || 0) > now) continue;
      v.hits.set(d, now + 0.7);
      const dir = fwd.clone().multiplyScalar(Math.sign(v.spd)).add(V(0, 0.35, 0)).normalize();
      const chest = q.clone().setY(q.y + 1.1 * (d.s || 1));
      const dmg = as * as * 6 * (D.tracked ? 2.5 : D.light ? 0.5 : 1) * (M >= 2 && !D.tracked ? 0.4 : 1);   // 브루저부터는 차체가 받쳐 주지 못함 (최고 속도여야 잡힘)
      const killed = d.hit(dmg, { blast: c.clone().setY(c.y + 0.6), k: Math.min(1, as / 14), force: 2 + as * 0.35, dir, point: chest, stagger: 8 });
      if (killed) this.c.onKill?.(d); else hud.hitmarker(false, false);
      effects.blood?.(chest, dir, null, 'body');
      if (M === 0) { v.spd *= D.tracked ? 0.99 : D.light ? 0.91 : 0.96; audio.hitMetal?.(3); if (D.light) this.damage(v, as * 0.9, 'crash'); continue; }
      if (M === 1) { v.spd *= D.tracked ? 0.95 : 0.85; this.damage(v, as * 3.2 * (D.tracked ? 0.4 : 1), 'crash'); audio.hitMetal?.(3); continue; }
      // 큰 놈: 차도 크게 다치고 튕겨 나옴 (지붕 없는 차는 빠르면 탑승자도)
      const hk = HEAVY_K[M], thrown = D.eject && as > D.eject * 0.85 && this.ride?.v === v; if (thrown) this.launchRider(v, as, Math.sign(v.spd));
      this.damage(v, as * as * hk * 0.9 * (D.tracked ? 0.45 : D.light ? 0.3 : 1), 'crash');
      if (D.open && as > 9) this.hurtRiders(v, (as - 9) * 4.5 * hk);
      v.spd = killed ? v.spd * 0.6 : -Math.sign(v.spd) * Math.min(3, as * 0.15 * hk);
      v.crashCd = 0.4; audio.land?.(1);
      if (this.ride?.v === v) this.c.effects.shake = Math.max(this.c.effects.shake, Math.min(1, as / 16));
    }
  }
  hurtRiders(v, amt) {
    if (this.ride?.v !== v || amt <= 0) return;
    const p = this.c.player; p.damage(amt * this.crashMul, performance.now(), 'crash'); p.lastCause = 'grenade';
    this.c.hud.toast(`충돌 — 탑승자 피해 ${Math.round(amt * this.crashMul)}`, 1.2);
  }
  damage(v, amt, why) {
    if (v.dead || amt <= 0) return;
    if (v.post) { if (!this.postMine(v)) { this.postTx(v, 'hit', { d: Math.round(amt) }); return; } v.post.dirty = true; }   // 거치포: 내구도는 한 기기에서만 계산
    v.hp -= amt;
    if (v.hp <= 0) this.destroy(v);
  }
  // 폭발: 관통(pen) vs 장갑
  blast(pos, radius, damage, pen = 2) {
    for (const v of this.list) {
      if (v.dead) continue;
      const c = v.curr.clone().setY(v.curr.y + v.D.hgt * 0.5), d = Math.max(0, c.distanceTo(pos) - Math.max(v.D.len, v.D.wid) * 0.35);
      if (d >= radius) continue;
      const mul = pen >= v.D.armor ? 1 : pen === v.D.armor - 1 ? 0.35 : 0.1;
      this.damage(v, damage * (1 - d / radius) * mul * 1.2, 'blast');
    }
  }
  destroy(v, net = false) {   // net: 동료 기기가 부서졌다고 알려 줌 (폭발은 그쪽에서 이미 보냄)
    if (v.dead) return;
    if (v.post && !net) this.postTx(v, 'd');
    v.dead = true; v.hp = 0; v.spd = 0; v.wreckT = 0;
    const c = v.curr.clone().setY(v.curr.y + 0.8);
    if (this.ride?.v === v) { this.exit(true); this.c.hud.toast(`${v.D.name} 파괴!`, 2); }
    if (!net) this.c.explode(v.D.boom || 'vehboom', c);
    v.m.g.traverse(o => { if (o.isMesh && o.material?.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.22); if (o.material.emissive) o.material.emissiveIntensity = 0; } });
  }

  // ───── 타기 · 내리기 · 좌석 ─────
  nearest(p, maxD = 3.2) {
    let best = null, bd = 1e9;
    for (const v of this.list) {
      if (v.dead) continue;
      const fwd = V(Math.sin(v.yaw), 0, Math.cos(v.yaw)), dx = p.x - v.curr.x, dz = p.z - v.curr.z;
      const lz = dx * fwd.x + dz * fwd.z, lx = dx * -fwd.z + dz * fwd.x;
      const ex = Math.max(0, Math.abs(lx) - v.D.wid / 2), ez = Math.max(0, Math.abs(lz) - v.D.len / 2), d = Math.hypot(ex, ez);
      if (d < (v.D.reach || maxD) && d < bd && Math.abs(p.y - v.curr.y) < 3.5) { bd = d; best = v; }
    }
    return best;
  }
  prompt() {
    const { player } = this.c;
    if (this.ride?.v.post) return '놓기';
    if (this.ride) return this.ride.v.seats.length > 1 ? `내리기 · T 좌석 바꾸기` : this.ride.v.kind === 'bike' ? `내리기 · T ${settings.bike3p ? '1인칭' : '3인칭'}` : '내리기';
    if (this.fly || player.dead || player.carrying) return null;
    const v = this.nearest(player.position());
    if (!v) return null;
    const free = v.seats.findIndex(s => !s);
    return free < 0 ? null : v.post ? `${v.D.short} 잡기 · 남은 탄 ${v.post.ammo}` : `${v.D.short} 타기 (${ROLE[v.D.seats[free].role]})`;
  }
  enter() {
    const { player, weapons, audio, hud } = this.c;
    if (this.ride || this.fly || player.dead || player.carrying) return false;
    const v = this.nearest(player.position()); if (!v) return false;
    const i = v.seats.findIndex(s => !s); if (i < 0) return false;
    if (player.stance) player.setStance(0);
    if (player.stance) return false;
    player.dive = null; player.diveQueued = false; player.jumpQueued = false;
    v.seats[i] = 'me'; this.ride = { v, i, role: v.D.seats[i].role, look: 0 };
    player.ride = this.ride; player.collider.setCollisionGroups(0);
    // 시선: 차 앞쪽 기준 그대로 (운전석은 차 앞을 보게)
    if (this.ride.role === 'drive') { player.yaw = v.yaw + Math.PI; player.pitch = this.bikeFp() ? BIKE_PITCH : -0.12; }
    if (v.post) { player.yaw = wrap(v.yaw + v.post.rot + v.post.gy - Math.PI); player.pitch = v.post.gp; v.post.tx = 0; v.post.net = null; }
    this.applySeatWeapons(); this.seatPlayer(0, true); this.crew();
    audio.pickup?.(); hud.toast(v.post ? `${v.D.name} · 탄 ${v.post.ammo}발 · 옆을 보면 받침대가 천천히 돎` : `${v.D.name} — ${ROLE[this.ride.role]}${this.ride.role !== 'drive' ? '' : document.body.classList.contains('touchUI') ? ' · 조이스틱으로 운전' : ' · W/S 가속·후진 · A/D 조향 · Space 제동'}${v.kind === 'bike' ? ' · T 시점' : ''}`, 2.4);
    return true;
  }
  switchSeat() {
    const R0 = this.ride; if (!R0) return;
    if (R0.v.kind === 'bike') { this.toggleView(); return; }
    const v = R0.v, n = v.seats.length;
    for (let k = 1; k < n; k++) {
      const j = (R0.i + k) % n; if (v.seats[j]) continue;
      v.seats[R0.i] = null; v.seats[j] = 'me'; R0.i = j; R0.role = v.D.seats[j].role;
      this.applySeatWeapons(); this.seatPlayer(0, true); this.crew();
      this.c.hud.toast(`${ROLE[R0.role]}${R0.role === 'gunner' ? ' · 사격: 주포 / Q·1·2: 주포 ↔ 동축 기관총' : R0.role === 'hmg' ? ' · 사격 · R 재장전' : ''}`, 1.8);
      this.c.audio.pickup?.(); return;
    }
  }
  // 오토바이: 1인칭(기본) ↔ 3인칭. 고른 시점은 다음에도 그대로
  toggleView() {
    const r = this.ride; if (!r) return;
    setSetting('bike3p', !settings.bike3p); this.crew(); r.idle = 9; this.c.player.pitch = settings.bike3p ? -0.12 : BIKE_PITCH;
    this.c.hud.toast(settings.bike3p ? '3인칭 시점' : '1인칭 시점', 1); this.c.audio.pickup?.();
  }
  exit(force = false) {
    const R0 = this.ride; if (!R0) return false;
    const { player, physics, hud } = this.c, v = R0.v;
    if (!force && Math.abs(v.spd) > 6) { hud.toast('너무 빠릅니다 — 속도를 줄이세요', 1.2); return false; }
    // 내릴 자리: 좌석 쪽 옆 → 반대쪽 → 뒤 → 앞 → 지붕
    const face = v.yaw + (v.post?.rot || 0), fwd = V(Math.sin(face), 0, Math.cos(face)), right = V(-fwd.z, 0, fwd.x), sp = v.D.seats[R0.i].p;
    const side = sp[0] >= 0 ? -1 : 1;   // 좌석 x>0 = 차의 왼쪽(+x) → right(-x) 반대
    const cands = v.post ? [[-1.6, 0], [-1.5, 0.8], [-1.5, -0.8], [-0.3, 1.5], [-0.3, -1.5], [1.7, 0]].map(([f, s]) => fwd.clone().multiplyScalar(f).addScaledVector(right, s)) : [right.clone().multiplyScalar(side * (v.D.wid / 2 + 0.8)).addScaledVector(fwd, sp[2]), right.clone().multiplyScalar(-side * (v.D.wid / 2 + 0.8)).addScaledVector(fwd, sp[2]),
      fwd.clone().multiplyScalar(-(v.D.len / 2 + 0.9)), fwd.clone().multiplyScalar(v.D.len / 2 + 0.9)];
    let spot = null;
    for (const o of cands) {
      const q = v.curr.clone().add(o), hill = this.c.ground?.(); q.y += 1.6; if (hill) q.y = Math.max(q.y, hill(q.x, q.z) + 1.2);
      const h = physics.ray(q, { x: 0, y: -1, z: 0 }, hill ? 5.5 : 4, v.col, STAND_QUERY);
      if (!h) continue;
      const up = physics.ray({ x: h.point.x, y: h.point.y + 0.2, z: h.point.z }, { x: 0, y: 1, z: 0 }, 1.7, v.col, STAND_QUERY);
      if (up) continue;
      spot = V(h.point.x, h.point.y, h.point.z); break;
    }
    if (!spot) spot = v.curr.clone().setY(v.curr.y + v.D.hgt + 0.1);
    v.seats[R0.i] = null; this.ride = null; player.ride = null; v.crew.visible = false; if (v.crewFp) v.crewFp.visible = false; if (v.post && !v.dead) this.postTx(v, 'off');
    this.restoreGroups();
    const p = { x: spot.x, y: spot.y + player.hh + 0.35 + 0.05, z: spot.z };
    player.body.setTranslation(p, true); player.body.setNextKinematicTranslation(p);
    player.vel.set(0, 0, 0); player.computeEye(player.currEye); player.prevEye.copy(player.currEye);
    player.jumpQueued = false; player.diveQueued = false;
    this.c.weapons.hidden = false; this.engine(0); this.ui.el.hidden = true;
    return true;
  }
  // 3인칭일 때 내 자리에 대원 모습 (전차 운전수는 차체 안이라 안 보임 · 포수는 포탑 해치 밖으로 상체)
  crew() {
    const r = this.ride; if (!r) return;
    const v = r.v, C = v.crew, p = v.D.seats[r.i].p;
    C.visible = this.thirdPerson() && !(v.kind === 'ltank' && r.role === 'drive');
    if (v.crewFp) v.crewFp.visible = this.bikeFp();
    if (v.kind === 'ltank') C.position.set(0.39, 1.4, -0.42); else C.position.set(p[0], p[1] - 0.02, p[2]);
  }
  restoreGroups() { this.c.player.collider.setCollisionGroups(this.c.playerGroups); }
  applySeatWeapons() {
    const r = this.ride, w = this.c.weapons;
    w.hidden = r.role !== 'pass';
    if (w.hidden && w.adsAmount) w.ads = 0;
  }
  // 좌석 위치로 몸 · 눈 옮김
  seatPlayer(dt, snap = false) {
    const R0 = this.ride, v = R0.v, { player } = this.c;
    player.yaw = wrap(player.yaw + (v.yaw - v.prevYaw));
    if (this.bikeFp()) {   // 1인칭: 고개는 옆까지만 돌아가고, 달리는 중에 잠시 손대지 않으면 앞을 봄
      let d = wrap(player.yaw - v.yaw - Math.PI); if (Math.abs(d - (R0.lookD ?? d)) > 0.002) R0.idle = 0; else R0.idle = (R0.idle || 0) + dt;
      if (R0.idle > 1.4 && Math.abs(v.spd) > 3) d -= d * Math.min(1, dt * 3.2);
      d = clamp(d, -2.2, 2.2); R0.lookD = d; player.yaw = wrap(v.yaw + Math.PI + d);
    }
    const e = this.seatEye(v, R0.i, v.curr, v.yaw);
    player.currEye.copy(e); if (snap) player.prevEye.copy(e);
    const p = { x: e.x, y: e.y - player.eyeH + player.hh + 0.35, z: e.z };
    player.body.setTranslation(p, true); player.body.setNextKinematicTranslation(p);
    player.vel.set(Math.sin(v.yaw) * v.spd, 0, Math.cos(v.yaw) * v.spd);
  }
  seatEye(v, i, base, yaw) {
    if (v.post) yaw += v.post.rot;
    const s = v.D.seats[i].p, f = V(Math.sin(yaw), 0, Math.cos(yaw)), l = V(f.z, 0, -f.x);
    if (v.sPitch || v.sRoll) return V(...s).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(v.sPitch, yaw, v.sRoll, 'YXZ'))).add(base);   // 비탈: 좌석도 차와 같이 기욺
    return base.clone().addScaledVector(l, s[0]).addScaledVector(f, s[2]).setY(base.y + s[1]);
  }
  ridden() { return this.ride?.v || null; }
  riddenBody() { return this.ride?.v.body || null; }
  bikeFp() { const r = this.ride; return !!r && r.v.kind === 'bike' && !!r.v.crewFp && !settings.bike3p; }
  thirdPerson() { const r = this.ride; return !!this.fly || !!r && (r.role === 'drive' || r.role === 'gunner') && !this.bikeFp(); }

  // 탑승 중에 받은 피해 → 차량과 나누기 (player.damage 가 부름). 돌려준 값만 내 몸에
  riderHit(amount, kind) {
    const v = this.ride?.v; if (!v || kind === 'crash') return amount;
    if (v.post) return this.postHit(v, amount, kind);
    if (v.D.armor === 0) { this.damage(v, amount * 0.25, 'hit'); return amount; }   // 오토바이: 막아 줄 차체가 없음
    if (!v.D.open) { if (kind !== 'blast') this.damage(v, amount * 0.25, 'hit'); return 0; }   // 전차: 안에 있으면 다 막아 줌 (폭발은 blast() 에서 따로)
    if (kind === 'blast') return amount * 0.6;
    this.damage(v, amount * 0.15, 'hit'); return amount * 0.85;
  }

  // ───── 매 프레임 ─────
  update(dt, { fire, alpha, input }) {
    this.updateDrops(dt);
    if (this.fly) { this.fly.s.update(dt, this.fly.s.root.position, alpha); this.fly.alpha = alpha; }
    const { effects } = this.c;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const v = this.list[i];
      this.place(v, alpha, dt);
      if (v.dead) {
        v.wreckT += dt; v.smokeT -= dt;
        if (v.smokeT <= 0 && v.wreckT < 40) { v.smokeT = 0.12; effects.emit(v.curr.clone().setY(v.curr.y + 1.2), { vel: [rnd(-0.4, 0.4), rnd(2, 3.5), rnd(-0.4, 0.4)], life: rnd(2.5, 4), size: [1, 3.5], tex: 'smokeDark', color: 0x2e2b28, opacity: 0.6, drag: 0.5 }); if (v.wreckT < 8 && Math.random() < 0.5) effects.emit(v.curr.clone().setY(v.curr.y + 1), { vel: [0, 2, 0], life: 0.4, size: [0.6, 1.6], tex: 'fire', additive: true }); }
        if (v.wreckT > 60) this.remove(v, i);
        continue;
      }
      if (v.post) this.postNet(v, dt, performance.now() / 1000); else this.fx(v, dt);
      if (v.hp < v.max * 0.3) { v.smokeT -= dt; if (v.smokeT <= 0) { v.smokeT = 0.2; effects.emit(v.curr.clone().setY(v.curr.y + v.D.hgt), { vel: [0, 2, 0], life: 1.6, size: [0.4, 1.6], tex: 'smoke', color: 0x4a4744, opacity: 0.5 }); } }
    }
    const r = this.ride;
    if (r) {
      this.weaponsUpdate(dt, fire, input);
      if (!this.ride) return;   // 거치포 탄을 다 써서 내려옴
      const v = r.v; if (!v.post) this.engine(Math.abs(v.spd) / v.D.maxF, v.D.tracked);
      this.hudUpdate();
    }
  }
  // 주행 연출: 등 (사람이 타면 켜짐 · 제동하면 후미등 밝게) · 배기 연기 · 바퀴 흙먼지 · 궤도 흐름 · 바퀴별 서스펜션
  fx(v, dt) {
    const m = v.m, { effects, physics } = this.c, manned = v.seats.some(Boolean), as = Math.abs(v.spd);
    const tgt = (o, k) => { o.material.opacity += (k - o.material.opacity) * Math.min(1, dt * 10); o.visible = o.material.opacity > 0.01; };
    if (m.glows) {
      for (const h of m.glows.head) tgt(h, manned ? 0.85 : 0);
      for (const b of m.glows.bar) tgt(b, manned ? 0.6 : 0);
      for (const t of m.glows.tail) tgt(t, manned ? (v.braking ? 1 : 0.3) : 0);
      m.tailM.emissiveIntensity = manned ? (v.braking ? 3 : 0.8) : 0.15; m.lampM.emissiveIntensity = manned ? 2.2 : 0.2;
    }
    m.g.updateMatrixWorld(true);
    // 배기: 시동이 걸려 있으면 가는 연기, 가속할 때 진하게
    if (manned && m.exhaust) {
      v.exT = (v.exT || 0) - dt;
      if (v.exT <= 0) {
        const hard = (v.thr || 0) > 0.1 && as < v.D.maxF * 0.7; v.exT = hard ? 0.06 : 0.22;
        const p = m.exhaust.getWorldPosition(V()), back = V(-Math.sin(v.yaw), 0, -Math.cos(v.yaw));
        effects.emit(p, { vel: [back.x * 1.2 + rnd(-0.3, 0.3), rnd(0.5, 1.2), back.z * 1.2 + rnd(-0.3, 0.3)], life: hard ? 1.4 : 0.9, size: [0.15, hard ? 1.1 : 0.6], tex: 'smoke', color: hard ? 0x3a3835 : 0x6a6762, opacity: hard ? 0.45 : 0.22, drag: 0.8 });
      }
    }
    // 흙먼지: 빠를수록 많이 · 크게
    if (v.grounded && as > 4 && m.dust) {
      v.duT = (v.duT || 0) - dt * (as / 8);
      if (v.duT <= 0) {
        v.duT = 0.1;
        for (const d of m.dust) {
          const p = m.g.localToWorld(d.clone());
          effects.emit(p, { vel: [rnd(-0.6, 0.6), rnd(0.4, 1.4), rnd(-0.6, 0.6)], life: rnd(1.2, 2.2), size: [0.4, 1.4 + as * 0.09], tex: 'smoke', color: 0x8b7c64, opacity: Math.min(0.42, 0.12 + as * 0.012), drag: 1.2 });
        }
      }
    }
    // 궤도: 아래 줄은 뒤로 · 위 줄은 앞으로 (돌 때는 양쪽 속도가 다름)
    if (m.tracks) {
      const P = m.pitch || 0.205, md = (x) => ((x % P) + P) % P;
      m.tracks.forEach((T, i) => {
        const side = i === 0 ? -1 : 1; v.tph = v.tph || [0, 0];
        v.tph[i] += (v.spd + side * (v.yawRate || 0) * 1.2) * dt;
        T.bot.position.z = -md(v.tph[i]); T.top.position.z = md(v.tph[i]);
      });
    }
    // 바퀴별 서스펜션 (바퀴 차량): 바퀴 밑 땅을 따라 위아래로
    if (!v.D.tracked && m.wheels && !v.dead) {
      const inv = new THREE.Matrix4().copy(m.g.matrixWorld).invert();
      for (const W of m.wheels) {
        if (W.x == null) continue;
        const wp = m.g.localToWorld(V(W.x, W.r + 0.3, W.z));
        const h = physics.ray({ x: wp.x, y: wp.y + 0.5, z: wp.z }, { x: 0, y: -1, z: 0 }, 2.2, v.col, STAND_QUERY);
        let ty = W.r;
        if (h) { const lp = V(h.point.x, h.point.y, h.point.z).applyMatrix4(inv); ty = clamp(lp.y + W.r, W.r - 0.16, W.r + 0.22); } else ty = W.r - 0.16;
        W.g.position.y += (ty - W.g.position.y) * Math.min(1, dt * 14);
      }
    }
  }
  place(v, alpha, dt = 0) {
    if (v.post) { this.placePost(v, alpha, dt); return; }
    const m = v.m, p = V().lerpVectors(v.prev, v.curr, alpha), yaw = v.prevYaw + wrap(v.yaw - v.prevYaw) * alpha;
    // 기울기: 네 귀퉁이 아래 땅 높이
    if (dt > 0 && !v.dead) {
      const { physics } = this.c, f = V(Math.sin(yaw), 0, Math.cos(yaw)), l = V(f.z, 0, -f.x), hl = v.D.len * 0.42, hw = v.D.wid * 0.42;
      const hill = this.c.ground?.(), lim = hill ? 0.65 : 0.5, sp = v.sPitch || 0, sr = v.sRoll || 0;
      const gy = (a, b) => { const q = p.clone().addScaledVector(f, a).addScaledVector(l, b), y0 = hill ? Math.tan(sr) * b - Math.tan(sp) * a : 0; const h = physics.ray({ x: q.x, y: Math.max(q.y + y0 + 1.4, hill ? hill(q.x, q.z) + 0.6 : -99), z: q.z }, { x: 0, y: -1, z: 0 }, hill ? 5 : 3.2, v.col, STAND_QUERY); return h ? h.point.y : p.y + y0 - 0.3; };
      const fl = gy(hl, hw), fr = gy(hl, -hw), bl = gy(-hl, hw), br = gy(-hl, -hw);
      const tp = -Math.atan2((fl + fr) / 2 - (bl + br) / 2, hl * 2), tr = Math.atan2((fl + bl) / 2 - (fr + br) / 2, hw * 2);
      const kk = Math.min(1, dt * 8); v.pitch += (clamp(tp, -lim, lim) - v.pitch) * kk; v.roll += (clamp(tr, -lim, lim) - v.roll) * kk;
      if (hill) { v.sPitch = sp + (clamp(tp, -lim, lim) - sp) * kk; v.sRoll = m.fork ? 0 : sr + (clamp(tr, -lim, lim) - sr) * kk; }
      // 바퀴 · 궤도 · 핸들
      for (const W of m.wheels) { W.spin.rotation.x += v.spd * dt / (W.r || 0.44); if (W.front) W.g.rotation.y = v.steerA; }
      if (m.steer) m.steer.rotation.z = -v.steerA * 2.2;
      if (m.fork) {   // 오토바이: 조향축을 돌리고, 도는 쪽으로 몸을 기울임 · 세워 두면 옆 받침대로 살짝 기욺
        m.fork.rotation.y = v.steerA * 1.5; const man = v.seats.some(Boolean);
        v.lean = (v.lean || 0) + ((man ? -clamp(Math.atan((v.yawRate || 0) * v.spd / 9.8) * 0.85, -0.8, 0.8) : -0.16) - (v.lean || 0)) * Math.min(1, dt * 7); v.roll = v.lean * (this.ride?.v === v && this.bikeFp() ? 0.6 : 1);   // 1인칭은 화면이 덜 기울게
      }
      // 가속할 때 앞이 살짝 들리고 제동하면 숙임
      const a = (v.spd - (v.lastSpd ?? v.spd)) / dt; v.lastSpd = v.spd; v.squat = (v.squat || 0) + (clamp(-a * 0.006, -0.05, 0.05) - (v.squat || 0)) * Math.min(1, dt * 5);
    }
    m.g.position.copy(p); m.g.rotation.set(0, 0, 0); m.g.rotation.order = 'YXZ'; m.g.rotation.set(v.pitch + (v.squat || 0), yaw, v.roll);
    // 탑승한 내 몸은 그리지 않음 (1인칭)
  }
  remove(v, i) {
    const { physics } = this.c;
    if (this.ride?.v === v) this.exit(true);
    this.root.remove(v.m.g); if (v.shield) physics.world.removeCollider(v.shield, false); physics.world.removeCollider(v.col, false); physics.world.removeRigidBody(v.body);
    if (v.platform) { this.root.remove(v.platform.g); physics.world.removeCollider(v.platform.col, false); }
    this.list.splice(i, 1);
  }

  // ───── 차량 무기 ─────
  lookDir() { const p = this.c.player; return V(-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch)); }
  weaponsUpdate(dt, fire, input) {
    const r = this.ride, v = r.v, { audio, effects, weapons, hud, physics, camera } = this.c;
    if (v.post) { this.postFire(dt, fire); return; }
    v.m.g.updateMatrixWorld(true);
    // 중기관총 (전술 공수 차량)
    if (v.hmg) {
      const H = v.hmg, look = this.lookDir();
      if (r.role === 'hmg') { H.yaw = wrap(Math.atan2(look.x, look.z) - v.yaw); H.pitch = clamp(Math.asin(look.y), -0.35, 0.6); }
      else { H.yaw += (0 - H.yaw) * Math.min(1, dt * 1.5); H.pitch += (0.1 - H.pitch) * Math.min(1, dt * 1.5); }
      v.m.gun.yaw.rotation.y = H.yaw; v.m.gun.pitch.rotation.x = -H.pitch;
      H.cd -= dt;
      if (H.reloadT > 0) { H.reloadT -= dt; if (H.reloadT <= 0) { H.ammo = WEAPONS.vhmg.mag; H.mags--; audio.pickup?.(); } }
      if (r.role === 'hmg') {
        if ((input.hit('KeyR') || input.tap.has('reload')) && H.ammo < WEAPONS.vhmg.mag && H.mags > 0 && H.reloadT <= 0) { H.reloadT = WEAPONS.vhmg.reload; hud.toast('중기관총 재장전…', 1.2); }
        if (fire && H.cd <= 0 && H.reloadT <= 0) {
          if (H.ammo > 0) { H.cd = 60 / WEAPONS.vhmg.rpm; H.ammo--; this.shoot('vhmg', v.m.gun.muzzle, look, 0.006); }
          else if (H.mags > 0) { H.reloadT = WEAPONS.vhmg.reloadEmpty; hud.toast('중기관총 재장전…', 1.2); }
          else if (H.cd <= -0.5) { H.cd = 0.6; hud.toast('중기관총 탄약 없음', 1); }
        }
      }
    }
    // 전차: 포탑이 시선 쪽으로 천천히 돎 · 주포 / 동축 기관총
    if (v.tank) {
      const T = v.tank, tm = v.m;
      T.mainCd -= dt; T.coaxCd -= dt;
      if (T.coaxReload > 0) { T.coaxReload -= dt; if (T.coaxReload <= 0) { T.coax = 400; T.coaxMags--; } }
      if (r.role === 'gunner') {
        // 조준점: 카메라 시선이 닿는 곳
        const look = this.lookDir(), h = physics.ray(camera.position, look, 400, v.col);
        const aim = h ? V(h.point.x, h.point.y, h.point.z) : camera.position.clone().addScaledVector(look, 400);
        const tp = tm.turret.getWorldPosition(V()), d = aim.clone().sub(tp);
        const wantY = wrap(Math.atan2(d.x, d.z) - v.yaw), wantP = clamp(Math.atan2(d.y - 0.3, Math.hypot(d.x, d.z)), -0.14, 0.33);
        const dy = wrap(wantY - T.tyaw); T.tyaw = wrap(T.tyaw + clamp(dy, -1.5 * dt, 1.5 * dt));
        T.gpitch += clamp(wantP - T.gpitch, -0.9 * dt, 0.9 * dt);
        if (input.hit('KeyQ') || input.hit('Digit1') || input.hit('Digit2') || input.tap.has('weapon')) {
          T.sel = input.hit('Digit1') ? 0 : input.hit('Digit2') ? 1 : 1 - T.sel; hud.toast(T.sel ? '동축 기관총' : '주포', 0.8);
        }
        if ((input.hit('KeyR') || input.tap.has('reload')) && T.sel === 1 && T.coax < 400 && T.coaxMags > 0 && T.coaxReload <= 0) T.coaxReload = 3.5;
        tm.turret.rotation.y = T.tyaw; tm.gun.rotation.x = -T.gpitch; v.m.g.updateMatrixWorld(true);
        const gdir = V(0, 0, 1).applyQuaternion(tm.gun.getWorldQuaternion(new THREE.Quaternion()));
        if (fire && T.sel === 0 && T.mainCd <= 0) {
          if (T.main > 0) {
            T.main--; T.mainCd = WEAPONS.ptank.reload;
            const o = tm.muzzle.getWorldPosition(V());
            const prev = physics.skipBody; physics.skipBody = v.body;
            this.c.launch('ptank', o, gdir.clone().multiplyScalar(WEAPONS.ptank.proj.speed));
            physics.skipBody = prev;
            audio.tankGun?.(4); effects.shake = Math.max(effects.shake, 0.55);
            effects.emit(o, { life: 0.12, size: [2.4, 4.5], tex: 'flash', additive: true, color: 0xffd9a0 });
            for (let i = 0; i < 8; i++) effects.emit(o, { vel: gdir.clone().multiplyScalar(rnd(3, 9)).add(V(rnd(-2, 2), rnd(0, 2), rnd(-2, 2))).toArray(), life: rnd(0.8, 1.6), size: [0.8, 3], tex: 'smoke', color: 0x9a9690, opacity: 0.4, drag: 2 });
            for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; effects.emit(v.curr.clone().setY(v.curr.y + 0.3), { vel: [Math.cos(a) * 6, 0.5, Math.sin(a) * 6], life: 0.9, size: [0.8, 2.6], tex: 'dust', color: 0x9a9080, opacity: 0.4, drag: 2.5 }); }
            v.pitch -= 0.05;   // 반동으로 차체가 출렁
          } else if (T.mainCd <= -0.5) { T.mainCd = 0.6; hud.toast('주포 포탄 없음 — 동축 기관총(Q)', 1.2); }
        }
        if (fire && T.sel === 1 && T.coaxCd <= 0 && T.coaxReload <= 0) {
          if (T.coax > 0) { T.coax--; T.coaxCd = 60 / WEAPONS.vcoax.rpm; this.shoot('vcoax', tm.coax, gdir, 0.004); }
          else if (T.coaxMags > 0) T.coaxReload = 3.5;
        }
      } else { tm.turret.rotation.y = T.tyaw; tm.gun.rotation.x = -T.gpitch; }
    }
  }
  shoot(key, muzzleObj, dir, spread) {
    const { weapons, effects, audio, physics } = this.c, w = WEAPONS[key], big = key === 'vhmg' || key === 'vpost';
    const o = muzzleObj.getWorldPosition(V());
    const d = dir.clone().add(V(rnd(-spread, spread), rnd(-spread, spread), rnd(-spread, spread))).normalize();
    const prev = physics.skipBody; physics.skipBody = this.ride.v.body;
    const res = weapons.trace(o, d, w, true, key);
    physics.skipBody = prev;
    const end = res?.end ? (res.end.clone ? res.end.clone() : V(res.end.x, res.end.y, res.end.z)) : o.clone().addScaledVector(d, 200);
    effects.tracer?.(o, end);
    if (key === 'vpost') { this.c.onShotFx?.(key, [[end, res?.hit ? 1 : res?.struck ? 2 : 0]]); effects.muzzleLight?.(o); }
    if (big) effects.shake = Math.max(effects.shake || 0, 0.09);
    effects.emit(o, { life: 0.05, size: key === 'vpost' ? [0.35, 0.8] : key === 'vhmg' ? [0.7, 1.7] : [0.5, 1.2], tex: 'flash', additive: true, color: 0xffd9a0 });
    audio.shot('mg', big ? 'hmg' : null);
    this.c.onShot?.(o);
  }
  // 엔진 소리: 속도에 따라 '부르릉' (내가 탄 차만)
  engine(v, tracked = false) {
    const A = this.c.audio; if (!A?.ok || !A.ctx) return;
    const c = A.ctx, t = c.currentTime;
    if (v < 0 || (!this.ride && v === 0)) {
      if (this.eng) { const E = this.eng; E.g.gain.setTargetAtTime(0.0001, t, 0.1); try { E.o.stop(t + 0.4); E.o2.stop(t + 0.4); } catch (e) {} this.eng = null; }
      return;
    }
    if (!this.eng) {
      const o = c.createOscillator(); o.type = 'sawtooth'; const o2 = c.createOscillator(); o2.type = 'square';
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5; const g = c.createGain(); g.gain.value = 0.0001;
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(A.master); o.start(t); o2.start(t); this.eng = { o, o2, lp, g };
    }
    const E = this.eng, base = tracked ? 34 : 42, f = base + v * (tracked ? 40 : 75);
    E.o.frequency.setTargetAtTime(f, t, 0.08); E.o2.frequency.setTargetAtTime(f * 0.5, t, 0.08);
    E.lp.frequency.setTargetAtTime(220 + v * 700, t, 0.08); E.g.gain.setTargetAtTime(0.05 + v * 0.06, t, 0.1);
  }
  hudUpdate() {
    const r = this.ride, v = r.v, U = this.ui;
    U.el.hidden = false;
    if (U.name.textContent !== v.D.name) U.name.textContent = v.D.name;
    U.seat.textContent = ROLE[r.role];
    U.bar.style.width = (100 * v.hp / v.max).toFixed(1) + '%'; U.bar.classList.toggle('low', v.hp < v.max * 0.3);
    U.spd.textContent = v.post ? '' : `${Math.round(Math.abs(v.spd) * 3.6)} km/h`;
    let ammo = '', help = '';
    if (v.post) { ammo = `탄 ${v.post.ammo} / ${v.post.max}`; help = '사격 · 재장전 없음 · E 놓기'; }
    else if (r.role === 'hmg') { const H = v.hmg; ammo = H.reloadT > 0 ? '재장전…' : `중기관총 ${H.ammo} / 예비 ${H.mags}`; help = '사격 · R 재장전 · T 좌석 · E 내리기'; }
    else if (r.role === 'gunner') { const T = v.tank; ammo = T.sel === 0 ? `▶ 주포 ${T.main}발 · 기관총 ${T.coax}` : `주포 ${T.main}발 · ▶ 기관총 ${T.coaxReload > 0 ? '재장전…' : T.coax + ' / 예비 ' + T.coaxMags}`; help = '사격 · Q 주포↔기관총 · T 좌석 · E 내리기'; }
    else if (r.role === 'drive') help = `W/S 가속·후진 · A/D 조향 · Space 제동${v.seats.length > 1 ? ' · T 좌석' : v.kind === 'bike' ? ' · T 시점' : ''} · E 내리기`;
    else help = '자기 무기 사용 · T 좌석 · E 내리기';
    if (U.ammo.textContent !== ammo) U.ammo.textContent = ammo;
    if (U.help.textContent !== help) U.help.textContent = help;
  }
  // 3인칭 카메라 (운전석 · 전차 포수): 차 뒤 위에서 내 시선 방향으로
  applyCam(camera, alpha) {
    this.fovAdd = 0;
    if (this.fly) {   // 튕겨 나가는 중: 내 몸을 따라가는 3인칭
      const F = this.fly, p = F.s.ragdoll ? V().lerpVectors(F.p0, F.p1, alpha) : F.p1.clone(), { player, physics } = this.c; p.y += RAG_EYE;
      const pitch = clamp(player.pitch - 0.22, -1.1, 0.5), back = V(Math.sin(player.yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(player.yaw) * Math.cos(pitch));
      const h = physics.ray(p, back, 5.3, null, STAND_QUERY); camera.position.copy(p).addScaledVector(back, h ? Math.max(0.8, h.toi - 0.3) : 5);
      camera.rotation.order = 'YXZ'; camera.rotation.set(pitch, player.yaw, 0); return true;
    }
    const r = this.ride; if (!r) return false;
    const v = r.v, D = v.D;
    if (this.bikeFp()) {   // 오토바이 1인칭: 눈 자리에서 핸들 너머로 · 기울고 들썩이는 차체를 조금 덜어서 따라감
      const { player } = this.c, d = wrap(player.yaw - v.yaw - Math.PI), c = Math.cos(d), s = Math.sin(d), k = Math.min(1, Math.abs(v.spd) / D.maxF), t = performance.now() / 1000;
      v.crewFp.userData.steer(v.steerA * 1.5, Math.max(0, v.thr || 0)); v.m.g.updateMatrixWorld();
      v.m.g.localToWorld(camera.position.set(BIKE_SEAT[0], BIKE_SEAT[1] + 0.04, BIKE_SEAT[2] - 0.03)); camera.position.y += (Math.sin(t * 47) * 0.5 + Math.sin(t * 31)) * 0.0025 * (0.25 + k);
      const nose = -(v.pitch + (v.squat || 0)) * 0.75, roll = -v.roll * 0.72;
      camera.rotation.order = 'YXZ'; camera.rotation.set(clamp(player.pitch + nose * c + roll * s, -1.35, 1.35), player.yaw, roll * c - nose * s); this.fovAdd = k * k * 9;
      return true;
    }
    if (!this.thirdPerson()) return false;
    const p = V().lerpVectors(v.prev, v.curr, alpha), { player, physics } = this.c;
    const pivot = p.clone().setY(p.y + D.camH);
    const pitch = clamp(player.pitch - 0.18, -1.1, 0.6);
    const look = V(-Math.sin(player.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(player.yaw) * Math.cos(pitch));
    let dist = D.camD;
    const back = look.clone().negate(), h = physics.ray(pivot, back, dist + 0.3, v.col, STAND_QUERY);
    if (h) dist = Math.max(1.5, h.toi - 0.4);
    camera.position.copy(pivot).addScaledVector(back, dist);
    camera.rotation.order = 'YXZ'; camera.rotation.set(pitch, player.yaw, 0);
    return true;
  }
  // ───── 튕겨 나감 (오토바이 충돌) ─────
  //   내 몸이 래그돌이 되어 앞으로 날아감 → 땅에 떨어질 때 속도만큼 크게 다침 → 멈추면 엎드린 채 조작이 돌아옴
  launchRider(v, sp, sgn) {
    const s = this.c.rider?.(), { player, hud, audio } = this.c; if (!s || !this.ride) return;
    const f = V(Math.sin(v.yaw), 0, Math.cos(v.yaw)).multiplyScalar(sgn), at = v.curr.clone().addScaledVector(f, -0.25); at.y += 0.45;
    v.seats[this.ride.i] = null; this.ride = null; v.crew.visible = false; if (v.crewFp) v.crewFp.visible = false; this.engine(0); this.ui.el.hidden = true;
    s.reset(false); s.ring.visible = false; s.rifle.visible = false; s.lastP = null; s.root.visible = true;
    s.root.position.copy(at); s.root.rotation.y = Math.atan2(-f.x, -f.z); s.update(0.016, at.clone().add(f)); s.root.position.copy(at); s.root.updateMatrixWorld(true);
    s.alive = false; s.hp = 0; s.deathT = 0; s.pooled = true; s.vel = V(); s.die({ dir: f, force: 1 });
    const R0 = s.ragdoll, vel = f.clone().multiplyScalar(4 + sp * 0.42).setY(4.6 + sp * 0.15), ax = V(f.z, 0, -f.x).multiplyScalar(rnd(3, 5.5));   // 앞으로 구르며
    R0.vmax = 30; for (const p of R0.parts) { p.body.setLinvel(vel, true); p.body.setAngvel(ax, true); }
    player.ride = { fly: true }; player.collider.setCollisionGroups(0); this.c.weapons.hidden = true; player.dive = null;
    const c = R0.center(); this.fly = { s, t: 0, p0: c.clone(), p1: c.clone(), vel: vel.clone(), landed: false, after: 0 };
    hud.toast('튕겨 나감!', 1.2); audio.land?.(1); this.c.effects.shake = Math.max(this.c.effects.shake, 0.9);
  }
  flyStep(dt) {
    const F = this.fly, R0 = F.s.ragdoll, { player, physics, hud, audio, effects } = this.c; if (!R0) { this.endFly(); return; }
    R0.snap(); F.t += dt;
    const c = R0.center(), b = R0.byName.chest.body.linvel(); F.p0.copy(F.p1); F.p1.copy(c);
    const near = physics.ray(c, { x: 0, y: -1, z: 0 }, 0.55, null, STAND_QUERY);
    if (!F.landed && F.t > 0.25 && near) {   // 땅에 떨어짐: 부딪치기 직전 속도로 피해
      F.landed = true; R0.vmax = 7; const sp = F.vel.length(), dmg = clamp(10 + sp * 2.1, 24, 68) * this.crashMul;
      player.damage(dmg, performance.now(), 'crash'); player.lastCause = 'grenade'; hud.toast(`땅에 떨어짐 — 피해 ${Math.round(dmg)}`, 1.6);
      audio.land?.(1); effects.shake = Math.max(effects.shake, 0.8);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; effects.emit(V(near.point.x, near.point.y + 0.15, near.point.z), { vel: [Math.cos(a) * rnd(2, 4), rnd(0.4, 1.2), Math.sin(a) * rnd(2, 4)], life: rnd(0.8, 1.4), size: [0.5, 1.8], tex: 'dust', color: 0x8d8576, opacity: 0.5, drag: 2 }); }
    }
    F.vel.set(b.x, b.y, b.z);
    // 내 몸(판정 · 적이 노리는 자리)도 같이
    const q = { x: c.x, y: c.y + 0.2, z: c.z }; player.body.setTranslation(q, true); player.body.setNextKinematicTranslation(q);
    player.vel.set(0, 0, 0); player.currEye.set(c.x, c.y + RAG_EYE, c.z);
    if (F.landed) F.after += dt;
    if ((F.landed && ((F.after > 0.9 && F.vel.length() < 0.8) || F.after > 2.6)) || F.t > 8 || c.y < -30) this.endFly();
  }
  // 엎드린 자세로 조작이 돌아옴: 벽 속에 끼지 않는 가까운 자리
  endFly() {
    const F = this.fly; if (!F) return; this.fly = null;
    const { player, physics } = this.c, c = F.p1, r = 0.35;
    F.s.reset(false); F.s.root.visible = false; F.s.root.position.y = -60;
    let spot = null;
    for (const d of [0, 0.5, 1, 1.6]) { for (let i = 0; i < (d ? 8 : 1) && !spot; i++) {
      const x = c.x + Math.cos(i * 0.785) * d, z = c.z + Math.sin(i * 0.785) * d, h = physics.ray({ x, y: c.y + 0.5, z }, { x: 0, y: -1, z: 0 }, 5, null, STAND_QUERY); if (!h) continue;
      if (!physics.world.intersectionWithShape({ x, y: h.point.y + r + 0.08, z }, { x: 0, y: 0, z: 0, w: 1 }, new R.Ball(r), undefined, STAND_QUERY)) spot = V(x, h.point.y, z);
    } if (spot) break; }
    if (!spot) { const h = physics.ray({ x: c.x, y: c.y + 30, z: c.z }, { x: 0, y: -1, z: 0 }, 60, null, STAND_QUERY); spot = V(c.x, h ? h.point.y : 0, c.z); }
    player.ride = null; this.restoreGroups(); player.setStance(2); this.restoreGroups();
    const p = { x: spot.x, y: spot.y + player.hh + 0.35 + 0.05, z: spot.z };
    player.body.setTranslation(p, true); player.body.setNextKinematicTranslation(p); player.vel.set(0, 0, 0);
    player.jumpQueued = player.diveQueued = false; player.stanceQueued = -1; player.diveRec = 0.4;
    player.computeEye(player.currEye); player.prevEye.copy(player.currEye); this.c.weapons.hidden = false;
  }
  eject() { if (this.ride) this.exit(true); this.endFly(); }
  clear() {
    this.eject();
    for (let i = this.list.length - 1; i >= 0; i--) this.remove(this.list[i], i);
    for (const d of this.drops) { if (d.plane) this.root.remove(d.plane.g); if (d.load) this.root.remove(d.load.g); }
    this.drops = []; this.root.clear(); this.engine(-1);
  }
}
Object.assign(PlayerVehicles.prototype, postMethods);
