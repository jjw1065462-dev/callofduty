// 방 주소(?room=코드 · ?mkroom=코드)로 열린 페이지: 맵을 불러오기 전에 먼저 방에 접속함
//   맵 정보가 주소에 없거나 방장의 맵과 다르면, 불러오기 전에 맞는 주소로 바로 바꿔 엶 (엉뚱한 맵을 다 불러온 뒤 다시 불러오던 것)
//   맵을 불러오는 동안 로딩 화면에 방 코드 · 작전 · 모인 사람을 보여 주고, 다 불러오면 coopUI 가 이 연결을 그대로 넘겨받음
import { Net, SQUAD, cleanCode, newCode, tagOf } from './net.js';

export const MODES = { patrol: '합동 정찰', pvez: '세계 수호', raid: '현장 진압' };
const Q = new URLSearchParams(location.search), SEAT = 'cityfront.seat', HOPS = 'cityfront.hops';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const DID = Math.random().toString(36).slice(2, 12);   // 이 접속의 표식
// 이름: 계정에 정한 대원 이름 → 전에 방에서 쓴 이름 → GUEST-번호 (이메일 앞부분은 남에게 보이므로 쓰지 않음)
export const NAME_KEY = 'cityfront.netName'; const guestName = 'GUEST-' + Math.floor(1000 + Math.random() * 9000);
export const myName = (nick) => nick || (() => { try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; } })() || guestName;
// 앉았던 자리: 페이지가 새로 열려도(맵 바꾸기 · 튕김) 방장이 같은 사람인 줄 알게
export const seat = {
  get(code) { try { const s = JSON.parse(sessionStorage.getItem(SEAT) || 'null'); return s && s.code === code && Date.now() - s.t < 3600000 ? s.did : null; } catch (e) { return null; } },
  set(code) { try { sessionStorage.setItem(SEAT, JSON.stringify({ code, did: DID, t: Date.now() })); } catch (e) {} },
  clear() { try { sessionStorage.removeItem(SEAT); } catch (e) {} },
};
// 방장의 작전 op 에 맞는 맵 주소
export function opQuery(op) {
  const q = new URLSearchParams();
  if (op?.map === 'raid') { q.set('map', 'raid'); q.set('rm', op.rm); q.set('seed', op.seed | 0); q.set('mp', '1'); }
  else if (op?.map === 'zone') { q.set('map', 'zone'); q.set('seed', op.seed); q.set('diff', op.diff); if (op.mp) q.set('mp', '1'); if (op.mis) q.set('mis', op.mis); }
  if (Q.get('ps')) q.set('ps', Q.get('ps'));   // 시험용 신호 교환 서버
  return q;
}
const sameUrl = (op) => {
  const m = Q.get('map') || '', n = (k) => +Q.get(k) || 0; if (m !== (op?.map || '')) return false;
  if (m === 'raid') return Q.get('rm') === op.rm && n('seed') === op.seed && n('mp') === 1;
  if (m === 'zone') return n('seed') === op.seed && n('diff') === op.diff && n('mp') === (op.mp | 0) && !Q.get('story') && !Q.get('camp');
  return true;
};
export function goRoom(op, code, wait = false, replace = false) {
  const q = opQuery(op); q.set('room', code); if (wait) q.set('rw', '1');
  const url = location.pathname + '?' + q; if (replace) location.replace(url); else location.href = url;
}
// 주소에서 방 표시 지우기 (방을 나간 뒤 새로고침하면 다시 들어가던 것)
export function clearRoomUrl() {
  const q = new URLSearchParams(location.search); let d = false; for (const k of ['room', 'rw', 'mkroom', 'cmode']) if (q.has(k)) { q.delete(k); d = true; }
  if (d) { const s = String(q); history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); }
}
export const inviteUrl = (op, code) => { const q = opQuery(op); q.delete('ps'); q.set('room', code); return location.origin + location.pathname + '?' + q; };

export const early = { on: false, role: null, code: '', net: null, err: null, done: null };
let box = null;
const card = () => {
  const n = early.net, L = document.getElementById('loading'); if (!L || !early.on) return;
  if (!box) { box = document.createElement('div'); box.id = 'loadRoom'; L.appendChild(box); }
  const link = n && (n.role === 'host' ? n.roster.length : n.slot != null), M = MODES[n?.op?.mode];
  box.innerHTML = `<div><span>방</span><b>${esc(early.code)}</b><em>${early.err ? esc(early.err) : !link ? (early.role === 'host' ? '방 여는 중…' : '접속하는 중…') : (early.role === 'host' ? '방을 열었습니다' : '접속됨') + (M ? ' · ' + M : '')}</em></div>`
    + (link ? `<ul>${n.roster.map(r => `<li><i style="background:${SQUAD[r.slot].css}"></i><u>${esc(tagOf(r.name, r.slot))}</u>${esc(r.name)}${r.ld && r.slot !== n.slot ? '<small>불러오는 중</small>' : ''}</li>`).join('')}</ul>` : '');
};
export const earlyClose = () => { early.on = false; box?.remove(); box = null; };

// 맵을 불러오기 전에 부름. me: { name, op, ver }. 다른 맵으로 옮겨 가는 중이면 끝나지 않는 약속을 돌려줌 (boot 가 멈춰 있게)
export async function earlyRoom(me) {
  const room = cleanCode(Q.get('room')), mk = Q.get('mkroom'), wait = Q.get('rw') ? 120000 : 0;
  if (room.length === 6) {
    Object.assign(early, { on: true, role: 'guest', code: room }); card();
    const net = early.net = new Net({ ...me, did: DID, was: seat.get(room), ld: 1 });
    net.on.roster = net.on.status = card;
    net.on.error = (m) => { early.err = m; card(); };
    net.on.msg = (m) => { if (m.k === 'mv' && m.from === 0 && m.op) goRoom(m.op, cleanCode(m.code), true, true); };   // 불러오는 사이에 방장이 임무를 바꿈
    let moving = false;
    early.done = net.joinRoom(room, wait).then((w) => {
      seat.set(room);
      if (!sameUrl(w.op) && hop(room)) { moving = true; net.away(); setTimeout(() => goRoom(w.op, room, false, true), 120); return new Promise(() => {}); }
      return w;
    });
    early.done.catch((e) => { early.err = e.message; card(); });
    // 주소에 맵이 없으면(코드만 든 링크) 방장의 맵을 알 때까지 잠깐 기다림. 맵이 있으면 기다리지 않고 같이 불러옴
    if (!Q.get('map')) { await Promise.race([early.done.catch(() => {}), new Promise(r => setTimeout(r, 9000))]); if (moving) await new Promise(() => {}); }
    return;
  }
  // 방장: 맵과 함께 방도 바로 엶 (임무를 고르고 옮겨 온 경우). 함께 옮기는 참가자가 먼저 와서 기다릴 수 있게
  const map = Q.get('map') || '', mode = MODES[Q.get('cmode')] ? Q.get('cmode') : 'patrol', seed = +Q.get('seed') || 0;
  if (mk && (mode === 'patrol' ? !map : seed && Q.get('mp') === '1' && map === (mode === 'raid' ? 'raid' : 'zone'))) {
    const op = { map, seed, diff: map === 'zone' ? +Q.get('diff') || 0 : 0, mp: map ? 1 : 0, mode, ...(map === 'raid' ? { rm: Q.get('rm') } : {}), mis: Q.get('mis') || '' };
    if (map === 'zone' && !op.diff) return;
    Object.assign(early, { on: true, role: 'host', code: cleanCode(mk).length === 6 ? cleanCode(mk) : newCode() });
    const keep = cleanCode(mk).length === 6;
    early.done = (async () => {
      for (let i = 0; ; i++) {
        const net = early.net = new Net({ ...me, did: DID, ld: 1 }); net.on.roster = net.on.status = card; card();
        try { await net.hostRoom(early.code, op); break; }
        catch (e) { if (i >= 4 || !/이미 쓰이는/.test(e.message)) throw e; if (keep && i < 3) await new Promise(r => setTimeout(r, 1500)); else early.code = newCode(); }   // 새로고침 직후엔 옛 방이 잠깐 남아 있음 → 같은 코드로 다시
      }
      const q = new URLSearchParams(location.search); q.set('mkroom', early.code); history.replaceState(null, '', location.pathname + '?' + q);   // 새로고침해도 같은 코드로
      card();
    })();
    early.done.catch((e) => { early.err = e.message; card(); });
  }
}
// 같은 방에서 맵을 자꾸 바꿔 여는 고리에 빠지지 않게 (30초에 3번까지)
function hop(code) {
  try { const h = JSON.parse(sessionStorage.getItem(HOPS) || '[]').filter(x => x.c === code && Date.now() - x.t < 30000); if (h.length >= 3) return false; h.push({ c: code, t: Date.now() }); sessionStorage.setItem(HOPS, JSON.stringify(h)); } catch (e) {}
  return true;
}
