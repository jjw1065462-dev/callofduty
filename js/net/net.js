// 멀티플레이 연결 (M1): 방장 권한 P2P, 별 모양 (방장 1 + 참가자 최대 3)
//   최대 4명. 신호 교환(처음 연결할 때 서로 주소 알려 주기)만 PeerJS 무료 공개 서버를 씀 → 게임 데이터는 기기끼리 WebRTC 로 바로 주고받음
//   방 코드 6자리 = 방장 주소의 끝부분 (cityfront-m1-K7Q2XM). Firebase 설정이 생기면 신호 교환만 바꿔 끼우면 됨
//   채널 두 개 (참가자가 방장에게 둘 다 엶):
//     state — 순서 · 재전송 보장 안 함(늦으면 버림): 위치 · 시선 · 자세 20Hz
//     evt   — 신뢰 · 순서: 인사 · 명단 · 출격 · 핑
//   방장은 참가자 상태를 다른 참가자에게 그대로 중계함
//   state 채널이 안 열렸거나 끊겼으면 evt 채널로 절반만 보냄 (서로 안 보이는 일이 없게)
//   참가자가 맵을 바꿔 불러오는 동안(away)은 자리를 비우지 않고 기다렸다가, 돌아오면 같은 자리에 앉힘
const PREFIX = 'cityfront-m1-';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 헷갈리는 글자(0 O 1 I) 뺌
export const MAX_PLAYERS = 4;
export const SQUAD = [{ name: '노랑', css: '#f2c230', hex: 0xf2c230 }, { name: '하늘', css: '#56c8f5', hex: 0x56c8f5 }, { name: '분홍', css: '#f27ab8', hex: 0xf27ab8 }, { name: '초록', css: '#7ee06a', hex: 0x7ee06a }];
// 머리 위 · 분대 목록 표시: 이름 첫 글자 + 번호 (방장 1, 들어온 순서대로 2 · 3 · 4) — 예: 알1 · B2
export const tagOf = (name, slot) => (Array.from(String(name || '').trim())[0] || '?').toUpperCase() + (slot + 1);
export const newCode = () => Array.from({ length: 6 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

let libP = null;
function loadLib() {
  if (window.Peer) return Promise.resolve();
  return libP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => { libP = null; no(new Error('연결 도구를 불러오지 못했습니다')); }; document.head.appendChild(s); });
}
// 시험용: ?ps=localhost:9000 이면 그 신호 교환 서버를 씀 (기본은 PeerJS 공개 서버)
function peerOpts() {
  const ps = new URLSearchParams(location.search).get('ps');
  const ice = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }] };
  if (!ps) return { config: ice, debug: 0 };
  const [host, port] = ps.split(':');
  return { host, port: +port || 9000, path: '/', secure: false, config: ice, debug: 0 };
}
const ERR = {
  'unavailable-id': '이미 쓰이는 방 코드입니다. 다시 만들어 주세요.',
  'peer-unavailable': '그 코드의 방을 찾지 못했습니다 (코드 확인 · 방장이 방을 열어 두었는지).',
  network: '신호 교환 서버에 연결하지 못했습니다 (인터넷 · 학교/회사 방화벽).',
  'server-error': '신호 교환 서버 오류입니다. 잠시 뒤 다시 시도해 주세요.',
  'socket-error': '신호 교환 서버와 연결이 끊겼습니다.',
  'browser-incompatible': '이 브라우저는 WebRTC 를 지원하지 않습니다.',
};
const AWAY = 90000;   // 맵을 불러오러 간 참가자의 자리를 이만큼(ms) 지켜 둠

export class Net {
  // me: { name, op(대원 id), ver }
  constructor(me) {
    this.me = { ...me };
    this.role = null;        // 'host' | 'guest'
    this.code = '';
    this.slot = 0;           // 0 = 방장, 1 · 2 · 3 = 참가자 (분대 색 순서)
    this.roster = [];        // [{ slot, name, op, ping, ready }]
    this.peers = new Map();  // 방장: slot → { st, ev, name, op, ping, ld(맵 불러오는 중), away(자리만 지키는 중) }
    this.pend = new Map();   // 방장: 아직 인사(hello)를 안 한 연결 (기기 주소 → P)
    this.host = null;        // 참가자: { st, ev }
    this.remote = new Map(); // slot → 받은 상태 기록 [{ t(받은 시각 ms), s }]
    this.op = null;          // 방장이 정한 작전 { mode, map, seed, diff }
    this.status = '';
    this.on = {};            // roster · start · status · error · join · leave · op 콜백
    this._pingT = 0; this._sendT = 0;
  }
  get active() { return !!this.role; }
  get count() { return this.roster.length; }
  emit(k, ...a) { try { this.on[k]?.(...a); } catch (e) { console.error(e); } }
  setStatus(s) { this.status = s; this.emit('status', s); }

  async _peer(id) {
    await loadLib();
    return new Promise((ok, no) => {
      const p = id ? new window.Peer(id, peerOpts()) : new window.Peer(peerOpts());
      const t = setTimeout(() => { no(new Error(ERR.network)); try { p.destroy(); } catch (e) {} }, 15000);
      p.on('open', () => { clearTimeout(t); ok(p); });
      p.on('error', (e) => { clearTimeout(t); no(new Error(ERR[e.type] || e.message || String(e))); });
    });
  }
  // 미리 데우기: 방 화면을 열 때 신호 교환 서버에 먼저 붙어 둠 → 코드를 넣으면 바로 방장에게 연결
  static warm() {
    if (Net._warm && performance.now() - Net._warm.t < 240000) return;
    const w = Net._warm = { t: performance.now(), p: new Net({})._peer(null) }; w.p.catch(() => { if (Net._warm === w) Net._warm = null; });
  }
  static cool() { const w = Net._warm; Net._warm = null; w?.p.then(p => p.destroy()).catch(() => {}); }
  async _guestPeer() {
    const w = Net._warm; Net._warm = null;
    if (w) { try { const p = await w.p; if (!p.destroyed && !p.disconnected) return p; p.destroy(); } catch (e) {} }
    return this._peer(null);
  }

  // ───── 방장 ─────
  async hostRoom(code, op) {
    this.role = 'host'; this.code = code; this.slot = 0; this.op = op;
    this.setStatus('방 여는 중…');
    let peer; try { peer = await this._peer(PREFIX + code); }
    catch (e) { this.role = null; throw e; }
    if (this.role !== 'host') { peer.destroy(); throw new Error('방 만들기를 취소했습니다.'); }
    this.peer = peer;
    this.peer.on('connection', (c) => this._incoming(c));
    this.peer.on('error', (e) => { if (e.type !== 'peer-unavailable') this.emit('error', ERR[e.type] || e.message); });
    this.peer.on('disconnected', () => { try { this.peer.reconnect(); } catch (e) {} });   // 신호 서버만 끊긴 것: 이미 붙은 동료와는 계속
    this._roster();
    this.setStatus('동료를 기다리는 중');
  }
  _incoming(c) {
    const id = c.peer;
    let P = this.pend.get(id) || [...this.peers.values()].find(x => x.pid === id);
    if (!P) {
      P = { pid: id, seen: performance.now(), slot: null, name: '…', op: 'base', ping: 0, st: null, ev: null, ready: false, ld: 0, away: 0 };
      this.pend.set(id, P); setTimeout(() => { if (this.pend.get(id) === P) this._drop(P); }, 30000);   // 인사 없이 붙어만 있는 연결
    }
    if (c.label === 'state') { P.st = c; c.on('data', (m) => this._hostState(P, m)); }
    else { P.ev = c; c.on('data', (m) => this._hostEvt(P, m)); }
    const gone = () => { if (P.st === c) { P.st = null; if (!P.ev?.open) this._drop(P); } else if (P.ev === c) this._drop(P); };   // 다시 시도하면서 버린 옛 연결이 늦게 닫혀도 새 연결은 그대로
    c.on('close', gone); c.on('error', gone);
  }
  // 자리 정하기: 맵을 불러오고 돌아온 사람은 원래 자리 · 아니면 빈자리. 꽉 찼으면 8초 넘게 소식 없는(꺼진 화면) 자리를 비움
  _seat(P, was) {
    const L = [...this.peers.values()], back = was && L.find(x => x.did === was);
    if (back?.away) { this.peers.delete(back.slot); return back.slot; }
    const used = new Set(this.peers.keys()), slot = [1, 2, 3].find(s => !used.has(s));
    if (slot != null) { if (back) this._drop(back); return slot; }
    const old = back || L.find(x => !x.away && !x.ld && performance.now() - x.seen > 8000); if (!old) return null;
    this._drop(old); return old.slot;
  }
  _drop(P) {
    if (this.pend.get(P.pid) === P) this.pend.delete(P.pid);
    const close = () => { const a = P.st, b = P.ev; P.st = P.ev = null; try { a?.close(); b?.close(); } catch (e) {} };
    if (P.slot == null || this.peers.get(P.slot) !== P) { close(); return; }
    if (P.away && performance.now() - P.away < AWAY) { close(); return; }   // 맵을 불러오는 중: 자리는 그대로
    this.peers.delete(P.slot); this.remote.delete(P.slot);
    close(); this._roster(); this.emit('leave', P.slot, P.name);
  }
  _hostEvt(P, m) {
    if (!m || typeof m !== 'object') return;
    P.seen = performance.now();
    if (m.t === 'hello') {
      if (m.ver !== this.me.ver) { P.ev.send({ t: 'reject', why: `게임 버전이 다릅니다 (방장 v${this.me.ver} · 내 기기 v${m.ver}). 새로고침해 주세요.` }); setTimeout(() => this._drop(P), 500); return; }
      if (P.slot == null) {
        const slot = this._seat(P, m.was);
        if (slot == null) { P.ev.send({ t: 'full' }); setTimeout(() => this._drop(P), 400); return; }
        P.slot = slot; this.pend.delete(P.pid); this.peers.set(slot, P); this.remote.delete(slot);
      }
      P.did = m.did || null; P.name = String(m.name || '대원').slice(0, 16); P.op = m.op || 'base'; P.ld = m.ld ? 1 : 0; P.ready = true;
      P.ev.send({ t: 'welcome', slot: P.slot, code: this.code, op: this.op, playing: !!this.playing });
      this._roster(); this.emit('join', P.slot, P.name);
    } else if (m.t === 'ping') P.ev.send({ t: 'pong', k: m.k });
    else if (m.t === 'pong') { P.ping = Math.round(performance.now() - m.k); }
    else if (P.slot == null) return;
    else if (m.t === 's') this._hostState(P, m);   // state 채널 대신 온 위치
    else if (m.t === 'me') { P.op = m.op || P.op; if (m.name) P.name = String(m.name).slice(0, 16); if (m.ld != null) P.ld = m.ld ? 1 : 0; this._roster(); }
    else if (m.t === 'away') { P.away = performance.now(); P.ld = 1; this._roster(); }
    else if (m.t === 'g') {   // 게임 사건: to 가 없으면 다른 참가자에게도 중계 · to 가 참가자면 그 사람에게만
      m.from = P.slot;
      if (m.to == null || m.to > 0) for (const [s, Q] of this.peers) if (s !== P.slot && (m.to == null || m.to === s) && Q.ev?.open) Q.ev.send(m);
      if (m.to == null || m.to === 0) this.emit('msg', m);
    }
  }
  _hostState(P, m) {
    if (!m || m.t !== 's' || P.slot == null) return;
    P.seen = performance.now(); m.slot = P.slot;
    this._store(P.slot, m);
    for (const [s, Q] of this.peers) if (s !== P.slot) this._fast(Q, m);   // 다른 참가자에게 중계
  }
  // 늦으면 버리는 것(위치 등) 보내기: state 채널이 없으면 evt 채널로 두 번에 한 번. 밀려 있으면 건너뜀 (느린 회선에서 점점 늦어지지 않게)
  _fast(Q, m) {
    const c = Q.st?.open ? Q.st : Q.ev?.open ? Q.ev : null; if (!c) return;
    if (c === Q.ev && (Q.half = !Q.half)) return;
    if ((c.dataChannel?.bufferedAmount || 0) > 65536) return;
    c.send(m);
  }
  _roster() {
    if (this.role !== 'host') return;
    this.roster = [{ slot: 0, name: this.me.name, op: this.me.op, ping: 0, ld: this.me.ld ? 1 : 0 }, ...[...this.peers.values()].filter(p => p.ready).map(p => ({ slot: p.slot, name: p.name, op: p.op, ping: p.ping, ld: p.ld }))].sort((a, b) => a.slot - b.slot);
    for (const P of this.peers.values()) if (P.ev?.open) P.ev.send({ t: 'roster', roster: this.roster, mode: this.op?.mode });
    this.emit('roster', this.roster);
  }
  startOp() {   // 방장: 출격 → 모두 같은 작전으로
    if (this.role !== 'host') return;
    this.playing = true;
    for (const P of this.peers.values()) if (P.ev?.open) P.ev.send({ t: 'start', op: this.op });
    this.emit('start', this.op);
  }
  endOp() {
    this.playing = false;
    if (this.role === 'host') for (const P of this.peers.values()) if (P.ev?.open) P.ev.send({ t: 'end' });
  }

  // ───── 참가자 ─────
  // wait: 방장이 아직 방을 안 열었어도 이만큼(ms) 계속 다시 찾음 (방장과 함께 맵을 옮길 때)
  async joinRoom(code, wait = 0) {
    this.role = 'guest'; this.code = code; this.slot = null;
    this.setStatus('방 찾는 중…');
    let peer; try { peer = await this._guestPeer(); }
    catch (e) { this.role = null; throw e; }
    if (this.role !== 'guest') { peer.destroy(); throw new Error('참가를 취소했습니다.'); }
    this.peer = peer;
    const hid = PREFIX + code, t0 = performance.now();
    return new Promise((ok, no) => {
      let done = false, t = 0;
      const fail = (msg) => { if (done) return; done = true; clearTimeout(t); this.leave(); no(new Error(msg)); };
      this._cancel = () => fail('참가를 취소했습니다.');
      // 붙은 뒤에는 신호 교환 서버 오류를 무시 (게임 데이터는 기기끼리 직접 오가므로 방에서 나갈 까닭이 없음)
      peer.on('error', (e) => {
        if (done || this.peer !== peer) return;
        if (e.type === 'peer-unavailable' && performance.now() - t0 < wait) { clearTimeout(t); t = setTimeout(attempt, 700); return; }   // 방장이 아직 맵을 불러오는 중 (신호 서버가 없는 방인지 알려 주는 데 5초쯤 걸림)
        if (e.type === 'peer-unavailable' || peer.destroyed || !wait) fail(ERR[e.type] || e.message);
      });
      const attempt = () => {
        if (done || this.role !== 'guest') return;
        if (peer.destroyed) return fail(ERR.network);
        if (peer.disconnected) { try { peer.reconnect(); } catch (e) {} t = setTimeout(attempt, 1200); return; }
        const old = this.host; this.host = null; try { old?.ev.close(); old?.st.close(); } catch (e) {}
        const ev = peer.connect(hid, { label: 'evt', reliable: true, serialization: 'json' });
        const st = peer.connect(hid, { label: 'state', reliable: false, serialization: 'json' });
        const H = this.host = { ev, st };
        st.on('data', (m) => { if (this.host === H) this._guestFast(m); });
        ev.on('open', () => { if (this.host === H) ev.send({ t: 'hello', name: this.me.name, op: this.me.op, ver: this.me.ver, did: this.me.did, was: this.me.was, ld: this.me.ld ? 1 : 0 }); });
        ev.on('data', (m) => {
          if (!m || this.host !== H) return;
          if (m.t === 'welcome') { clearTimeout(t); done = true; this._cancel = null; this.slot = m.slot; this.op = m.op; this.playing = !!m.playing; this.setStatus('연결됨'); ok(m); }   // playing: 이미 출격한 방에 들어옴 (이걸 안 켜면 동료를 그리지 않음)
          else if (m.t === 'reject') fail(m.why);
          else if (m.t === 'full') fail('방이 꽉 찼습니다 (최대 4명).');
          else if (m.t === 'roster') { this.roster = m.roster; if (m.mode && this.op) this.op.mode = m.mode; for (const s of [...this.remote.keys()]) if (!m.roster.some(r => r.slot === s)) this.remote.delete(s); this.emit('roster', this.roster); }
          else if (m.t === 'start') { this.op = m.op; this.playing = true; this.emit('start', m.op); }
          else if (m.t === 'end') { this.playing = false; this.endT = performance.now(); this.emit('end'); }
          else if (m.t === 'g') { if (m.to == null || m.to === this.slot) this.emit('msg', m); }
          else if (m.t === 'ping') ev.send({ t: 'pong', k: m.k });
          else if (m.t === 'pong') { const me = this.roster.find(r => r.slot === this.slot); this.myPing = Math.round(performance.now() - m.k); if (me) me.ping = this.myPing; }
          else this._guestFast(m);
        });
        ev.on('close', () => { if (done && this.host === H && this.role === 'guest') { this.role0 = 'guest'; this.over = performance.now() - (this.endT || -1e9) < 4000; this.leave(); this.emit('error', '방장과 연결이 끊겼습니다.'); } });
        t = setTimeout(() => { if (performance.now() - t0 < Math.max(wait, 15000)) attempt(); else fail('방장 기기와 연결하지 못했습니다 (방이 닫혔거나, 학교 · 회사망이 직접 연결을 막음).'); }, 10000);
      };
      attempt();
    });
  }
  _guestFast(m) { if (!m) return; if (m.t === 's') this._store(m.slot, m); else if (m.t === 'z') this.emit('zs', m); }
  // 맵을 바꿔 불러오러 감: 방장이 내 자리를 지켜 둠
  away() { if (this.role === 'guest' && this.host?.ev?.open) this.host.ev.send({ t: 'away' }); }

  // ───── 공통 ─────
  _store(slot, s) {
    if (slot === this.slot) return;
    let b = this.remote.get(slot); if (!b) this.remote.set(slot, b = []);
    b.push({ t: performance.now(), s });
    if (b.length > 30) b.splice(0, b.length - 30);
  }
  setMe(o) {   // 대원 바꿈 등
    Object.assign(this.me, o);
    if (this.role === 'host') this._roster(); else if (this.host?.ev?.open) this.host.ev.send({ t: 'me', op: this.me.op, name: this.me.name, ld: this.me.ld ? 1 : 0 });
  }
  // 매 프레임: 내 상태 20Hz 보내기 · 2초마다 핑
  tick(dt, mine) {
    if (!this.role) return;
    if ((this._pingT -= dt) <= 0) {
      this._pingT = 2;
      const k = performance.now();
      if (this.role === 'host') { for (const P of [...this.peers.values()]) { if (P.ev?.open) P.ev.send({ t: 'ping', k }); if (P.away && k - P.away > AWAY) this._drop(P); } this._roster(); }
      else if (this.host?.ev?.open) this.host.ev.send({ t: 'ping', k });
    }
    if (!mine || (this._sendT -= dt) > 0) return;
    this._sendT = 0.05;
    const m = { t: 's', slot: this.slot, ...mine };
    if (this.role === 'host') { for (const P of this.peers.values()) this._fast(P, m); }
    else if (this.host) this._fast(this.host, m);
  }
  // 게임 사건 (신뢰 채널): 방장 → 모두 (to 를 주면 그 사람만) · 참가자 → 방장 (방장이 다른 참가자에게 중계, to: 0 이면 방장만)
  // 게임 사건 보내기. t · from · to 는 봉투가 쓰는 이름이라 내용에 넣으면 덮어써짐 (시간 값은 h 등 다른 이름으로)
  send(m, to) {
    if (!this.role) return;
    m.t = 'g'; m.from = this.slot; if (to != null) m.to = to;
    if (this.role === 'host') { for (const [s, P] of this.peers) if ((to == null || to === s) && P.ev?.open) P.ev.send(m); }
    else if (this.host?.ev?.open) this.host.ev.send(m);
  }
  // 방장 → 모두, 늦으면 버리는 채널 (좀비 위치 등)
  sendState(m) { if (this.role === 'host') for (const P of this.peers.values()) this._fast(P, m); }
  pingOf(slot) { return this.roster.find(r => r.slot === slot)?.ping ?? 0; }
  leave() {
    const was = this.role; this.role = null; this.playing = false;
    try { if (was === 'host') for (const P of this.peers.values()) { P.ev?.send?.({ t: 'end' }); } } catch (e) {}
    const p = this.peer; if (p) setTimeout(() => { try { p.destroy(); } catch (e) {} }, was === 'host' ? 250 : 0);   // 방장: '끝' 알림이 나간 뒤에 끊음
    this.peer = null; this.host = null; this.peers.clear(); this.pend.clear(); this.remote.clear(); this.roster = [];
    const c = this._cancel; this._cancel = null; c?.();
    this.emit('roster', []); this.setStatus('');
  }
}
