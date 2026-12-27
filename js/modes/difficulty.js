// 강습 작전 난이도 1~10
//   단계마다 나오는 적 종류(kinds) · 적 밀도(en) · 체력(hp) · 부가 목표 수(sites) · 증원 · 시간 · 탈출 대기 · 기가 워커 수가 달라짐
//   작전 하나에 배치되는 임무 수(mis) · 불리한 조건 수(mods) · 임무를 깰 때마다 받는 미션 토큰(tok: 첫째, 둘째, 셋째)도 단계마다 다름
//   t: 세부 규칙 묶음 1~5 (선행 단계 수 · 적 거점 수와 크기 · 암호 길이 · 하이 워커와 브루저 상한 …)
//   giga: 기가 워커가 나오는 때 — 'none' 없음, 숫자 = 끝낸 목표 수 · boss: 시타델 워커(한 판에 한 마리)가 나오는 때 — 끝낸 목표 수, 없으면 안 나옴
export const DIFF_MAX = 10;
const K = ['walker', 'hunter', 'bruiser', 'high', 'charger', 'giga'];
export const KIND_NAME = { walker: '워커', armor: '아머', hunter: '헌터', dash: '대시', high: '하이', warrior: '워리어', bruiser: '브루저', charger: '차저', giga: '기가', citadel: '시타델' };
const ALSO = { armor: 2, warrior: 3, dash: 4, citadel: 8 };   // 덩치 섞기용 종류: 나오기 시작하는 난이도
const L = (n, name, t, k, mis, mods, tok, o) => ({ n, name, t, kinds: new Set(K.slice(0, k).concat(Object.keys(ALSO).filter(x => n >= ALSO[x]))), mis, mods, tok, giga: 'none', gigaN: 0, ...o });
export const DIFFS = [null,
  L(1, '정찰', 1, 1, 1, 0, [1], { sites: 2, en: 0.55, hp: 0.8, lives: 7, time: 25 * 60, exfil: 60, ruin: 0.32 }),
  L(2, '소탕', 1, 2, 1, 0, [2], { sites: 2, en: 0.7, hp: 0.85, lives: 7, time: 25 * 60, exfil: 65, ruin: 0.38 }),
  L(3, '교전', 2, 3, 2, 0, [2, 4], { sites: 3, en: 0.85, hp: 0.9, lives: 6, time: 24 * 60, exfil: 75, ruin: 0.45 }),
  L(4, '강습', 3, 4, 2, 0, [3, 5], { sites: 3, en: 1.0, hp: 1.0, lives: 5, time: 22 * 60, exfil: 90, ruin: 0.52 }),
  L(5, '격전', 3, 5, 3, 1, [4, 6, 8], { sites: 3, en: 1.1, hp: 1.05, lives: 5, time: 22 * 60, exfil: 95, ruin: 0.58 }),
  L(6, '섬멸', 4, 6, 3, 1, [5, 7, 9], { sites: 4, en: 1.22, hp: 1.12, lives: 4, time: 23 * 60, exfil: 105, giga: 2, gigaN: 1, ruin: 0.64 }),
  L(7, '사투', 4, 6, 3, 1, [6, 8, 10], { sites: 4, en: 1.34, hp: 1.2, lives: 4, time: 24 * 60, exfil: 110, giga: 1, gigaN: 1, ruin: 0.7 }),
  L(8, '재앙', 5, 6, 3, 2, [7, 10, 12], { sites: 5, en: 1.46, hp: 1.28, lives: 3, time: 25 * 60, exfil: 120, giga: 1, gigaN: 2, boss: 2, ruin: 0.76 }),
  L(9, '지옥', 5, 6, 3, 2, [8, 11, 14], { sites: 5, en: 1.6, hp: 1.38, lives: 3, time: 26 * 60, exfil: 125, giga: 1, gigaN: 2, boss: 2, ruin: 0.82 }),
  L(10, '종말', 5, 6, 3, 2, [9, 12, 15], { sites: 5, en: 1.75, hp: 1.5, lives: 2, time: 27 * 60, exfil: 130, giga: 0, gigaN: 3, boss: 1, ruin: 0.88 }),
];
export const clampDiff = (d) => Math.max(1, Math.min(DIFF_MAX, d | 0));
const KEY = 'cf_diff2', OLD = 'cf_diff';   // 예전 5단계 → 비슷한 새 단계
// 지금 불러온 맵의 난이도 (주소의 diff, 없으면 고른 난이도)
export function builtDiff() { const q = +new URLSearchParams(location.search).get('diff'); return q >= 1 && q <= DIFF_MAX ? q | 0 : getDiff(); }
// 작전 지도에서 고른 난이도 (이 기기에 기억)
export function getDiff() {
  try {
    const v = +localStorage.getItem(KEY); if (v >= 1 && v <= DIFF_MAX) return v | 0;
    const o = +localStorage.getItem(OLD); if (o >= 1 && o <= 5) return [0, 1, 3, 4, 6, 8][o | 0];
  } catch (e) {}
  return 3;
}
export function setDiff(n) { try { localStorage.setItem(KEY, String(clampDiff(n))); } catch (e) {} }
// 좀비 작전 맵: 주소의 seed (없으면 새로)
export function mapSeed() {
  const q = +new URLSearchParams(location.search).get('seed');
  return q > 0 ? q : 1 + Math.floor(Math.random() * 2e9);
}
