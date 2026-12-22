// 웨이브 서바이벌: 웨이브마다 적이 더 많이·강하게 투입되고, 웨이브 사이 정비 시간에 탄약 보급·체력 회복
// 적은 플레이어 위치를 알고 엄폐물을 옮겨 가며 다가옴 (ai.js 의 사냥 모드). 플레이어가 죽으면 끝.
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';

const BREAK_FIRST = 6, BREAK = 15;   // 첫 웨이브 전 / 웨이브 사이 정비 시간(초)
const MIN_SPAWN_DIST = 16;            // 플레이어와 이만큼 떨어진 곳에서만 투입

// 웨이브 n 의 구성
export function waveSpec(n) {
  return {
    total: 3 + n * 2,                          // 이번 웨이브 적 수
    maxAlive: Math.min(8, 2 + n),              // 동시에 나와 있는 최대 수
    hp: Math.min(150, 65 + 10 * (n - 1)),     // 체력
    boost: Math.min(1.5, 1 + 0.07 * (n - 1)),  // 명중률 배율
    gap: Math.max(1.2, 4 - n * 0.3),           // 투입 간격(초)
  };
}

export class Waves {
  // ctx: { soldiers, spots(투입 후보 [{p:[x,y,z]}]), player, physics, camera, weapons, hud, audio, stats }
  constructor(ctx) { this.c = ctx; this.active = false; }

  start() {
    this.active = true; this.wave = 0; this.bonus = 0; this.best = 0;
    this.c.soldiers.setWaves();
    this.beginBreak(BREAK_FIRST);
  }
  stop() { this.active = false; this.c.hud.waveBanner(null); }

  get score() { const s = this.c.stats; return s.kills * 100 + s.heads * 50 + this.bonus; }

  beginBreak(t) {
    this.phase = 'break'; this.t = t;
  }
  beginWave() {
    this.wave++;
    this.spec = waveSpec(this.wave);
    this.left = this.spec.total; this.spawnT = 0.5; this.alive = [];
    this.phase = 'fight';
    this.c.hud.waveBanner(`웨이브 ${this.wave}`, true);
    this.c.audio.waveStart?.();
  }
  clearWave() {
    const { weapons, player, hud, audio } = this.c;
    this.bonus += 250 * this.wave;
    weapons.refill(); player.health = 100; player.armor = Math.max(player.armor, player.armorMax);
    hud.toast(`웨이브 ${this.wave} 클리어 · 보너스 +${250 * this.wave} · 탄약·체력 보급`, 3);
    audio.pickup?.();
    this.beginBreak(BREAK);
  }

  // 투입 지점: 플레이어와 충분히 멀고, 될 수 있으면 플레이어 눈에 안 보이는 곳
  pickSpot() {
    const { spots, camera, physics, player, soldiers } = this.c;
    const eye = camera.position;
    const busy = soldiers.list.filter(d => d.alive).map(d => d.root.position);
    const cand = spots.map(s => new THREE.Vector3(...s.p)).filter(p => {
      if (p.y > 0.5) return false;   // 지붕·컨테이너 위는 내려올 수 없어서 제외
      if (Math.hypot(p.x - eye.x, p.z - eye.z) < MIN_SPAWN_DIST) return false;
      return !busy.some(b => b.distanceTo(p) < 2.5);
    }).map(p => {
      const head = p.clone(); head.y += 1.5;
      const d = eye.clone().sub(head), len = d.length(); d.divideScalar(len);
      const hidden = !!physics.ray(head, d, Math.max(0, len - 0.3), player.collider, PLAYER_QUERY);
      return { p, score: (hidden ? 10 : 0) + Math.random() * 6 - Math.abs(Math.hypot(p.x - eye.x, p.z - eye.z) - 30) * 0.1 };
    });
    if (!cand.length) return null;
    cand.sort((a, b) => b.score - a.score);
    return cand[0].p;
  }

  update(dt) {
    if (!this.active) return;
    const { soldiers, camera, hud } = this.c;
    if (this.phase === 'break') {
      this.t -= dt;
      hud.waveBanner(`다음 웨이브까지 ${Math.ceil(this.t)}초`);
      if (this.t <= 0) this.beginWave();
      return;
    }
    // 전투: 쓰러진 적 정리, 빈자리에 투입
    this.alive = this.alive.filter(d => d.alive);
    // 막혀서 오래(35초) 플레이어를 못 본 적은 거두고 다른 곳에서 다시 투입 (웨이브가 멈추지 않게)
    for (const d of this.alive) if (d.brain.lostT > 35) { soldiers.hide(d); this.left++; }
    this.alive = this.alive.filter(d => d.alive);
    this.spawnT -= dt;
    if (this.left > 0 && this.alive.length < this.spec.maxAlive && this.spawnT <= 0) {
      const d = soldiers.free()[0], p = d && this.pickSpot();
      if (d && p) {
        const eye = camera.position;
        soldiers.spawn(d, p, Math.atan2(-(eye.x - p.x), -(eye.z - p.z)), { hp: this.spec.hp, boost: this.spec.boost, eye });
        this.alive.push(d); this.left--;
      }
      this.spawnT = this.spec.gap * (0.7 + Math.random() * 0.6);
    }
    const remain = this.left + this.alive.length;
    hud.waveBanner(`웨이브 ${this.wave} · 남은 적 ${remain}`);
    if (remain === 0) this.clearWave();
  }
}
