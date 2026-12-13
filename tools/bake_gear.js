// 장비 입히기 굽기: gear-fit.html?bake 로 체형마다 맞춘 결과(뼈대 묶음 좌표·뼈 가중치·드러나는 피부 조각)를
//   assets/gear/worn/<체형>.json · .bin 으로 저장 → 해부도 뷰어(군복)와 게임은 이 파일만 읽어 바로 입힘 (맞춤 계산·피부 층 만들기 없음)
//   서버를 띄운 뒤: node tools/bake_gear.js [체형...]   (기본 4체형, URL 환경변수로 주소 바꿈)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.URL || 'http://localhost:8766/';
const builds = process.argv.slice(2).length ? process.argv.slice(2) : ['athletic', 'lean', 'broad', 'stocky'];
const OUT = path.join(__dirname, '..', 'assets', 'gear', 'worn');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const build of builds) {
    const p = await b.newPage({ viewport: { width: 400, height: 400 } });
    p.on('console', m => { if (m.type() !== 'warning' && !/THREE/.test(m.text())) console.log(`[${build}]`, m.text()); });
    p.on('pageerror', e => console.log(`[${build}] 오류`, e.message));
    const t0 = Date.now();
    await p.goto(`${BASE}gear-fit.html?bake&build=${build}&${Date.now()}`);
    await p.waitForFunction(() => window.__baked || /오류/.test(document.querySelector('#status').textContent), null, { timeout: 1800000 });
    const r = await p.evaluate(() => window.__baked);
    if (!r) throw new Error(build + ' 굽기 실패');
    const man = JSON.parse(r.json);
    man.tex = JSON.parse(fs.existsSync(path.join(OUT, 'tex.json')) ? fs.readFileSync(path.join(OUT, 'tex.json'), 'utf8') : '{}');
    fs.writeFileSync(path.join(OUT, build + '.json'), JSON.stringify(man));
    fs.writeFileSync(path.join(OUT, build + '.bin'), Buffer.from(r.bin, 'base64'));
    console.log(`${build}: ${((Date.now() - t0) / 1000).toFixed(0)} s, ${(Buffer.from(r.bin, 'base64').length / 1048576).toFixed(2)} MB`);
    await p.close();
  }
  await b.close();
})();
