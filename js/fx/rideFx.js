// 탈것 연출: 엔진 소리 (오토바이는 녹음 3벌을 회전수로 섞고 변속) · 흙먼지 · 튀는 흙덩이 · 바퀴 자국
//   땅의 종류: 도로(asphalt)면 먼지가 거의 없고 급제동 · 급출발할 때만 검은 자국 · 흙 · 모래 · 눈은 환경별 색
import * as THREE from 'three';
import { LITE } from '../settings.js';
import { LOOP } from './soundbank.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

// 환경별 흙: [먼지 색, 흙덩이 색, 자국 색, 먼지 양] (젖은 곳은 먼지 대신 진흙 덩이)
const SOIL = {
  forest: [0x75675a, 0x33291e, 0x2c241b, 0.72], coast: [0xb0a288, 0x7d6c50, 0x6a5b44, 0.8], snow: [0xdfe5ea, 0xe9eef2, 0x8f9aa6, 0.8], mount: [0x9c9180, 0x5c5143, 0x4b4236, 0.9],
  desert: [0xc4ab84, 0x8f744c, 0x7c6443, 1.25], plain: [0xa4926f, 0x54452f, 0x4a3d2b, 1], swamp: [0x5c5548, 0x2a241a, 0x231e16, 0.55], city: [0x8f887c, 0x4d483f, 0x3a362f, 0.85],
};
const DIRT = [0x8b7c64, 0x4e4232, 0x40372b, 0.8];
export function soilAt(level, x, z) {
  const T = level?.terrain, s = SOIL[level?.bio?.id] || DIRT; if (!T?.m1At) return { road: 0, dust: s[0], clod: s[1], mark: s[2], k: s[3] };
  return { road: T.m1At(x, z, 0), dust: s[0], clod: s[1], mark: s[2], k: s[3] };
}

// ───── 엔진 소리 ─────
const F0 = { I: 18.51, M: 30.06, H: 43.34 };               // 녹음마다 1초에 폭발하는 수
const GEAR = [8.5, 14.5, 20.5, 27, 37], IDLE = 15.5, RED = 76;   // 단마다 끝까지 당겼을 때 속도(m/s) · 공회전 · 변속하는 회전수
export class RideSound {
  constructor(audio) { this.a = audio; this.b = null; this.f = IDLE; this.gear = 0; this.cut = 0; this.load = 0; }
  // v: 지금 탄 차 (없으면 null) · fp: 1인칭 · road: 도로 위인지 0~1
  update(v, dt, { fp = false, road = 0 } = {}) {
    const A = this.a; if (!A?.ok || !A.ctx) return;
    if (!v) { this.stop(); return; }
    const as = Math.abs(v.spd), k = Math.min(1, as / v.D.maxF), thr = clamp(Math.abs(v.thr || 0), 0, 1), air = !v.grounded;
    this.load += ((v.braking ? 0 : thr) - this.load) * Math.min(1, dt * 7);
    if (v.kind === 'bike') this.bike(v, dt, as, thr, air, fp);
    else if (v.D.tracked) { A.keep('rideE', 'amb/motor', 0.68 + 0.3 * this.load, { hold: 0.4, rate: 0.52 + 0.3 * k + 0.1 * this.load, att: 0.15, rel: 0.3 }); if (as > 0.3 || Math.abs(v.yawRate || 0) > 0.1) A.keep('rideT', 'amb/tracks', 0.35 + 0.65 * k, { hold: 0.35, rate: 0.75 + 0.5 * k, att: 0.12, rel: 0.25 }); }
    else A.keep('rideE', 'amb/motor', 0.62 + 0.26 * k + 0.4 * this.load, { hold: 0.4, rate: 0.72 + 0.62 * k + 0.16 * this.load, att: 0.1, rel: 0.3 });
    // 바퀴가 흙을 구르는 소리 · 맞바람 (지붕 없는 차)
    if (!v.D.tracked && as > 1.5 && v.grounded) A.keep('rideG', 'amb/dirt', (v.braking ? 0.5 : 0.36) * Math.min(1, as / 12) * lerp(1, 0.3, road), { hold: 0.3, rate: 0.75 + 0.6 * k, att: 0.08, rel: 0.1 });
    if (v.D.open && as > 9) A.keep('rideW', 'amb/wind', (fp ? 0.75 : 0.4) * ((as - 9) / 25) ** 1.4, { hold: 0.4, rate: 0.9 + 0.5 * k, att: 0.2, rel: 0.3 });
  }
  bike(v, dt, as, thr, air, fp) {
    const A = this.a, c = A.ctx, t = c.currentTime;
    if (!this.b) {
      if (!A.buf['amb/bikeI'] || !A.buf['amb/bikeM'] || !A.buf['amb/bikeH']) return;
      const out = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.value = 1200; out.gain.value = 0.0001; lp.connect(out); out.connect(A.master);
      const L = {}; for (const [k, n] of [['I', 'amb/bikeI'], ['M', 'amb/bikeM'], ['H', 'amb/bikeH']]) {
        const s = c.createBufferSource(), g = c.createGain(), b = A.buf[n]; s.buffer = b; s.loop = true; s.loopStart = 0.1; s.loopEnd = Math.min(b.duration, 0.1 + LOOP[n]); g.gain.value = 0; s.connect(g); g.connect(lp); s.start(t, 0.1 + Math.random() * 0.8); L[k] = { s, g };
      }
      this.b = { out, lp, L, t0: t, v }; this.gear = 0; this.f = IDLE; this.cut = 0; while (as > GEAR[this.gear] * 0.8 && this.gear < 4) this.gear++;
      A.play('amb/bikeS', { vol: 0.75 });
    }
    const B = this.b, fresh = t - B.t0 < 0.55;   // 시동이 걸리는 동안은 녹음된 시동 소리만
    // 단수와 회전수: 속도가 단의 끝에 닿으면 올리고(그 순간 힘이 빠졌다 다시 붙음), 느려지면 내림
    const top = GEAR[this.gear]; let f = lerp(IDLE + 4, RED, as / top);
    if (this.cut <= 0) { if (as > top * 0.965 && this.gear < 4 && thr > 0.2) { this.gear++; this.cut = 0.17; } else if (this.gear > 0 && as < GEAR[this.gear - 1] * 0.66) { this.gear--; this.cut = 0.09; } }
    this.cut -= dt; if (this.gear === 0 && as < 5) f = Math.max(f, IDLE + thr * 24);   // 반클러치로 출발
    if (as < 0.6 && thr < 0.05) f = IDLE + Math.sin(t * 2.3) * 0.4;
    if (air) f = Math.min(RED + 4, f + thr * 22);   // 바퀴가 뜨면 헛돌며 치솟음
    this.f += (f - this.f) * Math.min(1, dt * (this.cut > 0 ? 16 : f > this.f ? 9 : 6));
    const F = this.f, up = (a, b) => clamp((F - a) / (b - a), 0, 1), wM = up(21, 27), wH = up(38, 48), g = { I: Math.cos(wM * Math.PI / 2), M: Math.sin(wM * Math.PI / 2) * Math.cos(wH * Math.PI / 2), H: Math.sin(wH * Math.PI / 2) };
    const j = 1 + Math.sin(t * 31) * 0.004 + Math.sin(t * 13.7) * 0.004;
    for (const k in g) { B.L[k].g.gain.setTargetAtTime(g[k], t, 0.03); B.L[k].s.playbackRate.setTargetAtTime(clamp(F / F0[k] * j, 0.5, 2.2), t, 0.02); }
    const load = this.cut > 0 && this.gear ? this.load * 0.25 : this.load, q = clamp((F - IDLE) / (RED - IDLE), 0, 1);
    B.lp.frequency.setTargetAtTime(1300 + 2200 * q + load * 5200, t, 0.05);
    B.out.gain.cancelScheduledValues(t); B.out.gain.setTargetAtTime(0.0001, t + 0.4, 0.08);   // 일시정지로 갱신이 멈추면 저절로 조용해짐
    B.out.gain.setTargetAtTime(fresh ? 0.0001 : (0.38 + 0.16 * q + 0.32 * load) * (fp ? 1.1 : 0.95), t, fresh ? 0.01 : 0.045);
  }
  stop() {
    for (const id of ['rideE', 'rideT', 'rideG', 'rideW']) this.a.drop?.(id, 0.15);
    const B = this.b; if (!B) return; this.b = null; const t = this.a.ctx.currentTime; B.out.gain.cancelScheduledValues(t); B.out.gain.setTargetAtTime(0.0001, t, 0.12); for (const k in B.L) try { B.L[k].s.stop(t + 0.9); } catch (e) {}
  }
}

// ───── 흙 ─────
// 흙덩이 그림: 한 장에 크고 작은 조각 여럿 (조각 하나하나를 따로 그리지 않아 가벼움)
export function clodTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  for (let i = 0; i < 11; i++) {
    const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 38, r = i < 3 ? rnd(6, 9) : rnd(1.6, 4.5), px = 48 + Math.cos(a) * d * 0.95, py = 48 + Math.sin(a) * d * 0.95, n = 7, o = Math.random() * 6;
    const g = x.createLinearGradient(px, py - r, px, py + r); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8a8a8a'); x.fillStyle = g; x.beginPath();
    for (let k = 0; k < n; k++) { const q = o + k / n * 6.28, R = r * rnd(0.65, 1.1); x.lineTo(px + Math.cos(q) * R, py + Math.sin(q) * R); } x.closePath(); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 바퀴 자국 무늬: 가로 = 바퀴 폭, 세로 = 구른 거리 (흙이 밀려난 둔덕 + 돌기 자국)
let treadT = null;
function treadTexture() {
  if (treadT) return treadT;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 64, 0); for (const [p, a] of [[0, 0], [0.12, 0.25], [0.24, 0.6], [0.76, 0.6], [0.88, 0.25], [1, 0]]) g.addColorStop(p, `rgba(225,225,225,${a})`); x.fillStyle = g; x.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 8; i++) for (const s of [0, 1]) { const y = i * 16 + s * 8, px = s ? 35 : 15; x.fillStyle = 'rgba(105,105,105,.9)'; x.fillRect(px, y + 2, 14, 8); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(px, y + 10, 14, 1.5); }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return treadT = t;
}
const QN = LITE ? 130 : 240;
class Track {   // 이어 붙인 네모 QN 개를 돌려 씀 (그리기 1번) · 오래된 것부터 옅어짐
  constructor(root, w) {
    const g = new THREE.BufferGeometry(); this.w = w; this.P = new Float32Array(QN * 12); this.C = new Float32Array(QN * 16); this.U = new Float32Array(QN * 8); const N = new Float32Array(QN * 12), I = [];
    for (let i = 0; i < QN * 4; i++) N[i * 3 + 1] = 1; for (let i = 0; i < QN; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.C, 4)); g.setAttribute('uv', new THREE.BufferAttribute(this.U, 2)); g.setIndex(I);
    this.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: treadTexture(), vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    this.m.frustumCulled = false; this.m.receiveShadow = true; this.m.renderOrder = 1; root.add(this.m); this.i = 0; this.last = null; this.d = 0; this.col = new THREE.Color();
  }
  // p: 땅에 닿은 자리 · n: 땅의 기울기 · f: 가는 방향
  put(p, n, f, a, color) {
    const s = V().crossVectors(n, f).normalize().multiplyScalar(this.w / 2), l = p.clone().add(s).addScaledVector(n, 0.012), r = p.clone().sub(s).addScaledVector(n, 0.012), L = this.last; this.last = { p: p.clone(), l, r, a };
    if (!L) return; const len = L.p.distanceTo(p); if (len > 4) return; const i = this.i; this.i = (i + 1) % QN; const u0 = this.d; this.d += len / (this.w * 2.2);
    this.P.set([L.l.x, L.l.y, L.l.z, L.r.x, L.r.y, L.r.z, l.x, l.y, l.z, r.x, r.y, r.z], i * 12); this.U.set([0, u0, 1, u0, 0, this.d, 1, this.d], i * 8); const c = this.col.setHex(color);
    for (let k = 0; k < 4; k++) this.C.set([c.r, c.g, c.b, k < 2 ? L.a : a], (i * 4 + k) * 4);
    for (let j = 1; j <= 14; j++) { const q = (i + j) % QN; for (let k = 0; k < 4; k++) this.C[(q * 4 + k) * 4 + 3] *= 0.8; }
    const G = this.m.geometry.attributes; G.position.needsUpdate = G.color.needsUpdate = G.uv.needsUpdate = true;
  }
}
export class RideDust {
  // c: PlayerVehicles 의 ctx (effects · physics · soil) · root: 자국을 붙일 자리
  constructor(c, root, query) { this.c = c; this.root = root; this.q = query; }
  // fp: 내가 1인칭으로 타고 있는 차 — 앞바퀴에서 양옆으로 튀는 흙과 스쳐 가는 먼지도 그림
  step(v, dt, fp) {
    const { effects: E, physics } = this.c, m = v.m, as = Math.abs(v.spd); if (!m.dust) return;
    if (!v.grounded || as < 0.8) { if (v.trk) for (const T of v.trk) T.last = null; if (as < 0.8) return; }
    const soil = this.c.soil?.(v.curr.x, v.curr.z) || soilAt(null), rd = clamp(soil.road, 0, 1), sg = Math.sign(v.spd), f = V(Math.sin(v.yaw), 0, Math.cos(v.yaw)).multiplyScalar(sg), side = V(f.z, 0, -f.x), k = soil.k * lerp(1, 0.22, rd), bike = v.kind === 'bike', thr = Math.abs(v.thr || 0), lite = LITE ? 1.4 : 1;
    const hard = (v.braking && as > 5) || (thr > 0.6 && as < 6), slide = Math.min(1, Math.abs(v.yawRate || 0) * as / 9);
    if (!v.grounded) return;
    const at = (x, y, z) => m.g.localToWorld(V(x, y, z));
    // 화면이 느려도 고르게: 이번 프레임에 달린 길(as·dt)을 따라 나눠 뿌림
    const run = (key, gap, rate, cb) => { v[key] = Math.min(gap, v[key] ?? 0) - dt * rate; for (let n = 0; v[key] <= 0 && n < 9; n++) { v[key] += gap; cb(Math.random() * as * dt); } if (v[key] < 0) v[key] = 0; }, back = (p, d) => p.addScaledVector(f, -d);
    // ① 뒤로 길게 남는 흙먼지 (1인칭에서는 등 뒤라 반만)
    if (as > 2.5) run('duT', 0.1, (1 + as / 7) * (hard ? 1.7 : 1) / lite * (fp ? 0.5 : 1), (o) => {
      for (const d of m.dust) {
        const low = Math.random() < 0.6, p = back(m.g.localToWorld(d.clone()), o); p.y += low ? 0.32 : 0.55; const w = bike ? 1 : 1.35, sp = Math.min(1, as / 20);
        E.emit(p, { vel: [f.x * as * 0.16 + side.x * rnd(-1, 1), low ? rnd(0.7, 1.3) : rnd(1.2, 2.5), f.z * as * 0.16 + side.z * rnd(-1, 1)], life: rnd(1.1, 2), size: [(low ? 0.7 : 0.9) * w * (0.6 + 0.6 * sp), rnd(2.6, 4.2) * w * (0.45 + 0.75 * sp)], tex: low ? 'dust' : 'smoke', color: soil.dust, opacity: Math.min(0.85, 0.4 + as * 0.016 + (hard ? 0.12 : 0)) * k * (low ? 1 : 0.6), drag: 1.6, age: 0.08 });
      }
    });
    // ② 뒷바퀴가 걷어차는 흙덩이: 힘줄 때 · 미끄러질 때 많이
    run('clT', 0.045, (0.25 + thr * 1.1 + slide * 1.4 + (hard ? 1 : 0)) * Math.min(1, as / 7) * lerp(1, 0.12, rd) / lite, (o) => {
      for (const d of m.dust) { const b = rnd(1.5, 4.5) + thr * 3; E.emit(back(m.g.localToWorld(d.clone().setY(0.07)), o), { vel: [-f.x * b + side.x * rnd(-1.1, 1.1), rnd(2, 4.6) + thr * 1.8, -f.z * b + side.z * rnd(-1.1, 1.1)], life: rnd(0.5, 0.95), size: [rnd(0.3, 0.5), rnd(0.8, 1.5)], tex: 'clod', color: Math.random() < 0.7 ? soil.clod : soil.mark, opacity: 1, gravity: 9.8, drag: 0.4, age: 0.1 }); }
    });
    // ③ 1인칭: 앞바퀴 양옆으로 갈라지는 흙 + 얼굴 옆을 스쳐 가는 먼지
    if (fp && as > 4) {
      run('frT', 0.05, Math.min(3, 0.6 + as / 10) * Math.max(0.6, k) * lerp(1, 0.15, rd) / lite, () => {
        const s = Math.random() < 0.5 ? 1 : -1, t0 = rnd(0, 0.1), clod = Math.random() < 0.55, fw = as * (clod ? rnd(0.93, 1.06) : rnd(0.86, 0.98)), vy = clod ? rnd(2.6, 5.4) : rnd(1, 2.3), q = side.clone().multiplyScalar((sg > 0 ? s : -s) * (clod ? rnd(0.8, 3) : rnd(1.6, 3.6)));
        const p = at(s * 0.1, 0.12, sg > 0 ? 1.1 : -0.95).add(V(f.x * (fw - as) + q.x, vy, f.z * (fw - as) + q.z).multiplyScalar(t0));
        E.emit(p, clod ? { vel: [f.x * fw + q.x, vy, f.z * fw + q.z], life: rnd(0.55, 0.95), size: [0.22, rnd(0.55, 1)], tex: 'clod', color: Math.random() < 0.6 ? soil.clod : soil.mark, opacity: 1, gravity: 9.8, age: 0.09 } : { vel: [f.x * fw + q.x, vy, f.z * fw + q.z], life: rnd(0.5, 0.9), size: [0.45, rnd(1.5, 2.6)], tex: 'dust', color: soil.dust, opacity: 0.55 * k, drag: 0.7 });
      });
      if (as > 6) run('moT', 0.05, (as - 5) / 9 * k / lite, (o) => {
        const w = rnd(0.7, 4.5) * (Math.random() < 0.5 ? 1 : -1), big = Math.random() < 0.3, p = v.curr.clone().addScaledVector(f, rnd(7, 17) - o).addScaledVector(side, w); p.y += rnd(0.15, 1.7);
        E.emit(p, big ? { vel: [rnd(-0.3, 0.3), 0.2, rnd(-0.3, 0.3)], life: 1, size: [1, 2.4], tex: 'dust', color: soil.dust, opacity: 0.4 * k } : { vel: [rnd(-0.6, 0.6), rnd(-0.2, 0.5), rnd(-0.6, 0.6)], life: 0.9, size: [0.2, 0.3], tex: 'clod', color: soil.dust, opacity: 0.8 });
      });
    }
    // ④ 바퀴 자국: 흙 · 눈에는 늘, 도로에는 미끄러질 때만
    const a = lerp(0.5, hard || slide > 0.75 ? 0.62 : 0.04, rd); v.trk ??= m.dust.map(() => new Track(this.root, bike ? 0.17 : v.D.tracked ? 0.42 : 0.24));
    v.tkD = (v.tkD ?? 9) + as * dt; if (v.tkD < 0.28 + as * 0.018) return; v.tkD = 0;
    m.dust.forEach((d, i) => { const p = at(d.x, 0.6, bike ? -0.644 : d.z + 0.35 * Math.sign(-d.z || 1)), h = physics.ray(p, { x: 0, y: -1, z: 0 }, 1.4, v.col, this.q); if (!h) { v.trk[i].last = null; return; } v.trk[i].put(V(h.point.x, h.point.y, h.point.z), V(h.normal.x, h.normal.y, h.normal.z), f, a, rd > 0.5 ? 0x15130f : soil.mark); });
  }
  clear(v) { if (v.trk) { for (const T of v.trk) { this.root.remove(T.m); T.m.geometry.dispose(); T.m.material.dispose(); } v.trk = null; } }
}
