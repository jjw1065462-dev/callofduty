// 해방 전쟁: 모든 대원이 함께 쓰는 미국 전선 (서버 문서 하나 war/now — 통신은 warNet.js, 화면은 ui/warMap.js · ui/warNews.js)
//   · 강습 임무를 깰 때마다 그 주의 해방도가 오름. 100% 가 되면 해방되고, 보급선이 이어진 이웃 주로 전선이 넓어짐
//   · 점령된 주는 시간이 지나면 '적 저항'만큼 해방도가 다시 줄어듦 (이웃이 모두 해방돼 포위되면 저항이 멈춤)
//   · 해방한 주를 적이 되찾으러 오면 방어전: 정해진 시간 안에 막지 못하면 잃음
//   · 주요 명령: 모두가 함께 채우는 목표. 이루면 참여한 대원에게 미션 토큰
//   · 하루 참전 인원이 많을수록 한 사람 몫이 작아짐 → 몇 명이 하든 전쟁 속도가 비슷함
// 서버에는 돌아가는 프로그램이 없으므로, 시간에 따른 변화(저항 · 방어전 끝 · 명령 교체)는 저장된 값과 지금 시각으로 어느 기기에서나 똑같이 계산함 (advance)
//   → 이 파일의 함수는 같은 입력이면 반드시 같은 결과를 내야 함 (Math.random · 이 기기 시각 쓰지 않기)
import { STATES } from '../ui/usmap.js';

export const HOUR = 3600e3, DAY = 24 * HOUR;
export const HOME = ['CO', 'VA'];   // 본거지: 늘 우리 땅 (공격받지 않음)
const LINK = 'WA:OR ID AK|OR:ID NV CA|CA:NV AZ HI|MT:ID WY ND SD|ID:NV UT WY|WY:UT CO NE SD|NV:UT AZ|UT:CO AZ|CO:NE KS OK NM|AZ:NM|NM:OK TX|ND:SD MN|SD:NE IA MN|NE:KS MO IA|KS:OK MO|MN:IA WI|IA:MO IL WI|MO:OK AR TN KY IL|WI:IL MI|IL:KY IN|IN:KY OH MI|MI:OH|OH:KY WV PA|TX:OK AR LA|OK:AR|AR:LA MS TN|LA:MS|MS:TN AL|AL:TN GA FL|FL:GA|GA:TN NC SC|SC:NC|NC:TN VA|TN:KY VA|KY:WV VA|VA:WV MD|WV:PA MD|MD:PA DE|DE:PA NJ|PA:NY NJ|NJ:NY|NY:CT MA VT|CT:MA RI|RI:MA|MA:NH VT|VT:NH|NH:ME';
export const NEAR = Object.fromEntries(Object.keys(STATES).map(k => [k, []]));
for (const l of LINK.split('|')) { const [a, b] = l.split(':'); for (const c of b.split(' ')) { NEAR[a].push(c); NEAR[c].push(a); } }
export const ALL = Object.keys(STATES);
const BIG = new Set('CA TX FL NY PA IL OH GA MI NC'.split(' ')), SMALL = new Set('WY VT DE RI ND SD MT NH ME AK HI ID NE WV NM CT'.split(' '));
export const tier = (st) => BIG.has(st) ? 3 : SMALL.has(st) ? 1 : 2;   // 점령 규모
export const TIER_NAME = ['', '소', '중', '대'];
const HP = [0, 3000, 4000, 6000], RES = [0, 0.06, 0.1, 0.16];   // 해방에 필요한 영향력 · 적 저항(한 시간에 %)
const ATK_HP = [0, 300, 420, 700], ATK_H = [0, 36, 36, 48], ATK_GAP = 48 * HOUR, KEEP = 0.5;   // 방어전: 막는 데 필요한 영향력 · 시간 · 다음 공격까지 · 잃었을 때 남는 해방도
const WIN_REST = 3 * DAY;   // 전 지역 해방 뒤 새 전쟁까지
// 임무 하나 · 작전 완료(마지막 임무) 영향력 (난이도 1~10)
export const IMP = [0, 60, 90, 50, 65, 70, 80, 90, 100, 115, 130], IMP_OP = [0, 0, 0, 120, 150, 270, 300, 330, 380, 425, 480];
export const IMP_MAX = 1300;   // 한 번에 더할 수 있는 최대 (docs/firestore.rules 와 같게)
const EPOCH = Date.UTC(2026, 11, 25);

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; };
const copy = (o) => JSON.parse(JSON.stringify(o));
const dayOf = (t) => Math.floor((t + 9 * HOUR) / DAY);   // 한국 자정에 바뀜
const NOATK = { st: '', at: 0, end: 0, hp: 0, v: 0 };

// 오늘 · 어제 참전한 대원 수 (많은 쪽)
export function fighters(W, t) { const d = dayOf(t), D = W.day; return Math.max(1, D.d === d ? Math.max(D.n, D.y) : D.d === d - 1 ? D.n : 0); }
export const share = (n) => 1.1 / (1 + 0.3 * (n - 1));   // 한 사람 몫 (v0.58.1: 한 판에 오르는 해방도를 거의 절반으로)
export const DEF_K = 1.8;   // 방어전은 시간이 정해져 있어 예전과 같은 빠르기로
export const impact = (diff, last) => (IMP[diff] || 0) + (last ? IMP_OP[diff] || 0 : 0);
export const owned = (W, st) => HOME.includes(st) || !!W.s[st]?.o;

// 한 주의 지금 모습
export function look(W, st, now) {
  const home = HOME.includes(st), e = W.s[st], own = home || !!e?.o, T = tier(st), hp = HP[T], nb = NEAR[st];
  const link = nb.filter(k => owned(W, k)), siege = !own && nb.length > 1 && link.length === nb.length, front = !own && link.length > 0;
  const res = own || siege ? 0 : RES[T], v = own ? hp : Math.max(0, Math.min(hp, (e?.v || 0) - hp * res / 100 * Math.max(0, now - (e?.t || now)) / HOUR));
  const atk = W.atk.st === st ? { ...W.atk, pct: Math.min(100, W.atk.v / W.atk.hp * 100), left: Math.max(0, W.atk.end - now), time: Math.min(100, (now - W.atk.at) / (W.atk.end - W.atk.at) * 100) } : null;
  const d = dayOf(now), today = e?.d?.[0] === d ? e.d[1] : 0;
  return { st, home, own, front, siege, link, tier: T, hp, v, res, pct: v / hp * 100, atk, n: e?.n || 0, today: today / hp * 100, since: own && !home ? e.t : 0, open: front || !!atk };
}

const news = (W, k, t, st = '', x = 0) => { W.log.unshift({ k, st, t, x }); W.log.length = Math.min(W.log.length, 12); };

// ───── 주요 명령 ─────
//   k: lib(그 주를 해방) · kill(좀비 처치) · mis(난이도 이상 임무) · reg(권역 안의 임무) · smp(샘플 확보)
const KILLS = [['walker', 500], ['hunter', 90], ['armor', 80], ['high', 45], ['dash', 40], ['bruiser', 24], ['warrior', 30]];
function order(W, id, at) {
  const h = hash(`mo.${W.w}.${id}`), N = fighters(W, at), k = 1 + 0.6 * (Math.min(N, 60) - 1), kind = id % 3 === 1 ? 'lib' : ['kill', 'reg', 'kill', 'smp', 'mis'][h % 5];
  const F = ALL.map(s => look(W, s, at)).filter(s => s.front); if (!F.length) return { id, k: '', a: '', n: 0, g: 0, at, end: at + DAY, r: 0 };
  const O = (k, a, g, days, r) => ({ id, k, a, n: 0, g: Math.round(g), at, end: at + days * DAY, r });
  if (kind === 'lib') { const L = F.sort((a, b) => (a.hp - a.v) - (b.hp - b.v) || hash(a.st + h) - hash(b.st + h)); return O('lib', L[0].st, 1, 6, 25); }
  if (kind === 'kill') { const [z, g] = KILLS[(h >>> 4) % KILLS.length]; return O('kill', z, Math.ceil(g * k / 5) * 5, 4, 15); }
  if (kind === 'reg') { const R = [...new Set(F.map(s => STATES[s.st].r))].sort(); return O('reg', R[(h >>> 4) % R.length], 6 * k, 4, 15); }
  if (kind === 'smp') return O('smp', '', 30 * k, 4, 15);
  return O('mis', String([3, 4, 5][(h >>> 4) % 3]), 7 * k, 4, 18);
}
export function fresh(w, id, at) {
  const W = { v: 1, w, at, win: 0, s: {}, atk: { ...NOATK }, mo: null, hist: [], log: [], day: { d: 0, n: 0, m: 0, y: 0 }, tot: { m: 0, k: 0 }, c: { st: '', a: 0, id: '' } };
  W.mo = order(W, id, at); news(W, 'war', at, '', w); return W;
}
// 아직 아무도 싸우지 않은 전쟁 (서버 문서가 없을 때): 어느 기기에서나 같은 첫 명령
export const unborn = (now) => fresh(1, 1, EPOCH + Math.floor((now - EPOCH) / (6 * DAY)) * 6 * DAY);

function endOrder(W, ok, t) {
  const m = W.mo;
  if (m.k) { W.hist.unshift({ id: m.id, k: m.k, a: m.a, g: m.g, n: m.n, r: m.r, ok: ok ? 1 : 0, t }); W.hist.length = Math.min(W.hist.length, 4); news(W, ok ? 'mok' : 'mof', t, '', m.id); }
  W.mo = order(W, m.id + 1, t);
}
// 저장된 전쟁을 지금 시각까지 진행 (끝난 방어전 · 명령 · 새 전쟁)
export function advance(W0, now) {
  let W = copy(W0);
  for (let i = 0; i < 400; i++) {
    const a = W.win ? W.win + WIN_REST : Infinity, b = W.atk.st ? W.atk.end : Infinity, c = W.win ? Infinity : W.mo.end, t = Math.min(a, b, c);
    if (t > now) break;
    if (t === a) { const hist = W.hist; W = fresh(W.w + 1, W.mo.id + 1, t); W.hist = hist; }   // 지난 명령의 보상은 새 전쟁에서도 받을 수 있게
    else if (t === b) { const st = W.atk.st, L = look(W, st, t); W.s[st] = { o: 0, v: Math.round(L.hp * KEEP), t, n: 0, d: [0, 0] }; W.atk = { ...NOATK, end: t }; news(W, 'lost', t, st); }
    else endOrder(W, false, t);
  }
  return W;
}
// 임무 하나를 반영 → { W: 새 전쟁, out: 무엇이 바뀌었는지 }
//   c: { id, st, diff, k, n (작전의 몇 번째 / 모두 몇 개), z: { 좀비 종류: 처치 수 }, smp }, isNew: 오늘 처음 참전한 대원인지
export function apply(W0, c, now, isNew = false) {
  const W = advance(W0, now), d = dayOf(now);
  if (W.day.d !== d) W.day = { d, n: 0, m: 0, y: W.day.d === d - 1 ? W.day.n : 0 };
  if (isNew) W.day.n++; W.day.m++; W.tot.m++;
  const kills = Object.values(c.z || {}).reduce((s, n) => s + (n | 0), 0); W.tot.k += kills;
  const L = look(W, c.st, now), N = fighters(W, now), a = Math.min(IMP_MAX, Math.round(impact(c.diff, c.k >= c.n) * share(N)));
  const out = { st: c.st, a: 0, kind: 'none', before: L.pct, after: L.pct, gain: 0, freed: false, held: false, N, mo: null, moDone: false };
  const put = (o) => { const e = W.s[c.st], t = e?.d?.[0] === d ? e.d[1] : 0; W.s[c.st] = { o: 0, v: 0, t: now, n: (e?.n || 0) + 1, d: [d, t + out.a], ...o }; };
  if (L.atk) {   // 방어전
    const g = Math.min(IMP_MAX, Math.round(a * DEF_K)); out.kind = 'def'; out.a = g; out.before = L.atk.pct; W.atk.v = Math.min(W.atk.hp, W.atk.v + g); out.after = W.atk.v / W.atk.hp * 100;
    if (W.atk.v >= W.atk.hp) { out.held = true; W.atk = { ...NOATK, end: now }; news(W, 'def', now, c.st); }
  } else if (L.front) {
    out.kind = 'lib'; out.a = a; const v = Math.min(L.hp, L.v + a); out.after = v / L.hp * 100; out.freed = v >= L.hp;
    put({ o: out.freed ? 1 : 0, v: Math.round(v) });
    if (out.freed) news(W, 'lib', now, c.st);
  }
  out.gain = out.after - out.before;
  // 주요 명령
  const m = W.mo, up = !m.k ? 0 : m.k === 'lib' ? +(out.freed && m.a === c.st) : m.k === 'kill' ? (c.z?.[m.a] | 0) : m.k === 'mis' ? +(c.diff >= +m.a) : m.k === 'reg' ? +(STATES[c.st].r === m.a) : m.k === 'smp' ? (c.smp | 0) : 0;
  if (up || (m.k === 'lib' && m.a === c.st && out.a)) { m.n = Math.min(m.g, m.n + up); out.mo = { ...m, up }; if (m.n >= m.g) { out.moDone = true; endOrder(W, true, now); } }
  // 전 지역 해방
  if (!W.win && ALL.every(k => owned(W, k))) { W.win = now; news(W, 'win', now, '', W.w); }
  // 적의 역습: 싸움이 있을 때만 시작 (아무도 없는 동안 잃지 않게). 해방한 지 12시간이 지난, 적과 맞닿은 주
  if (!W.win && !W.atk.st && now - W.atk.end > ATK_GAP) {
    const T = ALL.filter(k => !HOME.includes(k) && W.s[k]?.o), P = T.filter(k => now - W.s[k].t > 12 * HOUR && NEAR[k].some(x => !owned(W, x)));
    if (T.length > 2 && P.length) {
      const h = hash(`atk.${W.w}.${W.tot.m}`), st = P.sort((x, y) => hash(x + h) - hash(y + h))[0], q = tier(st);
      W.atk = { st, at: now, end: now + ATK_H[q] * HOUR, hp: Math.round(ATK_HP[q] * (1 + 0.12 * (Math.min(N, 10) - 1))), v: 0 }; news(W, 'atk', now, st);
    }
  }
  W.at = now; W.c = { st: c.st, a: out.a, id: c.id };
  return { W, out };
}
export function tally(W, now) {
  const A = ALL.map(s => look(W, s, now));
  return { free: A.filter(s => s.own).length, all: ALL.length, front: A.filter(s => s.front).length, atk: A.find(s => s.atk) || null, pct: A.reduce((n, s) => n + (s.own ? 100 : s.pct), 0) / ALL.length };
}
// 서버에서 온 값을 그대로 믿지 않고 모양을 맞춤 (이상한 값 때문에 화면이 멈추지 않게)
export function clean(r) {
  const I = (v, a = 0, b = 9e15) => Math.max(a, Math.min(b, Math.round(+v || 0))), St = (s) => STATES[s] ? s : '', arr = (a, n) => (Array.isArray(a) ? a : []).slice(0, n);
  const M = (m) => ({ id: I(m?.id), k: ['lib', 'kill', 'mis', 'reg', 'smp'].includes(m?.k) ? m.k : '', a: String(m?.a ?? '').slice(0, 10), n: I(m?.n), g: Math.max(1, I(m?.g)), at: I(m?.at), end: I(m?.end), r: I(m?.r, 0, 60) });
  if (!r || !r.mo || !r.s) return null;
  const s = {}; for (const k of ALL) { const e = r.s[k]; if (e && !HOME.includes(k)) s[k] = { o: e.o ? 1 : 0, v: I(e.v, 0, HP[tier(k)]), t: I(e.t), n: I(e.n), d: [I(e.d?.[0]), I(e.d?.[1])] }; }
  const q = r.atk || {}, atk = St(q.st) ? { st: q.st, at: I(q.at), end: I(q.end), hp: Math.max(1, I(q.hp)), v: I(q.v) } : { ...NOATK, end: I(q.end) }, mo = M(r.mo);
  if (mo.k === 'lib' && !STATES[mo.a]) mo.k = '';
  return { v: 1, w: I(r.w, 1), at: I(r.at), win: I(r.win), s, atk, mo: { ...mo, end: Math.max(mo.end, mo.at + HOUR) },
    hist: arr(r.hist, 4).map(h => ({ ...M(h), ok: h?.ok ? 1 : 0, t: I(h?.t) })).filter(h => h.k).map(({ at, end, ...h }) => h),
    log: arr(r.log, 12).map(l => ({ k: String(l?.k || '').slice(0, 4), st: St(l?.st), t: I(l?.t), x: I(l?.x) })), day: { d: I(r.day?.d), n: I(r.day?.n), m: I(r.day?.m), y: I(r.day?.y) }, tot: { m: I(r.tot?.m), k: I(r.tot?.k) }, c: { st: St(r.c?.st), a: I(r.c?.a), id: String(r.c?.id || '').slice(0, 24) } };
}
