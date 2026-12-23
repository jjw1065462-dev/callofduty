// 시점 회전 + 조준 보정 (자동 상하 조준, 조준 자석, 자동 사격)
import * as THREE from 'three';
import { settings } from './settings.js';
import { PLAYER_QUERY } from './physics.js';

const DEG = Math.PI / 180;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Aim {
  constructor(physics) {
    this.physics = physics;
    this.target = null; this.targetPoint = new THREE.Vector3();
    this.turnHold = 0; this.turnDir = 0;
    this.adsHeldT = 0;
    this.onTarget = false;
  }

  // 표적 찾기: 정면 좌우 각도 안, 보이는 것 중 가장 가까운 각도
  findTarget(eye, yaw, dummies, coneDeg, playerCollider) {
    let best = null, bestScore = Infinity;
    const p = new THREE.Vector3();
    for (const d of (dummies.targets || dummies.list)) {
      if (!d.alive || d.noAim) continue;   // noAim: 급습 민간인 · 항복한 용의자
      d.chest(p);
      const dx = p.x - eye.x, dz = p.z - eye.z, dist = Math.hypot(dx, dz);
      if (dist > 70 || dist < 0.5) continue;
      const ang = Math.abs(wrap(Math.atan2(-dx, -dz) - yaw));
      if (ang > coneDeg * DEG) continue;
      // 가려져 있는지 확인
      const dir = p.clone().sub(eye); const len = dir.length(); dir.normalize();
      const h = this.physics.ray(eye, dir, len - 0.3, playerCollider, PLAYER_QUERY);
      if (h) continue;
      const score = ang / DEG + dist * 0.05;
      if (score < bestScore) { bestScore = score; best = d; }
    }
    return best;
  }

  update(dt, { player, eye, input, dummies, adsing, weaponKind, zoom = 1 }) {
    const now = performance.now();
    const mouse = input.mouseAiming();
    const assistOn = !mouse;
    // 직접 입력 (마우스, 터치 드래그)
    const look = input.consumeLook();
    player.yaw -= look.dx * zoom; player.pitch -= look.dy * zoom;   // 조준경 배율만큼 감도를 낮춤

    // J / ; 키 회전: 짧게 누르면 조금, 계속 누르면 가속
    const axis = input.turnAxis();
    if (axis !== this.turnDir) { this.turnDir = axis; this.turnHold = 0; }
    if (axis) this.turnHold += dt;
    const base = 70 * DEG * settings.keyTurnSpeed;
    let rate = base * (1 + Math.min(1, this.turnHold / 0.8) * 1.6);
    if (adsing) rate *= 0.42;

    this.adsHeldT = adsing ? this.adsHeldT + dt : 0;
    const cone = adsing ? 12 : 16;
    this.target = this.findTarget(eye, player.yaw, dummies, cone, player.collider);
    this.onTarget = false;

    if (this.target) {
      const aimHead = this.adsHeldT > 0.6;
      aimHead ? this.target.head(this.targetPoint) : this.target.chest(this.targetPoint);
      const dx = this.targetPoint.x - eye.x, dz = this.targetPoint.z - eye.z, dy = this.targetPoint.y - eye.y;
      const wantYaw = Math.atan2(-dx, -dz), off = wrap(wantYaw - player.yaw);
      const dist = Math.hypot(dx, dz);
      // 조준점 위에 있는지 (몸 폭 기준)
      this.onTarget = Math.abs(off) < Math.atan2(0.25, dist) && Math.abs(Math.atan2(dy, dist) - player.pitch) < Math.atan2(0.5, dist);

      if (assistOn) {
        const s = settings.aimAssist;
        // 자석: 가까울 때 회전 감속 + 살짝 끌림
        const near = Math.abs(off) < 7 * DEG;
        if (near && axis) rate *= 1 - 0.55 * s;
        if (near && s > 0) player.yaw += off * Math.min(1, dt * (axis ? 2 : 4.5) * s);
        // 자동 상하 조준
        const manual = now - input.lastManualPitch < 1500;
        if (settings.autoPitch && !manual && weaponKind === 'gun' && !player.chute && !player.hold) {
          const wantPitch = Math.atan2(dy, dist);
          player.pitch += (wantPitch - player.pitch) * Math.min(1, dt * 7);
        }
      }
    } else if (assistOn && settings.autoPitch && now - input.lastManualPitch > 1500 && weaponKind === 'gun' && !player.chute && !player.hold) {
      player.pitch += (0 - player.pitch) * Math.min(1, dt * 2.2); // 표적 없으면 수평으로
    }
    if (axis) player.yaw -= axis * rate * dt;
    player.pitch = Math.max(-85 * DEG, Math.min(85 * DEG, player.pitch));
    return { autoFire: assistOn && settings.autoFire && this.onTarget && weaponKind === 'gun' };
  }
}
