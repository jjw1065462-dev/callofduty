// 급습 맵 ⑤ 애시그로브 중학교 (미국 오하이오주 · 가상의 학교): 2층 본관 · 서관 + 카페테리아동(위층 도서관) + 두 층 높이 체육관 (약 92 x 52m, 방 50여 개)
//   대부분 대피했지만 교직원과 어린이 몇 명이 빠져나오지 못함 (어린이: 교실 · 도서관 …에 앉아 있음 — modes/raidPeople.js)
//   남쪽 본관(긴 복도) — 서관(복도 하나 더) — 가운데 안뜰 — 북동 카페테리아동 — 동쪽 체육관이 ㅁ 자로 이어져 어느 쪽에서든 돌아 들어올 수 있음
import { cellsOf, cfgOf, build } from './plan.js';
import { bigExtras } from './bigProps.js';

const PI = Math.PI, DG = ['dado', 1.15];
const stairs = [
  { x0: -14.4, x1: -10, door: 13, run: 10.9, land: 7.0, back: 4 },          // 중앙 계단 (본관 복도 북쪽)
  { x0: 13.6, x1: 18, door: 13, run: 10.9, land: 7.0, back: 4 },            // 동쪽 계단 (체육관 옆)
  { x0: -37.4, x1: -33.4, door: -18.6, run: -20.6, land: -24.4, back: -26.4 },   // 서관 북쪽 끝 계단
];
const CL = { fl: 'wood', dado: DG, n: 2, rows: 2, dark: 0.4 }, CO = { fl: 'tile', dado: DG, n: 3, dark: 0.45, win: 0 }, WC = { w: 'wc', fl: 'wcF', win: { w: 0.9, sill: 1.6, head: 2.3, every: 4 }, n: 1 };
const cells = cellsOf([
  // ── 1층 본관 남쪽
  ['교실 101', 0, -46, -36, 16.6, 26, CL], ['교실 102', 0, -36, -26, 16.6, 26, CL], ['교실 103', 0, -26, -16, 16.6, 26, CL],
  ['중앙 현관', 0, -16, -4, 16.6, 26, { g: 'lob', fl: 'tile', dado: DG, n: 3, rows: 2, dark: 0.1, win: 0 }],
  ['학교 사무실', 0, -4, 6, 16.6, 26, { fl: 'lino', n: 2, rows: 2 }], ['교장실', 0, 6, 12, 16.6, 26, { fl: 'wood', w: 'w2', n: 2 }], ['보건실', 0, 12, 18, 16.6, 26, { fl: 'lino', n: 2 }],
  // ── 1층 본관 북쪽
  ['과학실', 0, -46, -37.4, 4, 13, { ...CL, fl: 'lino', win: 0 }], ['교실 104', 0, -33.4, -23.8, 4, 13, CL], ['남자 화장실', 0, -23.8, -19.1, 4, 13, WC], ['여자 화장실', 0, -19.1, -14.4, 4, 13, WC],
  ['방송실', 0, -10, -4.6, 4, 13, { fl: 'carpet', n: 2, win: 0 }], ['상담실', 0, -4.6, 0.8, 4, 13, { fl: 'carpet', w: 'w2', n: 2, win: 0 }], ['인쇄실', 0, 4.8, 13.6, 4, 13, { fl: 'lino', n: 2, win: 0 }],
  // ── 1층 복도
  ['1층 서쪽 복도', 0, -46, -16, 13, 16.6, { ...CO, n: 5 }], ['1층 중앙 복도', 0, -16, -4, 13, 16.6, { ...CO, g: 'lob', n: 2, dark: 0.1 }], ['1층 동쪽 복도', 0, -4, 18, 13, 16.6, { ...CO, n: 4 }],
  ['서관 1층 복도', 0, -37.4, -33.4, -18.6, 13, { ...CO, n: 6 }], ['카페테리아 복도', 0, 0.8, 4.8, 4, 13, { ...CO, n: 2 }],
  // ── 1층 서관
  ['기술실', 0, -46, -37.4, -26.4, -16, { ...CL, fl: 'conc' }], ['미술실', 0, -46, -37.4, -16, -5, CL], ['연극 교실', 0, -46, -37.4, -5, 4, CL],
  ['교실 105', 0, -33.4, -24, -26.4, -16.2, { ...CL, win: { side: 'E' } }], ['교실 106', 0, -33.4, -24, -16.2, -6.2, CL], ['토론 교실', 0, -33.4, -24, -6.2, 4, CL],
  // ── 1층 카페테리아 · 체육관
  ['카페테리아', 0, -8, 18, -14, 4, { fl: 'tile', dado: DG, n: 5, rows: 3, dark: 0.3, dist: 6.5 }], ['조리실', 0, -8, 8, -22, -14, { w: 'wc', fl: 'wcF', n: 3, rows: 2 }], ['식자재 창고', 0, 8, 18, -22, -14, { fl: 'conc', w: 'concW', n: 2, win: 0 }],
  ['체육관', 0, 18, 46, -4, 26, { up: 1, fl: 'gym', dado: ['gymD', 1.6], n: 4, rows: 3, dark: 0.3, style: 'bay', y: 5.6, dist: 13, power: 1.0, win: { f: 1, w: 2.4, every: 4, sill: 0.9, head: 2.3, shut: 0.2 } }],
  ['무대 뒤', 0, 26, 38, -12, -4, { fl: 'wood', w: 'concW', n: 2, win: 0 }], ['탈의실', 0, 18, 26, -12, -4, { w: 'wc', fl: 'wcF', n: 2, win: 0 }], ['체육 창고', 0, 38, 46, -12, -4, { fl: 'conc', w: 'concW', n: 2, win: 0, dark: 0.7 }],
  // ── 2층 본관
  ['교실 201', 1, -46, -36, 16.6, 26, CL], ['교실 202', 1, -36, -26, 16.6, 26, CL], ['교실 203', 1, -26, -16, 16.6, 26, CL], ['교사 업무실', 1, -16, -1, 16.6, 26, { fl: 'lino', n: 3, rows: 2, dark: 0.25 }], ['컴퓨터실', 1, -1, 10, 16.6, 26, { ...CL, fl: 'carpet' }], ['학생회실', 1, 10, 18, 16.6, 26, CL],
  ['생물실', 1, -46, -37.4, 4, 13, { ...CL, fl: 'lino', win: 0 }], ['교실 204', 1, -33.4, -23.8, 4, 13, CL], ['남자 화장실', 1, -23.8, -19.1, 4, 13, WC], ['여자 화장실', 1, -19.1, -14.4, 4, 13, WC],
  ['교사 휴게실', 1, -10, 0.8, 4, 13, { fl: 'carpet', w: 'w2', n: 2, win: 0 }], ['음악실', 1, 4.8, 13.6, 4, 13, { fl: 'wood', w: 'w2', n: 2, win: 0 }],
  ['2층 서쪽 복도', 1, -46, -16, 13, 16.6, { ...CO, n: 5 }], ['2층 동쪽 복도', 1, -16, 18, 13, 16.6, { ...CO, n: 6 }], ['서관 2층 복도', 1, -37.4, -33.4, -18.6, 13, { ...CO, n: 6 }], ['도서관 복도', 1, 0.8, 4.8, 4, 13, { ...CO, n: 2 }],
  // ── 2층 서관
  ['교실 205', 1, -46, -37.4, -26.4, -16, { ...CL, win: { side: 'W' } }], ['교실 206', 1, -46, -37.4, -16, -5, CL], ['스페인어 교실', 1, -46, -37.4, -5, 4, CL], ['교실 207', 1, -33.4, -24, -26.4, -16.2, { ...CL, win: { side: 'E' } }], ['교실 208', 1, -33.4, -24, -16.2, -6.2, CL], ['자료실', 1, -33.4, -24, -6.2, 4, { fl: 'lino', n: 2 }],
  // ── 2층 도서관
  ['도서관', 1, -8, 18, -14, 4, { fl: 'carpet', w: 'w2', n: 5, rows: 3, dark: 0.35, dist: 6.5 }], ['서고', 1, -8, 8, -22, -14, { fl: 'conc', n: 3, dark: 0.6 }], ['시청각실', 1, 8, 18, -22, -14, { fl: 'carpet', w: 'w2', n: 2, dark: 0.6, win: 0 }],
]);
const M = { mat: 'metal' }, D2 = { dbl: true, mat: 'metal', lock: 0.12 }, pair = (f, x, z) => [[f, x - 3.4, z, { hinge: 1 }], [f, x + 3.4, z, {}]], pairZ = (f, x, z) => [[f, x, z - 3.2, { hinge: 1 }], [f, x, z + 3.2, {}]];
const both = (list) => list.flatMap(d => [[0, ...d], [1, ...d]]);
const doors = [
  ...both([[-12.2, 13, M], [15.8, 13, M], [-35.4, -18.6, M], [-21.4, 13, {}], [-16.7, 13, {}], [2.8, 13, D2]]),
  ...[0, 1].flatMap(f => [...pair(f, -41, 16.6), ...pair(f, -31, 16.6), ...pair(f, -21, 16.6), [f, -30.8, 13, {}], ...pairZ(f, -37.4, -21).slice(1), ...pairZ(f, -37.4, -10.5), ...pairZ(f, -37.4, -0.5).slice(1), [f, -37.4, 7, {}], [f, -33.4, -14.8, {}], [f, -33.4, -8, {}], [f, -33.4, -1, {}], [f, -28.7, -16.2, { lock: 0.4 }]]),
  [0, -33.4, 8.4, { lock: 0.3 }], [1, -33.4, 8.4, { lock: 0.3 }],
  // 1층
  [0, -10, 26, { dbl: true, mat: 'glass', ext: true, lock: 0, w: 2.2 }], [0, -46, 14.8, { mat: 'metal', ext: true, dbl: true }], [0, 32, 26, { mat: 'metal', ext: true, dbl: true, tall: true, w: 2.4 }], [0, 13, -22, { mat: 'metal', ext: true, dbl: true, tall: true, w: 2.2 }], [0, -8, -5, { mat: 'metal', ext: true, dbl: true }], [0, -24, -1, { mat: 'metal', ext: true, lock: 0.5 }],
  [0, -16, 14.8, { ...D2, lock: 0 }], [0, -4, 14.8, { ...D2, lock: 0 }], [0, 18, 14.8, { ...D2, lock: 0.2 }], [0, -35.4, 13, { k: 'gap', w: 3, h: 2.7 }],
  [0, 1, 16.6, {}], [0, -4, 22, { lock: 0.2 }], [0, 6, 21.4, {}], [0, 9, 16.6, {}], [0, 15, 16.6, {}],
  [0, -7.3, 13, M], [0, -2.8, 13, {}], [0, 9.2, 13, {}], [0, 0.8, 8.4, {}], [0, 4.8, 6.2, { lock: 0.5 }],
  [0, 2.8, 4, D2], [0, 0, -14, D2], [0, 13, -14, M], [0, 8, -18, M], [0, 18, -1, { ...D2, lock: 0.3 }],
  [0, 22, -4, {}], [0, 32, -4, D2], [0, 42, -4, D2], [0, 26, -8, M], [0, 38, -8, M], [0, 18, -9, { mat: 'metal', lock: 0.5 }],
  //   옆 교실로 통하는 문 (복도를 안 지나고 돌아가는 길)
  [0, -36, 20.6, {}], [0, -26, 21.4, {}], [0, 12, 18, { lock: 0.3 }], [0, 18, 20.8, M], [0, -25.4, 4, { lock: 0.2 }], [0, -4.6, 7.8, {}], [0, -40, -16, {}], [0, -41.8, -5, {}], [0, -29, -6.2, {}],
  // 2층
  [1, -36, 21.4, {}], [1, -26, 18.4, {}], [1, -16, 21.8, {}], [1, 10, 18, {}], [1, -25.8, 4, { lock: 0.2 }], [1, 10.4, 4, {}], [1, -40, -16, {}], [1, -41.8, -5, {}], [1, -25.2, -6.2, {}],
  [1, -16, 14.8, { ...D2, lock: 0 }], [1, -35.4, 13, { k: 'gap', w: 3, h: 2.7 }], [1, -46, 14.8, { mat: 'metal', ext: true, lock: 0.5 }], [1, -12, 16.6, {}], [1, -4, 16.6, {}], [1, 2, 16.6, {}], [1, 8.6, 16.6, {}], [1, 14, 16.6, {}], [1, -1, 22, { lock: 0.4 }],
  [1, -6, 13, {}], [1, 9.2, 13, {}], [1, 0.8, 7, {}], [1, 4.8, 7, { lock: 0.4 }],
  [1, 2.8, 4, D2], [1, -1, -14, {}], [1, 13, -14, D2], [1, 8, -18, {}], [1, 18, 14.8, { k: 'win', w: 3, sill: 0.95, head: 2.3 }],
];

export default {
  cfg: cfgOf(cells, stairs, { floors: [0, 3.4], g: 0, bound: 70, gate: 7, fl: ['1층', '2층'], yardLabel: '운동장', people: { sus: [20, 26], civ: [5, 8], kids: [4, 6] }, kidRooms: /교실|과학실|생물실|도서관|음악실|컴퓨터실|카페테리아|체육관$/, plain: 5, clearT: 90, planPad: [9, 4, 5, 6],
    foe: { mix: [0.2, 0.42, 0.38], pistol: 0.3, hide: 0.5, roam: 0.45, hall: 3, check: 3, plate: 1.3 } }),
  sets: ['school', 'store', 'office', 'street', 'cars', 'work', 'edu', 'shop', 'out', 'more'],
  town: { set: 'town', full: 0.16, N: 'rowA rowB rowC rowD rowE', S: 'house house fire house house civic house', W: 'house house medic house', E: 'rowC medic rowE rowA', gap: 2.5, d: 16, cars: ['sedan', 'van', 'pickup'], trees: ['oak', 'broad'] }, extra: bigExtras, outGlow: 0x1c1a18, lamp: 'panel', doors: { wood: ['oak', 'white'] },
  mats: ({ PB, FL }) => ({
    out: PB('red_brick_03', 0.6, 0xd8b9a4), w: PB('plastered_wall', 0.4, 0xefe9da), w2: PB('plastered_wall_04', 0.4, 0xe3e6e2), wc: PB('long_white_tiles', 0.7, 0xe6ecec), stW: PB('concrete_wall_008', 0.4, 0xb4b0a6), concW: PB('concrete_wall_008', 0.4, 0xa39f96),
    fl: PB('terrazzo_grey', 0.42, 0xd6d2c8), tile: PB('terrazzo_grey', 0.42, 0xd6d2c8), wood: PB('laminate_floor_03', 0.5, 0xd8c3a2), gym: PB('wood_floor', 0.42, 0xe6c79a), lino: PB('linoleum_old', 0.4, 0xc4cfc8), carpet: PB('carpet_grey', 0.5, 0xb9c0c8), wcF: PB('interior_tiles', 0.6, 0xc9cfcc), conc: PB('concrete_floor_worn_001', 0.35, 0xa09c92),
    ce: PB('ceiling_tile', 1 / 1.2), dado: FL(0x7f9c8f, 0.6), gymD: FL(0x4d6f8f, 0.6), blind: FL(0xb8b2a2, 0.85), part: FL(0x8fa6a8, 0.5), red: FL(0xa8362c, 0.6), line: FL(0xf0ede2, 0.6), blue: FL(0x2f5a8a, 0.6), turf: PB('carpet_grey', 0.5, 0x7fb068), turfE: PB('carpet_grey', 0.5, 0x5a7fb8), oakB: PB('wood_floor', 0.42, 0xd9b884),
  }),
  host: (r) => ['시청각실', '방송실', '무대 뒤', '자료실', '서고'].includes(r.name),
  build(B) {
    const T = build(B, { cells, stairs, doors }), { MT, F, at, rand, box, slab2 } = B, { get, put, along, hang, grid, desk, toilet } = T, J = (k) => (rand() - 0.5) * k;
    // ───── 교실: 칠판 쪽(bs) · 책상 줄. 몇 개는 쓰러지고 밀려 있음 (대피할 때 · 바리케이드)
    const FACE = { W: -PI / 2, E: PI / 2, N: PI, S: 0 }, OPP = { W: 'E', E: 'W', N: 'S', S: 'N' };
    const klass = (n, f, bs, k = 0, item = null) => {
      const c = get(n, f), r = FACE[bs], dx = Math.sin(r), dz = Math.cos(r), h = bs === 'W' || bs === 'E'; hang(c, bs, 'x:gboard', 0.5, 0, { args: [k % 3], off: 0.08 }); hang(c, bs, 'school/clock', 0.86, 2.35); hang(c, bs, 'x:flag', 0.12, 2.08, { off: 0.07 });
      const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, L = (h ? c.x1 - c.x0 : c.z1 - c.z0) / 2, W = (h ? c.z1 - c.z0 : c.x1 - c.x0) / 2, P = (a, b) => [cx + dx * a + dz * b, cz + dz * a - dx * b];   // a 칠판 쪽 · b 옆
      let q = P(L - 1.3, W * 0.45); put(f, 'x:lectern', q[0], q[1], r + PI); q = P(L - 1.4, -W * 0.5); put(f, 'office/desk', q[0], q[1], r + PI, { s: 0.75, sy: 0.93 }); put(f, 'school/laptop', q[0], q[1], r + PI, { y: 0.73, c: false });
      const nb = Math.floor((2 * W - 2.0) / 1.62) + 1, na = Math.floor((2 * L - 4.6) / 1.62) + 1;
      for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { if (rand() < 0.16) continue; const a = L - 3.3 - i * 1.62, b = (j - (nb - 1) / 2) * 1.62, m = rand() < 0.12, [x, z] = P(a + J(0.1), b + J(0.1)); if (!put(f, 'school/desk', x, z, r + PI + (m ? J(1.4) : J(0.08)), { r: 0.45 })) continue; const [u, v] = P(a - 0.5, b + J(0.12)); put(f, 'school/chair', u, v, r + (m ? J(3) : J(0.3)), { r: 0.3 }); if (rand() < 0.25) put(f, 'school/books', x, z, J(3), { y: 0.75, c: false }); else if (rand() < 0.12) put(f, 'school/bag', x + dz * 0.5, z - dx * 0.5, J(3), { c: false }); }
      along(c, OPP[bs], (i) => i % 4 === 3 ? 'school/shelf' : 'x:locker', { a: 1.0, b: 1.0, step: 1.45, off: 0.3 }); put(f, 'school/plant', ...P(-L + 0.5, W - 0.5)); if (item) item(c, P, r);
    };
    klass('교실 101', 0, 'E', 0); klass('교실 102', 0, 'E', 1); klass('교실 103', 0, 'W', 2); klass('교실 104', 0, 'E', 1); klass('연극 교실', 0, 'N', 2); klass('교실 105', 0, 'N', 0); klass('교실 106', 0, 'S', 1); klass('토론 교실', 0, 'S', 2);
    klass('교실 201', 1, 'E', 1); klass('교실 202', 1, 'W', 2); klass('교실 203', 1, 'E', 0); klass('교실 204', 1, 'E', 2); klass('교실 205', 1, 'N', 1); klass('교실 206', 1, 'S', 0); klass('스페인어 교실', 1, 'N', 0); klass('교실 207', 1, 'N', 2); klass('교실 208', 1, 'S', 1);
    // ───── 과학실 · 미술실 · 기술실
    for (const [n, f] of [['과학실', 0], ['생물실', 1]]) { const c = get(n, f); hang(c, 'W', 'x:gboard', 0.5, 0, { args: [0], off: 0.08 }); grid(c, 2, 3, [3.2, 2.2, 1.9, 1.9], (x, z, i, k) => { put(f, 'x:lab', x, z, PI / 2 * 0, { args: [i + k * 2 + 1], r: 0.9 }); for (const s of [-1, 1]) for (const u of [-0.6, 0.6]) put(f, 'x:stool', x + u, z + s * 0.72, 0, { c: false }); }); along(c, 'N', 'school/shelf', { a: 1, step: 1.45, n: 4, off: 0.35 }); along(c, 'S', 'x:file', { a: 1, step: 0.55, n: 5, off: 0.33 }); put(f, 'x:lectern', c.x0 + 1.4, c.z0 + 6, PI / 2); }
    { const c = get('미술실'); grid(c, 2, 3, [2.6, 3, 2.2, 2.2], (x, z, i, k) => { put(0, 'x:mtable', x, z, J(0.3), { r: 1 }); put(0, 'school/bust', x + J(0.8), z, J(3), { y: 0.76, c: false }); for (const s of [-1, 1]) put(0, 'x:stool', x + J(1), z + s * 0.95, 0, { args: [0x6a4a34], c: false }); }); along(c, 'W', 'school/board', { a: 1, step: 2.2, n: 4, off: 0.6 }); along(c, 'N', 'school/shelf', { a: 1.2, step: 1.45, n: 3, off: 0.35 }); put(0, 'x:basin', c.x0 + 6.6, c.z0 + 0.3, 0); }
    { const c = get('기술실'); grid(c, 2, 2, [2.7, 3, 2.8, 2.8], (x, z, i) => { put(0, 'store/shelf', x, z, 0, { s: 0.42, r: 0.9 }); put(0, 'x:mtable', x, z + (i ? 1.4 : -1.4), 0, { r: 0.9 }); if (!i) put(0, 'school/toolcart', x + 1.7, z, J(2)); }); along(c, 'W', 'store/shelf', { a: 1.6, step: 2.5, n: 3, off: 0.45 }); put(0, 'store/gen', c.x1 - 1.2, c.z0 + 1.2, 0.3); along(c, 'N', 'store/barrel', { a: 1, step: 0.75, n: 3, off: 0.5 }); }
    // ───── 현관 · 행정실 · 교장실 · 보건실
    { const c = get('중앙 현관'); put(0, 'x:column', -13, 20, 0); put(0, 'x:column', -7, 20, 0); for (const x of [-15.65, -4.35]) for (const z of [18.5, 20.1]) put(0, 'x:trophy', x, z, x < -10 ? PI / 2 : -PI / 2); put(0, 'x:flag', -13.4, 25.86, PI, { y: 2.1, c: false, wall: true }); for (const [x, r] of [[-14.6, PI / 2], [-5.4, -PI / 2]]) put(0, 'school/display', x, 24, r - PI / 2); put(0, 'school/bench', -13, 24.8, PI); put(0, 'school/bench', -7, 24.8, PI);
      hang(c, 'W', 'x:banner', 0.35, 2.4, { args: ['WELCOME TO ASHGROVE MIDDLE SCHOOL', '#27496f', 4.6] }); hang(c, 'E', 'o:noticeT', 0.6, 0); put(0, 'x:sbag', -11.6, 17.6, 0, { args: [4] }); put(0, 'x:sbag', -8.4, 17.6, 0, { args: [3] }); put(0, 'school/plant', -15.3, 25.2); put(0, 'school/plant', -4.8, 25.2); }
    { const c = get('학교 사무실'); put(0, 'x:counter', 1, 18.5, PI); for (const x of [-2.4, 0.6, 3.6]) desk(0, x, 21.4, 0); for (const x of [-2.4, 0.6, 3.6]) desk(0, x, 23.6, PI); along(c, 'S', 'x:file', { a: 0.6, step: 0.56, n: 6, off: 0.33 }); put(0, 'o:printerT', 5.3, 18, -PI / 2); put(0, 'store/chest', 5.4, 25.2, -PI / 2); }
    { const c = get('교장실'); desk(0, 9, 23.6, PI); put(0, 'office/couch', 7, 19.6, PI / 2); put(0, 'office/couch', 11, 19.6, -PI / 2); put(0, 'office/ctable', 9, 19.6, 0); along(c, 'E', 'school/shelf', { a: 5.6, step: 1.45, n: 2, off: 0.35 }); put(0, 'school/bust', 6.7, 25.3, 0, { y: 0, s: 1.6 }); hang(c, 'S', 'office/paint', 0.5, 1.7, { s: 1.5 }); put(0, 'office/plant', 11.4, 25.3); }
    { const c = get('보건실'); for (const z of [19.4, 21.9, 24.4]) { put(0, 'x:exam', 16.9, z, PI / 2); } desk(0, 13.2, 24, PI / 2); along(c, 'W', 'x:file', { a: 1.6, step: 0.56, n: 3, off: 0.33 }); put(0, 'school/wheel', 13.4, 20.6, 1.2); put(0, 'school/med', 13.2, 23.4, 0, { y: 0.74, c: false }); put(0, 'x:basin', 17.4, 25.7, PI); }
    // ───── 방송실 · 상담실 · 인쇄실
    { const c = get('방송실'); put(0, 'x:mtable', -7.3, 5.2, 0); put(0, 'x:radio', -7.9, 5.1, 0, { y: 0.75, c: false }); put(0, 'x:pc', -6.8, 5.2, 0, { y: 0.75, c: false }); put(0, 'x:ochair', -7.3, 6.3, PI); for (const z of [7.4, 8.1]) put(0, 'o:rackT', -9.5, z, PI / 2); put(0, 'school/boom', -5.3, 5.2, 0.6, { y: 0.7, c: false }); put(0, 'office/couch', -5.1, 9.4, -PI / 2); hang(c, 'W', 'o:tvT', 0.7, 0.6, { args: ['cctv'] }); }
    { put(0, 'office/couch', -1.9, 5, 0); put(0, 'office/ctable', -1.9, 6.4, PI / 2); put(0, 'office/armchair', -3.6, 7.2, PI / 2); put(0, 'office/armchair', -0.2, 6.4, -PI / 2); desk(0, -3.4, 10.4, PI / 2); put(0, 'school/plant', 0.3, 12.4); }
    { const c = get('인쇄실'); for (const x of [6.6, 8.6]) put(0, 'o:printerT', x, 4.7, 0); along(c, 'E', 'store/rack', { a: 1, step: 1.3, n: 4, off: 0.4 }); for (let i = 0; i < 4; i++) B.boxes(7 + i * 1.1, 8.6, 1 + i % 3, J(0.6), 'store'); put(0, 'x:mtable', 9.4, 6.8, 0); }
    // ───── 화장실
    for (const f of [0, 1]) { toilet(get('남자 화장실', f), 'N', true); toilet(get('여자 화장실', f), 'N', false); }
    // ───── 복도: 사물함 · 의자 · 소화기 · 막아 둔 책상 더미
    const barr = (f, x, z, a) => { for (const [u, y, t] of [[-0.75, 0, 0.1], [0.05, 0, -0.15], [0.8, 0, 0.2], [-0.35, 0.86, 0.4], [0.5, 0.86, -0.3]]) put(f, 'school/desk', x + (a ? 0 : u), z + (a ? u : 0), (a ? PI / 2 : 0) + t, { y, wall: true }); put(f, 'school/chair', x + (a ? 0.5 : 0.2), z + (a ? 0.2 : 0.6), 2, { wall: true }); };
    for (const f of [0, 1]) {
      const w = get(f ? '2층 서쪽 복도' : '1층 서쪽 복도', f), wc = get(f ? '서관 2층 복도' : '서관 1층 복도', f), e = get(f ? '2층 동쪽 복도' : '1층 동쪽 복도', f);
      along(w, 'S', 'x:locker', { a: 6.4, b: 1, step: 2.55, n: 6, off: 0.29 }); along(wc, 'E', 'x:locker', { a: 1.2, b: 12, step: 2.6, n: 6, off: 0.29 }); along(wc, 'W', 'school/bench', { a: 3, b: 6, step: 7, n: 3, off: 0.35 }); along(e, 'S', 'school/bench', { a: 6.4, b: 1, step: 6.2, n: 2, off: 0.35 }); along(e, 'N', 'school/display', { a: 5.6, b: 5, step: 4, n: 2, off: 0.35, flip: -PI / 2 });
      for (const c of [w, wc, e]) { hang(c, c === wc ? 'W' : 'N', 'school/alarm', 0.52, 1.45); hang(c, c === wc ? 'E' : 'S', 'o:noticeT', 0.3, 0); hang(c, c === wc ? 'W' : 'S', 'school/cctv', 0.05, 2.75); }
      barr(f, -29.4, 14.2, true); barr(f, f ? 4.2 : 7.2, 15.2, true); barr(f, -36.4, -4.4, false);
    }
    // ───── 카페테리아 · 조리실 · 식자재
    grid(get('카페테리아'), 6, 3, [3.2, 3.4, 5.4, 3.0], (x, z, i, k) => { if (rand() < 0.1) return; put(0, 'x:cafe', x, z + J(0.2), rand() < 0.12 ? J(1.6) : 0, { r: 1.1 }); });
    { const c = get('카페테리아'); for (let i = 0; i < 4; i++) put(0, 'x:till', 3.4 + i * 1.95, -11.9, 0); for (let i = 0; i < 3; i++) put(0, 'school/can', -7.4, 0.6 + i * 0.9); hang(c, 'E', 'x:banner', 0.62, 2.35, { args: ['EAT WELL  ·  BE KIND', '#a8562c', 4] }); for (const x of [-1, 6, 12]) for (const z of [-8.6, 1.2]) put(0, 'x:column', x - 2.3, z + 1.6, 0); put(0, 'x:vending', 17.4, 2.6, -PI / 2); put(0, 'x:vending', -7.5, 3.2, PI / 2); }
    { const c = get('조리실'); along(c, 'N', (i) => i % 3 === 2 ? 'x:fridge' : 'x:kitchen', { a: 1.3, step: 2.0, off: 0.34 }); for (const x of [-4.5, 0.4, 4.6]) { put(0, 'x:steelT', x, -17.6, 0, { r: 0.8 }); } along(c, 'S', 'store/rack', { a: 1, step: 1.6, n: 3, off: 0.4 }); put(0, 'store/cart', 6.4, -15.4, 0.4); put(0, 'store/propane', -7.4, -21.2); }
    { const c = get('식자재 창고'); along(c, 'E', 'store/shelf', { a: 1.6, step: 2.5, n: 3, off: 0.42 }); put(0, 'x:pallet', 10.2, -16, 0); put(0, 'x:pallet', 10.2, -19.8, 0.05); put(0, 'x:palletS', 13.4, -17.4, 0.1); put(0, 'store/htruck', 16, -20.8, 0.4); B.boxes(15.6, -15.4, 3, 0.2); }
    // ───── 체육관: 코트 선 · 골대 · 매트 · 관중 의자 · 대피 뒤 어질러진 물건
    { at(0); const L = (a, b, c, d, m = MT.line) => slab2(a, b, c, d, 0, 0.004, m); for (const [a, b, c, d] of [[20.5, 43.5, -1.5, -1.42], [20.5, 43.5, 23.42, 23.5], [20.5, 20.58, -1.5, 23.5], [43.42, 43.5, -1.5, 23.5], [20.5, 43.5, 10.96, 11.04]]) L(a, b, c, d); for (const [a, b] of [[-1.5, 4.3], [17.7, 23.5]]) { L(29.55, 29.62, a, b, MT.blue); L(34.38, 34.45, a, b, MT.blue); L(29.55, 34.45, a < 0 ? b - 0.07 : a, a < 0 ? b : a + 0.07, MT.blue); }
      put(0, 'x:hoop', 32, -3.9, 0, { wall: true, c: false }); put(0, 'x:hoop', 32, 25.9, PI, { wall: true, c: false }); const g = get('체육관'); for (const [z0, z1] of [[0.6, 7.2], [8.2, 14.8], [15.8, 22.4]]) for (let i = 0; i < 3; i++) { const x = 44 + i * 0.62, h = 0.4 * (i + 1); slab2(x, x + 0.62, z0, z1, 0, h - 0.05, MT.gymD, true); slab2(x - 0.04, x + 0.5, z0, z1, h - 0.05, h, MT.oakB); } along(g, 'W', 'x:vault', { a: 6, step: 1.4, n: 2, off: 0.8 });
      for (const [x, z, r, n] of [[24, 7, 0.2, 5], [26.2, 7.4, 0.1, 3], [38.6, 14.6, 1.4, 6], [38.2, 6, 1.6, 4], [25, 17.4, 1.5, 5], [32.4, 11.8, 0.05, 4], [30, 3.6, 0.3, 3]]) put(0, 'x:mat', x, z, r, { args: [n] }); for (let i = 0; i < 9; i++) put(0, 'school/ball', 21 + rand() * 22, 0 + rand() * 22, J(3), { c: false }); for (const [x, z] of [[28.2, 14.5], [36.4, 1.6], [41, 19.4]]) { put(0, 'x:vault', x, z, J(3)); }
      put(0, 'x:sbag', 32, 8.4, 0, { args: [4] }); put(0, 'x:sbag', 34.2, 8.6, 0.2, { args: [3] }); hang(g, 'E', 'x:banner', 0.52, 3.45, { args: ['HOME OF THE HERONS', '#a8362c', 6] }); hang(g, 'W', 'x:banner', 0.3, 3.45, { args: ['GO HERONS!', '#a8362c', 5] }); hang(g, 'N', 'x:flag', 0.42, 3.0, { off: 0.07 }); }
    { const c = get('무대 뒤'); for (const x of [28.5, 35.5]) put(0, 'x:drape', x, -7.2, 0, { args: [3.6, 2.9, 0x7a1f24], c: false, wall: true }); put(0, 'x:spk', 27, -11.3, 0.4); put(0, 'x:spk', 37, -11.3, -0.4); put(0, 'x:lectern', 32, -10.6, 0); along(c, 'N', 'school/chair', { a: 2.4, step: 0.62, n: 5, off: 0.6 }); put(0, 'store/mcrate', 34.4, -10.8, 0.2); put(0, 'store/mcrate', 34.5, -10.8, 0.3, { y: 0.3 }); }
    { const c = get('탈의실'); along(c, 'N', 'x:locker', { a: 0.8, step: 1.25, off: 0.29 }); along(c, 'E', 'x:locker', { a: 4.9, step: 1.25, n: 2, off: 0.29 }); put(0, 'x:bench3', 21.4, -8.4, 0); put(0, 'x:bench3', 23.4, -8.4, 0); put(0, 'school/bag', 22.4, -8.4, 1, { c: false }); }
    { const c = get('체육 창고'); along(c, 'E', 'store/shelf', { a: 1.6, step: 2.5, n: 3, off: 0.42 }); put(0, 'x:mat', 40, -10.8, 0, { args: [8] }); put(0, 'x:vault', 42.6, -10.6, 0); put(0, 'x:vault', 40, -6.4, PI / 2); put(0, 'store/tote', 43.6, -5.8, 0.3); for (let i = 0; i < 5; i++) put(0, 'school/ball', 39 + rand() * 4, -9 + rand() * 2, J(3), { c: false }); }
    // ───── 2층: 교무실 · 컴퓨터실 · 학생회 · 휴게실 · 음악실 · 자료실
    { const c = get('교사 업무실'); for (const x of [-14, -10.6, -7.2, -3.8]) for (const z of [20.4, 23.4]) { desk(1, x, z - 0.45, PI); desk(1, x, z + 0.45, 0); } along(c, 'E', 'x:file', { a: 1, step: 0.56, n: 6, off: 0.33 }); put(1, 'o:printerT', -15.3, 18, PI / 2); hang(c, 'N', 'o:whiteboardT', 0.55, 0); put(1, 'o:coolerT', -8.4, 17.2, 0); put(1, 'office/plant', -15.4, 25.3); }
    { const c = get('컴퓨터실'); for (const z of [19.4, 21.8, 24.2]) for (const x of [2.2, 6.6]) { put(1, 'x:pcrow', x, z, PI, { r: 1.2 }); for (const u of [-1.2, 0, 1.2]) put(1, 'x:ochair', x + u, z - 0.85, J(0.8)); } hang(c, 'E', 'x:gboard', 0.55, 0, { args: [1], off: 0.08 }); }
    { const c = get('학생회실'); put(1, 'x:mtable', 14, 22, PI / 2, { r: 1.2 }); for (const s of [-1, 1]) for (const u of [-1.1, 0, 1.1]) put(1, 'school/chair', 14 + s * 1.0, 22 + u, -s * PI / 2 + J(0.5)); along(c, 'E', 'school/shelf', { a: 1.4, step: 1.45, n: 4, off: 0.35 }); hang(c, 'W', 'o:noticeT', 0.5, 0); put(1, 'office/couch', 14.6, 25.2, PI); }
    { const c = get('교사 휴게실'); put(1, 'office/couch', -9.3, 7.4, PI / 2); put(1, 'office/couch', -7, 5, 0); put(1, 'office/ctable', -7.3, 7.2, 0); put(1, 'x:mtable', -2.4, 9.6, 0); for (const u of [-1, 1]) for (const s of [-1, 1]) put(1, 'school/chair', -2.4 + u * 0.7, 9.6 + s * 0.95, s > 0 ? PI : 0); along(c, 'N', 'x:kitchen', { a: 6.4, step: 1.9, n: 2, off: 0.34 }); put(1, 'x:fridge', 0.3, 4.6, 0); put(1, 'x:vending', -9.5, 11.8, PI / 2); }
    { const c = get('음악실'); hang(c, 'N', 'x:gboard', 0.5, 0, { args: [2], off: 0.08 }); grid(c, 4, 3, [1.8, 1.8, 3.2, 1.8], (x, z) => { if (rand() < 0.8) put(1, 'school/chair', x, z, PI + J(0.4)); }); put(1, 'x:spk', 5.5, 4.7, 0.5); put(1, 'x:lectern', 9.2, 5.6, 0); put(1, 'x:mtable', 12.4, 5.6, PI / 2); }
    { const c = get('자료실'); for (const z of [-4.4, -2.0, 0.6]) for (const x of [-30.4, -27]) put(1, 'x:bookcase', x, z, 0, { args: [(x | 0) + (z | 0) + 60], r: 0.9 }); along(c, 'S', 'x:file', { a: 1, step: 0.56, n: 7, off: 0.33 }); }
    // ───── 도서관: 책장 줄 · 열람 탁자
    { const c = get('도서관'); for (let i = 0; i < 5; i++) for (const z of [-11.6, -8.6]) put(1, 'x:bookcase', -5.6 + i * 2.7, z, PI / 2, { args: [i * 2 + (z < -10 ? 1 : 2)], r: 0.9 }); for (let i = 0; i < 4; i++) put(1, 'x:bookcase', 10.6 + (i % 2) * 3.4, -10.4 + (i >> 1) * 5.4, 0, { args: [i + 12], r: 0.9 });
      for (const x of [-4.6, -0.6, 8.2, 12.4]) { put(1, 'x:mtable', x, -1.6, 0, { r: 1.1 }); for (const u of [-0.8, 0.2]) for (const s of [-1, 1]) put(1, 'school/chair', x + u, -1.6 + s * 0.95, s > 0 ? PI + J(0.6) : J(0.6)); put(1, 'school/books', x + 0.4, -1.5, 1, { y: 0.75, c: false }); } put(1, 'x:counter', 15.4, 1.4, -PI / 2); along(c, 'S', 'school/shelf', { a: 1, b: 16.4, step: 1.45, n: 6, off: 0.35 }); along(c, 'W', 'school/shelf', { a: 9, b: 2, step: 1.45, off: 0.35 }); put(1, 'school/plant', 17.4, 3.4); put(1, 'office/couch', 7, -5.2, PI); }
    { const c = get('서고'); for (let i = 0; i < 5; i++) for (const z of [-20.2, -17.4]) put(1, 'x:bookcase', -5.8 + i * 2.7, z, PI / 2, { args: [i + (z < -19 ? 20 : 26)], r: 0.9 }); along(c, 'N', 'x:file', { a: 12.4, step: 0.56, n: 5, off: 0.33 }); }
    { const c = get('시청각실'); hang(c, 'N', 'x:led', 0.5, 0.75, { args: [1, 3.6, 2.02] }); grid(c, 5, 3, [2, 2, 3.6, 1.6], (x, z) => { if (rand() < 0.85) put(1, 'school/chair', x, z, PI + J(0.2)); }); put(1, 'x:spk', 8.7, -21.3, 0.4); put(1, 'x:spk', 17.3, -21.3, -0.4); put(1, 'o:rackT', 17.4, -15, -PI / 2); }

    // ───── 마당: 운동장 · 안뜰 · 통학 버스 · 정문 간판
    const e = this.cfg, holes = [[-46, 18, 4, 26], [-46, -24, -26.4, 4], [-8, 18, -22, 4], [18, 46, -12, 26]];
    B.yard({ holes, pave: [[-24, -8, -26.4, 4], [-47.6, 47.6, 26, 28.6], [-47.6, -46, -28, 26], [46, 47.6, -13.6, 26], [18, 46, -13.6, -12]], far: [[-40, -86, 50, 20, 13], [24, -88, 46, 22, 17], [-88, -10, 20, 60, 12], [88, 6, 22, 70, 15], [-46, 90, 40, 20, 11], [48, 92, 44, 20, 14]], posts: [-52, -26, 0, 26, 52] });
    at('out'); slab2(-36, 32, 34, 61, 0, 0.02, MT.turf); for (const [a, b] of [[-34, -29.5], [25.5, 30]]) slab2(a, b, 36, 59, 0.02, 0.024, MT.turfE); for (const [a, b, c, d] of [[-34, 30, 35.88, 36], [-34, 30, 59, 59.12]]) slab2(a, b, c, d, 0.02, 0.026, MT.line); for (const x of [-34, 29.88]) slab2(x, x + 0.12, 36, 59, 0.02, 0.026, MT.line);
    for (let i = 0; i <= 12; i++) { const x = -29.5 + i * 55 / 12; slab2(x - 0.05, x + 0.05, 36, 59, 0.024, 0.029, MT.line); if (i < 12) for (let k = 1; k < 5; k++) for (const z of [44.4, 50.3]) slab2(x + k * 0.917 - 0.04, x + k * 0.917 + 0.04, z, z + 0.6, 0.02, 0.026, MT.line); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = 62 + i * 0.7, x = s * 13 - 2; slab2(x - 5, x + 5, z, z + 0.7, 0, 0.42 * (i + 1), MT.conc, true); slab2(x - 5, x + 5, z - 0.03, z + 0.5, 0.42 * (i + 1), 0.42 * (i + 1) + 0.04, MT.sill); }
    const o = (id, x, z, r = 0, q = {}) => { at('out'); F(id, x, z, r, q); };
    o('x:fgoal', -35.4, 47.5, PI / 2); o('x:fgoal', 31.4, 47.5, -PI / 2); o('x:flagpole', -2, 30.6); o('x:hydrant', 9, 29.4); o('x:postbox', -21.4, 29.6); for (const [x, z, r] of [[42, 63.4, 0.02], [46.6, 63.6, -0.03], [51.2, 63.3, 0.01]]) o('x:sbus', x, z, r, { args: ['ASHGROVE CITY SCHOOLS'] }); o('cars/van', -51, 34, 0.5); o('cars/sedan', 52.6, 10, 0); o('cars/pickup', 13, -28.5, PI / 2 + 0.1); o('cars/sedan', 52.6, 17, 0.06); o('x:dumpster', 20.5, -15.4, 0); o('x:pallet', 8, -23.6, 0.1); o('store/bag', 19, -17.2);
    for (const [x, z, r] of [[-14.4, 30.6, 0.1], [-6, 30.8, -0.15], [36.6, 30, 0.4]]) o('street/crowdBarrier', x, z, r); o('x:sbag', -10, 31.4, 0, { args: [4] }); for (const [x, z] of [[-20.6, -20], [-12, -20], [-20.6, -4], [-12.4, -8]]) { o('street/bench', x, z, 0); o('school/plant', x + 1.6, z, 0, { s: 1.4 }); }
    at('out'); box(-16, 0.55, -12, 5, 1.1, 5, MT.out); box(-16, 1.12, -12, 5.2, 0.08, 5.2, MT.sill, false); o('school/plant', -16, -12, 0, { y: 1.1, s: 2.4 });
    T.porch(-10, 26, 'S', 5, 3.1); T.porch(32, 26, 'S', 4, 3.1); T.porch(13, -22, 'N', 3.6, 3.1); T.porch(-8, -5, 'W', 2.8, 2.9); at('out'); F('x:sign', -10, 26.35, 0, { y: 3.55, args: ['ASHGROVE MIDDLE SCHOOL', '#27496f', '#ffffff', 6.4, 0.8], c: false }); F('x:sign', 32, 26.35, 0, { y: 3.55, args: ['GYMNASIUM', '#4d6f8f', '#ffffff', 3.6, 0.7], c: false });
    for (const h of holes) B.footprints.push({ x: (h[0] + h[1]) / 2, z: (h[2] + h[3]) / 2, w: h[1] - h[0], d: h[3] - h[2], rot: 0, c: '#7a5a4c' });
    const fe = T.fire({ f: 1, side: 'W', x: -46, z: 14.8, dz: -2.9, id: 'fire', desc: '바깥 철계단 → 2층 복도 서쪽 끝. 서관 위층부터 훑음' }); void e;
    return { marks: [fe.mark], entries: [
      { id: 'front', name: '중앙 현관', x: -10, z: 33, yaw: 0, dx: -10, dz: 26, desc: '유리 양문 → 현관 홀. 본관 복도 양쪽에서 동시에 보임' },
      { id: 'west', name: '서쪽 옆문', x: -51, z: 17.4, yaw: -PI / 2, dx: -46, dz: 14.8, desc: '철 양문 → 1층 서쪽 복도 끝. 교실이 양쪽으로 이어짐' },
      { id: 'gym', name: '체육관', x: 32, z: 31.6, yaw: 0, dx: 32, dz: 26, desc: '높은 철 양문 → 체육관. 넓고 가릴 것이 적음' },
      { id: 'dock', name: '카페테리아 반입구', x: 13, z: -27, yaw: PI, dx: 13, dz: -22, desc: '높은 철 양문 → 식자재 창고 · 조리실. 뒤쪽에서 들어감' },
      { id: 'court', name: '안뜰', x: -13, z: -5, yaw: -PI / 2, dx: -8, dz: -5, desc: '안뜰의 철 양문 → 카페테리아. 서관 창에서 내려다보임' }, fe.entry ] };
  },
};
