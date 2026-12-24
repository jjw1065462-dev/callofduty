// 레벨 1~80 · 계급 20단계 · 경험치
//   다음 레벨까지 필요 경험치: 600 + 90(L-1) + 4(L-1)²  → 1레벨 600, 40레벨 약 10,000, 79레벨 약 31,000 (만렙까지 약 100만)
//   경험치 저장: 계정별(로그인했으면 그 계정, 아니면 게스트) localStorage, 클라우드 계정이면 서버에도 같이 저장 (account.js)
export const MAX_LV = 80;
export const RANKS = [   // [시작 레벨, 계급, 영문 약자]
  [1, '훈련병', 'RCT'], [3, '이등병', 'PVT'], [6, '일등병', 'PFC'], [10, '상등병', 'CPL'], [14, '병장', 'SGT'],
  [18, '하사', 'SSG'], [22, '중사', 'SFC'], [26, '상사', 'MSG'], [30, '원사', 'SGM'], [34, '준위', 'WO'],
  [38, '소위', '2LT'], [42, '중위', '1LT'], [46, '대위', 'CPT'], [51, '소령', 'MAJ'], [56, '중령', 'LTC'],
  [61, '대령', 'COL'], [66, '준장', 'BG'], [70, '소장', 'MG'], [74, '중장', 'LTG'], [78, '대장', 'GEN'],
];
export const need = (L) => L >= MAX_LV ? Infinity : 600 + 90 * (L - 1) + 4 * (L - 1) ** 2;
const CUM = [0, 0];   // CUM[L] = L레벨이 되는 데 필요한 누적 경험치
for (let L = 1; L < MAX_LV; L++) CUM[L + 1] = CUM[L] + need(L);
export const XP_MAX = CUM[MAX_LV];

export function rankOf(lv) { let r = RANKS[0]; for (const k of RANKS) if (lv >= k[0]) r = k; return { idx: RANKS.indexOf(r), name: r[1], abbr: r[2] }; }
// 누적 경험치 → { lv, into(이번 레벨에서 쌓은 양), need, frac, rank }
export function levelOf(xp) {
  xp = Math.max(0, Math.min(XP_MAX, xp | 0));
  let lv = 1; while (lv < MAX_LV && xp >= CUM[lv + 1]) lv++;
  const n = need(lv), into = lv >= MAX_LV ? 0 : xp - CUM[lv];
  return { lv, into, need: n, frac: lv >= MAX_LV ? 1 : into / n, rank: rankOf(lv), xp };
}

// 판이 끝날 때 주는 경험치 · 코인의 난이도 배율 (강습 난이도 1~10)
export const DIFF_MUL = [1, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.4, 2.8, 3.3, 4];
export function xpFor(kind, r) {
  const k = r.kills | 0, h = r.heads | 0;
  const lines = [];   // 내역 [이름, 점수]
  if (kind === 'pve') {
    lines.push(['작전 참가', 150], ['처치', k * 12], ['헤드샷', h * 6], ['목표 달성', (r.done | 0) * 350]);
    if (r.ok) lines.push(['탈출 성공', 1000]);
    const base = lines.reduce((s, l) => s + l[1], 0) - 150, mul = DIFF_MUL[r.diff | 0] || 1;   // 참가 점수는 배율 없음 (높은 난이도에 들어갔다 바로 나오기 방지)
    if (mul !== 1 && base > 0) lines.push([`난이도 ${r.diff} 배율 ×${mul}`, Math.round(base * mul) - base]);
  } else if (kind === 'raid') {   // 급습: 점수 · 등급 (실패하면 참가 + 점수 일부)
    lines.push(['작전 참가', 150]);
    if (r.ok) lines.push([`임무 점수 ${r.total}`, (r.total | 0) * 10], ['건물 확보', 500], [`등급 ${r.grade}`, { S: 600, A: 400, B: 250, C: 120, D: 50 }[r.grade] || 0], ['체포', (r.arrested | 0) * 40]);
    else lines.push([`임무 점수 ${r.total} (실패)`, Math.round((r.total | 0) * 3)]);
  } else if (kind === 'mission') {
    lines.push(['작전 완료', 800], ['처치', k * 10], ['헤드샷', h * 5]);
  } else if (kind === 'range') {
    lines.push(['표적 처치', k * 2]);
  }
  const total = Math.max(0, Math.round(lines.reduce((s, l) => s + l[1], 0)));
  return { total, lines: lines.filter(l => l[1]) };
}

// 급습 기록 비교: 등급 → 점수 → 시간
const GR = { S: 6, A: 5, B: 4, C: 3, D: 2, F: 1 };
export const betterRaid = (a, b) => !b || GR[a.grade] > GR[b.grade] || (a.grade === b.grade && (a.total > b.total || (a.total === b.total && a.time < b.time)));
