// 작전 지도 (미국 지도): 주(지역) → 난이도 → 작전 지역(도시 3곳) → 임무
//   작전 하나 = 주 · 난이도 · 도시마다 하나. 임무 종류 · 맵 seed · 불리한 조건은 (주, 난이도, 도시, 몇 번째 작전인지)로 정해짐
//     → 어느 기기에서 열어도 같고, 실패해서 다시 해도 같은 맵
//   진행도: 계정 prog.eco.ops['TX.5.1'] = 작전 번호(gen) × 8 + 깬 임무 비트. 그 작전의 임무를 모두 깨면 번호가 하나 올라가 새 작전으로 바뀜 (economy.js)
import { STATES } from '../ui/usmap.js';
import { OPS, MODS } from '../modes/strike.js';
import { DIFFS, clampDiff } from '../modes/difficulty.js';

export { STATES };
export const REGIONS = { west: '태평양 연안', mount: '산악 지대', plain: '대평원', lakes: '오대호', gulf: '걸프 연안', south: '남동부', north: '북동부' };
export const ENVS = { forest: '숲', coast: '해안', snow: '설원', mount: '산악', desert: '사막', plain: '평원', swamp: '늪지', city: '도심' };
export const MIS_NAME = (key) => OPS[key]?.name || '';
export const MIS_DESC = (key) => OPS[key]?.desc || '';
const NAMES = ['붉은 새벽', '강철 장막', '침묵의 종', '회색 늑대', '유리 폭풍', '마지막 등불', '북극성', '쇠비', '흑요석', '잿빛 강', '얼어붙은 닻', '검은 등대', '부서진 왕관', '깊은 물', '마른 번개', '푸른 재', '밤의 모루', '하얀 못', '녹슨 심장', '먼 북소리'];

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; };
const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pickN = (arr, n, R) => { const a = arr.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(R() * a.length), 1)[0]); return out; };

export function operation(st, diff, ar, gen = 0) {
  if (!STATES[st]) st = 'TX';
  diff = clampDiff(diff); ar = Math.max(0, Math.min(2, ar | 0)); gen = Math.max(0, gen | 0);
  const D = DIFFS[diff], h = hash(`${st}.${diff}.${ar}.${gen}`), R = rng(h);
  const name = '작전 ' + NAMES[Math.floor(R() * NAMES.length)], keys = pickN(Object.keys(OPS), D.mis, R), mods = pickN(Object.keys(MODS), D.mods, R);
  return { st, diff, ar, gen, name, mods, city: STATES[st].t[ar][0], state: STATES[st].n,
    missions: keys.map((key, i) => ({ st, diff, ar, gen, i, key, mods, n: keys.length, op: name, id: `${st}.${ar}.${gen}.${i}`, seed: 1 + hash(`map.${h}.${i}`) % 2000000000 })) };
}
// 주소 · 방 정보의 'TX.1.0.2' (주.도시.작전 번호.임무) + 난이도 → 임무
export function missionById(id, diff) {
  const m = /^([A-Z]{2})\.([0-2])\.(\d{1,6})\.([0-2])$/.exec(id || ''); if (!m || !STATES[m[1]]) return null;
  return operation(m[1], diff, +m[2], +m[3]).missions[+m[4]] || null;
}
export const missionPlace = (m) => `${STATES[m.st].n} · ${STATES[m.st].t[m.ar][0]}`;
export const missionUrl = (m, mp = false) => `?map=zone&op=pvez${mp ? '&mp=1' : ''}&diff=${m.diff}&seed=${m.seed}&mis=${m.id}`;
// 마지막으로 본 지역 (이 기기)
const KEY = 'cityfront.warmap';
export const lastPick = {
  get() { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && STATES[v.st]) return { st: v.st, ar: Math.max(0, Math.min(2, v.ar | 0)) }; } catch (e) {} return { st: 'TX', ar: 0 }; },
  set(st, ar) { try { localStorage.setItem(KEY, JSON.stringify({ st, ar })); } catch (e) {} },
};
