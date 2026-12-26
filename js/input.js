// 키보드 · 마우스 · 터치 입력을 하나로 모읍니다.
// 키는 글자가 아니라 물리적인 위치(e.code)로 받으므로 한글 입력 상태에서도 동작합니다.
import { settings } from './settings.js';

const GAME_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyQ', 'KeyR', 'KeyE', 'KeyV',
  'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'KeyX', 'KeyZ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyP', 'Tab', 'AltLeft', 'AltRight', 'KeyT', 'KeyG']);

const RUN_AT = 87 / 49;   // 달리기 원 가운데까지 거리 (조이스틱 반지름 R 의 배수, style.css #joyRun 과 같은 자리)

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();      // 이번 프레임에 새로 눌린 키
    this.pressAt = new Map();      // 키/버튼 → 이번 프레임에 눌린 시각들 (두 번 누르기 판정용, 프레임이 느려도 정확)
    this.lookDX = 0; this.lookDY = 0;
    this.lastManualPitch = -1e9;   // 직접 상하 조작한 마지막 시간
    this.lastMouseLook = -1e9;
    this.usedKeyboard = false; this.usedTouch = false;
    this.mouse = { fire: false, ads: false };
    this.locked = false;
    this.active = false;           // 게임 플레이 중일 때만 입력 처리
    this.touch = { mx: 0, my: 0, fire: false, ads: false, sprint: false };
    this.tap = new Set();          // 터치 버튼 탭: jump, crouch, reload, weapon, interact, nv
    this.held = new Set();         // 누르고 있는 터치 버튼 (급습 작전: 기울이기 · 문 살짝 열기)
    this.grenadeDrag = 0;          // 수류탄 거리 수동 조절 누적값

    // iPad 사파리는 Esc 를 code 없이 key='UIKeyInputEscape' 로 보내는 경우가 있어 맞춰 줌
    const codeOf = e => (e.key === 'Escape' || e.key === 'Esc' || e.key === 'UIKeyInputEscape') ? 'Escape' : e.code;
    // 글자를 치는 칸(로그인 · 방 코드 · 이름)에서 누른 키는 게임 조작이 아님 (화면 키보드는 keyup 을 빼먹어 W·A·S·D 가 눌린 채 게임이 시작되기도 함)
    const inField = e => { const t = e.target; return !!t && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(range|checkbox|radio|button|submit)$/.test(t.type))); };
    addEventListener('keydown', e => {
      const code = codeOf(e);
      if (inField(e) && code !== 'Escape') return;
      if (GAME_CODES.has(code) && this.active) e.preventDefault();
      this.usedKeyboard = true;
      if (e.metaKey && !code.startsWith('Meta')) return;   // ⌘ 조합은 keyup 이 안 와서 키가 눌린 채로 남음 (맥 · 아이패드 키보드)
      if (!e.repeat) { this.pressed.add(code); this.stamp(code, e.timeStamp); }
      this.keys.add(code);
    });
    addEventListener('keyup', e => { const c = codeOf(e); this.keys.delete(c); if (c.startsWith('Meta')) this.keys.clear(); if ((c === 'AltLeft' || c === 'AltRight') && this.active) e.preventDefault(); });   // Alt 를 떼도 브라우저 메뉴로 안 넘어가게
    addEventListener('blur', () => { this.keys.clear(); this.mouse.fire = this.mouse.ads = false; this.releaseTouches(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.keys.clear(); this.mouse.fire = this.mouse.ads = false; this.releaseTouches(); } });

    // 마우스 (포인터 락 상태에서만 시점)
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    addEventListener('mousemove', e => {
      if (!this.locked || !this.active) return;
      const s = 0.0022 * settings.mouseSens;
      this.lookDX += e.movementX * s; this.lookDY += e.movementY * s;
      this.lastMouseLook = this.lastManualPitch = performance.now();
    });
    canvas.addEventListener('mousedown', e => {
      if (!this.locked) return;
      if (e.button === 0) this.mouse.fire = true;
      if (e.button === 2) this.mouse.ads = true;
    });
    addEventListener('mouseup', e => { if (e.button === 0) this.mouse.fire = false; if (e.button === 2) this.mouse.ads = false; });
    addEventListener('contextmenu', e => e.preventDefault());
    // staleXY: 마우스 잠금 중에 댄 손가락 — 이 순간의 좌표는 잠긴 자리에 멈춰 있어 믿을 수 없음 (main.js 가 바로 잠금을 풂)
    addEventListener('pointerdown', e => { this.staleXY = !!document.pointerLockElement; if (e.pointerType === 'touch' || e.pointerType === 'pen') this.usedTouch = true; }, true);
    // iOS 확대 제스처 막기
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('dblclick', e => e.preventDefault());

    this.setupTouch();
  }

  // ───────── 터치 ─────────
  setupTouch() {
    const $ = id => document.getElementById(id);
    this.joyBase = $('joyBase'); this.joyKnob = $('joyKnob');
    const look = new Map(); // pointerId → {x,y}
    let joyId = null, joyCx = 0, joyCy = 0;
    const touchy = e => e.pointerType !== 'mouse';

    const lookMove = e => {
      const p = look.get(e.pointerId); if (!p || document.pointerLockElement) return;
      if (p.x === null) { p.x = e.clientX; p.y = e.clientY; return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      const s = 0.0052 * settings.touchSens;
      this.lookDX += dx * s; this.lookDY += dy * s;
      this.grenadeDrag += dy;
      if (Math.abs(dy) > 0.5) this.lastManualPitch = performance.now();
    };
    const lookEnd = e => look.delete(e.pointerId);
    const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (_) {} };

    const lz = $('lookZone');
    lz.addEventListener('pointerdown', e => {
      if (!touchy(e)) return;
      grab(lz, e);
      look.set(e.pointerId, this.staleXY ? { x: null, y: null } : { x: e.clientX, y: e.clientY });   // 마우스 잠금 중에는 좌표가 멈춰 있어 믿을 수 없음 → 풀린 뒤 첫 움직임부터
    });
    lz.addEventListener('pointermove', lookMove);
    lz.addEventListener('pointerup', lookEnd); lz.addEventListener('pointercancel', lookEnd); lz.addEventListener('lostpointercapture', lookEnd);

    // 조이스틱
    const jz = $('joyZone');
    const R = () => 49 * settings.buttonScale;
    const placeBase = (x, y) => { const z = jz.getBoundingClientRect(); this.joyBase.style.left = x - z.left + 'px'; this.joyBase.style.top = y - z.top + 'px'; };   // 화면 좌표 → 조이스틱 구역 안의 자리 (구역은 화면 아래쪽 62%)
    const joyStart = e => {
      if (settings.joystick === 'floating') { placeBase(e.clientX, e.clientY); joyCx = e.clientX; joyCy = e.clientY; }
      else { const r = this.joyBase.getBoundingClientRect(); joyCx = r.left + r.width / 2; joyCy = r.top + r.height / 2; this.joyDrag(e.clientX - joyCx, e.clientY - joyCy, R()); }
    };
    jz.addEventListener('pointerdown', e => {
      if (!touchy(e)) return;
      if (joyId !== null) this.releaseJoy();   // 앞 손가락의 '손 뗌'을 놓쳤을 수 있으므로 새로 짚은 손가락이 이어받음
      grab(jz, e);
      joyId = e.pointerId;
      joyCx = null; if (!this.staleXY) joyStart(e);
      this.joyBase.classList.add('active');
    });
    jz.addEventListener('pointermove', e => {
      if (e.pointerId !== joyId || document.pointerLockElement) return;
      if (joyCx === null) joyStart(e);
      this.joyDrag(e.clientX - joyCx, e.clientY - joyCy, R());
    });
    const joyEnd = e => {
      if (e.pointerId !== joyId) return;
      joyId = null; this.touch.mx = this.touch.my = 0; this.touch.sprint = false;
      this.joyKnob.style.transform = ''; this.joyBase.classList.remove('active', 'run');
      if (settings.joystick === 'floating') { this.joyBase.style.left = ''; this.joyBase.style.top = ''; }
    };
    jz.addEventListener('pointerup', joyEnd); jz.addEventListener('pointercancel', joyEnd); jz.addEventListener('lostpointercapture', joyEnd);
    this.releaseJoy = () => joyEnd({ pointerId: joyId });

    // 버튼
    for (const btn of document.querySelectorAll('#touch .tb')) {
      const act = btn.dataset.act;
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        grab(btn, e);
        if (act === 'ads') { // 탭할 때마다 정조준 켜기/끄기 (손을 떼도 유지)
          this.touch.ads = !this.touch.ads; btn.classList.toggle('on', this.touch.ads); return;
        }
        btn.classList.add('on'); this.held.add(act);
        if (act === 'fire') { this.touch.fire = true; look.set(e.pointerId, { x: e.clientX, y: e.clientY }); }
        else { this.tap.add(act); this.stamp('tap:' + act, e.timeStamp); }
      });
      btn.addEventListener('pointermove', e => { if (act === 'fire') lookMove(e); });
      const up = e => {
        if (act === 'ads') return;
        btn.classList.remove('on'); this.held.delete(act);
        if (act === 'fire') { this.touch.fire = false; lookEnd(e); }
      };
      btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', up);
    }
    // 안전장치: 아이패드는 시스템 제스처 · 알림 · 화면 전환 때 pointerup/pointercancel 을 빼먹는 일이 있음 → 조이스틱이 마지막 방향에 붙잡힘
    //   터치 이벤트에는 '지금 화면에 닿아 있는 손가락' 목록이 늘 정확히 들어 있으므로, 거기 없는 것은 모두 뗀 것으로 봄
    const btns = [...document.querySelectorAll('#touch .tb')];
    const audit = (e) => {
      const on = [...e.touches].map(t => t.target), has = (el) => on.some(t => el.contains(t));
      if (joyId !== null && !has(jz)) this.releaseJoy();
      for (const b of btns) if (b.dataset.act !== 'ads' && b.classList.contains('on') && !has(b)) { b.classList.remove('on'); this.held.delete(b.dataset.act); if (b.dataset.act === 'fire') this.touch.fire = false; }
      if (!on.length) look.clear();
    };
    for (const ev of ['touchstart', 'touchend', 'touchcancel']) addEventListener(ev, audit, { capture: true, passive: true });
    this.releaseTouches = () => {
      look.clear(); this.touch.fire = this.touch.ads = false; this.held.clear();
      if (joyId !== null) this.releaseJoy();
      document.querySelectorAll('#touch .tb.on').forEach(b => b.classList.remove('on'));
    };
  }

  // 달리기 원 (조이스틱 앞): 손가락을 그 위까지 끌어 올렸을 때만 달림 · 원에서 내려오면 바로 걷기. 원을 조금 지나쳐 올린 것도 '위'로 봄
  joyDrag(dx, dy, r) {
    this.joyUpdate(dx, dy, r);
    const on = this.touch.sprint, w = r * (on ? 0.85 : 0.6), over = Math.max(0, -dy - r * RUN_AT), under = Math.max(0, dy + r * RUN_AT);
    const run = !this.noRun && under <= w && over <= r * 1.5 && Math.hypot(dx, under) <= w;
    if (run) this.joyKnob.style.transform = `translate(0, ${-r * RUN_AT}px)`;
    if (run !== on) { this.touch.sprint = run; this.joyBase.classList.toggle('run', run); }
  }
  joyUpdate(dx, dy, r) {
    const len = Math.hypot(dx, dy), k = len > r ? r / len : 1;
    dx *= k; dy *= k;
    this.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    const dead = 0.12;
    let mx = dx / r, my = -dy / r;
    const m = Math.hypot(mx, my);
    if (m < dead) { mx = my = 0; } else { const s = (m - dead) / (1 - dead) / m; mx *= s; my *= s; }
    this.touch.mx = mx; this.touch.my = my;
  }

  // ───────── 프레임 단위 조회 ─────────
  stamp(k, t) { if (!this.pressAt.has(k)) this.pressAt.set(k, []); this.pressAt.get(k).push(t); }
  // 이번 프레임에 눌린 시각들 (키 code 또는 'tap:버튼')
  presses(...keys) { const out = []; for (const k of keys) for (const t of this.pressAt.get(k) || []) out.push(t); return out.sort((a, b) => a - b); }
  down(code) { return this.keys.has(code); }
  hit(code) { return this.pressed.has(code); }

  move() {
    let x = 0, y = 0;
    if (!this.typing) {   // typing: 스트라타젬 코드 입력 중 → WASD 는 이동 대신 코드
      if (this.down('KeyD')) x += 1;
      if (this.down('KeyA')) x -= 1;
      if (this.down('KeyW')) y += 1;
      if (this.down('KeyS')) y -= 1;
    }
    x += this.touch.mx; y += this.touch.my;
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    return { x, y };
  }
  turnAxis() { // J / ;  (방향키 ← → 도 지원)
    let t = 0;
    if (this.down('KeyJ') || (this.down('ArrowLeft') && !this.typing)) t -= 1;
    if (this.down('Semicolon') || (this.down('ArrowRight') && !this.typing)) t += 1;
    return t;
  }
  fireHeld() { return this.down('KeyK') || this.mouse.fire || this.touch.fire; }
  // 정조준 토글 끄기 (달리기 시작, 무기 교체, 일시정지 등)
  cancelAdsToggle() { if (this.touch.ads) { this.touch.ads = false; document.getElementById('tAds')?.classList.remove('on'); } }
  adsHeld() { return this.down('KeyL') || this.mouse.ads || this.touch.ads; }
  sprintHeld() { return this.down('ShiftLeft') || this.down('ShiftRight') || this.touch.sprint; }

  consumeLook() { const r = { dx: this.lookDX, dy: this.lookDY }; this.lookDX = this.lookDY = 0; return r; }
  mouseAiming() { return this.locked && performance.now() - this.lastMouseLook < 3000; }

  effectiveMode() {
    const m = settings.controlMode;
    if (m !== 'auto') return m;
    if (this.usedTouch && this.usedKeyboard) return 'hybrid';
    if (this.usedTouch) return 'touch';
    return 'keyboard';
  }

  // 게임을 시작하거나 다시 이어갈 때: 메뉴에서 눌린 채 남은 것 모두 비움 (정말 누르고 있는 키는 자동 반복으로 곧 다시 들어옴)
  reset() { this.keys.clear(); this.mouse.fire = this.mouse.ads = false; this.releaseTouches(); this.endFrame(); }

  endFrame() { this.pressed.clear(); this.tap.clear(); this.pressAt.clear(); }
}
