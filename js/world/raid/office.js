// 급습 맵 ① 항만 물류 사무동: 3층 건물 (지하 1층 · 1층 · 2층) — 방 약 25개, 문 40여 개
//   진입구 4곳: 남쪽 정문(유리 양문) · 동쪽 옆문(복도 끝) · 북쪽 하역장 양문(철문) · 동쪽 바깥 비상계단(2층 복도)
//   방끼리 통하는 문이 있어 복도를 거치지 않고 돌아갈 수 있음
//   건물 x -16 ~ 16, z -11 ~ 11 (북쪽이 -z) · 층 높이 3.4m · 복도는 z 1.6 ~ 4
const x0 = -16, x1 = 16, z0 = -11, z1 = 11, FH = 3.4, PI = Math.PI;
const S = { x0: 4, x1: 8.4, door: 1.6, run: -0.2, land: -3.6, back: -5 };

export default {
  cfg: { x0, x1, z0, z1, FH, floors: [-3.4, 0, 3.4], roof: 6.8, g: 1, bound: 46, fl: ['지하 1층', '1층', '2층'], stairs: [S], inner: [[x0, x1, z0, z1]], yardLabel: '주차장', people: { sus: [7, 11], civ: [2, 5] }, planPad: [3, 13, 6.8, 6.6] },
  //   넓히기: 32 x 22m → 47 x 28m (계단실은 그대로)
  stretch: { x: [[-16, -27], [-8, -14.4], [-6, -11.6], [-5, -10], [-4, -8.6], [-2, -5.4], [4, 4], [8.4, 8.4], [10, 11], [11, 12.4], [16, 20]], z: [[-11, -14], [-5, -5], [1.6, 1.6], [4, 4.5], [11, 14.2]] },
  fill: (r) => r.f === 0 ? [[['store/crate', 0, 0], ['store/crate2', 0.95, 0.1, 0.2]], [['x:pallet', 0, 0]], [['x:palletS', 0, 0], ['store/barrel', 1.0, 0.3]]]
    : /복도|로비/.test(r.name) ? null : /창고|서류/.test(r.name) ? [[['x:pallet', 0, 0]], [['store/crate', 0, 0], ['store/crate2', 0.9, 0]]]
    : [[['x:file', 0, 0], ['x:file', 0.52, 0], ['x:file', 0, -0.62, Math.PI], ['x:file', 0.52, -0.62, Math.PI]], [['office/couch', 0, 0], ['office/ctable', 0, 1.15, Math.PI / 2]], [['office/shelf', 0, 0], ['office/shelf', 0, -0.4, Math.PI]]],
  sets: ['office', 'store', 'work', 'out', 'more'],
  town: { set: 'town', wac: 0.15, N: 'whA whB whC', S: 'offD whB offB', W: 'whC mill', E: 'offD whB', gap: 6, d: 15, paved: true, cars: ['sedan', 'van', 'pickup'], trees: ['oak', 'pine'], sky: [['offF', 130, 40, 0], ['offA', -120, 130, 0]] },
  lamp: 'panel',
  doors: { wood: ['oak', 'walnut'] },
  mats: ({ PB, FL }) => ({
    brick: PB('red_brick_03', 0.7, 0xc9b8a8), wall1: PB('plastered_wall', 0.4, 0xf2ece2), wall2: PB('plastered_wall_04', 0.4, 0xe4e8e4), concW: PB('concrete_wall_008', 0.4, 0x9a968e), concF: PB('concrete_floor_worn_001', 0.35, 0x9c988f),
    tile: PB('terrazzo_grey', 0.42, 0xd8d4cc), carpet: PB('carpet_grey', 0.5), ceil: PB('ceiling_tile', 1 / 1.2), dado: FL(0x6f7c78, 0.6),
  }),
  build(B) {
    const { MT, wall, slab, slab2, box, room, F, desk, boxes, at, WH, lamp, rand } = B, [B1, F1, F2] = this.cfg.floors, IT = 0.14, all = [[x0, x1, z0, z1]], HOLE = [S.x0, S.x1, S.back, S.run];
    // 바닥 판 · 천장 (1층 바닥 = 지하 천장: 노출 콘크리트)
    slab(B1, all, null, MT.concF, MT.slabC, { gT: 'f0', gB: 'f0', botH: 0.4 });
    slab(F1, all, [HOLE], MT.tile, MT.slabC, { gT: 'f1', gB: 'f0' }); slab(F2, all, [HOLE], MT.carpet, MT.ceil, { gT: 'f2', gB: 'f1' }); slab(6.8, all, null, MT.roofTop, MT.ceil, { gT: 'out', gB: 'f2' });
    at(1); slab2(S.x1 + 0.08, x1 - 0.16, z0 + 0.16, 1.52, F1, F1 + 0.008, MT.concF);   // 1층 창고 바닥
    at('out'); B.parapet(x0, x1, z0, z1, 6.8, 0.9, MT.brick); box(6.2, 8.1, -2, 5, 2.6, 7, MT.brick);

    // ───── 바깥벽 (지하는 콘크리트 · 창 없음) ─────
    at(0); for (const [a, b, c, d] of [[x0, z1, x1, z1], [x0, z0, x1, z0], [x0, z0, x0, z1], [x1, z0, x1, z1]]) wall(a, b, c, d, B1, FH, 0.3, MT.concW);
    const W2 = (a) => [a, a + 1.6, 'win'];
    const ext = (f, yF, m, w) => {
      const o = (n) => ({ gN: n ? 'out' : 'f' + f, gP: n ? 'f' + f : 'out', gm: 'out' });
      wall(x0, z1, x1, z1, yF, FH, 0.3, [m, MT.brick], w.s, o(0)); wall(x0, z0, x1, z0, yF, FH, 0.3, [MT.brick, m], w.n, o(1));
      wall(x0, z0, x0, z1, yF, FH, 0.3, [MT.brick, m], w.w, o(1)); wall(x1, z0, x1, z1, yF, FH, 0.3, [m, MT.brick], w.e, o(0));
    };
    ext(1, F1, MT.wall1, {
      s: [W2(2.5), W2(6.5), [15, 17, 'door', { dbl: true, mat: 'glass', ext: true, lock: 0 }], W2(23.5), W2(27.5)],
      n: [W2(3), W2(9), W2(15), [27, 29.4, 'door', { dbl: true, mat: 'metal', ext: true, tall: true }]],
      w: [W2(3), W2(8), W2(13.2), W2(18.5)], e: [W2(3.5), [13.6, 14.6, 'door', { mat: 'metal', ext: true }], W2(17.5)],
    });
    ext(2, F2, MT.wall2, { s: [2.5, 6.5, 11, 15.2, 20.5, 23.5, 27.5].map(W2), n: [3, 9, 15, 21, 27].map(W2), w: [3, 8, 13.2, 18.5].map(W2), e: [W2(3.5), W2(8), [13.6, 14.6, 'door', { mat: 'metal', ext: true, lock: 0.5 }], W2(17.5)] });
    at('out'); B.band(x0 - 0.15, x1 + 0.15, z0 - 0.15, z1 + 0.15, 0, 0.7, 0.04, MT.conc);
    for (const y of [F2 - 0.21, 6.59]) B.band(x0 - 0.15, x1 + 0.15, z0 - 0.15, z1 + 0.15, y, 0.22, 0.1, MT.sill);

    // ───── 안쪽 벽 ─────
    const D = (a, o = {}) => [a, a + 0.95, 'door', o], M = (a, o = {}) => D(a, { mat: 'metal', ...o });
    const inner = (yF, m, o) => (ax, az, bx, bz, op = [], q = {}) => wall(ax, az, bx, bz, yF, WH, IT, m, op, { ...o, ...q });
    const stairWalls = (f, yF, out) => {   // 안쪽 면은 계단실 콘크리트
      const g = 'f' + f, w = (a, b, c, d, s, op, gN, gP) => wall(a, b, c, d, yF, WH, IT, s, op, { gN, gP, gm: 'st' });
      w(S.x0, S.back, S.x0, S.door, [out, MT.concW], [], g, 'st'); w(S.x1, S.back, S.x1, S.door, [MT.concW, out], [], 'st', g);
      w(S.x0, S.back, S.x1, S.back, [out, MT.concW], [], g, 'st'); w(S.x0, S.door, S.x1, S.door, [MT.concW, out], [M(0.55, { lock: 0.1 })], 'st', g);
    };
    at(0); { const w = inner(B1, MT.concW);
      w(x0, 4, x1, 4, [M(9.2), M(15.2, { lock: 0.6 }), M(24.2)]); w(x0, 1.6, S.x0, 1.6, [M(7.2), M(15.2)]); w(S.x1, 1.6, x1, 1.6, [M(3)]);
      w(-4, 4, -4, z1); w(4, 4, 4, z1, [M(5.5, { lock: 0.5 })]); w(-4, z0, -4, 1.6, [M(7.6, { lock: 0.3 })]); w(S.x0, z0, S.x0, S.back, [M(2.6)]); w(S.x1, z0, S.x1, S.back, [M(2.4, { lock: 0.3 })]); stairWalls(0, B1, MT.concW); }
    at(1); { const w = inner(F1, MT.wall1), da = { dado: [MT.dado, MT.dado, 0.9] };
      w(x0, 4, x1, 4, [D(7.6), [14, 18, 'gap'], D(22.6), D(28.4)], { dado: [MT.dado, null, 0.9] }); w(x0, 1.6, S.x0, 1.6, [D(4.2), D(13.2), D(17.6, { hinge: 1 })], { dado: [null, MT.dado, 0.9] });
      w(S.x1, 1.6, x1, 1.6, [[2.4, 4.4, 'door', { dbl: true, mat: 'metal' }]], { dado: [null, MT.dado, 0.9] });
      w(-5, 4, -5, z1, [D(1.7)]); w(5, 4, 5, z1, [D(2.85)]); w(11, 4, 11, z1, [D(3)]); w(-8, z0, -8, 1.6, [D(5.4)]); w(S.x0, z0, S.x0, S.back, [D(2.6)]); w(S.x1, z0, S.x1, S.back, [M(4.6, { lock: 0.4 })]); stairWalls(1, F1, MT.wall1); }
    at(2); { const w = inner(F2, MT.wall2);
      w(x0, 4, x1, 4, [D(6.6), D(15.4), D(22.2), D(28.2)]); w(x0, 1.6, S.x0, 1.6, [M(5.2, { lock: 0.5 }), D(10.6), D(17.6)]); w(S.x1, 1.6, x1, 1.6, [D(3)]);
      w(-6, 4, -6, z1, [D(5.5)]); w(4, 4, 4, z1, [D(4)]); w(10, 4, 10, z1, [D(2.6)]); w(-8, z0, -8, 1.6, [M(7, { lock: 0.4 })]); w(-2, z0, -2, 1.6, [D(5.6)]); w(S.x0, z0, S.x0, S.back); w(S.x1, z0, S.x1, S.back, [D(2.6, { lock: 0.6 })]); stairWalls(2, F2, MT.wall2); }
    at('st'); B.railing(S.x0 + 0.08, F2, S.run, 6.08, F2, S.run);
    box(6.2, (B1 + 6.8) / 2, (S.land + S.run) / 2, 0.2, 6.8 - B1, S.run - S.land, MT.concW);   // 계단 가운데 칸막이 벽
    for (const y of [B1, F1]) B.stairs(S, y, FH);

    // ───── 방 · 등 ─────
    const cool = { color: 0xd8e4ff, power: 0.5 }, R0 = (n, a, b, c, d, k, dark) => room(n, 0, a, b, c, d, { n: k, dark, ...cool });
    R0('유치실', x0, -4, 4, z1, 2, 0.15); R0('무기고', -4, 4, 4, z1, 1, 0.3); R0('보일러실', 4, x1, 4, z1, 2, 0.6); R0('창고 A', x0, -4, z0, 1.6, 2, 0.5); R0('발전기실', -4, S.x0, z0, 1.6, 1, 0.4);
    R0('창고 B', S.x1, x1, z0, 1.6, 2, 0.5); R0('지하 복도', x0, x1, 1.6, 4, 3, 0.4); R0('지하 창고', S.x0, S.x1, z0, S.back, 1, 0.7);
    const R1 = (n, a, b, c, d, k, dark) => room(n, 1, a, b, c, d, { n: k, dark }), R2 = (n, a, b, c, d, k, dark) => room(n, 2, a, b, c, d, { n: k, dark });
    R1('사무실 A', x0, -5, 4, z1, 2); R1('로비', -5, 5, 4, z1, 2, 0.1); R1('휴게실', 5, 11, 4, z1, 1); R1('탈의실', 11, x1, 4, z1, 1); R1('서류고', x0, -8, z0, 1.6, 2); R1('개방 사무실', -8, S.x0, z0, 1.6, 3, 0.25);
    R1('창고', S.x1, x1, z0, 1.6, 2, 0.3); R1('1층 복도', x0, x1, 1.6, 4, 4, 0.15); R1('관리실', S.x0, S.x1, z0, S.back, 1);
    R2('회의실', x0, -6, 4, z1, 2); R2('경리실', -6, 4, 4, z1, 2); R2('사무실 2A', 4, 10, 4, z1, 1); R2('사무실 2B', 10, x1, 4, z1, 1); R2('서버실', x0, -8, z0, 1.6, 1, 0.2); R2('비서실', -8, -2, z0, 1.6, 1);
    R2('대표실', -2, S.x0, z0, 1.6, 2); R2('숙소', S.x1, x1, z0, 1.6, 2, 0.5); R2('2층 복도', x0, x1, 1.6, 4, 4, 0.2); R2('금고실', S.x0, S.x1, z0, S.back, 1, 0.5);
    [B1, F1, F2].forEach((y, f) => lamp(5.6, y + WH - 0.08, 0.6, { color: 0xe8f0ff, power: 0.35, ty: y, f }));   // 계단실

    // ───── 1층 가구 ─────
    at(1); const N = { c: false };
    F('x:counter', 0, 6.4); F('x:pc', -1, 6.2, PI, { y: 0.78, c: false }); F('x:ochair', -1, 5.4, 0.3); F('x:ochair', 1.1, 5.4, -0.2);
    F('office/couch', -3.9, 8.7, PI / 2); F('office/couch', 3.9, 8.7, -PI / 2); F('office/ctable', -2.7, 8.7, 0); F('office/plant', -4.4, 10.3); F('office/plant', 4.4, 10.3, 1.3); F('office/plant', -4.5, 4.7, 2);
    F('o:logoT', 0, 4.08, 0, { args: ['HARLAN FREIGHT', 'NORTH WHARF OFFICE · GRAYHAVEN, MD', '#3a3f45', '#c0392b'], ...N });
    for (const dx of [-13, -9.5]) for (const dz of [6.4, 9]) desk(dx, dz, dz < 8 ? PI : 0);
    F('x:file', -15.5, 5.2, PI / 2); F('x:file', -15.5, 5.75, PI / 2); F('office/drawers', -5.4, 9.6, -PI / 2); F('o:whiteboardT', -11, 4.08, 0, N); F('office/clock', -15.83, 7.5, PI / 2, { y: 2.3, ...N }); F('x:bin', -11.3, 6.5);
    F('x:mtable', 8, 7.4, PI / 2, { s: 1 }); for (const s of [-1, 1]) for (const dz of [-0.9, 0.3]) F('office/schair', 8 + s * 0.98, 7.4 + dz, -s * PI / 2); F('o:coolerT', 10.5, 10.4, PI); F('office/couch', 6.4, 10.3, PI); F('x:vending', 10.5, 4.6, 0);
    for (const z of [5.3, 6.55, 7.8, 9.05]) F('x:locker', 15.55, z, -PI / 2); F('x:bench3', 13, 9.9, PI); F('office/bag', 11.6, 10.4);
    for (let i = 0; i < 5; i++) { F('x:file', -15.5, -9.9 + i * 0.52, PI / 2); if (i < 4) F('office/rack', -11.6, -9 + i * 2.5, PI / 2, { s: 1.1 }); F('office/box', -11.6 + (rand() - 0.5) * 0.1, -9 + i * 2.5 - (i > 3 ? 1.2 : 0), PI / 2 + 0.1, { y: i > 3 ? 0 : 0.35, c: false }); }
    F('office/shelf', -8.4, -8.6, -PI / 2); F('office/shelf', -8.4, -1.9, -PI / 2); boxes(-14.8, -0.2, 2, 0.4, 'office'); boxes(-14, -0.1, 1, 1.2, 'office');
    for (const dx of [-5.6, -2, 1.6]) for (const dz of [-8.6, -5.4, -2]) { desk(dx, dz, PI); F('o:partitionT', dx, dz + 0.5); }
    F('o:printerT', 3.3, 0.9, PI); F('office/plant', -7.5, 1.0); F('x:bin', -3.7, -5.4); F('office/drawers', -4.9, -10.55); F('office/clock', -2, -10.83, 0, { y: 2.35, ...N });
    F('store/shelf', 15.4, -9.2, -PI / 2); F('store/shelf', 15.4, -5.6, -PI / 2); F('x:pallet', 9.6, -9.6, 0.05); F('x:palletS', 9.6, -8, 0); F('store/crate', 14.9, -1.9, 0.1); F('store/crate2', 14.9, -0.9, 0.2); F('store/htruck', 9, -1.2, PI / 2); boxes(9.2, -3.4, 3, PI / 2); boxes(9.3, -4.3, 2, 0.2); F('store/tote', 14.7, -3.2, 0.3); F('store/cart', 12.6, -4.4, 0.2);
    desk(6.2, -9.7, 0); F('o:tvT', 6.2, -10.8, 0, { y: 0.6, args: ['cctv'], ...N }); F('office/power', 8.25, -8.4, -PI / 2, { y: 1.3, ...N });

    // ───── 2층 ─────
    at(2);
    F('x:mtable', -11, 7.5); for (const dx of [-1.15, 0, 1.15]) for (const s of [-1, 1]) F('x:ochair', -11 + dx, 7.5 + s * 1.02, s > 0 ? PI : 0); F('o:tvT', -11, 10.75, PI, { y: 0.4, args: ['map'], ...N }); F('office/plant', -15.3, 10.2); F('office/drawers', -15.5, 6, PI / 2);
    for (const dx of [-4, -0.5]) for (const dz of [6, 9]) desk(dx, dz, dz < 7 ? PI : 0); desk(2.6, 7.4, -PI / 2); F('x:file', 3.6, 10.45, PI); F('x:file', 3.1, 10.45, PI); F('office/shelf', -5.6, 7.6, PI / 2);
    F('x:file', 5, 10.45, PI); F('x:file', 5.52, 10.45, PI); desk(7, 7.4, PI / 2); F('office/armchair', 9.2, 5, -0.7); desk(13, 7.4, -PI / 2); F('office/shelf', 15.55, 9.6, -PI / 2); F('office/plant', 10.6, 10.3);
    for (let i = 0; i < 5; i++) { F('o:rackT', -14.6 + i * 0.64, -8.4); F('o:rackT', -14.6 + i * 0.64, -4.8, PI); } F('o:upsT', -8.6, -9.6, -PI / 2);
    desk(-5, -3, PI); F('x:file', -7.65, -10.2, PI / 2); F('x:file', -7.65, -9.68, PI / 2); F('office/couch', -4.2, -10.2); F('office/ctable', -4.2, -8.9, PI / 2);
    desk(1.2, -8.2, PI); F('office/shelf', -1.55, -9, PI / 2); F('office/couch', 1.2, -1, PI); F('office/ctable', 1.2, -2.4, PI / 2); F('office/armchair', -0.6, -2.6, PI / 2); F('office/plant', 3.4, -10.4); F('office/paint', 1.2, -10.83, 0, { y: 1.7, s: 1.5, ...N });
    for (const [x, z] of [[9.2, -10], [9.2, -5.2], [15.2, -9.5], [15.2, -6.5], [15.2, -3]]) F('x:bunk', x, z); F('x:mtable', 12, -3.2, PI / 2, {}); F('x:locker', 9.2, 1.1, PI); F('office/bag', 13.8, 0.9);
    F('x:file', 5, -10.4); F('x:file', 5.52, -10.4); F('store/chest', 7.6, -10.5); F('store/mcrate', 7.4, -9.2, 0.2);

    // ───── 지하 ─────
    at(0);
    F('x:bars', -12, 8.1); F('x:bars', -7.5, 8.1); F('x:bunk', -14.6, 9.9, PI / 2); F('x:toilet', -11, 10.4, PI); F('office/schair', -9, 5.2, PI); F('store/can', -15.3, 4.8);
    for (const z of [5.5, 7.6, 9.7]) F('store/rack', -3.5, z, PI / 2); F('store/rack', 3.5, 6, -PI / 2); F('store/rack', 3.5, 8.1, -PI / 2);
    for (const [x, z, r] of [[0, 9.8, 0], [1.2, 9.7, 0.1], [-3.5, 5.5, 1.6], [-3.5, 7.6, 1.6], [3.5, 8.1, 1.5]]) { F('store/mcrate', x, z, r, { y: Math.abs(x) > 3 ? 0.88 : 0 }); if (Math.abs(x) < 3) F('store/mcrate', x + 0.05, z, r + 0.1, { y: 0.3 }); }
    F('x:boiler', 8, 8.8); F('x:boiler', 12.6, 8.8); F('store/power', 4.2, 6.5, PI / 2, { y: 1.3, ...N }); F('store/chest', 15.4, 5.2, -PI / 2);
    F('store/gen', 0.4, -8.6, 0, { s: 1.7 }); F('store/barrelR', -3.3, -10.2); F('store/barrelR', -2.6, -10.3, 1); F('store/propane', 3.4, -10.3); F('store/ubox', 3.6, -4.6, -PI / 2);
    F('x:pallet', -14.6, -9.6, 0); F('x:palletS', -13.1, -9.7, 0.05); F('x:pallet', -14.6, -8.2, 0.03); F('store/shelf', -6.2, -10.5); F('store/shelf', -9.4, -10.5); F('store/crate', -10.4, -3.6, 0.4); F('store/crate2', -10.2, -2.4, 0.2); F('store/barrel', -15.3, 0.6); F('store/barrel', -14.6, 0.8, 1);
    F('x:pallet', 9.7, -9.8, 0); F('x:palletS', 11.2, -9.8, 0.04); F('store/cart', 15, -6, PI / 2); F('store/shelf', 15.4, -2.6, -PI / 2); for (let i = 0; i < 3; i++) F('store/cement', 9.4, -4.3 + i * 0.03, PI / 2 + i * 0.1, { y: i * 0.17 }); F('store/crate', 5.2, -10.2, PI / 2); boxes(7.6, -10.3, 3, 0.1);
    for (const f of [1, 2]) { at(f); F('office/ext', -10, 3.7, PI); F('office/ext', 13.3, 1.9, 0); F('office/alarm', -10, 3.915, PI, { y: 1.45, ...N }); F('o:exitT', x1 - 0.2, 2.8, -PI / 2, N); }

    // ───── 마당 ─────
    B.yard({ holes: [[x0, x1, z0, z1]], pave: [[x0 - 1.5, x1 + 1.5, z1, z1 + 2.2], [x0 - 1.5, x1 + 1.5, z0 - 1.5, z0], [x0 - 1.5, x0, z0, z1], [x1, x1 + 1.5, z0, z1]] });
    slab2(10.2, 14.2, z0 - 4.5, z0 - 1.5, 0, 0.24, MT.pave, true);   // 하역장 앞 턱
    F('x:dumpster', 24, -9, -PI / 2); F('store/bag', 23, -7.2); F('store/bag', 23.5, -6.7, 1); F('x:pallet', 17.6, -14.5, 0.2); F('x:palletE', 6, -14.6, 0.4); F('store/barrel', 19, -11.6);
    for (let i = 0; i < 6; i++) F('x:parkstop', -13.5 + i * 2.7, z1 + 5.4 + (i > 1 && i < 5 ? 0 : 0), 0, N);
    at('out'); lamp(0, 3.0, z1 + 0.9, { h: 3, power: 0.5, dist: 9, ty: 0 }); lamp(12.2, 3.4, z0 - 0.9, { h: 3.4, power: 0.5, dist: 9, ty: 0 }); box(0, 3.05, z1 + 0.6, 2.6, 0.1, 1.2, MT.rail, false); box(12.2, 3.45, z0 - 0.6, 3, 0.1, 0.9, MT.rail, false);
    B.footprints.push({ x: 0, z: 0, w: x1 - x0, d: z1 - z0, rot: 0, c: '#5f656b' });
    const fe = B.escape({ f: 2, zd: 3.1, desc: '바깥 철계단 → 2층 복도 동쪽 끝. 위에서 아래로 훑음' });
    return { marks: [fe.mark], entries: [
      { id: 'front', name: '정문', x: 0, z: z1 + 4, yaw: 0, dx: 0, dz: z1, desc: '유리 양문 → 로비. 넓고 밝지만 안에서도 훤히 보임' },
      { id: 'side', name: '옆문', x: x1 + 4, z: 3.1, yaw: PI / 2, dx: x1, dz: 3.1, desc: '철문 하나 → 1층 복도 동쪽 끝. 조용히 들어가기 좋음' },
      { id: 'dock', name: '하역장', x: 12.2, z: z0 - 6, yaw: PI, dx: 12.2, dz: z0, desc: '높은 철 양문 → 1층 창고. 계단실과 가까움' }, fe.entry ] };
  },
};
