// 멀리 있는 좀비용 저면수 단계(LOD): 정점은 그대로 두고 면 목록만 줄임 (뼈 무게 · 색은 원본 정점을 공유 → 메모리 거의 안 늘어남)
//   꼭짓점 색 경계(옷 · 상처)도 같이 봐서 줄이므로 무늬가 덜 뭉개짐
//   출력: assets/models/zombies/lod.bin.gz = u32 머리 길이 + JSON { levels, k: { 종류: [[시작, 개수] …] } } + 면 번호 u16 (단계마다 앞 번호와의 차이)
//   사용: npm i meshoptimizer 후  node tools/zombie_lod.mjs   (MESHOPT=경로 로 모듈 위치 지정 가능). bake_zombies.mjs 로 <id>_rig 를 다시 구우면 이것도 다시
import fs from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib';
import { unpackZombie } from '../js/enemies/zombiePack.js';
const { MeshoptSimplifier: MS } = await import(process.env.MESHOPT || 'meshoptimizer'); await MS.ready; MS.useExperimentalFeatures = true;   // 색까지 보는 줄이기
const DIR = new URL('../assets/models/zombies/', import.meta.url), TRIS = [7000, 2400, 800];   // 단계별 목표 면 수 (사람 크기). 큰 것은 화면에 크게 보이므로 배율만큼 더
const BIG = { bruiser: 1.4, charger: 2, giga: 3, citadel: 3 }, out = [], head = { k: {} }; let off = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('_rig.bin.gz')).sort()) {
  const id = f.replace('_rig.bin.gz', ''), b = gunzipSync(fs.readFileSync(new URL(f, DIR))), z = unpackZombie(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const N = z.regions.reduce((n, r) => n + r.pos.length / 3, 0); if (N > 65535) throw new Error(id + ' 정점이 너무 많음 ' + N);
  const P = new Float32Array(N * 3), A = new Float32Array(N * 6), idx = []; let o = 0;
  for (const r of z.regions) { const n = r.pos.length / 3; P.set(r.pos, o * 3); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { A[(o + i) * 6 + k] = r.nor[i * 3 + k]; A[(o + i) * 6 + 3 + k] = Math.pow(r.col[i * 3 + k], 1 / 2.2); } } for (const i of r.idx) idx.push(i + o); o += n; }
  const I = new Uint32Array(idx), K = BIG[id] || 1, lv = [], log = []; let src = I;
  for (const t of TRIS) { const [r, e] = MS.simplifyWithAttributes(src, P, 3, A, 6, [0.25, 0.25, 0.25, 0.6, 0.6, 0.6], null, Math.min(src.length, Math.round(t * K) * 3), 1, ['Prune']); src = r; const u = new Uint16Array(r); for (let i = u.length - 1; i > 0; i--) u[i] -= u[i - 1]; out.push(Buffer.from(u.buffer));   // 앞 번호와의 차이로 저장 (압축이 잘 됨)
    lv.push([off, u.length]); off += u.length; log.push(r.length / 3 + ' (' + e.toFixed(3) + ')'); }
  head.k[id] = lv; console.log(id.padEnd(8), '정점', N, '면', I.length / 3, '→', log.join(' / '));
}
const js = Buffer.from(JSON.stringify(head)), pad = (4 - js.length % 4) % 4, L = Buffer.alloc(4); L.writeUInt32LE(js.length + pad);
const gz = gzipSync(Buffer.concat([L, js, Buffer.alloc(pad, 32), ...out]), { level: 9 }); fs.writeFileSync(new URL('lod.bin.gz', DIR), gz); console.log('lod.bin.gz', (gz.length / 1024).toFixed(0), 'KB');
