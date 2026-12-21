// 좀비 조형을 미리 구워 assets/models/zombies/<id>.bin.gz 로 저장 (브라우저에서 조형하면 큰 것은 10초 이상 걸림)
//   node tools/bake_zombies.mjs [id ...]
import { writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { sculptZombie } from '../js/enemies/zombieModel.js';
import { packZombie } from '../js/enemies/zombiePack.js';
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['human', 'walker', 'hunter', 'bruiser', 'charger', 'giga'];
const out = new URL('../assets/models/zombies/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const id of ids) {
  const t = Date.now(), z = sculptZombie(id), raw = packZombie(z), gz = gzipSync(raw, { level: 9 });
  writeFileSync(new URL(id + '.bin.gz', out), gz);
  const tris = z.regions.reduce((n, r) => n + r.idx.length / 3, 0);
  console.log(id.padEnd(8), ((Date.now() - t) / 1000).toFixed(1) + 's', 'tris', tris, 'raw', (raw.length / 1e6).toFixed(2) + 'MB', 'gz', (gz.length / 1e6).toFixed(2) + 'MB');
}
