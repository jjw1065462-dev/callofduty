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

  // 손바닥 윤곽 (위에서 본 모양: 손목 쪽이 좁고 손가락 쪽이 넓음) → 두께 방향으로 돌출
  const palmGeo = (() => {
    const pts = [[-0.028, -0.042], [0.028, -0.042], [0.034, -0.005], [0.035, 0.03], [0.031, 0.04], [-0.031, 0.04], [-0.036, 0.03], [-0.037, -0.005]];
    const g = extrude(pts, 0.03, { bevel: 0.0095, uv: 0.06 }); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.003); return g;
  })();
  const backGeo = (() => {
    const pts = [[-0.024, -0.034], [0.024, -0.034], [0.03, 0.0], [0.03, 0.022], [-0.031, 0.022], [-0.032, 0.0]];
    const g = extrude(pts, 0.004, { bevel: 0.002, uv: 0.06 }); g.rotateX(-Math.PI / 2); return g;
  })();
  const seg = (len, r) => { const g = new THREE.CapsuleGeometry(r, len, 4, 12); g.rotateX(Math.PI / 2); g.translate(0, 0, -len / 2); return g; };

  function buildHand(side) {
    const root = new THREE.Group(); root.name = side > 0 ? 'handR' : 'handL';
    const ts = -side; // 엄지 쪽 x 부호
    const mirror = (pts) => pts; void mirror;
    // 손바닥 + 두덩 (엄지 쪽 / 새끼 쪽)
    add(root, palmGeo, M.leatherBox);
    const thenar = add(root, new THREE.SphereGeometry(1, 16, 12), M.leather, ts * 0.024, -0.009, 0.014); thenar.scale.set(0.019, 0.0095, 0.028);
    const hypo = add(root, new THREE.SphereGeometry(1, 14, 10), M.leather, -ts * 0.027, -0.009, 0.022); hypo.scale.set(0.012, 0.0075, 0.022);
    // 손바닥 보강 패치
    const patch = add(root, roundBox(0.05, 0.004, 0.05, 0.002), M.armorEdge, ts * 0.004, -0.0175, 0.006); patch.rotation.y = ts * 0.15;
    // 손등: 니트 원단 + 성형 보호판 + 너클 가드
    add(root, backGeo, M.knit, 0, 0.0155, 0.004);
    const plate = add(root, new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.armor, 0, 0.014, 0.004); plate.scale.set(0.027, 0.0065, 0.024); // 손등 보호판
    add(root, roundBox(0.082, 0.008, 0.022, 0.004), M.armorEdge, 0, 0.0155, -0.036, -0.12, 0, 0);   // 너클 띠
    FINGERS.forEach((f, i) => {
      const d = add(root, new THREE.SphereGeometry(1, 14, 10), M.armor, ts * (0.03 - i * 0.02), 0.0185, -0.038 + f.dz * 0.5);
      d.scale.set(0.0094, 0.0036, 0.0098);
    });
    // 손가락
    const fingers = [];
    FINGERS.forEach((f, i) => {
      const base = new THREE.Group(); base.position.set(ts * (0.03 - i * 0.02), FAXIS_Y + [0, 0.001, 0, -0.002][i], -FBASE + f.dz); root.add(base);
      let parent = base; const joints = [];
      f.lens.forEach((len, k) => {
        const j = new THREE.Group(); parent.add(j); joints.push(j);
        const rr = f.r * (1 - k * 0.075);
        add(j, seg(len, rr), M.leather);
        if (k < 2) add(j, roundBox(rr * 1.7, 0.0032, len * 0.56, 0.0015), M.armor, 0, rr * 0.9, -len * 0.52);   // 손가락 등 패드
        else add(j, new THREE.SphereGeometry(rr * 0.98, 10, 8), M.armorEdge, 0, -rr * 0.12, -len - rr * 0.1).scale.set(1, 0.92, 0.6); // 손끝 보강
        const nx = new THREE.Group(); nx.position.z = -len; j.add(nx); parent = nx;
      });
      fingers.push({ base, joints });
    });
    // 엄지: 손바닥 안쪽에서 시작, 손바닥 쪽 대각선으로 굽음
    const tBase = new THREE.Group(); tBase.position.set(ts * 0.033, -0.011, 0.02); root.add(tBase);
    const tRoll = new THREE.Group(); tRoll.rotation.z = -ts * 45 * DEG; tBase.add(tRoll);
    let tp = tRoll; const tj = [];
    THUMB.forEach(([len, r], k) => {
      const j = new THREE.Group(); tp.add(j); tj.push(j);
      add(j, seg(len, r), M.leather);
      if (k === 1) add(j, roundBox(r * 1.5, 0.0045, len * 0.55, 0.002), M.armor, 0, r * 0.93, -len * 0.5);
      const nx = new THREE.Group(); nx.position.z = -len; j.add(nx); tp = nx;
    });
    // 손목 커프 + 벨크로 띠 + 당김 탭
    const cuff = add(root, new THREE.CylinderGeometry(0.038, 0.042, 0.075, 24, 1, true), M.leather, 0, 0.0, 0.07, Math.PI / 2); cuff.scale.set(1, 1, 0.66);
    cuff.material = M.leather; cuff.geometry.translate(0, 0, 0);
    const band = add(root, new THREE.CylinderGeometry(0.0445, 0.0445, 0.03, 28), M.strap, 0, 0.0, 0.072, Math.PI / 2); band.scale.set(1, 1, 0.68);
    add(root, roundBox(0.026, 0.006, 0.034, 0.0025), M.tab, -ts * 0.016, 0.03, 0.072, 0, 0, -ts * 0.3);
    const wrist = new THREE.Object3D(); wrist.position.set(0, 0.0, 0.088); root.add(wrist);
    root.userData = { side, fingers, thumb: { base: tBase, joints: tj }, wrist, R: null };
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
