// 스토어 (패스 목록 · 스트라타젬 상점) → 패스 화면 (안에 매일 미션) · 지갑 · 장비 카드 잠금 표시
import { PASSES, SHOP, CUR, DAILY_REFILLS, missionText, msToMidnight, NEED_PER_TIER } from '../meta/economy.js';
import { STRATAGEMS, iconOf, arrows, CAT_NAME } from '../modes/stratagems.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICON = {
  credits: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6 6 1-4.5 4.4 1 6.6L12 17l-5.5 3 1-6.6L3 9l6-1z"/></svg>',
  tokens: '<svg viewBox="0 0 24 24"><path d="M12 2l8 4.5v11L12 22l-8-4.5v-11z"/><path d="M8 12l3 3 5-6" stroke="#111" stroke-width="2" fill="none"/></svg>',
  coins: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#111" stroke-width="1.6"/></svg>',
};
export const curChip = (k, n, plus = false) => `<span class="cur ${k}"><i>${ICON[k]}</i>${plus && n > 0 ? '+' : ''}${(n | 0).toLocaleString()}<small>${CUR[k]}</small></span>`;
const TYPE = { primary: '주무기', secondary: '보조무기', strat: '지원 무기', boost: '능력치 증강' };
const hhmm = (ms) => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)}시간 ${m % 60}분`; };

export function setupEconomyUI(eco, { audio, onChange } = {}) {
  let msgT = 0;
  const msg = (id, t, ok = false) => { const el = $(id); if (!el) return; el.textContent = t || ''; el.classList.toggle('ok', ok); clearTimeout(msgT); if (t) msgT = setTimeout(() => { el.textContent = ''; }, 3500); };
  const wallet = () => { const e = eco.e; return curChip('credits', e.credits) + curChip('tokens', e.tokens) + curChip('coins', e.coins); };

  // ───── 스토어 패널 → 패스 화면 (매일 미션은 패스 화면 안) ─────
  let view = null;   // null: 스토어 목록 · 패스 id: 그 패스 화면
  const dailyHtml = () => {
    const D = eco.daily();
    return `<div class="clKicker">DAILY · 매일 미션 <span class="ecoNote">새로 받기 ${D.refills}/${DAILY_REFILLS} · 초기화까지 ${hhmm(msToMidnight())}</span></div><div class="dmList">`
      + D.list.map(m => `<div class="dm${m.done ? ' done' : ''}"><b>${esc(missionText(m))}</b><span class="dmBar"><i style="width:${Math.round(m.n / m.goal * 100)}%"></i></span><small>${m.n} / ${m.goal}</small><em>${m.done ? '완료' : '토큰 +' + m.tok}</em></div>`).join('')
      + '</div>' + (D.list.every(m => m.done) ? '<p class="ecoNote">오늘 미션을 모두 끝냈습니다. 자정에 새 미션이 나옵니다.</p>' : '<p class="ecoNote">5개를 모두 깨면 새 미션 5개가 나옵니다 (하루 2번까지).</p>');
  };
  function renderPass() {
    if (!$('pPass')) return;
    const e = eco.e;
    $('ecoWallet').innerHTML = wallet();
    let h = '';
    const P = view && PASSES.find(p => p.id === view);
    if (!P) {   // 스토어: 패스 목록
      h = `<div class="clKicker">STORE · 패스 <span class="ecoNote">패스 안의 보상은 매일 미션으로 받는 미션 토큰으로 삽니다</span></div><div class="storeGrid">`
        + PASSES.map(Q => { const own = eco.ownsPass(Q.id), n = (Q.tiers || []).flat(), got = n.filter(it => eco.ownsItem(it)).length;
          return `<button class="storeCard${own ? ' own' : ''}${Q.soon ? ' soon' : ''}" data-pass="${Q.id}"><i>${esc(Q.en)}</i><b>${esc(Q.name)}</b><span>${esc(Q.desc)}</span>`
            + `<em>${Q.id === 'base' ? `기본 지급 · 보상 ${got} / ${n.length}` : own ? `보유 · 보상 ${got} / ${n.length}` : Q.soon ? `준비 중 · 킬 크레딧 ${Q.price}` : `킬 크레딧 ${Q.price}`}</em></button>`; }).join('')
        + `</div><p class="ecoNote">킬 크레딧: 판이 끝날 때 그 판에서 잡은 차저 10 · 기가 워커 50 · 코인: 판 성과에 따라</p>` + shopHtml();
    } else {    // 패스 화면
      h = `<div class="passHead"><button class="btn small" data-back>← 스토어</button><div><b>${esc(P.name)}</b><span>${esc(P.en)}</span><p>${esc(P.desc)}</p></div></div>` + dailyHtml();
      h += `<div class="clKicker sgKick">REWARDS · 보상 <span class="ecoNote">한 단계에서 보상 ${NEED_PER_TIER}개를 사면 다음 단계가 열림</span></div>`;
      if (!eco.ownsPass(P.id)) {
        h += `<div class="passBuy"><p>${P.soon ? '이 패스의 전용 보상은 아직 준비 중입니다.' : '킬 크레딧으로 이 패스를 사면 안의 보상을 미션 토큰으로 살 수 있습니다.'}</p><button class="btn primary" data-buypass="${P.id}" ${P.soon ? 'disabled' : ''}>${P.soon ? '준비 중' : `킬 크레딧 ${P.price}으로 구매`}</button><small>보유 킬 크레딧 ${e.credits}</small></div>`;
      } else {
        P.tiers.forEach((T, t) => {
          const open = eco.tierOpen(P, t), got = T.filter(it => eco.ownsItem(it)).length;
          h += `<div class="tier${open ? '' : ' locked'}"><div class="tierHead"><b>${t + 1}단계</b><small>${open ? `${got} / ${T.length} 보유` : `${t}단계 보상 ${NEED_PER_TIER}개를 사면 열림`}</small></div><div class="tierItems">`
            + T.map(it => { const own = eco.ownsItem(it), can = open && !own && e.tokens >= it.cost;
              return `<button class="pItem${own ? ' own' : ''}${can ? ' can' : ''}" data-item="${it.id}" ${own || !open ? 'disabled' : ''}><i>${TYPE[it.type]}</i><b>${esc(it.name)}</b><span>${esc(it.desc || '')}</span><em>${own ? '보유' : `토큰 ${it.cost}`}</em></button>`; }).join('')
            + '</div></div>';
        });
      }
    }
    $('storeBody').innerHTML = h;
  }
  $('pPass')?.addEventListener('click', (ev) => {
    const card = ev.target.closest('[data-pass]'), back = ev.target.closest('[data-back]'), bp = ev.target.closest('[data-buypass]'), it = ev.target.closest('[data-item]');
    const sh = ev.target.closest('[data-shop]');
    if (sh) { const err = eco.buyStrat(sh.dataset.shop); audio?.hudBlip?.(err ? 0 : 1); renderPass(); onChange?.(); msg('ecoMsg', err || `${STRATAGEMS[sh.dataset.shop].name} 구매 완료 · 장비에서 고를 수 있습니다`, !err); return; }
    if (card) { view = card.dataset.pass; audio?.hudBlip?.(1); renderPass(); $('pPass').scrollTop = 0; return; }
    if (back) { view = null; audio?.hudBlip?.(1); renderPass(); return; }
    if (bp) { const err = eco.buyPass(bp.dataset.buypass); audio?.hudBlip?.(err ? 0 : 1); renderPass(); onChange?.(); msg('ecoMsg', err || '패스를 샀습니다.', !err); return; }
    if (it) { const P = PASSES.find(p => p.id === view), item = P.tiers.flat().find(x => x.id === it.dataset.item);
      const err = eco.buyItem(view, it.dataset.item); audio?.hudBlip?.(err ? 0 : 1); renderPass(); onChange?.(); msg('ecoMsg', err || `${item.name} 획득!`, !err); }
  });
  const toStore = () => { view = null; };

  // ───── 스토어: 스트라타젬 상점 (코인) ─────
  const shopHtml = () => {
    const e = eco.e;
    return `<div class="clKicker sgKick">STRATAGEMS · 스트라타젬 상점 <span class="ecoNote">코인으로 구매 · 지원 무기 스트라타젬은 기본 지급 패스에서</span></div><div class="sgGrid shopGrid">`
      + SHOP.map(x => { const S = STRATAGEMS[x.key], own = !!e.strat[x.key];
        return `<button class="sgCard shopCard${own ? ' sel' : ''}" data-shop="${x.key}" ${own ? 'disabled' : ''} style="--c:#${S.color.toString(16).padStart(6, '0')}"><i class="ic">${iconOf(x.key)}</i><b>${S.name}</b><span>${arrows(S.code)}</span><small>${CAT_NAME[S.cat]} · ${own ? '보유' : '코인 ' + x.cost}</small></button>`; }).join('')
      + '</div><p class="ecoNote">기관총 · 공중 정밀 타격 · 보급 투하는 처음부터 있습니다.</p>';
  };

  // ───── 장비 카드: 잠금 표시 ─────
  function decorateGear() {
    for (const c of document.querySelectorAll('.gearCard[data-gun]')) { const own = eco.ownsPrimary(c.dataset.gun); c.classList.toggle('locked', !own); c.dataset.where = own ? '' : '🔒 ' + eco.where('primary', c.dataset.gun); }
    for (const c of document.querySelectorAll('.gearCard[data-sec]')) { const own = eco.ownsSecondary(c.dataset.sec); c.classList.toggle('locked', !own); c.dataset.where = own ? '' : '🔒 ' + eco.where('secondary', c.dataset.sec); }
    for (const c of document.querySelectorAll('.gearCard[data-nade]')) { const own = eco.ownsGrenade(c.dataset.nade); c.classList.toggle('locked', !own); c.dataset.where = own ? '' : '🔒 ' + eco.where('grenade', c.dataset.nade); }
  }
  return { renderPass, decorateGear, wallet, toStore };
}
