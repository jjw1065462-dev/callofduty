// 강습 작전 투입·탈출 연출
//   · 수송기 화물칸 (빨간 불 → 초록 불) → 뒷문으로 뛰어내림 (1인칭: 몸이 앞으로 쏠리며 아래를 봄)
//   · 자유 낙하 (바람 줄기·흔들림) → 고도 55m 또는 점프 키로 낙하산 (오른손이 가슴 손잡이를 당김 → 펼쳐지며 덜컹)
//   · 낙하산 조종 (양손이 조종줄을 쥠, 도는 쪽 손이 내려감) → 착지하면 낙하산이 앞으로 무너지고 총을 다시 듦
//   · 탈출: 다목적 헬기 (주 회전날개·꼬리 회전날개·스키드·열린 옆문)
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.15, ...o });
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
function box(g, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }
function cyl(g, r0, r1, h, m, x, y, z, rx = 0, ry = 0, rz = 0, seg = 12) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }
const noShadow = (g) => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); return g; };

// ── 수송기 (앞 = +z). 화물칸 바닥 y 0, 뒷문 경첩 z -6.5 ──
export function planeModel() {
  const g = new THREE.Group();
  const skin = mat(0x4b5247, { roughness: 0.8 }), inner = mat(0x3a3f3a, { roughness: 0.95, emissive: 0x2a0606 }), floor = mat(0x2a2c2a, { roughness: 0.95, emissive: 0x1a0404 });
  const dark = mat(0x1d1f1e), glass = mat(0x10181e, { metalness: 0.9, roughness: 0.15 });
  const W = 3.4, H = 2.7, L = 14, z0 = -6.5, zc = z0 + L / 2;
  box(g, W, 0.12, L, floor, 0, -0.06, zc);                                 // 바닥
  box(g, 0.12, H, L, inner, -W / 2, H / 2, zc); box(g, 0.12, H, L, inner, W / 2, H / 2, zc);   // 옆벽
  box(g, W, 0.12, L, inner, 0, H, zc);                                      // 천장
  box(g, W, H, 0.12, inner, 0, H / 2, z0 + L);                              // 앞 칸막이
  for (let z = z0 + 1; z < z0 + L; z += 1.3) for (const sx of [-1, 1]) box(g, 0.12, H, 0.14, dark, sx * (W / 2 - 0.1), H / 2, z);   // 늑골
  for (const sx of [-1, 1]) { box(g, 0.45, 0.08, L - 2.5, dark, sx * 1.35, 0.45, zc + 1); box(g, 0.06, 0.45, L - 2.5, dark, sx * 1.12, 0.65, zc + 1); }   // 양쪽 의자
  cyl(g, 0.02, 0.02, L, mat(0x9a9a90, { metalness: 0.7 }), 0.6, H - 0.25, zc, Math.PI / 2, 0, 0, 6);   // 고정줄 케이블
  // 겉모습: 둥근 동체 위아래 덮개, 코, 날개, 엔진, 꼬리
  box(g, W + 0.3, 0.5, L, skin, 0, H + 0.25, zc); box(g, W + 0.3, 0.5, L, skin, 0, -0.35, zc);
  for (const sx of [-1, 1]) box(g, 0.2, H + 1, L, skin, sx * (W / 2 + 0.15), H / 2 - 0.1, zc);
  const nose = cyl(g, 0.4, 1.9, 4.2, skin, 0, 1.2, z0 + L + 2.1, Math.PI / 2, 0, 0, 14); nose.scale.z = 0.8;
  box(g, 1.8, 0.5, 0.9, glass, 0, 2.1, z0 + L + 0.9, 0.5, 0, 0);
  box(g, 34, 0.35, 3.6, skin, 0, H + 0.55, zc + 2);                          // 높은 날개
  for (const sx of [-1, 1]) for (const ex of [5.5, 10.5]) {
    cyl(g, 0.55, 0.5, 3.2, skin, sx * ex, H + 0.1, zc + 3.2, Math.PI / 2, 0, 0, 10);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.1, 20), new THREE.MeshBasicMaterial({ color: 0x8a9096, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    disc.position.set(sx * ex, H + 0.1, zc + 4.85); g.add(disc);
  }
  // 꼬리: 뒷문 위로 올라가는 동체 + 수직·수평 꼬리날개
  box(g, W + 0.3, 0.4, 7, skin, 0, H + 0.4, z0 - 3.2, -0.12, 0, 0);
  box(g, 0.3, 5, 3.6, skin, 0, H + 3, z0 - 5.6, 0.25, 0, 0);
  box(g, 11, 0.25, 2.6, skin, 0, H + 1.2, z0 - 5.8);
  // 뒷문 경사로 (내려가 있음) + 문 위 신호등
  const ramp = box(g, W - 0.2, 0.12, 3.4, floor, 0, -0.9, z0 - 1.6, -0.55, 0, 0);
  const red = box(g, 0.22, 0.22, 0.08, glow(0xff2a1a), -0.9, H - 0.35, z0 + 0.15);
  const green = box(g, 0.22, 0.22, 0.08, glow(0x1a2a1a), 0.9, H - 0.35, z0 + 0.15);
  box(g, 0.5, 0.4, 0.06, dark, 0, H - 0.35, z0 + 0.2);
  noShadow(g);
  return { g, red, green, inner, floor, ramp };
}

// ── 다목적 헬기 (앞 = +z, 스키드 밑 y 0) ──
export function heliModel() {
  const g = new THREE.Group();
  const skin = mat(0x3e4a3c, { roughness: 0.7, metalness: 0.25 }), dark = mat(0x1b1e1c), glass = mat(0x13202a, { metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.85 });
  const steel = mat(0x5b6066, { metalness: 0.6, roughness: 0.45 }), inside = mat(0x262a27, { emissive: 0x0c0d0c });
  box(g, 2.3, 1.9, 4.2, skin, 0, 1.75, 0);                     // 객실
  box(g, 2.12, 1.72, 3.6, inside, 0, 1.75, -0.1);              // 열린 문 안쪽
  for (const sx of [-1, 1]) box(g, 0.04, 1.5, 2.2, dark, sx * 1.16, 1.7, -0.3);   // 문 틈 (열린 문 자리)
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass); nose.rotation.x = Math.PI / 2; nose.scale.set(0.95, 1.5, 0.85); nose.position.set(0, 1.75, 2.1); g.add(nose);
  box(g, 2.0, 0.5, 1.0, skin, 0, 0.95, 2.5);
  box(g, 1.6, 0.7, 2.2, skin, 0, 2.95, -0.3);                 // 엔진 덮개
  cyl(g, 0.55, 0.22, 6.5, skin, 0, 2.35, -5.2, Math.PI / 2 - 0.06, 0, 0, 10);   // 꼬리 붐
  box(g, 0.14, 1.7, 1.0, skin, 0, 3.0, -8.2, -0.3, 0, 0);      // 수직 꼬리
  box(g, 2.2, 0.08, 0.6, skin, 0, 2.3, -7.4);                  // 수평 꼬리
  for (const sx of [-1, 1]) {   // 스키드
    cyl(g, 0.06, 0.06, 4.4, steel, sx * 1.25, 0.05, 0.2, Math.PI / 2, 0, 0, 6);
    for (const z of [-0.9, 1.2]) cyl(g, 0.05, 0.05, 1.0, steel, sx * 1.1, 0.5, z, 0, 0, sx * 0.35, 6);
  }
  cyl(g, 0.12, 0.12, 0.6, steel, 0, 3.5, -0.3, 0, 0, 0, 8);    // 마스트
  const rotor = new THREE.Group(); rotor.position.set(0, 3.82, -0.3); g.add(rotor);
  for (let i = 0; i < 4; i++) box(rotor, 0.28, 0.04, 7.6, dark, Math.sin(i * Math.PI / 2) * 3.8, 0, Math.cos(i * Math.PI / 2) * 3.8, 0, i * Math.PI / 2, 0);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(7.6, 32), new THREE.MeshBasicMaterial({ color: 0x8f989e, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.copy(rotor.position); g.add(disc);
  const tail = new THREE.Group(); tail.position.set(0.2, 3.2, -8.3); g.add(tail);
  for (let i = 0; i < 2; i++) box(tail, 0.03, 1.5, 0.12, dark, 0, 0, 0, i * Math.PI / 2, 0, 0);
  box(g, 0.1, 0.1, 0.1, glow(0xff3030), -1.2, 2.2, 1.0); box(g, 0.1, 0.1, 0.1, glow(0x30ff60), 1.2, 2.2, 1.0);
  const strobe = box(g, 0.12, 0.08, 0.12, glow(0xffffff), 0, 3.1, -1.4);
  noShadow(g);
  return { g, rotor, tail, strobe };
}

// ── 낙하산 (램에어 날개형) · 줄은 어깨 높이(원점)로 모임 ──
function canopyModel() {
  const g = new THREE.Group(), wing = new THREE.Group(); wing.position.set(0, 5.0, -1.8); g.add(wing);
  const geo = new THREE.BoxGeometry(7.2, 0.5, 2.6, 14, 1, 2), p = geo.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, p.getY(i) * (0.5 + 0.5 * (1 - Math.abs(x) / 3.6)) - (x * x) * 0.075 + (z > 0 ? 0.08 : 0));
    const cell = Math.floor((x + 3.6) / 7.2 * 7);
    const c = new THREE.Color(cell % 2 ? 0x8a9460 : 0x6e7a48); col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  wing.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x3a3a26 })));
  // 줄: 날개 밑 앞·뒤 7곳씩 → 좌우 어깨
  const pts = [];
  for (const z of [-1.1, 1.0]) for (let k = 0; k < 7; k++) {
    const x = -3.3 + k * 1.1, y = 5.0 - 0.2 - x * x * 0.075, sx = x < 0 ? -0.24 : 0.24;
    pts.push(x, y, -1.8 + z, sx, 0.05, 0);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2b2b26, transparent: true, opacity: 0.8 })));
  noShadow(g);
  return { g, wing };
}

// ── 1인칭 팔 (낙하 중에만): 어깨·손 위치만 주면 팔꿈치를 굽혀 두 토막으로 그림 ──
function armRig() {
  const g = new THREE.Group();
  const sleeve = mat(0x4d5536, { roughness: 0.95 }), glove = mat(0x1c1c1a, { roughness: 0.8 });
  const unit = new THREE.CylinderGeometry(1, 1, 1, 8); unit.translate(0, 0.5, 0);
  const arms = [-1, 1].map(side => {
    const up = new THREE.Mesh(unit, sleeve), lo = new THREE.Mesh(unit, sleeve);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.095, 0.1), glove);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.05, 8), glove);
    g.add(up, lo, hand, cuff);
    return { side, up, lo, hand, cuff, h: V(side * 0.5, -0.1, -0.5), tgt: V() };
  });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2b2b26 })); lines.frustumCulled = false; g.add(lines);
  g.traverse(o => { o.frustumCulled = false; o.renderOrder = 5; });
  noShadow(g); g.visible = false;
  return { g, arms, lines };
}
const _a = V(), _b = V(), _e = V(), _d = V(), _q = new THREE.Quaternion(), UP = V(0, 1, 0);
function limb(m, a, b, r) { _d.subVectors(b, a); const L = _d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, _d.normalize()); m.scale.set(r, L, r); }

const ALT_PLANE = 165, ALT_RE = 125, OPEN_AT = 52, PLANE_SPD = 52;

export class Insertion {
  // ctx: { scene, camera, player, audio, effects, hud, physics }
  constructor(ctx) {
    this.c = ctx; this.on = false; this.hideVM = false; this.camPos = null; this.roll = 0; this.kick = 0; this.fovAdd = 0;
    this.root = new THREE.Group(); ctx.scene.add(this.root);
    this.plane = planeModel(); this.plane.g.visible = false; this.root.add(this.plane.g);
    this.canopy = canopyModel(); this.canopy.g.visible = false; this.root.add(this.canopy.g);
    this.rig = armRig(); this.root.add(this.rig.g);
    this.heli = heliModel(); this.heli.g.visible = false; this.root.add(this.heli.g);
    this.dead = [];   // 착지 뒤 무너지는 낙하산들
    this.tmp = V(); this.cp = V();
  }
  // g: 내릴 땅 지점, first: 첫 투입 (재투입은 짧게)
  begin(g, yaw, first) {
    const { player } = this.c;
    this.on = true; this.stage = 'plane'; this.t = 0; this.g = g.clone(); this.first = first;
    const alt = g.y + (first ? ALT_PLANE : ALT_RE);
    this.jumpAt = first ? 4.4 : 2.6; this.greenAt = this.jumpAt - 1.3; this.pt = 0;
    // 수송기는 목표 쪽을 등지고 지나감 → 뒷문(뒤)을 보면 목표 방향
    this.dir = V(-Math.sin(yaw), 0, -Math.cos(yaw)).negate();
    const ty = Math.atan2(this.dir.x, this.dir.z);
    const P = this.plane; P.g.visible = true; P.g.rotation.set(0, ty, 0);
    // 뛰어내리는 순간(점프 0.8초 뒤) 경사로 끝이 목표 위에 오도록 출발점 잡기
    const lead = (this.jumpAt + 0.8) * PLANE_SPD - 10.2;
    this.p0 = V(g.x, alt, g.z).addScaledVector(this.dir, -lead);
    P.g.position.copy(this.p0);
    this.setLight(false);
    player.hold = true; player.chute = null; player.chuteLanded = false; player.chuteOpen = false;
    player.yaw = ty; player.pitch = -0.08;
    this.hideVM = false; this.camPos = V(); this.kick = 0; this.roll = 0; this.fovAdd = 0;
    this.place();
    this.c.audio.planeHum?.(first ? 6 : 4);
  }
  setLight(go) {
    const P = this.plane; this.green = go;
    P.red.material.color.setHex(go ? 0x2a0a08 : 0xff2a1a); P.green.material.color.setHex(go ? 0x30ff50 : 0x0a1a0c);
    P.inner.emissive.setHex(go ? 0x062a0a : 0x2a0606); P.floor.emissive.setHex(go ? 0x041a06 : 0x1a0404);
  }
  // 수송기 안: 화물칸 바닥 위, 뒷문 쪽을 보고 섬. 몸통도 같이 옮김 (적·소리 기준점)
  local(lx, ly, lz, out) { const P = this.plane.g; return out.set(lx, ly, lz).applyEuler(P.rotation).add(P.position); }
  place() {
    const { player } = this.c;
    this.local(0, 1.62, -3.6, this.camPos);
    player.body.setTranslation({ x: this.camPos.x, y: this.camPos.y - 1.62 + player.hh + 0.35, z: this.camPos.z }, true);
  }
  // 점프 키·사격으로 초록 불 뒤 바로 뛰기
  wantJump() { if (this.stage === 'plane' && this.t > this.greenAt) this.jumpAt = Math.min(this.jumpAt, this.t); }
  update(dt, fire = false) {
    const P = this.plane;
    if (P.g.visible) {   // 수송기는 뛰어내린 뒤에도 계속 날아감
      this.pt += dt; P.g.position.copy(this.p0).addScaledVector(this.dir, PLANE_SPD * this.pt);
      if (this.pt > 24) P.g.visible = false;
    }
    for (let i = this.dead.length - 1; i >= 0; i--) {   // 무너진 낙하산: 앞으로 쓰러지며 땅에 깔림 → 몇 초 뒤 치움
      const D = this.dead[i]; D.t += dt; const k = Math.min(1, D.t / 1.6), e = k * k * (3 - 2 * k);
      D.g.rotation.x = -1.45 * e; D.g.position.y = D.y - 0.6 * e; D.wing.scale.set(1, 1 - 0.7 * e, 1 - 0.3 * e);
      if (D.t > 7) { this.root.remove(D.g); this.dead.splice(i, 1); }
    }
    if (!this.on) return null;
    const { player, audio, effects, hud, camera } = this.c;
    this.t += dt;
    let res = null;
    if (this.stage === 'plane') {
      if (player.jumpQueued || fire) { player.jumpQueued = false; this.wantJump(); }
      if (!this.green && this.t >= this.greenAt) { this.setLight(true); audio.hudBlip?.(2); }
      hud.waveBanner(this.green ? '초록 불 · 점프! [점프]' : '강하 대기 · 빨간 불');
      this.place();
      // 화물칸 흔들림
      this.roll = Math.sin(this.t * 1.7) * 0.012; this.kick = Math.sin(this.t * 2.3) * 0.006;
      if (this.t >= this.jumpAt) { this.stage = 'jump'; this.st = 0; audio.throwWhoosh?.(); this.jp = player.pitch; }
    } else if (this.stage === 'jump') {
      // 0.8초: 뒷문 끝까지 달려 나가며 몸이 앞으로 쏠림 → 아래를 내려다봄
      this.st += dt; const k = Math.min(1, this.st / 0.8), e = k * k;
      this.local(0, 1.62 - 2.2 * e - (k > 0.55 ? (k - 0.55) * 4 : 0), -3.6 - 6.6 * k, this.camPos);
      player.pitch = this.jp + (-1.05 - this.jp) * (k * k * (3 - 2 * k));
      this.roll = Math.sin(k * Math.PI) * 0.18; this.hideVM = k > 0.35;
      player.body.setTranslation({ x: this.camPos.x, y: this.camPos.y - 1.62 + player.hh + 0.35, z: this.camPos.z }, true);
      if (k >= 1) {
        this.stage = 'free'; this.st = 0; this.camPos = null; player.jumpQueued = false;
        player.hold = false; player.chute = 'free'; player.chuteOpen = false; player.vel.set(0, -3, 0);
        player.computeEye(player.currEye); player.prevEye.copy(player.currEye);
        hud.waveBanner(null); audio.windRush?.(1);
        this.rig.g.visible = true; this.pose = 'free';
      }
    } else if (this.stage === 'free') {
      this.st += dt;
      const alt = this.altitude();
      hud.waveBanner(`자유 낙하 · 고도 ${Math.round(alt)}m · [점프] 낙하산`);
      this.roll = Math.sin(this.st * 9) * 0.02 + (Math.random() - 0.5) * 0.02; this.kick = (Math.random() - 0.5) * 0.015;
      this.fovAdd = Math.min(10, this.st * 6);
      this.guide(dt, 3);
      this.wind(Math.min(1, -player.vel.y / 40));
      if ((player.chuteOpen && this.st > 1.2) || alt < OPEN_AT || player.chuteLanded) this.openChute();
      player.chuteOpen = false;
    } else if (this.stage === 'open' || this.stage === 'chute') {
      this.st += dt;
      if (this.stage === 'open') {
        const k = Math.min(1, this.st / 2.0);
        // 펼쳐지면 고개를 들어 낙하산을 확인 → 다시 앞을 봄
        if (this.st > 0.3) {
          const u = Math.min(1, (this.st - 0.3) / 1.7), sm = (a) => a * a * (3 - 2 * a);
          if (this.p0p == null) this.p0p = player.pitch;
          player.pitch = u < 0.4 ? this.p0p + (1.0 - this.p0p) * sm(u / 0.4) : u < 0.6 ? 1.0 : 1.0 + (-0.25 - 1.0) * sm((u - 0.6) / 0.4);
        }
        if (this.st > 0.25 && !this.canopy.g.visible) {   // 펼쳐짐: 덜컹 + 펄럭
          this.canopy.g.visible = true; audio.chuteOpen?.(); effects.shake = Math.max(effects.shake, 1.4);
          player.vel.y = Math.max(player.vel.y, -16); this.kickV = 0.5;
        }
        const s = Math.max(0, Math.min(1, (this.st - 0.25) / 0.6)), o = 1 + Math.sin(s * Math.PI) * 0.12;
        this.canopy.wing.scale.set((0.15 + 0.85 * s) * o, 0.4 + 0.6 * s, 0.3 + 0.7 * s);
        this.fovAdd *= 1 - Math.min(1, dt * 4);
        if (this.st > 0.9) this.pose = 'chute';
        if (k >= 1) { this.stage = 'chute'; this.p0p = null; }
      }
      this.kickV = (this.kickV || 0) * Math.exp(-dt * 3.5); this.kick = this.kickV * Math.sin(this.st * 14) * 0.25 + this.kickV * 0.3;
      this.roll += ((this.steer || 0) * -0.08 - this.roll) * Math.min(1, dt * 3);
      const alt = this.altitude();
      if (this.stage === 'chute') hud.waveBanner(`낙하산 · 고도 ${Math.round(alt)}m`);
      this.guide(dt, 2.5);
      this.wind(0.25);
      // 낙하산은 몸 위에서 진행 방향을 따라 천천히 돎
      const C = this.canopy.g; player.eye(1, this.cp); C.position.set(this.cp.x, this.cp.y - 0.3, this.cp.z);
      const hv = Math.hypot(player.vel.x, player.vel.z), hd = hv > 0.8 ? Math.atan2(-player.vel.x, -player.vel.z) : player.yaw;
      let dy = hd - C.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); C.rotation.y += dy * Math.min(1, dt * 1.5);
      C.rotation.z = (this.steer || 0) * 0.12;
      if (player.chuteLanded) res = this.landed();
    }
    // 수송기는 카메라 배치 뒤에 움직였으므로 시점을 여기서 다시 맞춤 (안 그러면 한 프레임 뒤처져 기체 밖에 있게 됨)
    if (this.camPos && this.on) { camera.position.copy(this.camPos); camera.updateMatrixWorld(); }
    if (this.rig.g.visible) this.animArms(dt);
    return res;
  }
  altitude() {
    const { player, physics } = this.c, p = player.body.translation(), f = player.feetY();
    if ((this.rayT = (this.rayT || 0) - 1) <= 0) {
      this.rayT = 6;
      const h = physics.ray({ x: p.x, y: f - 0.2, z: p.z }, { x: 0, y: -1, z: 0 }, 400);
      this.gy = h ? h.point.y : this.g.y;
    }
    return Math.max(0, f - this.gy);
  }
  // 목표 지점에서 12m 넘게 벗어나면 살짝 끌어당김 (손으로 조종하면 그 안에서는 자유)
  guide(dt, spd) {
    const { player } = this.c, p = player.body.translation();
    const dx = this.g.x - p.x, dz = this.g.z - p.z, d = Math.hypot(dx, dz);
    this.steer = (this.steer || 0) * Math.exp(-dt * 4);
    const right = V(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    this.steer += (right.x * player.vel.x + right.z * player.vel.z) / 4.5 * Math.min(1, dt * 4);
    if (d > 12) { const k = Math.min(1.6, (d - 12) / 20) * spd * dt * 1.5; player.vel.x += dx / d * k; player.vel.z += dz / d * k; }
  }
  wind(k) {
    const { effects, camera } = this.c;
    if (Math.random() < k * 0.9) {
      const p = camera.position.clone().add(V((Math.random() - 0.5) * 6, -3 - Math.random() * 3, (Math.random() - 0.5) * 6));
      effects.emit(p, { vel: [0, 30 + 25 * k, 0], life: 0.22, size: [0.04, 0.04], tex: 'spark', additive: true, color: 0xffffff, opacity: 0.5 });
    }
  }
  openChute() {
    const { player, audio } = this.c;
    this.stage = 'open'; this.st = 0; this.pose = 'pull'; this.p0p = null;
    player.chute = 'open';
    audio.windRush?.(0);
    const C = this.canopy.g; C.rotation.set(0, player.yaw, 0); this.canopy.wing.scale.set(0.15, 0.4, 0.3);
    void audio;
  }
  landed() {
    const { player, audio, effects } = this.c;
    this.on = false; this.stage = null; this.camPos = null; this.roll = 0; this.kick = 0; this.fovAdd = 0; this.hideVM = false;
    this.rig.g.visible = false; player.chute = null; player.hold = false; player.chuteLanded = false;
    const C = this.canopy.g;
    if (C.visible) {   // 무너질 사본을 남기고 원래 것은 숨김
      const D = canopyModel(); D.g.position.copy(C.position).setY(player.feetY()); D.g.rotation.y = C.rotation.y; this.root.add(D.g);
      this.dead.push({ g: D.g, wing: D.wing, t: 0, y: player.feetY() });
      C.visible = false;
    }
    const p = player.position(); p.y = player.feetY();
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; effects.emit(p.clone().setY(p.y + 0.2), { vel: [Math.cos(a) * 2.5, 0.4, Math.sin(a) * 2.5], life: 1.0, size: [0.4, 1.4], tex: 'dust', color: 0x8d8576, opacity: 0.5, drag: 2.5 }); }
    audio.land?.(1);
    return 'landed';
  }
  cancel() {
    const { player } = this.c;
    this.on = false; this.stage = null; this.camPos = null; this.hideVM = false; this.roll = 0; this.kick = 0; this.fovAdd = 0;
    this.rig.g.visible = false; this.canopy.g.visible = false; this.plane.g.visible = false;
    player.hold = false; player.chute = null;
  }
  // main 의 카메라 배치 뒤에 덮어쓰기
  applyCam(camera) {
    if (!this.on) return;
    if (this.camPos) camera.position.copy(this.camPos);
    camera.rotation.x += this.kick; camera.rotation.z += this.roll;
    if (this.fovAdd) camera.fov += this.fovAdd * 0.1;
  }
  // 팔 자세: 어깨는 카메라 기준 고정, 손 목표점으로 부드럽게
  animArms(dt) {
    const { camera, player } = this.c, R = this.rig;
    R.g.position.copy(camera.position); R.g.quaternion.copy(camera.quaternion);
    const st = this.st || 0, ln = [];
    for (const A of R.arms) {
      const s = A.side;
      if (this.pose === 'free') A.tgt.set(s * 0.78, 0.02 + Math.sin(st * 7 + s) * 0.02, -0.85);
      else if (this.pose === 'pull') {   // 오른손: 가슴 손잡이 → 바깥으로 당김, 왼손은 그대로 균형
        if (s > 0) { const k = Math.min(1, st / 0.25); A.tgt.set(k < 1 ? 0.16 : 0.6, k < 1 ? -0.38 : -0.08, k < 1 ? -0.5 : -0.8); }
        else A.tgt.set(-0.75, 0.0, -0.85);
      } else {   // 조종줄: 머리 위 양쪽, 도는 쪽이 아래로
        const pull = Math.max(0, -s * (this.steer || 0)) + (player.chuteFlare || 0);
        A.tgt.set(s * 0.36, 0.36 - Math.min(0.45, pull * 0.45), -0.82);
      }
      A.h.lerp(A.tgt, Math.min(1, dt * (this.pose === 'pull' ? 16 : 7)));
      const sh = _a.set(s * 0.22, -0.36, 0.25);
      // 팔꿈치: 어깨-손 중간에서 바깥·아래로 굽힘
      _e.addVectors(sh, A.h).multiplyScalar(0.5).add(_b.set(s * 0.12, -0.12, 0.04));
      limb(A.up, sh, _e, 0.042); limb(A.lo, _e, A.h, 0.034);
      A.hand.position.copy(A.h); A.hand.quaternion.copy(A.lo.quaternion);
      A.cuff.position.lerpVectors(_e, A.h, 0.86); A.cuff.quaternion.copy(A.lo.quaternion);
      if (this.pose === 'chute') ln.push(A.h.x, A.h.y + 0.05, A.h.z, A.h.x * 1.6, A.h.y + 3, A.h.z - 1.2);
      else ln.push(0, 0, 0, 0, 0, 0);
    }
    const pa = R.lines.geometry.attributes.position; pa.array.set(ln); pa.needsUpdate = true;
    R.lines.visible = this.pose === 'chute';
    void _q;
  }
}
