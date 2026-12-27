// 격납고 화면: 왼쪽 = 기체 사진 + 강화 단계만큼 늘어나는 장비 조각 · 오른쪽 = 강화 4줄 × 4단계 · 샘플로 삼 (마지막 단계만 보스가 남기는 희귀 샘플)
//   사진은 tools/hangar 의 3D 장면을 미리 찍은 것 (게임 중에 3D 를 더 안 불러옴)
import { CRAFT, LINES, TIERS, RARE_TIER } from '../meta/hangar.js';
import { PHOTOS } from './hangarPhotos.js';

const $ = id => document.getElementById(id);
export const SAMPLE_ICON = '<svg viewBox="0 0 24 24"><path d="M9 2h6v2l-.8.6v5.1l5 8.6A2.5 2.5 0 0 1 17 22H7a2.5 2.5 0 0 1-2.2-3.7l5-8.6V4.6L9 4z"/><path d="M8.3 15.5h7.4l2 3.6a.7.7 0 0 1-.6 1H6.9a.7.7 0 0 1-.6-1z" fill="#0c1013" opacity=".55"/></svg>';
// 희귀 샘플: 보스의 뼈 장갑 조각 (뾰족한 결정 셋)
export const RARE_ICON = '<svg viewBox="0 0 24 24"><path d="M12 1l4 6.5-1.6 13L12 23l-2.4-2.5L8 7.5z"/><path d="M4.6 8.5L8 13l.7 8L6 21l-3.4-6.5zM19.4 8.5L16 13l-.7 8 2.7 0 3.4-6.5z"/><path d="M12 3.4V20.6L10.6 19 9.4 7.8z" fill="#0c1013" opacity=".38"/></svg>';
const SAM = (n, rare) => `<span class="smp${rare ? ' rare' : ''}"><i>${rare ? RARE_ICON : SAMPLE_ICON}</i>${(n | 0).toLocaleString()}</span>`;
const ROM = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'];
const CHECK = '<svg viewBox="0 0 24 24"><path d="M4 12.5l5.2 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3.4"/></svg>';
const LIC = {   // 줄 아이콘 (단색)
  pod: '<path d="M12 2l5 5v8l-2 2h-6l-2-2V7zM5 20h14v2H5z"/><path d="M12 6v7M9.4 10.6L12 13.2l2.6-2.6" stroke="#0c1013" stroke-width="1.7" fill="none"/>',
  mag: '<path d="M4 9l2-5h2l2 5v11H4zM14 9l2-5h2l2 5v11h-6z"/><path d="M4 16h6M14 16h6" stroke="#0c1013" stroke-width="1.6"/>',
  sen: '<path d="M4 6h11v2h6v2h-6v3h-3l5 8h-2.6l-3-5-3 5H5.8l4.4-8H4z"/>',
  veh: '<path d="M2 14l2-5h7l3 3h6l2 2v4H2z"/><circle cx="7" cy="18.5" r="2.6" stroke="#0c1013" stroke-width="1.2"/><circle cx="17" cy="18.5" r="2.6" stroke="#0c1013" stroke-width="1.2"/>',
  air: '<path d="M12 3a9 9 0 1 0 9 9h-2.6A6.4 6.4 0 1 1 12 5.6V9l5-4.6L12 0z"/><path d="M12 9v4l3 2" stroke="currentColor" stroke-width="2" fill="none"/>',
  bomb: '<path d="M7 5l2 1.4h2L13 5v3l-1.3 1c1.1 2 1.3 5-1.7 9-3-4-2.8-7-1.7-9L7 8zM16 9l1 .8h1l1-.8v2l-.7.6c.7 1.4.7 3.4-.8 6-1.5-2.6-1.5-4.6-.8-6L16 11z"/>',
  boom: '<path d="M12 1l2.4 6.2L20 4l-2.4 5.6L23 12l-5.4 2.4L20 20l-5.6-3.2L12 23l-2.4-6.2L4 20l2.4-5.6L1 12l5.4-2.4L4 4l5.6 3.2z"/>',
  fast: '<path d="M22 12l-9-3-3-7H8l1.5 7H5L3 6.5H1.5L2.5 12l-1 5.5H3L5 15h4.5L8 22h2l3-7z"/>',
};

export function setupHangarUI(eco, { audio, onChange }) {
  const box = $('pHangar'), view = $('hgView'), dir = 'assets/ui/hangar/';
  let craft = 'cargo', msgT = 0;
  const count = (c) => LINES.filter(L => L.craft === c).reduce((s, L) => s + eco.upLevel(L.k), 0);
  const total = (c) => LINES.filter(L => L.craft === c).length * TIERS;

  const lineHtml = (L) => {
    const n = eco.upLevel(L.k), cost = eco.upNext(L.k), rare = n >= RARE_TIER, short = cost && eco.e[eco.upCur(L.k)] < cost;
    return `<div class="hgLine${n >= TIERS ? ' full' : ''}" data-line="${L.k}"><svg class="hgIc" viewBox="0 0 24 24">${LIC[L.k]}</svg><div class="hgTx" data-w="${L.what}"><b>${L.name}</b><p>${L.desc}</p></div>`
      + (cost ? `<button class="hgBuy${short ? ' short' : ''}${rare ? ' rare' : ''}" data-up="${L.k}" aria-label="${L.name} ${n + 1}단계 강화"><small>${ROM[n]}단계 강화</small>${SAM(cost, rare)}</button>` : `<div class="hgMax">${CHECK}강화 완료</div>`)
      + `<div class="hgTiers"><span>${L.what}</span><ol>${L.t.map((t, i) => `<li class="${i < n ? 'on' : i === n ? 'next' : ''}${i >= RARE_TIER ? ' rare' : ''}"><i>${i < n ? CHECK : ROM[i]}</i><em>${t}</em></li>`).join('')}</ol></div></div>`;
  };
  function render() {
    if (!box) return;
    $('hgWallet').innerHTML = `<span class="cur"><i>${SAMPLE_ICON}</i>${eco.e.samples.toLocaleString()}<small>샘플</small></span><span class="cur rare"><i>${RARE_ICON}</i>${eco.e.rare.toLocaleString()}<small>희귀 샘플</small></span>`;
    $('hgCraft').innerHTML = Object.entries(CRAFT).map(([k, C]) => `<button class="${k === craft ? 'sel' : ''}" data-craft="${k}"><b>${C.name}</b><small>${C.en}</small><u>${Array.from({ length: total(k) }, (_, i) => `<i class="${i < count(k) ? 'on' : ''}"></i>`).join('')}</u></button>`).join('');
    $('hgList').innerHTML = `<div class="hgHead"><b>${CRAFT[craft].name} 강화</b><span>${CRAFT[craft].sub}</span><em>${count(craft)} / ${total(craft)}</em></div>` + LINES.filter(L => L.craft === craft).map(lineHtml).join('');
  }
  // 사진: 기체마다 한 겹, 그 위에 줄마다 지금 단계의 장비 조각 하나 (바뀐 줄만 갈아 끼움)
  function photos(pop) {
    if (!view) return;
    if (!view.firstChild) view.innerHTML = `<div class="hgPh">${Object.keys(CRAFT).map(k => `<div class="hgShot" data-shot="${k}"><img src="${dir}${k}.webp" alt="${CRAFT[k].name}" decoding="async" draggable="false"></div>`).join('')}</div>`;
    for (const k in CRAFT) {
      const sh = view.querySelector(`[data-shot="${k}"]`); sh.classList.toggle('on', k === craft);
      Object.keys(PHOTOS[k]).forEach((l, z) => {
        const n = eco.upLevel(l), old = sh.querySelectorAll(`[data-l="${l}"]`), last = old[old.length - 1];
        if ((last ? +last.dataset.n : 0) === n) return;
        if (!n) { old.forEach(o => o.remove()); return; }
        const [x, y, w, h] = PHOTOS[k][l][n - 1], im = new Image(); Object.assign(im.dataset, { l, n }); im.alt = ''; im.draggable = false; im.decoding = 'async';
        im.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%;z-index:${z + 1}`; if (l === pop) im.className = 'pop';
        im.onload = () => setTimeout(() => old.forEach(o => o.remove()), l === pop ? 420 : 0);   // 새 조각이 다 보인 뒤에 앞 단계를 뺌
        im.src = `${dir}${k}_${l}${n}.webp`; sh.append(im);
      });
    }
  }
  const say = (t, ok) => { const m = $('hgMsg'); m.textContent = t; m.className = 'hgMsg' + (ok ? ' ok' : ''); clearTimeout(msgT); msgT = setTimeout(() => { m.textContent = ''; }, 2600); };
  function pick(k) { if (!CRAFT[k] || k === craft) return; craft = k; photos(); audio?.hudBlip?.(1); render(); }

  box?.addEventListener('click', (e) => {
    const c = e.target.closest('[data-craft]'), u = e.target.closest('[data-up]');
    if (c) return pick(c.dataset.craft);
    if (!u) return;
    const k = u.dataset.up, L = LINES.find(x => x.k === k), err = eco.buyUp(k);
    if (!err) { photos(k); audio?.wristTap?.(); }
    audio?.hudBlip?.(err ? 0 : 1); render(); onChange?.(); say(err || `${L.name} ${ROM[eco.upLevel(k) - 1]}단계 적용 · ${L.what} ${L.t[eco.upLevel(k) - 1]}`, !err);
  });

  return {
    render, open() { render(); photos(); },
    key(code) {
      if (/^Arrow(Left|Right|Up|Down)$/.test(code)) { pick(craft === 'cargo' ? 'jet' : 'cargo'); return true; }
      return false;
    },
  };
}
