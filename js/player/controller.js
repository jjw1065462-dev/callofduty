// 1인칭 캐릭터 컨트롤러 (Rapier 키네마틱 캡슐)
import * as THREE from 'three';
import { R, PLAYER_GROUPS, PLAYER_QUERY } from '../physics.js';

const RADIUS = 0.35;
const HH_STAND = 0.55, HH_CROUCH = 0.22, HH_PRONE = 0.03;   // 캡슐 반높이 (전체 키 1.8m / 1.14m / 0.76m)
const EYE_STAND = 1.57, EYE_CROUCH = 0.98, EYE_PRONE = 0.42;   // 적 병사 눈높이(≈1.56m)와 맞춤
const HH = [HH_STAND, HH_CROUCH, HH_PRONE], EYE = [EYE_STAND, EYE_CROUCH, EYE_PRONE];
const GRAVITY = 20, JUMP_V = 6.4;
const DIVE_COST = 25, DIVE_REC = 0.45, DIVE_CD = 0.9;   // 다이브: 스태미나 · 착지 후 회복(초) · 재사용 대기(초, 착지부터)
const SPEED = { walk: 4.3, sprint: 6.8, crouch: 2.2, ads: 2.7, prone: 0.95 };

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
    this.grounded = false; this.stance = 0; this.sprinting = false; this.moving = 0;   // stance: 0 서기, 1 앉기, 2 엎드리기
    this.eyeH = EYE_STAND;
    this.prevEye = new THREE.Vector3(); this.currEye = new THREE.Vector3();
    this.bob = 0; this.landDip = 0; this.airTime = 0;
    this.jumpQueued = false; this.crouchQueued = false; this.stanceQueued = -1; this.locked = 0;
    this.diveQueued = false; this.dive = null; this.diveRec = 0; this.diveCD = 0; this.diveFail = 0;   // 다이브 (Alt): 몸을 날려 엎드림 · 공중에선 조작 불가 · 폭발 피해 감소
    this.healthMax = 100; this.health = 100; this.armorMax = 50; this.armor = 50; this.lastHurt = -1e9; this.dead = false;
    // 대원 능력치: speedMul 이동 속도 · staminaRegen 스태미나 회복 · slowT 맞은 직후 잠깐 느려짐
    this.stims = 4; this.stimMax = 4; this.healT = 0;   // 치료 주사기 (X): 자연 회복 없음
    this.speedMul = 1; this.stamina = 100; this.staminaRegen = 1; this.staminaT = 0; this.winded = false; this.slowT = 0; this.hurtSlow = true;
    this.computeEye(this.currEye); this.prevEye.copy(this.currEye);
  }

  makeCollider(hh) {
    return this.physics.world.createCollider(
      R.ColliderDesc.capsule(hh, RADIUS).setCollisionGroups(PLAYER_GROUPS).setFriction(0), this.body);
  }
  feetY() { return this.body.translation().y - this.hh - RADIUS; }
  computeEye(out) { const t = this.body.translation(); return out.set(t.x, t.y - this.hh - RADIUS + this.eyeH, t.z); }
  position() { const t = this.body.translation(); return new THREE.Vector3(t.x, t.y, t.z); }

  get crouched() { return this.stance >= 1; }
  get prone() { return this.stance === 2; }
  setCrouch(on) { return this.setStance(on ? 1 : 0); }
  // 자세 바꾸기 (일어설 때는 머리 위 공간 확인, 막히면 한 단계 낮은 자세까지만)
  setStance(n) {
    if (n === this.stance) return true;
    const t = this.body.translation();
    const feet = t.y - this.hh - RADIUS;
    if (n < this.stance) {
      const shape = new R.Capsule(HH[n], RADIUS - 0.02);
      let blocked = false;
      this.physics.world.intersectionsWithShape({ x: t.x, y: feet + HH[n] + RADIUS + 0.02, z: t.z }, { x: 0, y: 0, z: 0, w: 1 }, shape,
        () => { blocked = true; return false; }, undefined, PLAYER_QUERY, this.collider);
      if (blocked) return n + 1 < this.stance ? this.setStance(n + 1) : false;
    }
    const hh = HH[n];
    this.physics.world.removeCollider(this.collider, false);
    this.hh = hh;
    this.body.setTranslation({ x: t.x, y: feet + hh + RADIUS, z: t.z }, true);
    this.body.setNextKinematicTranslation({ x: t.x, y: feet + hh + RADIUS, z: t.z });
    this.collider = this.makeCollider(hh);
    this.stance = n;
    return true;
  }

  // 고정 시간 간격(1/60초)마다 호출
  fixedUpdate(dt, intent) {
    this.prevEye.copy(this.currEye);
    if (this.dead) { this.computeEye(this.currEye); return; }

    // 다이브 착지 직후 회복 (엎드린 채 잠깐 못 움직임): 자세 바꾸기는 끝날 때까지 미뤄 둠
    if (this.diveCD > 0) this.diveCD -= dt;
    if (this.diveFail > 0) this.diveFail -= dt;
    if (this.diveRec > 0) this.diveRec -= dt;
    else {
      if (this.fixStance != null) { this.crouchQueued = false; this.stanceQueued = this.stance === this.fixStance ? -1 : this.fixStance; }   // 이야기: 자세가 정해진 동안 (부상자를 끌고 갈 때)
      if (this.crouchQueued) { this.crouchQueued = false; this.setCrouch(!this.crouched); }
      if (this.stanceQueued >= 0) { this.setStance(this.stanceQueued); this.stanceQueued = -1; }
    }

    // 차량 탑승 (튕겨 나가는 중도): 몸 · 눈은 차량 쪽(playerVehicles.seatPlayer)에서 좌석에 맞춰 옮김
    if (this.ride) { this.grounded = true; this.moving = 0; this.sprinting = false; this.airTime = 0; return; }
    // 수송기 안에서 대기 (강하 직전): 물리 없이 그 자리
    if (this.hold) { this.vel.set(0, 0, 0); this.grounded = false; this.computeEye(this.currEye); return; }
    let { move, sprint, ads } = intent;
    if (this.locked > 0) { this.locked -= dt; move = { x: 0, y: 0 }; sprint = false; }   // 제압 중: 제자리
    if (this.diveRec > 0) { move = { x: 0, y: 0 }; sprint = false; this.jumpQueued = false; }   // 다이브 착지 회복 중: 제자리 (조준은 됨)
    // 다이브: 누르는 방향(없으면 앞)으로 몸을 날림 → 공중에선 조작 불가(축 늘어짐) → 땅에 닿으면 엎드림
    if (this.diveQueued) {
      this.diveQueued = false;
      // 다이브: 스태미나 25 소모 (모자라거나 숨이 차면 못 함) · 착지 후 0.45초 회복 + 다시 하려면 0.9초 대기
      //   → 한 번 날아 약 3.5m · 한 주기 약 0.9초 = 초속 4m 안팎 → 같은 거리는 달리기(초속 6.8m)가 훨씬 빠름
      if (this.reloadLock && !this.dive && !this.chute) this.onReloadLock?.();   // 중량 무기 재장전 중
      const can = !this.reloadLock && this.grounded && !this.dive && !this.chute && !this.carrying && this.locked <= 0 && this.stance !== 2 && this.diveRec <= 0 && this.diveCD <= 0;
      if (can && (this.winded || this.stamina < DIVE_COST)) this.diveFail = 0.6;   // HUD: 스태미나 칸 깜빡임
      else if (can) {
        this.stamina -= DIVE_COST; this.staminaT = 1.1;
        const f = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), r = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const d = Math.hypot(move.x, move.y) > 0.2 ? f.multiplyScalar(move.y).add(r.multiplyScalar(move.x)).normalize() : f;
        const sp = 6.8 + Math.min(2, this.moving * 0.25);
        this.setStance(1);   // 낮은 몸통으로 날아감
        this.vel.set(d.x * sp, 4.2, d.z * sp); this.grounded = false; this.dive = { t: 0, dir: d.clone(), spin: Math.random() < 0.5 ? -1 : 1 };
      }
    }
    if (this.dive) {
      this.dive.t += dt; move = { x: 0, y: 0 }; sprint = false; ads = false;
      if (this.dive.t > 0.12 && this.stance !== 2) this.setStance(2);
      this.vel.y -= GRAVITY * dt;
      const desired = { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt };
      this.ctrl.computeColliderMovement(this.collider, desired, R.QueryFilterFlags.EXCLUDE_SENSORS, PLAYER_QUERY);
      const mv = this.ctrl.computedMovement();
      this.grounded = this.ctrl.computedGrounded();
      const t = this.body.translation(), next = { x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z };
      this.body.setNextKinematicTranslation(next);
      if (dt > 0) { this.vel.x = mv.x / dt; this.vel.z = mv.z / dt; }
      if ((this.grounded && this.dive.t > 0.15) || this.dive.t > 2.5) {   // 착지: 쿵 하고 엎드린 채 미끄러지다 멈춤
        this.dive = null; this.landDip = 0.16; this.landed = 0.5; this.vel.set(this.vel.x * 0.25, -0.5, this.vel.z * 0.25);
        this.diveRec = DIVE_REC; this.diveCD = DIVE_CD; this.staminaT = Math.max(this.staminaT, 0.8);
        if (this.stance !== 2) this.setStance(2);
      }
      this.eyeH += (EYE[this.stance] * (this.eyeK || 1) - this.eyeH) * (1 - Math.exp(-9 * dt));
      this.moving = Math.hypot(this.vel.x, this.vel.z); this.airTime = 0;
      this.currEye.set(next.x, next.y - this.hh - RADIUS + this.eyeH, next.z);
      return;
    }
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = fwd.multiplyScalar(move.y).add(right.multiplyScalar(move.x));
    const wishLen = Math.min(1, wish.length());
    if (wishLen > 0.001) wish.normalize();

    // 스태미나: 전력 질주 약 8초 · 0.7초 쉬면 회복 (대원마다 회복 속도 다름) · 바닥나면 25 까지 차야 다시 달림
    if (this.stamina <= 0) this.winded = true; else if (this.stamina >= 25) this.winded = false;
    if (sprint && this.reloadLock && move.y > 0.5 && !ads && !this.chute) this.onReloadLock?.();
    this.sprinting = sprint && !this.reloadLock && move.y > 0.5 && !ads && wishLen > 0.5 && !this.winded && !this.carrying && !this.noSprint && !this.lame && !(this.mireT > 0);   // noSprint: 급습 작전에서 몸을 기울인 동안   // 샘플을 들면 못 달림
    if (this.sprinting && this.stance) { if (!this.setStance(0)) this.sprinting = false; }
    if (this.sprinting && this.moving > 1) { this.stamina = Math.max(0, this.stamina - 12.5 * dt); this.staminaT = 0.7; }
    else if ((this.staminaT -= dt) <= 0) this.stamina = Math.min(100, this.stamina + 20 * (this.staminaRegen || 1) * dt);
    if (this.slowT > 0) this.slowT -= dt;
    if (this.mireT > 0) this.mireT -= dt;   // 대시 워커 점액 위: 못 달리고 반 속도
    const speed = (this.prone ? SPEED.prone : this.crouched ? SPEED.crouch : ads ? SPEED.ads : this.sprinting ? SPEED.sprint : SPEED.walk) * wishLen * (this.heavy || 1) * (this.moveMul || 1) * (this.legMul || 1) * (this.speedMul || 1) * (this.slowT > 0 ? 0.7 : 1) * (this.mireT > 0 ? 0.5 : 1) * (this.carrying ? 0.85 : 1) * (this.walkMul || 1);   // walkMul: 급습 작전 (천천히 걷는 게 기본)   // heavy: 무거운 지원 무기를 든 동안 (0.84 ~ 1)

    if (this.chute) {
      // 낙하산 강하: free = 자유 낙하 (몸으로 약간 방향 조절, 종단 속도 48m/s) · open = 낙하산 (천천히 내려오며 4.5m/s 로 조종)
      const open = this.chute === 'open', hs = open ? 4.5 : 6, ka = 1 - Math.exp(-(open ? 1.6 : 0.9) * dt);
      this.vel.x += (wish.x * hs * wishLen - this.vel.x) * ka;
      this.vel.z += (wish.z * hs * wishLen - this.vel.z) * ka;
      if (this.jumpQueued) { this.jumpQueued = false; if (!open) this.chuteOpen = true; }   // 점프 키로 일찍 펼치기
      if (open) this.vel.y += (-5.2 - this.vel.y) * (1 - Math.exp(-2.2 * dt));
      else this.vel.y = Math.max(-48, this.vel.y - GRAVITY * dt);
      const desired = { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt };
      this.ctrl.computeColliderMovement(this.collider, desired, R.QueryFilterFlags.EXCLUDE_SENSORS, PLAYER_QUERY);
      const mv = this.ctrl.computedMovement();
      this.grounded = this.ctrl.computedGrounded() || (desired.y < 0 && mv.y > desired.y * 0.3);
      const t = this.body.translation(), next = { x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z };
      this.body.setNextKinematicTranslation(next);
      if (this.grounded) { this.landed = 1.2; this.landDip = 0.22; this.chute = null; this.chuteLanded = true; this.vel.set(this.vel.x * 0.3, -0.5, this.vel.z * 0.3); }
      this.airTime = 0; this.moving = 0;
      this.currEye.set(next.x, next.y - this.hh - RADIUS + this.eyeH, next.z);
      return;
    }
    const accel = this.grounded ? 14 : 3.5;
    const k = 1 - Math.exp(-accel * dt);
    this.vel.x += (wish.x * speed - this.vel.x) * k;
    this.vel.z += (wish.z * speed - this.vel.z) * k;

    if (this.jumpQueued) {
      this.jumpQueued = false;
      if (this.stance) this.setStance(this.stance - 1);
      else if (this.noJump) this.onNoJump?.();   // 급습: 다리 부상
      else if (this.reloadLock) this.onReloadLock?.();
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
    if ((next.y < -10 && next.y > -45) || next.y < -85) this.respawn();   // 바다에 빠짐 (지하 단지 y -60 대는 정상)

    const targetEye = EYE[this.stance] * (this.eyeK || 1);   // 대원 키에 따라 눈높이가 다름 (레이스 180 · 베어 190 · 불워크 205cm)
    this.eyeH += (targetEye - this.eyeH) * (1 - Math.exp(-(this.prone || this.eyeH < EYE_CROUCH - 0.05 ? 7 : 14) * dt));
    this.moving = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded) this.bob += this.moving * dt * (this.prone ? 4.2 : this.sprinting ? 1.5 : 1.9);
    this.landDip *= Math.exp(-8 * dt);
    // 다음 프레임 위치로 눈 위치 계산
    this.currEye.set(next.x, next.y - this.hh - RADIUS + this.eyeH, next.z);
  }

  eye(alpha, out) { return out.lerpVectors(this.prevEye, this.currEye, alpha); }

  // kind 'blast': 폭발 (불워크는 절반)
  damage(amount, now, kind) {
    if (this.dead || this.hold) return;   // 수송기 안에서는 안 다침
    if (this.ride && this.rideHit) { amount = this.rideHit(amount, kind); if (amount <= 0) return; }   // 차량 탑승: 차량과 피해를 나눔 (전차 안은 다 막음)
    amount *= this.dmgMul ?? 1;            // 능력치 증강 (체력·방탄)
    if (kind === 'blast') amount *= (this.blastMul ?? 1) * (this.dive ? 0.35 : this.prone ? 0.7 : 1);   // 다이브 중 · 엎드리면 폭발 피해 감소
    if (this.hurtSlow) this.slowT = 0.35;
    const toArmor = Math.min(this.armor, amount * 0.6);
    this.armor -= toArmor;
    this.health -= amount - toArmor;
    this.lastHurt = now;
    if (this.health <= 0) { this.health = 0; this.dead = true; }
  }
  update(dt, now) {
    // 체력은 저절로 차지 않음. 주사기를 맞으면 1초 동안 100까지 차오름
    if (this.healT > 0 && !this.dead) { this.healT -= dt; this.health = Math.min(this.healthMax, this.health + 110 * dt); }
  }
  // 치료 주사기: 남은 개수가 있고 다치지 않았으면 못 씀. 성공하면 true
  heal() {
    if (this.dead || this.stims <= 0 || this.healT > 0 || (this.health >= this.healthMax && !this.wounded)) return false;
    this.stims--; this.healT = 1; this.onHeal?.(); return true;
  }
  // 순간 이동 (승강기): 지금 자세·체력 그대로 위치만 옮김
  teleport(dx, dy, dz) {
    const t = this.body.translation(), p = { x: t.x + dx, y: t.y + dy, z: t.z + dz };
    this.body.setTranslation(p, true); this.body.setNextKinematicTranslation(p);
    this.currEye.x += dx; this.currEye.y += dy; this.currEye.z += dz; this.prevEye.copy(this.currEye);
  }
  respawn() {
    const s = this.spawn;
    if (this.stance) { this.setStance(0); if (this.stance) { this.physics.world.removeCollider(this.collider, false); this.hh = HH_STAND; this.collider = this.makeCollider(HH_STAND); this.stance = 0; } }
    this.locked = 0; this.stanceQueued = -1; this.dive = null; this.diveQueued = false; this.diveRec = 0; this.diveCD = 0; this.eyeH = EYE_STAND * (this.eyeK || 1); this.chute = null; this.hold = false; this.chuteOpen = false;
    const p = { x: s.x, y: s.y + HH_STAND + RADIUS + 0.05, z: s.z };
    this.body.setTranslation(p, true); this.body.setNextKinematicTranslation(p);
    this.vel.set(0, 0, 0); this.yaw = s.yaw; this.pitch = 0;
    this.health = this.healthMax; this.armor = this.armorMax; this.dead = false; this.stamina = 100; this.slowT = 0; this.stims = this.stimMax; this.healT = 0;
    this.computeEye(this.currEye); this.prevEye.copy(this.currEye);
  }
}
