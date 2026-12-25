// 급습 맵 바깥 풍경: 담 너머 길 · 보도 · 실제 건물 모델 줄 · 가로수 · 세워 둔 차, 담 안쪽 잔디 띠와 나무
//   건물: assets/props/town(미국) · arab(중동) 묶음. 앞 = +z → 네 방향 모두 앞이 맵을 보게 돌려 세움
//   묶음 이름 'y…': 바깥이 보일 때만 그림 (방향마다 하나로 합쳐 화면 밖이면 통째로 빠짐)
import * as THREE from 'three';
import { Flora } from '../zone/flora.js';
import { GLTFLoader } from '../../../lib/jsm/loaders/GLTFLoader.js';
import { LITE } from '../../settings.js';

// 밤 건물 재질: arm 그림의 파랑 칸(원래 금속)에 창문 자리를 담아 둠 → 칸마다 불이 켜진 창 · 꺼진 창
export function nightTown(m, { warm = 0xffc27a, cool = 0xcfe0ff, on = 0.36, power = 0.75, cell = [3.1, 3.3, 3.1] } = {}) {
  m.metalnessMap = null; m.metalness = 0; m.aoMap = null; m.envMapIntensity = 0.7;
  const u = { uWarm: { value: new THREE.Color(warm) }, uCool: { value: new THREE.Color(cool) }, uOn: { value: on }, uPow: { value: power }, uCell: { value: new THREE.Vector3(...cell) } };
  m.customProgramCacheKey = () => 'nightTown';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 tw = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n tw = instanceMatrix * tw;\n #endif\n vTW = (modelMatrix * tw).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW; uniform vec3 uWarm, uCool, uCell; uniform float uOn, uPow;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = max(roughnessFactor, 0.82);')   // 가로등 빛이 매끈한 벽에서 점점이 튀지 않게
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float w = smoothstep(0.35, 0.7, texture2D(roughnessMap, vRoughnessMapUv).b); vec3 c = floor(vTW / uCell + 0.02); float h = fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453), k = fract(h * 57.31);
        totalEmissiveRadiance += w * step(1.0 - uOn, h) * mix(uWarm, uCool, step(0.7, k)) * (0.35 + 0.65 * fract(h * 113.7)) * uPow * (0.45 + 0.55 * diffuseColor.rgb); }`);
  };
  return m;
}

const SIDES = { N: [0, -1, 0], S: [0, 1, Math.PI], W: [-1, 0, Math.PI / 2], E: [1, 0, -Math.PI / 2] };   // 바깥쪽 방향 · 앞이 맵을 보는 각도

export async function backdrop({ town, cfg, props, group, groupOf, F, slab2, box, coll, MT, pbr, later, entries, holes, seed, quality, gate, planW, roofs, palms, lamps, marks }) {
  // 난수는 따로: 기기마다 풍경 양이 달라도 건물 안 배치 · 마당 나무 자리는 협동하는 모두가 같아야 함
  const rng = (k) => { let a = (seed * 2654435761 + k * 40503) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  let rand = rng(1);
  const B = cfg.bound, PI = Math.PI, set = town.set, rr = (a, b) => a + rand() * (b - a);
  // 땅 그림 (잔디 · 모래)
  const land = (n, rep, tint) => {
    const t = pbr.loader.load(new URL(`../../../assets/bio/ground/${n}.webp`, import.meta.url).href, (t) => { pbr.dropAfterUpload(t); const im = t.image; if (!im || !pbr.maxSize) return; const c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = pbr.aniso; t.colorSpace = THREE.SRGBColorSpace; return { mat: new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 0.95 }), u: 1, v: 1 };
  };
  const lawn = town.sand ? land('gravelly_sand', 0.22, 0xbfae92) : land('leafy_grass', 0.3, 0xa9b494);
  const at = (s, u, d) => { const [nx, nz] = SIDES[s]; return nx ? [nx * (B + d), u] : [u, nz * (B + d)]; };
  const strip = (s, u0, u1, d0, d1, y0, y1, m) => { const [a, b] = at(s, u0, d0), [c, d] = at(s, u1, d1); slab2(Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d), y0, y1, m); };
  const yel = town.sand ? null : { mat: new THREE.MeshStandardMaterial({ color: 0xa8842c, roughness: 0.8 }), u: 1, v: 1 }, R0 = town.d ?? 15, trees = [];

  // ───── 담 너머: 길 · 보도 · 건물 줄 ─────
  for (const s of ['N', 'S', 'W', 'E']) group('y' + s, () => {
    const ns = s === 'N' || s === 'S', L = B + (ns ? 90 : 0), Lr = B + (ns ? 90 : 2);
    strip(s, -Lr, Lr, 0, 2, -0.3, 0.12, MT.pave); strip(s, -Lr, Lr, 2, 11, -0.3, 0, MT.asphalt); strip(s, -Lr, Lr, 11, 13, -0.3, 0.12, MT.pave); strip(s, -Lr - (ns ? 0 : 11), Lr + (ns ? 0 : 11), 13, 100, -0.3, 0.06, town.paved ? MT.pave : lawn);
    if (yel) for (let u = -L; u < L; u += 7) strip(s, u, u + 3, 6.42, 6.58, 0, 0.012, yel);
    const ids = (town[s] || '').split(' ').filter(Boolean), Lh = B + (ns ? 34 : 10), gap = town.gap ?? 0.3; if (!ids.length) return;
    const row = []; let w = 0; for (let i = 0; w < Lh * 2 && i < 60; i++) { const [id, q = 1] = ids[i % ids.length].split('*'), g = props.geo.get(set + '/' + id); if (!g) break; const b = g.boundingBox, k = +q, bw = (b.max.x - b.min.x) * k; row.push([id, k, w + bw / 2, (b.max.z - b.min.z) / 2 * k]); w += bw + gap * (gap > 1 ? rr(0.6, 1.4) : 1); }
    for (const [id, k, c, hz] of row) { const [x, z] = at(s, (c - w / 2) * (s === 'S' || s === 'W' ? -1 : 1), R0 + hz + (gap > 1 ? rr(0, 3) : 0)); F(set + '/' + id, x, z, SIDES[s][2], { c: false, s: k, y: 0.05 }); }
    // 길가: 세워 둔 차 · 가로등 · 소화전
    if (town.cars) for (let i = 0, n = LITE ? 2 : 4; i < n; i++) { const u = (i + rr(0.2, 0.8)) / n * 2 * B - B, far = i % 2, [x, z] = at(s, u, far ? 9.7 : 3.3); if (s === 'S' && !far && Math.abs(u - gate[0]) < gate[1] + 4) continue; F('cars/' + town.cars[(i * 3 + s.charCodeAt(0)) % town.cars.length], x, z, (ns ? PI / 2 : 0) + (far ? PI : 0) + rr(-0.03, 0.03), { c: false }); }
    if (!town.sand) for (let u = -B + 14, i = 0; u < B; u += 26, i++) { const [x, z] = at(s, u, 11.6); F('x:plamp', x, z, SIDES[s][2] + PI, { c: false }); box(x, 4.15, z, 0.3, 0.05, 0.3, MT.lampOn, false); }
    if (town.trees) for (let u = -B - 10; u < B + 10; u += 11) { const [x, z] = at(s, u + rr(-1.5, 1.5), 12.3); if (rand() < 0.8) trees.push([x, z]); if (rand() < (town.sand ? 0.25 : 0.5)) { const [a, b] = at(s, u + rr(-4, 4), rr(13.6, 14.6)); if (gap > 1) trees.push([a, b]); } }
  });
  if (town.sky) group('yK', () => { for (const [id, x, z, ry = 0, k = 1] of town.sky) F(set + '/' + id, x, z, ry, { c: false, s: k }); });

  // ───── 담 안쪽: 잔디 띠 + 나무 (문 앞 · 소품 · 건물과 겹치지 않는 자리만) ─────
  const clear = (x, z, r) => !later.some(p => /^(out|f)/.test(p.G) && Math.hypot(p.x - x, p.z - z) < r) && !entries.some(e => Math.hypot(e.x - x, e.z - z) < 6) && !holes.some(h => x > h[0] - r && x < h[1] + r && z > h[2] - r && z < h[3] + r);
  // ───── 마당 · 지붕 · 외벽 꾸밈: 주차 칸 · 세워 둔 차 · 화단 섬 · 마당등 / 실외기 · 환기 장치 · 물받이 ─────
  const inHole = (x, z, r = 0) => holes.some(h => x > h[0] - r && x < h[1] + r && z > h[2] - r && z < h[3] + r);
  const free = (x, z, r) => clear(x, z, r) && !(marks || []).some(m => x > m.x0 - r && x < m.x1 + r && z > m.z0 - r && z < m.z1 + r) && !yardProps.some(q => Math.hypot(q[0] - x, q[1] - z) < r + q[2]), yardProps = [];
  const dress = () => {
    const C = { broad: 0.3, step: 2.8, len: 5.2 }, line = { mat: new THREE.MeshStandardMaterial({ color: 0xb9b6ac, roughness: 0.8 }), u: 1, v: 1 };
    if (!town.sand && town.lot !== false) for (const s of [-1, 1]) {   // 서 · 동쪽 담을 따라 주차 줄 (여섯 칸마다 화단 섬)
      const X = s * (B - 3.75), xc = X - s * C.len / 2; let k = 0, open = false;
      for (let z = -B + 9; z < B - 8; z += C.step, k++) {
        const ok = free(xc, z, 3.1);
        if (k % 7 === 6) {   // 화단 섬: 갓돌 + 잔디 + 나무, 하나 걸러 마당등
          open = false; if (!ok) continue;
          box(xc, 0.07, z, C.len - 0.3, 0.14, 2.1, MT.sill); slab2(xc - C.len / 2 + 0.33, xc + C.len / 2 - 0.33, z - 0.87, z + 0.87, 0.1, 0.15, lawn); yardProps.push([xc, z, 2.6]);
          if (town.trees) trees.push([xc + s * 1.1, z, 1]);
          if (k % 14 === 6) { const lx = xc - s * 1.7, hx = lx - s * 1.75; F('x:slamp', lx, z, -s * Math.PI / 2 + Math.PI / 2 + (s > 0 ? 0 : 0), { c: false, y: 0.1 }); coll(lx, 3.5, z, 0.1, 3.5, 0.1); lamps.push({ head: new THREE.Vector3(hx, 7.0, z), h: 7.0, power: 0.7 }); }
          continue;
        }
        if (!ok) { open = false; continue; }
        const ln = (q) => slab2(xc - C.len / 2, xc + C.len / 2, q - 0.05, q + 0.05, 0, 0.008, line); if (!open) ln(z - C.step / 2); ln(z + C.step / 2); open = true;
        box(X - s * 0.55, 0.06, z, 0.16, 0.12, 1.7, MT.conc, false);
        if (town.cars && rand() < (town.full ?? 0.26)) { const r = rand(), id = town.cars[Math.floor(rand() * town.cars.length)]; F('cars/' + id, X - s * 3.1 + rr(-0.2, 0.2), z + rr(-0.14, 0.14), s * Math.PI / 2 + (r < 0.25 ? Math.PI : 0) + rr(-0.03, 0.03)); }
      }
    }
    if (!town.sand) { F('out/stop', gate[0] - gate[1] + 1.1, B - 1.5, Math.PI, { c: false }); coll(gate[0] - gate[1] + 1.1, 1.2, B - 1.5, 0.05, 1.2, 0.05); slab2(gate[0] - gate[1] + 1, gate[0] - 0.4, B - 3.4, B - 3.0, 0, 0.008, line); slab2(gate[0] - 0.06, gate[0] + 0.06, B - 12, B - 3.4, 0, 0.008, yel || line); }
    // 지붕: 공조기 · 환기구 (넓이만큼)
    for (const [a, b, c, d, y] of roofs) { const w = b - a, l = d - c; if (w < 5 || l < 5) continue; const n = Math.min(4, 1 + Math.floor(w * l / 110)); for (let i = 0; i < n; i++) { const x = a + w * (i + rr(0.3, 0.7)) / n, z = c + l * rr(0.3, 0.7); if (town.sand) F(i % 2 ? 'out/cond' : 'out/wtank', x, z, rr(0, 6), { c: false, y, s: 1.1 }); else { F('out/hvac', x, z, rand() < 0.5 ? 0 : Math.PI / 2, { c: false, y, s: 1.25 }); if (rand() < 0.6) F('out/cond', x + 2.2, z + 0.6, 0, { c: false, y }); } } }
    // 외벽: 창문형 에어컨 · 물받이 관 · 바닥 실외기
    for (const w of planW) {
      const ax = w.az === w.bz, L = Math.hypot(w.bx - w.ax, w.bz - w.az), P = (t) => ax ? [Math.min(w.ax, w.bx) + t, w.az] : [w.ax, Math.min(w.az, w.bz) + t], [mx0, mz0] = P(L / 2), o = [1, -1].map(k => inHole(mx0 + (ax ? 0 : k * 0.6), mz0 + (ax ? k * 0.6 : 0))); if (o[0] === o[1] || w.y < 0) continue;
      const k = o[0] ? -1 : 1, nx = ax ? 0 : k, nz = ax ? k : 0, e = w.th / 2, rot = Math.atan2(nx, nz);
      if (town.wac) for (const [t0, t1, kind, sl] of w.ops) if (kind === 'win' && t1 - t0 > 0.9 && t1 - t0 < 2.6 && rand() < town.wac) { const [x, z] = P((t0 + t1) / 2); F('out/wac', x + nx * (e + 0.1), z + nz * (e + 0.1), rot, { c: false, y: w.y + (sl ?? 0.95) + 0.02 }); }
      if (w.y > 0.1 || L < 7) continue;
      const hit = (t, r) => { const [x, z] = P(t); return planW.some(q => (q.az === q.bz) === ax && Math.abs(ax ? q.az - w.az : q.ax - w.ax) < 0.3 && q.ops.some(([a, b]) => { const m = (ax ? Math.min(q.ax, q.bx) : Math.min(q.az, q.bz)); return (ax ? x : z) > m + a - r && (ax ? x : z) < m + b + r; })) || (marks || []).some(m => x > m.x0 - 1 && x < m.x1 + 1 && z > m.z0 - 1 && z < m.z1 + 1); };
      { const t = [0.5, L - 0.5, 1.2].find(q => !hit(q, 0.15)); if (t !== undefined) { const [x, z] = P(t), rf = roofs.find(r => x - nx * 0.8 > r[0] - 0.2 && x - nx * 0.8 < r[1] + 0.2 && z - nz * 0.8 > r[2] - 0.2 && z - nz * 0.8 < r[3] + 0.2); if (rf) { const h = rf[4]; box(x + nx * (e + 0.07), h / 2 + 0.05, z + nz * (e + 0.07), 0.09, h - 0.1, 0.09, MT.frame, false); for (let q = 1.2; q < h; q += 2.4) box(x + nx * (e + 0.05), q, z + nz * (e + 0.05), ax ? 0.16 : 0.1, 0.05, ax ? 0.1 : 0.16, MT.rail, false); } } }
      if (town.cond !== false) for (let i = 0; i < 6; i++) { const t = rr(2, L - 2), [x, z] = P(t), cx = x + nx * (e + 0.55), cz = z + nz * (e + 0.55); if (rand() < 0.6 || hit(t, 1.1) || !free(cx, cz, 1.3)) continue; F('x:cond', cx, cz, rot); yardProps.push([cx, cz, 0.8]); box(x + nx * (e + 0.05), 1.3, z + nz * (e + 0.05), 0.06, 1.5, 0.06, MT.white, false); break; }
    }
  };
  rand = rng(2);
  group('out', () => {
    const W = 3.2, sp = { N: [-B + 0.3, B - 0.3], W: [-B + W + 0.3, B - 0.5], E: [-B + W + 0.3, B - 0.5] };
    for (const s of ['N', 'W', 'E']) { const [a, b] = sp[s]; strip(s, a, b, -0.3 - W, -0.3, 0, 0.05, lawn); strip(s, a, b, -0.48 - W, -0.3 - W, 0, 0.12, MT.sill);
      if (town.trees) for (let u = a + 4; u < b - 3; u += rr(7, 10.5)) { const [x, z] = at(s, u, -1.9 + rr(-0.4, 0.4)); if (clear(x, z, 2.6)) trees.push([x, z, 1]); } }
  });
  rand = rng(3); group('out', () => dress());
  if (town.sand) {   // 야자수: 배치표 자리 + 담 안팎 (잎은 투명 그림이라 따로 읽음)
    rand = rng(4); const L = palms.map(([x, z, s]) => [x, z, s]);
    for (const s of ['N', 'W', 'E']) for (let u = -B + 8; u < B - 6; u += rr(9, 17)) { const [x, z] = at(s, u, rr(-3.2, -1.6)); if (clear(x, z, 2.4)) L.push([x, z, rr(0.75, 1.15)]); }
    for (const [x, z] of L) coll(x, 2, z, 0.16, 2, 0.16);
    for (const s of ['N', 'S', 'W', 'E']) for (let u = -B; u < B; u += rr(8, 20)) { const [x, z] = at(s, u, rr(11.6, 12.8)); L.push([x, z, rr(0.8, 1.35), 1]); }
    try {
      const g = await new GLTFLoader().loadAsync(new URL('../../../assets/props/palm.glb', import.meta.url).href), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); g.scene.updateMatrixWorld(true);
      const parts = []; g.scene.traverse(o => { if (o.isMesh) parts.push(o); });
      for (const o of parts) {
        const leaf = /leaf/i.test(o.material.name), mt = new THREE.MeshStandardMaterial({ map: o.material.map, roughness: 0.92, color: leaf ? 0xc8c4a4 : 0xffffff }); if (leaf) { mt.alphaTest = 0.4; mt.side = THREE.DoubleSide; } mt.map.anisotropy = pbr.aniso; o.geometry.applyMatrix4(o.matrixWorld);
        for (const far of [0, 1]) { const S = L.filter(p => !!p[3] === !!far); if (!S.length) continue; const im = new THREE.InstancedMesh(o.geometry, mt, S.length); S.forEach(([x, z, s], i) => { m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, x * 3.1 + z * 1.7), new THREE.Vector3(s, s * (0.94 + (i % 5) * 0.04), s)); im.setMatrixAt(i, m); }); im.computeBoundingSphere(); im.castShadow = !far && !LITE && !leaf; im.name = 'palm'; im.userData.noAO = true; groupOf(far ? 'yT' : 'out').add(im); }
      }
    } catch (e) { console.warn('야자수', e.message); }
  }
  if (!town.trees || !trees.length) return null;
  const bio = { id: 'raid', sunC: 0xb8c4d8, sun: 0.35, tTint: town.tint || [0x9aa68a, 0xb4b48a] };
  const fl = new Flora({ add: (m) => groupOf('yT').add(m) }, null, bio, { quality });
  await fl.trees(trees.map(([x, z, col], i) => { const s = rr(0.62, 0.95) * (town.ts || 1); if (col) coll(x, 2, z, 0.2, 2, 0.2); return { n: town.trees[i % town.trees.length], x, z, y: 0, s, r: rand() * 6.28, c: rand() }; }));
  return fl;
}
