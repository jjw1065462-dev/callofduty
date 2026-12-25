// 급습 규칙 (R4): 용의자 사기 · 항복 · 교전 규칙 · 점수의 숫자만 모음 (움직임은 raidPeople.js)
//   처음 한 번 외쳤을 때 갈림: 따르면 항복, 안 따르면 바로 싸움(불응) → 그때부터 사살해도 정당
//   사기(0~100): 싸우는 동안 섬광 · 문 부수기 · 부상 · 동료 체포로 내려가고, 바닥나면 항복 (한 번이라도 쏜 용의자는 끝까지 항복 안 함)
//   점수: 정당한 사살도 체포와 거의 같음. 부당한 무력 사용이 있으면 S 없음
export const TRAITS = {
  // m: 처음 사기 범위, k: 사기가 깎이는 정도, obey: 처음 외쳤을 때 따를 확률, flee: 안 따를 때 싸우는 대신 달아날 확률, fake: 거짓 항복, hold: 숨긴 무기
  coward: { m: [42, 60], k: 1.3, obey: 0.72, flee: 0.45, fake: 0, hold: 0.1 },
  normal: { m: [58, 78], k: 1, obey: 0.38, flee: 0.2, fake: 0.22, hold: 0.25 },
  fanatic: { m: [82, 100], k: 0.6, obey: 0.08, flee: 0.04, fake: 0.6, hold: 0.6 },
};
export const TRAIT_N = { coward: '겁쟁이', normal: '보통', fanatic: '광신' };
export const M = { yell: 17, yellMore: 10, near: 5, brave: 0.45, flash: 45, breach: 14, wound: 24, disarm: 30, friend: 13, shots: 3, fire: 3, rest: 1,
  give: 20,        // 외쳤을 때 이보다 낮으면 항복
  self: 13 };      // 외치지 않아도 스스로 항복
// 처음 외쳤을 때 따를 확률. q: { trait, stunned, cold(눈치 못 챔), hot(이미 총격전), breach(방금 문이 터짐), morale }
export const obeyP = (q) => q.stunned ? (q.trait === 'fanatic' ? 0.55 : 0.92) : Math.max(0.03, Math.min(0.95, (TRAITS[q.trait].obey + (q.cold ? 0.1 : 0) + (q.breach ? 0.12 : 0) + (q.morale < 40 ? 0.2 : 0)) * (q.hot ? 0.35 : 1)));
export const RAID_HP = 65, RAID_ARMOR = 0.7, RAID_STIMS = 2, RAID_STIMS_MP = 1;   // 급습 대원: 체력 · 방탄 배율 · 주사기 (혼자 2개 · 같이 하면 한 사람에 1개, 주사기를 더 갖고 다니는 대원은 +1)
// 같이 하기: 체력이 다하면 쓰러짐 → 동료가 일으키지 못하면 판 끝까지 관전. 쓰러질 때마다 버티는 시간이 줄어듦
export const DOWN_T = [60, 40, 25], REVIVE_T = 4, REVIVE_HP = 0.4;   // 버티는 시간(초) · 일으키는 시간 · 일어났을 때 체력 비율
export const PISTOL_P = 0.55;    // 권총을 든 용의자 비율 (나머지는 소총)
// 용의자가 대원을 놓쳤을 때: flank 옆문으로 돌아올 확률 · back 다른 방으로 물러날 확률 (나머지는 매복). check: 소리를 확인하러 오는 사람 수
export const PLAN = { coward: { flank: 0.05, back: 0.55 }, normal: { flank: 0.25, back: 0.2 }, fanatic: { flank: 0.5, back: 0.05 }, check: 2 };
export const HIDE_P = 0.65;      // 권총을 든 사복 용의자가 무기를 숨기고 민간인처럼 서 있을 확률
export const ROAM_P = 0.45;      // 방을 옮겨 다니는 용의자 비율
// 방탄 (조끼를 입은 용의자만, 몸통에 맞을 때만): soft 권총탄 절반 / plate 처음 세 발은 모든 탄 30%, 깨진 뒤엔 85%
export const SOAK = { soft: { pistol: 0.5, rifle: 1 }, plate: { hits: 3, k: 0.3, after: 0.85 } }, PLATE_P = { coward: 0.15, normal: 0.3, fanatic: 0.55 };
export const THREAT_T = 2;       // 공격 행동 뒤 이만큼은 무력 사용 정당
export const GRACE_T = 0.4;      // 막 항복 · 쓰러진 순간에 이미 날아간 총알은 봐줌
export const INCAP_P = 0.3;      // 몸에 맞아 죽을 만큼 다쳤을 때 숨이 붙어 쓰러질 확률
export const CLEAR_T = 45;       // 모두 확보한 뒤 보고 · 무기 회수를 마칠 시간 (큰 맵은 cfg.clearT)
// 맵마다 다르게 (level.raid.cfg.foe): mix 성향 비율 [겁쟁이, 보통, 광신] · pistol 권총 비율 · hide 무기를 숨길 확률 · roam 돌아다니는 비율 · hall 복도에서 시작하는 수 · check 소리를 확인하러 오는 수 · plate 방탄판 확률 배율
export const FOE0 = { mix: [0.35, 0.45, 0.2], pistol: PISTOL_P, hide: HIDE_P, roam: ROAM_P, hall: 1, check: PLAN.check, plate: 1 };

// 교전 규칙. q: 맞기 직전 상태 { kind, st, armed, going, hot, warned, open(용의자 누구든 한 번이라도 발포함 — 맞았는지는 상관없음), threat(마지막 공격 행동 뒤 초), calm(항복 · 쓰러진 뒤 초) }
//   정당하면 null, 부당하면 [이름, 다쳤을 때 감점, 죽었을 때 감점]
export function judge(q) {
  if (q.kind !== 'sus') return ['민간인 사격', -20, -40];
  if (q.st === 'cuffed') return ['수갑 찬 용의자 사격', -20, -35];
  if (q.open) return null;   // 교전 허가: 적이 발포한 뒤로는 항복 · 중상 · 비무장이어도 사살 인정 (수갑을 채운 사람만 보호)
  if (q.st === 'reach' || q.st === 'draw' || q.st === 'armed') return null;
  if (q.threat < THREAT_T) return null;
  if (q.st === 'comply' || q.st === 'incap') return q.calm < GRACE_T ? null : q.st === 'incap' ? ['쓰러진 용의자 사격', -12, -25] : ['항복한 용의자 사격', -15, -30];
  if (!q.armed) return q.going ? null : ['비무장 용의자 사격', -12, -25];
  if (!q.hot && !q.warned) return ['경고 없이 사격', -8, -15];
  return null;
}

// 어린이(학교 맵): 쏴도 다치지 않고 감점도 없지만, 연달아 쏘면 작전 실격. gap: 이 안의 총알은 한 번으로 셈(한 번의 연사 · 산탄) · win: 이만큼 안 쏘면 처음부터 · max: 몇 번째에 실격
export const KID = { gap: 0.45, win: 10, max: 3 }, KID_MSG = '어린이를 쏘는 것은 금지됩니다.';
export const PTS = { arrest: 35, down: 30, civ: 35, kid: 35, report: 5, weapon: 5 };
export const gradeOf = (n) => n >= 95 ? 'S' : n >= 85 ? 'A' : n >= 72 ? 'B' : n >= 60 ? 'C' : n >= 45 ? 'D' : 'F';
// c: { sus, arrested, incap, killed, civ, safe, rep, all, wep, wepAll, events: [{pts}] }
export function scoreOf(c) {
  const max = c.sus * PTS.arrest + c.civ * PTS.civ + (c.kid || 0) * PTS.kid + c.all * PTS.report + c.wepAll * PTS.weapon, badK = c.killedBad || 0;
  const lines = [[`용의자 체포 ${c.arrested}/${c.sus}`, c.arrested * PTS.arrest], [`정당한 사살 ${c.killed - badK} · 중상 체포 ${c.incap}`, (c.killed - badK) * PTS.down + c.incap * PTS.arrest], [`민간인 · 인질 확보 ${c.safe}/${c.civ}`, c.safe * PTS.civ],
    ...(c.kid ? [[`어린이 구조 ${c.kidSafe}/${c.kid}`, c.kidSafe * PTS.kid]] : []),
    [`보고 ${c.rep}/${c.all}`, c.rep * PTS.report], [`무기 회수 ${c.wep}/${c.wepAll}`, c.wep * PTS.weapon]];
  const earned = lines.reduce((a, l) => a + l[1], 0), base = max ? Math.round(100 * earned / max) : 0, pen = c.events.reduce((a, e) => a + e.pts, 0);
  const total = Math.max(0, Math.min(100, base + pen)); let grade = gradeOf(total);
  const noS = c.events.length ? '부당한 무력 사용이 있으면 S 없음' : '';
  if (grade === 'S' && noS) grade = 'A';
  return { base, pen, total, grade, lines, earned, max, noS: total >= 95 ? noS : '' };
}
