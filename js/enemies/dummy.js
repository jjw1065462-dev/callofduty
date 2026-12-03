// 사격장 표적 병사 (1단계용. 다음 단계에서 AI 병사로 교체)
import * as THREE from 'three';

const HP = 100;

export class Dummy {
  constructor(scene, M, spot, idx) {
    this.base = new THREE.Vector3(...spot.p);
    this.patrol = spot.patrol || null; // [ax, az, range]
    this.yaw0 = spot.yaw || 0;
    this.phase = idx * 1.7;
    this.root = new THREE.Group();      // 바닥 기준 (넘어질 때 회전축)
    this.body = new THREE.Group();
    this.root.add(this.body);
    scene.add(this.root);
    this.hitMeshes = [];

    const mat = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    this.mats = {
      cloth: M.camo.mat.clone(), vest: mat(0x3b3d2e), skin: mat(0x8a6a52, 0.7), helmet: mat(0x4a4c38, 0.6), boot: mat(0x1d1d1b),
    };
    const part = (geo, m, x, y, z, zone, rx = 0) => {
      const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.x = rx;
      mesh.castShadow = true; mesh.userData = { dummy: this, zone };
      this.body.add(mesh); this.hitMeshes.push(mesh); return mesh;
    };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // 다리
    part(B(0.16, 0.82, 0.18), this.mats.cloth, -0.11, 0.45, 0, 'limb');
    part(B(0.16, 0.82, 0.18), this.mats.cloth, 0.11, 0.45, 0, 'limb');
    part(B(0.17, 0.1, 0.28), this.mats.boot, -0.11, 0.05, -0.04, 'limb');
    part(B(0.17, 0.1, 0.28), this.mats.boot, 0.11, 0.05, -0.04, 'limb');
    // 몸통, 방탄조끼
    part(B(0.44, 0.6, 0.24), this.mats.cloth, 0, 1.16, 0, 'body');
    part(B(0.46, 0.44, 0.3), this.mats.vest, 0, 1.2, 0, 'body');
    for (const x of [-0.12, 0, 0.12]) part(B(0.1, 0.13, 0.05), this.mats.vest, x, 1.08, -0.17, 'body');
    // 팔 (총을 겨눈 자세)
    part(B(0.13, 0.13, 0.5), this.mats.cloth, -0.28, 1.32, -0.18, 'limb', -0.15);
    part(B(0.13, 0.13, 0.5), this.mats.cloth, 0.24, 1.3, -0.24, 'limb', -0.05);
    // 소총 실루엣
    const gun = new THREE.Mesh(B(0.06, 0.1, 0.85), mat(0x222222, 0.5)); gun.position.set(0.05, 1.38, -0.45); gun.castShadow = true; this.body.add(gun);
    // 머리, 헬멧
    part(new THREE.SphereGeometry(0.12, 14, 10), this.mats.skin, 0, 1.6, 0, 'head');
    const helm = part(new THREE.SphereGeometry(0.145, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), this.mats.helmet, 0, 1.62, 0, 'head');
    helm.scale.set(1, 0.85, 1.08);
    // 표적 표시용 바닥 원
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.48, 24), new THREE.MeshBasicMaterial({ color: 0xf0b429, transparent: true, opacity: 0.5, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; this.root.add(ring); this.ring = ring;

    this.allMats = Object.values(this.mats);
    this.reset();
  }

  reset() {
    this.hp = HP; this.alive = true; this.deathT = 0; this.flash = 0; this.stun = 0; this.rise = 1;
    this.root.position.copy(this.base); this.root.rotation.set(0, this.yaw0, 0);
    this.body.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0);
    this.root.visible = true; this.ring.visible = true;
  }

  chest(out) { return out.copy(this.root.position).add(new THREE.Vector3(0, 1.2, 0)); }
  head(out) { return out.copy(this.root.position).add(new THREE.Vector3(0, 1.6, 0)); }

  hit(dmg) {
    if (!this.alive) return false;
    this.hp -= dmg; this.flash = 0.12;
    if (this.hp <= 0) { this.alive = false; this.deathT = 0; this.ring.visible = false; return true; }
    return false;
  }

  update(dt, playerPos) {
    if (this.flash > 0) this.flash -= dt;
    const e = this.flash > 0 ? 0.6 : 0;
    for (const m of this.allMats) { m.emissive.setRGB(e, 0, 0); }

    if (!this.alive) {
      this.deathT += dt;
      const t = Math.min(1, this.deathT / 0.45);
      this.body.rotation.x = (t * t) * (Math.PI / 2 - 0.05);  // 뒤로 넘어짐
      if (this.deathT > 3.5) this.root.visible = false;
      if (this.deathT > 6) { this.reset(); this.rise = 0; }
      this.root.updateMatrixWorld(true);
      return;
    }
    if (this.rise < 1) { this.rise = Math.min(1, this.rise + dt * 2.5); this.body.rotation.x = (1 - this.rise) * (Math.PI / 2); }
    if (this.stun > 0) {
      this.stun -= dt;
      this.body.rotation.z = Math.sin(this.stun * 9) * 0.08;
    } else {
      this.body.rotation.z = 0;
      if (this.patrol) {
        this.phase += dt;
        const [ax, az, range] = this.patrol;
        const s = Math.sin(this.phase * 0.55) * range;
        this.root.position.set(this.base.x + ax * s, this.base.y, this.base.z + az * s);
      }
      // 플레이어 쪽으로 천천히 돌아봄
      const dx = playerPos.x - this.root.position.x, dz = playerPos.z - this.root.position.z;
      const want = Math.atan2(-dx, -dz);
      let d = want - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.root.rotation.y += d * Math.min(1, dt * 2);
    }
    this.root.updateMatrixWorld(true);
  }
}

export class Dummies {
  constructor(scene, M, spots) {
    this.list = spots.map((s, i) => new Dummy(scene, M, s, i));
    this.hitMeshes = this.list.flatMap(d => d.hitMeshes);
  }
  update(dt, playerPos) { for (const d of this.list) d.update(dt, playerPos); }
  alive() { return this.list.filter(d => d.alive); }
}
