// 급습 작전 (R1): 실내 근접 전술 — 천천히 걷기 · 몸 기울이기 · 총 손전등 · 문 열기/살짝 열기/배터링 램 · 진압 방패
//   PC: Q/E 기울이기(누르고 있는 동안) · F 문(톡: 열기/닫기, 누르고 있기: 살짝 열기, 사람이 있으면 외치기 · 수갑) · G 배터링 램 · T 손전등
//   터치: ◀ ▶ 기울이기 · 문 버튼(톡/누르고 있기) · 대거 버튼이 '램' · 손전등 버튼
//   R2 부터: 사람(적 · 민간인) · 외치기 · 수갑 · 교전 규칙 / R3: 작전 지도 · 장비 · 점수
import * as THREE from 'three';
import { SHIELD_RIFLE } from '../weapons/raidGear.js';

const LEAN = 0.4, LEAN_ROLL = 0.15, HOLD = 0.24;
const fwd = new THREE.Vector3(), rgt = new THREE.Vector3(), tmp = new THREE.Vector3();

export class Raid {
  constructor(o) {
    this.o = o;   // { level, player, camera, physics, hud, audio, weapons, effects, scene, lite }
    this.active = false;
    this.doors = o.level.raid?.doors || null;
    this.people = o.people || null; this.tgt = null; this.prog = null;
    this.lean = 0; this.leanMax = LEAN; this.aim = null;
    this.f = { down: false, t: 0, door: null, peek: false };
    this.lungeT = 0; this.shieldSaid = false;
    this.light = null; this.lightOn = false;
    if (this.doors) {
      this.doors.blockers.push(() => { const p = o.player.position(); return [{ x: p.x, y: o.player.feetY() + 1, z: p.z, r: 0.36 }]; });
      // 사람(용의자 · 민간인)도 문짝 길을 막음
      if (this.people) this.doors.blockers.push(() => this.people.list.filter(P => P.d.alive && P.d.root.visible).map(P => { const q = P.d.root.position; return { x: q.x, y: q.y + 1, z: q.z, r: 0.32 }; }));
      if (this.people) this.doors.blockers.push(() => this.people.mp?.mateBlocks() || []);   // 같이 하기: 동료
      this.doors.onSound = (k, d, p) => this.doorSound(k, d, p);
      this.doors.onNoise = (p, r) => o.onNoise?.(p, r);
      this.doors.onBreak = (d) => { const c = this.doors.center(d); for (let i = 0; i < 14; i++) o.effects.emit(c.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.8 - 0.3, (Math.random() - 0.5) * 0.6)), { vel: [(Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3], life: 0.9, size: [0.08, 0.5], tex: 'dust', color: 0x8a7a66, opacity: 0.6, drag: 2 }); };
    }
  }
  get on() { return this.active; }

  // 총에 단 손전등 (이 맵에서만 만듦 → 켜고 꺼도 셰이더를 다시 만들지 않게 세기만 바꿈)
  makeLight() {
    if (this.light) return;
    const L = new THREE.SpotLight(0xfff2e0, 0, 30, 0.36, 0.55, 1.5);
    if (!this.o.lite) { L.castShadow = true; L.shadow.autoUpdate = false; L.shadow.mapSize.set(512, 512); L.shadow.camera.near = 0.25; L.shadow.camera.far = 30; L.shadow.bias = -0.0006; L.shadow.normalBias = 0.03; }
    this.o.scene.add(L, L.target);
    this.light = L;
  }
  setLight(on, sound = true) {
    this.lightOn = on; this.makeLight();
    this.light.intensity = on ? 34 : 0; this.light.shadow.autoUpdate = on && this.light.castShadow;   // 꺼져 있으면 그림자 지도도 안 그림
    if (sound) this.o.audio.click(0, on ? 2600 : 1900);
    this.o.onLight?.(on);
  }

  start() {
    const { player } = this.o;
    this.active = true;
    this.walk = 0.72;   // 기본 걸음 약 3.1m/s · 빠른 걸음 4.9m/s
    player.walkMul = this.walk;
    this.lean = 0; this.f = { down: false, t: 0, door: null, peek: false };
    this.doors?.reset();
    this.makeLight(); this.setLight(false, false);
    this.buttons(true);
  }
  buttons(on) { for (const id of ['tLight', 'tLeanL', 'tLeanR']) { const e = document.getElementById(id); if (e) e.hidden = !on; } document.body.classList.toggle('raidOn', on); }
  stop() {
    const { player } = this.o;
    this.active = false;
    player.walkMul = 1; player.noSprint = false; this.o.weapons.gear.stop();
    this.lean = 0; this.aim = null;
    if (this.light) this.setLight(false, false);
    this.buttons(false);
    this.people?.stop(); this.tgt = null; this.prog = null;
  }

  // 쓰러짐 · 관전 중: 하던 행동을 놓고 몸을 바로
  rest(dt) {
    this.lean *= Math.max(0, 1 - dt * 9); if (Math.abs(this.lean) < 0.01) this.lean = 0;
    this.aim = this.tgt = this.prog = null; this.people?.release(); if (this.f.door) this.doors.release(this.f.door); this.f = { down: false, t: 0, door: null, peek: false };
  }
  // 입력 (handleActions 에서 매 프레임). 반환: 문을 겨누고 있으면 그 문
  handle(dt, input) {
    const { player, camera, hud } = this.o;
    if (!this.active) return null;
    // 기울이기: Q 왼쪽 · E 오른쪽 (터치: 누르고 있는 동안)
    const want = (input.down('KeyE') || input.held.has('leanR') ? 1 : 0) - (input.down('KeyQ') || input.held.has('leanL') ? 1 : 0);
    const tgt = player.prone || player.dead ? 0 : want;
    this.lean += (tgt - this.lean) * Math.min(1, dt * 9);
    if (Math.abs(this.lean) < 0.002) this.lean = 0;
    player.noSprint = Math.abs(this.lean) > 0.15;
    player.walkMul = (this.o.weapons.gear.shield ? 0.62 : 0.72) * (Math.abs(this.lean) > 0.3 ? 0.65 : 1);
    // 겨눈 문
    camera.getWorldDirection(fwd);
    const eye = player.currEye;
    let d = this.doors && !player.dead ? this.doors.pick(eye, fwd, 2.1, player.collider) : null;
    // 사람 · 무기 (수갑 · 보고 · 회수 · 인질 풀기): 문짝이 가리지 않으면 그쪽 (문턱에 쓰러진 사람도 보고할 수 있게)
    const t = this.people && !player.dead ? (this.f.act && this.people.act ? this.people.act : this.people.target(eye, fwd)) : null;   // 누르는 중이면 그 대상 유지
    this.tgt = t && d && !this.f.act && this.doors.hides(eye, t.pt, player.collider) ? null : t;
    if (this.tgt) d = null;
    this.aim = d;
    const u = this.uAim = !player.dead && !this.f.act ? this.use?.(eye, fwd) || null : null; if (u) { this.tgt = null; d = this.aim = null; }   // 훈련: 집을 물건
    const shut = d && this.gate?.(d);   // 튜토리얼: 아직 못 여는 문이면 안내 문구
    // F (터치: 행동 버튼): 사람 = 수갑(길게) · 보고 / 문 = 톡 열기·닫기 · 누르고 있기 살짝 / 아무것도 없으면 외치기
    const fDown = (input.down('KeyF') || input.held.has('interact')) && !player.dead;
    const fHit = (input.hit('KeyF') || input.tap?.has('interact')) && !player.dead;   // 프레임 사이에 짧게 톡 누른 것도 놓치지 않게
    if ((fDown || fHit) && !this.f.down) {
      if (u) { this.f = { down: true, t: 0, door: null, peek: false }; this.uAim = null; u.go(); }
      else if (this.tgt) { this.f = { down: true, t: 0, door: null, peek: false, act: true }; this.prog = this.people.press(this.tgt); }
      else if (shut) { this.f = { down: true, t: 0, door: null, peek: false }; hud.toast(shut, 1.6); }
      else if (d) this.f = { down: true, t: 0, door: d, peek: false };
      else { this.f = { down: true, t: 0, door: null, peek: false }; this.people?.yell(); }
    }
    if (fDown && this.f.act && this.prog != null) this.prog = this.people.hold(dt);
    if (fDown && this.f.door) {
      this.f.t += dt;
      if (this.f.t > HOLD) { this.f.peek = true; this.doors.nudge(this.f.door, player.position(), dt); this.onDoor?.('nudge', this.f.door); }
    }
    if (!fDown && this.f.down) {
      if (this.f.act) { this.people.release(); this.prog = null; }
      const fd = this.f.door;
      if (fd && !this.f.peek) {
        const r = this.doors.toggle(fd, player.position());
        if (r === 'locked') hud.toast('잠긴 문 · G(터치: 램)로 부수기', 1.6);
        this.onDoor?.(r, fd);
      }
      if (fd) this.doors.release(fd);
      this.f.down = false;
    }
    // 배터링 램: G (터치: 램 버튼). 휘둘러 맞는 순간에 앞의 문을 침
    if ((input.hit('KeyG') || input.tap.has('melee')) && !player.dead) {
      if (shut) hud.toast(shut, 1.6);
      else if (d) this.ram(d);
      else hud.toast('램으로 칠 문이 없습니다', 0.8);
    }
    // 손전등: T (터치: 손전등 버튼)
    if (input.hit('KeyT') || input.tap.has('light')) this.setLight(!this.lightOn);
    return d;
  }
  ram(d) {
    const { player, effects, hud, weapons } = this.o;
    const ok = weapons.gear.swing(() => {
      if (!this.active || player.dead || this.doors.center(d).distanceTo(player.currEye) > 2.7) return;
      const r = this.doors.ram(d, player.position());
      this.onDoor?.('ram:' + r, d);
      this.lungeT = 0.4; effects.shake = Math.max(effects.shake, r === 'hold' ? 0.4 : 0.5);
      if (r === 'hold') hud.toast(`문이 버팁니다 (${d.ramHits}번째)`, 0.9);
      else if (r === 'break') hud.toast('잠금 부숨', 1);
      if (r !== 'hold') this.people?.breach(this.doors.center(d));   // 문이 터지면 가까운 용의자의 사기가 꺾임
    });
    if (ok) player.locked = Math.max(player.locked, 0.55);
  }
  // 용의자의 공격이 방패에 막혔는지: 남는 피해 배율 (1 = 못 막음). round: 'pistol' | 'rifle' | 'knife'
  guard(from, round) {
    const { weapons, camera, audio, effects, hud } = this.o, G = weapons.gear;
    if (!this.active || !round || !G.covers(from, camera)) return 1;
    const thru = round === 'rifle'; G.hit(thru);
    if (thru) audio.hitMetal(2); else audio.ricochet(); effects.shake = Math.max(effects.shake, thru ? 0.28 : 0.16);
    if (!this.shieldSaid || thru !== this.saidThru) { this.shieldSaid = true; this.saidThru = thru; hud.toast(thru ? '소총탄이 방패를 뚫음!' : '방패가 막음', 1.2); }
    return thru ? SHIELD_RIFLE : 0;
  }

  update(dt) {
    if (!this.active) return;
    this.doors?.update(dt);
    this.people?.update(dt);
    if (this.lungeT > 0) this.lungeT -= dt;
  }

  // 카메라: 기울이기 (옆으로 비켜 서며 고개를 기울임 · 벽에 막히면 덜 나감) + 램이 맞을 때 앞으로 쏠림
  applyCam(camera) {
    if (!this.active) return;
    const { player, physics } = this.o;
    const k = this.lean; player.leanX = k * this.leanMax;   // 부상 판정: 기울인 윗몸 자리
    if (k) {
      rgt.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw)).multiplyScalar(Math.sign(k));
      const h = physics.ray(camera.position, rgt, LEAN + 0.2, player.collider);
      const room = h ? Math.max(0, h.toi - 0.2) : LEAN;
      this.leanMax += (Math.min(LEAN, room) - this.leanMax) * 0.35;
      camera.position.addScaledVector(rgt, Math.abs(k) * this.leanMax);
      camera.position.y -= Math.abs(k) * 0.07;
      camera.rotation.z -= k * LEAN_ROLL;
    }
    if (this.lungeT > 0) { const t = 1 - this.lungeT / 0.4, s = Math.sin(Math.min(1, t * 1.5) * Math.PI); camera.rotation.x -= s * 0.05; camera.position.y -= s * 0.03; }
    // 손전등: 총구 오른쪽 아래에서 시선 방향
    if (this.light && this.lightOn) {
      camera.updateMatrixWorld();
      const q = camera.quaternion;
      this.light.position.copy(camera.position).add(tmp.set(0.17, -0.14, -0.25).applyQuaternion(q));
      this.light.target.position.copy(camera.position).add(tmp.set(0, 0, -10).applyQuaternion(q));
      this.light.target.updateMatrixWorld();
    }
  }

  doorSound(kind, d, p) {
    const a = this.o.audio, dist = p.distanceTo(this.o.camera.position), k = Math.max(0.15, 1 - dist / 30);
    const c = this.o.camera, e = c.matrixWorld.elements, dx = p.x - c.position.x, dz = p.z - c.position.z, l = Math.hypot(dx, dz) || 1, pan = dist < 1 ? 0 : Math.max(-0.8, Math.min(0.8, (dx * e[0] + dz * e[2]) / l * 0.7));
    const wall = Math.abs(p.y - c.position.y) > 2.2 ? 0.45 : 1;   // 다른 층 문은 바닥에 막혀 작게
    a.door?.(kind, k * wall, d.mat, pan);
  }
  // HUD 안내 문구 (겨눈 문)
  prompt(touch) {
    if (!this.active) return null;
    if (this.prog != null && this.people?.act) { const k = Math.round(this.prog * 100), n = { cuff: '수갑 채우는 중', free: '푸는 중', collect: '회수 중', arm: '회수 중', revive: '일으키는 중' }[this.people.act.kind]; return touch === 'btn' ? `${k}%` : `${n} ${k}%`; }
    if (this.uAim) return touch === 'btn' ? this.uAim.act : this.uAim.label;
    if (this.tgt) return this.people.label(this.tgt, touch);
    const d = this.aim;
    if (!d) return touch === 'btn' && this.people ? '외치기' : null;
    const open = Math.abs(d.a) > 0.3;
    if (touch === 'btn') return open ? '문 닫기' : d.locked && !d.broken ? '잠김' : '문 열기';
    if (touch) return open ? '문 닫기 · 램 버튼' : d.locked && !d.broken ? '잠긴 문 · 램 버튼으로 부수기' : '문 열기 · 길게 누르면 살짝 · 램 버튼';
    if (d.locked && !d.broken && !open) return '잠긴 문 · G 배터링 램';
    return open ? '문 닫기 · G 배터링 램' : '문 열기 · 길게 누르면 살짝 · G 배터링 램';
  }
}
