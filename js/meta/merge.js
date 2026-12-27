// 여러 기기의 진행도 합치기
//   base: 이 기기가 마지막으로 서버와 맞춘 값 · mine: 이 기기 값 · theirs: 서버 값
//   모으고 쓰는 수(경험치 · 재화)는 '이 기기에서 늘거나 준 만큼'을 서버 값에 더함 → 두 기기에서 따로 놀아도 둘 다 남고, 쓴 재화가 되살아나지 않음
import { XP_MAX, betterRaid } from './progress.js';

const COUNT = new Set(['xp', 'plays', 'kills', 'heads', 'wins', 'credits', 'tokens', 'coins', 'samples', 'rare']);
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
export function same(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));
  if (!obj(a) || !obj(b)) return false;
  const K = new Set([...Object.keys(a), ...Object.keys(b)]); K.delete('upd');
  for (const k of K) if (!same(a[k], b[k])) return false;
  return true;
}
const dayN = (d) => { const [y, m, n] = String(d?.day || '0-0-0').split('-').map(Number); return y * 400 + m * 32 + n; };
const dayP = (d) => (d.refills | 0) * 1e6 + (d.list || []).reduce((s, m) => s + (m.done ? 1000 : 0) + 999 * (m.n | 0) / (m.goal || 1), 0);
// 매일 미션은 통째로: 더 늦은 날 → 같은 날이면 더 많이 한 쪽
const daily = (a, b) => !a ? b : !b ? a : dayN(a) !== dayN(b) ? (dayN(a) > dayN(b) ? a : b) : dayP(a) > dayP(b) ? a : b;

export function merge(base, mine, theirs, key = '') {
  if (mine === undefined || same(mine, base)) return theirs === undefined ? mine : theirs;
  if (theirs === undefined || (key !== 'raid' && same(theirs, base) && !COUNT.has(key))) return mine;
  if (COUNT.has(key)) { const v = Math.max(0, (theirs | 0) + (mine | 0) - (base | 0)); return key === 'xp' ? Math.min(XP_MAX, v) : v; }
  if (key === 'daily') return daily(mine, theirs);
  if (key === 'ops') { const o = { ...theirs }; for (const k in mine) { const a = mine[k] | 0, b = o[k] | 0; o[k] = a >> 3 === b >> 3 ? a | b : Math.max(a, b); } return o; }   // 작전 진행도: 같은 작전이면 깬 임무를 합치고, 아니면 더 앞선 작전
  if (key === 'raid') { const o = { ...theirs }; for (const m in mine) if (betterRaid(mine[m], o[m])) o[m] = mine[m]; return o; }
  if (obj(mine) && obj(theirs)) { const o = {}, b = obj(base) ? base : {}; for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) o[k] = merge(b[k], mine[k], theirs[k], k); return o; }
  return typeof mine === 'number' && typeof theirs === 'number' ? Math.max(mine, theirs) : mine ?? theirs;
}
