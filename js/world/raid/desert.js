// 급습 맵 ⑦ 카디라 안뜰 건물: 사막 마을의 옛 여관 (56 x 46m · 지하 땅굴 ~ 3층, 방 60여 개)
//   가운데 트인 안뜰을 층마다 회랑이 둘러쌈: 회랑 난간에서 안뜰 · 건너편이 다 보임 · 지하 땅굴이 네 방향을 이음
//   나라 · 마을 · 무장 집단 모두 지어낸 것 ('모래칼 여단')
import { cellsOf, cfgOf, build } from './plan.js';
import { bigExtras } from './bigProps.js';

const PI = Math.PI;
const stairs = [
  { x0: -20.4, x1: -16, door: 13, run: 14.8, land: 18.6, back: 21 },
  { x0: 16, x1: 20.4, door: -11, run: -12.8, land: -16.6, back: -19 },
];
const RM = { n: 2, style: 'bulb', color: 0xffd09a, power: 0.8, dark: 0.32 }, RG = { g: 'ring', win: 0, n: 5, style: 'bulb', color: 0xffc88c, power: 0.75, dark: 0.25, fl: 'terra' }, UG = { win: 0, w: 'rock', fl: 'dirt', ce: 'rockC', n: 2, style: 'bulb', color: 0xffdcaa, power: 0.8, dark: 0.35 };
const ring = (f, n) => [[`${n} 북쪽 복도`, f, -28, 28, -11, -8, { ...RG, n: 6 }], [`${n} 남쪽 복도`, f, -28, 28, 10, 13, { ...RG, n: 6 }], [`${n} 서쪽 복도`, f, -12, -9, -8, 10, RG], [`${n} 동쪽 복도`, f, 9, 12, -8, 10, RG]];
const cells = cellsOf([
  // ── 1층
  ...ring(1, '1층'),
  ['곡물 창고', 1, -28, -20.4, 13, 24, { ...RM, w: 'old', fl: 'dirt', dark: 0.5 }], ['계단 밑 창고', 1, -20.4, -16, 21, 24, { ...RM, n: 1, win: 0, dark: 0.8 }], ['찻집', 1, -16, -3, 13, 24, { ...RM, n: 3, rows: 2, dark: 0.25, w: 'blue' }], ['대문 통로', 1, -3, 3, 13, 24, { ...RM, win: 0, fl: 'terra', dark: 0.1 }], ['잡화점', 1, 3, 15, 13, 24, { ...RM, n: 3, dark: 0.3 }], ['포목점', 1, 15, 28, 13, 24, { ...RM, n: 3, w: 'green' }],
  ['도자기 공방', 1, -28, -12, -8, 1, { ...RM, w: 'old', n: 3, fl: 'dirt' }], ['부엌', 1, -28, -12, 1, 10, { ...RM, n: 3, w: 'tile' }], ['손님방', 1, 12, 28, -8, 1, { ...RM, n: 3, w: 'blue' }], ['사무실', 1, 12, 28, 1, 10, { ...RM, n: 3 }],
  ['차고', 1, -28, -14, -22, -11, { ...RM, n: 3, fl: 'conc', w: 'brick' }], ['목공실', 1, -14, -3, -22, -11, { ...RM, fl: 'dirt', w: 'brick' }], ['공동 세면장', 1, -3, 5, -22, -11, { ...RM, w: 'tile', fl: 'wcF' }], ['빨래터', 1, 5, 16, -22, -11, { ...RM, w: 'tile', fl: 'wcF' }], ['뒤쪽 곳간', 1, 20.4, 28, -22, -11, { ...RM, fl: 'dirt', dark: 0.7 }], ['계단 뒤 골방', 1, 16, 20.4, -22, -19, { ...RM, n: 1, win: 0, dark: 0.8 }],
  // ── 2층
  ...ring(2, '2층'),
  ['숙소 1', 2, -28, -20.4, 13, 24, RM], ['짐방', 2, -20.4, -16, 21, 24, { ...RM, n: 1, win: 0, dark: 0.8 }], ['숙소 2', 2, -16, -6, 13, 24, RM], ['지휘소', 2, -6, 8, 13, 24, { ...RM, n: 3, rows: 2, dark: 0.1 }], ['통신실', 2, 8, 17, 13, 24, { ...RM, dark: 0.2 }], ['회의방', 2, 17, 28, 13, 24, { ...RM, w: 'green' }],
  ['큰 응접실', 2, -28, -12, -8, 10, { ...RM, n: 3, rows: 3, w: 'green', dark: 0.3 }], ['가족방 1', 2, 12, 28, -8, 1, { ...RM, n: 3, w: 'blue' }], ['가족방 2', 2, 12, 28, 1, 10, { ...RM, n: 3 }],
  ['침실 1', 2, -28, -17, -22, -11, RM], ['침실 2', 2, -17, -6, -22, -11, { ...RM, w: 'blue' }], ['욕실', 2, -6, 1, -22, -11, { ...RM, w: 'tile', fl: 'wcF' }], ['서재', 2, 1, 16, -22, -11, { ...RM, n: 3, w: 'green' }], ['침실 3', 2, 20.4, 28, -22, -11, RM], ['이불방', 2, 16, 20.4, -22, -19, { ...RM, n: 1, win: 0, dark: 0.8 }],
  // ── 3층 (북쪽은 지붕)
  ...ring(3, '3층'),
  ['저격 자리', 3, -28, -20.4, 13, 24, { ...RM, dark: 0.8 }], ['숙소 3', 3, -16, -4, 13, 24, RM], ['식당', 3, -4, 12, 13, 24, { ...RM, n: 3, rows: 2 }], ['무기방', 3, 12, 28, 13, 24, { ...RM, n: 3, dark: 0.3 }], ['3층 골방', 3, -20.4, -16, 21, 24, { ...RM, n: 1, win: 0, dark: 0.8 }],
  ['훈련방', 3, -28, -12, -8, 1, { ...RM, n: 3 }], ['숙소 4', 3, -28, -12, 1, 10, { ...RM, n: 3 }], ['촬영방', 3, 12, 28, -8, 1, { ...RM, n: 3, win: 0, dark: 0.2 }], ['숙소 5', 3, 12, 28, 1, 10, { ...RM, n: 3, w: 'blue' }],
  // ── 지하 땅굴
  ['땅굴 북쪽 복도', 0, -28, 28, -11, -8, { ...UG, n: 6 }], ['땅굴 남쪽 복도', 0, -28, 28, 10, 13, { ...UG, n: 6 }], ['지하 저수조', 0, -9, 9, -8, 10, { ...UG, n: 3, rows: 2 }],
  ['폭탄 제조실', 0, -28, -9, -8, 1, { ...UG, n: 3, dark: 0.15, w: 'brick', fl: 'conc' }], ['탄약고', 0, -28, -9, 1, 10, { ...UG, n: 3, w: 'brick', fl: 'conc' }], ['감금실', 0, 9, 28, -8, 1, { ...UG, n: 3, dark: 0.6 }], ['발전실', 0, 9, 28, 1, 10, { ...UG, n: 3, w: 'brick', fl: 'conc' }],
]);
const W = {}, M = { mat: 'metal' }, DW = { dbl: true, w: 1.7, lock: 0.12 }, EX = { mat: 'metal', ext: true }, ARC = { k: 'gap', w: 2.4, h: 2.75 }, BAL = { k: 'win', w: 3.2, sill: 1.0, head: 2.85, open: 1 };
const doors = [
  ...[0, 1, 2, 3].flatMap(f => [[f, -18.2, 13, M], [f, 18.2, -11, M]]),
  // 1층: 안뜰 아치
  ...[-5.4, 0, 5.4].flatMap(x => [[1, x, -8, ARC], [1, x, 10, ARC]]), ...[-4.6, 1, 6.6].flatMap(z => [[1, -9, z, ARC], [1, 9, z, ARC]]),
  [1, 0, 24, { ...EX, dbl: true, w: 2.6, tall: true, lock: 0.2 }], [1, 0, 13, { k: 'gap', w: 2.6, h: 2.8 }], [1, -28, 11.5, EX], [1, 28, -9.5, EX], [1, -21, -22, { ...EX, dbl: true, w: 3.0, tall: true }], [1, 9, 24, { ext: true, dbl: true, mat: 'glass', w: 2.0, lock: 0.3 }],
  [1, -24, 13, DW], [1, -20.4, 22.6, W], [1, -16, 22.6, W], [1, -9.5, 13, DW], [1, -3, 18, W], [1, 3, 18, W], [1, 8, 13, W], [1, 15, 20, W], [1, 21.5, 13, DW],
  [1, -12, -3.6, DW], [1, -12, 5.6, W], [1, -20, 1, W], [1, 12, -3.6, W], [1, 12, 5.6, W], [1, 20, 1, { lock: 0.4 }], [1, -24, -8, W], [1, -24, 10, W], [1, 24, -8, W], [1, 24, 10, W],
  [1, -20, -11, M], [1, -8.5, -11, W], [1, 1, -11, W], [1, 10, -11, W], [1, 24, -11, DW], [1, -14, -17, M], [1, 5, -16, W], [1, 16, -20.6, W], [1, 20.4, -20.6, W],
  [1, -3, -13.8, W], [2, -6, -16.6, W], [2, 1, -16.4, W],   // 옆방으로 바로
  // 2층
  ...[2, 3].flatMap(f => [...[-5.6, 0, 5.6].flatMap(x => [[f, x, -8, BAL], [f, x, 10, BAL]]), ...[-4.8, 1, 6.8].flatMap(z => [[f, -9, z, BAL], [f, 9, z, BAL]])]),
  [2, -24, 13, W], [2, -20.4, 22.6, W], [2, -11, 13, W], [2, 1, 13, DW], [2, 12.5, 13, M], [2, 22.5, 13, DW], [2, -16, 22.6, W], [2, -6, 19, { lock: 0.4 }], [2, 8, 19, W], [2, 17, 19, { lock: 0.4 }], [2, 28, 11.5, { ...EX, lock: 0.5 }],
  [2, -12, 1, DW], [2, -22, 10, W], [2, -22, -8, W], [2, 12, -3.6, W], [2, 12, 5.6, W], [2, 20, 1, { lock: 0.4 }], [2, 24, -8, W],
  [2, -22.5, -11, W], [2, -11.5, -11, W], [2, -2.5, -11, W], [2, 8, -11, DW], [2, 24, -11, W], [2, -17, -17, { lock: 0.4 }], [2, 16, -20.6, W], [2, 20.4, -20.6, W],
  // 3층
  [3, -24, 13, W], [3, -20.4, 22.6, W], [3, -10, 13, W], [3, 4, 13, DW], [3, 20, 13, { ...M, dbl: true, lock: 0.3 }], [3, -16, 22.6, W], [3, -4, 19, W], [3, 12, 19, { ...M, lock: 0.5 }], [3, -12, -3.6, W], [3, -12, 5.6, W], [3, -20, 1, W], [3, 12, -3.6, W], [3, 12, 5.6, W], [3, 20, 1, { lock: 0.4 }], [3, 24, 10, W],
  // 지하
  [0, 0, -8, { k: 'gap', w: 2.2, h: 2.3 }], [0, 0, 10, { k: 'gap', w: 2.2, h: 2.3 }], [0, -9, -4, M], [0, -9, 6, M], [0, 9, -4, M], [0, 9, 6, M], [0, -20, -8, M], [0, -20, 10, M], [0, 20, -8, { ...M, lock: 0.5 }], [0, 20, 10, M], [0, -20, 1, M], [0, 20, 1, { ...M, lock: 0.5 }],
];

export default {
  exits: false,   // 중동의 건물: 미국식 빨간 EXIT 표지 없음
  cfg: cfgOf(cells, stairs, { floors: [-3.4, 0, 3.4, 6.8], g: 1, bound: 58, gate: 6, fl: ['지하 땅굴', '1층', '2층', '3층'], yardLabel: '시장 거리', people: { sus: [20, 26], civ: [5, 8] }, folk: 'arab', plain: 6, clearT: 90, planPad: [4, 9, 5, 6],
    foe: { mix: [0.15, 0.4, 0.45], pistol: 0.22, hide: 0.45, roam: 0.45, hall: 3, check: 3, plate: 1.2 } }),
  sets: ['bazaar', 'store', 'home', 'street', 'cars', 'work', 'edu', 'shop', 'out', 'more'],
  town: { set: 'arab', wac: 0.25, N: 'vill shack fort shack', S: 'shack vill fort', W: 'fort shack vill shack', E: 'vill shack shack fort', gap: 2.6, d: 13, sand: true, cars: null, trees: null }, extra: bigExtras, outGlow: 0x1e160c, lamp: 'bulb', doors: { wood: ['walnut', 'oak'] },
  mats: ({ PB, FL }) => ({
    out: PB('clay_plaster', 0.3, 0xd9b98c), w: PB('clay_plaster', 0.4, 0xf0d9b0), old: PB('rough_plaster_brick_02', 0.32, 0xffeccc), blue: PB('damaged_plaster', 0.35, 0xb4d4d8), green: PB('damaged_plaster', 0.35, 0xccd6ac), brick: PB('sandstone_blocks_05', 0.35, 0xcdb28a), tile: PB('patterned_terracotta_tiling', 0.6, 0xc9d2cc), rock: PB('sandstone_blocks_05', 0.4, 0xc9ae86), stW: PB('clay_plaster', 0.35, 0xc2a57c),
    fl: PB('patterned_terracotta_tiling', 0.5, 0xc9a07c), terra: PB('patterned_terracotta_tiling', 0.45, 0xd2a582), dirt: PB('sandy_gravel_02', 0.4, 0xb79e78), conc: PB('concrete_floor_worn_001', 0.35, 0xa89a82), wcF: PB('interior_tiles', 0.6, 0xb7b09c),
    ce: PB('clay_plaster', 0.4, 0xffe6bc), rockC: PB('sandstone_blocks_05', 0.4, 0xb39c78), roofTop: PB('clay_plaster', 0.3, 0xb59a70), sill: FL(0xa98a5e, 0.9), frame: FL(0x5a4028, 0.7), trim: FL(0x7a5f3e, 0.85), step: PB('sandstone_blocks_05', 0.5, 0xb39a74), slabC: PB('clay_plaster', 0.4, 0xb59d78), blind: FL(0x5f4730, 0.8), asphalt: PB('sandy_gravel_02', 0.22, 0xc9ac80), pave: PB('sandstone_blocks_05', 0.35, 0xb89c72), conc2: FL(0x8a7a60, 0.9), shed: FL(0x3a3228, 0.95), beam: FL(0x7a5836, 0.8),
  }),
  fill: (r) => /복도|통로|골방|짐방|이불|밑 창고/.test(r.name) ? null : r.f === 0 ? [[['bazaar/crate', 0, 0], ['bazaar/ammo', 0.8, 0.2, 0.4]], [['x:sacks', 0, 0, 0, { args: [2] }]], [['x:palletS', 0, 0]]] : /숙소|침실|가족|응접|회의|손님|찻집/.test(r.name) ? [[['bazaar/fstool', 0, 0], ['bazaar/stool', 0.6, 0.3]], [['x:sacks', 0, 0, 0, { args: [3] }]], [['bazaar/pillows', 0, 0], ['x:tea', 0.9, 0, 0, { y: 0.02, c: false }]]] : [[['x:sacks', 0, 0, 0, { args: [1] }], ['bazaar/pot1', 0.9, 0.2]], [['bazaar/crate', 0, 0], ['bazaar/jerry', 0.7, 0.1]], [['store/crate2', 0, 0], ['bazaar/amphora', 0.8, 0]]],
  host: (r) => ['감금실', '촬영방', '지하 저수조', '이불방'].includes(r.name),
  build(B) {
    const T = build(B, { cells, stairs, doors, win: { w: 1.15, every: 3.4, sill: 0.95, head: 2.3, shut: 0.5, bars: 1 }, lamp: {} }), { MT, F, at, rand, box, slab2 } = B, { get, put, along, hang, grid, desk } = T, J = (k) => (rand() - 0.5) * k, FL = [-3.4, 0, 3.4, 6.8];
    const carpet = (f, x, z, k, w = 3.4, h = 2.3, r = 0) => put(f, 'x:carpet', x, z, r, { args: [k, w, h], c: false, wall: true, y: 0.002 });
    // 천장 나무 보
    for (const c of cells) if (c.f > 0 && !/복도|욕실|세면|빨래|골방|짐방|이불|밑/.test(c.name)) { at(c.f); const lx = c.x1 - c.x0 > c.z1 - c.z0, n = Math.floor((lx ? c.x1 - c.x0 : c.z1 - c.z0) / 1.7); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (lx) box(c.x0 + (c.x1 - c.x0) * t, FL[c.f] + 3.07, (c.z0 + c.z1) / 2, 0.16, 0.18, c.z1 - c.z0 - 0.2, MT.beam, false); else box((c.x0 + c.x1) / 2, FL[c.f] + 3.07, c.z0 + (c.z1 - c.z0) * t, c.x1 - c.x0 - 0.2, 0.18, 0.16, MT.beam, false); } }
    // 아치 (안뜰 둘레 · 대문)
    for (const x of [-5.4, 0, 5.4]) for (const z of [-8, 10]) put(1, 'x:arch', x, z, 0, { c: false, wall: true }); for (const z of [-4.6, 1, 6.6]) for (const x of [-9, 9]) put(1, 'x:arch', x, z, PI / 2, { c: false, wall: true }); put(1, 'x:arch', 0, 13, 0, { args: [2.6, 2.85, 0.2], c: false, wall: true });

    // ───── 1층
    { const c = get('찻집'); for (const [x, z] of [[-13.6, 16], [-9.4, 16.4], [-5.6, 15.6], [-13.4, 20.6], [-9, 21], [-5.4, 20.4]]) { put(1, 'bazaar/gtable', x, z, J(0.4), { r: 0.7 }); put(1, 'x:tea', x, z, 0, { y: 0.49, c: false }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + J(0.8); put(1, i % 2 ? 'bazaar/wstool' : 'bazaar/gchair', x + Math.sin(a) * 0.95, z + Math.cos(a) * 0.95, a + PI); } } put(1, 'x:till', -13.6, 23.2, PI, { s: 1 }); along(c, 'W', 'bazaar/cabinet', { a: 1.4, step: 1.4, n: 3, off: 0.42 }); for (const x of [-12, -6]) put(1, 'x:lantern', x, 18.4, 0, { y: 3.0, args: [0.5], c: false, wall: true }); hang(c, 'N', 'x:sign', 0.8, 2.5, { args: ['찻집', '#6a3a22', '#f2e2bc', 1.8, 0.45], off: 0.12 }); }
    { const c = get('잡화점'); for (const x of [6, 9.4, 12.6]) for (const z of [16.4, 19.6]) put(1, 'x:gondola', x, z, PI / 2, { args: [(x + z) | 0], r: 0.9 }); put(1, 'x:till', 5, 22, PI / 2); along(c, 'N', 'store/shelf', { a: 6.6, step: 2.5, n: 2, off: 0.42 }); put(1, 'x:sacks', 14, 22.8, 0, { args: [4] }); put(1, 'bazaar/lpg', 14.4, 14, 0); put(1, 'bazaar/lpg', 14.3, 14.6, 1); }
    { const c = get('포목점'); for (const [x, z] of [[17.6, 16.4], [21.6, 17], [25.4, 16.4], [18, 20.4], [22, 21], [25.8, 20.4]]) put(1, 'x:clothes', x, z, J(0.3), { args: [Math.abs(x * z) | 0] }); along(c, 'E', 'x:bookcase', { a: 1.6, step: 2.1, n: 4, off: 0.4, args: [3] }); put(1, 'bazaar/table', 24, 22.8, 0); carpet(1, 20, 18.8, 1); carpet(1, 24.2, 18.6, 2); }
    { const c = get('곡물 창고'); grid(c, 3, 4, [1.4, 1.6, 2.6, 1.6], (x, z, i, k) => { if (rand() < 0.82) put(1, rand() < 0.6 ? 'x:sacks' : 'x:pallet', x, z, J(0.4), { args: [i + k * 3 + 1] }); }); }
    { const c = get('대문 통로'); put(1, 'x:sbag', -1.9, 15.4, PI, { args: [4] }); put(1, 'x:sbag', 1.9, 17.6, PI, { args: [4] }); put(1, 'bazaar/amphora', -2.6, 22.8); put(1, 'bazaar/pot1', 2.6, 23); put(1, 'x:lantern', 0, 18.6, 0, { y: 3.1, args: [0.4], c: false, wall: true }); void c; }
    { const c = get('도자기 공방'); along(c, 'N', 'store/shelf', { a: 1.6, step: 2.5, n: 3, off: 0.42 }); for (let i = 0; i < 9; i++) put(1, ['bazaar/pot1', 'bazaar/vase1', 'bazaar/jug', 'bazaar/clay'][i % 4], -26.8 + i * 0.85, -7.5, J(3), { y: 0.9 + (i % 2) * 0.62, c: false, r: 0 }); for (const [x, z] of [[-24, -3.4], [-19.6, -3], [-16, -4.4]]) { put(1, 'bazaar/table', x, z, J(0.2)); put(1, 'bazaar/clay', x + 0.4, z, J(3), { y: 0.96, c: false }); put(1, 'bazaar/vase1', x - 0.6, z, 0, { y: 0.96, c: false }); } for (let i = 0; i < 10; i++) put(1, ['bazaar/amphora', 'bazaar/pot1', 'bazaar/vase1'][i % 3], -27.3 + (i % 5) * 0.6, -0.4 - (i / 5 | 0) * 0.6, J(3)); put(1, 'x:boiler', -26.4, -4.4, PI / 2); }
    { const c = get('부엌'); along(c, 'N', (i) => i % 2 ? 'bazaar/stove' : 'bazaar/cabinet', { a: 1.2, step: 1.3, n: 5, off: 0.45 }); put(1, 'bazaar/table', -22, 5.6, 0); put(1, 'bazaar/table', -17, 5.8, PI / 2); for (let i = 0; i < 4; i++) put(1, 'bazaar/wstool', -22.6 + i * 0.9 - (i > 1 ? 0.6 : 0), 5.6 + (i % 2 ? 0.95 : -0.95), 0); along(c, 'W', 'x:sacks', { a: 1.4, step: 1.4, n: 4, off: 0.6, args: [2] }); for (let i = 0; i < 4; i++) put(1, 'bazaar/lpg', -13 - i * 0.45, 9.4, i); put(1, 'bazaar/mjug', -22.4, 5.5, 0, { y: 0.96, c: false }); }
    const majlis = (n, f, col, k) => { const c = get(n, f); along(c, 'N', 'x:majlis', { a: 1.3, b: 1.2, step: 2.02, off: 0.46, args: [col] }); along(c, c.x0 < 0 ? 'W' : 'E', 'x:majlis', { a: 2.4, b: 1.2, step: 2.02, off: 0.46, args: [col] }); const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2; carpet(f, cx - 2, cz, k, 4.2, 2.8); carpet(f, cx + 2.6, cz + 0.6, k + 1, 3, 2, 0.12); put(f, 'bazaar/gtable', cx - 2, cz, 0); put(f, 'x:tea', cx - 2, cz, 0, { y: 0.49, c: false }); put(f, 'x:lantern', cx, cz, 0, { y: 3.0, args: [0.4], c: false, wall: true }); put(f, 'bazaar/plant', c.x0 + 0.7, c.z1 - 0.7); };
    majlis('손님방', 1, 0x2f4a5c, 1); majlis('회의방', 2, 0x7a2a24, 0); majlis('가족방 1', 2, 0x5a3a5c, 2);
    { const c = get('사무실'); desk(1, 17, 4.4, 0); desk(1, 22, 4.4, 0); along(c, 'E', 'x:file', { a: 1, step: 0.56, n: 6, off: 0.33 }); put(1, 'store/chest', 27.4, 8.6, -PI / 2); put(1, 'bazaar/table', 18.6, 8, 0); hang(c, 'S', 'x:plans', 0.3, 1.6, { args: [2] }); }
    { const c = get('차고'); put(1, 'cars/pickup', -23.6, -16.2, 0.04, { r: 0 }); put(1, 'bazaar/table', -16.4, -12.4, 0); along(c, 'E', 'store/shelf', { a: 1.6, b: 6, step: 2.5, n: 1, off: 0.42 }); for (let i = 0; i < 6; i++) put(1, 'bazaar/tyre', -27.2 + (i % 2) * 0.1, -20.8 + (i % 3) * 0.02, 0, { y: i * 0.17 }); put(1, 'store/barrel', -15, -20.8); put(1, 'store/barrelR', -15.7, -21, 1); put(1, 'bazaar/jerry', -17, -20.4); put(1, 'x:mtable', -19, -12, 0); put(1, 'store/gen', -17.4, -18, 0.4); }
    { const c = get('목공실'); for (const [x, z] of [[-10.6, -16], [-6.4, -15.4], [-8.4, -19.6]]) put(1, 'bazaar/table', x, z, J(0.3)); along(c, 'N', 'store/crate', { a: 1, step: 0.8, n: 5, off: 0.6 }); along(c, 'E', 'store/rack', { a: 1, step: 1.4, n: 3, off: 0.4 }); }
    { const c = get('공동 세면장'); along(c, 'W', 'x:basin', { a: 1.2, step: 0.95, n: 7, off: 0.3 }); along(c, 'N', 'x:shower', { a: 1, step: 1.1, n: 6, off: 0.55 }); put(1, 'x:bench3', 1, -15.4, 0); }
    { const c = get('빨래터'); along(c, 'N', 'x:washer', { a: 0.8, step: 0.7, n: 6, off: 0.36 }); for (const z of [-19, -16.6, -14.2]) put(1, 'x:clothes', 9, z, 0, { args: [Math.abs(z) | 0] }); put(1, 'x:tank', 14.8, -20.8); put(1, 'x:basin', 15.7, -14, -PI / 2); put(1, 'store/tote', 12, -15, 0.3); }
    { grid(get('뒤쪽 곳간'), 3, 3, [1.4, 1.4, 1.8, 2.4], (x, z, i, k) => { if (rand() < 0.75) put(1, ['x:pallet', 'x:sacks', 'bazaar/crate'][(i + k) % 3], x, z, J(0.4)); }); put(1, 'bazaar/crate', 18.2, -21.3, PI / 2); put(1, 'x:sacks', -18.4, 23, 0); }
    // ───── 숙소 · 침실
    const dorm = (n, f, k) => { const c = get(n, f), w = c.x1 - c.x0, d = c.z1 - c.z0; along(c, 'E', (i) => i % 3 === 2 ? 'x:locker' : 'x:bunk', { a: 1.4, b: 1.2, step: 1.5, off: 1.2, flip: PI, r: 0.6 }); if (w > 9) along(c, 'W', (i) => i % 3 === 1 ? 'bazaar/daybed' : 'x:bunk', { a: 1.4, b: 1.2, step: 2.1, off: 1.2, r: 0.6 }); carpet(f, (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, k, 2.8, 1.9); put(f, 'bazaar/table', (c.x0 + c.x1) / 2, c.z0 + d * 0.32, 0); put(f, 'bazaar/fstool', (c.x0 + c.x1) / 2 + 0.6, c.z0 + d * 0.32 + 0.9, 0); put(f, 'bazaar/ammo', (c.x0 + c.x1) / 2 - 0.4, c.z0 + d * 0.32, 1, { y: 0.96, c: false }); put(f, 'store/bag', (c.x0 + c.x1) / 2, c.z1 - 1, J(3), { c: false }); };
    dorm('숙소 1', 2, 0); dorm('숙소 2', 2, 1); dorm('숙소 3', 3, 2); dorm('숙소 4', 3, 0); dorm('숙소 5', 3, 1);
    const bed = (n, f, k) => { const c = get(n, f), cx = (c.x0 + c.x1) / 2; put(f, 'x:bed', cx, c.z0 + 1.3, 0); put(f, 'x:wardrobe', c.x0 + 0.4, c.z0 + 3.4, PI / 2); put(f, 'bazaar/cabinet', c.x1 - 0.45, c.z0 + 4, -PI / 2); carpet(f, cx, c.z0 + 4.6, k, 3.2, 2.2); put(f, 'bazaar/daybed', cx - 1, c.z1 - 3, PI); put(f, 'bazaar/tv', c.x1 - 0.6, c.z1 - 2, -PI / 2, { y: 0.5, c: false }); put(f, 'store/crate2', c.x1 - 0.6, c.z1 - 2, -PI / 2, { r: 0.2 }); put(f, 'bazaar/plant', c.x0 + 0.7, c.z1 - 0.8); };
    bed('침실 1', 2, 0); bed('침실 2', 2, 1); bed('침실 3', 2, 2);
    // ───── 2층
    { const c = get('지휘소'); put(2, 'bazaar/table', 0, 17.6, 0, { r: 0.7 }); put(2, 'bazaar/table', 2.4, 17.6, 0, { r: 0.7 }); put(2, 'x:plans', 1.2, 17.6, 0, { y: 0.98, args: [0], c: false, r: 0.5 }); for (let i = 0; i < 6; i++) put(2, 'bazaar/pchair', -0.6 + (i % 3) * 1.6, 17.6 + (i < 3 ? -1.05 : 1.05), i < 3 ? 0 : PI); for (const [t, k] of [[0.2, 0], [0.42, 1], [0.8, 2]]) hang(c, 'N', 'x:plans', t, 1.7, { args: [k] }); along(c, 'W', 'store/crate', { a: 1.4, b: 4, step: 1.2, n: 3, off: 0.5 }); put(2, 'x:radio', 7.2, 22.4, -PI / 2, { y: 0.96, c: false }); put(2, 'bazaar/table', 7.2, 22.4, PI / 2); put(2, 'x:sbag', -3, 22.8, PI, { args: [4] }); }
    { const c = get('통신실'); for (const x of [10, 13]) { put(2, 'bazaar/table', x + 0.6, 22.9, 0); put(2, 'x:radio', x + 0.2, 22.9, PI, { y: 0.96, c: false }); put(2, 'x:radio', x + 1.1, 22.9, PI, { y: 0.96, c: false }); put(2, 'bazaar/pchair', x + 0.6, 21.8, 0); } for (let i = 0; i < 3; i++) put(2, 'o:rackT', 16.5, 15 + i * 0.66, -PI / 2); put(2, 'store/gen', 9, 15, 0.2); hang(c, 'W', 'x:plans', 0.3, 1.6, { args: [1] }); }
    { const c = get('큰 응접실'); for (const s of ['W', 'N', 'S']) along(c, s, 'x:majlis', { a: 1.4, b: 1.6, step: 2.02, off: 0.46, args: [0x7a2a24] }); for (const [x, z, k] of [[-22, -3.4, 0], [-22, 4.8, 1], [-16.8, -3, 2], [-16.6, 5, 0]]) { carpet(2, x, z, k, 4, 2.7); put(2, 'bazaar/gtable', x, z, 0); put(2, 'x:tea', x, z, 0, { y: 0.49, c: false }); put(2, 'bazaar/pillows', x + 1.3, z + 0.9, J(3)); } for (const [x, z] of [[-20, -2], [-20, 4]]) { put(2, 'x:column', x, z, 0, { args: [3.15, 0xb59a70] }); } for (const x of [-23, -17]) put(2, 'x:lantern', x, 1, 0, { y: 3.0, args: [0.5], c: false, wall: true }); }
    { const c = get('가족방 2'); put(2, 'home/sofa', 16, 9.3, PI); put(2, 'bazaar/table', 16, 7.2, 0); put(2, 'bazaar/tv', 16, 1.5, 0, { y: 0.6, c: false }); put(2, 'home/tvstand', 16, 1.5, 0); put(2, 'bazaar/daybed', 26.8, 4, -PI / 2); put(2, 'home/hutch', 23, 1.5, 0); carpet(2, 17, 5, 1, 4, 2.7); put(2, 'bazaar/cabinet', 27.4, 8, -PI / 2); void c; }
    { const c = get('욕실'); along(c, 'N', 'x:basin', { a: 1, step: 1, n: 3, off: 0.3 }); along(c, 'E', 'x:toilet', { a: 1.4, step: 1.4, n: 3, off: 0.4 }); put(2, 'x:shower', -5.4, -20.8); put(2, 'x:tank', -5, -13.4); }
    { const c = get('서재'); for (const x of [3.6, 6.4, 9.2]) put(2, 'x:bookcase', x, -18.4, PI / 2, { args: [x | 0], r: 0.9 }); along(c, 'N', 'x:bookcase', { a: 9.6, step: 2.1, n: 2, off: 0.4, args: [7] }); desk(2, 12.4, -15.4, PI / 2, { pc: false }); carpet(2, 8, -14, 2, 4, 2.7); put(2, 'bazaar/daybed', 3.4, -12.4, 0); }
    put(2, 'home/box', -18.2, 22.8, 0.2); put(2, 'store/crate2', 18.2, -20.6, 0.1);
    // ───── 3층
    { put(3, 'x:sbag', -26, 22.9, PI, { args: [3] }); put(3, 'x:sbag', -23.6, 22.9, PI, { args: [3] }); put(3, 'x:sbag', -27.1, 18.4, PI / 2, { args: [3] }); put(3, 'bazaar/mcrate', -24, 16, 0.3); put(3, 'bazaar/pchair', -25, 21, PI); put(3, 'bazaar/ammo', -24.6, 21.4, 0); put(3, 'x:carpet', -24.8, 20, 0, { args: [2, 2, 1.3], c: false, wall: true }); }
    { const c = get('식당'); for (const x of [-0.6, 4.2, 9]) for (const z of [16.8, 20.6]) { put(3, 'bazaar/table', x, z, 0, { r: 0.7 }); for (let i = 0; i < 4; i++) put(3, 'bazaar/fstool', x - 0.6 + (i % 2) * 1.2, z + (i < 2 ? -0.95 : 0.95), 0); } along(c, 'S', 'bazaar/stove', { a: 1, step: 0.8, n: 3, off: 0.45 }); along(c, 'E', 'x:sacks', { a: 7.6, step: 1.3, n: 2, off: 0.6 }); }
    { const c = get('무기방'); along(c, 'E', 'store/rack', { a: 1, step: 1.4, off: 0.4 }); along(c, 'S', 'store/shelf', { a: 1.8, step: 2.6, n: 5, off: 0.42 }); grid(c, 4, 2, [2.4, 3.2, 3.4, 4], (x, z, i, k) => { put(3, 'bazaar/mcrate', x, z, J(0.3)); put(3, 'bazaar/mcrate', x + 0.03, z, J(0.2), { y: 0.3 }); if ((i + k) % 2) put(3, 'bazaar/ammo', x, z, 1, { y: 0.61, c: false }); }); }
    { const c = get('훈련방'); for (const [x, z, r] of [[-24, -4, 0], [-20, -2.6, PI / 2], [-16, -5, 0.2]]) put(3, 'x:sbag', x, z, r, { args: [4] }); for (const z of [-6, -3.6, -1.2]) put(3, 'x:mat', -26.2, z, 0, { args: [2] }); hang(c, 'N', 'x:plans', 0.6, 1.6, { args: [1] }); put(3, 'store/barrel', -13.2, -0.2); }
    { const c = get('촬영방'); at(3); box(20, FL[3] + 1.5, -7.7, 9, 2.6, 0.04, MT.blind, false); put(3, 'x:carpet', 20, -5.6, 0, { args: [0, 4, 2.7], c: false, wall: true }); put(3, 'bazaar/pchair', 20, -6, 0); for (const [x, r] of [[16.6, 0.6], [23.4, -0.6]]) put(3, 'x:spk', x, -1, r + PI, { s: 1 }); put(3, 'bazaar/table', 20, -1, 0); put(3, 'x:pc', 20, -1, 0, { y: 0.96, c: false }); along(c, 'E', 'store/crate', { a: 1.2, step: 1.2, n: 4, off: 0.5 }); }
    put(3, 'store/barrelR', -18.4, 22.8);
    // ───── 지하
    { const c = get('폭탄 제조실'); grid(c, 3, 2, [3, 3.6, 2.6, 2.6], (x, z, i, k) => { put(0, 'bazaar/table', x, z, 0, { r: 0.8 }); put(0, ['bazaar/lpg', 'bazaar/jcan', 'x:radio'][(i + k) % 3], x + 0.4, z, J(1), { y: 0.96, c: false, r: 0.8 }); put(0, 'bazaar/wstool', x, z + 0.95, 0); }); along(c, 'W', 'store/barrelB', { a: 1, step: 0.75, n: 9, off: 0.45 }); along(c, 'N', 'bazaar/lpg', { a: 11, step: 0.5, n: 8, off: 0.35 }); hang(c, 'S', 'x:plans', 0.3, 1.6, { args: [0] }); }
    { grid(get('탄약고'), 6, 3, [1.4, 1.8, 1.8, 1.8], (x, z, i, k) => { if (k === 1 && i % 2) return; put(0, 'bazaar/mcrate', x, z, J(0.2)); put(0, 'bazaar/mcrate', x, z, J(0.2), { y: 0.3 }); if (rand() < 0.5) put(0, 'bazaar/ammo', x, z, J(3), { y: 0.6, c: false }); }); }
    { for (const [x, z] of [[14, -4], [19.6, -4]]) put(0, 'x:bars', x, z, PI / 2); put(0, 'bazaar/daybed', 26.6, -2, -PI / 2); put(0, 'bazaar/fstool', 11.6, -2); put(0, 'store/can', 22, -7); put(0, 'bazaar/pchair', 23.4, -3.4, -PI / 2); }
    { for (const x of [13, 18, 23]) put(0, 'store/gen', x, 5.6, J(0.2), { s: 1.6 }); along(get('발전실'), 'E', 'store/barrelR', { a: 1, step: 0.75, n: 6, off: 0.5 }); for (let i = 0; i < 5; i++) put(0, 'bazaar/jerry', 11 + i * 0.4, 9.4, J(1)); }
    { for (const x of [-6, -2, 2, 6]) for (const z of [-5, 1, 7]) if (rand() < 0.86) put(0, 'x:column', x, z, 0, { args: [3.15, 0x8f7a5a], r: 0.5 }); for (const [x, z] of [[-7.8, -1.6], [7.8, 3.4], [-4, 4]]) put(0, 'x:tank', x, z); put(0, 'x:sbag', 0, -4, 0, { args: [4] }); put(0, 'x:sbag', 0, 5.4, 0, { args: [3] }); }
    // ───── 복도 엄폐물
    for (const f of [0, 1, 2, 3]) for (const [x, z, id, r] of [[-22.6, -10.4, 'x:sacks', 0], [4, -10.4, 'store/crate', 0], [24.6, 12.4, 'x:sacks', PI], [-6, 12.5, 'store/crate', 0.1], [-14, 10.6, 'bazaar/crate', PI / 2], [13.6, -8.6, 'bazaar/crate', PI / 2]]) put(f, id, x + J(2), z, r, { args: id === 'x:sacks' ? [f + 1] : undefined });
    for (const f of [1, 2, 3]) for (const [x, z] of [[-10.5, -9.5], [10.5, 11.5], [10.5, -9.5], [-10.5, 11.5]]) put(f, 'x:lantern', x, z, 0, { y: 3.05, args: [0.35], c: false, wall: true });

    // ───── 바깥: 안뜰 · 시장 거리
    at('out'); slab2(-9, 9, -8, 10, -0.04, 0, MT.pave); B.physics.addStaticBox(0, -0.125, 1, 9, 0.125, 9);
    const o = (id, x, z, r = 0, q = {}) => { at('out'); F(id, x, z, r, q); };
    o('x:fount', 0, 1); for (const [x, z] of [[-6.6, -5.6], [6.8, 7.8]]) B.palms.push([x, z, 0.72]); o('x:sbag', -4.4, 5.6, 0.3, { args: [4] }); o('x:sbag', 4.6, -3.4, 0.4, { args: [4] }); o('bazaar/amphora', 7.8, -6.8); o('bazaar/pot1', 7.2, -7.2); o('bazaar/amphora', -7.8, 8.8); o('bazaar/bench', -7.6, 1, PI / 2); o('bazaar/bench', 7.6, 3, -PI / 2); o('bazaar/crate', 2.6, 7.8, 0.4); o('store/crate', -2.8, -6, 0.2);
    B.yard({ holes: [[-28, 28, -22, 24]], pave: [[-28, 28, 24, 26], [-30, -28, -22, 24], [28, 30, -22, 24]], paveH: 0.08, far: [[-36, -72, 40, 18, 9], [16, -76, 44, 20, 12], [-76, -6, 20, 50, 8], [76, 4, 20, 54, 11], [-38, 78, 34, 18, 9], [36, 78, 40, 18, 13], [70, 52, 20, 30, 7]], posts: [-40, 40] });
    for (const [x, z, r, k] of [[-22, 32, 0, 1], [-15.6, 32.4, 0.06, 2], [14, 32, -0.05, 3], [20.6, 32.4, 0.04, 4], [-22, 41, PI, 5], [15, 41, PI, 6], [22, 41.4, PI + 0.05, 7]]) o('x:stallM', x, z, r, { args: [k] });
    for (const [x, z, s] of [[-34, 30, 2], [33, 34, 5], [-40, -14, 7], [40, -20, 3], [36, 12, 9]]) B.palms.push([x, z, 0.8 + s * 0.045]); o('cars/wreck2', -38, 12, 0.5); o('cars/pickup', 38, -4, 0.1); o('cars/wreck1', 6, 46, 1.3); o('cars/van', -36, -30, 1.2); for (const [x, z] of [[-31.6, -10], [31.4, 18], [30.9, 18.7]]) o('store/barrelR', x, z); o('x:sacks', -11, 32.2, 0, { args: [3] }); for (const [x, z, r] of [[-7, 30, 0.1], [7, 30.4, -0.1]]) o('x:sbag', x, z, r, { args: [4] });
    for (const x of [-24, -13, 21]) o('x:awning', x, 24.15, 0, { y: 2.75, args: [3.2, [0x8a3a2c, 0x2f5a6a, 0x9a7a34][Math.abs(x) % 3]], c: false }); o('x:awning', 9, 24.15, 0, { y: 2.85, args: [4, 0x2f5a6a], c: false }); for (const [x, z] of [[-22, -14], [-6, -17], [10, -14.6]]) o('x:tank', x, z, 0, { y: 6.8 }); for (const [x, z] of [[-24, 18], [22, 4], [6, 19]]) o('x:tank', x, z, 0, { y: 10.2 });
    T.porch(0, 24, 'S', 3.6, 3.05); T.porch(-28, 11.5, 'W', 1.8, 2.8); T.porch(28, -9.5, 'E', 1.8, 2.8); T.porch(-21, -22, 'N', 3.8, 3.05); at('out'); for (const x of [-24, 24]) box(x, 5, 24.2, 0.3, 10, 0.3, MT.sill, false);
    for (const r of [[-18.5, 0, 19, 46], [18.5, 0, 19, 46], [0, -15, 18, 14], [0, 17, 18, 14]]) B.footprints.push({ x: r[0], z: r[1] + (r[0] ? 1 : 0), w: r[2], d: r[3], rot: 0, c: '#a08860' });
    // 옥상 톱니 담 · 나무 창살 발코니 · 통나무 끝 · 벽 등
    at('out'); const teeth = (a, b, z, y, h) => { const n = Math.round((b - a) / 1.3); for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; h ? box(t, y, z, 0.6, 0.6, 0.34, MT.out, false) : box(z, y, t, 0.34, 0.6, 0.6, MT.out, false); } };
    teeth(-27.7, 27.7, 24, 10.95, 1); teeth(-10.7, 23.7, -28, 10.95, 0); teeth(-10.7, 23.7, 28, 10.95, 0); teeth(-27.7, 27.7, -22, 7.55, 1);
    for (const f of [2, 3]) for (const x of [-18.4, -4.6, 4.6, 18.4]) { const y = FL[f]; box(x, y + 1.5, 24.5, 2.5, 2.3, 0.9, MT.beam, false); for (let i = 0; i < 9; i++) box(x - 1.1 + i * 0.275, y + 1.6, 24.97, 0.05, 1.7, 0.05, MT.sill, false); for (const v of [0.72, 1.6, 2.48]) box(x, y + v, 24.98, 2.4, 0.07, 0.06, MT.sill, false); box(x, y + 2.74, 24.6, 2.8, 0.14, 1.2, MT.trim, false); for (const s of [-0.9, 0.9]) box(x + s, y + 0.2, 24.4, 0.14, 0.3, 0.8, MT.trim, false); }
    for (let x = -26.5; x <= 26.5; x += 1.6) box(x, 10.0, 24.25, 0.16, 0.16, 0.5, MT.trim, false);
    for (const [x, z] of [[-14, 25], [14, 25], [-26, 25.4], [26, 25.4]]) { F('x:lantern', x, z, 0, { y: 3.6, args: [0.3], c: false }); B.lamp(x, 3.2, z, { h: 3.2, power: 0.8, dist: 9, ty: 0, color: 0xffc27a, zone: -1 }); }
    for (const [x, z] of [[-6, -4], [6, 6]]) B.lamp(x, 3.4, z, { h: 3.4, power: 0.9, dist: 11, ty: 0, color: 0xffc88c, zone: -1 });
    const fe = T.fire({ f: 2, side: 'E', x: 28, z: 11.5, dz: 2.9, name: '바깥 계단', desc: '바깥 계단 → 2층 남쪽 회랑 끝. 안뜰을 내려다보며 시작' });
    return { marks: [fe.mark], entries: [
      { id: 'front', name: '대문', x: 0, z: 35, yaw: 0, dx: 0, dz: 24, desc: '높은 철 양문 → 통로 → 안뜰. 위층 회랑에서 모두 내려다봄' },
      { id: 'shop', name: '잡화점', x: 9, z: 30, yaw: 0, dx: 9, dz: 24, desc: '가게 유리문 → 잡화점 → 1층 남쪽 회랑' },
      { id: 'west', name: '서쪽 골목', x: -34, z: 11.5, yaw: -PI / 2, dx: -28, dz: 11.5, desc: '철문 → 1층 남쪽 회랑 서쪽 끝. 계단이 바로 옆' },
      { id: 'east', name: '동쪽 골목', x: 34, z: -9.5, yaw: PI / 2, dx: 28, dz: -9.5, desc: '철문 → 1층 북쪽 회랑 동쪽 끝. 뒤쪽 계단이 가까움' },
      { id: 'garage', name: '차고', x: -21, z: -28, yaw: PI, dx: -21, dz: -22, desc: '높은 철 양문 → 차고 → 목공실' }, fe.entry ] };
  },
};
