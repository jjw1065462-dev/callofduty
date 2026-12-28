// 강습 작전 (PvE): 캠페인 항구 맵 전체가 작전 구역
//   · 목표 5곳 중 3곳을 무작위로 골라 차례 없이 처리 (폭약 설치 · 폭발물로 파괴 · 자료 업로드)
//   · 수송기에서 뛰어내려 낙하산으로 투입, 전사하면 남은 증원으로 근처에 다시 낙하
//   · 적: 목표마다 경계병, 주기적 순찰조, 교전 중인 병사가 쏘는 신호탄 → 증원 분대, 살아 있는 박격포 진지의 포격
//   · 스트라타젬 (Z 로 단말기 → 방향 코드 ↑↓←→ 입력 → 신호기를 던져(사격 · K) 떨어진 곳에 호출, P 는 발밑): 지원 무기 · 공중 지원(전투기 폭격) · 포탑 · 보급 (stratagems.js)
//   · 목표를 다 끝내면 탈출 지점에서 헬기를 불러 버티다가 탑승 → 성공
import * as THREE from 'three';
import { jetModel } from '../assets/aircraft.js';
import { relayModel, jammerModel, mortarModel, nestModel, bombModel, turretModel, beaconModel } from '../assets/facilities.js';
import * as SK from '../assets/facilitySkins.js';
import { postModel } from '../assets/postModel.js';
import { PLAYER_QUERY } from '../physics.js';
import { LITE } from '../settings.js';
import { STRATAGEMS, stratLoadout, arrows, iconOf, colorOf, ARROW } from './stratagems.js';
// 멀티 전용: 쓰러진 동료를 신호기 자리로 다시 떨어뜨림
const REINF = { id: 'reinf', name: '증원', cat: 'reinf', code: 'UDRLU', cd: 12, delay: 2.5, color: 0xffd84a };
const AIR_AFTER = 8;   // 공중 지원이 끝난 뒤 다음 공중 지원까지 (초)
import { DropPod, supplyCase, rackGun, rackPack, packMesh, callBeam, beamColor, POD_DELAY, POD_FALL } from './dropPod.js';
import { WEAPONS, PACKS, SLOT_ORDER, SENTRY } from '../weapons/config.js';
import { gunMesh } from '../weapons/gunSkins.js';
import { Insertion } from './insertion.js';
import { DIFFS } from './difficulty.js';
import { BossRun, bossState, bossApply } from './bossRun.js';
import { tuneCall, cdMulOf, packUp, unpackUp, val, extraReserve } from '../meta/hangar.js';

const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// 이 모듈의 난수: 평소엔 Math.random, 멀티 배치 때만 seed 난수 (three.js 의 개체 UUID 같은 다른 곳의 Math.random 은 건드리지 않음 → 기기와 상관없이 같은 배치)
let RNG = null;
const rand01 = () => (RNG ? RNG() : Math.random());   // 이름 주의: 함수 안의 지역 변수 R 과 겹치지 않게
const r2 = (x) => Math.round(x * 100) / 100;
export function withSeed(seed, fn) {
  let a = seed >>> 0; const prev = RNG;
  RNG = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { RNG = prev; }
}
const rnd = (a, b) => a + rand01() * (b - a);

// 지원·적 포격의 폭발 크기 (main.js explode 가 WEAPONS 에 없는 이름은 여기서 찾음)
export const BLAST = {   // pen: 장갑 관통 (0 없음 · 1 경 · 2 일반 · 3 중)
  strike: { radius: 9, damage: 420, pen: 3 },
  shell: { radius: 6.5, damage: 230, pen: 2 },
  pod: { radius: 3, damage: 600, pen: 3 },
  charge: { radius: 8, damage: 320, pen: 3 },   // 폭약 (목표 폭파)
  mortar: { radius: 5.5, damage: 120, pen: 2 },
  napalm: { radius: 6, damage: 170, pen: 2 },
  airbomb: { radius: 13, damage: 650, pen: 3 },   // 공중 정밀 타격 (폭탄 하나)
  carpet: { radius: 10.5, damage: 480, pen: 3 },   // 공중 융단 폭격 (폭탄 하나)
  tankgun: { radius: 5, damage: 150, pen: 3 },   // 적 전차 주포
  vehboom: { radius: 7, damage: 140, pen: 2 },   // 차량이 터질 때
  pipe: { radius: 22, damage: 520, pen: 3 },   // 가스관 분기점 폭파 (25m 밖으로)
};

const ZBIG = { bruiser: 1, charger: 1, giga: 1, citadel: 1 };
const OP_TIME = 20 * 60;          // 작전 제한 시간
const LIVES = 5;                  // 증원(재투입) 횟수
const MAX_ALIVE = LITE ? 22 : 34; // 한꺼번에 나와 있는 적 최대 수 (병사)
const GUARDS = LITE ? 6 : 8;      // 목표마다 경계병
// 좀비 작전: 한꺼번에 나와 있는 수 (워커 기준, 큰 것은 따로 제한)
const Z_ALIVE = LITE ? 40 : 72;
const DROP_H = 38;                // 강하 시작 높이

// 목표 후보 (x 동쪽, z 북쪽). guards: 경계병 자리 [x, z] 또는 [x, y, z]
const SITES = [
  { id: 'relay', title: '통신 중계기 파괴', at: [0, 0, 112], targets: [{ p: [0, 0, 112], kind: 'relay', hp: 420 }],
    guards: [[-4, 104], [4, 120], [-4, 120], [4, 104], [0, 96], [-9, 112], [9, 112]] },
  { id: 'fuel', title: '유류 탱크 폭파', at: [125, 0, 4], targets: [{ p: [116, 0, 3.2], kind: 'tank', hp: 360 }, { p: [134, 0, 3.2], kind: 'tank', hp: 360 }],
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
// 항구 섹터 격자: 서→동 A~F (50m), 남→북 1~4 (약 41m)
const campLabel = (x, z) => 'ABCDEF'[Math.max(0, Math.min(5, Math.floor((x + 150) / 50)))] + '-' + Math.max(1, Math.min(4, 1 + Math.floor((z + 36) / 41)));
const CAMP_GRID = [];
for (let ci = 0; ci < 6; ci++) for (let ri = 0; ri < 4; ri++) CAMP_GRID.push({ ax: -150 + ci * 50, bx: -100 + ci * 50, az: -36 + ri * 41, bz: 5 + ri * 41, label: 'ABCDEF'[ci] + '-' + (ri + 1) });
const CAMP_CFG = { sites: SITES, drops: DROPS, exfil: EXFIL, spots: SPOTS, inPlay, label: campLabel, grid: CAMP_GRID };


// ───── 모형 (간단한 기본 도형) ─────
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.2, ...o });
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
function box(g, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; }
function cyl(g, r0, r1, h, m, x, y, z, rx = 0, ry = 0, rz = 0, seg = 12) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; }

// 주 목표 모형: 위성 송신 단말기 · 운반할 샘플 용기 · 회수 지점
function terminalModel() {
  if (SK.facReady()) return SK.terminalSkin();
  const g = new THREE.Group(), body = mat(0x3b4238, { metalness: 0.5, roughness: 0.55 }), dark = mat(0x16191a, { metalness: 0.4 });
  box(g, 1.1, 1.0, 0.7, body, 0, 0.5, 0); box(g, 1.16, 0.08, 0.76, dark, 0, 1.02, 0);
  const scr = box(g, 0.86, 0.5, 0.06, glow(0x48ffa0), 0, 1.36, -0.12, -0.45); void scr;
  box(g, 0.98, 0.62, 0.05, dark, 0, 1.36, -0.08, -0.45);
  box(g, 0.9, 0.06, 0.3, dark, 0, 1.08, -0.3, -0.2);   // 자판
  cyl(g, 0.02, 0.02, 1.6, dark, 0.45, 1.8, 0.25); const lamp = box(g, 0.07, 0.07, 0.07, glow(0xffb020), 0.45, 2.62, 0.25);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 8, 0, Math.PI * 2, 0, 0.9), mat(0xb8bcb4, { side: THREE.DoubleSide, metalness: 0.3 }));
  dish.position.set(-0.3, 1.55, 0.3); dish.rotation.set(-0.9, 0.6, 0); dish.castShadow = true; g.add(dish);
  for (const sx of [-1, 1]) box(g, 0.12, 0.12, 0.9, dark, sx * 0.62, 0.06, 0);
  return { g, lamp, dish };
}
function canisterModel() {
  if (SK.facReady()) return SK.canisterSkin();
  const g = new THREE.Group(), steel = mat(0x9aa0a4, { metalness: 0.75, roughness: 0.35 }), dark = mat(0x1d2022, { metalness: 0.5 });
  cyl(g, 0.17, 0.17, 0.62, steel, 0, 0.36, 0, 0, 0, 0, 16);
  cyl(g, 0.19, 0.19, 0.08, dark, 0, 0.08, 0, 0, 0, 0, 16); cyl(g, 0.19, 0.19, 0.08, dark, 0, 0.66, 0, 0, 0, 0, 16);
  cyl(g, 0.175, 0.175, 0.12, glow(0x7dff3a), 0, 0.38, 0, 0, 0, 0, 16);
  box(g, 0.04, 0.16, 0.04, dark, -0.09, 0.8, 0); box(g, 0.04, 0.16, 0.04, dark, 0.09, 0.8, 0); box(g, 0.22, 0.04, 0.05, dark, 0, 0.88, 0);
  return g;
}

// 가스관 밸브: 받침 위 가로 관 + 세운 관 + 붉은 손잡이 바퀴 (돌리면 회전)
function valveModel() {
  if (SK.facReady()) return SK.valveSkin();
  const g = new THREE.Group(), steel = mat(0x6d7268, { metalness: 0.7, roughness: 0.45 }), rust = mat(0x6a4a32, { metalness: 0.4, roughness: 0.8 }), red = mat(0xb02a1e, { metalness: 0.4, roughness: 0.5 });
  cyl(g, 0.16, 0.16, 2.6, rust, 0, 0.45, 0, 0, 0, Math.PI / 2, 14);
  for (const x of [-1, 1]) { box(g, 0.14, 0.4, 0.5, steel, x * 1.05, 0.2, 0); cyl(g, 0.2, 0.2, 0.08, steel, x * 0.7, 0.45, 0, 0, 0, Math.PI / 2, 14); }
  cyl(g, 0.11, 0.11, 0.7, steel, 0, 0.85, 0, 0, 0, 0, 12); cyl(g, 0.18, 0.18, 0.18, steel, 0, 0.62, 0, 0, 0, 0, 12);
  const wheel = new THREE.Group(); wheel.position.set(0, 1.24, 0); g.add(wheel);
  const tor = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 24), red); tor.rotation.x = Math.PI / 2; tor.castShadow = true; wheel.add(tor);
  for (let i = 0; i < 3; i++) box(wheel, 0.6, 0.03, 0.04, red, 0, 0, 0, 0, i * Math.PI / 3, 0);
  const lamp = box(g, 0.08, 0.08, 0.08, glow(0xffb020), 0.3, 0.95, 0.1);
  return { g, wheel, lamp };
}
// 비상 발전기: 몸통 · 통풍구 · 배기관 · 조작반 · 연료 꽂는 자리 2개 (채우면 불 켜짐)
function generatorModel() {
  if (SK.facReady()) return SK.generatorSkin();
  const g = new THREE.Group(), body = mat(0x4f5a3c, { metalness: 0.5, roughness: 0.6 }), dark = mat(0x1b1d1e, { metalness: 0.5 });
  box(g, 2.4, 1.3, 1.2, body, 0, 0.75, 0); box(g, 2.5, 0.1, 1.3, dark, 0, 0.05, 0); box(g, 2.46, 0.06, 1.26, dark, 0, 1.42, 0);
  for (let i = 0; i < 6; i++) box(g, 0.05, 0.7, 0.02, dark, -0.95 + i * 0.12, 0.8, 0.61);
  cyl(g, 0.08, 0.08, 1.1, dark, 0.95, 1.9, -0.35); const lamp = box(g, 0.1, 0.1, 0.1, glow(0xff3020), 0.4, 1.2, 0.62);
  box(g, 0.6, 0.45, 0.05, dark, 0.45, 0.95, 0.61);
  const sockets = [];
  for (const x of [-0.5, -0.05]) { cyl(g, 0.11, 0.11, 0.16, dark, x, 1.5, 0.3); const sk = cyl(g, 0.08, 0.08, 0.04, glow(0x403020), x, 1.59, 0.3); sockets.push(sk); }
  return { g, lamp, sockets, exhaust: V(0.95, 2.5, -0.35) };
}
// 연료 셀 (노란 띠 금속 통)
function fuelCellModel() {
  if (SK.facReady()) return SK.fuelCellSkin();
  const g = new THREE.Group(), steel = mat(0xc9a227, { metalness: 0.6, roughness: 0.4 }), dark = mat(0x23262a, { metalness: 0.5 });
  box(g, 0.34, 0.5, 0.2, steel, 0, 0.27, 0); box(g, 0.36, 0.06, 0.22, dark, 0, 0.04, 0); box(g, 0.36, 0.06, 0.22, dark, 0, 0.52, 0);
  box(g, 0.345, 0.08, 0.205, glow(0xffd84a), 0, 0.3, 0); box(g, 0.2, 0.05, 0.04, dark, 0, 0.62, 0);
  for (const x of [-0.08, 0.08]) box(g, 0.03, 0.1, 0.03, dark, x, 0.57, 0);
  return g;
}
// 확보 구역: 바닥의 파란 큰 고리 + 둘레 깃대 4개
function zoneModel(r) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.35, r, 96), new THREE.MeshBasicMaterial({ color: 0x4fc3ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; g.add(ring);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(r - 0.35, 64), new THREE.MeshBasicMaterial({ color: 0x4fc3ff, transparent: true, opacity: 0.07, depthWrite: false, toneMapped: false }));
  fill.rotation.x = -Math.PI / 2; fill.position.y = 0.09; g.add(fill);
  const lamps = [];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; cyl(g, 0.04, 0.04, 2.2, mat(0x2a2d30), Math.cos(a) * r, 1.1, Math.sin(a) * r); lamps.push(box(g, 0.14, 0.14, 0.14, glow(0x4fc3ff), Math.cos(a) * r, 2.25, Math.sin(a) * r)); }
  return { g, ring, fill, lamps };
}

// 정렬할 안테나: 기둥 위 접시 (정렬하면 회전 · 불이 초록)
function dishModel() {
  if (SK.facReady()) return SK.dishSkin();
  const g = new THREE.Group(), steel = mat(0x7b8079, { metalness: 0.6, roughness: 0.45 }), dark = mat(0x1d2022, { metalness: 0.5 });
  box(g, 0.8, 0.12, 0.8, dark, 0, 0.06, 0); cyl(g, 0.07, 0.09, 1.7, steel, 0, 0.9, 0);
  const wheel = new THREE.Group(); wheel.position.set(0, 1.8, 0); g.add(wheel);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 8, 0, Math.PI * 2, 0, 0.85), mat(0xc4c8c0, { side: THREE.DoubleSide, metalness: 0.3 }));
  dish.rotation.x = -1.1; dish.castShadow = true; wheel.add(dish); cyl(wheel, 0.02, 0.02, 0.6, dark, 0, 0.1, 0.2, -1.1);
  const lamp = box(g, 0.08, 0.08, 0.08, glow(0xffb020), 0.16, 1.2, 0.1);
  return { g, wheel, lamp };
}
// 착륙 유도등: 삼각대 위 회전등
function beaconLightModel() {
  if (SK.facReady()) return SK.beaconLightSkin();
  const g = new THREE.Group(), dark = mat(0x26292b, { metalness: 0.5 });
  for (let i = 0; i < 3; i++) { const a = i * 2.09; cyl(g, 0.025, 0.025, 1.0, dark, Math.cos(a) * 0.22, 0.45, Math.sin(a) * 0.22, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); }
  box(g, 0.3, 0.16, 0.3, dark, 0, 0.92, 0);
  const wheel = new THREE.Group(); wheel.position.set(0, 1.08, 0); g.add(wheel);
  const lamp = box(wheel, 0.2, 0.16, 0.2, glow(0x553311), 0, 0, 0);
  return { g, wheel, lamp };
}
// 가스관 분기점: 굵은 관 두 줄 + 플랜지 + 계기판 (폭약을 붙이는 자리)
function junctionModel() {
  if (SK.facReady()) return SK.junctionSkin();
  const g = new THREE.Group(), rust = mat(0x6a4a32, { metalness: 0.4, roughness: 0.8 }), steel = mat(0x6d7268, { metalness: 0.7, roughness: 0.45 }), dark = mat(0x1b1d1e);
  for (const z of [-0.7, 0.7]) { cyl(g, 0.45, 0.45, 9, rust, 0, 0.75, z, 0, 0, Math.PI / 2, 18); for (const x of [-3, 0, 3]) cyl(g, 0.55, 0.55, 0.16, steel, x, 0.75, z, 0, 0, Math.PI / 2, 18); for (const x of [-3.6, 3.6]) box(g, 0.3, 0.6, 0.9, dark, x, 0.3, z); }
  box(g, 1.6, 1.4, 2.4, steel, 0, 0.9, 0); cyl(g, 0.3, 0.3, 1.2, steel, 0, 1.9, 0, 0, 0, 0, 14);
  box(g, 0.5, 0.4, 0.06, dark, 0.5, 1.2, 1.22); const lamp = box(g, 0.08, 0.08, 0.08, glow(0xffb020), 0.5, 1.5, 1.24);
  return { g, lamp };
}
// 폭약 상자 (운반)
function crateModel() {
  if (SK.facReady()) return SK.crateSkin();
  const g = new THREE.Group(), wood = mat(0x5a4a2c, { roughness: 0.85 }), dark = mat(0x1d2022);
  box(g, 0.6, 0.36, 0.4, wood, 0, 0.18, 0); box(g, 0.62, 0.05, 0.42, dark, 0, 0.12, 0); box(g, 0.3, 0.12, 0.02, glow(0xff5a2a), 0, 0.24, 0.205);
  return g;
}

// 작전(주 목표) 종류: 최종 단계 1개 + 선행 단계 후보 3개 → 난이도에 따라 PRE 개를 골라 맵 여기저기에 흩어 놓음
//   선행 단계는 순서 상관없음 · 다 끝내야 최종 단계가 열림 · 최종 단계를 끝내면 적이 크게 몰려옴(탈출)
export const OPS = {
  uplink: { name: '위성 송신', desc: '송신 단말기를 가동해 위치 신호를 보낸다', pre: ['crypto', 'power', 'dish'] },
  pipeline: { name: '가스관 폭파', desc: '적 보급 가스관 분기점을 폭파한다', pre: ['codes', 'valves', 'explosive'] },
  lz: { name: '착륙장 개방', desc: '대형 수송 헬기가 내릴 착륙 지대를 연다', pre: ['radar', 'lights', 'power'] },
  recover: { name: '시료 회수', desc: '연구소에 남은 시료를 회수 지점까지 옮긴다', pre: ['power', 'codes', 'dish'] },
};
const PRE = [0, 1, 1, 2, 2, 3];   // 난이도 묶음(D.t)별 선행 단계 수

// 작전 수정자: 작전 전체(연속 임무 모두)에 붙는 불리한 조건
export const MODS = {
  cd: { name: '지원 과부하', desc: '스트라타젬 쿨타임 +50%' },
  fog: { name: '짙은 연무', desc: '지도에 주 목표가 대략적인 붉은 원으로만 보임 (가까이 가야 정확히)' },
  lives: { name: '병력 부족', desc: '증원 −1' },
  calls: { name: '통신 제한', desc: '스트라타젬 한 칸 적음' },
  patrol: { name: '경계 강화', desc: '순찰 · 증원이 1.5배 잦음' },
  time: { name: '시간 압박', desc: '작전 시간 −25%' },
};
// 대인 지뢰: 납작한 원판 + 깜박이는 작동등
function mineModel() {
  if (SK.facReady()) return SK.mineSkin();
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.07, 14), mat(0x3b4232, { metalness: 0.4, roughness: 0.7 })); b.position.y = 0.035; b.castShadow = true; g.add(b);
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff2010, emissiveIntensity: 0 })); l.position.y = 0.08; g.add(l);
  return g;
}
// 적 거점 생산 구조물 (병사): 천막 막사 + 무전 안테나 — 살아 있으면 가까이 간 동안 병력이 계속 나옴
function tentModel() {
  if (SK.facReady()) return SK.tentSkin();
  const g = new THREE.Group(), cloth = mat(0x4f5640, { roughness: 0.95, metalness: 0 }), dark = mat(0x1d2022, { metalness: 0.5 });
  const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.6, 2.4, 4, 1), cloth); tent.position.y = 1.2; tent.rotation.y = Math.PI / 4; tent.scale.set(1.3, 1, 0.9); tent.castShadow = true; g.add(tent);
  box(g, 0.6, 0.5, 0.4, dark, 2.2, 0.25, 0.6);   // 무전기
  const mast = new THREE.Group(); mast.position.set(2.2, 0.5, 0.6); g.add(mast); cyl(mast, 0.02, 0.03, 3.2, dark, 0, 1.6, 0);
  const lamp = box(mast, 0.08, 0.08, 0.08, glow(0xff3020), 0, 3.25, 0);
  for (const x of [-1, 1]) box(g, 0.5, 0.35, 0.5, mat(0x5b4a32), x * 1.6, 0.18, -1.6);
  return { g, mast, lamp, lights: [lamp], plant: V(2.2, 0.6, 1.0) };
}
// 관심 지점 상자 (? 표시): 열면 보급 · 샘플 · 지원 무기
function poiModel() {
  if (SK.facReady()) return SK.poiSkin();
  const g = new THREE.Group(), body = mat(0x3c4434, { metalness: 0.5, roughness: 0.6 }), dark = mat(0x1d2022);
  box(g, 1.0, 0.5, 0.6, body, 0, 0.25, 0); const lid = box(g, 1.02, 0.08, 0.62, dark, 0, 0.54, 0);
  const lamp = box(g, 0.08, 0.08, 0.08, glow(0x4fc3ff), 0.42, 0.62, 0.22);
  return { g, lid, lamp };
}

export class StrikeOps {
  // ctx: { soldiers, player, weapons, hud, audio, camera, physics, level, stats, effects, scene, comms, objective, explode(type, pos), onEnd(res) }
  constructor(ctx) {
    this.c = ctx; this.active = false; this.over = false; this.thrown = [];
    this.v = V(); this.tmp = V();
    this.spots = null;
    this.cfg = ctx.level.zone || CAMP_CFG;
    this.buildUi();
    this.root = new THREE.Group(); this.root.visible = false; ctx.scene.add(this.root);
    this.ins = new Insertion(ctx);
    this.boss = new BossRun(this);
  }

  // ───── 멀티 (M2) ─────
  get guest() { return !!this.cs?.guest; }
  get coopOn() { return !!this.cs?.on; }
  tx(m, to) { if (this.cs?.on && !this.rx) this.cs.send(m, to); }
  hx(m) { if (this.cs?.host) this.cs.send(m); }   // 방장이 정한 결과: 받은 사건을 처리하는 중(rx)이어도 모두에게 보냄
  siteOf(id) { return this.sites.find(s => s.id === id) || (this.outposts || []).find(s => s.id === id); }
  // 살아 있는 플레이어가 하나라도 있는지 / p 반경 안에 있는지 / 가장 가까운 거리 (혼자면 나)
  anyAlive() { return this.cs?.on ? this.cs.anyAlive() : !this.c.player.dead && !this.drop; }
  anyNear(p, r) { if (this.cs?.on) return this.cs.anyNear(p, r); const q = this.c.player.position(); return !this.c.player.dead && Math.hypot(q.x - p.x, q.z - p.z) < r; }
  nearD(x, z) { if (this.cs?.on) return this.cs.nearD(x, z); const q = this.c.player.position(); return Math.hypot(q.x - x, q.z - z); }
  // 참가자: 다른 사람 화면에서도 똑같이 터지는 폭발(시한 폭약 · 기폭)은 좀비 피해를 방장만 계산
  // 목표 폭파처럼 모두가 각자 일으키는 폭발 (nob: 동료에게 따로 알리지 않음)
  xp(type, pos) { if (this.guest) { this.cs.mute = true; try { this.c.explode(type, pos, { nob: true }); } finally { this.cs.mute = false; } } else this.c.explode(type, pos, { nob: true }); }
  // 멀티: 남이 보낸 사건 적용 (rx 동안은 다시 보내지 않음)
  applyNet(m) {
    if (!this.active) return;
    this.rx = true;
    try {
      const s = m.s != null ? this.siteOf(m.s) : null, { hud, comms, player } = this.c;
      switch (m.k) {
        case 'chg': { const T = s?.targets[m.i]; if (T && !T.dead && T.charge < 0) this.plant(T); break; }
        case 'des': { const T = s?.targets[m.i]; if (T) this.destroy(T); break; }
        case 'done': if (s) this.siteDone(s); break;
        case 'hold': if (s && !s.done && !s.hold) { s.hold = { t: 0, spawnT: 3 }; if (s.it) s.it.enabled = false; if (this.term === s) this.closeTerm(); comms.triggerRadioComms('TF-09 HQ', `${s.holdLabel || '방어'} 시작 — ${s.holdSec}초 동안 지켜라.`, 3.5); } break;
        case 'hp': if (s?.hold && !s.done && m.h >= 0) s.hold.t = m.h; break;
        case 'pick': { const c = s?.cells?.[m.c]; if (c && !c.got) { c.it.enabled = false; c.can.visible = false; c.by = m.from; } break; }
        case 'drop': { const c = s?.cells?.[m.c]; if (c && !c.got) { const p = V(m.p[0], m.p[1], m.p[2]); c.by = null; c.item = p.clone(); c.can.position.copy(p); c.can.visible = true; c.it.pos.copy(p).setY(p.y + 0.6); c.it.enabled = true; c.it.label = `${c.label} 다시 들기`; c.dropped = true; } break; }
        case 'dlv': { const c = s?.cells?.[m.c]; if (c && !c.got) this.deliver(c, true); break; }
        case 'valve': { const v = s?.valves?.[m.v]; if (v && !v.done) this.valveDone(v, true); break; }
        case 'det': if (s && !s.done && s.boom == null) { s.boom = 12; s.beep = 12; if (s.it) s.it.enabled = false; comms.triggerRadioComms('TF-09 HQ', '동료가 기폭 장치를 설치했다. 12초! 분기점에서 떨어져!', 3); } break;
        case 'al': this.airHeld(m.from | 0, Math.min(AIR_AFTER, +m.h || 0)); break;
        case 'poi': { const P = (this.pois || []).find(q => q.id === m.id); if (P && !P.opened) this.poiFx(P); break; }
        case 'smp': { const it = this.items.find(q => q.id === m.id); if (it?.pve && !it.pve.got) { it.pve.got = true; it.enabled = false; it.pve.mesh.visible = false; this.samples += it.pve.n; this.rare += it.pve.r | 0; hud.toast(it.pve.r ? `동료가 희귀 샘플 +${it.pve.r} · 샘플 +${it.pve.n}` : `동료가 샘플 +${it.pve.n} (지금 ${this.samples})`, 2); } break; }
        case 'psmp': this.samples += m.n | 0; break;
        case 'died': if (this.cs?.host) this.loseLife(); break;
        case 'lives': this.lives = m.n; break;
        case 'calm': this.calm.on = !!m.on; if (m.on) { comms.triggerRadioComms('TF-09 HQ', '반응이 잠잠해졌다. 잠깐 숨 돌리고 탄약 챙겨.', 3.5); hud.toast('잠잠해짐 · 잠시 적이 늘지 않음', 2.4); } else comms.triggerRadioComms('TF-09 HQ', '다시 몰려온다! 준비해.', 3); break;
        case 'exf': if (this.exfilT == null && this.phase === 'exfil') { this.exfilT = m.T; comms.triggerRadioComms('헬기 KESTREL', `탈출 요청 수신. ${Math.round(m.T)}초 뒤 도착. 착륙 지점을 지켜라.`, 4); this.c.objective.updateObjective('헬기가 올 때까지 버티기', [this.exfil.x, this.exfil.y + 1.5, this.exfil.z]); } break;
        case 'board': if (this.cs?.host) { this.boardedSlots.add(m.from); this.checkBoard(); } break;
        case 'reinf': if (player.dead && !this.over) this.c.onReinforce?.(m.p[0], m.p[2]); else if (!player.dead) hud.toast('동료가 증원을 불렀습니다', 2); break;
        case 'end': this.end(!!m.ok, m.why || ''); break;
        case 'ci': this.remoteCall(m); break;
        case 'em': this.c.pveh?.onPost(m); break;   // 거치포: 누가 잡음 · 방향 · 남은 탄 · 부서짐
        case 'spk': if (m.sl === (this.cs?.slot | 0)) { const P = this.c.weapons.pack; if (P?.key === 'suppack' && P.fuel > 0) { P.fuel--; hud.toast(`동료가 배낭에서 보급을 꺼내 감 · 남은 보급 ${P.fuel}`, 2.2); } } break;
        case 'bq': case 'bsm': case 'bst': case 'bdd': this.boss.net(m); break;   // 보스 (bossRun.js)
        case 'wpk': { this.taken.add(m.id); const it = this.items.find(q => q.nid === m.id); if (it) this.dropItem(it); break; }
      }
    } finally { this.rx = false; }
    this.drawObjs?.();
  }
  // 늦게 들어온 참가자: 지금까지 진행 상황 (방장 → 그 사람)
  syncState() {
    const all = this.sites.concat(this.outposts || []);
    return { k: 'sync', go: this.planning ? null : this.cs?.go || this.insert, done: this.sites.filter(s => s.done).map(s => s.id), dead: all.flatMap(s => s.targets.map((T, i) => T.dead ? [s.id, i] : null).filter(Boolean)),
      poi: (this.pois || []).filter(P => P.opened).map(P => P.id), smp: this.items.filter(it => it.pve?.kind === 'sample' && it.pve.got).map(it => it.id), samples: this.samples, rare: this.rare, lives: this.lives, exfilT: this.exfilT, air: Math.ceil(Math.max(0, this.airT || 0)), boss: this.D?.boss ? this.boss.state() : 0,
      valves: this.sites.flatMap(s => (s.valves || []).map((v, i) => v.done ? [s.id, i] : null).filter(Boolean)), cells: this.sites.flatMap(s => (s.cells || []).map((c, i) => c.got ? [s.id, i] : null).filter(Boolean)) };
  }
  // ───── 이어하기 (혼자 하는 좀비 작전): 같은 seed 로 start() 한 뒤 되돌림 ─────
  saveRun() {
    const n = (v) => Math.round(v * 100) / 100, all = this.sites;
    return { sync: this.syncState(), t: this.t, left: this.c.comms.timer?.left ?? null, cool: this.calls.map((c, i) => [c.id, Math.ceil(this.cool[i])]), nCalls: this.nCalls | 0,
      zt: this.zt, calm: { ...this.calm }, patrolT: this.patrolT, flareCd: this.flareCd, surge: this.surge ? 1 : 0, counter: this.counter ? 1 : 0, gigaLeft: this.gigaLeft, gigaT: this.gigaT || 0, gigaSaid: this.gigaSaid, livesMax: this.livesMax,
      drop: this.drop ? [n(this.drop.at.x), n(this.drop.at.z), this.drop.first ? 1 : 0] : null,
      known: all.map(s => (s.known ? 1 : 0) + (s.seen ? 2 : 0)), outs: (this.outposts || []).map(o => o.known ? 1 : 0), pois: (this.pois || []).map(P => P.known ? 1 : 0),
      st: all.filter(s => !s.done && (s.round || s.hold || s.boom != null)).map(s => ({ id: s.id, r: s.round | 0, h: s.hold ? n(s.hold.t) : null, b: s.boom != null ? 1 : 0 })),
      cell: all.flatMap(s => (s.cells || []).map((c, i) => { if (c.got || !(c.dropped || this.carrying === c)) return null; const p = this.carrying === c ? this.c.player.position().setY(this.c.player.feetY()) : c.item; return [s.id, i, n(p.x), n(p.y), n(p.z)]; }).filter(Boolean)),
      zs: this.c.zombies.list.filter(z => z.alive).map(z => { const p = z.root.position; return [z.kind, n(p.x), n(p.y), n(p.z), n(z.yaw), Math.round(z.hp), z.dormant ? 1 : 0, z.variant || 0, z.pl ? bossState(z) : 0]; }),
      veh: !!this.c.pveh?.list.some(v => !v.dead && !v.post), post: !!this.c.pveh?.list.some(v => !v.dead && v.post) };
  }
  loadRun(m) {
    const { comms, hud, zombies: Zs } = this.c, toast = hud.toast; hud.toast = () => {};
    const say = comms.triggerRadioComms; comms.triggerRadioComms = () => {};
    try {
      const at = m.drop || this.insert; this.beginOps(at[0], at[1]);
      if (!m.drop) { this.drop = null; this.ins.cancel(); hud.waveBanner(null); }
      this.applySync(m.sync);
      this.events = [];   // 이미 부순 것들의 폭발을 다시 터뜨리지 않음
      for (const T of this.sites.concat(this.outposts || []).flatMap(s => s.targets)) if (T.dead) T.burn = Math.min(T.burn || 0, 4);
      this.sites.forEach((s, i) => { const k = m.known?.[i] | 0; s.known = s.known || !!(k & 1); s.seen = s.seen || !!(k & 2); });
      (this.outposts || []).forEach((o, i) => { o.known = o.known || !!m.outs?.[i]; }); (this.pois || []).forEach((P, i) => { P.known = P.known || !!m.pois?.[i]; });
      for (const q of m.st || []) {
        const s = this.siteOf(q.id); if (!s || s.done) continue;
        if (s.codes) s.round = Math.min(q.r, s.codes.length - (q.h != null ? 0 : 1));
        if (q.h != null) { s.hold = { t: q.h, spawnT: 5 }; s.prog = ''; if (s.it) s.it.enabled = false; const up = s.upload && this.c.level.interactables.find(x => x.id === s.upload); if (up) up.enabled = false; }
        if (q.b) { s.boom = 12; s.beep = 12; if (s.it) s.it.enabled = false; }   // 기폭 장치: 12초부터 다시 셈
      }
      for (const [id, i, x, y, z] of m.cell || []) { const c = this.siteOf(id)?.cells?.[i]; if (!c || c.got) continue; const p = V(x, y, z); c.item = p.clone(); c.can.position.copy(p); c.it.pos.copy(p).setY(y + 0.6); c.it.label = `${c.label} 다시 들기`; c.dropped = true; }
      Zs.clear(); Zs.on = true; this.nested = true; this.giga = null;
      for (const [k, x, y, z, yaw, hp, dm, vr, bs] of m.zs || []) { const q = Zs.spawn(k, V(x, y, z), yaw, { variant: vr || null }); if (!q) continue; q.hp = hp; q.dormant = !!dm; if (k === 'giga') this.giga = q; if (bs) bossApply(q, bs, true); }
      this.t = m.t; this.nCalls = m.nCalls; if (m.zt) this.zt = m.zt; this.calm = m.calm; this.patrolT = m.patrolT; this.flareCd = m.flareCd; this.surge = !!m.surge; this.counter = !!m.counter;
      this.gigaLeft = m.gigaLeft; this.gigaT = m.gigaT; this.gigaSaid = m.gigaSaid || {}; this.lives = m.sync.lives; this.livesMax = m.livesMax;
      if (this.exfilT != null) this.exfilT = Math.max(this.exfilT, 12);   // 헬기: 다시 내려앉는 장면부터
      this.calls.forEach((c, i) => { const s = (m.cool || []).find(q => q[0] === c.id); this.cool[i] = m.veh && c.cat === 'vehicle' || m.post && c.cat === 'defense' ? 0 : s ? s[1] : 0; });   // 불러 둔 차량은 없어지므로 바로 다시 부를 수 있게
      if (comms.timer && m.left != null) { comms.timer.left = m.left; comms.timer.beep = Math.ceil(m.left); }
      this.drawObjs(); this.renderCalls();
    } finally { hud.toast = toast; comms.triggerRadioComms = say; }
  }
  applySync(m) {
    const say = this.c.comms.triggerRadioComms; this.c.comms.triggerRadioComms = () => {};
    this.rx = true;
    try {
      for (const [id, i] of m.dead || []) { const T = this.siteOf(id)?.targets[i]; if (T) this.destroy(T); }
      for (const [id, i] of m.valves || []) { const v = this.siteOf(id)?.valves?.[i]; if (v && !v.done) this.valveDone(v, true); }
      for (const [id, i] of m.cells || []) { const c = this.siteOf(id)?.cells?.[i]; if (c && !c.got) this.deliver(c, true); }
      for (const id of m.done || []) { const s = this.siteOf(id); if (s) this.siteDone(s); }
      for (const id of m.poi || []) { const P = this.pois.find(q => q.id === id); if (P && !P.opened) this.poiFx(P); }
      if (m.boss) this.boss.apply(m.boss);   // 부서진 자리 · 희귀 샘플
      for (const id of m.smp || []) { const it = this.items.find(q => q.id === id); if (it?.pve) { it.pve.got = true; it.enabled = false; it.pve.mesh.visible = false; } }
      this.samples = m.samples | 0; this.rare = m.rare | 0; this.lives = m.lives ?? this.lives; this.airT = Math.max(this.airT || 0, m.air | 0);
      if (m.exfilT != null && this.phase === 'exfil') this.exfilT = m.exfilT;
    } finally { this.rx = false; this.c.comms.triggerRadioComms = say; }
  }
  // 증원 하나 잃음 (방장만 계산해서 모두에게)
  loseLife() {
    this.lives--; this.hx({ k: 'lives', n: this.lives });
    if (this.lives < 0) { this.lives = 0; this.end(false, '증원 병력을 모두 잃었습니다.'); }
  }
  // 탈출: 살아 있는 사람이 모두 타면 (또는 헬기가 내려앉고 20초 지나면, 한 명이라도 탔을 때) 이륙
  checkBoard() {
    if (this.over || !this.cs?.host) return;
    const alive = this.cs.players().filter(q => !q.dead);
    if (alive.length && alive.every(q => this.boardedSlots.has(q.slot))) this.end(true);
  }

  // ───── 화면 ─────
  buildUi() {
    const hud = $('hud');
    const box = document.createElement('div'); box.id = 'pveBox'; box.hidden = true;
    box.innerHTML = '<div class="pvHead"><b>세계 수호</b><span id="pvLives"></span></div><ol id="pvObjs"></ol>';
    const calls = document.createElement('div'); calls.id = 'pvCalls'; calls.hidden = true;
    const marks = document.createElement('div'); marks.id = 'pvMarks';
    const arm = document.createElement('div'); arm.id = 'pvArm'; arm.hidden = true;
    const pad = document.createElement('div'); pad.id = 'pvPad';
    pad.innerHTML = ['U', 'L', 'R', 'D'].map(d => `<button data-dir="${d}" data-key="${{ U: 'W', L: 'A', R: 'D', D: 'S' }[d]}">${ARROW[d]}</button>`).join('');
    const term = document.createElement('div'); term.id = 'pvTerm'; term.hidden = true;
    hud.append(box, calls, marks, arm, pad, term);
    this.ui = { box, calls, marks, arm, pad, term, lives: box.querySelector('#pvLives'), objs: box.querySelector('#pvObjs'), cells: [], hint: null };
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
    C.innerHTML = '<span class="pvHint"></span>' + this.calls.map((c, i) => `<div class="pvCall" data-call="${i}" style="--c:${colorOf(c.id)}"><i class="ic">${iconOf(c.id)}</i><div><b>${c.name}</b><span class="code">${[...c.code].map(x => `<em>${ARROW[x]}</em>`).join('')}</span></div><span class="cdt"></span><s></s></div>`).join('');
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
    const li = (s) => `<li class="${s.done ? 'done' : s === this.cur ? 'cur' : ''}${s.side ? ' opt' : ''}${s.locked ? ' wait' : ''}">${s.pre ? '<small>선행</small> ' : s.final ? '<small>최종</small> ' : ''}${s.title}${s.locked ? ' <em>잠김</em>' : s.prog ? ` <em>${s.prog}</em>` : ''}</li>`;
    const mains = this.sites.filter(s => !s.side).sort((a, b) => (a.final ? 1 : 0) - (b.final ? 1 : 0));
    const L = mains.map(li), side = this.sites.filter(s => s.side);
    // 부가 목표는 한 줄로: 남은 수 + 그중 하나 (목록이 길어 스트라타젬 칸을 가리지 않게. 지도 · 표식에는 전부 보임)
    if (side.length) {
      const left = side.filter(s => !s.done);
      const kn = left.filter(s => s.known), found = side.filter(s => s.known).length;
      L.push(`<li class="sub opt${left.length ? '' : ' done'}">부가 ${side.length - left.length}/${side.length} · 발견 ${found}/${side.length} · 폭발물로 파괴${kn.length ? ` <em>${kn[0].title}</em>` : left.length ? ' <em>남은 곳은 돌아다니며 찾기</em>' : ''}</li>`);
    }
    const O = this.outposts || [];
    if (O.length || this.samples) L.push(`<li class="sub opt">적 거점 ${O.filter(o => o.cleared).length}/${O.length} 제압 · 샘플 ${this.samples | 0}${this.rare ? ` · 희귀 ${this.rare}` : ''}${this.mods?.length ? ' · ' + this.mods.map(k => MODS[k].name).join(' · ') : ''}</li>`);
    L.splice(this.sites.filter(s => !s.side).length, 0, `<li class="${this.phase === 'exfil' ? 'cur' : ''}${this.sites.every(s => s.done || s.side) ? '' : ' wait'}">탈출${this.exfilT != null && this.phase === 'exfil' ? ` <em>${this.exfilT > 0 ? Math.ceil(this.exfilT) + '초' : '탑승!'}</em>` : ''}</li>`);
    const h = L.join('');
    if (h !== this._objsHtml) { this._objsHtml = h; this.ui.objs.innerHTML = h; }
    const lv = '증원 ' + '■'.repeat(Math.max(0, this.lives)) + '□'.repeat(Math.max(0, (this.livesMax ?? this.D?.lives ?? LIVES) - this.lives));
    if (this.ui.lives.textContent !== lv) this.ui.lives.textContent = lv;
  }

  // ───── 시작 · 끝 ─────
  gy(x, z) { const L = this.c.level; return L.terrain ? L.ground(x, z) : 0; }   // 땅 높이 (평평한 맵은 0)
  okSpot(x, y, z) {
    const { physics } = this.c;
    const inPlay = this.cfg.inPlay;
    if (!inPlay(x, z)) return null;
    const wild = this.c.level.terrain; if (wild) y = Math.max(this.c.level.ground(x, z), y - 1);   // 언덕 맵: 땅 높이부터
    const h = physics.ray({ x, y: y + (wild ? 1.6 : 1.2), z }, { x: 0, y: -1, z: 0 }, wild ? 4 : 2.2);
    if (!h || h.normal.y < 0.7) return null;
    let p = V(x, h.point.y, z);
    if (!physics.standClear(p.x, p.y, p.z)) { p = physics.freeSpot(p, 4); if (!physics.standClear(p.x, p.y, p.z) || !inPlay(p.x, p.z)) return null; }
    return p;
  }
  // 목표 n개: 후보를 섞어 서로 멀리 떨어진 것부터 (40m 미만이면 뒤로 미룸)
  pickSites(n) {
    const all = this.cfg.sites.filter(s => !s.upload).sort(() => rand01() - 0.5), out = [];
    for (const far of [70, 40, 0]) for (const s of all) {
      if (out.length >= n) break;
      if (out.includes(s)) continue;
      if (out.every(o => Math.hypot(o.at[0] - s.at[0], o.at[2] - s.at[2]) >= far)) out.push(s);
    }
    return out;
  }
  // variant: 'soldier' (1 · 무장 병력) | 'zombie' (2 · 감염체 무리)
  start(variant = 'soldier', diff = 3, opts = {}) {
    const nP = Math.max(1, opts.coopN || 1);   // 멀티 인원: 적 수 × (1 + 0.35 × (인원 − 1)) · 증원 × 인원
    const D = this.D = nP > 1 ? { ...(DIFFS[diff] || DIFFS[4]), en: (DIFFS[diff] || DIFFS[4]).en * (1 + 0.35 * (nP - 1)) } : DIFFS[diff] || DIFFS[4];
    this.nP = nP; this.boarded = false; this.boardedSlots = new Set(); this.landT = 0; this.hpT = 0;
    this.maxAlive = Math.round(MAX_ALIVE * Math.min(1.35, D.en)); this.guardsN = Math.max(3, Math.round((nP > 1 ? 6 : GUARDS) * D.en));   // 여럿이면 기기와 상관없이 같은 수: 배치 난수를 뽑는 횟수가 달라지면 목표 자리가 어긋남
    this.zAlive = Math.min(LITE ? 58 : 104, Math.round(Z_ALIVE * D.en));
    this.gigaLeft = D.gigaN || 0;
    if (this.c.zombies) this.c.zombies.hpMul = D.hp;
    const { soldiers, level, comms, objective, weapons, player } = this.c;
    if (!this.spots) this.spots = this.cfg.spots.map(([x, z]) => this.okSpot(x, 0, z)).filter(Boolean);
    this.stop(true);
    this.variant = variant;
    this.active = true; this.over = false; this.t = 0;
    // 작전 수정자
    this.mods = opts.mods || []; const MD = (k) => this.mods.includes(k);
    this.modCd = MD('cd') ? 1.5 : 1; this.patrolMul = MD('patrol') ? 1.5 : 1; this.fog = MD('fog'); this.timeMul = MD('time') ? 0.75 : 1;
    this.mission = opts.mission || null;
    this.lives = (D.lives - (MD('lives') ? 1 : 0)) * nP; this.livesMax = this.lives; this.phase = 'ops'; this.exfilT = null; this.ship = null;
    this.flareCd = 25; this.patrolT = 45; this.calm = { on: false, t: rnd(85, 110) }; this.events = []; this.airT = 0; this.airHold = {}; this.airMine = true; this.flyers = []; this.pods = []; this.falling = []; this.taken = new Set(); this.turrets = []; this.mines = []; this.flares = []; this.beacons = []; this.shells = []; this.thrown = [];
    this.nCalls = 0; this.setCalls();
    this.c.weapons.clearGear(); this.c.weapons.fire.clear();
    this.markEls = new Map(); this.ui.marks.replaceChildren();
    this.items = [];
    this.root.visible = true;
    soldiers.setCampaign();
    // 목표 3곳 (박격포와 탱크처럼 가까운 곳끼리도 섞일 수 있음)
    const pool = this.pickSites(D.sites);   // 부가 목표: 파괴할 시설 (폭약 · 수류탄 · 폭발물)
    this.sites = pool.map(def => this.makeSite({ ...def, side: true }));
    // 부가 목표: 지도에는 하나만 알려 줌 · 나머지는 돌아다니며 찾음 (45m 안에 들어오면 발견)
    const known = this.sites[Math.floor(rand01() * this.sites.length)];
    for (const st of this.sites) st.known = st === known;
    // 정찰형 부가 목표 하나: 끝내면 남은 부가 목표 · 적 거점 · 관심 지점이 지도에 모두 드러남
    const scout = this.sites.find(st => st.targets.some(t => t.kind === 'relay' || t.kind === 'jammer')) || this.sites[Math.floor(rand01() * this.sites.length)];
    if (scout) scout.scout = true;
    this.carrying = null; this.term = null; this.turning = null;
    this.surge = false; this.counter = false; this.gigaT = 0;
    for (const m of this.makeMain(opts.op)) this.sites.push(m);   // 주 목표: 작전 하나 (선행 단계 + 최종 단계)
    for (const st of this.sites) if (!st.side) st.seen = !this.fog;   // 연무: 가까이 가야 지도에 정확히
    this.samples = 0; this.rare = 0;
    this.outposts = this.makeOutposts();   // 적 거점 (경 · 중 · 대): 생산 구조물을 부수면 그 거점은 잠잠
    this.pois = this.makePois();           // 관심 지점 (?): 보급 · 샘플 · 지원 무기
    this.cur = null;
    // 전체 지도의 적 출현 지역: 목표 둘레를 정확한 자리 대신 근처로 뭉뚱그린 원 (중심을 6~16m 비틀고 반경 32~44m)
    this.zones = this.sites.map(st => { const a = rand01() * 6.28, d = rnd(6, 16); return { x: st.at[0] + Math.cos(a) * d, z: st.at[2] + Math.sin(a) * d, r: rnd(32, 44), site: st }; });
    // 투입·탈출 지점: 목표에서 먼 곳
    const far = (q) => Math.min(...this.sites.map(s => Math.hypot(s.at[0] - q[0], s.at[2] - q[1])));
    const DR = this.cfg.drops, drops = DR.filter(q => far(q) > 45); const d0 = (drops.length ? drops : DR)[Math.floor(rand01() * (drops.length || DR.length))];
    this.insert = d0; this.planD0 = d0;
    const ex = this.cfg.exfil.slice().sort((a, b) => Math.hypot(b[0] - d0[0], b[1] - d0[1]) - Math.hypot(a[0] - d0[0], a[1] - d0[1]))[0];
    this.exfil = this.okSpot(ex[0], 0, ex[1]) || V(ex[0], this.gy(ex[0], ex[1]), ex[1]);
    // 경계병 (좀비 작전: 목표 둘레에 잠든 무리)
    if (variant === 'zombie') { this.zStart(); this.boss.start(D); this.boss.keep(); }
    else for (const s of this.sites.concat(this.outposts)) for (const g of s.guardSpots) {
      const d = this.take(); if (!d) break;
      soldiers.spawnGuard(d, { p: g.p, yaw: g.yaw, patrol: g.patrol, hp: Math.round(65 * D.hp) });
      s.guards.push(d);
    }
    // 적 차량 (병사 작전 2단계부터): 목표 곁에 세워 둔 장갑차 · 전차 (보면 움직임)
    this.vehT = rnd(110, 150);
    if (variant !== 'zombie' && this.c.vehicles) {
      const VV = this.c.vehicles;
      VV.onKill = (v) => {
        this.c.hud.kill(false, 'rocket'); this.c.audio.objDone?.();
        comms.triggerRadioComms('TF-09 HQ', v.kind === 'tank' ? '전차 격파! 잘했다.' : '장갑차 격파.', 3);
      };
      const want = [];
      if (D.t >= 2) want.push('apc');
      if (D.t >= 4) want.push('tank');
      if (D.t >= 5) want.push('apc');
      const ss = this.sites.slice().sort(() => rand01() - 0.5);
      want.forEach((kind, i) => {
        const st = ss[i % ss.length]; if (!st) return;
        const q = this.vehSpot(kind, 0, 1e9, V(st.at[0], st.at[1], st.at[2]), 40);
        if (q) VV.spawn(kind, q.p, q.yaw, { idle: true });
      });
    }
    weapons.refill(); player.armor = player.armorMax;
    comms.clearRadio(); objective.reset();
    // 작전 지도에서 강하 지점을 고른 뒤 beginOps 로 시작 (그 전에는 시간이 가지 않음)
    this.planning = true;
    this.ui.box.hidden = true; this.ui.calls.hidden = true;
    void soldiers; void level;
  }
  // 기본 훈련 (modes/tutBasic.js): 적 · 목표 없이 부르기와 포드만. 재사용 대기는 아주 짧게
  //   tut: { dead: () => 쓰러진 동료가 있는지, reinf: (자리) => 동료 다시 내려보내기, site: (s) => 둥지 · 단말기를 끝냄 }
  startTut(ids, tut) {
    this.stop(true); this.tut = tut; this.variant = 'tut'; this.D = DIFFS[1]; this.nP = 1; this.active = true; this.over = false; this.planning = false; this.t = 0;
    this.mods = []; this.modCd = 0.04; this.lives = this.livesMax = this.D.lives; this.phase = 'ops'; this.exfilT = null; this.ship = null; this.calm = { on: true, t: 1e9 }; this.fog = false;
    for (const k of ['events', 'flyers', 'pods', 'falling', 'turrets', 'mines', 'flares', 'beacons', 'shells', 'sites', 'outposts', 'pois', 'items', 'zones']) this[k] = [];
    this.taken = new Set(); this.markEls = new Map(); this.ui.marks.replaceChildren(); this.op = null; this.cur = null; this.samples = 0; this.rare = 0; this.nCalls = 0; this.supTaken = 0; this.lastCall = ''; this.airT = 0; this.airHold = {}; this.airMine = true;
    this.calls = ids.map(id => tuneCall({ id, ...STRATAGEMS[id] }, this.up)); this.cool = this.calls.map(() => 0); this.menu = false; this.aimCall = -1; this.block = false; this.seq = '';
    this.root.visible = true; this.renderCalls(); this.ui.box.hidden = true; this.ui.calls.hidden = !ids.length; document.body.classList.add('pve');
  }
  // 훈련소 단말기: 강습 작전의 단말기와 같은 물건 (코드 줄은 정해 줌)
  addTerminal({ id, title, x, y, z, ry, codes }) {
    const m = terminalModel(); m.g.position.set(x, y, z); m.g.rotation.y = ry; this.root.add(m.g);
    const s = { id, title, kind: 'terminal', side: true, known: true, at: [x, y, z], term: V(x, y, z), codes, round: 0, inp: '', m, short: '훈련 단말기', holdSec: 0, hold: null, done: false, targets: [], guards: [], prog: '' };
    const it = s.it = { type: 'pve', id: 'pv_' + id, pos: V(x, y + 1.1, z), label: '훈련 단말기 접속', enabled: true, pve: { kind: 'terminal', site: s } };
    this.c.level.interactables.push(it); this.items.push(it); this.sites.push(s); return s;
  }
  addTutCall(id) { if (this.tut) this.ui.calls.hidden = false; if (this.tut && !this.calls.some(c => c.id === id)) { this.calls.push(id === 'reinf' ? { ...REINF } : tuneCall({ id, ...STRATAGEMS[id] }, this.up)); this.cool.push(0); this.renderCalls(); } }
  // 호출 목록: 출격 준비에서 고른 스트라타젬 + 공통(보급 · 멀티면 증원)
  setCalls() {
    this.calls = stratLoadout.active().map(id => tuneCall({ id, ...STRATAGEMS[id] }, this.up));   // up: 격납고 강화 단계 (main.js applyLoadout)
    if (this.mods.includes('calls') && this.calls.length > 4) this.calls.splice(3, 1);   // 통신 제한: 넷째 칸을 못 씀 (보급 투하는 남음)
    if (this.nP > 1) this.calls.push({ ...REINF });
    this.cool = this.calls.map(() => 0); this.menu = false; this.aimCall = -1; this.block = false; this.seq = '';
    this.renderCalls();
  }
  // 작전 지도에서 고른 자리(x, z)로 강하 시작: 수송기 → 낙하 · 작전 시간 시작
  beginOps(x, z) {
    if (!this.planning) return;
    const { comms, objective } = this.c, D = this.D;
    this.planning = false;
    const g = this.okSpot(x, 0, z) ? [x, z] : this.nearDrop(x, z);
    this.insert = g;
    this.dropAt(g[0], g[1], true);
    comms.startTimer('작전 시간', Math.round(D.time * (this.timeMul || 1)), () => { if (!this.guest) this.end(false, '작전 시간이 다 됐습니다.'); });
    const O = this.op, nSide = this.sites.filter(s => s.side).length;
    const preT = O.pre.map(s => s.title).join(', ');
    comms.triggerRadioComms('TF-09 HQ', `낙하 투입. 작전: ${O.name}. ${O.pre.length ? `먼저 선행 목표 — ${preT}. 그다음 ${O.final.title}.` : `목표: ${O.final.title}.`} 부가 목표는 ${nSide}곳, 위치를 아는 건 한 곳뿐이다.${this.variant === 'zombie' ? ' 머리를 노려라.' : ''}`, 8);
    objective.updateObjective(`작전 ${O.name} · 선행 ${O.pre.length} · 부가 ${nSide} · 난이도 ${D.n} ${D.name}`, null);
    this.ui.box.hidden = false; this.ui.calls.hidden = false; document.body.classList.add('pve');
    this.drawObjs();
  }
  // 강하할 수 없는 자리를 골랐으면 가장 가까운 설 수 있는 자리
  nearDrop(x, z) {
    let best = null, bd = Infinity;
    for (const p of this.spots) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
    return best ? [best.x, best.z] : this.planD0;
  }
  // 작전 지도용: 지금 고른 자리가 강하 가능한지 (안 되면 옮겨질 자리)
  dropCheck(x, z) {
    if (this.cfg.inPlay(x, z) && this.okSpot(x, 0, z)) return { x, z, ok: true };
    const q = this.nearDrop(x, z); return { x: q[0], z: q[1], ok: false };
  }
  stop(keepUi = false) {
    const { level, hud } = this.c;
    if (this.variant === 'zombie') { this.c.zombies?.clear(); this.boss.stop(); }
    this.ins.cancel(); this.ins.heli.g.visible = false;
    this.c.vehicles?.clear();
    this.c.pveh?.clear();
    if (this.items) for (const it of this.items) { const i = level.interactables.indexOf(it); if (i >= 0) level.interactables.splice(i, 1); }
    this.items = [];
    const srv = level.interactables.find(x => x.id === 'server'); if (srv?.pve) { srv.enabled = false; delete srv.pve; srv.label = '자료 내려받기'; }
    for (const F of this.pods || []) if (F.col) this.c.physics.world.removeCollider(F.col, false);
    this.pods = [];
    this.root.clear(); this.root.visible = false; this.aimMk = null; this.falling = []; this.thrown = [];
    this.carrying = null; this.turning = null; this.c.player.carrying = false; if (this.term) this.closeTerm();
    if (this.preview) { this.c.weapons.ctx.grenades.hidePreview(); this.preview = false; }
    this.active = false; this.menu = false; this.aimCall = -1; this.seq = ''; this.tut = null;
    this.ui.arm.hidden = true; document.body.classList.remove('pvTyping');
    if (!keepUi) { this.ui.box.hidden = true; this.ui.calls.hidden = true; this.ui.marks.replaceChildren(); document.body.classList.remove('pve', 'pvMenu'); hud.waveBanner(null); this.c.weapons.clearGear(); this.c.weapons.fire.clear(); }
    this.markEls = new Map();
  }
  end(ok, why = '') {
    if (!this.active || this.over) return;
    if (this.guest && !this.rx) return;   // 참가자: 끝은 방장이 정함
    this.over = true;
    this.hx({ k: 'end', ok, why });
    const s = this.c.stats, acc = s.shots ? Math.round(s.hits / s.shots * 100) : 0;
    const res = { ok, why, samples: ok ? this.samples | 0 : 0, samplesLost: ok ? 0 : this.samples | 0, rare: ok ? this.rare | 0 : 0, rareLost: ok ? 0 : this.rare | 0, outposts: (this.outposts || []).filter(o => o.cleared).length, outpostsN: (this.outposts || []).length, op: this.op?.name, mission: this.mission, time: this.t, kills: s.kills, heads: s.heads, acc, done: this.sites.filter(x => x.done).length, side: this.sites.filter(x => x.side && x.done).length, sideN: this.sites.filter(x => x.side).length, used: (this.livesMax ?? this.D?.lives ?? LIVES) - Math.max(0, this.lives), diff: this.D?.n, total: this.sites.length };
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
        const m = t.kind === 'relay' ? relayModel() : t.kind === 'jammer' ? jammerModel() : t.kind === 'nest' ? nestModel() : t.kind === 'tent' ? tentModel() : mortarModel();
        const at = this.okSpot(p.x, p.y, p.z) || p; at.y = Math.max(at.y, p.y);
        m.g.position.copy(at); m.g.rotation.y = rand01() * 6.28; this.root.add(m.g); T.m = m; T.p = at;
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

  // ───── 주 목표: 위성 송신 단말기 (화살표 코드 입력 → 송신 동안 방어) · 샘플 운반 (집어서 회수 지점까지) ─────
  zoneLabel(x, z) { return this.cfg.label ? this.cfg.label(x, z) : ''; }
  // 작전 하나: 최종 단계 자리를 먼저 정하고, 선행 단계를 그 둘레 40~140m 의 다른 건물들에 흩어 놓음
  makeMain(opKey = null) {
    const keys = Object.keys(OPS), key = OPS[opKey] ? opKey : keys[Math.floor(rand01() * keys.length)], O = OPS[key];
    const taken = this.sites.map(s => V(s.at[0], s.at[1], s.at[2])), out = [];
    const far = (p, d) => taken.every(q => Math.hypot(q.x - p.x, q.z - p.z) >= d);
    const pick = (d, filt = () => true) => { for (const dd of [d, d * 0.7, d * 0.45, 0]) { const c = this.spots.filter(p => far(p, dd) && filt(p)); if (c.length) return c[Math.floor(rand01() * c.length)].clone(); } return null; };
    const Z = this.variant === 'zombie', n0 = this.D.t;
    const item = (s, pos, label, kind, extra = {}) => { const it = { type: 'pve', id: 'pv_' + s.id + '_' + (this.items.length), pos, label, enabled: true, pve: { site: s, kind, ...extra } }; this.c.level.interactables.push(it); this.items.push(it); return it; };
    const base = (id, kind, p, title) => { const lb = this.zoneLabel(p.x, p.z); return { id, kind, main: true, title, place: lb, at: [p.x, p.y, p.z], targets: [], guards: [], prog: '', done: false, hold: null }; };
    const cell = (s, p, model, label) => { model.position.copy(p); this.root.add(model); const c = { site: s, item: p.clone(), can: model, dropped: false, got: false, label }; c.it = item(s, p.clone().setY(p.y + 0.6), `${label} 들기`, 'carry', { cell: c }); return c; };
    const fin = (s) => { s.guardSpots = this.ringSpots(s); out.push(s); return s; };
    // ── 단계 만들기 ──
    const terminal = (id, p, title, { hold = 0, label = '단말기', rounds = null } = {}) => {
      const s = Object.assign(base(id, 'terminal', p, title), { holdSec: hold, holdLabel: '위성 송신', short: label });
      const m = terminalModel(); m.g.position.copy(p); m.g.rotation.y = rand01() * 6.28; this.root.add(m.g); s.m = m;
      s.term = p.clone();
      const len = 5 + Math.min(2, Math.floor(n0 / 2)), R = rounds || (n0 >= 4 ? 3 : 2);
      s.codes = Array.from({ length: R }, () => Array.from({ length: len }, () => 'UDLR'[Math.floor(rand01() * 4)]).join(''));
      s.round = 0; s.inp = '';
      s.it = item(s, p.clone().setY(p.y + 1.1), `${label} 접속`, 'terminal');
      return fin(s);
    };
    const carry = (id, a, dest, title, label, model, destName, pad = false) => {
      const s = Object.assign(base(id, 'carry', a, title), { short: label });
      s.cells = [cell(s, a, model, label)];
      if (pad) { const P = beaconModel(0x5cff7a, false); P.g.position.copy(dest); P.g.scale.setScalar(2.4); P.beam.scale.set(1.5, 1, 1); this.root.add(P.g); s.pad = P; cyl(P.g, 0.5, 0.55, 0.06, mat(0x2e3430, { metalness: 0.5 }), 0, 0.03, 0, 0, 0, 0, 20); }
      s.dest = dest.clone(); s.destName = destName;
      return fin(s);
    };
    const points = (id, c, title, n, model, vName, vVerb) => {   // 밸브 · 안테나 · 유도등: n곳 곁에 3초씩
      const s = Object.assign(base(id, 'valves', c, title), { vName, vVerb, short: vName });
      s.valves = [];
      for (let i = 0, tries = 0; s.valves.length < n && tries < 40; tries++) {
        const a = i * 6.28 / n + rnd(-0.5, 0.5) + tries * 0.37, r = rnd(10, 24), q = this.okSpot(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r);
        if (!q || s.valves.some(v => v.p.distanceTo(q) < 8)) continue;
        const m = model(); m.g.position.copy(q); m.g.rotation.y = rand01() * 6.28; this.root.add(m.g);
        const v = { p: q, m, done: false, t: 0, site: s }; v.it = item(s, q.clone().setY(q.y + 1), `${vName} ${vVerb}`, 'valve', { valve: v }); s.valves.push(v); i++;
      }
      if (s.valves.length < 2) return null;
      s.prog = `0/${s.valves.length}`;
      return fin(s);
    };
    const power = (id, gp, title) => {   // 발전기: 흩어진 연료 셀 2개를 꽂고 20초 가동
      const s = Object.assign(base(id, 'fuel', gp, title), { holdSec: 20, holdLabel: '발전기 가동', term: gp.clone(), short: '발전기' });
      const gm = generatorModel(); gm.g.position.copy(gp); gm.g.rotation.y = rand01() * 6.28; this.root.add(gm.g); s.m = gm;
      s.cells = [];
      for (let i = 0; i < 2; i++) {
        const q = pick(25, (q) => { const d = Math.hypot(q.x - gp.x, q.z - gp.z); return d > 30 && d < 80; }) || pick(20); if (!q) break; taken.push(q);
        s.cells.push(cell(s, q, fuelCellModel(), '연료 셀'));
      }
      if (!s.cells.length) return null;
      s.dest = gp.clone(); s.destName = '발전기'; s.prog = `0/${s.cells.length}`;
      return fin(s);
    };
    const radar = (id, p, title) => {   // 부숴야 하는 시설 (폭약 · 폭발물)
      const s = this.makeSite({ id, title, at: [p.x, p.y, p.z], targets: [{ p: [p.x, p.y, p.z], kind: 'relay', hp: 380 }], guards: [] });
      Object.assign(s, { kind: 'demo', main: true, place: this.zoneLabel(p.x, p.z), short: '레이더' });
      out.push(s); return s;
    };
    // ── 최종 단계 자리 ──
    const F = pick(80); if (!F) return [];
    taken.push(F);
    let final;
    if (key === 'uplink') final = terminal('fin', F, '위성 송신 단말기 가동', { hold: Math.round(40 + n0 * 5), label: '송신 단말기' });
    else if (key === 'pipeline') {
      final = Object.assign(base('fin', 'detonate', F, '가스관 분기점 폭파'), { short: '분기점', boom: null });
      const m = junctionModel(); m.g.position.copy(F); m.g.rotation.y = rand01() * 6.28; this.root.add(m.g); final.m = m;
      final.term = F.clone(); final.it = item(final, F.clone().setY(F.y + 1.3), '기폭 장치 설치', 'detonate');
      fin(final);
    } else if (key === 'lz') {
      const R = 12;
      final = Object.assign(base('fin', 'zone', F, '착륙 지대 확보'), { holdSec: Math.round(50 + n0 * 7), holdLabel: '착륙 지대 확보', holdR: R, term: F.clone(), short: '착륙 지대' });
      const zm = zoneModel(R); zm.g.position.copy(F); this.root.add(zm.g); final.zm = zm;
      fin(final);
    } else {   // recover: 시료를 연구소에서 꺼내 먼 회수 지점까지
      const b = pick(50, (q) => { const d = Math.hypot(q.x - F.x, q.z - F.z); return d > 80 && d < 160; }) || pick(40);
      if (b) taken.push(b);
      final = carry('fin', F, b || F, Z ? '바이러스 시료 회수' : '시제 장비 회수', Z ? '시료' : '시제 장비', canisterModel(), '회수 지점', true);
    }
    final.final = true;
    // ── 선행 단계 ──
    const pre = O.pre.slice().sort(() => rand01() - 0.5).slice(0, PRE[n0] ?? 2);
    const near = (q) => { const d = Math.hypot(q.x - F.x, q.z - F.z); return d > 40 && d < 140; };
    pre.forEach((k, i) => {
      const id = 'pre' + i, p = pick(55, near); if (!p) return; taken.push(p);
      let st = null;
      if (k === 'crypto') { st = carry(id, p, F, '암호 장비 회수', '암호 장비', canisterModel(), '송신 단말기'); }
      else if (k === 'explosive') { st = carry(id, p, F, '폭약 운반', '폭약 상자', crateModel(), '분기점'); }
      else if (k === 'power') st = power(id, p, key === 'lz' ? '착륙장 전원 복구' : key === 'recover' ? '연구소 전원 복구' : '송신소 전원 복구');
      else if (k === 'dish') st = points(id, p, key === 'recover' ? '위치 신호 안테나 정렬' : '중계 안테나 3기 정렬', 3, dishModel, '안테나', '정렬');
      else if (k === 'valves') st = points(id, p, '가스관 밸브 3곳 잠그기', 3, valveModel, '밸브', '잠그기');
      else if (k === 'lights') st = points(id, p, '착륙 유도등 3개 켜기', 3, beaconLightModel, '유도등', '켜기');
      else if (k === 'codes') st = terminal(id, p, key === 'pipeline' ? '제어실 차단 코드 입력' : '보안문 해제 코드 입력', { label: '제어 단말기', rounds: n0 >= 4 ? 2 : 1 });
      else if (k === 'radar') st = radar(id, p, Z ? '감시 레이더 파괴' : '대공 레이더 파괴');
      if (st) { st.pre = true; st.title = st.title; }
    });
    final.locked = out.some(s => s.pre);
    this.op = { key, name: O.name, desc: O.desc, final, pre: out.filter(s => s.pre) };
    // 운반 목적지가 최종 단계인 선행 단계(암호 장비 · 폭약)는 목적지를 최종 단계 자리로
    return out;
  }
  // ───── 적 거점 · 관심 지점 ─────
  // 거점: 경(생산 구조물 1 · 경계 3) · 중(2 · 5) · 대(3 · 7, 병사면 장갑차) — 수는 난이도에 따라. 목표와 겹치지 않게
  makeOutposts() {
    const n = [0, 1, 2, 2, 3, 4][this.D.t] || 2, out = [], Z = this.variant === 'zombie';
    const taken = this.sites.map(s => V(s.at[0], s.at[1], s.at[2]));
    const sizes = Array.from({ length: n }, (_, i) => this.D.t >= 4 && i === 0 ? 3 : this.D.t >= 2 && i <= 1 ? 2 : 1);
    sizes.forEach((size, i) => {
      const c = this.spots.filter(p => taken.every(q => Math.hypot(q.x - p.x, q.z - p.z) > 45)).sort(() => rand01() - 0.5)[0];
      if (!c) return; taken.push(c);
      const targets = [];
      for (let k = 0; k < size; k++) { const a = k * 2.3 + rnd(-0.3, 0.3), r = size > 1 ? rnd(5, 9) : 0, q = (r && this.okSpot(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r)) || c; targets.push({ p: [q.x, q.y, q.z], kind: Z ? 'nest' : 'tent', hp: 260 }); }
      const g0 = this.guardsN; this.guardsN = [0, 3, 5, 7][size];
      const o = this.makeSite({ id: 'op' + i, title: `적 거점 · ${['', '경', '중', '대'][size]}`, at: [c.x, c.y, c.z], targets, guards: [] });
      this.guardsN = g0;
      Object.assign(o, { outpost: true, size, known: false, cleared: false, spawnT: rnd(6, 12), short: Z ? '감염 둥지' : '막사', place: this.zoneLabel(c.x, c.z) });
      // 거점마다 샘플 하나 (생산 구조물 곁)
      const sp = this.okSpot(c.x + rnd(-4, 4), c.y, c.z + rnd(-4, 4)) || c.clone();
      const mesh = canisterModel(); mesh.scale.setScalar(0.8); mesh.position.copy(sp); this.root.add(mesh);
      const T = { kind: 'sample', n: size, mesh, got: false };
      const it = { type: 'pve', id: 'pv_smp' + i, pos: sp.clone().setY(sp.y + 0.5), label: `샘플 줍기 (+${size})`, enabled: true, pve: T }; this.c.level.interactables.push(it); this.items.push(it); o.sample = it;
      if (!Z && size >= 3 && this.c.vehicles) { const q = this.vehSpot('apc', 0, 1e9, c, 35); if (q) this.c.vehicles.spawn('apc', q.p, q.yaw, { idle: true }); }
      out.push(o);
    });
    return out;
  }
  // 거점: 플레이어가 80m 안에 있으면 살아 있는 생산 구조물마다 주기적으로 병력 · 감염체가 나옴. 60m 안이면 발견
  updateOutposts(dt) {
    const { player, hud, comms } = this.c, pp = player.position();
    for (const o of this.outposts || []) {
      const d = Math.hypot(o.at[0] - pp.x, o.at[2] - pp.z);
      if (!o.known && d < 60 && !player.dead && !this.drop) { o.known = true; hud.toast(`${o.title} 발견 · 생산 구조물(${o.short})을 폭발물로 부수면 증원이 끊김`, 3); this.c.audio.hudBlip?.(1); }
      if (this.guest || o.cleared || !this.anyAlive() || this.calm.on || (this.coopOn ? this.nearD(o.at[0], o.at[2]) : d) > 80) continue;
      o.spawnT -= dt;
      if (o.spawnT > 0) continue;
      o.spawnT = rnd(16, 24) / this.D.en;
      for (const T of o.targets) if (!T.dead) {
        if (this.variant === 'zombie') this.zHorde(3, null, { at: this.zSpot(T.p, 5) || T.p.clone() });
        else if (this.aliveN() < this.maxAlive) {
          const dd = this.take(); if (!dd) break;
          const q = this.okSpot(T.p.x + rnd(-3, 3), T.p.y, T.p.z + rnd(-3, 3)) || T.p.clone();
          this.c.soldiers.spawn(dd, q, Math.atan2(-(pp.x - q.x), -(pp.z - q.z)), { hp: Math.round(65 * this.D.hp), boost: 1, eye: this.c.camera.position }); dd.pvHunter = true;
        }
      }
      if (!o.told) { o.told = true; comms.triggerRadioComms('TF-09 HQ', `${o.title}에서 병력이 계속 나온다. ${o.short}을 날려 버려.`, 3.5); }
    }
  }
  outpostK() { const O = this.outposts || []; if (!O.length) return 1; return 0.6 + 0.4 * O.filter(o => !o.cleared).length / O.length; }   // 거점이 줄수록 순찰 · 증원이 뜸해짐
  outpostHit(o) {
    const left = o.targets.filter(t => !t.dead).length;
    if (left) { this.c.hud.toast(`${o.title} 생산 구조물 ${o.targets.length - left}/${o.targets.length}`, 2); return; }
    o.cleared = true; o.known = true; this.c.audio.objDone?.();
    const O = this.outposts, done = O.filter(x => x.cleared).length;
    this.c.comms.triggerRadioComms('TF-09 HQ', `${o.title} 제압. 그쪽 증원이 끊긴다. (거점 ${done}/${O.length})`, 3.5);
    // 절반 넘게 부수면 한 번 반격
    if (!this.counter && done > O.length / 2 && O.length >= 2) {
      this.counter = true;
      this.c.comms.triggerRadioComms('TF-09 HQ', '거점을 절반 넘게 잃자 놈들이 반격한다! 대규모 병력 접근!', 4.5);
      if (this.variant === 'zombie') { this.zHorde(16, null, { minD: 30, maxD: 70 }); this.zHorde(2, null, { kind: 'bruiser', at: this.lastHordeAt }); }
      else { this.hunters(LITE ? 6 : 9, null, { minD: 35, maxD: 80 }); this.vehT = Math.min(this.vehT, 5); }
    }
    this.drawObjs();
  }
  // 관심 지점: 목표 · 거점과 떨어진 빈터 3~5곳. 지도에 ? 로 보이고, 열면 무엇인지 나옴
  makePois() {
    const n = 3 + Math.floor(rand01() * 3), out = [];
    const taken = this.sites.concat(this.outposts).map(s => V(s.at[0], s.at[1], s.at[2]));
    const kinds = ['supply', 'sample', 'weapon', 'sample', 'supply'];
    for (let i = 0; i < n; i++) {
      const c = this.spots.filter(p => taken.every(q => Math.hypot(q.x - p.x, q.z - p.z) > 30)).sort(() => rand01() - 0.5)[0];
      if (!c) break; taken.push(c);
      const m = poiModel(); m.g.position.copy(c); m.g.rotation.y = rand01() * 6.28; this.root.add(m.g);
      const P = { id: 'poi' + i, at: c.clone(), kind: kinds[i % kinds.length], m, opened: false, known: false };
      P.it = { type: 'pve', id: 'pv_poi' + i, pos: c.clone().setY(c.y + 0.7), label: '상자 열기', enabled: true, pve: { kind: 'poi', poi: P } };
      this.c.level.interactables.push(P.it); this.items.push(P.it);
      out.push(P);
    }
    return out;
  }
  poiFx(P) { P.opened = true; P.known = true; P.it.enabled = false; P.m.lid.position.y += 0.25; P.m.lid.rotation.x = -0.6; P.m.lamp.visible = false; }
  openPoi(P, it) {
    if (P.opened) return;
    this.poiFx(P); this.tx({ k: 'poi', id: P.id });
    const { weapons, player, audio, hud } = this.c; audio.pickup();
    if (P.kind === 'supply') { weapons.refill(); player.armor = player.armorMax; player.stims = Math.min(player.stimMax || 4, (player.stims | 0) + 1); hud.toast('보급 상자 · 탄약 · 수류탄 보충, 주사기 +1', 2.4); }
    else if (P.kind === 'sample') { const k = 1 + (rand01() < 0.4 ? 1 : 0); this.samples += k; this.tx({ k: 'psmp', n: k }); hud.toast(`샘플 +${k} (지금 ${this.samples}) · 탈출해야 보상으로 남음`, 2.4); }
    else { const keys = ['mg', 'launcher', 'rocket', 'sniper', 'flamer'].filter(k => WEAPONS[k]); const k = keys[Math.floor(rand01() * keys.length)]; this.weaponPickup(k, P.at.clone().add(V(0.8, 0.3, 0))); hud.toast(`무기 상자 · ${WEAPONS[k].name} — E 로 줍기`, 2.4); }
  }
  // 정찰 정보: 남은 부가 목표 · 주 목표 · 거점 · 관심 지점 모두 지도에 공개
  reveal() {
    for (const s of this.sites) { s.known = true; s.seen = true; }
    for (const o of this.outposts || []) o.known = true;
    for (const P of this.pois || []) P.known = true;
    this.c.hud.toast('정찰 정보 확보 · 지도에 남은 목표 · 적 거점 · 관심 지점 표시', 3); this.c.audio.hudBlip?.(2);
  }
  ringSpots(s) {   // 주 목표 둘레 경계병 자리
    const res = [];
    for (let k = 0; res.length < this.guardsN && k < 18; k++) {
      const a = k / 12 * 6.28 + rnd(-0.2, 0.2), r = rnd(8, 15), p = this.okSpot(s.at[0] + Math.cos(a) * r, s.at[1], s.at[2] + Math.sin(a) * r); if (!p) continue;
      res.push({ p, yaw: Math.atan2(-(s.at[0] - p.x), -(s.at[2] - p.z)) + Math.PI + rnd(-0.6, 0.6), patrol: null });
    }
    return res;
  }
  openTerm(s) {
    if (s.done || s.hold) return;
    if (s.locked) { this.lockedMsg(s); return; }
    this.term = s; s.inp = ''; s.it.label = '단말기 닫기'; this.menu = false; this.aimCall = -1; this.seq = '';
    document.body.classList.add('pvTyping'); document.body.classList.remove('pvMenu');
    this.c.audio.hudBlip?.(1); this.drawTerm();
  }
  closeTerm() { if (this.term?.it && !this.term.hold) this.term.it.label = `${this.term.short || '단말기'} 접속`; this.term = null; document.body.classList.remove('pvTyping'); this.ui.term.hidden = true; }
  termDir(d) {
    const s = this.term; if (!s) return;
    const want = s.codes[s.round];
    if (want[s.inp.length] === d) {
      s.inp += d; this.c.audio.click?.(0, 2200 + s.inp.length * 160);
      if (s.inp.length === want.length) {
        s.round++; s.inp = ''; this.c.audio.hudBlip?.(2);
        if (s.round >= s.codes.length) {
          this.closeTerm(); s.it.enabled = false;
          if (!s.holdSec) { this.c.soldiers.noise?.(this.c.player.position(), 35); this.siteDone(s); return; }
          s.hold = { t: 0, spawnT: 3 }; this.tx({ k: 'hold', s: s.id });
          this.c.comms.triggerRadioComms('TF-09 HQ', `송신 시작. ${s.holdSec}초 동안 단말기 곁을 지켜라. 놈들이 신호를 듣고 몰려온다.`, 4);
          this.c.soldiers.noise?.(this.c.player.position(), 60);
          if (this.variant === 'zombie') this.zHorde(8, s.term, { minD: 25, maxD: 55 });
          return;
        }
      }
    } else { s.inp = ''; this.c.audio.empty?.(); this.ui.term.classList.remove('bad'); void this.ui.term.offsetWidth; this.ui.term.classList.add('bad'); }
    this.drawTerm();
  }
  drawTerm() {
    const s = this.term, T = this.ui.term; if (!s) { T.hidden = true; return; }
    const want = s.codes[s.round], touch = document.body.classList.contains('touchUI');
    T.innerHTML = `<b>${s.short || '단말기'} · 인증 ${s.round + 1}/${s.codes.length}</b><div class="tcode">${[...want].map((c, i) => `<em class="${i < s.inp.length ? 'on' : ''}">${ARROW[c]}</em>`).join('')}</div><span>${touch ? '화살표 버튼으로 입력 · 멀어지면 닫힘' : 'WASD · 방향키로 입력 · E 닫기'}</span>`;
    T.hidden = false;
  }
  pickUp(c) {
    const s = c.site; if (s.done || c.got || this.carrying) return;
    if (s.locked) { this.lockedMsg(s); return; }
    if (c.by != null) { this.c.hud.toast('동료가 들고 있음', 1.4); return; }
    this.carrying = c; c.it.enabled = false; c.can.visible = false;
    this.tx({ k: 'pick', s: s.id, c: s.cells.indexOf(c) });
    this.c.player.carrying = true; this.c.audio.pickup();
    this.c.hud.toast(`${c.label} 운반 중 · 달릴 수 없음 · ${s.destName}(으)로`, 2.6);
    if (!s.toldPick) { s.toldPick = true; this.c.comms.triggerRadioComms('TF-09 HQ', `${c.label} 확보. ${s.destName}까지 옮겨라. 떨어뜨리지 마.`, 3.5); }
  }
  dropCarry() {   // 쓰러지면 그 자리에 떨어짐 → 다시 가서 집음
    const c = this.carrying; if (!c) return;
    this.carrying = null; this.c.player.carrying = false;
    const p = this.c.player.position(); p.y = this.c.player.feetY();
    c.item = p.clone(); c.can.position.copy(p); c.can.visible = true;
    c.it.pos.copy(p).setY(p.y + 0.6); c.it.enabled = true; c.it.label = `${c.label} 다시 들기`; c.dropped = true;
    this.tx({ k: 'drop', s: c.site.id, c: c.site.cells.indexOf(c), p: [p.x, p.y, p.z] });
  }
  // 운반한 물건이 도착: 운반 = 완료, 발전기 = 셀 다 꽂으면 가동(방어)
  deliver(c, remote = false) {
    const s = c.site;
    if (!remote) { this.carrying = null; this.c.player.carrying = false; this.tx({ k: 'dlv', s: s.id, c: s.cells.indexOf(c) }); }
    else { c.it.enabled = false; c.can.visible = false; if (this.carrying === c) { this.carrying = null; this.c.player.carrying = false; } }
    c.got = true; c.by = null;
    const n = s.cells.filter(x => x.got).length;
    if (s.kind === 'fuel') {
      this.root.remove(c.can); s.m.sockets[n - 1]?.material.color.set(0xffd84a);
      s.prog = `${n}/${s.cells.length}`; this.c.audio.objDone?.();
      if (n >= s.cells.length) {
        s.hold = { t: 0, spawnT: 3 }; s.prog = '';
        this.c.comms.triggerRadioComms('TF-09 HQ', `연료 다 꽂았다. 발전기 가동 ${s.holdSec}초, 곁을 지켜라. 소리를 듣고 몰려온다.`, 4);
        this.c.soldiers.noise?.(this.c.player.position(), 70);
        if (this.variant === 'zombie') this.zHorde(8, s.term, { minD: 25, maxD: 55 });
      } else this.c.comms.triggerRadioComms('TF-09 HQ', `연료 셀 하나 꽂았다. 남은 것 ${s.cells.length - n}개.`, 3);
    } else { c.can.position.copy(s.dest).setY(s.dest.y + 0.1); c.can.visible = true; this.siteDone(s); }
    if (!remote) this.c.hud.waveBanner(null);
    this.drawObjs();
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
    const { camera, physics, player, soldiers } = this.c, eye = (this.coopOn && this.cs.focus(from)) || camera.position;
    const busy = soldiers.list.filter(d => d.alive).map(d => d.root.position);
    const c = this.spots.filter(p => { const d = Math.hypot(p.x - eye.x, p.z - eye.z); return d > minD && d < maxD && !busy.some(b => b.distanceTo(p) < 2); })
      .map(p => {
        const head = p.clone(); head.y += 1.5; const d = eye.clone().sub(head), len = d.length(); d.divideScalar(len);
        const hidden = !!physics.ray(head, d, Math.max(0, len - 0.3), player.collider, PLAYER_QUERY);
        return { p, s: (hidden ? 10 : 0) + rand01() * 5 - (from ? Math.hypot(p.x - from.x, p.z - from.z) * 0.15 : 0) };
      }).sort((a, b) => b.s - a.s);
    return c[0]?.p.clone() || null;
  }
  hunters(n, from = null, opts = {}) {
    if (this.variant === 'zombie') return this.zHorde(n * 2, from, opts) + (rand01() < 0.35 ? this.zHorde(1, from, { ...opts, kind: 'hunter' }) : 0);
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

  // 차량을 세울 자리: near 둘레 r 안(없으면 플레이어와 minD~maxD), 차체가 들어갈 만큼 트인 곳. 플레이어(없으면 near) 쪽을 봄
  vehSpot(kind, minD, maxD, near = null, r = 40) {
    const VV = this.c.vehicles, eye = this.c.camera.position;
    const c = this.spots.filter(p => near ? Math.hypot(p.x - near.x, p.z - near.z) < r : (() => { const d = Math.hypot(p.x - eye.x, p.z - eye.z); return d > minD && d < maxD; })())
      .filter(p => !VV.list.some(v => Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 12)).sort(() => rand01() - 0.5).slice(0, 14);
    for (const p of c) {
      const to = near && !this.planning ? eye : near || eye, yaw0 = Math.atan2(to.x - p.x, to.z - p.z);
      for (const yaw of [yaw0, yaw0 + Math.PI / 2, yaw0 - Math.PI / 2, yaw0 + Math.PI]) if (VV.fits(p, yaw, kind)) return { p: p.clone(), yaw };
    }
    return null;
  }
  // 차량 증원 · 장갑차 병력 하차 (병사 작전)
  updateVehicles(dt) {
    const VV = this.c.vehicles; if (!VV || this.variant === 'zombie') return;
    const { player, comms, soldiers } = this.c, pp = player.position(), n = this.D.t;
    VV.update(dt, { active: !this.drop && !this.over && !this.planning });
    if (this.drop || this.over || player.dead) return;
    if (!this.calm.on) this.vehT -= dt;
    if (this.vehT <= 0 && n >= 2) {
      this.vehT = rnd(100, 140) / this.D.en;
      const capA = 1 + (n >= 3 ? 1 : 0) + (n >= 5 ? 1 : 0), capT = n >= 5 ? 2 : n >= 3 ? 1 : 0;
      const tank = this.t > 170 && VV.alive('tank') < capT && rand01() < 0.45;
      const kind = tank ? 'tank' : VV.alive('apc') < capA ? 'apc' : null;
      const q = kind && this.vehSpot(kind, 80, 150);
      if (q) {
        const v = VV.spawn(kind, q.p, q.yaw); v.last = pp.clone(); v.troops = kind === 'apc' ? (LITE ? 3 : 4) : 0;
        comms.triggerRadioComms('TF-09 HQ', kind === 'tank' ? '적 전차 접근! 중장갑이다 — 로켓 · 공중 폭격으로. 뒤쪽 엔진 덮개가 약하다.' : '적 장갑차 접근! 경장갑 — 기관총 · 유탄 · 수류탄이면 뚫린다. 병력을 태우고 있다.', 5);
      }
    }
    // 장갑차: 플레이어가 55m 안이거나 보이면 뒤로 병력 하차
    for (const v of VV.list) if (!v.dead && v.troops > 0 && (v.los || Math.hypot(v.pos.x - pp.x, v.pos.z - pp.z) < 55)) {
      const back = V(-Math.sin(v.yaw), 0, -Math.cos(v.yaw)), side = V(Math.cos(v.yaw), 0, -Math.sin(v.yaw));
      let k = 0;
      for (let i = 0; i < v.troops && this.aliveN() < this.maxAlive + 4; i++) {
        const d = this.take(); if (!d) break;
        const q = v.pos.clone().addScaledVector(back, v.D.len / 2 + 1.6).addScaledVector(side, (i - (v.troops - 1) / 2) * 1.3);
        soldiers.spawn(d, q, Math.atan2(-(pp.x - q.x), -(pp.z - q.z)), { hp: Math.round(65 * this.D.hp), boost: 1, eye: this.c.camera.position }); d.pvHunter = true; k++;
      }
      v.troops = 0;
      if (k) comms.triggerRadioComms('TF-09 HQ', '장갑차에서 병력이 내린다!', 3);
    }
  }

  // ───── 강하 ─────
  dropAt(x, z, first = false) {
    const { player, weapons } = this.c;
    const g = this.okSpot(x, 0, z) || V(x, this.gy(x, z), z);
    const tg = this.sites.find(s => !s.done)?.at || [this.exfil.x, this.exfil.y, this.exfil.z];
    const yaw = Math.atan2(-(tg[0] - g.x), -(tg[2] - g.z));
    player.spawn = { x: g.x, y: g.y + 0.1, z: g.z, yaw };
    player.respawn(); player.armor = player.armorMax; weapons.refill();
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
    if (!this.coopOn) this.lives--;
    if (this.drop) { this.drop = null; this.ins.cancel(); this.c.hud.waveBanner(null); }
    this.menu = false; this.aimCall = -1; this.seq = ''; document.body.classList.remove('pvMenu', 'pvTyping');
    this.dropCarry(); if (this.term) this.closeTerm();
    // 들고 있던 지원 무기는 쓰러진 자리에 떨어짐 → 다시 가서 주울 수 있음
    const sup = this.c.weapons.clearSupport();
    if (sup) { const p = this.c.player.position(); p.y = this.c.player.feetY(); this.weaponPickup(sup.key, p, sup.ammo, true); }
    const pk = this.c.weapons.dropPack();   // 메고 있던 배낭도 함께
    if (pk) { const p = this.c.player.position(); p.y = this.c.player.feetY(); this.packPickup(pk.key, p.add(V(0.9, 0, 0.3)), pk.fuel); }
    this.drawObjs();
    if (this.coopOn) { if (this.guest) this.tx({ k: 'died' }, 0); else this.loseLife(); return; }
    if (this.lives < 0) { this.lives = 0; this.end(false, '증원 병력을 모두 잃었습니다.'); }
  }
  redeploy() {
    // 죽은 자리 근처, 적이 적은 곳으로
    const { player, soldiers } = this.c, p = player.position();
    const foes = soldiers.targets.filter(d => d.alive && d.root.visible).map(d => d.root.position);
    const c = this.spots.map(q => {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      const near = foes.filter(f => f.distanceTo(q) < 25).length;
      return { q, s: -Math.abs(d - 30) * 0.2 - near * 6 + rand01() * 3 };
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
    if (T.site?.locked) { this.lockedMsg(T.site); return true; }
    if (T.kind === 'poi') { this.openPoi(T.poi, it); return true; }
    if (T.kind === 'mate') {   // 동료가 멘 보급 배낭에서 하나
      const got = this.c.weapons.supplyBox(); if (!got.length) { hud.toast('이미 모두 가득 찼습니다', 1.6); return true; }
      this.tx({ k: 'spk', sl: T.slot }); audio.pickup(); hud.toast(got.join(' · '), 2.2); return true;
    }
    if (T.kind === 'sample') {
      if (T.got) return true;
      this.samples += T.n; this.rare += T.r | 0; it.enabled = false; T.mesh.visible = false; audio.pickup(); T.got = true; this.tx({ k: 'smp', id: it.id });
      hud.toast(`${T.r ? `희귀 샘플 +${T.r} · ` : ''}샘플 +${T.n}${T.r ? '' : ` (지금 ${this.samples})`} · 탈출해야 보상으로 남음`, T.r ? 3.2 : 2.4); return true;
    }
    if (T.kind === 'detonate') {   // 가스관 분기점: 기폭 장치 → 12초 뒤 큰 폭발 (멀리 물러나야 함)
      const s = T.site; if (s.done || s.boom != null) return true;
      s.boom = 12; s.beep = 12; it.enabled = false; audio.pin?.(); this.tx({ k: 'det', s: s.id });
      hud.toast('기폭 장치 설치 · 12초 — 25m 밖으로 물러나세요!', 3);
      comms.triggerRadioComms('TF-09 HQ', '기폭 장치 작동. 12초! 최대한 멀리 떨어져!', 3);
      this.c.soldiers.noise?.(player.position(), 50);
      return true;
    }
    if (T.kind === 'terminal') { if (this.term) this.closeTerm(); else this.openTerm(T.site); return true; }
    if (T.kind === 'carry') { this.pickUp(T.cell); return true; }
    if (T.kind === 'valve') {   // 밸브: 곁에 3초 머물면 잠김
      const v = T.valve; if (v.done || this.turning) return true;
      this.turning = v; v.t = 0; it.enabled = false; audio.wristTap?.();
      return true;
    }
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
      this.dropItem(it);
      if (it.nid) this.tx({ k: 'wpk', id: it.nid });   // 멀티: 같은 포드 무기는 한 명만
      return true;
    }
    if (T.kind === 'pack') {   // 배낭 칸: 하나만 · 메고 있던 것은 그 자리에 내려놓음 (빈 것은 버림)
      const P = PACKS[T.pack], old = weapons.pack, max = weapons.packMax(T.pack);
      if (old?.key === T.pack && old.fuel >= (T.fuel ?? max)) { hud.toast(old.fuel >= max ? '이미 가득 찬 배낭을 메고 있습니다' : `메고 있는 배낭에 ${{ 연료: '연료가', 탄약: '탄약이', 보급: '보급이' }[P.unit]} 더 많습니다`, 1.8); return true; }
      weapons.dropPack(); if (old?.fuel > 0 || old?.key === 'suppack') { const p = player.position(); p.y = player.feetY(); this.packPickup(old.key, p.add(V(0.6, 0, -0.6)), old.fuel); }
      weapons.givePack(T.pack, T.fuel); audio.pickup();
      const G = WEAPONS[P.feeds]; hud.toast(!G ? `${P.name} 착용 · 보급 ${weapons.pack.fuel}개 · ${document.body.classList.contains('touchUI') ? '보급 버튼' : 'B'}: 꺼내 쓰기` : `${P.name} 착용 · ${SLOT_ORDER[2] === P.feeds ? `${G.name}에 연결됨` : `${G.name}을(를) 들면 이어집니다`}`, 2.4);
      this.dropItem(it); if (it.nid) this.tx({ k: 'wpk', id: it.nid });
      return true;
    }
    if (T.kind === 'supply') {
      const got = weapons.supplyBox({ nades: 2 + (T.plus > 0) + (T.plus > 2), stims: 2 + (T.plus > 1) });   // 탄약 절반 · 수류탄 · 주사기 · 방탄판 (모두 최대치까지만)
      if (!got.length) { hud.toast('이미 모두 가득 찼습니다', 1.6); return true; }
      audio.pickup(); this.supTaken = (this.supTaken | 0) + 1; this.dropItem(it); this.tx({ k: 'wpk', id: it.nid });   // 멀티: 상자 네 개를 나눠 씀
      hud.toast(`${got.join(' · ')} · 남은 상자 ${it.pod.items.filter(q => q.enabled).length}`, 2.2);
      return true;
    }
    if (T.dead || T.charge >= 0) return true;
    this.plant(T); this.tx({ k: 'chg', s: T.site.id, i: T.site.targets.indexOf(T) });
    audio.pin?.(); hud.toast('폭약 설치 · 6초 뒤 폭발 — 물러나세요', 2.4);
    return true;
  }
  plant(T) {
    const it = T.it; T.charge = 6; T.beep = 6; it.enabled = false;
    T.chargeMesh = box(this.root, 0.26, 0.16, 0.1, mat(0x4a5233), it.pos.x, it.pos.y, it.pos.z);
    T.chargeLamp = box(this.root, 0.05, 0.05, 0.05, glow(0xff2020), it.pos.x, it.pos.y + 0.1, it.pos.z);
  }

  // 폭발이 목표에 주는 피해 (main.js explode 에서)
  blast(pos, radius, damage) {
    if (!this.active) return;
    for (const s of this.sites.concat(this.outposts || [])) for (const T of s.targets) {
      if (T.dead || T.hp == null) continue;
      const d = Math.hypot(T.p.x - pos.x, T.p.z - pos.z);
      if (d < radius + 1.5) { T.hp -= damage * Math.max(0.25, 1 - d / (radius + 1.5)); if (T.hp <= 0) this.destroy(T); }
    }
  }
  destroy(T) {
    if (T.dead) return;
    T.dead = true; T.it.enabled = false; this.tx({ k: 'des', s: T.site.id, i: T.site.targets.indexOf(T) });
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
    if (s.outpost) { this.outpostHit(s); return; }
    if (s.targets.every(x => x.dead)) this.siteDone(s);
    else { s.prog = `${s.targets.filter(x => x.dead).length}/${s.targets.length}`; comms.triggerRadioComms('TF-09 HQ', '하나 처리. 남은 것도 끝내.', 2.5); }
  }
  lockedMsg(s) {
    const left = this.op?.pre.filter(x => !x.done) || [];
    this.c.hud.toast(`잠김 — 선행 목표 ${left.length}개를 먼저: ${left.map(x => x.title).join(' · ')}`, 2.6); this.c.audio.empty?.();
  }
  siteDone(s) {
    if (s.done) return;
    if (this.tut) { s.done = true; s.prog = ''; if (s.it) s.it.enabled = false; if (this.term === s) this.closeTerm(); this.c.audio.objDone?.(); this.tut.site?.(s); return; }   // 훈련소
    s.done = true; s.prog = ''; s.hold = null; s.known = true; this.tx({ k: 'done', s: s.id });
    if (s.it) s.it.enabled = false; if (this.term === s) this.closeTerm();
    const left = this.sites.filter(x => !x.done && !x.side).length, O = this.op;
    this.c.audio.objDone?.();
    if (s.side && s.scout) { this.reveal(); this.c.comms.triggerRadioComms('TF-09 HQ', `${s.title} 완료 — 정찰 정보 확보. 남은 목표 · 적 거점 · 관심 지점을 지도에 띄웠다.`, 4.5); }
    else if (s.side) this.c.comms.triggerRadioComms('TF-09 HQ', `부가 목표 ${s.title} 완료. 잘했다.`, 3);
    else if (s.pre) {
      const rem = O.pre.filter(x => !x.done).length;
      if (!rem && O.final.locked) { O.final.locked = false; this.c.hud.toast(`최종 목표 열림 · ${O.final.title}`, 3); this.c.comms.triggerRadioComms('TF-09 HQ', `선행 목표 모두 완료. ${O.final.title} 준비됐다 — 이동해.`, 4); }
      else this.c.comms.triggerRadioComms('TF-09 HQ', `${s.title} 완료. 남은 선행 목표 ${rem}.`, 3.5);
    } else if (s.final) {
      // 최종 단계 완료: 주변 적이 크게 몰려옴 (증원 · 순찰이 빨라지고 바로 한 무리)
      this.surge = true;
      this.c.comms.triggerRadioComms('TF-09 HQ', `${O.name} 성공! 놈들이 전부 몰려온다 — 탈출 지점으로 이동, 헬기를 부른다. 남은 부가 목표는 선택이다.`, 5);
      if (this.variant === 'zombie') { this.zHorde(14, null, { minD: 30, maxD: 70 }); this.zHorde(1, null, { kind: 'bruiser', at: this.lastHordeAt }); }
      else this.hunters(LITE ? 5 : 8, null, { minD: 35, maxD: 80 });
    }
    if (!left && this.phase !== 'exfil') { this.phase = 'exfil'; this.exfilT = null; this.c.objective.updateObjective('탈출 지점으로 이동', [this.exfil.x, this.exfil.y + 1.5, this.exfil.z]); }
    this.drawObjs();
  }

  // ───── 지원 요청 ─────
  // Z / 목록 탭: 단말기 열기·닫기. 조준(호출 대기) 중이면 취소
  toggleMenu() {
    if (!this.active || this.over || this.c.player.dead || !this.calls.length) return;
    if (this.term) this.closeTerm();
    if (this.aimCall >= 0) { this.aimCall = -1; this.menu = false; }
    else this.menu = !this.menu;
    this.seq = '';
    document.body.classList.toggle('pvMenu', this.menu || this.aimCall >= 0);
    document.body.classList.toggle('pvTyping', this.menu);
    this.c.audio.hudBlip?.(this.menu ? 1 : 0);
  }
  // 방향 입력 (U D L R): 코드 앞부분이 맞는 것만 남음. 다 맞으면 그 스트라타젬을 들고 조준, 어느 것과도 안 맞으면 처음부터
  dir(d) {
    if (this.term) { this.termDir(d); return; }
    if (!this.menu) return;
    const seq = this.seq + d;
    const live = this.calls.map((c, i) => i).filter(i => this.calls[i].code.startsWith(seq));
    if (!live.length) { this.seq = ''; this.c.audio.empty?.(); this.ui.calls.classList.remove('bad'); void this.ui.calls.offsetWidth; this.ui.calls.classList.add('bad'); return; }
    this.seq = seq; this.c.audio.click?.(0, 2400 + seq.length * 180);
    const done = live.find(i => this.calls[i].code === seq);
    if (done == null) return;
    const C = this.calls[done];
    const wait = this.airWait(C);
    if (wait && !(this.cool[done] > wait)) { this.airBusy(wait); this.seq = ''; return; }
    if (this.cool[done] > 0) { this.c.hud.toast(`${C.name} 재사용 대기 ${Math.ceil(this.cool[done])}초`, 1.4); this.c.audio.empty?.(); this.seq = ''; return; }
    if (C.id === 'reinf' && !(this.tut ? this.tut.dead() : this.cs?.anyDead())) { this.c.hud.toast('쓰러진 동료가 없습니다', 1.4); this.c.audio.empty?.(); this.seq = ''; this.menu = false; document.body.classList.remove('pvTyping', 'pvMenu'); return; }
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
  // 신호기 던지기: 카메라 방향 + 살짝 위로, 속도 18
  throwVel() {
    const { camera, player } = this.c;
    const origin = camera.position.clone().add(V(0.18, -0.1, -0.5).applyQuaternion(camera.quaternion));
    const p = player.pitch + 9 * Math.PI / 180, sp = 18;
    const vel = V(-Math.sin(player.yaw) * Math.cos(p), Math.sin(p), -Math.cos(player.yaw) * Math.cos(p)).multiplyScalar(sp);
    vel.add(V(player.vel.x, 0, player.vel.z).multiplyScalar(0.5));
    return { origin, vel };
  }
  // 재사용 대기 시간: 기본 × 증강 × 작전 수정자 × 격납고 강화
  cdOf(C) { return C.cd * (this.cdMul || 1) * (this.modCd || 1) * (C.cat === 'air' ? this.airMul || 1 : 1) * (C.cat === 'vehicle' ? this.vcdMul || 1 : 1) * (C.id === 'reinf' ? 1 : cdMulOf(this.up, C.cat)); }
  // 공중 지원 공용 잠금 (분대 전체): 누구든 하나를 부르면 진행되는 동안(신호기를 던진 때 ~ 마지막 폭탄)과 끝난 뒤 AIR_AFTER 초는
  //   모두가 다른 공중 지원을 못 부름 → 남은 초 (부를 수 있으면 0). airHold: 동료 신호기가 날아가는 중 {자리: 남은 초} — 떨어지면('ci') airT 로 넘어감
  airWait(C) {
    if (C.cat !== 'air') return 0;
    return Math.max(this.airT || 0, this.thrown.some(T => this.calls[T.i].cat === 'air') ? AIR_AFTER : 0, ...Object.values(this.airHold));
  }
  airBusy(wait) { this.c.hud.toast(`${this.airMine && !Object.keys(this.airHold).length ? '' : '동료의 '}공중 지원이 이미 진행 중 · ${Math.ceil(wait)}초 뒤에 다시`, 1.8); this.c.audio.empty?.(); }
  // 던지기 직전 확인: 그 사이 동료가 먼저 불렀으면 취소 (쿨타임은 안 씀)
  airDenied(i) {
    const w = this.airWait(this.calls[i]); if (!w) return false;
    this.airBusy(w); this.aimCall = -1; this.block = true; document.body.classList.remove('pvMenu'); return true;
  }
  // 동료가 공중 지원을 부름: 고르고 있던 것 · 날아가던 내 신호기는 취소하고 쿨타임을 돌려줌
  airYield() {
    let n = 0;
    if (this.aimCall >= 0 && this.calls[this.aimCall].cat === 'air') { this.aimCall = -1; this.block = true; document.body.classList.remove('pvMenu'); n++; }
    for (let k = this.thrown.length - 1; k >= 0; k--) { const T = this.thrown[k]; if (this.calls[T.i].cat !== 'air') continue; this.root.remove(T.m); this.thrown.splice(k, 1); this.cool[T.i] = 0; n++; }
    if (n) { this.c.hud.toast('동료가 먼저 공중 지원을 불러 내 요청은 취소됨 · 쿨타임은 돌지 않음', 2.6); this.c.audio.empty?.(); }
  }
  // 동료의 신호기 소식 (sec 0 = 땅에 못 닿아 무효). 거의 동시에 던졌으면 앞 번호 사람 것만 살림 — 양쪽 기기가 같은 답을 냄
  airHeld(from, sec) {
    if (!sec) { delete this.airHold[from]; return; }
    this.airHold[from] = sec;
    if (from < (this.cs?.slot | 0) || !this.thrown.some(T => this.calls[T.i].cat === 'air')) this.airYield();
  }
  // 부른 뒤 마지막 폭탄이 떨어질 때까지 (초)
  airSpan(C) { return C.delay + (C.gatling ? C.burst : C.strafe ? C.bombs * C.gap / 95 : (C.bombs - 1) * C.gap / 150 + ((C.jets || 1) - 1) * 0.35) + (C.cluster ? 0.8 : 0); }
  throwBeacon(i, origin, vel) {
    if (this.airDenied(i)) return;
    const C = this.calls[i];
    if (C.cat === 'air') this.tx({ k: 'al', h: AIR_AFTER });   // 떨어지기 전부터 분대 전체 잠금
    const m = new THREE.Group();
    cyl(m, 0.035, 0.035, 0.22, mat(0x2a2d30), 0, 0, 0);
    cyl(m, 0.02, 0.02, 0.05, glow(beamColor(C.cat)), 0, 0.13, 0);
    this.root.add(m); m.position.copy(origin);
    this.thrown.push({ i, p: origin.clone(), v: vel.clone(), m, t: 0 });
    this.cool[i] = this.cdOf(C); this.aimCall = -1; document.body.classList.remove('pvMenu');
    this.c.audio.throwWhoosh?.(); this.block = true;
  }
  // 날아가는 신호기: 바닥(위를 보는 면)에 닿으면 멈추고 발동, 벽에 맞으면 튕김
  updateThrown(dt) {
    const { physics, player } = this.c;
    for (let k = this.thrown.length - 1; k >= 0; k--) {
      const T = this.thrown[k]; T.t += dt;
      T.v.y -= 9.8 * dt;
      const step = T.v.clone().multiplyScalar(dt), len = step.length();
      const h = len > 1e-5 && physics.ray(T.p, step.clone().normalize(), len, player.collider, PLAYER_QUERY);
      if (h) {
        const n = V(h.normal.x, h.normal.y, h.normal.z), hp = V(h.point.x, h.point.y, h.point.z);
        if (n.y > 0.55 || T.v.length() < 2) { this.root.remove(T.m); this.thrown.splice(k, 1); this.callIn(T.i, hp); continue; }
        T.v.reflect(n).multiplyScalar(0.35); T.p.copy(hp).addScaledVector(n, 0.05);
      } else T.p.add(step);
      T.m.position.copy(T.p); T.m.rotation.x += dt * 9; T.m.rotation.z += dt * 5;
      if (T.t > 6) {   // 어딘가 끼었으면 그 아래 바닥에
        const g = physics.ray({ x: T.p.x, y: T.p.y + 0.5, z: T.p.z }, { x: 0, y: -1, z: 0 }, 60);
        this.root.remove(T.m); this.thrown.splice(k, 1);
        if (g) this.callIn(T.i, V(g.point.x, g.point.y, g.point.z)); else { this.cool[T.i] = 0; if (this.calls[T.i].cat === 'air') this.tx({ k: 'al', h: 0 }); }
      }
    }
  }
  // P: 발밑에 바로 호출
  callHere() {
    if (this.aimCall < 0 || this.c.player.dead || this.airDenied(this.aimCall)) return;
    const p = this.c.player.position(); p.y = this.c.player.feetY();
    this.c.weapons.ctx.grenades.hidePreview(); this.preview = false;
    this.callIn(this.aimCall, p);
  }
  callIn(i, pos) {
    const C = this.calls[i], { audio, comms } = this.c;
    this.cool[i] = this.cdOf(C); this.nCalls = (this.nCalls || 0) + 1; this.lastCall = C.id; this.aimCall = -1; document.body.classList.remove('pvMenu');
    if (C.cat === 'air') { this.airT = Math.max(this.airT, this.airSpan(C) + AIR_AFTER); this.airMine = true; }
    const { B, delay } = this.beacon(C, pos);
    // 멀티: 동료 화면에도 같은 신호기 · 전투기 · 폭탄 줄 · 포드 (같은 seed → 같은 폭탄 자리)
    const seed = (Math.random() * 2147483647) | 0, cam = this.c.camera.position;
    this.netN = (this.netN | 0) + 1;
    this.tx({ k: 'ci', id: C.id, p: [r2(pos.x), r2(pos.y), r2(pos.z)], f: [r2(cam.x), r2(cam.z)], sd: seed, n: this.netN, u: packUp(this.up) });
    const msg = C.mines ? `${C.name} 진입 ${delay}초. 지뢰 지대 표시 — 밟지 마.` : C.nuke ? `${C.name} 투하 ${delay}초! 반경 ${C.danger}m 밖으로 — 엎드려라!` : C.cat === 'air' ? `${C.name} 진입 ${delay}초. 위험 반경 ${C.danger}m, 엄폐하라.` : C.cat === 'vehicle' ? `${C.name} 공수 투하 요청 확인. 수송기 진입 중.` : `${C.name} 요청 확인. ${delay}초.`;
    audio.wristTap?.(); comms.triggerRadioComms(C.cat === 'air' ? '전투기 HAWK' : 'TF-09 HQ', msg, 2.4);
    if (C.cat === 'air') this.c.hud.toast(C.mines ? `⚠ ${C.name} — 지뢰는 나도 밟으면 터짐` : `⚠ ${C.name} — 위험 반경 ${C.danger}m · 나도 다침${C.nuke ? ' · Alt 다이브로 피해 감소' : ''}`, 2.8);
    if (C.id === 'reinf') {   // 증원: delay 초 뒤 쓰러진 동료가 신호기 자리로 강하
      this.events.push({ t: delay, fn: () => this.tut ? this.tut.reinf(pos) : this.tx({ k: 'reinf', p: [pos.x, pos.y, pos.z] }) });
      return;
    }
    if (C.cat === 'air') withSeed(seed, () => this.airRun(C, pos, delay));
    else if (C.cat === 'vehicle') { B.life = B.arrive = delay + 30; B.load = this.c.pveh?.call(C.veh, pos, delay); }   // 차가 땅에 닿을 때까지
    else this.podCall(C, pos, delay, cam, `${this.cs?.slot | 0}:${this.netN}`, false, this.up);
  }
  // 포드 호출: 부르자마자 포드와 안에 실을 물건을 만들고 그림(3인칭 · 1인칭)을 받기 시작 → POD_FALL 초 전에 하늘에 나타남
  podCall(C, pos, delay, from, nid, ghost, up) {
    const F = this.makePod(C.pack ? 'pack:' + C.pack : C.cat === 'weapon' ? 'weapon:' + C.weapon : C.id, pos.clone(), Math.atan2(from.x - pos.x, from.z - pos.z), nid, ghost, up);
    this.events.push({ t: delay - POD_FALL, fn: () => this.dropPod(F) });
  }
  // 신호기 + 하늘로 솟는 얇은 빛기둥(도착할 때까지) + 위험 반경 고리
  beacon(C, pos) {
    const col = beamColor(C.cat), b = beaconModel(col); b.g.remove(b.beam); b.g.position.copy(pos); this.root.add(b.g);
    const delay = C.delay ?? POD_DELAY, ray = callBeam(col); b.g.add(ray.g);
    const B = { ...b, ray, t: 0, arrive: delay, life: delay + (C.cat === 'air' ? 2.5 : 0.4) }; this.beacons.push(B);
    if (C.danger) {   // 위험 반경 표시 (바닥의 붉은 큰 고리)
      const dr = new THREE.Mesh(new THREE.RingGeometry(C.danger - 0.35, C.danger, 72), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      dr.rotation.x = -Math.PI / 2; dr.position.y = 0.08; b.g.add(dr);
    }
    return { B, delay };
  }
  // 동료가 부른 스트라타젬: 모양만 똑같이 (폭발 · 피해는 부른 사람이 계산해 알려 줌)
  //   포드에 달린 것(보급 상자 네 개 · 지원 무기)은 먼저 집은 사람 것 · 포탑은 모양 + 예광탄만 · 차량은 신호기만
  remoteCall(m) {
    const S = STRATAGEMS[m.id]; if (!S || !m.p) return;
    const u = unpackUp(m.u), C = tuneCall({ id: m.id, ...S }, u), pos = V(m.p[0], m.p[1], m.p[2]);
    if (C.cat === 'air') { delete this.airHold[m.from]; this.airT = Math.max(this.airT, this.airSpan(C) + AIR_AFTER); this.airMine = false; this.airYield(); }   // 분대 공용 잠금
    const { B, delay } = this.beacon(C, pos);
    if (C.cat === 'vehicle') { B.arrive = delay + 11; B.life = delay + 12; }
    if (C.danger && pos.distanceTo(this.c.camera.position) < C.danger + 25) this.c.hud.toast(`⚠ 동료의 ${C.name} — 위험 반경 ${C.danger}m`, 2.6);
    if (C.cat === 'air') withSeed(m.sd | 0, () => this.airRun(C, pos, delay, m.f ? V(m.f[0], pos.y, m.f[1]) : null, true));
    else if (C.cat !== 'vehicle' && C.id !== 'reinf') this.podCall(C, pos, delay, m.f ? V(m.f[0], pos.y, m.f[1]) : pos, `${m.from | 0}:${m.n | 0}`, true, u);
  }
  // 동료의 폭발 소식: 지뢰가 터졌으면 내 쪽 같은 지뢰도 치움
  netBoom(type, p) {
    if (type !== 'apmine' || !this.mines?.length) return;
    for (let i = this.mines.length - 1; i >= 0; i--) { const M = this.mines[i]; if (Math.hypot(M.p.x - p.x, M.p.z - p.z) < 1.0 && Math.abs(M.p.y + 0.15 - p.y) < 1.2) { this.root.remove(M.g); this.mines.splice(i, 1); } }
  }
  // 공중 지원: 플레이어 → 조준점 방향으로 전투기가 낮게 쓸고 지나가며 폭탄을 줄지어 떨굼
  //   첫 폭탄이 delay 초에 터지고, 나머지는 전투기 속도에 맞춰 차례로. 폭탄은 1.2초 동안 비스듬히 떨어짐
  airRun(C, pos, delay, from = null, ghost = false) {
    const { camera, physics, audio } = this.c, F0 = from || camera.position;
    let dx = pos.x - F0.x, dz = pos.z - F0.z; const l = Math.hypot(dx, dz);
    if (l < 1) { const a = rnd(0, 6.28); dx = Math.cos(a); dz = Math.sin(a); } else { dx /= l; dz /= l; }
    const dir = V(dx, 0, dz), side = V(-dz, 0, dx), SPD = 150, ALT = 48, FALL = 1.2, n = C.bombs, gap = C.gap;
    if (C.strafe) { this.gunRun(C, pos, delay, dir, side, ghost); return; }
    if (C.gatling) { this.gatRun(C, pos, delay, dir, side, ghost); return; }
    if (C.cluster) { this.clusterRun(C, pos, delay, dir, side, ghost); return; }
    const jets = C.jets || 1;
    for (let j = 0; j < jets; j++) {
      const lat = jets > 1 ? (j - (jets - 1) / 2) * (C.mines ? 9 : C.lane || 12) : 0;
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * gap, q = pos.clone().addScaledVector(dir, o).addScaledVector(side, lat + (C.mines ? rnd(-5, 5) : rnd(-1, 1)));
        const g = physics.ray({ x: q.x, y: q.y + 20, z: q.z }, { x: 0, y: -1, z: 0 }, 40); if (g) q.y = g.point.y;
        const tImpact = delay + (o + (n - 1) / 2 * gap) / SPD + j * 0.35;
        this.events.push({ t: tImpact - FALL, fn: () => this.flyers.push({ kind: 'bomb', g: (() => { const b = bombModel(C.napalm || C.flash); if (C.mines) b.scale.setScalar(0.3); if (C.nuke) b.scale.setScalar(1.6); this.root.add(b); return b; })(), from: q.clone().addScaledVector(dir, -SPD * FALL * 0.45).setY(q.y + ALT), to: q, t: 0, dur: FALL,
          fn: () => this.airHit(C, q, ghost) }) });
      }
      // 전투기: 조준점 위를 지나는 시각 = 가운데 폭탄을 놓는 시각
      const tOver = delay - FALL + (n - 1) / 2 * gap / SPD + j * 0.35 + FALL * 0.45 * 0;
      const c0 = pos.clone().addScaledVector(side, lat).setY(pos.y + ALT + 6);
      this.jetFly(c0, dir, tOver);
    }
    this.events.push({ t: Math.max(0, delay - FALL - 1.6), fn: () => audio.jet?.() });
  }
  // 전투기 한 대: at 초에 조준점 위를 지나감
  jetPass(pos, dir, at, alt = 54) { this.jetFly(pos.clone().setY(pos.y + alt), dir, at); }
  //   4초 앞에서 날아오고, 도착까지 4초가 안 남았으면 그만큼 가까운 데서 시작 → 폭탄이 떨어지는 때와 전투기가 맞음
  jetFly(c0, dir, at, SPD = 150) {
    this.events.push({ t: Math.max(0, at - 4), fn: () => { const J = jetModel(); this.root.add(J.g); this.flyers.push({ kind: 'jet', g: J.g, burn: J.burn, from: c0.clone().addScaledVector(dir, -SPD * 4), to: c0.clone().addScaledVector(dir, SPD * 4), t: Math.max(0, 4 - at), dur: 8, dir: dir.clone() }); } });
  }
  groundAt(q) { const g = this.c.physics.ray({ x: q.x, y: q.y + 20, z: q.z }, { x: 0, y: -1, z: 0 }, 40); if (g) q.y = g.point.y; return q; }
  // 공중 기총 소사: 나 → 조준점 방향으로 두 줄의 기관포탄이 땅을 훑고 지나감 (탄 하나하나가 작은 폭발 · 중장갑 관통)
  gunRun(C, pos, delay, dir, side, ghost) {
    const { effects, audio, camera } = this.c, n = C.bombs, SW = 95, LEAD = 62;   // SW: 탄착이 훑는 속도(m/s) · LEAD: 전투기보다 앞에 떨어짐
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * C.gap, q = this.groundAt(pos.clone().addScaledVector(dir, o + rnd(-0.5, 0.5)).addScaledVector(side, (i % 2 ? 1 : -1) * 0.9 + rnd(-0.35, 0.35)));
      this.events.push({ t: delay + (i * C.gap) / SW, fn: () => {
        const src = q.clone().addScaledVector(dir, -LEAD).setY(q.y + 44); effects.tracer(src, q, false, 3);
        if (!ghost) this.c.explode(C.blast, q.clone().setY(q.y + 0.1), { mul: 1 + val(this.up, 'boom') });
        this.pop(q, 1.1);
        if (i % 2 === 0) audio.enemyShot?.(Math.max(12, q.distanceTo(camera.position)), 0, 'mg');
      } });
    }
    this.jetPass(pos, dir, delay + (n * C.gap) / SW / 2 + 0.35, 46);
    this.events.push({ t: Math.max(0, delay - 2.4), fn: () => audio.jet?.() });
  }
  // 공중 개틀링 집중 타격: 공격기가 천천히(44m/s) 날아오며 burst 초 동안 좁은 한 줄을 촘촘히 두들김 — 탄 줄기는 기수에서 나옴
  gatRun(C, pos, delay, dir, side, ghost) {
    const { effects, audio, camera } = this.c, n = C.bombs, SPD = 44, ALT = 40, HALF = 7, over = delay + C.burst + 1.1, L = (n - 1) * C.gap;   // over: 조준점 위를 지나는 때
    let plane = null;
    this.events.push({ t: Math.max(0, over - HALF), fn: () => { const J = jetModel(), c0 = pos.clone().setY(pos.y + ALT); this.root.add(J.g); plane = J.g;
      this.flyers.push({ kind: 'jet', slow: true, g: J.g, burn: J.burn, from: c0.clone().addScaledVector(dir, -SPD * HALF), to: c0.clone().addScaledVector(dir, SPD * HALF), t: Math.max(0, HALF - over), dur: HALF * 2, dir: dir.clone() }); } });
    for (let i = 0; i < n; i++) {
      const q = this.groundAt(pos.clone().addScaledVector(dir, i * C.gap - L / 2 + rnd(-0.5, 0.5)).addScaledVector(side, rnd(-0.75, 0.75)));
      this.events.push({ t: delay + (i / (n - 1)) * C.burst, fn: () => {
        const src = plane ? plane.position.clone().addScaledVector(dir, 6).setY(plane.position.y - 1) : q.clone().addScaledVector(dir, -90).setY(q.y + ALT);
        effects.tracer(src, q, true, 3.4);
        effects.emit(src, { life: 0.07, size: [1.6, 3.4], tex: 'flash', additive: true, color: 0xffd08a });
        if (!ghost) this.c.explode(C.blast, q.clone().setY(q.y + 0.1), { mul: 1 + val(this.up, 'boom') });
        this.pop(q, 1.25, i % 3 === 0);
        effects.shake = Math.max(effects.shake, Math.max(0, 0.5 - q.distanceTo(camera.position) / 70));
        if (i % 2 === 0) audio.gatling?.(Math.max(10, q.distanceTo(camera.position)));
      } });
    }
    // 탄 줄기: 피해는 위의 탄착이 맡고, 사이사이는 모양만 촘촘히 (줄기가 끊기지 않게)
    for (let i = 0, m = n * 3; i < m; i++) this.events.push({ t: delay + (i / m) * C.burst, fn: () => {
      if (!plane) return; const o = (i / m) * L - L / 2, src = plane.position.clone().addScaledVector(dir, 6).setY(plane.position.y - 1), q = pos.clone().addScaledVector(dir, o + rnd(-1.4, 1.4)).addScaledVector(side, rnd(-1.6, 1.6));
      effects.tracer(src, q, i % 2 === 0, 3.4); if (i % 3 === 0) effects.boom.add(1, q, { v: [rnd(-6, 6), rnd(6, 15), rnd(-6, 6)], drag: 1, life: 0.6, s: [0.06, 0.02], grav: 12, c: 0xffb050 });
    } });
    this.events.push({ t: Math.max(0, delay - 1.6), fn: () => audio.jet?.() });
  }
  // 공중 집속탄 폭격: 전투기가 큰 통 몇 개를 떨구고, 통이 공중에서 열려 자탄이 넓게 퍼짐
  clusterRun(C, pos, delay, dir, side, ghost) {
    const { effects, audio } = this.c, n = C.bombs, per = C.per, OPEN = 17, SPD = 150;
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * C.gap, at = this.groundAt(pos.clone().addScaledVector(dir, o)), open = at.clone().setY(at.y + OPEN), tO = delay - 0.75 + (i * C.gap) / SPD;
      this.events.push({ t: Math.max(0, tO - 0.9), fn: () => { const b = bombModel(false); b.scale.setScalar(1.15); this.root.add(b); this.flyers.push({ kind: 'bomb', g: b, from: open.clone().addScaledVector(dir, -48).setY(open.y + 30), to: open, t: 0, dur: 0.9, fn: () => { effects.emit(open, { life: 0.12, size: [2, 5], tex: 'flash', additive: true, color: 0xffe0b0 }); for (let k = 0; k < 4; k++) effects.emit(open, { vel: [rnd(-6, 6), rnd(-2, 2), rnd(-6, 6)], life: 1.2, size: [0.8, 3], tex: 'smoke', color: 0x9a9690, opacity: 0.4, drag: 2 }); audio.enemyShot?.(open.distanceTo(this.c.camera.position), 0, 'launcher'); } }); } });
      for (let k = 0; k < per; k++) {
        const a = (k / per) * 6.283 + rnd(-0.3, 0.3), r = C.spread * Math.sqrt(rnd(0.04, 1)), q = this.groundAt(at.clone().add(V(Math.cos(a) * r, 0, Math.sin(a) * r)));
        this.events.push({ t: tO, fn: () => { const b = bombModel(false); b.scale.setScalar(0.2); this.root.add(b); this.flyers.push({ kind: 'bomb', g: b, from: open.clone(), to: q, t: 0, dur: 0.75 + (k % 5) * 0.09, fn: () => { if (!ghost) this.c.explode(C.blast, q.clone().setY(q.y + 0.1), { mul: 1 + val(this.up, 'boom') }); this.pop(q, 1.9, true); } }); } });
      }
    }
    this.jetPass(pos, dir, delay - 1.35 + ((n - 1) * C.gap) / SPD / 2);
    this.events.push({ t: Math.max(0, delay - 3), fn: () => audio.jet?.() });
  }
// 작은 폭발의 겉모습 (기관포탄 · 자탄): 번쩍 + 솟는 흙기둥 (fire: 불덩이도)
  pop(q, k = 1, fire = false) { this.c.effects.boom.small(q, k * 0.9, { fire }); }
  airHit(C, q, ghost = false) {
    const { effects, camera, weapons, soldiers } = this.c;
    if (C.mines) { this.layMine(q, ghost); return; }   // 대인 지뢰: 떨어진 자리에 박힘
    if (!ghost) this.c.explode(C.blast, q, { mul: 1 + val(this.up, 'boom') });   // 동료 폭탄: 폭발은 부른 사람이 알려 줌 (여기선 불기둥 · 연기만)
    if (C.nuke || C.wp) return;   // 전술핵 · 백린탄 연출은 main.js explode 쪽
    if (C.flash) {   // 소이탄: 한 번에 스물네 발이라 하나하나는 가볍게 — 번쩍 + 부풀어 오르는 불덩이 + 검은 연기 한 줄기
      effects.boom.fireball(q, 2.3);
      effects.shake = Math.max(effects.shake, Math.max(0.2, 1.2 - q.distanceTo(camera.position) / 50));
      return;
    }
    // 공중 폭탄: 건물 높이만 한 불덩이 + 솟는 검은 연기 기둥 (멀리서도 보이게)
    effects.boom.bomb(q, C.blast === 'airbomb' ? 1.15 : 0.95, !!C.napalm);
    effects.shake = Math.max(effects.shake, Math.max(0.25, 1.4 - q.distanceTo(camera.position) / 45));
    if (C.napalm) {
      weapons.fire.patch(q.clone(), 4.6, 14, 'napalm', ghost);
      if (!ghost) for (const d of soldiers.targets) if (d.alive && d.root.visible && d.root.position.distanceTo(q) < 6.5) weapons.fire.ignite(d, 7);
    }
  }
  updateFlyers(dt) {
    const { effects, camera } = this.c;
    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const F = this.flyers[i]; F.t += dt; const k = Math.min(1, F.t / F.dur);
      if (F.kind === 'jet') {
        F.g.position.lerpVectors(F.from, F.to, k); F.g.lookAt(F.g.position.clone().add(F.dir));
        F.g.rotation.z += Math.sin(F.t * 1.3) * 0.05;
        if (F.slow) { const a = F.t / F.dur; F.g.rotateX(a < 0.5 ? 0.16 * Math.min(1, (0.5 - a) * 12) : -0.22 * Math.min(1, (a - 0.5) * 5)); F.g.position.y += a > 0.5 ? (a - 0.5) ** 2 * 90 : 0; }   // 쏘는 동안 기수를 숙이고, 지나가면 치솟음
        F.burn.scale.set(1, 1, 2.2 + rand01() * 0.8);
        if (rand01() < 0.6) effects.emit(F.g.position.clone().addScaledVector(F.dir, -8), { vel: [0, 0, 0], life: 0.5, size: [0.8, 2.5], tex: 'smoke', color: 0x9a9690, opacity: 0.25 });
      } else {
        const x = F.from.x + (F.to.x - F.from.x) * k, z = F.from.z + (F.to.z - F.from.z) * k, y = F.from.y + (F.to.y - F.from.y) * (k * 0.35 + k * k * 0.65);
        const p0 = F.g.position.clone(); F.g.position.set(x, y, z);
        if (F.t > dt) F.g.lookAt(F.g.position.clone().add(F.g.position.clone().sub(p0)));
      }
      if (k >= 1) { this.root.remove(F.g); this.flyers.splice(i, 1); F.fn?.(); }
    }
    void camera;
  }
  dropItem(it) {
    it.enabled = false; const k = this.items.indexOf(it); if (k >= 0) this.items.splice(k, 1);
    const j = this.c.level.interactables.indexOf(it); if (j >= 0) this.c.level.interactables.splice(j, 1);
    it.pve?.mesh?.removeFromParent();
  }
  // 지원 무기 줍는 자리 (포드에서 나온 것 / 쓰러진 자리에 떨어진 것)
  weaponPickup(key, p, ammo = null, dropped = false, nid = null) {
    const W = WEAPONS[key], T = { kind: 'weapon', weapon: key, ammo };
    const it = { type: 'pve', id: 'pv_w' + rand01(), pos: p.clone().add(V(0, 0.5, 0)), label: `${W.name} 줍기`, enabled: true, pve: T, wkey: key, nid };
    this.c.level.interactables.push(it); this.items.push(it);
    // 바닥에 놓인 무기 상자 (작은 표시)
    const g = new THREE.Group(); g.position.copy(p); g.rotation.y = key.length * 1.3 + p.x;
    box(g, 0.9, 0.1, 0.34, mat(0x3d4330), 0, 0.05, 0);
    box(g, 0.92, 0.03, 0.04, glow(0x47a8ff), 0, 0.08, 0.17);
    this.root.add(g); T.mesh = g;
    gunMesh(key).then((m) => { m.rotation.set(0, Math.PI / 2, 0); const h = new THREE.Group(); h.add(m); h.rotation.x = -Math.PI / 2 + 0.12; h.position.set(0, 0.15, 0.02); g.add(h); }).catch(() => {});   // 옆으로 뉘어 둔 실제 총
    if (dropped) this.c.hud.toast(`${W.name}을(를) 떨어뜨림 · 그 자리에서 다시 주울 수 있음`, 2.4);
  }
  // 바닥에 놓인 배낭 (쓰러졌거나 바꿔 멨을 때)
  packPickup(key, p, fuel = null) {
    const P = PACKS[key], it = { type: 'pve', id: 'pv_k' + rand01(), pos: p.clone().add(V(0, 0.4, 0)), label: `${P.name} 메기`, enabled: true, pve: { kind: 'pack', pack: key, fuel } };
    this.c.level.interactables.push(it); this.items.push(it);
    const g = new THREE.Group(), m = packMesh(key, fuel); g.position.copy(p); g.rotation.y = p.x * 2.1; m.position.y = 0.28; g.add(m); box(g, 0.5, 0.02, 0.05, glow(0x47a8ff), 0, 0.02, 0.24);
    this.root.add(g); it.pve.mesh = g;
  }
  streak(q) { const { effects } = this.c; for (let k = 0; k < 6; k++) effects.emit(q.clone().setY(q.y + 6 + k * 5), { vel: [0, -60, 0], life: 0.2, size: [0.5, 0.3], tex: 'spark', additive: true, color: 0xffc070 }); }
  // 포드 하나 준비: 거치대 양면에 물건을 걸어 둠 (dropPod.js). up: 부른 사람의 격납고 강화
  makePod(kind, pos, yaw, nid, ghost, up) {
    const F = { kind, pos, nid, ghost, up, items: [], ready: false, t: 0 }, wait = [], { weapons } = this.c;
    if (SENTRY[kind]) { F.tur = turretModel(kind === 'rsentry', kind === 'gsentry'); F.P = new DropPod({ yaw, sentry: F.tur.g }); }
    else if (STRATAGEMS[kind]?.post) { F.post = postModel(); F.post.g.rotation.y = Math.PI; F.P = new DropPod({ yaw, sentry: F.post.g, grow: true }); wait.push(F.post.ready); }   // 거치포: 부른 사람 반대쪽을 봄
    else {
      F.P = new DropPod({ yaw });
      const hang = (side, y, obj, pve, label, id, wkey) => { const h = F.P.mount(side, y, obj); F.items.push({ type: 'pve', id: 'pv_pod' + id, side, y, label, enabled: false, nid: id, wkey, pod: F, pve: { ...pve, mesh: h } }); if (obj.userData.ready) wait.push(obj.userData.ready); };
      if (kind === 'supply') for (let i = 0; i < 4; i++) hang(i >> 1, i % 2 ? 0.5 : 1.16, supplyCase(), { kind: 'supply', plus: val(up, 'mag', 'uses') }, '보급 상자 챙기기', `${nid}s${i}`);
      else if (kind.startsWith('pack:')) { const k = kind.slice(5); hang(0, 0.95, rackPack(k), { kind: 'pack', pack: k, fuel: null }, `${PACKS[k].name} 메기`, nid + 'p'); }
      else {
        const key = kind.slice(7), W = WEAPONS[key], ex = extraReserve(W, val(up, 'mag')), ammo = ex ? { mag: W.mag, reserve: W.reserve + ex } : null;
        for (let i = 0; i < (W.disposable && W.mag === 1 ? 2 : 1); i++) hang(i, 0.85, rackGun(key), { kind: 'weapon', weapon: key, ammo }, `${W.name} 꺼내기`, nid + (i ? 'b' : ''), key);   // 하나면 한쪽 면에만 · 일회용은 양면에 하나씩
        if (W.pack) hang(1, 0.95, rackPack(W.pack), { kind: 'pack', pack: W.pack, fuel: null }, `${PACKS[W.pack].name} 메기`, nid + 'p');   // 반대쪽 면에 배낭
        wait.push(weapons.models[key]?.dress?.());   // 집었을 때 바로 보이게 1인칭 모델도 미리
      }
    }
    Promise.allSettled(wait).then(() => { F.ready = true; });
    return F;
  }
  dropPod(F) {
    this.root.add(F.P.g); F.t = 0; F.P.fallTo(F.pos, 0); this.falling.push(F); this.c.audio.whistle?.(POD_FALL);
  }
  podLanded(F) {
    const { explode, effects, camera, player } = this.c, p = F.pos;
    if (!F.ghost) explode('pod', p.clone());   // 동료 포드: 착지 충격은 부른 사람이 알려 줌
    F.P.land(p); this.pods.push(F);
    for (let k = 0; k < 20; k++) { const a = k / 20 * 6.28; effects.emit(p.clone().setY(p.y + 0.2), { vel: [Math.cos(a) * rnd(4, 9), rnd(0.6, 2.4), Math.sin(a) * rnd(4, 9)], life: rnd(0.9, 1.8), size: [0.8, 3.2], tex: 'dust', color: 0x7d7566, opacity: 0.5, drag: 2.2 }); }
    effects.shake = Math.max(effects.shake, Math.max(0, 0.8 - camera.position.distanceTo(p) / 40));
    while (this.pods.length > 8) { const i = Math.max(0, this.pods.findIndex(q => !q.items.some(it => it.enabled) && q.P.state === 'open' && !(q.post && this.c.pveh?.list.some(v => v.m === q.post)))); this.dropPodOut(this.pods.splice(i, 1)[0]); }   // 오래된 빈 포드부터 치움
    void player;
  }
  dropPodOut(F) { for (const it of F.items) if (it.enabled) this.dropItem(it); F.P.g.removeFromParent(); if (F.col) this.c.physics.world.removeCollider(F.col, false); F.col = null; }
  // 박힌 포드: 솟음 → 벽 열림 → 물건을 집을 수 있음 · 포탑은 떼어 내 작동
  updatePods(dt) {
    const { audio, effects, camera, level, physics, comms } = this.c;
    for (const F of this.pods) {
      const d = () => F.pos.distanceTo(camera.position), puff = (n, y, v) => { for (let k = 0; k < n; k++) { const a = rnd(0, 6.28); effects.emit(F.pos.clone().add(V(Math.cos(a) * 0.7, y, Math.sin(a) * 0.7)), { vel: [Math.cos(a) * v, rnd(0.4, 1.4), Math.sin(a) * v], life: rnd(0.6, 1.2), size: [0.35, 1.5], tex: 'smoke', color: 0xb9b6ae, opacity: 0.4, drag: 2 }); } };
      F.P.update(dt, {
        pop: () => { audio.podPop?.(d()); puff(12, 0.2, 2.4); },
        open: () => { audio.podOpen?.(d()); puff(8, 0.6, 1.6); },
        done: () => {
          if (F.tur) {
            const Q = SENTRY[F.kind], ks = 1 + val(F.up, 'sen'); this.root.attach(F.tur.g);
            this.turrets.push({ ...F.tur, t: 0.6, life: Q.life * ks, ammo: Math.round(Q.ammo * ks), fireT: 0.8, target: null, scanT: 0, rocket: F.kind === 'rsentry', Q, ghost: F.ghost });
            return;
          }
          if (F.post) {   // 거치포: 사람이 붙어 쏘는 자리 (playerVehicles.js 의 고정 탈것)
            this.root.attach(F.post.g); const m = F.post; m.g.scale.setScalar(1); this.c.pveh?.addPost(F.kind, m, F.P.yaw + Math.PI, { nid: F.nid, ghost: F.ghost, k: 1 + val(F.up, 'sen') });
            if (!F.ghost) comms.triggerRadioComms('TF-09 HQ', '거치포 설치 완료. 방패 뒤로 가서 잡아.', 2.4);
            return;
          }
          F.col = physics.addStaticBox(F.pos.x, F.pos.y + 1.05, F.pos.z, 0.6, 1.05, 0.34, F.P.yaw);
          for (const it of F.items) {
            if (this.taken.has(it.nid)) { it.pve.mesh.removeFromParent(); continue; }   // 동료가 먼저 집음
            const s = it.side ? -1 : 1; it.pos = F.P.itemPos(it.side, it.y); it.face = [Math.sin(F.P.yaw) * s, Math.cos(F.P.yaw) * s]; it.enabled = true; level.interactables.push(it); this.items.push(it);
          }
          if (!F.ghost) comms.triggerRadioComms('TF-09 HQ', F.kind === 'supply' ? '보급품 도착. 상자는 네 개다.' : `${F.kind.startsWith('pack:') ? PACKS[F.kind.slice(5)].name : WEAPONS[F.kind.slice(7)].name} 도착. 포드에서 꺼내.`, 2);
        },
      }, F.ready);
    }
  }
  // 대인 지뢰 하나 놓기: 바닥에 박힘 · 1.5초 뒤 작동 · 4분 뒤 저절로 꺼짐
  layMine(q, ghost = false) {
    const { physics } = this.c;
    const h = physics.ray({ x: q.x, y: q.y + 3, z: q.z }, { x: 0, y: -1, z: 0 }, 8);
    const p = h ? V(h.point.x, h.point.y, h.point.z) : q.clone();
    if (this.mines.some(m => m.p.distanceTo(p) < 1.2)) return;
    const g = mineModel(); g.position.copy(p); g.rotation.y = rnd(0, 6.28); this.root.add(g);
    this.mines.push({ p, g, t: -1.5 - rand01() * 0.5, life: 240, ghost });   // ghost: 동료 지뢰 (내가 밟을 때만 터짐 · 적이 밟는 건 동료 기기가 계산)
    while (this.mines.length > 90) { const M = this.mines.shift(); this.root.remove(M.g); }
    this.c.effects.emit(p.clone().setY(p.y + 0.2), { vel: [0, 1, 0], life: 0.8, size: [0.3, 1.2], tex: 'dust', color: 0x8d8576, opacity: 0.5, drag: 2 });
  }
  // 지뢰: 적이 밟거나(큰 적은 몸 둘레) 차량이 지나가거나 내가 밟으면 터짐
  updateMines(dt) {
    if (!this.mines.length) return;
    const { soldiers, player } = this.c;
    const foes = soldiers.targets.filter(d => d.alive && d.root.visible);
    const vs = (this.c.vehicles?.list || []).filter(v => !v.dead);
    const pp = player.position(), pf = player.feetY();
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const M = this.mines[i]; M.t += dt;
      M.g.children[1].material.emissiveIntensity = M.t < 0 ? 0 : (Math.sin(this.t * 4 + i) > 0.6 ? 3 : 0.3);
      let boom = false;
      if (M.t > M.life) { this.root.remove(M.g); this.mines.splice(i, 1); continue; }
      if (M.t > 0 && !M.ghost) boom = foes.some(d => Math.hypot(d.root.position.x - M.p.x, d.root.position.z - M.p.z) < 0.9 + (d.D?.r || 0) * 0.5 && Math.abs(d.root.position.y - M.p.y) < 2)
        || vs.some(v => Math.hypot(v.pos.x - M.p.x, v.pos.z - M.p.z) < 3.2)
        || (!player.dead && !player.hold && Math.hypot(pp.x - M.p.x, pp.z - M.p.z) < 0.75 && Math.abs(pf - M.p.y) < 0.6);
      else if (M.t > 0) boom = !player.dead && !player.hold && Math.hypot(pp.x - M.p.x, pp.z - M.p.z) < 0.75 && Math.abs(pf - M.p.y) < 0.6;
      if (!boom) continue;
      this.root.remove(M.g); this.mines.splice(i, 1);
      this.c.explode('apmine', M.p.clone().setY(M.p.y + 0.15));
    }
  }
  updateTurrets(dt) {
    const { soldiers, effects, audio, camera, physics, player, stats, hud } = this.c;
    const tmp = V(), muzzle = V();
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const T = this.turrets[i]; T.t += dt;
      T.g.scale.setScalar(Math.min(1, T.t / 0.6));
      if (T.t > T.life || T.ammo <= 0) { effects.explosion(T.g.position.clone().setY(T.g.position.y + 0.8), false); audio.explosion(T.g.position.distanceTo(camera.position), false); this.root.remove(T.g); this.turrets.splice(i, 1); continue; }
      T.pitch.updateWorldMatrix(true, false); if (T.mz) muzzle.copy(T.mz); else muzzle.set(0, 0.03, -1.15); T.pitch.localToWorld(muzzle);
      T.scanT -= dt;
      if (T.scanT <= 0) {   // 가장 가까운, 보이는 적
        T.scanT = 0.3; T.target = null; let bd = T.Q.range;
        for (const d of soldiers.targets) {
          if (!d.alive || !d.root.visible) continue;
          const c = d.chest(tmp), dist = c.distanceTo(muzzle); if (dist > bd) continue;
          const dir = c.clone().sub(muzzle).normalize();
          if (physics.ray(muzzle, dir, Math.max(0, dist - 0.6), player.collider, PLAYER_QUERY)) continue;
          bd = dist; T.target = d;
        }
      }
      const d = T.target;
      if (T.Q.spin) {   // 개틀링: 표적이 보이면 총열이 돌기 시작 → 다 돌면 발사
        T.spinV = Math.max(0, Math.min(1, (T.spinV || 0) + (d?.alive ? dt / T.Q.spin : -dt / 1.5))); if (T.spin) T.spin.rotation.z += dt * T.spinV * T.spinV * 46;
      }
      if (!d || !d.alive) { T.head.rotation.y += dt * 0.6; continue; }
      const c = d.chest(tmp), to = c.clone().sub(T.head.getWorldPosition(V()));
      const want = Math.atan2(-to.x, -to.z); let dy = want - T.head.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      T.head.rotation.y += dy * Math.min(1, dt * 8);
      T.pitch.rotation.x = Math.atan2(to.y, Math.hypot(to.x, to.z));
      T.fireT -= dt;
      if (T.rocket) {   // 로켓 포탑: 2초마다 로켓 한 발 (가장 가까운 적)
        if (T.fireT <= 0 && Math.abs(dy) < 0.1) {
          T.fireT = T.Q.every; T.ammo--;
          if (T.ghost) continue;   // 동료 로켓 포탑: 로켓은 부른 사람 쪽에서 날아옴 (여기선 돌기만)
          const dir = c.clone().sub(muzzle).normalize();
          this.c.launch?.('rocket', muzzle.clone(), dir.multiplyScalar(WEAPONS.rocket.proj.speed));
          effects.emit(muzzle, { life: 0.1, size: [0.5, 0.8], tex: 'flash', additive: true, color: 0xffd090 });
          for (let k = 0; k < 4; k++) effects.emit(muzzle.clone().addScaledVector(dir, -0.8), { vel: [-dir.x * 4 + rnd(-1, 1), rnd(0, 1), -dir.z * 4 + rnd(-1, 1)], life: 1.2, size: [0.3, 1.8], tex: 'smoke', color: 0xb8b4ac, opacity: 0.3, drag: 2 });
          audio.shot?.('rocket');
          soldiers.noise(muzzle, 40);
        }
        continue;
      }
      if (T.Q.spin && T.spinV < 1) { T.fireT = 0; continue; }
      T.fireT = Math.max(T.fireT, -0.06);   // 프레임이 느리면 두 발까지 몰아서
      while (T.fireT <= 0 && Math.abs(dy) < 0.15) {
        T.fireT += T.Q.every; T.shots = (T.shots || 0) + 1; if (!T.ghost) T.ammo--;
        const dir = c.clone().sub(muzzle).normalize().add(V(rnd(-0.02, 0.02), rnd(-0.02, 0.02), rnd(-0.02, 0.02))).normalize();
        const rc = new THREE.Raycaster(muzzle, dir, 0, 60);
        const hit = rc.intersectObjects(soldiers.hitAll, false).find(h => { const x = h.object.userData.dummy; return x.alive && x.root.visible; });
        let end = muzzle.clone().addScaledVector(dir, 60);
        if (hit && T.ghost) { effects.impact(hit.point, dir.clone().negate(), 'flesh'); end = hit.point; }   // 동료 포탑: 모양만
        else if (hit) {
          const x = hit.object.userData.dummy, zone = hit.object.userData.zone, info = { point: hit.point, dir, proxy: hit.object, force: 1.6 };
          info.stagger = 1; info.gun = T.Q.pen; const killed = x.hit(zone === 'head' ? T.Q.head : T.Q.dmg, info);
          if (killed) { stats.kills++; hud.kill(false, 'sentry'); }
          if (info.surf) effects.blood(info.surf, dir, info.exit, zone); else effects.impact(hit.point, dir.clone().negate(), 'flesh');
          end = hit.point;
        }
        effects.tracer(muzzle, end);
        effects.emit(muzzle, { life: 0.05, size: [0.25, 0.4], tex: 'flash', additive: true, color: 0xffd090 });
        const dist = muzzle.distanceTo(camera.position);
        if (!T.Q.spin || T.shots % 2) audio.enemyShot(dist + 6, 0, 'mg');
        if (!T.ghost) soldiers.noise(muzzle, 30);
      }
    }
  }

  // ───── 좀비 작전: 무리 관리 ─────
  //   목표마다 잠든 떼(가까이 가거나 총소리에 깨어남) + 시간이 갈수록 늘어나는 떠도는 떼, 헌터 무리, 브루저 · 차저, 후반에 기가 워커 한 마리
  zStart() {
    const Zs = this.c.zombies; Zs.load(); Zs.on = true;
    this.zt = { horde: 3, hunter: rnd(40, 60), high: rnd(16, 26), warrior: rnd(20, 32), dash: rnd(22, 36), bruiser: rnd(25, 35), charger: rnd(160, 210), nest: 0 };
    this.giga = null; this.nested = false; this.gigaSaid = {};
    // 기가: 손이 터지면 · 처음 던질 때 무전
    Zs.onGiga = (z, ev) => {
      const say = (k, t, d) => { if (!this.gigaSaid[k]) { this.gigaSaid[k] = 1; this.c.comms.triggerRadioComms('TF-09 HQ', t, d); } };
      if (ev === 'hand') say(z.lost[1] && z.lost[-1] ? 'hand2' : 'hand1', z.lost[1] && z.lost[-1] ? '두 손 다 날아갔다! 이제 핵을 못 가린다. 가슴을 집중 사격해!' : '손이 터져 나갔다! 남은 손도 날려 버리면 핵을 못 가린다.', 4);
      if (ev === 'throw') say('throw', '기가 워커가 잔해를 던진다! 떨어지는 그림자를 보고 옆으로 피해!', 4);
    };
  }
  zSpot(p, r) {   // p 둘레 r 안의 설 수 있는 자리
    for (let k = 0; k < 6; k++) { const a = rnd(0, 6.28), d = rnd(r * 0.4, r), q = this.okSpot(p.x + Math.cos(a) * d, p.y || 0, p.z + Math.sin(a) * d); if (q) return q; }
    return null;
  }
  yawTo(p) { const e = this.c.camera.position; return Math.atan2(e.x - p.x, e.z - p.z); }
  zHorde(n, from = null, opts = {}) {
    const Zs = this.c.zombies, kind = opts.kind || 'walker';
    if (!Zs.ready(kind) || this.guest || !this.has(kind)) return 0;   // 이 난이도에 안 나오는 종류는 부르지 않음
    const p0 = opts.at || this.pickSpot(opts.minD || 22, opts.maxD || 65, from); if (!p0) return 0;
    let k = 0;
    this.lastHordeAt = p0;
    for (let i = 0; i < n && Zs.alive() < this.zAlive + 16; i++) {
      const q = (ZBIG[kind] ? p0.clone() : this.zSpot(p0, 3.5) || p0.clone());
      const z = Zs.spawn(this.zMix(kind), q, this.yawTo(q) + rnd(-0.4, 0.4)); if (!z) break;
      z.dormant = !!opts.dormant; k++;
    }
    return k;
  }
  has(kind) { return this.D.kinds.has(kind); }
  // 워커 무리에 아머 워커를 조금 섞음 (난이도 2: 약 10% → 10: 약 24%)
  zMix(kind) { return kind === 'walker' && this.has('armor') && this.c.zombies.ready('armor') && Math.random() < 0.065 + this.D.n * 0.0175 ? 'armor' : kind; }
  highCap(heat) { return Math.round((LITE ? 5 : 8) * this.D.en) + (heat > 0.5 ? 1 : 0) + (heat > 0.9 ? 1 : 0); }
  midCap(heat) { return Math.round((LITE ? 3 : 5) * this.D.en) + (heat > 0.6 ? 1 : 0); }   // 워리어 · 대시: 종류마다 이만큼까지
  bruiserCap(heat) { return (LITE ? 3 : 5) + (heat > 0.4 ? 1 : 0) + (heat > 0.8 ? 1 : 0) + (this.D.t >= 4 ? 1 : 0) + (this.D.t >= 5 ? 2 : 0); }
  newCanister() { return canisterModel(); }
  wreckKeep() { return this.active && this.variant === 'zombie' ? this.boss.keep() : []; }   // 보스가 못 부수는 자리 (world/wreck.js)
  updateZombies(dt) {
    const Zs = this.c.zombies, { player, comms, camera } = this.c, T = this.zt, pp = player.position();
    if (!Zs.ready('walker') || this.guest) return;   // 멀티 참가자: 좀비는 방장이 만듦
    if (!this.nested) {   // 목표마다 잠든 떼 (모델이 준비되면 한 번)
      this.nested = true;
      for (const s of this.sites.concat(this.outposts || [])) {
        const c = V(s.at[0], s.at[1], s.at[2]);
        for (let i = 0; i < Math.round((LITE ? 9 : 15) * Math.min(1.45, this.D.en) * (s.outpost ? s.size * 0.45 : 1)); i++) { const q = this.zSpot(c, 16); if (q) { const z = Zs.spawn(this.zMix('walker'), q, rnd(0, 6.28)); if (z) z.dormant = true; } }
        for (let i = 0, n = !this.has('bruiser') ? 0 : 1 + (rand01() < 0.35 + this.D.t * 0.1 ? 1 : 0); i < n; i++) { const q = this.zSpot(c, 12); if (q) { const z = Zs.spawn('bruiser', q, rnd(0, 6.28)); if (z) z.dormant = true; } }
        if (rand01() < 0.6) { const q = this.zSpot(c, 10); if (q) { const z = Zs.spawn(this.has('hunter') && rand01() < 0.5 ? 'hunter' : 'walker', q, rnd(0, 6.28)); if (z) z.dormant = true; } }
        for (let i = 0, n = !this.has('high') ? 0 : (rand01() < 0.5 + this.D.t * 0.1 ? 1 : 0) + (rand01() < 0.5 ? 1 : 0); i < n; i++) { const q = this.zSpot(c, 14); if (q) { const z = Zs.spawn('high', q, rnd(0, 6.28)); if (z) z.dormant = true; } }   // 하이 워커
        for (const k of ['warrior', 'dash']) if (this.has(k) && Math.random() < 0.4 + this.D.t * 0.06) { const q = this.zSpot(c, 14), z = q && Zs.spawn(k, q, rnd(0, 6.28)); if (z) z.dormant = true; }
      }
      const bs = this.sites[Math.floor(rand01() * this.sites.length)], bq = bs && this.okSpot(bs.at[0] + rnd(-6, 6), 0, bs.at[2] + rnd(-6, 6));
      if (bq && this.has('bruiser')) { const z = Zs.spawn('bruiser', bq, rnd(0, 6.28)); if (z) z.dormant = true; }
    }
    if (!this.anyAlive()) return;
    if (this.calm.on) return;
    for (const k in T) T[k] -= dt;
    // 살아 있는 둥지: 가까이 오면 주기적으로 감염체를 토해 냄
    if (T.nest <= 0) {
      T.nest = rnd(14, 22);
      for (const s of this.sites) for (const N of s.targets) {
        if (N.kind !== 'nest' || N.dead || this.nearD(N.p.x, N.p.z) > 90) continue;
        for (let i = 0, n = Math.round(rnd(2, 4)); i < n && Zs.alive() < this.zAlive + 10; i++) { const q = this.zSpot(N.p, 6); if (q) Zs.spawn(this.has('hunter') && rand01() < 0.2 ? 'hunter' : 'walker', q, this.yawTo(q)); }
      }
    }
    const done = this.sites.filter(s => s.done).length, heat = Math.min(1, this.t / 480) + done * 0.15 + (this.phase === 'exfil' ? 0.3 : 0) + (this.surge ? 0.25 : 0);
    const awake = Zs.list.filter(z => z.alive && !z.dormant).length;
    // 떠도는 떼: 점점 많이
    if (T.horde <= 0) {
      T.horde = rnd(2, 4) * (1.2 - heat * 0.5) / this.D.en / (this.patrolMul || 1) / this.outpostK();
      const base = LITE ? 18 : 28, want = Math.round((base + heat * (Z_ALIVE - base)) * this.D.en);
      if (awake < want) {
        const n = this.zHorde(Math.min(want - awake, Math.round(rnd(5, 9 + heat * 6))), null, { minD: 28, maxD: 70 });
        // 무리에 브루저가 섞여 옴
        if (n && rand01() < 0.5 + heat * 0.25 && Zs.alive('high') < this.highCap(heat)) this.zHorde(rand01() < 0.3 + heat * 0.3 ? 2 : 1, null, { kind: 'high', at: this.lastHordeAt });   // 무리에 하이 워커
        if (n && rand01() < 0.35 + heat * 0.2 && Zs.alive('bruiser') < this.bruiserCap(heat)) this.zHorde(this.D.t >= 3 && rand01() < 0.3 ? 2 : 1, null, { kind: 'bruiser', at: this.lastHordeAt });
      }
    }
    if (T.hunter <= 0) { T.hunter = rnd(35, 55) * (1.2 - heat * 0.5); if (this.t > 40 && Zs.alive('hunter') < Math.round((LITE ? 4 : 6) * this.D.en)) { const n = this.zHorde(2 + (rand01() < heat ? 1 : 0), null, { kind: 'hunter', minD: 30, maxD: 70 }); if (n) comms.triggerRadioComms('TF-09 HQ', '빠른 놈들이 온다. 낮게 달려 오는 것들 조심해.', 3); } }
    if (T.high <= 0) { T.high = rnd(17, 27) * (1.2 - heat * 0.4); if (this.t > 18 && Zs.alive('high') < this.highCap(heat)) this.zHorde(Math.round(rnd(1, 2 + heat * 2)), null, { kind: 'high', minD: 30, maxD: 70 }); }
    for (const k of ['warrior', 'dash']) if (T[k] <= 0) { T[k] = rnd(22, 36) * (1.2 - heat * 0.4); if (this.has(k) && this.t > 25 && Zs.alive(k) < this.midCap(heat)) this.zHorde(rand01() < 0.25 + heat * 0.4 ? 2 : 1, null, { kind: k, minD: 30, maxD: 70 }); }
    if (T.bruiser <= 0) { T.bruiser = rnd(22, 34) / Math.max(0.8, this.D.en); if (this.t > 35 && Zs.alive('bruiser') < this.bruiserCap(heat)) this.zHorde(1 + (rand01() < heat * 0.6 ? 1 : 0), null, { kind: 'bruiser', minD: 35, maxD: 75 }); }
    if (T.charger <= 0) { T.charger = rnd(150, 200) / (this.D.t >= 5 ? 1.6 : this.D.t >= 4 ? 1.25 : 1); if (this.has('charger') && this.t > 170 && Zs.alive('charger') < 1) this.zHorde(1, null, { kind: 'charger', minD: 45, maxD: 90 }); }
    // 기가 워커: 난이도별 (D.giga = 끝낸 목표 수 · 모두 D.gigaN 마리, 쓰러뜨리고 90초 뒤 다음 것)
    const gk = this.D.giga, gOk = gk === 'none' ? false : this.t > 75 && (done >= gk || this.phase === 'exfil');
    if (this.giga && !this.giga.alive) this.giga = null;
    if (!this.giga && this.gigaLeft > 0 && gOk && !this.boss.quake && !Zs.boss?.alive && Zs.ready('giga') && (!this.gigaT || this.t - this.gigaT > 90)) {
      const q = this.pickSpot(70, 120);
      if (q) { this.gigaLeft--; this.gigaT = this.t; this.giga = Zs.spawn('giga', q, this.yawTo(q)); comms.triggerRadioComms('TF-09 HQ', '초대형 반응... 기가 워커다! 공중 폭격을 아껴 둬. 가슴 핵이 약점.', 5); this.c.audio.actHit?.(); }
    }
    // 멀리 떨어져 길을 잃은 좀비는 거둠
    for (const z of Zs.list) if (z.alive && !z.dormant && z.kind !== 'giga' && !z.D.boss && (this.coopOn ? this.nearD(z.root.position.x, z.root.position.z) : z.root.position.distanceTo(pp)) > 100) z.release();
    void camera;
  }

  valveDone(v, remote = false) {
    const s = v.site; if (v.done) return;
    v.done = true; v.it.enabled = false; v.m.lamp.material.color.set(s.vName === '유도등' ? 0xff3a20 : 0x48ff80);
    if (this.turning === v) { this.turning = null; this.c.hud.waveBanner(null); }
    if (!remote) this.tx({ k: 'valve', s: s.id, v: s.valves.indexOf(v) });
    const n = s.valves.filter(x => x.done).length; s.prog = `${n}/${s.valves.length}`;
    this.c.audio.objDone?.();
    if (n >= s.valves.length) this.siteDone(s);
    else { this.c.comms.triggerRadioComms('TF-09 HQ', `${s.vName || '밸브'} 하나 끝. 남은 것 ${s.valves.length - n}개.`, 3); if (this.variant === 'zombie') this.zHorde(5, v.p, { minD: 22, maxD: 50 }); }
  }
  // 휴식 주기: 싸움 85~110초 → 잠잠 20~30초 (새 적이 나오지 않음, 송신 방어 중에도). 탈출 단계에는 없음
  tickCalm(dt) {
    const C = this.calm; if (this.phase === 'exfil') { if (C.on) { C.on = false; C.t = 999; } return; }
    C.t -= dt;
    if (C.t > 0) return;
    C.on = !C.on; C.t = C.on ? rnd(20, 30) : rnd(85, 110); this.tx({ k: 'calm', on: C.on });
    if (C.on) { this.c.comms.triggerRadioComms('TF-09 HQ', '반응이 잠잠해졌다. 잠깐 숨 돌리고 탄약 챙겨.', 3.5); this.c.hud.toast('잠잠해짐 · 잠시 적이 늘지 않음', 2.4); }
    else this.c.comms.triggerRadioComms('TF-09 HQ', '다시 몰려온다! 준비해.', 3);
  }

  // ───── 적: 신호탄 · 순찰 · 박격포 ─────
  updateEnemies(dt) {
    const { soldiers, player, comms, effects, camera, audio } = this.c;
    const pp = player.position();
    // 오래 못 보고 멀리 있는 사냥조는 거둠 (병사 풀 확보)
    for (const d of soldiers.list) if (d.alive && d.pvHunter && d.brain.lostT > 40 && d.root.position.distanceTo(pp) > 60) soldiers.hide(d);
    // 신호탄: 플레이어를 보고 교전 중인 병사가 쏨 → 잠시 뒤 그 근처로 증원 분대
    if (!this.calm.on) this.flareCd -= dt;
    if (this.flareCd <= 0 && !player.dead && !this.drop && this.D.t >= 2) {   // 신호탄 증원
      const d = soldiers.list.find(x => x.alive && x.root.visible && x.brain?.state === 'combat' && x.brain.seen && x.root.position.distanceTo(pp) < 60);
      if (d) {
        this.flareCd = rnd(45, 60) / this.D.en / (this.surge ? 1.6 : 1) / (this.patrolMul || 1) / this.outpostK();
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
    if (!this.calm.on) this.patrolT -= dt;
    if (this.patrolT <= 0 && !this.drop) {
      this.patrolT = rnd(50, 75) / this.D.en / (this.surge ? 2 : 1) / (this.patrolMul || 1) / this.outpostK();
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
      if (!hot || player.dead || this.drop || dist > 130 || dist < 12 || this.D.t < 3) { T.fireT = Math.max(T.fireT, 3); T.acc = 0; continue; }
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
    const b = beaconModel(0xff3020, false); b.beam.visible = false; b.g.position.copy(q); b.g.scale.setScalar(2.2); this.root.add(b.g);
    this.beacons.push({ ...b, t: 0, life: t });
    this.events.push({ t: t - 1.4, fn: () => this.c.audio.whistle?.(1.4) });
    this.events.push({ t, fn: () => this.c.explode('mortar', q) });
  }

  // ───── 매 프레임 ─────
  // fire: 사격 버튼(지정 확정용)
  // 화면에서 1픽셀도 안 되는 작은 부품(표시등 · 손잡이 등)은 안 그림. visible 은 연출이 쓰므로 레이어로 끔. H: 그리는 세로 픽셀 수
  tiny(cam, H, dt) {
    if ((this._tn = (this._tn || 0) - dt) > 0 || !this.root.visible) return; this._tn = 0.35;
    const c = cam.position, K = H / (2 * Math.tan(cam.fov * Math.PI / 360)) / 0.6;
    this.root.traverseVisible(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled) return;
      const g = o.geometry, e = o.matrixWorld.elements; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, r = (s.radius + s.center.length()) * o.matrixWorld.getMaxScaleOnAxis();
      if (r > 1.2) return; const on = Math.hypot(e[12] - c.x, e[13] - c.y, e[14] - c.z) < Math.max(20, r * K) ? 1 : 0; if (o.layers.mask !== on) o.layers.mask = on;
    });
  }
  update(dt, { fire = false } = {}) {
    if (!this.active) return;
    const { player, hud, camera, comms, objective, soldiers, effects } = this.c;
    if (!this.over) this.t += dt;
    for (let i = 0; i < this.cool.length; i++) this.cool[i] = Math.max(0, this.cool[i] - dt);
    if (this.airT > 0) this.airT -= dt;
    for (const k in this.airHold) if ((this.airHold[k] -= dt) <= 0) delete this.airHold[k];   // 부른 사람이 나가도 저절로 풀림
    // 예약된 일
    for (const e of this.events) e.t -= dt;
    const due = this.events.filter(e => e.t <= 0); this.events = this.events.filter(e => e.t > 0);
    for (const e of due) e.fn();
    if (this.flyers?.length) this.updateFlyers(dt);
    // 낙하산 강하 (수송기 → 자유 낙하 → 낙하산 → 착지)
    { const r = this.ins.update(dt, this.drop ? fire : false); if (this.drop) { this.drop.t += dt; if (r === 'landed') this.land(); } }
    // 낙하 중인 보급·포탑 포드
    if (this.falling) for (let i = this.falling.length - 1; i >= 0; i--) {
      const F = this.falling[i]; F.t += dt; const k = Math.min(1, F.t / POD_FALL);
      const y0 = F.P.g.position.y; F.P.fallTo(F.pos, k); const y1 = F.P.g.position.y;
      for (let j = 0; j < 3; j++) { const y = y1 + (y0 - y1) * j / 3; effects.emit(F.pos.clone().add(V(rnd(-0.4, 0.4), y - F.pos.y + 2.6, rnd(-0.4, 0.4))), { life: 0.45, size: [1.1, 0.4], tex: 'fire', additive: true, color: 0xffa050 }); }
      if (k > 0.1 && (F.sk = (F.sk || 0) + dt) > 0.05) { F.sk = 0; effects.emit(F.pos.clone().setY(y1 + 4), { life: 1.6, size: [0.9, 2.6], tex: 'smoke', color: 0x8a8782, opacity: 0.3 }); }
      if (k >= 1) { this.falling.splice(i, 1); this.podLanded(F); }
    }
    if (this.pods.length) this.updatePods(dt);
    // 표지·경고 고리
    for (let i = this.beacons.length - 1; i >= 0; i--) {
      const B = this.beacons[i]; B.t += dt;
      const s = 1 + 0.15 * Math.sin(B.t * 10); B.ring.scale.setScalar(s); B.ring.material.opacity = 0.5 + 0.4 * Math.abs(Math.sin(B.t * 6));
      if (B.load?.load?.landed) { B.load = null; B.arrive = B.t; B.life = B.t + 0.5; }   // 차량이 땅에 닿음
      B.ray?.update(dt, camera, B.arrive);
      if (B.t > B.life) { this.root.remove(B.g); this.beacons.splice(i, 1); }
    }
    // 목표: 폭약 타이머 · 업로드 · 불타는 잔해 (적 거점 생산 구조물도 같은 방식)
    for (const s of this.sites.concat(this.outposts || [])) {
      for (const T of s.targets) {
        if (T.charge >= 0 && !T.dead) {
          T.charge -= dt;
          const sec = Math.ceil(T.charge); if (sec !== T.beep) { T.beep = sec; this.c.audio.timerBeep?.(sec <= 2); }
          if (T.chargeLamp) T.chargeLamp.visible = Math.sin(this.t * (T.charge < 2 ? 30 : 12)) > 0;
          if (T.charge <= 0) { this.xp('charge', T.it.pos.clone()); this.destroy(T); }
        }
        if (T.burn > 0) {
          T.burn -= dt;
          if ((T.bk = (T.bk || 0) + dt) > (T.kind === 'tank' ? 0.07 : 0.15)) {
            T.bk = 0; const q = T.p.clone().add(V(rnd(-1.5, 1.5), T.kind === 'tank' ? rnd(2, 8) : rnd(0.3, 1.5), rnd(-1.5, 1.5)));
            effects.emit(q, { vel: [rnd(-0.4, 0.4), 2.5, rnd(-0.4, 0.4)], life: 0.8, size: [0.8, 0.3], tex: 'fire', additive: true, color: 0xff8a3a });
            if (rand01() < 0.4) effects.emit(q.setY(q.y + 1.5), { vel: [rnd(-0.5, 0.5), 3, rnd(-0.5, 0.5)], life: 3, size: [1, 4], tex: 'smoke', color: 0x232220, opacity: 0.55 });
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
        // 방어 진행: 누구든 곁에 있으면 진행 (멀티는 방장이 계산해서 0.5초마다 알려 줌)
        const tp = s.term, R = s.holdR || 14, dist = Math.hypot(tp.x - player.position().x, tp.z - player.position().z);
        const me = dist < R && !player.dead, on = this.guest ? me : this.anyNear(tp, R);
        if (on && !this.guest) H.t += dt;
        s.prog = `${Math.min(100, Math.floor(H.t / s.holdSec * 100))}%`;
        hud.waveBanner(on || (this.coopOn && this.anyNear(tp, R)) ? `${s.holdLabel || '자료 업로드'} ${s.prog}${me || !this.coopOn ? '' : ' · 동료가 지키는 중'}` : `${s.holdLabel || '업로드'} 멈춤 — ${s.kind === 'zone' ? '파란 원 안으로' : s.kind === 'fuel' ? '발전기 곁으로' : '단말기 곁으로'}`);
        if (!this.calm.on) H.spawnT -= dt;
        if (H.spawnT <= 0) { H.spawnT = rnd(4, 7); this.hunters(3, V(tp.x, this.gy(tp.x, tp.z), tp.z), { minD: 20, maxD: 60 }); }
        if (this.cs?.host && (this.hpT -= dt) <= 0) { this.hpT = 0.5; this.tx({ k: 'hp', s: s.id, h: Math.round(H.t * 10) / 10 }); }
        if (H.t >= s.holdSec && !this.guest) { hud.waveBanner(null); this.siteDone(s); }
      }
    }
    // 운반: 배달 지점 4m 안에 들어오면 도착 · 단말기: 멀어지면 닫힘
    if (this.carrying) {
      const c = this.carrying, s = c.site, pp0 = player.position(), d = Math.hypot(s.dest.x - pp0.x, s.dest.z - pp0.z);
      if (!this.sites.some(x => x.hold && !x.done) && !this.turning) hud.waveBanner(`${c.label} 운반 중 · ${s.destName}까지 ${Math.round(d)}m`);
      if (d < 4 && !player.dead) this.deliver(c);
    }
    // 착륙 지대: 원 안에 처음 들어오면 확보 시작
    for (const s of this.sites) if (s.kind === 'zone' && !s.done && !s.hold && !s.locked && !this.guest && this.anyAlive()) {
      const pp0 = player.position();
      if (this.anyNear(s.term, s.holdR)) {
        s.hold = { t: 0, spawnT: 2 }; this.tx({ k: 'hold', s: s.id });
        comms.triggerRadioComms('TF-09 HQ', `착륙 지대 확보 시작. ${s.holdSec}초 동안 원 안에서 버텨라. 원 밖으로 나가면 멈춘다.`, 4);
        this.c.soldiers.noise?.(pp0, 70);
        if (this.variant === 'zombie') this.zHorde(8, s.term, { minD: 25, maxD: 55 });
      }
    }
    // 가스관 기폭: 카운트다운 → 큰 폭발 (곁에 있으면 휘말림)
    for (const s of this.sites) if (s.kind === 'detonate' && s.boom != null && !s.done) {
      s.boom -= dt;
      const sec = Math.ceil(s.boom); if (sec !== s.beep) { s.beep = sec; this.c.audio.timerBeep?.(sec <= 3); }
      const pp0 = player.position(), d = Math.hypot(s.term.x - pp0.x, s.term.z - pp0.z);
      hud.waveBanner(`기폭까지 ${Math.max(0, sec)}초 — ${d < 25 ? `너무 가까움 (${Math.round(d)}m)` : '안전 거리'}`);
      s.m.lamp.visible = Math.sin(this.t * (s.boom < 3 ? 30 : 10)) > 0;
      if (s.boom <= 0) {
        hud.waveBanner(null);
        const c = s.term.clone().setY(s.term.y + 1);
        this.xp('pipe', c);
        for (let i = 0; i < 5; i++) this.events.push({ t: 0.25 + i * 0.3, fn: () => { const q = c.clone().add(V(rnd(-5, 5), rnd(0, 3), rnd(-5, 5))); effects.explosion(q, false); this.c.audio.explosion(q.distanceTo(camera.position), false); } });
        effects.shake = Math.max(effects.shake, 1.2);
        s.m.g.visible = false; s.burnAt = c; s.burnT = 50;
        this.siteDone(s);
      }
    }
    for (const s of this.sites) if (s.burnT > 0) {
      s.burnT -= dt;
      if (rand01() < dt * 16) effects.emit(s.burnAt.clone().add(V(rnd(-3, 3), rnd(0, 1), rnd(-3, 3))), { vel: [rnd(-0.5, 0.5), 3.5, rnd(-0.5, 0.5)], life: 0.9, size: [1.4, 0.4], tex: 'fire', additive: true, color: 0xff8a3a });
      if (rand01() < dt * 5) effects.emit(s.burnAt.clone().setY(s.burnAt.y + 3), { vel: [rnd(-0.5, 0.5), 4, rnd(-0.5, 0.5)], life: 5, size: [2, 7], tex: 'smokeDark', color: 0x1e1d1b, opacity: 0.6, drag: 0.4 });
    }
    // 밸브 잠그는 중: 곁(3m)에 3초 머물기
    if (this.turning) {
      const v = this.turning, s = v.site, pp0 = player.position();
      if (player.dead || Math.hypot(v.p.x - pp0.x, v.p.z - pp0.z) > 3 || s.done) { this.turning = null; v.it.enabled = !v.done && !s.done; hud.waveBanner(null); if (!player.dead && !s.done) hud.toast(`${s.vName || '밸브'} ${s.vVerb || '잠그기'} 멈춤 — 곁에 머물러야 함`, 1.6); }
      else {
        v.t += dt; v.m.wheel.rotation.y += dt * 5;
        hud.waveBanner(`${s.vName || '밸브'} ${s.vVerb || '잠그기'} ${Math.min(100, Math.floor(v.t / 3 * 100))}%`);
        if (v.t >= 3) { this.turning = null; hud.waveBanner(null); this.valveDone(v); this.c.soldiers.noise?.(pp0, 40); }
      }
    }
    for (const s of this.sites) if (s.zm) {
      const on = s.hold && !s.done, k = Math.abs(Math.sin(this.t * (on ? 5 : 2)));
      s.zm.ring.material.opacity = 0.35 + 0.45 * k; s.zm.fill.material.opacity = on ? 0.1 + 0.08 * k : 0.05;
      if (s.done) s.zm.ring.material.color.set(0x5cff7a);
    }
    for (const s of this.sites) if (s.kind === 'fuel' && (s.hold || s.done) && rand01() < dt * 6) {
      const q = s.m.g.localToWorld(s.m.exhaust.clone()); effects.emit(q, { vel: [rnd(-0.3, 0.3), 2.2, rnd(-0.3, 0.3)], life: 2.2, size: [0.2, 1.4], tex: 'smoke', color: 0x3a3836, opacity: 0.45 });
    }
    for (const s of this.sites) if (s.pad && !s.done) { s.pad.ring.material.opacity = 0.45 + 0.4 * Math.abs(Math.sin(this.t * 3)); }
    for (const s of this.sites) if (s.m?.lamp) s.m.lamp.visible = s.done || Math.sin(this.t * (s.hold ? 12 : 3)) > 0;
    if (this.term) { const tp = this.term.term, pp0 = player.position(); if (player.dead || Math.hypot(tp.x - pp0.x, tp.z - pp0.z) > 4) this.closeTerm(); }
    // 탈출
    if (this.phase === 'exfil' && !this.over) this.updateExfil(dt);
    if (!this.tut && !this.over && !this.guest && this.anyAlive()) this.tickCalm(dt);
    if (!this.tut && !this.over) { if (this.variant === 'zombie') { this.updateZombies(dt); if (this.D.boss) this.boss.update(dt); } else this.updateEnemies(dt); }
    if (!this.tut) { this.updateVehicles(dt); if (!this.over) this.updateOutposts(dt); }
    this.updateTurrets(dt); this.updateMines(dt);
    // 지원 요청 지정
    // 신호기 들고 있음: 궤적 미리보기 → 사격(K · 터치 사격)으로 던짐 → 떨어진 자리에서 발동 (P: 발밑에 바로)
    const GR = this.c.weapons.ctx.grenades;
    if (this.aimCall >= 0 && !player.dead) {
      const { origin, vel } = this.throwVel();
      GR.showPreview(origin, vel, player.collider, this.calls[this.aimCall].color);
      this.preview = true;
      if (fire && !this.prevFire) { this.throwBeacon(this.aimCall, origin, vel); GR.hidePreview(); this.preview = false; }
    } else if (this.preview) { GR.hidePreview(); this.preview = false; }
    this.prevFire = fire;
    if (this.thrown.length) this.updateThrown(dt);
    // 화면: 스트라타젬 칸 (쿨타임 · 코드 입력 진행) · 목표 목록 · 표시
    const seq = this.seq;
    this.ui.cells.forEach((u, i) => {
      const C = this.calls[i]; let cd = this.cool[i];
      const lock = this.airWait(C); if (lock > cd) { cd = lock; }   // 다른 공중 지원이 진행 중
      const w = cd > 0 ? Math.min(100, lock && cd === lock ? 100 : cd / this.cdOf(C) * 100).toFixed(0) + '%' : '0%'; if (u.s.style.width !== w) u.s.style.width = w;
      const ct = cd > 0 ? Math.ceil(cd) + '초' : ''; if (u.cd.textContent !== ct) u.cd.textContent = ct;
      u.el.classList.toggle('cd', cd > 0); u.el.classList.toggle('airlk', lock > 0 && cd === lock); u.el.classList.toggle('sel', this.aimCall === i);
      const ok = this.menu && seq && C.code.startsWith(seq);
      u.el.classList.toggle('miss', this.menu && !!seq && !ok); u.el.classList.toggle('part', !!ok);
      u.ems.forEach((e, k) => e.classList.toggle('on', !!ok && k < seq.length));
    });
    const touch = document.body.classList.contains('touchUI');
    const hint = this.aimCall >= 0 ? (touch ? '같은 줄 탭: 취소' : 'Z: 취소 · P: 발밑에 호출') : this.menu ? (touch ? '화살표로 코드 입력 · 목록 탭: 닫기' : 'WASD·방향키로 코드 입력 · Z 닫기') : touch ? '목록을 탭해 스트라타젬' : 'Z 스트라타젬';
    if (this.ui.hint && this.ui.hint.textContent !== hint) this.ui.hint.textContent = hint;
    this.ui.calls.classList.toggle('open', this.menu);
    // 호출 대기: 조준점 아래 작은 글씨 (사격 또는 K)
    const armTxt = this.aimCall >= 0 ? `<b>${this.calls[this.aimCall].name}</b> 신호기 · ${touch ? '사격 버튼: 던지기' : '사격(K · 클릭): 던지기 · P: 발밑에 바로'}` : '';
    if (this.ui.arm._t !== armTxt) { this.ui.arm._t = armTxt; this.ui.arm.innerHTML = armTxt; this.ui.arm.hidden = !armTxt; }
    if (!this.tut) this.drawObjs();
    // 지금 목표: 가장 가까운 남은 목표
    const pp = player.position();
    const left = this.sites.filter(s => !s.done && !s.side && !s.locked);
    this.cur = left.sort((a, b) => Math.hypot(a.at[0] - pp.x, a.at[2] - pp.z) - Math.hypot(b.at[0] - pp.x, b.at[2] - pp.z))[0] || null;
    if (this.carrying && !this.carrying.site.done) this.cur = this.carrying.site;
    const cp = !this.cur ? null : this.carrying?.site === this.cur ? [this.cur.dest.x, this.gy(this.cur.dest.x, this.cur.dest.z) + 2, this.cur.dest.z] : [this.cur.at[0], (this.c.level.terrain ? this.cur.at[1] : 0) + 2, this.cur.at[2]];
    if (this.cur && objective.title !== this.cur.title) objective.updateObjective(this.cur.title, cp);
    else if (this.cur) objective.pos = cp;
    if (this.fog && !player.dead && !this.drop) for (const s of this.sites) if (!s.side && !s.seen && Math.hypot(s.at[0] - pp.x, s.at[2] - pp.z) < 60) { s.seen = true; hud.toast(`연무 속 목표 확인 · ${s.title}`, 2.2); }
    for (const P of this.pois || []) if (!P.known && Math.hypot(P.at.x - pp.x, P.at.z - pp.z) < 30) P.known = true;
    // 부가 목표 발견: 45m 안에 들어오면 지도 · 표시에 나타남
    if (!player.dead && !this.drop) for (const s of this.sites) if (s.side && !s.known && Math.hypot(s.at[0] - pp.x, s.at[2] - pp.z) < 45) {
      s.known = true; this.c.audio.hudBlip?.(2);
      hud.toast(`부가 목표 발견 · ${s.title}`, 2.6); comms.triggerRadioComms('TF-09 HQ', `새 부가 목표 확인: ${s.title}. 폭발물로 날려 버려.`, 3.5);
    }
    for (const m of this.markEls.values()) m._used = false;
    for (const s of this.sites) {
      if (s.done || (!s.side && s.seen === false)) continue;
      if (s.locked) { this.placeMark(this.mark('t_' + s.id + 'L', `${s.short || s.title} · 잠김`, 'lock'), [s.at[0], s.at[1] + 2.6, s.at[2]]); continue; }
      if (s.kind === 'terminal') this.placeMark(this.mark('t_' + s.id, s.hold ? '송신 ' + s.prog : s.short || '단말기', s.hold ? 'hold' : 'main'), [s.term.x, s.term.y + 2.2, s.term.z]);
      else if (s.cells) {
        const mine = this.carrying?.site === s;
        if (mine || s.hold || s.kind === 'fuel') this.placeMark(this.mark('t_' + s.id + 'd', s.hold ? `가동 ${s.prog}` : s.kind === 'fuel' ? `발전기 ${s.cells.filter(c => c.got).length}/${s.cells.length}` : s.destName, s.hold ? 'hold' : 'main'), [s.dest.x, s.dest.y + 2.6, s.dest.z]);
        if (!s.hold) s.cells.forEach((c, i) => { if (!c.got && this.carrying !== c) this.placeMark(this.mark('t_' + s.id + 'c' + i, c.dropped ? `${c.label} (떨어뜨림)` : c.label, 'main'), [c.item.x, c.item.y + 1.4, c.item.z]); });
      }
      else if (s.valves) s.valves.forEach((v, i) => { if (!v.done) this.placeMark(this.mark('t_' + s.id + 'v' + i, this.turning === v ? `${s.vName} ${Math.floor(v.t / 3 * 100)}%` : s.vName || '밸브', 'main'), [v.p.x, v.p.y + 1.9, v.p.z]); });
      else if (s.kind === 'detonate') this.placeMark(this.mark('t_' + s.id, s.boom != null ? `폭발 ${Math.max(0, Math.ceil(s.boom))}` : '분기점 · 기폭', s.boom != null ? 'hot' : 'main'), [s.term.x, s.term.y + 3, s.term.z]);
      else if (s.kind === 'zone') this.placeMark(this.mark('t_' + s.id, s.hold ? `확보 ${s.prog}` : '확보 구역', s.hold ? 'hold' : 'main'), [s.term.x, s.term.y + 2.6, s.term.z]);
      else if (s.upload && !s.hold) this.placeMark(this.mark('t_' + s.id, '업로드'), [s.term.x, s.term.y + 1, s.term.z]);
      else if (s.upload) this.placeMark(this.mark('t_' + s.id, '방어 ' + s.prog, 'hold'), [s.term.x, s.term.y + 1, s.term.z]);
      if (s.side && !s.known) continue;
      for (const T of s.targets) if (!T.dead) this.placeMark(this.mark('t_' + s.id + s.targets.indexOf(T), T.charge >= 0 ? `폭발 ${Math.ceil(T.charge)}` : (s.side ? '부가 · ' : '') + (s.short || s.title.split(' ')[0]), T.charge >= 0 ? 'hot' : s.side ? 'side' : ''), [T.p.x, T.p.y + 2.5, T.p.z]);
    }
    if (this.c.vehicles) this.c.vehicles.list.forEach((v, i) => {
      if (v.dead || v.idle) return;
      const d = Math.hypot(v.pos.x - pp.x, v.pos.z - pp.z); if (d > 160) return;
      this.placeMark(this.mark('veh' + i, this.c.vehicles.label(v), 'veh'), [v.pos.x, v.pos.y + v.D.hgt + 1.6, v.pos.z]);
    });
    for (const o of this.outposts || []) if (o.known && !o.cleared && Math.hypot(o.at[0] - pp.x, o.at[2] - pp.z) < 120) this.placeMark(this.mark('o_' + o.id, `${o.title} ${o.targets.filter(t => t.dead).length}/${o.targets.length}`, 'veh'), [o.at[0], o.at[1] + 4, o.at[2]]);
    for (const o of this.outposts || []) if (o.sample?.enabled && Math.hypot(o.sample.pos.x - pp.x, o.sample.pos.z - pp.z) < 25) this.placeMark(this.mark(o.sample.id, '샘플', 'sup'), [o.sample.pos.x, o.sample.pos.y + 0.8, o.sample.pos.z]);
    { const B = this.boss?.item; if (B?.enabled) this.placeMark(this.mark('smpB', '희귀 샘플', 'sup'), [B.pos.x, B.pos.y + 1.2, B.pos.z]); }   // 보스가 남긴 것은 멀리서도 보이게
    for (const P of this.pois || []) if (!P.opened && Math.hypot(P.at.x - pp.x, P.at.z - pp.z) < 45) this.placeMark(this.mark('p_' + P.id, '?', 'sup'), [P.at.x, P.at.y + 1.3, P.at.z]);
    if (this.phase === 'exfil') this.placeMark(this.mark('exfil', this.ship ? '탑승' : '탈출', 'ex'), [this.exfil.x, this.exfil.y + 2.5, this.exfil.z]);
    for (const F of this.pods) {   // 포드: 남은 것 개수와 함께 표시 하나
      const n = F.items.filter(it => it.enabled).length; if (!n) continue;
      this.placeMark(this.mark('pod' + F.nid, (F.kind === 'supply' ? '보급' : F.kind.startsWith('pack:') ? PACKS[F.kind.slice(5)].short + ' 배낭' : WEAPONS[F.items[0].wkey].short) + (n > 1 ? ` ×${n}` : ''), 'sup'), [F.pos.x, F.pos.y + 2.4, F.pos.z]);
    }
    for (const it of this.items) if (it.pve?.kind === 'weapon' && it.enabled && !it.pod) this.placeMark(this.mark(it.id, WEAPONS[it.wkey].short, 'sup'), [it.pos.x, it.pos.y + 0.8, it.pos.z]);
    for (const [id, m] of this.markEls) if (!m._used) { m.remove(); this.markEls.delete(id); }
    void comms; void soldiers;
  }
  target() { return this.phase === 'exfil' ? [this.exfil.x, this.exfil.y + 1.5, this.exfil.z] : this.cur ? [this.cur.at[0], (this.c.level.terrain ? this.cur.at[1] : 0) + 2, this.cur.at[2]] : null; }

  updateExfil(dt) {
    const { player, hud, comms, effects, camera, audio } = this.c, pp = player.position();
    const dist = Math.hypot(this.exfil.x - pp.x, this.exfil.z - pp.z);
    if (this.exfilT == null) {
      if (this.guest) return;   // 멀티: 누가 탈출 지점에 가든 방장이 헬기를 부름
      if (this.coopOn ? this.anyNear(this.exfil, 9) : dist < 9) {
        this.exfilT = this.D.exfil; this.tx({ k: 'exf', T: this.exfilT }); comms.triggerRadioComms('헬기 KESTREL', `탈출 요청 수신. ${this.D.exfil}초 뒤 도착. 착륙 지점을 지켜라.`, 4);
        this.c.objective.updateObjective('헬기가 올 때까지 버티기', [this.exfil.x, this.exfil.y + 1.5, this.exfil.z]);
        this.huntT = 2; this.c.soldiers.noise(pp, 80);
      }
      return;
    }
    if (this.exfilT > 0) {
      this.exfilT -= dt;
      hud.waveBanner(`헬기 도착까지 ${Math.ceil(this.exfilT)}초`);
      this.huntT -= dt;
      if (this.huntT <= 0) { this.huntT = rnd(3.5, 6); this.hunters(3, this.exfil.clone(), { minD: 25, maxD: 75 }); }
      if (this.exfilT <= 10 && !this.ship) {   // 헬기 접근 (멀리서 낮게 날아와 기수를 들며 내려앉음)
        const s = this.ins.heli; s.g.visible = true;
        const a = ((this.exfil.x * 12.9898 + this.exfil.z * 78.233) % 6.283 + 6.283) % 6.283; this.ship = { ...s, t: 0, from: V(Math.sin(a), 0, Math.cos(a)) };
        comms.triggerRadioComms('헬기 KESTREL', '접근 중. 옆문 열었다, 바로 타라.', 3);
      }
      if (this.exfilT <= 0) { this.c.objective.updateObjective('헬기에 탑승', [this.exfil.x, this.exfil.y + 1.5, this.exfil.z]); }
    }
    if (this.ship) {
      const S = this.ship; S.t += dt;
      const k = Math.min(1, S.t / 10), e = 1 - Math.pow(1 - k, 3), D = 160 * (1 - e);
      S.g.position.set(this.exfil.x + S.from.x * (D + 8), this.exfil.y + 0.05 + 45 * (1 - e) * (1 - e), this.exfil.z + S.from.z * (D + 8));   // 표시 지점 옆 8m 에 내려앉음
      S.g.rotation.set(-0.28 * Math.sin(Math.min(1, k * 1.15) * Math.PI) + (k < 0.5 ? 0.12 : 0), Math.atan2(-S.from.x, -S.from.z), 0);
      S.rotor.rotation.y += dt * 38; S.tail.rotation.x += dt * 70;
      S.strobe.visible = (S.t * 1.5) % 1 < 0.12;
      if (k > 0.7 && rand01() < 0.5) effects.emit(V(this.exfil.x + rnd(-6, 6), this.exfil.y + 0.3, this.exfil.z + rnd(-6, 6)), { vel: [rnd(-6, 6), 0.5, rnd(-6, 6)], life: 1.2, size: [0.8, 3], tex: 'dust', color: 0x8d8576, opacity: 0.45, drag: 1.5 });
      if (((S.tk = (S.tk || 0) + dt) > 0.11)) { S.tk = 0; audio.rotor?.(S.g.position.distanceTo(camera.position)); }
      if (this.exfilT <= 0 && k >= 1) {
        const sd = Math.hypot(S.g.position.x - pp.x, S.g.position.z - (pp.z));
        if (sd < 6.5 && !player.dead) { S.board = (S.board || 0) + dt; if (S.board > 0.8) {
          if (!this.coopOn) this.end(true);
          else if (!this.boarded) { this.boarded = true; hud.toast('탑승 완료 · 동료를 기다리는 중', 2.5); audio.hudBlip?.(2); if (this.guest) this.tx({ k: 'board' }, 0); else { this.boardedSlots.add(this.cs.slot); this.checkBoard(); } }
        } }
        this.landT += dt;
        const left = Math.max(0, Math.ceil(20 - this.landT));
        hud.waveBanner(this.boarded ? `탑승 완료 · 동료 기다리는 중 — ${left}초 뒤 이륙` : this.coopOn ? `헬기에 탑승하라! ${left}초 뒤 이륙` : '헬기에 탑승하라!');
        if (this.coopOn && this.cs.host) { this.checkBoard(); if (this.landT > 20 && this.boardedSlots.size) this.end(true); }
      }
    }
  }
}
