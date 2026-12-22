// 1인칭 팔 모델: 실제 사람 팔 — 전술 장갑(가죽 손바닥·원단 손등·너클 패드·벨크로) + 걷어 올린 멀티캠 소매 아래 맨 팔뚝(뼈 돌기·근육·핏줄)
// 손가락 3마디 + 엄지 관절 + 손목 관절 → 포즈(열린 손, 주먹, 집기, 포인트, 엄지, 흔들기, 총 파지)를 섞어서 애니메이션 가능.
//
// 손 로컬 좌표: 손바닥이 -y, 손가락이 -z, 손목이 +z, 손등이 +y. side=1 오른손(엄지가 -x), -1 왼손.
import * as THREE from 'three';

const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// [3마디 길이], 반지름, 뿌리 z 보정
export const FINGERS = [
// 길이: 중지 > 약지 > 검지 > 새끼 (엄지는 따로)
  { lens: [0.0375, 0.0228, 0.0182], r: 0.0091, dz: 0.002 },   // 검지
  { lens: [0.041, 0.0255, 0.019], r: 0.0096, dz: 0 },         // 중지
  { lens: [0.039, 0.0242, 0.0185], r: 0.0092, dz: 0.003 },    // 약지
  { lens: [0.0305, 0.0192, 0.0162], r: 0.0083, dz: 0.008 },   // 새끼
];
// 손바닥 길이 배율: 손목(z=0.05)을 기준으로 손바닥을 줄임. 설계값(FBASE0 등)은 원래 크기 기준
export const PALM_K = 0.9;
const ZJ0 = 0.05, pk = (z) => ZJ0 + (z - ZJ0) * PALM_K;
const FBASE0 = 0.047;
export const FBASE = -pk(-FBASE0), FAXIS_Y = -0.003;
const THUMB = [[0.026, 0.0138], [0.024, 0.0127], [0.02, 0.0117]];   // 짧고 굵은 엄지

// 포즈: curl[손가락][마디] (도), spread (손가락 사이 벌림, 도), thumb [벌림, 굽힘(손바닥 쪽), 마디 굽힘]
export const HAND_POSES = {
  relaxed:  { curl: [[16, 22, 12], [20, 26, 14], [24, 28, 16], [28, 30, 18]], spread: 2, thumb: [32, 14, 12] },
  open:     { curl: [[3, 4, 2], [2, 3, 2], [3, 4, 2], [5, 5, 3]], spread: 6, thumb: [40, -2, 6] },
  fist:     { curl: [[86, 100, 62], [88, 102, 64], [90, 102, 64], [92, 100, 62]], spread: 0, thumb: [10, 46, 42] },
  grab:     { curl: [[36, 48, 34], [32, 46, 32], [36, 50, 34], [42, 52, 36]], spread: 3, thumb: [40, 32, 18] },
  point:    { curl: [[0, 3, 1], [88, 102, 64], [90, 102, 64], [92, 100, 62]], spread: 1, thumb: [10, 44, 36] },
  thumbsUp: { curl: [[84, 98, 60], [88, 102, 64], [90, 102, 64], [92, 100, 62]], spread: 0, thumb: [62, -30, -4] },
  wave:     { curl: [[1, 2, 1], [0, 1, 1], [1, 2, 1], [3, 3, 2]], spread: 11, thumb: [52, -6, 2] },
};
// 반지름 rho 원통을 따라 감기는 3마디 굽힘 (도)
export const wrapCurl = (lens, rho) => {
  const a = lens.map(l => 2 * Math.asin(Math.min(1, l / (2 * rho))));
  return [a[0] / 2, (a[0] + a[1]) / 2, (a[1] + a[2]) / 2].map(x => x / DEG);
};
// 원통(반지름 R)을 쥔 포즈. over: 덮어쓸 값 { curl:[손가락별 or null], thumb, spread }
export function gripPose(R, over = {}) {
  const curl = FINGERS.map((f, i) => (over.curl && over.curl[i]) || wrapCurl(f.lens, R + f.r * 1.1 + 0.0015));
  return { curl, spread: (over.spread ?? 1) + 1.5, thumb: over.thumb || [20, 40, 20] };   // +1.5°: 손가락 사이가 아주 살짝 떨어지게
}
export function lerpPose(a, b, t) {
  const l = (x, y) => x + (y - x) * t;
  return { curl: a.curl.map((f, i) => f.map((c, k) => l(c, b.curl[i][k]))), spread: l(a.spread, b.spread), thumb: a.thumb.map((c, k) => l(c, b.thumb[k])) };
}

// 전투복 원단 (립스탑): 실 올이 보이는 바탕 + 5mm 격자로 굵은 실을 박은 짜임 + 색 얼룩 · 바랜 자국
// 텍스처 한 장 = 약 4cm (팔 UV 가 m 단위라 repeat 24)
let CLOTH = null;
export function clothMaterial() {
  if (CLOTH) return CLOTH;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const H = new Float32Array(N * N), A = new Float32Array(N * N);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const val = []; for (let i = 0; i < 64 * 64; i++) val.push(rnd());
  const smoothN = (x, y, cell) => {   // 반복되는 값 잡음 (cell 픽셀 간격)
    const gx = x / cell, gy = y / cell, X = Math.floor(gx), Y = Math.floor(gy), fx = gx - X, fy = gy - Y, n = N / cell;
    const g = (i, j) => val[(((Y + j) % n + n) % n) * 64 + (((X + i) % n + n) % n)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (g(0, 0) * (1 - sx) + g(1, 0) * sx) * (1 - sy) + (g(0, 1) * (1 - sx) + g(1, 1) * sx) * sy;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    // 평직: 씨실 · 날실이 번갈아 올라옴
    const wv = ((x >> 1) + (y >> 1)) & 1 ? Math.sin((x % 2 + 0.5) * Math.PI / 2) : Math.sin((y % 2 + 0.5) * Math.PI / 2);
    const g = 18, dx = Math.min(x % g, g - x % g), dy = Math.min(y % g, g - y % g);
    const rip = Math.max(Math.exp(-dx * dx / 1.1), Math.exp(-dy * dy / 1.1));   // 격자 굵은 실 (볼록)
    const fib = rnd();
    H[y * N + x] = 0.45 * wv + 0.3 * rip + 0.2 * fib;
    A[y * N + x] = 0.84 + 0.1 * smoothN(x, y, 64) + 0.05 * smoothN(x, y, 16) + 0.04 * fib - 0.02 * rip + 0.03 * wv;
  }
  const img = cv.getContext('2d').createImageData(N, N), d = img.data;
  const base = [74, 78, 60];   // 레인저 그린
  for (let i = 0; i < N * N; i++) { const k = A[i]; d[i * 4] = base[0] * k; d[i * 4 + 1] = base[1] * k; d[i * 4 + 2] = base[2] * k; d[i * 4 + 3] = 255; }
  cv.getContext('2d').putImageData(img, 0, 0);
  const nc = document.createElement('canvas'); nc.width = nc.height = N; const ni = nc.getContext('2d').createImageData(N, N), nd = ni.data;
  const rc = document.createElement('canvas'); rc.width = rc.height = N; const ri = rc.getContext('2d').createImageData(N, N), rd = ri.data;
  const h = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const sx = (h(x + 1, y) - h(x - 1, y)) * 1.6, sy = (h(x, y + 1) - h(x, y - 1)) * 1.6, l = Math.hypot(sx, sy, 1), i = (y * N + x) * 4;
    nd[i] = (-sx / l * 0.5 + 0.5) * 255; nd[i + 1] = (sy / l * 0.5 + 0.5) * 255; nd[i + 2] = (1 / l * 0.5 + 0.5) * 255; nd[i + 3] = 255;
    const r = 0.86 + 0.1 * (1 - H[y * N + x]) ; rd[i] = rd[i + 1] = rd[i + 2] = Math.min(255, r * 255); rd[i + 3] = 255;
  }
  nc.getContext('2d').putImageData(ni, 0, 0); rc.getContext('2d').putImageData(ri, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 24); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  CLOTH = new THREE.MeshPhysicalMaterial({ map: tex(cv, true), normalMap: tex(nc), roughnessMap: tex(rc), roughness: 1, sheen: 0.55, sheenRoughness: 0.85, sheenColor: new THREE.Color(0x6d7058) });
  CLOTH.normalScale.set(0.4, 0.4);
  return CLOTH;
}

export function makeArms(L, { player = false } = {}) {
  // 피부: 밝은 바탕 텍스처(모공·잔주름) × 정점 색(손등/손바닥/너클/손톱/핏줄 색 차이) + 붉은 산란광 느낌(sheen)
  const st = L.textures('skin');
  const rep = (t, k) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(k, k); return c; };
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: rep(st.map, 26), normalMap: rep(st.normal, 26), roughnessMap: rep(st.rough, 26), roughness: 1, vertexColors: true,
    sheen: 0.1, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xb98a72),
  });
  skinMat.normalScale.set(0.7, 0.7);
  const gt = L.textures('gloveFabric');
  const gloveMat = new THREE.MeshStandardMaterial({
    map: rep(gt.map, 34), normalMap: rep(gt.normal, 34), roughnessMap: rep(gt.rough, 34), roughness: 1, vertexColors: true,
  });
  const shirt = clothMaterial();   // 대원 전투복: 레인저 그린 립스탑 원단 (올 · 격자 짜임 · 천의 부드러운 광택)
  const M = { glove: gloveMat, skin: skinMat, sleeve: L.get('multicam', { repeat: [5, 5] }), shirt };

  const G = (x, s) => Math.exp(-(x * x) / (2 * s * s));
  const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  const sp = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  const TAU = Math.PI * 2;
  const angDiff = (a, b) => { const q = Math.abs(a - b) % TAU; return Math.min(q, TAU - q); };

  // 피부 색 (sRGB 로 적고 선형으로 변환됨)
  const C = (s) => new THREE.Color(s);
  const TONE = {
    back: C('#a27a64'), palm: C('#bd927f'), knuckle: C('#a3644f'), pad: C('#d08d78'), crease: C('#965f4e'),
    nail: C('#e0b6a6'), nailTip: C('#eee0d4'), lunula: C('#ead0c4'), foreOut: C('#8c705f'), foreIn: C('#a48879'), vein: C('#8b7380'),
  };
  // 전술 장갑: 손바닥·손끝은 코요테 합성 가죽, 손등은 레인저 그린 신축 원단, 너클·손가락 마디는 검은 보호 패드
  const GLOVE = { back: C('#4b4d3f'), palm: C('#7a6a55'), pad: C('#4a4840'), seam: C('#2e2c27'), strap: C('#34352d'), tip: C('#6e604d') };
  const mixC = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
  // 장갑 색: sn(+손등/-손바닥) 경계에 박음질 선
  const gloveCol = (sn, armor = 0) => {
    let c = mixC(GLOVE.back, GLOVE.palm, smooth((-sn + 0.15) / 0.3));
    c = mixC(c, GLOVE.seam, 0.55 * G(sn + 0.08, 0.05));
    return mixC(c, GLOVE.pad, armor);
  };
  const palmSide = (sn) => smooth((-sn + 0.25) / 0.5); // 0: 손등 쪽, 1: 손바닥 쪽

  // ── 매끄러운 스킨 메시 ──
  // 팔뚝 → 손목 → 손바닥은 한 개의 관, 손가락·엄지는 관절 뼈를 따라 굵기가 변하는 관.
  // 모든 정점이 뼈에 가중치로 묶여 있어서 손목·관절을 굽히면 표면이 끊기지 않고 같이 휨.
  class SkinBuilder {
    constructor() { this.pos = []; this.uv = []; this.col = []; this.si = []; this.sw = []; this.idx = []; this.groups = []; this.seams = []; }
    material(mi) { this.groups.push({ start: this.idx.length, mi }); }
    vert(p, u, v, w, c = TONE.back) { // w: [[뼈번호, 가중치], ...] 최대 4개
      this.pos.push(p.x, p.y, p.z); this.uv.push(u, v); this.col.push(c.r, c.g, c.b);
      for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] : 0); }
      return this.pos.length / 3 - 1;
    }
    // rings: [{ pts:[Vector3...], cols?, v, circ, w(정점번호) }], 각 링의 점 개수 같음. 양 끝은 한 점으로 닫음.
    // 텍스처 이음매가 한 칸에 몰리지 않게 링마다 첫 점을 한 번 더 넣고(u=circ), 법선은 나중에 이어 붙임
    grid(rings, closeStart, closeEnd) {
      const n = rings[0].pts.length, m = n + 1, base = this.pos.length / 3;
      rings.forEach((r) => {
        for (let j = 0; j <= n; j++) { const jj = j % n; this.vert(r.pts[jj], j / n * r.circ, r.v, r.w(jj, r.pts[jj]), r.cols && r.cols[jj]); }
        const a = this.pos.length / 3 - m; this.seams.push([a, a + n]);
      });
      for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) {
        const a = base + i * m + j, b = a + 1, c = a + m, d = b + m;
        this.idx.push(a, c, b, b, c, d);
      }
      const cap = (ring, ri, flip) => {
        const c = new THREE.Vector3(); ring.pts.forEach(p => c.add(p)); c.divideScalar(n);
        const ci = this.vert(c, 0.5, ring.v, ring.w(0, c), ring.cols && ring.cols[0]);
        for (let j = 0; j < n; j++) { const a = base + ri * m + j, b = a + 1; flip ? this.idx.push(ci, a, b) : this.idx.push(ci, b, a); }
      };
      if (closeStart) cap(rings[0], 0, false);
      if (closeEnd) cap(rings[rings.length - 1], rings.length - 1, true);
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
      g.setIndex(this.idx); g.computeVertexNormals();
      const nr = g.attributes.normal, t = new THREE.Vector3();
      for (const [a, b] of this.seams) {
        t.set(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize();
        nr.setXYZ(a, t.x, t.y, t.z); nr.setXYZ(b, t.x, t.y, t.z);
      }
      this.groups.forEach((gr, i) => g.addGroup(gr.start, (this.groups[i + 1] ? this.groups[i + 1].start : this.idx.length) - gr.start, gr.mi));
      return g;
    }
  }

  // 손가락 모양의 관: chain = 관절 뼈 3개(쉬는 자세), lens, 굵기 함수 r(s), 뼈 번호(palm, j0, j1, j2)
  function fingerTube(B, chain, lens, rAt, ids, { s0 = -0.022, rootBlend = 0.008, radial = 24, pads = [0.16, 0.13, 0.22], wide = 1.05, knobK = 1, armorSeg = [0, 1] } = {}) {
    const S = [0, lens[0], lens[0] + lens[1]], L = S[2] + lens[2];
    const seg = (s) => (s < S[1] ? 0 : s < S[2] ? 1 : 2);
    const rTip = rAt(L);
    const capLen = rTip * 1.1;
    const samples = [];
    for (let s = s0; s < L - capLen; s += 0.0022) samples.push(s);
    for (let k = 0; k <= 8; k++) samples.push(L - capLen + capLen * Math.sin(k / 8 * Math.PI / 2));
    const rings = samples.map((s) => {
      const k = seg(Math.max(0, s)), m = chain[k].matrixWorld, sl = s - S[k];
      const ct = s > L - capLen ? (s - (L - capLen)) / capLen : 0;
      const cap = Math.sqrt(Math.max(0, 1 - ct * ct));
      const r = rAt(s) * (0.35 + 0.65 * smooth((s - s0) / 0.012));   // 시작 부분은 가늘게 → 손바닥 안에 묻힘
      const u = Math.min(1, Math.max(0, (s - S[k]) / lens[k]));
      // 바닥 쪽: 마디마다 볼록한 살, 손끝은 둥근 패드
      const pad = s < 0 ? 0 : pads[k] * G(u - (k === 2 ? 0.58 : 0.5), k === 2 ? 0.26 : 0.3);
      // 바닥 쪽 관절 주름 (오목)
      const crease = 0.12 * G(s - S[1], r * 0.3) + 0.1 * G(s - S[2], r * 0.28) + 0.06 * G(s - 0.003, r * 0.35);
      // 등 쪽: 관절 뼈마디가 볼록 (마디 바로 뒤), 마디 사이는 살짝 가늘어짐
      const knob = knobK * (0.05 * G(s + r * 0.1, r * 0.6) + 0.1 * G(s - S[1] + r * 0.15, r * 0.5) + 0.08 * G(s - S[2] + r * 0.15, r * 0.45));
      // 손톱 자리: 손끝 등쪽이 평평
      const nail = k === 2 ? 0.17 * smooth((u - 0.2) / 0.35) : 0;
      const nailU = k === 2 ? smooth((u - 0.34) / 0.06) : 0;
      // 옆면: 관절에서 조금 넓고 마디 가운데는 조금 좁음
      const side = 0.05 * (G(s - S[1], r * 0.5) + G(s - S[2], r * 0.45)) - 0.03 * (s > 0 ? Math.sin(Math.PI * u) : 0);
      const pts = [], cols = [];
      for (let j = 0; j < radial; j++) {
        const a = j / radial * TAU, c = Math.cos(a), sn = Math.sin(a);
        const pal = Math.max(0, -sn), dor = Math.max(0, sn);
        // 장갑 손가락 마디 보호 패드 (첫째·둘째 마디 손등 쪽, 살짝 도드라짐)
        const armor = s < 0 || !armorSeg.includes(k) ? 0 : smooth((dor - 0.45) / 0.15) * smooth((u - 0.12) / 0.08) * (1 - smooth((u - 0.82) / 0.08));
        const rad = r * cap * (0.95 + (pad - crease) * pal ** 1.4 + (knob - nail * 0.5 * dor) * dor ** 1.4 + side * Math.abs(c) ** 2 + 0.07 * armor);
        const yk = ct > 0 ? 1 - 0.12 * ct : 1;   // 손끝은 위아래로 조금 납작
        pts.push(new THREE.Vector3(c * rad * wide, sn * rad * yk, -sl).applyMatrix4(m));
        // 손끝은 손바닥 가죽이 손톱 쪽까지 감싸 올라옴
        let col = k === 2 && u > 0.45 ? mixC(gloveCol(sn), GLOVE.tip, smooth((u - 0.45) / 0.1) * smooth((0.85 - sn) / 0.3)) : gloveCol(sn, 0.45 * armor);
        col = mixC(col, GLOVE.seam, crease * pal * 2.5);
        cols.push(col);
      }
      // 가중치: 손바닥 → j0 → j1 → j2 (관절마다 부드럽게 넘어감)
      const t0 = smooth((s + rootBlend) / (rootBlend * 1.6)), t1 = smooth((s - S[1] + r * 0.55) / (r * 1.1)), t2 = smooth((s - S[2] + r * 0.5) / r);
      const w = [[ids[0], 1 - t0], [ids[1], t0 * (1 - t1)], [ids[2], t1 * (1 - t2)], [ids[3], t2]];
      return { pts, cols, v: s, circ: 2 * Math.PI * r, w: () => w };
    });
    B.grid(rings, true, true);
  }

  // ── 손바닥 단면 (손목 z=ZJ → 너클 z-) ──
  // 둥근 상자 단면. 엄지 두덩·새끼 두덩, 가운데 오목, 손금 3줄, 손등 너클·힘줄 볼록
  // 손바닥은 정면에서 보면 거의 직사각형: 손목 바로 위(손바닥 뿌리)부터 너클까지 너비가 비슷함. 손목에서만 좁아짐
const PALM_W = [[0.056, 0.03], [0.05, 0.0312], [0.04, 0.0372], [0.03, 0.0396], [0.0, 0.0408], [-0.03, 0.0415], [-0.044, 0.0412]];
  const lerpT = (T, z, k, desc) => {
    for (let i = 0; i < T.length - 1; i++) {
      const a = T[i][0], b = T[i + 1][0];
      if (desc ? (z <= a && z >= b) : (z >= a && z <= b)) { const t = (z - a) / (b - a); return T[i][k] + (T[i + 1][k] - T[i][k]) * t; }
    }
    return desc ? (z > T[0][0] ? T[0][k] : T[T.length - 1][k]) : (z < T[0][0] ? T[0][k] : T[T.length - 1][k]);
  };
  const RADIAL = 64, ZJ = 0.05, YC = -0.002;
  function palmRing(z, ts, endK = 1) {
    const n = 2.15, fx = [0.03, 0.01, -0.01, -0.03].map(x => ts * x);
    const w = lerpT(PALM_W, z, 1, true) * endK;
    const pts = [], cols = [];
    for (let j = 0; j < RADIAL; j++) {
      const a = j / RADIAL * TAU, c = Math.cos(a), sn = Math.sin(a);
      const x = w * sp(c, 2 / n), yk = sp(sn, 2 / n);
      let t, col;
      if (sn > 0) { // 손등: 가운데가 살짝 높고 힘줄·너클이 볼록
        const tendon = smooth((z + 0.036) / 0.01) * (1 - smooth((z - 0.03) / 0.02)) * fx.reduce((acc, X) => acc + G(x - X * (0.85 - z * 4), 0.0028), 0);
        const kn = G(z + 0.039, 0.006) * fx.reduce((acc, X) => acc + G(x - X, 0.0065), 0);
        const knArmor = smooth((z + 0.05) / 0.006) * (1 - smooth((z + 0.022) / 0.006)) * smooth((Math.abs(x) - 0.0) / 0.001) * (1 - smooth((Math.abs(x) - 0.036) / 0.004)) * smooth((sn - 0.35) / 0.2);
        t = 0.0132 + 0.0016 * G(x, 0.02) + 0.0007 * tendon + 0.0022 * kn
          - 0.0038 * smooth((-0.03 - z) / 0.016)   // 너클 쪽 끝은 손가락 높이로 낮아짐
          + 0.0032 * knArmor;                       // 장갑 너클 보호대
        col = gloveCol(sn, knArmor);
      } else { // 손바닥 쪽
        const thenar = G(x - ts * 0.024, 0.012) * G(z - 0.022, 0.019);
        const roots = G(z + 0.034, 0.0065) * fx.reduce((acc, X) => acc + G(x - X, 0.0075), 0);
        // 손금: 생명선(엄지 두덩을 감쌈), 두뇌선(엄지 쪽 → 새끼 쪽 대각선), 감정선(새끼 쪽 → 검지·중지 사이)
        const life = G(Math.hypot(x - ts * 0.036, (z - 0.03) * 0.75) - 0.027, 0.0016) * (ts * (x - ts * 0.036) < 0 ? 1 : 0) * smooth((0.05 - z) / 0.01) * smooth((z + 0.014) / 0.006);
        const head = G(z - (-0.005 - ts * x * 0.33), 0.0015) * smooth((ts * x + 0.03) / 0.006) * smooth((0.034 - ts * x) / 0.006);
        const heart = G(z - (-0.025 - 0.006 * smooth(ts * x / 0.02)), 0.0015) * smooth((0.016 - ts * x) / 0.005) * smooth((ts * x + 0.04) / 0.004);
        const lines = Math.min(1, life + head + heart);
        t = 0.0146 + 0.0125 * thenar                                            // 엄지 두덩 (가장 두툼)
          + 0.0072 * G(x + ts * 0.028, 0.0085) * G(z - 0.016, 0.026)            // 새끼 두덩 (새끼 쪽 가장자리)
          + 0.0042 * roots                                                      // 손가락 뿌리 아래 살
          - 0.0045 * G(x - ts * 0.002, 0.011) * G(z - 0.004, 0.014)            // 손바닥 가운데 오목
          + 0.0015 * G(z - 0.045, 0.008)                                       // 손목 쪽 손바닥 아래
          - 0.0025 * smooth((-0.036 - z) / 0.012)
          - 0.0003 * lines;
        // 손바닥 덧댐 가죽 (엄지 두덩 쪽) 테두리 박음질
        const patch = G(Math.hypot((x - ts * 0.016) / 1.2, z - 0.016) - 0.024, 0.0012);
        col = mixC(gloveCol(sn), GLOVE.seam, 0.5 * patch + 0.25 * lines);
      }
      // 손바닥 굴곡: 가로로 오목하게(가장자리가 손바닥 쪽으로 휨) + 너클 쪽이 살짝 아래로 굽음
      const cup = 4.2 * x * x + 1.6 * Math.max(0, -z - 0.008) ** 2;
      pts.push(new THREE.Vector3(x, -0.0015 + yk * t * endK - cup, pk(z)));
      cols.push(col);
    }
    return { pts, cols };
  }

  // ── 팔뚝 단면 (손목에서 d 만큼 팔꿈치 쪽) ──
  // 손목은 납작한 둥근 사각형, 팔꿈치 쪽으로 갈수록 굵고 둥글어짐. 뼈 돌기·힘줄·근육·핏줄을 얹음
  const FORE = [[0, 0.032, 0.017], [0.02, 0.0335, 0.0195], [0.05, 0.037, 0.0235], [0.1, 0.0445, 0.031], [0.15, 0.051, 0.037], [0.2, 0.0545, 0.041], [0.26, 0.0555, 0.0425], [0.34, 0.056, 0.043]];   // 군인 체격: 굵은 손목, 두꺼운 팔뚝
  let MUS = 0;   // 근육 모프를 만들 때만 1
  function foreRing(d, ts, radial = RADIAL) {
    const W = lerpT(FORE, d, 1), D = lerpT(FORE, d, 2), e = 2 / (2.5 - 0.5 * smooth(d / 0.12));
    const dir = (x, y) => Math.atan2(y, x);
    const A = { ulna: dir(-ts * 0.75, 0.66), radius: dir(ts, 0.1), brach: dir(ts * 0.8, 0.45), flex: dir(-ts * 0.3, -0.95), ext: dir(-ts * 0.2, 1), groove: dir(ts * 0.75, -0.6) };
    const veinA = dir(ts * 0.55, 0.8) + 0.22 * Math.sin(d * 17 + 1);
    const pts = [], cols = [];
    for (let j = 0; j < radial; j++) {
      const a = j / radial * TAU, c = Math.cos(a), sn = Math.sin(a);
      const x0 = W * sp(c, e), y0 = D * sp(sn, e);
      const vein = G(angDiff(a, veinA), 0.05) * smooth((d - 0.03) / 0.04);
      const dr = 0.0035 * G(d - 0.012, 0.007) * G(angDiff(a, A.ulna), 0.35)          // 척골 돌기 (새끼 쪽 손목 뼈)
        + 0.002 * G(d - 0.004, 0.008) * G(angDiff(a, A.radius), 0.4)                  // 요골 돌기
        + 0.0013 * (G(x0 - ts * 0.007, 0.0028) + G(x0 + ts * 0.002, 0.0024)) * G(d - 0.03, 0.022) * Math.max(0, -sn) ** 2  // 손목 안쪽 힘줄
        + 0.013 * smooth((d - 0.05) / 0.16) * G(angDiff(a, A.brach), 0.55)            // 위팔노근 (엄지 쪽 굵은 근육)
        + 0.01 * smooth((d - 0.07) / 0.16) * G(angDiff(a, A.flex), 0.7)             // 굽힘근 (안쪽)
        + 0.006 * smooth((d - 0.1) / 0.16) * G(angDiff(a, A.ext), 0.6)              // 폄근 (바깥쪽)
        + 0.0014 * vein
        // 근육질 (대원 체형 모프: MUS 0 → 1). 사진 속 팔처럼 팔꿈치 아래가 불룩하고 손목으로 가늘어짐
        + MUS * (0.0095 * G(d - 0.215, 0.055) * G(angDiff(a, A.brach), 0.42)                 // 위팔노근 덩어리
          + 0.0085 * G(d - 0.2, 0.06) * G(angDiff(a, A.flex), 0.5)                          // 굽힘근 배
          + 0.0065 * G(d - 0.205, 0.05) * G(angDiff(a, A.ext + ts * 0.25), 0.45)            // 폄근
          - 0.0028 * G(d - 0.19, 0.07) * G(angDiff(a, A.groove), 0.16)                      // 근육 사이 골
          - 0.0022 * G(d - 0.07, 0.035)                                                     // 손목 쪽은 힘줄만
          + 0.0016 * vein);
      const nx = x0 / (W * W), ny = y0 / (D * D), nl = Math.hypot(nx, ny) || 1;
      pts.push(new THREE.Vector3(x0 + dr * nx / nl, YC + y0 + dr * ny / nl, ZJ + d));
      let col = mixC(TONE.foreOut, TONE.foreIn, smooth((-sn + 0.2) / 0.6));
      const innerVein = Math.max(0, -sn) * (G(x0 - ts * 0.011 - 0.002 * Math.sin(d * 70), 0.0012) + G(x0 + ts * 0.006 + 0.0015 * Math.sin(d * 50 + 2), 0.001)) * smooth((d - 0.008) / 0.01) * (1 - smooth((d - 0.07) / 0.03));
      col = mixC(col, TONE.vein, 0.3 * vein + 0.28 * innerVein);
      cols.push(col);
    }
    return { pts, cols };
  }

  // 팔 뼈: b0 손목(손과 한 몸), b1 손목 관절 너머 팔뚝(팔꿈치 쪽으로 꺾임), b2 소매 윗부분(팔꿈치까지 늘어남)
  const JOINT = 0.008, FORE_LEN = 0.292, SLEEVE_TOP = 0.33, MAXW = 38 * DEG; // MAXW: 손목이 꺾일 수 있는 최대 각도
  const D_MAX = 0.3, ROLL0 = 0.105, SLEEVE_END = 0.63;   // 소매는 팔뚝 중간까지 걷음
  const SHORT_ROLL = 0.268;   // 팔꿈치 위로 걷은 소매 (팔뚝 전체가 드러남)

  // 팔뚝 → 손목 → 손바닥을 한 관으로
  // 장갑은 손목에서 CUFF 까지 덮고(벨크로 띠 + 끝단), 그 위로는 맨 팔뚝. 두 관이 끝단 아래에서 겹침
  const CUFF = 0.056;
  function foreBlend(d, ts, join) {
    const f = foreRing(d, ts), k = smooth(d / 0.032);   // 손목에서는 손바닥 단면과 같은 모양에서 시작
    return { pts: f.pts.map((p, j) => join.pts[j].clone().lerp(p, k)), cols: f.cols };
  }
  function skinForearm(B, ts, ids) {
    const [b0, b1] = ids, rings = [], join = palmRing(ZJ, ts);
    for (let d = D_MAX; d > CUFF - 0.012; d -= d > 0.07 ? 0.008 : 0.004) {
      const r = foreBlend(d, ts, join), t1 = smooth(d / 0.026), w = [[b1, t1], [b0, 1 - t1]];
      rings.push({ ...r, v: ZJ + d, circ: 0.26, w: () => w });
    }
    B.grid(rings, true, true);
  }
  function armSurface(B, ts, ids) {
    const [palmId, b0, b1, cupId] = ids;
    const rings = [];
    const join = palmRing(ZJ, ts);
    const ds = [CUFF + 0.0015];
    for (let d = CUFF; d > 0.0005; d -= 0.0025) ds.push(d);
    for (const d of ds) {
      const r = foreBlend(d, ts, join);
      const center = new THREE.Vector3(0, YC, ZJ + d);
      // 장갑 두께 + 벨크로 띠(볼록) + 끝단 말림, 맨 끝 링은 피부 안쪽으로 접어 넣음
      const strap = smooth((d - 0.016) / 0.003) * (1 - smooth((d - 0.044) / 0.003));
      const off = d > CUFF ? -0.0015 : 0.0012 + 0.0024 * strap + 0.0014 * G(d - CUFF + 0.002, 0.0018);
      const pts = r.pts.map((p) => { const q = p.clone().sub(center); q.z = 0; const l = q.length(); return p.clone().addScaledVector(q, off / l); });
      const cols = r.pts.map((p, j) => { const sn = Math.sin(j / RADIAL * TAU); return mixC(gloveCol(sn), GLOVE.strap, strap * 0.85); });
      const t1 = smooth(d / 0.026), w = [[b1, t1], [b0, 1 - t1]];   // 손목은 손바닥 바로 뒤에서 꺾임
      rings.push({ pts, cols, v: ZJ + d, circ: 0.2, w: () => w });
    }
    const z1 = -0.05, endR = 0.014, NZ = 54;
    for (let i = 0; i <= NZ; i++) {
      const z = ZJ + (z1 - ZJ) * i / NZ;
      const endK = z < z1 + endR ? Math.sqrt(Math.max(0.02, 1 - ((z1 + endR - z) / endR) ** 2)) : 1;
      const r = palmRing(z, ts, endK);
      // 새끼 쪽 절반은 cup 뼈로 점점 넘어감 (가운데에서 부드럽게, 손목 쪽은 고정)
      const ts_ = ts;
      rings.push({ ...r, v: z, circ: 0.2, w: (j, p) => { const u = smooth((-ts_ * p.x + 0.004) / 0.03) * smooth((0.042 - p.z) / 0.03); return [[palmId, 1 - u], [cupId, u]]; } });
    }
    B.grid(rings, true, true);
  }

  // 걷어 올린 소매: 두 겹으로 말린 단 + 위쪽은 헐렁한 주름
  // roll0: 소매 끝 위치 (손목에서 팔꿈치 쪽 거리). long: 걷지 않은 긴 소매 (장갑 끝단을 살짝 덮는 소맷부리)
  function sleeveSurface(B, ts, ids, roll0 = ROLL0, long = false) {
    const [b1, b2] = ids, radial = 48, rings = [], sh = roll0 - ROLL0;
    const tB2 = JOINT + FORE_LEN;
    for (let d = roll0; d <= SLEEVE_END + 1e-6; d += d < roll0 + 0.075 ? 0.0025 : 0.008) {
      const f = foreRing(Math.min(d, D_MAX), ts, radial);
      const center = new THREE.Vector3(0, YC, ZJ + d);
      const pts = f.pts.map((p, j) => {
        const a = j / radial * TAU;
        if (long) {
          const cuff = smooth((d - roll0) / 0.004) * (0.0042 + 0.0014 * G(d - roll0 - 0.011, 0.005));
          const body = 0.0062 + 0.0045 * smooth((d - 0.12) / 0.15)
            + smooth((d - roll0 - 0.03) / 0.02) * (0.0018 * Math.sin(d * 85 + 1.4 * Math.sin(a * 2 + d * 8)) + 0.0012 * Math.sin(a * 5 - d * 20));
          const off = cuff + (body - cuff) * smooth((d - roll0 - 0.018) / 0.016);
          const q = new THREE.Vector3(p.x, p.y, 0).sub(new THREE.Vector3(0, YC, 0)), l = q.length();
          return center.clone().addScaledVector(q, (l + off) / l);
        }
        const e = d - sh;   // 걷은 위치만큼 옮긴 거리
        const roll = (0.0105 * G(e - 0.12, 0.0072) + 0.0098 * G(e - 0.14, 0.0072)) * (1 + 0.22 * Math.sin(a * 3 + e * 40) + 0.1 * Math.sin(a * 7));
        const rolled = 0.0012 + smooth((e - ROLL0) / 0.006) * (0.0055 + roll);
        const body = 0.0095 + 0.005 * smooth((e - 0.17) / 0.12)
          + smooth((e - 0.164) / 0.02) * (0.0026 * Math.sin(e * 95 + 1.4 * Math.sin(a * 2 + e * 8)) + 0.0018 * Math.sin(a * 5 - e * 24));
        const off = rolled + (body - rolled) * smooth((e - 0.152) / 0.02);
        const q = new THREE.Vector3(p.x, p.y, 0).sub(new THREE.Vector3(0, YC, 0)), l = q.length();
        return center.clone().addScaledVector(q, (l + off) / l);
      });
      const t = smooth((d - (tB2 - 0.01)) / 0.05), w = [[b1, 1 - t], [b2, t]];
      rings.push({ pts, v: d, circ: 0.26, w: () => w });
    }
    B.grid(rings.reverse(), true, true);   // 팔꿈치 → 손목 순서여야 면이 바깥을 향함
  }

  // 같은 표면을 MUS 0 · 1 로 두 번 만들어 차이를 모프로 (1인칭 팔만). setLook 에서 대원 근육량만큼 섞음
  function withMuscle(make) {
    MUS = 0; const g = make();
    if (!player) return g;
    MUS = 1; const g1 = make(); MUS = 0;
    const p0 = g.attributes.position.array, p1 = g1.attributes.position.array, dl = new Float32Array(p0.length);
    if (p1.length !== p0.length) return g;
    for (let i = 0; i < p0.length; i++) dl[i] = p1[i] - p0[i];
    const n0 = g.attributes.normal.array, n1 = g1.attributes.normal.array, dn = new Float32Array(n0.length);
    for (let i = 0; i < n0.length; i++) dn[i] = n1[i] - n0[i];
    g.morphAttributes.position = [new THREE.Float32BufferAttribute(dl, 3)]; g.morphAttributes.normal = [new THREE.Float32BufferAttribute(dn, 3)]; g.morphTargetsRelative = true;
    g1.dispose(); return g;
  }
  function buildHand(side) {
    const root = new THREE.Group(); root.name = side > 0 ? 'handR' : 'handL';
    const ts = -side; // 엄지 쪽 x 부호
    const bones = [];
    const bone = (parent, x = 0, y = 0, z = 0) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
    const palm = bone(root);
    // 손바닥 새끼 쪽 절반(약지·새끼 손허리뼈): 쥘 때 손바닥 쪽으로 오므라들고 너클 줄이 휨 → 손바닥이 통짜가 아니라 유연하게 접힘
    const CUP = [-ts * 0.004, 0, pk(0.034)];
    const cup = bone(palm, ...CUP);
    // 손가락 뼈: base(벌림) → 마디 3개(굽힘)
    const fingers = [];
    FINGERS.forEach((f, i) => {
      const bx = ts * (0.03 - i * 0.02);
      const par = i >= 2 ? cup : palm, o = i >= 2 ? CUP : [0, 0, 0];
      const base = bone(par, bx - o[0], FAXIS_Y - 2.6 * bx * bx + [0, 0.0012, 0.0005, -0.001][i] - o[1], -FBASE + f.dz * PALM_K - o[2]);   // 손가락 뿌리도 손바닥 곡선을 따라 아치
      let parent = base; const joints = [];
      f.lens.forEach((len) => { const j = bone(parent); joints.push(j); parent = bone(j, 0, 0, -len); });
      fingers.push({ base, joints });
    });
    // 엄지 뼈: 손바닥 안쪽에서 시작, 손바닥 쪽 대각선으로 굽음
    const tBase = bone(palm, ts * 0.03, -0.014, pk(0.022));
    const tRoll = bone(tBase); tRoll.rotation.z = -ts * 45 * DEG;
    let tp = tRoll; const tj = [];
    THUMB.forEach(([len]) => { const j = bone(tp); tj.push(j); tp = bone(j, 0, 0, -len); });
    // 팔 뼈 (쉬는 자세: 손목에서 +z 로 뻗음. 뼈 로컬 y = 팔 방향, z = 손바닥 쪽). arm() 에서 팔 그룹으로 옮김
    const b0 = bone(root, 0, 0, ZJ); b0.rotation.x = Math.PI / 2;
    const b1 = bone(b0, 0, JOINT, 0), b2 = bone(b1, 0, FORE_LEN, 0);
    root.updateMatrixWorld(true);

    // 표면 만들기 (쉬는 자세 기준)
    const id = (b) => bones.indexOf(b);
    const surf = () => {
    const B = new SkinBuilder();
    B.material(0);
    armSurface(B, ts, [id(palm), id(b0), id(b1), id(cup)]);
    FINGERS.forEach((f, i) => {
      const r0 = f.r * 1.1;   // 굵은 손가락
      fingerTube(B, fingers[i].joints, f.lens, (s) => {
        const L = f.lens[0] + f.lens[1] + f.lens[2];
        return r0 * (1.04 - 0.2 * Math.max(0, Math.min(1, s / L))) * (s < 0 ? 1 + 0.1 * Math.min(1, -s / 0.012) : 1 + 0.04 * G(s, 0.006));
      }, [id(i >= 2 ? cup : palm), ...fingers[i].joints.map(id)]);
    });
    fingerTube(B, tj, THUMB.map(t => t[0]), (s) => {
      // 엄지 뿌리(손바닥에 붙은 부분)는 두툼하게 손바닥으로 이어지고, 마디는 매끈하게 가늘어짐 (소시지처럼 마디마다 불룩하지 않게)
      if (s < 0.022) return 0.0127 + 0.0045 * smooth((0.022 - s) / 0.03);
      // 실제 엄지처럼: 가운데 마디(첫마디뼈)는 잘록하게 가늘고, 마디 관절과 손끝 패드는 그대로 (손끝은 넓적)
      const waist = s > 0.026 && s < 0.05 ? 0.0024 * Math.sin(Math.PI * (s - 0.026) / 0.024) ** 1.3 : 0;
      return s < 0.05 ? 0.0127 - 0.0007 * (s - 0.022) / 0.028 - waist : 0.012 - 0.0011 * Math.min(1, (s - 0.05) / 0.022);
    }, [id(palm), ...tj.map(id)], { s0: -0.021, rootBlend: 0.018, pads: [0.05, 0.09, 0.17], wide: 1.06, knobK: 0.45, armorSeg: [1] });
    B.material(1);
    skinForearm(B, ts, [id(b0), id(b1)]);
    B.material(2);
    sleeveSurface(B, ts, [id(b1), id(b2)]);
    return B.geometry();
    };
    const geo = withMuscle(surf);
    const skin = new THREE.SkinnedMesh(geo, [M.glove, M.skin, M.sleeve]);
    skin.frustumCulled = false; skin.castShadow = skin.receiveShadow = true;
    root.add(skin); skin.bind(new THREE.Skeleton(bones), new THREE.Matrix4());

    const wrist = new THREE.Object3D(); wrist.position.set(0, 0, ZJ); root.add(wrist);
    root.userData = { side, fingers, cup, thumb: { base: tBase, joints: tj }, wrist, R: null, skin, armBones: [b0, b1, b2] };
    // 대원별 소매 (setLook 에서 처음 쓸 때 만듦): 같은 뼈대에 묶은 따로 된 스킨 메시
    root.userData.makeSleeve = (kind) => {
      const geo = withMuscle(() => { const S = new SkinBuilder(); S.material(0); sleeveSurface(S, ts, [id(b1), id(b2)], kind === 'long' ? CUFF - 0.004 : SHORT_ROLL, kind === 'long'); return S.geometry(); });
      const m = new THREE.SkinnedMesh(geo, M.shirt);
      m.frustumCulled = false; m.castShadow = m.receiveShadow = skin.castShadow;
      root.add(m); m.bind(skin.skeleton, skin.bindMatrix);
      return m;
    };
    return root;
  }

  function applyPose(hand, p) {
    const ts = -hand.userData.side;
    hand.userData.fingers.forEach((f, i) => {
      f.base.rotation.y = -ts * (p.spread || 0) * (1.5 - i) * DEG;
      f.joints.forEach((j, k) => { j.rotation.x = -p.curl[i][k] * DEG; });
    });
    // 손바닥 오므림: 약지·새끼를 많이 굽힐수록 새끼 쪽 손바닥이 접히고 너클 줄이 휨
    const curlRP = (p.curl[2][0] + p.curl[3][0] + 0.5 * (p.curl[2][1] + p.curl[3][1])) / 3;
    const cupA = Math.max(0, Math.min(1, curlRP / 80)) * 13 * DEG;
    hand.userData.cup.rotation.set(-cupA * 0.45, 0, ts * cupA);
    const [ab, fl, bend] = p.thumb, t = hand.userData.thumb;
    t.base.rotation.set(-fl * DEG, -ts * ab * DEG, 0, 'YXZ');
    t.joints[0].rotation.x = -bend * 0.35 * DEG; t.joints[1].rotation.x = -bend * DEG; t.joints[2].rotation.x = -bend * 1.1 * DEG;
  }

  // 팔 하나: hand 를 원하는 곳에 두고 elbow(같은 좌표계)를 정하면 update() 가 팔뚝·소매를 이어 줌
  function arm(side) {
    const group = new THREE.Group();
    const hand = buildHand(side); group.add(hand);
    const [b0, b1, b2] = hand.userData.armBones; group.add(b0);
    const api = {
      group, hand, side, elbow: V(side * 0.18, -0.3, 0.42), extra: 0.18, pose: HAND_POSES.relaxed,
      setPose(p) { api.pose = p; applyPose(hand, p); return api; },
      // 손을 원통(손잡이 등)에 쥐어 줌. C: 축 위 점, A: 손 로컬 +x 방향(오른손은 검지→새끼, 왼손은 새끼→검지),
      // U: 축 → 손가락 뿌리(손등) 방향 초깃값. auto 면 손목이 팔꿈치(api.elbow) 쪽을 향하도록
      // U 를 축 둘레로 최대 ±roll°, 손을 U 축으로 최대 ±twist° 돌려 가장 자연스러운 쥐는 각도를 찾음.
      grasp(C, A, U, R, over = {}, { auto = true, roll = 55, twist = 28, cradle = 0 } = {}) {
        const a = A.clone().normalize(), u0 = U.clone().addScaledVector(a, -U.dot(a)).normalize();
        const toElbow = api.elbow.clone().sub(C).normalize();
        const orient = (rl, tw) => {
          const u = u0.clone().applyAxisAngle(a, rl);
          const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, u, new THREE.Vector3().crossVectors(a, u)));
          if (tw) q.premultiply(new THREE.Quaternion().setFromAxisAngle(u, tw));
          return { q, u };
        };
        let best = orient(0, 0);
        if (auto) {
          let bc = Infinity;
          for (let i = -11; i <= 11; i++) for (let j = -7; j <= 7; j++) {
            const rl = i / 11 * roll * DEG, tw = j / 7 * twist * DEG, o = orient(rl, tw);
            const c = V(0, 0, 1).applyQuaternion(o.q).angleTo(toElbow) + 0.12 * Math.abs(rl) + 0.25 * Math.abs(tw);
            if (c < bc) { bc = c; best = o; }
          }
        }
        const rho = R + 0.0108 + 0.0025;   // 손가락 굵기 + 두툼한 손바닥 살
        hand.position.copy(C).sub(V(0, FAXIS_Y - rho, -FBASE).applyQuaternion(best.q));
        hand.quaternion.copy(best.q);
        const pose = gripPose(R, over);
        // cradle(도): 손가락은 그대로 감은 채 너클 선을 축으로 손바닥을 젖힘 → 손잡이가 손가락 뿌리에 걸리고 손바닥이 열림
        if (cradle) {
          const P = V(0, FAXIS_Y, -FBASE), pw = P.clone().applyQuaternion(best.q).add(hand.position);
          hand.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), cradle * DEG));
          hand.position.copy(pw).sub(P.applyQuaternion(hand.quaternion));
          pose.curl = pose.curl.map((f, i) => (over.curl && over.curl[i]) ? f : [f[0] + cradle, f[1], f[2]]);
        }
        hand.userData.R = R;
        return api.setPose(pose);
      },
      // 손 자세 저장 / 두 자세 사이 보간 (애니메이션용). dy: 추가 세로 이동
      snap() { return { p: hand.position.clone(), q: hand.quaternion.clone(), pose: api.pose }; },
      blend(a, b, t, dy = 0) {
        hand.position.lerpVectors(a.p, b.p, t); hand.position.y += dy;
        hand.quaternion.slerpQuaternions(a.q, b.q, t);
        applyPose(hand, lerpPose(a.pose, b.pose, t));
        return api.update();
      },
      place(pos, euler) { hand.position.copy(pos); hand.rotation.set(euler[0] * DEG, euler[1] * DEG, euler[2] * DEG, euler[3] || 'XYZ'); return api; },
      update() {
        hand.updateMatrix();
        const w = hand.userData.wrist.position.clone().applyMatrix4(hand.matrix);
        const hz = V(0, 0, 1).applyQuaternion(hand.quaternion), hx = V(1, 0, 0).applyQuaternion(hand.quaternion);
        // 팔뚝은 팔꿈치 쪽으로, 단 손목은 MAXW 이상 꺾이지 않음 (넘으면 팔꿈치 쪽을 포기하고 손 방향을 따름)
        const joint = w.clone().addScaledVector(hz, JOINT);
        let f = api.elbow.clone().sub(joint).normalize();
        if (hz.angleTo(f) > MAXW) { const ax = new THREE.Vector3().crossVectors(hz, f).normalize(); f = hz.clone().applyAxisAngle(ax, MAXW); }
        const len = api.elbow.distanceTo(joint) + api.extra;
        // b0: 손목 (손과 같이 움직임), b1: 팔뚝 방향, b2: 소매를 팔꿈치 너머까지 늘림
        const x = hx.clone().addScaledVector(hz, -hx.dot(hz)).normalize(), z = new THREE.Vector3().crossVectors(x, hz);
        const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, hz, z));
        b0.position.copy(w); b0.quaternion.copy(q0);
        b1.quaternion.setFromUnitVectors(V(0, 1, 0), f.clone().applyQuaternion(q0.clone().invert()));
        b2.scale.set(1, Math.max(0.2, (len - FORE_LEN) / SLEEVE_TOP), 1);
        api.forearmDir = f;
        return api;
      },
    };
    api.setPose(HAND_POSES.relaxed);
    return api;
  }

  // ── 대원별 모습: 소매(긴 소매 / 팔꿈치 위로 걷음) · 피부색 · 팔뚝 문신 (캐릭터 시트 그림에서 잘라 낸 무늬) ──
  // look = { key, sleeve: 'long' | 'short', tint: [r,g,b] (선형, 피부 정점색에 곱함), tattoo: Texture | null }, null 이면 기본 모습
  const HIDE = new THREE.MeshBasicMaterial({ visible: false });
  const skinLooks = new Map();
  function lookSkin(lk) {
    if (skinLooks.has(lk.key)) return skinLooks.get(lk.key);
    const m = skinMat.clone();
    if (lk.tint) m.color.setRGB(...lk.tint);
    if (lk.tattoo) {
      // 팔뚝 UV: x = 둘레 (0 ~ 0.26, 손등 쪽 = 1/4 지점), y = 손목 관절에서의 거리(m). 그림은 팔뚝 앞면 절반 → 뒷면은 거울처럼
      m.onBeforeCompile = (sh) => {
        sh.uniforms.tat = { value: lk.tattoo };
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec2 vTat;\nvoid main() {').replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvTat = uv;');
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform sampler2D tat; varying vec2 vTat;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
          {
            float s = fract(vTat.x / 0.26 + 0.25), q = s * 2.0 - 0.5;
            float tx = q < 0.0 ? -q : (q > 1.0 ? 2.0 - q : q);
            float tv = (vTat.y - ${(ZJ + CUFF).toFixed(4)}) / ${(0.25).toFixed(3)};
            vec3 tc = pow(texture2D(tat, vec2(tx, clamp(tv, 0.0, 1.0))).rgb, vec3(2.4));
            float k = smoothstep(-0.03, 0.02, tv) * (1.0 - smoothstep(0.96, 1.04, tv));
            diffuseColor.rgb *= mix(vec3(1.0), tc, k);
          }`);
      };
      m.customProgramCacheKey = () => 'armTat';
    }
    skinLooks.set(lk.key, m);
    return m;
  }
  const made = [];
  let LOOK = null;
  function applyLook(hand) {
    const u = hand.userData, th = LOOK?.thick || 1;
    u.armBones[1].scale.set(th, 1, th);   // 대원 체격: 팔뚝 굵기 (베어 · 불워크는 굵게)
    u.sleeves ||= {};
    if (!LOOK) { u.skin.material = [M.glove, M.skin, M.sleeve]; for (const m of Object.values(u.sleeves)) m.visible = false; if (u.skin.morphTargetInfluences) u.skin.morphTargetInfluences[0] = 0; return; }
    const kind = LOOK.sleeve === 'long' ? 'long' : 'short';
    if (!u.sleeves[kind]) u.sleeves[kind] = u.makeSleeve(kind);
    for (const [k, m] of Object.entries(u.sleeves)) m.visible = k === kind;
    u.skin.material = [M.glove, kind === 'long' ? HIDE : lookSkin(LOOK), HIDE];
    const mu = LOOK.muscle || 0;   // 근육 모프 (팔뚝 · 소매가 같이)
    for (const m of [u.skin, ...Object.values(u.sleeves)]) if (m.morphTargetInfluences) m.morphTargetInfluences[0] = mu;
  }
  function setLook(lk) { LOOK = lk; made.forEach(applyLook); }
  const arm0 = arm;
  const armL = (side) => { const a = arm0(side); made.push(a.hand); if (LOOK) applyLook(a.hand); return a; };
  const api = { arm: armL, poses: HAND_POSES, lerpPose, gripPose, materials: M, setLook, look: () => LOOK, skinMaterial: () => (LOOK ? lookSkin(LOOK) : M.skin), consts: { JOINT, FORE_LEN, ZJ, CUFF } };
  if (player) { PLAYER.add(api); if (PLAYER_LOOK) setLook(PLAYER_LOOK); }
  return api;
}

// 플레이어 팔(1인칭 · 낙하산 장면)에 고른 대원의 모습을 입힘
const PLAYER = new Set();
let PLAYER_LOOK = null;
export function setPlayerLook(look) { PLAYER_LOOK = look; for (const a of PLAYER) a.setLook(look); }
