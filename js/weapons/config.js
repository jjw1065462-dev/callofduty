// 무기 수치 (밸런스 조정은 여기서)
// 장갑 관통 pen: 0 없음 < 1 경 < 2 일반 < 3 중. 맞힌 곳의 장갑보다 높으면 피해 100%, 같으면 60%, 낮으면 튕김(0)
//   사람 · 좀비 = 장갑 없음, 장갑차 = 경, 전차 = 중 (뒤쪽 엔진 덮개는 일반)
export const ARMOR = ['없음', '경', '일반', '중'];
export const penMul = (pen, armor) => pen > armor ? 1 : pen === armor ? 0.6 : 0;
export const WEAPONS = {
  rifle: {
    pen: 1, slot: 1, name: '돌격소총', short: '소총', kind: 'gun', auto: true, primary: true, stagger: 1,
    rpm: 750, damage: 28, headMul: 2.0, limbMul: 0.8, range: 160,
    mag: 30, reserve: 90, reload: 2.1, reloadEmpty: 2.5,
    hipSpread: 1.9, adsSpread: 0.2, moveSpread: 1.3, bloom: 0.35, bloomMax: 2.5,
    recoilPitch: 0.55, recoilYaw: 0.3, adsFov: 52, adsTime: 0.2, impulse: 2.2, sound: 'rifle',
  },
  pistol: {
    pen: 0, slot: 2, name: '소음 권총', short: '소음권총', kind: 'gun', auto: false, quiet: true, stagger: 1,   // 소음기: 가까운 적만 '의심'
    rpm: 400, damage: 34, headMul: 3.0, limbMul: 0.8, range: 80,
    mag: 12, reserve: 48, reload: 1.4, reloadEmpty: 1.7,
    hipSpread: 2.0, adsSpread: 0.45, moveSpread: 1.2, bloom: 0.7, bloomMax: 2.5,
    recoilPitch: 0.9, recoilYaw: 0.35, adsFov: 63, adsTime: 0.15, impulse: 1.4, sound: 'pistolSup',
  },
  // ─ 주무기 선택지 (로비 '장비'에서 하나 고름) ─
  shotgun: {
    pen: 1, slot: 1, name: '펌프 산탄총', short: '산탄총', kind: 'gun', auto: false, primary: true, stagger: 2,
    pellets: 9, pelletSpread: [3.6, 2.6],   // 산탄 퍼짐(도): 지향 / 정조준
    rpm: 100, damage: 17, headMul: 1.6, limbMul: 0.8, range: 60, falloff: [8, 40, 0.3],
    mag: 7, reserve: 35, perShell: { start: 0.34, per: 0.5, end: 0.32 },
    hipSpread: 0.6, adsSpread: 0.2, moveSpread: 0.6, bloom: 0, bloomMax: 0,
    recoilPitch: 3.4, recoilYaw: 1.0, adsFov: 62, adsTime: 0.22, impulse: 3.5, force: 2.8, sound: 'shotgun',
    cycle: { dur: 0.55, at: 0.15, eject: 'shotgun', sound: 'pump' },
  },
  dmr: {
    pen: 2, slot: 1, name: '지정사수소총', short: 'DMR', kind: 'gun', auto: false, primary: true, stagger: 2,
    rpm: 320, damage: 48, headMul: 2.0, limbMul: 0.8, range: 260,
    mag: 20, reserve: 80, reload: 2.3, reloadEmpty: 2.75,
    hipSpread: 2.6, adsSpread: 0.03, moveSpread: 1.6, bloom: 0.5, bloomMax: 2.2,
    recoilPitch: 1.5, recoilYaw: 0.45, adsFov: 22, adsTime: 0.26, impulse: 3, force: 3, sound: 'dmr', scope: 'dmr', shell: 'dmr',
  },
  sniper: {
    pen: 2, slot: 3, name: '저격소총', short: '저격', kind: 'gun', auto: false,
    rpm: 55, damage: 140, support: true, stagger: 4, headMul: 2.0, limbMul: 0.9, range: 420,
    mag: 5, reserve: 25, reload: 2.7, reloadEmpty: 3.6,
    hipSpread: 5, adsSpread: 0, moveSpread: 3, bloom: 0, bloomMax: 0,
    recoilPitch: 4.5, recoilYaw: 1.1, adsFov: 9, adsTime: 0.32, impulse: 6, force: 4.5, sound: 'sniper', scope: 'sniper', pierce: 2,
    cycle: { dur: 1.0, at: 0.42, eject: 'sniper', sound: 'bolt', unscope: true },
  },
  // ─ 지원 무기 (강습 작전에서 스트라타젬으로만 받음 · 3번 칸) ─
  launcher: {
    pen: 2, slot: 3, name: '유탄발사기', short: '유탄', kind: 'gun', auto: false, support: true, stagger: 4,
    rpm: 75, proj: { speed: 46, arm: 5 }, radius: 6.5, damage: 170, range: 300,
    mag: 4, reserve: 12, perShell: { start: 0.4, per: 0.66, end: 0.36 },
    hipSpread: 1.2, adsSpread: 0.3, moveSpread: 1.2, bloom: 0, bloomMax: 0,
    recoilPitch: 4.2, recoilYaw: 1.2, adsFov: 58, adsTime: 0.25, impulse: 0, sound: 'launcher',
    cycle: { dur: 0.75, at: 0.2, eject: null, sound: 'pump' },
  },
  mg: {
    pen: 2, slot: 3, name: '기관총', short: '기관총', kind: 'gun', auto: true, support: true, stagger: 3,
    rpm: 780, damage: 34, headMul: 2.0, limbMul: 0.85, range: 200,
    mag: 100, reserve: 300, reload: 5.0, reloadEmpty: 5.6,
    hipSpread: 2.8, adsSpread: 0.35, moveSpread: 2.2, bloom: 0.22, bloomMax: 3.2,
    recoilPitch: 0.8, recoilYaw: 0.5, adsFov: 50, adsTime: 0.36, impulse: 3, force: 2.8, sound: 'mg', shell: 'dmr', heavy: 0.86,
  },
  // 미니건: 누르면 0.5초 동안 총열이 돌며 예열한 뒤 발사, 쏘는 동안 계속 돎 (떼면 천천히 멈춤)
  minigun: {
    pen: 1, slot: 3, name: '미니건', short: '미니건', kind: 'gun', auto: true, support: true, stagger: 2, spin: 0.5,
    rpm: 1800, damage: 24, headMul: 1.8, limbMul: 0.85, range: 180,
    mag: 500, reserve: 1000, reload: 6.0, reloadEmpty: 6.0,
    hipSpread: 3.2, adsSpread: 1.1, moveSpread: 2.0, bloom: 0.04, bloomMax: 1.2,
    recoilPitch: 0.22, recoilYaw: 0.35, adsFov: 58, adsTime: 0.42, impulse: 2, force: 2.2, sound: 'minigun', shell: 'dmr', heavy: 0.74,
  },
  flamer: {
    pen: 0, slot: 3, name: '화염방사기', short: '화염', kind: 'gun', auto: true, support: true, stagger: 0, flame: { range: 13, cone: 0.2, burn: 4 },
    rpm: 600, damage: 9, headMul: 1, limbMul: 1, range: 13,     // 탄 = 연료 1칸 (0.1초)
    mag: 120, reserve: 240, reload: 3.2, reloadEmpty: 3.2,
    hipSpread: 0, adsSpread: 0, moveSpread: 0, bloom: 0, bloomMax: 0,
    recoilPitch: 0.04, recoilYaw: 0.05, adsFov: 64, adsTime: 0.25, impulse: 0, sound: 'flamer', quietShot: true, heavy: 0.9,
  },
  rocket: {
    pen: 3, slot: 3, name: '로켓발사기', short: '로켓', kind: 'gun', auto: false, support: true, stagger: 5,
    rpm: 40, proj: { speed: 78, arm: 3, g: 0.1, rocket: true }, radius: 5.5, damage: 520, range: 400,
    mag: 1, reserve: 5, reload: 3.4, reloadEmpty: 3.4,
    hipSpread: 1.6, adsSpread: 0.12, moveSpread: 1.4, bloom: 0, bloomMax: 0,
    recoilPitch: 3.0, recoilYaw: 0.8, adsFov: 40, adsTime: 0.34, impulse: 0, sound: 'rocket', heavy: 0.84,
  },
  // 빈 지원 무기 칸 (스트라타젬으로 받기 전)
  nosupport: { slot: 3, name: '지원 무기 없음', short: '지원', kind: 'none' },
  grenade: {
    pen: 2, slot: 3, name: '세열 수류탄', short: '수류탄', kind: 'throw', count: 6, max: 6,   // 모든 대원 6개
    fuse: 3.0, radius: 7.5, damage: 160, speed: 17,
  },
  flash: {
    pen: 0, slot: 4, name: '섬광탄', short: '섬광탄', kind: 'throw', count: 1, max: 2,
    fuse: 1.6, radius: 14, stun: 4, speed: 17,
  },
  knife: {
    pen: 0, slot: 5, name: '전투 대거', short: '대거', kind: 'melee',
    damage: 45, reach: 2.1, rate: 0.55,   // 뒤에서 / 눈치채지 못한 적은 한 번에
  },
};
// 주무기: 소총 / 산탄총 / 지정사수소총 중 하나 (로비에서 고름). 슬롯 순서 = 숫자 키 1 ~ 6
//   3번 칸은 지원 무기: 저격소총 · 유탄 · 기관총 · 화염방사기 · 로켓 — 강습 작전에서 스트라타젬으로만 받음
export const PRIMARIES = ['rifle', 'shotgun', 'dmr'];
export const SUPPORT = ['sniper', 'launcher', 'mg', 'minigun', 'flamer', 'rocket'];
const LKEY = 'cityfront.loadout';
let primary = 'rifle';
try { const v = localStorage.getItem(LKEY); if (PRIMARIES.includes(v)) primary = v; } catch (e) {}
export const SLOT_ORDER = [primary, 'pistol', 'nosupport', 'grenade', 'flash', 'knife'];
export const loadout = {
  get primary() { return SLOT_ORDER[0]; },
  get support() { return SLOT_ORDER[2] === 'nosupport' ? null : SLOT_ORDER[2]; },
  set(p) { if (!PRIMARIES.includes(p)) return; SLOT_ORDER[0] = p; try { localStorage.setItem(LKEY, p); } catch (e) {} },
  setSupport(k) { SLOT_ORDER[2] = SUPPORT.includes(k) ? k : 'nosupport'; },
};
