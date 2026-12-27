// 재화 · 매일 미션 · 패스 · 스트라타젬 상점 · 해금
//   재화 3가지 (계정 진행도 prog.eco 에 저장 → 로그인 계정이면 서버에도 같이)
//     킬 크레딧: 판이 끝날 때 그 판에서 잡은 큰 적(CREDIT 표) + 챙겨 나온 샘플 + 임무 성공 → 패스 구매 (값은 등급마다 같음: 에픽 2000 · 전설 3000)
//     미션 토큰: 매일 미션 · 강습 작전의 임무를 깨면(뒤 임무일수록 · 난이도가 높을수록 많이) → 패스 안의 보상(무기 · 지원 무기 스트라타젬 · 능력치 증강) 구매
//   로비 스토어 → 패스 화면 (매일 미션은 패스 화면 안에서 확인)
//     코인: 판이 끝날 때 성과에 따라 → 스토어의 '스트라타젬 상점'에서 공중 지원·포탑 스트라타젬 구매
//     샘플: 강습 작전에서 줍고 탈출하면 남음 → 격납고에서 수송기 · 공격기 강화 (hangar.js)
//     희귀 샘플: 보스(시타델 워커)만 남김 · 탈출하면 남음 → 격납고 마지막 단계(Ⅳ) 강화
//   처음 가진 것: 주무기 돌격소총 · 보조무기 소음 권총 · 스트라타젬 기관총 · 공중 정밀 타격 (보급 투하는 항상)
//   매일 미션: 5개 무작위 · 5개를 다 깨면 새로 5개 (하루 2번까지) · 이 기기 시각 자정에 새로 뽑음
//   테스트: 설정 '테스트: 전부 해제'를 켜면 잠긴 것도 다 씀 (구매 기록은 그대로)
import { settings } from '../settings.js';
import { DIFF_MUL } from './progress.js';
import { LINE, LINES, TIERS, TIER_COST, RARE_TIER } from './hangar.js';
import { DIFFS } from '../modes/difficulty.js';

export const START = { primary: ['rifle'], secondary: ['pistol'], grenade: ['grenade'], melee: ['knife'], strat: ['mg', 'strike'] };
export const CUR = { credits: '킬 크레딧', tokens: '미션 토큰', coins: '코인' };

// 킬 크레딧: 잡은 적 · 샘플 하나 · 임무 성공(난이도마다) · 급습 성공(등급마다)
export const CREDIT = { bruiser: 3, warrior: 4, charger: 15, giga: 70, citadel: 300, sample: 25, win: 20, winDiff: 10, raid: { S: 60, A: 50, B: 40, C: 30, D: 20 } };
// 패스 등급: 같은 등급은 값이 같음
export const GRADES = { basic: { name: '기본', price: 0 }, epic: { name: '에픽', price: 2000 }, legend: { name: '전설', price: 3000 } };

// ───── 패스 ─────
//   단계마다 보상 4개 · 한 단계에서 2개를 사면 다음 단계가 열림
const W = (key, name, cost, type, desc) => ({ id: type[0] + ':' + key, type, key, name, cost, desc });
// 킬 크레딧 묶음 (기본 패스): 사는 즉시 들어옴 → 첫 유료 패스 값을 모으기 쉽게
const CRED = (n, cost, v) => ({ id: 'c:base' + n, type: 'credit', key: 'credit', name: `킬 크레딧 ${v}`, cost, v, desc: '패스를 여는 데 쓰는 킬 크레딧입니다. 받는 즉시 지갑에 들어갑니다.' });
const BOOST = (key, lv, name, cost, v, desc, was = key) => ({ id: 'b:' + was + lv, type: 'boost', key, lv, name, cost, v, desc });
export const PASSES = [
  { id: 'base', name: 'Volume 0: 사관학교', en: 'VOLUME 0 · ACADEMY', grade: 'basic', desc: '모든 대원에게 기본으로 지급되는 패스. 단계와 보상이 가장 많음',
    tiers: [
      [W('dmr', '지정사수소총', 4, 'primary', '주무기 · 7.62mm 반자동 · 4배율'), W('launcher', '유탄발사기', 5, 'strat', '지원 무기 스트라타젬'), CRED(1, 2, 400), BOOST('hp', 1, '체력 증강 Ⅰ', 3, 0.04, '체력 +4%'), BOOST('reload', 1, '재장전 숙련 Ⅰ', 4, 0.03, '탄창 재장전 3% 빠르게')],
      [W('shotgun', '펌프 산탄총', 5, 'primary', '주무기 · 12게이지 · 근거리 일격'), W('sniper', '저격소총', 5, 'strat', '지원 무기 스트라타젬'), CRED(2, 2, 400), BOOST('move', 1, '기동 증강 Ⅰ', 4, 0.02, '이동 속도 +2%'), BOOST('reload', 3, '재장전 숙련 Ⅲ', 5, 0.02, '탄창 재장전 2% 더 빠르게')],
      [W('flamer', '화염방사기', 6, 'strat', '지원 무기 스트라타젬'), CRED(3, 3, 500), BOOST('armor', 1, '방탄 증강 Ⅰ', 6, 0.03, '받는 피해 3% 감소'), BOOST('cd', 1, '지원 요청 숙련 Ⅰ', 7, 0.03, '스트라타젬 대기 시간 3% 짧게'), BOOST('hp', 2, '체력 증강 Ⅱ', 7, 0.03, '체력 +3% 더')],
      [W('minigun', '미니건', 8, 'strat', '지원 무기 스트라타젬'), CRED(4, 3, 500), BOOST('reload', 2, '재장전 숙련 Ⅱ', 7, 0.03, '탄창 재장전 3% 더 빠르게'), BOOST('move', 2, '기동 증강 Ⅱ', 9, 0.01, '이동 속도 +1% 더'), BOOST('armor', 2, '방탄 증강 Ⅱ', 9, 0.02, '받는 피해 2% 더 감소')],
      [W('rocket', '로켓발사기', 10, 'strat', '지원 무기 스트라타젬'), CRED(5, 4, 600), BOOST('cd', 2, '지원 요청 숙련 Ⅱ', 10, 0.03, '스트라타젬 대기 시간 3% 더 짧게'), BOOST('armor', 3, '방탄 증강 Ⅲ', 8, 0.02, '받는 피해 2% 더 감소'), BOOST('hp', 3, '체력 증강 Ⅲ', 10, 0.03, '체력 +3% 더')],
      [W('suppack', '보급 배낭', 11, 'strat', '지원 장비 · 등에 메고 다니며 아무 때나 쓰는 보급 2개 · 보급 상자를 집으면 1개씩 다시 참'), W('mgpost', '중기관총 거치포', 12, 'strat', '방어 · 방탄판 뒤에서 직접 쏘는 쌍열 중기관총 · 중장갑 관통 · 600발'), CRED(6, 4, 600), BOOST('cd', 3, '지원 요청 숙련 Ⅲ', 12, 0.02, '스트라타젬 대기 시간 2% 더 짧게'), BOOST('move', 3, '기동 증강 Ⅲ', 11, 0.01, '이동 속도 +1% 더')],
    ] },
  // Volume 1: 전장의 화신 — 폭파 (킬 크레딧으로 패스를 사고, 안의 보상은 미션 토큰)
  { id: 'v1', name: 'Volume 1: 전장의 화신', en: 'VOLUME 1 · AVATAR OF WAR', grade: 'epic', desc: '폭파 패스: 폭발 무기 · 집속탄 · 대전차 고폭탄 · 공중 전술핵 · 대인 지뢰 · 폭파 말뚝',
    tiers: [
      [W('xdmr', '폭발 지정사수소총', 4, 'primary', '주무기 · 맞은 곳이 곧 좁게 터짐 · 탄 적음 · 재장전 느림'), W('frag', '세열 수류탄', 3, 'grenade', '수류탄 · 넓게 터지지만 피해는 조금 아쉬움'), BOOST('grenade', 1, '수류탄 주머니 Ⅰ', 4, 1, '수류탄 +1개'), BOOST('blast', 1, '폭발 방호 Ⅰ', 4, 0.05, '받는 폭발 피해 5% 감소')],
      [W('stickygl', '점착 유탄 발사기', 6, 'strat', '지원 무기 · 맞은 자리에 붙어 잠깐 뒤 폭발'), W('dualinc', '쌍발 소이 권총', 5, 'secondary', '보조무기 · 양손 번갈아 2발 · 작은 폭발 + 불붙임'), W('apmines', '공중 대인 지뢰 투하', 7, 'strat', '공중 지원 · 지뢰를 넓게 뿌림 · 중장갑엔 약함 · 나도 밟으면 터짐'), BOOST('boom', 1, '폭파 숙련 Ⅰ', 6, 0.03, '내 폭발 피해 +3%')],
      [W('crocket', '집속탄 로켓 발사기', 8, 'strat', '지원 무기 · 직격 큰 피해 + 옆으로 집속탄 · 근접 신관 · 정지 재장전 · 8발'), W('bpistol', '전술 폭파 권총', 7, 'secondary', '보조무기 · 중장갑 관통 · 맞은 곳에 좁고 강한 폭발 · 3발'), W('sticky', '점착 수류탄', 7, 'grenade', '수류탄 · 붙은 대상 하나에 괴멸적 피해 · 중장갑 관통 · 늦게 터짐'), BOOST('blast', 2, '폭발 방호 Ⅱ', 8, 0.05, '받는 폭발 피해 5% 더 감소')],
      [W('athe', '대전차 고폭탄 발사기', 10, 'strat', '지원 무기 · 직격 엄청난 피해 + 뒤로 산탄 폭발 · 2발 · 쿨타임 짧음'), W('nuke', '공중 전술핵', 14, 'strat', '공중 지원 · 아주 넓은 범위 · 가운데는 기가 워커도 한 방 · 쿨타임 15분'), W('bstake', '전술 폭파 말뚝', 10, 'melee', '근접 무기 · 적에게 꽂고 기폭 → 뒤로 큰 폭발 · 중장갑 관통 · 쿨타임이 아주 김'), BOOST('gmax', 2, '수류탄 주머니 Ⅱ', 9, 1, '수류탄 보유 한도 +1개 (보급으로 채움)', 'grenade'), BOOST('boom', 2, '폭파 숙련 Ⅱ', 10, 0.03, '내 폭발 피해 +3% 더')],
    ] },
  // Volume 2: 산업혁명 — 탈것 (공수 차량 3종 + 차량에서 쏘기 좋은 무기)
  { id: 'v2', name: 'Volume 2: 산업혁명', en: 'VOLUME 2 · INDUSTRIAL REVOLUTION', grade: 'epic', desc: '탈것 패스: 하늘에서 떨어뜨리는 공수 차량 · 경량 전차 · 개선형 소총 · 기관권총 · 충격 수류탄',
    tiers: [
      [W('lav', '경량 공수 차량', 6, 'strat', '4인승 · 빠름 · 속도가 빠를수록 세게 들이받음 · 하이 워커까지는 치어 잡음'), W('mpistol', '기관권총', 4, 'secondary', '보조무기 · 연사 · 탄은 적지만 짧게 퍼붓는 화력 · 반동 아주 적음'), W('impact', '충격 수류탄', 3, 'grenade', '수류탄 · 처음 닿는 곳에서 바로 터짐'), BOOST('veh', 1, '차체 보강 Ⅰ', 3, 0.06, '차량 체력 +6%')],
      [W('tav', '전술 공수 차량', 8, 'strat', '3인승 + 뒤 중기관총(일반 장갑 관통 · 재장전 3번) · 나머지는 경량 차량과 같음'), W('irifle', '개선형 소총', 6, 'primary', '주무기 · 옛 군용 소총을 개량 · 한 발 쏘고 빠른 재장전 · 한 발이 아주 셈 · 반동·퍼짐 거의 없음'), BOOST('crash', 1, '충돌 완충 Ⅰ', 4, 0.12, '충돌로 탑승자가 받는 피해 12% 감소'), BOOST('veh', 2, '차체 보강 Ⅱ', 5, 0.06, '차량 체력 +6% 더')],
      [W('ltank', '경량 공수 전차', 12, 'strat', '2인(운전수 · 포수) · 일반 장갑 · 주포 + 동축 기관총 · 박아도 탑승자는 안 다침'), BOOST('vcd', 1, '차량 정비 숙련', 6, 0.05, '차량 스트라타젬 대기 시간 5% 짧게'), BOOST('crash', 2, '충돌 완충 Ⅱ', 6, 0.1, '충돌 피해 10% 더 감소'), BOOST('veh', 3, '차체 보강 Ⅲ', 7, 0.05, '차량 체력 +5% 더')],
    ] },
  // Volume 3: 자유의 횃불 — 화염 (배낭 칸이 처음 생긴 패스)
  { id: 'v3', name: 'Volume 3: 자유의 횃불', en: 'VOLUME 3 · TORCH OF LIBERTY', grade: 'legend', desc: '화염 패스: 크리메이터와 연료통 배낭 · 소이탄 · 네이팜 · 오래 타는 백린탄',
    tiers: [
      [W('brifle', '소이 돌격소총', 6, 'primary', '주무기 · 소이탄 · 맞힐수록 오래 탐 · 한 발은 약하고 탄창이 작음'), W('napgren', '소형 네이팜', 5, 'grenade', '수류탄 · 좁게 터지고 넓은 불바다를 깖'), BOOST('burn', 1, '화염 숙련 Ⅰ', 4, 0.05, '내가 붙인 불과 백린의 피해 +5%'), BOOST('burnt', 1, '잔불 Ⅰ', 4, 0.06, '불과 백린이 6% 더 오래 탐')],
      [W('incbomb', '공중 소이탄 폭격', 10, 'strat', '공중 지원 · 아주 넓은 폭발 + 불붙임 · 불은 터진 직후 잠깐만'), W('wppistol', '백린탄 권총', 8, 'secondary', '보조무기 · 일반 장갑 관통 · 아주 오래 타는 백린'), W('wpgren', '백린 수류탄', 7, 'grenade', '수류탄 · 넓은 범위의 적 모두에게 백린을 묻힘'), BOOST('burnt', 2, '잔불 Ⅱ', 8, 0.06, '불과 백린이 6% 더 오래 탐')],
      [W('cremator', '크리메이터', 14, 'strat', '지원 무기 + 연료통 배낭 · 중장갑 관통 · 재장전 없이 뿜는 굵은 불기둥 · 덩치 큰 적에게 2배'), W('wpdrop', '공중 백린탄 투하', 11, 'strat', '공중 지원 · 넓은 범위에 아주 오래 타는 백린'), BOOST('burn', 2, '화염 숙련 Ⅱ', 10, 0.05, '내가 붙인 불과 백린의 피해 +5% 더'), BOOST('fuel', 1, '연료 압축', 9, 0.08, '연료통 배낭 용량 +8%')],
    ] },
  // Volume 4: 화력 지원 — 총열이 도는 중화기와 근접 무기 (근접 무기 칸을 바꿀 수 있게 된 패스)
  { id: 'v4', name: 'Volume 4: 화력 지원', en: 'VOLUME 4 · FIRE SUPPORT', grade: 'legend', desc: '화력 패스: 맥시건과 탄약 배낭 · 중기관총 · 공중 개틀링 · 기관단총 · 마체테와 메이스',
    tiers: [
      [W('smg', '기관단총', 6, 'primary', '주무기 · 아주 빠른 연사 · 50발 탄창 7개 · 반동이 거셈'), W('machete', '마체테', 5, 'melee', '근접 무기 · 대거보다 길고 셈 · 앞의 적 둘을 함께 벰'), BOOST('recoil', 1, '반동 제어 Ⅰ', 4, 0.03, '모든 총의 반동 3% 감소'), BOOST('swap', 1, '빠른 손놀림', 4, 0.08, '무기를 바꿔 드는 시간 8% 짧게')],
      [W('hmg', '중기관총', 10, 'strat', '지원 무기 · 전술 차량에 달린 것과 같은 총 · 중장갑 관통 · 한 발이 아주 셈'), W('ashot', '경량 자동 산탄총', 8, 'secondary', '보조무기 · 방아쇠를 당기고 있으면 연사 · 6발 탄창 10개 · 재장전 빠름'), BOOST('mags', 1, '탄약 조끼 Ⅰ', 6, 1, '주무기 예비 탄창 +1개'), BOOST('melee', 1, '근접 숙련 Ⅰ', 5, 0.06, '근접 무기 피해 +6%')],
      [W('gatling', '공중 개틀링 집중 타격', 13, 'strat', '공중 지원 · 천천히 날며 좁은 줄을 오래 두들김 · 중장갑 관통'), W('mace', '메이스', 9, 'melee', '근접 무기 · 일반 장갑 관통 · 가장 세고 가장 느림'), BOOST('grip', 1, '중화기 단련', 8, 0.12, '무거운 지원 무기를 들었을 때 느려지는 정도 12% 감소'), BOOST('recoil', 2, '반동 제어 Ⅱ', 8, 0.03, '모든 총의 반동 3% 더 감소')],
      [W('maxigun', '맥시건', 18, 'strat', '지원 무기 + 탄약 배낭 · 재장전 없이 쏟아붓는 화력 · 일반 장갑 관통 · 배낭이 없으면 못 쏨'), BOOST('ammo', 1, '급탄 배낭 확장', 11, 0.08, '탄약 배낭에 담기는 탄 +8%'), BOOST('aircd', 1, '공중 지원 연계', 10, 0.04, '공중 지원 스트라타젬 대기 시간 4% 짧게'), BOOST('smags', 2, '탄약 조끼 Ⅱ', 9, 1, '보조무기 예비 탄창 +1개', 'mags')],
    ] },
];
for (const P of PASSES) P.price = GRADES[P.grade].price;
export const NEED_PER_TIER = 2;
// ───── 스트라타젬 상점 (코인 · 스토어 안) ─────
export const SHOP = [
  { key: 'lmg', cost: 450 }, { key: 'dhe', cost: 550 }, { key: 'qmsl', cost: 800 },
  { key: 'napalm', cost: 350 }, { key: 'gunrun', cost: 400 }, { key: 'cluster', cost: 600 }, { key: 'barrage', cost: 700 },
  { key: 'sentry', cost: 400 }, { key: 'gsentry', cost: 650 }, { key: 'rsentry', cost: 800 },
  { key: 'bike', cost: 400 },
];
export const SHOP_CATS = ['weapon', 'air', 'sentry', 'vehicle'];

// ───── 매일 미션 ─────
//   k: 판 기록의 어느 값을 세는지 · g: [목표, 토큰] 중 하나를 뽑음 · w: 뽑힐 비중
export const MISSION_POOL = [
  { k: 'walker', t: n => `워커 ${n}마리 처치`, g: [[60, 1], [120, 2], [200, 3]], w: 3 },
  { k: 'hunter', t: n => `헌터 워커 ${n}마리 처치`, g: [[10, 1], [25, 2]], w: 2 },
  { k: 'high', t: n => `하이 워커 ${n}마리 처치`, g: [[6, 1], [15, 2]], w: 2 },
  { k: 'bruiser', t: n => `브루저 워커 ${n}마리 처치`, g: [[2, 1], [5, 2]], w: 2 },
  { k: 'armor', t: n => `아머 워커 ${n}마리 처치`, g: [[10, 1], [25, 2]], w: 1.2 },
  { k: 'warrior', t: n => `워리어 워커 ${n}마리 처치`, g: [[4, 1], [10, 2]], w: 1.2 },
  { k: 'dash', t: n => `대시 워커 ${n}마리 처치`, g: [[5, 1], [12, 2]], w: 1.2 },
  { k: 'charger', t: n => `차저 워커 ${n}마리 처치`, g: [[1, 2], [3, 3]], w: 1 },
  { k: 'giga', t: n => `기가 워커 ${n}마리 처치`, g: [[1, 3]], w: 0.6 },
  { k: 'raid', t: n => `현장 진압 ${n}회 성공`, g: [[1, 1], [3, 2]], w: 1.5 },
  { k: 'kills', t: n => `아무 적 ${n}명 처치`, g: [[150, 1], [300, 2]], w: 1.5 },
  { k: 'heads', t: n => `헤드샷 ${n}회`, g: [[25, 1], [60, 2]], w: 2 },
  { k: 'obj', t: n => `작전 목표 ${n}개 완료`, g: [[3, 1], [6, 2]], w: 2 },
  { k: 'extract', t: n => `헬기 탈출 ${n}회 성공`, g: [[1, 1], [3, 2]], w: 2 },
  { k: 'ops', t: n => `세계 수호 ${n}판 출격`, g: [[2, 1], [4, 2]], w: 1.5 },
  { k: 'strat', t: n => `스트라타젬 ${n}번 호출`, g: [[6, 1], [15, 2]], w: 1.5 },
  { k: 'hard', t: n => `난이도 4 이상에서 탈출 ${n}회`, g: [[1, 2]], w: 1 },
];
export const DAILY_N = 5, DAILY_REFILLS = 2;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function msToMidnight() { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return m - d; }
function rollMissions(n = DAILY_N, skip = []) {
  const pool = MISSION_POOL.filter(m => !skip.includes(m.k)), out = [];
  while (out.length < n && pool.length) {
    let r = Math.random() * pool.reduce((s, m) => s + m.w, 0), i = 0;
    while ((r -= pool[i].w) > 0 && i < pool.length - 1) i++;
    const M = pool.splice(i, 1)[0], [goal, tok] = M.g[(Math.random() * M.g.length) | 0];
    out.push({ k: M.k, goal, tok, n: 0, done: false });
  }
  return out;
}
export const missionText = (m) => (MISSION_POOL.find(x => x.k === m.k)?.t || (n => `${m.k} ${n}`))(m.goal);

// 판이 끝날 때 주는 코인
export function coinsFor(kind, r) {
  const mul = DIFF_MUL[r.diff | 0] || 1;
  if (kind === 'pve') return Math.round(30 + ((r.kills | 0) * 0.6 + (r.done | 0) * 20 + (r.ok ? 60 : 0)) * mul);   // 참가 30은 배율 없음
  if (kind === 'raid') return r.ok ? Math.round(40 + (r.total | 0) * 0.6 + ({ S: 40, A: 25, B: 15, C: 8 }[r.grade] || 0)) : 10;
  if (kind === 'mission') return 120;
  return 0;
}

// 작전 완료 보너스 코인 (작전 안의 임무를 모두 깼을 때)
export const opBonus = (diff) => Math.round(30 * DIFFS[diff].mis * DIFF_MUL[diff] / 5) * 5;

const blank = () => ({ credits: 0, tokens: 0, coins: 0, samples: 0, rare: 0, items: {}, passes: { base: 1 }, strat: {}, up: {}, ops: {}, mo: {}, moN: {}, daily: null });

export class Economy {
  constructor(account) { this.acc = account; this.onChange = null; }
  get e() { const p = this.acc.prog; if (!p.eco) p.eco = blank(); const e = p.eco; for (const k in blank()) if (e[k] == null) e[k] = blank()[k]; return e; }
  save() { this.acc._save(); this.onChange?.(); }
  get all() { return !!settings.unlockAll; }
  // ── 가진 것 ──
  ownsPrimary(k) { return this.all || START.primary.includes(k) || !!this.e.items['p:' + k]; }
  ownsSecondary(k) { return this.all || START.secondary.includes(k) || !!this.e.items['s:' + k]; }
  ownsGrenade(k) { return this.all || START.grenade.includes(k) || !!this.e.items['g:' + k]; }
  ownsMelee(k) { return this.all || START.melee.includes(k) || !!this.e.items['m:' + k]; }
  ownsStrat(k) { return k === 'supply' || this.all || START.strat.includes(k) || !!this.e.items['s:' + k] || !!this.e.strat[k]; }
  ownsItem(it) { return !!this.e.items[it.id] || (START[it.type] || []).includes(it.key) && it.type !== 'strat'; }
  ownsPass(id) { return id === 'base' || !!this.e.passes[id]; }
  // 어디서 얻는지 (잠긴 카드에 표시)
  where(type, key) {
    if (type === 'strat') { const s = SHOP.find(x => x.key === key); if (s) return `스토어 › 스트라타젬 상점 · 코인 ${s.cost}`; }
    for (const P of PASSES) for (let t = 0; t < (P.tiers || []).length; t++) { const it = P.tiers[t].find(x => x.key === key && (x.type === type || (type === 'strat' && x.type === 'strat'))); if (it) return `${P.name} ${t + 1}단계 · 토큰 ${it.cost}`; }
    return '';
  }
  // ── 능력치 증강 합계 ──
  boosts() {
    const b = { hp: 0, armor: 0, reload: 0, move: 0, grenade: 0, gmax: 0, smags: 0, cd: 0, blast: 0, boom: 0, veh: 0, crash: 0, vcd: 0, burn: 0, burnt: 0, fuel: 0, recoil: 0, melee: 0, mags: 0, swap: 0, grip: 0, ammo: 0, aircd: 0 };
    for (const P of PASSES) if (this.ownsPass(P.id)) for (const T of P.tiers || []) for (const it of T) if (it.type === 'boost' && this.e.items[it.id]) b[it.key] += it.v;
    return b;
  }
  // ── 격납고 강화 (샘플) ──
  upLevel(k) { return Math.min(TIERS, this.e.up[k] | 0); }
  upLevels() { return Object.fromEntries(LINES.map(L => [L.k, this.upLevel(L.k)])); }
  upNext(k) { const n = this.upLevel(k); return n >= TIERS ? 0 : TIER_COST[n]; }   // 다음 단계 값 (다 올렸으면 0)
  upCur(k) { return this.upLevel(k) >= RARE_TIER ? 'rare' : 'samples'; }   // 다음 단계를 무엇으로 사는지
  buyUp(k) {
    if (!LINE[k]) return '없는 강화';
    const cost = this.upNext(k); if (!cost) return '이미 끝까지 강화함';
    const c = this.upCur(k), miss = cost - this.e[c];
    if (miss > 0) return c === 'rare' ? `희귀 샘플이 ${miss}개 모자랍니다 · 난이도 8 이상 보스가 남김` : `샘플이 ${miss}개 모자랍니다 · 세계 수호에서 모아 탈출하면 남음`;
    this.e[c] -= cost; this.e.up[k] = this.upLevel(k) + 1; this.save(); return null;
  }
  // ── 작전 진행도 (operations.js): 'TX.5.1' → 작전 번호 × 8 + 깬 임무 비트 ──
  opState(st, diff, ar) {
    const v = this.e.ops[`${st}.${diff}.${ar}`] | 0, n = DIFFS[diff].mis, all = (1 << n) - 1;
    return (v & 7 & all) === all ? { gen: (v >> 3) + 1, mask: 0, n } : { gen: v >> 3, mask: v & 7, n };
  }
  // 주마다 끝까지 마친 작전 수
  opsDone(st) { let n = 0; for (const k in this.e.ops) if (k.startsWith(st + '.')) n += this.opState(...((a) => [a[0], +a[1], +a[2]])(k.split('.'))).gen; return n; }
  // 임무 성공: 몇 번째로 깬 임무인지에 따라 토큰 · 작전의 임무를 모두 깨면 보너스 코인 + 새 작전
  //   kth: 멀티 참가자는 방장의 작전 기준 순서를 받음 (내 진행도와 달라도 토큰은 받고, 같은 작전이면 내 진행도에도 남음)
  missionDone(m, kth = 0) {
    const S = this.opState(m.st, m.diff, m.ar), D = DIFFS[m.diff], cnt = (x) => (x & 1) + (x >> 1 & 1) + (x >> 2 & 1);
    const mine = S.gen === m.gen && !(S.mask >> m.i & 1);
    if (!mine && !kth) return null;   // 이미 깬 임무
    const k = kth || cnt(S.mask) + 1, tok = D.tok[Math.min(k, D.tok.length) - 1];
    let full = false;
    if (mine) { const mask = S.mask | 1 << m.i; full = cnt(mask) >= S.n; this.e.ops[`${m.st}.${m.diff}.${m.ar}`] = full ? (m.gen + 1) * 8 : m.gen * 8 + mask; }
    const coins = full ? opBonus(m.diff) : 0;
    this.e.tokens += tok; this.e.coins += coins; this.save();
    return { k, n: S.n, tok, full, coins };
  }
  // ── 해방 전쟁 주요 명령 (war.js) ── moN: 그 명령 동안 반영된 내 임무 수 · mo: 보상을 받은 명령
  joinOrder(id) { this.e.moN[id] = (this.e.moN[id] | 0) + 1; this.save(); }
  claimOrders(hist) {
    const got = hist.filter(h => h.ok && this.e.moN[h.id] && !this.e.mo[h.id]);
    for (const h of got) { this.e.mo[h.id] = 1; this.e.tokens += h.r; }
    if (got.length) this.save(); return got;
  }
  // ── 패스 ──
  tierOpen(P, t) { if (t === 0) return true; const T = P.tiers[t - 1]; return T.filter(it => this.ownsItem(it)).length >= Math.min(NEED_PER_TIER, T.length); }
  buyItem(passId, id) {
    const P = PASSES.find(p => p.id === passId); if (!P || !this.ownsPass(passId)) return '패스가 없습니다';
    const t = P.tiers.findIndex(T => T.some(it => it.id === id)); if (t < 0) return '없는 보상';
    const it = P.tiers[t].find(x => x.id === id);
    if (this.ownsItem(it)) return '이미 가진 보상';
    if (!this.tierOpen(P, t)) return `${t}단계 보상을 ${NEED_PER_TIER}개 먼저 사야 열립니다`;
    if (this.e.tokens < it.cost) return `미션 토큰이 ${it.cost - this.e.tokens}개 모자랍니다`;
    this.e.tokens -= it.cost; this.e.items[it.id] = Date.now(); if (it.type === 'credit') this.e.credits += it.v; this.save(); return null;
  }
  buyPass(id) {
    const P = PASSES.find(p => p.id === id); if (!P) return '없는 패스';
    if (P.soon) return '아직 준비 중인 패스입니다';
    if (this.ownsPass(id)) return '이미 가진 패스';
    if (this.e.credits < P.price) return `킬 크레딧이 ${P.price - this.e.credits}개 모자랍니다`;
    this.e.credits -= P.price; this.e.passes[id] = Date.now(); this.save(); return null;
  }
  buyStrat(key) {
    const S = SHOP.find(x => x.key === key); if (!S) return '상점에 없는 스트라타젬';
    if (this.e.strat[key]) return '이미 가진 스트라타젬';
    if (this.e.coins < S.cost) return `코인이 ${S.cost - this.e.coins}개 모자랍니다`;
    this.e.coins -= S.cost; this.e.strat[key] = Date.now(); this.save(); return null;
  }
  // ── 매일 미션 ──
  daily() {
    const e = this.e, d = today();
    if (!e.daily || e.daily.day !== d) { e.daily = { day: d, refills: 0, list: rollMissions() }; this.save(); }
    // 없어진 종류의 미션(깰 수 없음)은 새 것으로 바꿈
    const L = e.daily.list, dead = L.filter(m => !m.done && !MISSION_POOL.some(x => x.k === m.k));
    if (dead.length) { const fresh = rollMissions(dead.length, L.map(m => m.k)); for (const m of dead) L[L.indexOf(m)] = fresh.shift(); this.save(); }
    return e.daily;
  }
  // 판 기록 → 미션 진행 · 다 깼으면 새로 뽑기 (하루 2번) · 토큰 지급. 반환: 이번에 깬 미션들
  progress(rec) {
    const D = this.daily(), done = [];
    for (const m of D.list) {
      if (m.done) continue;
      m.n = Math.min(m.goal, m.n + (rec[m.k] | 0));
      if (m.n >= m.goal) { m.done = true; this.e.tokens += m.tok; done.push(m); }
    }
    if (D.list.every(m => m.done) && D.refills < DAILY_REFILLS) { D.refills++; D.list = rollMissions(); }
    return done;
  }
  // 판이 끝날 때 한 번: 크레딧 · 코인 · 미션
  finish(kind, r, rec) {
    // 샘플: 탈출에 성공해야 남음 (r.samples) · 크레딧도 주고 격납고 강화에도 씀
    const smp = r.samples | 0, C = CREDIT;
    let credits = smp * C.sample; for (const k of ['bruiser', 'warrior', 'charger', 'giga', 'citadel']) credits += (rec[k] | 0) * C[k];
    if (r.ok) credits += kind === 'pve' ? C.win + (r.diff | 0) * C.winDiff : kind === 'raid' ? C.raid[r.grade] || 0 : 0;
    const coins = coinsFor(kind, r);
    this.e.credits += credits; this.e.coins += coins; this.e.samples += smp; this.e.rare += r.rare | 0;
    const done = this.progress(rec);
    this.save();
    return { credits, coins, tokens: done.reduce((s, m) => s + m.tok, 0), done };
  }
}
