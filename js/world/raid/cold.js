// 급습 맵 ③ 폐쇄 냉동 창고: 서쪽 냉동실 2 · 가운데 가공장과 상하차장(높은 천장) · 동쪽 사무 2층
//   진입구 5곳: 동쪽 바깥 비상계단(사무 2층) · 남쪽 상하차장 큰 철문 · 동쪽 사무동 문 · 서쪽 냉동 복도 끝 · 북쪽 기계실 뒷문
const x0 = -20, x1 = 20, z0 = -12, z1 = 12, FH = 3.4, H = 6.55, PI = Math.PI, A = -6, C = 6, c0 = -1.5, c1 = 1.5;   // A · C: 냉동실 | 가운데 | 사무 경계 · c0~c1: 가운데 복도
const S = { x0: 15.6, x1: 20, door: c0, run: -3.3, land: -6.7, back: -8.1 };

export default {
  cfg: { x0, x1, z0, z1, FH, floors: [0, 3.4], roof: 6.8, g: 0, bound: 46, fl: ['1층', '2층'], stairs: [S], inner: [[x0, x1, z0, z1]], open: [[A, C, z0, c0], [C, 11, z0, c0]], yardLabel: '하역 마당', people: { sus: [6, 10], civ: [1, 3] }, planPad: [7.5, 13, 6.8, 7.6] },
  //   넓히기: 40 x 24m → 53 x 29m (계단실은 그대로)
  stretch: { x: [[-20, -26.5], [-6, -9], [6, 6], [11, 14.2], [13, 16.6], [15.6, 22], [20, 26.4]], z: [[-12, -14], [-8.1, -8.1], [-1.5, -1.5], [1.5, 1.7], [12, 15]] },
  fill: (r) => /복도|배전|탈의/.test(r.name) ? null : r.f === 0 ? [[['x:pallet', 0, 0], ['x:palletS', 1.35, 0.05]], [['store/crate', 0, 0], ['store/crate2', 0.95, 0.1, 0.2]], [['store/barrelB', 0, 0], ['store/barrel', 0.65, 0.1], ['store/barrelR', 0.3, 0.6]]]
    : [[['x:file', 0, 0], ['x:file', 0.52, 0], ['x:file', 0, -0.62, Math.PI], ['x:file', 0.52, -0.62, Math.PI]], [['office/couch', 0, 0], ['office/ctable', 0, 1.15, Math.PI / 2]]],
  sets: ['store', 'office', 'work', 'out', 'more'],
  town: { set: 'town', full: 0.15, N: 'whB whC whA', S: 'whC whB mill whB', W: 'whA whC', E: 'mill whB', gap: 6, d: 16, paved: true, cars: ['van', 'pickup'], trees: ['pine'] },
  lamp: 'panel', lampColor: 0xdfeaff,
  doors: { wood: ['white', 'oak'], metal: ['steel', 'steelB'] },
  mats: ({ PB, FL }) => ({
    outW: PB('corrugated_iron_02', 0.4, 0x8a9298), cold: PB('cold_panel', 0.45, 0xdfe7ea), wallC: PB('plastered_wall_04', 0.4, 0xd8dcdc), tileW: PB('long_white_tiles', 0.55, 0xe6ecec), garage: PB('garage_floor_grey', 0.3), coldF: PB('square_floor', 0.5, 0xc4d0d6),
    tile: PB('terrazzo_grey', 0.42, 0xc8ccca), carpet: PB('carpet_grey', 0.5), ceil: PB('ceiling_tile', 1 / 1.2), dado: FL(0x54697a, 0.55),
  }),
  build(B) {
    const { MT, wall, slab, slab2, box, room, F, desk, boxes, at, WH, lamp, rand } = B, IT = 0.14, N = { c: false }, HOLE = [S.x0, S.x1, S.back, S.run];
    // 바닥: 냉동실 · 작업장 · 사무 / 2층 판은 사무 쪽만 / 지붕 하나
    slab(0, [[x0, A, z0, z1]], null, MT.coldF, null, { gT: 'f0' }); slab(0, [[A, C, z0, z1]], null, MT.garage, null, { gT: 'f0' }); slab(0, [[C, x1, z0, z1]], null, MT.tile, null, { gT: 'f0' });
    slab(3.4, [[C, x1, z0, z1]], [HOLE], MT.carpet, MT.ceil, { gT: 'f1', gB: 'f0' }); slab(3.4, [[x0, C, c0, c1]], null, MT.slabC, MT.cold, { gT: 'f0', gB: 'f0' });
    slab(6.8, [[x0, A, z0, z1]], null, MT.roofTop, MT.cold, { gT: 'out', gB: 'f0' }); slab(6.8, [[A, C, z0, z1]], null, MT.roofTop, MT.slabC, { gT: 'out', gB: 'f0' }); slab(6.8, [[C, x1, z0, z1]], null, MT.roofTop, MT.ceil, { gT: 'out', gB: 'f1' });
    at(0); slab2(C + 0.08, 15.53, z0 + 0.16, c0 - 0.08, 0, 0.008, MT.garage); for (const x of [-3, 0, 3]) { box(x, 6.3, -6.7, 0.2, 0.36, 10.4, MT.rail, false); box(x, 6.3, 6.7, 0.2, 0.36, 10.4, MT.rail, false); }   // 기계실 바닥 · 지붕 보
    at('out'); B.parapet(x0, x1, z0, z1, 6.8, 0.7, MT.outW); for (const [x, z] of [[-13, -6], [-13, 6], [0, 0]]) { box(x, 7.6, z, 3, 1.6, 2.2, MT.shed); }

    // ───── 바깥벽: 서쪽 · 가운데는 한 번에 높이 6.8, 사무 쪽은 층마다 ─────
    const Wn = (a, w = 1.6, o) => [a, a + w, 'win', o], big = (z, n, a, b, m, ops = []) => wall(a, z, b, z, 0, 6.8, 0.3, n ? [MT.outW, m] : [m, MT.outW], ops, { gN: n ? 'out' : 'f0', gP: n ? 'f0' : 'out', gm: 'out', skirt: false });
    big(z0, 1, x0, A, MT.cold); big(z0, 1, A, C, MT.tileW, [Wn(2, 2.4, { sill: 3.6, head: 4.8 }), Wn(7.6, 2.4, { sill: 3.6, head: 4.8 })]); big(z1, 0, x0, A, MT.cold); big(z1, 0, A, C, MT.wallC, [[2, 4.4, 'door', { dbl: true, mat: 'metal', ext: true, tall: true, lock: 0.3 }], [7.6, 10, 'door', { dbl: true, mat: 'metal', ext: true, tall: true, lock: 0.3 }]]);
    wall(x0, z0, x0, z1, 0, 6.8, 0.3, [MT.outW, MT.cold], [[11.5, 12.5, 'door', { mat: 'metal', ext: true }]], { gN: 'out', gP: 'f0', gm: 'out', skirt: false });
    for (const f of [0, 1]) { const y = f * FH, g = 'f' + f;
      wall(C, z0, x1, z0, y, FH, 0.3, [MT.outW, MT.wallC], f ? [Wn(1.6), Wn(6.4), Wn(11)] : [[4.4, 5.4, 'door', { mat: 'metal', ext: true, lock: 0.45 }], Wn(11, 1.4, { bars: -1 })], { gN: 'out', gP: g, gm: 'out' });
      wall(C, z1, x1, z1, y, FH, 0.3, [MT.wallC, MT.outW], [Wn(1.4, 1.6, f ? {} : { bars: 1 }), Wn(6, 1.6, f ? {} : { bars: 1 }), Wn(11.2, 1.6, f ? {} : { bars: 1 })], { gN: g, gP: 'out', gm: 'out' });
      wall(x1, z0, x1, z1, y, FH, 0.3, [MT.wallC, MT.outW], f ? [[11.5, 12.5, 'door', { mat: 'metal', ext: true, lock: 0.5 }], Wn(17)] : [[11.5, 12.5, 'door', { mat: 'metal', ext: true, lock: 0.25 }], Wn(17)], { gN: g, gP: 'out', gm: 'out' }); }

    // ───── 안쪽 벽 ─────
    const D = (a, o = {}) => [a, a + 0.95, 'door', o], M = (a, o = {}) => D(a, { mat: 'metal', ...o }), T = (a, w = 2.2, o = {}) => [a, a + w, 'door', { dbl: true, mat: 'metal', tall: true, ...o }];
    at(0); const hi = (a, b, c, d, m, ops = []) => wall(a, b, c, d, 0, H, 0.22, m, ops, { skirt: false }), da = { dado: [MT.dado, MT.dado, 1.0] };
    //   냉동 복도 양쪽 (복도 천장까지만 보이고 위는 냉동실 벽)
    hi(x0, c0, A, c0, [MT.cold, MT.cold], [T(5, 2.2, { lock: 0.15 })]); hi(x0, c1, A, c1, [MT.cold, MT.cold], [T(8, 2.2, { lock: 0.3 })]);
    hi(A, c0, C, c0, [MT.tileW, MT.wallC], [[2, 4.4, 'gap', { tall: true }], M(9)]); hi(A, c1, C, c1, [MT.wallC, MT.wallC], [T(4.8, 2.4, { lock: 0 })]);
    hi(A, z0, A, c0, [MT.cold, MT.tileW], [T(5.2, 2.2, { lock: 0.2 })]); hi(A, c1, A, z1, [MT.cold, MT.wallC], [T(4.6, 2.2, { lock: 0.35 })]);
    //   가운데 | 사무 경계: 1층 벽 + 2층 벽 (제어실에서 가공장이 내려다보임)
    wall(C, z0, C, c0, 0, FH, 0.22, [MT.tileW, MT.wallC], [M(7.4, { lock: 0.3 })]); wall(C, c1, C, z1, 0, FH, 0.22, MT.wallC, [D(1.2)]);
    wall(C, z0, C, c0, FH, FH - SLABT, 0.22, [MT.tileW, MT.wallC], [[1.4, 4.2, 'win', { sill: 0.9 }], [5.4, 8.2, 'win', { sill: 0.9 }]], { gN: 'f0', gP: 'f1', gm: 'f0' }); wall(C, c0, C, c1, FH, FH - SLABT, 0.22, MT.wallC, [], { gN: 'f0', gP: 'f1' }); wall(C, c1, C, z1, FH, FH - SLABT, 0.22, MT.wallC, [], { gN: 'f0', gP: 'f1' });
    //   1층 사무 쪽
    const w0 = (a, b, c, d, ops = [], o = {}) => wall(a, b, c, d, 0, WH, IT, MT.wallC, ops, o);
    w0(C, c0, S.x0, c0, [T(2.6, 1.8, { tall: false, lock: 0.2 })], { dado: [null, MT.dado, 1.0] }); w0(C, c1, x1, c1, [D(1.8), D(6.6), D(11.4)], { dado: [MT.dado, null, 1.0] }); w0(11, c1, 11, z1, [D(6.5)]); w0(15.5, c1, 15.5, z1, [D(2.6)]);
    w0(S.x0, z0, S.x0, S.back, [M(1.2, { lock: 0.4 })]); const stw = (y, g) => { const O = (gN, gP) => ({ gN, gP, gm: 'st' }); wall(S.x0, S.back, S.x0, S.door, y, WH, IT, [MT.wallC, MT.conc], [], O(g, 'st')); wall(S.x0, S.back, S.x1, S.back, y, WH, IT, [MT.wallC, MT.conc], [], O(g, 'st')); wall(S.x0, S.door, S.x1, S.door, y, WH, IT, [MT.conc, MT.wallC], [M(0.55, { lock: 0.1 })], O('st', g)); };
    stw(0, 'f0'); stw(FH, 'f1');
    at(1); const w1 = (a, b, c, d, ops = [], o = {}) => wall(a, b, c, d, FH, WH, IT, MT.wallC, ops, o);
    w1(C, c0, S.x0, c0, [M(1.6, { lock: 0.35 }), D(6.4)]); w1(C, c1, x1, c1, [D(2.4), D(9.6)]); w1(11, z0, 11, c0, [D(7.4)]); w1(13, c1, 13, z1, [D(1.3)]); w1(S.x0, z0, S.x0, S.back, [D(1.2, { lock: 0.5 })]);
    at('st'); const xm = (S.x0 + S.x1) / 2; B.railing(S.x0 + 0.08, FH, S.run, xm - 0.1, FH, S.run); box(xm, 3.4, (S.land + S.run) / 2, 0.2, 6.8, S.run - S.land, MT.conc); B.stairs(S, 0, FH);

    // ───── 방 · 등 ─────
    const bay = { style: 'bay', y: 5.0, power: 0.75, dist: 9.5 }, ice = { ...bay, color: 0xbfdcff };
    room('냉동실 A', 0, x0, A, z0, c0, { ...ice, n: 3, dark: 0.55 }); room('냉동실 B', 0, x0, A, c1, z1, { ...ice, n: 3, dark: 0.55 }); room('가공장', 0, A, C, z0, c0, { ...bay, n: 3, dark: 0.25 }); room('상하차장', 0, A, C, c1, z1, { ...bay, n: 3, dark: 0.2 });
    room('냉동 복도', 0, x0, C, c0, c1, { n: 4, dark: 0.35, color: 0xcfe4ff }); room('1층 사무 복도', 0, C, x1, c0, c1, { n: 2, dark: 0.15 }); room('기계실', 0, C, S.x0, z0, c0, { n: 2, dark: 0.5 }); room('배전실', 0, S.x0, x1, z0, S.back, { n: 1, dark: 0.6 });
    room('탈의실', 0, C, 11, c1, z1, { n: 1 }); room('휴게실', 0, 11, 15.5, c1, z1, { n: 1 }); room('관리실', 0, 15.5, x1, c1, z1, { n: 1, dark: 0.2 });
    room('제어실', 1, C, 11, z0, c0, { n: 1, dark: 0.3 }); room('소장실', 1, 11, S.x0, z0, c0, { n: 1 }); room('금고실', 1, S.x0, x1, z0, S.back, { n: 1, dark: 0.5 }); room('사무실', 1, C, 13, c1, z1, { n: 2 }); room('숙소', 1, 13, x1, c1, z1, { n: 2, dark: 0.5 }); room('2층 복도', 1, C, x1, c0, c1, { n: 2, dark: 0.2 });
    for (const f of [0, 1]) lamp(S.x0 + 1, f * FH + WH - 0.08, S.door - 0.9, { color: 0xe8f0ff, power: 0.35, ty: f * FH, f });

    // ───── 냉동실: 높은 선반 줄 · 깔판 · 천장 냉동기 ─────
    at(0);
    for (const [x, zs] of [[-18.6, [-10.3, -7.3, -4.3]], [-14.4, [-10.3, -7.3]], [-10.2, [-10.3]]]) for (const z of zs) { F('x:prack', x, z, PI / 2); for (const y of [0, 1.42, 2.77]) for (const s of [-0.68, 0.68]) if (rand() < 0.62) F(rand() < 0.6 ? 'x:palletS' : 'x:palletE', x, z + s, PI / 2, { y, c: y < 0.1 }); }
    for (const [x, zs] of [[-18.6, [4.6, 7.6, 10.4]], [-13.6, [7.6, 10.4]]]) for (const z of zs) { F('x:prack', x, z, PI / 2); for (const y of [0, 1.42, 2.77]) for (const s of [-0.68, 0.68]) if (rand() < 0.62) F(rand() < 0.6 ? 'x:palletS' : 'x:palletE', x, z + s, PI / 2, { y, c: y < 0.1 }); }
    for (const [x, z, k] of [[-7.6, -11, 'x:pallet'], [-9.2, 4, 'x:pallet'], [-7.8, 11, 'x:palletS'], [-9.4, 11, 'x:pallet'], [-9.4, 8.8, 'x:palletS']]) F(k, x, z, (rand() - 0.5) * 0.2); F('store/tote', -7.4, -9.3, 0.2); F('store/htruck', -7.2, 2.4, PI);
    for (const [x, z, r] of [[-17, z0 + 0.6, 0], [-11, z0 + 0.6, 0], [-17, z1 - 0.6, PI], [-11, z1 - 0.6, PI]]) F('x:evap', x, z, r, { y: 5.6, ...N });
    // 가공장: 작업대 줄 · 통 · 걸이 / 상하차장: 깔판 · 드럼통 · 손수레
    for (const z of [-9.6, -6.6]) for (const x of [-3.4, -0.6, 2.2]) F('x:steelT', x, z, z < -8 ? 0 : PI); for (const [x, z] of [[4.9, -11.2], [4.2, -11.3], [-5.3, -11.2]]) F('store/barrelB', x, z, rand() * 6); for (let i = 0; i < 4; i++) F('store/tote', -5.2, -3.4 - i * 0.02, PI / 2, { y: i * 0.13, c: i === 0 }); F('store/cart', 4.7, -5.4, PI / 2); F('store/wsign', 1.2, -3.6, 0.6, N); F('store/tote', 2.4, -3.3, 1.1); F('x:basin', -5.7, -9.4, PI / 2);
    for (const [x, z, k, r] of [[-4.6, 3, 'x:pallet', 0], [-3.1, 3, 'x:palletS', 0.1], [4.9, 6.4, 'x:pallet', PI / 2], [4.9, 7.8, 'x:palletS', PI / 2], [-5, 11, 'x:palletE', 0.1], [0.2, 10.9, 'x:pallet', 0.1], [0.3, 6, 'x:palletS', 0.4]]) F(k, x, z, r); F('store/crate', 4.6, 10.8, 0.2); F('store/crate2', 4.7, 9.6, 0.1); F('store/barrel', 5.4, 2.1); F('store/barrel', 4.8, 2.2, 2); F('store/barrelR', 5.3, 2.8, 1); F('store/htruck', -5.3, 4.8, PI / 2); boxes(-5.4, 9.6, 3, 0.1); boxes(-5.3, 8.9, 2, 0.3);
    // 기계실 · 배전실 · 1층 방들
    F('x:comp', 8, -9.8); F('x:comp', 12.2, -9.8); F('x:comp', 12.2, -6.8, PI); F('store/chest', 15, -4, -PI / 2); F('store/barrelR', 6.7, -11.2); F('store/propane', 6.6, -3); F('store/propane', 7, -2.6, 1); F('store/ubox', 15.2, -6.4, -PI / 2);
    for (const x of [17.2, 18.3]) F('store/ubox', x, -11.4); F('store/ubox1', 19.3, -11.4); F('store/power', 19.7, -9.4, -PI / 2, { y: 1.3, ...N });
    for (const z of [2.6, 3.85, 5.1]) F('x:locker', 10.55, z, -PI / 2); for (const z of [7.2, 8.45]) F('x:locker', 6.55, z, PI / 2); F('x:bench3', 8.6, 6.2, PI / 2); F('x:basin', 7, 11.5, PI); F('x:basin', 8, 11.5, PI); F('office/bag', 10.4, 11.2);
    F('x:mtable', 13.3, 6.6, PI / 2); for (const s of [-1, 1]) for (const dz of [-1, 0.2, 1.2]) F('office/schair', 13.3 + s, 6.6 + dz, -s * PI / 2); F('x:vending', 11.7, 11.3, PI); F('x:fridge', 12.6, 11.4, PI); F('office/couch', 15, 10.4, -PI / 2);
    desk(17.6, 5.4, PI); desk(17.6, 9, 0); F('o:tvT', 19.75, 6.6, -PI / 2, { y: 0.4, args: ['cctv'], ...N }); F('x:file', 16, 11.5, PI); F('x:file', 16.55, 11.5, PI); F('office/drawers', 19.5, 3, -PI / 2);
    // 2층
    at(1); desk(6.95, -8.8, PI / 2); desk(6.95, -5, PI / 2); F('o:rackT', 10.4, -11.3); F('o:rackT', 9.76, -11.3); F('office/drawers', 10.6, -8.4, -PI / 2);
    desk(13.4, -8.6, PI); F('office/shelf', 11.5, -10, PI / 2); F('office/couch', 13.4, -3, 0 + PI); F('office/ctable', 13.4, -4.4, PI / 2); F('office/plant', 15.1, -11.4); F('office/paint', 13.4, -11.82, 0, { y: 1.7, s: 1.5, ...N });
    F('x:file', 16.1, -11.4); F('x:file', 16.65, -11.4); F('store/chest', 18.8, -11.5); F('store/mcrate', 18.9, -9, 0.3);
    for (const x of [7.6, 10.4]) for (const z of [4, 7, 10]) desk(x, z, z > 9 ? 0 : PI, { chair: true }); F('office/plant', 12.4, 11.3); F('o:whiteboardT', 9.5, c1 + 0.08, 0, N); F('o:printerT', 12.4, 6, -PI / 2);
    for (const [x, z] of [[13.7, 10.4], [16.2, 10.4], [19.3, 10.4], [19.3, 7.4], [19.3, 4.4]]) F('x:bunk', x, z); F('x:locker', 13.5, 6, PI / 2); F('x:locker', 13.5, 7.25, PI / 2); F('office/ctable', 16.4, 6.4, 0); F('office/bag', 15.8, 2.4);
    for (const f of [0, 1]) { at(f); F('office/ext', 10.6, c1 - 0.35, PI); F('office/alarm', 11.2, c1 - 0.085, PI, { y: 1.45, ...N }); F('o:exitT', x1 - 0.2, 0.0 + (f ? 0.9 : -1.1), -PI / 2, N); } at(0); F('store/ext', -5.4, c1 - 0.4, PI);

    // ───── 하역 마당 ─────
    at('out'); B.band(x0 - 0.15, x1 + 0.15, z0 - 0.15, z1 + 0.15, 0, 0.9, 0.05, MT.conc);
    B.yard({ holes: [[x0, x1, z0, z1]], pave: [[A - 1, C + 1, z1, z1 + 3], [x1, x1 + 1.6, -2, 2], [x0 - 1.6, x0, -2, 2], [C + 3, C + 7, z0 - 1.8, z0]], paveH: 0.08 });
    for (const x of [A + 3.2, A + 8.8]) { box(x, 3.0, z1 + 0.9, 3.2, 0.12, 1.8, MT.shed, false); lamp(x, 2.85, z1 + 1.1, { h: 2.9, power: 0.5, dist: 9, ty: 0 }); } for (const s of [-1, 1]) for (const x of [A + 3.2, A + 8.8]) box(x + s * 1.5, 0.45, z1 + 0.32, 0.2, 0.9, 0.3, MT.rail);
    lamp(x1 + 0.7, 2.8, 0, { power: 0.4, dist: 7, ty: 0 }); lamp(x0 - 0.7, 2.8, 0, { power: 0.3, dist: 7, ty: 0, color: 0xcfe4ff }); lamp(C + 4.9, 2.8, z0 - 0.7, { power: 0.3, dist: 7, ty: 0 });
    F('x:pallet', -9, 16.5, 0.1); F('x:palletE', -10.8, 16.4, 0.3); F('x:palletE', -10.8, 16.4, 0.2, { y: 0.14, c: false }); F('x:dumpster', 25, 8, -PI / 2); F('x:dumpster', -24, -8, PI / 2); F('store/barrel', 23.6, -6); F('store/barrel', 24.3, -6.2); F('store/barrelR', 24, -5.4); F('store/cart', 9, 17, 0.3); F('x:palletS', 11.4, 16.8, 0.2);
    B.footprints.push({ x: 0, z: 0, w: x1 - x0, d: z1 - z0, rot: 0, c: '#5f656b' });
    const fe = B.escape({ f: 1, zd: 0, desc: '바깥 철계단 → 사무 2층 복도. 제어실 창으로 가공장을 내려다봄' });
    return { marks: [fe.mark], host: (r) => /냉동실|배전실|금고실|소장실/.test(r.name), entries: [
      { id: 'dock', name: '상하차장', x: A + 3.2, z: z1 + 6, yaw: 0, dx: A + 3.2, dz: z1, desc: '높은 철 양문 → 상하차장. 엄폐물이 많지만 사방이 트임' },
      { id: 'office', name: '사무동 문', x: x1 + 5, z: 0, yaw: PI / 2, dx: x1, dz: 0, desc: '철문 → 1층 사무 복도. 들어가면 바로 오른쪽이 계단실' },
      { id: 'west', name: '냉동 복도', x: x0 - 5, z: 0, yaw: -PI / 2, dx: x0, dz: 0, desc: '철문 → 냉동실 사이 어두운 복도. 손전등 필수' },
      { id: 'machine', name: '기계실 뒷문', x: C + 4.9, z: z0 - 5, yaw: PI, dx: C + 4.9, dz: z0, desc: '철문 → 기계실. 잠겨 있을 때가 많음' }, fe.entry ] };
  },
};
const SLABT = 0.25;
