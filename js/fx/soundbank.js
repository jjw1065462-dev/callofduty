// 녹음 효과음 목록 (assets/sfx/<묶음>/<이름>.mp3 — 모두 CC0, 출처는 assets/sfx/LICENSE.md)
//   먼저(FIRST): 총소리 · 손동작 · 명중 — 로딩 때 기다림 / 나중(LATER): 폭발 · 목소리 · 환경 · 좀비 — 뒤에서 이어서 받음
const seq = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
export const FIRST = [
  ...['rifle1', 'rifle2', 'irifle', 'pistol1', 'pistol2', 'sup1', 'sup2', 'sup3', 'revolver', 'shotgun', 'dmr', 'sniper', 'mg1', 'mg2', 'miniL', 'miniE', 'launch', 'rocket', 'en1', 'en2', 'mid1', 'mid2', 'far1', 'far2'].map(k => 'gun/' + k),
  ...['magOutR', 'magOutR2', 'magInR', 'magInR2', 'boltR', 'chargeR', 'magOutP', 'magInP', 'slideP', 'pumpB', 'pumpF', 'pumpB2', 'pumpF2', 'boltU', 'boltB', 'boltF', 'boltD', 'shell1', 'shell2', 'shell3', 'gren', 'beltO', 'beltI', 'tube', 'dry1', 'dry2', 'rack', 'swap1', 'swap2',
    ...seq('brass', 5), 'hull1', 'hull2', 'pin', 'lever', ...seq('gbounce', 3), 'throw1', 'throw2', 'swish1', 'swish2', 'cloth1', 'cloth2'].map(k => 'act/' + k),
  ...[...seq('flesh', 4), 'head1', 'head2', 'armor1', 'armor2', ...seq('fall', 3), 'self1', 'self2', ...seq('whiz', 4), ...seq('ric', 5), 'wall1'].map(k => 'hit/' + k),
];
export const LATER = [
  ...['ex1', 'ex2', 'exM', 'exF1', 'exF2', 'flash', 'ring', 'tank', 'tankF', 'thump'].map(k => 'fx/' + k),
  ...[...seq('pain', 7), ...seq('die', 8), ...seq('scF', 3), ...seq('scM', 3)].map(k => 'vox/' + k),
  ...[...seq('z', 6), ...seq('big', 3), 'die1', 'die2', 'bite'].map(k => 'zom/' + k),
  ...['flame', 'rain', 'heli', 'tracks', 'motor', 'boat', 'plane', 'wind', 'siren', 'bikeI', 'bikeM', 'bikeH', 'bikeS', 'dirt'].map(k => 'amb/' + k),
  ...['thunderN', 'thunderF1', 'thunderF2', 'horn', 'chute', 'flare', 'squelch', 'static', 'over', 'jet', 'flameOn'].map(k => 'fx/' + k),
];
// 반복 소리의 한 바퀴 길이(초). 파일 앞뒤에 0.1초씩 여분이 있어 이음새가 안 들림
export const LOOP = { 'gun/miniL': 1.6, 'amb/flame': 3.2, 'amb/rain': 6, 'amb/heli': 2.2, 'amb/tracks': 2.9, 'amb/motor': 3.5, 'amb/boat': 4.4, 'amb/plane': 4.2, 'amb/wind': 6, 'amb/siren': 4.4, 'amb/bikeI': 3.7818, 'amb/bikeM': 3.5925, 'amb/bikeH': 3.4611, 'amb/dirt': 3.2 };

// 총소리: b 녹음들 · v 크기 · cut 다음 발이 나갈 때 앞 발 울림을 줄이는 시간 · in 실내에서 남기는 길이(초)
export const GUN = {
  rifle: { b: ['gun/rifle1', 'gun/rifle2'], v: 0.95, cut: 0.12 },
  irifle: { b: ['gun/irifle'], v: 1, cut: 0.12 },
  brifle: { b: ['gun/rifle1', 'gun/rifle2'], v: 0.95, cut: 0.11, r: 0.9 },
  wppistol: { b: ['gun/pistol1', 'gun/pistol2'], v: 1, cut: 0.12, r: 0.86 },
  pistol: { b: ['gun/pistol1', 'gun/pistol2'], v: 0.95, cut: 0.1 },
  mpistol: { b: ['gun/pistol1', 'gun/pistol2'], v: 0.8, cut: 0.07, r: 1.07 },
  pistolSup: { b: ['gun/sup1', 'gun/sup2', 'gun/sup3'], v: 0.85, cut: 0.2, quiet: true },
  rifleSup: { b: ['gun/sup1', 'gun/sup2', 'gun/sup3'], v: 1.05, cut: 0.08, r: 0.82, quiet: true },   // 소음기 소총: 같은 녹음을 낮고 묵직하게
  revolver: { b: ['gun/revolver'], v: 1.05, cut: 0.15 },
  shotgun: { b: ['gun/shotgun'], v: 1.1, cut: 0.15 },
  dmr: { b: ['gun/dmr'], v: 1, cut: 0.12 },
  xdmr: { b: ['gun/dmr'], v: 1.05, cut: 0.12, r: 0.92 },
  sniper: { b: ['gun/sniper'], v: 1.15, cut: 0.3 },
  mg: { b: ['gun/mg1', 'gun/mg2'], v: 1, cut: 0.09 },
  // Volume 4: 같은 녹음을 총에 맞게 빠르게 · 낮게 (중기관총은 저격총 녹음을 겹쳐 한 발이 묵직함)
  smg: { b: ['gun/pistol1', 'gun/pistol2'], v: 0.92, cut: 0.07, r: 0.94 },
  ashot: { b: ['gun/shotgun'], v: 1, cut: 0.12, r: 1.12 },
  hmg: { b: ['gun/mg1', 'gun/mg2'], v: 1.1, cut: 0.12, r: 0.78, sub: ['gun/sniper', 0.34, 0.8] },
  maxigun: { b: ['gun/mg1', 'gun/mg2'], v: 0.55, cut: 0.05, r: 0.86 },
  launcher: { b: ['gun/launch'], v: 1.1, cut: 0.2 },
  rocket: { b: ['gun/rocket'], v: 1.1, cut: 0.4 },
};

// 재장전: [소리, 시각(초)을 주는 함수(D 재장전 길이), 크기]. 1인칭 동작의 E1(빼냄)·E2(끼움)·E3(노리쇠/슬라이드)와 같은 시각
const RIFLE = [[['act/magOutR', 'act/magOutR2'], D => 0.2 * D - 0.02, 0.85], ['act/magInR', D => 0.69 * D + 0.03, 1], ['act/boltR', D => 0.69 * D + 0.35, 1]];
const PISTOL = [['act/magOutP', D => 0.2 * D - 0.03, 0.85], ['act/magInP', D => 0.69 * D, 1], ['act/slideP', D => 0.69 * D + 0.17, 0.95]];
const HEAVY = [['act/beltO', D => 0.22 * D - 0.05, 0.9], ['act/swap1', D => 0.22 * D + 0.38, 0.5], ['act/beltI', D => 0.7 * D + 0.02, 1]];
const TUBE = [['act/cloth2', D => 0.22 * D, 0.7], ['act/tube', D => 0.7 * D, 1]];
export const RELOADS = {
  rifle: RIFLE, brifle: RIFLE, xdmr: RIFLE, pistol: PISTOL, wppistol: PISTOL, mpistol: PISTOL, bpistol: PISTOL, dualinc: PISTOL,
  irifle: [['act/magOutR2', D => 0.2 * D - 0.02, 0.8], ['act/shell2', D => 0.5 * D, 0.9], ['act/boltR', D => 0.69 * D + 0.05, 0.9]],
  // 저격 · 지정사수: 탄창만 갈고, 저격은 비었을 때 노리쇠(bolt)를 따로 당김
  sniper: [['act/magOutR', D => 0.2 * D - 0.02, 0.85], ['act/magInR2', (D, empty) => (empty ? 0.5 : 0.69) * D + 0.03, 1]],
  smg: RIFLE, ashot: RIFLE, hmg: HEAVY, mg: HEAVY, lmg: HEAVY, minigun: HEAVY, flamer: [['act/tube', D => 0.22 * D, 0.8], ['act/beltI', D => 0.7 * D + 0.02, 1]],
  rocket: TUBE, crocket: TUBE, athe: TUBE, dhe: TUBE, qmsl: TUBE,
};
RELOADS.dmr = RIFLE;
