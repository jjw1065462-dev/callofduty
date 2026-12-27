// 보스 체력 막대 + 장갑 부위 그림: 성한 장갑(회색) · 금 간 장갑(노랑) · 깨진 자리(붉은 빛 = 아무 총이나 통함)
import { PART_IDS } from '../enemies/boss.js';

// 앞에서 본 모습 (보스의 왼쪽 = 화면 오른쪽) · 등딱지는 어깨 위로 보이는 둥근 테
const SHAPE = {
  back: 'M14 20C16 9 24 6 32 6s16 3 18 14l-5 1c-2-7-7-9-13-9s-11 2-13 9z',
  helm: 'M27 13h10l2 6-3 6h-8l-3-6z', chest: 'M20 26h24l2 9-6 8H24l-6-8z', waist: 'M24 45h16l2 8-5 4H27l-5-4z',
  shL: 'M47 22l9 3 3 9-9 3-3-8z', shR: 'M17 22l-9 3-3 9 9 3 3-8z', arL: 'M51 39l8-2 1 16-7 3z', arR: 'M13 39l-8-2-1 16 7 3z',
  thL: 'M33 58l9-3 3 13-9 3z', thR: 'M31 58l-9-3-3 13 9 3z', snL: 'M36 73l9-2 1 15H36z', snR: 'M28 73l-9-2-1 15h10z',
};
export class BossHud {
  constructor() {
    const el = this.el = document.createElement('div'); el.id = 'bossBar'; el.hidden = true;
    el.innerHTML = `<svg viewBox="0 0 64 88" aria-hidden="true">${['back', ...PART_IDS.filter(k => k !== 'back')].map(k => `<path data-k="${k}" d="${SHAPE[k]}"/>`).join('')}</svg><div><b>시타델 워커</b><span id="bbN"></span><i><u></u><s></s></i></div>`;
    document.getElementById('hud').appendChild(el);
    this.p = Object.fromEntries([...el.querySelectorAll('path')].map(q => [q.dataset.k, q])); this.u = el.querySelector('u'); this.g = el.querySelector('s'); this.n = el.querySelector('#bbN'); this.t = 0; this.key = ''; this.slow = 1;
  }
  update(dt, z) {
    const on = !!z && (z.alive || z.deadT < 3) && !(z.mode === 'attack' && z.alt === 'rise' && z.rig.stateT < 2);
    if (this.el.hidden === on) { this.el.hidden = !on; document.body.classList.toggle('bossOn', on); this.slow = 1; this.key = ''; }
    if (!on || (this.t -= dt) > 0) return; this.t = 0.1;
    const f = z.alive ? Math.max(0, z.hp / z.maxHp) : 0; this.slow = Math.max(f, this.slow - 0.02);
    const st = PART_IDS.map(k => { const P = z.pl[k]; return !P.on ? 3 : P.hp > P.max * 0.7 ? 0 : P.hp > P.max * 0.35 ? 1 : 2; }), key = st.join('') + Math.round(f * 500) + Math.round(this.slow * 500);
    if (key === this.key) return; this.key = key;
    PART_IDS.forEach((k, i) => { this.p[k].setAttribute('class', 'a' + st[i]); }); this.u.style.width = f * 100 + '%'; this.g.style.width = this.slow * 100 + '%';
    const left = st.filter(x => x < 3).length; this.n.textContent = left ? `남은 장갑 ${left}/${PART_IDS.length}` : '장갑 모두 파괴';
  }
}
