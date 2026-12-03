// 수류탄 / 섬광탄 투척 (Rapier 물리) + 자동 각도 계산 + 궤적 미리보기
import * as THREE from 'three';
import { R, PROJECTILE_GROUPS, PLAYER_QUERY } from '../physics.js';
import { WEAPONS } from './config.js';

const G = 9.81;

// 목표 지점에 떨어지도록 발사 속도 계산 (낮은 궤도). 닿지 않으면 45°
export function solveThrow(from, to, speed) {
  const dx = to.x - from.x, dz = to.z - from.z, dy = to.y - from.y;
  const d = Math.hypot(dx, dz);
  const v2 = speed * speed;
  const disc = v2 * v2 - G * (G * d * d + 2 * dy * v2);
  let ang;
  if (disc < 0 || d < 0.01) ang = Math.PI / 4;
  else ang = Math.atan2(v2 - Math.sqrt(disc), G * d);
  const hx = d > 0.01 ? dx / d : 0, hz = d > 0.01 ? dz / d : 0;
  return new THREE.Vector3(hx * Math.cos(ang) * speed, Math.sin(ang) * speed, hz * Math.cos(ang) * speed);
}

export class Grenades {
  constructor(scene, physics, effects, audio) {
    this.scene = scene; this.physics = physics; this.effects = effects; this.audio = audio;
    this.list = [];
    this.meshes = {
      grenade: () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshStandardMaterial({ color: 0x4b5133, roughness: 0.7 })); m.scale.y = 1.15; return m; },
      flash: () => new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.11, 12), new THREE.MeshStandardMaterial({ color: 0x5a5f63, roughness: 0.5, metalness: 0.5 })),
    };
    // 궤적 미리보기
    const N = 60;
    this.previewGeo = new THREE.BufferGeometry();
    this.previewGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.preview = new THREE.Line(this.previewGeo, new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.25, gapSize: 0.15, transparent: true, opacity: 0.85, depthTest: false }));
    this.preview.frustumCulled = false; this.preview.renderOrder = 5; this.preview.visible = false;
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthTest: false, side: THREE.DoubleSide }));
    this.marker.renderOrder = 5; this.marker.visible = false;
    scene.add(this.preview, this.marker);
    this.N = N;
  }

  // 궤적 계산: 점 목록 + 착지 지점
  trace(origin, vel, excludeCollider) {
    const pts = [origin.clone()];
    const p = origin.clone(), v = vel.clone(), dt = 0.035;
    let hit = null;
    for (let i = 1; i < this.N; i++) {
      const np = p.clone().addScaledVector(v, dt); np.y -= 0.5 * G * dt * dt; v.y -= G * dt;
      const seg = np.clone().sub(p), len = seg.length();
      const h = this.physics.ray(p, seg.normalize(), len, excludeCollider, PLAYER_QUERY);
      if (h) { hit = h; pts.push(new THREE.Vector3(h.point.x, h.point.y, h.point.z)); break; }
      pts.push(np); p.copy(np);
    }
    return { pts, hit };
  }
  showPreview(origin, vel, excludeCollider, color) {
    const { pts, hit } = this.trace(origin, vel, excludeCollider);
    const arr = this.previewGeo.attributes.position.array;
    for (let i = 0; i < this.N; i++) { const q = pts[Math.min(i, pts.length - 1)]; arr[i * 3] = q.x; arr[i * 3 + 1] = q.y; arr[i * 3 + 2] = q.z; }
    this.previewGeo.attributes.position.needsUpdate = true;
    this.previewGeo.setDrawRange(0, pts.length);
    this.preview.computeLineDistances();
    this.preview.material.color.setHex(color); this.marker.material.color.setHex(color);
    this.preview.visible = true;
    if (hit) {
      this.marker.visible = true;
      this.marker.position.set(hit.point.x, hit.point.y + 0.03, hit.point.z);
      this.marker.lookAt(hit.point.x + hit.normal.x, hit.point.y + hit.normal.y + 0.03, hit.point.z + hit.normal.z);
    } else this.marker.visible = false;
  }
  hidePreview() { this.preview.visible = false; this.marker.visible = false; }

  throw(type, origin, vel, fuse) {
    const mesh = this.meshes[type](); mesh.castShadow = true;
    mesh.position.copy(origin); this.scene.add(mesh);
    const body = this.physics.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(origin.x, origin.y, origin.z)
      .setLinvel(vel.x, vel.y, vel.z).setAngvel({ x: 6, y: 2, z: 3 }).setCcdEnabled(true).setLinearDamping(0.05).setAngularDamping(1.2));
    this.physics.world.createCollider(R.ColliderDesc.ball(0.05).setDensity(3).setRestitution(0.35).setFriction(0.8).setCollisionGroups(PROJECTILE_GROUPS), body);
    this.list.push({ type, mesh, body, fuse, lastV: vel.clone(), bounceCd: 0 });
  }

  update(dt, onExplode) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const g = this.list[i];
      const t = g.body.translation(), r = g.body.rotation(), v = g.body.linvel();
      g.mesh.position.set(t.x, t.y, t.z); g.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      const nv = new THREE.Vector3(v.x, v.y, v.z);
      g.bounceCd -= dt;
      if (nv.distanceTo(g.lastV) > 2.5 && g.bounceCd <= 0) { this.audio.bounce(); g.bounceCd = 0.12; }
      g.lastV.copy(nv);
      g.fuse -= dt;
      if (g.fuse <= 0 || t.y < -20) {
        this.physics.world.removeRigidBody(g.body);
        this.scene.remove(g.mesh); g.mesh.geometry.dispose();
        this.list.splice(i, 1);
        onExplode(g.type, new THREE.Vector3(t.x, t.y, t.z));
      }
    }
  }
}

export { WEAPONS };
