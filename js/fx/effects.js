// 파티클, 탄흔, 예광탄, 폭발, 화면 흔들림
import * as THREE from 'three';
import { device, LITE } from '../settings.js';
import { decalTexture } from '../world/textures.js';
import { PLAYER_QUERY } from '../physics.js';

// ───── 피 텍스처 (튄 자국 / 웅덩이 / 총상) ─────
function bloodTexture(kind, seed = 1) {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d');
  let r = seed * 7919 + 13; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const red = (a, k = 1) => `rgba(${(66 + rnd() * 26) * k | 0},${(2 + rnd() * 4) * k | 0},${(2 + rnd() * 3) * k | 0},${a})`;
  const blob = (cx, cy, rad, n = 7, a = 0.95) => { // 가장자리가 울퉁불퉁한 덩어리
    x.fillStyle = red(a); x.beginPath();
    for (let i = 0; i <= n * 4; i++) { const t = i / (n * 4) * Math.PI * 2, k = rad * (0.78 + rnd() * 0.36); const px = cx + Math.cos(t) * k, py = cy + Math.sin(t) * k; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.closePath(); x.fill();
  };
  const m = N / 2;
  if (kind === 'pool') {
    for (let i = 0; i < 9; i++) blob(m + (rnd() - .5) * 30, m + (rnd() - .5) * 30, 16 + rnd() * 18, 6, 0.98);
    const g = x.createRadialGradient(m, m, 0, m, m, 40); g.addColorStop(0, 'rgba(22,0,0,.7)'); g.addColorStop(1, 'rgba(22,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, N, N);
  } else if (kind === 'wound') {
    for (let i = 0; i < 4; i++) blob(m + (rnd() - .5) * 14, m + (rnd() - .5) * 14, 12 + rnd() * 10, 5, 0.9);
    for (let i = 0; i < 3; i++) { x.fillStyle = red(0.85); x.fillRect(m - 4 + (rnd() - .5) * 20, m, 3 + rnd() * 4, 20 + rnd() * 34); } // 흘러내림
    x.fillStyle = 'rgba(12,0,0,.95)'; x.beginPath(); x.arc(m, m, 6, 0, 7); x.fill();                           // 구멍
  } else if (kind.startsWith('entry') || kind.startsWith('exit')) return woundTexture(kind.startsWith('exit'), seed);
  else {
    blob(m, m, 18 + rnd() * 8, 8);
    for (let i = 0; i < 10; i++) { // 바깥으로 뻗은 줄기
      const a = rnd() * 6.28, d0 = 14 + rnd() * 10, d1 = d0 + 12 + rnd() * 30;
      x.strokeStyle = red(0.9); x.lineWidth = 2 + rnd() * 4; x.lineCap = 'round'; x.beginPath();
      x.moveTo(m + Math.cos(a) * d0, m + Math.sin(a) * d0); x.lineTo(m + Math.cos(a) * d1, m + Math.sin(a) * d1); x.stroke();
    }
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, d = 18 + rnd() * 42; x.fillStyle = red(0.95); x.beginPath(); x.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, 0.8 + rnd() * 3.2, 0, 7); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// 총상 (256px): 옷에 스민 젖은 얼룩 + 찢긴 천 테두리 + 구멍 + 아래로 흘러내린 줄기 + 주변 튄 방울
// exit = 빠져나간 쪽: 더 크고 들쭉날쭉한 구멍, 살점 빛 붉은색, 튄 자국 많음
function woundTexture(exit, seed) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), m = N / 2;
  let r = seed * 7919 + 101; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const col = (R, G, B, a) => `rgba(${R | 0},${G | 0},${B | 0},${a})`;
  const blob = (cx, cy, rad, a, R = 74, n = 30) => {
    x.fillStyle = col(R + rnd() * 20, 2 + rnd() * 3, 2 + rnd() * 3, a); x.beginPath();
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, k = rad * (0.7 + rnd() * 0.5); const px = cx + Math.cos(t) * k, py = cy + Math.sin(t) * k * 0.9; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.closePath(); x.fill();
  };
  // 1) 스민 얼룩: 가장자리는 흐리게, 가운데로 갈수록 진하고 검붉게
  x.filter = 'blur(3px)';
  const soak = exit ? 80 : 64;
  for (let i = 0; i < 7; i++) blob(m + (rnd() - .5) * soak * 0.6, m + (rnd() - .3) * soak * 0.6, soak * (0.45 + rnd() * 0.4), 0.78);
  x.filter = 'blur(1.5px)';
  for (let i = 0; i < 5; i++) blob(m + (rnd() - .5) * soak * 0.4, m + (rnd() - .4) * soak * 0.4, soak * (0.3 + rnd() * 0.25), 0.94, 58);
  // 2) 흘러내린 줄기 (아래 = 캔버스 +y), 끝에 맺힌 방울
  const drips = exit ? 5 : 3;
  for (let i = 0; i < drips; i++) {
    const x0 = m + (rnd() - .5) * soak * 0.9, len = 50 + rnd() * (exit ? 70 : 60), w = 5 + rnd() * 6;
    x.strokeStyle = col(78 + rnd() * 20, 4, 3, 0.92); x.lineWidth = w; x.lineCap = 'round'; x.beginPath();
    x.moveTo(x0, m + 6); let px = x0;
    for (let k = 1; k <= 6; k++) { px += (rnd() - .5) * 5; x.lineTo(px, m + 6 + len * k / 6); x.lineWidth = w * (1 - k * 0.08); }
    x.stroke(); x.fillStyle = col(70, 3, 3, 0.95); x.beginPath(); x.ellipse(px, m + 6 + len, w * 0.8, w * 1.1, 0, 0, 7); x.fill();
  }
  x.filter = 'none';
  // 3) 튄 방울
  for (let i = 0; i < (exit ? 60 : 22); i++) { const a = rnd() * 6.28, d = soak * (0.6 + rnd() * (exit ? 1.3 : 0.8)); x.fillStyle = col(85 + rnd() * 25, 5, 4, 0.92); x.beginPath(); x.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, 0.8 + rnd() * (exit ? 3.5 : 2), 0, 7); x.fill(); }
  // 4) 찢긴 천 테두리 + 구멍
  const hole = exit ? 17 : 9;
  x.fillStyle = col(26, 1, 1, 0.95); x.beginPath();
  for (let i = 0; i <= 24; i++) { const t = i / 24 * 6.28, k = hole * (1.7 + rnd() * (exit ? 1.1 : 0.5)); i ? x.lineTo(m + Math.cos(t) * k, m + Math.sin(t) * k) : x.moveTo(m + Math.cos(t) * k, m + Math.sin(t) * k); }
  x.fill();
  if (exit) for (let i = 0; i < 6; i++) { // 찢어진 살·천 조각 (밝은 붉은색)
    const a = rnd() * 6.28, d = hole * (0.8 + rnd() * 0.9);
    x.fillStyle = col(120 + rnd() * 40, 18 + rnd() * 14, 14 + rnd() * 10, 0.95); x.beginPath(); x.ellipse(m + Math.cos(a) * d, m + Math.sin(a) * d, 2 + rnd() * 4, 1.5 + rnd() * 2.5, a, 0, 7); x.fill();
  }
  x.fillStyle = 'rgba(8,0,0,1)'; x.beginPath();
  for (let i = 0; i <= 16; i++) { const t = i / 16 * 6.28, k = hole * (0.75 + rnd() * 0.4); i ? x.lineTo(m + Math.cos(t) * k, m + Math.sin(t) * k) : x.moveTo(m + Math.cos(t) * k, m + Math.sin(t) * k); }
  x.fill();
  // 젖은 하이라이트 (작은 반짝임)
  x.fillStyle = 'rgba(160,40,36,.35)'; x.beginPath(); x.ellipse(m - hole * 0.9, m - hole * 1.6, hole * 0.6, hole * 0.25, -0.5, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const bloodMats = {};
// 젖은 느낌: 거칠기 낮게 → 하늘이 살짝 비침
export function bloodMaterial(kind) {
  return bloodMats[kind] ??= new THREE.MeshStandardMaterial({
    map: bloodTexture(kind, kind.length * 31 + 7 + (parseInt(kind.slice(-1)) || 0) * 113), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 0.22, metalness: 0,
  });
}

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
    for (let i = 0; i < (LITE ? 420 : 640); i++) {   // 공중 폭격(폭탄 여러 발)도 앞 폭발을 덮어쓰지 않게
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
    // 피 자국 (벽·바닥에 오래 남음) + 시체 밑 웅덩이 (천천히 번짐)
    this.physics = null;
    const splats = [bloodMaterial('splat'), new THREE.MeshStandardMaterial().copy(bloodMaterial('splat'))];
    splats[1].map = bloodTexture('splat', 5);
    this.bloods = [];
    for (let i = 0; i < (device.isTouch ? 90 : 140); i++) { const m = new THREE.Mesh(plane, splats[i % 2]);   // 보이는 자국마다 그리기 호출 1번 → 아이패드는 적게
      m.visible = false; m.receiveShadow = true; m.renderOrder = 1; scene.add(m); this.bloods.push(m); }
    this.bi = 0;
    this.pools = [];
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(plane, bloodMaterial('pool')); m.visible = false; m.receiveShadow = true; m.renderOrder = 1; scene.add(m); this.pools.push({ m, t: 0, max: 1 }); }
    this.poi = 0;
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
    if (kind === 'flesh') { this.blood(p, n.clone().negate()); return; }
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

  // 총상 피: p = 들어간 곳(몸 표면), exit = 빠져나간 곳(관통했을 때), dir = 총알 방향
  //  - 들어간 쪽: 짧은 붉은 안개가 총 쪽으로 살짝 + 작은 방울
  //  - 나간 쪽: 진한 분무가 총알 방향으로 넓게 + 굵은 방울 → 뒤쪽 벽/바닥에 튄 자국
  //  안개는 금방 사라지고(0.2~0.35초) 아래로 처지며, 방울은 중력으로 떨어짐 → 공중에 떠 있지 않음
  blood(p, dir, exit = null, zone = 'body') {
    const R = () => Math.random() - 0.5, head = zone === 'head';
    for (let i = 0; i < 3; i++) this.emit(p, { vel: [-dir.x * 0.5 + R() * 0.4, R() * 0.3, -dir.z * 0.5 + R() * 0.4], life: 0.22 + Math.random() * 0.1, size: [0.05, 0.2], color: 0x6a0806, opacity: 0.8, drag: 7, gravity: 2.5 });
    for (let i = 0; i < 9; i++) {
      const s = 0.6 + Math.random() * 1.6;
      this.emit(p, { vel: [-dir.x * s + R() * 1.2, 0.4 + Math.random() * 1.2, -dir.z * s + R() * 1.2], life: 0.45 + Math.random() * 0.3, size: [0.016, 0.012], color: 0x420403, opacity: 1, gravity: 9.8, drag: 0.3 });
    }
    const q = exit || p, k = exit ? 1 : 0.45;
    for (let i = 0; i < (exit ? 6 : 3); i++) this.emit(q, { vel: [dir.x * 2.4 * k + R() * 0.9, dir.y * 1.5 + R() * 0.7, dir.z * 2.4 * k + R() * 0.9], life: 0.3 + Math.random() * 0.12, size: [0.07, head ? 0.5 : 0.4], color: 0x560604, opacity: 0.85, drag: 6, gravity: 3 });
    const drops = exit ? (head ? 32 : 24) : 11;
    for (let i = 0; i < drops; i++) {
      const s = (1.8 + Math.random() * 3.8) * k, big = Math.random() < 0.3;
      this.emit(q, { vel: [dir.x * s + R() * 1.4, dir.y * s + 0.3 + Math.random() * 1.4, dir.z * s + R() * 1.4], life: 0.45 + Math.random() * 0.4, size: big ? [0.034, 0.026] : [0.02, 0.015], color: 0x3a0302, opacity: 1, gravity: 9.8, drag: 0.35 });
    }
    if (!this.physics) return;
    // 뒤쪽 벽/바닥 (2.8m 안): 관통했을 때만 크게
    const o = q.clone().addScaledVector(dir, 0.06);
    const h = this.physics.ray(o, dir, exit ? 2.8 : 1.2, null, PLAYER_QUERY);
    if (h) this.bloodDecal(h.point, h.normal, (exit ? 0.42 : 0.2) + h.toi * 0.18);
    // 떨어진 방울: 총알 방향으로 0.2~1.4m 앞 바닥에 작은 자국 몇 개
    for (let i = 0; i < (exit ? 5 : 2); i++) {
      const f = 0.2 + Math.random() * 1.5 * k;
      const d2 = new THREE.Vector3(dir.x * f + R() * 0.3, 0, dir.z * f + R() * 0.3);
      const g = this.physics.ray(q.clone().add(d2), { x: 0, y: -1, z: 0 }, 2.5, null, PLAYER_QUERY);
      if (g) this.bloodDecal(g.point, g.normal, 0.07 + Math.random() * (i ? 0.08 : 0.16));
    }
  }
  // 폭발에 날아가는 살점·옷 조각 (바깥 방향 dir)
  chunks(p, dir, n = 10) {
    const R = () => Math.random() - 0.5;
    for (let i = 0; i < n; i++) {
      const s = 2 + Math.random() * 4, cloth = Math.random() < 0.3, sz = 0.02 + Math.random() * 0.035;
      this.emit(p, { vel: [dir.x * s + R() * 2.5, dir.y * s + 1 + Math.random() * 2, dir.z * s + R() * 2.5], life: 0.6 + Math.random() * 0.5, size: [sz, sz * 0.8], color: cloth ? 0x3b3a2c : (Math.random() < 0.5 ? 0x4a0605 : 0x6e1410), opacity: 1, gravity: 9.8, drag: 0.4 });
    }
    for (let i = 0; i < 3; i++) this.emit(p, { vel: [dir.x * 1.5 + R(), dir.y * 1.5 + R(), dir.z * 1.5 + R()], life: 0.35, size: [0.08, 0.45], color: 0x500504, opacity: 0.85, drag: 5, gravity: 2 });
  }
  bloodDecal(point, normal, size) {
    const d = this.bloods[this.bi]; this.bi = (this.bi + 1) % this.bloods.length;
    const n = new THREE.Vector3(normal.x, normal.y, normal.z);
    d.position.set(point.x, point.y, point.z).addScaledVector(n, 0.008 + Math.random() * 0.004);
    d.lookAt(d.position.clone().add(n)); d.rotateZ(Math.random() * 6.28);
    d.scale.set(size * (0.85 + Math.random() * 0.3), size * (0.85 + Math.random() * 0.3), 1); d.visible = true;
  }
  // 시체 밑 피 웅덩이: 몇 초에 걸쳐 번짐
  bloodPool(center) {
    if (!this.physics) return;
    const h = this.physics.ray({ x: center.x, y: center.y + 0.3, z: center.z }, { x: 0, y: -1, z: 0 }, 2.5, null, PLAYER_QUERY);
    if (!h) return;
    const P = this.pools[this.poi]; this.poi = (this.poi + 1) % this.pools.length;
    const n = new THREE.Vector3(h.normal.x, h.normal.y, h.normal.z);
    P.m.position.set(h.point.x, h.point.y, h.point.z).addScaledVector(n, 0.006 + this.poi * 0.00025);
    P.m.lookAt(P.m.position.clone().add(n)); P.m.rotateZ(Math.random() * 6.28);
    P.t = 0; P.max = 1.1 + Math.random() * 0.5; P.m.scale.setScalar(0.05); P.m.visible = true;
  }

  // red: 탄창이 거의 비었음을 알리는 굵고 붉은 예광탄
  tracer(from, to, red = false) {
    const t = this.tracers[this.ti]; this.ti = (this.ti + 1) % this.tracers.length;
    const len = from.distanceTo(to);
    t.m.position.copy(from); t.m.lookAt(to); t.m.scale.set(red ? 2 : 1, red ? 2 : 1, len); t.m.visible = true; t.life = red ? 0.075 : 0.05; t.m.material.color.setHex(red ? 0xff3a1c : 0xffd27a);
    t.m.material.opacity = 0.85;
  }

  muzzleLight(pos) { this.flashLight.position.copy(pos); this.flashLight.intensity = 6; }

  // size: 1 보통 · 1보다 작으면 작은 폭발(폭발탄 · 자탄), 크면 큰 폭발
  explosion(pos, flash = false, size = 1) {
    const p = pos.clone();
    if (!flash && size !== 1) return this.explosionSized(p, size);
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
  explosionSized(p, k) {
    this.boomLight.position.copy(p).y += 1; this.boomLight.intensity = 60 * Math.min(2, k); this.boomLight.color.setHex(0xff9a40);
    const n = (c) => Math.max(2, Math.round(c * Math.min(1.6, k)));
    this.emit(p.clone().setY(p.y + 0.4 * k), { life: 0.3, size: [1 * k, 6 * k], tex: 'fire', additive: true });
    this.emit(p.clone().setY(p.y + 0.5 * k), { life: 0.1, size: [2 * k, 7 * k], tex: 'flash', additive: true });
    if (k >= 0.6) { this.ring.position.set(p.x, p.y + 0.05, p.z); this.ring.visible = true; this.ringT = 0; }
    for (let i = 0; i < n(8); i++) this.emit(p.clone().setY(p.y + 0.3 * k), { vel: [(Math.random() - .5) * 7 * k, (1 + Math.random() * 5) * k, (Math.random() - .5) * 7 * k], life: 0.4 + Math.random() * 0.3, size: [0.8 * k, 2.6 * k], tex: 'fire', additive: true, drag: 4 });
    for (let i = 0; i < n(8); i++) this.emit(p.clone().setY(p.y + 0.4 * k), { vel: [(Math.random() - .5) * 4 * k, (1.5 + Math.random() * 3) * k, (Math.random() - .5) * 4 * k], life: (2 + Math.random() * 1.4) * Math.min(1.5, 0.5 + k * 0.5), size: [1.2 * k, 4.4 * k], tex: 'smokeDark', color: 0x8a837a, opacity: 0.75, drag: 1.4, gravity: -0.4 });
    for (let i = 0; i < n(14); i++) this.emit(p, { vel: [(Math.random() - .5) * 18 * k, Math.random() * 12 * k, (Math.random() - .5) * 18 * k], life: 0.4 + Math.random() * 0.4, size: [0.07, 0.03], tex: 'spark', additive: true, gravity: 12, color: 0xffc060 });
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
    for (const P of this.pools) {
      if (!P.m.visible || P.t >= 1) continue;
      P.t = Math.min(1, P.t + dt / 5);
      P.m.scale.setScalar(P.max * (0.08 + 0.92 * (1 - (1 - P.t) ** 2.5)));
    }
    this.flashLight.intensity *= Math.exp(-40 * dt);
    this.boomLight.intensity *= Math.exp(-7 * dt);
    this.shake *= Math.exp(-5 * dt);
  }
}
