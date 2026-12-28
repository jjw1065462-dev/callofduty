// 멀티 M1 로비: '같이 하기' 방 화면 (방 만들기 · 코드로 참가 · 초대 링크 · 명단 · 출격) + 게임 중 분대 목록
//   방장이 지금 있는 맵(기본 항구 · 작전 지도에서 고른 임무의 맵)이 작전 맵. 참가자는 아무것도 고르지 않고, 맵이 다르면 그 맵 주소 + ?room=코드 로 다시 열어 자동 참가
//   방 주소로 열리면 맵을 불러오기 전에 먼저 접속해 둠 (early.js) → 여기서는 그 연결을 넘겨받음 (ready)
//   급습도 같음: 건물 · 배치 번호(seed)가 같은 맵(mp=1)을 모두 불러온 뒤 출격. 한 판 한 건물은 문 · 몸이 남으므로 새 배치로 다 같이 옮겨 감
//   방장이 임무를 바꾸면: 새 코드를 참가자에게 알리고 다 같이 새 맵으로 옮겨 감 (참가자는 방장이 올 때까지 다시 시도)
import { Net, SQUAD, MAX_PLAYERS, newCode, cleanCode, tagOf } from './net.js';
import { opById } from '../meta/operators.js';
import { MODES, NAME_KEY, myName, DID, seat, early, earlyClose, goRoom, clearRoomUrl, inviteUrl } from './early.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function setupCoop({ ver, account, settings, mapOp, onStart, onEnd, toast, audio, onMsg, onZs, canZombie, mission, missionInfo, urlOf, pickMission, prepOp, raid }) {
  // raid: { maps: 건물 목록, here(): 이 화면이 멀티용 급습 건물인지, pick(): 고른 건물 id, set(id), url(op) }
  const urlQ = new URLSearchParams(location.search), TS = urlQ.get('ps') ? '&ps=' + urlQ.get('ps') : '';   // TS: 시험용 신호 교환 서버
  let mode = MODES[urlQ.get('cmode')] ? urlQ.get('cmode') : { raid: 'raid' }[mapOp().map] || 'pvez', used = false;   // used: 이 건물에서 이미 한 판 함
  // ── 화면 ──
  const root = document.createElement('div');
  root.id = 'coop'; root.className = 'screen dim'; root.hidden = true;
  root.innerHTML = `
  <div class="panel coopP">
    <div class="coopHead"><b>같이 하기</b><span>최대 ${MAX_PLAYERS}명 협동</span><button class="coopX" data-x aria-label="닫기">✕</button></div>
    <div class="coopPick">
      <label class="coopName">내 이름 <input id="coopName" maxlength="16" autocomplete="off" spellcheck="false"></label>
      <section class="coopSec join"><h4>친구 방에 참가</h4>
        <div class="coopJoin"><input id="coopCode" maxlength="6" placeholder="방 코드 6자리" autocomplete="off" spellcheck="false" autocapitalize="characters"><button class="btn primary" id="coopJoinB">참가</button></div>
        <p class="coopNote">코드 6자리를 넣으면 바로 접속합니다. 작전과 맵은 방장을 따라가니 고를 필요가 없습니다.</p>
      </section>
      <section class="coopSec"><h4>내가 방 만들기</h4>
        <div class="coopModes" data-modes><button data-mode="pvez">세계 수호<i>격리구역 · 목표 · 증원 · 탈출</i></button><button data-mode="raid">현장 진압<i>실내 체포 · 인질 · 쓰러지면 일으키기</i></button><button data-mode="patrol">합동 정찰<i>적 없이 같이 돌아다니기</i></button></div>
        <button class="btn" id="coopHost">방 만들기</button>
        <p class="coopNote">방장 기기가 적을 모두 계산합니다 — <b>방장은 PC 권장</b>.</p>
      </section>
    </div>
    <div class="coopRoom" hidden>
      <div class="coopModes room" data-modes><button data-mode="pvez">세계 수호</button><button data-mode="raid">현장 진압</button><button data-mode="patrol">합동 정찰</button></div>
      <div class="coopOp" id="coopOp" hidden></div>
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
  let typed = false; const fillName = () => { if (!typed) nameIn.value = myName(account.nick); };
  fillName(); account.ready?.then(() => { fillName(); if (net?.active) net.setMe({ name: me().name }); });
  nameIn.addEventListener('change', () => { typed = true; nameIn.value = nameIn.value.trim().slice(0, 16) || 'GUEST'; try { localStorage.setItem(NAME_KEY, nameIn.value); } catch (e) {} });
  $('coopCode').addEventListener('input', (e) => { e.target.value = cleanCode(e.target.value); if (e.target.value.length === 6) join(e.target.value); });

  let net = null, inGame = false, busy = false;
  const err = (m) => { if (/취소했습니다/.test(m || '')) m = ''; const e = $('coopErr'); e.hidden = !m; e.textContent = m || ''; };
  let was = null;   // 꺼지기 전 접속의 표식 (다시 들어올 때 같은 자리에 앉으려고)
  const me = () => ({ name: nameIn.value.trim().slice(0, 16) || 'GUEST', op: opById(settings.operator).id, ver, did: DID, was });
  const linking = () => net?.active && (net.role === 'guest' ? net.slot == null : !net.roster.length);   // 아직 방에 붙는 중

  const drawModes = () => {
    const host = !net?.active || net.role === 'host', cur = net?.active && net.role === 'guest' ? net.op?.mode : mode;
    for (const b of root.querySelectorAll('[data-mode]')) { b.classList.toggle('on', b.dataset.mode === cur); b.disabled = !host || (net?.playing && b.dataset.mode !== cur); }
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]'); if (!b || b.disabled) return;
    const m = b.dataset.mode; if (m === mode) return;
    if (m === 'raid' && !raid.here() && net?.active) { toRaid(raid.pick()); return; }   // 방에서 급습으로: 고른 건물로 다 같이 옮겨 감
    if (m === 'patrol' && mapOp().map === 'raid' && net?.active) { move('?', { map: '' }, 'patrol'); return; }
    if (m === 'pvez' && !canZombie() && net?.active) { pickMission(e.pointerType); return; }   // 방에서 좀비 작전으로: 임무를 고르면 다 같이 옮겨 감
    mode = m; if (net?.role === 'host') net.op = { ...net.op, mode };
    if (net?.role === 'host') net._roster();
    audio?.hudBlip?.(1); draw();
  });
  const draw = () => {
    drawModes();
    const on = !!net?.active;
    root.querySelector('.coopPick').hidden = on; root.querySelector('.coopRoom').hidden = !on;
    if (!on) return;
    $('coopCodeV').textContent = net.code; const lk = linking(), rm = root.querySelector('.coopRoom'); rm.classList.toggle('link', !!lk); rm.classList.toggle('guest', net.role === 'guest');
    if (lk) { $('coopOp').hidden = true; $('coopList').innerHTML = ''; $('coopGo').hidden = true; $('coopStatus').textContent = net.role === 'guest' ? '방에 접속하는 중…' : '방 여는 중…'; return; }
    const L = $('coopList'); L.innerHTML = '';
    for (let s = 0; s < MAX_PLAYERS; s++) {
      const r = net.roster.find(x => x.slot === s), li = document.createElement('li');
      if (r) {
        const op = opById(r.op), mine = s === net.slot, ping = mine || (s === 0 && net.role === 'guest') ? (net.myPing || 0) : r.ping;   // 참가자가 보는 방장 핑 = 내 왕복 시간
        li.innerHTML = `<i style="background:${SQUAD[s].css}"></i><u>${esc(tagOf(r.name, s))}</u><b>${esc(r.name)}</b><em>${esc(op.code)}</em><span>${s === 0 ? '방장' : ''}${mine ? (s === 0 ? ' · ' : '') + '나' : ''}</span><small${r.ld ? ' class="ld"' : ''}>${r.ld ? '맵 불러오는 중' : s === 0 && net.role === 'host' ? '' : ping + 'ms'}</small>`;
      } else li.innerHTML = `<i class="empty"></i><b class="dim">빈 자리</b>`;
      L.appendChild(li);
    }
    const host = net.role === 'host', go = $('coopGo'), pvez = (host ? mode : net.op?.mode) === 'pvez', M = pvez ? host ? mission() : missionInfo(net.op) : null, next = host && pvez && !net.playing && (!M || M.done);
    const O = $('coopOp'), rd = (host ? mode : net.op?.mode) === 'raid'; O.hidden = !pvez && !rd; O.classList.toggle('raid', rd);
    if (rd) {   // 급습: 건물 (방장은 여기서 바꿈 → 다 같이 옮겨 감)
      const id = net.op?.rm || raid.pick(), R = raid.maps.find(x => x.id === id) || raid.maps[0];
      O.innerHTML = `<div><b>${esc(R.name)}</b><span>${esc(R.size)} · 난이도 ${esc(R.level)}${R.co ? ' · 협동 권장' : ''}</span>${host && used && !net.playing ? '<em>한 판 끝난 건물 — 출격하면 새 배치</em>' : ''}</div>` + (host && !net.playing ? `<div class="coopRm">${raid.maps.map(x => `<button data-rm="${x.id}" class="${x.id === id ? 'on' : ''}${x.co ? ' co' : ''}">${esc(x.name)}</button>`).join('')}</div>` : '');
    }
    if (pvez) O.innerHTML = `<div>${M ? `<b>${esc(M.place)}</b><span>${esc(M.op)} ${M.i + 1}/${M.n} · ${esc(M.name)} · 난이도 ${M.diff} ${esc(M.dname)}</span>${next ? '<em>성공한 임무</em>' : ''}` : '<b>임무를 고르세요</b>'}</div>${host && !net.playing ? '<button class="btn small" data-pick>작전 바꾸기</button>' : ''}`;
    go.hidden = !host && !net.playing; go.textContent = host ? (net.playing ? '작전 중 · 합류' : next ? '다음 임무 고르기' : rd && used ? '새 배치로 출격 준비' : '출격') : '작전 중 · 합류'; go.next = next; go.fresh = host && rd && used && !net.playing;
    $('coopStatus').textContent = `${MODES[host ? mode : net.op?.mode] || ''} · ` + (net.playing ? '작전 진행 중' : host ? `동료를 기다리는 중 (${net.roster.length}/${MAX_PLAYERS}) — 준비되면 출격` : '방장이 출격하기를 기다리는 중…');
  };

  const bind = () => {
    net.on.roster = () => { draw(); hud(); };
    net.on.status = () => draw();
    const n = net;
    net.on.error = (m) => {
      err(m); if (net !== n || n.active) return;
      const back = n.role0 === 'guest' && !n.over, code = n.code; net = null;   // over: 방장이 끝내고 나간 것
      if (inGame) { inGame = false; onEnd('방장과 연결이 끊겼습니다'); } open();
      if (back) join(code, 20000).then(() => { if (!net?.active) { err(m); clearRoomUrl(); } }); else clearRoomUrl();   // 회선이 잠깐 끊긴 것: 20초 동안 다시 들어가 봄
    };
    net.on.join = (slot, name) => toast?.(`${name} 님이 들어왔습니다`);
    net.on.leave = (slot, name) => toast?.(`${name} 님이 나갔습니다`);
    net.on.msg = (m) => { if (m.k === 'mv') { if (net.role === 'guest' && m.from === 0 && m.op) goRoom(m.op, cleanCode(m.code), true); return; } onMsg?.(m); };
    net.on.zs = (m) => onZs?.(m);
    net.on.start = () => { draw(); if (!inGame) { close(); inGame = true; onStart(net); } };
    net.on.end = () => { draw(); if (inGame) { inGame = false; onEnd('방장이 작전을 끝냈습니다'); open(); } };
  };
  // 맵이 다르면 맞춰서 다시 불러오고 자동 참가
  const sameMap = (op) => { const m = mapOp(); return op && op.map === m.map && (op.map === 'raid' ? op.rm === m.rm && op.seed === m.seed && !!m.mp : op.map !== 'zone' || (op.seed === m.seed && op.diff === m.diff && (op.mp | 0) === (m.mp | 0))); };
  // 작전 지도에서 임무를 고름 (방장): 이미 그 맵이면 바로 방을 열고, 아니면 맵을 새로 불러와 방을 엶. 동료가 있으면 새 방 코드를 알려 같이 옮김
  const toMission = (m) => {
    const cur = canZombie() && mission(), same = cur && cur.id === m.id && cur.diff === m.diff; mode = 'pvez';
    if (same) { if (net?.active) { net.op = { ...mapOp(), mode }; net._roster(); draw(); open(); } else { open(); host(); } return; }
    move(urlOf(m), { map: 'zone', seed: m.seed, diff: m.diff, mp: 1, mis: m.id }, 'pvez');
  };
  // 맵을 새로 불러와 방을 엶 (동료가 있으면 새 방 코드를 알려 같이 옮김)
  let moving = false;
  const move = (url, op, md) => {
    if (moving) return; moving = true; mode = md; const code = net?.active ? newCode() : '1';
    if (net?.active) { net.send({ k: 'mv', code, op }); open(); $('coopStatus').textContent = '분대와 함께 새 작전 지역으로 이동합니다…'; }
    setTimeout(() => { if (net) { net.on.error = net.on.roster = net.on.end = null; net.leave(); } location.href = location.pathname + url + (url.length > 1 ? '&' : '') + 'mkroom=' + code + '&cmode=' + md + TS; }, net?.active ? 600 : 0);
  };
  // 급습 건물 (방장): 새 배치 번호로
  const toRaid = (rm) => { raid.set(rm); const op = { map: 'raid', rm, seed: 1 + Math.floor(Math.random() * 2e9), mp: 1 }; move(raid.url(op), op, 'raid'); };

  const host = async (code = '') => {
    if (busy) return;
    // 좀비 작전: 작전 지도에서 고른 임무의 멀티용(mp) 맵에서만 (기기와 상관없이 같은 맵)
    if (mode === 'pvez' && (!canZombie() || !mission() || mission().done)) { pickMission(pt); return; }
    if (mode === 'raid' && (!raid.here() || used)) { toRaid(raid.pick()); return; }   // 급습: 멀티용 건물을 새 배치로 불러온 뒤 방을 엶
    if (mode === 'patrol' && (mapOp().map)) { location.href = location.pathname + '?mkroom=1&cmode=patrol' + TS; return; }
    busy = true; err(''); audio?.init?.(); Net.cool();
    net = new Net(me()); bind();
    try {
      let ok = false;
      for (let i = 0; i < 3 && !ok; i++) { try { await net.hostRoom(i === 0 && code || newCode(), { ...mapOp(), mode }); ok = true; } catch (e) { if (!/이미 쓰이는/.test(e.message) || i === 2) throw e; net = new Net(me()); bind(); } }
    } catch (e) { err(e.message); net = null; }
    busy = false; draw();
  };
  const joined = (w) => { seat.set(net.code); net.setMe({ ...me(), ld: 0 }); draw(); if (w.playing || net.playing) net.on.start(); };
  const join = async (code, waitMs = 0) => {
    code = cleanCode(code); if (code.length !== 6) { err('방 코드 6자리를 넣어 주세요.'); return; }
    if (busy || net?.active) return; busy = true; err(''); audio?.init?.();
    was ||= seat.get(code); net = new Net(me()); bind(); draw(); const n = net;
    try {
      const w = await n.joinRoom(code, waitMs);
      if (!sameMap(w.op)) { seat.set(code); $('coopStatus').textContent = `접속됨 · ${MODES[w.op.mode] || ''} 맵을 불러옵니다…`; n.away(); setTimeout(() => goRoom(w.op, code), 150); return; }   // 자리는 방장이 지켜 둠. busy 는 켜 둔 채 페이지가 바뀜
      joined(w);
    } catch (e) { if (net === n) net = null; err(e.message); }
    busy = false; draw();
  };
  // 맵을 다 불러온 뒤 (main.js boot 끝): 불러오는 동안 붙어 둔 방을 넘겨받음
  const ready = async () => {
    if (!early.on) { const mk = urlQ.get('mkroom'); if (mk) { open(); host(mk.length === 6 ? cleanCode(mk) : ''); } return; }
    const role = early.role, code = early.code, fail = (m) => { net = null; busy = false; earlyClose(); clearRoomUrl(); draw(); err(m); if (role === 'guest') $('coopCode').value = code; };
    busy = true; net = early.net; draw(); root.hidden = false;
    net.on.roster = net.on.status = () => draw();
    let w; try { w = await early.done; } catch (e) { fail(e.message); return; }
    net = early.net; busy = false; earlyClose();
    if (!net.active) { net = null; if (role === 'guest') join(code, 15000); else host(code); return; }   // 불러오는 사이에 끊김: 다시
    bind();
    if (role === 'host') {
      if (mode === 'pvez' && (!canZombie() || !mission() || mission().done)) { net.leave(); net = null; draw(); pickMission(pt); return; }   // 이미 끝낸 임무의 주소
      net.op = { ...mapOp(), mode }; net.setMe({ ...me(), ld: 0 }); draw(); return;
    }
    if (!sameMap(net.op)) { net.away(); setTimeout(() => goRoom(net.op, code), 150); return; }
    joined(w);
  };
  $('coopHost').addEventListener('pointerdown', (e) => { pt = e.pointerType || pt; });
  $('coopHost').addEventListener('click', () => host());
  $('coopOp').addEventListener('click', (e) => {
    if (e.target.closest('[data-pick]')) pickMission(e.pointerType);
    const b = e.target.closest('[data-rm]'); if (b && net?.role === 'host' && !net.playing && (b.dataset.rm !== net.op?.rm || used)) { audio?.hudBlip?.(1); toRaid(b.dataset.rm); }
  });
  $('coopJoinB').addEventListener('click', () => join($('coopCode').value));
  $('coopCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') join($('coopCode').value); e.stopPropagation(); });
  nameIn.addEventListener('keydown', (e) => e.stopPropagation());
  $('coopCopy').addEventListener('click', async () => {
    const url = inviteUrl(net.role === 'host' ? { ...mapOp(), mode } : net.op, net.code);   // 맵 정보도 넣음 → 받은 사람은 처음부터 맞는 맵을 불러옴
    try { await navigator.clipboard.writeText(url); $('coopCopy').textContent = '복사됨 ✓'; } catch (e) { prompt('초대 링크', url); }
    setTimeout(() => { $('coopCopy').textContent = '초대 링크 복사'; }, 1600);
  });
  $('coopGo').addEventListener('pointerdown', (e) => { $('coopGo').pt = e.pointerType; });
  $('coopGo').addEventListener('click', () => {
    if (!net?.active) return;
    pt = $('coopGo').pt || 'mouse';
    if ($('coopGo').next) { pickMission(pt); return; }
    if ($('coopGo').fresh) { toRaid(net.op?.rm || raid.pick()); return; }
    if (net.role === 'host' && !net.playing) { net.op = { ...mapOp(), mode, n: net.roster.length, ...(prepOp?.(mode, net) || {}) }; net.startOp(); }   // → on.start
    else if (net.playing && !inGame) net.on.start();
  });
  $('coopLeave').addEventListener('click', () => { if (net) { if (net.role === 'host') net.endOp(); net.leave(); net = null; } busy = false; seat.clear(); clearRoomUrl(); err(''); draw(); });
  root.querySelector('[data-x]').addEventListener('click', () => close());

  let pt = 'mouse';
  const open = () => { if (!net?.active) { fillName(); Net.warm(); } draw(); root.hidden = false; };   // 코드를 넣자마자 붙게 신호 교환 서버에 미리 연결
  const close = () => { root.hidden = true; };

  // ── 게임 중 분대 목록 (HUD 왼쪽) ──
  const sq = document.createElement('div'); sq.id = 'squadHud'; sq.hidden = true;
  document.getElementById('hud').appendChild(sq);
  let hudT = 0, distFn = null, stateFn = null;
  const hud = () => {
    if (!net?.active || !inGame) { sq.hidden = true; return; }
    sq.hidden = false;
    sq.innerHTML = net.roster.map(r => {
      const mine = r.slot === net.slot, d = mine ? null : distFn?.(r.slot), ping = mine || (r.slot === 0 && net.role === 'guest') ? (net.role === 'host' ? null : net.myPing) : r.ping, st = stateFn?.(r.slot);
      return `<div class="${mine ? 'me' : ''}${st ? ' ' + st.c : ''}"><i style="background:${SQUAD[r.slot].css}"></i><b>${esc(tagOf(r.name, r.slot))}</b><em>${esc(r.name)}</em>${st ? `<strong>${esc(st.t)}</strong>` : ''}${d != null ? `<span>${Math.round(d)}m</span>` : ''}${ping != null && !(r.slot === 0 && net.role === 'host') ? `<small>${ping}ms</small>` : ''}</div>`;
    }).join('');
  };

  return {
    get net() { return net; },
    get inGame() { return inGame; },
    get pt() { return pt; },
    open, close, toMission, toRaid, ready,
    pick(m) { if (!net?.active && MODES[m]) { mode = m; draw(); } },   // 로비에서 고른 모드를 방 만들기에 미리 골라 둠
    get did() { return DID; },
    rejoin(code, old = null) { if (net?.active || busy) return; was = old; $('coopCode').value = cleanCode(code); open(); join(code, 15000); },   // 꺼졌다 다시 열렸을 때 있던 방으로
    isOpen: () => !root.hidden,
    setDist(fn) { distFn = fn; },
    setState(fn) { stateFn = fn; },   // 급습: 쓰러짐 · 전투 불능 표시 { t 글, c 모양 }
    // 내가 로비로 나감 (방장: 모두 작전 끝)
    quitGame() { if (!inGame) return; inGame = false; if (net?.role === 'host') { net.endOp(); } hud(); draw(); },
    // 작전이 끝남 (결과 화면은 각자 봄): 방은 그대로 두고 다음 판을 고를 수 있게
    finished() { used = true; if (!inGame) return; inGame = false; if (net?.role === 'host') net.endOp(); hud(); draw(); },
    opChanged() { net?.setMe({ op: opById(settings.operator).id }); },
    update(dt) { if ((hudT -= dt) <= 0) { hudT = 0.5; hud(); } },
  };
}
