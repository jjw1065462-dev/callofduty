// 출격 준비: 요원 · 주무기 · 보조무기 · 수류탄 · 근접 무기 · 스트라타젬 4칸을 한 화면에서 고름 (강하 지점을 고른 다음, 출격 직전)
//   왼쪽 = 요원 · 가운데 = 지금 장비한 칸들 (칸을 누르면) · 오른쪽 = 그 칸에 넣을 수 있는 것들 + 설명과 수치
//   증원 · 보급은 모든 대원 공통이라 고르지 않음 (베이지색 테두리)
import { esc, art, pic, sgi, LOCK, CHECK, CHEV, PRIMARIES, SECONDARIES, GRENADES, MELEES, SLOT_NAME, nameOf, typeName, gearDesc, stratsOf, specRows, wtTag } from './gearInfo.js';
import { CAT_NAME, CAT_COLOR, STRATAGEMS } from '../modes/stratagems.js';
import { OPERATORS } from '../meta/operators.js';
import { ownsGear } from './gearUI.js';

const LISTS = { primary: PRIMARIES, secondary: SECONDARIES, grenade: GRENADES, melee: MELEES };
const CATS = ['weapon', 'air', 'sentry', 'defense', 'vehicle'];

// o: { eco, audio, loadout(strat 목록 객체), slotKey(type) → 지금 고른 무기, setGear(type, key), operator() → id, setOperator(id) }
export function setupKit(o) {
  const { eco, audio, loadout } = o;
  const root = document.createElement('div'); root.id = 'kit'; root.hidden = true;
  root.innerHTML = '<div class="lzFull"><header class="kHead"></header><section class="kOps"></section><section class="kSlots"></section><section class="kPick"></section><footer class="kFoot"></footer></div>';
  document.body.appendChild(root);
  const el = (c) => root.querySelector('.' + c);
  let cfg = {}, slot = 'primary', cat = 'weapon', look = null, ready = false, note = '', msg = '', msgT = 0;

  const list = () => loadout.list.filter(k => eco.ownsStrat(k)).slice(0, 4);
  const slotN = () => cfg.mods?.includes('calls') ? 3 : 4;   // 통신 제한: 한 칸 적음
  const cur = () => slot[0] === '#' ? list()[+slot[1]] : o.slotKey(slot);

  function pickGear(k) {
    if (slot[0] === '#') {
      if (!eco.ownsStrat(k)) return locked('strat', k);
      const L = list(), i = Math.min(+slot[1], L.length), j = L.indexOf(k);
      if (j === i) return;
      if (j >= 0) { if (L[i] != null) L[j] = L[i]; else L.splice(j, 1); if (L[i] != null) L[i] = k; else L.push(k); }
      else L[i] = k;
      loadout.set(L);
      if (L.length < 4) slot = '#' + L.length;   // 빈 칸이 남았으면 다음 칸으로
    } else {
      if (!ownsGear(eco, slot, k)) return locked(slot, k);
      o.setGear(slot, k);
    }
    audio?.swap?.(); draw();
  }
  function locked(type, k) { audio?.hudBlip?.(0); say(`${nameOf(k)}: 잠김 · ${eco.where(type, k)}`); draw(); }
  function say(t) { msg = t; clearTimeout(msgT); msgT = setTimeout(() => { msg = ''; if (!root.hidden) drawFoot(); }, 3200); }

  const drawHead = () => { el('kHead').innerHTML = `<button class="psBack" data-back aria-label="${esc(cfg.back || '뒤로')}">${CHEV(-1)}<span>${esc(cfg.back || '뒤로')}</span></button><b>${esc(cfg.title || '출격 준비')}</b><span class="kSub">${cfg.sub || ''}</span>`; };
  const drawOps = () => {
    const now = o.operator(), bar = (n, v, max) => `<span>${n}<u><i style="width:${Math.round(Math.max(6, Math.min(100, v / max * 100)))}%"></i></u></span>`;
    el('kOps').innerHTML = '<h4>요원</h4>' + OPERATORS.map(p => `<button class="kOp${p.id === now ? ' sel' : ''}" data-op="${p.id}"><img src="assets/ui/op_${p.id}.webp" alt="" draggable="false"><div><b>${p.name}</b><small>${p.cls} · ${esc(p.role.split(' · ').slice(0, 2).join(' · '))}</small><em>${bar('방어', p.stats.armor, 175)}${bar('속도', p.stats.speed - 380, 170)}${bar('회복', p.stats.stamina, 125)}</em></div></button>`).join('');
  };
  const drawSlots = () => {
    const L = list(), gear = Object.keys(LISTS).map(t => { const k = o.slotKey(t); return `<button class="kSlot${slot === t ? ' sel' : ''}" data-slot="${t}"><small>${SLOT_NAME[t]}</small>${pic(k)}<b>${esc(nameOf(k))}</b></button>`; }).join('');
    const sg = cfg.strat === false ? '<p class="kNoSg">사격장에서는 스트라타젬을 쓰지 않습니다</p>' : `<div class="kSg">${[0, 1, 2, 3].map(i => i >= slotN() ? `<button class="kSgi off" disabled><u>통신<br>제한</u></button>` : `<button class="kSgi${slot === '#' + i ? ' sel' : ''}${L[i] ? '' : ' emp'}" data-slot="#${i}" aria-label="${L[i] ? esc(nameOf(L[i])) : '빈 칸'}">${L[i] ? sgi(L[i]) + `<b>${esc(nameOf(L[i]))}</b>` : '<u>+</u>'}</button>`).join('')}</div>`
      + `<div class="kCommon"><h5>공통 지급</h5>${['reinf', 'supply'].map(k => `<button data-look="${k}" class="${look === k ? 'sel' : ''}">${sgi(k)}<b>${nameOf(k)}</b></button>`).join('')}</div>`;
    el('kSlots').innerHTML = '<h4>장비</h4>' + `<div class="kGear">${gear}</div>` + (cfg.strat === false ? '' : '<h4>스트라타젬</h4>') + sg;
  };
  const drawPick = () => {
    const sg = slot[0] === '#', L = sg ? stratsOf(cat) : LISTS[slot], type = sg ? 'strat' : slot, c0 = cur(), used = sg ? list() : [];
    const show = look || c0 || L[0], ownShow = show === 'reinf' || show === 'supply' || ownsGear(eco, STRATAGEMS[show] ? 'strat' : type, show);
    const tab = sg ? `<div class="kTabs">${CATS.map(c => `<button class="${c === cat ? 'sel' : ''}" data-cat="${c}" style="--pc:${CAT_COLOR[c]}">${CAT_NAME[c]}</button>`).join('')}</div>` : `<div class="kTabs one"><b>${SLOT_NAME[slot]}</b></div>`;
    const tile = (k) => { const own = ownsGear(eco, type, k), on = sg ? used.includes(k) : k === c0; return `<button class="tile gTile${own ? '' : ' lockd'}${k === show ? ' sel' : ''}${on ? ' on' : ''}" data-pick="${k}">${art(k)}${wtTag(k)}<b>${esc(nameOf(k))}</b>${own ? on ? `<em class="gon">${CHECK}</em>` : '' : `<em class="glk">${LOCK}</em>`}</button>`; };
    el('kPick').style.setProperty('--pc', sg ? CAT_COLOR[cat] : '#dfe4ea');
    el('kPick').innerHTML = tab + `<div class="gGrid c${sg ? L.length > 9 ? 4 : L.length > 4 ? 3 : 2 : L.length > 4 ? 3 : 2}">${L.map(tile).join('')}</div>`
      + `<div class="kInfo"><div><i class="dtType">${typeName(show)}</i><b>${esc(nameOf(show))}</b>${wtTag(show)}${ownShow ? '' : `<em>${LOCK}${esc(eco.where(STRATAGEMS[show] ? 'strat' : type, show))}</em>`}</div><p>${esc(gearDesc(show))}</p><ul>${specRows(show).map(([a, b]) => `<li><i>${a}</i>${b}</li>`).join('')}</ul></div>`;
  };
  function drawFoot() {
    const w = cfg.wait;
    el('kFoot').innerHTML = `<p class="${msg ? 'warn' : ''}">${esc(msg || note || cfg.note || '')}</p><button class="kGo${w ? ready ? ' rdy' : ' wait' : ''}" data-go>${w ? ready ? `${CHECK}준비 완료` : '준비 완료 누르기' : esc(cfg.go || '강하')}</button>`;
  }
  function draw() { drawHead(); drawOps(); drawSlots(); drawPick(); drawFoot(); }

  root.addEventListener('pointerdown', (e) => { cfg.pt = e.pointerType; });
  root.addEventListener('click', (e) => {
    const on = (a) => e.target.closest(`[data-${a}]`); let b;
    audio?.init?.();
    if ((b = on('op'))) { if (b.dataset.op !== o.operator()) { o.setOperator(b.dataset.op); drawOps(); drawFoot(); } return; }
    if ((b = on('slot'))) { slot = b.dataset.slot; look = null; const k = cur(); if (slot[0] === '#' && k) cat = STRATAGEMS[k].cat; audio?.hudBlip?.(1); drawSlots(); drawPick(); return; }
    if ((b = on('look'))) { look = b.dataset.look; audio?.hudBlip?.(1); drawSlots(); drawPick(); return; }
    if ((b = on('cat'))) { cat = b.dataset.cat; look = stratsOf(cat).find(k => k === cur()) || stratsOf(cat)[0]; audio?.hudBlip?.(1); drawPick(); return; }
    if ((b = on('pick'))) { look = b.dataset.pick; pickGear(b.dataset.pick); if (!root.hidden) { drawSlots(); drawPick(); } return; }
    if (on('back')) { back(); return; }
    if (on('go')) go(cfg.pt);
  });
  function back() { if (root.hidden) return; audio?.hudBlip?.(0); const f = cfg.onBack; close(); f?.(); }
  function go(pt) {
    if (root.hidden) return;
    if (cfg.wait) { ready = !ready; audio?.hudBlip?.(ready ? 2 : 0); cfg.onReady?.(ready); drawFoot(); return; }
    const f = cfg.onGo; close(); f?.(pt || 'mouse');
  }
  function close() { root.hidden = true; }
  addEventListener('keydown', (e) => {
    if (root.hidden || e.repeat) return;
    if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); go('mouse'); }
    else if (e.code === 'Escape' || e.code === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); back(); }
  }, true);
  return {
    // c: { title, sub, back(버튼 글자), go(버튼 글자), note, strat(false 면 스트라타젬 숨김), mods, wait(참가자), onGo(pt), onBack, onReady(on) }
    open(c) { cfg = c || {}; slot = 'primary'; look = null; ready = false; note = ''; msg = ''; root.hidden = false; draw(); },
    close, isOpen: () => !root.hidden,
    note(t) { note = t || ''; if (!root.hidden) drawFoot(); },
  };
}
