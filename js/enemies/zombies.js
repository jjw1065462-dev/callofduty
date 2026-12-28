// 좀비 (게임용): 뼈대 붙은 모델(zombieRig.js) + 피격 판정 + 쫓아오는 AI + 종류별 공격
//   병사(Soldier)와 같은 모양으로 총·폭발·불·칼·조준 보조가 그대로 씀: alive, root, hitMeshes, chest(), head(), hit(), stun, burnT, held, ragdoll
//   종류: 아머(튼튼한 워커) · 워리어(하이와 브루저 사이) · 대시(짧은 돌진 + 가끔 점액 장판)
//   종류: 워커(무리) · 헌터(네 발 질주 + 도약) · 브루저(내려찍기) · 차저(돌진, 앞 뼈 방패) · 기가(쓸기 · 발 구르기)
import * as THREE from 'three';
import { RiggedZombie, loadRigged } from './zombieRig.js';
import { bodyMaterial, variantEyeMaterial } from './zombieMesh.js';
import { reaction, blastPower } from './stagger.js';
import { Ragdoll, RagBind } from './ragdoll.js';
import { PLAYER_QUERY } from '../physics.js';
import { LITE } from '../settings.js';
import { lazyHit } from './proxy.js';
import { PLATE_MUL } from '../weapons/config.js';
import { plateProxies, bossSpawn, bossHit, bossHitFx, bossUpdate, bossPuppet, bossTick, bossClear, partOf, BRACE, PART_IDS } from './boss.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _v = V(), _w = V(), _c = V(), _r = V(), DOWN = { x: 0, y: -1, z: 0 }, UPV = V(0, 1, 0), _m3 = new THREE.Matrix3();
const RAG_MAX = LITE ? 4 : 12, RAG_D = LITE ? 25 : 45;   // 동시에 물리로 쓰러지는 좀비 수 · 거리(m)

// 종류별 값 (거리 m · 속도 m/s · 피해). r: 몸 반지름(서로 밀어내기·벽), reach: 공격 거리
export const ZDEF = {
  walker: { name: '워커', hp: 42, speed: [0.75, 1.4], r: 0.35, reach: 1.25, dmg: 16, hitAt: 0.62, atkT: 1.45, cd: 1.2, headKill: true, corpse: 9, groan: [150, 70], turn: 3 },
  hunter: { name: '헌터 워커', hp: 36, speed: [5.0, 6.4], r: 0.4, reach: 1.5, dmg: 14, hitAt: 0.8, atkT: 1.25, cd: 1.0, headKill: true, leap: [3.5, 9], corpse: 9, groan: [260, 120], turn: 7 },
  high: { name: '하이 워커', hp: 180, speed: [3.0, 3.6], r: 0.5, reach: 2.1, dmg: 26, hitAt: 0.55, atkT: 1.2, cd: 1.0, corpse: 11, groan: [115, 55], turn: 4.5 },
  bruiser: { name: '브루저 워커', hp: 750, speed: [1.7, 2.05], r: 0.85, reach: 3.0, dmg: 42, aoe: 3.4, hitAt: 0.72, atkT: 1.6, cd: 1.8, blastMul: 1.4, corpse: 14, groan: [90, 40], turn: 1.8, shake: 0.5 },
  charger: { name: '차저 워커', hp: 2000, speed: [2.4, 2.7], r: 2.0, reach: 5.2, dmg: 38, aoe: 5, hitAt: 0.62, atkT: 1.4, cd: 2, charge: 13, chargeDmg: 70, blastMul: 1.5, corpse: 18, groan: [60, 28], turn: 1.4, shake: 0.8 },
  giga: { name: '기가 워커', hp: 7200, armHp: 1100, speed: [2.0, 2.3], r: 3.2, reach: 10.5, dmg: 60, aoe: 7, hitAt: 0.92, atkT: 2.2, cd: 2.4, blastMul: 1.6, corpse: 25, groan: [42, 22], turn: 0.7, shake: 1.2, noWalls: true },
  // (v0.46) 새 종류는 맨 뒤에: 멀티에서 주고받는 번호가 순서대로라 앞의 번호를 바꾸지 않게
  armor: { name: '아머 워커', hp: 95, speed: [0.8, 1.45], r: 0.38, reach: 1.25, dmg: 18, hitAt: 0.62, atkT: 1.45, cd: 1.2, helmet: 0.7, corpse: 9, groan: [140, 65], turn: 3 },
  warrior: { name: '워리어 워커', hp: 400, speed: [2.2, 2.7], r: 0.62, reach: 2.4, dmg: 28, hitAt: 0.6, atkT: 1.3, cd: 1.3, blastMul: 1.2, corpse: 12, groan: [100, 48], turn: 3 },
  dash: { name: '대시 워커', hp: 130, speed: [1.6, 2.0], r: 0.5, reach: 2.0, dmg: 16, hitAt: 0.5, atkT: 1.15, cd: 1.3, charge: 7.2, chargeDmg: 24, chargeD: [5, 17], chargeT: 2.4, slime: [16, 30], corpse: 11, groan: [130, 60], turn: 3.4 },
  // (v0.63) 보스: 체력은 기가의 3배 · 부위마다 뼈 장갑이 따로 (boss.js)
  citadel: { name: '시타델 워커', boss: true, hp: 21600, speed: [2.5, 2.7], r: 4.2, reach: 13, dmg: 70, chargeDmg: 95, hitAt: 1.2, atkT: 2.6, cd: 2.2, corpse: 70, groan: [34, 17], turn: 0.85, shake: 1.5, noWalls: true },
};
export const KINDS = Object.keys(ZDEF);
// 개체마다 피부 톤 (꼭짓점 색에 곱함)
// 드문 변종: 약 7% (종류별로 어울리는 것만) — 창백 · 탄화 · 독성 · 피범벅 · 익사체
const VAR_P = 0.07;
// 멀티(M2): 좀비 상태를 주고받을 때 쓰는 번호
export const NET_MODE = ['chase', 'attack', 'charge', 'guard', 'stun', 'dormant', 'wind', 'dead'];
export const NET_ALT = ['', 'stomp', 'throwL', 'throwR', 'slam', 'sweep', 'roar', 'rise', 'kneel'];
export const VAR_OF = { armor: ['pale', 'charred', 'toxic', 'blood'], warrior: ['pale', 'charred', 'toxic', 'blood'], dash: ['charred', 'blood', 'pale'], walker: ['pale', 'charred', 'toxic', 'blood', 'drowned'], hunter: ['pale', 'charred', 'toxic', 'blood'], high: ['pale', 'charred', 'toxic', 'blood'], bruiser: ['charred', 'toxic', 'blood', 'pale'], charger: ['charred', 'toxic', 'pale'], giga: ['charred', 'toxic'] };
const TINTS = [[1, 1, 1], [0.9, 0.95, 1.05], [1.08, 1.0, 0.88], [0.82, 0.85, 0.85], [1.02, 0.9, 0.9], [0.95, 1.02, 0.92]];
const HITMAT = new THREE.MeshBasicMaterial({ visible: false }), _sq = new THREE.Quaternion();
// 점액 장판 그림: 가장자리가 들쭉날쭉한 누런 녹색 웅덩이 + 방울 + 핏줄 (한 번 그려 함께 씀)
let SLIME = null;
function slimeMat() {
  if (SLIME) return SLIME;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), r = (a, b) => a + Math.random() * (b - a);
  const blob = (cx, cy, R, w, col) => { const ph = [r(0, 6), r(0, 6), r(0, 6)]; x.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.283, k = R * (1 + w * (0.5 * Math.sin(a * 3 + ph[0]) + 0.35 * Math.sin(a * 5 + ph[1]) + 0.3 * Math.sin(a * 9 + ph[2]))); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * k, cy + Math.sin(a) * k); } x.closePath(); x.fillStyle = col; x.fill(); };
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r(-0.3, 0.3), d = r(92, 112); blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r(3, 9), 0.2, 'rgba(92,102,24,.9)'); }   // 튄 방울
  blob(128, 128, 98, 0.16, 'rgba(58,62,14,.95)'); blob(128, 128, 92, 0.16, 'rgba(88,102,26,.88)'); blob(124, 131, 70, 0.25, 'rgba(104,120,34,.8)');
  for (let i = 0; i < 26; i++) { const a = r(0, 6.28), d = r(0, 74), R = r(2, 10); blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, R, 0.12, Math.random() < 0.5 ? 'rgba(76,80,18,.6)' : 'rgba(168,176,72,.55)'); }
  x.lineWidth = 1.4; for (let i = 0; i < 10; i++) { x.strokeStyle = `rgba(96,24,14,${r(0.2, 0.5)})`; x.beginPath(); let a = r(0, 6.28), px = 128 + Math.cos(a) * 20, py = 128 + Math.sin(a) * 20; x.moveTo(px, py); for (let k = 0; k < 7; k++) { a += r(-0.5, 0.5); px += Math.cos(a) * 9; py += Math.sin(a) * 9; x.lineTo(px, py); } x.stroke(); }
  // 높낮이 그림: 물결 · 방울이 볼록해 빛이 번들거림
  const bv = document.createElement('canvas'); bv.width = bv.height = N; const y = bv.getContext('2d'); y.fillStyle = '#404040'; y.fillRect(0, 0, N, N);
  const bump = (cx, cy, R, v) => { const g = y.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, `rgba(255,255,255,${v})`); g.addColorStop(0.7, `rgba(200,200,200,${v * 0.6})`); g.addColorStop(1, 'rgba(120,120,120,0)'); y.fillStyle = g; y.fillRect(cx - R, cy - R, R * 2, R * 2); };
  bump(128, 128, 118, 0.5); for (let i = 0; i < 60; i++) { const a = r(0, 6.28), d = r(0, 88); bump(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r(5, 22), r(0.15, 0.5)); }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return (SLIME = new THREE.MeshStandardMaterial({ map, bumpMap: new THREE.CanvasTexture(bv), bumpScale: 5, color: 0x8f9a72, transparent: true, roughness: 0.1, metalness: 0.1, emissive: 0x1a2206, emissiveIntensity: 0.25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
}

// ───── 피격 판정 모양: 뼈마다 캡슐(정점이 그 뼈에 붙은 거리로 굵기), 머리는 공 + 종류별 약점·장갑 ─────
const ZONE = { head: 'head', neck: 'body', hips: 'body', spine: 'body', chest: 'body' };
const SPECIAL = {   // 사람 단위 (× 크기). bone 생략 = 가장 가까운 뼈
  bruiser: [{ zone: 'weak', p: [0.0, 1.38, -0.18], r: 0.17 }],
  dash: [{ zone: 'weak', p: [0, 1.24, -0.1], r: 0.15 }],   // 등의 점액 주머니
  charger: [{ zone: 'weak', p: [0, 1.34, -0.47], r: 0.3 }, { zone: 'plate', p: [0, 1.2, 0.7], r: 0.36 }, { zone: 'plate', p: [0.34, 1.33, 0.52], r: 0.26 }, { zone: 'plate', p: [-0.34, 1.33, 0.52], r: 0.26 }, { zone: 'plate', p: [0, 1.47, 0.45], r: 0.3 }],
  giga: [{ zone: 'weak', p: [0, 1.31, 0.25], r: 0.12, bone: 'chest' }],
  citadel: [{ zone: 'weak', p: [0, 1.13, 0.27], r: 0.15, bone: 'chest', part: 'chest' }, { zone: 'weak', p: [0.05, 1.37, -0.32], r: 0.17, bone: 'chest', part: 'back' }, { zone: 'weak', p: [-0.08, 1.24, -0.34], r: 0.14, bone: 'chest', part: 'back' }],   // 가슴 핵 · 등 종양
};
function segInfo(a, b, p) {
  const ab = _w.copy(b).sub(a), l2 = ab.lengthSq() || 1, t = clamp(_c.copy(p).sub(a).dot(ab) / l2, 0, 1);
  return _c.copy(a).addScaledVector(ab, t).distanceTo(p);
}
function proxySpec(Z, geo) {
  const bones = Z.rig.bones, idx = {}, bf = {};
  bones.forEach((b, i) => { idx[b.name] = i; bf[b.name] = { from: V(...b.from), to: V(...b.to) }; });
  const D = bones.map(() => []), pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, p = V();
  for (let i = 0; i < pos.count; i += 2) {
    let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
    const b = bones[bi]; p.fromBufferAttribute(pos, i);
    D[bi].push(segInfo(bf[b.name].from, bf[b.name].to, p));
  }
  const pct = (a, q) => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[Math.floor((a.length - 1) * q)]; };
  const out = [], s = Z.scale;
  for (const b of bones) {
    if (b.name === 'jaw') continue;
    const d = D[idx[b.name]]; if (d.length < 8) continue;
    const A = bf[b.name].from, B = bf[b.name].to, len = A.distanceTo(B), mid = A.clone().lerp(B, 0.5);
    const zone = ZONE[b.name] || 'limb';
    if (b.name === 'head') { const r = pct(d, 0.8) + len * 0.15; out.push({ bone: 'head', zone, geo: new THREE.SphereGeometry(r, 8, 6), local: mid.clone().sub(A), q: new THREE.Quaternion() }); continue; }
    const r = clamp(pct(d, b.name === 'chest' || b.name === 'spine' || b.name === 'hips' ? 0.75 : 0.7), 0.03 * s, 0.4 * s);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize());
    out.push({ bone: b.name, zone, geo: new THREE.CapsuleGeometry(r, Math.max(0.01, len - r * 0.6), 2, 6), local: mid.clone().sub(A), q });
  }
  for (const S of SPECIAL[Z.id] || []) {
    const P = V(...S.p).multiplyScalar(s), bn = S.bone || nearest(bones, bf, P);
    out.push({ bone: bn, zone: S.zone, geo: new THREE.SphereGeometry(S.r * s, 8, 6), local: P.sub(bf[bn].from), q: new THREE.Quaternion(), first: true, part: S.part });
  }
  if (Z.armor) out.push(...plateProxies(Z.armor, bf));
  return out;
}
function nearest(bones, bf, p) {
  let best = 'chest', bd = Infinity;
  for (const b of bones) { if (b.name === 'jaw') continue; const d = segInfo(bf[b.name].from, bf[b.name].to, p); if (d < bd) { bd = d; best = b.name; } }
  return best;
}

// ───── 한 마리 ─────
export class Zombie {
  constructor(M, kind, Z, spec) {
    this.M = M; this.kind = kind; this.D = ZDEF[kind];
    this.rig = new RiggedZombie(Z); this.root = this.rig.root; this.root.visible = false; this.root.userData.aoWhole = true;
    this.body = this.rig.meshes[0];
    if (LITE && Z.scale < 1.5) this.body.castShadow = false;   // 아이패드판: 사람 크기 무리는 그림자 없이
    this.hitMeshes = [];
    for (const P of spec) {
      const m = new THREE.Mesh(P.geo, HITMAT); m.position.copy(P.local); m.quaternion.copy(P.q);
      m.userData.dummy = this; m.userData.zone = P.zone; m.userData.bone = P.bone; m.userData.part = P.part; m.name = 'hit'; m.layers.set(31);
      const ab = /^(uarm|farm|hand)([LR])$/.exec(P.bone); if (ab) m.userData.arm = ab[2] === 'L' ? 1 : -1;
      this.rig.bone[P.bone].add(m); this.hitMeshes.push(lazyHit(m));
    }
    this.alive = false; this.held = false; this.ragdoll = null; this.stun = 0; this.burnT = 0;
    this.brain = { on: true, state: 'combat', aware: 1, lostT: 0 };   // 칼: '눈치 못 챔' 즉사 판정 막기
    this.s = Z.scale; this.isZombie = true;
  }
  spawn(pos, yaw, opt = {}) {
    const D = this.D;
    const hm = this.M?.hpMul || 1, big0 = this.s > 1.5;
    this.alive = true; this.baked = false; this.hp = D.hp * (big0 ? hm : 1 + (hm - 1) * 0.3); this.dormant = false; this.still = 0; this.root.visible = true;   // 사람 크기는 난이도 체력 배율을 조금만
    this.deadT = 0; this.stun = 0; this.burnT = 0; this.wpT = 0;
    const big = this.s > 1.5;
    const sc = big ? rnd(0.97, 1.04) : this.kind === 'walker' || this.kind === 'armor' ? rnd(1.04, 1.2) : this.kind === 'high' ? rnd(0.96, 1.06) : rnd(0.98, 1.12),   // v0.17: 워커를 플레이어보다 조금 크게
      mir = !big && Math.random() < 0.5 ? -1 : 1;   // 사람 크기는 좌우를 뒤집어 절뚝이는 다리·뻗는 팔이 바뀜
    this.root.scale.set(sc * mir, sc, sc); this.sc = sc;
    const vl = VAR_OF[this.kind] || [], vr = opt.variant !== undefined ? opt.variant : Math.random() < VAR_P && vl.length ? vl[(Math.random() * vl.length) | 0] : null;
    this.variant = vr;
    this.body.material = bodyMaterial(TINTS[(Math.random() * TINTS.length) | 0], vr);
    const em = vr ? variantEyeMaterial(vr) : this.rig.eyeBase; for (const e of this.rig.eyes || []) e.material = em;
    this.root.position.copy(pos); this.yaw = yaw; this.goalYaw = yaw; this.root.rotation.set(0, yaw, 0);
    this.gy = pos.y; this.vy = 0;
    this.speed = rnd(D.speed[0], D.speed[1]); this.curV = 0; this.side = Math.random() < 0.5 ? -1 : 1;
    this.mode = 'chase'; this.modeT = 0; this.atkCd = rnd(0.5, 1.5); this.leapCd = rnd(1, 3); this.chargeCd = D.slime ? rnd(1, 5) : rnd(4, 8); this.slimeT = D.slime ? rnd(D.slime[0] * 0.5, D.slime[1]) : 0;
    this.rayT = 0; this.groundT = 0; this.groanT = rnd(1, 8); this.staggerT = 0; this.hitDone = false; this.alt = ''; this.stepPh = 0;
    this.rig.play('walk'); this.rig.hitT = 9;
    this.puppet = false; this.nb = null; this.netM = 0; this.netA = 0; this.tp = null; this.tslot = -1; this.tgtT = 0; this.killBy = 0; this.hb = false;
    // 타기 · 피 · 쓰러짐 · 기가 상태
    this.charE = 0; this.charS = 0; this.lastDir = null; this.lastHit = null; this.impactDone = false; this.bleedT = 0; this.rigAcc = 0; this.rigN = 0;
    for (const b of ['head', 'handL', 'handR']) this.rig.bone[b].scale.setScalar(1);
    for (const e of this.rig.eyes || []) e.visible = true;
    this.armHp = { 1: (D.armHp || 0) * hm, [-1]: (D.armHp || 0) * hm }; this.lost = { 1: false, [-1]: false }; this.stumpT = { 1: 0, [-1]: 0 };
    this.dmgRate = 0; this.coreRate = 0; this.guardCd = rnd(2, 4); this.throwCd = rnd(7, 11); this.rock = null; this.thrown = false;
    for (const h of this.hitMeshes) h.layers.set(0);
    if (D.boss) bossSpawn(this, opt);
    this.root.updateMatrixWorld(true);
  }
  release() { this.dropRag(); this.alive = false; this.root.visible = false; for (const h of this.hitMeshes) h.layers.set(31); this.M.burnOff?.(this); }
  fwd(out = _v) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  forward() { return V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  chest(out) { return this.rig.bone.chest.getWorldPosition(out); }
  head(out) { return this.rig.bone.head.getWorldPosition(out); }
  // 폭발: 발 ~ 가슴 사이에서 가장 가까운 점 (큰 좀비는 가슴이 높아서), 몸 굵기만큼 빼서 거리
  blastPoint(pos, out) {
    const a = this.root.position, top = this.chest(_w);
    const t = clamp((pos.y - a.y) / Math.max(0.1, top.y - a.y), 0, 1);
    out.copy(a).lerp(top, t);
    return Math.max(0, out.distanceTo(pos) - this.D.r * 0.7 * this.sc);
  }
  blast() {}   // 쓰러진 좀비는 폭발에 밀리지 않음

  hit(dmg, info = {}) {
    if (!this.alive) return false;
    if (this.puppet) return this.puppetHit(dmg, info);
    if (this.D.boss) return bossHit(this, dmg, info);
    if (this.still !== 1) this.still = this.dormant = false;   // still (훈련소): 1 우리에 갇힘 · 2 맞을 때까지 가만히
    const D = this.D, zone = info.zone || info.proxy?.userData.zone || 'body';
    let mul = zone === 'weak' ? 2.5 : zone === 'plate' ? PLATE_MUL[info.blast || info.burn ? 0 : info.gun ?? 0] : 1;   // 뼈 방패: 관통이 높은 무기일수록 덜 막힘
    if (info.blast) mul *= D.blastMul || 1;
    if (info.melee) dmg = D.hp < 200 ? Math.max(dmg, 999) : Math.min(dmg, 1800);   // 작은 좀비는 근접 무기에 한 번에
    if (zone === 'head' && D.headKill && !info.burn && !info.blast) dmg = Math.max(dmg, this.hp + 1);
    if (zone === 'head' && D.helmet && !info.burn && !info.blast && !info.melee) {   // 헬멧: 머리 피해를 조금 막고 불꽃이 튐
      mul *= D.helmet; if (info.point) this.M.c.effects?.impact(V(info.point.x, info.point.y, info.point.z), info.dir ? info.dir.clone().negate() : V(0, 1, 0));
    }
    // 맞은 방향 (모델 좌표, 좌우 뒤집힘 반영): 움찔 · 쓰러지는 쪽
    if (info.dir) {
      const d = (this.lastDir ||= V()); d.copy(info.dir).setY(0); if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
      d.normalize().applyAxisAngle(UPV, -this.yaw); d.x *= Math.sign(this.root.scale.x);
    }
    if (this.kind === 'giga' && !info.burn) mul *= this.gigaHit(dmg, mul, zone, info);
    this.hp -= dmg * mul;
    this.lastHit = { zone, dmg: dmg * mul, blast: !!info.blast, burn: !!info.burn, melee: !!info.melee, from: info.blast || null, point: info.point || null };
    // 피격 반응: 무기 충격 vs 버팀 (큰 좀비는 일반 총에 꿈쩍 않음 · 차저 뼈 방패는 반응 없음)
    const power = info.blast ? blastPower(info.k || 0, D.hp > 1000) : info.burn ? 0 : (info.stagger ?? 1);
    const lv = reaction(this.kind, power, zone);
    if (lv && this.lastDir) {
      this.rig.hit(_w.copy(this.lastDir), lv === 2 ? 1.6 : 1);
      if (lv === 2) this.staggerT = Math.max(this.staggerT, this.s > 1.5 ? 0.9 : 0.5);
    }
    if (info.point && zone !== 'plate') info.surf = info.point.clone ? info.point.clone() : V(info.point.x, info.point.y, info.point.z);
    if (zone === 'plate' && info.point) this.M.c.effects?.impact(info.point.clone ? info.point.clone() : V(info.point.x, info.point.y, info.point.z), info.dir ? info.dir.clone().negate() : V(0, 1, 0));
    // 피 튀김 (불·뼈 방패 제외)
    if (info.surf && !info.burn) this.M.bleed(this, info.surf, info.dir, zone, this.hp <= 0);
    if (this.hp <= 0) { this.die(); return true; }
    return false;
  }
  // 멀티 참가자: 방장 기기가 계산하는 좀비 — 맞은 모습(피 · 움찔)만 바로 보이고 피해는 방장에게 보냄 (죽음은 방장이 알려 줌)
  puppetHit(dmg, info) {
    if (this.D.boss) return this.bossPuppetHit(dmg, info);
    const zone = info.zone || info.proxy?.userData.zone || 'body';
    if (info.dir) {
      const d = (this.lastDir ||= V()); d.copy(info.dir).setY(0); if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
      d.normalize().applyAxisAngle(UPV, -this.yaw); d.x *= Math.sign(this.root.scale.x);
    }
    const power = info.blast ? blastPower(info.k || 0, this.D.hp > 1000) : info.burn ? 0 : (info.stagger ?? 1);
    const lv = reaction(this.kind, power, zone);
    if (lv && this.lastDir) this.rig.hit(_w.copy(this.lastDir), lv === 2 ? 1.6 : 1);
    const pt = info.point ? (info.point.clone ? info.point.clone() : V(info.point.x, info.point.y, info.point.z)) : null;
    if (pt && zone === 'plate') this.M.c.effects?.impact(pt, info.dir ? info.dir.clone().negate() : V(0, 1, 0));
    else if (pt && !info.burn) this.M.bleed(this, pt, info.dir, zone, false);
    this.M.cs?.puppetHit(this, dmg, info, zone);
    return false;
  }
  bossPuppetHit(dmg, info) {
    if (info.dir) { const d = (this.lastDir ||= V()); d.copy(info.dir).setY(0); if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize().applyAxisAngle(UPV, -this.yaw); d.x *= Math.sign(this.root.scale.x); }
    const part = info.blast ? null : partOf(this, info), on = part && this.pl[part].on, z0 = info.zone || info.proxy?.userData.zone || 'body', zone = on ? 'plate' : z0 === 'plate' ? 'body' : z0;
    if (on && (info.gun ?? 0) < 3 && !info.burn) this.M.onBoss?.(this, 'bounce', part);
    bossHitFx(this, info, info.blast ? 'plate' : zone); this.M.cs?.puppetHit(this, dmg, info, zone, part ? PART_IDS.indexOf(part) + 10 : 0);
    return false;
  }
  // 기가: 많이 맞으면 팔로 가림 → 앞에서 몸·머리·핵을 노린 총알은 팔뚝이 받음. 손에 체력이 따로 있어 다 닳으면 터져 나감
  gigaHit(dmg, mul, zone, info) {
    const arm = info.proxy?.userData.arm, raw = dmg * mul;
    this.dmgRate += raw; if (zone === 'weak') this.coreRate += 1;
    let k = 1, side = 0;
    if (arm && !this.lost[arm]) { side = arm; k = 0.35; }
    else if (this.mode === 'guard') {
      if (info.blast) k = 0.55;
      else if (this.lastDir && this.lastDir.z < -0.2 && zone !== 'limb') {
        let sd = 1;
        if (info.point) { _r.set(info.point.x, info.point.y, info.point.z); this.root.worldToLocal(_r); sd = _r.x >= 0 ? 1 : -1; }
        if (this.lost[sd]) sd = -sd;
        if (!this.lost[sd]) { side = sd; k = 0.12; }
      }
    }
    if (side) {
      this.armHp[side] -= dmg * (info.blast ? 0.5 : 1);
      if (this.armHp[side] <= 0) this.burstHand(side, info.dir);
    }
    return k;
  }
  burstHand(sd, dir) {
    if (this.lost[sd]) return;
    this.lost[sd] = true;
    const bn = sd > 0 ? 'handL' : 'handR', b = this.rig.bone[bn], p = b.getWorldPosition(V());
    b.scale.setScalar(0.02);
    for (const h of this.hitMeshes) if (h.userData.bone === bn) h.layers.set(31);
    this.M.gore(p, dir || V(0, 0.3, 0), this.s, 1.4);
    this.stumpT[sd] = 9;
    if (this.rock && this.throwSide === sd && !this.thrown) { this.M.dropRock(this.rock); this.rock = null; this.thrown = true; }
    if (this.mode !== 'dead') { this.mode = 'stun'; this.modeT = 0.8; this.rig.play('stun'); this.curV = 0; }
    this.M.groan(this, 2.4, true); this.M.shakeAt(p, 0.7);
    if (this.lost[1] && this.lost[-1]) this.speed *= 1.3;   // 두 손 다 잃으면 분노 (더 빨라짐)
    this.M.onGiga?.(this, 'hand', sd);
    if (!this.puppet) this.M.cs?.zHand(this, sd);
  }
  die() {
    const H = this.lastHit || {}, plan = this.deathPlan();
    // 머리 맞고 죽은 사람 크기: 가끔 머리가 터짐
    const hb = this.s < 1.5 && H.zone === 'head' && !H.burn && (H.dmg > 60 || Math.random() < 0.45);
    this.M.onKill?.(this);
    this.M.cs?.zDie(this, plan, hb);
    this.dieFx(plan, hb);
  }
  dieFx(plan, hb) {
    this.alive = false; this.hp = 0; this.deadT = 0; this.mode = 'dead'; this.impactDone = false;
    this.rig.play('dead', plan); this.limp();
    for (const h of this.hitMeshes) h.layers.set(31);
    if (this.rock && !this.thrown) { this.M.dropRock(this.rock); this.rock = null; this.thrown = true; }
    if (hb) {
      const hb = this.rig.bone.head, p = hb.getWorldPosition(V()); p.y += 0.08 * this.s;
      hb.scale.setScalar(0.02); for (const e of this.rig.eyes || []) e.visible = false;
      this.M.gore(p, this.lastDir ? _w.copy(this.lastDir).applyAxisAngle(UPV, this.yaw) : V(0, 0.5, 0), 1, 1);
    }
    if (this.s > 1.5) this.M.c.audio.actHit?.();
    this.M.groan(this, 1.6, true); if (this.D.boss) this.M.onBoss?.(this, 'dead');
  }
  // 사람 크기 · 가까운 좀비: 정해진 동작 대신 래그돌로 축 늘어짐 (병사와 같은 물리 · 동시에 몇 구까지만, 나머지는 동작으로)
  limp() {
    const M = this.M, w = M.c.physics?.world, B = this.rig.bone, H = this.lastHit || {};
    if (!w || !M.corpses || this.s > 1.5 || M.rags >= RAG_MAX || !M.tgt || this.root.position.distanceTo(M.tgt) > RAG_D) return;
    this.root.updateMatrixWorld(true);
    const flip = this.root.scale.x < 0, k = this.sc * this.s, P = (n) => B[n].getWorldPosition(V()), f = this.fwd(V()), tip = (n, l) => P(n).add(V(0, l * k, 0).applyMatrix3(_m3.setFromMatrix4(B[n].matrixWorld)).normalize().multiplyScalar(l * k));
    // 좌우가 뒤집힌 개체는 L 뼈가 몸의 오른쪽에 있음 → 실제 쪽으로 이름을 맞춤
    const nm = (S, b) => b + ((S === 'Left') !== flip ? 'L' : 'R'), at = { Spine1: () => P('spine'), Neck: () => P('neck'), Head: () => P('head'), HeadTop_End: () => tip('head', 0.22) };
    for (const S of ['Left', 'Right']) Object.assign(at, { [S + 'Arm']: () => P(nm(S, 'uarm')), [S + 'ForeArm']: () => P(nm(S, 'farm')), [S + 'Hand']: () => P(nm(S, 'hand')), [S + 'UpLeg']: () => P(nm(S, 'thigh')), [S + 'Leg']: () => P(nm(S, 'calf')), [S + 'Foot']: () => P(nm(S, 'foot')) });
    const map = { pelvis: B.hips, chest: B.spine, head: B.head };
    for (const S of ['Left', 'Right']) Object.assign(map, { [S + 'Arm']: B[nm(S, 'uarm')], [S + 'ForeArm']: B[nm(S, 'farm')], [S + 'UpLeg']: B[nm(S, 'thigh')], [S + 'Leg']: B[nm(S, 'calf')] });
    const q = new THREE.Quaternion().setFromAxisAngle(UPV, this.yaw + Math.PI);   // 좀비는 +z 를 봄 → 래그돌 기준(-z)으로 돌림
    try {
      this.rag = new Ragdoll(w, (n) => at[n](), q, { s: Math.min(1.35, k), vel: f.multiplyScalar(Math.min(4, this.curV) * 0.8), vmax: H.blast ? 6.5 : 4.5 });
      this.ragB = new RagBind(this.rag, map); M.rags++;
    } catch (e) { console.warn('zombie ragdoll', e); this.dropRag(); return; }
    const d = this.lastDir ? V(this.lastDir.x * Math.sign(this.root.scale.x), 0, this.lastDir.z).applyAxisAngle(UPV, this.yaw) : this.fwd(V());
    if (H.blast) this.rag.blast(H.from ? V(H.from.x, H.from.y, H.from.z) : this.root.position.clone().addScaledVector(d, -1.2), 1.5 + Math.min(3, H.dmg / 60), 0.3);
    else this.rag.shot(d, H.burn ? 0.3 : Math.min(3.5, 1 + H.dmg / 60), H.point || null);
  }
  dropRag() { if (this.rag) { this.rag.dispose(); this.rag = this.ragB = null; this.M.rags--; } }
  // 쓰러지는 모양: 마지막에 맞은 방향 · 부위 · 세기 · 달리던 속도로 고름
  deathPlan() {
    const H = this.lastHit || {}, L = this.lastDir, K = this.kind, r = Math.random();
    const dirOf = () => !L ? 'f' : Math.abs(L.x) > Math.abs(L.z) * 1.2 ? (L.x > 0 ? 'l' : 'r') : L.z > 0 ? 'f' : 'b';
    let P;
    if (K === 'giga' || K === 'citadel') P = { kind: 'kneel', dir: r < 0.7 ? 'f' : r < 0.85 ? 'l' : 'r' };
    else if (K === 'charger') P = { kind: 'crumple', mom: this.curV * 0.5 };
    else if (K === 'hunter') P = { kind: 'tumble', dir: r < 0.5 ? 'l' : 'r', mom: this.curV * 0.32 };
    else if (H.burn) P = { kind: 'crumple', dir: r < 0.6 ? 'f' : dirOf() };
    else if ((H.blast || H.dmg >= 70) && dirOf() === 'b') P = { kind: 'blown', dir: 'b' };
    else if (H.zone === 'head') P = { kind: 'limp', dir: r < 0.55 ? dirOf() : 'f' };
    else if (this.curV > 0.5 && r < 0.45) P = { kind: 'topple', dir: 'f', mom: this.curV * 0.25 };
    else P = { kind: Math.random() < 0.5 ? 'crumple' : 'topple', dir: Math.random() < 0.7 ? dirOf() : 'f' };
    if (K === 'bruiser' && P.kind === 'limp') P.kind = 'crumple';
    return P;
  }
  // 화염: 타는 시간만큼 그을림 → 검게 탐 → 숯 (죽은 뒤에도 불이 남아 있으면 계속)
  char(dt) {
    if (!(this.burnT > 0) || this.charS >= 3) return;
    this.charE += dt;
    const st = this.charE > 3 ? 3 : this.charE > 1.5 ? 2 : this.charE > 0.35 ? 1 : 0;
    if (st > this.charS) {
      this.charS = st; this.body.material = bodyMaterial(null, 'char' + st);
      if (st >= 2) { const em = variantEyeMaterial('char3'); for (const e of this.rig.eyes || []) e.material = em; }
    }
  }
  update(dt) {
    const M = this.M, D = this.D, R = this.rig;
    this.char(dt);
    if (this.kind === 'giga') this.stumps(dt);
    if (this.puppet && this.alive) return this.puppetUpdate(dt);
    if (!this.alive) {
      this.deadT += dt;
      if (this.rag) {   // 래그돌: 멈추면 시체로 굳힘
        const rag = this.rag; rag.tick(dt); this.ragB.sync(M.alpha); const c = rag.center(_r);
        if (!this.impactDone && c.y < this.root.position.y + 0.5 * this.sc) { this.impactDone = true; M.thud(this); }
        if ((rag.stage === 4 || this.deadT > 5) && !(this.burnT > 0 && this.charS < 3)) {
          let ok = false; try { ok = M.corpses?.add(this); } catch (e) { console.warn('corpse bake', e); }
          this.baked = !!ok; this.release(); return;
        }
        return;
      }
      R.update(dt, 0);
      const dP = R.dP;
      if (dP && !this.impactDone && R.stateT >= dP.ti) { this.impactDone = true; M.thud(this); }
      // 쓰러짐 동작이 끝나면 싼 정적 시체로 굳혀 오래 남기고 (밟을 수 있음) 이 객체는 다시 씀 · 타는 중이면 숯이 될 때까지 기다림
      if (M.corpses && !D.boss && !this.baked && this.deadT > (dP ? dP.end + 0.2 : 2.2) && !(this.burnT > 0 && this.charS < 3)) {
        this.baked = true;
        let ok = false; try { ok = M.corpses.add(this); } catch (e) { console.warn('corpse bake', e); }
        if (ok) { this.release(); return; }
      }
      if (this.deadT > D.corpse) { this.root.position.y -= dt * 0.35 * this.s; if (this.deadT > D.corpse + 3.5) this.release(); }
      return;
    }
    if (D.boss) return bossUpdate(this, dt);
    this.modeT += dt; this.atkCd -= dt; this.leapCd -= dt; this.chargeCd -= dt; this.staggerT -= dt;
    if (this.kind === 'giga') { this.dmgRate *= Math.exp(-dt * 1.2); this.coreRate *= Math.exp(-dt * 1.5); this.guardCd -= dt; this.throwCd -= dt; }
    if (this.s > 1.5) this.stun = 0;   // 섬광탄은 사람 크기만
    if (this.stun > 0) this.stun -= dt;
    const pp = this.tp || M.tgt, P = this.root.position;
    const dx = pp.x - P.x, dz = pp.z - P.z, dist = Math.hypot(dx, dz), dy = pp.y - P.y;
    const toYaw = Math.atan2(dx, dz), face = Math.abs(wrapA(toYaw - this.yaw));
    let want = 0;   // 이번 프레임 이동 속도
    const busy = this.staggerT > 0 || this.stun > 0;
    // 잠든 떼: 가까이 오거나(큰 것은 더 멀리서) 맞거나 총소리를 들으면 깨어남
    if (this.dormant) {
      if (!this.still && (dist < (this.s > 1.5 ? 40 : 24) * (M.c.player?.detectMul ?? 1) || this.hp < D.hp)) { this.dormant = false; M.groan(this, 1.3, true); }
      else { R.play('idle'); if ((this.rayT -= dt) <= 0) { this.rayT = rnd(3, 7); this.goalYaw = this.yaw + rnd(-1.2, 1.2); } this.turn(this.goalYaw, dt, 0.3); return this.finish(dt, 0); }
    }
    // 소리
    if ((this.groanT -= dt) <= 0) { this.groanT = rnd(5, 12) * (this.kind === 'walker' ? 1 : 0.7); M.groan(this, 1); }

    if (this.mode === 'attack') {
      // 공격 동작 중: 천천히 플레이어 쪽으로 돌고, 정한 순간에 판정
      const T = R.stateT, hitAt = this.alt === 'stomp' ? 0.92 : D.hitAt;
      if (this.kind === 'hunter' && this.leap) {   // 도약: 0.25~0.75초 동안 목표 자리로 날아감
        const L = this.leap, u = clamp((T - 0.25) / 0.5, 0, 1);
        if (T > 0.25 && T < 0.8) { P.x = L.a.x + (L.b.x - L.a.x) * u; P.z = L.a.z + (L.b.z - L.a.z) * u; L.h = Math.sin(u * Math.PI) * L.top; }
        else L.h = 0;
      }
      this.turn(toYaw, dt, this.kind === 'giga' ? 0.25 : 0.5);
      if (this.alt === 'throwL' || this.alt === 'throwR') {   // 기가 던지기: 0.72초에 잔해를 쥐고 1.72초에 놓음
        if (!this.rock && !this.thrown && T > 0.72) { this.rock = M.makeRock(this); }
        if (this.rock && !this.thrown) {
          M.holdRock(this.rock, this, this.throwSide);
          if (T >= 1.72) { this.thrown = true; M.throwRock(this.rock, this, pp); M.cs?.zRock(this, pp); this.rock = null; }
        }
      } else if (this.kind === 'giga' && this.alt !== 'stomp') {   // 쓸기: 판정 구간 동안 앞쪽 넓게
        if (!this.hitDone && T > 0.8 && T < 1.15 && dist < D.reach * 1.1 && face < 1.9 && dy < 8) { this.hitDone = true; M.hurtPlayer(D.dmg, P); M.shakeAt(P, 0.6); }
      } else if (!this.hitDone && T >= hitAt) {
        this.hitDone = true;
        if (D.aoe) {   // 내려찍기·발 구르기: 앞쪽(또는 발밑) 넓게
          const c = this.alt === 'stomp' ? _w.copy(P).addScaledVector(this.fwd(_c).applyAxisAngle(V(0, 1, 0), 0.6), 0.25 * this.s) : _w.copy(P).addScaledVector(this.fwd(_c), D.reach * 0.62);
          const d = Math.hypot(pp.x - c.x, pp.z - c.z), aoe = this.alt === 'stomp' ? D.aoe * 1.1 : D.aoe;
          if (d < aoe && Math.abs(dy) < 3 + this.s) M.hurtPlayer(D.dmg * (1 - 0.5 * d / aoe), c);
          M.dust(c, aoe * 0.5, 8); M.shakeAt(c, D.shake || 0.4); M.c.audio.thump?.(c.distanceTo(M.c.camera.position) * 0.5);
        } else if (dist < D.reach * 1.3 && face < 1.1 && Math.abs(dy) < 1.6) M.hurtPlayer(D.dmg, P);
      }
      const thr = this.alt === 'throwL' || this.alt === 'throwR';
      if (T >= (this.alt === 'stomp' ? 2.0 : thr ? 2.6 : D.atkT)) { this.mode = 'chase'; this.leap = null; R.play('walk'); this.atkCd = D.cd * rnd(0.8, 1.3); if (thr) this.throwCd = rnd(9, 14); }
    } else if (this.mode === 'charge') {
      // 차저 돌진: 0.6초 숨 고르기 → 거의 일직선으로 질주. 벽 → 멍함, 플레이어를 지나치면 멈춤
      const C = this.chg;
      if (this.modeT < 0.6) { this.turn(toYaw, dt, 1.2); want = 0; R.play('idle'); R.speed = 0; }
      else {
        R.play('walk');
        if (this.modeT < 1.0) this.turn(toYaw, dt, 0.6); else this.turn(C.yaw0 + clamp(wrapA(toYaw - C.yaw0), -0.25, 0.25), dt, 0.35);
        if (this.modeT < 1.0) C.yaw0 = this.yaw;
        want = D.charge;
        if (C.slime > 0 && this.curV > 4 && Math.hypot(P.x - C.sx, P.z - C.sz) > 2.6) { C.slime--; C.sx = P.x; C.sz = P.z; M.dropSlime(P); }   // 돌진한 길에 점액
        const f = this.fwd(_c);
        if (!C.hit && dist < D.r + 1.2 && Math.abs(dy) < 3) { C.hit = true; M.hurtPlayer(D.chargeDmg, P); M.shakeAt(P, D.slime ? 0.45 : 1); }
        if (M.wallAhead(this, f, (D.slime ? 0.5 : 1.2) + D.r)) {   // 벽·컨테이너에 쾅
          this.mode = 'stun'; this.modeT = D.slime ? 1.1 : 0; R.play('stun'); M.shakeAt(P, D.slime ? 0.35 : 1.1); M.dust(_w.copy(P).addScaledVector(f, D.r), D.slime ? 1.2 : 3, D.slime ? 6 : 12); M.c.audio.actHit?.(); this.curV = 0;
          return this.finish(dt, 0);
        }
        if (this.modeT > (D.chargeT || 4.5) || (dx * f.x + dz * f.z) < (D.slime ? -3 : -8)) { this.mode = 'chase'; this.chargeCd = D.slime ? rnd(5, 9) : rnd(7, 11); }
      }
    } else if (this.mode === 'guard') {
      // 기가 막기: 팔로 가슴을 가리고 천천히 다가옴. 계속 맞으면 더 오래 (최대 4.5초)
      this.turn(toYaw, dt, 0.6); want = dist > 6 ? this.speed * 0.4 : 0;
      const keep = this.dmgRate > 160 && this.modeT < 4.5;
      if ((this.modeT > 2.2 && !keep) || (this.lost[1] && this.lost[-1])) { this.mode = 'chase'; this.guardCd = rnd(2.5, 4); R.play('walk'); if (Math.random() < 0.5) this.throwCd = Math.min(this.throwCd, 0.4); }
    } else if (this.mode === 'stun') {
      want = 0;
      if (this.modeT > 2.6) { this.mode = 'chase'; R.play('walk'); this.chargeCd = rnd(6, 10); }
    } else {
      // 쫓기
      if (!busy) {
        const reach = D.reach, gk = this.kind === 'giga', hand = gk && (!this.lost[1] || !this.lost[-1]);
        if (gk && hand && this.guardCd <= 0 && (this.dmgRate > 320 || this.coreRate > 3.5)) {
          this.mode = 'guard'; this.modeT = 0; R.play('guard'); M.groan(this, 1.4, true);
        } else if (this.kind === 'hunter' && this.leapCd <= 0 && dist > D.leap[0] && dist < D.leap[1] && Math.abs(dy) < 1.5 && face < 0.5 && M.clearTo(this, pp)) {
          this.startAttack(''); const a = P.clone(), b = V(pp.x, P.y, pp.z).addScaledVector(V(-dx, 0, -dz).normalize(), 0.9);
          this.leap = { a, b, top: 0.6 + dist * 0.08, h: 0 }; this.leapCd = rnd(3, 5);
        } else if (D.charge && this.chargeCd <= 0 && dist > (D.chargeD?.[0] || 12) && dist < (D.chargeD?.[1] || 55) && Math.abs(dy) < (D.slime ? 1.6 : 3) && M.clearTo(this, pp)) {
          this.mode = 'charge'; this.modeT = 0; this.chg = { yaw0: this.yaw, hit: false, slime: D.slime && Math.random() < 0.3 ? 3 : 0, sx: P.x, sz: P.z }; M.groan(this, 2, true);
        } else if (this.atkCd <= 0 && dist < reach && face < (this.kind === 'giga' ? 0.9 : 0.6) && Math.abs(dy) < (this.s > 1.5 ? 4 : 1.6)) {
          this.startAttack(this.kind === 'giga' && dist < 5.5 ? 'stomp' : '');
        } else if (hand && this.throwCd <= 0 && dist > 16 && dist < 85 && Math.abs(dy) < 15 && face < 0.6) {
          this.throwSide = !this.lost[-1] ? -1 : 1; this.rock = null; this.thrown = false;
          this.startAttack(this.throwSide > 0 ? 'throwL' : 'throwR'); M.groan(this, 1.8, true); M.onGiga?.(this, 'throw');
        }
      }
      if (this.mode === 'chase') {
        if (!busy) {
          this.steer(dt, toYaw, dist);
          this.turn(this.goalYaw, dt, 1);
          const stop = this.kind === 'giga' ? 5 : D.reach * 0.75;
          want = dist > stop ? this.speed * (face > 1.2 ? 0.35 : 1) : 0;
          if (this.kind === 'hunter' && dist < 6) want *= 0.6;
        }
        R.play('walk');
      }
    }
    this.finish(dt, want);
  }
  startAttack(alt) { this.mode = 'attack'; this.modeT = 0; this.alt = alt; this.hitDone = false; this.rig.play('attack', alt); this.M.groan(this, 1.3, true); }
  turn(goal, dt, k) { const d = wrapA(goal - this.yaw); this.yaw += clamp(d, -this.D.turn * k * dt, this.D.turn * k * dt); }
  // 장애물 피해 가기: 가끔 앞쪽 몇 방향으로 광선 → 막히지 않은 가장 가까운 방향
  steer(dt, toYaw, dist) {
    if ((this.rayT -= dt) > 0) return;
    this.rayT = rnd(0.22, 0.4);
    if (this.D.noWalls) { this.goalYaw = toYaw; return; }
    const look = Math.min(dist, 1.6 + this.D.r * 2.5);
    for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.45, -1.45, 2.1, -2.1]) {
      const a = toYaw + off * this.side;
      if (!this.M.blocked(this, a, look)) { this.goalYaw = a; return; }
    }
    this.goalYaw = toYaw + Math.PI * 0.75 * this.side;
  }
  // 움직임 적용 (벽에 막히면 미끄러짐) · 바닥 높이 · 애니메이션
  finish(dt, want) {
    const M = this.M, D = this.D, P = this.root.position;
    this.curV += clamp(want - this.curV, -dt * (D.charge ? 14 : D.boss ? 12 : 6), dt * (D.charge || D.boss ? 9 : 6));
    if (D.slime && this.curV > 0.8 && (this.slimeT -= dt) <= 0) { this.slimeT = rnd(D.slime[0], D.slime[1]); M.dropSlime(P); }   // 지나가며 아주 가끔 점액 장판
    if (this.curV > 0.01) {
      const f = this.fwd(_c), step = this.curV * dt;
      let mx = f.x * step, mz = f.z * step;
      if (!D.noWalls && !(this.mode === 'charge')) {
        const h = M.wallHit(this, f, step + D.r);
        if (h) { const n = h.normal, dn = mx * n.x + mz * n.z; if (dn < 0) { mx -= n.x * dn; mz -= n.z * dn; } }
      }
      P.x += mx; P.z += mz;
      // 걸음 쿵쿵 (큰 것)
      if (D.shake && this.mode !== 'charge') { const ph = this.rig.phase; if ((ph < 0.5) !== (this.stepPh < 0.5)) M.shakeAt(P, D.shake * 0.25); this.stepPh = ph; }
      else if (this.mode === 'charge') { const ph = this.rig.phase; if ((ph < 0.5) !== (this.stepPh < 0.5)) { M.shakeAt(P, D.boss ? 0.9 : D.slime ? 0.08 : 0.35); if (D.boss) { M.dust(P, 3.5, 7); M.c.audio.thump?.(P.distanceTo(M.c.camera.position) * 0.45); } } this.stepPh = ph; }
    }
    if ((this.groundT -= dt) <= 0) { this.groundT = 0.15; const g = D.noWalls ? M.groundFlat(P) : M.ground(P, this.s); if (g != null) this.gy = g; }
    P.y += (this.gy - P.y) * Math.min(1, dt * 12);
    const lift = this.leap?.h || 0;
    this.root.position.y = P.y; this.rig.root.position.y = P.y;
    this.root.rotation.y = this.yaw;
    // 멀리 있는 사람 크기 좀비는 뼈 자세를 2~3 프레임에 한 번만 (무리가 많아도 가볍게)
    this.rigAcc += dt;
    const d2 = this.s < 1.5 ? P.distanceToSquared(M.c.camera.position) : 0, every = d2 > 3600 ? 3 : d2 > 900 ? 2 : 1;
    if (++this.rigN % every === 0) { this.rig.update(this.rigAcc, this.curV); this.rigAcc = 0; if (lift) this.rig.bone.hips.position.y += lift; }
  }
  // 멀티 참가자: 받은 상태를 100여 ms 뒤 시점으로 보간해서 그림 (판단 · 공격 판정 없음)
  puppetUpdate(dt) {
    const M = this.M, D = this.D, R = this.rig, P = this.root.position, B = this.nb;
    this.char(dt); if (this.kind === 'giga') this.stumps(dt);
    if (B && B.length) {
      const t = M.netT; let a = B[0], b = null;
      for (let i = B.length - 1; i >= 0; i--) if (B[i].t <= t) { a = B[i]; b = B[i + 1] || null; break; }
      let x = a.x, y = a.y, z = a.z, yaw = a.yaw;
      if (b) { const k = clamp((t - a.t) / Math.max(1, b.t - a.t), 0, 1); x += (b.x - a.x) * k; y += (b.y - a.y) * k; z += (b.z - a.z) * k; yaw += wrapA(b.yaw - a.yaw) * k; }
      else if (a === B[B.length - 1] && B.length > 1) {   // 늦게 옴: 마지막 속도로 0.2초까지만 이어 감
        const q = B[B.length - 2], k = Math.min(200, t - a.t) / Math.max(1, a.t - q.t); x += (a.x - q.x) * k; z += (a.z - q.z) * k;
      }
      P.set(x, y, z); this.yaw = yaw; this.curV = a.v;
      if (a.m !== this.netM || a.a !== this.netA) {
        const m = NET_MODE[a.m] || 'chase'; this.netM = a.m; this.netA = a.a; this.mode = m === 'wind' ? 'charge' : m; this.dormant = m === 'dormant';
        if (D.boss && m === 'wind') { R.play('attack', 'brace'); M.groan(this, 2.6, true); M.onBoss?.(this, 'charge'); }
        else if (D.boss && m === 'stun') { this.alt = NET_ALT[a.a] || ''; R.state = ''; R.play('stun', this.alt); M.groan(this, 2.2, true); }
        else if (m === 'attack') { this.alt = NET_ALT[a.a] || ''; this.hitDone = false; R.play('attack', this.alt); M.groan(this, 1.3, true); }
        else if (m === 'guard') { R.play('guard'); M.groan(this, 1.4, true); }
        else if (m === 'stun') { R.play('stun'); if (D.charge) { M.dust(P, D.slime ? 1.2 : 3, D.slime ? 6 : 12); M.shakeAt(P, D.slime ? 0.35 : 1.1); } }
        else if (m === 'dormant' || m === 'wind') R.play('idle');
        else { R.play('walk'); if (m === 'charge') M.groan(this, 2, true); }
      }
      if (B.length > 8) B.splice(0, B.length - 8);
    }
    if (this.mode === 'chase' || (this.mode === 'charge' && NET_MODE[this.netM] !== 'wind')) R.play('walk');
    if (D.boss) bossPuppet(this, dt);
    // 내려찍기 · 발 구르기: 판정 순간에 먼지 · 흔들림만
    if (this.mode === 'attack' && D.aoe && !this.hitDone && R.stateT >= (this.alt === 'stomp' ? 0.92 : D.hitAt)) {
      this.hitDone = true; const c = _w.copy(P).addScaledVector(this.fwd(_c), this.alt === 'stomp' ? 0.25 * this.s : D.reach * 0.62);
      M.dust(c, D.aoe * 0.5, 8); M.shakeAt(c, D.shake || 0.4); M.c.audio.thump?.(c.distanceTo(M.c.camera.position) * 0.5);
    }
    if ((this.groanT -= dt) <= 0) { this.groanT = rnd(5, 12) * (this.kind === 'walker' ? 1 : 0.7); if (!this.dormant) M.groan(this, 1); }
    if (D.shake && this.curV > 0.1) { const ph = R.phase; if ((ph < 0.5) !== (this.stepPh < 0.5)) { const run = D.boss && this.curV > 6; M.shakeAt(P, run ? 0.9 : D.shake * 0.25); if (run) { M.dust(P, 3.5, 7); M.c.audio.thump?.(P.distanceTo(M.c.camera.position) * 0.45); } } this.stepPh = ph; }
    this.rig.root.position.y = P.y; this.root.rotation.y = this.yaw;
    this.rigAcc += dt;
    const d2 = this.s < 1.5 ? P.distanceToSquared(M.c.camera.position) : 0, every = d2 > 3600 ? 3 : d2 > 900 ? 2 : 1;
    if (++this.rigN % every === 0) { R.update(this.rigAcc, this.curV); this.rigAcc = 0; }
  }
  // 기가: 터져 나간 손목에서 피가 쏟아짐
  stumps(dt) {
    for (const sd of [1, -1]) {
      if (!(this.stumpT[sd] > 0)) continue;
      this.stumpT[sd] -= dt;
      if (Math.random() < dt * 30) {
        const p = this.rig.bone[sd > 0 ? 'handL' : 'handR'].getWorldPosition(_r), k = Math.min(1, this.stumpT[sd] / 4) + 0.3;
        this.M.c.effects.emit(p, { vel: [(Math.random() - 0.5) * 2, -1 - Math.random() * 2, (Math.random() - 0.5) * 2], life: 0.9, size: [0.25 * k, 0.12 * k], color: 0x3e0302, opacity: 1, gravity: 9.8, drag: 0.2 });
        if (Math.random() < 0.3) this.M.c.effects.emit(p, { vel: [(Math.random() - 0.5) * 1.5, -0.5, (Math.random() - 0.5) * 1.5], life: 0.5, size: [0.6 * k, 1.6 * k], color: 0x6a0806, opacity: 0.6, drag: 3, gravity: 3 });
      }
    }
  }
}

// ───── 무리 관리 ─────
export class Zombies {
  // ctx: { scene, physics, player, camera, effects, audio, onPlayerHit(dmg, from) }
  constructor(ctx) {
    this.c = ctx; this.list = []; this.hitMeshes = []; this.version = 0;
    this.Z = {}; this.spec = {}; this.loading = null; this.tgt = V(); this.on = false;
    this.rags = 0; this.alpha = null; this.groanCd = 0; this.onKill = null; this.onGiga = null; this.onBoss = null; this.rocks = []; this.slimes = []; this.boss = null; this.waves = [];
  }
  // 구운 뼈대 모델 불러오기 (한 번만)
  load(kinds = KINDS.filter(k => !ZDEF[k].boss)) { return this.loading ||= this.loadKinds(kinds); }
  loadBoss() { return this.bossLoading ||= (this.loading || Promise.resolve()).then(() => this.loadKinds(KINDS.filter(k => ZDEF[k].boss))); }   // 보스가 나오는 난이도에서만
  async loadKinds(kinds) {
    for (const k of kinds) {
      try { this.Z[k] = await loadRigged(k); const tmp = new RiggedZombie(this.Z[k]); this.spec[k] = proxySpec(this.Z[k], tmp.meshes[0].geometry); }
      catch (e) { console.warn('zombie load', k, e); }
    }
  }
  ready(k) { return !!this.spec[k]; }
  spawn(kind, pos, yaw = 0, opt = {}) {
    if (!this.ready(kind)) return null;
    let z = this.list.find(q => q.kind === kind && !q.alive && !q.root.visible);
    if (!z) {
      z = new Zombie(this, kind, this.Z[kind], this.spec[kind]); this.list.push(z); this.c.scene.add(z.root);
      z.effects = this.c.effects;
      this.hitMeshes.push(...z.hitMeshes); this.version++;
    }
    z.spawn(pos, yaw, opt);
    z.nid = opt.nid || (this.nidSeq = ((this.nidSeq || 0) % 65000) + 1);
    return z;
  }
  // 총소리·폭발: 반경 안의 잠든 좀비를 깨움
  noise(p, r) { this.cs?.noise(p, r); for (const z of this.list) if (z.alive && z.dormant && !z.still && z.root.position.distanceTo(p) < r * (z.s > 1.5 ? 1.4 : 1)) { z.dormant = false; z.rayT = 0; } }
  alive(kind = null) { let n = 0; for (const z of this.list) if (z.alive && (!kind || z.kind === kind)) n++; return n; }
  clear() { for (const z of this.list) z.release(); this.on = false; bossClear(this); this.corpses?.clear(); for (const R of this.rocks) { R.on = false; R.m.visible = false; } for (const L of this.slimes) { L.on = false; L.m.visible = false; } }
  afterStep() { if (this.rags) for (const z of this.list) z.rag?.snap(); }
  // 그리기 직전: 화면에서 작게 보이는 좀비는 단순한 모델로 (조준경으로 확대하면 그 안의 좀비는 다시 자세히)
  lod(cam, dist, lens = null) {
    if (!this.list.length) return;
    const k0 = Math.tan(cam.fov * Math.PI / 360) / 0.767, kl = lens?.on ? Math.tan(lens.fov * Math.PI / 360) / 0.767 : k0, cone = lens?.on ? Math.cos(Math.min(1.5, lens.fov * Math.PI / 200)) : 2, f = cam.getWorldDirection(_w), c = cam.position;
    for (const z of this.list) {
      if (!z.root.visible) continue;
      const P = z.root.position, dx = P.x - c.x, dy = P.y - c.y, dz = P.z - c.z, d = Math.hypot(dx, dy, dz), s = Math.max(1, z.s);
      const q = d * (d < 6 * s || (dx * f.x + dy * f.y + dz * f.z) < d * cone ? k0 : kl) / s, cur = z.rig.lod, up = (i) => dist[i] * (cur > i ? 0.92 : 1);   // 경계에서 깜빡이지 않게
      const l = q < up(0) ? 0 : q < up(1) ? 1 : q < up(2) ? 2 : 3;
      z.rig.setLod(l, l > 2 || (l > 1 && !z.variant && !z.rig.glow));
    }
  }
  update(dt, alpha = null) {
    this.alpha = alpha;
    if (this.slimes.length) this.updateSlimes(dt);
    if (this.boss || this.waves.length || this.debris?.L.length) bossTick(this, dt);
    if (!this.list.length) return;
    const { player } = this.c, p = player.position();
    this.tgt.set(p.x, player.feetY(), p.z);
    if (player.dead) this.tgt.y += 1e4;   // 쓰러진 플레이어는 노리지 않음 (높이 차이로 공격 안 함)
    this.groanCd -= dt;
    // 멀티 방장: 좀비마다 가장 가까운 (살아 있는) 플레이어를 쫓음 — 0.4~0.7초마다 다시 고름
    const PL = this.cs?.host ? this.cs.players() : null;
    if (PL && PL.length > 1) {
      for (const z of this.list) {
        if (!z.alive) continue;
        if ((z.tgtT -= dt) <= 0 || !PL.some(q => q.slot === z.tslot)) {
          z.tgtT = rnd(0.4, 0.7); const P = z.root.position; let best = null, bd = Infinity;
          for (const q of PL) { const d = Math.hypot(q.p.x - P.x, q.p.z - P.z) + (q.dead ? 1e5 : 0) + (q.slot === z.tslot ? -4 : 0); if (d < bd) { bd = d; best = q; } }
          z.tslot = best.slot;
        }
        const q = PL.find(x => x.slot === z.tslot);
        if (q.me) z.tp = null; else { (z.tpv ||= V()).copy(q.p); if (q.dead) z.tpv.y += 1e4; z.tp = z.tpv; }
      }
    } else for (const z of this.list) { z.tp = null; z.tslot = -1; }
    for (const z of this.list) if (z.root.visible) { this.cur = z; z.update(dt); }
    this.cur = null;
    if (this.rocks.length) this.updateRocks(dt);
    // 서로 밀어내기 (겹치지 않게)
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (!a.alive || a.puppet) continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j]; if (!b.alive || b.puppet) continue;
        const dx = b.root.position.x - a.root.position.x, dz = b.root.position.z - a.root.position.z, d2 = dx * dx + dz * dz, R = (a.D.r * a.sc + b.D.r * b.sc) * 0.9;
        if (d2 > R * R || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), push = (R - d) * 0.5, ma = a.s > b.s * 1.5 ? 0.1 : 1, mb = b.s > a.s * 1.5 ? 0.1 : 1;
        a.root.position.x -= dx / d * push * ma; a.root.position.z -= dz / d * push * ma;
        b.root.position.x += dx / d * push * mb; b.root.position.z += dz / d * push * mb;
      }
    }
  }
  // ───── 도우미: 광선 ─────
  ray(o, d, len) { const { physics, player } = this.c; return physics.ray(o, d, len, player.collider, PLAYER_QUERY); }
  wallHit(z, f, len) {
    const P = z.root.position, h = this.ray({ x: P.x, y: P.y + Math.min(0.55, 0.3 * z.s), z: P.z }, { x: f.x, y: 0, z: f.z }, len);
    return h && h.normal.y < 0.6 ? h : null;
  }
  wallAhead(z, f, len) { const P = z.root.position, h = this.ray({ x: P.x, y: P.y + 1.2, z: P.z }, { x: f.x, y: 0, z: f.z }, len); return h && h.normal.y < 0.6; }
  blocked(z, a, look) {
    const P = z.root.position, f = { x: Math.sin(a), y: 0, z: Math.cos(a) }, r = z.D.r * z.sc;
    for (const side of z.s > 1.5 ? [-0.7, 0, 0.7] : [0]) {
      const o = { x: P.x + f.z * r * side, y: P.y + Math.min(0.55, 0.3 * z.s), z: P.z - f.x * r * side };
      const h = this.ray(o, f, look + r); if (h && h.normal.y < 0.6) return true;
    }
    // 앞이 낭떠러지·물이면 막힌 것으로
    const fd = look * 0.6 + r, e = { x: P.x + f.x * fd, y: P.y + 1.0, z: P.z + f.z * fd };
    if (this.c.ground) return Math.abs(this.c.ground(e.x, e.z) - P.y) > 1.6 + fd * 1.1 && !this.ray(e, DOWN, 2.6);   // 언덕 맵: 가파른 절벽만 막힘
    const g = this.ray(e, DOWN, 2.6);
    return !g;
  }
  // 벽을 뚫고 지나가는 기가용: 위로는 절대 올라타지 않음 (건물 · 기둥 속을 지날 때 그 꼭대기로 솟아 공중에 뜨던 문제)
  //   발밑에서 아래로만 찾고, 몸이 무언가 속에 있으면(바로 맞음) 높이를 그대로 둠. 아래가 비면 그 아래 땅까지 내려감
  groundFlat(P) {
    if (this.c.ground) return this.c.ground(P.x, P.z);   // 언덕 맵: 땅만 밟음 (건물은 뚫고 지나감)
    const h = this.ray({ x: P.x, y: P.y + 0.25, z: P.z }, DOWN, 80);
    if (!h || h.point.y > P.y + 0.15) return null;
    return h.point.y;
  }
  floorAt(x, z, y = 0) { if (this.c.ground) return this.c.ground(x, z); const h = this.ray({ x, y: y + 3, z }, DOWN, 30); return h ? h.point.y : y; }
  ground(P, s) {
    const h = this.ray({ x: P.x, y: P.y + 1.0, z: P.z }, DOWN, 3.5);
    if (!h) return this.c.ground ? this.c.ground(P.x, P.z) : null;
    if (this.c.ground && P.y < this.c.ground(P.x, P.z) - 0.6) return this.c.ground(P.x, P.z);   // 땅속으로 빠졌으면 끌어올림
    return h.point.y <= P.y + 0.75 + (s > 1.5 ? 0.4 : 0) ? h.point.y : null;
  }
  clearTo(z, pp) {
    const P = z.root.position, o = { x: P.x, y: P.y + 1.0, z: P.z }, d = _w.set(pp.x - P.x, pp.y + 1.0 - o.y, pp.z - P.z), len = d.length(); d.divideScalar(len || 1);
    return !this.ray(o, { x: d.x, y: d.y, z: d.z }, Math.max(0, len - 0.5));
  }
  hurtPlayer(dmg, from, kind, slot = this.cur?.tp ? this.cur.tslot : -1) { if (slot >= 0 && this.cs) this.cs.hurtRemote(slot, dmg, from, kind); else this.c.onPlayerHit?.(dmg, from, kind); }
  shakeAt(p, k) { const { effects, camera } = this.c, d = p.distanceTo(camera.position); effects.shake = Math.max(effects.shake, k * clamp(1 - d / 45, 0, 1)); }
  dust(p, r, n) { const { effects } = this.c; for (let i = 0; i < n; i++) { const a = i / n * 6.28; effects.emit(V(p.x + Math.cos(a) * r * 0.3, p.y + 0.3, p.z + Math.sin(a) * r * 0.3), { vel: [Math.cos(a) * r * 1.6, 0.8, Math.sin(a) * r * 1.6], life: 1.3, size: [0.6 * Math.sqrt(r), 2.6 * Math.sqrt(r)], tex: 'dust', color: 0x8d8576, opacity: 0.55, drag: 2.2 }); } }
  // ───── 피 ─────
  // 맞을 때: 총 쪽으로 튀는 붉은 분무 + 몸 뒤로 뿜는 분무 + 포물선 방울 + 바닥 자국 (독성 변종은 녹색). 한 마리당 0.055초에 한 번만 크게
  bleed(z, p, dir, zone, kill) {
    const fx = this.c.effects; if (!fx) return;
    const now = performance.now(); if (!kill && now - z.bleedT < 55) return; z.bleedT = now;
    const k = Math.min(2.4, Math.sqrt(z.s)) * (kill ? 1.35 : 1) * (zone === 'head' ? 1.15 : 1), tox = z.variant === 'toxic';
    const C1 = tox ? 0x4f6e16 : 0x7c0d08, C2 = tox ? 0x2d420a : 0x420403;
    const R = () => Math.random() - 0.5, dx = dir ? dir.x : 0, dz = dir ? dir.z : 0;
    // 피를 넉넉하게: 맞은 쪽 분무 · 뒤로 뿜는 분무 · 포물선 방울 · 죽을 때는 줄기처럼 쏟아지는 피
    for (let i = 0; i < 4; i++) fx.emit(p, { vel: [-dx * 1.8 + R() * 1.1, 0.5 + R() * 0.8, -dz * 1.8 + R() * 1.1], life: 0.35 + Math.random() * 0.2, size: [0.12 * k, 0.75 * k], color: C1, opacity: 0.88, drag: 5, gravity: 2.5 });
    for (let i = 0; i < 4; i++) fx.emit(p, { vel: [dx * 4 + R() * 1.4, 0.4 + R() * 1, dz * 4 + R() * 1.4], life: 0.5, size: [0.14 * k, 1.05 * k], color: C1, opacity: 0.8, drag: 4, gravity: 3 });
    for (let i = 0, n = kill ? 34 : 18; i < n; i++) {
      const sp = 1 + Math.random() * 4.2, big = Math.random() < 0.35;
      fx.emit(p, { vel: [dx * sp + R() * 2.8, 0.8 + Math.random() * 2.8, dz * sp + R() * 2.8], life: 0.55 + Math.random() * 0.5, size: big ? [0.065 * k, 0.05 * k] : [0.034 * k, 0.026 * k], color: Math.random() < 0.7 ? C2 : C1, opacity: 1, gravity: 9.8, drag: 0.3 });
    }
    if (kill) for (let i = 0; i < 14; i++) {   // 쏟아지는 줄기
      const t = i / 14;
      fx.emit(p, { vel: [dx * (5 - t * 2) + R() * 0.5, 1.6 + t * 1.2 + R() * 0.4, dz * (5 - t * 2) + R() * 0.5], life: 0.7, size: [0.05 * k, 0.04 * k], color: C1, opacity: 1, gravity: 9.8, drag: 0.15 });
    }
    if (fx.physics) for (let j = 0, n = kill ? 3 : Math.random() < 0.8 ? 1 : 0; j < n; j++) {
      const f = 0.3 + Math.random() * 1.8 * Math.min(2, z.s);
      const g = fx.physics.ray({ x: p.x + dx * f + R() * 0.6, y: p.y + 0.3, z: p.z + dz * f + R() * 0.6 }, DOWN, 4 + z.s, null, PLAYER_QUERY);
      if (g) fx.bloodDecal(g.point, g.normal, (0.25 + Math.random() * 0.35) * k);
    }
  }
  // 터짐 (머리 · 기가 손): 큰 피 분무 + 살점 + 바닥 자국 여러 개. k = 크기 (기가 손 ≈ 7)
  gore(p, dir, k = 1, amt = 1) {
    const fx = this.c.effects; if (!fx) return;
    const R = () => Math.random() - 0.5, s = Math.sqrt(k);
    for (let i = 0; i < 6; i++) fx.emit(p, { vel: [dir.x * 2 * s + R() * 3 * s, 0.6 * s + Math.random() * 2 * s, dir.z * 2 * s + R() * 3 * s], life: 0.5 + Math.random() * 0.3, size: [0.15 * k, 0.9 * k], color: 0x6e0a06, opacity: 0.85, drag: 3.5, gravity: 3 });
    for (let i = 0; i < Math.round(40 * amt); i++) {
      const sp = (2 + Math.random() * 4) * s, sz = (0.03 + Math.random() * 0.05) * k;
      fx.emit(p, { vel: [dir.x * sp + R() * 4 * s, 1 + Math.random() * 3 * s, dir.z * sp + R() * 4 * s], life: 0.7 + Math.random() * 0.6, size: [sz, sz * 0.8], color: Math.random() < 0.5 ? 0x4a0605 : 0x7a1a12, opacity: 1, gravity: 9.8, drag: 0.3 });
    }
    if (k < 2) fx.chunks?.(p, dir, 10);
    if (fx.physics) for (let i = 0; i < 4; i++) {
      const g = fx.physics.ray({ x: p.x + R() * 2.5 * s, y: p.y + 0.5, z: p.z + R() * 2.5 * s }, DOWN, 6 + k * 2, null, PLAYER_QUERY);
      if (g) fx.bloodDecal(g.point, g.normal, (0.3 + Math.random() * 0.4) * s);
    }
    this.c.audio.noiseHit?.({ f0: 700, f1: 160, type: 'lowpass', q: 1, peak: 0.25, dec: 0.25 });
  }
  // 쓰러져 땅에 닿는 순간: 먼지 · 흔들림 · (사람 크기) 피 웅덩이
  thud(z) {
    const P = z.root.position, { effects, camera } = this.c;
    if (z.s > 1.5) {
      this.dust(P, z.s * 0.9, 12);
      effects.shake = Math.max(effects.shake, (z.D.shake || 0) * clamp(1 - P.distanceTo(camera.position) / (40 * z.s / 4), 0, 1));
      this.c.audio.thump?.(P.distanceTo(camera.position) * 0.5);
    } else {
      this.dust(P, 0.6, 4);
      if (!(z.burnT > 0)) effects.bloodPool?.(z.chest(_r));
    }
  }

  // ───── 대시 워커가 흘리는 점액 장판: 밟고 있는 동안 플레이어가 느려짐 (피해 없음) ─────
  dropSlime(P, r = rnd(1.35, 1.75)) { const L = this.addSlime(P, r); if (L) this.cs?.zSlime(L.p, r); }
  addSlime(P, r) {
    const g = this.ray({ x: P.x, y: P.y + 0.8, z: P.z }, DOWN, 2.5); if (!g || g.normal.y < 0.6) return null;
    let L = this.slimes.find(q => !q.on);
    if (!L) {
      if (this.slimes.length >= (LITE ? 6 : 12)) L = this.slimes.reduce((a, b) => a.t > b.t ? a : b);   // 꽉 차면 가장 오래된 것
      else {
        const m = new THREE.Mesh(this.slimeGeo ||= new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), slimeMat().clone()); m.renderOrder = 2; m.receiveShadow = true; this.c.scene.add(m);
        this.slimes.push(L = { m, p: V() });
      }
    }
    L.on = true; L.t = 0; L.life = 11; L.r = r; L.k = 0; L.p.set(g.point.x, g.point.y, g.point.z);
    L.m.visible = true; L.m.position.copy(L.p).addScaledVector(_w.set(g.normal.x, g.normal.y, g.normal.z), 0.02);
    L.m.quaternion.setFromUnitVectors(UPV, _w).multiply(_sq.setFromAxisAngle(UPV, Math.random() * 6.28));
    this.c.audio.noiseHit?.({ f0: 420, f1: 120, type: 'lowpass', q: 2, peak: 0.12 * clamp(1 - L.p.distanceTo(this.c.camera.position) / 25, 0, 1), dec: 0.3 });
    return L;
  }
  updateSlimes(dt) {
    const { player, effects } = this.c, pp = player.position(), fy = player.feetY();
    for (const L of this.slimes) {
      if (!L.on) continue;
      L.t += dt; if (L.t > L.life) { L.on = false; L.m.visible = false; continue; }
      const grow = 0.35 + 0.65 * (1 - Math.exp(-L.t * 5)), fade = clamp((L.life - L.t) / 2, 0, 1);
      L.m.scale.set(L.r * grow, 1, L.r * grow); L.m.material.opacity = 0.86 * fade;
      if ((L.k -= dt) <= 0) {   // 보글거리는 방울
        L.k = 0.35; const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * L.r * 0.7;
        effects.emit(_r.set(L.p.x + Math.cos(a) * d, L.p.y + 0.04, L.p.z + Math.sin(a) * d), { vel: [0, 0.35, 0], life: 0.5, size: [0.05, 0.15], color: 0x9fb03a, opacity: 0.55 * fade, drag: 1 });
      }
      if (!player.dead && player.grounded && Math.abs(fy - L.p.y) < 0.6 && Math.hypot(pp.x - L.p.x, pp.z - L.p.z) < L.r * 0.88 * grow) { if (!(player.mireT > 0)) this.c.onSlime?.(); player.mireT = 0.25; }
    }
  }

  // ───── 기가가 던지는 잔해 ─────
  newRock() {
    const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, seen = new Map();
    for (let i = 0; i < P.count; i++) {   // 같은 꼭짓점은 같은 만큼 울퉁불퉁하게
      const key = P.getX(i).toFixed(3) + ',' + P.getY(i).toFixed(3) + ',' + P.getZ(i).toFixed(3);
      let f = seen.get(key); if (f === undefined) { f = 0.7 + Math.random() * 0.45; seen.set(key, f); }
      P.setXYZ(i, P.getX(i) * f * 1.15, P.getY(i) * f * 0.8, P.getZ(i) * f);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.rockMat ||= new THREE.MeshStandardMaterial({ color: 0x7a746b, roughness: 0.95, flatShading: true }));
    const bar = this.barMat ||= new THREE.MeshStandardMaterial({ color: 0x4a2c1c, roughness: 0.7, metalness: 0.4 });
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4 + Math.random()), bar); b.position.set(rnd(-0.4, 0.4), rnd(-0.2, 0.4), rnd(-0.4, 0.4)); b.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); m.add(b); }
    m.castShadow = true; m.visible = false; this.c.scene.add(m);
    const R = { m, on: false, state: '', vel: V(), spin: V(), t: 0, r: 1 };
    this.rocks.push(R); return R;
  }
  makeRock(z) {
    const R = this.rocks.find(r => !r.on) || this.newRock();
    R.on = true; R.state = 'held'; R.t = 0; R.fake = false; R.tp = null; R.tslot = -1; R.r = rnd(0.9, 1.2) * z.s / 7; R.m.scale.setScalar(R.r); R.m.visible = true; R.m.rotation.set(rnd(0, 6), rnd(0, 6), 0);
    this.holdRock(R, z, z.throwSide);
    this.dust(R.m.position, 3, 8); this.c.audio.thump?.(R.m.position.distanceTo(this.c.camera.position) * 0.6);
    return R;
  }
  holdRock(R, z, sd) {
    const hk = sd > 0 ? 'handL' : 'handR', I = z.rig.info[hk];
    R.m.position.copy(z.rig.bone[hk].localToWorld(_r.copy(I.dir).multiplyScalar(I.len * 0.7)));
  }
  // 목표(플레이어 발 + 조금 흩어짐)까지 포물선. 날아가는 시간은 거리에 비례 (피할 틈)
  throwRock(R, z, tgt) {
    const p = R.m.position, aim = V(tgt.x + rnd(-1.5, 1.5), tgt.y + 0.3, tgt.z + rnd(-1.5, 1.5));
    const d = Math.hypot(aim.x - p.x, aim.z - p.z), t = clamp(d / 30, 0.9, 2.1), G = 18;
    R.vel.set((aim.x - p.x) / t, (aim.y - p.y) / t + 0.5 * G * t, (aim.z - p.z) / t); R.g = G;
    R.spin.set(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)); R.state = 'fly'; R.t = 0;
    R.tslot = z.tp ? z.tslot : -1; R.tp = z.tp ? z.tp.clone() : null; R.fake = !!z.puppet;
    this.c.audio.noiseHit?.({ f0: 380, f1: 110, type: 'bandpass', q: 1.2, peak: 0.35, dec: 0.7 });
    this.shakeAt(p, 0.35);
  }
  dropRock(R) { R.vel.set(0, -1, 0); R.g = 18; R.spin.set(rnd(-1, 1), 0, rnd(-1, 1)); R.state = 'fly'; R.t = 0; }
  updateRocks(dt) {
    const { effects, physics, player } = this.c;
    for (const R of this.rocks) {
      if (!R.on) continue;
      R.t += dt;
      if (R.state === 'fly') {
        const p = R.m.position;
        R.vel.y -= R.g * dt;
        const step = R.vel.length() * dt, dir = _w.copy(R.vel).normalize();
        const h = physics.ray({ x: p.x, y: p.y, z: p.z }, { x: dir.x, y: dir.y, z: dir.z }, step + R.r * 0.6, player.collider, PLAYER_QUERY);
        const pc = R.tp || player.position(), hitP = !R.fake && Math.hypot(pc.x - p.x, pc.z - p.z) < R.r + 0.7 && Math.abs(pc.y - p.y) < R.r + 1.2;
        if (h || hitP || R.t > 6) { if (h) p.set(h.point.x, h.point.y, h.point.z).addScaledVector(dir, -R.r * 0.5); this.rockImpact(R, hitP); continue; }
        p.addScaledVector(R.vel, dt);
        R.m.rotation.x += R.spin.x * dt; R.m.rotation.y += R.spin.y * dt; R.m.rotation.z += R.spin.z * dt;
        if (Math.random() < dt * 25) effects.emit(p, { vel: [0, 0.2, 0], life: 0.8, size: [0.4 * R.r, 1.4 * R.r], tex: 'dust', color: 0x8d8576, opacity: 0.4, drag: 2 });
      } else if (R.state === 'rest') {
        if (R.t > 8) R.m.position.y -= dt * 0.4 * R.r;
        if (R.t > 11) { R.on = false; R.m.visible = false; }
      }
    }
  }
  rockImpact(R, direct) {
    const p = R.m.position, { effects, camera, audio } = this.c;
    R.state = 'rest'; R.t = 0;
    const g = this.ray({ x: p.x, y: p.y + 1, z: p.z }, DOWN, 120); if (g) p.y = g.point.y + R.r * 0.45;   // 벽에 맞았어도 바닥까지 떨어뜨림
    this.dust(p, 5 * R.r, 16); this.shakeAt(p, 1.1);
    for (let i = 0; i < 14; i++) effects.emit(p, { vel: [(Math.random() - 0.5) * 12, 2 + Math.random() * 7, (Math.random() - 0.5) * 12], life: 0.8 + Math.random() * 0.5, size: [0.12, 0.1], tex: 'dust', color: 0x4a463f, gravity: 14 });
    audio.thump?.(p.distanceTo(camera.position) * 0.4); audio.actHit?.();
    if (R.fake) return;   // 참가자 화면의 돌: 모습만 (피해는 방장이)
    const tp = R.tp || this.tgt, d = Math.hypot(tp.x - p.x, tp.z - p.z), RR = 5.5 * R.r, sl = R.tslot ?? -1;
    if (direct) this.hurtPlayer(75, p, undefined, sl);
    else if (d < RR && Math.abs(tp.y - p.y) < 3) this.hurtPlayer(Math.max(12, 60 * (1 - d / RR)), p, 'blast', sl);
    // 떨어진 자리의 작은 좀비들도 깔림
    for (const z of this.list) if (z.alive && z.s < 1.5 && z.root.position.distanceTo(p) < 3.2 * R.r) z.hit(400, { blast: true, k: 1, dir: _w.copy(z.root.position).sub(p).setY(0.3).normalize() });
  }

  // 신음·포효 (합성음): 종류마다 음높이, 멀면 작게. 너무 자주 겹치지 않게
  groan(z, loud = 1, force = false) {
    const { audio, camera } = this.c; if (!audio.ok) return;
    if (!force && this.groanCd > 0) return;
    const d = z.root.position.distanceTo(camera.position), k = Math.min(1, 10 * Math.sqrt(z.s) / (10 * Math.sqrt(z.s) + d)) * loud;
    if (k < 0.04) return;
    this.groanCd = 0.35;
    if (audio.zombie?.(z.s > 3 ? 2 : z.s > 1.5 ? 1 : 0, Math.min(1.25, 0.75 * k), audio.at?.(z.root.position).pan, !z.alive)) return;
    const [f0, f1] = z.D.groan, j = rnd(0.85, 1.15), dur = rnd(0.5, 1.0) * (z.s > 1.5 ? 1.6 : 1) * (loud > 1.4 ? 1.5 : 1);
    audio.tone({ f0: f0 * j, f1: f1 * j, dec: dur, peak: 0.16 * k, type: 'sawtooth' });
    audio.tone({ f0: f0 * j * 1.5, f1: f1 * j * 1.2, dec: dur * 0.8, peak: 0.07 * k, type: 'square' });
    audio.noiseHit({ f0: 900 * j, f1: 300, type: 'bandpass', q: 1.5, peak: 0.22 * k, dec: dur });
  }
}
