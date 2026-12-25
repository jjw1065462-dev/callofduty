// 부상 그림: 작은 사람 모양 — 다친 부위가 붉게, 심할수록 진하게 (급습에서만, 체력 옆)
import { PARTS, PART, LV_N } from '../modes/raidInjury.js';

const D = {   // 앞에서 본 몸 (보는 사람 기준이 아니라 대원 기준: 왼팔이 왼쪽)
  head: 'M20 2.5c4 0 6.4 2.9 6.4 6.8S23.8 17 20 17s-6.4-3.8-6.4-7.7S16 2.5 20 2.5z',
  torso: 'M12.6 19.5h14.8l1.3 3.5-1.5 13 .5 6.5H12.3l.5-6.5-1.5-13z',
  armL: 'M10.9 20.2l-1.1 4-2.3 9.5-1.5 11.3c-.3 2 2.7 2.6 3.2.6l2.3-10.3 1.2-6.3z',
  armR: 'M29.1 20.2l1.1 4 2.3 9.5 1.5 11.3c.3 2-2.7 2.6-3.2.6l-2.3-10.3-1.2-6.3z',
  legL: 'M12.2 44h7.2l-.7 13-.9 14.5h-4.3l-.9-14z',
  legR: 'M27.8 44h-7.2l.7 13 .9 14.5h4.3l.9-14z',
};
export class InjuryHud {
  constructor(inj) {
    this.inj = inj; this.key = '';
    const el = this.el = document.createElement('div'); el.id = 'injBody'; el.hidden = true;
    el.innerHTML = `<svg viewBox="4 1 32 72" aria-label="부상 부위">${PARTS.map(k => `<path data-p="${k}" d="${D[k]}"/>`).join('')}</svg>`;
    this.p = Object.fromEntries(PARTS.map(k => [k, el.querySelector(`[data-p=${k}]`)]));
    document.getElementById('vitals').append(el);
  }
  update() {
    const I = this.inj; if (this.el.hidden === I.on) this.el.hidden = !I.on;
    if (!I.on) { this.key = ''; return; }
    const key = PARTS.map(k => I.level(k)).join(''); if (key === this.key) return;
    const old = this.key; this.key = key;
    PARTS.forEach((k, i) => {
      const lv = +key[i], e = this.p[k]; e.setAttribute('class', 'lv' + lv);
      if (lv > +(old[i] || 0)) { e.style.animation = 'none'; void e.getBoundingClientRect(); e.style.animation = ''; }   // 새로 다친 부위는 한 번 깜빡임
    });
    this.el.title = PARTS.filter((k, i) => +key[i]).map(k => `${PART[k].n} ${LV_N[I.level(k)]}`).join(' · ') || '부상 없음';
  }
}
