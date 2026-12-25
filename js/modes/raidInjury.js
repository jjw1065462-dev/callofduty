// 급습: 대원의 부위별 부상
//   맞은 부위 = 쏜 사람 쪽에서 실제로 드러나 있던 부위 중 하나 (벽 · 가구에 가린 부위는 안 맞음, 넓은 부위일수록 잘 맞음)
//   팔: 재장전이 느려지고 반동이 커짐 / 다리: 느려지고 점프 못 함 (심하면 달리기도 못 함) / 머리 · 몸통: 피해만 다름
//   치료 주사기 하나로 모두 나음. HUD 그림은 ui/injuryHud.js
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';

// w: 맞을 넓이, dmg: 피해 배율, x: 몸 가운데에서 옆으로(오른쪽 +), y: 눈높이에 대한 높이, low: 앉으면 접혀 덜 보임
export const PART = {
  head: { n: '머리', w: 0.07, dmg: 1.3, x: 0, y: 1 },
  torso: { n: '몸통', w: 0.42, dmg: 1, x: 0, y: 0.76 },
  armL: { n: '왼팔', w: 0.13, dmg: 0.8, x: -0.27, y: 0.74 },
  armR: { n: '오른팔', w: 0.13, dmg: 0.8, x: 0.27, y: 0.74 },
  legL: { n: '왼다리', w: 0.125, dmg: 0.8, x: -0.13, y: 0.3, low: true },
  legR: { n: '오른다리', w: 0.125, dmg: 0.8, x: 0.13, y: 0.3, low: true },
};
export const PARTS = Object.keys(PART);
const STEP = [0.01, 0.62, 1.15];                 // 경상 · 중상 · 심한 부상이 되는 누적량
const FULL = 34;                                 // 이만큼 피해를 한 부위에 받으면 누적 1
export const LV_N = ['', '경상', '중상', '심한 부상'];
export const RELOAD = [1, 1.2, 1.45, 1.75], RECOIL = [1, 1.3, 1.65, 2.05], MOVE = [1, 0.84, 0.7, 0.56];
const from = new THREE.Vector3(), pt = new THREE.Vector3(), dir = new THREE.Vector3();

export class Injuries {
  // o: { player, physics, weapons, hud, camera }
  constructor(o) { this.o = o; this.on = false; this.v = {}; this.said = new Set(); this.reset(); }
  start() { this.on = true; this.said.clear(); this.reset(); }
  stop() { this.on = false; this.reset(); }
  reset() { for (const k of PARTS) this.v[k] = 0; this.apply(); }
  level(k) { const v = this.v[k]; return v >= STEP[2] ? 3 : v >= STEP[1] ? 2 : v >= STEP[0] ? 1 : 0; }
  get arm() { return Math.max(this.level('armL'), this.level('armR')); }
  get leg() { return Math.max(this.level('legL'), this.level('legR')); }
  get any() { return PARTS.some(k => this.v[k] > 0); }
  apply() {
    const { player, weapons } = this.o, a = this.on ? this.arm : 0, l = this.on ? this.leg : 0;
    weapons.hurtReload = RELOAD[a]; weapons.hurtRecoil = RECOIL[a];
    player.legMul = MOVE[l]; player.noJump = l > 0; player.lame = l >= 3; player.wounded = this.on && this.any;
  }
  // 쏜 곳에서 보이는 부위 가운데 하나 (모두 가렸으면 몸통)
  pick(src) {
    const { player, physics } = this.o, feet = player.feetY(), p = player.position(), cx = Math.cos(player.yaw), cz = -Math.sin(player.yaw), eh = player.eyeH;
    from.set(src.x, src.y + 1.35, src.z);
    const open = [];
    for (const k of PARTS) {
      const q = PART[k]; let w = q.w; if (q.low && player.stance) w *= player.prone ? 0.35 : 0.6;
      const lean = q.low ? 0 : player.leanX || 0;   // 기울이면 윗몸이 그쪽으로 나감
      pt.set(p.x + cx * (q.x + lean), feet + eh * q.y, p.z + cz * (q.x + lean));
      dir.copy(pt).sub(from); const l = dir.length(); dir.divideScalar(l || 1);
      if (!physics.ray(from, dir, Math.max(0, l - 0.3), player.collider, PLAYER_QUERY)) open.push([k, w]);
    }
    if (!open.length) return 'torso';
    let r = Math.random() * open.reduce((s, e) => s + e[1], 0);
    for (const [k, w] of open) if ((r -= w) <= 0) return k;
    return open[0][0];
  }
  // 피해가 들어오기 직전: 맞은 부위를 정하고 부상을 쌓음 → 부위에 따라 바뀐 피해
  hit(src, dmg, round) {
    if (!this.on) return dmg;
    const k = round === 'knife' ? (Math.random() < 0.5 ? 'torso' : Math.random() < 0.5 ? 'armL' : 'armR') : this.pick(src), a = this.level(k);
    dmg *= PART[k].dmg; this.v[k] = Math.min(1.6, this.v[k] + dmg / FULL); this.last = k;
    const b = this.level(k); this.apply();
    if (b > a) this.say(k, b);
    return dmg;
  }
  say(k, lv) {
    const g = k.startsWith('arm') ? 'arm' : k.startsWith('leg') ? 'leg' : null, key = (g || k) + lv; if (this.said.has(key)) return; this.said.add(key);
    const what = g === 'arm' ? '재장전 느려짐 · 반동 커짐' : g === 'leg' ? (lv >= 3 ? '느려짐 · 달리기 · 점프 못 함' : '느려짐 · 점프 못 함') : '';
    if (what) this.o.hud.toast(`${PART[k].n} ${LV_N[lv]} — ${what}`, 1.8);
  }
  save() { const o = {}; for (const k of PARTS) if (this.v[k]) o[k] = Math.round(this.v[k] * 100) / 100; return o; }
  load(o) { for (const k of PARTS) this.v[k] = +o?.[k] || 0; this.apply(); }
}
