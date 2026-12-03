// 파티클, 탄흔, 예광탄, 폭발, 화면 흔들림
import * as THREE from 'three';
import { decalTexture } from '../world/textures.js';

function spriteTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (kind === 'smoke') { g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  else if (kind === 'fire') { g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.3, 'rgba(255,180,60,.9)'); g.addColorStop(0.7, 'rgba(200,60,10,.35)'); g.addColorStop(1, 'rgba(120,20,0,0)'); }
  else { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,220,150,.9)'); g.addColorStop(1, 'rgba(255,160,40,0)'); }
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Effects {
  constructor(scene, vfx = null) {
    this.scene = scene;
    // 에셋 키트의 VFX 텍스처 (없으면 기본 원형 그라데이션)
    const base = { smoke: spriteTex('smoke'), fire: spriteTex('fire'), spark: spriteTex('spark') };
    this.tex = vfx ? { smoke: vfx.smoke, smokeDark: vfx.smokeDark, dust: vfx.dust, fire: vfx.fire, spark: vfx.glow, streak: vfx.spark, flash: vfx.flash, glow: vfx.glow, ring: vfx.ring }
      : { ...base, smokeDark: base.smoke, dust: base.smoke, glow: base.spark, streak: base.spark, flash: base.spark, ring: base.smoke };
    // 바닥 충격파 고리 (폭발)
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex.ring, transparent: true, depthWrite: false, color: 0xc0b090 }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; scene.add(this.ring); this.ringT = 0;
    // 파티클 풀
    this.parts = [];
    for (let i = 0; i < 220; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.smoke, transparent: true, depthWrite: false, fog: true }));
      s.visible = false; scene.add(s);
      this.parts.push({ s, life: 0, max: 1, vel: new THREE.Vector3(), g: 0, drag: 0, s0: 1, s1: 1, o: 1 });
    }
    this.pi = 0;
    // 탄흔
    const holeMat = new THREE.MeshStandardMaterial({ map: decalTexture('hole'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 1 });
    const scorchMat = new THREE.MeshStandardMaterial({ map: decalTexture('scorch'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 1 });
    this.decals = [];
    const plane = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(plane, holeMat); m.visible = false; m.receiveShadow = true; scene.add(m); this.decals.push(m); }
    this.scorches = [];
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(plane, scorchMat); m.visible = false; scene.add(m); this.scorches.push(m); }
    this.di = 0; this.si = 0;
    // 예광탄
    this.tracers = [];
    const tg = new THREE.BoxGeometry(0.018, 0.018, 1); tg.translate(0, 0, -0.5);
    const tm = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(tg, tm.clone()); m.visible = false; scene.add(m); this.tracers.push({ m, life: 0 }); }
    this.ti = 0;
    // 순간 조명 (총구, 폭발)
    this.flashLight = new THREE.PointLight(0xffc080, 0, 14, 2); scene.add(this.flashLight);
    this.boomLight = new THREE.PointLight(0xff9a40, 0, 30, 2); scene.add(this.boomLight);
    this.shake = 0;
  }

  emit(pos, { vel = [0, 0, 0], life = 1, size = [0.3, 0.6], color = 0xffffff, opacity = 1, tex = 'smoke', additive = false, gravity = 0, drag = 0 }) {
    const p = this.parts[this.pi]; this.pi = (this.pi + 1) % this.parts.length;
    p.s.position.copy(pos); p.vel.set(...vel); p.life = 0; p.max = life; p.g = gravity; p.drag = drag;
    p.s0 = size[0]; p.s1 = size[1]; p.o = opacity;
    const m = p.s.material;
    m.map = this.tex[tex]; m.color.setHex(color); m.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    m.rotation = Math.random() * 6.28; m.opacity = opacity; m.needsUpdate = true;
    p.s.scale.setScalar(size[0]); p.s.visible = true;
  }

  impact(point, normal, kind = 'world') {
    const n = new THREE.Vector3(normal.x, normal.y, normal.z);
    const p = new THREE.Vector3(point.x, point.y, point.z);
    if (kind === 'flesh') {
      for (let i = 0; i < 5; i++) this.emit(p, { vel: [n.x + (Math.random() - .5), n.y + Math.random() * .6, n.z + (Math.random() - .5)], life: 0.35, size: [0.08, 0.32], color: 0x5a0d08, opacity: 0.85, drag: 3 });
      return;
    }
    // 탄흔
    const d = this.decals[this.di]; this.di = (this.di + 1) % this.decals.length;
    d.position.copy(p).addScaledVector(n, 0.012);
    d.lookAt(p.clone().add(n)); d.rotateZ(Math.random() * 6.28);
    d.scale.setScalar(0.09 + Math.random() * 0.05); d.visible = true;
    // 먼지 + 불꽃
    for (let i = 0; i < 3; i++) {
      const v = n.clone().multiplyScalar(0.8 + Math.random()).add(new THREE.Vector3((Math.random() - .5), Math.random() * 0.5, (Math.random() - .5)).multiplyScalar(0.6));
      this.emit(p, { vel: v.toArray(), life: 0.7 + Math.random() * 0.5, size: [0.12, 0.6], tex: 'dust', color: 0xb9ae96, opacity: 0.6, drag: 2.5, gravity: -0.3 });
    }
    for (let i = 0; i < 4; i++) {
      const v = n.clone().multiplyScalar(2 + Math.random() * 3).add(new THREE.Vector3((Math.random() - .5) * 4, Math.random() * 3, (Math.random() - .5) * 4));
      this.emit(p, { vel: v.toArray(), life: 0.18 + Math.random() * 0.15, size: [0.05, 0.02], tex: 'spark', additive: true, gravity: 9, color: 0xffd08a });
    }
  }

  tracer(from, to) {
    const t = this.tracers[this.ti]; this.ti = (this.ti + 1) % this.tracers.length;
    const len = from.distanceTo(to);
    t.m.position.copy(from); t.m.lookAt(to); t.m.scale.set(1, 1, len); t.m.visible = true; t.life = 0.05;
    t.m.material.opacity = 0.85;
  }

  muzzleLight(pos) { this.flashLight.position.copy(pos); this.flashLight.intensity = 6; }

  explosion(pos, flash = false) {
    const p = pos.clone();
    this.boomLight.position.copy(p).y += 1; this.boomLight.intensity = flash ? 90 : 60;
    this.boomLight.color.setHex(flash ? 0xeef4ff : 0xff9a40);
    if (flash) {
      for (let i = 0; i < 14; i++) this.emit(p, { vel: [(Math.random() - .5) * 8, Math.random() * 5, (Math.random() - .5) * 8], life: 0.3, size: [0.1, 0.04], tex: 'spark', additive: true, gravity: 6, color: 0xffffff });
      this.emit(p, { life: 0.25, size: [1.5, 5], tex: 'flash', additive: true, color: 0xffffff });
      for (let i = 0; i < 5; i++) this.emit(p, { vel: [(Math.random() - .5), 0.6 + Math.random(), (Math.random() - .5)], life: 2.5, size: [0.6, 2.2], tex: 'smoke', color: 0xd8d8d8, opacity: 0.55, drag: 0.6 });
      return;
    }
    this.emit(p.clone().setY(p.y + 0.5), { life: 0.35, size: [1, 6], tex: 'fire', additive: true });
    this.emit(p.clone().setY(p.y + 0.6), { life: 0.12, size: [2, 7], tex: 'flash', additive: true });
    this.ring.position.set(p.x, p.y + 0.05, p.z); this.ring.visible = true; this.ringT = 0;
    for (let i = 0; i < 10; i++) this.emit(p.clone().setY(p.y + 0.4), { vel: [(Math.random() - .5) * 7, 1 + Math.random() * 5, (Math.random() - .5) * 7], life: 0.45 + Math.random() * 0.3, size: [0.8, 2.6], tex: 'fire', additive: true, drag: 4 });
    for (let i = 0; i < 14; i++) this.emit(p.clone().setY(p.y + 0.5), { vel: [(Math.random() - .5) * 4, 1.5 + Math.random() * 3, (Math.random() - .5) * 4], life: 2.2 + Math.random() * 1.6, size: [1.2, 4.4], tex: 'smokeDark', color: 0x8a837a, opacity: 0.8, drag: 1.4, gravity: -0.4 });
    for (let i = 0; i < 22; i++) this.emit(p, { vel: [(Math.random() - .5) * 18, Math.random() * 12, (Math.random() - .5) * 18], life: 0.5 + Math.random() * 0.5, size: [0.07, 0.03], tex: 'spark', additive: true, gravity: 12, color: 0xffc060 });
    for (let i = 0; i < 10; i++) this.emit(p, { vel: [(Math.random() - .5) * 6, Math.random() * 7, (Math.random() - .5) * 6], life: 1.2, size: [0.12, 0.1], tex: 'dust', color: 0x2b2722, gravity: 12 });
  }
  scorch(point, normal) {
    const d = this.scorches[this.si]; this.si = (this.si + 1) % this.scorches.length;
    const n = new THREE.Vector3(normal.x, normal.y, normal.z);
    d.position.set(point.x, point.y, point.z).addScaledVector(n, 0.02);
    d.lookAt(d.position.clone().add(n)); d.scale.setScalar(3.2); d.visible = true;
  }

  update(dt) {
    for (const p of this.parts) {
      if (!p.s.visible) continue;
      p.life += dt;
      if (p.life >= p.max) { p.s.visible = false; continue; }
      const t = p.life / p.max;
      p.vel.y -= p.g * dt;
      if (p.drag) p.vel.multiplyScalar(Math.exp(-p.drag * dt));
      p.s.position.addScaledVector(p.vel, dt);
      p.s.scale.setScalar(p.s0 + (p.s1 - p.s0) * t);
      p.s.material.opacity = p.o * (1 - t) * (t < 0.1 ? t * 10 : 1);
    }
    for (const t of this.tracers) { if (!t.m.visible) continue; t.life -= dt; t.m.material.opacity = Math.max(0, t.life / 0.05) * 0.85; if (t.life <= 0) t.m.visible = false; }
    if (this.ring.visible) {
      this.ringT += dt; const t = this.ringT / 0.6;
      if (t >= 1) this.ring.visible = false; else { this.ring.scale.setScalar(0.5 + 6 * Math.sqrt(t)); this.ring.material.opacity = 0.8 * (1 - t); }
    }
    this.flashLight.intensity *= Math.exp(-40 * dt);
    this.boomLight.intensity *= Math.exp(-7 * dt);
    this.shake *= Math.exp(-5 * dt);
  }
}
