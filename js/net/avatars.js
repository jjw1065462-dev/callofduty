// 동료 아바타 (M1): 다른 플레이어를 3인칭 대원으로 그림
//   몸: 타이틀 화면 대원과 같은 'player' 병사 모델 (어두운 멀티캠 · 검은 장비) — 적(밝은 멀티캠 · 복면)과 실루엣으로 구분
//   대원 3종: 키 · 덩치 배율 (레이스 180cm 보통 / 베어 190cm 넓게 / 불워크 205cm 거구)
//   움직임: 받은 상태를 100ms 뒤에서 앞뒤 두 개 사이 보간 (늦으면 200ms 까지만 앞으로 예측, 3m 넘게 어긋나면 순간이동)
//   하체: 이동 속도로 대기 · 걷기 · 달리기 섞기 (뒷걸음은 걷기를 거꾸로) · 앉기/엎드리기 → 앉은 자세
//   상체: 받은 시선 pitch 로 총을 겨눔
//   이름표: 분대 색 점 + 이름 첫 글자 + 번호(방장 1), 120m 넘거나 벽 뒤면 분대 색 마름모 + 같은 표시
import * as THREE from 'three';
import { Soldier } from '../enemies/soldier.js';
import { SQUAD, tagOf } from './net.js';
import { opById } from '../meta/operators.js';

const DELAY = 100, MAX_EXTRA = 200, SNAP = 3;
const BUILD = { base: [1, 1], heavy: [1.055, 1.1], colossal: [1.14, 1.24] };   // [키, 너비]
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
const sprite = (map) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, transparent: true })); s.renderOrder = 999; return s; };

// 네트워크 상태로 움직이는 '뇌' (Soldier 가 B.update · speed · run · crouch · faceYaw · aim 을 읽음)
class NetBrain {
  constructor() { this.on = true; this.speed = 0; this.run = false; this.crouch = 0; this.faceYaw = 0; this.aim = 1; this.back = false; }
  update() {}
  reset() {}
  shotBy() {}
}

class Avatar {
  constructor(scene, tpl, slot, info) {
    this.slot = slot; this.scene = scene;
    this.s = new Soldier(scene, tpl, { p: [0, -50, 0], yaw: 0 }, 10 + slot);
    this.s.ring.visible = false; this.s.hitMeshes.length = 0;
    this.s.brain = new NetBrain(); this.s.manual = true;
    this.target = new THREE.Vector3();
    this.cur = null; this.crouchK = 0;
    this.plate = sprite(null); this.dia = sprite(null); scene.add(this.plate, this.dia);
    this.setInfo(info);
  }
  setInfo(info) {
    const key = info.name + '|' + info.op;
    if (key === this.key) return; this.key = key; this.info = info;
    const op = opById(info.op), col = SQUAD[this.slot % SQUAD.length].css;
    const [h, w] = BUILD[op.id] || BUILD.base; this.s.body.scale.set(w, h, w); this.h = h;
    this.tag = tagOf(info.name, this.slot);
    this.plate.material.map?.dispose(); this.plate.material.map = plateTex(this.tag, col); this.plate.material.needsUpdate = true;
    this.dia.material.map?.dispose(); this.dia.material.map = diamondTex(col, this.tag); this.dia.material.needsUpdate = true;
  }
  dispose() {
    this.scene.remove(this.s.root, this.plate, this.dia);
    this.plate.material.map?.dispose(); this.dia.material.map?.dispose();
  }
}

export class Avatars {
  constructor(scene, tpl, physics) { this.scene = scene; this.tpl = tpl; this.physics = physics; this.list = new Map(); this.offs = new Map(); this.losT = 0; }
  clear() { for (const a of this.list.values()) a.dispose(); this.list.clear(); this.offs.clear(); }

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
        yaw: lerpA(A.yaw, B.yaw, k), pitch: A.pitch + (B.pitch - A.pitch) * k, vx: B.v[0], vz: B.v[1], st: B.st, run: B.run, ads: B.ads, dead: B.dead, drop: B.drop };
    }
    const L = buf[buf.length - 1].s, ex = Math.max(0, Math.min(MAX_EXTRA, T - L.ts)) / 1000;   // 늦음: 마지막 속도로 조금만 앞으로
    return { x: L.p[0] + L.v[0] * ex, y: L.p[1], z: L.p[2] + L.v[1] * ex, yaw: L.yaw, pitch: L.pitch, vx: L.v[0], vz: L.v[1], st: L.st, run: L.run, ads: L.ads, dead: L.dead, drop: L.drop };
  }

  update(dt, net, camera, exclude = null, filter = undefined) {
    if (!net?.active || !net.playing) { if (this.list.size) this.clear(); return; }
    const now = performance.now();
    // 명단에 맞춰 만들기 · 지우기
    const want = new Map(net.roster.filter(r => r.slot !== net.slot).map(r => [r.slot, r]));
    for (const [s, a] of this.list) if (!want.has(s)) { a.dispose(); this.list.delete(s); }
    for (const [s, r] of want) { let a = this.list.get(s); if (!a) this.list.set(s, a = new Avatar(this.scene, this.tpl, s, r)); else a.setInfo(r); }
    const doLos = (this.losT -= dt) <= 0; if (doLos) this.losT = 0.25;
    for (const [s, a] of this.list) {
      const buf = net.remote.get(s) || [], S = this.sample(s, buf, now), root = a.s.root;
      if (!S || S.dead || S.drop) { root.visible = false; a.plate.visible = a.dia.visible = false; continue; }
      root.visible = true;
      const P = root.position;
      if (!a.cur || Math.hypot(P.x - S.x, P.z - S.z) > SNAP || Math.abs(P.y - S.y) > SNAP) P.set(S.x, S.y, S.z);
      else { const k = Math.min(1, dt * 20); P.x += (S.x - P.x) * k; P.y += (S.y - P.y) * k; P.z += (S.z - P.z) * k; }
      a.cur = S;
      const B = a.s.brain, sp = Math.hypot(S.vx, S.vz);
      const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), fwd = (S.vx * fx + S.vz * fz) / (sp || 1);
      B.speed = sp; B.run = !!S.run && sp > 2.5; B.back = sp > 0.3 && fwd < -0.35; B.faceYaw = S.yaw; B.aim = S.run && sp > 2.5 ? 0.3 : 1;
      a.crouchK += ((S.st ? 1 : 0) - a.crouchK) * Math.min(1, dt * 8); B.crouch = a.crouchK;
      // 시선: 눈높이에서 pitch 방향 20m 앞 (Soldier 는 이 점을 향해 총을 겨눔; 가슴 높이 보정 0.45 를 되돌림)
      const eye = S.y + (1.62 - 0.6 * a.crouchK) * a.h, cp = Math.cos(S.pitch);
      a.target.set(S.x + fx * cp * 20, eye + Math.sin(S.pitch) * 20 - 0.45, S.z + fz * cp * 20);
      if (!a.s.alive) a.s.reset?.(false);
      a.s.update(dt, a.target);
      // 이름표 · 마름모
      const d = camera.position.distanceTo(P), top = P.y + 1.95 * a.h - 0.45 * a.crouchK;
      if (doLos) {
        const o = camera.position, to = new THREE.Vector3(P.x - o.x, top - 0.25 - o.y, P.z - o.z), len = to.length(); to.normalize();
        a.blocked = len > 1 && !!this.physics.ray({ x: o.x, y: o.y, z: o.z }, { x: to.x, y: to.y, z: to.z }, len - 0.6, exclude, filter);   // 내 몸(캡슐)은 빼고
      }
      const far = d > 120 || a.blocked;
      a.plate.visible = !far; a.dia.visible = far;
      const k = Math.max(0.5, d * 0.062);   // 멀어져도 화면에서 거의 같은 크기
      if (!far) {
        a.plate.position.set(P.x, top + 0.15 + k * 0.12, P.z); a.plate.scale.set(k * 1.35, k * 0.68, 1);
      } else { a.dia.position.set(P.x, top + 0.3, P.z); a.dia.scale.set(k * 0.8, k * 0.8, 1); }
    }
  }
  // HUD 용: 화면에 그릴 동료 목록 (거리)
  dist(slot, camera) { const a = this.list.get(slot); return a?.s.root.visible ? camera.position.distanceTo(a.s.root.position) : null; }
}
