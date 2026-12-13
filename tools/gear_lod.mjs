// 멀리 있는 병사용 장비 저면수 단계(LOD): 같은 정점에 면 목록만 줄인 것 (정점·UV·뼈 가중치는 그대로 공유 → 메모리 거의 안 늘어남)
//   meshoptimizer 로 줄임: UV 이음매(같은 위치·다른 UV 정점)는 이음매로 알아보고 지켜 줌 → 텍스처가 찢어지지 않음
//   출력: assets/gear/lod.json · lod.bin (장비별 [단계1, 단계2] 면 번호 u16) + 체형별 드러난 피부 조각 worn/<체형>.lod.bin
//   사용: npm i meshoptimizer 후  node tools/gear_lod.mjs   (MESHOPT=경로 로 모듈 위치 지정 가능)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { MeshoptSimplifier: MS } = await import(process.env.MESHOPT || 'meshoptimizer');
await MS.ready;
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'gear');
const LEVELS = [0.3, 0.08];   // 원래 면 수 대비
const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const uvm = JSON.parse(fs.readFileSync(path.join(ROOT, 'uv.json'))), uvb = ab(fs.readFileSync(path.join(ROOT, 'uv.bin')));
const out = [], man = { levels: LEVELS, items: {}, };
let off = 0; const push = (arr) => { const u = new Uint16Array(arr); out.push(Buffer.from(u.buffer)); const o = off; off += u.byteLength; return o; };
const simplify = (idx, P, ratio, flags = []) => {
  const target = Math.floor(idx.length * ratio / 3) * 3;
  const [r, err] = MS.simplify(idx, P, 3, target, 0.05, flags);
  return { r, err };
};
for (const [key, u] of Object.entries(uvm.items)) {
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, key + '.json'))), bin = ab(fs.readFileSync(path.join(ROOT, key + '.bin')));
  const P0 = new Float32Array(bin, 0, meta.nv * 3), vmap = new Uint16Array(uvb, u.vmap, u.nv), idx = new Uint32Array(new Uint16Array(uvb, u.idx, u.nf * 3));
  const P = new Float32Array(u.nv * 3); for (let i = 0; i < u.nv; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = P0[vmap[i] * 3 + k];
  man.items[key] = LEVELS.map((ratio) => { const { r, err } = simplify(idx, P, ratio); console.log(key, u.nf, '→', r.length / 3, '오차', err.toFixed(4)); return { idx: push(r), n: r.length }; });
}
fs.writeFileSync(path.join(ROOT, 'lod.bin'), Buffer.concat(out)); fs.writeFileSync(path.join(ROOT, 'lod.json'), JSON.stringify(man));
console.log('lod.bin', (off / 1024).toFixed(0), 'KB');
// 드러난 피부 조각 (체형마다): 가장자리(옷과 만나는 선)는 고정
for (const f of fs.readdirSync(path.join(ROOT, 'worn')).filter(f => /^[a-z]+\.json$/.test(f) && f !== 'tex.json')) {
  const b = f.replace('.json', ''), wm = JSON.parse(fs.readFileSync(path.join(ROOT, 'worn', f))), wb = ab(fs.readFileSync(path.join(ROOT, 'worn', b + '.bin'))), s = wm.skin;
  if (!s) continue;
  const q = new Int16Array(wb, s.pos, s.nv * 3), P = new Float32Array(s.nv * 3); for (let i = 0; i < s.nv * 3; i++) P[i] = s.lo[i % 3] + (q[i] + 32768) * s.sc[i % 3];
  const idx = new Uint32Array(s.idx32 ? new Uint32Array(wb.slice(s.idx, s.idx + s.nf * 12)) : new Uint16Array(wb.slice(s.idx, s.idx + s.nf * 6)));
  const parts = [], lv = [];
  let o2 = 0;
  for (const ratio of LEVELS) { const { r } = simplify(idx, P, ratio, ['LockBorder']); const a = s.nv > 65535 ? new Uint32Array(r) : new Uint16Array(r); parts.push(Buffer.from(a.buffer)); lv.push({ idx: o2, n: r.length, idx32: s.nv > 65535 }); o2 += a.byteLength; }
  fs.writeFileSync(path.join(ROOT, 'worn', b + '.lod.bin'), Buffer.concat(parts)); fs.writeFileSync(path.join(ROOT, 'worn', b + '.lod.json'), JSON.stringify(lv));
  console.log(b, '피부', s.nf, '→', lv.map(l => l.n / 3).join(' / '));
}
