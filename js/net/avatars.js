// 동료 아바타 (M1): 다른 플레이어를 3인칭 대원으로 그림
//   몸: 고른 대원의 실사 모델 (레이스 180cm / 베어 190cm / 불워크 205cm, enemies/operatorModel.js). 다 받기 전이나 못 받으면 기본 'player' 병사를 키 · 덩치만 바꿔서 세움
//   움직임: 받은 상태를 100ms 뒤에서 앞뒤 두 개 사이 보간 (늦으면 200ms 까지만 앞으로 예측, 3m 넘게 어긋나면 순간이동)
//   하체: 이동 속도로 대기 · 걷기 · 달리기 섞기 (뒷걸음은 걷기를 거꾸로) · 앉기/엎드리기 → 앉은 자세
//   상체: 받은 시선 pitch 로 총을 겨눔
//   이름표: 분대 색 점 + 이름 첫 글자 + 번호(방장 1), 120m 넘거나 벽 뒤면 분대 색 마름모 + 같은 표시
import * as THREE from 'three';
import { Soldier } from '../enemies/soldier.js';
import { loadOperator, operatorNow, preloadOperator } from '../enemies/operatorModel.js';
import { SQUAD, tagOf } from './net.js';
import { opById } from '../meta/operators.js';
import { canopyModel } from '../modes/insertion.js';
import { packMesh, packCount } from '../modes/dropPod.js';
import { PACKS } from '../weapons/config.js';
import { skinMeshes } from '../weapons/gunSkins.js';

const DELAY = 100, MAX_EXTRA = 200, SNAP = 3, GONE = 6000;   // GONE: 급습에서 이만큼 소식이 없으면 감춤 (멈춘 몸이 남지 않게)
const BUILD = { base: [1, 1], heavy: [1.055, 1.1], colossal: [1.14, 1.24] };   // [키, 너비] (너비는 기본 병사로 대신 세울 때만)
const GEAR = { base: [-0.285, -0.44], heavy: [-0.28, -0.46], colossal: [-0.31, -0.51] };   // [배낭, 방패] 앞뒤 자리: 등판 · 가슴 두께만큼 물림
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

function plateTex(tag, color) {   // 분대 색 점 + 짧은 표시 (첫 글자 + 번호)
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  x.font = '800 60px system-ui, sans-serif'; x.textBaseline = 'middle';
  const w = Math.min(240, x.measureText(tag).width + 74);
  x.fillStyle = 'rgba(8,10,12,.55)'; x.beginPath(); if (x.roundRect) x.roundRect(128 - w / 2, 22, w, 84, 16); else x.rect(128 - w / 2, 22, w, 84); x.fill();
  x.fillStyle = color; x.beginPath(); x.arc(128 - w / 2 + 32, 64, 13, 0, 7); x.fill();
  x.fillStyle = '#f2f2ee'; x.fillText(tag, 128 - w / 2 + 56, 67, w - 62);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function diamondTex(color, tag) {   // 멀거나 벽 뒤: 분대 색 마름모 + 아래에 짧은 표시
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.font = '800 30px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.7)';
  x.strokeText(tag, 64, 104); x.fillStyle = '#f2f2ee'; x.fillText(tag, 64, 104);
  x.translate(64, 44); x.rotate(Math.PI / 4); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(-22, -22, 44, 44); x.fillStyle = color; x.fillRect(-17, -17, 34, 34);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
const RF_TIP = new THREE.Vector3(0.03, 0.02, -0.42), HG_TIP = new THREE.Vector3(0, 0.005, -0.13), _v = new THREE.Vector3(), _d = new THREE.Vector3();
let _glow = null;
const glowTex = () => { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,250,235,.75)'); g.addColorStop(0.5, 'rgba(255,240,210,.16)'); g.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return _glow = new THREE.CanvasTexture(c); };
const sprite = (map) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, transparent: true })); s.renderOrder = 999; return s; };

// 네트워크 상태로 움직이는 '뇌' (Soldier 가 B.update · speed · run · crouch · faceYaw · aim 을 읽음)
class NetBrain {
  constructor() { this.on = true; this.speed = 0; this.run = false; this.crouch = 0; this.faceYaw = 0; this.aim = 1; this.back = false; }
  update() {}
  reset() {}
  shotBy() {}
}

export class Avatar {
  constructor(scene, tpl, slot, info, physics) {
    this.slot = slot; this.scene = scene; this.base = tpl; this.physics = physics; this.eye = null;   // eye: 보는 카메라 자리 (거리별 면 수)
    this.makeBody(operatorNow(opById(info.op).id) || tpl);
    this.target = new THREE.Vector3();
    this.cur = null; this.crouchK = 0;
    this.plate = sprite(null); this.dia = sprite(null); scene.add(this.plate, this.dia);
    this.setInfo(info);
  }
  // 몸 만들기 · 바꾸기 (자리와 상태는 그대로 이어 감)
  makeBody(tpl) {
    const o = this.s, s = this.s = new Soldier(this.scene, tpl, { p: [0, -50, 0], yaw: 0 }, 10 + this.slot, { physics: this.physics });   // physics: 쓰러질 때 래그돌 · 총 떨어뜨리기에만
    s.ring.visible = false; s.hitMeshes.length = 0; s.brain = o?.brain || new NetBrain(); s.manual = true; s.lodEye = this.eye; this.next = null;
    if (!o) return;
    s.root.position.copy(o.root.position); s.root.rotation.copy(o.root.rotation); s.root.visible = o.root.visible; s.rifle.visible = o.rifle.visible;
    s.down = o.down; s.downSide = o.downSide; s.downK = o.downK; if (this.shG) { s.body.add(this.shG); s.shieldG = this.shG; }
    this.packG = null; this.packK = undefined; this.dropBody(o);
  }
  dropBody(o) { if (!o.alive) o.reset?.(false); o.mixer.stopAllAction(); this.scene.remove(o.root); o.model.traverse(m => { if (m.isSkinnedMesh) m.skeleton.dispose(); }); }
  // 고른 대원의 몸: 받아 둔 것이 있으면 바로, 없으면 받는 대로 (쓰러져 있는 동안은 일어선 뒤에 바꿈)
  wear(id) {
    const t = operatorNow(id); if (t) { if (this.s.tpl !== t) this.next = t; return; }
    loadOperator(id, this.base).then(t => { if (!this.gone && opById(this.info.op).id === id && this.s.tpl !== t) this.next = t; }).catch(e => console.warn('operator body', e));
  }
  swap() { if (this.next && this.s.alive) { this.makeBody(this.next); this.fit(); } }
  fit() { const b = BUILD[opById(this.info.op).id] || BUILD.base, own = !!this.s.tpl.op; this.h = b[0]; if (own) this.s.body.scale.set(1, 1, 1); else this.s.body.scale.set(b[1], b[0], b[1]); }
  setInfo(info) {
    const key = info.name + '|' + info.op;
    if (key === this.key) return; this.key = key; this.info = info;
    const op = opById(info.op), col = SQUAD[this.slot % SQUAD.length].css;
    this.wear(op.id); this.swap(); this.fit();
    this.tag = info.tag || tagOf(info.name, this.slot);
    this.plate.material.map?.dispose(); this.plate.material.map = plateTex(this.tag, col); this.plate.material.needsUpdate = true;
    this.dia.material.map?.dispose(); this.dia.material.map = diamondTex(col, this.tag); this.dia.material.needsUpdate = true;
  }
  // 배낭: 등뼈에 붙여 몸과 함께 움직임
  setPack(key, n = 0) {
    if (key === this.packK) { if (this.packG && n !== this.packN) packCount(this.packM, this.packN = n); return; }
    this.packK = key; this.packN = n; this.packG?.removeFromParent(); this.packG = null;
    const bone = this.s.nodes.Spine2 || this.s.nodes.Spine1; if (!key || !PACKS[key] || !bone) return;
    const g = this.packG = new THREE.Group(), m = this.packM = packMesh(key, n); bone.updateWorldMatrix(true, false);
    g.scale.setScalar(1 / bone.getWorldScale(new THREE.Vector3()).x); m.position.set(0, 0.02, this.s.tpl.op ? GEAR[this.s.tpl.op][0] : -0.27); m.rotation.y = Math.PI; g.add(m); bone.add(g);
  }
  // 급습: 권총 · 진압 방패 · 총 손전등 (q = 받은 상태, shield() 방패 모델)
  setGear(q, shield) {
    const s = this.s, hg = !!(q.pi || q.sh);
    if (hg !== !!s.handgun) { s.setHandgun(hg, null); if (hg) skinMeshes('mpistol').then(g => { if (s.handgun && !s.hgMesh) s.setHandgun(true, g.clone()); }).catch(() => {}); }
    if (q.sh && !this.shG) { const g = shield?.(); if (g) { this.shG = new THREE.Group(); this.shG.add(g); s.body.add(this.shG); s.shieldG = this.shG; } }
    s.shieldArm = !!q.sh && !q.dn;
    if (this.shG) { this.shG.visible = s.shieldArm; const op = s.tpl.op; this.shG.position.set(-0.16, (1.44 - 0.5 * this.crouchK) * (op ? this.h : 1), op ? GEAR[op][1] : -0.5); this.shG.rotation.x = -s.pitch * 0.4; }
  }
  // 손전등 불빛 덩어리: 나를 비출수록 눈부심. 반환: 총구 자리
  torch(on, dir, camera) {
    if (!on) { if (this.glow) this.glow.visible = false; return null; }
    if (!this.glow) { this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff2dc, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); this.scene.add(this.glow); }
    const r = this.s.rifle; r.updateWorldMatrix(true, false);
    const p = this.glow.position.copy(this.s.handgun ? HG_TIP : RF_TIP); r.localToWorld(p);
    const k = Math.max(0, dir.dot(_v.copy(camera.position).sub(p).normalize()));
    this.glow.visible = true; this.glow.material.opacity = 0.35 + 0.65 * k ** 4; this.glow.scale.setScalar(0.1 + 0.75 * k ** 8); return p;
  }
  // 낙하산: 처음 펼칠 때 만듦
  chute(on, P, yaw, dt) {
    if (!on) { if (this.can) this.can.g.visible = false; this.canK = 0; return; }
    if (!this.can) { this.can = canopyModel(); this.scene.add(this.can.g); }
    const C = this.can, g = C.g;
    if (!g.visible) { g.visible = true; g.rotation.set(0, yaw, 0); this.canK = 0; }
    this.canK = Math.min(1, (this.canK || 0) + dt / 0.6);
    const s = this.canK, o = 1 + Math.sin(s * Math.PI) * 0.12;
    C.wing.scale.set((0.15 + 0.85 * s) * o, 0.4 + 0.6 * s, 0.3 + 0.7 * s); C.sync();
    g.position.set(P.x, P.y + 1.62 * this.h - 0.3, P.z);
    let dy = yaw - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.rotation.y += dy * Math.min(1, dt * 1.5);
  }
  dispose() {
    this.gone = true; this.dropBody(this.s);   // 래그돌 · 떨어진 총 물리 몸체도 치움
    if (this.can) this.scene.remove(this.can.g);
    this.scene.remove(this.plate, this.dia); if (this.glow) { this.scene.remove(this.glow); this.glow.material.dispose(); }
    this.plate.material.map?.dispose(); this.dia.material.map?.dispose();
  }
}

export class Avatars {
  constructor(scene, tpl, physics) { this.scene = scene; this.tpl = tpl; this.physics = physics; this.list = new Map(); this.offs = new Map(); this.pre = new Set(); this.losT = 0; this.shield = null; this.spec = -1; this.light = null; }   // shield(): 방패 모델 · spec: 눈으로 관전 중인 동료 자리
  preload(list) { for (const r of list) { const id = opById(r.op).id; if (!this.pre.has(id)) { this.pre.add(id); preloadOperator(id); } } }   // 방 명단의 대원 몸을 미리 받아 둠
  clear() { for (const a of this.list.values()) a.dispose(); this.list.clear(); this.offs.clear(); if (this.light) this.light.intensity = 0; }
  // 급습(PC): 가장 가까운 동료의 손전등은 진짜로 비춤 (하나만 · 급습 같이 하기를 시작할 때 한 번 만듦)
  makeLight() {
    if (this.light) return; const L = this.light = new THREE.SpotLight(0xfff2e0, 0, 26, 0.36, 0.6, 1.5);
    L.castShadow = true; L.shadow.autoUpdate = false; L.shadow.mapSize.set(512, 512); L.shadow.camera.near = 0.3; L.shadow.camera.far = 26; L.shadow.bias = -0.0006; L.shadow.normalBias = 0.03; this.scene.add(L, L.target);
  }

  // 보간한 상태 (보낸 쪽 시계 기준 100ms 전)
  sample(slot, buf, now) {
    if (!buf.length) return null;
    // 받은 시각 - 보낸 시각 의 최솟값 = 시계 차이 + 가장 빠른 전송 시간 (흔들림에 강함)
    let off = this.offs.get(slot);
    for (const b of buf.slice(-5)) { const o = b.t - b.s.ts; if (off == null || o < off) off = o; }
    off += 0.3;   // 시계가 천천히 어긋나는 것 따라가기 (매 프레임 조금씩 늘리고 최근 최솟값으로 다시 맞춤)
    this.offs.set(slot, off);
    const T = now - off - DELAY;
    let i = buf.length - 1; while (i > 0 && buf[i - 1].s.ts > T) i--;
    const B = buf[i].s, A = i > 0 ? buf[i - 1].s : null;
    if (A && B.ts > A.ts && T <= B.ts) {
      const k = Math.max(0, Math.min(1, (T - A.ts) / (B.ts - A.ts)));
      return { x: A.p[0] + (B.p[0] - A.p[0]) * k, y: A.p[1] + (B.p[1] - A.p[1]) * k, z: A.p[2] + (B.p[2] - A.p[2]) * k,
        yaw: lerpA(A.yaw, B.yaw, k), pitch: A.pitch + (B.pitch - A.pitch) * k, vx: B.v[0], vz: B.v[1], st: B.st, run: B.run, ads: B.ads, dead: B.dead, drop: B.drop, tb: B.tb, bp: B.bp, bn: B.bn, pm: B.pm, ch: B.ch | 0, s: B, vy: (B.p[1] - A.p[1]) / Math.max(1, B.ts - A.ts) * 1000 };
    }
    const L = buf[buf.length - 1].s, ex = Math.max(0, Math.min(MAX_EXTRA, T - L.ts)) / 1000;   // 늦음: 마지막 속도로 조금만 앞으로
    return { x: L.p[0] + L.v[0] * ex, y: L.p[1], z: L.p[2] + L.v[1] * ex, yaw: L.yaw, pitch: L.pitch, vx: L.v[0], vz: L.v[1], st: L.st, run: L.run, ads: L.ads, dead: L.dead, drop: L.drop, tb: L.tb, bp: L.bp, bn: L.bn, pm: L.pm, ch: L.ch | 0, s: L, vy: 0 };
  }

  update(dt, net, camera, exclude = null, filter = undefined) {
    if (!net?.active || !net.playing) { if (this.list.size) this.clear(); return; }
    const now = performance.now();
    // 명단에 맞춰 만들기 · 지우기
    const want = new Map(net.roster.filter(r => r.slot !== net.slot).map(r => [r.slot, r]));
    for (const [s, a] of this.list) if (!want.has(s)) { a.dispose(); this.list.delete(s); this.offs.delete(s); }   // offs: 같은 자리에 다른 기기가 앉으면 시계가 다름
    for (const [s, r] of want) { let a = this.list.get(s); if (!a) this.list.set(s, a = new Avatar(this.scene, this.tpl, s, r, this.physics)); else a.setInfo(r); }
    const doLos = (this.losT -= dt) <= 0; if (doLos) this.losT = 0.25;
    let lit = null, litD = 1e9;
    for (const [s, a] of this.list) {
      a.eye = a.s.lodEye = camera.position; if (a.next) a.swap();
      const buf = net.remote.get(s) || [], S0 = this.sample(s, buf, now), RD = S0?.s.eh != null, S = RD && now - buf[buf.length - 1].t > GONE ? null : S0, root = a.s.root;   // RD: 급습
      if (S && RD && S.s.dn === 2) S.dead = 1;   // 전투 불능: 쓰러진 몸
      a.spec = s === this.spec; if (!S || S.dead) a.torch(false);
      const air = !!(S && S.drop && S.ch >= 2);   // 강하 중 (자유 낙하 · 낙하산)
      if (!S || (S.drop && !air) || (S.dead && !a.cur)) { root.visible = false; a.plate.visible = a.dia.visible = false; a.chute(false); if (S && !S.dead && !a.s.alive) a.s.reset?.(false); continue; }
      if (S.dead) {   // 쓰러짐: 그 자리에서 앞이나 옆으로 무너져 누움 (증원으로 다시 내려오면 일어선 모습으로)
        if (a.s.alive) {   // 적 병사와 같은 래그돌: 몸이 힘없이 무너지고 총은 손에서 떨어짐
          a.s.alive = false; a.s.deathT = 0; a.s.fallDir = Math.random() < 0.5 ? -1 : 1; a.s.body.rotation.set(0, 0, 0); a.chute(false); a.ff = false;
          const f = new THREE.Vector3(-Math.sin(S.yaw), 0, -Math.cos(S.yaw)).multiplyScalar(-1);   // 뒤로 넘어짐 (앞에서 맞은 것처럼)
          try { a.s.die({ dir: f, force: 1.4 }); } catch (e) { console.warn('avatar ragdoll', e); }
        }
        root.visible = true; a.plate.visible = a.dia.visible = false;
        a.s.update(dt, a.target);
        continue;
      }
      root.visible = true;
      const P = root.position;
      if (!a.cur || Math.hypot(P.x - S.x, P.z - S.z) > SNAP || Math.abs(P.y - S.y) > SNAP) P.set(S.x, S.y, S.z);
      else { const k = Math.min(1, dt * 20); P.x += (S.x - P.x) * k; P.y += (S.y - P.y) * k; P.z += (S.z - P.z) * k; }
      a.cur = S;
      const B = a.s.brain, sp = Math.hypot(S.vx, S.vz);
      const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), fwd = (S.vx * fx + S.vz * fz) / (sp || 1);
      B.speed = sp; B.run = !!S.run && sp > 2.5; B.back = sp > 0.3 && fwd < -0.35; B.faceYaw = S.yaw; B.aim = S.run && sp > 2.5 ? 0.3 : 1;
      const down = RD && S.s.dn === 1, busy = RD && S.s.ac > 0 && S.s.ac !== 5;   // 쓰러져 앉음 · 수갑 / 회수 / 일으키기: 몸을 낮추고 총을 내림
      if (down !== !!a.s.down) { a.s.down = down; a.s.downSide = 'Left'; a.s.downK = 0; a.s.downPool = false; }
      if (down || busy) B.aim = down ? 0.1 : 0.2;
      a.crouchK += ((S.st || busy ? 1 : 0) - a.crouchK) * Math.min(1, dt * 8); B.crouch = a.crouchK;
      // 시선: 눈높이에서 pitch 방향 20m 앞 (Soldier 는 이 점을 향해 총을 겨눔; 가슴 높이 보정 0.45 를 되돌림)
      const eye = S.y + (1.62 - 0.6 * a.crouchK) * a.h, cp = Math.cos(S.pitch);
      a.target.set(S.x + fx * cp * 20, eye + Math.sin(S.pitch) * 20 - 0.45, S.z + fz * cp * 20);
      if (!a.s.alive) { a.s.reset?.(false); a.s.ring.visible = false; P.set(S.x, S.y, S.z); }
      a.s.update(dt, a.target);
      if (RD) {
        a.setGear(S.s, this.shield);
        a.leanK = (a.leanK || 0) + ((S.s.ln || 0) - (a.leanK || 0)) * Math.min(1, dt * 14);   // 기울이기: 옆으로 비켜 서며 몸을 기울임
        a.s.body.position.x = a.leanK * 0.22; a.s.body.rotation.z -= a.leanK * 0.2;
        _d.set(fx * cp, Math.sin(S.pitch), fz * cp); const tp = a.torch(!!S.s.li && !down, _d, camera);
        if (tp && a.spec) a.glow.visible = false;
        if (tp && camera.position.distanceTo(tp) < litD) { litD = camera.position.distanceTo(tp); (lit ??= { p: new THREE.Vector3(), d: new THREE.Vector3() }).p.copy(a.spec ? camera.position : tp); lit.d.copy(_d); }
      }
      // 강하: 자유 낙하는 엎드린 자세로 기울임 · 낙하산은 몸 위에 캐노피
      const ff = (air && S.ch === 2) || !!S.tb;   // tb: 오토바이에서 튕겨 나가는 중
      if (ff || a.ff) { a.s.body.rotation.x = ff ? -1.25 : 0; if (ff) a.s.body.position.y = 0.9 * a.h; a.ff = ff; }
      a.setPack(S.bp || null, S.bn | 0);
      if (!!S.pm !== !!a.pm) { a.pm = !!S.pm; a.s.rifle.visible = !a.pm; }   // 거치포를 잡은 동료: 두 손은 거치포에 (소총은 안 보임)
      a.chute(air && S.ch === 3, P, Math.hypot(S.vx, S.vz) > 0.8 ? Math.atan2(-S.vx, -S.vz) : S.yaw, dt);
      // 이름표 · 마름모
      const d = camera.position.distanceTo(P), top = P.y + 1.95 * a.h - (down ? 0.85 : 0.45 * a.crouchK);
      { const c = down ? 0xff7060 : 0xffffff; if (a.tint !== c) { a.tint = c; a.plate.material.color.set(c); a.dia.material.color.set(c); } }   // 쓰러진 동료: 붉은 이름표
      if (doLos) {
        const o = camera.position, to = new THREE.Vector3(P.x - o.x, top - 0.25 - o.y, P.z - o.z), len = to.length(); to.normalize();
        a.blocked = len > 1 && !!this.physics.ray({ x: o.x, y: o.y, z: o.z }, { x: to.x, y: to.y, z: to.z }, len - 0.6, exclude, filter);   // 내 몸(캡슐)은 빼고
      }
      const far = d > 120 || a.blocked;
      a.plate.visible = !far; a.dia.visible = far;
      const k = Math.max(0.5, d * 0.062);   // 멀어져도 화면에서 거의 같은 크기
      if (!far) {
        a.plate.position.set(P.x, top + 0.15 + k * 0.12, P.z); a.plate.scale.set(k * 1.35, k * 0.68, 1);
      } else { a.dia.position.set(P.x, top + 0.3, P.z); const b = down ? 1.15 + 0.15 * Math.sin(now * 0.008) : 1; a.dia.scale.set(k * 0.8 * b, k * 0.8 * b, 1); }
      if (a.spec) root.visible = a.plate.visible = a.dia.visible = false;   // 이 동료의 눈으로 보는 중
    }
    if (this.light) {
      const L = this.light; L.intensity = lit ? 30 : 0; L.shadow.autoUpdate = !!lit;
      if (lit) { L.position.copy(lit.p); L.target.position.copy(lit.p).addScaledVector(lit.d, 10); L.target.updateMatrixWorld(); }
    }
  }
  // HUD 용: 화면에 그릴 동료 목록 (거리)
  // 급습: 지금 안 그리는 층의 동료 몸은 그리는 동안만 감춤 (이름표는 그대로)
  hideFar(R) { const out = []; for (const a of this.list.values()) { const r = a.s.root; if (r.visible && !R.visAt(r.position)) { r.visible = false; out.push(r); } } return out; }
  dist(slot, camera) { const a = this.list.get(slot); return a?.s.root.visible ? camera.position.distanceTo(a.s.root.position) : null; }
}
