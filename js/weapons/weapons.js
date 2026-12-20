// 무기 시스템: 사격, 재장전, 교체, 정조준, 반동, 투척
import * as THREE from 'three';
import { WEAPONS, SLOT_ORDER } from './config.js';
import { buildViewmodels } from './models.js';
import { solveThrow } from './grenade.js';
import { PLAYER_QUERY } from '../physics.js';
import { settings } from '../settings.js';
import { Shells } from './shells.js';

const DEG = Math.PI / 180;
const THROW_T = 0.7; // 던진 뒤 다음 수류탄을 다시 쥘 때까지(초)
const lerp = (a, b, t) => a + (b - a) * t;

export class Weapons {
  constructor(kit, ctx) {
    this.ctx = ctx; // { physics, effects, audio, dummies, grenades, hud, player, camera, input, aim, stats }
    this.vmScene = new THREE.Scene();
    this.vmCam = new THREE.PerspectiveCamera(46, 1, 0.01, 10); this.vmFov = 45; this.vmFovAds = 38;
    // 1인칭 조명 (밤): 주광은 가까운 가로등 방향·세기를 따라감(night.js), 달빛 테두리광, 약한 하늘광, 총구 섬광
    const hemi = new THREE.HemisphereLight(0x8fa4c0, 0x2a2620, 0.22); this.vmScene.add(hemi);
    const key = new THREE.DirectionalLight(0xffd6b0, 0.6); key.position.set(-1.0, 1.5, 0.8); this.vmScene.add(key);
    const rim = new THREE.DirectionalLight(0x9fb8e0, 0.35); rim.position.set(1.4, 0.7, -1.4); this.vmScene.add(rim);
    const flash = new THREE.PointLight(0xffb060, 0, 3, 2); flash.position.set(0.1, 0.02, -0.9); this.vmScene.add(flash);
    this.vmLights = { hemi, key, rim, flash };
    this.models = buildViewmodels(kit);
    for (const v of Object.values(this.models)) this.vmScene.add(v.root);

    this.state = {};
    for (const k of SLOT_ORDER) {
      const w = WEAPONS[k];
      this.state[k] = w.kind === 'gun' ? { mag: w.mag, reserve: w.reserve } : w.kind === 'melee' ? {} : { count: w.count };
    }
    this.current = 'rifle'; this.previous = 'pistol';
    this.models.rifle.root.visible = true;
    this.switchT = 0; this.switchTo = null; this.raise = 1;
    this.reloadT = 0; this.reloadDur = 0;
    this.cooldown = 0; this.prevFire = false;
    this.adsT = 0; this.bloom = 0;
    this.recoil = 0; this.recoilYaw = 0; this.kick = 0;
    this.cookT = -1; this.throwAnim = 0; this.throwSince = -1;
    this.sway = new THREE.Vector2(); this.lastYaw = 0; this.lastPitch = 0;
    this.muzzleT = 0;
    this.stabT = -1; this.quickBack = null; this.quickPending = false; this.hidden = false; this.tdT = -1;
    // 탄피 (바닥 탄피는 월드 장면에)
    this.shells = new Shells(this.vmScene, ctx.scene, ctx.physics);
    this.shells.onBounce = (k, kind) => ctx.audio.casing?.(k, kind);
  }

  get def() { return WEAPONS[this.current]; }
  get cur() { return this.state[this.current]; }
  isReloading() { return this.reloadT > 0; }
  adsAmount() { return this.adsT; }

  select(key) {
    if (key === this.current && !this.switchTo) return;
    if (this.stabT >= 0) return;
    const w = WEAPONS[key];
    if (w.kind === 'throw' && this.state[key].count <= 0) { this.ctx.hud.toast(`${w.short} 없음`); return; }
    if (this.cookT >= 0) return; // 쿠킹 중에는 교체 불가
    if (this.reloadT > 0) this.ctx.audio.stopReload?.();
    this.switchTo = key; this.switchT = 0; this.reloadT = 0; this.throwSince = -1;
    this.ctx.audio.swap();
  }
  selectSlot(n) { this.select(SLOT_ORDER[n - 1]); }
  next() {
    const i = SLOT_ORDER.indexOf(this.switchTo || this.current);
    const n = SLOT_ORDER.length;
    for (let k = 1; k <= n; k++) { const key = SLOT_ORDER[(i + k) % n]; if (WEAPONS[key].kind !== 'throw' || this.state[key].count > 0) { this.select(key); return; } }
  }
  quickSwap() { this.select(this.previous); }
  // 빠른 근접 공격 (F): 대거를 꺼내 한 번 찌르고 원래 무기로
  quickMelee() {
    if (this.cookT >= 0 || this.stabT >= 0) return;
    if (this.current === 'knife' && !this.switchTo) { this.quickPending = true; return; }
    this.quickBack = this.switchTo || this.current; this.quickPending = true; this.select('knife');
  }

  reload() {
    const w = this.def, s = this.cur;
    if (w.kind !== 'gun' || this.reloadT > 0 || this.switchTo || s.mag >= w.mag || s.reserve <= 0) return;
    this.reloadDur = s.mag === 0 ? w.reloadEmpty : w.reload; this.reloadT = this.reloadDur;
    this.ctx.audio.reload(this.reloadDur, this.current === 'pistol' ? 'pistol' : 'rifle');
  }

  refill() {
    for (const k of SLOT_ORDER) {
      const w = WEAPONS[k];
      if (w.kind === 'gun') { this.state[k].reserve = w.reserve; this.state[k].mag = w.mag; }
      else if (w.kind === 'throw') this.state[k].count = Math.max(this.state[k].count, w.count);
    }
  }

  update(dt, { fire, ads, sprinting, autoFire, crawling = false }) {
    const { player, input } = this.ctx;
    const w = this.def;

    // ─ 맨손 제압: 무기를 내리고 두 손 동작 ─
    if (this.tdT >= 0) {
      this.tdT += dt;
      const h = this.models.hands, o = h.anim.takedown(this.tdT);
      h.root.position.set(...o.p); h.root.rotation.set(...o.r);
      if (this.tdT >= 1.3) { this.tdT = -1; h.root.visible = false; this.hidden = false; this.raise = 0; }
    }

    if (this.wristT >= 0) { this.wristT += dt; if (this.wristT > 2.5) this.wristT = -1; }
    // ─ 무기 교체 애니메이션 ─
    if (this.switchTo) {
      this.switchT += dt;
      const ST = this.switchTo === 'knife' || this.quickBack ? 0.1 : 0.18;   // 대거는 빨리 꺼냄
      this.raise = Math.max(0, 1 - this.switchT / ST);
      if (this.switchT >= ST) {
        this.models[this.current].root.visible = false;
        if (WEAPONS[this.current].kind === 'gun') this.previous = this.current;
        this.current = this.switchTo; this.switchTo = null; this.switchT = 0; this.raise = 0;
        this.models[this.current].root.visible = true;
        this.cooldown = 0; this.prevFire = true;
        if (this.current === 'knife' && this.quickPending) this.raise = 0.7;
      }
    } else this.raise = Math.min(1, this.raise + dt / (this.current === 'knife' ? 0.12 : 0.22));

    // ─ 재장전 ─
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) {
        const s = this.cur, need = w.mag - s.mag, take = Math.min(need, s.reserve);
        s.mag += take; s.reserve -= take; this.reloadT = 0;
      }
    }

    // 엎드려 기는 중에는 무기를 내리고 쏘지 못함 (달리기와 같은 자세)
    if (crawling) sprinting = true;
    const ready = !this.switchTo && this.raise >= (this.current === 'knife' ? 0.85 : 0.98) && this.reloadT <= 0 && !this.hidden;
    const wantAds = ads && !this.switchTo && this.reloadT <= 0 && w.kind === 'gun' && !sprinting;
    this.adsT = Math.max(0, Math.min(1, this.adsT + (wantAds ? 1 : -1) * dt / (w.adsTime || 0.2)));

    this.cooldown -= dt;
    const firing = fire || autoFire;
    if (w.kind === 'gun') {
      const s = this.cur;
      const pull = w.auto ? firing : (firing && !this.prevFire);
      if (pull && ready && !sprinting) {
        if (s.mag > 0) {
          if (this.cooldown <= 0) { this.shoot(); s.mag--; this.cooldown += 60 / w.rpm; if (!w.auto) this.cooldown = Math.max(this.cooldown, 60 / w.rpm); }
        } else if (fire && !this.prevFire) { this.ctx.audio.empty(); if (s.reserve > 0) this.reload(); }
      }
      if (this.cooldown < 0) this.cooldown = 0;
      if (s.mag === 0 && s.reserve > 0 && ready && !firing && this.reloadT <= 0) this.reload(); // 빈 탄창 자동 재장전
    } else if (w.kind === 'melee') {
      this.updateMelee(dt, fire, ready && !crawling);
    } else {
      this.updateThrowable(dt, fire, ready);
    }
    this.prevFire = firing;

    // 반동 회복
    this.recoil *= Math.exp(-6 * dt); this.recoilYaw *= Math.exp(-6 * dt);
    this.bloom = Math.max(0, this.bloom - dt * 3.5);
    this.kick *= Math.exp(-18 * dt);
    if (this.throwSince >= 0) { this.throwSince += dt; if (this.throwSince > THROW_T) this.throwSince = -1; }
    this.throwAnim = this.throwSince >= 0 ? 1 - this.throwSince / THROW_T : 0;
    if (this.muzzleT > 0) { this.muzzleT -= dt; if (this.muzzleT <= 0) { const m = this.models[this.current]; if (m.flash) m.flash.visible = false; if (m.flame) m.flame.visible = false; } }

    this.pose(dt, sprinting);
  }

  // 카메라 방향 기준 사격
  shoot() {
    const { camera, physics, effects, audio, dummies, player, hud, stats } = this.ctx;
    const w = this.def;
    const moving = player.moving > 0.5 ? w.moveSpread : 0;
    const spread = lerp(w.hipSpread + moving + this.bloom, w.adsSpread + this.bloom * 0.25, this.adsT) * (player.crouched ? 0.75 : 1);
    const dir = new THREE.Vector3(0, 0, -1);
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread * DEG;
    dir.set(Math.cos(a) * Math.tan(r), Math.sin(a) * Math.tan(r), -1).normalize().applyQuaternion(camera.quaternion);
    const origin = camera.position.clone();
    stats.shots++;
    this.ctx.onShot?.(origin, !!w.quiet);

    // 표적 판정 (Three 레이캐스트) vs 지형 (Rapier)
    const rc = new THREE.Raycaster(origin, dir, 0, w.range);
    const hits = rc.intersectObjects(dummies.hitMeshes, false).filter(h => { const d = h.object.userData.dummy; return (d.alive || d.ragdoll) && d.root.visible; });   // 쓰러진 몸도 맞음 (추가 총상)
    const wh = physics.ray(origin, dir, w.range, player.collider, PLAYER_QUERY);
    const dHit = hits[0], wDist = wh ? wh.toi : Infinity;
    let end;
    if (dHit && dHit.distance < wDist) {
      const d = dHit.object.userData.dummy, zone = dHit.object.userData.zone;
      const mul = zone === 'head' ? w.headMul : zone === 'limb' ? w.limbMul : 1;
      // 충격: 소총이 권총보다 세고, 머리는 조금 약하게 (몸 전체가 아니라 머리만 튀므로)
      const force = (this.current === 'rifle' ? 2.2 : 1.6) * (zone === 'head' ? 0.8 : 1);
      const info = { point: dHit.point, dir, proxy: dHit.object, force };
      const live = d.alive, killed = d.hit(w.damage * mul, info);
      if (live) {
        stats.hits++;
        if (killed) { stats.kills++; if (zone === 'head') stats.heads++; audio.kill(zone === 'head'); hud.kill(zone === 'head', this.current); }
        else audio.hit(zone === 'head');
        hud.hitmarker(killed, zone === 'head');
      }
      const n = dir.clone().negate();
      if (info.surf) effects.blood(info.surf, dir, info.exit, zone); else effects.impact(dHit.point, n, 'flesh');
      end = info.surf || dHit.point;
    } else if (wh) {
      effects.impact(wh.point, wh.normal);
      end = new THREE.Vector3(wh.point.x, wh.point.y, wh.point.z);
      if (w.quiet) this.ctx.onImpact?.(end);   // 소음기: 총소리 대신 탄착음이 근처 적에게 들림
      const body = wh.collider.parent();
      if (body && body.isDynamic()) body.applyImpulseAtPoint({ x: dir.x * w.impulse, y: dir.y * w.impulse, z: dir.z * w.impulse }, wh.point, true);
    } else end = origin.clone().addScaledVector(dir, w.range);

    // 총구 위치 (월드 좌표 근사)
    const muzzleWorld = this.muzzleWorld();
    const m = this.models[this.current];
    const rifle = this.current === 'rifle';
    if (!w.quiet) {
      if (Math.random() < 0.45) effects.tracer(muzzleWorld, end);
      effects.muzzleLight(muzzleWorld);
      m.flash.visible = true; m.flash.material.rotation = Math.random() * 6.28;
      m.flash.scale.setScalar((rifle ? 0.16 : 0.11) * (0.8 + Math.random() * 0.4));
      // 앞으로 뻗는 불꽃: 길이와 굵기를 매번 다르게
      if (m.flame) { m.flame.visible = true; m.flame.rotation.z = Math.random() * 6.28; const L = (rifle ? 0.2 : 0.11) * (0.7 + Math.random() * 0.6); const W = L * (0.3 + Math.random() * 0.15); m.flame.scale.set(W, W, L); }
      this.muzzleT = 0.045;
    }
    // 총구 연기 (연사하면 쌓임, 소음기는 옅은 김만)
    effects.emit(muzzleWorld, { tex: 'smoke', life: 0.9 + Math.random() * 0.5, size: [0.04, rifle ? 0.38 : 0.2], opacity: rifle ? 0.13 : w.quiet ? 0.06 : 0.1, color: 0xd8d4cc, vel: [(Math.random() - 0.5) * 0.3, 0.35 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3], drag: 1.2 });
    this.shells.eject(m, rifle ? 'rifle' : 'pistol', this.ctx.camera);
    audio.shot(w.sound);

    // 반동
    // 반동 강화(설정): 위로 튀는 양 +40%, 좌우 흔들림 +35%, 손에 오는 충격 +30%
    const strong = settings.strongRecoil ? 1 : 0;
    const adsK = lerp(1, 0.6, this.adsT);
    this.recoil += w.recoilPitch * DEG * adsK * (1 + 0.4 * strong);
    this.recoilYaw += (Math.random() - 0.5) * 2 * w.recoilYaw * DEG * adsK * (1 + 0.35 * strong);
    this.bloom = Math.min(w.bloomMax, this.bloom + w.bloom);
    this.kick = 1 + 0.3 * strong;
  }

  muzzleWorld() {
    // 손 모델의 총구가 화면에 보이는 위치 → 같은 방향으로 월드 카메라에서 0.9m 앞
    const cam = this.ctx.camera, m = this.models[this.current];
    if (!m.muzzle) return cam.position.clone();
    m.root.updateMatrixWorld(true); this.vmCam.updateMatrixWorld(); cam.updateMatrixWorld();
    const p = m.muzzle.getWorldPosition(new THREE.Vector3()).project(this.vmCam);
    const dir = new THREE.Vector3(p.x, p.y, 0.5).unproject(cam).sub(cam.position).normalize();
    return cam.position.clone().addScaledVector(dir, 0.9);
  }

  startTakedown() {
    if (this.reloadT > 0) { this.reloadT = 0; this.ctx.audio.stopReload?.(); }
    this.stabT = -1; this.quickBack = null; this.quickPending = false; this.cookT = -1;
    this.ctx.grenades.hidePreview();
    this.tdT = 0; this.hidden = true; this.models.hands.root.visible = true;
  }
  busy() { return this.tdT >= 0 || this.cookT >= 0 || this.stabT >= 0; }

  // ─ 대거 ─
  updateMelee(dt, fire, ready) {
    const w = this.def;
    if (this.stabT >= 0) {
      const prev = this.stabT; this.stabT += dt;
      if (prev < 0.12 && this.stabT >= 0.12) this.stabHit();
      if (this.stabT >= w.rate) {
        this.stabT = -1;
        if (this.quickBack) { const b = this.quickBack; this.quickBack = null; this.select(b); }
      }
    } else if (ready && ((fire && !this.prevFire) || this.quickPending)) {
      this.quickPending = false; this.stabT = 0; this.ctx.audio.swish?.(0.05);
    }
  }
  // 찌르는 순간: 앞 2m 안, 시야 가운데 쪽의 가장 가까운 적. 뒤에서 / 눈치 못 챈 적은 한 번에
  stabHit() {
    const { camera, dummies, physics, player, effects, audio, hud, stats } = this.ctx;
    const w = this.def, eye = camera.position;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const ff = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
    const c = new THREE.Vector3();
    let best = null, bd = 1e9, bp = null;
    for (const d of dummies.list) {
      if (!d.alive || !d.root.visible || d.held) continue;
      d.chest(c);
      const to = c.clone().sub(eye), hd = Math.hypot(to.x, to.z);
      if (hd > w.reach || Math.abs(to.y) > 1.4) continue;
      if ((to.x * ff.x + to.z * ff.z) / Math.max(1e-3, hd) < (hd < 0.9 ? 0.2 : 0.72)) continue;
      const len = to.length();
      if (physics.ray(eye, to.clone().divideScalar(len), Math.max(0, len - 0.4), player.collider, PLAYER_QUERY)) continue;
      if (hd < bd) { bd = hd; best = d; bp = c.clone(); }
    }
    if (!best) return;
    const d = best, B = d.brain;
    const ef = new THREE.Vector3(-Math.sin(d.root.rotation.y), 0, -Math.cos(d.root.rotation.y));
    const toMe = new THREE.Vector3(eye.x - d.root.position.x, 0, eye.z - d.root.position.z).normalize();
    const behind = ef.dot(toMe) < -0.2, unaware = !B?.on || B.state !== 'combat';
    // 찌른 부위: 시선이 닿는 판정 메시 (머리 = 즉사, 다리 = 주저앉음, 팔 = 총 놓침)
    const rc = new THREE.Raycaster(eye, fwd, 0, w.reach + 0.6);
    const ph = rc.intersectObjects(d.hitMeshes, false)[0];
    const zone = ph?.object.userData.zone || 'body', part = ph?.object.parent?.name || '';
    if (ph) bp = ph.point.clone();
    const killed = d.hit(behind || unaware ? 999 : w.damage, { dir: fwd.clone(), force: 0.9, point: bp, zone, part, melee: true });
    effects.blood(bp, fwd, null, 'body');
    audio.stab?.();
    if (killed) { stats.kills++; if (zone === 'head') stats.heads++; audio.kill(zone === 'head'); hud.kill(zone === 'head', 'knife'); }
    else audio.hit(false);
    hud.hitmarker(killed, false);
    this.kick = 0.6;
  }

  // ─ 수류탄 / 섬광탄 ─
  throwVelocity() {
    const { camera, aim, input, player } = this.ctx;
    const w = this.def;
    const origin = camera.position.clone().add(new THREE.Vector3(0.18, -0.08, -0.6).applyQuaternion(camera.quaternion));
    const manual = performance.now() - input.lastManualPitch < 1500 || input.mouseAiming();
    let vel;
    if (aim.target && !manual) {
      vel = solveThrow(origin, aim.target.root.position.clone().add(new THREE.Vector3(0, 0.1, 0)), w.speed);
    } else if (manual) {
      // 직접 조절: 카메라가 가리키는 방향 + 약간 위로
      const p = player.pitch + 8 * DEG;
      vel = new THREE.Vector3(-Math.sin(player.yaw) * Math.cos(p), Math.sin(p), -Math.cos(player.yaw) * Math.cos(p)).multiplyScalar(w.speed);
    } else {
      const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
      const to = origin.clone().addScaledVector(fwd, 15); to.y = player.feetY();
      vel = solveThrow(origin, to, w.speed);
    }
    vel.add(new THREE.Vector3(player.vel.x, 0, player.vel.z).multiplyScalar(0.6));
    return { origin, vel };
  }

  updateThrowable(dt, fire, ready) {
    const { grenades, audio, player } = this.ctx;
    const w = this.def, s = this.cur;
    if (ready && s.count > 0 && this.throwAnim <= 0) {
      const { origin, vel } = this.throwVelocity();
      grenades.showPreview(origin, vel, player.collider, this.current === 'flash' ? 0x9fd0ff : this.cookT >= 0 ? 0xffb020 : 0xffffff);
    } else grenades.hidePreview();

    if (fire && this.cookT < 0 && ready && s.count > 0 && this.throwAnim <= 0) { this.cookT = 0; audio.pin(0.13); } // 왼손이 고리를 당기는 순간
    if (this.cookT >= 0) {
      this.cookT += dt;
      const left = w.fuse - this.cookT;
      if (left <= 0) { // 손에서 폭발
        this.cookT = -1; s.count--;
        grenades.hidePreview();
        this.ctx.onExplode(this.current, this.ctx.camera.position.clone());
        this.afterThrow();
        return;
      }
      if (!fire) {
        const { origin, vel } = this.throwVelocity();
        grenades.throw(this.current, origin, vel, left);
        s.count--; this.cookT = -1; this.throwSince = 0; this.throwAnim = 1;
        audio.throwWhoosh?.();
        grenades.hidePreview();
        this.afterThrow();
      }
    }
  }
  cookProgress() { return this.cookT >= 0 ? this.cookT / this.def.fuse : -1; }
  afterThrow() {
    if (this.cur.count <= 0) setTimeout(() => { if (this.cur.count <= 0) this.select(this.previous || 'rifle'); }, 350);
  }

  // ─ 1인칭 모델 자세 ─
  pose(dt, sprinting) {
    const { player } = this.ctx;
    const m = this.models[this.current];
    const t = this.adsT;
    const p = new THREE.Vector3(lerp(m.hip[0], m.ads[0], t), lerp(m.hip[1], m.ads[1], t), lerp(m.hip[2], m.ads[2], t));
    const hr = m.hipRot, rot = new THREE.Euler(lerp(hr[0], 0, t), lerp(hr[1], 0, t), lerp(hr[2], 0, t));
    // 흔들림 (시점 회전에 따라 지연)
    const dyaw = player.yaw - this.lastYaw, dp = player.pitch - this.lastPitch;
    this.lastYaw = player.yaw; this.lastPitch = player.pitch;
    this.sway.x = lerp(this.sway.x, Math.max(-0.04, Math.min(0.04, dyaw * 0.6)), 1 - Math.exp(-10 * dt));
    this.sway.y = lerp(this.sway.y, Math.max(-0.04, Math.min(0.04, dp * 0.6)), 1 - Math.exp(-10 * dt));
    const swayK = lerp(1, 0.15, t);
    p.x += this.sway.x * swayK; p.y -= this.sway.y * swayK; rot.z += this.sway.x * 2 * swayK;
    // 걷기 흔들림
    const bobK = Math.min(1, player.moving / 4) * (player.grounded ? 1 : 0.2) * lerp(1, 0.12, t);
    p.x += Math.cos(player.bob) * 0.012 * bobK; p.y += Math.abs(Math.sin(player.bob)) * 0.012 * bobK;
    // 달리기
    if (!this.sprintT) this.sprintT = 0;
    this.sprintT = lerp(this.sprintT, sprinting ? 1 : 0, 1 - Math.exp(-10 * dt));
    p.x -= 0.05 * this.sprintT; p.y -= 0.04 * this.sprintT; rot.y += 0.55 * this.sprintT; rot.x -= 0.25 * this.sprintT;
    // 반동
    p.z += this.kick * lerp(0.035, 0.02, t); rot.x += this.kick * lerp(0.06, 0.015, t);
    // 재장전 (키프레임: 효과음 시각에 맞춘 손·탄창·총 움직임)
    let slideZ = null;
    if (m.anim?.reload) {
      const o = m.anim.reload(this.reloadT > 0 ? this.reloadDur - this.reloadT : -1, this.reloadDur, this.cur.mag === 0);
      if (o) { p.x += o.p[0]; p.y += o.p[1]; p.z += o.p[2]; rot.x += o.r[0]; rot.y += o.r[1]; rot.z += o.r[2]; if (o.slide != null) slideZ = o.slide; }
    }
    // 투척: 핀 뽑기 → 뒤로 젖힘 → 던짐 → 다음 것 꺼냄
    if (m.anim?.throw) {
      const o = m.anim.throw(this.cookT, this.throwSince, this.cur.count > 0);
      if (o) { p.x += o.p[0]; p.y += o.p[1]; p.z += o.p[2]; rot.x += o.r[0]; rot.y += o.r[1]; rot.z += o.r[2]; }
    }
    // 손목 단말기 확인 (인트로): wristT 초
    if (m.anim?.wrist) {
      const o = m.anim.wrist(this.wristT ?? -1);
      if (o) { p.x += o.p[0]; p.y += o.p[1]; p.z += o.p[2]; rot.x += o.r[0]; rot.y += o.r[1]; rot.z += o.r[2]; }
    }
    if (m.anim?.stab) {
      const o = m.anim.stab(this.stabT);
      if (o) { p.x += o.p[0]; p.y += o.p[1]; p.z += o.p[2]; rot.x += o.r[0]; rot.y += o.r[1]; rot.z += o.r[2]; }
    }
    if (m.slide) m.slide.position.z = m.slide.userData.base.z + (slideZ ?? (this.cur.mag === 0 ? 0.03 : this.kick * 0.03));
    // 교체
    const down = Math.max(1 - this.raise, this.cineDown || 0);   // cineDown: 컷신에서 총을 내림 (0 ~ 1)
    p.y -= down * 0.3; rot.x -= down * 0.7;
    m.root.position.copy(p); m.root.rotation.copy(rot);
    m.root.visible = !this.hidden;
    // 정조준 시 손 모델 시야각도 좁힘
    this.vmCam.fov = lerp(this.vmFov ?? 46, this.vmFovAds ?? 38, t);
    this.vmCam.updateProjectionMatrix();
  }
}
