// 피격 반응 규칙: 무기마다 '충격(stagger)', 적마다 '버팀(poise)'과 장갑 부위
//   충격 < 버팀 → 반응 없음 · 충격 ≥ 버팀 → 움찔 · 충격 ≥ heavy → 크게 휘청(잠깐 공격·이동 멈춤)
//   무기 충격 (config.js stagger): 권총·소총 1 · 산탄총·지정사수 2 · 기관총 3 · 저격·유탄 4 · 로켓 5 · 화염 0(불 붙은 동안 따로)
//   폭발은 가까운 정도(k)에 따라 2 ~ 6
export const POISE = {
  soldier: { poise: 0, heavy: 3 },                 // 병사: 아무 총에나 움찔, 기관총·저격 이상은 휘청
  walker: { poise: 0, heavy: 2 },                  // 워커: 사람 크기 — 아무 총에나
  hunter: { poise: 0, heavy: 2 },                  // 헌터 워커: 사람 크기
  high: { poise: 2, heavy: 3 },                    // 하이 워커(1.5배): 소총·권총엔 버팀, 산탄총·지정사수부터 움찔, 기관총 이상 휘청
  armor: { poise: 1, heavy: 3 },                   // 아머 워커: 방탄판 덕에 워커보다 덜 휘청
  warrior: { poise: 2, heavy: 4 },                 // 워리어 워커(1.75배): 산탄총·지정사수부터 움찔, 저격·유탄부터 휘청
  dash: { poise: 1, heavy: 3 },                    // 대시 워커(1.6배): 덩치만 크고 약함
  bruiser: { poise: 3, heavy: 4 },                 // 브루저 워커(사람 2배): 일반 총엔 꿈쩍 않음 — 기관총부터 움찔, 저격·유탄·로켓은 휘청
  charger: { poise: 3, heavy: 5, armor: ['plate'] },   // 차저 워커(4.5배): 장갑판에 맞으면 반응 없음, 맨살에 기관총부터 움찔
  giga: { poise: 4, heavy: 6 },                    // 기가 워커(7배): 저격·유탄·로켓에만 움찔, 휘청은 가까운 큰 폭발뿐
  citadel: { poise: 5, heavy: 9, armor: ['plate'] },   // 시타델 워커(보스): 휘청은 장갑이 깨질 때만 (boss.js)
};

// 반응 단계: 0 없음 · 1 움찔 · 2 휘청
export function reaction(kind, power, zone) {
  const P = POISE[kind] || POISE.soldier;
  if (!(power > 0) || P.armor?.includes(zone) || power < P.poise) return 0;
  return power >= P.heavy ? 2 : 1;
}
// 폭발 충격: 가까울수록 큼
export const blastPower = (k, big = false) => Math.round((big ? 3 : 2) + k * 3);
