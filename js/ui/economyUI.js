// 스토어 (패스 표지 · 스트라타젬 상점 문) → 패스 화면 (단계별 페이지 · 보상 상세 · 매일 미션) / 상점 화면 (종류별 · 설명) · 지갑 · 장비 카드 잠금 표시
//   그림 assets/ui/pass/<이름>.webp 는 게임 속 3D 모델을 그대로 찍은 것 · 스트라타젬은 아이콘 + 모델 그림을 나란히 (공중 지원은 아이콘만)
import { PASSES, SHOP, SHOP_CATS, START, CUR, DAILY_REFILLS, missionText, msToMidnight, NEED_PER_TIER } from '../meta/economy.js';
import { STRATAGEMS, PICKABLE, arrows, CAT_NAME, CAT_COLOR, iconOf, colorOf, descOf, factsOf, hasModel } from '../modes/stratagems.js';
import { WEAPONS, ARMOR, capText } from '../weapons/config.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICON = {
  credits: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6 6 1-4.5 4.4 1 6.6L12 17l-5.5 3 1-6.6L3 9l6-1z"/></svg>',
  tokens: '<svg viewBox="0 0 24 24"><path d="M12 2l8 4.5v11L12 22l-8-4.5v-11z"/><path d="M8 12l3 3 5-6" stroke="#111" stroke-width="2" fill="none"/></svg>',
  coins: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#111" stroke-width="1.6"/></svg>',
};
export const curChip = (k, n, plus = false) => `<span class="cur ${k}"><i>${ICON[k]}</i>${plus && n > 0 ? '+' : ''}${(n | 0).toLocaleString()}<small>${CUR[k]}</small></span>`;
const TYPE = { primary: '주무기', secondary: '보조무기', grenade: '수류탄', strat: '지원 무기', boost: '능력치 증강' };
const typeOf = (it) => it.type === 'strat' ? CAT_NAME[STRATAGEMS[it.key]?.cat] || TYPE.strat : TYPE[it.type];
const IMG = 'assets/ui/pass/';
const pic = (k, cls = 'art') => `<img class="${cls}" src="${IMG}${k}.webp" alt="" loading="lazy" decoding="async" draggable="false">`;
const sgi = (k) => `<span class="sgi" style="--c:${colorOf(k)}">${iconOf(k)}</span>`;
// 스트라타젬: 게임 속 호출 목록과 같은 아이콘 + 모델 그림 (공중 지원은 아이콘만)
const duo = (k) => hasModel(k) ? `<span class="duo">${sgi(k)}${pic(k)}</span>` : `<span class="duo solo">${sgi(k)}</span>`;
const art = (k) => STRATAGEMS[k] ? duo(k) : pic(k);
const LOCK = '<svg class="lk" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.2 0h5.6V7a2.8 2.8 0 0 0-5.6 0z"/></svg>';
const CHEV = (d) => `<svg class="chev" viewBox="0 0 24 24"><path d="${d < 0 ? 'M15.5 4L7.5 12l8 8' : 'M8.5 4l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="2.8"/></svg>`;
const CHECK = '<svg class="ck" viewBox="0 0 24 24"><path d="M4 12.5l5.2 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
// 패스마다 표지 그림 · 대표 색 · 한 줄 소개
const LOOK = {
  base: { c: '#7fb4e6', tag: '모든 대원의 기본 보급' },
  v1: { c: '#ff7a45', tag: '폭발 무기 · 전술핵 · 지뢰' },
  v2: { c: '#4fc9c4', tag: '공수 차량 · 전차' },
};
// 능력치 증강: 무엇이 얼마나 (+ 늘어남 / − 줄어듦) · 그림 기호
const BST = {
  hp: ['체력', '+', '<path d="M12 21C5 15.5 2.5 12 2.5 8.3A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 9.5 1.7C21.5 12 19 15.5 12 21z"/>'],
  armor: ['받는 피해', '−', '<path d="M12 2l8.5 3v6.5c0 5-3.5 8.5-8.5 10.5-5-2-8.5-5.5-8.5-10.5V5z"/>'],
  reload: ['재장전 시간', '−', '<path d="M12 3a9 9 0 1 0 9 9h-3a6 6 0 1 1-6-6v3.5L17.5 5 12 .5z"/>'],
  move: ['이동 속도', '+', '<path d="M3 5l7 7-7 7h4l7-7-7-7zM11 5l7 7-7 7h4l7-7-7-7z"/>'],
  cd: ['스트라타젬 대기 시간', '−', '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm-1.3 2.5h2.600v4l3 2.3-1.600 2-4-3.1z"/>'],
  grenade: ['수류탄', '+', '<path d="M9 2h6v2h3.5v7H17V6.5h-2V8a7 7 0 1 1-6 0z"/>'],
  blast: ['받는 폭발 피해', '−', '<path d="M12 2l8.5 3v6.5c0 5-3.5 8.5-8.5 10.5-5-2-8.5-5.5-8.5-10.5V5zm0 4.5l-1.3 3.200-3.400-.5 2.1 2.700-2.1 2.700 3.400-.5L12 17.3l1.3-3.200 3.400.5-2.1-2.700 2.1-2.700-3.400.5z" fill-rule="evenodd"/>'],
  boom: ['내 폭발 피해', '+', '<path d="M12 1l2.3 6 6-2.3L18 10.700l6 2.3-6 1.700 2.3 6.3-6.3-2.700L12 24l-2-5.700L3.700 21 6 14.700 0 13l6-2.3L3.700 4.700l6 2.3z"/>'],
  veh: ['차량 체력', '+', '<path d="M2.5 13l2.200-5.5h9.5l3.3 4H22v5h-2.200a2.800 2.800 0 0 0-5.600 0H9.800a2.800 2.800 0 0 0-5.600 0H2.5z"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>'],
  crash: ['탑승자 충돌 피해', '−', '<path d="M3 3h3v18H3zM8.5 11h6V7l6.5 5-6.5 5v-4h-6z" transform="matrix(-1 0 0 1 24 0)"/>'],
  vcd: ['차량 대기 시간', '−', '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm-1.3 2.5h2.600v4l3 2.3-1.600 2-4-3.1z"/>'],
};
const bVal = (k, v) => k === 'grenade' ? `+${v}개` : `${BST[k][1]}${Math.round(v * 100)}%`;
const bIcon = (k) => `<svg class="bi" viewBox="0 0 24 24">${BST[k][2]}</svg>`;
const secs = (n) => n >= 60 ? `${Math.floor(n / 60)}분${n % 60 ? ` ${n % 60}초` : ''}` : `${n}초`;
const hhmm = (ms) => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)}시간 ${m % 60}분`; };

export function setupEconomyUI(eco, { audio, onChange } = {}) {
  let msgT = 0;
  const msg = (id, t, ok = false) => { const el = $(id); if (!el) return; el.textContent = t || ''; el.classList.toggle('ok', ok); clearTimeout(msgT); if (t) msgT = setTimeout(() => { el.textContent = ''; }, 3500); };
  const wallet = () => { const e = eco.e; return curChip('credits', e.credits) + curChip('tokens', e.tokens) + curChip('coins', e.coins); };

  // ───── 스토어: 표지 카드 + 스트라타젬 상점 → 패스 화면: 단계별 페이지 + 상세 칸 (매일 미션은 패스 화면 안) ─────
  let view = null;   // null: 스토어 목록 · 'shop': 스트라타젬 상점 · 패스 id: 그 패스 화면
  let cat = SHOP_CATS[0], spick = null;   // 상점: 보고 있는 종류 · 고른 스트라타젬
  let page = 0, pick = null, got = null, slide = 0;   // 보고 있는 페이지(단계) · 'daily' = 매일 미션, 고른 보상, 방금 산 보상, 넘긴 방향
  const passOf = (id) => PASSES.find(p => p.id === id);
  const count = (P) => { const n = P.tiers.flat(); return [n.filter(it => eco.ownsItem(it)).length, n.length]; };
  const price = (k, n, have) => `<span class="pr ${k}${have < n ? ' short' : ''}"><i>${ICON[k]}</i>${n.toLocaleString()}</span>`;
  // 처음 열 페이지: 아직 살 것이 남은 열린 단계
  const firstPage = (P) => { let last = 0; for (let t = 0; t < P.tiers.length; t++) { if (!eco.tierOpen(P, t)) break; last = t; if (P.tiers[t].some(it => !eco.ownsItem(it))) return t; } return last; };
  const order = (T) => [...T.filter(it => it.type !== 'boost'), ...T.filter(it => it.type === 'boost')];
  function openPage(p) {
    const P = passOf(view), n = P.tiers.length, i = page === 'daily' ? n : page, j = p === 'daily' ? n : p;
    slide = Math.sign(j - i); page = p;
    if (p !== 'daily') { const T = order(P.tiers[p]); pick = (T.find(it => !eco.ownsItem(it)) || T[0]).id; }
  }

  const dailyHtml = () => {
    const D = eco.daily();
    return `<div class="dyHead"><b>매일 미션</b><span>깨면 미션 토큰을 받습니다 · 초기화까지 ${hhmm(msToMidnight())}</span></div><div class="dmList">`
      + D.list.map(m => `<div class="dm${m.done ? ' done' : ''}"><b>${esc(missionText(m))}</b><small>${m.n} / ${m.goal}</small>${m.done ? `<em class="ok">${CHECK}완료</em>` : `<em><i>${ICON.tokens}</i>+${m.tok}</em>`}<span class="dmBar"><i style="width:${Math.round(m.n / m.goal * 100)}%"></i></span></div>`).join('')
      + `</div><p class="dyNote">${D.list.every(m => m.done) ? '오늘 미션을 모두 끝냈습니다. 자정에 새 미션이 나옵니다.' : `5개를 모두 깨면 새 미션 5개가 나옵니다 · 오늘 새로 받기 ${D.refills}/${DAILY_REFILLS}`}</p>`;
  };

  const storeHtml = () => {
    const e = eco.e;
    return '<div class="stWrap"><div class="stCovers">' + PASSES.map(P => {
      const own = eco.ownsPass(P.id), [g, n] = count(P), L = LOOK[P.id], can = !own && e.credits >= P.price;
      return `<button class="cover${own ? ' own' : ''}" data-pass="${P.id}" style="--pc:${L.c}"><img src="${IMG}cover_${P.id}.webp" alt="" draggable="false"><i class="cvNo">${esc(P.en.split(' · ')[0])}</i>`
        + `<em class="cvTag${own ? ' on' : ''}">${P.id === 'base' ? '기본 지급' : own ? '보유 중' : LOCK + '잠김'}</em>`
        + `<span class="cvTxt"><b>${esc(P.name.split(': ')[1])}</b><small>${esc(L.tag)}</small>`
        + (own ? `<span class="cvBar"><u style="width:${g / n * 100}%"></u></span><span class="cvNum"><span>${P.tiers.length}단계</span><span>보상 <b>${g}</b> / ${n}</span></span>`
          : `<span class="cvBuy${can ? ' can' : ''}">${price('credits', P.price, e.credits)}<span>${can ? '지금 열 수 있음' : `${(P.price - e.credits).toLocaleString()} 모자람`}</span></span>`)
        + '</span></button>'; }).join('')
      + '</div><div class="stSide">' + (() => { const n = SHOP.filter(x => e.strat[x.key]).length, can = SHOP.filter(x => !e.strat[x.key] && e.coins >= x.cost).length;
        return `<button class="cover shopDoor" data-shopdoor style="--pc:#f0c040"><img src="${IMG}cover_shop.webp" alt="" draggable="false"><i class="cvNo">STRATAGEM</i><em class="cvTag on">${n} / ${SHOP.length} 보유</em>`
          + `<span class="cvTxt"><b>스트라타젬 상점</b><small>${SHOP_CATS.map(c => CAT_NAME[c]).join(' · ')}</small><span class="cvBuy${can ? ' can' : ''}">${price('coins', e.coins, 0)}<span>${n === SHOP.length ? '모두 모았습니다' : can ? `지금 살 수 있는 것 ${can}개` : '들어가서 둘러보기'}</span></span></span></button>`; })()
      + '<div class="stEarn"><p><i class="credits">' + ICON.credits + '</i>차저 10 · 기가 워커 50 · 샘플 20 → 패스 열기</p><p><i class="tokens">' + ICON.tokens + '</i>매일 미션 → 패스 안의 보상</p><p><i class="coins">' + ICON.coins + '</i>판이 끝날 때 성과만큼 → 스트라타젬</p></div></div></div>';
  };

  // ───── 스트라타젬 상점: 종류별 · 코인으로 사는 것은 큰 카드, 기본 지급 · 패스 보상은 아래 줄 ─────
  const inCat = (c) => ({ buy: SHOP.filter(x => STRATAGEMS[x.key].cat === c), etc: PICKABLE.filter(k => STRATAGEMS[k].cat === c && !SHOP.some(x => x.key === k)) });
  const passHas = (k) => { for (const P of PASSES) for (let t = 0; t < P.tiers.length; t++) if (P.tiers[t].some(it => it.type === 'strat' && it.key === k)) return [P, t]; return null; };
  function openCat(c) { const i = SHOP_CATS.indexOf(cat), j = SHOP_CATS.indexOf(c); slide = Math.sign(j - i); cat = c; const L = inCat(c); spick = (L.buy.find(x => !eco.e.strat[x.key]) || L.buy[0]).key; }
  const shopHtml = () => {
    const e = eco.e, L = inCat(cat), S = STRATAGEMS[spick], x = SHOP.find(q => q.key === spick), own = eco.ownsStrat(spick), ph = !x && passHas(spick);
    const card = ({ key: k, cost }) => { const has = !!e.strat[k], can = !has && e.coins >= cost;
      return `<button class="tile shCard${has ? ' own' : ''}${can ? ' can' : ''}${k === spick ? ' sel' : ''}${k === got ? ' got' : ''}" data-sp="${k}">${duo(k)}<b>${esc(STRATAGEMS[k].name)}</b><small>대기 ${secs(STRATAGEMS[k].cd)}</small>${has ? `<em class="have">${CHECK}보유</em>` : price('coins', cost, e.coins)}</button>`; };
    const chip = (k) => { const has = eco.ownsStrat(k), P = passHas(k); return `<button class="shChip${has ? ' own' : ''}${k === spick ? ' sel' : ''}" data-sp="${k}" style="--c:${colorOf(k)}">${sgi(k)}<span><b>${esc(STRATAGEMS[k].name)}</b><small>${has ? '보유' : P ? `VOL ${P[0].en.match(/\d/)[0]} · ${P[1] + 1}단계` : ''}</small></span></button>`; };
    let act;
    if (x && !e.strat[spick]) { const can = e.coins >= x.cost; act = `<button class="dtBuy${can ? '' : ' no'}" data-shop="${spick}">${price('coins', x.cost, e.coins)}<span>${can ? '구매' : `코인 ${(x.cost - e.coins).toLocaleString()} 모자람`}</span></button>`; }
    else if (x || own) act = `<div class="dtHave">${CHECK}${START.strat.includes(spick) ? '기본 지급' : '보유 중'} · 장비 화면에서 고르기</div>`;
    else act = ph ? `<small class="dtHint">${esc(ph[0].name)} ${ph[1] + 1}단계 보상입니다</small><button class="dtBuy ghost" data-goto="${ph[0].id}:${ph[1]}">패스에서 보기</button>` : '';
    const n = L.buy.length;
    return `<div class="psWrap shWrap" style="--pc:${CAT_COLOR[cat]};--cv:url(${IMG}cover_shop.webp)"><div class="psHead"><button class="psBack" data-back aria-label="스토어로">${CHEV(-1)}</button><div class="psName"><i>코인</i><b>스트라타젬 상점</b><small>${SHOP.filter(q => e.strat[q.key]).length} / ${SHOP.length} 보유</small></div><div class="psTabs shTabs">`
      + SHOP_CATS.map(c => { const Q = inCat(c).buy; return `<button class="${c === cat ? 'sel' : ''}" data-cat="${c}" style="--pc:${CAT_COLOR[c]}"><b>${CAT_NAME[c]}</b><u>${Q.map(q => `<i class="${e.strat[q.key] ? 'on' : ''}"></i>`).join('')}</u></button>`; }).join('')
      + `</div></div><div class="psPage${slide ? slide > 0 ? ' inR' : ' inL' : ''}"><div class="shGrid n${n}">${L.buy.map(card).join('')}</div>${L.etc.length ? `<div class="shEtc"><h5>기본 지급 · 패스 보상</h5><div class="shChips">${L.etc.map(chip).join('')}</div></div>` : ''}</div>`
      + `<aside class="psDetail st"><div class="dtBody"><div class="dtArt">${duo(spick)}</div><i class="dtType">${CAT_NAME[S.cat]}</i><h3>${esc(S.name)}</h3><p>${esc(descOf(spick))}</p>${statsHtml({ type: 'strat', key: spick })}</div><div class="dtAct">${act}</div></aside></div>`;
  };

  // 상세 칸: 능력치 표
  function statsHtml(it) {
    const rows = [];
    if (it.type === 'boost') {
      const now = eco.boosts()[it.key] || 0, own = eco.ownsItem(it) && eco.ownsPass(view);
      rows.push([BST[it.key][0], bVal(it.key, it.v), 1], [own ? '지금 합계' : '산 뒤 합계', (own || !now ? '' : `<s>${bVal(it.key, now)}</s> `) + bVal(it.key, own ? now : now + it.v), 1]);
    } else {
      const S = it.type === 'strat' ? STRATAGEMS[it.key] : null, W = WEAPONS[S ? S.weapon : it.key];
      if (S) rows.push(['호출 코드', `<span class="arr">${arrows(S.code)}</span>`, 1], ['대기 시간', secs(S.cd)]);
      if (W) {
        rows.push(['피해', W.pellets ? `${W.damage} × ${W.pellets}` : (W.direct || W.damage).toLocaleString()]);
        if (W.kind === 'throw') rows.push(['개수', `${W.count}개`]); else rows.push(['탄약', W.disposable ? '일회용 2개 · 한 발씩' : capText(W), 1]);
        if (W.radius) rows.push(['폭발 반경', `${W.radius}m`]); else if (W.mag > 1) rows.push(['연사', `분당 ${W.rpm}`]); else rows.push(['재장전', `${W.reload}초`]);
      } else if (S) for (const f of factsOf(it.key)) rows.push(f);
      const pen = W ? W.pen : S?.pen; if (pen != null) rows.push(['장갑 관통', `<span class="pen p${pen}">${ARMOR[pen]}</span>`]);
    }
    return '<dl>' + rows.map(([k, v, wide]) => `<div${wide ? ' class="wide"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>';
  }
  function detailHtml(P) {
    const e = eco.e, own = eco.ownsPass(P.id), [g, n] = count(P);
    let top = '', act = '', st = false;
    if (page === 'daily') {
      top = `<div class="dtArt flat"><span class="bigTok">${ICON.tokens}</span></div><i class="dtType">미션 토큰</i><h3>${e.tokens.toLocaleString()}개 보유</h3><p>매일 미션을 깨면 받습니다. 모든 패스에서 보상을 살 때 같이 씁니다.</p>`;
      act = `<button class="dtBuy ghost" data-pg="${firstPage(P)}">보상 보러 가기</button>`;
    } else {
      const it = P.tiers[page].find(x => x.id === pick) || order(P.tiers[page])[0], has = own && eco.ownsItem(it), open = eco.tierOpen(P, page);
      st = it.type === 'strat';
      top = `<div class="dtArt">${it.type === 'boost' ? `<span class="bigB">${bIcon(it.key)}<b>${bVal(it.key, it.v)}</b></span>` : art(it.key)}</div><i class="dtType">${typeOf(it)}</i><h3>${esc(it.name)}</h3><p>${esc(it.type === 'strat' ? descOf(it.key) : (it.desc || '').replace(/^(주무기|보조무기|수류탄|지원 무기|공중 지원) · /, ''))}</p>${statsHtml(it)}`;
      if (has) act = `<div class="dtHave">${CHECK}보유 중${it.type === 'boost' ? ' · 항상 적용' : ' · 장비 화면에서 고르기'}</div>`;
      else if (!own) act = '';
      else if (!open) act = `<div class="dtLock">${LOCK}${page}단계 보상을 더 사면 열립니다</div>`;
      else { const can = e.tokens >= it.cost; act = `<button class="dtBuy${can ? '' : ' no'}" data-item="${it.id}">${price('tokens', it.cost, e.tokens)}<span>${can ? '구매' : `토큰 ${it.cost - e.tokens}개 모자람`}</span></button>`; }
    }
    if (!own) { const can = e.credits >= P.price; act = `<small class="dtHint">패스를 열면 보상 ${n}개를 토큰으로 살 수 있습니다</small><button class="dtBuy${can ? '' : ' no'}" data-buypass="${P.id}">${price('credits', P.price, e.credits)}<span>${can ? '패스 열기' : `크레딧 ${(P.price - e.credits).toLocaleString()} 모자람`}</span></button>`; }
    return `<aside class="psDetail${st ? ' st' : ''}"><div class="dtBody">${top}</div><div class="dtAct">${act}</div></aside>`;
  }
  function pageHtml(P) {
    if (page === 'daily') return `<div class="psPage daily${slide ? slide > 0 ? ' inR' : ' inL' : ''}">${dailyHtml()}</div>`;
    const own = eco.ownsPass(P.id), open = eco.tierOpen(P, page), T = order(P.tiers[page]), w = T.filter(it => it.type !== 'boost').length, e = eco.e;
    const have = P.tiers[page].filter(it => eco.ownsItem(it)).length, need = Math.max(0, NEED_PER_TIER - have), last = page === P.tiers.length - 1;
    const tiles = T.map(it => { const has = own && eco.ownsItem(it), can = own && open && !has && e.tokens >= it.cost, B = it.type === 'boost';
      return `<button class="tile ${B ? 'bst' : 'wpn'}${has ? ' own' : ''}${can ? ' can' : ''}${it.id === pick ? ' sel' : ''}${it.id === got ? ' got' : ''}" data-tile="${it.id}">${B ? bIcon(it.key) : art(it.key)}<i>${typeOf(it)}</i>${B ? `<strong>${bVal(it.key, it.v)}</strong>` : ''}<b>${esc(it.name)}</b>${has ? `<em class="have">${CHECK}보유</em>` : price('tokens', it.cost, own ? e.tokens : Infinity)}</button>`; }).join('');
    const note = !own ? '미리 보기 · 패스를 열어야 살 수 있습니다' : !open ? `${LOCK}${page}단계에서 ${NEED_PER_TIER}개를 사면 열립니다` : have === T.length ? '이 단계를 모두 모았습니다' : last ? '마지막 단계입니다' : need ? `${need}개 더 사면 ${page + 2}단계가 열립니다` : `${page + 2}단계가 열렸습니다`;
    return `<div class="psPage${slide ? slide > 0 ? ' inR' : ' inL' : ''}${own && open ? '' : ' shut'}"><div class="tiles w${w}">${tiles}</div><div class="psFoot"><button data-pg="${page - 1}" ${page ? '' : 'disabled'} aria-label="앞 단계">${CHEV(-1)}</button><div>${last || !own || !open ? '' : `<span class="pips">${Array.from({ length: NEED_PER_TIER }, (_, i) => `<u class="${i < have ? 'on' : ''}"></u>`).join('')}</span>`}${note}</div><button data-pg="${page + 1}" ${last ? 'disabled' : ''} aria-label="다음 단계">${CHEV(1)}</button></div></div>`;
  }
  const passHtml = (P) => {
    const own = eco.ownsPass(P.id), [g, n] = count(P), D = eco.daily();
    return `<div class="psWrap" style="--pc:${LOOK[P.id].c};--cv:url(${IMG}cover_${P.id}.webp)"><div class="psHead"><button class="psBack" data-back aria-label="스토어로">${CHEV(-1)}</button><div class="psName"><i>${esc(P.en.split(' · ')[0])}</i><b>${esc(P.name.split(': ')[1])}</b><small>보상 ${g} / ${n}</small></div><div class="psTabs">`
      + P.tiers.map((T, t) => { const open = own && eco.tierOpen(P, t), h = T.filter(it => eco.ownsItem(it)).length;
        return `<button class="${t === page ? 'sel' : ''}${open ? '' : ' shut'}" data-pg="${t}"><b>${open ? '' : LOCK}${t + 1}<span>단계</span></b><u>${T.map((_, i) => `<i class="${own && i < h ? 'on' : ''}"></i>`).join('')}</u></button>`; }).join('')
      + `<button class="dy${page === 'daily' ? ' sel' : ''}" data-pg="daily"><b>매일 미션</b><small>${D.list.filter(m => m.done).length} / ${D.list.length} 완료</small></button></div></div>${pageHtml(P)}${detailHtml(P)}</div>`;
  };
  function renderPass() {
    if (!$('pPass')) return;
    $('ecoWallet').innerHTML = wallet();
    const P = view && passOf(view);
    $('storeBody').innerHTML = view === 'shop' ? shopHtml() : P ? passHtml(P) : storeHtml();
    slide = 0; got = null;
  }
  const buyMsg = (err, ok) => { audio?.hudBlip?.(err ? 0 : 1); renderPass(); onChange?.(); msg('ecoMsg', err || ok, !err); };
  const backToStore = () => { view = null; audio?.hudBlip?.(1); renderPass(); };
  $('pPass')?.addEventListener('click', (ev) => {
    const on = (a) => ev.target.closest(`[data-${a}]`);
    let b;
    if ((b = on('shop'))) { const k = b.dataset.shop, err = eco.buyStrat(k); if (!err) got = k; return buyMsg(err, `${STRATAGEMS[k].name} 구매 완료 · 장비에서 고를 수 있습니다`); }
    if (on('shopdoor')) { view = 'shop'; openCat(cat); slide = 0; audio?.hudBlip?.(1); return renderPass(); }
    if ((b = on('cat'))) { if (cat === b.dataset.cat) return; openCat(b.dataset.cat); audio?.hudBlip?.(1); return renderPass(); }
    if ((b = on('sp'))) { if (spick === b.dataset.sp) return; spick = b.dataset.sp; audio?.hudBlip?.(1); return renderPass(); }
    if ((b = on('goto'))) { const [id, t] = b.dataset.goto.split(':'); view = id; page = +t; openPage(+t); pick = 's:' + spick; slide = 0; audio?.hudBlip?.(1); return renderPass(); }
    if ((b = on('pass'))) { view = b.dataset.pass; page = 0; openPage(firstPage(passOf(view))); slide = 0; audio?.hudBlip?.(1); return renderPass(); }
    if (on('back')) return backToStore();
    if ((b = on('pg'))) { if (b.disabled) return; openPage(b.dataset.pg === 'daily' ? 'daily' : +b.dataset.pg); audio?.hudBlip?.(1); return renderPass(); }
    if ((b = on('tile'))) { if (pick === b.dataset.tile) return; pick = b.dataset.tile; audio?.hudBlip?.(1); return renderPass(); }
    if ((b = on('buypass'))) return buyMsg(eco.buyPass(b.dataset.buypass), `${passOf(view).name.split(': ')[1]} 패스를 열었습니다`);
    if ((b = on('item'))) { const id = b.dataset.item, item = passOf(view).tiers.flat().find(x => x.id === id), err = eco.buyItem(view, id); if (!err) got = id; return buyMsg(err, `${item.name} 획득!`); }
  });
  // 키보드: ← → 페이지 · Esc 스토어로
  function key(code) {
    if (!view) return false;
    if (code === 'Escape' || code === 'Backspace') { backToStore(); return true; }
    const d = code === 'ArrowRight' ? 1 : code === 'ArrowLeft' ? -1 : 0; if (!d) return false;
    if (view === 'shop') { const c = SHOP_CATS[SHOP_CATS.indexOf(cat) + d]; if (c) { openCat(c); audio?.hudBlip?.(1); renderPass(); } return true; }
    const n = passOf(view).tiers.length, i = (page === 'daily' ? n : page) + d; if (i < 0 || i > n) return true;
    openPage(i === n ? 'daily' : i); audio?.hudBlip?.(1); renderPass(); return true;
  }
  const toStore = () => { view = null; };

  // ───── 장비 카드: 잠금 표시 ─────
  function decorateGear() {
    for (const c of document.querySelectorAll('.gearCard[data-gun]')) { const own = eco.ownsPrimary(c.dataset.gun); c.classList.toggle('locked', !own); c.dataset.where = own ? '' : '🔒 ' + eco.where('primary', c.dataset.gun); }
    for (const c of document.querySelectorAll('.gearCard[data-sec]')) { const own = eco.ownsSecondary(c.dataset.sec); c.classList.toggle('locked', !own); c.dataset.where = own ? '' : '🔒 ' + eco.where('secondary', c.dataset.sec); }
    for (const c of document.querySelectorAll('.gearCard[data-nade]')) { const own = eco.ownsGrenade(c.dataset.nade); c.classList.toggle('locked', !own); c.dataset.where = own ? '' : '🔒 ' + eco.where('grenade', c.dataset.nade); }
  }
  return { renderPass, decorateGear, wallet, toStore, key };
}
