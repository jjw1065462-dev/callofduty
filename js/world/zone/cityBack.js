// 도심 배경: 맵 밖 도시 (충돌 없음 · 그림자 없음) — 장벽 너머로 길 격자 + 무너진 건물 블록이 850m 까지, 멀리 연기 기둥
//   하늘에서 내려다볼 때 진짜 도시처럼: 층 · 창문 무늬 · 옥상 · 무너진 윗단
import * as THREE from 'three';
import { mergeGeometries } from '../../../lib/jsm/utils/BufferGeometryUtils.js';

export function cityBack(scene, { rand, HALF, RZ, LITE, puffs }) {
  const rr = (a, b) => a + rand() * (b - a), pick = (a) => a[Math.floor(rand() * a.length)];
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g2 = cv.getContext('2d');
  const ec = document.createElement('canvas'); ec.width = ec.height = 256; const e2 = ec.getContext('2d');
  g2.fillStyle = '#8e8a84'; g2.fillRect(0, 0, 256, 256); e2.fillStyle = '#000'; e2.fillRect(0, 0, 256, 256);
  // 4층 × 4칸 (한 장 = 너비 14m · 높이 13.2m)
  for (let fl = 0; fl < 4; fl++) {
    g2.fillStyle = 'rgba(60,58,55,.35)'; g2.fillRect(0, fl * 64 + 56, 256, 8);   // 층 띠
    for (let bay = 0; bay < 4; bay++) {
      const x = bay * 64 + 12, y = fl * 64 + 14, r = rand();
      g2.fillStyle = r < 0.45 ? '#0f0e0d' : r < 0.6 ? '#46413a' : '#23272b'; g2.fillRect(x, y, 40, 34);   // 깨져 뻥 뚫린 창 · 막은 창 · 남은 유리
      if (r >= 0.45) { g2.fillStyle = 'rgba(255,255,255,.06)'; g2.fillRect(x, y, 40, 4); }
      // 그을음: 창 위로 번진 검은 자국
      if (rand() < 0.35) { const gr = g2.createLinearGradient(0, y, 0, y - 26); gr.addColorStop(0, 'rgba(20,18,16,.75)'); gr.addColorStop(1, 'rgba(20,18,16,0)'); g2.fillStyle = gr; g2.fillRect(x - 4, y - 26, 48, 26); }
      if (rand() < 0.012) { e2.fillStyle = '#ff7a2a'; e2.fillRect(x + 4, y + 14, 32, 18); }   // 아주 드물게 안에서 타는 불
    }
  }
  // 포탄 구멍: 벽이 뜯겨 나간 들쭉날쭉한 검은 구멍 + 둘레 벽돌색
  for (let i = 0; i < 7; i++) {
    const cx = rand() * 256, cy = 20 + rand() * 220, R0 = 10 + rand() * 22;
    for (const [col, k] of [['#7a5a48', 1.35], ['#0c0b0a', 1]]) {
      g2.fillStyle = col; g2.beginPath();
      for (let a = 0; a < 14; a++) { const t = a / 14 * Math.PI * 2, rr2 = R0 * k * (0.6 + rand() * 0.6); g2.lineTo(cx + Math.cos(t) * rr2, cy + Math.sin(t) * rr2 * 0.8); }
      g2.closePath(); g2.fill();
    }
  }
  g2.fillStyle = '#4c4945'; g2.fillRect(0, 0, 8, 8);   // 옥상 (UV 0,0 구석)
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
  const emap = new THREE.CanvasTexture(ec); emap.colorSpace = THREE.SRGBColorSpace; emap.wrapS = emap.wrapT = THREE.RepeatWrapping;
  const cityM = new THREE.MeshLambertMaterial({ map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 0.9 });
  // 건물 틀: 크기마다 UV 를 창문 격자에 맞춤 (윗면은 옥상 색)
  const tmpl = (w, h, d, y0 = 0) => {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
    const uv = g.attributes.uv, fw = [d, d, 0, 0, w, w];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (!fw[f]) { uv.setXY(i, 0.01, 0.99); continue; } uv.setXY(i, uv.getX(i) * fw[f] / 14, (uv.getY(i) * h + y0) / 13.2); }
    return g;
  };
  // 무너진 건물: 아래 몇 층만 남은 몸통 + 위로 얇은 벽 조각(계단처럼 깨진 윗단) · 드러난 바닥판 · 앙상한 기둥 · 매달린 바닥판
  //   멀리서 봐도 윤곽이 들쭉날쭉하고 하늘이 비쳐 보이게 (두꺼운 덩어리는 남기지 않음)
  const FH = 3.3, flat = (g) => { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.01, 0.99); return g; };
  const ruinTmpl = (w, h, d) => {
    const base = Math.max(2 * FH, Math.round(h * rr(0.42, 0.82) / FH) * FH), parts = [tmpl(w, base, d)];
    const top = h - base;
    // 벽 조각: 귀퉁이에서 두 면을 따라 (ㄱ자), 끝으로 갈수록 낮게 계단처럼 부서짐
    const nFrag = top > 8 ? 1 + (rand() < 0.6 ? 1 : 0) : (rand() < 0.6 ? 1 : 0);
    for (let f = 0; f < nFrag; f++) {
      const qx = rand() < 0.5 ? -1 : 1, qz = rand() < 0.5 ? -1 : 1, H0 = top * rr(0.45, 1);
      for (const along of ['x', 'z']) {
        const L = (along === 'x' ? w : d) * rr(0.3, 0.6), segs = 3 + Math.floor(rand() * 2), t = rr(0.5, 0.9);
        for (let k = 0; k < segs; k++) {
          const sh = Math.max(1.2, H0 * (1 - k / segs * rr(0.7, 1.1)) + rr(-1.5, 1.5)), sl = L / segs;
          const g = along === 'x' ? tmpl(sl, sh, t, base) : tmpl(t, sh, sl, base);
          const off = (k + 0.5) * sl;
          if (along === 'x') g.translate(qx * (w / 2 - off), base, qz * (d / 2 - t / 2)); else g.translate(qx * (w / 2 - t / 2), base, qz * (d / 2 - off));
          parts.push(g);
        }
      }
      // 조각 안쪽으로 드러난 바닥판 (층마다, 위로 갈수록 짧게)
      for (let y = base + FH; y < base + H0 - 1; y += FH) {
        if (rand() < 0.3) continue;
        const k2 = 1 - (y - base) / (H0 + 1), sw = w * rr(0.2, 0.45) * (0.5 + k2), sd = d * rr(0.2, 0.45) * (0.5 + k2);
        const g = flat(new THREE.BoxGeometry(sw, 0.3, sd)); g.translate(qx * (w / 2 - sw / 2), y, qz * (d / 2 - sd / 2)); parts.push(g);
      }
    }
    // 앙상한 기둥 몇 개
    for (let k = 0; k < 2 + Math.floor(rand() * 3); k++) {
      const ph = top * rr(0.1, 0.7) + 1; if (ph < 1.5) continue;
      const g = flat(new THREE.BoxGeometry(0.55, ph, 0.55)); g.translate(rr(-w / 2 + 1, w / 2 - 1), base + ph / 2, rr(-d / 2 + 1, d / 2 - 1)); parts.push(g);
    }
    // 꺾여 매달린 바닥판
    for (let k = 0; k < 2; k++) if (rand() < 0.7) {
      const sw = w * rr(0.3, 0.6), g = flat(new THREE.BoxGeometry(sw, 0.4, rr(2, 4))); g.translate(0, 0, 1.2);
      g.rotateX(rr(0.3, 0.9)); g.rotateY(rand() < 0.5 ? 0 : Math.PI); g.translate(rr(-w / 4, w / 4), base - 0.2, (rand() < 0.5 ? 1 : -1) * d / 2); parts.push(g);
    }
    // 몸통 꼭대기 잔해 턱 (평평한 지붕 선을 깸)
    for (let k = 0; k < 3; k++) { const g = flat(new THREE.BoxGeometry(rr(2, w * 0.4), rr(0.8, 2.5), rr(2, d * 0.4))); g.rotateY(rand() * 3); g.rotateX(rr(-0.25, 0.25)); g.translate(rr(-w / 3, w / 3), base + 0.4, rr(-d / 3, d / 3)); parts.push(g); }
    return mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g));
  };
  // 같은 크기라도 판마다 모양이 다르게 무너진 틀 3가지
  const RUIN_VARS = 2;
  const SIZES = [[24, 19.8, 18], [16, 26.4, 16], [30, 13.2, 22], [18, 9.9, 16], [22, 42.9, 22], [36, 16.5, 28], [20, 59.4, 20]];
  const lists = SIZES.map(() => []), lists2 = SIZES.map(() => Array.from({ length: RUIN_VARS }, () => [])), roofs = [], ruinsT = [], mounds = [];
  const E2 = LITE ? 580 : 860, STEP = 110, STR = 18;
  const blocked = (x, z) => (Math.abs(x) < HALF + 16 && z > RZ - 6 && z < HALF + 16) || (Math.abs(z - 240) < 24 && Math.abs(x) < HALF + 50) || (z < RZ + 4 && z > RZ - 84);   // 플레이 구역 · 강
  const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), ts = new THREE.Vector3(1, 1, 1), tp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let bx = -E2; bx < E2; bx += STEP) for (let bz = -E2; bz < E2; bz += STEP) {
    const cx = bx + STEP / 2, cz = bz + STEP / 2, dc = Math.hypot(cx, cz);
    if (dc > E2 + 40) continue;
    const B = STEP - STR;
    // 블록 안을 2×2 ~ 3×3 칸으로 나눠 건물 (바깥일수록 높고 빽빽)
    const n = dc > 520 ? 3 : 2, cell = B / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = bx + STR / 2 + (i + 0.5) * cell + rr(-3, 3), z = bz + STR / 2 + (j + 0.5) * cell + rr(-3, 3);
      if (blocked(x, z) || rand() < 0.12) continue;
      let t = Math.floor(rand() * SIZES.length); if (dc < 420 && SIZES[t][1] > 40 && rand() < 0.7) t = Math.floor(rand() * 4);
      const [w, h, d] = SIZES[t]; if (Math.max(w, d) > cell + 6) continue;
      const ry = Math.floor(rand() * 4) * Math.PI / 2, roll = rand();
      if (roll < 0.14) { mounds.push([x, z, w, d]); continue; }   // 다 무너져 잔해 더미만
      tq.setFromAxisAngle(up, ry); tp.set(x, 0, z); tm.compose(tp, tq, ts);
      const col = pick([0x9c968c, 0x8c8478, 0x7a756e, 0xa69c8c, 0x857868, 0x6e6a64, 0x928a80]);   // 그을려 칙칙한 벽
      if (h <= 45 && roll < 0.55) { lists[t].push([tm.clone(), col]); if (rand() < 0.4) ruinsT.push([x, h, z, w, d]); }   // 낮은 건물만 가끔 겉이 버팀 (옥상에 잔해)
      else lists2[t][Math.floor(rand() * RUIN_VARS)].push([tm.clone(), col]);
    }
  }
  SIZES.forEach(([w, h, d], t) => {
    for (const [L2, geo] of [[lists[t], () => tmpl(w, h, d)], ...lists2[t].map(l => [l, () => ruinTmpl(w, h, d)])]) {
      if (!L2.length) continue;
      const im = new THREE.InstancedMesh(geo(), cityM, L2.length);
      L2.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(c)); });
      im.instanceColor.needsUpdate = true; im.castShadow = false; im.receiveShadow = false; im.computeBoundingSphere(); scene.add(im);
    }
  });
  // 잔해 더미 (건물이 통째로 무너진 자리) + 길에 쏟아진 잔해 · 버려진 차 덩어리
  const MG = [];
  for (const [x, z, w, d] of mounds) for (let k = 0; k < 7; k++) {
    const g = new THREE.BoxGeometry(rr(4, w * 0.6), rr(1.5, 6), rr(4, d * 0.6)); g.rotateX(rr(-0.3, 0.3)); g.rotateZ(rr(-0.3, 0.3)); g.rotateY(rand() * 3);
    g.translate(x + rr(-w / 3, w / 3), rr(0, 1.5), z + rr(-d / 3, d / 3)); MG.push(g);
  }
  for (let i = 0; i < (LITE ? 140 : 260); i++) {
    const v = Math.round(rr(-E2, E2) / STEP) * STEP, t = rr(-E2, E2), onX = rand() < 0.5, x = onX ? t : v + rr(-6, 6), z = onX ? v + rr(-6, 6) : t;
    if (blocked(x, z) || Math.hypot(x, z) < HALF + 30) continue;
    const car = rand() < 0.3, g = car ? new THREE.BoxGeometry(1.9, 1.3, 4.3) : new THREE.BoxGeometry(rr(1.5, 5), rr(0.6, 2.2), rr(1.5, 5));
    g.rotateY(rand() * 3); if (!car) g.rotateX(rr(-0.4, 0.4)); g.translate(x, car ? 0.6 : 0.3, z); MG.push(g);
  }
  if (MG.length) { const mm = new THREE.Mesh(mergeBoxes(MG), new THREE.MeshLambertMaterial({ color: 0x5c5650 })); mm.matrixAutoUpdate = false; scene.add(mm); }
  // 멀리 피어오르는 연기 기둥 (판마다 몇 곳) — 아래는 불빛
  for (let c = 0; c < (LITE ? 5 : 9); c++) {
    const a = rand() * Math.PI * 2, R1 = rr(HALF + 110, E2 - 160), x = Math.cos(a) * R1, z = Math.sin(a) * R1, h = rr(110, 190), lean = rr(30, 80); if (blocked(x, z)) continue;
    puffs.smoke(x, 8, z, { h, s0: 16, s1: 78, lean: [lean, lean * 0.3], n: 13, a: 0.5, sp: 0.012 }); puffs.fire(x, 6, z, { s: 13, n: 4 });
  }
  const RG = [];
  for (const [x, y, z, w, h, d] of roofs) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); RG.push(g); }
  for (const [x, y, z, w, d] of ruinsT) for (let k = 0; k < 3; k++) { const g = new THREE.BoxGeometry(rr(3, w * 0.5), rr(1, 3.5), rr(3, d * 0.5)); g.rotateY(rand() * 3); g.translate(x + rr(-w / 3, w / 3), y + 0.8, z + rr(-d / 3, d / 3)); RG.push(g); }
  const roofMesh = new THREE.Mesh(mergeBoxes(RG), new THREE.MeshLambertMaterial({ color: 0x55514c })); roofMesh.matrixAutoUpdate = false; scene.add(roofMesh);
  // 길 격자 (아스팔트 띠 + 가운데 흐린 차선)
  const RD = [];
  for (let v = -E2; v <= E2; v += STEP) {
    for (const [x0, x1] of [[-E2, -HALF - 20], [HALF + 20, E2]]) { const g = new THREE.BoxGeometry(x1 - x0, 0.1, STR); g.translate((x0 + x1) / 2, -0.02, v); if (v < RZ - 86 || v > RZ + 12) RD.push(g); const g2_ = new THREE.BoxGeometry(STR, 0.1, x1 - x0); g2_.translate(v, -0.02, (x0 + x1) / 2); RD.push(g2_); }
    if (Math.abs(v) < HALF + 20) { const g = new THREE.BoxGeometry(STR, 0.1, E2 - HALF - 20); g.translate(v, -0.02, (HALF + 20 + E2) / 2); RD.push(g); const g3 = new THREE.BoxGeometry(STR, 0.1, E2 + RZ - 80); g3.translate(v, -0.02, (-E2 + RZ - 80) / 2); RD.push(g3); }
  }
  const roadM = new THREE.Mesh(mergeBoxes(RD), new THREE.MeshLambertMaterial({ color: 0x2c2c2e })); roadM.matrixAutoUpdate = false; scene.add(roadM);
}

function mergeBoxes(list) {
  let n = 0, ni = 0; for (const g of list) { n += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const g of list) { P.set(g.attributes.position.array, vo * 3); N.set(g.attributes.normal.array, vo * 3); const idx = g.index.array; for (let i = 0; i < idx.length; i++) I[io + i] = idx[i] + vo; vo += g.attributes.position.count; io += idx.length; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}
