// 프롤로그 1부 컷신 (모두 레이스의 눈): 수송차 안 · 본대 통과 · 훈장 수여식
//   배우는 게임의 소대원(battle.allies)을 그대로 씀. 레이스 자신의 몸 · 장교는 Cast. 무대 소품은 stage.js
import * as THREE from 'three';
import { FT, roadX } from '../world/zone/front.js';
import { act } from './act.js';
import { keys } from './cutscene.js';
import { V, Cast, TRUCK, truckBed, flagPole, medal, medalCase, memorial, convoyCar, orderPaper, covered, mug, crate, clacker } from './stage.js';

const PI = Math.PI, HP = PI / 2, ME = '레이스', H = '헤이즈 중사', W = '휘태커 하사', CO = '콜린스 이병', PK = '파커 상병', RO = '로하스 상병', OZ = '오티즈 병장', HQ = '대대 본부';
const nrm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// 무릎 사이에 세워 든 소총 (개머리판은 바닥, 총구는 위). lean: 몸 쪽으로 기운 정도
function gunUp(s, foot = 0.44, x = 0.02, lean = 0.08) { const r = s.rifle, k = s.body.scale.x || 1; s.root.updateMatrixWorld(true); r.quaternion.setFromEuler(new THREE.Euler(HP - lean, 0, 0)); const w = s.root.localToWorld(V(x, 0.36 * k, -foot + 0.04)); r.position.copy(s.body.worldToLocal(w)); }

export class Scenes1 {
  constructor(story, def) { this.st = story; this.def = def; this.o = story.o; }
  async load() {
    const face = [{ id: 'me', face: 's01', body: true, h: 1, sh: 1 }, { id: 'me2', face: 'o02', body: true, h: 1 }, { id: 'col', face: 'o01', h: 1.02, girth: { w: 1.05, d: 1.1 } }, { id: 'adj', face: 'o03', h: 0.99, girth: { w: 0.96, d: 0.96, arm: 0.95 } }];
    if (!this.o.phone) for (const [i, f] of ['s03', 's04', 's01+o01', 's03+m16', 's01+o03', 's04+m08'].entries()) face.push({ id: 'w' + i, face: f, h: [1, 0.97, 1.02, 0.98, 1.03, 1][i], rifle: true, habit: { lean: 0.03, carry: { down: 0.6, yaw: 0.5 + (i % 3) * 0.18, roll: 0.25, at: [0.01, -0.1, 0] } } });
    this.cast = (await new Cast(this.st, face).load()).make(); this.lib = this.o.kit.lib.pbr; this.G = this.o.ground;
    // 집결지의 성조기 (게임 내내 서 있음)
    const f = this.flag = flagPole(this.lib, { h: 8.6, w: 3.3 }), x = -4.2, z = 122.5; f.position.set(x, this.G(x, z) - 0.05, z); f.rotation.y = -0.35; this.o.scene.add(f); let t = 0; (this.st.always ||= []).push((dt) => { t += dt; if (this.o.camera.position.distanceTo(f.position) < 110) f.userData.tick(t); });
    this.bed = truckBed(this.lib); this.bed.visible = false; this.o.scene.add(this.bed);
    return this;
  }
  // 격발기를 왼손에 얹음 (null 이면 치움)
  clacker(s) {
    if (!s) { if (this.det) this.det.visible = false; return; } if (!this.det) { this.det = clacker(); this.o.scene.add(this.det); (this.st.always ||= []).push(() => { const a = this.holder, d = this.det; if (!d.visible || !a) return; const h = a.b.LeftHand.getWorldPosition(V()), f = a.b.LeftFingers[1][0].getWorldPosition(V()), k = f.clone().sub(h).normalize(); d.position.copy(f).addScaledVector(k, -0.012).y += 0.016; d.rotation.set(0, Math.atan2(-k.x, -k.z) + 0.25, 0); }); }
    this.holder = s; this.det.visible = true;
  }
  // 공통: 소대원을 배우로 (이름표 끄고 제자리), 끝나면 원래대로
  begin() { const b = this.st.battle; this.cast.make(); b.noTags = b.quiet = true; for (const f of b.foes.list) f.tgt = null; this.lum = [this.o.light.hemi.intensity, this.o.renderer.toneMappingExposure, this.o.light.sun.intensity]; this.old = b.allies.map(s => [s, s.root.position.clone(), s.root.rotation.y, s.root.visible]); }
  light(h, e, s = 1) { const L = this.o.light; L.hemi.intensity = this.lum[0] * h; this.o.renderer.toneMappingExposure = this.lum[1] * e; L.sun.intensity = this.lum[2] * s; }
  finish(back = true) {
    const b = this.st.battle; b.noTags = b.quiet = false; this.cast.hide(); this.light(1, 1, 1); for (const [s, p, y, v] of this.old || []) { s.brain.script = null; s.actor?.clear(); s.rifle.visible = true; if (back) { s.root.position.copy(p); s.root.rotation.y = y; s.base.copy(p); s.lastP?.copy(p); } s.root.visible = v; } this.o.audio.engine?.(0); this.old = null;
  }
  pose(s, p, yaw) { s.root.position.copy(p); s.base.copy(p); (s.lastP ||= V()).copy(p); s.root.rotation.y = yaw; s.brain.script = { face: yaw, aim: 0 }; }

  // 왼쪽 가슴에 훈장 셋을 달 자리 (몸 겉면까지 광선) → Spine2 기준
  chest(s) {
    s.root.updateMatrixWorld(true); const c = s.b.Spine2.getWorldPosition(V()), ray = new THREE.Raycaster(), out = [], ms = []; s.root.traverse(o => { if (o.isSkinnedMesh && o.visible) { o.computeBoundingSphere?.(); ms.push(o); } });
    for (let k = 0; k < 3; k++) { const x = -0.112 + k * 0.041; let z = -0.13; ray.set(V(c.x + x, c.y + 0.045, c.z - 0.6), V(0, 0, 1)); const h = ray.intersectObjects(ms, false)[0]; if (h && h.distance < 0.6) z = h.point.z - c.z; out.push(s.b.Spine2.worldToLocal(V(c.x + x, c.y + 0.045, c.z + z - 0.006))); }
    return out;
  }
  // ═════ 1. 수송차 안 (게임 시작 전) ═════
  truck() {
    const o = this.o, S = this, b = this.st.battle, G = this.G; let bed = this.bed, jeep = this.jeep, thump = 5, prev = null; const me = () => this.cast.by('me');
    // 자리: [왼쪽(-1)/오른쪽(1), 앞뒤, 앉은 모습] — 사람마다 다름
    const Y = TRUCK.y, SEATS = {
      hayes: [-1, 1.04, { hands: 'knee', foot: 0.46, legs: 0.13, lean: 0.03, bow: 0.02 }],                                                // 레이스 맞은편: 허리를 곧게 편 부소대장
      collins: [-1, 0.3, { hands: 'knee', gunUp: true, foot: 0.4, legs: 0.09, lean: 0.24, bow: 0.12 }],                                  // 총을 꼭 쥐고 웅크림
      whitaker: [-1, -0.44, { hands: 'elbows', foot: 0.5, legs: 0.26, lean: 0.5, bow: -0.3 }],                                             // 무릎에 팔꿈치
      mckay: [-1, -1.24, { hands: 'knee', foot: 0.52, legs: 0.33, lean: 0.02, bow: 0.05 }],                                              // 다리를 벌리고 자리를 넓게 차지함
      rojas: [-1, -2.02, { hands: 'knee', gunUp: true, foot: 0.44, legs: 0.2, lean: 0.1, turn: -0.25 }],
      parker: [1, 0.34, { hands: 'cross', foot: 0.66, legs: 0.12, lean: -0.13, bow: 0.18, tilt: 0.12 }],                                 // 팔짱 끼고 뒤로 기댐
      ortiz: [1, -0.38, { hands: 'clasp', foot: 0.42, legs: 0.15, lean: 0.26, bow: 0.42 }],                                              // 고개 숙여 기도하듯
      grant: [1, -1.1, { hands: 'knee', ear: true, foot: 0.4, legs: 0.14, lean: 0.14, bow: 0.1, tilt: -0.12 }],                           // 헤드셋에 손을 대고 무전을 들음
      bennett: [1, -1.84, { hands: 'knee', gunUp: true, foot: 0.56, legs: 0.24, lean: -0.08, side: 0.07, tilt: 0.16 }],
    };
    const UP = ['collins', 'rojas', 'bennett'], SP = 6.4, T = 63.8, HALT = 57.6;
    // 달린 거리 → 자리. 카메라가 안을 볼 때(17초 · 36초 · 47초) 세 번 되돌려 이어 달림. 마지막 6초는 멈춤
    const zAt = (t) => { const [a, z0] = t < 17 ? [0, 292] : t < 36 ? [17, 292] : t < 47 ? [36, 285] : [47, 245.4], stop = t > HALT ? SP * (t - HALT) - SP * 1.6 * (1 - Math.exp(-(t - HALT) / 1.6)) : 0; return z0 - (t - a) * SP + stop; };
    // 헤이즈: 턱끈을 고쳐 주려고 건너편 자리에서 몸을 내밀어 다가옴 (0..1)
    const near = (t) => keys(t, [[43.2, 0], [45, 1], [53.4, 1], [55, 0]]), grab = V();
    const place = (t) => { const z = zAt(t), x = roadX(z), yaw = Math.atan2(-(roadX(z - 2) - x), 2), g = G(x, z), slope = Math.atan2(G(x, z - 2.2) - G(x, z + 2.2), 4.4), v = t > HALT ? Math.exp(-(t - HALT) / 1.6) : 1, r = (a, f, p) => a * Math.sin(t * f + p); bed.position.set(x, g + v * (r(0.012, 9.1, 0) + r(0.02, 3.3, 1) + (Math.sin(t * 1.9) > 0.93 ? 0.035 * Math.sin(t * 24) : 0)), z); bed.rotation.set(slope + v * r(0.006, 5.3, 2) + (t > HALT && t < HALT + 2.5 ? -0.03 * Math.sin((t - HALT) / 2.5 * PI) : 0), yaw, v * (r(0.009, 2.7, 0) + r(0.004, 7.7, 1)), 'YXZ'); bed.updateMatrixWorld(true); return v; };
    const seat = (s, sd, z, a, fw = 0) => { const p = bed.localToWorld(V(sd * (TRUCK.w / 2 - 0.2 - fw), Y, z)); this.pose(s, p, nrm(sd < 0 ? bed.rotation.y - HP : bed.rotation.y + HP)); if (UP.includes(s.def.id)) gunUp(s, a.foot, 0.02, 0.05 + (a.lean > 0.2 ? 0.1 : 0)); };
    const head = (id) => { const s = b.by(id); return s?.alive && !s.gone ? s.b.Head.getWorldPosition(V()).add(V(0, 0.07, 0)) : bed.localToWorld(V(-1, Y + 1.15, 0.2)); }, L = (x, y, z) => bed.localToWorld(V(x, y, z));
    return {
      T, cap: [1.2, 6.2, '05:31 · 버지니아주 해로 크릭 남쪽', '2소대 · 전방으로 이동 중'], fadeIn: 2.4, fadeOut: 1.1,
      lines: [
        [4.2, CO, '저… 소위님도 첫 전투십니까?', 2.4], [7.0, ME, '…그래. 너도 그렇다고 들었다.', 2.6],
        [10.2, CO, '네. 동생이 다음 달에 졸업하거든요. 그때까진 끝나겠죠?', 3.4], [14.2, PK, '끝나긴 하겠지. 전쟁이든, 우리든.', 2.6], [17.2, H, '파커, 막내 겁주지 마.', 2.0],
        [20.0, HQ, '2소대, 여기는 대대 본부. 본대가 여덟 시에 해로 크릭 다리를 지난다. 그 전에 길을 열어라. 지원 병력은 없다. 이상.', 6.4],
        [27.0, RO, '지원이 없다고? 카론 놈들이 참호를 세 겹이나 파 놨는데?', 3.4],
        [31.0, H, '위에서는 우리가 돌아올 거라고 생각 안 합니다, 소위님.', 3.2], [34.6, ME, '…전부 데리고 돌아간다. 그게 내 계획이다.', 3],
        [38.2, H, '손은 떨고 계시면서요.', 2.2], [41.0, ME, '…차가 흔들려서 그래.', 2], [43.5, H, '턱끈 풀렸습니다. 가만히 계십시오.', 2.6],
        [46.8, ME, '그러는 너는 헬멧도 안 썼잖아.', 2.2], [49.2, H, '헬멧을 쓰면 소위님 말이 잘 안 들립니다.', 2.6],
        [52.0, H, '…됐습니다. 돌아가면 커피 한 잔 사시는 겁니다.', 3], [55.4, ME, '두 잔 살게.', 1.6], [59.6, '운전병', '다 왔습니다! 하차! 하차!', 2.4],
      ],
      events: [[45.4, () => o.audio.pickup?.()], [57.6, () => o.audio.explosion?.(70, false)], [57.7, (c) => (c.shake = 1.4)], [60.4, () => { for (const id of ['hayes', 'whitaker', 'mckay']) { const s = b.by(id); if (s?.actor) s.actor.o = { ...s.actor.o, lean: 0.55, hands: 'knee' }; } }]],
      start: () => {
        S.begin(); if (!jeep) { jeep = S.jeep = convoyCar('jeep', (c, s) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: o.flashTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); p.scale.setScalar(s); return p; }); if (jeep) o.scene.add(jeep); } bed.visible = true; if (jeep) jeep.visible = true; S.light(0.62, 0.86, 0.8);
        place(0); for (const [id, [sd, z, a]] of Object.entries(SEATS)) { const s = b.by(id); if (!s) continue; s.root.visible = true; act(s).to('seat', { seatY: TRUCK.seat, ...a }).cut(); if (!UP.includes(id)) s.rifle.visible = false; seat(s, sd, z, a); } for (const s of b.allies) if (!SEATS[s.def.id]) s.root.visible = false;   // 2분대는 뒤차에 타고 있음
        const m = me(); S.cast.put(m, bed.localToWorld(V(TRUCK.w / 2 - 0.2, Y, 1.08)), bed.rotation.y + HP); act(m).to('seat', { seatY: TRUCK.seat, hands: 'elbows', foot: 0.46, legs: 0.19, lean: 0.3 }).cut();
      },
      tick: (dt, t) => {
        const v = place(t), sp = SP * v; o.audio.engine?.(0.25 + 0.35 * v); for (const [id, [sd, z, a]] of Object.entries(SEATS)) { const s = b.by(id); if (s) seat(s, sd, z, a, id === 'hayes' ? 0.92 * near(t) : 0); }
        { const k = near(t), A = b.by('hayes')?.actor, m = me(); if (A) { A.o.lean = 0.03 + 0.36 * k; A.o.bow = 0.02 - 0.17 * k; A.o.foot = 0.46 - 0.2 * k; if (k > 0.05) { const h = m.b.Head.getWorldPosition(V()); grab.copy(h).add(V(0, -0.075 + Math.sin(t * 9) * 0.004 * k, 0)).add(L(-0.1, 0, 0.06).sub(L(0, 0, 0))); A.o.grab = grab; A.o.grabK = k; } else A.o.grab = null; } if (m.actor) m.actor.o.shake = t < 43 ? 1 : 0.3; }
        S.cast.put('me', bed.localToWorld(V(TRUCK.w / 2 - 0.2, Y, 1.08)), bed.rotation.y + HP); S.cast.update(dt, o.camera.position); prev ??= 0; prev += sp * dt; for (const w of bed.userData.wheels) w.rotation.x = -prev / 0.5;
        if (jeep) { const z = zAt(t) + 15 + 1.5 * Math.sin(t * 0.3), x = roadX(z); jeep.position.set(x, G(x, z), z); jeep.rotation.y = Math.atan2(-(roadX(z - 2) - x), 2); jeep.userData.drive(-prev); }
        if (v > 0.2 && Math.random() < dt * 14) { const p = L((Math.random() - 0.5) * 2, 0.2, 2.6); o.effects.emit(p, { vel: [(Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.5, 1.2], life: 1.6, size: [0.5, 1.5], color: 0x8a8272, opacity: 0.16, gravity: -0.1, drag: 0.6 }); }
        // 가끔 멀리서 포성
        thump -= dt; if (thump < 0) { thump = 4 + Math.random() * 5; o.audio.explosion?.(150 + Math.random() * 60, false); }
        // 말하는 사람 · 듣는 사람의 고개
        const eye = o.camera.position, lk = (id, p) => { const a = b.by(id)?.actor; if (a) { a.o.look = p; } }, C = t > 3.6 && t < 13.8, HH = t > 30.4 && t < 56.6; lk('collins', C ? eye : t > 14 && t < 17 ? head('parker') : t > 26.6 && t < 31 ? head('rojas') : null); lk('hayes', HH ? (t > 37.6 && t < 39.4 ? L(0.5, Y + 0.6, 1.05) : t > 44 && t < 47.6 || t > 51.4 && t < 53 ? o.camera.position.clone().add(V(0, -0.2, 0)) : eye) : t > 16.8 && t < 19.4 ? head('parker') : t > 57.8 ? L(0, Y + 1, 3) : null); lk('whitaker', t > 26.8 && t < 31 ? head('rojas') : null); lk('parker', t > 13.8 && t < 19 ? head('collins') : null); lk('rojas', t > 26.4 && t < 31 ? head('hayes') : null); lk('mckay', t > 26.8 && t < 31 ? head('rojas') : t > 57.8 ? L(0, Y + 1, 3) : null); lk('ortiz', t > 58.2 ? L(0, Y + 1, 3) : null);
      },
      cam: (t) => {
        const m = me(), y = m.root.rotation.y, h = m.b.Head.getWorldPosition(V()).add(V(-Math.sin(y) * 0.1, 0.1, -Math.cos(y) * 0.1)), hand = () => m.b.RightHand.getWorldPosition(V()).lerp(m.b.LeftHand.getWorldPosition(V()), 0.5), hy = head('hayes').add(V(0, -0.03, 0)), K = [[0, L(0.2, Y + 0.72, 0.9)], [2.6, L(0.1, Y + 0.7, 1)], [4.4, head('collins')], [13.6, head('collins')], [14.6, head('parker')], [16.8, head('parker')], [17.8, hy], [19.4, hy], [20.8, head('grant')], [24.5, head('grant')], [26.0, L(-0.2, Y + 0.9, -1.6)], [27.4, head('rojas')], [30.2, head('rojas')], [31.2, hy], [34.6, hy], [35.4, head('collins')], [36.4, head('ortiz')], [37.4, hy], [39.4, hy], [40.2, hand()], [41.8, hand()], [42.8, hy], [56.4, hy], [58.2, L(-0.3, Y + 1.1, -2)], [60.2, L(-0.1, Y + 0.95, 3.4)], [T, L(0, Y + 0.7, 4)]];
        const p = keys(t, K), f = keys(t, [[0, V(66)], [3, V(66)], [5, V(46)], [13.4, V(44)], [14.6, V(56)], [16.8, V(54)], [17.8, V(46)], [19.4, V(46)], [21, V(58)], [26, V(60)], [27.6, V(44)], [30, V(44)], [31.4, V(44)], [34.6, V(42)], [36, V(54)], [37.6, V(42)], [39.4, V(42)], [40.4, V(54)], [41.8, V(54)], [43, V(44)], [45, V(48)], [49.2, V(46)], [53.4, V(46)], [56.4, V(42)], [58.4, V(62)], [T, V(66)]]).x; return { pos: h, look: p, fov: f, roll: bed.rotation.z, sway: 0.011 };
      },
      end: () => { bed.visible = false; if (jeep) jeep.visible = false; S.finish(true); o.player.yaw = 0; o.player.pitch = 0; b.start({ dead: [], yaw: 0, front: S.def.steps[0].front || null }); },
    };
  }

  // ═════ 2. 본대 통과 (장벽 폭파 뒤) ═════ 레이스는 길가에 서서 지켜봄. 차량 + 길 건너편을 걷는 보병
  column() {
    const o = this.o, S = this, b = this.st.battle, G = (x, z) => S.st.o.level.story.floorAt(x, z), X = (z) => roadX(z) + (z < -48 && z > -76 ? (FT.bridge.x - roadX(z)) * 0.6 : 0), T = 27.5, E = V(roadX(-79) + 6.2, 0, -79.5); E.y = G(E.x, E.z) + 1.66; const cars = [], KIND = o.phone ? ['apc', 'tank'] : ['jeep', 'apc', 'tank', 'apc'], SP = 5, walk = S.cast.list.filter(s => /^w\d/.test(s.def.id));
    return {
      T, cap: [1, 6, '07:58 · 해로 크릭 다리', '본대 통과'], fadeIn: 1, fadeOut: 0.9,
      lines: [[2.2, HQ, '2소대, 본대가 다리를 건넌다. 사백 명이 너희 덕에 산다.', 4], [8.4, W, '…지나갑니다. 헤이즈 중사님도 보셨어야 했는데.', 3.4], [12.8, HQ, '참고로, 적 지휘관 콜드웰이 십 분 뒤 헬기로 빠져나간다. 특수부대는 사십 분 거리다.', 5], [18.4, OZ, '사십 분… 그럼 놓칩니다.', 2.3], [21.2, ME, '십 분이면 우리가 간다.', 2.2], [23.8, W, '…셋이서 말입니까.', 1.8], [25.8, ME, '셋이서.', 1.4]],
      events: [],
      start: () => {
        S.begin(); if (!S.cars) { S.cars = KIND.map(k => convoyCar(k)).filter(Boolean); for (const c of S.cars) o.scene.add(c); } KIND.forEach((k, i) => { const c = S.cars[i]; if (c) { c.visible = true; cars.push([c, -49 + i * 14, k]); } });
        // 길가의 전사자 셋 (판초로 덮음): 헤이즈 · 로하스 · 그랜트
        ['hayes', 'rojas', 'grant'].forEach((id, i) => { const a = b.by(id); if (!a) return; a.root.visible = false; for (const e of S.old) if (e[0] === a) e[3] = false; const c = (S.covers ||= [])[i] ||= (() => { const m = covered(a, S.lib); o.scene.add(m); return m; })(), cx = E.x - 0.9 + i * 1.25, cz = E.z - 3.1 - i * 0.12; c.position.set(cx, G(cx, cz) + 0.01, cz); c.rotation.set(Math.atan2(G(cx, cz - 0.8) - G(cx, cz + 0.8), 1.6), [0.22, -0.1, 0.06][i], -Math.atan2(G(cx - 0.4, cz) - G(cx + 0.4, cz), 0.8), 'YXZ'); c.visible = true; });
        const spots = { whitaker: [-2.4, -3.9, 0.5], ortiz: [2.5, -4.9, 0.2] }; for (const [id, [x, z, yw]] of Object.entries(spots)) { const s = b.by(id); if (!s?.alive || s.gone) continue; s.actor?.clear(); const px = E.x + x, pz = E.z + z; S.pose(s, V(px, G(px, pz), pz), yw + 0.9); }
        walk.forEach((s, i) => { s.actor?.clear(); s.root.visible = true; });
      },
      tick: (dt, t) => {
        o.audio.engine?.(0.5 + 0.35 * Math.sin(t * 0.5));
        for (const [c, z0] of cars) { const z = z0 - t * SP, x = X(z) - 0.5, g = G(x, z), g2 = G(X(z - 2.5) - 0.5, z - 2.5); c.position.set(x, g, z); c.rotation.set(Math.atan2(g2 - g, 2.5), Math.atan2(-(X(z - 2.5) - 0.5 - x), 2.5), 0, 'YXZ'); c.userData.drive(t * SP); if (z > -120 && Math.random() < dt * 9) o.effects.emit(V(x + (Math.random() - 0.5) * 2, g + 0.2, z + 2.6), { vel: [(Math.random() - 0.5) * 1.2, 0.5, 0.8], life: 1.9, size: [0.6, 2], color: 0x8a8272, opacity: 0.14, gravity: -0.12, drag: 0.7 }); }
        // 보병: 차량 옆(서쪽 갓길)을 줄지어 걸음
        walk.forEach((s, i) => { const v = 1.45, z = -63 + i * 4.4 + (i % 2) * 0.7 - t * v, x = X(z) - 3.1 - (i % 2) * 0.5; s.brain.speed = v; S.cast.put(s, V(x, G(x, z), z), Math.atan2(-(X(z - 2) - X(z)), 2)); }); if (walk.length) S.cast.update(dt, o.camera.position);
        for (const id of ['whitaker', 'ortiz']) { const s = b.by(id); if (s?.alive && !s.gone && s.brain.script) s.brain.script.face = nrm(Math.atan2(-(E.x - s.root.position.x), -(E.z - s.root.position.z)) + (id === 'whitaker' ? (t > 8 && t < 12 || t > 23 ? 0.25 : -1.1) : (t > 17.6 && t < 21 ? 0.2 : 1.2))); }
      },
      cam: (t) => { const h = (id) => { const s = b.by(id); return s ? s.b.Head.getWorldPosition(V()).add(V(0, 0.05, 0)) : V(E.x - 4, E.y, E.z - 8); }, c = cars[Math.min(cars.length - 1, 1)], cp = c ? c[0].position.clone().add(V(0, 1.2, 0)) : V(X(-60), E.y, -60), far = V(4, G(4, -186) + 5, -186), w = h('whitaker'), wv = w.clone().lerp(V(X(-90), w.y, -90), 0.2), cv = S.covers?.[0] ? S.covers[0].position.clone().lerp(S.covers[1]?.position || w, 0.6).lerp(w, 0.2) : w; return { pos: E, look: keys(t, [[0, V(X(-60), E.y - 0.4, -58)], [2.5, V(X(-60), E.y - 0.4, -61)], [5.2, cp], [7.2, cp], [8.6, wv], [9.6, wv], [10.6, cv], [12.2, cv], [13.4, V(X(-72), E.y - 0.3, -70)], [16.4, V(X(-84), E.y - 0.2, -84)], [18.2, h('ortiz')], [20.2, h('ortiz')], [21.6, far], [23.2, far], [24, w], [T, w]]), fov: keys(t, [[0, V(60)], [7.2, V(62)], [9, V(50)], [12, V(50)], [13.4, V(62)], [16.4, V(62)], [18.2, V(46)], [20.2, V(46)], [21.8, V(40)], [23.2, V(36)], [24.2, V(50)], [T, V(46)]]).x, sway: 0.008 }; },
      end: () => { for (const c of S.cars) c.visible = false; for (const s of walk) s.brain.speed = 0; S.finish(true); },
    };
  }

  // ═════ 3. 훈장 수여식 (임무를 마친 뒤) ═════ 살아 돌아온 셋 · 줄지어 선 추모 표식 → 해 질 녘, 헤이즈에게 커피 두 잔
  dusk(on) {   // 해 질 녘 빛 (켜고 끔)
    const L = this.o.light, U = L.sky?.material?.uniforms, fog = this.o.scene.fog; this.day ||= { c: L.sun.color.clone(), h: L.hemi.color.clone(), k: U?.uK.value.x, f: fog?.color.clone(), e: this.o.scene.environment }; const D = this.day;
    if (on) { this.light(0.5, 0.86, 0.78); L.sun.color.set(0xff8f4c); L.hemi.color.set(0x9a90b4); if (U) { U.uK.value.x = D.k * 0.42; U.uTint?.value.set(1.75, 0.86, 0.5); } fog?.color.set(0x6d4a3a); } else { L.sun.color.copy(D.c); L.hemi.color.copy(D.h); if (U) { U.uK.value.x = D.k; U.uTint?.value.set(1, 1, 1); } if (fog) fog.color.copy(D.f); }
  }
  medal() {
    const o = this.o, S = this, b = this.st.battle, G = this.G, cx = roadX(131), P = (x, z) => V(cx + x, G(cx + x, z), z), T = 81, CUT = 61.4, mz = 132.4, me = () => S.cast.by('me2'); let mem = this.mem, box = this.box, pin = this.pin, dusk = false;
    const UP = [['whitaker', 127.7], ['ortiz', 128.9]], lx = -3.4, ROWS = [['parker', 'collins', 'hayes', 'mckay', 'bennett', 'rojas'], ['grant', 'doyle', 'harper', 'webb', 'reed']], SEAT = 1.3, BOX = 0.62;   // 왼쪽: 살아남은 둘, 그 옆으로 돌아오지 못한 사람들
    const hy = () => mem.hayes || Object.values(mem)[0], HL = V(), HR = V(), W3 = (x, y, z) => { const m = me(); return m.root.localToWorld(V(x, y, z)); };
    return {
      T, cap: [1.4, 6.4, '사흘 뒤 · 전방 기지', '훈장 수여식'], fadeIn: 2.2, fadeOut: 0, cuts: [CUT],
      lines: [
        [3.6, '대대장', '레이스 소위. 2소대가 연 길로, 본대 사백 명이 살아서 지나갔다.', 4.4], [8.6, '대대장', '그리고 특수부대가 맡기로 했던 표적을, 소대 하나로 끝냈다.', 4],
        [13.6, '대대장', '은성 훈장. 수훈 십자장. 그리고 전상장.', 3.8], [21.8, '대대장', '오늘부로 두 계급 특진이다. 레이스 대위.', 3.6],
        [27.0, ME, '감사합니다. …하지만 이건 제 것이 아닙니다.', 3.8], [36.0, '대대장', '…그래. 그래서 더 네가 달아야 한다. 저들 이름으로.', 3.8],
        [40.2, '대대장', '하나가 더 있다. 특수작전사령부 전출 명령서다. 자네를 콕 집어 요청했더군. 오늘 밤 비행기다.', 5.6],
        [47.2, W, '소대, 차렷! 레이스 대위님께… 경례!', 3], [51.8, W, '헤이즈 중사님이라면 이렇게 말했을 겁니다. 처음치고는… 나쁘지 않으셨다고.', 4.6], [57.4, ME, '…전부 데리고 돌아온다고 했는데.', 3],
        [71.2, ME, '…두 잔 사기로 했잖아.', 3.4],
      ],
      events: [
        [13.2, () => { S.cast.by('col').actor.o.take = 1; }], [47.8, () => { for (const s of S.up) s.actor.to('salute', { look: s.actor.o.look }, 4); S.cast.by('col').actor.to('salute', {}, 4); }], [49.4, () => me().actor.to('salute', {}, 4)], [55, () => { me().actor.to('stand', {}, 3); for (const s of S.up) s.actor.to('stand', {}, 3); S.cast.by('col').actor.to('stand', { hands: 'back' }, 3); }],
        [CUT, () => {   // 모두 떠난 뒤
          dusk = true; S.dusk(true); for (const s of S.up) s.root.visible = false; for (const id of ['col', 'adj']) S.cast.by(id).root.visible = false; box.visible = S.paper.visible = false; for (const m of pin) m.visible = false; const z = hy().position.z, m = me(); S.cast.put('me2', P(lx + SEAT, z), HP); act(m).to('seat', { seatY: 0.43, foot: 0.4, legs: 0.27, lean: 0.12, bow: 0.05, mugs: [HL, HR] }).cut(); for (const c of [...S.mugs, ...S.crates]) c.visible = true;
          S.crates[0].position.copy(P(lx + SEAT + 0.06, z)); S.crates[1].position.copy(P(lx + SEAT - BOX - 0.08, z)); S.crates[1].rotation.y = 0.08;
        }], [69.2, () => { o.audio.pickup?.(); }], [76.2, (c) => { c.title('프롤로그 1부', '해로 크릭', '끝'); }],
      ],
      start: () => {
        S.st.stopSay?.(); S.begin(); S.light(1.08, 1.04, 1.1); S.flagAt ||= [S.flag.position.clone(), S.flag.rotation.y]; S.flag.position.copy(P(0.9, 124.6)); S.flag.rotation.y = -0.5;
        if (!mem) {
          mem = S.mem = {}; ROWS.slice(0, o.phone ? 1 : 2).forEach((R, r) => { const L = R.map(id => b.by(id)).filter(Boolean); L.forEach((s, i) => { const g = memorial(s, s.def.name), z = 130.15 + (i + r * 0.5) * 1.1; o.scene.add(g); g.userData.at = [lx - r * 1.2, z]; mem[s.def.id] = g; }); });
          box = S.box = medalCase(); o.scene.add(box); pin = S.pin = [0, 1, 2].map(k => { const m = medal(k); o.scene.add(m); return m; }); S.paper = orderPaper(); o.scene.add(S.paper); S.mugs = [mug(), mug()]; S.crates = [crate(S.lib), crate(S.lib)]; for (const c of [...S.mugs, ...S.crates]) o.scene.add(c);
        }
        for (const g of Object.values(mem)) { g.visible = true; g.position.copy(P(...g.userData.at)); g.rotation.y = -HP; } box.visible = true; for (const m of [...pin, ...S.mugs, ...S.crates]) m.visible = false; S.paper.visible = false; S.up = []; for (const s of b.allies) s.root.visible = false;
        for (const [id, z] of UP) { const s = b.by(id); if (!s?.alive || s.gone) continue; s.root.visible = true; if (s.brain.downed) b.raise(s, 100); act(s).to('stand', {}).cut(); s.rifle.visible = false; S.pose(s, P(lx, z), -HP); S.up.push(s); }
        S.cast.put('me2', P(0, mz), 0); act(me()).to('stand', {}).cut(); S.cast.update(0.03, o.camera.position); S.pinAt = this.chest(me()); S.cast.put('col', P(0.05, mz - 1.02), PI); act(S.cast.by('col')).to('stand', {}).cut(); S.cast.put('adj', P(0.95, mz - 1.2), PI - 0.45); act(S.cast.by('adj')).to('stand', { hold: V() }).cut();
      },
      tick: (dt, t, cs) => {
        const col = S.cast.by('col'), adj = S.cast.by('adj'), m = me(), eye = o.camera.position;
        if (dusk) {   // 상자에 마주 앉아, 한 잔은 헤이즈 앞에 놓아 주고 한 잔은 두 손으로 쥠
          const out = keys(t, [[66.2, 0], [68.8, 1]]), back = keys(t, [[69.3, 0], [71.2, 1]]), A = m.actor.o, sip = keys(t, [[74, 0], [76, 1]]), top = S.crates[1].position.y - m.root.position.y + 0.402, g = (sd, p) => p.clone().add(V(sd * 0.064, 0.02, 0.086).applyQuaternion(m.root.quaternion)), put = W3(0.03, top, -BOX - 0.13), own = W3(-0.06 + 0.05 * back, 0.76 + 0.14 * sip, -0.37);
          const his = W3(0.11, 0.76, -0.37).lerp(W3(0.05, top + 0.12, -BOX - 0.03), Math.min(1, out * 1.35)).lerp(put, Math.max(0, out - 0.45) / 0.55); HL.copy(g(-1, own)); HR.copy(back > 0 ? g(1, put).lerp(g(1, own), back) : g(1, his)); A.lean = 0.12 + 0.44 * out * (1 - back); A.bow = 0.05 - 0.1 * out * (1 - back);
          S.mugs[0].position.copy(own); S.mugs[0].rotation.y = -HP + 0.5; S.mugs[1].position.copy(out < 1 ? his : put); S.mugs[1].rotation.y = 0.4;
          if (Math.random() < dt * 8) { const c = S.mugs[Math.random() < 0.5 ? 0 : 1].position; o.effects.emit(c.clone().add(V((Math.random() - 0.5) * 0.03, 0.1, (Math.random() - 0.5) * 0.03)), { vel: [(Math.random() - 0.5) * 0.03, 0.12, 0.02], life: 1.5, size: [0.025, 0.11], color: 0xd8d0c8, opacity: 0.13, gravity: -0.02, drag: 0.4 }); }
          cs.black = Math.max(0, Math.min(1, (t - 73.8) / 2.2)); S.cast.update(dt, eye); return;
        }
        const A = col.actor.o, h = adj.root.localToWorld(V(0, 1.12, -0.36)); adj.actor.o.hold = h; adj.actor.o.holdW = 0.155; box.position.copy(h).y += 0.03; box.rotation.set(0.3, adj.root.rotation.y + PI, 0, 'YXZ');
        // 훈장 셋을 하나씩: 상자 → 레이스 가슴
        const pa = (k) => m.b.Spine2.localToWorld(S.pinAt[k].clone()), t0 = [14.2, 16.5, 18.6]; let give = null, gk = 0;
        t0.forEach((a, k) => { const q = box.userData.medals[k], u = t - a, src = q.getWorldPosition(V()); q.visible = u < 0.55; const M = pin[k]; M.visible = u >= 0.55; if (u > 0 && u < 2.1) { const go = Math.min(1, Math.max(0, (u - 0.6) / 0.6)); give = u < 0.6 ? src : src.clone().lerp(pa(k), go * go * (3 - 2 * go)); gk = Math.min(1, u / 0.4) * Math.min(1, (2.1 - u) / 0.4); if (u >= 0.55) { M.position.copy(u < 1.2 ? give : pa(k)); } } else if (u >= 2.1) M.position.copy(pa(k)); M.rotation.set(-0.16, PI, 0, 'YXZ'); });
        // 명령서
        const e = t - 41.2; if (e > 0 && e < 6.5) { const u = Math.min(1, e / 1.1), hand = V(cx + 0.02, m.root.position.y + 1.22, mz - 0.5); S.paper.visible = e > 0.25; give = col.root.localToWorld(V(0.3, 1.0, -0.15)).lerp(hand, u * u * (3 - 2 * u)); gk = Math.min(1, e / 0.3) * Math.min(1, Math.max(0, (6.5 - e) / 0.6)); S.paper.position.copy(give).add(V(0, 0.03, 0.13)); S.paper.rotation.set(-0.75, 0, 0); if (e > 3.4) { m.actor.o.hold = S.paper.position.clone().add(V(0, -0.07, 0.1)); m.actor.o.holdW = 0.115; } } else { S.paper.visible = e >= 6.5 && t < 46; if (e >= 6.5 && m.actor.o.hold) m.actor.o.hold = null; }
        A.give = give || A.give; A.giveK = gk; if (gk <= 0) A.give = null;
        const L = t > 26.6 && t < 35.4 || t > 46.8; A.look = eye; for (const s of S.up) s.actor.o.look = L || t > 21 && t < 26 ? eye : null; adj.actor.o.look = t < 21 && t > 13 ? box.position : eye; S.cast.update(dt, eye);
      },
      cam: (t) => {
        const m = me(), M = (id, y = 0.75) => (mem[id] || hy()).position.clone().add(V(0, y, 0));
        if (dusk) { const h = m.b.Head.getWorldPosition(V()).add(V(-0.1, 0.09, 0)), top = M('hayes', 0.8), tag = M('hayes', 0.5), hold = W3(0, 0.78, -0.5), cup = S.crates[1].position.clone().add(V(0, 0.46, 0)); return { pos: h, look: keys(t, [[CUT, top], [63.8, top], [65.2, hold], [66.2, hold], [68.2, cup], [69.6, cup], [71.6, tag], [T, tag]]), fov: keys(t, [[CUT, 60], [64, 58], [65.4, 62], [69.6, 60], [72, 62], [T, 56]]), sway: 0.006 }; }
        const h = m.b.Head.getWorldPosition(V()).add(V(0, 0.1, -0.1)), F = () => S.cast.by('col').b.Head.getWorldPosition(V()).add(V(0, 0.06, 0)), chest = V(cx - 0.06, h.y - 0.42, mz - 0.24), hd = (id) => { const s = b.by(id); return s && S.up.includes(s) ? s.b.Head.getWorldPosition(V()).add(V(0, 0.05, 0)) : M('hayes'); }, wh = hd('whitaker'), fl = S.flag.position.clone().add(V(1.4, 7.2, 0)), mid = wh.clone().lerp(hd('ortiz'), 0.5), far = (mem.rojas || hy()).position.clone().add(V(0, 0.7, 0));
        return { pos: h, look: keys(t, [[0, fl], [2.6, fl], [4, F()], [12.6, F()], [13.8, box.position.clone()], [15.0, box.position.clone()], [16, chest], [20.4, chest], [21.8, F()], [26.2, F()], [27.8, M('parker')], [28.6, M('parker')], [31.6, far], [32.2, far], [33.4, M('hayes')], [35, M('hayes')], [36.4, F()], [40.8, F()], [42.4, S.paper.position.clone()], [45.2, S.paper.position.clone()], [47.2, mid], [50.6, mid], [51.8, wh], [56.2, wh], [57.6, M('hayes')], [CUT, M('hayes', 0.85)]]), fov: keys(t, [[0, 60], [26.4, 60], [28.4, 46], [32, 50], [34.6, 36], [36.6, 60], [45.6, 60], [47.4, 46], [50.6, 46], [52, 40], [56.4, 38], [58, 36], [CUT, 32]]), sway: 0.007 };
      },
      end: () => { if (dusk) S.dusk(false); for (const g of [...Object.values(mem), box, ...pin, ...S.mugs, ...S.crates, S.paper]) g.visible = false; S.flag.position.copy(S.flagAt[0]); S.flag.rotation.y = S.flagAt[1]; S.finish(false); },
    };
  }
}
