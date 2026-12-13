// 게임용 해부 층(근육·뼈·장기) 굽기: 인체 레이어 뷰어에서 체형마다 세 층을 만든 뒤 면 수를 줄여 파일로
//   총상 구멍 속·절단면에 실제 근육·뼈·장기를 보여 줄 때 씀 (게임에서 층을 만들면 체형마다 7초 → 파일 읽기만)
//   출력: assets/gear/anat/<체형>.json · .bin
//     층마다 [pos int16×3 (lo/sc) · nrm int8×3 · col u8×3 · uv int16×2 (근육 결 무늬) · si u16×4 (뼈대 순서) · sw u8×4 · idx u16|u32]
//   서버를 띄우고 npm i meshoptimizer 후: node tools/bake_anat.mjs [체형...]   (MESHOPT=모듈 경로)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const { MeshoptSimplifier: MS } = await import(process.env.MESHOPT || 'meshoptimizer'); await MS.ready; MS.useExperimentalFeatures = true;   // Prune: 떨어진 작은 조각 정리
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'gear', 'anat');
const BASE = process.env.URL || 'http://localhost:8766/';
const builds = process.argv.slice(2).length ? process.argv.slice(2) : ['athletic', 'lean', 'broad', 'stocky'];
const KEEP = { bone: 0.1, muscle: 0.11, organ: 0.05 };   // 남길 면 비율
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', e => console.log('오류', e.message));
await p.goto(`${BASE}anatomy.html?${Date.now()}`);
await p.waitForFunction(() => window.__ready, null, { timeout: 900000 });
const b64 = (s) => { const buf = Buffer.from(s, 'base64'); return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength); };
for (const build of builds) {
  const t0 = Date.now();
  await p.evaluate((b) => __view.setBuild(b), build);
  await p.waitForFunction(() => !__view.busy, null, { timeout: 900000 });
  const bones = await p.evaluate(() => __view.cur.t.layerCtx.skeleton.bones.map(b => b.name));
  const man = { build, bones, layers: {} }, parts = []; let off = 0;
  const put = (ta) => { while (off % 4) { parts.push(Buffer.alloc(1)); off++; } const o = off; parts.push(Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength)); off += ta.byteLength; return o; };
  for (const k of ['bone', 'muscle', 'organ']) {
    const r = await p.evaluate(async (k) => {
      const L = __view.cur.layers; await L.ensure(k); const g = L[k].geometry, enc = (ta) => { const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
      const A = g.attributes; return { pos: enc(A.position.array), nrm: enc(A.normal.array), col: enc(A.color.array), uv: enc(A.uv.array), si: enc(A.skinIndex.array), sw: enc(A.skinWeight.array), idx: enc(g.index.array) };
    }, k);
    const P = new Float32Array(b64(r.pos)), N = new Float32Array(b64(r.nrm)), C = new Float32Array(b64(r.col)), UV = new Float32Array(b64(r.uv)), SI = new Uint16Array(b64(r.si)), SW = new Float32Array(b64(r.sw)), I = new Uint32Array(b64(r.idx));
    const nv0 = P.length / 3;
    // 같은 위치 정점은 하나로 보고 줄임 (조각 이음매) → 남은 정점만 모음
    const [si2] = MS.simplify(I, P, 3, Math.floor(I.length * KEEP[k] / 3) * 3, 0.03, ['Prune']);
    const remap = new Int32Array(nv0).fill(-1); let n = 0;
    for (const v of si2) if (remap[v] < 0) remap[v] = n++;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let v = 0; v < nv0; v++) if (remap[v] >= 0) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], P[v * 3 + c]); hi[c] = Math.max(hi[c], P[v * 3 + c]); }
    const sc = lo.map((l, c) => Math.max(1e-6, (hi[c] - l) / 65535));
    let ul = [1e9, 1e9], uh = [-1e9, -1e9];
    for (let v = 0; v < nv0; v++) if (remap[v] >= 0) for (let c = 0; c < 2; c++) { ul[c] = Math.min(ul[c], UV[v * 2 + c]); uh[c] = Math.max(uh[c], UV[v * 2 + c]); }
    const us = ul.map((l, c) => Math.max(1e-6, (uh[c] - l) / 65535));
    const qp = new Int16Array(n * 3), qn = new Int8Array(n * 3), qc = new Uint8Array(n * 3), qu = new Int16Array(n * 2), qi = new Uint16Array(n * 4), qw = new Uint8Array(n * 4);
    for (let v = 0; v < nv0; v++) { const j = remap[v]; if (j < 0) continue;
      for (let c = 0; c < 3; c++) { qp[j * 3 + c] = Math.round((P[v * 3 + c] - lo[c]) / sc[c]) - 32768; qn[j * 3 + c] = Math.round(N[v * 3 + c] * 127); qc[j * 3 + c] = Math.round(Math.min(1, Math.max(0, C[v * 3 + c])) * 255); }
      for (let c = 0; c < 2; c++) qu[j * 2 + c] = Math.round((UV[v * 2 + c] - ul[c]) / us[c]) - 32768;
      let s = 0; const w = [0, 0, 0, 0]; for (let c = 0; c < 4; c++) { w[c] = Math.round(SW[v * 4 + c] * 255); s += w[c]; }
      w[0] += 255 - s;   // 합이 255
      for (let c = 0; c < 4; c++) { qi[j * 4 + c] = SI[v * 4 + c]; qw[j * 4 + c] = w[c]; }
    }
    const idx = n > 65535 ? new Uint32Array(si2.length) : new Uint16Array(si2.length); for (let i = 0; i < si2.length; i++) idx[i] = remap[si2[i]];
    man.layers[k] = { nv: n, nf: idx.length / 3, idx32: n > 65535, lo, sc, ul, us, pos: put(qp), nrm: put(qn), col: put(qc), uv: put(qu), si: put(qi), sw: put(qw), idx: put(idx) };
    console.log(build, k, I.length / 3, '→', idx.length / 3, '면, 정점', nv0, '→', n);
  }
  fs.writeFileSync(path.join(OUT, build + '.bin'), Buffer.concat(parts)); fs.writeFileSync(path.join(OUT, build + '.json'), JSON.stringify(man));
  console.log(build, ((Date.now() - t0) / 1000).toFixed(0), 's', (off / 1048576).toFixed(2), 'MB');
}
await b.close();
