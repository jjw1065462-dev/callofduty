// 좀비 조형을 미리 구워 assets/models/zombies/<id>.bin.gz 로 저장 (브라우저에서 조형하면 큰 것은 10초 이상 걸림)
//   node tools/bake_zombies.mjs [id ...]      id:rig → 뼈대용 기본 자세 + 뼈 무게 (게임용, <id>_rig.bin.gz) · id:armor → 떼어 낼 수 있는 장갑 조각 (보스, <id>_armor.bin.gz)
import { writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { sculptZombie, sculptPlates } from '../js/enemies/zombieModel.js';
import { packZombie } from '../js/enemies/zombiePack.js';
const RIG_Q = { walker: 0.45, hunter: 0.45, high: 0.4, armor: 0.45, warrior: 0.32, dash: 0.36, bruiser: 0.26, charger: 0.09, giga: 0.12, citadel: 0.12 };
const ARMOR_Q = +(process.env.ARMOR_Q || 0.13);
if (process.env.RIG_Q) for (const k in RIG_Q) RIG_Q[k] = +process.env.RIG_Q;
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['human', 'walker', 'hunter', 'high', 'armor', 'warrior', 'dash', 'bruiser', 'charger', 'giga'];
const out = new URL('../assets/models/zombies/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const id of ids) {
  const [zid, mode] = id.split(':'), rig = mode === 'rig', armor = mode === 'armor';
  const t = Date.now(), z = armor ? sculptPlates(zid, { quality: ARMOR_Q }) : sculptZombie(zid, rig ? { rig: true, quality: RIG_Q[zid] || 0.5, detail: false } : {}), raw = packZombie(z), gz = gzipSync(raw, { level: 9 });
  writeFileSync(new URL(zid + (rig ? '_rig' : armor ? '_armor' : '') + '.bin.gz', out), gz);
  const tris = z.regions.reduce((n, r) => n + r.idx.length / 3, 0);
  console.log(id.padEnd(8), ((Date.now() - t) / 1000).toFixed(1) + 's', 'tris', tris, 'raw', (raw.length / 1e6).toFixed(2) + 'MB', 'gz', (gz.length / 1e6).toFixed(2) + 'MB');
}
