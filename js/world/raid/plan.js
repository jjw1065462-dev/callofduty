// 큰 급습 맵용: 방 목록 · 문 목록만 적으면 벽 · 바닥 · 천장 · 창 · 지붕 · 구역을 스스로 지음 (school · club · desert · plaza)
//   방: [이름, 층, x0, x1, z0, z1, { w 벽, fl 바닥, ce 천장, up 위로 트인 층 수, g 같은 묶음끼리는 벽 없음, out 바깥벽, win 창, dado [재질, 높이], n · rows · dark · power … 등 }]
//   문: [층, x, z, { w 너비, k 'door'|'gap'|'win', dbl, mat, ext, lock, h … }] — 가장 가까운 벽에 붙음
//   방 하나가 구역 하나 (같은 g 는 한 구역) · 계단실은 모든 층을 잇는 구역 하나 → 열린 문틈으로 보이는 방만 그림
const EXT = 0.3, INT = 0.14, SLAB = 0.25, E = 0.02, PI = Math.PI;

export const cellsOf = (list) => list.map(([name, f, x0, x1, z0, z1, o = {}]) => ({ name, f, x0, x1, z0, z1, o, up: o.up || 0 }));
const sRect = (S) => [S.x0, S.x1, Math.min(S.door, S.back), Math.max(S.door, S.back)];
export function zonesOf(cells, stairs, top) {
  const Z = stairs.map(S => ({ f: [S.f0 ?? 0, S.f1 ?? top], r: [sRect(S)] })), by = new Map();
  for (const c of cells) {
    const k = c.o.g ? c.o.g + ':' + c.f : null, r = [c.x0, c.x1, c.z0, c.z1]; if (k && by.has(k)) { const z = by.get(k); z.r.push(r); z.f[1] = Math.max(z.f[1], c.f + c.up); continue; }
    const z = { f: [c.f, c.f + c.up], r: [r], name: c.name }; Z.push(z); if (k) by.set(k, z);
  }
  return Z;
}
// cfg 한 벌: 넓이 · 안쪽 네모 · 구역을 방 목록에서
export function cfgOf(cells, stairs, o) {
  const b = (k, f) => f(...cells.map(c => c[k])), top = o.floors.length - 1;
  return { FH: 3.4, roof: o.floors[top] + 3.4, stairs, x0: b('x0', Math.min), x1: b('x1', Math.max), z0: b('z0', Math.min), z1: b('z1', Math.max), inner: [...cells.map(c => [c.x0, c.x1, c.z0, c.z1]), ...stairs.map(sRect)], zones: zonesOf(cells, stairs, top), ...o };
}

// T: { cells, stairs, doors, sides: { w, fl, ce, out }, win: 기본 창, wall 층마다 바깥벽 fn(f) }
export function build(B, T) {
  const { MT, cfg, wall, slab2, box, at, rand, physics } = B, F = cfg.floors, nF = F.length, FH = cfg.FH, { cells, stairs = [] } = T;
  const SC = stairs.map(S => { const r = sRect(S); return { st: S, name: '계단', f: S.f0 ?? 0, up: (S.f1 ?? nF - 1) - (S.f0 ?? 0), x0: r[0], x1: r[1], z0: r[2], z1: r[3], o: { w: 'stW', win: 0, ...(S.o || {}) } }; }), all = [...SC, ...cells];
  const M = (k, d) => (typeof k === 'string' ? MT[k] : k) || MT[d], lvl = (f) => all.filter(c => f >= c.f && f <= c.f + c.up);
  const topY = (f) => f >= nF ? cfg.roof : F[f];
  const doors = T.doors.map(([f, x, z, o = {}]) => ({ f, x, z, o, used: false })), ops = [];   // ops: 지은 구멍 (가구가 문을 막지 않게)

  // ───── 벽: 층마다 방 모서리 줄을 훑어, 양쪽 방이 다른 곳에만 세움 ─────
  for (let f = 0; f < nF; f++) {
    const L = lvl(f); if (!L.length) continue; at(f);
    const cell = (x, z) => L.find(c => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) || null;
    const same = (a, b) => a === b || (a && b && a.o.g && a.o.g === b.o.g);
    const segs = [];   // { ax: 'x'|'z' 벽이 뻗는 방향, s 줄 자리, a, b, n, p }
    for (const dir of ['x', 'z']) {
      const [s0, s1, t0, t1] = dir === 'x' ? ['z0', 'z1', 'x0', 'x1'] : ['x0', 'x1', 'z0', 'z1'];
      const lines = [...new Set(L.flatMap(c => [c[s0], c[s1]]))];
      for (const s of lines) {
        const cut = [...new Set(L.filter(c => c[s0] <= s + 1e-6 && c[s1] >= s - 1e-6).flatMap(c => [c[t0], c[t1]]))].sort((a, b) => a - b); let last = null;
        for (let i = 1; i < cut.length; i++) {
          const a = cut[i - 1], b = cut[i], m = (a + b) / 2; if (b - a < 0.01) continue;
          const n = dir === 'x' ? cell(m, s - E) : cell(s - E, m), p = dir === 'x' ? cell(m, s + E) : cell(s + E, m);
          if (same(n, p)) { last = null; continue; }
          const ext = !n || !p, hi = ext || (n && f < n.f + n.up && !n.st) || (p && f < p.f + p.up && !p.st) || (n?.st || p?.st), key = [ext, hi ? 1 : 0, n ? n.o.w || 'w' : 'out', p ? p.o.w || 'w' : 'out', n?.o.dado, p?.o.dado, n?.o.out, p?.o.out].join('|');
          if (last && last.key === key && Math.abs(last.b - a) < 1e-6) { last.b = b; last.cs.push([a, b, n, p]); } else { last = { dir, s, a, b, ext, hi, key, n, p, cs: [[a, b, n, p]] }; segs.push(last); }
        }
      }
    }
    // 모서리: x 방향 벽이 모서리를 덮고 z 방향 벽은 그만큼 물러남
    const X = segs.filter(q => q.dir === 'x'), Zs = segs.filter(q => q.dir === 'z');
    const hitX = (x, z) => X.find(q => Math.abs(q.s - z) < 0.01 && x > q.a - 0.01 && x < q.b + 0.01), hitZ = (x, z) => Zs.find(q => Math.abs(q.s - x) < 0.01 && z > q.a - 0.01 && z < q.b + 0.01);
    for (const q of Zs) { const th = (h) => (h.ext ? EXT : INT) / 2, u = hitX(q.s, q.a), v = hitX(q.s, q.b); q.a0 = q.a + (u ? th(u) : 0); q.b0 = q.b - (v ? th(v) : 0); }
    for (const q of X) { const on = (x) => X.some(o => o !== q && Math.abs(o.s - q.s) < 0.01 && (Math.abs(o.a - x) < 0.01 || Math.abs(o.b - x) < 0.01)), u = hitZ(q.a, q.s), v = hitZ(q.b, q.s); q.a0 = q.a - (u && !on(q.a) ? (u.ext ? EXT : INT) / 2 : 0); q.b0 = q.b + (v && !on(q.b) ? (v.ext ? EXT : INT) / 2 : 0); }
    for (const q of segs) {
      const x = q.dir === 'x', th = q.ext ? EXT : INT, list = [];
      for (const d of doors) {
        const t = x ? d.x : d.z, s = x ? d.z : d.x; if (d.f !== f || d.used || Math.abs(s - q.s) > 0.12 || t < q.a + 0.3 || t > q.b - 0.3) continue;
        const o = d.o, w = o.w || (o.dbl ? 1.8 : 0.95), k = o.k || 'door'; d.used = true; list.push([t - w / 2 - q.a0, t + w / 2 - q.a0, k, { mat: 'wood', ...o }]); if (k !== 'win') ops.push({ f, x: d.x, z: d.z, r: w / 2 + 0.55, dir: q.dir, ext: q.ext });
      }
      // 창: 바깥벽에 방마다 고르게 (문 옆은 비움)
      if (q.ext) for (const [a, b, n, p] of q.cs) {
        const c = n || p, W = c.o.win === 0 ? null : { w: 1.7, every: 3.1, shut: 0.55, sill: 1.0, head: 2.35, ...T.win, ...(c.o.win || {}) }; if (!W || (W.f != null && W.f !== f - c.f) || (W.side && !W.side.includes(x ? (n ? 'S' : 'N') : (n ? 'E' : 'W')))) continue;
        const len = b - a, k = Math.max(len > W.w + 1.2 ? 1 : 0, Math.floor((len - 0.6) / W.every));
        for (let i = 0; i < k; i++) { const t = a + (i + 0.5) / k * len; if (list.some(l => t + W.w / 2 + 0.35 > l[0] + q.a0 && t - W.w / 2 - 0.35 < l[1] + q.a0)) continue; list.push([t - W.w / 2 - q.a0, t + W.w / 2 - q.a0, 'win', { sill: W.sill, head: W.head, bars: W.bars ? (n ? 1 : -1) * W.bars : 0, shut: rand() < W.shut }]); }
      }
      const mat = (c, o) => c ? M(c.o.w, 'w') : M(o?.o.out, 'out'), h = q.hi ? FH + (q.ext && !L.some(c => c === (q.n || q.p) && f < c.f + c.up) && roofed(q, f) ? 0.55 : 0) : FH - SLAB;
      const da = (c) => c?.o.dado, D = da(q.n) || da(q.p), dado = D ? [da(q.n) ? M(da(q.n)[0]) : null, da(q.p) ? M(da(q.p)[0]) : null, D[1]] : null;
      wall(x ? q.a0 : q.s, x ? q.s : q.a0, x ? q.b0 : q.s, x ? q.s : q.b0, F[f], h, th, [mat(q.n, q.p), mat(q.p, q.n)], list, { dado });
      if (q.ext && T.band !== 0 && F[f] >= -0.1) { const y = F[f] + FH - 0.2, s = q.n ? 1 : -1, l = q.b0 - q.a0, m = (q.a0 + q.b0) / 2, o = q.s + s * (EXT / 2 + 0.03); at('out'); if (x) box(m, y + 0.1, o, l, 0.2, 0.06, MT.sill, false); else box(o, y + 0.1, m, 0.06, 0.2, l, MT.sill, false); at(f); }
    }
  }
  function roofed(q, f) { const c = q.n || q.p; return f === c.f + c.up && !all.some(o => o.f === f + 1 && o.x0 < c.x1 - E && o.x1 > c.x0 + E && o.z0 < c.z1 - E && o.z1 > c.z0 + E); }
  for (const d of doors) if (!d.used) { console.error('벽을 못 찾은 문', d.f, d.x, d.z, JSON.stringify(d.o)); (globalThis.__planErr ||= []).push([d.f, d.x, d.z]); }

  // ───── 바닥 · 천장 · 지붕 ─────
  const cut = (rs, h) => rs.flatMap(([a, b, c, d]) => { if (h.x0 >= b - E || h.x1 <= a + E || h.z0 >= d - E || h.z1 <= c + E) return [[a, b, c, d]]; const x0 = Math.max(a, h.x0), x1 = Math.min(b, h.x1); return [[a, x0, c, d], [x1, b, c, d], [x0, x1, c, h.z0], [x0, x1, h.z1, d]].filter(q => q[1] - q[0] > 0.01 && q[3] - q[2] > 0.01); });
  for (const c of all) {
    const S = c.st, y = F[c.f], t = c.f + c.up, yc = topY(t + 1); at(c.f);
    const flo = (f, a, b, z0, z1) => { slab2(a, b, z0, z1, F[f] - 0.04, F[f], M(c.o.fl, S ? 'step' : 'fl')); physics.addStaticBox((a + b) / 2, F[f] - SLAB / 2, (z0 + z1) / 2, (b - a) / 2, SLAB / 2, (z1 - z0) / 2); };
    flo(c.f, c.x0, c.x1, c.z0, c.z1);
    if (S) for (let f = c.f + 1; f <= t; f++) { at(f); flo(f, c.x0, c.x1, Math.min(S.door, S.run), Math.max(S.door, S.run)); slab2(c.x0, c.x1, Math.min(S.door, S.run), Math.max(S.door, S.run), F[f] - SLAB, F[f] - 0.04, MT.slabC); }
    at(t); slab2(c.x0, c.x1, c.z0, c.z1, yc - SLAB, yc - 0.045, M(c.o.ce, S ? 'slabC' : 'ce'));
    // 지붕: 위에 방이 없는 자리
    let rs = [[c.x0, c.x1, c.z0, c.z1]]; for (const o of all) if (o.f <= t + 1 && o.f + o.up >= t + 1 && t + 1 < nF) rs = cut(rs, o);
    for (const [a, b, z0, z1] of rs) { at('out'); slab2(a, b, z0, z1, yc - 0.045, yc, MT.roofTop); B.roofs.push([a, b, z0, z1, yc]); physics.addStaticBox((a + b) / 2, yc - SLAB / 2, (z0 + z1) / 2, (b - a) / 2, SLAB / 2, (z1 - z0) / 2); }
  }
  // ───── 계단실 ─────
  for (const S of stairs) {
    const f0 = S.f0 ?? 0, f1 = S.f1 ?? nF - 1, cx = (S.x0 + S.x1) / 2, y0 = F[f0], y1 = F[f1]; at(f0);
    for (let f = f0; f < f1; f++) { at(f); B.stairs(S, F[f], FH); }
    at(f1); B.railing(S.x0 + 0.08, y1, S.run, cx - 0.1, y1, S.run); at(f0);
    box(cx, (y0 + y1 + 1) / 2, (S.land + S.run) / 2, 0.2, y1 + 1 - y0, Math.abs(S.run - S.land), MT.stW);   // 가운데 칸막이 벽
    for (let f = f0; f <= f1; f++) B.lamp(cx, F[f] + FH - SLAB - 0.08, (S.door + S.run) / 2, { color: 0xe8f0ff, power: 0.34, ty: F[f], f });
  }
  // ───── 방 · 등 ─────
  const wide = (c) => { const n = (c.o.n ?? 2) * (c.o.rows || 1), k = Math.min(1.45, Math.max(1, Math.sqrt((c.x1 - c.x0) * (c.z1 - c.z0) / n / 24))); return c.up ? {} : { dist: (c.o.dist ?? 5.2) * k, power: (c.o.power ?? 0.42) * k * k }; };   // 등 하나가 맡은 넓이만큼 더 멀리 · 세게
  for (const c of cells) { const r = B.room(c.name, c.f, c.x0, c.x1, c.z0, c.z1, { ...(c.up ? { y: FH * (c.up + 1) - SLAB, dist: 11, power: 0.9 } : {}), ...T.lamp, ...c.o, ...wide(c) }); c.room = r; if (c.up) r.up = c.up; }

  // ───── 가구 놓기: 문 앞을 막는 것은 빼고 놓음 ─────
  const clear = (f, x, z, r = 0.3) => ops.every(o => o.f !== f || Math.hypot(o.x - x, o.z - z) > o.r + r);
  const put = (f, id, x, z, rot = 0, o = {}) => { at(f); if (!o.wall && !clear(f, x, z, o.r ?? 0.3)) return false; B.F(id, x, z, rot, o); return true; };
  const get = (n, f = null) => { const c = cells.find(c => c.name === n && (f == null || c.f === f)); if (!c) console.error('없는 방', n, f); return c; };
  // 벽을 따라 줄지어: side 'N'(-z 벽) 'S' 'W' 'E' · 앞이 방 안쪽을 봄. a ~ b: 벽을 따라가는 구간 (방 모서리에서 m)
  const along = (c, side, id, { a = 0.6, b = 0.6, step = 1.3, n = 99, off = 0.45, y = 0, flip = 0, ...o } = {}) => {
    const h = side === 'N' || side === 'S', s0 = (h ? c.x0 : c.z0) + a, s1 = (h ? c.x1 : c.z1) - b; let k = 0;
    for (let s = s0; s <= s1 + 1e-6 && k < n; s += step) { const e = side === 'N' ? c.z0 + off : side === 'S' ? c.z1 - off : side === 'W' ? c.x0 + off : c.x1 - off, x = h ? s : e, z = h ? e : s, rot = { N: 0, S: PI, W: PI / 2, E: -PI / 2 }[side] + flip; if (put(c.f, typeof id === 'function' ? id(k) : id, x, z, rot, { y, ...o })) k++; }
    return k;
  };
  // 벽에 거는 것 (충돌 없음): t = 벽을 따라 0 ~ 1
  const extW = (f, x, z) => !lvl(f).some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1);   // 벽 너머가 바깥 = 두꺼운 바깥벽
  const hang = (c, side, id, t = 0.5, y = 0, o = {}) => { const h = side === 'N' || side === 'S', a = h ? c.x0 : c.z0, b = h ? c.x1 : c.z1, wl = { N: c.z0, S: c.z1, W: c.x0, E: c.x1 }[side], hw = o.hw ?? 0.6; let s = a + (b - a) * t;
    const q0 = wl + (side === 'N' || side === 'W' ? -0.4 : 0.4), w = (o.off ?? 0.09) + (extW(c.f, h ? s : q0, h ? q0 : s) ? (EXT - INT) / 2 : 0);
    if (y < 2.05) { const ok = (v) => v > a + hw && v < b - hw && ops.every(p => p.f !== c.f || (p.dir === 'x') !== h || Math.abs((h ? p.z : p.x) - wl) > 0.2 || Math.abs((h ? p.x : p.z) - v) > p.r - 0.4 + hw); for (let k = 0; k < 30 && !ok(s); k++) s = a + (b - a) * t + (k % 2 ? -1 : 1) * Math.ceil((k + 1) / 2) * 0.35; if (!ok(s)) return false; }   // 문을 가리지 않는 자리로 옮김
    return put(c.f, id, h ? s : side === 'W' ? c.x0 + w : c.x1 - w, h ? (side === 'N' ? c.z0 + w : c.z1 - w) : s, { N: 0, S: PI, W: PI / 2, E: -PI / 2 }[side], { y, c: false, wall: true, ...o }); };
  // 격자: 방 안쪽에 nx × nz 자리
  const grid = (c, nx, nz, m, fn) => { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) fn(c.x0 + m[0] + (c.x1 - c.x0 - m[0] - m[1]) * (nx > 1 ? i / (nx - 1) : 0.5), c.z0 + m[2] + (c.z1 - c.z0 - m[2] - m[3]) * (nz > 1 ? k / (nz - 1) : 0.5), i, k); };
  const desk = (f, x, z, rot, o) => { at(f); if (clear(f, x, z, 0.75)) B.desk(x, z, rot, o); };
  // 화장실: 칸막이 + 변기 한 줄 · 맞은편 세면대
  const toilet = (c, side, men) => { const h = side === 'N' || side === 'S', len = (h ? c.x1 - c.x0 : c.z1 - c.z0), n = Math.floor((len - 0.4) / 1.05), e = side === 'N' ? c.z0 : side === 'S' ? c.z1 : side === 'W' ? c.x0 : c.x1, s = side === 'N' || side === 'W' ? 1 : -1, a0 = (h ? c.x0 : c.z0) + 0.2; at(c.f);
    for (let i = 0; i <= n; i++) { const t = a0 + i * 1.05, y = F[c.f] + 1.02, q = e + s * 0.82; if (h) box(t, y, q, 0.035, 1.8, 1.5, MT.part || MT.white); else box(q, y, t, 1.5, 1.8, 0.035, MT.part || MT.white); if (i < n) { const x = h ? t + 0.525 : e + s * 0.5, z = h ? e + s * 0.5 : t + 0.525; B.F('x:toilet', x, z, { N: 0, S: PI, W: PI / 2, E: -PI / 2 }[side]); const dx = 0.62, ww = [t + 0.05 + dx / 2, e + s * 1.57]; if (rand() < 0.7) { if (h) box(ww[0], y, ww[1], dx, 1.7, 0.03, MT.part || MT.white); else box(ww[1], y, ww[0], 0.03, 1.7, dx, MT.part || MT.white); } } }
    const op = { N: 'S', S: 'N', W: 'E', E: 'W' }[side]; along(c, op, 'x:basin', { a: 0.6, b: 0.4, step: 0.95, n: 2, off: 0.3 }); if (men) along(c, { N: 'W', S: 'E', W: 'N', E: 'S' }[side], 'x:urinal', { a: 1.9, b: 1.0, step: 0.85, n: 3, off: 0.2 }); };
  // 바깥 철계단: side 'E' | 'W' (벽에서 곧장 멀어지며 내려감, dz 만큼 비켜서) · 'N' | 'S' (벽을 따라 d 쪽으로 내려감)
  const fire = ({ f, side, x, z, d = 1, dz = 2.7, id = 'fire', name = '비상계단', desc, w = 1.4 }) => {
    const y = F[f], run = 0.3, n = Math.round(y / 0.172), D = 1.6; at('out');
    if (side === 'E' || side === 'W') {
      const s = side === 'E' ? 1 : -1, X = x + s * 0.13, Zs = z + dz, sg = Math.sign(dz), a = z - sg * 0.85, b = Zs + sg * w / 2, X1 = X + s * D;
      slab2(Math.min(X, X1), Math.max(X, X1), Math.min(a, b), Math.max(a, b), y - 0.14, y, MT.step, true);
      for (const q of [a + sg * 0.1, b - sg * 0.1]) { box(X1 - s * 0.1, (y - 0.14) / 2, q, 0.1, y - 0.14, 0.1, MT.rail); box(X + s * 0.1, (y - 0.14) / 2, q, 0.1, y - 0.14, 0.1, MT.rail, false); }
      B.railing(X, y, a, X1, y, a, { every: 0.5 }); B.railing(X, y, b, X1, y, b, { every: 0.5 }); B.railing(X1, y, a, X1, y, Zs - sg * w / 2, { every: 0.5 });
      const foot = X1 + s * n * run; B.straight({ x: foot, z: Zs, w, dir: -s, y1: y, run }); B.lamp(X + s * 0.6, y + 2.5, z, { power: 0.32, dist: 6.5, ty: y, color: 0xffd9a8 });
      return { entry: { raw: true, id, name, x: foot + s * 1.3, z: Zs, yaw: s * PI / 2, dx: X1, dz: Zs, door: [x, z, y], up: f, desc }, mark: { raw: true, f: -1, x0: Math.min(X, foot), x1: Math.max(X, foot), z0: Zs - w / 2, z1: Zs + w / 2, up: -s } };
    }
    const s = side === 'S' ? 1 : -1, Z = z + s * 0.13, Z1 = Z + s * w, a = x - d * 0.95, b = x + d * 0.95, Zc = (Z + Z1) / 2;
    slab2(Math.min(a, b), Math.max(a, b), Math.min(Z, Z1), Math.max(Z, Z1), y - 0.14, y, MT.step, true); box(a + d * 0.1, (y - 0.14) / 2, Z1 - s * 0.1, 0.1, y - 0.14, 0.1, MT.rail); box(b - d * 0.1, (y - 0.14) / 2, Z1 - s * 0.1, 0.1, y - 0.14, 0.1, MT.rail);
    B.railing(a, y, Z, a, y, Z1, { every: 0.5 }); B.railing(Math.min(a, b), y, Z1, Math.max(a, b), y, Z1, { every: 0.5 }); const foot = b + d * n * run; B.straight({ x: foot, z: Zc, w, dir: -d, y1: y, run, rails: s > 0 ? [0, 1] : [1, 0] }); B.lamp(x, y + 2.5, Z + s * 0.6, { power: 0.32, dist: 6.5, ty: y, color: 0xffd9a8 });
    return { entry: { raw: true, id, name, x: foot + d * 1.3, z: Zc, yaw: d * PI / 2, dx: b, dz: Zc, door: [x, z, y], up: f, desc }, mark: { raw: true, f: -1, x0: Math.min(b, foot), x1: Math.max(b, foot), z0: Math.min(Z, Z1), z1: Math.max(Z, Z1), up: -d } };
  };
  // 문 위 처마 + 등
  const porch = (x, z, side, w = 2.6, y = 3.0) => { at('out'); const h = side === 'N' || side === 'S', s = side === 'S' || side === 'E' ? 1 : -1; if (h) box(x, y, z + s * 0.75, w, 0.12, 1.2, MT.rail, false); else box(x + s * 0.75, y, z, 1.2, 0.12, w, MT.rail, false); B.lamp(h ? x : x + s, y - 0.1, h ? z + s : z, { h: 3, power: 0.5, dist: 9, ty: 0, zone: -1 }); };
  return { cells, get, put, clear, ops, all, along, hang, grid, desk, toilet, fire, porch };
}
