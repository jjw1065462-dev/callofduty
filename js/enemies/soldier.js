// 적 병사: 스킨 메시 + Mixamo 애니메이션(다리/몸) + 팔 IK(소총 거총 자세)
// Dummies 와 같은 인터페이스: list, hitMeshes, alive, root, chest(), head(), hit(), stun, reset()
import * as THREE from 'three';
import { clone as skClone } from '../../lib/jsm/utils/SkeletonUtils.js';

const HP = 100;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const _a = V(), _b = V(), _c = V(), _t = V(), _m = V(), _e = V();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _mat = new THREE.Matrix4(), _mat2 = new THREE.Matrix4();

// 뼈의 월드 회전을 q 만큼 더 돌림 (부모 기준 로컬 회전으로 환산)
function rotateWorld(bone, q) {
  bone.getWorldQuaternion(_q2); bone.parent.getWorldQuaternion(_q3);
  bone.quaternion.copy(_q3.invert().multiply(q.clone().multiply(_q2)));
  bone.updateMatrixWorld(true);
}
function setWorldQuat(bone, wq) {
  bone.parent.getWorldQuaternion(_q3);
  bone.quaternion.copy(_q3.invert().multiply(wq));
  bone.updateMatrixWorld(true);
}
// 두 뼈 IK: upper(어깨)-lower(팔꿈치)-end(손목). target, pole 은 월드 좌표
function twoBoneIK(upper, lower, end, target, pole) {
  upper.getWorldPosition(_a); lower.getWorldPosition(_b); end.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c);
  _t.copy(target).sub(_a); const d = clamp(_t.length(), 0.05, (l1 + l2) * 0.998); _t.normalize();
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  _m.copy(pole).sub(_a); _m.addScaledVector(_t, -_m.dot(_t)).normalize();
  _e.copy(_a).addScaledVector(_t, l1 * cosA).addScaledVector(_m, l1 * sinA);   // 원하는 팔꿈치 위치
  _q.setFromUnitVectors(_b.clone().sub(_a).normalize(), _e.clone().sub(_a).normalize());
  rotateWorld(upper, _q);
  lower.getWorldPosition(_b); end.getWorldPosition(_c);
  const want = _a.clone().addScaledVector(_t, d);
  _q.setFromUnitVectors(_c.clone().sub(_b).normalize(), want.sub(_b).normalize());
  rotateWorld(lower, _q);
}
// 두 축(손가락 방향 K, 손바닥 방향 N)으로 회전 만들기
function basisQuat(K, N) {
  const k = K.clone().normalize(), n = N.clone().addScaledVector(k, -N.dot(k)).normalize(), s = V().crossVectors(k, n);
  return new THREE.Quaternion().setFromRotationMatrix(_mat.makeBasis(k, n, s));
}

export class Soldier {
  constructor(scene, tpl, spot, idx) {
    this.tpl = tpl;
    this.base = new THREE.Vector3(...spot.p);
    this.patrol = spot.patrol || null;
    this.yaw0 = spot.yaw || 0;
    this.phase = idx * 1.7;
    this.root = new THREE.Group();
    this.body = new THREE.Group(); this.root.add(this.body);
    scene.add(this.root);

    this.model = skClone(tpl.scene); this.body.add(this.model);
    const bone = (n) => this.model.getObjectByName('mixamorig' + n);
    this.b = {};
    for (const n of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) this.b[n] = bone(n);
    for (const s of ['Left', 'Right']) {
      for (const n of ['Shoulder', 'Arm', 'ForeArm', 'Hand']) this.b[s + n] = bone(s + n);
      this.b[s + 'Fingers'] = ['Index', 'Middle', 'Ring', 'Pinky'].map(f => [1, 2, 3].map(k => bone(s + 'Hand' + f + k)));
      this.b[s + 'Thumb'] = [1, 2, 3].map(k => bone(s + 'HandThumb' + k));
    }
    // 기본 자세(T포즈) 정보: 손의 손가락 방향/손바닥 방향 (모델 기준)
    this.model.updateMatrixWorld(true);
    const inv = this.model.matrixWorld.clone().invert();
    this.bind = {};
    for (const s of ['Left', 'Right']) {
      const h = this.b[s + 'Hand'], mid = bone(s + 'HandMiddle1');
      const hp = h.getWorldPosition(V()).applyMatrix4(inv), mp = mid.getWorldPosition(V()).applyMatrix4(inv);
      const K = mp.sub(hp).normalize(), N = V(0, -1, 0);
      this.bind[s] = { K, N, q: h.getWorldQuaternion(new THREE.Quaternion()), basis: basisQuat(K, N) };
      this.bind[s + 'Fingers'] = this.b[s + 'Fingers'].flat().concat(this.b[s + 'Thumb']).map(b => b.quaternion.clone());
    }
    this.mixer = new THREE.AnimationMixer(this.model);
    this.act = {
      idle: this.mixer.clipAction(tpl.clips.Idle),
      walk: this.mixer.clipAction(tpl.clips.Walk),
    };
    this.act.idle.play(); this.act.walk.play(); this.act.walk.setEffectiveWeight(0);
    this.mixer.update(idx * 0.37);

    this.rifle = tpl.rifle.clone(); this.body.add(this.rifle);

    this.hitMeshes = [];
    this.model.traverse(o => { if (o.name === 'hit') { o.userData.dummy = this; this.hitMeshes.push(o); } });

    // 표적 표시용 바닥 원 (사격장)
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.47, 28), new THREE.MeshBasicMaterial({ color: 0xf0b429, transparent: true, opacity: 0.35, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; this.root.add(ring); this.ring = ring;

    this.aimT = 0; this.pitch = 0; this.flinch = 0;
    this.reset();
  }

  reset() {
    this.hp = HP; this.alive = true; this.deathT = 0; this.stun = 0; this.rise = 1; this.flinch = 0;
    this.root.position.copy(this.base); this.root.rotation.set(0, this.yaw0, 0);
    this.body.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0);
    this.root.visible = true; this.ring.visible = true;
  }

  chest(out) { return this.b.Spine2.getWorldPosition(out); }
  head(out) { return this.b.Head.getWorldPosition(out).add(new THREE.Vector3(0, 0.1, 0)); }

  hit(dmg) {
    if (!this.alive) return false;
    this.hp -= dmg; this.flinch = 1;
    if (this.hp <= 0) {
      this.alive = false; this.deathT = 0; this.ring.visible = false;
      this.fallDir = Math.random() < 0.5 ? -1 : 1;
      return true;
    }
    return false;
  }

  // 소총 위치 (body 기준): 개머리판을 오른쪽 어깨에, aim=1 이면 거총, 0 이면 총구를 내린 경계 자세
  placeRifle(aim, pitch) {
    const inv = _mat2.copy(this.body.matrixWorld).invert();
    const chest = this.b.Spine2.getWorldPosition(V()).applyMatrix4(inv);
    const pocket = chest.add(V(0.115, 0.1, -0.13));
    const butt = V(0, -0.012, 0.372);
    const down = (1 - aim) * 0.62;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch - down, 0.06 + (1 - aim) * 0.35, (1 - aim) * 0.25, 'YXZ'));
    this.rifle.quaternion.copy(q);
    this.rifle.position.copy(pocket).sub(butt.applyQuaternion(q));
    this.rifle.updateMatrixWorld(true);
  }

  // 팔 IK + 손 방향 + 손가락 말기
  poseArms() {
    const R = this.rifle, rq = R.getWorldQuaternion(new THREE.Quaternion());
    const W = (x, y, z) => R.localToWorld(V(x, y, z));
    const bodyPole = (x, y, z) => this.body.localToWorld(V(x, y, z));
    const tr = W(0.022, -0.072, 0.175), tl = W(-0.012, -0.03, -0.3);
    twoBoneIK(this.b.RightArm, this.b.RightForeArm, this.b.RightHand, tr, bodyPole(0.55, 0.7, 0.25));
    twoBoneIK(this.b.LeftArm, this.b.LeftForeArm, this.b.LeftHand, tl, bodyPole(-0.45, 0.75, -0.25));
    // 손 방향: 오른손은 손잡이를 앞-아래로 감싸고, 왼손은 손바닥을 위로 총열덮개를 받침
    // 손 월드 회전 = 원하는 축 * (기본 축)⁻¹ * (기본 손 회전)   (기본값은 모델 기준, 생성 시 모델=월드)
    const handQ = (side, K, N) => {
      const bind = this.bind[side];
      return basisQuat(K.applyQuaternion(rq), N.applyQuaternion(rq)).multiply(bind.basis.clone().invert()).multiply(bind.q);
    };
    setWorldQuat(this.b.RightHand, handQ('Right', V(-0.25, -0.62, -0.74), V(-0.95, 0.15, 0.2)));
    setWorldQuat(this.b.LeftHand, handQ('Left', V(0.55, 0.05, -0.83), V(0.1, 1, 0.1)));
    // 손가락 말기 (손바닥 쪽으로)
    for (const s of ['Left', 'Right']) {
      const bq = this.bind[s + 'Fingers'], all = this.b[s + 'Fingers'].flat().concat(this.b[s + 'Thumb']);
      all.forEach((b, i) => b.quaternion.copy(bq[i]));
      const h = this.b[s + 'Hand']; h.updateMatrixWorld(true);
      const hq = h.getWorldQuaternion(new THREE.Quaternion());
      const bind = this.bind[s];
      const rel = hq.clone().multiply(bind.q.clone().invert()); // 손의 현재 회전 (기본 자세 대비)
      const K = bind.K.clone().applyQuaternion(rel), N = bind.N.clone().applyQuaternion(rel);
      const axis = V().crossVectors(K, N).normalize();
      const curl = s === 'Right' ? [1.25, 1.35, 0.9] : [1.0, 1.2, 0.8];
      for (const chain of this.b[s + 'Fingers']) chain.forEach((b, k) => { _q.setFromAxisAngle(axis, curl[k]); rotateWorld(b, _q); });
      const ta = axis.clone().lerp(K, 0.4).normalize();
      this.b[s + 'Thumb'].forEach((b, k) => { _q.setFromAxisAngle(ta, [0.35, 0.45, 0.4][k]); rotateWorld(b, _q); });
    }
  }

  update(dt, playerPos) {
    if (!this.alive) {
      this.deathT += dt;
      const t = Math.min(1, this.deathT / 0.55), e = t * t;
      this.body.rotation.x = e * (Math.PI / 2 - 0.08);
      this.body.rotation.z = e * 0.25 * this.fallDir;
      this.body.position.y = -e * 0.05;
      if (this.deathT > 3.5) this.root.visible = false;
      if (this.deathT > 6) { this.reset(); this.rise = 0; }
      this.root.updateMatrixWorld(true);
      return;
    }
    if (this.rise < 1) { this.rise = Math.min(1, this.rise + dt * 2.5); this.body.rotation.x = (1 - this.rise) * (Math.PI / 2); }
    let speed = 0;
    if (this.stun > 0) {
      this.stun -= dt;
      this.body.rotation.z = Math.sin(this.stun * 9) * 0.06;
    } else {
      this.body.rotation.z = 0;
      if (this.patrol) {
        this.phase += dt;
        const [ax, az, range] = this.patrol;
        const s = Math.sin(this.phase * 0.55) * range;
        speed = Math.abs(Math.cos(this.phase * 0.55) * range * 0.55);
        this.root.position.set(this.base.x + ax * s, this.base.y, this.base.z + az * s);
      }
      const dx = playerPos.x - this.root.position.x, dz = playerPos.z - this.root.position.z;
      const want = Math.atan2(-dx, -dz);
      let d = want - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.root.rotation.y += d * Math.min(1, dt * 2);
      // 가까우면 거총, 멀면 경계 자세
      const dist = Math.hypot(dx, dz);
      const wantAim = this.stun > 0 ? 0 : dist < 32 ? 1 : 0;
      this.aimT += (wantAim - this.aimT) * Math.min(1, dt * 3);
      const dy = (playerPos.y + 1.5) - (this.root.position.y + 1.45);
      this.pitch += (clamp(Math.atan2(dy, dist), -0.5, 0.5) - this.pitch) * Math.min(1, dt * 4);
    }
    // 애니메이션: 걷기/대기 섞기
    const wk = clamp(speed / 1.2, 0, 1);
    this.act.walk.setEffectiveWeight(wk); this.act.idle.setEffectiveWeight(1 - wk);
    this.act.walk.timeScale = 0.8 + wk * 0.4;
    this.mixer.update(dt);
    // 맞았을 때 움찔
    if (this.flinch > 0) {
      this.flinch = Math.max(0, this.flinch - dt * 5);
      this.b.Spine1.rotateX(-0.25 * this.flinch);
    }
    this.root.updateMatrixWorld(true);
    this.placeRifle(this.aimT, this.pitch);
    this.poseArms();
    this.root.updateMatrixWorld(true);
  }
}

export class Soldiers {
  constructor(scene, tpl, spots) {
    this.list = spots.map((s, i) => new Soldier(scene, tpl, s, i));
    this.hitMeshes = this.list.flatMap(d => d.hitMeshes);
  }
  update(dt, playerPos) { for (const d of this.list) d.update(dt, playerPos); }
  alive() { return this.list.filter(d => d.alive); }
}
