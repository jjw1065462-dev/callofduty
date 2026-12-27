// 블랙 타이드 인트로 컷신 (35초, 끊김 없이 게임으로 이어짐)
//   상태: INTRO_CUTSCENE(입력 잠금) → GAMEPLAY. ESC / Space 길게(0.5초) 또는 '건너뛰기' 길게 누르기 → 35초 끝 상태로 바로
//   0–5s   해무 속을 달리는 검은 고무보트를 낮은 각도로 따라감
//   5–11s  선미에 무릎 꿇은 레이스 어깨 너머(OTS): 노리쇠 당김 · 야간 투시경 점등
//   11–18s 1인칭 전환: 크레인·컨테이너·서치라이트·순찰병 실루엣, 보트가 느려져 사다리 앞에 멈춤 (00:12 무전)
//   18–26s 원테이크 1인칭: 사다리를 올라 몸을 낮추고 컨테이너 모서리까지 이동
//   26–32s 틈 사이로 보초 둘과 붉은 관제탑, 화면 가장자리부터 HUD 가 스캔되듯 켜짐 (00:27 무전)
//   32–35s 왼손을 들어 손목 단말기 확인 → 다시 총을 잡음 → 조작 시작
// 좌표·시각은 아래 INTRO 상수만 고치면 됨 (보트 경로 · 무릎 자리 · 이동 경로 · 사건 시각)
import * as THREE from 'three';
import { BT } from '../world/blackTide.js';
import { WATER_Y } from '../world/harbor.js';
import { hudBoot, hudBootEnd } from './comms.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const OV = 'OVERLORD';

export const INTRO = {
  T: 35,
  // 보트 경로 (3차 베지어, 수면 x/z): 남서쪽 바다 → 서쪽 외곽 부두 사다리 앞
  path: [[-212, -152], [-176, -100], [-139, -68], [BT.rib.x, BT.rib.z]],
  arrive: 16.6,                 // 보트가 멈추는 시각
  kneel: [-1.85, 0.14, 0.55],   // 보트 안 무릎 자리 (보트 기준: +x 뱃머리, +z 오른쪽)
  fpEye: [-1.95, 1.5, 0.6],     // 1인칭 장면 눈 위치 (보트 기준, 의자 너머가 보이게 반쯤 일어선 자세)
  climb: [19.0, 21.6],          // 사다리 오르기
  walk: [21.9, 26.0],           // 몸 낮춰 엄폐물까지
  boot: 25.4,                   // HUD 부팅 시작
  wrist: 32.1,                  // 손목 단말기
  lines: [
    [12, OV, '레이스, 이곳은 오버로드. 포트 그레이헤이븐 외곽 접안 확인했다. 전파 방해 때문에 위성 시야가 제한적이다.'],
    [27, OV, '제1 관제탑에 침투해 재밍 장치를 무력화해라. 교전은 최소화한다.'],
  ],
  // 엄폐물 옆에서 보는 곳 (보초 둘 → 관제탑)
  look: { sentry: [-113, 1.3, -22], tower: [BT.tower.x, 20, BT.tower.z] },
};

const bez = (P, u) => {
  const a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, d = u ** 3;
  return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
};

export class BlackTideIntro {
  // g: { camera, player, weapons, audio, comms, mission, bt(블랙 타이드 세트), operator(Soldier), onEnd(), setHud(on) }
  constructor(g) {
    this.g = g; this.on = false;
    this.dom = document.createElement('div'); this.dom.id = 'cine'; this.dom.hidden = true;
    this.dom.innerHTML = '<div class="lb top"></div><div class="lb bot"></div><div class="cCap"><small></small><span></span></div><div class="cSkip"><i></i><span>' + (matchMedia('(pointer: coarse)').matches ? '길게 눌러 건너뛰기' : 'Space / Esc 길게 — 건너뛰기') + '</span></div><div class="cFade"></div>';
    document.body.append(this.dom);
    this.cap = this.dom.querySelector('.cCap'); this.fade = this.dom.querySelector('.cFade'); this.skipEl = this.dom.querySelector('.cSkip');
    this.hold = 0; this.holdKeys = new Set(); this.touchHold = false;
    // 누른 시각을 바로 기록 (프레임이 느려도 0.5초 이상 눌렀다 떼면 건너뜀)
    const down = () => { if (!this.holdAt) this.holdAt = performance.now() / 1000; };
    const up = () => { if (this.holdAt && performance.now() / 1000 - this.holdAt >= 0.5) this.wantSkip = true; if (!this.holdKeys.size && !this.touchHold) this.holdAt = 0; };
    addEventListener('keydown', (e) => { const c = e.key === 'Escape' || e.key === 'UIKeyInputEscape' ? 'Escape' : e.code; if (this.on && !e.repeat && (c === 'Space' || c === 'Escape')) { e.preventDefault(); this.holdKeys.add(c); down(); } });
    addEventListener('keyup', (e) => { const c = e.key === 'Escape' || e.key === 'UIKeyInputEscape' ? 'Escape' : e.code; if (this.holdKeys.delete(c)) up(); });
    this.skipEl.addEventListener('pointerdown', (e) => { e.preventDefault(); this.touchHold = true; down(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) this.skipEl.addEventListener(ev, () => { if (this.touchHold) { this.touchHold = false; up(); } });
    // NVG 렌즈 불빛 (선미 대원 머리)
    const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    this.nvg = new THREE.Group();
    for (const s of [-1, 1]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x5dff8c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.09); sp.position.set(s * 0.034, 0, 0); this.nvg.add(sp); }
    this.nvg.visible = false; g.camera.parent ? g.camera.parent.add(this.nvg) : g.scene?.add(this.nvg);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
  }

  // ───── 시작 / 끝 ─────
  start() {
    const { player, mission, bt, operator, audio, comms } = this.g;
    this.on = true; this.t = 0; this.fired = new Set(); this.boot = { n: 0 }; this.hold = 0; this.holdKeys.clear(); this.touchHold = false; this.holdAt = 0; this.wantSkip = false;
    this.dom.hidden = false; this.dom.classList.remove('open'); this.fade.style.opacity = 1;
    bt.state.ribDrive = true; bt.rope.visible = false;
    operator.root.visible = true; this.fakeBrain(operator);
    player.cine = true; player.stanceQueued = 1;   // 마지막 자리(엄폐물 옆)에서 앉은 채로 시작
    this.g.weapons.cineDown = 1; this.g.weapons.wristT = -1;
    comms.clearRadio();
    this.g.setHud('cine');
    this.lastShot = -1;
    audio.engine?.(1);
    this.update(0);
  }
  // 선미 대원: AI 없이 무릎 꿇고 총을 낮춰 든 자세 (Soldier 의 교전 분기를 빌림)
  fakeBrain(op) {
    op.brain = { on: true, update() {}, speed: 0, run: false, crouch: 1, faceYaw: null, aim: 0.35, reset() {} };
  }
  finish(skipped) {
    if (!this.on) return;
    const { player, bt, operator, audio, comms, mission, weapons } = this.g;
    this.on = false; this.dom.hidden = true; this.nvg.visible = false;
    bt.state.ribDrive = null; bt.rope.visible = true;
    bt.wake.visible = true; bt.wakeMat.opacity = 0;
    operator.brain = null; operator.root.visible = false;
    player.cine = false;
    weapons.cineDown = 0;
    audio.engine?.(0);
    // 마지막 장면과 같은 시선으로 조작 시작
    const f = this.finalView();
    player.yaw = f.yaw; player.pitch = f.pitch;
    if (skipped) {
      weapons.wristT = -1;
      for (const [t, who, text] of INTRO.lines) if (!this.fired.has('L' + t)) comms.triggerRadioComms(who, text);
      if (!this.fired.has('obj')) mission.setObjective(mission.step?.obj);
    }
    hudBootEnd();
    this.g.onEnd();
  }
  skip() { if (this.on) this.finish(true); }
  finalView() {
    const c = BT.cover, eye = V(c.x, 0.98, c.z), L = V(...INTRO.look.sentry).lerp(V(...INTRO.look.tower), 0.42);
    const d = L.sub(eye);
    return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)), eye };
  }

  // ───── 보트: 경로 위치 · 방향 · 흔들림 ─────
  boat(t) {
    const { bt } = this.g, rib = bt.rib, P = INTRO.path, A = INTRO.arrive;
    const u = clamp(t / A), s = 1 - (1 - u) ** 1.5;          // 점점 느려짐
    const [x, z] = bez(P, s), [x2, z2] = bez(P, Math.min(1, s + 0.01));
    // 사다리 앞에서 안벽과 나란하게 돌려 댐
    const path = Math.atan2(-(z2 - z), x2 - x), turn = sm((u - 0.62) / 0.38);
    let dy = BT.rib.yaw - path; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const yaw = path + dy * turn;
    const speed = 2.1 * (1 - u) ** 1.1;                       // 0 ~ 2 (상대 속도)
    const tt = this.t;
    const k2 = 0.35 + speed * 0.5;
    rib.position.set(x, WATER_Y - 0.12 + Math.sin(tt * 1.7) * 0.05 * k2 + speed * 0.04, z);
    rib.rotation.set(Math.sin(tt * 1.25) * 0.03 * k2, yaw, Math.sin(tt * 1.9 + 1) * 0.02 * k2 + speed * 0.06, 'YXZ');
    rib.updateMatrixWorld(true);
    bt.wakeMat.opacity = clamp(speed * 0.55, 0, 0.75);
    if (bt.wakeMat.map) bt.wakeMat.map.offset.y -= speed * 0.02;
    return speed;
  }
  local(x, y, z) { return V(x, y, z).applyMatrix4(this.g.bt.rib.matrixWorld); }

  // ───── 매 프레임 ─────
  update(dt) {
    if (!this.on) return;
    const g = this.g, { camera, audio, comms, operator, weapons, mission } = g;
    // 건너뛰기: 길게 누르기
    // (실제 시간 기준: 느린 기기에서 프레임 시간이 잘려도 0.5초 누르면 건너뜀)
    this.hold = this.holdAt ? performance.now() / 1000 - this.holdAt : 0;
    this.skipEl.style.setProperty('--k', clamp(this.hold / 0.5).toFixed(3));
    if (this.hold >= 0.5 || this.wantSkip) { this.skip(); return; }

    this.t += dt; const t = this.t;
    const once = (k, at, fn) => { if (t >= at && !this.fired.has(k)) { this.fired.add(k); fn(); } };
    const speed = t < INTRO.arrive + 1 ? this.boat(t) : (this.boat(INTRO.arrive), 0);
    // 엔진: 달리다가 사다리 앞에서 줄임
    audio.engine?.(t < 9 ? 1 : t < INTRO.arrive ? lerp(1, 0.18, sm((t - 9) / (INTRO.arrive - 9))) : t < INTRO.arrive + 0.8 ? 0.12 : 0);

    // 사건
    once('cap', 0.9, () => { this.cap.querySelector('small').textContent = 'PORT GRAYHAVEN · MARYLAND, USA · 02:40'; this.cap.querySelector('span').textContent = '태스크포스 09 · 단독 침투 — WRAITH'; this.cap.classList.add('on'); });
    once('capOff', 4.6, () => this.cap.classList.remove('on'));
    once('act', 1.8, () => comms.showAct(1, '침묵의 상륙', 'SILENT LANDFALL'));
    once('bolt', 7.0, () => { audio.boltRack?.(); this.bolt = t; });
    once('nvg', 8.7, () => { audio.nv?.(true); this.nvg.visible = true; });
    for (const [at, who, text] of INTRO.lines) once('L' + at, at, () => comms.triggerRadioComms(who, text));
    once('horn', 13.6, () => audio.foghorn?.());
    once('rope', INTRO.arrive + 0.4, () => { g.bt.rope.visible = true; });
    once('stand', 18.2, () => audio.step?.({ crouch: false }));
    once('open', INTRO.boot - 0.4, () => this.dom.classList.add('open'));
    once('boot0', INTRO.boot, () => { g.setHud('boot'); hudBoot(-1, audio, this.boot); });
    once('obj', 29.4, () => mission.setObjective(mission.step?.obj));
    once('wrist', INTRO.wrist, () => { weapons.wristT = 0; });
    once('tap', INTRO.wrist + 0.95, () => audio.wristTap?.());
    if (t >= INTRO.boot) hudBoot(t - INTRO.boot, audio, this.boot);
    // 사다리 가로대 · 발소리
    const [c0, c1] = INTRO.climb;
    for (let i = 0; i < 5; i++) once('r' + i, c0 + 0.25 + i * (c1 - c0 - 0.4) / 4, () => audio.rung?.(1));
    const [w0, w1] = INTRO.walk;
    for (let i = 0; i < 10; i++) once('s' + i, w0 + 0.15 + i * 0.4, () => { if (t < w1) audio.step?.({ crouch: true }); });

    // 화면 처음 · 장면 바뀔 때 잠깐 검게
    const cutAt = [0, 5, 11];
    let fade = 0;
    for (const c of cutAt) { const d = t - c; if (d >= 0 && d < 0.5) fade = Math.max(fade, c === 0 ? 1 - d / 1.2 : 1 - d / 0.35); const d2 = c - t; if (c > 0 && d2 >= 0 && d2 < 0.25) fade = Math.max(fade, 1 - d2 / 0.25); }
    if (t < 1.2) fade = Math.max(fade, 1 - t / 1.2);
    this.fade.style.opacity = clamp(fade).toFixed(3);

    // 선미 대원 (3인칭 장면): 보트에 붙여 움직임
    const kneel = this.local(...INTRO.kneel);
    const third = t < 11;
    operator.root.visible = third;
    if (third) {
      const ry = g.bt.rib.rotation.y;
      operator.root.position.set(kneel.x, kneel.y, kneel.z);
      operator.root.rotation.y = ry - Math.PI / 2;    // 보트 +x(뱃머리) 쪽을 봄
      const ahead = this.local(INTRO.kneel[0] + 8, 0.6, INTRO.kneel[2]);
      operator.update(dt, ahead);
      if (this.bolt != null && t - this.bolt < 0.5) operator.flinch = Math.max(operator.flinch || 0, 0.25 * (1 - (t - this.bolt) / 0.5));
      if (this.nvg.visible) { operator.head?.(this.nvg.position); this.nvg.position.addScaledVector(V(-Math.sin(operator.root.rotation.y), 0, -Math.cos(operator.root.rotation.y)), 0.12).y += 0.02; this.nvg.quaternion.copy(camera.quaternion); }
    } else this.nvg.visible = false;

    // 카메라
    const shot = t < 5 ? 0 : t < 11 ? 1 : t < 18 ? 2 : 3;
    this.fp = shot >= 2;
    weapons.cineDown = shot < 3 ? 1 : t < INTRO.climb[1] + 0.25 ? 1 : t < INTRO.walk[1] ? 0.55 : Math.max(0, 1 - (t - INTRO.walk[1]) / 0.6) * 0.55;
    const rib = g.bt.rib, ry = rib.rotation.y, fwd = V(Math.cos(ry), 0, -Math.sin(ry)), right = V(Math.sin(ry), 0, Math.cos(ry));
    let pos, look, roll = 0, fov = 55;
    if (shot === 0) {
      // 낮은 각도 추적: 보트 앞-오른쪽 수면 바로 위에서, 보트가 카메라를 지나쳐 감
      const k = t / 5, c = V(rib.position.x, WATER_Y, rib.position.z);
      pos = c.clone().addScaledVector(fwd, lerp(7.5, 1.5, k)).addScaledVector(right, lerp(5.2, 4.2, k)); pos.y = WATER_Y + 0.38 + Math.sin(t * 2.1) * 0.05;
      look = c.clone().addScaledVector(fwd, lerp(0.5, -1.5, k)); look.y = WATER_Y + lerp(1.1, 1.4, k);
      roll = Math.sin(t * 1.3) * 0.02; fov = 46;
    } else if (shot === 1) {
      // 어깨 너머: 오른쪽 어깨 뒤에서 뱃머리 너머 항구를 봄, 천천히 다가감
      const k = sm((t - 5) / 6);
      pos = this.local(INTRO.kneel[0] - lerp(1.15, 0.85, k), 0.14 + lerp(1.4, 1.3, k), INTRO.kneel[2] + lerp(0.55, 0.45, k));
      look = this.local(INTRO.kneel[0] + 10, 0.14 + 1.0, INTRO.kneel[2] - 0.5);
      roll = rib.rotation.z * 0.6; fov = 50;
    } else if (shot === 2) {
      // 1인칭 (무릎): 항구 쪽 → 서치라이트 → 다가오는 안벽 사다리
      pos = this.local(...INTRO.fpEye);
      const k = sm((t - 11) / 4), k2 = sm((t - 15) / 3);
      const a = V(-118, 9, -6), b = V(-104, 14, 6), lad = V(BT.ladderW.x, -0.2, BT.ladderW.z + 0.6);
      look = a.lerp(b, k).lerp(lad, k2);
      roll = rib.rotation.z * 0.8; fov = 62;
    } else {
      // 원테이크: 일어서서 사다리 → 오르기 → 몸 낮춰 이동 → 엄폐물 옆에서 봄
      fov = 66;
      const deck = WATER_Y - 0.12 + 0.14, Lx = BT.ladderW.x, Lz = BT.ladderW.z;
      const base = V(Lx, deck, Lz - 0.62);                      // 사다리 앞 보트 위
      const top = V(Lx, 0, Lz + 1.15);                           // 안벽 위
      const [c0, c1] = INTRO.climb, [w0, w1] = INTRO.walk, f = this.finalView();
      if (t < c0) {
        const k = sm((t - 18) / (c0 - 18));
        const from = this.local(...INTRO.fpEye);
        pos = from.lerp(V(base.x, base.y + 1.57, base.z), k);
        pos.y += Math.sin(k * Math.PI) * 0.15;
        look = V(Lx, 0.2, Lz + 2).lerp(V(Lx, 1.2, Lz + 1.2), k);
      } else if (t < c1) {
        const k = (t - c0) / (c1 - c0), e = sm(k);
        pos = V(Lx, lerp(base.y + 1.57, 0.95, e), lerp(base.z, Lz + 0.05, Math.min(1, k * 3)));
        pos.y += Math.sin(k * Math.PI * 5) * 0.03; pos.x += Math.sin(k * Math.PI * 5) * 0.03;
        look = V(Lx, pos.y + lerp(0.9, 0.1, e), Lz + 3);
      } else if (t < w0) {
        const k = sm((t - c1) / (w0 - c1));
        pos = V(Lx, lerp(0.95, 0.98, k), lerp(Lz + 0.05, top.z, k));
        look = V(Lx + 2, 0.9, Lz + 6);
      } else if (t < w1) {
        // 몸 낮춰 달리기: 안벽 위 → 엄폐 컨테이너 모서리
        const k = sm((t - w0) / (w1 - w0)), P0 = V(top.x, 0, top.z), P1 = V(-130.5, 0, -32.6), P2 = f.eye.clone();
        const a = P0.clone().lerp(P1, k), b = P1.clone().lerp(P2, k); pos = a.lerp(b, k);
        pos.y = 0.98 + Math.abs(Math.sin(t * 7.8)) * 0.035;
        const dir = V(-Math.sin(f.yaw), 0, -Math.cos(f.yaw));
        look = pos.clone().add(V(P2.x - P0.x, 0, P2.z - P0.z).normalize().lerp(dir, sm((t - w0 - 1.5) / 2)).multiplyScalar(10)); look.y = lerp(0.9, 0.98 + Math.tan(f.pitch) * 10, sm((t - w0 - 1.5) / 2));
      } else {
        // 엄폐물 옆: 보초 → 관제탑 → 최종 시선
        const S = V(...INTRO.look.sentry), T = V(...INTRO.look.tower);
        const k1 = sm((t - w1) / 2.2), k2 = sm((t - 28.6) / 2.6), k3 = sm((t - 31.4) / 1.2);
        const fin = f.eye.clone().add(V(-Math.sin(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch), -Math.cos(f.yaw) * Math.cos(f.pitch)).multiplyScalar(20));
        pos = f.eye.clone();
        look = S.clone().lerp(T, k2).lerp(fin, k3);
        pos.x += (1 - k3) * 0.12 * Math.sin(t * 0.5);   // 숨 쉬듯 미세하게
        void k1;
      }
    }
    camera.fov += (fov - camera.fov) * Math.min(1, dt * 4 + (this.lastShot !== shot ? 1 : 0)); camera.updateProjectionMatrix();
    this.lastShot = shot;
    camera.position.copy(pos);
    camera.lookAt(look);
    if (roll) camera.rotateZ(roll);
    // 1인칭: 플레이어 시선을 카메라와 맞춰 둠 (총 흔들림 계산 · 마지막 넘김)
    if (this.fp) { this.e.setFromQuaternion(camera.quaternion, 'YXZ'); g.player.yaw = this.e.y; g.player.pitch = this.e.x; }
    camera.updateMatrixWorld();
    if (t >= INTRO.T) this.finish(false);
    void speed;
  }
}
