// 급습 튜토리얼 전용 훈련 건물 (맵 목록에는 안 나옴): 방 다섯 개가 한 줄 — 남쪽 문으로 들어가 북쪽으로
//   ① 천천히 열 문 → ② 바로 열 문 → ③ 잠긴 문(램) → ④ 민간인 방 → ⑤ 용의자 방 → ⑥ 용의자 방. 단계는 js/modes/tutRaid.js
const x0 = -4.6, x1 = 4.6, z0 = -22, z1 = 18, FH = 3.2, PI = Math.PI;
export const DOOR_Z = [z1, 12, 6, -2, -11];          // 문이 있는 벽 (남 → 북)
export const DOOR_X = [0, 1.6, -1.6, 2, -2];         // 문 가운데
const W = 1.0;

export default {
  cfg: { x0, x1, z0, z1, FH, floors: [0], roof: FH, g: 0, bound: 46, fl: ['1층'], stairs: [], inner: [[x0, x1, z0, z1]], dry: [[x0, x1, z0, z1]], yardLabel: '훈련장', people: { sus: [3, 3], civ: [0, 0] }, planPad: [6, 6, 6, 6] },
  sets: ['store', 'work', 'out', 'more'],
  town: { set: 'town', lot: false, N: 'whA whB', S: 'whB whC barn', W: 'whA', E: 'whB', gap: 8, d: 18, cars: null, trees: ['pine', 'oak'] },
  lamp: 'panel', lampColor: 0xfff0d8,
  doors: { wood: ['teal'], metal: ['steelG'], numbers: false },
  mats: ({ PB, FL }) => ({
    wallP: PB('white_plaster_02', 0.5, 0xf4f0e6), ply: PB('laminate_floor_03', 0.42, 0xffecc8), out: PB('corrugated_iron_02', 0.35, 0x9aa3a8), floorC: PB('concrete_floor_worn_001', 0.4, 0xb4b0a6), ceil: FL(0xc9c7bf, 0.95), stripe: FL(0xe0a81e, 0.75), dark: FL(0x2b3034, 0.7), mat: FL(0x31506e, 0.95),
  }),
  build(B) {
    const { MT, wall, slab, slab2, box, room, F, boxes, at, WH, lamp } = B, all = [[x0, x1, z0, z1]], IT = 0.16;
    slab(0, all, null, MT.floorC, MT.slabC, { gT: 'f0', gB: 'f0' }); slab(FH, all, null, MT.roofTop, MT.ceil, { gT: 'out', gB: 'f0' });
    at(0);
    const D = (i, o) => [DOOR_X[i] - x0 - W / 2, DOOR_X[i] - x0 + W / 2, 'door', { style: 'panel', lock: 0, ...o }], da = [MT.ply, MT.ply, 1.05], O = { gN: 'f0', gP: 'out', gm: 'out', dado: [MT.ply, null, 1.05] }, O2 = { gN: 'out', gP: 'f0', dado: [null, MT.ply, 1.05] };
    wall(x0, z1, x1, z1, 0, FH, 0.24, [MT.wallP, MT.out], [D(0, { mat: 'metal', ext: true, style: null })], O);
    wall(x0, z0, x1, z0, 0, FH, 0.24, [MT.out, MT.wallP], [], O2); wall(x0, z0, x0, z1, 0, FH, 0.24, [MT.out, MT.wallP], [], O2); wall(x1, z0, x1, z1, 0, FH, 0.24, [MT.wallP, MT.out], [], O);
    for (let i = 1; i < 5; i++) wall(x0, DOOR_Z[i], x1, DOOR_Z[i], 0, WH, IT, MT.wallP, [D(i, { lock: i === 2 ? 1 : 0 })], { dado: da });
    ['1번 방', '2번 방', '민간인 방', '용의자 방 1', '용의자 방 2'].forEach((n, i) => room(n, 0, x0, x1, DOOR_Z[i + 1] ?? z0, DOOR_Z[i], { n: i < 2 ? 1 : 2, dark: 0, power: 0.75, dist: 8 }));
    // 바닥 노란 띠: 문 앞 · 길
    for (let i = 0; i < 5; i++) { const x = DOOR_X[i], z = DOOR_Z[i]; if (i) slab2(x - 0.62, x + 0.62, z + 0.16, z + 0.28, 0, 0.006, MT.stripe); if (i < 4) slab2(x - 0.62, x + 0.62, z - 0.3, z - 0.18, 0, 0.006, MT.stripe); }
    slab2(x0 + 0.12, x0 + 0.2, z0 + 0.12, z1 - 0.12, 0, 0.006, MT.stripe); slab2(x1 - 0.2, x1 - 0.12, z0 + 0.12, z1 - 0.12, 0, 0.006, MT.stripe);
    // 소품: 가림막 · 상자 (길은 비워 둠)
    boxes(-3.9, 13, 3, 0.1); boxes(-3.4, 12.7, 2, 0.4); F('store/crate', 3.7, 17, 0); F('store/barrel', 3.9, 6.8, 0); F('store/barrel', 3.3, 6.7, 1); F('store/cart', -3.6, 10.6, 0.3);
    F('store/shelf', -4.1, 1.5, PI / 2); F('store/crate2', 3.8, 4.6, 0.2); slab2(-0.9, 1.9, -0.9, 1.6, 0, 0.03, MT.mat);
    box(3.4, 0.62, -5.4, 2.2, 1.24, 0.12, MT.ply); box(3.4, 1.26, -5.4, 2.24, 0.05, 0.2, MT.dark); F('store/crate', -3.9, -9.9, 0); boxes(-3.2, -10.1, 2, 0.2);
    box(2.6, 0.62, -15, 2.6, 1.24, 0.12, MT.ply); box(2.6, 1.26, -15, 2.64, 0.05, 0.2, MT.dark); box(-3.2, 0.62, -17.4, 2.4, 1.24, 0.12, MT.ply); box(-3.2, 1.26, -17.4, 2.44, 0.05, 0.2, MT.dark); F('store/crate', 3.9, -20.9, 0); F('store/crate2', 3.0, -21, 0.3); F('store/barrel', -4, -21.2, 0);
    // 벽 안내판
    const sg = (x, y, z, ry, text, w = 2.2, hex = '#ffc24a') => B.signs.push({ x, y, z, ry, n: [Math.sin(ry), Math.cos(ry)], text, hex, w, h: w * 0.16 });
    sg(0, 2.72, z1 + 0.16, 0, 'TF-09 TRAINING', 2.6); sg(DOOR_X[1], 2.5, 12.12, 0, 'ROOM 2', 1.3); sg(DOOR_X[2], 2.5, 6.12, 0, 'ROOM 3 LOCKED', 2.1, '#ff6a4e'); sg(DOOR_X[3], 2.5, -1.88, 0, 'ROOM 4', 1.3); sg(DOOR_X[4], 2.5, -10.88, 0, 'ROOM 5', 1.3);
    at('out'); lamp(0, 2.9, z1 + 0.8, { power: 0.7, dist: 9, ty: 0 }); box(0, 2.96, z1 + 0.3, 0.7, 0.06, 0.3, MT.lampOn, false);
    B.band(x0 - 0.12, x1 + 0.12, z0 - 0.12, z1 + 0.12, 0, 0.4, 0.04, MT.dark); B.parapet(x0, x1, z0, z1, FH, 0.3, MT.out);
    B.yard({ holes: [all[0]], pave: [[-3, 3, z1, z1 + 9]], paveH: 0.05 });
    F('store/crate', -3.2, z1 + 1.1, 0.1); F('store/barrel', 3.2, z1 + 0.9, 0); for (const s of [-1, 1]) F('x:parkstop', s * 6, z1 + 7, 0, { c: false });
    B.footprints.push({ x: 0, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, rot: 0, c: '#5f656b' });
    return { marks: [], entries: [{ id: 'door', name: '훈련장 입구', x: 0, z: z1 + 3.6, yaw: 0, dx: 0, dz: z1, desc: '' }] };
  },
};
