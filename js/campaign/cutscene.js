// 컷신 재생기: 대본(데이터)을 받아 카메라 · 자막 · 사건을 시간대로 틀어 줌. 기본은 1인칭(주인공의 눈)
//   대본 { T, cap:[켜짐, 꺼짐, 작은 글, 큰 글], cuts:[장면 바뀌는 시각], lines:[[시각, 말하는 사람, 말, 길이]], events:[[시각, fn(cs)]],
//          start(cs), tick(dt, t, cs), cam(t, cs) → { pos, look, fov, roll, sway }, end(cs, skipped), open: 끝에 서서히 밝아진 채 게임으로 }
//   Space / Esc 길게(0.5초) 또는 '건너뛰기' 길게 → end(cs, true)
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const span = (t, a, b) => clamp((t - a) / (b - a));
// 여러 시각의 값 사이를 부드럽게: keys(t, [[시각, 값(숫자 | Vector3)], …])
export const keys = (t, K) => {
  if (t <= K[0][0]) return K[0][1].isVector3 ? K[0][1].clone() : K[0][1];
  for (let i = 0; i + 1 < K.length; i++) if (t < K[i + 1][0]) { const k = sm((t - K[i][0]) / (K[i + 1][0] - K[i][0])), a = K[i][1], b = K[i + 1][1]; return a.isVector3 ? a.clone().lerp(b, k) : a + (b - a) * k; }
  const l = K[K.length - 1][1]; return l.isVector3 ? l.clone() : l;
};

export class Cutscene {
  // o: { camera, player, weapons, audio, comms, setHud(mode), setState(on, cut), … } + 이야기(story)
  constructor(o) {
    this.o = o; this.on = false; this.e = new THREE.Euler(0, 0, 0, 'YXZ'); let D = document.getElementById('cine');
    if (!D) { D = document.createElement('div'); D.id = 'cine'; D.hidden = true; D.innerHTML = '<div class="lb top"></div><div class="lb bot"></div><div class="cCap"><small></small><span></span></div><div class="cSkip"><i></i><span>' + (matchMedia('(pointer: coarse)').matches ? '길게 눌러 건너뛰기' : 'Space / Esc 길게 — 건너뛰기') + '</span></div><div class="cFade"></div>'; document.body.append(D); }
    this.dom = D; this.sub = D.querySelector('.cSub') || (() => { const s = document.createElement('div'); s.className = 'cSub'; s.innerHTML = '<b></b><span></span>'; D.insertBefore(s, D.querySelector('.cFade')); return s; })();
    this.card = D.querySelector('.cCard') || (() => { const s = document.createElement('div'); s.className = 'cCard'; s.innerHTML = '<small></small><b></b><span></span>'; D.append(s); return s; })();
    this.cap = D.querySelector('.cCap'); this.fade = D.querySelector('.cFade'); this.skipEl = D.querySelector('.cSkip'); this.keysDown = new Set(); this.touch = false; this.holdAt = 0;
    const now = () => performance.now() / 1000, down = () => { if (!this.holdAt) this.holdAt = now(); }, up = () => { if (this.holdAt && now() - this.holdAt >= 0.5) this.want = true; if (!this.keysDown.size && !this.touch) this.holdAt = 0; };
    const code = (e) => e.key === 'Escape' || e.key === 'UIKeyInputEscape' ? 'Escape' : e.code;
    addEventListener('keydown', (e) => { const c = code(e); if (this.on && !e.repeat && (c === 'Space' || c === 'Escape')) { e.preventDefault(); this.keysDown.add(c); down(); } });
    addEventListener('keyup', (e) => { if (this.keysDown.delete(code(e))) up(); });
    this.skipEl.addEventListener('pointerdown', (e) => { if (!this.on) return; e.preventDefault(); this.touch = true; down(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) this.skipEl.addEventListener(ev, () => { if (this.touch) { this.touch = false; up(); } });
  }
  play(def, onEnd) {
    this.d = def; this.onEnd = onEnd; this.on = true; this.t = 0; this.fired = new Set(); this.holdAt = 0; this.keysDown.clear(); this.touch = false; this.want = false; this.black = 0; this.shake = 0; this.lineOff = 0;
    this.dom.hidden = false; this.dom.classList.remove('open'); this.fade.style.opacity = def.noFadeIn ? 0 : 1; this.sub.classList.remove('on'); this.card.classList.remove('on'); this.cap.classList.remove('on');
    const { player, weapons, comms, setHud } = this.o; player.cine = true; weapons.cineDown = 1; comms.clearRadio(); setHud('cine'); this.first = true; def.start?.(this); this.update(0);
  }
  line(who, text, dur) {
    this.sub.querySelector('b').textContent = who || ''; this.sub.querySelector('span').textContent = text; this.sub.classList.toggle('me', who === '레이스' && !this.d.bear || who === '베어' && !!this.d.bear); this.sub.classList.remove('on'); void this.sub.offsetWidth; this.sub.classList.add('on');
    this.lineOff = this.t + (dur || Math.max(2.2, 1.2 + text.length * 0.085));
  }
  title(small, big, sub) { const c = this.card; c.querySelector('small').textContent = small || ''; c.querySelector('b').textContent = big || ''; c.querySelector('span').textContent = sub || ''; c.classList.toggle('on', !!big); }
  finish(skipped) {
    if (!this.on) return; this.on = false; this.dom.hidden = true; this.sub.classList.remove('on'); this.card.classList.remove('on'); const { player, weapons } = this.o; player.cine = false; weapons.cineDown = 0;
    this.d.end?.(this, skipped); const f = this.onEnd; this.onEnd = null; f?.(skipped);
  }
  update(dt) {
    if (!this.on) return; const D = this.d, { camera, player } = this.o, hold = this.holdAt ? performance.now() / 1000 - this.holdAt : 0; this.skipEl.style.setProperty('--k', clamp(hold / 0.5).toFixed(3)); if (hold >= 0.5 || this.want) { this.finish(true); return; }
    this.t += dt; const t = this.t, once = (k, at, fn) => { if (t >= at && !this.fired.has(k)) { this.fired.add(k); fn(); } };
    if (D.cap) { once('cap', D.cap[0], () => { this.cap.querySelector('small').textContent = D.cap[2]; this.cap.querySelector('span').textContent = D.cap[3]; this.cap.classList.add('on'); }); once('capx', D.cap[1], () => this.cap.classList.remove('on')); }
    (D.lines || []).forEach((l, i) => once('l' + i, l[0], () => this.line(l[1], l[2], l[3]))); if (this.lineOff && t > this.lineOff) { this.sub.classList.remove('on'); this.lineOff = 0; }
    (D.events || []).forEach((e, i) => once('e' + i, e[0], () => e[1](this)));
    D.tick?.(dt, t, this);
    // 어둠: 처음 · 끝 · 장면 바뀔 때
    let k = 0; if (!D.noFadeIn && t < (D.fadeIn || 1.6)) k = 1 - t / (D.fadeIn || 1.6); if (D.fadeOut && t > D.T - D.fadeOut) k = Math.max(k, 1 - (D.T - t) / D.fadeOut); for (const c of D.cuts || []) { const d = Math.abs(t - c); if (d < 0.35) k = Math.max(k, 1 - d / 0.35); } this.fade.style.opacity = Math.max(k, this.black).toFixed(3);
    if (D.open && t > D.T - D.open) this.dom.classList.add('open');
    // 카메라: 손에 든 듯한 미세한 흔들림 (숨 · 차 흔들림 · 폭발)
    const c = D.cam(t, this), w = c.sway ?? 0.006; this.shake *= Math.exp(-dt * 3.2);
    camera.position.copy(c.pos); camera.position.y += Math.sin(t * 1.7) * w * 0.8 + Math.sin(t * 11.3) * this.shake * 0.03; camera.position.x += Math.sin(t * 1.1 + 1) * w * 0.6 + Math.sin(t * 13.7) * this.shake * 0.02;
    camera.lookAt(c.look); camera.rotateX(Math.sin(t * 0.9) * w * 0.7 + Math.sin(t * 17) * this.shake * 0.02); camera.rotateY(Math.sin(t * 0.63 + 2) * w * 0.8); camera.rotateZ((c.roll || 0) + Math.sin(t * 0.8) * w * 0.4 + Math.sin(t * 15) * this.shake * 0.015);
    const fov = c.fov || 62; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = this.first ? fov : camera.fov + (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); } this.first = false;
    this.e.setFromQuaternion(camera.quaternion, 'YXZ'); player.yaw = this.e.y; player.pitch = this.e.x; camera.updateMatrixWorld();
    if (t >= D.T) this.finish(false);
  }
}
export { V, clamp };
