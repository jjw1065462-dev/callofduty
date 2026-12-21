// 강습 작전 난이도 1~5. 출현 적: 브루저 2단계+, 차저 3단계+, 기가 4단계+ (병사 작전: 신호탄 증원 2+, 박격포 3+).
// 단계마다 목표 수 · 적 밀도 · 체력 · 증원 · 시간 · 탈출 대기 · 대형 개체가 달라짐
// 좀비 작전(격리구역)은 판마다 맵을 새로 뽑음 (seed). 단계가 높을수록 무너진 구역·둥지가 많아짐
export const DIFFS = [null,
  { n: 1, name: '정찰', sites: 2, en: 0.6, hp: 0.8, lives: 7, time: 25 * 60, exfil: 60, giga: 'none', ruin: 0.35, desc: '목표 2개 · 적 적음 · 증원 7 · 25분 · 워커·헌터만 (병사: 신호탄 증원·박격포 없음)' },
  { n: 2, name: '교전', sites: 3, en: 0.8, hp: 0.9, lives: 6, time: 22 * 60, exfil: 75, giga: 'none', ruin: 0.45, desc: '목표 3개 · 적 조금 적음 · 증원 6 · 22분 · 브루저 등장 (병사: 신호탄 증원)' },
  { n: 3, name: '강습', sites: 3, en: 1.0, hp: 1.0, lives: 5, time: 20 * 60, exfil: 90, giga: 'none', ruin: 0.55, desc: '목표 3개 · 기본 · 증원 5 · 20분 · 차저 등장 (병사: 박격포)' },
  { n: 4, name: '섬멸', sites: 4, en: 1.25, hp: 1.15, lives: 4, time: 22 * 60, exfil: 105, giga: 2, ruin: 0.65, desc: '목표 4개 · 적 많음 · 증원 4 · 22분 · 기가 워커 등장 (목표 2개 뒤)' },
  { n: 5, name: '지옥', sites: 5, en: 1.5, hp: 1.3, lives: 3, time: 25 * 60, exfil: 120, giga: 1, ruin: 0.78, desc: '목표 5개 · 적 매우 많고 단단함 · 증원 3 · 25분 · 기가 워커 2마리 · 차저 자주' },
];
const KEY = 'cf_diff';
export function getDiff() {
  const q = +new URLSearchParams(location.search).get('diff');
  if (q >= 1 && q <= 5) return q;
  try { const v = +localStorage.getItem(KEY); if (v >= 1 && v <= 5) return v; } catch (e) {}
  return 3;
}
export function setDiff(n) { try { localStorage.setItem(KEY, String(n)); } catch (e) {} }
// 판마다 새 맵: 주소의 seed (없으면 새로)
export function mapSeed() {
  const q = +new URLSearchParams(location.search).get('seed');
  return q > 0 ? q : 1 + Math.floor(Math.random() * 2e9);
}
