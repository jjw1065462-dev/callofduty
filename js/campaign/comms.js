// 캠페인 연출 UI: 무전(Radio Comms) · 작전 목표 갱신 · 나침반 · 제한 시간 · 막 제목 · 전술 HUD 부팅
//   triggerRadioComms(speaker, text, duration, isHostile) — 무전 창: 콜사인 + 파형 + 타자 효과 자막, 시작 잡음 / 끝 '삐-'
//   updateObjective(newTitle, targetWorldPosition)        — 이전 목표에 취소선 → 사라짐 → 새 목표 타자 입력 + 나침반·마커 좌표 이동
// DOM 은 여기서 만들어 #hud 안에 붙임 (index.html 은 자리만)
const $ = id => document.getElementById(id);
const el = (tag, id, cls, html = '') => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; e.innerHTML = html; return e; };
const HOSTILE = /CHARON|카론|ENEMY|적 /i;

export class Comms {
  constructor(audio) {
    this.audio = audio;
    const hud = $('hud');
    // ── 무전 창 ──
    this.box = el('div', 'comms', '', `<div class="cmHead"><span class="cmWave">${'<i></i>'.repeat(14)}</span><b class="cmWho"></b><span class="cmTag"></span></div><div class="cmText"></div>`);
    hud.append(this.box);
    this.who = this.box.querySelector('.cmWho'); this.tag = this.box.querySelector('.cmTag'); this.txt = this.box.querySelector('.cmText');
    this.bars = [...this.box.querySelectorAll('.cmWave i')];
    // ── 나침반 · 제한 시간 · 막 제목 ──
    this.compass = el('canvas', 'compass'); this.compass.width = 840; this.compass.height = 64; hud.append(this.compass);
    this.cc = this.compass.getContext('2d');
    this.timerEl = el('div', 'mTimer', '', '<small></small><b>02:00</b>'); this.timerEl.hidden = true; hud.append(this.timerEl);
    this.act = el('div', 'actCard', '', '<small></small><b></b><span></span>'); document.body.append(this.act);
    this.alarmEl = el('div', 'alarmTint'); hud.append(this.alarmEl);
    this.q = []; this.cur = null; this.waveT = 0;
    this.timer = null; this.alarm = 0; this.near = null;   // 곁에 있는 사람 이름 (무전이 아니라 그냥 말로 표시)
  }

  // ───── 무전 ─────
  // duration(초): 창이 떠 있는 시간 (없으면 글자 수로). isHostile: 적 무전 감청(붉은 창). 대기열에 쌓여 차례로 나옴
  triggerRadioComms(speaker, text, duration = null, isHostile = null, onShow = null) {   // onShow: 창이 뜨는 순간 (녹음된 목소리를 맞춰 틀 때)
    const hostile = isHostile ?? HOSTILE.test(speaker);
    const typeT = Math.min(2.6, text.length * 0.034);
    this.q.push({ speaker, text, hostile, typeT, dur: Math.max(duration || 0, typeT + Math.max(1.6, text.length * 0.045)), onShow });
  }
  clearRadio() { this.q = []; this.cur = null; this.box.classList.remove('on'); }
  busy() { return !!this.cur || this.q.length > 0; }
  updateRadio(dt) {
    const a = this.audio;
    if (this.cur) {
      const c = this.cur; c.t += dt;
      const n = Math.min(c.text.length, Math.floor(c.t / c.typeT * c.text.length));
      if (n !== c.n) { c.n = n; this.txt.textContent = c.text.slice(0, n); this.txt.classList.toggle('typing', n < c.text.length); }
      // 파형: 말하는 동안 들쭉날쭉, 끝나면 잔잔
      this.waveT -= dt;
      if (this.waveT <= 0) {
        this.waveT = 0.06;
        const talk = c.t < c.typeT + 0.3 ? 1 : 0.15;
        this.bars.forEach((b, i) => { b.style.transform = `scaleY(${(0.12 + talk * Math.random() * (0.6 + 0.4 * Math.sin(c.t * 9 + i))).toFixed(2)})`; });
      }
      if (c.t >= c.dur) { this.box.classList.remove('on'); if (!this.isNear) a.radioEnd?.(); this.cur = null; this.gap = 0.35; }
      return;
    }
    if (this.gap > 0) { this.gap -= dt; return; }
    const r = this.q.shift(); if (!r) return;
    this.cur = { ...r, t: 0, n: -1 };
    this.who.textContent = r.speaker;
    const near = !!this.near?.has(r.speaker); this.box.classList.toggle('near', near); this.tag.textContent = near ? '' : r.hostile ? '적 무전 감청' : '보안 채널'; this.isNear = near;
    this.txt.textContent = '';
    this.box.classList.toggle('hostile', r.hostile);
    this.box.classList.remove('on'); void this.box.offsetWidth; this.box.classList.add('on');
    if (!near) a.squawk ? a.squawk(r.hostile) : a.radio?.(); r.onShow?.();
  }

  // ───── 제한 시간 (미사일 발사 · 해상 폭격) ─────
  startTimer(label, sec, onEnd) { this.timer = { label, left: sec, onEnd, beep: Math.ceil(sec) }; this.timerEl.hidden = false; this.timerEl.querySelector('small').textContent = label; this.drawTimer(); }
  stopTimer() { this.timer = null; this.timerEl.hidden = true; }
  drawTimer() {
    const t = this.timer, s = Math.max(0, Math.ceil(t.left));
    this.timerEl.querySelector('b').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    this.timerEl.classList.toggle('urgent', t.left < 30);
  }
  updateTimer(dt) {
    const t = this.timer; if (!t) return;
    t.left -= dt;
    const s = Math.ceil(t.left);
    if (s !== t.beep) { t.beep = s; if (s <= 10 && s >= 0) this.audio.timerBeep?.(s <= 3); }
    this.drawTimer();
    if (t.left <= 0) { const f = t.onEnd; this.stopTimer(); f?.(); }
  }

  // ───── 막 제목 카드 ─────
  showAct(no, title, en) {
    const a = this.act;
    a.querySelector('small').textContent = `ACT ${String(no).padStart(2, '0')}`;
    a.querySelector('b').textContent = title; a.querySelector('span').textContent = en || '';
    a.classList.remove('on'); void a.offsetWidth; a.classList.add('on');
    clearTimeout(this.actT); this.actT = setTimeout(() => a.classList.remove('on'), 4200);
    this.audio.actHit?.();
  }

  // ───── 경보: 화면 가장자리 붉은 맥동 ─────
  setAlarm(on) { this.alarm = on ? 1 : 0; this.alarmEl.classList.toggle('on', !!on); }

  // ───── 나침반: 시선 방향 눈금 + 목표 방향 (마름모 + 거리) ─────
  //   눈금 · 글자는 한 바퀴 띠로 한 번만 그려 두고 보이는 만큼 옮겨 찍음 (매 프레임 글자를 새로 그리던 것). 바뀐 게 없으면 그대로 둠
  strip() {
    if (this.stripC) return this.stripC;
    const W = 840, H = 64, k = W / (Math.PI * 0.75), full = Math.round(Math.PI * 2 * k), c = document.createElement('canvas'); c.width = full + W; c.height = H; const x = c.getContext('2d'); x.textAlign = 'center';
    for (let n = -5; n <= 28; n++) {   // 앞뒤로 겹쳐 그려 어디서 잘라도 이어짐
      const d = ((n * 15) % 360 + 360) % 360, px = W / 2 + n * 15 * Math.PI / 180 * k, big = d % 45 === 0; if (px < -30 || px > c.width + 30) continue;
      x.fillStyle = '#e8ecef'; x.fillRect(px - 1, big ? 30 : 34, 2, big ? 12 : 8);
      if (big) { x.font = `${d % 90 ? 600 : 800} ${d % 90 ? 15 : 18}px system-ui, sans-serif`; x.fillStyle = d === 0 ? '#f0b429' : '#e8ecef'; x.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][d / 45], px, 27); }
      else { x.font = '500 11px system-ui, sans-serif'; x.fillText(String(d), px, 26); }
    }
    const fade = this.cc.createLinearGradient(0, 0, W, 0), back = this.cc.createLinearGradient(0, 0, W, 0);
    fade.addColorStop(0, 'rgba(0,0,0,.25)'); fade.addColorStop(0.5, '#000'); fade.addColorStop(1, 'rgba(0,0,0,.25)');
    back.addColorStop(0, 'rgba(0,0,0,0)'); back.addColorStop(0.15, 'rgba(0,0,0,.32)'); back.addColorStop(0.85, 'rgba(0,0,0,.32)'); back.addColorStop(1, 'rgba(0,0,0,0)');
    return this.stripC = { c, k, full, fade, back };
  }
  drawCompass(yaw, eye, target) {
    const c = this.cc, W = 840, H = 64, mid = W / 2, span = Math.PI * 0.75;   // 화면 폭 = 135°
    // 바라보는 방위 (북 = -z 기준 시계 방향, 동 = +x: 큰 지도와 같음). 시점 yaw 0 은 북쪽을 봄
    const head = Math.atan2(-Math.sin(yaw), Math.cos(yaw)), key = Math.round(head * 700) + (target ? '|' + Math.round(Math.atan2(target[0] - eye.x, eye.z - target[2]) * 350) + '|' + Math.round(Math.hypot(target[0] - eye.x, target[2] - eye.z)) : '');
    if (key === this.cKey) return; this.cKey = key;
    const X = (ang) => { let d = ang - head; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) > span / 2 ? null : mid + d / (span / 2) * mid; };
    const S = this.strip(), sx = ((head < 0 ? head + Math.PI * 2 : head) * S.k) % S.full;
    c.globalCompositeOperation = 'copy'; c.drawImage(S.c, sx, 0, W, H, 0, 0, W, H);
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = S.fade; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'destination-over'; c.fillStyle = S.back; c.fillRect(0, 14, W, 30);
    c.globalCompositeOperation = 'source-over'; c.textAlign = 'center';
    c.fillStyle = '#f0b429'; c.beginPath(); c.moveTo(mid - 6, 48); c.lineTo(mid + 6, 48); c.lineTo(mid, 42); c.fill();   // 가운데 표시
    if (target) {
      const dx = target[0] - eye.x, dz = target[2] - eye.z, dist = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, -dz);
      let x = X(ang), edge = false;
      if (x == null) { let d = ang - head; d = Math.atan2(Math.sin(d), Math.cos(d)); x = d > 0 ? W - 22 : 22; edge = true; }
      c.save(); c.translate(x, 22); c.rotate(Math.PI / 4);
      c.fillStyle = edge ? 'rgba(240,180,41,.55)' : 'rgba(240,180,41,.95)'; c.strokeStyle = '#111'; c.lineWidth = 2;
      c.fillRect(-7, -7, 14, 14); c.strokeRect(-7, -7, 14, 14); c.restore();
      c.font = '800 14px system-ui, sans-serif'; c.fillStyle = '#f0b429'; c.fillText(Math.round(dist) + 'm', x, 60);
    }
  }

  update(dt, { yaw, eye, target }) {
    this.updateRadio(dt);
    this.updateTimer(dt);
    if (!this.compass.hidden) this.drawCompass(yaw, eye, target);
  }
}

// ───── 작전 목표: 취소선 → 페이드 → 새 목표 타자 입력 ─────
export class ObjectiveHud {
  constructor(audio) {
    this.audio = audio;
    const o = $('objective');
    o.innerHTML = '<span class="lbl">작전 목표</span><div class="objLine"><span id="objText"></span><span id="objDist"></span></div><div class="objOld"></div>';
    this.box = o; this.text = $('objText'); this.dist = $('objDist'); this.old = o.querySelector('.objOld');
    this.title = ''; this.pos = null; this.typing = null; this.suffix = '';
  }
  // newTitle: 새 목표 글, targetWorldPosition: [x, y, z] (없으면 마커 없음)
  updateObjective(newTitle, targetWorldPosition = null) {
    const prev = this.title;
    this.pos = targetWorldPosition ? [...targetWorldPosition] : null;
    if (newTitle === prev) return;
    this.title = newTitle || ''; this.suffix = '';
    this.box.hidden = !this.title && !prev;
    if (prev) {   // 이전 목표: 줄이 그어지고 사라짐
      const s = document.createElement('div'); s.className = 'objStrike'; s.textContent = prev;
      this.old.replaceChildren(s);
      requestAnimationFrame(() => s.classList.add('go'));
      setTimeout(() => s.remove(), 1500);
      this.audio.objDone?.();
    }
    this.text.textContent = '';
    this.typing = { t: prev ? -0.75 : 0, n: 0 };
    if (!this.title) { this.typing = null; setTimeout(() => { if (!this.title) this.box.hidden = true; }, 1500); }
    this.box.classList.remove('new'); void this.box.offsetWidth; this.box.classList.add('new');
  }
  setSuffix(s) { this.suffix = s ? ' ' + s : ''; if (!this.typing) this.text.textContent = this.title + this.suffix; }
  update(dt, eye) {
    const ty = this.typing;
    if (ty) {
      ty.t += dt;
      if (ty.t >= 0) {
        if (ty.n === 0 && ty.t < dt * 2) this.audio.objNew?.();
        const n = Math.min(this.title.length, Math.floor(ty.t * 34));
        if (n !== ty.n) { ty.n = n; this.text.textContent = this.title.slice(0, n) + (n < this.title.length ? '▌' : ''); }
        if (n >= this.title.length) { this.typing = null; this.text.textContent = this.title + this.suffix; }
      }
    }
    const d = this.pos ? Math.round(Math.hypot(this.pos[0] - eye.x, this.pos[2] - eye.z)) : null;
    const s = d == null ? '' : d + 'm';
    if (this.dist.textContent !== s) this.dist.textContent = s;
  }
  reset() { this.title = ''; this.pos = null; this.typing = null; this.text.textContent = ''; this.old.replaceChildren(); this.box.hidden = true; }
}

// ───── 전술 HUD 부팅: 화면 가장자리부터 차례로 스캔되듯 나타남 ─────
//   order: [요소 id, 시작 시각(초)] — t 를 계속 넘겨 주면 그 시각이 지난 요소부터 켜짐
export const BOOT_ORDER = [['minimapWrap', 0], ['compass', 0.45], ['vitals', 0.9], ['weaponBox', 1.25], ['slots', 1.5], ['objective', 2.0], ['waypoint', 2.6], ['crosshair', 3.0]];
export function hudBoot(t, audio, state) {
  const hud = $('hud');
  if (t < 0) { hud.classList.add('boot'); for (const [id] of BOOT_ORDER) $(id)?.classList.remove('scan'); state.n = 0; return; }
  while (state.n < BOOT_ORDER.length && t >= BOOT_ORDER[state.n][1]) {
    $(BOOT_ORDER[state.n][0])?.classList.add('scan');
    audio?.hudBlip?.(state.n);
    state.n++;
  }
}
export function hudBootEnd() { const hud = $('hud'); hud.classList.remove('boot'); for (const [id] of BOOT_ORDER) $(id)?.classList.remove('scan'); }
