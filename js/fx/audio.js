// 효과음 합성 (WebAudio, 외부 파일 없음). 첫 터치/클릭 이후에만 재생 가능
import { settings, onSettings } from '../settings.js';

export class Audio {
  constructor() { this.ctx = null; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = settings.volume;
      const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6;
      this.master.connect(comp); comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      onSettings((k) => { if ((k === 'volume' || k === '*') && this.master) this.master.gain.value = settings.volume; });
    } catch (e) { this.ctx = null; }
  }
  get ok() { return this.ctx && this.ctx.state === 'running'; }

  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  noiseHit({ f0 = 3000, f1 = 300, q = 0.7, type = 'lowpass', peak = 0.8, dec = 0.18, vol = 1, delay = 0 }) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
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

  shot(kind) {
    if (!this.ok) return;
    if (kind === 'rifle') {
      this.noiseHit({ f0: 5200, f1: 500, peak: 0.9, dec: 0.16 });
      this.noiseHit({ f0: 900, f1: 120, peak: 0.6, dec: 0.38, q: 0.5 });
      this.tone({ f0: 140, f1: 45, dec: 0.14, peak: 0.9 });
    } else {
      this.noiseHit({ f0: 6500, f1: 900, peak: 0.85, dec: 0.12 });
      this.noiseHit({ f0: 1300, f1: 200, peak: 0.35, dec: 0.25 });
      this.tone({ f0: 190, f1: 70, dec: 0.1, peak: 0.6 });
    }
  }
  empty() { if (this.ok) this.noiseHit({ f0: 3500, f1: 2500, type: 'bandpass', q: 4, peak: 0.5, dec: 0.04 }); }
  click(delay = 0, hi = 2400) { if (this.ok) this.noiseHit({ f0: hi, f1: hi * 0.7, type: 'bandpass', q: 5, peak: 0.6, dec: 0.05, delay }); }
  reload(dur) { if (!this.ok) return; this.click(0.15, 1600); this.click(dur * 0.45, 2000); this.click(dur * 0.8, 2800); this.click(dur * 0.88, 3300); }
  hit(head) { if (this.ok) this.tone({ f0: head ? 2400 : 1700, f1: head ? 2200 : 1500, dec: 0.05, peak: 0.25, type: 'square', vol: 0.5 }); }
  kill() { if (this.ok) { this.tone({ f0: 900, f1: 880, dec: 0.08, peak: 0.25, type: 'triangle' }); this.tone({ f0: 1350, f1: 1300, dec: 0.12, peak: 0.25, type: 'triangle', delay: 0.07 }); } }
  bounce() { if (this.ok) this.noiseHit({ f0: 2600, f1: 1200, type: 'bandpass', q: 3, peak: 0.3, dec: 0.06 }); }
  pin() { if (this.ok) { this.click(0, 3800); this.click(0.08, 2600); } }
  pickup() { if (this.ok) { this.click(0, 1800); this.tone({ f0: 600, f1: 900, dec: 0.15, peak: 0.2, type: 'triangle', delay: 0.05 }); } }
  explosion(dist, flash = false) {
    if (!this.ok) return;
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
  swap() { if (this.ok) this.click(0, 1400); }
}
