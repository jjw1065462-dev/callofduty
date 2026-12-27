// 보스가 지나가며 부수는 배경: 건물은 통째로 주저앉고 · 차와 소품은 날아가고 · 나무는 쓰러짐
//   배경은 재질별로 합쳐진 큰 메시라, 합칠 때 적어 둔 조각 목록(geometry.userData.parts)에서 그 자리 조각만 골라 뺌
//   같은 자리 · 같은 순서로 부르면 모든 기기에서 똑같이 부서짐 (멀티: 방장이 자리만 보냄 · 이어하기: 자리 목록만 저장)
import * as THREE from 'three';
import { R } from '../physics.js';
import { LITE } from '../settings.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = THREE.Matrix4, Q = THREE.Quaternion, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), UP = V(0, 1, 0);
const _m = new M4(), _q = new Q(), _p = V(), _s = V(), GREY = [0xb8b2a8, 0xc4bdb0, 0xa19c94, 0x948f87, 0xb09c8a];
const rand = (s) => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;   // 같은 번호 → 같은 자리 (충돌이 있는 큰 덩어리용)

// 색인 배열의 한 구간을 0 으로 = 그 삼각형들이 사라짐. CPU 사본을 버린 기기에서는 0 만 담긴 배열을 잠깐 붙여 그 구간만 올림
let ZERO = null;
function zero(at, ranges, big) {
  if (!at.array) { const n = at.count * at.itemSize, T = big; if (!ZERO || ZERO.byteLength < n * 4) ZERO = new ArrayBuffer(n * 4); at.array = new T(ZERO, 0, n); at._z = 1; }
  for (const [s, n] of ranges) { if (!at._z) at.array.fill(0, s, s + n); at.addUpdateRange(s, n); }
  at.needsUpdate = true;
}

export class Wreck {
  // o: { scene, physics, level, effects, audio, player, camera, ground, hurt(dmg, from), items(), keep: [[x, z, r]…] }
  constructor(o) { this.o = o; this.log = []; this.act = []; this.dead = new Set(); this.ready = false; }
  // 맵을 막 지은 상태에서 한 번: 움직이지 않는 충돌체 · 합쳐진 메시 · 낱개로 놓인 것 목록
  scan() {
    const { scene, physics, level } = this.o; this.ready = true;
    this.cols = []; physics.world.colliders.forEach(c => { if (c.parent()) return; const t = c.shapeType(), cy = t === R.ShapeType.Cylinder; if (t !== R.ShapeType.Cuboid && !cy) return; const p = c.translation(), h = cy ? null : c.halfExtents(); this.cols.push({ c, x: p.x, y: p.y, z: p.z, r: cy ? c.radius() : Math.hypot(h.x, h.z), ry: cy ? c.halfHeight() : h.y, cy }); });
    this.mesh = []; this.loose = []; scene.updateMatrixWorld(true);
    const visit = (o) => {
      if (o.userData.dyn && !o.userData.mover) return;
      if (o.isLineSegments && o.userData.spans) { this.mesh.push({ o, spans: o.userData.spans }); return; }
      if (o.isMesh && o.geometry?.userData.parts) { const s = o.geometry.boundingSphere; this.mesh.push({ o, P: o.geometry.userData.parts, x: s.center.x, z: s.center.z, r: s.radius, T: o.geometry.index.array?.constructor || (o.geometry.attributes.position.count > 65535 ? Uint32Array : Uint16Array) }); return; }
      if (o.isInstancedMesh || o.userData.noCull) return;
      if (o.isMesh && !o.isSkinnedMesh || o.userData.mover) { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(V()), r = b.getSize(V()).length() / 2; if (r < 14 && r > 0) this.loose.push({ o, x: c.x, y: c.y, z: c.z, r }); return; }
      for (const k of o.children) visit(k);
    };
    for (const k of scene.children) visit(k);
    this.fp = level.footprints.map((f, i) => ({ i, f, x: f.x, z: f.z, c: Math.cos(f.rot || 0), s: Math.sin(f.rot || 0), hw: f.w / 2, hd: f.d / 2, keep: !!f.keep }));
  }
  // 발자국 기준 거리: 0 이하면 안쪽
  din(F, x, z) { const dx = x - F.x, dz = z - F.z, lx = Math.abs(dx * F.c - dz * F.s) - F.hw, lz = Math.abs(dx * F.s + dz * F.c) - F.hd; return lx > 0 && lz > 0 ? Math.hypot(lx, lz) : Math.max(lx, lz); }
  kept(x, z, r) { for (const [a, b, q] of this.o.keep()) if (Math.hypot(a - x, b - z) < q + r) return true; return false; }

  // (x, z) 둘레 r 안을 부숨. (fx, fz): 미는 방향. 돌려주는 값: 부서진 것의 크기 (0 이면 아무것도 없음)
  smash(x, z, r, fx = 0, fz = 1, quiet = false) {
    if (!this.ready) return 0; const jobs = [], big = [];
    for (const F of this.fp) {
      if (F.dead || F.keep || Math.abs(F.x - x) > 40 || Math.abs(F.z - z) > 40 || this.din(F, x, z) > r) continue;
      if (this.kept(F.x, F.z, Math.min(F.hw, F.hd))) continue; big.push(F);
    }
    for (const F of big) { F.dead = true; F.f.c = '#4b4136'; }   // 지도: 무너진 자리는 어두운 흙빛
    for (const F of big) jobs.push(this.take((px, pz, pr, py = 0) => { const d = this.din(F, px, pz); if (d > 2.4) return false; const M = Math.max(F.hw, F.hd), hi = py > this.o.ground(F.x, F.z) + 1.8; if (d <= 0.7 && pr < M * 1.7 + 3) return true; return (pr < 5 && d <= 1.7 || hi && pr < M * 1.3 + 2) && !this.fp.some(G => G !== F && !G.dead && Math.abs(G.x - px) < 34 && this.din(G, px, pz) < 0.5); }, F, F.x, F.z));
    // 발자국이 없는 작은 것: 상자 · 모래주머니 · 가로등 · 울타리 · 전신주
    const free = (px, pz) => !this.fp.some(G => !G.dead && Math.abs(G.x - px) < 34 && Math.abs(G.z - pz) < 34 && this.din(G, px, pz) < 0.9) && !this.kept(px, pz, 0);
    jobs.push(this.take((px, pz, pr) => pr < 5.6 && Math.hypot(px - x, pz - z) < r && free(px, pz), null, x, z));
    const trees = this.trees(x, z, r); let size = 0, n = 0;
    for (const J of jobs) if (J) { size += J.F ? J.F.hw * J.F.hd * 4 : J.n * 0.4; n++; if (quiet) this.settle(J); else isB(J.F) ? this.collapse(J, fx, fz) : this.fling(J, fx, fz); }
    if (trees.length) { n++; size += trees.length * 2; for (const t of trees) this.fell(t, fx, fz, quiet); }
    if (n) this.log.push([x, z, r]);
    return size;
  }
  // 조건에 맞는 조각을 모두 떼어 냄 → { F, L: [{ 메시, 구간들 }], n, top, lo }
  take(ok, F, cx, cz) {
    const L = [], pts = []; let n = 0, top = -1e9, lo = 1e9; const reach = F ? Math.hypot(F.hw, F.hd) + 4 : 9;
    for (const M of this.mesh) {
      if (M.spans) { const at = M.o.geometry.attributes.position, rg = []; for (const S of M.spans) if (!S.off && (ok(S.a[0], S.a[1], 1) || ok(S.b[0], S.b[1], 1))) { S.off = true; rg.push([S.s * 3, S.n * 3]); } if (rg.length) zero(at, rg, Float32Array); continue; }
      if (Math.hypot(M.x - cx, M.z - cz) > M.r + reach) continue;
      const { at, c } = M.P, N = at.length - 1; let rg = null;
      for (let i = 0; i < N; i++) {
        const k = i * 4; if (c[k + 3] < 0 || Math.abs(c[k] - cx) > reach || Math.abs(c[k + 2] - cz) > reach || !ok(c[k], c[k + 2], c[k + 3], c[k + 1])) continue;
        const s = at[i], q = at[i + 1] - s; rg ||= []; const e = rg[rg.length - 1]; if (e && e[0] + e[1] === s) e[1] += q; else rg.push([s, q]);
        pts.push([c[k], c[k + 1], c[k + 2], c[k + 3]]); top = Math.max(top, c[k + 1] + c[k + 3] * 0.7); lo = Math.min(lo, c[k + 1]); c[k + 3] = -1; n++;
      }
      if (rg) L.push({ M, rg });
    }
    for (const q of this.loose) if (!q.off && Math.hypot(q.x - cx, q.z - cz) < reach && ok(q.x, q.z, Math.min(q.r, 3))) { q.off = true; q.o.visible = false; q.o.layers.set(31); q.o.traverse(k => k.layers.set(31)); }
    // 충돌체: 뺀 조각이 있던 자리만
    for (const C of this.cols) { if (C.off || Math.hypot(C.x - cx, C.z - cz) > reach || !ok(C.x, C.z, C.r)) continue; if (!F && !pts.some(p => Math.hypot(p[0] - C.x, p[2] - C.z) < Math.max(0.8, p[3] * 0.8))) continue; C.off = true; this.o.physics.world.removeCollider(C.c, false); }
    if (!n) return F ? { F, L, n, pts, top: 0, lo: 0 } : null;
    return { F, L, n, pts, top, lo };
  }
  // 떼어 낸 조각들을 따로 움직이는 메시로 (정점은 원래 것을 함께 쓰고 색인만 새로)
  lift(J, at) {
    const g = new THREE.Group(); g.position.copy(at);
    for (const { M, rg } of J.L) {
      const G = M.o.geometry, ix = G.index; if (ix.array && !ix._z) {
        let n = 0; for (const [, q] of rg) n += q; const I = new M.T(n); let o = 0; for (const [s, q] of rg) { I.set(ix.array.subarray(s, s + q), o); o += q; }
        const t = new THREE.BufferGeometry(); for (const k in G.attributes) t.setAttribute(k, G.attributes[k]); t.setIndex(new THREE.BufferAttribute(I, 1)); t.boundingSphere = new THREE.Sphere(at.clone(), 40);
        const m = new THREE.Mesh(t, M.o.material); m.castShadow = M.o.castShadow; m.receiveShadow = true; m.position.copy(at).negate(); g.add(m);
      }
      zero(ix, rg, M.T);
    }
    this.o.scene.add(g); return g;
  }
  drop(g) { this.o.scene.remove(g); for (const m of g.children) { for (const k in m.geometry.attributes) m.geometry.deleteAttribute(k); m.geometry.dispose(); } }   // 정점은 원래 메시 것이라 지우지 않음
  settle(J) { for (const { M, rg } of J.L) zero(M.o.geometry.index, rg, M.T); if (isB(J.F)) { this.rubble(J, true); this.blocks(J); } this.sink(J); }
  // 건물에 놓여 있던 샘플 · 무기는 땅으로
  sink(J) { if (!J.F) return; for (const it of this.o.items?.() || []) { const p = it.pos || it.p; if (p && this.din(J.F, p.x, p.z) < 0.5) { const y = this.o.ground(p.x, p.z), d = p.y - y; if (d > 1.4) { p.y = y + 0.4; const m = it.pve?.mesh || it.mesh; if (m) m.position.y -= d - 0.4; } } } }

  collapse(J, fx, fz) {
    const { F } = J, { effects, audio, camera, player } = this.o, y = this.o.ground(F.x, F.z), H = Math.max(3, J.top - y), g = this.lift(J, V(F.x, y, F.z)), d = Math.hypot(camera.position.x - F.x, camera.position.z - F.z);
    this.act.push({ kind: 'fall', J, g, t: 0, T: 0.75 + Math.sqrt(H) * 0.27, H, ax: V(fz, 0, -fx).normalize(), y, e: 0, tilt: 0.05 + 0.5 / (H + 4), ph: Math.random() * 9 });
    this.blocks(J); this.sink(J); effects.shake = Math.max(effects.shake || 0, 1.5 * clamp(1 - d / 110, 0, 1));
    audio.thump?.(d * 0.35); if (audio.ok) audio.noiseHit({ f0: 900, f1: 70, peak: 0.75 * clamp(1 - d / 170, 0.05, 1), dec: 2.2 }); if (audio.ok) audio.noiseHit({ f0: 2600, f1: 500, type: 'bandpass', q: 0.6, peak: 0.35 * clamp(1 - d / 120, 0.03, 1), dec: 0.9, delay: 0.12 });
    const p = player.position(); if (!player.dead && this.din(F, p.x, p.z) < 0.3 && p.y < J.top + 2) this.o.hurt?.(34, V(F.x, y, F.z));   // 무너지는 건물 안에 있던 사람 (각자 자기 기기에서)
  }
  // 차 · 상자: 미는 쪽으로 날아가 구름
  fling(J, fx, fz) {
    const { effects, audio, camera } = this.o, lists = J.F ? [J] : this.split(J);
    for (const K of lists) {
      const c = K.F ? V(K.F.x, 0, K.F.z) : V(K.pts[0][0], 0, K.pts[0][2]), y = this.o.ground(c.x, c.z), h = clamp((K.top - y) / 2, 0.2, 4), car = !!K.F; c.y = y + h * 0.7;
      if (!car && K.top - y > 4.5) {   // 전신주 · 가로등처럼 높은 것: 밑동에서 넘어감
        c.y = y; const g = this.lift(K, c); g.pose = null; this.act.push({ kind: 'tree', g, t: 0, a: 0, w: 0.9, ax: V(fz, 0, -fx).normalize(), at: c, r: 0, s: 1 }); this.dust(c, 1, 3); audio.hitMetal?.(c.distanceTo(camera.position) * 0.5); continue;
      }
      const g = this.lift(K, c), a = Math.random() - 0.5, sp = car ? 7 + Math.random() * 4 : 8 + Math.random() * 7;
      this.act.push({ kind: 'fly', g, t: 0, h: Math.min(h * 0.7, car ? 0.75 : 0.5), v: V((fx + fz * a) * sp, car ? 5 + Math.random() * 3 : 4 + Math.random() * 5, (fz - fx * a) * sp), w: V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(car ? 5 : 9), rest: false });
      const d = c.distanceTo(camera.position); this.dust(c, car ? 2.4 : 1.2, car ? 7 : 3); if (car) { audio.hitMetal?.(d * 0.35); if (audio.ok) audio.noiseHit({ f0: 1500, f1: 160, type: 'bandpass', q: 0.7, peak: 0.55 * clamp(1 - d / 110, 0.03, 1), dec: 0.5 }); for (let i = 0; i < 8; i++) effects.emit(c, { vel: [(Math.random() - 0.5) * 9 + fx * 5, 2 + Math.random() * 6, (Math.random() - 0.5) * 9 + fz * 5], life: 0.7, size: [0.1, 0.03], tex: 'spark', additive: true, color: 0xffc070, gravity: 9 }); }
    }
  }
  // 소품 여러 개가 한꺼번에 떨어져 나왔을 때: 가까운 조각끼리 한 덩어리로 (많으면 한 덩어리로만)
  split(J) {
    const C = []; for (const p of J.pts) { let k = C.find(c => Math.hypot(c.x - p[0], c.z - p[2]) < 0.9); if (!k) { if (C.length >= (LITE ? 4 : 9)) { k = C.reduce((a, b) => Math.hypot(a.x - p[0], a.z - p[2]) < Math.hypot(b.x - p[0], b.z - p[2]) ? a : b); } else C.push(k = { x: p[0], z: p[2], pts: [], top: -1e9 }); } k.pts.push(p); k.top = Math.max(k.top, p[1] + p[3] * 0.7); }
    if (C.length === 1) return [{ ...J, pts: C[0].pts }];
    const out = C.map(c => ({ F: null, L: [], pts: c.pts, top: c.top, n: c.pts.length }));
    for (const { M, rg } of J.L) { const by = new Map(), { at, c } = M.P; for (const [s, q] of rg) { let i = lower(at, s); while (at[i] < s + q) { const x = c[i * 4], z = c[i * 4 + 2]; let b = 0, bd = 1e9; C.forEach((k, j) => { const d = Math.hypot(k.x - x, k.z - z); if (d < bd) { bd = d; b = j; } }); if (!by.has(b)) by.set(b, []); by.get(b).push([at[i], at[i + 1] - at[i]]); i++; } } for (const [b, r2] of by) out[b].L.push({ M, rg: r2 }); }
    return out.filter(k => k.L.length);
  }
  trees(x, z, r) { const F = this.o.level.flora, out = []; if (!F?.kinds) return out; for (const [, k] of F.kinds) for (const t of k.L) if (Math.hypot(t.x - x, t.z - z) < r + 0.4 * t.s && !this.kept(t.x, t.z, 0)) out.push([t, k]); return out; }
  fell([t, k], fx, fz, quiet) {
    const F = this.o.level.flora; F.remove(t, k); for (const C of this.cols) if (!C.off && C.cy && Math.abs(C.x - t.x) < 0.02 && Math.abs(C.z - t.z) < 0.02) { C.off = true; this.o.physics.world.removeCollider(C.c, false); }
    if (quiet) return; const g = F.single(k, t), a = Math.random() - 0.5; if (!g) return; this.o.scene.add(g);
    this.act.push({ kind: 'tree', g, t: 0, a: 0, w: 0.9, ax: V(fz + fx * a, 0, -(fx - fz * a)).normalize(), at: V(t.x, t.y, t.z), r: t.r, s: t.s }); this.dust(V(t.x, t.y + 0.5, t.z), 1.4, 3);
    const d = Math.hypot(t.x - this.o.camera.position.x, t.z - this.o.camera.position.z); if (this.o.audio.ok) this.o.audio.noiseHit({ f0: 2200, f1: 300, type: 'bandpass', q: 1.2, peak: 0.4 * clamp(1 - d / 80, 0.02, 1), dec: 0.35 });
  }
  // 엄폐물로 쓸 수 있는 큰 콘크리트 덩어리 (충돌 있음 · 자리는 발자국 번호로 정해져 모든 기기가 같음)
  blocks(J) {
    const F = J.F, A = F.hw * F.hd * 4; if (A < 70) return; const rd = rand(F.i * 7919 + 77), n = Math.min(5, 1 + Math.floor(A / 70)); this.bm ||= new THREE.MeshStandardMaterial({ color: 0xa8a297, roughness: 0.95 }); J.bl = [];
    for (let i = 0; i < n; i++) {
      const lx = (rd() - 0.5) * F.hw * 1.4, lz = (rd() - 0.5) * F.hd * 1.4, x = F.x + lx * F.c + lz * F.s, z = F.z - lx * F.s + lz * F.c, w = 1.6 + rd() * 1.6, h = 0.7 + rd() * 0.8, d = 1 + rd() * 1.1, y = this.o.ground(x, z) + h * 0.32, q = new Q().setFromEuler(new THREE.Euler((rd() - 0.5) * 0.5, rd() * 6.28, (rd() - 0.5) * 0.5));
      J.bl.push([x, y, z, w, h, d, q]); this.o.physics.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
    }
  }
  pool(geo, key, cap) { const K = this.o.level.wreckKit; let P = (this.pl ||= {})[key]; if (!P) { const im = new THREE.InstancedMesh(geo, K?.chunkMat || (this.bm ||= new THREE.MeshStandardMaterial({ color: 0xa8a297, roughness: 0.95 })), cap); im.count = 0; im.frustumCulled = false; im.castShadow = !LITE; im.receiveShadow = true; im.userData.dyn = im.userData.noCull = true; im.setColorAt(0, new THREE.Color(1, 1, 1)); this.o.scene.add(im); P = this.pl[key] = { im, cap, i: 0 }; } return P; }
  put(P, x, y, z, sx, sy, sz, q, col) { const i = P.i++ % P.cap; P.im.setMatrixAt(i, _m.compose(_p.set(x, y, z), q, _s.set(sx, sy, sz))); P.im.setColorAt(i, (this._c ||= new THREE.Color()).set(col)); P.im.count = Math.min(P.cap, P.i); P.im.instanceMatrix.needsUpdate = P.im.instanceColor.needsUpdate = true; }
  rubble(J) {   // 무너진 자리의 잔해 (모습만)
    const F = J.F, K = this.o.level.wreckKit || {}, A = F.hw * F.hd * 4, n = Math.min(LITE ? 26 : 70, Math.round(10 + A * (LITE ? 0.14 : 0.36))), G = (x, z) => this.o.ground(x, z), at = (k) => { const lx = (Math.random() - 0.5) * 2 * F.hw * k, lz = (Math.random() - 0.5) * 2 * F.hd * k; return [F.x + lx * F.c + lz * F.s, F.z - lx * F.s + lz * F.c]; }, gr = () => GREY[Math.floor(Math.random() * GREY.length)], q = new Q(), e = new THREE.Euler();
    const C = this.pool(K.chunkGeo || new THREE.DodecahedronGeometry(0.5, 0), 'chunk', LITE ? 260 : 900), S = this.pool(K.slabGeo || new THREE.BoxGeometry(1, 1, 1), 'slab', LITE ? 90 : 300);
    for (let i = 0; i < n; i++) { const [x, z] = at(1.12), s = 0.35 + Math.random() ** 2 * 1.3; this.put(C, x, G(x, z) + s * 0.1, z, s, s * (0.5 + Math.random() * 0.6), s, q.setFromEuler(e.set(Math.random() - 0.5, Math.random() * 6, Math.random() - 0.5)), gr()); }
    for (let i = 0; i < n / 4; i++) { const [x, z] = at(0.95); this.put(S, x, G(x, z) + 0.12, z, 1.2 + Math.random() * 2, 0.17, 1 + Math.random() * 1.3, q.setFromEuler(e.set((Math.random() - 0.5) * 0.5, Math.random() * 6, (Math.random() - 0.5) * 0.5)), gr()); }
    for (const [x, y, z, w, h, d, r] of J.bl || []) this.put(S, x, y, z, w, h, d, r, gr());
  }
  dust(p, r, n) { const E = this.o.effects; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = Math.random() * r; E.emit(_p.set(p.x + Math.cos(a) * k, p.y + 0.2, p.z + Math.sin(a) * k), { vel: [Math.cos(a) * 2.4, 0.8 + Math.random() * 1.8, Math.sin(a) * 2.4], life: 1.5 + Math.random(), size: [r * 0.35, r * 1.3], tex: 'dust', color: 0x968c7d, opacity: 0.6, drag: 1.4 }); } }
  update(dt) {
    for (let i = this.act.length - 1; i >= 0; i--) {
      const a = this.act[i]; a.t += dt;
      if (a.kind === 'fall') {
        const F = a.J.F, k = Math.min(1, a.t / a.T), dn = k * k * (a.H + 1.2); a.g.position.set(F.x + Math.sin(a.t * 41 + a.ph) * 0.05, a.y - dn, F.z + Math.cos(a.t * 37 + a.ph) * 0.05); a.g.quaternion.setFromAxisAngle(a.ax, a.tilt * Math.min(1, k * 1.4));
        if ((a.e -= dt) <= 0) { a.e = 0.06; for (let j = 0; j < (LITE ? 2 : 5); j++) { const s = Math.floor(Math.random() * 4), u = Math.random() * 2 - 1, lx = s < 2 ? u * F.hw : (s - 2.5) * 2 * F.hw, lz = s < 2 ? (s - 0.5) * 2 * F.hd : u * F.hd, x = F.x + lx * F.c + lz * F.s, z = F.z - lx * F.s + lz * F.c, ox = (x - F.x) / (F.hw + F.hd), oz = (z - F.z) / (F.hw + F.hd), hy = Math.random() * Math.max(0.5, a.H - dn);
          this.o.effects.emit(_p.set(x, a.y + 0.4, z), { vel: [ox * 7, 1 + Math.random() * 2.4, oz * 7], life: 2.2 + Math.random() * 1.6, size: [2.2, 8 + Math.random() * 4], tex: 'dust', color: 0x9a9184, opacity: 0.72, drag: 1.5 });
          this.o.effects.emit(_p.set(x, a.y + hy, z), { vel: [ox * 6 + (Math.random() - 0.5) * 4, Math.random() * 4, oz * 6 + (Math.random() - 0.5) * 4], life: 1.3, size: [0.34, 0.28], tex: 'dust', color: 0x5a544b, gravity: 13 }); } }
        if (!a.rub && k > 0.7) { a.rub = true; this.rubble(a.J); }
        if (k >= 1) { this.drop(a.g); this.act.splice(i, 1); const d = Math.hypot(F.x - this.o.camera.position.x, F.z - this.o.camera.position.z); this.o.effects.shake = Math.max(this.o.effects.shake || 0, clamp(1 - d / 90, 0, 1)); this.o.audio.thump?.(d * 0.4); this.dust(V(F.x, a.y, F.z), Math.max(F.hw, F.hd), LITE ? 5 : 12); }
      } else if (a.kind === 'fly') {
        const p = a.g.position; if (a.t > 16) { p.y -= dt * 0.6; if (a.t > 19) { this.drop(a.g); this.act.splice(i, 1); } continue; } if (a.rest) continue;
        a.v.y -= 15 * dt; p.addScaledVector(a.v, dt); const w = a.w.length(); if (w > 0.01) a.g.quaternion.premultiply(_q.setFromAxisAngle(_p.copy(a.w).divideScalar(w), w * dt));
        const y = this.o.ground(p.x, p.z) + a.h; if (p.y < y) { p.y = y; if (a.v.y < -5) this.dust(p, 1.2, 3); a.v.y *= -0.28; a.v.x *= 0.6; a.v.z *= 0.6; a.w.multiplyScalar(0.55); if (Math.abs(a.v.y) < 0.9 && Math.hypot(a.v.x, a.v.z) < 0.7) a.rest = true; }
      } else {   // 나무: 밑동을 축으로 넘어감
        if (a.a < 1.5) { a.w += dt * (1.2 + a.a * 5); a.a = Math.min(1.5, a.a + a.w * dt); if (a.a >= 1.5) this.dust(_s.copy(a.at).addScaledVector(V(a.ax.z, 0, -a.ax.x), -4 * a.s).clone(), 3, 6); }
        const y = a.t > 14 ? (a.t - 14) * 0.5 : 0; _p.set(a.at.x, a.at.y - y, a.at.z); _q.setFromAxisAngle(a.ax, a.a);
        if (a.g.pose) a.g.pose(_m.compose(_p, _q.multiply(new Q().setFromAxisAngle(UP, a.r)), _s.setScalar(a.s))); else { a.g.position.copy(_p); a.g.quaternion.copy(_q); }
        if (a.t > 17) { if (a.g.free) { this.o.scene.remove(a.g); a.g.free(); } else this.drop(a.g); this.act.splice(i, 1); }
      }
    }
  }
  replay(list) { for (const [x, z, r] of list || []) this.smash(x, z, r, 0, 1, true); }
}
const isB = (F) => !!F && Math.min(F.hw, F.hd) > 1.7;   // 건물 (차 · 버스 · 컨테이너는 좁음)
const lower = (A, v) => { let a = 0, b = A.length - 1; while (a < b) { const m = (a + b) >> 1; if (A[m] < v) a = m + 1; else b = m; } return a; };
