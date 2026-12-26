// 튜토리얼 공통: 끝냈는지 기억 · 위쪽 안내 카드 · 할 일 진행 · 길 안내 표시 · 시작/끝 화면
//   단계(step): { id, title, text(k), tasks: [{ t, n }], hl: 반짝일 버튼 id, at: [x, z] 갈 곳, spawn, enter(T), tick(dt, T), leave(T) }
//     T.done(i) 할 일 하나 끝 · T.add(i, n) 세기 · T.v[i] 지금 값. 할 일이 모두 끝나면 다음 단계로
//   기본 훈련: tutBasic.js · 급습 훈련: tutRaid.js
import * as THREE from 'three';

const KEY = 'cf_tut', $ = (id) => document.getElementById(id);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
export const tutDone = (k) => !!read()[k];
export const setTutDone = (k) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), [k]: 1 })); } catch (e) {} };

// 글 속 조작 표시: 키보드면 자판, 터치면 화면 버튼 이름
export const keyer = (touch) => {
  const k = (pc, tb) => touch ? `<b class="tKey">${tb ?? pc}</b>` : String(pc).split('+').map(x => `<kbd>${x}</kbd>`).join('');
  k.touch = touch; k.or = (pc, tb) => touch ? tb : pc; return k;
};

export class Tutorial {
  // c: { scene, camera, audio, hud, input, player, strike, mode: () => 'keyboard'|'touch'|'hybrid' }
  constructor(c) {
    this.c = c; this.on = false; this.steps = []; this.i = -1; this.wait = 0;
    const el = this.el = document.createElement('div'); el.id = 'tutCard'; el.hidden = true;
    el.innerHTML = '<div class="tcHead"><span class="tcN"></span><b class="tcT"></b><button type="button" class="tcSkip"></button></div><p class="tcTx"></p><ul class="tcDo"></ul><i class="tcBar"><u></u></i>';
    $('hud').append(el);
    this.ui = { n: el.querySelector('.tcN'), t: el.querySelector('.tcT'), tx: el.querySelector('.tcTx'), ul: el.querySelector('.tcDo'), skip: el.querySelector('.tcSkip'), bar: el.querySelector('.tcBar u') };
    this.ui.skip.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.skip(); });
    el.querySelector('.tcHead').addEventListener('pointerdown', () => { this.txT = 0; });   // 휴대폰: 접힌 글 다시 펴기
    const mk = this.mk = document.createElement('div'); mk.className = 'pvMk main'; mk.id = 'tutMk'; mk.hidden = true; mk.innerHTML = '<i></i><b></b><span></span>'; mk._b = mk.querySelector('b'); mk._s = mk.querySelector('span'); $('hud').insertBefore(mk, el);
    // 바닥 표시: 고리 + 옅은 빛기둥
    const g = this.ring = new THREE.Group(); g.visible = false; c.scene.add(g);
    const m = (o) => new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const r = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.92, 48), m(0.9)); r.rotation.x = -Math.PI / 2; r.position.y = 0.03;
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#fff'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64);
    const cm = m(0.3); cm.map = new THREE.CanvasTexture(cv); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 2.2, 32, 1, true), cm); col.position.y = 1.12; g.add(r, col); this.ringM = [r.material, cm];
  }
  get step() { return this.steps[this.i]; }
  // steps 시작. onEnd(finished): 모두 끝냈거나(true) 중간에 나감(false)
  //   from: 이어서 할 단계 id (새로고침했을 때)
  begin(kind, steps, onEnd, from = null) {
    const at = from ? steps.findIndex(s => s.id === from) : -1;
    this.kind = kind; this.steps = steps; this.onEnd = onEnd; this.on = true; this.i = at - 1 < -1 ? -1 : at - 1; this.tele = at > 0; this.t = 0;
    document.body.classList.add('tut'); this.el.hidden = false; this.next();
  }
  next() {
    this.step?.leave?.(this); this.hl(null); this.i++; this.wait = 0; this.stepT = 0; this.at(null);
    const s = this.step;
    if (!s) { this.close(); this.onEnd?.(true); return; }
    this.v = (s.tasks || []).map(() => 0); this.key = '';
    if (s.spawn) this.c.player.spawn = { y: 0, ...s.spawn };
    if (s.at) this.at(s.at, s.atName);
    s.enter?.(this); this.tele = false; this.draw(); this.el.classList.remove('in', 'ok'); void this.el.offsetWidth; this.el.classList.add('in'); this.c.audio.hudBlip?.(1);
  }
  skip() { if (!this.on || this.wait) return; this.step?.onSkip?.(this); this.tele = true; this.next(); }   // tele: 다음 단계 자리로 옮김 (훈련소)
  need(i) { return this.step?.tasks?.[i]?.n || 1; }
  add(i, n = 1) { if (this.wait || this.v[i] >= this.need(i)) return; this.v[i] = Math.min(this.need(i), this.v[i] + n); if (this.v[i] >= this.need(i)) { this.c.audio.hudBlip?.(2); this.dirty = true; } }
  done(i) { this.add(i, this.need(i)); }
  is(i) { return this.v[i] >= this.need(i); }
  // 갈 곳 표시
  at(p, name = '여기로') { this.pt = p ? [p[0], p[2] ?? 0, p[1]] : null; this.ring.visible = !!p; this.mk.hidden = !p; if (p) { this.ring.position.set(p[0], p[2] ?? 0, p[1]); this.mk._b.textContent = name; } }
  near(p, r = 1.3) { const q = this.c.player.position(); return Math.hypot(q.x - p[0], q.z - p[1]) < r; }
  hl(ids) { for (const e of document.querySelectorAll('.tutHl')) e.classList.remove('tutHl'); for (const id of [].concat(ids || [])) $(id)?.classList.add('tutHl'); }
  draw() {
    const s = this.step; if (!s) return;
    const mode = this.c.mode(), touch = mode === 'touch', k = keyer(touch), U = this.ui;
    U.n.textContent = `${this.i + 1} / ${this.steps.length}`; U.t.textContent = s.title;
    const tx = s.text ? s.text(k, this) : ''; if (U.tx._h !== tx) { U.tx._h = tx; U.tx.innerHTML = tx; this.txT = 0; }
    const li = (s.tasks || []).map((q, i) => { const n = this.need(i), ok = this.v[i] >= n; return `<li class="${ok ? 'ok' : ''}">${typeof q.t === 'function' ? q.t(k) : q.t}${n > 1 ? ` <em>${Math.floor(this.v[i])}/${n}</em>` : ''}</li>`; }).join('');
    if (U.ul._h !== li) { U.ul._h = li; U.ul.innerHTML = li; }
    const sk = s.next ? (touch ? s.next : `${s.next} · Enter`) : touch ? '건너뛰기' : '건너뛰기 · N'; if (U.skip.textContent !== sk) U.skip.textContent = sk; U.skip.classList.toggle('go', !!s.next);
    U.bar.style.width = `${((this.i + (this.wait ? 1 : 0)) / this.steps.length * 100).toFixed(1)}%`;
    this.hl(touch && !this.wait ? (typeof s.hl === 'function' ? s.hl(this) : s.hl) : null);
  }
  update(dt) {
    if (!this.on) return;
    const { input, player, strike } = this.c, s = this.step; this.t += dt; this.stepT += dt; if ((this.txT = (this.txT || 0) + dt) > 1.5 && this.c.weapons.adsAmount() > 0.6) this.txT = 99; this.el.classList.toggle('mini', this.txT > 11 && !s?.next);   // 휴대폰: 읽은 뒤 · 조준하면 할 일만 남김
    if (input.hit('KeyN') || (s.next && (input.hit('Enter') || input.hit('NumpadEnter')))) { this.skip(); return; }
    if (this.wait) { if ((this.wait -= dt) <= 0) this.next(); }
    else { s.tick?.(dt, this); if (s.tasks?.length && this.v.every((v, i) => v >= this.need(i))) { this.wait = s.hold ?? 1; this.el.classList.add('ok'); this.at(null); this.c.audio.objDone?.(); } }
    if (!this.on) return;
    if (this.pt) {
      if (this.near([this.pt[0], this.pt[2]], 1.9)) this.mk.hidden = true; else { this.mk.hidden = false; strike.placeMark(this.mk, [this.pt[0], this.pt[1] + 2.3, this.pt[2]]); }
      const w = 0.7 + 0.3 * Math.sin(this.t * 4); this.ringM[0].opacity = 0.9 * w; this.ringM[1].opacity = 0.3 * w;
    }
    this.drawT = (this.drawT || 0) - dt; if (this.drawT <= 0 || this.dirty) { this.drawT = 0.15; this.dirty = false; this.draw(); }
    void player;
  }
  close() { this.step?.leave?.(this); this.on = false; this.el.hidden = true; this.at(null); this.hl(null); document.body.classList.remove('tut'); }
  // 중간에 나감 (일시정지 → 로비로)
  quit() { if (!this.on) return; this.close(); this.onEnd?.(false); }
}

// 시작 · 끝 화면. btns: [{ t, primary, go(pointerType) }]
export function tutScreen({ tag, title, text, list = [], btns }) {
  const el = document.createElement('div'); el.className = 'screen tutScr'; let pt = 'mouse';
  el.innerHTML = `<div class="tsBox"><span class="tsTag">${tag}</span><h2>${title}</h2><p>${text}</p>${list.length ? `<ul>${list.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}<div class="tsBtn">${btns.map((b, i) => `<button type="button" class="btn${b.primary ? ' primary' : ''}" data-i="${i}">${b.t}</button>`).join('')}</div></div>`;
  const close = () => { removeEventListener('keydown', key, true); el.remove(); };
  const run = (b, p) => { close(); b.go?.(p); };
  const key = (e) => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); run(btns.find(b => b.primary) || btns[0], 'mouse'); } else if (e.code === 'Escape') e.stopPropagation(); };
  el.addEventListener('pointerdown', (e) => { pt = e.pointerType; });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) run(btns[+b.dataset.i], pt); });
  addEventListener('keydown', key, true); document.body.append(el);
  return { el, close };
}
