// 1인칭 팔 모델: 전술 장갑(너클 보호대, 손가락 패드, 손목 벨크로) + 멀티캠 소매
// 손가락 3마디 + 엄지 관절 → 포즈(열린 손, 주먹, 집기, 포인트, 엄지, 흔들기, 총 파지)를 섞어서 애니메이션 가능.
//
// 손 로컬 좌표: 손바닥이 -y, 손가락이 -z, 손목이 +z, 손등이 +y. side=1 오른손(엄지가 -x), -1 왼손.
import * as THREE from 'three';
import { roundBox, extrude, add } from './geo.js';

const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// [3마디 길이], 반지름, 뿌리 z 보정
export const FINGERS = [
  { lens: [0.044, 0.027, 0.021], r: 0.0096, dz: 0.002 },   // 검지
  { lens: [0.048, 0.03, 0.022], r: 0.0101, dz: 0 },        // 중지
  { lens: [0.045, 0.028, 0.021], r: 0.0097, dz: 0.003 },   // 약지
  { lens: [0.035, 0.022, 0.019], r: 0.0087, dz: 0.009 },   // 새끼
];
export const FBASE = 0.047, FAXIS_Y = -0.003;
const THUMB = [[0.03, 0.0124], [0.028, 0.0113], [0.023, 0.0103]];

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
  const curl = FINGERS.map((f, i) => (over.curl && over.curl[i]) || wrapCurl(f.lens, R + f.r + 0.0015));
  return { curl, spread: over.spread ?? 1, thumb: over.thumb || [20, 40, 20] };
}
export function lerpPose(a, b, t) {
  const l = (x, y) => x + (y - x) * t;
  return { curl: a.curl.map((f, i) => f.map((c, k) => l(c, b.curl[i][k]))), spread: l(a.spread, b.spread), thumb: a.thumb.map((c, k) => l(c, b.thumb[k])) };
}

export function makeArms(L) {
  const M = {
    // 플레이어 참고 시트: 검은 전술 장갑 + 어두운 멀티캠 소매
    leather: L.get('gloveLeather', { repeat: [9, 9], tint: 0x403d3a }),
    leatherBox: L.get('gloveLeather', { repeat: [14, 14], tint: 0x403d3a }),   // 미터 UV 부품용
    knit: L.get('gloveKnit', { repeat: [12, 12], tint: 0x55524e }),
    armor: L.flat(0x1a1a1a, 0.58, 0.04), armorEdge: L.flat(0x232323, 0.68, 0.02),
    strap: L.get('gloveKnit', { tint: 0x4a4844, repeat: [22, 22] }), tab: L.flat(0x2a2a2a, 0.8),
    sleeve: L.get('multicam', { repeat: [2.6, 2.6], base: 'dark' }),
    hem: L.get('multicam', { repeat: [3.4, 3.4], base: 'dark' }),
  };
  M.armorPad = M.armor.clone(); M.armorPad.side = THREE.DoubleSide;

  const seg = (len, r) => { const g = new THREE.CapsuleGeometry(r, len, 4, 12); g.rotateX(Math.PI / 2); g.translate(0, 0, -len / 2); return g; };
  void seg;
  const G = (x, s) => Math.exp(-(x * x) / (2 * s * s));
  const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

  // ── 매끄러운 손 표면 (스킨 메시) ──
  // 손바닥은 둥근 상자 단면을 손목→너클로 이어 붙이고, 손가락·엄지는 관절 뼈를 따라 굵기가 변하는 관으로 만듦.
  // 모든 정점이 뼈에 가중치로 묶여 있어서 관절을 굽히면 표면이 끊기지 않고 같이 휨.
  class SkinBuilder {
    constructor() { this.pos = []; this.uv = []; this.si = []; this.sw = []; this.idx = []; }
    vert(p, u, v, w) { // w: [[뼈번호, 가중치], ...] 최대 4개
      this.pos.push(p.x, p.y, p.z); this.uv.push(u, v);
      for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] : 0); }
      return this.pos.length / 3 - 1;
    }
    // rings: [{ pts:[Vector3...], uvV, w(정점번호) }], 각 링의 점 개수 같음. 양 끝은 한 점으로 닫음
    grid(rings, closeStart, closeEnd) {
      const n = rings[0].pts.length, base = this.pos.length / 3;
      rings.forEach((r, i) => r.pts.forEach((p, j) => this.vert(p, j / n * r.circ, r.v, r.w(j, p))));
      for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) {
        const a = base + i * n + j, b = base + i * n + (j + 1) % n, c = a + n, d = b + n;
        this.idx.push(a, c, b, b, c, d);
      }
      const cap = (ring, ri, flip) => {
        const c = new THREE.Vector3(); ring.pts.forEach(p => c.add(p)); c.divideScalar(n);
        const ci = this.vert(c, 0.5, ring.v, ring.w(0, c));
        for (let j = 0; j < n; j++) { const a = base + ri * n + j, b = base + ri * n + (j + 1) % n; flip ? this.idx.push(ci, a, b) : this.idx.push(ci, b, a); }
      };
      if (closeStart) cap(rings[0], 0, false);
      if (closeEnd) cap(rings[rings.length - 1], rings.length - 1, true);
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
      g.setIndex(this.idx); g.computeVertexNormals();
      return g;
    }
  }

  // 손가락 모양의 관: chain = 관절 뼈 3개(쉬는 자세), lens, 굵기 함수 r(s), 뼈 번호(palm, j0, j1, j2)
  function fingerTube(B, chain, lens, rAt, ids, { s0 = -0.022, rootBlend = 0.008, radial = 24, pads = [0.16, 0.13, 0.22], wide = 1.05 } = {}) {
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
      const knob = 0.05 * G(s + r * 0.1, r * 0.6) + 0.1 * G(s - S[1] + r * 0.15, r * 0.5) + 0.08 * G(s - S[2] + r * 0.15, r * 0.45);
      // 손톱 자리: 손끝 등쪽이 평평
      const nail = k === 2 ? 0.17 * smooth((u - 0.2) / 0.35) : 0;
      // 옆면: 관절에서 조금 넓고 마디 가운데는 조금 좁음
      const side = 0.05 * (G(s - S[1], r * 0.5) + G(s - S[2], r * 0.45)) - 0.03 * (s > 0 ? Math.sin(Math.PI * u) : 0);
      const pts = [];
      for (let j = 0; j < radial; j++) {
        const a = j / radial * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        const pal = Math.max(0, -sn), dor = Math.max(0, sn);
        const rad = r * cap * (0.92 + (pad - crease) * pal ** 1.4 + (knob - nail * dor) * dor ** 1.4 + side * Math.abs(c) ** 2);
        const yk = ct > 0 ? 1 - 0.12 * ct : 1;   // 손끝은 위아래로 조금 납작
        pts.push(new THREE.Vector3(c * rad * wide, sn * rad * yk, -sl).applyMatrix4(m));
      }
      // 가중치: 손바닥 → j0 → j1 → j2 (관절마다 부드럽게 넘어감)
      const t0 = smooth((s + rootBlend) / (rootBlend * 1.6)), t1 = smooth((s - S[1] + r * 0.55) / (r * 1.1)), t2 = smooth((s - S[2] + r * 0.5) / r);
      const w = [[ids[0], 1 - t0], [ids[1], t0 * (1 - t1)], [ids[2], t1 * (1 - t2)], [ids[3], t2]];
      return { pts, v: s, circ: 2 * Math.PI * r, w: () => w };
    });
    B.grid(rings, true, true);
  }

  // 손바닥: 손목(z+)에서 너클(z-)까지 둥근 상자 단면. 엄지 두덩·새끼 두덩, 가운데 오목, 손등 너클 볼록
  function palmSurface(B, ts, palmId) {
    const n = 2.15, radial = 40;
    const W = [[0.056, 0.027], [0.03, 0.033], [0.0, 0.038], [-0.03, 0.0405], [-0.044, 0.04]];
    const halfW = (z) => { for (let i = 0; i < W.length - 1; i++) if (z <= W[i][0] && z >= W[i + 1][0]) { const t = (W[i][0] - z) / (W[i][0] - W[i + 1][0]); return W[i][1] + (W[i + 1][1] - W[i][1]) * t; } return W[W.length - 1][1]; };
    const fx = [0.03, 0.01, -0.01, -0.03].map(x => ts * x);
    const rings = [];
    const z0 = 0.056, z1 = -0.05, endR = 0.014;
    for (let i = 0; i <= 34; i++) {
      const z = z0 + (z1 - z0) * i / 34;
      const endK = z < z1 + endR ? Math.sqrt(Math.max(0.02, 1 - ((z1 + endR - z) / endR) ** 2)) : z > z0 - 0.006 ? Math.sqrt(Math.max(0.05, 1 - ((z - (z0 - 0.006)) / 0.006) ** 2)) : 1;
      const w = halfW(z) * endK;
      const pts = [];
      for (let j = 0; j < radial; j++) {
        const a = j / radial * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        const x = w * Math.sign(c) * Math.abs(c) ** (2 / n);
        const yk = Math.sign(sn) * Math.abs(sn) ** (2 / n);
        let t;
        if (sn > 0) { // 손등: 가운데가 살짝 높고 너클이 볼록
          t = 0.0118 + 0.0016 * G(x, 0.02) + 0.0007 * smooth((z + 0.036) / 0.01) * (1 - smooth((z - 0.03) / 0.02)) * fx.reduce((acc, X) => acc + G(x - X * (0.85 - z * 4), 0.0028), 0) + 0.0022 * G(z + 0.039, 0.006) * fx.reduce((acc, X) => acc + G(x - X, 0.0065), 0) - 0.003 * G(z - 0.05, 0.01)
            - 0.0038 * smooth((-0.03 - z) / 0.016);   // 너클 쪽 끝은 손가락 높이로 낮아짐
        } else { // 손바닥 쪽
          t = 0.0128 + 0.0115 * G(x - ts * 0.024, 0.012) * G(z - 0.022, 0.019)   // 엄지 두덩 (가장 두툼)
            + 0.0072 * G(x + ts * 0.028, 0.0085) * G(z - 0.016, 0.026)            // 새끼 두덩 (새끼 쪽 가장자리)
            + 0.0042 * G(z + 0.034, 0.0065) * fx.reduce((acc, X) => acc + G(x - X, 0.0075), 0)  // 손가락 뿌리 아래 살
            - 0.0045 * G(x - ts * 0.002, 0.011) * G(z - 0.004, 0.014)            // 손바닥 가운데 오목
            + 0.0015 * G(z - 0.045, 0.008)                                       // 손목 쪽 손바닥 아래
            - 0.003 * G(z - 0.052, 0.01)
            - 0.0025 * smooth((-0.036 - z) / 0.012);
        }
        // 손바닥 굴곡: 가로로 오목하게(가장자리가 손바닥 쪽으로 휨) + 너클 쪽이 살짝 아래로 굽음
        const cup = 4.2 * x * x + 1.6 * Math.max(0, -z - 0.008) ** 2;
        pts.push(new THREE.Vector3(x, -0.0015 + yk * t * endK - cup, z));
      }
      rings.push({ pts, v: z, circ: 0.2, w: () => [[palmId, 1]] });
    }
    B.grid(rings, true, true);
  }

  function buildHand(side) {
    const root = new THREE.Group(); root.name = side > 0 ? 'handR' : 'handL';
    const ts = -side; // 엄지 쪽 x 부호
    const bones = [];
    const bone = (parent, x = 0, y = 0, z = 0) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
    const palm = bone(root);
    // 손가락 뼈: base(벌림) → 마디 3개(굽힘)
    const fingers = [];
    FINGERS.forEach((f, i) => {
      const bx = ts * (0.03 - i * 0.02);
      const base = bone(palm, bx, FAXIS_Y - 2.6 * bx * bx + [0, 0.0012, 0.0005, -0.001][i], -FBASE + f.dz);   // 손가락 뿌리도 손바닥 곡선을 따라 아치
      let parent = base; const joints = [];
      f.lens.forEach((len) => { const j = bone(parent); joints.push(j); parent = bone(j, 0, 0, -len); });
      fingers.push({ base, joints });
    });
    // 엄지 뼈: 손바닥 안쪽에서 시작, 손바닥 쪽 대각선으로 굽음
    const tBase = bone(palm, ts * 0.033, -0.014, 0.02);
    const tRoll = bone(tBase); tRoll.rotation.z = -ts * 45 * DEG;
    let tp = tRoll; const tj = [];
    THUMB.forEach(([len]) => { const j = bone(tp); tj.push(j); tp = bone(j, 0, 0, -len); });
    root.updateMatrixWorld(true);

    // 표면 만들기 (쉬는 자세 기준)
    const B = new SkinBuilder(), id = (b) => bones.indexOf(b);
    palmSurface(B, ts, id(palm));
    FINGERS.forEach((f, i) => {
      const r0 = f.r;
      fingerTube(B, fingers[i].joints, f.lens, (s) => {
        const L = f.lens[0] + f.lens[1] + f.lens[2];
        return r0 * (1.04 - 0.2 * Math.max(0, Math.min(1, s / L))) * (s < 0 ? 1 + 0.1 * Math.min(1, -s / 0.012) : 1 + 0.04 * G(s, 0.006));
      }, [id(palm), ...fingers[i].joints.map(id)]);
    });
    fingerTube(B, tj, THUMB.map(t => t[0]), (s) => {
      if (s < 0.022) return 0.0128 + 0.0042 * smooth((0.022 - s) / 0.03);   // 엄지 뿌리는 두툼 (엄지 두덩)
      return s < 0.03 ? 0.0128 : s < 0.058 ? 0.0118 : 0.0106 - 0.0008 * (s - 0.058) / 0.023;
    }, [id(palm), ...tj.map(id)], { s0: -0.016, rootBlend: 0.014, pads: [0.2, 0.15, 0.26], wide: 1.12 });
    const skin = new THREE.SkinnedMesh(B.geometry(), M.leatherBox);
    skin.frustumCulled = false; skin.castShadow = skin.receiveShadow = true;
    root.add(skin); skin.bind(new THREE.Skeleton(bones), new THREE.Matrix4());

    // 장갑 손등의 얇은 성형 너클 보호대 (손등 곡면을 따라 휜 판)
    const kg = new THREE.CylinderGeometry(0.06, 0.06, 0.016, 32, 1, true, Math.PI - 0.72, 1.44);
    kg.rotateZ(Math.PI / 2); kg.rotateY(Math.PI / 2); kg.rotateX(Math.PI / 2);
    void kg;
    // 손목 커프 + 벨크로 띠 + 당김 탭
    const cuff = add(root, new THREE.CylinderGeometry(0.038, 0.042, 0.075, 24, 1, true), M.leather, 0, 0.0, 0.07, Math.PI / 2); cuff.scale.set(1, 1, 0.66);
    cuff.material = M.leather; cuff.geometry.translate(0, 0, 0);
    const band = add(root, new THREE.CylinderGeometry(0.0445, 0.0445, 0.03, 28), M.strap, 0, 0.0, 0.072, Math.PI / 2); band.scale.set(1, 1, 0.68);
    add(root, roundBox(0.026, 0.006, 0.034, 0.0025), M.tab, -ts * 0.016, 0.03, 0.072, 0, 0, -ts * 0.3);
    const wrist = new THREE.Object3D(); wrist.position.set(0, 0.0, 0.088); root.add(wrist);
    root.userData = { side, fingers, thumb: { base: tBase, joints: tj }, wrist, R: null, skin };
    return root;
  }

  function applyPose(hand, p) {
    const ts = -hand.userData.side;
    hand.userData.fingers.forEach((f, i) => {
      f.base.rotation.y = -ts * (p.spread || 0) * (1.5 - i) * DEG;
      f.joints.forEach((j, k) => { j.rotation.x = -p.curl[i][k] * DEG; });
    });
    const [ab, fl, bend] = p.thumb, t = hand.userData.thumb;
    t.base.rotation.set(-fl * DEG, -ts * ab * DEG, 0, 'YXZ');
    t.joints[0].rotation.x = -bend * 0.35 * DEG; t.joints[1].rotation.x = -bend * DEG; t.joints[2].rotation.x = -bend * 1.1 * DEG;
  }

  // 소매: 뼈 2개(손목 / 팔뚝)로 휘는 스킨 메시. 손목 쪽은 주름이 뭉침
  const SLEEVE_LEN = 0.5, JOINT = 0.09, MAXW = 38 * DEG; // MAXW: 손목이 꺾일 수 있는 최대 각도
  function buildSleeve(r = 0.05) {
    const geo = new THREE.CylinderGeometry(1, 1, 1, 28, 48, false); // 양 끝 막음 (팔꿈치 쪽 단면이 비어 보이지 않게)
    const pos = geo.attributes.position, n = pos.count;
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x), t = y + 0.5, d = t * SLEEVE_LEN;  // d: 손목에서 거리(m)
      const base = r * (1 + 0.32 * Math.min(1, d / 0.3)) * (1 + 0.06 * Math.exp(-d / 0.03));
      const bunch = 0.075 * Math.sin(d * 95 + 1.4 * Math.sin(a * 2 + d * 8)) * Math.exp(-d / 0.11);
      const wr = 0.03 * Math.sin(d * 34 + a * 1.6 + Math.sin(a * 3)) + 0.022 * Math.sin(a * 5 - d * 20) * Math.min(1, d / 0.1);
      const k = 1 + bunch + wr;
      pos.setXYZ(i, x * base * k, d, z * base * k * 0.86);
      const u = Math.min(1, Math.max(0, (d - 0.03) / 0.13)), w1 = u * u * (3 - 2 * u);
      si[i * 4] = 0; si[i * 4 + 1] = 1; sw[i * 4] = 1 - w1; sw[i * 4 + 1] = w1;
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    geo.computeVertexNormals();
    const mesh = new THREE.SkinnedMesh(geo, M.sleeve);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    const b0 = new THREE.Bone(), b1 = new THREE.Bone(); b1.position.y = JOINT; b0.add(b1); mesh.add(b0);
    mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([b0, b1]));
    const hem = add(b0, new THREE.TorusGeometry(r * 1.05, r * 0.09, 6, 28), M.hem, 0, 0.002, 0, Math.PI / 2); hem.scale.set(1, 0.86, 1);
    mesh.userData.bones = [b0, b1];
    return mesh;
  }

  // 팔 하나: hand 를 원하는 곳에 두고 elbow(같은 좌표계)를 정하면 update() 가 소매를 이어 줌
  function arm(side) {
    const group = new THREE.Group();
    const hand = buildHand(side); group.add(hand);
    const sleeve = buildSleeve(side > 0 ? 0.05 : 0.048); group.add(sleeve);
    const api = {
      group, hand, sleeve, side, elbow: V(side * 0.18, -0.3, 0.42), extra: 0.18, pose: HAND_POSES.relaxed,
      setPose(p) { api.pose = p; applyPose(hand, p); return api; },
      // 손을 원통(손잡이 등)에 쥐어 줌. C: 축 위 점, A: 손 로컬 +x 방향(오른손은 검지→새끼, 왼손은 새끼→검지),
      // U: 축 → 손가락 뿌리(손등) 방향 초깃값. auto 면 손목이 팔꿈치(api.elbow) 쪽을 향하도록
      // U 를 축 둘레로 최대 ±roll°, 손을 U 축으로 최대 ±twist° 돌려 가장 자연스러운 쥐는 각도를 찾음.
      grasp(C, A, U, R, over = {}, { auto = true, roll = 55, twist = 28 } = {}) {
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
        hand.quaternion.copy(best.q);
        const rho = R + 0.0098 + 0.0015;
        hand.position.copy(C).sub(V(0, FAXIS_Y - rho, -FBASE).applyQuaternion(best.q));
        hand.userData.R = R;
        return api.setPose(gripPose(R, over));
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
        const [b0, b1] = sleeve.userData.bones;
        const w = hand.userData.wrist.position.clone().applyMatrix4(hand.matrix);
        const hz = V(0, 0, 1).applyQuaternion(hand.quaternion), hx = V(1, 0, 0).applyQuaternion(hand.quaternion);
        // 팔뚝은 팔꿈치 쪽으로, 단 손목은 MAXW 이상 꺾이지 않음 (넘으면 팔꿈치 쪽을 포기하고 손 방향을 따름)
        const joint = w.clone().addScaledVector(hz, JOINT);
        let f = api.elbow.clone().sub(joint).normalize();
        if (hz.angleTo(f) > MAXW) { const ax = new THREE.Vector3().crossVectors(hz, f).normalize(); f = hz.clone().applyAxisAngle(ax, MAXW); }
        const len = api.elbow.distanceTo(joint) + api.extra;
        // 뼈 0: 손목 (손등 폭 방향을 소매 단면 방향에 맞춤)
        const x = hx.clone().addScaledVector(hz, -hx.dot(hz)).normalize(), z = new THREE.Vector3().crossVectors(x, hz);
        const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, hz, z));
        b0.position.copy(w); b0.quaternion.copy(q0);
        b1.quaternion.setFromUnitVectors(V(0, 1, 0), f.applyQuaternion(q0.clone().invert()));
        b1.scale.set(1, Math.max(0.2, len / (SLEEVE_LEN - JOINT)), 1);
        api.forearmDir = f.applyQuaternion(q0);
        return api;
      },
    };
    api.setPose(HAND_POSES.relaxed);
    return api;
  }

  return { arm, poses: HAND_POSES, lerpPose, gripPose, materials: M };
}
