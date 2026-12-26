// 레벨 1~100 · 계급 20단계 · 경험치
//   다음 레벨까지 필요 경험치: 1200 + 200(L-1) + 10(L-1)²  → 1레벨 1,200, 40레벨 약 24,000, 99레벨 약 117,000 (만렙까지 약 427만)
//   레벨은 저장하지 않고 쌓은 경험치에서 바로 계산 → 표를 바꾸면 모두의 레벨이 저절로 다시 정해짐 (v0.57.0 에서 80 → 100, 필요량 늘림)
//   경험치 저장: 계정별(로그인했으면 그 계정, 아니면 게스트) localStorage, 클라우드 계정이면 서버에도 같이 저장 (account.js)
export const MAX_LV = 100;
export const RANKS = [   // [시작 레벨, 계급, 영문 약자]
  [1, '훈련병', 'RCT'], [3, '이등병', 'PVT'], [6, '일등병', 'PFC'], [10, '상등병', 'CPL'], [15, '병장', 'SGT'],
  [20, '하사', 'SSG'], [25, '중사', 'SFC'], [31, '상사', 'MSG'], [37, '원사', 'SGM'], [43, '준위', 'WO'],
  [49, '소위', '2LT'], [55, '중위', '1LT'], [61, '대위', 'CPT'], [67, '소령', 'MAJ'], [73, '중령', 'LTC'],
  [79, '대령', 'COL'], [84, '준장', 'BG'], [89, '소장', 'MG'], [94, '중장', 'LTG'], [98, '대장', 'GEN'],
];
export const need = (L) => L >= MAX_LV ? Infinity : 1200 + 200 * (L - 1) + 10 * (L - 1) ** 2;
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
// 예전 표(만렙 80)로 셌을 때의 레벨: 표가 바뀐 것을 한 번 알려 줄 때만 씀
export function oldLevel(xp) { let L = 1, c = 0; while (L < 80 && xp >= (c += 600 + 90 * (L - 1) + 4 * (L - 1) ** 2)) L++; return L; }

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
