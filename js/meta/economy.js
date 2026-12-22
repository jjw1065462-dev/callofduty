// 재화 · 매일 미션 · 패스 · 스트라타젬 상점 · 해금
//   재화 3가지 (계정 진행도 prog.eco 에 저장 → 로그인 계정이면 서버에도 같이)
//     킬 크레딧: 판이 끝날 때 그 판에서 잡은 차저 10 · 기가 워커 50 → 패스 구매
//     미션 토큰: 매일 미션을 깨면 → 패스 안의 보상(무기 · 지원 무기 스트라타젬 · 능력치 증강) 구매
//   로비 스토어 → 패스 화면 (매일 미션은 패스 화면 안에서 확인)
//     코인: 판이 끝날 때 성과에 따라 → 스토어의 '스트라타젬 상점'에서 공중 지원·포탑 스트라타젬 구매
//   처음 가진 것: 주무기 돌격소총 · 보조무기 소음 권총 · 스트라타젬 기관총 · 공중 정밀 타격 (보급 투하는 항상)
//   매일 미션: 5개 무작위 · 5개를 다 깨면 새로 5개 (하루 2번까지) · 이 기기 시각 자정에 새로 뽑음
//   테스트: 설정 '테스트: 전부 해제'를 켜면 잠긴 것도 다 씀 (구매 기록은 그대로)
import { settings } from '../settings.js';
import { DIFF_MUL } from './progress.js';

export const START = { primary: ['rifle'], secondary: ['pistol'], strat: ['mg', 'strike'] };   // 보조무기(기관권총 · 리볼버 등)는 나중에 패스에 추가
export const CUR = { credits: '킬 크레딧', tokens: '미션 토큰', coins: '코인' };

// ───── 패스 ─────
//   단계마다 보상 4개 · 한 단계에서 2개를 사면 다음 단계가 열림
const W = (key, name, cost, type, desc) => ({ id: type[0] + ':' + key, type, key, name, cost, desc });
const BOOST = (key, lv, name, cost, v, desc) => ({ id: 'b:' + key + lv, type: 'boost', key, lv, name, cost, v, desc });
export const PASSES = [
  { id: 'base', name: '기본 지급 패스', en: 'TF-09 FIELD ISSUE', price: 0, desc: '모든 대원에게 기본으로 지급되는 패스. 단계와 보상이 가장 많음',
    tiers: [
      [W('dmr', '지정사수소총', 4, 'primary', '주무기 · 7.62mm 반자동 · 4배율'), W('launcher', '유탄발사기', 5, 'strat', '지원 무기 스트라타젬'), BOOST('hp', 1, '체력 증강 Ⅰ', 3, 0.1, '체력 +10% (받는 피해가 그만큼 덜 들어옴)'), BOOST('reload', 1, '재장전 숙련 Ⅰ', 4, 0.1, '탄창 재장전 10% 빠르게')],
      [W('shotgun', '펌프 산탄총', 5, 'primary', '주무기 · 12게이지 · 근거리 일격'), W('sniper', '저격소총', 5, 'strat', '지원 무기 스트라타젬'), BOOST('move', 1, '기동 증강 Ⅰ', 4, 0.05, '이동 속도 +5%'), BOOST('reload', 3, '재장전 숙련 Ⅲ', 5, 0.05, '탄창 재장전 5% 더 빠르게')],
      [W('flamer', '화염방사기', 6, 'strat', '지원 무기 스트라타젬'), BOOST('armor', 1, '방탄 증강 Ⅰ', 6, 0.08, '받는 피해 8% 감소'), BOOST('cd', 1, '지원 요청 숙련 Ⅰ', 7, 0.1, '스트라타젬 대기 시간 10% 짧게'), BOOST('hp', 2, '체력 증강 Ⅱ', 7, 0.1, '체력 +10% 더')],
      [W('minigun', '미니건', 8, 'strat', '지원 무기 스트라타젬'), BOOST('reload', 2, '재장전 숙련 Ⅱ', 7, 0.1, '탄창 재장전 10% 더 빠르게'), BOOST('move', 2, '기동 증강 Ⅱ', 9, 0.05, '이동 속도 +5% 더'), BOOST('armor', 2, '방탄 증강 Ⅱ', 9, 0.08, '받는 피해 8% 더 감소')],
      [W('rocket', '로켓발사기', 10, 'strat', '지원 무기 스트라타젬'), BOOST('cd', 2, '지원 요청 숙련 Ⅱ', 10, 0.1, '스트라타젬 대기 시간 10% 더 짧게'), BOOST('armor', 3, '방탄 증강 Ⅲ', 8, 0.05, '받는 피해 5% 더 감소'), BOOST('hp', 3, '체력 증강 Ⅲ', 10, 0.1, '체력 +10% 더')],
    ] },
  { id: 'op1', name: '작전 패스 Ⅰ', en: 'OPERATION PASS I', price: 300, soon: true, desc: '전용 보상 준비 중' },
  { id: 'op2', name: '작전 패스 Ⅱ', en: 'OPERATION PASS II', price: 600, soon: true, desc: '전용 보상 준비 중' },
];
export const NEED_PER_TIER = 2;
// ───── 스트라타젬 상점 (코인 · 스토어 안) ─────
export const SHOP = [{ key: 'napalm', cost: 350 }, { key: 'sentry', cost: 400 }, { key: 'barrage', cost: 700 }, { key: 'rsentry', cost: 800 }];

// ───── 매일 미션 ─────
//   k: 판 기록의 어느 값을 세는지 · g: [목표, 토큰] 중 하나를 뽑음 · w: 뽑힐 비중
export const MISSION_POOL = [
  { k: 'walker', t: n => `워커 ${n}마리 처치`, g: [[60, 1], [120, 2], [200, 3]], w: 3 },
  { k: 'hunter', t: n => `헌터 워커 ${n}마리 처치`, g: [[10, 1], [25, 2]], w: 2 },
  { k: 'high', t: n => `하이 워커 ${n}마리 처치`, g: [[6, 1], [15, 2]], w: 2 },
  { k: 'bruiser', t: n => `브루저 워커 ${n}마리 처치`, g: [[2, 1], [5, 2]], w: 2 },
  { k: 'charger', t: n => `차저 워커 ${n}마리 처치`, g: [[1, 2], [3, 3]], w: 1 },
  { k: 'giga', t: n => `기가 워커 ${n}마리 처치`, g: [[1, 3]], w: 0.6 },
  { k: 'soldier', t: n => `강습 작전 ①에서 병사 ${n}명 처치`, g: [[25, 1], [60, 2]], w: 1.2 },
  { k: 'kills', t: n => `아무 적 ${n}명 처치`, g: [[150, 1], [300, 2]], w: 1.5 },
  { k: 'heads', t: n => `헤드샷 ${n}회`, g: [[25, 1], [60, 2]], w: 2 },
  { k: 'obj', t: n => `작전 목표 ${n}개 완료`, g: [[3, 1], [6, 2]], w: 2 },
  { k: 'extract', t: n => `헬기 탈출 ${n}회 성공`, g: [[1, 1], [3, 2]], w: 2 },
  { k: 'ops', t: n => `강습 작전 ${n}판 출격`, g: [[2, 1], [4, 2]], w: 1.5 },
  { k: 'strat', t: n => `스트라타젬 ${n}번 호출`, g: [[6, 1], [15, 2]], w: 1.5 },
  { k: 'hard', t: n => `난이도 3 이상에서 탈출 ${n}회`, g: [[1, 2]], w: 1 },
];
export const DAILY_N = 5, DAILY_REFILLS = 2;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function msToMidnight() { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return m - d; }
function rollMissions(n = DAILY_N) {
  const pool = MISSION_POOL.slice(), out = [];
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
  if (kind === 'pve') return Math.round((30 + (r.kills | 0) * 0.6 + (r.done | 0) * 20 + (r.ok ? 60 : 0)) * mul);
  if (kind === 'wave') return Math.round(15 + (r.wave | 0) * 8 + (r.kills | 0) * 0.3);
  if (kind === 'mission') return 120;
  if (kind === 'combat') return Math.round((r.kills | 0) * 0.5);
  return 0;
}

const blank = () => ({ credits: 0, tokens: 0, coins: 0, items: {}, passes: { base: 1 }, strat: {}, daily: null });

export class Economy {
  constructor(account) { this.acc = account; this.onChange = null; }
  get e() { const p = this.acc.prog; if (!p.eco) p.eco = blank(); const e = p.eco; for (const k in blank()) if (e[k] == null) e[k] = blank()[k]; return e; }
  save() { this.acc._save(); this.onChange?.(); }
  get all() { return !!settings.unlockAll; }
  // ── 가진 것 ──
  ownsPrimary(k) { return this.all || START.primary.includes(k) || !!this.e.items['p:' + k]; }
  ownsSecondary(k) { return this.all || START.secondary.includes(k) || !!this.e.items['s:' + k]; }
  ownsStrat(k) { return k === 'supply' || this.all || START.strat.includes(k) || !!this.e.items['s:' + k] || !!this.e.strat[k]; }
  ownsItem(it) { return !!this.e.items[it.id] || (it.type === 'primary' && START.primary.includes(it.key)) || (it.type === 'secondary' && START.secondary.includes(it.key)); }
  ownsPass(id) { return id === 'base' || !!this.e.passes[id]; }
  // 어디서 얻는지 (잠긴 카드에 표시)
  where(type, key) {
    if (type === 'strat') { const s = SHOP.find(x => x.key === key); if (s) return `스토어 › 스트라타젬 상점 · 코인 ${s.cost}`; }
    for (const P of PASSES) for (let t = 0; t < (P.tiers || []).length; t++) { const it = P.tiers[t].find(x => x.key === key && (x.type === type || (type === 'strat' && x.type === 'strat'))); if (it) return `${P.name} ${t + 1}단계 · 토큰 ${it.cost}`; }
    return '';
  }
  // ── 능력치 증강 합계 ──
  boosts() {
    const b = { hp: 0, armor: 0, reload: 0, move: 0, grenade: 0, cd: 0 };
    for (const P of PASSES) for (const T of P.tiers || []) for (const it of T) if (it.type === 'boost' && this.e.items[it.id]) b[it.key] += it.v;
    return b;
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
    this.e.tokens -= it.cost; this.e.items[it.id] = Date.now(); this.save(); return null;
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
    // 샘플: 탈출에 성공해야 남음 (r.samples) · 하나당 크레딧 20 + 누적 기록
    const smp = r.samples | 0;
    const credits = (rec.charger | 0) * 10 + (rec.giga | 0) * 50 + smp * 20, coins = coinsFor(kind, r);
    this.e.credits += credits; this.e.coins += coins; if (smp) this.e.samples = (this.e.samples | 0) + smp;
    const done = this.progress(rec);
    this.save();
    return { credits, coins, tokens: done.reduce((s, m) => s + m.tok, 0), done };
  }
}
