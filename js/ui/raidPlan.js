// 급습 작전 (R3): 작전 지도(층별 평면도 · 진입구) · 브리핑 · 장비 고르기 → 진입 / 결과 화면
//   평면도는 맵이 만든 벽 기록(level.raid.plan) · 방 · 문짝에서 그림 — 맵을 바꾸면 지도도 따라 바뀜
//   정찰로 아는 것만: 방 이름 · 전등 꺼진 방 · 바깥문 잠김 · 인질이 있는 층 · 사람 수와 성향 비율 (자리는 모름)
import { PTS, FOE0, RAID_HP, CLEAR_T } from '../modes/raidRules.js';
import { RAID_MAPS } from '../world/raidMaps.js';
import { SQUAD, tagOf } from '../net/net.js';

const $ = (id) => document.getElementById(id);
const CODE_A = ['IRON', 'SILENT', 'GREY', 'NORTH', 'GLASS', 'COLD', 'STEEL', 'QUIET', 'LOW', 'BRASS', 'PALE', 'DEEP'];
const CODE_B = ['LATCH', 'LEDGER', 'ANCHOR', 'KEY', 'LANTERN', 'WARDEN', 'HINGE', 'TALLY', 'BOLT', 'MARGIN', 'VAULT', 'HARBOR'];
export const opName = (seed) => { const s = Math.abs(seed | 0); return `${CODE_A[s % CODE_A.length]} ${CODE_B[Math.floor(s / 7) % CODE_B.length]}`; };

// 방탄: 무거울수록 단단하고 느림
export const ARMOR_KIT = {
  light: { name: '가벼움', desc: '방탄 60% · 이동 +6%', armor: 0.6, speed: 1.06 },
  mid: { name: '보통', desc: '방탄 100%', armor: 1, speed: 1 },
  heavy: { name: '무거움', desc: '방탄 150% · 이동 −10%', armor: 1.5, speed: 0.9 },
};
// 무기는 정해져 있음: 소음기 돌격소총 + 소음 권총. 방패를 들면 소총을 두고 감
export const SHIELD_KIT = {
  off: { name: '방패 없이', desc: '소음기 소총 + 소음 권총' },
  on: { name: '진압 방패', desc: '소음 권총만 · 앞의 권총탄을 막음 · 느려짐' },
};
const GRADE_NAME = { S: '완벽한 진압', A: '모범적인 작전', B: '무난한 작전', C: '아쉬운 작전', D: '규정 위반이 많음', F: '작전 실패' };
export const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const KEY = 'cf.raidKit';

export class RaidPlan {
  // o: { level, audio }
  constructor(o) {
    this.o = o; this.R = o.level.raid; this.g = this.R.cfg.g; this.fl = this.R.cfg.fl; this.f = this.g; this.kit = null; this.cb = null;
    try { this.kit = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    this.kit = { entry: 'front', armor: 'mid', shield: 'off', ...(this.kit || {}) };
    const el = document.createElement('div'); el.id = 'raidPlan'; el.className = 'screen'; el.hidden = true;
    el.innerHTML = `<div class="rpWrap">
      <header class="rpHead"><div><div class="rpKick">TF-09 · 현장 진압 브리핑</div><h2 id="rpTitle"></h2><div class="rpSub">${this.R.info.name} · ${this.R.info.loc} · ${this.R.info.sub} · ${this.R.info.size}</div></div><div class="rpBest" id="rpBest"></div></header>
      <div class="rpMaps" id="rpMaps">${RAID_MAPS.map((m, i) => `<button data-m="${m.id}"${m.id === this.R.id ? ' class="on"' : ''}><b>${i + 1} ${m.name}</b><small>${m.co ? '<i>협동 권장</i>' : m.level}</small></button>`).join('')}</div>
      <div class="rpBody">
        <div class="rpMap"><div class="rpTabs" id="rpTabs"></div><div class="rpCvBox"><canvas id="rpCv"></canvas></div>
          <div class="rpLegend"><span><i class="lw"></i>나무 문</span><span><i class="lm"></i>철문</span><span><i class="lg"></i>유리문</span><span><i class="lk"></i>잠긴 문</span><span><i class="ld"></i>전등 꺼짐</span><span><i class="le"></i>진입구</span></div></div>
        <div class="rpSide" id="rpSide"></div>
      </div>
      <div class="rpCrew" id="rpCrew" hidden></div>
      <footer class="rpFoot"><button class="btn" id="rpLobby">로비로</button><span class="rpHint" id="rpHint"></span><button class="btn primary" id="rpGo">진입</button></footer>
    </div>`;
    document.body.appendChild(el); this.el = el; this.cv = $('rpCv');
    $('rpTabs').innerHTML = this.fl.map((t, i) => `<button data-f="${i}">${t}<em hidden>인질?</em></button>`).join('');
    $('rpTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; this.f = +b.dataset.f; this.tabs(); this.draw(); o.audio?.hudBlip?.(1); });
    $('rpMaps').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b || b.dataset.m === this.R.id) return; o.audio?.hudBlip?.(1); this.cb?.map?.(b.dataset.m); });
    $('rpSide').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (!b || b.disabled) return;
      this.kit[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'entry') { this.f = this.g; this.tabs(); }
      this.save(); this.side(); this.draw(); o.audio?.hudBlip?.(1); this.cb?.change?.(this.kit);
    });
    this.cv.addEventListener('click', (e) => {
      if (this.f !== this.g) return;
      const r = this.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      for (const E of this.R.entries) { const p = this.w2c(E.x, E.z); if (Math.hypot(p[0] - x, p[1] - y) < 22) { this.kit.entry = E.id; this.save(); this.side(); this.draw(); o.audio?.hudBlip?.(1); this.cb?.change?.(this.kit); } }
    });
    $('rpGo').addEventListener('click', (e) => { if (!this.el.hidden) this.cb?.go(this.kit, e.pointerType || null); });
    $('rpLobby').addEventListener('click', () => { if (!this.el.hidden) this.cb?.lobby(); });
    addEventListener('keydown', (e) => { if (!this.el.hidden && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); this.cb?.go(this.kit, 'mouse'); } });
    addEventListener('resize', () => { if (!this.el.hidden) this.draw(); });
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ entry: this.kit.entry, armor: this.kit.armor, shield: this.kit.shield })); } catch (e) {} }

  // info: { seed, intel, stims, best, touch, mp: { host, run(이미 진입함), slot } }
  open(info, cb) {
    this.info = info; this.cb = cb; this.crewL = []; const mp = info.mp;
    $('rpMaps').hidden = !!mp; $('rpCrew').hidden = !mp; $('rpCrew').innerHTML = ''; $('rpLobby').textContent = mp ? '방으로' : '로비로'; $('rpGo').classList.remove('wait');
    if (!SHIELD_KIT[this.kit.shield]) this.kit.shield = 'off';
    if (!this.R.entries.some(E => E.id === this.kit.entry)) this.kit.entry = this.R.entries[0].id;
    $('rpTitle').textContent = `작전 ${opName(info.seed)}`;
    const b = info.best; $('rpBest').innerHTML = b ? `최고 기록<b class="g${b.grade}">${b.grade}</b><span>${b.total}점 · ${fmtT(b.time)}</span>` : '<span>첫 진압</span>';
    $('rpHint').textContent = info.touch ? '진입구는 지도에서 눌러도 고를 수 있습니다' : '진입구는 지도에서 눌러도 고를 수 있습니다 · Enter 진입';
    if (mp) $('rpHint').textContent = mp.run ? '분대가 이미 들어가 있습니다' : mp.host ? '진입을 누르면 모두 함께 들어갑니다' : '방장이 진입을 누르면 함께 들어갑니다';
    this.goText(); this.f = this.g; this.el.hidden = false; this.tabs(); this.side();
    requestAnimationFrame(() => this.draw());
  }
  close() { this.el.hidden = true; this.cb = null; }
  // 같이 하기: 분대원이 고른 것 [{ slot, name, e 진입구, a 방탄, s 방패, r 준비, me }]
  crew(L) {
    if (this.el.hidden || !this.info?.mp) return; this.crewL = L;
    const en = (id) => this.R.entries.find(E => E.id === id)?.name || '고르는 중', esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    $('rpCrew').innerHTML = L.map(m => `<div class="${m.r ? 'ok' : ''}${m.me ? ' me' : ''}"><i style="background:${SQUAD[m.slot % SQUAD.length].css}"></i><b>${esc(tagOf(m.name, m.slot))}</b><em>${esc(m.name)}</em><span>${m.e ? `${en(m.e)} · ${m.s === 'on' ? '방패' : '소총'} · 방탄 ${(ARMOR_KIT[m.a] || ARMOR_KIT.mid).name}` : '불러오는 중…'}</span><u>${m.slot === 0 ? '방장' : m.r ? '준비됨' : '준비 중'}</u></div>`).join('');
    this.goText(); this.draw();
  }
  goText() {
    const b = $('rpGo'), mp = this.info?.mp; if (!mp || mp.run) { b.textContent = '진입'; return; }
    const G = this.crewL.filter(m => m.slot), me = this.crewL.find(m => m.me);
    b.textContent = mp.host ? (G.length ? `진입 · 준비 ${G.filter(m => m.r).length}/${G.length}` : '진입') : me?.r ? '준비 취소' : '준비'; b.classList.toggle('wait', !mp.host && !!me?.r);
  }

  tabs() {
    const hf = this.info?.intel.hosF;
    [...$('rpTabs').children].forEach((b, i) => { b.classList.toggle('on', i === this.f); b.querySelector('em').hidden = i !== hf; });
  }
  side() {
    const I = this.info.intel, K = this.kit;
    const chip = (k, v, label, sub = '') => `<button class="rpChip${K[k] === v ? ' on' : ''}" data-k="${k}" data-v="${v}"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
    const tr = I.traits, tn = Math.max(1, tr.coward + tr.normal + tr.fanatic), ps = { c: Math.floor(tr.coward / tn * 10) * 10, n: Math.floor(tr.normal / tn * 10) * 10, f: Math.floor(tr.fanatic / tn * 10) * 10 };
    // 10% 단위로 어림하되 합이 100이 되게 (나머지가 큰 쪽부터 올림)
    for (const [k] of [['c', tr.coward], ['n', tr.normal], ['f', tr.fanatic]].map(([k, n]) => [k, n / tn * 100 - ps[k]]).sort((a, b) => b[1] - a[1])) if (tr.coward + tr.normal + tr.fanatic && ps.c + ps.n + ps.f < 100) ps[k] += 10;
    const C = this.R.cfg, E0 = { ...FOE0, ...(C.foe || {}) }, pr = C.plain == null ? 0.6 : C.plain / ((I.n.sus[0] + I.n.sus[1]) / 2);
    const plainT = pr >= 0.45 ? '용의자 절반 이상은 사복' : pr >= 0.32 ? '용의자 셋 중 한 명쯤은 사복' : '용의자 몇 명은 사복', gunT = E0.pistol >= 0.5 ? '용의자 절반쯤은 권총(방패로 막힘), 나머지는 소총(방패를 뚫음)' : E0.pistol >= 0.36 ? '용의자 열 명 중 넷쯤은 권총(방패로 막힘), 나머지는 소총(방패를 뚫음)' : '<b>대부분 소총</b> — 방패를 뚫음. 권총은 넷 중 한 명쯤';
    const ent = this.R.entries.map(E => {
      const lk = I.locks[E.id];
      return `<button class="rpEnt${K.entry === E.id ? ' on' : ''}" data-k="entry" data-v="${E.id}"><b>${E.name}</b><em class="${lk ? 'lk' : 'op'}">${E.open ? '문 없음' : lk ? '잠김 · 램으로 부숨' : '잠기지 않음'}</em><small>${E.desc}</small></button>`;
    }).join('');
    $('rpSide').innerHTML = `
      <section><h4>상황</h4><p>${this.R.info.story} 인질은 ${I.hos}명입니다. 먼저 외치고, 따르지 않으면 제압하세요.</p>${this.R.info.co ? `<p class="rpCo"><b>협동 권장</b> 아주 넓고 용의자가 ${I.n.sus[0]}명이 넘습니다. ${this.info.mp ? '흩어지지 말고 둘씩 짝지어 층을 하나씩 비우세요.' : '혼자서도 들어갈 수 있지만 2~4명에게 맞춘 난이도입니다.'}</p>` : ''}</section>
      <section><h4>목표</h4><ul class="rpObj">
        <li><b>용의자 ${I.n.sus.join('~')}명</b>쯤 제압 <i>체포 ${PTS.arrest}점 · 정당한 사살 ${PTS.down}점</i></li>
        <li><b>민간인 ${I.n.civ.join('~')}명</b>쯤 수갑으로 안전 확보</li>
        ${I.kid ? `<li><b>어린이 ${I.n.kids.join('~')}명</b> 일으켜 세워 구조 <i>앉아 있는 어린이를 보고 길게 누른 뒤 보고 · 수갑은 채우지 않음</i></li>` : ''}
        <li><b>인질 ${I.hos}명</b> 풀어 주기 <i>${this.fl[I.hosF]}으로 추정 · 죽으면 작전 실패</i></li>
        <li>모든 사람 <b>보고</b> · 떨어진 <b>무기 회수</b> <i>하나에 5점 · 다 확보하면 ${this.R.cfg.clearT || CLEAR_T}초 여유</i></li></ul></section>
      <section><h4>교전 규칙</h4><ul class="rpObj">
        <li><b>처음 한 번 외치기</b> <i>따르면 수갑, 안 따르면 그때부터 사살해도 정당</i></li>
        <li><b>적이 한 번이라도 발포하면</b> 모든 용의자 사살 가능 <i>빗나가도 · 항복했거나 중상이어도 · 수갑 찬 사람만 제외</i></li>
        <li><b>쏴도 됨</b>: 경고에 불응 · 총을 집으러 감 · 숨긴 무기를 꺼냄</li>
        <li><b>쏘면 감점</b>: 수갑 찬 용의자 · 민간인 <i>적이 아직 안 쐈다면 경고 전 · 항복 · 비무장 · 중상도</i></li>
        ${I.kid ? '<li><b>어린이 사격 금지</b>: 다치지는 않지만 연달아 쏘면 <b>작전 실격</b></li>' : ''}
        <li><b>S 등급</b>: 부당 사격이 없어야 함</li></ul></section>
      <section><h4>위협 · 성향</h4><div class="rpBar"><span class="c" style="width:${tr.coward / tn * 100}%"></span><span class="n" style="width:${tr.normal / tn * 100}%"></span><span class="f" style="width:${tr.fanatic / tn * 100}%"></span></div>
        <div class="rpBarL"><span class="c">겁쟁이 약 ${ps.c}%</span><span class="n">보통 약 ${ps.n}%</span><span class="f">광신 약 ${ps.f}%</span></div>
        <p class="rpNote">겁쟁이는 대개 한 번에 따르고 광신은 거의 안 따름. 섬광탄 · 문 부수기 직후에 외치면 더 잘 따름. 광신은 거짓 항복이 잦고 권총이나 칼을 숨기기도 함 — 등을 보이지 말고 바로 수갑. 몇 명은 방을 옮겨 다니고, 소리를 들으면 확인하러 오거나 숨어서 문을 겨눕니다. 놓친 용의자는 다른 문으로 돌아오기도 합니다.</p></section>
      <section><h4>정찰 정보</h4><ul class="rpIntel"><li>전등이 꺼진 방 ${I.dark}곳 (지도에 빗금) — 손전등 T</li><li>건물 안 문 일부는 잠겨 있음 — 배터링 램으로 부숨 (소리 큼)</li><li>수갑 ${I.cuffs}개 · 섬광탄 ${I.flash ?? 1}개</li><li><b>${plainT}</b> — 차림으로는 민간인과 구분이 안 됩니다. 무기와 손을 보세요 (권총을 숨긴 사람도 있음)</li><li>${gunT}</li><li>맞은 부위가 다칩니다: 팔 = 재장전 · 반동, 다리 = 이동 · 점프. 주사기로 나음</li><li>조끼를 입은 용의자는 몸통이 방탄 — 권총탄은 절반만 듦. 머리나 팔다리를 노릴 것</li><li>체력 ${RAID_HP} · 치료 주사기 ${this.info.stims}개 — 몇 발이면 쓰러짐</li></ul></section>
      <section><h4>진입구</h4><div class="rpEnts">${ent}</div></section>
      <section><h4>장비</h4>
        <div class="rpRow"><span>무기</span>${Object.entries(SHIELD_KIT).map(([k, a]) => chip('shield', k, a.name, a.desc)).join('')}</div>
        <div class="rpRow"><span>방탄</span>${Object.entries(ARMOR_KIT).map(([k, a]) => chip('armor', k, a.name, a.desc)).join('')}</div></section>`;
  }

  // ───── 평면도 ─────
  // 보이는 범위: 건물(32 x 22m) + 둘레 진입구
  w2c(x, z) { const v = this.view; return [v.ox + (x - v.x0) * v.s, v.oy + (z - v.z0) * v.s]; }
  draw() {
    const cv = this.cv, box = cv.parentElement, W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const C = this.R.cfg, pd = C.planPad || [3, 6.5, 6.8, 6.6], X0 = C.x0 - pd[0], X1 = C.x1 + pd[1], Z0 = C.z0 - pd[2], Z1 = C.z1 + pd[3], g = this.g, top = C.floors.length - 1;
    const s = Math.min(W / (X1 - X0), H / (Z1 - Z0));
    this.view = { x0: X0, z0: Z0, s, ox: (W - (X1 - X0) * s) / 2, oy: (H - (Z1 - Z0) * s) / 2 };
    const P = (x, z) => this.w2c(x, z), f = this.f, yF = C.floors[f];
    // 바탕: 청사진 격자
    c.fillStyle = '#0b1217'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(120,170,200,.07)'; c.lineWidth = 1;
    for (let x = Math.ceil(X0); x <= X1; x++) { const p = P(x, 0)[0]; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, H); c.stroke(); }
    for (let z = Math.ceil(Z0); z <= Z1; z++) { const p = P(0, z)[1]; c.beginPath(); c.moveTo(0, p); c.lineTo(W, p); c.stroke(); }
    // 바깥 (1층만: 주차장 · 하역장 앞)
    if (f === g) {
      c.fillStyle = 'rgba(160,170,175,.06)'; const a = P(X0, C.z1 + 0.3), b = P(X1, Z1); c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
      c.fillStyle = 'rgba(200,200,200,.35)'; c.font = `600 ${Math.max(9, s * 0.55)}px system-ui, sans-serif`; c.textAlign = 'left'; c.fillText(C.yardLabel || '주차장', P(X0 + 0.5, 0)[0], P(0, Z1 - 0.8)[1]);
    }
    // 방 (꺼진 방은 빗금)
    const rooms = this.R.rooms.filter(r => r.f === f);
    for (const r of rooms) {
      const a = P(r.x0, r.z0), b = P(r.x1, r.z1);
      c.fillStyle = /복도/.test(r.name) ? 'rgba(130,160,180,.10)' : 'rgba(150,185,205,.16)'; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
      if (r.dark) {
        c.save(); c.beginPath(); c.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); c.clip();
        c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
        c.strokeStyle = 'rgba(110,130,150,.28)'; c.lineWidth = 1;
        for (let k = a[0] - (b[1] - a[1]); k < b[0]; k += 7) { c.beginPath(); c.moveTo(k, b[1]); c.lineTo(k + (b[1] - a[1]), a[1]); c.stroke(); }
        c.restore();
      }
    }
    // 계단
    for (const S of C.stairs || []) {
      const zA = Math.min(S.door, S.back), zB = Math.max(S.door, S.back), a = P(S.x0, zA), b = P(S.x1, zB), sw = (S.x1 - S.x0 - 0.2) / 2;
      c.fillStyle = 'rgba(70,90,105,.35)'; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
      c.strokeStyle = 'rgba(190,210,225,.35)'; c.lineWidth = 1;
      for (const [x0, x1] of [[S.x0 + 0.1, S.x0 + sw], [S.x1 - sw, S.x1 - 0.1]]) for (let z = Math.min(S.land, S.run); z <= Math.max(S.land, S.run) + 0.01; z += 0.34) { const p = P(x0, z), q = P(x1, z); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], p[1]); c.stroke(); }
      c.fillStyle = 'rgba(220,230,240,.7)'; c.font = `700 ${Math.max(9, s * 0.5)}px system-ui, sans-serif`; c.textAlign = 'center';
      c.fillText(f === top ? '계단 ↓' : f === 0 ? '계단 ↑' : '계단 ↑↓', (a[0] + b[0]) / 2, P(0, (S.back + S.land) / 2)[1] + 3);
    }
    // 바깥 계단
    for (const M of this.R.marks) {
      if (C.zones && f !== g && f !== g + 1) continue;
      const a = P(M.x0, M.z0), b = P(M.x1, M.z1); c.fillStyle = 'rgba(70,90,105,.35)'; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); c.strokeStyle = 'rgba(190,210,225,.4)'; c.lineWidth = 1;
      for (let x = M.x0; x <= M.x1 + 0.01; x += 0.4) { const p = P(x, M.z0), q = P(x, M.z1); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
      c.fillStyle = 'rgba(220,230,240,.7)'; c.font = `700 ${Math.max(9, s * 0.5)}px system-ui, sans-serif`; c.textAlign = 'center'; if (!M.raw || s > 9) c.fillText(M.up > 0 ? '2층 →' : '← 2층', (a[0] + b[0]) / 2, M.raw ? b[1] + Math.max(9, s * 0.5) + 2 : a[1] - 6);
    }
    // 벽: 문 · 통로는 비우고 창은 얇은 파란 선
    for (const w of this.R.plan) {
      if (Math.abs(w.y - yF) > 0.1) continue;
      const alongX = w.az === w.bz, len = alongX ? w.bx - w.ax : w.bz - w.az, at = (t) => alongX ? P(w.ax + t, w.az) : P(w.ax, w.az + t);
      const ext = w.th > 0.2, lw = Math.max(ext ? 3 : 1.8, w.th * s * 0.9);
      const seg = (t0, t1, col, wd) => { if (t1 - t0 < 0.01) return; const p = at(t0), q = at(t1); c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); };
      c.lineCap = 'butt';
      let t = 0;
      for (const [o0, o1, kind] of [...w.ops].sort((a, b) => a[0] - b[0])) {
        seg(t, o0, '#d6e2ea', lw);
        if (kind === 'win') { seg(o0, o1, 'rgba(110,190,235,.9)', Math.max(1.2, lw * 0.35)); }
        t = o1;
      }
      seg(t, len, '#d6e2ea', lw);
    }
    // 문짝 (닫힌 자리) · 바깥문 잠김 표시
    const DC = { wood: '#c99a5b', metal: '#9aa6af', glass: '#6fd0f0' };
    for (const d of this.R.doors.list) {
      if (this.R.floorOf(d.y + 0.1) !== f) continue;
      const p = P(d.hx, d.hz), q = P(d.hx + d.ux * d.w, d.hz + d.uz * d.w);
      c.strokeStyle = DC[d.mat] || DC.wood; c.lineWidth = Math.max(2.4, s * 0.16); c.lineCap = 'round';
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
      if (d.ext && d.locked) { c.fillStyle = '#e0604c'; c.beginPath(); c.arc((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.max(3, s * 0.18), 0, 7); c.fill(); }
    }
    // 방 이름
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const r of rooms) {
      const m = P((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2), wpx = (r.x1 - r.x0) * s;
      const fs = Math.max(7, Math.min(13, s * 0.62, wpx / Math.max(3, r.name.length) * 0.95)), sm = (r.z1 - r.z0) * s < 26 || wpx < 34;   // 아주 작은 방은 이름만 작게
      c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = r.dark ? 'rgba(200,210,220,.55)' : 'rgba(225,235,242,.88)';
      let nm = r.name; if (c.measureText(nm).width > wpx - 3) nm = nm.split(' ').pop();   // 좁으면 '101호 욕실' → '욕실'
      if (c.measureText(nm).width <= wpx) c.fillText(nm, m[0], m[1] - (r.dark && !sm ? fs * 0.5 : 0));
      if (r.dark && !sm) { c.font = `600 ${fs * 0.8}px system-ui, sans-serif`; c.fillStyle = 'rgba(240,180,41,.75)'; c.fillText('전등 꺼짐', m[0], m[1] + fs * 0.65); }
    }
    for (const r of this.R.rooms) if (r.up && f > r.f && f <= r.f + r.up) { const m = P((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2); c.font = `700 ${Math.max(8, Math.min(12, s * 0.7))}px system-ui, sans-serif`; c.fillStyle = 'rgba(170,190,205,.6)'; c.fillText(`${r.name} 위 (트임)`, m[0], m[1]); }   // 두 층 높이 방
    // 진입구 (지상층) · 이름이 겹치면 고른 진입구만 (나머지는 번호로, 이름은 옆 목록에)
    const lbl = []; if (f === g) for (const E of [...this.R.entries].sort((a, b) => (b.id === this.kit.entry) - (a.id === this.kit.entry))) {
      const on = E.id === this.kit.entry, p = P(E.x, E.z), q = P(E.dx, E.dz); p[1] = Math.max(15, Math.min(H - 15, p[1]));   // 작은 화면: 동그라미가 지도 밖으로 안 잘리게
      c.strokeStyle = on ? '#f0b429' : 'rgba(240,180,41,.45)'; c.lineWidth = on ? 2.5 : 1.5; c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); c.setLineDash([]);
      const ang = Math.atan2(q[1] - p[1], q[0] - p[0]), ah = 8;
      c.fillStyle = on ? '#f0b429' : 'rgba(240,180,41,.55)';
      c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0] - Math.cos(ang - 0.45) * ah, q[1] - Math.sin(ang - 0.45) * ah); c.lineTo(q[0] - Math.cos(ang + 0.45) * ah, q[1] - Math.sin(ang + 0.45) * ah); c.fill();
      c.beginPath(); c.arc(p[0], p[1], on ? 12 : 9, 0, 7); c.fillStyle = on ? '#f0b429' : 'rgba(20,24,28,.9)'; c.fill();
      c.lineWidth = 2; c.strokeStyle = '#f0b429'; c.stroke();
      c.fillStyle = on ? '#14110a' : '#f0b429'; c.font = `900 ${on ? 12 : 10}px system-ui, sans-serif`; c.fillText(String(this.R.entries.indexOf(E) + 1), p[0], p[1] + 0.5);
      c.font = `800 12px system-ui, sans-serif`; c.fillStyle = on ? '#f0b429' : 'rgba(240,200,120,.8)';
      const hw = c.measureText(E.name).width / 2 + 4;   // 이름이 지도 옆으로 안 잘리게
      const side = (E.dz < C.z0 + 0.1 || p[1] + 28 > H) && Math.abs(E.dx - E.x) < 1;   // 하역장: 동그라미 오른쪽 (아래 자리가 없을 때도) · 비상계단: 바로 위 옆문 이름과 안 겹치게 아래에
      const lx = side ? p[0] + 16 + hw : Math.max(hw, Math.min(W - hw, p[0])), ly = side ? p[1] : E.up || E.dz > C.z1 - 0.1 ? p[1] + 22 : p[1] - 20;
      if (on || lbl.every(q => Math.abs(q[0] - lx) > q[2] + hw || Math.abs(q[1] - ly) > 14)) { const col = c.fillStyle; c.fillStyle = 'rgba(9,14,20,.82)'; c.fillRect(lx - hw, ly - 8, hw * 2, 16); c.fillStyle = col; c.fillText(E.name, lx, ly); lbl.push([lx, ly, hw]); }
      lbl.push([p[0], p[1], 12]);
    }
    // 같이 하기: 분대원이 고른 진입구 (분대 색 점)
    if (f === g && this.crewL?.length) for (const E of this.R.entries) {
      const L = this.crewL.filter(m => m.e === E.id), p = P(E.x, E.z); p[1] = Math.max(15, Math.min(H - 15, p[1])); c.textAlign = 'center'; c.textBaseline = 'middle';
      L.forEach((m, i) => { const a = (i - (L.length - 1) / 2) * 0.75 + (p[0] > W / 2 ? 0 : Math.PI), x = p[0] + Math.cos(a) * 21, y = p[1] + Math.sin(a) * 21; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fillStyle = SQUAD[m.slot % SQUAD.length].css; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#0b1217'; c.stroke(); c.fillStyle = '#0b1217'; c.font = '900 10px system-ui, sans-serif'; c.fillText(String(m.slot + 1), x, y + 0.5); });
    }
    // 나침반 · 층 이름
    c.textAlign = 'left'; c.fillStyle = 'rgba(220,230,240,.8)'; c.font = '800 13px system-ui, sans-serif';
    if (H > 260) c.fillText(this.fl[f] + (this.info?.intel.hosF === f ? ' · 인질 추정 층' : ''), 10, 16);   // 낮은 화면(폰)은 진입구 표시와 겹침 → 위 층 단추로 충분
    c.textAlign = 'right'; c.fillText('N ↑', W - 10, 16);
  }
}

// ───── 결과 화면 (캠페인 결과 화면 틀을 같이 씀) ─────
// r: { ok, why, s(score), time, kills, heads, shots, hits, acc, arrested, killed, safe, civN, bad, best(이전 최고), isNew }
export function showRaidResult(r) {
  const s = r.s;
  $('resKicker').textContent = `현장 진압 ${r.name} · 결과 보고`;
  $('resTitle').textContent = r.ok ? '건물 확보' : `${r.dq ? '실격' : '작전 실패'} — ${r.why}`;
  const st = document.querySelector('#result .dbStamp'); st.textContent = r.ok ? '작전 성공' : r.dq ? '실격' : '작전 실패'; st.classList.toggle('fail', !r.ok);
  $('resMedal').innerHTML = `<div class="rrGrade g${s.grade}">${s.grade}</div>`;
  $('resMedalName').innerHTML = `<b>${r.dq ? '실격' : s.total + '점'}</b><span>${r.ok ? GRADE_NAME[s.grade] : r.dq ? '어린이를 쏘는 것은 금지됩니다' : '실패하면 점수와 관계없이 F'}</span>`;
  const evs = s.events.length ? s.events.map(e => `<li class="no"><i></i><span>${e.label} · ${fmtT(e.t)}</span><em class="bad">${e.pts}</em></li>`).join('') : '<li class="ok"><i></i><span>부당한 무력 사용 없음</span><em class="gold">0</em></li>';
  $('resCrit').innerHTML = s.lines.map(([l, v]) => `<li class="${v > 0 ? 'ok' : 'no'}"><i></i><span>${l}</span><em class="silver">+${v}</em></li>`).join('') + evs
    + `<li class="sum"><i></i><span>임무 점수 ${s.base} (${s.earned}/${s.max}) · 감점 ${s.pen}${s.noS ? ' · ' + s.noS : ''}</span><em class="gold">${s.total}</em></li>`;
  const tiles = [
    ['걸린 시간', r.time, v => fmtT(v), r.best ? `최고 ${r.best.grade} · ${fmtT(r.best.time)}` : ''],
    ['체포', r.arrested, v => Math.round(v), `용의자 ${r.susN}명 중`],
    ['사살 · 제압', r.killed, v => Math.round(v), r.killed ? (r.killedBad ? `부당한 사살 ${r.killedBad}명` : '모두 정당한 사살') : r.incap ? `중상 체포 ${r.incap}명` : '모두 살려서 확보'],
    [r.kidN ? '민간인 · 인질 · 어린이' : '민간인 · 인질', r.safe, v => Math.round(v) + '/' + r.civN, (r.kidN ? `어린이 ${r.kidSafe}/${r.kidN}명 구조 · ` : '') + (r.safe === r.civN ? '모두 안전 확보' : '확보하지 못한 사람 있음')],
    ['명중률', r.acc, v => Math.round(v) + '%', `${r.hits ?? 0} / ${r.shots ?? 0}발`],
    ['부당 사격', r.bad, v => Math.round(v) + '회', r.bad ? '교전 규칙 위반' : '규칙 준수'],
  ];
  $('resTable').innerHTML = tiles.map(([k, , , sub], i) => `<div class="dbTile" style="--d:${0.35 + i * 0.08}s"><span>${k}</span><b>0</b><small>${sub}</small></div>`).join('');
  const nums = [...$('resTable').querySelectorAll('b')], t0 = performance.now();
  const tick = (now) => { const k = Math.min(1, (now - t0 - 350) / 900), e = 1 - Math.pow(1 - Math.max(0, k), 3); tiles.forEach(([, v, f], i) => { nums[i].textContent = f(v * e); }); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  $('resBest').innerHTML = !r.ok ? (r.best ? `최고 기록 ${r.best.grade} · ${r.best.total}점 · ${fmtT(r.best.time)}` : '건물을 확보해야 기록이 남습니다')
    : !r.best ? '<span class="newRec">첫 확보</span> 이 기록이 최고 기록으로 저장됐습니다'
      : r.isNew ? `<span class="newRec">신기록</span> 이전 최고 ${r.best.grade} · ${r.best.total}점 · ${fmtT(r.best.time)}` : `최고 기록 ${r.best.grade} · ${r.best.total}점 · ${fmtT(r.best.time)}`;
  $('btnResNext').hidden = true; $('btnResRetry').classList.add('primary'); $('btnResQuit').textContent = '로비로'; $('btnResRetry').textContent = r.mp ? '방으로' : '새 배치로 다시';
  const el = $('result'); el.classList.add('raid'); el.classList.remove('play'); void el.offsetWidth; el.classList.add('play');
}
