// 급습 훈련 (처음 급습에 나갈 때 · 설정에서 다시 하기): 훈련장(world/raid/train.js)을 한 바퀴 돎
//   장비 → 조준 사격 → 권총과 움직이는 표적 → 엄폐 · 기울이기 → 암실 표적 식별 → 문 천천히 · 바로 · 부수기 → 섬광탄 진입
//   → 민간인 → 따르는 용의자 → 불응하는 용의자 → 교전 규칙 → 부위 부상 → 최종 시험(킬하우스)
//   T.tele: 건너뛰었거나 이어서 시작함 → 그 단계 자리(spawn)로 옮기고 장비를 채워 줌
import * as THREE from 'three';
import { PT } from '../world/raid/train.js';
import { SLOT_ORDER, WEAPONS } from '../weapons/config.js';
import { gunMesh } from '../weapons/gunSkins.js';
import { judge, RAID_STIMS, RAID_STIMS_MP } from './raidRules.js';
import { Parts, cnv } from './tutParts.js';
import { concat } from '../world/instancer.js';

export const TUT_AT = 'cf_tutAtR';   // 새로고침해도 하던 단계부터 (이 탭에서만)
const $id = (id) => document.getElementById(id), kt = (t, key, tb) => (k) => k.touch ? tb || t : `${t} ${k(key)}`, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, HP = PI / 2, WHO = '교관 세이블', pick = (L) => L[Math.floor(Math.random() * L.length)];
// 감점표: 실제 규칙(judge)에서 숫자를 가져옴
const far = { threat: 99, calm: 99, hot: false, warned: false, armed: true, going: false };
const RULES = [{ kind: 'civ', st: 'idle' }, { kind: 'sus', st: 'cuffed' }, { kind: 'sus', st: 'comply' }, { kind: 'sus', st: 'free', armed: false }, { kind: 'sus', st: 'free' }].map(q => judge({ ...far, ...q }));

// ───── 종이 표적 그림: 총 든 사람 · 휴대폰 든 민간인 · 사격용 윤곽 ─────
const person = (x, W, H, o) => {
  const cx = W / 2, sk = o.skin, body = (c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx - 74, H); x.lineTo(cx - 82, 190); x.quadraticCurveTo(cx - 80, 152, cx - 34, 142); x.lineTo(cx + 34, 142); x.quadraticCurveTo(cx + 80, 152, cx + 82, 190); x.lineTo(cx + 74, H); x.closePath(); x.fill(); };
  x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(90,80,60,.05)'); g.addColorStop(1, 'rgba(90,80,60,.22)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  body(o.top); x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.moveTo(cx + 20, 142); x.lineTo(cx + 34, 142); x.quadraticCurveTo(cx + 80, 152, cx + 82, 190); x.lineTo(cx + 74, H); x.lineTo(cx + 30, H); x.fill();
  if (o.zip) { x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, 146); x.lineTo(cx, H); x.stroke(); }
  if (o.shirt) { x.fillStyle = o.shirt; x.beginPath(); x.moveTo(cx - 22, 142); x.lineTo(cx, 186); x.lineTo(cx + 22, 142); x.fill(); }
  x.fillStyle = sk; x.fillRect(cx - 17, 112, 34, 36); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(cx - 17, 124, 34, 10); x.fillStyle = sk; x.beginPath(); x.ellipse(cx, 88, 34, 43, 0, 0, 7); x.fill();
  x.fillStyle = o.hair; if (o.beanie) { x.beginPath(); x.ellipse(cx, 66, 37, 30, 0, PI, 0); x.fill(); x.fillRect(cx - 38, 62, 76, 11); } else { x.beginPath(); x.ellipse(cx, 72, 38, 36, 0, PI * 0.97, PI * 0.03); x.fill(); if (o.long) { x.fillRect(cx - 39, 66, 13, 62); x.fillRect(cx + 26, 66, 13, 62); } }
  x.fillStyle = '#241c18'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 13, 90, 4, 3, 0, 0, 7); x.fill(); x.fillRect(cx + s * 13 - 8, 80 + (o.foe ? s * 0 : -2), 16, 3); } x.fillRect(cx - 9, 111, 18, 3); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(cx - 3, 92, 6, 12);
  const arm = (c, ax, ay, bx, by, w = 34) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }, hand = (hx, hy) => { x.fillStyle = sk; x.beginPath(); x.ellipse(hx, hy, 15, 14, 0, 0, 7); x.fill(); };
  if (o.foe) { arm(o.arm, cx - 70, 190, cx - 48, 262); arm(o.arm, cx - 48, 262, cx - 8, 236, 30); arm(o.arm, cx + 70, 190, cx + 50, 262); arm(o.arm, cx + 50, 262, cx + 12, 236, 30); hand(cx - 6, 232); hand(cx + 9, 238); x.fillStyle = '#17191b'; x.fillRect(cx - 14, 188, 28, 40); x.fillStyle = '#2d3135'; x.fillRect(cx - 11, 191, 22, 30); x.fillStyle = '#000'; x.beginPath(); x.arc(cx, 202, 6, 0, 7); x.fill(); x.strokeStyle = '#6a7177'; x.lineWidth = 2; x.stroke(); }
  else { arm(o.arm, cx - 70, 190, cx - 62, 286); hand(cx - 62, 296); arm(o.arm, cx + 70, 190, cx + 66, 256); arm(o.arm, cx + 66, 256, cx + 34, 214, 30); hand(cx + 32, 206); x.fillStyle = '#17191b'; x.fillRect(cx + 21, 166, 22, 42); x.fillStyle = '#9fd0e6'; x.fillRect(cx + 24, 170, 16, 32); }
};
const FOE = [{ foe: 1, skin: '#c99a78', hair: '#22262a', beanie: 1, top: '#3a4148', arm: '#434b53', zip: 1 }, { foe: 1, skin: '#a8765a', hair: '#1d1714', top: '#5a3230', arm: '#663a37', zip: 1 }, { foe: 1, skin: '#d8ae8c', hair: '#4a3626', top: '#40503a', arm: '#4b5c44', shirt: '#cfcabd' }];
const CIV = [{ skin: '#d9b08e', hair: '#3a2a1e', long: 1, top: '#6d86a4', arm: '#7a93b0', shirt: '#efece4' }, { skin: '#8d6048', hair: '#17120f', top: '#a3813f', arm: '#af8d4b', shirt: '#f0ece2' }];
const ring = (x, W, H) => { x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, W, H); x.fillStyle = '#23272a'; x.beginPath(); x.ellipse(W / 2, 84, 36, 46, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(W / 2 - 88, H - 22); x.lineTo(W / 2 - 90, 196); x.quadraticCurveTo(W / 2 - 84, 150, W / 2 - 26, 138); x.lineTo(W / 2 - 22, 116); x.lineTo(W / 2 + 22, 116); x.lineTo(W / 2 + 26, 138); x.quadraticCurveTo(W / 2 + 84, 150, W / 2 + 90, 196); x.lineTo(W / 2 + 88, H - 22); x.fill();
  x.strokeStyle = '#d8d2c0'; x.lineWidth = 2; for (const r of [18, 38, 60]) { x.beginPath(); x.ellipse(W / 2, 236, r, r * 1.25, 0, 0, 7); x.stroke(); } x.beginPath(); x.ellipse(W / 2, 86, 16, 20, 0, 0, 7); x.stroke(); };

export class RaidCourse {
  // c: { scene, physics, kit, raid, people, player, hud, injuries, weapons, level, audio, effects, stats }
  constructor(c) {
    this.c = c; this.gateI = -1; this.T = null; this.ev = {}; this.t = 0; this.root = new THREE.Group(); this.root.name = 'tutRaid'; this.items = []; this.targets = []; this.shut = {}; this.cols = []; this.wrong = 0; this.ready = []; this.run = null; this.result = null; this.equipped = false; this.amb = 1; if (c.light) { c.light.hemi.color.setHex(0xe4e9ec); c.light.hemi.groundColor.setHex(0xa8a49a); }
    const L = c.raid.doors.list, near = ([x, z]) => L.reduce((a, d) => { const p = c.raid.doors.center(d), k = Math.hypot(p.x - x, p.z - z); return !a || k < a[0] ? [k, d] : a; }, null)[1];
    const D = this.doors = PT.door.map(near); this.inner = L.filter(d => !D.includes(d));   // inner: 킬하우스 안쪽 문
    c.raid.gate = (d) => { const i = D.indexOf(d); return i > this.gateI && !(i > 8 && this.gateI >= 9) ? '앞 단계를 마치면 열 수 있습니다' : null; };
    c.raid.onDoor = (k, d) => this.door(k, D.indexOf(d)); c.raid.use = (eye, fwd) => this.aimItem(eye, fwd);
    c.people.onBad = (P, bad, dead, pts) => this.bad(P, bad, dead, pts); c.people.startScript(); c.people.exam = (s) => this.graded(s);
    this.C = this.put('C'); this.civ = this.put('civ'); this.A = this.put('A'); this.B = this.put('B');
    this.build(); c.scene.add(this.root); this.base = null;
  }
  put(k) {
    const P = this.c.people, at = ([x, z]) => ({ x, y: 0, z });
    if (k === 'civ') return P.place('civ', at(PT.civ), PI * 0.9, {});
    if (k === 'A') return P.place('plain', at(PT.sus), PI * 1.25, { hg: true, force: 'comply' });
    if (k === 'C') return P.place('plain', at(PT.flash), -HP, { hg: true, force: 'refuse', dmg: 5 });   // 섬광탄에 맞은 뒤에만 따름
    return P.place('armed', at(PT.sus2), PI, { hg: false, force: 'refuse', dmg: 6 });
  }
  grp(x, z, ry = 0, y = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.root.add(g); return g; }
  col(x, y, z, hx, hy, hz, ry = 0) { const k = this.c.physics.addStaticBox(x, y, z, hx, hy, hz, ry); this.cols.push(k); return k; }
  uncol(k) { const i = this.cols.indexOf(k); if (i >= 0) { this.cols.splice(i, 1); this.c.physics.world.removeCollider(k, false); } }
  // 집는 것 (F): 가까이서 보면 안내가 뜸
  item(x, y, z, label, act, go) { const it = { p: V(x, y, z), label, act, on: true, go: () => { it.on = false; this.c.audio.pickup(); go(); } }; this.items.push(it); return it; }
  aimItem(eye, fwd) { let b = null, bs = 0.62; for (const it of this.items) { if (!it.on) continue; const v = it.p.clone().sub(eye), d = v.length(); if (d > 2.4) continue; const s = v.dot(fwd) / d; if (s > bs) { bs = s; b = it; } } return b; }

  build() {
    const L = this.c.kit.lib, M = this.M = { steel: L.flat(0x4b5055, 0.5, 0.7), dark: L.flat(0x23272a, 0.6, 0.5), yel: L.flat(0xd0a01e, 0.6), red: L.flat(0xa83222, 0.6), olive: L.flat(0x3f4438, 0.8), cloth: L.flat(0x2c3136, 0.95), brass: L.flat(0xb8903c, 0.35, 0.8), wood: L.flat(0x7a5c3a, 0.85),
      stripe: cnv(256, 64, (x) => { x.fillStyle = '#d0a01e'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#17181a'; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 32, 64); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 48, 0); x.lineTo(i * 32 + 16, 64); x.fill(); } }),
      slat: cnv(64, 256, (x) => { for (let i = 0; i < 16; i++) { const g = x.createLinearGradient(0, i * 16, 0, i * 16 + 16); g.addColorStop(0, '#8b9196'); g.addColorStop(0.75, '#6a7075'); g.addColorStop(1, '#33383c'); x.fillStyle = g; x.fillRect(0, i * 16, 64, 16); } }, { metalness: 0.5, roughness: 0.5 }) };
    // ── 셔터: 단계를 마치면 말려 올라감 ──
    for (const id in PT.shut) { const [x, z, ax] = PT.shut[id], g = this.grp(x, z, ax === 'x' ? 0 : HP), m = new THREE.Group(); g.add(m); const p = new Parts(m); p.box(1.5, 2.12, 0.05, M.slat, 0, 1.06, 0).box(1.5, 0.14, 0.07, M.stripe, 0, 0.07, 0); p.done();
      const q = new Parts(g); for (const s of [-1, 1]) q.box(0.06, 2.2, 0.2, M.dark, s * 0.76, 1.1, 0); q.box(1.66, 0.32, 0.36, M.dark, 0, 2.28, 0); q.done(); const lm = new THREE.MeshBasicMaterial({ color: 0xff3a22, toneMapped: false }); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), lm); o.position.set(0.62, 2.28, s * 0.19); g.add(o); }
      this.shut[id] = { m, lm, k: 0, on: false, at: V(x, 1.2, z), col: this.col(x, 1.06, z, 0.75, 1.06, 0.05, ax === 'x' ? 0 : HP) }; }
    // ── 작업대: 소총 · 권총 · 섬광탄 · 탄창 ──
    { const [x, z] = PT.bench, y = 0.925, g = this.grp(x, z, 0, y), lay = (key, dx, dz, ry) => this.ready.push(gunMesh(key).then((m) => { m.rotation.set(0, HP, 0); const h = new THREE.Group(); h.add(m); h.rotation.x = -HP + 0.06; h.position.set(dx, 0.045, dz); const r = new THREE.Group(); r.rotation.y = ry; r.add(h); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(r); }).catch(() => {}));
      lay('rifle', -0.35, 0.05, 0.05); lay('pistol', 0.62, 0.02, 0.2); const p = new Parts(g); for (let i = 0; i < 3; i++) p.box(0.065, 0.03, 0.19, M.dark, -1.18 + i * 0.1, 0.018, 0.22, 0, 0.08 * i).cyl(0.032, 0.032, 0.13, M.olive, 0.98 + i * 0.1, 0.068, -0.12, 0, 0, 0, 14).cyl(0.012, 0.012, 0.03, M.steel, 0.98 + i * 0.1, 0.145, -0.12); p.done();
      this.gunIt = this.item(x, 1.0, z, '소총 · 권총 · 섬광탄 챙기기', '집기', () => { g.visible = false; this.equip(); this.T?.done(0); }); this.gunG = g; }
    // ── 옷걸이대에 걸린 방탄 장비 ──
    { const [x, z] = PT.locker, g = this.grp(x - 0.75, z, -HP), p = new Parts(g); p.cyl(0.2, 0.24, 0.04, M.dark, 0, 0.02, 0, 0, 0, 0, 20).cyl(0.02, 0.02, 1.55, M.steel, 0, 0.8, 0).box(0.44, 0.03, 0.03, M.steel, 0, 1.42, 0); p.done();
      const v = new THREE.Group(); g.add(v); const q = new Parts(v); q.box(0.36, 0.42, 0.07, M.cloth, 0, 1.17, 0.1).box(0.36, 0.42, 0.06, M.cloth, 0, 1.17, -0.1).box(0.4, 0.2, 0.2, M.cloth, 0, 1.08, 0); for (const s of [-1, 1]) q.box(0.07, 0.05, 0.24, M.cloth, s * 0.13, 1.4, 0); for (let i = 0; i < 3; i++) q.box(0.095, 0.17, 0.045, M.olive, -0.11 + i * 0.11, 1.08, 0.155).box(0.1, 0.05, 0.05, M.dark, -0.11 + i * 0.11, 1.16, 0.157); q.box(0.2, 0.07, 0.012, M.dark, 0, 1.3, 0.14).box(0.09, 0.05, 0.004, M.steel, 0, 1.3, 0.148);
      q.add(new THREE.SphereGeometry(0.145, 22, 14, 0, PI * 2, 0, PI * 0.56), M.cloth, 0, 1.6, 0).box(0.05, 0.05, 0.05, M.dark, 0, 1.68, 0.13).cyl(0.045, 0.045, 0.05, M.dark, 0.14, 1.57, 0, 0, 0, HP, 14).cyl(0.045, 0.045, 0.05, M.dark, -0.14, 1.57, 0, 0, 0, HP, 14); q.done();
      this.vestIt = this.item(x - 0.75, 1.2, z, '방탄조끼 · 헬멧 입기', '입기', () => { v.visible = false; this.armor(); this.T?.done(1); }); this.vestG = v; }
    // ── 표적 ──
    const R = PT.range, B = PT.bar, K = PT.dark; R.tgt.forEach(([x, z], i) => this.target('r' + i, x, z, 0, ring)); [0, 1, 2].forEach(i => this.target('m' + i, R.mov[1] + 1 + i, R.mov[0], 0, (x, W, H) => person(x, W, H, FOE[i]), { rail: true }));
    this.target('L', ...B.tL, 0, (x, W, H) => person(x, W, H, FOE[0])); this.target('R', ...B.tR, 0, (x, W, H) => person(x, W, H, FOE[1])); this.target('C', ...B.tC, 0, ring, { low: true });
    K.foe.forEach(([x, z, ry], i) => this.target('f' + i, x, z, ry, (g, W, H) => person(g, W, H, FOE[i]))); K.civ.forEach(([x, z, ry], i) => this.target('n' + i, x, z, ry, (g, W, H) => person(g, W, H, CIV[i]), { civ: true }));
    this.dress();
    // ── 브리핑 상황판 ──
    { const [x, z] = PT.board, m = cnv(1024, 576, (c, W, H) => { c.fillStyle = '#0d1418'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffb84a'; c.fillRect(0, 0, W, 10); c.font = '800 58px Arial'; c.fillText('RULES OF ENGAGEMENT', 48, 92); c.fillStyle = 'rgba(255,184,74,.35)'; c.fillRect(48, 116, W - 96, 3);
        [['1', 'IDENTIFY YOUR TARGET', 'Hands. Waist. Weapon.'], ['2', 'WARN FIRST', 'Shout before you shoot.'], ['3', 'FORCE ONLY AGAINST A THREAT', 'Raised weapon, or shots fired.'], ['4', 'RESTRAIN AND REPORT EVERYONE', 'Suspects and civilians alike.'], ['5', 'SECURE EVERY WEAPON', 'No room is clear until it is empty.']].forEach(([n, a, b], i) => { const y = 176 + i * 80; c.fillStyle = '#ffb84a'; c.font = '800 44px Arial'; c.fillText(n, 56, y + 12); c.fillStyle = '#eef3f5'; c.font = '700 34px Arial'; c.fillText(a, 110, y - 4); c.fillStyle = '#90a4ae'; c.font = '400 25px Arial'; c.fillText(b, 110, y + 30); }); }, {}, true);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.86), m); s.position.set(x - 0.02, 1.62, z); s.rotation.y = -HP; this.root.add(s); }
  }

  // ───── 벽 · 천장 소품: 배관 · 덕트 · 감시 카메라 · 소화기 · 타이어 벽 · 고무 탄막 · 포스터 · 번호 (움직이지 않음 · 벽에 붙어 있어 충돌 없음) ─────
  dress() {
    const { M } = this, p = new Parts(this.root), L = this.c.kit.lib, W = L.flat(0xc9cdd0, 0.55, 0.35), RB = L.flat(0x1d1f21, 0.96), wt = L.flat(0xe9ebea, 0.6), Y = 3.03;
    // 덕트 · 배관: [x0, z0, x1, z1, 굵기(0 = 가는 관 두 줄)]
    for (const [x0, z0, x1, z1, s] of [[13.4, -11.6, 13.4, 19.6, 0.4], [4.6, 20.4, 4.6, 27.6, 0.36], [-3.55, 8.4, -3.55, 19.6, 0.36], [-13.5, -9.6, -13.5, 19.6, 0.4], [-13.5, -19.6, -13.5, -10.4, 0.36], [-13.6, 27.5, 3.6, 27.5, 0.36], [3.6, -11.6, 3.6, -2.4, 0], [3.6, -19.6, 3.6, -12.4, 0], [4.35, -11.6, 4.35, 19.6, 0]]) {
      const ax = x0 === x1, len = Math.abs(ax ? z1 - z0 : x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, bx = (l, h, y, m, o = 0) => p.box(ax ? h : l, h * 0.72, ax ? l : h, m, cx + (ax ? 0 : o), y, cz + (ax ? o : 0));
      if (s) { bx(len, s, Y - s * 0.4, W); for (let q = -len / 2 + 0.7; q < len / 2; q += 1.5) bx(0.05, s + 0.05, Y - s * 0.4, M.steel, q); for (let q = -len / 2 + 1.6; q < len / 2 - 0.6; q += 3) p.box(ax ? 0.24 : 0.5, 0.02, ax ? 0.5 : 0.24, M.dark, cx + (ax ? 0 : q), Y - s * 0.77, cz + (ax ? q : 0)); }
      else for (const [d, r, m] of [[0, 0.045, M.red], [0.13, 0.03, W]]) p.cyl(r, r, len, m, cx + (ax ? -d : 0), Y - 0.12, cz + (ax ? 0 : d), ax ? HP : 0, 0, ax ? 0 : HP, 10); }
    // 감시 카메라 (까만 반구)
    for (const [x, z] of [[8.6, 25.6], [10.6, 17.6], [0, 17.4], [-2.6, -4.6], [2.6, -9.6], [-1, -17.4], [-11.6, -12.2], [-6, -5.6], [-11.4, 2.6], [-9, 12], [-5.4, 26]]) { p.cyl(0.12, 0.12, 0.05, wt, x, Y - 0.02, z, 0, 0, 0, 18); p.add(new THREE.SphereGeometry(0.095, 16, 8, 0, PI * 2, HP, HP), M.dark, x, Y - 0.045, z); }
    // 소화기 [x, z, 벽에서 나오는 방향]
    for (const [x, z, ry] of [[12.4, 19.76, PI], [3.78, 9.6, -HP], [3.78, -3.4, -HP], [-4.22, -11.4, -HP], [-13.72, 3.4, HP], [-13.72, 18.2, HP], [3.6, 20.22, 0]]) { const c = Math.cos(ry), s = Math.sin(ry), at = (d, u) => [x + s * d + c * u, z + c * d - s * u]; const [a, b] = at(0.09, 0); p.cyl(0.07, 0.07, 0.36, M.red, a, 1.18, b, 0, 0, 0, 16).cyl(0.035, 0.066, 0.06, M.red, a, 1.39, b, 0, 0, 0, 16).cyl(0.018, 0.018, 0.08, M.steel, a, 1.45, b).box(0.05, 0.025, 0.12, M.dark, a, 1.5, b, 0, ry).box(0.2, 0.05, 0.02, M.steel, x, 1.28, z, 0, ry); }
    // 타이어 벽 (탄 막이): [x, z, 줄 수, 층, 방향]
    const tyre = new THREE.TorusGeometry(0.235, 0.095, 8, 20); for (const [x, z, n, h, ax] of [[-11.2, -19.5, 5, 5, 'x'], [-13.55, 11.4, 4, 4, 'z'], [-0.9, -19.5, 4, 3, 'x']]) for (let i = 0; i < n; i++) for (let k = 0; k < h; k++) p.add(tyre, RB, x + (ax === 'x' ? i * 0.665 : ((i + k) % 3) * 0.02), 0.095 + k * 0.187, z + (ax === 'z' ? i * 0.665 : ((i + k) % 3) * 0.02), HP, 0, i * 1.3 + k);
    // 고무 탄막 (매단 판)
    for (const [x, z, w, ry] of [[-13.82, -14.4, 3.4, HP], [-4.14, 12.4, 4.6, -HP], [-13.82, 14.9, 3, HP]]) { for (let i = 0; i < Math.round(w / 0.42); i++) { const u = (i + 0.5) * 0.42 - w / 2; p.box(0.4, 1.75, 0.025, RB, x + Math.sin(ry) * (0.05 + (i % 2) * 0.018), 1.55, z + u, 0, ry); } p.box(w, 0.05, 0.06, M.steel, x + Math.sin(ry) * 0.06, 2.46, z, 0, ry); }
    p.done(false);
    // 포스터 · 번호: 한 장(1024)에 모아 그려 한 번에 표시
    const cells = [], S = 256, tx = (c, t, x, y, f, col, a = 'center') => { c.font = f; c.fillStyle = col; c.textAlign = a; c.fillText(t, x, y); }, post = (h, b, col) => (c) => { c.fillStyle = '#ece8dc'; c.fillRect(0, 0, S, S * 1.4); c.fillStyle = col; c.fillRect(10, 10, S - 20, 88); tx(c, h[0], S / 2, 48, '900 34px Arial', '#fff'); tx(c, h[1], S / 2, 84, '900 34px Arial', '#fff'); b(c); };
    const sil = (c, x, y, k, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y - 40 * k, 13 * k, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 24 * k, y + 50 * k); c.lineTo(x - 26 * k, y - 8 * k); c.quadraticCurveTo(x - 24 * k, y - 24 * k, x, y - 25 * k); c.quadraticCurveTo(x + 24 * k, y - 24 * k, x + 26 * k, y - 8 * k); c.lineTo(x + 24 * k, y + 50 * k); c.fill(); };
    const P1 = post(['CHECK', 'THE HANDS'], (c) => { sil(c, 74, 190, 1.35, '#a83222'); c.fillStyle = '#111'; c.fillRect(66, 176, 16, 34); c.fillRect(66, 176, 40, 10); sil(c, 182, 190, 1.35, '#3b5f86'); c.fillStyle = '#f4f4f4'; c.fillRect(174, 172, 15, 28); tx(c, 'THREAT', 74, 290, '800 22px Arial', '#a83222'); tx(c, 'NO THREAT', 182, 290, '800 22px Arial', '#3b5f86'); tx(c, 'LOOK BEFORE YOU SHOOT', S / 2, 334, '700 17px Arial', '#333'); }, '#23282c');
    const P2 = post(['SMOOTH', 'IS FAST'], (c) => { ['OPEN A CRACK', 'READ THE ROOM', 'CALL IT OUT', 'THEN MOVE IN'].forEach((t, i) => { c.fillStyle = '#d9731a'; c.beginPath(); c.arc(40, 138 + i * 52, 17, 0, 7); c.fill(); tx(c, String(i + 1), 40, 146 + i * 52, '900 23px Arial', '#fff'); tx(c, t, 70, 146 + i * 52, '800 20px Arial', '#23282c', 'left'); }); tx(c, 'TF-09 CQB TRAINING', S / 2, 346, '700 15px Arial', '#666'); }, '#d9731a');
    const P3 = post(['LIVE FIRE', 'SAFETY'], (c) => { ['FINGER OFF THE TRIGGER', 'MUZZLE DOWNRANGE', 'EARS AND EYES ON', 'KNOW YOUR TARGET'].forEach((t, i) => { c.strokeStyle = '#a83222'; c.lineWidth = 5; c.strokeRect(22, 124 + i * 52, 26, 26); c.beginPath(); c.moveTo(27, 137 + i * 52); c.lineTo(34, 145 + i * 52); c.lineTo(46, 124 + i * 52); c.stroke(); tx(c, t, 62, 144 + i * 52, '800 15px Arial', '#23282c', 'left'); }); tx(c, 'RANGE OFFICER HAS FINAL SAY', S / 2, 346, '700 14px Arial', '#666'); }, '#a83222');
    const num = (n) => (c) => { c.clearRect(0, 0, S, S * 1.4); tx(c, n, S / 2, S * 1.05, '900 300px Arial', '#e8ecee'); }, defs = [P1, P2, P3, num('1'), num('2'), num('3'), num('4')];
    const cv = document.createElement('canvas'); cv.width = S * 4; cv.height = Math.ceil(S * 1.4) * 2; const x = cv.getContext('2d'), CH = Math.ceil(S * 1.4); defs.forEach((f, i) => { x.save(); x.translate(i % 4 * S, Math.floor(i / 4) * CH); x.beginPath(); x.rect(0, 0, S, CH); x.clip(); f(x); x.restore(); });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, alphaTest: 0.35 });
    const put = (i, px, y, z, ry, w) => { const g = new THREE.PlaneGeometry(w, w * 1.4), uv = g.attributes.uv, cx = i % 4, cy = Math.floor(i / 4); for (let k = 0; k < 4; k++) uv.setXY(k, (cx + uv.getX(k)) / 4, 1 - (cy + 1 - uv.getY(k)) / 2); cells.push([g, new THREE.Matrix4().makeRotationY(ry).setPosition(px, y, z)]); };
    put(2, 4.11, 1.75, 24.4, HP, 0.62); put(0, 9.6, 1.72, 20.1, 0, 0.62); put(1, 3.9, 1.75, 18.9, -HP, 0.62); put(0, -3.9, 1.75, 9.4, HP, 0.62); put(1, 0.6, 1.75, -1.9, 0, 0.62); put(0, -0.4, 1.75, -6.9, 0, 0.62); put(1, 1.4, 1.75, -11.9, 0, 0.62); put(0, -8.6, 1.75, -9.9, 0, 0.62); put(1, -8.4, 1.75, -1.9, 0, 0.62); put(2, 13.86, 1.8, 18.4, -HP, 0.7);
    PT.range.lanes.forEach((q, i) => put(3 + i, q, 2.45, PT.range.line + 0.93, 0, 0.23)); [[-13.86, -5.6], [-13.86, 1.2], [-13.86, 8.6]].forEach(([q, z], i) => put(3 + i, q + 0.012, 0.52, z, HP, 0.56));
    this.root.add(new THREE.Mesh(concat(cells), mat));
  }

  // ───── 표적: 옆으로 돌아 숨어 있다가(edge) 돌아서 앞을 보임. 맞은 구멍은 그 종이에 그림 ─────
  target(id, x, z, ry, draw, { low = false, civ = false, rail = false } = {}) {
    const { M } = this, y = low ? 0.42 : 0.86, g = this.grp(x, z, ry), c = document.createElement('canvas'); c.width = 256; c.height = 384; const cx = c.getContext('2d'), paint = () => { draw(cx, 256, 384); cx.strokeStyle = 'rgba(60,50,30,.5)'; cx.lineWidth = 6; cx.strokeRect(0, 0, 256, 384); }; paint();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), arm = new THREE.Group(); g.add(arm);
    const p = new Parts(g); if (rail) p.box(0.34, 0.1, 0.2, M.dark, 0, 0.16, 0).cyl(0.02, 0.02, y - 0.16, M.steel, 0, 0.16 + (y - 0.16) / 2, 0); else p.box(0.42, 0.05, 0.42, M.dark, 0, 0.025, 0).box(0.12, 0.12, 0.12, M.steel, 0, 0.1, 0).cyl(0.02, 0.02, y, M.steel, 0, y / 2, 0); p.done();
    const q = new Parts(arm); q.box(0.6, 0.03, 0.03, M.wood, 0, y + 0.02, -0.02).box(0.6, 0.03, 0.03, M.wood, 0, y + 0.86, -0.02).box(0.03, 0.86, 0.03, M.wood, -0.28, y + 0.44, -0.02).box(0.03, 0.86, 0.03, M.wood, 0.28, y + 0.44, -0.02); q.done(); const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.87, 0.012), [M.wood, M.wood, M.wood, M.wood, face, M.wood]); sheet.position.set(0, y + 0.44, 0.004); sheet.castShadow = sheet.receiveShadow = true; arm.add(sheet);
    const T = { id, x, z, ry, y, g, arm, cx, tex, paint, civ, rail, k: 1, up: false, col: null, dirty: false }; arm.rotation.y = HP; this.targets.push(T); return T;
  }
  tg(id) { return this.targets.find(t => t.id === id); }
  show(id, on = true) {
    const T = this.tg(id); if (!T || T.up === on) return; T.up = on; if (on) { if (T.dirty) { T.paint(); T.tex.needsUpdate = true; T.dirty = false; } T.col = this.col(T.x, T.y + 0.44, T.z, 0.29, 0.435, 0.03, T.ry); } else if (T.col) { this.uncol(T.col); T.col = null; }
    this.c.audio.door?.('latch', 0.4, 'metal');
  }
  hideAll() { for (const T of this.targets) if (T.up) this.show(T.id, false); }
  // 총알이 닿음 → 표적이면 true (벽 흔적 대신 종이에 구멍)
  hit(collider, wh) {
    const T = this.targets.find(q => q.col && q.col.handle === collider?.handle); if (!T || !T.up) return false;
    const dx = wh.point.x - T.x, dz = wh.point.z - T.z, u = dx * Math.cos(T.ry) - dz * Math.sin(T.ry), v = wh.point.y - T.y, px = (u / 0.58 + 0.5) * 256, py = (1 - v / 0.87) * 384; T.cx.fillStyle = '#d9d2c0'; T.cx.beginPath(); T.cx.arc(px, py, 6.5, 0, 7); T.cx.fill(); T.cx.fillStyle = '#0c0d0e'; T.cx.beginPath(); T.cx.arc(px, py, 4, 0, 7); T.cx.fill(); T.tex.needsUpdate = true; T.dirty = true;
    this.onHit?.(T); return true;
  }
  score() { this.c.stats.hits++; this.c.hud.hitmarker(false, false); this.c.audio.hitMetal?.(12); }

  // ───── 셔터 ─────
  open(id, quiet = false) { const S = this.shut[id]; if (!S || S.on) return; S.on = true; S.lm.color.setHex(0x4dff6a); this.uncol(S.col); if (!quiet) this.c.audio.door?.('open', 0.8, 'metal'); }

  // ───── 장비 ─────
  bare() { const { weapons: W, player } = this.c; this.base ||= new Set(W.banned); W.hidden = true; W.banned = new Set(SLOT_ORDER); document.body.classList.add('tutBare'); this.ar = player.armorMax; player.armor = 0; }
  equip() { const { weapons: W, hud } = this.c; if (this.equipped) return; this.equipped = true; this.gunG.visible = false; this.gunIt.on = false; W.banned = new Set(this.base); W.hidden = false; W.refill(); document.body.classList.remove('tutBare'); hud.buildSlots?.(); W.select(SLOT_ORDER[0]); }
  armor() { this.vestG.visible = false; this.vestIt.on = false; this.c.player.armor = this.c.player.armorMax; this.c.hud.toast('방탄 장비 착용', 1.2); }
  outfit() { this.equip(); this.vestG.visible = false; this.vestIt.on = false; this.c.weapons.refill(); }

  // ───── 문 조작 결과 (raid.js): 'open' | 'close' | 'locked' | 'nudge' | 'ram:break' | 'ram:kick' | 'ram:hold' ─────
  door(k, i) {
    const T = this.T, id = T?.step?.id, D = this.doors[i]; if (!id || i < 0) return;
    if (id === 'slow' && i === 0 && !T.is(0) && (k === 'open' || k.startsWith('ram'))) { this.c.raid.doors.go(D, 0, 3); this.c.hud.toast('지금은 톡 누르지 말고, 누르고 있어 천천히 여세요', 2); }
    if (id === 'fast' && i === 1 && (k === 'open' || k.startsWith('ram'))) T.done(0);
    if (id === 'ram' && i === 2) { T.done(0); if (k === 'ram:break') T.done(1); }
  }
  // 잘못 쏨: 지금 단계의 사람이 죽었으면 다시 세움 (시험 중에는 점수로만)
  bad(P, bad, dead, pts) {
    if (this.run) return;
    this.note = { t: 6, s: `<b class="tcBad">부당한 무력 사용</b> ${bad[0]} — 실제 작전이면 <b>${pts}점</b>${dead ? ` (다치기만 했으면 ${bad[1]}점)` : ''}` }; if (this.T) this.T.dirty = true;
    if (!dead) return;
    const k = ['civ', 'A', 'B', 'C'].find(q => this[q] === P), live = { civ: 'civ', A: 'sus', B: 'sus2', C: 'flash' }[k];
    if (k && this.T?.step?.id === live) this.again = { k, t: 3.2 };
  }

  // ───── 최종 시험: 킬하우스 ─────
  examStart() {
    const { people, raid, weapons, player, injuries } = this.c; this.gateI = 10; this.result = null; this.run = { on: false, t: 0 };
    for (const P of [...people.list]) people.unplace(P); this.civ = this.A = this.B = this.C = null; people.events = []; people.cuffs = 16; people.time = 0; people.done = false; people.clearLeft = null; people.fireOpen = false; people.scripted = true; people.tac?.reset?.();
    for (const d of [this.doors[9], this.doors[10], ...this.inner]) { d.broken || raid.doors.go(d, 0, 6); }
    // 사람: 용의자 3~4 · 민간인 2 — 방마다 섞고 서로 떨어뜨림
    const S = [...PT.kill.spots].sort(() => Math.random() - 0.5), used = [], n = {}, spot = (max) => { const s = S.find(q => !used.includes(q) && (n[q[0]] || 0) < max && used.every(u => Math.hypot(u[1] - q[1], u[2] - q[2]) > 2.6)) || S.find(q => !used.includes(q)); used.push(s); n[s[0]] = (n[s[0]] || 0) + 1; return s; }, room = (s) => this.c.level.raid.rooms.find(r => r.name === s[0]);
    const put = (kind, o) => { const s = spot(o.max || 1), r = room(s), f = this.c.physics.freeSpot(V(s[1], 0, s[2]), 1.4); return people.place(kind, { x: f.x, y: 0, z: f.z }, Math.atan2(-((r.x0 + r.x1) / 2 - f.x), -((r.z0 + r.z1) / 2 - f.z)) + (Math.random() - 0.5), { ...o, room: r, live: true }); };
    const N = 3 + (Math.random() < 0.5 ? 1 : 0); for (let i = 0; i < N; i++) put(i % 2 ? 'armed' : 'plain', { hg: i % 2 ? Math.random() < 0.4 : true, dmg: 7, trait: i === 0 ? 'coward' : i === 1 ? 'normal' : pick(['coward', 'normal', 'normal', 'fanatic']), hide: i === 0 || Math.random() < 0.4 }); put('civ', { max: 2 }); put('civ', { max: 2 });
    this.examN = people.list.length; weapons.refill(); injuries.reset(); player.stims = RAID_STIMS; player.health = player.healthMax; player.armor = player.armorMax;
  }
  examTick(dt) {
    const R = this.run, p = this.c.player.position(), K = PT.kill, ins = p.x < K.x1 - 0.1 && p.x > K.x0 && p.z > K.z0 && p.z < K.z1; if (!R || R.end) return;
    if (!R.on && ins) { R.on = true; this.c.people.time = 0; this.c.people.scripted = false; this.c.hud.waveBanner?.('최종 시험 시작', true); this.c.audio.radio?.(); }
    if (R.on) R.t += dt;
  }
  graded(s) { if (!this.run) return; this.run.end = true; this.result = { ...s, time: Math.round(this.run.t), T: this.c.people.tally() }; this.c.audio.objDone?.(); }
  died() { if (this.run && !this.result) { this.c.hud.toast('시험 중 쓰러짐 — 처음부터 다시', 2.6); this.examStart(); if (this.T) { this.T.v = this.T.v.map(() => 0); this.T.dirty = true; } return true; } }

  update(dt) {
    this.t += dt; if (this.c.light) { const e = this.c.player.currEye, dk = e.z < 8 && e.z > -2 && Math.abs(e.x) < 4, out = e.x < -14 ? 0.55 : 1; this.amb += ((dk ? 0.06 : out) - this.amb) * Math.min(1, dt * 2.2); this.c.light.amb = 0.85 * this.amb; }   // 훈련장은 밝게, 암실만 어둡게
    const ease = (k) => k * k * (3 - 2 * k);
    for (const id in this.shut) { const S = this.shut[id]; if (S.on && S.k < 1) { S.k = Math.min(1, S.k + dt / 1.3); S.m.scale.y = Math.max(0.03, 1 - 0.97 * ease(S.k)); S.m.position.y = 2.12 * (1 - S.m.scale.y); } }
    for (const T of this.targets) { const w = T.up ? 0 : 1; if (Math.abs(T.k - w) > 0.001) { T.k += Math.sign(w - T.k) * Math.min(Math.abs(w - T.k), dt * 7); T.arm.rotation.y = HP * ease(T.k); }
      if (T.rail && T.up) { const [, a, b] = PT.range.mov, L = b - a, s = (this.t * 1.15 + (T.ph ||= 0)) % (2 * L); T.x = a + (s < L ? s : 2 * L - s); T.g.position.x = T.x; T.col.setTranslation({ x: T.x, y: T.y + 0.44, z: T.z }); } }
    if (this.note && (this.note.t -= dt) <= 0) { this.note = null; if (this.T) this.T.dirty = true; }
    if (this.again && (this.again.t -= dt) <= 0) {
      const k = this.again.k; this.again = null; this.c.people.unplace(this[k]); this[k] = this.put(k);
      if (this.T) { this.T.v = this.T.v.map(() => 0); this.T.dirty = true; } this.c.hud.toast('다시 해 봅시다 — 먼저 외치기', 2);
    }
  }
  dispose() { const r = this.c.raid; r.gate = r.onDoor = r.use = this.c.people.onBad = this.c.people.exam = null; this.c.people.scripted = false; for (const k of this.cols) this.c.physics.world.removeCollider(k, false); this.root.removeFromParent(); document.body.classList.remove('tutBare'); }
}

export function raidSteps(c, C) {
  const { player, injuries, people, hud, weapons, raid, comms, audio } = c, st = {}, P0 = SLOT_ORDER, pos = () => player.position(), dr = PT.door;
  const say = (t, sec, keep) => { if (!keep) comms.clearRadio(); comms.triggerRadioComms(WHO, t, sec); }, ads = () => weapons.adsAmount() > 0.55;
  const note = (s) => (k) => C.note ? C.note.s : s(k);
  const seen = (P) => P.st === 'comply' || P.st === 'cuffed', calm = (T, P, w, b = 0) => { if (seen(P)) T.done(b); if (P.cuffed) T.done(b + 1); if (P.reported) T.done(b + 2); if (w && P.weapon?.collected) T.done(b + 3); };   // 외치기 → 수갑 → 보고 → 무기
  const S = (x, z, yaw = 0) => ({ x, z, yaw }), doorAt = (i, d = 1.2) => dr[i][2] === 'x' ? [dr[i][0], dr[i][1] + d] : [dr[i][0] + d, dr[i][1]];
  const hits = (ids, i, ok) => { C.onHit = (t) => { if (!ids.includes(t.id)) return; if (ok && !ok(t)) return; C.score(); C.show(t.id, false); C.T.add(i); }; };
  const L = [
    { id: 'gear', title: '장비실', tasks: [{ t: kt('작업대의 총과 섬광탄 챙기기', 'F') }, { t: kt('방탄조끼와 헬멧 입기', 'F') }], hl: ['tInteract'], spawn: S(...PT.start), hold: 0.8,
      text: (k) => `노란 표시를 따라가 물건을 보고 ${k('F', '집기')}를 누르세요. 현장 진압은 <b>소음기 소총 · 소음 권총 · 섬광탄</b>으로 나갑니다.`,
      enter: (T) => { C.bare(); T.at([PT.bench[0], PT.bench[1] + 1], '작업대'); say('TF-09 진압 훈련장이다. 나는 교관 세이블. 여기서는 빨리 쏘는 놈보다 안 쏠 줄 아는 놈이 살아남는다. 장비부터 챙겨라.', 7); },
      tick: (dt, T) => { const w = !T.is(0) ? [PT.bench[0], PT.bench[1] + 1] : !T.is(1) ? [PT.locker[0] - 1.6, PT.locker[1]] : null; if (w && T.pt?.[0] !== w[0]) T.at(w, T.is(0) ? '방탄 장비' : '작업대'); }, onSkip: () => C.outfit() },
    { id: 'aim', title: '조준 사격', tasks: [{ t: '2번 사로에 서기' }, { t: '조준해서 표적 맞히기', n: 3 }], hl: (T) => T.is(0) ? ['tAds', 'tFire'] : null, spawn: S(6, 19), at: PT.range.stand, atName: '2번 사로',
      text: (k) => `${k('우클릭', '조준')}을 누르고 있으면 조준합니다. 그냥 쏘면 빠르지만 흩어지고, 조준하면 느리지만 정확합니다. <b>두세 발씩 끊어</b> 쏘세요. 표적은 8 · 14 · 20m에서 돌아섭니다.`,
      enter: () => { C.open('range'); C.hideAll(); say('셔터 열었다. 2번 사로. 표적은 돌아설 때만 적이다.', 4); st.n = -1; hits(['r0', 'r1', 'r2'], 1, () => { if (ads()) return true; hud.toast('조준한 채로 쏘세요', 1.4); return false; }); },
      tick: (dt, T) => { const s = PT.range.stand; if (T.near(s, 1.5)) { T.done(0); T.at(null); } if (T.is(0) && !T.is(1) && st.n !== T.v[1]) { st.n = T.v[1]; st.w = 0.7; } if (st.w > 0 && (st.w -= dt) <= 0) C.show('r' + Math.min(2, T.v[1])); } },
    { id: 'move', title: '권총 · 움직이는 표적', tasks: [{ t: kt('권총으로 바꾸기', '2', '권총으로 바꾸기 (무기)') }, { t: '권총으로 움직이는 표적 맞히기', n: 3 }, { t: kt('재장전', 'R') }], hl: (T) => !T.is(0) ? ['tWeapon'] : !T.is(1) ? ['tAds', 'tFire'] : ['tReload'], spawn: S(...PT.range.stand),
      text: (k) => `소총 탄이 떨어졌을 때는 재장전보다 ${k('2', '무기')}로 권총을 꺼내는 편이 빠릅니다. 재장전하면 <b>쓰던 탄창은 버립니다</b>.`,
      enter: () => { C.open('range', true); C.hideAll(); say('권총으로 바꿔. 이번 표적은 가만히 안 있는다.', 4); hits(['m0', 'm1', 'm2'], 1, () => { if (weapons.current === P0[1]) return true; hud.toast('권총으로 바꿔서 쏘세요', 1.4); return false; }); C.tg('m1').ph = 6; C.tg('m2').ph = 13; if (weapons.current === P0[1]) weapons.select(P0[0]); },
      tick: (dt, T) => { if (weapons.current === P0[1]) { if (!T.is(0)) { T.done(0); [0, 1, 2].forEach(i => C.show('m' + i)); } } if (T.is(1) && weapons.reloadT > 0) T.done(2); } },
    { id: 'lean', title: '엄폐 · 기울이기', tasks: [{ t: kt('왼쪽으로 기울여 쏘기', 'Q', '왼쪽으로 기울여 쏘기 (◀)') }, { t: kt('오른쪽으로 기울여 쏘기', 'E', '오른쪽으로 기울여 쏘기 (▶)') }, { t: kt('앉아서 낮은 구멍으로 쏘기', 'C', '앉아서 낮은 구멍으로 쏘기') }], hl: (T) => !T.is(0) ? ['tLeanL', 'tFire'] : !T.is(1) ? ['tLeanR', 'tFire'] : ['tCrouch', 'tFire'], spawn: S(2.8, 17, HP),
      text: (k) => `벽 뒤 발 자리에 서서 ${k.or('<kbd>Q</kbd> <kbd>E</kbd>를 누르고 있으면', '<b class="tKey">◀</b> <b class="tKey">▶</b>를 누르고 있으면')} 몸을 기울입니다. 총과 얼굴만 내놓으니 맞을 곳이 줄어듭니다. 몸이 벽 밖으로 나오면 엄폐가 아닙니다.`,
      enter: () => { C.open('bar'); C.hideAll(); st.k = -1; say('모퉁이에서 몸을 다 내놓는 건 표적이 되겠다는 소리다. 기울여서 쏴.', 5);
        C.onHit = (t) => { const i = ['L', 'R', 'C'].indexOf(t.id); if (i < 0) return; const l = raid.lean, ok = i === 0 ? l < -0.45 : i === 1 ? l > 0.45 : player.crouched; if (!ok) { hud.toast(i === 2 ? '앉은 자세로 쏘세요' : `벽 뒤에 서서 ${i ? '오른쪽' : '왼쪽'}으로 기울인 채 쏘세요`, 1.8); return; } C.score(); C.show(t.id, false); C.T.done(i); }; },
      tick: (dt, T) => { const i = T.v.findIndex(v => !v); if (i < 0 || i === st.k) return; st.k = i; const w = ['L', 'R', 'C'][i]; C.show(w); T.at(PT.bar[w], ['왼쪽 발 자리', '오른쪽 발 자리', '가운데 구멍'][i]); } },
    { id: 'dark', title: '암실 · 표적 식별', tasks: [{ t: kt('손전등 켜기', 'T') }, { t: '총 든 표적만 맞히기', n: 3 }], hl: (T) => T.is(0) ? ['tFire'] : ['tLight'], spawn: S(2, 9.6), hold: 1.2,
      text: note((k) => `어두운 곳은 ${k('T', '손전등')}으로 비춥니다. 비추는 동안에는 상대도 이쪽을 봅니다. 쏘기 전에 <b>손에 든 것</b>을 확인하세요. 휴대폰을 든 표적은 민간인입니다.`),
      enter: (T) => { C.open('dark'); C.hideAll(); C.wrong = 0; T.at(PT.shut.dark.slice(0, 2), '암실'); ['f0', 'f1', 'f2', 'n0', 'n1'].forEach(i => C.show(i)); say('불 꺼진 방이다. 손부터 봐. 총이면 쏘고, 전화기면 지나가라.', 5);
        C.onHit = (t) => { if (t.civ) { C.wrong++; audio.detect?.(true); C.note = { t: 5, s: '<b class="tcBad">민간인 표적을 쐈습니다</b> 실제 작전이면 큰 감점입니다. 빛을 비추고 손을 먼저 보세요.' }; T.dirty = true; return; } if (t.id[0] !== 'f') return; C.score(); C.show(t.id, false); T.add(1); }; },
      tick: (dt, T) => { if (raid.lightOn) T.done(0); if (T.pt && pos().z < 7.4) T.at(null); } },
    { id: 'slow', title: '문 천천히 열기', tasks: [{ t: kt('누르고 있어 조금씩 열기', 'F') }, { t: '안으로 들어가기' }], hl: ['tInteract'], spawn: S(dr[0][0], dr[0][1] + 1.6), at: doorAt(0), atName: '문 1', hold: 0.5, gate: 0,
      text: (k) => `문을 보고 ${k('F', '문')}를 <b>누르고 있으면</b> 조금씩 열립니다. 소리가 거의 안 나고, 벌어진 틈으로 안을 먼저 살필 수 있습니다.`,
      enter: () => say('다음은 문이다. 현장 진압에서 사람이 가장 많이 죽는 자리다. 틈으로 먼저 봐라.', 5), tick: (dt, T) => { if (Math.abs(C.doors[0].a) > 0.45) T.done(0); if (pos().z < dr[0][1] - 0.5) { T.done(0); T.done(1); } } },
    { id: 'fast', title: '문 바로 열기', tasks: [{ t: kt('톡 눌러 활짝 열기', 'F') }, { t: '다음 방으로' }], hl: ['tInteract'], spawn: S(dr[1][0], dr[1][1] + 1.6), at: doorAt(1), atName: '문 2', hold: 0.5, gate: 1,
      text: (k) => `${k('F', '문')}를 <b>톡</b> 누르면 문이 한 번에 활짝 열립니다. 빠르지만 소리가 나서 안에 있는 사람이 눈치챕니다. 다시 톡 누르면 닫힙니다.`,
      tick: (dt, T) => { if (pos().z < dr[1][1] - 0.5) { T.done(0); T.done(1); } } },
    { id: 'ram', title: '잠긴 문 부수기', tasks: [{ t: kt('문이 잠겼는지 확인', 'F') }, { t: kt('배터링 램으로 부수기', 'G') }, { t: '다음 방으로' }], hl: (T) => T.is(0) ? ['tMelee'] : ['tInteract'], spawn: S(dr[2][0], dr[2][1] + 1.6), at: doorAt(2), atName: '문 3', hold: 0.5, gate: 2,
      text: (k) => `잠긴 문은 ${k('G', '램')} 배터링 램으로 부숩니다. 나무문은 한두 번, 철문은 몇 번 더 쳐야 합니다. 문이 터지면 안에 있던 용의자가 잠깐 기가 꺾이지만, 큰 소리에 모두 알아챕니다.`,
      enter: () => say('잠겼으면 열쇠 찾지 말고 부숴.', 3), tick: (dt, T) => { if (C.doors[2].broken) { T.done(0); T.done(1); } if (pos().z < dr[2][1] - 0.5) T.done(2); } },
    { id: 'flash', title: '섬광탄 진입', tasks: [{ t: '문을 열고 안으로 섬광탄 던지기' }, { t: kt('들어가서 외치기', 'F') }, { t: kt('수갑 채우기 (길게)', 'F') }], hl: (T) => T.is(0) ? ['tInteract'] : ['tWeapon', 'tFire'], spawn: S(dr[3][0] + 1.6, dr[3][1], HP), at: doorAt(3), atName: '섬광탄 방', hold: 1.2, gate: 3,
      text: note((k) => k.touch ? '안에 권총을 든 용의자가 있습니다. 문을 조금 열고 <b class="tKey">무기</b>로 섬광탄을 골라 <b class="tKey">사격</b>으로 던지세요. 섬광에 맞으면 잠깐 앞을 못 보고, 이때 외치면 거의 따릅니다. 던진 뒤에는 <b>눈을 돌리세요</b>.' : `안에 권총을 든 용의자가 있습니다. 문을 조금 열고 ${k('5')}로 섬광탄을 꺼내 ${k('클릭')}으로 던지세요. 섬광에 맞으면 잠깐 앞을 못 보고, 이때 외치면 거의 따릅니다. 던진 뒤에는 <b>눈을 돌리세요</b>.`),
      enter: () => { weapons.state.flash.count = Math.max(2, weapons.state.flash.count); say('안에 한 명, 무장했다. 섬광탄 먼저. 던지고 고개 돌려.', 4); },
      tick: (dt, T) => { const P = C.C; if (weapons.state.flash.count < 1 && !T.is(0)) { st.fl = (st.fl || 0) + dt; if (st.fl > 4) { st.fl = 0; weapons.state.flash.count = 2; hud.toast('섬광탄 다시 받음', 1.2); } } if (P.d.stun > 0.5) { T.done(0); P.force = 'comply'; } if (T.pt && pos().x < dr[3][0] - 0.4) T.at(null); if (P.st === 'dead' && !P.killBad) { T.done(0); T.done(1); T.done(2); } if (seen(P)) { T.done(0); T.done(1); } if (P.cuffed) T.done(2); }, onSkip: () => people.settle(C.C) },
    { id: 'civ', title: '민간인 확보', tasks: [{ t: kt('외치기', 'F') }, { t: kt('수갑 채우기 (길게)', 'F') }, { t: kt('본부에 보고', 'F') }], hl: ['tInteract'], spawn: S(dr[4][0], dr[4][1] - 1.6, PI), at: doorAt(4, -1.2), atName: '상황 1', hold: 1.2, gate: 4,
      text: note((k) => `노란 테두리 안이 <b>남은 용의자 · 민간인 수</b>입니다. 사람을 보고 ${k('F', '외치기')}로 외치면 손을 듭니다. 가까이 가서 <b>길게</b> 눌러 묶고, 한 번 더 눌러 보고하세요. 민간인도 묶어야 안전합니다.`),
      enter: () => { $id('raidLeft')?.classList.add('tutHl2'); say('이번 방은 민간인이다. 쏘지 마라. 누구든 묶고, 누구든 보고한다.', 5); }, tick: (dt, T) => { if (T.pt && pos().z > dr[4][1] + 0.4) T.at(null); calm(T, C.civ); }, leave: () => $id('raidLeft')?.classList.remove('tutHl2'), onSkip: () => people.settle(C.civ) },
    { id: 'sus', title: '용의자 체포', tasks: [{ t: kt('외치기', 'F') }, { t: kt('수갑 (길게)', 'F') }, { t: kt('보고', 'F') }, { t: kt('무기 회수 (길게)', 'F') }], hl: ['tInteract'], spawn: S(dr[5][0], dr[5][1] - 1.6, PI), at: doorAt(5, -1.2), atName: '상황 2', hold: 1.2, gate: 5,
      text: note((k) => `사복 용의자는 민간인과 비슷해 보이니 <b>손과 허리</b>를 보세요. 먼저 ${k('F', '외치기')}로 경고합니다. 따르면 무기를 버리니 수갑을 채우고 보고한 뒤, 떨어진 무기도 회수하세요.`),
      tick: (dt, T) => { if (T.pt && pos().z > dr[5][1] + 0.4) T.at(null); calm(T, C.A, true); }, onSkip: () => people.settle(C.A) },
    { id: 'sus2', title: '불응하는 용의자', tasks: [{ t: kt('외쳐서 경고', 'F') }, { t: '제압하기' }, { t: kt('보고', 'F') }, { t: kt('무기 회수 (길게)', 'F') }], hl: (T) => T.is(0) && !T.is(1) ? ['tFire', 'tAds'] : ['tInteract'], spawn: S(dr[6][0], dr[6][1] - 1.6, PI), at: doorAt(6, -1.2), atName: '상황 3', hold: 1.4, gate: 6,
      text: note((k) => `경고를 듣고도 총을 들면 <b>불응</b>입니다. 이때는 <b>사살해도 됩니다</b>. 경고한 뒤 맞서면 ${k('클릭', '사격')}로 제압하고, 쓰러진 용의자도 보고와 무기 회수를 하세요. 체포와 정당한 사살은 점수가 거의 같습니다.`),
      enter: () => { weapons.refill(); say('이번 놈은 말을 안 듣는다. 엄폐물 잡고, 경고 한 번. 총구가 올라오면 끝내라.', 5); }, tick: (dt, T) => { const P = C.B; if (T.pt && pos().z > dr[6][1] + 0.4) T.at(null); if (P.yells || (P.st === 'dead' && !P.killBad)) T.done(0); if (P.cuffed || (P.st === 'dead' && !P.killBad)) T.done(1); if (P.reported && !P.killBad) T.done(2); if (P.weapon?.collected && !P.killBad) T.done(3); }, onSkip: () => people.settle(C.B) },
    { id: 'brief', title: '브리핑실', tasks: [{ t: '상황판 앞으로 가기' }], spawn: S(dr[7][0], dr[7][1] - 1.6, PI), at: [1.6, 24], atName: '상황판', hold: 0.3, gate: 7,
      text: () => '상황 훈련은 여기까지입니다. 최종 시험 전에 교전 규칙을 확인합니다.', enter: () => say('잘했다. 브리핑실로 들어와라.', 3), tick: (dt, T) => { if (T.near([1.6, 24], 1.7)) T.done(0); } },
    { id: 'roe', title: '교전 규칙', next: '알겠습니다', gate: 7, spawn: S(1.6, 24, -HP),
      text: () => `쏘면 안 되는 사람을 쏘면 점수가 깎입니다. 하나라도 있으면 S 등급은 없습니다. 단, <b>적이 한 번이라도 발포하면(빗나가도) 그 뒤로는 항복했거나 중상이어도 사살할 수 있습니다</b>. 아래는 적이 아직 쏘지 않았을 때입니다.<span class="tcRoe"><i>쏜 상대</i><i>다침</i><i>사망</i>${RULES.map(r => `<b>${r[0].replace(' 사격', '').replace('경고 없이', '경고하지 않은 용의자')}</b><u>${r[1]}</u><u>${r[2]}</u>`).join('')}</span>` },
    { id: 'hurt', title: '부위 부상', tasks: [{ t: kt('주사기로 치료', 'X') }], hl: ['tHeal'], hold: 1.6, gate: 7, spawn: S(1.6, 24, -HP),
      text: (k) => `체력 막대 옆 사람 그림에서 붉은 곳이 다친 부위이고, 심할수록 진합니다. <b>팔</b>: 재장전이 느려지고 반동이 커집니다. <b>다리</b>: 느려지고 점프를 못 합니다. ${k('X', '치료')} 주사기 하나면 모두 낫습니다. 주사기는 혼자 ${RAID_STIMS}개, 멀티에서는 한 사람에 ${RAID_STIMS_MP}개입니다.`,
      enter: () => { player.stims = Math.max(player.stims, RAID_STIMS); player.health = Math.min(player.health, player.healthMax * 0.55); injuries.reset(); injuries.v.armR = 0.9; injuries.v.legL = 0.3; injuries.apply(); hud.damage(0.4, 14); audio.hurt?.(); say('마지막 하나. 다친 몸이 어떤 느낌인지 알아 둬라. 주사기를 써.', 4); },
      tick: (dt, T) => { if (!injuries.any) T.done(0); }, onSkip: () => { injuries.reset(); player.health = player.healthMax; } },
    { id: 'exam', title: '최종 시험 · 킬하우스', tasks: [{ t: '서쪽 별관으로 들어가기 (A 또는 B 문)' }, { t: '안의 사람 모두 확보하기' }, { t: '남은 보고 · 무기 회수' }], hl: null, spawn: S(...PT.kill.in, HP), hold: 2.4, gate: 10,
      text: () => '누가 용의자인지, 외쳤을 때 따를지 알 수 없습니다. 배운 순서대로 하세요. <b>틈으로 보기 → 외치기 → 묶거나 제압하기 → 보고 → 무기 회수</b>. 들어가는 순간부터 시간을 재고, 실제 작전과 같은 규칙으로 채점합니다.',
      enter: (T) => { C.examStart(); T.at(pos().x < -14.6 ? doorAt(9) : [dr[8][0] + 1.2, dr[8][1]], pos().x < -14.6 ? '킬하우스 A 문' : '별관으로'); say('킬하우스다. 안에 몇 명인지는 말 안 해준다. 끝나면 점수로 이야기하자.', 6); },
      tick: (dt, T) => { C.examTick(dt); const R = C.run; if (T.pt && !R.on && T.pt[0] > -14 && pos().x < -14.4) T.at(doorAt(9), '킬하우스 A 문'); if (R.on) { if (!T.is(0)) { T.done(0); T.at(null); } } if (people.clearLeft != null && R.on) T.done(1); if (C.result) { T.done(0); T.done(1); T.done(2); } }, onSkip: () => { C.run = null; } },
  ];
  // 모든 단계 공통: 앞 셔터 · 문 열어 두기, 건너뛰었으면 그 자리로
  const SH = [['range', 'aim'], ['bar', 'lean'], ['dark', 'dark']];
  L.forEach((s, i) => { const go = s.enter; s.enter = (T) => {
    C.T = T; C.onHit = null; if (i) { try { sessionStorage.setItem(TUT_AT, s.id); } catch (e) {} } C.gateI = Math.max(C.gateI, s.gate ?? -1); if (s.id !== 'exam') C.run = null;
    if (T.tele && i) {
      C.outfit(); for (const [id, at] of SH) if (i > L.findIndex(q => q.id === at)) C.open(id, true); const D = C.doors, g = (s.gate ?? 0) - 1; for (let k = 0; k <= Math.min(g, 8); k++) { const d = D[k]; if (d.locked && !d.broken) raid.doors.breakOpen(d); if (Math.abs(d.a) < 0.5) raid.doors.go(d, 1.6, 6); }
      if (s.id === 'exam') { const d = D[8]; if (Math.abs(d.a) < 0.5) raid.doors.go(d, 1.6, 6); }
      for (const [q, k] of [['C', 'flash'], ['civ', 'civ'], ['A', 'sus'], ['B', 'sus2']]) if (C[q] && i > L.findIndex(e => e.id === k) && !C[q].reported && s.id !== 'exam') people.settle(C[q]);
      player.respawn(); player.stims = RAID_STIMS;
    }
    go?.(T); }; });
  return L;
}
