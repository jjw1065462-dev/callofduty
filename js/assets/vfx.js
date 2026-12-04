// F. 시각 효과: 절차적 스프라이트 텍스처 + 이펙트 프리셋
// 프리셋은 게임의 파티클 시스템(fx/effects.js)이 그대로 읽을 수 있는 형태: 여러 개의 "버스트" 목록
import * as THREE from 'three';
import { rng } from './materials.js';

const cv = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')]; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// 뭉게뭉게한 연기 (여러 원을 겹친 뒤 가장자리 페이드)
function puff(n, seed, dark = false) {
  const [c, x] = cv(n), r = rng(seed);
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = r() * n * 0.22, px = n / 2 + Math.cos(a) * d, py = n / 2 + Math.sin(a) * d, rad = n * (0.1 + r() * 0.16);
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    const v = dark ? 40 + r() * 30 : 200 + r() * 55;
    g.addColorStop(0, `rgba(${v},${v},${v},.55)`); g.addColorStop(0.6, `rgba(${v},${v},${v},.25)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    x.fillStyle = g; x.fillRect(0, 0, n, n);
  }
  // 바깥 페이드
  x.globalCompositeOperation = 'destination-in';
  const f = x.createRadialGradient(n / 2, n / 2, n * 0.2, n / 2, n / 2, n / 2); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = f; x.fillRect(0, 0, n, n);
  return tex(c);
}
function fireball(n, seed) {
  const [c, x] = cv(n), r = rng(seed);
  for (let i = 0; i < 30; i++) {
    const a = r() * 6.28, d = r() * n * 0.2, px = n / 2 + Math.cos(a) * d, py = n / 2 + Math.sin(a) * d, rad = n * (0.08 + r() * 0.16);
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, 'rgba(255,245,200,.9)'); g.addColorStop(0.35, 'rgba(255,170,50,.7)'); g.addColorStop(0.75, 'rgba(190,60,10,.35)'); g.addColorStop(1, 'rgba(120,20,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, n, n);
  }
  return tex(c);
}
function starFlash(n) {
  const [c, x] = cv(n); x.translate(n / 2, n / 2);
  const rays = 9;
  for (let i = 0; i < rays; i++) {
    x.save(); x.rotate(i / rays * 6.28 + (i % 2) * 0.2);
    const len = n * (i % 2 ? 0.32 : 0.48);
    const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.5, 'rgba(255,190,80,.8)'); g.addColorStop(1, 'rgba(255,120,20,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, -n * 0.06); x.lineTo(len, 0); x.lineTo(0, n * 0.06); x.fill(); x.restore();
  }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, n * 0.25); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.5, 'rgba(255,200,90,.85)'); g.addColorStop(1, 'rgba(255,140,30,0)');
  x.fillStyle = g; x.fillRect(-n / 2, -n / 2, n, n);
  return tex(c);
}
// 앞으로 뻗는 총구 불꽃 (아래쪽이 밑동, 위로 갈수록 가늘고 흐려짐)
function flame(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const r = rng(77);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) {
    const t = r(), cy = h * (1 - t * 0.85), rad = w * (0.5 - t * 0.38) * (0.6 + r() * 0.4), cx = w / 2 + (r() - 0.5) * w * 0.15 * t;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const a = 0.5 * (1 - t * 0.7);
    g.addColorStop(0, `rgba(255,240,190,${a})`); g.addColorStop(0.45, `rgba(255,165,55,${a * 0.7})`); g.addColorStop(1, 'rgba(255,90,10,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  x.globalCompositeOperation = 'destination-in';
  const f = x.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(0.5, 'rgba(0,0,0,.8)'); f.addColorStop(1, '#000');
  x.fillStyle = f; x.fillRect(0, 0, w, h);
  return tex(c);
}
function spark(n) { // 가늘고 긴 불똥
  const [c, x] = cv(n);
  const g = x.createLinearGradient(0, 0, n, 0); g.addColorStop(0, 'rgba(255,140,30,0)'); g.addColorStop(0.7, 'rgba(255,200,110,.9)'); g.addColorStop(1, 'rgba(255,255,230,1)');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.globalCompositeOperation = 'destination-in';
  const v = x.createLinearGradient(0, 0, 0, n); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.5, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = v; x.fillRect(0, 0, n, n);
  return tex(c);
}
function glow(n) {
  const [c, x] = cv(n); const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,220,150,.9)'); g.addColorStop(1, 'rgba(255,160,40,0)');
  x.fillStyle = g; x.fillRect(0, 0, n, n); return tex(c);
}
function ring(n) {
  const [c, x] = cv(n), r = rng(5);
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * 6.28, d = n * (0.32 + r() * 0.1), px = n / 2 + Math.cos(a) * d, py = n / 2 + Math.sin(a) * d, rad = n * (0.05 + r() * 0.06);
    const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, 'rgba(190,175,150,.5)'); g.addColorStop(1, 'rgba(190,175,150,0)');
    x.fillStyle = g; x.fillRect(0, 0, n, n);
  }
  return tex(c);
}

export function makeVfxTextures() {
  return {
    dust: puff(128, 11), smoke: puff(128, 23), smokeDark: puff(128, 37, true), fire: fireball(128, 41),
    flash: starFlash(128), flame: flame(64, 128), spark: spark(64), glow: glow(64), ring: ring(128),
  };
}

// 프리셋: 각 버스트 { tex, count, life:[min,max], size:[시작,끝], speed:[min,max], up, spread, gravity, drag, color, opacity, additive, stretch }
export const VFX_PRESETS = {
  dustCloud:   [{ tex: 'dust', count: 10, life: [1.2, 2], size: [0.4, 1.8], speed: [0.5, 1.8], up: 0.4, spread: 1, drag: 2, color: 0xb9a888, opacity: 0.7 }],
  smokePuff:   [{ tex: 'smoke', count: 8, life: [1.5, 2.5], size: [0.5, 2.2], speed: [0.3, 1], up: 0.8, spread: 0.6, drag: 1.2, color: 0x9a9a98, opacity: 0.75, gravity: -0.4 }],
  muzzleFlash: [{ tex: 'flash', count: 1, life: [0.05, 0.05], size: [0.5, 0.6], speed: [0, 0], additive: true, opacity: 1 }],
  sparks:      [{ tex: 'spark', count: 30, life: [0.25, 0.6], size: [0.14, 0.07], speed: [3, 9], up: 0.5, spread: 1, gravity: 9, additive: true, stretch: true, color: 0xffc070, opacity: 1 },
                { tex: 'glow', count: 1, life: [0.1, 0.1], size: [0.6, 0.2], speed: [0, 0], additive: true, opacity: 1 }],
  smokeColumn: [{ tex: 'smokeDark', count: 26, life: [3, 5], size: [0.8, 3.2], speed: [0.2, 0.6], up: 1, spread: 0.25, gravity: -1.1, drag: 0.4, color: 0x5a5755, opacity: 0.6, column: true }],
  tracer:      [{ tex: 'spark', count: 1, life: [0.06, 0.06], size: [3, 3], speed: [0, 0], additive: true, stretch: true, color: 0xffd080, opacity: 1, tracer: true }],
  explosion:   [{ tex: 'fire', count: 12, life: [0.35, 0.7], size: [0.8, 3], speed: [1, 6], up: 0.5, spread: 1, drag: 4, additive: true, opacity: 1 },
                { tex: 'smokeDark', count: 14, life: [2, 3.5], size: [1, 4], speed: [1, 3], up: 0.7, spread: 0.8, drag: 1.4, gravity: -0.4, color: 0x45403b, opacity: 0.8 },
                { tex: 'spark', count: 24, life: [0.5, 1], size: [0.25, 0.1], speed: [6, 16], up: 0.6, spread: 1, gravity: 12, additive: true, stretch: true, color: 0xffb050, opacity: 1 },
                { tex: 'dust', count: 10, life: [1, 1.4], size: [0.15, 0.1], speed: [3, 7], up: 0.8, spread: 1, gravity: 12, color: 0x2b2722, opacity: 1 }],
  impactRing:  [{ tex: 'ring', count: 1, life: [0.6, 0.6], size: [0.3, 2.2], speed: [0, 0], flat: true, color: 0xc0b090, opacity: 0.8 },
                { tex: 'dust', count: 6, life: [0.6, 1], size: [0.2, 0.8], speed: [1, 2.5], up: 0.2, spread: 1, drag: 3, color: 0xb0a080, opacity: 0.6 }],
};

// 프리셋을 특정 시점(t초)의 정지 화면으로 펼침 (시트 미리보기 / 게임 디버그용)
export function snapshot(preset, textures, t, seed = 1) {
  const g = new THREE.Group(); const r = rng(seed);
  for (const b of preset) {
    for (let i = 0; i < b.count; i++) {
      const life = b.life[0] + r() * (b.life[1] - b.life[0]);
      const age = Math.min(t * (0.6 + r() * 0.5), life * 0.92), k = age / life;
      // 방향: 위쪽 반구 위주
      const a = r() * Math.PI * 2, el = (b.up ?? 0.5) + (r() - 0.5) * (b.spread ?? 1);
      const dir = new THREE.Vector3(Math.cos(a) * (1 - Math.abs(el) * 0.6), el, Math.sin(a) * (1 - Math.abs(el) * 0.6)).normalize();
      const sp = b.speed[0] + r() * (b.speed[1] - b.speed[0]);
      const drag = b.drag || 0, travel = drag ? sp * (1 - Math.exp(-drag * age)) / drag : sp * age;
      const pos = dir.clone().multiplyScalar(travel); pos.y -= 0.5 * (b.gravity || 0) * age * age;
      if (b.column) { pos.set((r() - 0.5) * 0.4 * (1 + i * 0.05), i * 0.18 + r() * 0.2, (r() - 0.5) * 0.3); pos.x += i * i * 0.0012; }
      const size = b.size[0] + (b.size[1] - b.size[0]) * (b.column ? i / b.count : k);
      const mat = new THREE.SpriteMaterial({ map: textures[b.tex], color: b.color ?? 0xffffff, transparent: true, depthWrite: false,
        opacity: (b.opacity ?? 1) * (b.column ? 0.9 - i / b.count * 0.5 : (1 - k) * (k < 0.1 ? k * 10 : 1) + 0.15), blending: b.additive ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: b.stretch ? 0 : r() * 6.28 });
      if (b.flat) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: textures[b.tex], color: b.color, transparent: true, depthWrite: false, opacity: (1 - k) * b.opacity }));
        m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.scale.setScalar(size); g.add(m); continue;
      }
      if (b.stretch) { // 진행 방향으로 늘린 불똥: 화면에 보이는 각도로 회전
        const len = b.tracer ? size : size * 2.2 * Math.max(0.3, sp / 8);
        mat.rotation = b.tracer ? -0.08 : Math.atan2(dir.y - (b.gravity || 0) * age * 0.05, dir.x);
        const s = new THREE.Sprite(mat); s.position.copy(pos); s.scale.set(len, size * 0.5, 1);
        if (b.tracer) s.scale.set(size, 0.09, 1);
        g.add(s); continue;
      }
      const s = new THREE.Sprite(mat); s.position.copy(pos); s.scale.setScalar(size); g.add(s);
    }
  }
  return g;
}
