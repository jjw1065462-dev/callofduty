// OPERATION BLACK TIDE — 포트 그레이헤이븐(캠페인 맵 · 미국 메릴랜드주) 세트: 침투 고무보트(움직임) · 제1 관제탑(재밍 장치) · 서치라이트 · 경보등 ·
//   벙커 출입구(화물 승강기) · 지하 미사일 사일로 단지 · 탈출용 고속 침투정
// 좌표는 캠페인 맵 기준 (x 동쪽, z 북쪽, 안벽 z = -36, 바다 높이 -1.6). 나중에 모델·좌표만 바꾸면 되도록 BT 상수에 모음
import * as THREE from 'three';
import { add } from '../assets/geo.js';
import { glowTexture } from './night.js';
import { concat, flatKey, vcMat } from './instancer.js';
import { QUAY_Z, WATER_Y } from './harbor.js';

export const BT = {
  // 침투: 고무보트 계류 지점(서쪽 안벽 사다리 앞) · 인트로 끝에 몸을 숨기는 컨테이너 모서리
  rib: { x: -141, z: QUAY_Z - 3.2, yaw: 0.05 },
  ladderW: { x: -141, z: QUAY_Z - 1.3 },
  cover: { x: -124.1, z: -28.9, yaw: -Math.PI * 0.79 },      // 인트로 마지막 = 플레이어 시작 자리 (앉은 자세)
  coverBox: { x: -127.4, z: -27.5 },                            // 숨는 컨테이너 2단
  // 제1 관제탑 (사무소 동쪽 바깥, 높이 24m 몸통 + 관제실)
  tower: { x: -62.5, z: 34, H: 24, cab: 4.4 },
  // 벙커 출입 건물 + 화물 승강기 (지상 바닥 0, 지하 바닥 UG)
  bunker: { x0: 77, x1: 87, z0: 4, z1: 15 },
  lift: { x: 82, z: 11, w: 4, d: 4 },
  UG: -60,
  silo: { x: 66, z: -18, r: 9, pit: -8, top: 26 },
  // 탈출: 동쪽 안벽 끝 고속 침투정
  boat: { x: 137, z: QUAY_Z - 3.2 },
  ladderE: { x: 137, z: QUAY_Z - 1.3 },
};

// 그룹 안 메시들을 재질별로 한 덩어리로 (움직이는 물체 = 그리기 호출 줄이기). 단색 재질은 정점 색 하나로
function mergeGroup(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), buckets = new Map(), keep = [];
  g.traverse(o => {
    if (!o.isMesh || o === g) return;
    const m = o.material;
    if (Array.isArray(m) || m.transparent || m.isMeshBasicMaterial || (m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0)) { keep.push(o); return; }
    const fk = !o.geometry.attributes.color && flatKey(m), key = fk || m.uuid;
    let b = buckets.get(key); if (!b) buckets.set(key, b = { m: fk ? vcMat(fk) : m, fk, items: [] });
    b.items.push([o.geometry, inv.clone().multiply(o.matrixWorld), fk ? m.color : null]);
  });
  const out = new THREE.Group(); out.userData.dyn = true;
  for (const b of buckets.values()) { const mesh = new THREE.Mesh(concat(b.items), b.m); mesh.castShadow = true; mesh.receiveShadow = true; out.add(mesh); }
  for (const o of keep) { const c = o.clone(); c.position.set(0, 0, 0); c.quaternion.identity(); c.scale.set(1, 1, 1); c.applyMatrix4(inv.clone().multiply(o.matrixWorld)); out.add(c); }   // 원래 자리 변환은 matrixWorld 에 이미 들어 있음
  return out;
}

export function buildBlackTide(api) {
  const { scene, physics, k, flat, L, WM, lamps, interactables, R, stack } = api;
  const FULL = !!api.full;   // false: 인트로에 필요한 것(고무보트·사다리·관제탑·서치라이트)만
  const PB = (set, rep, tint) => ({ mat: L.pbr ? L.pbr.get(set, { repeat: [rep, rep], tint }) : flat(tint), u: 1, v: 1 });
  const glow = glowTexture();
  const sprite = (x, y, z, col, s, parent = scene) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    m.position.set(x, y, z); m.scale.setScalar(s); parent.add(m); return m;
  };
  const blink = [];       // 깜빡이는 항공 장애등
  const beacons = [];     // 경보 때만 도는 붉은 경광등
  const lights = [];      // 서치라이트
  const roofs = [];       // 비가 안 오는 곳 (지하)
  let hatchRef = [], screen = null;
  const conc = PB('concrete_wall_008', 0.35, 0x9a9890), concDark = PB('concrete_wall_008', 0.35, 0x6d6c66);
  const steel = flat(0x5b6268, 0.45, 0.6), dark = flat(0x1c1f22, 0.6, 0.4), yel = flat(0xd8a51e, 0.55), red = flat(0xa8231b, 0.5);
  const box = (x, y, z, w, h, d, mat, opt = {}) => k.box(x, y, z, w, h, d, mat, opt);

  // ═════ 고무보트 (RHIB): 인트로에서 바다에서 달려와 사다리 앞에 멈춤 → 그 뒤로 계속 물결에 흔들림 ═════
  const rib = mergeGroup(rhibModel(flat, k, 0x2b3035));
  rib.position.set(BT.rib.x, WATER_Y - 0.12, BT.rib.z); rib.rotation.y = BT.rib.yaw; scene.add(rib);
  // 엔진 물보라 (보트 뒤 V자 물결): 투명 판 두 장
  const wakeTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g;
    for (let i = 0; i < 400; i++) { x.globalAlpha = Math.random() * 0.6; x.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 6, 2 + Math.random() * 3); }
    const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; return t; })();
  const wakeMat = new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, opacity: 0, depthWrite: false, color: 0xbfd2dc });
  const wake = new THREE.Group(); wake.userData.dyn = true;
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 14), wakeMat); p.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + s * 0.2); p.position.set(-10.5, 0.05, s * 1.8); wake.add(p); }
  const wakeC = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 9), wakeMat); wakeC.rotation.set(-Math.PI / 2, 0, Math.PI / 2); wakeC.position.set(-8.2, 0.04, 0); wake.add(wakeC);
  rib.add(wake);
  // 계류줄 (뱃머리 → 안벽): 보트가 도착한 뒤에만 보임
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(BT.rib.x + 3.4, WATER_Y + 0.6, BT.rib.z + 0.15), new THREE.Vector3(BT.rib.x + 4.4, WATER_Y + 0.2, BT.rib.z + 1.6), new THREE.Vector3(BT.rib.x + 5, 0.15, QUAY_Z + 0.9)]), 16, 0.02, 5, false), flat(0xd8c89a, 0.9));
  rope.userData.dyn = true; scene.add(rope);
  ladder(BT.ladderW.x, BT.ladderW.z);
  lamps.push({ head: new THREE.Vector3(BT.rib.x, 2.4, QUAY_Z + 1.5), power: 0.25, h: 2.4, angle: 1.4, color: 0x9fe8b0 });
  // 숨는 컨테이너 2단 (인트로 마지막 자리)
  stack(BT.coverBox.x, BT.coverBox.z, 0, 2);

  // ═════ 고속 침투정 (탈출) — 캠페인 본편(full)에서만 ═════
  let fast = null, exfilGlow = null, cars = [];
  if (FULL) {
    fast = mergeGroup(rhibModel(flat, k, 0x3a4248));
    fast.scale.setScalar(1.15); fast.position.set(BT.boat.x, WATER_Y - 0.12, BT.boat.z); fast.rotation.y = Math.PI - 0.04; scene.add(fast);
    ladder(BT.ladderE.x, BT.ladderE.z);
    exfilGlow = sprite(BT.boat.x, 1.6, BT.boat.z + 2.8, 0x3ddc84, 3.2); exfilGlow.visible = false;
    lamps.push({ head: new THREE.Vector3(BT.boat.x, 2.4, QUAY_Z + 1.5), power: 0.3, h: 2.4, angle: 1.4, color: 0x9fe8b0 });
  }

  function ladder(x, z) {
    const lg = new THREE.Group(), rail = flat(0x9aa0a4, 0.4, 0.8);
    for (const s of [-0.25, 0.25]) add(lg, new THREE.BoxGeometry(0.05, 3.4, 0.05), rail, x + s, -1.5, z);
    for (let y = -3; y < 0; y += 0.3) add(lg, new THREE.BoxGeometry(0.5, 0.035, 0.035), rail, x, y, z);
    for (const s of [-0.25, 0.25]) add(lg, new THREE.TorusGeometry(0.3, 0.025, 4, 10, Math.PI), rail, x + s, 0.05, z + 0.3, 0, Math.PI / 2);
    scene.add(lg);
  }

  // ═════ 제1 관제탑: 콘크리트 몸통 + 유리 관제실(붉은 조명) + 안테나 · 재밍 장치 + 서치라이트 ═════
  {
    const T = BT.tower, g = new THREE.Group(), H = T.H;
    box(T.x, 0, T.z, 4.5, H, 4.5, conc, { map: '#8b8e92' });
    for (let y = 3; y < H - 2; y += 3.2) for (const [dx, dz, ry] of [[0, 2.26, 0], [2.26, 0, Math.PI / 2], [0, -2.26, 0], [-2.26, 0, Math.PI / 2]])
      add(g, new THREE.BoxGeometry(0.5, 1.1, 0.06), new THREE.MeshStandardMaterial({ color: 0x1a1210, emissive: 0xff3a24, emissiveIntensity: y > H - 8 ? 0.9 : 0.25 }), T.x + dx, y, T.z + dz, 0, ry, 0, false);
    // 관제실: 팔각 유리 + 받침 + 지붕
    const cab = H + 0.3;
    add(g, new THREE.CylinderGeometry(T.cab + 0.3, 3.0, 1.6, 8), concDark.mat, T.x, H - 0.5, T.z, 0, Math.PI / 8);
    add(g, new THREE.CylinderGeometry(T.cab, T.cab, 0.3, 8), concDark.mat, T.x, cab, T.z, 0, Math.PI / 8);
    const glass = new THREE.MeshStandardMaterial({ color: 0x2a0b08, emissive: 0xff2a16, emissiveIntensity: 1.1, roughness: 0.15, metalness: 0.3 });
    add(g, new THREE.CylinderGeometry(T.cab - 0.15, T.cab - 0.35, 3.2, 8, 1, true), glass, T.x, cab + 1.75, T.z, 0, Math.PI / 8, 0, false);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(g, new THREE.BoxGeometry(0.16, 3.3, 0.16), dark, T.x + Math.cos(a) * (T.cab - 0.2), cab + 1.75, T.z + Math.sin(a) * (T.cab - 0.2)); }
    add(g, new THREE.CylinderGeometry(T.cab + 0.6, T.cab + 0.2, 0.45, 8), concDark.mat, T.x, cab + 3.55, T.z, 0, Math.PI / 8);
    // 안테나 마스트 + 재밍 장치(배열 안테나 판 + 접시)
    k.rod(g, [T.x, cab + 3.7, T.z], [T.x, cab + 14, T.z], 0.12, { mat: steel });
    for (let y = cab + 5; y < cab + 13; y += 2) for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.06, 1.4, 0.5), steel, T.x + s * 0.35, y, T.z);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; add(g, new THREE.BoxGeometry(0.9, 1.5, 0.12), flat(0xcfd2cf, 0.5, 0.3), T.x + Math.cos(a) * 3.2, cab + 4.6, T.z + Math.sin(a) * 3.2, 0, -a + Math.PI / 2, 0); }
    for (const [dx, dz, a] of [[2.4, -2.4, 0.6], [-2.4, 2.2, 2.6]]) { const d = add(g, new THREE.SphereGeometry(0.9, 16, 8, 0, Math.PI * 2, 0, 0.9), flat(0xe8e8e2, 0.5), T.x + dx, cab + 4.4, T.z + dz, -1.1, a, 0); d.material.side = THREE.DoubleSide; }
    // 표지판
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 128; const sx = sc.getContext('2d');
    sx.fillStyle = '#1a1c1e'; sx.fillRect(0, 0, 512, 128); sx.fillStyle = '#ffd23a'; sx.font = 'bold 54px system-ui, sans-serif'; sx.fillText('SECTOR 01', 22, 62); sx.font = 'bold 30px system-ui, sans-serif'; sx.fillStyle = '#e8e8e2'; sx.fillText('CONTROL TOWER 1', 22, 106);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshStandardMaterial({ map: st, roughness: 0.6, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.35 }), T.x, 6, T.z - 2.27, 0, Math.PI, 0, false);
    g.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
    scene.add(g);
    // 붉은 빛 번짐 (관제실 · 몸통 위쪽 투광)
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.8; sprite(T.x + Math.cos(a) * 4.6, cab + 1.8, T.z + Math.sin(a) * 4.6, 0xff3a22, 7); }
    sprite(T.x, H - 4, T.z, 0xff2a18, 16);
    blink.push(sprite(T.x, cab + 14.3, T.z, 0xff2010, 2.6), sprite(T.x + 3.4, cab + 4.3, T.z, 0xff2010, 1.4), sprite(T.x - 3.4, cab + 4.3, T.z, 0xff2010, 1.4));
    lamps.push({ head: new THREE.Vector3(T.x, H - 0.8, T.z - 2.8), power: 1.6, h: H, angle: 1.0, color: 0xff4a30 });
    lights.push(searchlight(T.x + 3.6, cab + 3.9, T.z - 2.2, { aim: [-86, 0, -8], sweep: 0.9, speed: 0.22, len: 70 }));
  }

  // ═════ 서치라이트: 빛기둥(가산 혼합 원뿔) + 바닥에 비친 원. 실제 조명은 안 씀(셰이더 재컴파일·부하 없음) ═════
  //   aim: 가운데 겨냥점, sweep: 좌우 흔드는 폭(라디안), speed: 흔드는 빠르기
  function searchlight(x, y, z, { aim, sweep = 0.7, speed = 0.3, len = 60, phase = Math.random() * 6 }) {
    const root = new THREE.Group(); root.position.set(x, y, z); scene.add(root);
    const head = new THREE.Group(); root.add(head);
    add(head, new THREE.CylinderGeometry(0.42, 0.34, 0.7, 16), dark, 0, 0, 0, Math.PI / 2);
    add(head, new THREE.CircleGeometry(0.38, 16), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), 0, 0, -0.36, Math.PI, 0, 0, false);
    const beamTex = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 128; const x2 = c.getContext('2d'); const g2 = x2.createLinearGradient(0, 0, 0, 128);
      g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.65, 'rgba(255,255,255,.35)'); g2.addColorStop(1, 'rgba(255,255,255,1)'); x2.fillStyle = g2; x2.fillRect(0, 0, 8, 128); return new THREE.CanvasTexture(c); })();
    const beamM = new THREE.MeshBasicMaterial({ map: beamTex, color: 0xcfe2ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const cone = new THREE.CylinderGeometry(0.35, 4.2, len, 20, 1, true); cone.translate(0, -len / 2, 0); cone.rotateX(-Math.PI / 2);   // 머리에서 -z 로 뻗음
    const beam = new THREE.Mesh(cone, beamM); beam.renderOrder = 5; head.add(beam);
    const poolM = new THREE.SpriteMaterial({ map: glow, color: 0xd8e6ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ map: glow, color: 0xb8ccee, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -4 }));
    pool.rotation.x = -Math.PI / 2; scene.add(pool);
    const flare = new THREE.Sprite(poolM); flare.scale.setScalar(2.2); head.add(flare); flare.position.z = -0.5;
    const base = Math.atan2(-(aim[0] - x), -(aim[2] - z)), dist = Math.hypot(aim[0] - x, aim[2] - z), tilt = Math.atan2(y - aim[1], dist);
    for (const o of [root, head, beam, pool, flare]) o.userData.dyn = true;
    const S = { root, head, beam, pool, beamM, x, y, z, base, tilt, sweep, speed, phase, len, t: phase };
    return S;
  }
  // 조명탑 위 서치라이트 (서쪽 안벽 · 중앙 야적장 · 동쪽 벙커 · 동쪽 안벽)
  lights.push(searchlight(-100, 18.6, -11, { aim: [-118, 0, -26], sweep: 0.8, speed: 0.28 }));
  lights.push(searchlight(-64, 18.6, -11, { aim: [-40, 0, 4], sweep: 0.9, speed: 0.25 }));
  lights.push(searchlight(76, 18.6, 8, { aim: [60, 0, -10], sweep: 1.0, speed: 0.3 }));
  lights.push(searchlight(100, 18.6, -26, { aim: [120, 0, -30], sweep: 0.7, speed: 0.26 }));

  // ═════ 벙커 출입 건물 (지상) + 화물 승강기 + 지하 사일로 — 캠페인 본편(full)에서만 ═════
  if (FULL) {
  const B = BT.bunker, LF = BT.lift, UG = BT.UG;
  {
    const H = 4.8, t = 0.5;
    box((B.x0 + B.x1) / 2, 0, B.z1 - t / 2, B.x1 - B.x0, H, t, concDark, { map: '#6f7276' });                 // 북
    box(B.x0 + t / 2, 0, (B.z0 + B.z1) / 2, t, H, B.z1 - B.z0, concDark, { map: '#6f7276' });                 // 서
    box(B.x1 - t / 2, 0, (B.z0 + B.z1) / 2, t, H, B.z1 - B.z0, concDark, { map: '#6f7276' });                 // 동
    box((B.x0 + 79.6) / 2, 0, B.z0 + t / 2, 79.6 - B.x0, H, t, concDark);                                        // 남 (출입구 79.6 ~ 84.4)
    box((84.4 + B.x1) / 2, 0, B.z0 + t / 2, B.x1 - 84.4, H, t, concDark);
    box(82, 3.3, B.z0 + t / 2, 4.8, 1.5, t, concDark);                                                            // 출입구 위
    box((B.x0 + B.x1) / 2, H, (B.z0 + B.z1) / 2, B.x1 - B.x0 + 0.6, 0.6, B.z1 - B.z0 + 0.6, conc);               // 지붕
    // 방폭문 (반쯤 열림, 옆으로 밀린 두꺼운 강철판 + 노랑·검정 경고 띠)
    box(86.0, 0, B.z0 - 0.45, 3.6, 3.3, 0.4, { mat: flat(0x4a5054, 0.5, 0.6), u: 1, v: 1 });
    const hz = document.createElement('canvas'); hz.width = 256; hz.height = 32; const hx = hz.getContext('2d');
    for (let i = -2; i < 20; i++) { hx.fillStyle = i % 2 ? '#111' : '#e0b021'; hx.beginPath(); hx.moveTo(i * 16, 32); hx.lineTo(i * 16 + 16, 0); hx.lineTo(i * 16 + 32, 0); hx.lineTo(i * 16 + 16, 32); hx.fill(); }
    const ht = new THREE.CanvasTexture(hz); ht.colorSpace = THREE.SRGBColorSpace;
    add(scene, new THREE.PlaneGeometry(4.8, 0.3), new THREE.MeshStandardMaterial({ map: ht, roughness: 0.6 }), 82, 3.15, B.z0 - 0.02, 0, Math.PI, 0, false);
    // 표지판
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 160; const sx = sc.getContext('2d');
    sx.fillStyle = '#2a2d30'; sx.fillRect(0, 0, 512, 160); sx.fillStyle = '#e0b021'; sx.fillRect(0, 0, 18, 160);
    sx.fillStyle = '#f1efe9'; sx.font = 'bold 56px system-ui, sans-serif'; sx.fillText('BUNKER B-2', 40, 70); sx.font = 'bold 30px system-ui, sans-serif'; sx.fillStyle = '#ff8a7a'; sx.fillText('RESTRICTED AREA', 40, 124);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
    add(scene, new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshStandardMaterial({ map: st, roughness: 0.6, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.25 }), 79.2, 2.6, B.z0 - 0.03, 0, Math.PI, 0, false);
    lamps.push({ head: new THREE.Vector3(82, 4.2, B.z0 - 0.8), power: 0.8, h: 4.2, angle: 1.2, color: 0xffe2b0 });
    lamps.push({ head: new THREE.Vector3(82, 4.4, 9.5), power: 0.6, h: 4.4, angle: 1.4, color: 0xffd9a8, indoor: true });
    beacons.push(beacon(82, H + 0.9, B.z0 + 0.5), beacon(B.x0 + 0.6, H + 0.9, B.z1 - 0.6));
    roofs.push({ x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, y: H });
  }
  // 승강기 (지상 칸 · 지하 칸 같은 모양): 바닥 + 철망 벽 + 닫히는 철문(평소엔 열림)
  cars = [0, UG].map(y0 => liftCar(LF.x, y0, LF.z));
  function liftCar(x, y0, z) {
    const g = new THREE.Group(), mesh = flat(0x3d4246, 0.5, 0.7), w = LF.w, d = LF.d;
    add(g, new THREE.BoxGeometry(w, 0.12, d), flat(0x4a4f52, 0.7, 0.6), x, y0 + 0.06, z);
    for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(0.08, 3.4, d), mesh, x + s * w / 2, y0 + 1.7, z); physics.addStaticBox(x + s * w / 2, y0 + 1.7, z, 0.06, 1.7, d / 2); }
    add(g, new THREE.BoxGeometry(w, 3.4, 0.08), mesh, x, y0 + 1.7, z + d / 2); physics.addStaticBox(x, y0 + 1.7, z + d / 2, w / 2, 1.7, 0.06);
    add(g, new THREE.BoxGeometry(w + 0.2, 0.25, d + 0.2), dark, x, y0 + 3.5, z);
    for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(0.06, 3.3, 0.06), yel, x - w / 2 + 0.2 + i * (w - 0.4) / 5, y0 + 1.7, z + d / 2 - 0.08);
    // 조작반
    add(g, new THREE.BoxGeometry(0.3, 0.5, 0.12), dark, x + w / 2 - 0.15, y0 + 1.3, z - d / 2 + 0.3, 0, -Math.PI / 2, 0);
    add(g, new THREE.BoxGeometry(0.08, 0.08, 0.02), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0x30ff60, emissiveIntensity: 1 }), x + w / 2 - 0.23, y0 + 1.4, z - d / 2 + 0.3, 0, -Math.PI / 2, 0);
    scene.add(g);
    // 철문 (앞면 z - d/2): 닫힐 때 보이고 충돌
    const gate = new THREE.Group();
    for (let i = 0; i < 9; i++) add(gate, new THREE.BoxGeometry(0.05, 3.2, 0.05), yel, x - w / 2 + 0.2 + i * (w - 0.4) / 8, y0 + 1.7, z - d / 2);
    for (const y of [0.3, 1.7, 3.1]) add(gate, new THREE.BoxGeometry(w, 0.08, 0.06), yel, x, y0 + y, z - d / 2);
    gate.visible = false; gate.userData.dyn = true; scene.add(gate);
    const col = physics.addStaticBox(x, y0 + 1.7, z - d / 2, w / 2, 1.7, 0.08); col.setEnabled(false);
    return { gate, col, y0 };
  }
  interactables.push({ type: 'terminal', id: 'liftDown', pos: new THREE.Vector3(LF.x + 1.4, 1.2, LF.z - 1.2), enabled: false, label: '화물 승강기 · 지하로' });
  interactables.push({ type: 'terminal', id: 'liftUp', pos: new THREE.Vector3(LF.x + 1.4, UG + 1.2, LF.z - 1.2), enabled: false, label: '화물 승강기 · 지상으로' });

  // ═════ 지하 미사일 사일로 단지 (바닥 UG) ═════
  //   승강기 대기실(78~86, 5~13) → 남쪽 복도(80.5~83.5) → 중앙 통제 구역(76~90, -24~-12) → 서쪽 사일로(원형, 지름 18) / 동쪽 발사 통제실(90~102)
  const S = BT.silo;
  {
    const CH = 4.2, t = 0.4, wallM = PB('concrete_wall_008', 0.4, 0x7d7b74), floorM = PB('concrete_wall_008', 0.5, 0x55534e), ceilM = flat(0x3a3b3c, 0.9);
    const W = (x0, z0, x1, z1, h = CH, m = wallM) => box((x0 + x1) / 2, UG, (z0 + z1) / 2, Math.max(t, x1 - x0), h, Math.max(t, z1 - z0), m, { shadow: false });
    const F = (x0, z0, x1, z1) => { box((x0 + x1) / 2, UG - 0.5, (z0 + z1) / 2, x1 - x0, 0.5, z1 - z0, floorM, { shadow: false }); box((x0 + x1) / 2, UG + CH, (z0 + z1) / 2, x1 - x0, 0.5, z1 - z0, { mat: ceilM, u: 1, v: 1 }, { shadow: false }); };
    // 바닥·천장
    F(78, 5, 86, 15);      // 승강기 대기실 (승강기 칸 포함)
    F(80.5, -12, 83.5, 5); // 복도
    F(75, -25, 103, -12);  // 통제 구역 + 발사 통제실
    // 벽: 대기실
    W(78, 15, 86, 15); W(78, 5, 78, 15); W(86, 5, 86, 15); W(78, 5, 80.5, 5); W(83.5, 5, 86, 5);
    // 복도
    W(80.5, -12, 80.5, 5); W(83.5, -12, 83.5, 5);
    // 통제 구역 (76~90): 북벽(복도 입구 제외) · 남벽 · 서벽(사일로 통로 -19.5~-16.5 제외)
    W(75, -12, 80.5, -12); W(83.5, -12, 103, -12); W(75, -25, 103, -25);
    W(75, -25, 75, -19.5); W(75, -16.5, 75, -12);
    // 발사 통제실 경계 (x 90, 문 -19.5~-16.5) + 동벽
    W(90, -25, 90, -19.5); W(90, -16.5, 90, -12); W(103, -25, 103, -12);
    // 사일로 통로 (75 → 사일로 벽 x 75 까지 이미 맞닿음): 바닥만
    // 사일로: 원통 벽(안쪽 면) + 고리 모양 회랑 바닥 + 난간 + 구덩이 바닥 + 위쪽 닫힌 해치
    const r = S.r, cx = S.x, cz = S.z, top = UG + S.top;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, top - (UG + S.pit), 32, 1, true), new THREE.MeshStandardMaterial({ map: wallM.mat.map || null, color: 0x8a8880, roughness: 0.9, side: THREE.BackSide }));
    shaft.position.set(cx, (top + UG + S.pit) / 2, cz); scene.add(shaft);
    // 원통 벽 충돌 (동쪽 통로 자리는 비움)
    for (let i = 0; i < 20; i++) {
      const a = (i + 0.5) / 20 * Math.PI * 2, ax = Math.cos(a), az = Math.sin(a);
      if (ax > 0.93) continue;   // 동쪽(통로)
      physics.addStaticBox(cx + ax * (r + 0.3), UG + 3, cz + az * (r + 0.3), 0.3, 3.5, Math.PI * r / 20 + 0.2, -a);
    }
    // 회랑 바닥 (반지름 5.4~9 고리): 바닥 메시 + 고리 상자 충돌
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.4, r, 40, 1), new THREE.MeshStandardMaterial({ color: 0x4a4c4e, roughness: 0.7, metalness: 0.5, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(cx, UG + 0.02, cz); scene.add(ring);
    for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * Math.PI * 2; physics.addStaticBox(cx + Math.cos(a) * 7.2, UG - 0.25, cz + Math.sin(a) * 7.2, 1.9, 0.25, 1.05, -a); }
    box(76, UG - 0.5, -18, 2.4, 0.5, 3.2, floorM, { shadow: false });   // 통로 바닥
    box(76, UG + CH, -18, 2.4, 0.5, 3.2, { mat: ceilM, u: 1, v: 1 }, { shadow: false });
    // 난간 (구덩이 둘레)
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; add(scene, new THREE.BoxGeometry(0.06, 1.1, 0.06), yel, cx + Math.cos(a) * 5.45, UG + 0.55, cz + Math.sin(a) * 5.45); }
    for (const y of [0.55, 1.1]) { const tr = new THREE.Mesh(new THREE.TorusGeometry(5.45, 0.035, 6, 64), yel); tr.rotation.x = Math.PI / 2; tr.position.set(cx, UG + y, cz); scene.add(tr); }
    for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * Math.PI * 2; physics.addStaticBox(cx + Math.cos(a) * 5.45, UG + 0.6, cz + Math.sin(a) * 5.45, 0.08, 0.6, Math.PI * 5.45 / 20 + 0.1, -a); }
    // 구덩이 바닥 + 미사일
    const pitF = new THREE.Mesh(new THREE.CircleGeometry(5.4, 32), flat(0x2a2b2c, 0.9)); pitF.rotation.x = -Math.PI / 2; pitF.position.set(cx, UG + S.pit, cz); scene.add(pitF);
    const mis = new THREE.Group(), body = flat(0xd9dbd6, 0.45, 0.3), band = flat(0x2b2d30, 0.5, 0.4);
    const mb = UG + S.pit + 0.6, mh = 21;
    add(mis, new THREE.CylinderGeometry(1.25, 1.25, mh, 28), body, cx, mb + mh / 2, cz);
    add(mis, new THREE.ConeGeometry(1.25, 4.2, 28), body, cx, mb + mh + 2.1, cz);
    for (const y of [3, 9, 15]) add(mis, new THREE.CylinderGeometry(1.27, 1.27, 0.35, 28), band, cx, mb + y, cz);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; add(mis, new THREE.BoxGeometry(0.12, 2.6, 1.4), band, cx + Math.cos(a) * 1.7, mb + 1.4, cz + Math.sin(a) * 1.7, 0, -a, 0); }
    const mc = document.createElement('canvas'); mc.width = 128; mc.height = 512; const mx = mc.getContext('2d'); mx.fillStyle = '#b8321f'; mx.font = 'bold 60px system-ui'; mx.save(); mx.translate(88, 470); mx.rotate(-Math.PI / 2); mx.fillText('CHARON-7', 0, 0); mx.restore();
    const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace;
    add(mis, new THREE.CylinderGeometry(1.26, 1.26, 9, 28, 1, true, -0.4, 0.8), new THREE.MeshStandardMaterial({ map: mt, transparent: true, alphaTest: 0.3 }), cx, mb + 9, cz, 0, Math.PI, 0, false);
    // 받침 팔 (구덩이 벽 → 미사일)
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; for (const y of [4, 12]) k.rod(mis, [cx + Math.cos(a) * 5.3, mb + y, cz + Math.sin(a) * 5.3], [cx + Math.cos(a) * 1.4, mb + y, cz + Math.sin(a) * 1.4], 0.12, { mat: steel }); }
    scene.add(mis);
    // 위 해치 (두 쪽 반원판) — 발사 직전 열림
    hatchRef = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(cx + s * r, top, cz); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.6, 32, 1, false, s > 0 ? 0 : Math.PI, Math.PI), flat(0x3d4246, 0.6, 0.5)); m.position.x = -s * r; h.add(m); h.userData.dyn = true; scene.add(h); return { h, s }; });
    // 사일로 경고등 (회랑 벽 · 해치 아래)
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; beacons.push(beacon(cx + Math.cos(a) * (r - 0.4), UG + 3.6, cz + Math.sin(a) * (r - 0.4))); }
    // 조명
    for (const [x, z] of [[82, 9], [82, 0], [82, -8], [79, -18], [86, -18], [96, -18], [96, -22]]) lamps.push({ head: new THREE.Vector3(x, UG + CH - 0.1, z), power: 0.55, h: CH, angle: 1.45, color: 0xd8e6ff, indoor: true });
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; lamps.push({ head: new THREE.Vector3(cx + Math.cos(a) * 7, UG + 6, cz + Math.sin(a) * 7), power: 0.9, h: 6, angle: 1.2, color: 0xffe0c0, indoor: true }); }
    lamps.push({ head: new THREE.Vector3(cx, UG + 18, cz), power: 1.4, h: 26, angle: 0.8, color: 0xff6040, indoor: true });
    // 천장 형광등 (빛나는 판)
    const tube = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe8f0ff, emissiveIntensity: 1.4 });
    for (const [x, z, rot] of [[82, 9, 0], [82, 0, Math.PI / 2], [82, -8, Math.PI / 2], [79, -18, 0], [86, -18, 0], [96, -18, 0], [96, -22, 0]]) add(scene, new THREE.BoxGeometry(1.2, 0.05, 0.14), tube, x, UG + CH - 0.03, z, 0, rot, 0, false);
    // 통제 구역 소품: 컴퓨터 책상 · 서버 랙 · 탄약 상자 · 바리케이드
    const rack = flat(0x1c1f22, 0.5, 0.5), led = new THREE.MeshStandardMaterial({ color: 0x001a08, emissive: 0x30ff70, emissiveIntensity: 1.2 });
    for (const [x, z] of [[77, -23.4], [78.4, -23.4], [87, -23.4], [88.4, -23.4]]) { box(x, UG, z, 1.0, 2.1, 0.9, { mat: rack, u: 1, v: 1 }, { shadow: false }); add(scene, new THREE.BoxGeometry(0.7, 1.6, 0.02), led, x, UG + 1.1, z + 0.46, 0, 0, 0, false); }
    for (const [x, z, ry] of [[84, -14.2, 0], [79.5, -15, 0.3]]) { box(x, UG, z, 2.2, 0.8, 0.9, { mat: flat(0x5d6064, 0.6, 0.4), u: 1, v: 1 }, { rot: ry, shadow: false }); }
    for (const [x, z] of [[86.5, -20.5], [80, -21]]) box(x, UG, z, 1.2, 1.05, 1.2, { mat: flat(0x4a5440, 0.8), u: 1, v: 1 }, { shadow: false });
    // 발사 통제실: 콘솔 줄 + 큰 화면 (발사 카운트다운) + 발사 콘솔
    for (const z of [-15.5, -21.5]) box(96, UG, z, 6, 1.0, 1.0, { mat: flat(0x2f3336, 0.5, 0.5), u: 1, v: 1 }, { shadow: false });
    const scr = document.createElement('canvas'); scr.width = 512; scr.height = 256;
    const scrT = new THREE.CanvasTexture(scr); scrT.colorSpace = THREE.SRGBColorSpace;
    const scrM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: scrT, emissiveIntensity: 1.1 });
    add(scene, new THREE.PlaneGeometry(5.2, 2.6), scrM, 102.75, UG + 2.3, -18.5, 0, -Math.PI / 2, 0, false);
    screen = { c: scr, t: scrT, last: '' };
    box(100.4, UG, -18.5, 1.4, 1.15, 2.4, { mat: flat(0x3a3f44, 0.5, 0.5), u: 1, v: 1 }, { shadow: false });
    add(scene, new THREE.BoxGeometry(0.5, 0.04, 1.4), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff2a10, emissiveIntensity: 1.3 }), 100.0, UG + 1.18, -18.5, 0, 0, -0.5, false);
    interactables.push({ type: 'terminal', id: 'launchCon', pos: new THREE.Vector3(99.4, UG + 1.0, -18.5), enabled: false, label: '발사 저지 · 코드 입력' });
    roofs.push({ x0: 55, x1: 105, z0: -30, z1: 16, y: UG + 40 });
  }
  }

  // 붉은 경광등 (경보 때 회전하며 번쩍임)
  function beacon(x, y, z) {
    add(scene, new THREE.CylinderGeometry(0.16, 0.18, 0.25, 12), new THREE.MeshStandardMaterial({ color: 0x400806, emissive: 0xff2010, emissiveIntensity: 0.3 }), x, y, z, 0, 0, 0, false);
    const s = sprite(x, y + 0.05, z, 0xff2a14, 3.4); s.visible = false; return { s, x, y, z, ph: Math.random() * 6 };
  }
  // 경보 때 켜지는 경광등 (관제탑 · 사무소 · 야적장 조명탑)
  for (const [x, y, z] of [[-66, 3.9, 20], [-96, 3.9, 20], [-64, 18.8, -11], [-100, 18.8, -11], [76, 18.8, 8], [100, 18.8, -26], [-10, 6, 24], [26, 6, -20]]) beacons.push(beacon(x, y, z));

  // ═════ 매 프레임: 보트 흔들림 · 서치라이트 · 깜빡이 · 경광등 · 승강기 · 해치 ═════
  const S_ = { alarm: 0, t: 0, ribDrive: null, hatchOpen: 0, hatchT: 0 };
  const tmp = new THREE.Vector3();
  function update(dt, cam) {
    S_.t += dt; const t = S_.t;
    // 보트: 인트로가 위치를 몰지 않으면 계류된 채 물결에 흔들림
    if (!S_.ribDrive) bob(rib, BT.rib.x, BT.rib.z, BT.rib.yaw, t, 0.6);
    if (fast) bob(fast, BT.boat.x, BT.boat.z, Math.PI - 0.04, t + 2, 0.6);
    // 서치라이트: 좌우로 천천히 (경보 땐 3배 빠르게, 붉게)
    const sp = 1 + S_.alarm * 2.2;
    for (const L2 of lights) {
      L2.t += dt * sp;
      const yaw = L2.base + Math.sin(L2.t * L2.speed * 2) * L2.sweep, pitch = -L2.tilt + Math.sin(L2.t * L2.speed * 1.3 + 1) * 0.06;
      L2.head.rotation.set(pitch, yaw, 0, 'YXZ');
      // 바닥에 비친 자리 (y = 0 평면)
      const dir = tmp.set(0, 0, -1).applyEuler(L2.head.rotation);
      const d = dir.y < -0.05 ? Math.min(L2.len, L2.y / -dir.y) : L2.len;
      L2.pool.position.set(L2.x + dir.x * d, 0.06, L2.z + dir.z * d); L2.pool.scale.setScalar(1.2 + d * 0.07);
      L2.pool.visible = dir.y < -0.05 && d < L2.len;
      const c = S_.alarm ? 0xff8a70 : 0xcfe2ff; if (L2.beamM.color.getHex() !== c) { L2.beamM.color.setHex(c); L2.pool.material.color.setHex(S_.alarm ? 0xff6a50 : 0xb8ccee); }
      L2.beamM.opacity = 0.14 + S_.alarm * 0.05;
    }
    for (const b of blink) b.visible = (t % 1.6) < 0.8;
    for (const b of beacons) {
      b.s.visible = S_.alarm > 0;
      if (S_.alarm) { const k2 = Math.max(0, Math.cos(t * 7 + b.ph)); b.s.material.opacity = 0.25 + k2 * 0.75; b.s.scale.setScalar(2 + k2 * 3.5); }
    }
    // 사일로 해치 (발사 준비 때 열림)
    if (S_.hatchT !== S_.hatchOpen) { S_.hatchT += Math.sign(S_.hatchOpen - S_.hatchT) * Math.min(Math.abs(S_.hatchOpen - S_.hatchT), dt * 0.12); for (const { h, s } of hatchRef) h.rotation.z = -s * S_.hatchT * 1.4; }
    // 발사 통제실 화면
    if (screen) drawScreen();
  }
  function bob(o, x, z, yaw, t, k2) {
    o.position.set(x, WATER_Y - 0.12 + Math.sin(t * 1.3) * 0.05 * k2, z);
    o.rotation.set(Math.sin(t * 0.9) * 0.025 * k2, yaw, Math.sin(t * 1.1 + 1) * 0.035 * k2);
  }
  // 큰 화면: 상태 글 (state.screen = { title, sub, red })
  function drawScreen() {
    const st = S_.screen || { title: 'CHARON-7 · STANDBY', sub: 'SILO 02 · LAUNCH CONTROL', red: false };
    const key = st.title + st.sub + st.red;
    if (key === screen.last) return; screen.last = key;
    const x = screen.c.getContext('2d');
    x.fillStyle = st.red ? '#2a0504' : '#04121a'; x.fillRect(0, 0, 512, 256);
    x.strokeStyle = st.red ? '#ff4a30' : '#3fb0ff'; x.lineWidth = 4; x.strokeRect(8, 8, 496, 240);
    x.fillStyle = st.red ? '#ff6a50' : '#7fd0ff'; x.font = 'bold 28px ui-monospace, monospace'; x.fillText(st.sub, 26, 54);
    x.fillStyle = '#fff'; x.font = 'bold 64px ui-monospace, monospace'; x.fillText(st.title, 26, 160);
    screen.t.needsUpdate = true;
  }

  return {
    BT, rib, rope, wake, wakeMat, fast, exfilGlow, cars, roofs, update, state: S_,
    // 승강기 철문 닫기/열기 (지상·지하 둘 다)
    gates(closed) { for (const c of cars) { c.gate.visible = closed; c.col.setEnabled(closed); } },
    setAlarm(on) { S_.alarm = on ? 1 : 0; },
    setScreen(title, sub, red) { S_.screen = { title, sub, red }; },
    openHatch(on) { S_.hatchOpen = on ? 1 : 0; },
  };
}

// 고속단정(RHIB): V자 선체 + U자 공기 튜브 + 조종석·좌석 + 레이더 아치 + 선외기 2기 (뱃머리 +x)
export function rhibModel(flat, k, hull = 0x3a4046) {
  const g = new THREE.Group();
  const hullM = flat(hull, 0.55, 0.25), botM = flat(0x1e2226, 0.7, 0.1), tubeM = flat(0x22252a, 0.85, 0.02), deckM = flat(0x454c52, 0.9, 0.1);
  const conM = flat(0x4b5258, 0.5, 0.3), blk = flat(0x141618, 0.5, 0.3), steel = flat(0xa9aeb2, 0.3, 0.85), seat = flat(0x1f2124, 0.9);
  hullM.side = botM.side = deckM.side = THREE.DoubleSide;
  const N = 16, secs = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, X = -3.4 + t * 7.0, b = Math.max(0, (t - 0.5) / 0.5), half = 1.0 * (1 - b * b * 0.94);
    secs.push([[X, 0.24 + b * 0.16, -half], [X, -0.16 + b * 0.3, -half * 0.84], [X, -0.44 + b * b * 0.62, 0], [X, -0.16 + b * 0.3, half * 0.84], [X, 0.24 + b * 0.16, half]]);
  }
  const mk = (fn) => { const p = []; fn((a, b, c) => p.push(...a, ...b, ...c)); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals(); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return geo; };
  const sideG = mk(tri => { for (let i = 0; i < N; i++) for (const j of [0, 3]) { const A = secs[i][j], B = secs[i + 1][j], C = secs[i + 1][j + 1], D = secs[i][j + 1]; tri(A, B, C); tri(A, C, D); } });
  const botG = mk(tri => { for (let i = 0; i < N; i++) for (const j of [1, 2]) { const A = secs[i][j], B = secs[i + 1][j], C = secs[i + 1][j + 1], D = secs[i][j + 1]; tri(A, B, C); tri(A, C, D); }
    const s = secs[0]; tri(s[0], s[1], s[2]); tri(s[0], s[2], s[3]); tri(s[0], s[3], s[4]); });
  const deckG = mk(tri => { for (let i = 0; i < N; i++) { const y = 0.14, a = secs[i], b = secs[i + 1]; const A = [a[0][0], y, a[0][2] * 0.96], B = [b[0][0], y, b[0][2] * 0.96], C = [b[4][0], y, b[4][2] * 0.96], D = [a[4][0], y, a[4][2] * 0.96]; tri(A, B, C); tri(A, C, D); } });
  add(g, sideG, hullM); add(g, botG, botM); add(g, deckG, deckM, 0, 0, 0, 0, 0, 0, false);
  const path = new THREE.CatmullRomCurve3([[-3.45, 0.44, -1.0], [-1.5, 0.44, -1.03], [0.6, 0.46, -1.0], [2.2, 0.52, -0.72], [3.25, 0.62, -0.28], [3.45, 0.66, 0], [3.25, 0.62, 0.28], [2.2, 0.52, 0.72], [0.6, 0.46, 1.0], [-1.5, 0.44, 1.03], [-3.45, 0.44, 1.0]].map(p => new THREE.Vector3(...p)));
  add(g, new THREE.TubeGeometry(path, 80, 0.27, 14, false), tubeM);
  for (const s of [-1, 1]) {
    const c = new THREE.CylinderGeometry(0.27, 0.16, 0.34, 14); c.rotateZ(Math.PI / 2); add(g, c, tubeM, -3.62, 0.44, s * 1.0);
    add(g, new THREE.BoxGeometry(1.4, 0.06, 0.02), flat(0xd9601e, 0.6), -1.4, 0.5, s * 1.3, 0, 0, 0, false);
    for (let i = 0; i < 7; i++) add(g, new THREE.TorusGeometry(0.06, 0.012, 4, 8, Math.PI), blk, -2.8 + i * 0.85, 0.62, s * 1.12, 0, 0, 0, false);
  }
  add(g, new THREE.BoxGeometry(0.85, 0.85, 0.8), conM, -0.1, 0.57, 0);
  add(g, new THREE.BoxGeometry(0.5, 0.06, 0.78), blk, 0.2, 1.0, 0, 0, 0, -0.45);
  add(g, new THREE.BoxGeometry(0.04, 0.42, 0.78), new THREE.MeshStandardMaterial({ color: 0x9fb2c0, roughness: 0.05, transparent: true, opacity: 0.35 }), 0.3, 1.25, 0, 0, 0, -0.5);
  add(g, new THREE.TorusGeometry(0.16, 0.02, 6, 18), blk, -0.42, 1.05, 0, 0, Math.PI / 2, 0.35);
  add(g, new THREE.BoxGeometry(0.24, 0.14, 0.02), new THREE.MeshStandardMaterial({ color: 0x0a1218, emissive: 0x3fa0ff, emissiveIntensity: 0.7 }), 0.1, 1.06, 0.22, 0, 0, -0.45);
  k.rod(g, [-0.6, 1.0, -0.45], [-0.6, 1.0, 0.45], 0.02, { mat: steel });
  for (const zz of [-0.3, 0.3]) { add(g, new THREE.BoxGeometry(0.42, 0.5, 0.38), blk, -1.25, 0.39, zz); add(g, new THREE.BoxGeometry(0.46, 0.16, 0.42), seat, -1.25, 0.72, zz); add(g, new THREE.BoxGeometry(0.1, 0.42, 0.42), seat, -1.5, 0.95, zz); }
  add(g, new THREE.BoxGeometry(0.9, 0.42, 0.8), conM, 1.25, 0.35, 0); add(g, new THREE.BoxGeometry(0.92, 0.1, 0.82), seat, 1.25, 0.6, 0);
  for (const s of [-1, 1]) k.rod(g, [-2.5, 0.14, s * 0.78], [-2.35, 2.0, s * 0.6], 0.035, { mat: steel });
  k.rod(g, [-2.35, 2.0, -0.62], [-2.35, 2.0, 0.62], 0.035, { mat: steel });
  add(g, new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20), flat(0xe8e8e2, 0.4), -2.35, 2.12, 0);
  const navG = new THREE.MeshBasicMaterial({ color: 0x66ff88 }), navR = new THREE.MeshBasicMaterial({ color: 0xff4040 });
  add(g, new THREE.SphereGeometry(0.06, 8, 6), navG, -2.35, 2.3, 0, 0, 0, 0, false);
  add(g, new THREE.SphereGeometry(0.04, 8, 6), navR, 2.95, 0.85, -0.42, 0, 0, 0, false); add(g, new THREE.SphereGeometry(0.04, 8, 6), navG, 2.95, 0.85, 0.42, 0, 0, 0, false);
  for (const zz of [-0.42, 0.42]) {
    add(g, new THREE.BoxGeometry(0.5, 0.55, 0.42), blk, -3.75, 0.82, zz);
    add(g, new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), blk, -3.75, 1.09, zz).scale.set(1.05, 0.6, 0.9);
    add(g, new THREE.BoxGeometry(0.2, 0.9, 0.12), blk, -3.78, 0.15, zz);
    add(g, new THREE.BoxGeometry(0.42, 0.05, 0.2), blk, -3.74, -0.26, zz);
  }
  add(g, new THREE.BoxGeometry(0.6, 0.35, 0.4), flat(0x2f3a2a, 0.9), 0.4, 0.32, -0.55, 0, 0.3, 0); add(g, new THREE.BoxGeometry(0.5, 0.3, 0.38), flat(0x2a2d30, 0.9), 0.55, 0.3, 0.5, 0, -0.2, 0);
  return g;
}
