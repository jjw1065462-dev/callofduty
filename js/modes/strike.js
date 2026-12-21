// 강습 작전 (PvE): 캠페인 항구 맵 전체가 작전 구역
//   · 목표 5곳 중 3곳을 무작위로 골라 차례 없이 처리 (폭약 설치 · 폭발물로 파괴 · 자료 업로드)
//   · 수송기에서 뛰어내려 낙하산으로 투입, 전사하면 남은 증원으로 근처에 다시 낙하
//   · 적: 목표마다 경계병, 주기적 순찰조, 교전 중인 병사가 쏘는 신호탄 → 증원 분대, 살아 있는 박격포 진지의 포격
//   · 스트라타젬 (Z 로 단말기 → 방향 코드 ↑↓←→ 입력 → 사격(K)으로 조준한 곳에 호출): 지원 무기 · 공중 지원(전투기 폭격) · 포탑 · 보급 (stratagems.js)
//   · 목표를 다 끝내면 탈출 지점에서 헬기를 불러 버티다가 탑승 → 성공
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';
import { LITE } from '../settings.js';
import { STRATAGEMS, stratLoadout, arrows, iconOf, ARROW } from './stratagems.js';
import { WEAPONS } from '../weapons/config.js';
import { Insertion } from './insertion.js';
import { DIFFS } from './difficulty.js';

const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

// 지원·적 포격의 폭발 크기 (main.js explode 가 WEAPONS 에 없는 이름은 여기서 찾음)
export const BLAST = {
  strike: { radius: 9, damage: 420 },
  shell: { radius: 6.5, damage: 230 },
  pod: { radius: 3, damage: 600 },
  charge: { radius: 8, damage: 320 },
  mortar: { radius: 5.5, damage: 120 },
  napalm: { radius: 6, damage: 170 },
  airbomb: { radius: 13, damage: 650 },   // 공중 정밀 타격 (폭탄 하나)
  carpet: { radius: 10.5, damage: 480 },   // 공중 융단 폭격 (폭탄 하나)
};

const ZBIG = { bruiser: 1, charger: 1, giga: 1 };
const OP_TIME = 20 * 60;          // 작전 제한 시간
const LIVES = 5;                  // 증원(재투입) 횟수
const MAX_ALIVE = LITE ? 18 : 28; // 한꺼번에 나와 있는 적 최대 수 (병사)
const GUARDS = LITE ? 6 : 8;      // 목표마다 경계병
// 좀비 작전: 한꺼번에 나와 있는 수 (워커 기준, 큰 것은 따로 제한)
const Z_ALIVE = LITE ? 22 : 34;
const DROP_H = 38;                // 강하 시작 높이

// 목표 후보 (x 동쪽, z 북쪽). guards: 경계병 자리 [x, z] 또는 [x, y, z]
const SITES = [
  { id: 'relay', title: '통신 중계기 파괴', at: [0, 0, 112], targets: [{ p: [0, 0, 112], kind: 'relay', hp: 520 }],
    guards: [[-4, 104], [4, 120], [-4, 120], [4, 104], [0, 96], [-9, 112], [9, 112]] },
  { id: 'fuel', title: '유류 탱크 폭파', at: [125, 0, 4], targets: [{ p: [116, 0, 3.2], kind: 'tank', hp: 500 }, { p: [134, 0, 3.2], kind: 'tank', hp: 500 }],
    guards: [[110, 9], [125, 9], [140, 9], [125, -12], [103, -4], [144, -4], [125, 2]] },
  { id: 'mortar', title: '박격포 진지 제거', at: [18, 0, 21], targets: [{ p: [6, 0, 24], kind: 'mortar', hp: 240 }, { p: [30, 0, 18], kind: 'mortar', hp: 240 }],
    guards: [[0, 18], [14, 27], [22, 23], [38, 21], [12, 16], [14, 36]] },
  { id: 'tower', title: '관제탑 재밍 장치 파괴', at: [-56, 0, 30], targets: [{ p: [-56, 0, 30], kind: 'jammer', hp: 300 }],
    guards: [[-50, 26], [-64, 25], [-54, 41], [-68, 40], [-47, 35], [-58, 20]] },
  { id: 'data', title: '서버 자료 확보', at: [-89, 1.4, 34.9], upload: 'server', hold: 45,
    guards: [[-77.4, 14.7], [-85.4, 15.3], [-70, 10], [-96, 10], [-80, 0.12, 27], [-92, 0.12, 22]] },
];
const DROPS = [[0, 60], [-30, 3.6], [-60, 85.5], [60, 85.5], [-125, -20], [125, -25], [40, -25]];   // 투입 지점 후보 (모두 울타리 안)
const EXFIL = [[-100, -27], [98, -27], [-2, -22]];                                   // 탈출 지점 후보
// 증원·순찰 투입 후보 (넓은 길·빈터)
const SPOTS = (() => {
  const s = [];
  for (let x = -140; x <= 140; x += 14) s.push([x, 3.6]);
  for (let x = -70; x <= 70; x += 14) s.push([x, 86]);
  for (let z = 44; z <= 128; z += 12) s.push([0, z]);
  s.push([-100, -27], [98, -27], [8, -27], [-60, -26], [62, -26], [130, -26], [-130, -26], [-125, -20], [125, -25], [40, -25],
    [-20, 30], [-40, 20], [45, 25], [-110, 30], [-60, 85.5], [60, 85.5], [-74, 85.5], [74, 85.5]);
  return s;
})();

// 플레이 구역 안인지: 항구(울타리 z 46.8 남쪽) 또는 북쪽 시가지(x ±76, z 126 까지). 그 밖은 배경 건물·막힌 땅
const inPlay = (x, z) => Math.abs(x) < 149.5 && z > -36 && (z < 46.4 || (Math.abs(x) < 76 && z < 126));
// 맵별 작전 설정: 캠페인 항구(기본) · 격리구역 7지구(level.zone)
const CAMP_CFG = { sites: SITES, drops: DROPS, exfil: EXFIL, spots: SPOTS, inPlay };


// ───── 모형 (간단한 기본 도형) ─────
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.2, ...o });
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
function box(g, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; }
function cyl(g, r0, r1, h, m, x, y, z, rx = 0, ry = 0, rz = 0, seg = 12) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; }

function relayModel() {
  const g = new THREE.Group(), steel = mat(0x6d7278, { metalness: 0.6, roughness: 0.5 }), dark = mat(0x2b2f33);
  const mast = new THREE.Group(); g.add(mast);
  const H = 15;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {   // 다리 네 개 (위로 갈수록 좁아짐)
    const a = V(sx * 1.1, 0, sz * 1.1), b = V(sx * 0.3, H, sz * 0.3), m = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    const o = cyl(mast, 0.06, 0.06, len, steel, m.x, m.y, m.z, 0, 0, 0, 6);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  }
  for (let y = 1.5; y < H; y += 2.2) { const w = 2.2 - y / H * 1.6; box(mast, w, 0.05, 0.05, steel, 0, y, w / 2); box(mast, w, 0.05, 0.05, steel, 0, y, -w / 2); box(mast, 0.05, 0.05, w, steel, w / 2, y, 0); box(mast, 0.05, 0.05, w, steel, -w / 2, y, 0); }
  for (const [y, ry] of [[11, 0.6], [8.5, 2.6]]) {   // 접시 안테나
    const d = cyl(mast, 0.75, 0.6, 0.18, mat(0xc9ccd0), Math.sin(ry) * 0.7, y, Math.cos(ry) * 0.7, Math.PI / 2, ry, 0, 16);
    d.rotation.order = 'YXZ'; d.rotation.set(Math.PI / 2, ry, 0);
  }
  cyl(mast, 0.04, 0.02, 3, steel, 0, H + 1.4, 0, 0, 0, 0, 6);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), glow(0xff2020)); lamp.position.y = H + 2.9; mast.add(lamp);
  box(g, 1.3, 1.7, 0.8, dark, 1.9, 0.85, 0.2);                       // 장비함 (폭약 설치 자리)
  const scr = box(g, 0.5, 0.3, 0.02, glow(0x40ff90), 1.9, 1.3, 0.61);
  return { g, mast, lamp, lights: [lamp, scr], plant: V(1.9, 0.6, 1.1) };
}
function jammerModel() {
  const g = new THREE.Group(), dark = mat(0x3a3f35), steel = mat(0x7c8186, { metalness: 0.6, roughness: 0.45 });
  box(g, 2.4, 0.18, 1.5, steel, 0, 0.09, 0);
  const body = box(g, 1.9, 1.2, 1.2, dark, 0, 0.8, 0);
  const scr = box(g, 0.7, 0.35, 0.02, glow(0x40ff90), -0.3, 1.0, 0.61);
  const ant = new THREE.Group(); ant.position.y = 1.4; g.add(ant);
  for (let i = 0; i < 4; i++) cyl(ant, 0.025, 0.015, 2.4, steel, -0.7 + i * 0.45, 1.2, -0.3, 0, 0, 0, 6);
  const dish = cyl(ant, 0.5, 0.42, 0.12, mat(0xbfc3c7), 0.5, 0.35, 0.2, -1.0, 0, 0, 14);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow(0xff2020)); lamp.position.set(-0.7, 2.5, -0.3); ant.add(lamp);
  return { g, mast: ant, lamp, lights: [lamp, scr], plant: V(0, 0.6, 0.9), body, dish };
}
function mortarModel() {
  const g = new THREE.Group(), sand = mat(0x8a7a58, { roughness: 0.95, metalness: 0 }), dark = mat(0x2f3528, { metalness: 0.4 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (i === 3) continue; box(g, 0.95, 0.45, 0.5, sand, Math.cos(a) * 1.9, 0.22, Math.sin(a) * 1.9, 0, -a + Math.PI / 2, 0); box(g, 0.9, 0.4, 0.48, sand, Math.cos(a + 0.26) * 1.9, 0.64, Math.sin(a + 0.26) * 1.9, 0, -a - 0.26 + Math.PI / 2, 0); }
  const gun = new THREE.Group(); g.add(gun);
  box(gun, 0.55, 0.06, 0.55, dark, 0, 0.03, 0);
  const tube = cyl(gun, 0.06, 0.07, 1.25, dark, 0, 0.55, -0.28, -0.75, 0, 0, 10);
  cyl(gun, 0.015, 0.015, 0.75, dark, 0.18, 0.33, -0.5, 0.35, 0, 0.35, 5); cyl(gun, 0.015, 0.015, 0.75, dark, -0.18, 0.33, -0.5, 0.35, 0, -0.35, 5);
  for (const x of [0.8, 1.15]) box(g, 0.3, 0.22, 0.5, mat(0x4a5233), x, 0.11, 0.6);
  return { g, mast: gun, tube, lights: [], plant: V(0.9, 0.3, 0.9) };
}
// 감염원 둥지: 잔해 위에 엉겨 붙은 살덩이 · 맥동하는 노란 주머니 · 뻗어 나간 덩굴 (좀비 작전)
function nestModel() {
  const g = new THREE.Group(), flesh = mat(0x5a2a26, { roughness: 0.55, metalness: 0.05 }), dark = mat(0x2a1514, { roughness: 0.8, metalness: 0 });
  const mast = new THREE.Group(); g.add(mast);
  const blob = (r, x, y, z, sx = 1, sy = 1, sz = 1, m = flesh) => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; mast.add(o); return o; };
  blob(2.2, 0, 0.4, 0, 1.25, 0.6, 1.1, dark);
  blob(1.5, 0.3, 1.4, -0.2, 1, 1.2, 0.9);
  blob(1.0, -0.7, 2.6, 0.3, 0.9, 1.3, 0.9);
  blob(0.6, -0.4, 3.7, 0.2, 0.8, 1.4, 0.8);
  for (let i = 0; i < 7; i++) {   // 덩굴 (땅을 따라 뻗음)
    const a = i / 7 * 6.28 + Math.random() * 0.5, L = 3 + Math.random() * 3;
    const o = cyl(mast, 0.12, 0.28, L, dark, Math.cos(a) * (1.6 + L / 2), 0.12, Math.sin(a) * (1.6 + L / 2), 0, 0, 0, 6);
    o.rotation.order = 'YXZ'; o.rotation.set(Math.PI / 2, -a + Math.PI / 2, 0);
  }
  const lights = [];
  for (const [x, y, z, r] of [[1.2, 1.2, 0.9, 0.42], [-1.1, 1.0, -0.9, 0.36], [0.2, 2.3, 0.9, 0.32], [-0.8, 3.0, -0.4, 0.26], [1.5, 0.5, -1.2, 0.3]]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb020, toneMapped: false })); o.position.set(x, y, z); mast.add(o); lights.push(o);
  }
  return { g, mast, lights, plant: V(1.9, 0.5, 1.4) };
}
// 전투기 (공중 지원): 길이 약 15m, +z 가 앞
function jetModel() {
  const g = new THREE.Group(), hull = mat(0x5d6670, { metalness: 0.55, roughness: 0.42 }), dark = mat(0x2a2f35, { metalness: 0.5 }), glass = mat(0x1a2a36, { metalness: 0.9, roughness: 0.08 });
  cyl(g, 0.75, 0.85, 11, hull, 0, 0, -0.5, Math.PI / 2, 0, 0, 10);
  cyl(g, 0.02, 0.75, 3.6, hull, 0, 0, 6.8, Math.PI / 2, 0, 0, 10);            // 기수
  const cp = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), glass); cp.scale.set(0.85, 0.7, 2.2); cp.position.set(0, 0.62, 3.4); g.add(cp);
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 3.6), hull); w.position.set(sx * 3.2, -0.1, -1.4); w.rotation.y = sx * -0.42; g.add(w);   // 뒤로 젖힌 날개
    const t = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.6), hull); t.position.set(sx * 1.9, 0, -5.4); t.rotation.y = sx * -0.4; g.add(t);         // 꼬리 날개
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 1.9), hull); f.position.set(sx * 0.7, 1.2, -4.9); f.rotation.z = sx * -0.35; g.add(f);       // 수직 꼬리 (기울어진 두 장)
    const pod = cyl(g, 0.16, 0.16, 2.2, dark, sx * 2.4, -0.45, -0.6, Math.PI / 2, 0, 0, 8);   // 날개 밑 폭탄
    void pod;
  }
  cyl(g, 0.62, 0.55, 0.6, dark, 0, 0, -6.2, Math.PI / 2, 0, 0, 10);              // 배기구
  const burn = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), glow(0xffa040)); burn.scale.set(1, 1, 2.4); burn.position.set(0, 0, -7.1); g.add(burn);
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), glow(sx < 0 ? 0xff3030 : 0x30ff60)); l.position.set(sx * 5.4, -0.05, -2.2); g.add(l); }
  return { g, burn };
}
function bombModel(napalm = false) {
  const g = new THREE.Group(), m = mat(napalm ? 0x6a6a52 : 0x3b4237, { metalness: 0.4 });
  cyl(g, 0.17, 0.17, 1.5, m, 0, 0, 0, Math.PI / 2, 0, 0, 8);
  cyl(g, 0.01, 0.17, 0.45, m, 0, 0, 0.97, Math.PI / 2, 0, 0, 8);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.32, 0.3), m); f.position.set(0, 0, -0.75); f.rotation.z = i * Math.PI / 2; f.position.x = Math.cos(i * Math.PI / 2) * 0.15; f.position.y = Math.sin(i * Math.PI / 2) * 0.15; g.add(f); }
  return g;
}
function podModel() {
  const g = new THREE.Group(), hull = mat(0x30353b, { metalness: 0.55, roughness: 0.45 }), burnt = mat(0x1d1b1a, { roughness: 0.9 });
  cyl(g, 0.75, 0.95, 2.4, hull, 0, 1.2, 0, 0, 0, 0, 10);
  cyl(g, 0.2, 0.75, 0.9, hull, 0, 2.85, 0, 0, 0, 0, 10);
  cyl(g, 1.0, 1.05, 0.35, burnt, 0, 0.17, 0, 0, 0, 0, 10);
  box(g, 0.12, 1.6, 0.05, glow(0xff9a30), 0, 1.4, 0.86);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; box(g, 0.05, 1.8, 0.7, hull, Math.cos(a) * 1.3, 0.75, Math.sin(a) * 1.3, 0, -a, 0.5).rotation.order = 'YXZ'; }
  return g;
}
function turretModel(rocket = false) {
  const g = new THREE.Group(), dark = mat(0x2a2f2a, { metalness: 0.5 }), steel = mat(0x5f6468, { metalness: 0.7, roughness: 0.4 });
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; cyl(g, 0.035, 0.03, 1.2, steel, Math.cos(a) * 0.38, 0.45, Math.sin(a) * 0.38, Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55, 6); }
  const head = new THREE.Group(); head.position.y = 1.0; g.add(head);
  box(head, 0.42, 0.34, 0.62, dark, 0, 0, 0);
  const pitch = new THREE.Group(); head.add(pitch);
  if (rocket) {   // 로켓 포탑: 네모난 발사관 뭉치 (구멍 4개)
    box(pitch, 0.5, 0.36, 0.7, mat(0x3d4330), 0, 0.05, -0.35);
    for (const [x, y] of [[-0.12, 0.13], [0.12, 0.13], [-0.12, -0.03], [0.12, -0.03]]) cyl(pitch, 0.07, 0.07, 0.02, mat(0x0a0a0a), x, y, -0.71, Math.PI / 2, 0, 0, 10);
  } else cyl(pitch, 0.045, 0.045, 0.9, steel, 0, 0.03, -0.7, Math.PI / 2, 0, 0, 8);
  box(head, 0.2, 0.22, 0.3, mat(0x4a5233), 0.3, -0.04, 0.05);
  const eye = box(head, 0.1, 0.05, 0.02, glow(0x5dff8a), 0, 0.12, -0.32);
  return { g, head, pitch, eye };
}
// 지원 요청 표지: 땅의 고리 + 하늘로 솟은 빛기둥
function beaconModel(color) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 70, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  beam.position.y = 35; g.add(beam);
  return { g, ring, beam };
}

export class StrikeOps {
  // ctx: { soldiers, player, weapons, hud, audio, camera, physics, level, stats, effects, scene, comms, objective, explode(type, pos), onEnd(res) }
  constructor(ctx) {
    this.c = ctx; this.active = false; this.over = false;
    this.v = V(); this.tmp = V();
    this.spots = null;
    this.cfg = ctx.level.zone || CAMP_CFG;
    this.buildUi();
    this.root = new THREE.Group(); this.root.visible = false; ctx.scene.add(this.root);
    this.ins = new Insertion(ctx);
  }

  // ───── 화면 ─────
  buildUi() {
    const hud = $('hud');
    const box = document.createElement('div'); box.id = 'pveBox'; box.hidden = true;
    box.innerHTML = '<div class="pvHead"><b>강습 작전</b><span id="pvLives"></span></div><ol id="pvObjs"></ol>';
    const calls = document.createElement('div'); calls.id = 'pvCalls'; calls.hidden = true;
    const marks = document.createElement('div'); marks.id = 'pvMarks';
    const arm = document.createElement('div'); arm.id = 'pvArm'; arm.hidden = true;
    const pad = document.createElement('div'); pad.id = 'pvPad';
    pad.innerHTML = ['U', 'L', 'R', 'D'].map(d => `<button data-dir="${d}">${ARROW[d]}</button>`).join('');
    hud.append(box, calls, marks, arm, pad);
    this.ui = { box, calls, marks, arm, pad, lives: box.querySelector('#pvLives'), objs: box.querySelector('#pvObjs'), cells: [], hint: null };
    // 목록을 탭/클릭: 단말기 열기·닫기 (조준 중이면 취소)
    calls.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      e.preventDefault(); e.stopPropagation();
      this.toggleMenu();
    });
    pad.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-dir]'); if (!b || !this.active) return;
      e.preventDefault(); e.stopPropagation();
      this.dir(b.dataset.dir);
    });
  }
  // 이번 판 스트라타젬 목록 그리기
  renderCalls() {
    const C = this.ui.calls;
    C.innerHTML = '<span class="pvHint"></span>' + this.calls.map((c, i) => `<div class="pvCall" data-call="${i}" style="--c:#${c.color.toString(16).padStart(6, '0')}"><i class="ic">${iconOf(c.id)}</i><div><b>${c.name}</b><span class="code">${[...c.code].map(x => `<em>${ARROW[x]}</em>`).join('')}</span></div><span class="cdt"></span><s></s></div>`).join('');
    this.ui.cells = [...C.querySelectorAll('.pvCall')].map(el => ({ el, s: el.querySelector('s'), cd: el.querySelector('.cdt'), ems: [...el.querySelectorAll('em')] }));
    this.ui.hint = C.querySelector('.pvHint');
  }
  mark(id, text, cls = '') {
    let m = this.markEls.get(id);
    if (!m) { m = document.createElement('div'); m.className = 'pvMk ' + cls; m.innerHTML = '<i></i><b></b><span></span>'; this.ui.marks.append(m); this.markEls.set(id, m); m._b = m.querySelector('b'); m._s = m.querySelector('span'); }
    if (m._b.textContent !== text) m._b.textContent = text;
    m._used = true; return m;
  }
  placeMark(m, p) {
    const cam = this.c.camera, v = this.v.set(p[0], p[1], p[2]);
    const dist = Math.hypot(v.x - cam.position.x, v.z - cam.position.z);
    v.project(cam);
    const behind = v.z > 1; let x = behind ? -v.x : v.x, y = behind ? -v.y : v.y;
    const edge = behind || Math.abs(x) > 0.94 || Math.abs(y) > 0.88;
    if (edge) { const k = Math.max(Math.abs(x) / 0.94, Math.abs(y) / 0.88, 1e-3); x /= k; y /= k; if (behind) y = -0.88; }
    m.style.transform = `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    m.classList.toggle('edge', edge);
    const s = Math.round(dist) + 'm'; if (m._s.textContent !== s) m._s.textContent = s;
  }
  drawObjs() {
    const L = this.sites.map(s => `<li class="${s.done ? 'done' : s === this.cur ? 'cur' : ''}">${s.title}${s.prog ? ` <em>${s.prog}</em>` : ''}</li>`);
    L.push(`<li class="${this.phase === 'exfil' ? 'cur' : ''}${this.sites.every(s => s.done) ? '' : ' wait'}">탈출${this.exfilT != null && this.phase === 'exfil' ? ` <em>${this.exfilT > 0 ? Math.ceil(this.exfilT) + '초' : '탑승!'}</em>` : ''}</li>`);
    const h = L.join('');
    if (h !== this._objsHtml) { this._objsHtml = h; this.ui.objs.innerHTML = h; }
    const lv = '증원 ' + '■'.repeat(Math.max(0, this.lives)) + '□'.repeat(Math.max(0, (this.D?.lives || LIVES) - this.lives));
    if (this.ui.lives.textContent !== lv) this.ui.lives.textContent = lv;
  }

  // ───── 시작 · 끝 ─────
  okSpot(x, y, z) {
    const { physics } = this.c;
    const inPlay = this.cfg.inPlay;
    if (!inPlay(x, z)) return null;
    const h = physics.ray({ x, y: y + 1.2, z }, { x: 0, y: -1, z: 0 }, 2.2);
    if (!h || h.normal.y < 0.7) return null;
    let p = V(x, h.point.y, z);
    if (!physics.standClear(p.x, p.y, p.z)) { p = physics.freeSpot(p, 4); if (!physics.standClear(p.x, p.y, p.z) || !inPlay(p.x, p.z)) return null; }
    return p;
  }
  // 목표 n개: 후보를 섞어 서로 멀리 떨어진 것부터 (40m 미만이면 뒤로 미룸)
  pickSites(n) {
    const all = this.cfg.sites.slice().sort(() => Math.random() - 0.5), out = [];
    for (const far of [70, 40, 0]) for (const s of all) {
      if (out.length >= n) break;
      if (out.includes(s)) continue;
      if (out.every(o => Math.hypot(o.at[0] - s.at[0], o.at[2] - s.at[2]) >= far)) out.push(s);
    }
    return out;
  }
  // variant: 'soldier' (1 · 무장 병력) | 'zombie' (2 · 감염체 무리)
  start(variant = 'soldier', diff = 3) {
    const D = this.D = DIFFS[diff] || DIFFS[3];
    this.maxAlive = Math.round(MAX_ALIVE * Math.min(1.35, D.en)); this.guardsN = Math.max(3, Math.round(GUARDS * D.en)); this.zAlive = Math.min(LITE ? 32 : 50, Math.round(Z_ALIVE * D.en));
    this.gigaLeft = D.giga === 'none' ? 0 : D.n === 5 ? 2 : 1;
    if (this.c.zombies) this.c.zombies.hpMul = D.hp;
    const { soldiers, level, comms, objective, weapons, player } = this.c;
    if (!this.spots) this.spots = this.cfg.spots.map(([x, z]) => this.okSpot(x, 0, z)).filter(Boolean);
    this.stop(true);
    this.variant = variant; this.support = false;
    this.active = true; this.over = false; this.t = 0;
    this.lives = D.lives; this.phase = 'ops'; this.exfilT = null; this.ship = null;
    this.flareCd = 25; this.patrolT = 45; this.events = []; this.flyers = []; this.pods = []; this.turrets = []; this.flares = []; this.beacons = []; this.shells = [];
    this.calls = stratLoadout.active().map(id => ({ id, ...STRATAGEMS[id] }));
    this.cool = this.calls.map(() => 0); this.menu = false; this.aimCall = -1; this.block = false; this.seq = '';
    this.renderCalls();
    this.c.weapons.clearSupport(); this.c.weapons.fire.clear();
    this.markEls = new Map(); this.ui.marks.replaceChildren();
    this.items = [];
    this.root.visible = true;
    soldiers.setCampaign();
    // 목표 3곳 (박격포와 탱크처럼 가까운 곳끼리도 섞일 수 있음)
    const pool = this.pickSites(D.sites);
    this.sites = pool.map(def => this.makeSite(def));
    this.cur = null;
    // 전체 지도의 적 출현 지역: 목표 둘레를 정확한 자리 대신 근처로 뭉뚱그린 원 (중심을 6~16m 비틀고 반경 32~44m)
    this.zones = this.sites.map(st => { const a = Math.random() * 6.28, d = rnd(6, 16); return { x: st.at[0] + Math.cos(a) * d, z: st.at[2] + Math.sin(a) * d, r: rnd(32, 44), site: st }; });
    // 투입·탈출 지점: 목표에서 먼 곳
    const far = (q) => Math.min(...this.sites.map(s => Math.hypot(s.at[0] - q[0], s.at[2] - q[1])));
    const DR = this.cfg.drops, drops = DR.filter(q => far(q) > 45); const d0 = (drops.length ? drops : DR)[Math.floor(Math.random() * (drops.length || DR.length))];
    this.insert = d0;
    const ex = this.cfg.exfil.slice().sort((a, b) => Math.hypot(b[0] - d0[0], b[1] - d0[1]) - Math.hypot(a[0] - d0[0], a[1] - d0[1]))[0];
    this.exfil = this.okSpot(ex[0], 0, ex[1]) || V(ex[0], 0, ex[1]);
    // 경계병 (좀비 작전: 목표 둘레에 잠든 무리)
    if (variant === 'zombie') this.zStart();
    else for (const s of this.sites) for (const g of s.guardSpots) {
      const d = this.take(); if (!d) break;
      soldiers.spawnGuard(d, { p: g.p, yaw: g.yaw, patrol: g.patrol, hp: Math.round(65 * D.hp) });
      s.guards.push(d);
    }
    weapons.refill(); player.armor = 100;
    this.dropAt(d0[0], d0[1], true);
    comms.clearRadio(); objective.reset();
    comms.startTimer('작전 시간', D.time, () => this.end(false, '작전 시간이 다 됐습니다.'));
    comms.triggerRadioComms('TF-09 HQ', variant === 'zombie' ? `낙하 투입. 구역 전체가 감염체 천지다. 목표는 ${this.sites.map(s => s.title).join(', ')}. 머리를 노려라.` : `낙하 투입. 목표는 ${this.sites.map(s => s.title).join(', ')}. 스트라타젬은 Z 단말기.`, 6);
    objective.updateObjective(`작전 목표 ${this.sites.length}개 처리 · 난이도 ${D.n} ${D.name}`, null);
    this.ui.box.hidden = false; this.ui.calls.hidden = false; document.body.classList.add('pve');
    this.drawObjs();
  }
  // 교전·웨이브: 스트라타젬만 (목표·적 관리 없음)
  startSupport() {
    this.stop(true);
    this.active = true; this.support = true; this.variant = 'soldier'; this.over = false; this.t = 0; this.phase = 'support';
    this.D = DIFFS[3]; this.maxAlive = MAX_ALIVE; this.guardsN = GUARDS; this.zAlive = Z_ALIVE;
    this.lives = LIVES; this.exfilT = null; this.ship = null; this.sites = []; this.cur = null; this.drop = null;
    this.events = []; this.flyers = []; this.pods = []; this.turrets = []; this.flares = []; this.beacons = []; this.shells = []; this.items = [];
    this.calls = stratLoadout.active().map(id => ({ id, ...STRATAGEMS[id] }));
    this.cool = this.calls.map(() => 0); this.menu = false; this.aimCall = -1; this.block = false; this.seq = '';
    this.renderCalls();
    this.markEls = new Map(); this.ui.marks.replaceChildren();
    this.root.visible = true;
    this.ui.box.hidden = true; this.ui.calls.hidden = false; document.body.classList.add('pve');
  }
  stop(keepUi = false) {
    const { level, hud } = this.c;
    if (this.variant === 'zombie') this.c.zombies?.clear();
    this.support = false; this.ins.cancel(); this.ins.heli.g.visible = false;
    if (this.items) for (const it of this.items) { const i = level.interactables.indexOf(it); if (i >= 0) level.interactables.splice(i, 1); }
    this.items = [];
    const srv = level.interactables.find(x => x.id === 'server'); if (srv?.pve) { srv.enabled = false; delete srv.pve; srv.label = '자료 내려받기'; }
    this.root.clear(); this.root.visible = false; this.aimMk = null; this.falling = [];
    this.active = false; this.menu = false; this.aimCall = -1; this.seq = '';
    this.ui.arm.hidden = true; document.body.classList.remove('pvTyping');
    if (!keepUi) { this.ui.box.hidden = true; this.ui.calls.hidden = true; this.ui.marks.replaceChildren(); document.body.classList.remove('pve', 'pvMenu'); hud.waveBanner(null); this.c.weapons.clearSupport(); this.c.weapons.fire.clear(); }
    this.markEls = new Map();
  }
  end(ok, why = '') {
    if (!this.active || this.over) return;
    this.over = true;
    const s = this.c.stats, acc = s.shots ? Math.round(s.hits / s.shots * 100) : 0;
    const res = { ok, why, time: this.t, kills: s.kills, heads: s.heads, acc, done: this.sites.filter(x => x.done).length, used: (this.D?.lives || LIVES) - Math.max(0, this.lives), diff: this.D?.n, total: this.sites.length };
    this.c.comms.stopTimer(); this.c.hud.waveBanner(null);
    this.menu = false; this.aimCall = -1; this.seq = ''; document.body.classList.remove('pvMenu', 'pvTyping');
    this.c.onEnd?.(res);
  }

  makeSite(def) {
    const { physics } = this.c;
    const s = { ...def, holdSec: def.hold || 0, hold: null, done: false, guards: [], targets: [], prog: '' };
    for (const t of def.targets || []) {
      const p = V(...t.p);
      const T = { site: s, kind: t.kind, hp: t.hp, p, dead: false, charge: -1 };
      if (t.kind !== 'tank') {
        const m = t.kind === 'relay' ? relayModel() : t.kind === 'jammer' ? jammerModel() : t.kind === 'nest' ? nestModel() : mortarModel();
        const at = this.okSpot(p.x, p.y, p.z) || p; at.y = Math.max(at.y, p.y);
        m.g.position.copy(at); m.g.rotation.y = Math.random() * 6.28; this.root.add(m.g); T.m = m; T.p = at;
        if (t.kind === 'mortar') T.fireT = rnd(4, 12);
      }
      // 폭약 설치 자리
      const pp = T.m ? T.m.g.localToWorld(T.m.plant.clone()) : p.clone().setY(0.6);
      const it = { type: 'pve', id: 'pv_' + s.id + s.targets.length, pos: pp, label: '폭약 설치', enabled: true, pve: T };
      this.c.level.interactables.push(it); this.items.push(it); T.it = it;
      s.targets.push(T);
    }
    if (def.upload) {
      const srv = this.c.level.interactables.find(x => x.id === def.upload);
      if (srv) { srv.enabled = true; srv.pve = { site: s, kind: 'upload' }; srv.label = '자료 업로드 시작'; s.term = srv.pos; }
    }
    // 경계병 자리 (못 서는 곳은 버림). 앞쪽 둘은 순찰
    s.guardSpots = [];
    const extra = [];   // 정해 둔 자리가 모자라면 목표 둘레에 더
    for (let k = 0; def.guards.length + extra.length < this.guardsN + 3 && k < 16; k++) { const a = k / 12 * 6.28 + rnd(-0.2, 0.2), r = rnd(9, 15); extra.push([def.at[0] + Math.cos(a) * r, def.at[2] + Math.sin(a) * r]); }
    for (const g of def.guards.concat(extra)) {
      if (s.guardSpots.length >= this.guardsN) break;
      const [x, y, z] = g.length > 2 ? g : [g[0], 0, g[1]];
      const p = this.okSpot(x, y, z); if (!p) continue;
      const yaw = Math.atan2(-(s.at[0] - p.x), -(s.at[2] - p.z)) + Math.PI + rnd(-0.6, 0.6);   // 목표를 등지고 바깥을 봄
      const a = rnd(0, Math.PI);
      s.guardSpots.push({ p, yaw, patrol: s.guardSpots.length < 2 && y < 0.5 ? [Math.cos(a), Math.sin(a), 6] : null });
    }
    void physics;
    return s;
  }

  // ───── 병사 풀 ─────
  take() {
    const { soldiers, camera } = this.c, f = soldiers.free()[0];
    if (f) return f;
    const dead = soldiers.list.filter(d => !d.alive).sort((a, b) => b.root.position.distanceToSquared(camera.position) - a.root.position.distanceToSquared(camera.position));
    if (dead.length) { soldiers.hide(dead[0]); return dead[0]; }
    return null;
  }
  aliveN() { return this.c.soldiers.list.reduce((n, d) => n + (d.alive && d.root.visible ? 1 : 0), 0); }
  // 투입 자리: from 근처(없으면 아무 데나), 플레이어와 minD~maxD, 될 수 있으면 안 보이는 곳
  pickSpot(minD = 22, maxD = 70, from = null) {
    const { camera, physics, player, soldiers } = this.c, eye = camera.position;
    const busy = soldiers.list.filter(d => d.alive).map(d => d.root.position);
    const c = this.spots.filter(p => { const d = Math.hypot(p.x - eye.x, p.z - eye.z); return d > minD && d < maxD && !busy.some(b => b.distanceTo(p) < 2); })
      .map(p => {
        const head = p.clone(); head.y += 1.5; const d = eye.clone().sub(head), len = d.length(); d.divideScalar(len);
        const hidden = !!physics.ray(head, d, Math.max(0, len - 0.3), player.collider, PLAYER_QUERY);
        return { p, s: (hidden ? 10 : 0) + Math.random() * 5 - (from ? Math.hypot(p.x - from.x, p.z - from.z) * 0.15 : 0) };
      }).sort((a, b) => b.s - a.s);
    return c[0]?.p.clone() || null;
  }
  hunters(n, from = null, opts = {}) {
    if (this.variant === 'zombie') return this.zHorde(n * 2, from, opts) + (Math.random() < 0.35 ? this.zHorde(1, from, { ...opts, kind: 'hunter' }) : 0);
    const { soldiers, camera } = this.c;
    let k = 0;
    for (let i = 0; i < n && this.aliveN() < this.maxAlive; i++) {
      const p = this.pickSpot(opts.minD || 22, opts.maxD || 70, from), d = p && this.take(); if (!d) break;
      p.x += rnd(-1.5, 1.5); p.z += rnd(-1.5, 1.5);
      const eye = camera.position;
      soldiers.spawn(d, p, Math.atan2(-(eye.x - p.x), -(eye.z - p.z)), { hp: Math.round(65 * this.D.hp), boost: 1 + Math.min(0.3, this.t / 3000), eye });
      d.pvHunter = true; k++;
    }
    return k;
  }

  // ───── 강하 ─────
  dropAt(x, z, first = false) {
    const { player, weapons } = this.c;
    const g = this.okSpot(x, 0, z) || V(x, 0, z);
    const tg = this.sites.find(s => !s.done)?.at || [this.exfil.x, 0, this.exfil.z];
    const yaw = Math.atan2(-(tg[0] - g.x), -(tg[2] - g.z));
    player.spawn = { x: g.x, y: g.y + 0.1, z: g.z, yaw };
    player.respawn(); player.armor = 100; weapons.refill();
    this.drop = { t: 0, at: g, first };
    this.ins.begin(g, yaw, first);
  }
  land() {
    const { player, hud, soldiers } = this.c, p = player.position(); p.y = player.feetY();
    this.drop = null; hud.waveBanner(null);
    soldiers.noise(p, 20);
  }
  died() {
    if (!this.active || this.over) return;
    this.lives--;
    if (this.drop) { this.drop = null; this.ins.cancel(); this.c.hud.waveBanner(null); }
    this.menu = false; this.aimCall = -1; this.seq = ''; document.body.classList.remove('pvMenu', 'pvTyping');
    // 들고 있던 지원 무기는 쓰러진 자리에 떨어짐 → 다시 가서 주울 수 있음
    const sup = this.c.weapons.clearSupport();
    if (sup) { const p = this.c.player.position(); p.y = this.c.player.feetY(); this.weaponPickup(sup.key, p, sup.ammo, true); }
    this.drawObjs();
    if (this.lives < 0) { this.lives = 0; this.end(false, '증원 병력을 모두 잃었습니다.'); }
  }
  redeploy() {
    // 죽은 자리 근처, 적이 적은 곳으로
    const { player, soldiers } = this.c, p = player.position();
    const foes = soldiers.targets.filter(d => d.alive && d.root.visible).map(d => d.root.position);
    const c = this.spots.map(q => {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      const near = foes.filter(f => f.distanceTo(q) < 25).length;
      return { q, s: -Math.abs(d - 30) * 0.2 - near * 6 + Math.random() * 3 };
    }).sort((a, b) => b.s - a.s);
    const q = c[0]?.q || V(this.insert[0], 0, this.insert[1]);
    this.dropAt(q.x + rnd(-2, 2), q.z + rnd(-2, 2));
    soldiers.calm?.();
    this.c.comms.triggerRadioComms('TF-09 HQ', `증원 투입. 남은 증원 ${this.lives}.`, 3);
  }

  // ───── 상호작용 (E) ─────
  interact(it) {
    const T = it.pve; if (!T || this.over) return false;
    const { audio, hud, comms, weapons, player } = this.c;
    if (T.kind === 'upload') {
      const s = T.site; if (s.done || s.hold) return true;
      it.enabled = false; s.hold = { t: 0, spawnT: 3 };
      audio.wristTap?.(); comms.triggerRadioComms('TF-09 HQ', '업로드 시작. 단말기 곁을 지켜라. 적이 몰려온다.', 4);
      this.c.soldiers.noise(player.position(), 60);
      return true;
    }
    if (T.kind === 'weapon') {
      const old = weapons.clearSupport();
      if (old) { const p = player.position(); p.y = player.feetY(); this.weaponPickup(old.key, p.add(V(0.6, 0, 0.6)), old.ammo); }
      weapons.giveSupport(T.weapon, T.ammo); audio.pickup();
      hud.toast(`${WEAPONS[T.weapon].name} 장착 · 3번`, 2);
      it.enabled = false; const k = this.items.indexOf(it); if (k >= 0) this.items.splice(k, 1);
      const j = this.c.level.interactables.indexOf(it); if (j >= 0) this.c.level.interactables.splice(j, 1);
      if (T.mesh) this.root.remove(T.mesh);
      return true;
    }
    if (T.kind === 'supply') {
      weapons.refill(); player.armor = 100; player.health = 100; audio.pickup(); T.uses--;
      hud.toast(`보급 완료 · 남은 보급품 ${T.uses}`, 2);
      it.label = `보급품 받기 (${T.uses})`;
      if (T.uses <= 0) { it.enabled = false; this.c.level.interactables.splice(this.c.level.interactables.indexOf(it), 1); }
      return true;
    }
    if (T.dead || T.charge >= 0) return true;
    T.charge = 6; T.beep = 6; it.enabled = false;
    audio.pin?.(); hud.toast('폭약 설치 · 6초 뒤 폭발 — 물러나세요', 2.4);
    T.chargeMesh = box(this.root, 0.26, 0.16, 0.1, mat(0x4a5233), it.pos.x, it.pos.y, it.pos.z);
    T.chargeLamp = box(this.root, 0.05, 0.05, 0.05, glow(0xff2020), it.pos.x, it.pos.y + 0.1, it.pos.z);
    return true;
  }

  // 폭발이 목표에 주는 피해 (main.js explode 에서)
  blast(pos, radius, damage) {
    if (!this.active) return;
    for (const s of this.sites) for (const T of s.targets) {
      if (T.dead || T.hp == null) continue;
      const d = Math.hypot(T.p.x - pos.x, T.p.z - pos.z);
      if (d < radius + 1.5) { T.hp -= damage * Math.max(0.25, 1 - d / (radius + 1.5)); if (T.hp <= 0) this.destroy(T); }
    }
  }
  destroy(T) {
    if (T.dead) return;
    T.dead = true; T.it.enabled = false;
    const { effects, audio, camera, comms } = this.c, p = T.p.clone();
    if (T.chargeMesh) { this.root.remove(T.chargeMesh, T.chargeLamp); }
    const big = T.kind === 'tank' ? 4 : 2;
    for (let i = 0; i < big; i++) this.events.push({ t: i * 0.35, fn: () => {
      const q = p.clone().add(V(rnd(-2, 2), T.kind === 'tank' ? rnd(1, 7) : rnd(0, 2), rnd(-2, 2)));
      effects.explosion(q, false); audio.explosion(q.distanceTo(camera.position), false);
      effects.shake = Math.max(effects.shake, Math.max(0.2, 1 - q.distanceTo(camera.position) / 60));
    } });
    T.burn = T.kind === 'tank' ? 40 : 18;   // 한동안 불타고 연기
    if (T.m) {
      for (const l of T.m.lights) l.visible = false;
      T.fall = { t: 0, ax: rnd(-1, 1), az: rnd(-1, 1) };
      if (T.m.tube) T.m.tube.visible = false;
    }
    const s = T.site;
    if (s.targets.every(x => x.dead)) this.siteDone(s);
    else { s.prog = `${s.targets.filter(x => x.dead).length}/${s.targets.length}`; comms.triggerRadioComms('TF-09 HQ', '하나 처리. 남은 것도 끝내.', 2.5); }
  }
  siteDone(s) {
    if (s.done) return;
    s.done = true; s.prog = ''; s.hold = null;
    const left = this.sites.filter(x => !x.done).length;
    this.c.audio.objDone?.();
    this.c.comms.triggerRadioComms('TF-09 HQ', left ? `${s.title} 완료. 남은 목표 ${left}.` : '모든 목표 완료. 탈출 지점으로 이동, 헬기를 부른다.', 4);
    if (!left) { this.phase = 'exfil'; this.exfilT = null; this.c.objective.updateObjective('탈출 지점으로 이동', [this.exfil.x, 1.5, this.exfil.z]); }
    this.drawObjs();
  }

  // ───── 지원 요청 ─────
  // Z / 목록 탭: 단말기 열기·닫기. 조준(호출 대기) 중이면 취소
  toggleMenu() {
    if (!this.active || this.over || this.c.player.dead) return;
    if (this.aimCall >= 0) { this.aimCall = -1; this.menu = false; }
    else this.menu = !this.menu;
    this.seq = '';
    document.body.classList.toggle('pvMenu', this.menu || this.aimCall >= 0);
    document.body.classList.toggle('pvTyping', this.menu);
    this.c.audio.hudBlip?.(this.menu ? 1 : 0);
  }
  // 방향 입력 (U D L R): 코드 앞부분이 맞는 것만 남음. 다 맞으면 그 스트라타젬을 들고 조준, 어느 것과도 안 맞으면 처음부터
  dir(d) {
    if (!this.menu) return;
    const seq = this.seq + d;
    const live = this.calls.map((c, i) => i).filter(i => this.calls[i].code.startsWith(seq));
    if (!live.length) { this.seq = ''; this.c.audio.empty?.(); this.ui.calls.classList.remove('bad'); void this.ui.calls.offsetWidth; this.ui.calls.classList.add('bad'); return; }
    this.seq = seq; this.c.audio.click?.(0, 2400 + seq.length * 180);
    const done = live.find(i => this.calls[i].code === seq);
    if (done == null) return;
    const C = this.calls[done];
    if (this.cool[done] > 0) { this.c.hud.toast(`${C.name} 재사용 대기 ${Math.ceil(this.cool[done])}초`, 1.4); this.c.audio.empty?.(); this.seq = ''; return; }
    this.menu = false; this.seq = ''; this.aimCall = done; this.block = true;
    document.body.classList.remove('pvTyping'); document.body.classList.add('pvMenu');
    this.c.audio.hudBlip?.(2);
  }
  // 무기 사격을 막을지 (메뉴·지정 중, 그리고 요청한 직후 버튼을 뗄 때까지)
  blocksFire(fire) { if (!fire) this.block = false; return this.active && (this.menu || this.aimCall >= 0 || this.block || !!this.drop); }
  aimPoint() {
    const { camera, physics, player } = this.c;
    const dir = V(0, 0, -1).applyQuaternion(camera.quaternion);
    const h = physics.ray(camera.position, dir, 160, player.collider, PLAYER_QUERY);
    if (!h) return null;
    // 벽에 맞으면 그 아래 바닥으로
    const g = physics.ray({ x: h.point.x - dir.x * 0.3, y: h.point.y + 0.3, z: h.point.z - dir.z * 0.3 }, { x: 0, y: -1, z: 0 }, 30);
    return g ? V(g.point.x, g.point.y, g.point.z) : V(h.point.x, h.point.y, h.point.z);
  }
  callIn(i, pos) {
    const C = this.calls[i], { audio, comms } = this.c;
    this.cool[i] = C.cd; this.aimCall = -1; document.body.classList.remove('pvMenu');
    const b = beaconModel(C.color); b.g.position.copy(pos); this.root.add(b.g);
    const delay = C.delay ?? 3.5;
    const B = { ...b, t: 0, life: delay + (C.cat === 'air' ? 2.5 : 1.5) }; this.beacons.push(B);
    if (C.danger) {   // 위험 반경 표시 (바닥의 붉은 큰 고리)
      const dr = new THREE.Mesh(new THREE.RingGeometry(C.danger - 0.35, C.danger, 72), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      dr.rotation.x = -Math.PI / 2; dr.position.y = 0.08; b.g.add(dr);
    }
    audio.wristTap?.(); comms.triggerRadioComms(C.cat === 'air' ? '전투기 HAWK' : 'TF-09 HQ', C.cat === 'air' ? `${C.name} 진입 ${delay}초. 위험 반경 ${C.danger}m, 엄폐하라.` : `${C.name} 요청 확인. ${delay}초.`, 2.4);
    if (C.cat === 'air') this.c.hud.toast(`⚠ ${C.name} — 위험 반경 ${C.danger}m · 나도 다침`, 2.6);
    if (C.cat === 'air') this.airRun(C, pos, delay);
    else {
      this.events.push({ t: delay - 1.4, fn: () => this.dropPod(pos.clone(), C.cat === 'weapon' ? 'weapon:' + C.weapon : C.id) });
    }
  }
  // 공중 지원: 플레이어 → 조준점 방향으로 전투기가 낮게 쓸고 지나가며 폭탄을 줄지어 떨굼
  //   첫 폭탄이 delay 초에 터지고, 나머지는 전투기 속도에 맞춰 차례로. 폭탄은 1.2초 동안 비스듬히 떨어짐
  airRun(C, pos, delay) {
    const { camera, physics, audio } = this.c;
    let dx = pos.x - camera.position.x, dz = pos.z - camera.position.z; const l = Math.hypot(dx, dz);
    if (l < 1) { const a = rnd(0, 6.28); dx = Math.cos(a); dz = Math.sin(a); } else { dx /= l; dz /= l; }
    const dir = V(dx, 0, dz), side = V(-dz, 0, dx), SPD = 150, ALT = 48, FALL = 1.2, n = C.bombs, gap = C.gap;
    const jets = C.jets || 1;
    for (let j = 0; j < jets; j++) {
      const lat = jets > 1 ? (j - (jets - 1) / 2) * 12 : 0;
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * gap, q = pos.clone().addScaledVector(dir, o).addScaledVector(side, lat + rnd(-1, 1));
        const g = physics.ray({ x: q.x, y: q.y + 20, z: q.z }, { x: 0, y: -1, z: 0 }, 40); if (g) q.y = g.point.y;
        const tImpact = delay + (o + (n - 1) / 2 * gap) / SPD + j * 0.35;
        this.events.push({ t: tImpact - FALL, fn: () => this.flyers.push({ kind: 'bomb', g: (() => { const b = bombModel(C.napalm); this.root.add(b); return b; })(), from: q.clone().addScaledVector(dir, -SPD * FALL * 0.45).setY(q.y + ALT), to: q, t: 0, dur: FALL,
          fn: () => this.airHit(C, q) }) });
      }
      // 전투기: 조준점 위를 지나는 시각 = 가운데 폭탄을 놓는 시각
      const tOver = delay - FALL + (n - 1) / 2 * gap / SPD + j * 0.35 + FALL * 0.45 * 0;
      const c0 = pos.clone().addScaledVector(side, lat).setY(pos.y + ALT + 6);
      this.events.push({ t: Math.max(0, tOver - 4), fn: () => { const J = jetModel(); this.root.add(J.g); this.flyers.push({ kind: 'jet', g: J.g, burn: J.burn, from: c0.clone().addScaledVector(dir, -SPD * 4), to: c0.clone().addScaledVector(dir, SPD * 4), t: 0, dur: 8, dir: dir.clone() }); } });
    }
    this.events.push({ t: Math.max(0, delay - FALL - 1.6), fn: () => audio.jet?.() });
  }
  airHit(C, q) {
    const { effects, camera, weapons, soldiers } = this.c;
    this.c.explode(C.blast, q);
    // 큰 폭발: 불기둥 몇 개 + 넓은 먼지 고리
    // 공중 폭탄: 건물 높이만 한 불덩이 + 솟는 검은 연기 기둥 (멀리서도 보이게)
    const big = C.blast === 'airbomb' ? 1.25 : 1;
    effects.emit(q.clone().setY(q.y + 2), { life: 0.35, size: [6 * big, 22 * big], tex: 'flash', additive: true, color: 0xffd9a0 });
    for (let k = 0; k < 9; k++) effects.emit(q.clone().add(V(rnd(-3, 3), rnd(1, 4), rnd(-3, 3))), { vel: [rnd(-5, 5), rnd(6, 16), rnd(-5, 5)], life: rnd(0.8, 1.4), size: [4 * big, rnd(9, 14) * big], tex: 'fire', additive: true, color: C.napalm ? 0xff7a2a : 0xffa050, drag: 1.5 });
    for (let k = 0; k < 8; k++) effects.emit(q.clone().add(V(rnd(-3, 3), rnd(2, 6), rnd(-3, 3))), { vel: [rnd(-1.5, 1.5), rnd(5, 11), rnd(-1.5, 1.5)], life: rnd(3.5, 6), size: [6 * big, rnd(14, 22) * big], tex: 'smokeDark', color: 0x3a3632, opacity: 0.8, drag: 0.6 });
    for (let k = 0; k < 10; k++) effects.emit(q.clone().setY(q.y + 1), { vel: [rnd(-18, 18), rnd(8, 22), rnd(-18, 18)], life: rnd(1, 2), size: [0.5, 0.3], tex: 'spark', additive: true, gravity: 18, color: 0xffc070 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; effects.emit(q.clone().setY(q.y + 0.4), { vel: [Math.cos(a) * 13, 1, Math.sin(a) * 13], life: 1.6, size: [1, 4.5], tex: 'dust', color: 0x8d8576, opacity: 0.6, drag: 2 }); }
    effects.shake = Math.max(effects.shake, Math.max(0.25, 1.4 - q.distanceTo(camera.position) / 45));
    if (C.napalm) {
      weapons.fire.patch(q.clone(), 4.6, 14, 'napalm');
      for (const d of soldiers.targets) if (d.alive && d.root.visible && d.root.position.distanceTo(q) < 6.5) weapons.fire.ignite(d, 7);
    }
  }
  updateFlyers(dt) {
    const { effects, camera } = this.c;
    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const F = this.flyers[i]; F.t += dt; const k = Math.min(1, F.t / F.dur);
      if (F.kind === 'jet') {
        F.g.position.lerpVectors(F.from, F.to, k); F.g.lookAt(F.g.position.clone().add(F.dir));
        F.g.rotation.z += Math.sin(F.t * 1.3) * 0.05;
        F.burn.scale.set(1, 1, 2.2 + Math.random() * 0.8);
        if (Math.random() < 0.6) effects.emit(F.g.position.clone().addScaledVector(F.dir, -8), { vel: [0, 0, 0], life: 0.5, size: [0.8, 2.5], tex: 'smoke', color: 0x9a9690, opacity: 0.25 });
      } else {
        const x = F.from.x + (F.to.x - F.from.x) * k, z = F.from.z + (F.to.z - F.from.z) * k, y = F.from.y + (F.to.y - F.from.y) * (k * 0.35 + k * k * 0.65);
        const p0 = F.g.position.clone(); F.g.position.set(x, y, z);
        if (F.t > dt) F.g.lookAt(F.g.position.clone().add(F.g.position.clone().sub(p0)));
      }
      if (k >= 1) { this.root.remove(F.g); this.flyers.splice(i, 1); F.fn?.(); }
    }
    void camera;
  }
  // 지원 무기 줍는 자리 (포드에서 나온 것 / 쓰러진 자리에 떨어진 것)
  weaponPickup(key, p, ammo = null, dropped = false) {
    const W = WEAPONS[key], T = { kind: 'weapon', weapon: key, ammo };
    const it = { type: 'pve', id: 'pv_w' + Math.random(), pos: p.clone().add(V(0, 0.5, 0)), label: `${W.name} 줍기`, enabled: true, pve: T, wkey: key };
    this.c.level.interactables.push(it); this.items.push(it);
    // 바닥에 놓인 무기 상자 (작은 표시)
    const g = new THREE.Group(); g.position.copy(p);
    box(g, 0.9, 0.18, 0.3, mat(0x3d4330), 0, 0.09, 0);
    box(g, 0.92, 0.04, 0.05, glow(0x47a8ff), 0, 0.2, 0.13);
    this.root.add(g); T.mesh = g;
    if (dropped) this.c.hud.toast(`${W.name}을(를) 떨어뜨림 · 그 자리에서 다시 주울 수 있음`, 2.4);
  }
  streak(q) { const { effects } = this.c; for (let k = 0; k < 6; k++) effects.emit(q.clone().setY(q.y + 6 + k * 5), { vel: [0, -60, 0], life: 0.2, size: [0.5, 0.3], tex: 'spark', additive: true, color: 0xffc070 }); }
  dropPod(pos, kind) {
    const pod = podModel(); pod.position.copy(pos).setY(pos.y + 70); this.root.add(pod);
    this.falling = this.falling || [];
    this.falling.push({ pod, pos, kind, t: 0, dur: 1.4 });
    this.c.audio.whistle?.(1.4);
  }
  podLanded(F) {
    const { explode, level } = this.c;
    explode('pod', F.pos.clone());
    F.pod.position.copy(F.pos); this.pods.push(F.pod);
    while (this.pods.length > 6) this.root.remove(this.pods.shift());
    if (F.kind.startsWith('weapon:')) {
      const key = F.kind.slice(7);
      this.weaponPickup(key, F.pos.clone().add(V(1.3, 0, 0)));
      this.c.comms.triggerRadioComms('TF-09 HQ', `${WEAPONS[key].name} 도착. 포드에서 꺼내.`, 2);
    } else if (F.kind === 'supply') {
      const T = { kind: 'supply', uses: 2 };
      const it = { type: 'pve', id: 'pv_sup' + Math.random(), pos: F.pos.clone().add(V(1.2, 0.6, 0)), label: '보급품 받기 (2)', enabled: true, pve: T };
      level.interactables.push(it); this.items.push(it);
      this.c.comms.triggerRadioComms('TF-09 HQ', '보급품 도착.', 2);
    } else if (F.kind === 'sentry' || F.kind === 'rsentry') {
      const rk = F.kind === 'rsentry';
      const m = turretModel(rk); m.g.position.copy(F.pos).add(V(1.4, 0, 0)); m.g.scale.setScalar(0.01); this.root.add(m.g);
      this.turrets.push({ ...m, t: 0, life: rk ? 75 : 60, ammo: rk ? 12 : 180, fireT: 0.8, target: null, scanT: 0, rocket: rk });
    }
  }
  updateTurrets(dt) {
    const { soldiers, effects, audio, camera, physics, player, stats, hud } = this.c;
    const tmp = V(), muzzle = V();
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const T = this.turrets[i]; T.t += dt;
      T.g.scale.setScalar(Math.min(1, T.t / 0.6));
      if (T.t > T.life || T.ammo <= 0) { effects.explosion(T.g.position.clone().setY(T.g.position.y + 0.8), false); audio.explosion(T.g.position.distanceTo(camera.position), false); this.root.remove(T.g); this.turrets.splice(i, 1); continue; }
      T.pitch.updateWorldMatrix(true, false); muzzle.set(0, 0.03, -1.15); T.pitch.localToWorld(muzzle);
      T.scanT -= dt;
      if (T.scanT <= 0) {   // 가장 가까운, 보이는 적
        T.scanT = 0.3; T.target = null; let bd = T.rocket ? 70 : 48;
        for (const d of soldiers.targets) {
          if (!d.alive || !d.root.visible) continue;
          const c = d.chest(tmp), dist = c.distanceTo(muzzle); if (dist > bd) continue;
          const dir = c.clone().sub(muzzle).normalize();
          if (physics.ray(muzzle, dir, Math.max(0, dist - 0.6), player.collider, PLAYER_QUERY)) continue;
          bd = dist; T.target = d;
        }
      }
      const d = T.target;
      if (!d || !d.alive) { T.head.rotation.y += dt * 0.6; continue; }
      const c = d.chest(tmp), to = c.clone().sub(T.head.getWorldPosition(V()));
      const want = Math.atan2(-to.x, -to.z); let dy = want - T.head.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      T.head.rotation.y += dy * Math.min(1, dt * 8);
      T.pitch.rotation.x = Math.atan2(to.y, Math.hypot(to.x, to.z));
      T.fireT -= dt;
      if (T.rocket) {   // 로켓 포탑: 2초마다 로켓 한 발 (가장 가까운 적)
        if (T.fireT <= 0 && Math.abs(dy) < 0.1) {
          T.fireT = 2.2; T.ammo--;
          const dir = c.clone().sub(muzzle).normalize();
          this.c.launch?.('rocket', muzzle.clone(), dir.multiplyScalar(WEAPONS.rocket.proj.speed));
          effects.emit(muzzle, { life: 0.1, size: [0.5, 0.8], tex: 'flash', additive: true, color: 0xffd090 });
          for (let k = 0; k < 4; k++) effects.emit(muzzle.clone().addScaledVector(dir, -0.8), { vel: [-dir.x * 4 + rnd(-1, 1), rnd(0, 1), -dir.z * 4 + rnd(-1, 1)], life: 1.2, size: [0.3, 1.8], tex: 'smoke', color: 0xb8b4ac, opacity: 0.3, drag: 2 });
          audio.shot?.('rocket');
          soldiers.noise(muzzle, 40);
        }
        continue;
      }
      if (T.fireT <= 0 && Math.abs(dy) < 0.15) {
        T.fireT = 0.11; T.ammo--;
        const dir = c.clone().sub(muzzle).normalize().add(V(rnd(-0.02, 0.02), rnd(-0.02, 0.02), rnd(-0.02, 0.02))).normalize();
        const rc = new THREE.Raycaster(muzzle, dir, 0, 60);
        const hit = rc.intersectObjects(soldiers.hitAll, false).find(h => { const x = h.object.userData.dummy; return x.alive && x.root.visible; });
        let end = muzzle.clone().addScaledVector(dir, 60);
        if (hit) {
          const x = hit.object.userData.dummy, zone = hit.object.userData.zone, info = { point: hit.point, dir, proxy: hit.object, force: 1.6 };
          info.stagger = 1; const killed = x.hit(zone === 'head' ? 60 : 24, info);
          if (killed) { stats.kills++; hud.kill(false, 'sentry'); }
          if (info.surf) effects.blood(info.surf, dir, info.exit, zone); else effects.impact(hit.point, dir.clone().negate(), 'flesh');
          end = hit.point;
        }
        effects.tracer(muzzle, end);
        effects.emit(muzzle, { life: 0.05, size: [0.25, 0.4], tex: 'flash', additive: true, color: 0xffd090 });
        const dist = muzzle.distanceTo(camera.position);
        audio.enemyShot(dist + 6, 0);
        soldiers.noise(muzzle, 30);
      }
    }
  }

  // ───── 좀비 작전: 무리 관리 ─────
  //   목표마다 잠든 떼(가까이 가거나 총소리에 깨어남) + 시간이 갈수록 늘어나는 떠도는 떼, 헌터 무리, 브루저 · 차저, 후반에 기가 워커 한 마리
  zStart() {
    const Zs = this.c.zombies; Zs.load(); Zs.on = true;
    this.zt = { horde: 4, hunter: rnd(40, 60), bruiser: rnd(75, 100), charger: rnd(160, 210), nest: 0 };
    this.giga = null; this.nested = false;
  }
  zSpot(p, r) {   // p 둘레 r 안의 설 수 있는 자리
    for (let k = 0; k < 6; k++) { const a = rnd(0, 6.28), d = rnd(r * 0.4, r), q = this.okSpot(p.x + Math.cos(a) * d, p.y || 0, p.z + Math.sin(a) * d); if (q) return q; }
    return null;
  }
  yawTo(p) { const e = this.c.camera.position; return Math.atan2(e.x - p.x, e.z - p.z); }
  zHorde(n, from = null, opts = {}) {
    const Zs = this.c.zombies, kind = opts.kind || 'walker';
    if (!Zs.ready(kind)) return 0;
    const p0 = opts.at || this.pickSpot(opts.minD || 22, opts.maxD || 65, from); if (!p0) return 0;
    let k = 0;
    for (let i = 0; i < n && Zs.alive() < this.zAlive + 16; i++) {
      const q = (ZBIG[kind] ? p0.clone() : this.zSpot(p0, 3.5) || p0.clone());
      const z = Zs.spawn(kind, q, this.yawTo(q) + rnd(-0.4, 0.4)); if (!z) break;
      z.dormant = !!opts.dormant; k++;
    }
    return k;
  }
  updateZombies(dt) {
    const Zs = this.c.zombies, { player, comms, camera } = this.c, T = this.zt, pp = player.position();
    if (!Zs.ready('walker')) return;
    if (!this.nested) {   // 목표마다 잠든 떼 (모델이 준비되면 한 번)
      this.nested = true;
      for (const s of this.sites) {
        const c = V(s.at[0], s.at[1], s.at[2]);
        for (let i = 0; i < Math.round((LITE ? 4 : 6) * this.D.en); i++) { const q = this.zSpot(c, 14); if (q) { const z = Zs.spawn('walker', q, rnd(0, 6.28)); if (z) z.dormant = true; } }
        if (Math.random() < 0.6) { const q = this.zSpot(c, 10); if (q) { const z = Zs.spawn(Math.random() < 0.5 ? 'hunter' : 'walker', q, rnd(0, 6.28)); if (z) z.dormant = true; } }
      }
      const bs = this.sites[Math.floor(Math.random() * this.sites.length)], bq = bs && this.okSpot(bs.at[0] + rnd(-6, 6), 0, bs.at[2] + rnd(-6, 6));
      if (bq && this.D.n >= 2) { const z = Zs.spawn('bruiser', bq, rnd(0, 6.28)); if (z) z.dormant = true; }
    }
    if (player.dead || this.drop) return;
    for (const k in T) T[k] -= dt;
    // 살아 있는 둥지: 가까이 오면 주기적으로 감염체를 토해 냄
    if (T.nest <= 0) {
      T.nest = rnd(14, 22);
      for (const s of this.sites) for (const N of s.targets) {
        if (N.kind !== 'nest' || N.dead || Math.hypot(N.p.x - pp.x, N.p.z - pp.z) > 90) continue;
        for (let i = 0, n = Math.round(rnd(2, 4)); i < n && Zs.alive() < this.zAlive + 10; i++) { const q = this.zSpot(N.p, 6); if (q) Zs.spawn(Math.random() < 0.2 ? 'hunter' : 'walker', q, this.yawTo(q)); }
      }
    }
    const done = this.sites.filter(s => s.done).length, heat = Math.min(1, this.t / 480) + done * 0.15 + (this.phase === 'exfil' ? 0.3 : 0);
    const awake = Zs.list.filter(z => z.alive && !z.dormant).length;
    // 떠도는 떼: 점점 많이
    if (T.horde <= 0) {
      T.horde = rnd(3, 6) * (1.2 - heat * 0.5) / this.D.en;
      const want = Math.round(((LITE ? 7 : 10) + heat * (Z_ALIVE - (LITE ? 7 : 10))) * this.D.en);
      if (awake < want) this.zHorde(Math.min(want - awake, Math.round(rnd(3, 6 + heat * 4))), null, { minD: 28, maxD: 70 });
    }
    if (T.hunter <= 0) { T.hunter = rnd(35, 55) * (1.2 - heat * 0.5); if (this.t > 40 && Zs.alive('hunter') < Math.round((LITE ? 4 : 6) * this.D.en)) { const n = this.zHorde(2 + (Math.random() < heat ? 1 : 0), null, { kind: 'hunter', minD: 30, maxD: 70 }); if (n) comms.triggerRadioComms('TF-09 HQ', '빠른 놈들이 온다. 낮게 달려 오는 것들 조심해.', 3); } }
    if (T.bruiser <= 0) { T.bruiser = rnd(80, 110); if (this.D.n >= 2 && this.t > 80 && Zs.alive('bruiser') < (LITE ? 1 : 2) + (heat > 0.8 ? 1 : 0) + (this.D.n >= 4 ? 1 : 0)) { if (this.zHorde(1, null, { kind: 'bruiser', minD: 35, maxD: 75 })) comms.triggerRadioComms('TF-09 HQ', '대형 감염체 접근. 등에 빛나는 혹이 약점이다.', 3.5); } }
    if (T.charger <= 0) { T.charger = rnd(150, 200) / (this.D.n >= 5 ? 1.5 : 1); if (this.D.n >= 3 && this.t > 170 && Zs.alive('charger') < 1) { if (this.zHorde(1, null, { kind: 'charger', minD: 45, maxD: 90 })) comms.triggerRadioComms('TF-09 HQ', '차저다! 앞은 뼈 방패라 안 뚫린다. 돌진을 옆으로 피하고 등 주머니를 쏴라.', 4.5); } }
    // 기가 워커: 난이도별 (1 없음 · 2 탈출 때 · 3 목표 2개 뒤 · 4~5 목표 1개 뒤, 5단계는 쓰러뜨리면 한 마리 더)
    const gk = this.D.giga, gOk = gk === 'none' ? false : gk === 'exfil' ? this.phase === 'exfil' : (done >= gk || this.phase === 'exfil');
    if (this.giga && !this.giga.alive) this.giga = null;
    if (!this.giga && this.gigaLeft > 0 && gOk && Zs.ready('giga') && (this.gigaLeft > 1 || !this.gigaT || this.t - this.gigaT > 90)) {
      const q = this.pickSpot(70, 120);
      if (q) { this.gigaLeft--; this.gigaT = this.t; this.giga = Zs.spawn('giga', q, this.yawTo(q)); comms.triggerRadioComms('TF-09 HQ', '초대형 반응... 기가 워커다! 공중 폭격을 아껴 둬. 가슴 핵이 약점.', 5); this.c.audio.actHit?.(); }
    }
    // 멀리 떨어져 길을 잃은 좀비는 거둠
    for (const z of Zs.list) if (z.alive && !z.dormant && z.kind !== 'giga' && z.root.position.distanceTo(pp) > 100) z.release();
    void camera;
  }

  // ───── 적: 신호탄 · 순찰 · 박격포 ─────
  updateEnemies(dt) {
    const { soldiers, player, comms, effects, camera, audio } = this.c;
    const pp = player.position();
    // 오래 못 보고 멀리 있는 사냥조는 거둠 (병사 풀 확보)
    for (const d of soldiers.list) if (d.alive && d.pvHunter && d.brain.lostT > 40 && d.root.position.distanceTo(pp) > 60) soldiers.hide(d);
    // 신호탄: 플레이어를 보고 교전 중인 병사가 쏨 → 잠시 뒤 그 근처로 증원 분대
    this.flareCd -= dt;
    if (this.flareCd <= 0 && !player.dead && !this.drop && this.D.n >= 2) {   // 신호탄 증원: 2단계부터
      const d = soldiers.list.find(x => x.alive && x.root.visible && x.brain?.state === 'combat' && x.brain.seen && x.root.position.distanceTo(pp) < 60);
      if (d) {
        this.flareCd = rnd(45, 60) / this.D.en;
        const p = d.root.position.clone().setY(d.root.position.y + 1.8);
        this.flares.push({ p, v: V(rnd(-2, 2), 26, rnd(-2, 2)), t: 0 });
        audio.flare?.(p.distanceTo(camera.position));
        comms.triggerRadioComms('TF-09 HQ', '적 신호탄! 증원 병력이 온다.', 3);
        const from = d.root.position.clone();
        this.events.push({ t: 9, fn: () => { if (this.active) this.hunters(LITE ? 4 : 6, from); } });
      } else this.flareCd = 1;
    }
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const F = this.flares[i]; F.t += dt;
      F.v.y -= (F.v.y > -2 ? 14 : 0) * dt; F.p.addScaledVector(F.v, dt);
      if ((F.k = (F.k || 0) + dt) > 0.04) { F.k = 0; effects.emit(F.p, { vel: [0, -1, 0], life: 0.7, size: [0.9, 0.2], tex: 'flash', additive: true, color: 0xff3020 }); effects.emit(F.p, { vel: [rnd(-0.3, 0.3), 0.2, rnd(-0.3, 0.3)], life: 2.5, size: [0.4, 2.2], tex: 'smoke', color: 0x6a2a24, opacity: 0.35 }); }
      if (F.t > 7) this.flares.splice(i, 1);
    }
    // 순찰조: 멀리서 나타나 플레이어 쪽을 살피러 옴
    this.patrolT -= dt;
    if (this.patrolT <= 0 && !this.drop) {
      this.patrolT = rnd(50, 75) / this.D.en;
      const p = this.aliveN() < this.maxAlive - 3 && this.pickSpot(55, 95);
      if (p) for (let k = 0; k < 4; k++) {
        const d = this.take(); if (!d) break;
        const q = p.clone().add(V(rnd(-2, 2), 0, rnd(-2, 2)));
        soldiers.spawnGuard(d, { p: q, yaw: Math.atan2(-(pp.x - q.x), -(pp.z - q.z)) });
        d.pvHunter = true;
        d.brain.suspect(pp.clone().add(V(rnd(-10, 10), 0, rnd(-10, 10))), 0.75);
      }
    }
    // 박격포: 근처에서 교전이 벌어지면 플레이어 주변을 포격 (점점 정확해짐). 3단계부터
    const hot = soldiers.list.some(x => x.alive && x.root.visible && x.brain?.state === 'combat');
    for (const s of this.sites) for (const T of s.targets) {
      if (T.kind !== 'mortar' || T.dead) continue;
      const dist = Math.hypot(T.p.x - pp.x, T.p.z - pp.z);
      if (!hot || player.dead || this.drop || dist > 130 || dist < 12 || this.D.n < 3) { T.fireT = Math.max(T.fireT, 3); T.acc = 0; continue; }
      T.fireT -= dt;
      if (T.fireT <= 0) {
        T.fireT = rnd(9, 13); T.acc = Math.min(1, (T.acc || 0) + 0.25);
        audio.thump?.(dist);
        effects.emit(T.p.clone().setY(T.p.y + 1.4), { vel: [0, 3, 0], life: 1.2, size: [0.4, 1.8], tex: 'smoke', color: 0x9a9890, opacity: 0.5 });
        const a = rnd(0, 6.28), r = rnd(3, 13 - 8 * T.acc), q = pp.clone().add(V(Math.cos(a) * r, 0, Math.sin(a) * r));
        const g = this.c.physics.ray({ x: q.x, y: pp.y + 3, z: q.z }, { x: 0, y: -1, z: 0 }, 12); q.y = g ? g.point.y : player.feetY();
        this.shellAt(q, 3.2);
      }
    }
  }
  // 떨어질 자리 경고 (붉은 고리) → t 초 뒤 폭발
  shellAt(q, t) {
    const b = beaconModel(0xff3020); b.beam.visible = false; b.g.position.copy(q); b.g.scale.setScalar(2.2); this.root.add(b.g);
    this.beacons.push({ ...b, t: 0, life: t });
    this.events.push({ t: t - 1.4, fn: () => this.c.audio.whistle?.(1.4) });
    this.events.push({ t, fn: () => this.c.explode('mortar', q) });
  }

  // ───── 매 프레임 ─────
  // fire: 사격 버튼(지정 확정용)
  update(dt, { fire = false } = {}) {
    if (!this.active) return;
    const { player, hud, camera, comms, objective, soldiers, effects } = this.c;
    if (!this.over) this.t += dt;
    for (let i = 0; i < this.cool.length; i++) this.cool[i] = Math.max(0, this.cool[i] - dt);
    // 예약된 일
    for (const e of this.events) e.t -= dt;
    const due = this.events.filter(e => e.t <= 0); this.events = this.events.filter(e => e.t > 0);
    for (const e of due) e.fn();
    if (this.flyers?.length) this.updateFlyers(dt);
    // 낙하산 강하 (수송기 → 자유 낙하 → 낙하산 → 착지)
    { const r = this.ins.update(dt, this.drop ? fire : false); if (this.drop) { this.drop.t += dt; if (r === 'landed') this.land(); } }
    // 낙하 중인 보급·포탑 포드
    if (this.falling) for (let i = this.falling.length - 1; i >= 0; i--) {
      const F = this.falling[i]; F.t += dt; const k = Math.min(1, F.t / F.dur);
      F.pod.position.set(F.pos.x, F.pos.y + 70 * (1 - k * k), F.pos.z);
      effects.emit(F.pod.position.clone().setY(F.pod.position.y + 3), { life: 0.5, size: [0.6, 1.5], tex: 'fire', additive: true, color: 0xffa050 });
      if (k >= 1) { this.falling.splice(i, 1); this.podLanded(F); }
    }
    // 표지·경고 고리
    for (let i = this.beacons.length - 1; i >= 0; i--) {
      const B = this.beacons[i]; B.t += dt;
      const s = 1 + 0.15 * Math.sin(B.t * 10); B.ring.scale.setScalar(s); B.ring.material.opacity = 0.5 + 0.4 * Math.abs(Math.sin(B.t * 6));
      if (B.t > B.life) { this.root.remove(B.g); this.beacons.splice(i, 1); }
    }
    // 목표: 폭약 타이머 · 업로드 · 불타는 잔해
    for (const s of this.sites) {
      for (const T of s.targets) {
        if (T.charge >= 0 && !T.dead) {
          T.charge -= dt;
          const sec = Math.ceil(T.charge); if (sec !== T.beep) { T.beep = sec; this.c.audio.timerBeep?.(sec <= 2); }
          if (T.chargeLamp) T.chargeLamp.visible = Math.sin(this.t * (T.charge < 2 ? 30 : 12)) > 0;
          if (T.charge <= 0) { this.c.explode('charge', T.it.pos.clone()); this.destroy(T); }
        }
        if (T.burn > 0) {
          T.burn -= dt;
          if ((T.bk = (T.bk || 0) + dt) > (T.kind === 'tank' ? 0.07 : 0.15)) {
            T.bk = 0; const q = T.p.clone().add(V(rnd(-1.5, 1.5), T.kind === 'tank' ? rnd(2, 8) : rnd(0.3, 1.5), rnd(-1.5, 1.5)));
            effects.emit(q, { vel: [rnd(-0.4, 0.4), 2.5, rnd(-0.4, 0.4)], life: 0.8, size: [0.8, 0.3], tex: 'fire', additive: true, color: 0xff8a3a });
            if (Math.random() < 0.4) effects.emit(q.setY(q.y + 1.5), { vel: [rnd(-0.5, 0.5), 3, rnd(-0.5, 0.5)], life: 3, size: [1, 4], tex: 'smoke', color: 0x232220, opacity: 0.55 });
          }
        }
        if (T.fall && T.fall.t < 1.4) {
          T.fall.t += dt; const k = Math.min(1, T.fall.t / 1.4), e = k * k;
          const lim = T.kind === 'relay' ? 1.35 : 0.7;
          T.m.mast.rotation.x = T.fall.ax * lim * e; T.m.mast.rotation.z = T.fall.az * lim * e;
          if (T.kind === 'mortar') T.m.mast.position.y = -0.3 * e;
          if (T.kind === 'nest') { T.m.mast.rotation.set(0, 0, 0); T.m.mast.scale.set(1 + 0.25 * e, 1 - 0.75 * e, 1 + 0.25 * e); }
        }
        if (T.m?.lamp && !T.dead) T.m.lamp.visible = Math.sin(this.t * 3) > 0;
        if (T.kind === 'nest' && !T.dead) { const b = Math.sin(this.t * 2.4 + T.p.x) * 0.5 + 0.5; T.m.mast.scale.set(1 + b * 0.05, 1 + b * 0.08, 1 + b * 0.05); for (const l of T.m.lights) l.material.color.setRGB(0.9 + b * 0.6, 0.55 + b * 0.5, 0.1); }
      }
      const H = s.hold;
      if (H && !s.done) {
        const tp = s.term, dist = Math.hypot(tp.x - player.position().x, tp.z - player.position().z);
        const on = dist < 14 && !player.dead;
        if (on) H.t += dt;
        s.prog = `${Math.min(100, Math.floor(H.t / s.holdSec * 100))}%`;
        hud.waveBanner(on ? `자료 업로드 ${s.prog}` : '업로드 멈춤 — 단말기 곁으로');
        H.spawnT -= dt;
        if (H.spawnT <= 0) { H.spawnT = rnd(4, 7); this.hunters(3, V(tp.x, 0, tp.z), { minD: 20, maxD: 60 }); }
        if (H.t >= s.holdSec) { hud.waveBanner(null); this.siteDone(s); }
      }
    }
    // 탈출
    if (this.phase === 'exfil' && !this.over) this.updateExfil(dt);
    if (!this.over && !this.support) { if (this.variant === 'zombie') this.updateZombies(dt); else this.updateEnemies(dt); }
    this.updateTurrets(dt);
    // 지원 요청 지정
    if (this.aimCall >= 0) {
      const q = this.aimPoint();
      if (!this.aimMk) { const b = beaconModel(0xffd040); b.beam.scale.set(1, 0.15, 1); b.beam.position.y = 5; this.aimMk = b; this.root.add(b.g); }
      this.aimMk.g.visible = !!q; if (q) this.aimMk.g.position.copy(q);
      if (fire && !this.prevFire && q) this.callIn(this.aimCall, q);
    } else if (this.aimMk) this.aimMk.g.visible = false;
    this.prevFire = fire;
    // 화면: 스트라타젬 칸 (쿨타임 · 코드 입력 진행) · 목표 목록 · 표시
    const seq = this.seq;
    this.ui.cells.forEach((u, i) => {
      const C = this.calls[i], cd = this.cool[i];
      const w = cd > 0 ? (cd / C.cd * 100).toFixed(0) + '%' : '0%'; if (u.s.style.width !== w) u.s.style.width = w;
      const ct = cd > 0 ? Math.ceil(cd) + '초' : ''; if (u.cd.textContent !== ct) u.cd.textContent = ct;
      u.el.classList.toggle('cd', cd > 0); u.el.classList.toggle('sel', this.aimCall === i);
      const ok = this.menu && seq && C.code.startsWith(seq);
      u.el.classList.toggle('miss', this.menu && !!seq && !ok); u.el.classList.toggle('part', !!ok);
      u.ems.forEach((e, k) => e.classList.toggle('on', !!ok && k < seq.length));
    });
    const touch = document.body.classList.contains('touchUI');
    const hint = this.aimCall >= 0 ? (touch ? '같은 줄 탭: 취소' : 'Z: 취소') : this.menu ? (touch ? '화살표로 코드 입력 · 목록 탭: 닫기' : 'WASD·방향키로 코드 입력 · Z 닫기') : touch ? '목록을 탭해 스트라타젬' : 'Z 스트라타젬';
    if (this.ui.hint && this.ui.hint.textContent !== hint) this.ui.hint.textContent = hint;
    this.ui.calls.classList.toggle('open', this.menu);
    // 호출 대기: 조준점 아래 작은 글씨 (사격 또는 K)
    const armTxt = this.aimCall >= 0 ? `<b>${this.calls[this.aimCall].name}</b> · ${touch ? '사격 버튼' : '사격(K)'}: 조준한 자리에 호출` : '';
    if (this.ui.arm._t !== armTxt) { this.ui.arm._t = armTxt; this.ui.arm.innerHTML = armTxt; this.ui.arm.hidden = !armTxt; }
    this.drawObjs();
    // 지금 목표: 가장 가까운 남은 목표
    const pp = player.position();
    const left = this.sites.filter(s => !s.done);
    this.cur = left.sort((a, b) => Math.hypot(a.at[0] - pp.x, a.at[2] - pp.z) - Math.hypot(b.at[0] - pp.x, b.at[2] - pp.z))[0] || null;
    if (this.cur && objective.title !== this.cur.title) objective.updateObjective(this.cur.title, [this.cur.at[0], 2, this.cur.at[2]]);
    else if (this.cur) objective.pos = [this.cur.at[0], 2, this.cur.at[2]];
    for (const m of this.markEls.values()) m._used = false;
    for (const s of this.sites) {
      if (s.done) continue;
      if (s.upload && !s.hold) this.placeMark(this.mark('t_' + s.id, '업로드'), [s.term.x, s.term.y + 1, s.term.z]);
      else if (s.upload) this.placeMark(this.mark('t_' + s.id, '방어 ' + s.prog, 'hold'), [s.term.x, s.term.y + 1, s.term.z]);
      for (const T of s.targets) if (!T.dead) this.placeMark(this.mark('t_' + s.id + s.targets.indexOf(T), T.charge >= 0 ? `폭발 ${Math.ceil(T.charge)}` : s.title.split(' ')[0], T.charge >= 0 ? 'hot' : ''), [T.p.x, T.p.y + 2.5, T.p.z]);
    }
    if (this.phase === 'exfil') this.placeMark(this.mark('exfil', this.ship ? '탑승' : '탈출', 'ex'), [this.exfil.x, this.exfil.y + 2.5, this.exfil.z]);
    for (const it of this.items) if (it.pve?.kind === 'supply' && it.enabled) this.placeMark(this.mark(it.id, '보급', 'sup'), [it.pos.x, it.pos.y + 1, it.pos.z]);
    for (const it of this.items) if (it.pve?.kind === 'weapon' && it.enabled) this.placeMark(this.mark(it.id, WEAPONS[it.wkey].short, 'sup'), [it.pos.x, it.pos.y + 0.8, it.pos.z]);
    for (const [id, m] of this.markEls) if (!m._used) { m.remove(); this.markEls.delete(id); }
    void comms; void soldiers;
  }
  target() { return this.phase === 'exfil' ? [this.exfil.x, 1.5, this.exfil.z] : this.cur ? [this.cur.at[0], 2, this.cur.at[2]] : null; }

  updateExfil(dt) {
    const { player, hud, comms, effects, camera, audio } = this.c, pp = player.position();
    const dist = Math.hypot(this.exfil.x - pp.x, this.exfil.z - pp.z);
    if (this.exfilT == null) {
      if (dist < 9) {
        this.exfilT = this.D.exfil; comms.triggerRadioComms('헬기 KESTREL', `탈출 요청 수신. ${this.D.exfil}초 뒤 도착. 착륙 지점을 지켜라.`, 4);
        this.c.objective.updateObjective('헬기가 올 때까지 버티기', [this.exfil.x, 1.5, this.exfil.z]);
        this.huntT = 2; this.c.soldiers.noise(pp, 80);
      }
      return;
    }
    if (this.exfilT > 0) {
      this.exfilT -= dt;
      hud.waveBanner(`헬기 도착까지 ${Math.ceil(this.exfilT)}초`);
      this.huntT -= dt;
      if (this.huntT <= 0) { this.huntT = rnd(3.5, 6); this.hunters(3, V(this.exfil.x, 0, this.exfil.z), { minD: 25, maxD: 75 }); }
      if (this.exfilT <= 10 && !this.ship) {   // 헬기 접근 (멀리서 낮게 날아와 기수를 들며 내려앉음)
        const s = this.ins.heli; s.g.visible = true;
        const a = Math.random() * Math.PI * 2; this.ship = { ...s, t: 0, from: V(Math.sin(a), 0, Math.cos(a)) };
        comms.triggerRadioComms('헬기 KESTREL', '접근 중. 옆문 열었다, 바로 타라.', 3);
      }
      if (this.exfilT <= 0) { this.c.objective.updateObjective('헬기에 탑승', [this.exfil.x, 1.5, this.exfil.z]); }
    }
    if (this.ship) {
      const S = this.ship; S.t += dt;
      const k = Math.min(1, S.t / 10), e = 1 - Math.pow(1 - k, 3), D = 160 * (1 - e);
      S.g.position.set(this.exfil.x + S.from.x * (D + 8), this.exfil.y + 0.05 + 45 * (1 - e) * (1 - e), this.exfil.z + S.from.z * (D + 8));   // 표시 지점 옆 8m 에 내려앉음
      S.g.rotation.set(-0.28 * Math.sin(Math.min(1, k * 1.15) * Math.PI) + (k < 0.5 ? 0.12 : 0), Math.atan2(-S.from.x, -S.from.z), 0);
      S.rotor.rotation.y += dt * 38; S.tail.rotation.x += dt * 70;
      S.strobe.visible = (S.t * 1.5) % 1 < 0.12;
      if (k > 0.7 && Math.random() < 0.5) effects.emit(V(this.exfil.x + rnd(-6, 6), this.exfil.y + 0.3, this.exfil.z + rnd(-6, 6)), { vel: [rnd(-6, 6), 0.5, rnd(-6, 6)], life: 1.2, size: [0.8, 3], tex: 'dust', color: 0x8d8576, opacity: 0.45, drag: 1.5 });
      if (((S.tk = (S.tk || 0) + dt) > 0.11)) { S.tk = 0; audio.rotor?.(S.g.position.distanceTo(camera.position)); }
      if (this.exfilT <= 0 && k >= 1) {
        hud.waveBanner('헬기에 탑승하라!');
        const sd = Math.hypot(S.g.position.x - pp.x, S.g.position.z - (pp.z));
        if (sd < 6.5 && !player.dead) { S.board = (S.board || 0) + dt; if (S.board > 0.8) this.end(true); }
      }
    }
  }
}
