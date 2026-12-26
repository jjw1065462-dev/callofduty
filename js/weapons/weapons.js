// 무기 시스템: 사격, 재장전, 교체, 정조준, 반동, 투척
import * as THREE from 'three';
import { WEAPONS, SLOT_ORDER, PACKS, loadout, RECOIL } from './config.js';
import { extraReserve } from '../meta/hangar.js';
import { Fire } from './fire.js';
import { buildViewmodels } from './models.js';
import { solveThrow } from './grenade.js';
import { gunMesh } from './gunSkins.js';
import { LaserGuide } from './laserGuide.js';
import { R, PLAYER_QUERY, SMALL_QUERY, PROJECTILE_GROUPS } from '../physics.js';
import { settings } from '../settings.js';
import { Shells } from './shells.js';
import { RaidGear } from './raidGear.js';

const DEG = Math.PI / 180;
const THROW_T = 0.7; // 던진 뒤 다음 수류탄을 다시 쥘 때까지(초)
const lerp = (a, b, t) => a + (b - a) * t;
const _arc = new THREE.Vector3();

export class Weapons {
  constructor(kit, ctx) {
    this.banned = new Set();   // 모드가 막은 무기 (급습: 대거 · 수류탄)
    this.ctx = ctx; // { physics, effects, audio, dummies, grenades, hud, player, camera, input, aim, stats }
    this.vmScene = new THREE.Scene();
    this.vmCam = new THREE.PerspectiveCamera(46, 1, 0.01, 10); this.vmFov = 45; this.vmFovAds = 38;
    // 1인칭 조명 (밤): 주광은 가까운 가로등 방향·세기를 따라감(night.js), 달빛 테두리광, 약한 하늘광, 총구 섬광
    const hemi = new THREE.HemisphereLight(0x8fa4c0, 0x2a2620, 0.22); this.vmScene.add(hemi);
    const key = new THREE.DirectionalLight(0xffd6b0, 0.6); key.position.set(-1.0, 1.5, 0.8); this.vmScene.add(key);
    const rim = new THREE.DirectionalLight(0x9fb8e0, 0.35); rim.position.set(1.4, 0.7, -1.4); this.vmScene.add(rim);
    const flash = new THREE.PointLight(0xffb060, 0, 3, 2); flash.position.set(0.1, 0.02, -0.9); this.vmScene.add(flash);
    this.vmLights = { hemi, key, rim, flash };
    this.gear = new RaidGear(this);   // 급습: 램 · 방패 · 소음기
    this.models = buildViewmodels(kit, { gear: !!ctx.raidGear });
    for (const v of Object.values(this.models)) this.vmScene.add(v.root);
    this.dressLoadout();

    this.state = {};
    for (const k of Object.keys(WEAPONS)) {
      const w = WEAPONS[k];
      this.state[k] = w.kind === 'gun' ? { mag: w.mag, reserve: w.reserve } : w.kind === 'melee' || w.kind === 'none' ? {} : { count: w.count };
    }
    this.pack = null; this.fuelMul = 1; this.ammoMul = 1; this.recoilMul = 1; this.meleeMul = 1; this.magBonus = 0; this.magBonus2 = 0; this.swapMul = 1; this.gripK = 1;   // 증강 (main.js applyLoadout)
    this.hoseT = 0; this.hoseOn = false; this.tankT = 0;   // 배낭 칸 { key, fuel, max }
    this.current = SLOT_ORDER[0]; this.previous = SLOT_ORDER[1];
    this.models[this.current].root.visible = true;
    this.cycT = -1; this.rl = null; this.breath = 1; this.holdBreath = false; this.scopeSway = new THREE.Vector2(); this.swayT = 0;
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
    this.guide = new LaserGuide(ctx);   // 유도 미사일 조준기
    this.fire = new Fire(ctx);   // 화염방사기 · 불붙은 적 · 바닥 불
  }
  // 지금 고른 무기들의 실사 모델을 받아 입힘 (한 번 받은 것은 그대로 둠)
  dressLoadout() { for (const k of SLOT_ORDER) this.ctx.grenades?.dress(k); return Promise.all(SLOT_ORDER.map(k => this.models[k]?.dress())); }
  // ─ 지원 무기 (3번 칸): 스트라타젬 보급 포드에서 받음. 하나만 들 수 있음 ─
  giveSupport(key, ammo = null) {
    const old = SLOT_ORDER[2];
    if (this.current === old || this.switchTo === old) { this.models[old] && (this.models[old].root.visible = false); this.current = SLOT_ORDER[0]; this.switchTo = null; this.models[this.current].root.visible = true; this.reloadT = 0; this.rl = null; this.cycT = -1; }
    if (this.previous === old) this.previous = SLOT_ORDER[0];
    loadout.setSupport(key); this.dressLoadout();
    const w = WEAPONS[key];
    this.state[key] = ammo ? { ...ammo } : { mag: w.mag, reserve: w.reserve };
    this.ctx.hud.buildSlots?.();
    this.select(key);
  }
  clearSupport() {
    const old = SLOT_ORDER[2]; if (old === 'nosupport') return null;
    const ammo = { ...this.state[old] };
    if (this.current === old || this.switchTo === old) { this.models[old].root.visible = false; this.current = SLOT_ORDER[0]; this.switchTo = null; this.models[this.current].root.visible = true; this.reloadT = 0; this.rl = null; this.cycT = -1; this.ctx.audio.flame?.(false); this.spinV = 0; this.ctx.audio.spin?.(0); }
    if (this.previous === old) this.previous = SLOT_ORDER[1];
    loadout.setSupport(null);
    this.ctx.hud.buildSlots?.();
    return { key: old, ammo };
  }

  // ─ 배낭 칸: 하나만 멤 · 이어지는 지원 무기(PACKS.feeds)는 배낭 연료부터 씀 ─
  packMax(key) { return Math.round(PACKS[key].max * (key === 'ammopack' ? this.ammoMul : key === 'fuelpack' ? this.fuelMul || 1 : 1)); }
  givePack(key, fuel = null) { const max = this.packMax(key); this.pack = { key, fuel: Math.max(0, Math.min(max, fuel ?? max)), max }; this.hoseOn = false; }
  dropPack() { const p = this.pack; this.pack = null; this.hoseOn = false; this.hoseT = 0; return p && { key: p.key, fuel: p.fuel }; }
  clearGear() { this.dropPack(); return this.clearSupport(); }   // 지원 무기 + 배낭 (판이 끝나거나 새로 시작할 때)
  // 이 무기에 호스로 이어진 배낭 (연료가 남았을 때만)
  // 쏠 탄이 남았는지 (맥시건은 배낭에서만)
  loaded(w = this.def, s = this.cur) { return !!this.feed(w) || (!w.packOnly && s.mag > 0); }
  // 예비 탄 최대치: 지원 무기는 수송기 '탄약 적재' 강화만큼 · 주무기와 보조무기는 탄약 조끼 증강의 탄창 수만큼 더
  maxReserve(k) { const w = WEAPONS[k]; return w.reserve + (k === SLOT_ORDER[2] ? extraReserve(w, this.supBonus) : k === SLOT_ORDER[0] || k === SLOT_ORDER[1] ? (k === SLOT_ORDER[0] ? this.magBonus : this.magBonus2) * (w.perShell ? w.mag : w.mag === 1 ? 6 : w.mag === 2 ? 4 : w.mag) : 0); }
  feed(w = this.def) { const P = this.pack; return P && w.pack === P.key && P.fuel > 0 ? P : null; }

  // 빈 발사관을 버림: 몸 오른쪽 앞으로 던져져 바닥에 구름 · 지원 무기 칸은 비고 주무기로 돌아감
  toss(key) {
    this.tossT = undefined; const { camera, scene, physics, player, audio } = this.ctx;
    const o = camera.position.clone().add(new THREE.Vector3(0.3, -0.25, -0.5).applyQuaternion(camera.quaternion)), q = camera.quaternion.clone();
    this.clearSupport(); audio.swap?.();
    if (this.arcOn) { this.ctx.grenades.hidePreview(); this.arcOn = false; }
    const big = WEAPONS[key].mag > 1, W = physics.world, d = new THREE.Vector3(1.6, 0.9, -1.6).applyQuaternion(q);
    const body = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(o.x, o.y, o.z).setRotation(q).setLinvel(d.x + player.vel.x, d.y, d.z + player.vel.z).setAngvel({ x: 1.5, y: 3 * (Math.random() - 0.3), z: -2 }).setLinearDamping(0.2).setAngularDamping(0.8));
    W.createCollider(R.ColliderDesc.cuboid(...(big ? [0.12, 0.11, 0.42] : [0.05, 0.05, 0.4])).setMass(big ? 7 : 2.4).setFriction(1).setRestitution(0.15).setCollisionGroups(PROJECTILE_GROUPS), body);
    const g = new THREE.Group(); g.position.copy(o); g.quaternion.copy(q); scene.add(g);
    gunMesh(key, true).then((m) => { m.position.y = big ? -0.1 : -0.045; m.traverse(x => { if (x.isMesh) x.castShadow = true; }); g.add(m); }).catch(() => {});
    (this.tubes ||= []).push({ g, body, t: 0 }); if (this.tubes.length > 8) this.dropTube(0);
  }
  dropTube(i) { const T = this.tubes[i]; this.ctx.scene.remove(T.g); if (T.body) this.ctx.physics.world.removeRigidBody(T.body); this.tubes.splice(i, 1); }
  updateTubes(dt) {
    for (let i = (this.tubes?.length || 0) - 1; i >= 0; i--) {
      const T = this.tubes[i]; T.t += dt; if (T.t > 90) { this.dropTube(i); continue; }
      if (!T.body) continue;
      const t = T.body.translation(), q = T.body.rotation(); T.g.position.set(t.x, t.y, t.z); T.g.quaternion.set(q.x, q.y, q.z, q.w);
      if (T.body.isSleeping() || T.t > 8) { this.ctx.physics.world.removeRigidBody(T.body); T.body = null; }
    }
  }

  get def() { return this.defOf(this.current); }
  defOf(key) { return this.gear.def(key) || WEAPONS[key]; }
  // 급습: 소음기 소총 + 소음 권총으로 고정 (고른 무기는 그대로 저장해 둠). p 가 없으면 원래대로
  fixLoadout(p, s) {
    for (const k of SLOT_ORDER) if (this.models[k]) this.models[k].root.visible = false;
    if (p) loadout.fix(p, s); else loadout.unfix();
    this.dressLoadout(); this.interrupt(); this.current = SLOT_ORDER[0]; this.previous = SLOT_ORDER[1]; this.switchTo = null; this.models[this.current].root.visible = true;
    this.ctx.hud.buildSlots?.();
  }
  // 재장전 · 노리쇠 동작을 끊음
  interrupt() { if (this.reloadT > 0) this.ctx.audio.stopReload?.(); this.reloadT = 0; this.rl = null; this.cycT = -1; }
  // 로비에서 주무기를 바꿈: 들고 있던 주무기면 바로 새 총으로
  setPrimary(p) {
    const old = SLOT_ORDER[0]; if (p === old) return;
    loadout.set(p); this.dressLoadout();
    if (SLOT_ORDER[0] !== p) return;
    if (this.current === old) { this.models[old].root.visible = false; this.current = p; this.models[p].root.visible = true; this.reloadT = 0; this.rl = null; this.cycT = -1; }
    if (this.previous === old) this.previous = p;
    this.ctx.hud.buildSlots?.();
  }
  // 로비에서 보조무기를 바꿈
  setSecondary(p) {
    const old = SLOT_ORDER[1]; if (p === old) return;
    loadout.setSecondary(p); this.dressLoadout();
    if (SLOT_ORDER[1] !== p) return;
    if (this.current === old) { this.models[old].root.visible = false; this.current = p; this.models[p].root.visible = true; this.reloadT = 0; this.rl = null; this.cycT = -1; }
    if (this.previous === old) this.previous = p;
    this.ctx.hud.buildSlots?.();
  }
  // 로비에서 수류탄 종류를 바꿈 (4번 칸)
  setGrenade(g) {
    const old = SLOT_ORDER[3]; if (g === old) return;
    loadout.setGrenade(g); this.dressLoadout();
    if (SLOT_ORDER[3] !== g) return;
    if (this.current === old) { this.models[old].root.visible = false; this.current = SLOT_ORDER[0]; this.models[this.current].root.visible = true; }
    if (this.previous === old) this.previous = SLOT_ORDER[0];
    this.ctx.hud.buildSlots?.();
  }
  // 근접 무기를 바꿈 (6번 칸)
  setMelee(m) {
    const old = SLOT_ORDER[5]; if (m === old) return;
    loadout.setMelee(m); this.dressLoadout();
    if (SLOT_ORDER[5] !== m) return;
    this.stabT = -1; this.quickPending = false; if (this.quickBack) this.quickBack = null;
    if (this.current === old || this.switchTo === old) { this.models[old].root.visible = false; this.switchTo = null; this.current = SLOT_ORDER[0]; this.models[this.current].root.visible = true; }
    if (this.previous === old) this.previous = SLOT_ORDER[0];
    this.ctx.hud.buildSlots?.();
  }
  // 정조준 화면(조준경)이 덮을 만큼 들여다보는 중
  scoped() { return !!this.def.scope && this.adsT > 0.92 && this.cycT < 0 && this.reloadT <= 0; }
  get cur() { return this.state[this.current]; }
  isReloading() { return this.reloadT > 0; }
  adsAmount() { return this.adsT; }

  select(key) {
    if (key === this.current && !this.switchTo) return;
    if (this.stabT >= 0) return;
    if (this.banned.has(key)) { if (this.gear.shield && key === SLOT_ORDER[0]) this.ctx.hud.toast('방패를 들면 보조무기만 쓸 수 있습니다', 1.4); return; }
    if (this.gear.busy) return;
    const w = WEAPONS[key];
    if (w.kind === 'none') { this.ctx.hud.toast('지원 무기 없음 · 강습 작전에서 스트라타젬으로 요청'); return; }
    if (w.kind === 'throw' && this.state[key].count <= 0) { this.ctx.hud.toast(`${w.short} 없음`); return; }
    if (this.cookT >= 0) return; // 쿠킹 중에는 교체 불가
    if (this.reloadT > 0) this.ctx.audio.stopReload?.();
    this.models[key]?.dress();   // 아직 실사 모델을 못 받았으면 (또는 받다가 실패했으면) 다시
    this.switchTo = key; this.switchT = 0; this.reloadT = 0; this.rl = null; this.cycT = -1; this.throwSince = -1;
    this.ctx.audio.swap();
  }
  selectSlot(n) { this.select(SLOT_ORDER[n - 1]); }
  next() {
    const i = SLOT_ORDER.indexOf(this.switchTo || this.current);
    const n = SLOT_ORDER.length;
    for (let k = 1; k <= n; k++) { const key = SLOT_ORDER[(i + k) % n]; if (!this.banned.has(key) && WEAPONS[key].kind !== 'none' && (WEAPONS[key].kind !== 'throw' || this.state[key].count > 0)) { this.select(key); return; } }
  }
  quickSwap() { this.select(this.previous); }
  // 빠른 근접 공격 (F): 근접 무기를 꺼내 한 번 휘두르고 원래 무기로
  quickMelee() {
    const M = SLOT_ORDER[5];
    if (this.cookT >= 0 || this.stabT >= 0 || this.banned.has(M)) return;
    if (this.stakeWait(M)) return;
    if (this.current === M && !this.switchTo) { this.quickPending = true; return; }
    this.quickBack = this.switchTo || this.current; this.quickPending = true; this.select(M);
  }

  reload() {
    const w = this.def, s = this.cur;
    if (w.kind !== 'gun' || this.gear.busy || this.reloadT > 0 || this.switchTo || s.mag >= w.mag || s.reserve <= 0 || this.cycT >= 0) return;
    if (w.perShell) {   // 한 발씩: 시간표는 update 에서 진행
      const P = w.perShell;
      this.rl = { t: 0, start: P.start, per: P.per, end: P.end, outAt: null, chamber: s.mag === 0, loaded: 0, stop: false, cyc: w.cycle?.dur || 0, pumped: false };
      this.reloadT = 1; this.reloadDur = 1;
      return;
    }
    this.reloadDur = (s.mag === 0 ? w.reloadEmpty : w.reload) * (this.reloadMul || 1) * (this.hurtReload || 1); this.reloadT = this.reloadDur;
    this.ctx.audio.reload(this.reloadDur, WEAPONS[this.current].slot === 2 ? 'pistol' : 'rifle', this.current, s.mag === 0);
    if (this.current === 'sniper' && s.mag === 0) { const B = this.models.sniper.anim.boltEvents, E3 = 0.5 * this.reloadDur + 0.25; this.ctx.audio.bolt?.(E3); }
  }

  // 이어하기: 남은 탄 · 든 무기 · 지원 무기를 적고 되돌림
  saveRun() { const s = {}; for (const k of SLOT_ORDER) if (this.state[k]) s[k] = { ...this.state[k] }; return { order: SLOT_ORDER.slice(), s, cur: this.switchTo || this.current, sup: WEAPONS[SLOT_ORDER[2]].kind === 'none' ? null : SLOT_ORDER[2], pk: this.pack && [this.pack.key, this.pack.fuel] }; }
  loadRun(m) {
    if (m.sup && WEAPONS[m.sup]) this.giveSupport(m.sup, m.s[m.sup]);
    if (m.pk && PACKS[m.pk[0]]) this.givePack(m.pk[0], m.pk[1]);
    for (const k in m.s) if (this.state[k] && SLOT_ORDER.includes(k)) Object.assign(this.state[k], m.s[k]);
    if (SLOT_ORDER.includes(m.cur) && !this.banned.has(m.cur) && m.cur !== this.current) this.select(m.cur);
    this.ctx.hud.buildSlots?.();
  }
  refill() {
    for (const k of Object.keys(WEAPONS)) {
      const w = WEAPONS[k];
      if (w.kind === 'gun' && this.state[k]) { this.state[k].reserve = Math.max(this.maxReserve(k), w.support ? this.state[k].reserve : 0); if (!w.disposable) this.state[k].mag = w.mag; }   // 지원 무기: 수송기 '탄약 적재' 강화만큼 더 · 일회용(고폭탄 · 유도탄)은 든 발수가 전부
      else if (w.kind === 'throw') this.state[k].count = Math.max(this.state[k].count, w.count);
    }
    if (this.pack) this.pack.fuel = this.pack.max = this.packMax(this.pack.key);
    const p = this.ctx.player; if (p?.stimMax) p.stims = p.stimMax;   // 보급: 치료 주사기도 채움
  }

  // 보급 상자 하나: 지금 든 무기마다 예비 탄 절반 · 수류탄 · 주사기 (최대치까지만). 받은 양을 돌려줌
  restock({ nades = 2, stims = 2, own = false } = {}) {   // own: 메고 있는 보급 배낭에서 꺼낸 것 (배낭은 다시 안 참)
    const p = this.ctx.player, out = { ammo: false, nades: 0, stims: 0 };
    for (const k of SLOT_ORDER) {
      const w = WEAPONS[k], s = this.state[k]; if (!s) continue;
      if (w.noReload) { if (!w.packOnly && s.mag < w.mag) { s.mag = w.mag; out.fuel = true; } }   // 크리메이터: 총 안 연료
      else if (w.kind === 'gun' && w.reserve) {
        const max = this.maxReserve(k), add = w.perShell ? Math.ceil(max / 2) : Math.ceil(max / w.mag / 2) * w.mag;
        if (s.reserve < max) { s.reserve = Math.min(max, s.reserve + add); out.ammo = true; }
      } else if (w.kind === 'throw') { const m = w.max || w.count, n = Math.max(0, Math.min(k === 'flash' ? 1 : nades, m - s.count)); s.count += n; if (k !== 'flash') out.nades += n; }
    }
    if (this.pack?.key === 'suppack') { if (!own && this.pack.fuel < this.pack.max) { this.pack.fuel++; out.pack = true; } }   // 보급 배낭: 한 칸
    else if (this.pack && this.pack.fuel < this.packMax(this.pack.key)) { this.pack.fuel = this.pack.max = this.packMax(this.pack.key); if (this.pack.key === 'ammopack') out.ammo = true; else out.fuel = true; }   // 배낭: 가득
    if (p.stimMax) { out.stims = Math.max(0, Math.min(stims, p.stimMax - p.stims)); p.stims += out.stims; }
    return out;
  }
  // 보급 상자 하나 쓰기 (포드의 상자 · 보급 배낭 공통): 탄약 · 수류탄 · 주사기 + 방탄판. 받은 것을 글로 돌려줌 (모두 가득이면 빈 목록 = 안 씀)
  supplyBox(o = {}) {
    const p = this.ctx.player, g = this.restock(o), ar = Math.min(p.armorMax - p.armor, Math.ceil(p.armorMax * 0.4)); if (ar > 0) p.armor += ar;
    return [g.ammo && '탄약', g.fuel && '연료', g.nades && `수류탄 +${g.nades}`, g.stims && `주사기 +${g.stims}`, ar > 0 && `방탄 +${Math.round(ar)}`, g.pack && '배낭 보급 +1'].filter(Boolean);
  }
  // 보급 배낭에서 한 칸 꺼내 씀
  usePack() {
    const P = this.pack, { hud, audio, player } = this.ctx; if (P?.key !== 'suppack' || player.dead) return false;
    if (P.fuel <= 0) { hud.toast('보급 배낭이 비었습니다 · 보급 상자를 챙기면 한 칸씩 참', 2); audio.empty?.(); return false; }
    const got = this.supplyBox({ own: true }); if (!got.length) { hud.toast('이미 모두 가득 찼습니다', 1.6); return false; }
    P.fuel--; audio.pickup(); hud.toast(`${got.join(' · ')} · 배낭에 남은 보급 ${P.fuel}`, 2.2); return true;
  }

  update(dt, { fire, ads, sprinting, autoFire, crawling = false }) {
    const { player, input } = this.ctx;
    const w = this.def; let toss = false;
    if (this.tubes?.length) this.updateTubes(dt);
    { const M = SLOT_ORDER[5], s = this.state[M]; if (s.cd > 0) { s.cd -= dt; if (s.cd <= 0) { s.cd = 0; this.ctx.audio.hudBlip?.(1); this.ctx.hud.toast(`${WEAPONS[M].short} 재충전 완료`, 1.6); } } }
    if (this.heat > 0) this.heat = Math.max(0, this.heat - dt / 7);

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
      const ST = (WEAPONS[this.switchTo].kind === 'melee' || this.quickBack ? 0.1 : 0.18) * this.swapMul;   // 근접 무기는 빨리 꺼냄
      this.raise = Math.max(0, 1 - this.switchT / ST);
      if (this.switchT >= ST) {
        this.models[this.current].root.visible = false;
        if (WEAPONS[this.current].kind === 'gun') this.previous = this.current;
        this.current = this.switchTo; this.switchTo = null; this.switchT = 0; this.raise = 0;
        this.models[this.current].root.visible = true;
        this.cooldown = 0; this.prevFire = true;
        if (WEAPONS[this.current].kind === 'melee' && this.quickPending) this.raise = 0.7;
      }
    } else this.raise = Math.min(1, this.raise + dt / ((w.kind === 'melee' ? 0.12 : 0.22) * this.swapMul));

    // ─ 펌프 / 노리쇠 ─
    if (this.cycT >= 0) {
      const C = w.cycle, prev = this.cycT; this.cycT += dt;
      if (C && prev < C.at && this.cycT >= C.at && C.eject) this.shells.eject(this.models[this.current], C.eject, this.ctx.camera);
      if (!C || this.cycT >= C.dur) this.cycT = -1;
    }
    // ─ 한 발씩 재장전 (산탄총·유탄) ─
    if (this.rl) {
      const R = this.rl, s = this.cur, prev = R.t; R.t += dt;
      if (fire && !this.prevFire && s.mag > 0) R.stop = true;      // 쏘려고 하면 지금 넣는 탄까지만
      if (R.outAt == null && R.t >= R.start) {
        const due = Math.floor((R.t - R.start - R.per * 0.72) / R.per) + 1;   // 지금까지 밀어 넣었어야 할 발 수
        while (R.loaded < due && R.outAt == null) {
          if (s.mag < w.mag && s.reserve > 0) { s.mag++; s.reserve--; R.loaded++; this.ctx.audio.shellIn?.(!!w.proj); }
          if (s.mag >= w.mag || s.reserve <= 0 || R.stop) R.outAt = R.start + R.loaded * R.per;
        }
      }
      if (R.outAt != null) {
        const x = R.t - R.outAt;
        if (R.chamber && !R.pumped && x >= R.end) { R.pumped = true; this.ctx.audio.cycle?.('pump', this.current); }
        if (x >= R.end + (R.chamber ? R.cyc : 0)) { this.rl = null; this.reloadT = 0; }
      }
    }
    // ─ 재장전: 쓰던 탄창을 남은 탄과 함께 버리고 (탄창이 빠지는 순간부터 총이 빔) 새 탄창을 끼움 ─
    if (this.reloadT > 0 && !this.rl) {
      const s = this.cur; this.reloadT -= dt;
      if (s.mag > 0 && this.reloadT < this.reloadDur * 0.72) { s.mag = 0; this.ctx.hud.magDrop?.(); }
      if (this.reloadT <= 0) { const take = Math.min(w.mag, s.reserve); s.mag = take; s.reserve -= take; this.reloadT = 0; }
    }

    // 엎드려 기는 중에는 무기를 내리고 쏘지 못함 (달리기와 같은 자세)
    if (crawling) sprinting = true;
    // 질주 뒤 사격 전환: 달리기를 멈추고 0.2초 뒤에 쏠 수 있음 (레이스 0.1초)
    if (sprinting) this.sprintOut = 0.2 * (this.op?.sprintOut ?? 1); else if (this.sprintOut > 0) { this.sprintOut -= dt; if (w.kind === 'gun') sprinting = true; }
    // 크리메이터 + 연료통 배낭 · 맥시건 + 탄약 배낭: 처음 이을 때 호스(급탄 띠)를 끼우는 동작 · 안 쏠 때 총 안 연료를 배낭에서 채움
    const feed = this.feed(w);
    if (feed && !this.hoseOn && !this.switchTo && this.raise > 0.9) { this.hoseOn = true; this.hoseT = 0.9; this.ctx.audio.hose?.(w.packOnly); }
    if (this.hoseT > 0) this.hoseT = feed ? this.hoseT - dt : 0;
    if (feed && !w.packOnly && !fire && !autoFire && this.cur.mag < w.mag && (this.tankT += dt) > 0.05) { this.tankT = 0; this.cur.mag++; feed.fuel--; }
    const ready = !(this.hoseT > 0) && !this.switchTo && this.raise >= (w.kind === 'melee' ? 0.85 : 0.98) && this.reloadT <= 0 && !this.hidden && this.cycT < 0 && !this.gear.busy;
    const wantAds = ads && !this.gear.busy && !this.switchTo && this.reloadT <= 0 && w.kind === 'gun' && !sprinting && !(this.cycT >= 0 && w.cycle?.unscope);
    this.adsT = Math.max(0, Math.min(1, this.adsT + (wantAds ? 1 : -1) * dt / ((w.adsTime || 0.2) * (this.op?.ads ?? 1))));

    this.cooldown -= dt;
    const firing = fire || autoFire;
    // 미니건: 누르는 동안 총열이 돌아 w.spin 초 만에 다 돌면 발사. 떼면 1.4초에 걸쳐 멈춤
    let spunUp = true;
    if (w.spin) {
      const want = firing && ready && !sprinting && (!w.packOnly || !!feed);   // 맥시건: 배낭이 없으면 총열도 안 돎
      this.spinV = Math.max(0, Math.min(1, (this.spinV || 0) + (want ? dt / w.spin : -dt / 1.4)));
      spunUp = this.spinV >= 1;
      if (!spunUp) this.cooldown = Math.max(this.cooldown, 0);
      const m = this.models[this.current]; if (m.spin) m.spin.rotation.z += dt * this.spinV * this.spinV * 46;
      this.ctx.audio.spin?.(this.spinV);
    } else if (this.spinV) { this.spinV = 0; this.ctx.audio.spin?.(0); }
    if (w.kind === 'gun') {
      const s = this.cur;
      const pull = (w.auto ? firing : (firing && !this.prevFire)) && (spunUp || !this.loaded(w, s));
      if (pull && ready && !sprinting) {
        if (this.loaded(w, s)) {
          // 총열이 도는 총은 화면이 느린 기기에서도 연사가 떨어지지 않게 한 번에 여러 발 (최대 3)
          for (let n = 0; this.cooldown <= 0 && n < (w.spin ? 3 : 1) && this.loaded(w, s); n++) {
            this.shoot(); if (feed) feed.fuel--; else s.mag--; this.cooldown += 60 / w.rpm; if (!w.auto) this.cooldown = Math.max(this.cooldown, 60 / w.rpm);
            if (w.cycle) { this.cycT = 0; this.ctx.audio.cycle?.(w.cycle.sound, this.current); }
          }
        } else if (fire && !this.prevFire) { this.ctx.audio.empty(); if (s.reserve > 0) this.reload(); else if (w.packOnly) this.ctx.hud.toast(this.pack?.key === w.pack ? '배낭 탄약 없음 · 보급 상자를 챙기면 가득 찹니다' : '탄약 배낭을 메야 쏠 수 있습니다', 2); else if (w.noReload) this.ctx.hud.toast(this.pack ? '연료 없음 · 보급 상자를 챙기면 배낭이 가득 찹니다' : '연료 없음 · 연료통 배낭이나 보급 상자가 필요합니다', 2); }
      }
      if (this.cooldown < 0) this.cooldown = 0;
      if (s.mag === 0 && s.reserve > 0 && ready && !firing && this.reloadT <= 0) this.reload(); // 빈 탄창 자동 재장전
      // 저격 조준경 흔들림: 천천히 8자로 흔들림. Shift(숨 참기)로 4초 동안 거의 멈춤
      if (w.scope) {
        const sc = this.adsT > 0.5;
        this.holdBreath = sc && this.holdKey && this.breath > 0;
        this.breath = this.holdBreath ? Math.max(0, this.breath - dt / 4) : Math.min(1, this.breath + dt / (this.holdKey ? 99 : 3));
        this.swayT += dt;
        const amp = (w.scope === 'sniper' ? 0.0042 : 0.0016) * (this.holdBreath ? 0.12 : this.breath <= 0 ? 1.8 : 1) * (player.crouched ? 0.6 : player.prone ? 0.3 : 1) * (this.touchAim ? 0.45 : 1) * this.adsT;
        this.scopeSway.set(Math.sin(this.swayT * 0.9) * amp + Math.sin(this.swayT * 2.3) * amp * 0.25, Math.sin(this.swayT * 1.8) * amp * 0.7);
      } else this.scopeSway.set(0, 0);
      // 일회용 발사기: 쏘고 0.5초 뒤 빈 통을 그 자리에 버림
      if (w.disposable && s.mag <= 0 && this.reloadT <= 0) { this.tossT = (this.tossT ?? 0.5) - dt; if (this.tossT <= 0) toss = true; } else this.tossT = undefined;
    } else if (w.kind === 'melee') {
      this.updateMelee(dt, fire, ready && !crawling);
    } else {
      this.updateThrowable(dt, fire, ready);
    }
    this.prevFire = firing;
    // 화염방사기: 쏘는 동안 '화르르' 소리
    const flaming = !!w.flame && firing && this.loaded(w) && ready && !sprinting;
    if (flaming !== !!this.flaming) { this.flaming = flaming; this.ctx.audio.flame?.(flaming, (w.flame?.big || 1) > 1); }
    this.fire.update(dt);
    player.heavy = 1 - (1 - (w.heavy || 1)) * (this.op?.heavyRelief ?? 1) * this.gripK;   // 불워크: 중화기 감속 절반
    if (w.standReload && this.reloadT > 0) player.heavy = 0;   // 집속탄 로켓: 멈춰 서서 재장전

    // 반동 회복
    this.recoil *= Math.exp(-6 * dt); this.recoilYaw *= Math.exp(-6 * dt);
    this.bloom = Math.max(0, this.bloom - dt * 3.5);
    this.kick *= Math.exp(-18 * dt);
    if (this.throwSince >= 0) { this.throwSince += dt; if (this.throwSince > THROW_T) this.throwSince = -1; }
    this.throwAnim = this.throwSince >= 0 ? 1 - this.throwSince / THROW_T : 0;
    if (this.muzzleT > 0) { this.muzzleT -= dt; if (this.muzzleT <= 0) { const m = this.models[this.current]; if (m.flash) m.flash.visible = false; if (m.flame) m.flame.visible = false; } }

    this.gear.update(dt);
    this.pose(dt, sprinting);
    // 포물선 탄 (arc): 들고 있는 동안 날아갈 궤적과 떨어질 자리를 보여 줌
    const arc = w.arc && !this.hidden && !this.switchTo && this.raise > 0.9 && !sprinting && this.cur.mag > 0 && !player.dead;
    if (arc) {
      const v = _arc.set(0, 0, -1).applyQuaternion(this.ctx.camera.quaternion).multiplyScalar(w.proj.speed); v.x += player.vel.x * 0.5; v.z += player.vel.z * 0.5;
      this.ctx.grenades.showPreview(this.muzzleWorld(), v, player.collider, w.arc, w.proj.g ?? 1, 0.055);
    } else if (this.arcOn) this.ctx.grenades.hidePreview();
    this.arcOn = !!arc;
    this.guide.update(dt, w, !this.hidden && !this.switchTo && this.raise > 0.85 && !sprinting && this.cur.mag > 0 && !player.dead);
    if (toss) this.toss(this.current);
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
    if (w.dual) {   // 쌍발 권총: 총구 · 섬광 · 슬라이드를 반대쪽 총으로 바꿔 끼움
      const m = this.models[this.current], A = m.alt;
      if (A) { if (m.slide) m.slide.position.z = m.slide.userData.base.z; for (const k of ['muzzle', 'flash', 'flame', 'slide']) { const t = m[k]; m[k] = A[k]; A[k] = t; } }
    }
    this.ctx.onShot?.(origin, w.quiet || false);
    let end;
    if (w.flame) {   // 화염: 원뿔 판정 + 불꽃 줄기 (fire.js)
      this.fire.stream(origin, dir, this.muzzleWorld(), w);
      this.ctx.onShotFx?.(this.current, null, dir);   // 멀티: 동료 화면에 불꽃 줄기
      this.afterShot(w, null);
      return;
    }
    if (w.proj) {   // 유탄: 총구에서 포물선으로 날아가는 탄 (projectiles.js)
      const mw = this.muzzleWorld();
      this.ctx.launch?.(this.current, mw, dir.clone().multiplyScalar(w.proj.speed).add(new THREE.Vector3(player.vel.x, 0, player.vel.z).multiplyScalar(0.5)), w.proj.guide ? this.guide.take() : undefined);
      end = null;
    } else {
      const n = w.pellets || 1;
      let hit = false;
      const pd = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const ps = w.pelletSpread ? lerp(w.pelletSpread[0], w.pelletSpread[1], this.adsT) * DEG : 0;
      const fxE = [];   // 멀티: 동료 화면에 그릴 탄 끝 (최대 3줄기) · 1 몸 / 2 벽 / 0 허공
      for (let i = 0; i < n; i++) {
        pd.copy(dir);
        if (n > 1) { const pa = (i / n) * Math.PI * 2 + Math.random() * 0.7, pr = (i === 0 ? 0.15 : 0.45 + Math.random() * 0.55) * ps; pd.addScaledVector(rt, Math.cos(pa) * Math.tan(pr)).addScaledVector(up, Math.sin(pa) * Math.tan(pr)).normalize(); }
        const res = this.trace(origin, pd, w, i === 0 || Math.random() < 0.3);
        if (res.hit) hit = true;
        if (i === 0) end = res.end;
        if (i < 3) fxE.push([res.end, res.hit ? 1 : res.struck ? 2 : 0]);
        // 폭발탄: 맞은 곳(적 몸이면 그 몸을 따라감)에서 터짐
        if (w.boom && res.struck) this.ctx.boom?.(w.boom, res.struck.point.clone().addScaledVector(pd, -0.12), { dummy: res.struck.dummy, delay: w.boomDelay || 0, dir: pd.clone() });
      }
      if (hit) stats.hits++;
      this.ctx.onShotFx?.(this.current, fxE);
    }
    this.afterShot(w, end);
  }

  // 한 줄기 탄도: 표적(쓰러진 몸 포함) vs 지형. 관통(pierce) 무기는 사람 몇 명을 뚫고 지나감
  trace(origin, dir, w, fx, key = this.current) {   // key: 차량 무기처럼 손에 든 총이 아닐 때 (킬 표시 · 밀어내는 힘)
    const { physics, effects, audio, dummies, player, hud, stats } = this.ctx;
    const rc = new THREE.Raycaster(origin, dir, 0, w.range);
    const hits = rc.intersectObjects(dummies.hitAll, false).filter(h => { const d = h.object.userData.dummy; return (d.alive || d.ragdoll) && d.root.visible; });
    const wh = physics.ray(origin, dir, w.range, player.collider, PLAYER_QUERY);
    const wDist = wh ? wh.toi : Infinity;
    let end = null, hitAny = false, left = 1 + (w.pierce || 0), struck = null;
    const seen = new Set();
    for (const dHit of hits) {
      if (dHit.distance >= wDist || left <= 0) break;
      const d = dHit.object.userData.dummy;
      if (seen.has(d)) continue; seen.add(d);
      if (d.shield) { d.hit(0, { dir }); return { end: dHit.point, hit: hitAny, struck }; }   // 어린이: 총알이 그 자리에서 사라짐 (피 · 자국 · 명중 표시 없음)
      const zone = dHit.object.userData.zone;
      const mul = zone === 'head' ? w.headMul : zone === 'limb' ? w.limbMul : 1;
      const F = w.falloff, fk = F ? (dHit.distance <= F[0] ? 1 : dHit.distance >= F[1] ? F[2] : 1 - (1 - F[2]) * (dHit.distance - F[0]) / (F[1] - F[0])) : 1;
      const force = (w.force || (key === 'rifle' ? 2.2 : 1.6)) * (zone === 'head' ? 0.8 : 1) * (w.pellets ? 0.45 : 1);
      const info = { point: dHit.point, dir, proxy: dHit.object, force, stagger: w.stagger ?? 1, gun: w.pen ?? 1 };
      const live = d.alive, killed = d.hit(w.damage * mul * fk, info);
      if (d.alive) { if (w.ignite) this.fire.stoke(d, w.ignite); if (w.wp) this.fire.whiten(d, w.wp); }   // 소이탄 · 백린탄
      if (w.hotTracer) this.fire.lick(dHit.point, !!w.wp);
      if (live) {
        hitAny = true;
        if (killed) { stats.kills++; if (zone === 'head') stats.heads++; audio.kill(zone === 'head', dHit.distance); hud.kill(zone === 'head', key); }
        else audio.hit(zone === 'head', dHit.distance);
        hud.hitmarker(killed, zone === 'head');
      }
      if (info.surf) effects.blood(info.surf, dir, info.exit, zone); else effects.impact(dHit.point, dir.clone().negate(), 'flesh');
      end = info.surf || dHit.point;
      if (!struck) struck = { point: dHit.point.clone(), dummy: d.alive ? d : null };
      left--;
      if (left <= 0) return { end, hit: hitAny, struck };
    }
    // 차량에 맞음: 관통(pen)과 맞은 쪽 장갑 비교 → 피해 또는 튕김
    const veh = wh && this.ctx.vehicles?.fromCollider(wh.collider);
    if (veh && !veh.dead && left > 0) {
      const F = w.falloff, fk = F ? (wh.toi <= F[0] ? 1 : wh.toi >= F[1] ? F[2] : 1 - (1 - F[2]) * (wh.toi - F[0]) / (F[1] - F[0])) : 1;
      const r = this.ctx.vehicles.hit(veh, w.damage * fk, w.pen ?? 1, wh.point, dir);
      if (r.mul > 0) { hitAny = true; hud.hitmarker(veh.dead, false); audio.hitMetal(wh.toi) || audio.hit(false, wh.toi); }
      else this.ctx.vehicles.bounceNote(veh, w.pen ?? 1, r.armor);
    }
    if (wh) {
      const paper = this.ctx.onWorldHit?.(wh.collider, wh);   // 훈련 표적 (true = 종이: 구멍은 표적이 직접 그림)
      if ((fx || !end) && !paper) { effects.impact(wh.point, wh.normal); if (!veh) { const A = audio.at(wh.point); audio.wall(A.dist, A.pan); } }
      if (w.hotTracer) this.fire.lick(wh.point, !!w.wp);
      end = end || new THREE.Vector3(wh.point.x, wh.point.y, wh.point.z);
      if (!struck) struck = { point: new THREE.Vector3(wh.point.x, wh.point.y, wh.point.z), dummy: null };
      if (w.quiet) this.ctx.onImpact?.(new THREE.Vector3(wh.point.x, wh.point.y, wh.point.z));
      const body = wh.collider.parent();
      if (body && body.isDynamic()) { const k = w.impulse * (w.pellets ? 0.35 : 1); body.applyImpulseAtPoint({ x: dir.x * k, y: dir.y * k, z: dir.z * k }, wh.point, true); }
    }
    return { end: end || origin.clone().addScaledVector(dir, w.range), hit: hitAny, struck };
  }

  afterShot(w, end) {
    const { effects, audio } = this.ctx;
    const muzzleWorld = this.muzzleWorld();
    const m = this.models[this.current];
    const big = WEAPONS[this.current].slot !== 2 || this.current === 'bpistol' || !!w.pellets;
    const FS = { rifle: 0.16, smg: 0.13, ashot: 0.22, hmg: 0.26, maxigun: 0.2, brifle: 0.18, wppistol: 0.14, pistol: 0.11, bpistol: 0.2, dualinc: 0.13, shotgun: 0.24, dmr: 0.19, xdmr: 0.2, irifle: 0.22, mpistol: 0.1, sniper: 0.26, launcher: 0.12, stickygl: 0.12, mg: 0.2, lmg: 0.17, minigun: 0.17, rocket: 0.3, crocket: 0.3, athe: 0.32, dhe: 0.28, qmsl: 0.26 }[this.current] || 0.16;
    const FL = { rifle: 0.2, smg: 0.16, ashot: 0.26, hmg: 0.36, maxigun: 0.26, brifle: 0.24, wppistol: 0.15, pistol: 0.11, bpistol: 0.24, dualinc: 0.16, shotgun: 0.3, dmr: 0.24, xdmr: 0.24, irifle: 0.3, mpistol: 0.12, sniper: 0.32, launcher: 0.08, stickygl: 0.08, mg: 0.26, lmg: 0.22, minigun: 0.2, rocket: 0.12, crocket: 0.12, athe: 0.12, dhe: 0.1, qmsl: 0.1 }[this.current] || 0.2;
    if (w.flame) {   // 화염방사기: 총구 섬광·탄피 없음, 아주 약한 떨림
      this.recoil += w.recoilPitch * DEG; this.recoilYaw += (Math.random() - 0.5) * w.recoilYaw * DEG; this.kick = Math.max(this.kick, 0.12);
      return;
    }
    if (w.proj?.rocket) {   // 로켓: 뒤 후폭풍 연기 + 앞 연기
      const back = new THREE.Vector3(0, 0, 1).applyQuaternion(this.ctx.camera.quaternion);
      for (let i = 0; i < 10; i++) effects.emit(this.ctx.camera.position.clone().addScaledVector(back, 0.6 + Math.random() * 0.4).add(new THREE.Vector3(0.25, -0.1, 0)), { vel: back.clone().multiplyScalar(5 + Math.random() * 6).add(new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2)).toArray(), life: 1.2 + Math.random(), size: [0.3, 2.6], tex: 'smoke', color: 0xb8b4ac, opacity: 0.35, drag: 2.2 });
      this.ctx.effects.shake = Math.max(this.ctx.effects.shake, 0.35);
    }
    if (!w.quiet) {
      const low = w.lowTracer && this.cur.mag <= w.lowTracer;   // 탄창이 거의 비면 붉은 예광탄 (한 발씩 건너)
      if (end && ((low && this.cur.mag % (w.spin ? 4 : 2) === 0) || (w.hotTracer && Math.random() < 0.75))) effects.tracer(muzzleWorld, end, true);
      else if (end && Math.random() < (w.pellets ? 0.8 : w.scope ? 1 : 0.45)) effects.tracer(muzzleWorld, end);
      effects.muzzleLight(muzzleWorld);
      m.flash.visible = true; m.flash.material.rotation = Math.random() * 6.28;
      m.flash.scale.setScalar(FS * (0.8 + Math.random() * 0.4));
      if (m.flame) { m.flame.visible = true; m.flame.rotation.z = Math.random() * 6.28; const L = FL * (0.7 + Math.random() * 0.6); const W = L * (0.3 + Math.random() * 0.15); m.flame.scale.set(W, W, L); }
      this.muzzleT = 0.045;
    }
    effects.emit(muzzleWorld, { tex: 'smoke', life: 0.9 + Math.random() * 0.5, size: [0.04, big ? (w.pellets || w.proj ? 0.6 : 0.38) : 0.2], opacity: big ? (w.pellets || w.proj ? 0.2 : 0.13) : w.quiet ? 0.06 : 0.1, color: 0xd8d4cc, vel: [(Math.random() - 0.5) * 0.3, 0.35 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3], drag: 1.2 });
    if (!w.cycle && !w.proj && !w.noShell && (!w.spin || Math.random() < 0.35)) this.shells.eject(m, w.shell || (w.slot === 2 ? 'pistol' : 'rifle'), this.ctx.camera);
    audio.shot(w.sound, w.sound === 'rifleSup' ? null : this.current);
    const adsK = lerp(1, w.scope ? 0.8 : 0.6, this.adsT) * (this.ctx.player.crouched ? this.op?.steady ?? 1 : 1);   // 베어 · 불워크: 앉거나 엎드리면 반동 30% 감소
    const hurt = (this.hurtRecoil || 1) * this.recoilMul;   // 급습: 팔을 다치면 총을 잘 못 누름 · 반동 제어 증강
    this.recoil += w.recoilPitch * DEG * adsK * RECOIL * hurt;
    this.recoilYaw += (Math.random() - 0.5) * 2 * w.recoilYaw * DEG * adsK * RECOIL * (hurt > 1 ? hurt * 1.25 : hurt);
    this.bloom = Math.min(w.bloomMax, this.bloom + w.bloom);
    this.kick = 1.3 * (w.recoilPitch > 3 ? 1.5 : w.spin ? 0.4 : 1);
    if (w.spin) this.ctx.effects.shake = Math.max(this.ctx.effects.shake || 0, 0.05);   // 미니건: 계속 덜덜 떨림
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
  // 폭파 말뚝: 기폭한 뒤 다시 쓸 수 있을 때까지 남은 시간(초) · 아직이면 알려 주고 true
  stakeCd(k = SLOT_ORDER[5]) { return WEAPONS[k].stake ? this.state[k].cd || 0 : 0; }
  stakeWait(k) { const t = this.stakeCd(k); if (t <= 0) return false; this.ctx.hud.toast(`${WEAPONS[k].short} 재충전 중 · ${Math.ceil(t)}초`, 1.4); this.ctx.audio.empty?.(); return true; }
  busy() { return this.tdT >= 0 || this.cookT >= 0 || this.stabT >= 0; }

  // ─ 근접 무기 (대거 · 마체테 · 메이스 · 폭파 말뚝) ─
  updateMelee(dt, fire, ready) {
    const w = this.def;
    if (this.stabT >= 0) {
      const prev = this.stabT; this.stabT += dt;
      if (prev < w.hitAt && this.stabT >= w.hitAt) { if (w.stake) this.stakeHit(); else this.stabHit(); }
      if (w.stake && this.stuck && this.stabT >= w.hitAt + w.stake.fuse) this.stakeBoom();
      if (this.stabT >= w.rate) {
        this.stabT = -1;
        if (this.quickBack) { const b = this.quickBack; this.quickBack = null; this.select(b); }
      }
    } else if (ready && ((fire && !this.prevFire) || this.quickPending)) {
      if (this.stakeWait(this.current)) { this.quickPending = false; if (this.quickBack) { const b = this.quickBack; this.quickBack = null; this.select(b); } return; }
      this.quickPending = false; this.stabT = 0; this.stuck = null; const m = this.models[this.current]; if (w.stake) m.anim.n = 1; this.ctx.audio.swish?.(Math.max(0.05, w.hitAt - 0.1), w.hitAt > 0.3 ? 0.72 : w.hitAt > 0.15 ? 0.88 : 1);
    }
  }
  // 앞 사거리(reach) 안, 시야 가운데 쪽의 적들 (가까운 순서로 arc 명까지)
  meleeNear(w, fwd) {
    const { camera, dummies, physics, player } = this.ctx, eye = camera.position, wide = (w.arc || 1) > 1;
    const ff = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
    const c = new THREE.Vector3(), near = [];
    for (const d of dummies.targets) {
      if (!d.alive || !d.root.visible || d.held) continue;
      d.chest(c);
      const to = c.clone().sub(eye), big = (d.D?.r || 0) > 0.6 ? d.D.r * (d.sc || 1) * 0.7 : 0, hd = Math.max(0.05, Math.hypot(to.x, to.z) - big);   // 큰 좀비는 몸 굵기만큼 가까운 것으로 봄
      if (hd > w.reach || Math.abs(to.y) > 1.4 + big * 2) continue;
      if ((to.x * ff.x + to.z * ff.z) / Math.max(1e-3, Math.hypot(to.x, to.z)) < (hd < 0.9 ? 0.2 : wide ? 0.55 : 0.72)) continue;
      const len = to.length();
      if (physics.ray(eye, to.clone().divideScalar(len), Math.max(0, len - 0.4 - big), player.collider, PLAYER_QUERY)) continue;
      near.push({ d, hd, bp: c.clone() });
    }
    if (!near.length) {   // 가슴이 까마득히 높은 적(기가 워커): 바라보는 곳에 닿은 다리 · 팔을 때림
      const hit = new THREE.Raycaster(eye, fwd, 0, w.reach + 0.5).intersectObjects(dummies.targets.filter(d => d.alive && d.root.visible && (d.D?.r || 0) > 2).flatMap(d => d.hitMeshes), false)[0];
      const d = hit && dummies.targets.find(d => d.hitMeshes?.includes(hit.object));
      if (d && !physics.ray(eye, fwd, Math.max(0, hit.distance - 0.2), player.collider, PLAYER_QUERY)) near.push({ d, hd: hit.distance, bp: hit.point.clone() });
    }
    near.sort((a, b) => a.hd - b.hd); near.length = Math.min(near.length, w.arc || 1);
    return near;
  }
  // 맞는 순간 (마체테는 넓게 베어 arc 명까지). 뒤에서 / 눈치 못 챈 적은 한 번에
  stabHit() {
    const { camera, physics, player, effects, audio, hud, stats } = this.ctx;
    const w = this.def, eye = camera.position, fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), near = this.meleeNear(w, fwd);
    const base = w.damage * (this.op?.melee ?? 1) * this.meleeMul;   // 베어: 피해 +50% · 근접 숙련 증강
    if (!near.length) {   // 적 차량: 관통이 장갑보다 높아야 먹힘 (메이스)
      const wh = physics.ray(eye, fwd, w.reach, player.collider, PLAYER_QUERY), veh = wh && this.ctx.vehicles?.fromCollider(wh.collider);
      if (veh && !veh.dead) { const r = this.ctx.vehicles.hit(veh, base, w.pen, wh.point, fwd); effects.impact(wh.point, wh.normal); audio.hitMetal?.(1); this.kick = 0.8; if (r.mul > 0) hud.hitmarker(veh.dead, false); else this.ctx.vehicles.bounceNote(veh, w.pen, r.armor); }
      return;
    }
    let anyKill = false;
    near.forEach(({ d, bp }, i) => {
      const B = d.brain, ef = d.forward ? d.forward() : new THREE.Vector3(-Math.sin(d.root.rotation.y), 0, -Math.cos(d.root.rotation.y));
      const toMe = new THREE.Vector3(eye.x - d.root.position.x, 0, eye.z - d.root.position.z).normalize();
      const behind = ef.dot(toMe) < -0.2, unaware = !B?.on || B.state !== 'combat';
      // 맞은 부위: 시선이 닿는 판정 메시 (머리 = 즉사, 다리 = 주저앉음, 팔 = 총 놓침)
      const rc = new THREE.Raycaster(eye, i ? bp.clone().sub(eye).normalize() : fwd, 0, w.reach + 0.6 + (d.D?.r || 0) * 2);
      const ph = rc.intersectObjects(d.hitMeshes, false)[0];
      const zone = ph?.object.userData.zone || 'body', part = ph?.object.parent?.name || '';
      if (ph) bp = ph.point.clone();
      const dmg = behind || unaware ? (d.D ? base * 3 : 999) : base;   // 뒤에서: 사람은 한 번에, 큰 좀비는 세 배
      const killed = d.hit(dmg, { dir: fwd.clone(), force: w.force * (this.op?.shove ?? 1), point: bp, proxy: ph?.object, zone, part, melee: true, stagger: w.stagger, gun: w.pen });   // 불워크: 밀쳐 내는 힘 2배
      effects.blood(bp, fwd, null, 'body');
      if (killed) { anyKill = true; stats.kills++; if (zone === 'head') stats.heads++; audio.kill(zone === 'head'); hud.kill(zone === 'head', this.current); }
      else audio.hit(false, 1);
    });
    audio.stab?.(w.pen > 1 ? 0.75 : 1);
    hud.hitmarker(anyKill, false);
    this.kick = 0.6;
    if (w.stagger > 3) effects.shake = Math.max(effects.shake || 0, 0.16);
  }

  // 폭파 말뚝을 꽂음: 피해는 아주 약하고 관통도 없음 · 꽂힌 적(또는 적 차량)과 자리를 기억해 두었다가 기폭. 헛찌르면 기폭하지 않음 (쿨타임도 안 씀)
  stakeHit() {
    const { camera, physics, player, effects, audio, hud, stats, vehicles } = this.ctx, w = this.def, K = w.stake, eye = camera.position;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), T = this.meleeNear(w, fwd)[0]; let killed = false;
    if (T) {
      const d = T.d, far = w.reach + 0.6, cast = (v) => new THREE.Raycaster(eye, v, 0, far + (d.D?.r || 0) * 2).intersectObjects(d.hitMeshes, false)[0];
      // 가슴이 머리 위에 있는 큰 좀비도 손이 닿는 높이에 꽂음 (너무 높으면 불줄기가 뒤에 선 적들 위로 지나감)
      const to = T.bp.clone(); to.y = Math.min(eye.y + 0.35, Math.max(eye.y - 0.9, to.y)); to.sub(eye).normalize();
      let v = fwd, ph = cast(fwd); if (!ph || ph.distance > far) { const q = cast(to); if (q || !ph) { v = to; ph = q; } }
      const p = eye.clone().addScaledVector(v, Math.min(ph ? ph.distance : Math.max(0.5, T.hd), far));
      killed = d.hit(w.damage * (this.op?.melee ?? 1) * this.meleeMul, { dir: fwd.clone(), force: w.force, point: p, proxy: ph?.object, zone: ph?.object.userData.zone === 'plate' ? 'plate' : 'body', part: ph?.object.parent?.name || '', stagger: w.stagger, gun: K.pen });
      effects.blood(p, fwd, null, 'body'); this.stuck = { d, p, off: p.clone().sub(d.root.position) };
      if (killed) { stats.kills++; hud.kill(false, this.current); }
    } else {
      const wh = physics.ray(eye, fwd, w.reach, player.collider, PLAYER_QUERY), v = wh && vehicles?.fromCollider(wh.collider); if (!v || v.dead) return;
      effects.impact(wh.point, wh.normal); this.stuck = { v, p: new THREE.Vector3(wh.point.x, wh.point.y, wh.point.z) };
    }
    this.models[this.current].anim.n = 0;   // 꽂힘 → 버티다가 기폭 반동
    audio.stab?.(0.7); audio.hitMetal?.(0.7); hud.hitmarker(killed, false); this.kick = 0.7;
  }
  stakeBoom() {
    const { camera, boom, effects, player } = this.ctx, S = this.stuck, K = this.def.stake; this.stuck = null;
    const p = S.d && S.d.root.visible ? S.d.root.position.clone().add(S.off) : S.p; if (p.distanceTo(camera.position) > 6) return;
    // 불줄기는 바라보는 쪽으로 거의 수평하게 (키 큰 좀비를 올려다보며 꽂아도 그 뒤에 선 적들이 맞게)
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = Math.max(-0.15, Math.min(0.15, dir.y * 0.35)); dir.set(-Math.sin(player.yaw), up, -Math.cos(player.yaw)).normalize();
    this.state[this.current].cd = K.cd; this.heat = 1;
    boom(K.boom, p, { dir, dummy: S.d?.alive ? S.d : null, vehicle: S.v && !S.v.dead ? S.v : null });
    this.kick = 1.5; effects.shake = Math.max(effects.shake || 0, 0.5);
  }

  // ─ 수류탄 / 섬광탄 ─
  throwVelocity() {
    const { camera, aim, input, player } = this.ctx;
    const w = this.def;
    const origin = camera.position.clone().add(new THREE.Vector3(0.18, -0.08, -0.6).applyQuaternion(camera.quaternion));
    {   // 손이 벽 너머나 비탈 땅속이면 (바짝 붙어 서거나 엎드렸을 때) 그 앞에서 던짐
      const e = camera.position, d = origin.clone().sub(e), L = d.length(), h = this.ctx.physics.ray(e, d.divideScalar(L), L + 0.06, player.collider, SMALL_QUERY);
      if (h) origin.copy(e).addScaledVector(d, Math.max(0, h.toi - 0.07));
    }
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
        this.ctx.onThrowFx?.(this.current, origin, vel, left);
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
    const swayK = lerp(1, 0.15, t) * (this.op?.ads < 1 ? 0.7 : 1);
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
    // 한 발씩 장전(산탄총·유탄) → 펌프·노리쇠 → 탄창 재장전 순서 (뒤의 것이 앞의 것의 기본 자세 복원을 덮어씀)
    for (const o of [m.anim?.shells?.(this.rl), m.anim?.cycle?.(this.cycT >= 0 && !this.rl ? this.cycT : -1)]) if (o) { p.x += o.p[0]; p.y += o.p[1]; p.z += o.p[2]; rot.x += o.r[0]; rot.y += o.r[1]; rot.z += o.r[2]; }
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
    if (m.head) {   // 폭파 말뚝: 기폭 직후 깔때기 입술과 라이너가 달아올랐다가 식음
      const h = m.head.children[0]; if (h && !h.userData.own) { h.material = h.material.clone(); h.material.emissive.setHex(0xff3c08); h.userData.own = true; } if (h) h.material.emissiveIntensity = (this.heat || 0) ** 1.6 * 2.2;
    }
    const w = this.def;
    if (m.tubes) { const n = Math.min(m.tubes.length - 1, w.mag - this.cur.mag); if (m.tubeN !== this.cur.mag) { m.tubeN = this.cur.mag; m.tubes.forEach((q, i) => { q.g.visible = i >= w.mag - this.cur.mag; }); m.muzzle.position.set(...m.tubes[n].at); } }   // 4연장: 쏜 관은 비고, 다음 관이 총구가 됨
    if (w.proj?.rocket && m.mag && this.reloadT <= 0) m.mag.visible = this.cur.mag > 0;
    if (m.hose) m.hose.visible = !!this.pack && this.pack.key === w.pack && this.hoseT < 0.4;   // 배낭을 메면 뒤로 이어지는 연료 호스
    if (m.pilot) { const f = 0.85 + Math.random() * 0.3; m.pilot.scale.set(f, f, f * (this.flaming ? 0.4 : 1)); }
    if (m.slide) m.slide.position.z = m.slide.userData.base.z + (slideZ ?? (this.cur.mag === 0 ? 0.03 : this.kick * 0.03));
    // 교체
    const down = Math.max(1 - this.raise, this.cineDown || 0, this.gear.down, this.hoseT > 0 ? Math.sin(this.hoseT / 0.9 * Math.PI) * 0.45 : 0);   // cineDown: 컷신에서 총을 내림 (0 ~ 1)
    p.y -= down * 0.3; rot.x -= down * 0.7;
    m.root.position.copy(p); m.root.rotation.copy(rot);
    m.root.visible = !this.hidden && !this.scoped();
    this.gear.pose(t, this.sway.x * swayK + Math.cos(player.bob) * 0.012 * bobK, -this.sway.y * swayK + Math.abs(Math.sin(player.bob)) * 0.012 * bobK);
    // 정조준 시 손 모델 시야각도 좁힘
    this.vmCam.fov = lerp(this.vmFov ?? 46, this.vmFovAds ?? 38, t);
    this.vmCam.updateProjectionMatrix();
  }
}
