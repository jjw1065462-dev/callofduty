// 멀티 M1 로비: '같이 하기' 방 화면 (방 만들기 · 코드로 참가 · 초대 링크 · 명단 · 출격) + 게임 중 분대 목록
//   방장이 지금 있는 맵(기본 항구 · 격리구역 seed)이 작전 맵. 참가자의 맵이 다르면 ?room=코드 로 그 맵을 다시 불러와 자동 참가
import { Net, SQUAD, MAX_PLAYERS, newCode, cleanCode, tagOf } from './net.js';
import { opById } from '../meta/operators.js';

const NAME_KEY = 'cityfront.netName';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function setupCoop({ ver, account, settings, mapOp, onStart, onEnd, toast, audio }) {
  // ── 화면 ──
  const root = document.createElement('div');
  root.id = 'coop'; root.className = 'screen dim'; root.hidden = true;
  root.innerHTML = `
  <div class="panel coopP">
    <div class="coopHead"><b>같이 하기</b><span>합동 정찰 · 최대 ${MAX_PLAYERS}명</span><button class="coopX" data-x aria-label="닫기">✕</button></div>
    <div class="coopPick">
      <label class="coopName">내 이름 <input id="coopName" maxlength="16" autocomplete="off" spellcheck="false"></label>
      <div class="coopRow">
        <button class="btn primary" id="coopHost">방 만들기</button>
        <div class="coopJoin"><input id="coopCode" maxlength="6" placeholder="방 코드 6자리" autocomplete="off" spellcheck="false" autocapitalize="characters"><button class="btn" id="coopJoinB">참가</button></div>
      </div>
      <p class="coopNote">방장이 방을 만들면 6자리 코드가 나옵니다. 친구는 코드를 넣거나 초대 링크를 열면 됩니다.<br>지금 맵(${mapOp().map === 'zone' ? '격리구역 7지구' : '포트 발틱'})에서 같이 돌아다니며 서로의 움직임을 봅니다 (M1: 적 · 목표 없음).</p>
    </div>
    <div class="coopRoom" hidden>
      <div class="coopCodeBox"><span>방 코드</span><b id="coopCodeV"></b><button class="btn small" id="coopCopy">초대 링크 복사</button></div>
      <ul class="coopList" id="coopList"></ul>
      <div class="coopStatus" id="coopStatus"></div>
      <div class="coopRow">
        <button class="btn primary" id="coopGo">출격</button>
        <button class="btn" id="coopLeave">방 나가기</button>
      </div>
    </div>
    <div class="coopErr" id="coopErr" hidden></div>
  </div>`;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector('#' + id);
  const nameIn = $('coopName');
  nameIn.value = (() => { try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; } })() || (account.user ? account.callsign : 'GUEST-' + Math.floor(1000 + Math.random() * 9000));
  nameIn.addEventListener('change', () => { nameIn.value = nameIn.value.trim().slice(0, 16) || 'GUEST'; try { localStorage.setItem(NAME_KEY, nameIn.value); } catch (e) {} });
  $('coopCode').addEventListener('input', (e) => { e.target.value = cleanCode(e.target.value); });

  let net = null, inGame = false, busy = false;
  const err = (m) => { const e = $('coopErr'); e.hidden = !m; e.textContent = m || ''; };
  const me = () => ({ name: nameIn.value.trim().slice(0, 16) || 'GUEST', op: opById(settings.operator).id, ver });

  const draw = () => {
    const on = !!net?.active;
    root.querySelector('.coopPick').hidden = on; root.querySelector('.coopRoom').hidden = !on;
    if (!on) return;
    $('coopCodeV').textContent = net.code;
    const L = $('coopList'); L.innerHTML = '';
    for (let s = 0; s < MAX_PLAYERS; s++) {
      const r = net.roster.find(x => x.slot === s), li = document.createElement('li');
      if (r) {
        const op = opById(r.op), mine = s === net.slot, ping = mine || (s === 0 && net.role === 'guest') ? (net.myPing || 0) : r.ping;   // 참가자가 보는 방장 핑 = 내 왕복 시간
        li.innerHTML = `<i style="background:${SQUAD[s].css}"></i><u>${esc(tagOf(r.name, s))}</u><b>${esc(r.name)}</b><em>${esc(op.code)}</em><span>${s === 0 ? '방장' : ''}${mine ? (s === 0 ? ' · ' : '') + '나' : ''}</span><small>${s === 0 && net.role === 'host' ? '' : ping + 'ms'}</small>`;
      } else li.innerHTML = `<i class="empty"></i><b class="dim">빈 자리</b>`;
      L.appendChild(li);
    }
    const host = net.role === 'host', go = $('coopGo');
    go.hidden = !host && !net.playing; go.textContent = host ? (net.playing ? '작전 중 · 합류' : '출격') : '작전 중 · 합류';
    $('coopStatus').textContent = net.playing ? '작전 진행 중' : host ? `동료를 기다리는 중 (${net.roster.length}/${MAX_PLAYERS}) — 준비되면 출격` : '방장이 출격하기를 기다리는 중…';
  };

  const bind = () => {
    net.on.roster = () => { draw(); hud(); };
    net.on.status = () => draw();
    net.on.error = (m) => { err(m); if (!net.active) { if (inGame) { inGame = false; onEnd('방장과 연결이 끊겼습니다'); } draw(); open(); } };
    net.on.leave = (slot, name) => toast?.(`${name} 님이 나갔습니다`);
    net.on.start = () => { draw(); if (!inGame) { close(); inGame = true; onStart(net); } };
    net.on.end = () => { draw(); if (inGame) { inGame = false; onEnd('방장이 작전을 끝냈습니다'); open(); } };
  };
  // 맵이 다르면 맞춰서 다시 불러오고 자동 참가
  const sameMap = (op) => { const m = mapOp(); return op && op.map === m.map && (op.map !== 'zone' || (op.seed === m.seed && op.diff === m.diff)); };
  const reloadTo = (op, code) => {
    const q = new URLSearchParams(); if (op.map) q.set('map', op.map); if (op.map === 'zone') { q.set('seed', op.seed); q.set('diff', op.diff); }
    q.set('room', code); location.href = location.pathname + '?' + q;
  };

  const host = async () => {
    if (busy) return; busy = true; err(''); audio?.init?.();
    net = new Net(me()); bind();
    try {
      let ok = false;
      for (let i = 0; i < 3 && !ok; i++) { try { await net.hostRoom(newCode(), mapOp()); ok = true; } catch (e) { if (!/이미 쓰이는/.test(e.message) || i === 2) throw e; net = new Net(me()); bind(); } }
    } catch (e) { err(e.message); net = null; }
    busy = false; draw();
  };
  const join = async (code) => {
    code = cleanCode(code); if (code.length !== 6) { err('방 코드 6자리를 넣어 주세요.'); return; }
    if (busy) return; busy = true; err(''); audio?.init?.();
    net = new Net(me()); bind();
    $('coopStatus').textContent = '방 찾는 중…'; root.querySelector('.coopPick').hidden = true; root.querySelector('.coopRoom').hidden = false; $('coopCodeV').textContent = code;
    try {
      const w = await net.joinRoom(code);
      if (!sameMap(w.op)) { net.leave(); reloadTo(w.op, code); return; }
      if (w.playing) net.on.start();
    } catch (e) { err(e.message); net = null; }
    busy = false; draw();
  };
  $('coopHost').addEventListener('click', host);
  $('coopJoinB').addEventListener('click', () => join($('coopCode').value));
  $('coopCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') join($('coopCode').value); e.stopPropagation(); });
  nameIn.addEventListener('keydown', (e) => e.stopPropagation());
  $('coopCopy').addEventListener('click', async () => {
    const url = location.origin + location.pathname + '?room=' + net.code;
    try { await navigator.clipboard.writeText(url); $('coopCopy').textContent = '복사됨 ✓'; } catch (e) { prompt('초대 링크', url); }
    setTimeout(() => { $('coopCopy').textContent = '초대 링크 복사'; }, 1600);
  });
  $('coopGo').addEventListener('pointerdown', (e) => { $('coopGo').pt = e.pointerType; });
  $('coopGo').addEventListener('click', () => {
    if (!net?.active) return;
    pt = $('coopGo').pt || 'mouse';
    if (net.role === 'host' && !net.playing) net.startOp();   // → on.start
    else if (net.playing && !inGame) net.on.start();
  });
  $('coopLeave').addEventListener('click', () => { if (net) { if (net.role === 'host') net.endOp(); net.leave(); net = null; } err(''); draw(); });
  root.querySelector('[data-x]').addEventListener('click', () => close());

  let pt = 'mouse';
  const open = () => { draw(); root.hidden = false; };
  const close = () => { root.hidden = true; };

  // ── 게임 중 분대 목록 (HUD 왼쪽) ──
  const sq = document.createElement('div'); sq.id = 'squadHud'; sq.hidden = true;
  document.getElementById('hud').appendChild(sq);
  let hudT = 0, distFn = null;
  const hud = () => {
    if (!net?.active || !inGame) { sq.hidden = true; return; }
    sq.hidden = false;
    sq.innerHTML = net.roster.map(r => {
      const mine = r.slot === net.slot, d = mine ? null : distFn?.(r.slot), ping = mine || (r.slot === 0 && net.role === 'guest') ? (net.role === 'host' ? null : net.myPing) : r.ping;
      return `<div class="${mine ? 'me' : ''}"><i style="background:${SQUAD[r.slot].css}"></i><b>${esc(tagOf(r.name, r.slot))}</b><em>${esc(r.name)}</em>${d != null ? `<span>${Math.round(d)}m</span>` : ''}${ping != null && !(r.slot === 0 && net.role === 'host') ? `<small>${ping}ms</small>` : ''}</div>`;
    }).join('');
  };

  // 초대 링크로 들어옴: 바로 참가
  const q = new URLSearchParams(location.search).get('room');
  if (q) { $('coopCode').value = cleanCode(q); setTimeout(() => { open(); join(q); }, 300); }

  return {
    get net() { return net; },
    get inGame() { return inGame; },
    get pt() { return pt; },
    open, close,
    isOpen: () => !root.hidden,
    setDist(fn) { distFn = fn; },
    // 내가 로비로 나감 (방장: 모두 작전 끝)
    quitGame() { if (!inGame) return; inGame = false; if (net?.role === 'host') { net.endOp(); } hud(); draw(); },
    opChanged() { net?.setMe({ op: opById(settings.operator).id }); },
    update(dt) { if ((hudT -= dt) <= 0) { hudT = 0.5; hud(); } },
  };
}
