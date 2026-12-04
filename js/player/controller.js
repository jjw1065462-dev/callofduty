// 1인칭 캐릭터 컨트롤러 (Rapier 키네마틱 캡슐)
import * as THREE from 'three';
import { R, PLAYER_GROUPS, PLAYER_QUERY } from '../physics.js';

const RADIUS = 0.35;
const HH_STAND = 0.55, HH_CROUCH = 0.22;      // 캡슐 반높이 (전체 키 1.8m / 1.14m)
const EYE_STAND = 1.57, EYE_CROUCH = 0.98;   // 적 병사 눈높이(≈1.56m)와 맞춤
const GRAVITY = 20, JUMP_V = 6.4;
const SPEED = { walk: 4.3, sprint: 6.8, crouch: 2.2, ads: 2.7 };

export class Player {
  constructor(physics, spawn) {
    this.physics = physics;
    const w = physics.world;
    this.body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x, spawn.y + HH_STAND + RADIUS + 0.05, spawn.z));
    this.hh = HH_STAND;
    this.collider = this.makeCollider(HH_STAND);
    this.ctrl = w.createCharacterController(0.02);
    this.ctrl.enableAutostep(0.45, 0.2, true);
    this.ctrl.enableSnapToGround(0.45);
    this.ctrl.setMaxSlopeClimbAngle(50 * Math.PI / 180);
    this.ctrl.setMinSlopeSlideAngle(60 * Math.PI / 180);
    this.ctrl.setApplyImpulsesToDynamicBodies(true);
    this.ctrl.setCharacterMass(70);

    this.spawn = spawn;
    this.yaw = spawn.yaw; this.pitch = 0;
    this.vel = new THREE.Vector3();
    this.grounded = false; this.crouched = false; this.sprinting = false; this.moving = 0;
    this.eyeH = EYE_STAND;
    this.prevEye = new THREE.Vector3(); this.currEye = new THREE.Vector3();
    this.bob = 0; this.landDip = 0; this.airTime = 0;
    this.jumpQueued = false; this.crouchQueued = false;
    this.health = 100; this.armor = 50; this.lastHurt = -1e9; this.dead = false;
    this.computeEye(this.currEye); this.prevEye.copy(this.currEye);
  }

  makeCollider(hh) {
    return this.physics.world.createCollider(
      R.ColliderDesc.capsule(hh, RADIUS).setCollisionGroups(PLAYER_GROUPS).setFriction(0), this.body);
  }
  feetY() { return this.body.translation().y - this.hh - RADIUS; }
  computeEye(out) { const t = this.body.translation(); return out.set(t.x, t.y - this.hh - RADIUS + this.eyeH, t.z); }
  position() { const t = this.body.translation(); return new THREE.Vector3(t.x, t.y, t.z); }

  setCrouch(on) {
    if (on === this.crouched) return true;
    const t = this.body.translation();
    const feet = t.y - this.hh - RADIUS;
    const hh = on ? HH_CROUCH : HH_STAND;
    if (!on) { // 머리 위 공간 확인
      const shape = new R.Capsule(HH_STAND, RADIUS - 0.02);
      let blocked = false;
      this.physics.world.intersectionsWithShape({ x: t.x, y: feet + HH_STAND + RADIUS + 0.02, z: t.z }, { x: 0, y: 0, z: 0, w: 1 }, shape,
        () => { blocked = true; return false; }, undefined, PLAYER_QUERY, this.collider);
      if (blocked) return false;
    }
    this.physics.world.removeCollider(this.collider, false);
    this.hh = hh;
    this.body.setTranslation({ x: t.x, y: feet + hh + RADIUS, z: t.z }, true);
    this.body.setNextKinematicTranslation({ x: t.x, y: feet + hh + RADIUS, z: t.z });
    this.collider = this.makeCollider(hh);
    this.crouched = on;
    return true;
  }

  // 고정 시간 간격(1/60초)마다 호출
  fixedUpdate(dt, intent) {
    this.prevEye.copy(this.currEye);
    if (this.dead) { this.computeEye(this.currEye); return; }

    if (this.crouchQueued) { this.crouchQueued = false; this.setCrouch(!this.crouched); }

    const { move, sprint, ads } = intent;
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = fwd.multiplyScalar(move.y).add(right.multiplyScalar(move.x));
    const wishLen = Math.min(1, wish.length());
    if (wishLen > 0.001) wish.normalize();

    this.sprinting = sprint && move.y > 0.5 && !ads && wishLen > 0.5;
    if (this.sprinting && this.crouched) this.setCrouch(false);
    const speed = (this.crouched ? SPEED.crouch : ads ? SPEED.ads : this.sprinting ? SPEED.sprint : SPEED.walk) * wishLen;

    const accel = this.grounded ? 14 : 3.5;
    const k = 1 - Math.exp(-accel * dt);
    this.vel.x += (wish.x * speed - this.vel.x) * k;
    this.vel.z += (wish.z * speed - this.vel.z) * k;

    if (this.jumpQueued) {
      this.jumpQueued = false;
      if (this.crouched) this.setCrouch(false);
      else if (this.grounded) { this.vel.y = JUMP_V; this.grounded = false; }
    }
    this.vel.y -= GRAVITY * dt;
    if (this.grounded && this.vel.y < -2) this.vel.y = -2;

    const desired = { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt };
    this.ctrl.computeColliderMovement(this.collider, desired, R.QueryFilterFlags.EXCLUDE_SENSORS, PLAYER_QUERY);
    const mv = this.ctrl.computedMovement();
    const wasGrounded = this.grounded;
    this.grounded = this.ctrl.computedGrounded();
    if (desired.y > 0 && mv.y < desired.y * 0.5) this.vel.y = 0;           // 천장에 머리 부딪힘
    if (this.grounded && this.vel.y < 0) this.vel.y = -0.5;
    if (!wasGrounded && this.grounded && this.airTime > 0.25) { this.landDip = Math.min(0.12, this.airTime * 0.12); this.landed = this.airTime; }
    this.airTime = this.grounded ? 0 : this.airTime + dt;
    // 벽에 막히면 속도도 줄임
    if (dt > 0) { this.vel.x = mv.x / dt * 0.25 + this.vel.x * 0.75; this.vel.z = mv.z / dt * 0.25 + this.vel.z * 0.75; }

    const t = this.body.translation();
    const next = { x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z };
    this.body.setNextKinematicTranslation(next);
    if (next.y < -10) this.respawn();

    const targetEye = this.crouched ? EYE_CROUCH : EYE_STAND;
    this.eyeH += (targetEye - this.eyeH) * (1 - Math.exp(-14 * dt));
    this.moving = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded) this.bob += this.moving * dt * (this.sprinting ? 1.5 : 1.9);
    this.landDip *= Math.exp(-8 * dt);
    // 다음 프레임 위치로 눈 위치 계산
    this.currEye.set(next.x, next.y - this.hh - RADIUS + this.eyeH, next.z);
  }

  eye(alpha, out) { return out.lerpVectors(this.prevEye, this.currEye, alpha); }

  damage(amount, now) {
    if (this.dead) return;
    const toArmor = Math.min(this.armor, amount * 0.6);
    this.armor -= toArmor;
    this.health -= amount - toArmor;
    this.lastHurt = now;
    if (this.health <= 0) { this.health = 0; this.dead = true; }
  }
  update(dt, now) {
    if (!this.dead && now - this.lastHurt > 4000 && this.health < 100) this.health = Math.min(100, this.health + 30 * dt);
  }
  respawn() {
    const s = this.spawn;
    if (this.crouched) this.setCrouch(false);
    const p = { x: s.x, y: s.y + HH_STAND + RADIUS + 0.05, z: s.z };
    this.body.setTranslation(p, true); this.body.setNextKinematicTranslation(p);
    this.vel.set(0, 0, 0); this.yaw = s.yaw; this.pitch = 0;
    this.health = 100; this.armor = 50; this.dead = false;
    this.computeEye(this.currEye); this.prevEye.copy(this.currEye);
  }
}
