// 급습 작전 첫 맵: 항만 물류 사무동 (?map=raid)
//   BLACK TIDE 회계 거점으로 쓰이는 3층 건물 (지하 1층 · 1층 · 2층) — 방 약 20개, 문 40여 개
//   진입구 3곳: 남쪽 정문(유리 양문) · 동쪽 옆문(복도 끝) · 북쪽 하역장 양문(철문)
//   건물 둘레: 담장으로 막힌 작은 주차장 · 남쪽 도로(가로등) · 담 너머 어두운 창고들
//   문은 모두 실제로 열고 닫히는 문짝 (doors.js) · 천장등은 방마다 켜짐/꺼짐이 판마다 다름
import * as THREE from 'three';
import { boxGeo } from './kit.js';
import { R } from '../physics.js';
import { Instancer, mat4 } from './instancer.js';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { officeProps } from './officeProps.js';
import { Doors } from './doors.js';

// 건물 치수: x -16 ~ 16, z -11 ~ 11 (북쪽이 -z) · 층 높이 3.4m · 복도는 z 1.6 ~ 4
export const RAID = {
  x0: -16, x1: 16, z0: -11, z1: 11, FH: 3.4, floors: [-3.4, 0, 3.4], roof: 6.8, bound: 46,
  stair: { x0: 4, x1: 8.4, z0: -5, z1: 1.6, run: -0.2, land: -3.6 },
};
const DOOR_H = 2.1, SILL = 0.95, HEAD = 2.2, SLAB = 0.25;

export function buildRaidLevel(scene, physics, M, kit, { seed = 1 } = {}) {
  const L = kit.lib;
  const rand = (() => { let s = (seed % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const flat = (c, r = 0.85, m = 0) => L.flat(c, r, m);
  const PB = (set, rep, tint = 0xffffff, o = {}) => ({ mat: L.pbr ? L.pbr.get(set, { repeat: [rep, rep], tint, ...o }) : flat(tint), u: 1, v: 1 });
  const OP = officeProps(flat);
  const inst = new Instancer(scene, 0);
  const lamps = [], interactables = [], footprints = [];
  const planW = [];   // 작전 지도(평면도)용 벽 기록: { y, ax, az, bx, bz, th, ops }
  const doors = new Doors(scene, physics, { rand });

  // ───── 재질 ─────
  const MT = {
    brick: PB('red_brick_03', 0.7, 0xc9b8a8),
    plaster: (() => { const m = PB('painted_plaster_wall', 0.45, 0xe6e0d4); return m; })(),
    plaster2: PB('painted_plaster_wall', 0.45, 0xc8d0c8),            // 2층 사무실: 옅은 회녹색
    concW: PB('concrete_wall_008', 0.4, 0x9a968e),                     // 지하 벽
    concF: PB('concrete_floor_worn_001', 0.35, 0x9c988f),              // 지하 · 창고 바닥
    stairW: PB('concrete_wall_008', 0.45, 0xbdb8ae),                   // 계단실 벽
    asphalt: PB('asphalt_02', 0.25),
    pave: PB('concrete_pavement', 0.4, 0xa29d94),
    wallOut: PB('concrete_wall_008', 0.3, 0x8a8680),
    shed: PB('corrugated_iron_02', 0.4, 0x6f7479),
    tile: { mat: OP.tileMat('floor'), u: 1.2, v: 1.2 },
    ceil: { mat: OP.tileMat('ceil'), u: 1.2, v: 1.2 },
    carpet: { mat: carpetMat(), u: 1, v: 1 },
    slabC: { mat: flat(0x8d8a84, 0.95), u: 1, v: 1 },
    frame: { mat: flat(0x7f8486, 0.45, 0.5), u: 1, v: 1 },
    trim: { mat: flat(0x46423d, 0.6), u: 1, v: 1 },
    sill: { mat: flat(0xd2cec6, 0.55), u: 1, v: 1 },
    glass: { mat: new THREE.MeshStandardMaterial({ color: 0x7d929e, transparent: true, opacity: 0.26, roughness: 0.06, metalness: 0.1, depthWrite: false }), u: 1, v: 1 },
    rail: { mat: flat(0x2f3336, 0.5, 0.6), u: 1, v: 1 },
    step: PB('concrete_floor_worn_001', 0.6, 0xb0aca4),
    roofTop: PB('tarred_gravel', 0.3, 0x9a968e),
    lampOn: { mat: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d6, emissiveIntensity: 1.6, roughness: 0.4 }), u: 1, v: 1 },
    lampOff: { mat: flat(0x9c9a94, 0.5, 0.2), u: 1, v: 1 },
  };

  // ───── 정적 상자 모으기: 재질마다 하나로 합침 (그리기 호출 = 재질 수) ─────
  const buckets = new Map();
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
  const put = (m, geo, x, y, z, rx = 0, ry = 0, rz = 0) => {
    tmpM.compose(new THREE.Vector3(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), ONE);
    geo.applyMatrix4(tmpM);
    if (!buckets.has(m.mat)) buckets.set(m.mat, []);
    buckets.get(m.mat).push(geo);
  };
  // 가운데 기준 상자. collide: 충돌 상자도 같이
  const box = (x, y, z, w, h, d, m, collide = true) => {
    if (w < 0.005 || h < 0.005 || d < 0.005) return;
    put(m, boxGeo(w, h, d, m), x, y, z);
    if (collide) physics.addStaticBox(x, y, z, w / 2, h / 2, d / 2);
  };
  const coll = (x, y, z, hx, hy, hz, rx = 0) => {
    const dsc = R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z);
    if (rx) { tmpQ.setFromEuler(tmpE.set(rx, 0, 0)); dsc.setRotation({ x: tmpQ.x, y: tmpQ.y, z: tmpQ.z, w: tmpQ.w }); }
    physics.world.createCollider(dsc);
  };

  // ───── 벽 한 줄 (축 정렬) ─────
  //   openings: [t0, t1, kind, opt] — a 에서부터 거리. kind: 'door' 문 · 'gap' 문 없는 통로 · 'win' 창
  //   opt: { dbl 양문, mat 'wood'|'metal'|'glass', lock 잠김 확률(기본 0.25), ext 바깥문, name }
  //   sides: [음(-) 쪽 재질, 양(+) 쪽 재질] — X 방향 벽이면 -z / +z 면, Z 방향 벽이면 -x / +x 면
  const wall = (ax, az, bx, bz, yF, h, th, sides, openings = [], { skirt = true } = {}) => {
    const alongX = az === bz, len = alongX ? bx - ax : bz - az;
    planW.push({ y: yF, ax, az, bx, bz, th, ops: openings.map(o => [o[0], o[1], o[2]]) });
    const [mN, mP] = Array.isArray(sides) ? sides : [sides, sides];
    const P = (t, y, s, wt, hh, ws, m, c = false) => alongX ? box(ax + t, y, az + s, wt, hh, ws, m, c) : box(ax + s, y, az + t, ws, hh, wt, m, c);
    const seg = (t0, t1, y0, y1) => {
      if (t1 - t0 < 0.01 || y1 - y0 < 0.01) return;
      const tm = (t0 + t1) / 2, L2 = t1 - t0, ym = yF + (y0 + y1) / 2, hh = y1 - y0;
      if (mN === mP) P(tm, ym, 0, L2, hh, th, mN);
      else { P(tm, ym, -th / 4, L2, hh, th / 2, mN); P(tm, ym, th / 4, L2, hh, th / 2, mP); }
      if (alongX) physics.addStaticBox(ax + tm, ym, az, L2 / 2, hh / 2, th / 2); else physics.addStaticBox(ax, ym, az + tm, th / 2, hh / 2, L2 / 2);
      if (y0 === 0 && skirt) for (const s of [-1, 1]) {
        if ((s < 0 ? mN : mP) === MT.brick) continue;
        P(tm, yF + 0.05, s * (th / 2 + 0.006), L2, 0.1, 0.012, MT.trim);
      }
    };
    let t = 0;
    for (const [o0, o1, kind, opt = {}] of [...openings].sort((a, b) => a[0] - b[0])) {
      seg(t, o0, 0, h);
      const tm = (o0 + o1) / 2, w = o1 - o0;
      if (kind === 'win') {
        seg(o0, o1, 0, SILL); seg(o0, o1, HEAD, h);
        P(tm, yF + (SILL + HEAD) / 2, 0, w - 0.04, HEAD - SILL, 0.012, MT.glass);
        // 창: 몸은 못 지나가고 총알은 유리에 맞음
        if (alongX) physics.addStaticBox(ax + tm, yF + (SILL + HEAD) / 2, az, w / 2, (HEAD - SILL) / 2, 0.03); else physics.addStaticBox(ax, yF + (SILL + HEAD) / 2, az + tm, 0.03, (HEAD - SILL) / 2, w / 2);
        for (const s of [-1, 1]) P(tm + s * (w / 2 - 0.03), yF + (SILL + HEAD) / 2, 0, 0.06, HEAD - SILL, th + 0.04, MT.frame);
        P(tm, yF + HEAD + 0.03, 0, w, 0.06, th + 0.04, MT.frame); P(tm, yF + SILL - 0.03, 0, w + 0.1, 0.06, th + 0.08, MT.sill);
        P(tm, yF + (SILL + HEAD) / 2, 0, 0.05, HEAD - SILL, 0.06, MT.frame);
      } else {
        const top = opt.tall ? 2.6 : DOOR_H;
        seg(o0, o1, top, h);
        for (const s of [-1, 1]) P(tm + s * (w / 2 + 0.03), yF + top / 2, 0, 0.06, top, th + 0.05, MT.frame);
        P(tm, yF + top + 0.03, 0, w + 0.12, 0.06, th + 0.05, MT.frame);
        if (kind === 'door') {   // 문틀 테두리(양쪽 벽면) + 바닥 문지방
          for (const f of [-1, 1]) {
            const o = f * (th / 2 + 0.031);
            for (const s of [-1, 1]) P(tm + s * (w / 2 + 0.075), yF + (top + 0.1) / 2, o, 0.07, top + 0.1, 0.014, MT.frame);
            P(tm, yF + top + 0.085, o, w + 0.22, 0.07, 0.014, MT.frame);
          }
          P(tm, yF + 0.004, 0, w, 0.008, th + 0.06, MT.sill);
        }
        if (kind === 'door') {
          // 문짝: 경첩은 t0 쪽 (양문이면 양쪽 끝)
          const at = (tt) => alongX ? [ax + tt, az] : [ax, az + tt];
          const dir = alongX ? [1, 0] : [0, 1];
          const lock = opt.ext ? (opt.lock ?? 0.35) : (opt.lock ?? 0.22);
          const locked = rand() < lock;
          if (opt.dbl) {
            const lw = (w - 0.04) / 2;
            const a = doors.add({ hinge: at(o0 + 0.02), dir, w: lw, h: top - 0.03, y: yF, mat: opt.mat || 'wood', locked, ext: opt.ext });
            const b = doors.add({ hinge: at(o1 - 0.02), dir: [-dir[0], -dir[1]], w: lw, h: top - 0.03, y: yF, mat: opt.mat || 'wood', locked, ext: opt.ext });
            a.pair = b; b.pair = a;
          } else doors.add({ hinge: at(opt.hinge ? o1 - 0.02 : o0 + 0.02), dir: opt.hinge ? [-dir[0], -dir[1]] : dir, w: w - 0.04, h: top - 0.03, y: yF, mat: opt.mat || 'wood', locked, ext: opt.ext });
        }
      }
      t = o1;
    }
    seg(t, len, 0, h);
  };

  const { x0, x1, z0, z1, FH } = RAID, S = RAID.stair;
  const [B1, F1, F2] = RAID.floors;
  const WH = FH - SLAB;   // 벽 높이 (천장 판 아래까지)

  // ───── 바닥 판 · 천장 (계단실 구멍 빼고) ─────
  //   hole: [x0, x1, z0, z1] 빼고 직사각형 4조각
  const slab = (yTop, topM, botM, hole, botH = SLAB - 0.04) => {
    const rects = hole ? [
      [x0, hole[0], z0, z1], [hole[1], x1, z0, z1], [hole[0], hole[1], z0, hole[2]], [hole[0], hole[1], hole[3], z1],
    ] : [[x0, x1, z0, z1]];
    for (const [a, b, c, d] of rects) {
      if (b - a < 0.01 || d - c < 0.01) continue;
      box((a + b) / 2, yTop - 0.02, (c + d) / 2, b - a, 0.04, d - c, topM, false);
      box((a + b) / 2, yTop - 0.04 - botH / 2, (c + d) / 2, b - a, botH, d - c, botM, false);
      physics.addStaticBox((a + b) / 2, yTop - SLAB / 2, (c + d) / 2, (b - a) / 2, SLAB / 2, (d - c) / 2);
    }
  };
  const HOLE = [S.x0, S.x1, S.z0, S.run];
  slab(B1, MT.concF, MT.slabC, null, 0.4);
  slab(F1, MT.tile, MT.slabC, HOLE);          // 1층 바닥 = 지하 천장 (지하는 노출 콘크리트)
  slab(F2, MT.carpet, MT.ceil, HOLE);         // 2층 바닥 = 1층 천장 (텍스 천장)
  slab(RAID.roof, MT.roofTop, MT.ceil, null);
  // 1층 창고 · 로비는 바닥이 다름: 위에 얇게 덮음
  box(12.2, F1 + 0.004, -4.7, 7.6 - 0.2, 0.008, 12.6 - 0.1, MT.concF, false);
  // 지붕 난간 · 계단실 지붕 위 기계실 상자
  for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.25], [x0, x1, z1 - 0.25, z1], [x0, x0 + 0.25, z0, z1], [x1 - 0.25, x1, z0, z1]]) box((a + b) / 2, RAID.roof + 0.45, (c + d) / 2, b - a, 0.9, d - c, MT.brick);
  box(6.2, RAID.roof + 1.3, -2, 5, 2.6, 7, MT.brick);

  // ───── 바깥벽 (지하는 콘크리트 · 창 없음) ─────
  const ext = (yF, wins) => {
    const s = [MT.brick, yF === F2 ? MT.plaster2 : MT.plaster];
    wall(x0, z1, x1, z1, yF, FH, 0.3, [s[1], s[0]], wins.s);   // 남쪽 (바깥 = +z)
    wall(x0, z0, x1, z0, yF, FH, 0.3, [s[0], s[1]], wins.n);   // 북쪽 (바깥 = -z)
    wall(x0, z0, x0, z1, yF, FH, 0.3, [s[0], s[1]], wins.w);   // 서쪽 (바깥 = -x)
    wall(x1, z0, x1, z1, yF, FH, 0.3, [s[1], s[0]], wins.e);   // 동쪽 (바깥 = +x)
  };
  wall(x0, z1, x1, z1, B1, FH, 0.3, MT.concW); wall(x0, z0, x1, z0, B1, FH, 0.3, MT.concW);
  wall(x0, z0, x0, z1, B1, FH, 0.3, MT.concW); wall(x1, z0, x1, z1, B1, FH, 0.3, MT.concW);
  const W2 = (a) => [a, a + 1.6, 'win'];
  ext(F1, {
    s: [W2(2.5), W2(6.5), [15, 17, 'door', { dbl: true, mat: 'glass', ext: true, lock: 0, name: '정문' }], W2(23.5), W2(27.5)],
    n: [W2(3), W2(9), W2(15), [27, 29.4, 'door', { dbl: true, mat: 'metal', ext: true, tall: true, name: '하역장' }]],
    w: [W2(3), W2(8), W2(13.2), W2(18.5)],
    e: [W2(3.5), [13.6, 14.6, 'door', { mat: 'metal', ext: true, name: '옆문' }], W2(17.5)],
  });
  ext(F2, {
    s: [W2(2.5), W2(6.5), W2(11), W2(15.2), W2(20.5), W2(23.5), W2(27.5)],
    n: [W2(3), W2(9), W2(15), W2(21), W2(27)],
    w: [W2(3), W2(8), W2(13.2), W2(18.5)],
    e: [W2(3.5), W2(8), W2(13.0), W2(17.5)],
  });
  // 건물 바깥 받침 띠 · 층 띠 · 처마
  box(0, 0.35, z1 + 0.17, x1 - x0 + 0.04, 0.7, 0.04, MT.wallOut, false); box(0, 0.35, z0 - 0.17, x1 - x0 + 0.04, 0.7, 0.04, MT.wallOut, false);
  box(x0 - 0.17, 0.35, 0, 0.04, 0.7, z1 - z0 + 0.38, MT.wallOut, false); box(x1 + 0.17, 0.35, 0, 0.04, 0.7, z1 - z0 + 0.38, MT.wallOut, false);
  for (const y of [F2 - 0.1, RAID.roof - 0.1]) {
    box(0, y, z1 + 0.2, x1 - x0 + 0.5, 0.22, 0.1, MT.sill, false); box(0, y, z0 - 0.2, x1 - x0 + 0.5, 0.22, 0.1, MT.sill, false);
    box(x0 - 0.2, y, 0, 0.1, 0.22, z1 - z0 + 0.5, MT.sill, false); box(x1 + 0.2, y, 0, 0.1, 0.22, z1 - z0 + 0.5, MT.sill, false);
  }

  // ───── 안쪽 벽 (층마다) ─────
  const IT = 0.14;
  const D = (a, opt = {}) => [a, a + 0.95, 'door', opt];
  const inner = (yF, m) => {
    const w = (ax, az, bx, bz, op = []) => wall(ax, az, bx, bz, yF, WH, IT, m, op);
    return w;
  };
  // 계단실 둘레 (층마다 같음) · 남쪽 벽에 문
  //   안쪽 면은 계단실 콘크리트, 바깥 면은 그 층 벽 재질
  const stairWalls = (yF, out) => {
    wall(S.x0, S.z0, S.x0, S.z1, yF, WH, IT, [out, MT.stairW]);
    wall(S.x1, S.z0, S.x1, S.z1, yF, WH, IT, [MT.stairW, out]);
    wall(S.x0, S.z0, S.x1, S.z0, yF, WH, IT, [out, MT.stairW]);
    wall(S.x0, S.z1, S.x1, S.z1, yF, WH, IT, [MT.stairW, out], [D(0.55, { mat: 'metal', lock: 0.1 })]);
  };
  // 지하 1층: 남쪽 유치실 · 무기고 · 보일러실 / 북쪽 창고 A · 발전기실 · 계단 · 창고 B
  {
    const w = inner(B1, MT.concW);
    w(x0, 4, x1, 4, [D(9.2, { mat: 'metal' }), D(15.2, { mat: 'metal', lock: 0.6 }), D(24.2, { mat: 'metal' })]);
    w(x0, 1.6, S.x0, 1.6, [D(7.2, { mat: 'metal' }), D(15.2, { mat: 'metal' })]);
    w(S.x1, 1.6, x1, 1.6, [D(3, { mat: 'metal' })]);
    w(-4, 4, -4, z1); w(4, 4, 4, z1);
    w(-4, z0, -4, 1.6); w(S.x0, z0, S.x0, S.z0, [D(2.6, { mat: 'metal' })]);
    w(S.x1, z0, S.x1, S.z0);
    stairWalls(B1, MT.concW);
  }
  // 1층: 남쪽 사무실 A · 로비 · 휴게실 · 탈의실 / 북쪽 서류고 · 개방 사무실 · 계단 · 창고
  {
    const w = inner(F1, MT.plaster);
    w(x0, 4, x1, 4, [D(7.6), [14, 18, 'gap'], D(22.6), D(28.4)]);
    w(x0, 1.6, S.x0, 1.6, [D(4.2), D(13.2), D(17.6, { hinge: 1 })]);
    w(S.x1, 1.6, x1, 1.6, [[2.4, 4.4, 'door', { dbl: true, mat: 'metal' }]]);
    w(-5, 4, -5, z1); w(5, 4, 5, z1); w(11, 4, 11, z1);
    w(-8, z0, -8, 1.6, [D(5.4)]);
    w(S.x0, z0, S.x0, S.z0, [D(2.6)]);
    w(S.x1, z0, S.x1, S.z0);
    stairWalls(F1, MT.plaster);
  }
  // 2층: 남쪽 회의실 · 경리실 · 사무실 2A · 2B / 북쪽 서버실 · 비서실 · 대표실 · 계단 · 숙소
  {
    const w = inner(F2, MT.plaster2);
    w(x0, 4, x1, 4, [D(6.6), D(15.4), D(22.2), D(28.2)]);
    w(x0, 1.6, S.x0, 1.6, [D(5.2, { mat: 'metal', lock: 0.5 }), D(10.6), D(17.6)]);
    w(S.x1, 1.6, x1, 1.6, [D(3)]);
    w(-6, 4, -6, z1); w(4, 4, 4, z1); w(10, 4, 10, z1);
    w(-8, z0, -8, 1.6); w(-2, z0, -2, 1.6, [D(5.6)]);
    w(S.x0, z0, S.x0, S.z0);
    w(S.x1, z0, S.x1, S.z0, [D(2.6, { lock: 0.6 })]);
    stairWalls(F2, MT.plaster2);
    // 계단 구멍 가장자리 난간 (2층은 위로 가는 계단이 없음 → 서쪽 절반이 뚫려 있음)
    railing(S.x0 + 0.08, F2, S.run, 6.08, F2, S.run);
  }
  // 계단 가운데 칸막이 벽 (지하 ~ 지붕)
  box(6.2, (B1 + RAID.roof) / 2, (S.land + S.run) / 2, 0.2, RAID.roof - B1, S.run - S.land, MT.stairW);

  // ───── 계단: 층마다 두 번 꺾임 (서쪽으로 올라가 북쪽 참 → 동쪽으로 올라와 위층) ─────
  function railing(ax, ay, az, bx, by, bz) {
    const a = new THREE.Vector3(ax, ay + 1.0, az), b = new THREE.Vector3(bx, by + 1.0, bz);
    const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5);
    const g = new THREE.BoxGeometry(0.05, 0.05, len);
    const m = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0)); const q = new THREE.Quaternion().setFromRotationMatrix(m);
    g.applyQuaternion(q); g.translate(mid.x, mid.y, mid.z);
    if (!buckets.has(MT.rail.mat)) buckets.set(MT.rail.mat, []);
    buckets.get(MT.rail.mat).push(g);
    const n = Math.max(2, Math.round(len / 1.1));
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); box(p.x, p.y - 0.5, p.z, 0.04, 1.0, 0.04, MT.rail, false); }
    physics.addStaticBox(mid.x, Math.min(ay, by) + 0.55 + Math.abs(by - ay) / 2, mid.z, Math.max(Math.abs(bx - ax) / 2, 0.04), 0.55 + Math.abs(by - ay) / 2, Math.max(Math.abs(bz - az) / 2, 0.04));
  }
  const NSTEP = 10, rise = FH / 2 / NSTEP, run = (S.run - S.land) / NSTEP, ang = Math.atan2(FH / 2, S.run - S.land);
  const flight = (xc, yBase, up) => {   // up: -1 이면 북쪽(-z)으로 올라감
    for (let i = 0; i < NSTEP; i++) {
      const top = yBase + rise * (i + 1);
      const zc = up < 0 ? S.run - run * (i + 0.5) : S.land + run * (i + 0.5);
      box(xc, top - 0.21, zc, 2.0, 0.42, run + 0.01, MT.step, false);
    }
    // 걷는 면: 기울어진 판 하나 (계단 코 끝을 잇는 면)
    const zc = (S.run + S.land) / 2, len = Math.hypot(S.run - S.land, FH / 2) + 0.1;
    coll(xc, yBase + FH / 4 + rise / 2 - 0.1 / Math.cos(ang), zc, 1.0, 0.1, len / 2, up < 0 ? ang : -ang);   // 양옆은 벽 · 가운데 칸막이 → 난간 없음
  };
  for (const yF of [B1, F1]) {
    flight(5.1, yF, -1);
    box((S.x0 + S.x1) / 2, yF + FH / 2 - 0.15, (S.z0 + S.land) / 2, S.x1 - S.x0 - 0.15, 0.3, S.land - S.z0 - 0.07, MT.step);   // 참
    flight(7.3, yF + FH / 2, 1);
  }

  // ───── 천장등: 방마다 1~3개 · 판마다 일부 방은 꺼져 있음 ─────
  const rooms = [];   // { name, f(층), x0, x1, z0, z1, dark }
  const room = (name, f, a, b, c, d, n = 0, darkP = 0.35) => {
    const r = { name, f, x0: a, x1: b, z0: c, z1: d, dark: rand() < darkP };
    rooms.push(r);
    const yF = RAID.floors[f], cy = yF + WH - 0.03;
    const cnt = n || Math.max(1, Math.min(3, Math.round((b - a) * (d - c) / 30)));
    const longX = b - a >= d - c;
    for (let i = 0; i < cnt; i++) {
      const t = (i + 0.5) / cnt;
      const x = longX ? a + (b - a) * t : (a + b) / 2, z = longX ? (c + d) / 2 : c + (d - c) * t;
      box(x, cy, z, 1.2, 0.05, 0.3, r.dark ? MT.lampOff : MT.lampOn, false);
      if (!r.dark) lamps.push({ head: new THREE.Vector3(x, cy - 0.05, z), indoor: true, h: 2.6, color: f === 0 ? 0xd8e4ff : 0xfff0d8, power: f === 0 ? 0.5 : 0.42, dist: 5.2, ty: yF });
    }
    return r;
  };
  // 지하
  room('유치실', 0, x0, -4, 4, z1, 2, 0.15); room('무기고', 0, -4, 4, 4, z1, 1, 0.3); room('보일러실', 0, 4, x1, 4, z1, 2, 0.6);
  room('창고 A', 0, x0, -4, z0, 1.6, 2, 0.5); room('발전기실', 0, -4, S.x0, z0, 1.6, 1, 0.4); room('창고 B', 0, S.x1, x1, z0, 1.6, 2, 0.5);
  room('지하 복도', 0, x0, x1, 1.6, 4, 3, 0.4); room('지하 창고', 0, S.x0, S.x1, z0, S.z0, 1, 0.7);
  // 1층
  room('사무실 A', 1, x0, -5, 4, z1, 2); room('로비', 1, -5, 5, 4, z1, 2, 0.1); room('휴게실', 1, 5, 11, 4, z1, 1); room('탈의실', 1, 11, x1, 4, z1, 1);
  room('서류고', 1, x0, -8, z0, 1.6, 2); room('개방 사무실', 1, -8, S.x0, z0, 1.6, 3, 0.25); room('창고', 1, S.x1, x1, z0, 1.6, 2, 0.3);
  room('1층 복도', 1, x0, x1, 1.6, 4, 4, 0.15); room('관리실', 1, S.x0, S.x1, z0, S.z0, 1);
  // 2층
  room('회의실', 2, x0, -6, 4, z1, 2); room('경리실', 2, -6, 4, 4, z1, 2); room('사무실 2A', 2, 4, 10, 4, z1, 1); room('사무실 2B', 2, 10, x1, 4, z1, 1);
  room('서버실', 2, x0, -8, z0, 1.6, 1, 0.2); room('비서실', 2, -8, -2, z0, 1.6, 1); room('대표실', 2, -2, S.x0, z0, 1.6, 2); room('숙소', 2, S.x1, x1, z0, 1.6, 2, 0.5);
  room('2층 복도', 2, x0, x1, 1.6, 4, 4, 0.2); room('금고실', 2, S.x0, S.x1, z0, S.z0, 1, 0.5);
  // 계단실: 층마다 하나 (항상 켜짐 · 비상등 느낌의 흰 빛)
  for (const yF of [B1, F1, F2]) lamps.push({ head: new THREE.Vector3(5.6, yF + WH - 0.08, 0.6), indoor: true, h: 2.6, color: 0xe8f0ff, power: 0.35, dist: 5, ty: yF });

  // ───── 가구 ─────
  const fp = (key, make, x, y, z, rot = 0, collide = true) => {
    const tpl = inst.add(key, make, mat4(x, y, z, rot));
    const c = tpl.userData.collider;
    if (collide && c) physics.addStaticBox(x, y + c[1], z, c[0], c[1], c[2], rot);
    return tpl;
  };
  const crateT = () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), flat(0x6b5a44, 0.85)); m.position.y = 0.45; g.add(m); const b = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.08, 1.14), flat(0x4a3d2e, 0.9)); b.position.y = 0.04; g.add(b); g.userData.collider = [0.55, 0.45, 0.55]; return g; };
  const bunkT = () => {
    const g = new THREE.Group(), fr = flat(0x3a3f44, 0.5, 0.6), mat = flat(0x5b6a4c, 0.95);
    for (const sx of [-0.45, 0.45]) for (const sz of [-0.95, 0.95]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.6, 0.04), fr); p.position.set(sx, 0.8, sz); g.add(p); }
    for (const y of [0.4, 1.3]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 1.9), fr); s.position.y = y; g.add(s); const m = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 1.86), mat); m.position.y = y + 0.08; g.add(m); }
    g.userData.collider = [0.47, 0.8, 0.97]; return g;
  };
  const lockerT = () => {
    const g = new THREE.Group(), m = flat(0x5f6b73, 0.5, 0.5), d = flat(0x2a2e31, 0.5, 0.5);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.9, 0.5), m); b.position.y = 0.95; g.add(b);
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.8, 0.01), d); l.position.set(-0.2 + i * 0.4 - 0.2 + 0.2, 0.95, 0.255); g.add(l); for (let k = 0; k < 4; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.01), d); v.position.set(-0.4 + i * 0.4, 1.6 + k * 0.05, 0.256); g.add(v); } }
    g.userData.collider = [0.6, 0.95, 0.25]; return g;
  };
  const boilerT = () => {
    const g = new THREE.Group(), m = flat(0x8a8e8f, 0.45, 0.6), p = flat(0x6a4a33, 0.6, 0.4);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.2, 20), m); c.position.y = 1.1; g.add(c);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 10), p); t.position.set(0, 2.6, 0); g.add(t);
    g.userData.collider = [0.75, 1.1, 0.75]; return g;
  };
  const genT = () => {
    const g = new THREE.Group(), m = flat(0x4d6a4a, 0.55, 0.4), d = flat(0x1e2022, 0.6, 0.3);
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 1.1), m); b.position.y = 0.75; g.add(b);
    const s = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.2), d); s.position.y = 0.05; g.add(s);
    g.userData.collider = [1.3, 0.75, 0.6]; return g;
  };
  const cellBarsT = () => {
    const g = new THREE.Group(), m = flat(0x2e3236, 0.4, 0.7);
    for (let i = 0; i <= 14; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.5, 6), m); b.position.set(-1.75 + i * 0.25, 1.25, 0); g.add(b); }
    for (const y of [0.05, 1.2, 2.45]) { const r = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 0.05), m); r.position.y = y; g.add(r); }
    g.userData.collider = [1.8, 1.25, 0.05]; return g;
  };
  const rackShelfT = () => {   // 무기 선반 (빈 선반)
    const g = new THREE.Group(), m = flat(0x3b4045, 0.5, 0.6), w = flat(0x5a4632, 0.8);
    for (const sx of [-0.9, 0.9]) for (const sz of [-0.25, 0.25]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.9, 0.04), m); p.position.set(sx, 0.95, sz); g.add(p); }
    for (const y of [0.3, 0.9, 1.5]) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.03, 0.54), w); s.position.y = y; g.add(s); }
    g.userData.collider = [0.92, 0.95, 0.27]; return g;
  };
  const Y1 = F1 + 0.008, Y2 = F2 + 0.008, YB = B1;
  // 1층 로비: 접수대 · 소파 · 화분
  fp('counter', OP.counterT, 0, Y1, 6.6, Math.PI);
  fp('sofa', OP.sofaT, -3.2, Y1, 9.6, Math.PI); fp('sofa', OP.sofaT, 3.2, Y1, 9.6, Math.PI);
  fp('plant', OP.plantT, -4.4, Y1, 10.4); fp('plant', OP.plantT, 4.4, Y1, 10.4, 1.3);
  fp('logo', () => OP.logoT('해성 물류', 'HAESEONG LOGISTICS · 북부두 지점', '#3a3f45', '#c0392b'), 0, Y1, 4.08, 0, false);
  // 1층 사무실 A: 책상 4개 · 서류함
  for (const dx of [-13, -9.5]) for (const dz of [6.4, 9.2]) { fp('desk', OP.deskT, dx, Y1, dz, dz < 8 ? 0 : Math.PI); fp('chair', OP.chairT, dx, Y1, dz + (dz < 8 ? -0.75 : 0.75), dz < 8 ? Math.PI : 0, false); }
  for (const x of [-15.5, -15.5]) fp('cabinet', OP.cabinetT, x, Y1, 5.0, Math.PI / 2);
  fp('cabinet', OP.cabinetT, -6.6, Y1, 10.5, Math.PI); fp('wb', OP.whiteboardT, -11, Y1, 4.08, 0, false);
  // 휴게실 · 탈의실
  fp('table', OP.tableT, 8, Y1, 7.6, Math.PI / 2); fp('cooler', OP.coolerT, 10.5, Y1, 10.4, Math.PI); fp('sofa', OP.sofaT, 6, Y1, 10.3, Math.PI);
  for (const z of [5.3, 7.3, 9.3]) fp('locker', lockerT, 15.55, Y1, z, -Math.PI / 2);
  // 서류고: 서류함 줄
  for (let i = 0; i < 5; i++) { fp('cabinet', OP.cabinetT, -15.5, Y1, -9.6 + i * 0.6, Math.PI / 2); fp('shelf', OP.shelfT, -11.5, Y1, -9 + i * 2.4, Math.PI / 2); }
  // 개방 사무실: 책상 묶음 + 칸막이
  for (const dx of [-5.5, -2, 1.5]) for (const dz of [-8.5, -5.5, -2]) {
    fp('desk', OP.deskT, dx, Y1, dz, 0); fp('chair', OP.chairT, dx, Y1, dz - 0.75, Math.PI, false); fp('partition', OP.partitionT, dx, Y1, dz + 0.43, 0);
  }
  fp('printer', OP.printerT, 3.3, Y1, 0.9, Math.PI); fp('plant', OP.plantT, -7.4, Y1, 1.0);
  // 1층 창고: 상자 · 선반
  for (const [x, z] of [[10, -9.5], [11.3, -9.5], [10, -8.2], [14.8, -3], [14.8, -4.3], [10.2, -2.5]]) fp('crate', crateT, x, Y1, z, rand() * 0.3);
  fp('shelf', OP.shelfT, 15.2, Y1, -7.5, -Math.PI / 2); fp('shelf', OP.shelfT, 15.2, Y1, -10, -Math.PI / 2);
  // 1층 관리실(계단 북쪽): 책상 · 모니터
  fp('desk', OP.deskT, 6.2, Y1, -9.6, Math.PI); fp('tv:cctv', () => OP.tvT('cctv'), 6.2, Y1 + 0.6, -10.8, 0, false); fp('chair', OP.chairT, 6.2, Y1, -8.8, 0, false);
  // 2층 회의실 · 경리실 · 사무실
  fp('table', OP.tableT, -11, Y2, 7.5, 0); for (const dx of [-1.2, 0, 1.2]) for (const s of [-1, 1]) fp('chair', OP.chairT, -11 + dx, Y2, 7.5 + s * 1.05, s > 0 ? 0 : Math.PI, false);
  fp('tv:map', () => OP.tvT('map'), -11, Y2 + 0.4, 10.75, Math.PI, false);
  for (const dx of [-4, -0.5, 2.5]) for (const dz of [6, 9]) { fp('desk', OP.deskT, dx, Y2, dz, dz < 7 ? 0 : Math.PI); fp('chair', OP.chairT, dx, Y2, dz + (dz < 7 ? -0.75 : 0.75), dz < 7 ? Math.PI : 0, false); }
  for (const x of [5, 6]) fp('cabinet', OP.cabinetT, x, Y2, 10.5, Math.PI);
  fp('desk', OP.deskT, 7, Y2, 7.5, Math.PI / 2); fp('desk', OP.deskT, 13, Y2, 7.5, -Math.PI / 2); fp('shelf', OP.shelfT, 15.3, Y2, 9.5, -Math.PI / 2);
  // 서버실: 랙 2줄
  for (let i = 0; i < 4; i++) { fp('rack', OP.rackT, -14.4 + i * 0.62, Y2, -8.4, 0); fp('rack', OP.rackT, -14.4 + i * 0.62, Y2, -4.6, Math.PI); }
  fp('ups', OP.upsT, -8.6, Y2, -9.6, -Math.PI / 2);
  // 비서실 · 대표실
  fp('desk', OP.deskT, -5, Y2, -3, 0); fp('chair', OP.chairT, -5, Y2, -3.75, Math.PI, false); fp('cabinet', OP.cabinetT, -7.5, Y2, -10.3, Math.PI / 2);
  fp('desk', OP.deskT, 1, Y2, -8, 0); fp('desk', OP.deskT, 2.5, Y2, -8, 0); fp('chair', OP.chairT, 1.7, Y2, -8.75, Math.PI, false);
  fp('sofa', OP.sofaT, 1.2, Y2, -2.2, Math.PI); fp('plant', OP.plantT, 3.4, Y2, -10.4); fp('laptop', OP.laptopT, 1.7, Y2 + 0.76, -8.1, Math.PI, false);
  // 숙소: 2층 침대
  for (const [x, z] of [[9.6, -9.5], [9.6, -6.5], [14.8, -9.5], [14.8, -6.5], [14.8, -3]]) fp('bunk', bunkT, x, Y2, z, 0);
  fp('table', OP.tableT, 11.5, Y2, -2.5, 0);
  // 금고실(2층 계단 북쪽)
  fp('cabinet', OP.cabinetT, 5, Y2, -10.5, Math.PI); fp('cabinet', OP.cabinetT, 7.5, Y2, -10.5, Math.PI);
  // 지하: 유치실 철창 · 무기고 선반 · 보일러 · 발전기 · 창고 상자
  fp('bars', cellBarsT, -12, YB, 8.1, 0); fp('bars', cellBarsT, -7.5, YB, 8.1, 0);
  fp('bunk', bunkT, -14.6, YB, 9.6, Math.PI / 2);
  for (const z of [5.5, 7.8, 10.1]) fp('arms', rackShelfT, -3.2, YB, z, Math.PI / 2);
  fp('arms', rackShelfT, 3.2, YB, 7, -Math.PI / 2); for (const [x, z] of [[0, 9.8], [1.2, 9.8]]) fp('crate', crateT, x, YB, z, 0);
  fp('boiler', boilerT, 8, YB, 8.6); fp('boiler', boilerT, 12.5, YB, 8.6);
  fp('gen', genT, 0, YB, -8, 0);
  for (const [x, z] of [[-14.5, -9.5], [-13.3, -9.5], [-14.5, -8.3], [-10, -4], [-6, -9.5], [-6, -8.3], [-11, -9.6]]) fp('crate', crateT, x, YB, z, rand() * 0.4);
  for (const [x, z] of [[10, -9.5], [11.3, -9.5], [14.8, -6], [14.8, -2.5], [10.2, -4.5]]) fp('crate', crateT, x, YB, z, rand() * 0.4);
  for (const x of [-12, -8]) fp('shelf', OP.shelfT, x, YB, -1.2 + 0.5, Math.PI);
  // 복도 소화기 · 비상구 표시
  for (const yF of [F1, F2]) { fp('ext', OP.extinguisherT, -10, yF, 3.93, Math.PI, false); fp('ext', OP.extinguisherT, 13, yF, 1.67, 0, false); fp('exit', OP.exitT, x1 - 0.15, yF, 2.8, -Math.PI / 2, false); }

  // ───── 바깥: 주차장 · 담장 · 도로 · 가로등 · 어두운 창고들 ─────
  const B = RAID.bound;
  // 땅 (건물 자리는 비움 — 지하가 있음)
  for (const [a, b, c, d] of [[-B, B, z1, B], [-B, B, -B, z0], [-B, x0, z0, z1], [x1, B, z0, z1]]) {
    box((a + b) / 2, -0.2, (c + d) / 2, b - a, 0.4, d - c, MT.asphalt);
  }
  // 건물 둘레 보도 (얇게)
  for (const [a, b, c, d] of [[x0 - 1.5, x1 + 1.5, z1, z1 + 2.2], [x0 - 1.5, x1 + 1.5, z0 - 1.5, z0], [x0 - 1.5, x0, z0, z1], [x1, x1 + 1.5, z0, z1]]) box((a + b) / 2, 0.06, (c + d) / 2, b - a, 0.12, d - c, MT.pave);
  // 정문 앞 계단 대신 낮은 턱 (발에 걸리지 않게 0.12)
  // 하역장: 북쪽 문 앞 낮은 경사로
  box(12.2, 0.12, z0 - 3, 4, 0.24, 3, MT.pave);
  // 담장 (높이 2.6) — 남쪽에 차가 들어오는 입구
  const WALLH = 2.6;
  for (const [a, b, c, d] of [[-B, B, -B, -B + 0.3], [-B, -B + 0.3, -B, B], [B - 0.3, B, -B, B], [-B, -6, B - 0.3, B], [6, B, B - 0.3, B]]) {
    box((a + b) / 2, WALLH / 2, (c + d) / 2, b - a, WALLH, d - c, MT.wallOut);
  }
  // 바깥 경계 (입구 밖으로 못 나가게: 보이지 않는 벽)
  physics.addStaticBox(0, 3, B + 2, 8, 3, 0.2);
  // 담 너머 창고 실루엣 (충돌 없음)
  for (const [x, z, w, d, h] of [[-30, -60, 40, 18, 12], [20, -62, 36, 20, 14], [-62, -10, 18, 50, 11], [62, 0, 20, 60, 13], [-40, 62, 30, 16, 10], [34, 64, 34, 18, 12]]) box(x, h / 2, z, w, h, d, MT.shed, false);
  // 주차된 차 대신 컨테이너 · 쓰레기통 몇 개 (엄폐물)
  for (const [x, z, r] of [[-26, 18, 0], [-26, 21, 0], [26, -20, Math.PI / 2]]) fp('crate', crateT, x, 0, z, r);
  // 가로등 (도로 · 정문 위 · 하역장)
  for (const x of [-30, -10, 10, 30]) {
    box(x, 3.6, B - 1, 0.14, 7.2, 0.14, MT.rail, true);
    lamps.push({ head: new THREE.Vector3(x, 7.2, B - 2.2), h: 7.2, power: 0.8 });
  }
  lamps.push({ head: new THREE.Vector3(0, 3.0, z1 + 0.9), h: 3, power: 0.5, indoor: true, dist: 9, ty: 0 });
  lamps.push({ head: new THREE.Vector3(12.2, 3.4, z0 - 0.9), h: 3.4, power: 0.5, indoor: true, dist: 9, ty: 0 });
  box(0, 3.05, z1 + 0.6, 1.4, 0.1, 0.9, MT.rail, false); box(12.2, 3.45, z0 - 0.6, 1.4, 0.1, 0.9, MT.rail, false);

  // ───── 합치기 ─────
  for (const [mat, list] of buckets) {
    const g = mergeGeometries(list, false);
    for (const x of list) x.dispose();
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = !mat.transparent && mat !== MT.lampOn.mat; mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    scene.add(mesh);
  }
  inst.build();
  doors.finish();

  // 미니맵: 건물 · 방 테두리
  footprints.push({ x: 0, z: 0, w: x1 - x0, d: z1 - z0, rot: 0, c: '#5f656b' });

  const inside = (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && p.y < RAID.roof;
  const floorOf = (y) => y < -0.6 ? 0 : y < 2.8 ? 1 : 2;
  return {
    spawn: { x: 0, y: 0, z: 30, yaw: 0 }, footprints, roads: [], interactables, dynamic: [], bound: B, lamps, signs: [], ground: () => 0,
    raid: { cfg: RAID, rooms, doors, inside, floorOf, plan: planW,
      // 진입구: 서는 자리(x, z) · 보는 방향(yaw) · 문(dx, dz) · 작전 지도 설명
      entries: [
        { id: 'front', name: '정문', x: 0, z: z1 + 4, yaw: 0, dx: 0, dz: z1, desc: '유리 양문 → 로비. 넓고 밝지만 안에서도 훤히 보임' },
        { id: 'side', name: '옆문', x: x1 + 4, z: 3.1, yaw: Math.PI / 2, dx: x1, dz: 3.1, desc: '철문 하나 → 1층 복도 동쪽 끝. 조용히 들어가기 좋음' },
        { id: 'dock', name: '하역장', x: 12.2, z: z0 - 5, yaw: Math.PI, dx: 12.2, dz: z0, desc: '높은 철 양문 → 1층 창고. 계단실과 가까움' },
      ] },
    indoor: inside,
    // 적 병사 보관 자리 (R1 은 사람 없음: 담 밖 구석)
    dummySpots: Array.from({ length: 8 }, (_, i) => ({ p: [-B + 3 + (i % 4) * 1.5, 0, -B + 3 + Math.floor(i / 4) * 1.5], yaw: 0 })),
  };
}

// 2층 바닥 카펫 (짧은 털 · 잔무늬)
function carpetMat() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#5c6066'; x.fillRect(0, 0, 256, 256);
  let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '30,32,36' : '140,146,152'},${0.08 + r() * 0.18})`; x.fillRect(r() * 256, r() * 256, 1, 1 + r() * 2); }
  x.strokeStyle = 'rgba(40,44,50,.35)'; x.lineWidth = 2; for (let i = 0; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(0.5, 0.5);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.98 });
}
