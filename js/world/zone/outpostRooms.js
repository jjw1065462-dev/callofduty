// 프롤로그 컷신에만 쓰는 방 두 개: 병실 · 브리핑룸 앞 복도 (하늘 위 y 60, 그 장면에서만 보임)
import * as THREE from 'three';
import { flagMat } from '../raidProps.js';
const PI = Math.PI, HP = PI / 2;

// 이불: 다리와 몸 위에 덮인 천 (머리 = -z). rise: 상체를 세운 만큼 가슴 쪽이 올라감
function blanket(mat, tilt = 0.82, w = 1.06, d = 1.42, up = 0.36) {
  const g = new THREE.PlaneGeometry(w, d + up, 40, 70); g.rotateX(-HP); const P = g.attributes.position, S = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, zh = -0.62;   // zh: 골반 (등받이가 꺾이는 곳)
  const path = [[0, 0, 0]]; for (let i = 1; i <= 60; i++) { const s = i / 60 * 0.6, a = tilt * S(-0.02, 0.1, s), q = path[i - 1]; path.push([q[0] - Math.cos(a) * 0.01, q[1] + Math.sin(a) * 0.01, a]); }
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i) - up / 2, v = z / d + 0.5, leg = (cx, r) => Math.sqrt(Math.max(0, 1 - ((x - cx) / r) ** 2)), a = 0.04 * v; const foot = 1 - S(0.67, 0.78, v); let h = Math.max(leg(-0.095 - a, 0.125), leg(0.095 + a, 0.125)) ** 0.8 * (0.225 - 0.13 * S(0, 0.6, v)) * foot + 0.03; h = Math.max(h, leg(0, 0.27) ** 0.8 * 0.24 * (1 - S(0.02, 0.4, v)));   // 다리 두 줄 · 골반
    h = Math.max(h, 0.03 + 0.17 * Math.max(Math.exp(-(((x + 0.115) / 0.085) ** 2)), Math.exp(-(((x - 0.115) / 0.085) ** 2))) * Math.exp(-(((v - 0.66) / (v < 0.66 ? 0.09 : 0.055)) ** 2)));   // 발끝
    const s = Math.max(0, zh - z), top = S(0.0, 0.14, s); h += (Math.max(0.03, leg(0, 0.235) ** 0.7 * 0.255) - h) * top; h += 0.007 * Math.sin(x * 17 + z * 7) * Math.sin(z * 13 - x * 5) + 0.005 * Math.sin(x * 41 + z * 23) * (1 - Math.abs(x) * 1.2) + top * 0.006 * Math.sin(z * 46 + Math.sin(x * 9) * 1.4) * leg(0, 0.3) + 0.022 * S(0.44, 0.47, s) * (1 - S(0.475, 0.49, s));
    const e = Math.max(0, Math.abs(x) - 0.4), hh = h - e * e * 26 * (1 - 0.75 * top) - (v > 0.965 ? (v - 0.965) * 2.6 : 0) - 0.05 * S(0.475, 0.5, s); const q = path[Math.min(60, Math.round(s * 100))]; P.setY(i, q[1] + hh * Math.cos(q[2])); P.setZ(i, (s > 0 ? zh + q[0] : z) + hh * Math.sin(q[2])); P.setX(i, Math.sign(x) * Math.min(Math.abs(x), 0.4 + e * 0.42));
  }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
// 휠체어 (앞 = +z)
function wheelchair(flat) {
  const g = new THREE.Group(), st = flat(0x8d9296, 0.35, 0.8), bk = flat(0x15171a, 0.75), rb = flat(0x101113, 0.9), add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  const tube = (pts, r = 0.011) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.08), 40, r, 8), st, 0, 0, 0);
  for (const s of [-1, 1]) {
    const x = s * 0.225, X = s * 0.29; add(new THREE.TorusGeometry(0.295, 0.017, 10, 44), rb, X, 0.312, -0.06, 0, HP); add(new THREE.TorusGeometry(0.262, 0.006, 8, 40), st, X + s * 0.03, 0.312, -0.06, 0, HP); add(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 14), st, X, 0.312, -0.06, 0, 0, HP);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; add(new THREE.CylinderGeometry(0.0016, 0.0016, 0.28, 4), st, X, 0.312 + Math.cos(a) * 0.14, -0.06 + Math.sin(a) * 0.14, a); } add(new THREE.TorusGeometry(0.075, 0.016, 8, 22), rb, x, 0.09, 0.36, 0, HP); add(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 8), st, x, 0.2, 0.34);
    tube([[x, 0.95, -0.32], [x, 0.93, -0.25], [x, 0.5, -0.21], [x, 0.28, -0.2], [x, 0.25, 0.2], [x, 0.28, 0.33], [x, 0.49, 0.32]]); tube([[x, 0.49, -0.22], [x, 0.49, 0.3], [x, 0.45, 0.36], [x, 0.14, 0.47]]); tube([[x, 0.7, -0.22], [x, 0.71, 0.1], [x, 0.66, 0.16], [x, 0.49, 0.17]]);
    add(new THREE.BoxGeometry(0.05, 0.035, 0.28), bk, x, 0.725, -0.06); add(new THREE.CylinderGeometry(0.015, 0.015, 0.1, 10), bk, x, 0.955, -0.36, HP + 0.2); add(new THREE.BoxGeometry(0.17, 0.012, 0.15), bk, s * 0.115, 0.13, 0.5, -0.12);
  }
  add(new THREE.BoxGeometry(0.42, 0.035, 0.42), bk, 0, 0.485, 0.04); add(new THREE.BoxGeometry(0.42, 0.42, 0.02), bk, 0, 0.72, -0.22, 0.05); return g;
}

export function addRooms({ sub, B, RP, lamp, lens, rand, kit, OP, LITE, MT, dark, post }) {
  const flat = B.flat, cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const cloth = (hex, r = 0.95) => { const t = cnv(128, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i += 2) { x.fillStyle = `rgba(0,0,0,${0.03 + rand() * 0.05})`; x.fillRect(0, i, 128, 1); x.fillRect(i, 0, 1, 128); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 6); return new THREE.MeshStandardMaterial({ map: t, color: hex, roughness: r, side: THREE.DoubleSide }); };
  const white = flat(0xe6e4dd, 0.5), steel = flat(0xa4a9ac, 0.35, 0.7), linen = cloth(0xe9e7e0), blue = cloth(0x9fb2bd), M = {};

  // ═════ 병실 ═════ 침대 머리 = 북(-z), 창 = 동(+x), 문 = 남(+z)
  {
    const [rx, ry, rz] = OP.room, S = sub(false), b = S.b, F = b.frame(rx, rz, 0, ry), W = 5, D = 5.4, H = 2.75, wm = MT.clean(0xd6d8d0), low = MT.clean(0x8fa09c), item = (...a) => S.item(...a); M.room = S; M.roomF = F;
    b.slab(F, -W / 2, -D / 2, W / 2, D / 2, 0, 0.1, MT.pmFloor || MT.conc(0xb9bbb4), { col: false }); b.put(F, 0, H + 0.05, 0, W, 0.1, D, MT.clean(0xdedcd4), { shadow: false });
    for (const s of [-1, 1]) { b.put(F, 0, H / 2, s * (D / 2 + 0.05), W + 0.2, H, 0.1, wm); b.put(F, 0, 0.55, s * (D / 2 - 0.004), W, 1.1, 0.012, low, { shadow: false }); b.put(F, 0, 1.11, s * (D / 2 - 0.01), W, 0.05, 0.03, white, { shadow: false }); b.put(F, 0, 0.06, s * (D / 2 - 0.01), W, 0.12, 0.03, dark, { shadow: false }); }
    b.put(F, -W / 2 - 0.05, H / 2, 0, 0.1, H, D, wm); b.put(F, -W / 2 + 0.004, 0.55, 0, 0.012, 1.1, D, low, { shadow: false }); b.put(F, -W / 2 + 0.01, 1.11, 0, 0.03, 0.05, D, white, { shadow: false });
    // 창 쪽 벽: 창 구멍 (z -1.5 ~ 0.5, y 0.95 ~ 2.25)
    const X = W / 2 + 0.05, z0 = -1.55, z1 = 0.55; b.put(F, X, 0.475, 0, 0.1, 0.95, D, wm); b.put(F, X, 2.5, 0, 0.1, 0.5, D, wm); b.put(F, X, 1.6, (-D / 2 + z0) / 2, 0.1, 1.3, z0 + D / 2, wm); b.put(F, X, 1.6, (D / 2 + z1) / 2, 0.1, 1.3, D / 2 - z1, wm); b.put(F, W / 2 - 0.004, 0.475, 0, 0.012, 0.94, D, low, { shadow: false }); b.put(F, W / 2 - 0.05, 0.94, (z0 + z1) / 2, 0.16, 0.04, z1 - z0 + 0.1, white);
    for (const z of [z0, (z0 + z1) / 2, z1]) b.put(F, X, 1.6, z, 0.09, 1.3, 0.05, white); for (const y of [0.97, 2.24]) b.put(F, X, y, (z0 + z1) / 2, 0.09, 0.05, z1 - z0, white);
    // 창밖: 비 오는 흐린 아침 (유리에 맺힌 물방울)
    const sky = cnv(512, 320, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c9d3da'); g.addColorStop(0.62, '#aab7c0'); g.addColorStop(1, '#6f7c82'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.filter = 'blur(7px)'; x.fillStyle = 'rgba(70,84,84,.75)'; for (let i = 0; i < 16; i++) { x.beginPath(); x.ellipse(i * 36, h - 16, 34, 34 + (i * 37 % 40), 0, 0, 7); x.fill(); } x.filter = 'none'; for (let i = 0; i < 420; i++) { const a = rand() * w, c = rand() * h, r = 0.7 + rand() * rand() * 3.4; x.fillStyle = 'rgba(60,72,80,.5)'; x.beginPath(); x.arc(a, c, r, 0, 7); x.fill(); x.fillStyle = 'rgba(245,250,252,.75)'; x.beginPath(); x.arc(a - r * 0.2, c + r * 0.3, r * 0.5, 0, 7); x.fill(); } for (let i = 0; i < 24; i++) { x.fillStyle = 'rgba(225,235,240,.28)'; x.fillRect(rand() * w, rand() * h * 0.6, 1.6, 40 + rand() * 120); } });
    const wv = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, 1.3), new THREE.MeshBasicMaterial({ map: sky, fog: false })); wv.material.color.setScalar(1.5); wv.position.set(rx + X + 0.03, ry + 1.6, rz + (z0 + z1) / 2); wv.rotation.y = -HP; S.g.add(wv);
    for (let i = 0; i < 9; i++) b.put(F, W / 2 - 0.03, 2.2 - i * 0.036, (z0 + z1) / 2, 0.045, 0.003, z1 - z0 - 0.04, white, { rz: 0.5, shadow: false }); b.put(F, W / 2 - 0.03, 2.27, (z0 + z1) / 2, 0.06, 0.05, z1 - z0, white, { shadow: false });
    // 침대: 틀 · 세운 등받이 · 난간 · 바퀴
    const bx = 0.35, hz = -2.3, tilt = 0.82, L1 = 0.8; b.put(F, bx, 0.36, hz + 1.05, 0.9, 0.06, 2.02, steel); for (const s of [-1, 1]) for (const z of [0.15, 1.95]) { b.put(F, bx + s * 0.38, 0.2, hz + z, 0.04, 0.3, 0.04, steel); b.cyl(F, bx + s * 0.38, 0.05, hz + z, 0.05, 0.05, 0.03, dark, 12, { rz: HP }); }
    b.put(F, bx, 0.72, hz - 0.03, 0.96, 0.62, 0.04, white); b.put(F, bx, 0.62, hz + 2.1, 0.96, 0.42, 0.04, white);
    const mg = new THREE.Mesh(b.ubox?.(0.88, 0.14, 1.36) || new THREE.BoxGeometry(0.88, 0.14, 1.36), linen); mg.position.set(rx + bx, ry + 0.47, rz + hz + 1.42); S.g.add(mg);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.13, L1), linen), hy = 0.47, hzz = hz + 0.75; back.rotation.x = tilt; back.position.set(rx + bx, ry + hy + Math.sin(tilt) * L1 / 2, rz + hzz - Math.cos(tilt) * L1 / 2); S.g.add(back);
    const pg = new THREE.SphereGeometry(1, 30, 20), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const s = (v, e) => Math.sign(v) * Math.abs(v) ** e; pp.setXYZ(i, s(pp.getX(i), 0.6) * 0.31, s(pp.getY(i), 0.85) * 0.075, s(pp.getZ(i), 0.6) * 0.2); } pg.computeVertexNormals(); const pil = new THREE.Mesh(pg, linen); pil.rotation.x = tilt; pil.position.set(rx + bx, ry + hy + 0.115 * Math.cos(tilt) + Math.sin(tilt) * 0.62, rz + hzz - Math.cos(tilt) * 0.62 + 0.115 * Math.sin(tilt)); S.g.add(pil);
    const bl = blanket(blue); bl.position.set(rx + bx, ry + 0.545, rz + hz + 1.4); S.g.add(bl); M.blanket = bl; const fold = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.035, 0.16, 12, 1, 2), linen); fold.position.set(rx + bx, ry + 0.72, rz + hz + 0.76); fold.rotation.x = 0.25; fold.visible = false; S.g.add(fold);
    for (const s of [-1, 1]) { const f = B.frame(rx + bx + s * 0.49, rz + hz + 1.0, 0, ry); for (const y of s > 0 ? [0.62, 0.72, 0.82] : [0.34, 0.42]) b.bar(f, [0, y, -0.45], [0, y, 0.45], 0.022, steel); for (const z of [-0.45, 0.45]) b.bar(f, [0, 0.4, z], [0, s > 0 ? 0.82 : 0.42, z], 0.022, steel); }
    M.bed = { x: rx + bx, y: ry + 0.545, z: rz + hzz, tilt, yaw: 0 };   // 앉는 자리: 등받이와 매트가 만나는 곳
    // 링거대 · 감시 장치 · 커튼 · 서랍 · 휠체어 · 의자 · 시든 꽃
    { const x = bx + 0.82, z = hz + 0.2; b.cyl(F, x, 1.0, z, 0.012, 0.012, 1.9, steel, 8); for (let i = 0; i < 4; i++) b.bar(F, [x, 0.06, z], [x + Math.cos(i * HP + 0.4) * 0.26, 0.03, z + Math.sin(i * HP + 0.4) * 0.26], 0.018, steel); b.bar(F, [x - 0.12, 1.93, z], [x + 0.12, 1.93, z], 0.012, steel);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.21, 0.035), new THREE.MeshStandardMaterial({ color: 0xdfe9ec, transparent: true, opacity: 0.62, roughness: 0.15 })); bag.position.set(rx + x - 0.1, ry + 1.79, rz + z); S.g.add(bag); const c = new THREE.CatmullRomCurve3([[x - 0.1, 1.68, z], [x - 0.13, 1.2, z + 0.12], [x - 0.3, 0.86, z + 0.4], [bx + 0.3, 0.78, hz + 0.82]].map(p => new THREE.Vector3(rx + p[0], ry + p[1], rz + p[2]))); S.g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.0028, 6), new THREE.MeshStandardMaterial({ color: 0xd8e2e4, roughness: 0.2, transparent: true, opacity: 0.7 }))); }
    item('edu/vital', F, 1.55, 0, hz + 0.12, 0.35, 1); item('edu/medcur', F, -1.75, 0, -1.55, 0, 1); item('office/clock', F, -1.1, 2.1, -D / 2 + 0.03, 0, 1);
    { const wc = wheelchair(flat); wc.position.set(rx + 1.72, ry, rz + 0.98); wc.rotation.y = -2.5; S.g.add(wc); }
    b.put(F, -0.62, 0.34, hz + 0.05, 0.46, 0.68, 0.42, white); b.put(F, -0.62, 0.5, hz + 0.27, 0.42, 0.26, 0.012, flat(0xd2d0c8, 0.5)); b.put(F, -0.62, 0.21, hz + 0.27, 0.42, 0.26, 0.012, flat(0xd2d0c8, 0.5)); b.cyl(F, -0.54, 0.75, hz + 0.02, 0.032, 0.036, 0.13, new THREE.MeshStandardMaterial({ color: 0xbfd0d4, transparent: true, opacity: 0.4, roughness: 0.05 }), 16);
    // 의자 (레이스가 앉은 자리)
    { const x = -0.95, z = -0.85; b.put(F, x, 0.45, z, 0.42, 0.04, 0.42, flat(0x3c4a52, 0.7)); b.put(F, x - 0.2, 0.74, z, 0.03, 0.3, 0.4, flat(0x3c4a52, 0.7)); for (const a of [-1, 1]) for (const c of [-1, 1]) b.put(F, x + a * 0.18, 0.22, z + c * 0.18, 0.022, 0.44, 0.022, steel); }
    b.put(F, -1.6, 1.05, D / 2 - 0.02, 0.95, 2.1, 0.04, flat(0xb9b3a4, 0.6)); b.put(F, 0, H - 0.02, 0.6, 1.2, 0.04, 0.3, white); b.put(F, 0, H - 0.045, 0.6, 1.1, 0.02, 0.24, lens, { shadow: false }); S.done();
    lamp(rx + W / 2 - 0.1, ry + 2.0, rz - 0.5, { h: 2, ty: ry, indoor: true, power: 0.5, dist: 9, color: 0xc4d6e4, id: 'room', aim: [rx - 0.6, ry + 0.5, rz - 1.2], quiet: true }); lamp(rx, ry + H - 0.1, rz + 0.6, { h: H, ty: ry, indoor: true, power: 0.16, dist: 7, angle: 1.5, color: 0xfff0dc, id: 'room', quiet: true });
  }

  // ═════ 브리핑룸 앞 복도 ═════ 길이 = x, 문 = 북쪽 벽, 의자 = 남쪽 벽
  {
    const [rx, ry, rz] = OP.hall, S = sub(false), b = S.b, F = b.frame(rx, rz, 0, ry), L = 15, D = 2.9, H = 2.75, wm = MT.clean(0xc9c6b8), low = MT.clean(0x59624f); M.hall = S; M.hallF = F;
    b.slab(F, -L / 2, -D / 2, L / 2, D / 2, 0, 0.1, MT.conc(0x9d9b92), { col: false }); b.put(F, 0, H + 0.05, 0, L, 0.1, D, MT.clean(0xd2d0c6), { shadow: false });
    for (const s of [-1, 1]) { b.put(F, 0, H / 2, s * (D / 2 + 0.05), L, H, 0.1, wm); b.put(F, 0, 0.52, s * (D / 2 - 0.004), L, 1.04, 0.012, low, { shadow: false }); b.put(F, 0, 1.05, s * (D / 2 - 0.01), L, 0.04, 0.025, dark, { shadow: false }); b.put(F, 0, 0.06, s * (D / 2 - 0.012), L, 0.12, 0.03, dark, { shadow: false }); b.put(F, s * (L / 2 + 0.05), H / 2, 0, 0.1, H, D, wm); }
    const door = (x, z, ry2, col) => { const f = B.frame(rx + x, rz + z, ry2, ry); b.put(f, 0, 1.06, 0.01, 1.12, 2.12, 0.05, flat(0x4d4a42, 0.6)); b.put(f, 0, 1.03, 0.03, 0.96, 2.04, 0.05, flat(col, 0.6)); b.put(f, 0.38, 1.0, 0.07, 0.12, 0.02, 0.03, steel); b.put(f, 0.2, 1.55, 0.058, 0.18, 0.5, 0.006, flat(0x20282c, 0.15, 0.2)); return f; };
    const f1 = door(0.4, -D / 2, 0, 0x5d6650); b.sign(f1, 0, 2.3, 0.05, 1.1, 0.22, 'BRIEFING ROOM', '#22271d'); door(-4.4, -D / 2, 0, 0x6c675a); door(4.9, D / 2, PI, 0x6c675a); { const f = door(L / 2, 0, -HP, 0x3e4a52); b.sign(f, 0, 2.36, 0.05, 0.5, 0.2, 'EXIT', '#12100e', '#ff4a36'); }
    S.item('work/cork', F, 2.6, 1.15, -D / 2 + 0.05, 0, 1); S.item('work/cooler', F, -2.2, 0, -D / 2 + 0.2, 0, 1); S.item('office/clock', F, 1.55, 2.15, -D / 2 + 0.03, 0, 1); S.item('office/drawers', F, -6.2, 0, D / 2 - 0.25, PI, 0.9);
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.71), flagMat()); m.position.set(rx - 2.2, ry + 1.75, rz + D / 2 - 0.02); m.rotation.y = PI; S.g.add(m); }
    { const x = 0.15, z = D / 2 - 0.26, wd = MT.planks(0x8c7356); for (let i = 0; i < 3; i++) b.put(F, x, 0.45, z - 0.13 + i * 0.13, 2.1, 0.035, 0.11, wd); for (let i = 0; i < 2; i++) b.put(F, x, 0.72 + i * 0.14, z + 0.19, 2.1, 0.1, 0.03, wd, { rx: 0.12 }); for (const s of [-1, 1]) { b.put(F, x + s * 0.85, 0.22, z, 0.05, 0.44, 0.34, dark); b.put(F, x + s * 0.85, 0.62, z + 0.18, 0.04, 0.5, 0.03, dark, { rx: 0.12 }); } M.bench = { x: rx + x, y: ry + 0.468, z: rz + z, yaw: PI }; }
    for (const x of [-5, -1.6, 1.8, 5.2]) { b.put(F, x, H - 0.03, 0, 1.25, 0.05, 0.2, white); b.put(F, x, H - 0.06, 0, 1.15, 0.02, 0.12, lens, { shadow: false }); lamp(rx + x, ry + H - 0.12, rz, { h: H, ty: ry, indoor: true, power: 0.4, dist: 8, angle: 1.5, color: 0xf2eedd, id: 'hall', quiet: true }); }
    S.done();
  }
  return M;
}
