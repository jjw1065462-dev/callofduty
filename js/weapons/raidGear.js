// 급습 장비의 1인칭 움직임: 배터링 램 휘두르기 · 진압 방패 들기 · 소음기 소총
//   방패: 보조무기를 들고 있을 때 왼손으로 앞을 가림. 재장전 · 섬광탄 · 램을 쓰는 동안은 내려가 못 막음
//   막는 것: 앞쪽에서 온 권총탄 · 칼은 모두, 소총탄은 뚫고 들어오며 조금 약해짐 (raid.js 가 물어봄)
import * as THREE from 'three';
import { WEAPONS } from './config.js';

export const RAM = { hit: 0.46, dur: 1.06, again: 0.7 };      // 맞는 순간 · 전체 길이 · 이어서 칠 수 있는 때(초)
const SHIELD_COS = Math.cos(58 * Math.PI / 180);
export const SHIELD_RIFLE = 0.7;                                // 소총탄이 방패를 뚫고 들어올 때 남는 피해
// 소음기 소총: 같은 돌격소총에 소음기 (총성은 가까운 방까지만 들림)
const RIFLE_S = { ...WEAPONS.rifle, name: '돌격소총 (소음기)', short: '소음소총', quiet: 'mid', sound: 'rifleSup', recoilPitch: 0.5, recoilYaw: 0.27 };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export class RaidGear {
  constructor(w) { this.w = w; this.on = false; this.shield = false; this.ramT = -1; this.ramCb = null; this.up = 0; this.jolt = 0; this.marks = []; this.can = null; }
  def(key) { return this.on && key === 'rifle' ? RIFLE_S : null; }
  start({ shield = false } = {}) {
    this.on = true; this.shield = shield; this.ramT = -1; this.up = 0;
    for (const m of this.marks) m.removeFromParent(); this.marks = [];
    const M = this.w.models.rifle; M.dress().then(() => { if (this.on) this.suppress(true); });
  }
  stop() { if (!this.on) return; this.on = false; this.shield = false; this.ramT = -1; this.suppress(false); this.pose(0); }
  // 소총 총구에 소음기를 끼움 / 뺌 (총구 위치 · 불꽃도 끝으로)
  suppress(on) {
    const m = this.w.models.rifle, z = 0.165; if (!m.muzzle || !!this.can === on) return;
    if (on) {
      const g = new THREE.Group(), blk = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.55, metalness: 0.55 }), dark = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 });
      const P = [[0.0001, 0], [0.0135, 0], [0.0175, 0.004], [0.0195, 0.012]];
      for (let i = 0; i < 6; i++) { const y = 0.03 + i * 0.022; P.push([0.0195, y], [0.0184, y + 0.0012], [0.0184, y + 0.0034], [0.0195, y + 0.0046]); }
      P.push([0.0195, 0.158], [0.0178, 0.164], [0.006, 0.164], [0.0055, 0.15]);
      const t = new THREE.Mesh(new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 28), blk); t.rotation.x = -Math.PI / 2; const h = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 14), dark); h.position.z = -0.158; h.rotation.y = Math.PI;
      g.add(t, h); g.position.copy(m.muzzle.position); g.position.z += 0.028; g.traverse(o => { o.frustumCulled = false; }); m.muzzle.parent.add(g); this.can = g;
    } else { this.can.removeFromParent(); this.can.traverse(o => o.geometry?.dispose()); this.can = null; }
    for (const o of [m.muzzle, m.flash, m.flame]) if (o) o.position.z += on ? -z + 0.028 : z - 0.028;
  }

  // ───── 배터링 램 ─────
  get busy() { return this.ramT >= 0; }
  swing(cb) {
    if (this.ramT >= 0 && this.ramT < RAM.again) return false;
    this.w.interrupt?.();
    this.ramT = this.ramT >= 0 ? 0.14 : 0; this.ramCb = cb; return true;
  }
  update(dt) {
    if (this.ramT >= 0) { const p = this.ramT; this.ramT += dt; if (p < RAM.hit && this.ramT >= RAM.hit) { this.ramCb?.(); this.ramCb = null; } if (this.ramT >= RAM.dur) this.ramT = -1; }
    this.jolt = Math.max(0, this.jolt - dt * 6);
    const w = this.w, want = this.on && this.shield && this.ramT < 0 && w.reloadT <= 0 && !w.switchTo && WEAPONS[w.current].kind === 'gun';
    this.up += ((want ? 1 : 0) - this.up) * Math.min(1, dt * (want ? 8 : 12));
  }
  // 총을 내리는 정도 (램을 쓰는 동안 1)
  get down() { const t = this.ramT; return t < 0 ? 0 : ss(0, 0.14, t) * (1 - ss(RAM.dur - 0.16, RAM.dur, t)); }

  // ───── 방패 ─────
  get guarding() { return this.on && this.shield && this.up > 0.75; }
  // from: 쏜 사람 자리 → 방패가 가린 방향인가
  covers(from, camera) {
    if (!this.guarding) return false;
    const f = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), d = new THREE.Vector3(from.x - camera.position.x, 0, from.z - camera.position.z).normalize();
    return f.dot(d) > SHIELD_COS;
  }
  // 맞은 자국: 창이면 거미줄 금, 판이면 볼록 튀어나온 자국
  hit(hard) {
    this.jolt = hard ? 1.6 : 1;
    const g = this.w.models.shield?.group; if (!g) return;
    const inWin = Math.random() < 0.35, x = (Math.random() - 0.5) * (inWin ? 0.26 : 0.36), y = inWin ? -0.05 + Math.random() * 0.11 : -0.12 - Math.random() * 0.45;
    const m = new THREE.Mesh(this.markGeo ??= new THREE.PlaneGeometry(1, 1), inWin ? (this.crackMat ??= mark(true)) : (this.dentMat ??= mark(false)));
    m.scale.setScalar(inWin ? 0.07 + Math.random() * 0.03 : 0.03); m.position.set(x, y, 0.55 * x * x + 0.003); m.rotation.z = Math.random() * 6; m.renderOrder = 6; m.frustumCulled = false; g.add(m);
    this.marks.push(m); if (this.marks.length > 14) this.marks.shift().removeFromParent();
  }

  // 무기 자세(weapons.pose)가 끝난 뒤 부름. bx·by: 걷기 · 시점 흔들림
  pose(t, bx = 0, by = 0) {
    const S = this.w.models.shield, R = this.w.models.ram, P = this.w.models.pistol; if (!S || !R) return;
    const la = P.arms?.l?.group; if (la) la.visible = !(this.on && this.shield && this.up > 0.35);   // 왼손은 방패를 쥠 (재장전 때는 총으로)
    S.root.visible = this.on && this.shield && this.up > 0.02 && !this.w.hidden;
    if (S.root.visible) {
      const d = 1 - this.up, j = this.jolt * this.jolt;
      S.root.position.set(mix(S.hip[0], S.ads[0], t) - d * 0.12 + bx * 0.6, mix(S.hip[1], S.ads[1], t) - d * 0.75 + by * 0.6 - j * 0.004, mix(S.hip[2], S.ads[2], t) + j * 0.045);
      S.root.rotation.set(S.hipRot[0] - d * 0.5 + j * 0.05, S.hipRot[1], S.hipRot[2] + d * 0.25);
    }
    R.root.visible = this.ramT >= 0;
    if (R.root.visible) {
      const q = this.ramT, rise = ss(0.04, 0.2, q) * (1 - ss(0.76, RAM.dur, q)), back = ss(0.12, 0.34, q) * (1 - ss(0.35, RAM.hit, q)), hit = ss(0.36, RAM.hit, q) * (1 - ss(RAM.hit, 0.72, q)), sh = q > RAM.hit ? Math.exp(-(q - RAM.hit) * 14) * Math.sin((q - RAM.hit) * 70) : 0;
      R.root.position.set(R.hip[0] + bx * 0.5 - hit * 0.03, R.hip[1] - (1 - rise) * 0.45 + hit * 0.045 - back * 0.03 + by * 0.5 + sh * 0.012, R.hip[2] + back * 0.2 - hit * 0.3 + sh * 0.02);
      R.root.rotation.set(R.hipRot[0] + (1 - rise) * 0.5 - back * 0.1 + hit * 0.06 + sh * 0.02, R.hipRot[1] + back * 0.1, R.hipRot[2] - back * 0.08);
    }
  }
}
function mark(crack) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64);
  if (crack) {
    x.strokeStyle = 'rgba(235,245,240,.85)'; const n = 13, A = Array.from({ length: n }, (_, i) => i / n * 6.283 + Math.random() * 0.3), L = A.map(() => 26 + Math.random() * 36);
    A.forEach((a, i) => { x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * L[i], Math.sin(a) * L[i]); x.stroke(); });
    for (const r of [9, 18, 28]) { x.lineWidth = 0.8; x.beginPath(); A.forEach((a, i) => { const q = Math.min(L[i], r * (0.8 + Math.random() * 0.4)); x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }); x.closePath(); x.stroke(); }
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 14); g.addColorStop(0, 'rgba(245,250,248,.95)'); g.addColorStop(1, 'rgba(235,245,240,0)'); x.fillStyle = g; x.fillRect(-16, -16, 32, 32);
  } else {
    const g = x.createRadialGradient(-10, -12, 2, 0, 0, 56); g.addColorStop(0, 'rgba(150,154,158,.95)'); g.addColorStop(0.35, 'rgba(70,73,76,.9)'); g.addColorStop(0.7, 'rgba(8,9,10,.75)'); g.addColorStop(1, 'rgba(8,9,10,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 56, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: crack ? 0.8 : 1, color: crack ? 0xaeb8b4 : 0x8a8a8a });
}
