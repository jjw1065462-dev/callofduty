// 탄피: 쏠 때마다 배출구에서 오른쪽 위로 튀어나감(1인칭 화면) → 잠시 뒤 발밑에 떨어져 몇 번 튀고 바닥에 남음
// 바닥 탄피는 한 번에 그리는 인스턴스 메시 (최대 MAX개, 오래된 것부터 재사용)
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';

const MAX = 48, VM = 6;
const G = 9.8;
// 크기: 소총 5.56mm (길이 45mm), 권총 9mm (길이 19mm)
const SIZE = { rifle: [0.0048, 0.045], pistol: [0.0052, 0.019], dmr: [0.0058, 0.051], sniper: [0.0068, 0.07], shotgun: [0.0105, 0.068] };
// 배출구 위치 (각 무기 모델 기준)
const PORT = { rifle: [0.03, 0.06, -0.02], pistol: [0.016, 0.045, -0.005], dmr: [0.03, 0.06, -0.02], sniper: [0.024, 0.05, 0.02], shotgun: [0.03, 0.04, -0.02] };

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);

function brass(env) {
  return new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.9, roughness: 0.32, envMapIntensity: env });
}
function caseGeometry() {
  // 길이 1, 반지름 1 기준 (모양: 몸통 + 좁아지는 목)
  const pts = [[0, -0.5], [1, -0.5], [1, 0.22], [0.72, 0.32], [0.72, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 8);
}

export class Shells {
  constructor(vmScene, scene, physics) {
    this.physics = physics;
    const geo = caseGeometry();
    // 1인칭 화면용 (손 모델과 같은 장면)
    this.vm = [];
    const vmMat = brass(1.2);
    for (let i = 0; i < VM; i++) {
      const m = new THREE.Mesh(geo, vmMat); m.visible = false; m.frustumCulled = false; m.renderOrder = 4;
      vmScene.add(m); this.vm.push({ m, t: 0, vel: new THREE.Vector3(), axis: new THREE.Vector3(), spin: 0 });
    }
    this.vi = 0;
    // 바닥용
    this.mesh = new THREE.InstancedMesh(geo, brass(1), MAX);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.receiveShadow = false;
    scene.add(this.mesh);
    this.list = []; this.wi = 0;
    this.pending = [];
    this.onBounce = null; // (세기, 종류) → 소리
  }

  // 사격 1발. model: 무기 모델, kind: 'rifle' | 'pistol', camera: 월드 카메라
  eject(model, kind, camera) {
    const [r, len] = SIZE[kind];
    const s = this.vm[this.vi]; this.vi = (this.vi + 1) % VM;
    const p = PORT[kind];
    model.group.updateMatrixWorld(true);
    s.m.position.set(p[0], p[1], p[2]).applyMatrix4(model.group.matrixWorld);
    s.m.scale.set(r, len, r);
    s.m.quaternion.setFromUnitVectors(Y, X);
    // 1인칭 공간: 오른쪽 위로, 약간 뒤로
    s.vel.set(1.3 + Math.random() * 0.5, 0.9 + Math.random() * 0.5, 0.15 + Math.random() * 0.25);
    s.axis.set(Math.random() - 0.5, Math.random() - 0.5, 1).normalize(); s.spin = 25 + Math.random() * 15;
    s.t = 0; s.m.visible = true;
    // 바닥 탄피는 화면 밖(오른쪽 아래)에서 떨어지기 시작
    this.pending.push({ t: 0.16, kind, cam: camera });
  }

  spawnWorld(kind, camera) {
    const e = camera.matrixWorld.elements;
    const right = _v.set(e[0], 0, e[2]).normalize();
    const fwd = new THREE.Vector3(-e[8], 0, -e[10]).normalize();
    const pos = camera.position.clone().addScaledVector(right, 0.3).addScaledVector(fwd, 0.15); pos.y -= 0.3;
    const vel = right.clone().multiplyScalar(0.7 + Math.random() * 0.7).addScaledVector(fwd, (Math.random() - 0.3) * 0.6); vel.y = 0.4 + Math.random() * 0.6;
    // 발밑 바닥 높이
    const h = this.physics.ray({ x: pos.x + vel.x * 0.4, y: pos.y + 0.3, z: pos.z + vel.z * 0.4 }, { x: 0, y: -1, z: 0 }, 4, null, PLAYER_QUERY);
    const ground = h ? h.point.y : pos.y - 1.5;
    let s = this.list[this.wi];
    if (!s) { s = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion(), axis: new THREE.Vector3(), spin: 0 }; this.list[this.wi] = s; }
    this.wi = (this.wi + 1) % MAX;
    const [r, len] = SIZE[kind];
    Object.assign(s, { kind, r, len, ground, rest: false, bounces: 0 });
    s.pos.copy(pos); s.vel.copy(vel);
    s.q.setFromUnitVectors(Y, right);
    s.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); s.spin = 20 + Math.random() * 15;
    this.mesh.count = this.list.length;
  }

  update(dt) {
    for (const s of this.vm) {
      if (!s.m.visible) continue;
      s.t += dt;
      if (s.t > 0.4) { s.m.visible = false; continue; }
      s.vel.y -= G * 0.6 * dt;
      s.m.position.addScaledVector(s.vel, dt);
      s.m.quaternion.premultiply(_q.setFromAxisAngle(s.axis, s.spin * dt));
    }
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i]; p.t -= dt;
      if (p.t <= 0) { this.spawnWorld(p.kind, p.cam); this.pending.splice(i, 1); }
    }
    let dirty = false;
    for (let i = 0; i < this.list.length; i++) {
      const s = this.list[i];
      if (!s.rest) {
        dirty = true;
        s.vel.y -= G * dt;
        s.pos.addScaledVector(s.vel, dt);
        s.q.premultiply(_q.setFromAxisAngle(s.axis, s.spin * dt));
        const floor = s.ground + s.r;
        if (s.pos.y <= floor) {
          s.pos.y = floor;
          const hit = -s.vel.y;
          if (hit > 0.6 && s.bounces < 3) {
            this.onBounce?.(Math.min(1, hit / 4), s.kind);
            s.vel.y = hit * (0.3 + Math.random() * 0.15);
            s.vel.x = s.vel.x * 0.45 + (Math.random() - 0.5) * 0.4; s.vel.z = s.vel.z * 0.45 + (Math.random() - 0.5) * 0.4;
            s.spin *= 0.6; s.bounces++;
          } else {
            // 눕힌 채로 멈춤
            s.rest = true;
            const e = new THREE.Euler().setFromQuaternion(s.q, 'YXZ');
            s.q.setFromAxisAngle(Y, e.y).multiply(_q2.setFromAxisAngle(X, Math.PI / 2));
          }
        }
        this.mesh.setMatrixAt(i, _m.compose(s.pos, s.q, _s.set(s.r, s.len, s.r)));
      }
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
