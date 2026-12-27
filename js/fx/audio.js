// 효과음 (WebAudio). 거의 모두 녹음 파일(assets/sfx, 목록은 soundbank.js) — 아직 못 받았거나 녹음이 없는 소리만 코드로 합성. 첫 터치/클릭 이후에만 재생 가능
import { settings, onSettings } from '../settings.js';
import { FIRST, LATER, LOOP, GUN, RELOADS } from './soundbank.js';

const SFX = new URL('../../assets/sfx/', import.meta.url).href;
const FILES = { stepWalk: 'step_walk', stepRun: 'step_run' };
// 발소리 녹음에서 걸음 하나씩 잘라 쓸 시작 시각(초) — 매 걸음 무작위로 골라 반복감이 없게
const STEPS = {
  walk: { buf: 'stepWalk', len: 0.42, vol: 3.2, at: [0.37, 1.08, 1.78, 2.45, 3.13, 3.78, 4.48, 5.13, 5.83, 6.51] },
  run: { buf: 'stepRun', len: 0.26, vol: 0.55, at: [0.1, 0.4, 0.66, 0.95, 1.2, 1.51, 1.81, 2.1, 2.41, 2.73, 3.04, 3.36, 3.68, 3.99, 4.28, 4.57] },
};

// 문 녹음 (assets/sfx/door/*.mp3): 재질 · 종류마다 후보 여러 개
const DOOR = {
  wood: { open: ['openW1', 'openW2'], close: [], latch: ['closeW1', 'closeW2'], locked: ['lockW'], creak: ['creakW1', 'creakW2'], kick: ['kickW1', 'kickW2', 'kickW3'], break: ['breakW1', 'breakW2', 'breakW3'], kickFail: ['holdW1', 'holdW2'], bump: ['holdW2'] },
  metal: { open: ['openM'], close: [], latch: ['closeM'], locked: ['lockM'], creak: ['creakM'], kick: ['kickM1', 'kickM2'], break: ['breakM', 'kickM1'], kickFail: ['holdM'], bump: ['holdM'] },
  glass: { open: ['openG'], close: [], latch: ['closeG'], locked: ['lockM'], creak: ['openG'], kick: ['kickM2'], break: ['breakM'], kickFail: ['holdM'], bump: ['holdM'] },
};
const DOOR_VOL = { open: 0.6, latch: 0.65, locked: 0.75, creak: 0.5, kick: 1.05, break: 1.3, kickFail: 0.8, bump: 0.35 };

export class Audio {
  constructor() {
    this.ctx = null; this.buf = {}; this.voices = [];
    // 아이패드: 무음 모드여도 게임 소리가 나게 (지원하는 사파리만)
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    // 소리 장치는 로딩 때 바로 만들고(처음엔 '일시정지' 상태) 파일도 다 받아 해독해 둠 → ready
    //   예전엔 첫 탭 뒤에야 해독을 시작해서, 처음 접속(캐시 없음)엔 한동안 총소리가 안 났음
    this.setup();
    const get = (k, f) => this.fetchBuf(f + '.mp3').then(b => { if (b) this.buf[k] = b; });
    this.ready = Promise.all([...Object.entries(FILES).map(([k, f]) => get(k, f)), ...FIRST.map(k => get(k, k))]);
    this.later = this.ready.then(() => Promise.all(LATER.map(k => get(k, k)))).then(() => this.realRain());
  }
  // 파일 받기 + 해독. b.on = 실제 소리가 시작되는 시각 (mp3 앞의 짧은 무음은 건너뜀 → 총소리가 늦지 않게)
  fetchBuf(f) {
    return fetch(SFX + f).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)
      .then(ab => ab && this.ctx && new Promise((res, rej) => { const p = this.ctx.decodeAudioData(ab, res, rej); p?.catch?.(rej); }))
      .then(b => {
        if (!b) return null;
        const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * 0.12); let i = 0;
        while (i < n && Math.abs(d[i]) < 0.02) i++;
        b.on = i < n ? Math.max(0, i / b.sampleRate - 0.002) : 0; return b;
      }).catch(() => null);
  }
  // 한 이야기에만 쓰는 소리 묶음: loadSet('echo', ['w_cover', …]) → play('echo/w_cover')
  loadSet(dir, keys) { return Promise.all(keys.map(k => { const n = `${dir}/${k}`; return this.buf[n] ? null : this.fetchBuf(n + '.mp3').then(b => { if (b) this.buf[n] = b; }); })); }
  setup() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = settings.volume;
      const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6;
      this.ear = this.ctx.createBiquadFilter(); this.ear.type = 'lowpass'; this.ear.frequency.value = 20000;   // 귀 먹먹함 (가까운 폭발 · 섬광탄)
      this.master.connect(this.ear); this.ear.connect(comp); comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      onSettings((k) => { if ((k === 'volume' || k === '*') && this.master) this.master.gain.value = settings.volume; });
      this.rainLoop();
    } catch (e) { this.ctx = null; }
  }
  // 녹음 파일 재생. 끝에 짧게 줄여서 뚝 끊기는 소리 방지
  play(name, { vol = 1, rate = 1, delay = 0, off = 0, len = null, hp = 0, lp = 0, pan = 0, wet = 0, rel = 0.03 } = {}) {
    const b = this.buf[name]; if (!b || !this.ok) return null;
    if (!off) off = b.on || 0;
    const c = this.ctx, t = c.currentTime + Math.max(0, delay);
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
    const g = c.createGain(); const dur = (len ?? (b.duration - off)) / rate;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.002);
    g.gain.setValueAtTime(vol, t + Math.max(0.003, dur - rel)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; out.connect(f); out = f; }
    if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; out.connect(f); out = f; }
    if (pan && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = pan; out.connect(pn); out = pn; }
    s.connect(g); out.connect(this.master);
    if (wet && this.roomIn) { const w = c.createGain(); w.gain.value = wet; out.connect(w); w.connect(this.roomIn); }
    s.start(t, off, len ?? undefined);
    return { s, g, t };
  }
  // 후보 여러 개 중 하나 (같은 것이 연달아 나오지 않게) · 음높이를 조금씩 다르게(j)
  pick(list) {
    if (typeof list === 'string') return this.buf[list] ? list : null;
    const L = list.filter(k => this.buf[k]); if (!L.length) return null;
    this.lastPick ??= {}; const id = list[0]; let i = (Math.random() * L.length) | 0; if (L.length > 1 && L[i] === this.lastPick[id]) i = (i + 1) % L.length;
    return this.lastPick[id] = L[i];
  }
  one(list, vol = 1, o = {}) { const k = this.pick(list); if (!k) return null; const j = o.j ?? 0.05; return this.play(k, { vol, wet: this.roomK || 0, ...o, rate: (o.rate || 1) * (1 - j / 2 + Math.random() * j) }); }
  // 실내 울림 (급습 맵): 짧은 잔향을 한 번 만들어 두고 총소리 · 타격음을 조금씩 보냄
  room(k = 0.35, rt = 0.55) {
    if (!this.ctx) return; const c = this.ctx; this.roomK = k; if (!k || this.roomIn) return;
    const n = Math.floor(c.sampleRate * rt), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * 0.45; d[i] = i < c.sampleRate * 0.006 ? 0 : l * Math.exp(-i / n * 5.5); } }
    this.roomIn = c.createConvolver(); this.roomIn.buffer = b; this.roomIn.connect(this.master);
  }
  // 이어지는 소리: 부를 때마다 살아 있고, hold 초 동안 안 부르면 저절로 줄어듦 (미니건 · 헬기 · 궤도 …)
  keep(id, name, vol, { hold = 0.3, rate = 1, att = 0.04, rel = 0.12, lp = 0, onEnd = null } = {}) {
    if (!this.ok || !this.buf[name]) return false;
    const c = this.ctx, t = c.currentTime; this.kept ??= {}; let K = this.kept[id];
    if (!K) {
      const s = c.createBufferSource(), g = c.createGain(), L = LOOP[name] || this.buf[name].duration; s.buffer = this.buf[name]; s.loop = true;
      s.loopStart = 0.1; s.loopEnd = Math.min(0.1 + L, this.buf[name].duration); g.gain.value = 0.0001;
      let o = g; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; g.connect(f); o = f; }
      s.connect(g); o.connect(this.master); s.playbackRate.value = rate; s.start(t, 0.1 + Math.random() * L * 0.5); K = this.kept[id] = { s, g, vol: 0 };
    }
    if (Math.abs(K.vol - vol) > 0.01) { K.vol = vol; K.g.gain.setTargetAtTime(vol, t, att); }
    if (K.rate !== rate) { K.rate = rate; K.s.playbackRate.setTargetAtTime(rate, t, 0.05); }
    clearTimeout(K.off); if (hold < 1e3) K.off = setTimeout(() => { this.drop(id, rel); onEnd?.(); }, hold * 1000);
    return true;
  }
  drop(id, rel = 0.12) { const K = this.kept?.[id]; if (!K) return; delete this.kept[id]; clearTimeout(K.off); const t = this.ctx.currentTime; K.g.gain.cancelScheduledValues(t); K.g.gain.setTargetAtTime(0.0001, t, rel); try { K.s.stop(t + rel * 6); } catch (e) {} }
  // 소리 난 곳 → 카메라 기준 거리 · 좌우 (listen(camera) 뒤에 사용)
  listen(camera) { this.cam = camera; }
  at(p) {
    if (!this.cam || !p) return { dist: 6, pan: 0 };
    const c = this.cam.position, e = this.cam.matrixWorld.elements, x = p.x - c.x, y = p.y - c.y, z = p.z - c.z, d = Math.hypot(x, y, z);
    return { dist: d, pan: d < 0.6 ? 0 : Math.max(-0.8, Math.min(0.8, (x * e[0] + z * e[2]) / d * 0.85)) };
  }
  // 귀 먹먹함 + 이명: 가까운 폭발 · 섬광탄
  muffle(sec = 2, ring = 0.25) {
    if (!this.ok) return; const f = this.ear.frequency, t = this.ctx.currentTime;
    f.cancelScheduledValues(t); f.setValueAtTime(700, t); f.setValueAtTime(700, t + sec * 0.3); f.exponentialRampToValueAtTime(20000, t + sec);
    if (ring) this.play('fx/ring', { vol: ring, len: Math.min(7, sec * 2), rel: sec });
  }
  // 대원 목소리 (assets/sfx/voice/<대원>/<대사>.mp3 — 공개 음성 모델로 만든 외침 · 대원마다 한 목소리)
  //   급습에서만 쓰므로 필요할 때 받아 둠. 대사: y1 y4 y5 y6 외침 · c2 수갑 · w1 무기 회수 · rs rc rh rd rx 보고 · ok 확보
  loadVoice(op) {
    this.vbuf ??= {};
    if (this.vbuf[op]) return this.vbuf[op].ready;
    const V = this.vbuf[op] = { b: {} }, keys = ['y1', 'y4', 'y5', 'y6', 'c2', 'w1', 'rs', 'rc', 'rh', 'rd', 'rx', 'ok'];
    V.ready = Promise.all(keys.map(k => fetch(`${SFX}voice/${op}/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)
      .then(ab => ab && this.ctx && new Promise((res, rej) => { const p = this.ctx.decodeAudioData(ab, res, rej); p?.catch?.(rej); }))
      .then(b => { if (b) V.b[k] = b; }).catch(() => {})));
    return V.ready;
  }
  // 말하기: 하던 말은 끊고 새 말 (겹치면 웅얼거림). 없으면 false (불러오는 중). ch: 말하는 사람 (멀티 동료는 자리 번호) · pan: 좌우
  voice(op, key, { vol = 0.85, delay = 0, pan = 0, ch = 'me' } = {}) {
    const b = this.vbuf?.[op]?.b[key]; if (!b || !this.ok) return false;
    const T = this.talk ??= {}; try { T[ch]?.stop(); } catch (e) {}
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; g.gain.value = vol; s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.master); } else g.connect(this.master);
    s.start(t); T[ch] = s; s.onended = () => { if (T[ch] === s) T[ch] = null; };
    return true;
  }
  // 소리 켜기: 브라우저는 사용자의 탭·클릭·키 입력 안에서만 소리를 허용 → 입력마다 불러도 됨 (이미 켜져 있으면 바로 끝)
  init() {
    if (!this.ctx) { this.setup(); if (!this.ctx) return; }
    const c = this.ctx;
    if (c.state === 'running') return;
    try { c.resume()?.catch?.(() => {}); } catch (e) {}
    // iOS: 입력 안에서 아주 짧은 무음을 한 번 재생해야 확실히 풀림
    try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {}
  }
  get ok() { return this.ctx && this.ctx.state === 'running'; }

  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak || 0), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  noiseHit({ f0 = 3000, f1 = 300, q = 0.7, type = 'lowpass', peak = 0.8, dec = 0.18, vol = 1, delay = 0 }) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4; if (dec > 1.3) s.loop = true;   // 잡음 버퍼(2초)보다 긴 소리는 반복
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dec);
    const g = c.createGain(); this.env(g, t, 0.002, peak * vol, dec);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t, Math.random() * 1.5, dec + 0.05);
  }
  tone({ f0 = 120, f1 = 40, dec = 0.15, peak = 0.6, type = 'sine', vol = 1, delay = 0 }) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dec);
    const g = c.createGain(); this.env(g, t, 0.003, peak * vol, dec);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dec + 0.05);
  }

  // 앞 발의 긴 울림을 줄임 (연사할 때 뭉개지지 않게)
  duck(sec) { const now = this.ctx.currentTime; for (const o of this.voices) { o.g.gain.cancelScheduledValues(now); o.g.gain.setValueAtTime(o.g.gain.value, now); o.g.gain.linearRampToValueAtTime(0.0001, now + sec); try { o.s.stop(now + sec + 0.01); } catch (e) {} } this.voices = []; }
  // kind: 소리 종류(config.sound) · key: 무기 (같은 종류라도 무기마다 다른 소리를 쓸 때)
  shot(kind, key) {
    if (!this.ok || kind === 'flamer') return;   // 화염방사기: 따로 이어지는 소리 (flame)
    if (kind === 'minigun' && this.keep('mini', 'gun/miniL', key === 'maxigun' ? 1.2 : 1, { rate: key === 'maxigun' ? 1.12 : 1, hold: 0.13, att: 0.012, rel: 0.03, onEnd: () => this.play('gun/miniE', { vol: 0.8 }) })) return;
    const G = GUN[key] || GUN[kind];
    if (G) {
      const inside = this.roomK && !G.quiet, v = this.one(G.b, G.v, { rate: G.r || 1, j: 0.045, ...(inside ? { len: 0.75, rel: 0.5, wet: this.roomK * 1.3 } : null) });
      if (v) { this.duck(G.cut); this.voices = [v]; if (G.sub) this.one(G.sub[0], G.sub[1], { rate: G.sub[2], len: 0.32, rel: 0.2 }); return; }
    }
    this.synthShot(kind);
  }
  synthShot(kind) {   // 녹음을 못 받았을 때만
    if (kind === 'pistolSup') {
      // 소음기: 낮고 짧은 '퍽' + 슬라이드 철컥 (멀리 안 퍼짐)
      this.noiseHit({ f0: 1700, f1: 260, peak: 0.55, dec: 0.07, q: 0.8 });
      this.noiseHit({ f0: 420, f1: 90, peak: 0.4, dec: 0.12, q: 0.6 });
      this.tone({ f0: 150, f1: 60, dec: 0.06, peak: 0.25 });
      this.noiseHit({ f0: 3600, f1: 2400, type: 'bandpass', q: 3, peak: 0.32, dec: 0.035, delay: 0.035 });
      this.noiseHit({ f0: 2600, f1: 1900, type: 'bandpass', q: 4, peak: 0.22, dec: 0.03, delay: 0.075 });
      return;
    }
    if (kind === 'rocket') {          // 로켓: 짧은 '펑' + 쉭 하고 날아가는 소리
      this.tone({ f0: 120, f1: 36, dec: 0.35, peak: 0.9 });
      this.noiseHit({ f0: 1400, f1: 120, peak: 0.9, dec: 0.5, q: 0.4 });
      this.noiseHit({ f0: 2400, f1: 3800, type: 'bandpass', q: 1.2, peak: 0.25, dec: 0.9, delay: 0.05 });
      return;
    }
    if (kind === 'launcher') { this.tone({ f0: 150, f1: 48, dec: 0.22, peak: 0.85 }); this.noiseHit({ f0: 700, f1: 110, peak: 0.6, dec: 0.22, q: 0.6 }); return; }
    if (kind === 'minigun') { this.noiseHit({ f0: 4200, f1: 500, peak: 0.6, dec: 0.06 }); return; }
    if (!/^pistol/.test(kind)) {
      this.noiseHit({ f0: 5200, f1: 500, peak: 0.9, dec: 0.16 });
      this.noiseHit({ f0: 900, f1: 120, peak: 0.6, dec: 0.38, q: 0.5 });
      this.tone({ f0: 140, f1: 45, dec: 0.14, peak: 0.9 });
    } else {
      this.noiseHit({ f0: 6500, f1: 900, peak: 0.85, dec: 0.12 });
      this.noiseHit({ f0: 1300, f1: 200, peak: 0.35, dec: 0.25 });
      this.tone({ f0: 190, f1: 70, dec: 0.1, peak: 0.6 });
    }
  }
  // 미니건 총열 도는 소리: v(0~1)에 따라 '위이잉' 음높이·크기가 올라감. 0이면 꺼짐
  spin(v) {
    if (!this.ok) return;
    if (this.buf['amb/motor']) { if (v > 0.01) this.keep('spin', 'amb/motor', 0.1 + v * 0.3, { hold: 1e4, rate: 0.6 + v * 1.9 }); else this.drop('spin', 0.08); return; }
    const c = this.ctx, t = c.currentTime;
    if (v > 0.01 && !this.spinVc) {
      const o = c.createOscillator(); o.type = 'sawtooth';
      const o2 = c.createOscillator(); o2.type = 'square';
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
      const g = c.createGain(); g.gain.value = 0.0001;
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.master); o.start(t); o2.start(t);
      this.spinVc = { o, o2, lp, g, v: 0 };
    }
    const S = this.spinVc; if (!S) return;
    if (v <= 0.01) {
      S.g.gain.cancelScheduledValues(t); S.g.gain.setValueAtTime(S.g.gain.value, t); S.g.gain.linearRampToValueAtTime(0.0001, t + 0.1);
      try { S.o.stop(t + 0.12); S.o2.stop(t + 0.12); } catch (e) {}
      this.spinVc = null; return;
    }
    if (Math.abs(S.v - v) < 0.02) return; S.v = v;
    const f = 55 + v * 230;
    S.o.frequency.setTargetAtTime(f, t, 0.03); S.o2.frequency.setTargetAtTime(f * 2.01, t, 0.03);
    S.lp.frequency.setTargetAtTime(400 + v * 2600, t, 0.03);
    S.g.gain.setTargetAtTime(0.05 + v * 0.11, t, 0.04);
  }
  // 화염방사기: 누르는 동안 '화르르' (낮은 잡음 + 떨림), 떼면 '쉭' 하고 꺼짐
  // heavy: 크리메이터 — 같은 불소리를 낮고 크게 + 낮게 우르릉거리는 소리를 겹침 · 점화도 묵직하게
  flame(on, heavy = false) {
    if (!this.ok) return;
    if (this.buf['amb/flame'] && !this.flameV) { if (on && heavy) {
      this.one('fx/flameOn', 0.95, { rate: 0.66 }); this.one('fx/flameOn', 0.5, { rate: 1.25, delay: 0.05 });
      this.keep('flame', 'amb/flame', 1.3, { hold: 1e4, att: 0.05, rate: 0.74 }); this.keep('flame2', 'amb/flame', 0.5, { hold: 1e4, att: 0.12, rate: 1.22 }); this.keep('flameLow', 'amb/plane', 0.75, { hold: 1e4, att: 0.16, rate: 0.5, lp: 260 });
    } else if (!on) { this.drop('flame', 0.12); this.drop('flame2', 0.08); this.drop('flameLow', 0.25); } else if (on) { this.one('fx/flameOn', 0.55); this.keep('flame', 'amb/flame', 0.95, { hold: 1e4, att: 0.05 }); } else this.drop('flame', 0.1); return; }
    const c = this.ctx, t = c.currentTime;
    if (on && !this.flameV) {
      const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.7;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.8;
      const g = c.createGain(), g2 = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.08);
      g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.08, t + 0.05);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 13; lg.gain.value = 0.15; lfo.connect(lg); lg.connect(g.gain);
      s.connect(lp); lp.connect(g); g.connect(this.master); s.connect(bp); bp.connect(g2); g2.connect(this.master);
      s.start(t, Math.random()); lfo.start(t);
      this.noiseHit({ f0: 3000, f1: 600, peak: 0.25, dec: 0.15 });   // 점화 '훅'
      this.flameV = { s, g, g2, lfo };
    } else if (!on && this.flameV) {
      const V = this.flameV; this.flameV = null;
      for (const g of [V.g, V.g2]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); }
      try { V.s.stop(t + 0.3); V.lfo.stop(t + 0.3); } catch (e) {}
      this.noiseHit({ f0: 5000, f1: 2000, type: 'bandpass', q: 1, peak: 0.08, dec: 0.2 });
    }
  }
  // 연료 호스를 끼움: 마개를 돌려 잠그는 소리 + 쉭
  hose(belt = false) { if (belt) { if (this.ok) { this.one?.('act/beltI', 0.9, { delay: 0.12 }); this.one?.('act/boltR', 0.7, { delay: 0.55, rate: 0.85 }); } return; } if (this.ok && !this.one('act/tube', 0.8)) this.click(0, 1400); this.one?.('act/magInR', 0.7, { delay: 0.45, rate: 0.8 }); }
  // 펌프(뒤로 철컥 → 앞으로 철컥) / 노리쇠(들어 올림 · 당김 · 밂 · 잠금). 시각은 1인칭 동작과 맞춤
  cycle(kind, gun) {
    if (!this.ok) return;
    if (kind === 'pump') {
      const D = gun === 'launcher' || gun === 'stickygl' ? 0.75 : 0.55, lo = D > 0.6 ? 0.8 : 1;
      if (this.one(['act/pumpB', 'act/pumpB2'], 0.95, { rate: lo, delay: D * 0.24 })) { this.one(['act/pumpF', 'act/pumpF2'], 1, { rate: lo, delay: D * 0.51 }); return; }
      this.noiseHit({ f0: 1500 * lo, f1: 700, type: 'bandpass', q: 2.2, peak: 0.42, dec: 0.07, delay: D * 0.26 });
      this.click(D * 0.29, 2300 * lo);
      this.noiseHit({ f0: 1900 * lo, f1: 900, type: 'bandpass', q: 2.4, peak: 0.5, dec: 0.06, delay: D * 0.53 });
      this.click(D * 0.56, 3000 * lo);
      this.ping(1400 * lo, { dec: 0.07, peak: 0.05, delay: D * 0.56, partials: [1, 2.4] });
    } else if (kind === 'bolt') this.bolt(0);
  }
  bolt(d = 0) {
    if (!this.ok) return;
    if (this.one('act/boltU', 0.7, { delay: d + 0.25 })) { this.one('act/boltB', 0.9, { delay: d + 0.33 }); this.one('act/boltF', 0.95, { delay: d + 0.51 }); this.one('act/boltD', 0.8, { delay: d + 0.7 }); return; }
    this.click(d + 0.27, 2100);                                                                       // 들어 올림
    this.noiseHit({ f0: 2400, f1: 1300, type: 'bandpass', q: 1.8, peak: 0.3, dec: 0.12, delay: d + 0.3 });   // 당김
    this.click(d + 0.44, 3300);
    this.noiseHit({ f0: 2000, f1: 1500, type: 'bandpass', q: 1.8, peak: 0.28, dec: 0.1, delay: d + 0.52 });   // 밂
    this.click(d + 0.62, 2700); this.click(d + 0.72, 1900);                                            // 닫힘 · 잠금
  }
  // 산탄·유탄 한 발 장전: 탄이 관 탄창에 미끄러져 들어가는 소리 + 딸깍
  shellIn(big = false) {
    if (!this.ok) return;
    if (this.one(big ? ['act/gren'] : ['act/shell1', 'act/shell2', 'act/shell3'], big ? 0.9 : 0.8)) return;
    this.noiseHit({ f0: big ? 1100 : 1700, f1: big ? 600 : 900, type: 'bandpass', q: 1.6, peak: 0.25, dec: 0.08 });
    this.click(0.05, big ? 1800 : 2600);
  }
  empty() { if (this.ok && !this.one(['act/dry1', 'act/dry2'], 0.7)) this.noiseHit({ f0: 3500, f1: 2500, type: 'bandpass', q: 4, peak: 0.5, dec: 0.04 }); }
  click(delay = 0, hi = 2400) { if (this.ok) this.noiseHit({ f0: hi, f1: hi * 0.7, type: 'bandpass', q: 5, peak: 0.6, dec: 0.05, delay }); }
  // 재장전: 무기 동작과 같은 시각에 탄창 빼기 · 끼우기 · 노리쇠 소리 (soundbank.js RELOADS)
  reload(dur, kind = 'rifle', key = kind, empty = false) {
    if (!this.ok) return;
    this.stopReload();
    const L = RELOADS[key] || RELOADS[kind];
    this.reloadVoices = L.map(([k, at, v]) => this.one(k, v, { delay: Math.max(0, at(dur, empty)), j: 0.03 }));
    if (!this.reloadVoices.some(Boolean)) { this.click(0.15, 1600); this.click(dur * 0.45, 2000); this.click(dur * 0.8, 2800); this.click(dur * 0.88, 3300); }
  }
  // 야간 투시경: 켤 때 딸깍 + 고음 충전음(위잉), 끌 때 딸깍 + 내려가는 소리
  nv(on) {
    if (!this.ok) return;
    this.click(0, on ? 2600 : 2000);
    if (on) { this.tone({ f0: 2200, f1: 7800, dec: 0.55, peak: 0.035, delay: 0.03 }); this.tone({ f0: 1100, f1: 3900, dec: 0.5, peak: 0.02, type: 'triangle', delay: 0.03 }); }
    else this.tone({ f0: 5200, f1: 900, dec: 0.25, peak: 0.025, delay: 0.02 });
  }
  // 재장전 도중 무기를 바꾸면 소리도 멈춤
  stopReload() {
    if (!this.reloadVoices || !this.ok) return;
    const now = this.ctx.currentTime;
    for (const v of this.reloadVoices) if (v) { try { v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(0.0001, now + 0.02); v.s.stop(now + 0.03); } catch (e) {} }
    this.reloadVoices = null;
  }
  // 금속 울림: 배음이 정수배가 아닌 사인파 몇 개 (탄피, 헬멧)
  ping(f, { dec = 0.2, peak = 0.2, delay = 0, partials = [1, 2.76, 5.4, 8.9] } = {}) {
    const c = this.ctx, t = c.currentTime + delay;
    const g = c.createGain(); this.env(g, t, 0.001, peak, dec); g.connect(this.master);
    partials.forEach((k, i) => {
      const o = c.createOscillator(); o.frequency.value = f * k * (0.99 + Math.random() * 0.02);
      const pg = c.createGain(); pg.gain.value = 1 / (1 + i * 1.6);
      o.connect(pg); pg.connect(g); o.start(t); o.stop(t + dec + 0.05);
    });
  }
  // 명중: 살에 박히는 소리 (멀면 작게) + 맞았다는 짧은 딸깍. 머리는 뼈 · 헬멧 깨지는 소리
  hit(head, dist = 8, pan = 0) {
    if (!this.ok) return;
    const k = 12 / (12 + Math.max(0, dist - 4)), v = this.one(head ? ['hit/head1', 'hit/head2'] : ['hit/flesh1', 'hit/flesh2', 'hit/flesh3', 'hit/flesh4'], (head ? 1.05 : 0.95) * Math.max(0.35, k), { pan, j: 0.12, lp: dist > 35 ? 5000 : 0 });
    if (!v) { this.noiseHit({ f0: 1800, f1: 220, peak: 0.55, dec: 0.07, q: 0.8 }); this.tone({ f0: 170, f1: 60, dec: 0.06, peak: 0.35 }); if (head) this.ping(1650 + Math.random() * 200, { dec: 0.32, peak: 0.22 }); }
    this.noiseHit({ f0: 3200, f1: 3000, type: 'bandpass', q: 6, peak: v ? 0.16 : 0.35, dec: 0.025 });
  }
  kill(head = false, dist = 8, pan = 0) {
    if (!this.ok) return;
    this.hit(head, dist, pan);
    this.tone({ f0: 1100, f1: 1080, dec: 0.1, peak: 0.08, type: 'triangle', delay: 0.06 });
    this.tone({ f0: 1650, f1: 1620, dec: 0.16, peak: 0.08, type: 'triangle', delay: 0.12 });
  }
  // 철판 · 장갑 · 차체에 박힘
  hitMetal(dist = 10, pan = 0) { return !!(this.ok && this.one(['hit/armor1', 'hit/armor2'], 0.6 * 14 / (14 + dist), { pan, j: 0.1 })); }
  // 총알이 벽에 박힘 (가끔 튕겨 나가는 소리)
  wall(dist = 10, pan = 0) {
    if (!this.ok) return; const t = this.ctx.currentTime; if (t - (this.wallT || 0) < 0.05) return; this.wallT = t;
    const k = 10 / (10 + dist); if (k < 0.12) return;
    this.one('hit/wall1', 0.5 * k, { pan, j: 0.3, delay: Math.min(0.25, dist / 600) });
    if (Math.random() < 0.12) this.one(['hit/ric1', 'hit/ric2', 'hit/ric3', 'hit/ric5'], 0.4 * k, { pan, j: 0.15, delay: 0.02 });
  }
  // 사람 목소리: 맞아서 신음(dead=false) · 숨이 끊어질 때(dead=true). who: 사람 번호 → 사람마다 목소리와 음높이가 다름
  pain(dist = 8, pan = 0, who = 0, dead = false) {
    if (!this.ok) return false;
    const k = 11 / (11 + dist); if (k < 0.08) return false;
    const t = this.ctx.currentTime; if (t - (this.painT || 0) < 0.12) return false; this.painT = t;
    const n = dead ? 8 : 7, i = dead ? (who + ((Math.random() * 2) | 0) * 3) % n : (who * 2 + ((Math.random() * 3) | 0)) % n;
    return !!this.one(`vox/${dead ? 'die' : 'pain'}${i + 1}`, (dead ? 1 : 0.9) * k, { pan, rate: 0.92 + ((who * 37) % 17) / 100, j: 0.04, delay: 0.05, lp: dist > 30 ? 3500 : 0 });
  }
  // 몸이 바닥에 쓰러짐
  fall(dist = 8, pan = 0, delay = 0.55) { if (this.ok) this.one(['hit/fall1', 'hit/fall2', 'hit/fall3'], 0.9 * 9 / (9 + dist), { pan, j: 0.12, delay, lp: dist > 25 ? 2500 : 0 }); }
  // 다른 사람(적 · 동료)의 총소리: 가까이 / 중간 / 멀리 따로 녹음한 소리. key 를 알면 가까이서는 그 총 소리
  enemyShot(dist, pan = 0, key = null) {
    if (!this.ok) return;
    const vol = Math.min(0.85, 0.85 * 11 / (11 + dist)), G = GUN[key], far = dist > 70, mid = dist > 24;
    const L = far ? ['gun/far1', 'gun/far2'] : mid ? ['gun/mid1', 'gun/mid2'] : G ? G.b : ['gun/en1', 'gun/en2'];
    const o = { pan, j: 0.07, rate: G?.r || 1, delay: Math.min(0.3, dist / 343), lp: dist < 12 ? 0 : Math.max(1600, 11000 - dist * 110), ...(this.roomK ? { len: 0.8, rel: 0.5 } : null) };
    if (this.one(L, vol * (far ? 1.6 : 1), o)) return;
    this.noiseHit({ f0: 4000, f1: 400, peak: 0.8, dec: 0.2, vol });
  }
  // 총알이 귀 옆을 스쳐 지나가는 소리 (딱 + 쉭)
  whiz(pan = 0) {
    if (!this.ok) return;
    if (this.one(['hit/whiz1', 'hit/whiz2', 'hit/whiz3', 'hit/whiz4'], 0.6, { pan, j: 0.15 })) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.12);
    const g = c.createGain(); this.env(g, t, 0.005, 0.35, 0.12);
    let out = g;
    if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = pan; g.connect(pn); out = pn; }
    s.connect(f); f.connect(g); out.connect(this.master);
    s.start(t, Math.random(), 0.2);
    this.noiseHit({ f0: 7000, f1: 5000, type: 'bandpass', q: 2, peak: 0.25, dec: 0.02 });
  }
  // 플레이어가 맞음: 묵직한 타격 + 숨
  hurt() {
    if (!this.ok) return;
    if (this.one(['hit/self1', 'hit/self2'], 0.85, { j: 0.1 })) {
      const t = this.ctx.currentTime; if (t - (this.hurtT || -9) > 0.9) { this.hurtT = t; this.one(['vox/pain1', 'vox/pain2', 'vox/pain4'], 0.5, { delay: 0.05, rate: 0.96 }); }   // 내 신음
      return;
    }
    this.noiseHit({ f0: 900, f1: 120, peak: 0.7, dec: 0.12, q: 0.6 });
    this.tone({ f0: 110, f1: 40, dec: 0.15, peak: 0.6 });
    this.noiseHit({ f0: 1400, f1: 700, type: 'bandpass', q: 1, peak: 0.12, dec: 0.25, delay: 0.06 });
  }
  // 발소리: 뒤꿈치 쿵 + 바닥 긁힘 (+ 달리면 장비 덜컥)
  step({ sprint = false, crouch = false } = {}) {
    if (!this.ok) return;
    const S = STEPS[sprint ? 'run' : 'walk'];
    if (this.buf[S.buf]) { // 녹음 발소리 (숙이면 작고 먹먹하게)
      let i; do { i = (Math.random() * S.at.length) | 0; } while (i === this.lastStep && S.at.length > 1);
      this.lastStep = i;
      this.play(S.buf, { off: S.at[i], len: S.len, vol: S.vol * (crouch ? 0.45 : 1) * (0.85 + Math.random() * 0.3), rate: 0.95 + Math.random() * 0.1, lp: crouch ? 1600 : 0 });
      return;
    }
    const v = crouch ? 0.35 : sprint ? 1 : 0.7;
    this.noiseHit({ f0: 700 + Math.random() * 300, f1: 140, peak: 0.42 * v, dec: 0.08, q: 0.6 });
    this.tone({ f0: 85, f1: 45, dec: 0.06, peak: 0.25 * v });
    this.noiseHit({ f0: 2300 + Math.random() * 800, f1: 1500, type: 'bandpass', q: 1.2, peak: 0.12 * v, dec: 0.06, delay: 0.025 });
    if (sprint && Math.random() < 0.7) this.noiseHit({ f0: 4800, f1: 3800, type: 'bandpass', q: 3, peak: 0.07, dec: 0.05, delay: 0.04 });
  }
  land(k = 1) {
    if (!this.ok) return;
    this.noiseHit({ f0: 900, f1: 100, peak: 0.6 * k, dec: 0.14, q: 0.5 });
    this.tone({ f0: 70, f1: 32, dec: 0.12, peak: 0.5 * k });
    this.noiseHit({ f0: 4200, f1: 3000, type: 'bandpass', q: 2.5, peak: 0.12 * k, dec: 0.08, delay: 0.03 });
  }
  // 탄피가 바닥에 튐 (권총 탄피가 더 높은 소리)
  casing(k, kind) {
    if (!this.ok) return;
    const f = (kind === 'pistol' ? 3900 : 3000) * (0.93 + Math.random() * 0.14);
    // 아주 작게 (총소리에 묻혀 살짝 들리는 정도)
    if (this.one(kind === 'shotgun' ? ['act/hull1', 'act/hull2'] : ['act/brass1', 'act/brass2', 'act/brass3', 'act/brass4', 'act/brass5'], 0.05 + 0.1 * k, { rate: kind === 'pistol' ? 1.18 : 1, j: 0.14 })) return;
    this.ping(f, { dec: 0.06 + 0.08 * k, peak: 0.008 + 0.014 * k, partials: [1, 2.32, 4.25] });
    this.noiseHit({ f0: 6000, f1: 5000, type: 'bandpass', q: 3, peak: 0.008 * k, dec: 0.012 });
  }
  bounce() { if (this.ok && !this.one(['act/gbounce1', 'act/gbounce2', 'act/gbounce3'], 0.55, { j: 0.12 })) this.noiseHit({ f0: 2600, f1: 1200, type: 'bandpass', q: 3, peak: 0.3, dec: 0.06 }); }
  pin(d = 0) { if (this.ok && !this.one('act/pin', 0.75, { delay: d })) { this.click(d, 3800); this.click(d + 0.08, 2600); this.ping(5200, { dec: 0.12, peak: 0.04, delay: d + 0.09, partials: [1, 2.3] }); } }
  // 던질 때 팔 휘두르는 바람 소리 + 안전손잡이 튕겨 나가는 금속음
  throwWhoosh() {
    if (!this.ok) return;
    if (this.one(['act/throw1', 'act/throw2'], 0.6)) { this.one('act/lever', 0.45, { delay: 0.05 }); return; }
    this.noiseHit({ f0: 900, f1: 2600, type: 'bandpass', q: 0.9, peak: 0.16, dec: 0.2 });
    this.ping(2900, { dec: 0.18, peak: 0.05, delay: 0.05, partials: [1, 2.76, 5.4] });
  }
  // 좀비 신음 · 포효: big 0 사람 크기 · 1 브루저 · 2 차저/기가. 못 받았으면 false (예전 합성음)
  zombie(big = 0, vol = 1, pan = 0, dead = false) {
    if (!this.ok) return true;
    const L = big ? ['zom/big1', 'zom/big2', 'zom/big3'] : dead ? ['zom/die1', 'zom/die2', 'zom/z5'] : ['zom/z1', 'zom/z2', 'zom/z3', 'zom/z4', 'zom/z5', 'zom/z6'];
    return !!this.one(L, vol, { pan, j: 0.28, rate: big > 1 ? 0.78 : 1 });
  }
  // 웨이브 시작: 낮은 경보음 두 번
  waveStart() { if (!this.ok) return; for (const d of [0, 0.42]) { this.tone({ f0: 330, f1: 300, dec: 0.32, peak: 0.16, type: 'square', delay: d }); this.tone({ f0: 165, f1: 150, dec: 0.32, peak: 0.2, type: 'sawtooth', delay: d }); } }
  // 무전: 잡음 '칙' + 짧은 삑
  radio() { if (!this.ok) return; if (this.one('fx/static', 0.3)) { this.one('fx/squelch', 0.35, { delay: 0.35 }); return; } this.noiseHit({ f0: 2600, f1: 1400, type: 'bandpass', q: 1.2, peak: 0.25, dec: 0.12 }); this.tone({ f0: 1250, f1: 1250, dec: 0.08, peak: 0.07, type: 'square', delay: 0.1 }); }
  lockOn() { if (!this.ok) return; for (const [d, f] of [[0, 1480], [0.075, 1980]]) this.tone({ f0: f, f1: f * 0.99, dec: 0.055, peak: 0.07, type: 'square', delay: d }); }   // 유도 조준기가 적을 잡음
  pickup() { if (this.ok) { if (!this.one(['act/swap1', 'act/swap2'], 0.7)) this.click(0, 1800); this.tone({ f0: 600, f1: 900, dec: 0.15, peak: 0.2, type: 'triangle', delay: 0.05 }); } }
  explosion(dist, flash = false) {
    if (!this.ok) return;
    if (flash) { if (this.one('fx/flash', Math.max(0.15, 1.15 - dist / 60), { lp: dist > 25 ? 3000 : 0 })) { if (dist < 14) this.muffle(dist < 7 ? 4 : 2.4, 0.4 - dist * 0.02); return; } }
    else {
      const L = dist < 24 ? ['fx/ex1', 'fx/ex2'] : dist < 70 ? ['fx/exM'] : ['fx/exF1', 'fx/exF2'], v0 = dist < 24 ? 1.2 - dist / 80 : dist < 70 ? 1.05 - (dist - 24) / 110 : Math.max(0.18, 0.75 - (dist - 70) / 260);
      if (this.one(L, v0, { j: 0.12, delay: Math.min(0.5, dist / 343) })) { if (dist < 6) this.muffle(1.6, 0.16); return; }
    }
    const v = Math.max(0.15, 1 - dist / 70);
    if (flash) {
      this.noiseHit({ f0: 7000, f1: 1500, peak: 1, dec: 0.35, vol: v });
      this.tone({ f0: 3200, f1: 3100, dec: 2.2, peak: 0.12, type: 'sine', vol: dist < 14 ? 1 : 0 });
      return;
    }
    this.noiseHit({ f0: 2200, f1: 60, peak: 1, dec: 1.4, vol: v, q: 0.3 });
    this.noiseHit({ f0: 6000, f1: 800, peak: 0.7, dec: 0.25, vol: v });
    this.tone({ f0: 80, f1: 25, dec: 0.9, peak: 1, vol: v });
  }
  // 빗소리: 갈색 잡음(쏴아) + 고음 잡음(빗방울 튀는 소리), 4초 반복이라 이음새가 안 들리게 길게
  rainLoop() {
    const c = this.ctx, sr = c.sampleRate, len = sr * 4;
    const b = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2 + w * 0.12 + (Math.random() < 0.0009 ? (Math.random() - 0.5) * 0.9 : 0); }
      for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[len - 2000 + i] * (1 - k); } // 이음새 부드럽게
    }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = 4 - 2000 / sr;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
    const g = c.createGain(); g.gain.value = 0.16;
    s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.master); s.start();
    this.rainGain = g; this.rainSrc = s;
  }
  realRain() {
    const b = this.buf['amb/rain'], c = this.ctx; if (!b || !this.rainGain || !this.rainSrc) return;
    const d = b.getChannelData(0); let e = 0; for (let i = 0; i < d.length; i += 7) e += d[i] * d[i]; e = Math.sqrt(e / (d.length / 7));
    const s = c.createBufferSource(), k = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.1; s.loopEnd = 0.1 + LOOP['amb/rain']; k.gain.value = 0.17 / Math.max(0.02, e);   // 예전 빗소리와 같은 크기로
    s.connect(k); k.connect(this.rainGain); s.start(0, 0.1); try { this.rainSrc.stop(); } catch (x) {} this.rainSrc = null;
  }
  // 천둥: 처음엔 갈라지는 소리(멀면 약함), 이어서 낮게 우르르 굴러가는 소리
  thunder(delay = 1, far = 0.5) {
    if (!this.ok) return;
    if (this.one(far < 0.35 ? ['fx/thunderN'] : ['fx/thunderF1', 'fx/thunderF2'], 0.95 - far * 0.45, { delay, wet: 0, j: 0.16 })) return;
    const c = this.ctx, t = c.currentTime + delay, dur = 4 + far * 2.5;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(1800 * (1 - far * 0.7), t); f.frequency.exponentialRampToValueAtTime(120, t + 1.2); f.frequency.exponentialRampToValueAtTime(70, t + dur);
    const g = c.createGain(), pk = 1.1 - far * 0.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 0.06 + far * 0.3);
    let tt = t + 0.4 + far * 0.3;
    for (let i = 0; i < 5; i++) { g.gain.exponentialRampToValueAtTime(pk * (0.25 + Math.random() * 0.4), tt); tt += 0.25 + Math.random() * 0.5; g.gain.exponentialRampToValueAtTime(pk * (0.45 + Math.random() * 0.4) * (1 - i / 6), tt); tt += 0.2 + Math.random() * 0.4; }
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.1);
  }
  // 멀리서 울리는 뱃고동 (낮은 두 음, 길게)
  foghorn() {
    if (!this.ok) return;
    if (this.one('fx/horn', 0.3, { lp: 900, j: 0.02 })) return;
    const c = this.ctx, t = c.currentTime, dur = 3.2;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.5);
    g.gain.setValueAtTime(0.22, t + dur - 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const [fq, type] of [[98, 'sawtooth'], [146.8, 'sawtooth'], [49, 'sine']]) {
      const o = c.createOscillator(); o.type = type; o.frequency.value = fq; o.detune.value = (Math.random() - 0.5) * 8;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.05);
    }
    // 메아리 (부두 건물에 반사)
    const dl = c.createDelay(1.5); dl.delayTime.value = 0.9; const fb = c.createGain(); fb.gain.value = 0.35;
    lp.connect(g); g.connect(this.master); g.connect(dl); dl.connect(fb); fb.connect(this.master);
  }
  // 근접 무기: 휘두르는 바람 소리 / 맞는 둔탁한 소리 (rate: 무거운 무기일수록 낮게)
  swish(delay = 0, rate = 1) { if (this.ok && !this.one(['act/swish1', 'act/swish2'], 0.7, { delay, rate, j: 0.15 })) this.noiseHit({ f0: 2400, f1: 700, type: 'bandpass', q: 1.4, peak: 0.28, dec: 0.16, delay }); }
  stab(rate = 1) { if (!this.ok || this.one('zom/bite', 0.8, { rate, j: 0.12 })) return; this.noiseHit({ f0: 900, f1: 160, peak: 0.6, dec: 0.1, q: 0.7 }); this.tone({ f0: 110, f1: 55, dec: 0.08, peak: 0.35 }); }
  // 맨손 제압: 붙잡는 소리 + 옷 스치는 소리 + 쿵
  takedown() {
    if (!this.ok) return;
    if (this.one('act/cloth1', 0.9)) { this.one('act/cloth2', 0.8, { delay: 0.4 }); this.one('vox/pain4', 0.28, { delay: 0.35, lp: 900 }); this.fall(2, 0, 1.0); return; }
    this.noiseHit({ f0: 1400, f1: 300, peak: 0.45, dec: 0.18, q: 0.6 });
    for (const d of [0.25, 0.5, 0.75]) this.noiseHit({ f0: 2000, f1: 900, type: 'bandpass', q: 1.2, peak: 0.12, dec: 0.2, delay: d });
    this.tone({ f0: 90, f1: 40, dec: 0.25, peak: 0.45, delay: 1.0 });
    this.noiseHit({ f0: 600, f1: 120, peak: 0.4, dec: 0.2, delay: 1.0 });
  }
  // 적이 알아챔: 짧은 경고음 (의심 = 낮게, 발각 = 높게 두 번)
  detect(full) {
    if (!this.ok) return;
    if (full) { this.tone({ f0: 880, f1: 880, dec: 0.09, peak: 0.12, type: 'square' }); this.tone({ f0: 1175, f1: 1175, dec: 0.14, peak: 0.12, type: 'square', delay: 0.09 }); }
    else this.tone({ f0: 520, f1: 600, dec: 0.16, peak: 0.08, type: 'triangle' });
  }
  swap() { if (this.ok && !this.one(['act/swap1', 'act/swap2'], 0.55)) this.click(0, 1400); }
  // 급습: 외치기 (거친 목소리 덩어리) · 민간인 비명
  shout() {
    if (!this.ok) return;
    for (const [d, f] of [[0, 150], [0.2, 135]]) { this.tone({ f0: f, f1: f * 0.8, dec: 0.18, peak: 0.22, type: 'sawtooth', delay: d }); this.noiseHit({ f0: 900, f1: 600, type: 'bandpass', q: 2.2, peak: 0.35, dec: 0.16, delay: d }); }
  }
  scream(pan = 0, woman = true, dist = 6) {
    if (!this.ok) return;
    if (this.one(woman ? ['vox/scF1', 'vox/scF2', 'vox/scF3'] : ['vox/scM1', 'vox/scM2', 'vox/scM3'], 0.6 * 9 / (9 + dist), { pan, j: 0.1 })) return;
    const f = 620 + Math.random() * 260;
    this.tone({ f0: f, f1: f * 0.78, dec: 0.55, peak: 0.07, type: 'sawtooth' }); this.noiseHit({ f0: f * 2.2, f1: f * 1.6, type: 'bandpass', q: 3, peak: 0.1, dec: 0.5 });
  }
  // 문 소리: 녹음 파일(assets/sfx/door, CC0) — 급습에서만 쓰므로 필요할 때 받아 둠
  loadDoors() {
    if (this.dbuf) return this.dbuf.ready;
    const D = this.dbuf = { b: {}, last: {} }, keys = [...new Set(Object.values(DOOR).flatMap(o => Object.values(o).flat()))].concat('cuff', 'ratchet');
    D.ready = Promise.all(keys.map(k => fetch(`${SFX}door/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)
      .then(ab => ab && this.ctx && new Promise((res, rej) => { const p = this.ctx.decodeAudioData(ab, res, rej); p?.catch?.(rej); }))
      .then(b => { if (b) D.b[k] = b; }).catch(() => {})));
    return D.ready;
  }
  doorPlay(name, vol, o = {}) {
    const b = this.dbuf?.b[name]; if (!b) return null;
    this.buf['door:' + name] = b; return this.play('door:' + name, { vol, rate: 0.97 + Math.random() * 0.06, ...o });
  }
  // 문 (급습 작전): k 거리 감쇠 · mat 'wood' | 'metal' | 'glass' · pan 좌우. 멀수록 먹먹하게
  //   kind: open 손잡이+열림 · swing 다시 밀기 · creak 살짝 열기 · close 닫기 · latch 걸쇠 · locked 잠김 · kick 차서 열림 · break 잠금이 부서짐 · kickFail 버팀 · bump 사람에 걸림
  door(kind, k = 1, mat = 'wood', pan = 0) {
    if (!this.ok) return;
    const m = mat === 'metal', g = mat === 'glass', v = Math.max(0.1, k), set = DOOR[mat] || DOOR.wood, list = set[kind === 'swing' ? 'creak' : kind];
    if (list && !list.length && this.dbuf?.b.openW1) return;   // 닫기 시작은 조용히 (문이 문틀에 닿을 때 latch 가 울림)
    if (list?.length && this.dbuf) {
      let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === this.dbuf.last[mat + kind]) i = (i + 1) % list.length; this.dbuf.last[mat + kind] = i;   // 같은 소리가 연달아 나지 않게
      const sw = kind === 'swing' ? { len: 0.6 } : null, lp = k < 0.85 ? 900 + 9000 * k * k : 0, vol = (DOOR_VOL[kind] ?? 0.8) * v;
      if (this.doorPlay(list[i], sw ? vol * 0.5 : vol, { pan, lp, ...sw })) { if (kind === 'break' || kind === 'kick') this.tone({ f0: 88, f1: 42, dec: 0.16, peak: 0.4 * v }); return; }
    }
    // 녹음을 아직 못 받았으면 합성음
    const latch = (d = 0) => { this.click(d, m ? 3200 : 2200); this.noiseHit({ f0: m ? 2600 : 1500, f1: m ? 1800 : 900, type: 'bandpass', q: 4, peak: 0.25 * v, dec: 0.05, delay: d + 0.03 }); };
    const thud = (p = 0.5, d = 0) => { this.tone({ f0: m ? 130 : 95, f1: m ? 70 : 48, dec: 0.18, peak: p * v, delay: d }); this.noiseHit({ f0: m ? 1600 : 700, f1: 150, peak: p * 0.6 * v, dec: 0.12, q: 0.8, delay: d }); };
    if (kind === 'kick' || kind === 'break' || kind === 'kickFail') thud(0.9); else if (kind === 'close') thud(0.3); else if (kind === 'bump') thud(0.35); else if (kind !== 'swing' && !g) latch();
  }
  // 수갑: 0 채우기 시작(철컥) · 1 조임
  cuff(end = 0) { if (!this.ok) return; if (!this.doorPlay(end ? 'cuff' : 'ratchet', end ? 0.7 : 0.45)) this.click(0, 2600); else if (end) this.doorPlay('ratchet', 0.5, { delay: 0.24 }); }

  // ───── 캠페인 연출음 (블랙 타이드) — 전부 합성음 ─────
  // 무전 시작: 짧은 잡음(스쿼크) + 딸깍 (적 무전은 더 거칠고 낮게)
  squawk(hostile = false) {
    if (!this.ok) return;
    if (this.one('fx/static', 0.35, { rate: hostile ? 0.8 : 1 })) { this.one('fx/squelch', 0.3, { delay: 0.3, rate: hostile ? 0.8 : 1 }); return; }
    this.noiseHit({ f0: hostile ? 1700 : 2900, f1: hostile ? 600 : 1300, type: 'bandpass', q: 0.9, peak: 0.3, dec: 0.2 });
    this.noiseHit({ f0: 4200, f1: 3000, type: 'bandpass', q: 3, peak: 0.12, dec: 0.05, delay: 0.16 });
    this.click(0.2, 2200);
  }
  // 무전 끝: 삐-
  radioEnd() { if (this.ok && !this.one('fx/over', 0.4)) { this.tone({ f0: 1320, f1: 1320, dec: 0.16, peak: 0.07, type: 'sine' }); this.noiseHit({ f0: 3000, f1: 2000, type: 'bandpass', q: 2, peak: 0.06, dec: 0.06, delay: 0.15 }); } }
  // 목표 갱신: 완료 = 낮은 두 음, 새 목표 = 올라가는 전자음
  objDone() { if (this.ok) { this.tone({ f0: 660, f1: 660, dec: 0.1, peak: 0.08, type: 'square' }); this.tone({ f0: 440, f1: 440, dec: 0.16, peak: 0.08, type: 'square', delay: 0.11 }); } }
  objNew() { if (this.ok) for (const [f, d] of [[880, 0], [1175, 0.07], [1568, 0.14]]) this.tone({ f0: f, f1: f, dec: 0.07, peak: 0.06, type: 'triangle', delay: d }); }
  hudBlip(i = 0) { if (this.ok) { this.tone({ f0: 1400 + i * 120, f1: 1900 + i * 120, dec: 0.05, peak: 0.05, type: 'square' }); this.noiseHit({ f0: 6000, f1: 4000, type: 'highpass', peak: 0.05, dec: 0.04 }); } }
  // 강습 작전: 떨어지는 포탄 휘파람 · 먼 박격포 발사 · 신호탄 · 수송기 회전날개
  // 전투기 저공 통과: 멀리서 커지는 굉음 → 머리 위에서 최고 → 도플러로 낮아지며 멀어짐 (약 4초)
  // 공중 개틀링: '부르르르륵' 이어지는 기관포 (부르는 동안 계속 이어짐)
  gatling(dist = 30) {
    if (!this.ok) return;
    if (!this.keep('gat', 'gun/miniL', Math.max(0.25, Math.min(1.2, 34 / dist)), { rate: 0.62, hold: 0.32, att: 0.03, rel: 0.25, lp: Math.max(1400, 9000 - dist * 60) })) this.enemyShot(dist, 0, 'mg');
  }
  jet() {
    if (!this.ok) return;
    if (this.one('fx/jet', 1, { j: 0.06 })) return;
    this.noiseHit({ f0: 600, f1: 2600, peak: 0.25, dec: 1.6, q: 0.4 });
    this.noiseHit({ f0: 5200, f1: 380, peak: 0.85, dec: 3.2, q: 0.5, delay: 1.4 });
    this.tone({ f0: 1400, f1: 260, dec: 2.8, peak: 0.07, type: 'sawtooth', delay: 1.4 });
    this.tone({ f0: 95, f1: 40, dec: 2.6, peak: 0.45, delay: 1.5 });
  }
  // 지속음 (잡음 + 필터): 수송기 엔진 · 낙하 바람. 길이(초) 동안 유지 후 페이드
  drone({ f = 300, q = 0.8, type = 'lowpass', peak = 0.3, dur = 4, att = 0.4, rel = 0.8, tone = 0 }) {
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.value = f;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + att);
    g.gain.setValueAtTime(peak, t + Math.max(att, dur - rel)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.05);
    let o = null;
    if (tone) { o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = tone; const og = c.createGain(); og.gain.value = 0.06; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.05); }
    return { s, g, o, fl };
  }
  planeHum(dur = 5) { if (this.ok && !this.keep('plane', 'amb/plane', 0.5, { hold: dur, att: 0.5, rel: 0.5 })) this.drone({ f: 260, q: 1.2, peak: 0.42, dur: dur + 1.2, att: 0.6, rel: 1.4, tone: 62 }); }
  // 자유 낙하 바람: on 1 → 켜고, 0 → 끔
  windRush(on) {
    if (!this.ok) return;
    if (this.buf['amb/wind'] && !this.windV) { if (on) this.keep('wind', 'amb/wind', 0.75, { hold: 60, att: 0.8, rate: 1.15 }); else this.drop('wind', 0.15); return; }
    const c = this.ctx, t = c.currentTime;
    if (this.windV) { const W = this.windV; this.windV = null; W.g.gain.cancelScheduledValues(t); W.g.gain.setValueAtTime(W.g.gain.value, t); W.g.gain.linearRampToValueAtTime(0.0001, t + 0.35); try { W.s.stop(t + 0.4); } catch (e) {} }
    if (on) { this.windV = this.drone({ f: 1400, q: 0.5, type: 'bandpass', peak: 0.5, dur: 30, att: 1.2, rel: 0.5 }); this.windV.fl.frequency.linearRampToValueAtTime(2600, t + 3); }
  }
  // 낙하산 펼침: 퍼억 + 천 펄럭
  chuteOpen() {
    if (!this.ok) return;
    if (this.one('fx/chute', 1)) return;
    this.noiseHit({ f0: 1200, f1: 120, peak: 0.9, dec: 0.25, q: 0.6 });
    this.tone({ f0: 90, f1: 40, dec: 0.2, peak: 0.5 });
    for (let i = 0; i < 6; i++) this.noiseHit({ f0: 2200, f1: 700, type: 'bandpass', q: 1.2, peak: 0.25 - i * 0.03, dec: 0.07, delay: 0.12 + i * 0.09 });
  }
  // 포드: 땅에서 솟음(압축 공기 + 묵직한 쇠) · 벽이 넘어가 바닥을 침
  podPop(dist = 5) { if (!this.ok) return; const k = 1 / (1 + dist / 9); this.noiseHit({ f0: 5200, f1: 900, type: 'bandpass', q: 0.8, peak: 0.5 * k, dec: 0.34 }); this.tone({ f0: 130, f1: 46, dec: 0.2, peak: 0.6 * k }); this.noiseHit({ f0: 1500, f1: 260, peak: 0.5 * k, dec: 0.12, delay: 0.3 }); }
  podOpen(dist = 5) { if (!this.ok) return; const k = 1 / (1 + dist / 9); this.noiseHit({ f0: 2600, f1: 1100, type: 'bandpass', q: 3, peak: 0.25 * k, dec: 0.3 }); for (const [d, v] of [[0.33, 1], [0.37, 0.8], [0.5, 0.3]]) { this.noiseHit({ f0: 2100, f1: 240, peak: 0.6 * k * v, dec: 0.14, delay: d }); this.tone({ f0: 210, f1: 70, dec: 0.16, peak: 0.35 * k * v, type: 'triangle', delay: d }); } }
  whistle(dur = 1.3) { if (this.ok) { this.tone({ f0: 2100, f1: 520, dec: dur, peak: 0.07, type: 'sine' }); this.noiseHit({ f0: 2400, f1: 900, type: 'bandpass', q: 3, peak: 0.05, dec: dur }); } }
  // 전차 주포: 낮고 큰 쾅 + 터지는 고음 + 긴 울림
  tankGun(dist = 30) { if (!this.ok) return; if (this.one(dist < 60 ? 'fx/tank' : 'fx/tankF', Math.max(0.25, 1.15 - dist / 160), { delay: Math.min(0.5, dist / 343) })) return; const k = Math.max(0.15, 1 - dist / 150); this.tone({ f0: 72, f1: 26, dec: 0.7, peak: 0.95 * k }); this.noiseHit({ f0: 3000, f1: 160, peak: 1 * k, dec: 0.45 }); this.noiseHit({ f0: 520, f1: 70, peak: 0.6 * k, dec: 1.3, delay: 0.06 }); }
  // 장갑에 튕김: 쨍 하는 금속음
  ricochet() { if (!this.ok) return; if (this.one(['hit/ric1', 'hit/ric2', 'hit/ric3', 'hit/ric4', 'hit/ric5'], 0.55, { j: 0.15 })) { this.hitMetal(6); return; } this.ping(2300 + Math.random() * 600, { dec: 0.16, peak: 0.15, partials: [1, 2.4, 4.1] }); this.noiseHit({ f0: 6500, f1: 2600, type: 'bandpass', q: 3, peak: 0.22, dec: 0.05 }); }
  // 차량 엔진 · 궤도 (가까우면 주기적으로)
  rumble(dist = 30, tank = false) { if (!this.ok) return; if (this.keep(tank ? 'tank' : 'car', tank ? 'amb/tracks' : 'amb/motor', 0.75 * Math.min(1, 12 / (12 + dist)), { hold: 0.9, att: 0.2, rel: 0.3 })) return; const k = Math.min(1, 12 / (12 + dist)); this.tone({ f0: tank ? 44 : 58, f1: tank ? 36 : 50, dec: 0.5, peak: 0.3 * k, type: 'sawtooth' }); this.noiseHit({ f0: tank ? 260 : 420, f1: 110, peak: 0.14 * k, dec: 0.4 }); if (tank) this.noiseHit({ f0: 2400, f1: 1800, type: 'bandpass', q: 4, peak: 0.05 * k, dec: 0.15, delay: 0.2 }); }
  thump(dist = 60) { if (!this.ok) return; if (this.one('fx/thump', 0.9 * Math.min(1, 30 / (30 + dist)), { j: 0.14 })) return; const k = Math.min(1, 30 / (30 + dist)); this.tone({ f0: 95, f1: 38, dec: 0.35, peak: 0.55 * k }); this.noiseHit({ f0: 700, f1: 120, peak: 0.4 * k, dec: 0.3 }); }
  flare(dist = 20) { if (!this.ok) return; if (this.one('fx/flare', 0.7 * Math.min(1, 15 / (15 + dist)))) return; const k = Math.min(1, 15 / (15 + dist)); this.noiseHit({ f0: 1800, f1: 400, peak: 0.5 * k, dec: 0.12 }); this.noiseHit({ f0: 5000, f1: 2500, type: 'bandpass', q: 1, peak: 0.25 * k, dec: 1.2, delay: 0.05 }); }
  rotor(dist = 40) { if (!this.ok) return; if (this.keep('heli', 'amb/heli', 1.1 * Math.min(1, 25 / (25 + dist)), { hold: 0.5, att: 0.15, rel: 0.4 })) return; const k = Math.min(1, 25 / (25 + dist)); this.noiseHit({ f0: 380, f1: 120, peak: 0.45 * k, dec: 0.09 }); }
  timerBeep(urgent) { if (this.ok) this.tone({ f0: urgent ? 1760 : 1320, f1: urgent ? 1760 : 1320, dec: 0.09, peak: 0.1, type: 'square' }); }
  actHit() { if (this.ok) { this.tone({ f0: 70, f1: 32, dec: 1.4, peak: 0.5 }); this.noiseHit({ f0: 500, f1: 60, peak: 0.3, dec: 1.2 }); } }
  // 노리쇠 당김: 철컥(뒤) - 철컹(앞)
  boltRack(delay = 0) { if (!this.ok || this.one('act/rack', 0.9, { delay })) return; this.noiseHit({ f0: 3200, f1: 1600, type: 'bandpass', q: 2.5, peak: 0.45, dec: 0.07, delay }); this.click(delay + 0.02, 1900); this.noiseHit({ f0: 2600, f1: 900, type: 'bandpass', q: 2, peak: 0.55, dec: 0.1, delay: delay + 0.24 }); this.tone({ f0: 240, f1: 120, dec: 0.08, peak: 0.25, delay: delay + 0.24 }); }
  // 단말기 터치
  wristTap() { if (this.ok) { this.click(0, 3000); this.tone({ f0: 2100, f1: 2100, dec: 0.06, peak: 0.06, type: 'sine', delay: 0.03 }); } }
  // 사다리 손잡이 (금속 쨍)
  rung(k = 1) { if (this.ok) this.ping(1500 + Math.random() * 400, { dec: 0.12, peak: 0.05 * k }); }
  // 고무보트 엔진: 계속 도는 낮은 웅웅 (throttle 0~1). 꺼지면 천천히 줄어듦
  engine(throttle) {
    if (!this.ctx) return;
    if (this.buf['amb/boat'] && !this.eng) { if (throttle > 0) this.keep('boat', 'amb/boat', 0.12 + 0.5 * Math.min(1, throttle), { hold: 1e4, rate: 0.75 + 0.35 * Math.min(1, throttle), att: 0.25 }); else this.drop('boat', 0.5); return; }
    const c = this.ctx;
    if (!this.eng && throttle > 0 && this.ok) {
      const g = c.createGain(); g.gain.value = 0.0001;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; lp.Q.value = 2;
      const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 52;
      const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.value = 78;
      const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
      const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = 0.8;
      const ng = c.createGain(); ng.gain.value = 0.35;
      o1.connect(lp); o2.connect(lp); n.connect(nf); nf.connect(ng); ng.connect(g); lp.connect(g); g.connect(this.master);
      o1.start(); o2.start(); n.start();
      this.eng = { g, lp, o1, o2, n };
    }
    const e = this.eng; if (!e) return;
    const t = c.currentTime, k = Math.max(0, Math.min(1, throttle));
    e.g.gain.setTargetAtTime(k > 0 ? 0.03 + 0.16 * k : 0.0001, t, 0.25);
    e.o1.frequency.setTargetAtTime(38 + 30 * k, t, 0.3); e.o2.frequency.setTargetAtTime(57 + 45 * k, t, 0.3);
    e.lp.frequency.setTargetAtTime(220 + 700 * k, t, 0.3);
    if (k <= 0) { clearTimeout(this.engOff); this.engOff = setTimeout(() => { if (this.eng === e) { try { e.o1.stop(); e.o2.stop(); e.n.stop(); } catch (x) {} this.eng = null; } }, 2500); }
    else clearTimeout(this.engOff);
  }
  // 경보 사이렌 (오르내리는 음). on=false 면 멈춤
  siren(on) {
    if (!this.ctx) return;
    if (this.buf['amb/siren'] && !this.sir) { if (on) this.keep('siren', 'amb/siren', 0.16, { hold: 1e4, att: 0.4, lp: 2600 }); else this.drop('siren', 0.5); return; }
    const c = this.ctx;
    if (on && !this.sir && this.ok) {
      const o = c.createOscillator(); o.type = 'sawtooth';
      const lfo = c.createOscillator(); lfo.frequency.value = 0.35; const lg = c.createGain(); lg.gain.value = 190;
      lfo.connect(lg); lg.connect(o.frequency); o.frequency.value = 560;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.9;
      const g = c.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.06, c.currentTime, 0.4);
      const dl = c.createDelay(1); dl.delayTime.value = 0.45; const fb = c.createGain(); fb.gain.value = 0.4;
      o.connect(bp); bp.connect(g); g.connect(this.master); g.connect(dl); dl.connect(fb); fb.connect(this.master);
      o.start(); lfo.start(); this.sir = { o, lfo, g };
    } else if (!on && this.sir) {
      const s = this.sir; this.sir = null; s.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.5);
      setTimeout(() => { try { s.o.stop(); s.lfo.stop(); } catch (e) {} }, 2500);
    }
  }
  // 화물 승강기: 덜컹 + 모터 웅
  lift(dur = 3) {
    if (!this.ok) return;
    const c = this.ctx, t = c.currentTime;
    this.noiseHit({ f0: 700, f1: 90, peak: 0.6, dec: 0.35 }); this.tone({ f0: 80, f1: 40, dec: 0.3, peak: 0.4 });
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 46;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.5); g.gain.setValueAtTime(0.14, t + dur - 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.1);
    this.noiseHit({ f0: 600, f1: 80, peak: 0.55, dec: 0.4, delay: dur - 0.1 }); this.tone({ f0: 70, f1: 35, dec: 0.3, peak: 0.4, delay: dur - 0.1 });
  }
}
