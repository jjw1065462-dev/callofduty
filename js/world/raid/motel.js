// 급습 맵 ④ 부두 옆 모텔: 지상 2층 · 방마다 남쪽 바깥 복도로 문이 열림 — 객실 8 + 사무실 · 세탁실 · 린넨실 (방마다 6.4m 너비, 문은 6.4m 간격)
//   진입구 4곳: 사무실 유리문 · 서쪽 바깥 계단 · 동쪽 바깥 계단 · 세탁실 뒷문
const x0 = -18, x1 = 6, z0 = -3.4, z1 = 3.8, zw = 5.7, FH = 3.0, PI = Math.PI, W = 4, BZ = -1.1;   // zw: 바깥 복도 끝 · W: 객실 너비 · BZ: 욕실 앞벽

export default {
  cfg: { x0, x1, z0, z1, FH, floors: [0, 3], roof: 6, g: 0, bound: 46, fl: ['1층', '2층'], stairs: [], inner: [[x0, x1, z0, z1]], dry: [[x0, x1, z0, zw]], yardLabel: '주차장', people: { sus: [5, 8], civ: [2, 4] }, planPad: [9.5, 9.5, 5.5, 10.5] },
  //   넓히기: 24 x 9.1m → 38.4 x 12m
  stretch: { x: [0, 1, 2, 3, 4, 5, 6].map(i => [x0 + i * W, -20 + i * 6.4]), z: [[z0, -4.6], [BZ, -1.7], [z1, 5.2], [zw, 7.2]] },
  fill: (r) => /0\d호$/.test(r.name) ? [[['home/table', 0, 0], ['home/chair', 0, -0.8], ['home/chair', 0, 0.8, Math.PI]], [['home/sofa2', 0, 0]]] : null,
  fillOk: (r, x, z) => z > r.z0 + 4.3,   // 침대와 TV 사이는 비워 둠 (욕실 · 옷 거는 칸으로 가는 길)
  sets: ['home', 'work', 'out', 'more'],
  town: { set: 'town', wac: 0.7, N: 'house cabin barn house', S: 'cabin fire house medic', W: 'house barn', E: 'cabin house house', gap: 9, d: 18, cars: ['sedan', 'pickup', 'van'], trees: ['oak', 'pine'] },
  lamp: 'round', lampColor: 0xffdcae,
  doors: { wood: ['teal'], metal: ['steelG', 'steel'], numbers: false },
  mats: ({ PB, FL }) => ({
    outW: PB('yellow_plaster', 0.35, 0xf6efe0), inW: PB('beige_wall_001', 0.5, 0xf6eee0), tileW: PB('long_white_tiles', 0.55), carpet: PB('carpet_grey', 0.5, 0xc09a86), bathF: PB('interior_tiles', 0.8), offF: PB('floor_tiles_06', 0.5, 0xe6e0d6),
    ceilP: FL(0xd8d2c2, 0.92), walk: PB('concrete_floor_worn_001', 0.4, 0xaaa69c), base: FL(0x3f6f70, 0.6), curtain: FL(0x7d4a3c, 0.9), cloth: FL(0x35606a, 0.9), woodP: FL(0x5b3f2b, 0.5),
  }),
  build(B) {
    const { MT, wall, slab, slab2, box, room, F, boxes, at, WH, lamp, rand } = B, IT = 0.14, all = [[x0, x1, z0, z1]], N = { c: false };
    slab(0, all, null, MT.carpet, MT.slabC, { gT: 'f0', gB: 'f0' }); slab(3, all, null, MT.carpet, MT.ceilP, { gT: 'f1', gB: 'f0' }); slab(6, all, null, MT.roofTop, MT.ceilP, { gT: 'out', gB: 'f1' });
    // 바깥 복도 (2층 판 · 지붕 차양) · 기둥 · 난간
    slab(3, [[x0, x1, z1, zw]], null, MT.walk, MT.ceilP, { gT: 'out', gB: 'out' }); at('out'); slab2(x0 - 0.4, x1 + 0.4, z1, zw + 0.5, 5.86, 6.0, MT.roofTop); slab2(x0 - 0.4, x1 + 0.4, zw + 0.42, zw + 0.5, 5.7, 6.06, MT.base); B.parapet(x0, x1, z0, z1, 6, 0.4, MT.outW);
    for (let i = 0; i <= 6; i++) box(x0 + 0.1 + i * (x1 - x0 - 0.2) / 6, 2.93, zw - 0.1, 0.14, 5.86, 0.14, MT.base); slab2(x0, x1, zw - 0.03, zw + 0.03, 2.72, 3.08, MT.base); B.railing(x0, 3, zw - 0.1, x1, 3, zw - 0.1, { mid: true, every: 2 });

    // 칸 배치: 1층 [세탁실, 101~103, 사무실 2칸] · 2층 [201~205, 린넨실] — 배치를 뒤집지 않아 옆방 문과 붙지 않음
    const bays = [['wash', 'r', 'r', 'r', 'off', 'off2'], ['r', 'r', 'r', 'r', 'r', 'linen']], guest = [];
    for (let f = 0; f < 2; f++) {
      const y = f * 3, g = 'f' + f; at(f);
      const s = [], n = [];
      bays[f].forEach((t, i) => { const a = i * W;
        if (t === 'r') { const k = 0; s.push(k ? [a + 2.65, a + 3.55, 'door', { no: `${f + 1}0${f ? i + 1 : i}호`, style: 'panel', lock: 0.3 }] : [a + 0.45, a + 1.35, 'door', { no: `${f + 1}0${f ? i + 1 : i}호`, style: 'panel', lock: 0.3 }], [k ? a + 0.5 : a + 1.75, k ? a + 2.25 : a + 3.5, 'win']); n.push([k ? a + 0.7 : a + 2.5, k ? a + 1.5 : a + 3.3, 'win', { sill: 1.6, head: 2.2, bars: -1 }]); }
        else if (t === 'wash') { s.push([a + 1.5, a + 2.45, 'door', { mat: 'metal', no: '세탁실', lock: 0.15 }]); n.push([a + 1.5, a + 2.45, 'door', { mat: 'metal', ext: true, lock: 0.4 }]); }
        else if (t === 'linen') s.push([a + 1.5, a + 2.45, 'door', { mat: 'metal', no: '린넨실', lock: 0.3 }]);
        else if (t === 'off') s.push([a + 0.35, a + 1.6, 'win', { sill: 0.6 }], [a + 1.9, a + 3.7, 'door', { dbl: true, mat: 'glass', ext: true, lock: 0 }]);
        else { s.push([a + 1.2, a + 3.4, 'win', { sill: 0.6 }]); n.push([a + 1.6, a + 2.8, 'win', { sill: 1.4 }]); } });
      const O = { gN: g, gP: 'out', gm: 'out', dado: [MT.woodP, null, 0.85] };
      wall(x0, z1, x1, z1, y, FH, 0.22, [MT.inW, MT.outW], s, O); wall(x0, z0, x1, z0, y, FH, 0.26, [MT.outW, MT.tileW], n, { gN: 'out', gP: g, gm: 'out' });
      wall(x0, z0, x0, z1, y, FH, 0.26, [MT.outW, MT.inW], [], { gN: 'out', gP: g }); wall(x1, z0, x1, z1, y, FH, 0.26, [MT.inW, MT.outW], f ? [] : [[4.2, 5.8, 'win']], { gN: g, gP: 'out', gm: 'out' });
      bays[f].forEach((t, i) => {
        const a = x0 + i * W, b = a + W, k = 0, da = { dado: [MT.woodP, MT.woodP, 0.85] };
        if (i) { if (t === 'off2') wall(a, z0, a, z1, y, WH, IT, MT.inW, [[2.2, 5.2, 'gap']], da); else wall(a, z0, a, z1, y, WH, IT, MT.inW, [[4.9, 5.75, 'door', { style: 'flush', lock: (f ? i === 2 || i === 4 : i === 1 || i === 3) ? 0.35 : 0.15, tint: 'white' }]], da); }   // 옆방으로 통하는 문이 줄줄이 (바깥 복도를 안 지나고 건물 끝까지)
        if (t !== 'r') return;
        // 욕실: 뒤쪽 2.1m · 옆에 옷 거는 칸
        const c0 = k ? a : a + 1.7, c1 = k ? a + 2.3 : b, xd = k ? c1 : c0;
        wall(c0, BZ, c1, BZ, y, WH, IT, [MT.tileW, MT.inW], [], { dado: [null, MT.woodP, 0.85] }); wall(xd, z0, xd, BZ, y, WH, IT, k ? [MT.tileW, MT.inW] : [MT.inW, MT.tileW], [[0.72, 1.6, 'door', { tint: 'white', style: 'flush', lock: 0.12 }]]);
        slab2(c0 + 0.07, c1 - 0.07, z0 + 0.13, BZ - 0.07, y, y + 0.012, MT.bathF);
        const no = `${f + 1}0${f ? i + 1 : i}`; room(`${no}호`, f, a, b, BZ, z1, { n: 1, dark: 0.4, nook: k ? [c1, b, z0, BZ] : [a, c0, z0, BZ] }); room(`${no}호 욕실`, f, c0, c1, z0, BZ, { n: 1, dark: 0.3, power: 0.3, color: 0xeef2f6 }); guest.push([f, i, k, a, b, c0, c1]);
      });
    }
    at(0); const ax = x0, ox = x0 + 4 * W; slab2(ax + 0.13, ax + W - 0.07, z0 + 0.13, z1 - 0.11, 0, 0.012, MT.offF); slab2(ox + 0.07, x1 - 0.13, z0 + 0.13, z1 - 0.11, 0, 0.012, MT.offF);
    room('세탁실', 0, ax, ax + W, z0, z1, { n: 1, color: 0xe8f0ff }); room('로비', 0, ox, ox + W, z0, z1, { n: 1, dark: 0.1 }); room('사무실', 0, ox + W, x1, z0, z1, { n: 1, dark: 0.25 }); room('린넨실', 1, x1 - W, x1, z0, z1, { n: 1, dark: 0.6 });
    room('1층 바깥 복도', 0, x0, x1, z1, zw, { n: 0, dark: 0 }); room('2층 바깥 복도', 1, x0, x1, z1, zw, { n: 0, dark: 0 });
    at('out'); for (const y of [0, 3]) for (let i = 0; i < 6; i++) { const x = x0 + 2 + i * 4; box(x, y + 2.72 , z1 + 0.9, 0.3, 0.05, 0.3, MT.lampOn, false); lamp(x, y + 2.66, z1 + 0.9, { power: 0.42, color: 0xffcf96, dist: 6.5, ty: y }); }

    // 바깥 복도 가림벽: 벽 쪽 · 난간 쪽에서 엇갈려 나와 38m 사선을 끊음
    for (const f of [0, 1]) for (const i of [2, 4]) { const x = x0 + i * W, o = { g: 'out', h: f ? 2.84 : 2.79, th: 0.16 }; B.screen(f, x, z1, x, z1 + 0.72, MT.outW, o); B.screen(f, x - 0.95, zw - 0.8, x - 0.95, zw - 0.08, MT.outW, o); }
    // ───── 객실 가구 ─────
    guest.forEach(([f, i, k, a, b, c0, c1], j) => {
      at(f); const q = k ? 1 : -1, wx = k ? a : b, X = (d) => wx + q * d, face = q > 0 ? PI / 2 : -PI / 2, ox2 = k ? b : a, Y = (d) => ox2 - q * d;   // X: 침대 머리 벽에서 · Y: 문 쪽 벽에서
      F('x:bed', X(1.08), 0.5, face); F('home/night', X(0.32), 1.75, face); F('x:desklamp', X(0.32), 1.75, face, { y: 0.7, ...N }); F('home/paint', X(0.1), 0.5, face, { y: 1.45, s: 1.2, ...N });
      F('home/tvstand', Y(0.42), j % 3 ? 0.5 : 0.7, -face, { s: 0.9 }); F('home/tv', Y(0.42), j % 3 ? 0.5 : 0.7, -face, { y: 0.75, c: false });
      if (j % 2) F('home/pchair', X(0.7), 3.0, face + 0.5); else F('home/side', X(0.6), 3.2, 0); if (j % 4 === 1) F('home/case1', X(1.6), 3.2, 0.4); if (j % 4 === 2) F('home/case2', Y(0.5), -0.6, 0.2); if (j % 5 === 3) boxes(X(0.6), 2.7, 3, 0.2, 'home');
      const cx = (c0 + c1) / 2, wa = k ? c0 : c1, Z = (d) => wa + q * d; F('x:shower', Z(0.52), BZ - 0.54, PI); F('x:toilet', Z(0.45), z0 + 0.5, 0); F('x:basin', Z(1.25), z0 + 0.36, 0);
      for (const s of [-1, 1]) F('x:curtain', (k ? a + 1.375 : a + 2.625) + s * 0.72, z1 - 0.2, PI, { y: 0.8, ...N });
    });
    at(0);
    for (let i = 0; i < 3; i++) F('x:washer', ax + 0.45, -2.3 + i * 0.64, PI / 2); F('x:washer', ax + 0.45, 1.6, PI / 2); F('home/bench', ax + 3.5, 0.2, PI / 2); F('home/bookshelf', ax + 3.6, -2.4, -PI / 2, { s: 0.85 }); F('home/can', ax + 0.6, 3.1);
    F('x:counter', ox + 2.5, -0.7, 0, { s: 0.7, sy: 1 }); F('x:ochair', ox + 1.4, -1.8, 0.2); F('home/sofa2', ox + 0.55, 1.9, PI / 2); F('home/plant', ox + 0.5, 3.2); F('x:vending', ox + 3.4, z0 + 0.6, 0, { c: true }); F('home/clock', ox + 1.4, z0 + 0.16, 0, { y: 2.1, ...N }); F('home/bookshelf', ox + 1.2, z0 + 0.45, 0, { s: 0.8 });
    F('home/table', x1 - 1.6, 1.2, 0, { s: 1.15 }); F('home/chair', x1 - 1.6, 0.4, 0); F('home/chair', x1 - 1.6, 2.1, PI); F('home/sofa', x1 - 0.62, -1.4, -PI / 2, { s: 0.85 }); F('home/hutch', ox + W + 0.45, -2.2, PI / 2, { s: 0.85 }); F('x:file', x1 - 0.5, 3.2, -PI / 2);
    at(1); for (const z of [-2.4, -0.8, 0.8]) F('home/bookshelf', x1 - 0.45, z, -PI / 2); boxes(x1 - 3.4, -2.7, 4, 0.1, 'home'); boxes(x1 - 2.7, -2.8, 3, 0.2, 'home'); F('home/bag', x1 - 3.4, 2.8);

    // ───── 바깥 계단 (서 · 동) · 얼음 기계 · 네온 간판 · 주차장 ─────
    at('out'); const L = 3 / Math.round(3 / 0.172) , run = 0.3, n = Math.round(3 / 0.172);
    B.straight({ x: x0 - n * run, z: zw - 0.95, dir: 1, y1: 3 }); B.straight({ x: x1 + n * run, z: zw - 0.95, dir: -1, y1: 3 });
    for (const [x, s] of [[x0, -1], [x1, 1]]) B.railing(x, 3, z1 + 0.02, x, 3, zw - 1.72, { every: 0.5 });
    F('x:ice', -17.3, z1 + 0.55, 0); F('home/ext', -6.2, z1 + 0.3, 0); F('home/ext', -6.2, z1 + 0.3, 0, { y: 3 }); F('home/pchair', -7.2, z1 + 0.6, 0.2, N); F('home/pchair', 0.6, z1 + 0.6, -0.2, { y: 3, c: false }); F('home/plant', 4.6, z1 + 0.5);
    for (let i = 0; i < 6; i++) F(i % 2 ? 'home/aircon2' : 'home/aircon', -15.4 + i * 4, z0 - 0.4, PI, N);
    B.band(x0 - 0.13, x1 + 0.13, z0 - 0.13, z1 + 0.11, 0, 0.55, 0.03, MT.base);
    B.yard({ holes: [all[0]], pave: [[x0 - 1, x1 + 1, z1, zw + 0.3], [x0 - 1, x1 + 1, z0 - 1.6, z0]], paveH: 0.06, far: [[-30, -60, 40, 18, 9], [20, -62, 36, 20, 12], [-62, -10, 18, 50, 8], [62, 0, 20, 60, 13], [-40, 62, 30, 16, 7], [34, 64, 34, 18, 10]] });
    for (let i = 0; i < 10; i++) F('x:parkstop', -15.6 + i * 3.1, zw + 1.6, 0, N); F('home/car', -14, zw + 4.9, 0.02); F('home/car', -4.8, zw + 5, PI); F('home/car', 7.6, zw + 4.8, 0.03); F('x:dumpster', -21, -7, PI / 2); F('home/bag', -19.6, -6.4); F('home/can', -15, z0 - 1.0);
    // 길가 간판
    for (const s of [-1, 1]) box(19 + s * 1.2, 3.2, 24, 0.2, 6.4, 0.2, MT.rail); box(19, 5.6, 24, 6, 1.7, 0.3, MT.base, false); for (const s of [1, -1]) B.signs.push({ x: 19, y: 5.6, z: 24 + s * 0.18, ry: s > 0 ? 0 : PI, n: [0, s], text: 'PIERSIDE MOTEL', hex: '#ff5a6e', w: 5.6, h: 1.1 });
    B.signs.push({ x: ox + 2.8, y: 2.72, z: zw + 0.06, ry: 0, n: [0, 1], text: 'OFFICE', hex: '#6fe0ff', w: 2.6, h: 0.3 });
    B.footprints.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, rot: 0, c: '#5f656b' });
    const wx = x0 - n * run, ex = x1 + n * run;
    return { host: (r) => /^\d0\d호$/.test(r.name), marks: [{ f: -1, x0: wx, x1: x0, z0: zw - 1.7, z1: zw - 0.2, up: 1 }, { f: -1, x0: x1, x1: ex, z0: zw - 1.7, z1: zw - 0.2, up: -1 }], entries: [
      { id: 'office', name: '사무실', x: ox + 2.8, z: zw + 4, yaw: 0, dx: ox + 2.8, dz: z1, desc: '유리 양문 → 로비. 1층 객실 문이 모두 바깥 복도에 늘어서 있음' },
      { id: 'west', name: '서쪽 계단', x: wx - 1.2, z: zw - 0.95, yaw: -PI / 2, dx: x0, dz: zw - 0.95, open: true, desc: '바깥 계단 → 2층 201호 앞. 지붕 아래 복도를 한 줄로 전진' },
      { id: 'east', name: '동쪽 계단', x: ex + 1.2, z: zw - 0.95, yaw: PI / 2, dx: x1, dz: zw - 0.95, open: true, desc: '바깥 계단 → 2층 린넨실 앞. 사무실 바로 위' },
      { id: 'back', name: '세탁실 뒷문', x: ax + 2, z: z0 - 4, yaw: PI, dx: ax + 2, dz: z0, desc: '철문 → 1층 세탁실. 복도 서쪽 끝으로 조용히 나옴' } ] };
  },
};
