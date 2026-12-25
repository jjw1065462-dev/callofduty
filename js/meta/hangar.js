// 격납고: 수송기 · 공격기 강화 (샘플로 삼)
//   기체마다 4줄 × 3단계. 단계는 앞에서부터 차례로만 살 수 있고, 산 효과는 강습 작전에 늘 적용됨
//   u = 줄마다 단계(0~3) 묶음 { pod, mag, … } — 멀티에서는 부른 사람의 u 를 같이 보내 모두에게 같은 폭탄 수 · 보급 수로 보이게 함
export const TIER_COST = [8, 20, 40];
export const CRAFT = {
  cargo: { name: '수송기', en: 'TRANSPORT', sub: '지원 무기 · 보급 · 포탑 · 차량을 실어 나름' },
  jet: { name: '공격기', en: 'ATTACK JET', sub: '공중 지원 스트라타젬을 맡음' },
};
export const LINES = [
  { k: 'pod', craft: 'cargo', name: '신속 투하', desc: '투하 절차를 줄여 지원 무기 · 보급 · 포탑을 더 자주 부릅니다.', what: '지원 무기 · 보급 · 포탑 대기 시간', t: ['−8%', '−16%', '−25%'], v: [0.08, 0.16, 0.25] },
  { k: 'mag', craft: 'cargo', name: '탄약 적재', desc: '지원 무기가 예비 탄창을 더 갖고 도착합니다. Ⅱ단계부터 보급 상자에 수류탄, Ⅲ단계에는 주사기도 하나씩 더 들어갑니다.', what: '지원 무기 예비 탄창', t: ['+20%', '+40% · 수류탄 +1', '+60% · 수류탄 · 주사기 +1'], v: [0.2, 0.4, 0.6], uses: [0, 1, 2] },
  { k: 'sen', craft: 'cargo', name: '포탑 정비', desc: '포탑에 탄약을 더 싣고 배터리를 키워 오래 버팁니다.', what: '포탑 탄약 · 작동 시간', t: ['+15%', '+30%', '+50%'], v: [0.15, 0.3, 0.5] },
  { k: 'veh', craft: 'cargo', name: '화물칸 확장', desc: '차량을 미리 실어 두고 차체를 보강합니다.', what: '차량 대기 시간 · 차체 내구도', t: ['−10% · +8%', '−20% · +16%', '−30% · +25%'], v: [0.1, 0.2, 0.3], hp: [0.08, 0.16, 0.25] },
  { k: 'air', craft: 'jet', name: '신속 재무장', desc: '정비반을 늘려 공격기가 더 빨리 다시 출격합니다.', what: '공중 지원 대기 시간', t: ['−8%', '−16%', '−25%'], v: [0.08, 0.16, 0.25] },
  { k: 'bomb', craft: 'jet', name: '추가 무장', desc: '날개 밑 장착대를 늘려 한 번에 더 많이 떨굽니다.', what: '한 번에 떨구는 양', t: ['정밀 타격 · 네이팜 폭탄 +1', '융단 폭격 +2 · 기관포탄 +6~8 · 지뢰 +10', '정밀 타격 · 네이팜 +1 · 집속탄 통 +1'],
    add: { strike: [1, 1, 2], napalm: [1, 1, 2], barrage: [0, 2, 2], gunrun: [0, 6, 6], gatling: [0, 8, 8], apmines: [0, 5, 5], cluster: [0, 0, 1] } },
  { k: 'boom', craft: 'jet', name: '고폭 탄두', desc: '폭탄과 기관포탄의 작약을 키웁니다. 나와 동료가 받는 피해는 늘지 않습니다.', what: '공중 지원 피해', t: ['+10%', '+20%', '+30%'], v: [0.1, 0.2, 0.3] },
  { k: 'fast', craft: 'jet', name: '신속 진입', desc: '공격기를 작전 구역 가까이에 띄워 두어 부르면 더 빨리 도착합니다.', what: '도착 시간', t: ['−0.4초', '−0.8초', '−1.2초'], v: [0.4, 0.8, 1.2] },
];
export const LINE = Object.fromEntries(LINES.map(L => [L.k, L]));
export const TIERS = 3;
const lv = (u, k) => Math.max(0, Math.min(TIERS, u?.[k] | 0));
// 그 줄의 지금 값 (0단계면 0)
export const val = (u, k, f = 'v') => { const n = lv(u, k); return n ? LINE[k][f][n - 1] : 0; };
// 단계 묶음 ↔ 짧은 글자 ('00210003'): 멀티로 보낼 때
export const packUp = (u) => LINES.map(L => lv(u, L.k)).join('');
export const unpackUp = (s) => Object.fromEntries(LINES.map((L, i) => [L.k, Math.max(0, Math.min(TIERS, +String(s || '')[i] | 0))]));
// 대기 시간 배율
export const cdMulOf = (u, cat) => 1 - val(u, cat === 'air' ? 'air' : cat === 'vehicle' ? 'veh' : 'pod');
// 강화를 입힌 스트라타젬 (공중 지원: 폭탄 수 · 도착 시간 · 위험 반경)
export function tuneCall(C, u) {
  if (C.cat !== 'air' || !u) return C;
  const n = lv(u, 'bomb'), add = n ? LINE.bomb.add[C.id]?.[n - 1] || 0 : 0, dt = val(u, 'fast');
  if (!add && !dt) return C;
  return { ...C, bombs: C.bombs + add, delay: Math.max(1.6, +(C.delay - dt).toFixed(2)), danger: C.danger && add ? Math.round(C.danger + add * C.gap / 2) : C.danger };
}
// 지원 무기에 더 얹어 주는 예비 탄 (탄창 단위 · 일회용은 없음)
export function extraReserve(w, p) {
  if (!p || !w || w.disposable || !w.reserve) return 0;
  return w.perShell ? Math.ceil(w.reserve * p) : Math.ceil(w.reserve / w.mag * p) * w.mag;
}
