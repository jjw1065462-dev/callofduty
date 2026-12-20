// 유탄: 포물선으로 날아가 처음 닿는 곳에서 폭발 (무장 거리 안에서 닿으면 불발 — 튕겨서 떨어짐)
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';
import { WEAPONS } from './config.js';

const G = 9.81;
const _d = new THREE.Vector3(), _n = new THREE.Vector3(), _rc = new THREE.Raycaster();

export class Projectiles {
  constructor(scene, physics, effects, audio) {
    this.scene = scene; this.physics = physics; this.effects = effects; this.audio = audio;
    this.list = [];
    // 40mm 탄: 황동 몸통 + 회색 탄두 (작아서 한 덩어리)
    const g = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: 0xb08a48, metalness: 0.8, roughness: 0.35 });
    const head = new THREE.MeshStandardMaterial({ color: 0x5a5f52, metalness: 0.4, roughness: 0.5 });
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 12), brass); a.rotation.x = Math.PI / 2; a.position.z = 0.02; g.add(a);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.02, 0.05, 12), head); b.rotation.x = Math.PI / 2; b.position.z = -0.03; g.add(b);
    this.proto = g;
  }

  // origin: 총구 월드 좌표, vel: 초기 속도
  launch(type, origin, vel, owner) {
    const mesh = this.proto.clone(); mesh.position.copy(origin); this.scene.add(mesh);
    this.list.push({ type, p: origin.clone(), v: vel.clone(), mesh, dist: 0, t: 0, owner, dud: false, smokeT: 0 });
  }

  // dummies: 표적 판정용 (몸에 맞아도 폭발), collider: 플레이어 (제외)
  update(dt, { dummies, collider, onExplode }) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const P = this.list[i], W = WEAPONS[P.type];
      P.t += dt;
      const n = 3, h = dt / n;
      let done = false;
      for (let k = 0; k < n && !done; k++) {
        const np = P.p.clone().addScaledVector(P.v, h); np.y -= 0.5 * G * h * h;
        P.v.y -= G * h;
        _d.subVectors(np, P.p); const len = _d.length(); if (len < 1e-6) continue; _d.divideScalar(len);
        const wh = this.physics.ray(P.p, _d, len, collider, PLAYER_QUERY);
        let hit = wh ? { toi: wh.toi, point: new THREE.Vector3(wh.point.x, wh.point.y, wh.point.z), normal: wh.normal } : null;
        if (dummies && !P.dud) {
          _rc.set(P.p, _d); _rc.far = len;
          const dh = _rc.intersectObjects(dummies.hitMeshes, false).find(x => { const d = x.object.userData.dummy; return d.alive && d.root.visible; });
          if (dh && (!hit || dh.distance < hit.toi)) hit = { toi: dh.distance, point: dh.point.clone(), normal: _n.copy(_d).negate().clone(), dummy: dh.object.userData.dummy };
        }
        if (hit) {
          P.dist += hit.toi;
          if (P.dist < (W.proj.arm || 0) && !P.dud) {
            // 불발: 무장 전에 닿음 → 둔탁하게 튕겨 떨어지고 곧 사라짐
            P.dud = true; this.audio.bounce?.();
            const nn = new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z);
            P.v.reflect(nn).multiplyScalar(0.25); P.p.copy(hit.point).addScaledVector(nn, 0.03);
            if (hit.dummy) hit.dummy.hit(25, { dir: _d.clone(), force: 1.2, point: hit.point });
            continue;
          }
          if (P.dud) { if (P.t > 0.4) { done = true; this.remove(i); } else { P.v.multiplyScalar(0.3); } break; }
          // 표면에서 살짝 띄워 폭발 (벽 속에서 터지지 않게)
          const at = hit.point.clone().addScaledVector(_d, -0.15);
          this.remove(i); onExplode(P.type, at, hit.dummy || null); done = true;
          break;
        }
        P.dist += len; P.p.copy(np);
      }
      if (done) continue;
      if (P.t > 9 || P.p.y < -60) { this.remove(i); continue; }
      P.mesh.position.copy(P.p);
      P.mesh.lookAt(_n.copy(P.p).sub(P.v));
      if (!P.dud && (P.smokeT -= dt) <= 0) {
        P.smokeT = 0.03;
        this.effects.emit(P.p, { tex: 'smoke', life: 0.5, size: [0.05, 0.25], opacity: 0.12, color: 0xcfcac2, drag: 2 });
      }
    }
  }
  remove(i) { const P = this.list[i]; this.scene.remove(P.mesh); this.list.splice(i, 1); }
  clear() { for (let i = this.list.length - 1; i >= 0; i--) this.remove(i); }
}
