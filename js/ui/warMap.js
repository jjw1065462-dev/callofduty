// 작전 지도 (좀비 강습): 미국 지도에서 주를 고르고 → 난이도 1~10 → 작전 지역(도시) → 임무
//   해방 전쟁(meta/war.js)이 켜져 있으면: 해방 · 전선 · 방어전 · 보급선이 끊긴 곳을 색으로 나누고, 전선에만 출격할 수 있음
//   주를 누르면 그 주로 확대되고 도시 3곳이 보임. 진행도(깬 임무)는 계정에 저장 (economy.js opState)
import { STATES, REGIONS, ENVS, MIS_NAME, MIS_DESC, operation, lastPick } from '../meta/operations.js';
import { DIFFS, KIND_NAME, getDiff, setDiff } from '../modes/difficulty.js';
import { MODS } from '../modes/strike.js';
import { DIFF_MUL } from '../meta/progress.js';
import { opBonus } from '../meta/economy.js';
import { esc, CHECK, CHEV } from './gearInfo.js';
import { curChip } from './economyUI.js';
import { NEAR, TIER_NAME } from '../meta/war.js';
import { orderText, orderPct, orderNum, newsText, leftText, agoText, pc } from './warNews.js';

const FULL = [0, 0, 975, 610];
const ORDER = Object.keys(REGIONS).flatMap(r => Object.keys(STATES).filter(k => STATES[k].r === r).sort((a, b) => STATES[a].c[0] - STATES[b].c[0]));
const TOK = '<svg viewBox="0 0 24 24"><path d="M12 2l8 4.5v11L12 22l-8-4.5v-11z"/><path d="M8 12l3 3 5-6" stroke="#111" stroke-width="2" fill="none"/></svg>';

// o: { eco, audio, onGo(임무, pointerType, 멀티 방에서 열었는지) }
export function setupWarMap({ eco, audio, onGo, war, onHelp, onBack }) {
  const root = document.createElement('div'); root.id = 'warMap'; root.hidden = true;
  root.innerHTML = `<div class="lzFull"><header class="kHead"><button class="psBack" data-back aria-label="로비로">${CHEV(-1)}<span>로비</span></button><b>작전 지도</b><span class="kSub" id="wmSub"></span><div id="wmWallet"></div><button class="wmHelp" data-help hidden>안내</button></header>
    <div class="wmMap"><svg viewBox="${FULL.join(' ')}" preserveAspectRatio="xMidYMid meet"><defs></defs><g class="wmS"></g><g class="wmN"></g><g class="wmL"></g><g class="wmC"></g></svg><button class="wmOut" data-out hidden>전체 지도</button><div class="wmHint">주를 눌러 작전 지역을 고르세요</div><div class="wmOrd" hidden></div><div class="wmFoot" hidden></div></div>
    <aside class="wmSide"></aside></div>`;
  document.body.appendChild(root);
  const svg = root.querySelector('.wmMap svg'), gS = root.querySelector('.wmS'), gL = root.querySelector('.wmL'), gC = root.querySelector('.wmC'), side = root.querySelector('.wmSide'), gD = root.querySelector('.wmMap defs'), gN = root.querySelector('.wmN'), ordEl = root.querySelector('.wmOrd'), footEl = root.querySelector('.wmFoot');
  let st = 'TX', ar = 0, diff = 3, mi = 0, zoom = false, mp = false, pt = 'mouse', vb = FULL.slice(), anim = 0, built = false, tick = 0;
  const on = () => !!war?.ready;

  const box = (s) => { const [x0, y0, x1, y1] = STATES[s].b, w = Math.max(150, (x1 - x0) * 1.35), h = Math.max(100, (y1 - y0) * 1.35), k = Math.max(w, h * 1.55); return [(x0 + x1) / 2 - k / 2, (y0 + y1) / 2 - k / 1.55 / 2, k, k / 1.55]; };
  function setVb(v) { vb = v; svg.setAttribute('viewBox', v.map(n => n.toFixed(1)).join(' ')); svg.style.setProperty('--u', (v[2] / 975).toFixed(4)); }
  function fly(to) {
    cancelAnimationFrame(anim); const from = vb.slice(), t0 = performance.now();
    if (root.hidden) return setVb(to);
    const step = (t) => { const k = Math.min(1, (t - t0) / 320), e = 1 - (1 - k) ** 3; setVb(from.map((v, i) => v + (to[i] - v) * e)); if (k < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step); setTimeout(() => { if (!root.hidden) setVb(to); }, 420);   // 화면이 느려도 끝 자리는 맞춤
  }
  const pips = (n, mask) => `<u class="wmPip">${Array.from({ length: n }, (_, i) => `<i class="${mask >> i & 1 ? 'on' : ''}"></i>`).join('')}</u>`;
  const first = (O, mask) => Math.max(0, O.missions.findIndex(m => !(mask >> m.i & 1)));

  function build() {
    built = true;
    gS.innerHTML = Object.entries(STATES).map(([k, S]) => `<path data-st="${k}" class="r-${S.r}" d="${S.d}"/>`).join('');
    gL.innerHTML = Object.entries(STATES).map(([k, S]) => { const w = S.b[2] - S.b[0], small = w < 34 || S.b[3] - S.b[1] < 20; return `<text data-l="${k}" x="${S.c[0]}" y="${S.c[1]}"${small ? ' class="sm"' : ''}>${S.n}</text>`; }).join('');
  }
  // 전선: 해방 = 파랑 · 전선 = 붉은 바탕에 해방도만큼 아래부터 파랑이 차오름 · 방어전 = 주황 테두리 · 보급선 없음 = 어둡게
  function drawFront() {
    const w = on(); root.classList.toggle('war', w); ordEl.hidden = footEl.hidden = !w; root.querySelector('.wmHelp').hidden = !w;
    gD.innerHTML = gN.innerHTML = ''; for (const t of [...gL.querySelectorAll('.wmPc')]) t.remove();
    if (!w) { for (const p of gS.children) { p.classList.remove('own', 'front', 'lock', 'atk', 'ord', 'home'); p.style.fill = ''; } return; }
    const W = war.view, m = W.mo, now = war.now; let defs = '', lines = '';
    for (const p of gS.children) {
      const k = p.dataset.st, L = war.look(k), v = L.atk ? L.atk.pct : L.pct, fill = L.front || L.atk;
      for (const [c, x] of [['own', L.own], ['front', L.front], ['lock', !L.own && !L.front], ['atk', !!L.atk], ['ord', m.k === 'lib' && m.a === k && !L.own], ['home', L.home]]) p.classList.toggle(c, x);
      if (fill) { const y = (100 - v).toFixed(1), a = L.atk ? '#8a4a1c' : '#6d2c27', b = L.atk ? '#3f8fb0' : '#2f7391'; defs += `<linearGradient id="wg${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="${y}%" stop-color="${a}"/><stop offset="${y}%" stop-color="${b}"/></linearGradient>`; p.style.fill = `url(#wg${k})`; } else p.style.fill = '';
      if (L.front) for (const n of L.link) lines += `<path d="M${STATES[n].c.join(',')}L${STATES[k].c.join(',')}"/>`;
      const t = gL.querySelector(`[data-l="${k}"]`); t.classList.toggle('dim', !L.own && !fill);
      if (fill && (!t.classList.contains('sm') || L.atk)) t.insertAdjacentHTML('afterend', `<text class="wmPc${L.atk ? ' atk' : ''}" data-p="${k}" x="${STATES[k].c[0]}" y="${STATES[k].c[1] + 14}">${L.atk ? '방어 ' : ''}${Math.floor(v)}%</text>`);
    }
    gD.innerHTML = defs; gN.innerHTML = lines;
    ordEl.innerHTML = W.win ? `<div><small>승전</small><b>전 지역 해방</b></div><p>새 전쟁까지 ${leftText(W.win + 3 * 864e5 - now)}</p>`
      : m.k ? `<div><small>주요 명령</small><b>${orderText(m)}</b><span>${orderNum(m, war)}</span></div><u><i style="width:${orderPct(m, war)}%"></i></u><p>${leftText(m.end - now)} 남음<em>${TOK}${m.r}</em></p>` : '';
    ordEl.hidden = !ordEl.innerHTML;
    const l = W.log[0];
    footEl.innerHTML = `<ul><li class="own">해방</li><li class="front">전선</li><li class="atk">방어전</li><li class="lock">보급선 없음</li></ul>${l ? `<p><b>속보</b>${newsText(l)}<small>${agoText(now - l.t)}</small></p>` : ''}`;
  }
  function drawMap() {
    drawFront();
    for (const p of gS.children) { const k = p.dataset.st, d = eco.opsDone(k); p.classList.toggle('sel', k === st); p.classList.toggle('won', d > 0 && !on()); }
    for (const t of gL.children) t.classList.toggle('sel', (t.dataset.l || t.dataset.p) === st);
    const S = STATES[st]; gS.appendChild(gS.querySelector(`[data-st="${st}"]`));   // 고른 주의 테두리가 위로
    gC.innerHTML = zoom ? S.t.map(([n, x, y], i) => `<g class="wmCt${i === ar ? ' sel' : ''}" data-ar="${i}" style="transform:translate(${x}px,${y}px) scale(var(--u))"><circle class="hit" r="44"/><circle r="15"/><circle class="dot" r="6"/><text y="-24">${n}</text></g>`).join('') : '';
    root.querySelector('.wmOut').hidden = !zoom; root.querySelector('.wmHint').hidden = zoom || on(); root.classList.toggle('zoom', zoom);
  }
  // 전쟁 칸: 해방도 · 적 저항 · 방어전
  function warBox(L) {
    if (L.atk) return `<div class="wmWar atk"><p><b>방어도 ${pc(L.atk.pct)}%</b><span>${leftText(L.atk.left)} 남음</span></p><u><i style="width:${L.atk.pct}%"></i></u><u class="tm"><i style="width:${L.atk.time}%"></i></u><small>시간 안에 100%를 채우지 못하면 이 주를 잃습니다</small></div>`;
    return `<div class="wmWar"><p><b>해방도 ${pc(L.pct)}%</b><span>${L.siege ? '포위됨 · 저항 멈춤' : `적 저항 -${L.res}%/시간`}</span></p><u><i style="width:${L.pct}%"></i></u><small>점령 규모 ${TIER_NAME[L.tier]} · 오늘 ${L.today > 0 ? '+' + pc(L.today) + '%' : '기여 없음'} · 성공한 임무 ${L.n}</small></div>`;
  }
  // 출격할 수 없는 주: 이유와 지금 싸우는 곳
  function drawShut(L) {
    const S = STATES[st], now = war.now, F = Object.keys(STATES).map(k => war.look(k)).filter(x => x.open).sort((a, b) => !!b.atk - !!a.atk || b.pct - a.pct || STATES[a.st].c[0] - STATES[b.st].c[0]).slice(0, 6);
    const why = L.home ? '<b>본거지</b><p>모든 보급이 시작되는 곳입니다. 적이 공격하지 못합니다.</p>' : L.own ? `<b>해방됨</b><p>${L.since ? agoText(now - L.since) + ' 해방했습니다. ' : ''}지금은 싸울 적이 없습니다.</p>` : `<b>보급선 없음</b><p>이웃한 주를 먼저 해방해야 출격할 수 있습니다.<br>이웃: ${NEAR[st].map(k => STATES[k].n).join(' · ')}</p>`;
    side.innerHTML = topBar(L) + `<div class="wmShut ${L.own ? 'own' : 'lock'}">${why}</div><div class="wmOp"><div class="wmOpH"><b>${F.length ? '싸울 수 있는 곳' : '모든 주를 해방했습니다. 다음 전쟁을 기다립니다.'}</b></div><div class="wmFronts">${F.map(x => `<button data-st2="${x.st}" class="${x.atk ? 'atk' : ''}"><b>${STATES[x.st].n}</b><em>${x.atk ? '방어 ' + pc(x.atk.pct) : pc(x.pct)}%</em><u><i style="width:${x.atk ? x.atk.pct : x.pct}%"></i></u></button>`).join('')}</div></div>`;
  }
  const topBar = (L) => { const S = STATES[st]; return `<div class="wmTop"><button data-step="-1" aria-label="앞 주">${CHEV(-1)}</button><div><b>${S.n}</b><small>${REGIONS[S.r]} · ${ENVS[S.e]} · 마친 작전 ${eco.opsDone(st)}</small></div><button data-step="1" aria-label="다음 주">${CHEV(1)}</button></div>`; };
  function drawSide() {
    const L = on() ? war.look(st) : null, S = STATES[st], D = DIFFS[diff], q = eco.opState(st, diff, ar), O = operation(st, diff, ar, q.gen), k = [0, 1, 2].filter(i => q.mask >> i & 1).length;
    root.querySelector('#wmSub').textContent = mp ? '함께 할 임무를 고르면 그 지역에서 방이 열립니다' : '좀비 강습';
    root.querySelector('#wmWallet').innerHTML = curChip('tokens', eco.e.tokens) + curChip('coins', eco.e.coins);
    if (L && !L.open) return drawShut(L);
    const whole = L ? O.missions.reduce((s, m) => s + (q.mask >> m.i & 1 ? 0 : 1), 0) : 0; let gain = 0; for (let i = 1; i <= whole; i++) gain += war.estimate(st, diff, q.n - whole + i, q.n);
    side.innerHTML = topBar(L) + (L ? warBox(L) : '')
      + `<div class="wmDiff"><div class="wmNs">${DIFFS.slice(1).map(d => `<button class="${d.n === diff ? 'sel' : ''}" data-d="${d.n}" style="--h:${Math.round(128 - (d.n - 1) * 14)}">${d.n}</button>`).join('')}</div><p><b>${diff} ${D.name}</b><span>보상 ×${DIFF_MUL[diff]}</span><span>부가 목표 ${D.sites}</span><span>증원 ${D.lives}</span><span>${Math.round(D.time / 60)}분</span>${L ? `<span class="wmImp">${L.atk ? '방어' : '해방'} +${pc(gain)}%</span>` : ''}</p><div class="wmKinds">${Object.keys(KIND_NAME).map(x => `<i class="${D.kinds.has(x) ? 'on' : ''}">${KIND_NAME[x]}${x === 'giga' && D.gigaN > 1 ? ` ×${D.gigaN}` : ''}</i>`).join('')}</div></div>`
      + `<div class="wmAreas">${S.t.map(([n], i) => { const z = eco.opState(st, diff, i); return `<button class="${i === ar ? 'sel' : ''}" data-ar="${i}"><b>${n}</b>${pips(z.n, z.mask)}</button>`; }).join('')}</div>`
      + `<div class="wmOp"><div class="wmOpH"><b>${O.name}</b><small>임무 ${k} / ${q.n} 완료</small></div>${O.mods.length ? `<div class="wmMods">${O.mods.map(m => `<span><b>${MODS[m].name}</b>${MODS[m].desc}</span>`).join('')}</div>` : ''}`
      + `<div class="wmMis">${O.missions.map(m => { const done = q.mask >> m.i & 1; return `<button class="${done ? 'done' : m.i === mi ? 'sel' : ''}" data-m="${m.i}"${done ? ' disabled' : ''}><i>${done ? CHECK : m.i + 1}</i><span><b>${MIS_NAME(m.key)}</b><small>${esc(MIS_DESC(m.key))}</small></span></button>`; }).join('')}</div></div>`
      + `<div class="wmGo"><p><span>${TOK}${D.tok.slice(0, q.n).map((t, i) => `<b class="${i < k ? 'past' : i === k ? '' : 'next'}">+${t}</b>`).join('')}</span><small>${q.n > 1 ? '임무를 이어서 깰수록 많아짐<br>' : ''}작전 완료 코인 +${opBonus(diff)}</small></p><button data-go>${mp ? '이 임무로 방 만들기' : '강하 지점 고르기'}</button></div>`;
  }
  const draw = () => { drawMap(); drawSide(); };
  function pickArea(i) { ar = i; const q = eco.opState(st, diff, ar); mi = first(operation(st, diff, ar, q.gen), q.mask); lastPick.set(st, ar); }
  function pickState(k, z = true) { const same = k === st; st = k; pickArea(same ? ar : 0); zoom = z; fly(z ? box(k) : FULL); draw(); audio?.hudBlip?.(1); }
  // 작은 주도 누르기 쉽게: 누른 자리에서 가장 가까운 주 (화면 픽셀로 26px 안)
  function near(e) {
    const r = svg.getBoundingClientRect(), s = Math.min(r.width / vb[2], r.height / vb[3]), x = vb[0] + vb[2] / 2 + (e.clientX - r.left - r.width / 2) / s, y = vb[1] + vb[3] / 2 + (e.clientY - r.top - r.height / 2) / s;
    let best = null, bd = 26 / s;
    for (const k in STATES) { const [x0, y0, x1, y1] = STATES[k].b, d = Math.hypot((x0 + x1) / 2 - x, (y0 + y1) / 2 - y); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  const go = () => { if (on() && !war.look(st).open) return; const q = eco.opState(st, diff, ar), O = operation(st, diff, ar, q.gen); if (q.mask >> mi & 1) return; const room = mp; close(); onGo?.(O.missions[mi], pt, room); };

  root.addEventListener('pointerdown', (e) => { pt = e.pointerType || 'mouse'; });
  root.addEventListener('click', (e) => {
    const hit = (a) => e.target.closest(`[data-${a}]`); let b;
    audio?.init?.();
    if (hit('back')) return back();
    if (hit('help')) { onHelp?.(); return; }
    if ((b = hit('st2'))) return pickState(b.dataset.st2, zoom);
    if (hit('go')) return go();
    if (hit('out')) { zoom = false; fly(FULL); drawMap(); audio?.hudBlip?.(1); return; }
    if ((b = hit('ar'))) { pickArea(+b.dataset.ar); draw(); audio?.hudBlip?.(1); return; }
    if ((b = hit('d'))) { diff = +b.dataset.d; setDiff(diff); pickArea(ar); draw(); audio?.hudBlip?.(1); return; }
    if ((b = hit('m'))) { mi = +b.dataset.m; drawSide(); audio?.hudBlip?.(1); return; }
    if ((b = hit('step'))) { const i = ORDER.indexOf(st); return pickState(ORDER[(i + +b.dataset.step + ORDER.length) % ORDER.length], zoom); }
    if (e.target.closest('.wmMap svg')) { const p = e.target.closest('[data-st]'), P = p && STATES[p.dataset.st], tiny = !P || (P.b[2] - P.b[0]) < 40, k = (tiny && near(e)) || p?.dataset.st; if (k) pickState(k); }
  });
  function back() { if (root.hidden) return; audio?.hudBlip?.(0); close(); onBack?.(); }
  function close() { root.hidden = true; cancelAnimationFrame(anim); clearInterval(tick); }
  // 처음 열 때 싸울 수 없는 주가 골라져 있으면: 방어전 → 주요 명령 → 해방도가 가장 높은 전선
  function toFront() {
    if (!on() || war.look(st).open) return;
    const F = Object.keys(STATES).map(k => war.look(k)).filter(x => x.open), m = war.view.mo; if (!F.length) return;
    st = (F.find(x => x.atk) || F.find(x => m.k === 'lib' && x.st === m.a) || F.sort((a, b) => b.pct - a.pct || STATES[a.st].c[0] - STATES[b.st].c[0])[0]).st; pickArea(0);
  }
  addEventListener('keydown', (e) => {
    if (root.hidden || e.repeat || document.getElementById('warBox')?.hidden === false) return;
    const c = e.code, d = { ArrowRight: 1, ArrowLeft: -1 }[c];
    if (c === 'Escape' || c === 'Backspace') back(); else if (c === 'Enter' || c === 'Space') go();
    else if (d) pickState(ORDER[(ORDER.indexOf(st) + d + ORDER.length) % ORDER.length], zoom);
    else if (c === 'ArrowUp' || c === 'ArrowDown') { diff = Math.max(1, Math.min(10, diff + (c === 'ArrowUp' ? 1 : -1))); setDiff(diff); pickArea(ar); draw(); audio?.hudBlip?.(1); }
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  return {
    open({ room = false, pointer } = {}) {
      if (!built) build();
      mp = room; if (pointer) pt = pointer; diff = getDiff(); const L = lastPick.get(); st = L.st; pickArea(L.ar); toFront(); zoom = false; setVb(FULL.slice()); draw(); root.hidden = false;
      war?.sync(); clearInterval(tick); tick = setInterval(() => { if (on()) { war.sync(); draw(); } }, 60000);   // 열어 둔 동안 1분마다 새 전황
    },
    refresh() { if (!root.hidden) { const was = root.classList.contains('war'); if (!was) toFront(); draw(); } },
    close, isOpen: () => !root.hidden,
  };
}
