// 환경 8종 자료: 땅 사진 5장(A 바탕 · B 섞임 · C 비탈 바위 · D 흙길 · 물가 · E 도로), 하늘, 안개, 빛, 날씨, 식물, 지형 모양
//   높이 함수는 (x, z) → 미터. 노는 자리 안쪽 비탈은 대체로 32° 아래 (플레이어 · 좀비 · 차량이 다님)
import { ss, lerp } from './noise.js';

const B = {
  forest: {
    ko: '숲', g: ['forrest_ground_01', 'forest_leaves_03', 'mossy_rock', 'brown_mud_rocks_01', 'asphalt_02'], size: [3.2, 2.6, 4.5, 2.6, 4],
    tint: [0xb9c2a4, 0xc9bfa6, 0xc2c8b8, 0xc4b7a4, 0xb0b0ae], tk: [1.15, 1.6, 1.1, 1.3, 1.15], rough: [0.95, 0.88, 0.85, 0.8, 0.86],
    fog: 0x8b969d, dens: 0.0034, sun: 1.5, sunC: 0xfff0dc, hemi: [0xbccada, 0x4a4a36, 0.75], env: 0.85, exp: 1.05, sky: 1.0, wx: 'rain', wet: 0.4,
    trees: [['fir', 0.5], ['firB', 0.32], ['broad', 0.18]], treeN: 3000, treeGap: 4.4, farTree: 1500, tTint: [0x9aa68a, 0xb4bb9a, 0x8b9a80],
    bush: [['fern', 0.55], ['bushB', 0.2], ['nettle', 0.25]], bushN: 1500, bTint: 0xb4c09c,
    grass: { cells: ['grassC', 'grassB', 'fern'], tint: [0x8a9a62, 0xa3a86e], d: 0.8, h: 0.85 }, rocks: ['rock_moss_set_01', 'rock_moss_set_01_1', 'rock_moss_set_01_3', 'boulder_01'], rockN: 150, top: 'moss',
    h: (n, x, z) => 10.5 * n.fbm(x / 190, z / 190, 3) + 2.2 * n.fbm(x / 52 + 9, z / 52, 3) + 0.35 * n.n(x / 11, z / 11),
    far: 46, map: ['#3d4a35', '#59664a'], water: null,
  },
  coast: {
    ko: '해안', g: ['leafy_grass', 'coast_sand_01', 'lichen_rock', 'coast_sand_03', 'asphalt_02'], size: [2.6, 3.4, 5, 3.2, 4],
    tint: [0xb8bc9c, 0xd6cfbf, 0xc9c6bc, 0xc9c0ae, 0xb4b2ac], tk: [1.05, 1.1, 1.1, 1.1, 1.1], rough: [0.92, 0.95, 0.85, 0.92, 0.88],
    fog: 0xa3a6a4, dens: 0.0030, sun: 1.25, sunC: 0xfff3e4, hemi: [0xccd2d6, 0x5a5648, 0.9], env: 0.95, exp: 1.05, sky: 1.0, wx: 'wind', wet: 0.2,
    trees: [['pine', 0.7], ['deadB', 0.15], ['oak', 0.15]], treeN: 480, treeGap: 8, farTree: 160, tTint: [0xb0b898, 0xa4ac8c],
    bush: [['bushB', 0.5], ['bushC', 0.35], ['bushA', 0.15]], bushN: 700, bTint: 0xc4c6aa,
    grass: { cells: ['grassA', 'grassA', 'grassC'], tint: [0xb4b48a, 0xc9c29a], d: 1, h: 1.05 }, rocks: ['coastal_cliff_01', 'nq_boulder_03', 'nq_boulder_04', 'boulder_01'], rockN: 170, top: null,
    waterY: 0, sea: true,
    h: (n, x, z) => {
      const zs = -178 + 40 * n.fbm(x / 210, 3.3, 2), d = z - zs, cl = ss(0.02, 0.3, n.n(x / 150 + 40, 7.7));   // zs: 물가 선 · cl: 절벽(1) / 완만(0)
      const top = 11 + 3.6 * n.fbm(x / 150, z / 150, 3) + 0.9 * n.fbm(x / 40, z / 40, 2);
      const sea = d < 0 ? Math.max(z < -268 ? -9 : -0.95, d * 0.045) : 0, beach = Math.min(1.5, Math.max(0, d) * 0.07) + 0.12 * n.n(x / 9, z / 9);
      const t = lerp(ss(14, 95, d), ss(17, 31, d), cl);
      return sea + beach + (top - 1.5) * t;
    },
    far: 24, map: ['#6b6f55', '#8b8b6c'],
  },
  snow: {
    ko: '설원', g: ['snow_02', 'snow_03', 'lichen_rock', 'rocks_ground_02', 'asphalt_snow'], size: [4.2, 3.2, 5, 3, 4.5],
    tint: [0xdfe5ec, 0xd6dde6, 0xb4b8bc, 0xb4b6ba, 0xccd1c3], tk: [1, 1.15, 1, 1.3, 1.15], rough: [0.82, 0.9, 0.85, 0.85, 0.85],
    fog: 0xb4bcc2, dens: 0.0042, sun: 0.95, sunC: 0xffeedd, hemi: [0xd6dde6, 0x9aa0a8, 0.62], env: 0.6, exp: 0.92, sky: 0.95, wx: 'snow', wet: 0,
    trees: [['firS', 0.8], ['dead', 0.2]], treeN: 1700, treeGap: 5, farTree: 1300, tTint: [0xc4ccd0, 0xb4bcc0],
    bush: [['bushC', 1]], bushN: 260, bTint: 0xd0ccc6,
    grass: { cells: ['grassA'], tint: [0xd2cdbe, 0xe0dccf], d: 0.22, h: 0.75 }, rocks: ['nq_boulder_03', 'nq_boulder_04', 'boulder_01', 'rock_face_01'], rockN: 150, top: 'snow',
    lake: true,
    h: (n, x, z) => 12.5 * n.fbm(x / 210, z / 210, 3) + 1.8 * n.fbm(x / 60, z / 60, 2) + 0.35 * n.n(x / 18, z / 9),
    far: 78, map: ['#a9b2ba', '#d3dae0'],
  },
  mount: {
    ko: '산악', g: ['rocky_terrain_02', 'rocky_trail', 'rock_wall_02', 'rocks_ground_02', 'asphalt_02'], size: [3.6, 3, 7, 2.8, 4],
    tint: [0xb6b09c, 0xbdb39c, 0xc0bab0, 0xbcb4a6, 0xb4b2ae], rough: [0.95, 0.8, 0.85, 0.85, 0.88],
    fog: 0x9fb0c4, dens: 0.0022, sun: 3.0, sunC: 0xfff4e2, hemi: [0xa9c0e0, 0x6a5f4c, 0.7], env: 0.7, exp: 0.98, sky: 1.0, wx: 'wind', wet: 0,
    trees: [['pine', 0.6], ['firB', 0.4]], treeN: 1300, treeGap: 6.5, farTree: 1200, tTint: [0xa8b090, 0x96a284],
    bush: [['bushC', 0.4], ['bushA', 0.35], ['bushB', 0.25]], bushN: 700, bTint: 0xb8b898,
    grass: { cells: ['grassC', 'grassA'], tint: [0xa0a270, 0xb8b088], d: 0.55, h: 0.8 }, rocks: ['nq_cliff_01', 'rock_face_01', 'rock_face_02', 'nq_boulder_03', 'boulder_01'], rockN: 260, top: null,
    h: (n, x, z) => {
      const m = n.ridge(x / 330 + 4, z / 330, 3), b = 32 * (m - 0.42) + 6 * n.fbm(x / 95, z / 95, 3) + 1.1 * n.fbm(x / 26, z / 26, 2);
      const k = ss(0.18, 0.5, n.n(x / 120 + 70, z / 120)), st = 8.5, f = b / st, q = Math.floor(f), t = f - q;   // 군데군데 바위 층계 (절벽 띠)
      return lerp(b, (q + ss(0.36, 0.64, t)) * st, k * 0.75);
    },
    far: 190, map: ['#5d5a4c', '#8a8472'],
  },
  desert: {
    ko: '사막', g: ['gravelly_sand', 'mud_cracked_dry_riverbed_002', 'cliff_side', 'coast_sand_01', 'asphalt_02'], size: [3.4, 3.6, 8, 3.2, 4],
    tint: [0xdccfb6, 0xd2c4aa, 0xd2ae90, 0xdccdb0, 0xc0b8ac], tk: [1.3, 1.35, 1.1, 1.2, 1.15], rough: [0.92, 0.85, 0.9, 0.95, 0.9],
    fog: 0xc9b99c, dens: 0.0025, sun: 3.1, sunC: 0xffe6c6, hemi: [0xa8c0d8, 0x9a7c56, 0.75], env: 0.6, exp: 0.98, sky: 0.95, wx: 'dust', wet: 0,
    trees: [['quiver', 0.8], ['deadB', 0.2]], treeN: 260, treeGap: 12, farTree: 60, tTint: [0xd0c4a8, 0xc4b89c],
    bush: [['bushC', 0.6], ['bushB', 0.4]], bushN: 760, bTint: 0xd8c49c,
    grass: { cells: ['grassA'], tint: [0xd8c08a, 0xc8b078], d: 0.3, h: 0.85 }, rocks: ['nq_cliff_02', 'nq_cliff_01', 'nq_boulder_03', 'nq_boulder_04', 'nq_boulder_02'], rockN: 200, top: null,
    h: (n, x, z) => {
      const du = 1 - Math.abs(n.n((x * 0.83 + z * 0.55) / 72, (z * 0.83 - x * 0.55) / 190)), k = ss(-0.25, 0.25, n.n(x / 170, z / 170 + 30));
      const e = Math.max(Math.abs(x) - 205, Math.abs(z - 20) - 185), me = ss(0.2, 0.27, n.fbm(x / 130 + 11, z / 130 + 5, 2) - 0.32 * (1 - ss(-40, 40, e)));   // 탁자 바위산: 대부분 가장자리
      return 5.6 * du * du * k + 3.2 * n.fbm(x / 160, z / 160, 3) + 0.3 * n.n(x / 13, z / 13) + 17 * me;
    },
    far: 95, map: ['#a08a66', '#c4ab80'],
  },
  plain: {
    ko: '평원', g: ['leafy_grass', 'park_dirt', 'rock_08', 'dirt_floor', 'asphalt_02'], size: [2.8, 3, 4, 3, 4],
    tint: [0xc8be86, 0xc8b492, 0xbab2a4, 0xc4ac8a, 0xb8b2a8], tk: [1.05, 1.35, 1, 1.1, 1.1], rough: [0.94, 0.88, 0.8, 0.92, 0.88],
    fog: 0x93a4a8, dens: 0.0024, sun: 2.3, sunC: 0xffd9a4, hemi: [0xa8c4d4, 0x6a5c3c, 0.8], env: 0.9, exp: 1.02, sky: 1.0, wx: 'wind', wet: 0,
    trees: [['oak', 0.45], ['broad', 0.4], ['deadB', 0.15]], treeN: 420, treeGap: 9, farTree: 500, tTint: [0xc4c094, 0xb4b48a],
    bush: [['bushB', 0.5], ['bushA', 0.5]], bushN: 420, bTint: 0xc8c496, grove: 0.34,
    grass: { cells: ['grassA', 'grassB', 'grassA'], tint: [0xc8b878, 0xd8c890], d: 1.25, h: 1.15 }, rocks: ['boulder_01', 'nq_boulder_04', 'nq_boulder_02'], rockN: 60, top: null,
    fields: true,
    h: (n, x, z) => 4.4 * n.fbm(x / 230, z / 230, 3) + 0.8 * n.fbm(x / 60, z / 60, 2),
    far: 20, map: ['#7c7650', '#a39a68'],
  },
  swamp: {
    ko: '늪지', g: ['brown_mud_leaves_01', 'brown_mud_03', 'mossy_rock', 'brown_mud_02', 'asphalt_02'], size: [2.8, 3.2, 4, 3, 4],
    tint: [0xa8a88a, 0x9c9a80, 0xb0b49c, 0x9c9078, 0xb0ac9c], tk: [1.15, 1.35, 1.1, 1.2, 1.4], rough: [0.85, 0.5, 0.75, 0.65, 0.8],
    fog: 0x8a9088, dens: 0.0062, sun: 1.25, sunC: 0xfff2dc, hemi: [0xb0bab4, 0x4a4c38, 0.75], env: 0.85, exp: 1.02, sky: 1.0, wx: 'mist', wet: 0.6,
    trees: [['dead', 0.32], ['broad', 0.4], ['oak', 0.28]], treeN: 1250, treeGap: 6.5, farTree: 800, tTint: [0x94a07a, 0x8a9070],
    bush: [['fern', 0.35], ['nettle', 0.35], ['bushB', 0.3]], bushN: 1300, bTint: 0xa8b088,
    grass: { cells: ['grassB', 'grassB', 'grassC'], tint: [0x8c9660, 0xa09c68], d: 1.05, h: 1.35 }, rocks: ['rock_moss_set_01', 'rock_moss_set_01_2'], rockN: 50, top: 'moss',
    waterY: 0, reeds: true,
    h: (n, x, z) => { const v = 1.35 * n.fbm(x / 62, z / 62, 3) + 1.5 * n.fbm(x / 210 + 5, z / 210, 2) + 0.42; return v > 0 ? v * 1.15 : Math.max(-0.62, v * 0.9); },
    far: 14, map: ['#40483a', '#5a6048'],
  },
  city: {
    ko: '도심', g: ['brown_mud_dry', 'rubble', 'rocks_ground_08', 'brick_gravel', 'asphalt_02'], size: [3, 3.2, 3.4, 3, 4],
    tint: [0xb2ac98, 0xaeb0a4, 0xb0a8a0, 0xb0a89a, 0xaeacaa], tk: [1, 0.74, 1, 1, 1], rough: [0.9, 0.92, 0.85, 0.85, 0.82],
    fog: 0x7a6d66, dens: 0.0036, sun: 1.9, sunC: 0xffc49a, hemi: [0xa8acc4, 0x6a5a4c, 1.15], env: 1.2, exp: 1.08, sky: 0.9, wx: 'ash', wet: 0.12,
    trees: [['dead', 0.6], ['deadB', 0.4]], treeN: 120, treeGap: 7, farTree: 0, tTint: [0xa09890, 0x8c847c],
    bush: [['bushC', 0.5], ['nettle', 0.5]], bushN: 420, bTint: 0xb4ac90,
    grass: { cells: ['grassA', 'grassC'], tint: [0xa8a07c, 0x949474], d: 0.38, h: 0.9 }, rocks: [], rockN: 0, top: null,
    h: (n, x, z) => (z < -263 && z > -336 ? -3.8 : 0), far: 0, map: ['#57534c', '#6b665d'],
  },
};
for (const k in B) B[k].id = k;
export const ZONE = { bound: 300, river: -262 };   // 노는 자리 반지름 · 남쪽 끝
export const BIOMES = B;
export const biomeOf = (e) => B[e] || B.city;
