// 급습 훈련장 (맵 목록에는 안 나옴): TF-09 CQB TRAINING FACILITY
//   본관 = 장비실 → 실내 사격장 → 엄폐 훈련실 → 암실 → 문 훈련 세 칸 → 섬광탄 방 → 상황 훈련 세 칸 → 브리핑실 · 의무실
//   별관 = 지붕 없는 킬하우스 (최종 시험, 마당 건너 서쪽). 단계 · 표적 · 셔터는 js/modes/tutRaid.js
const X0 = -14, X1 = 14, Z0 = -20, ZE = -12, Z1 = 28, FH = 3.2, PI = Math.PI, HP = PI / 2, W = 1.0;
const KH = { x0: -40, x1: -20, z0: 8, z1: 28, h: 2.6, a: 19, b: 16 };   // 별관: a · b = 가운데 통로 남 · 북 벽
// 자리표 (단계에서 같이 씀). 문: [x, z, 어느 축 벽인지]
export const PT = {
  start: [9.2, 26.4], bench: [7.4, 23.2], locker: [13.2, 24.4],
  shut: { range: [6, 20, 'x'], bar: [4, 17, 'z'], dark: [2, 8, 'x'] },
  door: [[-2, -2, 'x'], [2, -7, 'x'], [-2, -12, 'x'], [-4, -16, 'z'], [-7, -10, 'x'], [-11, -2, 'x'], [-7, 7, 'x'], [-6, 20, 'x'], [-14, 24.4, 'z'], [KH.x1, 24, 'z'], [KH.x1, 12, 'z']],
  range: { line: 13.4, stand: [7.75, 15], lanes: [5.45, 7.75, 10.05, 12.35], tgt: [[7.75, 5.2], [5.45, -0.6], [10.05, -6.4]], mov: [1.8, 5.2, 12.6] },
  bar: { z: 13.6, L: [-0.92, 14.55], R: [0.92, 14.55], C: [0, 14.75], tL: [-1.62, 9.1], tR: [1.62, 9.1], tC: [0, 9.1] },
  dark: { foe: [[-3.45, 7.1, HP], [3.45, 3.9, -HP], [-3.45, -0.2, HP]], civ: [[-3.45, 5.5, HP], [3.45, 2.2, -HP]] },
  flash: [-11.4, -14.2], civ: [-11.2, -4.4], sus: [-6.4, 4.4], sus2: [-11.2, 16.6], board: [3.86, 24], med: [-12.6, 21.6],
  kill: { x0: KH.x0, x1: KH.x1, z0: KH.z0, z1: KH.z1, in: [-16.4, 24],
    // 시험 때 사람이 설 수 있는 자리 (방마다): [방, x, z]
    spots: [['거실', -28.6, 20.4], ['거실', -28.4, 26.6], ['거실', -22.2, 20.6], ['주방', -38.4, 20.6], ['주방', -34, 26.4], ['주방', -31.4, 21], ['통로', -38.8, 17.5], ['통로', -29.6, 17.6], ['침실', -38.8, 9.4], ['침실', -33.2, 9.6], ['사무실', -30.8, 9.4], ['사무실', -27.2, 9.6], ['창고', -24.8, 9.4], ['창고', -24.6, 14.6]] },
};

export default {
  cfg: { x0: KH.x0, x1: X1, z0: Z0, z1: Z1, FH, floors: [0], roof: FH, g: 0, bound: 46, fl: ['1층'], stairs: [], inner: [[X0, X1, ZE, Z1], [X0, 4, Z0, ZE]], dry: [[X0, X1, ZE, Z1], [X0, 4, Z0, ZE]], yardLabel: '훈련장', people: { sus: [5, 5], civ: [2, 2] }, plain: 3, planPad: [6, 6, 6, 6] },
  sets: ['store', 'work', 'out', 'more', 'office', 'edu'],
  town: { set: 'town', lot: false, N: 'whA whB', S: 'whB whC barn', W: 'whA', E: 'whB', gap: 8, d: 18, cars: null, trees: ['pine', 'oak'] },
  lamp: 'panel', lampColor: 0xfff8ec,
  doors: { wood: ['teal'], metal: ['steelG'], numbers: false },
  mats: ({ PB, FL }) => ({
    wallP: PB('plastered_wall', 0.5, 0xfffaf0), block: PB('plastered_wall_04', 0.5, 0xffffff), brick: PB('painted_worn_brick', 0.45, 0xf4f6f2), ply: PB('laminate_floor_03', 0.42, 0xffecc8), plyR: PB('laminate_floor_03', 0.3, 0xe8cf9c), out: PB('corrugated_iron_02', 0.35, 0x9aa3a8), floorC: PB('concrete_floor_worn_001', 0.4, 0xd2d0ca), carpet: PB('carpet_grey', 0.5, 0x8d97a0),
    ceil: PB('ceiling_tile', 0.83, 0xffffff), stripe: FL(0xe0a81e, 0.75), red: FL(0x9c2f22, 0.7), dark: FL(0x2b3034, 0.7), foam: FL(0x454b50, 0.98), mat: FL(0x3c4247, 0.98), band: FL(0x39434c, 0.7), orange: FL(0xd9731a, 0.7), rubber: FL(0x191b1d, 0.98), wood: FL(0x8a6a42, 0.85), ink: FL(0x1b1d1f, 0.9), stl: FL(0x4a5055, 0.45, 0.6), cloth: FL(0x55606a, 0.95), blue: FL(0x3b5f86, 0.8),
  }),
  build(B) {
    const { MT, wall, slab, slab2, box, room, F, boxes, at, WH, lamp } = B, IT = 0.16, main = [[X0, X1, ZE, Z1], [X0, 4, Z0, ZE]], N = { c: false };
    slab(0, [...main, [KH.x0, KH.x1, KH.z0, KH.z1]], null, MT.floorC, MT.slabC, { gT: 'f0', gB: 'f0' }); slab(FH, main, null, MT.roofTop, MT.ceil, { gT: 'out', gB: 'f0' });
    at(0);
    const da = [MT.band, MT.band, 1.0, MT.orange], D = (a, c, o) => [c - a - W / 2, c - a + W / 2, 'door', { style: 'panel', lock: 0, ...o }], G = (a, c, w = 1.5) => [c - a - w / 2, c - a + w / 2, 'gap'], P = PT.door, S = PT.shut;
    // ───── 바깥벽 ─────
    const O = { gN: 'f0', gP: 'out', gm: 'out', dado: [MT.band, null, 1.0, MT.orange] }, O2 = { gN: 'out', gP: 'f0', dado: [null, MT.band, 1.0, MT.orange] }, bO = [MT.block, MT.out], bO2 = [MT.out, MT.block];
    wall(X0, Z1, X1, Z1, 0, FH, 0.24, bO, [], O); wall(X1, ZE, X1, Z1, 0, FH, 0.24, bO, [], O); wall(4, ZE, X1, ZE, 0, FH, 0.24, bO2, [], O2); wall(4, Z0, 4, ZE, 0, FH, 0.24, bO, [], O); wall(X0, Z0, 4, Z0, 0, FH, 0.24, bO2, [], O2);
    wall(X0, Z0, X0, Z1, 0, FH, 0.24, bO2, [D(Z0, P[8][1], { mat: 'metal', ext: true, style: null })], O2);
    // ───── 안쪽 벽 ─────
    const w = (ax, az, bx, bz, ops = [], m = MT.block, o = {}) => wall(ax, az, bx, bz, 0, WH, IT, m, ops, { dado: da, ...o });
    w(4, 20, X1, 20, [G(4, S.range[0])], [MT.brick, MT.block]); w(4, ZE, 4, Z1, [G(ZE, S.bar[1])], [MT.block, MT.brick]); w(-4, Z0, -4, 20, [D(Z0, P[3][1])]);
    w(X0, 20, 4, 20, [D(X0, P[7][0], { style: 'vision' })]);
    w(-4, 8, 4, 8, [G(-4, S.dark[0])]); w(-4, P[0][1], 4, P[0][1], [D(-4, P[0][0])], MT.wallP); w(-4, P[1][1], 4, P[1][1], [D(-4, P[1][0])], MT.wallP); w(-4, P[2][1], 4, P[2][1], [D(-4, P[2][0], { lock: 1 })], MT.wallP);
    w(X0, P[4][1], -4, P[4][1], [D(X0, P[4][0])], MT.wallP); w(X0, P[5][1], -4, P[5][1], [D(X0, P[5][0])], MT.wallP); w(X0, P[6][1], -4, P[6][1], [D(X0, P[6][0])], MT.wallP);
    // ───── 방 ─────
    const R = (n, a, b, c, d, o = {}) => room(n, 0, a, b, c, d, { dark: 0, lit: true, power: 1.15, dist: 10, ...o });
    R('장비실', 4, X1, 20, Z1, { n: 3 }); R('사격장', 4, X1, ZE, 20, { n: 5, power: 1.1, dist: 11 }); R('엄폐 훈련실', -4, 4, 8, 20, { n: 2 }); R('암실', -4, 4, P[0][1], 8, { n: 0 });
    R('문 훈련 1', -4, 4, P[1][1], P[0][1], { n: 1 }); R('문 훈련 2', -4, 4, P[2][1], P[1][1], { n: 1 }); R('문 훈련 3', -4, 4, Z0, P[2][1], { n: 1 }); R('섬광탄 방', X0, -4, Z0, P[4][1], { n: 2 });
    R('상황 훈련 1', X0, -4, P[4][1], P[5][1], { n: 2 }); R('상황 훈련 2', X0, -4, P[5][1], P[6][1], { n: 2 }); R('상황 훈련 3', X0, -4, P[6][1], 20, { n: 2 }); R('브리핑실', X0, 4, 20, Z1, { n: 3 });
    // 바닥 노란 띠: 문 · 셔터 앞
    const mark = (x, z, ax, half = 0.62) => { for (const s of [-1, 1]) if (ax === 'x') slab2(x - half, x + half, z + s * 0.26 - 0.05, z + s * 0.26 + 0.05, 0, 0.006, MT.stripe); else slab2(x + s * 0.26 - 0.05, x + s * 0.26 + 0.05, z - half, z + half, 0, 0.006, MT.stripe); };
    P.slice(0, 8).forEach(p => mark(...p)); for (const k in S) mark(...S[k], 0.8);
    const sg = (x, y, z, ry, text, w = 2.2, hex = '#ffc24a') => B.signs.push({ x, y, z, ry, n: [Math.sin(ry), Math.cos(ry)], text, hex, w, h: w * 0.16 });

    // ───── 장비실: 총기 작업대 · 사물함 · 긴 의자 ─────
    { const [bx, bz] = PT.bench; box(bx, 0.88, bz, 3.0, 0.06, 0.95, MT.wood); box(bx, 0.42, bz, 2.8, 0.8, 0.75, MT.dark); box(bx, 0.915, bz, 2.7, 0.012, 0.75, MT.rubber, false);
      for (let i = 0; i < 6; i++) F('x:locker', X1 - 0.4, 27.2 - i * 1.22 - (i > 1 ? 0.0 : 0), -HP); F('x:mtable', 10.4, 21, 0); F('work/cork', 11.6, 20.12, 0, { y: 1.5, c: false }); F('office/clock', 8.6, 20.1, 0, { y: 2.35, c: false });
      slab2(9.6, 12, 26.9, 27.3, 0.4, 0.46, MT.wood, true); for (const x of [9.8, 11.8]) box(x, 0.2, 27.1, 0.08, 0.4, 0.34, MT.stl);
      F('store/shelf', 4.4, 26, HP); F('store/mcrate', 4.7, 21.4, 0.2); F('store/mcrate', 4.7, 21.4, 0.05, { y: 0.35, c: false }); F('store/crate2', 5.2, 27.3, 0); boxes(4.6, 23.9, 3, 0.1);
      // 벽 총걸이
      box(8.4, 1.5, Z1 - 0.18, 3.4, 1.2, 0.05, MT.ply, false); for (const y of [1.15, 1.75]) box(8.4, y, Z1 - 0.24, 3.2, 0.04, 0.1, MT.dark, false);
      slab2(4.6, 13, 20.5, 27.6, 0, 0.004, MT.mat); sg(9.4, 2.62, 20.1, 0, 'ARMORY', 1.5); sg(S.range[0], 2.5, 20.1, 0, 'LIVE FIRE RANGE', 2.0, '#ff6a4e'); }

    // ───── 실내 사격장: 사로 칸막이 · 탄받이 · 천장 가림판 · 거리 표시 ─────
    { const z = PT.range.line, L = PT.range.lanes;
      for (const x of [4.3, 6.6, 8.9, 11.2, 13.5]) { box(x, 1.08, z + 0.75, 0.08, 2.16, 1.9, MT.dark); box(x, 1.2, z + 0.75, 0.1, 1.5, 1.6, MT.foam, false); box(x, 2.18, z + 0.75, 0.12, 0.05, 1.96, MT.stripe, false); }
      box(9, 0.98, z - 0.02, 10, 0.06, 0.5, MT.wood); box(9, 0.47, z - 0.05, 10, 0.94, 0.34, MT.dark); box(9, 1.018, z - 0.02, 9.9, 0.012, 0.42, MT.rubber, false);
      L.forEach((x) => { box(x, 2.45, z + 0.9, 0.5, 0.34, 0.05, MT.ink, false); for (const s of [-1, 1]) slab2(x + s * 0.95 - 0.02, x + s * 0.95 + 0.02, ZE + 2.2, z - 0.5, 0, 0.004, MT.stripe); });
      slab2(4.2, 13.8, z + 1.95, z + 2.05, 0, 0.006, MT.red);
      for (const q of [9.2, 3.6, -2, -7.4]) { box(9, 2.72, q, 9.7, 0.46, 0.1, MT.foam, false); box(9, 2.47, q + 0.005, 9.7, 0.05, 0.12, MT.stripe, false); }
      for (const x of [4.14, X1 - 0.17]) for (let q = ZE + 2; q < z - 1; q += 2.4) box(x, 1.45, q + 1.1, 0.08, 2.1, 2.2, MT.foam, false);
      for (let i = 0; i < 7; i++) slab2(4.1, X1 - 0.13, ZE + 0.12, ZE + 0.12 + (7 - i) * 0.3, i * 0.4, (i + 1) * 0.4, i % 2 ? MT.rubber : MT.foam, true);
      for (const [q, t] of [[5.2, '8 M'], [-0.6, '14 M'], [-6.4, '20 M']]) sg(4.2, 1.9, q, HP, t, 0.9);
      const M = PT.range.mov; box((M[1] + M[2]) / 2, 0.05, M[0], M[2] - M[1] + 1, 0.1, 0.12, MT.stl); for (const x of [M[1] - 0.4, M[2] + 0.4]) box(x, 0.12, M[0], 0.24, 0.24, 0.3, MT.stripe);
      F('x:steelT', 12.6, 19.2, 0); F('x:bin', 11.2, 19.5, 0); F('store/rack', 9.6, 19.4, PI, N); F('office/clock', 9, 19.88, PI, { y: 2.4, c: false }); }

    // ───── 엄폐 훈련실: 합판 방호벽 (좌우 틈 · 가운데 낮은 구멍) ─────
    { const z = PT.bar.z, h = 2.3, T = 0.1, pl = (a, b, y0, y1, m = MT.ply) => slab2(a, b, z - T / 2, z + T / 2, y0, y1, m, true);
      pl(-3.92, -2.4, 0, h); pl(2.4, 3.92, 0, h); pl(-1.2, -0.42, 0, h); pl(0.42, 1.2, 0, h); pl(-0.42, 0.42, 0, 0.72); pl(-0.42, 0.42, 1.2, h);
      for (const x of [-2.44, -1.16, 1.16, 2.44]) box(x, h / 2, z, 0.09, h, 0.13, MT.wood); for (const y of [0.72, 1.2]) box(0, y, z, 0.86, 0.05, 0.13, MT.red, false); box(0, h + 0.03, z, 2.5, 0.07, 0.14, MT.wood, false);
      for (const s of [-1, 1]) { box(s * 1.16, 1.4, z + 0.066, 0.05, 1.5, 0.012, MT.red, false); box(s * 1.8, 0.004, 14.6, 0.05, 0.008, 1.2, MT.stripe, false); }
      for (const [x, q] of [PT.bar.L, PT.bar.R, PT.bar.C]) for (const s of [-1, 1]) box(x + s * 0.13, 0.005, q, 0.1, 0.008, 0.27, MT.stripe, false);   // 발 자리
      slab2(-3.9, 3.9, 8.14, 8.44, 0, 2.4, MT.foam, false); F('x:sbag', -3.0, 17.6, HP); F('store/barrel', -3.5, 19.4, 0); F('store/crate', 3.4, 14.4, 0); boxes(-3.5, 15.2, 2, 0.3); sg(0, 2.62, 13.7, 0, 'COVER DRILL', 1.8); sg(S.dark[0], 2.5, 8.55, 0, 'LOW LIGHT', 1.3, '#ff6a4e'); }

    // ───── 암실: ㄹ 자 칸막이 (불 없음) ─────
    { const q = (a, b, z) => { slab2(a, b, z - 0.06, z + 0.06, 0, WH, MT.ply, true); }; q(-1.6, 3.92, 4.7); q(-3.92, 1.6, 1.4); F('store/crate', 0.4, 7.4, 0.2); F('store/barrel', -1.0, 2.0, 0); F('x:palletE', 2.9, 0.2, 0.3); }

    // ───── 문 훈련 세 칸 ─────
    F('store/crate2', 3.3, -2.7, 0); F('store/barrel', 3.5, -6.4, 0); boxes(-3.5, -6.3, 2, 0.2); F('store/shelf', -3.6, -9.6, HP); F('store/cart', 3.2, -11.2, 0.3); F('store/crate', -3.5, -7.6, 0); slab2(-3.2, -0.8, -14.6, -12.6, 0, 0.03, MT.mat); F('store/barrel', 3.4, -19.3, 0); F('store/barrel', 2.8, -19.4, 1); F('x:pallet', 2.9, -13.2, 0);
    sg(P[0][0], 2.5, -1.9, 0, 'DOOR 1  SLOW', 1.7); sg(P[1][0], 2.5, -6.9, 0, 'DOOR 2  FAST', 1.7); sg(P[2][0], 2.5, -11.9, 0, 'DOOR 3  LOCKED', 1.9, '#ff6a4e'); sg(-3.9, 2.5, P[3][1], HP, 'FLASHBANG', 1.5, '#ff6a4e');

    // ───── 섬광탄 방 · 상황 훈련 (합판 엄폐물 · 가구) ─────
    const low = (x, z, w, ry = 0) => { if (ry) { box(x, 0.6, z, 0.12, 1.2, w, MT.ply); box(x, 1.21, z, 0.2, 0.05, w + 0.04, MT.dark, false); } else { box(x, 0.6, z, w, 1.2, 0.12, MT.ply); box(x, 1.21, z, w + 0.04, 0.05, 0.2, MT.dark, false); } };
    low(-9.2, -17.6, 2.2, 1); low(-9.9, -12.2, 2); F('office/couch', -12.9, -17.6, HP); F('x:mtable', -12.4, -11, 0); F('store/crate', -4.7, -19.2, 0); F('office/plant', -13.4, -19.4, 0);
    F('x:kitchen', -12.4, -9.5, 0); F('x:fridge', -10.8, -9.6, 0); F('office/ctable', -11.4, -7.5, 0.1); F('office/schair', -12.5, -7.2, HP); F('office/couch', -5.0, -4.2, -HP); low(-7.4, -4.6, 1.8, 1);
    F('office/desk', -12.6, 2.2, HP, { s: 0.8, sy: 0.93 }); F('x:ochair', -11.8, 2.3, -HP); F('x:file', -13.5, 4.4, HP); F('x:file', -13.5, 5.0, HP); low(-8.8, 1.8, 2.2); F('store/shelf', -4.5, 1.2, -HP); F('store/crate', -13.2, 6.2, 0);
    low(-8.4, 10.6, 2.4); low(-11.6, 13.2, 2.2); low(-6, 14.2, 1.8, 1); F('x:pallet', -13, 9, 0); F('store/crate', -4.8, 8.4, 0.1); F('x:palletS', -4.9, 18.6, 0); F('store/barrel', -13.4, 19.3, 0);
    sg(P[4][0], 2.5, -10.1, PI, 'SCENARIO 1', 1.4); sg(P[5][0], 2.5, -2.1, PI, 'SCENARIO 2', 1.4); sg(P[6][0], 2.5, 6.9, PI, 'SCENARIO 3', 1.4); sg(P[7][0], 2.5, 19.9, PI, 'BRIEFING', 1.3);

    // ───── 브리핑실 (의자 · 상황판) · 의무실 구석 ─────
    slab2(-9.6, 3.8, 20.3, 27.8, 0, 0.01, MT.carpet); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) F('office/schair', -0.6 - r * 1.5, 22.2 + i * 1.15, HP, N);
    box(PT.board[0] + 0.02, 1.62, PT.board[1], 0.05, 1.96, 3.5, MT.dark, false); F('edu/lectern', 2.9, 26.8, -HP); F('x:mtable', -6.8, 27.2, 0); F('work/coffee', -6.8, 27.2, PI, { y: 0.76, c: false }); F('x:flag', 3.3, 21, 0, N); F('office/plant', 3.4, 27.5, 0);
    { const [mx, mz] = PT.med; slab2(-13.8, -10.2, 20.2, 23, 0, 0.012, MT.white); F('edu/exam', mx, mz, HP); F('edu/vital', -13.4, 22.7, HP, N); F('edu/medcur', -10.1, 21.4, HP, N); sg(-11.4, 2.5, 20.1, 0, 'MEDICAL', 1.2, '#7fe0a0'); }
    sg(X0 + 0.14, 2.62, P[8][1], HP, 'TO KILL HOUSE', 1.8, '#ff6a4e');

    // ───── 별관: 킬하우스 (합판 벽 · 지붕 없음 · 철골 조명) ─────
    { const { x0, x1, z0, z1, h, a, b } = KH, K = P[9], K1 = P[10], c = [MT.plyR, MT.ply], v = (ax, az, bx, bz, ops = []) => wall(ax, az, bx, bz, 0, h, 0.14, c, ops, { skirt: false, gN: 'f0', gP: 'f0', gm: 'f0' }), d = (s, t, o) => D(s, t, { style: 'flush', ...o });
      v(x0, z1, x1, z1); v(x0, z0, x1, z0); v(x0, z0, x0, z1); v(x1, z0, x1, z1, [d(z0, K1[1], { ext: true, mat: 'metal', style: null }), d(z0, K[1], { ext: true, mat: 'metal', style: null })]);
      v(x0, a, x1, a, [d(x0, -37), d(x0, -23.4)]); v(-30, a, -30, z1, [d(a, 25.6)]); v(x0, b, x1, b, [d(x0, -35.6), d(x0, -28.6), d(x0, -22.6)]); v(-32, z0, -32, b); v(-26, z0, -26, b, [d(z0, 13.4)]);
      const r = (n, q0, q1, s0, s1) => room(n, 0, q0, q1, s0, s1, { n: 0, dark: 0, lit: true }); r('거실', -30, x1, a, z1); r('주방', x0, -30, a, z1); r('통로', x0, x1, b, a); r('침실', x0, -32, z0, b); r('사무실', -32, -26, z0, b); r('창고', -26, x1, z0, b);
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [-30, z1], [-30, z0], [x0, 17.5], [x1, 17.5]]) { box(x + Math.sign(x + 30) * 0.2, 2.3, z + Math.sign(z - 17.5) * 0.2, 0.16, 4.6, 0.16, MT.stl); }   // 철골
      for (const z of [z0 - 0.2, 17.5, z1 + 0.2]) box((x0 + x1) / 2, 4.5, z, x1 - x0 + 0.5, 0.2, 0.14, MT.stl, false); for (const x of [x0 - 0.2, -30, x1 + 0.2]) box(x, 4.5, (z0 + z1) / 2, 0.14, 0.2, z1 - z0 + 0.5, MT.stl, false);
      for (const [x, z] of [[-25, 23.5], [-35, 23.5], [-36, 12], [-29, 12], [-23, 12], [-25, 17.5], [-35, 17.5]]) { box(x, 4.36, z, 0.7, 0.08, 0.3, MT.stl, false); box(x, 4.31, z, 0.62, 0.02, 0.24, MT.lampOn, false); if (z !== 17.5) box(x, 4.5, z < 17 ? (z0 + 17.5) / 2 : (z1 + 17.5) / 2, 0.08, 0.12, 10, MT.stl, false); lamp(x, 4.25, z, { power: 0.85, dist: 9, ty: 0, f: 0 }); }
      // 참관 통로 (통로 위)
      slab2(x0 - 1, x1 + 1, 17.1, 17.9, 3.0, 3.06, MT.stl); for (const s of [17.12, 17.88]) B.railing(x0 - 1, 3.06, s, x1 + 1, 3.06, s, { mid: true, every: 2 });
      F('office/couch', -25.2, 27.2, PI); F('office/ctable', -25.2, 25.6, 0); F('office/armchair', -22.4, 26.6, -HP - 0.5); F('store/shelf', -29.5, 23, HP); F('x:kitchen', -38.6, 27.4, PI); F('x:fridge', -36.6, 27.4, PI); F('x:mtable', -35, 23, HP); F('office/schair', -34.2, 23.4, -HP); F('office/schair', -35.9, 22.6, HP);
      F('x:bed', -38.6, 13.6, HP); F('x:wardrobe', -33, 15.4, PI); F('office/desk', -29.2, 9, PI, { s: 0.8, sy: 0.93 }); F('x:file', -31.5, 14.6, HP); F('x:file', -31.5, 14, HP); F('store/shelf', -20.6, 9.4, -HP); F('x:pallet', -22.4, 9.2, 0); F('store/crate', -25.2, 11.8, 0); boxes(-20.7, 14.6, 3, 0.2); F('store/barrel', -37.6, 16.5, 0); boxes(-26.4, 18.6, 3, 0.1);
      sg(x1 + 0.09, 2.36, 18, HP, 'KILL HOUSE', 3.2, '#ff6a4e'); sg(x1 + 0.09, 2.36, K[1], HP, 'ENTRY A', 1.0); sg(x1 + 0.09, 2.36, K1[1], HP, 'ENTRY B', 1.0); }

    // ───── 바깥: 지붕 · 마당 ─────
    at('out'); lamp(X0 - 0.7, 2.9, P[8][1], { power: 0.8, dist: 10, ty: 0 }); box(X0 - 0.3, 2.96, P[8][1], 0.3, 0.06, 0.7, MT.lampOn, false); lamp(X0 - 0.7, 2.9, 12, { power: 0.6, dist: 10, ty: 0 }); box(X0 - 0.3, 2.96, 12, 0.3, 0.06, 0.7, MT.lampOn, false);
    slab2(X0 - 0.16, X0 - 0.12, Z0, Z1, 0, 0.4, MT.dark); B.parapet(X0, X1, ZE, Z1, FH, 0.3, MT.out); B.parapet(X0, 4, Z0, ZE, FH, 0.3, MT.out);
    B.yard({ holes: [...main, [KH.x0, KH.x1, KH.z0, KH.z1]], pave: [[KH.x1 + 0.08, X0 - 0.13, 10.8, 26]], paveH: 0.02 });
    F('x:sbag', -17.2, 20.4, HP); F('x:sbag', -16.6, 14.6, 0); F('store/crate', -14.9, 27.4, 0.1); F('store/barrel', -19.2, 27.6, 0); F('store/barrel', -18.6, 27.8, 1); F('x:flagpole', -17, 30.4, 0); F('store/gen', -15.2, 9.6, HP);
    B.footprints.push({ x: 0, z: (ZE + Z1) / 2, w: X1 - X0, d: Z1 - ZE, rot: 0, c: '#5f656b' }, { x: -5, z: (Z0 + ZE) / 2, w: 18, d: ZE - Z0, rot: 0, c: '#5f656b' }, { x: (KH.x0 + KH.x1) / 2, z: (KH.z0 + KH.z1) / 2, w: 20, d: 20, rot: 0, c: '#7a6a4c' });
    return { marks: [], entries: [{ id: 'door', name: '장비실', x: PT.start[0], z: PT.start[1], yaw: 0, dx: PT.start[0], dz: PT.start[1], desc: '' }] };
  },
};
