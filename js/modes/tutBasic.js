// 기본 훈련 (기본 항구 맵의 빈 도로): 점프 → 이동 → 달리기 → 앉기 → 다이브 → 포복 → 주무기 → 탄창 → 보조무기 → 부상과 회복 → 무기 스트라타젬 → 보급 → 증원
//   훈련 코스는 훈련할 때만 만들고 끝나면 치움. 적은 없음 (표적은 맞으면 넘어갔다 일어나는 철판)
import * as THREE from 'three';
import { SLOT_ORDER, WEAPONS } from '../weapons/config.js';
import { arrows, STRATAGEMS } from './stratagems.js';
import { Avatar } from '../net/avatars.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const START = { x: -20, y: 0, z: 41.5, yaw: -PI / 2 };
const LANE = { z: 37, h: 1.45 }, TUN = [5, 6.6], MAT = [7.4, 10.5], NET = [11, 15.5], FIRE = { x: 12.6, y: 0, z: 33.4, yaw: 0 };
const TGT = [[8.4, 22.4], [11.6, 20.6], [14.8, 22.4]];

export class BasicCourse {
  // c: { scene, physics, kit, player, weapons, strike, hud, audio, effects, level, tpl }
  constructor(c) { this.c = c; this.cols = []; this.root = new THREE.Group(); this.root.name = 'tutCourse'; this.targets = []; this.build(); }
  col(x, y, z, hx, hy, hz, ry = 0) { const k = this.c.physics.addStaticBox(x, y, z, hx, hy, hz, ry); this.cols.push(k); return k; }
  prop(f, x, z, ry = 0) { const g = f(); g.position.set(x, 0, z); g.rotation.y = ry; this.root.add(g); const c = g.userData.collider; if (c) this.col(x, c[1], z, c[0], c[1], c[2], ry); return g; }
  build() {
    const { kit, scene } = this.c, P = kit.props, L = kit.lib, R = this.root, z = LANE.z;
    const box = (x, y, zz, w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, zz); o.castShadow = o.receiveShadow = true; R.add(o); return o; };
    const steel = L.flat(0x3a3f44, 0.5, 0.6), yel = L.flat(0xd8a21c, 0.6), pad = L.flat(0x24384a, 0.9), wood = L.flat(0x7a5c3a, 0.85);
    const stripe = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#d8a21c'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#17181a'; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 32, 64); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 48, 0); x.lineTo(i * 32 + 16, 64); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.65 }); })();
    // 양옆 울타리
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) this.prop(P.crowdBarrier, 5.7 + i * 2.25, z + s * (LANE.h + 0.15));
    for (const s of [-1, 1]) this.prop(P.cone, 4.1, z + s * 1.25);
    // ④ 낮은 틀 (앉아야 지나감)
    { const [a, b] = TUN, cx = (a + b) / 2, w = b - a, y0 = 1.3, D = LANE.h * 2;
      box(cx, y0 + 0.42, z, w, 0.84, D - 0.2, wood); for (const x of [a - 0.02, b + 0.02]) box(x, y0 + 0.42, z, 0.03, 0.84, D - 0.2, stripe);
      for (const x of [a + 0.05, b - 0.05]) for (const s of [-1, 1]) box(x, (y0 + 0.84) / 2, z + s * (LANE.h - 0.06), 0.1, y0 + 0.84, 0.1, steel);
      this.col(cx, y0 + 1.5, z, w / 2, 1.5, LANE.h); }
    // ⑤ 다이브 매트
    { const [a, b] = MAT, cx = (a + b) / 2; box(cx, 0.03, z, b - a, 0.06, 2.3, pad); for (const x of [a + 0.12, b - 0.12]) box(x, 0.062, z, 0.16, 0.004, 2.3, stripe); }
    // ⑥ 철조망 (엎드려야 지나감)
    { const [a, b] = NET, w = b - a, y = 0.97, D = LANE.h * 2 - 0.1;
      for (let i = 0; i <= 3; i++) { const x = a + w * i / 3; box(x, y, z, 0.05, 0.05, D, steel); for (const s of [-1, 1]) box(x, y / 2, z + s * D / 2, 0.06, y, 0.06, steel); }
      const n = [], q = (t, k) => [a + w * t, y + 0.03 * Math.sin(t * 40 + k), z - D / 2 + D * k / 6];
      for (let k = 0; k <= 6; k++) for (let i = 0; i < 90; i++) { const p0 = q(i / 90, k), p1 = q((i + 1) / 90, k); n.push(...p0, ...p1); if (i % 5 === k % 5) { const [X, Y, Z] = p0, s = 0.05; n.push(X - s, Y - s, Z - s, X + s, Y + s, Z + s, X - s, Y + s, Z + s, X + s, Y - s, Z - s, X, Y - s, Z + s, X, Y + s, Z - s); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(n, 3)); R.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xb9bec2 })));
      for (const s of [0, 1]) box(s ? b : a, y + 0.12, z, 0.03, 0.16, D, stripe);
      this.col((a + b) / 2, y + 1.3, z, w / 2, 1.3, LANE.h); }
    // ⑦ 사격선: 모래주머니 · 탄약 상자 · 철판 표적
    this.prop(P.jerseyHazard, FIRE.x - 1.1, FIRE.z - 1.5); this.prop(P.jerseyHazard, FIRE.x + 1.1, FIRE.z - 1.5); this.prop(P.ammoCrate, FIRE.x + 2.9, FIRE.z - 1.2, 0.3); this.prop(P.barrelBlue, FIRE.x - 3.1, FIRE.z - 1.4);
    { const s = new THREE.Shape(); s.moveTo(-0.24, 0); s.lineTo(0.24, 0); s.lineTo(0.27, 0.62); s.quadraticCurveTo(0.24, 0.76, 0.09, 0.79); s.lineTo(0.09, 0.84); s.absarc(0, 0.97, 0.14, -0.9, PI + 0.9, false); s.lineTo(-0.09, 0.79); s.quadraticCurveTo(-0.24, 0.76, -0.27, 0.62); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 14 }), face = L.flat(0xe9e4d6, 0.55, 0.2), ringG = new THREE.RingGeometry(0.09, 0.125, 28), dot = new THREE.CircleGeometry(0.045, 20), red = new THREE.MeshBasicMaterial({ color: 0xd8402a });
      for (const [x, tz] of TGT) {
        const g = new THREE.Group(); g.position.set(x, 0, tz); R.add(g);
        const m = (geo2, mt, px, py, pz, par = g) => { const o = new THREE.Mesh(geo2, mt); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
        m(new THREE.BoxGeometry(0.7, 0.06, 0.5), steel, 0, 0.03, 0); for (const k of [-1, 1]) m(new THREE.BoxGeometry(0.05, 0.62, 0.05), steel, k * 0.2, 0.34, -0.04);
        const arm = new THREE.Group(); arm.position.set(0, 0.62, 0); g.add(arm); m(geo, face, 0, 0, -0.01, arm); m(ringG, red, 0, 0.45, 0.013, arm); m(dot, red, 0, 0.45, 0.013, arm); m(dot, red, 0, 0.97, 0.013, arm); m(new THREE.BoxGeometry(0.5, 0.05, 0.05), yel, 0, 0, 0, arm);
        const c = this.col(x, 1.18, tz, 0.27, 0.57, 0.04); this.targets.push({ arm, h: c.handle, t: 9, k: 0 });
      } }
    scene.add(R);
    // 훈련 동료 (증원 단계에서 쓰러짐)
    this.mate = new Avatar(scene, this.c.tpl, 1, { name: '훈련 동료', tag: '동료', op: 'base' }, this.c.physics); const M = this.mate; M.dia.visible = false;
    this.M = { x: 17.2, y: 0, z: 31.4, yaw: 0.5, st: 'up', v: 0 }; M.s.root.position.set(17.2, 0, 31.4); this.updateMate(0.016);
  }
  // 철판에 맞음 → 넘어감
  hit(collider) {
    const T = this.targets.find(q => q.h === collider?.handle); if (!T || T.t < 1.1) return;
    T.t = 0; this.c.audio.hitMetal?.(12); this.c.hud.hitmarker(false, false); this.c.stats.hits++; this.onHit?.();
  }
  update(dt) {
    for (const T of this.targets) { T.t += dt; const w = T.t < 0.9 ? 1 : 0; T.k += (w - T.k) * Math.min(1, dt * (w ? 22 : 7)); T.arm.rotation.x = -1.35 * T.k; }
    this.updateMate(dt);
  }
  updateMate(dt) {
    const a = this.mate, M = this.M, s = a.s, B = s.brain, P = s.root.position, top = 1.95 * a.h;
    if (M.st === 'down') { a.plate.visible = false; s.update(dt, a.target); return; }
    if (M.st === 'drop') { M.v = Math.max(-6.2, M.v - 14 * dt); M.y += M.v * dt; if (M.y <= 0) { M.y = 0; M.st = 'up'; a.chute(false); this.c.audio.land?.(0.8); this.onLand?.(); } }
    s.root.visible = true; P.set(M.x, M.y, M.z); B.speed = 0; B.run = false; B.faceYaw = M.yaw; B.crouch = 0; B.aim = 0.35;
    a.target.set(M.x - Math.sin(M.yaw) * 20, 1.1, M.z - Math.cos(M.yaw) * 20); s.update(dt, a.target); if (M.st === 'drop') a.chute(true, P, M.yaw, dt);
    a.plate.visible = true; const d = this.c.camera.position.distanceTo(P), k = Math.max(0.5, d * 0.062); a.plate.position.set(P.x, P.y + top + 0.15 + k * 0.12, P.z); a.plate.scale.set(k * 1.35, k * 0.68, 1);
  }
  mateFall() { const M = this.M, s = this.mate.s; if (M.st !== 'up') return; M.st = 'down'; s.alive = false; s.deathT = 0; s.fallDir = 1; s.body.rotation.set(0, 0, 0); try { s.die({ dir: V(Math.sin(M.yaw), 0, Math.cos(M.yaw)), force: 1.4 }); } catch (e) { console.warn(e); } }
  mateDrop(p) { const M = this.M, s = this.mate.s; if (M.st !== 'down') return; s.reset?.(false); s.ring.visible = false; Object.assign(M, { x: p.x, y: 34, z: p.z, v: -9, st: 'drop' }); const q = this.c.player.position(); M.yaw = Math.atan2(M.x - q.x, M.z - q.z); }
  dispose() {
    for (const k of this.cols) this.c.physics.world.removeCollider(k, false); this.cols = []; this.mate.dispose(); this.root.removeFromParent();
    this.root.traverse(o => { if (o.isLineSegments) o.geometry.dispose(); });
  }
}

// 단계 목록. C: BasicCourse, c: main 에서 받은 것
export function basicSteps(c, C) {
  const { player, weapons, strike, hud, audio } = c, P = SLOT_ORDER, pos = () => player.position(), inLane = () => Math.abs(pos().z - LANE.z) < LANE.h;
  const gun = (k) => weapons.state[k], st = {}, code = (id) => arrows ? arrows(id === 'reinf' ? 'UDRLU' : STRATAGEMS[id].code) : '';
  const hits = (i, key) => (T) => { C.onHit = () => { if (!key || weapons.current === key()) T.add(i); }; };
  // 부르기: 목록 → 코드 → 던지기 (할 일 0~2)
  const callTick = (id) => (T) => {
    const i = strike.calls.findIndex(q => q.id === id); if (strike.menu || strike.aimCall >= 0) T.done(0);
    if (strike.aimCall === i) { T.done(0); T.done(1); }
    if (strike.thrown.some(q => q.i === i) || strike.nCalls > st.n && strike.lastCall === id) { T.done(0); T.done(1); T.done(2); }
  };
  const callHl = (T) => strike.aimCall >= 0 ? 'tFire' : strike.menu ? 'pvPad' : T.is(2) ? 'tInteract' : 'pvCalls';
  const kt = (t, key) => (k) => k.touch ? t : `${t} ${k(key)}`, callTasks = [{ t: kt('목록 열기', 'Z') }, { t: '코드 입력' }, { t: kt('신호기 던지기', '클릭') }];
  st.tutOn = () => strike.startTut(['mg', 'supply'], { dead: () => C.M.st === 'down', reinf: (p) => C.mateDrop(p) });
  return [
    { id: 'jump', title: '점프', spawn: START, hl: 'tJump', tasks: [{ t: '뛰기', n: 2 }],
      text: (k) => `${k('Space', '점프')}를 누르면 뜁니다. 낮은 장애물은 뛰어서 넘으세요.`,
      enter: () => { st.g = player.grounded; }, tick: (dt, T) => { const g = player.grounded; if (st.g && !g && player.vel.y > 1) T.add(0); st.g = g; } },
    { id: 'move', title: '이동과 시점', spawn: START, at: [-13, 41.5], tasks: [{ t: '주위 둘러보기' }, { t: '표시까지 걷기' }], hl: 'joyBase',
      text: (k) => k.or(`<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>로 걷고 마우스로 둘러봅니다. 마우스가 없으면 <kbd>J</kbd> <kbd>;</kbd>로 시점을 돌립니다.`, '왼손 엄지로 화면 왼쪽을 끌면 걷고, 오른쪽을 끌면 둘러봅니다.'),
      enter: () => { st.yaw = player.yaw; st.turn = 0; }, tick: (dt, T) => { st.turn += Math.abs(player.yaw - st.yaw); st.yaw = player.yaw; if (st.turn > 0.7) T.done(0); if (T.near([-13, 41.5])) T.done(1); } },
    { id: 'run', title: '달리기', spawn: { x: -13, z: 41.5, yaw: -PI / 2 }, at: [1, 41], tasks: [{ t: '달려서 표시까지' }], hl: 'joyBase',
      text: (k) => k.or(`<kbd>Shift</kbd>를 누른 채 앞으로 가면 달립니다.`, '이동 조이스틱을 앞으로 끝까지 밀면 달립니다.') + ' 달리는 동안 왼쪽 파란 막대(스태미나)가 줄고, 쉬면 다시 찹니다.',
      enter: () => { st.run = 0; }, tick: (dt, T) => { if (player.sprinting) st.run += dt; if (T.near([1, 41], 1.6)) { if (st.run > 0.8) T.done(0); else if (!st.warn) { st.warn = 1; hud.toast('이번에는 달려서 와 보세요', 2); T.at([-8, 41.5]); st.back = 1; } } else if (st.back && T.near([-8, 41.5], 1.8)) { st.back = 0; st.warn = 0; st.run = 0; T.at([1, 41]); } } },
    { id: 'crouch', title: '앉기', spawn: { x: 1, z: 40, yaw: -PI / 2 }, at: [7.1, LANE.z], tasks: [{ t: '앉아서 낮은 틀 지나가기' }], hl: 'tCrouch',
      text: (k) => `${k('C', '앉기')}를 한 번 누르면 앉습니다. 줄무늬 틀은 앉아야 지나갈 수 있습니다. 앉으면 몸이 작아지고 발소리도 줄어듭니다.`,
      tick: (dt, T) => { const p = pos(); if (inLane() && p.x > TUN[0] && p.x < TUN[1] && player.stance) st.cr = 1; if (st.cr && p.x > TUN[1] + 0.2) T.done(0); } },
    { id: 'dive', title: '다이빙', spawn: { x: 7.1, z: LANE.z, yaw: -PI / 2 }, tasks: [{ t: '몸을 날려 엎드리기' }], hl: 'tDive',
      text: (k) => `일어서서 앞으로 가며 ${k('Alt', '다이브')}를 누르면 몸을 날려 엎드립니다. 폭발 피해가 크게 줄지만 스태미나를 쓰고 잠깐 못 움직입니다.`,
      enter: () => { st.dv = 0; }, tick: (dt, T) => { if (player.dive) st.dv = 1; else if (st.dv && player.grounded) T.done(0); } },
    { id: 'crawl', title: '포복', spawn: { x: 9.6, z: LANE.z, yaw: -PI / 2 }, at: [16.4, LANE.z], tasks: [{ t: '엎드려 철조망 밑으로 지나가기' }, { t: '다시 일어서기' }], hl: 'tCrouch',
      text: (k) => `${k('C', '앉기')}를 빠르게 두 번 누르면 엎드리고, 두 번 더 누르면 일어섭니다. 엎드리면 가장 느리지만 눈에 가장 덜 띕니다.`,
      enter: () => { st.pr = 0; }, tick: (dt, T) => { const p = pos(); if (inLane() && player.prone && p.x > NET[0] && p.x < NET[1]) st.pr = 1; if (st.pr && p.x > NET[1] + 0.3) T.done(0); if (T.is(0) && !player.stance) T.done(1); } },
    { id: 'rifle', title: '주무기', spawn: { ...FIRE }, at: [FIRE.x, FIRE.z], atName: '사격선', tasks: [{ t: '주무기로 표적 맞히기', n: 5 }], hl: ['tFire', 'tAds'],
      text: (k) => `${k('클릭', '사격')}로 쏘고 ${k('우클릭', '조준')}으로 정조준합니다.${k.touch ? '' : ' 키보드만 쓰면 <kbd>K</kbd> 사격 · <kbd>L</kbd> 조준.'} 정조준하면 더 정확하고, 걷거나 연달아 쏘면 탄이 퍼집니다.`,
      enter: (T) => { hits(0, () => P[0])(T); weapons.refill(); if (weapons.current !== P[0]) weapons.select(P[0]); }, tick: (dt, T) => { if (T.near([FIRE.x, FIRE.z], 2.4)) T.at(null); if (gun(P[0]).mag + gun(P[0]).reserve < 5) weapons.refill(); }, leave: () => { C.onHit = null; } },
    { id: 'mag', title: '탄창', spawn: { ...FIRE }, tasks: [{ t: '재장전하기' }], hl: 'tReload', hold: 1.6,
      text: (k) => `그림은 지금 탄창에 남은 탄, 숫자는 남은 탄창 수입니다. ${k('R', '재장전')} 하면 <b>쓰던 탄창을 버리므로</b> 남은 탄도 사라집니다. 거의 비었을 때 갈아 끼우세요.`,
      enter: (T) => { const w = WEAPONS[P[0]], s = gun(P[0]); s.mag = Math.min(s.mag, Math.round(w.mag * 0.25)); if (s.reserve < w.mag) s.reserve = w.mag; if (weapons.current !== P[0]) weapons.select(P[0]); st.res = s.reserve; $id('weaponBox')?.classList.add('tutHl2'); void T; },
      tick: (dt, T) => { const s = gun(P[0]); if (s.reserve < st.res && s.mag > WEAPONS[P[0]].mag * 0.8 && !(weapons.reloadT > 0)) T.done(0); st.res = Math.max(st.res, s.reserve); }, leave: () => $id('weaponBox')?.classList.remove('tutHl2'), onSkip: () => weapons.refill() },
    { id: 'pistol', title: '보조무기', spawn: { ...FIRE }, tasks: [{ t: '보조무기로 바꾸기' }, { t: '보조무기로 표적 맞히기', n: 3 }], hl: (T) => T.is(0) ? 'tFire' : 'tWeapon',
      text: (k) => `${k('2', '무기')}를 누르면 보조무기를 듭니다. 주무기 탄이 떨어졌는데 적이 가까우면 재장전보다 바꿔 드는 쪽이 빠릅니다. ${k.touch ? '무기 칸을 직접 눌러도 됩니다.' : '<kbd>1</kbd> 주무기 · <kbd>Q</kbd> 방금 쓰던 무기.'}`,
      enter: (T) => hits(1, () => P[1])(T), tick: (dt, T) => { if (weapons.current === P[1] && !weapons.switchTo) T.done(0); if (gun(P[1]).mag + gun(P[1]).reserve < 4) weapons.refill(); }, leave: () => { C.onHit = null; } },
    { id: 'heal', title: '부상과 회복', spawn: { ...FIRE }, tasks: [{ t: '치료 주사기 쓰기' }], hl: 'tHeal', hold: 2,
      text: (k) => `다쳤습니다! 체력은 <b>저절로 차지 않으니</b> ${k('X', '치료')}로 치료 주사기를 놓으세요. 주사기는 보급에서 채웁니다. 방탄(파란 막대)이 남아 있으면 피해를 나눠 막습니다.`,
      enter: () => { st.hurt = 1.1; player.stims = Math.max(1, player.stims); }, tick: (dt, T) => {
        if (st.hurt > 0) { if ((st.hurt -= dt) <= 0) { player.health = Math.round(player.healthMax * 0.35); player.armor = Math.round(player.armorMax * 0.3); hud.damage(0.6, 40); audio.hurt(); c.effects.shake = Math.max(c.effects.shake, 0.4); st.stim = player.stims; } return; }
        if (player.stims < st.stim) T.done(0); } },
    { id: 'strat', title: '무기 스트라타젬', spawn: { ...FIRE }, tasks: [...callTasks, { t: kt('기관총 꺼내기', 'E') }], hl: callHl, hold: 1.8,
      text: (k) => `지원 무기는 하늘에서 받습니다. ${k.or('<kbd>Z</kbd>로 목록을 열고 기관총 코드', '아래 목록을 누르고 기관총 코드')} <b class="tCode">${code('mg')}</b>를 ${k.or('<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>나 방향키로 ', '')}넣은 뒤 신호기를 던지세요. 빛기둥 자리에 포드가 떨어지니 비켜서세요.`,
      enter: () => { st.tutOn(); st.n = 0; }, tick: (dt, T) => { callTick('mg')(T); if (P[2] === 'mg') { for (let i = 0; i < 4; i++) T.done(i); } } },
    { id: 'supply', title: '재보급', spawn: { ...FIRE }, tasks: [...callTasks, { t: kt('상자 챙기기', 'E') }], hl: callHl, hold: 1.8,
      text: () => `탄약과 주사기가 모자라면 보급 <b class="tCode">${code('supply')}</b>을 부릅니다. 상자 네 개가 오고, 하나가 탄약 절반 · 수류탄 2 · 주사기 2 · 방탄 일부를 최대치까지 채웁니다.`,
      enter: () => { st.n = strike.nCalls | 0; for (const k of P.slice(0, 2)) { const s = gun(k); s.reserve = Math.min(s.reserve, WEAPONS[k].mag); } for (const k of [P[3], 'flash']) if (gun(k)) gun(k).count = 0; player.stims = Math.min(player.stims, 1); player.armor *= 0.4; st.box = strike.supTaken | 0; },
      tick: (dt, T) => { callTick('supply')(T); if ((strike.supTaken | 0) > st.box) { for (let i = 0; i < 4; i++) T.done(i); } } },
    { id: 'reinf', title: '증원', spawn: { ...FIRE }, tasks: [{ t: '증원 부르기' }, { t: '동료가 내려올 때까지 기다리기' }], hl: callHl, hold: 2.4,
      text: () => `동료가 쓰러졌습니다! 증원 <b class="tCode">${code('reinf')}</b> 신호기를 던진 자리로 다시 내려옵니다. 남은 증원이 0이면 못 부릅니다. 혼자일 때 쓰러지면 증원 하나로 자동 재투입됩니다.`,
      enter: (T) => { st.n = strike.nCalls | 0; if (!strike.tut) st.tutOn(); strike.addTutCall('reinf'); C.mateFall(); C.onLand = () => { T.done(0); T.done(1); }; }, tick: (dt, T) => { if (C.M.st === 'drop' || strike.thrown.some(q => strike.calls[q.i].id === 'reinf') || strike.lastCall === 'reinf') T.done(0); }, leave: () => { C.onLand = null; } },
  ];
}
const $id = (id) => document.getElementById(id);
