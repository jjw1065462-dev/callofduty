// 좀비 조형 결과 → three.js 메시 (재질 · 부속: 눈알 · 사슬 · 철근 · 벨트 · 컨테이너 조각)
//   미리 구운 파일(assets/models/zombies/<id>.bin)을 읽거나, 없으면 그 자리에서 조형 (느림)
import * as THREE from 'three';
import { unpackZombie } from './zombiePack.js';
export { unpackZombie };

let MATS = null;
function mats() {
  if (MATS) return MATS;
  const S = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o });
  const cloth = S({ roughness: 0.95 });
  MATS = {
    skin: S({ roughness: 0.6 }), ref: S({ roughness: 0.55 }),
    flesh: S({ roughness: 0.25 }), mouth: S({ roughness: 0.45 }), socket: S({ roughness: 0.6 }),
    teeth: S({ roughness: 0.45 }), bone: S({ roughness: 0.5 }), nail: S({ roughness: 0.4 }),
    growth: S({ roughness: 0.28 }),
    glow: S({ roughness: 0.4, emissive: 0xff7a1e, emissiveIntensity: 2.2 }),
    core: S({ roughness: 0.3, emissive: 0xff8a2a, emissiveIntensity: 3.2 }),
    pants: cloth, riot: cloth, armor: S({ roughness: 0.45 }), shirt: cloth, hoodie: cloth, hood: cloth, track: cloth, uniform: cloth, uShirt: cloth,
    vest: S({ roughness: 0.8 }), reflect: S({ roughness: 0.3, metalness: 0.6 }),
    boot: S({ roughness: 0.7 }), sole: S({ roughness: 0.85 }),
    // 부속
    eye: new THREE.MeshStandardMaterial({ color: 0x8f8a6a, roughness: 0.12, emissive: 0x2a2610, emissiveIntensity: 0.5 }),
    eyeGlow: new THREE.MeshStandardMaterial({ color: 0xffb060, roughness: 0.2, emissive: 0xff8a2a, emissiveIntensity: 2.5 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x3a3631, roughness: 0.55, metalness: 0.75 }),
    rust: new THREE.MeshStandardMaterial({ color: 0x5a3422, roughness: 0.85, metalness: 0.3 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x1c1612, roughness: 0.6 }),
    container: new THREE.MeshStandardMaterial({ color: 0x7c2a1c, roughness: 0.75, metalness: 0.45 }),
  };
  return MATS;
}
const FALLBACK = () => mats().skin;

// 조형 몸: 재질 하나 (꼭짓점 색 + 꼭짓점 거칠기 + 꼭짓점 발광)
const BODY = {};
// 드문 변종 색 (같은 종류라도 가끔 다른 겉모습): 몸 색 배율 · 은은한 발광 · 눈 색
export const VARIANTS = {
  pale:    { name: '창백', tint: [1.45, 1.38, 1.3], emissive: 0x000000, eye: 0xff2a1a },        // 핏기 없는 흰 피부 + 붉은 눈
  charred: { name: '탄화', tint: [0.32, 0.28, 0.26], emissive: 0x2a0c02, eye: 0xff7a1e },       // 새카맣게 탄 살 + 잔불 눈
  toxic:   { name: '독성', tint: [0.72, 1.2, 0.55], emissive: 0x0b2406, eye: 0x8aff3a },        // 녹색 고름 + 형광 눈
  blood:   { name: '피범벅', tint: [1.3, 0.52, 0.48], emissive: 0x000000, eye: 0xffd040 },       // 피에 젖은 몸
  drowned: { name: '익사체', tint: [0.72, 0.88, 1.25], emissive: 0x020812, eye: 0x7ad8ff },     // 강에서 올라온 퍼렇게 불은 몸
  // 화염방사기에 타는 단계 (변종 목록에는 없음): 그을림 → 검게 탐 → 숯 (잔불이 은은히)
  char1:   { name: '그을림', tint: [0.6, 0.43, 0.34], emissive: 0x0a0200, eye: 0xff7a1e },
  char2:   { name: '탐', tint: [0.27, 0.2, 0.16], emissive: 0x140400, eye: 0xff7a1e },
  char3:   { name: '숯', tint: [0.1, 0.085, 0.075], emissive: 0x220700, eye: 0xff5a10 },
};
const EYES = {};
export function variantEyeMaterial(v) {
  const V = VARIANTS[v]; if (!V) return null;
  return EYES[v] ||= new THREE.MeshStandardMaterial({ color: V.eye, roughness: 0.2, emissive: V.eye, emissiveIntensity: 2.4 });
}
export function bodyMaterial(tint = null, variant = null) {   // tint: [r,g,b] 꼭짓점 색에 곱함 (개체마다 피부 톤 다르게) · variant: VARIANTS 이름
  const VV = VARIANTS[variant];
  if (VV) tint = VV.tint;
  const key = (tint ? tint.join(',') : '') + (VV ? ':' + variant : '');
  if (BODY[key]) return BODY[key];
  const M = BODY[key] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  if (tint) M.color.setRGB(tint[0], tint[1], tint[2]);
  if (VV) M.emissive.setHex(VV.emissive);
  M.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float rough;\nattribute float emit;\nvarying float vRough;\nvarying float vEmit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRough = rough; vEmit = emit;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRough;\nvarying float vEmit;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vRough;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vEmit;');
  };
  M.customProgramCacheKey = () => 'zombieBody1';
  return M;
}
function regionMesh(r) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(r.nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(r.col, 3));
  g.setAttribute('rough', new THREE.BufferAttribute(r.rough, 1));
  g.setAttribute('emit', new THREE.BufferAttribute(r.emit, 1));
  g.setIndex(new THREE.BufferAttribute(r.idx, 1));
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, bodyMaterial()); mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

// 부속 도형
export function extraMesh(e, glowEyes) {
  const M = mats(), s = e.s, V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const R = new THREE.Matrix4().set(e.R[0], e.R[3], e.R[6], 0, e.R[1], e.R[4], e.R[7], 0, e.R[2], e.R[5], e.R[8], 0, 0, 0, 0, 1);
  if (e.type === 'eye') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(e.r * s, 16, 12), glowEyes ? M.eyeGlow : M.eye);
    m.position.copy(V(e.t)); return m;
  }
  if (e.type === 'rebar') {
    const a = V(e.a), b = V(e.b), l = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(e.r * s, e.r * s, l * 1.0, 8), M.rust);
    m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; return m;
  }
  if (e.type === 'belt') {
    const g = new THREE.Group(), band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, e.h * s, 40, 1, true), M.leather);
    band.scale.set(e.rx * s, 1, e.rz * s); band.material = M.leather; band.material.side = THREE.DoubleSide; g.add(band);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07 * s, 0.055 * s, 0.015 * s), M.iron); buckle.position.set(0, 0, e.rz * s + 0.004 * s); g.add(buckle);
    g.position.copy(V(e.t)); return g;
  }
  if (e.type === 'chainWrap' || e.type === 'chainHang') {
    const g = new THREE.Group(), link = e.link * s;
    const geo = new THREE.TorusGeometry(link * 0.5, link * 0.14, 6, 12); geo.scale(1, 1.5, 1);
    const pts = [];
    if (e.type === 'chainWrap') {
      const a = V(e.a), b = V(e.b), ax = b.clone().sub(a), L = ax.length(); ax.normalize();
      const u = new THREE.Vector3(1, 0, 0).cross(ax); if (u.lengthSq() < 1e-4) u.set(0, 0, 1).cross(ax); u.normalize(); const w = ax.clone().cross(u);
      const n = Math.ceil(e.turns * 2 * Math.PI * e.r * s / (link * 1.2) + L / (link * 1.2));
      for (let i = 0; i <= n; i++) { const t = i / n, ang = t * e.turns * Math.PI * 2; pts.push(a.clone().addScaledVector(ax, t * L).addScaledVector(u, Math.cos(ang) * e.r * s).addScaledVector(w, Math.sin(ang) * e.r * s)); }
    } else {
      const curve = new THREE.CatmullRomCurve3([V(e.a), ...e.pts.map(V)]), L = curve.getLength(), n = Math.ceil(L / (link * 1.15));
      for (let i = 0; i <= n; i++) pts.push(curve.getPointAt(i / n));
    }
    const low = new THREE.TorusGeometry(link * 0.5, link * 0.16, 3, 6); low.scale(1, 1.5, 1);   // 멀리서 쓰는 단순한 고리
    const im = new THREE.InstancedMesh(geo, M.iron, pts.length - 1), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
    im.userData.low = low; im.userData.full = geo;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = pts[i + 1].clone().sub(pts[i]).normalize();
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); q2.setFromAxisAngle(d, i % 2 ? Math.PI / 2 : 0); q.premultiply(q2);
      m4.compose(pts[i].clone().lerp(pts[i + 1], 0.5), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4);
    }
    im.castShadow = true; g.add(im); return g;
  }
  if (e.type === 'container') {
    // 골판 강판 조각 (찢긴 모서리), 안쪽이 살에 묻힘
    const g = new THREE.Group(), w = e.w * s, h = e.h * s, d = e.d * s;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(w * 2, h * 0.5, d * 2), M.container); g.add(plate);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(w * 2 / n * 0.45, h * 0.9, d * 2 * (0.75 + 0.25 * Math.sin(i * 2.7))), M.container);
      rib.position.set(-w + (i + 0.5) * w * 2 / n, h * 0.45, 0); g.add(rib);
    }
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w * 2, h * 1.6, h * 0.8), M.rust); lip.position.set(0, h * 0.2, d); g.add(lip);
    g.position.copy(V(e.t)); g.setRotationFromMatrix(R);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }
  return null;
}

export function zombieObject(z) {
  const root = new THREE.Group(); root.name = 'zombie:' + z.id;
  for (const r of z.regions) root.add(regionMesh(r));
  const glow = z.id === 'charger' || z.id === 'giga' || z.id === 'bruiser';
  for (const e of z.extras) { const m = extraMesh(e, glow); if (m) root.add(m); }
  return root;
}

export async function loadZombie(id, base) { return unpackZombie(await readZombieFile(id, base)); }
export async function readZombieFile(id, base = './assets/models/zombies/') {
  const r = await fetch(base + id + '.bin.gz');
  if (!r.ok) throw new Error('no baked ' + id);
  let ab = await r.arrayBuffer();
  const u = new Uint8Array(ab, 0, 2);
  if (u[0] === 0x1f && u[1] === 0x8b) ab = await new Response(new Blob([ab]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();   // 서버가 안 풀어 줬으면 직접
  return ab;
}
