// 사이트에서 받은 실사 모델 묶음(work · edu · shop · out)으로 만든 급습 맵 소품. 앞 = +z · 원점 = 바닥 가운데
//   이름(x:toilet · o:rackT …)과 충돌 크기는 예전 그대로라 배치표는 안 바뀜. 묶음을 못 읽으면 손으로 만든 예전 소품이 그대로 나옴
import * as THREE from 'three';
import { LITE } from '../../settings.js';
import { rbox } from '../raidProps.js';

const rng = (s) => { s = Math.abs(s * 9301 + 49297) % 2147483646 + 1; return () => ((s = s * 16807 % 2147483647) / 2147483647); };
const PI = Math.PI;

export function hdProps(flat, PR, X, OP) {
  const C = new Map(), F = (c, r = 0.6, m = 0) => { const k = c + ':' + r + ':' + m; if (!C.has(k)) C.set(k, flat(c, r, m)); return C.get(k); };
  const has = (id) => PR.geo.has(id);
  const P = (g, id, { s = 1, sx = s, sy = s, sz = s, ry = 0, rx = 0, x = 0, y = 0, z = 0 } = {}) => { if (!has(id)) return null; const m = PR.part(id); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, 0); m.position.set(x, y, z); g.add(m); return m; };
  // 화면 · 진열창처럼 스스로 빛나는 면만 따로 떼어 냄 (같은 그림을 빛으로도 씀)
  const glow = new Map(), glowOf = (set) => { if (!glow.has(set)) { const b = PR.mat.get(set), m = b.clone(); m.emissive = new THREE.Color(0xffffff); m.emissiveMap = b.map; m.emissiveIntensity = 0.85; m.metalnessMap = null; m.metalness = 0; m.name = b.name + ':glow'; glow.set(set, m); } return glow.get(set); };
  const cut = new Map();
  const split = (id, inside) => {
    if (cut.has(id)) return cut.get(id); const g = PR.geo.get(id), A = g.attributes, I = g.index.array, v = new THREE.Vector3(), out = [[], []];
    for (let i = 0; i < I.length; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(new THREE.Vector3().fromBufferAttribute(A.position, I[i + k])); v.multiplyScalar(1 / 3); out[inside(v) ? 1 : 0].push(I[i], I[i + 1], I[i + 2]); }
    const r = out.map(L => { const q = new THREE.BufferGeometry(), map = new Map(), src = []; const ix = L.map(i => { if (!map.has(i)) { map.set(i, src.length); src.push(i); } return map.get(i); }); for (const k of ['position', 'normal', 'uv']) { const n = A[k].itemSize, a = new Float32Array(src.length * n); src.forEach((i, j) => { for (let c = 0; c < n; c++) a[j * n + c] = A[k].array[i * n + c]; }); q.setAttribute(k, new THREE.BufferAttribute(a, n)); } q.setIndex(ix); return q; });
    cut.set(id, r); return r;
  };
  const PL = (g, id, inside, { s = 1, ry = 0, x = 0, y = 0, z = 0 } = {}) => { if (!has(id)) return; const [a, b] = split(id, inside), set = id.split('/')[0]; for (const [q, m] of [[a, PR.mat.get(set)], [b, glowOf(set)]]) { if (!q.index.count) continue; const k = new THREE.Mesh(q, m); k.scale.setScalar(s); k.rotation.y = ry; k.position.set(x, y, z); k.castShadow = m !== glowOf(set); g.add(k); } };
  const add = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const strips = new Map(), strip = (c, k = 2.2) => { const q = c + ':' + k; if (!strips.has(q)) strips.set(q, new THREE.MeshStandardMaterial({ color: 0x101010, emissive: c, emissiveIntensity: k, roughness: 0.4 })); return strips.get(q); };
  const BLK = F(0x0c0c0e, 0.4), CH = F(0xc2c6c9, 0.25, 0.6), DK = F(0x17181a, 0.55);
  const bottle = (g, x, y, z, c, h = 0.28) => { const m = F(c, 0.14, 0.1); add(g, cyl(0.033, 0.035, h * 0.62, 8), m, x, y + h * 0.31, z); add(g, cyl(0.012, 0.03, h * 0.18, 8), m, x, y + h * 0.71, z); add(g, cyl(0.012, 0.012, h * 0.2, 6), m, x, y + h * 0.9, z); add(g, cyl(0.0345, 0.0355, h * 0.26, 8), F(0xe2dcc8, 0.7), x, y + h * 0.3, z); };
  const GLS = [0x2f5a35, 0x6d3f1c, 0x9fb4ae, 0x8a5a1d, 0x1f3550, 0x8a2a22, 0xb59a52, 0x3c2a4a];

  // ───── 진열대 상품: 같은 물건을 몇 줄씩 나란히 ─────
  const GOODS = [['cereal', 0.19, 0.3, 0.13], ['granola', 0.13, 0.13, 0.08], ['soup', 0.09, 0.1, 0.09], ['canA', 0.1, 0.15, 0.1], ['canB', 0.12, 0.12, 0.12], ['jar', 0.14, 0.19, 0.14], ['jam', 0.07, 0.13, 0.07], ['pow', 0.14, 0.14, 0.14], ['ketch', 0.1, 0.17, 0.09], ['must', 0.1, 0.17, 0.09]];
  const COLD = [['milkA', 0.11, 0.21, 0.1], ['milkB', 0.12, 0.21, 0.12], ['jug', 0.13, 0.22, 0.13], ['uht', 0.11, 0.23, 0.08], ['jar', 0.14, 0.19, 0.14], ['jam', 0.07, 0.13, 0.07]];
  const stock = (g, L, r, { x0, x1, y, z, h, ry = 0, d = 0.24 }) => {   // z = 앞줄 · 뒤로 갈수록 -z
    let x = x0; const c = Math.cos(ry), s = Math.sin(ry), put = (n, px, py, pz) => P(g, 'shop/' + n, { x: px * c + pz * s, y: py, z: -px * s + pz * c, ry: ry + (r() - 0.5) * 0.14, s: 0.98 });
    while (x < x1 - 0.1) {
      const k = L.filter(q => q[2] < h - 0.01), q = k[Math.floor(r() * k.length)], [n, w, qh, qd] = q, cnt = 2 + Math.floor(r() * (0.62 / w));
      for (let i = 0; i < cnt && x + w < x1; i++, x += w + 0.006) {
        if (r() < 0.12) continue; const up = !LITE && qh * 2 < h - 0.01 && r() < 0.5 ? 2 : 1; for (let j = 0; j < up; j++) put(n, x + w / 2, y + j * qh, z - qd / 2);
        if (!LITE && qd * 2 < d && r() < 0.45) put(n, x + w / 2, y, z - qd * 1.6);
      }
      x += 0.02 + (r() < 0.12 ? 0.12 : 0);
    }
  };

  const G = (c, f) => (...a) => { const g = new THREE.Group(); f(g, ...a); if (c) g.userData.collider = typeof c === 'function' ? c(...a) : c; return g; };
  const N = {}, O = {}, def = (id, needs, c, f) => { if (needs.every(has)) N[id] = G(c, f); };   // 묶음이 있을 때만 바꿈
  const mirror = (g) => { add(g, rbox(0.54, 0.7, 0.03, 0.01), F(0xb8bcbe, 0.3, 0.6), 0, 1.5, -0.2); add(g, rbox(0.49, 0.65, 0.008, 0.003), new THREE.MeshStandardMaterial({ color: 0xaab4ba, roughness: 0.04, metalness: 1 }), 0, 1.5, -0.183); };

  // ───── 화장실 · 집 · 방 ─────
  def('toilet', ['work/toilet'], [0.2, 0.38, 0.32], (g) => P(g, 'work/toilet', { s: 0.98 }));
  def('basin', ['work/basin'], [0.28, 0.42, 0.22], (g) => { P(g, 'work/basin', { y: 0.36 }); mirror(g); });
  def('urinal', ['work/urinal'], [0.19, 0.5, 0.18], (g) => P(g, 'work/urinal', { y: 0.38, z: -0.03 }));
  if (has('work/showcur') && X.shower) { const old = X.shower; N.shower = (...a) => { const g = old(...a); P(g, 'work/showcur', { sx: 0.6, sz: 0.6, z: 0.36 }); return g; }; }
  def('bed', ['work/bed'], [0.8, 0.3, 1.05], (g) => P(g, 'work/bed', { sx: 0.97 }));
  def('bunk', ['work/bunk'], [0.48, 0.85, 1.0], (g) => P(g, 'work/bunk', { sx: 1.04 }));
  def('wardrobe', ['work/wardrobe'], [0.7, 1.02, 0.3], (g) => P(g, 'work/wardrobe'));
  def('fridge', ['work/fridge'], [0.35, 0.88, 0.34], (g) => P(g, 'work/fridge'));
  def('kitchen', ['work/kitchen'], [0.9, 0.45, 0.3], (g) => { P(g, 'work/kitchen'); P(g, 'work/micro', { x: 0.6, y: 0.93, z: -0.02, s: 0.9 }); });
  def('washer', ['work/washer'], [0.3, 0.45, 0.3], (g) => P(g, 'work/washer'));
  def('stove', ['work/stove'], [0.4, 0.46, 0.33], (g) => P(g, 'work/stove'));
  def('mattress', ['work/mattress'], null, (g) => P(g, 'work/mattress', { sz: 1.3, sy: 0.85 }));
  def('micro', ['work/micro'], null, (g) => P(g, 'work/micro'));
  def('coffee', ['work/coffee'], null, (g) => P(g, 'work/coffee'));
  def('pchair', ['out/pchair'], [0.26, 0.42, 0.26], (g) => P(g, 'out/pchair'));

  // ───── 사무실 ─────
  def('ochair', ['work/ochair'], null, (g) => P(g, 'work/ochair', { s: 0.88 }));
  def('pc', ['work/pc'], null, (g) => PL(g, 'work/pc', v => v.y > 0.17 && v.y < 0.54 && Math.abs(v.z + 0.101) < 0.004, { s: 0.94, x: 0.05, z: 0.03 }));
  def('file', ['work/file'], [0.24, 0.66, 0.31], (g) => P(g, 'work/file'));
  def('mtable', ['work/mtable'], [1.7, 0.38, 0.62], (g) => P(g, 'work/mtable'));
  def('locker', ['work/locker'], [0.6, 0.95, 0.25], (g) => P(g, 'work/locker'));
  def('counter', ['work/reception'], [2.1, 0.56, 0.4], (g) => { for (const s of [-1, 1]) P(g, 'work/reception', { x: s * 1.045 }); });
  def('safe', ['work/safe'], [0.32, 0.45, 0.31], (g) => P(g, 'work/safe'));
  if (has('work/server')) O.rackT = G([0.3, 1.0, 0.46], (g) => { P(g, 'work/server', { sx: 0.94, sy: 1.03, sz: 1.4 }); const r = rng(7); for (let i = 0; i < 16; i++) add(g, bx(0.012, 0.008, 0.004), strip([0x3ddc84, 0x3ddc84, 0x4fb0ff, 0xffa030][Math.floor(r() * 4)], 2), -0.19 + Math.floor(r() * 4) * 0.028, 0.34 + i * 0.094, 0.447); });
  if (has('work/printer')) O.printerT = G([0.4, 0.56, 0.28], (g) => P(g, 'work/printer', { s: 0.94 }));
  if (has('work/cooler')) O.coolerT = G([0.16, 0.6, 0.16], (g) => P(g, 'work/cooler'));
  if (has('work/cork')) O.noticeT = G(null, (g) => P(g, 'work/cork', { sx: 0.8, sy: 1.05, y: 1.0, z: 0.05 }));
  def('vending', ['work/vending'], [0.5, 0.92, 0.42], (g) => PL(g, 'work/vending', v => v.y > 0.74 && v.y < 1.78 && v.x < 0.2 && v.z < 0.36 && v.z > -0.3, { s: 0.97, z: 0.06 }));

  // ───── 깔판 · 모래주머니 ─────
  def('sbag', ['work/sandbag'], (n = 4) => [1.0, 0.13 * (n || 4), 0.26], (g, n = 4) => { const r = rng(17 + n); for (let k = 0; k < n; k++) { const o = k % 2; for (let i = 0; i < 4; i++) { const w = 0.5, x = -0.75 + i * w + (o ? (i < 2 ? -0.02 : 0.02) + (i - 1.5) * 0.02 : 0); P(g, 'work/sandbag', { x, y: k * 0.205 - 0.02, z: (r() - 0.5) * 0.05, ry: (r() - 0.5) * 0.16 + (r() < 0.5 ? PI : 0), sx: 0.96, sy: 1.08, sz: 1.08 }); } } });

  // ───── 학교 ─────
  def('lectern', ['edu/lectern'], [0.33, 0.56, 0.28], (g) => P(g, 'edu/lectern'));
  if (has('edu/hoop') && X.hoop) N.hoop = G(null, (g) => { const ST = F(0x5a5f64, 0.4, 0.6); for (const s of [-1, 1]) { add(g, rbox(0.06, 0.06, 0.98, 0.01), ST, s * 0.5, 3.6, 0.42, -0.1); add(g, rbox(0.06, 0.06, 1.02, 0.01), ST, s * 0.5, 3.0, 0.42, 0.25); add(g, rbox(0.1, 1.0, 0.03, 0.01), ST, s * 0.5, 3.3, 0.02); } P(g, 'edu/hoop', { y: 2.35, z: 0.69 }); });
  // 대기 의자 · 급식 식탁 · 물탱크 · 보일러 · 좌판 · 운동 기구 · 자루 · 스탠드 (more 묶음)
  def('bench3', ['more/wbench'], [0.95, 0.42, 0.3], (g) => P(g, 'more/wbench'));
  def('cafe', ['more/ctable'], [1.22, 0.38, 0.76], (g) => P(g, 'more/ctable'));
  def('stool', ['more/stool'], [0.17, 0.24, 0.17], (g) => P(g, 'more/stool'));
  def('tank', ['more/wtk'], [0.66, 0.8, 0.66], (g) => P(g, 'more/wtk'));
  def('boiler', ['more/boil'], [0.78, 1.1, 0.78], (g) => { P(g, 'more/boil'); const m = F(0x8c1410, 0.38, 0.1); add(g, cyl(0.062, 0.062, 1.32, 12), m, 0.625, 0.66, -0.255); for (const y of [0.03, 0.7]) add(g, cyl(0.1, 0.1, 0.05, 12), m, 0.625, y, -0.255); });
  const tent = [];
  def('stallM', ['more/stall'], [1.25, 0.46, 0.7], (g, s = 1) => {   // 천막은 아래에서도 보이게 양면 재질로 따로
    const [a, b] = split('more/stall', v => v.y > 1.9), k = ((s % 3) + 3) % 3; add(g, a, PR.mat.get('more')); add(g, b, tent[k] ??= Object.assign(PR.mat.get('more').clone(), { side: THREE.DoubleSide, color: new THREE.Color([0xd08a74, 0x86a8b4, 0xe6cf9c][k]) }));
  });
  def('tread', ['more/tread'], [0.42, 0.7, 0.95], (g) => P(g, 'more/tread'));
  def('dumb', ['more/dumb'], [0.86, 0.48, 0.4], (g) => P(g, 'more/dumb'));
  def('sacks', ['more/sack'], [0.55, 0.36, 0.42], (g, s = 1) => { const r = rng(s * 87 + 1); for (const [x, z, a] of [[-0.3, 0.1, 0.2], [0.3, 0.14, 2.3], [0.04, -0.26, 1.2]]) P(g, 'more/sack', { x, z, ry: a + r() * 0.6, s: 0.84 + r() * 0.16 }); });
  def('desklamp', ['more/tlamp'], null, (g) => PL(g, 'more/tlamp', v => v.y > 0.24));
  def('ice', ['more/icem'], [0.55, 0.75, 0.38], (g) => P(g, 'more/icem'));
  def('lowT', ['more/ltab'], [0.52, 0.22, 0.36], (g, s = 1) => { P(g, 'more/ltab'); const r = rng(s * 191 + 7); for (let i = 0; i < 2; i++) bottle(g, -0.3 + i * 0.42 + r() * 0.1, 0.44, -0.12 + r() * 0.2, GLS[Math.floor(r() * 8)], 0.3); for (let i = 0; i < 4; i++) add(g, cyl(0.032, 0.026, 0.09, 8), F(0xcfd8da, 0.12, 0.1), -0.1 + r() * 0.5, 0.485, -0.2 + r() * 0.4); });
  def('sbus', ['bus/bus'], [1.3, 1.5, 5.2], (g, no = 1) => { P(g, 'bus/bus'); P(g, 'bus/n' + no); });   // 스쿨버스: no = 번호 스티커 1~3
  def('exam', ['edu/exam'], [0.36, 0.38, 0.98], (g) => P(g, 'edu/exam', { sz: 0.96 }));
  def('vital', ['edu/vital'], null, (g) => P(g, 'edu/vital'));
  def('medcur', ['edu/medcur'], null, (g) => P(g, 'edu/medcur'));
  def('piano', ['edu/piano'], [0.8, 0.65, 0.34], (g) => P(g, 'edu/piano'));
  def('wfount', ['edu/fount'], [0.28, 0.45, 0.3], (g) => P(g, 'edu/fount', { y: 0.14 }));   // 식수대 (벽)
  def('picnic', ['edu/picnic'], [0.84, 0.4, 0.8], (g) => P(g, 'edu/picnic'));
  def('bookcase', ['edu/bookc'], [1.0, 0.98, 0.32], (g) => { P(g, 'edu/bookc', { z: 0.16 }); P(g, 'edu/bookc', { z: -0.16, ry: PI }); });
  def('lab', ['edu/lab'], [1.2, 0.47, 0.42], (g, s = 1) => {
    const r = rng(s * 311 + 9); P(g, 'edu/lab'); for (let i = 0; i < 2; i++) P(g, 'edu/scope', { x: -0.75 + i * 1.3 + r() * 0.2, y: 0.945, z: 0.12, ry: (r() - 0.5) * 0.9, s: 0.9 });
    for (let i = 0; i < 5; i++) { const x = -1.05 + r() * 2.1, z = -0.24 + r() * 0.2, q = F([0x4a90b8, 0x6fb06a, 0xc9a23a, 0xb8c6cc, 0x9a5a8a][i], 0.08, 0.05), y = 1.31; add(g, cyl(0.02, 0.07, 0.12, 12), q, x, y + 0.06, z); add(g, cyl(0.02, 0.02, 0.07, 10), F(0xc4d0d4, 0.08), x, y + 0.155, z); }
  });
  if (has('edu/cupA')) N.trophy = G([0.75, 1.0, 0.24], (g) => { const r = rng(51), WD = F(0x7a5636, 0.55); add(g, rbox(1.5, 0.72, 0.46, 0.01), WD, 0, 0.36, 0); add(g, bx(1.44, 1.22, 0.02), F(0x27496f, 0.8), 0, 1.35, -0.21); add(g, rbox(1.5, 0.05, 0.46, 0.01), WD, 0, 1.98, 0); for (const x of [-0.73, 0.73]) add(g, rbox(0.04, 1.26, 0.46, 0.006), WD, x, 1.35, 0); for (const y of [0.735, 1.14, 1.55]) { add(g, bx(1.42, 0.02, 0.38), F(0x8fa0a8, 0.15, 0.3), 0, y, 0); let x = -0.54; while (x < 0.6) { const s = 0.72 + r() * 0.4; add(g, bx(0.12, 0.045, 0.12), F(0x2a201a, 0.4), x, y + 0.032, 0); P(g, r() < 0.55 ? 'edu/cupB' : 'edu/cupA', { x, y: y + 0.054, s, ry: (r() - 0.5) * 0.7 }); x += 0.27 + r() * 0.1; } } });

  // ───── 가게 · 식당 ─────
  def('gondola', ['shop/gond', 'shop/soup'], [0.92, 0.74, 0.4], (g, s = 1) => { const r = rng(s * 619 + 5); for (const ry of [0, PI]) { P(g, 'shop/gond', { z: ry ? -0.2 : 0.2, ry }); for (const [y, h, z] of [[0.15, 0.31, 0.17], [0.48, 0.26, 0.145], [0.76, 0.25, 0.145], [1.03, 0.25, 0.145], [1.3, 0.3, 0.145]]) stock(g, GOODS, r, { x0: -0.89, x1: 0.89, y: y + 0.006, z: 0.2 + z, h, ry }); } });
  def('reach', ['shop/showc', 'shop/milkA'], [1.2, 1.02, 0.36], (g, k = 0) => { const r = rng(13 + k * 7); PL(g, 'shop/showc', v => v.y > 0.5 && v.y < 1.87 && v.z < -0.3); add(g, bx(2.24, 0.03, 0.05), strip(0xe8f4ff, 1.4), 0, 1.84, 0.22); for (const [y, z] of [[0.51, 0.24], [0.85, 0.2], [1.17, 0.2], [1.5, 0.2]]) stock(g, COLD, r, { x0: -1.12, x1: 1.12, y: y + 0.006, z, h: 0.3, d: 0.3 }); });
  def('till', ['shop/checko'], [0.94, 0.5, 0.42], (g) => P(g, 'shop/checko'));
  def('bar', ['shop/bar'], [1.0, 0.56, 0.36], (g, c = 0xff2f7a) => { for (const s of [-1, 1]) P(g, 'shop/bar', { x: s * 0.5 }); add(g, bx(1.98, 0.018, 0.02), strip(c), 0, 0.985, 0.31); add(g, bx(1.98, 0.018, 0.02), strip(c, 1.4), 0, 0.03, 0.31); add(g, cyl(0.02, 0.02, 1.96, 8), F(0xb08d4a, 0.25, 0.7), 0, 0.2, 0.42, 0, 0, PI / 2); const r = rng(c & 255); for (let i = 0; i < 5; i++) bottle(g, -0.8 + i * 0.38 + r() * 0.1, 0.565, -0.08, GLS[Math.floor(r() * 8)], 0.26); });
  def('backbar', ['shop/backbar'], [1.0, 1.1, 0.22], (g, s = 1, c = 0x8a5cff) => { const r = rng(s * 733 + 3); for (const k of [-1, 1]) P(g, 'shop/backbar', { x: k * 0.5 }); add(g, bx(1.86, 1.05, 0.005), strip(c, 0.3), 0, 1.5, -0.185); for (const y of [0.9, 1.24, 1.63]) { add(g, bx(1.86, 0.01, 0.012), strip(c, 2.2), 0, y - 0.012, 0.115); for (const k of [-0.5, 0.5]) for (let x = -0.38; x < 0.4; x += 0.108) if (r() < 0.86) bottle(g, k + x + r() * 0.02, y + 0.008, -0.05 + r() * 0.06, GLS[Math.floor(r() * 8)], 0.22 + r() * 0.08); } });
  def('booth', ['shop/booth'], [1.0, 0.5, 0.42], (g) => P(g, 'shop/booth'));
  if (has('shop/bootht') && X.dinerT) N.dinerT = G([0.62, 0.38, 0.42], (g) => {
    P(g, 'shop/bootht'); P(g, 'shop/ketch', { x: -0.12, y: 0.775, z: 0.02 }); P(g, 'shop/must', { x: -0.02, y: 0.775, z: 0.03, ry: 0.4 }); add(g, rbox(0.13, 0.13, 0.1, 0.008), CH, 0.14, 0.84, 0); add(g, bx(0.09, 0.09, 0.104), F(0xe2e0d8, 0.7), 0.14, 0.84, 0);
    for (const s of [-1, 1]) { add(g, rbox(0.34, 0.018, 0.24, 0.006), F(0x9aa0a4, 0.35, 0.5), s * 0.38, 0.786, s * 0.2, 0, s * 0.12); add(g, bx(0.3, 0.004, 0.2), F(0xe6dcc4, 0.85), s * 0.38, 0.798, s * 0.2, 0, s * 0.12); add(g, rbox(0.13, 0.04, 0.09, 0.015), F(0x5a2a18, 0.6), s * 0.35, 0.818, s * 0.2, 0, 0.4); add(g, cyl(0.036, 0.03, 0.11, 10), F(0xb03a2c, 0.3), s * 0.5, 0.83, -s * 0.18); }
    add(g, cyl(0.006, 0.006, 1.2, 5), BLK, 0, 2.5, 0); const h = flat(0x2a4438, 0.4).clone(); h.side = THREE.DoubleSide; add(g, new THREE.CylinderGeometry(0.05, 0.21, 0.17, 18, 1, true), h, 0, 1.86, 0); add(g, new THREE.SphereGeometry(0.05, 10, 8), strip(0xffd49a, 1.3), 0, 1.8, 0);
  });

  // ───── 클럽 ─────
  def('spk', ['shop/spk'], [0.46, 1.14, 0.38], (g) => P(g, 'shop/spk'));
  def('keg', ['shop/keg'], [0.2, 0.31, 0.2], (g) => P(g, 'shop/keg'));
  def('poker', ['shop/poker'], [1.12, 0.39, 0.6], (g) => P(g, 'shop/poker'));
  def('pool', ['shop/pool'], [1.28, 0.38, 0.7], (g) => P(g, 'shop/pool', { sy: 1.12 }));
  def('coats', ['shop/coats'], null, (g) => P(g, 'shop/coats'));
  def('wedge', ['shop/wedge'], [0.46, 0.17, 0.2], (g) => P(g, 'shop/wedge'));
  if (has('shop/mhead') && X.truss) N.truss = G(null, (g, w = 4) => {
    const ST = F(0x8f959a, 0.35, 0.6); for (const [y, z] of [[0, 0.14], [0, -0.14], [0.24, 0]]) add(g, cyl(0.022, 0.022, w, 8), ST, 0, y, z, 0, 0, PI / 2); const n = Math.round(w / 0.4); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; add(g, cyl(0.01, 0.01, 0.36, 5), ST, x, 0.12, 0.07, 0.5, 0, 0.7); add(g, cyl(0.01, 0.01, 0.36, 5), ST, x, 0.12, -0.07, -0.5, 0, -0.7); }
    const cs = [0xff2f7a, 0x2f7aff, 0x9a3cff, 0x20d0c0]; for (let i = 0; i < Math.round(w / 0.9); i++) { const x = -w / 2 + 0.45 + i * 0.9; if (i % 2) { P(g, 'shop/mhead', { x, y: -0.03, rx: PI, ry: i, s: 1.05 }); add(g, cyl(0.06, 0.06, 0.012, 14), strip(cs[i % 4], 3), x, -0.4, 0.02, 0.4); } else { P(g, 'shop/par', { x, y: -0.06, rx: PI - 0.3, s: 1.2 }); add(g, cyl(0.085, 0.085, 0.012, 14), strip(cs[i % 4], 3), x, -0.225, 0.05, -0.3); } }
  });
  if (has('shop/deck') && X.dj) { const old = X.dj; N.dj = (...a) => { const g = old(...a); for (const m of [...g.children]) if (m.position.y > 1.12 && Math.abs(Math.abs(m.position.x) - 0.75) < 0.01) g.remove(m); for (const x of [-0.75, 0.75]) P(g, 'shop/deck', { x, y: 1.105, z: -0.01, ry: PI, s: 1.05 }); return g; }; }

  // ───── 헬스장 ─────
  def('press', ['shop/press'], [0.7, 0.55, 0.66], (g) => P(g, 'shop/press'));
  def('gymrack', ['shop/rack'], [0.78, 1.0, 0.8], (g) => P(g, 'shop/rack'));

  // ───── 바깥 ─────
  def('dumpster', ['out/dumpster'], [0.95, 0.62, 0.58], (g) => P(g, 'out/dumpster', { y: -0.12 }));
  def('dumpB', ['out/dumpB'], [0.84, 0.56, 0.56], (g) => P(g, 'out/dumpB', { y: -0.13 }));
  def('hydrant', ['out/hyd'], [0.18, 0.38, 0.18], (g) => P(g, 'out/hyd'));
  def('postbox', ['out/mailbox'], [0.31, 0.64, 0.31], (g) => P(g, 'out/mailbox'));
  def('comp', ['out/hvac'], [1.18, 0.55, 0.6], (g) => P(g, 'out/hvac', { sx: 0.86, sy: 1.0, sz: 0.82, z: 0.08 }));
  def('cond', ['out/cond'], [0.36, 0.47, 0.36], (g) => P(g, 'out/cond'));
  def('streetbin', ['out/basket'], [0.34, 0.48, 0.34], (g) => P(g, 'out/basket'));
  def('citybin', ['out/bin'], [0.28, 0.42, 0.28], (g) => P(g, 'out/bin'));
  def('wtank', ['out/wtank'], [0.62, 0.8, 0.62], (g) => P(g, 'out/wtank'));
  for (const [n, id] of [['stop', 'stop'], ['tsig', 'tsig'], ['names', 'names'], ['light', 'light'], ['slamp', 'slamp'], ['plamp', 'lamp'], ['fesc', 'fesc'], ['wac', 'wac'], ['acbox', 'ac'], ['win', 'win'], ['exitd', 'exitd']]) def(n, ['out/' + id], null, (g) => P(g, 'out/' + id));

  Object.assign(X, N); Object.assign(OP, O);
  return { X: Object.keys(N), O: Object.keys(O) };
}
