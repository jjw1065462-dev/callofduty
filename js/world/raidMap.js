// 급습 맵 공통 건축 도우미 (?map=raid&rm=<맵>) — 맵마다 다른 것은 js/world/raid/*.js 의 배치표
//   벽(문 · 창 · 통로) · 바닥 판 · 꺾인 계단 · 바깥 계단 · 난간 · 천장등 · 가구 · 마당을 배치표대로 지음
//   부하: 재질마다 한 덩어리로 합치되 '층 묶음'(층마다 · 바깥 out · 계단 st)으로 나눔 → 건물 안에서는 지금 층만 그림 (cull)
//   넓히기(layout.stretch): 배치표의 좌표를 축마다 [원래, 새 자리] 로 늘림 — 벽 · 문 · 창은 새 자리로 (문 · 창 너비는 그대로), 계단은 그대로,
//     가구는 가까이 붙은 것끼리 한 묶음으로 옮기고 벽에 붙은 묶음은 벽에 붙은 채로 · 넓어진 방 가운데는 layout.fill 물건으로 채움 (엄폐물)
//   문은 모두 실제로 열고 닫히는 문짝 (doors.js) · 천장등은 방마다 켜짐/꺼짐이 판마다 다름 (seed)
import * as THREE from 'three';
import { boxGeo } from './kit.js';
import { R } from '../physics.js';
import { Instancer, mat4 } from './instancer.js';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { officeProps } from './officeProps.js';
import { RaidProps, raidExtras } from './raidProps.js';
import { Doors } from './doors.js';
import { raidMapById } from './raidMaps.js';

const DOOR_H = 2.1, SILL = 0.95, HEAD = 2.2, SLAB = 0.25;

export async function buildRaidLevel(scene, physics, M, kit, { seed = 1, map = null } = {}) {
  const info = raidMapById(map), layout = (await info.load()).default;
  // 축 늘이기: 매듭(벽 줄) 0.3m 안은 거리를 그대로 두고 그 사이만 늘림. 바깥은 통째로 밀림
  const axis = (K) => (v) => {
    if (!K) return v; const n = K.length - 1; if (v <= K[0][0]) return v + K[0][1] - K[0][0]; if (v >= K[n][0]) return v + K[n][1] - K[n][0];
    let i = 0; while (v > K[i + 1][0]) i++; const [a, A] = K[i], [b, B] = K[i + 1], w = b - a, W = B - A, e = Math.min(0.3, w * 0.25), t = v - a;
    return t < e ? A + t : t > w - e ? B - (w - t) : A + e + (t - e) * (W - 2 * e) / (w - 2 * e);
  };
  const mx = axis(layout.stretch?.x), mz = axis(layout.stretch?.z), mR = ([a, b, c, d]) => [mx(a), mx(b), mz(c), mz(d)], c0 = layout.cfg;
  const mS = (S) => ({ x0: mx(S.x0), x1: mx(S.x1), door: mz(S.door), run: mz(S.run), land: mz(S.land), back: mz(S.back) });
  const cfg = { ...c0, x0: mx(c0.x0), x1: mx(c0.x1), z0: mz(c0.z0), z1: mz(c0.z1), stairs: (c0.stairs || []).map(mS), inner: c0.inner.map(mR), open: c0.open?.map(mR), dry: c0.dry?.map(mR) };
  const L = kit.lib;
  const rand = (() => { let s = (seed % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const flat = (c, r = 0.85, m = 0) => L.flat(c, r, m);
  const PB = (set, rep, tint = 0xffffff, o = {}) => ({ mat: L.pbr ? L.pbr.get(set, { repeat: [rep, rep], tint, ...o }) : flat(tint), u: 1, v: 1 });
  const FL = (c, r = 0.85, m = 0) => ({ mat: flat(c, r, m), u: 1, v: 1 });
  const OP = officeProps(flat);
  const props = L.pbr ? await new RaidProps(L.pbr).load(layout.sets) : new RaidProps(null);
  const lamps = [], interactables = [], footprints = [], signs = [], rooms = [];
  const planW = [];   // 작전 지도(평면도)용 벽 기록: { y, ax, az, bx, bz, th, ops }

  // ───── 재질: 공통 + 맵별(layout.mats) ─────
  const MT = {
    asphalt: PB('asphalt_02', 0.25), pave: PB('concrete_pavement', 0.4, 0xa29d94), conc: PB('concrete_wall_008', 0.4, 0x9a968e), step: PB('concrete_floor_worn_001', 0.6, 0xb0aca4),
    slabC: FL(0x8d8a84, 0.95), frame: FL(0x7f8486, 0.45, 0.5), trim: FL(0x46423d, 0.6), sill: FL(0xd2cec6, 0.55), rail: FL(0x2f3336, 0.5, 0.6), roofTop: FL(0x4b4a47, 0.95), shed: FL(0x3b4044, 0.9), white: FL(0xdcdad3, 0.5),
    glass: { mat: new THREE.MeshStandardMaterial({ color: 0x7d929e, transparent: true, opacity: 0.26, roughness: 0.06, metalness: 0.1, depthWrite: false }), u: 1, v: 1 },
    lampOn: { mat: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d6, emissiveIntensity: 1.6, roughness: 0.4 }), u: 1, v: 1 },
    lampOff: FL(0x9c9a94, 0.5, 0.2),
  };
  Object.assign(MT, layout.mats({ PB, FL, L, MT, THREE }));
  const X = raidExtras(flat, props, MT);

  // ───── 층 묶음: f0 · f1 … (그 층 안) / st (계단실) / out (바깥 껍데기 · 마당) ─────
  const nF = cfg.floors.length, groups = new Map();
  const grp = (k) => {
    if (!groups.has(k)) { const g = new THREE.Group(); g.name = 'raid:' + k; g.userData.dyn = true; g.matrixAutoUpdate = false; scene.add(g); groups.set(k, { g, buckets: new Map(), inst: new Instancer(g, 0) }); }   // dyn: 정적 배치 합치기에서 통째로 제외 (층이 섞이지 않게)
    return groups.get(k);
  };
  let G = 'out', yG = 0;   // 지금 짓는 묶음 · 바닥 높이
  const inG = (g, fn) => { const s = G; if (g) G = g; const r = fn(); G = s; return r; };
  const at = (f) => { if (typeof f === 'number') { G = 'f' + f; yG = cfg.floors[f]; } else { G = f; yG = 0; } };
  const doors = new Doors(scene, physics, { rand, theme: layout.doors || {}, lib: L.pbr });

  // ───── 정적 상자 ─────
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
  const put = (m, geo, x, y, z, rx = 0, ry = 0, rz = 0) => {
    tmpM.compose(new THREE.Vector3(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), ONE); geo.applyMatrix4(tmpM);
    const b = grp(G).buckets; if (!b.has(m.mat)) b.set(m.mat, []); b.get(m.mat).push(geo);
  };
  // 가운데 기준 상자. collide: 충돌 상자도 같이
  const box = (x, y, z, w, h, d, m, collide = true) => {
    if (w < 0.004 || h < 0.004 || d < 0.004) return;
    put(m, boxGeo(w, h, d, m), x, y, z);
    if (collide) physics.addStaticBox(x, y, z, w / 2, h / 2, d / 2);
  };
  // 두 모서리로 주는 상자 (바닥 덮개 · 벽 덩어리)
  const slab2 = (x0, x1, z0, z1, y0, y1, m, collide = false) => box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, m, collide);
  const coll = (x, y, z, hx, hy, hz, rx = 0, rz = 0) => {
    const dsc = R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z);
    if (rx || rz) { tmpQ.setFromEuler(tmpE.set(rx, 0, rz)); dsc.setRotation({ x: tmpQ.x, y: tmpQ.y, z: tmpQ.z, w: tmpQ.w }); }
    physics.world.createCollider(dsc);
  };

  // ───── 벽 한 줄 (축 정렬) ─────
  //   openings: [t0, t1, kind, opt] — a 에서부터 거리. kind: 'door' 문 · 'gap' 문 없는 통로 · 'win' 창
  //   opt(문): { dbl 양문, mat 'wood'|'metal'|'glass', tint 색, lock 잠김 확률, ext 바깥문, tall, hinge, no 호실 } · opt(창): { sill, head, bars 창살 }
  //   sides: [음(-) 쪽 재질, 양(+) 쪽 재질] — X 방향 벽이면 -z / +z 면, Z 방향 벽이면 -x / +x 면
  //   o: { skirt 걸레받이, gN · gP 면마다 다른 층 묶음, gm 문틀 · 문짝 · 유리 묶음, dado [음, 양, 높이] 아래쪽 띠 도장 }
  const wall = (ax, az, bx, bz, yF, h, th, sides, openings = [], o = {}) => {
    const alongX = az === bz, len = alongX ? bx - ax : bz - az, { skirt = true, gN, gP, gm, dado } = o;
    planW.push({ y: yF, ax, az, bx, bz, th, ops: openings.map(q => [q[0], q[1], q[2]]) });
    const [mN, mP] = Array.isArray(sides) ? sides : [sides, sides];
    const P = (t, y, s, wt, hh, ws, m) => alongX ? box(ax + t, y, az + s, wt, hh, ws, m, false) : box(ax + s, y, az + t, ws, hh, wt, m, false);
    const seg = (t0, t1, y0, y1) => {
      if (t1 - t0 < 0.01 || y1 - y0 < 0.01) return;
      const tm = (t0 + t1) / 2, L2 = t1 - t0, ym = yF + (y0 + y1) / 2, hh = y1 - y0;
      if (mN === mP && gN === gP) P(tm, ym, 0, L2, hh, th, mN);
      else { inG(gN, () => P(tm, ym, -th / 4, L2, hh, th / 2, mN)); inG(gP, () => P(tm, ym, th / 4, L2, hh, th / 2, mP)); }
      if (alongX) physics.addStaticBox(ax + tm, ym, az, L2 / 2, hh / 2, th / 2); else physics.addStaticBox(ax, ym, az + tm, th / 2, hh / 2, L2 / 2);
      if (y0 === 0) for (const s of [-1, 1]) {
        const g = s < 0 ? gN : gP; if (g === 'out') continue;
        const da = dado && dado[s < 0 ? 0 : 1];
        inG(g, () => { if (da) P(tm, yF + Math.min(dado[2], y1) / 2, s * (th / 2 + 0.004), L2, Math.min(dado[2], y1), 0.008, da); if (skirt) P(tm, yF + 0.05, s * (th / 2 + 0.007), L2, 0.1, 0.014, MT.trim); });
      }
    };
    let t = 0;
    for (const [o0, o1, kind, opt = {}] of [...openings].sort((a, b) => a[0] - b[0])) {
      seg(t, o0, 0, h);
      const tm = (o0 + o1) / 2, w = o1 - o0;
      if (kind === 'win') {
        const sl = opt.sill ?? SILL, hd = opt.head ?? HEAD, hm = yF + (sl + hd) / 2, wh = hd - sl;
        seg(o0, o1, 0, sl); seg(o0, o1, hd, h);
        inG(gm, () => {
          P(tm, hm, 0, w - 0.04, wh, 0.012, MT.glass);
          for (const s of [-1, 1]) P(tm + s * (w / 2 - 0.03), hm, 0, 0.06, wh, th + 0.04, MT.frame);
          P(tm, yF + hd + 0.03, 0, w, 0.06, th + 0.04, MT.frame); P(tm, yF + sl - 0.03, 0, w + 0.1, 0.06, th + 0.08, MT.sill);
          P(tm, hm, 0, 0.05, wh, 0.06, MT.frame);
          if (opt.bars) for (let x = o0 + 0.14; x < o1 - 0.05; x += 0.14) P(x, hm, opt.bars * (th / 2 + 0.05), 0.018, wh + 0.1, 0.018, MT.rail);
        });
        // 창: 몸은 못 지나가고 총알은 유리에 맞음
        if (alongX) physics.addStaticBox(ax + tm, hm, az, w / 2, wh / 2, 0.03); else physics.addStaticBox(ax, hm, az + tm, 0.03, wh / 2, w / 2);
      } else {
        const top = opt.tall ? 2.6 : DOOR_H;
        seg(o0, o1, top, h);
        inG(gm, () => {
          for (const s of [-1, 1]) P(tm + s * (w / 2 + 0.03), yF + top / 2, 0, 0.06, top, th + 0.05, MT.frame);
          P(tm, yF + top + 0.03, 0, w + 0.12, 0.06, th + 0.05, MT.frame);
          if (kind !== 'door') return;
          for (const f of [-1, 1]) {   // 문틀 테두리(양쪽 벽면) + 바닥 문지방
            const q = f * (th / 2 + 0.031);
            for (const s of [-1, 1]) P(tm + s * (w / 2 + 0.075), yF + (top + 0.1) / 2, q, 0.07, top + 0.1, 0.014, MT.frame);
            P(tm, yF + top + 0.085, q, w + 0.22, 0.07, 0.014, MT.frame);
          }
          P(tm, yF + 0.004, 0, w, 0.008, th + 0.06, MT.sill);
          // 문짝: 경첩은 t0 쪽 (양문이면 양쪽 끝)
          const atT = (tt) => alongX ? [ax + tt, az] : [ax, az + tt], dir = alongX ? [1, 0] : [0, 1], neg = [-dir[0], -dir[1]];
          const locked = rand() < (opt.lock ?? (opt.ext ? 0.35 : 0.27)), D = { h: top - 0.03, y: yF, mat: opt.mat || 'wood', tint: opt.tint, style: opt.style, locked, ext: opt.ext, no: opt.no, parent: grp(G).g };
          if (opt.dbl) {
            const lw = (w - 0.04) / 2, a = doors.add({ hinge: atT(o0 + 0.02), dir, w: lw, ...D }), b = doors.add({ hinge: atT(o1 - 0.02), dir: neg, w: lw, ...D });
            a.pair = b; b.pair = a;
          } else doors.add({ hinge: atT(opt.hinge ? o1 - 0.02 : o0 + 0.02), dir: opt.hinge ? neg : dir, w: w - 0.04, ...D });
        });
      }
      t = o1;
    }
    seg(t, len, 0, h);
  };

  // ───── 바닥 판 · 천장 (구멍 빼고) ─────
  const cutRects = (rects, h) => rects.flatMap(([a, b, c, d]) => {
    if (h[0] >= b || h[1] <= a || h[2] >= d || h[3] <= c) return [[a, b, c, d]];
    const x0 = Math.max(a, h[0]), x1 = Math.min(b, h[1]);
    return [[a, x0, c, d], [x1, b, c, d], [x0, x1, c, h[2]], [x0, x1, h[3], d]].filter(q => q[1] - q[0] > 0.01 && q[3] - q[2] > 0.01);
  });
  //   rects: [x0, x1, z0, z1] 들 · holes: 뺄 구멍 · gT · gB: 윗면(바닥) · 아랫면(아래층 천장)이 속한 묶음
  const slab = (yTop, rects, holes, topM, botM, { gT, gB, botH = SLAB - 0.04 } = {}) => {
    let rs = rects; for (const h of holes || []) rs = cutRects(rs, h);
    for (const [a, b, c, d] of rs) {
      if (topM) inG(gT, () => slab2(a, b, c, d, yTop - 0.04, yTop, topM));
      if (botM) inG(gB, () => slab2(a, b, c, d, yTop - 0.04 - botH, yTop - 0.04, botM));
      physics.addStaticBox((a + b) / 2, yTop - SLAB / 2, (c + d) / 2, (b - a) / 2, SLAB / 2, (d - c) / 2);
    }
  };

  // ───── 난간 · 계단 ─────
  const railing = (ax, ay, az, bx, by, bz, { every = 1.1, mid = false } = {}) => {
    const a = new THREE.Vector3(ax, ay + 1.0, az), b = new THREE.Vector3(bx, by + 1.0, bz), len = a.distanceTo(b), c = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0)));
    const bar = (dy, t) => { const g = new THREE.BoxGeometry(t, t, len); g.applyQuaternion(q); put(MT.rail, g, c.x, c.y + dy, c.z); };
    bar(0, 0.05); if (mid) { bar(-0.86, 0.03); }
    const n = Math.max(2, Math.round(len / every));
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); box(p.x, p.y - 0.5, p.z, 0.04, 1.0, 0.04, MT.rail, false); }
    if (mid) { const k = Math.round(len / 0.14); for (let i = 1; i < k; i++) { const p = a.clone().lerp(b, i / k); box(p.x, p.y - 0.43, p.z, 0.014, 0.86, 0.014, MT.rail, false); } }
    const dy = Math.abs(by - ay);
    if (dy < 0.1) physics.addStaticBox(c.x, ay + 0.55, c.z, Math.max(Math.abs(bx - ax) / 2, 0.04), 0.55, Math.max(Math.abs(bz - az) / 2, 0.04));
    else if (ax !== bx) coll(c.x, c.y - 0.5, c.z, len / 2, 0.5, 0.04, 0, Math.atan2(by - ay, bx - ax) * 1); else coll(c.x, c.y - 0.5, c.z, 0.04, 0.5, len / 2, -Math.atan2(by - ay, bz - az));
  };
  // 두 번 꺾이는 계단실: S = { x0, x1, door 문 벽 z, run 첫 단 z, land 참 시작 z, back 뒷벽 z } — 문에서 뒷벽 쪽으로 올라가 참에서 돌아 나옴
  //   왼쪽(x0) 줄로 올라가 오른쪽(x1) 줄로 나옴 → 위층 바닥
  const STEPW = (S) => (S.x1 - S.x0 - 0.2) / 2;
  const stairs = (S, yLow, FH) => {
    const dir = Math.sign(S.back - S.door), n = Math.round(FH / 2 / 0.168), rise = FH / 2 / n, runL = Math.abs(S.land - S.run), run = runL / n, ang = Math.atan2(FH / 2, runL), sw = STEPW(S);
    const xA = S.x0 + sw / 2, xB = S.x1 - sw / 2;
    const flight = (xc, yBase, z0, dz) => {
      for (let i = 0; i < n; i++) box(xc, yBase + rise * (i + 1) - 0.21, z0 + dz * run * (i + 0.5), sw - 0.02, 0.42, run + 0.01, MT.step, false);
      // 걷는 면: 기울어진 판 하나 (계단 코 끝을 잇는 면) · 양옆은 벽과 칸막이
      coll(xc, yBase + FH / 4 + rise / 2 - 0.1 / Math.cos(ang), (S.run + S.land) / 2, sw / 2, 0.1, (Math.hypot(runL, FH / 2) + 0.1) / 2, dz < 0 ? ang : -ang);
    };
    flight(xA, yLow, S.run, dir);
    box((S.x0 + S.x1) / 2, yLow + FH / 2 - 0.15, (S.back + S.land) / 2, S.x1 - S.x0 - 0.15, 0.3, Math.abs(S.land - S.back) - 0.07, MT.step);
    flight(xB, yLow + FH / 2, S.land, -dir);
  };
  // 바깥 곧은 계단 (x 방향): x 는 아래 첫 단 자리, dir 올라가는 쪽
  const straight = ({ x, z, w = 1.5, dir, y0 = 0, y1, run = 0.3, rails = [1, 1] }) => {
    const H = y1 - y0, n = Math.round(H / 0.172), rise = H / n, len = run * n, ang = Math.atan2(H, len);
    for (let i = 0; i < n; i++) box(x + dir * run * (i + 0.5), y0 + rise * (i + 1) - 0.12, z, run + 0.02, 0.24, w, MT.step, false);
    coll(x + dir * len / 2, y0 + H / 2 + rise / 2 - 0.1 / Math.cos(ang), z, (Math.hypot(len, H) + 0.1) / 2, 0.1, w / 2, 0, dir * ang);
    [-1, 1].forEach((s, i) => { if (rails[i]) railing(x, y0, z + s * (w / 2 - 0.04), x + dir * len, y1, z + s * (w / 2 - 0.04), { every: 0.9 }); });
    return x + dir * len;
  };

  // 바깥 비상계단: 동쪽 벽의 위층 문 → 철제 발판 → 동쪽으로 내려가는 곧은 계단. zd: 문 가운데(배치표 좌표) · dz: 계단이 문에서 비켜난 거리 → 진입구 · 평면도 표시
  const escape = ({ f, zd, dz = 2.7, w = 1.4, id = 'fire', name = '비상계단', desc }) => {
    const X = cfg.x1 + 0.13, Zd = mz(zd), Zs = Zd + dz, y = cfg.floors[f], s = Math.sign(dz), a = Zd - s * 0.85, b = Zs + s * w / 2, D = 1.6, run = 0.3, n = Math.round(y / 0.172); at('out');
    slab2(X, X + D, Math.min(a, b), Math.max(a, b), y - 0.14, y, MT.step, true);
    for (const z of [a + s * 0.1, b - s * 0.1]) { box(X + D - 0.1, (y - 0.14) / 2, z, 0.1, y - 0.14, 0.1, MT.rail); box(X + 0.1, (y - 0.14) / 2, z, 0.1, y - 0.14, 0.1, MT.rail, false); }
    railing(X, y, a, X + D, y, a, { every: 0.5 }); railing(X, y, b, X + D, y, b, { every: 0.5 }); railing(X + D, y, a, X + D, y, Zs - s * w / 2, { every: 0.5 });
    straight({ x: X + D + n * run, z: Zs, w, dir: -1, y1: y, run }); lamp(X + 0.6, y + 2.5, Zd, { power: 0.32, dist: 6.5, ty: y, color: 0xffd9a8 }); box(X + 0.15, y + 2.55, Zd, 0.3, 0.1, 0.24, MT.rail, false);
    const foot = X + D + n * run;
    return { entry: { raw: true, id, name, x: foot + 1.3, z: Zs, yaw: Math.PI / 2, dx: X + D, dz: Zs, door: [cfg.x1, Zd, y], up: f, desc }, mark: { raw: true, f: -1, x0: X, x1: foot, z0: Zs - w / 2, z1: Zs + w / 2, up: -1 } };
  };

  // ───── 방 · 천장등: 방마다 1~3개 · 판마다 일부 방은 꺼져 있음 ─────
  //   o: { n 등 수, dark 꺼질 확률, color, power, dist, y 등 높이, style 'panel'|'round'|'bulb'|'bay' }
  const room = (name, f, a, b, c, d, o = {}) => {
    const src = [a, b, c, d], area0 = (b - a) * (d - c); [a, b, c, d] = mR(src); const area = (b - a) * (d - c);
    const r = { name, f, x0: a, x1: b, z0: c, z1: d, dark: rand() < Math.min(0.75, (o.dark ?? 0.35) * (/복도|로비/.test(name) ? 1 : 1.3)), src }; rooms.push(r);
    if (o.n) o = { ...o, n: Math.min(5, Math.round(o.n * Math.sqrt(area / area0) + 0.15)), dist: (o.dist ?? 5.2) * Math.min(1.25, (area / area0) ** 0.25) };
    const yF = cfg.floors[f], cy = yF + (o.y ?? cfg.FH - SLAB) - 0.03, longX = b - a >= d - c, st = o.style || layout.lamp || 'panel';
    const cnt = o.n ?? Math.max(1, Math.min(3, Math.round((b - a) * (d - c) / 30)));
    for (let i = 0; i < cnt; i++) {
      const t = (i + 0.5) / cnt, x = longX ? a + (b - a) * t : (a + b) / 2, z = longX ? (c + d) / 2 : c + (d - c) * t, m = r.dark ? MT.lampOff : MT.lampOn;
      inG('f' + f, () => {
        if (st === 'panel') { box(x, cy + 0.005, z, 1.26, 0.05, 0.36, MT.white, false); box(x, cy - 0.024, z, 1.18, 0.014, 0.28, m, false); }
        else if (st === 'round') { put(MT.white, new THREE.CylinderGeometry(0.24, 0.24, 0.05, 20), x, cy + 0.005, z); put(m, new THREE.CylinderGeometry(0.2, 0.17, 0.07, 20), x, cy - 0.05, z); }
        else if (st === 'bay') { put(MT.rail, new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), x, cy + 0.75, z); put(MT.frame, new THREE.CylinderGeometry(0.1, 0.3, 0.24, 18, 1), x, cy + 0.12, z); put(m, new THREE.CylinderGeometry(0.27, 0.27, 0.02, 18), x, cy - 0.01, z); }
        else { put(MT.rail, new THREE.CylinderGeometry(0.03, 0.03, 0.07, 8), x, cy, z); put(m, new THREE.SphereGeometry(0.06, 10, 8), x, cy - 0.07, z); }
      });
      if (!r.dark) lamps.push({ head: new THREE.Vector3(x, cy - 0.05, z), indoor: true, h: 2.6, color: o.color ?? layout.lampColor ?? 0xfff0d8, power: o.power ?? 0.42, dist: o.dist ?? 5.2, ty: yF, f });
    }
    return r;
  };
  const lamp = (x, y, z, o = {}) => lamps.push({ head: new THREE.Vector3(x, y, z), indoor: true, h: 2.6, power: 0.4, dist: 5, ty: y - 2.8, ...o });

  // ───── 가구: 'office/desk'(실사 묶음) · 'x:ochair'(만든 것) · 'o:tvT'(사무실 소품) ─────
  const tpl = new Map();
  const make = (id, o) => {
    const key = id + '|' + (o.s || 1) + '|' + (o.sy || '') + '|' + (o.args || '');
    if (!tpl.has(key)) {
      const g = id.startsWith('x:') ? X[id.slice(2)]() : id.startsWith('o:') ? OP[id.slice(2)](...(o.args || [])) : props.make(id, { s: o.s || 1, sy: o.sy ?? o.s ?? 1 })();
      tpl.set(key, g);
    }
    return [key, tpl.get(key)];
  };
  const later = [];   // 가구는 모아 두었다가 묶음을 지어 한꺼번에 놓음 (flushF)
  const Fq = (id, x, z, rot = 0, o = {}) => { later.push({ id, x, z, rot, o, G, yG }); };
  //   rot 0 = 앞이 +z · o: { y 바닥에서 높이, s 크기, c 충돌(기본 켬), args }
  const F = (id, x, z, rot = 0, o = {}) => {
    const [key, t] = make(id, o), y = yG + (o.y || 0);
    grp(G).inst.add(key, () => t, mat4(x, y, z, rot));
    const c = t.userData.collider;
    if ((o.c ?? true) && c) physics.addStaticBox(x, y + c[1], z, c[0], c[1], c[2], rot);
    return t;
  };
  // 자주 쓰는 묶음: 책상 + 모니터 + 의자 (rot = 앉은 사람이 있는 쪽)
  const desk = (x, z, rot = 0, { chair = true, pc = true } = {}) => {
    Fq('office/desk', x, z, rot, { s: 0.8, sy: 0.93 }); const s = Math.sin(rot), c = Math.cos(rot);
    if (pc) Fq('x:pc', x + s * 0.02, z + c * 0.02, rot, { y: 0.735, c: false });
    if (chair) Fq('x:ochair', x + s * 0.72 + c * 0.08, z + c * 0.72 - s * 0.08, rot + Math.PI + (rand() - 0.5) * 0.9);
  };
  const boxes = (x, z, n, rot = 0, set = 'store') => { for (let i = 0; i < n; i++) Fq(set + '/box', x + (i % 2) * 0.03, z, rot + (rand() - 0.5) * 0.3, { y: i * 0.335, s: 1 }); };

  // ───── 마당: 땅(건물 자리는 비움) · 보도 · 담장 · 도로 쪽 입구 · 가로등 · 담 너머 어두운 건물 ─────
  const yard = ({ holes, pave = [], far = [[-30, -60, 40, 18, 12], [20, -62, 36, 20, 14], [-62, -10, 18, 50, 11], [62, 0, 20, 60, 13], [-40, 62, 30, 16, 10], [34, 64, 34, 18, 12]], posts = [-30, -10, 10, 30], paveH = 0.12 }) => {
    const B = cfg.bound; at('out');
    let rs = [[-B, B, -B, B]]; for (const h of holes) rs = cutRects(rs, h);
    for (const [a, b, c, d] of rs) slab2(a, b, c, d, -0.4, 0, MT.asphalt, true);
    for (const [a, b, c, d] of pave) slab2(a, b, c, d, 0, paveH, MT.pave, true);
    const H = 2.6;   // 담장: 콘크리트 판 + 갓돌 (남쪽에 차가 들어오는 입구)
    for (const [a, b, c, d] of [[-B, B, -B, -B + 0.3], [-B, -B + 0.3, -B, B], [B - 0.3, B, -B, B], [-B, -6, B - 0.3, B], [6, B, B - 0.3, B]]) { slab2(a, b, c, d, 0, H, MT.conc, true); slab2(a - 0.05, b + 0.05, c - 0.05, d + 0.05, H, H + 0.08, MT.sill); }
    for (const s of [-1, 1]) { box(s * 6, 1.5, B - 0.15, 0.6, 3, 0.6, MT.conc); box(s * 6, 3.05, B - 0.15, 0.72, 0.1, 0.72, MT.sill, false); }
    physics.addStaticBox(0, 3, B + 2, 8, 3, 0.2);   // 입구 밖으로 못 나가게 (보이지 않는 벽)
    for (const [x, z, w, d, h] of far) box(x, h / 2, z, w, h, d, MT.shed, false);
    for (const x of posts) { box(x, 3.6, B - 1, 0.14, 7.2, 0.14, MT.rail); box(x, 7.2, B - 1.7, 0.1, 0.08, 1.4, MT.rail, false); box(x, 7.17, B - 2.3, 0.2, 0.08, 0.5, MT.lampOn, false); lamps.push({ head: new THREE.Vector3(x, 7.2, B - 2.2), h: 7.2, power: 0.8 }); }
  };
  // 바깥 껍데기 띠 (층 띠 · 처마 · 받침): 네모 건물 둘레
  const band = (x0, x1, z0, z1, y, h, out, m) => {
    slab2(x0 - out, x1 + out, z1, z1 + out, y, y + h, m); slab2(x0 - out, x1 + out, z0 - out, z0, y, y + h, m); slab2(x0 - out, x0, z0, z1, y, y + h, m); slab2(x1, x1 + out, z0, z1, y, y + h, m);
  };
  const parapet = (x0, x1, z0, z1, y, h, m) => { for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.2], [x0, x1, z1 - 0.2, z1], [x0, x0 + 0.2, z0, z1], [x1 - 0.2, x1, z0, z1]]) slab2(a, b, c, d, y, y + h, m, true); };

  // ───── 배치표용 함수: 배치표의 (넓히기 전) 좌표를 받아 새 자리에 지음 ─────
  const span = (m, c, w) => { const a = m(c - w / 2), b = m(c + w / 2); return w > 2.5 || w < 0.3 && Math.abs(b - a - w) < 0.01 ? [(a + b) / 2, w > 2.5 ? b - a : w] : [m(c), w]; };   // 큰 것은 같이 늘어나고 작은 것은 크기 그대로 옮김
  const boxM = (x, y, z, w, h, d, m, c) => { const [X1, W1] = span(mx, x, w), [Z1, D1] = span(mz, z, d); box(X1, y, Z1, W1, h, D1, m, c); };
  const slab2M = (a, b, c, d, y0, y1, m, k) => slab2(mx(a), mx(b), mz(c), mz(d), y0, y1, m, k);
  const wallM = (ax, az, bx, bz, yF, h, th, sides, ops = [], o) => {
    const alongX = az === bz, m = alongX ? mx : mz, s = alongX ? ax : az, S1 = m(s), L1 = m(alongX ? bx : bz) - S1;
    const q = ops.map(([t0, t1, ...r]) => { const w = t1 - t0, c = Math.max(w / 2 + 0.05, Math.min(L1 - w / 2 - 0.05, m(s + (t0 + t1) / 2) - S1)); return [c - w / 2, c + w / 2, ...r]; });
    wall(mx(ax), mz(az), mx(bx), mz(bz), yF, h, th, sides, q, o);
    for (const [t0, t1, k] of q) if (k !== 'win') openings.push(alongX ? [S1 + (t0 + t1) / 2, mz(az), yF] : [mx(ax), S1 + (t0 + t1) / 2, yF]);
  };
  const openings = [];
  const flushF = () => {
    const R0 = (p) => rooms.find(r => p.G === 'f' + r.f && p.x > r.src[0] - 0.1 && p.x < r.src[1] + 0.1 && p.z > r.src[2] - 0.1 && p.z < r.src[3] + 0.1), done = new Set();
    for (const p of later) p.r = R0(p);
    for (const p of later) {
      if (done.has(p)) continue; const c = [p]; done.add(p);
      for (let i = 0; i < c.length; i++) for (const q of later) if (!done.has(q) && q.G === p.G && q.r === p.r && Math.hypot(q.x - c[i].x, q.z - c[i].z) < 1.3) { done.add(q); c.push(q); }
      // 묶음 하나를 축마다 통째로 옮김: 벽에 붙은 쪽이 있으면 그 벽에 붙은 채로, 아니면 양쪽 빈 거리의 비율대로
      const sh = (k, m, a, b) => {
        const v = c.map(q => q[k]), lo = Math.min(...v), hi = Math.max(...v); if (!p.r) return m((lo + hi) / 2) - (lo + hi) / 2;
        const A = m(a), Bb = m(b), dl = lo - a, dh = b - hi; if (dl < 1.25 && dl <= dh) return A - a; if (dh < 1.25) return Bb - b;
        return A + dl / (dl + dh) * (Bb - A - (hi - lo)) - lo;
      }, s = p.r?.src || [], dx = sh('x', mx, s[0], s[1]), dz = sh('z', mz, s[2], s[3]);
      for (const q of c) { q.x += dx; q.z += dz; }
    }
    const put1 = (p) => { G = p.G; yG = p.yG; F(p.id, p.x, p.z, p.rot, p.o); };
    later.forEach(put1);
    // 넓어진 방의 빈 자리: 문 · 다른 가구에서 떨어진 곳에 엄폐물 묶음 (판마다 같은 자리 = seed)
    if (layout.fill) for (const r of rooms) {
      const set = layout.fill(r); if (!set?.length) continue;
      const near = later.filter(p => p.r === r), y = cfg.floors[r.f], op = openings.filter(o => Math.abs(o[2] - y) < 0.1), placed = [], w = r.x1 - r.x0, d = r.z1 - r.z0;
      const want = Math.min(4, Math.floor(w * d / 38));
      for (let k = 0; k < 60 && placed.length < want; k++) {
        const x = r.x0 + 1.5 + rand() * Math.max(0, w - 3), z = r.z0 + 1.5 + rand() * Math.max(0, d - 3), far = (list, m) => list.every(q => Math.hypot(q[0] - x, q[1] - z) > m);
        if (w < 5 || d < 5 || !far(near.map(p => [p.x, p.z]), 2.1) || !far(op, 2.6) || !far(placed, 3.2)) continue;
        placed.push([x, z]); const g = set[Math.floor(rand() * set.length)], a = Math.floor(rand() * 4) * Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a);
        for (const [id, ox, oz, rot = 0, o] of g) put1({ id, x: x + ox * cs + oz * sn, z: z - ox * sn + oz * cs, rot: a + rot, o, G: 'f' + r.f, yG: y });
      }
    }
  };
  const B = { THREE, escape, cfg: c0, MT, OP, X, props, physics, rand, lamps, signs, footprints, interactables, SLAB, WH: cfg.FH - SLAB, rooms,
    at, box: boxM, slab2: slab2M, wall: wallM, slab: (y, rects, holes, ...r) => slab(y, rects.map(mR), holes?.map(mR), ...r),
    railing: (ax, ay, az, bx, by, bz, o) => railing(mx(ax), ay, mz(az), mx(bx), by, mz(bz), o), stairs: (S, ...r) => stairs(mS(S), ...r), straight: (o) => straight({ ...o, x: mx(o.x), z: mz(o.z) }),
    room, lamp: (x, y, z, o) => lamp(mx(x), y, mz(z), o), F: Fq, desk, boxes, yard: (o) => yard({ ...o, holes: o.holes.map(mR), pave: (o.pave || []).map(mR) }),
    band: (a, b, c, d, ...r) => band(...mR([a, b, c, d]), ...r), parapet: (a, b, c, d, ...r) => parapet(...mR([a, b, c, d]), ...r), get y() { return yG; } };
  const out = layout.build(B) || {};
  flushF();
  for (const s of signs) { s.x = mx(s.x); s.z = mz(s.z); }
  for (const p of footprints) { const [a, b, c, d] = mR([p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2]); Object.assign(p, { x: (a + b) / 2, z: (c + d) / 2, w: b - a, d: d - c }); }
  for (const e of out.entries) if (!e.raw) Object.assign(e, { x: mx(e.x), z: mz(e.z), dx: mx(e.dx), dz: mz(e.dz) });
  for (const m of out.marks || []) if (!m.raw) Object.assign(m, { x0: mx(m.x0), x1: mx(m.x1), z0: mz(m.z0), z1: mz(m.z1) });

  // ───── 합치기 (묶음 · 재질마다 하나) ─────
  for (const { g, buckets, inst } of groups.values()) {
    for (const [mat, list] of buckets) {
      const geo = mergeGeometries(list.map(q => q.index ? q : q.toNonIndexed()), false); for (const x of list) x.dispose();
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = !mat.transparent && mat !== MT.lampOn.mat; mesh.receiveShadow = true; mesh.userData.static = true;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix(); g.add(mesh);
    }
    inst.build(); g.updateMatrixWorld(true);
  }
  doors.finish();

  // ───── 층 숨기기: 안에서는 지금 층 + 바깥 + 계단실만 (계단 · 트인 곳 가까이는 위아래 층도) / 바깥에서는 지상층 모두 ─────
  const inRect = (p, r, m = 0) => p.x > r[0] - m && p.x < r[1] + m && p.z > r[2] - m && p.z < r[3] + m;
  const floorOf = (y) => { let f = 0; for (let i = 1; i < nF; i++) if (y >= cfg.floors[i] - 0.6) f = i; return f; };
  const inside = (p) => p.y < cfg.roof && cfg.inner.some(r => inRect(p, r));
  const dry = cfg.dry ? (p) => p.y < cfg.roof && cfg.dry.some(r => inRect(p, r)) : inside;
  const openZ = [...(cfg.stairs || []).map(S => [S.x0 - 1.2, S.x1 + 1.2, Math.min(S.door, S.back) - 1.2, Math.max(S.door, S.back) + 1.2]), ...(cfg.open || [])];
  const shown = new Array(nF).fill(true);
  const cull = (p) => {   // p = 눈 위치. 반환: 바뀌었는지
    const f = floorOf(p.y - 0.6), ins = inside(p), near = ins && openZ.some(r => inRect(p, r)); let ch = false;
    for (let i = 0; i < nF; i++) { const v = !ins ? i >= cfg.g : i === f || (near && Math.abs(i - f) <= 1); if (v !== shown[i]) { shown[i] = v; ch = true; const q = groups.get('f' + i); if (q) q.g.visible = v; } }
    return ch;
  };

  props.geo.clear();   // 합치고 남은 가구 원본 좌표 (수십 MB) 버리기
  return {
    spawn: { x: 0, y: 0, z: 30, yaw: 0 }, footprints, roads: [], interactables, dynamic: [], bound: cfg.bound, lamps, signs, ground: () => 0,
    raid: { id: info.id, info, cfg, rooms, doors, inside, floorOf, plan: planW, entries: out.entries, cull, shown, host: out.host || null, marks: out.marks || [] },
    indoor: dry,
    // 적 병사 보관 자리 (배치 전: 담 안 구석)
    dummySpots: Array.from({ length: cfg.people?.sus[1] || 9 }, (_, i) => ({ p: [-cfg.bound + 3 + (i % 4) * 1.5, 0, -cfg.bound + 3 + Math.floor(i / 4) * 1.5], yaw: 0 })),
  };
}
