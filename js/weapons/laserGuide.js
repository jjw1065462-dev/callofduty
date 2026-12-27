// 레이저 유도 (proj.guide 가 있는 발사기): 들고 있는 동안 조준선 근처의 적을 레이저로 잡아 표시 → 쏘면 미사일이 스스로 따라가 꽂힘
//   잡힌 적이 없으면 레이저 점이 찍힌 자리로 날아감. 표시: 화면의 붉은 꺾쇠(#lockBox) + 세상에 찍히는 레이저 점
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';

const BIG = { citadel: 1, giga: 1, charger: 0.8, bruiser: 0.5, warrior: 0.3 };   // 조준선에서 조금 벗어나도 큰 적부터 잡음
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _q = new THREE.Quaternion();

// 미사일이 노릴 자리 (몸 한가운데) · 죽었거나 사라졌으면 null
export function markOf(T, out) {
  if (!T) return null;
  if (T.dummy) { const d = T.dummy; if (!d.alive || !d.root?.visible) return null; d.chest(out); if (out.distanceToSquared(d.root.position) > 400) out.copy(d.root.position).setY(d.root.position.y + 1.2); return out; }
  if (T.vehicle) return T.vehicle.dead ? null : out.copy(T.vehicle.pos).setY(T.vehicle.pos.y + 0.6);
  return null;
}

export class LaserGuide {
  constructor(ctx) {
    this.ctx = ctx; this.lock = null; this.point = new THREE.Vector3(); this.dist = 0; this.scanT = 0; this.on = false; this.el = document.getElementById('lockBox'); this.lab = this.el?.querySelector('b');
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#fff'); g.addColorStop(0.18, '#ff8a70'); g.addColorStop(0.45, 'rgba(255,30,10,.55)'); g.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); this.dot.visible = false; this.dot.renderOrder = 6; ctx.scene.add(this.dot);
  }
  clear(eye, p) { _d.subVectors(p, eye); const L = _d.length(); return !this.ctx.physics.ray(eye, _d.divideScalar(L), Math.max(0, L - 1.4), this.ctx.player.collider, PLAYER_QUERY); }
  // 조준선에서 가장 가까운 적 (각도 · 덩치 · 지금 잡고 있던 적 · 이미 다른 미사일이 가는 약한 적은 뒤로)
  scan(w) {
    const { camera, dummies, vehicles, projectiles } = this.ctx, eye = camera.position, dir = _e.set(0, 0, -1).applyQuaternion(camera.quaternion).clone(), G = w.proj.guide, max = Math.cos(G.cone * Math.PI / 180), list = [];
    const add = (T, p, big, r) => {
      _d.subVectors(p, eye); const L = _d.length(); if (L < 4 || L > w.range) return;
      const c = _d.dot(dir) / L, a = Math.acos(Math.min(1, c)) * 180 / Math.PI, a2 = Math.max(0, a - Math.atan(r / L) * 180 / Math.PI); if (c < max && a2 > 1) return;
      const who = T.dummy || T.vehicle, held = this.lock && (this.lock.dummy || this.lock.vehicle) === who;
      list.push([a2 - big * 2.5 - (held ? 1.2 : 0) + (big < 0.5 && projectiles?.chasing?.(who) ? 6 : 0) + L * 0.004, T, p.clone()]);
    };
    for (const d of dummies.targets) { if (!d.alive || d.civ || !d.root.visible) continue; const T = { dummy: d }; if (markOf(T, _p)) add(T, _p, BIG[d.kind] || 0, (d.D?.r || 0.35) * 1.2); }
    for (const v of vehicles?.list || []) { const T = { vehicle: v }; if (markOf(T, _p)) add(T, _p, 1, 2); }
    list.sort((a, b) => a[0] - b[0]);
    for (const [, T, p] of list.slice(0, 4)) if (this.clear(eye, p)) return T;
    return null;
  }
  // w: 지금 든 무기 · on: 쏠 수 있는 상태
  update(dt, w, on) {
    on = !!(on && w.proj?.guide); if (!on && !this.on) return;
    if (!on) { this.on = false; this.lock = null; this.dot.visible = false; if (this.el) this.el.hidden = true; return; }
    this.on = true; const { camera, physics, player, audio } = this.ctx;
    if ((this.scanT -= dt) <= 0) {
      this.scanT = 0.1; const old = this.lock && (this.lock.dummy || this.lock.vehicle); this.lock = this.scan(w); const now = this.lock && (this.lock.dummy || this.lock.vehicle);
      if (now && now !== old) audio.lockOn?.();
    }
    _d.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const h = physics.ray(camera.position, _d, w.range, player.collider, PLAYER_QUERY); this.dist = h ? h.toi : w.range; this.point.copy(camera.position).addScaledVector(_d, this.dist);
    const at = this.lock && markOf(this.lock, _p); if (this.lock && !at) { this.lock = null; this.scanT = 0; }
    // 레이저 점: 잡은 적의 몸 앞 · 없으면 조준한 자리
    const D = this.dot; D.visible = !!at || !!h; if (D.visible) { D.position.copy(at || this.point); const L = D.position.distanceTo(camera.position); D.position.lerp(camera.position, Math.min(0.5, (at ? 0.6 + (this.lock.dummy?.D?.r || 0.6) : 0.06) / L)); D.scale.setScalar((0.1 + L * 0.011) * (0.9 + Math.random() * 0.2)); }
    this.box(at, w);
  }
  // 화면 꺾쇠: 조준경 렌즈 안이면 렌즈 배율로 자리를 계산
  box(at) {
    const el = this.el; if (!el) return; if (!at) { el.hidden = true; return; }
    const { camera, lens } = this.ctx, L = lens?.(), H = innerHeight, W = innerWidth; _e.copy(at).applyMatrix4(camera.matrixWorldInverse); if (_e.z > -0.5) { el.hidden = true; return; }
    const f = L?.on ? L.r / Math.tan(L.fov * Math.PI / 360) : H / 2 / Math.tan(camera.fov * Math.PI / 360), x = _e.x / -_e.z * f, y = -_e.y / -_e.z * f;
    if (L?.on ? Math.hypot(x, y) > L.r * 0.94 : Math.abs(x) > W / 2 || Math.abs(y) > H / 2) { el.hidden = true; return; }
    const big = this.lock.dummy ? (this.lock.dummy.D?.r || 0.4) * 1.5 + 0.5 : 2.4, s = Math.max(26, Math.min(190, big * 2 * f / -_e.z));
    el.hidden = false; el.style.transform = `translate(${(W / 2 + x - s / 2).toFixed(1)}px, ${(H / 2 + y - s / 2).toFixed(1)}px)`; el.style.width = el.style.height = s.toFixed(0) + 'px';
    const t = `유도 ${Math.round(-_e.z)}m`; if (this.lab.textContent !== t) this.lab.textContent = t;
  }
  // 쏘는 순간의 목표 (미사일에 실어 보냄)
  take() { return { dummy: this.lock?.dummy || null, vehicle: this.lock?.vehicle || null, point: (this.lock && markOf(this.lock, new THREE.Vector3())) || this.point.clone() }; }
}
