// 적 AI ('교전' 모드): 순찰 → 발견(또는 총소리) → 엄폐물 찾아 달려감 → 숨었다가 고개 내밀고 점사 → 놓치면 마지막 위치 수색 → 복귀
// 사냥(hunt, 웨이브 모드): 플레이어 위치를 계속 알고, 엄폐물을 옮겨 가며 / 안 보이면 막히지 않은 쪽으로 돌아서 다가옴
// 길찾기 지도는 없고, 주변 지점을 광선으로 검사해서 "직선으로 갈 수 있고, 플레이어 쪽에서 몸이 가려지는 곳"을 고름
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';
import { settings } from '../settings.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rand = (a, b) => a + Math.random() * (b - a);
const DOWN = { x: 0, y: -1, z: 0 };

// 난이도: 반응 시간(초), 기본 명중률, 한 발 피해, 점사 발수, 점사 사이 쉬는 시간, 시야 거리(경계 중), 큰 소리 듣는 거리
// 시야: 경계(순찰) 중에는 view, 교전 중에는 view × 1.5. 앉으면 / 엎드리면 더 가까이 와야 보임
export const DIFFICULTY = {
  easy: { react: 1.2, acc: 0.2, dmg: 6, burst: [2, 3], rest: [1.6, 2.6], view: 24, hear: 28, peek: [1.4, 2.2], hide: [1.8, 3] },
  normal: { react: 0.75, acc: 0.3, dmg: 8, burst: [3, 4], rest: [1.1, 1.9], view: 32, hear: 36, peek: [1.8, 2.8], hide: [1.4, 2.4] },
  hard: { react: 0.45, acc: 0.42, dmg: 10, burst: [3, 5], rest: [0.7, 1.3], view: 40, hear: 44, peek: [2.2, 3.4], hide: [1, 1.8] },
};
// 자세별로 눈에 띄는 정도 (서기 / 앉기 / 엎드리기), 바로 옆이면 등 뒤라도 알아채는 거리
const VIS = [1, 0.7, 0.45], NEAR = [1.3, 0.9, 0.5];   // 등 뒤 기척은 거의 닿을 때만 (발소리는 따로 들림)
const diff = () => DIFFICULTY[settings.difficulty] || DIFFICULTY.normal;

const RIFLE_MUZZLE = V(0, 0.025, -0.54), HAND_MUZZLE = V(0, 0.028, -0.16);
const SPEED = { walk: 1.35, run: 3.6 };
const LEASH = 14;          // 처음 자리에서 이 거리 안에서만 움직임 (지붕·인도에서 떨어지지 않게)
const SHOT_GAP = 0.11;     // 점사 중 발 간격
const HANDGUN = { burst: [1, 3], gap: 0.26, rest: [0.7, 1.4], dmg: 11 };   // 권총 (급습): 한 발씩 끊어 쏨 · 방패로 막힘

export { rand, diff, SPEED };
export class Brain {
  constructor(soldier, world) {
    this.s = soldier; this.w = world;   // world: { physics, player, camera, effects, audio, hud, flashTex, all(), onPlayerHit } · 멀티 급습: pos(상대 몸 가운데) · ear(이 기기에서 듣는 자리)
    this.reset();
    // 총구 불꽃
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    f.position.copy(RIFLE_MUZZLE); f.position.z -= 0.05; f.scale.setScalar(0.45); f.visible = false;
    soldier.rifle.add(f); this.flash = f; this.flashT = 0;
  }

  reset() {
    this.state = 'patrol'; this.aware = 0; this.think = Math.random() * 0.2;
    this.seen = false; this.seenT = 0; this.lostT = 0; this.lastKnown = null;
    this.cover = null; this.mode = 'hide'; this.modeT = 0; this.target = null;
    this.reactT = 0; this.burst = 0; this.shotT = 0; this.restT = 0; this.settle = 0;
    this.crouch = 0; this.speed = 0; this.run = false; this.aim = 0;
    this.home = false; this.searchT = 0; this.target = null;
    this.hot = false; this.lookT = 0; this.vis = 1;
    this.fetchT = 0; this.pickT = 0;
    this.flee = null; this.nadeT = Math.random() * 0.15; this.aimWant = this.crouchWant = 0;
  }
  // 알아채는 속도 (초당 aware 증가량): 가까울수록, 눈에 잘 띌수록 빠름
  gain(dist, D) { return (dist < 5 ? 2.0 : 16 / Math.max(8, dist)) * this.vis / (0.5 + D.react); }
  // 이상한 소리·쓰러진 동료: 교전 대신 그쪽을 보다가 확인하러 감
  suspect(pos, amt = 0.45) {
    if (!this.s.alive || !this.on || this.s.held || this.state === 'combat') return;
    this.lastKnown = pos.clone(); this.aware = Math.max(this.aware, amt);
    if (this.state !== 'search') { this.state = 'search'; this.searchT = 0; this.lookT = rand(0.6, 1.1); this.cover = null; }
    else this.searchT = Math.min(this.searchT, 2);
  }
  leash() { return this.hunt ? 1e9 : this.leashR ?? LEASH; }   // leashR: 캠페인 전장 (진지 사수 · 아군)
  // 사냥: 플레이어 쪽으로 몇 m 나아갈 지점 (막히면 좌우로 틀어 봄, 마지막으로 틀었던 쪽을 먼저)
  advancePoint(eye) {
    const me = this.s.root.position, base = Math.atan2(eye.z - me.z, eye.x - me.x);
    const sb = this.sideBias || (this.sideBias = Math.random() < 0.5 ? 1 : -1);
    for (const da of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2]) {
      const a = base + da * sb, len = 4.5;
      const x = me.x + Math.cos(a) * len, z = me.z + Math.sin(a) * len;
      const y = this.floorAt(x, z, me.y);
      if (y === null || Math.abs(y - me.y) > 0.35 || !this.w.physics.standClear(x, y, z)) continue;
      if (this.w.physics.ray(V(me.x, me.y + 0.6, me.z), { x: Math.cos(a), y: 0, z: Math.sin(a) }, len + 0.45, this.w.player.collider, PLAYER_QUERY)) continue;
      if (Math.abs(da) >= 0.9) this.sideBias = Math.sign(da) * sb;
      return V(x, y, z);
    }
    this.sideBias = -sb;
    return null;
  }

  // 머리 높이에서 플레이어 눈까지 막힘 없는지
  clearTo(from, to, extra = 0.3) {
    const d = V().subVectors(to, from), len = d.length(); d.divideScalar(len);
    return !this.w.physics.ray(from, d, Math.max(0, len - extra), this.w.player.collider, PLAYER_QUERY);
  }
  // 그 지점 바닥 높이 (없으면 null)
  floorAt(x, z, y0) {
    const h = this.w.physics.ray({ x, y: y0 + 1.6, z }, DOWN, 2.4, this.w.player.collider, PLAYER_QUERY);
    if (!h || h.normal.y < 0.7) return null;
    return h.point.y;
  }

  // 총소리·폭발을 들음 / 총에 맞음
  alert(pos, react = true, spread = true) {
    if (!this.s.alive || this.s.held) return;
    this.lastKnown = pos.clone(); this.aware = 1; this.hot = true;
    if (this.state === 'patrol' || this.state === 'search' || this.state === 'return') {
      this.state = 'combat'; this.cover = null; this.mode = 'pick';
      if (this.tac) this.lostT = 0;   // 급습: 방금 들은 자리부터 다시 셈 (안 하면 곧바로 '오래 못 봄' → 수색)
      if (react) this.reactT = diff().react * rand(0.8, 1.3) * (this.tac?.slow() ?? 1);
      if (spread) this.w.shout?.(this.s, pos);   // 근처 동료에게 소리침
    }
  }
  shotBy(pos) { this.alert(pos, false); this.reactT = Math.max(this.reactT, 0.25); this.settle = 0; if (this.mode === 'peek' && Math.random() < 0.6) this.modeT = 0; }

  // ── 엄폐 지점 찾기 ──
  findCover(eye) {
    const s = this.s, me = s.root.position, base = s.base;
    let best = null, bestScore = -Infinity;
    const others = this.w.all().filter(o => o !== s && o.alive && o.brain?.cover).map(o => o.brain.cover.p);
    for (const r of [0, 2.5, 4.5, 7, 10]) {
      const n = r === 0 ? 1 : 10;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + r;
        const x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r;
        if (Math.hypot(x - base.x, z - base.z) > this.leash()) continue;
        const y = this.floorAt(x, z, me.y);
        if (y === null || Math.abs(y - me.y) > 0.35 || !this.w.physics.standClear(x, y, z)) continue;   // 몸이 벽·상자에 끼는 자리는 빼기
        const p = V(x, y, z);
        // 직선으로 갈 수 있는지 (허리 높이)
        if (r > 0) {
          const from = V(me.x, me.y + 0.6, me.z), to = V(x, y + 0.6, z);
          const d = to.clone().sub(from), len = d.length(); d.divideScalar(len);
          if (this.w.physics.ray(from, d, len + 0.35, this.w.player.collider, PLAYER_QUERY)) continue;
        }
        // 숨기: 앉은 머리 높이(1.0m)에서 플레이어가 안 보여야 함 + 가림막이 가까이 있어야 함
        const low = V(x, y + 1.0, z), toEye = V().subVectors(eye, low), dist = toEye.length(); toEye.divideScalar(dist);
        const blk = this.w.physics.ray(low, toEye, dist - 0.3, this.w.player.collider, PLAYER_QUERY);
        if (!blk || blk.toi > 2.2) continue;
        // 쏘기: 반쯤 일어서서(1.3m) / 일어서서(1.55m) / 옆으로 0.8m 나가서
        let peek = null;
        for (const [h, c] of [[1.3, 0.5], [1.55, 0]]) if (this.clearTo(V(x, y + h, z), eye)) { peek = { p, crouch: c }; break; }
        if (!peek) {
          const side = V(-toEye.z, 0, toEye.x).normalize();
          for (const sgn of [1, -1]) {
            const q = p.clone().addScaledVector(side, 0.85 * sgn);
            const qy = this.floorAt(q.x, q.z, y);
            if (qy === null || Math.abs(qy - y) > 0.2 || !this.w.physics.standClear(q.x, qy, q.z)) continue;
            q.y = qy;
            if (this.w.physics.ray(V(x, y + 0.6, z), V(side.x * sgn, 0, side.z * sgn), 1.1, this.w.player.collider, PLAYER_QUERY)) continue;
            if (this.clearTo(V(q.x, qy + 1.5, q.z), eye)) { peek = { p: q, crouch: 0.2 }; break; }
          }
        }
        if (!peek) continue;
        let score = -r * 0.45 - Math.abs(dist - (this.hunt ? 11 : 16)) * (this.hunt ? 0.3 : 0.12) + (peek.crouch > 0.3 ? 1.5 : 0);   // 사냥: 더 가까운 엄폐물로
        for (const o of others) if (o.distanceTo(p) < 2) score -= 8;
        if (score > bestScore) { bestScore = score; best = { p, peek, dist }; }
      }
    }
    return best;
  }

  // ── 수류탄 회피: 눈에 보이는(또는 발치에 떨어진) 수류탄에서 최대한 멀리 달아남 ──
  spotGrenade(head) {
    const list = this.w.grenades?.list; if (!list?.length) return null;
    const me = this.s.root.position, fwd = V(-Math.sin(this.s.root.rotation.y), 0, -Math.cos(this.s.root.rotation.y));
    let best = null, bd = 1e9;
    for (const g of list) {
      if (g.type !== 'grenade') continue;
      const gp = g.mesh.position, d = Math.hypot(gp.x - me.x, gp.z - me.z);
      if (d > 11 || Math.abs(gp.y - me.y) > 6 || d >= bd) continue;
      const to = V(gp.x - me.x, 0, gp.z - me.z).normalize();
      // 시야 안(앞쪽 넓게)이거나, 아주 가까이 떨어져 굴러오는 소리가 들림
      if (d > 2.5 && to.dot(fwd) < -0.2 && this.state !== 'combat') continue;
      if (d > 2.5 && !this.clearTo(head, V(gp.x, gp.y + 0.05, gp.z), 0.15)) continue;
      best = g; bd = d;
    }
    return best;
  }
  // 수류탄 반대쪽으로 갈 수 있는 지점 (막히면 좌우로 틀어 봄)
  fleePoint(gp) {
    const me = this.s.root.position, base = Math.atan2(me.z - gp.z, me.x - gp.x);
    for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25, 1.7, -1.7]) {
      const a = base + da, len = 3.2;
      const x = me.x + Math.cos(a) * len, z = me.z + Math.sin(a) * len;
      const y = this.floorAt(x, z, me.y);
      if (y === null || Math.abs(y - me.y) > 0.45 || !this.w.physics.standClear(x, y, z)) continue;
      if (this.w.physics.ray(V(me.x, me.y + 0.6, me.z), { x: Math.cos(a), y: 0, z: Math.sin(a) }, len + 0.4, this.w.player.collider, PLAYER_QUERY)) continue;
      return V(x, y, z);
    }
    return null;
  }

  // 한 걸음씩: 발밑에 같은 높이 바닥이 없거나(갑판 끝·구멍) 몸이 벽·상자에 끼면 더 가지 않고 멈춤 (도착한 것으로 침)
  moveTo(t, speed, dt) {
    const p = this.s.root.position, dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.08) { this.speed = 0; return true; }
    const step = Math.min(d, speed * dt), nx = p.x + dx / d * step, nz = p.z + dz / d * step;
    const fy = this.floorAt(nx, nz, p.y), ph = this.w.physics;
    if (fy === null || Math.abs(fy - p.y) > 0.4 || (!ph.standClear(nx, fy, nz) && ph.standClear(p.x, p.y, p.z))) { this.speed = 0; this.faceYaw = Math.atan2(-dx, -dz); return true; }
    p.x = nx; p.z = nz; p.y += (fy - p.y) * Math.min(1, dt * 12);
    this.speed = speed; this.faceYaw = Math.atan2(-dx, -dz);
    return d < 0.15;
  }

  // 수류탄을 보면 하던 일을 멈추고 반대쪽으로 전력 질주 (터질 때까지 / 충분히 멀어질 때까지). 피하는 중이면 true
  evade(dt) {
    const s = this.s, me = s.root.position, eye = this.w.camera.position;
    this.nadeT -= dt;
    if (this.nadeT <= 0 && !this.flee && !s.down) {
      this.nadeT = 0.12 + Math.random() * 0.08;
      const g = this.spotGrenade(s.head(V()));
      if (g) {
        this.flee = { g, target: null, t: 0 }; this.reactT = 0;
        // "수류탄!" — 가까운 동료도 같이 피함
        for (const o of this.w.all()) if (o !== s && o.alive && o.brain && !o.brain.flee && o.root.position.distanceTo(me) < 9) o.brain.flee = { g, target: null, t: 0 };
      }
    }
    if (this.flee) {
      const F = this.flee, g = F.g, gp = g.mesh.position;
      F.t += dt;
      const gone = !this.w.grenades.list.includes(g), d = Math.hypot(gp.x - me.x, gp.z - me.z);
      if (gone || d > 10.5 || F.t > 8 || s.down) {
        this.flee = null;
        if (this.state !== 'combat') this.alert(eye, false);
        else { this.mode = 'pick'; this.cover = null; }
      } else {
        if (!F.target) F.target = this.fleePoint(gp);
        if (F.target) { this.run = true; if (this.moveTo(F.target, SPEED.run * 1.12, dt)) F.target = null; }
        // 갈 데가 없으면 그 자리에 웅크림
        this.crouch += ((F.target ? 0 : 1) - this.crouch) * Math.min(1, dt * 8);
        this.aim += (0 - this.aim) * Math.min(1, dt * 8);
        return true;
      }
    }
    return false;
  }

  update(dt) {
    const s = this.s, w = this.w, D = diff();
    const eye = w.camera.position, me = s.root.position;
    this.speed = 0; this.run = false;
    const toP = V(eye.x - me.x, 0, eye.z - me.z), dist = toP.length();
    const yawToP = Math.atan2(-toP.x, -toP.z);
    let wantCrouch = 0, wantAim = 0;
    this.faceYaw = null;
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.flash.visible = false; }

    // 시야 검사 (초당 5번 정도)
    this.think -= dt;
    if (this.think <= 0) {
      this.think = 0.2 + Math.random() * 0.06;
      const head = s.head(V());
      let see = false;
      const P = w.player, st = P.stance || 0;
      this.vis = VIS[st] * (P.sprinting ? 1.25 : 1) * (P.moving > 0.5 || st === 0 ? 1 : 0.8);
      const alerted = this.state === 'combat' || this.hunt;
      const range = (this.sight || 1) * (alerted ? D.view * 1.5 : D.view * (0.55 + 0.45 * Math.min(1, this.vis))) * (alerted ? 1 : P.detectMul ?? 1);   // 레이스: 감지 범위 30% 감소
      if (dist < range && !P.dead && !P.cine) {   // cine: 컷신 중엔 못 봄
        const fwd = V(-Math.sin(s.root.rotation.y), 0, -Math.cos(s.root.rotation.y));
        const facing = toP.clone().normalize().dot(fwd);
        const inView = alerted || facing > (this.state === 'patrol' ? 0.4 : 0.1) || dist < NEAR[st];
        see = inView && this.clearTo(head, eye);
      }
      if (see && !this.seen) this.settle = 0;
      this.seen = see;
      if (see) { this.lastKnown = eye.clone(); this.lostT = 0; }
      else if (this.hunt && !w.player.dead) this.lastKnown = eye.clone();   // 사냥: 위치는 계속 앎 (발소리·무전)
    }
    if (!this.seen) this.lostT += dt;
    this.settle = Math.min(1, this.settle + dt / 1.5);

    if (this.evade(dt)) return;

    if (s.stun > 0) { this.state = this.state === 'patrol' ? 'combat' : this.state; this.mode = this.mode === 'run' ? 'run' : this.cover ? 'hide' : this.mode === 'pick' ? 'open' : this.mode; }

    switch (this.state) {
      case 'patrol': {
        if (this.seen) {
          // 가까울수록 · 눈에 잘 띌수록 빨리 알아챔. 반쯤 알아채면 그쪽으로 고개를 돌림
          this.aware += dt * this.gain(dist, D);
          if (this.aware > 0.3) this.faceYaw = yawToP;
          if (this.aware >= 1) this.alert(eye, true);
        } else if (this.aware > 0.5) { this.suspect(this.lastKnown || eye, this.aware); break; }   // 보다가 놓침 → 확인하러 감
        else this.aware = Math.max(0, this.aware - dt * 0.25);
        if (this.state === 'patrol' && this.aware < 0.3) {
          if (this.tac?.patrol(this, dt)) { wantAim = 0; break; }   // 급습: 방 사이를 돌아다님
          if (s.patrol) {
            s.phase += dt;
            const [ax, az, range] = s.patrol;
            const k = Math.sin(s.phase * 0.55), v = Math.cos(s.phase * 0.55);
            { const px = s.base.x + ax * k * range, pz = s.base.z + az * k * range; me.set(px, this.w.floor ? this.w.floor(px, pz) : s.base.y, pz); }   // floor: 경사진 전장
            this.speed = Math.abs(v * range * 0.55);
            if (this.speed > 0.1) this.faceYaw = Math.atan2(-ax * Math.sign(v), -az * Math.sign(v));
          } else this.faceYaw = s.yaw0 + Math.sin(s.phase += dt * 0.3) * 0.6;
        }
        wantAim = this.aware > 0.3 ? 0.6 : 0;
        break;
      }
      case 'combat': {
        if (this.reactT > 0) this.reactT -= dt;
        // 주저앉음: 움직이지 못하고 앉은 채로 돌아서 쏨 (총이 없으면 쳐다보기만)
        if (s.down) { this.faceYaw = yawToP; wantAim = s.disarmed ? 0 : 1; if (!s.disarmed) this.fire(dt, dist); break; }
        // 총을 놓침: 떨어진 총으로 달려가 주움. 못 가는 곳이면 그 자리에 웅크림
        if (s.disarmed) {
          const rp = s.rifleSpot(); this.fetchT += dt;
          const t = rp && V(rp.x, me.y, rp.z), far = !rp || Math.abs(rp.y - me.y) > 0.9 || t.distanceTo(me) > 8;
          if (!far && this.fetchT < 5) {
            if (t.distanceTo(me) > 0.45) { this.run = true; this.moveTo(t, SPEED.run * 0.85, dt); wantAim = 0; }
            else { wantCrouch = 1; this.pickT += dt; if (this.pickT > 0.55) { s.pickUp(); this.mode = 'pick'; } }
          } else { wantCrouch = 1; this.faceYaw = yawToP; }
          break;
        }
        // 급습: 놓치면 매복 · 옆문으로 돌아가기 · 물러나기 (raidTactics.js)
        if (this.tac) { if (this.seen) this.tac.seen(); else if (this.lostT > (this.cover && /hide|peek|run/.test(this.mode) ? 4.5 : 1.3) && this.reactT <= 0) { this.aimWant = this.crouchWant = 0; if (this.tac.lost(this, dt, eye)) { wantAim = this.aimWant; wantCrouch = this.crouchWant; this.mode = 'pick'; break; } } }
        // 오래 못 보면 수색
        if (this.lostT > 7 && this.lastKnown && !this.hunt) { this.state = 'search'; this.searchT = 0; this.cover = null; break; }
        if (this.hunt && this.lostT > 5 && (this.mode === 'hide' || this.mode === 'open')) { this.mode = 'advance'; this.target = null; }
        // 너무 가까우면 엄폐 없이 그 자리에서 싸움
        if (dist < 5) this.mode = 'close';
        else if (this.mode === 'close') this.mode = 'pick';
        if (this.mode === 'pick') {
          // 사냥 중 안 보이면 엄폐물 대신 바로 다가감
          this.cover = this.hunt && this.lostT > 2 ? null : this.findCover(this.lastKnown || eye);
          this.mode = this.cover ? 'run' : this.hunt && !this.seen ? 'advance' : 'open'; this.modeT = rand(3, 5); this.target = null;
        }
        if (this.mode === 'run') {
          wantAim = 0.3;
          this.run = true;
          if (this.moveTo(this.cover.p, SPEED.run, dt)) { this.mode = 'hide'; this.modeT = rand(...D.hide) * 0.6; }
        } else if (this.mode === 'hide') {
          wantCrouch = 1; wantAim = 0.2; this.faceYaw = yawToP;
          this.modeT -= dt;
          this.moveTo(this.cover.p, SPEED.walk, dt);
          if (this.modeT <= 0) {
            // 들켰는지(측면으로 돌아왔는지) 확인 → 새 엄폐물
            if (this.clearTo(V(me.x, me.y + 1.0, me.z), eye) && this.seen) this.mode = 'pick';
            else { this.mode = 'peek'; this.modeT = rand(...D.peek); this.peekMiss = 0; }
          }
        } else if (this.mode === 'peek') {
          const pk = this.cover.peek;
          wantCrouch = pk.crouch; this.faceYaw = yawToP;
          const there = this.moveTo(pk.p, SPEED.walk * 1.3, dt);
          wantAim = 1;
          if (there) this.fire(dt, dist);
          this.modeT -= dt;
          if (!this.seen) this.peekMiss += dt;
          if (this.modeT <= 0 || this.peekMiss > 1.4) {
            this.mode = this.peekMiss > 1.4 && this.lostT > 3 ? 'pick' : 'hide';
            this.modeT = rand(...D.hide); this.burst = 0;
          }
        } else if (this.mode === 'advance') {
          // 사냥: 막히지 않은 쪽으로 몇 m씩 다가감. 보이면 엄폐물을 다시 찾음
          wantAim = 0.5; this.run = dist > 14;
          if (!this.target) this.target = this.advancePoint(eye);
          if (!this.target) { this.mode = 'open'; this.modeT = rand(1.5, 3); }
          else if (this.moveTo(this.target, this.run ? SPEED.run : SPEED.walk * 1.4, dt)) { this.target = null; if (this.seen) this.mode = 'pick'; }
          if (this.seen && this.reactT <= 0 && Math.random() < dt * 0.7) { this.target = null; this.mode = 'pick'; }
        } else {
          // 엄폐물 없음/근접: 그 자리에서 (가끔 옆걸음)
          this.faceYaw = yawToP; wantAim = 1; wantCrouch = this.mode === 'open' ? 0.5 : 0;
          this.modeT -= dt;
          if (this.mode === 'open' && this.modeT <= 0) { this.mode = 'pick'; }
          this.fire(dt, dist);
        }
        break;
      }
      case 'search': {
        // 마지막으로 본 곳 쪽으로 걸어가며 둘러봄 (처음 자리에서 너무 멀면 거기까지만)
        this.searchT += dt; wantAim = 0.7;
        if (this.seen) {
          // 이미 교전했던 적은 바로, 아니면 조금 더 지켜보고 확신하면 교전
          this.aware += dt * this.gain(dist, D) * 1.6; this.faceYaw = yawToP; this.lookT = 0;
          if (this.hot || this.aware >= 1) { this.alert(eye, false); this.reactT = D.react * 0.5; }
          break;
        }
        if (!this.hot) this.aware = Math.max(0.35, this.aware - dt * 0.04);
        if (this.lookT > 0) {   // 소리 난 쪽을 잠깐 바라봄
          this.lookT -= dt; wantAim = 0.5;
          this.faceYaw = Math.atan2(-(this.lastKnown.x - me.x), -(this.lastKnown.z - me.z));
          break;
        }
        if (this.tac?.search(this, dt, eye)) break;
        const t = this.lastKnown.clone(), b = s.base;
        const off = V(t.x - b.x, 0, t.z - b.z); if (off.length() > this.leash()) { off.setLength(this.leash()); t.set(b.x + off.x, me.y, b.z + off.z); }
        t.y = me.y;
        const blocked = this.searchT < 0.05 && !this.clearTo(V(me.x, me.y + 0.6, me.z), V(t.x, t.y + 0.6, t.z), 0);
        if (blocked || this.searchT > 9) { this.state = 'return'; break; }
        if (this.moveTo(t, SPEED.walk, dt)) this.faceYaw = s.root.rotation.y + dt * 1.2;
        break;
      }
      case 'return': {
        wantAim = 0.3;
        if (this.seen) {
          this.aware += dt * this.gain(dist, D) * 1.3; this.faceYaw = yawToP;
          if (this.hot || this.aware >= 1) this.alert(eye, false);
          break;
        }
        this.aware = Math.max(0, this.aware - dt * 0.1);
        if (this.moveTo(s.base, SPEED.walk, dt)) { this.state = 'patrol'; this.aware = 0; this.hot = false; s.phase = 0; }
        break;
      }
    }
    if (s.stun > 0) { wantAim = 0; this.speed = 0; }
    this.crouch += (wantCrouch - this.crouch) * Math.min(1, dt * 6);
    this.aim += (wantAim - this.aim) * Math.min(1, dt * 5);
  }

  // 점사: 반응 시간이 지나고 플레이어가 보일 때만
  fire(dt, dist) {
    const D = diff();
    if (this.shotT > 0) this.shotT -= dt;
    if (this.restT > 0) { this.restT -= dt; return; }
    if (!this.seen || this.reactT > 0 || this.s.stun > 0 || this.s.disarmed || this.aim < 0.85 || this.w.player.dead) return;
    const G = this.s.handgun ? HANDGUN : this.gun;   // 급습: 권총 든 용의자 · 소총 피해
    if (this.burst <= 0) this.burst = Math.round(rand((G?.burst || D.burst)[0], (G?.burst || D.burst)[1] + 0.49));
    if (this.shotT > 0) return;
    this.shot(dist);
    this.burst--; this.shotT = (G?.gap || SHOT_GAP) * rand(0.9, 1.2);
    if (this.burst <= 0) this.restT = rand(...(G?.rest || D.rest));
  }

  shot(dist) {
    const w = this.w, D = diff(), p = w.player, me = this.s.root.position;
    const muzzle = this.mg ? this.mg.fire() : this.s.rifle.localToWorld((this.s.handgun ? HAND_MUZZLE : RIFLE_MUZZLE).clone());   // mg: 거치 기관총 (전장 진지)
    this.flash.position.copy(this.s.handgun ? HAND_MUZZLE : RIFLE_MUZZLE); this.flash.position.z -= 0.05;
    this.flash.visible = !this.mg; this.flash.material.rotation = Math.random() * 6.28; this.flashT = 0.05;
    // 명중 확률: 거리, 플레이어 움직임, 앉기, 막 발견했을 때(조준이 덜 됨)
    let acc = D.acc * clamp(1.25 - dist / 55, 0.35, 1.15);
    if (p.sprinting) acc *= 0.55; else if (p.moving > 1) acc *= 0.8;
    if (p.crouched) acc *= 0.8;
    acc *= 0.45 + 0.55 * this.settle;
    acc *= this.boost || 1;   // 웨이브가 오를수록 정확해짐
    if (this.s.flinch > 0.2) acc *= 0.4;
    if (this.s.down) acc *= 0.6;   // 다친 채로 앉아서 쏨
    const eye = w.camera.position;
    const hit = Math.random() < acc;
    let end, wall = false;
    if (hit) {
      end = eye.clone().add(V(rand(-0.15, 0.15), rand(-0.5, -0.1), rand(-0.15, 0.15)));
    } else {
      // 빗나감: 플레이어 옆을 스쳐서 뒤쪽 벽/바닥에 맞음
      const dir = eye.clone().sub(muzzle).normalize();
      const side = V(-dir.z, 0, dir.x).normalize();
      const miss = eye.clone().addScaledVector(side, rand(0.35, 1.1) * (Math.random() < 0.5 ? -1 : 1)).add(V(0, rand(-0.9, 0.5), 0));
      const d2 = miss.sub(muzzle).normalize();
      const h = w.physics.ray(muzzle, d2, 120, p.collider, PLAYER_QUERY);
      end = h ? V(h.point.x, h.point.y, h.point.z) : muzzle.clone().addScaledVector(d2, 120);
      if (h) { wall = true; w.effects.impact(h.point, h.normal); }
      // 가까이 스쳐 가는 총알 소리
      if (dist > 6 && Math.random() < 0.6) w.audio.whiz?.(this.pan());
    }
    w.effects.tracer(muzzle, end);
    w.audio.enemyShot?.(w.ear ? me.distanceTo(w.ear.position) : dist, this.pan());
    this.s.onFire?.(end, hit, wall);
    if (hit) w.onPlayerHit(((this.s.handgun ? HANDGUN : this.gun)?.dmg ?? D.dmg) * rand(0.85, 1.15), this.s.root.position, null, this.s.handgun ? 'pistol' : 'rifle');
  }
  // 소리 좌우 위치 (-1 왼쪽 ~ 1 오른쪽)
  pan() {
    const c = this.w.ear || this.w.camera, p = this.s.root.position;
    const e = c.matrixWorld.elements, right = V(e[0], 0, e[2]).normalize();
    const d = V(p.x - c.position.x, 0, p.z - c.position.z).normalize();
    return clamp(d.dot(right), -1, 1) * 0.8;
  }
}
