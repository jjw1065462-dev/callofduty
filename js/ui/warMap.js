// 작전 지도 (좀비 강습): 미국 지도에서 주를 고르고 → 난이도 1~10 → 작전 지역(도시) → 임무
//   주를 누르면 그 주로 확대되고 도시 3곳이 보임. 진행도(깬 임무)는 계정에 저장 (economy.js opState)
import { STATES, REGIONS, ENVS, MIS_NAME, MIS_DESC, operation, lastPick } from '../meta/operations.js';
import { DIFFS, KIND_NAME, getDiff, setDiff } from '../modes/difficulty.js';
import { MODS } from '../modes/strike.js';
import { DIFF_MUL } from '../meta/progress.js';
import { opBonus } from '../meta/economy.js';
import { esc, CHECK, CHEV } from './gearInfo.js';
import { curChip } from './economyUI.js';

const FULL = [0, 0, 975, 610];
const ORDER = Object.keys(REGIONS).flatMap(r => Object.keys(STATES).filter(k => STATES[k].r === r).sort((a, b) => STATES[a].c[0] - STATES[b].c[0]));
const TOK = '<svg viewBox="0 0 24 24"><path d="M12 2l8 4.5v11L12 22l-8-4.5v-11z"/><path d="M8 12l3 3 5-6" stroke="#111" stroke-width="2" fill="none"/></svg>';

// o: { eco, audio, onGo(임무, pointerType, 멀티 방에서 열었는지) }
export function setupWarMap({ eco, audio, onGo }) {
  const root = document.createElement('div'); root.id = 'warMap'; root.hidden = true;
  root.innerHTML = `<div class="lzFull"><header class="kHead"><button class="psBack" data-back aria-label="로비로">${CHEV(-1)}<span>로비</span></button><b>작전 지도</b><span class="kSub" id="wmSub"></span><div id="wmWallet"></div></header>
    <div class="wmMap"><svg viewBox="${FULL.join(' ')}" preserveAspectRatio="xMidYMid meet"><g class="wmS"></g><g class="wmL"></g><g class="wmC"></g></svg><button class="wmOut" data-out hidden>전체 지도</button><div class="wmHint">주를 눌러 작전 지역을 고르세요</div></div>
    <aside class="wmSide"></aside></div>`;
  document.body.appendChild(root);
  const svg = root.querySelector('.wmMap svg'), gS = root.querySelector('.wmS'), gL = root.querySelector('.wmL'), gC = root.querySelector('.wmC'), side = root.querySelector('.wmSide');
  let st = 'TX', ar = 0, diff = 3, mi = 0, zoom = false, mp = false, pt = 'mouse', vb = FULL.slice(), anim = 0, built = false;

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
  function drawMap() {
    for (const p of gS.children) { const k = p.dataset.st, d = eco.opsDone(k); p.classList.toggle('sel', k === st); p.classList.toggle('won', d > 0); }
    for (const t of gL.children) t.classList.toggle('sel', t.dataset.l === st);
    const S = STATES[st]; gS.appendChild(gS.querySelector(`[data-st="${st}"]`));   // 고른 주의 테두리가 위로
    gC.innerHTML = zoom ? S.t.map(([n, x, y], i) => `<g class="wmCt${i === ar ? ' sel' : ''}" data-ar="${i}" style="transform:translate(${x}px,${y}px) scale(var(--u))"><circle class="hit" r="44"/><circle r="15"/><circle class="dot" r="6"/><text y="-24">${n}</text></g>`).join('') : '';
    root.querySelector('.wmOut').hidden = !zoom; root.querySelector('.wmHint').hidden = zoom; root.classList.toggle('zoom', zoom);
  }
  function drawSide() {
    const S = STATES[st], D = DIFFS[diff], q = eco.opState(st, diff, ar), O = operation(st, diff, ar, q.gen), k = [0, 1, 2].filter(i => q.mask >> i & 1).length;
    root.querySelector('#wmSub').textContent = mp ? '함께 할 임무를 고르면 그 지역에서 방이 열립니다' : '좀비 강습';
    root.querySelector('#wmWallet').innerHTML = curChip('tokens', eco.e.tokens) + curChip('coins', eco.e.coins);
    side.innerHTML = `<div class="wmTop"><button data-step="-1" aria-label="앞 주">${CHEV(-1)}</button><div><b>${S.n}</b><small>${REGIONS[S.r]} · ${ENVS[S.e]} · 마친 작전 ${eco.opsDone(st)}</small></div><button data-step="1" aria-label="다음 주">${CHEV(1)}</button></div>`
      + `<div class="wmDiff"><div class="wmNs">${DIFFS.slice(1).map(d => `<button class="${d.n === diff ? 'sel' : ''}" data-d="${d.n}" style="--h:${Math.round(128 - (d.n - 1) * 14)}">${d.n}</button>`).join('')}</div><p><b>${diff} ${D.name}</b><span>보상 ×${DIFF_MUL[diff]}</span><span>부가 목표 ${D.sites}</span><span>증원 ${D.lives}</span><span>${Math.round(D.time / 60)}분</span></p><div class="wmKinds">${Object.keys(KIND_NAME).map(x => `<i class="${D.kinds.has(x) ? 'on' : ''}">${KIND_NAME[x]}${x === 'giga' && D.gigaN > 1 ? ` ×${D.gigaN}` : ''}</i>`).join('')}</div></div>`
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
  const go = () => { const q = eco.opState(st, diff, ar), O = operation(st, diff, ar, q.gen); if (q.mask >> mi & 1) return; const room = mp; close(); onGo?.(O.missions[mi], pt, room); };

  root.addEventListener('pointerdown', (e) => { pt = e.pointerType || 'mouse'; });
  root.addEventListener('click', (e) => {
    const on = (a) => e.target.closest(`[data-${a}]`); let b;
    audio?.init?.();
    if (on('back')) return back();
    if (on('go')) return go();
    if (on('out')) { zoom = false; fly(FULL); drawMap(); audio?.hudBlip?.(1); return; }
    if ((b = on('ar'))) { pickArea(+b.dataset.ar); draw(); audio?.hudBlip?.(1); return; }
    if ((b = on('d'))) { diff = +b.dataset.d; setDiff(diff); pickArea(ar); draw(); audio?.hudBlip?.(1); return; }
    if ((b = on('m'))) { mi = +b.dataset.m; drawSide(); audio?.hudBlip?.(1); return; }
    if ((b = on('step'))) { const i = ORDER.indexOf(st); return pickState(ORDER[(i + +b.dataset.step + ORDER.length) % ORDER.length], zoom); }
    if (e.target.closest('.wmMap svg')) { const p = e.target.closest('[data-st]'), P = p && STATES[p.dataset.st], tiny = !P || (P.b[2] - P.b[0]) < 40, k = (tiny && near(e)) || p?.dataset.st; if (k) pickState(k); }
  });
  function back() { if (root.hidden) return; audio?.hudBlip?.(0); close(); }
  function close() { root.hidden = true; cancelAnimationFrame(anim); }
  addEventListener('keydown', (e) => {
    if (root.hidden || e.repeat) return;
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
      mp = room; if (pointer) pt = pointer; diff = getDiff(); const L = lastPick.get(); st = L.st; pickArea(L.ar); zoom = false; setVb(FULL.slice()); draw(); root.hidden = false;
    },
    close, isOpen: () => !root.hidden,
  };
}
