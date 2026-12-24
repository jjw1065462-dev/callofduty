// 급습 규칙 (R4): 용의자 사기 · 항복 · 교전 규칙 · 점수의 숫자만 모음 (움직임은 raidPeople.js)
//   사기(0~100): 외치기 · 섬광 · 문 부수기 · 부상 · 동료 체포로 내려가고, 총을 쏘면 조금 오름. 낮을수록 항복
//   점수: 살려서 체포가 사살보다 훨씬 큼. 사살이나 부당한 무력 사용이 하나라도 있으면 S 없음
export const TRAITS = {
  // m: 처음 사기 범위, k: 사기가 깎이는 정도, hes: 기습 때 망설일 확률, flee: 망설인 뒤 달아날 확률, fake: 거짓 항복, hold: 숨긴 무기
  coward: { m: [42, 60], k: 1.3, hes: 0.85, flee: 0.45, fake: 0, hold: 0.1 },
  normal: { m: [58, 78], k: 1, hes: 0.65, flee: 0.35, fake: 0.22, hold: 0.25 },
  fanatic: { m: [82, 100], k: 0.6, hes: 0.3, flee: 0.05, fake: 0.6, hold: 0.6 },
};
export const TRAIT_N = { coward: '겁쟁이', normal: '보통', fanatic: '광신' };
export const M = { yell: 17, yellMore: 10, near: 5, brave: 0.45, flash: 45, breach: 14, wound: 24, disarm: 30, friend: 13, shots: 3, aim: 8, fire: 3, rest: 1,
  give: 20,        // 외쳤을 때 이보다 낮으면 항복
  hesGive: 34,     // 망설임이 끝났을 때 이보다 낮으면 항복
  self: 13 };      // 외치지 않아도 스스로 항복
export const THREAT_T = 2;       // 공격 행동 뒤 이만큼은 무력 사용 정당
export const GRACE_T = 0.4;      // 막 항복 · 쓰러진 순간에 이미 날아간 총알은 봐줌
export const INCAP_P = 0.3;      // 몸에 맞아 죽을 만큼 다쳤을 때 숨이 붙어 쓰러질 확률
export const CLEAR_T = 45;       // 모두 확보한 뒤 보고 · 무기 회수를 마칠 시간

// 교전 규칙. q: 맞기 직전 상태 { kind, st, armed, going, hot, warned, threat(마지막 공격 행동 뒤 초), calm(항복 · 쓰러진 뒤 초) }
//   정당하면 null, 부당하면 [이름, 다쳤을 때 감점, 죽었을 때 감점]
export function judge(q) {
  if (q.kind !== 'sus') return ['민간인 사격', -20, -40];
  if (q.st === 'cuffed') return ['수갑 찬 용의자 사격', -20, -35];
  if (q.st === 'reach' || q.st === 'draw' || q.st === 'armed') return null;
  if (q.threat < THREAT_T) return null;
  if (q.st === 'comply' || q.st === 'incap') return q.calm < GRACE_T ? null : q.st === 'incap' ? ['쓰러진 용의자 사격', -12, -25] : ['항복한 용의자 사격', -15, -30];
  if (!q.armed) return q.going ? null : ['비무장 용의자 사격', -12, -25];
  if (q.st === 'hesitate') return ['망설이는 용의자 사격', -10, -20];
  if (!q.hot && !q.warned) return ['경고 없이 사격', -8, -15];
  return null;
}

export const PTS = { arrest: 35, down: 5, civ: 35, report: 5, weapon: 5 };
export const gradeOf = (n) => n >= 95 ? 'S' : n >= 85 ? 'A' : n >= 72 ? 'B' : n >= 60 ? 'C' : n >= 45 ? 'D' : 'F';
// c: { sus, arrested, incap, killed, civ, safe, rep, all, wep, wepAll, events: [{pts}] }
export function scoreOf(c) {
  const max = c.sus * PTS.arrest + c.civ * PTS.civ + c.all * PTS.report + c.wepAll * PTS.weapon, down = c.killed + c.incap;
  const lines = [[`용의자 체포 ${c.arrested}/${c.sus}`, c.arrested * PTS.arrest], [`사살 ${c.killed} · 중상 체포 ${c.incap}`, down * PTS.down], [`민간인 · 인질 확보 ${c.safe}/${c.civ}`, c.safe * PTS.civ],
    [`보고 ${c.rep}/${c.all}`, c.rep * PTS.report], [`무기 회수 ${c.wep}/${c.wepAll}`, c.wep * PTS.weapon]];
  const earned = lines.reduce((a, l) => a + l[1], 0), base = max ? Math.round(100 * earned / max) : 0, pen = c.events.reduce((a, e) => a + e.pts, 0);
  const total = Math.max(0, Math.min(100, base + pen)); let grade = gradeOf(total);
  const noS = c.killed ? '사살이 있으면 S 없음' : c.events.length ? '부당한 무력 사용이 있으면 S 없음' : '';
  if (grade === 'S' && noS) grade = 'A';
  return { base, pen, total, grade, lines, earned, max, noS: total >= 95 ? noS : '' };
}
