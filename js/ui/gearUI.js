// 로비 LOADOUT: 장비 보기 (고르는 것은 출격 직전 '출격 준비' 화면 kitUI.js) — 종류별 목록 + 그림 · 설명 · 탄창 용량 등 수치. 잠긴 것도 얻는 곳과 함께 보여 줌
import { esc, art, sgi, LOCK, CHECK, PRIMARIES, SECONDARIES, GRENADES, MELEES, nameOf, typeName, gearDesc, stratsOf, specRows, specHtml, wtTag } from './gearInfo.js';
import { CAT_NAME, CAT_COLOR } from '../modes/stratagems.js';

const TABS = [
  { k: 'primary', name: '주무기', c: '#dfe4ea', L: PRIMARIES, type: 'primary' },
  { k: 'secondary', name: '보조무기', c: '#dfe4ea', L: SECONDARIES, type: 'secondary' },
  { k: 'grenade', name: '수류탄', c: '#dfe4ea', L: GRENADES, type: 'grenade' },
  { k: 'melee', name: '근접', c: '#dfe4ea', L: MELEES, type: 'melee' },
  ...['weapon', 'air', 'sentry', 'defense', 'vehicle'].map(c => ({ k: c, name: CAT_NAME[c], c: CAT_COLOR[c], L: stratsOf(c), type: 'strat' })),
  { k: 'common', name: '공통', c: CAT_COLOR.supply, L: ['reinf', 'supply', 'flash'], type: 'common' },
];
export const ownsGear = (eco, type, k) => type === 'primary' ? eco.ownsPrimary(k) : type === 'secondary' ? eco.ownsSecondary(k) : type === 'grenade' ? eco.ownsGrenade(k) : type === 'melee' ? eco.ownsMelee(k) : type === 'strat' ? eco.ownsStrat(k) : true;

export function setupGearUI(eco, { audio } = {}) {
  const box = document.getElementById('gearBody');
  let tab = 0, pick = TABS[0].L[0];
  function render() {
    if (!box) return;
    const T = TABS[tab], own = ownsGear(eco, T.type, pick), n = T.L.length, have = (t) => t.L.filter(k => ownsGear(eco, t.type, k)).length;
    const tile = (k) => { const o = ownsGear(eco, T.type, k); return `<button class="tile gTile${o ? ' own' : ' lockd'}${k === pick ? ' sel' : ''}" data-g="${k}">${k === 'reinf' ? `<span class="duo solo">${sgi(k)}</span>` : art(k)}${wtTag(k)}<b>${esc(nameOf(k))}</b>${o ? '' : `<em class="glk">${LOCK}</em>`}</button>`; };
    box.innerHTML = `<div class="psWrap gWrap" style="--pc:${T.c};--cv:none"><div class="psHead"><div class="psTabs gTabs">${TABS.map((t, i) => `<button class="${i === tab ? 'sel' : ''}" data-t="${i}" style="--pc:${t.c}"><b>${t.name}</b><small>${t.type === 'common' ? '항상 지급' : `${have(t)} / ${t.L.length}`}</small></button>`).join('')}</div></div>`
      + `<div class="psPage"><div class="gGrid c${n <= 4 ? 2 : n <= 6 ? 3 : 4}">${T.L.map(tile).join('')}</div></div>`
      + `<aside class="psDetail${T.type === 'strat' ? ' st' : ''}"><div class="dtBody"><div class="dtArt">${pick === 'reinf' ? `<span class="duo solo">${sgi(pick)}</span>` : art(pick)}</div><i class="dtType">${typeName(pick)}${wtTag(pick)}</i><h3>${esc(nameOf(pick))}</h3><p>${esc(gearDesc(pick))}</p>${specHtml(specRows(pick))}</div>`
      + `<div class="dtAct">${own ? `<div class="dtHave">${CHECK}${T.type === 'common' ? '모든 대원 공통' : '보유 중 · 출격 준비에서 고르기'}</div>` : `<div class="dtLock two">${LOCK}<span>${esc(eco.where(T.type, pick))}</span></div>`}</div></aside></div>`;
  }
  const setTab = (i) => { tab = (i + TABS.length) % TABS.length; pick = TABS[tab].L[0]; audio?.hudBlip?.(1); render(); };
  box?.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]'), g = e.target.closest('[data-g]');
    if (t) { if (+t.dataset.t !== tab) setTab(+t.dataset.t); } else if (g && g.dataset.g !== pick) { pick = g.dataset.g; audio?.hudBlip?.(1); render(); }
  });
  return { render, key(code) { const d = code === 'ArrowRight' ? 1 : code === 'ArrowLeft' ? -1 : 0; if (!d) return false; setTab(tab + d); return true; } };
}
