// 급습 맵 ② 해안가 낡은 아파트: 지상 3층 · 북쪽에 긴 복도, 남쪽에 층마다 4세대 — 방 약 40개
//   세대: 거실+주방 · 안방 · 욕실 (좌우가 번갈아 뒤집힘) · 가운데 꺾인 계단실
//   진입구 4곳: 동쪽 바깥 비상계단(2층 복도) · 북쪽 현관(유리 양문 → 1층 복도 가운데) · 서쪽 복도 끝 비상문 · 남쪽 102호 베란다 유리문
const x0 = -17, x1 = 17, z0 = -5.2, zc = -3.2, z1 = 5.2, FH = 3.0, PI = Math.PI;
const S = { x0: -2.2, x1: 2.2, door: zc, run: -1.0, land: 2.0, back: z1 };
const U = [[-17, 1], [-9.6, -1], [2.2, 1], [9.6, -1]], UW = 7.4, LW = 4.3, BZ = -1.0;   // 세대 왼쪽 x · 방향(1 = 거실이 왼쪽) / 너비 / 거실 너비 / 욕실 안쪽 벽

export default {
  cfg: { x0, x1, z0, z1, FH, floors: [0, 3, 6], roof: 9, g: 0, bound: 46, fl: ['1층', '2층', '3층'], stairs: [S], inner: [[x0, x1, z0, z1]], yardLabel: '주차장', people: { sus: [6, 10], civ: [3, 5] }, planPad: [7, 12.5, 6.8, 6.6] },
  //   넓히기: 34 x 10m → 46 x 13.5m (세대마다 방이 따로 떨어지게 · 계단은 그대로)
  stretch: { x: [[-17, -23.4], [-12.7, -17.2], [-9.6, -12.7], [-6.5, -8.3], [-2.2, -2.2], [2.2, 2.2], [6.5, 8.3], [9.6, 12.7], [12.7, 17.2], [17, 23.4]], z: [[-5.2, -5.8], [-3.2, -3.2], [-1, -0.2], [2, 2.8], [5.2, 7.9]] },
  fill: (r) => /거실/.test(r.name) ? [[['home/table', 0, 0], ['home/wchair', 0, -0.85], ['home/wchair', 0, 0.85, Math.PI]], [['home/sofa2', 0, 0]], [['home/bookshelf', 0, 0], ['home/bookshelf', 0, -0.4, Math.PI]]] : null,
  sets: ['home', 'work', 'out', 'more'],
  town: { set: 'town', wac: 0.4, N: 'rowA rowB rowC rowD rowE', S: 'rowD medic rowE rowB rowC medic', W: 'rowB rowE rowA rowC', E: 'medic mill rowA', gap: 0.3, d: 15, cars: ['sedan', 'van', 'sedan'], trees: ['broad', 'oak'], sky: [['offF', -60, -140, 0], ['towB', 90, -190, 0], ['offA', 110, 130, 0]] },
  lamp: 'round', lampColor: 0xffe6c0,
  doors: { wood: ['white', 'oak'], metal: ['steelG', 'steelB'], numbers: false },
  mats: ({ PB, FL }) => ({
    outW: PB('painted_worn_brick', 0.5, 0xf0ece0), hallW: PB('white_plaster_02', 0.4, 0xeeeae0), paper: PB('wallpaper_old', 0.42, 0xf4ecdc), tileW: PB('long_white_tiles', 0.55), conc2: PB('white_plaster_02', 0.4, 0xb8b4aa),
    hallF: PB('terrazzo_grey', 0.42, 0xc8c2b6), lamin: PB('laminate_floor_03', 0.42, 0xe0d2c0), lino: PB('linoleum_old', 0.6), bathF: PB('interior_tiles', 0.8, 0xc8ccce),
    ceilP: FL(0xd6d1c4, 0.92), dado: FL(0x5d7a72, 0.55), veranda: FL(0xb9b4a6, 0.8), curtain: FL(0x9a8468, 0.9), cloth: FL(0x7b5a58, 0.9),
  }),
  build(B) {
    const { MT, wall, slab, slab2, box, room, F, boxes, at, WH, lamp, rand } = B, IT = 0.14, all = [[x0, x1, z0, z1]], HOLE = [S.x0, S.x1, S.run, S.back], N = { c: false }, fl = this.cfg.floors;
    slab(0, all, null, MT.hallF, MT.slabC, { gT: 'f0', gB: 'f0' }); for (const f of [1, 2]) slab(fl[f], all, [HOLE], MT.hallF, MT.ceilP, { gT: 'f' + f, gB: 'f' + (f - 1) }); slab(9, all, null, MT.roofTop, MT.ceilP, { gT: 'out', gB: 'f2' });
    at('out'); B.parapet(x0, x1, z0, z1, 9, 1.0, MT.outW); box(0, 10.3, 2.5, 4.8, 2.6, 5.4, MT.outW); for (const x of [-12, 9]) { box(x, 9.9, 0.5, 1.6, 1.2, 1.6, MT.shed); }

    const D = (a, o = {}) => [a, a + 0.9, 'door', o], units = [];
    for (let f = 0; f < 3; f++) {
      const y = fl[f], g = 'f' + f, Win = (a, w = 1.8, o = {}) => [a, a + w, 'win', o]; at(f);
      // 바깥벽: 북쪽 = 복도 창 줄 (1층 가운데 현관) · 남쪽 = 베란다 창
      const n = []; for (const x of [1, 4.4, 7.8, 11.2, 20.6, 24, 27.4, 30.8]) n.push(Win(x, 2.2, { sill: 1.05, head: 2.2 })); if (f) n.push(Win(15.9, 2.2, { sill: 1.05 })); else n.push([16, 18, 'door', { dbl: true, mat: 'glass', ext: true, lock: 0 }]);
      wall(x0, z0, x1, z0, y, FH, 0.26, [MT.outW, MT.hallW], n, { gN: 'out', gP: g, gm: 'out', dado: [null, MT.dado, 1.0] });
      const s = []; U.forEach(([u, k], i) => { const L = k > 0 ? u : u + UW - LW, Rm = k > 0 ? u + LW : u; const sl = !f && i === 1 ? [L + 1.2 - x0, L + 2.2 - x0, 'door', { mat: 'glass', ext: true, lock: 0.3 }] : Win(L + 0.8 - x0, 2.6, { sill: 0.5, head: 2.25, bars: f ? 0 : 1 }); s.push(sl, Win(Rm + 0.65 - x0, 1.8, { bars: f ? 0 : 1 })); });
      s.push(Win(16.2, 1.6, { sill: f ? 1.0 : 1.9, head: f ? 2.2 : 2.6 }));
      wall(x0, z1, x1, z1, y, FH, 0.26, [MT.paper, MT.outW], s, { gN: g, gP: 'out', gm: 'out' });
      wall(x0, z0, x0, z1, y, FH, 0.26, [MT.outW, MT.hallW], f ? [Win(0.5, 1.0)] : [[0.5, 1.45, 'door', { mat: 'metal', tint: 'steelG', ext: true }]], { gN: 'out', gP: g, gm: 'out' });
      wall(x1, z0, x1, z1, y, FH, 0.26, [MT.hallW, MT.outW], f === 1 ? [[0.55, 1.5, 'door', { mat: 'metal', tint: 'steelG', ext: true, lock: 0.45 }]] : [Win(0.5, 1.0)], { gN: g, gP: 'out', gm: 'out' });
      // 복도 ↔ 세대: 현관 철문 (호실 번호)
      const dw = [], sw = []; U.forEach(([u, k], i) => { const L = k > 0 ? u : u + UW - LW; dw.push([L + (k > 0 ? 1.35 : 2.0) - x0, L + (k > 0 ? 2.3 : 2.95) - x0, 'door', { mat: 'metal', style: 'plain', no: `${f + 1}0${i + 1}호`, lock: 0.3 }]); });
      const W = (a, b, ops) => wall(a, zc, b, zc, y, WH, IT, [MT.hallW, MT.paper], ops, { dado: [MT.dado, null, 1.0] });
      W(x0, S.x0, dw.slice(0, 2)); W(S.x1, x1, dw.slice(2).map(o => [o[0] - (S.x1 - x0), o[1] - (S.x1 - x0), o[2], o[3]]));
      wall(S.x0, zc, S.x1, zc, y, WH, IT, [MT.hallW, MT.conc2], [[0.5, 1.45, 'door', { mat: 'metal', tint: 'steel', style: 'window', lock: 0.1 }]], { gN: g, gP: 'st', gm: 'st', dado: [MT.dado, null, 1.0] });
      wall(S.x0, zc, S.x0, z1, y, WH, IT, [MT.paper, MT.conc2], [], { gN: g, gP: 'st' }); wall(S.x1, zc, S.x1, z1, y, WH, IT, [MT.conc2, MT.paper], [], { gN: 'st', gP: g });
      // 세대 안
      const thru = [[3.95, 4.85, 'door', { style: 'flush', lock: 0.3, tint: 'oak' }]];   // 조직원들이 옆 세대로 벽을 터서 낸 문 (층마다 두 곳: 복도를 안 지나고 옆 세대로)
      wall(U[1][0], zc, U[1][0], z1, y, WH, IT, MT.paper, thru); wall(U[3][0], zc, U[3][0], z1, y, WH, IT, MT.paper, thru);
      U.forEach(([u, k], i) => {
        const no = `${f + 1}0${i + 1}`, L0 = k > 0 ? u : u + UW - LW, L1 = L0 + LW, R0 = k > 0 ? L1 : u, R1 = R0 + UW - LW, xm = k > 0 ? L1 : L0;
        // 욕실 문은 벽(xm)의 북쪽, 안방 문은 가운데
        const mats = k > 0 ? [MT.paper, MT.tileW] : [MT.tileW, MT.paper];
        wall(xm, zc, xm, BZ, y, WH, IT, mats, [[0.7, 1.58, 'door', { tint: 'white', style: 'flush', lock: 0.12 }]]); wall(xm, BZ, xm, z1, y, WH, IT, MT.paper, [D(1.9, { hinge: 0 })]);
        wall(R0, BZ, R1, BZ, y, WH, IT, [MT.tileW, MT.paper]);
        const e = 0.075; slab2(L0 + e, L1 - e, zc + e, z1 - 0.13, y, y + 0.012, MT.lamin); slab2(R0 + e, R1 - e, BZ + e, z1 - 0.13, y, y + 0.012, MT.lamin); slab2(R0 + e, R1 - e, zc + e, BZ - e, y, y + 0.012, MT.bathF);
        slab2(L0 + e, L1 - e, zc + e, zc + 1.05, y + 0.012, y + 0.016, MT.bathF);   // 현관 바닥 타일
        const r1 = room(`${no}호 거실`, f, L0, L1, zc, z1, { n: 2, power: 0.36 }), r2 = room(`${no}호 안방`, f, R0, R1, BZ, z1, { n: 1, dark: 0.45, power: 0.36 }); room(`${no}호 욕실`, f, R0, R1, zc, BZ, { n: 1, dark: 0.3, power: 0.3, color: 0xe8f0ff });
        units.push([f, i, k, L0, L1, R0, R1, no]);
      });
      room(`${f + 1}층 복도`, f, x0, x1, z0, zc, { n: 4, dark: f === 2 ? 0.5 : 0.2, color: 0xe6efe0, power: 0.36 });
      lamp(-1.2, y + WH - 0.1, -2.4, { color: 0xe8f0ff, power: 0.34, ty: y, f });
    }
    at('st'); B.railing(S.x0 + 0.08, 6, S.run, -0.1, 6, S.run); box(0, 4.5, (S.run + S.land) / 2, 0.2, 9, S.land - S.run, MT.conc2); for (const y of [0, 3]) B.stairs(S, y, FH);

    // ───── 세대 가구: 살림살이 4종 (빈집 · 노부부 · 자취방 · BLACK TIDE 작업장) ─────
    for (const [f, i, k, L0, L1, R0, R1] of units) {
      at(f); const kind = (f * 5 + i * 3 + Math.floor(f / 2)) % 4, outX = k > 0 ? L0 : L1, inX = k > 0 ? L1 : L0, q = k > 0 ? 1 : -1, w = (d) => outX + q * d, m = (d) => inX - q * d, face = q > 0 ? PI / 2 : -PI / 2;   // w: 바깥(옆집) 벽에서 · m: 안쪽 벽에서 · face: 바깥 벽에 등진 방향
      const far = k > 0 ? R1 : R0, b = (d) => far - q * d, bf = -face, veranda = !f && i === 1;
      F('x:kitchen', w(0.42), -1.05, face); F('home/stove', w(0.42), 0.2, face, { s: 1 }); F('x:hood', w(0.3), 0.2, face, N); F('x:fridge', w(0.42), -2.42, face);
      F('x:shoes', m(1.0), -2.95, 0, N); if (rand() < 0.7) F('home/power', m(0.12), -1.9, -face, { y: 1.5, s: 0.7, ...N });
      F('x:toilet', b(0.42), zc + 0.55, 0); F('x:basin', b(1.35), zc + 0.32, 0); F('x:shower', b(0.52), BZ - 0.54, PI);
      for (const s of [-1, 1]) { F('x:curtain', (R0 + R1) / 2 + s * 1.05, z1 - 0.2, PI, { y: 0.78, ...N }); if (!veranda) F('x:curtain', (L0 + L1) / 2 + s * 1.45, z1 - 0.2, PI, { y: 0.55, ...N }); }
      if (kind === 0) {   // 빈집: 이삿짐
        F('home/case1', w(0.6), 2.4, 0.3); F('home/case2', w(1.3), 2.3, -0.4); boxes(w(0.6), 3.6, 3, 0.2, 'home'); boxes(w(1.3), 4.2, 2, 1, 'home'); F('home/pchair', m(1.2), 2.6, -face * 0.8); F('home/bag', m(0.6), 4.5);
        F('home/bedframe', b(0.65), 3.2, PI); boxes(b(0.7), 1.2, 2, 0.1, 'home'); F('home/bookshelf', b(0.85), BZ + 0.4, 0);
      } else if (kind === 1) {   // 오래 산 집
        F('home/sofa2', w(0.55), 2.9, face); F('home/side', w(0.45), 4.1, face); F('home/tvstand', m(0.5), 3.4, -face); F('home/tv', m(0.5), 3.4, -face, { y: 0.83, c: false }); F('x:rug', (L0 + L1) / 2, 3.1, PI / 2, N); F('home/table', (L0 + L1) / 2 + q * 0.3, 0.4, PI / 2); F('home/wchair', (L0 + L1) / 2 + q * 0.3, -0.45, 0); F('home/wchair', (L0 + L1) / 2 + q * 0.3, 1.25, PI);
        F('home/paint', w(0.14), 2.9, face, { y: 1.5, s: 1.2, ...N }); F('home/clock', m(0.1), 1.9, -face, { y: 2.0, ...N }); F('home/plant', w(0.4), 4.75, 0.5);
        F('x:bed', b(0.98), 3.0, bf); F('home/hutch', b(1.06), BZ + 0.42, 0, { s: 0.95 }); F('home/night', b(0.32), 4.65, bf); F('x:desklamp', b(0.32), 4.65, bf, { y: 0.7, ...N });
      } else if (kind === 2) {   // 자취방
        F('home/daybed', w(0.5), 2.9, face); F('home/tvstand', m(0.5), 2.9, -face); F('home/tv', m(0.5), 2.7, -face, { y: 0.83, c: false }); F('home/table', (L0 + L1) / 2 + q * 0.2, 0.7, 0); F('home/pchair', (L0 + L1) / 2 + q * 0.2, 1.5, PI); F('home/micro', w(0.36), -1.7, face, { y: 0.9, c: false }); F('home/bag', w(0.4), 4.4); boxes(m(0.5), 4.6, 2, 0.4, 'home');
        F('x:bed', b(0.98), 3.0, bf); F('x:wardrobe', b(0.95), BZ + 0.4, 0); F('home/bookshelf', R0 + (R1 - R0) / 2 - q * 0.6, z1 - 0.5, PI, { s: 0.8, y: 0, sy: 0.42 }); F('home/case1', b(2.2), 0.6, 0.6);
      } else {   // 작업장: 상자 · 탁자
        F('home/bench', (L0 + L1) / 2, 2.6, PI / 2, { sy: 1.35 }); F('home/chair', (L0 + L1) / 2 + q * 0.75, 2.4, -face); F('home/chair', (L0 + L1) / 2 - q * 0.75, 3, face); boxes(w(0.5), 1.4, 4, 0.1, 'home'); boxes(w(0.5), 2.1, 3, 0.2, 'home'); boxes(w(1.1), 4.5, 2, 1.4, 'home'); F('home/sofa', w(0.62), 3.6 , face, { s: 0.8 }); F('home/case2', m(0.5), 4.4, 1.2); F('home/propane', m(0.4), 2.6, 0);
        F('home/bedframe', b(0.65), 3.2, PI); F('home/bedframe', b(2.1), 3.2, PI, { s: 0.95 }); F('home/commode', b(0.75), BZ + 0.38, 0); F('home/tv', b(0.75), BZ + 0.4, 0, { y: 1.21, c: false });
      }
    }
    // ───── 복도 살림: 자전거 대신 화분 · 상자 · 소화기 · 우편함 ─────
    for (let f = 0; f < 3; f++) { at(f); F('home/ext', -3, zc - 0.35, PI); F('home/ext', 13.2, zc - 0.35, PI); F('home/power', 3.4, zc - 0.1, PI, { y: 1.2, ...N }); F('home/plant', -6 + f * 3, zc - 0.45, f); if (f !== 1) F('home/pchair', 8.6 - f * 14, zc - 0.5, PI + 0.4); boxes(f ? 16.4 : 15.8, z0 + 0.6, 2 + f, 0.2, 'home'); if (f) F('home/bag', -16.3, zc - 0.5); }
    at(0); F('x:mail', 3.9, z0 + 0.27, 0, N); F('home/bag', 4.4, zc - 0.4, 0.6);

    // ───── 바깥: 층 띠 · 베란다 판 · 실외기 · 주차장 ─────
    at('out'); for (const y of [2.86, 5.86, 8.86]) B.band(x0 - 0.13, x1 + 0.13, z0 - 0.13, z1 + 0.13, y, 0.2, 0.07, MT.veranda); B.band(x0 - 0.13, x1 + 0.13, z0 - 0.13, z1 + 0.13, 0, 0.5, 0.04, MT.conc);
    for (const y of [3, 6]) U.forEach(([u, k], i) => { const L = k > 0 ? u : u + UW - LW, yy = y; slab2(L + 0.3, L + LW - 0.3, z1 + 0.13, z1 + 0.95, yy - 0.02, yy + 0.1, MT.veranda); B.railing(L + 0.34, yy, z1 + 0.9, L + LW - 0.34, yy, z1 + 0.9, { every: 0.5 }); for (const s of [0.34, LW - 0.34]) B.railing(L + s, yy, z1 + 0.15, L + s, yy, z1 + 0.9, { every: 0.8 }); B.F(i % 2 ? 'home/aircon2' : 'home/aircon', L + 0.9, z1 + 0.55, 0, { y: yy + 0.1, c: false }); });
    B.yard({ holes: [[x0, x1, z0, z1]], pave: [[x0 - 1.4, x1 + 1.4, z1, z1 + 1.8], [x0 - 1.4, x1 + 1.4, z0 - 2.2, z0], [x0 - 1.4, x0, z0, z1], [x1, x1 + 1.4, z0, z1]], paveH: 0.06, far: [[-28, -62, 34, 14, 15], [16, -64, 34, 14, 15], [-62, -4, 14, 46, 12], [62, 6, 16, 50, 9], [-36, 64, 26, 14, 9], [36, 64, 30, 14, 18]] });
    F('home/aircon', -5.6, z1 + 0.6, 0, N); F('home/aircon2', 13.4, z1 + 0.6, 0, N); box(0, 2.75, z0 - 1.0, 3.4, 0.14, 1.9, MT.veranda, false); for (const s of [-1.5, 1.5]) box(s, 1.34, z0 - 1.8, 0.14, 2.68, 0.14, MT.rail);
    F('home/car', -10, 13.5, 0.03); F('home/car', 7.4, 13.3, PI); for (let i = 0; i < 8; i++) F('x:parkstop', -13 + i * 3.4 + (i > 3 ? 2 : 0), 10.6, 0, N); F('x:dumpster', 21.5, -8, -PI / 2); F('home/bag', 20.4, -6); F('home/bag', 21.2, -5.6, 2); F('home/can', -20.5, -6.5); F('home/can', -20.4, -5.4, 1); F('home/bench', -15, z0 - 1.6); F('home/bench', 9, z0 - 1.6);
    lamp(0, 2.62, z0 - 1.0, { h: 2.6, power: 0.5, dist: 9, ty: 0 }); lamp(x0 - 0.6, 2.7, -4.2, { h: 2.7, power: 0.35, dist: 7, ty: 0, color: 0xffd9a8 }); box(x0 - 0.35, 2.75, -4.2, 0.4, 0.1, 0.3, MT.rail, false);
    B.footprints.push({ x: 0, z: 0, w: x1 - x0, d: z1 - z0, rot: 0, c: '#5f656b' });
    const vx = (U[1][0] + UW - LW) + 1.7;
    const fe = B.escape({ f: 1, zd: z0 + 1.025, desc: '바깥 철계단 → 2층 복도 동쪽 끝. 세대 문 네 개가 한 줄로 보임' });
    return { host: (r) => r.f > 0 && /안방/.test(r.name), marks: [fe.mark], entries: [
      { id: 'front', name: '현관', x: 0, z: z0 - 5, yaw: PI, dx: 0, dz: z0, desc: '유리 양문 → 1층 복도 가운데. 계단실 문이 바로 앞' },
      { id: 'west', name: '비상문', x: x0 - 4, z: -4.2, yaw: -PI / 2, dx: x0, dz: -4.2, desc: '철문 → 1층 복도 서쪽 끝. 복도 전체가 긴 사선' },
      { id: 'veranda', name: '102호 베란다', x: vx, z: z1 + 4.5, yaw: 0, dx: vx, dz: z1, desc: '유리문 → 102호 거실로 바로. 세대 하나를 먼저 확보' }, fe.entry ] };
  },
};
