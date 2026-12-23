// 열고 닫히는 문 (급습 작전 실내 맵)
//   문짝 = 경첩을 축으로 도는 키네마틱 물리 판 → 총알 · 수류탄 · 래그돌이 부딪힘
//   열기: 누르는 사람 반대쪽으로 열림 · 살짝 열기(누르고 있는 동안 조금씩) · 발로 차기(빠르게 열리며 큰 소리, 잠긴 문은 부서질 때까지)
//   사람이 문짝 길에 서 있으면 그 자리에서 멈춤
import * as THREE from 'three';
import { R } from '../physics.js';
import { mergeGeometries } from '../../lib/jsm/utils/BufferGeometryUtils.js';

const MAXA = 1.75;   // 최대 열림 (약 100°)
const T = 0.045;     // 문짝 두께
const Y = new THREE.Vector3(0, 1, 0);

export class Doors {
  constructor(scene, physics, { rand = Math.random } = {}) {
    this.scene = scene; this.physics = physics; this.rand = rand;
    this.list = []; this.byHandle = new Map(); this.moving = new Set();
    this.blockers = [];   // 문짝을 막는 사람들: () => [{ x, y, z, r }] (플레이어 · 나중에 적 · 민간인)
    this.onNoise = null; this.onSound = null;
    this.mats = doorMats();
    this.geo = new Map();
  }

  // hinge: [x, z] 경첩 · dir: [dx, dz] 닫혔을 때 경첩에서 문 끝 방향 · w 폭 · h 높이 · y 바닥 높이
  add({ hinge, dir, w, h, y, mat = 'wood', locked = false, ext = false }) {
    const base = Math.atan2(-dir[1], dir[0]);   // 문짝 로컬 +x 가 dir 을 향하는 회전
    const d = { id: this.list.length, hx: hinge[0], hz: hinge[1], ux: dir[0], uz: dir[1], w, h, y, mat, locked, ext, base, a: 0, target: 0, speed: 0, broken: false, kickHits: 0, pair: null };
    // 모양: 경첩 원점 그룹 → 문짝 (재질별로 합친 메시 몇 개)
    const g = new THREE.Group(); g.position.set(d.hx, y, d.hz); g.rotation.y = base;
    const leaf = new THREE.Group(); g.add(leaf);
    const r = this.rand();
    const style = mat === 'glass' ? 'glass' : mat === 'metal' ? (h > 2.3 ? 'plain' : r < 0.3 ? 'window' : r < 0.45 && y < -1 ? 'louvre' : 'plain') : (r < 0.45 ? 'panel' : r < 0.75 ? 'vision' : 'flush');
    const tint = mat === 'wood' ? (this.rand() < 0.5 ? 'oak' : 'walnut') : mat === 'metal' ? (y < -1 ? 'steelG' : this.rand() < 0.5 ? 'steel' : 'steelB') : 'alu';
    d.style = style;
    const key = [style, tint, w.toFixed(2), h.toFixed(2)].join(':');
    if (!this.geo.has(key)) this.geo.set(key, buildLeaf(style, w, h));
    for (const [m, geo] of this.geo.get(key)) {
      const o = new THREE.Mesh(geo, m === 'body' ? this.mats[tint] : this.mats[m]);
      o.castShadow = m !== 'glass'; o.receiveShadow = true; leaf.add(o);
      if (m === 'body') d.leafMesh = o;
    }
    // 호실 번호판 (사무실 · 지하 나무/철문의 미는 쪽)
    if (mat !== 'glass' && !ext && h < 2.3) {
      const fl = y < -1 ? 'B1' : y < 1 ? '1' : '2', no = `${fl}${String(d.id % 40 + 1).padStart(2, '0')}`;
      const pl = new THREE.Mesh(PLATE_GEO, plateMat(no)); pl.position.set(w / 2, 1.55, T / 2 + 0.004); leaf.add(pl);
    }
    g.userData.dyn = true;   // 정적 배치 합치기에서 빼기 (움직이는 문짝)
    this.scene.add(g); d.g = g;
    // 물리: 경첩에 원점을 둔 키네마틱 몸체 + 문짝 크기 상자
    const body = this.physics.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(d.hx, y, d.hz));
    const col = this.physics.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, T / 2).setTranslation(w / 2, h / 2, 0), body);
    d.body = body; d.col = col;
    this.byHandle.set(col.handle, d);
    this.pose(d);
    this.list.push(d);
    return d;
  }
  finish() { for (const d of this.list) d.g.updateMatrixWorld(true); }

  pose(d) {
    const yaw = d.base + d.a;
    d.g.rotation.y = yaw;
    const q = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
    d.body.setNextKinematicRotation(q);
    d.body.setNextKinematicTranslation({ x: d.hx, y: d.y, z: d.hz });
  }
  // 문 끝(손잡이 쪽) 방향 — 각도 a 일 때
  tip(d, a = d.a) { const yaw = d.base + a; return [Math.cos(yaw), -Math.sin(yaw)]; }
  // 닫힌 문의 법선 (a 가 + 로 커지면 문 끝이 이쪽으로 감)
  normal(d) { return [d.uz, -d.ux]; }
  center(d) { const [tx, tz] = this.tip(d, 0); return new THREE.Vector3(d.hx + tx * d.w / 2, d.y + 1.0, d.hz + tz * d.w / 2); }
  // p 쪽에서 밀면 열리는 방향 (+1 / -1): p 반대쪽으로
  awaySign(d, p) { const [nx, nz] = this.normal(d); const s = (p.x - d.hx) * nx + (p.z - d.hz) * nz; return s >= 0 ? -1 : 1; }

  // 사람이 문짝(각도 a) 위에 있는지
  blocked(d, a) {
    const [tx, tz] = this.tip(d, a);
    for (const f of this.blockers) for (const p of f()) {
      if (Math.abs(p.y - (d.y + 1)) > 1.6) continue;
      const px = p.x - d.hx, pz = p.z - d.hz, t = Math.max(0, Math.min(d.w, px * tx + pz * tz));
      const dx = px - tx * t, dz = pz - tz * t;
      if (dx * dx + dz * dz < (p.r + T) * (p.r + T)) return true;
    }
    return false;
  }

  // ───── 조작 ─────
  // 열기/닫기 전환. from: 조작하는 사람 위치
  toggle(d, from) {
    if (d.broken) d.locked = false;
    if (Math.abs(d.a) < 0.05 && d.locked) { this.sound('locked', d); return 'locked'; }
    if (Math.abs(d.a) > 0.3 && Math.abs(d.target) > 0.3) { this.go(d, 0, 2.6); this.sound('close', d); return 'close'; }
    const s = Math.abs(d.a) > 0.05 ? Math.sign(d.a) : this.awaySign(d, from);
    this.go(d, s * MAXA, 2.4); this.sound(Math.abs(d.a) < 0.05 ? 'open' : 'swing', d); return 'open';
  }
  // 살짝 열기: 누르고 있는 동안 조금씩 (dt 마다)
  nudge(d, from, dt) {
    if (d.locked && !d.broken) { if (!d._rattle) { d._rattle = true; this.sound('locked', d); } return false; }
    const s = Math.abs(d.a) > 0.03 ? Math.sign(d.a) : this.awaySign(d, from);
    if (Math.abs(d.a) < 0.03 && !d._creak) { d._creak = true; this.sound('creak', d); }
    const na = Math.max(-MAXA, Math.min(MAXA, d.a + s * 0.55 * dt));
    if (this.blocked(d, na)) return false;
    d.a = na; d.target = na; this.pose(d); return true;
  }
  release(d) { if (d) { d._rattle = false; d._creak = false; } }
  // 발로 차기: 안 잠긴 문은 세게 열림 · 잠긴 문은 40% 확률로 부서져 열림
  kick(d, from) {
    const s = this.awaySign(d, from);
    if (d.locked && !d.broken) {
      d.kickHits++;
      if (this.rand() < 0.28 + d.kickHits * 0.14) { this.breakOpen(d); }
      else { this.sound('kickFail', d); this.noise(d, 14); d.shake = 0.25; return 'hold'; }
    }
    // 반대쪽(내 쪽)으로 열려 있던 문은 내 쪽으로 닫히지 않게 그냥 밀어 둠
    if (Math.abs(d.a) > 0.05 && Math.sign(d.a) !== s) { this.go(d, 0, 6); }
    else this.go(d, s * MAXA, 9);
    this.sound('kick', d); this.noise(d, 22);
    if (d.pair && !d.pair.broken) { d.pair.locked = false; d.pair.broken = d.broken; if (Math.abs(d.pair.a) < 0.05) this.go(d.pair, this.awaySign(d.pair, from) * MAXA, 8); }
    return d.broken ? 'break' : 'kick';
  }
  breakOpen(d) {
    d.broken = true; d.locked = false;
    if (d.leafMesh && d.mat === 'wood') d.leafMesh.material = this.mats.broken;
    if (d.g) { d.g.children[0].rotation.z = (this.rand() - 0.5) * 0.03; d.g.children[0].position.y = -0.012; }   // 부서진 문: 경첩이 헐거워져 살짝 처짐
    this.onBreak?.(d);
  }
  go(d, target, speed) { d.target = target; d.speed = speed; this.moving.add(d); }
  sound(kind, d) { this.onSound?.(kind, d, this.center(d)); }
  noise(d, r) { this.onNoise?.(this.center(d), r); }

  update(dt) {
    for (const d of this.moving) {
      const diff = d.target - d.a;
      if (Math.abs(diff) < 1e-3) { d.a = d.target; this.pose(d); this.moving.delete(d); if (d.target === 0 && d.speed < 5) this.sound('latch', d); continue; }
      const step = Math.sign(diff) * Math.min(Math.abs(diff), d.speed * dt);
      const na = d.a + step;
      if (this.blocked(d, na)) {   // 사람에 걸림: 그 자리에서 멈춤 (세게 찬 문은 살짝 튕겨 나옴)
        if (d.speed > 5) { d.target = d.a - Math.sign(diff) * 0.12; d.speed = 2; this.sound('bump', d); }
        else { d.target = d.a; this.moving.delete(d); }
        continue;
      }
      d.a = na; this.pose(d);
    }
    // 차였는데 버틴 잠긴 문: 잠깐 흔들림
    for (const d of this.list) if (d.shake > 0) {
      d.shake -= dt; const k = Math.max(0, d.shake) * 0.06;
      d.g.position.set(d.hx + (Math.random() - 0.5) * k, d.y, d.hz + (Math.random() - 0.5) * k);
      if (d.shake <= 0) d.g.position.set(d.hx, d.y, d.hz);
    }
  }

  // 화면 가운데가 겨눈 문 (거리 maxD 안). 광선이 문짝에 안 맞으면(열린 문 · 문틀 사이) 문틀 가운데가 앞에 있는 가까운 문
  pick(origin, dir, maxD = 2.1, exclude = null) {
    const h = this.physics.ray(origin, dir, maxD, exclude);
    if (h) { const d = this.byHandle.get(h.collider.handle); if (d) return d; }
    let best = null, bd = 1.6;
    for (const d of this.list) {
      const c = this.center(d), v = c.clone().sub(origin); v.y = 0;
      const dist = v.length(); if (dist > bd || Math.abs(c.y - origin.y) > 1.5) continue;
      if (dist > 0.3 && v.normalize().dot(new THREE.Vector3(dir.x, 0, dir.z).normalize()) < 0.55) continue;
      best = d; bd = dist;
    }
    return best;
  }
  // 멀티 · 저장용 상태
  state(d) { return [d.id, Math.round(d.a * 100), d.locked ? 1 : 0, d.broken ? 1 : 0]; }
  apply([id, a100, lk, br]) { const d = this.list[id]; if (!d) return; d.locked = !!lk; if (br && !d.broken) this.breakOpen(d); this.go(d, a100 / 100, 6); }
  reset() { for (const d of this.list) { d.a = d.target = 0; d.kickHits = 0; this.pose(d); } this.moving.clear(); }
}

// ───── 질감 (한 번만 그림) ─────
function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
let rs = 1234567; const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);
// 나무 무늬목: 세로 결 + 물결 + 옹이 줄 (색 · 굴곡을 같은 그림으로)
function woodCanvas(base, dark) {
  return cv(256, 512, (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 150; i++) {
      const x0 = rnd() * W, a = 2 + rnd() * 6, f = 0.004 + rnd() * 0.01, ph = rnd() * 6, wdt = 0.5 + rnd() * 2.2;
      x.strokeStyle = `rgba(${dark},${0.05 + rnd() * 0.22})`; x.lineWidth = wdt; x.beginPath();
      for (let y = 0; y <= H; y += 8) { const xx = x0 + Math.sin(y * f + ph) * a + Math.sin(y * 0.031 + ph * 2) * 1.2; y ? x.lineTo(xx, y) : x.moveTo(xx, y); }
      x.stroke();
    }
    for (let i = 0; i < 4; i++) {   // 결이 모인 어두운 무늬
      const cx = rnd() * W, cy = rnd() * H; const gr = x.createRadialGradient(cx, cy, 1, cx, cy, 10 + rnd() * 18);
      gr.addColorStop(0, `rgba(${dark},0.35)`); gr.addColorStop(1, `rgba(${dark},0)`); x.fillStyle = gr; x.fillRect(cx - 40, cy - 40, 80, 80);
    }
    const sh = x.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, 'rgba(255,255,255,0.05)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.06)');
    x.fillStyle = sh; x.fillRect(0, 0, W, H);
  });
}
// 도장한 철판: 오렌지 껍질 같은 잔무늬 + 손잡이 · 아래쪽 긁힘과 때
function steelCanvas(base) {
  return cv(256, 512, (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    const id = x.getImageData(0, 0, W, H), D = id.data;
    for (let i = 0; i < D.length; i += 4) { const n = (rnd() - 0.5) * 10; D[i] += n; D[i + 1] += n; D[i + 2] += n; }
    x.putImageData(id, 0, 0);
    const g = x.createLinearGradient(0, H, 0, H * 0.8); g.addColorStop(0, 'rgba(40,34,28,0.35)'); g.addColorStop(1, 'rgba(40,34,28,0)'); x.fillStyle = g; x.fillRect(0, H * 0.8, W, H * 0.2);
    for (let i = 0; i < 34; i++) {   // 긁힘 (옅게 — 짙으면 양쪽 문짝 가운데에 대칭 얼룩처럼 보였음): 손잡이 둘레(오른쪽 가운데)와 발로 차는 아래쪽에 모임
      const hand = rnd() < 0.3, cx = hand ? W * (0.78 + rnd() * 0.2) : rnd() * W, cy = hand ? H * (0.5 + (rnd() - 0.5) * 0.12) : H * (0.85 + rnd() * 0.15);
      const l = 3 + rnd() * 14, an = (rnd() - 0.5) * 1.2;
      x.strokeStyle = rnd() < 0.5 ? 'rgba(70,72,74,0.22)' : 'rgba(230,230,225,0.16)'; x.lineWidth = 0.5 + rnd() * 0.6;
      x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(an) * l, cy + Math.sin(an) * l); x.stroke();
    }
    for (let i = 0; i < 3; i++) { const cx = W * (0.8 + rnd() * 0.15), cy = H * (0.47 + rnd() * 0.06); const gr = x.createRadialGradient(cx, cy, 1, cx, cy, 16); gr.addColorStop(0, 'rgba(50,40,30,0.07)'); gr.addColorStop(1, 'rgba(50,40,30,0)'); x.fillStyle = gr; x.fillRect(cx - 20, cy - 20, 40, 40); }
  });
}
function brushedCanvas() {
  return cv(256, 64, (x, W, H) => { x.fillStyle = '#9c9fa2'; x.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '20,20,20'},${0.05 + rnd() * 0.12})`; x.lineWidth = 0.5; const y = rnd() * H; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y + (rnd() - 0.5) * 2); x.stroke(); } });
}
let MATS = null;
function doorMats() {
  if (MATS) return MATS;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const wood = (base, dark) => { const c = woodCanvas(base, dark), t = tex(c); return std({ map: t, bumpMap: tex(c, false), bumpScale: 0.6, roughness: 0.48, metalness: 0 }); };
  const steel = (base) => { const c = steelCanvas(base), t = tex(c); return std({ map: t, bumpMap: tex(c, false), bumpScale: 0.25, roughness: 0.42, metalness: 0.15 }); };
  const br = tex(brushedCanvas());
  MATS = {
    oak: wood('#a8805a', '70,44,22'), walnut: wood('#6e4a32', '35,20,10'),
    steel: steel('#8e979c'), steelB: steel('#5f7180'), steelG: steel('#6b7563'), alu: std({ color: 0xa9aeb2, roughness: 0.32, metalness: 0.8 }),
    frame: std({ color: 0x9ea4a8, roughness: 0.35, metalness: 0.75 }),
    glass: std({ color: 0x8fa3ad, transparent: true, opacity: 0.26, roughness: 0.04, metalness: 0.2, depthWrite: false }),
    wired: std({ color: 0x95a6ad, transparent: true, opacity: 0.38, roughness: 0.08, metalness: 0.15, depthWrite: false, map: tex(cv(64, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#555'; x.lineWidth = 1; for (let i = 0; i < 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } })) }),
    chrome: std({ color: 0xc8cbce, roughness: 0.18, metalness: 0.95 }),
    plate: std({ color: 0xb4b7ba, map: br, roughness: 0.3, metalness: 0.85 }),
    dark: std({ color: 0x1c1d1f, roughness: 0.55, metalness: 0.3 }),
    rubber: std({ color: 0x151515, roughness: 0.9, metalness: 0 }),
    closer: std({ color: 0x8a8d90, roughness: 0.35, metalness: 0.6 }),
    broken: (() => { const c = woodCanvas('#4a3626', '20,12,6'), t = tex(c); return std({ map: t, bumpMap: tex(c, false), bumpScale: 1.2, roughness: 0.85 }); })(),
  };
  MATS.metal = MATS.steel; MATS.wood = MATS.oak;
  return MATS;
}
// 호실 번호판
const PLATE_GEO = new THREE.BoxGeometry(0.15, 0.06, 0.006);
const plateCache = new Map();
function plateMat(no) {
  if (plateCache.has(no)) return plateCache.get(no);
  const c = cv(160, 64, (x, W, H) => { x.fillStyle = '#2a2d31'; x.fillRect(0, 0, W, H); x.strokeStyle = '#8d9196'; x.lineWidth = 3; x.strokeRect(2, 2, W - 4, H - 4); x.fillStyle = '#e8e8e4'; x.font = 'bold 36px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(no, W / 2, H / 2 + 2); });
  const m = new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.4, metalness: 0.3 });
  const mats = [MATS.dark, MATS.dark, MATS.dark, MATS.dark, m, m]; plateCache.set(no, mats); return mats;
}

// ───── 문짝 모양 (재질 이름 → 합친 geometry) ─────
// 'body' = 문짝 판 (나무 · 철 · 알루미늄 틀) — 경첩 원점, +x 방향으로 폭 w
function buildLeaf(style, w, h) {
  const parts = new Map(), put = (m, g) => { if (!parts.has(m)) parts.set(m, []); parts.get(m).push(g); };
  // 판 조각: 앞뒤 면 UV 를 문짝 전체 기준으로 (여러 조각이어도 결이 이어지게)
  const slab = (m, x0, x1, y0, y1, z0 = -T / 2, z1 = T / 2) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const az = Math.abs(n.getZ(i)) > 0.5; uv.setXY(i, az ? p.getX(i) / w : (p.getZ(i) + p.getX(i)) / w, p.getY(i) / h); }
    put(m, g); return g;
  };
  const cyl = (m, r, len, x, y, z, axis = 'z', seg = 14) => { const g = new THREE.CylinderGeometry(r, r, len, seg); if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(Math.PI / 2); g.translate(x, y, z); put(m, g); return g; };
  const hole = (m, hx0, hx1, hy0, hy1, z0, z1) => {   // 구멍 뚫린 판 = 네 조각
    slab(m, 0, w, 0, hy0, z0, z1); slab(m, 0, w, hy1, h, z0, z1); slab(m, 0, hx0, hy0, hy1, z0, z1); slab(m, hx1, w, hy0, hy1, z0, z1);
  };
  const bead = (m, x0, x1, y0, y1, b = 0.018, dz = 0.006) => {   // 창 둘레 테두리 (양면)
    for (const s of [-1, 1]) { const z0 = s * T / 2, z1 = s * (T / 2 + dz), lo = Math.min(z0, z1), hi = Math.max(z0, z1);
      slab(m, x0 - b, x1 + b, y0 - b, y0, lo, hi); slab(m, x0 - b, x1 + b, y1, y1 + b, lo, hi); slab(m, x0 - b, x0, y0, y1, lo, hi); slab(m, x1, x1 + b, y0, y1, lo, hi); }
  };
  if (style === 'glass') {   // 알루미늄 틀 유리문 + 미는 막대 / 당기는 손잡이
    const fw = 0.07, z0 = -T / 2 - 0.01, z1 = T / 2 + 0.01;
    slab('body', 0, fw, 0, h, z0, z1); slab('body', w - fw, w, 0, h, z0, z1); slab('body', fw, w - fw, h - 0.1, h, z0, z1); slab('body', fw, w - fw, 0, 0.24, z0, z1);
    slab('glass', fw, w - fw, 0.24, h - 0.1, -0.006, 0.006);
    slab('rubber', fw, w - fw, 0.24, 0.255, -0.012, 0.012); slab('rubber', fw, w - fw, h - 0.115, h - 0.1, -0.012, 0.012);
    cyl('chrome', 0.016, w - 0.2, w / 2, 1.0, T / 2 + 0.07, 'x');   // 미는 쪽 가로 막대
    for (const x of [0.12, w - 0.12]) cyl('chrome', 0.009, 0.07, x, 1.0, T / 2 + 0.035);
    cyl('chrome', 0.014, 0.6, w - 0.13, 1.0, -T / 2 - 0.065, 'y');   // 당기는 쪽 세로 손잡이
    for (const y of [0.75, 1.25]) cyl('chrome', 0.008, 0.06, w - 0.13, y, -T / 2 - 0.03);
  } else {
    const steel = style === 'plain' || style === 'window' || style === 'louvre';
    if (style === 'panel') {   // 4판 문: 둘레 틀(두꺼움) + 들어간 판
      const st = 0.12, rt = 0.12, rm = 0.16, rb = 0.22, ym = h * 0.55;
      slab('body', 0, st, 0, h); slab('body', w - st, w, 0, h); slab('body', st, w - st, h - rt, h); slab('body', st, w - st, 0, rb); slab('body', st, w - st, ym - rm / 2, ym + rm / 2);
      slab('body', w / 2 - 0.05, w / 2 + 0.05, rb, ym - rm / 2); slab('body', w / 2 - 0.05, w / 2 + 0.05, ym + rm / 2, h - rt);
      slab('body', st, w - st, rb, h - rt, -T / 2 + 0.012, T / 2 - 0.012);
      for (const [y0, y1] of [[rb, ym - rm / 2], [ym + rm / 2, h - rt]]) for (const [x0, x1] of [[st, w / 2 - 0.05], [w / 2 + 0.05, w - st]]) {   // 판 가장자리 경사 (돋운 판)
        const ix = 0.035; slab('body', x0 + ix, x1 - ix, y0 + ix, y1 - ix, -T / 2 + 0.006, T / 2 - 0.006);
      }
    } else if (style === 'vision' || style === 'window') {
      const vx0 = style === 'vision' ? w - 0.3 : w / 2 - 0.16, vx1 = style === 'vision' ? w - 0.18 : w / 2 + 0.16, vy0 = style === 'vision' ? 1.15 : 1.3, vy1 = style === 'vision' ? 1.85 : 1.75;
      hole('body', vx0, vx1, vy0, vy1, -T / 2, T / 2);
      slab(style === 'window' ? 'wired' : 'glass', vx0, vx1, vy0, vy1, -0.004, 0.004);
      bead(style === 'window' ? 'rubber' : 'chrome', vx0, vx1, vy0, vy1, style === 'window' ? 0.02 : 0.012);
    } else if (style === 'louvre') {   // 아래 환기 그릴
      const lx0 = 0.15, lx1 = w - 0.15, ly0 = 0.3, ly1 = 0.62;
      hole('body', lx0, lx1, ly0, ly1, -T / 2, T / 2);
      for (let y = ly0 + 0.02; y < ly1 - 0.01; y += 0.04) { const g = new THREE.BoxGeometry(lx1 - lx0, 0.035, 0.006); g.rotateX(0.7); g.translate((lx0 + lx1) / 2, y, 0); put('dark', g); }
      bead('dark', lx0, lx1, ly0, ly1, 0.015, 0.004);
    } else slab('body', 0, w, 0, h);
    if (steel) {   // 철문: 가장자리 접힘선 · 킥 플레이트(양면) · 도어 클로저(미는 쪽 위)
      for (const s of [-1, 1]) slab('plate', 0.03, w - 0.03, 0.02, 0.27, s > 0 ? T / 2 : -T / 2 - 0.0025, s > 0 ? T / 2 + 0.0025 : -T / 2);
      slab('closer', 0.08, 0.36, h - 0.13, h - 0.07, T / 2, T / 2 + 0.06);
      cyl('closer', 0.022, 0.07, 0.1, h - 0.1, T / 2 + 0.03, 'x');
      slab('closer', 0.32, 0.34, h - 0.06, h - 0.02, T / 2 + 0.03, T / 2 + 0.045);
    } else {   // 나무문: 아래 킥 플레이트(미는 쪽)만
      slab('plate', 0.04, w - 0.04, 0.02, 0.22, T / 2, T / 2 + 0.002);
    }
    // 레버 손잡이 (양면) + 잠금 실린더 + 장식판
    const hx = w - 0.075;
    for (const s of [-1, 1]) {
      const zf = s * T / 2;
      slab('chrome', hx - 0.022, hx + 0.022, 0.82, 1.08, Math.min(zf, zf + s * 0.007), Math.max(zf, zf + s * 0.007));   // 긴 장식판
      cyl('chrome', 0.017, 0.05, hx, 1.0, zf + s * 0.03);                      // 레버 목
      const lev = new THREE.CapsuleGeometry(0.011, 0.11, 4, 10); lev.rotateZ(Math.PI / 2); lev.translate(hx - 0.06, 1.0, zf + s * 0.055); put('chrome', lev);
      cyl('chrome', 0.014, 0.012, hx, 0.88, zf + s * 0.012);                  // 잠금 실린더
      const kh = new THREE.BoxGeometry(0.0035, 0.012, 0.004); kh.translate(hx, 0.88, zf + s * 0.019); put('dark', kh);
    }
    // 경첩 3개 (경첩 쪽 모서리, 한쪽 면에 마디가 보임)
    for (const y of [0.22, h / 2 + 0.1, h - 0.22]) {
      cyl('chrome', 0.008, 0.1, 0.0, y, T / 2 + 0.004, 'y', 10);
      for (const yy of [y - 0.052, y + 0.052]) cyl('chrome', 0.0085, 0.006, 0.0, yy, T / 2 + 0.004, 'y', 10);
      slab('chrome', 0.004, 0.035, y - 0.05, y + 0.05, T / 2, T / 2 + 0.002);
    }
  }
  return [...parts].map(([m, gs]) => [m, mergeGeometries(gs.map(g => g.index ? g.toNonIndexed() : g))]);
}
