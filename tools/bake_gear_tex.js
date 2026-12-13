// 장비 텍스처 아틀라스 굽기: tools/gear_texbake.html 을 열어 사진 투영을 UV 텍스처로 그린 뒤 저장
//   assets/gear/worn/atlas.jpg (2048, 데스크톱) · atlas_1k.jpg (1024, 폰·아이패드)
//   먼저 python3 tools/gear_uv.py 로 UV 를 만든 뒤, 서버를 띄우고: node tools/bake_gear_tex.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.URL || 'http://localhost:8766/';
const OUT = path.join(__dirname, '..', 'assets', 'gear', 'worn');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('console', m => { if (m.type() === 'error') console.log('[c]', m.text()); });
  p.on('pageerror', e => console.log('오류', e.message));
  const t0 = Date.now();
  await p.goto(`${BASE}tools/gear_texbake.html?res=4096&out=2048&${Date.now()}`);
  await p.waitForFunction(() => window.__atlas, null, { timeout: 1800000 });
  const r = await p.evaluate(() => window.__atlas);
  if (r.error) throw new Error(r.error);
  const save = (n, d) => { const buf = Buffer.from(d.split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, n), buf); console.log(n, (buf.length / 1024).toFixed(0), 'KB'); };
  save('atlas.jpg', r[2048]); save('atlas_1k.jpg', r[1024]);
  console.log(((Date.now() - t0) / 1000).toFixed(0), 's');
  await b.close();
})();
