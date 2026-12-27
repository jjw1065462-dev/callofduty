// 격납고 사진 찍기: node tools/hangar/shoot.cjs <받을 폴더> [기체] [너비]
//   저장소 루트를 http://localhost:8766 으로 띄운 상태에서 실행 (playwright 필요) → 기체마다 기본 1장 + 강화 줄 · 단계마다 1장
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , OUT, ONLY = 'cargo,jet', WW = '2880'] = process.argv, W = +WW, H = Math.round(W * 9 / 16);
const LINES = { cargo: ['mag', 'sen', 'veh'], jet: ['bomb', 'boom', 'air', 'fast'] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 640, height: 360 } });
  await c.route('**/js/meta/firebaseConfig.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export const FIREBASE=null;' }));
  await c.addInitScript(() => { localStorage.cf_guest = '1'; localStorage['cityfront.settings.v1'] = JSON.stringify({ quality: 'medium' }); });
  const p = await c.newPage(); p.on('pageerror', e => console.log('오류', e.message));
  await p.goto('http://localhost:8766/index.html?map=zone&op=pvez&quality=medium&noauto'); await p.waitForFunction(() => window.__game && document.getElementById('loading').hidden, null, { timeout: 100000, polling: 300 });
  await p.evaluate(async () => { window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 400)); window.__hg = (await import('/tools/hangar/stage.js')).createHangar({ renderer: __game.renderer }); });
  for (const k of ONLY.split(',')) {
    const jobs = process.env.ONLYALL ? [] : [['0', {}]]; if (!process.env.BASE && !process.env.ONLYALL) for (const l of LINES[k]) for (let n = 1; n <= 4; n++) if (!process.env.JOBS || process.env.JOBS.split(',').includes(l + n)) jobs.push([l + n, { [l]: n }]);
    if (process.env.ALL || process.env.ONLYALL) jobs.push(['all', Object.fromEntries(LINES[k].map(l => [l, +(process.env.ALLN || 3)]))]);   // 확인용: 전부 3단계 (ALLN 으로 바꿈)
    for (const [name, up] of jobs) {
      const d = await p.evaluate(([k, up, W, H, N]) => __hg.shot(k, up, W, H, N).toDataURL('image/png'), [k, up, W, H, +(process.env.N || 16)]);
      fs.writeFileSync(path.join(OUT, `${k}_${name}.png`), Buffer.from(d.split(',')[1], 'base64')); process.stdout.write(`${k}_${name} `);
    }
  }
  console.log('끝'); await b.close();
})().catch(e => { console.log('실패', e.message.slice(0, 400)); process.exit(1); });
