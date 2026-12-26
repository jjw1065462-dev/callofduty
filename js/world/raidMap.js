// 급습 맵 공통 건축 도우미 (?map=raid&rm=<맵>) — 맵마다 다른 것은 js/world/raid/*.js 의 배치표
//   벽(문 · 창 · 통로) · 바닥 판 · 꺾인 계단 · 바깥 계단 · 난간 · 천장등 · 가구 · 마당을 배치표대로 지음
//   부하: 재질마다 한 덩어리로 합치되 '층 묶음'(층마다 · 바깥 out · 계단 st)으로 나눔 → 건물 안에서는 지금 층만 그림 (cull)
//   넓히기(layout.stretch): 배치표의 좌표를 축마다 [원래, 새 자리] 로 늘림 — 벽 · 문 · 창은 새 자리로 (문 · 창 너비는 그대로), 계단은 그대로,
//     가구는 가까이 붙은 것끼리 한 묶음으로 옮기고 벽에 붙은 묶음은 벽에 붙은 채로 · 넓어진 방 가운데는 layout.fill 물건으로 채움 (엄폐물)
//   큰 맵(cfg.zones): 층 묶음 대신 '구역'(층 · 네모)마다 묶음을 나눔. 벽 · 바닥 · 가구가 놓인 자리로 구역을 스스로 찾고, 구역 사이 문 · 창 · 통로를 기록해
//     → 지금 구역에서 열린 문 · 창 틈으로 실제로 보이는 구역만 그림 (cullZ)
//   문은 모두 실제로 열고 닫히는 문짝 (doors.js) · 천장등은 방마다 켜짐/꺼짐이 판마다 다름 (seed)
import * as THREE from 'three';
import { boxGeo } from './kit.js';
import { R } from '../physics.js';
import { Instancer, mat4 } from './instancer.js';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { officeProps } from './officeProps.js';
import { RaidProps, raidExtras } from './raidProps.js';
import { hdProps } from './raid/hdProps.js';
import { backdrop } from './raid/backdrop.js';
import { Doors } from './doors.js';
import { glowTexture } from './night.js';
import { raidMapById } from './raidMaps.js';
import { settings } from '../settings.js';

const WIN_D = 17, DOOR_H = 2.1, SILL = 0.95, HEAD = 2.2, SLAB = 0.25;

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
  // 구역: [{ f: [아래층, 위층], r: [[x0, x1, z0, z1], …] }] — 먼저 적은 것이 이김. 바깥은 -1
  const ZN = cfg.zones || null, FL0 = cfg.floors, fAt = (y) => { let f = 0; for (let i = 1; i < FL0.length; i++) if (y >= FL0[i] - 0.6) f = i; return f; };
  const zoneAt = (f, x, z) => { for (let i = 0; i < ZN.length; i++) { const q = ZN[i]; if (f < q.f[0] || f > q.f[1]) continue; for (const r of q.r) if (x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]) return i; } return -1; };
  const zKey = (f, x, z) => { const i = zoneAt(f, x, z); return i < 0 ? 'out' : 'z' + i; };
  const portals = [];   // 구역 사이로 보이는 곳: { a, b (구역 번호 · 바깥 -1), ds 문짝들(없으면 늘 열림), p 여덟 꼭짓점 }
  const winP = [];   // 바깥 창마다: 먼 방을 그리는 대신 끼워 보이는 불빛 판 (방이 보이면 숨김)
  const L = kit.lib;
  const rand = (() => { let s = (seed % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const flat = (c, r = 0.85, m = 0) => L.flat(c, r, m);
  // 무늬 반복 깨기: 같은 그림을 돌리고 키워 한 번 더 읽어 얼룩덜룩 섞음 (넓은 마당)
  const unTile = (q) => { const m = q.mat; if (!m.map) return q; m.normalScale?.multiplyScalar(0.45); m.customProgramCacheKey = () => 'unTile'; m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
    { vec2 q = vMapUv; vec4 a = texture2D(map, q), b = texture2D(map, mat2(0.81, 0.59, -0.59, 0.81) * q * 0.41 + 0.37); float n = 0.5 + 0.5 * sin(q.x * 0.83 + 2.1 * sin(q.y * 0.61)) * sin(q.y * 0.97 + 1.7 * sin(q.x * 0.47)); float k = smoothstep(0.3, 0.7, n); vec4 c = mix(a, b, 0.25 + 0.6 * k); c.rgb *= 0.86 + 0.3 * n; diffuseColor *= c; }
    #endif`); }; return q; };
  const PB = (set, rep, tint = 0xffffff, o = {}) => ({ mat: L.pbr ? L.pbr.get(set, { repeat: [rep, rep], tint, ...o }) : flat(tint), u: 1, v: 1 });
  const FL = (c, r = 0.85, m = 0) => ({ mat: flat(c, r, m), u: 1, v: 1 });
  const OP = officeProps(flat);
  const props = L.pbr ? await new RaidProps(L.pbr).load(layout.town ? [...new Set([...layout.sets, 'out', layout.town.set, ...(layout.town.cars ? ['cars'] : [])])] : layout.sets) : new RaidProps(null);
  const lamps = [], interactables = [], footprints = [], signs = [], rooms = [];
  const palms = [];   // 야자수: [x, z, 크기]
  const roofs = [];   // 지붕 네모: [x0, x1, z0, z1, 높이]
  const planW = [];   // 작전 지도(평면도)용 벽 기록: { y, ax, az, bx, bz, th, ops }

  // ───── 재질: 공통 + 맵별(layout.mats) ─────
  const MT = {
    asphalt: unTile(PB('asphalt_02', 0.25)), pave: PB('concrete_pavement', 0.4, 0xa29d94), conc: PB('concrete_wall_008', 0.4, 0x9a968e), step: PB('concrete_floor_worn_001', 0.6, 0xb0aca4),
    slabC: FL(0x8d8a84, 0.95), frame: FL(0x7f8486, 0.45, 0.5), trim: FL(0x46423d, 0.6), sill: FL(0xd2cec6, 0.55), rail: FL(0x2f3336, 0.5, 0.6), roofTop: FL(0x4b4a47, 0.95), shed: FL(0x3b4044, 0.9), white: FL(0xdcdad3, 0.5),
    glass: { mat: new THREE.MeshStandardMaterial({ color: 0x7d929e, transparent: true, opacity: 0.26, roughness: 0.06, metalness: 0.1, depthWrite: false }), u: 1, v: 1 },
    lampOn: { mat: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d6, emissiveIntensity: 1.6, roughness: 0.4 }), u: 1, v: 1 },
    lampOff: FL(0x9c9a94, 0.5, 0.2),
    winOff: FL(0x14181c, 0.25, 0.2), winLit: { mat: new THREE.MeshStandardMaterial({ color: 0x3a342a, emissive: 0xffd9a0, emissiveIntensity: 0.34, roughness: 0.6 }), u: 1, v: 1 }, winLit2: { mat: new THREE.MeshStandardMaterial({ color: 0x34322c, emissive: 0xffe6c0, emissiveIntensity: 0.2, roughness: 0.6 }), u: 1, v: 1 },
  };
  Object.assign(MT, layout.mats({ PB, FL, L, MT, THREE }));
  if (layout.outGlow) { const m = MT.out.mat; m.emissive.set(layout.outGlow); m.emissiveMap = m.map; }   // 바깥벽: 거리 불빛에 은은히 드러남
  const X = raidExtras(flat, props, MT); if (layout.extra) Object.assign(X, layout.extra(flat, props, MT));   // 큰 맵: 만든 소품 더
  hdProps(flat, props, X, OP);   // 받은 실사 모델 묶음이 있으면 같은 이름의 소품을 바꿔 끼움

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
  const gk = (g, x, z) => ZN && /^f\d/.test(g) ? zKey(+g.slice(1), x, z) : g;   // 큰 맵: 층 이름 → 그 자리의 구역
  const put = (m, geo, x, y, z, rx = 0, ry = 0, rz = 0) => {
    tmpM.compose(new THREE.Vector3(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), ONE); geo.applyMatrix4(tmpM);
    const b = grp(gk(G, x, z)).buckets; if (!b.has(m.mat)) b.set(m.mat, []); b.get(m.mat).push(geo);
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
  //   o: { skirt 걸레받이, gN · gP 면마다 다른 층 묶음, gm 문틀 · 문짝 · 유리 묶음, dado [음, 양, 높이, 띠 위 얇은 줄] 아래쪽 띠 도장 }
  const wall = (ax, az, bx, bz, yF, h, th, sides, openings = [], o = {}) => {
    const alongX = az === bz, len = alongX ? bx - ax : bz - az, { skirt = true, gN, gP, gm: gm0, dado } = o, auto = ZN && gN === undefined, wf = fAt(yF + 0.1); let gm = gm0;
    const keyS = (t, s) => alongX ? zKey(wf, ax + t, az + s * (th / 2 + 0.3)) : zKey(wf, ax + s * (th / 2 + 0.3), az + t);   // 벽 양쪽의 구역
    const [mN, mP] = Array.isArray(sides) ? sides : [sides, sides];
    planW.push({ y: yF, ax, az, bx, bz, th, ops: openings.map(q => [q[0], q[1], q[2], q[3]?.sill]), m: [mN, mP], dado });
    const P = (t, y, s, wt, hh, ws, m) => alongX ? box(ax + t, y, az + s, wt, hh, ws, m, false) : box(ax + s, y, az + t, ws, hh, wt, m, false);
    const seg = (t0, t1, y0, y1) => {
      if (t1 - t0 < 0.01 || y1 - y0 < 0.01) return;
      const tm = (t0 + t1) / 2, L2 = t1 - t0, ym = yF + (y0 + y1) / 2, hh = y1 - y0;
      if (auto) {   // 큰 맵: 구역이 바뀌는 자리에서 나눠 면마다 그 구역 묶음에
        const cut = new Set([t0, t1]), o0 = alongX ? ax : az; for (const q of ZN) if (wf >= q.f[0] && wf <= q.f[1]) for (const r of q.r) for (const e of alongX ? [r[0], r[1]] : [r[2], r[3]]) if (e - o0 > t0 + 0.05 && e - o0 < t1 - 0.05) cut.add(e - o0);
        const c = [...cut].sort((a, b) => a - b), pc = [];
        for (let i = 1; i < c.length; i++) { const m = (c[i - 1] + c[i]) / 2, n = keyS(m, -1), p = keyS(m, 1), l = pc[pc.length - 1]; if (l && l[2] === n && l[3] === p) l[1] = c[i]; else pc.push([c[i - 1], c[i], n, p]); }
        for (const [a, b, n, p] of pc) {
          const cm = (a + b) / 2, w = b - a; if (n === p && mN === mP) inG(n, () => P(cm, ym, 0, w, hh, th, mN)); else { inG(n, () => P(cm, ym, -th / 4, w, hh, th / 2, mN)); inG(p, () => P(cm, ym, th / 4, w, hh, th / 2, mP)); }
          if (y0 === 0) for (const s of [-1, 1]) { const g = s < 0 ? n : p; if (g === 'out') continue; const da = dado && dado[s < 0 ? 0 : 1];
            inG(g, () => { if (da) P(cm, yF + Math.min(dado[2], y1) / 2, s * (th / 2 + 0.004), w, Math.min(dado[2], y1), 0.008, da); if (da && dado[3] && y1 > dado[2]) P(cm, yF + dado[2] + 0.04, s * (th / 2 + 0.005), w, 0.08, 0.01, dado[3]); if (skirt) P(cm, yF + 0.05, s * (th / 2 + 0.007), w, 0.1, 0.014, MT.trim); }); }
        }
        if (alongX) physics.addStaticBox(ax + tm, ym, az, L2 / 2, hh / 2, th / 2); else physics.addStaticBox(ax, ym, az + tm, th / 2, hh / 2, L2 / 2);
        return;
      }
      if (mN === mP && gN === gP) P(tm, ym, 0, L2, hh, th, mN);
      else { inG(gN, () => P(tm, ym, -th / 4, L2, hh, th / 2, mN)); inG(gP, () => P(tm, ym, th / 4, L2, hh, th / 2, mP)); }
      if (alongX) physics.addStaticBox(ax + tm, ym, az, L2 / 2, hh / 2, th / 2); else physics.addStaticBox(ax, ym, az + tm, th / 2, hh / 2, L2 / 2);
      if (y0 === 0) for (const s of [-1, 1]) {
        const g = s < 0 ? gN : gP; if (g === 'out') continue;
        const da = dado && dado[s < 0 ? 0 : 1];
        inG(g, () => { if (da) P(tm, yF + Math.min(dado[2], y1) / 2, s * (th / 2 + 0.004), L2, Math.min(dado[2], y1), 0.008, da); if (da && dado[3] && y1 > dado[2]) P(tm, yF + dado[2] + 0.04, s * (th / 2 + 0.005), L2, 0.08, 0.01, dado[3]); if (skirt) P(tm, yF + 0.05, s * (th / 2 + 0.007), L2, 0.1, 0.014, MT.trim); });
      }
    };
    let t = 0;
    for (const [o0, o1, kind, opt = {}] of [...openings].sort((a, b) => a[0] - b[0])) {
      seg(t, o0, 0, h);
      const tm = (o0 + o1) / 2, w = o1 - o0;
      let pt = null;
      if (auto) {   // 구역 사이 구멍: 문틀 · 문짝은 어느 쪽이 보여도 그리는 묶음에
        const n = keyS(tm, -1), p = keyS(tm, 1); gm = gm0 ?? (n === p ? n : n === 'out' || p === 'out' ? 'out' : 'b:' + [n, p].sort().join('|'));
        if (n !== p && !opt.shut) { const lo = kind === 'win' ? opt.sill ?? SILL : 0, hi = kind === 'win' ? opt.head ?? HEAD : opt.h ?? (opt.tall ? 2.6 : DOOR_H), num = (k) => k === 'out' ? -1 : +k.slice(1), c = [];
          for (const a of [-w / 2, w / 2]) for (const y of [lo, hi]) for (const s of [-th / 2, th / 2]) c.push(alongX ? new THREE.Vector3(ax + tm + a, yF + y, az + s) : new THREE.Vector3(ax + s, yF + y, az + tm + a));
          pt = { a: num(n), b: num(p), ds: null, p: c, x: alongX ? ax + tm : ax, y: yF + (lo + hi) / 2, z: alongX ? az : az + tm, alongX, hw: w / 2 }; portals.push(pt);
          if (kind === 'win' && (pt.a < 0 || pt.b < 0)) { pt.win = true; const s = pt.a < 0 ? 1 : -1; winP.push({ z: Math.max(pt.a, pt.b), x: pt.x + (alongX ? 0 : s * 0.05), y: pt.y, zz: pt.z + (alongX ? s * 0.05 : 0), w: alongX ? w - 0.06 : 0.01, h: hi - lo, d: alongX ? 0.01 : w - 0.06 }); } }
      }
      if (kind === 'win') {
        const sl = opt.sill ?? SILL, hd = opt.head ?? HEAD, hm = yF + (sl + hd) / 2, wh = hd - sl;
        seg(o0, o1, 0, sl); seg(o0, o1, hd, h);
        inG(gm, () => {
          if (!opt.open) P(tm, hm, 0, w - 0.04, wh, opt.shut ? 0.03 : 0.012, opt.shut ? MT.blind || MT.sill : MT.glass);   // shut: 가려 둔 창 (블라인드 · 판자)
          for (const s of [-1, 1]) P(tm + s * (w / 2 - 0.03), hm, 0, 0.06, wh, th + 0.04, MT.frame);
          P(tm, yF + hd + 0.03, 0, w, 0.06, th + 0.04, MT.frame); P(tm, yF + sl - 0.03, 0, w + 0.1, 0.06, th + 0.08, MT.sill);
          if (!opt.open) P(tm, hm, 0, 0.05, wh, 0.06, MT.frame);   // open: 유리 없는 난간창 (총알이 지나감)
          if (opt.bars) for (let x = o0 + 0.14; x < o1 - 0.05; x += 0.14) P(x, hm, opt.bars * (th / 2 + 0.05), 0.018, wh + 0.1, 0.018, MT.rail);
        });
        // 창: 몸은 못 지나가고 총알은 유리에 맞음
        if (opt.open) { /* 뚫려 있음 */ } else if (alongX) physics.addStaticBox(ax + tm, hm, az, w / 2, wh / 2, 0.03); else physics.addStaticBox(ax, hm, az + tm, 0.03, wh / 2, w / 2);
      } else {
        const top = opt.h ?? (opt.tall ? 2.6 : DOOR_H);
        seg(o0, o1, top, h);
        inG(gm, () => {
          for (const s of [-1, 1]) P(tm + s * (w / 2 + 0.03), yF + top / 2, 0, 0.06, top, th + 0.05, MT.frame);
          P(tm, yF + top + 0.03, 0, w + 0.12, 0.06, th + 0.05, MT.frame);
          if (kind !== 'door') return;
          exits.push({ x: alongX ? ax + tm : ax, z: alongX ? az : az + tm, y: yF, top, th, alongX, ext: !!opt.ext, glass: opt.mat === 'glass' && !opt.dbl });
          for (const f of [-1, 1]) {   // 문틀 테두리(양쪽 벽면) + 바닥 문지방
            const q = f * (th / 2 + 0.031);
            for (const s of [-1, 1]) P(tm + s * (w / 2 + 0.075), yF + (top + 0.1) / 2, q, 0.07, top + 0.1, 0.014, MT.frame);
            P(tm, yF + top + 0.085, q, w + 0.22, 0.07, 0.014, MT.frame);
          }
          P(tm, yF + 0.004, 0, w, 0.008, th + 0.06, MT.sill);
          // 문짝: 경첩은 t0 쪽 (양문이면 양쪽 끝)
          const atT = (tt) => alongX ? [ax + tt, az] : [ax, az + tt], dir = alongX ? [1, 0] : [0, 1], neg = [-dir[0], -dir[1]];
          const locked = rand() < (opt.lock ?? (opt.ext ? 0.35 : 0.27)), D = { h: top - 0.03, y: yF, mat: opt.mat || 'wood', tint: opt.tint, style: opt.style ?? (pt && opt.mat !== 'glass' ? (opt.mat === 'metal' ? 'plain' : 'flush') : undefined), locked, ext: opt.ext, no: opt.no, parent: grp(G).g };
          if (opt.dbl) {
            const lw = (w - 0.04) / 2, a = doors.add({ hinge: atT(o0 + 0.02), dir, w: lw, ...D }), b = doors.add({ hinge: atT(o1 - 0.02), dir: neg, w: lw, ...D });
            a.pair = b; b.pair = a; if (pt && opt.mat !== 'glass') pt.ds = [a, b];
          } else { const dd = doors.add({ hinge: atT(opt.hinge ? o1 - 0.02 : o0 + 0.02), dir: opt.hinge ? neg : dir, w: w - 0.04, ...D }); if (pt && opt.mat !== 'glass' && opt.style !== 'vision' && opt.style !== 'window') pt.ds = [dd]; }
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
    // 큰 맵: 판을 구역대로 나눔 (윗면은 그 층, 아랫면은 아래층 천장). 구역 밖은 바깥 묶음
    const split = (q, f) => { let ps = [q]; const out = []; if (f >= 0) for (let i = 0; i < ZN.length && ps.length; i++) if (f >= ZN[i].f[0] && f <= ZN[i].f[1]) for (const r of ZN[i].r) { const nx = []; for (const p of ps) { const a = Math.max(p[0], r[0]), b = Math.min(p[1], r[1]), c = Math.max(p[2], r[2]), d = Math.min(p[3], r[3]); if (b - a > 0.01 && d - c > 0.01) { out.push([a, b, c, d, 'z' + i]); nx.push(...cutRects([p], [a, b, c, d])); } else nx.push(p); } ps = nx; } return [...out, ...ps.map(p => [...p, 'out'])]; };
    for (const [a, b, c, d] of rs) {
      if (ZN && gT === undefined && gB === undefined) {
        const f = FL0.findIndex(y => Math.abs(y - yTop) < 0.06), fb = fAt(yTop - 0.7);
        if (topM) for (const q of split([a, b, c, d], f)) inG(q[4], () => slab2(q[0], q[1], q[2], q[3], yTop - 0.04, yTop, topM));
        if (botM) for (const q of split([a, b, c, d], yTop - 0.7 < FL0[0] ? -1 : fb)) if (q[4] !== 'out') inG(q[4], () => slab2(q[0], q[1], q[2], q[3], yTop - 0.04 - botH, yTop - 0.04, botM));
        physics.addStaticBox((a + b) / 2, yTop - SLAB / 2, (c + d) / 2, (b - a) / 2, SLAB / 2, (d - c) / 2); continue;
      }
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
  const glowM = new Map(), glowFor = (c) => { if (!glowM.has(c)) glowM.set(c, { mat: new THREE.MeshBasicMaterial({ map: glowTexture(), color: new THREE.Color(c).multiplyScalar(0.34), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), u: 1, v: 1 }); return glowM.get(c); };
  const room = (name, f, a, b, c, d, o = {}) => {
    const src = [a, b, c, d], area0 = (b - a) * (d - c); [a, b, c, d] = mR(src); const area = (b - a) * (d - c);
    const r = { name, f, x0: a, x1: b, z0: c, z1: d, zone: ZN ? zoneAt(f, (a + b) / 2, (c + d) / 2) : -1, dark: o.lit ? false : rand() < Math.min(0.75, (o.dark ?? 0.35) * (/복도|로비/.test(name) ? 1 : 1.3)), src }; if (o.nook) r.nook = mR(o.nook); rooms.push(r);   // nook: 방에 딸린 칸 (길 지도에만 넣음)
    if (o.n && !ZN) o = { ...o, n: Math.min(5, Math.round(o.n * Math.sqrt(area / area0) + 0.15)), dist: (o.dist ?? 5.2) * Math.min(1.25, (area / area0) ** 0.25) };
    const yF = cfg.floors[f], cy = yF + (o.y ?? cfg.FH - SLAB) - 0.03, longX = b - a >= d - c, st = o.style || layout.lamp || 'panel';
    const cnt = o.n ?? Math.max(1, Math.min(3, Math.round((b - a) * (d - c) / 30)));
    const rows = o.rows || 1;   // 넓은 방: 여러 줄
    for (let k = 0; k < cnt * rows; k++) {
      const t = (k % cnt + 0.5) / cnt, u = (Math.floor(k / cnt) + 0.5) / rows, x = longX ? a + (b - a) * t : a + (b - a) * u, z = longX ? c + (d - c) * u : c + (d - c) * t, m = r.dark ? MT.lampOff : MT.lampOn;
      inG('f' + f, () => {
        if (st === 'panel') { box(x, cy + 0.005, z, 1.26, 0.05, 0.36, MT.white, false); box(x, cy - 0.024, z, 1.18, 0.014, 0.28, m, false); }
        else if (st === 'round') { put(MT.white, new THREE.CylinderGeometry(0.24, 0.24, 0.05, 20), x, cy + 0.005, z); put(m, new THREE.CylinderGeometry(0.2, 0.17, 0.07, 20), x, cy - 0.05, z); }
        else if (st === 'bay') { put(MT.rail, new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), x, cy + 0.75, z); put(MT.frame, new THREE.CylinderGeometry(0.1, 0.3, 0.24, 18, 1), x, cy + 0.12, z); put(m, new THREE.CylinderGeometry(0.27, 0.27, 0.02, 18), x, cy - 0.01, z); }
        else { put(MT.rail, new THREE.CylinderGeometry(0.03, 0.03, 0.07, 8), x, cy, z); put(m, new THREE.SphereGeometry(0.06, 10, 8), x, cy - 0.07, z); }
      });
      if (ZN && !r.dark && st !== 'bay') { const w = Math.min(6.4, (longX ? d - c : b - a) / rows * 0.98, (longX ? b - a : d - c) / cnt * 1.3); inG('f' + f, () => put(glowFor(o.color ?? layout.lampColor ?? 0xfff0d8), new THREE.PlaneGeometry(w, w).rotateX(Math.PI / 2), x, cy + 0.02, z)); }   // 큰 맵: 등 둘레 천장에 번진 빛
      if (!r.dark) lamps.push({ head: new THREE.Vector3(x, cy - 0.05, z), indoor: true, h: 2.6, color: o.color ?? layout.lampColor ?? 0xfff0d8, power: o.power ?? 0.42, dist: o.dist ?? 5.2, ty: yF, f, zone: ZN ? zoneAt(f, x, z) : -1, anim: o.anim });
    }
    return r;
  };
  const lamp = (x, y, z, o = {}) => lamps.push({ head: new THREE.Vector3(x, y, z), indoor: true, h: 2.6, power: 0.4, dist: 5, ty: y - 2.8, ...(ZN && !(o.zone >= 0) ? { zone: zoneAt(o.f ?? fAt(y - 1.5), x, z) } : {}), ...o });

  // ───── 가구: 'office/desk'(실사 묶음) · 'x:ochair'(만든 것) · 'o:tvT'(사무실 소품) ─────
  const tpl = new Map();
  const make = (id, o) => {
    const key = id + '|' + (o.s || 1) + '|' + (o.sy || '') + '|' + (o.args || '');
    if (!tpl.has(key)) {
      const g = id.startsWith('x:') ? X[id.slice(2)](...(o.args || [])) : id.startsWith('o:') ? OP[id.slice(2)](...(o.args || [])) : props.make(id, { s: o.s || 1, sy: o.sy ?? o.s ?? 1 })();
      tpl.set(key, g);
    }
    return [key, tpl.get(key)];
  };
  const later = [];   // 가구는 모아 두었다가 묶음을 지어 한꺼번에 놓음 (flushF)
  const Fq = (id, x, z, rot = 0, o = {}) => { later.push({ id, x, z, rot, o, G, yG }); };
  //   rot 0 = 앞이 +z · o: { y 바닥에서 높이, s 크기, c 충돌(기본 켬), args }
  const F = (id, x, z, rot = 0, o = {}) => {
    const [key, t] = make(id, o), y = yG + (o.y || 0);
    grp(gk(G, x, z)).inst.add(key, () => t, mat4(x, y, z, rot));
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
  let yardH = [];
  const yard = ({ holes, pave = [], far = [[-30, -60, 40, 18, 12], [20, -62, 36, 20, 14], [-62, -10, 18, 50, 11], [62, 0, 20, 60, 13], [-40, 62, 30, 16, 10], [34, 64, 34, 18, 12]], posts = [-30, -10, 10, 30], paveH = 0.12 }) => {
    const B = cfg.bound, gw = cfg.gate ?? 6, gx = cfg.gateX ?? 0; at('out');
    let rs = [[-B, B, -B, B]]; for (const h of holes) rs = cutRects(rs, h);
    for (const [a, b, c, d] of rs) slab2(a, b, c, d, -0.4, 0, MT.asphalt, true);
    for (const [a, b, c, d] of pave) slab2(a, b, c, d, 0, paveH, MT.pave, true);
    const H = 2.6;   // 담장: 콘크리트 판 + 갓돌 (남쪽에 차가 들어오는 입구)
    for (const [a, b, c, d] of [[-B, B, -B, -B + 0.3], [-B, -B + 0.3, -B, B], [B - 0.3, B, -B, B], [-B, gx - gw, B - 0.3, B], [gx + gw, B, B - 0.3, B]]) { slab2(a, b, c, d, 0, H, MT.conc, true); slab2(a - 0.05, b + 0.05, c - 0.05, d + 0.05, H, H + 0.08, MT.sill); }
    for (const s of [-1, 1]) { box(gx + s * gw, 1.5, B - 0.15, 0.6, 3, 0.6, MT.conc); box(gx + s * gw, 3.05, B - 0.15, 0.72, 0.1, 0.72, MT.sill, false); }
    physics.addStaticBox(gx, 3, B + 2, gw + 2, 3, 0.2);   // 입구 밖으로 못 나가게 (보이지 않는 벽)
    yardH = holes; if (!layout.town) for (const [x, z, w, d, h] of far) box(x, h / 2, z, w, h, d, MT.shed, false);
    if (X.slamp && layout.town) for (const x of posts) { F('x:slamp', x, B - 2.37, Math.PI / 2, { c: false }); coll(x, 3.5, B - 1, 0.1, 3.5, 0.1); box(x, 6.86, B - 3.75, 0.2, 0.05, 0.5, MT.lampOn, false); lamps.push({ head: new THREE.Vector3(x, 7.0, B - 3.8), h: 7.0, power: 0.8 }); }
    else for (const x of posts) { box(x, 3.6, B - 1, 0.14, 7.2, 0.14, MT.rail); box(x, 7.2, B - 1.7, 0.1, 0.08, 1.4, MT.rail, false); box(x, 7.17, B - 2.3, 0.2, 0.08, 0.5, MT.lampOn, false); lamps.push({ head: new THREE.Vector3(x, 7.2, B - 2.2), h: 7.2, power: 0.8 }); }
  };
  // 바깥 껍데기 띠 (층 띠 · 처마 · 받침): 네모 건물 둘레
  const band = (x0, x1, z0, z1, y, h, out, m) => {
    slab2(x0 - out, x1 + out, z1, z1 + out, y, y + h, m); slab2(x0 - out, x1 + out, z0 - out, z0, y, y + h, m); slab2(x0 - out, x0, z0, z1, y, y + h, m); slab2(x1, x1 + out, z0, z1, y, y + h, m);
  };
  const parapet = (x0, x1, z0, z1, y, h, m) => { roofs.push([x0, x1, z0, z1, y]); for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.2], [x0, x1, z1 - 0.2, z1], [x0, x0 + 0.2, z0, z1], [x1 - 0.2, x1, z0, z1]]) slab2(a, b, c, d, y, y + h, m, true); };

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
  // 사선을 끊는 칸막이 벽 (천장까지 · 끝에 마감재) — 넓은 방 · 주차장 · 바깥 복도용
  const screen = (f, ax, az, bx, bz, m, o = {}) => {
    const y = cfg.floors[f], h = o.h ?? cfg.FH - SLAB, th = o.th ?? 0.2, X = az === bz; wallM(ax, az, bx, bz, y, h, th, m, [], o.g ? { gN: o.g, gP: o.g, gm: o.g } : {}); if (o.trim === false) return;
    for (const [ex, ez] of [[ax, az], [bx, bz]]) inG(o.g || (ZN ? zKey(f, ex, ez) : 'f' + f), () => { for (const v of [-1, 1]) { const u = v * th / 2; if (X) box(mx(ex), y + h / 2, mz(ez) + u, 0.05, h, 0.05, MT.trim, false); else box(mx(ex) + u, y + h / 2, mz(ez), 0.05, h, 0.05, MT.trim, false); } });
  };
  const openings = [];
  // 큰 맵: 가구가 길을 끊은 곳을 찾아 그 가구만 뺌 (층마다 0.35m 칸 지도 → 떨어진 조각에서 큰 덩어리까지 가구를 가장 적게 지나는 길)
  const openPaths = () => {
    const K = 0.35, BR = 0.36, X0 = cfg.x0, Z0 = cfg.z0, nx = Math.ceil((cfg.x1 - X0) / K) + 1, nz = Math.ceil((cfg.z1 - Z0) / K) + 1, D4 = [1, -1, nx, -nx], gone = new Set();
    const paint = (x, z, hx, hz, yaw, fn) => {
      const cs = Math.cos(yaw), sn = Math.sin(yaw), ex = Math.abs(cs) * hx + Math.abs(sn) * hz + BR, ez = Math.abs(sn) * hx + Math.abs(cs) * hz + BR;
      for (let k = Math.max(0, Math.ceil((z - ez - Z0) / K)); k <= Math.min(nz - 1, Math.floor((z + ez - Z0) / K)); k++) for (let i = Math.max(0, Math.ceil((x - ex - X0) / K)); i <= Math.min(nx - 1, Math.floor((x + ex - X0) / K)); i++) {
        const dx = X0 + i * K - x, dz = Z0 + k * K - z, lx = Math.max(0, Math.abs(dx * cs - dz * sn) - hx), lz = Math.max(0, Math.abs(dx * sn + dz * cs) - hz); if (lx * lx + lz * lz < BR * BR) fn(i + k * nx);
      }
    };
    cfg.floors.forEach((y, f) => {
      const base = new Uint8Array(nx * nz), cnt = new Uint8Array(nx * nz), lab = new Int32Array(nx * nz);
      for (const r of rooms) if (r.f === f) for (let k = Math.max(0, Math.ceil((r.z0 - Z0) / K - 1e-6)); k <= Math.min(nz - 1, (r.z1 - Z0) / K + 1e-6); k++) for (let i = Math.max(0, Math.ceil((r.x0 - X0) / K - 1e-6)); i <= Math.min(nx - 1, (r.x1 - X0) / K + 1e-6); i++) base[i + k * nx] = 1;
      physics.world.forEachCollider(c => { if (c.parent() || c.shapeType() !== R.ShapeType.Cuboid) return; const h = c.halfExtents(), p = c.translation(), q = c.rotation(); if (p.y + h.y < y + 0.2 || p.y - h.y > y + 1.75) return; paint(p.x, p.z, h.x, h.z, 2 * Math.atan2(q.y, q.w), (n) => { base[n] = 0; }); });
      const door = new Uint8Array(nx * nz);
      for (const w of planW) if (Math.abs(w.y - y) < 0.1) { const h = w.az === w.bz; for (const [a, b, kind] of w.ops) if (kind !== 'win') for (let t = a + 0.2; t < b - 0.12; t += 0.12) for (let v = -0.5; v < 0.55; v += 0.17) { const i = Math.round(((h ? w.ax + t : w.ax + v) - X0) / K), k = Math.round(((h ? w.az + v : w.az + t) - Z0) / K); if (i >= 0 && k >= 0 && i < nx && k < nz) base[i + k * nx] = door[i + k * nx] = 1; } }
      const it = later.filter(p => p.G === 'f' + f && (p.o.c ?? true)).map(p => { const c = make(p.id, p.o)[1].userData.collider, b = p.o.y || 0; if (!c || b > 1.75 || b + c[1] * 2 < 0.2) return null; const L = []; paint(p.x, p.z, c[0], c[2], p.rot, (n) => { if (base[n] && !door[n]) L.push(n); }); return { p, c, L }; }).filter(Boolean);
      for (const q of it) if (q.p.id === 'x:column') { for (const n of q.L) base[n] = 0; q.L = []; }   // 기둥은 벽처럼: 안 뺌
      for (const q of it) for (const n of q.L) cnt[n]++;
      for (let tries = 0; tries < 60; tries++) {
        lab.fill(0); const size = [0]; let main = 0;
        for (let s = 0; s < lab.length; s++) if (base[s] && !cnt[s] && !lab[s]) { const id = size.length, st = [s]; lab[s] = id; let n = 0; while (st.length) { const a = st.pop(); n++; for (const d of D4) { const m = a + d; if (m >= 0 && m < lab.length && base[m] && !cnt[m] && !lab[m]) { lab[m] = id; st.push(m); } } } size.push(n); if (!main || n > size[main]) main = id; }
        const cut = size.findIndex((n, id) => id && id !== main && n >= 12); if (cut < 0) break;
        // 조각 → 큰 덩어리: 가구 칸만 값이 있는 최단 길 (0-1 너비 우선)
        const dist = new Int32Array(lab.length).fill(1e9), prev = new Int32Array(lab.length).fill(-1); let cur = [], nxt = [], hit = -1; for (let s = 0; s < lab.length; s++) if (lab[s] === cut) { dist[s] = 0; cur.push(s); }
        for (let g = 0; hit < 0 && cur.length; g++, cur = nxt, nxt = []) while (cur.length) { const a = cur.pop(); if (dist[a] !== g) continue; if (lab[a] === main) { hit = a; break; } for (const d of D4) { const m = a + d; if (m < 0 || m >= lab.length || !base[m]) continue; const v = g + (cnt[m] ? 1 : 0); if (v < dist[m]) { dist[m] = v; prev[m] = a; (cnt[m] ? nxt : cur).push(m); } } }
        if (hit < 0) { for (let s = 0; s < lab.length; s++) if (lab[s] === cut) base[s] = 0; continue; }   // 벽으로 막힌 칸 (화장실 칸 안쪽 등): 길과 상관없음
        const way = new Set(); for (let a = hit; a >= 0; a = prev[a]) if (cnt[a]) way.add(a);
        for (const q of it) if (!gone.has(q.p) && q.L.some(n => way.has(n))) { gone.add(q.p); for (const n of q.L) cnt[n]--; const cs = Math.cos(q.p.rot), sn = Math.sin(q.p.rot); for (const o of later) if (o.G === q.p.G && o !== q.p && (o.o.y || 0) > 0.25) { const dx = o.x - q.p.x, dz = o.z - q.p.z; if (Math.abs(dx * cs - dz * sn) < q.c[0] && Math.abs(dx * sn + dz * cs) < q.c[2]) gone.add(o); } }
      }
    });
    if (gone.size) { const keep = later.filter(p => !gone.has(p)); later.length = 0; later.push(...keep); }
    globalThis.__cut = [...gone].map(p => `${p.id}@${p.G} ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  };
  const exits = [];   // 지은 문 (바깥문 · 계단문 위에 빨간 EXIT 표지)
  const exitSigns = () => {
    const inR = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1, st = (x, z) => (cfg.stairs || []).some(S => x > S.x0 && x < S.x1 && z > Math.min(S.door, S.back) && z < Math.max(S.door, S.back));
    for (const e of exits) {
      if (e.glass) continue; const f = cfg.floors.findIndex(y => Math.abs(y - e.y) < 0.1); if (f < 0) continue;
      const at2 = (s) => [e.x + (e.alongX ? 0 : s * 0.5), e.z + (e.alongX ? s * 0.5 : 0)], room = (s) => rooms.some(r => r.f === f && inR(r, ...at2(s))), sA = st(...at2(-1)), sB = st(...at2(1));
      const s = e.ext ? (room(1) && !room(-1) ? 1 : room(-1) && !room(1) ? -1 : 0) : sA !== sB ? (sA ? 1 : -1) : 0; if (!s || !room(s)) continue;
      const q = s * (e.th / 2 + 0.03); G = 'f' + f; yG = e.y; F('x:exit', e.x + (e.alongX ? 0 : q), e.z + (e.alongX ? q : 0), e.alongX ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2, { y: Math.min(e.top + 0.26, 3.0), c: false });
    }
  };
  // 긴 복도: 양쪽 벽에서 엇갈려 나온 벽(ㄹ 자)으로 끝에서 끝까지 뚫린 사선을 끊음 → 13m 안팎마다 몸을 숨길 모서리
  //   문 · 창 · 갈림길 · 천장등을 피해 자리를 고름. 지나는 폭은 1.15m 이상 (길찾기 한 칸 + 몸)
  const jogs = () => {
    if (layout.jog === false) return;
    for (const r of rooms) {
      if (!/복도/.test(r.name) || /바깥/.test(r.name) || layout.noJog?.test(r.name)) continue;
      const ax = r.x1 - r.x0 >= r.z1 - r.z0, [t0, t1, s0, s1] = ax ? [r.x0, r.x1, r.z0, r.z1] : [r.z0, r.z1, r.x0, r.x1], L = t1 - t0, W = s1 - s0, y = cfg.floors[r.f]; if (L < 15 || W < 2.4 || W > 4.8) continue;
      const side = [s0, s1].map((s) => { const cov = [], op = []; for (const w of planW) { if (Math.abs(w.y - y) > 0.1 || (w.az === w.bz) !== ax || Math.abs((ax ? w.az : w.ax) - s) > 0.35) continue; const a = ax ? w.ax : w.az, b = ax ? w.bx : w.bz; cov.push([a, b, w]); for (const o of w.ops) op.push([a + o[0], a + o[1]]); } return { cov, op }; });
      const lt = lamps.filter(l => l.f === r.f && l.head.x > r.x0 && l.head.x < r.x1 && l.head.z > r.z0 && l.head.z < r.z1).map(l => ax ? l.head.x : l.head.z), lr = ax ? 0.85 : 0.45;
      const at1 = (t, q) => { const c = q.cov.find(e => e[0] < t - 0.25 && e[1] > t + 0.25); if (!c || t < t0 + 3 || t > t1 - 3 || lt.some(v => Math.abs(v - t) < lr)) return null; let g = 9; for (const [a, b] of q.op) g = Math.min(g, Math.max(a - t, t - b)); return g < 0.42 ? null : { w: c[2], cost: Math.max(0, 1.15 - g) * 1.6 }; };
      const n = Math.max(1, Math.ceil(L / 13.5) - 1), P = Math.min(W * 0.58, W - 1.17);
      for (let i = 0; i < n; i++) {
        const T = t0 + L * (i + 1) / (n + 1); let best = null;
        for (let t = T - 4.5; t <= T + 4.5; t += 0.15) for (const k of [0, 1]) for (const g of [1.5, 1.8, 2.2]) { const A = at1(t, side[k]), C = A && at1(t + g, side[1 - k]); if (!C) continue; const c = A.cost + C.cost + Math.abs(t + g / 2 - T) * 0.22 + (g - 1.5) * 0.3 + (k === i % 2 ? 0 : 0.1); if (!best || c < best.c) best = { c, t, k, g, A, C }; }
        if (!best) { console.warn('복도 벽 자리 없음', r.name, T.toFixed(1)); continue; }
        G = 'f' + r.f; yG = y;
        for (const [t, k, w] of [[best.t, best.k, best.A.w], [best.t + best.g, 1 - best.k, best.C.w]]) {
          const a = k ? s1 - P : s0, b = k ? s1 : s0 + P, m = w.m[k ? 0 : 1], d = w.dado && w.dado[k ? 0 : 1] ? [w.dado[k ? 0 : 1], w.dado[k ? 0 : 1], w.dado[2]] : null, e = k ? a : b, h = cfg.FH - SLAB;
          if (ax) wall(t, a, t, b, y, h, 0.2, [m, m], [], { dado: d }); else wall(a, t, b, t, y, h, 0.2, [m, m], [], { dado: d });
          inG(ZN ? zKey(r.f, ax ? t : (a + b) / 2, ax ? (a + b) / 2 : t) : G, () => { for (const v of [-1, 1]) { const u = t + v * 0.1; if (ax) box(u, y + h / 2, e, 0.05, h, 0.05, MT.trim, false); else box(e, y + h / 2, u, 0.05, h, 0.05, MT.trim, false); } });
        }
        // 그 자리의 살림은 치움 (벽에 걸린 것은 벽 자리만)
        const lo = best.t, hi = best.t + best.g; for (let j = later.length - 1; j >= 0; j--) { const p = later[j]; if (p.G !== 'f' + r.f || p.x < r.x0 - 0.1 || p.x > r.x1 + 0.1 || p.z < r.z0 - 0.1 || p.z > r.z1 + 0.1) continue; const v = ax ? p.x : p.z, c = (p.o.c ?? true) ? 1.0 : 0; if (c ? v > lo - c && v < hi + c : Math.min(Math.abs(v - lo), Math.abs(v - hi)) < 0.4) later.splice(j, 1); }
        jogN++;
      }
    }
  };
  let jogN = 0;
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
    jogs(); if (ZN) openPaths();
    const put1 = (p) => { G = p.G; yG = p.yG; F(p.id, p.x, p.z, p.rot, p.o); };
    later.forEach(put1);
    // 넓어진 방의 빈 자리: 문 · 다른 가구에서 떨어진 곳에 엄폐물 묶음 (판마다 같은 자리 = seed)
    if (layout.fill) for (const r of rooms) {
      const set = layout.fill(r); if (!set?.length) continue;
      const near = later.filter(p => p.r === r), y = cfg.floors[r.f], op = openings.filter(o => Math.abs(o[2] - y) < 0.1), placed = [], w = r.x1 - r.x0, d = r.z1 - r.z0;
      const want = ZN ? Math.min(7, Math.floor(w * d / 30)) : Math.min(4, Math.floor(w * d / 38));
      for (let k = 0; k < 60 && placed.length < want; k++) {
        const x = r.x0 + 1.5 + rand() * Math.max(0, w - 3), z = r.z0 + 1.5 + rand() * Math.max(0, d - 3), far = (list, m) => list.every(q => Math.hypot(q[0] - x, q[1] - z) > m);
        if (w < 5 || d < 5 || !far(near.map(p => [p.x, p.z]), 2.1) || !far(op, 2.6) || !far(placed, 3.2) || layout.fillOk && !layout.fillOk(r, x, z)) continue;
        placed.push([x, z]); const g = set[Math.floor(rand() * set.length)], a = Math.floor(rand() * 4) * Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a);
        for (const [id, ox, oz, rot = 0, o] of g) put1({ id, x: x + ox * cs + oz * sn, z: z - ox * sn + oz * cs, rot: a + rot, o, G: 'f' + r.f, yG: y });
      }
    }
  };
  const B = { THREE, escape, cfg: c0, MT, OP, X, props, physics, rand, lamps, signs, footprints, interactables, SLAB, WH: cfg.FH - SLAB, rooms,
    at, screen, box: boxM, slab2: slab2M, wall: wallM, slab: (y, rects, holes, ...r) => slab(y, rects.map(mR), holes?.map(mR), ...r),
    railing: (ax, ay, az, bx, by, bz, o) => railing(mx(ax), ay, mz(az), mx(bx), by, mz(bz), o), stairs: (S, ...r) => stairs(mS(S), ...r), straight: (o) => straight({ ...o, x: mx(o.x), z: mz(o.z) }),
    room, lamp: (x, y, z, o) => lamp(mx(x), y, mz(z), o), F: Fq, desk, boxes, yard: (o) => yard({ ...o, holes: o.holes.map(mR), pave: (o.pave || []).map(mR) }),
    band: (a, b, c, d, ...r) => band(...mR([a, b, c, d]), ...r), parapet: (a, b, c, d, ...r) => parapet(...mR([a, b, c, d]), ...r), get y() { return yG; }, boxRaw: box, coll, zoneAt, layout, roofs, palms };
  const out = layout.build(B) || {};
  flushF(); if (layout.exits !== false) exitSigns();
  for (const s of signs) { s.x = mx(s.x); s.z = mz(s.z); }
  for (const p of footprints) { const [a, b, c, d] = mR([p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2]); Object.assign(p, { x: (a + b) / 2, z: (c + d) / 2, w: b - a, d: d - c }); }
  for (const e of out.entries) if (!e.raw) Object.assign(e, { x: mx(e.x), z: mz(e.z), dx: mx(e.dx), dz: mz(e.dz) });
  for (const m of out.marks || []) if (!m.raw) Object.assign(m, { x0: mx(m.x0), x1: mx(m.x1), z0: mz(m.z0), z1: mz(m.z1) });

  // 담 너머 거리 · 건물 · 가로수
  const flora = layout.town ? await backdrop({ town: layout.town, cfg, props, group: (g, fn) => { const s = [G, yG]; G = g; yG = 0; fn(); [G, yG] = s; }, groupOf: (g) => grp(g).g, F, slab2, box, coll, MT, pbr: L.pbr, later, entries: out.entries, holes: yardH, seed, quality: settings.quality, planW, roofs, palms, lamps, marks: out.marks, gate: [cfg.gateX ?? 0, cfg.gate ?? 6] }) : null;

  for (const q of winP) { const r = rooms.find(r => r.zone === q.z), n = Math.sin(q.x * 12.9 + q.zz * 78.2 + q.y * 3.7) * 43758.5; G = 'w' + q.z; box(q.x, q.y, q.zz, q.w, q.h, q.d, !r || r.dark ? MT.winOff : n - Math.floor(n) < 0.5 ? MT.winLit : MT.winLit2, false); }
  // ───── 합치기 (묶음 · 재질마다 하나) ─────
  for (const [gn, { g, buckets, inst }] of groups) {
    for (const [mat, list] of buckets) {
      const geo = mergeGeometries(list.map(q => q.index ? q : q.toNonIndexed()), false); for (const x of list) x.dispose();
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = !mat.transparent && mat !== MT.lampOn.mat && mat !== MT.winLit.mat && mat !== MT.winLit2.mat; mesh.receiveShadow = true; mesh.userData.static = true;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix(); g.add(mesh);
    }
    inst.build(); g.updateMatrixWorld(true); if (gn[0] === 'y') g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  }
  doors.finish();

  // ───── 층 숨기기: 안에서는 지금 층 + 바깥 + 계단실만 (계단 · 트인 곳 가까이는 위아래 층도) / 바깥에서는 지상층 모두 ─────
  const inRect = (p, r, m = 0) => p.x > r[0] - m && p.x < r[1] + m && p.z > r[2] - m && p.z < r[3] + m;
  const floorOf = (y) => { let f = 0; for (let i = 1; i < nF; i++) if (y >= cfg.floors[i] - 0.6) f = i; return f; };
  const inside = (p) => p.y < cfg.roof && cfg.inner.some(r => inRect(p, r));
  const dry = cfg.dry ? (p) => p.y < cfg.roof && cfg.dry.some(r => inRect(p, r)) : inside;
  const openZ = [...(cfg.stairs || []).map(S => [S.x0 - 1.2, S.x1 + 1.2, Math.min(S.door, S.back) - 1.2, Math.max(S.door, S.back) + 1.2]), ...(cfg.open || [])];
  const shown = new Array(nF).fill(true);
  let skyV = true;
  const cull = (p) => {   // p = 눈 위치. 반환: 바뀌었는지
    const f = floorOf(p.y - 0.6), ins = inside(p), near = ins && openZ.some(r => inRect(p, r)); let ch = false;
    for (let i = 0; i < nF; i++) { const v = !ins ? i >= cfg.g : i === f || (near && Math.abs(i - f) <= 1); if (v !== shown[i]) { shown[i] = v; ch = true; const q = groups.get('f' + i); if (q) q.g.visible = v; } }
    const sky = !(ins && f < cfg.g); if (sky !== skyV) { skyV = sky; for (const [k, q] of groups) if (k[0] === 'y') q.g.visible = sky; }   // 지하에서는 바깥 풍경을 끔
    return ch;
  };

  // 큰 맵: 지금 구역에서 열린 문 · 창 · 통로로 이어진 구역만 (화면에 걸리는 구멍의 네모를 차례로 좁혀 감)
  let seenZ = null, reachZ = null, visAt = (p) => shown[floorOf(p.y + 0.2)], cullC = null;
  if (ZN) {
    const n = ZN.length, by = Array.from({ length: n + 1 }, () => []); for (const p of portals) { by[p.a + 1].push(p); by[p.b + 1].push(p); }   // 0 = 바깥
    seenZ = new Uint8Array(n + 1); reachZ = new Uint8Array(n + 1); const pm = new THREE.Matrix4(), v = new THREE.Vector4(), box = Array.from({ length: n + 1 }, () => [2, 2, -2, -2]); let old = '', oldR = '';
    const open = (p) => !p.ds || p.ds.some(d => d.broken || Math.abs(d.a) > 0.02);
    const visit = (k, q, dep, eye) => {
      const u = box[k]; if (seenZ[k] && q[0] >= u[0] && q[1] >= u[1] && q[2] <= u[2] && q[3] <= u[3]) return;
      seenZ[k] = 1; u[0] = Math.min(u[0], q[0]); u[1] = Math.min(u[1], q[1]); u[2] = Math.max(u[2], q[2]); u[3] = Math.max(u[3], q[3]); if (dep > 9) return;
      for (const p of by[k]) {
        if (!open(p)) continue; if (p.win && k === 0 && Math.abs(eye.x - p.x) + Math.abs(eye.z - p.z) > WIN_D) continue; const o = (p.a + 1 === k ? p.b : p.a) + 1; let a = 2, b = 2, c = -2, d = -2, near = false, front = 0;
        if (Math.abs(eye.x - p.x) < (p.alongX ? p.hw + 0.5 : 0.8) && Math.abs(eye.z - p.z) < (p.alongX ? 0.8 : p.hw + 0.5) && Math.abs(eye.y - p.y) < 2) near = true;
        else for (const w of p.p) { v.set(w.x, w.y, w.z, 1).applyMatrix4(pm); if (v.w < 0.06) { near = true; continue; } front++; const x = v.x / v.w, y = v.y / v.w; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
        if (near && !front && Math.hypot(eye.x - p.x, eye.z - p.z) > p.hw + 1.2) continue;   // 등 뒤
        if (near) { a = q[0]; b = q[1]; c = q[2]; d = q[3]; } else { a = Math.max(a, q[0]); b = Math.max(b, q[1]); c = Math.min(c, q[2]); d = Math.min(d, q[3]); if (a >= c || b >= d) continue; }
        visit(o, [a, b, c, d], dep + 1, eye);
      }
    };
    const homeZ = (p) => inside(p) ? zoneAt(floorOf(p.y - 0.6), p.x, p.z) + 1 : 0;
    cullC = (cam) => {
      const p = cam.position, h = homeZ(p); cam.updateMatrixWorld(); pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      seenZ.fill(0); for (const b of box) { b[0] = b[1] = 2; b[2] = b[3] = -2; } visit(h, [-1, -1, 1, 1], 0, p);
      // 고개를 돌려도 등이 깜빡이지 않게: 불은 보는 방향과 관계없이 문 두 개 안쪽까지
      reachZ.fill(0); let fr = [h]; reachZ[h] = 1; for (let k = 0; k < 2; k++) { const nx = []; for (const z of fr) for (const q of by[z]) if (open(q)) { const o = (q.a + 1 === z ? q.b : q.a) + 1; if (o && !reachZ[o]) { reachZ[o] = 1; nx.push(o); } } fr = nx; }
      const s = seenZ.join(''), r = reachZ.join(''); if (s === old && r === oldR) return false; const ch = r !== oldR || s !== old; old = s; oldR = r;
      for (const [k, q] of groups) { let vis = true; if (k[0] === 'z') vis = !!seenZ[+k.slice(1) + 1]; else if (k[0] === 'w') vis = !seenZ[+k.slice(1) + 1]; else if (k[0] === 'y') vis = !!seenZ[0]; else if (k[0] === 'b') { const [a, b] = k.slice(2).split('|'); vis = !!(seenZ[+a.slice(1) + 1] || seenZ[+b.slice(1) + 1]); } q.g.visible = vis; }
      return ch;
    };
    visAt = (p) => { const z = inside(p) ? zoneAt(floorOf(p.y + 0.2), p.x, p.z) + 1 : 0; return z === 0 || !!seenZ[z]; };
  }
  const lampOk = ZN ? (l) => !(l.zone >= 0) || !!reachZ[l.zone + 1] || !!seenZ[l.zone + 1] : (l) => l.f == null || shown[l.f];

  props.geo.clear();   // 합치고 남은 가구 원본 좌표 (수십 MB) 버리기
  return {
    spawn: { x: 0, y: 0, z: 30, yaw: 0 }, footprints, roads: [], interactables, dynamic: [], bound: cfg.bound, lamps, signs, ground: () => 0,
    raid: { id: info.id, info, cfg, rooms, doors, inside, floorOf, plan: planW, entries: out.entries, cull: (cam) => { flora?.update(cam.position); return cullC ? cullC(cam) : cull(cam.position); }, shown, visAt, lampOk, zones: ZN ? { list: ZN, portals, seen: seenZ, at: zoneAt } : null, tick: out.tick || null, host: out.host || null, marks: out.marks || [] },
    indoor: dry,
    // 적 병사 보관 자리 (배치 전: 담 안 구석)
    dummySpots: Array.from({ length: cfg.people?.sus[1] || 9 }, (_, i) => ({ p: [-cfg.bound + 3 + (i % 4) * 1.5, 0, -cfg.bound + 3 + Math.floor(i / 4) * 1.5], yaw: 0 })),
  };
}
