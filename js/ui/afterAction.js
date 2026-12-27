// 판이 끝난 뒤 로비로 돌아가기 전 정산 화면: 경험치 → 레벨업 · 진급 → 보상 → 해방 전쟁 기여 → 매일 미션을 한 장씩 보여 줌
//   결과 창에서 나가는 단추(로비로 · 다시 · 다음 임무 …)를 누르면 먼저 이 화면을 거침. 보상은 이미 저장돼 있어 중간에 닫혀도 잃지 않음
import { levelOf, need, MAX_LV } from '../meta/progress.js';
import { CUR, missionText } from '../meta/economy.js';
import { insignia, lvLine } from './accountUI.js';
import { ICON } from './economyUI.js';
import { SAMPLE_ICON, RARE_ICON } from './hangarUI.js';
import { STATES } from '../meta/operations.js';
import { orderText, pc } from './warNews.js';

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => Math.round(n).toLocaleString();
const NAME = { ...CUR, samples: '샘플', rare: '희귀 샘플' }, ART = { ...ICON, samples: SAMPLE_ICON, rare: RARE_ICON };
const USE = { credits: '패스를 열 때 씀', coins: '스트라타젬 상점에서 씀', tokens: '패스 안의 보상을 살 때 씀', samples: '격납고에서 기체를 강화할 때 씀', rare: '격납고 마지막 Ⅳ단계 강화에 씀' };
const CHECK = '<svg viewBox="0 0 24 24"><path d="M4 12.5l5.5 5.5L20 7l-2.2-2.2-8.3 8.7-3.3-3.3z"/></svg>';

export class AfterAction {
  constructor({ audio }) {
    this.audio = audio; this.data = null; this.raf = 0;
    const el = this.el = document.createElement('div'); el.id = 'aar'; el.hidden = true; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="aaBox"><header><b></b><ol></ol><button type="button" class="aaSkip">건너뛰기</button></header><section></section><footer><button type="button" class="btn primary"></button></footer></div>';
    document.body.append(el);
    this.head = el.querySelector('header b'); this.dots = el.querySelector('ol'); this.body = el.querySelector('section'); this.btn = el.querySelector('footer button');
    this.btn.addEventListener('click', () => this.next());
    el.querySelector('.aaSkip').addEventListener('click', () => this.end());
    // 화면 아무 곳이나 누르면 움직임을 건너뛰고 결과를 바로 보임
    this.body.addEventListener('click', () => this.settle());
    addEventListener('keydown', (e) => {
      if (this.el.hidden) return;
      e.stopImmediatePropagation(); if (e.repeat) return;
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.next(); } else if (e.code === 'Escape') this.end();
    }, true);
  }
  get open() { return !this.el.hidden; }
  // d: { title, ok, res: account.award 결과 | null, lines: [[이름, 점수]], cur: { credits, coins, tokens, samples, rare } 얻은 양, have: 지금 가진 양, mis: [{ m, from }] 이번 판에 나아간 매일 미션 }
  set(d) { this.data = d; }
  get pending() { return !!this.data; }
  // 보여 준 뒤 then(). label: 마지막 단추 글자
  run(label, then) {
    const d = this.data; this.data = null; if (!d) { then(); return; }
    this.then = then; this.label = label;
    const up = d.res && d.res.after.lv > d.res.before.lv;
    this.pages = [d.res && (() => this.pXp(d)), up && (() => this.pUp(d)), Object.values(d.cur).some(n => n > 0) && (() => this.pCur(d)), d.war && (d.war.kind !== 'none' || d.war.mo) && (() => this.pWar(d)), d.mis.length && (() => this.pMis(d))].filter(Boolean);
    if (!this.pages.length) { then(); return; }
    this.head.textContent = d.title; this.el.classList.toggle('lose', !d.ok); this.el.hidden = false; this.i = -1; this.next(true);
  }
  next(first) {
    if (!first && this.finish) { this.settle(); return; }   // 움직이는 중이면 먼저 끝까지 채움
    if (++this.i >= this.pages.length) { this.end(); return; }
    this.dots.innerHTML = this.pages.map((_, k) => `<li class="${k === this.i ? 'on' : k < this.i ? 'done' : ''}"></li>`).join('');
    this.btn.textContent = this.i === this.pages.length - 1 ? this.label : '다음';
    this.pages[this.i](); this.body.classList.remove('in'); void this.body.offsetWidth; this.body.classList.add('in');
    this.audio.click?.(0, 1500);
  }
  settle() { this.finish?.(); }
  end() { cancelAnimationFrame(this.raf); this.finish = null; this.el.hidden = true; this.body.innerHTML = ''; const f = this.then; this.then = null; f?.(); }
  // dur 초 동안 draw(0~1). 누르면 바로 1
  play(dur, draw) {
    cancelAnimationFrame(this.raf); const t0 = performance.now();
    this.finish = () => { cancelAnimationFrame(this.raf); this.finish = null; draw(1); };
    const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 1000 / dur)); if (k >= 1) { this.finish?.(); return; } draw(k); this.raf = requestAnimationFrame(step); };
    draw(0); this.raf = requestAnimationFrame(step);
  }
  // 1. 경험치: 내역이 한 줄씩 → 합계가 올라가며 막대가 참
  pXp({ res, lines }) {
    const { before: B, after: A, gained } = res;
    this.body.innerHTML = `<div class="aaXp"><div class="aaRank"><i class="rkIns"></i><b></b><span></span></div><div class="aaSum"><small>얻은 경험치</small><strong>0</strong></div>
      <ul>${lines.map(l => `<li><span>${esc(l[0])}</span><em>${l[1] > 0 ? '+' : ''}${num(l[1])}</em></li>`).join('')}</ul><div class="aaBar"><i></i></div><p></p></div>`;
    const q = (s) => this.body.querySelector(s), li = [...this.body.querySelectorAll('li')], sum = q('.aaSum strong'), bar = q('.aaBar i'), p = q('p');
    const ins = q('.rkIns'), nm = q('.aaRank b'), lv = q('.aaRank span'); let rk = -1, said = -1;
    const at = (xp) => { const L = levelOf(xp); if (L.rank.idx !== rk) { rk = L.rank.idx; ins.innerHTML = insignia(rk); nm.textContent = L.rank.name; } lv.textContent = `레벨 ${L.lv}`; bar.style.width = L.frac * 100 + '%'; p.textContent = lvLine(L).replace(/^Lv \d+ · /, ''); };
    const n = lines.length, show = Math.min(0.55, n * 0.12);   // 앞부분은 내역, 뒷부분은 막대
    this.play(1.2 + n * 0.28, (k) => {
      const c = k >= 1 ? n : Math.min(n, Math.floor(k / show * n + 0.001)); li.forEach((e, i) => e.classList.toggle('on', i < c));
      if (c !== said) { if (c > said && c && k < 1) this.audio.click?.(0, 1700 + c * 90); said = c; }
      const s = k >= 1 ? 1 : Math.max(0, (k - show * 0.4) / (1 - show * 0.4)), e = 1 - Math.pow(1 - s, 2.4);
      sum.textContent = '+' + num(gained * e); at(B.xp + (A.xp - B.xp) * e);
    });
  }
  // 2. 레벨업 (계급이 바뀌면 진급)
  pUp({ res }) {
    const { before: B, after: A } = res, rank = A.rank.idx > B.rank.idx;
    this.body.innerHTML = `<div class="aaUp"><small>${rank ? '진급' : '레벨업'}</small><div class="aaIns">${rank ? `<i class="rkIns old">${insignia(B.rank.idx)}</i><s></s>` : ''}<i class="rkIns">${insignia(A.rank.idx)}</i></div>
      <strong><em>레벨</em><span>${B.lv}</span><s></s><b>${A.lv}</b></strong><h3>${rank ? `${B.rank.name}에서 ${A.rank.name}으로 진급`.replace(/([가-힣])으로 진급/, (m, c) => (((c.charCodeAt(0) - 0xac00) % 28) && ((c.charCodeAt(0) - 0xac00) % 28) !== 8 ? c + '으로 진급' : c + '로 진급')) : `레벨 ${A.lv} 달성`}</h3>
      <p>${A.lv >= MAX_LV ? '최고 레벨에 올랐습니다' : `다음 레벨까지 ${num(need(A.lv) - A.into)} XP`}</p></div>`;
    this.finish = null; this.audio.pickup?.();
  }
  // 3. 보상: 재화마다 얻은 양 · 가진 양
  pCur({ cur, have }) {
    const L = ['credits', 'coins', 'tokens', 'samples', 'rare'].filter(k => cur[k] > 0);
    this.body.innerHTML = `<h3 class="aaT">보상</h3><ul class="aaCur">${L.map(k => `<li class="${k}"><i>${ART[k]}</i><div><b>${NAME[k]}</b><small>${USE[k]}</small></div><strong>0</strong><span></span></li>`).join('')}</ul>`;
    const li = [...this.body.querySelectorAll('li')]; let said = 0;
    this.play(0.7 + L.length * 0.45, (k) => {
      const T = k * (0.7 + L.length * 0.45);
      L.forEach((key, i) => {
        const s = k >= 1 ? 1 : Math.min(1, Math.max(0, (T - i * 0.45) / 0.8)), e = 1 - Math.pow(1 - s, 3), n = cur[key];
        li[i].classList.toggle('on', s > 0); li[i].children[2].textContent = '+' + num(n * e); li[i].children[3].textContent = `보유 ${num(have[key] - n + n * e)}`;
        if (s > 0 && said <= i && k < 1) { said = i + 1; this.audio.click?.(0, 2100 + i * 160); }
      });
    });
  }
  // 4. 해방 전쟁: 이 주의 해방도가 내 임무만큼 오름 + 주요 명령
  pWar({ war: w }) {
    const def = w.kind === 'def', m = w.mo, end = w.held ? '방어 성공' : w.freed ? '해방!' : '';
    this.body.innerHTML = `<div class="aaWar">${w.kind === 'none' ? '' : `<small>${def ? '방어전' : '해방 전선'}</small><h3>${STATES[w.st].n}</h3><strong><b></b><em>+${pc(w.gain)}%</em></strong><span class="aaBar"><i></i><u></u></span><p class="aaEnd"></p>`}
      ${m ? `<div class="aaOrd"><small>${w.moDone ? '주요 명령 완수' : '주요 명령'}</small><b>${orderText(m)}</b>${m.k === 'lib' ? '' : `<span>${num(m.n - m.up)} → ${num(m.n)} / ${num(m.g)}</span>`}</div>` : ''}${w.sent ? '' : '<p class="aaNote">게스트 기록은 전선에 바로 반영되지 않습니다. 7일 안에 계정을 만들면 반영됩니다.</p>'}</div>`;
    if (w.kind === 'none') { this.finish = null; return; }
    const q = (s) => this.body.querySelector(s), n = q('strong b'), bar = q('.aaBar i'), add = q('.aaBar u'), e2 = q('.aaEnd'); bar.style.width = w.before + '%'; add.style.left = w.before + '%';
    this.play(1.4, (k) => {
      const e = 1 - Math.pow(1 - k, 3), v = w.before + w.gain * e; n.textContent = `${pc(v)}%`; add.style.width = (v - w.before) + '%';
      if (k >= 1) { e2.textContent = end; if (end) this.audio.pickup?.(); }
    });
  }
  // 5. 매일 미션: 이번 판에 나아간 만큼 막대가 참
  pMis({ mis }) {
    this.body.innerHTML = `<h3 class="aaT">매일 미션</h3><ul class="aaMis">${mis.map(({ m }) => `<li><b>${esc(missionText(m))}</b><em><i>${ICON.tokens}</i>+${m.tok}</em><small></small><span class="aaBar"><i></i></span></li>`).join('')}</ul>`;
    const li = [...this.body.querySelectorAll('li')]; let rang = false;
    this.play(1.1, (k) => {
      const e = 1 - Math.pow(1 - k, 3);
      mis.forEach(({ m, from }, i) => {
        const v = from + (m.n - from) * e, done = m.done && k >= 1; li[i].classList.toggle('done', done);
        li[i].querySelector('small').innerHTML = done ? `${CHECK}완료` : `${num(v)} / ${num(m.goal)}`; li[i].querySelector('.aaBar i').style.width = v / m.goal * 100 + '%';
      });
      if (k >= 1 && !rang && mis.some(x => x.m.done)) { rang = true; this.audio.pickup?.(); }
    });
  }
}
