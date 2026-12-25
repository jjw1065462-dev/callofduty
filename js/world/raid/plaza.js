// 급습 맵 ⑧ 한울 상가: 지하 주차장 ~ 지상 4층 상가 건물 (48 x 32m, 방 50여 개)
//   층마다 가운데 긴 복도 하나 + 양 끝 계단 · 정면 로비는 두 층 높이로 트여 2층 난간에서 내려다봄
//   1층 가게 · 2층 병원과 고깃집 · 3층 학원과 PC방 · 4층 헬스장과 사무실
import { cellsOf, cfgOf, build } from './plan.js';
import { bigExtras } from './bigProps.js';

const PI = Math.PI;
const stairs = [
  { x0: -24, x1: -19.6, door: -1.6, run: -3.4, land: -7.2, back: -9.6 },
  { x0: 19.6, x1: 24, door: 1.6, run: 3.4, land: 7.2, back: 9.6 },
];
const SH = { w: 'w', fl: 'tile', n: 2, rows: 2, dark: 0.35, power: 0.5 }, CO = { fl: 'terr', n: 6, dark: 0.35, power: 0.5, win: 0 }, WC = { w: 'wc', fl: 'wcF', win: { w: 0.8, sill: 1.6, head: 2.3, every: 3.4 }, n: 2, dark: 0.3 }, OF = { fl: 'carpet', n: 2, rows: 2, dark: 0.4 }, UG = { win: 0, w: 'conc', fl: 'concF', ce: 'slabC', n: 2, rows: 2, dark: 0.5, color: 0xe4ecff }, UT = { ...UG, rows: 1 };
const SF = { w: 2.6, every: 3.4, sill: 0.35, head: 2.6, shut: 0.12 };   // 가게 앞 큰 유리
const cells = cellsOf([
  // ── 1층
  ['1층 복도', 1, -24, 24, -1.6, 1.6, CO],
  ['1층 로비', 1, -4, 4, 1.6, 16, { up: 1, fl: 'marble', w: 'panel', n: 2, rows: 1, lit: 1, style: 'bay', y: 5.8, dist: 11, power: 1.2, color: 0xfff0d8, win: SF }],
  ['편의점', 1, -24, -13, 1.6, 16, { ...SH, dark: 0.1, win: SF }], ['카페', 1, -13, -4, 1.6, 16, { ...SH, w: 'brick', fl: 'wood', color: 0xffd8a0, win: SF }], ['약국', 1, 4, 11.4, 1.6, 16, { ...SH, win: SF }], ['휴대폰 매장', 1, 11.4, 19.6, 1.6, 16, { ...SH, w: 'panel', win: SF }], ['경비실', 1, 19.6, 24, 9.6, 16, { ...OF, fl: 'lino', n: 1, rows: 1 }],
  ['쓰레기 분리장', 1, -24, -19.6, -16, -9.6, { ...UT, n: 1 }], ['분식집', 1, -19.6, -10.4, -16, -1.6, { ...SH, w: 'yel' }], ['옷가게', 1, -10.4, 0, -16, -1.6, { ...SH, fl: 'wood' }], ['1층 남자 화장실', 1, 0, 5, -16, -1.6, WC], ['1층 여자 화장실', 1, 5, 10, -16, -1.6, WC], ['관리사무소', 1, 10, 17, -16, -1.6, { ...OF, fl: 'lino' }], ['택배 보관실', 1, 17, 24, -16, -1.6, { ...UT, n: 3 }],
  // ── 2층
  ['2층 복도', 2, -24, 24, -1.6, 1.6, CO],
  ['치과 진료실', 2, -24, -13, 1.6, 16, { ...SH, fl: 'lino' }], ['치과 대기실', 2, -13, -4, 1.6, 16, { ...SH, fl: 'wood' }], ['의원 대기실', 2, 4, 12, 1.6, 16, { ...SH, fl: 'lino', w: 'mint' }], ['진료실', 2, 12, 19.6, 1.6, 8.6, { ...SH, fl: 'lino', w: 'mint', rows: 1 }], ['처치실', 2, 12, 19.6, 8.6, 16, { ...SH, fl: 'lino', w: 'mint', rows: 1 }], ['원장실', 2, 19.6, 24, 9.6, 16, { ...OF, fl: 'wood', n: 1, rows: 1 }],
  ['2층 창고', 2, -24, -19.6, -16, -9.6, { ...UT, n: 1 }], ['고깃집', 2, -19.6, -4.6, -16, -1.6, { ...SH, w: 'brick', n: 3, color: 0xffd098 }], ['고깃집 주방', 2, -4.6, 1.6, -16, -1.6, { ...SH, w: 'wc', fl: 'wcF', rows: 1 }], ['2층 남자 화장실', 2, 1.6, 6.2, -16, -1.6, WC], ['2층 여자 화장실', 2, 6.2, 10.8, -16, -1.6, WC], ['미용실', 2, 10.8, 24, -16, -1.6, { ...SH, n: 3 }],
  // ── 3층
  ['3층 복도', 3, -24, 24, -1.6, 1.6, { ...CO, fl: 'lino' }],
  ['큰 강의실', 3, -24, -11.6, 1.6, 16, { ...OF, fl: 'lino', n: 3 }], ['학원 상담실', 3, -11.6, -4, 1.6, 16, OF], ['작은 강의실', 3, -4, 5, 1.6, 16, { ...OF, fl: 'lino' }], ['자습실', 3, 5, 19.6, 1.6, 16, { ...OF, n: 3 }], ['강사실', 3, 19.6, 24, 9.6, 16, { ...OF, n: 1, rows: 1 }],
  ['PC방 흡연실', 3, -24, -19.6, -16, -9.6, { ...UT, n: 1 }], ['PC방', 3, -19.6, 2.4, -16, -1.6, { ...SH, w: 'dark', fl: 'carpet', n: 4, color: 0x8fb0ff, win: 0, power: 0.6 }], ['PC방 매점', 3, 2.4, 8, -16, -1.6, { ...SH, w: 'dark', rows: 1 }], ['3층 남자 화장실', 3, 8, 12.4, -16, -1.6, WC], ['3층 여자 화장실', 3, 12.4, 16.8, -16, -1.6, WC], ['학원 창고', 3, 16.8, 24, -16, -1.6, { ...UT, n: 2 }],
  // ── 4층
  ['4층 복도', 4, -24, 24, -1.6, 1.6, { ...CO, fl: 'lino' }],
  ['헬스장', 4, -24, -6, 1.6, 16, { ...SH, fl: 'rub', w: 'dark', n: 4, win: SF }], ['헬스장 탈의실', 4, -6, 2, 1.6, 16, { ...SH, w: 'wc', fl: 'wcF', rows: 1, win: WC.win }], ['무역 회사', 4, 2, 19.6, 1.6, 16, { ...OF, n: 4 }], ['대표실', 4, 19.6, 24, 9.6, 16, { ...OF, fl: 'wood', n: 1, rows: 1 }],
  ['서버실', 4, -24, -19.6, -16, -9.6, { ...UT, n: 1, w: 'w' }], ['법률 사무소', 4, -19.6, -8, -16, -1.6, { ...OF, w: 'panel' }], ['자료실', 4, -8, -1, -16, -1.6, OF], ['4층 남자 화장실', 4, -1, 3.4, -16, -1.6, WC], ['4층 여자 화장실', 4, 3.4, 7.8, -16, -1.6, WC], ['탕비실', 4, 7.8, 12, -16, -1.6, { ...OF, fl: 'lino', rows: 1 }], ['빈 사무실', 4, 12, 24, -16, -1.6, { ...OF, fl: 'concF', n: 3, dark: 0.75 }],
  // ── 지하 1층
  ['주차장 서쪽', 0, -24, -2, -1.6, 16, { ...UG, g: 'park', n: 3 }], ['주차장 동쪽', 0, -2, 19.6, -1.6, 16, { ...UG, g: 'park', n: 3 }], ['주차장 끝', 0, 19.6, 24, -1.6, 1.6, { ...UG, g: 'park', n: 1, rows: 1 }], ['청소 도구실', 0, 19.6, 24, 9.6, 16, { ...UT, n: 1 }],
  ['정화조실', 0, -24, -19.6, -16, -9.6, { ...UT, n: 1 }], ['기계실', 0, -19.6, -8, -16, -1.6, { ...UG, dark: 0.6 }], ['전기실', 0, -8, -1, -16, -1.6, UT], ['방재실', 0, -1, 6, -16, -1.6, { ...UT, w: 'w', fl: 'lino' }], ['지하 창고', 0, 6, 16, -16, -1.6, { ...UG, dark: 0.7 }], ['물탱크실', 0, 16, 24, -16, -1.6, { ...UT, dark: 0.6 }],
]);
const W = {}, M = { mat: 'metal' }, GD = { mat: 'glass', dbl: true, w: 1.9 }, GX = { mat: 'glass', dbl: true, w: 2, ext: true, lock: 0.25 }, MX = { mat: 'metal', ext: true }, DM = { mat: 'metal', dbl: true, w: 1.8 };
const doors = [
  ...[0, 1, 2, 3, 4].flatMap(f => [[f, -21.8, -1.6, M], [f, 21.8, 1.6, M]]),
  // 1층
  [1, 0, 16, { ...GX, w: 2.6, lock: 0 }], [1, 0, 1.6, { k: 'gap', w: 5, h: 2.8 }], [1, -18.4, 16, GX], [1, -8.5, 16, { ...GX, lock: 0.5 }], [1, -24, 0, { ...MX, lock: 0.3 }], [1, 24, 0, { ...MX, lock: 0.3 }], [1, 20.6, -16, { ...MX, dbl: true, w: 2.4 }], [1, 24, 12.8, { ...MX, lock: 0.5 }],
  [1, -17, 1.6, GD], [1, -9, 1.6, W], [1, -4, 8, GD], [1, 8, 1.6, GD], [1, 15.4, 1.6, GD], [1, 4, 11, { lock: 0.4 }], [1, 19.6, 13, W], [1, -13, 12.6, M],
  [1, -15, -1.6, GD], [1, -5.2, -1.6, GD], [1, 2.4, -1.6, W], [1, 7.6, -1.6, W], [1, 13.4, -1.6, W], [1, 20.4, -1.6, DM], [1, 17, -11, M], [1, -19.6, -12.8, M], [1, -10.4, -12.6, { lock: 0.4 }], [1, -24, -12.8, { ...MX, lock: 0.5 }],
  // 2층
  [2, 0, 1.6, { k: 'win', w: 6.4, sill: 1.05, head: 2.85, open: 1 }], [2, -4, 5.4, { k: 'win', w: 3, sill: 1, head: 2.4 }], [2, 4, 5.4, { k: 'win', w: 3, sill: 1, head: 2.4 }],
  [2, -17, 1.6, W], [2, -8.5, 1.6, GD], [2, -13, 11, W], [2, 8, 1.6, GD], [2, 15.6, 1.6, W], [2, 12, 5, W], [2, 12, 12.4, W], [2, 16, 8.6, W], [2, 19.6, 13, W],
  [2, -12, -1.6, GD], [2, -4.6, -9, { ...M, w: 1.0 }], [2, -1.4, -1.6, M], [2, 3.9, -1.6, W], [2, 8.5, -1.6, W], [2, 16, -1.6, GD], [2, -19.6, -12.8, M], [2, 24, 0, { ...MX, lock: 0.4 }],
  // 3층
  [3, -20, 1.6, W], [3, -13.4, 1.6, W], [3, -7.8, 1.6, GD], [3, -11.6, 12, W], [3, 0.6, 1.6, W], [3, -4, 12, { lock: 0.4 }], [3, 8, 1.6, W], [3, 16.6, 1.6, W], [3, 5, 12, { lock: 0.4 }], [3, 19.6, 13, W],
  [3, -8.6, -1.6, GD], [3, -17, -1.6, { ...M, lock: 0.3 }], [3, 2.4, -5, { k: 'gap', w: 2.4 }], [3, 5.2, -1.6, M], [3, 10.2, -1.6, W], [3, 14.6, -1.6, W], [3, 20.4, -1.6, DM], [3, -19.6, -12.8, M],
  // 4층
  [4, -15, 1.6, GD], [4, -2, 1.6, W], [4, -6, 12, W], [4, 6, 1.6, GD], [4, 16.4, 1.6, W], [4, 2, 12.4, { lock: 0.4 }], [4, 19.6, 13, W],
  [4, -13.8, -1.6, W], [4, -8, -10, W], [4, -4.6, -1.6, W], [4, 1.2, -1.6, W], [4, 5.6, -1.6, W], [4, 9.9, -1.6, W], [4, 18, -1.6, { dbl: true, w: 1.7 }], [4, -19.6, -12.8, M], [4, 12, -11, W],
  // 지하
  [0, 19.6, 13, M], [0, -14, -1.6, DM], [0, -4.6, -1.6, M], [0, 2.4, -1.6, M], [0, 11, -1.6, DM], [0, 20, -1.6, M], [0, -19.6, -12.8, M], [0, -8, -11, M], [0, -1, -11, M], [0, 6, -11, M], [0, 16, -11, M],
];

export default {
  cfg: cfgOf(cells, stairs, { floors: [-3.4, 0, 3.4, 6.8, 10.2], g: 1, bound: 54, gate: 7, fl: ['지하 1층', '1층', '2층', '3층', '4층'], yardLabel: '상가 앞길', people: { sus: [20, 25], civ: [6, 9] }, plain: 16, clearT: 90, planPad: [4, 9, 5, 6],
    foe: { mix: [0.25, 0.45, 0.3], pistol: 0.45, hide: 0.65, roam: 0.45, hall: 5, check: 3, plate: 0.8 } }),
  sets: ['store', 'office', 'home', 'street', 'cars'], extra: bigExtras, lamp: 'panel', outGlow: 0x3a332c, doors: { wood: ['oak', 'walnut', 'white'] },
  mats: ({ PB, FL }) => ({
    out: PB('rectangular_facade_tiles', 0.4, 0xb9b2a4), w: PB('plastered_wall', 0.4, 0xdedad0), panel: PB('laminate_floor_03', 0.5, 0xb09070), brick: PB('red_brick_03', 0.4, 0xb8a494), yel: PB('yellow_plaster', 0.4, 0xe6dcb8), mint: PB('painted_plaster_wall', 0.4, 0xb9d2c8), dark: PB('painted_plaster_wall', 0.4, 0x6a7080), wc: PB('long_white_tiles', 0.7, 0xd4d8d8), conc: PB('concrete_wall_008', 0.4, 0xa39f98), stW: PB('plastered_wall_04', 0.4, 0xcfccc4),
    fl: PB('terrazzo_grey', 0.42, 0xc2beb6), terr: PB('terrazzo_grey', 0.42, 0xc2beb6), tile: PB('floor_tiles_06', 0.4, 0xc4c0b6), marble: PB('marble_01', 0.36, 0xcfc8bc), wood: PB('wood_floor', 0.4, 0xb89a78), lino: PB('linoleum_old', 0.4, 0xb9bab2), carpet: PB('carpet_grey', 0.5, 0x8d9098), rub: PB('rubberized_track', 0.5, 0x5a5c60), concF: PB('garage_floor_grey', 0.3, 0xa8a69e), wcF: PB('interior_tiles', 0.6, 0xaeb2b2),
    ce: PB('ceiling_tile', 1 / 1.2), slabC: FL(0x8d8a84, 0.95), blind: FL(0x8d948f, 0.7), part: FL(0x6f8790, 0.45), line: FL(0xd8d6cc, 0.8), yl: FL(0xd8a82c, 0.8),
  }),
  host: (r) => ['지하 창고', '학원 창고', '자료실', '탕비실', '처치실', '고깃집 주방', '청소 도구실'].includes(r.name),
  build(B) {
    const T = build(B, { cells, stairs, doors, win: { w: 1.7, every: 3.4, sill: 0.95, head: 2.4, shut: 0.35 }, lamp: {} }), { MT, F, at, rand, box, slab2 } = B, { get, put, along, hang, grid, desk, toilet } = T, J = (k) => (rand() - 0.5) * k, FL = [-3.4, 0, 3.4, 6.8, 10.2];
    // 탁자 하나에 의자 여럿
    const seat = (f, x, z, tb, ch, n = 4, d = 0.95, o = {}) => { put(f, tb, x, z, o.rot || 0, { r: 0.7, ...o }); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + (o.a ?? PI / 4); put(f, ch, x + Math.sin(a) * d, z + Math.cos(a) * d, a + PI + J(0.3)); } };
    // ───── 1층
    { const c = get('편의점'); for (const z of [5.2, 8, 10.8]) for (const x of [-21.4, -19.4, -17.4]) put(1, 'x:gondola', x, z, 0, { args: [Math.abs(x * 3 + z) | 0], r: 0.95 }); along(c, 'W', 'x:reach', { a: 1.4, step: 2.42, n: 5, off: 0.38 }); put(1, 'x:till', -14.6, 12.6 + 2, PI); put(1, 'x:till', -14.6, 10, -PI / 2); along(c, 'E', 'x:gondola', { a: 2, b: 7, step: 1.9, n: 2, off: 0.42, args: [9] }); put(1, 'home/can', -21, 15.2); }
    { const c = get('카페'); put(1, 'x:cafe', -11.4, 4.4, PI / 2); put(1, 'x:kitchen', -12.6, 7.2, PI / 2); put(1, 'x:till', -10.6, 7.4, PI / 2); hang(c, 'W', 'x:kmenu', 0.2, 1.9, { args: [0] }); for (const [x, z] of [[-6, 4.4], [-8, 10], [-5.6, 11.6], [-11, 11], [-10.8, 14.4], [-6, 14.6], [-8.4, 13], [-10.4, 9.2]]) seat(1, x, z, 'x:ctab', 'home/chair', 2, 0.72, { a: 0, args: [0] }); put(1, 'home/plant', -4.6, 15.4); put(1, 'home/bookshelf', -4.5, 3, -PI / 2); }
    { const c = get('약국'); for (let i = 0; i < 3; i++) put(1, 'x:counter', 5.4 + i * 1.9, 6.2, 0); along(c, 'N', 'x:bookcase', { a: 1.2, step: 2.1, n: 1, off: 0.4, args: [5] }); along(c, 'E', 'x:gondola', { a: 6, step: 1.9, n: 4, off: 0.42, args: [4] }); put(1, 'office/couch', 5, 13.4, PI / 2); put(1, 'x:gondola', 7.6, 10.4, 0, { args: [11] }); hang(c, 'E', 'x:kmenu', 0.12, 1.7, { args: [1] }); }
    { const c = get('휴대폰 매장'); for (const x of [13.8, 16.8]) for (const z of [5.8, 9.4]) put(1, 'x:mtable', x, z, PI / 2, { r: 0.8 }); for (const [x, z] of [[13.8, 5.8], [16.8, 9.4]]) put(1, 'x:pc', x, z, 0, { y: 0.75, c: false }); along(c, 'E', 'x:file', { a: 5.4, step: 0.56, n: 5, off: 0.33 }); put(1, 'x:counter', 13, 14, PI / 2); put(1, 'office/couch', 16, 15.2, PI); hang(c, 'W', 'o:tvT', 0.3, 0.8, { args: ['map'] }); }
    { desk(1, 22.4, 11.2, 0); desk(1, 22.6, 15.2, PI); hang(get('경비실'), 'N', 'o:tvT', 0.5, 0.7, { args: ['cctv'] }); put(1, 'x:locker', 20.4, 9.95, 0); put(1, 'x:file', 20.0, 15.6, PI); }
    { put(1, 'x:counter', 2.2, 4.4, -PI / 2); put(1, 'home/plant', -3.4, 15.2); put(1, 'home/plant', 3.4, 15.2); put(1, 'office/couch', -3.3, 5.4, PI / 2); put(1, 'office/couch', -3.3, 11.6, PI / 2); for (const x of [-2.6, 2.6]) put(1, 'x:column', x, 9.4, 0, { args: [6.5, 0xb8aa96], r: 0.5 }); hang(get('1층 로비'), 'E', 'x:banner', 0.3, 3.9, { args: ['층별 안내  B1 주차장 · 1 가게 · 2 병원 · 3 학원 · 4 헬스장', '#2f4a42', 5.4] }); }
    { const c = get('분식집'); put(1, 'x:grillT', -17.6, -14.8, 0); along(c, 'N', 'x:kitchen', { a: 3.4, step: 1.95, n: 3, off: 0.34 }); for (let i = 0; i < 3; i++) put(1, 'x:counter', -17.6 + i * 1.9, -12, 0); hang(c, 'W', 'x:kmenu', 0.55, 1.8, { args: [0] }); for (const [x, z] of [[-17.4, -8.6], [-13, -8.6], [-17.4, -5], [-12.4, -5]]) { seat(1, x, z, 'x:ctab', 'home/pchair', 2, 0.78, { a: PI / 2, args: [1] }); seat(1, x, z + 0.72, 'x:ctab', 'home/pchair', 2, 0.78, { a: PI / 2, args: [1] }); }; }
    { const c = get('옷가게'); for (const x of [-8.6, -5.4, -2.2]) for (const z of [-13.4, -10.4, -5.4]) put(1, 'x:clothes', x, z, J(0.3), { args: [Math.abs(x * z) | 0], r: 0.9 }); along(c, 'W', 'x:bookcase', { a: 4.6, step: 2.1, n: 3, off: 0.4, args: [3] }); put(1, 'x:till', -5.4, -7.8, 0); for (const x of [-9.4, -8.2]) put(1, 'x:curtain', x, -15.6, 0, { c: false }); along(c, 'E', 'x:mtable', { a: 4, step: 2, n: 3, off: 0.45 }); }
    for (const f of [1, 2, 3, 4]) { toilet(get(`${f}층 남자 화장실`, f), 'N', true); toilet(get(`${f}층 여자 화장실`, f), 'N', false); for (const [n, e] of [['남자', 'W'], ['여자', 'E']]) { const c = get(`${f}층 ${n} 화장실`, f); along(c, e, 'x:basin', { a: 5.2, step: 0.95, n: 4, off: 0.3 }); put(f, 'x:bin', e === 'W' ? c.x0 + 0.4 : c.x1 - 0.4, -4.6, 0); } }
    { const c = get('관리사무소'); for (const [x, z] of [[12, -7], [15, -7], [12, -11], [15, -11]]) desk(1, x, z, z < -9 ? PI : 0); along(c, 'N', 'x:file', { a: 0.6, step: 0.56, n: 8, off: 0.33 }); hang(c, 'W', 'o:whiteboardT', 0.6, 0); put(1, 'office/couch', 10.8, -3.6, PI / 2); put(1, 'o:coolerT', 16.6, -3, -PI / 2); }
    { const c = get('택배 보관실'); along(c, 'E', 'store/shelf', { a: 1.6, step: 2.5, n: 4, off: 0.42 }); for (const [x, z] of [[18, -14.6], [18, -13], [21, -8.6], [21, -7], [18.6, -5]]) put(1, 'x:pallet', x, z, J(0.1)); for (let i = 0; i < 4; i++) B.boxes(19 + (i % 2) * 1.5, -10.6 + (i >> 1) * 0.6, 1 + i % 3, 0.2); put(1, 'store/cart', 21.6, -4, 0.4); put(1, 'store/htruck', 22, -11, 0.4); }
    { for (let i = 0; i < 3; i++) put(1, 'x:bin', -23.4 + i * 0.9, -15.3, 0); put(1, 'x:dumpster', -22.2, -10.6, PI); put(1, 'street/bag1', -20.6, -15.2); }
    // ───── 2층
    { const c = get('치과 진료실', 2); for (const x of [-21.4, -17.6]) for (const z of [5, 9.4, 13.4]) { put(2, 'x:exam', x, z, 0); put(2, 'x:lab', x + 1.7, z, PI / 2, { args: [z | 0], s: 0.6 }); put(2, 'x:stool', x - 0.9, z, 0); } for (const z of [7.2, 11.4]) put(2, 'o:partitionT', -19.6, z, 0); along(c, 'S', 'x:file', { a: 7.6, step: 0.56, n: 4, off: 0.33 }); }
    { const c = get('치과 대기실', 2); for (let i = 0; i < 2; i++) put(2, 'x:counter', -7.4 + i * 1.9, 5.6, 0); for (const z of [8.4, 11.6]) put(2, 'office/couch', -11.8, z, PI / 2); put(2, 'office/couch', -7, 14.8, PI); put(2, 'home/table', -9.4, 11.2, PI / 2, { r: 0.6 }); put(2, 'home/plant', -4.8, 15.2); hang(c, 'E', 'x:kmenu', 0.8, 1.7, { args: [3] }); put(2, 'office/rack', -12.6, 4, PI / 2); }
    { const c = get('의원 대기실', 2); put(2, 'x:counter', 9.4, 5.6, 0); put(2, 'x:counter', 7.5, 5.6, 0); for (const z of [8.8, 10.8, 12.8]) { put(2, 'x:bench3', 6, z, 0); put(2, 'x:bench3', 9, z, 0); } hang(c, 'S', 'o:noticeT', 0.4, 0); put(2, 'x:vending', 4.6, 14.8, PI / 2); put(2, 'o:coolerT', 11.5, 14.8, -PI / 2); hang(c, 'E', 'x:kmenu', 0.55, 1.7, { args: [3] }); }
    { desk(2, 17.6, 4.4, -PI / 2); put(2, 'x:exam', 13.2, 6.6, 0); put(2, 'x:curtain', 14.2, 6.8, PI / 2, { c: false }); put(2, 'x:file', 19.2, 7.6, -PI / 2); for (const x of [13.4, 15.4, 17.4]) put(2, 'x:exam', x, 14.6, 0); put(2, 'x:lab', 13.4, 9.2, 0, { args: [2] }); put(2, 'store/cart', 18, 10, 0.3); put(2, 'x:file', 19.2, 15.4, -PI / 2); }
    { desk(2, 21.6, 13, PI / 2); put(2, 'office/couch', 21.8, 15.4, PI); put(2, 'x:bookcase', 22.6, 10, 0, { args: [3] }); }
    { const c = get('고깃집', 2); for (const x of [-17.4, -13.6, -9.8, -6.4]) for (const z of [-13.6, -9.4, -5.2]) { put(2, 'x:grillT', x, z, 0, { r: 0.8 }); for (const [u, v] of [[-0.35, 0.8], [0.35, 0.8], [-0.35, -0.8], [0.35, -0.8]]) if (rand() < 0.85) put(2, 'x:stool', x + u, z + v, 0, { args: [0x8a2a22] }); } for (const x of [-15.5, -8]) put(2, 'x:column', x, -7.3, 0, { args: [3.15, 0x6a5444] }); hang(c, 'W', 'x:kmenu', 0.75, 1.8, { args: [2] }); put(2, 'x:reach', -18.2, -15.6, 0, { args: [2] }); put(2, 'x:till', -10, -2.6, PI); }
    { const c = get('고깃집 주방', 2); along(c, 'N', (i) => i % 2 ? 'x:fridge' : 'x:kitchen', { a: 1.2, step: 1.7, off: 0.34 }); for (const z of [-11.6, -7]) put(2, 'x:steelT', -1.6, z, PI / 2); along(c, 'E', 'store/rack', { a: 5, step: 1.4, n: 4, off: 0.4 }); }
    { const c = get('미용실', 2); for (let i = 0; i < 5; i++) { const z = -14.4 + i * 1.9; put(2, 'x:mtable', 23.4, z, -PI / 2, { s: 0.6, r: 0.2 }); put(2, 'home/chair', 22.2, z, PI / 2); } for (let i = 0; i < 3; i++) { put(2, 'x:basin', 12 + i * 1.3, -15.6, 0); put(2, 'x:exam', 12 + i * 1.3, -14.2, 0); } put(2, 'x:counter', 13, -4, 0); put(2, 'office/couch', 20, -2.7, PI); put(2, 'x:gondola', 17.4, -10.4, PI / 2, { args: [7] }); put(2, 'x:gondola', 17.4, -12.4, PI / 2, { args: [8] }); void c; }
    { along(get('2층 창고', 2), 'W', 'store/shelf', { a: 1.6, step: 2.5, n: 2, off: 0.42 }); put(2, 'store/crate', -21, -15.2, 0.1); }
    // ───── 3층
    const lect = (n, x0, x1, nx, nz) => { const c = get(n, 3); hang(c, 'N', 'x:gboard', 0.5, 0, { args: [1], off: 0.08 }); put(3, 'x:lectern', (c.x0 + c.x1) / 2 + 1.4, c.z0 + 1.9, 0); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const x = x0 + (x1 - x0) * i / (nx - 1), z = 6.2 + k * 1.9; for (const u of [-0.6, 0.6]) { put(3, 'x:study', x + u, z, 0, { r: 0.6, args: [1.12, (i * 2 + k + (u > 0 ? 1 : 0)) % 3] }); if (rand() < 0.85) put(3, 'x:ochair', x + u, z + 0.62, PI + J(0.6)); } } };
    lect('큰 강의실', -21.4, -14.2, 3, 5); lect('작은 강의실', -1.6, 2.2, 2, 5);
    { const c = get('학원 상담실', 3); put(3, 'x:counter', -6.6, 5.4, 0); put(3, 'x:counter', -8.5, 5.4, 0); desk(3, -9.4, 9, PI); desk(3, -6.4, 9, PI); put(3, 'office/couch', -10.9, 13.6, PI / 2); put(3, 'home/table', -9.4, 14, 0, { r: 0.6 }); along(c, 'E', 'x:file', { a: 2, step: 0.56, n: 8, off: 0.33 }); }
    { const c = get('자습실', 3); for (const x0 of [7.8, 12.9, 17.2]) for (let k = 0; k < 4; k++) { const z = 5 + k * 2.6, n = x0 > 17 ? 2 : 3; for (let i = 0; i < n; i++) { const x = x0 + (i - (n - 1) / 2) * 1.3; put(3, 'x:study', x, z, 0, { r: 0.6, args: [1.2, (i + k) % 3] }); if (i) put(3, 'o:partitionT', x - 0.65, z + 0.2, PI / 2, { r: 0.3 }); if (rand() < 0.85) put(3, 'x:ochair', x, z + 0.62, PI + J(0.5)); } } along(c, 'S', 'x:bookcase', { a: 1.4, step: 2.1, n: 5, off: 0.4, args: [2] }); }   // 칸막이 책상 3칸씩, 사이는 1.2m 통로
    { desk(3, 22, 11.2, 0); desk(3, 22, 15, PI); along(get('강사실', 3), 'E', 'x:file', { a: 1, step: 0.56, n: 5, off: 0.33 }); }
    { const c = get('PC방', 3); for (const x of [-16.4, -10.9, -5.4, 0.1]) for (const z of [-14.6, -11.3, -8, -4.7]) { if (x > 0 && z > -9) continue; put(3, 'x:pcrow', x, z, 0, { r: 0.9, args: [3] }); for (const u of [-1.2, 0, 1.2]) if (rand() < 0.8) put(3, 'x:ochair', x + u, z + 0.85, PI + J(0.8)); } void c; }
    { const c = get('PC방 매점', 3); put(3, 'x:till', 5.6, -9.4, 0); put(3, 'x:counter', 3.8, -9.4, 0); along(c, 'N', (i) => i % 2 ? 'x:kitchen' : 'x:fridge', { a: 1, step: 1.6, n: 3, off: 0.34 }); along(c, 'E', 'x:reach', { a: 10, step: 2.42, n: 1, off: 0.38 }); hang(c, 'E', 'x:kmenu', 0.2, 1.9, { args: [0] }); put(3, 'x:vending', 7.6, -3.4, -PI / 2); }
    { const c = get('학원 창고', 3); along(c, 'E', 'store/shelf', { a: 1.6, step: 2.5, n: 5, off: 0.42 }); for (const [x, z] of [[18, -14.8], [18.2, -9], [20.4, -9.2], [19, -5.6]]) put(3, 'store/crate', x, z, J(0.4)); put(3, 'x:mtable', 20.6, -13, 0.3); }
    { put(3, 'x:bench3', -23.2, -12.6, PI / 2); put(3, 'home/can', -20.2, -15.4); put(3, 'x:vending', -22, -15.5, 0); }
    // ───── 4층
    { const c = get('헬스장', 4); for (let i = 0; i < 6; i++) put(4, 'x:tread', -22.6 + i * 1.7, 13.8, PI, {}); for (const [x, z] of [[-21.6, 5.4], [-18, 5.4], [-14.4, 5.6], [-10.6, 5.4]]) put(4, 'x:press', x, z, J(0.1)); along(c, 'E', 'x:dumb', { a: 2, b: 5, step: 2.1, n: 3, off: 0.4 }); for (const x of [-20, -16, -12]) put(4, 'x:mat', x, 9.4, J(0.1), { args: [1] }); for (const [x, z] of [[-17.4, 9.6], [-10, 9.8]]) put(4, 'x:column', x, z, 0, { args: [3.15, 0x50545c] }); hang(c, 'W', 'x:led', 0.4, 1.0, { args: [1, 2.4, 1.35] }); }
    { const c = get('헬스장 탈의실', 4); along(c, 'N', 'x:locker', { a: 0.9, step: 1.25, off: 0.29 }); for (const z of [6.4, 9.4]) { for (const x of [-3.4, -2.1, -0.8]) { put(4, 'x:locker', x, z, 0); put(4, 'x:locker', x, z - 0.58, PI); } put(4, 'x:bench3', -2.2, z + 1.2, 0); } along(c, 'S', 'x:shower', { a: 1, step: 1.1, n: 5, off: 0.55 }); }
    { const c = get('무역 회사', 4); for (const x of [4.6, 8.6, 12.6, 16.2]) for (const z of [6, 10.4]) { desk(4, x - 0.9, z, 0); desk(4, x + 0.8, z, 0); desk(4, x - 0.9, z - 0.75, PI); desk(4, x + 0.8, z - 0.75, PI); } along(c, 'S', 'x:file', { a: 1, step: 0.56, n: 12, off: 0.33 }); put(4, 'o:printerT', 18.8, 3.4, -PI / 2); put(4, 'o:coolerT', 2.6, 3.4, PI / 2); hang(c, 'W', 'o:whiteboardT', 0.4, 0); put(4, 'office/plant', 19, 15.4); seat(4, 14.6, 14.2, 'x:mtable', 'x:ochair', 4, 1.0); }
    { desk(4, 22, 12.6, -PI / 2); put(4, 'office/couch', 21.6, 15.4, PI); put(4, 'store/chest', 23.5, 10.4, -PI / 2); hang(get('대표실', 4), 'N', 'office/paint', 0.4, 1.7, { s: 1.4 }); }
    { const c = get('법률 사무소', 4); along(c, 'N', 'x:bookcase', { a: 1.2, step: 2.1, off: 0.4, args: [1] }); desk(4, -17.2, -11.6, PI); desk(4, -13.2, -11.6, PI); put(4, 'office/couch', -18.8, -5.6, PI / 2); put(4, 'home/table', -17.2, -5.4, PI / 2, { r: 0.6 }); put(4, 'office/couch', -11, -6.6, PI); put(4, 'x:counter', -13, -4.8, 0); }
    { for (const z of [-13.4, -11, -8.6, -6.2]) for (const x of [-6, -3.6]) put(4, 'x:bookcase', x, z, 0, { args: [Math.abs(x + z) | 0], r: 0.8 }); along(get('자료실', 4), 'E', 'x:file', { a: 1, step: 0.56, n: 9, off: 0.33 }); }
    { const c = get('탕비실', 4); along(c, 'N', (i) => i ? 'x:kitchen' : 'x:fridge', { a: 0.8, step: 1.5, n: 2, off: 0.34 }); seat(4, 9.8, -9, 'x:ctab', 'home/chair', 4, 0.8); put(4, 'x:vending', 11.5, -5, -PI / 2); }
    { for (const [x, z, id] of [[14, -13.6, 'store/crate'], [20.6, -12.6, 'x:mtable'], [15.6, -8, 'x:palletS'], [21, -7, 'store/crate'], [18, -10.4, 'x:column'], [22.6, -15, 'store/cement'], [13, -4.4, 'x:file'], [22.8, -4, 'x:pallet']]) put(4, id, x, z, J(0.4), { args: id === 'x:column' ? [3.15, 0x9a958c] : undefined }); for (let i = 0; i < 3; i++) put(4, 'x:ochair', 16.6 + i * 1.3, -14.4, J(3)); }
    { for (let i = 0; i < 6; i++) put(4, 'o:rackT', -23.4 + (i % 2) * 2, -15 + (i >> 1) * 1.4, PI / 2); put(4, 'o:rackT', -20, -15.2, 0); }
    // ───── 지하 주차장 · 설비
    { at(0); for (let i = 0; i < 14; i++) { const x = -21.6 + i * 2.9; if (x < 19) slab2(x - 0.05, x + 0.05, 10.8, 15.8, FL[0], FL[0] + 0.006, MT.line); } for (const x of [-20.1, -11.4, -2.7, 6, 14.7]) { put(0, 'x:column', x, 10.4, 0, { args: [3.15] }); put(0, 'x:column', x, 3.4, 0, { args: [3.15] }); }
      for (const [i, id] of [[0, 'sedan'], [1, 'van'], [3, 'sedan'], [4, 'pickup'], [6, 'sedan'], [8, 'van'], [9, 'sedan'], [11, 'pickup'], [12, 'sedan']]) put(0, 'cars/' + id, -20.15 + i * 2.9, 13.2, i % 2 ? PI : 0, { r: 0.4 }); put(0, 'cars/van', -9, 5.6, PI / 2 + 0.05, { r: 0.4 }); put(0, 'cars/sedan', 9.6, 5.8, PI / 2 - 0.08, { r: 0.4 }); for (let i = 0; i < 5; i++) put(0, 'x:parkstop', -20.15 + [2, 5, 7, 10, 13][i] * 2.9, 15.4, 0, { c: false }); for (const [x, z] of [[-16, 7.4], [1.4, 6.6], [17, 7.6]]) put(0, 'street/cone', x, z); }
    { for (const [x, z] of [[-17, -13], [-12.6, -13], [-17, -7.4], [-12, -7]]) put(0, rand() < 0.5 ? 'x:boiler' : 'x:comp', x, z, 0, { r: 1 }); along(get('기계실', 0), 'W', 'store/barrelB', { a: 7.6, step: 0.75, n: 6, off: 0.45 }); for (let i = 0; i < 4; i++) put(0, 'store/ubox', -7.5, -14.6 + i * 1.6, PI / 2); put(0, 'store/gen', -3.6, -13.4, 0, { s: 1.6 }); put(0, 'store/ubox1', -1.5, -7, -PI / 2); put(0, 'store/ubox', -1.5, -5, -PI / 2); put(0, 'store/crate', -5, -8, 0.2); }
    { desk(0, 1.4, -12.6, 0); desk(0, 3.6, -12.6, 0); hang(get('방재실', 0), 'N', 'o:tvT', 0.4, 0.8, { args: ['cctv'] }); along(get('방재실', 0), 'E', 'x:locker', { a: 1, step: 1.25, n: 3, off: 0.29 }); put(0, 'x:bunk', -0.2, -6.4, 0); put(0, 'x:mtable', 3.4, -6, 0); }
    { grid(get('지하 창고', 0), 3, 4, [1.8, 1.8, 1.8, 2.8], (x, z, i, k) => { if (rand() < 0.85) put(0, ['x:pallet', 'store/shelf', 'store/crate', 'x:palletS'][(i + k * 2) % 4], x, z, J(0.1), { r: 0.9 }); }); for (const [x, z] of [[18, -13.6], [21.6, -13.6], [18, -8], [21.6, -8]]) put(0, 'x:tank', x, z, 0, { s: 1 }); put(0, 'x:comp', 20, -4.6, 0); put(0, 'x:tank', -22, -13); along(get('청소 도구실', 0), 'E', 'store/shelf', { a: 1.6, step: 2.5, n: 2, off: 0.42 }); put(0, 'store/cart', 21, 11, 0.3); }
    // ───── 복도: 승강기 · 화분 · 상자 · 안내
    for (const f of [1, 2, 3, 4]) { const c = get(`${f}층 복도`, f); hang(c, 'S', 'x:elev', f === 1 ? 0.62 : 0.61, 0, { hw: 0.9, off: 0.05 }); hang(c, 'N', 'o:noticeT', 0.48, 0); hang(c, 'N', 'office/ext', 0.3, 0, { off: 0.2 }); for (const [x, z, id] of [[-19, 1.1, 'home/plant'], [-11.4, 1.1, 'store/crate'], [6, -1.15, 'office/couch'], [12.4, 1.05, 'x:vending'], [18.2, -1.1, 'store/crate'], [-6.4, -1.1, 'x:bench3']]) put(f, id, x, z, z > 0 ? PI : 0); }

    // ───── 바깥: 인도 · 차도 · 간판
    B.yard({ holes: [[-24, 24, -16, 16]], pave: [[-26, 26, 16, 22], [-26, -24, -18, 16], [24, 26, -18, 16], [-24, 24, -18, -16]], far: [[-34, -66, 40, 20, 24], [20, -68, 46, 20, 30], [-70, -4, 20, 46, 26], [70, 2, 20, 52, 20], [-40, 72, 36, 20, 28], [4, 76, 36, 20, 18], [44, 72, 34, 20, 32]], posts: [-34, -12, 12, 34] });
    const o = (id, x, z, r = 0, q = {}) => { at('out'); F(id, x, z, r, q); };
    o('cars/sedan', -20, 27, PI / 2); o('cars/van', -11, 27.2, PI / 2); o('cars/sedan', 13, 27, PI / 2 + 0.03); o('cars/pickup', 21, 27, PI / 2); o('cars/van', 21, -24, PI / 2); o('x:dumpster', -20, -18.6, 0); for (const x of [-22, -5, 6, 22]) o('street/trashCan', x, 21); for (const x of [-15, 0.1 + 15]) o('x:bench3', x, 19.6, 0); for (const x of [-3, -1.5, 1.5, 3]) o('street/bollard', x, 21.6);
    for (const [t, x, y, bg, fg, w] of [['24시 편의점', -18.4, 3.12, '#1f6a4a', '#ffffff', 8], ['카페 온기', -8.5, 3.12, '#4a3020', '#f2dcb8', 6], ['튼튼 약국', 7.7, 3.12, '#ffffff', '#1c7a3c', 5.4], ['한울 통신', 15.4, 3.12, '#1b3f8a', '#ffffff', 5.4], ['하얀 치과', -14, 6.5, '#f4f8fa', '#2a7aa8', 7], ['한울 의원', 12, 6.5, '#ffffff', '#b8322a', 7], ['으뜸 공무원 학원', -14, 9.9, '#f0c030', '#1c1c1c', 9], ['자습실', 10, 9.9, '#30507a', '#ffffff', 5], ['번쩍 헬스', -15, 13.3, '#16181c', '#ffd23a', 8]]) o('x:sign', x, 16.2, 0, { y, args: [t, bg, fg, w, 0.62], c: false });
    o('x:sign', 0, 16.24, 0, { y: 7.9, args: ['한 울 상 가', '#2c2f34', '#f4efe2', 5.6, 0.9], c: false }); for (const [t, y, bg, fg] of [['돌담 숯불구이', 5.0, '#7a2418', '#ffe6b8'], ['PC방 3층', 8.4, '#1a2a6a', '#8fe0ff'], ['법률 사무소', 11.8, '#eeeae0', '#3a3028']]) { o('x:sign', 24.16, -10, PI / 2, { y, args: [t, bg, fg, 6, 0.8], c: false }); o('x:sign', -24.16, -5, -PI / 2, { y, args: [t, bg, fg, 6, 0.8], c: false }); }
    T.porch(0, 16, 'S', 5, 2.86); T.porch(-24, 0, 'W', 2, 2.8); T.porch(24, 12.8, 'E', 2, 2.8); T.porch(20.6, -16, 'N', 3.4, 2.8);
    for (const x of [-18, -8, 8, 16]) B.lamp(x, 3.0, 17.4, { h: 3, power: 0.7, dist: 9, ty: 0, color: 0xfff0d8, zone: -1 });
    for (const x of [-20, -10, 0, 10, 20]) B.lamp(x, 7.4, 21.5, { h: 7.4, power: 1.5, dist: 17, ty: 3, color: 0xffe4c0, zone: -1 });
    B.footprints.push({ x: 0, z: 0, w: 48, d: 32, rot: 0, c: '#8a8478' });
    const fe = T.fire({ f: 2, side: 'E', x: 24, z: 0, dz: 2.9, desc: '바깥 철계단 → 2층 복도 동쪽 끝. 동쪽 계단과 의원이 가까움' });
    return { marks: [fe.mark], entries: [
      { id: 'front', name: '정문', x: 0, z: 25, yaw: 0, dx: 0, dz: 16, desc: '유리 양문 → 두 층 높이 로비. 2층 난간에서 내려다보임' },
      { id: 'store', name: '편의점', x: -18.4, z: 23, yaw: 0, dx: -18.4, dz: 16, desc: '가게 유리문 → 편의점 → 1층 복도 서쪽' },
      { id: 'west', name: '서쪽 옆문', x: -30, z: 0, yaw: -PI / 2, dx: -24, dz: 0, desc: '철문 → 1층 복도 서쪽 끝. 서쪽 계단이 바로 앞이라 지하로 가기 좋음' },
      { id: 'guard', name: '경비실 뒷문', x: 30, z: 12.8, yaw: PI / 2, dx: 24, dz: 12.8, desc: '철문 → 경비실 → 휴대폰 매장' },
      { id: 'dock', name: '택배 하역문', x: 20.6, z: -22, yaw: PI, dx: 20.6, dz: -16, desc: '북쪽 철 양문 → 택배 보관실 → 1층 복도 동쪽' }, fe.entry ] };
  },
};
