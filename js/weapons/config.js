// 무기 수치 (밸런스 조정은 여기서)
export const WEAPONS = {
  rifle: {
    slot: 1, name: '돌격소총', short: '소총', kind: 'gun', auto: true,
    rpm: 750, damage: 28, headMul: 2.0, limbMul: 0.8, range: 160,
    mag: 30, reserve: 90, reload: 2.1, reloadEmpty: 2.5,
    hipSpread: 1.9, adsSpread: 0.2, moveSpread: 1.3, bloom: 0.35, bloomMax: 2.5,
    recoilPitch: 0.55, recoilYaw: 0.3, adsFov: 52, adsTime: 0.2, impulse: 2.2, sound: 'rifle',
  },
  pistol: {
    slot: 2, name: '권총', short: '권총', kind: 'gun', auto: false,
    rpm: 420, damage: 34, headMul: 1.8, limbMul: 0.8, range: 90,
    mag: 12, reserve: 48, reload: 1.4, reloadEmpty: 1.7,
    hipSpread: 2.0, adsSpread: 0.45, moveSpread: 1.2, bloom: 0.7, bloomMax: 2.5,
    recoilPitch: 1.1, recoilYaw: 0.4, adsFov: 63, adsTime: 0.14, impulse: 1.5, sound: 'pistol',
  },
  grenade: {
    slot: 3, name: '세열 수류탄', short: '수류탄', kind: 'throw', count: 2, max: 3,
    fuse: 3.0, radius: 7.5, damage: 160, speed: 17,
  },
  flash: {
    slot: 4, name: '섬광탄', short: '섬광탄', kind: 'throw', count: 1, max: 2,
    fuse: 1.6, radius: 14, stun: 4, speed: 17,
  },
};
export const SLOT_ORDER = ['rifle', 'pistol', 'grenade', 'flash'];
