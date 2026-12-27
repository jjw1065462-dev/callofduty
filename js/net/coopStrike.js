// 멀티 M2: 강습 작전 ② 좀비 협동
//   방장 기기가 좀비를 모두 계산 (출현 · 판단 · 공격 판정) → 참가자에게 10Hz 상태(이진 묶음)를 보냄
//   참가자 화면의 좀비 = 꼭두각시: 받은 상태를 150ms 뒤 시점으로 보간해서 그리고, 맞히면 피 · 움찔만 바로 보이고 피해는 방장에게 보냄
//   죽음 · 손 터짐 · 잔해 던지기는 방장이 사건으로 알림 (처치 공로 = 마지막으로 맞힌 사람)
//   좀비가 참가자를 때리면 방장이 그 사람에게 피해 사건을 보냄
//   목표 · 증원 · 탈출 사건은 strike.applyNet 에서 처리
import * as THREE from 'three';
import { KINDS, VAR_OF, NET_MODE, NET_ALT } from '../enemies/zombies.js';
import { BRACE, PART_IDS } from '../enemies/boss.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const I16 = (v) => Math.max(-32768, Math.min(32767, Math.round(v)));
const REC = 13;   // 좀비 하나: 번호 u16 · 종류+변종 u8 · x z (int16 ×20) y (int16 ×50) · 방향 u8 · 동작 u8 · 속도 u8 · 상태 비트 u8
const ZONES = ['body', 'head', 'limb', 'weak', 'plate'];
const r2 = (x) => Math.round(x * 100) / 100;

function b64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); }
function unb64(str) { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }

export class CoopStrike {
  // o: { net(), strike, zombies, player, onHurt(dmg, from, kind), onKillCredit(z, head), onGo(x, z), onReady(), onSync(m) }
  constructor(o) { this.o = o; this.on = false; this.byNid = new Map(); this.hitQ = new Map(); this.deadN = new Set(); this.mute = false; }
  get net() { return this.o.net(); }
  get host() { return this.on && this.role === 'host'; }
  get guest() { return this.on && this.role === 'guest'; }
  begin(op) {
    const net = this.net, { zombies, strike } = this.o;
    this.on = true; this.role = net.role; this.slot = net.slot; this.op = op;
    this.byNid.clear(); this.hitQ.clear(); this.deadN.clear();
    this.snapT = 0; this.flushT = 0; this.noiseT = 0; this.staleT = 0; this.off = null; this._plT = -1; this.go = null; this.rdy = new Set(); this.sent = { snaps: 0, bytes: 0 };
    zombies.cs = this; strike.cs = this; zombies.netT = 0;
  }
  end() {
    if (!this.on) return;
    this.on = false; this.o.zombies.cs = null; this.o.strike.cs = null; this.byNid.clear(); this.hitQ.clear();
  }
  send(m, to) { if (this.on) this.net?.send(m, to); }

  // ───── 플레이어 목록 (나 + 동료의 마지막 상태) ─────
  players() {
    const now = performance.now();
    if (this._plT === now && this._pl) return this._pl;
    const { player } = this.o, me = player.position(), L = [{ slot: this.slot, me: true, p: V(me.x, player.feetY(), me.z), dead: !!player.dead }];
    const net = this.net;
    if (net) for (const r of net.roster) {
      if (r.slot === this.slot) continue;
      const b = net.remote.get(r.slot), e = b?.[b.length - 1]; if (!e || now - e.t > 4000) continue;
      const s = e.s; L.push({ slot: r.slot, p: V(s.p[0], s.p[1], s.p[2]), dead: !!s.dead, drop: !!s.drop, boarded: !!s.board });
    }
    this._plT = now; this._pl = L;
    return L;
  }
  anyAlive() { return this.players().some(q => !q.dead); }
  othersAlive() { return this.players().some(q => !q.me && !q.dead); }
  anyDead() { return this.players().some(q => !q.me && q.dead); }
  anyNear(p, r) { return this.players().some(q => !q.dead && Math.hypot(q.p.x - p.x, q.p.z - p.z) < r); }
  nearD(x, z) { let d = Infinity; for (const q of this.players()) if (!q.dead) d = Math.min(d, Math.hypot(q.p.x - x, q.p.z - z)); return d; }
  // 적 출현 기준점: from 이 있으면 거기서 가장 가까운 플레이어, 없으면 살아 있는 플레이어 중 아무나
  focus(from) {
    const L = this.players().filter(q => !q.dead && !q.drop); if (!L.length) return null;
    const q = from ? L.reduce((a, b) => Math.hypot(a.p.x - from.x, a.p.z - from.z) <= Math.hypot(b.p.x - from.x, b.p.z - from.z) ? a : b) : L[Math.floor(Math.random() * L.length)];
    return V(q.p.x, q.p.y + 1.6, q.p.z);
  }

  // ───── 매 프레임 ─────
  tick(dt) {
    if (!this.on || !this.net?.active) return;
    if (this.host) {
      if ((this.snapT -= dt) <= 0) { this.snapT = 0.1; this.snap(); }
    } else {
      const now = performance.now();
      if (this.off != null) this.off += dt * 4;   // 시계 차이: 가장 작은 지연을 기준으로, 천천히 다시 잼
      this.o.zombies.netT = now - 150;
      if ((this.flushT -= dt) <= 0) { this.flushT = 0.05; this.flushHits(); }
      if ((this.staleT -= dt) <= 0) {   // 1.5초 넘게 소식 없는 꼭두각시는 치움 (방장이 거둔 좀비)
        this.staleT = 0.5;
        for (const [nid, z] of this.byNid) if (z.nid !== nid || (!z.alive && !z.root.visible)) this.byNid.delete(nid); else if (z.alive && now - (z.seenT || 0) > 1500) { z.release(); this.byNid.delete(nid); }
      }
    }
  }

  // ───── 방장: 좀비 상태 묶음 ─────
  snap() {
    const L = this.o.zombies.list.filter(z => z.alive && z.root.visible && !z.puppet), n = Math.min(L.length, 600);
    const buf = new ArrayBuffer(6 + n * REC), dv = new DataView(buf);
    dv.setUint32(0, Math.round(performance.now()) >>> 0); dv.setUint16(4, n);
    let o = 6;
    for (let i = 0; i < n; i++) {
      const z = L[i], P = z.root.position, vl = VAR_OF[z.kind] || [];
      dv.setUint16(o, z.nid); o += 2;
      dv.setUint8(o++, Math.max(0, KINDS.indexOf(z.kind)) | ((z.variant ? vl.indexOf(z.variant) + 1 : 0) << 4));   // 아래 4칸 종류(최대 16) · 위 4칸 변종
      dv.setInt16(o, I16(P.x * 20)); dv.setInt16(o + 2, I16(P.y * 50)); dv.setInt16(o + 4, I16(P.z * 20)); o += 6;
      dv.setUint8(o++, Math.round((((z.yaw % TAU) + TAU) % TAU) / TAU * 256) & 255);
      let m = z.dormant ? 5 : NET_MODE.indexOf(z.mode); if (z.mode === 'charge' && z.modeT < (z.D.boss ? BRACE : 0.6)) m = 6; if (m < 0) m = 0;
      dv.setUint8(o++, m | (Math.max(0, NET_ALT.indexOf(z.alt || '')) << 4));
      dv.setUint8(o++, Math.min(255, Math.round((z.curV || 0) * (z.D.boss ? 10 : 20))));
      dv.setUint8(o++, (z.lost?.[1] ? 1 : 0) | (z.lost?.[-1] ? 2 : 0) | (z.burnT > 0 ? 4 : 0));
    }
    const b = b64(buf);
    this.net.sendState({ t: 'z', b });
    this.sent.snaps++; this.sent.bytes += b.length;
  }
  // ───── 참가자: 받은 묶음 → 꼭두각시 ─────
  onZs(m) {
    if (!this.guest) return;
    const { zombies } = this.o;
    let dv; try { dv = new DataView(unb64(m.b)); } catch (e) { return; }
    const ts = dv.getUint32(0), n = dv.getUint16(4), now = performance.now(), lag = now - ts;
    if (this.off == null || lag < this.off) this.off = lag;
    const t = ts + this.off;
    let o = 6;
    for (let i = 0; i < n; i++) {
      const nid = dv.getUint16(o), kv = dv.getUint8(o + 2);
      const x = dv.getInt16(o + 3) / 20, y = dv.getInt16(o + 5) / 50, zz = dv.getInt16(o + 7) / 20;
      const yaw = dv.getUint8(o + 9) / 256 * TAU, mm = dv.getUint8(o + 10), v = dv.getUint8(o + 11) / 20, fl = dv.getUint8(o + 12);
      o += REC;
      let z = this.byNid.get(nid);
      if (z && (z.nid !== nid || (!z.alive && !z.root.visible))) { this.byNid.delete(nid); z = null; }
      if (!z) {
        if (this.deadN.has(nid)) continue;
        const kind = KINDS[kv & 15], vi = kv >> 4; if (!kind || !zombies.ready(kind)) continue;
        z = zombies.spawn(kind, V(x, y, zz), yaw, { nid, variant: vi ? (VAR_OF[kind] || [])[vi - 1] || null : null });
        if (!z) continue;
        z.puppet = true; z.nb = []; this.byNid.set(nid, z);
      }
      if (!z.alive) continue;
      if (z.D.boss) z.vk = 2;
      const B = z.nb; if (B.length && t <= B[B.length - 1].t) continue;   // 순서가 뒤바뀐 묶음은 버림
      B.push({ t, x, y, z: zz, yaw, v: v * (z.vk || 1), m: mm & 15, a: mm >> 4 }); z.seenT = now;
      if (z.kind === 'giga') for (const sd of [1, -1]) if ((fl & (sd > 0 ? 1 : 2)) && !z.lost[sd]) z.burstHand(sd);
    }
  }

  // ───── 참가자: 꼭두각시를 맞힘 → 모아서 방장에게 (0.05초마다, 같은 좀비 · 부위는 피해를 합침) ─────
  puppetHit(z, dmg, info, zone, part = 0) {
    if (this.mute || !(dmg > 0)) return;
    const fl = (info.blast ? 1 : 0) | (info.burn ? 2 : 0) | (info.melee ? 4 : 0) | ((info.gun ?? (z.D.boss ? info.blast ? 2 : info.melee ? 1 : 0 : 0)) & 3) << 3 | (info.one ? 32 : 0), key = `${z.nid},${zone},${fl},${part}`;   // 8 · 16: 장갑 관통(0~3) · 32: 직격 (보스 부위 하나에만)
    let h = this.hitQ.get(key);
    if (!h) this.hitQ.set(key, h = { nid: z.nid, zone, fl, dmg: 0, k: 0, st: 0, arm: 0, dir: null, pt: null });
    h.dmg += dmg; h.k = Math.max(h.k, info.k || 0); h.st = Math.max(h.st, info.stagger ?? 1); h.arm = part || info.proxy?.userData?.arm || h.arm;
    if (info.dir) h.dir = [r2(info.dir.x), r2(info.dir.z)];
    if (z.D.boss && info.blast?.x != null) h.pt = [r2(info.blast.x), r2(info.blast.y), r2(info.blast.z)];   // 보스: 터진 자리로 부위를 가림
    else if (info.point) h.pt = [r2(info.point.x), r2(info.point.y), r2(info.point.z)];
  }
  flushHits() {
    if (!this.hitQ.size) return;
    const h = [...this.hitQ.values()].map(q => [q.nid, Math.round(q.dmg * 10) / 10, ZONES.indexOf(q.zone), q.fl, r2(q.k), r2(q.st), q.arm, q.dir, q.pt]);
    this.hitQ.clear();
    this.send({ k: 'zh', h }, 0);
  }
  // 방장: 참가자의 명중 적용
  applyHits(m) {
    const Z = this.o.zombies.list;
    for (const [nid, dmg, zi, fl, k, st, arm, dir, pt] of m.h || []) {
      const z = Z.find(q => q.nid === nid && q.alive && !q.puppet); if (!z) continue;
      const zone = ZONES[zi] || 'body', point = pt ? V(pt[0], pt[1], pt[2]) : null;
      const info = { zone, k, stagger: st, dir: dir ? V(dir[0], 0, dir[1]) : null, point, blast: fl & 1 ? (point || z.root.position.clone()) : null, burn: !!(fl & 2), melee: !!(fl & 4), gun: fl >> 3 & 3, one: !!(fl & 32), bpart: arm >= 10 ? PART_IDS[arm - 10] : null, proxy: arm && arm < 10 ? { userData: { zone, arm } } : null };
      z.killBy = m.from; z.hit(dmg, info); z.killBy = 0;
    }
  }
  // 방장: 좀비 사건
  zDie(z, plan, hb) {
    if (!this.host || z.puppet) return;
    const H = z.lastHit || {}, d = z.lastDir;
    this.send({ k: 'zd', id: z.nid, pl: plan, hb: hb ? 1 : 0, by: z.killBy || 0, zn: H.zone || 'body', bu: H.burn ? 1 : 0, bl: H.blast ? 1 : 0, d: d ? [r2(d.x), r2(d.z)] : null });
  }
  zHand(z, sd) { if (this.host) this.send({ k: 'zg', id: z.nid, sd }); }
  zRock(z, p) { if (this.host) this.send({ k: 'zr', id: z.nid, sd: z.throwSide, p: [r2(p.x), r2(p.y), r2(p.z)] }); }
  zSlime(p, r) { if (this.host) this.send({ k: 'zsl', p: [r2(p.x), r2(p.y), r2(p.z)], r: r2(r) }); }
  hurtRemote(slot, dmg, from, kind) { if (this.host) this.send({ k: 'hurt', d: Math.round(dmg * 10) / 10, f: [r2(from.x), r2(from.y), r2(from.z)], kd: kind || '' }, slot); }
  // 참가자의 총소리 · 폭발: 방장 쪽 잠든 좀비를 깨움 (0.4초에 한 번)
  noise(p, r) {
    if (!this.guest) return;
    const now = performance.now(); if (now - this.noiseT < 400) return; this.noiseT = now;
    this.send({ k: 'nz', p: [r2(p.x), r2(p.y), r2(p.z)], r }, 0);
  }

  // ───── 받은 사건 ─────
  onMsg(m) {
    if (!this.on) { if (m.k === 'go' || m.k === 'sync') this.o.onEarly?.(m); return; }
    const { zombies, strike } = this.o;
    switch (m.k) {
      case 'zh': if (this.host) this.applyHits(m); return;
      case 'nz': if (this.host) zombies.noise(V(m.p[0], m.p[1], m.p[2]), m.r); return;
      case 'zd': {
        if (!this.guest) return;
        this.deadN.add(m.id); if (this.deadN.size > 3000) this.deadN.clear();
        const z = this.byNid.get(m.id);
        if (z && z.alive && z.nid === m.id) {
          z.lastHit = { zone: m.zn, burn: !!m.bu, blast: !!m.bl, dmg: 100 };
          if (m.d) (z.lastDir ||= V()).set(m.d[0], 0, m.d[1]);
          z.dieFx(m.pl, !!m.hb);
        }
        if (m.by === this.slot) this.o.onKillCredit?.(z, m.zn === 'head');
        return;
      }
      case 'zg': { const z = this.byNid.get(m.id); if (this.guest && z?.alive && !z.lost[m.sd]) z.burstHand(m.sd); return; }
      case 'zr': {
        const z = this.byNid.get(m.id); if (!this.guest || !z?.alive) return;
        z.throwSide = m.sd; const R = zombies.makeRock(z); zombies.throwRock(R, z, V(m.p[0], m.p[1], m.p[2]));
        return;
      }
      case 'zsl': if (this.guest) zombies.addSlime(V(m.p[0], m.p[1], m.p[2]), m.r); return;
      case 'hurt': this.o.onHurt?.(m.d, V(m.f[0], m.f[1], m.f[2]), m.kd || undefined); return;
      case 'go': this.go = [m.x, m.z]; this.o.onGo?.(m.x, m.z); return;
      case 'rdy': if (this.host) { if (m.on) this.rdy.add(m.from); else this.rdy.delete(m.from); this.o.onReady?.(); } return;   // 참가자: 출격 준비 완료
      case 'hello2': if (this.host) this.o.onHello?.(m.from); return;
      case 'sync': if (this.guest) this.o.onSync?.(m); return;
      default: strike.applyNet(m);
    }
  }
}

// 같은 seed → 같은 난수: 방장과 참가자가 강습 배치(목표 · 거점 · 관심 지점)를 똑같이 만듦 (strike.js 자체 난수만 바꿈)
export { withSeed } from '../modes/strike.js';
