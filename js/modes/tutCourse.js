// 훈련소의 움직이는 것: 차단봉 · 철문 · 포탑 · 부상 장치 · 표적 · 감염체 우리 · 집을 물건 · 깃발 · 교관과 동료
//   맵(땅 · 건물 · 소품)은 world/zone/camp.js, 훈련 순서와 글은 modes/tutBasic.js
import * as THREE from 'three';
import { SLOT_ORDER, WEAPONS } from '../weapons/config.js';
import { gunMesh } from '../weapons/gunSkins.js';
import { turretModel } from '../assets/facilities.js';
import { LITE } from '../settings.js';
import { PT } from '../world/zone/camp.js';
import { Avatar } from '../net/avatars.js';
import { Parts, cnv } from './tutParts.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, HP = PI / 2, rnd = (a, b) => a + Math.random() * (b - a);

export class CampCourse {
  // c: { scene, physics, kit, player, weapons, strike, zombies, hud, audio, effects, level, camera, stats, comms, tpl, hurt(dmg, from) }
  constructor(c) {
    this.c = c; this.Y = c.level.camp.y; this.root = new THREE.Group(); this.root.name = 'tutCourse'; this.cols = []; this.items = []; this.targets = []; this.gates = {}; this.cages = {}; this.anims = []; this.pack = [];
    this.t = 0; this.fails = 0; this.level = 0; this.wild = [];
    this.build(); c.scene.add(this.root);
  }
  gy(x, z) { return this.c.level.ground(x, z); }
  spot(x, z, yaw = 0, dy = 0) { return { x, y: this.gy(x, z) + 0.02 + dy, z, yaw }; }
  col(x, y, z, hx, hy, hz, ry = 0) { const k = this.c.physics.addStaticBox(x, y, z, hx, hy, hz, ry); this.cols.push(k); return k; }
  uncol(k) { const i = this.cols.indexOf(k); if (i < 0) return; this.cols.splice(i, 1); this.c.physics.world.removeCollider(k, false); }
  grp(x, z, ry = 0, y = this.Y) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.root.add(g); return g; }
  // 집거나 누르는 것 (E): use() 가 true 를 돌려주면 다시 못 씀
  item(x, y, z, label, use, act = '집기') { const it = { type: 'use', pos: V(x, y, z), label, act, enabled: false, use: () => { if (use(it) !== false) it.enabled = false; } }; this.c.level.interactables.push(it); this.items.push(it); return it; }

  build() {
    const L = this.c.kit.lib, Y = this.Y;
    const M = this.M = {
      steel: L.flat(0x4b5055, 0.5, 0.7), dark: L.flat(0x23272a, 0.6, 0.5), yel: L.flat(0xd0a01e, 0.6), red: L.flat(0xa83222, 0.6), white: L.flat(0xe2ded2, 0.7), olive: L.flat(0x4c5238, 0.75), wood: L.flat(0x7a5c3a, 0.85), brass: L.flat(0xb8903c, 0.35, 0.8),
      stripe: cnv(256, 64, (x) => { x.fillStyle = '#d0a01e'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#17181a'; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 32, 64); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 48, 0); x.lineTo(i * 32 + 16, 64); x.fill(); } }),
      rw: cnv(256, 32, (x) => { x.fillStyle = '#e6e2d8'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#b02a1e'; for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 32, 32); }),
      net: cnv(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.strokeStyle = 'rgba(186,190,188,.95)'; x.lineWidth = 3; for (let i = -4; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 128, 128); x.moveTo(i * 32 + 128, 0); x.lineTo(i * 32, 128); x.stroke(); } }, { transparent: true, side: THREE.DoubleSide, depthWrite: false, metalness: 0.4 }),
    };
    M.net.map.wrapS = M.net.map.wrapT = THREE.RepeatWrapping; M.net.map.repeat.set(5, 3); this.lampM = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

    // ── 정문 차단봉 ──
    { const [x, z] = PT.gate, g = this.grp(x + 3.55, z), p = new Parts(g); p.box(0.42, 1.1, 0.42, M.yel, 0, 0.55, 0).box(0.46, 0.12, 0.46, M.dark, 0, 1.12, 0); p.done();
      const arm = new THREE.Group(); arm.position.set(0, 0.98, 0.27); g.add(arm); const q = new Parts(arm); q.box(6.9, 0.11, 0.06, M.rw, -3.5, 0, 0).box(0.7, 0.24, 0.12, M.dark, 0.35, 0, 0); for (let i = 0; i < 8; i++) q.box(0.03, 0.62, 0.02, M.white, -0.9 - i * 0.78, -0.34, 0); q.box(6.6, 0.03, 0.02, M.white, -3.5, -0.64, 0); q.done();
      this.gates.gate = { arm, k: 0, on: false, col: this.col(x, Y + 1.5, z + 0.27, 3.6, 1.5, 0.12), boom: true, at: V(x, Y + 1, z), lamp: this.lamp(g, 0, 1.26, 0) }; }
    // ── 옆으로 밀리는 철문 ──
    const slide = (id, x, z, ry, w) => { const g = this.grp(x, z, ry), h = 2.4, m = new THREE.Group(); g.add(m); const p = new Parts(m); for (const s of [-1, 1]) p.box(0.07, h, 0.07, M.steel, s * w / 2, h / 2 + 0.06, 0); for (const y of [0.12, h * 0.5, h]) p.box(w, 0.07, 0.07, M.steel, 0, y, 0); p.box(w, h - 0.1, 0.003, M.net, 0, h / 2 + 0.05, 0); p.box(w * 0.62, 0.34, 0.03, M.stripe, 0, 1.5, 0.03); p.done();
      const q = new Parts(g); for (const s of [-1, 1]) q.box(0.14, 2.8, 0.14, M.dark, s * (w / 2 + 0.1), 1.4, 0.14); q.box(w * 2 + 0.3, 0.05, 0.1, M.steel, w / 2, 0.02, 0.02); q.done(); this.gates[id] = { m, w: w + 0.05, k: 0, on: false, col: null, mk: () => this.col(x, Y + 1.5, z, w / 2 + 0.05, 1.5, 0.08, ry), at: V(x, Y + 1.2, z), lamp: this.lamp(g, -(w / 2 + 0.1), 2.9, 0.14) }; this.gates[id].col = this.gates[id].mk(); };
    slide('lane', 3.1, 20.1, 0, 3.5); slide('range', ...PT.range.gate, HP, 4.3); slide('deck', ...PT.deck.gate, HP, 3.9); slide('rifle', ...PT.rifle.gate, 0, 3.9); slide('drop', ...PT.drop.gate, 0, 4.3); slide('final', ...PT.final.gate, HP, 4.7);
    // 부상 훈련장 뒷문: 붉은 강철 문
    { const [x, z] = PT.hut.door, g = this.grp(x + 0.16, z, HP), m = new THREE.Group(); g.add(m); const p = new Parts(m); p.box(1.7, 2.5, 0.07, M.red, 0, 1.25, 0).box(1.5, 0.3, 0.02, M.stripe, 0, 1.3, 0.045); for (const y of [0.3, 0.8, 1.8, 2.2]) p.box(1.6, 0.05, 0.03, M.dark, 0, y, 0.045); p.done(); this.gates.hut = { m, w: 1.75, k: 0, on: false, col: null, mk: () => this.col(x + 0.1, Y + 1.5, z, 0.1, 1.5, 1), at: V(x, Y + 1.2, z), lamp: this.lamp(g, 0, 2.75, 0.06) }; this.gates.hut.col = this.gates.hut.mk(); }

    // ── 포복 구간 포탑 ──
    this.tur = PT.lane.tur.map(([x, z], i) => { const T = turretModel(false, true); T.g.position.set(x, Y + 0.12, z); T.head.rotation.y = PI; this.root.add(T.g); T.ph = i * PI; T.fireT = i * 0.05; T.sp = 0; return T; }); this.turOn = false;

    // ── 부상 장치: 발판 + 옆에 선 타격기 + 숫자판 ──
    { const [x, z] = PT.hut.plate, g = this.grp(x, z), p = new Parts(g); p.box(1.5, 0.05, 1.5, M.steel, 0, 0.045, 0); for (const s of [-1, 1]) p.box(1.5, 0.055, 0.12, M.stripe, 0, 0.045, s * 0.69).box(0.12, 0.055, 1.26, M.stripe, s * 0.69, 0.045, 0);
      p.box(0.5, 0.16, 0.5, M.dark, 0, 0.08, 1.95).box(0.2, 1.5, 0.2, M.yel, 0, 0.85, 1.95).box(0.34, 0.42, 0.62, M.dark, 0, 1.3, 1.78).cyl(0.075, 0.075, 0.5, M.steel, 0, 1.3, 1.3, HP).cyl(0.1, 0.1, 0.08, M.red, 0, 1.3, 1.08, HP).box(0.5, 0.36, 0.08, M.dark, 0, 2.0, 1.92); p.done();
      this.num = document.createElement('canvas'); this.num.width = 128; this.num.height = 96; this.numT = new THREE.CanvasTexture(this.num); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.29), new THREE.MeshBasicMaterial({ map: this.numT, toneMapped: false })); s.position.set(0, 2.0, 1.875); s.rotation.y = PI; g.add(s);
      this.col(x, Y + 1.1, z + 1.8, 0.24, 1.1, 0.3); this.muz = V(x, Y + 1.3, z + 1.0); this.showNum('--', '#ffb84a'); }
    // 주사기 보관함 (벽) — 뚜껑이 위로 열림
    { const [x, z] = PT.hut.stim, g = this.grp(x, z, 0, Y + 1.32), p = new Parts(g); p.box(0.66, 0.5, 0.03, M.white, 0, 0, -0.1).box(0.66, 0.03, 0.2, M.white, 0, 0.25, 0).box(0.66, 0.03, 0.2, M.white, 0, -0.25, 0).box(0.03, 0.5, 0.2, M.white, -0.33, 0, 0).box(0.03, 0.5, 0.2, M.white, 0.33, 0, 0); p.done();
      const lid = new THREE.Group(); lid.position.set(0, 0.26, 0.1); g.add(lid); const f = cnv(256, 192, (c) => { c.fillStyle = '#e6e3da'; c.fillRect(0, 0, 256, 192); c.fillStyle = '#b4281c'; c.fillRect(108, 34, 40, 120); c.fillRect(68, 74, 120, 40); c.fillStyle = '#33363a'; c.font = '800 24px Arial'; c.textAlign = 'center'; c.fillText('STIM', 128, 182); }); const l = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.5, 0.025), [M.white, M.white, M.white, M.white, f, M.white]); l.position.y = -0.25; l.castShadow = true; lid.add(l);
      this.stims = [-0.18, 0, 0.18].map((o) => { const q = new THREE.Group(); q.position.set(o, -0.02, -0.02); g.add(q); const s = new Parts(q); s.cyl(0.026, 0.026, 0.2, M.white, 0, 0, 0, 0, 0, 0, 12).cyl(0.03, 0.03, 0.05, M.red, 0, 0.09, 0, 0, 0, 0, 12).cyl(0.014, 0.014, 0.07, M.steel, 0, 0.15, 0, 0, 0, 0, 8).cyl(0.02, 0.006, 0.06, M.yel, 0, -0.13, 0, 0, 0, 0, 8); s.done(); return q; });
      this.lid = { g: lid, k: 0, on: false }; this.stimIt = this.item(x, Y + 1.3, z + 0.35, '치료 주사기 챙기기', () => { this.lid.on = true; this.c.audio.door?.('open', 0.5, 'metal'); setTimeout(() => { this.stims[1].visible = false; }, 260); this.c.player.stims = Math.max(1, this.c.player.stims); this.c.audio.pickup(); this.onStim?.(); }); }

    // ── 표적 (맞으면 넘어갔다 다시 섬) ──
    { const s = new THREE.Shape(); s.moveTo(-0.24, 0); s.lineTo(0.24, 0); s.lineTo(0.27, 0.62); s.quadraticCurveTo(0.24, 0.76, 0.09, 0.79); s.lineTo(0.09, 0.84); s.absarc(0, 0.97, 0.14, -0.9, PI + 0.9, false); s.lineTo(-0.09, 0.79); s.quadraticCurveTo(-0.24, 0.76, -0.27, 0.62); s.closePath();
      this.tg = { body: new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 14 }), ring: new THREE.RingGeometry(0.09, 0.125, 28), dot: new THREE.CircleGeometry(0.045, 20), face: L.flat(0xe9e4d6, 0.55, 0.2), red: new THREE.MeshBasicMaterial({ color: 0xd8402a }) };
      for (const [x, z] of PT.range.tgt) this.target('pistol', x, z, 0); for (const [x, z] of [[-86, -5], [-89, -0.5], [-85, 9.5], [-92, 3.5]]) this.target('rifle', x, z, HP); }

    // ── 감염체 우리 ──
    this.cage('one', ...PT.range.cage, 0, 2.6, 2.6); PT.rifle.pens.forEach(([x, z], i) => this.cage('rifle' + i, x, z, HP, 4.6, 3)); PT.drop.pens.forEach(([x, z], i) => this.cage('drop' + i, x, z, HP, 4.6, 3)); PT.final.pens.forEach(([x, z], i) => this.cage('final' + i, x, z, HP, 4.6, 3));

    // ── 탁자 위 물건 ──
    const TY = Y + 1.02;
    this.table('pistol', PT.range.table, SLOT_ORDER[1], 0, () => { this.arm(1); this.onPick?.('gun'); }, '권총 집기', TY);
    this.ammo('pistolAmmo', PT.range.ammo, 0, () => { this.giveAmmo(SLOT_ORDER[1], 4); this.onPick?.('ammo'); }, '권총 탄창 챙기기', TY);
    this.nades('nade', PT.range.nade, 0, () => { this.giveNades(); this.onPick?.('nade'); }, TY);
    this.table('rifle', PT.rifle.table, SLOT_ORDER[0], HP, () => { this.arm(2); this.onPick?.('gun'); }, '소총 집기', TY);
    this.ammo('rifleAmmo', PT.rifle.ammo, HP, () => { this.giveAmmo(SLOT_ORDER[0], 5); this.giveAmmo(SLOT_ORDER[1], 4); this.onPick?.('ammo'); }, '소총 탄창 챙기기', TY);
    this.nades('nade2', PT.rifle.nade, HP, () => { this.giveNades(); this.onPick?.('nade'); }, TY);

    // ── 깃발: 상자 → 언덕 위 깃대 ──
    { const fm = cnv(384, 240, (x) => { x.fillStyle = '#2f3a2b'; x.fillRect(0, 0, 384, 240); x.fillStyle = '#d0a01e'; x.beginPath(); x.moveTo(0, 0); x.lineTo(118, 120); x.lineTo(0, 240); x.fill(); x.strokeStyle = '#d0a01e'; x.lineWidth = 12; x.beginPath(); x.moveTo(60, 0); x.lineTo(178, 120); x.lineTo(60, 240); x.stroke(); x.fillStyle = '#ece6d4'; x.textAlign = 'center'; x.font = '900 92px Arial'; x.fillText('09', 284, 134); x.font = '800 25px Arial'; x.fillText('TASK FORCE', 284, 176); }, { side: THREE.DoubleSide, roughness: 0.85 }); this.flagM = fm;
      const [fx, fz] = PT.final.flag, g = this.flagRoll = this.grp(fx, fz, 0.1, Y + 1.0), p = new Parts(g); p.cyl(0.03, 0.03, 1.5, M.steel, 0, 0.12, 0, 0, 0, HP, 10).cyl(0.075, 0.06, 0.95, M.olive, -0.12, 0.12, 0, 0, 0, HP, 12).cyl(0.078, 0.078, 0.1, M.yel, 0.1, 0.12, 0, 0, 0, HP, 12).cyl(0.05, 0.0, 0.1, M.brass, 0.8, 0.12, 0, 0, 0, HP, 10); p.done();
      this.flagIt = this.item(fx, Y + 1.15, fz, '부대 깃발 꺼내기', () => { this.flagRoll.visible = false; this.c.player.carrying = true; this.c.audio.pickup(); this.c.hud.toast('깃발을 들었습니다 · 드는 동안 달리기와 다이빙을 못 함', 2.4); this.onFlag?.(1); });
      const [hx, hz] = PT.final.hill, hy = this.gy(hx, hz), b = this.grp(hx, hz, 0, hy), q = new Parts(b); q.cyl(0.42, 0.5, 0.3, M.dark, 0, 0.12, 0, 0, 0, 0, 20).cyl(0.09, 0.09, 0.42, M.steel, 0, 0.36, 0, 0, 0, 0, 14).cyl(0.34, 0.34, 0.04, M.stripe, 0, 0.29, 0, 0, 0, 0, 20); q.done(); this.col(hx, hy + 0.3, hz, 0.3, 0.3, 0.3);
      const pole = this.pole = new THREE.Group(); pole.position.y = 0.3; b.add(pole); pole.visible = false; const r = new Parts(pole); r.cyl(0.035, 0.05, 6.6, M.steel, 0, 3.3, 0, 0, 0, 0, 12).add(new THREE.SphereGeometry(0.08, 14, 10), M.brass, 0, 6.64, 0); r.done();
      const fg = this.flagG = new THREE.PlaneGeometry(2.6, 1.6, 16, 8); fg.translate(1.33, 0, 0); this.flagP0 = fg.attributes.position.array.slice(); this.flag = new THREE.Mesh(fg, fm); this.flag.castShadow = true; this.flag.position.y = 1.4; pole.add(this.flag);
      this.poleIt = this.item(hx, hy + 0.9, hz, '깃발 세우기', () => { this.raise = { t: 0 }; this.c.audio.door?.('open', 0.6, 'metal'); }, '세우기'); }

    // ── 수료식장 연막통 ──
    this.smokes = [[PT.grad.stage[0] - 2, 82.4, 0xd8a428], [PT.grad.stage[0] - 2, 93.6, 0x7f9a4a]].map(([x, z, c]) => { const g = this.grp(x, z), p = new Parts(g); p.cyl(0.07, 0.07, 0.24, M.olive, 0, 0.12, 0, 0, 0, 0, 12).cyl(0.072, 0.072, 0.05, M.yel, 0, 0.2, 0, 0, 0, 0, 12); p.done(); return { p: V(x, Y + 0.3, z), c, t: 0 }; }); this.party = false;

    // ── 교관 · 훈련 동료 ──
    this.coach = this.person(PT.coach, 2.6, 2, { name: '교관 앤빌', tag: '교관', op: 'colossal' }); this.mate = this.person(PT.deck.mate, 0, 1, { name: '훈련병 데커', tag: '동료', op: 'base' });
  }
  lamp(g, x, y, z) { const m = this.lampM(0xff3a22), o = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), m); o.position.set(x, y, z); g.add(o); return m; }
  showNum(t, c = '#ff4a30') { const x = this.num.getContext('2d'); x.fillStyle = '#0c0e0f'; x.fillRect(0, 0, 128, 96); x.fillStyle = c; x.font = '900 74px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 64, 52); this.numT.needsUpdate = true; }

  // ───── 물건 ─────
  table(id, [x, z], key, ry, use, label, y) {
    const g = this.grp(x, z, ry, y), it = this.item(x, y + 0.05, z, label, () => { g.visible = false; this.c.audio.pickup(); use(); }); (this.shelf ||= {})[id] = { g, it, show: () => { g.visible = true; } };
    const p = new Parts(g); p.box(0.78, 0.012, 0.36, this.M.olive, 0, 0.006, 0).box(0.8, 0.014, 0.03, this.M.yel, 0, 0.007, 0.18); p.done();
    this.ready = [...(this.ready || []), gunMesh(key).then((m) => { m.rotation.set(0, HP, 0); const h = new THREE.Group(); h.add(m); h.rotation.x = -HP + 0.06; h.position.y = 0.045; m.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(h); }).catch(() => {})];
  }
  ammo(id, [x, z], ry, use, label, y) {
    const { M } = this, g = this.grp(x, z, ry, y), p = new Parts(g); p.box(0.52, 0.03, 0.34, M.olive, 0, 0.015, 0); for (const s of [-1, 1]) p.box(0.52, 0.17, 0.02, M.olive, 0, 0.1, s * 0.16).box(0.02, 0.17, 0.3, M.olive, s * 0.25, 0.1, 0); p.box(0.3, 0.05, 0.005, M.yel, 0, 0.11, 0.172); p.done();
    const mg = new THREE.Group(); g.add(mg); const q = new Parts(mg); for (let i = 0; i < 6; i++) q.box(0.034, 0.2, 0.09, M.dark, -0.19 + i * 0.076, 0.14, 0, 0.06).box(0.02, 0.018, 0.05, M.brass, -0.19 + i * 0.076, 0.245, 0.0); q.done();
    const it = this.item(x, y + 0.12, z, label, () => { mg.visible = false; this.c.audio.pickup(); use(); }); (this.shelf ||= {})[id] = { g, it, show: () => { mg.visible = true; } };
  }
  nades(id, [x, z], ry, use, y) {
    const { M } = this, g = this.grp(x, z, ry, y), p = new Parts(g); p.box(0.5, 0.03, 0.36, M.wood, 0, 0.015, 0); for (const s of [-1, 1]) p.box(0.5, 0.13, 0.02, M.wood, 0, 0.08, s * 0.17).box(0.02, 0.13, 0.32, M.wood, s * 0.24, 0.08, 0); p.done();
    const mg = new THREE.Group(); g.add(mg); const q = new Parts(mg); for (let i = 0; i < 4; i++) { const nx = -0.15 + i * 0.1, nz = i % 2 ? 0.06 : -0.06; q.add(new THREE.SphereGeometry(0.042, 12, 9), M.olive, nx, 0.09, nz).cyl(0.014, 0.018, 0.05, M.steel, nx, 0.14, nz).box(0.012, 0.055, 0.02, M.steel, nx + 0.02, 0.13, nz, 0, 0, -0.3); } q.done();
    const it = this.item(x, y + 0.1, z, '수류탄 챙기기', () => { mg.visible = false; this.c.audio.pickup(); use(); }); (this.shelf ||= {})[id] = { g, it, show: () => { mg.visible = true; } };
  }
  offer(id, on = true) { const s = this.shelf[id]; if (on) s.show(); s.it.enabled = on; return s; }

  // ───── 무장 단계: 0 맨손 · 1 권총 · 2 권총 + 소총 (훈련이 준 것만 쓸 수 있음) ─────
  arm(n, full = false) {
    const { weapons: W, hud } = this.c, P = SLOT_ORDER, up = n > this.level || full; this.level = n; W.interrupt();
    if (n < 1 || full) { for (const k of P.slice(0, 2)) if (W.state[k]) { W.state[k].mag = 0; W.state[k].reserve = 0; } }
    if (full) for (const k of [P[3], 'flash']) if (W.state[k]) W.state[k].count = 0;
    const nd = W.state[P[3]]?.count > 0; W.banned = new Set([...(n < 2 ? [P[0]] : []), ...(n < 1 ? [P[1]] : []), ...(this.nadeOn && nd ? [] : [P[3]]), 'flash', ...(n < 1 ? [P[5]] : [])]);
    W.hidden = n < 1; document.body.classList.toggle('tutBare', n < 1); if (n < 1) return;
    const key = P[n === 1 ? 1 : 0]; if (up || W.banned.has(W.current)) { for (const k in W.models) if (W.models[k]) W.models[k].root.visible = false; W.switchTo = null; W.current = key; W.previous = P[1]; W.raise = 0; W.models[key].root.visible = true; }
    hud.buildSlots?.(); this.slots();
  }
  // 아직 안 받은 무기는 칸도 숨김
  slots() { const { hud, weapons: W } = this.c; hud.slotEls?.forEach((e, i) => e.classList.toggle('off', W.banned.has(SLOT_ORDER[i]) || SLOT_ORDER[i] === 'nosupport')); }
  giveAmmo(key, mags) { const s = this.c.weapons.state[key], w = WEAPONS[key]; s.reserve = Math.max(s.reserve, w.mag * mags); }
  giveNades(n = 4) { const k = SLOT_ORDER[3]; this.nadeOn = true; this.c.weapons.state[k].count = n; this.c.weapons.banned.delete(k); }
  // 건너뛰었을 때: 그 단계까지 받았어야 할 것을 채워 줌
  outfit(n, nade = false) {
    const { weapons: W, player } = this.c, P = SLOT_ORDER; if (this.level < n) this.arm(n); if (n >= 1) { const s = W.state[P[1]]; if (s.mag + s.reserve < WEAPONS[P[1]].mag) { s.mag = WEAPONS[P[1]].mag; s.reserve = WEAPONS[P[1]].mag * 3; } } if (n >= 2) { const s = W.state[P[0]]; if (s.mag + s.reserve < WEAPONS[P[0]].mag * 2) { s.mag = WEAPONS[P[0]].mag; s.reserve = WEAPONS[P[0]].mag * 4; } }
    if (nade && !(W.state[P[3]].count > 0)) this.giveNades(2); player.stims = Math.max(player.stims, 1);
  }

  // ───── 문 ─────
  open(id, on = true, quiet = false) {
    const G = this.gates[id]; if (!G || G.on === on) return; G.on = on; G.lamp.color.setHex(on ? 0x4dff6a : 0xff3a22);
    if (on) { this.uncol(G.col); G.col = null; } else if (!G.col) G.col = G.boom ? this.col(PT.gate[0], this.Y + 1.5, PT.gate[1] + 0.27, 3.6, 1.5, 0.12) : G.mk();
    if (quiet) G.k = on ? 1 : 0; else { this.c.audio.timerBeep?.(true); this.c.audio.door?.('open', 0.9, 'metal'); }
  }
  // 이 단계까지 열려 있어야 할 문
  openTo(list) { for (const id in this.gates) this.open(id, list.includes(id), !list.includes(id)); }

  // ───── 표적 ─────
  target(set, x, z, ry) {
    const { M, tg } = this, y = this.gy(x, z), g = this.grp(x, z, ry, y), mk = (geo, m, px, py, pz, par) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
    const p = new Parts(g); p.box(0.7, 0.06, 0.5, M.steel, 0, 0.03, 0); for (const k of [-1, 1]) p.box(0.05, 0.62, 0.05, M.steel, k * 0.2, 0.34, -0.04); p.box(0.76, 0.34, 0.04, M.dark, 0, 0.2, 0.26); p.done();
    const arm = new THREE.Group(); arm.position.set(0, 0.62, 0); g.add(arm); mk(tg.body, tg.face, 0, 0, -0.01, arm); mk(tg.ring, tg.red, 0, 0.45, 0.013, arm); mk(tg.dot, tg.red, 0, 0.45, 0.013, arm); mk(tg.dot, tg.red, 0, 0.97, 0.013, arm);
    const c = this.col(x, y + 1.18, z, 0.27, 0.57, 0.04, ry); this.targets.push({ set, arm, h: c.handle, t: 9, k: 1, up: false }); arm.rotation.x = -1.45;
  }
  standUp(set, on = true) { let i = 0; for (const T of this.targets) if (T.set === set) { T.up = on; T.t = on ? 0.9 - i++ * 0.25 : 9; } if (on) this.c.audio.door?.('latch', 0.6, 'metal'); }
  hit(collider) {
    const T = this.targets.find(q => q.h === collider?.handle); if (!T || !T.up || T.t < 1.1) return;
    T.t = 0; this.c.audio.hitMetal?.(12); this.c.hud.hitmarker(false, false); this.c.stats.hits++; this.onHit?.(T);
  }

  // ───── 감염체 우리: 가둬 두었다가(still) 앞문을 올려 풀어 줌 ─────
  cage(id, x, z, ry, w, d) {
    const { M } = this, h = 2.7, y = this.gy(x, z), g = this.grp(x, z, ry, y), p = new Parts(g), bars = (n, ax, az, bx, bz) => { for (let i = 0; i <= n; i++) { const t = i / n; p.cyl(0.022, 0.022, h, M.steel, ax + (bx - ax) * t, h / 2, az + (bz - az) * t, 0, 0, 0, 6); } };
    const W = w / 2, D = d / 2; bars(Math.round(w / 0.26), -W, -D, W, -D); bars(Math.round(d / 0.26), -W, -D, -W, D); bars(Math.round(d / 0.26), W, -D, W, D); for (const [a, b] of [[-W, -D], [W, -D], [W, D], [-W, D]]) p.box(0.12, h + 0.1, 0.12, M.dark, a, h / 2, b); for (const yy of [0.06, h]) { p.box(w, 0.1, 0.1, M.dark, 0, yy, -D).box(w, 0.1, 0.1, M.dark, 0, yy === h ? h : 0.02, D); for (const s of [-W, W]) p.box(0.1, 0.1, d, M.dark, s, yy, 0); } p.box(w * 0.8, 0.36, 0.05, M.stripe, 0, h + 0.28, D); p.box(w, 0.04, d, M.dark, 0, h + 0.06, 0); p.done();
    const gate = new THREE.Group(); gate.position.z = D; g.add(gate); const q = new Parts(gate); for (let i = 0; i <= Math.round(w / 0.24); i++) q.cyl(0.022, 0.022, h - 0.2, M.steel, -W + 0.08 + i * (w - 0.16) / Math.round(w / 0.24), h / 2 - 0.02, 0, 0, 0, 0, 6); for (const yy of [0.12, h - 0.16]) q.box(w - 0.1, 0.07, 0.05, M.steel, 0, yy, 0); q.done();
    const f = (lx, lz) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
    this.cages[id] = { gate, k: 0, on: false, h, w, d, ry, f, lamp: this.lamp(g, -W, h + 0.24, D), at: V(x, y + 1.2, z), zs: [] };
  }
  // 우리마다 넣기: kinds = ['walker', …]. 이미 살아 있는 것이 있으면 그대로
  fill(id, kinds) {
    const C = this.cages[id]; this.shut(id); C.zs = [];
    kinds.forEach((k, i) => { const n = kinds.length, col = Math.min(3, n), lx = (i % col - (col - 1) / 2) * (C.w - 1.2) / Math.max(1, col - 1 || 1), lz = (n > 3 ? (i < 3 ? 0.55 : -0.6) : 0), [x, z] = C.f(lx, lz); const Z = this.c.zombies.spawn(k, V(x, this.gy(x, z), z), C.ry + rnd(-0.4, 0.4)); if (Z) { Z.dormant = true; Z.still = 1; C.zs.push(Z); } });
    return C;
  }
  shut(id) { const C = this.cages[id]; C.on = false; C.k = 0; C.gate.position.y = 0; C.lamp.color.setHex(0xff3a22); }
  release(id) { const C = this.cages[id]; if (C.on) return; C.on = true; C.lamp.color.setHex(0x4dff6a); this.c.audio.timerBeep?.(true); this.c.audio.door?.('break', Math.min(1, 14 / (4 + C.at.distanceTo(this.c.camera.position))), 'metal'); for (const z of C.zs) { z.still = 0; z.dormant = false; } }
  // 폭격장의 무리: 맞을 때까지 제자리 (still 2)
  herdAt([x, z], n) { this.wild = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28, r = i % 2 ? 2.6 : 1.3, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, Z = this.c.zombies.spawn('walker', V(px, this.gy(px, pz), pz), rnd(0, 6.28)); if (Z) { Z.dormant = true; Z.still = 2; this.wild.push(Z); } } }
  alive(...ids) { let n = 0; for (const id of ids) for (const z of this.cages[id].zs) if (z.alive) n++; return n; }
  clearZ() { this.c.zombies.clear(); for (const id in this.cages) { this.cages[id].zs = []; this.shut(id); } }

  // ───── 포복 구간 포탑 ─────
  fire(on) { if (this.turOn === on) return; this.turOn = on; for (const T of this.tur) T.eye.material = this.lampM(on ? 0xff3a22 : 0x5dff8a); }
  inLane(p) { const A = PT.lane; return Math.abs(p.x) < 4.6 && p.z < A.z0 + 0.9 && p.z > A.z1 - 5; }
  updateTurrets(dt) {
    const { effects, audio, camera, player } = this.c, live = this.tur.some(T => T.sp > 0.98);
    for (const T of this.tur) {
      T.sp = Math.max(0, Math.min(1, T.sp + (this.turOn ? dt / 1.1 : -dt / 1.6))); if (T.spin) T.spin.rotation.z += dt * T.sp * T.sp * 46;
      const want = PI + 0.13 * Math.sin(this.t * 0.8 + T.ph) * T.sp; T.head.rotation.y += (want - T.head.rotation.y) * Math.min(1, dt * 6); T.pitch.rotation.x = -0.3 * (1 - T.sp) - 0.006 * T.sp;
      if (T.sp < 1 || !this.turOn) continue;
      T.pitch.updateWorldMatrix(true, false); const mz = T.pitch.localToWorld((T.mz || V(0, 0.03, -1.15)).clone()); T.fireT -= dt; let n = 0;
      while (T.fireT <= 0 && n++ < 3) {
        T.fireT += LITE ? 0.11 : 0.075; const a = T.head.rotation.y - PI + rnd(-0.006, 0.006), z1 = 19.3, len = z1 - mz.z, end = V(mz.x + Math.sin(a) * len, this.Y + rnd(0.98, 1.16), z1); end.x = Math.max(-4.5, Math.min(4.5, end.x));
        effects.tracer(mz, end, true); effects.emit(mz, { life: 0.05, size: [0.3, 0.5], tex: 'flash', additive: true, color: 0xffd090 }); T.n = (T.n | 0) + 1; if (T.n % 4 === 0) effects.impact(end, V(0, 0, -1)); if (T.n % 14 === 0 && player.prone && this.inLane(player.position())) audio.whiz?.(rnd(-0.7, 0.7));
      }
      if (T.fireT < 0) T.fireT = 0; if (T === this.tur[0]) audio.gatling?.(Math.max(12, mz.distanceTo(camera.position)));
    }
    // 엎드리지 않으면 맞음 · 쓰러질 만큼 맞으면 출발선에서 다시
    const p = player.position();
    if (live && this.turOn && !player.dead && this.inLane(p) && !player.prone && !player.dive) {
      if ((this.hurtT = (this.hurtT || 0) - dt) <= 0) {
        this.hurtT = 0.26; const from = this.tur[p.x > 0 ? 1 : 0].g.position;
        if (player.health <= 30) { this.fails++; this.c.audio.hurt(); this.c.effects.shake = 1; this.c.hud.flashbang?.(0.5); player.respawn(); player.stims = 0; this.onFail?.(this.fails); } else this.c.hurt(13, V(from.x, this.Y + 1.1, from.z));
      }
    } else this.hurtT = 0;
  }

  // ───── 사람 ─────
  person([x, z], yaw, slot, info) { const a = new Avatar(this.c.scene, this.c.tpl, slot, info, this.c.physics); a.dia.visible = false; const y = this.gy(x, z), M = { x, y, z, yaw, st: 'up', v: 0, look: false }; a.s.root.position.set(x, y, z); a.M = M; this.updatePerson(a, 0.016); return a; }
  updatePerson(a, dt) {
    if (a.next && a.M.st !== 'down') a.swap(); a.eye = a.s.lodEye = this.c.camera.position;
    const M = a.M, s = a.s, B = s.brain, P = s.root.position, top = 1.95 * a.h, q = this.c.player.position(), dist = Math.hypot(q.x - M.x, q.z - M.z);
    if (M.st === 'down') { a.plate.visible = false; s.update(dt, a.target); return; }
    if (M.st === 'drop') { M.v = Math.max(-6.2, M.v - 14 * dt); M.y += M.v * dt; const g = this.gy(M.x, M.z) + (M.dy || 0); if (M.y <= g) { M.y = g; M.st = 'up'; a.chute(false); this.c.audio.land?.(0.8); this.onLand?.(); } }
    s.root.visible = dist < 70; if (!s.root.visible) { a.plate.visible = false; return; }
    if (M.look && dist < 14) { const w = Math.atan2(M.x - q.x, M.z - q.z); M.yaw += Math.atan2(Math.sin(w - M.yaw), Math.cos(w - M.yaw)) * Math.min(1, dt * 3); }
    P.set(M.x, M.y, M.z); B.speed = 0; B.run = false; B.faceYaw = M.yaw; B.crouch = 0; B.aim = 0.3; a.target.set(M.x - Math.sin(M.yaw) * 20, M.y + 1.1, M.z - Math.cos(M.yaw) * 20); s.update(dt, a.target); if (M.st === 'drop') a.chute(true, P, M.yaw, dt);
    a.plate.visible = dist < 45; const d = this.c.camera.position.distanceTo(P), k = Math.max(0.5, d * 0.062); a.plate.position.set(P.x, P.y + top + 0.15 + k * 0.12, P.z); a.plate.scale.set(k * 1.35, k * 0.68, 1);
  }
  place(a, [x, z], yaw, dy = 0) { Object.assign(a.M, { x, z, y: this.gy(x, z) + dy, yaw, dy, st: 'up' }); }
  mateFall() { const a = this.mate, M = a.M, s = a.s; if (M.st !== 'up') return; M.st = 'down'; s.root.visible = true; s.alive = false; s.deathT = 0; s.fallDir = 1; s.body.rotation.set(0, 0, 0); try { s.die({ dir: V(Math.sin(M.yaw), 0, Math.cos(M.yaw)), force: 1.4 }); } catch (e) { console.warn(e); } }
  mateDrop(p) { const a = this.mate, M = a.M, s = a.s; if (M.st !== 'down') return; s.reset?.(false); s.ring.visible = false; const q = this.c.player.position(); Object.assign(M, { x: p.x, z: p.z, y: p.y + 34, v: -9, dy: Math.max(0, p.y - this.gy(p.x, p.z)), st: 'drop', yaw: Math.atan2(p.x - q.x, p.z - q.z) }); }

  // ───── 둥지 · 단말기: 강습 작전과 같은 물건 (strike.startTut 뒤에 만듦) ─────
  sites() {
    const S = this.c.strike, nest = (id, [x, z]) => { const y = this.gy(x, z), s = S.makeSite({ id, title: '둥지', side: true, at: [x, y, z], targets: [{ p: [x, y, z], kind: 'nest', hp: 30 }], guards: [] }); s.known = true; s.targets[0].it.enabled = false; S.sites.push(s); return s; };
    this.nest = nest('tutNest', PT.range.nest); this.nest2 = nest('tutNest2', PT.rifle.nest);
    const [x, z] = PT.final.term; this.term = S.addTerminal({ id: 'tutTerm', title: '훈련 단말기', x, y: this.Y + 0.1, z, ry: 0, codes: ['URDL', 'DDRUL', 'LUURD'] }); this.termCol = this.col(x, this.Y + 0.7, z, 0.75, 0.6, 0.45); this.term.it.enabled = false;
  }

  update(dt) {
    this.t += dt; if ((this.sT = (this.sT || 0) - dt) <= 0) { this.sT = 0.25; this.slots(); } const { effects, audio, player } = this.c, ease = (k) => k * k * (3 - 2 * k);
    for (const id in this.gates) { const G = this.gates[id], w = G.on ? 1 : 0; if (G.k === w && G._d) continue; G._d = false; G.k += Math.sign(w - G.k) * Math.min(Math.abs(w - G.k), dt / (G.boom ? 1.5 : 1.1)); if (G.boom) G.arm.rotation.z = -1.42 * ease(G.k); else G.m.position.x = G.w * ease(G.k); if (G.k === w) G._d = true; }
    for (const id in this.cages) { const C = this.cages[id]; if (C.on && C.k < 1) { C.k = Math.min(1, C.k + dt * 1.6); C.gate.position.y = (C.h - 0.4) * ease(C.k); } }
    for (const T of this.targets) { T.t += dt; const w = !T.up || T.t < 0.9 ? 1 : 0; T.k += (w - T.k) * Math.min(1, dt * (w && T.up ? 22 : 7)); T.arm.rotation.x = -1.45 * T.k; }
    if (this.lid.on && this.lid.k < 1) { this.lid.k = Math.min(1, this.lid.k + dt * 2.6); this.lid.g.rotation.x = -1.9 * ease(this.lid.k); }
    if (this.turOn || this.tur.some(T => T.sp > 0)) this.updateTurrets(dt);
    // 깃발: 곁에 있는 동안 천천히 올라감
    if (this.raise) {
      const R = this.raise, q = player.position(), at = this.poleIt.pos; if (!this.pole.visible) { this.pole.visible = true; this.pole.scale.y = 0.02; }
      if (Math.hypot(q.x - at.x, q.z - at.z) < 5) R.t += dt; const a = Math.min(1, R.t / 0.8), b = Math.min(1, Math.max(0, (R.t - 0.8) / 3.4)); this.pole.scale.y = Math.max(0.02, ease(a)); this.flag.position.y = 1.4 + 4.3 * b;
      if ((R.b = (R.b || 0) + dt) > 0.32) { R.b = 0; audio.rung?.(1); } if (b >= 1) { this.raise = null; player.carrying = false; audio.objDone?.(); this.onFlag?.(2); }
    }
    if (this.pole.visible) { const p = this.flagG.attributes.position, o = this.flagP0, t = this.t; for (let i = 0; i < p.count; i++) { const x = o[i * 3], k = x / 2.63; p.setZ(i, Math.sin(x * 2.6 - t * 5.2 + o[i * 3 + 1]) * 0.17 * k); p.setY(i, o[i * 3 + 1] - 0.16 * k * k); } p.needsUpdate = true; if ((this.nT = (this.nT || 0) - dt) <= 0) { this.nT = 0.12; this.flagG.computeVertexNormals(); } }
    if (this.party) for (const S of this.smokes) if ((S.t += dt) > (LITE ? 0.16 : 0.09)) { S.t = 0; effects.emit(S.p, { vel: [rnd(-0.3, 0.3), rnd(1.6, 2.6), rnd(-0.3, 0.3)], life: rnd(2.2, 3.6), size: [0.3, 2.6], tex: 'smoke', color: S.c, opacity: 0.62, drag: 0.5 }); }
    this.updatePerson(this.coach, dt); this.updatePerson(this.mate, dt);
  }
  // 부상 장치 작동: 압축 공기로 모의탄을 쏨
  blastPlate() {
    const { effects, audio, player, hud } = this.c, m = this.muz; audio.explosion(3, false); effects.emit(m, { life: 0.1, size: [0.5, 0.9], tex: 'flash', additive: true, color: 0xffe0b0 }); for (let i = 0; i < 9; i++) effects.emit(m, { vel: [rnd(-1, 1), rnd(-0.4, 0.9), rnd(-6, -2)], life: rnd(0.5, 1.1), size: [0.2, 1.3], tex: 'smoke', color: 0xc9c5bb, opacity: 0.5, drag: 2.4 });
    this.c.hurt(18, m); player.health = Math.round(player.healthMax * 0.35); player.armor = Math.round(player.armorMax * 0.2); hud.damage(0.6, 40); effects.shake = Math.max(effects.shake, 0.8);
  }
  dispose() {
    for (const it of this.items) { const L = this.c.level.interactables, i = L.indexOf(it); if (i >= 0) L.splice(i, 1); } this.items = [];
    for (const k of this.cols) this.c.physics.world.removeCollider(k, false); this.cols = []; this.coach.dispose(); this.mate.dispose(); this.root.removeFromParent(); this.c.weapons.hidden = false; this.c.weapons.banned = new Set(); this.c.player.carrying = false; document.body.classList.remove('tutBare');
  }
}
