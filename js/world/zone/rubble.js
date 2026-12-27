// 무너진 건물 잔해: 사진 재질의 돌무더기 + 부러진 널빤지 · 벽돌 · 콘크리트 조각 · 철근 (이야기 맵용)
//   b: makeBuild 결과 · B: 조각을 모을 Builder · gy(x, z): 땅 높이
import * as THREE from 'three';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
let rubM = null;
function rubbleMat() {
  if (rubM) return rubM; const tx = (f, c) => { const t = new THREE.TextureLoader().load(new URL(`../../../assets/bio/ground/${f}`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (c) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return rubM = new THREE.MeshStandardMaterial({ map: tx('rubble.webp', true), normalMap: tx('rubble_n.jpg'), roughness: 0.9, color: 0xa39a8c });
}
export function makeRubble({ b, B, gy, rand, noise, LITE, paint = null }) {
  const { MT, put } = b, mat = rubbleMat(), brk = [MT.brick(0xc8b0a4), MT.brick(0x9a8074)], tim = [MT.planks(0x8c7c66), MT.planks(0x5c5246), MT.siding(0xa9aa9a)], blk = [MT.conc(0xa9a498), MT.conc(0x8b867b)], iron = b.flat(0x4a2e20, 0.75), rr = (a, c) => a + rand() * (c - a), pk = (L) => L[Math.floor(rand() * L.length)];
  return (x, z, r, n, hMax = 1.4) => {
    const Hm = hMax * 0.42, seg = LITE ? 14 : 22, rings = LITE ? 4 : 6, P = [], U = [], I = [], ph = rand() * 60, top = (a, d) => { const e = 1 + 0.2 * Math.sin(a * 3 + ph) + 0.1 * Math.sin(a * 7 + ph * 2), k = clamp(1 - d / e); return Hm * (k * k * (3 - 2 * k)) * (1 + 0.5 * noise.n(Math.cos(a) * d * r * 0.9 + ph, Math.sin(a) * d * r * 0.9)) + 0.16 * k * noise.n(Math.cos(a) * d * r * 2.7, Math.sin(a) * d * r * 2.7 + ph); };
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const d = i / rings * 1.22, a = j / seg * 6.2832, px = x + Math.cos(a) * d * r, pz = z + Math.sin(a) * d * r, y = gy(px, pz) + top(a, d) + (i === rings ? -0.12 : 0.012); P.push(px, y, pz); U.push(px / 2.3, pz / 2.3); if (i < rings && j < seg) { const q = i * (seg + 1) + j, w = q + seg + 1; I.push(q, q + 1, w, q + 1, w + 1, w); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); B.add(g, new THREE.Matrix4(), mat, true); paint?.(x, z, r * 1.5);
    const F = b.frame(x, z, 0, 0), at = (m) => { const a = rand() * 6.2832, d = Math.sqrt(rand()) * m; return [Math.cos(a) * d * r, Math.sin(a) * d * r, gy(x + Math.cos(a) * d * r, z + Math.sin(a) * d * r) + top(a, d)]; };
    for (let i = 0; i < n * 0.7; i++) { const [a, c, y] = at(1.05), w = rr(0.18, 0.62); put(F, a, y + w * 0.12, c, w, w * rr(0.3, 0.6), w * rr(0.5, 1.1), pk(blk), { rx: rr(-0.6, 0.6), ry: rand() * 6, rz: rr(-0.6, 0.6) }); }
    for (let i = 0; i < n * 1.6; i++) { const [a, c, y] = at(1.25); put(F, a, y + 0.03, c, 0.2, 0.065, 0.095, pk(brk), { rx: rr(-0.4, 0.4), ry: rand() * 6, rz: rr(-0.5, 0.5), shadow: false }); }
    for (let i = 0; i < n * 0.5; i++) { const [a, c, y] = at(0.95), L = rr(0.7, 2.3); put(F, a, y + 0.1, c, L, 0.035, rr(0.1, 0.2), pk(tim), { rx: rr(-0.25, 0.25), ry: rand() * 6, rz: rr(-0.42, 0.42) }); }
    for (let i = 0; i < n / 7; i++) { const [a, c, y] = at(0.7); put(F, a, y + 0.12, c, 0.14, rr(1.2, 2.6), 0.14, pk(tim), { rx: rr(0.9, 1.5), ry: rand() * 6 }); const [d, e, f] = at(0.6); put(F, d, f + 0.3, e, 0.018, rr(0.5, 1.1), 0.018, iron, { rx: rr(-0.7, 0.7), rz: rr(-0.7, 0.7), shadow: false }); }
  };
}
