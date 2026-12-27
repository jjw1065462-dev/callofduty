// 해방 전쟁 화면: 글귀(주요 명령 · 속보) · 로비 전황 카드 · 전황 보고 창(그동안 바뀐 것 · 명령 보상) · 안내 창
//   규칙은 meta/war.js · 서버는 meta/warNet.js · 지도는 warMap.js
import { STATES, REGIONS } from '../meta/operations.js';
import { KIND_NAME } from '../modes/difficulty.js';
import { DAY, HOUR } from '../meta/war.js';
import { ICON } from './economyUI.js';

const K_SEEN = 'cf_war_news', K_HELP = 'cf_war_help';
const name = (st) => STATES[st]?.n || '', kind = (k) => k === 'walker' ? '워커' : `${KIND_NAME[k] || ''} 워커`, num = (n) => Math.round(n).toLocaleString();
const TOK = (n) => `<span class="wTok"><i>${ICON.tokens}</i>${n}</span>`;
export const pc = (v) => v >= 100 ? '100' : v < 10 ? (Math.floor(v * 100) / 100).toFixed(2) : (Math.floor(v * 10) / 10).toFixed(1);
export function leftText(ms) {
  if (ms <= 0) return '곧 끝남';
  const d = Math.floor(ms / DAY), h = Math.floor(ms / HOUR) % 24, m = Math.floor(ms / 60e3) % 60;
  return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m}분` : `${Math.max(1, m)}분`;
}
export const agoText = (ms) => ms < 90e3 ? '방금' : ms < HOUR ? `${Math.round(ms / 60e3)}분 전` : ms < DAY ? `${Math.floor(ms / HOUR)}시간 전` : `${Math.floor(ms / DAY)}일 전`;
// 주요 명령: 한 줄 · 설명 · 얼마나 왔는지
export function orderText(m) {
  return m.k === 'lib' ? `${name(m.a)} 해방` : m.k === 'kill' ? `${kind(m.a)} ${num(m.g)}마리 처치` : m.k === 'mis' ? `난이도 ${m.a} 이상 임무 ${m.g}회 성공` : m.k === 'reg' ? `${REGIONS[m.a] || ''}에서 임무 ${m.g}회 성공` : m.k === 'smp' ? `샘플 ${num(m.g)}개 확보` : '다음 명령 대기';
}
export function orderDesc(m) {
  return m.k === 'lib' ? `${name(m.a)}의 감염체 거점을 무너뜨리고 보급선을 연결합니다. 모든 대원의 해방도를 이곳에 모으세요.`
    : m.k === 'kill' ? `${kind(m.a)} 무리가 전선 곳곳에서 불어나고 있습니다. 어느 주에서 잡아도 모두 셈합니다.`
    : m.k === 'mis' ? `적 주력을 흔들려면 위험한 곳을 쳐야 합니다. 난이도 ${m.a} 이상이면 어느 주든 셈합니다.`
    : m.k === 'reg' ? `${REGIONS[m.a] || ''} 전선이 밀리고 있습니다. 이 권역의 주에서 임무를 성공시키세요.`
    : m.k === 'smp' ? '연구소가 새 시료를 기다립니다. 샘플은 줍고 탈출까지 성공해야 셈합니다.' : '';
}
export const orderPct = (m, war) => m.k === 'lib' ? war.look(m.a).own ? 100 : war.look(m.a).pct : Math.min(100, m.n / m.g * 100);
export const orderNum = (m, war) => m.k === 'lib' ? `${pc(orderPct(m, war))}%` : `${num(m.n)} / ${num(m.g)}`;
const NEWS = {
  war: (l) => `제${l.x || 1}차 해방 전쟁 개시`, lib: (l) => `${name(l.st)} 해방 — 전선이 넓어졌습니다`, lost: (l) => `${name(l.st)} 함락 — 해방도 절반에서 다시 시작합니다`,
  atk: (l) => `${name(l.st)}에 감염체 대규모 접근 — 방어전 시작`, def: (l) => `${name(l.st)} 방어 성공`, mok: () => '주요 명령 완수', mof: () => '주요 명령 실패', win: () => '전 지역 해방 — 전쟁에서 이겼습니다',
};
export const newsText = (l) => NEWS[l.k]?.(l) || '';
const GOOD = { lib: 1, def: 1, mok: 1, win: 1 }, BAD = { lost: 1, atk: 1, mof: 1 };
const tone = (l) => GOOD[l.k] ? 'good' : BAD[l.k] ? 'bad' : '';
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

// o: { war(WarNet), eco, audio, openMap(pointerType) }
export function setupWarNews({ war, eco, audio, openMap }) {
  // ── 로비 카드 ──
  const card = document.createElement('button'); card.id = 'warCard'; card.type = 'button'; card.hidden = true; document.getElementById('campLobby').append(card);
  card.addEventListener('click', (e) => { audio?.init?.(); openMap(e.pointerType || 'mouse'); });
  let cardOn = false, last = '';
  function drawCard() {
    const on = cardOn && war.ready; card.hidden = !on; if (!on) return;
    const W = war.view, T = war.tally(), m = W.mo, A = T.atk, l = W.log[0], now = war.now;
    const h = `<header><b>해방 전쟁</b><small>${war.state === 'offline' ? '오프라인' : `오늘 참전 ${Math.max(W.day.n, 0)}명`}</small></header><div class="wcAll"><b>${T.free}<small> / ${T.all} 해방</small></b><u><i style="width:${T.free / T.all * 100}%"></i></u></div>`
      + (A ? `<div class="wcDef"><small>방어전</small><b>${name(A.st)}</b><em>${pc(A.atk.pct)}%</em><u><i style="width:${A.atk.pct}%"></i></u><p>${leftText(A.atk.left)} 안에 막아야 합니다</p></div>` : '')
      + (m.k && !W.win ? `<div class="wcOrd"><small>주요 명령</small><b>${orderText(m)}</b><u><i style="width:${orderPct(m, war)}%"></i></u><p><span>${orderNum(m, war)}</span><span>${leftText(m.end - now)} 남음</span>${TOK(m.r)}</p></div>` : '')
      + (l && !A ? `<div class="wcNews ${tone(l)}">${newsText(l)}</div>` : '');
    if (h !== last) { last = h; card.innerHTML = h; }
  }
  setInterval(() => { if (!card.hidden) drawCard(); }, 15000);

  // ── 창 (전황 보고 · 안내) ──
  const box = document.createElement('div'); box.id = 'warBox'; box.hidden = true; box.setAttribute('role', 'dialog'); document.body.append(box);
  let done = null;
  const close = () => { if (box.hidden) return; box.hidden = true; box.innerHTML = ''; const f = done; done = null; f?.(); };
  function show(title, sub, body, btns, then) {
    done = then || null; box.innerHTML = `<div class="wbBox"><header><b>${title}</b><small>${sub}</small></header><section>${body}</section><footer>${btns.map((b, i) => `<button type="button" class="btn${i === btns.length - 1 ? ' primary' : ''}" data-i="${i}">${b[0]}</button>`).join('')}</footer></div>`;
    box.hidden = false; box.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; audio?.init?.(); const f = btns[+b.dataset.i][1]; close(); f?.(e.pointerType || 'mouse'); };
  }
  addEventListener('keydown', (e) => { if (box.hidden) return; e.stopImmediatePropagation(); if (e.repeat) return; if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); close(); } }, true);

  // 그동안 바뀐 것 · 명령 보상 · 새 명령. 새로운 것이 있을 때만 → 보여 줬으면 true
  function brief() {
    if (!war.ready || war.state === 'wait' || !box.hidden) return false;
    const W = war.view, seen = ls.get(K_SEEN), got = eco.claimOrders(W.hist), now = war.now;
    const L = W.log.filter(l => l.k !== 'war' && l.t > (seen?.t ?? now - DAY) && !(l.k === 'mok' && got.some(g => g.id === l.x))).slice(0, 5), m = W.mo, fresh = m.k && !W.win && m.id !== seen?.mo;
    if (!L.length && !got.length && !fresh) return false;
    ls.set(K_SEEN, { t: Math.max(W.log[0]?.t || 0, seen?.t || 0), mo: m.id });
    const T = war.tally(), first = !seen;
    show(first ? '해방 전쟁' : '전황 보고', `제${W.w}차 해방 전쟁 · ${T.free} / ${T.all} 해방`,
      (first ? '<p class="wbLead">미국 전역이 감염체에게 넘어갔습니다. 세계 수호 임무를 깨면 그 주의 해방도가 오르고, 모든 대원의 기록이 한 지도에 합쳐집니다.</p>' : '')
      + got.map(g => `<div class="wbGot"><small>주요 명령 완수</small><b>${orderText(g)}</b><span>참여 보상 ${TOK('+' + g.r)}</span></div>`).join('')
      + (L.length ? `<ul class="wbNews">${L.map(l => `<li class="${tone(l)}"><b>${newsText(l)}</b><small>${agoText(now - l.t)}</small></li>`).join('')}</ul>` : '')
      + (fresh ? `<div class="wbOrd"><small>새 주요 명령</small><b>${orderText(m)}</b><p>${orderDesc(m)}</p><span>${leftText(m.end - now)} 남음 · 이루면 참여한 대원 모두에게 ${TOK(m.r)}</span></div>` : ''),
      [['닫기'], ['작전 지도 열기', openMap]]);
    (got.length ? audio?.pickup : audio?.hudBlip)?.call(audio, 1); return true;
  }
  const HELP = [
    ['함께 해방하기', '세계 수호 임무를 성공하면 그 주의 <b>해방도</b>가 오릅니다. 모든 대원의 기록이 합쳐지고, 누구나 같은 지도를 봅니다. 난이도가 높을수록, 특히 작전의 마지막 임무까지 깰수록 많이 오릅니다.'],
    ['전선과 보급선', '해방한 주와 <b>맞닿은 주</b>에만 출격할 수 있습니다. 해방도 100%가 되면 그 주가 해방되고 전선이 이웃 주로 넓어집니다.'],
    ['적 저항', '점령된 주는 시간이 지나면 해방도가 조금씩 줄어듭니다. 이웃한 주를 모두 해방해 <b>포위</b>하면 저항이 멈춥니다.'],
    ['방어전', '적은 해방한 주를 되찾으러 옵니다. <b>제한 시간</b> 안에 그 주의 임무를 깨서 방어도를 채우지 못하면 주를 잃고 해방도 절반에서 다시 시작합니다.'],
    ['주요 명령', '모두가 함께 채우는 목표입니다. 기간 안에 이루면, 그동안 임무를 한 번이라도 깬 대원 모두가 <b>미션 토큰</b>을 받습니다.'],
    ['계정', '로그인한 대원의 임무만 전선에 반영됩니다. 게스트로 깬 임무는 이 기기에 7일 동안 남아 있다가 계정을 만들면 반영됩니다.'],
  ];
  function help(then) { ls.set(K_HELP, 1); show('해방 전쟁 안내', '모든 대원이 함께 싸우는 하나의 전선', `<ol class="wbHelp">${HELP.map(([t, d]) => `<li><b>${t}</b><p>${d}</p></li>`).join('')}</ol>`, [['알겠습니다']], then); }
  return { card(on) { cardOn = on; drawCard(); }, refresh: drawCard, brief, help, note: show, get helped() { return !!ls.get(K_HELP); }, get open() { return !box.hidden; }, close };
}
