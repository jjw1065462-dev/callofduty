// 수류탄 / 섬광탄 투척 (Rapier 물리) + 자동 각도 계산 + 궤적 미리보기
import * as THREE from 'three';
import { R, PROJECTILE_GROUPS, PLAYER_QUERY } from '../physics.js';
import { WEAPONS } from './config.js';
import { skinMeshes } from './gunSkins.js';

const G = 9.81;
const _rc = new THREE.Raycaster();
const SKIN = { flash: 0.026, wpgren: 0.026, sticky: 0.03, impact: 0.03 };   // 표면에서 띄우는 거리 (모양 반지름쯤)
const INERTIA = { x: 9e-4, y: 9e-4, z: 9e-4 };   // 실제보다 묵직하게 돎: 작은 물체는 바닥에 비스듬히 닿을 때 회전이 폭주해 하늘로 튀어 오르곤 했음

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

// 울퉁불퉁한 모양 (완전한 구가 아니라서 잘 굴러가지 않음): 렌더용 메시와 물리용 볼록 껍질 점들
const lump = (v) => 1 + 0.16 * Math.sin(7 * v.x + 1.3) * Math.sin(6 * v.y + 0.4) * Math.sin(7.5 * v.z + 2) + 0.07 * Math.sin(11 * (v.x - v.z) + 0.7);
function grenadeShape() {
  const R0 = 0.036, H = 1.22;                       // 반지름, 세로로 길쭉한 정도
  const shape = (geo) => {
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const k = lump(v) * (v.x > 0.55 ? 0.9 : 1);    // 한쪽 옆면은 납작
      p.setXYZ(i, v.x * R0 * k, v.y * R0 * H * k, v.z * R0 * k);
    }
    geo.computeVertexNormals(); return geo;
  };
  const body = shape(new THREE.IcosahedronGeometry(1, 3));
  const hull = [...shape(new THREE.IcosahedronGeometry(1, 1)).attributes.position.array];
  // 신관 + 손잡이(안전 레버): 한쪽으로 튀어나와 굴러가는 것을 막음
  hull.push(0.011, 0.058, 0.011, -0.011, 0.058, -0.011, 0.011, 0.058, -0.011, -0.011, 0.058, 0.011, 0.026, 0.05, 0, 0.034, 0.0, 0, 0.03, -0.03, 0);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(body, new THREE.MeshStandardMaterial({ color: 0x4b5133, roughness: 0.72, flatShading: false })));
  const metal = new THREE.MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.4, metalness: 0.8 });
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.018, 12), metal); fuse.position.y = 0.05; g.add(fuse);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.016), metal); lever.position.set(0.03, 0.02, 0); lever.rotation.z = 0.25; g.add(lever);
  return { group: g, hull: new Float32Array(hull) };
}
function flashShape() {
  // 팔각 기둥 + 레버 (원통보다 덜 구름)
  const r = 0.024, h = 0.055, pts = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; for (const y of [-h, h]) pts.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  pts.push(0.03, 0.05, 0, 0.034, -0.02, 0);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h * 2, 8), new THREE.MeshStandardMaterial({ color: 0x5a5f63, roughness: 0.5, metalness: 0.5, flatShading: true })));
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.012, 8), new THREE.MeshStandardMaterial({ color: 0x2d6db5, roughness: 0.5 })); top.position.y = h - 0.01; g.add(top);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.014), new THREE.MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.4, metalness: 0.8 }));
  lever.position.set(0.029, 0.015, 0); lever.rotation.z = 0.12; g.add(lever);
  return { group: g, hull: new Float32Array(pts) };
}

// 점착 수류탄(막대형): 나무 손잡이 + 원통 탄두 + 끝에 끈끈이 덮개(진녹색) + 빨간 신관 표시등. 붙는 쪽 = 탄두 끝(+y)
function stickyShape() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e4b2a, roughness: 0.75 }), head = new THREE.MeshStandardMaterial({ color: 0x3c4430, roughness: 0.55, metalness: 0.35 });
  const goo = new THREE.MeshStandardMaterial({ color: 0x2f3a22, roughness: 0.2, metalness: 0.05 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.13, 10), wood); handle.position.y = -0.075; g.add(handle);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.026, 0.07, 14), head); h.position.y = 0.02; g.add(h);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0295, 0.0295, 0.008, 14), new THREE.MeshStandardMaterial({ color: 0xd8b21c, roughness: 0.6 })); band.position.y = 0.0; g.add(band);
  const pad = new THREE.Mesh(new THREE.SphereGeometry(0.031, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), goo); pad.position.y = 0.055; pad.scale.y = 0.55; g.add(pad);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2010, emissiveIntensity: 2 })); lamp.position.set(0.022, 0.035, 0.018); g.add(lamp);
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (const y of [-0.015, 0.065]) pts.push(Math.cos(a) * 0.029, y, Math.sin(a) * 0.029); pts.push(Math.cos(a) * 0.013, -0.14, Math.sin(a) * 0.013); }
  g.children.splice(g.children.indexOf(lamp), 1); g.children.splice(1, 0, lamp);   // lamp = children[1] (깜빡임 갱신용)
  return { group: g, hull: new Float32Array(pts), lamp };
}

// 충격 수류탄: 짧은 원통 몸통 + 둥근 접촉 신관(황동) + 빨간 띠 + 꼬리 리본 (어디든 닿으면 바로 터짐)
function impactShape() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0x4f5536, roughness: 0.6, metalness: 0.2 }), brass = new THREE.MeshStandardMaterial({ color: 0xb08a3a, roughness: 0.35, metalness: 0.85 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.075, 16), body); g.add(c);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), brass); nose.position.y = 0.037; nose.scale.y = 0.8; g.add(nose);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0285, 0.0285, 0.01, 16), new THREE.MeshStandardMaterial({ color: 0xb02a1a, roughness: 0.6 })); band.position.y = 0.022; g.add(band);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.016, 16), body); base.position.y = -0.045; g.add(base);
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.002), new THREE.MeshStandardMaterial({ color: 0xd8c9a0, roughness: 0.9, side: THREE.DoubleSide })); rib.position.y = -0.098; g.add(rib);
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (const y of [-0.053, 0.06]) pts.push(Math.cos(a) * 0.028, y, Math.sin(a) * 0.028); }
  return { group: g, hull: new Float32Array(pts) };
}

export class Grenades {
  constructor(scene, physics, effects, audio) {
    this.scene = scene; this.physics = physics; this.effects = effects; this.audio = audio;
    this.list = [];
    this.shapes = { grenade: grenadeShape(), flash: flashShape(), sticky: stickyShape(), impact: impactShape() };
    this.shapes.frag = this.shapes.napgren = this.shapes.grenade; this.shapes.wpgren = this.shapes.flash;
    this.meshes = {
      grenade: () => this.shapes.grenade.group.clone(),
      frag: () => { const m = this.shapes.grenade.group.clone(); m.scale.setScalar(1.08); return m; },
      sticky: () => this.shapes.sticky.group.clone(),
      impact: () => this.shapes.impact.group.clone(),
      flash: () => this.shapes.flash.group.clone(),
      napgren: () => this.shapes.grenade.group.clone(), wpgren: () => this.shapes.flash.group.clone(),
    };
    // 실사 모델이 준비되면 그것으로 (점착: 탄두 가운데가 원점 · 표시등은 그대로)
    this.skins = {};
    for (const [k, old] of Object.entries(this.meshes)) this.meshes[k] = () => {
      this.dress(k); const S = this.skins[k]; if (!S) return old();
      const m = S.clone(); if (k === 'sticky') { for (const c of m.children) c.position.y -= 0.055; m.add(this.shapes.sticky.lamp.clone()); } return m;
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

  dress(k) { if (this.meshes[k] && this.skins[k] === undefined) { this.skins[k] = null; skinMeshes(k, ['body']).then(g => { this.skins[k] = g; }).catch(() => {}); } }

  // 궤적 계산: 점 목록 + 착지 지점
  // g: 중력 배율 · dt: 점 간격 (빠른 탄은 길게)
  trace(origin, vel, excludeCollider, gk = 1, dt = 0.035) {
    const pts = [origin.clone()];
    const p = origin.clone(), v = vel.clone(), g = G * gk;
    let hit = null;
    for (let i = 1; i < this.N; i++) {
      const np = p.clone().addScaledVector(v, dt); np.y -= 0.5 * g * dt * dt; v.y -= g * dt;
      const seg = np.clone().sub(p), len = seg.length();
      const h = this.physics.ray(p, seg.normalize(), len, excludeCollider, PLAYER_QUERY);
      if (h) { hit = h; pts.push(new THREE.Vector3(h.point.x, h.point.y, h.point.z)); break; }
      pts.push(np); p.copy(np);
    }
    return { pts, hit };
  }
  showPreview(origin, vel, excludeCollider, color, gk, dt) {
    const { pts, hit } = this.trace(origin, vel, excludeCollider, gk, dt);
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

  // ghost: 동료가 던진 것 (모양 · 튕김만, 터지지 않음 → 진짜 폭발은 던진 사람이 알려 줌)
  throw(type, origin, vel, fuse, ghost = false) {
    const mesh = this.meshes[type](); mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
    mesh.position.copy(origin); this.scene.add(mesh);
    const body = this.physics.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(origin.x, origin.y, origin.z)
      .setLinvel(vel.x, vel.y, vel.z).setAngvel({ x: 6, y: 2, z: 3 }).setCcdEnabled(true).setLinearDamping(0.05).setAngularDamping(2.4));
    // 울퉁불퉁한 볼록 껍질 + 낮은 탄성 + 높은 마찰 → 몇 번 튀고 금방 멈춤
    const desc = R.ColliderDesc.convexHull(this.shapes[type].hull) || R.ColliderDesc.ball(0.045);
    this.physics.world.createCollider(desc.setMassProperties(0.4, { x: 0, y: 0, z: 0 }, INERTIA, { x: 0, y: 0, z: 0, w: 1 }).setRestitution(0.12).setFriction(1.4).setCollisionGroups(PROJECTILE_GROUPS), body);
    this.list.push({ type, mesh, body, fuse, lastV: vel.clone(), lastP: origin.clone(), sweepP: origin.clone(), top: vel.length(), bounceCd: 0, landed: false, age: 0, still: 0, ghost });
  }
  clearGhosts() { for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].ghost) this.dropGhost(i); }
  dropGhost(i) { const g = this.list[i]; if (g.body) this.physics.world.removeRigidBody(g.body); this.scene.remove(g.mesh); this.list.splice(i, 1); }
  // 동료 수류탄이 터졌다는 소식: 그 근처 (4m 안) 가장 가까운 유령 수류탄을 치움
  popGhost(type, p) {
    let bi = -1, bd = 16;
    for (let i = 0; i < this.list.length; i++) { const g = this.list[i]; if (!g.ghost || g.type !== type) continue; const d = g.mesh.position.distanceToSquared(p); if (d < bd) { bd = d; bi = i; } }
    if (bi >= 0) this.dropGhost(bi);
  }
  // 점착: 몸체를 없애고 그 자리(적이면 그 몸을 따라)에 붙임
  stick(g, at, dummy, vehicle, n = null) {
    // 막대형: 날아온 방향으로 탄두 끝(+y)을 박고 손잡이가 뒤로 튀어나오게
    const dir = g.lastV.lengthSq() > 0.01 ? g.lastV.clone().normalize() : new THREE.Vector3(0, -1, 0);
    g.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const p = at; at = p.clone().addScaledVector(dir, -0.064);   // 탄두 끝만 닿게
    if (n) { const d = (at.x - p.x) * n.x + (at.y - p.y) * n.y + (at.z - p.z) * n.z; if (d < 0.03) { at.x += n.x * (0.03 - d); at.y += n.y * (0.03 - d); at.z += n.z * (0.03 - d); } }   // 스치듯 닿으면 옆면이 땅에 묻히지 않게
    this.physics.world.removeRigidBody(g.body); g.body = null;
    const base = dummy ? dummy.root.position : vehicle ? vehicle.pos : null;
    g.stuck = { dummy: dummy || null, vehicle: vehicle || null, off: base ? at.clone().sub(base) : null, p: at.clone() };
    g.mesh.position.copy(at); this.audio.bounce();
  }

  update(dt, onExplode, { dummies, vehicles } = {}) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const g = this.list[i];
      let sw = null; g.age += dt;
      if (g.body) {   // 부딪히고 나서 오히려 빨라지는 일은 없음 (물리 계산이 튀는 것을 막음)
        const v = g.body.linvel(), q = Math.hypot(v.x, v.y, v.z), m = g.top + 10 * dt + 0.3; if (q > m) { const k = g.top * 0.3 / q; g.body.setLinvel({ x: v.x * k, y: v.y * k, z: v.z * k }, true); g.body.setAngvel({ x: 0, y: 0, z: 0 }, true); g.top *= 0.3; } else g.top = q;
      }
      if (g.body) sw = this.physics.sweep(g.body, g.sweepP, SKIN[g.type] || 0.036);   // 땅·얇은 바닥을 뚫지 않게
      if (g.ghost) {   // 동료 수류탄: 굴러가기만, 신관 + 1초 뒤 (폭발 소식이 늦으면) 치움
        const t = g.body.translation(), r = g.body.rotation(), v = g.body.linvel();
        g.mesh.position.set(t.x, t.y, t.z); g.mesh.quaternion.set(r.x, r.y, r.z, r.w);
        const nv = new THREE.Vector3(v.x, v.y, v.z); g.bounceCd -= dt;
        if (nv.distanceTo(g.lastV) > 2.5 && g.bounceCd <= 0) { this.audio.bounce(); g.bounceCd = 0.12; if (!g.landed) { g.landed = true; g.body.setLinearDamping(4.5); g.body.setAngularDamping(10); } }
        g.lastV.copy(nv);
        if ((g.fuse -= dt) < -1 || t.y < -20) this.dropGhost(i);
        continue;
      }
      if (g.stuck) {
        const S = g.stuck;
        if (S.dummy && (S.dummy.alive || S.dummy.ragdoll)) S.p.copy(S.dummy.root.position).add(S.off);
        else if (S.vehicle && !S.vehicle.dead) S.p.copy(S.vehicle.pos).add(S.off);
        g.mesh.position.copy(S.p);
        const lamp = g.mesh.children[1]; if (lamp?.material) lamp.material.emissiveIntensity = Math.sin(g.fuse * (g.fuse < 1 ? 30 : 12)) > 0 ? 3 : 0.2;
        if ((g.fuse -= dt) <= 0) { this.scene.remove(g.mesh); this.list.splice(i, 1); onExplode(g.type, S.p.clone(), { dummy: S.dummy?.alive ? S.dummy : null, vehicle: S.vehicle && !S.vehicle.dead ? S.vehicle : null }); }
        continue;
      }
      const t = g.body.translation(), r = g.body.rotation(), v = g.body.linvel();
      g.mesh.position.set(t.x, t.y, t.z); g.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      const nv = new THREE.Vector3(v.x, v.y, v.z);
      g.bounceCd -= dt;
      g.still = nv.lengthSq() < 0.2 ? g.still + dt : 0;
      const hit = nv.distanceTo(g.lastV) > 2.5, touch = hit || !!sw || g.still > 0.25;   // touch: 스치거나 살짝 닿은 것까지 (점착 · 충격)
      if (WEAPONS[g.type].sticky) {   // 점착 수류탄: 날아가다 적 몸에 닿거나 처음 어딘가에 부딪히면 붙음
        const cur = new THREE.Vector3(t.x, t.y, t.z), seg = cur.clone().sub(g.lastP), L = seg.length();
        if (dummies && L > 1e-4) {
          _rc.set(g.lastP, seg.clone().divideScalar(L)); _rc.far = L + 0.1;
          const dh = _rc.intersectObjects(dummies.hitAll, false).find(x => { const d = x.object.userData.dummy; return d.alive && d.root.visible; });
          if (dh) { this.stick(g, dh.point.clone(), dh.object.userData.dummy, null); continue; }
        }
        if (sw) { const veh = vehicles?.fromCollider(sw.collider); this.stick(g, new THREE.Vector3(sw.point.x, sw.point.y, sw.point.z), null, veh && !veh.dead ? veh : null, sw.normal); continue; }
        if (touch) {
          const dir = g.lastV.clone().normalize(), h = this.physics.ray(g.lastP, dir, Math.max(0.3, L + 0.3), null, PLAYER_QUERY);
          const veh = h && vehicles?.fromCollider(h.collider);
          this.stick(g, h ? new THREE.Vector3(h.point.x, h.point.y, h.point.z) : cur, null, veh && !veh.dead ? veh : null, h?.normal); continue;
        }
        g.lastP.copy(cur);
      }
      // 충격 수류탄: 적 몸이든 땅이든 처음 닿는 순간 터짐 (던진 직후 0.06초는 안전)
      if (WEAPONS[g.type].impact) {
        const cur = new THREE.Vector3(t.x, t.y, t.z), seg = cur.clone().sub(g.lastP), L = seg.length();
        let at = null, dummy = null;
        if (dummies && L > 1e-4 && g.age > 0.06) {
          _rc.set(g.lastP, seg.clone().divideScalar(L)); _rc.far = L + 0.1;
          const dh = _rc.intersectObjects(dummies.hitAll, false).find(x => { const d = x.object.userData.dummy; return d.alive && d.root.visible; });
          if (dh) { at = dh.point.clone(); dummy = dh.object.userData.dummy; }
        }
        if (!at && touch && g.age > 0.06) at = cur;
        if (at || g.age > 8 || t.y < -20) {
          this.physics.world.removeRigidBody(g.body); this.scene.remove(g.mesh); this.list.splice(i, 1);
          onExplode(g.type, at || cur, { dummy }); continue;
        }
        g.lastP.copy(cur); g.lastV.copy(nv); continue;
      }
      if (hit && g.bounceCd <= 0) { this.audio.bounce(); g.bounceCd = 0.12; }
      // 처음 땅·벽에 닿으면 크게 감속 → 착탄 지점에서 한두 번 튀고 금방 멈춤 (멀리 굴러가지 않음)
      if (hit && !g.landed) { g.landed = true; g.body.setLinearDamping(4.5); g.body.setAngularDamping(10); g.body.setLinvel({ x: v.x * 0.3, y: v.y, z: v.z * 0.3 }, true); }
      g.lastV.copy(nv);
      g.fuse -= dt;
      if (g.fuse <= 0 || t.y < -20) {
        this.physics.world.removeRigidBody(g.body);
        this.scene.remove(g.mesh);
        this.list.splice(i, 1);
        onExplode(g.type, new THREE.Vector3(t.x, t.y, t.z));
      }
    }
  }
}

export { WEAPONS };
