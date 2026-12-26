// 무기 수치 (밸런스 조정은 여기서)
// 장갑 관통 pen: 0 없음 < 1 경 < 2 일반 < 3 중. 맞힌 곳의 장갑보다 높으면 피해 100%, 같으면 60%, 낮으면 튕김(0)
//   사람 · 좀비 = 장갑 없음, 장갑차 = 경, 전차 = 중 (뒤쪽 엔진 덮개는 일반)
export const ARMOR = ['없음', '경', '일반', '중'];
// 모든 총 공통 반동 배율 (설정으로 줄일 수 없음 · v0.58.1)
export const RECOIL = 1.4;
export const penMul = (pen, armor) => pen > armor ? 1 : pen === armor ? 0.6 : 0;
// 좀비의 뼈 방패(차저 어깨 · 가슴): 관통이 높을수록 덜 막힘
export const PLATE_MUL = [0.12, 0.12, 0.3, 0.6];
// 중기관총: 손에 드는 것과 전술 차량에 달린 것이 같은 수치 (한 발이 아주 세고 중장갑 관통 · 연사는 기관총보다 느림)
const HMG = { pen: 3, rpm: 460, damage: 86, headMul: 1.7, limbMul: 0.9, range: 400, force: 3.8, impulse: 4.5, stagger: 4, mag: 100, mags: 3, reload: 4.6, reloadEmpty: 5.2 };
export const WEAPONS = {
  rifle: {
    pen: 1, slot: 1, name: '돌격소총', short: '소총', kind: 'gun', auto: true, primary: true, stagger: 1,
    rpm: 750, damage: 28, headMul: 2.0, limbMul: 0.8, range: 160,
    mag: 30, mags: 7, reload: 2.1, reloadEmpty: 2.5,
    hipSpread: 1.9, adsSpread: 0.2, moveSpread: 1.3, bloom: 0.35, bloomMax: 2.5,
    recoilPitch: 0.55, recoilYaw: 0.3, adsFov: 52, adsTime: 0.2, impulse: 2.2, sound: 'rifle',
  },
  pistol: {
    pen: 0, slot: 2, name: '소음 권총', short: '소음권총', kind: 'gun', auto: false, quiet: true, stagger: 1,   // 소음기: 가까운 적만 '의심'
    rpm: 400, damage: 34, headMul: 3.0, limbMul: 0.8, range: 80,
    mag: 12, mags: 5, reload: 1.4, reloadEmpty: 1.7,
    hipSpread: 2.0, adsSpread: 0.45, moveSpread: 1.2, bloom: 0.7, bloomMax: 2.5,
    recoilPitch: 0.9, recoilYaw: 0.35, adsFov: 63, adsTime: 0.15, impulse: 1.4, sound: 'pistolSup',
  },
  // ─ Volume 2: 산업혁명 ─ (차량에서 쏘는 것을 생각한 무기 · 반동 아주 적고 탄이 거의 곧게 날아감)
  // 개선형 소총: 한 발 쏘고 빠른 재장전 · 한 발이 아주 셈 · 반동 아주 적음 · 퍼짐 거의 없음 (숙련자용)
  irifle: {
    pen: 2, slot: 1, name: '개선형 소총', short: '개선형', kind: 'gun', auto: false, primary: true, stagger: 3,
    rpm: 300, damage: 170, headMul: 2.0, limbMul: 0.85, range: 320,
    mag: 1, mags: 40, reload: 0.6, reloadEmpty: 0.6,
    hipSpread: 1.0, adsSpread: 0.0, moveSpread: 0.5, bloom: 0, bloomMax: 0,
    recoilPitch: 0.55, recoilYaw: 0.12, adsFov: 24, adsTime: 0.22, impulse: 4, force: 4, sound: 'dmr', scope: 'dmr', shell: 'dmr',
  },
  // 기관권총: 탄은 적지만 짧은 시간 퍼붓는 연사 권총 · 반동 아주 적음
  mpistol: {
    pen: 1, slot: 2, name: '기관권총', short: '기관권총', kind: 'gun', auto: true, stagger: 1,
    rpm: 1150, damage: 21, headMul: 1.8, limbMul: 0.85, range: 90,
    mag: 20, mags: 6, reload: 1.3, reloadEmpty: 1.55,
    hipSpread: 1.1, adsSpread: 0.12, moveSpread: 0.5, bloom: 0.08, bloomMax: 0.7,
    recoilPitch: 0.32, recoilYaw: 0.14, adsFov: 62, adsTime: 0.14, impulse: 1.2, sound: 'rifle',
  },
  // ─ Volume 3: 자유의 횃불 ─ (화염)
  // 소이 돌격소총: 맞힐 때마다 불이 조금씩 더 오래 붙음 (ignite: 한 발에 늘어나는 시간 · 최대) · 한 발은 약하고 탄창이 작음
  brifle: {
    pen: 1, slot: 1, name: '소이 돌격소총', short: '소이소총', kind: 'gun', auto: true, primary: true, stagger: 1,
    rpm: 680, damage: 20, headMul: 2.0, limbMul: 0.8, range: 160,
    mag: 24, mags: 7, reload: 2.2, reloadEmpty: 2.6,
    hipSpread: 2.0, adsSpread: 0.22, moveSpread: 1.3, bloom: 0.34, bloomMax: 2.5,
    recoilPitch: 0.6, recoilYaw: 0.32, adsFov: 52, adsTime: 0.21, impulse: 2.2, sound: 'rifle',
    ignite: { add: 1.0, max: 5 }, hotTracer: true,
  },
  // 백린탄 권총: 맞은 적에게 백린이 묻어 아주 오래 탐 (wp: 초) · 불이 겹쳐 붙지는 않으니 여럿에게 한 발씩
  wppistol: {
    pen: 2, slot: 2, name: '백린탄 권총', short: '백린권총', kind: 'gun', auto: false, stagger: 2,
    rpm: 260, damage: 30, headMul: 2.0, limbMul: 0.85, range: 90,
    mag: 8, mags: 5, reload: 1.6, reloadEmpty: 1.9,
    hipSpread: 2.0, adsSpread: 0.35, moveSpread: 1.2, bloom: 0.9, bloomMax: 2.8,
    recoilPitch: 1.5, recoilYaw: 0.45, adsFov: 62, adsTime: 0.15, impulse: 1.8, sound: 'pistol',
    wp: 18, hotTracer: true,
  },
  // ─ Volume 4: 화력 지원 ─
  // 기관단총: 연사가 아주 빠르고 탄창이 커서 오래 퍼부음 · 대신 반동이 세서 총구가 위 · 옆으로 튐 (짧게 끊어 쏘면 잡힘)
  smg: {
    pen: 1, slot: 1, name: '기관단총', short: '기관단총', kind: 'gun', auto: true, primary: true, stagger: 1,
    rpm: 1020, damage: 27, headMul: 1.8, limbMul: 0.85, range: 120, falloff: [30, 85, 0.6],
    mag: 50, mags: 7, reload: 1.9, reloadEmpty: 2.3,
    hipSpread: 2.0, adsSpread: 0.3, moveSpread: 0.9, bloom: 0.34, bloomMax: 3.6,
    recoilPitch: 0.92, recoilYaw: 0.8, adsFov: 56, adsTime: 0.16, impulse: 1.8, sound: 'rifle',
  },
  // 경량 자동 산탄총: 방아쇠를 당기고 있으면 산탄을 퍼부음 · 가까울수록 아주 셈 · 장갑엔 안 통함 · 탄창이 작은 대신 많고 재장전이 빠름
  ashot: {
    pen: 0, slot: 2, name: '경량 자동 산탄총', short: '자동산탄', kind: 'gun', auto: true, stagger: 2,
    pellets: 8, pelletSpread: [4.4, 3.4],
    rpm: 290, damage: 14, headMul: 1.5, limbMul: 0.85, range: 45, falloff: [6, 26, 0.2],
    mag: 6, mags: 10, reload: 1.25, reloadEmpty: 1.45,
    hipSpread: 0.7, adsSpread: 0.3, moveSpread: 0.5, bloom: 0.12, bloomMax: 0.8,
    recoilPitch: 1.7, recoilYaw: 0.8, adsFov: 62, adsTime: 0.16, impulse: 2.6, force: 2.4, sound: 'shotgun', shell: 'shotgun',
  },
  // ─ 보조무기 선택지 (2번 칸) · Volume 1: 전장의 화신 ─
  // 전술 폭파 권총: 탄 자체는 약하지만 맞은 곳에 좁고 강한 폭발 (중장갑 관통) · 3발마다 재장전
  bpistol: {
    pen: 3, slot: 2, name: '전술 폭파 권총', short: '폭파권총', kind: 'gun', auto: false, stagger: 2,
    rpm: 170, damage: 22, headMul: 1.5, limbMul: 0.9, range: 90,
    mag: 3, mags: 7, reload: 1.9, reloadEmpty: 2.1,
    hipSpread: 2.0, adsSpread: 0.3, moveSpread: 1.2, bloom: 1.1, bloomMax: 3,
    recoilPitch: 3.0, recoilYaw: 0.7, adsFov: 62, adsTime: 0.16, impulse: 3, force: 2.4, sound: 'revolver',
    boom: 'bpround',
  },
  // 쌍발 소이 권총: 양손에 한 자루씩 번갈아 · 작은 탄 피해 + 아주 좁은 폭발 + 불붙임 · 두 발마다 짧게 재장전
  dualinc: {
    pen: 1, slot: 2, name: '쌍발 소이 권총', short: '소이권총', kind: 'gun', auto: false, stagger: 1, dual: true,
    rpm: 320, damage: 16, headMul: 1.5, limbMul: 0.9, range: 70,
    mag: 2, mags: 16, reload: 0.95, reloadEmpty: 0.95,
    hipSpread: 2.2, adsSpread: 0.6, moveSpread: 1.2, bloom: 0.8, bloomMax: 3,
    recoilPitch: 1.6, recoilYaw: 0.6, adsFov: 64, adsTime: 0.15, impulse: 1.6, sound: 'pistol',
    boom: 'incend',
  },
  // ─ 주무기 선택지 (로비 '장비'에서 하나 고름) ─
  shotgun: {
    pen: 1, slot: 1, name: '펌프 산탄총', short: '산탄총', kind: 'gun', auto: false, primary: true, stagger: 2,
    pellets: 9, pelletSpread: [3.6, 2.6],   // 산탄 퍼짐(도): 지향 / 정조준
    rpm: 100, damage: 17, headMul: 1.6, limbMul: 0.8, range: 60, falloff: [8, 40, 0.3],
    mag: 7, spare: 42, perShell: { start: 0.34, per: 0.5, end: 0.32 },
    hipSpread: 0.6, adsSpread: 0.2, moveSpread: 0.6, bloom: 0, bloomMax: 0,
    recoilPitch: 3.4, recoilYaw: 1.0, adsFov: 62, adsTime: 0.22, impulse: 3.5, force: 2.8, sound: 'shotgun',
    cycle: { dur: 0.55, at: 0.15, eject: 'shotgun', sound: 'pump' },
  },
  dmr: {
    pen: 2, slot: 1, name: '지정사수소총', short: 'DMR', kind: 'gun', auto: false, primary: true, stagger: 2,
    rpm: 320, damage: 48, headMul: 2.0, limbMul: 0.8, range: 260,
    mag: 20, mags: 6, reload: 2.3, reloadEmpty: 2.75,
    hipSpread: 2.6, adsSpread: 0.03, moveSpread: 1.6, bloom: 0.5, bloomMax: 2.2,
    recoilPitch: 1.5, recoilYaw: 0.45, adsFov: 22, adsTime: 0.26, impulse: 3, force: 3, sound: 'dmr', scope: 'dmr', shell: 'dmr',
  },
  // 폭발 지정사수소총: 탄 피해는 조금 약하지만 맞은 곳이 곧 좁게 터짐 · 탄이 적고 재장전이 느림
  xdmr: {
    pen: 2, slot: 1, name: '폭발 지정사수소총', short: '폭발DMR', kind: 'gun', auto: false, primary: true, stagger: 2,
    rpm: 260, damage: 38, headMul: 1.8, limbMul: 0.8, range: 240,
    mag: 10, mags: 5, reload: 3.2, reloadEmpty: 3.7,
    hipSpread: 2.6, adsSpread: 0.04, moveSpread: 1.6, bloom: 0.6, bloomMax: 2.4,
    recoilPitch: 1.9, recoilYaw: 0.5, adsFov: 22, adsTime: 0.26, impulse: 3, force: 3, sound: 'dmr', scope: 'dmr', shell: 'dmr',
    boom: 'xround', boomDelay: 0.22,
  },
  sniper: {
    pen: 3, slot: 3, name: '저격소총', short: '저격', kind: 'gun', auto: false,
    rpm: 55, damage: 230, support: true, stagger: 4, headMul: 2.0, limbMul: 0.9, range: 420,
    mag: 5, mags: 6, reload: 2.7, reloadEmpty: 3.6,
    hipSpread: 5, adsSpread: 0, moveSpread: 3, bloom: 0, bloomMax: 0,
    recoilPitch: 4.5, recoilYaw: 1.1, adsFov: 9, adsTime: 0.32, impulse: 6, force: 4.5, sound: 'sniper', scope: 'sniper', pierce: 2,
    cycle: { dur: 1.0, at: 0.42, eject: 'sniper', sound: 'bolt', unscope: true },
  },
  // ─ 지원 무기 (강습 작전에서 스트라타젬으로만 받음 · 3번 칸) ─
  launcher: {
    pen: 2, slot: 3, name: '유탄발사기', short: '유탄', kind: 'gun', auto: false, support: true, stagger: 4,
    rpm: 75, proj: { speed: 46, arm: 5 }, radius: 6.5, damage: 170, range: 300,
    mag: 4, spare: 16, perShell: { start: 0.4, per: 0.66, end: 0.36 },
    hipSpread: 1.2, adsSpread: 0.3, moveSpread: 1.2, bloom: 0, bloomMax: 0,
    recoilPitch: 4.2, recoilYaw: 1.2, adsFov: 58, adsTime: 0.25, impulse: 0, sound: 'launcher',
    cycle: { dur: 0.75, at: 0.2, eject: null, sound: 'pump' },
  },
  mg: {
    pen: 2, slot: 3, name: '기관총', short: '기관총', kind: 'gun', auto: true, support: true, stagger: 3,
    rpm: 780, damage: 34, headMul: 2.0, limbMul: 0.85, range: 200,
    mag: 100, mags: 3, reload: 5.0, reloadEmpty: 5.6,
    hipSpread: 2.8, adsSpread: 0.35, moveSpread: 2.2, bloom: 0.22, bloomMax: 3.2,
    recoilPitch: 0.8, recoilYaw: 0.5, adsFov: 50, adsTime: 0.36, impulse: 3, force: 2.8, sound: 'mg', shell: 'dmr', heavy: 0.86,
  },
  // 경기관총: 한 발은 소총보다 약하지만 연사가 빠르고 탄착이 안정적 · 탄창(150발)이 많고 재장전이 빠름
  lmg: {
    pen: 1, slot: 3, name: '경기관총', short: '경기관총', kind: 'gun', auto: true, support: true, stagger: 2,
    rpm: 1050, damage: 22, headMul: 2.0, limbMul: 0.85, range: 190,
    mag: 150, mags: 6, reload: 3.1, reloadEmpty: 3.5,
    hipSpread: 1.7, adsSpread: 0.18, moveSpread: 1.3, bloom: 0.07, bloomMax: 1.1,
    recoilPitch: 0.34, recoilYaw: 0.22, adsFov: 52, adsTime: 0.27, impulse: 2.4, force: 2.2, sound: 'mg', shell: 'dmr', heavy: 0.94,
  },
  // 미니건: 누르면 0.5초 동안 총열이 돌며 예열한 뒤 발사, 쏘는 동안 계속 돎 (떼면 천천히 멈춤)
  minigun: {
    pen: 1, slot: 3, name: '미니건', short: '미니건', kind: 'gun', auto: true, support: true, stagger: 2, spin: 0.5,
    rpm: 1800, damage: 24, headMul: 1.8, limbMul: 0.85, range: 180,
    mag: 500, mags: 2, reload: 6.0, reloadEmpty: 6.0,
    hipSpread: 3.2, adsSpread: 1.1, moveSpread: 2.0, bloom: 0.04, bloomMax: 1.2,
    recoilPitch: 0.22, recoilYaw: 0.35, adsFov: 58, adsTime: 0.42, impulse: 2, force: 2.2, sound: 'minigun', shell: 'dmr', heavy: 0.74,
  },
  // 맥시건 (Volume 4): 탄약 배낭에서 바로 급탄 — 재장전이 없지만 배낭이 없거나 비면 한 발도 못 쏨 (packOnly) · 미니건보다 한 발도 연사도 셈 · 일반 장갑 관통
  maxigun: {
    pen: 2, slot: 3, name: '맥시건', short: '맥시건', kind: 'gun', auto: true, support: true, stagger: 3, spin: 0.7,
    rpm: 2400, damage: 34, headMul: 1.7, limbMul: 0.85, range: 200,
    mag: 1, mags: 0, noReload: true, packOnly: true, pack: 'ammopack', reload: 1, reloadEmpty: 1,
    hipSpread: 3.0, adsSpread: 1.2, moveSpread: 2.2, bloom: 0.03, bloomMax: 1.2,
    recoilPitch: 0.26, recoilYaw: 0.42, adsFov: 58, adsTime: 0.46, impulse: 2.4, force: 2.6, sound: 'minigun', shell: 'dmr', heavy: 0.68,
  },
  // 중기관총 (Volume 4): 전술 차량에 달린 것과 같은 총 (HMG)
  hmg: {
    ...HMG, slot: 3, name: '중기관총', short: '중기관총', kind: 'gun', auto: true, support: true,
    hipSpread: 3.4, adsSpread: 0.28, moveSpread: 2.8, bloom: 0.34, bloomMax: 3.4,
    recoilPitch: 1.35, recoilYaw: 0.62, adsFov: 48, adsTime: 0.42, sound: 'mg', shell: 'sniper', heavy: 0.76,
  },
  flamer: {
    pen: 0, slot: 3, name: '화염방사기', short: '화염', kind: 'gun', auto: true, support: true, stagger: 0, flame: { range: 13, cone: 0.2, burn: 4 },
    rpm: 600, damage: 9, headMul: 1, limbMul: 1, range: 13,     // 탄 = 연료 1칸 (0.1초)
    mag: 120, mags: 3, reload: 3.2, reloadEmpty: 3.2,
    hipSpread: 0, adsSpread: 0, moveSpread: 0, bloom: 0, bloomMax: 0,
    recoilPitch: 0.04, recoilYaw: 0.05, adsFov: 64, adsTime: 0.25, impulse: 0, sound: 'flamer', quietShot: true, heavy: 0.9,
  },
  // 크리메이터 (Volume 3): 쌍발 노즐 중화염방사기 · 화염방사기보다 세고 멀리 나감 · 중장갑 관통
  //   탄창 · 재장전 없음: 총에 달린 작은 연료통(mag)은 4초 남짓 · 연료통 배낭(pack)을 메면 호스로 이어져 그 연료부터 씀
  cremator: {
    pen: 3, slot: 3, name: '크리메이터', short: '크리메이터', kind: 'gun', auto: true, support: true, stagger: 1, flame: { range: 20, cone: 0.26, burn: 6, hot: 12, huge: 2, twin: 0.3, big: 1.45 },   // hot: 붙은 불이 0.25초마다 주는 피해 · huge: 차저 · 기가처럼 덩치 큰 적에게 곱함
    rpm: 600, damage: 45, headMul: 1, limbMul: 1, range: 20,
    mag: 45, mags: 0, noReload: true, pack: 'fuelpack', reload: 1, reloadEmpty: 1,
    hipSpread: 0, adsSpread: 0, moveSpread: 0, bloom: 0, bloomMax: 0,
    recoilPitch: 0.09, recoilYaw: 0.1, adsFov: 62, adsTime: 0.3, impulse: 0, sound: 'flamer', quietShot: true, heavy: 0.84,
  },
  rocket: {
    pen: 3, slot: 3, name: '로켓발사기', short: '로켓', kind: 'gun', auto: false, support: true, stagger: 5,
    rpm: 40, proj: { speed: 78, arm: 3, g: 0.1, rocket: true }, radius: 5.5, damage: 520, range: 400,
    mag: 1, mags: 5, reload: 3.4, reloadEmpty: 3.4,
    hipSpread: 1.6, adsSpread: 0.12, moveSpread: 1.4, bloom: 0, bloomMax: 0,
    recoilPitch: 3.0, recoilYaw: 0.8, adsFov: 40, adsTime: 0.34, impulse: 0, sound: 'rocket', heavy: 0.84,
  },
  // ─ Volume 1: 전장의 화신 지원 무기 ─
  // 집속탄 로켓: 직격하면 큰 피해(중장갑 관통), 적 위·아래로 빗나가도 근접 신관으로 터짐 (이때 자체 폭발은 작음) → 옆으로 집속탄(경장갑 관통)을 흩뿌림
  //   한 발씩 · 재장전은 멈춰 서서 (재장전 동안 못 움직임) · 모두 8발
  crocket: {
    pen: 3, slot: 3, name: '집속탄 로켓 발사기', short: '집속로켓', kind: 'gun', auto: false, support: true, stagger: 5,
    rpm: 40, proj: { speed: 66, arm: 4, g: 0.1, rocket: true, prox: 2.2 }, direct: 900, radius: 3.2, damage: 90, range: 400,
    bomblets: { n: 11, spread: 8, type: 'cbomblet' },
    mag: 1, mags: 7, reload: 3.6, reloadEmpty: 3.6, standReload: true,
    hipSpread: 1.6, adsSpread: 0.12, moveSpread: 1.4, bloom: 0, bloomMax: 0,
    recoilPitch: 3.0, recoilYaw: 0.8, adsFov: 40, adsTime: 0.34, impulse: 0, sound: 'rocket', heavy: 0.84,
  },
  // 점착 유탄 발사기: 유탄발사기와 같은 성능 · 맞은 자리(적 몸 포함)에 붙어서 잠깐 뒤 터짐
  stickygl: {
    pen: 2, slot: 3, name: '점착 유탄 발사기', short: '점착유탄', kind: 'gun', auto: false, support: true, stagger: 4,
    rpm: 75, proj: { speed: 46, arm: 0, sticky: 0.55 }, radius: 6.5, damage: 170, range: 300,
    mag: 4, spare: 16, perShell: { start: 0.4, per: 0.66, end: 0.36 },
    hipSpread: 1.2, adsSpread: 0.3, moveSpread: 1.2, bloom: 0, bloomMax: 0,
    recoilPitch: 4.2, recoilYaw: 1.2, adsFov: 58, adsTime: 0.25, impulse: 0, sound: 'launcher',
    cycle: { dur: 0.75, at: 0.2, eject: null, sound: 'pump' },
  },
  // 대전차 고폭탄: 직격하면 엄청난 피해를 박아 넣고, 그 자리에서 날아온 방향 뒤쪽으로 산탄처럼 강한 폭발 + 충격파
  //   한 발짜리 · 스트라타젬으로 두 발이 옴 · 쿨타임 짧음
  athe: {
    pen: 3, slot: 3, name: '대전차 고폭탄 발사기', short: '대전차', kind: 'gun', auto: false, support: true, stagger: 6,
    rpm: 40, proj: { speed: 90, arm: 3, g: 0.06, rocket: true }, direct: 3400, radius: 3, damage: 160, range: 450,
    cone: { len: 15, ang: 0.42, damage: 900, force: 9 },
    mag: 1, mags: 1, reload: 3.0, reloadEmpty: 3.0,
    hipSpread: 1.6, adsSpread: 0.1, moveSpread: 1.4, bloom: 0, bloomMax: 0,
    recoilPitch: 3.6, recoilYaw: 0.9, adsFov: 40, adsTime: 0.34, impulse: 0, sound: 'rocket', heavy: 0.86,
  },
  // 일회용 고폭탄 발사기: 포드에 두 개 · 하나당 한 발 쏘고 그 자리에 버림 (disposable) · 포물선 궤적을 미리 보여 줌 (arc)
  dhe: {
    pen: 2, slot: 3, name: '일회용 고폭탄 발사기', short: '일회용', kind: 'gun', auto: false, support: true, stagger: 6, disposable: true, arc: 0xffb050,
    rpm: 40, proj: { speed: 60, arm: 4, g: 1, rocket: true }, radius: 11, damage: 640, range: 300,
    mag: 1, mags: 0, reload: 3.0, reloadEmpty: 3.0,
    hipSpread: 0.9, adsSpread: 0.05, moveSpread: 1.0, bloom: 0, bloomMax: 0,
    recoilPitch: 3.2, recoilYaw: 0.8, adsFov: 52, adsTime: 0.28, impulse: 0, sound: 'rocket', heavy: 0.95,
  },
  // 4연장 레이저 유도 미사일: 쏘는 순간 레이저로 잡아 둔 적(없으면 조준한 자리)까지 미사일이 스스로 날아가 직격 (guide: laserGuide.js · projectiles.js)
  //   네 발이 전부 · 재장전 없음 · 다 쏘면 발사기를 버림 · 스트라타젬 한 번에 하나
  //   proj: speed 관을 떠나는 속도 → 모터에 불이 붙으면 acc 로 max 까지 · guide.cone 잡는 각도(°) · turn 초당 꺾는 각(rad)
  qmsl: {
    pen: 3, slot: 3, name: '4연장 레이저 유도 미사일', short: '유도탄', kind: 'gun', auto: false, support: true, stagger: 6, disposable: true,
    rpm: 75, proj: { speed: 26, max: 92, acc: 210, arm: 5, g: 0, rocket: true, guide: { cone: 8, turn: 5 } }, direct: 3000, radius: 5.5, damage: 460, range: 420, small: 1.25,
    mag: 4, mags: 0, reload: 3.0, reloadEmpty: 3.0, scope: 'msl',
    hipSpread: 0.6, adsSpread: 0.03, moveSpread: 0.6, bloom: 0, bloomMax: 0,
    recoilPitch: 2.4, recoilYaw: 0.7, adsFov: 34, adsTime: 0.32, impulse: 0, sound: 'rocket', heavy: 0.86,
  },
  // 빈 지원 무기 칸 (스트라타젬으로 받기 전)
  nosupport: { slot: 3, name: '지원 무기 없음', short: '지원', kind: 'none' },
  grenade: {
    pen: 2, slot: 3, name: '고폭 수류탄', short: '수류탄', kind: 'throw', count: 6, max: 6,   // 모든 대원 6개
    fuse: 3.0, radius: 7.5, damage: 160, speed: 17,
  },
  // ─ 수류탄 선택지 (로비 '장비') · Volume 1 ─
  frag: {   // 세열: 넓게 터지지만 한 곳 피해는 조금 아쉬움
    pen: 2, slot: 3, name: '세열 수류탄', short: '세열', kind: 'throw', count: 6, max: 6,
    fuse: 3.0, radius: 11, damage: 115, speed: 17,
  },
  sticky: {   // 점착: 처음 닿은 것에 붙음 · 붙은 대상 하나에만 괴멸적 피해 (중장갑 관통) · 늦게 터짐
    pen: 3, slot: 3, name: '점착 수류탄', short: '점착', kind: 'throw', count: 4, max: 4, sticky: true,
    fuse: 3.6, radius: 1.4, damage: 60, direct: 2600, speed: 18,
  },
  impact: {   // 충격: 시간 신관 없이 처음 닿는 곳에서 바로 터짐 (적 몸 · 벽 · 땅) · 범위 중간
    pen: 2, slot: 3, name: '충격 수류탄', short: '충격', kind: 'throw', count: 5, max: 5, impact: true,
    fuse: 8, radius: 6.5, damage: 190, speed: 19,
  },
  // ─ Volume 3: 자유의 횃불 ─
  napgren: {   // 소형 네이팜: 좁게 터지고, 넓은 불바다를 깔아 놓음 (floor: 불 자리 수 · 퍼지는 거리 · 한 자리 반지름 · 초)
    pen: 2, slot: 3, name: '소형 네이팜', short: '네이팜', kind: 'throw', count: 4, max: 4,
    fuse: 2.6, radius: 3.6, damage: 130, speed: 17, burn: 4, floor: { n: 8, spread: 4.6, r: 2.5, life: 10 },
  },
  wpgren: {    // 백린 수류탄: 좁게 터지고, 넓은 범위의 적 모두에게 백린을 묻힘 (장판 없음)
    pen: 2, slot: 3, name: '백린 수류탄', short: '백린탄', kind: 'throw', count: 4, max: 4,
    fuse: 2.6, radius: 3.6, damage: 110, speed: 17, wp: 16, wpR: 7.5,
  },
  // ─ 차량 무기 (고를 수 없음 · 차량 좌석에서만) ─
  vhmg: { ...HMG, name: '차량 중기관총', short: '중기관총', kind: 'gun', hidden: true },
  // 중기관총 거치포: 총 두 자루가 번갈아 쏨 (둘을 합친 연사) · 탄 600발이 전부, 재장전 없음
  vpost: { ...HMG, name: '쌍열 중기관총', short: '거치포', kind: 'gun', hidden: true, rpm: 660, mag: 600, mags: 0 },
  vcoax: { pen: 1, name: '동축 기관총', short: '동축MG', kind: 'gun', hidden: true, rpm: 700, damage: 30, headMul: 1.8, limbMul: 0.9, range: 350, force: 2.4, impulse: 2, stagger: 2 },
  ptank: { pen: 3, name: '경량 전차 주포', short: '주포', kind: 'gun', hidden: true, reload: 3.4, proj: { speed: 150, arm: 4, g: 0.15 }, direct: 1500, radius: 5, damage: 300, range: 500 },
  flash: {
    pen: 0, slot: 4, name: '섬광탄', short: '섬광탄', kind: 'throw', count: 1, max: 2,
    fuse: 1.6, radius: 14, stun: 4, speed: 17,
  },
  knife: {
    pen: 0, slot: 5, name: '전투 대거', short: '대거', kind: 'melee',
    damage: 45, reach: 2.1, rate: 0.55, hitAt: 0.12, stagger: 2, force: 0.9,   // 뒤에서 / 눈치채지 못한 적은 한 번에
  },
  // 근접 무기 선택지 (Volume 4) — arc: 휘둘러서 함께 맞는 적 수 · hitAt: 맞는 순간(초)
  machete: {   // 마체테: 길고 넓게 베어 앞의 적 둘까지 · 다음 휘두르기까지 조금 느림
    pen: 0, slot: 5, name: '마체테', short: '마체테', kind: 'melee',
    damage: 130, reach: 2.9, rate: 0.78, hitAt: 0.2, stagger: 2, force: 1.6, arc: 2,
  },
  mace: {      // 메이스: 가장 세고 일반 장갑까지 뚫음 · 크게 내려찍어서 느림
    pen: 2, slot: 5, name: '메이스', short: '메이스', kind: 'melee',
    damage: 230, reach: 2.7, rate: 1.1, hitAt: 0.36, stagger: 4, force: 3.4,
  },
  // 전술 폭파 말뚝 (Volume 1): 굵은 원통 손잡이 + 앞 깔때기. 적에게 꽂고 (아주 약함 · 관통 없음) 잠깐 뒤 기폭 → 꽂힌 적을 뚫고 그 뒤로 원뿔 폭발
  //   pen 은 화면 표시와 기폭용(중장갑) · 꽂는 순간은 stake.pen 으로 따로 계산 · rate 는 동작 길이, 다시 쓰기까지는 stake.cd (기폭했을 때만)
  bstake: {
    pen: 3, slot: 5, name: '전술 폭파 말뚝', short: '폭파 말뚝', kind: 'melee',
    damage: 30, reach: 2.6, rate: 1.4, hitAt: 0.24, stagger: 3, force: 0.5,
    stake: { pen: 0, fuse: 0.36, cd: 60, boom: 'stakejet' },
  },
};
// 탄약은 탄창 단위: mags = 예비 탄창 수 (재장전하면 쓰던 탄창은 남은 탄과 함께 버림) · 한 발씩 넣는 총(perShell)은 spare = 예비 탄 수
//   reserve(예비 탄 수)는 여기서 계산 · belt: 탄창 아이콘 모양 · low: 거의 다 썼을 때 예광탄이 섞이는 발 수 (자동 사격하는 소총 · 기관총만)
const MAG_SHAPE = { rifle: 'box', dmr: 'box', xdmr: 'box', sniper: 'box', irifle: 'round', pistol: 'pistol', bpistol: 'pistol', mpistol: 'pistol', dualinc: 'shell', shotgun: 'shell', launcher: 'shell', stickygl: 'shell', mg: 'drum', lmg: 'drum', minigun: 'crate', flamer: 'tank', cremator: 'tank', maxigun: 'crate', hmg: 'drum', smg: 'box', ashot: 'shell', brifle: 'box', wppistol: 'pistol', rocket: 'rocket', crocket: 'rocket', athe: 'rocket', dhe: 'rocket', qmsl: 'rocket' };
const LOW_TRACER = { rifle: 6, brifle: 5, smg: 8, mg: 18, hmg: 18, lmg: 24, minigun: 60 };
for (const [k, w] of Object.entries(WEAPONS)) if (w.kind === 'gun' && w.mag) { w.reserve = w.spare ?? w.mags * w.mag; w.shape = MAG_SHAPE[k] || 'box'; w.lowTracer = LOW_TRACER[k] || 0; }
// 탄창 용량 설명 (장비 화면): '30발 × 탄창 7개'
export const capText = (w) => w.disposable ? (w.mag === 1 ? '한 발 쏘고 버림' : `${w.mag}발 · 재장전 없음`) : w.packOnly ? `배낭 ${PACKS[w.pack].max}발 · 재장전 없음` : w.noReload ? `연료 ${w.mag} · 배낭 ${PACKS[w.pack].max}` : w.perShell ? `${w.mag}발 · 예비 ${w.spare}발` : w.mag === 1 ? `한 발씩 · 예비 ${w.mags}발` : `${w.mag}발 × 탄창 ${w.mags}개`;
// 배낭 칸 (하나만 멜 수 있음): 스트라타젬 포드의 반대쪽 면에 달려 옴 · 쓰러지면 그 자리에 떨어짐
//   feeds: 이어지는 지원 무기 · max: 연료 (1칸 = 0.1초) · 탄 수 · 보급 상자 수 · 보급 상자를 챙기면 가득 참 (보급 배낭은 한 칸)
//   unit: 담긴 것 · yaw · h: 등에 멨을 때 모델 방향과 높이 (바깥쪽이 +z)
export const PACKS = {
  fuelpack: { name: '연료통 배낭', short: '연료통', unit: '연료', feeds: 'cremator', max: 600, yaw: -Math.PI / 2, h: 0.56 },
  ammopack: { name: '탄약 배낭', short: '탄약', unit: '탄약', feeds: 'maxigun', max: 3000, yaw: 0, h: 0.56 },
  suppack: { name: '보급 배낭', short: '보급', unit: '보급', feeds: null, max: 2, yaw: 0, h: 0.56 },   // 아무 때나 꺼내 쓰는 보급 상자 2개 (B) · 보급 상자를 하나 챙길 때마다 한 칸 참
};
// 예비 탄창(또는 예비 탄) 수
export const magsLeft = (w, reserve) => w.perShell ? reserve : Math.ceil(reserve / w.mag);

// ───── 경량 · 중량 ─────
//   경량: 재장전하면서 달리기 · 점프 · 다이빙을 할 수 있음 · 중량: 재장전이 끝날 때까지 못 함 (다른 무기로 바꾸면 재장전이 취소되면서 풀림)
//   경량 = 주무기 · 보조무기 · 근접 · 투척 전부 + 비교적 가벼운 지원 무기 몇 가지, 나머지 지원 무기는 중량
const LIGHT_SUPPORT = ['lmg', 'sniper', 'dhe'];
export const isLight = (k) => { const w = WEAPONS[k]; return !w || !w.support || LIGHT_SUPPORT.includes(k); };

// 포탑: 버티는 시간(초) · 탄 · 사거리 · 발사 간격 · 피해(몸 / 머리) · pen: 장갑 관통 · spin: 총열이 다 돌 때까지(초) · shell: 쏘는 것(피해는 그 무기 수치)
export const SENTRY = {
  sentry: { life: 60, ammo: 180, range: 48, every: 0.11, dmg: 24, head: 60, pen: 1 },
  gsentry: { life: 55, ammo: 700, range: 46, every: 0.042, dmg: 17, head: 40, pen: 1, spin: 0.7 },
  rsentry: { life: 75, ammo: 12, range: 70, every: 2.2, pen: 3, shell: 'rocket' },
};

// 주무기: 소총 / 산탄총 / 지정사수소총 중 하나 (로비에서 고름). 슬롯 순서 = 숫자 키 1 ~ 6
//   6번 칸은 근접 무기 (대거 · 마체테 · 메이스)
//   3번 칸은 지원 무기: 저격소총 · 유탄 · 기관총 · 화염방사기 · 로켓 — 강습 작전에서 스트라타젬으로만 받음
export const PRIMARIES = ['rifle', 'shotgun', 'dmr', 'xdmr', 'irifle', 'brifle', 'smg'];
export const SECONDARIES = ['pistol', 'bpistol', 'dualinc', 'mpistol', 'wppistol', 'ashot'];
export const GRENADES = ['grenade', 'frag', 'sticky', 'impact', 'napgren', 'wpgren'];
export const SUPPORT = ['sniper', 'launcher', 'mg', 'minigun', 'flamer', 'rocket', 'crocket', 'stickygl', 'athe', 'lmg', 'dhe', 'cremator', 'maxigun', 'hmg', 'qmsl'];
export const MELEES = ['knife', 'machete', 'mace', 'bstake'];
const LKEY = 'cityfront.loadout', SKEY = 'cityfront.loadout2', GKEY = 'cityfront.loadout3', MKEY = 'cityfront.loadout4';
let primary = 'rifle', secondary = 'pistol', grenade = 'grenade', melee = 'knife';
try { const v = localStorage.getItem(LKEY); if (PRIMARIES.includes(v)) primary = v; } catch (e) {}
try { const v = localStorage.getItem(SKEY); if (SECONDARIES.includes(v)) secondary = v; } catch (e) {}
try { const v = localStorage.getItem(GKEY); if (GRENADES.includes(v)) grenade = v; } catch (e) {}
try { const v = localStorage.getItem(MKEY); if (MELEES.includes(v)) melee = v; } catch (e) {}
export const SLOT_ORDER = [primary, secondary, 'nosupport', grenade, 'flash', melee];
export const loadout = {
  get primary() { return SLOT_ORDER[0]; },
  get secondary() { return SLOT_ORDER[1]; },
  get grenade() { return SLOT_ORDER[3]; },
  get melee() { return SLOT_ORDER[5]; },
  get support() { return SLOT_ORDER[2] === 'nosupport' ? null : SLOT_ORDER[2]; },
  set(p) { if (!PRIMARIES.includes(p)) return; SLOT_ORDER[0] = p; try { localStorage.setItem(LKEY, p); } catch (e) {} },
  setSecondary(p) { if (!SECONDARIES.includes(p)) return; SLOT_ORDER[1] = p; try { localStorage.setItem(SKEY, p); } catch (e) {} },
  setGrenade(g) { if (!GRENADES.includes(g)) return; SLOT_ORDER[3] = g; try { localStorage.setItem(GKEY, g); } catch (e) {} },
  setMelee(m) { if (!MELEES.includes(m)) return; SLOT_ORDER[5] = m; try { localStorage.setItem(MKEY, m); } catch (e) {} },
  // 이번 판만 바꿈 (저장하지 않음): 급습은 무기가 정해져 있음
  fix(p, s) { SLOT_ORDER[0] = p; SLOT_ORDER[1] = s; },
  unfix() { try { const p = localStorage.getItem(LKEY), s = localStorage.getItem(SKEY); if (PRIMARIES.includes(p)) SLOT_ORDER[0] = p; if (SECONDARIES.includes(s)) SLOT_ORDER[1] = s; } catch (e) {} },
  setSupport(k) { SLOT_ORDER[2] = SUPPORT.includes(k) ? k : 'nosupport'; },
};

// 무기가 일으키는 폭발 (main.js explode 가 WEAPONS 다음으로 여기서 찾음)
//   small: 작은 폭발 연출 · burn: 불붙임(초) · vsHeavy: 큰 적(차저 · 기가 워커)과 전차에 주는 피해 배율 · curve: 거리별 감소 곡선
export const BLASTS = {
  xround: { radius: 2.3, damage: 110, pen: 2, small: 0.45 },      // 폭발 DMR 탄
  bpround: { radius: 2.0, damage: 290, pen: 3, small: 0.5 },      // 전술 폭파 권총 탄
  // 폭파 말뚝 기폭: 꽂힌 적 하나에 direct, 그 뒤로 원뿔(cone) · solo: 꽂힌 적은 원뿔 · 폭발 피해를 겹쳐 받지 않음 · push: 불덩이를 앞으로 밀어 그림
  stakejet: { radius: 1.6, damage: 120, pen: 3, small: 0.62, direct: 1400, solo: true, push: 1.5, playerMul: 0, cone: { len: 12, ang: 0.5, damage: 1000, force: 8, jet: true } },
  incend: { radius: 1.3, damage: 55, pen: 1, small: 0.3, burn: 4 },   // 쌍발 소이 권총 탄
  cbomblet: { radius: 3.8, damage: 150, pen: 1, small: 0.55 },    // 집속탄 로켓 자탄
  gunrun: { radius: 2.8, damage: 260, pen: 3, small: 0.35, noLos: 1.2, mute: true },   // 공중 기총 소사 (탄 하나하나): 좁게 · 중장갑 관통
  gatling: { radius: 3.4, damage: 360, pen: 3, small: 0.5, noLos: 1.4, mute: true },   // 공중 개틀링 집중 타격 (탄 하나하나): 기총 소사보다 세게
  clusterb: { radius: 5.2, damage: 210, pen: 1, small: 0.6 },      // 공중 집속탄 (자탄)
  bikeboom: { radius: 3, damage: 45, pen: 1, small: 0.6 },         // 오토바이가 부서질 때
  apmine: { radius: 7, damage: 420, pen: 1, vsHeavy: 0.06 },      // 대인 지뢰: 넓고 강하지만 중장갑엔 거의 안 들어감
  // 공중 백린탄 (Volume 3): 폭발은 작지만 넓은 범위의 적 모두에게 백린 · 잠시 남는 백린 연기 속에 들어온 적에게도 묻음
  wpbomb: { radius: 5, damage: 180, pen: 2, wp: 20, wpR: 11, cloud: 6 },
  // 공중 소이탄: 넓은 폭발 + 불붙임 · 맞은 순간과 직후 2.5초만 (flare) · 장판 없음
  incbomb: { radius: 11, damage: 260, pen: 2, small: 0.9, burn: 7, flare: 2.5 },
  nuke: { radius: 46, damage: 9000, pen: 3, curve: 2.1, noLos: 16, playerMul: 0.022, ownMul: 0.43 },   // 공중 전술핵: 가운데는 기가 워커도 한 방 (팔로 가리면 빈사) · 16m 안은 벽 뒤도 · 나와 우리 차가 받는 피해는 따로 낮춤
};
