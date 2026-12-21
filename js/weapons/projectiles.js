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
    // 로켓: 올리브 몸통 + 원뿔 탄두 + 뒤 날개, 꽁무니 불꽃
    const r = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: 0x46503a, metalness: 0.3, roughness: 0.6 });
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 14), body); c1.rotation.x = Math.PI / 2; c1.position.z = -0.05; r.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 14), body); c2.rotation.x = -Math.PI / 2; c2.position.z = -0.18; r.add(c2);
    const c3 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.5, roughness: 0.5 })); c3.rotation.x = Math.PI / 2; c3.position.z = 0.12; r.add(c3);
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.3, 10), glowM); fl.rotation.x = Math.PI / 2; fl.position.z = 0.38; r.add(fl);
    this.rocketProto = r;
  }

  // origin: 총구 월드 좌표, vel: 초기 속도
  launch(type, origin, vel, owner) {
    const mesh = (WEAPONS[type]?.proj?.rocket ? this.rocketProto : this.proto).clone(); mesh.position.copy(origin); this.scene.add(mesh);
    this.list.push({ type, p: origin.clone(), v: vel.clone(), mesh, dist: 0, t: 0, owner, dud: false, smokeT: 0 });
  }

  // dummies: 표적 판정용 (몸에 맞아도 폭발), collider: 플레이어 (제외)
  update(dt, { dummies, collider, onExplode }) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const P = this.list[i], W = WEAPONS[P.type];
      P.t += dt;
      const g = G * (W.proj.g ?? 1), n = W.proj.rocket ? 4 : 3, h = dt / n;
      let done = false;
      for (let k = 0; k < n && !done; k++) {
        const np = P.p.clone().addScaledVector(P.v, h); np.y -= 0.5 * g * h * h;
        P.v.y -= g * h;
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
        if (W.proj.rocket) {   // 로켓: 굵고 오래 남는 연기 꼬리 + 불꽃
          P.smokeT = 0.016;
          this.effects.emit(P.p, { tex: 'smoke', life: 1.6 + Math.random() * 0.8, size: [0.15, 1.1], opacity: 0.3, color: 0xd6d2ca, drag: 1.5, vel: [(Math.random() - 0.5) * 0.4, 0.15, (Math.random() - 0.5) * 0.4] });
          this.effects.emit(P.p, { tex: 'fire', life: 0.08, size: [0.35, 0.15], additive: true, color: 0xffb060 });
        } else {
          P.smokeT = 0.03;
          this.effects.emit(P.p, { tex: 'smoke', life: 0.5, size: [0.05, 0.25], opacity: 0.12, color: 0xcfcac2, drag: 2 });
        }
      }
    }
  }
  remove(i) { const P = this.list[i]; this.scene.remove(P.mesh); this.list.splice(i, 1); }
  clear() { for (let i = this.list.length - 1; i >= 0; i--) this.remove(i); }
}
